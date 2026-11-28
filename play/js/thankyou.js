'use strict';
// THE THANK YOU CARD (2026-11-26, the user: "a thank you for playing card with an extremely good but funny passive/stats, and
// the ability shows a kind of thank you"; "rank isn't SSS, it's a level card"). A LEVEL card like the goddesses (hollowsoul.js):
// no rank, levels for ever from kills, one per player. Every player gets it once, in a letter in the mailbox. Its art is the
// little Puddle Slime ('006'), bowing. Its spell THANK YOU! costs 1 MP and cools in 4 s, hits hard for a card that silly, and
// says thank you: a bow, confetti, hearts and kind words over every foe it touches, and a little healing. It grows by level
// like Hollow Eclipse (TY_LADDER). Its passives are five real ones at half again their strength, with funny names.
const TY = { sp: 'tyfp', key: 'thanksCard', pow: 2.5, mp: 1, cd: 4000, heal: 0.08, col: '#ffb8e0', mul: 1.5,
  confetti: ['#ff6a8a', '#ffd24a', '#7fe8ff', '#9aff8a', '#c8a0ff', '#ffffff'],
  words: ['thank you!', 'thanks!', 'you rock!', 'see you tomorrow!', 'you\'re the best!', 'thanks for playing!', 'sweet dreams!'] };
SPECIES[TY.sp] = { name: 'Thank You for Playing!', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'hide', trait: 'Warm Fuzzies',
  spell: { n: 'Thank You!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'thanks', mp: TY.mp, cd: TY.cd, always: true,
    d: 'The little slime bows to everyone near you: confetti, hearts and a hit that says thanks, and you feel a bit better', short: 'Thank You!: a bow, confetti and hearts for every foe, and a little healing for you.' } };
if (D.monsters && D.monsters['006']) D.monsters[TY.sp] = D.monsters['006'];
HS_NAMES.thanks = 'Thank You for Playing!'; HS_SHORT.thanks = 'Thank You!'; HS_SPECIES.thanks = TY.sp; HS_PALS.thanks = HS_HOLY;   // (gold inks and gauge; its own frames below)
// its own frames (2026-11-26, Gemini's pixel art from the user: a rune ring with two crossed swords and a red ribbon, a sword in the
// stone, pink and cream behind; cut by tools/cut_pixel_frames.py, its runes found by tools/holy_runes.py, gold mode), measured
// in the pictures' own pixels. Its runes glow one by one on the big card like the holy card's.
HS_FRAMES.thanks = {
  big: { src: 'assets/card_frame_thanks_pixel.png', W: 833, H: 1266, grid: 6.362, pixel: true, runes: 'card_frame_thanks_pixel', name: [159, 48, 646, 136], orb: [745.6, 89.2, 52.7],
    plaque: [567, 183, 813, 275], port: [288, 437, 165], spell: [20, 713, 817, 783], track: [37, 817, 797, 842], blurb: [37, 850, 810, 965], ladder: [37, 970, 530, 1245], cols: 1,
    pow: [558, 997, 675, 1100], mp: [692, 997, 812, 1100], cd: [558, 1120, 812, 1233], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_thanks_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [94, 84.5, 55.2], tag: [667, 25, 850, 142], port: [439, 381, 176, 176],
    name: [197, 25, 642, 125], bar: [17, 655, 858, 717], cells: [[33, 747, 430, 942], [447, 747, 853, 942], [33, 958, 430, 1150], [447, 958, 853, 1150]], badge: [700, 560] } };
