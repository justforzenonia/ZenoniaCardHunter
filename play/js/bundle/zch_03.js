'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_03.js'] = 1;
// ==== js/defs.js ====
'use strict';
// Game rules: ranks, passives, species, spells, cards, gear, fusion.

const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+'];
// a card's rank as shown: a LEVEL card (c.hl, the Soul of Velmoth: hollowsoul.js) has no rank, only its level
const rankStr = (c, t) => c && c.hl ? `LV ${c.hl.lv || 1}` : RANKS[t != null ? t : c.tier];
const rankLabel = c => c && c.hl ? `LEVEL ${c.hl.lv || 1}` : `RANK ${RANKS[c.tier]}`;
const RANK_COL = ['#9aa0a6', '#e8e8e8', '#6fd86b', '#41d1c4', '#4ea8ff', '#b77cff', '#ff9a3c', '#ff4e5e', '#ffd23f', 'rainbow'];
const HP_MULT = [1, 1.5, 2.1, 2.8, 3.6, 4.5, 5.6, 7.0, 8.6, 10.5];
const DMG_MULT = [1, 1.2, 1.45, 1.7, 2.0, 2.35, 2.75, 3.2, 3.7, 4.3];
const MOB_BASE = { hp: 1.3, atk: 1.25, def: 1.25 };   // every monster's base stats, on top of its species and rank
function rankColor(t, now = performance.now()) {
  return RANK_COL[t] === 'rainbow' ? `hsl(${(now / 6) % 360},100%,65%)` : RANK_COL[t];
}
const tierScale = t => 1 + 0.35 * t;
// THE BALANCE PASS (2026-11-13, the user's list): cards hit a quarter as hard, cooldowns are half again as long (FOCUS can win
// back up to 20%), and Regeneration / Mana Font passives only work on SSS+ (tier 9) cards and gear.
const CARD_DMG_K = 0.25, CARD_CD_K = 1.5, REGEN_TIER = 9;
const MP_REGEN = 0;   // no base MP regen (was 3, then 6): MP comes from landed hits (+2 each) and Mana Font cards (MANA_FONT_MP)
const MANA_FONT_MP = 3;   // MP per second at +100% Mana Font (so an S card, +22%, gives about 0.7 MP/s)

// ---------- passives ----------
// v = base * tierScale(tier); `cap` limits stacking from many cards.
const PASSIVES = {
  hide:    { name: 'Thick Hide',   base: 6,   cap: 70,  fmt: v => `-${v.toFixed(0)}% damage taken` },
  brutal:  { name: 'Brutal',       base: 8,   cap: 300, fmt: v => `+${v.toFixed(0)}% damage` },
  swift:   { name: 'Swift',        base: 5,   cap: 60,  fmt: v => `+${v.toFixed(0)}% move speed` },
  regen:   { name: 'Regeneration', base: 0.12, cap: 1.5, fmt: v => `regenerate ${v.toFixed(2)}% HP/s (SSS+ only)` },   // (was 0.4, cap 6: a full heal in seconds)
  vamp:    { name: 'Vampiric',     base: 3,   cap: 40,  fmt: v => `heal ${v.toFixed(0)}% of damage dealt` },
  thorns:  { name: 'Thorns',       base: 8,   cap: 120, fmt: v => `reflect ${v.toFixed(0)}% melee damage` },
  crit:    { name: 'Critical',     base: 5,   cap: 75,  fmt: v => `${v.toFixed(0)}% chance for ×2 damage` },
  evade:   { name: 'Evasion',      base: 4,   cap: 45,  fmt: v => `${v.toFixed(0)}% chance to dodge` },
  frost:   { name: 'Frostbite',    base: 10,  cap: 80,  fmt: v => `${v.toFixed(0)}% chance hits slow by 40%` },
  venom:   { name: 'Venom',        base: 10,  cap: 100, fmt: v => `hits poison for ${v.toFixed(0)}% over 3s` },
  unstop:  { name: 'Unstoppable',  base: 8,   cap: 70,  fmt: v => `${v.toFixed(0)}% chance to ignore stagger` },
  mana:    { name: 'Mana Font',    base: 6,   cap: 120, fmt: v => `regenerate ${(MANA_FONT_MP * v / 100).toFixed(2)} MP/s (SSS+ only)` },   // (was +10% of the base, cap 250)
  last:    { name: 'Last Stand',   base: 12,  cap: 200, fmt: v => `+${v.toFixed(0)}% damage below 30% HP` },
  burst:   { name: 'Death Burst',  base: 15,  cap: 80,  fmt: v => `explode / heal ${v.toFixed(0)}% on death or kill` },
  barrier: { name: 'Barrier',      base: 6,   cap: 50,  fmt: v => `every 8s gain a ${v.toFixed(0)}% HP shield` },
  frenzy:  { name: 'Frenzy',       base: 5,   cap: 60,  fmt: v => `+${v.toFixed(0)}% attack speed` },
};
const PASSIVE_IDS = Object.keys(PASSIVES);
const GEAR_BONUS_IDS = PASSIVE_IDS.filter(id => id !== 'regen' && id !== 'mana');
const passiveValue = (id, tier) => PASSIVES[id].base * tierScale(tier);

// ---------- elements ----------
const ELEMENTS = {
  fire:      { name: 'Fire',      col: '#ff7a2f', status: 'burn',   desc: 'burns for 3s' },
  ice:       { name: 'Ice',       col: '#7fd6ff', status: 'freeze', desc: 'freezes (−60% speed) for 2s' },
  lightning: { name: 'Lightning', col: '#fff36b', status: 'shock',  desc: 'shocks (stun 0.5s)' },
  earth:     { name: 'Earth',     col: '#c69a5b', status: 'crack',  desc: 'cracks armour (+25% damage taken) 4s' },
  wind:      { name: 'Wind',      col: '#9df7c5', status: 'gust',   desc: 'extra lift and knockback' },
  dark:      { name: 'Dark',      col: '#b06bff', status: 'drain',  desc: 'drains 25% as HP' },
  poison:    { name: 'Poison',    col: '#8cff4e', status: 'toxin',  desc: 'heavy poison for 4s' },
  holy:      { name: 'Holy',      col: '#ffe9a8', status: 'bless',  desc: 'heals you 15% of damage' },
};

// SkillEffect animation indices (dynamic/SkillEffect.pzx) used as spell visuals
const FX = { LIGHTNING: 10, STORM: 11, SPIKE: 12, HOLY: 14, METEOR: 15, ICE: 16, EXPLODE: 17,
  VORTEX: 21, FLAME: 25, WIND: 29, BEAM: 33, ROCKS: 37 };

// Archetypes: power multiplier, MP cost, cooldown (ms)
const ARCH = {
  bolt:   { name: 'Bolt',   pow: 1.0, mp: 14, cd: 1800, desc: 'hurls a piercing projectile' },
  nova:   { name: 'Nova',   pow: 1.1, mp: 22, cd: 3500, desc: 'bursts around you' },
  pillar: { name: 'Pillar', pow: 1.35, mp: 20, cd: 3000, desc: 'strikes the nearest foe and launches' },
  summon: { name: 'Summon', pow: 1.5, mp: 28, cd: 4500, desc: 'summons the monster to attack and launch' },
  rain:   { name: 'Rain',   pow: 0.55, mp: 30, cd: 5000, desc: 'calls repeated strikes on the area' },
  dash:   { name: 'Dash',   pow: 1.1, mp: 18, cd: 2600, desc: 'charges through foes, invulnerable' },
  beam:   { name: 'Beam',   pow: 1.25, mp: 24, cd: 3600, desc: 'fires a long line in front' },
  quake:  { name: 'Quake',  pow: 1.2, mp: 22, cd: 3200, desc: 'erupts spikes in a line and launches' },
};

// ---------- species (monster banks char/001..030) ----------
// hp/dmg are F-rank base values; sig = signature passive; spell = unique card spell.
const SPECIES = {
  '001': { name: 'Inferno Behemoth', hp: 120, dmg: 14, spd: 34, sig: 'brutal',  spell: { n: 'Hellmaw Eruption', a: 'nova',   el: 'fire',      fx: FX.FLAME, icon: 4 } },
  '002': { name: 'Burrow Mole',      hp: 40,  dmg: 5,  spd: 40, sig: 'hide',    spell: { n: 'Tunnel Ambush',    a: 'quake',  el: 'earth',     fx: FX.SPIKE, icon: 19 } },
  '003': { name: 'Plume Imp',        hp: 34,  dmg: 6,  spd: 55, sig: 'evade',   spell: { n: 'Featherstorm',     a: 'rain',   el: 'wind',      fx: FX.WIND,  icon: 7 } },
  '004': { name: 'Grim Reaper',      hp: 70,  dmg: 11, spd: 46, sig: 'vamp',    spell: { n: 'Soul Harvest',     a: 'summon', el: 'dark',      fx: FX.VORTEX, icon: 23 } },
  '005': { name: 'Frost Beetle',     hp: 36,  dmg: 5,  spd: 42, sig: 'frost',   spell: { n: 'Rime Shell',       a: 'nova',   el: 'ice',       fx: FX.ICE,   icon: 26 } },
  '006': { name: 'Puddle Slime',     hp: 30,  dmg: 4,  spd: 36, sig: 'regen',   spell: { n: 'Slime Splash',     a: 'bolt',   el: 'poison',    fx: FX.ROCKS, icon: 12 } },
  '007': { name: 'Axe Lupine',       hp: 55,  dmg: 9,  spd: 58, sig: 'crit',    spell: { n: 'Lupine Rush',      a: 'dash',   el: 'wind',      fx: FX.WIND,  icon: 2 } },
  '008': { name: 'Thorn Dryad',      hp: 44,  dmg: 7,  spd: 44, sig: 'thorns',  spell: { n: 'Bramble Spire',    a: 'pillar', el: 'poison',    fx: FX.SPIKE, icon: 20 } },
  '009': { name: 'Volt Imp',         hp: 32,  dmg: 7,  spd: 60, sig: 'frenzy',  spell: { n: 'Arc Lance',        a: 'bolt',   el: 'lightning', fx: FX.LIGHTNING, icon: 8 } },
  '010': { name: 'Magma Crab',       hp: 60,  dmg: 8,  spd: 34, sig: 'hide',    spell: { n: 'Molten Pincer',    a: 'summon', el: 'fire',      fx: FX.EXPLODE, icon: 9 } },
  '011': { name: 'Shade Bat',        hp: 28,  dmg: 5,  spd: 66, sig: 'vamp',    spell: { n: 'Night Swarm',      a: 'rain',   el: 'dark',      fx: FX.VORTEX, icon: 27 } },
  '012': { name: 'Spectral Lance',   hp: 46,  dmg: 9,  spd: 50, sig: 'crit',    spell: { n: 'Phantom Pierce',   a: 'beam',   el: 'dark',      fx: FX.BEAM,  icon: 22 } },
  '013': { name: 'Gazer',            hp: 58,  dmg: 8,  spd: 38, sig: 'mana',    spell: { n: 'Evil Eye Ray',     a: 'beam',   el: 'lightning', fx: FX.BEAM,  icon: 10 } },
  '014': { name: 'Stone Golem',      hp: 110, dmg: 10, spd: 30, sig: 'unstop',  spell: { n: 'Boulder Fall',     a: 'pillar', el: 'earth',     fx: FX.METEOR, icon: 19 } },
  '016': { name: 'Totem Guardian',   hp: 80,  dmg: 9,  spd: 32, sig: 'barrier', spell: { n: 'Ancestral Ward',   a: 'nova',   el: 'holy',      fx: FX.HOLY,  icon: 13 } },
  '017': { name: 'Cursed Blade',     hp: 64,  dmg: 12, spd: 52, sig: 'brutal',  spell: { n: 'Thousand Cuts',    a: 'dash',   el: 'dark',      fx: FX.WIND,  icon: 1 } },
  '018': { name: 'Frost Djinn',      hp: 72,  dmg: 11, spd: 48, sig: 'frost',   spell: { n: 'Glacier Pillar',   a: 'pillar', el: 'ice',       fx: FX.ICE,   icon: 26 } },
  '019': { name: 'Orc Raider',       hp: 78,  dmg: 10, spd: 44, sig: 'last',    spell: { n: 'War Stomp',        a: 'quake',  el: 'earth',     fx: FX.SPIKE, icon: 17 } },
  '020': { name: 'Bone Jester',      hp: 50,  dmg: 9,  spd: 56, sig: 'evade',   spell: { n: 'Jester Juggle',    a: 'summon', el: 'wind',      fx: FX.WIND,  icon: 30 } },
  '021': { name: 'Dark Knight',      hp: 96,  dmg: 13, spd: 44, sig: 'unstop',  spell: { n: 'Abyssal Cleave',   a: 'quake',  el: 'dark',      fx: FX.VORTEX, icon: 24 } },
  '022': { name: 'Crimson Witch',    hp: 58,  dmg: 13, spd: 46, sig: 'mana',    spell: { n: 'Crimson Meteor',   a: 'rain',   el: 'fire',      fx: FX.METEOR, icon: 5 } },
  '023': { name: 'Wraith Maiden',    hp: 54,  dmg: 11, spd: 50, sig: 'regen',   spell: { n: 'Wailing Light',    a: 'pillar', el: 'holy',      fx: FX.HOLY,  icon: 14 } },
  '024': { name: 'Abyss Wyvern',     hp: 150, dmg: 16, spd: 48, sig: 'burst',   spell: { n: 'Wyvern Inferno',   a: 'beam',   el: 'fire',      fx: FX.BEAM,  icon: 33 } },
  '025': { name: 'Iron Sentinel',    hp: 84,  dmg: 9,  spd: 36, sig: 'barrier', spell: { n: 'Bulwark Charge',   a: 'dash',   el: 'earth',     fx: FX.ROCKS, icon: 15 } },
  '026': { name: 'Colossus',         hp: 160, dmg: 15, spd: 30, sig: 'thorns',  spell: { n: 'Judgement Blade',  a: 'summon', el: 'holy',      fx: FX.HOLY,  icon: 31 } },
  '027': { name: 'Royal Guard',      hp: 90,  dmg: 11, spd: 40, sig: 'hide',    spell: { n: 'Lion Shield Bash', a: 'quake',  el: 'holy',      fx: FX.ROCKS, icon: 16 } },
  '028': { name: 'Lizard Sage',      hp: 62,  dmg: 12, spd: 48, sig: 'venom',   spell: { n: 'Toxic Torrent',    a: 'bolt',   el: 'poison',    fx: FX.STORM, icon: 21 } },
  '029': { name: 'Leaf Sprite',      hp: 30,  dmg: 5,  spd: 62, sig: 'swift',   spell: { n: 'Gale Leaves',      a: 'nova',   el: 'wind',      fx: FX.WIND,  icon: 6 } },
  '030': { name: 'Shadow Squire',    hp: 70,  dmg: 10, spd: 50, sig: 'burst',   spell: { n: 'Storm Banner',     a: 'rain',   el: 'lightning', fx: FX.STORM, icon: 11 } },
  // ---- monsters from Zenonia 2 (char/NNN.pzx stored as NNN + 200); names from its XlsChar table where they match
  '201': { name: 'War Orc',          hp: 95,  dmg: 12, spd: 42, sig: 'brutal',  spell: { n: 'Orc Rampage',      a: 'dash',   el: 'earth',     fx: FX.ROCKS, icon: 17 } },
  '202': { name: 'Royal Soldier',    hp: 50,  dmg: 7,  spd: 48, sig: 'crit',    spell: { n: 'Lance Thrust',     a: 'beam',   el: 'wind',      fx: FX.BEAM,  icon: 22 } },
  '203': { name: 'Lime',             hp: 26,  dmg: 4,  spd: 40, sig: 'regen',   spell: { n: 'Lime Pop',         a: 'bolt',   el: 'fire',      fx: FX.EXPLODE, icon: 12 } },
  '204': { name: 'Scout Lime',       hp: 28,  dmg: 4,  spd: 44, sig: 'swift',   spell: { n: 'Milk Splash',      a: 'bolt',   el: 'ice',       fx: FX.ICE,   icon: 12 } },
  '205': { name: 'Mukaka',           hp: 48,  dmg: 6,  spd: 36, sig: 'hide',    spell: { n: 'Belly Slam',       a: 'nova',   el: 'earth',     fx: FX.ROCKS, icon: 19 } },
  '207': { name: 'Grey Orc Knight',  hp: 120, dmg: 14, spd: 38, sig: 'unstop',  spell: { n: 'Iron Horn Charge', a: 'dash',   el: 'dark',      fx: FX.VORTEX, icon: 24 } },
  '208': { name: 'Elder Wood',       hp: 52,  dmg: 6,  spd: 30, sig: 'barrier', spell: { n: 'Root Bind',        a: 'quake',  el: 'earth',     fx: FX.SPIKE, icon: 20 } },
  '209': { name: 'Lizardman',        hp: 58,  dmg: 8,  spd: 50, sig: 'thorns',  spell: { n: 'Shield Rush',      a: 'dash',   el: 'earth',     fx: FX.ROCKS, icon: 15 } },
  '210': { name: 'Poison Plant',     hp: 40,  dmg: 7,  spd: 34, sig: 'venom',   spell: { n: 'Toxic Bloom',      a: 'pillar', el: 'poison',    fx: FX.SPIKE, icon: 21 } },
  '211': { name: 'Pengki Boom',      hp: 34,  dmg: 9,  spd: 46, sig: 'burst',   spell: { n: 'Penguin Bomb',     a: 'summon', el: 'fire',      fx: FX.EXPLODE, icon: 9 } },
  '214': { name: 'Slobber',          hp: 130, dmg: 13, spd: 34, sig: 'last',    spell: { n: 'Crushing Fall',    a: 'pillar', el: 'earth',     fx: FX.METEOR, icon: 19 } },
  '216': { name: 'Flame Wraith',     hp: 64,  dmg: 12, spd: 52, sig: 'brutal',  spell: { n: 'Wildfire',         a: 'rain',   el: 'fire',      fx: FX.FLAME, icon: 4 } },
  '217': { name: 'Sand Golem',       hp: 110, dmg: 11, spd: 30, sig: 'hide',    spell: { n: 'Sandstorm Fist',   a: 'quake',  el: 'earth',     fx: FX.ROCKS, icon: 19 } },
  '219': { name: 'Saleck',           hp: 36,  dmg: 7,  spd: 64, sig: 'evade',   spell: { n: 'Piercing Gaze',    a: 'beam',   el: 'lightning', fx: FX.BEAM,  icon: 10 } },
  '221': { name: 'Night Bat',        hp: 30,  dmg: 6,  spd: 68, sig: 'vamp',    spell: { n: 'Blood Flutter',    a: 'rain',   el: 'dark',      fx: FX.VORTEX, icon: 27 } },
  '222': { name: 'Magma Golem',      hp: 140, dmg: 15, spd: 30, sig: 'thorns',  spell: { n: 'Lava Burst',       a: 'nova',   el: 'fire',      fx: FX.FLAME, icon: 5 } },
  '223': { name: 'Scorpion',         hp: 62,  dmg: 10, spd: 50, sig: 'venom',   spell: { n: 'Venom Sting',      a: 'bolt',   el: 'poison',    fx: FX.STORM, icon: 21 } },
  '226': { name: 'Snow Shati',       hp: 90,  dmg: 12, spd: 46, sig: 'frost',   spell: { n: 'Avalanche Charge', a: 'dash',   el: 'ice',       fx: FX.ICE,   icon: 26 } },
  '232': { name: 'Frost Jelly',      hp: 50,  dmg: 10, spd: 36, sig: 'frost',   spell: { n: 'Glacial Pulse',    a: 'nova',   el: 'ice',       fx: FX.ICE,   icon: 26 } },
  '234': { name: 'Desert Mummy',     hp: 66,  dmg: 9,  spd: 40, sig: 'regen',   spell: { n: 'Cursed Wrap',      a: 'summon', el: 'dark',      fx: FX.VORTEX, icon: 23 } },
  '239': { name: 'Shadow Mantis',    hp: 88,  dmg: 14, spd: 54, sig: 'crit',    spell: { n: 'Void Scythe',      a: 'beam',   el: 'dark',      fx: FX.BEAM,  icon: 24 } },
  '241': { name: 'Sun Guardian',     hp: 150, dmg: 16, spd: 34, sig: 'barrier', spell: { n: 'Solar Judgement',  a: 'pillar', el: 'holy',      fx: FX.HOLY,  icon: 31 } },
  // ---- Chef Daddy's exclusive skill cards (no monster bank: art is icon `ico` of assets/chef_icons.png; never dropped).
  // sx = the skill's special behaviour in castSpell; always = the element effect applies at every rank.
  ck1: { name: 'Hot Oil',          chef: true, ico: 0, sig: 'brutal', spell: { n: 'Hot Oil',          a: 'beam',   el: 'fire',      fx: FX.FLAME,   icon: 4,  sx: 'oil', always: true, d: 'Scalding oil in a line. Always burns' } },
  ck2: { name: 'Turn Up the Heat', chef: true, ico: 1, sig: 'frenzy', spell: { n: 'Turn Up the Heat', a: 'nova',   el: 'fire',      fx: FX.EXPLODE, icon: 4,  sx: 'heat', cd: 9000, mp: 26, d: '8s: +30% dmg, faster cuts, hits burn' } },
  ck3: { name: 'Ice Box',          chef: true, ico: 2, sig: 'frost',  spell: { n: 'Ice Box',          a: 'pillar', el: 'ice',       fx: FX.ICE,     icon: 26, sx: 'icebox', always: true, d: 'Traps the nearest foe in ice' } },
  ck4: { name: 'Order Up',         chef: true, ico: 3, sig: 'crit',   spell: { n: 'Order Up!',        a: 'bolt',   el: 'holy',      fx: FX.BEAM,    icon: 31, sx: 'order', d: 'Hot plates that pierce every foe' } },
  ck5: { name: 'Knife Sharpen',    chef: true, ico: 4, sig: 'crit',   spell: { n: 'Knife Sharpen',    a: 'nova',   el: 'lightning', fx: FX.LIGHTNING, icon: 18, sx: 'sharpen', cd: 12000, mp: 16, d: '10s: +40% crit, +20% knife damage' } },
  ck6: { name: 'Smoke Break',      chef: true, ico: 5, sig: 'regen',  spell: { n: 'Smoke Break',      a: 'nova',   el: 'wind',      fx: FX.WIND,    icon: 7,  sx: 'smoke', cd: 14000, mp: 10, d: '4s: 50% dodge, heal, +MP' } },
  ck7: { name: 'Deep Cut',         chef: true, ico: 6, sig: 'vamp',   spell: { n: 'Deep Cut',         a: 'dash',   el: 'dark',      fx: FX.SPIKE,   icon: 23, sx: 'deepcut', always: true, d: 'A dash cut that drains HP' } },
  // the class's exclusive card: every meal is five stars and buffs whoever eats it
  ck8: { name: 'Gourmet Meal',     chef: true, ico: 7, sig: 'regen', gourmet: true, spell: { n: 'Gourmet Meal', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'meal', cd: 20000, mp: 30, d: 'Heal party 30% · Well Fed 15s' } },
  '243': { name: 'Crystal Wraith',   hp: 120, dmg: 15, spd: 46, sig: 'mana',    spell: { n: 'Prism Storm',      a: 'rain',   el: 'ice',       fx: FX.ICE,   icon: 26 } },
};
// sprites cut from big character sheets (tools/build_custom_sprites.py): the landlord's mercenaries and OmegaKingX,
// both cards. OmegaKingX's King's Legion calls five random monsters to fight for you for a while (a long cooldown).
Object.assign(D.monsters, window.CUSTOM_BANKS || {});
// THE RENT MERCENARIES in Zenonia's own art (2026-11-08, the user's pick): the Royal Guard (027) in its dark palette with a deep
// crimson cape (tools/build_merc_guard.py -> assets/merc_guard.png), in place of the softer custom sheet (assets/merc.png)
if (D.monsters['027']) D.monsters.merc = Object.assign({}, D.monsters['027'], { imgs: ['assets/merc_guard.png'] });
{ const S = D.classes[0], A2 = S.anims;   // the OmegaKingX card: his brawler sheet as a monster-format bank
  D.monsters.omega = { imgs: ['assets/omega.png'], frames: S.body.frames, anims: { idle: A2.idle, walk: A2.walk, attack: A2.atk1, hurt: A2.hurt, die: A2.down }, h: 28 }; }
