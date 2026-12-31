'use strict';
// THE DOG: a partner adopted with the Loyal Hound farm skill (Farm Board, one point). It follows you, fights with its
// own AI and casts the card you give it. Monsters fight it like they fight you; it has its own HP and hunger bars,
// and when it falls it stays down until you revive it with 20 food (PARTNER menu). It also sniffs out black holes.
//  · its FOOD BAG (PARTNER ▸ FOOD): food you put there keeps it alive — while the bag has food its HP never drops
//    below 1%, and every hit that would take it lower eats 1 food instead
//  · it earns XP from every monster that falls while it is out, and each of its levels gives
//    a point for its own skills, which make it smarter:
//      OPENER     chance to open every new fight with its spell
//      FOCUS      casts its spell more often
//      FANGS      harder bites
//      THICK COAT less damage taken
//    (its own HP, attack, defence and critical chance are always 80% of yours: petStats)
//  · N opens the PARTNER menu: its level and skills, the card it casts and its food bag
//      TOUGH HIDE   takes less damage
//      LIGHT EATER  its hunger drains more slowly
//      QUICK MEND   it heals itself a little every second
//      HEALING LICK heals you when you are hurt and it is beside you (more, and more often, each level)
//      TRANSFORMATION  locked until you have used your Layer 100 times with it beside you; then, now and again in a
//                   fight, it TRANSFORMS into the character of the card it carries — with your stats and its own
//                   Layer, BEAST SOUL (an ember aura, paw motes, a howl that blasts foes) — for one in-game day,
//                   then rests for 12 in-game hours
// Saved on the profile as pr.pet = { lv, xp, pts, sk: { opener, focus, fangs, coat, hide, light, transform }, card,
//   bowl: { itemId: n }, layerUses, formT (ms of the form left), formCd (ms until it can transform again) }.
//   (2026-12-13) also the Elder tree's skills in sk (guard, nose, swift, wind, mastery, warm, share, long, howl), formOff (the
//   Transformation switch is off) and windCd (ms until Second Wind is ready again).

const DOG_SP = 'n100';
const PET_WILD = 8;   // Wild Strike: this % chance a level (combat.js dealDamage, with the pet's own critical hits)
const PET_SKILLS = {
  opener: { name: 'Opener',     max: 5, desc: l => `${l * 18}% chance to open with its spell` },
  focus:  { name: 'Focus',      max: 5, desc: l => `casts ${l * 12}% more often` },
  fangs:  { name: 'Fangs',      max: 5, desc: l => `its bites and spells hit ${l * 12}% harder` },
  coat:   { name: 'Thick Coat', max: 5, desc: l => `takes ${Math.round(petCoat(l) * 100)}% less damage` },
  hide:   { name: 'Tough Hide', max: 5, desc: l => `−${l * 6}% damage taken` },
  light:  { name: 'Light Eater', max: 5, desc: l => `hunger drains ${l * 15}% slower` },
  mend:   { name: 'Quick Mend', max: 5, desc: l => `heals itself ${petMendPct(l)}% HP every second` },
  heal:   { name: 'Healing Lick', max: 5, desc: l => `heals you ${petHealPct(l)}% HP every ${petHealSec(l)} s when you are hurt` },
  transform: { name: 'Transformation', max: 1, need: 100,
    desc: (l, P) => l ? 'turns into its card\'s character: your stats + Beast Soul layer · 1 day, 12 h rest'
      : `locked · use Layer ${PET_FORM.uses} times with it beside you (${Math.min(PET_FORM.uses, (P && P.layerUses) || 0)}/${PET_FORM.uses})` },
  // THE ELDER TREE (2026-12-13, the user: "doogs max there skill tree before 30 add neew skill tree to the dogs", then BUILD IT):
  // the first tree costs 41 points and a dog earns one a level, so it filled by Lv 41 with nothing left to Lv 99. A second
  // 3x3 tree on its own ELDER tab, a row opening at Lv 30 (Great), 45 and 60 (Dire); the same points. 45 more, so both fill near Lv 86.
  guard:   { name: 'Loyal Guard', max: 5, tree: 2, lv: 30, desc: l => `takes ${l * 4}% of each hit meant for you` },
  nose:    { name: 'Keen Nose', max: 5, tree: 2, lv: 30, desc: l => `${l * 8}% chance of a second purse of gold from foes falling near it` },
  swift:   { name: 'Swift Paws', max: 5, tree: 2, lv: 30, desc: l => `runs ${l * 6}% faster and bites ${l * 6}% more often` },
  wind:    { name: 'Second Wind', max: 5, tree: 2, lv: 45, desc: l => `gets back up at ${petWindPct(l)}% HP when it would fall · once every ${petWindMin(l)} min` },
  mastery: { name: 'Card Mastery', max: 5, tree: 2, lv: 45, desc: l => `its card spell hits ${l * 8}% harder` },
  warm:    { name: 'Warm Heart', max: 5, tree: 2, lv: 45, desc: l => `Healing Lick and Quick Mend heal ${l * 10}% more` },
  share:   { name: 'Shared Might', max: 5, tree: 2, lv: 60, desc: l => `you hit ${l * 3}% harder while it is out with you` },
  // (2026-12-26, the user: "change the long form stat in pet tree to spmwthing els involving damage": it was Long Form, longer
  // transformations; the key stays 'long', so points already spent on it are now in Wild Strike)
  long:    { name: 'Wild Strike', max: 5, tree: 2, lv: 60, desc: l => `${l * PET_WILD}% chance that a bite or spell of its hits for double damage` },
  howl:    { name: 'Moon Howl', max: 5, tree: 2, lv: 60, desc: l => `in a fight, every ${petHowlSec(l)} s a soft howl slows the foes near it for ${(1.5 + l * 0.2).toFixed(1)} s` },
  // THE MASTER TREE (2026-12-27, the user: "need more dog skills that total up to 100 skill points in still have skill points and all stat maxed out
  // at level 87"): the two trees cost 86. Three more, 14 points: 100 in all. A partner starts with 1 point, gets 1 a level, and 1 more at Lv 99.
  eye:     { name: 'Sharp Eye', max: 5, tree: 4, lv: 75, desc: l => `+${l * 4}% chance of a critical hit` },
  bond:    { name: 'Soul Bond', max: 5, tree: 4, lv: 75, desc: l => `you take ${l * 2}% less damage while it is out with you` },
  hunter:  { name: 'Giant Hunter', max: 4, tree: 4, lv: 75, desc: l => `its bites and spells hit bosses ${l * 15}% harder` },
  // LEVEL 250 (2026-12-28, the user: "max dog level is 250 add new skills and stats accordingly", ABYSS_PLAN.md): 151 more levels, 151 more
  // points: three trees of five, ten points each, opening at Lv 100, 150 and 200, and one last skill at Lv 250. 251 in all.
  sbite:   { name: 'Spark Bite', max: 10, tree: 5, lv: 100, desc: l => `${l * 4}% chance that a bite counts as a whole spark in your chain` },
  scut:    { name: 'Cut Along', max: 10, tree: 5, lv: 100, desc: l => `it cuts along: your Z DAMAGE is ${l * 2}% stronger` },
  snose:   { name: 'Gold Nose', max: 10, tree: 5, lv: 100, desc: l => `finds ${l * 3}% more Abyssal Shards` },
  schain:  { name: 'Chain Keeper', max: 10, tree: 5, lv: 100, desc: l => `your spark chain lasts ${(l * 0.05).toFixed(2)} s longer` },
  smark:   { name: 'Marked Prey', max: 10, tree: 5, lv: 100, desc: l => `Z DAMAGE is ${(l * 1.5).toFixed(1)}% stronger on foes it bit` },
  gcoat:   { name: 'Iron Coat', max: 10, tree: 6, lv: 150, desc: l => `takes ${(l * 1.5).toFixed(1)}% less damage` },
  gheart:  { name: 'Big Heart', max: 10, tree: 6, lv: 150, desc: l => `takes ${Math.round(petHeart(l) * 100)}% less damage` },
  gshield: { name: 'Shared Shield', max: 10, tree: 6, lv: 150, desc: l => `a full Z gives you a shield worth ${(l * 0.5).toFixed(1)}% of your HP` },
  gbark:   { name: 'Brave Bark', max: 10, tree: 6, lv: 150, desc: l => `foes near it hit you ${l}% softer` },
  grest:   { name: 'Warm Rest', max: 10, tree: 6, lv: 150, desc: l => `heals you ${l * 2}% more HP after each Abyss Tower floor` },
  tfang:   { name: 'Star Fangs', max: 10, tree: 7, lv: 200, desc: l => `its bites and spells hit ${l * 3}% harder` },
  tquick:  { name: 'Quick Star', max: 10, tree: 7, lv: 200, desc: l => `bites ${l * 2}% more often` },
  ttwin:   { name: 'Twin Spell', max: 10, tree: 7, lv: 200, desc: l => `${l * 3}% chance to cast its card's spell twice` },
  tdeep:   { name: 'Deep Crit', max: 10, tree: 7, lv: 200, desc: l => `its critical hits are ${l * 4}% stronger` },
  tboss:   { name: 'Boss Tamer', max: 10, tree: 7, lv: 200, desc: l => `hits bosses ${l * 4}% harder` },
  abyss:   { name: 'Abyssal Howl', max: 1, tree: 7, lv: 250, desc: () => 'its howl fills your Z at the first spark of a fight, once a minute' },
};
const PET_TOP = 250;
const petWindPct = l => 20 + l * 6, petWindMin = l => 11 - l, petHowlSec = l => 16 - l * 2;
// the transformation: one in-game day (DAY.len) long, then 12 in-game hours to rest; in a fight there is a
// PET_FORM.chance each second that it happens
const PET_FORM = { uses: 100, chance: 0.05, dur: () => DAY.len, cd: () => DAY.len / 2, boost: 1.4, col: '#ff6a2a', glow: '255,110,50', mote: '#ffc07a' };
const PET_ALL_KEYS = Object.keys(PET_SKILLS), PET_KEYS = PET_ALL_KEYS.filter(k => !PET_SKILLS[k].tree), PET_KEYS2 = PET_ALL_KEYS.filter(k => PET_SKILLS[k].tree === 2), PET_KEYS4 = PET_ALL_KEYS.filter(k => PET_SKILLS[k].tree === 4), PET_KEYS5 = PET_ALL_KEYS.filter(k => PET_SKILLS[k].tree === 5), PET_KEYS6 = PET_ALL_KEYS.filter(k => PET_SKILLS[k].tree === 6), PET_KEYS7 = PET_ALL_KEYS.filter(k => PET_SKILLS[k].tree === 7);
// TWO PARTNERS: pr.pet (the hound) and pr.wolf (the Loyal Wolf, from the well quest, wellquest.js) are the same system
// and both walk with you. An actor says which it is in petKind; the wolf is the hound's sprite in winter colours.
// where each follows you, in steps of 22 px to your side (combat.js): the partner left, the hound right, the wolf and the drake further out
const PET_SLOT = { hero: -1.4, pet: 1.3, wolf: -3.4, drake: 2.9 }, PET_MAX = 3;
const PET_KINDS = ['pet', 'wolf', 'drake'], WOLF_FILTER = 'saturate(0.2) brightness(0.8) contrast(1.3) hue-rotate(190deg)';
const petWord = k => k === 'wolf' ? 'wolf' : k === 'drake' ? 'dog' : 'hound';
// EVOLUTION: the hound and wolf grow up with their level, bigger, with a glow in the world. (The golden dog has its own stages.)
const PET_EVO = [{ lv: 0, name: 'Loyal', scale: 1, glow: '' }, { lv: 30, name: 'Great', scale: 1.15, glow: 'drop-shadow(0 0 2px rgba(255,214,120,0.9))' }, { lv: 60, name: 'Dire', scale: 1.3, glow: 'drop-shadow(0 0 3px rgba(255,120,60,0.95))' },
  { lv: 120, name: 'Ancient', scale: 1.38, glow: 'drop-shadow(0 0 3px rgba(120,210,255,0.95))' }, { lv: 180, name: 'Astral', scale: 1.46, glow: 'drop-shadow(0 0 3px rgba(190,140,255,0.95))' }, { lv: 250, name: 'Abyssal', scale: 1.54, glow: 'drop-shadow(0 0 2px rgba(255,214,80,1)) drop-shadow(0 0 4px rgba(150,90,230,0.95))' }];
const petEvo = P => P.kind === 'drake' ? PET_EVO[0] : PET_EVO.reduce((e, s) => (P.lv >= s.lv ? s : e), PET_EVO[0]);
// THE GOLDEN DOG (pr.drake, its old name, kept for saves): a third partner that starts as an Old Bone at Season tier 5 (season.js). Rare crops bring it, not time:
// each adds to P.grown, three of them call a dog to the bone, and it grows through two more stages. What it eats shapes it (P.diet):
// ice crops a tougher hide, fire crops a harder bite, lightning and wind crops faster casting.
const DOG_GOLD = 'sepia(0.55) saturate(2) hue-rotate(-10deg) brightness(1.12)';   // the hound's own sprite, in gold
const DRAKE = { stages: [{ name: 'Old Bone', need: 0 }, { name: 'Pup', need: 3, scale: 0.85, h: 19, show: 2, glow: DOG_GOLD }, { name: 'Good Dog', need: 20, scale: 1.25, h: 19, show: 2.5, glow: DOG_GOLD }, { name: 'Great Dog', need: 60, scale: 1.7, h: 19, show: 3, glow: `${DOG_GOLD} drop-shadow(0 0 2px rgba(255,214,120,0.9))` }],
  food: { frostberry: ['ice', 1], emberroot: ['fire', 1], stormcorn: ['storm', 1], galeleaf: ['storm', 1], moonflower: ['ice', 3], dragonfruit: ['fire', 8] }, per: 0.02, casts: 0.01, minCast: 0.5 };
