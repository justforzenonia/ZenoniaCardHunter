'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_15.js'] = 1;
// ==== js/rent.js ====
'use strict';
// RENT: Grandpa warned you. It begins only once Chapter I is complete (rentStoryOk, LIST2 decision 1). Every RENT.days in-game days (counted by pr.day in daynight.js) the rent falls due:
// 2500 G. While it is owed, the landlord waits at the first bridge out of Hearthvale, the next time you
// head out. Pay him there and you are square for another month. Can't (or won't) pay? He sets his MERCENARIES on
// you: while you are in the Wilds they keep finding you, a few at a time, scaled to your level and casting cards —
// until you go back to the bridge and pay. If they kill you they take a tenth of your gold (G4, was all of it) and leave — and come back
// RENT.back days later, again and again, until the rent is paid. Their sprite is a card too (species 'merc').
// After you turn him away he leaves the bridge and comes back every in-game hour (RENT.lordEvery) until you pay;
// once paid, the next rent is RENT.days days off as usual.
// THE THIRD RENT IS THE LAST (2026-11-19, the user): pay him three times and he hands you the deed. The house is yours, no rent
// ever again, and the landlord never comes back (pr.rent.owned).
// Saved on the profile as pr.rent = { due (day number), owed, hunted, back (the day they return, while away),
//   lordNext (in-game time, ms, when the landlord is back at the bridge), paid (times paid), owned }.

const RENT = { rob: 0.1, buyout: 3, gold: 2500, days: 3, back: 3, lordEvery: () => DAY.len / 24, landlord: { npc: '113', name: 'The Landlord' }, every: 40000, first: 8000, max: 3, pack: 2 };
const LANDLORD_PAY = [
  'Ah, my favourite tenant. The rent is due — 2500 G, if you please.',
  'Pleasure doing business. See you in three days… and not a day late.',
];
const LANDLORD_BROKE = [
  'Ah, my favourite tenant. The rent is due — 2500 G, if you please.',
  'What? You do not have it? Hmm. That is a shame.',
  'My mercenaries will hunt you down out there until you pay. I will be back here every hour — bring the gold to call them off.',
];

// LIST2 decision 1 (gentle, 2026-11-28): no rent at all until Chapter I (The Road West) is complete: story.ch has moved past
// it, or the story is over. Until then nothing is due, no landlord at the bridge and no mercenaries.
const rentStoryOk = pr => !!(pr && pr.story && (pr.story.ch >= 1 || pr.story.step === -2));
// a running rent from before (saved before Chapter I was done) is paused: nothing owed, no due day, the hunt and landlord called off.
// R.paused marks it, so the first frame after Chapter I starts a fresh RENT.days countdown. Paid-so-far (R.paid) is kept.
function rentPause(w, R) {
  if (R.owned || R.paused) return;
  Object.assign(R, { paused: true, owed: false, hunted: false, back: null, lordNext: null, due: null });
  for (const a of w.actors) if ((a.hunter || a.landlord) && !a.dead) a.remove = true;
}
function rentTick(game, w, dt) {
  const pr = game.profile; if (!pr || !pr.grandpa || game.scene !== 'world') return;   // the rent starts once Grandpa has told you
  if (!rentStoryOk(pr)) { if (pr.rent) rentPause(w, pr.rent); return; }
  const R = pr.rent || (pr.rent = { due: (pr.day || 0) + RENT.days, owed: false, hunted: false });
  if (R.owned) return;
  if (R.paused || R.due == null) { delete R.paused; R.due = (pr.day || 0) + RENT.days; game.save(); }
  if (R.paid == null) R.paid = Math.min(RENT.buyout, (pr.stats && pr.stats.rentPaid) || 0);   // (older saves: what they have paid so far)
  if (R.paid >= RENT.buyout && !R.owed) { rentOwned(game, w, R); return; }
  const day = pr.day || 0;
  if (!R.owed && R.due - day > RENT.days) R.due = day + RENT.days;   // (saves from when a month was 30 days)
  if (!R.owed && day >= R.due) {
    R.owed = true;
    game.toast(`RENT IS DUE: ${RENT.gold} G. The landlord waits at the bridge out of town`, '#ffb84a'); game.save();
  }
  // killed by the mercenaries: they take RENT.rob (10%) of your gold, rounded down, and go; back RENT.back days later (G4)
  const p = w.player;
  if (p.hunterHitT > 0) p.hunterHitT -= dt;
  if (R.hunted && p.dead && p.hunterHitT > 0 && !R.robbedNow) {
    R.robbedNow = true;
    const took = Math.floor((pr.gold || 0) * RENT.rob); pr.gold = (pr.gold || 0) - took; R.hunted = false; R.back = day + RENT.back;
    for (const a of w.actors) if (a.hunter && !a.dead) a.remove = true;
    game.toast(`The mercenaries beat you and took a tenth of your gold (−${took} G). They will be back in ${RENT.back} days unless the rent is paid`, '#ff6a6a'); game.save();
  }
  if (!p.dead) R.robbedNow = false;
  if (R.owed && R.back != null && day >= R.back) {
    R.back = null; R.hunted = true; w.huntT = RENT.first;
    game.toast("The landlord's mercenaries are back for the rent!", '#ff6a6a'); game.save();
  }
  if (R.owed && w.overworld && !w.interior) landlordTick(game, w);
  if (R.hunted && w.overworld && !w.interior && !inTown(w.player.x)) huntTick(game, w, dt);
}
// in-game time in ms since day 0
const gameNow = pr => (pr.day || 0) * DAY.len + (pr.clock || 0);
// the landlord at the bridgehead, where Grandpa stood (away for an in-game hour after you turn him away)
function landlordTick(game, w) {
  const pr = game.profile, B = firstBridge(); if (!B || game.menu) return;
  const R = pr.rent; if (!R || R.owned) return;   // (the house is yours: he never comes back)
  if (R.lordNext != null) {
    if (gameNow(pr) < R.lordNext) return;   // still away
    R.lordNext = null;
    game.toast(`The landlord is back at the bridge — he still wants his ${RENT.gold} G`, '#ffb84a'); game.save();
  }
  const p = w.player, bx = (B.x1 + 1) * T, by = B.y * T + 12;
  let L = w.actors.find(a => a.landlord);
  if (!L) {
    if (Math.abs(p.x - bx) > 360 || Math.abs(p.y - by) > 280) return;
    const at = findOpen(w, bx + 34, by);
    L = baseActor('npc', 2, at.x, at.y);
    Object.assign(L, { npc: RENT.landlord.npc, label: RENT.landlord.name, h: 26, home: { x: at.x, y: at.y }, ai: { t: 0, still: true }, landlord: true, marker: '#ffb84a' });
    w.actors.push(L);
  }
  const d = dist(L, p);
  if (d > 140) L.spoke = false;   // walk away and come back: he has his say again
  if (d > 64 || L.spoke) return;
  L.spoke = true; L.dir = dirTo(p.x - L.x, p.y - L.y);
  const pay = (pr.gold || 0) >= RENT.gold, lines = pay ? LANDLORD_PAY : LANDLORD_BROKE;
  const m = dialogMenu(RENT.landlord.name, lines[0], null); m.pages = lines.slice(1);
  m.onDone = () => {
    const R = pr.rent;
    if ((pr.gold || 0) >= RENT.gold) {
      pr.gold -= RENT.gold; R.owed = false; R.back = null; R.lordNext = null; R.due = (pr.day || 0) + RENT.days; bumpStat('rentPaid');
      if (R.hunted) { R.hunted = false; for (const a of w.actors) if (a.hunter && !a.dead) { a.remove = true; w.rings.push({ x: a.x, y: a.y, r: 18, t: 0, col: '#c9c1a8' }); } }
      L.leaveT = 1500; L.marker = null; R.paid = (R.paid || 0) + 1;
      if (R.paid >= RENT.buyout) rentOwned(game, w, R);
      else game.toast(`Rent paid: −${RENT.gold} G. Next rent in ${RENT.days} days${RENT.buyout - R.paid === 1 ? ' · one more and the house is yours' : ''}`, '#8fffb0');
    } else {
      if (!R.hunted && R.back == null) {   // (robbed already: they are coming back on their own)
        R.hunted = true; w.huntT = RENT.first;
        game.toast(`You could not pay ${RENT.gold} G — the landlord's MERCENARIES are hunting you! He will be back at the bridge in an hour`, '#ff6a6a');
      } else game.toast('The landlord stalks off — he will be back at the bridge in an hour', '#ffb84a');
      R.lordNext = gameNow(pr) + RENT.lordEvery();   // he leaves, and is back in an in-game hour
      L.leaveT = 1500; L.marker = null;
    }
    game.save();
  };
  game.openMenu(m);
}
// the deed: no more rent, no more landlord, the mercenaries called off
function rentOwned(game, w, R) {
  R.owned = true; R.owed = false; R.hunted = false; R.back = null; R.lordNext = null; R.due = null;
  for (const a of w.actors) if (a.hunter && !a.dead) a.remove = true;
  game.toast('The landlord hands you the deed: the house is yours now. No more rent, ever!', '#ffd23f'); game.save();
}
// he goes on his way once paid
function landlordFade(w, dt) {
  const L = w.actors.find(a => a.landlord && a.leaveT != null); if (!L) return;
  L.leaveT -= dt; L.alpha = Math.max(0, Math.min(1, L.leaveT / 1000)); if (L.leaveT <= 0) L.remove = true;
}
// the hunt: every so often a pack of mercenaries closes in from off-screen
function huntTick(game, w, dt) {
  w.huntT = (w.huntT ?? RENT.first) - dt;
  if (w.huntT > 0) return;
  w.huntT = RENT.every;
  const alive = w.actors.filter(a => a.hunter && !a.dead).length, p = w.player;
  const n = Math.min(RENT.pack, RENT.max - alive); if (n <= 0) return;
  for (let i = 0; i < n; i++) {
    const an = Math.random() * Math.PI * 2, at = findOpen(w, p.x + Math.cos(an) * 230, p.y + Math.sin(an) * 150);
    w.actors.push(makeMercenary(game.profile, p, at.x, at.y));
  }
  game.toast(alive ? 'More mercenaries are coming for the rent!' : "The landlord's mercenaries found you — pay the rent at the bridge to call them off!", '#ff8a6a');
}
// a mercenary scaled to the hero: about your HP, a bit under half your attack, your speed, and one of the cards
function makeMercenary(pr, p, x, y) {
  const lv = pr.lv || 1, tier = Math.max(0, Math.min(9, Math.floor(lv / 8)));
  const m = makeMonster('merc', tier, x, y);
  const pool = SPECIES_IDS.concat(ARCANA_CARDS).filter(id => id !== 'merc');
  Object.assign(m, {
    hunter: true, lvl: lv, maxHp: Math.round((p.maxHp || 120) * 1.1), atk: (p.atk || 10) * 0.45 + lv * 0.3, def: (p.def || 0) * 0.5 + lv * 0.3,
    spd: Math.max(70, (p.spd || 72) * 0.95), crit: 5, pal: 0, scale: 1,
    spell: cardSpell({ sp: Math.random() < 0.4 ? 'merc' : pick(pool), tier }),   // mercenaries fight with cards
    ai: { mode: 'hunt', t: rand(0, 600), tx: x, ty: y, cast: rand(1500, 3500) },
    home: { x, y },
  });
  m.hp = m.maxHp;
  return m;
}

;
// ==== js/titles.js ====
'use strict';
// TITLES: earned by playing, worn over the hero's head. Six tiers — the harder a title is to earn, the grander it looks:
//   COMMON     plain silver lettering
//   UNCOMMON   green lettering on a dark pill
//   RARE       a glowing sapphire plate with diamond studs
//   EPIC       an amethyst plate with a light sweeping across it and star studs, gently pulsing
//   LEGENDARY  a forged gold plate, gold lettering, golden wings and sparkles
//   MYTHIC     a prism plate whose rim runs through every colour, rainbow lettering, cosmic wings, a crown and
//              stars orbiting it
// Progress comes from the profile (level, cards, the hound, Layer mastery) and a few counters kept in pr.stats
// (bumpStat). pr.titles = { id: time earned }, pr.title = the one you wear. Y opens the TITLES screen. The title you wear
// also gives its passives (TITLE_PASSIVES): one per tier step, stronger the higher the tier.

const TITLE_TIERS = [
  { name: 'COMMON', col: '#d8dce4' }, { name: 'UNCOMMON', col: '#7aea8a' }, { name: 'RARE', col: '#6ac8ff' },
  { name: 'EPIC', col: '#c88aff' }, { name: 'LEGENDARY', col: '#ffd23f' }, { name: 'MYTHIC', col: '#ff8aff' },
];
const titleStat = (pr, k) => (pr.stats && pr.stats[k]) || 0;
const maxCardTier = pr => pr.cards.reduce((m, c) => Math.max(m, c.tier || 0), -1);
const cardsAtLeast = (pr, t) => pr.cards.filter(c => (c.tier || 0) >= t).length;
const partnerDays = pr => { const P = pr.partner; return P ? (P.fellOn || dayNo()) - (P.since || dayNo()) : 0; };
const layerMaxed = pr => Object.values(pr.layerM || {}).some(M => LAYER_SK_KEYS.every(k => k === 'army' || (M.sk[k] || 0) >= LAYER_SKILLS[k].max));   // (One Man Army, added 2026-12-07, is not needed: the title keeps its old meaning)
// [id, name, tier, what to do, progress (pr) → [have, need]]
const TITLE_LIST = [
  ['novice',      'Novice Hunter',        0, 'Reach level 12',                           pr => [pr.lv, 12]],
  ['squasher',    'Slime Squasher',       0, 'Defeat 400 monsters',                      pr => [titleStat(pr, 'kills'), 400]],
  ['greenthumb',  'Green Thumb',          0, 'Reach Farm Level 8',                       pr => [(pr.farmer && pr.farmer.lv) || 1, 8]],
  // (2026-12-20, farm idea 13: the Farmer's Blessing brings a title every 10 Farm Levels)
  ['harvestkeep', 'Harvest Keeper',       1, 'Reach Farm Level 20',                      pr => [(pr.farmer && pr.farmer.lv) || 1, 20]],
  ['masterfarm',  'Master Farmer',        2, 'Reach Farm Level 30',                      pr => [(pr.farmer && pr.farmer.lv) || 1, 30]],
  ['fieldlord',   'Lord of the Fields',   3, 'Reach Farm Level 40',                      pr => [(pr.farmer && pr.farmer.lv) || 1, 40]],
  ['petpal',      'Best Friend',          0, 'Raise your hound to level 10',             pr => [(pr.pet && pr.pet.lv) || 0, 10]],
  ['hunter',      'Monster Hunter',       1, 'Defeat 3,000 monsters',                    pr => [titleStat(pr, 'kills'), 3000]],
  ['collector',   'Card Collector',       1, 'Own 150 cards at once',                    pr => [pr.cards.length, 150]],
  ['tenant',      'Good Tenant',          1, 'Pay the rent 3 times (the house is yours)', pr => [titleStat(pr, 'rentPaid'), 3]],
  ['ironwall',    'Iron Wall',            1, 'Land 250 perfect parries',                 pr => [titleStat(pr, 'parries'), 250]],
  ['veteran',     'Veteran',              2, 'Reach level 45',                           pr => [pr.lv, 45]],
  ['voidwalker',  'Void Walker',          2, 'Defeat 25 black hole bosses',              pr => [titleStat(pr, 'holeBosses'), 25]],
  ['alchemist',   'Alchemist',            2, 'Fuse cards successfully 150 times',        pr => [titleStat(pr, 'fusions'), 150]],
  ['mercbane',    'Mercenary Bane',       2, "Defeat 200 of the landlord's mercenaries", pr => [titleStat(pr, 'mercs'), 200]],
  ['champion',    'Champion of the Wilds', 3, 'Defeat 25,000 monsters',                  pr => [titleStat(pr, 'kills'), 25000]],
  ['beastmaster', 'Beastmaster',          3, 'Raise your hound to level 60',             pr => [(pr.pet && pr.pet.lv) || 0, 60]],
  ['transcend',   'Transcendent',         3, 'Use your Layer 2,000 times',               pr => [titleStat(pr, 'layers'), 2000]],
  ['giantslayer', 'Giant Slayer',         3, 'Defeat 300 mini bosses',                   pr => [titleStat(pr, 'miniBosses'), 300]],
  ['legend',      'Legend Bearer',        4, 'Own 8 cards of rank SSS or higher at once', pr => [cardsAtLeast(pr, 8), 8]],   // (one lucky summon was enough before)
  ['abyss',       'Abyss Conqueror',      4, 'Defeat 150 black hole bosses',             pr => [titleStat(pr, 'holeBosses'), 150]],
  ['layermaster', 'Layer Master',         4, 'Max every skill of one Layer',             pr => [layerMaxed(pr) ? 1 : 0, 1]],
  ['living',      'Living Legend',        4, 'Reach level 85',                           pr => [pr.lv, 85]],
  ['chosen',      "Zenonia's Chosen",     5, 'Own 6 SSS+ cards at once',                 pr => [cardsAtLeast(pr, 9), 6]],
  ['godslayer',   'Godslayer',            5, 'Defeat 500 black hole bosses',             pr => [titleStat(pr, 'holeBosses'), 500]],
  ['eternal',     'The Eternal',          5, `Reach level ${MAX_LV}`,                      pr => [pr.lv, MAX_LV]],   // (2026-11-26: was 99; the level limit is now 100)
  ['trialmaster', 'Trial Master',         4, 'Clear 3 Trials of the Sun',                pr => [pr.trial ? pr.trial.tier - 1 : 0, 3]],
  ['angler',      'Master Angler',        3, 'Fill every page of the Fish Book',         pr => [pr.town ? Object.keys(pr.town.fish).length : 0, FISH.flat().length]],
  ['tablemaster', 'Master of the Table',  3, 'Beat all five at the Lantern Table',        pr => [pr.town ? Object.keys(pr.town.duels).length : 0, 5]],
  ['townfriend',  'Friend of the Four Towns', 4, 'Reach Renown 5 in all four towns',      pr => [[0, 1, 2, 3].filter(i => tlLevel(pr, i) >= 5).length, 4]],
  ['wakebreaker', 'Sleeper\'s Bane',      4, 'Finish The Purple Mitten',                  pr => [pr.frostCharm ? 1 : 0, 1]],
  ['gatebreaker', 'Gatebreaker',          3, 'Beat 40 evil NPCs in the Dark Court',       pr => [titleStat(pr, 'evils'), 40]],
  ['sworn',       'Sworn Companions',     2, 'Keep your partner alive for 10 days',       pr => [partnerDays(pr), 10]],
  ['sunbearer',   'Sunbearer',            5, 'Buy it at the Sigil Exchange',             pr => [pr.trial && pr.trial.bought.title ? 1 : 0, 1]],
].map(([id, name, tier, how, prog]) => ({ id, name, tier, how, prog }));
const TITLE_BY = Object.fromEntries(TITLE_LIST.map(t => [t.id, t]));
// Every title carries passives while you wear it: one per tier step (COMMON 1 … MYTHIC 6), and each at a strength
// that climbs with the tier (rank tier × 2, so a MYTHIC passive is as strong as an SSS+ card's)
const TITLE_PASSIVES = {
  novice: ['swift'], squasher: ['brutal'], greenthumb: ['regen'], petpal: ['hide'],
  hunter: ['brutal', 'crit'], collector: ['mana', 'evade'], tenant: ['barrier', 'regen'], ironwall: ['hide', 'thorns'],
  veteran: ['brutal', 'hide', 'crit'], voidwalker: ['evade', 'vamp', 'mana'], alchemist: ['mana', 'burst', 'barrier'], mercbane: ['crit', 'unstop', 'vamp'],
  champion: ['brutal', 'crit', 'frenzy', 'swift'], beastmaster: ['frenzy', 'hide', 'regen', 'thorns'], transcend: ['mana', 'barrier', 'last', 'swift'], giantslayer: ['brutal', 'unstop', 'last', 'crit'],
  legend: ['brutal', 'crit', 'vamp', 'hide', 'frenzy'], abyss: ['last', 'vamp', 'unstop', 'barrier', 'brutal'], layermaster: ['mana', 'frenzy', 'swift', 'crit', 'burst'], living: ['hide', 'regen', 'brutal', 'evade', 'barrier'],
  chosen: ['brutal', 'crit', 'vamp', 'hide', 'frenzy', 'swift'], godslayer: ['brutal', 'last', 'unstop', 'vamp', 'crit', 'barrier'], eternal: ['regen', 'hide', 'mana', 'evade', 'brutal', 'frenzy'],
  angler: ['regen', 'mana', 'evade', 'hide'], tablemaster: ['crit', 'burst', 'mana', 'evade'], townfriend: ['regen', 'hide', 'barrier', 'brutal', 'swift'],
  wakebreaker: ['hide', 'barrier', 'regen', 'brutal', 'crit'], sworn: ['hide', 'regen', 'barrier'], gatebreaker: ['brutal', 'evade', 'vamp', 'crit'],
  trialmaster: ['brutal', 'hide', 'crit', 'barrier', 'last'], sunbearer: ['brutal', 'crit', 'hide', 'vamp', 'barrier', 'regen'],
};
const titlePassiveList = t => (TITLE_PASSIVES[t.id] || []).map(id => ({ id, tier: Math.min(9, t.tier * 2), mul: 1, trait: null }));
// the worn title's passives (defs.js profileStats adds them to the hero's)
function titlePassives(pr) { const t = TITLE_BY[pr && pr.title]; return t && pr.titles && pr.titles[t.id] ? titlePassiveList(t) : []; }
const titlePassiveText = t => titlePassiveList(t).map(p => `${PASSIVES[p.id].name} ${PASSIVES[p.id].fmt(passiveValue(p.id, p.tier))}`);

function bumpStat(key, n = 1) {
  const pr = window.GAME && GAME.profile; if (!pr) return;
  pr.stats = pr.stats || {}; pr.stats[key] = (pr.stats[key] || 0) + n;
}
// once a second: any title newly earned is awarded (and worn, if it outranks the one you wear)
function titlesTick(game, dt) {
  const pr = game.profile; if (!pr || game.scene !== 'world') return;
  game.titleT = (game.titleT || 0) + dt; if (game.titleT < 1000) return; game.titleT = 0;
  pr.titles = pr.titles || {};
  for (const t of TITLE_LIST) {
    if (pr.titles[t.id]) continue;
    const [have, need] = t.prog(pr); if (have < need) continue;
    pr.titles[t.id] = Date.now();
    const cur = TITLE_BY[pr.title];
    if (!cur || t.tier >= cur.tier) { pr.title = t.id; game.refreshPlayer(); }
    (game.titleQ = game.titleQ || []).push(t.id);
    game.toast(`New title: ${t.name} (${TITLE_TIERS[t.tier].name}) — press Y to see your titles`, TITLE_TIERS[t.tier].col);
    game.save();
  }
}

// ---- the badge itself, centred on (cx, cy); s scales it
function drawTitleBadge(t, cx, cy, s, now) {
  const tier = t.tier, size = (6 + tier * 0.35) * s, tw = textW(t.name, size, true), w = tw + (10 + tier * 4) * s, h = (9 + tier * 0.8) * s, x = cx - w / 2, y = cy - h / 2;
  const hue = (now / 12) % 360, rain = k => `hsl(${(hue + k) % 360},100%,68%)`;
  ctx.save();
  if (tier >= 4) {   // wings behind the plate
    const R = w * 0.92;   // (drawWingPair hangs the wings R * 0.3 above y and R * 0.55 out: level them with the plate's ends)
    drawWingPair(cx, cy + R * 0.3 - h * 0.2, tier === 5 ? 'cosmic' : 'gold', h * (tier === 5 ? 2.4 : 2), R, now, 1, tier === 5);
  }
  if (tier === 0) { text(t.name, cx, cy, '#e8ecf4', size); ctx.restore(); return w; }
  // the plate
  const plate = [null, ['rgba(8,28,14,0.88)', 'rgba(8,28,14,0.88)'], ['#0c2a5a', '#2e1e13'], ['#3a1666', '#382518'], ['#3a2008', '#120802'], ['#2e1e13', '#08040e']][tier];
  ctx.shadowColor = tier === 5 ? rain(0) : TITLE_TIERS[tier].col; ctx.shadowBlur = (tier >= 2 ? 3 + tier * 1.5 : 0) * RES * (tier === 3 ? 0.8 + 0.4 * Math.sin(now / 300) : 1);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, plate[0]); g.addColorStop(1, plate[1]);
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(0.6, (0.6 + tier * 0.15) * s);
  if (tier === 5) { const rg = ctx.createLinearGradient(x, 0, x + w, 0); for (let i = 0; i <= 6; i++) rg.addColorStop(i / 6, rain(i * 60)); ctx.strokeStyle = rg; }
  else ctx.strokeStyle = tier === 4 ? goldFrameGrad(y, h) : TITLE_TIERS[tier].col;
  rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2 - 0.5); ctx.stroke();
  if (tier === 3 || tier === 5) {   // a light sweeping across
    ctx.save(); rrect(ctx, x, y, w, h, h / 2); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const sx = x - 20 * s + ((now / 1600) % 1.4) * (w + 40 * s), sw = ctx.createLinearGradient(sx, 0, sx + 16 * s, 0);
    sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.45)'); sw.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sw; ctx.fillRect(sx, y, 16 * s, h); ctx.restore();
  }
  // studs at the ends
  if (tier >= 2) {
    const stud = tier === 2 ? '◆' : tier === 3 ? '✦' : tier === 4 ? '❖' : '✸', sc = tier === 5 ? rain(180) : tier === 4 ? '#fff2b8' : TITLE_TIERS[tier].col;
    text(stud, x + 4 * s, cy + 0.2 * s, sc, size * 0.8); text(stud, x + w - 4 * s, cy + 0.2 * s, sc, size * 0.8);
  }
  // the lettering
  if (tier === 4) goldText(t.name, cx, cy + 0.3 * s, size, { glow: 'rgba(255,200,80,0.6)' });
  else if (tier === 5) drawPix(pixText(t.name, fontPx(size), 700, [rain(0), rain(120), rain(240)], '#1a0420'), cx, cy + 0.3 * s, 'center');
  else text(t.name, cx, cy + 0.3 * s, ['#e8ecf4', '#9affa8', '#bfe8ff', '#f0d8ff'][tier], size);
  // a crown and orbiting stars for MYTHIC, sparkles for LEGENDARY
  if (tier === 5) {
    text('♛', cx, y - 3.5 * s, '#ffe066', size * 1.2);
    for (let i = 0; i < 3; i++) { const an = now / 700 + i * 2.094; text('✦', cx + Math.cos(an) * (w / 2 + 4 * s), cy + Math.sin(an) * (h / 2 + 3 * s), rain(i * 120), size * 0.7); }
  }
  if (tier >= 4) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const k = ((now / 1300) + i / 5) % 1, sx = x + ((i * 37) % 100) / 100 * w, sy = y - 2 * s - k * 8 * s;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; ctx.fillStyle = tier === 5 ? rain(i * 72) : '#fff2b8'; ctx.fillRect(sx, sy, 1.2 * s, 1.2 * s); }
  }
  ctx.restore();
  return w;
}
// over the hero's head (world.js), above the buff tile
// a zone's big title (journey.js drawBanner) or LEVEL UP! stands where the hero's own name is: the name waits until it has gone
const bigTitleUp = () => typeof GAME !== 'undefined' && !!(GAME.levelFx || (GAME.banner && GAME.banner.kind === 'chapter'));
function drawHeroTitle(a, y, now) {
  const pr = window.GAME && GAME.profile, t = pr && TITLE_BY[pr.title];
  if (!t || !GAME.world || a !== GAME.world.player || bigTitleUp()) return;
  drawTitleBadge(t, a.x, y - (a.h || 28) * (a.scale || 1) - 24, 0.6, now);
}
// ---- a new title: it sweeps in big in the middle of the screen
function drawTitleFx(game, now) {
  if (!game.titleFx && game.titleQ && game.titleQ.length && !game.menu && !game.levelFx && !game.banner && !game.holeBanner) game.titleFx = { id: game.titleQ.shift(), t0: now };
  const F = game.titleFx; if (!F) return;
  const e = now - F.t0, D = 2600; if (e > D) { game.titleFx = null; return; }
  const t = TITLE_BY[F.id], k = Math.min(1, e / 350), out = Math.min(1, (D - e) / 400), pop = 1 + 0.12 * Math.max(0, 1 - e / 350);
  ctx.save(); ctx.globalAlpha = out;
  ctx.fillStyle = `rgba(6,4,14,${0.16 * k})`; ctx.fillRect(0, 0, VW, VH);   // (only a light veil: the world stays in view)
  goldText('NEW TITLE!', VW / 2, 120, 11 + t.tier, { glow: 'rgba(255,200,80,0.7)' });
  ctx.translate(VW / 2, 160); ctx.scale(pop * k, pop * k);
  drawTitleBadge(t, 0, 0, 1.6 + t.tier * 0.1, now);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = out * k;
  text(`${TITLE_TIERS[t.tier].name}  ·  ${t.how}`, VW / 2, 198, TITLE_TIERS[t.tier].col, 8);
  titlePassiveText(t).forEach((s, i) => text('✦ ' + s, VW / 2, 212 + i * 10, '#e8f0ff', 6.8));
  ctx.restore();
}