SPECIES.merc = { name: 'Rent Mercenary', hp: 90, dmg: 10, spd: 66, sig: 'brutal', spell: { n: 'Debt Collector', a: 'dash', el: 'earth', fx: FX.SPIKE, icon: 19 } };
// the Dojo Master's own technique (dojo.js): charge up, then a huge piercing beam — the only way to get it is beating him
SPECIES.spiritcannon = { name: 'Spirit Cannon', arcana: true, ki: true, sig: 'brutal', trait: 'Spirit Focus', spell: { n: 'Spirit Cannon', a: 'beam', el: 'lightning', fx: FX.BEAM, icon: 31, vfx: 'kb_charge', art: 'kb_charge', sx: 'cannon', cd: 9000, mp: 40, d: 'Gather your spirit — hold to charge, up to 3 s and ×2 power — then unleash a sky-splitting beam of pure energy' } };
SPECIES.omega = { name: 'OmegaKingX', hp: 150, dmg: 12, spd: 72, sig: 'crit', spell: { n: "King's Legion", a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'legion', cd: 60000, mp: 40, d: 'Summons 5 random monsters to fight for you for 20 s' } };
const SPECIES_IDS = Object.keys(SPECIES).filter(id => D.monsters[id]);
// ---- Arcana: pure spell cards, no monster behind them. Art and casting animation are the effect `vfx` from
// assets/spell_fx.png (tools/build_spell_fx.py, from the effect pack). Three per element; they come from Summons,
// treasure chests and black-hole hoards. fx is the old effect used only if the atlas is missing.
const ARCANA = {
  sc01: ['Solar Flare',      'nova',   'fire',      'brutal', FX.EXPLODE],   sc02: ['Comet Flare',     'bolt',   'fire',      'burst',  FX.FLAME],
  sc03: ['Phoenix Spire',    'pillar', 'fire',      'brutal', FX.FLAME],     sc04: ['Frost Halo',      'nova',   'ice',       'frost',  FX.ICE],
  sc05: ['Glacial Lance',    'bolt',   'ice',       'frost',  FX.ICE],       sc06: ['Shard Storm',     'rain',   'ice',       'barrier', FX.ICE],
  sc07: ['Storm Crown',      'nova',   'lightning', 'frenzy', FX.LIGHTNING], sc08: ['Thunder Spear',   'bolt',   'lightning', 'crit',   FX.LIGHTNING],
  sc09: ['Sky Rend',         'rain',   'lightning', 'frenzy', FX.LIGHTNING], sc10: ['Stone Bloom',     'nova',   'earth',     'hide',   FX.ROCKS],
  sc11: ['Fault Line',       'quake',  'earth',     'unstop', FX.SPIKE],     sc12: ['Earth Spike',     'pillar', 'earth',     'hide',   FX.SPIKE],
  sc13: ['Gale Wheel',       'nova',   'wind',      'swift',  FX.WIND],      sc14: ['Cyclone Edge',    'beam',   'wind',      'evade',  FX.WIND],
  sc15: ['Blade Squall',     'rain',   'wind',      'swift',  FX.WIND],      sc16: ["Death's Grin",    'pillar', 'dark',      'vamp',   FX.VORTEX],
  sc17: ['Shadow Crescent',  'bolt',   'dark',      'last',   FX.VORTEX],    sc18: ['Thorn Halo',      'nova',   'dark',      'thorns', FX.VORTEX],
  sc19: ['Venom Bloom',      'nova',   'poison',    'venom',  FX.ROCKS],     sc20: ['Miasma',          'rain',   'poison',    'venom',  FX.ROCKS],
  sc21: ['Toxic Fang',       'beam',   'poison',    'regen',  FX.BEAM],      sc22: ['Sacred Lotus',    'nova',   'holy',      'regen',  FX.HOLY],
  sc23: ['Judgment Star',    'rain',   'holy',      'mana',   FX.HOLY],      sc24: ['Halo Orb',        'pillar', 'holy',      'barrier', FX.HOLY],
};
// Spellcraft Arcana: made from the Elemental Spellcraft pack (tools/build_spellcraft.py). Each has its own effects:
// vfx = what flies or bursts, burst = where a bolt lands, cast = the flourish at the caster's feet, art = the card art.
const EX = (el, kind) => `ex_${el}_${kind}`;
const exBolt = el => ({ vfx: EX(el, 'projectile'), burst: EX(el, 'impact_small'), cast: EX(el, 'cast'), art: EX(el, 'impact_large') });
const exBig = (el, vfx) => ({ vfx: vfx || EX(el, 'impact_large'), cast: EX(el, 'cast') });
Object.assign(ARCANA, {
  ec01: ['Ember Lance',      'bolt',   'fire',      'brutal',  FX.FLAME,     exBolt('fire')],
  ec02: ['Meteor Fall',      'rain',   'fire',      'burst',   FX.EXPLODE,   exBig('fire', 'ex_meteor_strike')],
  ec03: ['Frost Needle',     'bolt',   'ice',       'frost',   FX.ICE,       exBolt('ice')],
  ec04: ['Glacier Burst',    'nova',   'ice',       'hide',    FX.ICE,       exBig('ice')],
  ec05: ['Volt Arrow',       'bolt',   'lightning', 'crit',    FX.LIGHTNING, exBolt('lightning')],
  ec06: ['Thunderclap',      'pillar', 'lightning', 'frenzy',  FX.LIGHTNING, exBig('lightning')],
  ec07: ['Tide Orb',         'bolt',   'ice',       'mana',    FX.ICE,       exBolt('water')],
  ec08: ['Riptide Crash',    'nova',   'ice',       'regen',   FX.ICE,       exBig('water')],
  ec09: ['Boulder Toss',     'bolt',   'earth',     'unstop',  FX.ROCKS,     exBolt('earth')],
  ec10: ['Landslide',        'quake',  'earth',     'hide',    FX.SPIKE,     exBig('earth', 'ex_earth_impact_small')],
  ec11: ['Gale Dart',        'bolt',   'wind',      'swift',   FX.WIND,      exBolt('wind')],
  ec12: ['Tempest Ring',     'nova',   'wind',      'evade',   FX.WIND,      exBig('wind')],
  ec13: ['Void Shard',       'bolt',   'dark',      'vamp',    FX.VORTEX,    exBolt('dark')],
  ec14: ['Abyss Bloom',      'pillar', 'dark',      'last',    FX.VORTEX,    exBig('dark')],
  ec15: ['Venom Spit',       'bolt',   'poison',    'venom',   FX.ROCKS,     exBolt('poison')],
  ec16: ['Plague Rain',      'rain',   'poison',    'venom',   FX.ROCKS,     exBig('poison', 'ex_poison_impact_small')],
  ec17: ['Radiant Arrow',    'bolt',   'holy',      'regen',   FX.HOLY,      exBolt('holy')],
  ec18: ['Ascension Pillar', 'pillar', 'holy',      'barrier', FX.HOLY,      exBig('holy', 'ex_level_up_pillar')],
  ec19: ['Arcane Missile',   'bolt',   'dark',      'mana',    FX.VORTEX,    exBolt('arcane')],
  ec20: ['Rune Nova',        'nova',   'dark',      'thorns',  FX.VORTEX,    exBig('arcane')],
});
for (const [id, [n, a, el, sig, fx, o]] of Object.entries(ARCANA)) SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, vfx: id }, o) };
// ---- NPC cards: every villager (npc sprites 100–126 and the townsfolk of folk.js) is a card too. Art is the NPC's own sprite;
// a 'summon' spell calls the NPC in. They come from Summons and treasure chests.
const NPC_CARDS = {
  n100: ['100', 'Loyal Hound',       'swift',   'Faithful Paws',    ['Fetch Rush',        'dash',   'wind',      FX.WIND]],
  n101: ['101', 'Mira the Wanderer', 'evade',   'Wayfarer\'s Step', ['Wind Waltz',        'nova',   'wind',      FX.WIND]],
  n102: ['102', 'Tinker Pip',        'burst',   'Spare Parts',      ['Gadget Blast',      'bolt',   'fire',      FX.EXPLODE]],
  n103: ['103', 'Farmhand Tom',      'regen',   'Hearty Harvest',   ['Hay Toss',          'rain',   'earth',     FX.ROCKS]],
  n104: ['104', 'Blacksmith Brann',  'hide',    'Forged Skin',      ['Forge Hammer',      'quake',  'fire',      FX.FLAME]],
  n105: ['105', 'Gate Warden',       'barrier', 'Gatekeeper',       ['Warden\'s Wall',    'nova',   'earth',     FX.ROCKS]],
  n106: ['106', 'Archivist Lena',    'mana',    'Endless Ink',      ['Ink Bolt',          'bolt',   'dark',      FX.VORTEX]],
  n107: ['107', 'Village Elder',     'last',    'Old Wisdom',       ['Elder\'s Blessing', 'pillar', 'holy',      FX.HOLY]],
  n108: ['108', 'Granny Mae',        'regen',   'Grandma\'s Soup',  ['Hearth Prayer',     'nova',   'holy',      FX.HOLY]],
  n109: ['109', 'Scamp Toby',        'swift',   'Quick Feet',       ['Pebble Sling',      'bolt',   'earth',     FX.ROCKS]],
  n110: ['110', 'Little Rosa',       'evade',   'Hide and Seek',    ['Petal Toss',        'rain',   'wind',      FX.WIND]],
  n111: ['111', 'Guild Master Vance', 'crit',   'Hunter\'s Eye',    ['Hunter\'s Verdict', 'beam',   'lightning', FX.BEAM]],
  n112: ['112', 'Ranger Faye',       'crit',    'Keen Feather',     ['Feather Volley',    'rain',   'wind',      FX.WIND]],
  n113: ['113', 'Merchant Otto',     'brutal',  'Hard Bargain',     ['Coin Barrage',      'bolt',   'holy',      FX.BEAM]],
  n114: ['114', 'Priestess Sera',    'barrier', 'Moonlit Grace',    ['Moon Veil',         'pillar', 'holy',      FX.HOLY]],
  n115: ['115', 'Monk Bao',          'unstop',  'Iron Stance',      ['Palm Strike',       'dash',   'earth',     FX.SPIKE]],
  n116: ['116', 'Grocer Peony',      'regen',   'Fresh Produce',    ['Spice Bomb',        'nova',   'fire',      FX.EXPLODE]],
  n117: ['117', 'Sister Agnes',      'barrier', 'Holy Vow',         ['Sanctuary',         'nova',   'holy',      FX.HOLY]],
  n118: ['118', 'Old Mariner',       'frost',   'Sea Salt',         ['Tidal Hook',        'beam',   'ice',       FX.ICE]],
  n119: ['119', 'Dancer Lulu',       'frenzy',  'Twirl Rhythm',     ['Twirl Step',        'dash',   'wind',      FX.WIND]],
  n120: ['120', 'Card Oracle',       'mana',    'Fortune\'s Favor', ['Fortune\'s Draw',   'summon', 'dark',      FX.VORTEX]],
  n121: ['121', 'Squire Rowan',      'hide',    'Oath Shield',      ['Shield Wall',       'quake',  'holy',      FX.ROCKS]],
  n122: ['122', 'Stylist Coco',      'swift',   'Runway Strut',     ['Glam Flash',        'beam',   'lightning', FX.LIGHTNING]],
  n123: ['123', 'Altar Keeper',      'burst',   'Fusion Rite',      ['Altar Flame',       'summon', 'holy',      FX.HOLY]],
  n124: ['124', 'Hermit Grumm',      'venom',   'Bitter Herbs',     ['Herbal Brew',       'bolt',   'poison',    FX.STORM]],
  n125: ['125', 'Weaver Ilse',       'thorns',  'Needle Thread',    ['Needle Rain',       'rain',   'earth',     FX.SPIKE]],
  n126: ['126', 'Veteran Kord',      'last',    'Old Scars',        ['War Cry',           'nova',   'lightning', FX.LIGHTNING]],
  // the townsfolk of folk.js
  n127: ['127', 'Lady Mirabel',      'evade',   'Summer Grace',     ['Parasol Twirl',     'dash',   'wind',      FX.WIND]],
  n128: ['128', 'Black Varg',        'brutal',  'Town Smile',       ['Black Sundering',   'quake',  'dark',      FX.VORTEX]],
  n129: ['129', 'Blue Puff',         'swift',   'Bob and Weave',    ['Puff Bounce',       'bolt',   'ice',       FX.ICE]],
  n130: ['130', 'Red Puff',          'frenzy',  'Pleased Roll',     ['Puff Roll',         'dash',   'fire',      FX.FLAME]],
  n131: ['131', 'Golden Paladin',    'barrier', 'Long March',       ['Golden Oath',       'pillar', 'holy',      FX.HOLY]],
  n133: ['133', 'Rug Seller Anzo',   'mana',    'Finest Weave',     ['Rug Pull',          'quake',  'wind',      FX.WIND]],
  n134: ['134', 'Madame Rosette',    'last',    'Twice Widowed',    ['Hat Trick',         'bolt',   'dark',      FX.VORTEX]],
  n135: ['135', 'Cook Marrow',       'regen',   'Secret Recipe',    ['Boiling Ladle',     'rain',   'fire',      FX.EXPLODE]],
  n136: ['136', 'The Hooded One',    'evade',   'Hm.',              ['Quiet Word',        'beam',   'dark',      FX.VORTEX]],
  n137: ['137', 'Sandpiper',         'unstop',  'Long Chew',        ['Sand Spit',         'rain',   'earth',     FX.ROCKS]],
  nz044: ['z044', 'Far-Walker',      'swift',   'Every Road',       ['Long Stride',       'dash',   'earth',     FX.ROCKS]],
  nz045: ['z045', 'Big Rusk',        'brutal',  'Anvil Arms',       ['Anvil Toss',        'quake',  'earth',     FX.ROCKS]],
  nz046: ['z046', 'Doctor Grey',     'regen',   'Bedside Manner',   ['Cold Compress',     'nova',   'ice',       FX.ICE]],
  nz047: ['z047', 'Bramble',         'thorns',  'Bee Stings',       ['Honey Swarm',       'rain',   'poison',    FX.STORM]],
  nz048: ['z048', 'Sunny Wick',      'evade',   'Crow Guessing',    ['Scarecrow Dance',   'nova',   'wind',      FX.WIND]],
  nz049: ['z049', 'Biscuit',         'swift',   'Pocket Sniffer',   ['Bread Dash',        'dash',   'wind',      FX.WIND]],
  nz056: ['z056', 'High Priest Oros', 'mana',   'Last Fire\'s Word', ['Answered Prayer',   'pillar', 'holy',      FX.HOLY]],
  nz074: ['z074', 'Old Zephon',      'mana',    'Star Reader',      ['Falling Star',      'rain',   'lightning', FX.LIGHTNING]],
  nz075: ['z075', 'Knight Commander Aurel', 'barrier', 'Hold the Pass', ['Commander\'s Charge', 'dash', 'holy',    FX.HOLY]],
  nz077: ['z077', 'Bluecap',         'burst',   'Poor Aim',         ['Wild Bolt',         'bolt',   'lightning', FX.LIGHTNING]],
  nz078: ['z078', 'Little Cherub',   'regen',   'Warm Thoughts',    ['Tiny Halo',         'nova',   'holy',      FX.HOLY]],
  nz079: ['z079', 'Sentry Garr',     'hide',    'Who Goes There',   ['Pike Thrust',       'beam',   'earth',     FX.SPIKE]],
  nz080: ['z080', 'Saint Elric',     'last',    'Not Taken Personally', ['Second Rising',  'pillar', 'holy',      FX.HOLY]],
  nz081: ['z081', 'Seraphine',       'regen',   'Rest Your Feet',   ['Wingbeat',          'nova',   'wind',      FX.WIND]],
  nz082: ['z082', 'Nightshade',      'crit',    'You Did Not See',  ['Unseen Blade',      'dash',   'dark',      FX.VORTEX]],
  nz083: ['z083', 'Snowhood',        'hide',    'Third Scarf',      ['Snow Flurry',       'rain',   'ice',       FX.ICE]],
  nz084: ['z084', 'Shade',           'crit',    'Quiet Step',       ['Debt Collector',    'bolt',   'dark',      FX.VORTEX]],
  nz085: ['z085', 'Goggles',         'burst',   'Engine Talk',      ['Spanner Spark',     'bolt',   'lightning', FX.LIGHTNING]],
  nz086: ['z086', 'Professor Thule', 'frost',   'Forty Years Notes', ['Glacial Lecture',  'beam',   'ice',       FX.ICE]],
  nz087: ['z087', 'Lily of the Sprouts', 'regen', 'Grow Toward Kindness', ['Petal Bloom', 'nova',   'earth',     FX.SPIKE]],
  nz088: ['z088', 'Sister Ivy',      'barrier', 'Seed Blessing',    ['Ivy Vow',           'pillar', 'earth',     FX.SPIKE]],
  nz089: ['z089', 'Farmer Gus',      'regen',   'Knee Forecast',    ['Thursday Rain',     'rain',   'ice',       FX.ICE]],
  nz090: ['z090', 'Digger Holt',     'hide',    'Deep Digger',      ['Boot Dig',          'quake',  'earth',     FX.ROCKS]],
  nz091: ['z091', 'Engineer Bolt',   'hide',    'No Door',          ['Piston Slam',       'quake',  'lightning', FX.LIGHTNING]],
  nz092: ['z092', 'Frost Puff',      'frost',   'Happy Shiver',     ['Shiver Bounce',     'bolt',   'ice',       FX.ICE]],
  nz093: ['z093', 'Ember Puff',      'burst',   'Lantern Glow',     ['Glow Pop',          'bolt',   'fire',      FX.EXPLODE]],
  nz094: ['z094', 'Moss Puff',       'venom',   'Tiny Bubbles',     ['Bubble Burst',      'nova',   'poison',    FX.STORM]],
  nz096: ['z096', 'Turnip',          'thorns',  'Leaf Pull',        ['Root Whip',         'beam',   'earth',     FX.SPIKE]],
  nz097: ['z097', 'Radish',          'venom',   'Choices Made',     ['Hot Radish',        'bolt',   'poison',    FX.STORM]],
  nz098: ['z098', 'Gunner Mokk',     'brutal',  'Never Missed',     ['Cannon Shot',       'beam',   'fire',      FX.EXPLODE]],
  nz099: ['z099', 'Bluebird',        'swift',   'Crumb Hunter',     ['Wing Flick',        'dash',   'wind',      FX.WIND]],
  nz101: ['z101', 'Dash',            'swift',   'Most of the Way',  ['Sprint Out',        'dash',   'lightning', FX.LIGHTNING]],
  nz102: ['z102', 'Tobin',           'frenzy',  'It Counts',        ['Stick Swing',       'dash',   'earth',     FX.ROCKS]],
  nz103: ['z103', 'Kit',             'crit',    'It Does Not Count', ['Sharp Remark',     'bolt',   'wind',      FX.WIND]],
  nz104: ['z104', 'Sage Ulmar',      'mana',    'Kindest Snow',     ['Forgetting Snow',   'rain',   'ice',       FX.ICE]],
  nz105: ['z105', 'Old Barnaby',     'last',    'Sixty Years',      ['Fountain Wish',     'nova',   'holy',      FX.HOLY]],
  nz106: ['z106', 'Clerk Ambrose',   'barrier', 'Blocking the Ledger', ['Red Tape',       'beam',   'earth',     FX.ROCKS]],
  nz107: ['z107', 'Mayor Aldous',    'mana',    'Town Welcome',     ['Public Address',    'nova',   'lightning', FX.LIGHTNING]],
  nz108: ['z108', 'Baron Vane',      'brutal',  'An Announcement',  ['Cape Sweep',        'dash',   'dark',      FX.VORTEX]],
  nz109: ['z109', 'Mara of the Veil', 'evade',  'Locked Doors',     ['Veil Fall',         'nova',   'dark',      FX.VORTEX]],
  nz110: ['z110', 'Silas Greymantle', 'venom',  'Who Owes Whom',    ['Calling In',        'bolt',   'poison',    FX.STORM]],
  nz111: ['z111', 'Corbin',          'crit',    'It Was a Chicken', ['Blind Swipe',       'dash',   'dark',      FX.VORTEX]],
  nz112: ['z112', 'Uncle Wen',       'regen',   'Moved On to Knees', ['Knee Crack',       'quake',  'earth',     FX.ROCKS]],
  nz113: ['z113', 'Young Rhys',      'frenzy',  'First Verse',      ['Rising Song',       'beam',   'lightning', FX.BEAM]],
  nz116: ['z116', 'Sergeant Horne',  'unstop',  'Hold Your Line',   ['Line Breaker',      'quake',  'earth',     FX.ROCKS]],
  nz117: ['z117', 'Wulf Twin-Blade', 'frenzy',  'Lonely Sword',     ['Twin Cut',          'dash',   'lightning', FX.LIGHTNING]],
  nz118: ['z118', 'Archmage Nocturne', 'mana',  'Ninety Years',     ['It Looks Back',     'summon', 'dark',      FX.VORTEX]],
  nz119: ['z119', 'Nell',            'evade',   'Lost Farmer',      ['Skipping Stone',    'bolt',   'wind',      FX.WIND]],
};
for (const [id, [npc, name, sig, trait, [n, a, el, fx]]] of Object.entries(NPC_CARDS)) SPECIES[id] = { name, npc, sig, trait, spell: { n, a, el, fx, icon: 31 } };
const NPC_CARD_IDS = Object.keys(NPC_CARDS);
// Every monster's signature passive has its own name (the same passive it fights with in the Wilds — its card
// carries it): the effect is the PASSIVES entry, the name is the creature's.
const TRAITS = {
  '001': 'Behemoth Fury', '002': 'Burrowed Hide', '003': 'Plume Dodge', '004': 'Soul Siphon', '005': 'Rime Carapace',
  '006': 'Gooey Mend', '007': 'Lupine Fang', '008': 'Bramble Skin', '009': 'Static Rush', '010': 'Magma Shell',
  '011': 'Night Bite', '012': 'Phantom Edge', '013': 'Third Eye', '014': 'Granite Body', '016': 'Ancestral Aegis',
  '017': 'Cursed Edge', '018': 'Djinn Chill', '019': 'Orc Blood', '020': 'Jester\'s Trick', '021': 'Abyssal Plate',
  '022': 'Witch Sigil', '023': 'Wraith Veil', '024': 'Wyvern Pyre', '025': 'Sentinel Bulwark', '026': 'Colossus Spines',
  '027': 'Royal Plate', '028': 'Sage Toxin', '029': 'Leaf Glide', '030': 'Banner Blast',
  '201': 'Orc Rage', '202': 'Soldier Drill', '203': 'Lime Jelly', '204': 'Scout Hop', '205': 'Plush Belly',
  '207': 'Iron Horns', '208': 'Bark Ward', '209': 'Scaled Guard', '210': 'Toxic Sap', '211': 'Kaboom',
  '214': 'Slobber Grudge', '216': 'Wildfire Heart', '217': 'Sandstone Skin', '219': 'Saleck Blink', '221': 'Blood Thirst',
  '222': 'Lava Crust', '223': 'Stinger', '226': 'Shati Fur', '232': 'Jelly Chill', '234': 'Mummy Wraps',
  '239': 'Mantis Scythe', '241': 'Sun Aegis', '243': 'Prism Core', merc: 'Hired Blade', omega: 'Sovereign Will',
};
for (const [id, t] of Object.entries(TRAITS)) if (SPECIES[id]) SPECIES[id].trait = t;
// MORE CARDS (2026-11-18, the user's goal of 1000 cards; they chose "real art + 2 variant kinds"). Zenonia's monster art is all in use,
// so these come from (1) the heroes, (2) Zenonia 2's last five character sprites (tools/build_extra_npcs2.py) and (3) two variants of
// every regular monster: ELITE (its gold-rimmed captain: 30% tougher, its skill a step up in kind, e.g. a dash becomes a beam; dropped by elite foes, foeelite.js) and
// GIANT (a huge, differently coloured kin: much tougher and slower, a heavy ground skill, dropped by the side areas' Alphas).
// A variant shares its monster's sprite (D.monsters[vid] is the same bank) and is told apart by SPECIES[vid].variant (morecards.js
// draws the gold rim or the giant's colours and size).
const HERO_CARDS = {
  h00: [0, 'Berserker', 'brutal', 'Battle Frenzy', ['Cleaving Rage', 'dash', 'fire', FX.FLAME]],
  h01: [1, 'Paladin', 'barrier', 'Holy Oath', ['Judgement', 'pillar', 'holy', FX.HOLY]],
  h02: [2, 'Assassin', 'crit', 'Silent Step', ['Shadow Fang', 'dash', 'dark', FX.VORTEX]],
  h03: [3, 'Mage', 'mana', 'Arcane Study', ['Firestorm', 'rain', 'fire', FX.METEOR]],
  h04: [4, 'Summoner', 'mana', 'Pact Keeper', ['Call of Beasts', 'summon', 'earth', FX.ROCKS]],
  h05: [5, 'Martial Artist', 'frenzy', 'Iron Body', ['Hundred Fists', 'nova', 'wind', FX.WIND]],
  h06: [6, 'Lu', 'barrier', 'Holy Knight', ['Sacred Blade', 'beam', 'holy', FX.BEAM]],
  h07: [7, 'Ecne', 'burst', 'Shooter', ['Rocket Barrage', 'rain', 'fire', FX.EXPLODE]],
  h08: [8, 'Morpice', 'frost', 'Magician', ['Frost Nova', 'nova', 'ice', FX.ICE]],
  h09: [9, 'Daza', 'unstop', 'Warrior', ['Earth Splitter', 'quake', 'earth', FX.ROCKS]],
  h10: [10, 'Iron Sentinel', 'hide', 'Monster Knight', ['Iron Charge', 'dash', 'earth', FX.SPIKE]],
  h11: [11, 'Chef Daddy', 'regen', 'Head Chef', ['Flambe', 'nova', 'fire', FX.FLAME]],
  h12: [12, 'OmegaKingX', 'brutal', 'Brawler', ['King Strike', 'dash', 'lightning', FX.LIGHTNING]],
  h13: [13, 'Archer', 'swift', 'Ranger', ['Arrow Rain', 'rain', 'wind', FX.WIND]],
  h14: [14, 'Regret', 'brutal', 'Hooded Blade', ['Crimson Arc', 'nova', 'dark', FX.VORTEX]],
  h15: [15, 'Unknown', 'brutal', 'Storm Blade', ['Azure Arc', 'dash', 'lightning', FX.LIGHTNING]],
};
for (const [id, [cls, name, sig, trait, [n, a, el, fx]]] of Object.entries(HERO_CARDS)) SPECIES[id] = { name, hero: cls, sig, trait, spell: { n, a, el, fx, icon: 31 } };
const NPC_CARDS2 = {
  nz067: ['z067', 'Hunter Hask', 'crit', 'Patient Aim', ['Long Shot', 'beam', 'wind', FX.WIND]],
  nz068: ['z068', 'Strongman Brok', 'brutal', 'Twelve Barrels', ['Barrel Toss', 'quake', 'earth', FX.ROCKS]],
  nz069: ['z069', 'Scholar Pell', 'mana', 'Footnotes', ['Ink Storm', 'rain', 'dark', FX.VORTEX]],
  nz070: ['z070', 'Fern', 'regen', 'Green Thumbs', ['Sprout Burst', 'nova', 'poison', FX.STORM]],
  nz071: ['z071', 'Farmer Tuck', 'hide', 'Good Hat', ['Pitchfork Toss', 'bolt', 'earth', FX.SPIKE]],
};
for (const [id, [npc, name, sig, trait, [n, a, el, fx]]] of Object.entries(NPC_CARDS2)) if (D.npcs[npc]) { SPECIES[id] = { name, npc, sig, trait, spell: { n, a, el, fx, icon: 31 } }; NPC_CARDS[id] = NPC_CARDS2[id]; }
NPC_CARD_IDS.push(...Object.keys(NPC_CARDS2).filter(id => SPECIES[id]), ...Object.keys(HERO_CARDS).filter(id => SPECIES[id] && id !== 'h15'));   // (summons and chests give them, like townsfolk; h15, the hidden hero, never)
if (SPECIES.h15) SPECIES.h15.hush = true;   // (hush: in no list the player can read, so a hidden hero stays hidden: book.js, tools/wiki_dump_page.js)
// (2026-11-18, the user: "yes, add more"): eleven more kinds, so every regular monster has 13 versions and the game passes 1000 cards.
// The eight ELEMENT kinds turn the monster's skill to their element (a monster already of that element moves its skill a step up
// instead); ANCIENT, LITTLE and CRYSTAL keep the element. These appear in the Wilds themselves (morecards.js: a few of a zone's spawns
// come as one of that zone's kinds) and drop their own cards. pfx: the id prefix; alt: the word used when the monster's name has pre.
const VARIANT_UP = { bolt: 'beam', beam: 'pillar', nova: 'rain', rain: 'nova', dash: 'beam', pillar: 'quake', quake: 'pillar', summon: 'nova', ultimate: 'ultimate' };
const VARIANT = {
  elite: { pfx: 'el_', pre: 'Elite', spellPre: 'Gilded', hp: 1.3, dmg: 1.3, spd: 1, up: VARIANT_UP },
  giant: { pfx: 'gi_', pre: 'Giant', spellPre: 'Colossal', hp: 1.8, dmg: 1.4, spd: 0.8, up: { bolt: 'quake', beam: 'quake', dash: 'quake', nova: 'quake', rain: 'pillar', pillar: 'quake', quake: 'nova', summon: 'quake', ultimate: 'ultimate' } },
  frost: { pfx: 'fr_', pre: 'Frost', alt: 'Rime', spellPre: 'Frozen', el: 'ice', hp: 1.1, dmg: 1.05, spd: 0.95 },
  ember: { pfx: 'em_', pre: 'Ember', alt: 'Cinder', spellPre: 'Blazing', el: 'fire', hp: 1.05, dmg: 1.15, spd: 1 },
  venom: { pfx: 'vn_', pre: 'Venom', alt: 'Blight', spellPre: 'Toxic', el: 'poison', hp: 1.05, dmg: 1.1, spd: 1 },
  storm: { pfx: 'st_', pre: 'Storm', alt: 'Thunder', spellPre: 'Crackling', el: 'lightning', hp: 1, dmg: 1.1, spd: 1.1 },
  shadow: { pfx: 'sh_', pre: 'Shadow', alt: 'Umbral', spellPre: 'Umbral', el: 'dark', hp: 1.05, dmg: 1.15, spd: 1.05 },
  radiant: { pfx: 'ra_', pre: 'Radiant', alt: 'Halo', spellPre: 'Shining', el: 'holy', hp: 1.15, dmg: 1.05, spd: 1 },
  stone: { pfx: 'so_', pre: 'Stone', alt: 'Granite', spellPre: 'Granite', el: 'earth', hp: 1.3, dmg: 1.05, spd: 0.85 },
  gale: { pfx: 'ga_', pre: 'Gale', alt: 'Zephyr', spellPre: 'Whirling', el: 'wind', hp: 0.95, dmg: 1.05, spd: 1.2 },
  ancient: { pfx: 'an_', pre: 'Ancient', alt: 'Elder', spellPre: 'Elder', hp: 1.5, dmg: 1.25, spd: 0.9, up: VARIANT_UP },
  little: { pfx: 'li_', pre: 'Little', alt: 'Tiny', spellPre: 'Tiny', hp: 0.7, dmg: 0.8, spd: 1.25 },
  crystal: { pfx: 'cr_', pre: 'Crystal', alt: 'Prism', spellPre: 'Prismatic', hp: 1.2, dmg: 1.1, spd: 1, up: { bolt: 'rain', beam: 'nova', nova: 'beam', rain: 'bolt', dash: 'nova', pillar: 'beam', quake: 'rain', summon: 'beam', ultimate: 'ultimate' } },
};
const VARIANT_IDS = [];
for (const id of Object.keys(SPECIES).sort()) {
  const S = SPECIES[id];
  if (!D.monsters[id] || S.npc || S.arcana || S.chef || S.ki || S.variant || /^r/.test(id) || id === 'merc' || id === 'omega' || !S.spell) continue;
  for (const [kind, V] of Object.entries(VARIANT)) {
    const el = V.el || S.spell.el, same = V.el && V.el === S.spell.el, a = V.up ? V.up[S.spell.a] || S.spell.a : same ? VARIANT_UP[S.spell.a] || S.spell.a : S.spell.a;
    const word = V.alt && new RegExp(`\b${V.pre}\b`, 'i').test(S.name) ? V.alt : V.pre;
    const vid = V.pfx + id, sp = { ...S.spell, n: `${V.spellPre} ${S.spell.n.replace(new RegExp(`^${V.spellPre} `), '')}`, a, el };
    delete sp.accent; delete sp.accentPair;
    SPECIES[vid] = { ...S, name: `${word} ${S.name}`, hp: Math.round((S.hp || 30) * V.hp), dmg: Math.round((S.dmg || 5) * V.dmg), spd: Math.round((S.spd || 40) * V.spd), variant: kind, base: id, spell: sp };
    D.monsters[vid] = D.monsters[id]; VARIANT_IDS.push(vid);
  }
}
// the sprite a card's character is drawn with: its monster bank, or its NPC bank (Arcana and Chef cards have none)
const charBank = sp => D.monsters[sp] || (SPECIES[sp] && SPECIES[sp].npc && D.npcs[SPECIES[sp].npc]) || null;
// a passive's display name: the character's own trait name when it has one
const passiveName = p => p.trait || PASSIVES[p.id].name;
// Every card skill is its own: besides its name, archetype and element, each gets a TWIST (something extra it does)
// and its own look (which of its element's effects it plays, a shade of the colour and a size). Cards that share an
// archetype and an element always differ in twist, effect and shade, so no two skills look or work the same.
const TWISTS = {
  echo:   { name: 'Echo',       d: 'strikes the spot again a moment later (40%)' },
  chain:  { name: 'Chain',      d: 'arcs to two more foes nearby (50%)' },
  vortex: { name: 'Vortex',     d: 'drags nearby foes into the blast' },
  shatter:{ name: 'Shatter',    d: 'cracks armour: +25% damage taken for 4s' },
  drain:  { name: 'Drain',      d: 'heals you for 20% of the damage' },
  chill:  { name: 'Chill',      d: 'slows foes it hits for 1.5s' },
  stagger:{ name: 'Stagger',    d: 'knocks foes far back and stuns them' },
  scatter:{ name: 'Scatter',    d: 'three smaller blasts burst around the target' },
  ward:   { name: 'Ward',       d: 'shields you for 10% of your max HP' },
  haste:  { name: 'Haste',      d: '+25% move speed for 3s' },
  refund: { name: 'Refund',     d: 'gives back 40% of its MP' },
  keen:   { name: 'Keen',       d: '+40% chance to crit' },
  blaze:  { name: 'Lingering',  d: 'leaves a field that keeps hitting for 1.5s' },
};
// SUPPORT CARDS: ten kinds of heal and buff with ten cards each, weakest and cheapest first, the best worth a long wait. They use a spell
// slot like any card and go on the hero (combat.js supportCast). A buff is a timed addition to one of the hero's passives; rank adds 10% a step.
//   name of the kind · element · the passive (or `now`: at once) · base amount · how it reads · the signature passive on the card · the cards
const SUPPORT = {
  heal:   { label: 'Heal', el: 'holy', now: 'hp', base: 30, sig: 'regen', fmt: v => `Restores ${v}% of your max HP`, names: ['Mending Light', 'Field Dressing', 'Second Wind', 'Sunlit Balm', "Healer's Touch", 'Dawn Prayer', 'Spring Water', "Angel's Breath", 'Phoenix Tear', 'Full Restoration'] },
  regen:  { label: 'Regeneration', el: 'poison', k: 'regen', base: 1, sign: '', unit: '%/s', sig: 'regen', fmt: (v, s) => `Heal ${v}% of your max HP a second for ${s} s`, names: ['Slow Mending', 'Moss Poultice', 'Rooted Vigor', 'Green Pulse', 'Forest Breath', 'Herbal Wrap', 'Verdant Tide', 'Evergreen', 'Heartwood', "World Tree's Sap"] },
  power:  { label: 'Attack', el: 'fire', k: 'brutal', base: 40, sig: 'brutal', fmt: (v, s) => `+${v}% damage for ${s} s`, names: ['Battle Cry', 'Rage Spark', 'Blood Drum', 'War Paint', 'Burning Resolve', "Giant's Grip", 'Red Mist', 'Titan Strength', 'Berserk Heart', 'Wrath of Kings'] },
  guard:  { label: 'Defence', el: 'earth', k: 'hide', base: 25, sign: '-', sig: 'hide', fmt: (v, s) => `-${v}% damage taken for ${s} s`, names: ['Stone Skin', 'Iron Stance', 'Brace', 'Bark Hide', 'Turtle Shell', 'Granite Guard', "Mountain's Patience", "Knight's Oath", 'Adamant Body', 'Unbroken'] },
  speed:  { label: 'Speed', el: 'wind', k: 'swift', base: 30, sig: 'swift', fmt: (v, s) => `+${v}% move speed for ${s} s`, names: ['Light Feet', 'Tailwind', 'Quickstep', 'Gale Boots', "Hare's Dash", 'Swift Current', 'Wind Rider', 'Slipstream', 'Storm Runner', 'Lightning Legs'] },
  fury:   { label: 'Attack Speed', el: 'lightning', k: 'frenzy', base: 30, sig: 'frenzy', fmt: (v, s) => `+${v}% attack speed for ${s} s`, names: ['Quick Hands', 'Sparking Nerves', 'Flurry', 'Rapid Blows', 'Static Charge', 'Thunder Pulse', 'Hundred Cuts', 'Frenzied Dance', 'Storm of Steel', 'Blur of Blades'] },
  crit:   { label: 'Critical', el: 'dark', k: 'crit', base: 30, sig: 'crit', fmt: (v, s) => `+${v}% crit chance for ${s} s`, names: ['Keen Sight', 'Hawk Eye', 'Steady Aim', 'Weak Point', 'Killer Instinct', 'Deadly Focus', "Sniper's Calm", 'Fatal Mark', "Assassin's Eye", 'Eye of the Reaper'] },
  dodge:  { label: 'Dodge', el: 'wind', k: 'evade', base: 25, sig: 'evade', fmt: (v, s) => `+${v}% dodge for ${s} s`, names: ['Side Step', 'Shadow Step', 'Smoke Veil', 'Blink Stance', 'Ghost Walk', 'Mist Form', 'Phantom Dance', 'Mirror Image', 'Vanishing Act', 'Untouchable'] },
  shield: { label: 'Shield', el: 'ice', now: 'shield', base: 25, sign: '', sig: 'barrier', fmt: v => `A shield worth ${v}% of your max HP`, names: ['Frost Ward', 'Ice Barrier', 'Glass Aegis', 'Crystal Shell', 'Winter Wall', 'Snow Mantle', 'Prism Guard', 'Glacier Plate', 'Diamond Dome', 'Eternal Winter'] },
  mana:   { label: 'Mana', el: 'holy', now: 'mp', base: 40, sig: 'mana', fmt: v => `Restores ${v}% of your max MP`, names: ['Mana Sip', 'Spirit Well', 'Clear Mind', 'Deep Breath', 'Moon Water', 'Starlit Thought', 'Arcane Font', "Sage's Calm", 'Ocean of Mind', 'Infinite Well'] },
};
// the ten steps: strength, seconds, MP, cooldown in seconds, and what comes with it on some
const SUPPORT_STEPS = [[0.5, 8, 8, 10], [0.6, 10, 10, 12], [0.7, 12, 12, 14], [0.8, 10, 14, 14, { shield: 8 }], [0.9, 14, 16, 16], [1, 12, 18, 18, { hp: 10 }], [1.1, 16, 20, 20], [1.25, 10, 24, 22, { mp: 15 }], [1.4, 14, 28, 26], [1.7, 18, 36, 34, { cure: true }]];
const SUPPORT_ALSO = o => !o ? '' : o.shield ? `, and a shield of ${o.shield}% max HP` : o.hp ? `, and heals ${o.hp}% max HP` : o.mp ? `, and restores ${o.mp}% max MP` : ', and cures poison, burns and slows';
const SUPPORT_CARDS = [];
for (const [key, C] of Object.entries(SUPPORT)) C.names.forEach((n, i) => {
  const [f, secs, mp, cd, also] = SUPPORT_STEPS[i], v = Math.round(C.base * f * 100) / 100, id = `sup_${key}${i}`;
  SPECIES[id] = { name: n, arcana: true, support: true, sig: C.sig, trait: C.label, spell: { n, a: 'nova', el: C.el, fx: FX.HOLY, icon: 31, sx: 'support', mp, cd: cd * 1000, sup: { now: C.now, k: C.k, v, secs, also, label: C.label, fmt: C.fmt, sign: C.sign ?? '+', unit: C.unit || '%' }, d: `${C.fmt(v, secs)}${SUPPORT_ALSO(also)}. Stronger at higher ranks` } };
  SUPPORT_CARDS.push(id);
});
const EL_FX = { fire: [FX.FLAME, FX.EXPLODE, FX.METEOR], ice: [FX.ICE, FX.STORM, FX.BEAM], lightning: [FX.LIGHTNING, FX.STORM, FX.BEAM],
  earth: [FX.ROCKS, FX.SPIKE, FX.METEOR], wind: [FX.WIND, FX.STORM, FX.SPIKE], dark: [FX.VORTEX, FX.BEAM, FX.EXPLODE],
  poison: [FX.ROCKS, FX.STORM, FX.SPIKE], holy: [FX.HOLY, FX.BEAM, FX.LIGHTNING] };
{
  const TW = Object.keys(TWISTS), groups = {};
  for (const id of Object.keys(SPECIES).sort()) { if (SPECIES[id].chef) continue; const s = SPECIES[id].spell; (groups[s.a + '|' + s.el] = groups[s.a + '|' + s.el] || []).push(id); }
  Object.values(groups).forEach((list, gi) => list.forEach((id, i) => {
    const s = SPECIES[id].spell;
    s.tw = TW[(gi * 5 + i) % TW.length];
    if (!SPECIES[id].arcana) s.fx = EL_FX[s.el][(gi + i) % EL_FX[s.el].length];
    s.hue = ((i * 37 + gi * 13) % 51) - 25; s.fxs = 0.85 + ((i * 7 + gi * 3) % 5) * 0.1;
  }));
}
// EVERY SKILL ITS OWN LOOK: each card keeps its Zenonia effect and adds an accent of its own from the Elemental Spellcraft art the Arcana
// don't use, in its element's colour (not the Ki cards or OmegaKingX, and the Arcana have their own art). No art, colour and shade is dealt
// twice: a card's own element comes first, then the art used least, in the colour furthest from its other uses. Each is `c_<card>`.
const EL_HUE = { fire: 20, ice: 200, lightning: 52, earth: 32, wind: 155, dark: 275, poison: 95, holy: 45 };
const EL_SHADE = [0, -22, 22, -40, 40];   // the same art in the same element takes a different shade of it
const EX_EL = { fire: 'fire', ice: 'ice', water: 'ice', lightning: 'lightning', earth: 'earth', wind: 'wind', dark: 'dark', void: 'dark', poison: 'poison', holy: 'holy' };
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
{
  const taken = new Set(Object.values(SPECIES).flatMap(S => S.spell ? [S.spell.vfx, S.spell.burst, S.spell.cast, S.spell.art] : []).concat(['ex_holy_impact_large', 'ex_level_up_pillar'])), uses = {}, FX2 = window.SPELL_FX || {};
  const Arts = Object.keys(FX2).filter(k => /^ex_/.test(k) && !taken.has(k)).sort().map(key => ({ key, el: EX_EL[key.split('_')[1]] || 'holy' }));
  for (const id of Object.keys(SPECIES).sort()) {
    const S = SPECIES[id], s = S.spell; if (S.ki || (S.arcana && !S.support) || id === 'omega' || !s || !Arts.length) continue;
    const target = EL_HUE[s.el] ?? 200, score = A => { const U = uses[A.key] || []; return [U.filter(e => e === s.el).length, A.el === s.el ? 0 : 1, U.length, -Math.min(180, ...U.map(e => hueGap(EL_HUE[e], target)))]; };
    const A = Arts.slice().sort((x, y) => { const a = score(x), b = score(y); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; })[0];
    const U = uses[A.key] = uses[A.key] || [], shade = EL_SHADE[U.filter(e => e === s.el).length]; U.push(s.el);
    const turn = target + shade - EL_HUE[A.el]; FX2[`c_${id}`] = { ...FX2[A.key], solid: true, tint: turn ? `hue-rotate(${turn}deg)` : null };
    s.accent = `c_${id}`; s.accentPair = `${A.key}|${s.el}|${shade}`; if (S.support) s.art = s.accent;
  }
}
const CHEF_CARDS = Object.keys(SPECIES).filter(id => SPECIES[id].chef);
const ARCANA_CARDS = Object.keys(ARCANA);

// ---------- zones (adventure fields west of town) ----------
// Each zone is a real Zenonia map (see build_rpg.py MAPS); tint sets the mood.
const ZONES = [
  { name: 'Verdant Fields', map: 'z0', ranks: [0, 3], tint: null, mobs: ['002', '006', '029', '005', '011', '003', '009'], mobs2: ['203', '204', '205', '208', '210', '211', '202'], count: 16, desc: 'Sunny forest meadows. F–C rank.' },
  { name: 'Twilight Grove', map: 'z1', ranks: [2, 5], tint: '#7d86c4', mobs: ['008', '012', '013', '020', '023', '007', '028', '011'], mobs2: ['209', '217', '223', '234', '219', '221'], count: 16, desc: 'The woods after dark. D–A rank.' },
  { name: 'Skyreach Isles', map: 'z2', ranks: [4, 7], tint: null, mobs: ['010', '001', '019', '022', '017', '014', '025', '027'], mobs2: ['216', '222', '201', '207', '214', '239'], count: 16, desc: 'Cloud islands high above the world. B–SS rank.' },
  { name: 'Frozen Abyss', map: 'z3', ranks: [6, 9], tint: '#c8d4ff', mobs: ['004', '021', '024', '026', '018', '030', '016'], mobs2: ['226', '243', '232', '241'], count: 14, desc: 'An ice cavern at the end of the world. S–SSS+ rank.' },
  { name: 'Sunscorch Desert', map: 'z1d', ranks: [7, 9], tint: null, mobs: ['014', '016', '004', '028', '010', '001'], mobs2: ['217', '223', '234', '241', '209'], cardMob: '241', bookHome: ['217', '223', '234', '241'], count: 10, desc: 'Sun-baked sands before the Sun Temple. A–SSS+ rank.' },   // (west of the Frozen Abyss, on the road to the temple: desert.js)
];
// A and above are a real find: a card or piece of gear that drops at those ranks passes this roll to stay at A at all (or falls to
// B), and again for every rank above A. Rewards you earn outright (bosses, quests, the shop) don't use it.
const RARE = { from: 5, keep: 0.2 };
function rareGate(t) { if (t < RARE.from) return t; if (Math.random() >= RARE.keep) return RARE.from - 1; let r = RARE.from; while (r < t && Math.random() < RARE.keep) r++; return r; }
function rollRank(zone) {
  // weighted toward the low end of the zone; each step up is ~45% as likely
  const [a, b] = zone.ranks;
  let t = a;
  while (t < b && Math.random() < 0.45) t++;
  return t;
}

// ---------- monster passives ----------
function monsterPassives(sp, tier) {
  const sig = SPECIES[sp].sig;
  const list = [{ id: sig, tier }];
  const pool = PASSIVE_IDS.filter(p => p !== sig);
  while (list.length < tier + 1 && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    list.push({ id: pool.splice(i, 1)[0], tier });
  }
  return list;
}