const drakeStage = P => DRAKE.stages.reduce((n, s, i) => ((P.grown || 0) >= s.need ? i : n), 0);
// THE BONE'S CLOCK (2026-12-07, the user: "give old bone a counter of 30min real time to unlock to its dog form", then BUILD IT):
// 30 real minutes after the bone came (P.boneAt; running while the game is closed too) a dog comes for it, as three rare crops
// would. Crops still call it sooner. A bone from before this has its 30 minutes from the first time this game sees it.
const BONE_MS = 30 * 60000;
const boneLeft = P => Math.max(0, (P.boneAt || Date.now()) + BONE_MS - Date.now());
const boneText = ms => { const n = Math.ceil(ms / 1000), m = Math.floor(n / 60); return m >= 1 ? `${m}:${String(n % 60).padStart(2, '0')}` : `0:${String(n).padStart(2, '0')}`; };
const drakeHatched = P => drakeStage(P) > 0;
const drakeDiet = (P, k) => (P.diet && P.diet[k]) || 0;
function giveDrakeEgg(game) {
  const pr = game.profile; if (pr.drake || !petRoom(game)) return; pr.drake = { lv: 1, xp: 0, pts: 1, sk: {}, card: null, grown: 0, diet: {}, boneAt: Date.now() };
  game.toast('AN OLD BONE! A dog comes for it in 30 minutes, or sooner with rare crops (N)', '#ffd25a');
}
// F on the golden dog's page: the smallest rare crop you carry. False when there is nothing to do here (it can eat ordinary food)
function feedDrake(game) {
  const pr = game.profile, P = petOf(pr, 'drake'), was = drakeStage(P), last = DRAKE.stages.length - 1; if (was >= last) return false;
  const ids = Object.keys(DRAKE.food).filter(id => (pr.items || {})[id] > 0).sort((a, b) => DRAKE.food[a][1] - DRAKE.food[b][1]);
  if (!ids.length) { if (was) return false; game.toast('It needs rare crops: Moonflower, Dragonfruit, or the week\'s crop', '#ff8a8a'); return true; }
  const [id] = ids, [k, n] = DRAKE.food[id]; addItem(pr, id, -1); P.grown = (P.grown || 0) + n; P.diet = P.diet || {}; P.diet[k] = (P.diet[k] || 0) + n;
  const now = drakeStage(P), w = game.world, S = DRAKE.stages[now];
  if (now > was) { game.toast(was ? `Your dog has grown: ${S.name}!` : 'A dog comes for the bone! A Pup joins you', '#ffd25a'); respawnDog(game, 'drake'); const d = petActor(w, 'drake'); if (d) w.rings.push({ x: d.x, y: d.y, r: 40, t: 0, col: '#ffd25a' }, { x: d.x, y: d.y, r: 24, t: -120, col: '#ffffff' }); }
  else game.toast(`Fed it ${ITEMS[id].name} · ${P.grown} / ${DRAKE.stages[now + 1].need} to ${DRAKE.stages[now + 1].name}`, '#ffd27a');
  game.save(); return true;
}
// the Old Bone: the game's own bone icon; s = 1 is 28 px tall
const drawDrakeEgg = (cx, cy, s) => iconCentered('items', ITEM2_BASE + M.bone, cx, cy, 28 * s);
const petsOf = pr => PET_KINDS.filter(k => pr && pr[k]);
const petActor = (w, k) => w && w.actors.find(a => a.pet && !a.dead && !a.netOf && (a.petKind || 'pet') === k);   // (not a co-op friend's: netpets.js)
const petMendPct = l => 2 + l;   // Quick Mend: 3% of its HP a second at level 1 … 7% at 5
const petHealPct = l => 3 + l * 3, petHealSec = l => 11 - l;   // Healing Lick: 6% every 10 s … 18% every 6 s
const petXpNeed = lv => (lv < 99 ? 12 + lv * 10 : 500 + 2 * (lv - 99));   // (Lv 99 to 250: about 98,000 in all; at the old rule 264,000)
function petOf(pr, kind = 'pet') {
  if (!pr || !pr[kind]) return null;   // (no profile yet on the title screen)
  const P = pr[kind]; P.kind = kind; P.sk = P.sk || {}; for (const k of PET_ALL_KEYS) P.sk[k] = P.sk[k] || 0;
  if (P.hunger == null) P.hunger = 100;
  if (P.lv >= 99 && !P.pt99) { P.pt99 = 1; P.pts = (P.pts || 0) + 1; }   // (the hundredth point; one already Lv 99 gets it too)
  if (!P.top) { P.top = PET_TOP; if (P.lv >= 99) P.xp = Math.min(P.xp || 0, 5000); }   // (2026-12-28: what piled up at Lv 99, when it could go no higher, counts for up to 5,000)
  return P;
}
function adoptPet(game) {
  const pr = game.profile;
  if (!pr.pet) { if (!petRoom(game)) return; pr.pet = { lv: 1, xp: 0, pts: 1, sk: {}, card: null }; }
  petOf(pr); spawnDog(game.world, game.world && game.world.player);
  game.toast(pr.grandpa ? 'Grandpa brings your dog back! Press N to give it a card and train it' : 'A loyal hound joins you! Press N to give it a card and train it', '#ffd27a');
  if (typeof tipEvent === 'function') tipEvent(game, 'dogpartner');
  game.save();
}
// A PARTNER'S STATS ARE 80% OF YOURS (2026-12-30, the user: "change dogs stats to always be 80% of players stats"): HP, attack, defence and critical
// chance, whatever its level, its age or its kind, and for each partner you have (nothing is split). They follow yours as they change (petRefresh).
// Its level gives skill points. The skills that used to raise its ATK or HP work on the blow itself, so no point is lost and the stats stay at 80%:
// S.hard is how much harder its bites and spells land (petElderDmg), S.guard how much of a hit it shrugs off (combat.js).
const PET_OF_YOU = 0.8, PET_GUARD_MAX = 0.88;
let petHeroAt = 0, petHeroIs = null, petHeroOf = null;
// (whose stats: the hero it walks with; with no hero in the world, as in the hub, what the profile says, read again twice a second)
function petHero(owner) {
  if (owner && owner.maxHp) return owner;
  const g = window.GAME, pr = g && g.profile, a = g && g.scene !== 'arena' && g.world && g.world.player; if (a && a.kind === 'player' && pr && g.scene === 'world') return a;
  if (!pr) return { maxHp: 0, atk: 0, def: 0, crit: 0 };
  const t = performance.now(); if (!petHeroIs || petHeroOf !== pr || t - petHeroAt > 500) { const st = profileStats(pr); petHeroIs = { maxHp: st.hp, atk: st.atk, def: st.def, crit: st.crit, passives: st.passives }; petHeroAt = t; petHeroOf = pr; }
  return petHeroIs;
}
const petWear = (d, S) => Object.assign(d, { pet: S, maxHp: S.hp, atk: S.atk, def: S.def, crit: S.crit });
// (your gear, cards or level changed: the partners beside you follow, keeping the share of HP they had)
function petRefresh(game) {
  const w = game && game.world, p = w && w.player; if (!p || !game.profile) return;
  for (const d of w.actors) { if (!d.pet || d.owner !== p || d.netOf || d.dead || d.form) continue; const P = petOf(game.profile, d.petKind || 'pet'); if (!P || P.formT > 0) continue;
    const S = petStats(P, p); if (S.hp === d.maxHp && Math.abs(S.atk - d.atk) < 0.05 && Math.abs(S.def - d.def) < 0.05 && Math.abs(S.crit - d.crit) < 0.05) continue;
    const hp = d.hp / d.maxHp; petWear(d, S); if (d.hp > 0) d.hp = Math.max(1, S.hp * hp); }
}
// how much harder its skills (and the golden dog's fire crops) make a blow, and how much of a hit its hide takes
const petHard = P => (1 + P.sk.fangs * 0.12) * (1 + (P.sk.tfang || 0) * 0.03) * (P.kind === 'drake' ? 1 + drakeDiet(P, 'fire') * DRAKE.per : 1);
const petCoat = l => 1 - (1 - l * 0.05) / (1 + l * 0.15), petHeart = l => 1 - 1 / (1 + l * 0.04);
const petGuard = P => Math.min(PET_GUARD_MAX, 1 - (1 - Math.min(0.8, P.sk.coat * 0.05 + P.sk.hide * 0.06 + (P.sk.gcoat || 0) * 0.015)) / ((1 + P.sk.coat * 0.15) * (1 + (P.sk.gheart || 0) * 0.04) * (P.kind === 'drake' ? 1 + drakeDiet(P, 'ice') * DRAKE.per : 1)));
function petStats(P, owner) {
  const sk = P.sk, Dr = P.kind === 'drake', H = petHero(owner), K = PET_OF_YOU;
  return { hp: Math.max(1, Math.round(H.maxHp * K)), atk: H.atk * K, def: (H.def || 0) * K, crit: critOwn(H) * K + (sk.eye || 0) * 4, hard: petHard(P), guard: petGuard(P),
    swift: 1 + (sk.swift || 0) * 0.06, quick: 1 + (sk.tquick || 0) * 0.02, twin: (sk.ttwin || 0) * 0.03, deep: (sk.tdeep || 0) * 0.04, wild: (sk.long || 0) * PET_WILD, opener: sk.opener * 0.18, focus: (1 - sk.focus * 0.12) * (Dr ? Math.max(DRAKE.minCast, 1 - drakeDiet(P, 'storm') * DRAKE.casts) : 1) };
}
// the dog's sprite has only idle and walk: its bite and its tumble reuse those frames (memoised on the bank)
function fullAnims(bank) {
  if (bank._full) return bank._full;
  const A = bank.anims;
  return (bank._full = { ...A, attack: A.attack || A.walk, hurt: A.hurt || A.idle, die: A.die || A.idle, knock: A.knock || A.idle });
}
function spawnDog(world, owner, kind) {
  if (!kind) { let out = null; for (const k of PET_KINDS) out = spawnDog(world, owner, k) || out; return spawnPartner(world, owner) || out; }   // every partner you have
  const pr = window.GAME && GAME.profile, P = pr && petOf(pr, kind), wolf = kind === 'wolf';
  if (!world || !owner || !P || P.dead || !D.npcs['100'] || GAME.scene === 'arena' || (kind === 'drake' && !drakeHatched(P))) return null;
  if (world.actors.some(a => a.pet && a.owner === owner && !a.dead && (a.petKind || 'pet') === kind)) return null;
  const S = petStats(P, owner), card = P.card && pr.cards.find(c => c.uid === P.card), St = kind === 'drake' ? DRAKE.stages[drakeStage(P)] : null;
  const a = baseActor('monster', owner.team, owner.x + (St ? 30 : wolf ? 18 : -18), owner.y + 6);
  Object.assign(a, {
    sp: DOG_SP, evoGlow: St ? St.glow : petEvo(P).glow, tier: Math.min(9, Math.floor(P.lv / 5)), plist: [], passives: {}, pet: S, petLv: P.lv, petKind: kind, wolf,
    maxHp: S.hp, atk: S.atk, def: S.def, crit: S.crit, spd: (St ? 90 : wolf ? 86 : 78) * S.swift, h: St ? St.h : D.npcs['100'].h || 19, heavy: false, pal: 0, scale: St ? St.scale : (wolf ? 1.3 : 1.15) * petEvo(P).scale,
    ai: { mode: 'wander', t: 0, tx: owner.x, ty: owner.y, cast: rand(2000, 4000) },
    spell: null,
    ally: true, owner, slot: PET_SLOT[kind] ?? 1.2, home: { x: owner.x, y: owner.y },   // (each its own spot beside you: PET_SLOT)
  });
  a.hp = a.maxHp; petSpells(a, card, P);
  if (P.formT > 0) applyPetForm(a, P, owner);
  world.actors.push(a);
  return a;
}
// its card's spell, with CARD MASTERY (the Elder tree) on its power
function petSpell(card, P) { const sp = cardSpell(card), l = P.sk.mastery || 0; return l && sp ? { ...sp, power: sp.power * (1 + l * 0.08) } : sp; }
// FUSED CARDS (2026-12-25, the user: "pets able to use fused cards also"): it casts the spells of the cards merged into it one after
// another, PET_FUSE.gap ms apart, up to PET_FUSE.most a turn; a fusion of fusions holds more, so its next turn goes on from there.
// Each hits as hard as that card does alone. It transforms into the first of them that has a character.
const PET_FUSE = { most: 3, gap: 450 };
const petParts = c => c.fusion ? fuseInside(c).flatMap(petParts) : [c];   // (the plain cards inside a card)
const petCardPow = c => petParts(c).reduce((n, q) => n + ((cardSpell(q) || {}).power || 0), 0);
function petSpells(a, card, P) {
  const L = card ? petParts(card).map(q => petSpell(q, P)).filter(Boolean) : [];
  a.spell = L[0] || null; a.fuse = L.length > 1 ? L : null; a.fuseAt = 0;
}
// its turn to cast has come and the first spell is out (combat.js monsterAI): the others follow
function petFuseCast(world, a) {
  const L = a.fuse, n = Math.min(PET_FUSE.most, L.length), at = a.fuseAt;
  for (let k = 1; k < n; k++) world.timers.push({ t: k * PET_FUSE.gap, fn: () => {
    const sp = L[(at + k) % L.length];
    if (a.dead || a.dying || a.fuse !== L || a.riding || world.peaceful || !world.actors.includes(a) || (world.isTown && world.isTown(a.x)) || (!sp.sup && !nearestEnemy(world, a, 170))) return;
    castSpell(world, a, sp, 0);
  } });
  a.fuseAt = (at + n) % L.length; a.spell = L[a.fuseAt];
}
// ---- the transformation
const petFormSp = P => { const pr = GAME.profile, c = P.card && pr.cards.find(x => x.uid === P.card); const q = c && petParts(c).find(x => charBank(x.sp)); return q ? q.sp : null; };
function applyPetForm(d, P, owner) {
  const sp = petFormSp(P); if (!sp) return false;
  const bank = charBank(sp), hp = d.hp / d.maxHp;
  Object.assign(d, { sp, bank: null, form: true, h: bank.h > 48 ? 34 : bank.h || 26, scale: 1, pal: 0,
    maxHp: Math.round(owner.maxHp || d.maxHp), atk: owner.atk || d.atk, def: owner.def || d.def, spd: Math.max(d.spd, owner.spd || 0), crit: owner.crit || 5 });
  d.hp = Math.max(1, d.maxHp * hp);
  return true;
}
function petTransform(game, w, d, P) {
  if (!applyPetForm(d, P, w.player)) return;
  P.formT = PET_FORM.dur(); d.howlT = 1500;
  world_flashForm(w, d);
  game.toast(`Your ${petWord(P.kind)} TRANSFORMS into ${SPECIES[d.sp] ? SPECIES[d.sp].name : 'its card'}! Beast Soul for one day`, PET_FORM.col); game.save();
}
function world_flashForm(w, d) {
  w.rings.push({ x: d.x, y: d.y, r: 44, t: 0, col: PET_FORM.col }, { x: d.x, y: d.y, r: 26, t: -120, col: '#ffffff' });
  for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2; w.particles.push({ x: d.x, y: d.y - 12, vx: Math.cos(an) * 140, vy: Math.sin(an) * 90, t: 0, life: 520, col: i % 2 ? PET_FORM.col : PET_FORM.mote, size: 2, streak: true, drag: 0.92 }); }
  w.spellName = { str: 'BEAST SOUL — YOUR PARTNER TRANSFORMS', col: PET_FORM.mote, t: 1800, team: d.team, big: true };
}
function petRevert(game, w, P, quiet) {
  P.formT = 0; P.formCd = PET_FORM.cd();
  const d = petActor(w, P.kind);
  if (d) { w.rings.push({ x: d.x, y: d.y, r: 24, t: 0, col: PET_FORM.mote }); respawnDog(game, P.kind); }
  if (!quiet) game.toast(`Your ${petWord(P.kind)} returns to its own shape — it needs 12 hours before it can transform again`, '#ffd27a'); game.save();
}
// a monster fell while the dog was out: it learns from the fight
function petKill(game, w, m) { for (const k of petsOf(game.profile)) petKillOne(game, w, m, k); petNose(game, w, m); partnerKill(game, w); }
// KEEN NOSE (the Elder tree): a foe falling near it now and then leaves a second purse of gold (one sniff per kill, whichever dog)
function petNose(game, w, m) {
  for (const k of petsOf(game.profile)) {
    const P = petOf(game.profile, k), d = petActor(w, k);
    if (!P || !d || !P.sk.nose || dist(d, m) > 140 || Math.random() >= P.sk.nose * 0.08) continue;
    gainGold(game, w, m); floatText(w, m.x, m.y - 36 - (m.z || 0), 'sniffed out!', '#ffd25a', 7); return;
  }
}
// LOYAL GUARD and SHARED STRENGTH (the Elder tree), from combat.js's damage: a share of a hit meant for you goes to a dog
// beside you (it is left at 1 HP at worst), and you hit harder while one is out
function petElderDmg(w, att, def, dmg) {
  const p = w && w.player, pr = window.GAME && GAME.profile; if (!p || !pr) return dmg;
  if (att && att.pet && att.pet.hard && !att.form) dmg *= att.pet.hard;   // FANGS, STAR FANGS and the golden dog's fire crops (a friend's dog too)
  if (att && att.pet && att.owner === p && !att.netOf && def && def.boss) { const Q = petOf(pr, att.petKind || 'pet'); return Q ? dmg * (1 + (Q.sk.hunter || 0) * 0.15 + (Q.sk.tboss || 0) * 0.04) : dmg; }   // GIANT HUNTER
  if (att !== p && def !== p) return dmg;
  for (const k of petsOf(pr)) {
    const P = petOf(pr, k), d = petActor(w, k); if (!P || !d || P.dead || d.dying) continue;
    if (att === p && P.sk.share) dmg *= 1 + P.sk.share * 0.03;
    if (def === p && P.sk.bond) dmg *= 1 - P.sk.bond * 0.02;   // SOUL BOND
    if (def === p && P.sk.gbark && att && dist(d, att) < 90) dmg *= 1 - P.sk.gbark * 0.01;   // BRAVE BARK
    if (def === p && P.sk.guard && dist(d, p) < 90) { const take = dmg * P.sk.guard * 0.04; dmg -= take; d.hp = Math.max(1, d.hp - take * (1 - (d.pet.guard || 0))); }
  }
  return dmg;
}
// what the dogs beside you do for your sparks (goldcards.js skMods): the best of each skill, not the sum. Returns the share added to Z DAMAGE
function petSpark(pr, S) {
  const b = k => petsOf(pr).reduce((n, q) => { const P = petOf(pr, q); return P && !P.dead ? Math.max(n, P.sk[k] || 0) : n; }, 0);
  S.bite = b('sbite') * 0.04; S.end += b('schain') * 50; S.mark = b('smark') * 0.015; S.shield += b('gshield') * 0.005; S.howl = b('abyss') > 0; return b('scut') * 0.02;
}
const petBest = (pr, k) => petsOf(pr).reduce((n, q) => { const P = petOf(pr, q); return P && !P.dead ? Math.max(n, P.sk[k] || 0) : n; }, 0);
function petKillOne(game, w, m, kind) {
  const pr = game.profile, P = petOf(pr, kind), d = petActor(w, kind); if (!P || !d) return;
  petLearn(game, w, kind, P, d, (1 + m.tier) * (w.rift && w.rift.tower ? 2 : 1));   // (the Abyss Tower teaches it twice as fast)
}
function petLearn(game, w, kind, P, d, n) {   // (also the tower merchant's treat: towermarket.js)
  P.xp += n; if (P.lv >= PET_TOP) P.xp = 0;
  let up = false; const evo = petEvo(P);
  while (P.xp >= petXpNeed(P.lv) && P.lv < PET_TOP) { P.xp -= petXpNeed(P.lv); P.lv++; P.pts++; up = true; }
  if (up) {
    game.toast(`Your ${petWord(kind)} reached Lv ${P.lv}! +1 partner point — press N`, '#ffd27a');
    if (petEvo(P) !== evo) { const was = d; game.toast(`Your ${petWord(kind)} EVOLVED: ${petEvo(P).name} ${petWord(kind)}! Bigger and brighter`, '#ffd25a'); respawnDog(game, kind); const n = petActor(w, kind) || was; w.rings.push({ x: n.x, y: n.y, r: 40, t: 0, col: '#ffd25a' }, { x: n.x, y: n.y, r: 24, t: -120, col: '#ffffff' }); return; }
    { d.petLv = P.lv; if (!d.form) { const hp = d.hp / d.maxHp; petWear(d, petStats(P, w.player)); d.hp = d.maxHp * hp; } w.rings.push({ x: d.x, y: d.y, r: 18, t: 0, col: '#ffd27a' }); }
  }
}
// rebuild the dog (after its card or skills change)
function respawnDog(game, kind = 'pet') {
  const w = game.world; if (!w || !w.player) return;
  const mine = a => a.pet && a.owner === w.player && (a.petKind || 'pet') === kind, old = w.actors.find(mine);
  const at = old && !old.dead ? { x: old.x, y: old.y } : null;
  w.actors = w.actors.filter(a => !mine(a));
  w.respawns = (w.respawns || []).filter(r => !r.pet);
  const d = spawnDog(w, w.player, kind); if (d && at) { d.x = at.x; d.y = at.y; }
}

