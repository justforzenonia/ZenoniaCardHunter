'use strict';
// TWO END-GAME LEVEL CARDS (2026-11-26, level cards as end-game content, step 5; frames are the user's Gemini pixel art, cut by
// tools/cut_pixel_frames.py). Level cards like the goddesses (hollowsoul.js): no rank, level for ever from kills, one each.
//   STAR ASCENDANT   comes by mail at ASCENSION 10 (ascension.js). Its art is the Fallen Seraph (raid boss r036). Spell
//                    STARFALL: stars fall on every foe near you; it grows by level, and by 1% a point of Ascension (to +50%).
//   MOONWATCH WARDEN comes by mail once you have cleared the WEEKLY RAID CHALLENGE in 8 different weeks (weeklyraid.js;
//                    counted from today in pr.wrWeeks). Its art is the Iron Sentinel ('025'). Spell MOONWATCH: eight moon
//                    blades turn round you, one per phase, and it grows by level.
const SM = {
  star: { sp: 'stas', art: 'r036', key: 'starAscendant', col: '#bfe4ff', el: 'holy', need: 10, mul: 1.2,
    mail: { title: 'A star climbs the stair', text: 'Ten times you have climbed past the top of the world, hunter. Up there, a star came loose and fell into this letter: the Star Ascendant, a level card. It grows with every kill, and with every step of Ascension, for ever. There is only one.' } },
  moon: { sp: 'mwwd', art: '025', key: 'moonWarden', col: '#e8d8ff', el: 'dark', need: 8, mul: 1.2,
    mail: { title: 'Eight moons on the tower', text: 'Eight weeks you answered the Raid Herald, hunter, and eight moons were lit on the watchtower for you. The Warden asked us to send you this: the Moonwatch Warden, a level card. It grows with every kill, for ever. There is only one.' } },
};
SPECIES[SM.star.sp] = { name: 'Star Ascendant', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Starlight Aim',
  spell: { n: 'Starfall', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'starfall', mp: 30, cd: 9000, always: true,
    d: 'Stars fall on every foe near you', short: 'Starfall: stars fall on every foe near you.' } };
SPECIES[SM.moon.sp] = { name: 'Moonwatch Warden', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'barrier', trait: 'Moon Shield',
  spell: { n: 'Moonwatch', a: 'nova', el: 'dark', fx: FX.DARK || FX.HOLY, icon: 31, sx: 'moonwatch', mp: 28, cd: 8000, always: true,
    d: 'Eight moon blades turn round you, one for every phase', short: 'Moonwatch: eight moon blades turn round you.' } };
// their pictures: the Fallen Seraph and the Iron Sentinel (the banks may load a moment after this file)
setTimeout(function wait() { let ok = true; for (const k of ['star', 'moon']) { const S = SM[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } } if (!ok) setTimeout(wait, 400); }, 0);
HS_NAMES.star = 'Star Ascendant'; HS_SHORT.star = 'Star'; HS_SPECIES.star = SM.star.sp;
HS_NAMES.moon = 'Moonwatch Warden'; HS_SHORT.moon = 'Moonwatch'; HS_SPECIES.moon = SM.moon.sp;
// the frames, measured in the pictures' own pixels (tools/cut_pixel_frames.py; boxes found as the flat navy panels)
HS_FRAMES.star = {
  big: { src: 'assets/card_frame_star_pixel.png', W: 830, H: 1265, grid: 6.587, pixel: true, name: [154, 44, 645, 132], orb: [746.8, 84.9, 45.4],
    plaque: [567, 182, 809, 270], port: [284, 436, 168], spell: [18, 721, 814, 783], track: [36, 815, 798, 843], blurb: [36, 850, 810, 965], ladder: [36, 970, 530, 1240], cols: 1,
    pow: [567, 1005, 671, 1109], mp: [701, 1005, 804, 1109], cd: [567, 1139, 804, 1231], ink: '#eef6ff', soft: '#c8d8f0' },
  mini: { src: 'assets/mini_frame_star_pixel.png', W: 847, H: 1267, grid: 7.0, pixel: true, orb: [87.8, 86.3, 45.3], tag: [576, 183, 820, 272], lvbox: [702, 36, 811, 141], port: [291, 440, 170, 170],
    name: [180, 42, 650, 140], bar: [21, 726, 828, 789], cells: [[44, 830, 407, 1013], [441, 830, 804, 1013], [44, 1047, 407, 1230], [441, 1047, 804, 1230]], badge: [520, 640] } };