// ---------- cards ----------
function makeCard(sp, tier) { return { uid: uid(), sp, tier }; }
function cardName(c) {
  if (c.fusion) return c.name;
  return SPECIES[c.sp].name;
}
function cardPassives(c) {
  if (c.fusion) return fuseInside(c).flatMap(x => cardPassives(x));   // a fused card carries every passive of the cards merged into it, at full strength
  if (SPECIES[c.sp].sigs) return SPECIES[c.sp].sigs.map(([id, trait]) => ({ id, tier: c.tier, mul: c.sun ? 1.25 : 1, trait }));   // (the Ki Bomb carries five)
  return [{ id: SPECIES[c.sp].sig, tier: c.tier, mul: c.sun ? 1.25 : 1, trait: SPECIES[c.sp].trait, note: SPECIES[c.sp].note }];   // (c.sun: a Sunforged card, trials.js)
}
// a support card at its rank: the amount, how it reads in full, and the short form that takes the place of power on the card
const supportAt = (S, t) => { const r = S.v * (S.flat ? 1 : 1 + t * 0.1), v = r < 10 ? Math.round(r * 10) / 10 : Math.round(r); return { v, text: `${S.fmt(v, S.secs)}${SUPPORT_ALSO(S.also)}`, stat: `${S.sign}${v}${S.unit}` }; };
const spellPow = sp => sp.stat || sp.power;   // what a card shows as its strength
function cardSpell(c) {
  if (c.fusion) return null;
  const s = SPECIES[c.sp].spell, a = ARCH[s.a];
  const t = c.tier, sa = s.sup && supportAt(s.sup, t), M = s.form != null ? SKILL_MODS[s.mod] : {};
  return {
    name: s.n, arch: s.a, el: s.el, fx: s.fx, icon: s.icon, sp: c.sp, tier: t,
    power: Math.max(1, Math.round((14 + 7 * t) * a.pow * (1 + t * 0.08) * (M.pow || 1) * CARD_DMG_K)),
    mp: Math.round((s.mp || a.mp) * (M.mp || 1)), cd: (s.cd || a.cd) * (1 - t * 0.03) * (M.cd || 1) * CARD_CD_K, form: s.form, mod: s.mod, formText: s.form != null ? skillText(s) : null, sx: s.sx, desc: sa ? sa.text : s.d, stat: sa ? sa.stat : null, vfx: s.vfx, accent: s.accent, sup: s.sup, burst: s.burst, castFx: s.cast, tw: s.tw, hue: s.hue || 0, fxs: s.fxs || 1,
    count: s.a === 'rain' ? 3 + Math.floor(t / 2) : s.a === 'bolt' ? 1 + Math.floor(t / 3) : 1,
    radius: Math.round((38 + t * 4) * (M.rad || 1)),
    status: t >= 6 || !!s.always,  // S+ adds the element status (some chef skills always do)
  };
}
function spellDesc(sp) {
  if (sp.sup) return `${sp.sup.label} · ${sp.desc} · ${sp.mp} MP.`;
  const e = ELEMENTS[sp.el];
  let s = `${ARCH[sp.arch].name} · ${e.name} · ${sp.power} power · ${sp.mp} MP. ${sp.formText || `${cap(ARCH[sp.arch].desc)}.`}`;
  if (sp.arch === 'rain') s += ` ${sp.count} strikes.`;
  if (sp.arch === 'bolt' && sp.count > 1) s += ` ${sp.count} projectiles.`;
  const ch = !sp.status && typeof STATUS_CHANCE !== 'undefined' && STATUS_CHANCE.els.includes(sp.el) ? Math.round((STATUS_CHANCE.base + STATUS_CHANCE.per * (sp.tier || 0)) * 100) : 0;   // (below S+: a chance each cast, elemreact.js)
  s += sp.status ? ` S+ bonus: ${e.desc}.` : ch ? ` ${ch}% chance each cast: ${e.desc}; always at S+.` : ' (S+ rank adds ' + e.desc + ')';
  return s;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------- fusion ----------
function fuseCards(cards) {
  const top = Math.max(...cards.map(c => c.tier));
  const tier = Math.min(9, top + (cards.length >= 3 ? 1 : 0));
  const parts = cards.map(c => c.fusion ? c.name.split(' ')[0] : SPECIES[c.sp].name.split(' ').pop());
  const prefixes = ['Chimera', 'Twin', 'Trinity', 'Eclipse', 'Ragnarok', 'Astral'];
  const name = `${prefixes[(cards.length - 2) * 2 + (tier >= 6 ? 1 : 0)] || 'Chimera'} ${parts.join('-')}`;
  return { uid: uid(), fusion: cards.map(c => JSON.parse(JSON.stringify(c))), tier, name };
}
// (2026-12-26, the user: SSS+ "makes them stronger") A fusion ascended at the Raid Trader (raidtrader.js) counts every card inside it as SSS+:
// power, spell effects and passives. It is known by its rank: SSS+ although its cards alone would not have made it so (fuseCards). The
// cards kept inside don't change, level cards follow their own level, and cards ascended before this day gain it too.
const fuseAscended = c => !!(c && c.fusion && c.tier === 9 && Math.max(...c.fusion.map(x => x.tier || 0)) + (c.fusion.length >= 3 ? 1 : 0) < 9);
const FUSE_UP = new WeakMap();   // (each inner card's SSS+ copy, made once: fusionPower runs every frame)
function fuseLift(x) {
  if (x.fusion) { let u = FUSE_UP.get(x); if (!u) FUSE_UP.set(x, u = { ...x, tier: 9, fusion: x.fusion.map(fuseLift) }); return u; }
  if (x.hl || (x.tier || 0) >= 9) return x;
  let u = FUSE_UP.get(x); if (!u) FUSE_UP.set(x, u = { ...x, tier: 9 }); return u;
}
const fuseInside = c => (fuseAscended(c) ? c.fusion.map(fuseLift) : c.fusion);
function fusionSpells(c) { return fuseInside(c).flatMap(x => x.fusion ? fusionSpells(x) : [cardSpell(x)]); }
function fusionPower(c) {
  const sum = fusionSpells(c).reduce((s, sp) => s + sp.power, 0);
  return Math.round(sum * (c.fusion.length >= 3 ? 2.2 : 1.5));
}
function cardIconSpecies(c) { return c.fusion ? c.fusion[0].sp || cardIconSpecies(c.fusion[0]) : c.sp; }

// ---------- gear ----------
// Six equipment slots, as in the inventory book: HEAD · BODY · WEAPON · ACCESSORY · BOOTS · TRINKET
const GEAR_SLOTS = ['head', 'body', 'weapon', 'accessory', 'boots', 'trinket'];
const SLOT_LABEL = { head: 'HEAD', body: 'BODY', weapon: 'WEAPON', accessory: 'ACCESSORY', boots: 'BOOTS', trinket: 'TRINKET' };
const GEAR_NAMES = {
  weapon: ['Rusty', 'Iron', 'Steel', 'Mithril', 'Runed', 'Ancestral', 'Dragonbone', 'Celestial', 'Godslayer', 'Genesis'],
  head: ['Cloth', 'Leather', 'Iron', 'Horned', 'Knight', 'Warden', 'Titan', 'Seraph', 'Eternal', 'Primordial'],
  body: ['Cloth', 'Leather', 'Chain', 'Scale', 'Plate', 'Warden', 'Titan', 'Seraph', 'Eternal', 'Primordial'],
  boots: ['Worn', 'Leather', 'Swift', 'Ranger', 'Wind', 'Gale', 'Storm', 'Comet', 'Zephyr', 'Lightspeed'],
  accessory: ['Pebble', 'Copper', 'Silver', 'Jade', 'Sapphire', 'Ruby', 'Starfall', 'Void', 'Phoenix', 'Infinity'],
  trinket: ['Bone', 'Brass', 'Silver', 'Moon', 'Sun', 'Dragon', 'Star', 'Void', 'Phoenix', 'Genesis'],
};
const SLOT_KIND = { head: 'Helm', body: 'Armor', boots: 'Boots', accessory: 'Ring', trinket: 'Amulet' };
// ItemIcon index ranges per slot (rows of the game's item icon sheet)
const SLOT_ICONS = { head: [32, 47], body: [48, 63], boots: [64, 79], accessory: [112, 127], trinket: [88, 95] };
// Rolled stats: on top of its slot's own, a piece carries extra stats by rank (the first names it: a Fierce Iron Helm), and from
// rank C up its passives, so nothing above the bottom ranks is a bare number or two.
const GEAR_ROLLS = {
  count: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4], passives: [0, 0, 0, 1, 1, 2, 2, 2, 3, 3],
  pool: [{ k: 'atk', name: 'Fierce', v: t => 1 + t * 1.2 }, { k: 'hp', name: 'Stalwart', v: t => 6 + t * 7 }, { k: 'def', name: 'Guarding', v: t => 1 + t * 0.5 }, { k: 'crit', name: 'Keen', v: t => 1 + t * 0.4 }, { k: 'mp', name: 'Arcane', v: t => 3 + t * 3 }, { k: 'spd', name: 'Swift', v: t => 1 + t * 0.6 }],
};
// QUALITY: every piece rolls one, which scales its stats (the stars on its socket). SETS: from rank D up a piece may belong to a set;
// worn together, 2, 4 and 6 pieces of one set each add a passive, as strong as the set's lowest-ranked worn piece allows.
const GEAR_QUALITY = [{ name: 'Plain', mul: 1, w: 60 }, { name: 'Fine', mul: 1.12, w: 28 }, { name: 'Superior', mul: 1.28, w: 10 }, { name: 'Masterwork', mul: 1.5, w: 2 }];
const GEAR_SETS = {
  ember: { name: 'Emberforged', col: '#ff7a3a', steps: ['brutal', 'last', 'burst'] }, warden: { name: 'Warden', col: '#6aa8e8', steps: ['hide', 'barrier', 'thorns'] },
  gale: { name: 'Galewalker', col: '#6ae8b0', steps: ['swift', 'evade', 'frenzy'] }, blood: { name: 'Bloodbound', col: '#e84a5a', steps: ['regen', 'vamp', 'unstop'] },
  night: { name: 'Nightstalker', col: '#a87aff', steps: ['crit', 'venom', 'frenzy'] }, frost: { name: 'Frostsworn', col: '#9fe8ff', steps: ['frost', 'mana', 'hide'] },
};
const GEAR_SET = { from: 2, chance: 0.35, at: [2, 4, 6] };
function rollQuality() { let k = Math.random() * 100, q = 0; for (const Q of GEAR_QUALITY) { if (k < Q.w) break; k -= Q.w; q++; } return Math.min(q, GEAR_QUALITY.length - 1); }
// the sets you are wearing: { id: { n pieces, low rank } }
function wornSets(pr) {
  const out = {};
  for (const s of GEAR_SLOTS) { const g = pr.gear.find(x => x.uid === pr.eq[s]); if (!g || !g.set) continue; const S = out[g.set] || (out[g.set] = { n: 0, low: 9 }); S.n++; S.low = Math.min(S.low, g.tier); }
  return out;
}
// GEAR YOU CAN SEE: a full set of six sends motes of its colour rising round the hero (world.js shineMotes). There is no outline.
function gearShine(pr) {
  const W = wornSets(pr), id = Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0]; if (id && W[id].n >= GEAR_SET.at[0]) return { col: GEAR_SETS[id].col, n: W[id].n };
  const worn = GEAR_SLOTS.map(s => pr.gear.find(x => x.uid === pr.eq[s])); if (!worn.every(Boolean)) return null;
  const low = Math.min(...worn.map(g => g.tier)); return low >= 5 ? { rank: low, n: 2 } : null;
}
function setPassives(pr) {
  const out = [], W = wornSets(pr);
  for (const id in W) GEAR_SET.at.forEach((need, i) => { if (W[id].n >= need) out.push({ id: GEAR_SETS[id].steps[i], tier: Math.max(1, W[id].low - 1), mul: 1 }); });
  return out;
}
// "Emberforged 3/6: 2 Brutal ✔ · 4 Last Stand · 6 Death Burst"
function setLine(pr, id) { const S = GEAR_SETS[id], n = (wornSets(pr)[id] || { n: 0 }).n; return `${S.name} ${n}/6: ${S.steps.map((p, i) => `${GEAR_SET.at[i]} ${PASSIVES[p].name}${n >= GEAR_SET.at[i] ? ' ✔' : ''}`).join(' · ')}`; }
function makeGear(slot, tier, cls) {
  const r = () => rand(0.85, 1.15);
  const g = { uid: uid(), slot, tier, stats: {} };
  const st = g.stats;
  if (slot === 'weapon') {
    st.atk = Math.round((4 + tier * 5) * r());
    g.look = Math.min(9, tier);
    g.icon = CLASSES[cls].icon + (CLASSES[cls].focus ? 0 : Math.min(tier, 7) % 4);
    g.name = `${GEAR_NAMES.weapon[tier]} ${CLASSES[cls].weapon}`;
    g.cls = cls;
  } else {
    if (slot === 'head') { st.hp = Math.round((8 + tier * 9) * r()); st.def = Math.round((1 + tier * 0.72) * r()); }
    if (slot === 'body') { st.hp = Math.round((15 + tier * 16) * r()); st.def = Math.round((1 + tier * 1.2) * r()); }
    if (slot === 'boots') { st.def = Math.round((1 + tier * 0.5) * r()); st.spd = Math.round((2 + tier * 1.2) * r()); }
    if (slot === 'accessory') { st.crit = Math.round((2 + tier * 1.6) * r()); st.mp = Math.round((5 + tier * 5) * r()); }
    if (slot === 'trinket') { st.atk = Math.round((1 + tier * 1.8) * r()); st.mp = Math.round((4 + tier * 4) * r()); }
    const [lo, hi] = SLOT_ICONS[slot];
    g.icon = lo + Math.min(hi - lo, tier + randi(0, 3));
    g.name = `${GEAR_NAMES[slot][tier]} ${SLOT_KIND[slot]}`;
  }
  const P = GEAR_ROLLS.pool.filter(a => !(a.k in st)); let prefix = '';
  for (let n = GEAR_ROLLS.count[tier]; n > 0 && P.length; n--) { const a = P.splice(randi(0, P.length - 1), 1)[0]; st[a.k] = Math.max(1, Math.round(a.v(tier) * r())); prefix = prefix || a.name; }
  const n = GEAR_ROLLS.passives[tier];
  if (n) {
    g.bonus = [];
    while (g.bonus.length < n) {
      const id = pick(GEAR_BONUS_IDS);   // (no Regeneration or Mana Font: they only work at SSS+, and a gear bonus is 3 ranks lower)
      if (!g.bonus.some(b => b.id === id)) g.bonus.push({ id, tier: Math.max(1, tier - 3), mul: 1 });
    }
  }
  g.q = rollQuality(); if (g.q) for (const k in st) st[k] = Math.ceil(st[k] * GEAR_QUALITY[g.q].mul);
  if (tier >= GEAR_SET.from && Math.random() < GEAR_SET.chance) { g.set = pick(Object.keys(GEAR_SETS)); prefix = GEAR_SETS[g.set].name; }
  if (Z2_GEAR.weapon0 && Math.random() < Z2_GEAR_CHANCE) z2Look(g, slot, tier, cls);
  if (prefix) g.name = `${prefix} ${g.name}`;
  return g;
}

// ---------- Zenonia 2 items ----------
// Every Zenonia 2 item (assets/items2.js: [icon, name, category, sub, class, level]) can drop.
// Equipment keeps this game's stats for its slot and rank, and takes the Zenonia 2 name and icon.
// Everything else (potions, food, materials, keys, relic boxes…) drops as "goods" kept in the bag.
const Z2_GEAR_CHANCE = 0.6;
const Z2_SUB_SLOT = { 0: 'weapon', 1: 'head', 2: 'body', 3: 'accessory', 4: 'boots', 5: 'trinket', 6: 'trinket', 7: 'accessory', 8: 'accessory', 9: 'trinket' };
// our class -> Zenonia 2 weapon line (0 swords, 1 pistols, 2 armlets, 3 knuckles)
const Z2_WEAPON_LINE = [0, 0, 0, 2, 2, 3, 0, 1, 2, 3, 0];
Z2_WEAPON_LINE[14] = 0;   // Regret finds swords
Z2_WEAPON_LINE[15] = 0;   // and so does Unknown
const Z2_GEAR = {}, Z2_GOODS = [], Z2_ITEM = {};
(function buildZ2Items() {
  const groups = {};
  for (const [idx, name, cat, sub, cls, lv] of window.ITEMS2 || []) {
    const it = { idx, name, cat, sub, cls, lv };
    Z2_ITEM[idx] = it;
    const key = cat <= 1 ? (sub === 0 ? 'weapon' + cls : Z2_SUB_SLOT[sub]) + ':' + sub : 'goods:' + sub;
    (groups[key] = groups[key] || []).push(it);
  }
  for (const key in groups) {   // rank each line by required level and spread it over the ten ranks
    const list = groups[key].sort((a, b) => a.lv - b.lv);
    list.forEach((it, i) => {
      it.tier = key.startsWith('goods') ? Math.min(9, Math.floor(it.lv / 20)) : Math.floor(i * 10 / list.length);
      if (key.startsWith('goods')) { Z2_GOODS.push(it); return; }
      const k = key.split(':')[0];
      ((Z2_GEAR[k] = Z2_GEAR[k] || [])[it.tier] = Z2_GEAR[k][it.tier] || []).push(it);
    });
  }
})();
function z2Look(g, slot, tier, cls) {
  const ranks = Z2_GEAR[slot === 'weapon' ? 'weapon' + Z2_WEAPON_LINE[cls] : slot];
  if (!ranks) return;
  let t = tier; while (t > 0 && !ranks[t]) t--;
  const it = pick(ranks[t] || ranks.find(r => r));
  g.name = it.name; g.icon = ITEM2_BASE + it.idx; g.z2 = it.idx;
}
// What a good does when used from the bag
const GOODS_USE = {
  10: { what: 'Restores 35% HP', hp: 0.35 }, 11: { what: 'Restores 20% HP and MP', hp: 0.2, mp: 0.2 },
  12: { what: 'Restores 40% MP', mp: 0.4 }, 26: { what: 'Cures ailments, restores 15% HP', hp: 0.15, cure: true },
  16: { what: 'Fully restores HP and MP', hp: 1, mp: 1 }, 23: { what: 'Restores 50% HP and MP', hp: 0.5, mp: 0.5 },
  24: { what: 'Fully restores HP, cures ailments', hp: 1, cure: true }, 35: { what: 'Open it for a piece of gear', box: true },
};
function goodsInfo(idx) {
  const used = typeof craftUses === 'function' && craftUses(idx); if (used) return `Makes: ${used} (Workshop, Z)`;
  const it = Z2_ITEM[idx];
  const use = GOODS_USE[it.sub]; if (!use && typeof isCurio === 'function' && isCurio(idx)) return 'A curio: the Collector in Hearthvale will pay for one';
  return use ? use.what : it.cat === 3 ? 'Crafting material — a hunter\'s trophy' : 'A curious find from the Zenonia 2 world';
}
// A random good around a rank (lower ranks far more common)
function makeGoods(tier) {
  const mat = typeof craftDrop === 'function' && craftDrop(tier); if (mat) return mat;   // most drops are Workshop materials (craft.js)
  const pool = Z2_GOODS.filter(it => it.tier <= tier + 1);
  const it = pick(pool.length ? pool : Z2_GOODS);
  return { idx: it.idx, name: it.name, icon: ITEM2_BASE + it.idx, tier: it.tier };
}
// Single number for "is this better?": main stats weighted, plus bonus passives.
function gearScore(g) {
  if (!g) return -1;
  const s = g.stats;
  return (s.atk || 0) * 3 + (s.hp || 0) * 0.25 + (s.def || 0) * 2 + (s.crit || 0) * 2 + (s.mp || 0) * 0.3 + (s.spd || 0) * 1.5 +
    (g.bonus || []).reduce((t, b) => t + 6 + b.tier * 2, 0) + (g.set ? 6 : 0);
}
// Equip the best item in each slot (weapons must match the class). Returns the items newly equipped.
function equipBest(pr) {
  const changed = [];
  for (const slot of GEAR_SLOTS) {
    const cur = pr.gear.find(g => g.uid === pr.eq[slot]);
    let best = cur;
    for (const g of pr.gear) {
      if (g.slot !== slot || (slot === 'weapon' && g.cls !== pr.cls) || (typeof partnerHolds === 'function' && partnerHolds(pr, g.uid))) continue;
      if (gearScore(g) > gearScore(best)) best = g;
    }
    if (best && best !== cur) { pr.eq[slot] = best.uid; changed.push(best); }
  }
  return changed;
}
const isUpgrade = (pr, g) => g.slot !== 'weapon' || g.cls === pr.cls ? gearScore(g) > gearScore(pr.gear.find(x => x.uid === pr.eq[g.slot])) : false;
function gearLines(g) {
  const s = g.stats, out = g.q ? [`${'★'.repeat(g.q)} ${GEAR_QUALITY[g.q].name}`] : [];
  if (s.atk) out.push(`+${s.atk} Attack`);
  if (s.hp) out.push(`+${s.hp} HP`);
  if (s.def) out.push(`+${s.def} Defence`);
  if (s.spd) out.push(`+${s.spd} Speed`);
  if (s.crit) out.push(`+${s.crit}% Crit`);
  if (s.mp) out.push(`+${s.mp} MP`);
  (g.bonus || []).forEach(b => out.push(`${PASSIVES[b.id].name}: ${PASSIVES[b.id].fmt(passiveValue(b.id, b.tier))}`));
  if (g.dur != null && typeof gearDurMax === 'function') out.push(g.dur <= 0 ? 'BROKEN — mend it at a Smith' : `Durability ${Math.ceil(g.dur)}/${gearDurMax(g)}`);   // (once it has seen a fight: durability.js)
  return out;
}

// ---------- levels ----------
const MAX_LV = 101;   // (2026-11-26: was 99; the user: "make the level limit 100"; 2026-12-13: 101, REGRESSION, regression.js)
// (REGRESSION: a hero who went back to level 1 needs twice the EXP for every level: regExpMul, regression.js)
// (2026-12-26, the 30 minute list R14: levels 1 to 9 need less, so the first ten minutes bring several)
const expNeed = lv => Math.round(40 * Math.pow(lv, 1.5) * (lv < 6 ? 0.6 : lv < 10 ? 0.8 : 1) * (typeof regExpMul === 'function' ? regExpMul() : 1));
// REGRESSION (regression.js): a hero who walked through the gate at level 101 keeps the stats of those levels: pr.regress.keep
// levels count for HP / MP / ATK growth and stat points on top of the level they are now. lvPeak: the highest level they have
// stood at (for the things that ask whether you ever reached the top: the rank line, the Star card's path).
// (2026-12-27, the user: 150, then "increase by another 50 ... max level 250") the hero's own limit: raised by the goddess (regression.js rgRaise)
const LV_CAPS = [MAX_LV, 150, 200, 250], LV_TOP = 250;
const lvCap = pr => { const c = pr && pr.regress && pr.regress.cap; return LV_CAPS.includes(c) ? c : MAX_LV; };
const lvCapN = pr => LV_CAPS.indexOf(lvCap(pr));
const lvCapNext = pr => LV_CAPS[lvCapN(pr) + 1] || null;
// one bar of EXP: the next level's, or at the limit an Ascension level's (always level 101's)
const expBarNeed = pr => { const lv = (pr && pr.lv) || 1; return expNeed(lv >= lvCap(pr) ? MAX_LV : lv); };
const statLv = pr => ((pr && pr.lv) || 1) + ((pr && pr.regress && pr.regress.keep) || 0);
const lvPeak = pr => (pr && pr.regress && pr.regress.n ? MAX_LV : (pr && pr.lv) || 1);
const killExp = tier => Math.round(6 * Math.pow(tier + 1, 1.4));
const LV_GROWTH = { hp: 8, mp: 5, atk: 0.8 };   // per level above 1
// Stat points: 2 per level (was 5; 2026-11-13, the user's balance pass), spent in the inventory's STATS page. Each point gives
// a little less than it did (ATTR_K), and FOCUS (new) shortens card cooldowns, with no cap since 2026-12-31.
const POINTS_PER_LV = 2;
const ATTR_K = { str: 0.8, vitHp: 8, vitDef: 0.25, intMp: 5, intAmp: 1, dex: 0.35, agi: 0.4, foc: 0.5 }, FOCUS_CAP = Infinity;   // (no caps on your stats since 2026-12-31: see NO STAT CAPS below)
const ATTRS = [
  { id: 'str', name: 'STR', full: 'Strength',  col: '#c8401a', desc: '+0.8 ATK' },
  { id: 'vit', name: 'VIT', full: 'Vitality',  col: '#2a8a3a', desc: '+8 HP · +0.25 DEF' },
  { id: 'int', name: 'INT', full: 'Intellect', col: '#2a5ad0', desc: '+5 MP · +1% spell power' },
  { id: 'dex', name: 'DEX', full: 'Dexterity', col: '#a8661c', desc: '+0.35% critical chance' },
  { id: 'agi', name: 'AGI', full: 'Agility',   col: '#1a8a8a', desc: '+0.4 move speed' },
  { id: 'foc', name: 'FOC', full: 'Focus',     col: '#8a4ac8', desc: '-0.5% card cooldown' },
];
const attrOf = (pr, id) => (pr.attr && pr.attr[id]) || 0;
// stats won for good in the Abyss's graveyard (pr.zg, abysspath.js): beside the points you spend, so no level, reset or Regression takes them
const attrGift = (pr, id) => (pr.zg && pr.zg[id]) || 0, attrAll = (pr, id) => attrOf(pr, id) + attrGift(pr, id);
// a save that spent more points than its level now gives (the old 5 a level): every stat keeps its share, scaled down to fit
function attrFit(pr) {
  if (!pr || !pr.attr) return;
  const cap = Math.max(0, (statLv(pr) - 1) * POINTS_PER_LV), spent = ATTRS.reduce((s, A) => s + attrOf(pr, A.id), 0);
  if (spent <= cap) return;
  const k = cap / spent; let left = cap;
  for (const A of ATTRS) { const n = Math.floor(attrOf(pr, A.id) * k); pr.attr[A.id] = n; left -= n; }
  pr.attrFitted = true;
}
const statPoints = pr => Math.max(0, (statLv(pr) - 1) * POINTS_PER_LV - ATTRS.reduce((s, A) => s + attrOf(pr, A.id), 0));

// ---------- player classes ----------
// The game ships three player sprite sets; Mage and Summoner reuse a body with their own colours.
// They carry a floating focus (orb / tome) instead of a sword: focus = ItemIcon index.
const CLASSES = [
  { name: 'Berserker', sprite: 0, style: 'melee', hp: 130, mp: 80, atk: 10, spd: 72, anim: 1, weapon: 'Greatsword', icon: 0,
    blurb: 'Heavy greatsword. High damage.', hair: 'orig', outfit: 'orig' },
  { name: 'Paladin', sprite: 1, style: 'melee', hp: 150, mp: 90, atk: 8, spd: 68, anim: 1, weapon: 'Blade', icon: 3,
    blurb: 'Sword & resolve. Tough.', hair: 'orig', outfit: 'orig' },
  { name: 'Assassin', sprite: 2, style: 'melee', hp: 110, mp: 100, atk: 8, spd: 84, anim: 1.15, weapon: 'Dagger', icon: 18,
    blurb: 'Twin daggers. Fast.', hair: 'orig', outfit: 'orig' },
  { name: 'Mage', sprite: 2, style: 'mage', hp: 95, mp: 160, atk: 9, spd: 70, anim: 1, weapon: 'Orb', icon: 80, focus: 80,
    blurb: 'Hurls arcane bolts from a floating orb. +30% spell power.', hair: 'white', outfit: 'violet', glow: 'arcane' },
  { name: 'Summoner', sprite: 1, style: 'summoner', hp: 120, mp: 130, atk: 7, spd: 72, anim: 1, weapon: 'Tome', icon: 133, focus: 133,
    blurb: 'Commands two familiars from a spirit tome.', hair: 'green', outfit: 'teal', glow: 'spirit' },
  { name: 'Martial Artist', sprite: 2, style: 'fist', hp: 140, mp: 90, atk: 9, spd: 86, anim: 1.4, weapon: 'Knuckles', icon: 42, fist: true, hidden: true,
    blurb: 'Bare-fisted. Lightning 4-hit chains end in a launching uppercut.', hair: 'black', outfit: 'red' },
  // ---- heroes from Zenonia 2 (paper-doll sprites: off-hand + armour + head, separate weapon)
  { name: 'Lu', title: 'Holy Knight', sprite: 3, style: 'melee', hp: 150, mp: 95, atk: 9, spd: 70, anim: 1, weapon: 'Holy Sword', icon: 3, z2: true,
    blurb: 'Zenonia 2 · sword and shield. Sturdy and steady.', hair: 'orig', outfit: 'orig' },
  { name: 'Ecne', title: 'Shooter', sprite: 4, style: 'mage', hp: 105, mp: 120, atk: 9, spd: 78, anim: 1.1, weapon: 'Launcher', icon: 18, z2: true, gun: true,
    blurb: 'Zenonia 2 · fires her shells from range, a rocket to end each combo.', hair: 'orig', outfit: 'orig' },
  { name: 'Morpice', title: 'Magician', sprite: 5, style: 'mage', hp: 95, mp: 165, atk: 9, spd: 70, anim: 1, weapon: 'Orb', icon: 80, focus: 80, glow: 'arcane', z2: true,
    blurb: 'Zenonia 2 · orb magic. +30% spell power.', hair: 'orig', outfit: 'orig' },
  { name: 'Daza', title: 'Warrior', sprite: 6, style: 'melee', hp: 140, mp: 80, atk: 11, spd: 72, anim: 0.95, weapon: 'War Blade', icon: 0, z2: true,
    blurb: 'Zenonia 2 · heavy blows that hit the hardest.', hair: 'orig', outfit: 'orig' },
  // ---- a monster made playable: uses the monster's own sprite bank (idle, walk, one sword swing, hurt, death)
  { name: 'Iron Sentinel', title: 'Monster Knight', mon: '025', style: 'melee', hp: 165, mp: 75, atk: 11, spd: 64, anim: 1.1, weapon: 'Iron Blade', icon: 3,
    blurb: 'A living suit of armour from the Skyreach Isles. Slow, tough and hits hard.', hair: 'orig', outfit: 'orig' },
  // ---- Chef Daddy: quick knife work, a kitchen of skill cards, and the In the Weeds passive (see combat.js)
  { name: 'Chef Daddy', title: 'Chef', sprite: 2, style: 'melee', hp: 125, mp: 130, atk: 9, spd: 80, anim: 1.2, weapon: 'Frying Pan', icon: 18, chef: true, sheet: true,
    blurb: 'Seven kitchen skills + Gourmet Meal. In the Weeds: when overwhelmed, time slows down around him.', hair: 'black', outfit: 'white' },
  // ---- OmegaKingX: the Berserker's body on his own editable sheet (assets/omega.png, tools/build_omega_sheet.py), no
  // sword — he fights with his fists; his CHARGE animation is the cast frames until new ones are painted
  { name: 'OmegaKingX', title: 'Brawler', sprite: 0, bodySheet: 'assets/omega.png', style: 'fist', fist: true, hp: 145, mp: 100, atk: 10, spd: 82, anim: 1.3, weapon: 'Fists', icon: 42,
    blurb: 'A brawler who fights bare-fisted: fast punch chains and a fierce charge-up.', hair: 'orig', outfit: 'orig' },
  // ---- Archer: his own frames with the bow (assets/archer.png + archer_body.js, tools/build_archer_sheet.py, from the
  // reference picture tools/art/archer/reference.png); every combo swing looses an arrow (the third a piercing volley)
  { name: 'Archer', title: 'Ranger', sprite: 0, bodySheet: 'assets/archer.png', bank: 'ARCHER_BODY', style: 'archer', hp: 115, mp: 110, atk: 10, spd: 80, anim: 1.2, weapon: 'Longbow', icon: 18,
    blurb: 'Fights from range: quick arrows, and a piercing three-arrow volley to end each combo.', hair: 'orig', outfit: 'orig' },
  // ---- Regret (2026-12-19, BUILD IT): Zenonia 2's hooded Regret on the Berserker's body and moves, swinging his own big red
  // sword (assets/regret.png + regret_body.js, tools/build_regret_sheet.py); the Berserker's slash effects stay (keepFx)
  { name: 'Regret', title: 'Hooded Blade', sprite: 0, bodySheet: 'assets/regret.png', bank: 'REGRET_BODY', keepFx: true, style: 'melee', hp: 130, mp: 80, atk: 10, spd: 72, anim: 1, weapon: 'Red Greatsword', icon: 0,
    blurb: 'A hooded swordsman. Swings the great red blade he carries on his back.', hair: 'orig', outfit: 'orig' },
  // ---- Unknown (2026-12-26, first called Aven; a hidden hero since 2026-12-27): the user's own sheet, every pixel kept (assets/blade.png + blade_body.js, tools/build_blade_sheet.py;
  // core.js denDraw). His slashes are painted in; his fighting moves are drawn from the side (sideMoves); his charge-up: bladesurge.js
  { name: 'Unknown', title: 'Storm Blade', sprite: 0, bodySheet: 'assets/blade.png', bank: 'BLADE_BODY', sideMoves: true, ownSkill: true, style: 'melee', hp: 130, mp: 90, atk: 10, spd: 74, anim: 1, weapon: 'Broadsword', icon: 0,
    blurb: 'A great blade and a stored charge: charge to 100%, then release it when you choose.', hair: 'orig', outfit: 'orig' },
];
// hidden: no longer offered as a new hero (the Martial Artist); a saved hero of that class still plays
// (2026-11-13, the user: "too many unusable characters"; they chose to keep ten) Iron Sentinel (a monster body with no attack, skill or
// cast frames), Chef Daddy and OmegaKingX leave the select screen too. A saved hero of one of them still loads and plays.
// (2026-11-20, the user) the Archer leaves the select screen, and OmegaKingX becomes a secret: pick the Assassin and name the
// hero OmegaKingX (any upper / lower case) to get him instead (SECRET_HEROES, used by customDone in ui.js).
// (2026-12-27, the user: "build unknown as a hidden playable character") Unknown: pick Regret and type his code as the name. The code is
// kept only as a scramble (secretCode), so nobody reads it in the game's files, and he is then named Unknown (as), so it never shows on a board.
for (const n of ['Iron Sentinel', 'Chef Daddy', 'OmegaKingX', 'Archer', 'Unknown']) { const C = CLASSES.find(q => q.name === n); if (C) C.hidden = true; }
const SECRET_HEROES = [{ from: 'Assassin', name: 'omegakingx', to: 'OmegaKingX' }, { from: 'Regret', code: 'l9y9kzf39l3j', to: 'Unknown', as: 'Unknown' }];
const secretCode = s => { let a = 0x811c9dc5, b = 0x9e3779b9; for (const c of s) { const k = c.charCodeAt(0); a = Math.imul(a ^ k, 0x01000193) >>> 0; b = Math.imul(b ^ k, 0x85ebca6b) >>> 0; b = ((b << 13) | (b >>> 19)) >>> 0; } return a.toString(36) + b.toString(36); };
const secretFind = (cls, name) => { const from = CLASSES[cls] && CLASSES[cls].name, nm = String(name || '').trim().toLowerCase(); return SECRET_HEROES.find(q => q.from === from && (q.name ? q.name === nm : q.code === secretCode(nm))); };
const secretToast = game => game.toast(`A hidden hero answers: ${CLASSES[game.profile.cls].name}!`, '#ffd23f');
function secretHero(cls, name) {
  const S = secretFind(cls, name); if (!S) return -1;
  return CLASSES.findIndex(q => q.name === S.to);
}
const CLASS_PICKS = () => CLASSES.map((C, i) => i).filter(i => !CLASSES[i].hidden);
const BASE_STAT_CUT = 0.4;   // every class's starting HP, MP and attack, scaled once here (speed is left alone; 0.8, then halved 2026-11-13)
for (const C of CLASSES) { C.hp = Math.round(C.hp * BASE_STAT_CUT); C.mp = Math.round(C.mp * BASE_STAT_CUT); C.atk = Math.round(C.atk * BASE_STAT_CUT); }
const CLASS_STATS = CLASSES;   // older name, kept for callers
const className = cls => CLASSES[cls].title || CLASSES[cls].name;

// Customization colour presets: h = target hue (null = keep), s/l multipliers or overrides
const STYLE_COLORS = {
  orig:   { name: 'Original', swatch: null },
  white:  { name: 'Silver',  swatch: '#e8eef8', h: 220, s: 0.08, l: 1.35 },
  black:  { name: 'Raven',   swatch: '#2a2a36', h: 240, s: 0.25, l: 0.45 },
  red:    { name: 'Crimson', swatch: '#e04848', h: 0,   s: 1.0,  l: 1.0 },
  pink:   { name: 'Rose',    swatch: '#ff8ac8', h: 325, s: 0.9,  l: 1.1 },
  blue:   { name: 'Azure',   swatch: '#4a8cff', h: 218, s: 1.0,  l: 1.0 },
  teal:   { name: 'Teal',    swatch: '#2ec4b0', h: 172, s: 0.9,  l: 1.0 },
  green:  { name: 'Moss',    swatch: '#5cc85c', h: 115, s: 0.85, l: 1.0 },
  violet: { name: 'Violet',  swatch: '#9a5cff', h: 268, s: 0.95, l: 1.0 },
  gold:   { name: 'Gold',    swatch: '#ffc83c', h: 44,  s: 1.0,  l: 1.05 },
};
STYLE_COLORS.divine = { name: 'Divine', swatch: '#ffffff', h: 210, s: 0.0, l: 1.9, hidden: true };
// Layer Skill "Ascended" form: silver-gold hair, pale silver-blue clothes that keep their shading
STYLE_COLORS.ascendHair = { name: 'Ascended', swatch: '#fff4d8', h: 45, s: 0.3, l: 1.55, hidden: true };
STYLE_COLORS.ascendCloth = { name: 'Ascended', swatch: '#d8e8ff', h: 212, s: 0.32, l: 1.28, hidden: true };
// elemental layers tint the ascended outfit to match (same lightness, the element's hue)
STYLE_COLORS.ascendFire = { name: 'Ascended', swatch: '#ffd8b8', h: 22, s: 0.55, l: 1.25, hidden: true };
STYLE_COLORS.ascendWater = { name: 'Ascended', swatch: '#c8f4ff', h: 192, s: 0.5, l: 1.25, hidden: true };
STYLE_COLORS.ascendEarth = { name: 'Ascended', swatch: '#f0dcb8', h: 35, s: 0.45, l: 1.2, hidden: true };
STYLE_COLORS.ascendGrass = { name: 'Ascended', swatch: '#d0ffcc', h: 120, s: 0.45, l: 1.22, hidden: true };
STYLE_COLORS.ascendWind = { name: 'Ascended', swatch: '#c8ffe8', h: 160, s: 0.45, l: 1.25, hidden: true };
STYLE_COLORS.ascendDark = { name: 'Ascended', swatch: '#e0ccff', h: 272, s: 0.45, l: 1.2, hidden: true };
STYLE_COLORS.ascendHoly = { name: 'Ascended', swatch: '#fff2c0', h: 46, s: 0.55, l: 1.42, hidden: true };
const STYLE_IDS = Object.keys(STYLE_COLORS).filter(k => !STYLE_COLORS[k].hidden);
// more of the hero's look (customization / Stylist): skin tone (recolours the skin like hair and outfit), a glow
// around the weapon, an aura at the feet, and a title shown after the name
const SKIN_TONES = {
  orig:  { name: 'Natural', swatch: '#f6cfa4' },
  fair:  { name: 'Fair',    swatch: '#ffe2c8', h: 26, s: 0.55, l: 1.1 },
  olive: { name: 'Olive',   swatch: '#d8b07a', h: 36, s: 0.6,  l: 0.9 },
  tan:   { name: 'Tan',     swatch: '#c8915a', h: 27, s: 0.8,  l: 0.78 },
  brown: { name: 'Brown',   swatch: '#9a643c', h: 24, s: 0.75, l: 0.6 },
  deep:  { name: 'Deep',    swatch: '#6a4026', h: 20, s: 0.65, l: 0.44 },
};
const WEAPON_GLOWS = {
  none:   { name: 'None',   swatch: null },
  flame:  { name: 'Flame',  swatch: '#ff8a3a' },
  frost:  { name: 'Frost',  swatch: '#8ad8ff' },
  storm:  { name: 'Storm',  swatch: '#fff07a' },
  venom:  { name: 'Venom',  swatch: '#9aff5a' },
  shadow: { name: 'Shadow', swatch: '#b08aff' },
  holy:   { name: 'Holy',   swatch: '#ffffff' },
};
const AURAS = {
  none:   { name: 'None',      swatch: null },
  ember:  { name: 'Ember',     swatch: '#ff7a3a' },
  frost:  { name: 'Frost',     swatch: '#7ad0ff' },
  leaf:   { name: 'Verdant',   swatch: '#7aff8a' },
  shadow: { name: 'Shadow',    swatch: '#a07aff' },
  holy:   { name: 'Radiant',   swatch: '#ffe08a' },
  rose:   { name: 'Rose',      swatch: '#ff8ac8' },
};
const TITLES = ['', 'the Brave', 'Card Hunter', 'Dragonheart', 'Shadowstep', 'Stormcaller', 'Iron Will', 'the Wanderer', 'Beastmaster', 'Lightbringer', 'the Unbroken', 'Moonblade'];

// NO STAT CAPS (2026-12-31, the user: "if we have a stat cap remove it"): a hero's passives, critical chance and Focus add up without end.
// Only monsters keep the old caps (sumPassives(list, true)). PASSIVES[id].cap is now just the place where these four start to grow slower,
// because at a true 100% nothing could hurt you or a card would never cool down: easeTo closes in on 100% and never reaches it (damage
// taken, dodging, cooldowns), easeOn never stops (attack and walking speed, too fast to steer else). Up to the old cap nothing changed.
const easeTo = (v, k) => (v <= k ? v : 100 - (100 - k) * (100 - k) / (100 - 2 * k + v));
const easeOn = (v, k) => (v <= k ? v : k + k * Math.log(v / k));
const hideOf = P => easeTo((P && P.hide) || 0, 70), evadeOf = P => easeTo((P && P.evade) || 0, 45), cdrOf = v => easeTo(v || 0, 40);   // (cooldowns: 34% was the most, Focus and two stars)
const swiftOf = P => easeOn((P && P.swift) || 0, 60), frenzyOf = P => easeOn((P && P.frenzy) || 0, 60);
// Sum passives from a list of {id, tier, mul}; capped: a monster's
function sumPassives(list, capped = false) {
  const v = {};
  for (const p of list) { if ((p.id === 'regen' || p.id === 'mana') && (p.tier || 0) < REGEN_TIER) continue; v[p.id] = (v[p.id] || 0) + passiveValue(p.id, p.tier) * (p.mul || 1); }   // (regeneration: SSS+ only)
  if (capped) for (const id in v) v[id] = Math.min(v[id], PASSIVES[id].cap);
  return v;
}

// Full stat block for a player profile (save data)
const SPD_SOFT = 100, CRIT_CAP = Infinity;   // (crit: combat.js; past 100% each 1% more is 1% more critical damage, critOver)
function profileStats(pr) {
  const base = CLASS_STATS[pr.cls], lv = pr.lv || 1, sl = statLv(pr);
  const st = { hp: base.hp + LV_GROWTH.hp * (sl - 1), mp: base.mp + LV_GROWTH.mp * (sl - 1), atk: base.atk + Math.round(LV_GROWTH.atk * (sl - 1)),
    def: 0, crit: 0, spd: base.spd, look: 0, lv, spellAmp: 0 };
  // spent stat points
  const K = ATTR_K;
  st.atk += Math.round(attrAll(pr, 'str') * K.str);
  st.hp += Math.round(attrAll(pr, 'vit') * K.vitHp); st.def += Math.round(attrAll(pr, 'vit') * K.vitDef * 10) / 10;
  st.mp += Math.round(attrAll(pr, 'int') * K.intMp); st.spellAmp = attrAll(pr, 'int') * K.intAmp;
  st.crit += Math.round(attrAll(pr, 'dex') * K.dex * 10) / 10;
  st.spd += Math.round(attrAll(pr, 'agi') * K.agi * 10) / 10;
  st.cdr = Math.min(FOCUS_CAP, attrAll(pr, 'foc') * K.foc);
  const byId = id => pr.cards.find(c => c.uid === id) || pr.gear.find(g => g.uid === id);
  const passives = [];
  for (const slot of GEAR_SLOTS) {
    const g = byId(pr.eq[slot]);
    if (!g || (g.dur != null && g.dur <= 0)) continue;   // (broken gear gives nothing until it is mended: durability.js)
    for (const k in g.stats) st[k] = (st[k] || 0) + g.stats[k];
    if (slot === 'weapon') st.look = g.look;
    (g.bonus || []).forEach(b => passives.push(b));
  }
  if (typeof relicStats === 'function') { const rb = relicStats(pr); for (const k in rb) st[k] = (st[k] || 0) + rb[k]; }   // relics on the home pedestals
  if (typeof permStats === 'function') permStats(pr, st);   // travellers' permanent blessings
  if (typeof farmStats === 'function') farmStats(pr, st);   // Farmer's Blessing: Farm Level → max HP and ATK
  if (typeof collectionStats === 'function') collectionStats(pr, st);   // finished card sets (collection.js)
  if (typeof restStats === 'function') restStats(pr, st);   // Well Rested, from your own bed (homelife.js)
  if (typeof mealStats === 'function') mealStats(pr, st);   // food buffs: +% ATK / HP / MP, +DEF, +crit (home.js MEAL_FX)
  if (st.spd > SPD_SOFT) st.spd = SPD_SOFT + (st.spd - SPD_SOFT) * 0.5;   // past this, speed counts for half
  passives.push(...setPassives(pr));   // gear sets
  if (typeof relicPassives === 'function') passives.push(...relicPassives(pr));   // the Relic Hall's Resonance (relichall.js)
  for (const id of pr.deck) { const c = byId(id); if (c) passives.push(...cardPassives(c)); }
  const fz = byId(pr.fusion);
  if (fz) passives.push(...cardPassives(fz));
  if (typeof titlePassives === 'function') passives.push(...titlePassives(pr));   // the title you wear (titles.js)
  st.passives = sumPassives(passives);
  st.spells = pr.spells.map(id => { const c = byId(id); return c && !c.fusion ? cardSpell(c) : null; });
  st.fusion = fz && fz.fusion ? fz : null;
  return st;
}