// ---- the dog's FOOD BAG (P.bowl): food you set aside for it. While it holds food the dog's HP never drops below 1%:
// every hit that would take it lower eats 1 food (the cheapest) and leaves it at 1%.
const PET_BOWL_MAX = 99;
const isDogFood = id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind);
const bowlCount = P => Object.values(P.bowl || {}).reduce((s, n) => s + n, 0);
function petBowlGuard(world, d) {
  const P = window.GAME && petOf(GAME.profile, d.petKind), floor = Math.ceil(d.maxHp * 0.01);
  // SECOND WIND (the Elder tree): when it would fall it gets back up, once every few minutes
  if (P && d.hp <= 0 && P.sk.wind && !(P.windCd > 0)) {
    d.hp = Math.round(d.maxHp * petWindPct(P.sk.wind) / 100); P.windCd = petWindMin(P.sk.wind) * 60000;
    world.rings.push({ x: d.x, y: d.y, r: 22, t: 0, col: '#ffb8d8' }); floatText(world, d.x, d.y - 40, 'SECOND WIND', '#ffd0e4', 7); return;
  }
  if (!P || d.hp >= floor || !bowlCount(P)) return;
  const id = Object.keys(P.bowl).filter(k => P.bowl[k] > 0).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell)[0];
  if (--P.bowl[id] <= 0) delete P.bowl[id];
  d.hp = floor;
  floatText(world, d.x, d.y - 40, `−1 ${ITEMS[id].name}`, '#ffb040', 7);
  if (!bowlCount(P)) GAME.toast(`Your ${petWord(P.kind)} ate the last of its food bag — refill it (N ▸ FOOD)`, '#ff9a8a');
}
// FOOD tab rows: the bag itself (Enter: take it all back), then every food you carry (Enter: put 1 in, X: the stack)
function bowlRows(pr) { return Object.keys(ITEMS).filter(id => isDogFood(id) && (pr.items || {})[id] > 0); }
function updateBowlTab(game, m, P) {
  const pr = game.profile, ids = bowlRows(pr), id = ids[m.cur - 1];
  P.bowl = P.bowl || {};
  if (m.cur === 0) {   // take everything back out
    let n = 0; for (const k of Object.keys(P.bowl)) { addItem(pr, k, P.bowl[k]); n += P.bowl[k]; } P.bowl = {};
    game.toast(n ? `Took ${n} food back from your ${petWord(P.kind)}'s bag` : 'Its food bag is empty', '#ffd27a'); game.save(); return;
  }
  if (!id) return;
  const room = PET_BOWL_MAX - bowlCount(P);
  if (room <= 0) { game.toast(`The food bag is full (${PET_BOWL_MAX})`, '#ff8a8a'); return; }
  const k = Math.min(room, m.stack ? pr.items[id] : 1);
  addItem(pr, id, -k); P.bowl[id] = (P.bowl[id] || 0) + k;
  game.toast(`${k} × ${ITEMS[id].name} → your ${petWord(P.kind)}'s food bag (${bowlCount(P)})`, '#ffd27a'); game.save();
}
// HOLD TO KEEP ADDING (2026-12-25, the user: "can hold down the add button in pet menu for food"): the +1 of a food row (or Enter) held puts in
// one after another, faster the longer it is held (STAT_HOLD, the stat points' own pace). It stays with the food it began on, and stops when
// that runs out, the bag is full or you let go; one message and one save at the end. On a phone a held finger never clicks (touch.js
// TPRESS), so a long press on a food starts it. m.bh: { id, key, t0, next, n }.
function bowlHoldStart(m, id, key, n) { const now = performance.now(); m.bh = { id, key, t0: now, next: now + (n ? STAT_HOLD.start : STAT_HOLD.delay), n }; }
function bowlHold(game, m, P) {
  const pr = game.profile, H = m.bh, one = id => { if (!((pr.items || {})[id] > 0) || bowlCount(P) >= PET_BOWL_MAX) return false; P.bowl = P.bowl || {}; addItem(pr, id, -1); P.bowl[id] = (P.bowl[id] || 0) + 1; return true; };
  if (!mouse.down && !keys.has('Enter')) m.bhEnd = false;
  if (!H) {
    if (m.bhEnd || !mouse.down || typeof TPRESS === 'undefined' || !TPRESS.long || TPRESS.id == null) return;
    const ids = bowlRows(pr), i = ids.findIndex((id, j) => { const R = puRow(m, j + 1); return j + 1 >= m.scroll && j + 1 < m.scroll + PU_VIS[2] && hovered(R.x, R.y, R.w, R.h); }); if (i < 0) return;
    m.cur = i + 1; if (one(ids[i])) bowlHoldStart(m, ids[i], false, 1); else { m.bhEnd = true; game.toast(`The food bag is full (${PET_BOWL_MAX})`, '#ff8a8a'); } return;
  }
  const j = bowlRows(pr).indexOf(H.id) + 1, R = puRow(m, j), held = j > 0 && bowlCount(P) < PET_BOWL_MAX && (H.key ? keys.has('Enter') : mouse.down && hovered(R.x, R.y, R.w, R.h)), now = performance.now();
  if (held) { if (now >= H.next && one(H.id)) { H.n++; H.next = now + Math.max(STAT_HOLD.fastest, STAT_HOLD.start - (now - H.t0) * STAT_HOLD.accel); } return; }
  m.bh = null; m.bhEnd = true;
  if (H.n) { game.toast(`${H.n} × ${ITEMS[H.id].name} → your ${petWord(P.kind)}'s food bag (${bowlCount(P)}${bowlCount(P) >= PET_BOWL_MAX ? ', full' : ''})`, '#ffd27a'); game.save(); }
}
function bowlTabRows(pr, P) {
  const n = bowlCount(P);
  return [{ icon: homeIcon(14), name: `FOOD BAG  ·  ${n}/${PET_BOWL_MAX}`, sub: n ? 'Keeps it at 1% HP: each hit after that eats 1 food' : 'Empty — put food in so your hound cannot fall',
      right: n ? 'TAKE ALL' : '—', rightCol: n ? '#ffd27a' : '#9a917c' },
    ...bowlRows(pr).map(id => ({ icon: itemIcon(id), name: ITEMS[id].name, sub: `in your bag ×${pr.items[id]} · in its bag ×${(P.bowl || {})[id] || 0}`, right: '+1', rightCol: '#8fffb0' }))];
}