// ---- the inventory's TITLES tab: the list on the left page (tier colour, a mini badge, earned / progress), the
// chosen title in full on the right (its badge, how to earn it, progress, its passives, WEAR)
const TT_ROW = (m, i) => ({ x: PAGE_L.x + 12, y: 96 + (i - m.scroll) * 22, w: PAGE_L.w - 24, h: 20 }), TT_ROWS = 9;
const TT_WEAR = () => ({ x: PAGE_R.x + PAGE_R.w / 2 - 40, y: 288, w: 80, h: 18 });   // (a function: titles.js loads before inventory.js defines PAGE_R)
function wearTitle(game, t) {
  const pr = game.profile;
  if (!(pr.titles && pr.titles[t.id])) { game.toast(`Not earned yet — ${t.how}`, '#c9c1a8'); return; }
  pr.title = pr.title === t.id ? null : t.id; game.save(); game.refreshPlayer();
  game.toast(pr.title ? `Now wearing: ${t.name}` : 'Title taken off', TITLE_TIERS[t.tier].col);
}
function updateTitlesTab(game, m) {
  const k = navInput(), n = TITLE_LIST.length;
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
  m.cur = clamp(m.cur, 0, n - 1);
  if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + TT_ROWS) m.scroll = m.cur - TT_ROWS + 1;
  for (let i = m.scroll; i < Math.min(n, m.scroll + TT_ROWS); i++) { const R = TT_ROW(m, i); if (clicked(R.x, R.y, R.w, R.h)) m.cur = i; }
  const W = TT_WEAR();
  if (k.ok || clicked(W.x, W.y, W.w, W.h)) wearTitle(game, TITLE_LIST[m.cur]);
  if (hit('KeyY')) game.openMenu(titlesMenu());
}
function drawTitlesPage(game, m, now) {
  const pr = game.profile, got = pr.titles || {}, n = TITLE_LIST.length;
  pageHeader('TITLES', PAGE_L);
  ink(`${Object.keys(got).length} / ${n} earned`, PAGE_L.x + PAGE_L.w / 2, 89, INK_SOFT, 7, 'center', false);
  for (let i = m.scroll; i < Math.min(n, m.scroll + TT_ROWS); i++) {
    const t = TITLE_LIST[i], R = TT_ROW(m, i), have = !!got[t.id], sel = m.cur === i, on = pr.title === t.id, col = TITLE_TIERS[t.tier].col;
    ctx.fillStyle = sel ? 'rgba(255,240,200,0.6)' : on ? 'rgba(255,236,190,0.45)' : 'rgba(160,120,70,0.16)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = 'rgba(120,70,20,0.7)'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke(); }
    ctx.fillStyle = col; rrect(ctx, R.x + 3, R.y + 3, 3, R.h - 6, 1.5); ctx.fill();   // the tier's colour
    ctx.save(); ctx.beginPath(); ctx.rect(R.x + 8, R.y, 150, R.h); ctx.clip(); if (!have) { ctx.globalAlpha = 0.5; ctx.filter = 'grayscale(1)'; }
    drawTitleBadge(t, R.x + 80, R.y + R.h / 2, Math.min(0.8, 0.62 + t.tier * 0.03), have ? now : 0); ctx.restore();
    if (have) ink(on ? '✔ wearing' : '✔ earned', R.x + R.w - 6, R.y + R.h / 2 + 0.3, on ? '#2a7a2a' : '#5a7a3a', 6.4, 'right');
    else { const [hv, need] = t.prog(pr); ink(`${Math.floor(Math.min(1, hv / need) * 100)}%`, R.x + R.w - 6, R.y + R.h / 2 + 0.3, INK_SOFT, 6.4, 'right', false); }
  }
  if (n > TT_ROWS) ink(`↑↓ ${m.scroll + 1}–${Math.min(n, m.scroll + TT_ROWS)} of ${n}`, PAGE_L.x + PAGE_L.w / 2, 300, INK_SOFT, 6.4, 'center', false);
}
function drawTitleDetailPage(game, m, now) {
  const pr = game.profile, t = TITLE_LIST[m.cur], have = !!(pr.titles && pr.titles[t.id]), on = pr.title === t.id, col = TITLE_TIERS[t.tier].col, P = PAGE_R, cx = P.x + P.w / 2;
  pageHeader(TITLE_TIERS[t.tier].name, P);
  ctx.save(); ctx.beginPath(); ctx.rect(P.x + 4, 86, P.w - 8, 60); ctx.clip(); if (!have) { ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(1)'; }
  drawTitleBadge(t, cx, 118, 1.35, now); ctx.restore();
  ink(t.how, cx, 158, INK, 8, 'center');
  const [hv, need] = t.prog(pr), k = have ? 1 : Math.min(1, hv / need);
  ctx.fillStyle = 'rgba(120,80,30,0.25)'; rrect(ctx, P.x + 40, 168, P.w - 80, 8, 4); ctx.fill();
  ctx.fillStyle = have ? '#5aa04a' : col; if (k > 0) { rrect(ctx, P.x + 40, 168, Math.max(8, (P.w - 80) * k), 8, 4); ctx.fill(); }
  ink(have ? 'EARNED' : `${Math.min(hv, need).toLocaleString()} / ${need.toLocaleString()}`, cx, 184, have ? '#2a7a2a' : INK_SOFT, 7, 'center');
  const pv = titlePassiveText(t);
  ink(`${pv.length} passive${pv.length === 1 ? '' : 's'} while worn`, cx, 200, '#8a5a10', 7.5, 'center');
  pv.forEach((s, i) => ink('◆ ' + s, P.x + 24, 214 + i * 11, INK, 6.8, 'left', false));
  const B = TT_WEAR(), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = !have ? 'rgba(120,100,80,0.4)' : on ? '#3a8a3a' : hov ? '#b07a2a' : '#8a5a1a'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
  text(!have ? '🔒 LOCKED' : on ? 'TAKE OFF' : 'WEAR', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#ffffff', 7.5);
}
// ---- the TITLES screen (Y): every title, grandest at the bottom; Enter wears the chosen one (again takes it off)
function titlesMenu() { return { type: 'titles', cur: 0, scroll: 0 }; }
const TM = { x: 60, y: 24, w: 520, h: 318, rowH: 25, rows: 9 };
const tmRow = (m, i) => ({ x: TM.x + 12, y: TM.y + 46 + (i - m.scroll) * TM.rowH, w: TM.w - 24, h: TM.rowH - 3 });
function updateTitlesMenu(game, m) {
  const pr = game.profile, k = navInput(), n = TITLE_LIST.length;
  if (k.back || hit('KeyY')) { game.closeMenu(); return; }
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
  if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + TM.rows) m.scroll = m.cur - TM.rows + 1;
  let act = k.ok;
  for (let i = m.scroll; i < Math.min(n, m.scroll + TM.rows); i++) { const R = tmRow(m, i); if (clicked(R.x, R.y, R.w, R.h)) { act = m.cur === i; m.cur = i; } }
  if (!act) return;
  const t = TITLE_LIST[m.cur];
  if (!(pr.titles && pr.titles[t.id])) { game.toast(`Not earned yet — ${t.how}`, '#c9c1a8'); return; }
  pr.title = pr.title === t.id ? null : t.id; game.save(); game.refreshPlayer();
  game.toast(pr.title ? `Now wearing: ${t.name}` : 'Title taken off', TITLE_TIERS[t.tier].col);
}
function drawTitlesMenu(game, m, now) {
  const pr = game.profile, got = pr.titles || {}, n = TITLE_LIST.length;
  ctx.fillStyle = 'rgba(6,4,14,0.78)'; ctx.fillRect(0, 0, VW, VH);
  zOpen(true);
  goldText('TITLES', VW / 2, TM.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  text(`${Object.keys(got).length} / ${n} earned  ·  the harder a title is to earn, the grander it looks`, VW / 2, TM.y + 32, '#c9c1a8', 6.5);
  for (let i = m.scroll; i < Math.min(n, m.scroll + TM.rows); i++) {
    const t = TITLE_LIST[i], R = tmRow(m, i), have = !!got[t.id], sel = m.cur === i, on = pr.title === t.id, [hv, need] = t.prog(pr);
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.16)' : 'rgba(0,0,0,0.25)'; rrect(ctx, R.x, R.y, R.w, R.h, 6); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd23f' : hexA(TITLE_TIERS[t.tier].col, 0.35); ctx.lineWidth = sel ? 1.2 : 0.8; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 6); ctx.stroke();
    // the badge (greyed while locked)
    ctx.save(); if (!have) { ctx.globalAlpha = 0.45; ctx.filter = 'grayscale(1)'; }
    ctx.beginPath(); ctx.rect(R.x + 2, R.y - 6, 176, R.h + 10); ctx.clip();
    drawTitleBadge(t, R.x + 90, R.y + R.h / 2, 0.95, have ? now : 0); ctx.restore();
    text(TITLE_TIERS[t.tier].name, R.x + 196, R.y + 7, TITLE_TIERS[t.tier].col, 5.8, 'left');
    text(t.how, R.x + 196, R.y + 16, have ? '#e8e2cf' : '#9a917c', 6.4, 'left');
    if (have) {
      ctx.fillStyle = on ? '#3a8a3a' : 'rgba(90,70,40,0.8)'; rrect(ctx, R.x + R.w - 62, R.y + 4, 56, 14, 5); ctx.fill();
      text(on ? '✔ WEARING' : 'WEAR', R.x + R.w - 34, R.y + 11.3, '#ffffff', 6.4);
    } else {   // the progress
      const k2 = Math.min(1, hv / need);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, R.x + R.w - 92, R.y + 8, 86, 6, 3); ctx.fill();
      ctx.fillStyle = TITLE_TIERS[t.tier].col; if (k2 > 0) { rrect(ctx, R.x + R.w - 92, R.y + 8, Math.max(6, 86 * k2), 6, 3); ctx.fill(); }
      text(`${Math.min(hv, need).toLocaleString()} / ${need.toLocaleString()}`, R.x + R.w - 49, R.y + 18.5, '#9a917c', 5.4);
    }
  }
  // the chosen title's passives
  const ct = TITLE_LIST[m.cur], pv = titlePassiveText(ct), tc = TITLE_TIERS[ct.tier].col;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, TM.x + 12, TM.y + TM.h - 34, TM.w - 24, 29, 5); ctx.fill();
  ctx.strokeStyle = hexA(tc, 0.5); ctx.lineWidth = 0.8; rrect(ctx, TM.x + 12.5, TM.y + TM.h - 33.5, TM.w - 25, 28, 5); ctx.stroke();
  text(`${ct.name} · ${pv.length} passive${pv.length === 1 ? '' : 's'} while worn:`, TM.x + 20, TM.y + TM.h - 28 - bigG() * 2.6, tc, 5.8, 'left');
  text(pv.slice(0, 3).join('  ·  '), TM.x + 20, TM.y + TM.h - 19.5, '#e8e2cf', 5.6, 'left');   // (two lines of three)
  if (pv.length > 3) text(pv.slice(3).join('  ·  '), TM.x + 20, TM.y + TM.h - 11 + bigG() * 2.6, '#e8e2cf', 5.6, 'left');
  text('↑↓ choose · Enter / click: wear or take off · Y or Esc: close', VW / 2, TM.y + TM.h + 10, '#9a917c', 6.5);
}

;
// ==== js/safepoints.js ====
'use strict';
// SAFE POINTS: a glowing waystone at the far (western) end of every zone — the deepest area before the next zone.
// Touch one and it is yours (pr.safePts[zone]). Inside its ring you are safe: monsters are pushed out and you slowly
// heal. Back home, the WAYSTONE beside your front door opens TRAVEL: pick any safe point you have found (or
// Hearthvale) and you are there at once.

const SAFE = { r: 58, touch: 24, heal: 0.03 };
const SAFE_COLS = ['#7aea8a', '#9fb0ff', '#ff8a4a', '#9fe8ff', '#ffd27a', '#ff9ab8'];
// where each zone's safe point stands (worked out once per world): a reachable open spot in the western half of
// the zone's westernmost area
function safePoints(w) {
  if (w.safePts) return w.safePts;
  w.safePts = ZONES.map((Z, z) => {
    const regs = REGIONS.filter(r => r.zone === z); if (!regs.length) return null;
    const R = regs.reduce((a, b) => (b.ox < a.ox ? b : a)), r = rng(WORLD_SEED * 7 + z * 131);
    for (let i = 0; i < 400; i++) {
      const x = (R.ox + 3 + r() * Math.max(2, R.w * 0.45)) * T, y = (R.oy + 3 + r() * Math.max(2, R.h - 6)) * T;
      // (2026-12-21: never inside a side room, a camp, cache, ruin or Alpha's den: the Dusk Woods stone stood in a den)
      if (mapReach(w.map, x, y) && !(typeof pocketAt === 'function' && pocketAt(R, x, y)) && !(typeof opBoxAt === 'function' && opBoxAt(R, x, y)) && !w.blocked(x, y) && !mapSolidAt(w.map, x, y - 12) && !mapSolidAt(w.map, x + 14, y) && !mapSolidAt(w.map, x - 14, y)) return { z, x, y };
    }
    const c = findOpen(w, (R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T); return { z, x: c.x, y: c.y };
  });
  return w.safePts;
}
// the waystone by your front door
const waystonePos = w => w.waystone || (w.waystone = findOpen(w, HOME_DOOR.x + TOWN_OX + 46, HOME_DOOR.y + TOWN_OY + 22));
// every travel stone: Hearthvale's, then the one in front of each outpost house (town: its number)
const homeStones = w => w.homeStones || (w.homeStones = [{ ...waystonePos(w), town: null }, ...OUTPOSTS.map(O => ({ ...findOpen(w, O.stone.x, O.stone.y), town: O.i }))]);
const nearWaystone = w => w.overworld && !w.interior && homeStones(w).some(H => Math.hypot(w.player.x - H.x, w.player.y - H.y) < 26);
// (2026-12-21, the user: "teleporter seems hard to understand", then BUILD IT on option A) every stop is now called a WAYSTONE and is
// named by the place it stands in, as the area banner names it (Haru's Haven, Pinewood Trail), not "Travel Point · area 5"
function placeOf(x) {
  const R = typeof regionIndexAt === 'function' ? REGIONS[regionIndexAt(x)] : null;
  if (!R) return { name: '', stage: '' };
  if (R.zone < 0) return { name: areaLabel(R), stage: '' };
  const s = areaStage(R); return { name: areaName(R), stage: `area ${s.i} of ${s.n}` };
}
// a found safe point you stand by: Enter opens TRAVEL there too (before, only the town and goddess waystones did)
const nearSafeStone = (w, pr) => w.overworld && !w.interior && w.player && safePoints(w).some(S => S && pr && pr.safePts && pr.safePts[S.z] && Math.hypot(w.player.x - S.x, w.player.y - S.y) < 26);

// after a fall sends you home: once you have touched a safe point, say that the waystone by the door takes you back to it
function wakeHint(game) {
  const pr = game.profile, n = pr && pr.safePts ? Object.keys(pr.safePts).length : 0;
  if (n) game.toast(`The waystone by your door (Enter) opens TRAVEL: go back to any waystone you have found`, '#9fe8ff');
}
function safeTick(game, w, dt) {
  if (!w.overworld || w.interior) return;
  const pr = game.profile, p = w.player; pr.safePts = pr.safePts || {}; pr.townStones = pr.townStones || {};
  for (const H of homeStones(w)) if (H.town != null && !pr.townStones[H.town] && Math.hypot(p.x - H.x, p.y - H.y) < SAFE.touch) {   // an outpost's stone: found
    pr.townStones[H.town] = true; game.save();
    w.rings.push({ x: H.x, y: H.y, r: 50, t: 0, col: '#ffd27a' }, { x: H.x, y: H.y, r: 30, t: -120, col: '#ffffff' });
    game.toast(`WAYSTONE found: ${OUTPOSTS[H.town].name}. Open TRAVEL at any waystone to come back`, '#ffd27a');
  }
  for (const S of safePoints(w)) {
    if (!S || Math.abs(S.x - p.x) > 700) continue;
    const d = Math.hypot(p.x - S.x, p.y - S.y);
    if (d < SAFE.touch && !pr.safePts[S.z]) {   // found it
      pr.safePts[S.z] = true; game.save();
      w.rings.push({ x: S.x, y: S.y, r: 50, t: 0, col: SAFE_COLS[S.z % 6] }, { x: S.x, y: S.y, r: 30, t: -120, col: '#ffffff' });
      game.toast(`WAYSTONE found: ${placeOf(S.x).name}, the ${ZONES[S.z].name}'s safe point. Open TRAVEL at any waystone to come back`, SAFE_COLS[S.z % 6]);
    }
    // the ring keeps monsters out and mends you
    for (const m of w.actors) {
      if (m.kind !== 'monster' || m.ally || m.dead || m.boss) continue;
      const dx = m.x - S.x, dy = m.y - S.y, md = Math.hypot(dx, dy * 1.4);
      if (md < SAFE.r) { const k = (SAFE.r - md) * 0.25 + 1; m.x += dx / (md || 1) * k; m.y += dy / (md || 1) * k; }
    }
    if (d < SAFE.r && !p.dead) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * SAFE.heal * dt / 1000); if (p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * SAFE.heal * dt / 1000); }
  }
}
// a floating Z card (the card back) over a rune ring; found ones blaze in their zone's colour, unfound ones are grey. Shrines keep a crystal
const SHRINE_SEAL = { r: 10, k: 0.27, cy: 0.485 };   // its size on the ground, and the emblem's circle on the card back (radius as a share of its width, centre height)
// (2026-11-30: face, a picture for the card's front instead of the card back: a travel point shows its goddess's card, goddessvisit.js)
function drawWaystone(x, y, col, lit, now, label, sub, face, tag) {
  const bob = Math.sin(now / 500) * 2;
  ctx.save();
  const card = label !== 'SHRINE', cy = y - 20 + bob;
  // (the card waystones float on their own: no glow, ring or shadow under them, 2026-11-20, the user: "remove ring from bottom of card")
  if (!card) {
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 2, x, y, SAFE.r); g.addColorStop(0, hexA(col, lit ? 0.35 : 0.12)); g.addColorStop(1, hexA(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, SAFE.r, SAFE.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(col, lit ? 0.75 : 0.3); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x, y, SAFE.r * 0.6, SAFE.r * 0.27, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + now / 2400; ctx.fillStyle = hexA(col, lit ? 0.9 : 0.35); ctx.fillRect(x + Math.cos(an) * SAFE.r * 0.6 - 1, y + Math.sin(an) * SAFE.r * 0.27 - 1, 2, 2); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (card) {
    const W = 28, H = 39, turn = 0.88 + 0.12 * Math.cos(now / 900), tilt = Math.sin(now / 1300) * 0.05, im = img(CARD_BACK);   // it sways gently and never turns its back
    ctx.save(); ctx.translate(x, y - 28 + bob); ctx.rotate(tilt); ctx.scale(turn, 1); ctx.imageSmoothingEnabled = true;
    if (lit) { ctx.shadowColor = col; ctx.shadowBlur = (5 + 2 * Math.sin(now / 400)) * RES; } else ctx.filter = 'grayscale(1) brightness(0.65)';
    if (face) face(W, H); else if (im && im.complete) ctx.drawImage(im, -W / 2, -H / 2, W, H);
    ctx.restore();
  } else {
  // the shrine is the cards' back emblem: the ringed Z from the middle of the card back, cut out as a round seal (2026-11-20, the user:
  // "make the shrine into a circle with a Z in the middle", then "use the back cover of the cards for shrine circle")
  const r = SHRINE_SEAL.r, zy = cy - 2, im = img(CARD_BACK);
  if (im && im.complete && im.naturalWidth) {
    const W0 = im.naturalWidth, H0 = im.naturalHeight, sr = W0 * SHRINE_SEAL.k, sx = W0 * 0.5 - sr, sy = H0 * SHRINE_SEAL.cy - sr;
    ctx.save(); ctx.beginPath(); ctx.arc(x, zy, r, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = true;
    if (lit) { ctx.shadowColor = col; ctx.shadowBlur = (5 + 2 * Math.sin(now / 400)) * RES; } else ctx.filter = 'grayscale(1) brightness(0.65)';
    ctx.drawImage(im, sx, sy, sr * 2, sr * 2, x - r, zy - r, r * 2, r * 2); ctx.restore();
    ctx.strokeStyle = lit ? 'rgba(255,240,200,0.9)' : '#9a9aa8'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, zy, r - 0.4, 0, Math.PI * 2); ctx.stroke();
  }
  }
  if (lit) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const k = ((now / 1400) + i / 4) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = col; ctx.fillRect(x - 6 + i * 4, cy + 8 - k * 26, 1.5, 1.5); } }
  ctx.restore();
  worldTag(sub ? [[label, lit ? '#ffffff' : '#c8c8d0', 7.5], [sub, lit ? col : '#c8c8d0', 7]] : [[label, lit ? '#ffffff' : '#c8c8d0', 7]], x + (tag ? tag.dx : 0), (tag ? y + tag.dy : y - (card ? 61 : 48)) + bob);   // (on a soft pill: hud.js worldTag; tag: beside the card instead, in a goddess haven)
}
function drawSafePoints(w, now, items) {
  if (!w.overworld || w.interior) return;
  const pr = window.GAME && GAME.profile, got = (pr && pr.safePts) || {}, p = w.player;
  for (const S of safePoints(w)) {
    if (!S || Math.abs(S.x - p.x) > 420 || Math.abs(S.y - p.y) > 300) continue;
    const col = SAFE_COLS[S.z % 6], lit = !!got[S.z];
    items.push({ y: S.y, draw: () => {
      drawWaystone(S.x, S.y, col, lit, now, 'WAYSTONE', lit ? `${placeOf(S.x).name} · safe point` : 'touch it to add it to TRAVEL');
      if (lit && Math.hypot(p.x - S.x, p.y - S.y) < 26) text('Enter: Travel', S.x, S.y + 12, '#ffe9a8', 7);
    } });
  }
  const stones = (pr && pr.townStones) || {};
  for (const H of homeStones(w)) {
    if (Math.abs(H.x - p.x) > 420 || Math.abs(H.y - p.y) > 300) continue;
    const lit = H.town == null || !!stones[H.town];
    items.push({ y: H.y, draw: () => {
      drawWaystone(H.x, H.y, '#ffd27a', lit, now, 'WAYSTONE', H.town == null ? 'Hearthvale · travel anywhere' : lit ? OUTPOSTS[H.town].name : 'touch it to add it to TRAVEL');
      if (Math.hypot(p.x - H.x, p.y - H.y) < 26) text('Enter: Travel', H.x, H.y + 12, '#ffe9a8', 7);
    } });
  }
}

// ---- TRAVEL (from the Waystone at home): Hearthvale, then every zone's safe point
function travelMenu() { return { type: 'travel', cur: 0, scroll: 0 }; }
function travelRows(game) {
  const pr = game.profile, got = pr.safePts || {}, stones = pr.townStones || {};
  return [{ draw: HOUSE_ROW, name: 'Hearthvale · your front door', sub: 'Home, the farm and the town', right: 'GO', rightCol: '#8fffb0', dest: null },
    ...OUTPOSTS.map(O => stones[O.i] ? { icon: ITEM2_BASE + 941, name: `${O.name} · Waystone`, sub: ownsTownHome(pr, O.i) ? 'your house and its farm' : `house for sale · ${fmtG(O.price)}`, right: 'GO', rightCol: '#ffd27a', dest: { town: O.i } }
      : { icon: ITEM2_BASE + 1042, name: `${O.name}`, sub: `${OUTPOST_TOWNS[O.i].where || `The town past the ${ZONES[O.i].name}`} — touch its waystone to unlock`, right: '—', rightCol: '#7a7468', dim: true, locked: 'Not found yet — reach that town and touch its waystone' }),
    ...ZONES.map((Z, z) => got[z] ? { icon: ITEM2_BASE + 940, name: `${Z.name} · Safe Point`, sub: `${Z.desc} · at the far end of the zone`, right: 'GO', rightCol: SAFE_COLS[z % 6], dest: { z } }
      : { icon: ITEM2_BASE + 1042, name: `${Z.name}`, sub: 'Find the safe point at the far west end of this zone to unlock it', right: '—', rightCol: '#7a7468', dim: true, locked: 'Not found yet — walk to the far west end of that zone' })];
}
function updateTravel(game, m) {
  const rows = travelRows(game), nav = panelNav(m, rows.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok) return;
  const r = rows[m.cur]; if (r.locked) { game.toast(r.locked, '#c9c1a8'); return; }
  if (leadingBlocks(game)) return;
  game.closeMenu(); travelTo(game, r.dest);
}
function drawTravel(game, m, now) {
  panelMenu(m, { title: 'TRAVEL', rows: travelRows(game), info: 'Safe points glow at the far end of each zone — touch one to add it here', keys: '↑↓ choose · Enter: travel · Esc: close' }, now);
}
// dest: null (Hearthvale), { z } (a zone's safe point) or { town } (an outpost's waystone)
function travelTo(game, dest) {
  if (typeof dest === 'number') dest = { z: dest };   // (older callers)
  game.goTown('home');
  const w = game.world, p = w.player;
  const at = !dest ? null : dest.town != null ? homeStones(w).find(H => H.town === dest.town) : safePoints(w)[dest.z];
  if (dest && !at) return;
  if (at) {
    p.x = at.x; p.y = at.y + 14; p.vx = p.vy = 0;
    for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-20, 20); a.y = p.y + 10; }
    w.region = regionIndexAt(p.x); w.name = regionName(w.region);
  }
  const col = !dest ? '#ffd27a' : dest.town != null ? '#ffd27a' : SAFE_COLS[dest.z % 6];
  w.rings.push({ x: p.x, y: p.y, r: 34, t: 0, col }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
  game.toast(!dest ? 'Travelled home to Hearthvale' : dest.town != null ? `Travelled to ${OUTPOSTS[dest.town].name}` : `Travelled to ${placeOf(at.x).name}, the ${ZONES[dest.z].name}'s safe point`, col);
}

;
// ==== js/dojo.js ====
'use strict';
// THE DOJO: a hall on the north street of Hearthvale, between the General Store and the Card Hall. Inside, the
// DOJO MASTER (the monk) takes on anyone who asks. Beat him in his own dojo and he teaches you his SPIRIT CANNON —
// a card found nowhere else (pr.dojoWon). It is a sparring match: he never finishes you off (you are held at 1 HP),
// and if you are beaten he sends you back to train. He scales to you, and fights with the Spirit Cannon himself.