function newProfile(cls) {
  const pr = { cls, lv: 1, exp: 0, cards: [], gear: [], deck: [], spells: [null, null, null], fusion: null, eq: {}, stats: { kills: 0 },
              look: { name: 'Hero', hair: CLASSES[cls].hair, outfit: CLASSES[cls].outfit } };
  if (CLASSES[cls].chef) {   // Chef Daddy starts with his whole kitchen: 7 skill cards + Gourmet Meal, three of them on Q/E/R
    const kit = CHEF_CARDS.map(sp => makeCard(sp, 1));
    pr.cards.push(...kit); pr.deck = kit.map(c => c.uid);
    pr.spells = ['ck1', 'ck4', 'ck7'].map(sp => kit.find(c => c.sp === sp).uid);
    pr.look.name = 'Chef Daddy';
  } else {
    const starters = [makeCard('002', 0), makeCard('009', 0), makeCard('029', 0)];
    pr.cards.push(...starters);
    pr.deck = starters.map(c => c.uid);
    pr.spells = starters.map(c => c.uid);
  }
  const w = makeGear('weapon', 0, cls);
  pr.gear.push(w); pr.eq.weapon = w.uid;
  // home life: a little gold, food for the road and seeds for the farm
  const hpPot = typeof potionIdx === 'function' ? potionIdx(10) : null;   // (three small HP potions to start: a new hero's belt was empty, and a potion costs 10+ kills of gold)
  Object.assign(pr, { gold: 60, hunger: 85, goods: hpPot != null ? { [hpPot]: 3 } : {}, items: { bread: 3, seed_wheat: 4, seed_carrot: 2 }, storage: { cards: [], gear: [] }, relics: [], pedestals: [null, null, null, null, null, null], home: { layout: 0, tint: 0 }, worldSeed: 1 + Math.floor(Math.random() * 2147483646) });
  return pr;
}

// Random build for CPU / P2 at roughly the given tier
function randomProfile(cls, tier) {
  const pr = newProfile(cls);
  pr.cards = []; pr.gear = []; pr.deck = [];
  for (let i = 0; i < 10; i++) {
    const t = clamp(tier + randi(-2, 1), 0, 9);
    pr.cards.push(makeCard(pick(SPECIES_IDS), t));
  }
  if (CLASSES[cls].chef) pr.cards.splice(0, 8, ...CHEF_CARDS.map(sp => makeCard(sp, clamp(tier + randi(-1, 1), 0, 9))));
  pr.deck = pr.cards.map(c => c.uid);
  pr.spells = pr.cards.slice(0, 3).map(c => c.uid);
  const fz = fuseCards([pr.cards[8], pr.cards[9]]);
  pr.cards.push(fz); pr.fusion = fz.uid;
  for (const slot of GEAR_SLOTS) { const g = makeGear(slot, tier, cls); pr.gear.push(g); pr.eq[slot] = g.uid; }
  pr.lv = 1 + tier * 6;
  return pr;
}

// Older saves: 3 gear slots (armor/charm), no levels.
function migrateProfile(pr) {
  if (!pr) return pr;
  pr.lv = pr.lv || 1; pr.exp = pr.exp || 0; pr.attr = pr.attr || {};   // older saves get their points for past levels
  attrFit(pr);   // (points spent under the old 5-a-level rule are handed back to fit 2 a level)
  for (const g of pr.gear) {
    if (g.slot === 'armor') g.slot = 'body';
    if (g.slot === 'charm') g.slot = 'accessory';
    if (g.slot === 'weapon' && CLASSES[g.cls] && CLASSES[g.cls].focus) { g.icon = CLASSES[g.cls].icon; g.name = g.name.replace(/Spellblade|Tome$/, CLASSES[g.cls].weapon); }
  }
  if (pr.eq.armor) { pr.eq.body = pr.eq.armor; delete pr.eq.armor; }
  if (pr.eq.charm) { pr.eq.accessory = pr.eq.charm; delete pr.eq.charm; }
  // home life (older saves start with an empty house)
  pr.gold = pr.gold || 0; pr.items = pr.items || { bread: 2, seed_wheat: 3 }; if (pr.hunger == null) pr.hunger = 80;
  pr.storage = pr.storage || { cards: [], gear: [] }; pr.relics = pr.relics || []; if (typeof relicArt === 'function') relicArt(pr); pr.pedestals = pr.pedestals || [null, null, null, null, null, null];
  pr.home = pr.home || { layout: 0, tint: 0 }; if (!pr.worldSeed && typeof WORLD_SEED !== 'undefined') pr.worldSeed = WORLD_SEED;
  return pr;
}

;
// ==== js/folk.js ====
'use strict';
// THE TOWNSFOLK: the rest of the character art from both games (assets/extra_npcs.js: 127-137 are Zenonia 1's, z-numbers
// Zenonia 2's). Each lives in one town, strolls about and has something to say. [sprite, name, tile x, tile y, line, still]
// `still` is for whoever is drawn sitting, or behind something, or too big to stroll. They don't hand out errands:
// that list is TL_FOLK (townlife.js).
const FOLK = {
  hearthvale: [
    ['135', 'Cook Marrow', 22, 17, 'Everything tastes better after a long walk. That is my whole secret, and I will deny it.'],
    ['134', 'Madame Rosette', 60, 17, 'This hat has outlived two husbands and a dragon. Do not touch it.'],
    ['133', 'Rug Seller Anzo', 64, 21, 'Finest weave in the valley. No, you cannot walk on it. Yes, I know I am sitting on it.', true],
    ['127', 'Lady Mirabel', 62, 13, 'I came to Hearthvale for a quiet summer. That was eleven summers ago.'],
    ['z119', 'Nell', 25, 26, 'Mother says a hunter is just a farmer who got lost. I think that sounds fun.'],
    ['z102', 'Tobin', 18, 20, 'I am going to be a card hunter! I already have a stick.'],
    ['z103', 'Kit', 20, 21, 'Tobin says the stick counts. It does not count.'],
    ['z101', 'Dash', 54, 20, 'I ran to the Wilds and back this morning! Well. To the gate. Well. Most of the way.'],
    ['z105', 'Old Barnaby', 8, 22, 'Sixty years in this town and the fountain still will not grant me a decent card.'],
    ['z112', 'Uncle Wen', 68, 14, 'Hair is a young man\'s worry. I have moved on to knees.'],
    ['z106', 'Clerk Ambrose', 12, 18, 'Name, rank, next of kin. No? Then keep moving, you are blocking the ledger.', true],
    ['z107', 'Mayor Aldous', 24, 13, 'Hearthvale welcomes you! Please do not lead any more cows through the square.'],
    ['z049', 'Biscuit', 16, 26, 'Woof! (It sniffs your pockets for bread.)'],
    ['z099', 'Bluebird', 67, 23, '(It tilts its head at you, then goes back to the crumbs.)'],
  ],
  outposts: [
    [ // Mossbrook: farmers and growing things
      ['z048', 'Sunny Wick', 19, 18, 'A good hat keeps the sun off and the crows guessing.'],
      ['z087', 'Lily of the Sprouts', 28, 24, 'Water at dusk and sing to them a little. They grow toward kindness.'],
      ['z096', 'Turnip', 34, 19, 'Do not pull my leaf. Everybody pulls my leaf.'],
      ['z097', 'Radish', 36, 19, 'We are not vegetables. We are people who have made choices.'],
      ['z047', 'Bramble', 48, 18, 'The bears here are friendly if you bring honey. The honey bees are not.'],
      ['z089', 'Farmer Gus', 52, 19, 'Rain by Thursday, says my knee. My knee has not been wrong since the second seal.'],
      ['z090', 'Digger Holt', 60, 18, 'Dug a well, found a boot. Dug deeper, found the other boot. Still looking for the rest of him.'],
      ['z088', 'Sister Ivy', 23, 18, 'I bless the seed and the plough alike. The plough has been better behaved.'],
    ],
    [ // Duskhollow: lamplight, cloaks and secrets
      ['z109', 'Mara of the Veil', 12, 18, 'People lock their doors at dusk here. It is not the woods they are afraid of.'],
      ['z110', 'Silas Greymantle', 21, 18, 'I keep the town\'s accounts. You would be surprised who owes what, and to whom.'],
      ['z111', 'Corbin', 24, 18, 'Do not stare at the patch. I will not tell you what happened. It was a chicken.'],
      ['z108', 'Baron Vane', 33, 18, 'A cape is not vanity, friend. It is an announcement.'],
      ['z082', 'Nightshade', 49, 19, 'You did not see me. I have told you this before, and you did not see me then either.'],
      ['z084', 'Shade', 51, 24, 'A quiet step lives longer. So do those who owe me money.'],
      ['z077', 'Bluecap', 60, 18, 'My spells are excellent. It is only the aiming that gives me trouble.'],
      ['z118', 'Archmage Nocturne', 62, 21, 'I studied the Unseen for ninety years. It studied me back.'],
      ['136', 'The Hooded One', 43, 20, 'Hm.'],
      ['128', 'Black Varg', 57, 19, 'I have been asked to smile more in town. This is the smile.'],
      ['z074', 'Old Zephon', 14, 24, 'Stars say the same as the cards. Nobody listens to either of them.', true],
    ],
    [ // Cloudhold: smiths, soldiers and travellers off the desert road
      ['z045', 'Big Rusk', 20, 18, 'I lift the anvils so the smiths do not have to. Nobody asked me to.'],
      ['z098', 'Gunner Mokk', 26, 19, 'She has never missed. Mind you, she has never been aimed at anything.', true],
      ['z091', 'Engineer Bolt', 34, 18, 'Sit in the machine, they said. It will be fun, they said. I cannot find the door.', true],
      ['z085', 'Goggles', 40, 18, 'The engines talk if you listen. Mostly they complain.'],
      ['z116', 'Sergeant Horne', 48, 18, 'Hold your line and mind your flank. Everything else is decoration.'],
      ['z117', 'Wulf Twin-Blade', 50, 21, 'Two swords, because the first one kept getting lonely.'],
      ['z075', 'Knight Commander Aurel', 58, 18, 'We hold the pass so the rest of you may sleep. Sleep well.'],
      ['z079', 'Sentry Garr', 60, 21, 'Halt. Who goes there? Oh, it is you. Carry on.'],
      ['z113', 'Young Rhys', 16, 24, 'One day they will sing about me. I have written the first verse already.'],
      ['137', 'Sandpiper', 62, 24, '(The camel chews slowly and looks straight through you.)', true],
      ['z046', 'Doctor Grey', 30, 24, 'Burns, mostly. Burns and people who said it did not look hot.'],
    ],
    [ // Frostmere: pilgrims at the end of the world
      ['z056', 'High Priest Oros', 13, 18, 'We pray at the world\'s last fire. Lately it has begun to answer.', true],
      ['z081', 'Seraphine', 17, 22, 'Rest your feet. The cold takes the tired ones first.'],
      ['z080', 'Saint Elric', 25, 18, 'I was told I was dead some while ago. I have decided not to take it personally.'],
      ['z078', 'Little Cherub', 27, 22, 'Is it true there are places that are warm? I think you are making that up.'],
      ['z104', 'Sage Ulmar', 36, 18, 'Snow forgets every footprint. It is the kindest thing about it.'],
      ['z083', 'Snowhood', 42, 18, 'Two scarves is a mistake. Three is the beginning of wisdom.'],
      ['z086', 'Professor Thule', 44, 22, 'The ice remembers. I have forty years of notes and it has not once repeated itself.'],
      ['131', 'Golden Paladin', 52, 18, 'I walked here to end the Unseen. Then I saw how cold it was, and I am reconsidering.'],
      ['z044', 'Far-Walker', 61, 19, 'I have seen every town on this map, and this one has the fewest flies.', true],
    ],
  ],
};

// Not everyone is out at once: each day a few of them are about, one from each part of town, and the rest stay indoors.
// So the streets don't fill up, and you meet different faces from day to day. (Shopkeepers and errand-givers are always out.)
const TOWN_SLOTS = [[10, 20], [20, 15], [35, 16], [44, 22], [54, 20], [61, 15], [70, 22], [76, 16]];   // Hearthvale's spots, west to east
const OUTPOST_OUT = 3;
function folkToday(list, n, xOf, salt) {
  const r = seededRng((WORLD_SEED + dayNo() * 7919 + salt * 104729) | 0), all = [...list].sort((a, b) => xOf(a) - xOf(b));
  return Array.from({ length: n }, (_, i) => { const a = Math.floor(i * all.length / n), b = Math.floor((i + 1) * all.length / n); return all[a + Math.floor(r() * (b - a))]; });
}

;
// ==== js/style.js ====
'use strict';
// Character appearance: per-class sprite banks with hair/outfit recolouring (customization).

const STYLE_CACHE = {};

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
function applyColor(h, s, l, spec) {
  if (!spec || spec.h == null) return null;
  return hsl2rgb(spec.h, Math.min(1, s * spec.s + (spec.s < 0.3 ? 0 : 0.05)), Math.min(0.97, l * spec.l));
}

// Classify a body pixel: hair = saturated yellow (all three sprite sets are blond),
// skin = light orange, outline/greys untouched, everything else saturated = outfit.
function pixelPart(h, s, l) {
  if (s < 0.18 || l < 0.12 || l > 0.94) return null;
  if (h >= 36 && h <= 66 && s > 0.35 && l > 0.3) return 'hair';
  if (h >= 12 && h < 36 && l > 0.55) return 'skin';
  return 'outfit';
}

function recolorBank(bank, hairId, outfitId, skinId) {
  const srcName = bank.img || (bank.imgs && bank.imgs[0]);   // hero banks have one image, monster banks a palette list
  const key = srcName + '|' + hairId + '|' + outfitId + (skinId && skinId !== 'orig' ? '|' + skinId : '');
  if (STYLE_CACHE[key]) return STYLE_CACHE[key];
  const hair = STYLE_COLORS[hairId], outfit = STYLE_COLORS[outfitId], skin = typeof SKIN_TONES !== 'undefined' && SKIN_TONES[skinId];
  const src = bank.canvas || img(srcName);
  let out = bank;
  if ((hair && hair.h != null) || (outfit && outfit.h != null) || (skin && skin.h != null)) {
    try {
      const c = document.createElement('canvas');
      c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      const id = g.getImageData(0, 0, c.width, c.height), px = id.data;
      for (let i = 0; i < px.length; i += 4) {
        if (!px[i + 3]) continue;
        const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
        const part = pixelPart(h, s, l);
        const rgb = part === 'hair' ? applyColor(h, s, l, hair) : part === 'outfit' ? applyColor(h, s, l, outfit) : part === 'skin' ? applyColor(h, s, l, skin) : null;
        if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
      }
      g.putImageData(id, 0, 0);
      out = { ...bank, canvas: c };
    } catch (e) {
      out = bank;   // pixel access blocked (e.g. opened from file://): fall back to original colours
    }
  }
  STYLE_CACHE[key] = out;
  return out;
}

// Everything needed to draw a player of class `cls` with appearance `look` and weapon tier `wlook`.
// Weapon frames that sit wrong in the decoded data, nudged once at load: [sprite set, frames, dx, dy]. The Paladin's
// first swing facing down (frames 90–93) hung the blade a hand's width below his grip, so it looked thrown.
const WEAPON_FIX = [[1, [90, 91, 92, 93], -3, -8]];
for (const [sp, ids, dx, dy] of WEAPON_FIX) for (const W of (D.classes[sp] && D.classes[sp].weapons) || [])
  for (const i of ids) { const f = W.frames[i]; if (f && !f.fixed) { f[4] += dx; f[5] += dy; f.fixed = true; } }
// ECNE'S OWN MOVES (2026-12-08, the user: "some frames dont even work"; BUILD IT). Her rocket (atk3) was atk2 with one frame
// changed, and her cast was a somersault through hurt and walk poses (9, 2, 33, 157) which, kept on the ground (groundedCast),
// flipped her about on the spot. From her own sheet now: the rocket is the bazooka shot of her unused special move (aim, fire,
// the rocket away, lowering the launcher: skill frames 7, 8, 9, 15, 16), and the cast is just the two-gun volley of her old
// cast (frames 4-10), standing.
{ const A = D.classes[4] && D.classes[4].anims;
  if (A && A.skill && A.cast && !window.ECNE_FIXED) {   // (once: a flag on A itself would show up as an animation)
    A.atk3 = A.skill.map(s => [7, 8, 9, 15, 16].map((k, j) => [s[k][0], j === 4 ? 132 : 66, s[k][2], s[k][3]]));
    A.cast = A.cast.map(s => s.slice(4, 11).map(e => [e[0], e[1], e[2], Math.max(e[3], -2)]));
    window.ECNE_FIXED = true;
  } }
const GLOW = {
  arcane: 'hue-rotate(190deg) saturate(1.6) brightness(1.35) drop-shadow(0 0 2px #9fb8ff)',
  spirit: 'hue-rotate(95deg) saturate(1.4) brightness(1.25) drop-shadow(0 0 2px #8fffd0)',
};
// Some original animations have blank frames (Daza's victory pose warps him out for 12 frames): the hero holds his
// last drawn pose through them instead of vanishing. Worked out once per sprite.
const HELD_ANIMS = new Map();
function holdBlankFrames(anims, frames) {
  if (!HELD_ANIMS.has(anims)) {
    const drawn = e => { const f = frames[e[0]]; return Array.isArray(f) && f[2] > 0; };
    const out = {};
    for (const [name, dirs] of Object.entries(anims)) {
      out[name] = dirs.map(seq => {
        if (!seq || seq.every(drawn)) return seq;
        let last = seq.find(drawn); if (!last) return seq;
        // (the held entry keeps the blank frame's own number and nudge after it, [4..6], so its effect layer still shows: Daza's
        // special move has effect-only frames, 54/55, 85/86, 132/133, 172/173; fxEntry below, 2026-12-08)
        return seq.map(e => drawn(e) ? (last = e) : [last[0], e[1], last[2], last[3], e[0], e[2], e[3]]);
      });
    }
    HELD_ANIMS.set(anims, out);
  }
  return HELD_ANIMS.get(anims);
}
// the entry the effect (slash) layer draws: a held blank frame's own one (holdBlankFrames), else the body's
const fxEntry = e => e && e.length > 6 ? [e[4], e[1], e[5], e[6]] : e;
// the look you chose in the character maker goes over the class's body (charmake.js)
function playerBanks(cls, look, wlook) {
  const B0 = classBanks(cls, look, wlook), B = groundedCast(B0), body = look && look.char && charBody(B.body.frames, B.anims, look.char);
  return body ? { ...B, body } : B;
}
// A GROUNDED CAST (2026-11-13): Ecne's and Daza's 'cast' frames are a jump (the body climbs up to 46 px). The hero plays 'cast'
// on a loop for Fusion, the Layer and Ki, so on every loop the hero leapt up and snapped back to the ground. The same frames now
// stay on the ground; other moves are untouched.
const GROUNDED = new Map();
function groundedCast(B) {
  const A = B.anims, cs = A && A.cast;
  if (!cs || !cs.some(s => s && s.some(e => e[3] < -8))) return B;
  let G = GROUNDED.get(A);
  if (!G) { G = { ...A, cast: cs.map(s => s && s.map(e => e[3] < 0 ? [e[0], e[1], e[2], Math.max(e[3], -2), ...e.slice(4)] : e)) }; if (A.charge === cs) G.charge = G.cast; GROUNDED.set(A, G); }
  return { ...B, anims: G };
}
function classBanks(cls, look, wlook) {
  const C = CLASSES[cls], lk = look || {};
  if (C.mon) {   // a playable monster: its own bank is the whole body (sword included); missing moves fall back via MON_MAP
    const M = D.monsters[C.mon];
    return { body: recolorBank(M, lk.hair || C.hair, lk.outfit || C.outfit), weapon: null, fx: null, anims: M.anims, fist: false, glow: null, focus: null };
  }
  const S = D.classes[C.sprite];
  if (C.bodySheet) {   // a hero on their own editable sheet with the base hero's frame layout (OmegaKingX); it gains a CHARGE animation
    // (the base hero's sword hand is on his sword sheet: tools/build_hero_hands.py cuts it out as its own layer)
    // (a hero with a bank of their own — the Archer — has their own frames, both hands and the bow painted in)
    const own = C.bank && window[C.bank];
    // (Regret keeps the Berserker's slash effects: his frames follow the Berserker's, so pc000_fx lines up — keepFx)
    if (own) return { body: { img: own.img, frames: own.frames, den: own.den }, weapon: null, fx: C.keepFx ? S.fx : own.fx || null, anims: own.anims, fist: false,
      glow: null, focus: null, aura: lk.aura && AURAS[lk.aura] && AURAS[lk.aura].swatch || null };
    const hand = C.sprite === 0 ? { img: 'assets/hero_hand.png', frames: S.weapons[0].frames } : null;
    return { body: { img: C.bodySheet, frames: S.body.frames }, weapon: hand, fx: null, anims: { ...S.anims, charge: S.anims.charge || S.anims.cast }, fist: !!C.fist,
      glow: null, focus: null, aura: lk.aura && AURAS[lk.aura] && AURAS[lk.aura].swatch || null };
  }
  return {
    // Chef Daddy wears his own hand-editable sheet (assets/chef_body.png, made by tools/build_chef_sprites.py)
    body: C.sheet && window.CHEF_BODY ? CHEF_BODY : recolorBank(S.body, lk.hair || C.hair, lk.outfit || C.outfit, lk.skin),
    // casters don't swing a sword: no weapon / slash layers, a floating focus instead
    // (Chef Daddy swings a frying pan: assets/chef_pan.png)
    // (a Zenonia 2 caster, Morpice, keeps his original weapon and attack layers)
    weapon: (C.focus && !C.z2) || C.fist ? null : C.sheet && window.CHEF_PAN ? CHEF_PAN : S.weapons[wlook || 0], fx: (C.focus && !C.z2) || C.fist ? null : S.fx, anims: holdBlankFrames(S.anims, S.body.frames), fist: !!C.fist,
    glow: lk.wglow && WEAPON_GLOWS[lk.wglow] && WEAPON_GLOWS[lk.wglow].swatch ? `drop-shadow(0 0 1.5px ${WEAPON_GLOWS[lk.wglow].swatch}) drop-shadow(0 0 3px ${WEAPON_GLOWS[lk.wglow].swatch})` : C.glow && !(C.focus && C.z2) ? GLOW[C.glow] : null,
    // (a Zenonia 2 hero keeps his own sheet as is: Morpice holds only his spellbook, no floating orb or painted fist)
    focus: C.focus && !C.z2 ? C.focus : null, focusGlow: lk.wglow && WEAPON_GLOWS[lk.wglow] && WEAPON_GLOWS[lk.wglow].swatch || (C.glow === 'arcane' ? '#9fb8ff' : '#8fffd0'),
    aura: lk.aura && AURAS[lk.aura] && AURAS[lk.aura].swatch || null,
  };
}

;
// ==== js/effects.js ====
'use strict';
// Procedural effects: the layered rainbow magic circle (fusion "layer system"), hit slashes and bursts.

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const RAINBOW = ['#ff3b6b', '#ff9a2e', '#ffe23a', '#4dff6a', '#38e8ff', '#5a7bff', '#c45aff', '#ff3b6b'];

// An elemental layer's circle uses its element's colours instead of the rainbow (CIRCLE_TINT, set while drawing it)
let CIRCLE_TINT = null;
const tintCol = (i, hsl) => CIRCLE_TINT ? CIRCLE_TINT[((i % CIRCLE_TINT.length) + CIRCLE_TINT.length) % CIRCLE_TINT.length] : hsl;
function rainbowStyle(g, x, y, rot) {
  const cols = CIRCLE_TINT || RAINBOW;
  if (g.createConicGradient) {
    const cg = g.createConicGradient(rot, x, y);
    cols.forEach((c, i) => cg.addColorStop(i / (cols.length - 1), c));
    return cg;
  }
  return CIRCLE_TINT ? CIRCLE_TINT[0] : `hsl(${(rot * 57) % 360},100%,65%)`;
}

// Glowing stroke helper: draw path twice (wide soft glow + crisp core)
function glowStroke(g, style, w, pathFn, alpha = 1) {
  g.save();
  g.globalAlpha = alpha * 0.35; g.strokeStyle = style; g.lineWidth = w * 3.2; g.lineCap = 'round';
  g.beginPath(); pathFn(); g.stroke();
  g.globalAlpha = alpha; g.lineWidth = w;
  g.beginPath(); pathFn(); g.stroke();
  g.restore();
}