// ---- the PARTNER screen (N): the inventory's iron frame with two slate pages. Left: the partner on a lit pedestal, how it
// is doing (a mood line), HP / hunger / XP bars, its stats, the skill points to spend and a big FEED button. Right: three
// tabs — SKILLS (a 3×3 grid of tiles and one panel saying what the chosen skill does, with LEARN), CARD and FOOD BAG.
// (2026-12-09) with no kind given (the N key, main.js) and more than one pet, the PETS picker opens instead (petHudMenu, below)
function petMenu(kind) {
  if (!kind && petsOf(GAME.profile).length > 1) return petHudMenu(GAME.profile);
  return { type: 'pet', cur: 0, scroll: 0, tab: 0, kind: kind || petLastOf(GAME.profile) || 'pet' };
}
// its card list, in the order the SORT button chose (pr.petSort: 0 rank high to low, 1 rank low to high, 2 name A to Z)
const PET_SORTS = ['RANK ▼', 'RANK ▲', 'NAME A–Z'];
// (LAG REPORT AUWS5D, 2026-12-26: the CARD tab ran at 32 fps: every row drawn sorted every card you hold anew, some nine times a frame.
// The sorted list is kept for a fifth of a second, or until the cards or the order change)
const PET_LIST = { of: null, n: -1, k: -1, at: 0, L: null };
const petCards = pr => { const k = pr.petSort || 0, Q = PET_LIST, now = performance.now(); if (Q.of === pr.cards && Q.n === pr.cards.length && Q.k === k && now - Q.at < 200) return Q.L;
  Object.assign(Q, { of: pr.cards, n: pr.cards.length, k, at: now }); return (Q.L = lockFirst(petCardsSort(pr.cards.slice(), k), c => (pr.deckLock || []).includes(c.uid))); };   // (locked ones first: locks.js)
const petCardsSort = (L, k) => L.sort(k === 2 ? (a, b) => cardName(a).localeCompare(cardName(b)) || b.tier - a.tier : k === 1 ? (a, b) => a.tier - b.tier || petCardPow(a) - petCardPow(b) : (a, b) => b.tier - a.tier || petCardPow(b) - petCardPow(a));
// what it casts, in words: the spell, or how many a fused card holds
const petCastWords = c => { const n = petParts(c).length; return n > 1 ? `the ${n} spells of ${cardName(c)}` : cardSpell(petParts(c)[0]).name; };
const PU = { x: 26, y: 42, w: 588, h: 298 }, PU_L = { x: 36, y: 50, w: 206, h: 282 }, PU_R = { x: 250, y: 50, w: 354, h: 282 };
// tabs by id: 0 SKILLS, 1 CARD, 2 FOOD BAG, 3 ELDER (the second tree, 2026-12-13), 4 MASTER (the third, 2026-12-27); PU_ORDER is the order they stand in, left to right
const PU_TABS = [{ col: '#ff9ab8' }, { col: '#9fd8ff' }, { col: '#ffc07a' }, { col: '#ffd25a' }, { col: '#c8a0ff' }, { col: '#ffcf3a' }, { col: '#8fc8ff' }, { col: '#e8b0ff' }], PU_ORDER = [0, 3, 4, 5, 6, 7, 1, 2];
const PU_TAB = i => ({ x: PU_R.x + 1 + i * 44, y: PU.y - 19, w: 42, h: 19 });   // (eight of them since 2026-12-28)
const PU_NAME = { 0: 'SKILLS', 1: 'CARD', 2: 'FOOD', 3: 'ELDER', 4: 'MASTER', 5: 'SPARK', 6: 'GUARD', 7: 'STAR' };
const puGrid = tab => tab !== 1 && tab !== 2, puKeys = tab => tab === 5 ? PET_KEYS5 : tab === 6 ? PET_KEYS6 : tab === 7 ? PET_KEYS7 : tab === 4 ? PET_KEYS4 : tab === 3 ? PET_KEYS2 : PET_KEYS;
const PU_FEED = { x: PU_L.x + 12, y: PU_L.y + 232, w: PU_L.w - 24, h: 22 };
const PET_SK_ICON = { mend: ['❤', '#ff6a8a'], heal: ['✚', '#5ad88a'], opener: ['⚡', '#ffd23f'], focus: ['◎', '#8fd0ff'], fangs: ['⚔', '#ff8a8a'], coat: ['♥', '#ff9ab8'], hide: ['⛨', '#b8c8ff'], light: ['🍖', '#ffc07a'], transform: ['✪', '#ff6a2a'],
  guard: ['🛡', '#9fd8ff'], nose: ['🐾', '#ffd25a'], swift: ['»', '#8fffb0'], wind: ['↺', '#ffb8d8'], mastery: ['✦', '#c8a0ff'], warm: ['❀', '#ff9ab8'], share: ['✊', '#ffa040'], long: ['✸', '#ff7a5a'], howl: ['♪', '#c8d8ff'], eye: ['◉', '#ffd23f'], bond: ['∞', '#ff9ab8'], hunter: ['♛', '#ffa040'],
  sbite: ['✦', '#ffd23f'], scut: ['⚔', '#ffcf3a'], snose: ['◆', '#c8a0ff'], schain: ['∞', '#ffd23f'], smark: ['◎', '#ff9a4a'], gcoat: ['⛨', '#9fd8ff'], gheart: ['♥', '#ff9ab8'], gshield: ['◈', '#8fc8ff'], gbark: ['♪', '#c8d8ff'], grest: ['❀', '#8fffb0'],
  tfang: ['⚔', '#e8b0ff'], tquick: ['»', '#8fffb0'], ttwin: ['✸', '#c8a0ff'], tdeep: ['◉', '#ffd23f'], tboss: ['♛', '#ffa040'], abyss: ['✪', '#ffd23f'] };