const DOJO = { npc: '115', label: 'Dojo Master', place: 'Dojo', card: 'spiritcannon', rematchGold: 300, ring: 74 };
// FIVE DOJOS: Hearthvale's, then one in each town along the road, each only open once you have beaten the one before.
// Every master past the first also fights with a Guardian's kit (bosses.js). The last teaches KI (chi.js). pr.dojos[i].
const DOJOS = [
  { ...DOJO, lv: 1, hp: 5, atk: 0.55, def: 0.6, minHp: 0, minAtk: 0, kit: null, gold: 0, town: 'Hearthvale' },
  { npc: '106', label: 'Master Rowan', lv: 15, hp: 7, atk: 0.7, def: 0.7, minHp: 2000, minAtk: 30, kit: 'rootcaller', gold: 2000, town: 'Mossbrook', say: 'Roots first, hunter. Stand where I cannot move you.' },
  { npc: '118', label: 'Mistress Yue', lv: 30, hp: 9, atk: 0.85, def: 0.8, minHp: 6000, minAtk: 60, kit: 'unseen', gold: 6000, town: 'Duskhollow', say: 'If you can see me, I have already decided to let you.' },
  { npc: '121', label: 'Iron Sage Bo', lv: 45, hp: 12, atk: 1, def: 0.9, minHp: 14000, minAtk: 90, kit: 'molten', gold: 15000, town: 'Cloudhold', say: 'Stand in the fire or step out of it. Either way, you will learn.' },
  { npc: '103', label: 'The Last Grandmaster', lv: 60, hp: 16, atk: 1.2, def: 1, minHp: 30000, minAtk: 130, kit: 'sovereign', gold: 40000, town: 'Frostmere', say: 'Four masters sent you. Show me what they left in you.' },
  { npc: '110', label: 'Sand Sage Oro', lv: 70, hp: 19, atk: 1.3, def: 1.05, minHp: 42000, minAtk: 160, kit: 'molten', gold: 60000, town: 'Mirage Springs', say: 'The Grandmaster taught you Ki. The desert will teach you patience. Few want that lesson.' },   // (after the Grandmaster: a master beyond the five, in the desert's oasis town)
];
const DOJO_KI = 4;   // (the Last Grandmaster teaches Ki and closes the old road; the Sand Sage comes after)
const dojoOf = w => DOJOS[(w.door && w.door.dojoI) || 0];
const dojoBeaten = (pr, i) => i === 0 ? !!pr.dojoWon : !!(pr.dojos && pr.dojos[i]);
// the hall itself, laid out like the user's dojo picture but built from the game's own interior tiles and furniture
// (tileset 100, object bank 100): a plaster-and-stone back wall hung with shields and swords, a golden shrine with
// candles in the middle of it, weapon racks and armour stands either side, warm plank floor, a straw sparring mat
// in the middle (the ring sits on it), tall plants in the corners, lantern stands down the sides. 24 x 20 tiles;
// you come in at the bottom middle.
function buildDojoHall() {
  const W = 24, H = 20, M = blankMap(W, H, 100, 25);
  for (let i = 0; i < W * H; i++) { M.ground[i] = 0; M.solid[i] = 1; }   // all void (black, solid) to start
  for (let x = 1; x < W - 1; x++) { setTile(M, x, 1, x % 2 ? 9 : 8, 1); setTile(M, x, 2, x % 2 ? 19 : 18, 1); }   // the back wall
  for (let y = 3; y < H - 1; y++) for (let x = 1; x < W - 1; x++) setTile(M, x, y, 24, 0);                       // smooth plank floor
  for (const x of [11, 12]) setTile(M, x, H - 1, 24, 0);                                                         // the doorway
  const mx0 = 6, mx1 = 17, my0 = 7, my1 = 15;                                                                    // the straw mat (nine tiles)
  for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
    const col = x === mx0 ? 0 : x === mx1 ? 2 : 1, row = y === my0 ? 0 : y === my1 ? 2 : 1;
    setTile(M, x, y, 43 + row * 3 + col, 0);
  }
  // furniture: [frame, centre x, bottom y, solid] (bank 100); placed by its own size so it stands on that spot
  const put = (fi, cx, by, solid = 1) => {
    const r = objRec('100', fi); if (!r) return;
    M.objB.push([100, fi, Math.round(cx - r[4] - r[2] / 2), Math.round(by - r[5] - r[3]), solid]);
    if (solid) for (let x = Math.floor((cx - r[2] * 0.3) / T); x <= Math.floor((cx + r[2] * 0.3) / T); x++) {   // its footprint is solid
      const ty = Math.floor((by - 4) / T); if (M.solid[ty * W + x] === 0) { M.solid[ty * W + x] = 1; M.ground[ty * W + x] |= 1 << 8; }
    }
  };
  const C = W * T / 2, wallY = 3 * T;                    // the hall's middle, the foot of the back wall
  put(55, C, wallY + 30);                                 // the golden shrine
  put(40, C - 30, wallY + 18); put(41, C + 30, wallY + 18);   // its candles
  for (const s of [-1, 1]) {
    put(5, C + s * 70, wallY + 24);                       // weapon racks
    put(4, C + s * 100, wallY + 24);                      // spear baskets
    put(3, C + s * 128, wallY + 24);                      // armour stands
    put(45, C + s * 166, wallY + 34);                     // tall plants in the back corners
    put(45, C + s * 166, (H - 1) * T - 2);                // ... and the front ones
    for (const y of [7, 11, 15]) put(38, C + s * 170, y * T + 10);   // lantern stands down the sides
  }
  // hung on the wall (not solid): shields and swords
  for (const [fi, dx] of [[9, -150], [6, -112], [0, -40], [0, 40], [6, 112], [9, 150]]) {
    const r = objRec('100', fi); if (r) M.objB.push([100, fi, Math.round(C + dx - r[4] - r[2] / 2), Math.round(30 - r[5] - r[3] / 2), 0]);
  }
  const entry = [C, (H - 1) * T + 8];
  Object.assign(M, { name: 'Dojo', entry, spawn: entry, ring: [C, ((my0 + my1 + 1) / 2) * T] });
  floodReach(M, Math.floor(entry[0] / T), Math.floor(entry[1] / T));
  return M;
}
MAPS.dojo_hall = buildDojoHall();
// walking in: the Dojo is its own instance — a sparring ring in the middle of the hall, the master waiting in it
// (facing the door), and you can fight here (main.js: the Dojo is not a safe house)
function setupDojoRoom(game, w, master) {
  const M = MAPS[w.door.key], cx = M.w * T / 2, cy = M.h * T / 2;
  let at = M.ring ? { x: M.ring[0], y: M.ring[1] } : { x: cx, y: cy }, bd = M.ring ? 0 : 1e9;   // the ring's spot, or the reachable floor tile nearest the hall's middle
  for (let i = 0; i < M.w * M.h && bd > 0; i++) {
    if (!M.reach[i]) continue;
    const x = (i % M.w) * T + 8, y = Math.floor(i / M.w) * T + 12, d = Math.hypot(x - cx, y - cy);
    if (d < bd) { bd = d; at = { x, y }; }
  }
  w.dojoRoom = true; w.name = 'Dojo'; w.dojoRing = at;
  Object.assign(master, { x: at.x, y: at.y, dir: 2, home: { ...at }, marker: '#ffd27a' });
  w.spellName = { str: `${w.door.place.toUpperCase()} — THE MASTER AWAITS`, keep: true, col: '#ffd27a', t: 2200, team: 0, big: true };
  const Dj = dojoOf(w), I = DOJOS.indexOf(Dj); master.line = Dj.say || master.line;
  game.toast(I === 0 ? (game.profile.dojoWon ? 'The Dojo Master waits in the ring — spar again for gold (Enter to challenge)' : 'The Dojo Master waits in the ring — beat him to learn the SPIRIT CANNON (Enter to challenge)') : `${Dj.label} waits in the ring (Enter to challenge)`, '#ffd27a');
}
// the sparring ring on the floor: a gold circle with a taijitu-style split, brighter while you fight
function drawDojoRing(w, now) {
  if (!w.dojoRoom || !w.dojoRing) return;
  drawBossFx(w, now);   // a master's hazards
  const { x, y } = w.dojoRing, R = DOJO.ring, on = !!w.dojo, pulse = 0.6 + 0.4 * Math.sin(now / 400);
  ctx.save();
  ctx.fillStyle = on ? 'rgba(255,120,60,0.10)' : 'rgba(255,210,120,0.08)'; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = on ? `rgba(255,140,80,${0.5 + 0.4 * pulse})` : 'rgba(255,210,120,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, R - 6, R * 0.5 - 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - R + 6, y); ctx.bezierCurveTo(x - R / 3, y - R * 0.3, x + R / 3, y + R * 0.3, x + R - 6, y); ctx.stroke();
  ctx.restore();
}
function startDojoFight(game) {
  const w = game.world; if (!w || !w.interior || w.dojo) return;
  const p = w.player, pr = game.profile, keeper = w.actors.find(a => a.role === 'dojo'), Dj = dojoOf(w), I = DOJOS.indexOf(Dj);
  if (I > 0 && !dojoBeaten(pr, I - 1)) { game.openDialog(Dj.label, `Not yet. The master in ${DOJOS[I - 1].town} has not sent you. Beat that dojo first.`, null); return; }
  if ((pr.lv || 1) < Dj.lv) { game.openDialog(Dj.label, `You are not ready. Come back at level ${Dj.lv}.`, null); return; }
  const at = keeper ? { x: keeper.x, y: keeper.y } : { x: p.x, y: p.y - 60 };
  if (keeper) keeper.remove = true;
  const lv = pr.lv || 1, tier = Math.min(9, Math.floor(lv / 10));
  const m = baseActor('monster', 1, at.x, at.y);
  Object.assign(m, {
    sp: 'n' + Dj.npc, npcBody: true, dojoMaster: true, tier, plist: [], passives: {}, smart: true, label: Dj.label,
    // scaled to the hero in front of them: enough HP to take a real fight's worth of your blows, and each landed hit a
    // set share of your health, however strong you have grown
    maxHp: Math.round(Math.max((p.maxHp || 150) * Dj.hp, (p.atk || 10) * (45 + I * 30), Dj.minHp)), atk: Math.max((p.atk || 10) * Dj.atk + lv * 0.5, Dj.minAtk, (p.maxHp || 150) * (0.05 + I * 0.015) * (1 + (p.def || 0) * 0.04)), def: (p.def || 0) * Dj.def + lv * 0.4, crit: 10,
    spd: 96 + I * 8, h: 26, heavy: true, boss: true, pal: 0, scale: 1.2,
    ai: { t: 500, cast: 3000, chain: 0, bow: DOJO_AI.bowMs },
    spell: cardSpell({ sp: DOJO.card, tier }), home: { x: at.x, y: at.y },
  });
  m.hp = m.maxHp;
  if (Dj.kit) { giveKit(m, Dj.kit); m.label = Dj.label; }
  w.actors.push(m); w.peaceful = false; w.dojo = { master: m, at, stats: {} };
  p.dojoGuard = true;   // a sparring match: you are never taken below 1 HP here
  w.spellName = { str: `${Dj.label.toUpperCase()} — FIGHT!`, keep: true, col: '#ffd27a', t: 1800, team: 0, big: true };
  game.toast(`${Dj.label} bows… then attacks! Watch for the Spirit Cannon — block or parry it`, '#ffd27a');
}
function endDojoFight(game, w, won) {
  const pr = game.profile, p = w.player, D2 = w.dojo, Dj = dojoOf(w), I = DOJOS.indexOf(Dj); if (!D2) return;
  const m = D2.master; m.remove = true; m.hazards = [];
  for (const a of w.actors) if (a.kitAdd === m.id) a.remove = true;   // his saplings go with him
  w.dojo = null; w.peaceful = true; p.dojoGuard = false;
  const k = baseActor('npc', 2, D2.at.x, D2.at.y);   // he stands back up, ready to talk
  Object.assign(k, { npc: Dj.npc, label: Dj.label, role: 'dojo', line: Dj.say, h: 26, home: { ...D2.at }, ai: { t: 0, still: true } });
  w.actors.push(k);
  if (!won) {
    p.hp = Math.max(p.hp, p.maxHp * 0.3); p.state = 'free';
    const S = D2.stats || {}, top = ['counter', 'cannon', 'rush'].filter(k => S[k]).sort((a, b) => S[b] - S[a])[0];
    const dm = dialogMenu(Dj.label, 'Hm. A good try. Rest, eat well, and come back when you are ready.', null);
    if (top) dm.pages = [DOJO_HINTS[top]];
    game.openMenu(dm);
    return;
  }
  w.rings.push({ x: m.x, y: m.y, r: 50, t: 0, col: '#9fe8ff' }, { x: m.x, y: m.y, r: 30, t: -120, col: '#ffffff' });
  if (I > 0) {
    const first = !dojoBeaten(pr, I), gold = first ? Dj.gold : Math.round(Dj.gold * 0.15); (pr.dojos = pr.dojos || {})[I] = true;
    pr.gold = (pr.gold || 0) + gold;
    if (first) game.pickup({ kind: 'card', item: rwCard(ZONES[I - 1].mobs.filter(id => D.monsters[id]), Math.min(9, ZONES[I - 1].ranks[1] + 1)) });
    if (first && I === DOJO_KI) {
      chiUnlock(game);
      const dm = dialogMenu(Dj.label, 'Every master before me taught your hands. I will teach what moves them.', null);
      dm.pages = ['This is KI. Land your blows and it gathers in you. A perfect parry gathers it faster.', 'When the gauge passes the mark, press X. Everything you gathered leaves you at once, and your hits stay heavy for a while after.', 'There is nothing more I can teach. Go.'];
      game.openMenu(dm);
    } else game.openDialog(Dj.label, first ? `Well fought. ${gold} G, and a card from my own deck. The next dojo is yours to try.` : `Again! ${gold} G for the lesson.`, null);
  } else if (!pr.dojoWon) {
    pr.dojoWon = true;
    const c = makeCard(DOJO.card, Math.min(9, Math.max(2, Math.floor((pr.lv || 1) / 10))));
    game.pickup({ kind: 'card', item: c, force: true });
    game.openDialog(DOJO.label, 'Ha! You beat me fair and square. Take my SPIRIT CANNON: gather your spirit, then let it all go at once. Nobody else will ever teach you this.', null);
  } else if (!(typeof dojoCannon === 'function' ? dojoCannon(pr) : pr.cards.some(c => c.sp === DOJO.card))) {
    // (2026-12-19, tester: "I sold/lost the Spirit Cannon and can't get it back") a rematch won without the cannon in your cards
    // or Storage: the Dojo Master teaches it again (same rank rule as the first win), instead of the rematch gold
    const c = makeCard(DOJO.card, Math.min(9, Math.max(2, Math.floor((pr.lv || 1) / 10))));
    game.pickup({ kind: 'card', item: c, force: true });
    game.openDialog(DOJO.label, 'Again you win! But where is my cannon? Lost it on the road? Hm. Watch closely, then: gather your spirit, and let it all go at once. SPIRIT CANNON is yours again.', null);
  } else {
    pr.gold = (pr.gold || 0) + DOJO.rematchGold;
    game.openDialog(DOJO.label, `Again you win! Here, ${DOJO.rematchGold} G for the lesson. My cannon you already have.`, null);
  }
  if (typeof bumpStat === 'function') bumpStat('dojoWins');
  game.save();
}
// HOW A MASTER FIGHTS: never idle. They always know where you are, close the distance in a burst when you back off,
// strike in three-hit chains, and call the Spirit Cannon. Stand and hit them for too long and they COUNTER: they vanish
// from your blows, reappear behind you and knock you away. Faster and shorter pauses at each dojo.
const DOJO_AI = { rushFrom: 70, rushCd: 2200, rushSpd: 3.2, rushMs: 320, chain: 3, chainGap: 300, rest: 550, counterHits: 4, counterCd: 5000, cast: [5500, 7500], tellMs: 420, rushTellMs: 260, bowMs: 1100 };
// after a lost match, the master tells you what beat you most (stats kept in dojoAI)
const DOJO_HINTS = {
  counter: 'You kept swinging into my counter. After three hits, watch for the gold "!": raise your guard (hold L) or step aside.',
  cannon: 'My Spirit Cannon found you again and again. When I gather it, hold L to block, or dash through it at the last moment.',
  rush: 'You backed away, and I closed the gap every time. Stay close, or dash aside when you see me crouch and kick up dust.',
};
function dojoAI(world, m, dt) {
  const ai = m.ai, p = world.player, I = DOJOS.indexOf(dojoOf(world)); if (!p || p.dead) return;
  const quick = 1 - I * 0.08;   // each dojo's master rests less
  if (ai.bow > 0) {   // the opening bow: a calm beat before the match, facing you
    if (!ai.bowed) { ai.bowed = true; floatText(world, m.x, m.y - 40, 'bows', '#e8dcc0', 8); }
    ai.bow -= dt; m.vx = m.vy = 0; m.dir = dirTo(p.x - m.x, p.y - m.y); setAnim(m, 'idle', true); return;
  }
  ai.t -= dt; ai.cast -= dt; ai.rush = (ai.rush || 0) - dt; ai.counter = (ai.counter || 0) - dt; ai.hitT = (ai.hitT || 0) - dt;
  if (ai.hp != null && m.hp < ai.hp) { ai.hits = (ai.hits || 0) + 1; ai.hitT = 1500; } ai.hp = m.hp; if (ai.hitT <= 0) ai.hits = 0;
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1; m.dir = dirTo(dx, dy);
  if (m.windup) { m.windup.t -= dt; m.vx = m.vy = 0; setAnim(m, 'idle', true); if (m.windup.t <= 0) { const sp = m.windup.sp; m.windup = null; m.parryEaseT = 1500; castSpell(world, m, sp, 0); } return; }
  const St = (world.dojo && world.dojo.stats) || {};   // (what the master did to you, for the hint after a loss)
  if (ai.tell > 0) {   // the counter's warning: the master stops, a gold "!" over them, gold motes rising; then gone and behind you
    ai.tell -= dt; m.vx = m.vy = 0; setAnim(m, 'idle', true);
    if (Math.random() < 0.4) world.particles.push({ x: m.x + rand(-8, 8), y: m.y - rand(6, 30), vx: 0, vy: -20, t: 0, life: 260, col: '#ffd27a', size: 1.5 });
    if (ai.tell > 0) return;
    const n = DV[p.dir] || [1, 0], at = findOpen(world, p.x - n[0] * 26, p.y - n[1] * 18); world.rings.push({ x: m.x, y: m.y, r: 26, t: 0, col: '#ffd27a' });
    m.x = at.x; m.y = at.y; floatText(world, m.x, m.y - 40, 'COUNTER!', '#ffd27a', 10); world.shake = Math.max(world.shake || 0, 1.5);
    St.counter = (St.counter || 0) + 1; dealDamage(world, m, p, { base: m.atk * 1.3, push: 170 }); ai.t = 260; return;
  }
  if ((ai.hits || 0) >= DOJO_AI.counterHits && ai.counter <= 0) {   // the counter: a fair warning first (block, or step aside)
    ai.counter = DOJO_AI.counterCd * quick; ai.hits = 0; ai.tell = DOJO_AI.tellMs; m.invuln = DOJO_AI.tellMs + 500;
    floatText(world, m.x, m.y - 40, '!', '#ffd27a', 12); world.rings.push({ x: m.x, y: m.y, r: 30, t: 0, col: '#ffd27a' }); return;
  }
  if (ai.rushTell > 0) {   // the rush's warning: a crouch and a puff of dust at their feet
    ai.rushTell -= dt; m.vx = m.vy = 0; setAnim(m, 'idle', true);
    if (Math.random() < 0.5) world.particles.push({ x: m.x + rand(-6, 6), y: m.y - 2, vx: rand(-25, 25), vy: rand(-12, -4), t: 0, life: 300, col: '#d8c8a0', size: 1.5 });
    if (ai.rushTell <= 0) { ai.dash = DOJO_AI.rushMs; St.rush = (St.rush || 0) + 1; }
    return;
  }
  if (ai.dash > 0) {   // the rush
    ai.dash -= dt; const sp = speedOf(m) * DOJO_AI.rushSpd * dt / 1000; moveBy(world, m, dx / d * sp, dy / d * sp); setAnim(m, 'walk', true);
    if (Math.random() < 0.5) world.particles.push({ x: m.x, y: m.y - 12, vx: 0, vy: 0, t: 0, life: 220, col: '#ffd27a', size: 2 });
    if (d < 26) ai.dash = 0; return;
  }
  if (m.spell && ai.cast <= 0 && d > 40) { ai.cast = rand(...DOJO_AI.cast) * quick; St.cannon = (St.cannon || 0) + 1; monsterCast(world, m, m.spell); return; }
  if (d > DOJO_AI.rushFrom && ai.rush <= 0) { ai.rush = DOJO_AI.rushCd * quick; ai.rushTell = DOJO_AI.rushTellMs; return; }
  if (d < 30 && Math.abs(dy) < 20) {   // in reach: a chain of blows, then a short breath
    if (ai.t <= 0) { m.state = 'attack'; setAnim(m, 'attack'); ai.chain = (ai.chain || 0) + 1; if (ai.chain >= DOJO_AI.chain) { ai.chain = 0; ai.t = DOJO_AI.rest * quick; } else ai.t = DOJO_AI.chainGap; }
    else {   // between chains they circle you, looking for the next opening
      ai.sideT = (ai.sideT || 0) - dt; if (ai.sideT <= 0) { ai.sideT = rand(500, 1000); ai.side = Math.random() < 0.5 ? 1 : -1; }
      const sp = speedOf(m) * 0.7 * dt / 1000; moveBy(world, m, -dy / d * sp * ai.side, dx / d * sp * ai.side); setAnim(m, 'walk', true);
    }
    return;
  }
  const sp = speedOf(m) * dt / 1000; moveBy(world, m, dx / d * sp, dy / d * sp); setAnim(m, 'walk', true);
}
// every frame inside the dojo while a match is on
function dojoTick(game, w, dt) {
  if (w.actors.some(a => a.remove)) w.actors = w.actors.filter(a => !a.remove);   // (interiors have no clean-up of their own: the
  const D2 = w.dojo; if (!D2) return;                                              //  waiting master and the beaten fighter must go)
  const p = w.player, m = D2.master;
  if (m.dead || m.hp <= 0) { endDojoFight(game, w, true); return; }
  if (p.hp <= 1.5 || p.dead) { p.dead = false; endDojoFight(game, w, false); }
}

// heroes who won the Spirit Cannon while their collection was full never got it (the card was dropped): give it back, once
function dojoCannonRepair(game) {
  const pr = game.profile; if (!pr.dojoWon || pr.cannonOk) return; pr.cannonOk = 1;
  const has = c => c.sp === DOJO.card; if (pr.cards.some(has) || ((pr.storage || {}).cards || []).some(has)) return;
  game.pickup({ kind: 'card', item: makeCard(DOJO.card, Math.min(9, Math.max(2, Math.floor((pr.lv || 1) / 10)))), force: true });
  game.toast('The Dojo Master kept his word: SPIRIT CANNON added to your cards!', '#ffd27a'); game.save();
}
// the counter's warning: a steady gold "!" bubble just above the master's name plate (drawn with the plate, over everything)
{
  const dn = drawNameplate;
  drawNameplate = (a, y, now) => {
    const r = dn(a, y, now);
    if (!a.dojoMaster || !a.ai || !(a.ai.tell > 0)) return r;
    const B = a.plateBox, bx = Math.round(a.x), by = Math.round((B ? B.top - 14 : a.y - 60) - Math.sin(now / 80));
    ctx.save(); ctx.fillStyle = 'rgba(40,24,8,0.88)'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1.2; ctx.stroke(); text('!', bx, by + 0.5, '#ffe9a8', 10); ctx.restore();
    return r;
  };
}

;
// ==== js/towns.js ====
'use strict';
// THE OUTPOST TOWNS (worldgen.js OUTPOST_TOWNS / buildOutpostMap, world.js OUTPOSTS): a village at the far end of
// every zone. Each has a house for sale: buy it (pr.homes[i]) and its door leads into your home (the same home as in
// Hearthvale: your chest, kitchen, wardrobe and Relic Hall), and its farm plots are yours to till. The waystone in
// front of the house works from the start: touch it once (pr.townStones[i]) and the town is a TRAVEL destination.

const ownsTownHome = (pr, i) => !!(pr && pr.homes && pr.homes[i]);
const fmtG = n => n.toLocaleString('en-US') + ' G';

// ---- buying a house
function buyHomeMenu(i) { return { type: 'buyhome', town: i, cur: 0, scroll: 0 }; }
function buyHomeRows(game, m) {
  const O = OUTPOSTS[m.town], gold = game.profile.gold || 0, can = gold >= O.price;
  return [
    { draw: HOUSE_ROW, name: `Buy the house · ${fmtG(O.price)}`, sub: can ? 'Your home, your storage and the farm beside it — and a waystone at the door' : `You have ${fmtG(gold)} — not enough yet`, right: can ? 'BUY' : '—', rightCol: can ? '#8fffb0' : '#7a7468', dim: !can },
    { name: 'Not now', sub: 'Leave the house for another day', right: '', rightCol: '#c9c1a8' },
  ];
}
function updateBuyHome(game, m) {
  const nav = panelNav(m, 2, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok) return;
  if (m.cur === 1) { game.closeMenu(); return; }
  const pr = game.profile, O = OUTPOSTS[m.town];
  if ((pr.gold || 0) < O.price) { game.toast(`The house costs ${fmtG(O.price)} — you have ${fmtG(pr.gold || 0)}`, '#ff9a7a'); return; }
  pr.gold -= O.price; pr.homes = pr.homes || {}; pr.homes[m.town] = true; pr.townStones = pr.townStones || {}; pr.townStones[m.town] = true;
  game.save(); game.closeMenu();
  const w = game.world; if (w && w.rings) w.rings.push({ x: O.door.x, y: O.door.y + 8, r: 40, t: 0, col: '#ffd27a' }, { x: O.door.x, y: O.door.y + 8, r: 24, t: -120, col: '#ffffff' });
  game.toast(`The house in ${O.name} is yours! Walk in any time, farm the field beside it, and travel here from any waystone`, '#ffd27a');
}
function drawBuyHome(game, m, now) {
  const O = OUTPOSTS[m.town];
  panelMenu(m, { title: `HOUSE FOR SALE · ${O.name.toUpperCase()}`, rows: buyHomeRows(game, m), act: 'CHOOSE', info: O.sub, keys: '↑↓ choose · Enter · Esc: close' }, now);
}

// ---- the home point: the house you wake in and teleport to (pr.homePoint = an outpost's index; none = Hearthvale)
const homePointOf = pr => (pr && pr.homePoint != null && ownsTownHome(pr, pr.homePoint) && OUTPOSTS[pr.homePoint] ? pr.homePoint : null);
const homePlace = pr => { const i = homePointOf(pr); return i == null ? 'Hearthvale' : OUTPOSTS[i].name; };
// the door enterHome takes for the home point (null: the house in Hearthvale)
function homePointDoor(pr) { const i = homePointOf(pr); if (i == null) return null; const O = OUTPOSTS[i]; return { key: 'home', town: i, x: O.door.x, y: O.door.y, place: O.name }; }
// where you stand outside it (a fall sends you here)
function homePointSpot(w, pr) { const D = homePointDoor(pr); if (!D) return null; return findOpen(w, D.x, D.y + 18); }
// the HOME menu (T): teleport there, or pick which house is home
function homeMenu() { return { type: 'homepoint', cur: 0, scroll: 0 }; }
function homeMenuRows(game) {
  const pr = game.profile, cur = homePointOf(pr), rows = [{ go: true, draw: HOUSE_ROW, name: `Teleport home · ${homePlace(pr)}`, sub: 'Into your home point', right: 'GO', rightCol: '#9fe8ff' }];
  rows.push({ point: null, draw: HOUSE_ROW, name: 'Hearthvale house', sub: cur == null ? 'Your home point' : 'Make this your home point', right: cur == null ? '★ HOME' : 'SET', rightCol: cur == null ? '#ffd23f' : '#8fffb0' });
  OUTPOSTS.forEach((O, i) => { if (ownsTownHome(pr, i)) rows.push({ point: i, draw: HOUSE_ROW, name: `${O.name} house`, sub: cur === i ? 'Your home point' : 'Make this your home point', right: cur === i ? '★ HOME' : 'SET', rightCol: cur === i ? '#ffd23f' : '#8fffb0' }); });
  if (rows.length === 2) rows.push({ none: true, name: 'Buy a house in an outpost town', sub: 'Each zone\'s far town sells one: then it can be your home point', right: '', rightCol: '#c9c1a8' });
  // your car: which house it waits by (vehicles.js vehHouse), once you have a car and more than one house
  const G = typeof garageOf === 'function' && garageOf(pr), V = G && G.cur && G.owned[G.cur] && vehModel(G.cur);
  if (V && OUTPOSTS.some(O => ownsTownHome(pr, O.i))) {
    const here = vehHouse(pr), car = (i, place) => ({ car: i == null ? 'hv' : i, name: `${V.name} · ${place}`, sub: here === i ? 'Your car waits by this house' : 'Send your car to this house', right: here === i ? 'HERE' : 'SEND', rightCol: here === i ? '#8fd8ff' : '#8fffb0' });
    rows.push(car(null, 'Hearthvale'));
    OUTPOSTS.forEach((O, i) => { if (ownsTownHome(pr, i)) rows.push(car(i, `${O.name} house`)); });
  }
  return rows;
}
function updateHomePoint(game, m) {
  const rows = homeMenuRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const r = rows[m.cur]; if (!r || r.none) return;
  if (r.go) { teleportHome(game); return; }
  const pr = game.profile;
  if (r.car != null) {   // send the car to that house: it leaves wherever it was parked and waits by that door
    const G = garageOf(pr); G.at = r.car; game.vehPark = null; if (game.world) game.world._vehHome = null;
    const p = game.world && game.world.player; if (p && p.driving) { p.driving = game.vehOn = null; }   // (if you were at the wheel, you step out: it drives itself there)
    game.toast(`Your ${vehModel(G.cur).name} is waiting by your ${r.car === 'hv' ? 'Hearthvale' : OUTPOSTS[r.car].name} house`, '#8fd8ff'); game.save(); return;
  } if (r.point == null) delete pr.homePoint; else pr.homePoint = r.point;
  game.toast(`Home point: ${homePlace(pr)}. You wake and teleport here from now on`, '#ffd27a'); game.save();
}
function drawHomePoint(game, m, now) {
  // (2026-12-21: the home point explained, and the key hint on a dark pill: it sat bare under the window, over the skill bar)
  panelMenu(m, { title: 'HOME', act: ((homeMenuRows(game)[m.cur] || {}).right === 'GO' ? 'GO' : 'CHOOSE'), rows: homeMenuRows(game), info: `Home point: ${homePlace(game.profile)}. You wake there, and GO HOME takes you there`, keys: ' ' }, now);
  keyHints('↑↓: choose · Enter: go or set · Esc: close', PM.y + PM.h + 10);
}

;
// ==== js/mimic.js ====
'use strict';
// MIMICS: some treasure chests in the Wilds are monsters. A mimic chest looks almost like the real thing — but now
// and then its lid twitches and two red eyes glint in the gap, and a faint purple shadow lies under it. Hit or open
// it and it wakes: a chest with teeth that bounds after you. Each bite comes after a short, sharp wind-up
// (it shakes and gapes, red light in its mouth) and takes 30% OF YOUR MAX HP — block, parry or dash away. Beat it for
// the chest's treasure and more.

// (2026-12-01, the user: "Mimics attack really slow, should be fast": windup 600 -> 380 ms, rest 400 -> 180, waking 600 -> 300,
// hops 62 -> 110 px/s on a quicker 170 ms beat (was 260), and it starts its bite from further off (reach + 24, was + 14))
const MIMIC = { chance: 0.18, hp: 70, windup: 380, rest: 180, wake: 300, bite: 0.3, reach: 30, lunge: 96, hop: 110, beat: 170, sight: 240, scale: 1.6, near: 24 };

// a chest placed in the Wilds may be a mimic
function maybeMimic(o) { if (o && o.chest && Math.random() < MIMIC.chance) o.mimic = true; return o; }