HS_FRAMES.moon = {
  big: { src: 'assets/card_frame_moon_pixel.png', W: 837, H: 1262, grid: 7.03, pixel: true, name: [157, 42, 652, 132], orb: [753, 84, 53],
    plaque: [578, 185, 810, 264], port: [288, 437, 167], spell: [23, 727, 817, 781], track: [40, 815, 800, 842], blurb: [40, 852, 810, 965], ladder: [40, 970, 530, 1240], cols: 1,
    pow: [577, 1012, 671, 1107], mp: [706, 1012, 810, 1107], cd: [576, 1147, 806, 1230], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_moon_pixel.png', W: 841, H: 1279, grid: 6.95, pixel: true, orb: [87.5, 85, 53.5], tag: [580, 182, 814, 267], lvbox: [706, 37, 811, 142], port: [291, 438, 168, 168],
    name: [200, 40, 660, 138], bar: [21, 729, 820, 783], cells: [[56, 834, 398, 1008], [450, 834, 792, 1008], [56, 1057, 398, 1231], [449, 1057, 792, 1231]], badge: [520, 640] } };
// their rings light one panel / one moon at a time while the big card is viewed, like the holy runes (tools/ring_glow.py)
HS_FRAMES.star.big.runes = 'card_frame_star_pixel'; HS_FRAMES.moon.big.runes = 'card_frame_moon_pixel';
if (typeof img === 'function') for (const k of ['star', 'moon']) for (const s2 of [HS_FRAMES[k].big.src, HS_FRAMES[k].mini.src, `assets/${HS_FRAMES[k].big.runes}_runes.png`]) img(s2);
HS_FOOT.star = L => `+${Math.min(50, (window.GAME && GAME.profile && GAME.profile.asc && GAME.profile.asc.lv) || 0)}% from Ascension`;
HS_FOOT.moon = L => `heals you ${4 + Math.floor(L / 2)}% on the half moon`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.star = [[1, 'Falling star'], [3, 'Constellation'], [5, 'Star stair'], [7, 'Meteor'], [10, 'Supernova']];
HS_POWER_SETS.star = [
  [1, 'Falling star', 'a star falls on every foe near you', 0.9, 1],
  [3, 'Constellation', 'light runs between up to five foes', 0.3, 5],
  [5, 'Star stair', 'you rise: a moment untouchable', null, 0],
  [7, 'Meteor', 'a great star on the strongest foe', 1.2, 1],
  [10, 'Supernova', L => 'a burst of light round you, growing every level', L => 1 + L * 0.08, 1],
];
HS_LADDERS.moon = [[1, 'Crescent cut'], [3, 'Half-moon guard'], [5, 'Moon ring'], [8, 'Full moon'], [10, 'Eclipse watch']];
HS_POWER_SETS.moon = [
  [1, 'Crescent cut', 'eight moon blades turn round you', 0.3, 8],
  [3, 'Half-moon guard', L => `a moment untouchable, and ${4 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Moon ring', 'a wider ring of eight', 0.25, 8],
  [8, 'Full moon', 'the full moon falls where you stand', 1, 1],
  [10, 'Eclipse watch', L => 'a dark bolt on up to eight foes, growing every level', L => 0.5 + L * 0.04, 8],
];
// numbers: the Star grows with Ascension too
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (!s || !c || !c.hl) return s;
  if (c.sp === SM.star.sp) { const A = (window.GAME && GAME.profile && GAME.profile.asc && GAME.profile.asc.lv) || 0; s.power = Math.round(s.power * (1 + Math.min(50, A) / 100)); s.name = 'Starfall'; s.el = 'holy'; }
  if (c.sp === SM.moon.sp) { s.name = 'Moonwatch'; s.el = 'dark'; }
  return s; }; }
// passives: four real ones each, a little stronger, with their own names
{ const base = cardPassives; cardPassives = c => {
  const set = c && c.sp === SM.star.sp ? [['crit', 'Starlight Aim'], ['mana', 'Star Well'], ['regen', 'Night Sky'], ['burst', 'Meteor Heart']]
    : c && c.sp === SM.moon.sp ? [['barrier', 'Moon Shield'], ['thorns', 'Silver Edge'], ['last', 'Last Watch'], ['evade', 'Moonshadow']] : null;
  return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })) : base(c); }; }
// THE SPELLS
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'starfall' ? starfallCast(world, a, sp, link || 0, boost || 1)
  : sp && sp.sx === 'moonwatch' ? moonwatchCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function smKit(world, a, sp, link, boost, el) {
  const b = sp.power * spellMult(a, sp, link, boost);
  return { b, opts: (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 30 }, extra),
    fx: (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); },
    say: (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2, 9) }) };
}
function starfallCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = SM.star.col, { b, opts, fx, say } = smKit(world, a, sp, link, boost, 'holy');
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'STARFALL · SUPERNOVA' : 'STARFALL', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a));
  fx('xf_twinkle', a.x, a.y - 30, 1, 0);
  // falling star: a twinkle high above each foe, then the star lands
  foes.forEach((o, i) => { const d = 120 + i * 70; fx('xf_twinkle', o.x, o.y - 60, 0.8, d); fx('xf_magic_holy', o.x, o.y - 8, 0.8, d + 200); strike(world, a, o.x, o.y, 22, d + 220, opts({ base: b * 0.9 })); });
  if (!foes.length) { fx('xf_stars', a.x, a.y - 20, 0.9, 120); say(a.x, a.y - 50, 100, '✦', col); }
  if (L >= 3) foes.slice(0, 5).forEach((o, i) => { const d = 520 + i * 90; fx('xf_gv_spark', o.x, o.y - 14, 0.7, d); strike(world, a, o.x, o.y, 16, d, opts({ base: b * 0.3, pop: 100 })); });
  if (L >= 5) { a.invuln = Math.max(a.invuln || 0, 800); fx('xf_stars', a.x, a.y - 16, 1, 300); say(a.x, a.y - 60, 300, 'the star stair', col); }
  if (L >= 7 && foes.length) { const big = foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p), d = 900; fx('xf_twinkle', big.x, big.y - 80, 1.2, d - 250); fx('xf_boom_gold', big.x, big.y - 10, 1, d);
    world.timers.push({ t: d, fn: () => { world.shake = Math.max(world.shake || 0, 2); } }); strike(world, a, big.x, big.y, 60, d, opts({ base: b * 1.2, pop: 200 })); }
  if (L >= 10) { const d = 1200; fx('xf_magic_holy', a.x, a.y - 8, 1.3, d); fx('xf_stars', a.x, a.y - 20, 1.3, d + 60);
    world.timers.push({ t: d, fn: () => world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }) });
    strike(world, a, a.x, a.y, 110, d + 100, opts({ base: b * (1 + L * 0.08), pop: 220 })); }
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
}
function moonwatchCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = SM.moon.col, { b, opts, fx, say } = smKit(world, a, sp, link, boost, 'dark');
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'MOONWATCH · ECLIPSE' : 'MOONWATCH', col, t: 2000, team: a.team, big: true };
  const ring = (r, d0, share, k) => { for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 - Math.PI / 2, x = a.x + Math.cos(an) * r, y = a.y + Math.sin(an) * r * 0.6, d = d0 + i * 60;
    fx(k, x, y - 8, 0.6, d); strike(world, a, x, y, 26, d, opts({ base: b * share, pop: 110 })); } };
  world.rings.push({ x: a.x, y: a.y, r: 70, t: -60, col });
  ring(70, 80, 0.3, 'xf_hit_arcane');   // crescent cut: eight blades, one per phase
  if (L >= 3) world.timers.push({ t: 420, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (4 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'half-moon guard', col); } });
  if (L >= 5) ring(110, 620, 0.25, 'xf_hit_white');
  if (L >= 8) { const d = 1150; fx('xf_frost_nova', a.x, a.y - 6, 1.1, d); strike(world, a, a.x, a.y, 90, d, opts({ base: b * 1, pop: 200 })); say(a.x, a.y - 70, d, 'full moon', '#ffffff'); }
  if (L >= 10) enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 220).slice(0, 8).forEach((o, i) => { const d = 1400 + i * 80; fx('xf_gv_darkbolt', o.x, o.y - 14, 0.8, d); strike(world, a, o.x, o.y, 20, d, opts({ base: b * (0.5 + L * 0.04) })); });
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
}
// HOW THEY COME: by letter, once. The weeks are counted from the first weekly clear of each week (weeklyraid.js raidReward runs
// first and has just counted this clear: cleared === 1 means it was this week's first).
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R), pr = game.profile;
  if (w && w.rift && w.rift.weekly && typeof wrState === 'function' && wrState(pr).cleared === 1) { pr.wrWeeks = (pr.wrWeeks || 0) + 1;
    if (pr.wrWeeks <= SM.moon.need && !hsOwned(pr, 'moon')) game.toast(`Weekly challenges: ${pr.wrWeeks} of ${SM.moon.need} weeks for the Moonwatch Warden`, SM.moon.col); game.save(); }
  return r;
}; }
function smTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function') return;
  const keys = pr.mailKeys || {}, A = (pr.asc && pr.asc.lv) || 0;
  if (A >= SM.star.need && !keys[SM.star.key] && !hsOwned(pr, 'star')) sendMail(game, { key: SM.star.key, ...SM.star.mail, gifts: { cards: [{ hl: 'star' }] } });
  if ((pr.wrWeeks || 0) >= SM.moon.need && !keys[SM.moon.key] && !hsOwned(pr, 'moon')) sendMail(game, { key: SM.moon.key, ...SM.moon.mail, gifts: { cards: [{ hl: 'moon' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); smTick(game); return r; }; }