const PU_SWAP = { x: PU_L.x + 84, y: 23, w: 74, h: 15 };
const PU_ROWH = 26, PU_VIS = { 0: 9, 1: 9, 2: 10, 3: 9, 4: 9, 5: 9, 6: 9, 7: 9 };
const PU_SORT = { x: PU_R.x + PU_R.w - 92, y: PU_R.y + 6 + 9 * PU_ROWH + 1, w: 86, h: 17 };   // the card tab's SORT button, under its 9 rows
const puRow = (m, i) => ({ x: PU_R.x + 6, y: PU_R.y + 6 + (i - m.scroll) * PU_ROWH, w: PU_R.w - 12, h: PU_ROWH - 2 });
const PU_TILE = i => ({ x: PU_R.x + 10 + (i % 3) * 113, y: PU_R.y + 10 + Math.floor(i / 3) * 62, w: 107, h: 56 });
const PU_DETAIL = { x: PU_R.x + 10, y: PU_R.y + 196, w: PU_R.w - 20, h: 76 };
const PU_LEARN = { x: PU_DETAIL.x + PU_DETAIL.w - 72, y: PU_DETAIL.y + PU_DETAIL.h - 28, w: 64, h: 20 };
const PU_MANY = { x: PU_LEARN.x, y: PU_LEARN.y - 22, w: 64, h: 18 };   // (the ten-point skills: as many points as fit at once)
const puCount = (pr, P, tab) => puGrid(tab) ? puKeys(tab).length : tab === 1 ? petCards(pr).length + 1 : bowlRows(pr).length + 1;
function learnPetSkill(game, P, key, many) {
  const S = PET_SKILLS[key];
  if (P.dead) { game.toast(`Revive your ${petWord(P.kind)} first (${PET_REVIVE_FOOD} food)`, '#ff8a8a'); return; }
  if (key === 'transform' && P.sk.transform) { togglePetForm(game, P); return; }   // learned: its button is the ON / OFF switch
  if (P.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  if (S.lv && P.lv < S.lv) { game.toast(`${S.name} opens when your ${petWord(P.kind)} reaches Lv ${S.lv} (it is Lv ${P.lv})`, '#ff8a8a'); return; }
  if (key === 'transform' && (P.layerUses || 0) < PET_FORM.uses) { game.toast(`Transformation is locked — use your Layer with your ${petWord(P.kind)} beside you ${PET_FORM.uses} times (${P.layerUses || 0}/${PET_FORM.uses})`, '#ff8a8a'); return; }
  if (P.pts <= 0) { game.toast(`No skill points — your ${petWord(P.kind)} earns one each time it levels up (monsters falling near it)`, '#ff8a8a'); return; }
  const n = many ? Math.min(P.pts, S.max - P.sk[key]) : 1;
  P.pts -= n; P.sk[key] += n; game.toast(`${S.name} → Lv ${P.sk[key]} · ${S.desc(P.sk[key], P)}`, '#ffd27a');
  game.save(); respawnDog(game, P.kind);
}
// THE TRANSFORMATION SWITCH (2026-12-13, the user: "on and off button for transformation", then BUILD IT): each partner's own
// P.formOff. Off, it never transforms; turned off while transformed, it comes back to its own shape now (and rests as usual).
function togglePetForm(game, P) {
  P.formOff = !P.formOff;
  if (P.formOff && P.formT > 0 && game.world) petRevert(game, game.world, P, true);
  game.toast(P.formOff ? `Transformation OFF: your ${petWord(P.kind)} stays as it is` : `Transformation ON: your ${petWord(P.kind)} may transform in a fight`, P.formOff ? '#c8d0e0' : '#ffa060');
  game.save();
}
function petAct(game, m, P) {
  const pr = game.profile;
  if (puGrid(m.tab)) learnPetSkill(game, P, puKeys(m.tab)[m.cur]);
  else if (m.tab === 1) {
    if (P.dead) { game.toast(`Revive your ${petWord(P.kind)} first (${PET_REVIVE_FOOD} food)`, '#ff8a8a'); return; }
    const c = m.cur === 0 ? null : petCards(pr)[m.cur - 1];
    P.card = c ? c.uid : null;
    game.toast(c ? `Your ${petWord(P.kind)} will cast ${petCastWords(c)}` : `Your ${petWord(P.kind)} fights with bites only`, '#ffd27a');
    game.save(); respawnDog(game, P.kind);
  } else updateBowlTab(game, m, P);
}
function updatePetMenu(game, m) {
  const pr = game.profile, P = petOf(pr, m.kind), both = petsOf(pr);
  if (!P) { game.closeMenu(); return; }
  // (2026-12-09) the HUD's one pet button shows the pet you last worked on
  if (pr.petLast !== m.kind) { pr.petLast = m.kind; game.save(); }
  if (m.bh || m.tab === 2) bowlHold(game, m, P);
  const k = navInput(); if (m.bh && m.bh.key) k.ok = false;
  if (k.back || hit('KeyN')) { if (m.bh && m.bh.n) game.save(); game.closeMenu(); return; }
  if (both.length > 1 && (hit('Tab') || clicked(PU_SWAP.x, PU_SWAP.y, PU_SWAP.w, PU_SWAP.h))) { m.kind = both[(both.indexOf(m.kind) + 1) % both.length]; m.cur = 0; m.scroll = 0; return; }
  if (hit('KeyT') || clicked(PU_THEME.x, PU_THEME.y, PU_THEME.w, PU_THEME.h)) { cyclePetTheme(game, P); return; }
  if (hit('KeyL')) {   // let it go: press L twice
    if (!m.letGo) { m.letGo = performance.now(); game.toast(`Press L again to let your ${petWord(m.kind)} go for good`, '#ff9a7a'); return; }
    m.letGo = 0; releasePet(game, m.kind); return;
  }
  if (m.letGo && performance.now() - m.letGo > 3000) m.letGo = 0;
  const tabTo = t => { m.tab = t; m.cur = 0; m.scroll = 0; };
  PU_ORDER.forEach((t, i) => { const B = PU_TAB(i); if (clicked(B.x, B.y, B.w, B.h)) tabTo(t); });
  const n = puCount(pr, P, m.tab), pos = PU_ORDER.indexOf(m.tab), nT = PU_ORDER.length, prevTab = PU_ORDER[(pos + nT - 1) % nT], nextTab = PU_ORDER[(pos + 1) % nT];
  if (puGrid(m.tab)) {   // the grid: the arrows walk the tiles, and off either side to the next tab
    const col = m.cur % 3;
    if (k.l) { if (col) m.cur--; else tabTo(prevTab); } else if (k.r) { if (col < 2) m.cur++; else tabTo(nextTab); }
    else if (k.u && m.cur >= 3) m.cur -= 3; else if (k.d && m.cur + 3 < n) m.cur += 3;
  } else {
    if (k.l) tabTo(prevTab); if (k.r) tabTo(nextTab);
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
  }
  const count = puCount(pr, P, m.tab);
  if (m.tab === 1 && (hit('KeyO') || clicked(PU_SORT.x, PU_SORT.y, PU_SORT.w, PU_SORT.h))) { pr.petSort = ((pr.petSort || 0) + 1) % PET_SORTS.length; m.cur = 0; m.scroll = 0; game.save(); return; }
  // the mouse wheel scrolls the list (2026-11-20, the user: "only 10 card shows up"): the chosen row follows into view
  if (!puGrid(m.tab) && mouse.wheel) { m.scroll = clamp(m.scroll + Math.sign(mouse.wheel) * 3, 0, Math.max(0, count - PU_VIS[m.tab])); mouse.wheel = 0;
    m.cur = clamp(m.cur, m.scroll, m.scroll + PU_VIS[m.tab] - 1); }
  m.cur = clamp(m.cur, 0, Math.max(0, count - 1));
  if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + PU_VIS[m.tab]) m.scroll = m.cur - PU_VIS[m.tab] + 1;
  // feed / revive: the big button or F
  if (hit('KeyF') || clicked(PU_FEED.x, PU_FEED.y, PU_FEED.w, PU_FEED.h)) { if (P.dead) revivePet(game, m.kind); else if (!(m.kind === 'drake' && feedDrake(game))) { feedPet(game, false, m.kind); game.save(); } return; }
  m.stack = hit('KeyX');
  if (puGrid(m.tab) && PET_SKILLS[puKeys(m.tab)[m.cur]] && PET_SKILLS[puKeys(m.tab)[m.cur]].max === 10 && (m.stack || clicked(PU_MANY.x, PU_MANY.y, PU_MANY.w, PU_MANY.h))) { learnPetSkill(game, P, puKeys(m.tab)[m.cur], true); return; }
  if (puGrid(m.tab)) {   // a click on a tile only chooses it: a point is spent with LEARN or Enter
    for (let i = 0; i < puKeys(m.tab).length; i++) { const R = PU_TILE(i); if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; return; } }
    if (clicked(PU_LEARN.x, PU_LEARN.y, PU_LEARN.w, PU_LEARN.h)) { petAct(game, m, P); return; }
  } else for (let i = m.scroll; i < Math.min(count, m.scroll + PU_VIS[m.tab]); i++) {
    const R = puRow(m, i);
    if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; const id = m.tab === 2 && bowlRows(pr)[i - 1]; petAct(game, m, P); if (id) bowlHoldStart(m, id, false, 0); return; }
  }
  if (k.ok || (m.tab === 2 && m.stack)) { if (k.ok && m.bhEnd) return; const id = m.tab === 2 && k.ok && !m.stack && bowlRows(pr)[m.cur - 1]; petAct(game, m, P); if (id) bowlHoldStart(m, id, true, 0); }
}
// little drawing helpers
function pawPrint(x, y, s, fill, col) {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.7;
  const dot = (dx, dy, r) => { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * s * 1.1, 0, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); };
  dot(0, 1.2, 1.5); dot(-1.6, -0.9, 0.7); dot(-0.55, -1.7, 0.7); dot(0.55, -1.7, 0.7); dot(1.6, -0.9, 0.7);
}
// plain crisp text in the true colour (ink() lifts dark colours; the page wants them exact)
// petInk squeezed into its own room, for long translations (as textIn, core.js)
const petIn = (room, str, x, y, col, size = 9, align = 'left', bold = true) => { const w = textW(String(str), size, bold), k = Math.max(0.5, Math.min(1, room / w)); ctx.save(); ctx.translate(x, y); if (k < 1) ctx.scale(k, 1); petInk(str, 0, 0, col, size, align, bold); ctx.restore(); };
const petInk = (str, x, y, col = '#f0e6d2', size = 9, align = 'left', bold = true) => drawPix(pixText(String(str), fontPx(size), bold ? 700 : 400, [col, col, col], null), x, y, align);
const puHover = R => mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
function puBar(x, y, w, k, col, icon, label) {
  text(icon, x + 5, y + 5, col, 9);
  const bx = x + 14, bw = w - 14, h = 11; ctx.fillStyle = '#160f09'; rrect(ctx, bx, y, bw, h, 3); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, shadeOf(col)[2]);
  ctx.fillStyle = g; if (k > 0) { rrect(ctx, bx + 1, y + 1, Math.max(5, (bw - 2) * Math.min(1, k)), h - 2, 2.2); ctx.fill(); }
  ctx.strokeStyle = '#5a6478'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, y + 0.5, bw - 1, h - 1, 3); ctx.stroke();
  drawPix(pixText(label, fontPx(7.5), 700, ['#ffffff', '#ffffff', '#ffffff'], '#14100c'), bx + bw / 2, y + h / 2 + 0.2, 'center');
}
// a skill's round socket: dark, ringed in its colour, lit when it has been learned
function puSocket(x, y, r, ic, col, lit, locked) {
  ctx.fillStyle = '#160f09'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (lit) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, 0.5)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = locked ? '#5a6478' : lit ? col : hexA(col, 0.45); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r - 0.6, 0, Math.PI * 2); ctx.stroke();
  text(locked ? '🔒' : ic, x, y + 0.5, locked ? '#9aa4b8' : col, r * 0.95);
}
// THE PAGE'S THEME: each partner keeps its own (P.theme), cycled with T or the pill above the page. A theme tints the
// iron plate and the slate pages; the gold, the steel rim and the text stay as they are, so every theme reads the same.
const PET_THEMES = [
  { name: 'Cozy', col: '#c8688a' }, { name: 'Forest', col: '#4a9a58' }, { name: 'Ocean', col: '#3a8ac8' }, { name: 'Lavender', col: '#9a78d8' },
  { name: 'Sunset', col: '#d8843a' }, { name: 'Midnight', col: '#2a3060' }, { name: 'Ice Blue', col: '#58b8e8' }, { name: 'Neon', col: '#1a50e0' }, { name: 'Crimson', col: '#c8102e' },
];
const PU_THEME = { x: PU_L.x, y: 23, w: 80, h: 15 };
const petTheme = P => PET_THEMES[(P.theme || 0) % PET_THEMES.length];
const puShades = T => T.sh || (T.sh = { plate: [mixCol('#442d1d', T.col, 0.24), mixCol('#22160e', T.col, 0.1)], page: [mixCol('#3d281a', T.col, 0.18), mixCol('#251810', T.col, 0.07)] });
function cyclePetTheme(game, P) { P.theme = ((P.theme || 0) + 1) % PET_THEMES.length; game.save(); }
function drawPetMenu(game, m, now) {
  if (!petOf(game.profile, m.kind)) return;
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  drawPetPage(game, m, now);
}
// the partner stands on the pedestal: monsterPreview centres a sprite in its box, so the box is placed to put the feet at y
const PU_FEET = 3;
function puStand(sp, cx, y, now, max = 3) {
  const bank = sp.frames ? sp : charBank(sp), rec = bank && bank.frames[seqFrame(bank.anims.idle[2], now, true)[0]]; if (!rec) return;
  const W = Math.max(68, rec[2] * Math.min(max, 1)), H = Math.max(66, rec[3] * Math.min(max, 1));
  monsterPreview(sp, cx - W / 2, y - H / 2 - rec[3] * Math.min(max, W / rec[2], H / rec[3]) / 2, W, H, 0, now, 'idle', max);
}
function drawPetPage(game, m, now) {
  const pr = game.profile, P = petOf(pr, m.kind); if (!P) return;
  const S = petStats(P), card = P.card && pr.cards.find(c => c.uid === P.card), w = game.world, d = petActor(w, m.kind), T = petTheme(P), sh = puShades(T);
  const Dr = m.kind === 'drake', St = Dr ? drakeStage(P) : 0, Sn = DRAKE.stages[St], egg = Dr && !St, both = petsOf(pr), nxt = both[(both.indexOf(m.kind) + 1) % both.length];
  goldTitle(Dr ? 'MY DOG' : m.kind === 'wolf' ? `${petEvo(P).name.toUpperCase()} WOLF` : 'MY PARTNER', VW / 2, 12, 15, now);
  popupButton({ ...PU_THEME, label: `T: ${T.name}`, col: T.col }, now);
  ctx.fillStyle = T.col; ctx.fillRect(PU_THEME.x + 6, PU_THEME.y + PU_THEME.h - 3, PU_THEME.w - 12, 1.2);
  if (petsOf(pr).length > 1) popupButton({ ...PU_SWAP, label: `Tab: ${petWord(nxt)}`, col: '#9fd8ff' }, now);
  // the tabs stand up from behind the frame, like the inventory's
  PU_ORDER.forEach((id, i) => {
    const t = PU_TABS[id], B = PU_TAB(i), on = m.tab === id, tl = PU_NAME[id], ty = PU.y - (on ? 19 : 15);
    ctx.save(); ctx.shadowColor = on ? hexA(t.col, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES;
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#4a5670' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f');
    ctx.fillStyle = tg; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.45); ctx.fillRect(B.x + 3, ty + 2, B.w - 6, on ? 2.4 : 1.6);
    ctx.strokeStyle = on ? '#ffd860' : '#5a6478'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
    textIn(B.w - 5, tl, B.x + B.w / 2, ty + 10, on ? '#ffffff' : '#c8d0e0', 7.5);
  });
  drawIronFrame(PU, sh.plate[0], sh.plate[1]);
  drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  const hg = ctx.createLinearGradient(242, 0, 250, 0); hg.addColorStop(0, '#563924'); hg.addColorStop(0.5, '#9aa4b8'); hg.addColorStop(1, '#563924');
  ctx.fillStyle = hg; ctx.fillRect(243, PU_L.y + 2, 6, PU_L.h - 4);
  for (let y = PU_L.y + 14; y < PU_L.y + PU_L.h; y += 40) { ctx.fillStyle = '#2c1d12'; ctx.beginPath(); ctx.arc(246, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  // ---- left page: the partner on a lit pedestal
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 98 }, cx = PU_L.x + PU_L.w / 2, floor = A.y + 84;
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const ag = ctx.createRadialGradient(cx, A.y + 52, 6, cx, A.y + 52, 104); ag.addColorStop(0, mixCol(T.col, '#422c1c', 0.45)); ag.addColorStop(1, '#0a0c12');
  ctx.fillStyle = ag; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {   // motes rising past it
    const k = (now / (3600 + (i % 4) * 700) + i * 0.37) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = i % 2 ? '#ffd27a' : T.col;
    ctx.fillRect(A.x + 8 + (i * 47) % (A.w - 16), floor - k * 80, 1.4, 1.4);
  }
  if (P.formT > 0) { ctx.globalAlpha = 1; const fg = ctx.createRadialGradient(cx, floor - 30, 4, cx, floor - 30, 56); fg.addColorStop(0, `rgba(${PET_FORM.glow},0.6)`); fg.addColorStop(1, `rgba(${PET_FORM.glow},0)`); ctx.fillStyle = fg; ctx.fillRect(A.x, A.y, A.w, A.h); }
  ctx.restore();
  const pg = ctx.createLinearGradient(0, floor - 9, 0, floor + 9); pg.addColorStop(0, '#5a6478'); pg.addColorStop(1, '#2c1d12');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, floor, 50, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(floor - 9, 18); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, floor, 50, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 1.4; rrect(ctx, A.x + 0.7, A.y + 0.7, A.w - 1.4, A.h - 1.4, 5); ctx.stroke();
  ctx.save(); ctx.filter = P.dead ? 'grayscale(1) brightness(0.75)' : m.kind === 'wolf' ? WOLF_FILTER : Dr && !egg ? Sn.glow : 'none';
  if (egg) drawDrakeEgg(cx, floor - 16 + Math.sin(now / 500), 1.6); else puStand(d && d.form ? d.sp : DOG_SP, cx, floor + PU_FEET, now, Dr && !(d && d.form) ? Sn.show : 3); ctx.restore();
  // the level, on a gold-rimmed plate in the corner
  ctx.fillStyle = 'rgba(22,15,9,0.9)'; rrect(ctx, A.x + 5, A.y + 5, 42, 16, 4); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(A.y + 5, 16); ctx.lineWidth = 1; rrect(ctx, A.x + 5.5, A.y + 5.5, 41, 15, 4); ctx.stroke();
  text(`Lv ${P.lv}`, A.x + 26, A.y + 13.4, '#ffe9a8', 8.5);
  goldTitle(Dr ? Sn.name.toUpperCase() : `${petEvo(P).name} ${petWord(m.kind)}`.toUpperCase(), cx, PU_L.y + 116, 11, now);
  // the mood line: what is going on with it right now
  const hp = d ? d.hp / d.maxHp : P.dead ? 0 : 1;
  const mood = egg ? [`A dog comes for it in ${boneText(boneLeft(P))}, or sooner with rare crops`, '#ffd27a'] : P.dead ? ['😢 It has fallen — revive it below', '#ff8a8a'] : P.formT > 0 ? [`🔥 TRANSFORMED! ${Math.ceil(P.formT / 60000)} min left`, '#ffa060']
    : P.hunger <= 0 ? ['😣 Starving! It is losing HP', '#ff8a8a'] : P.hunger < 30 ? ['🥺 Hungry — feed it!', '#ffb060'] : hp < 0.4 ? ['🤕 Hurt — keep it fed', '#ffb060']
    : P.sk.transform && P.formOff ? ['🐕 Staying as it is (transformation off)', '#c8d0e0'] : P.formCd > 0 ? [`😴 Resting after its transformation (${Math.ceil(P.formCd / 60000)} min)`, '#b8a8e8'] : ['😊 Happy and ready to fight!', '#8fffb0'];
  petInk(mood[0], cx, PU_L.y + 128, mood[1], 7.5, 'center');
  // bars
  const bx = PU_L.x + 12, bw = PU_L.w - 24;
  puBar(bx, PU_L.y + 137, bw, hp, '#ff5a6a', '♥', d ? `${Math.ceil(d.hp)} / ${d.maxHp} HP` : P.dead ? 'fallen' : `${S.hp} HP`);
  puBar(bx, PU_L.y + 151, bw, P.hunger / 100, P.hunger < 30 ? '#ff7a3a' : '#f0a020', '🍖', `hunger ${Math.round(P.hunger)} / 100`);
  puBar(bx, PU_L.y + 165, bw, P.xp / petXpNeed(P.lv), '#4aa8f0', '★', `XP ${P.xp} / ${petXpNeed(P.lv)}`);
  // its numbers, on three small chips
  [['⚔', S.atk.toFixed(1), '#ff9a8a'], ['⛨', S.def.toFixed(1), '#b8c8ff'], ['🍱', `${bowlCount(P)}/${PET_BOWL_MAX}`, '#ffc07a']].forEach(([ic, v, col], i) => {
    const x = bx + i * 62; ctx.fillStyle = 'rgba(22,15,9,0.7)'; rrect(ctx, x, PU_L.y + 181, 58, 15, 3); ctx.fill();
    text(ic, x + 10, PU_L.y + 188.5, col, 8); petInk(v, x + 34, PU_L.y + 188.5, '#f0e6d2', 7.5, 'center');
  });
  // points to spend
  const pts = P.pts > 0, Q = { x: bx, y: PU_L.y + 201, w: bw, h: 26 };
  ctx.fillStyle = pts ? 'rgba(90,60,10,0.55)' : 'rgba(22,15,9,0.55)'; rrect(ctx, Q.x, Q.y, Q.w, Q.h, 4); ctx.fill();
  ctx.strokeStyle = pts ? goldFrameGrad(Q.y, Q.h) : '#563924'; ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, Q.y + 0.5, Q.w - 1, Q.h - 1, 4); ctx.stroke();
  if (pts) { const T = `${P.pts} SKILL POINT${P.pts === 1 ? '' : 'S'} TO SPEND`, k = Math.min(1, (Q.w - 10) / goldTextW(T, 8.5)); ctx.save(); ctx.translate(cx, Q.y + 8); ctx.scale(k, 1); goldTitle(T, 0, 0, 8.5, now); ctx.restore(); inkIn(Q.w - 8, 'Pick a skill and press LEARN', cx, Q.y + 20.5, '#f0e6d2', 7, 'center', false, petInk); }
  else { petInk('No skill points right now', cx, Q.y + 9, '#c8d0e0', 8, 'center'); petInk('Its stats are always 80% of yours', cx, Q.y + 19, '#ffd27a', 7, 'center', false); }
  // the big feed / revive button
  const canRevive = edibleCount(pr) >= PET_REVIVE_FOOD, growing = Dr && St < DRAKE.stages.length - 1 && Object.keys(DRAKE.food).some(id => (pr.items || {})[id] > 0);
  popupButton({ ...PU_FEED, label: P.dead ? `REVIVE (${PET_REVIVE_FOOD} food · have ${edibleCount(pr)}) [F]` : growing ? 'FEED A RARE CROP [F]' : P.hunger >= 100 ? 'FULL: no snack needed [F]' : 'FEED A SNACK [F]', primary: P.dead ? canRevive : growing || P.hunger < 100, col: '#ffc07a' }, now);
  { const s = !card ? 'no card: it just bites' : card.fusion ? `casts ${petParts(card).length} fused spells` : `casts ${petCastWords(card)}`; petInk(s, cx, PU_L.y + 258, '#c8d0e0', fitSize(s, PU_L.w - 16, 7.5, 7), 'center'); }
  if (Dr) petInk(St < DRAKE.stages.length - 1 ? `${P.grown || 0} / ${DRAKE.stages[St + 1].need} to ${DRAKE.stages[St + 1].name}` : `Fully grown · toughness +${drakeDiet(P, 'ice') * 2}% · bite +${drakeDiet(P, 'fire') * 2}%`, cx, PU_L.y + 267, '#ffd27a', 7, 'center', false);
  // ---- right page
  if (puGrid(m.tab)) { const ks = puKeys(m.tab); ks.forEach((key, i) => drawPetSkillTile(P, key, i, m, now)); if (m.tab === 4) drawPetPoints(P); drawPetSkillDetail(P, ks[m.cur] || ks[0], now); }
  else {
    const n = puCount(pr, P, m.tab);
    for (let i = m.scroll; i < Math.min(n, m.scroll + PU_VIS[m.tab]); i++) {
      const R = puRow(m, i), sel = m.cur === i, rg = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
      rg.addColorStop(0, sel ? '#3a4460' : puHover(R) ? '#503522' : '#422c1c'); rg.addColorStop(1, '#24180f');
      ctx.fillStyle = rg; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd860' : '#563924'; ctx.lineWidth = sel ? 1.2 : 0.8; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke();
      const B = { x: R.x + R.w - 62, y: R.y + 4, w: 56, h: 16 };
      if (m.tab === 1) {
        const c = i === 0 ? null : petCards(pr)[i - 1], on = c ? P.card === c.uid : !card;
        if (c) { drawCardArt(c, R.x + 6, R.y + 1, 15, R.h - 2, now, { small: true }); const Q = petParts(c), sp = cardSpell(Q[0]), room = B.x - R.x - 34;
          petInk(cardName(c), R.x + 28, R.y + 8 - bigG(), c.fusion ? '#ffd27a' : '#f4ecd8', 7.5);
          // (a fused card: its spells by name when they fit, else how many)
          const names = Q.map(q => cardSpell(q).name).join(' + '), tail = ` · ${rankLabel(c)} · ${petCardPow(c)} pow`, line = c.fusion ? (textW(names + tail, 7) <= room ? names : `Fused: ${Q.length} spells`) + tail : `${sp.name}${tail} · ${ELEMENTS[sp.el].name}`;
          petInk(line, R.x + 28, R.y + 17 + bigG(), c.fusion ? '#c8d0e0' : '#9aa4b8', 7, 'left', false); }
        else { text('🦴', R.x + 13, R.y + R.h / 2, '#e8c8a0', 9); petInk('No card — it just bites', R.x + 28, R.y + R.h / 2, '#c8d0e0', 7.5); }
        if (on) popupButton({ ...B, label: 'EQUIPPED', primary: true, col: '#ffd860' }, now);
      } else {
        const row = bowlTabRows(pr, P)[i];
        if (row.icon != null) iconCentered('items', row.icon, R.x + 13, R.y + R.h / 2, 13);
        petInk(row.name, R.x + 28, R.y + 8 - bigG(), '#f4ecd8', 7.5); petInk(row.sub, R.x + 28, R.y + 17 + bigG(), '#9aa4b8', 7, 'left', false);
        popupButton({ ...B, label: row.right, primary: i > 0, col: '#ffc07a' }, now);
      }
    }
    if (m.tab === 1) { popupButton({ ...PU_SORT, label: `SORT: ${PET_SORTS[pr.petSort || 0]} [O]`, primary: false, col: '#ffd27a' }, now);
      petInk(`${pr.cards.length} cards · wheel or arrows to scroll`, PU_R.x + 10, PU_SORT.y + PU_SORT.h / 2, '#9aa4b8', 7, 'left', false); }
    inkIn(PU_R.w - 28 - (n > PU_VIS[m.tab] ? textW(`${m.scroll + 1}–${Math.min(n, m.scroll + PU_VIS[m.tab])} of ${n}`, 7, false) : 0), m.tab === 1 ? 'It casts its card’s spell (a fused card: all of them) and can take its shape' : 'Below 1% HP, each hit eats 1 food instead', PU_R.x + 10, PU_R.y + PU_R.h - 7, '#c8d0e0', 7, 'left', false, petInk);
    if (n > PU_VIS[m.tab]) petInk(`${m.scroll + 1}–${Math.min(n, m.scroll + PU_VIS[m.tab])} of ${n}`, PU_R.x + PU_R.w - 10, PU_R.y + PU_R.h - 7, '#9aa4b8', 7, 'right', false);
  }
  text(m.letGo ? 'Press L again to let it go · anything else keeps it' : m.tab === 2 ? 'Arrows move · Enter put 1 in, hold for more · X the whole stack · F feed · L let go · N / Esc close' : m.tab === 1 ? 'Arrows move · Enter / click: give it that card · F feed · N / Esc close' : m.tab >= 5 ? `${m.tab === 5 ? 'Spark' : m.tab === 6 ? 'Guard' : 'Star'} tree: opens at Lv ${m.tab * 50 - 150} · Enter one point · X as many as you can · N / Esc close` : m.tab === 4 ? 'Master tree: opens at Lv 75 · Enter / LEARN spends a point · N / Esc close' : m.tab === 3 ? 'Elder tree: a row opens at Lv 30, 45 and 60 · Enter / LEARN spends a point · N / Esc close' : 'Arrows choose · Enter / LEARN spends a point · F feed · N / Esc close', VW / 2, PU.y + PU.h + 10, '#ffe9d8', 7.5);
}
// what a skill can do right now
function petSkillState(P, key) {
  const K = PET_SKILLS[key], l = P.sk[key], max = l >= K.max, lvLock = !!K.lv && P.lv < K.lv, locked = (K.need && !l && (P.layerUses || 0) < K.need) || lvLock;
  return { K, l, max, locked, lvLock, can: !max && !locked && P.pts > 0 && !P.dead };
}
// under the Master tree's one row: how many of the 251 points are spent, tree by tree
function drawPetPoints(P) {
  const x = PU_R.x + 10, y = PU_TILE(3).y + 6, w = PU_R.w - 20, sum = L => L.reduce((n, k) => n + Math.min(PET_SKILLS[k].max, P.sk[k] || 0), 0), most = L => L.reduce((n, k) => n + PET_SKILLS[k].max, 0);
  petInk(`${sum(PET_ALL_KEYS)} of ${most(PET_ALL_KEYS)} skill points spent`, x + w / 2, y + 6, '#ffe9a8', 9, 'center');
  [['SKILLS', PET_KEYS, 0], ['ELDER', PET_KEYS2, 3], ['MASTER', PET_KEYS4, 4], ['SPARK', PET_KEYS5, 5], ['GUARD', PET_KEYS6, 6], ['STAR', PET_KEYS7, 7]].forEach(([s, L, t], i) => {
    const by = y + 21 + i * 13, k = sum(L) / most(L), col = PU_TABS[t].col;
    petInk(s, x + 6, by, col, 8, 'left'); ctx.fillStyle = '#160f09'; rrect(ctx, x + 66, by - 4, w - 124, 8, 3); ctx.fill();
    if (k > 0) { ctx.fillStyle = col; rrect(ctx, x + 67, by - 3, Math.max(4, (w - 126) * k), 6, 2); ctx.fill(); }
    petInk(`${sum(L)} / ${most(L)}`, x + w - 6, by, '#f4ecd8', 8, 'right');
  });
  petInk('1 point each level up to Lv 250, and one more at Lv 99', x + w / 2, y + 101, '#c8d0e0', 7.5, 'center', false);
}
// one tile of the grid: its socket, name and paw prints for its level, a pulsing + when a point can go here
function drawPetSkillTile(P, key, i, m, now) {
  const R = PU_TILE(i), { K, l, max, locked, lvLock, can } = petSkillState(P, key), [ic, col] = PET_SK_ICON[key], sel = m.cur === i;
  ctx.save(); if (sel) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = 5 * RES; }
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, sel ? '#3a4460' : puHover(R) ? '#503522' : '#422c1c'); g.addColorStop(1, '#24180f');
  ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill(); ctx.restore();
  ctx.strokeStyle = sel ? '#ffd860' : max ? goldFrameGrad(R.y, R.h) : '#4a5468'; ctx.lineWidth = sel ? 1.4 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
  puSocket(R.x + 20, R.y + R.h / 2, 14, ic, col, l > 0, locked);
  inkIn(R.w - 42, K.name, R.x + 37, R.y + 18, locked ? '#a0a8b8' : '#f4ecd8', K.name.length > 11 || textW(K.name, 8) > (can ? 48 : 64) ? 7 : 8, 'left', true, petInk);   // (smaller when the + would touch it)
  if (lvLock) petInk(`opens at Lv ${K.lv}`, R.x + 38, R.y + 34, '#b8c0d0', 7, 'left', false);   // an Elder row not open yet
  else if (locked) {   // the unlock progress instead of paw prints
    const k = Math.min(1, (P.layerUses || 0) / K.need); ctx.fillStyle = '#160f09'; rrect(ctx, R.x + 38, R.y + 31, 62, 4, 2); ctx.fill();
    ctx.fillStyle = PET_FORM.col; if (k > 0) { rrect(ctx, R.x + 38, R.y + 31, Math.max(3, 62 * k), 4, 2); ctx.fill(); }
  } else {   // (the row of paws is kept as one small picture: 200 outlines a frame on this page before, 2026-12-25)
    const paws = K.max === 10 ? () => { for (let p = 0; p < 10; p++) { ctx.fillStyle = p < l ? '#ffd25a' : '#5a6478'; ctx.fillRect(R.x + 39 + p * 6.4, R.y + 32, 5, 4); } } : () => { for (let p = 0; p < K.max; p++) pawPrint(R.x + 43 + p * 12, R.y + 34, 1.5, p < l, p < l ? '#ffd25a' : '#5a6478'); };
    if (!plStamp(`paws|${K.max}|${l}`, R.x + 38, R.y + 29, K.max === 10 ? 66 : K.max * 12 + 2, 10, 1, paws)) paws();
  }
  if (key === 'transform' && l && P.formOff) petInk('OFF', R.x + R.w - 7, R.y + R.h - 9, '#c8d0e0', 7, 'right');   // the switch is off
  else if (max) petInk('MAX', R.x + R.w - 7, R.y + R.h - 9, '#ffd25a', 7, 'right');
  else if (can) {
    const pk = 0.7 + 0.3 * Math.sin(now / 220); ctx.save(); ctx.globalAlpha = pk; ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(R.x + R.w - 10, R.y + 10, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    petInk('+', R.x + R.w - 10, R.y + 9.6, '#2a1404', 9, 'center');
  }
}
// the panel under the grid: what the chosen skill does now, what the next level adds, and LEARN
function drawPetSkillDetail(P, key, now) {
  const D = PU_DETAIL, { K, l, max, locked, lvLock, can } = petSkillState(P, key), [ic, col] = PET_SK_ICON[key];
  ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, D.x, D.y, D.w, D.h, 5); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(D.y, D.h); ctx.lineWidth = 1; rrect(ctx, D.x + 0.5, D.y + 0.5, D.w - 1, D.h - 1, 5); ctx.stroke();
  puSocket(D.x + 26, D.y + D.h / 2, 19, ic, col, l > 0, locked);
  const x = D.x + 54, tw = D.w - 54 - 80;
  drawPix(pixText(K.name, fontPx(11), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, D.y + 12, 'left');
  petInk(`Lv ${l} / ${K.max}`, D.x + D.w - 10, D.y + 12, '#c8d0e0', 7.5, 'right');
  const lines = [];
  if (lvLock) { lines.push([`Opens when it reaches Lv ${K.lv} (now Lv ${P.lv})`, '#c8d0e0']); lines.push([`It will: ${K.desc(1, P)}`, '#9aa4b8']); }
  else if (locked) lines.push([`Unlocks after ${K.need} Layers with it beside you: ${Math.min(K.need, P.layerUses || 0)} / ${K.need}`, '#c8d0e0']);
  else if (key === 'transform' && l) { lines.push([K.desc(l, P), '#c8d0e0']); lines.push(P.formOff ? ['OFF: it will not transform', '#c8d0e0'] : [P.formT > 0 ? `TRANSFORMED: ${Math.ceil(P.formT / 60000)} min left` : P.formCd > 0 ? `Resting: ready in ${Math.ceil(P.formCd / 60000)} min` : 'Ready: it may transform in any fight', '#ffa060']); }
  else { if (l) lines.push([`Now: ${K.desc(l, P)}`, '#c8d0e0']); if (!max) lines.push([`${l ? 'Next' : 'Learn it'}: ${K.desc(l + 1, P)}`, '#8fffb0']); }
  let y = D.y + 27;
  for (const [s, c] of lines) for (const t of wrap(s, tw, 7.5)) { petInk(t, x, y, c, 7.5, 'left', false); y += 10; }
  if (key === 'transform' && l) { popupButton({ ...PU_LEARN, label: P.formOff ? 'FORM: OFF' : 'FORM: ON', primary: !P.formOff, col: P.formOff ? '#9aa4b8' : '#ffa060' }, now); return; }   // the switch
  popupButton({ ...PU_LEARN, label: max ? 'MAXED' : locked ? 'LOCKED' : can ? 'LEARN' : P.dead ? 'REVIVE IT' : 'NO POINTS', primary: can, col: '#ffd860' }, now);
  if (K.max === 10 && can && Math.min(P.pts, K.max - l) > 1) popupButton({ ...PU_MANY, label: `+${Math.min(P.pts, K.max - l)}  [X]`, primary: false, col: '#ffcf3a' }, now);
}