// the tells on a sleeping mimic (drawn over the chest): a purple shadow; every few seconds a twitch and red eyes
function drawMimicTell(o, rec, now) {
  const x = Math.round(o.x + rec[4]), y = Math.round(o.y + rec[5]), k = (now + (o.x * 7) % 2600) % 2600;
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#5a1a6a';
  ctx.beginPath(); ctx.ellipse(o.x, o.bottom + 1, rec[2] * 0.6, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (k < 380) {   // the twitch: the lid lifts a pixel, eyes in the gap
    ctx.fillStyle = '#100810'; ctx.fillRect(x + 2, y + 6, rec[2] - 4, 2);
    ctx.fillStyle = '#ff3a3a'; ctx.fillRect(x + 4, y + 6, 2, 1); ctx.fillRect(x + rec[2] - 6, y + 6, 2, 1);
  }
}

// opened or struck: the chest becomes a monster
function wakeMimic(world, o) {
  o.remove = true; o.box = null;
  const R = o.mzone != null ? { zone: o.mzone } : regionAt(o.x), z = R && R.zone >= 0 ? R.zone : 0, Z = ZONES[z], tier = Math.min(9, Z.ranks[1]);
  const sp = Z.mobs.find(id => D.monsters[id]) || Object.keys(D.monsters)[0];   // (any monster's frames for the shared code; it draws itself)
  const m = baseActor('monster', 1, o.x, o.bottom - 2);
  Object.assign(m, {
    sp, tier, mimic: true, label: 'Mimic', plist: [], passives: {}, heavy: true, h: 22, pal: 0, scale: 1,
    maxHp: Math.round(MIMIC.hp * HP_MULT[tier] * MOB_BASE.hp), atk: 1, def: tier * 2, crit: 0, spd: MIMIC.hop, region: z,
    mm: { st: 'wake', t: MIMIC.wake }, ai: { mode: 'hunt', t: 0, tx: o.x, ty: o.bottom, cast: 1e9 }, spell: null, home: { x: o.x, y: o.bottom },
  });
  m.hp = m.maxHp;
  // (2026-12-20) a food cave's mimic (rockcaves.js RC_FOOD): mfast times as quick on its feet and with its bite, and that much
  // harder a bite; mfood: it drops food and seeds (rcFoodLoot)
  if (o.mfast) { m.mfast = o.mfast; m.mfood = !!o.mfood; m.spd = MIMIC.hop * o.mfast; m.mm.t = MIMIC.wake / o.mfast; }
  world.actors.push(m);
  world.shake = Math.max(world.shake, 4);
  world.rings.push({ x: o.x, y: o.bottom - 6, r: 26, t: 0, col: '#c04aff' }, { x: o.x, y: o.bottom - 6, r: 14, t: -100, col: '#ff3a3a' });
  floatText(world, o.x, o.bottom - 34, 'IT\'S A MIMIC!', '#ff6a8a', 11);
  if (typeof SFX !== 'undefined') SFX.hit({ big: true });
}

// quick hops toward you, a short wind-up, one lunging bite, a brief rest; repeat
function mimicAI(world, m, dt) {
  const p = world.player, S = m.mm; if (!p) return;
  const K = m.mfast || 1, WU = MIMIC.windup / K, HOP = MIMIC.hop * K, BEAT = MIMIC.beat / K, BITE = 220 / K;
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
  S.t -= dt; m.vx = m.vy = 0;
  if (Math.abs(dx) > 2) m.dir = dx > 0 ? 1 : 3;
  if (S.st === 'wake') { if (S.t <= 0) { S.st = 'chase'; S.t = 0; } return; }
  if (S.st === 'chase') {
    if (p.dead || d > MIMIC.sight) return;
    if (d < MIMIC.reach + MIMIC.near) { S.st = 'windup'; S.t = WU; m.windupT = WU; return; }
    const hop = (performance.now() / BEAT) % 1 < 0.5;   // it moves in hops
    if (hop) moveBy(world, m, dx / d * HOP * dt / 1000 * 2, dy / d * HOP * dt / 1000 * 2);
    return;
  }
  if (S.st === 'windup') {
    m.windupT = S.t;
    if (S.t <= 0) { S.st = 'bite'; S.t = BITE; S.dx = dx / (d || 1); S.dy = dy / (d || 1); S.hit = false; }
    return;
  }
  if (S.st === 'bite') {   // the lunge: it covers ground fast and snaps once
    moveBy(world, m, S.dx * MIMIC.lunge * dt / BITE, S.dy * MIMIC.lunge * dt / BITE);
    if (!S.hit && Math.hypot(p.x - m.x, p.y - m.y) < MIMIC.reach && !p.dead) {
      S.hit = true;
      dealDamage(world, m, p, { base: p.maxHp * MIMIC.bite * K, pctMax: MIMIC.bite * K, melee: true, push: 70, launch: 0, pop: 0 });
      world.shake = Math.max(world.shake, 5);
      if (p === world.player && !p.dead) mimicCurse(world, p);
    }
    if (S.t <= 0) { S.st = 'rest'; S.t = MIMIC.rest / K; }
    return;
  }
  if (S.st === 'rest' && S.t <= 0) { S.st = 'chase'; S.t = 0; }
}

// the awake mimic: the chest, bigger, its lid flapping as it hops; gaping with a red glow while it winds up;
// teeth and a tongue when it bites
function drawMimic(a, y, now) {
  const S = a.mm || {}, k = MIMIC.scale, K = a.mfast || 1, WU = MIMIC.windup / K;
  const fi = S.st === 'bite' ? 4 : S.st === 'windup' ? (S.t < WU * 0.5 ? 3 : 2) : S.st === 'wake' ? 1 : ((now / (MIMIC.beat / K)) % 1 < 0.5 ? 1 : 0);
  const rec = objRec('003', fi); if (!rec) return;
  const shake = S.st === 'windup' ? Math.sin(now / 25) * 1.2 : 0;
  const hopY = S.st === 'chase' && (now / 260) % 1 < 0.5 ? -Math.sin(((now / 260) % 0.5) * 2 * Math.PI) * 4 : 0;
  const w = rec[2] * k, h = rec[3] * k, x = a.x - w / 2 + shake, top = y - h + hopY;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(a.x, y, w * 0.45, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (a.flashT > 0) ctx.filter = 'brightness(2.2)';
  else if (S.st === 'windup') ctx.filter = `drop-shadow(0 0 ${2 + (1 - S.t / WU) * 4}px #ff2a2a)`;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img(D.objects.img), rec[0], rec[1], rec[2], rec[3], Math.round(x), Math.round(top), w, h);
  ctx.filter = 'none';
  // inside the mouth: red glow, eyes, teeth, a tongue on the bite
  if (fi >= 2) {
    const mx = x + 3 * k, my = top + (fi === 4 ? 4 : 6) * k, mw = w - 6 * k, mh = (fi === 4 ? 7 : 4) * k;
    ctx.fillStyle = S.st === 'windup' ? `rgba(255,40,40,${0.35 + 0.3 * Math.sin(now / 60)})` : 'rgba(120,10,20,0.6)'; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) { ctx.fillRect(mx + 1 + i * mw / 4, my, 2, 2 + (fi === 4 ? 1 : 0)); ctx.fillRect(mx + 2 + i * mw / 4, my + mh - 2, 2, 2); }
    if (fi === 4) { ctx.fillStyle = '#e0406a'; ctx.fillRect(a.x - 3 + shake, my + mh - 3, 6, 4); }
  }
  ctx.fillStyle = '#ff3a3a';   // the eyes, always watching
  ctx.fillRect(Math.round(x + 4 * k), Math.round(top + 5 * k), 2, 2); ctx.fillRect(Math.round(x + w - 4 * k - 2), Math.round(top + 5 * k), 2, 2);
  ctx.restore();
  if (S.st === 'windup') text('!', a.x, top - 8 + Math.sin(now / 90) * 1.5, '#ff4a4a', 12);
}

// beaten: the treasure it was guarding, and then some
function mimicLoot(game, w, m) {
  if (m.mfood && typeof rcFoodLoot === 'function') return rcFoodLoot(game, w, m);   // a food cave's mimic (rockcaves.js)
  propDrop(w, m.x, m.y + 6, true);
  w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x + 10, y: m.y + 4 });
  const g = 40 + m.tier * 60; game.profile.gold = (game.profile.gold || 0) + g;
  floatText(w, m.x, m.y - 40, `+${g} G`, '#ffd23f', 10);
}

// MIMIC'S CURSE (2026-12-01, the user: a mimic "gives a debuff only a goddess can fix or a heal card of any kind but must heal").
// A bite curses you: you deal 25% less damage. It has no clock and outlasts a trip to the hub or a reload (pr.mimicCurse). It lifts
// only near a goddess (her sanctuary, a goddess's daily blessing, the shore shrine's prayer) or when a card you cast really heals
// you (HP below full before the cast, higher after).
const MCURSE = { dmg: 0.75, col: '#c04aff' };
const mcursePr = () => window.GAME && GAME.profile;
const mcursed = a => { const pr = mcursePr(); return !!(pr && pr.mimicCurse && a && GAME.world && a === GAME.world.player); };
function mimicCurse(world, p) {
  const pr = mcursePr(); if (!pr || pr.mimicCurse) return;
  pr.mimicCurse = true;
  floatText(world, p.x, p.y - 58, "MIMIC'S CURSE", MCURSE.col, 9);
  if (typeof GAME.toast === 'function') GAME.toast("Mimic's Curse: -25% damage until a goddess or a healing card lifts it", MCURSE.col);
}
function mimicCurseLift(world, p, why) {
  const pr = mcursePr(); if (!pr || !pr.mimicCurse) return;
  delete pr.mimicCurse;
  if (world && p) { floatText(world, p.x, p.y - 58, 'CURSE LIFTED', '#ffe9a8', 9); world.rings.push({ x: p.x, y: p.y - 10, r: 24, t: 0, col: '#ffe9a8' }); }
  if (typeof GAME.toast === 'function') GAME.toast("Mimic's Curse lifted" + (why ? ' · ' + why : ''), '#ffe9a8');
}
// its bite on your blows
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (opts && opts.base > 0 && att !== def && mcursed(att)) opts = Object.assign({}, opts, { base: opts.base * MCURSE.dmg });
    return dd.call(this, world, att, def, opts);
  };
}
// a card that really heals you lifts it (any card cast: a support card, a spell, a Layer or a Fusion)
let mcurseCasting = 0;
{
  const hl = heal;
  heal = function (world, a, amt, quiet) {
    const before = a && a.hp;
    const r = hl.call(this, world, a, amt, quiet);
    if (mcurseCasting && a && a.hp > before && before < a.maxHp && mcursed(a)) mimicCurseLift(world, a, 'healed by a card');
    return r;
  };
  for (const n of ['supportCast', 'castSpell', 'castLayered', 'castFusion']) {
    if (typeof window[n] !== 'function') continue;
    const f = window[n];
    window[n] = function (...A) { mcurseCasting++; try { return f.apply(this, A); } finally { mcurseCasting--; } };
  }
}
// near a goddess: her sanctuary, her daily blessing and the shore shrine (goddess.js, goddessvisit.js and beachstart.js load later,
// so this looks for them at the first frame)
{
  let hooked = false;
  const ua = updateActor;
  updateActor = function (world, a, dt, input) {
    if (!hooked) {
      hooked = true;
      if (typeof bsPray === 'function') { const bp = bsPray; bsPray = function (game) { const r = bp.apply(this, arguments); const w = game && game.world; mimicCurseLift(w, w && w.player, 'the goddess heard your prayer'); return r; }; }
    }
    // (2026-12-24, lag report 7AZR6D: only outdoors, where the goddesses are. A black hole's world has no map, so looking for them
    // there threw on every frame and the picture stood still for as long as the hero was cursed)
    if (a && a.kind === 'player' && world.overworld && mcursed(a) && !a.dead && typeof midStones === 'function' && typeof SANCT === 'object') {
      for (const S of midStones(world)) if (Math.abs(S.gx - a.x) <= SANCT.r && Math.hypot(S.gx - a.x, S.gy - a.y) <= SANCT.r) { mimicCurseLift(world, a, 'the goddess lifted it'); break; }
    }
    return ua.apply(this, arguments);
  };
}

;
// ==== js/sideareas.js ====
'use strict';
// WHY GO OFF THE ROAD: every road area has at least one side area (worldgen.js SIDE), and every side area holds a
// TREASURE CACHE — a chest under a pillar of light, refilled every in-game day (pr.sideCache[key] = the day it was
// last opened) — plus one feature of its own, picked at random for each side area (the same every visit):
//   THE HEIGHTS (above the road, gentler monsters): a supply cache (food, seeds, a potion, gold, gear), and either
//     FORAGE — wild crops and seeds growing about (once a day, pr.sideForage) — or a SHRINE: touch it once a day
//     (pr.sideShrine) to be healed in full and blessed with +25% attack for 3 minutes.
//   THE DEPTHS (below, deadlier monsters): a rich cache (a card a rank above, strong gear, often a relic, lots of
//     gold) that will not open while its guard lives — either a DEPTHS WARDEN (one big elite) or a MONSTER DEN (a
//     pack of four elites).
// ALPHAS: on some days a side area, Heights or Depths, holds an Alpha: a rank up, big, with ×4 defence and ×2 damage. It pays far
// better than anything else out there, and it stays dead until the next in-game day (pr.sideAlpha[key] = the day it fell).

const SIDE_LOOT = { forage: [4, 7], wardenHp: 3, den: 4, denHp: 1.6, relic: 0.35, blessMs: 180000 };
const ALPHA = { chance: 0.35, guard: 4, hit: 2, hp: 2, scale: 1.6, rank: 1, gold: 8, exp: 8, coins: 15, col: '#ff3a3a' };
const sideKey = (R, u) => R.key + (u.below ? ':D' : ':U');
const sideToday = pr => pr.day || 0;
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// the side area's feature: heights 'forage' or 'shrine', depths 'warden' or 'den'
const sideFeature = (R, u) => (u.below ? ['warden', 'den'] : ['forage', 'shrine'])[(hashStr(sideKey(R, u)) >>> 3) % 2];

// a spot in the side area: open ground, as far from the boardwalk as can be found (`near`: close to the middle
// instead) — the same every visit
function sideSpot(w, R, u, near = false) {
  w.sideSpots = w.sideSpots || {};
  const key = sideKey(R, u) + (near ? ':m' : ''); if (w.sideSpots[key]) return w.sideSpots[key];
  const r = rng(hashStr(key)), [ex, ey] = near ? [u.ox + u.w / 2, u.oy + u.h / 2] : u.path && u.path.length ? u.path[u.below ? u.path.length - 1 : 0] : [u.ox + u.w / 2, u.oy + u.h / 2];
  let best = null, bd = near ? 1e9 : -1;
  for (let k = 0; k < 160; k++) {
    const x = (u.ox + 3 + r() * (u.w - 6)) * T, y = (u.oy + 3 + r() * (u.h - 6)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 12, y) || w.blocked(x - 12, y)) continue;
    const d = Math.hypot(x - ex * T, y - ey * T); if (near ? d < bd : d > bd) { bd = d; best = { x, y }; }
  }
  return (w.sideSpots[key] = best || findOpen(w, (u.ox + u.w / 2) * T, (u.oy + u.h / 2) * T));
}
// the side area's rank: the road area's own (it climbs the further into the zone you are, journey.js areaRank),
// shifted down above the road and up below it
function sideAreaRank(R, u) {
  const [a, b] = ZONES[R.zone].ranks, st = areaStage(R), f = st.n > 1 ? (st.i - 1) / (st.n - 1) : 0, base = a + Math.round(f * (b - a) * 0.7);
  return Math.max(0, Math.min(9, base + (u.below ? SIDE.rankDown : SIDE.rankUp)));
}

// stock the side areas of the area you are in: the cache (if not opened today) and its guards, the forage, the
// shrine's blessing (and take it when you touch the shrine)
function sideTick(game, w, dt) {
  if (!w.overworld || w.interior) return;
  const pr = game.profile, p = w.player, R = REGIONS[w.region]; if (!R || !R.subs || !R.subs.length) return;
  if (typeof isGoddessTown === 'function' && isGoddessTown(R)) return;   // (a goddess town's side areas are part of her sanctuary: no Alpha, no guards, 2026-11-19)
  pr.sideCache = pr.sideCache || {}; pr.sideForage = pr.sideForage || {}; pr.sideShrine = pr.sideShrine || {};
  for (const u of R.subs) {
    const key = sideKey(R, u), day = sideToday(pr), F = sideFeature(R, u);
    if (Math.abs(p.x - (u.ox + u.w / 2) * T) > u.w * T) continue;
    if (pr.sideCache[key] !== day && !objSpecial(w).some(o => o.sideCache && o.sideCache.key === key)) {
      const s = sideSpot(w, R, u), o = makeMapObject([3, 0, Math.round(s.x), Math.round(s.y)]);
      if (o) { o.sideCache = { key, below: u.below, zone: R.zone, rank: sideAreaRank(R, u), feat: F }; w.objects.push(o); }
      if (u.below && !guardsLeft(w, key)) spawnGuards(w, R, u, s, key, F);
    }
    if (alphaDue(R, u, day) && (pr.sideAlpha || {})[key] !== day && !w.actors.some(a => a.alphaKey === key && !a.dead)) spawnAlpha(game, w, R, u, key);
    if (F === 'forage' && pr.sideForage[key] !== day) {
      pr.sideForage[key] = day;
      const r = rng(hashStr(key + day)), n = SIDE_LOOT.forage[0] + Math.floor(r() * (SIDE_LOOT.forage[1] - SIDE_LOOT.forage[0] + 1));
      for (let k = 0, tries = 0; k < n && tries < 200; tries++) {
        const x = (u.ox + 2 + r() * (u.w - 4)) * T, y = (u.oy + 2 + r() * (u.h - 4)) * T;
        if (!mapReach(w.map, x, y) || w.blocked(x, y)) continue;
        const id = r() < 0.35 ? dropSeed(sideAreaRank(R, u)) : ['berry', 'carrot', 'wheat', 'tomato', 'berry'][Math.floor(r() * 5)];
        w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, x, y, forage: true }); k++;
      }
    }
    if (F === 'shrine' && pr.sideShrine[key] !== day && !p.dead) {
      const s = sideSpot(w, R, u, true);
      if (Math.hypot(p.x - s.x, p.y - s.y) < 22) {
        pr.sideShrine[key] = day;
        p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; p.buffAtk = Math.max(p.buffAtk || 0, SIDE_LOOT.blessMs);
        w.rings.push({ x: s.x, y: s.y, r: 50, t: 0, col: '#9fffd0' }, { x: s.x, y: s.y, r: 30, t: -120, col: '#ffffff' });
        floatText(w, p.x, p.y - 44, 'BLESSED', '#9fffd0', 11);
        game.toast('SHRINE BLESSING — healed in full, +25% attack for 3 minutes (the shrine wakes again tomorrow)', '#9fffd0');
        game.save();
      }
    }
  }
}
const alphaDue = (R, u, day) => hashStr(`${sideKey(R, u)}:alpha${day}`) % 100 < ALPHA.chance * 100;
function spawnAlpha(game, w, R, u, key) {
  const Z = ZONES[R.zone], s = sideSpot(w, R, u, true), at = findOpen(w, s.x + 44, s.y + 10), sp = pick(Z.mobs.filter(id => D.monsters[id])), m = makeMonster(sp, Math.min(9, sideAreaRank(R, u) + ALPHA.rank), at.x, at.y);
  m.maxHp = m.hp = Math.round(m.maxHp * ALPHA.hp); m.scale *= ALPHA.scale; m.smart = true;
  Object.assign(m, { alphaKey: key, label: `Alpha ${SPECIES[sp].name}`, boss: true, heavy: true, home: { x: at.x, y: at.y }, region: R.zone, area: R.key }); giveWildKit(m);
  w.actors.push(m); game.toast(`An ALPHA prowls the ${u.below ? 'Depths' : 'Heights'}! ×${ALPHA.guard} defence, ×${ALPHA.hit} damage, great rewards`, ALPHA.col);
  return m;
}
function alphaLoot(game, w, m) {
  const pr = game.profile, Z = ALPHA; pr.sideAlpha = pr.sideAlpha || {}; pr.sideAlpha[m.alphaKey] = sideToday(pr);
  w.drops.push({ kind: 'card', item: makeCard(typeof variantCardOf === 'function' ? variantCardOf(m.sp, 'giant') : m.sp, m.tier), x: m.x - 14, y: m.y }, { kind: 'gear', item: makeGear(pick(GEAR_SLOTS), m.tier, pr.cls), x: m.x + 14, y: m.y }, { kind: 'relic', item: makeRelic(m.sp, m.tier, 'mini'), x: m.x, y: m.y - 10 }, { kind: 'goods', item: makeGoods(m.tier), x: m.x, y: m.y + 10 });
  gainGold(game, w, m, Z.gold); game.gainExp(killExp(m.tier) * Z.exp); pr.coins = (pr.coins || 0) + Z.coins;
  floatText(w, m.x, m.y - 40, `+${Z.coins} coins`, '#ffd23f', 10); w.rings.push({ x: m.x, y: m.y, r: 44, t: 0, col: Z.col }, { x: m.x, y: m.y, r: 26, t: -120, col: '#ffffff' });
  game.toast(`ALPHA DEFEATED — ${SPECIES[m.sp].name}! A card, gear, a relic, gold and coins`, Z.col); game.save();
}
// the Depths' guard: one Warden (the zone's toughest species, a rank up, ×3 HP, big) or a den of four elites
function spawnGuards(w, R, u, s, key, F) {
  const Z = ZONES[R.zone], mobs = Z.mobs.filter(id => D.monsters[id]), rank = sideAreaRank(R, u);
  const add = (sp, tier, hpMul, scale, label, dx, dy) => {
    const at = findOpen(w, s.x + dx, s.y + dy), m = makeMonster(sp, Math.min(9, tier), at.x, at.y);
    m.maxHp = m.hp = Math.round(m.maxHp * hpMul); m.scale *= scale; m.smart = true;
    Object.assign(m, { sideWarden: key, label, home: { x: at.x, y: at.y }, region: R.zone, area: R.key, boss: false });
    w.actors.push(m);
  };
  if (F === 'den') for (let k = 0; k < SIDE_LOOT.den; k++) { const an = k / SIDE_LOOT.den * Math.PI * 2; add(pick(mobs), rank, SIDE_LOOT.denHp, 1.1, 'Den Brute', Math.cos(an) * 34, Math.sin(an) * 22); }
  else add(mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], rank + 1, SIDE_LOOT.wardenHp, 1.3, 'Depths Warden', 26, 6);
}
const guardsLeft = (w, key) => w.actors.filter(a => a.sideWarden === key && !a.dead).length;

// opening a cache (props.js openChest): the Depths' stays shut while any of its guards lives
function sideCacheBlocked(world, o) {
  const n = o.sideCache && o.sideCache.below ? guardsLeft(world, o.sideCache.key) : 0; if (!n) return false;
  if (!o.toldT || performance.now() - o.toldT > 2000) { o.toldT = performance.now(); floatText(world, o.x, o.bottom - 30, o.sideCache.feat === 'den' ? `THE DEN GUARDS IT · ${n} LEFT` : 'THE WARDEN GUARDS IT', '#ff6a5a', 9); }
  return true;
}
function sideCacheLoot(world, o) {
  const game = window.GAME, pr = game.profile, C = o.sideCache, x = o.x, y = o.bottom + 6, Z = ZONES[C.zone];
  pr.sideCache = pr.sideCache || {}; pr.sideCache[C.key] = sideToday(pr);
  if (C.below) {
    world.drops.push({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), rareGate(Math.min(9, C.rank + 1))), x: x - 14, y });
    world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, C.rank + 1)), pr.cls), x: x + 14, y });
    if (Math.random() < SIDE_LOOT.relic) world.drops.push({ kind: 'relic', item: makeRelic(pick(Z.mobs.filter(id => D.monsters[id])), C.rank, 'mini'), x, y: y + 10 });
  } else {
    for (const id of ['bread', 'berry', dropSeed(C.rank)]) world.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, x: x + rand(-14, 14), y: y + rand(0, 10) });
    world.drops.push({ kind: 'potion', item: { tier: 0 }, x: x + 16, y });
  }
  const g = (C.below ? 300 + C.rank * 120 : 100 + C.rank * 50); pr.gold = (pr.gold || 0) + g;
  floatText(world, x, o.bottom - 40, `+${g} G`, '#ffd23f', 10);
  game.toast(C.below ? 'DEPTHS CACHE opened — a rare card, strong gear and gold! (refills tomorrow)' : 'Supply cache opened — food, seeds, a potion and gold (refills tomorrow)', C.below ? '#ff9a7a' : '#ffd27a');
  game.save();
}
// the shrines, drawn with everyone (depth-sorted): bright while today's blessing waits, dim once taken
function drawSideShrines(w, now, items) {
  if (!w.overworld || w.interior) return;
  const pr = window.GAME && GAME.profile, R = REGIONS[w.region], p = w.player; if (!pr || !R || !R.subs) return;
  for (const u of R.subs) {
    if (sideFeature(R, u) !== 'shrine') continue;
    const s = sideSpot(w, R, u, true); if (Math.abs(s.x - p.x) > 420 || Math.abs(s.y - p.y) > 300) continue;
    const lit = (pr.sideShrine || {})[sideKey(R, u)] !== sideToday(pr);
    items.push({ y: s.y, draw: () => drawWaystone(s.x, s.y, '#9fffd0', lit, now, 'SHRINE', lit ? 'touch: heal + blessing' : 'wakes again tomorrow') });
  }
}
// the banner's second line for a side area
function sideBannerSub(game, R, u) {
  const pr = game.profile, F = sideFeature(R, u), done = pr.sideCache && pr.sideCache[sideKey(R, u)] === sideToday(pr);
  const cache = done ? 'its cache is empty until tomorrow' : u.below ? (F === 'den' ? 'a monster den guards a rich cache' : 'a Warden guards a rich cache') : 'a supply cache';
  const extra = F === 'forage' ? ' · wild crops to forage' : F === 'shrine' ? ' · a blessing shrine' : '';
  return `${u.below ? 'deadlier' : 'gentler'} monsters · ${cache}${extra}`;
}

;
// ==== js/ki.js ====
'use strict';
// KI: a card class of its own (the Spirit Cannon). A Ki card is never fused into a new card: at the Fusion Altar it
// is ENHANCED instead — put the Ki card with one or two other cards in the MERGE slots and it absorbs them as Ki.
// Each card fed gives (its rank + 1) × 10 Ki (×2 for a fused card); a full Ki bar (20 × (rank + 1) × (rank + 2), so each rank costs far more than the last) raises the Ki
// card one rank, up to SSS+. Enhancing never fails and the Ki card keeps its place in your deck and spell slots.
// Saved on the card as c.kiXp.

const KI = { gain: c => (c.tier + 1) * 10 * (c.fusion ? 2 : 1), need: t => 20 * (t + 1) * (t + 2), col: '#9fe8ff' };
const isKi = c => !!(c && !c.fusion && SPECIES[c.sp] && SPECIES[c.sp].ki);
// what feeding these cards would do: the Ki card, how much Ki, its rank and Ki after
function kiPlan(cards) {
  const kis = cards.filter(isKi); if (!kis.length) return null;
  if (kis.length > 1) return { error: 'Only one Ki card at a time — the others would be fed to it' };
  const base = kis[0], feed = cards.filter(c => c !== base);
  if (base.tier >= 9) return { base, feed, error: 'Already SSS+: nothing left to feed' };
  if (!feed.length) return { base, feed, error: 'Add cards to feed its Ki, or PICK MANY to feed lots at once' };
  let gain = feed.reduce((s, c) => s + KI.gain(c), 0), tier = base.tier, xp = (base.kiXp || 0) + gain;
  while (tier < 9 && xp >= KI.need(tier)) { xp -= KI.need(tier); tier++; }
  if (tier >= 9) xp = Math.min(xp, KI.need(9));
  return { base, feed, gain, tier, xp, up: tier - base.tier };
}
function kiEnhance(game, m, plan) {
  const pr = game.profile, eat = new Set(plan.feed.map(c => c.uid));
  pr.cards = pr.cards.filter(c => !eat.has(c.uid));
  pr.deck = pr.deck.filter(u => !eat.has(u));
  pr.spells = pr.spells.map(u => eat.has(u) ? null : u);
  if (eat.has(pr.fusion)) pr.fusion = null;
  plan.base.tier = plan.tier; plan.base.kiXp = plan.xp;
  m.fromCards = [plan.base, ...plan.feed];
  m.sel = []; m.confirm = false; m.result = plan.base; m.kiResult = plan; m.anim = 1500; m.animStart = performance.now();
  game.toast(plan.up ? `KI SURGES! ${cardName(plan.base)} rises to RANK ${RANKS[plan.tier]} (+${plan.gain} Ki)` : `${cardName(plan.base)} absorbs +${plan.gain} Ki (${Math.floor(plan.xp)}/${KI.need(plan.tier)})`, KI.col);
  game.save(); if (game.refreshPlayer) game.refreshPlayer();
}
// the altar's lines while a Ki card is in the slots
function drawKiPlan(plan, now) {
  if (plan.error) { text(plan.error, 300, 236, '#ffd27a', 8); return; }
  text(`KI ENHANCE · ${cardName(plan.base)}  ·  +${plan.gain} Ki  ·  ${plan.up ? `RANK ${RANKS[plan.base.tier]} → ${RANKS[plan.tier]}` : `RANK ${RANKS[plan.tier]}`}`, 300, 236, KI.col, 8);
  // the Ki bar after feeding
  const k = Math.min(1, plan.xp / KI.need(plan.tier)), x = 122, y = 244, w = 120;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, x, y - 3, w, 6, 3); ctx.fill();
  ctx.fillStyle = KI.col; if (k > 0) { rrect(ctx, x, y - 3, Math.max(6, w * k), 6, 3); ctx.fill(); }
  text(plan.tier >= 9 ? 'MAX RANK · never fails' : `Ki ${Math.floor(plan.xp)} / ${KI.need(plan.tier)} · never fails`, x + w / 2, y + 7.5, '#bfefff', 5.5);
}

;
// ==== js/houses.js ====
'use strict';
// Doors. In Hearthvale the merchants trade from their doorsteps, so the only door you walk through is your own home
// (home.js). The interior helpers below (enterHouse / exitHouse / updateInterior) also serve the home.