if (typeof img === 'function') for (const s2 of ['assets/card_frame_thanks_pixel.png', 'assets/mini_frame_thanks_pixel.png', 'assets/card_frame_thanks_pixel_runes.png']) img(s2);
HS_FOOT.thanks = L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}%`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.thanks = [[1, 'A polite bow'], [3, 'Confetti cannon'], [5, 'Group hug'], [7, 'Standing ovation'], [8, 'Fan mail'], [10, 'See you tomorrow!']];
HS_POWER_SETS.thanks = [
  [1, 'A polite bow', 'a thank-you hit on every foe near you', 1, 1],
  [1, 'Feel-good', L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}% of your HP`, null, 0],
  [3, 'Confetti cannon', 'five pops of confetti', 0.25, 5],
  [5, 'Group hug', 'pulls foes in close for a hug', null, 0],
  [7, 'Standing ovation', 'foes jump up out of their seats', 0.5, 1],
  [8, 'Fan mail', 'hearts fly to up to six foes', 0.35, 6],
  [10, 'See you tomorrow!', L => `a last big wave goodbye, growing every level`, L => 1 + L * 0.08, 1],
];
// its numbers: much stronger than a card that silly has any right to be, for 1 MP
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === TY.sp) { s.power = Math.round(s.power * TY.pow); s.mp = TY.mp; s.cd = TY.cd; s.name = 'Thank You!'; s.el = 'holy'; } return s; }; }
// its passives: five real ones, half again as strong, with funny names
{ const base = cardPassives; cardPassives = c => c && c.sp === TY.sp ? [['hide', 'Warm Fuzzies'], ['crit', 'Standing Ovation'], ['vamp', 'Group Hug'], ['evade', 'Humble Bow'], ['frenzy', 'Too Excited to Wait']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: TY.mul, trait })) : base(c); }
// THE SPELL
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'thanks' ? thankYouCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function thankYouCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost), el = 'holy', col = TY.col;
  const opts = (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 40 }, extra);
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  const confetti = (x, y, d, n = 10) => world.timers.push({ t: d, fn: () => { for (const c2 of TY.confetti) impactBurst(world, x + rand(-10, 10), y + rand(-8, 4), c2, Math.ceil(n / 3), rand(-1, 1), -1); } });
  a.castLen = 600; a.invuln = Math.max(a.invuln || 0, 500);
  world.spellName = { str: L >= 10 ? 'THANK YOU FOR PLAYING!' : 'THANK YOU!', col, t: 2000, team: a.team, big: true };
  say(a.x, a.y - 52, 0, '♥ thank you! ♥', '#ffffff');
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 120 + L * 4);
  // a polite bow: a soft ring, a heart over the hero, and a thank-you hit on every foe near
  fx('xf_stars', a.x, a.y - 12, 1, 60); fx('xf_heart', a.x, a.y - 40, 0.9, 120);   // (the bow: a burst of stars and a heart over the hero; free packs, tools/build_extra_fx.py)
  world.rings.push({ x: a.x, y: a.y, r: 60, t: -100, col }, { x: a.x, y: a.y, r: 36, t: -160, col: '#ffffff' });
  foes.forEach((o, i) => { const d = 200 + i * 60; say(o.x, o.y - 34, d, pick(TY.words)); confetti(o.x, o.y - 14, d, 6); fx('xf_hit_white', o.x, o.y - 12, 0.9, d); strike(world, a, o.x, o.y, 22, d, opts({ base: b * 1 })); });
  // feel-good: a little healing for you
  world.timers.push({ t: 300, fn: () => { if (!a.dead) heal(world, a, Math.round(a.maxHp * (TY.heal + L * 0.005))); } });
  if (L >= 3) for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2, x = a.x + Math.cos(an) * 50, y = a.y + Math.sin(an) * 30, d = 450 + k * 90; confetti(x, y, d, 12); fx('xf_firework', x, y - 10, 0.55, d); strike(world, a, x, y, 26, d, opts({ base: b * 0.25, pop: 120 })); }
  if (L >= 5) world.timers.push({ t: 520, fn: () => { for (const o of foes) if (!o.dead && !o.heavy) { o.x += (a.x - o.x) * 0.35; o.y += (a.y - o.y) * 0.35; } fx('xf_heart', a.x, a.y - 30, 1.1, 0); say(a.x, a.y - 64, 0, 'group hug!', '#ffd24a'); } });
  if (L >= 7) { strike(world, a, a.x, a.y, 70, 800, opts({ base: b * 0.5, launch: 200, pop: 160 })); say(a.x, a.y - 76, 800, 'standing ovation!', '#ffd24a'); confetti(a.x, a.y - 20, 820, 18); fx('xf_firework', a.x, a.y - 20, 1, 800); fx('xf_stars', a.x, a.y - 10, 1.1, 860); }
  if (L >= 8) foes.slice(0, 6).forEach((o, i) => { const d = 950 + i * 70; say(o.x, o.y - 46, d, '♥', '#ff6a8a'); fx('xf_heart', o.x, o.y - 24, 0.7, d); strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35 })); });
  if (L >= 10) { const d = 1250; fx('xf_firework', a.x, a.y - 30, 1, d); fx('xf_firework', a.x - 40, a.y - 50, 0.7, d + 180); fx('xf_firework', a.x + 40, a.y - 50, 0.7, d + 320); fx('xf_magic_holy', a.x, a.y - 8, 1.2, d + 60); confetti(a.x, a.y - 24, d + 80, 24); say(a.x, a.y - 88, d, 'see you tomorrow!', '#ffffff');
    world.timers.push({ t: d + 100, fn: () => { world.shake = Math.max(world.shake || 0, 3); world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }); } });
    strike(world, a, a.x, a.y, 110, d + 150, opts({ base: b * (1 + L * 0.08), pop: 220 })); }
  // (no pickup ding on every cast: it comes every 4 s; the user: "annoying seeing that pop up with the ding sound", 2026-11-27)
}
// THE LETTER: every player gets the card once, as soon as this reaches their save
const TY_MAIL = { key: TY.key, title: 'Thank you for playing!', text: 'From all of us: thank you for playing, hunter. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.' };
function thankYouTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[TY.key] || hsOwned(pr, 'thanks')) return;
  sendMail(game, { ...TY_MAIL, gifts: { cards: [{ hl: 'thanks' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); thankYouTick(game); return r; }; }