// ---- the dog's needs: hunger, a fallen dog, feeding and reviving
// Hunger drains 1 point every 5 s while the dog is out; an empty bowl halves its bite and it slowly loses HP. Feed it
// from the PARTNER menu (or let Auto Feast do it). When it falls it stays down until you spend 20 food on reviving it.
const PET_HUNGER_MS = 5000, PET_REVIVE_FOOD = 20;
const plainFoods = pr => Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && (ITEMS[id].kind === 'crop' || ITEMS[id].kind === 'food'))
  .sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
const edibleCount = pr => Object.keys(pr.items || {}).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).reduce((t, id) => t + (pr.items[id] || 0), 0);
function payFood(pr, n) {
  if (edibleCount(pr) < n) return false;
  const ids = Object.keys(pr.items || {}).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
  for (const id of ids) { const k = Math.min(n, pr.items[id]); addItem(pr, id, -k); n -= k; if (!n) break; }
  return true;
}
function feedPet(game, auto, kind = 'pet') {
  const pr = game.profile, P = petOf(pr, kind); if (!P || P.dead) return false;
  if (P.hunger >= 100) { if (!auto) game.toast(`Your ${petWord(kind)} is full`, '#c9c1a8'); return false; }
  const id = plainFoods(pr)[0];
  if (!id) { if (!auto) game.toast('No food to give it — crops, bread or meat', '#ff8a8a'); return false; }
  addItem(pr, id, -1); P.hunger = Math.min(100, P.hunger + (ITEMS[id].hunger || 10));
  game.toast(`${auto ? 'Auto Feast: f' : 'F'}ed your ${petWord(kind)} ${ITEMS[id].name} · hunger ${Math.round(P.hunger)}/100`, '#ffd27a');
  return true;
}
function revivePet(game, kind = 'pet') {
  const pr = game.profile, P = petOf(pr, kind); if (!P || !P.dead) return;
  const have = edibleCount(pr);
  if (have < PET_REVIVE_FOOD) { game.toast(`Reviving your ${petWord(kind)} takes ${PET_REVIVE_FOOD} food — you have ${have}`, '#ff8a8a'); return; }
  let need = PET_REVIVE_FOOD;   // the cheapest food goes first
  const ids = Object.keys(pr.items).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
  for (const id of ids) { const k = Math.min(need, pr.items[id]); addItem(pr, id, -k); need -= k; if (!need) break; }
  P.dead = false; P.hunger = 100;
  game.toast(`Your ${petWord(kind)} is back on its feet!`, '#ffd27a'); game.save(); respawnDog(game, kind);
}
// once a second: hunger, starving, Auto Feast for the dog
let petFollowT = 0;
function petTick(game, w, dt) { if ((petFollowT -= dt) <= 0) { petFollowT = 500; petRefresh(game); } for (const k of petsOf(game.profile)) petTickOne(game, w, dt, k); }
function petTickOne(game, w, dt, kind) {
  const pr = game.profile, P = petOf(pr, kind); if (!P || P.dead) return;
  if (kind === 'drake' && !drakeHatched(P)) { boneTick(game, w, P); return; }
  if (P.formCd > 0) P.formCd -= dt;
  if (P.formT > 0 && (P.formT -= dt) <= 0) petRevert(game, w, P);
  if (P.windCd > 0) P.windCd -= dt;
  const d = petActor(w, kind); if (!d) return;
  P.hungerAcc = (P.hungerAcc || 0) + dt;
  const hungerMs = PET_HUNGER_MS / (1 - P.sk.light * 0.15);   // LIGHT EATER
  while (P.hungerAcc >= hungerMs) { P.hungerAcc -= hungerMs; P.hunger = Math.max(0, P.hunger - 1); }
  // TRANSFORMATION: now and again in a fight
  P.formRoll = (P.formRoll || 0) + dt;
  if (P.formRoll >= 1000) { P.formRoll = 0;
    if (P.sk.transform && !P.formOff && !(P.formT > 0) && !(P.formCd > 0) && !w.peaceful && nearestEnemy(w, d, 150) && Math.random() < PET_FORM.chance) petTransform(game, w, d, P); }
  // QUICK MEND: it heals itself every second
  if (P.sk.mend && d.hp < d.maxHp && !d.dying) d.hp = Math.min(d.maxHp, d.hp + d.maxHp * petMendPct(P.sk.mend) / 100 * (1 + (P.sk.warm || 0) * 0.1) * dt / 1000);
  // HEALING LICK: when you are hurt and it is beside you, it licks your wounds — more, and more often, each level
  const hl = P.sk.heal, owner = w.player;
  if (hl && (d.healT = (d.healT || 0) - dt) <= 0 && owner && !owner.dead && owner.hp < owner.maxHp * 0.9 && dist(d, owner) < 90) {
    d.healT = petHealSec(hl) * 1000;
    const amt = Math.round(owner.maxHp * petHealPct(hl) / 100 * (1 + (P.sk.warm || 0) * 0.1));
    heal(w, owner, amt, true);
    floatText(w, owner.x, owner.y - 46, `+${amt} ♥`, '#8fffb0', 8);
    for (let i = 0; i < 6; i++) w.particles.push({ x: d.x, y: d.y - 10, vx: (owner.x - d.x) * 2 + rand(-20, 20), vy: (owner.y - d.y) * 2 - 40 + rand(-20, 20), t: 0, life: 520, col: i % 2 ? '#ff9ab8' : '#8fffb0', size: 2, drag: 0.92 });
    w.rings.push({ x: owner.x, y: owner.y, r: 18, t: 0, col: '#8fffb0' });
  }
  // MOON HOWL (the Elder tree): in a fight, now and then a soft howl that slows the foes near it (not while in Beast Soul, which has its own)
  const mh = P.sk.howl;
  if (mh && !d.form && (d.moonT = (d.moonT == null ? petHowlSec(mh) * 1000 : d.moonT) - dt) <= 0) {
    const foes = enemiesOf(w, d).filter(o => !o.dead && dist(o, d) < 70);
    if (foes.length) {
      d.moonT = petHowlSec(mh) * 1000;
      for (const o of foes) if (o.status) o.status.slow = Math.max(o.status.slow || 0, 1500 + mh * 200);
      w.rings.push({ x: d.x, y: d.y, r: 40, t: 0, col: '#c8d8ff' });
      floatText(w, d.x, d.y - 38, '♪ awoo', '#e4ecff', 7);
    } else d.moonT = 500;
  }
  if (d.form && (d.howlT = (d.howlT || 0) - dt) <= 0) {   // Beast Soul: a howl that blasts the foes around it
    d.howlT = 2200;
    const foes = enemiesOf(w, d).filter(o => dist(o, d) < 60);
    if (foes.length) {
      w.rings.push({ x: d.x, y: d.y, r: 56, t: 0, col: PET_FORM.col }, { x: d.x, y: d.y, r: 34, t: -90, col: PET_FORM.mote });
      floatText(w, d.x, d.y - 40, 'HOWL!', PET_FORM.mote, 8);
      strike(w, d, d.x, d.y, 60, 60, { base: d.atk * 1.2, el: 'fire', spell: true, pop: 140, push: 70 });
    }
  }
  d.hungerMul = P.hunger <= 0 ? 0.5 : 1;   // an empty bowl: half bite…
  if (P.hunger <= 0 && !d.dying) d.hp = Math.max(1, d.hp - d.maxHp * 0.01 * dt / 1000);   // …and it slowly weakens
  P.feedT = (P.feedT || 0) + dt;
  if (P.feedT > 1000) { P.feedT = 0; const L = (pr.farmer && pr.farmer.sk && pr.farmer.sk.autoEat) || 0; if (L && P.hunger < autoEatAt(L)) feedPet(game, true, kind); }
}
// over the dog's head: just its HP as a small ring (green, red when low); hunger and level live on its HUD button
function drawPetBars(a, y) {
  if (a.netOf) { drawNetPetBars(a, y); return; }   // (a co-op friend's: netpets.js)
  if (a.heroPartner) { drawPartnerBars(a, y); return; }
  const P = window.GAME && petOf(GAME.profile, a.petKind); if (!P) return;
  if (a.form) drawBeastSoul(a, y);
  const cy = y - (a.h || 19) * (a.scale || 1) - 6, hp = Math.max(0, Math.min(1, a.hp / a.maxHp));
  drawMiniCapsule(a.x, cy - 3, 16, hp);   // (a small capsule like the other companions': world.js)
}
// BEAST SOUL, the hound's own Layer: an ember-orange ground glow, flickering flame tongues round its feet and paw-print
// motes drifting up
function drawBeastSoul(a, y) {
  const now = performance.now();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 22); g.addColorStop(0, `rgba(${PET_FORM.glow},0.5)`); g.addColorStop(1, `rgba(${PET_FORM.glow},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) {   // flame tongues
    const an = i / 6 * Math.PI * 2 + now / 600, fx = a.x + Math.cos(an) * 12, fy = a.y + Math.sin(an) * 4, hgt = 6 + 4 * Math.sin(now / 90 + i * 1.7);
    ctx.fillStyle = i % 2 ? PET_FORM.col : PET_FORM.mote; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.moveTo(fx - 2, fy); ctx.quadraticCurveTo(fx, fy - hgt * 1.3, fx + 2, fy); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {   // paw motes
    const k = ((now / 1600) + i / 4) % 1, px = Math.round(a.x - 10 + i * 7 + Math.sin(k * 6 + i) * 2), py = Math.round(a.y - 4 - k * 34);
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; ctx.fillStyle = PET_FORM.mote;
    ctx.fillRect(px, py, 2, 2); ctx.fillRect(px - 2, py - 2, 1, 1); ctx.fillRect(px, py - 3, 1, 1); ctx.fillRect(px + 2, py - 2, 1, 1);
  }
  ctx.restore();
}
// the dog sniffs out black holes: a violet paw arrow on the ground round the hero, pointing to the nearest open one
const HOLE_SNIFF_M = 100;   // how far away the hound can smell a black hole
function drawHoleCompass(w, now) {
  const P = window.GAME && petOf(GAME.profile); if (!P || P.dead || !w.caves || !w.actors.some(a => a.pet && !a.dead)) return;
  const p = w.player; let best = null, bd = Infinity;
  for (const c of w.caves) if (c.open) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = c; } }
  if (!best || bd < 170 || bd / T > HOLE_SNIFF_M) return;   // only within HOLE_SNIFF_M metres (and not once you are on top of it)
  // a bold violet arrow on a ring well clear of the hero (drawn over everyone), its tip nudging toward the hole, with
  // the distance on a dark pill beside it
  const an = Math.atan2(best.y - p.y, best.x - p.x), r = 46 + Math.sin(now / 260) * 3, cx0 = p.x, cy0 = p.y - 12;
  const ax = cx0 + Math.cos(an) * r, ay = cy0 + Math.sin(an) * r * 0.7, pulse = 0.8 + 0.2 * Math.sin(now / 200);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(an);
  ctx.shadowColor = '#b06bff'; ctx.shadowBlur = 6 * RES;
  const arrow = s => { ctx.beginPath(); ctx.moveTo(12 * s, 0); ctx.lineTo(-6 * s, -8 * s); ctx.lineTo(-2 * s, 0); ctx.lineTo(-6 * s, 8 * s); ctx.closePath(); };
  ctx.fillStyle = '#302014'; arrow(1.25); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = `rgba(200,140,255,${pulse})`; arrow(1); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-3, -5); ctx.lineTo(-1, -1); ctx.closePath(); ctx.fill();
  ctx.restore();
  const s = `🐾 black hole · ${Math.round(bd / T)} m`, tw = textW(s, 6) + 10, lx = ax, ly = ay + (Math.sin(an) > 0.3 ? 14 : -14);
  ctx.fillStyle = 'rgba(40,26,17,0.85)'; rrect(ctx, lx - tw / 2, ly - 5.5, tw, 11, 5.5); ctx.fill();
  ctx.strokeStyle = '#b06bff'; ctx.lineWidth = 0.8; rrect(ctx, lx - tw / 2 + 0.4, ly - 5.1, tw - 0.8, 10.2, 5.1); ctx.stroke();
  text(s, lx, ly + 0.3, '#ecd8ff', 6);
}

// the bone's 30 minutes: when they are up (out in the world, so the dog can walk up), the Pup comes, as fed crops bring it
function boneTick(game, w, P) {
  if (!P.boneAt) { P.boneAt = Date.now(); game.save(); }
  if (boneLeft(P) > 0 || !w || !w.player || game.scene !== 'world') return;
  P.grown = Math.max(P.grown || 0, DRAKE.stages[1].need);
  game.toast('A dog comes for the bone! A Pup joins you', '#ffd25a');
  respawnDog(game, 'drake');
  const d = petActor(w, 'drake'); if (d) w.rings.push({ x: d.x, y: d.y, r: 40, t: 0, col: '#ffd25a' }, { x: d.x, y: d.y, r: 24, t: -120, col: '#ffffff' });
  game.save();
}

// ---- the dog's own HUD button, left of the skill bar: a round gold socket with the hound in it, its HP as the outer
// ring and its hunger as the inner one, its level, the N key; greyed with REVIVE when it has fallen. Click: PARTNER.
// (yUp was VH - 66: the N key touched the level slot's violet ring, the user: "dog hud icon overlaps level card button 4", 2026-12-07)
const DOG_BTN = { x: 142, y: VH - 39, yUp: VH - 73, r: 14 };
// ONE PET BUTTON (2026-12-09, the user: "leave 1 pet icon and clicking it brings the menu where you can choose who to work on"):
// it sits in the first slot and shows the pet you last opened (pr.petLast; the first pet if that one is gone). With more pets:
// a count badge, the green dot when any of them has points, a small ! when another has fallen or is starving, and a click
// (or N) opens the PETS picker (type 'petpick', below)
const petLastOf = pr => { const L = petsOf(pr); return pr && L.includes(pr.petLast) ? pr.petLast : L[0]; };
function petHudMenu(pr) {
  const L = petsOf(pr); ppkReg();
  return L.length > 1 ? { type: 'petpick', cur: Math.max(0, L.indexOf(petLastOf(pr))) } : petMenu(L[0]);
}
function drawDogButton(game, now) { ppkReg(); const k = petLastOf(game.profile); if (k) drawPetButton(game, now, k, 0); }
// the pet's round portrait: clipped inside radius r - 3.5 around (x, y); greyed when it has fallen (the HUD button and the picker)
function petPortrait(P, kind, x, y, r) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.beginPath(); ctx.arc(x, y, r - 3.5, 0, Math.PI * 2); ctx.clip();
  if (P.dead) ctx.filter = 'grayscale(1) brightness(0.6)'; else if (kind === 'wolf') ctx.filter = WOLF_FILTER; else if (kind === 'drake' && drakeHatched(P)) ctx.filter = DRAKE.stages[drakeStage(P)].glow;
  // (a still portrait: it doesn't breathe)
  if (kind === 'drake' && !drakeHatched(P)) drawDrakeEgg(x, y, 0.62); else monsterPreview(DOG_SP, x - 10, y - 11, 20, 20, 0, 0, 'idle');
  ctx.restore();
}
// a pet that needs you: fallen, or starving (the Old Bone does not eat)
const petNeedsYou = P => P.dead || (P.hunger <= 0 && !(P.kind === 'drake' && !drakeHatched(P)));
function drawPetButton(game, now, kind, slot) {
  const pr = game.profile, P = petOf(pr, kind), w = game.world; if (!P || !w || game.menu) return;
  // (2026-11-27, the user: "pet and level card slot over lap": the level slot, lvslot.js, sits where this button was; with a level
  // card set, the button moves up above it, its N key clear of the slot's top edge)
  // (2026-12-09, the user: "make pet and number 4 lign up": in one row with the level slot, lvslot.js LV.hud, just left of it,
  // centred on it, whether or not a level card is set; where the slot is not drawn, the old place)
  const H = typeof LV !== 'undefined' && LV.hud && performance.now() - LV.hud.t < 500 ? LV.hud : null;
  const r = DOG_BTN.r, y = H ? H.y + H.s / 2 : DOG_BTN.y, x = H ? H.x - 7 - (r + 4) : DOG_BTN.x - slot * 40, d = petActor(w, kind), hp = P.dead ? 0 : d ? d.hp / d.maxHp : 1;
  const hov = Math.hypot(mouse.x - x, mouse.y - y) < r + 3;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4 * RES; ctx.shadowOffsetY = 1.5 * RES;
  const rim = ctx.createLinearGradient(0, y - r - 4, 0, y + r + 4); rim.addColorStop(0, '#fff2b8'); rim.addColorStop(0.5, '#e0a63a'); rim.addColorStop(1, '#8a5210');
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const well = ctx.createRadialGradient(x, y - 4, 2, x, y, r + 2); well.addColorStop(0, P.dead ? '#3a3440' : '#3a2a18'); well.addColorStop(1, '#0e0806');
  ctx.fillStyle = well; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
  // HP (outer) and hunger (inner) rings
  const ring = (rr, frac, col, wd) => { ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = wd; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    if (frac > 0) { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, frac)); ctx.stroke(); } };
  const bone = kind === 'drake' && !drakeHatched(P);
  if (bone) ring(r + 1, 1 - boneLeft(P) / BONE_MS, '#ffd25a', 2.2);   // (the Old Bone: one gold ring filling over its 30 minutes)
  else { ring(r + 1, hp, hp > 0.3 ? '#5ad84a' : '#ff5a4a', 2.2); ring(r - 2.2, P.hunger / 100, P.hunger > 30 ? '#ffb040' : '#ff6a3a', 1.6); }
  // the hound
  petPortrait(P, kind, x, y, r);
  if (P.dead) { text('REVIVE', x, y + 1, '#ff9a8a', 5.5); }
  // (the time left, on a dark strip across the bone's foot)
  if (bone) { const t = boneText(boneLeft(P)), tw = textW(t, 7) + 4; ctx.fillStyle = 'rgba(14,8,4,0.88)'; rrect(ctx, x - tw / 2, y + 2, tw, 9, 2); ctx.fill(); text(t, x, y + 6.6, '#ffe9a8', 7); }
  if (hov) { ctx.strokeStyle = `rgba(255,240,180,${0.6 + 0.3 * Math.sin(now / 200)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2); ctx.stroke(); }
  // level badge and key
  ctx.fillStyle = '#302014'; ctx.beginPath(); ctx.arc(x + r - 1, y - r + 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.8; ctx.stroke();
  text(String(P.lv), x + r - 1, y - r + 2.4, '#ffe9a8', 5);
  // points to spend (on any of your pets: the picker shows which)
  const all = petsOf(pr).map(k => petOf(pr, k));
  if (all.some(Q => Q.pts > 0)) { ctx.fillStyle = `rgba(143,255,176,${0.7 + 0.3 * Math.sin(now / 200)})`; ctx.beginPath(); ctx.arc(x - r + 1, y - r + 2, 2.5, 0, Math.PI * 2); ctx.fill(); }
  if (all.length > 1) {
    // how many pets you have, on a small plate in the level badge's colours (bottom right)
    const cs = String(all.length), cw = Math.max(9, textW(cs, 7) + 4), cx = x + r + 1, cy = y + r - 1;
    ctx.fillStyle = '#302014'; rrect(ctx, cx - cw / 2, cy - 4.5, cw, 9, 2.5); ctx.fill(); ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.8; rrect(ctx, cx - cw / 2 + 0.4, cy - 4.1, cw - 0.8, 8.2, 2.2); ctx.stroke();
    text(cs, cx, cy + 0.3, '#ffe9a8', 7);
    // another pet has fallen or is starving: a small, quiet ! at the bottom left (the picker says which)
    if (all.some(Q => Q !== P && petNeedsYou(Q))) {
      const wx = x - r - 1, wy = y + r - 1;
      ctx.fillStyle = '#302014'; ctx.beginPath(); ctx.arc(wx, wy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ff9a7a'; ctx.lineWidth = 0.8; ctx.stroke();
      text('!', wx, wy + 0.3, '#ffb09a', 7);
    }
  }
  if (!slot) keyGem('N', x - 4, y + r + 5);
  if (clicked(x - r - 4, y - r - 4, (r + 4) * 2, (r + 4) * 2)) game.openMenu(petHudMenu(pr));
}

// ---- THE PETS PICKER (2026-12-09, the user: "leave 1 pet icon and clicking it brings the menu where you can choose who to work
// on"): a small panel in the confirm popup's look (confirmask.js), one row per pet: its portrait, name, kind and level, HP and
// hunger bars, the green dot for points, and a note when it has fallen, is hungry, or is still a bone. W S / arrows and Enter,
// a click or tap on a row: that pet's page (and the HUD button shows it from then on). Esc, N, CLOSE or a click outside: closes.
// Test from the console (with two pets or more): GAME.openMenu(petHudMenu(GAME.profile))
const PPK_ROWH = 36;
function ppkBox(n) { const w = 320, h = 70 + n * PPK_ROWH; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2), w, h }; }
const ppkRow = (B, i) => ({ x: B.x + 16, y: B.y + 36 + i * PPK_ROWH, w: B.w - 32, h: PPK_ROWH - 3 });
const ppkClose = B => ({ x: VW / 2 - 49, y: B.y + B.h - 28, w: 98, h: 18, label: 'CLOSE [Esc]', col: '#c8d0de' });
const ppkKind = k => k === 'wolf' ? 'Wolf' : k === 'drake' ? 'Golden Dog' : 'Hound';
const ppkName = P => P.kind === 'drake' ? DRAKE.stages[drakeStage(P)].name : `${petEvo(P).name} ${ppkKind(P.kind)}`;
function updatePetPick(game, m) {
  const pr = game.profile, L = petsOf(pr);
  if (L.length < 2) { game.closeMenu(); if (L.length) game.openMenu(petMenu(L[0])); return; }
  const B = ppkBox(L.length), k = navInput(), C = ppkClose(B);
  m.cur = clamp(m.cur || 0, 0, L.length - 1);
  const go = i => { pr.petLast = L[i]; game.save(); game.closeMenu(); game.openMenu(petMenu(L[i])); };
  if (k.back || hit('KeyN') || clicked(C.x, C.y, C.w, C.h)) { game.closeMenu(); return; }
  if (k.u) m.cur = (m.cur + L.length - 1) % L.length;
  if (k.d) m.cur = (m.cur + 1) % L.length;
  // (the pointer over a row chooses it, so Enter after a hover opens what the eye sees)
  for (let i = 0; i < L.length; i++) {
    const R = ppkRow(B, i);
    if (puHover(R)) m.cur = i;
    if (clicked(R.x, R.y, R.w, R.h)) { go(i); return; }
  }
  if (k.ok) { go(m.cur); return; }
  if (mouse.click && !clicked(B.x, B.y, B.w, B.h)) game.closeMenu();
}
// a thin flat bar: dark track, the fill in its colour
function ppkBar(x, y, w, k, col) {
  ctx.fillStyle = '#160f09'; ctx.fillRect(x, y, w, 5);
  if (k > 0) { ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, Math.max(1, (w - 2) * Math.min(1, k)), 3); }
  ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 0.6; ctx.strokeRect(x + 0.3, y + 0.3, w - 0.6, 4.4);
}
function drawPetPick(game, m, now) {
  const pr = game.profile, L = petsOf(pr); if (L.length < 2) return;
  const B = ppkBox(L.length), w = game.world;
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle('PETS', VW / 2, B.y + 22, 12, now);
  L.forEach((kind, i) => {
    const P = petOf(pr, kind), R = ppkRow(B, i), on = i === m.cur, cy = R.y + R.h / 2;
    const d = petActor(w, kind), hp = P.dead ? 0 : d ? d.hp / d.maxHp : 1, bone = kind === 'drake' && !drakeHatched(P);
    ctx.fillStyle = on ? 'rgba(255,216,96,0.12)' : 'rgba(0,0,0,0.28)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd860' : '#6a5440'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke();
    // the portrait in a small gold-rimmed well, as on the HUD button
    const px = R.x + 18, pr2 = 14;
    ctx.fillStyle = '#8a5210'; ctx.beginPath(); ctx.arc(px, cy, pr2 - 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.dead ? '#2a2430' : '#1e140c'; ctx.beginPath(); ctx.arc(px, cy, pr2 - 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(px, cy, pr2 - 1, 0, Math.PI * 2); ctx.stroke();
    petPortrait(P, kind, px, cy, pr2);
    if (P.pts > 0) { ctx.fillStyle = `rgba(143,255,176,${0.7 + 0.3 * Math.sin(now / 200)})`; ctx.beginPath(); ctx.arc(px - pr2 + 3, cy - pr2 + 4, 2.5, 0, Math.PI * 2); ctx.fill(); }
    // name, then kind and level (and the points to spend)
    const tx = R.x + 38;
    petInk(ppkName(P), tx, cy - 6, on ? '#ffe9a8' : '#f0e6d2', 9);
    petInk(`${ppkKind(kind)} · Lv ${P.lv}${P.pts > 0 ? ` · ${P.pts} pt${P.pts > 1 ? 's' : ''}` : ''}`, tx, cy + 7, P.pts > 0 ? '#8fffb0' : '#f0e6d2', 7.5);
    // the right side: HP and hunger bars (the bone: its time), a note under them
    const bx = R.x + R.w - 70, bw = 62, lx = bx - 4;
    if (bone) {
      petInk('BONE', lx, cy - 7, '#ffd25a', 7, 'right'); ppkBar(bx, cy - 9.5, bw, 1 - boneLeft(P) / BONE_MS, '#ffd25a');
      petInk(`a dog comes in ${boneText(boneLeft(P))}`, R.x + R.w - 8, cy + 7, '#ffe9a8', 7, 'right');
    } else {
      petInk('HP', lx, cy - 9, '#f0e6d2', 7, 'right'); ppkBar(bx, cy - 11.5, bw, hp, hp > 0.3 ? '#5ad84a' : '#ff5a4a');
      petInk('FOOD', lx, cy - 1, '#f0e6d2', 7, 'right'); ppkBar(bx, cy - 3.5, bw, P.hunger / 100, P.hunger > 30 ? '#ffb040' : '#ff6a3a');
      const note = P.dead ? ['REVIVE', '#ff9a8a'] : P.hunger <= 0 ? ['starving', '#ff9a8a'] : P.hunger < 30 ? ['hungry', '#ffb060'] : null;
      if (note) petInk(note[0], R.x + R.w - 8, cy + 9, note[1], 7, 'right');
    }
  });
  popupButton(ppkClose(B), now);
  ctx.restore();
}
// (pet.js loads before main.js, where the menu tables live: they are filled in at the first use, from the HUD button and petHudMenu)
function ppkReg() {
  if (MAIN_MENU_UPDATE.petpick) return;
  MAIN_MENU_UPDATE.petpick = (g, m2, d) => updatePetPick(g, m2, d);
  MAIN_MENU_DRAW.petpick = (g, m2, t) => drawPetPick(g, m2, t);
}

// let a pet go: it leaves for good (its card goes back to your collection), and its place is free for another
function releasePet(game, kind) {
  const pr = game.profile, P = pr[kind]; if (!P) return; const w = game.world;
  if (w) for (const a of w.actors) if (a.pet && a.petKind === kind && a.owner === w.player) { a.remove = true; w.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: '#ffd27a' }); }
  delete pr[kind]; game.toast(`Your ${petWord(kind)} runs off into the Wilds. Farewell!`, '#ffd27a'); game.save();
  const left = petsOf(pr); game.closeMenu(); if (left.length) game.openMenu(petMenu(left[0]));
}
// a new pet only when there is room (three at most)
function petRoom(game) { const pr = game.profile; if (petsOf(pr).length < PET_MAX) return true; game.toast(`You already have ${PET_MAX} pets. Let one go first (N, then L)`, '#ff9a7a'); return false; }