const SHOPS = {
  '13:0':  { key: 'int_inn',    role: 'inn',   npc: '107', label: 'Innkeeper',    place: 'The Wanderer\'s Inn', sym: 'INN' },
  '13:10': { key: 'int_forge',  role: 'gear',  npc: '104', label: 'Smith',        place: 'Forge',               sym: '⚒' },
  '13:9':  { key: 'int_battle', role: 'arena', npc: '119', label: 'Arena Master', place: 'Battle Hall',         sym: '⚔' },
  '13:14': { key: 'int_apoth',  role: 'heal',  npc: '116', label: 'Apothecary',   place: 'Apothecary',          sym: '⚗' },
  '7:0':   { key: 'int_card',   role: 'cards', npc: '113', label: 'Card Master',  place: 'Card Hall',           sym: '🂠' },
};
const HOMES = ['int_home1', 'int_home2', 'int_home3', 'int_home4', 'int_home5', 'int_home6'];
const HOME_FOLK = [
  { npc: '122', label: 'Stylist', role: 'style' },
  { npc: '100', label: 'Old Man', role: 'home', line: 'In my day the monsters out west were F rank at worst. Now look at them!' },
  { npc: '109', label: 'Mother', role: 'home', line: 'Bring your cards to the fountain — fusing three gives you a stronger rank.' },
  { npc: '102', label: 'Farmer', role: 'home', line: 'Skyreach Isles? Only fools and SS-rank hunters go that far west.' },
  { npc: '110', label: 'Scholar', role: 'home', line: 'Cast a spell right after a hit lands — a COMBO LINK makes it far stronger.' },
  { npc: '115', label: 'Child', role: 'home', line: 'I saw a rainbow card once! The man said it was SSS+ and it had shards flying off it!' },
  { npc: '106', label: 'Retired Hunter', role: 'home', line: 'Dash through an attack — for a heartbeat nothing can touch you. Saved my life a hundred times.' },
  { npc: '108', label: 'Merchant', role: 'home', line: 'Gear with a green arrow beats what you wear. The good stuff equips itself, too.' },
  { npc: '117', label: 'Bard', role: 'home', line: 'They sing of a Summoner whose familiars came from her own deck… choose your first two cards well!' },
];
const HOUSE_LINES = {
  inn: 'Rest a while, traveller. Your strength returns and your journey is recorded.',
  heal: 'A tonic for the road? Drink up — wounds close and your blade bites harder for a while.',
};

// Doors of the town, in overworld coordinates
let DOORS = null;
function townDoors() {
  if (DOORS) return DOORS;
  // Hearthvale: the merchants trade from their doorsteps; the only door you walk through is your own
  DOORS = [{ key: 'home', role: 'home', place: 'Your Home', sym: '⌂', x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY },
    { key: MAPS.dojo_hall ? 'dojo_hall' : 'int_battle', role: 'dojo', dojoI: 0, npc: DOJO.npc, label: DOJO.label, place: 'Dojo', sym: '☯', x: VILLAGE.dojo.bx * T + 8 + TOWN_OX, y: VILLAGE.dojo.by * T + TOWN_OY },
    ...OUTPOSTS.map(O => ({ key: 'home', role: 'home', town: O.i, place: O.name, sym: '⌂', x: O.door.x, y: O.door.y })),
    ...OUTPOSTS.filter(O => DOJOS[O.i + 1]).map(O => ({ key: 'dojo_hall', role: 'dojo', dojoI: O.i + 1, npc: DOJOS[O.i + 1].npc, label: DOJOS[O.i + 1].label, place: `${O.name} Dojo`, sym: '☯', x: O.dojo.x, y: O.dojo.y })), ...eastDoors(), ...outpostDoors()];   // the outpost houses (towns.js), the East End (folkday.js)
  return DOORS;
}
function doorNear(p) {
  for (const d of townDoors()) if (Math.abs(p.x - d.x) < 13 && p.y - d.y > -6 && p.y - d.y < 24) return d;
  return null;
}

function enterHouse(game, door) {
  const outside = game.world, p = outside.player;
  const w = mapWorld(door.key);
  w.interior = true; w.peaceful = true; w.name = door.place;
  const M = MAPS[door.key];
  // keeper stands in the open room ~5 tiles in front of the entrance, on a reachable floor tile
  const [ex0, ey0] = M.entry;
  let at = { x: ex0, y: ey0 - 5 * T }, bd = 1e9;
  for (let i = 0; i < M.w * M.h; i++) {
    if (!M.reach[i]) continue;
    const x = (i % M.w) * T + 8, y = Math.floor(i / M.w) * T + 12;
    if (y > ey0 - 2 * T) continue;
    const d = Math.hypot(x - ex0, (y - (ey0 - 5 * T)) * 1.2);
    if (d < bd) { bd = d; at = { x, y }; }
  }
  const k = baseActor('npc', 2, at.x, at.y);
  Object.assign(k, { npc: door.npc, label: door.label, role: door.role, line: door.line, favour: door.favour, town: door.folkTown, h: 26, home: { x: at.x, y: at.y }, ai: { t: 0, still: true } });
  w.actors.push(k);
  if (door.guest) { const G = door.guest, q = findOpen(w, at.x + 34, at.y), a = baseActor('npc', 2, q.x, q.y); Object.assign(a, { npc: G.npc, label: G.label, role: 'folk', line: G.line, favour: true, town: door.folkTown, h: 26, home: { x: q.x, y: q.y }, ai: { t: 0, still: true } }); w.actors.push(a); }   // someone else home today
  // move the hero (and familiars) inside
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) {
    a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0;
    a.state = 'free'; setAnim(a, 'idle', true);
    w.actors.push(a);
  }
  w.player = p; w.entry = { x: ex, y: ey }; w.door = door;
  game.outside = outside; game.world = w;
  if (door.role === 'dojo') { setupDojoRoom(game, w, k); return; }   // its own fighting instance (dojo.js)
  game.toast(door.place, '#ffe9a8');
}
function exitHouse(game) {
  const w = game.world, out = game.outside, d = w.door, p = w.player;
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) {
    a.x = d.x + (a === p ? 0 : rand(-14, 14)); a.y = d.y + (a === p ? 16 : 26); a.dir = 2; a.vx = a.vy = 0;
    a.state = 'free'; setAnim(a, 'idle', true);
    out.actors.push(a);
  }
  out.player = p;
  game.world = out; game.outside = null;
}

// Interior frame: talk, leave by walking back down onto the entrance carpet
function updateInterior(game, w, dt, inp) {
  const p = w.player;
  // on the carpet or anywhere below it (a fast walker, or double speed, used to slip past the carpet to the wall and
  // could never leave)
  if (Math.abs(p.x - w.entry.x) < 16 && p.y > w.entry.y - 12 && inp.my > 0) {
    w.leaveHold = (w.leaveHold || 0) + dt;
    if (w.leaveHold > 120) { if (w.hall) leaveHall(game); else exitHouse(game); return; }
  } else w.leaveHold = 0;
}

// Overworld: walk up into a door to enter
function checkDoors(game, w, dt, inp) {
  const p = w.player, d = doorNear(p);
  if (d && inp.my < 0) {
    w.enterHold = (w.enterHold || 0) + dt;
    if (w.enterHold > 120) {
      w.enterHold = 0;
      if (d.empty) { game.toast('Locked. Everyone is out today', '#c9c1a8'); return false; }
      if (d.key === 'home' && d.town != null && !ownsTownHome(game.profile, d.town)) { game.openMenu(buyHomeMenu(d.town)); return true; }   // for sale
      if (d.key === 'home') enterHome(game, d); else enterHouse(game, d); return true;
    }
  } else w.enterHold = 0;
  return false;
}

// Enter at a house for sale opens the sale too (2026-11-20, the user: "cant buy house": the sign says Enter, and only walking up into
// the door worked). Only the for-sale door: at other doors Enter still talks to whoever stands there.
function saleDoorEnter(game, w) {
  const d = doorNear(w.player); if (!d || d.key !== 'home' || d.town == null || ownsTownHome(game.profile, d.town)) return false;
  game.openMenu(buyHomeMenu(d.town)); return true;
}
// Floating sign over shop doors near the player; "↑ Enter" hint at the closest
function drawDoorHints(w, now) {
  const p = w.player;
  for (const d of townDoors()) {
    const dist = Math.hypot(p.x - d.x, p.y - d.y);
    if (dist > 90) continue;
    const a = Math.min(1, (90 - dist) / 40);
    const y = d.y - 8 + Math.sin(now / 300 + d.x) * 1.5;
    ctx.save(); ctx.globalAlpha = a;
    const forSale = d.town != null && !ownsTownHome(GAME.profile, d.town);
    if (d.role !== 'home' || forSale) {
      const label = forSale ? `⌂  For sale · ${fmtG(OUTPOSTS[d.town].price)}` : `${d.sym ? d.sym + '  ' : ''}${d.place}`;
      const tw = textW(label, 8) + 12;
      ctx.fillStyle = 'rgba(20,12,6,0.8)'; ctx.fillRect(d.x - tw / 2, y - 7, tw, 13);
      ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 0.8; ctx.strokeRect(d.x - tw / 2 + 0.5, y - 6.5, tw - 1, 12);
      text(label, d.x, y, '#ffe9a8', 8);
      if (favourMark(GAME.profile, d)) drawQuestMark(d.x, y - 16, now);   // someone inside wants a favour
    }
    if (doorNear(p) === d) text('▲ Enter', d.x, y + 14, `rgba(255,255,255,${0.6 + 0.4 * Math.sin(now / 200)})`, 7);
    ctx.restore();
  }
}

;
// ==== js/ui.js ====
'use strict';
// HUD and menus (inventory/loadout, fusion altar, zone select, arena setup, dialogs, title, class select).

const KEYS_OK = ['Enter', 'KeyJ', 'KeyF', 'NumpadEnter'];
const KEYS_BACK = ['Escape', 'Backspace'];
const navInput = () => ({
  l: hit('ArrowLeft', 'KeyA'), r: hit('ArrowRight', 'KeyD'), u: hit('ArrowUp', 'KeyW'), d: hit('ArrowDown', 'KeyS'),
  ok: hit(...KEYS_OK), back: hit(...KEYS_BACK),
});

// ---------------------------------------------------------------- shared drawing
function monsterPreview(sp, x, y, maxW, maxH, tier = 0, now = 0, anim = 'idle', maxScale = 1.5) {
  if (SPECIES[sp] && SPECIES[sp].chef) return skillArt(sp, x, y, maxW, maxH);
  if (SPECIES[sp] && SPECIES[sp].arcana) return arcanaArt(sp, x, y, maxW, maxH);
  const bank = sp.frames ? sp : charBank(sp);   // a monster, or a villager (NPC cards), or a bank handed in
  if (!bank) return;
  const seq = bank.anims[anim] ? bank.anims[anim][2] : bank.anims.idle[2];
  const e = seqFrame(seq, now, true);
  const rec = e && bank.frames[e[0]];
  if (!rec) return;
  const s = Math.min(maxScale, maxW / rec[2], maxH / rec[3]);
  // centre the frame inside the box
  const cx = x + maxW / 2 - (rec[4] + rec[2] / 2) * s, cy = y + maxH / 2 - (rec[5] + rec[3] / 2) * s;
  drawRec(img(bank.imgs[Math.min(bank.imgs.length - 1, tier >= 8 ? 3 : tier >= 6 ? 2 : tier >= 4 ? 1 : 0)]), rec, cx, cy, false, s);
}
function drawCardTile(c, x, y, w, h, now, opt = {}) {
  now = CARD_STILL;   // every card is a still image: glow, sheen, sprite and rainbow rank held at one moment
  const col = rankColor(c.tier, now);
  ctx.fillStyle = c.fusion ? '#402a1b' : '#302014'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(x + 2, y + 2, w - 4, h * 0.55);
  ctx.strokeStyle = col; ctx.lineWidth = opt.sel ? 2 : 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (c.fusion) { ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5); }
  if (c.fusion) {
    const parts = c.fusion.slice(0, 3);
    parts.forEach((p, i) => monsterPreview(cardIconSpecies(p), x + 2 + i * (w - 4) / parts.length - 2, y + 9, (w - 4) / parts.length + 4, h - 20, p.tier, now));
  } else monsterPreview(c.sp, x + 3, y + 9, w - 6, h - 20, c.tier, now);
  text(rankStr(c), x + 3, y + 6, col, 8, 'left');
  if (opt.badge) text(opt.badge, x + w - 3, y + 6, '#ffd23f', 8, 'right');
  if (opt.label) text(opt.label, x + w / 2, y + h - 6, '#e8e2cf', 7);
  if (opt.dim) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, w, h); }
}
// C9 (2026-11-27): drawGearTile() removed here, it was never called.
// C9 (2026-11-27): detailLines() removed here, it was never called.
// C9 (2026-11-27): cardDetail() removed here, it was never called.

// ---------------------------------------------------------------- HUD
function drawHUD(a, side, now, label) {
  const left = side === 0;
  const x = left ? 8 : VW - 8 - 170;
  panel(x - 4, 4, 178, 54, 'rgba(201,168,90,0.6)', 'rgba(22,15,9,0.7)');
  text(label, left ? x : x + 170, 12, left ? '#ff8a7a' : '#7fc0ff', 9, left ? 'left' : 'right');
  bar(x, 20, 170, 7, a.hp / a.maxHp, a.hp / a.maxHp > 0.3 ? '#5bd86b' : '#ff5a4e');
  text(`${Math.ceil(a.hp)}/${a.maxHp}`, x + 85, 23.5, '#fff', 7);
  if (a.shield > 0) bar(x, 28, Math.min(170, 170 * a.shield / a.maxHp), 2, 1, '#9fd3ff');
  bar(x, 32, 170, 4, a.mp / a.maxMp, '#4ea8ff');
  const ready = a.fusion && a.fgauge >= 100;
  bar(x, 40, 170, 4, (a.fgauge || 0) / 100, ready ? `hsl(${(now / 4) % 360},90%,60%)` : '#c9a85a');
  text(a.fusion ? (ready ? 'FUSION READY' : 'Fusion') + ` · ${a.fusion.name}` : 'No fusion card equipped', left ? x : x + 170, 51, ready ? '#ffd23f' : '#9a917c', 7, left ? 'left' : 'right');
}
function drawSpellBar(a, keysLbl, x, y, now) {
  for (let i = 0; i < 3; i++) {
    const sp = a.spells[i], bx = x + i * 30;
    ctx.fillStyle = 'rgba(22,15,9,0.8)'; ctx.fillRect(bx, y, 26, 26);
    ctx.strokeStyle = sp ? rankColor(sp.tier, now) : '#555'; ctx.strokeRect(bx + 0.5, y + 0.5, 25, 25);
    if (sp) {
      icon('skills', sp.icon, bx + 1, y + 1);
      if (a.cds[i] > 0) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx + 1, y + 1, 24, 24 * a.cds[i] / sp.cd); }
      if (a.mp < sp.mp) { ctx.fillStyle = 'rgba(20,40,120,0.45)'; ctx.fillRect(bx + 1, y + 1, 24, 24); }
    }
    text(keysLbl[i], bx + 3, y + 4, '#fff', 7, 'left');
  }
  const fx = x + 92;
  ctx.fillStyle = 'rgba(22,15,9,0.8)'; ctx.fillRect(fx, y, 26, 26);
  ctx.strokeStyle = a.fusion && a.fgauge >= 100 ? `hsl(${(now / 4) % 360},90%,60%)` : '#7a6a3a'; ctx.strokeRect(fx + 0.5, y + 0.5, 25, 25);
  if (a.fusion) monsterPreview(cardIconSpecies(a.fusion), fx + 2, y + 2, 22, 22, a.fusion.tier, now);
  text(keysLbl[3], fx + 3, y + 4, '#fff', 7, 'left');
  // dash cooldown
  const dx = fx + 30, cd = (a.dashCd || 0) / 1000;
  ctx.fillStyle = 'rgba(22,15,9,0.8)'; ctx.fillRect(dx, y, 26, 26);
  ctx.strokeStyle = cd > 0 ? '#3a5a6a' : '#9fe8ff'; ctx.strokeRect(dx + 0.5, y + 0.5, 25, 25);
  text('»', dx + 13, y + 14, cd > 0 ? '#4a6a7a' : '#9fe8ff', 14);
  if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(dx + 1, y + 1, 24, 24 * cd); }
  text(keysLbl[4] || 'Dash', dx + 13, y + 31, '#c9c1a8', 6);
}

// ---------------------------------------------------------------- generic list grid
function gridNav(st, n, cols) {
  const k = navInput();
  if (k.l) st.cur = Math.max(0, st.cur - 1);
  if (k.r) st.cur = Math.min(n - 1, st.cur + 1);
  if (k.u) st.cur = Math.max(0, st.cur - cols);
  if (k.d) st.cur = Math.min(n - 1, st.cur + cols);
  st.cur = clamp(st.cur, 0, Math.max(0, n - 1));
  return k;
}

// ---------------------------------------------------------------- zone select / arena / dialog
function arenaMenu() { return { type: 'arena', cur: 0, rank: 3 }; }
const ARENA_OPTS = ['Vs CPU champion', '2 Players — P2 gets a random build', '2 Players — P2 mirrors your build'];
function updateArena(game, m) {
  const k = navInput();
  if (k.u) m.cur = (m.cur + 2) % 3;
  if (k.d) m.cur = (m.cur + 1) % 3;
  if (m.cur !== 2) { if (k.l) m.rank = Math.max(0, m.rank - 1); if (k.r) m.rank = Math.min(9, m.rank + 1); }
  ARENA_OPTS.forEach((o, i) => { if (clicked(120, 100 + i * 50, 400, 40)) { k.ok = true; m.cur = i; } });
  if (k.back) { game.closeMenu(); return; }
  if (k.ok) {
    const pr = game.profile;
    const p2 = m.cur === 2 ? JSON.parse(JSON.stringify(pr)) : randomProfile(CLASS_PICKS()[randi(0, CLASS_PICKS().length - 1)], m.rank);
    game.closeMenu(); game.goArena(p2, m.cur === 0);
  }
}
function drawArenaMenu(game, m, now) {
  ctx.fillStyle = 'rgba(8,8,16,0.85)'; ctx.fillRect(0, 0, VW, VH);
  goldText('VERSUS', VW / 2, 40, 18, { spacing: 3, glow: 'rgba(255,200,80,0.6)' });
  text('Your deck, spells, fusion card and gear come with you. Best of 3 rounds.', VW / 2, 64, '#c9c1a8', 9);
  ARENA_OPTS.forEach((o, i) => {
    const y = 100 + i * 50, on = i === m.cur;
    panel(120, y, 400, 40, on ? '#ffd23f' : '#5a5040', on ? 'rgba(50,40,20,0.95)' : 'rgba(30,20,13,0.92)');
    text(o, 140, y + 14, on ? '#ffd23f' : '#e8e2cf', 11, 'left');
    if (i !== 2) text(`Opponent rank: ◀ ${RANKS[m.rank]} ▶`, 140, y + 29, rankColor(m.rank, now), 9, 'left');
    else text('Same cards, gear and fusion as you', 140, y + 29, '#9a917c', 9, 'left');
  });
  text('P1: WASD · F attack · Q/E/R spells · G fusion · L-Shift dash      P2: Arrows · K attack · I/O/P spells · L fusion · R-Shift dash', VW / 2, 290, '#e8e2cf', 7);
  text('↑↓ choose · ←→ rank · Enter fight · Esc back', VW / 2, 320, '#c9c1a8', 9);
}

function dialogMenu(name, line, role) { return { type: 'dialog', name, line, role, t: 0, who: dialogSpeaker(name, role) }; }
// the townsfolk you are talking to (the nearest one with that name or role), for the talk box's portrait
function dialogSpeaker(name, role) {
  const w = window.GAME && GAME.world, p = w && w.player; if (!w || !p) return null;
  let best = null, bd = 90;
  for (const a of w.actors) if (a.npc != null && D.npcs[a.npc] && (a.label === name || (role && a.role === role))) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } }
  return best;
}
// TALK PORTRAIT: the speaker in a little framed window at the left of the talk box, facing you, idling, softly lit
function drawDialogPortrait(a, x, y, s, now) {
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#402a1b'); g.addColorStop(1, '#1a110b');
  ctx.fillStyle = g; rrect(ctx, x, y, s, s, 5); ctx.fill();
  const rg = ctx.createRadialGradient(x + s / 2, y + s * 0.55, 2, x + s / 2, y + s * 0.55, s * 0.6); rg.addColorStop(0, 'rgba(255,226,160,0.28)'); rg.addColorStop(1, 'rgba(255,226,160,0)');
  ctx.fillStyle = rg; ctx.fillRect(x, y, s, s);
  ctx.save(); rrect(ctx, x + 1, y + 1, s - 2, s - 2, 4); ctx.clip();
  try {
    const f = Object.assign(Object.create(Object.getPrototypeOf(a)), a, { dir: 2, anim: 'idle' }), seq = animSeq(f, 'idle'), e = seqFrame(seq, now, true, 1);
    const k = 2.2; ctx.translate(Math.round(x + s / 2), Math.round(y + s - 6)); ctx.scale(k, k); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    drawBankFrame(D.npcs[a.npc], e, 0, 0);
  } catch (err) {}
  ctx.restore();
  ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.25)'; ctx.lineWidth = 0.6; rrect(ctx, x + 2.5, y + 2.5, s - 5, s - 5, 4); ctx.stroke();
}
// THE WORDS ARRIVE GENTLY: a talk line appears letter by letter (DIALOG_CPS a second); the first Enter shows the rest at once
const DIALOG_CPS = 55, dialogShown = m => Math.floor(m.t * DIALOG_CPS / 1000);
function updateDialog(game, m, dt) {
  m.t += dt;
  if (dialogShown(m) < (m.line || '').length && m.t > 120 && hit(...KEYS_OK, 'Space')) { m.t = ((m.line || '').length + 1) * 1000 / DIALOG_CPS + 160; return; }   // (finish the line first)
  if (m.t > 150 && hit(...KEYS_OK, 'Space')) {
    if (m.pages && m.pages.length) { m.line = m.pages.shift(); m.t = 0; return; }   // more to say
    game.closeMenu();
    if (m.onDone) { m.onDone(); return; }
    if (m.role === 'shop_gear' || m.role === 'shop_item' || m.role === 'shop_weapon' || m.role === 'shop_armor') game.openMenu(shopMenu(m.role));
    else if (m.role === 'cards' || m.role === 'gear') { game.openMenu(inventoryMenu(game)); game.menu.tab = m.role === 'gear' ? 'bag' : 'cards'; }
    else if (m.role === 'altar') game.openMenu(mergeMenu());
    else if (m.role === 'arena') game.openMenu(arenaMenu());
    else if (m.role === 'dojo') startDojoFight(game);
    else if (m.role === 'style') game.openMenu(customMenu(game.profile.cls, game.profile));
    else if (m.role === 'gacha') game.openMenu(gachaMenu());
    else if (m.role === 'quest') game.openMenu(questMenu());
    else if (m.role === 'inn' || m.role === 'heal') {
      const p = game.world.player;
      p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; const fed = healFeeds(game, 1);
      if (m.role === 'heal') { p.buffAtk = 60000; game.toast(`Healed! +25% attack for 60 s${fedNote(fed)}`, '#8fffd0'); }
      else { game.save(); game.toast(`Fully rested${fedNote(fed)} — progress saved`, '#ffe9a8'); }
      game.world.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: m.role === 'heal' ? '#8fffd0' : '#ffe9a8' });
    }
  }
  if (hit('Escape')) game.closeMenu();
}
// Zenonia 2's message window (assets/ui_dialog.png: stone panel, silver frame, filigree corners) drawn as a 9-slice
const UI_DIALOG = img('assets/ui_dialog.png'), UI_TAB = img('assets/ui_tab.png');
function nineSlice(im, sc, x, y, w, h, dst) {   // sc = source corner px, dst = corner size on screen
  if (!im || !im.complete || !im.naturalWidth) { ctx.fillStyle = 'rgba(20,20,24,0.95)'; ctx.fillRect(x, y, w, h); return; }
  const W = im.naturalWidth, H = im.naturalHeight, mw = W - 2 * sc, mh = H - 2 * sc;
  const sx = [0, sc, W - sc], sw = [sc, mw, sc], dx = [x, x + dst, x + w - dst], dw = [dst, w - 2 * dst, dst];
  const sy = [0, sc, H - sc], sh = [sc, mh, sc], dy = [y, y + dst, y + h - dst], dh = [dst, h - 2 * dst, dst];
  ctx.save(); ctx.imageSmoothingEnabled = true;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.drawImage(im, sx[c], sy[r], sw[c], sh[r], dx[c], dy[r], dw[c], dh[r]);
  ctx.restore();
}
// KENNEY'S FANTASY BORDERS (CC0): a white 48x48 frame cut 3x3 (16px cells) and tinted per screen, its fine blocky lines
// drawn at a whole-pixel scale so they sit on the game's pixel grid. opt: { top, bot } the tint, fill the window's colour.
const KFRAME = { src: 'assets/ui_border_006.png', div: 'assets/ui_divider.png', cell: 16, scale: 1.5 }, KTINT = {};
function kTint(src, top, bot) {
  const key = `${src}|${top}|${bot}`; if (KTINT[key]) return KTINT[key];
  const im = img(src); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; const G = g.createLinearGradient(0, 0, 0, c.height); G.addColorStop(0, top); G.addColorStop(1, bot); g.fillStyle = G; g.fillRect(0, 0, c.width, c.height);
  return (KTINT[key] = c);
}
// the inside of every game window (a screen can still ask for its own fill)
let WIN_FILL = '#22160f';   // dark cocoa (the user's pick, 2026-11-06; it was purple-navy #141020)
function kFrame(x, y, w, h, opt = {}) {
  const top = opt.top || '#fff0b0', bot = opt.bot || '#c08a30', im = kTint(KFRAME.src, top, bot), dark = kTint(KFRAME.src, '#0a0810', '#0a0810');
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8 * RES; ctx.shadowOffsetY = 2 * RES; ctx.fillStyle = opt.fill || WIN_FILL; ctx.fillRect(x + 4, y + 4, w - 8, h - 8); ctx.restore();
  if (!im) return; const C = KFRAME.cell, D = C * KFRAME.scale, midW = w - D * 2, midH = h - D * 2;
  const piece = (I, ox, oy) => {
    const X = [x + ox, x + D + ox, x + w - D + ox], Y = [y + oy, y + D + oy, y + h - D + oy], DW = [D, midW, D], DH = [D, midH, D];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (r !== 1 || c !== 1) ctx.drawImage(I, c * C, r * C, C, C, X[c], Y[r], DW[c], DH[r]);
  };
  ctx.save(); ctx.imageSmoothingEnabled = false; piece(dark, 1, 1); piece(im, 0, 0); ctx.restore();
}
function kDivider(cx, y, half, top, bot) {   // a pair of fading ornaments reaching out from a title
  const im = kTint(KFRAME.div, top, bot); if (!im) return; const H = im.height * 1.5, W = im.width * 1.5 * 0.6;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, cx - half - W, y - H / 2, W, H); ctx.translate(cx + half + W, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, y - H / 2, W, H); ctx.restore();
}
// every game window: the Kenney frame, gold unless a screen asks for its own colours
function zWindow(x, y, w, h, opt) { kFrame(x, y, w, h, opt); }
// THE OPEN LOOK (2026-12-31, the user's pick C): no frame, the game goes dark behind the whole page. zOpen: home.js panelMenu, the tower's pages.
// zPage: a page in the middle of the screen (settings, the journal, the diary, caves …). zCard: a small card over the game keeps the window's frame.
function zOpen(mid) {
  const g = ctx.createLinearGradient(0, 0, VW, 0); if (mid) { g.addColorStop(0, 'rgba(22,13,7,0.8)'); g.addColorStop(0.28, 'rgba(22,13,7,0.96)'); g.addColorStop(0.72, 'rgba(22,13,7,0.96)'); g.addColorStop(1, 'rgba(22,13,7,0.8)'); }
  else { g.addColorStop(0, 'rgba(22,13,7,0.97)'); g.addColorStop(0.58, 'rgba(22,13,7,0.94)'); g.addColorStop(1, 'rgba(22,13,7,0.89)'); }
  ctx.fillStyle = g; ctx.fillRect(-VW, -VH, VW * 3, VH * 3);
}
function zPage() { zOpen(true); }
function zCard(x, y, w, h) { const y0 = Math.max(2, y - 6), y1 = Math.min(VH - 2, y + h + 6); zWindow(x - 8, y0, w + 16, y1 - y0); }
// the HUD's art: 'Tiny RPG - Mana Soul GUI' by tiopalada (CC0). hudNine: a 96x96 sheet cut 3x3 at scale k; hudBar: a bar
// frame stretched sideways, its ends kept whole.
function hudNine(src, x, y, w, h, k) {
  const im = img(src); if (!im || !im.complete || !im.naturalWidth) return false;
  const C = 32, D = C * k, X = [x, x + D, x + w - D], Y = [y, y + D, y + h - D], W = [D, w - D * 2, D], H = [D, h - D * 2, D];
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.drawImage(im, c * C, r * C, C, C, X[c], Y[r], W[c], H[r]);
  ctx.restore(); return true;
}
function hudBar(src, x, y, w, edge = 14) {
  const im = img(src); if (!im || !im.complete || !im.naturalWidth) return;
  const iw = im.naturalWidth, ih = im.naturalHeight;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, 0, 0, edge, ih, x, y, edge, ih); ctx.drawImage(im, edge, 0, iw - edge * 2, ih, x + edge, y, w - edge * 2, ih); ctx.drawImage(im, iw - edge, 0, edge, ih, x + w - edge, y, edge, ih);
  ctx.restore();
}
function zTab(x, y, w, h) { nineSlice(UI_TAB, 24, x, y, w, h, 12); }
function drawDialog(game, m, now) {
  zWindow(48, 250, 544, 96);
  zTab(62, 238, Math.max(90, textW(m.name, 10) + 30), 22);
  text(m.name, 77, 249.5, '#e8eef8', 10, 'left');
  const pic = m.who && !m.who.away ? 72 : 0;   // (with the speaker's portrait, the words move over to make room)
  if (pic) drawDialogPortrait(m.who, 62, 264, pic, now);
  let left = dialogShown(m);   // (the lines are laid out whole, so words never jump from one row to the next as they appear)
  wrap(m.line, 500 - pic, 10).forEach((ln, i) => { if (left <= 0) return; text(ln.slice(0, left), 70 + pic, 280 + i * 15, '#f0ece2', 10, 'left', false); left -= ln.length + 1; });
  if (dialogShown(m) >= (m.line || '').length) text('▼', 572, 332 + Math.sin(now / 150) * 1.5, '#d8e0ee', 9);
}