// Ground circle (layers 1-3): outer rune ring, star geometry, inner rings and nodes. (x, y) = centre on the ground.
function drawGroundCircle(g, x, y, rx, ry, t, alpha = 1) {
  const rot = t / 1400;
  const st = rainbowStyle(g, x, y, rot);
  const ell = (k) => () => g.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2);
  glowStroke(g, st, 1.4, ell(1), alpha);
  glowStroke(g, st, 0.9, ell(0.86), alpha);
  glowStroke(g, st, 1.0, ell(0.52), alpha);
  glowStroke(g, st, 0.7, ell(0.42), alpha);
  // seven-pointed star between the rings
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const a = rot * 0.6 + i * Math.PI * 2 / 7;
    pts.push([x + Math.cos(a) * rx * 0.84, y + Math.sin(a) * ry * 0.84]);
  }
  glowStroke(g, st, 0.8, () => {
    for (let i = 0; i < 7; i++) {
      const p = pts[i], q = pts[(i + 3) % 7];
      g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]);
    }
  }, alpha * 0.9);
  // runes around the outer band and node circles
  g.save();
  g.globalAlpha = alpha;
  g.font = `${Math.max(5, rx * 0.11)}px "Segoe UI Symbol", serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = -rot + i * Math.PI * 2 / n;
    g.fillStyle = tintCol(i, `hsl(${(i * 15 + t / 8) % 360},100%,70%)`);
    g.fillText(RUNES[i % RUNES.length], x + Math.cos(a) * rx * 0.93, y + Math.sin(a) * ry * 0.93);
  }
  for (let i = 0; i < 6; i++) {
    const a = rot + i * Math.PI / 3;
    const nx = x + Math.cos(a) * rx * 0.47, ny = y + Math.sin(a) * ry * 0.47;
    g.strokeStyle = tintCol(i, `hsl(${(i * 60 + t / 6) % 360},100%,65%)`); g.lineWidth = 0.7;
    g.beginPath(); g.ellipse(nx, ny, rx * 0.06, ry * 0.06, 0, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}

// One tilted orbital ring (layer 4), centred at (x, y) with radius r; tilt = ring's rotation in the view plane,
// squash = how edge-on it is. Rune ticks run along it.
function drawOrbit(g, x, y, r, tilt, squash, t, alpha = 1, hueShift = 0) {
  g.save();
  g.translate(x, y); g.rotate(tilt);
  const st = rainbowStyle(g, 0, 0, t / 900 + hueShift);
  glowStroke(g, st, 1.3, () => g.ellipse(0, 0, r, r * squash, 0, 0, Math.PI * 2), alpha);
  glowStroke(g, st, 0.6, () => g.ellipse(0, 0, r * 0.9, r * squash * 0.9, 0, 0, Math.PI * 2), alpha * 0.8);
  g.globalAlpha = alpha;
  for (let i = 0; i < 18; i++) {
    const a = t / 500 + i * Math.PI * 2 / 18;
    const px = Math.cos(a) * r * 0.95, py = Math.sin(a) * r * squash * 0.95;
    g.fillStyle = tintCol(i, `hsl(${(i * 20 + t / 5) % 360},100%,75%)`);
    g.fillRect(px - 0.6, py - 0.6, 1.2, 1.2);
  }
  g.restore();
}

// Embers / sparks rising around a ring (deterministic from t, no state)
function drawEmbers(g, x, y, rx, ry, t, count, alpha = 1, colorful = true) {
  g.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 97.13;
    const life = 900 + (i % 7) * 120;
    const k = ((t + seed * 13) % life) / life;
    const a = seed + i;
    const px = x + Math.cos(a) * rx * (0.7 + 0.35 * Math.sin(seed)), py = y + Math.sin(a) * ry * 0.9 - k * 46;
    g.globalAlpha = alpha * (1 - k);
    g.fillStyle = colorful ? tintCol(i, `hsl(${(i * 37 + t / 6) % 360},100%,65%)`) : (CIRCLE_TINT ? CIRCLE_TINT[0] : '#ffb347');
    const s = 1.4 - k;
    g.fillRect(px - s / 2, py - s / 2, s, s);
  }
  g.restore();
}

// (named drawCircleDust: world.js drawDust, the hero's footstep puffs, used to override it, so this dust never drew)
function drawCircleDust(g, x, y, t, alpha, R = 33) {
  // the same soft cream puffs as the hero's footsteps (world.js drawDust), kicked up all round the ring's edge: each drifts a
  // little outward and up, swells and fades over 0.7 s, then starts again a little further round
  g.save(); g.fillStyle = 'rgb(236,226,206)';
  for (let i = 0; i < 12; i++) {
    const k = (t / 700 + i * 0.37) % 1, a = (i / 12 + Math.floor(t / 700 + i * 0.37) * 0.29) * Math.PI * 2;
    const ex = Math.cos(a), ey = Math.sin(a), d = R * (1.05 + k * 0.22), r = 1.4 + 2.4 * Math.sqrt(k);
    const px = Math.round(x + ex * d), py = Math.round(y + ey * d * 0.38 - k * 4);
    g.globalAlpha = alpha * 0.42 * (1 - k) * (k < 0.15 ? k / 0.15 : 1);
    g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px + 1.6, py + 0.6, r * 0.6, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// The fusion cast: six steps over `dur` ms, matching the layer-system reference:
// 1 stance & embers · 2 ground circle ignites · 3 first orbit · 4 crossing orbits · 5 runic energy · 6 complete gyroscope
const CIRCLE_STEP_MS = 260;
function drawFusionCircle(g, c, phase) {
  const t = c.t, step = Math.min(6, Math.floor(t / CIRCLE_STEP_MS) + 1);
  const fadeOut = c.t > c.dur - 250 ? Math.max(0, (c.dur - c.t) / 250) : 1;
  const x = c.x, y = c.y, R = c.r || 34;
  const ramp = s => Math.min(1, Math.max(0, (t - (s - 1) * CIRCLE_STEP_MS) / CIRCLE_STEP_MS)) * fadeOut;
  CIRCLE_TINT = c.tint || null;
  g.save();
  g.globalCompositeOperation = 'lighter';
  if (phase === 'ground') {
    // step 1: ember ring on the floor
    drawEmbers(g, x, y, R * 1.15, R * 0.42, t, 18, 0.9 * fadeOut, step >= 2);
    if (step === 1) glowStroke(g, c.tint ? c.tint[0] : '#ff8a2e', 0.8,() => g.ellipse(x, y, R * 1.1, R * 0.4, 0, 0, Math.PI * 2), 0.5 * ramp(1));
    // step 2+: the rainbow ground circle
    if (step >= 2) drawGroundCircle(g, x, y, R * 1.25, R * 0.46, t, ramp(2));
    if (step >= 2) { g.globalCompositeOperation = 'source-over'; drawCircleDust(g, x, y, t, ramp(2), R * 1.25); }
  } else {
    const cy = y - 20;
    if (step >= 2) {   // swirling ribbons rising (step 2)
      for (let k = 0; k < 2; k++) {
        const a0 = t / 300 + k * Math.PI;
        g.strokeStyle = c.tint ? c.tint[k + 1] : k ? '#38e8ff' : '#4dff6a'; g.lineWidth = 1; g.globalAlpha = 0.6 * ramp(2) * (step >= 4 ? 0.4 : 1);
        g.beginPath();
        for (let s = 0; s <= 24; s++) {
          const h = s / 24, a = a0 + h * 5;
          const px = x + Math.cos(a) * R * (0.9 - h * 0.3), py = y - h * R * 1.3 + Math.sin(a) * 4;
          s ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (step >= 3) drawOrbit(g, x, cy, R * 0.95, Math.PI / 2, 0.32, t, ramp(3), 0);                        // vertical first orbit
    if (step >= 4) { drawOrbit(g, x, cy, R * 1.05, 0.5, 0.3, t, ramp(4), 1); drawOrbit(g, x, cy, R * 1.05, -0.5, 0.3, t, ramp(4), 2); }
    if (step >= 5) { drawOrbit(g, x, cy, R * 1.2, 0.05 + Math.sin(t / 400) * 0.05, 0.26, t, ramp(5), 3); drawEmbers(g, x, cy, R, R * 0.6, t, 26, ramp(5)); }
    if (step >= 6) {
      drawOrbit(g, x, cy, R * 1.0, Math.PI / 2 + 0.4, 0.3, t, ramp(6), 4);
      // core flare
      g.globalAlpha = 0.18 * ramp(6) * (0.7 + 0.3 * Math.sin(t / 60));
      const rg = g.createRadialGradient(x, cy, 0, x, cy, R);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.4, 'rgba(255,240,180,0.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, cy, R, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  CIRCLE_TINT = null;
}

// ---------------------------------------------------------------- hits
// Impact: a crisp slash streak across the target, a punchy 4-point flare, one shockwave ring and a soft core.
// Drawn with normal blending + coloured edges so it reads on bright sand and snow as well as dark caves.
const IMPACT_MS = 230;
function drawSlash(g, s) {
  const k = s.t / IMPACT_MS;
  if (k >= 1) return;
  const e = 1 - Math.pow(1 - k, 3);
  const big = s.big, R = big ? 26 : 17;
  const ang = Math.atan2(s.dy, s.dx);
  g.save();
  g.translate(s.x, s.y);
  // soft core (additive, brief)
  if (k < 0.45) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const c = (big ? 17 : 12) * (1 - k);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, c);
    rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(0.5, s.col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 1 - k / 0.45; g.fillStyle = rg; g.beginPath(); g.arc(0, 0, c, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // shockwave ring
  g.globalAlpha = (1 - k) * 0.9;
  g.strokeStyle = s.col; g.lineWidth = (big ? 2.4 : 1.6) * (1 - k) + 0.5;
  g.beginPath(); g.ellipse(0, 0, R * e, R * e * 0.7, 0, 0, Math.PI * 2); g.stroke();
  // 4-point flare with dark edge
  const fk = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
  const fl = (big ? 11 : 7) * fk;   // (smaller since 2026-12-26: the cut is the main thing)
  if (fl > 0.5) {
    g.rotate(s.rot);
    g.globalAlpha = 1;
    const star = (len, wid) => { g.beginPath(); g.moveTo(0, -len); g.lineTo(wid, -wid); g.lineTo(len * 0.75, 0); g.lineTo(wid, wid); g.lineTo(0, len); g.lineTo(-wid, wid); g.lineTo(-len * 0.75, 0); g.lineTo(-wid, -wid); g.closePath(); };
    g.fillStyle = s.col; star(fl, fl * 0.2); g.fill();
    g.strokeStyle = 'rgba(60,20,0,0.35)'; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = '#ffffff'; star(fl * 0.6, fl * 0.12); g.fill(); g.rotate(-s.rot);
  }
  // the cut, over everything else: diagonal across the target, swept in the attack direction
  if (k < 0.6) {
    // (2026-12-26: a crisp cut in whole pixels, white with a rim in the blow's colour; it runs across the foe, then closes behind itself. hitfeel.js)
    const sk = k / 0.6, L = big ? 21 : 15, a2 = ang + Math.PI / 2 + 0.6 * (s.rot > 1.5 ? 1 : -1), cx = Math.cos(a2 + Math.PI / 2), cy = Math.sin(a2 + Math.PI / 2), to = Math.min(1, sk / 0.35), from = Math.max(0, (sk - 0.4) / 0.6), wide = Math.abs(cx) > Math.abs(cy);
    g.save(); g.translate(Math.cos(ang) * 5, Math.sin(ang) * 3); g.globalAlpha = 1;   // (over the foe's middle: the spark sits on its near side)
    for (const rim of [2, 0]) {
      g.fillStyle = rim ? s.rim || (s.rim = /^#[0-9a-f]{6}$/i.test(s.col) ? dmgMix(s.col, -0.6) : s.col) : '#ffffff';
      for (let i = -L; i <= L; i++) {
        const u = (i + L) / (2 * L); if (u > to || u < from) continue;
        const th = Math.max(1, Math.round((1 - Math.abs(i) / L) * (big ? 4 : 3))) + rim, x = Math.round(cx * i), y = Math.round(cy * i), h = th >> 1;
        if (wide) g.fillRect(x, y - h, 1, th); else g.fillRect(x - h, y, th, 1);
      }
    }
    g.restore();
  }
  g.restore();
}
// Spark streaks flung away from the attacker
function impactBurst(world, x, y, col, n = 8, dx = 1, dy = 0) {
  const base = Math.atan2(dy, dx);
  for (let i = 0; i < n; i++) {
    const a = base + rand(-1.1, 1.1) + (i % 4 === 0 ? Math.PI + rand(-0.6, 0.6) : 0), sp = rand(110, 240);
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8, t: 0, life: rand(120, 230), col: i % 3 ? col : '#ffffff', size: rand(1, 1.8), streak: true, drag: 0.92 });
  }
}

;
// ==== js/combat.js ====
'use strict';
// Actors, combat resolution, passives, statuses, monster AI, spells and fusion attacks.

const GRAVITY = 560, JUGGLE_MAX = 9, AIR_HIT_Z = 140, HITSTUN = 600, LUNGE = 34;
// Juggle physics: air hits pop a foe toward a set height (they don't stack — hitting a foe that is already high
// just keeps it there), launchers top out at LAUNCH_APEX, gravity grows a little with every juggle hit, and after
// JUGGLE_LIMIT air hits the foe drops to the ground and has to be knocked up again from there.
const JUGGLE_APEX = 30, LAUNCH_APEX = 64, JUGGLE_LIMIT = 14;
const vzForApex = (z, apex) => Math.sqrt(2 * GRAVITY * Math.max(0, apex - z));
const FIST_CHAIN = ['atk1', 'atk2', 'atk1', 'atk3'];
const MELEE = { atk1: { mul: 0.8, push: 30, pop: 135 }, atk2: { mul: 0.9, push: 35, pop: 145 },
  atk3: { mul: 1.4, push: 60, launch: 235, pop: 165 } };
const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// RANKED RULES (the Ranked Arena only): every blow and spell lands for 5% of its damage, spell cooldowns run at a third of
// the speed (+200%: three times as long), the Layer Skill's cooldown is 2.5 times as long (+150%), and each round opens with
// every spell and the Layer on cooldown (main.js)
const RANKED_RULES = { dmg: 0.05, cdRate: 1 / 3, layerCd: 2.5 };
const rankedOn = w => !!(w && window.GAME && GAME.arena && GAME.arena.ranked && GAME.world === w);
// Chef Daddy's passive, In the Weeds: when overwhelmed (below 40% HP, or 3+ foes close by) he slips into a calm
// where the world crawls — every foe runs at `slow` speed for `dur` ms while he moves and swings faster.
const WEEDS = { dur: 6000, cd: 30000, slow: 0.4, hp: 0.4, crowd: 3, near: 70, haste: 1.35 };
const dirTo = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);

// ---------------------------------------------------------------- actor creation
function makePlayerActor(profile, team, x, y) {
  const st = profileStats(profile);
  const a = baseActor('player', team, x, y);
  Object.assign(a, {
    cls: profile.cls, look: st.look, maxHp: st.hp, hp: st.hp, maxMp: st.mp, mp: st.mp,
    atk: st.atk, def: st.def, crit: st.crit, spd: st.spd, passives: st.passives, spellAmp: st.spellAmp || 0, cdr: cdrOf(st.cdr),
    spells: st.spells, fusion: st.fusion, cds: [0, 0, 0], fgauge: 0, h: 28, lv: st.lv,
    style: CLASSES[profile.cls].style, banks: playerBanks(profile.cls, profile.look, st.look), shine: gearShine(profile),
    familiarSpecies: profile.cls === 4 ? familiarPicks(profile) : null,
    layerChoice: profile.layerChoice || 'holy',
    layerM: window.GAME && profile === GAME.profile ? (profile.layerM = profile.layerM || {}) : null,   // Layer Mastery (layers.js)
  });
  return a;
}
// FOLLOWING: the hero leaves a trail of footsteps (owner.steps; not .trail, which is the afterimages); each follower aims for a point a set way back along it, so they
// walk behind you the way you came, round corners, instead of copying your moves. The partner is first in line, then the
// hound, the wolf, the drake, then familiars; each a little to one side so they never stand on each other.
const FOLLOW = { step: 3, keep: 120, first: 24, gap: 18, side: 7 };
const FOLLOW_RANK = { hero: 0, pet: 1, wolf: 2, drake: 3 };
function followSpot(o, m) {
  let T0 = o.steps || (o.steps = [{ x: o.x, y: o.y }]), last = T0[T0.length - 1];
  if (Math.hypot(o.x - last.x, o.y - last.y) > 60) { T0 = o.steps = [{ x: o.x, y: o.y }]; last = T0[0]; }   // (a teleport or a door: start a fresh trail)
  if (Math.hypot(o.x - last.x, o.y - last.y) >= FOLLOW.step) { T0.push({ x: o.x, y: o.y }); if (T0.length > FOLLOW.keep) T0.shift(); }
  const rank = FOLLOW_RANK[m.petKind || ''] ?? (4 + Math.abs(Math.round(m.slot || 0))), want = FOLLOW.first + rank * FOLLOW.gap;
  let px = o.x, py = o.y, d = 0, ax = 0, ay = 1;
  for (let i = T0.length - 1; i >= 0; i--) {
    const q = T0[i], seg = Math.hypot(q.x - px, q.y - py);
    if (seg > 0) { ax = (px - q.x) / seg; ay = (py - q.y) / seg; }
    if (d + seg >= want) { const k = (want - d) / seg; px += (q.x - px) * k; py += (q.y - py) * k; d = want; break; }
    d += seg; px = q.x; py = q.y;
  }
  if (d < want) { const [bx, by] = DV[o.dir]; px -= bx * (want - d); py -= by * (want - d) * 0.7; ax = bx; ay = by; }   // (a short trail: just behind where you face)
  const side = (rank % 2 ? 1 : -1) * FOLLOW.side;   // to alternate sides of the line
  return { x: px - ay * side, y: py + ax * side * 0.6 + 4 };
}
function makeMonster(sp, tier, x, y) {
  const S = SPECIES[sp], bank = D.monsters[sp];
  const a = baseActor('monster', 1, x, y);
  const passives = monsterPassives(sp, tier);
  const big = bank.h > 48;
  Object.assign(a, {
    sp, tier, plist: passives, passives: sumPassives(passives, true),
    maxHp: Math.round(S.hp * HP_MULT[tier] * MOB_BASE.hp), atk: S.dmg * DMG_MULT[tier] * MOB_BASE.atk, def: tier * 1.5 * MOB_BASE.def, crit: 0,
    spd: S.spd, h: bank.h, heavy: big, pal: Math.min(bank.imgs.length - 1, tier >= 8 ? 3 : tier >= 6 ? 2 : tier >= 4 ? 1 : 0),
    scale: tier >= 6 ? 1 + (tier - 5) * 0.06 : 1,
    ai: { mode: 'wander', t: rand(0, 1500), tx: x, ty: y, cast: rand(3000, 6000) },
    spell: tier >= 5 ? cardSpell({ sp, tier }) : null,
  });
  a.hp = a.maxHp;
  return a;
}
function baseActor(kind, team, x, y) {
  return { id: uid(), kind, team, x, y, z: 0, vx: 0, vy: 0, vz: 0, dir: 2, state: 'free', anim: 'idle', t: 0, loop: true,
    hp: 1, maxHp: 1, mp: 0, maxMp: 0, shield: 0, barrierT: 8000, status: {}, combo: 0, comboT: 0,
    juggled: 0, bounced: false, stun: 0, invuln: 0, downT: 0, hitIds: new Set(), hitLanded: false, queued: false,
    alpha: 1, dead: false, remove: false };
}

// ---------------------------------------------------------------- animation glue
function actorAnims(a) {
  if (a.bank) return fullAnims(a.bank);
  if (a.kind === 'player') return a.banks.anims;
  if (a.kind === 'monster') return a.pet || a.npcBody ? fullAnims(charBank(a.sp)) : D.monsters[a.sp].anims;   // (the dog: an NPC sprite, see pet.js)
  return D.npcs[a.npc].anims;
}
const MON_MAP = { charge: 'cast', atk1: 'attack', atk2: 'attack', atk3: 'attack', skill: 'attack', cast: 'attack', knock: 'hurt', down: 'hurt', win: 'idle' };
function animSeq(a, name) {
  const A = actorAnims(a);
  let n = name;
  if (!A[n]) n = MON_MAP[n] || 'idle';
  if (!A[n]) n = 'idle';
  // (a hero whose sheet draws his fighting moves from the side only, Aven: facing up or down he keeps the side he last faced)
  if (a.kind === 'player' && !a.bank && CLASSES[a.cls].sideMoves) { if (a.dir % 2) a.side = a.dir; if (n !== 'idle' && n !== 'walk') return A[n][a.side || 1]; }
  const dir = a.bank && a.bank.side ? (a.side = a.dir % 2 ? a.dir : a.side || 1) : a.dir;   // (art that only faces sideways keeps its last side)
  return A[n][dir] && A[n][dir].length ? A[n][dir] : A[n].find(s => s.length);
}
function animSpeed(a) {
  const fr = frenzyOf(a.passives);
  if (a.state === 'dashing') return 2.5;
  if (a.running && a.anim === 'walk') return 1.7;
  const cls = a.kind === 'player' ? CLASSES[a.cls].anim : 1;
  return cls * (1 + fr / 100) * (a.status.freeze ? 0.6 : 1) * (a.transcend > 0 && a.kind === 'player' && lsk(a, 'ascend') ? 1.25 : 1)   // ascended: faster swings
    * (a.weedsT > 0 ? WEEDS.haste : 1) * (a.heatT > 0 ? 1.2 : 1) * (a.animMul || 1);
}
function setAnim(a, name, loop = false) {
  if (a.anim === name && a.loop && loop) return;
  a.anim = name; a.t = 0; a.loop = loop; a.hitIds.clear(); a.hitLanded = a.hitLanded && name !== 'idle'; a.animMul = 1;
}
// FULL ANIMATIONS IN SHORT MOVES (2026-12-08, the user: "i dont think all the characters are using theyre full sprite attack
// animation"; BUILD IT): a spell's cast ended at 260 ms and a dash card at 320 ms, so the hero's cast (462-990 ms) and swing
// (396-990 ms) were cut off before their release frames. fitAnim starts the animation and, when it is longer than the move,
// plays it faster (a.animMul, reset by setAnim) so every frame shows and it ends with the move.
function fitAnim(a, name, ms, loop = false) {
  setAnim(a, name, loop);
  const L = animLen(a, name);
  if (ms > 0 && L > ms) a.animMul = L / ms;
}
// how long a hero's spell cast lasts: the cast animation's own length, at least the old 260 ms and at most 450 ms
// (2026-12-26, the user: "when i turn using my card it feels like its x2 speed", BUILD IT: the longest casts, Lu's, Morpice's and
// Daza's, played about twice as fast as drawn to fit those 450 ms; now none plays faster than CAST_FIT.fast, it lasts longer instead)
const CAST_FIT = { min: 260, max: 450, dash: 480, fast: 1.3 };
// how long a move of this animation lasts: its own length, within lo and hi ms, and never squeezed more than CAST_FIT.fast
function castFit(a, name, lo, hi) { const L = animLen(a, name); return Math.max(lo, Math.min(hi, L), L / CAST_FIT.fast); }
// a dash card's swing: the hero's third combo swing, whole, over the dash (at least CAST_FIT.dash ms so a long swing isn't a blur)
function dashSwing(a) {
  if (a.kind !== 'player') { setAnim(a, 'attack'); return; }
  a.animMul = 1; a.castLen = Math.max(a.castLen || 0, castFit(a, 'atk3', CAST_FIT.dash, CAST_FIT.dash)); fitAnim(a, 'atk3', a.castLen);
}
function animLen(a, name = a.anim) { return seqDur(animSeq(a, name), animSpeed(a)); }
function animDone(a) { return !a.loop && a.t >= animLen(a); }

// ---------------------------------------------------------------- geometry
function hurtbox(a) {
  const w = Math.max(14, (a.h || 26) * 0.55) * (a.scale || 1), h = (a.h || 26) * (a.scale || 1);
  return { x: a.x - w / 2, y: a.y - h - a.z, w, h: h + 4 };
}
function meleeBox(a, reach) {
  const r = reach;
  switch (a.dir) {
    case 0: return { x: a.x - 18, y: a.y - 26 - r, w: 36, h: r + 8 };
    case 1: return { x: a.x + 2, y: a.y - 30, w: r, h: 34 };
    case 2: return { x: a.x - 18, y: a.y - 8, w: 36, h: r + 4 };
    default: return { x: a.x - 2 - r, y: a.y - 30, w: r, h: 34 };
  }
}
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// two players in a friendly duel (netduel.js) may hit each other, and only each other
const duelFoes = (a, o) => !!(a && o && a !== o && a.duelLive && o.duelLive && a.duelId === o.duelId);   // (the duel's number, not the actor: a rebuilt hero stays in it)
function enemiesOf(world, a) { return world.actors.filter(o => (o.team !== a.team || duelFoes(a, o)) && !o.dead && (o.kind === 'player' || o.kind === 'monster')); }
function nearestEnemy(world, a, maxD = 999) {
  let best = null, bd = maxD;
  for (const o of enemiesOf(world, a)) { if (a.ally && o.ward && o.guardian != null) continue; const d = dist(a, o); if (d < bd) { bd = d; best = o; } }   // (a partner leaves a warded Guardian alone: guardsign.js)
  return best;
}

// ---------------------------------------------------------------- damage
function floatText(world, x, y, str, col = '#fff', size = 10) {
  const num = /^\d/.test(str), x0 = x, y0 = y;
  const tick = size < 9 && /^\d+!$/.test(str);   /* (small critical ticks, burn and thorns, add up too) */
  if (num && (tick || /^\d+$/.test(str))) {   // MERGE: a quick hit on the same spot, in the same colour, adds to the number already showing (a calmer screen)
    const same = world.floats.find(f => f.num && f.t < 250 && !f.netSent && f.col === col && (tick ? /^\d+!$/ : /^\d+$/).test(f.str) && Math.abs(f.x0 - x0) < 14 && Math.abs(f.y0 - y0) < 14);
    if (same) { same.str = parseInt(same.str, 10) + parseInt(str, 10) + (tick ? '!' : ''); same.size = Math.min(size + 3, Math.max(same.size, size) + 0.5); same.t = Math.min(same.t, 60); return; }   // (it grows a touch with each hit; not after it went to co-op friends)
  }
  if (!num && !/^[+\-~]/.test(str) && str !== 'PAYBACK!') {   // the same message again (a spell on cooldown, Not enough MP, pressed over and over) refreshes the one already showing instead of piling up copies
    const key = str.replace(/[\d.]+/g, '#'), same = world.floats.find(f => !f.num && f.t < 600 && Math.abs(f.x0 - x0) < 34 && typeof f.str === 'string' && f.str.replace(/[\d.]+/g, '#') === key);
    if (same) { const t = Math.min(same.t, 120); same.y -= (same.t - t) * 0.035; same.str = str; same.col = col; same.t = t; return; }   /* (it stays where it is and simply lasts longer) */
  }
  if (!num) {   // word labels (+9 G, RESTED +16, ELITE!) that land on one spot line up one above the other instead of overlapping
    const near = world.floats.filter(f => !f.num && f.t < 600 && Math.abs(f.x0 - x0) < 34).map(f => ({ y: f.y - f.t * 0.035, s: f.size })).sort((a, b) => b.y - a.y);
    for (const f of near) { const gap = Math.max((f.s + size) / 2 + 2, typeof DSAY !== 'undefined' ? DSAY.gap : 0); if (Math.abs(f.y - y) < gap) y = f.y - gap; }
  }
  world.floats.push({ x: x + (num ? rand(-4, 4) : 0), y, x0, y0, str, col, size, t: 0, num, vx: rand(-14, 14) });
}

// opts: {base, melee, launch, pop, push, el, status, spell, kind}
// ELEMENT TRIPLE: when the three equipped spells share one element, everything the hero deals in that element hits 15% harder
const TRIPLE_BONUS = 0.15, SPELL_SET = { triple: 0.15, pair: 0.10, mixed: 0.05 };
// C9 (2026-11-27): spellTriple() removed here, it was never called.
// THE SPELL SET, from the elements of the three spells in Q/E/R: three of one element +15% to it (a TRIPLE), two of one +10% to
// that dominant element (a PAIR), three different +5% to each of the three (MIXED). spellSet(els) -> { kind, els: { el: bonus } }
function spellSet(els) {
  if (els.length < 3 || els.some(e => !e)) return null; const n = {}; for (const e of els) n[e] = (n[e] || 0) + 1; const keys = Object.keys(n);
  if (keys.length === 1) return { kind: 'triple', lead: keys[0], els: { [keys[0]]: SPELL_SET.triple } };
  if (keys.length === 2) { const lead = keys.find(k => n[k] === 2); return { kind: 'pair', lead, els: { [lead]: SPELL_SET.pair } }; }
  return { kind: 'mixed', lead: null, els: Object.fromEntries(keys.map(k => [k, SPELL_SET.mixed])) };
}
function spellSetBonus(a, el) { const S = a && a.kind === 'player' && a.spells; if (!S || !el) return 0; const set = spellSet(S.map(s => s && s.el)); return set ? set.els[el] || 0 : 0; }
// CRITS FOR ALL YOUR DAMAGE (2026-12-23, the user: "crit chance and damage work across the board for any damage the person does").
// Blows, spells and casts rolled a crit already; summons, King's Legion, the dog and a partner had only their own chance (0 for most),
// and burn, poison, thorns and chips on a raised guard never rolled. Now a helper uses its hunter's chance when that is higher, and
// each burn or poison tick, thorn and chip rolls it too. x2 for all. Only for people (critHero): monsters gain none.
const critHero = a => {
  const own = a && a.kind === 'player', h = own ? a : a && (a.ally || a.pet) ? a.owner : null, G = window.GAME, p = G && G.world && G.world.player; if (!h || h.kind !== 'player') return null;
  if (h === p || h.netGid || (h.coop2 && !h.invader)) return h;
  return !own && p && !h.coop2 && !h.invader && h.team === p.team ? p : null;   // (a helper called before the hero's stats were rebuilt, main.js refreshPlayer: its owner is the old copy)
};
const critOwn = a => (a.crit || 0) + ((a.passives && a.passives.crit) || 0) + (a.skCrit || 0);   // (skCrit: a spark chain is running, goldcards.js)
const critPct = a => { const h = critHero(a); return Math.min(CRIT_CAP, h && h !== a ? Math.max(critOwn(a), critOwn(h)) : critOwn(a)); };
const critOver = a => (critHero(a) ? 1 + Math.max(0, critPct(a) - 100) / 100 : 1);   // (a sure critical grows on: 130% chance = 30% more critical damage)
const critTick = a => (critHero(a) ? critPct(a) : 0);   // (kept on the burn or poison itself, s.burn.cc: who left it may be gone by then)
const critRoll = pct => pct > 0 && Math.random() * 100 < pct;
// THREE KINDS OF HIT (2026-12-26, the user: "i want 3 colors": normal, critical, "double amage with critical"): 1 in DCRIT.one criticals
// is a DOUBLE CRITICAL, x4 in place of x2, in its own fire colour with the word DAMAGE. Yours and your helpers' only (critHero), never a monster's.
const DCRIT = { one: 5, mul: 4, col: '#ff6102' }, CRIT_COL = '#ffd23f';
// (own: the hero whose blow it is, or true; own.x4up: LAYER SPARK's climbing chance in %, zspark.js)
const critMul = own => (own && Math.random() * 100 < Math.max(own.x4up || 0, 100 / DCRIT.one) ? DCRIT.mul : 2), critCol = mul => (mul > 2 ? DCRIT.col : CRIT_COL);
// WHOSE SOUND IS IT (2026-12-25, the user: "hit sound effects should only work when the player attacks", everyone else's silent). Every blow's sound goes
// through here with the fighters it belongs to: it plays only for a hero steered on this screen. A friend's (online) is sent to that friend alone
// (netsfx.js). Partners, pets, monsters and rivals make none. Being hit yourself is SFX.ouch, a soft hurt.
const ownHero = (w, a) => !!a && (a === w.player || (!!w.p2 && !w.cpu && a === w.p2));   // (two on one keyboard: both)
function fightSfx(world, who, k, arg) {
  if (typeof SFX === 'undefined' || !SFX[k]) return;
  const L = Array.isArray(who) ? who : [who];
  if (typeof netSfxTo === 'function') for (const a of new Set(L)) if (a && a.netGid) netSfxTo(a.netGid, k, arg);
  if (L.some(a => ownHero(world, a))) { if (typeof netSfxOwn === 'function') netSfxOwn(k, arg); else SFX[k](arg); }
}
// THORNS ON A HERO (2026-12-28, a fan: "he has high damage so hes 1 shoting himself"): a share of the hitter's own blow came back with no
// limit, past shield and armour, and left a strong hero at 1 HP. Now one blow costs a hero at most `hit` of the full health and a second
// at most `sec`, the shield takes it first, and it stops below `floor`. Heroes are you, friends, rivals, invaders and helpers;
// a monster that runs into your own Thorns feels them as before.
const THORN = { hit: 0.02, sec: 0.05, floor: 0.2 };
const thornHero = a => a.kind === 'player' || !!a.ally || a.team === 0;
function thornBack(a, r) {
  if (!(r > 0) || !thornHero(a)) return r;
  if (a.devGod || a.dead || !(a.hp > 0)) return 0;
  const now = performance.now(), T = a.thornT && now - a.thornT.at < 1000 && now >= a.thornT.at ? a.thornT : (a.thornT = { at: now, sum: 0 });
  r = Math.floor(Math.min(r, Math.max(1, a.maxHp * THORN.hit), a.maxHp * THORN.sec - T.sum)); if (r <= 0) return 0;
  const ab = Math.min(a.shield || 0, r), hurt = Math.floor(Math.max(0, Math.min(r - ab, a.hp - a.maxHp * THORN.floor)));
  if (ab > 0) a.shield -= ab;
  a.hp -= hurt; r = Math.round(ab + hurt); T.sum += r; return r;
}
function dealDamage(world, att, def, opts) {
  if (def.heroPartner) def.dojoGuard = !!world.dojoRoom;   // (sparring never costs you your partner)
  if (def.state === 'dashing' && !def.dodged) { def.dodged = true; floatText(world, def.x, def.y - 40, 'DODGE', '#9fe8ff', 9); }
  if (def.ward && att && att.kind === 'player' && !(def.wardT > 0)) { def.wardT = 900; if (def.guardian != null) gwHit(world, att, def); else floatText(world, def.x, def.y - 60, def.wardWhy ? `WARDED — ${def.wardWhy}` : 'WARDED', '#d8b8ff', 9); }
  if (def.dead || def.invuln > 0 || def.devGod || def.ward || def.state === 'down' || (def.state === 'air' && def.hp <= 0)) return false;   // (devGod: OmegaKingX's god mode)
  if (world.animals && !def.animalBody) (world.fray = world.fray || []).push({ x: def.x, y: def.y, t: performance.now() });   // a fight here: the herds nearby bolt (animals.js)
  if (def.ghalo && typeof guardianBlock === 'function' && guardianBlock(world, att, def, opts)) return false;   // the Guardian Halo takes the hit and answers it (layerswords.js)
  if (def.z > AIR_HIT_Z && !opts.spell) return false;
  // BLOCK: a raised guard is a bubble all round you (world.js drawGuard), so it holds from every side. Blows are mostly soaked,
  // and spells are DEFLECTED (no damage).
  // Perfect block (first 0.18 s) = PARRY: no damage, and the attack — blow or spell — is REFLECTED back at whoever
  // threw it, hitting them for its full power and stunning them. (A reflected attack can't be reflected again.)
  if (def.state === 'block' && att !== def) {
    const tx = att.x - def.x, ty = att.y - def.y, tl = Math.hypot(tx, ty) || 1;
    {   // (any side: the bubble is round)
      const hx = def.x + tx / tl * 14, hy = def.y - 13 - def.z + ty / tl * 10;   // (where the blow meets the bubble)
      def.blockFlash = 160;
      if (def.blockT < guardPerfect(def) + (att.parryEaseT > 0 && opts.spell ? 450 : 0)) {   // (Wide Parry: guard.js)
        guardSpend(world, def, -GUARDX.parry);
        if (def.chiOn && !(def.chiT > 0)) def.chi = Math.min(CHI.max, (def.chi || 0) + CHI.parry);   // (a boss's telegraphed spell: a wider window)
        floatText(world, def.x, def.y - 44, 'PARRY!', '#ffe08a', 11);
        world.rings.push({ x: hx, y: def.y, r: 22, t: 0, col: '#ffe08a' });
        impactBurst(world, hx, hy, '#ffe08a', 10, tx || 1, ty);
        world.hitStop = Math.max(world.hitStop, 120); world.shake = Math.max(world.shake, 3);
        fightSfx(world, [def, att], 'parry');
        if (window.GAME && GAME.world && def === GAME.world.player) bumpStat('parries'); else if (def.netGid && typeof netStatTo === 'function') netStatTo(GAME, def.netGid, 'parries');   // (a co-op friend's parry counts on their save)
        if (!opts.reflected && !att.dead) {   // REFLECT: the attack goes back to its caster, who is stunned
          const col = opts.spell ? (ELEMENTS[opts.el] || {}).col || '#ffe08a' : '#ffe08a';
          world.bolts.push({ x1: hx, y1: hy, x2: att.x, y2: att.y - 14 - (att.z || 0), t: 0, dur: 220, seed: Math.random() * 1000, w: 2, col });
          dealDamage(world, def, att, { ...opts, reflected: true, melee: false, launch: 0, pop: 120, push: 60 });
          if (!att.dead) {
            att.state = 'hurt'; att.stun = GUARD.reflectStun * (att.heavy ? 0.6 : 1); setAnim(att, 'hurt'); att.vx = tx / tl * 70; att.vy = ty / tl * 70;
            floatText(world, att.x, att.y - 48, 'REFLECTED · STUNNED', col, 9);
            world.rings.push({ x: att.x, y: att.y, r: 18, t: 0, col });
          }
        }
        return true;
      }
      if (opts.spell) {   // a guard deflects spells outright
        guardSpend(world, def, GUARDX.spell);   // (each one wears the guard down: guard.js)
        floatText(world, def.x, def.y - 34, 'DEFLECT', '#c8e8ff', 9);
        impactBurst(world, hx, hy, (ELEMENTS[opts.el] || {}).col || '#9fd8ff', 8, tx || 1, ty);
        def.vx = -tx / tl * 30; def.vy = -ty / tl * 30;
        world.hitStop = Math.max(world.hitStop, 45);
        fightSfx(world, [def, att], 'block');
        return true;
      }
      let dmg = opts.base * (opts.spell ? GUARD.spell : opts.crush ? GCRUSH.soak : GUARD.melee) * 100 / (100 + (def.def || 0) * totemDef(def) * 4);
      dmg = Math.max(1, Math.round(dmg * (rankedOn(world) ? RANKED_RULES.dmg : 1))); if (def.chance || def.sup) dmg = oneSoft(def, dmg);
      def.hp = Math.max(def.dojoGuard || def.duelLive ? 1 : 0, def.hp - dmg); if (def.dummy) dummyHit(world, def, dmg);   // (a guard can't save you from a blow you can't afford; only Dojo sparring stops at 1 HP)
      floatText(world, def.x, def.y - 34, opts.crush ? 'CRUSHED' : 'BLOCK', opts.crush ? '#ff8a6a' : '#9fd8ff', 9);
      impactBurst(world, hx, hy, '#9fd8ff', 6, tx || 1, ty);
      def.vx = -tx / tl * 45; def.vy = -ty / tl * 45;   // pushed back a little, but no stagger
      world.hitStop = Math.max(world.hitStop, 55); world.shake = Math.max(world.shake, 1.5);
      fightSfx(world, [def, att], 'block');
      guardSpend(world, def, opts.crush ? GCRUSH.drain : GUARDX.melee);   // (a guard crusher drains most of it)
      return true;
    }
  }
  const P = def.passives || {}, AP = att.passives || {};
  if ((P.evade && Math.random() * 100 < evadeOf(P)) || (def.smokeT > 0 && Math.random() < 0.5)) { floatText(world, def.x, def.y - 34 - def.z, 'MISS', '#9fd3ff'); return true; }
  if (def.chance && def.chance.left > 0 && !def.driving) { oneStop(world, def, att); return false; }   // I JUST NEED 1 CHANCE!: one of its five hits takes this one (onechance.js)
  let dmg = opts.base;
  dmg *= 1 + (AP.brutal || 0) / 100;
  if (att.buffAtk > 0) dmg *= 1.25;
  if (att.armyAtk > 0) dmg *= 1 + att.armyAtk;      // One Man Army's third card (onemanarmy.js)
  if (def.armyDef > 0) dmg /= 1 + def.armyDef;
  if (att.chiT > 0) dmg *= chiPower(att.chiLv || 1) + (att.kiPower || 0);   // after a Chi release (chi.js)
  dmg *= seasonDamage(att, def, opts);   // the week's theme (season.js)
  if (opts.el) dmg *= 1 + spellSetBonus(att, opts.el);   // the SPELL SET: a triple +15%, a pair +10% to its element, three different +5% each
  if (!opts.cut || Math.random() < opts.cut) kiGain(att, opts);   // (cut: one of the x4 Layer's light cuts, which weigh little: layerslash.js)
  // every blow, spell and helper of yours fills the Ki gauge (chi.js)
  if (def.pet) dmg *= 1 - def.pet.guard;           // the dog's Thick Coat
  if (att.hungerMul) dmg *= att.hungerMul;            // hungry heroes hit softer
  if (att.heatT > 0) dmg *= 1.3;                      // Turn Up the Heat
  if (att.wellFed > 0) dmg *= 1.2;                    // Gourmet Meal
  if (def.wellFed > 0) dmg *= 0.8;
  if (att.meal && opts.spell && att.meal.spell) dmg *= att.meal.spell;   // food buffs (home.js MEAL_FX); ATK/DEF/crit are in the stats
  if (def.meal && def.meal.guard) dmg *= def.meal.guard;
  if (att.kind === 'monster' && !att.ally) dmg *= nightMul(1 + NIGHT.dmg);     // night: monsters hit harder…
  if (def.kind === 'monster' && !def.ally) dmg /= nightMul(1 + NIGHT.guard);   // …and shrug more off
  const sharp = att.sharpT > 0 && !opts.spell;        // Knife Sharpen: melee cuts crit more and bite deeper
  if (sharp) dmg *= 1.2;
  if (att.transcend > 0) dmg *= layerBoost(att);     // transcended: +40% attack (more with POWER)
  if (def.transcend > 0) dmg /= layerBoost(def);     // …and +40% defence
  if (att.form) dmg *= PET_FORM.boost;               // the hound's Beast Soul (pet.js)
  if (def.form) dmg /= PET_FORM.boost;
  // the dog's Elder tree: Loyal Guard and Shared Strength (pet.js)
  if (typeof petElderDmg === 'function') dmg = petElderDmg(world, att, def, dmg);
  if (typeof abDmg === 'function') dmg = abDmg(world, att, def, dmg);   // (the Abyss Tower's blessings, abyss.js)
  if (att.alphaKey) dmg *= ALPHA.hit;                  // a side area's Alpha (sideareas.js)
  if (def.alphaKey) dmg /= ALPHA.guard;
  if (def.exhausted > 0) dmg *= 1 + LAYER.exhaust;     // exhausted afterwards: +100% damage taken
  if (att.hp < att.maxHp * 0.3) dmg *= 1 + (AP.last || 0) / 100;
  let crit = false, critX = 1;
  if (Math.random() * 100 < critPct(att) + (sharp ? 40 : 0) + (opts.critBonus || 0) + ((att.pet && att.pet.wild) || 0)) { critX = critMul(critHero(att)); dmg *= critX * critOver(att); crit = true; if (att.pet && att.pet.deep) dmg *= 1 + att.pet.deep; }   // (deep: the dog's Deep Crit)
  if (att.heatT > 0 && !opts.spell && !def.dead) applyStatus(def, 'fire', dmg / critX, att);   // the heat is on: every cut burns
  if (def.status.crack) dmg *= 1.25;
  dmg *= 1 - hideOf(P) / 100;
  dmg *= 100 / (100 + (def.def || 0) * totemDef(def) * 4);
  if (def.state === 'air') dmg *= Math.max(0.35, 1 - def.juggled * 0.1);
  dmg = Math.max(1, Math.round(dmg * rand(0.92, 1.08)));
  if (opts.pctMax) dmg = Math.max(1, Math.round((def.maxHp || 1) * opts.pctMax));   // a mimic's bite: a fixed share of your max HP
  // capMax: no more than this share of a monster's max HP from one hit, a boss or heavy foe LAYER.capBoss of that (the Layer's
  // opening blast and its chain, and the splash and echo they set off, which copy these opts: 2026-12-04, the user: "using layers
  // seems to 1 shot any monster i killed a SS monster in black hole using it")
  if (opts.capMax && def.kind === 'monster' && !def.ally) dmg = Math.max(1, Math.min(dmg, Math.round((def.maxHp || 1) * opts.capMax * (def.boss || def.heavy || def.miniBoss ? LAYER.capBoss : 1))));
  if (def.iceShield > 0) {   // the Glacier Warden's ice (bosses.js): soaks the blow first; fire and heavy blows break it twice as fast
    const m2 = opts.el === 'fire' || opts.launch ? 2 : 1, ab = Math.min(def.iceShield, dmg * m2); def.iceShield -= ab; dmg -= Math.round(ab / m2);
    floatText(world, def.x, def.y - 44 - def.z, def.iceShield > 0 ? 'ICE' : 'SHIELD BROKEN!', '#bff0ff', def.iceShield > 0 ? 8 : 11);
  }
  if (def.dojoGuard) dmg = Math.min(dmg, Math.round(def.maxHp * 0.35));   // sparring: no single blow ends a dojo match
  if (rankedOn(world)) dmg = Math.max(1, Math.round(dmg * RANKED_RULES.dmg));   // (ranked rules: after every cap, so a blow lands for 5% of what it would)
  if (typeof netPartyScale === 'function') dmg = netPartyScale(att, def, dmg);   // online co-op: a bigger party, tougher monsters (netparty.js)
  if (def.driving && typeof vehShieldHit === 'function') { vehShieldHit(world, def, dmg); impactBurst(world, def.x, def.y - 14, '#8fd8ff', 6, 1, 0); return true; }   // at the wheel: the car's shield takes the whole blow, the hero doesn't even flinch (vehicles.js)
  if (def.chance || def.sup) dmg = oneSoft(def, dmg);   // (half for a while after its five hits are used: onechance.js)
  if (def.chiOn && dmg > 0) kiAdd(def, CHI.hurt, true);   // (a hit your shield soaks up feeds the Ki too)
  let soak = 0;   // (2026-12-27: one number a hit, over the head: what the shield took is part of it, not a second line of its own)
  if (def.shield > 0) { const ab = Math.min(def.shield, dmg); def.shield -= ab; dmg -= ab; soak = Math.round(ab); }
  if (typeof abLast === 'function') dmg = abLast(world, def, dmg);
  if (def.gc) dmg = gcLast(world, def, dmg);   // (the Great Constellation's Moon Veil and Iron Will: constellation.js)
  const hp0 = Math.max(0, def.hp);   // (what it had left: Thorns answers only the health a blow really took)
  def.hp = Math.max(0, def.hp - dmg); if (typeof dmgTally === 'function') dmgTally(att, def, dmg); if (typeof zsHit === 'function') zsHit(world, att, def, dmg, critX, opts.cut);   // (Z SPARK: zspark.js)
  if (def.dummy) dummyHit(world, def, dmg);   // the training dummy: counted, and whole again (training.js)
  if (def.pet && !def.heroPartner && !def.netOf && typeof petBowlGuard === 'function') petBowlGuard(world, def);
  if (def.kind === 'monster' && !def.ally && !def.dummy && att && att.team === 0) chaseCall(world, def);
  if (def.duelLive && def.hp <= 1) { def.hp = 1; if (typeof netDuelDown === 'function') netDuelDown(def); }   // a friendly duel (netduel.js): down to 1 HP and out, never dead
  if (def.dojoGuard && def.hp < 1) def.hp = 1;   // the dojo (dojo.js): a sparring match never kills   // the dog's food bag holds it at 1% HP
  if (def.kind === 'player' && att.hunter) def.hunterHitT = 3000;   // a mercenary's blow (rent.js: a death to them costs your gold)
  if (opts.tw) twistOnHit(world, att, def, dmg, opts);
  if (def.kind === 'player') {   // ten hits in a row without dashing: remind the player dash breaks combos
    def.hitStreak = (def.hitStreakT > 0 ? def.hitStreak || 0 : 0) + 1; def.hitStreakT = 2500;
    // hit by spells (twice within a few seconds): the PERFECT PARRY tip — a guard deflects them, a parry sends them back
    if (opts.spell && !opts.reflected && att !== def) {
      def.spellHits = (def.spellHitT > 0 ? def.spellHits || 0 : 0) + 1; def.spellHitT = 4000;
      if (def.spellHits >= 2 && window.GAME && GAME.world && def === GAME.world.player && performance.now() - (GAME.parryTipT || -1e9) > 60000) {
        GAME.parryTipT = performance.now(); def.spellHits = 0;
        if (!(GAME.profile.tips && GAME.profile.tips.parry)) tipEvent(GAME, 'parry');
        else GAME.toast('Tip: hold L as a spell comes, from any side, to DEFLECT it — block just as it lands to PERFECT PARRY it back at the caster and stun them!', '#ffe08a');
      }
    }
    // more than six hits in a row: the BLOCK tip (the window the first time, a reminder now and then after)
    if (def.hitStreak === 7 && window.GAME && GAME.world && def === GAME.world.player && performance.now() - (GAME.blockTipT || -1e9) > 60000) {
      GAME.blockTipT = performance.now();
      if (!(GAME.profile.tips && GAME.profile.tips.block)) tipEvent(GAME, 'block');
      else GAME.toast('Tip: hold L to BLOCK — it soaks blows and deflects spells; block just as an attack lands to PARRY it back at the caster and stun them!', '#9fd8ff');
    }
    if (def.hitStreak >= 10 && window.GAME && GAME.world && def === GAME.world.player && performance.now() - (GAME.dashTipT || -1e9) > 45000) {
      GAME.dashTipT = performance.now(); def.hitStreak = 0;
      if (!(GAME.profile.tips && GAME.profile.tips.dash)) tipEvent(GAME, 'dash');   // first time: the tip window
      else GAME.toast('Tip: press SHIFT (or K) to DASH — it works even while you are being hit, and breaks the combo!', '#9fe8ff');
    }
  }
  const asc = att.kind === 'player' && att.transcend > 0;   // ascended: numbers come out huge and gold; hits the hero takes show in soft red, so taken and dealt read apart
  floatText(world, def.x, hitNumY(def), crit && !opts.plain ? dmg + soak + '!' : String(dmg + soak),   /* (over the head and its health capsule; a tall foe: from the middle of the body, hitfeel.js) */   // (plain: no "!" on a crit — the layer swords' small chip hits)
 def.kind === 'player' && att.kind !== 'player' ? (crit ? '#ff5a6a' : '#ff8a8a') : crit ? critCol(critX) : asc ? '#fff0a0' : opts.spell ? (ELEMENTS[opts.el] || {}).col || '#fff' : '#fff', asc ? (crit ? 18 : opts.echo ? 11 : 14) : crit ? 13 : 10);
  const slam = critX > 2 && !opts.plain && typeof dmgWord === 'function' && dmgWord(world, att, def, dmg + soak);   // (a double critical says DAMAGE: dmgfont.js)
  if (!opts.cut) def.flashT = 90;
  const HL = att.kind === 'player' && !opts.spell ? heroLayer(att) : null;   // (a hero's blows spark in their Layer's colours)
  const hitCol = HL ? (crit ? HL.inner : HL.bloom) : opts.fist && !crit ? '#ffd27a' : opts.spell ? (ELEMENTS[opts.el] || {}).col || '#fff' : crit ? '#ffb81e' : '#ffa632';
  const big = !!opts.launch || crit;
  // the spark sits on the foe's near side, at most 6 px off its middle (a caster far away used to leave it hanging in the air);
  // a thrown weapon can say where it struck (opts.hitAt: {x, y, dx, dy})
  const HA = opts.hitAt, hx = HA ? HA.x : def.x - Math.max(-6, Math.min(6, (def.x - att.x) * 0.15)), hy = HA ? HA.y : def.y - 14 - def.z;
  const hdx = HA ? HA.dx || 1 : def.x - att.x || 1, hdy = HA ? HA.dy || 0 : def.y - att.y;
  if (!opts.cut) world.slashes.push({ x: hx, y: hy, dx: hdx, dy: hdy, t: 0, col: hitCol, big, rot: rand(0, Math.PI) });
  if (!opts.cut) impactBurst(world, hx, hy, hitCol, big ? 12 : 7, hdx, hdy);   // (the x4 Layer's cuts are their own picture: layerslash.js)
  if (!opts.spell && typeof xfHit === 'function') xfHit(world, att, hx, hy, crit);   // (a hit spark from the free packs: extrafx.js)
  // sustain
  if (AP.vamp) heal(world, att, dmg * AP.vamp / 100, true);
  if (opts.status && opts.el === 'dark') heal(world, att, dmg * 0.25, true);
  if (opts.status && opts.el === 'holy') heal(world, att, dmg * 0.15, true);
  if (opts.melee && P.thorns && att !== def) { const cr = critRoll(critTick(def)), cx = cr ? critMul(critHero(def)) : 1, r = thornBack(att, Math.round((thornHero(att) ? Math.min(dmg, hp0) : dmg) * P.thorns / 100) * cx); if (r > 0) { if (!thornHero(att)) att.hp = Math.max(1, att.hp - r); floatText(world, att.x, att.y - 34, cr ? r + '!' : String(r), cr ? critCol(cx) : '#ff8a8a', 8); } }
  // on-hit passives & element statuses
  if (AP.frost && Math.random() * 100 < AP.frost * (opts.cut || 1)) def.status.slow = 1500;
  if (AP.venom) def.status.poison = { t: 3000, dps: (crit && critHero(att) ? dmg / critX : dmg) * AP.venom / 100 / 3, cc: critTick(att), ki: kiMine(att) }, dmgOwn(def.status.poison, att);   // (its ticks roll their own crits)
  if (opts.status) applyStatus(def, opts.el, opts.stBase || opts.base, att);
  // meters
  if (att.kind === 'player') {
    att.mp = Math.min(att.maxMp, att.mp + 2 * (opts.cut || 1));
    att.fgauge = Math.min(100, (att.fgauge || 0) + (opts.spell ? 6 : 3.5) * (opts.cut || 1));
  }
  att.combo = def.state === 'free' || def.state === 'attack' || def.state === 'cast' ? 1 : att.combo + 1;
  att.comboT = 1300;
  if (att.kind === 'player' && att.combo >= 5 && window.GAME && GAME.world && att === GAME.world.player) questEvent(GAME, 'combo', { n: att.combo });
  att.hitLanded = true;
  // impact: freeze frame, the target shudders, the camera kicks, a meaty sound
  const stop = att.kind === 'player' ? (opts.launch ? 115 : crit ? 105 : opts.spell ? 55 : 75) : def.kind === 'player' ? 70 : 0;   // (partners and monsters trading blows don't stop the world)
  world.hitStop = Math.max(world.hitStop, stop);
  def.vibUntil = performance.now() + stop * HIT_STOP + 90;
  if (att.kind === 'player' || def.kind === 'player') world.shake = Math.max(world.shake, crit ? 3.5 : big ? 2.6 : def.kind === 'player' ? 2.2 : 1.4);
  if (!opts.cut) fightSfx(world, att, 'hit', { big, crit, magic: !!opts.spell || att.style === 'mage' });
  if (att !== def) fightSfx(world, def, 'ouch');
  if (typeof gearWear === 'function' && (!opts.cut || Math.random() < opts.cut)) gearWear(world, att, def, dmg);   // gear wears down in fights (durability.js)
  if (def.kind === 'player' && dmg > def.maxHp * 0.06) world.flash = { t: 0, dur: 160, col: '#ff2a2a' };
  react(world, att, def, opts); hitFeel(world, att, def, opts);   // (the jolt, the dust and the last flight: hitfeel.js)
  if (slam && def.kind === 'monster' && !def.boss && !def.miniBoss && !def.heavy && def.state === 'hurt') { def.vx *= DMGF.push; def.vy *= DMGF.push; }   // (a DAMAGE hit pushes a small foe a little further: dmgfont.js)
  if (def.boss && def.kind === 'monster' && def.hp > 0 && !opts.cut) bossComboBreak(world, att, def);
  if (asc && !opts.echo && !opts.cut && lsk(att, 'ascend')) ascendedImpact(world, att, def, opts);
  if (def.hp <= 0 && def.kind === 'monster' && att.team !== def.team) {   // the killing blow lands heavier
    world.hitStop = Math.max(world.hitStop, 150); world.shake = Math.max(world.shake, 4); world.slowmo = Math.max(world.slowmo || 0, 60);
    world.rings.push({ x: def.x, y: def.y, r: 26, t: 0, col: '#ffffff' });
    fightSfx(world, att, 'kill');
  }
  return true;
}

// Ascended (Layer form) hits land like meteors: a longer freeze and a heavy camera kick, a gold shockwave that
// splashes every foe close by, a phantom echo strike a beat later, white-gold sparks and a deep smite.
function ascendedImpact(world, att, def, opts) {
  world.hitStop = Math.max(world.hitStop, opts.launch ? 170 : 135);
  world.shake = Math.max(world.shake, opts.launch ? 6.5 : 5);
  const hy = def.y - 14 - def.z, dx = def.x - att.x || 1, dy = def.y - att.y;
  const L = layerPal(att);
  world.rings.push({ x: def.x, y: def.y, r: 40, t: 0, col: '#fff2b0' }, { x: def.x, y: def.y, r: 24, t: 0, col: L.mote });
  world.slashes.push({ x: def.x, y: hy, dx, dy, t: 0, col: '#ffffff', big: true, rot: rand(0, Math.PI) });
  impactBurst(world, def.x, hy, '#ffe08a', 18, dx, dy);
  impactBurst(world, def.x, hy, L.bloom, 8, -dx, -dy);
  for (const o of enemiesOf(world, att))   // shockwave splash
    if (o !== def && Math.hypot(o.x - def.x, (o.y - def.y) * 1.4) < 42) dealDamage(world, att, o, { ...opts, base: opts.base * 0.45, echo: true, launch: 0 });
  if (opts.melee) world.timers.push({ t: 120, fn: () => {   // the echo: a phantom of the same blow strikes again
    if (def.dead || def.remove) return;
    world.slashes.push({ x: def.x, y: def.y - 14 - def.z, dx: -dx, dy: -dy, t: 0, col: L.bloom, big: true, rot: rand(0, Math.PI) });
    dealDamage(world, att, def, { ...opts, base: opts.base * 0.5, echo: true, launch: 0, pop: 170 });
  } });
  fightSfx(world, att, 'smite');
}
// Bosses, mini bosses and Guardians won't sit in a combo forever: each combo against them (hits less than 1.3 s
// apart) they break out at a random hit between the 10th and the 18th — a dash off the ground, angled away from the
// attacker, briefly invincible, and the attacker's combo is broken.
// (2026-12-25, the user: "it jumps around way to much", then "BUILD IT: every 10 s": after a break the hits don't count for `rest` ms)
const BOSS_BREAK = { min: 10, max: 18, gap: 1300, invuln: 500, rest: 10000 };
function bossComboBreak(world, att, def) {
  const now = performance.now();
  if (now < (def.breakRest || 0)) { def.takenStreak = 0; def.takenT = now; return; }
  if (now - (def.takenT || 0) < BOSS_BREAK.gap) def.takenStreak = (def.takenStreak || 0) + 1;
  else { def.takenStreak = 1; def.breakAt = randi(BOSS_BREAK.min, BOSS_BREAK.max); }
  def.takenT = now;
  if (def.takenStreak < (def.breakAt || BOSS_BREAK.min)) return;
  def.takenStreak = 0; def.breakAt = randi(BOSS_BREAK.min, BOSS_BREAK.max);   // the next combo gets a fresh limit
  def.breakRest = now + BOSS_BREAK.rest;
  let dx = def.x - att.x, dy = def.y - att.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const side = Math.random() < 0.5 ? 1 : -1; [dx, dy] = [dx * 0.8 - dy * 0.6 * side, dy * 0.8 + dx * 0.6 * side];
  Object.assign(def, { z: 0, vz: 0, vx: 0, vy: 0, juggled: 0, bounced: false, hang: 0, stun: 0, downT: 0, queued: false, state: 'dashing', dashing: { t: DASH.dur * 1.3, dx, dy } });
  def.trail = def.trail || []; def.invuln = Math.max(def.invuln, BOSS_BREAK.invuln);
  if (Math.abs(dx) > Math.abs(dy)) def.dir = dx > 0 ? 1 : 3; else def.dir = dy > 0 ? 2 : 0;
  setAnim(def, 'walk', true);
  att.combo = 0; att.comboT = 0;
  world.rings.push({ x: def.x, y: def.y, r: 30, t: 0, col: '#ff6a4a' }, { x: def.x, y: def.y, r: 16, t: -80, col: '#ffffff' });
  floatText(world, def.x, def.y - 50 * (def.scale || 1), 'COMBO BREAK!', '#ff6a4a', 10);
  world.shake = Math.max(world.shake, 3);
  if (typeof SFX !== 'undefined') SFX.dash();
}
function react(world, att, def, opts) {
  let nx = def.x - att.x, ny = def.y - att.y;
  const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
  const P = def.passives || {};
  const gust = (opts.status && opts.el === 'wind' ? 1.5 : 1) * (att.kind === 'player' && att.transcend > 0 && lsk(att, 'ascend') ? 1.7 : 1);   // ascended blows hurl foes (sideways)
  const resist = def.heavy ? 0.55 : 1;
  const armor = def.state !== 'air' && P.unstop && Math.random() * 100 < P.unstop;
  if (def.hp <= 0) {
    def.dying = true;   // no regen/heal can bring it back now; it dies when it lands
    def.state = 'air'; def.z = Math.max(def.z, 0.1); def.vz = Math.max(def.vz, 170); def.juggled = JUGGLE_MAX; def.bounced = true;
    def.vx = nx * 60; def.vy = ny * 60; setAnim(def, 'knock');
    return;
  }
  if (armor) { floatText(world, def.x, def.y + 8, 'ARMOR', '#ffb36b', 8); return; }   // (at its feet: over its head it lay across the numbers, 2026-12-27)
  def.queued = false;
  if (def.state === 'air') {
    def.juggled++;
    if (def.juggled > JUGGLE_LIMIT) {   // juggle limit reached: the foe drops and lands flat (no bounce)
      def.vz = Math.min(def.vz, 0) - 80; def.hang = 0; def.bounced = true;
      def.vx = nx * 30; def.vy = ny * 30;
      setAnim(def, 'knock');
      return;
    }
    // pop back up toward a fixed height: stronger moves aim a little higher, but hits never stack height
    const apex = clamp(JUGGLE_APEX * (opts.pop || 140) / 150, 20, 46) * (def.heavy ? 0.75 : 1);
    def.vz = Math.max(vzForApex(def.z, apex), 45 * Math.pow(0.95, def.juggled));
    def.hang = opts.melee ? 140 : 80;
    def.bounced = false;   // a juggled foe that touches down bounces back up once more
    if (opts.melee && att.dir != null) {   // melee air hits steer the foe to just in front of the attacker
      const fx = att.x + DV[att.dir][0] * 20, fy = att.y + DV[att.dir][1] * 8;
      def.vx = (fx - def.x) * 5; def.vy = (fy - def.y) * 5;
    } else { def.vx = nx * 22 * gust; def.vy = ny * 22 * gust; }
    setAnim(def, 'knock'); world.shake = Math.max(world.shake, 2);
  } else if (opts.launch) {
    def.state = 'air'; def.z = 0.1; def.vz = Math.min(opts.launch * resist, vzForApex(0, LAUNCH_APEX * resist)); def.juggled = 0; def.bounced = false;
    def.vx = nx * (opts.push || 40); def.vy = ny * (opts.push || 40);
    setAnim(def, 'knock'); world.shake = Math.max(world.shake, 5);
  } else if (guardPoise(world, def, att)) {   // (poise: a crowd can't stun-lock a hero, guard.js)
    def.vx = nx * 12; def.vy = ny * 12;
  } else {
    def.state = 'hurt'; def.stun = HITSTUN * (def.kind === 'monster' && def.heavy ? 0.6 : 1);
    if (def.windup && def.heavy !== true) { def.windup = null; floatText(world, def.x, def.y - 50, 'INTERRUPTED!', '#ffd27a', 9); }
    def.vx = nx * (opts.push || 30) * gust; def.vy = ny * (opts.push || 30) * gust;
    setAnim(def, 'hurt');
  }
}

function applyStatus(def, el, base, att) {
  const s = def.status;
  if (el === 'fire') dmgOwn(s.burn = { t: 3000, dps: base * 0.12, cc: critTick(att), ki: kiMine(att) }, att);
  if (el === 'poison') dmgOwn(s.poison = { t: 4000, dps: base * 0.18, cc: critTick(att), ki: kiMine(att) }, att);
  if (el === 'ice') s.freeze = 2000;
  if (el === 'lightning') s.shock = 500;
  if (el === 'earth') s.crack = 4000;
}
function heal(world, a, amt, quiet) {
  amt = Math.round(amt);
  if (amt <= 0 || a.dead || a.dying) return;
  a.hp = Math.min(a.maxHp, a.hp + amt);
  // (2026-12-28: heals in a row, a Vampiric weapon's at every hit, add up in the one number already showing, not a column of them)
  if (!quiet || amt >= 3) { const f = a._healF; if (f && f.t < 700 && world.floats.includes(f) && /^\+\d+$/.test(f.str)) { f.str = '+' + (parseInt(f.str.slice(1), 10) + amt); f.t = Math.min(f.t, 120); } else { floatText(world, a.x, a.y - 44 - a.z, '+' + amt, '#6dff8a', 8); const n = world.floats[world.floats.length - 1]; Object.defineProperty(a, '_healF', { value: n, writable: true, enumerable: false, configurable: true }); } }
}

// ---------------------------------------------------------------- per-frame actor update
function updateActor(world, a, dt, input) {
  if (world.weeds && a.team !== world.weeds.team && a.kind !== 'npc') {   // In the Weeds: the world crawls for his foes
    if (world.weeds.t > 0 && !world.weeds.owner.dead) dt *= WEEDS.slow; else world.weeds = null;
  }
  a.t += dt;
  a.invuln = Math.max(0, a.invuln - dt);
  if (a.animalBody) { animalBodyTick(world, a); return; }   // a led animal's hidden body (animals.js)
  a.flashT = Math.max(0, (a.flashT || 0) - dt);
  if (a.buffAtk > 0) a.buffAtk -= dt;
  for (const k of ['heatT', 'sharpT', 'smokeT', 'wellFed', 'spellHasteT']) if (a[k] > 0) a[k] -= dt;
  if (a.kind === 'player' && CLASSES[a.cls].chef) inTheWeeds(world, a, dt);
  if (a.layerCd > 0) a.layerCd -= dt;
  if (a.transcend > 0) transcendTick(world, a, dt);
  if (a.cannonCharge) cannonChargeTick(world, a, dt);   // the Spirit Cannon, held
  if (a.legionT != null && (a.legionT -= dt) <= 0 && !a.remove) { a.remove = true; world.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col: '#ffe08a' }); }   // King's Legion: its time is up
  if (a.exhausted > 0) a.exhausted -= dt;
  if (a.trail) { for (const g of a.trail) g.t += dt; a.trail = a.trail.filter(g => g.t < 160); }
  a.comboT -= dt; if (a.comboT <= 0) a.combo = 0; if (a.tallyT > 0) a.tallyT -= dt; if (a.zs) zsTick(world, a, dt);
  if (a.hitStreakT > 0) a.hitStreakT -= dt;
  if (a.spellHitT > 0) a.spellHitT -= dt;
  if (a.dashBuf > 0) a.dashBuf -= dt;
  if (input && input.dash) a.dashBuf = 200;
  if (a.blockFlash > 0) a.blockFlash -= dt;
  const P = a.passives || {};
  // statuses
  const s = a.status;
  for (const k of ['slow', 'freeze', 'shock', 'crack']) if (s[k]) { s[k] -= dt; if (s[k] <= 0) delete s[k]; }
  for (const k of ['burn', 'poison']) if (s[k]) {
    s[k].t -= dt; s[k].acc = (s[k].acc || 0) + s[k].dps * dt / 1000;
    // (2026-12-02: a duellist, invasions too, is held at 1 HP by poison and burn as by blows, and that ends the duel; before,
    // a poison tick could take them to 0 and kill them)
    if (s[k].acc >= 1) { const d0 = Math.floor(s[k].acc), cr = critRoll(s[k].cc), cx = cr ? critMul(true) : 1, d1 = d0 * cx, d = a.chance || a.sup ? oneSoft(a, d1) : d1; s[k].acc -= d0; if (s[k].ki && world.player && world.player !== a) kiAdd(world.player, CHI.tick, true); a.hp = Math.max(a.dojoGuard || a.duelLive ? 1 : 0, a.hp - d); if (typeof dmgTallyTick === 'function') dmgTallyTick(s[k], d); floatText(world, a.x, a.y - 30 - a.z, cr ? d + '!' : String(d), cr ? critCol(cx) : k === 'burn' ? '#ff9a3c' : '#8cff4e', 8); if (a.duelLive && a.hp <= 1 && typeof netDuelDown === 'function') netDuelDown(a); }
    if (s[k] && s[k].t <= 0) delete s[k];
  }
  // anything left at 0 HP (burn/poison ticks, regen rounding) falls over and dies instead of standing around
  if (!a.dead && (a.hp <= 0.5 || a.dying) && a.state !== 'air') {   // (poison or hunger can finish anyone off)
    a.hp = 0; a.dying = true; a.state = 'air'; a.z = Math.max(a.z, 0.1); a.vz = 120; a.bounced = true; a.juggled = JUGGLE_MAX; setAnim(a, 'knock');
  }
  if (a.sup && a.sup.length) supportTick(a, dt);
  if (!a.dead && !a.dying) {
    if (P.regen) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * P.regen / 100 * dt / 1000);
    if (a.smokeT > 0 || a.wellFed > 0) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * (a.smokeT > 0 ? 0.05 : 0.0075) * dt / 1000);   // (Well Fed was 1.5%/s)
    if (a.meal && a.meal.regen) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * a.meal.regen * dt / 1000);
    if (a.maxMp) a.mp = Math.min(a.maxMp, a.mp + (MP_REGEN + MANA_FONT_MP * (P.mana || 0) / 100) * (a.transcend > 0 ? layerBoost(a) : 1) * ((a.meal && a.meal.mpr) || 1) * dt / 1000);
    if (a.kind === 'player') guardTick(world, a, dt);   // guard stamina (guard.js)
    if (P.barrier) { a.barrierT -= dt; if (a.barrierT <= 0) { a.barrierT = 8000; a.shield = Math.max(a.shield, Math.round(a.maxHp * P.barrier / 100)); } }
    if (a.cds) { const cr = rankedOn(world) ? RANKED_RULES.cdRate : a.kind === 'player' && a.team === 0 && abHas(world, 'wind') ? 1.34 : 1; for (let i = 0; i < 3; i++) a.cds[i] = Math.max(0, a.cds[i] - dt * cr); }   // (ranked: twice as long)
    a.dashCd = Math.max(0, (a.dashCd || 0) - dt);
  }
  // knockback slide
  if (a.vx || a.vy) {
    moveBy(world, a, a.vx * dt / 1000, a.vy * dt / 1000);
    const f = Math.pow(0.0025, dt / 1000); a.vx *= f; a.vy *= f;
    if (Math.abs(a.vx) < 2 && Math.abs(a.vy) < 2) a.vx = a.vy = 0;
  }
  // airborne
  if (a.pet && a.z > 0) a.state = 'air';   // a partner's skill can start mid-air: it still has to come down, or it hangs there
  // the same for a hero: a Layer (or any cast) started while knocked up into the air switched the state away from 'air', so gravity
  // stopped and the hero was left drawn above their shadow for good (the user saw it on a phone, 2026-11-08). They settle down softly.
  if (a.kind === 'player' && a.state !== 'air' && a.z > 0) { a.z = Math.max(0, a.z - dt * 0.25); a.vz = 0; }
  if (a.state === 'air') {
    if (a.kind === 'player' && !a.dead && !a.dying && a.hp > 0 && tryDash(world, a, input)) { dashEscape(world, a); return; }   // air recovery
    const hang = (a.hang || 0) > 0; a.hang = Math.max(0, (a.hang || 0) - dt);
    const heavier = Math.min(1.6, 1 + (a.juggled || 0) * 0.05);   // each juggle hit makes the foe fall a bit faster
    a.vz -= GRAVITY * (hang ? 0.3 : 1) * heavier * dt / 1000; a.z += a.vz * dt / 1000;
    if (animDone(a)) setAnim(a, 'knock');
    if (a.z <= 0) {
      a.z = 0;
      if (!a.bounced && a.hp > 0 && !a.dying) { a.bounced = true; a.vz = 110; a.z = 0.1; world.shake = Math.max(world.shake, 3); }
      else { a.vz = 0; if (a.hp <= 0 || a.dying) { a.hp = 0; kill(world, a); } else { a.state = 'down'; a.downT = 600; setAnim(a, 'down', true); } }
    }
    return;
  }
  // fallen monsters fade out and are removed; a fallen hero stays (lying down) until revived
  if (a.dead) { if (a.kind !== 'player' && animDone(a)) { a.alpha -= dt / 400; if (a.alpha <= 0) a.remove = true; } return; }
  if (s.shock && a.state !== 'down') { a.stun = Math.max(a.stun, 1); }

  if (a.kit && (world.overworld || world.dojoRoom || a.wildKit)) bossKitTick(world, a, dt);
  if (a.boss && a.kind === 'monster') guardCrushTick(world, a, dt);   // its guard-crushing blow (guard.js)   // a boss's own kit (bosses.js) runs beside its AI, whatever it is doing
  switch (a.state) {
    case 'free': {
      if (s.shock) break;
      if (a.kind === 'player') playerFree(world, a, dt, input);
      else if (a.kind === 'monster') (a.mimic ? mimicAI : a.dojoMaster ? dojoAI : monsterAI)(world, a, dt);
      else npcWander(world, a, dt);
      break;
    }
    case 'attack': {
      const len = animLen(a);
      if (a.kind === 'player' && a.anim !== 'skill' && a.t < len * 0.6) moveBy(world, a, DV[a.dir][0] * LUNGE * dt / 1000, DV[a.dir][1] * LUNGE * dt / 1000);
      if (a.lockGo > 0 && a.anim !== 'skill') lonStep(world, a, dt, len, moveBy);   // (lockon.js: the step that brings the blow home)
      meleeHits(world, a);
      if (a.kind === 'player') {
        if (tryLayer(world, a, input)) break;
        if (tryDash(world, a, input)) break;   // dash-cancel out of an attack
        if (input.atk && a.t > len * 0.2) a.queued = true;
        if (trySpells(world, a, input, true)) break;
      }
      if (a.t >= len) {
        const foe = a.lastFoe;
        // the chain keeps looping while anything we hit is still airborne: juggles last as long as you keep pressing
        const airborne = (foe && !foe.dead && foe.state === 'air') || enemiesOf(world, a).some(o => o.state === 'air' && !o.dead && dist(o, a) < 60);
        let next = { atk1: 'atk2', atk2: 'atk3', atk3: airborne ? 'atk1' : null }[a.anim];
        if (a.style === 'fist') {   // jab, cross, jab, uppercut (then loops while the foe is airborne)
          a.chain = (a.chain || 0) + 1;
          next = FIST_CHAIN[a.chain] || (airborne ? (a.chain = 0, 'atk1') : null);
        }
        if (a.kind === 'player' && a.queued && next) {
          a.queued = false;
          if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0);
          startSwing(world, a, next);
        } else { a.queued = false; a.state = 'free'; setAnim(a, 'idle', true); }
      }
      break;
    }
    case 'cast':
      if (a.dash) {
        const d = a.dash;
        d.t -= dt;
        moveBy(world, a, DV[a.dir][0] * d.speed * dt / 1000, DV[a.dir][1] * d.speed * dt / 1000);
        for (const o of enemiesOf(world, a)) if (!d.hit.has(o.id) && Math.hypot(o.x - a.x, o.y - a.y) < 34) { d.hit.add(o.id); dealDamage(world, a, o, d.opts); }   // (a body stops you short of 22 px, so a dash reaches past it)
        if (d.t <= 0) { a.dash = null; a.invuln = 0; }
      }
      if (a.kind === 'player' && trySpells(world, a, input, false)) break;
      if (!a.dash && a.t >= (a.castLen || animLen(a))) { a.state = 'free'; setAnim(a, 'idle', true); }
      break;
    case 'block':
      a.blockT += dt;
      if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0);   // turn to face, no walking
      if (tryDash(world, a, input)) break;
      if (input.atk && guardBash(world, a)) break;   // attack while guarding: SHIELD BASH (guard.js)
      if (!(input.block || a.blockHeld)) { a.state = 'free'; setAnim(a, 'idle', true); guardRelease(world, a); }   // (a full bubble may burst: guard.js)
      break;
    case 'dashing': {
      const d = a.dashing;
      if (!d) { a.state = 'free'; setAnim(a, 'idle', true); break; }   // a dash with nothing behind it just ends
      d.t -= dt;
      const step = DASH.speed * dt / 1000;
      moveBy(world, a, d.dx * step, d.dy * step);
      a.trail.push({ x: a.x, y: a.y, t: 0 });
      if (d.t <= 0) { a.state = 'free'; a.dashing = null; setAnim(a, 'idle', true); }
      break;
    }
    case 'hurt':
      if (a.kind === 'player' && tryDash(world, a, input)) { dashEscape(world, a); break; }   // dash out of hitstun
      a.stun -= dt;
      if (a.stun <= 0 && !s.shock) { a.state = 'free'; setAnim(a, 'idle', true); }
      break;
    case 'down':
      if (a.kind === 'player' && tryDash(world, a, input)) { dashEscape(world, a); break; }   // roll out of a knockdown
      a.downT -= dt;
      if (a.downT <= 0) { a.state = 'free'; a.invuln = 700; setAnim(a, 'idle', true); }
      break;
  }
}

function moveBy(world, a, dx, dy) {
  { const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 12); if (n > 1) { for (let i = 0; i < Math.min(n, 20); i++) moveBy(world, a, dx / n, dy / n); return; } }   // (a very fast hero goes in short steps, so no wall is jumped)
  if (a.kind === 'player' && world.objects && a.state !== 'air' && typeof tryPush === 'function') {
    if (dx) dx = tryPush(world, a, dx, 0);
    if (dy) dy = tryPush(world, a, 0, dy);
  }
  // a hero already inside a solid spot (thrown into furniture while airborne) may always step out
  const stuck = a.kind === 'player' && world.blocked(a.x, a.y, a);
  if (stuck || !world.blocked(a.x + dx, a.y, a)) a.x += dx;
  if (stuck || !world.blocked(a.x, a.y + dy, a)) a.y += dy;
  a.x = clamp(a.x, world.bounds.x0 + 8, world.bounds.x1 - 8);
  a.y = clamp(a.y, world.bounds.y0 + 16, world.bounds.y1 - 4);
}

// B13 (2026-11-27): DAMAGE BONUS TABLES. A pure damage bonus (one that only scales the blow's opts.base from who hits whom,
// with no other effect) is a table entry instead of its own dealDamage wrapper. dmgBonusStage(id) puts ONE wrapper into the
// dealDamage chain where it is called, and that wrapper runs the table's entries in a loop. dmgBonusAdd(id, fn) adds an entry
// that runs before the ones added earlier, as a wrapper loaded later would. An entry takes (world, att, def, opts) and gives
// back the opts to use: the same object, or a copy with the bonus in it. Wrappers with side effects stay wrappers.
const DMGBONUS = {};
function dmgBonusStage(id) {
  const L = DMGBONUS[id] = DMGBONUS[id] || [], dd = dealDamage;
  dealDamage = (world, att, def, opts) => { for (let i = 0; i < L.length; i++) opts = L[i](world, att, def, opts); return dd(world, att, def, opts); };
  return L;
}
function dmgBonusAdd(id, fn) { (DMGBONUS[id] = DMGBONUS[id] || []).unshift(fn); }

function speedOf(a) {
  const P = a.passives || {};
  let s = a.spd * (1 + swiftOf(P) / 100);
  if (a.transcend > 0) s *= layerBoost(a);
  if (a.meal && a.meal.speed) s *= a.meal.speed;
  if (a.devSpeed) s *= a.devSpeed;   // OmegaKingX's developer speed
  if (a.driving) s *= VEH.speed * RUN.mul;   // at the wheel (vehicles.js)
  if (a.weedsT > 0) s *= WEEDS.haste;
  if (a.kind === 'player' && a.team === 0 && abHere('feet')) s *= 1.2;   // the tower's Light Feet
  if (a.skRun > 0) s *= 1 + a.skRun * (a.skRunK || 0);   // the Goldspark Boots
  if (a.spellHasteT > 0) s *= 1.25;   // a Haste skill
  if (a.status.slow) s *= 0.6;
  if (a.status.freeze) s *= 0.4;
  return s;
}

// Dash: a quick burst in the held direction (or facing). 2 s cooldown (1 s until 2026-11-20, the user: "give dash a 2 sec cool down"), invincible while dashing.
const DASH = { speed: 420, dur: 170, iframes: 260, cd: 2000, escapeArena: 8000 };
// in the arena (Versus and Ranked), dashing out of being hit (hitstun, a juggle, a knockdown) costs the dash for 8 s
const inArenaWorld = w => !!(window.GAME && GAME.scene === 'arena' && GAME.world === w);
function dashEscape(world, a) { if (inArenaWorld(world)) a.dashCd = a.dashCdMax = DASH.escapeArena; breakFree(world, a); }
// Blocking: hold to guard against hits from the front. Melee is cut to 20%, spells to 50%, no stagger.
// (2026-12-10, the user: "reduce pause screen/screen shake by 80%": 0.4 -> 0.08, every freeze a fifth as long as before; SHAKE_K
// is the same cut for the screen shake, world.js drawWorld)
const HIT_STOP = 0.08, SHAKE_K = 0.2;   // every impact freeze lasts this share of its listed time (main.js stepWorld)
const GUARD = { perfect: 180, melee: 0.2, spell: 0, stagger: 700, reflectStun: 1400 };   // (spells are deflected: no damage through a guard)
// dashing out of hitstun / a juggle / a knockdown: back on your feet with a burst of light
function breakFree(world, a) {
  a.z = 0; a.vz = 0; a.juggled = 0; a.stun = 0; a.downT = 0; a.hitStreak = 0;
  world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: '#9fe8ff' });
  floatText(world, a.x, a.y - 44, 'BREAK!', '#9fe8ff', 9);
}
function tryDash(world, a, input) {
  if (!(input.dash || a.dashBuf > 0) || a.dashCd > 0) return false;   // a buffered press counts (hit-stop swallows frames)
  a.dashBuf = 0;
  let dx = input.mx, dy = input.my;
  if (!dx && !dy) [dx, dy] = DV[a.dir];
  const n = Math.hypot(dx, dy); dx /= n; dy /= n;
  if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0);
  a.state = 'dashing'; a.dashing = { t: DASH.dur, dx, dy };
  a.moveT = RUN.after + 1;   // come out of the dash already running
  a.dashCd = a.dashCdMax = DASH.cd;
  a.invuln = Math.max(a.invuln, DASH.iframes);
  a.dodged = false; a.pdodge = false; a.queued = false; a.hitStreak = 0;
  a.trail = [];
  setAnim(a, 'walk', true);
  world.rings.push({ x: a.x, y: a.y, r: 14, t: 120, col: '#9fe8ff' });
  if (typeof SFX !== 'undefined') SFX.dash();
  return true;
}

function playerFree(world, a, dt, input) {
  if (tryLayer(world, a, input)) return;
  if (tryDash(world, a, input)) return;
  if ((input.block || a.blockHeld) && !a.gBroken) { a.state = 'block'; a.blockT = 0; a.vx = a.vy = 0; setAnim(a, 'idle', true); return; }
  if (trySpells(world, a, input, false)) return;
  if (input.atk) { a.state = 'attack'; a.chain = 0; startSwing(world, a, 'atk1'); return; }
  if (input.mx || input.my) {
    a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0);
    a.moveT = (a.moveT || 0) + dt;
    a.running = a.moveT > RUN.after;
    const n = Math.hypot(input.mx, input.my), sp = speedOf(a) * (a.running && !a.driving ? RUN.mul : 1) * dt / 1000;   // (a car has its one top speed, no second kick after 0.7 s: speedOf)
    moveBy(world, a, input.mx / n * sp, input.my / n * sp);
    setAnim(a, 'walk', true);
    if (a.running) {
      a.dustT = (a.dustT || 0) - dt;
      if (a.dustT <= 0) {
        a.dustT = 110;
        world.particles.push({ x: a.x + rand(-4, 4), y: a.y - 1, vx: -DV[a.dir][0] * 25 + rand(-8, 8), vy: rand(-12, -4), t: 0, life: 320, col: '#d8c8a8', size: 2.4, puff: true });
      }
    }
  } else { a.moveT = 0; a.running = false; setAnim(a, 'idle', true); }
}
// Keep moving for a moment and you break into a run; a dash goes straight into one.
const RUN = { after: 700, mul: 1.2 };   // a light jog after 0.7 s of walking

// Each swing turns to face a foe standing close by (so swings land instead of cutting air) and whooshes.
const AIM_RANGE = 46;
function startSwing(world, a, name) {
  let best = null, bd = AIM_RANGE;
  const lock = typeof lonPick === 'function' ? lonPick(world, a) : undefined;   // (your side's heroes: AUTO LOCK-ON, lockon.js)
  if (lock !== undefined) { best = lock; lonTake(a, lock); }
  else for (const o of enemiesOf(world, a)) {
    if (o.state === 'down' || o.invuln > 0) continue;
    const d = Math.hypot(o.x - a.x, (o.y - a.y) * 1.4);
    if (d < bd) { bd = d; best = o; }
  }
  if (best) a.dir = dirTo(best.x - a.x, best.y - a.y);
  setAnim(a, name);
  if (a.style !== 'mage' && a.style !== 'archer') fightSfx(world, a, 'swing', name === 'atk3');
  kiCannonShot(world, a);   // Ki form (chi.js)
}
function meleeHits(world, a) {
  const len = animLen(a), prog = a.t / len;
  if (prog < 0.25 || prog > 0.72) return;
  let opts, reach;
  if (a.kind === 'player') {
    const M = MELEE[a.anim]; if (!M) return;
    if (a.transcend > 0 && !a.hitIds.has('beams') && typeof fireLayerBeams === 'function') { a.hitIds.add('beams'); fireLayerBeams(world, a); }   // the layer's three beams of light strike with every basic attack (layerswords.js)
    if (a.style === 'mage') { mageShot(world, a, M); return; }
    if (a.style === 'archer') { arrowShot(world, a, M); return; }
    opts = { base: a.atk * M.mul * (a.style === 'summoner' ? 0.7 : 1), melee: true, launch: M.launch, pop: M.pop, push: M.push };
    reach = a.style === 'summoner' ? 24 : 28;
    if (a.style === 'fist') {   // short reach, quick light hits; the uppercut launches higher
      reach = 21; opts.base *= a.anim === 'atk3' ? 1.15 : 0.72; opts.fist = true;
      if (a.anim === 'atk3') { opts.launch = 275; opts.pop = 190; }
    }
    if (a.style === 'summoner' && a.anim === 'atk3' && !a.hitIds.has('rally')) {
      a.hitIds.add('rally');
      rallyFamiliars(world, a);
    }
  } else {
    opts = { base: a.atk, melee: true, pop: 120, push: 50 };
    reach = 18 + (a.h || 26) * 0.35 * a.scale;
  }
  if (a.transcend > 0 && lsk(a, 'ascend')) reach *= 1.35;   // ascended: blows reach further
  const box = meleeBox(a, reach);
  if (world.objects && typeof hitProps === 'function') hitProps(world, box, a);
  for (const o of enemiesOf(world, a)) {
    if (a.hitIds.has(o.id)) continue;
    if (typeof platApart === 'function' && platApart(a, o)) continue;   // (one up on a plateau, the other below its cliff: a blade can't reach; plateaus.js)
    const hb = hurtbox(o);
    const ground = { x: hb.x, y: o.y - 26, w: hb.w, h: 30 };  // juggled foes are hit at their ground position
    if (overlap(box, o.state === 'air' ? ground : hb)) {
      a.hitIds.add(o.id);
      if (dealDamage(world, a, o, opts)) a.lastFoe = o;
    }
  }
}

// ---------------------------------------------------------------- monsters
// Bosses telegraph their spells: a BOSS_WINDUP ms wind-up (world.js draws a closing ring and a "PARRY!" cue at the
// end) so a well-timed block parries the spell back; everyone else casts at once. Knocking a boss out of its
// wind-up (stagger) cancels the spell.
const BOSS_WINDUP = 850;
function monsterCast(world, m, sp) {
  if (!m.boss) { castSpell(world, m, sp, 0); return; }
  m.windup = { t: BOSS_WINDUP, sp };
  floatText(world, m.x, m.y - (m.h || 26) * (m.scale || 1) - 10, '!', '#ffffff', 16);
}
// HOW FAR A MONSTER COMES AFTER YOU (2026-12-24, the user: "enemies in general seem to not really chase players"): it was 150 and it
// gave up at once. see: it notices you; keep: once it has seen you it follows this far, for ms after it last did; hunt: the ones sent
// at you (the tower, a survive rift, raid helpers, mercenaries). call: a hit monster brings its neighbours along.
const CHASE = { see: 230, keep: 360, ms: 5000, hunt: 700, call: 110 };
// one that is hit comes for you, and so do those of its kind close by
function chaseCall(world, m) {
  m.chaseT = CHASE.ms; const now = performance.now(); if (now - (m.calledAt || 0) < 900) return; m.calledAt = now;
  for (const o of world.actors) if (o !== m && o.kind === 'monster' && !o.ally && !o.dead && o.sp === m.sp && Math.hypot(o.x - m.x, o.y - m.y) < CHASE.call) { o.chaseT = Math.max(o.chaseT || 0, CHASE.ms); o.provoked = true; }   // (provoked: no longer calm, calmfoes.js)
}
function monsterAI(world, m, dt) {
  if (m.dummy) { m.vx = m.vy = 0; return; }   // the training dummy just stands there (training.js)
  if (m.riding) { m.vx = m.vy = 0; return; }   // riding in the car (vehicles.js)
  if (m.ally && world.home) { setAnim(m, 'idle', true); return; }   // at home, everyone rests (homelife.js)
  const ai = m.ai;
  // familiars never pick fights inside the (peaceful) town
  if (m.tauntT > 0) m.tauntT -= dt;
  const foe = m.tauntT > 0 && m.tauntBy && !m.tauntBy.dead ? m.tauntBy : world.peaceful || (m.ally && world.isTown && world.isTown(m.x)) ? null : (!m.ally && animalPrey(world, m)) || nearestEnemy(world, m, m.ally ? 130 : m.hunter || m.evil || m.aggro ? CHASE.hunt : m.chaseT > 0 ? CHASE.keep : CHASE.see);   // (mercenaries and the Dark Court's pair hunt you from afar)
  if (!m.ally) { if (foe) m.chaseT = CHASE.ms; else if (m.chaseT > 0) m.chaseT -= dt; }   // (it keeps after you a while, further than it first saw you)
  m.chasing = !!foe && !m.ally;   // (wild animals run from a monster on the hunt: animals.js)
  if (m.ally && (!foe || dist(m, m.owner) > 200)) {
    // familiars stay close to their summoner
    const o = m.owner, d = dist(m, o);
    if (d > 260) { m.x = o.x + rand(-20, 20); m.y = o.y + rand(-6, 10); }
    const at = followSpot(o, m), dx = at.x - m.x, dy = at.y - m.y, n = Math.hypot(dx, dy) || 1;   // each trails behind you along the way you walked, in its own place in the line (followSpot)
    if (n > 14) m.pacing = true; else if (n < 5) m.pacing = false;
    if (m.pacing) {
      const sp = Math.min(n, speedOf(m) * 1.3 * dt / 1000);
      m.dir = dirTo(dx, dy); moveBy(world, m, dx / n * sp, dy / n * sp); setAnim(m, 'walk', true);
    } else { setAnim(m, 'idle', true); if (d > 10) m.dir = o.dir; }
    return;
  }
  ai.t -= dt; ai.cast -= dt; if (ai.combo > 0) ai.combo -= dt; if (m.parryEaseT > 0) m.parryEaseT -= dt;
  if (m.windup) {   // a boss winding up a spell: it stands, faces its foe, glows brighter — and casts when the count runs out
    m.windup.t -= dt; m.vx = m.vy = 0; m.state = 'free'; setAnim(m, 'idle', true);
    if (foe) m.dir = dirTo(foe.x - m.x, foe.y - m.y);
    if (m.windup.t <= 0) { const sp = m.windup.sp; m.windup = null; m.parryEaseT = 1500; castSpell(world, m, sp, 0); }   // (its spell can be parried a little more easily: you blocked on the cue, it lands a moment later)
    return;
  }
  if (foe) {
    const d = dist(m, foe), reach = 16 + (m.h || 26) * 0.35 * m.scale;
    if (m.pet && foe !== m.petFoe) { m.petFoe = foe; if (Math.random() < m.pet.opener) ai.cast = 0; }   // the dog: OPENER
    // smart monsters (black holes) combo: when their foe is staggered, airborne or down, a spell follows at once
    if (m.smart && m.spell && (ai.combo || 0) <= 0 && d < 150 && (foe.state === 'hurt' || foe.state === 'air' || foe.state === 'down')) {
      ai.combo = rand(2600, 4200); ai.cast = Math.max(ai.cast, 1200);
      m.dir = dirTo(foe.x - m.x, foe.y - m.y);
      floatText(world, m.x, m.y - (m.h || 26) * (m.scale || 1) - 8, 'COMBO!', '#ff9a5a', 9);
      monsterCast(world, m, m.spell);
      return;
    }
    if (m.spell && ai.cast <= 0 && d < 140 && d > 20) {
      ai.cast = rand(5500, 8500) * (m.pet ? m.pet.focus : 1);   // the dog: FOCUS
      if (m.spells && m.spells.length > 1) m.spell = pick(m.spells);   // (a Hero Partner with several cards)
      m.dir = dirTo(foe.x - m.x, foe.y - m.y);
      monsterCast(world, m, m.spell);
      if (m.pet && m.pet.twin && Math.random() < m.pet.twin) { const sp2 = m.spell; world.timers.push({ t: 350, fn: () => { if (!m.dead && !m.dying && world.actors.includes(m) && sp2 && (sp2.sup || nearestEnemy(world, m, 170))) castSpell(world, m, sp2, 0); } }); }   // (Twin Spell, pet.js)
      if (m.fuse) petFuseCast(world, m);   // (a pet with a fused card: the other spells follow, pet.js)
      return;
    }
    if (d < reach + 6 && Math.abs(foe.y - m.y) < 18 + m.h * 0.2) {
      if (ai.t <= 0) { m.dir = dirTo(foe.x - m.x, foe.y - m.y); m.state = 'attack'; setAnim(m, 'attack'); ai.t = rand(700, 1400) / (1 + m.tier * 0.06) / ((m.pet && m.pet.swift) || 1) / ((m.pet && m.pet.quick) || 1); }
      else setAnim(m, 'idle', true);
      return;
    }
    // approach, lining up on the axis the monster faces
    let dx = foe.x - m.x, dy = foe.y - m.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dy) < 6) dy = 0;
    const n = Math.hypot(dx, dy) || 1, sp = speedOf(m) * dt / 1000;
    m.dir = dirTo(dx, dy);
    moveBy(world, m, dx / n * sp, dy / n * sp);
    setAnim(m, 'walk', true);
    return;
  }
  // wander
  if (ai.t <= 0) { ai.t = rand(1500, 3500); ai.tx = m.home.x + rand(-60, 60); ai.ty = m.home.y + rand(-40, 40); ai.walk = Math.random() < 0.6; }
  if (ai.walk) {
    const dx = ai.tx - m.x, dy = ai.ty - m.y, d = Math.hypot(dx, dy);
    if (d > 4) { const sp = speedOf(m) * 0.5 * dt / 1000; m.dir = dirTo(dx, dy); moveBy(world, m, dx / d * sp, dy / d * sp); setAnim(m, 'walk', true); return; }
  }
  setAnim(m, 'idle', true);
}

function npcWander(world, n, dt) {
  const ai = n.ai; if (n.say && (n.say.t -= dt) <= 0) n.say = null;
  const bed = ai && folkNight(world, n);   // after dark (folkday.js)
  if (bed === true) return;
  if (bed) {
    const { B, dx, dy, d, x0, y0 } = bed, sp = 28 * dt / 1000; B.t -= dt; n.dir = dirTo(dx, dy); if (d > 3) moveBy(world, n, dx / d * sp, dy / d * sp); setAnim(n, 'walk', true);
    if (d <= 6 || B.t <= 0 || Math.hypot(n.x - x0, n.y - y0) < sp * 0.3 && (ai.stuck = (ai.stuck || 0) + dt) > 500) { n.away = true; n.say = null; }
    return;
  }
  if (!ai || ai.still) { setAnim(n, 'idle', true); return; }
  ai.t -= dt;
  if (ai.t <= 0) { if (ai.roam) folkPlan(world, n); else { ai.t = rand(1500, 4000); ai.tx = n.home.x + rand(-50, 50); ai.ty = n.home.y + rand(-30, 30); ai.walk = Math.random() < 0.55; } }   // (townsfolk out for the day have places to be: folkday.js)
  const dx = ai.tx - n.x, dy = ai.ty - n.y, d = Math.hypot(dx, dy);
  if (ai.walk && d > 3) {
    const sp = 28 * dt / 1000, x0 = n.x, y0 = n.y; n.dir = dirTo(dx, dy); moveBy(world, n, dx / d * sp, dy / d * sp); setAnim(n, 'walk', true);
    if (ai.roam && Math.hypot(n.x - x0, n.y - y0) < sp * 0.3 && (ai.stuck = (ai.stuck || 0) + dt) > 500) { ai.walk = false; ai.t = Math.min(ai.t, rand(800, 2000)); }   // (a wall in the way: give up rather than walk on the spot)
  }
  else { setAnim(n, 'idle', true); if (ai.line) { folkSay(world, n, ai.line); ai.line = null; } }
}

function kill(world, a) {
  a.dead = true; a.state = 'dead';
  if (a.kind === 'monster' && !a.pet && !a.ally && a.plateBox && a.plateA > 0) (world.platePops = world.platePops || []).push({ ...a.plateBox, cx: a.x, a: a.plateA, t0: performance.now() });   // its health capsule pops instead of vanishing (world.js drawPlatePops)
  if (a.animalBody) { a.remove = true; animalLost(world, a.animalBody); return; }
  if (a.netOf) { netPetDown(world, a); return; }   // a co-op friend's companion only rests (netpets.js)
  if (a.heroPartner) { partnerFall(world, a); return; }   // gone for good (heropartner.js)
  if (a.kind === 'monster' && a.pet) {   // the dog falls and stays down until it is revived with food (PET_REVIVE_FOOD)
    setAnim(a, 'die'); a.remove = true;
    const P = window.GAME && petOf(GAME.profile, a.petKind), word = petWord(a.petKind); if (P) P.dead = true;
    floatText(world, a.x, a.y - 30, `Your ${word} fell!`, '#ff9a8a', 8);
    if (window.GAME) { GAME.toast(`Your ${word} has fallen — revive it with ${PET_REVIVE_FOOD} food in the PARTNER menu (N)`, '#ff9a8a'); GAME.save(); }
    return;
  }
  if (a.kind === 'monster' && a.ally) {
    setAnim(a, 'die');
    if (a.legionT != null) return;   // King's Legion: fallen, gone
    world.respawns.push({ owner: a.owner, sp: a.sp, tier: a.tier, t: 8000, slot: a.slot > 0 ? 1 : 0 });
    return;
  }
  if (a.kind === 'monster') {
    setAnim(a, 'die'); hitLand(world, a);
    if (a.passives.burst) {
      world.fx.push(fxAt(FX.EXPLODE + 2, a.x, a.y - 10, 1));
      for (const o of enemiesOf(world, a)) if (dist(a, o) < 46) dealDamage(world, a, o, { base: a.maxHp * a.passives.burst / 100 * 0.5, launch: 200, el: 'fire', spell: true });
    }
    world.onKill && world.onKill(a);
  } else {
    setAnim(a, 'down', true);
    if (!a.coop2) world.onPlayerDown && world.onPlayerDown(a);   // (Player 2 falling is not your defeat: coop.js stands them back up)
  }
}

// ---------------------------------------------------------------- spells
function fxAt(animIdx, x, y, scale = 1, opt = {}) {
  const seq = D.fx.skill.anims[animIdx] || D.fx.skill.anims[0];
  return { bank: D.fx.skill, seq, x, y, t: -(opt.delay || 0), scale, filter: opt.filter, dur: seqDur(seq) };
}
// an animation from assets/spell_fx.png (Arcana cards, Layer attacks); lift raises it off the ground point
const SPELL_FX_IMG = D.spellFx = 'assets/spell_fx.png', SPELL_FX_MS = 55;
D.spellcraft = 'assets/spellcraft.png'; D.kiblast = 'assets/kiblast.png';   // the Elemental Spellcraft effects (tools/build_spellcraft.py)
const fxMs = M => M.ms || SPELL_FX_MS;
function vfxAt(key, x, y, scale = 1, opt = {}) {
  const M = (window.SPELL_FX || {})[key]; if (!M) return null;
  // the Spellcraft effects are pinned at their ground point already, so they only take a little of the lift
  return { vfx: key, x, y: y - (opt.lift || 0) * (M.atlas ? 0.3 : 1), t: -(opt.delay || 0), scale, dur: M.n * fxMs(M), flip: opt.flip };
}
const DIRFX = new Set([FX.EXPLODE, FX.VORTEX, FX.FLAME, FX.WIND, FX.BEAM]);
const fxDir = (base, dir) => DIRFX.has(base) ? base + [0, 1, 2, 3][dir] : base;

function trySpells(world, a, input, fromCombo) {
  if (a.transcend > 0) return layerSelect(world, a, input);
  for (let i = 0; i < 3; i++) {
    if (!input.spell[i]) continue;
    const sp = a.spells[i];
    if (!sp) { floatText(world, a.x, a.y - 44, 'No spell in slot ' + (i + 1), '#aaa', 8); continue; }
    if (a.cds[i] > 0) { if (!fromCombo) (a.cdPoke = a.cdPoke || [])[i] = performance.now(); continue; }   // (still cooling down: its card on the action bar gives a little shake, hud.js)
    if (a.mp < sp.mp) { floatText(world, a.x, a.y - 44, 'Not enough MP', '#7fb6ff', 8); a.mpShort = { at: performance.now(), need: sp.mp }; continue; }   // (the HUD's MP bar blinks and marks what the spell needs: hud.js)
    if (fromCombo && !a.hitLanded) continue;  // combo-cancel needs a landed hit
    a.mp -= sp.mp; a.cds[i] = sp.cd * (1 - (a.cdr || 0) / 100);   // (FOCUS: shorter cooldowns, defs.js)
    if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0);
    const link = fromCombo || (a.combo > 0 && a.comboT > 0) ? Math.min(10, a.combo) : 0;
    a.castSlot = i; castSpell(world, a, sp, link); a.castSlot = null;   // (the Spirit Cannon charges while that key is held)
    return true;
  }
  return false;
}

function spellMult(a, sp, link = 0, boost = 1) {
  let mult = boost * (1 + link * 0.2) * (a.kind === 'player' ? 1 + a.atk / 40 : 0.6 + a.atk / 30);
  if (a.style === 'mage') mult *= 1.3;
  if (a.spellAmp) mult *= 1 + a.spellAmp / 100;
  if (a.style === 'summoner' && sp.arch === 'summon') mult *= 1.5;
  return mult;
}
function castSpell(world, a, sp, link, boost = 1) {
  if (a.kind === 'player' && typeof SFX !== 'undefined') SFX.cast(boost > 1);
  const mult = spellMult(a, sp, link, boost);
  if (link > 0) floatText(world, a.x, a.y - 52, `COMBO LINK ×${(1 + link * 0.2).toFixed(1)}`, '#ffd23f', 9);
  const base = sp.power * mult;
  const el = sp.el, status = sp.status;
  const tw = sp.tw;
  const opts = (extra = {}) => Object.assign({ base, el, status, spell: true, pop: 170, push: tw === 'stagger' ? 110 : 40, tw, critBonus: tw === 'keen' ? 40 : 0 }, extra);
  const target = nearestEnemy(world, a, 170);
  const ahead = (d) => ({ x: a.x + DV[a.dir][0] * d, y: a.y + DV[a.dir][1] * d });
  if (target && sp.arch !== 'dash' && sp.arch !== 'beam' && sp.arch !== 'quake') a.dir = dirTo(target.x - a.x, target.y - a.y);
  // beams, quakes and dashes go the way you face (so you can aim them), but after walking away from a foe they fired into empty
  // ground, all effect and no hit (2026-11-20, the user: "some cards just shoot a skill but doesnt hit anything"): when the nearest
  // foe is not in front of you, you turn to it first
  else if (target && a.kind === 'player') {
    const fx = DV[a.dir][0], fy = DV[a.dir][1], dx = target.x - a.x, dy = target.y - a.y, along = dx * fx + dy * fy, side = Math.abs(dx * fy - dy * fx);
    if (along <= 0 || side > Math.max(26, along * 0.6)) a.dir = dirTo(dx, dy);
  }
  a.state = 'cast'; a.hitLanded = false;
  if (a.kind === 'player') { setAnim(a, 'cast'); a.castLen = castFit(a, 'cast', CAST_FIT.min, CAST_FIT.max); fitAnim(a, 'cast', a.castLen); }   // (the whole cast, release pose included)
  else { setAnim(a, 'attack'); a.castLen = 260; }
  if (boost === 1) world.spellName = { str: sp.name, col: ELEMENTS[el].col, t: 1200, team: a.team };
  if (a.kind === 'player' && !a.pet) {   // a hero's cast: a small sigil at the feet in their Layer's colours (the spell itself keeps its element)
    const HL = heroLayer(a); world.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col: HL.bloom }, { x: a.x, y: a.y, r: 9, t: -70, col: HL.inner });
    for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 10, y: a.y + Math.sin(an) * 4, vx: 0, vy: rand(-50, -25), t: 0, life: 420, col: i % 2 ? HL.mote : HL.bloom, size: 2 }); }
  }
  const f0 = elementFilter(el), filter = (f0 === 'none' ? '' : f0 + ' ') + `hue-rotate(${sp.hue || 0}deg)`;   // each skill its own shade
  const tp = target ? { x: target.x, y: target.y } : ahead(60);
  // Arcana cards play their own animation (lifted off the ground) instead of the old skill effect
  const FXA = (idx, x, y, sc, o = {}) => { sc *= sp.fxs || 1; if (sp.accent) { const f = vfxAt(sp.accent, x, y, sc * 0.8, { lift: 10, delay: o.delay }); if (f) world.fx.push(f); } return (sp.vfx && vfxAt(sp.vfx, x, y, sc * 0.9, Object.assign({ lift: 14 }, o))) || fxAt(idx, x, y, sc, o); };
  if (sp.sx && sp.sx.startsWith('raid_') && typeof raidSkill === 'function' && raidSkill(world, a, sp, base, opts, tp)) return;   // a raid card's signature skill (raids.js)
  if (sp.sx && chefSkill(world, a, sp, base, opts, tp)) { if (sp.accent) world.fx.push(vfxAt(sp.accent, a.x, a.y, 0.9, { lift: 14 })); return; }   // (a skill with its own code still shows its card's own look)
  if (sp.castFx) { const f = vfxAt(sp.castFx, a.x, a.y + 2, 0.8); if (f) world.fx.push(f); }   // a Spellcraft card's flourish at the caster's feet

  if (sp.form != null) { castForm(world, a, sp, tp, base, opts, filter, FXA, ahead); castTwist(world, a, sp, tp, base, opts, filter, FXA); return; }   // each card's own way of firing (skillforms.js)
  switch (sp.arch) {
    case 'bolt':
      for (let k = 0; k < sp.count; k++) {
        const spread = (k - (sp.count - 1) / 2) * 0.22;
        const ang = Math.atan2(tp.y - a.y, tp.x - a.x) + spread;
        world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(ang) * 10, y: a.y, z: 14, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230,
          life: 900, r: 13, opts: opts({ base: base / Math.sqrt(sp.count), launch: 0, pop: 150 }), hit: new Set(), sp: sp.sp, el, t: 0, pierce: true, dish: sp.sx === 'order', vfx: sp.vfx, burst: sp.burst || sp.vfx || sp.accent, vfxScale: sp.burst ? 0.75 : undefined });
      }
      break;
    case 'nova':
      world.fx.push(sp.vfx ? (vfxAt(sp.vfx, a.x, a.y, Math.min(110, sp.radius * 1.7) / 64, { lift: 8 }) || fxAt(fxDir(sp.fx, 2), a.x, a.y - 6, 1.1, { filter })) : FXA(fxDir(sp.fx, 2), a.x, a.y - 6, 1.1, { filter }));   // an Arcana nova fills its whole area
      ring(world, a.x, a.y, sp.radius + 10, el);
      strike(world, a, a.x, a.y, sp.radius + 12, 120, opts({ launch: 190 }));
      break;
    case 'pillar':
      world.fx.push(FXA(sp.fx, tp.x, tp.y, 1.1, { filter }));
      strike(world, a, tp.x, tp.y, sp.radius, 260, opts({ launch: 260 }));
      break;
    case 'summon': {
      const sx = tp.x - DV[a.dir][0] * 26, sy = tp.y - DV[a.dir][1] * 26;
      world.summons.push({ sp: sp.sp, x: sx, y: sy, dir: a.dir, t: 0, dur: 1100, pal: Math.min(3, Math.floor(sp.tier / 2.5)), team: a.team });
      world.fx.push(FXA(fxDir(sp.fx, a.dir), tp.x, tp.y, 1, { delay: 330, filter }));
      strike(world, a, tp.x, tp.y, sp.radius + 6, 420, opts({ launch: 270 }));
      break;
    }
    case 'rain':
      for (let k = 0; k < sp.count; k++) {
        const px = tp.x + rand(-34, 34), py = tp.y + rand(-22, 22), dl = 120 + k * 170;
        world.fx.push(FXA(fxDir(sp.fx, 2), px, py, 0.9, { delay: dl, filter }));
        strike(world, a, px, py, 26, dl + 200, opts({ launch: k === 0 ? 220 : 0, pop: 160 }));
      }
      break;
    case 'dash':
      a.dash = { t: 260, speed: 360, hit: new Set(), opts: opts({ launch: 230 }) };
      a.invuln = 300; a.castLen = 320; dashSwing(a);
      world.fx.push(FXA(fxDir(sp.fx, a.dir), a.x + DV[a.dir][0] * 40, a.y, 1, { filter }));
      break;
    case 'beam': {
      if (sp.vfx) for (let k = 1; k <= 4; k++) { const q = ahead(k * 38); const f = vfxAt(sp.vfx, q.x, q.y, 0.9, { lift: 12, delay: k * 60, flip: a.dir === 3 }); if (f) world.fx.push(f); }   // Arcana: the effect runs down the line
      else world.fx.push(FXA(fxDir(sp.fx, a.dir), a.x, a.y, 1, { filter }));
      const L = 170;
      const rect = a.dir === 1 ? { x: a.x, y: a.y - 34, w: L, h: 40 } : a.dir === 3 ? { x: a.x - L, y: a.y - 34, w: L, h: 40 }
        : a.dir === 0 ? { x: a.x - 18, y: a.y - L, w: 36, h: L } : { x: a.x - 18, y: a.y - 10, w: 36, h: L };
      world.strikes.push({ owner: a, team: a.team, rect, delay: 300, opts: opts({ launch: 200 }), hit: new Set() });
      break;
    }
    case 'quake':
      for (let k = 1; k <= 4; k++) {
        const p = ahead(k * 26);
        world.fx.push(FXA(fxDir(sp.fx, 2), p.x, p.y, 0.8, { delay: k * 90, filter }));
        strike(world, a, p.x, p.y, 20, k * 90 + 180, opts({ launch: 250 }));
      }
      break;
  }
  castTwist(world, a, sp, tp, base, opts, filter, FXA);
}
// the cast-time half of a skill's twist (the on-hit half is in twistOnHit)
function castTwist(world, a, sp, tp, base, opts, filter, FXA) {
  const at = sp.arch === 'nova' || sp.arch === 'dash' ? { x: a.x, y: a.y } : tp;
  switch (sp.tw) {
    case 'echo':
      world.fx.push(FXA(fxDir(sp.fx, 2), at.x, at.y, 0.8, { delay: 520, filter }));
      strike(world, a, at.x, at.y, (sp.radius || 30) + 6, 620, opts({ base: base * 0.4, tw: null, launch: 160 })); break;
    case 'scatter':
      for (let k = 0; k < 3; k++) { const ang = k / 3 * Math.PI * 2 + Math.random(), x = at.x + Math.cos(ang) * 40, y = at.y + Math.sin(ang) * 26;
        world.fx.push(FXA(fxDir(sp.fx, 2), x, y, 0.6, { delay: 360 + k * 80, filter })); strike(world, a, x, y, 22, 440 + k * 80, opts({ base: base * 0.3, tw: null, launch: 0 })); } break;
    case 'blaze':
      for (let k = 0; k < 3; k++) { world.rings.push({ x: at.x, y: at.y, r: 30, t: -(500 + k * 400), col: ELEMENTS[sp.el].col }); strike(world, a, at.x, at.y, 32, 500 + k * 400, opts({ base: base * 0.15, tw: null, launch: 0, pop: 0 })); } break;
    case 'vortex':
      for (const o of enemiesOf(world, a)) { const dx = at.x - o.x, dy = at.y - o.y, d = Math.hypot(dx, dy); if (d < 90 && d > 4 && !o.boss) { o.vx = dx / d * 260; o.vy = dy / d * 260; } }
      world.rings.push({ x: at.x, y: at.y, r: 60, t: 0, col: '#b06bff' }); break;
    case 'ward': a.shield = Math.max(a.shield || 0, Math.round(a.maxHp * 0.1)); world.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: '#9fd3ff' }); break;
    case 'haste': a.spellHasteT = 3000; break;
    case 'refund': if (a.maxMp) a.mp = Math.min(a.maxMp, a.mp + sp.mp * 0.4); break;
  }
}
// the on-hit half: chain, drain, chill, shatter, stagger
function twistOnHit(world, att, def, dmg, opts) {
  switch (opts.tw) {
    case 'drain': heal(world, att, dmg * 0.2, true); break;
    case 'chill': def.status.slow = Math.max(def.status.slow || 0, 1500); break;
    case 'shatter': def.status.crack = Math.max(def.status.crack || 0, 4000); break;
    case 'stagger': def.stun = Math.max(def.stun || 0, 450); break;
    case 'chain': {
      if (opts.chained) break;
      const near = enemiesOf(world, att).filter(o => o !== def && !o.dead && Math.hypot(o.x - def.x, o.y - def.y) < 90).slice(0, 2);
      near.forEach((o, k) => { world.bolts && world.bolts.push({ x1: def.x, y1: def.y - 14, x2: o.x, y2: o.y - 14, t: 0, dur: 260, seed: Math.random() * 1000, w: 1.8, col: ELEMENTS[opts.el].col });
        world.timers.push({ t: 90 + k * 90, fn: () => { if (!o.dead) dealDamage(world, att, o, Object.assign({}, opts, { base: opts.base * 0.5, chained: true, launch: 0 })); } }); });
      break;
    }
  }
}

function strike(world, owner, x, y, r, delay, opts) {
  world.strikes.push({ owner, team: owner.team, x, y, r, delay, opts, hit: new Set() });
}
function ring(world, x, y, r, el) { world.rings.push({ x, y, r, t: 0, col: ELEMENTS[el].col }); }
// (2026-11-27, improvement list B11) drop finished effects from a list in place, keeping the same array, instead of building
// a new array every frame (less garbage, fewer collection hitches)
function compactIn(arr, keep) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) { const v = arr[i]; if (keep(v)) arr[j++] = v; }
  arr.length = j; return arr;
}
function elementFilter(el) {
  return { fire: 'hue-rotate(-30deg) saturate(1.6)', ice: 'hue-rotate(0deg)', lightning: 'hue-rotate(-160deg) saturate(2) brightness(1.3)',
    earth: 'sepia(0.8) saturate(1.4)', wind: 'hue-rotate(-70deg) saturate(1.3)', dark: 'hue-rotate(60deg) saturate(1.4) brightness(0.85)',
    poison: 'hue-rotate(-100deg) saturate(1.8)', holy: 'sepia(0.4) brightness(1.5) saturate(1.3)' }[el] || 'none';
}

// ---------------------------------------------------------------- fusion attack
// (only inside a LAYERED skill: the layered cards drop on the foe in a stack, the fusion card last, layerswords.js)
function castFusion(world, a, picks, target, tp, C) {
  a.fgauge = 0; a.fusionUsed = true; a.invuln = Math.max(a.invuln || 0, C + 700);
  layerSlash(world, a, picks, target, tp, fusionPower(a.fusion) * (a.kind === 'player' ? 1 + a.atk / 40 : 1), C);
}

// ---------------------------------------------------------------- world entity updates (shared by all scenes)
function updateEntities(world, dt) {
  for (const s of world.strikes) {
    s.delay -= dt;
    if (s.delay > 0 || s.done) continue;
    s.done = true;
    if (world.objects && typeof hitProps === 'function')
      hitProps(world, s.rect || { x: s.x - s.r, y: s.y - s.r * 0.75, w: s.r * 2, h: s.r * 1.5 }, s.owner);
    for (const o of world.actors) {
      if ((o.team === s.team && !duelFoes(s.owner, o)) || o.dead || !(o.kind === 'player' || o.kind === 'monster') || s.hit.has(o.id)) continue;
      const inside = s.rect ? overlap(s.rect, { x: o.x - 6, y: o.y - 20, w: 12, h: 22 }) : Math.hypot(o.x - s.x, (o.y - s.y) * 1.3) < s.r + 6;
      if (inside) { s.hit.add(o.id); dealDamage(world, s.owner, o, s.opts); }
    }
  }
  compactIn(world.strikes, s => !s.done);
  for (const p of world.projs) {
    p.t += dt; p.life -= dt;
    if (p.homing) { const q = enemiesOf(world, p.owner).filter(o => !o.dead).sort((m, n) => Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y))[0]; if (q) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, sp0 = Math.hypot(p.vx, p.vy), mix = Math.min(1, 5 * dt / 1000); p.vx += (dx / d * sp0 - p.vx) * mix; p.vy += (dy / d * sp0 - p.vy) * mix; } }
    if (p.back && p.life < p.back) { const o = p.owner, dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1, sp0 = Math.hypot(p.vx, p.vy); if (!p.turned) { p.turned = true; p.hit.clear(); } p.vx = dx / d * sp0; p.vy = dy / d * sp0; if (d < 14) p.life = 0; }
    if (p.boom && p.life <= 0) { strike(world, p.owner, p.x, p.y, p.boom, 0, Object.assign({}, p.opts, { launch: 200 })); ring(world, p.x, p.y, p.boom, p.el); world.fx.push(fxAt(FX.EXPLODE + 2, p.x, p.y, 1, { filter: elementFilter(p.el) })); if (p.burst) { const f = vfxAt(p.burst, p.x, p.y, 0.9, { lift: 8 }); if (f) world.fx.push(f); } p.boom = 0; }
    p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
    if (world.tileSolid && world.tileSolid(p.x, p.y)) p.life = 0;
    if (world.objects && typeof hitProps === 'function') hitProps(world, { x: p.x - 5, y: p.y - 5, w: 10, h: 10 }, p.owner);
    for (const o of world.actors) {
      if ((o.team === p.team && !duelFoes(p.owner, o)) || o.dead || !(o.kind === 'player' || o.kind === 'monster') || p.hit.has(o.id)) continue;
      if (Math.hypot(o.x - p.x, o.y - p.y) < p.r + 6) {
        p.hit.add(o.id); dealDamage(world, p.owner, o, p.opts);
        const burst = p.burst && vfxAt(p.burst, p.x, p.y, 0.7, { lift: 10 });   // Inferno fireballs burst into their own flame
        if (!p.arrow) world.fx.push(burst || fxAt(FX.EXPLODE + 2, p.x, p.y, 0.6, { filter: elementFilter(p.el) }));
        if (!p.pierce) { p.life = 0; if (p.boom) { strike(world, p.owner, p.x, p.y, p.boom, 0, Object.assign({}, p.opts, { launch: 200 })); ring(world, p.x, p.y, p.boom, p.el); p.boom = 0; } }
      }
    }
    if (!p.arrow && Math.random() < 0.5) world.particles.push({ x: p.x, y: p.y - p.z, vx: rand(-15, 15), vy: rand(-15, 15), t: 0, life: 300, col: ELEMENTS[p.el].col });
  }
  compactIn(world.projs, p => p.life > 0);
  for (const r of world.respawns) {
    r.t -= dt;
    if (r.t <= 0 && r.owner && !r.owner.dead && world.actors.includes(r.owner)) { if (r.pet) spawnDog(world, r.owner); else spawnFamiliar(world, r.owner, r.sp, r.tier, r.slot ?? 0); }
  }
  compactIn(world.respawns, r => r.t > 0);
  for (const f of world.fx) f.t += dt;
  // a held charge's effect lives only as long as the charge, and follows the hero even if the actor was rebuilt mid-charge
  const held = world.player && world.player.cannonCharge;
  for (const f of world.fx) if (f.held) { if (held && held.fx === f) f.owner = world.player; else f.dur = 0; }
  compactIn(world.fx, f => f.t < f.dur);
  for (const s of world.summons) s.t += dt;
  compactIn(world.summons, s => s.t < s.dur);
  for (const r of world.rings) r.t += dt;
  compactIn(world.rings, r => r.t < 450);
  for (const s of world.sparks) s.t += dt;
  compactIn(world.sparks, s => s.t < 260);
  for (const tm of world.timers) { tm.t -= dt; if (tm.t <= 0 && !tm.done) { tm.done = true; tm.fn(); } }
  compactIn(world.timers, tm => !tm.done);
  for (const b of world.bolts) b.t += dt;
  compactIn(world.bolts, b => b.t < b.dur);
  for (const s of world.slashes) s.t += dt;
  compactIn(world.slashes, s => s.t < IMPACT_MS);
  for (const c of world.circles) { c.t += dt; if (c.owner && !c.owner.dead) { c.x = c.owner.x; c.y = c.owner.y; } }
  compactIn(world.circles, c => c.t < c.dur);
  for (const f of world.floats) f.t += dt;
  compactIn(world.floats, f => f.t < floatLife(f));   // (numbers stay longer: dmgfont.js)
  for (const p of world.particles) { p.t += dt; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; if (p.drag) { const f = Math.pow(p.drag, dt / 16); p.vx *= f; p.vy *= f; } }
  compactIn(world.particles, p => p.t < p.life);
  if (world.spellName) { world.spellName.t -= dt; if (world.spellName.t <= 0) world.spellName = null; }
  if (world.flash) { world.flash.t += dt; if (world.flash.t > world.flash.dur) world.flash = null; }
  world.shake = Math.max(0, world.shake - dt * 0.02);
}

function newWorld(bounds) {
  return { actors: [], projs: [], strikes: [], fx: [], summons: [], rings: [], sparks: [], floats: [], particles: [], drops: [], respawns: [], slashes: [], circles: [], timers: [], bolts: [],
    hitStop: 0, shake: 0, flash: null, spellName: null, slowmo: 0, bounds, blocked: () => false };
}

// ---------------------------------------------------------------- Mage & Summoner
// Mage: each combo swing fires an arcane bolt; the third swing bursts in a nova that launches.
function mageShot(world, a, M) {
  if (a.hitIds.has('shot')) return;
  a.hitIds.add('shot');
  fightSfx(world, a, 'mage', a.anim === 'atk3');
  const base = a.atk * M.mul * 1.05;
  const tgt = (typeof lonShot === 'function' && lonShot(a)) || nearestEnemy(world, a, 170);
  if (a.anim === 'atk3') {
    const p = tgt && dist(a, tgt) < 90 ? { x: tgt.x, y: tgt.y } : { x: a.x + DV[a.dir][0] * 44, y: a.y + DV[a.dir][1] * 44 };
    world.fx.push(fxAt(FX.VORTEX + 2, p.x, p.y - 4, 0.8, { filter: elementFilter('lightning') }));
    ring(world, p.x, p.y, 34, 'lightning');
    strike(world, a, p.x, p.y, 30, 90, { base: base * 1.2, launch: 235, pop: 165, push: 30, el: 'lightning' });
    return;
  }
  let ang = Math.atan2(DV[a.dir][1], DV[a.dir][0]);
  if (tgt && dist(a, tgt) < 170) {
    const ta = Math.atan2(tgt.y - a.y, tgt.x - a.x);
    if (Math.abs(((ta - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.9) ang = ta;   // soft aim toward foes in front
  }
  world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(ang) * 10, y: a.y, z: 14, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260,
    life: 650, r: 10, opts: { base, pop: M.pop, push: 25, el: 'lightning' }, hit: new Set(), sp: null, el: 'lightning', t: 0, pierce: false, orb: true });
}

// Archer: each combo swing looses an arrow (soft-aimed at foes in front); the third swing a piercing three-arrow volley.
function arrowShot(world, a, M) {
  if (a.hitIds.has('shot')) return;
  a.hitIds.add('shot');
  const volley = a.anim === 'atk3';
  fightSfx(world, a, 'bow', volley);
  const tgt = (typeof lonShot === 'function' && lonShot(a)) || nearestEnemy(world, a, 200);
  let ang = Math.atan2(DV[a.dir][1], DV[a.dir][0]);
  if (tgt && dist(a, tgt) < 200) {
    const ta = Math.atan2(tgt.y - a.y, tgt.x - a.x);
    if (Math.abs(((ta - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.9) ang = ta;
  }
  for (const off of volley ? [-0.16, 0, 0.16] : [0]) {
    const g = ang + off;
    world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(g) * 10, y: a.y, z: 14, vx: Math.cos(g) * 340, vy: Math.sin(g) * 340,
      life: 620, r: 8, opts: { base: a.atk * M.mul * (volley ? 0.75 : 1.05), pop: M.pop, push: volley ? 30 : 18, launch: volley ? M.launch : 0 },
      hit: new Set(), sp: null, el: null, t: 0, pierce: volley, arrow: true });
  }
}

// Summoner: two familiars chosen from the deck (first two monster cards), F-rank sprites if the deck is empty.
function familiarPicks(profile) {
  const cards = profile.deck.map(u => profile.cards.find(c => c.uid === u)).filter(c => c && !c.fusion && D.monsters[c.sp]);   // only monsters fight as familiars
  const picks = cards.slice(0, 2).map(c => ({ sp: c.sp, tier: c.tier }));
  const defaults = [{ sp: '029', tier: 0 }, { sp: '006', tier: 0 }];
  while (picks.length < 2) picks.push(defaults[picks.length]);
  return picks;
}
function spawnFamiliar(world, owner, sp, tier, slot) {
  const m = makeMonster(sp, tier, owner.x + (slot ? 22 : -22), owner.y + 8);
  Object.assign(m, { ally: true, owner, team: owner.team, slot: slot ? 1 : -1, scale: 0.85 });
  m.maxHp = Math.round(m.maxHp * 0.6); m.hp = m.maxHp; m.atk *= 0.65;
  m.spell = null;
  m.home = { x: m.x, y: m.y };
  world.actors.push(m);
  return m;
}
function spawnFamiliars(world, owner) {
  if (!owner.familiarSpecies) return;
  owner.familiarSpecies.forEach((f, i) => spawnFamiliar(world, owner, f.sp, f.tier, i));
}
function rallyFamiliars(world, a) {
  const tgt = nearestEnemy(world, a, 160);
  for (const m of world.actors) {
    if (!m.ally || m.owner !== a || m.dead) continue;
    m.ai.t = 0;
    if (tgt) {
      // leap beside the target and strike at once
      m.x = tgt.x - DV[dirTo(tgt.x - a.x, tgt.y - a.y)][0] * 20 + rand(-6, 6); m.y = tgt.y + rand(-4, 4);
      m.dir = dirTo(tgt.x - m.x, tgt.y - m.y); m.state = 'attack'; setAnim(m, 'attack');
      world.rings.push({ x: m.x, y: m.y, r: 14, t: 0, col: '#8fffd0' });
    }
  }
}

// ---------------------------------------------------------------- LAYER SKILL
// The six-step layered magic circle builds around the hero (invulnerable), then explodes in a huge
// lightning burst, and the hero becomes TRANSCENDED for 20 s: white hair, outfit and weapon, lightning
// crackling around them, +40% to every stat (attack, defence, speed, regen), and arcs that strike nearby foes.
// LAYER is one button (it replaced the separate fusion key): press it to transcend; while transcended, pick HUD
// cards (Q/E/R, C or click; the fusion card included) and press LAYER again to fire them as one LAYERED skill.
// Afterwards the hero is EXHAUSTED for 15 s: they take +100% damage.
const LAYER = { cd: 30000, dur: 20000, radius: 80, circle: 33, boost: 1.4, exhaust: 1.0, exhaustDur: 15000, trinityCd: 1800, trinityBoost: 1.8,
  capBurst: 0.25, capChain: 0.12, capBoss: 0.3 };   // (caps: dealDamage opts.capMax, 2026-12-04)
// Elemental layers: the transcendence takes the element your spell cards lean toward. Every element uses the same
// lightning look (dark halo → body colour → additive bloom → pale inner → white-hot core, rising motes, crisp pixel
// sparks), only recoloured; its burst, chain strikes and arcs deal that element's damage, and the ascended outfit
// is tinted to match.
const LAYER_ELS = {
  holy:      { name: 'Divine',  dmg: 'holy',      icon: '✦', fx: 'holy',      halo: '#4a3000', body: '#ffbf2a', bloom: '#ffe98a', inner: '#fffbe6', mote: '#fff0a8', edge: '#ffd84a', glow: '255,226,130', cloth: 'ascendHoly' },
  lightning: { name: 'Storm',   dmg: 'lightning', icon: '⚡', fx: 'lightning', halo: '#0e1e66', body: '#2f7dff', bloom: '#6ab8ff', inner: '#d8f2ff', mote: '#9fd8ff', edge: '#3a8cff', glow: '110,190,255', cloth: 'ascendCloth' },
  fire:      { name: 'Inferno', dmg: 'fire',      icon: '♨', fx: 'fire',      halo: '#4a0e00', body: '#ff5414', bloom: '#ff9a3a', inner: '#ffe2a8', mote: '#ffb36b', edge: '#ff6a1a', glow: '255,140,60',  cloth: 'ascendFire' },
  water:     { name: 'Tidal',   dmg: 'ice',       icon: '≈', fx: 'ice',       halo: '#03304a', body: '#10a8cc', bloom: '#5ae8ff', inner: '#cdf8ff', mote: '#8af0ff', edge: '#1ac0e0', glow: '90,220,255',  cloth: 'ascendWater' },
  earth:     { name: 'Terra',   dmg: 'earth',     icon: '◆', fx: 'earth',     halo: '#2a1404', body: '#a8641c', bloom: '#e0a050', inner: '#f4dcae', mote: '#e8b878', edge: '#b8742a', glow: '230,170,90',  cloth: 'ascendEarth' },
  wind:      { name: 'Gale',    dmg: 'wind',      icon: '≋', fx: 'wind',      halo: '#063a2a', body: '#2fc89a', bloom: '#7affd0', inner: '#e0fff4', mote: '#a8ffe0', edge: '#40e0b0', glow: '120,255,200', cloth: 'ascendWind' },
  dark:      { name: 'Abyss',   dmg: 'dark',      icon: '☾', fx: 'dark',      halo: '#1a0630', body: '#7a3ad8', bloom: '#b07aff', inner: '#ead8ff', mote: '#c8a0ff', edge: '#8a4ae8', glow: '176,120,255', cloth: 'ascendDark' },
  grass:     { name: 'Verdant', dmg: 'poison',    icon: '❀', fx: 'poison',    halo: '#0a3010', body: '#2fb84a', bloom: '#7aff8a', inner: '#d8ffd0', mote: '#9aff8a', edge: '#30c050', glow: '120,240,130', cloth: 'ascendGrass' },
};
// the element chosen on the inventory's LAYER page (Holy by default; saves that still say 'auto' get Holy)
function layerElementOf(a) {
  return a.layerChoice && LAYER_ELS[a.layerChoice] ? a.layerChoice : 'holy';
}
const layerPal = a => heroLayer(a);   // (was Storm blue when not transcended: now always the hero's own Layer)
// the hero's own Layer colours: the one transcended in, else the one equipped (the shield, dash, hit sparks and level-up wear them)
const heroLayer = a => LAYER_ELS[(a && a.layerEl) || (a && layerElementOf(a))] || LAYER_ELS.holy;
function tryLayer(world, a, input) {
  const want = input.layer || input.fusion || a.layerReq;
  a.layerReq = false;
  if (a.kind === 'player' && a.transcend > 0) return layerTapOrHold(world, a, want ? { ...input, layer: true } : input);   // (every frame: a held LAYER is timed there)
  if (!want || a.kind !== 'player') return false;
  if (window.GAME && GAME.scene === 'world' && a === (GAME.world && GAME.world.player) && kiPicked(GAME.profile)) return kiRelease(GAME, world, a);   // Ki picked in place of Layer (chi.js)
  if ((a.layerCd || 0) > 0) return false;   // (the LAYER button shows the seconds)
  castLayer(world, a);
  return true;
}
function castLayer(world, a) {
  const C = CIRCLE_STEP_MS * 6;
  a.layerEl = layerElementOf(a);
  a.layerCd = a.layerCdMax = layerCdOf(a) * (rankedOn(world) ? RANKED_RULES.layerCd : 1);
  if (a.kind === 'player' && window.GAME && GAME.world === world && a === world.player) bumpStat('layers');
  if (a.kind === 'player' && window.GAME && GAME.world === world && typeof petOf === 'function') {   // the hound's TRANSFORMATION unlocks after 100 of these at its side
    for (const k of petsOf(GAME.profile)) { const P = petOf(GAME.profile, k), d = petActor(world, k);
    if (P && d && dist(d, a) < 160) { P.layerUses = (P.layerUses || 0) + 1; if (P.layerUses === PET_FORM.uses) GAME.toast('Your hound has seen your Layer 100 times — TRANSFORMATION can be learned (N)!', PET_FORM.mote); } }
  }
  const L = layerPal(a);
  a.state = 'cast'; setAnim(a, 'cast', true); a.castLen = C + 250; a.invuln = C + 700;
  a.vx = a.vy = 0;
  // the Storm (lightning) layer keeps the rainbow circle; the other elements light it in their own colours
  const tint = a.layerEl !== 'lightning' ? [L.body, L.bloom, L.inner, L.mote, L.edge, L.bloom, L.inner, L.body] : null;
  world.circles.push({ x: a.x, y: a.y, t: 0, dur: C + 450, r: LAYER.circle, owner: a, layer: true, tint });
  // (look A, 2026-12-08: the element's name big in its own colour, LAYER SKILL · TRANSCENDENCE under it; hud.js drawLayerTitle)
  world.spellName = { str: `${L.name.toUpperCase()} TRANSCENDENCE`, word: L.name.toUpperCase(), tag: 'LAYER SKILL · TRANSCENDENCE', col: L.bloom, cols: [L.bloom],
    t: C + 1500, life: C + 1500, team: a.team, big: true, cannon: 0, layerA: true };
  world.timers.push({ t: C, fn: () => layerBurst(world, a) });
  if (typeof layerPowerUp === 'function') layerPowerUp(world, a, C);   // the power-up you can feel: gathering, then the release (layerswords.js)
}
function layerBurst(world, a) {
  if (a.dead) return;
  if (a === world.player && world.overworld && window.GAME && GAME.profile && !GAME.profile.layerSeen && typeof layerScene === 'function') layerScene(GAME);   // the first time ever: the masters feel it (layerscene.js)
  let base = (a.atk * 7 + 50) * (1 + (a.lv || 1) * 0.02); const L = layerPal(a);
  a.transcend = a.transcendMax = layerDur(a) * (a.team === 0 && abHere('layer') ? 1.5 : 1); a.arcT = 0; a.layerSel = [false, false, false, false]; a.fusionUsed = false; a.lswords = null; a.fsword = null; a.ghalo = null;   // (the swords come out fresh, layerswords.js)
  const bl = lsk(a, 'burst');
  if (!bl) { world.rings.push({ x: a.x, y: a.y, r: 30, t: 0, col: L.mote }); return; }   // no AWAKENING BURST yet: just the glow
  base *= 1 + (bl - 1) * 0.25;
  world.flash = { t: 0, dur: 420, col: L.inner };
  world.shake = Math.max(world.shake, 6);
  world.hitStop = Math.max(world.hitStop, 120);
  for (let k = 0; k < 2; k++) world.rings.push({ x: a.x, y: a.y, r: LAYER.radius * (0.7 + k * 0.4), t: -k * 90, col: k ? L.mote : '#ffffff' });
  world.fx.push(fxAt(FX.HOLY, a.x, a.y, 1.5, a.layerEl && a.layerEl !== 'lightning' ? { filter: elementFilter(L.fx) } : undefined));
  strike(world, a, a.x, a.y, LAYER.radius, 30, { base, el: L.dmg, status: true, spell: true, launch: 320, pop: 260, push: 80, capMax: LAYER.capBurst });
  // chain strikes (in the layer's colour) to everything in range
  enemiesOf(world, a).filter(o => dist(o, a) < LAYER.radius * 1.6).slice(0, 10).forEach((o, k) => {
    if (a.layerEl === 'holy') {   // Divine: a pillar of light on every foe instead of a chain
      for (const [key, s, dl] of [['ex_level_up_pillar', 0.9, k * 60], ['ex_holy_impact_large', 0.8, k * 60 + 160]]) { const f = vfxAt(key, o.x, o.y, s, { delay: dl }); if (f) world.fx.push(f); }
    } else world.bolts.push({ px: true, el: a.layerEl, x1: a.x, y1: a.y - 22, x2: o.x, y2: o.y - 12, t: 0, dur: 220, seed: Math.random() * 1000, segs: 7, jag: 5 });
    strike(world, a, o.x, o.y, 22, 60, { base: base * 0.45, el: L.dmg, status: true, spell: true, pop: 200, capMax: LAYER.capChain });
  });
  for (let i = 0; i < 18; i++) {
    const ang = Math.random() * Math.PI * 2, sp = rand(120, 320);
    world.particles.push({ x: a.x, y: a.y - 14, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.7, t: 0, life: rand(250, 520), col: i % 2 ? '#ffffff' : L.mote, size: rand(1.2, 2.4), streak: true, drag: 0.93 });
  }
}
// (2026-12-07, the user: "would removing the fusion button and making it a part of after the fusion ability is done be better",
// then "lets go with your recomended"): there is no FUSE button any more (C, the phone's FUSE, the controller's SELECT + X).
// While transcended, LAYER with cards picked fires them at once, as before; LAYER HELD with nothing picked raises the Guardian
// Halo from the fusion card (layerswords.js), and the fusion card otherwise joins only the LAYERED ×4 (picked with Q, E and R).
const HALO_HOLD = 450;
function layerTapOrHold(world, a, input) {
  if (input.layer) {
    if (layeredPicks(a).length) { a.haloHoldAt = 0; return castLayered(world, a); }
    a.haloHoldAt = performance.now();
    if (a.fusion && !a.fusionUsed && !a.ghalo) world.rings.push({ x: a.x, y: a.y - 14, r: 10, t: 0, col: layerPal(a).mote });
    return false;
  }
  if (!a.haloHoldAt) return false;
  if (!input.layerHeld) {
    a.haloHoldAt = 0;
    floatText(world, a.x, a.y - 44, a.fusion && !a.fusionUsed ? `Pick cards first: Q / E / R. Hold ${(typeof SOLO !== 'undefined' && SOLO.labels[5]) || 'V'}: Guardian Halo` : 'Pick cards first: Q / E / R (or click them)', '#e8f4ff', 8);
    return false;
  }
  if (performance.now() - a.haloHoldAt < HALO_HOLD) return false;
  a.haloHoldAt = 0;
  if (a.ghalo) return false;
  if (!a.fusion || a.fusionUsed) { floatText(world, a.x, a.y - 44, a.fusion ? 'Fusion card spent this Layer' : 'No fusion card: merge one at the altar', '#aaa', 8); return false; }
  if (typeof raiseGuardianHalo === 'function') raiseGuardianHalo(world, a);
  return false;
}
// While transcended the HUD cards become selectable: Q/E/R (or clicking the cards); slot 4, the fusion card, joins by itself
// toggle them, and pressing LAYER again layers every picked card into one bigger, flashier skill.
function layerSelect(world, a, input) {
  a.layerSel = a.layerSel || [false, false, false, false];
  const req = a.selReq || []; a.selReq = null;
  let changed = false;
  const trio = () => a.layerSel[0] && a.layerSel[1] && a.layerSel[2], had = trio();
  if (req[3]) floatText(world, a.x, a.y - 44, a.fusion && !a.fusionUsed ? 'The fusion card joins when Q, E and R are picked' : a.fusion ? 'Fusion card spent this Layer' : 'No fusion card', '#ffe9a8', 8);
  for (let i = 0; i < 3; i++) {
    if (!input.spell[i] && !req[i]) continue;
    const sp = a.spells[i];
    if (!sp) { floatText(world, a.x, a.y - 44, 'No spell in slot ' + (i + 1), '#aaa', 8); continue; }
    if (a.cds[i] > 0) continue;   // (its card shakes: hud.js; no skill names on screen, 2026-12-27)
    a.layerSel[i] = !a.layerSel[i]; changed = true;
  }
  if (changed && had && !trio() && a.layerSel[3]) { a.layerSel[3] = false; floatText(world, a.x, a.y - 52, 'Fusion card steps back', '#ffe9a8', 8); }
  if (changed) world.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col: '#ffffff' });   // the HUD shows what is picked
  // (2026-12-07, the user: "when layer is active and all 3 abilities are used add on the fusion ability also", then "Auto-add when
  // Q+E+R picked"): the pick that completes Q, E and R adds this Layer's fusion card too, so the LAYERED ×4 ends in the FUSION
  // BLADE. Only when the trio is completed (and it steps back if the trio is broken); it is spent once a Layer as before.
  if (changed && !had && trio() && !a.layerSel[3] && a.fusion && !a.fusionUsed) {
    a.layerSel[3] = true;
    floatText(world, a.x, a.y - 52, 'Fusion card joins', '#ffd23f', 8);
    world.rings.push({ x: a.x, y: a.y, r: 22, t: -80, col: '#ffd23f' });
  }
  return false;   // picking never interrupts what the hero is doing
}
function layeredPicks(a) {
  const sel = a.layerSel || [];
  const out = [];
  for (let i = 0; i < 3; i++) if (sel[i] && a.spells[i] && !(a.cds[i] > 0)) out.push({ i, sp: a.spells[i], el: a.spells[i].el, name: a.spells[i].name, power: a.spells[i].power * LAYER.trinityBoost });
  if (sel[3] && a.fusion && !a.fusionUsed) {
    const fs = fusionSpells(a.fusion);
    out.push({ i: 3, fusion: true, el: fs[0].el, name: a.fusion.name, power: fusionPower(a.fusion) * 1.2 });
  }
  return out;
}
// LAYERED SKILL: the six-ring layer circle opens under the target, every picked card fires into it at once,
// element bolts braid together over it, and it detonates for the combined power (+30% per extra layer).
function castLayered(world, a) {
  if ((a.layeredT || 0) > 0) return false;
  const picks = layeredPicks(a);
  if (!picks.length) { floatText(world, a.x, a.y - 44, 'Pick cards first: Q / E / R (or click them)', '#e8f4ff', 8); return false; }
  const n = picks.length;
  a.layeredT = 900; a.layerSel = [false, false, false, false];
  if (a.kind === 'player' && window.GAME && GAME.world && a === GAME.world.player) questEvent(GAME, 'layer');
  const target = nearestEnemy(world, a, 230);
  const tp = target ? { x: target.x, y: target.y } : { x: a.x + DV[a.dir][0] * 80, y: a.y + DV[a.dir][1] * 80 };
  if (target) a.dir = dirTo(target.x - a.x, target.y - a.y);
  const total = picks.reduce((s, p) => s + p.power, 0) * (1 + a.atk / 40) * (1 + 0.3 * (n - 1));
  const C = 700 + n * 120, R = 28 + n * 8;
  a.state = 'cast'; setAnim(a, 'cast', true); a.castLen = 450; a.invuln = Math.max(a.invuln || 0, C + 300);
  world.circles.push({ x: tp.x, y: tp.y, t: 0, dur: C + 500, r: R, layer: true });
  // (2026-12-07, the user: "the same way you did Ki bomb word font and affect i want for layer and a Cool one for the x4": the
  // title is drawn by drawLayeredShout, hud.js: the big words, the cards' names under them, each card's element colour)
  // (look A, 2026-12-08, the user: "make sure its using the card names in the attack no need for an = name": the cards' own names
  // are the big words, each in its element's colour, joined by +; LAYERED ×n sits small under them)
  const title = { str: picks.map(p => p.name).join(' + '), names: picks.map(p => p.name), tag: `LAYERED ×${n}`, cols: picks.map(p => ELEMENTS[p.el].col), col: ELEMENTS[picks[0].el].col,
    t: C + 1800, life: C + 1800, team: a.team, big: true, cannon: n / 4, layered: n };
  world.spellName = title;
  const stack = picks.some(p => p.fusion); if (stack) castFusion(world, a, picks, target, tp, C);
  // each card rises as an element sigil around the circle, then fires
  picks.forEach((p, k) => {
    const ang = -Math.PI / 2 + (k - (n - 1) / 2) * 0.9, col = ELEMENTS[p.el].col;
    const ox = tp.x + Math.cos(ang) * (R + 18), oy = tp.y - 40 + Math.sin(ang) * 18;
    world.rings.push({ x: ox, y: oy + 30, r: 16, t: -k * 120, col });
    world.timers.push({ t: 200 + k * 150, fn: () => {
      if (a.dead) return;
      world.bolts.push({ x1: a.x, y1: a.y - 22, x2: ox, y2: oy, t: 0, dur: 300, seed: Math.random() * 1000, w: 1.8, col });
      world.bolts.push({ x1: ox, y1: oy, x2: tp.x, y2: tp.y - 10, t: -120, dur: C - 100 - k * 150, seed: Math.random() * 1000, w: 2.2, col });
      if (!p.fusion) { a.cds[p.i] = p.sp.cd; castSpell(world, a, p.sp, 0, LAYER.trinityBoost); }
    } });
  });
  // the braid: particles spiral into the centre while the circle builds
  for (let i = 0; i < 10 + n * 4; i++) {
    const ang = Math.random() * Math.PI * 2, d = R + rand(10, 40), col = ELEMENTS[picks[i % n].el].col;
    world.particles.push({ x: tp.x + Math.cos(ang) * d, y: tp.y - 10 + Math.sin(ang) * d * 0.45, vx: -Math.cos(ang) * d * 1.6, vy: -Math.sin(ang) * d * 0.7, t: -rand(0, C * 0.6), life: 520, col, size: rand(1.2, 2.4), streak: true, drag: 0.97 });
  }
  world.timers.push({ t: C, fn: () => {
    if (a.dead) return;
    // (2026-12-28, the user: "remove the pause anf freezing effect": the card stack lands with no white flash and no freeze)
    if (!stack) { world.flash = { t: 0, dur: 380, col: '#ffffff' }; world.hitStop = Math.max(world.hitStop, 110); }
    world.shake = Math.max(world.shake, stack ? 4 : 6 + n);
    if (!stack) {   // (the x4: its slashes are the picture, no white blast over them, layerslash.js; the damage below is the same)
    picks.forEach((p, k) => {
      const col = ELEMENTS[p.el].col;
      world.rings.push({ x: tp.x, y: tp.y, r: R * 1.2 + k * 10, t: -k * 60, col });
      world.fx.push(fxAt(fxDir(FX.EXPLODE, 2), tp.x + rand(-14, 14), tp.y + rand(-8, 8), 1.4 + n * 0.15, { delay: k * 80, filter: elementFilter(p.el) }));
    });
    world.fx.push(fxAt(FX.HOLY, tp.x, tp.y, 1.8 + n * 0.2));
    world.fx.push(fxAt(FX.LIGHTNING, tp.x, tp.y - 6, 1.6 + n * 0.15, { filter: elementFilter('lightning') }));
    for (let i = 0; i < 4; i++) {   // lightning crown striking the ring
      const ang = i / 4 * Math.PI * 2 + Math.PI / 4;
      world.bolts.push({ x1: tp.x, y1: tp.y - 90, x2: tp.x + Math.cos(ang) * R, y2: tp.y + Math.sin(ang) * R * 0.45, t: -i * 25, dur: 320, seed: Math.random() * 1000, w: 2, col: ELEMENTS[picks[i % n].el].col });
    }
    for (let i = 0; i < 18 + n * 6; i++) {
      const ang = Math.random() * Math.PI * 2, spd = rand(140, 380);
      world.particles.push({ x: tp.x, y: tp.y - 12, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * 0.6, t: 0, life: rand(300, 650), col: i % 3 ? ELEMENTS[picks[i % n].el].col : '#ffffff', size: rand(1.3, 2.8), streak: true, drag: 0.93 });
    }
    }
    strike(world, a, tp.x, tp.y, R + 24, 20, { base: total, el: picks[0].el, status: true, spell: true, launch: 340, pop: 280, push: 90 });
    if (!stack) floatText(world, tp.x, tp.y - 70, `LAYERED ×${n}!`, '#ffffff', 14);
  } });
  return true;
}
// While transcended, each element fights in its own way (about once a second, at the nearest foe in range):
//   Storm    lightning lashes the foe (with a flash where it lands)
//   Inferno  shoots a fireball that bursts into flame on impact
//   Terra    a stone spike erupts from the ground under the foe and launches it
//   Verdant  vines burst from the ground around the foe, poisoning and slowing it
//   Tidal    a wave crashes over the foe and chills it
//   Divine   Light Storm: shafts of light fall on the foe and around it
function layerAttack(world, a) {
  const el = a.layerEl || 'lightning', o = nearestEnemy(world, a, el === 'fire' ? 170 : 130); if (!o) return;
  const base = a.atk * 0.8, dmg = layerPal(a).dmg, fx = (k, x, y, s, opt) => { const f = vfxAt(k, x, y, s, opt); if (f) world.fx.push(f); };
  if (el === 'fire') {
    const ang = Math.atan2(o.y - a.y, o.x - a.x);
    world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(ang) * 10, y: a.y, z: 14, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260, life: 800, r: 12,
      opts: { base, el: dmg, spell: true, pop: 150, push: 30, status: true }, hit: new Set(), el: dmg, t: 0, vfx: 'layer_fire_shot', vfxScale: 0.6, burst: 'layer_fire_boom' });
  } else if (el === 'earth') {
    fx('layer_earth', o.x, o.y, 0.85, { lift: 20 });
    strike(world, a, o.x, o.y, 22, 180, { base: base * 1.1, el: dmg, spell: true, launch: 240, pop: 180, status: true });
  } else if (el === 'grass') {
    fx('layer_grass', o.x, o.y, 0.9, { lift: 16 });
    strike(world, a, o.x, o.y, 30, 220, { base, el: dmg, spell: true, pop: 120, status: true });
    o.status.slow = Math.max(o.status.slow || 0, 1600);
  } else if (el === 'water') {
    fx('layer_water', o.x, o.y, 0.85, { lift: 16, flip: o.x < a.x });
    strike(world, a, o.x, o.y, 26, 200, { base, el: dmg, spell: true, pop: 140, push: 60, status: true });
  } else if (el === 'holy') {   // Light Storm: a shaft of light comes down on the foe, more fall around it, each a holy flash
    fx('ex_level_up_pillar', o.x, o.y, 0.8);
    strike(world, a, o.x, o.y, 24, 160, { base, el: dmg, spell: true, pop: 140, status: true });
    for (let k = 0; k < 3; k++) {
      const px = o.x + rand(-28, 28), py = o.y + rand(-16, 16), dl = 140 + k * 110;
      fx('ex_holy_impact_small', px, py, 0.9, { delay: dl });
      strike(world, a, px, py, 18, dl + 120, { base: base * 0.35, el: dmg, spell: true, pop: 90, status: true });
    }
  } else {
    world.bolts.push({ px: true, el, x1: a.x, y1: a.y - 20, x2: o.x, y2: o.y - 12, t: 0, dur: 160, seed: Math.random() * 1000, segs: 6, jag: 4 });
    fx('layer_storm', o.x, o.y - 10, 0.6);
    dealDamage(world, a, o, { base, el: dmg, spell: true, pop: 150, push: 20 });
  }
}
function transcendTick(world, a, dt) {
  a.layeredT = (a.layeredT || 0) - dt;
  a.transcend -= dt;
  a.arcT = (a.arcT || 0) - dt;
  const sl = lsk(a, 'strike');
  if (sl && a.arcT <= 0 && !a.dead) { a.arcT = STRIKE_MS[sl]; layerAttack(world, a); }   // ELEMENT STRIKE: the element's own attack
  if (typeof layerSwordsTick === 'function') layerSwordsTick(world, a, dt);   // the layer's little swords (layerswords.js)
  if (a.transcend <= 0) {
    a.transcend = 0; a.exhausted = layerExhaust(a); a.layerSel = null; layerRunDone(a);
    world.rings.push({ x: a.x, y: a.y, r: 26, t: 0, col: layerPal(a).mote });
    floatText(world, a.x, a.y - 52, 'EXHAUSTED — +100% damage taken', '#ff8a8a', 9);
  }
}

// ---------------------------------------------------------------- Chef Daddy
// Skill specials. Returns true when the skill is fully handled here (buffs); false lets castSpell's normal
// archetype run (Hot Oil = beam, Ice Box = pillar, Order Up = plates as bolts, Deep Cut = dash, Heat = nova).
// Spirit Cannon: charge (ms) → power ×(0.5 + charge / 2000) on top of CANNON.power, the beam longer and wider too
const CANNON_WORDS = [{ at: 0, s: 'GATHERING SPIRIT', col: '#9fe8ff' }, { at: 800, s: 'POWER RISING', col: '#6ac8ff' }, { at: 1600, s: 'SPIRIT OVERFLOWING', col: '#ffd23f' }, { at: 2300, s: 'LIMIT BREAK', col: '#ffffff' }];   // (the last holds long enough to read: the cannon fires itself at CANNON.max)
const CANNON = { charge: 1000, min: 400, max: 3000, len: 200, width: 30, power: 2.6, beam: 650 };
const cannonMul = ms => 0.5 + Math.min(CANNON.max, ms) / 2000;   // 0.4 s ×0.7 · 1 s ×1 · 2 s ×1.5 · 3 s ×2
function fireCannon(world, a, dir, base, opts, ms, quick = false) {
  if (a.dead || (a.stun > 0 && a.state === 'hurt')) { floatText(world, a.x, a.y - 50, 'BROKEN!', '#ff9a8a', 9); return; }   // knocked out of it
  a.dir = dir;
  const [dx] = DV[dir], k = Math.min(CANNON.max, ms) / 1000, L = CANNON.len + k * 45, W2 = CANNON.width + k * 8, mul = cannonMul(ms);
  const sx = a.x + dx * 10, sy = a.y - 14;
  const rect = dir === 1 ? { x: a.x, y: a.y - 14 - W2 / 2, w: L, h: W2 } : dir === 3 ? { x: a.x - L, y: a.y - 14 - W2 / 2, w: L, h: W2 } : dir === 0 ? { x: a.x - W2 / 2, y: a.y - L, w: W2, h: L } : { x: a.x - W2 / 2, y: a.y - 10, w: W2, h: L };
  world.strikes.push({ owner: a, team: a.team, rect, delay: 0, opts: opts({ base: base * CANNON.power * mul, launch: 260, pop: 240, push: 140 }), hit: new Set() });
  world.fx.push({ kbeam: true, x: sx, y: sy, dir, len: L, t: 0, dur: (quick ? 0.5 : 1) * CANNON.beam + k * 120, size: 0.8 + k * 0.25 });
  if (quick) { world.shake = Math.max(world.shake, 2); return; }   // a Ki form shot: no shout, flash or freeze on every swing
  world.shake = Math.max(world.shake, 5 + k * 3); world.hitStop = Math.max(world.hitStop, 70 + k * 30);
  world.flash = { t: 0, dur: 200 + k * 80, col: '#cff4ff' };
  // the shout climbs with the charge
  const shout = mul >= 1.95 ? ['FINAL SPIRIT CANNON', '#ffffff'] : mul >= 1.5 ? ['MAXIMUM SPIRIT CANNON', '#ffe08a'] : mul >= 1 ? ['SPIRIT CANNON UNLEASHED', '#bff4ff'] : ['SPIRIT CANNON', '#9fe8ff'];
  const life = 1400 + k * 300;
  world.spellName = { str: `${shout[0]}  ×${mul.toFixed(1)}`, col: shout[1], t: life, life, team: a.team, big: a.kind === 'player', cannon: a.kind === 'player' ? Math.min(1, k / 3) : 0 };   // (drawn by drawCannonShout, hud.js)
  if (mul >= 1.95) floatText(world, a.x, a.y - 58, 'THE HEAVENS SPLIT!', '#ffffff', 12);
  fightSfx(world, a, 'smite');
}
// the hero holding the charge: it grows while the key is held; letting go (or reaching full power) fires it
function cannonChargeTick(world, a, dt) {
  const c = a.cannonCharge; if (c.show) return;   // (only a picture of a charge: martialgod.js)
  if (a.dead || a.state === 'hurt' || a.state === 'air' || a.state === 'down') {   // knocked out of the charge
    a.cannonCharge = null; c.fx.dur = 0; floatText(world, a.x, a.y - 50, 'BROKEN!', '#ff9a8a', 9); return;
  }
  const was = c.t, W = c.K ? c.K.words : c.bomb ? KIB.words : CANNON_WORDS, min = c.K ? c.K.min : c.bomb ? KIB.min : CANNON.min, max = c.K ? c.K.max : c.bomb ? KIB.max : CANNON.max;   // (c.K: a charge of another kind, with its own words, times, held test and throw: thankyou.js)
   c.t += dt * (c.bomb && a.chiT > 0 ? KIB.kiRate : 1); a.state = 'cast'; a.castLen = Math.max(a.castLen || 0, 200); a.vx = a.vy = 0;
  if (c.bomb) kiBombGather(world, a, c);
  if (c.K && c.K.gather) c.K.gather(world, a, c);
  // each stage of the charge lands with a ring and a jolt (the words themselves: drawCannonWords, hud.js)
  for (const { at, col } of W.slice(1))
    if (was < at && c.t >= at) { world.rings.push({ x: a.x, y: a.y, r: 22 + at / 100, t: 0, col }); world.shake = Math.max(world.shake, 1 + at / 1000); }
  const held = a.omg ? c.t < (c.cpuT = c.cpuT || rand(700, 2300)) : c.K ? c.K.held(world, a, c) : typeof SOLO !== 'undefined' && isDown(...SOLO.spell[c.slot]);
  if (c.bomb && c.t >= max && held && a.chiT > 0 && !a.kiSurge) {   // Ki form, full and still held: it sinks into you
    c.t = max; c.over = (c.over || 0) + dt; if (c.over >= KIB.absorb) kiAbsorb(world, a, c);
    return;
  }
  if (c.t >= min && (!held || c.t >= max)) {
    a.cannonCharge = null; c.fx.dur = 0; a.castLen = 380;
    (c.K ? c.K.fire : c.bomb ? fireKiBomb : fireCannon)(world, a, c.dir, c.base, c.opts, c.t);
  }
}
// a support card on its caster: an amount at once, or a timed addition to a passive (kept in a.sup, taken off when it ends)
function supportCast(world, a, sp) {
  const S = sp.sup, at = supportAt(S, sp.tier), v = at.v, also = S.also || {}, hpOf = n => a.maxHp * n / 100, mpOf = n => a.maxMp * n / 100;
  if (S.now === 'hp') heal(world, a, hpOf(v));
  if (S.now === 'shield') a.shield = Math.max(a.shield || 0, Math.round(hpOf(v)));
  if (S.now === 'mp') a.mp = Math.min(a.maxMp, a.mp + mpOf(v));
  if (S.k) {
    a.sup = (a.sup || []).filter(b => { if (b.id !== sp.sp) return true; a.passives[b.k] -= b.v; return false; });   // cast again: it starts over
    const add = a.kind === 'player' ? v : Math.min(v, Math.max(0, PASSIVES[S.k].cap - (a.passives[S.k] || 0)));
    a.passives[S.k] = (a.passives[S.k] || 0) + add; a.sup.push({ id: sp.sp, k: S.k, v: add, t: S.secs * 1000, max: S.secs * 1000, label: S.label, stat: at.stat, col: ELEMENTS[sp.el].col });
  }
  if (also.shield) a.shield = Math.max(a.shield || 0, Math.round(hpOf(also.shield)));
  if (also.hp) heal(world, a, hpOf(also.hp));
  if (also.mp) a.mp = Math.min(a.maxMp, a.mp + mpOf(also.mp));
  if (also.cure) for (const s of ['poison', 'burn', 'slow', 'freeze']) delete a.status[s];
  floatText(world, a.x, a.y - 46, S.label.toUpperCase(), ELEMENTS[sp.el].col, 9); world.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: ELEMENTS[sp.el].col });
}
function supportTick(a, dt) { a.sup = a.sup.filter(b => { b.t -= dt; if (b.t > 0) return true; a.passives[b.k] -= b.v; return false; }); }
function chefSkill(world, a, sp, base, opts, tp) {
  if (sp.sx === 'support') { supportCast(world, a, sp); return true; }
  const say = (s, col) => floatText(world, a.x, a.y - 56, s, col, 10);
  switch (sp.sx) {
    case 'heat':   // a burst of flame, then 8 s of +30% damage, faster cuts and burning hits
      a.heatT = 8000; say('TURN UP THE HEAT!', '#ff8a3a');
      for (let i = 0; i < 16; i++) world.particles.push({ x: a.x, y: a.y - 10, vx: rand(-60, 60), vy: rand(-90, -20), t: 0, life: rand(300, 600), col: i % 2 ? '#ff6a1a' : '#ffd23f', size: rand(1.5, 3), streak: true, drag: 0.92 });
      return false;
    case 'sharpen':   // 10 s: melee crits +40%, +20% damage
      a.sharpT = 10000; a.castLen = 360; say('KNIFE SHARPENED', '#fff36b');
      world.fx.push(fxAt(FX.LIGHTNING, a.x, a.y - 8, 0.6, { filter: elementFilter('lightning') }));
      for (let i = 0; i < 14; i++) world.particles.push({ x: a.x + DV[a.dir][0] * 10, y: a.y - 14, vx: rand(-80, 80), vy: rand(-80, 10), t: 0, life: rand(200, 420), col: i % 2 ? '#ffffff' : '#fff36b', size: 1.4, streak: true, drag: 0.9 });
      return true;
    case 'smoke':   // a cloud pushes foes back; 4 s of 50% dodge and fast healing, and a breather for MP
      a.smokeT = 4000; a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.25); a.castLen = 420; say('SMOKE BREAK', '#d8e8e0');
      heal(world, a, a.maxHp * 0.12);
      for (let i = 0; i < 26; i++) world.particles.push({ x: a.x + rand(-10, 10), y: a.y - rand(4, 20), vx: rand(-40, 40), vy: rand(-30, -5), t: 0, life: rand(700, 1300), col: i % 3 ? '#c8ccd0' : '#eef0f2', size: rand(4, 8), puff: true });
      strike(world, a, a.x, a.y, 46, 120, Object.assign({}, opts, { base: base * 0.4, launch: 0, push: 110 }));
      return true;
    case 'cannon': {   // Spirit Cannon: stand and gather energy, then a long piercing beam. The hero charges for as long as
      // the spell's key is held (the longer, the stronger and bigger the beam, up to CANNON.max); anyone else charges
      // for CANNON.charge and fires
      const dir = a.dir;
      a.state = 'cast'; setAnim(a, a.kind === 'player' ? (actorAnims(a).charge ? 'charge' : 'cast') : 'attack', true); a.vx = a.vy = 0;
      const fx = { kcharge: true, owner: a, t: 0, dur: 1e9 };
      world.fx.push(fx);
      if (a.kind === 'player' && a.castSlot != null) {
        fx.held = true; a.cannonCharge = { t: 0, slot: a.castSlot, dir, base, opts, fx }; a.castLen = 400;
        say('GATHERING SPIRIT… (hold to charge!)', '#9fe8ff');
        return true;
      }
      a.castLen = CANNON.charge + 380; fx.dur = CANNON.charge + 120;
      say('GATHERING SPIRIT…', '#9fe8ff');
      world.timers.push({ t: CANNON.charge, fn: () => fireCannon(world, a, dir, base, opts, CANNON.charge) });
      return true;
    }
    case 'kibomb': kiBombStart(world, a, base, opts); return true;   // the ultimate (kibomb.js)
    case 'legion': {   // King's Legion (OmegaKingX): five random monsters answer the call and fight beside him for 20 s
      a.castLen = 520; world.spellName = { str: "KING'S LEGION", col: '#ffe08a', t: 1600, team: a.team, big: true };
      world.rings.push({ x: a.x, y: a.y, r: 50, t: 0, col: '#ffe08a' }, { x: a.x, y: a.y, r: 30, t: -120, col: '#ffffff' });
      const pool = SPECIES_IDS.filter(id => !['omega', 'merc'].includes(id) && D.monsters[id].h <= 48);
      for (let i = 0; i < 5; i++) {
        const an = -Math.PI / 2 + (i - 2) * 0.7, m = spawnFamiliar(world, a, pick(pool), sp.tier, i % 2);
        m.x = a.x + Math.cos(an) * 34; m.y = a.y + Math.sin(an) * 22 + 10; m.home = { x: m.x, y: m.y };
        m.legionT = 20000; m.slot = (i - 2) * 0.6; m.ai.t = 0;
        world.fx.push(fxAt(FX.HOLY, m.x, m.y, 0.6, { delay: i * 70, filter: elementFilter('holy') }));
      }
      return true;
    }
    case 'meal': {   // Gourmet Meal: everyone on his side nearby eats — heal 30% and Well Fed for 15 s
      a.castLen = 520; world.spellName = { str: 'GOURMET MEAL  ★★★★★', col: '#ffe08a', t: 1600, team: a.team, big: true };
      world.fx.push(fxAt(FX.HOLY, a.x, a.y, 1.1, { filter: elementFilter('holy') }));
      world.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#ffe08a' });
      for (const o of world.actors) {
        if (o.dead || o.team !== a.team || Math.hypot(o.x - a.x, o.y - a.y) > 140 || !(o === a || o.ally || o.kind === 'player')) continue;
        heal(world, o, o.maxHp * 0.3); o.wellFed = 15000;
        floatText(world, o.x, o.y - 46, '★★★★★', '#ffd23f', 9);
      }
      return true;
    }
  }
  return false;
}
// In the Weeds: overwhelmed → time slows around him (see WEEDS and the dt scaling at the top of updateActor)
function inTheWeeds(world, a, dt) {
  if (a.weedsCd > 0) a.weedsCd -= dt;
  if (a.weedsT > 0) {
    a.weedsT -= dt;
    world.weeds = { team: a.team, t: a.weedsT, owner: a, dur: WEEDS.dur };
    if (a.trail && Math.floor(a.t / 50) !== Math.floor((a.t - dt) / 50)) a.trail.push({ x: a.x, y: a.y, t: 0 });   // afterimages
    return;
  }
  if (a.dead || a.dying || a.weedsCd > 0) return;
  const near = enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < WEEDS.near).length;
  if (a.hp < a.maxHp * WEEDS.hp || near >= WEEDS.crowd) {
    a.weedsT = WEEDS.dur; a.weedsCd = WEEDS.cd; a.trail = a.trail || [];
    world.spellName = { str: 'IN THE WEEDS', col: '#9fe8ff', t: 1800, team: a.team, big: true };
    floatText(world, a.x, a.y - 60, 'did time slow down… or did I get faster?', '#d8f4ff', 7);
    world.rings.push({ x: a.x, y: a.y, r: 70, t: 0, col: '#9fe8ff' });
    if (typeof SFX !== 'undefined') SFX.cast(true);
  }
}

;
//# sourceMappingURL=zch_03.js.map