// ---------------------------------------------------------------- title & class select
function updateTitle(game, m) {
  if (typeof netGuestBoot === 'function' && netGuestBoot(game)) return;   // reloaded into a host's world to join (net.js)
  const k = navInput();
  const has = !!game.saved;
  // J4: the choices in order: NEW GAME, CONTINUE (with a hero), and the HEROES pill (2: the save slots, saveslots.js)
  // (the great magic circle, titlecircle.js: SETTINGS, GUIDE and RANKING are 10, 11 and 12 in the list, and the buttons sit in new places)
  const TCB = typeof TC === 'object' ? TC : null;
  const L = [0].concat(has ? [1] : [], typeof slotsOpen === 'function' ? [2] : [], TCB ? [10, 11, 12] : []);
  if (k.u || k.d) { const i = Math.max(0, L.indexOf(m.cur)); m.cur = L[(i + (k.d ? 1 : L.length - 1)) % L.length]; }
  if (TCB && (k.l || k.r) && m.cur >= 10) m.cur = 10 + (m.cur - 10 + (k.r ? 1 : 2)) % 3;
  else if (TCB && (k.l || k.r) && has && m.cur < 2) m.cur = 1 - m.cur;
  if (!L.includes(m.cur)) m.cur = 0;
  if (TCB) {
    const B0 = tcBtnRect(game, 0); if (clicked(B0.x, B0.y, B0.w, B0.h)) { m.cur = 0; k.ok = true; }
    if (has && clicked(TCB.btn[1].x, TCB.btn[1].y, TCB.btn[1].w, TCB.btn[1].h)) { m.cur = 1; k.ok = true; }
    TCB.small.forEach((B, i) => { if (clicked(B.x, B.y, B.w, B.h)) { m.cur = 10 + i; k.ok = true; } });
  } else {
    if (clicked(240, 214, 160, 24)) { m.cur = 0; k.ok = true; }
    if (has && clicked(240, 246, 160, 24)) { m.cur = 1; k.ok = true; }
  }
  if (k.ok && m.cur >= 10 && TCB) { tcSmall(game, m.cur - 10); return; }
  if (k.ok) {
    if (m.cur === 2) { slotsOpen(game, m); return; }
    // LIST2 item 11: CONTINUE takes a hero under a week old straight into the world (main.js goContinue), everyone else to the lobby
    if (m.cur === 1 && has) { game.profile = game.saved; game.closeMenu(); if (typeof game.goContinue === 'function') game.goContinue(); else game.goHub(); }
    else game.menu = { type: 'class', cur: 0 };
  }
}
const TITLE_LOGO = { src: 'assets/title_logo.png', w: 336, h: 183, y: 4 };
const TITLE_FAN = { x: 352, y: 332, r: 200, w: 64, h: 92, tilt: 0.29, n: 5 };   // one fan, all cards turning about the same point below the name (in the logo image's pixels), each laid over the one to its left
// The title: the town behind a dusky vignette, slow light rays from above, a fan of cards behind a gold logo that
// catches a sweep of light, motes drifting up, the saved hero on a glowing stone, and ornate buttons.
function drawTitle(game, m, now) {
  // (the great magic circle, js/titlecircle.js, 2026-11-27: when it's loaded it draws the whole title screen; below is the old one)
  if (typeof tcDraw === 'function') return tcDraw(game, m, now);
  // vignette and a deep blue-violet wash, darker at the edges and the foot
  const vg = ctx.createRadialGradient(VW / 2, VH * 0.42, 60, VW / 2, VH * 0.45, VW * 0.7);
  vg.addColorStop(0, 'rgba(30,20,13,0.5)'); vg.addColorStop(1, 'rgba(4,2,12,0.92)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); ctx.fillStyle = 'rgba(6,3,14,0.82)'; ctx.fillRect(0, 0, VW, VH);   // nearly black, so the logo stands out as in its design
  const fg = ctx.createLinearGradient(0, VH * 0.55, 0, VH); fg.addColorStop(0, 'rgba(4,2,12,0)'); fg.addColorStop(1, 'rgba(4,2,12,0.8)');
  ctx.fillStyle = fg; ctx.fillRect(0, VH * 0.55, VW, VH * 0.45);
  // light rays from above
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = VW * (0.12 + i * 0.13) + Math.sin(now / 3000 + i) * 18, w = 26 + 14 * Math.sin(now / 1700 + i * 2);
    const g = ctx.createLinearGradient(0, 0, 0, VH * 0.8); g.addColorStop(0, `rgba(255,220,150,${0.12 + 0.05 * Math.sin(now / 900 + i)})`); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w / 2, 0); ctx.lineTo(x + w / 2, 0); ctx.lineTo(x + w * 1.6 + 30, VH * 0.8); ctx.lineTo(x - w * 0.4 + 30, VH * 0.8); ctx.fill();
  }
  // motes drifting up
  for (let i = 0; i < 46; i++) { const k = ((now / (5000 + (i % 7) * 900)) + i * 0.137) % 1, x = (i * 131.7 + Math.sin(now / 1400 + i) * 14) % VW, y = VH - k * (VH + 20);
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillStyle = i % 4 ? '#ffe9a8' : '#bfe0ff'; ctx.fillRect(x, y, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5); }
  ctx.restore();
  // the logo (assets/title_logo.png, the player's own Gemini design): golden wings and a fan of cards behind ZENONIA in gold, ゼノニア slashed across it in red,
  // CARD HUNTERS beneath; a warm glow breathing behind it and a light sweeping over it now and then
  const cx = VW / 2, LG = TITLE_LOGO, li = img(LG.src);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(cx, LG.y + LG.h * 0.55, 10, cx, LG.y + LG.h * 0.55, 190); lg.addColorStop(0, `rgba(255,190,90,${0.22 + 0.06 * Math.sin(now / 700)})`); lg.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = lg; ctx.fillRect(cx - 200, LG.y, 400, LG.h); ctx.restore();
  // the fan of cards behind the name: the game's own card backs, the Z card, where the design drew its cards
  LG.cards = () => { if (typeof drawCardBack === 'function') { const F = TITLE_FAN, k = LG.w / 707, w = F.w * k, h = F.h * k; for (let i = 0; i < F.n; i++) { const t = (i - (F.n - 1) / 2) * F.tilt; ctx.save(); ctx.translate(cx - LG.w / 2 + F.x * k, LG.y + F.y * k); ctx.rotate(t); ctx.translate(0, -F.r * k); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5 * RES; drawCardBack(-w / 2, -h / 2, w, h, now); ctx.restore(); } } };
  if (li && li.complete && li.naturalWidth) {
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; LG.cards(); ctx.drawImage(li, cx - LG.w / 2, LG.y, LG.w, LG.h);   // the cards first, so the wings and the name lie over them
    const k2 = (now % 5200) / 1600; if (k2 < 1) {   // the sweep of light, masked to the logo's own shape (filled as a plain rectangle it showed as a glowing box)
      const S = 2, oc = TITLE_LOGO.sweep || (TITLE_LOGO.sweep = document.createElement('canvas')), g = oc.getContext('2d'); oc.width = LG.w * S; oc.height = LG.h * S;
      const bx = (k2 * 1.5 - 0.25) * LG.w * S, band = g.createLinearGradient(bx - 40 * S, 0, bx + 40 * S, 0);
      band.addColorStop(0, 'rgba(255,240,200,0)'); band.addColorStop(0.5, 'rgba(255,240,200,0.3)'); band.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = band; g.fillRect(0, 0, oc.width, oc.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(li, 0, 0, oc.width, oc.height);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(oc, cx - LG.w / 2, LG.y, LG.w, LG.h);
    }
    ctx.restore();
  }
  // the saved hero, on a glowing stone at the left
  if (game.saved) {
    const hx = 112, hy = 268;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, 46); hg.addColorStop(0, 'rgba(255,214,120,0.5)'); hg.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(hx, hy, 46, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#48301e'; ctx.beginPath(); ctx.ellipse(hx, hy + 2, 26, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#7a7490'; ctx.beginPath(); ctx.ellipse(hx, hy, 24, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    try { drawPlayerPreview(game.saved.cls, game.saved.look || {}, 3, 'idle', 2, hx, hy, 2.4, now); } catch (e) {}
    text(`${(game.saved.look && game.saved.look.name) || 'Hero'}${game.saved.look && game.saved.look.title ? ' ' + game.saved.look.title : ''}`, hx, hy + 18, '#fff4e0', 8);
    text(`Lv ${game.saved.lv || 1} ${className(game.saved.cls)}`, hx, hy + 29, '#e8be64', 7);
  }
  // ornate buttons
  const opts = game.saved ? ['New Game', 'Continue'] : ['New Game'];
  opts.forEach((o, i) => {
    const on = m.cur === i, bx = cx - 80, by = 214 + i * 32, bw = 160, bh = 24;
    ctx.save(); ctx.shadowColor = on ? '#ffd25a' : 'rgba(0,0,0,0.7)'; ctx.shadowBlur = (on ? 10 : 4) * RES;
    const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, on ? '#6a4a1a' : '#402a1b'); g.addColorStop(0.55, on ? '#3a2408' : '#281a11'); g.addColorStop(1, '#0c0814');
    ctx.fillStyle = g; rrect(ctx, bx, by, bw, bh, 6); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx + 6, by + 1.8); ctx.lineTo(bx + bw - 6, by + 1.8); ctx.stroke();
    ctx.strokeStyle = goldFrameGrad(by, bh); ctx.lineWidth = 1.3; rrect(ctx, bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2, 6); ctx.stroke();
    if (on) for (const dx of [-12, bw + 12]) { ctx.fillStyle = '#ffd25a'; const ax = bx + dx, ay = by + bh / 2, s = dx < 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(ax, ay - 4); ctx.lineTo(ax + 6 * s, ay); ctx.lineTo(ax, ay + 4); ctx.fill(); }
    text(o.toUpperCase(), cx, by + bh / 2 + 0.4, on ? '#ffe9a8' : '#d8d0c0', 10);
  });
  if (game.saved) text(`${game.saved.cards.length} cards · ${game.saved.stats.kills} kills`, cx, 286, '#9a917c', 7.5);
  text('Built from the original Zenonia sprites (Gamevil, 2009) — fan project, not for distribution', VW / 2, 346, '#6a6352', 7);
  if (typeof GAME_VERSION !== 'undefined') text(`v${GAME_VERSION}`, VW - 8, 346, '#8a7a5a', 7, 'right');   // (credits.js)
}
// Draw a player preview (body + glowing weapon + fx) for class/look at (x, y) feet position.
function drawPlayerPreview(cls, look, wlook, anim, dir, x, y, scale, now, center = false) {
  const B = playerBanks(cls, look, wlook);
  const seq = (B.anims[anim] || B.anims.idle)[dir];
  const e = seqFrame(seq, now, true); if (B.body && B.body.den) { scale = denFit(B.body, scale); DENS.crisp = true; }   // (a finely drawn hero keeps his pixels sharp: core.js)
  if (center && e) { const r = B.body.frames[e[0]]; if (r) x -= (e[2] + r[4] + r[2] / 2) * scale; }   // centre the body (not its weapon) on x
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  if (B.aura) drawAura(0, 0, B.aura, now);
  if (B.focus && dir === 0) { const [fx, fy] = focusHand(dir); drawHeldFocus(B, fx, fy, false, now); }   // (facing away: behind him)
  const order = (weaponBehind(cls, dir, anim, e && e[0]) ? [B.weapon, B.body, B.fx] : [B.body, B.weapon, B.fx]).filter(Boolean);
  for (const b of order) {
    if (b === B.weapon && B.glow) { ctx.save(); ctx.filter = B.glow; drawBankFrame(b, e, 0, 0); ctx.restore(); }
    else drawBankFrame(b, b === B.fx ? fxEntry(e) : e, 0, 0);
  }
  if (B.focus && dir !== 0) { const [fx, fy] = focusHand(dir); drawHeldFocus(B, fx, fy, false, now); }   // the orb / tome held in the hand
  ctx.restore(); DENS.crisp = false;
}

// Choose your hero: the chosen hero stands large in a spotlight on the left (turning through its facings, on a
// glowing stone, with its name in gold, its blurb and stat bars), the roster of portrait cards on the right.
const CLS_COLS = 4, CLS_CW = 76, CLS_CH = 68, CLS_X0 = 316, CLS_Y0 = 52;   // (four rows of four fit above the hint line)
const clsCell = i => ({ x: CLS_X0 + (i % CLS_COLS) * (CLS_CW + 4), y: CLS_Y0 + Math.floor(i / CLS_COLS) * (CLS_CH + 4), w: CLS_CW, h: CLS_CH });
function updateClass(game, m) {
  // (the roster lists only the heroes still offered, CLASS_PICKS; m.cur stays a class index)
  const k = navInput(), L = CLASS_PICKS(), n = L.length; let pos = Math.max(0, L.indexOf(m.cur));
  if (k.l) pos = (pos + n - 1) % n;
  if (k.r) pos = (pos + 1) % n;
  if (k.u) pos = (pos + n - CLS_COLS) % n;
  if (k.d) pos = (pos + CLS_COLS) % n;
  m.cur = L[pos];
  for (let j = 0; j < n; j++) { const C = clsCell(j); if (clicked(C.x, C.y, C.w, C.h)) { if (m.cur === L[j]) k.ok = true; m.cur = L[j]; } }
  if (clicked(70, 300, 160, 24)) k.ok = true;
  if (k.back) game.menu = { type: 'title', cur: game.saved ? 1 : 0 };   // (back to the title with CONTINUE picked)
  if (k.ok) {
    if (game.saved && !m.sure) { m.sure = true; return; }   // (the warning box in drawClass asks first)
    // ONBOARDING 5: a short name-and-START step first (firstday.js); "Customize look" there opens this full editor
    // (2026-12-26, the 30 minute list R3: play before naming. The partners come at once; NAME & LOOK there opens that step)
    if (typeof fdQuickMenu === 'function' && typeof nameTick === 'function') { const q = fdQuickMenu(game, m.cur); q.random = true; q.fdCur = 1; game.menu = fdStarterMenu(q); } else game.menu = typeof fdQuickMenu === 'function' ? fdQuickMenu(game, m.cur) : customMenu(m.cur, null);
  }
}
function drawClass(game, m, now) {
  // backdrop: dark wash, slow light rays, motes
  const vg = ctx.createRadialGradient(VW * 0.25, VH * 0.55, 30, VW / 2, VH / 2, VW * 0.75);
  vg.addColorStop(0, 'rgba(48,32,20,0.78)'); vg.addColorStop(1, 'rgba(4,2,12,0.96)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const x = 60 + i * 50 + Math.sin(now / 2500 + i) * 10, g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, `rgba(255,214,140,${0.1 + 0.04 * Math.sin(now / 800 + i)})`); g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 70, VH); ctx.lineTo(x + 30, VH); ctx.fill(); }
  for (let i = 0; i < 30; i++) { const k = ((now / (6000 + (i % 5) * 900)) + i * 0.21) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = '#ffe9a8'; ctx.fillRect((i * 97) % VW, VH - k * VH, 1.5, 1.5); }
  ctx.restore();
  goldTitle('CHOOSE YOUR HERO', VW / 2, 24, 16, now);
  const C = CLASSES[m.cur], cx = 150, cy = 214;
  // the spotlight
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const sg = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy, 120); sg.addColorStop(0, 'rgba(255,220,150,0.28)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - 130, cy - 160, 260, 200);
  const pg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 60); pg.addColorStop(0, C.z2 ? 'rgba(140,200,255,0.55)' : 'rgba(255,214,120,0.55)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, cy, 60, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#382518'; ctx.beginPath(); ctx.ellipse(cx, cy + 3, 40, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6488'; ctx.beginPath(); ctx.ellipse(cx, cy, 38, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, 38, 9, 0, 0, Math.PI * 2); ctx.stroke();
  const dir = [2, 1, 0, 3][Math.floor(now / 1500) % 4];
  drawPlayerPreview(m.cur, null, 3, 'idle', dir, cx, cy, 4.2, now, true);
  goldTitle(C.name.toUpperCase(), cx, 52, 15, now);
  text(C.title || ({ melee: 'Warrior', mage: 'Caster', summoner: 'Summoner', fist: 'Brawler' }[C.style] || ''), cx, 68, '#8fd0ff', 8);
  // blurb and stat bars under the stone
  wrap(C.blurb, 230, 7).slice(0, 2).forEach((ln, j) => text(ln, cx, 236 + j * 10, '#d8d0c0', 7, 'center', false));
  // living stat bars: they slide to the new hero's values (numbers counting along), a light runs along them, and the
  // part a switch gained flashes green, the part it lost red
  const bars = [['hp', 'HP', C.hp, 170, '#ff6a6a'], ['mp', 'MP', C.mp, 170, '#6aa8ff'], ['atk', 'ATK', C.atk, 12, '#ffb84a'], ['spd', 'SPD', C.spd, 90, '#8fff8a']];
  m.bv = m.bv || {}; m.bprev = m.bprev || {};
  if (m.lastCur !== m.cur) { for (const [k] of bars) m.bprev[k] = m.bv[k] != null ? m.bv[k] : 0; m.lastCur = m.cur; m.bt = now; }
  bars.forEach(([k, lbl, v, mx, col], j) => { const y = 262 + j * 9, bx = 66, W2 = 140;
    const cur = m.bv[k] = m.bv[k] == null ? 0 : m.bv[k] + (v - m.bv[k]) * 0.14, f = Math.min(1, cur / mx), from = Math.min(1, (m.bprev[k] || 0) / mx), tgt = Math.min(1, v / mx);
    text(lbl, bx, y, '#c9c1a8', 6.5, 'left');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, bx + 26, y - 3.5, W2, 7, 3); ctx.fill();
    const flashK = Math.max(0, 1 - (now - (m.bt || 0)) / 900);
    if (flashK > 0 && Math.abs(tgt - from) > 0.01) { ctx.fillStyle = tgt > from ? `rgba(120,255,140,${0.6 * flashK})` : `rgba(255,90,90,${0.6 * flashK})`; ctx.fillRect(bx + 26 + W2 * Math.min(from, tgt), y - 3.5, W2 * Math.abs(tgt - from), 7); }
    const g = ctx.createLinearGradient(bx + 26, 0, bx + 26 + W2, 0); g.addColorStop(0, col); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; rrect(ctx, bx + 26, y - 3.5, Math.max(2, W2 * f), 7, 3); ctx.fill();
    ctx.save(); ctx.beginPath(); rrect(ctx, bx + 26, y - 3.5, Math.max(2, W2 * f), 7, 3); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const sx = bx + 26 + ((now / 1400 + j * 0.2) % 1.3) * W2 - 20, sh = ctx.createLinearGradient(sx, 0, sx + 20, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(sx, y - 3.5, 20, 7); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx + 28, y - 3, Math.max(0, W2 * f - 4), 1);
    text(String(Math.round(cur)), bx + 174, y, '#fff4e0', 6.5, 'left'); });
  // the pick button
  const B = { x: 70, y: 300, w: 160, h: 24 };
  ctx.save(); ctx.shadowColor = '#ffd25a'; ctx.shadowBlur = (6 + 3 * Math.sin(now / 300)) * RES;
  const bg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); bg.addColorStop(0, '#6a4a1a'); bg.addColorStop(0.55, '#3a2408'); bg.addColorStop(1, '#0c0814');
  ctx.fillStyle = bg; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = goldFrameGrad(B.y, B.h); ctx.lineWidth = 1.3; rrect(ctx, B.x + 0.6, B.y + 0.6, B.w - 1.2, B.h - 1.2, 6); ctx.stroke();
  text(m.sure ? 'OVERWRITE SAVE? (Enter)' : 'CHOOSE  ▸', B.x + B.w / 2, B.y + B.h / 2 + 0.4, m.sure ? '#ff9a8a' : '#ffe9a8', 9);
  // the roster
  CLASS_PICKS().forEach((i, j) => {
    const K = CLASSES[i], R = clsCell(j), on = m.cur === i, hx = R.x + R.w / 2;
    ctx.save(); ctx.shadowColor = on ? '#ffd25a' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 9 : 3) * RES;
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, on ? '#4a3418' : K.z2 ? '#3c2819' : '#382518'); g.addColorStop(1, '#0c0814');
    ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 6); ctx.fill(); ctx.restore();
    ctx.strokeStyle = on ? goldFrameGrad(R.y, R.h) : K.z2 ? '#4a6a8a' : '#5a5040'; ctx.lineWidth = on ? 1.6 : 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 6); ctx.stroke();
    ctx.save(); ctx.beginPath(); rrect(ctx, R.x + 2, R.y + 2, R.w - 4, R.h - 22, 5); ctx.clip();
    drawPlayerPreview(i, null, on ? 3 : 0, 'idle', 2, hx, R.y + R.h - 24, 1.5, on ? now : 0);
    ctx.restore();
    text(K.name, hx, R.y + R.h - 14, on ? '#ffe9a8' : '#e8e2cf', 7.5);
    if (K.title) text(K.title, hx, R.y + R.h - 5, K.z2 ? '#8fd0ff' : '#c9b89a', 5.8);
  });
  text('Zenonia heroes, the Zenonia 2 heroes (blue) and more · ←→↑↓ choose · Enter pick · Esc back', VW / 2, 346, '#9a917c', 7);
  if (m.sure && game.saved) {   // a new hero REPLACES the saved one: say so plainly, not just in a passing toast
    const S = game.saved, who = (S.look && S.look.name) || 'your hero', x = VW / 2 - 170, y = 132;
    ctx.fillStyle = 'rgba(40,8,10,0.95)'; rrect(ctx, x, y, 340, 70, 8); ctx.fill(); ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 1.5; rrect(ctx, x + 0.75, y + 0.75, 338.5, 68.5, 8); ctx.stroke();
    text('START A NEW GAME?', VW / 2, y + 14, '#ffb0a0', 11);
    text(`This REPLACES ${who} (Lv ${S.lv || 1}, ${(S.gold || 0).toLocaleString()} G) for good.`, VW / 2, y + 34, '#ffe9a8', 8);
    text('Enter: yes, replace them  ·  Esc: no, go back', VW / 2, y + 52, '#ff9a8a', 8);
  }
}

// ---------------------------------------------------------------- customization (new game, or the town Stylist)
// Name and title, who you look like (charmake.js), hair / outfit / skin colour or that character's head and colours, a weapon glow and
// an aura; Randomize rolls a whole new look.
function customMenu(cls, profile) {
  const C = CLASSES[cls], lk = profile && profile.look || {};
  const ch = lk.char || {}, out = { type: 'custom', cls, edit: !!profile, row: 0, dirT: 0, char: ch.id || null, head: ch.head || null,
    name: lk.name || (C.chef ? 'Chef Daddy' : 'Hero'), title: lk.title || '', hair: lk.hair || C.hair, outfit: lk.outfit || C.outfit,
    skin: lk.skin || 'orig', wglow: lk.wglow || 'none', aura: lk.aura || 'none', wart: lk.wart != null ? lk.wart : null };
  charBins(out).forEach((b, i) => { out['c' + i] = (ch.paint || {})[b.bin] || 'orig'; });
  // part colours (heroparts.js): saved ones, or for a look made before parts, its old hair / outfit / skin carried over
  const P = ch.parts || (ch.id || C.sheet ? {} : { hair: lk.hair || C.hair, pants: lk.outfit || C.outfit, outfit: lk.outfit || C.outfit, skin: lk.skin });   // (Chef Daddy's own sheet never took those colours)
  for (const p in HERO_PART_NAMES) out['p_' + p] = P[p] && heroPartSet(p)[P[p]] ? P[p] : 'orig';
  out.startKey = customLookKey(lookOf(out));   // (the Now figure: what you wore when the Stylist opened)
  return out;
}
// the colour rows: a hero body's parts (heroparts.js: its own and its head's), else the older rows (colours by hue for a
// villager or monster costume, hair / outfit / skin for a class with no part table)
const customBodyId = m => m.char || classBodyId(m.cls);
function customPartRows(m) { const have = new Set([...heroPartsOf(customBodyId(m)), ...heroPartsOf(m.head)]); return Object.keys(HERO_PART_NAMES).filter(p => have.has(p)).map(p => 'p_' + p); }
const customColourRows = m => { const P = customPartRows(m); return P.length ? P : m.char ? charBins(m).map((_, i) => 'c' + i) : ['hair', 'outfit', 'skin']; };
// (2026-11-20, the user: "remove head and body from character create menu") a new hero wears the class's own body and head;
// the Body and Head rows stay only at the Stylist (m.edit), so a saved hero keeps and can still change theirs
const customRows = m => ['name', 'title', ...(m.edit ? ['char', 'head'] : []), ...customColourRows(m), 'wglow', 'aura', ...(m.edit && typeof weaponLookOk === 'function' && weaponLookOk(m.cls) ? ['wart'] : []), ...(m.edit ? ['wardrobe'] : []), 'done'];   // (Wardrobe: the Stylist only, three saved looks) (hero parts creator, charmake.js: a body and a head from the full heroes, then that body's own colours; the class look keeps hair / outfit / skin)
const CUSTOM_LABEL = { wart: 'Weapon look', wardrobe: 'Wardrobe', name: 'Name', title: 'Title', char: 'Body', head: 'Head', hair: 'Hair', outfit: 'Outfit', skin: 'Skin', wglow: 'Weapon glow', aura: 'Aura' };
const CUSTOM_SETS = m => ({ ...Object.fromEntries(charBins(m).map((_, i) => ['c' + i, [STYLE_IDS, STYLE_COLORS]])), ...Object.fromEntries(Object.keys(HERO_PART_NAMES).map(p => ['p_' + p, p === 'skin' ? [Object.keys(SKIN_TONES), SKIN_TONES] : [STYLE_IDS, STYLE_COLORS]])), hair: [STYLE_IDS, STYLE_COLORS], outfit: [STYLE_IDS, STYLE_COLORS], skin: [Object.keys(SKIN_TONES), SKIN_TONES],
  wglow: [Object.keys(WEAPON_GLOWS), WEAPON_GLOWS], aura: [Object.keys(AURAS), AURAS] });
// the glint: a hidden near-white colour (not one of the swatches) shown for CUSTOM_GLINT.ms out of every .every ms
const CUSTOM_GLINT = { ms: 380, every: 1400 };
STYLE_COLORS.glint = { name: 'Glint', swatch: null, hidden: true, h: 48, s: 0.3, l: 1.5 };
// the preview: click a move label to hold it (again to let the moves cycle), click the hero or press Q / E (not while typing the name) to turn
const CUSTOM_FACES = [2, 1, 0, 3];   // front, right, back, left: the order it turns through
function customPreviewInput(m, row) {
  CUSTOM_MOVES.list.forEach((_, i) => { if (clicked(160 + (i - 1.5) * 46 - 20, 65, 40, 14)) m.move = m.move === i ? null : i; });
  const turn = k => { const cur = m.face != null ? m.face : CUSTOM_FACES[Math.floor(m.dirT / (CUSTOM_MOVES.ms * CUSTOM_MOVES.list.length)) % 4]; m.face = CUSTOM_FACES[(CUSTOM_FACES.indexOf(cur) + k + 4) % 4]; };
  if (clicked(60, 110, 200, 150)) turn(1);
  if (row !== 'name') { if (hit('KeyQ')) turn(-1); if (hit('KeyE')) turn(1); }
}
// the name dice (click the 🎲 at the end of the Name row): soft fantasy names, never the one you already have
const HERO_NAMES = ['Aria', 'Bram', 'Cael', 'Dawn', 'Elio', 'Fern', 'Gale', 'Hazel', 'Ione', 'Juniper', 'Kai', 'Lumi', 'Mira', 'Nell', 'Orin', 'Pip',
  'Quill', 'Rowan', 'Sable', 'Tamsin', 'Ulla', 'Vale', 'Wren', 'Yuki', 'Zephyr', 'Ash', 'Briar', 'Clove', 'Dusk', 'Ember', 'Finch', 'Ivy', 'Lark',
  'Moss', 'Noa', 'Opal', 'Pell', 'Rune', 'Sage', 'Teo', 'Willow', 'Hollis', 'Marlo', 'Sorrel', 'Linden', 'Poppy', 'Cobalt', 'Nimbus'];
function randomHeroName(cur) { const L = HERO_NAMES.filter(n => n !== cur); return L[Math.floor(Math.random() * L.length)]; }
const customLookKey = L => JSON.stringify({ ...L, name: 0, title: 0 });
const CUSTOM_MOVES = { ms: 1500, list: [['idle', 'Idle'], ['walk', 'Walk'], ['atk1', 'Attack'], ['cast', 'Cast']] };
const CUS = { x: 316, lx: 316, sx: 388, sw: 19, y0: 54, dy: 20, done: { x: 330, y: 294, w: 130, h: 24 }, rnd: { x: 470, y: 294, w: 110, h: 24 } };
const cusY = r => CUS.y0 + r * CUS.dy;
// WARDROBE (the Stylist): three saved looks, pr.wardrobe = [look | null] x3. On its row ←→ picks a slot; Enter or a click wears a
// saved look (name and title stay) or saves into an empty slot; V saves the current look into the chosen slot, over what is there.
const WARDROBE = { n: 3, w: 62, gap: 4 };
const wardSlot = (i, y) => ({ x: CUS.sx + i * (WARDROBE.w + WARDROBE.gap), y: y - 2, w: WARDROBE.w, h: 18 });
function wardrobeOf(game) { const pr = game.profile; if (!pr) return null; pr.wardrobe = pr.wardrobe || []; while (pr.wardrobe.length < WARDROBE.n) pr.wardrobe.push(null); return pr.wardrobe; }
function wardrobeWear(m, L) {
  for (const k of ['hair', 'outfit', 'skin', 'wglow', 'aura']) if (L[k]) m[k] = L[k];
  m.wart = L.wart != null && (typeof weaponLookMax !== 'function' || L.wart <= weaponLookMax(GAME.profile)) ? L.wart : null;
  m.char = L.char ? L.char.id : null; m.head = L.char ? L.char.head || null : null;
  const paint = (L.char && L.char.paint) || {}; for (let i = 0; i < CHAR_COLOURS; i++) m['c' + i] = 'orig';
  charBins(m).forEach((b, i) => { m['c' + i] = paint[b.bin] || 'orig'; });
}
function wardrobeInput(game, m, onRow, d) {
  const W = wardrobeOf(game); if (!W) return; m.wslot = m.wslot || 0;
  if (onRow && d) m.wslot = (m.wslot + d + WARDROBE.n) % WARDROBE.n;
  // (ppaint: the partner's colours go with the look)
  const save = i => { const P = typeof partnerOf === 'function' && partnerOf(game.profile); W[i] = JSON.parse(JSON.stringify({ ...lookOf(m), name: undefined, title: undefined, ppaint: P && !P.dead ? P.paint || {} : undefined })); game.save(); game.toast(`Look saved to wardrobe slot ${i + 1}`, '#ffe9a8'); };
  const use = i => { if (W[i]) { wardrobeWear(m, W[i]); m.ppaint = W[i].ppaint ? JSON.parse(JSON.stringify(W[i].ppaint)) : null; m.row = customRows(m).indexOf('wardrobe'); game.toast(`Wearing wardrobe look ${i + 1} · SAVE LOOK to keep it`, '#c9c1a8'); } else save(i); };
  if (onRow && hit('KeyV')) { consume('KeyV'); save(m.wslot); }
  if (onRow && hit('Enter')) { consume('Enter'); use(m.wslot); }
  const y = cusY(customRows(m).indexOf('wardrobe'));
  for (let i = 0; i < WARDROBE.n; i++) { const S = wardSlot(i, y); if (clicked(S.x, S.y, S.w, S.h)) { m.row = customRows(m).indexOf('wardrobe'); m.wslot = i; use(i); } }
}
function drawWardrobeRow(game, m, y, on) {
  const W = wardrobeOf(game) || [];
  for (let i = 0; i < WARDROBE.n; i++) {
    const S = wardSlot(i, y), L = W[i], sel = on && (m.wslot || 0) === i;
    panel(S.x, S.y, S.w, S.h, sel ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
    if (L && L.char) { ctx.save(); ctx.imageSmoothingEnabled = false; drawCharThumb(L.char.head || L.char.id, S.x + 10, S.y + S.h - 1, 12, 15, 0.6); ctx.restore(); }
    text(L ? `Look ${i + 1}` : `${i + 1} · empty`, S.x + (L && L.char ? 36 : S.w / 2), S.y + S.h / 2, L ? '#ffffff' : '#a8a090', 7);
  }
}
function lookOf(m) {
  const parts = {}; for (const r of customPartRows(m)) if (m[r] && m[r] !== 'orig') parts[r.slice(2)] = m[r];   // (a part only this body has, or none: nothing saved)
  const id = m.char || (Object.keys(parts).length ? classBodyId(m.cls) : null);   // (coloured parts need the body drawn by the character maker: the class's own)
  return { name: m.name.trim() || 'Hero', title: m.title, hair: m.hair, outfit: m.outfit, skin: m.skin, wglow: m.wglow, aura: m.aura, wart: m.wart != null ? m.wart : null,
    char: id ? { id, head: m.head || null, paint: customPartRows(m).length ? {} : charPaintOf(m), ...(Object.keys(parts).length ? { parts } : {}) } : null };   // (a hero body is coloured by its parts: an older by-hue paint, with no row left to show it, is dropped)
}
const cusFit = m => { CUS.dy = Math.min(20, Math.floor(218 / Math.max(1, customRows(m).length - 2))); };   // (a body with many parts: the rows close up to stay above Done)
function updateCustom(game, m, dt) {
  // ONBOARDING 5: the short name step is this same menu (firstday.js), until "Customize look" opens the rows
  if (m.fdQuick && typeof fdQuickUpdate === 'function') { fdQuickUpdate(game, m, dt); return; }
  m.dirT += dt; cusFit(m);
  const up = hit('ArrowUp'), down = hit('ArrowDown'), left = hit('ArrowLeft'), right = hit('ArrowRight');
  const Rows = customRows(m); m.row = Math.min(m.row, Rows.length - 1);
  const row = Rows[m.row], SETS = CUSTOM_SETS(m);
  const step = (field, d) => {   // ◀▶ steps through the full hero bodies (Enter opens the picker, with the costumes too)
    const L = [null, ...charList('b').map(c => c.id)], i = L.indexOf(m[field] || null);
    m[field] = L[((i < 0 ? 0 : i) + d + L.length) % L.length];
    if (field === 'head' && m.head && !m.char) m.char = classBodyId(m.cls) || m.head;
    if (!m.char) m.head = null;
    for (let k = 0; k < CHAR_COLOURS; k++) m['c' + k] = 'orig';
  };
  // the name row takes typed letters, so only arrows/Enter navigate there
  if (row === 'name') {
    for (const ch of typed) if (/^[\w \-']$/.test(ch) && m.name.length < 12) m.name += ch;
    if (hit('Backspace')) m.name = m.name.slice(0, -1);
  } else {
    if (hit('KeyW')) m.row = Math.max(0, m.row - 1);
    if (hit('KeyS')) m.row = Math.min(Rows.length - 1, m.row + 1);
  }
  if (up) m.row = Math.max(0, m.row - 1);
  if (down || (row === 'name' && hit('Enter', 'Tab'))) { m.row = Math.min(Rows.length - 1, m.row + 1); consume('Enter'); }
  const d = left || (row !== 'name' && hit('KeyA')) ? -1 : right || (row !== 'name' && hit('KeyD')) ? 1 : 0;
  if (d && row === 'title') m.title = TITLES[(TITLES.indexOf(m.title) + d + TITLES.length) % TITLES.length];
  if (d && (row === 'char' || row === 'head')) step(row, d);
  if (d && row === 'wart') weaponLookStep(game, m, d);
  if ((row === 'char' || row === 'head') && hit('Enter')) { consume('Enter'); game.menu = charPick(m, row); return; }
  if (d && SETS[row]) { const ids = SETS[row][0], i = ids.indexOf(m[row]); m[row] = ids[(i + d + ids.length) % ids.length]; }
  // mouse: rows, swatches, title arrows and buttons
  Rows.slice(0, -1).forEach((key, r) => {
    const y = cusY(r);
    if (key === 'char' || key === 'head') { if (clicked(CUS.sx, y - 2, 18, 20)) { m.row = r; step(key, -1); } else if (clicked(CUS.sx + 182, y - 2, 18, 20)) { m.row = r; step(key, 1); } else if (clicked(CUS.sx, y - 2, 200, 20)) { game.menu = charPick(m, key); return; } }
    if (clicked(CUS.lx, y - 4, 70, 22)) m.row = r;
    if (key === 'name' && clicked(CUS.sx + 204, y - 2, 20, 20)) { m.row = r; m.name = randomHeroName(m.name); }   // the dice: a name to start from
    else if (key === 'name' && clicked(CUS.sx, y - 2, 200, 20)) m.row = r;
    if (key === 'title') { if (clicked(CUS.sx, y - 2, 18, 20)) { m.row = r; m.title = TITLES[(TITLES.indexOf(m.title) + TITLES.length - 1) % TITLES.length]; }
      if (clicked(CUS.sx + 182, y - 2, 18, 20)) { m.row = r; m.title = TITLES[(TITLES.indexOf(m.title) + 1) % TITLES.length]; } }
    if (SETS[key]) SETS[key][0].forEach((id, i) => { if (clicked(CUS.sx + i * CUS.sw, y - 1, CUS.sw - 3, 18)) { m[key] = id; m.row = r; } });
  });
  if (hit('KeyR') && row !== 'name' || clicked(CUS.rnd.x, CUS.rnd.y, CUS.rnd.w, CUS.rnd.h)) {   // a whole new look at random
    const ids = charList('b').map(c => c.id);   // a body and head from the full heroes (or the class look), then colours for that body
    m.char = !m.edit || Math.random() < 0.25 ? null : pick(ids); m.head = m.char && Math.random() < 0.5 ? pick(ids) : null;   // (a new hero: the class's own body and head)
    const S2 = CUSTOM_SETS(m); for (const k in S2) m[k] = pick(S2[k][0]);
    m.title = pick(TITLES);
  }
  customPreviewInput(m, row);
  if (m.edit) wardrobeInput(game, m, row === 'wardrobe', d);
  if (game.menu !== m) return;
  const go = (row === 'done' && hit('Enter', 'KeyJ', 'KeyF', 'Space')) || clicked(CUS.done.x, CUS.done.y, CUS.done.w, CUS.done.h);
  // (ONBOARDING 5: opened from the name step, Esc goes back to it)
  if (hit('Escape')) { if (m.fdFrom && !m.edit) { m.fdQuick = true; m.fdCur = 2; return; } game.menu = m.edit ? null : { type: 'class', cur: m.cls, sure: true }; return; }
  if (go) customDone(game, m);
}
// a Regret who types the hidden hero's code when Grandpa asks for the name becomes him, with everything found so far; his Hood's Veil makes room for the new hero's own card
function secretLater(game, m, look) {
  const pr = game.profile, S = secretFind(pr.cls, look.name), sec = S && S.as ? secretHero(pr.cls, look.name) : -1; if (sec < 0) return;
  const gone = new Set(typeof VEIL !== 'undefined' ? pr.cards.filter(c => c.sp === VEIL.sp).map(c => c.uid) : []);
  pr.cards = pr.cards.filter(c => !gone.has(c.uid)); pr.deck = (pr.deck || []).filter(u => !gone.has(u)); pr.spells = (pr.spells || [null, null, null]).map(u => (gone.has(u) ? null : u));
  pr.cls = m.cls = sec; Object.assign(look, { name: S.as, char: null, hair: CLASSES[sec].hair, outfit: CLASSES[sec].outfit, skin: 'orig' }); secretToast(game);
}
function customDone(game, m) {
  const look = lookOf(m);
  if (m.edit && m.later) secretLater(game, m, look);   // (named at home, after the first steps: the code works there too)
  if (m.edit) { game.profile.look = look; game.save(); game.closeMenu(); game.refreshPlayer(); game.toast('Looking sharp!', '#ffe9a8'); return; }
  // the hero is made: who stands beside them. ONBOARDING 3/4: six starters first (firstday.js), no warning; else the old way (heropartner.js)
  if (!m.partner) { game.menu = typeof fdStarterMenu === 'function' ? fdStarterMenu(m) : partnerWarn(m); return; }
  // the secret hero: an Assassin named OmegaKingX becomes OmegaKingX, in his own body and colours (the name, title and glow stay)
  const sec = typeof secretHero === 'function' ? secretHero(m.cls, look.name) : -1;
  if (sec >= 0) { const S = secretFind(m.cls, look.name); if (S.as) look.name = S.as; m.cls = sec; Object.assign(look, { char: null, hair: CLASSES[sec].hair, outfit: CLASSES[sec].outfit, skin: 'orig' }); }
  game.profile = newProfile(m.cls); game.profile.look = look; game.profile.partner = partnerNew(m.partner);
  if (typeof fdNewHero === 'function') { fdNewHero(game.profile); if (m.random && game.profile.firstDay) game.profile.firstDay.random = true; }   // ONBOARDING 6: pr.firstDay, the first step outdoors with Grandpa
  // ONBOARDING 1: in a slot with no hero yet the title's world was built from a spare seed nobody owns: the new hero takes that
  // seed, so the next load builds this very world, and starts here with no reload. They go through the same save-and-load a
  // reload gave them (a copy, migrateProfile), so they are exactly the hero the next load will read.
  const here = typeof fdCanStartHere === 'function' && typeof fdStartHere === 'function' && fdCanStartHere(game);
  if (here) { game.profile.worldSeed = WORLD_SEED; game.profile = migrateProfile(JSON.parse(JSON.stringify(game.profile))); }
  game.save(); game.closeMenu();
  if (here) { fdStartHere(game, { fresh: true, secret: sec >= 0 }); return; }
  // replacing a saved hero: a new world, and the Wilds are generated at load, so reload once and carry on (main.js: into the world)
  if (game.profile.worldSeed !== WORLD_SEED) { try { sessionStorage.setItem('zch_autostart', '1'); if (sec >= 0) sessionStorage.setItem('zch_secret', '1'); } catch (e) {} location.reload(); return; }
  if (typeof fdStartHere === 'function') { fdStartHere(game, { secret: sec >= 0 }); return; }   // ONBOARDING 2: no lobby for a new hero
  game.goHub();
  if (sec >= 0) secretToast(game);
}
function drawCustom(game, m, now) {
  if (m.fdQuick && typeof fdQuickDraw === 'function') { fdQuickDraw(game, m, now); return; }   // ONBOARDING 5: the name step (firstday.js)
  ctx.fillStyle = 'rgba(14,9,6,0.86)'; ctx.fillRect(0, 0, VW, VH); cusFit(m);
  const C = CLASSES[m.cls], SETS = CUSTOM_SETS(m);
  text(m.edit ? 'STYLIST' : 'CREATE YOUR HERO', VW / 2, 30, '#ffd23f', 16);
  // preview: turns through the four facings
  panel(30, 56, 260, 270, '#c9a85a');
  const look = lookOf(m);
  // it shows off its moves (idle, walk, attack, cast), then turns to the next facing
  const MV = CUSTOM_MOVES, mi = m.move != null ? m.move : Math.floor(m.dirT / MV.ms) % MV.list.length, dir = m.face != null ? m.face : [2, 1, 0, 3][Math.floor(m.dirT / (MV.ms * MV.list.length)) % 4];   // (a picked move or facing holds: customPreviewInput)
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(160, 236, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(32, 80, 256, 188); ctx.clip();   // (a lunge or a tall body stays inside the frame, clear of the name)
  { const key = customRows(m)[m.row], bin = /^c\d$/.test(key) && charBins(m)[+key[1]];   // on a Colour row: what it paints glints softly now and then
    const on = (now % CUSTOM_GLINT.every) < CUSTOM_GLINT.ms;
    if (on && bin && look.char) look.char = { ...look.char, paint: { ...look.char.paint, [bin.bin]: 'glint' } };
    if (on && !look.char && (key === 'hair' || key === 'outfit')) look[key] = 'glint';
    if (on && /^p_/.test(key)) { const ch = look.char || { id: customBodyId(m), head: m.head || null, paint: {} }; if (ch.id) look.char = { ...ch, parts: { ...(ch.parts || {}), [key.slice(2)]: 'glint' } }; } }
  drawPlayerPreview(m.cls, look, customWlook(game, m), MV.list[mi][0], dir, 160, 236, 5, now); ctx.restore();
  { // NOW (the Stylist): once you change anything, the look you wear today stands small in the corner to compare with
    const cur = customLookKey(lookOf(m));
    if (m.edit && cur !== m.startKey && game.profile && game.profile.look) {
      panel(226, 84, 56, 70, '#5a5040', 'rgba(20,13,8,0.9)');
      ctx.save(); ctx.beginPath(); ctx.rect(227, 85, 54, 68); ctx.clip(); drawPlayerPreview(m.cls, game.profile.look, customWlook(game, { ...m, wart: game.profile.look.wart }), 'idle', dir, 254, 136, 1.8, now); ctx.restore();
      text('Now', 254, 147, '#c9c1a8', 7);
    }
  }
  MV.list.forEach(([, label], i) => { const on = i === mi, held = m.move === i, x = 160 + (i - 1.5) * 46;
    if (held) { ctx.fillStyle = 'rgba(255,210,63,0.14)'; rrect(ctx, x - 20, 65, 40, 14, 3); ctx.fill(); }
    text(label, x, 72, on ? '#ffd23f' : '#b8ae96', 7); });
  text(m.move != null || m.face != null ? 'click the move again to let it play on · Q / E or click: turn' : 'click a move to hold it · Q / E or click the hero: turn', 160, 270, '#b8ae96', 7);
  text(m.name || ' ', 160, 284, '#fff', 13);
  if (m.title) text(m.title, 160, 298, '#e8be64', 9);
  text(className(m.cls), 160, 312, '#c9c1a8', 8);
  // options: a label column, then the control
  const rowCol = r => (m.row === r ? '#ffd23f' : '#e8e2cf');
  customRows(m).slice(0, -1).forEach((key, r) => {
    const y = cusY(r), on = m.row === r;
    if (on) { ctx.fillStyle = 'rgba(255,210,63,0.08)'; rrect(ctx, CUS.lx - 6, y - 4, VW - CUS.lx - 4, Math.min(22, CUS.dy + 2), 4); ctx.fill(); }
    text(CUSTOM_LABEL[key] || `Colour ${+key[1] + 1}`, CUS.lx, y + 7, rowCol(r), 9, 'left');
    if (!CUSTOM_LABEL[key]) { ctx.fillStyle = charBins(m)[+key[1]].col; rrect(ctx, CUS.sx - 14, y + 2, 10, 10, 2); ctx.fill(); }   // the colour this row changes
    if (key === 'name') {
      panel(CUS.sx, y - 2, 200, 20, on ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
      text(m.name + (on && Math.floor(now / 450) % 2 ? '|' : ''), CUS.sx + 8, y + 8, '#fff', 10, 'left');
      panel(CUS.sx + 204, y - 2, 20, 20, '#8a6ad0', 'rgba(50,33,21,0.92)'); text('🎲', CUS.sx + 214, y + 8, '#d8c8ff', 9);
    } else if (key === 'char' || key === 'head') {
      panel(CUS.sx, y - 2, 200, 20, on ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
      text('◀', CUS.sx + 9, y + 8, '#ffd23f', 8); text('▶', CUS.sx + 191, y + 8, '#ffd23f', 8);
      text(m[key] ? charName(m[key]) : key === 'head' ? '(own head)' : '(class look)', CUS.sx + 100, y + 8, m[key] ? '#ffffff' : '#7a7468', 9);
      if (m[key] && m[key][0] !== 'h') text('costume', CUS.sx + 204, y + 8, '#c8b8ff', 7, 'left');
      if (m[key]) { ctx.save(); ctx.imageSmoothingEnabled = false; drawCharThumb(m[key], CUS.sx + 30, y + 16, 14, 17, 0.7); ctx.restore(); }   // (a tiny picture of who it is)
    } else if (key === 'wart') { drawWeaponLookRow(game, m, y, on);
    } else if (key === 'wardrobe') { drawWardrobeRow(game, m, y, on);
    } else if (key === 'title') {
      panel(CUS.sx, y - 2, 200, 20, on ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
      text('◀', CUS.sx + 9, y + 8, '#ffd23f', 8); text('▶', CUS.sx + 191, y + 8, '#ffd23f', 8);
      text(m.title || '(no title)', CUS.sx + 100, y + 8, m.title ? '#e8be64' : '#7a7468', 9);
    } else {
      const [ids, T2] = SETS[key];
      ids.forEach((id, i) => {
        const sx = CUS.sx + i * CUS.sw, S = T2[id], sel = (m[key] || 'orig') === id;
        const sh = Math.min(18, CUS.dy - 3);   // (shorter swatches when the rows close up)
        ctx.fillStyle = S.swatch || '#261910'; rrect(ctx, sx, y - 1, CUS.sw - 3, sh, 3); ctx.fill();
        if (!S.swatch) text(key === 'hair' || key === 'outfit' || key === 'skin' || /^p_/.test(key) || !CUSTOM_LABEL[key] ? '◇' : '—', sx + (CUS.sw - 3) / 2, y - 1 + sh / 2, '#c9c1a8', 8);
        if (key === 'aura' && S.swatch) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(sx + 5, y + 4, 2, 2); ctx.fillRect(sx + 11, y + 9, 2, 2); }
        if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; rrect(ctx, sx - 1.5, y - 2.5, CUS.sw, sh + 3, 4); ctx.stroke(); ctx.lineWidth = 1; }
      });
      text(T2[m[key] || 'orig'].name, CUS.sx + ids.length * CUS.sw + 4, y + 8, '#c9c1a8', 7.5, 'left');
    }
  });
  const D = CUS.done, R = CUS.rnd, onD = customRows(m)[m.row] === 'done';
  panel(D.x, D.y, D.w, D.h, onD ? '#ffd23f' : '#5a5040', onD ? 'rgba(70,55,20,0.95)' : 'rgba(30,20,13,0.92)');
  text(m.edit ? 'SAVE LOOK' : 'START ADVENTURE', D.x + D.w / 2, D.y + D.h / 2, onD ? '#ffd23f' : '#e8e2cf', 9);
  panel(R.x, R.y, R.w, R.h, '#8a6ad0', 'rgba(50,33,21,0.92)');
  text('🎲 RANDOMIZE (R)', R.x + R.w / 2, R.y + R.h / 2, '#d8c8ff', 8);
  text(customRows(m)[m.row] === 'wardrobe' ? '←→ choose a slot · Enter or click: wear that look, or save into an empty slot · V: save over this slot · Esc back'
    : m.edit ? '↑↓ choose row · ←→ change · Enter on Body or Head: pick a hero · type your name · R randomize · Esc back' : '↑↓ choose row · ←→ change · type your name · R randomize · Esc back', VW / 2, 340, '#c9c1a8', 8);
}

// art for skill cards that have no monster (Chef Daddy's kitchen): a 32x32 pixel icon from assets/chef_icons.png,
// scaled up crisp on a soft spotlight; Gourmet Meal also wears its five stars
const CHEF_ICONS = 'assets/chef_icons.png';
// Arcana card art: a soft glow in the element's colour, a faint rune circle, and the spell's effect at its peak
function arcanaArt(sp, x, y, w, h) {
  const S = SPECIES[sp], s = Math.min(w, h) * 1.05, cx = x + w / 2, cy = y + h / 2, col = ELEMENTS[S.spell.el].col;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.6); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, s * 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col + '66'; ctx.lineWidth = Math.max(0.5, s * 0.015); ctx.beginPath(); ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2); ctx.stroke();
  if (S.spell.sheet) { const im = img(KIB.sheet), q = s * 1.2; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, 0, KIB.cellH, KIB.cell, KIB.cellH, cx - q / 2, cy - q * KIB.cellH / KIB.cell / 2, q, q * KIB.cellH / KIB.cell); ctx.restore(); return; }   // the swirling sphere itself
  const key = S.spell.art || S.spell.vfx, M = window.SPELL_FX[key] || {};
  if (M.atlas) drawSpellFxFrame(key, M.peak, cx, cy, s * 0.95 / (Math.max(M.w, M.h) * M.k), true);   // Spellcraft art fills the card
  else drawSpellFxFrame(key, M.peak || 0, cx, cy, s / 64);
  ctx.restore();
}
function skillArt(sp, x, y, w, h) {
  const S = SPECIES[sp], im = img(CHEF_ICONS), s = Math.min(w, h) * 0.9, cx = x + w / 2, cy = y + h / 2;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.6); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, s * 0.6, 0, Math.PI * 2); ctx.fill();
  if (im && im.complete) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, S.ico * 32, 0, 32, 32, cx - s / 2, cy - s / 2, s, s); }
  if (S.gourmet) { ctx.font = `700 ${Math.max(4, s * 0.18)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#452e1d'; ctx.lineWidth = Math.max(0.6, s * 0.04); ctx.strokeText('★★★★★', cx, y + h - s * 0.04); ctx.fillText('★★★★★', cx, y + h - s * 0.04); }
  ctx.restore();
}

;
// ==== js/heroparts.js ====
'use strict';
// HERO PARTS: the customization screen colours a hero body part by part (hair, skin, top, pants, boots, outfit, accent, trim,
// hat). Every hero body's sprite uses a small fixed palette (about 17 to 45 colours over all its frames), so each colour that
// belongs to a part is listed here once, per body, from the standing and walking frames. Colours not listed (the outline,
// eye whites, weapons painted into the frames, spell sparkles, flames) keep their own colour.
// A part is repainted as a shade ramp: its shades keep their light-to-dark steps around the chosen colour, so any part
// can take any colour (dark hair can go blond). A head borrowed from another body is painted by its own body's table.
// pr.look.char.parts = { hair: STYLE_COLORS id, skin: SKIN_TONES id, ... }; charmake.js charBake paints the sprites first.
const HERO_PART_NAMES = { hair: 'Hair', skin: 'Skin', top: 'Top', pants: 'Pants', boots: 'Boots', outfit: 'Outfit', accent: 'Accent', trim: 'Trim', hat: 'Hat' };
const HERO_PART_MAPS = {
  // the three Zenonia heroes (Berserker, Paladin, Assassin, and the classes that share them) share one palette
  sprite0: { hair: ['fffb00', 'efae39', 'bd7118', 'a57939', 'fffbff'], skin: ['ffdfbd', 'ceae84', 'f7db8c'], top: ['182021', '423c39'],
             pants: ['52a6bd', '8ce7ef', '5a7194'], boots: ['e7e3e7', '949aa5'] },
  // Lu: dark blue hair, a brown tunic and bow, gold ornaments and a green sash
  sprite3: { hair: ['525173', '31385a', '101c39', '8475a5'], skin: ['efc784', 'ceae84', 'ffdfbd'],
             outfit: ['291c08', '5a3c18', '6b4518', '734918', '392810', '733c18', 'b5794a', '733000', 'ad4908', '945d21', '522400', '312408', 'ad7531', '422c10', '6b4521', '4a3000'],
             accent: ['bd8a29', '392000', '5a3408', '845118', '298639'] },
  // Ecne: sandy hair, a blue dress, red trim (her sword keeps its steel)
  sprite4: { hair: ['ffcf8c', 'de926b', 'c65939', '522418', '8c385a', '5a2439'], skin: ['ffebde', 'ffaebd'],
             outfit: ['3934b5', '5251de', '8496f7', '5a1ca5'], accent: ['422429', 'ce757b', '731c21', '842031'] },
  // Morpice: blue-grey hair, a red coat, a brown shield and belt
  sprite5: { hair: ['a5c7ff', '8496f7', '52618c', 'deefff', '5a1ca5', 'cec7de'], skin: ['ceae84', 'ffdfbd'],
             outfit: ['ff5542', 'c61018', '6b1c00', '733831', 'b55531', '733c21', '944129', 'a5696b', '730000', 'e75939', 'ff614a', '941c29', '842831', 'ce2c52'],
             accent: ['6b3818', '733c18'] },
  // Daza: brown hair, grey armour, a silver mask, blue and pink trim (his flame gauntlets keep their fire)
  sprite6: { hair: ['a57963', '734931', '421c39', '5a2852', 'e7a2d6'], skin: ['d6aa94'], outfit: ['6b6973', '9c9ead', '949aa5'],
             accent: ['292c39', 'a5c7ff', '001c52', '0038d6', 'ad6d9c', 'd69ec6'], trim: ['c6c7c6', '9c9a9c', 'f7f7f7', 'fffbff'] },
  // Chef Daddy: a white hat, a white jacket, dark trousers, a red neckerchief
  chef: { hat: ['ffffff', 'eef0f6', 'cfd2d7', 'b8c0d0', 'd8dde8'], skin: ['ffcb94', 'de9673', 'ffdfbd', 'f7db8c', 'ceae84'], hair: ['bd7118', '733c18', '4a2410', 'efae39'],
          top: ['b8bdc5', '949aa5', 'f6f7f8', 'e0e2e6', 'd6d9de', 'e7e3e7', 'd1d4da', 'fffbff'], pants: ['423c39', '182021', '181818'], accent: ['d8342a'] },
};
// which table a body id uses ('h' + class index; villagers, monsters and the Archer have none)
function heroPartKey(id) {
  if (!id || id[0] !== 'h') return null; const C = CLASSES[+id.slice(1)]; if (!C || C.mon || C.bank) return null;
  const k = C.sheet ? 'chef' : (C.sprite || 0) <= 2 ? 'sprite0' : 'sprite' + C.sprite; return HERO_PART_MAPS[k] ? k : null;   // (sprites 0-2 share one palette)
}
const heroPartsOf = id => { const k = heroPartKey(id); return k ? Object.keys(HERO_PART_MAPS[k]) : []; };
const heroPartSet = p => p === 'skin' ? SKIN_TONES : STYLE_COLORS;
// the colour a choice aims for, as HSL (its swatch, or for a hidden look like the Glint its own hue and lightness)
function heroPartTarget(p, id) {
  const S = heroPartSet(p)[id] || STYLE_COLORS[id]; if (!S || id === 'orig') return null;   // (the preview's Glint is a STYLE_COLORS entry, skin rows too)
  if (S.swatch) { const n = parseInt(S.swatch.slice(1), 16); return rgb2hsl(n >> 16, (n >> 8) & 255, n & 255); }
  return S.h != null ? [S.h, Math.min(1, S.s), Math.min(0.95, 0.5 * S.l)] : null;
}
// colour → new colour for a body's table and a set of choices
function heroPartRemap(key, parts) {
  const M = HERO_PART_MAPS[key], out = new Map(); if (!M || !parts) return out;
  for (const [p, list] of Object.entries(M)) {
    const T = heroPartTarget(p, parts[p]); if (!T) continue;
    const hs = list.map(h => { const n = parseInt(h, 16); return [n, rgb2hsl(n >> 16, (n >> 8) & 255, n & 255)]; });
    const mL = hs.reduce((a, [, c]) => a + c[2], 0) / hs.length, mS = hs.reduce((a, [, c]) => a + c[1], 0) / hs.length || 1;
    for (const [n, [, s, l]] of hs) {
      const L = Math.max(0.04, Math.min(0.97, T[2] + (l - mL) * 0.9)), S = Math.max(0, Math.min(1, T[1] * Math.max(0.6, Math.min(1.4, s / mS))));
      out.set(n, hsl2rgb(T[0], S, L).map(Math.round));
    }
  }
  return out;
}
const HERO_PARTS_CACHE = new Map();
// an image (or canvas) with a body's parts repainted; the same image back when nothing changes
function heroPartsImage(image, key, parts) {
  if (!image || !key || !parts || !Object.values(parts).some(v => v && v !== 'orig')) return image;
  const ck = (image.src || image._hpId || (image._hpId = 'c' + Math.random())) + '|' + key + '|' + JSON.stringify(parts);
  // (LIST2 small item, 2026-11-28: the cache keeps the 16 last used, so trying colours in the wardrobe can't pile up whole sheets)
  if (HERO_PARTS_CACHE.has(ck)) { const v = HERO_PARTS_CACHE.get(ck); HERO_PARTS_CACHE.delete(ck); HERO_PARTS_CACHE.set(ck, v); return v; }
  if (image.complete === false) return image;
  const R = heroPartRemap(key, parts); if (!R.size) return image;
  const c = document.createElement('canvas'); c.width = image.naturalWidth || image.width; c.height = image.naturalHeight || image.height;
  const g = c.getContext('2d'); g.drawImage(image, 0, 0); let id;
  try { id = g.getImageData(0, 0, c.width, c.height); } catch (e) { return image; }   // (pixels blocked, e.g. opened from file://)
  const px = id.data;
  for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; const to = R.get((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]); if (to) { px[i] = to[0]; px[i + 1] = to[1]; px[i + 2] = to[2]; } }
  g.putImageData(id, 0, 0); HERO_PARTS_CACHE.set(ck, c);
  while (HERO_PARTS_CACHE.size > HERO_PARTS_KEEP) HERO_PARTS_CACHE.delete(HERO_PARTS_CACHE.keys().next().value);
  return c;
}
const HERO_PARTS_KEEP = 16;

// the customization screen's labels for the part rows (ui.js customRows: 'p_hair' and so on)
Object.assign(CUSTOM_LABEL, Object.fromEntries(Object.entries(HERO_PART_NAMES).map(([p, n]) => ['p_' + p, n])));

;
// ==== js/charmake.js ====
'use strict';
// CHARACTER MAKER: after you choose a class (and at the Stylist) you choose who your hero looks like, from every villager, hero and
// monster in the game, then edit them in the customization screen: another character's head on that body, and a new colour for each of
// the sprite's own colours. The class keeps its stats, weapon and timing. pr.look.char = { id: 'nz044', head: 'm012' | null, paint: { hueBin: STYLE_COLORS id } }.
// How it draws: a hero's animations number their frames, and the weapon layers share those numbers, so the chosen sprite is laid over
// them. Every class frame takes a frame of the chosen character facing the same way (charBody): their own attack, hurt and cast art where they have it, otherwise their walk for walking and idle for the rest,
// moved to suit what the hero is doing (charPose): a lunge on attacks, a rise on casts, a flinch when hit, lying down when knocked flat.
const CHAR_TABS = [['n', 'Villagers'], ['h', 'Heroes'], ['m', 'Monsters']];
const CHAR_PICK = { cols: 12, rows: 4, cw: 49, ch: 58, x: 26, y: 76 };
const CHAR_HEAD = { cut: 0.52, neck: 2 };   // the share of a sprite that is its head, and how far a new head sits over the neck
const CHAR_BIN = 30, CHAR_COLOURS = 4;      // a sprite's colours: one per 30° of hue, its four biggest
function charSrc(id) {
  if (!id) return null;
  const t = id[0], k = id.slice(1), bank = B => B && { frames: B.frames, anims: B.anims, image: B.canvas || img(B.imgs ? B.imgs[0] : B.img) };
  if (t === 'n') return bank(D.npcs[k]);
  if (t === 'm') return bank(D.monsters[k]);
  const C = CLASSES[+k]; if (!C || C.mon) return null;
  const own = C.bank && window[C.bank], S = D.classes[C.sprite];
  if (own) return bank(own);
  if (C.sheet && window.CHEF_BODY) return { ...bank(CHEF_BODY), anims: S.anims };
  return { frames: S.body.frames, anims: S.anims, image: img(C.bodySheet || S.body.img || S.body.imgs[0]) };
}
const charRec = (S, fi) => { const r = S.frames[fi]; return Array.isArray(r) && r[2] > 0 ? r : null; };
function charSeq(S, name, d) {
  const L = S.anims[name] || S.anims.idle || S.anims.walk; if (!L) return null;
  const seq = L[d] && L[d].length ? L[d] : L.find(q => q && q.length); return seq ? seq.filter(e => charRec(S, e[0])) : null;
}
const CHAR_LISTS = {};
function charList(tab) {
  if (CHAR_LISTS[tab]) return CHAR_LISTS[tab];
  const all = tab === 'n' ? Object.keys(D.npcs).map(k => ({ id: 'n' + k, name: (NPC_CARDS['n' + k] || [])[1] || 'Villager' }))
    : tab === 'h' ? CLASSES.map((C, i) => ({ id: 'h' + i, name: C.name, mon: C.mon })).filter(c => !c.mon)
    : Object.keys(D.monsters).map(k => ({ id: 'm' + k, name: (SPECIES[k] || {}).name || 'Monster' }));
  if (tab === 'b' || tab === 'c') return (CHAR_LISTS[tab] = tab === 'b' ? heroBodies() : costumeList());
  return (CHAR_LISTS[tab] = all.filter(c => charUsable(c.id)));
}
// HERO PARTS CREATOR: a hero's look is built from the game's own hero bodies, which have every move (idle, walk, three attacks, cast,
// hurt, knock-down, win), so any body + head + colours animates properly. One entry per distinct sprite (the Assassin, Mage and
// Martial Artist share one), leaving out the Archer, whose bow is painted into his frames. COSTUMES are the villagers and monsters
// that also work as a hero: their own walk in four directions and their own attack art (the rest only ever slid about).
// The partner picker keeps the old Villagers / Heroes / Monsters lists (a partner needn't swing a sword).
const LOOK_TABS = [['b', 'Heroes']];   // (the villager and monster costumes left the hero picker: heroes only, coloured part by part. A look already wearing one keeps it.)
const PARTNER_TABS = CHAR_TABS.filter(t => t[0] !== 'h');   // (partners come from the villagers and monsters: the heroes are for your own look. A partner already chosen from them stays.)
const pickTabs = m => m.field === 'partner' ? PARTNER_TABS : LOOK_TABS;
function heroBodies() {
  const seen = new Set(), out = [];
  CLASSES.forEach((C, i) => {
    if (C.mon || C.bank) return;
    const key = C.bodySheet || (C.sheet ? 'chef' : 'sprite' + C.sprite); if (seen.has(key)) return; seen.add(key);
    if (charUsable('h' + i) && !out.some(b => charLooksSame(b.id, 'h' + i))) out.push({ id: 'h' + i, name: C.name, key });   // (OmegaKingX stands just like the Berserker: one entry)
  });
  return out;
}
// two sprites whose front and side idle frames are the same pixels
// (each body's picture signature is worked out once and kept: making it reads pixels, and the hero picker asks many times a frame)
const CHAR_SIGS = new Map();
function charLooksSame(a, b) {
  const sig = id => { if (CHAR_SIGS.has(id)) return CHAR_SIGS.get(id); const S = charSrc(id); if (!S || S.image.complete === false) return null; const v = [2, 1].map(d => { const q = charSeq(S, 'idle', d), r = q && q.length && charRec(S, q[0][0]); if (!r) return ''; const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(S.image, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); const px = g.getImageData(0, 0, r[2], r[3]).data; let h = 0; for (let i = 0; i < px.length; i++) h = (h * 31 + px[i]) | 0; return r[2] + 'x' + r[3] + ':' + h; }).join(); CHAR_SIGS.set(id, v); return v; };
  const A = sig(a), B = sig(b); return !!A && A === B;
}
// the body a class wears by itself, as a hero body id (so a new head can go straight onto the class's own look)
function classBodyId(cls) {
  const C = CLASSES[cls]; if (!C || C.mon || C.bank) return null;
  const key = C.bodySheet || (C.sheet ? 'chef' : 'sprite' + C.sprite), B = charList('b').find(b => b.key === key);   // (the kept list: heroBodies() builds it afresh, which is slow)
  return B ? B.id : charUsable('h' + cls) ? 'h' + cls : null;   // (OmegaKingX is not in the list, but still wears his own body under a new head)
}
function costumeList() {
  const ok = id => { const S = charSrc(id); if (!S || !(S.anims.attack || S.anims.atk1)) return false; const W = [0, 1, 2, 3].map(d => (charSeq(S, 'walk', d) || []).map(e => e[0]).join()); return new Set(W).size === 4; };
  return [...charList('n'), ...charList('m')].filter(c => ok(c.id));
}
// who can stand in for a hero: someone who walks in at least three directions at a person's size. Sitters, animals, blobs and bosses too big to play as are left out;
// a monster must also have attack art. (A hero already wearing one keeps it.)
const CHAR_SIZE = { minH: 16, maxH: 56, maxW: 46 };
const charAnimals = () => new Set(['n100', ...[...FOLK.hearthvale, ...FOLK.outposts.flat()].filter(F => F[4].includes('(')).map(F => 'n' + F[0])]);
function charUsable(id) {
  const S = charSrc(id), q = S && charSeq(S, 'idle', 2); if (!q || !q.length) return false; if (id[0] === 'h') return true;
  if (charAnimals().has(id) || (id[0] === 'm' && !S.anims.attack)) return false;
  const walks = [0, 1, 2, 3].map(d => charSeq(S, 'walk', d) || []), r = charRec(S, q[0][0]);
  return !!S.anims.walk && new Set(walks.map(w => w.map(e => e[0]).join())).size >= 3 && walks.some(w => new Set(w.map(e => e[0])).size > 1) && r[3] >= CHAR_SIZE.minH && r[3] <= CHAR_SIZE.maxH && r[2] <= CHAR_SIZE.maxW;
}
// the chosen character's own animation for one of the hero's moves, if they have it
function charOwn(S, name) { const k = S.anims[name] ? name : /down|knock|die/.test(name) ? null : MON_MAP[name]; return k && k !== 'idle' && S.anims[k] && S.anims[k].some(q => q && q.length) ? k : null;
}
function charName(id) { for (const [t] of [...LOOK_TABS, ...CHAR_TABS]) { const c = charList(t).find(q => q.id === id); if (c) return c.name; } return (id[0] === 'n' && (NPC_CARDS[id] || [])[1]) || (id[0] === 'm' && (SPECIES[id.slice(1)] || {}).name) || 'Villager'; }
// the chosen sprite, with any new head, on a sheet of its own (one cell per frame), and the colours it is made of
const CHAR_BAKED = {};
function charBake(id, head, parts = null) {   // (parts: colours per body part, heroparts.js: each sprite is painted before it is cut and laid out)
  const pk = parts && Object.values(parts).some(v => v && v !== 'orig') ? JSON.stringify(parts) : '';
  // (LIST2 small item, 2026-11-28: the 16 last used bakes are kept, oldest out first, so new colour tries can't pile up sheets;
  // a hero's body drawn from a dropped bake keeps its own copy, charBody)
  const key = `${id}|${head || ''}${pk ? '|' + pk : ''}`; if (CHAR_BAKED[key]) { const v = CHAR_BAKED[key]; delete CHAR_BAKED[key]; CHAR_BAKED[key] = v; return v; }
  const S0 = charSrc(id), H0 = head && charSrc(head); if (!S0 || S0.image.complete === false || (H0 && H0.image.complete === false)) return null;
  const S = pk ? { ...S0, image: heroPartsImage(S0.image, heroPartKey(id), parts) } : S0, H = H0 && pk ? { ...H0, image: heroPartsImage(H0.image, heroPartKey(head), parts) } : H0;
  const dirOf = new Map();
  for (const name of ['idle', 'walk', ...Object.keys(S.anims)]) for (let d = 0; d < 4; d++) for (const e of charSeq(S, name, d) || []) if (!dirOf.has(e[0])) dirOf.set(e[0], d);
  // THE ORIGINAL ATTACK FRAMES (2026-11-13, the user: "use original frame by frame attack animation from 1 and 2"): a new head was
  // pasted on EVERY frame, centred on the frame's whole box and cut at a fixed share of its height. In an attack the box takes in the
  // gun, sword or swing, so the head landed beside the body and part of the body was cut away. Now a head is only swapped on the
  // standing and walking frames; attacks, skills and casts are Zenonia 1 / 2's own frames, untouched. A hero wearing their own head
  // (the same sprite as the body) swaps nothing at all.
  const HS = head && head !== id ? H : null, plain = new Set();
  for (const name of ['idle', 'walk']) for (let d = 0; d < 4; d++) for (const e of charSeq(S, name, d) || []) plain.add(e[0]);
  const cells = []; let W = 1, Ht = 1;
  for (const [fi, d] of dirOf) {
    const r = charRec(S, fi), hs = HS && plain.has(fi) && charSeq(HS, 'idle', d), hr = hs && hs.length && charRec(HS, hs[0][0]); let C;
    if (hr) {
      const cut = Math.round(r[3] * CHAR_HEAD.cut), hh = Math.round(hr[3] * CHAR_HEAD.cut), top = r[5] + cut, hx = Math.round(r[4] + r[2] / 2 - hr[2] / 2), hy = top - hh + CHAR_HEAD.neck;
      const x0 = Math.min(r[4], hx), x1 = Math.max(r[4] + r[2], hx + hr[2]), y0 = Math.min(top, hy);
      C = { fi, w: x1 - x0, h: r[5] + r[3] - y0, ox: x0, oy: y0, body: [r[0], r[1] + cut, r[2], r[3] - cut, r[4] - x0, top - y0], head: [hr[0], hr[1], hr[2], hh, hx - x0, hy - y0] };
    } else C = { fi, w: r[2], h: r[3], ox: r[4], oy: r[5], body: [r[0], r[1], r[2], r[3], 0, 0] };
    C.x = W; cells.push(C); W += C.w + 1; Ht = Math.max(Ht, C.h);
  }
  const lying = [0, 1, 2, 3].map(d => { const q = charSeq(S, 'idle', d), C = q && q.length && cells.find(e => e.fi === q[0][0]); if (!C) return null; const L = { d, C, x: W }; W += C.h + 1; Ht = Math.max(Ht, C.w); return L; });   // each facing, on its side
  const c = document.createElement('canvas'); c.width = W; c.height = Ht + 2; const g = c.getContext('2d', { willReadFrequently: true }), frames = [];
  for (const C of cells) {
    const [bx, by, bw, bh, ax, ay] = C.body; g.drawImage(S.image, bx, by, bw, bh, C.x + ax, 1 + ay, bw, bh);
    if (C.head) { const [hx, hy, hw, hh, tx, ty] = C.head; g.drawImage(H.image, hx, hy, hw, hh, C.x + tx, 1 + ty, hw, hh); }
    frames[C.fi] = [C.x, 1, C.w, C.h, C.ox, C.oy];
  }
  const lies = [];
  for (const L of lying) { if (!L) continue; const { C, x, d } = L; g.save(); g.translate(x + C.h, 1); g.rotate(Math.PI / 2); g.drawImage(c, C.x, 1, C.w, C.h, 0, 0, C.w, C.h); g.restore(); lies[d] = [x, 1, C.h, C.w, -Math.round(C.h / 2), 1 - C.w]; }
  const px = g.getImageData(0, 0, c.width, c.height).data, bins = {};
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue; const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); if (s < 0.18 || l < 0.12 || l > 0.94) continue;
    const b = Math.floor(h / CHAR_BIN), B = bins[b] || (bins[b] = { bin: b, n: 0, r: 0, g: 0, b: 0 }); B.n++; B.r += px[i]; B.g += px[i + 1]; B.b += px[i + 2];
  }
  const pal = Object.values(bins).sort((a, b) => b.n - a.n).slice(0, CHAR_COLOURS).map(B => ({ bin: B.bin, col: `rgb(${Math.round(B.r / B.n)},${Math.round(B.g / B.n)},${Math.round(B.b / B.n)})` }));
  CHAR_BAKED[key] = { canvas: c, frames, lies, pal, painted: {} };
  for (const k of Object.keys(CHAR_BAKED)) { if (Object.keys(CHAR_BAKED).length <= CHAR_BAKED_KEEP) break; if (k !== key) delete CHAR_BAKED[k]; }
  return CHAR_BAKED[key];
}
const CHAR_BAKED_KEEP = 16;
const charBins = m => { const B = m.char && charBake(m.char, m.head); return B ? B.pal : []; };
function charPaintOf(m) { const out = {}; charBins(m).forEach((b, i) => { const v = m['c' + i]; if (v && v !== 'orig') out[b.bin] = v; }); return out; }
function charPainted(B, paint) {
  const key = JSON.stringify(paint || {}); if (key === '{}') return B.canvas; if (B.painted[key]) return B.painted[key];
  const c = document.createElement('canvas'); c.width = B.canvas.width; c.height = B.canvas.height; const g = c.getContext('2d'); g.drawImage(B.canvas, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), px = id.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue; const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); if (s < 0.18 || l < 0.12 || l > 0.94) continue;
    const rgb = applyColor(h, s, l, STYLE_COLORS[paint[Math.floor(h / CHAR_BIN)]]); if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
  }
  g.putImageData(id, 0, 0); return (B.painted[key] = c);
}
// a frame moved to fit what the hero is doing; these characters have no fighting art of their own
function charPose(B, rec, P) {
  if (!P || !rec) return rec;
  const { name, d, t } = P, [vx, vy] = DV[d], arc = Math.sin(t * Math.PI), move = (dx, dy) => [rec[0], rec[1], rec[2], rec[3], rec[4] + Math.round(dx), rec[5] + Math.round(dy)];
  if (name === 'down' || name === 'die') return B.lies[d] || rec;
  if (name === 'knock') return t > 0.5 && B.lies[d] ? B.lies[d] : move(-vx * 3, -vy * 3 - arc * 4);
  if (name === 'hurt') return move(-vx * 2, -vy * 2);
  if (name === 'cast' || name === 'charge') return move(0, -arc * 2);
  if (name === 'win') return move(0, -Math.abs(Math.sin(t * Math.PI * 2)) * 3);
  if (/^atk|^attack|^skill/.test(name)) { const r = t < CHAR_LUNGE.wind ? CHAR_LUNGE.back : Math.sin((t - CHAR_LUNGE.wind) / (1 - CHAR_LUNGE.wind) * Math.PI) * CHAR_LUNGE.reach; return move(vx * r, vy * r * 0.7 - (r > 0 ? 1 : 0)); }
  return rec;
}
const CHAR_LUNGE = { wind: 0.2, back: -2, reach: 5 };
// a body bank numbered like the class's frames, drawn with the chosen character
const CHAR_BODIES = new WeakMap();
function charBody(heroFrames, anims, ch) {
  const S = charSrc(ch.id), B = S && charBake(ch.id, ch.head, ch.parts); if (!B) return null;
  const key = JSON.stringify(ch), M = CHAR_BODIES.get(heroFrames) || new Map(); CHAR_BODIES.set(heroFrames, M); if (M.has(key)) return M.get(key);
  const map = [], pose = [], lay = (name, from, real) => { for (let d = 0; d < 4; d++) { const seq = anims[name] && anims[name][d], s = charSeq(S, from, d); if (seq && s && s.length) seq.forEach((e, k) => { if (map[e[0]] == null) { map[e[0]] = s[Math.floor(k * s.length / seq.length)][0]; if (!real) pose[e[0]] = { name, d, t: seq.length > 1 ? k / (seq.length - 1) : 1 }; } }); } };
  lay('idle', 'idle'); lay('walk', 'walk');
  for (const name in anims) { const own = charOwn(S, name); lay(name, own || (/walk|run|dash/.test(name) ? 'walk' : 'idle'), !!own); }
  const still = charSeq(S, 'idle', 2)[0][0], body = { img: `char:${key}`, canvas: charPainted(B, ch.paint), frames: heroFrames.map((_, i) => charPose(B, B.frames[map[i] ?? still] || B.frames[still], pose[i])) };
  M.set(key, body); return body;
}
// ---------------------------------------------------------------- the list of everyone
function charPick(back, field = 'char') {
  const m = { type: 'charpick', back, field, tab: 0, cur: 0, scroll: 0 }, id = back[field];
  if (id) { const T = pickTabs(m); m.tab = Math.max(0, T.findIndex(t => charList(t[0]).some(c => c.id === id))); m.cur = Math.max(0, charItems(m).findIndex(c => c.id === id)); charScroll(m); }
  return m;
}
const charItems = m => m.field === 'partner' ? charList(pickTabs(m)[m.tab][0]) : [{ id: null, name: m.field === 'head' ? 'Own head' : 'Class look' }, ...charList(pickTabs(m)[m.tab][0])];
function charScroll(m) { const P = CHAR_PICK, r = Math.floor(m.cur / P.cols); if (r < m.scroll) m.scroll = r; if (r >= m.scroll + P.rows) m.scroll = r - P.rows + 1; }
function charChoose(game, m) {
  if (m.field === 'partner') {
    const id = charItems(m)[m.cur].id, B = m.back;
    if (B.existing) { game.profile.partner = partnerNew(id); game.save(); game.menu = partnerMenu(); spawnPartner(game.world, game.world.player); return; }
    B.partner = id; customDone(game, B); return;
  }
  const it = charItems(m)[m.cur], B = m.back; if (m.field === 'head' && it.id && !B.char) B.char = classBodyId(B.cls) || it.id;   // (a head needs a body: the class's own)
  B[m.field] = it.id; if (!B.char) B.head = null;
  for (let i = 0; i < CHAR_COLOURS; i++) B['c' + i] = 'orig';
  B.row = customRows(B).indexOf(m.field); if (B.row < 0) B.row = Math.max(0, customRows(B).indexOf('char')); game.menu = B;
}
function updateCharPick(game, m) {
  const k = navInput(), P = CHAR_PICK, n = charItems(m).length, tab = t => { const T = pickTabs(m); m.tab = (t + T.length) % T.length; m.cur = 0; m.scroll = 0; };
  if (hit('Tab')) tab(m.tab + 1); if (hit('KeyQ')) tab(m.tab - 1); if (hit('KeyE')) tab(m.tab + 1);
  pickTabs(m).forEach((t, i) => { if (clicked(P.x + i * 92, 46, 88, 20)) tab(i); });
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u) m.cur = Math.max(0, m.cur - P.cols); if (k.d) m.cur = Math.min(n - 1, m.cur + P.cols);
  if (mouse.wheel) { m.scroll = clamp(m.scroll + mouse.wheel, 0, Math.max(0, Math.ceil(n / P.cols) - P.rows)); m.cur = clamp(m.cur, m.scroll * P.cols, Math.min(n - 1, (m.scroll + P.rows) * P.cols - 1)); mouse.wheel = 0; }
  else charScroll(m);
  for (let i = m.scroll * P.cols; i < Math.min(n, (m.scroll + P.rows) * P.cols); i++) { const c = charCell(m, i); if (clicked(c.x, c.y, P.cw - 3, P.ch - 3)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  // (ONBOARDING 4: opened by See all from the starter partners, Esc goes back to them, firstday.js)
  if (k.back) { game.menu = m.fdBack || m.back; return; }
  if (k.ok) charChoose(game, m);
}
const charCell = (m, i) => ({ x: CHAR_PICK.x + (i % CHAR_PICK.cols) * CHAR_PICK.cw, y: CHAR_PICK.y + (Math.floor(i / CHAR_PICK.cols) - m.scroll) * CHAR_PICK.ch });
// the highlighted cell: the same size and spot as its still picture, but walking, a facing every CHAR_WALK ms (front, right, back, left)
const CHAR_WALK = 1200;
function drawCharWalking(id, cx, by, maxW, maxH, cap = 1.5, now = performance.now()) {
  const S = charSrc(id), q = S && charSeq(S, 'idle', 2), ri = q && q.length && charRec(S, q[0][0]); if (!ri) return;
  const d = [2, 1, 0, 3][Math.floor(now / CHAR_WALK) % 4], w = charSeq(S, 'walk', d), e = w && w.length && seqFrame(w, now, true), f = e && charRec(S, e[0]);
  if (!f) { drawCharThumb(id, cx, by, maxW, maxH, cap); return; }
  const s = Math.min(cap, maxW / ri[2], maxH / ri[3]), ax = cx - (ri[4] + ri[2] / 2) * s, fy = by - (ri[5] + ri[3]) * s;
  ctx.drawImage(S.image, f[0], f[1], f[2], f[3], Math.round(ax + (f[4] + (e[2] || 0)) * s), Math.round(fy + (f[5] + (e[3] || 0)) * s), f[2] * s, f[3] * s);
}
function drawCharThumb(id, cx, by, maxW, maxH, cap = 1.5) {
  const S = charSrc(id), q = S && charSeq(S, 'idle', 2), r = q && q.length && charRec(S, q[0][0]); if (!r) return;
  const s = Math.min(cap, maxW / r[2], maxH / r[3]); ctx.drawImage(S.image, r[0], r[1], r[2], r[3], cx - r[2] * s / 2, by - r[3] * s, r[2] * s, r[3] * s);
}
function drawCharPick(game, m, now) {
  const P = CHAR_PICK, L = charItems(m), n = L.length;
  ctx.fillStyle = 'rgba(6,6,14,0.92)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(m.field === 'head' ? 'CHOOSE A HEAD' : m.field === 'partner' ? 'CHOOSE YOUR PARTNER' : 'CHOOSE YOUR CHARACTER', VW / 2, 24, 14, now);
  pickTabs(m).forEach((t, i) => { const on = m.tab === i, x = P.x + i * 92; panel(x, 46, 88, 20, on ? '#ffd23f' : '#5a5040', on ? 'rgba(70,55,20,0.95)' : 'rgba(30,20,13,0.92)'); text(`${t[1]} ${charList(t[0]).length}`, x + 44, 56, on ? '#ffd23f' : '#c9c1a8', 8); });
  text(L[m.cur].name, VW - 28, 56, '#fff', 10, 'right');
  ctx.imageSmoothingEnabled = false;
  for (let i = m.scroll * P.cols; i < Math.min(n, (m.scroll + P.rows) * P.cols); i++) {
    const c = charCell(m, i), on = i === m.cur, it = L[i];
    panel(c.x, c.y, P.cw - 3, P.ch - 3, on ? '#ffd23f' : '#48301e', on ? 'rgba(70,55,20,0.9)' : 'rgba(30,20,13,0.92)');
    const named = pickTabs(m)[m.tab][0] === 'b';   // (the heroes look alike at this size: each wears its name)
    if (it.id) (on ? drawCharWalking : drawCharThumb)(it.id, c.x + (P.cw - 3) / 2, c.y + P.ch - (named ? 16 : 8), P.cw - 9, P.ch - (named ? 21 : 12), 1.5, now);   // (the one you point at walks, turning through its facings)
    if (it.id && named) { let nm = it.name; while (nm.length > 3 && textW(nm, 7) > P.cw - 7) nm = nm.slice(0, -2) + '…';   // (7 px, cut to fit the square)
      text(nm, c.x + (P.cw - 3) / 2, c.y + P.ch - 8.5, on ? '#ffd23f' : '#d8d0b8', 7); }
    else if (!it.id) text(m.field === 'head' ? 'OWN' : 'CLASS', c.x + (P.cw - 3) / 2, c.y + 26, '#c9c1a8', 7);   // (only the empty first square: a partner tile is someone)
  }
  const rows = Math.ceil(n / P.cols); if (rows > P.rows) { const h = P.rows * P.ch - 4, bh = h * P.rows / rows; ctx.fillStyle = 'rgba(255,255,255,0.12)'; rrect(ctx, VW - 16, P.y, 4, h, 2); ctx.fill(); ctx.fillStyle = '#ffd23f'; rrect(ctx, VW - 16, P.y + h * m.scroll / rows, 4, bh, 2); ctx.fill(); }
  text('Arrows or click: choose · Enter or click again: pick · Tab: next list · wheel: scroll · Esc: back', VW / 2, 322, '#c9c1a8', 8);
  // H7: a gentler, warm line about partners (LIST2 decision 2: until the first Guardian falls a fall is a short rest; after, a fallen partner does not come back)
  text(m.field === 'partner' ? 'They walk beside you and grow with you. Until the first Guardian is beaten, a fall is just a rest; after that, it is goodbye.' : 'Every hero here has every move; colour their hair, skin and clothes part by part in the Stylist. Your class keeps its stats and weapon.', VW / 2, 336, m.field === 'partner' ? '#ffe0a8' : '#8fd0ff', 7.5);
}

;
//# sourceMappingURL=zch_15.js.map
