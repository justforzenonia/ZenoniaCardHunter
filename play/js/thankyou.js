'use strict';
// THE THANK YOU CARD (2026-11-26, the user: "a thank you for playing card with an extremely good but funny passive/stats, and
// the ability shows a kind of thank you"; "rank isn't SSS, it's a level card"). A LEVEL card like the goddesses (hollowsoul.js):
// no rank, levels for ever from kills, one per player. Every player gets it once, in a letter in the mailbox. Its art is the
// little Puddle Slime ('006'), bowing. Its spell THANK YOU! costs 1 MP and cools in 4 s, hits hard for a card that silly, and
// says thank you: a bow, confetti, hearts and kind words over every foe it touches, and a little healing. It grows by level
// like Hollow Eclipse (TY_LADDER). Its passives are five real ones at half again their strength, with funny names.
const TY = { sp: 'tyfp', key: 'thanksCard', pow: 2.5, mp: 1, cd: 9000, heal: 0.08, col: '#ffb8e0', mul: 1.5,
  // THE THANK YOU BOMB (2026-12-24, the user: "it shoots a Thank you bomb same as Ki Bomb but its a big thank you letter that grows!"):
  // hold 4 (or a finger on the level slot) and a letter grows overhead through four sizes; let go and it flies to the nearest foe and
  // opens. bomb: the share of the card's power each size lands. The art: assets/thanks_bomb.png (tools/build_thanks_letter.py)
  sheet: 'assets/thanks_bomb.png', cell: 100, fly: 460, bomb: [0.35, 0.55, 0.8, 1.15], radius: [62, 80, 105, 135], launch: [150, 190, 230, 270],
  confetti: ['#ff6a8a', '#ffd24a', '#7fe8ff', '#9aff8a', '#c8a0ff', '#ffffff'],
  words: ['thank you!', 'thanks!', 'you rock!', 'see you tomorrow!', 'you\'re the best!', 'thanks for playing!', 'sweet dreams!'] };
SPECIES[TY.sp] = { name: 'Thank You for Playing!', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'hide', trait: 'Warm Fuzzies',
  spell: { n: 'Thank You!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'thanks', mp: TY.mp, cd: TY.cd, always: true,
    d: 'Hold to write a thank-you letter that grows through 4 sizes, then send it flying: it opens in confetti and hearts, and heals you a little', short: 'Hold to charge 4 sizes, then send the letter. Heals a little.' } };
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
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
HS_FOOT.thanks = L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}%`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.thanks = [[1, 'Thank You Bomb'], [3, 'Confetti cannon'], [5, 'Group hug'], [7, 'Standing ovation'], [8, 'Fan mail'], [10, 'See you tomorrow!']];
HS_POWER_SETS.thanks = [
  [1, 'Thank You Bomb', 'hold to grow the letter, let go to send it', 1, 1],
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
  // (the letter's size sets every hit, the later steps' too: only the first one followed it, and a full letter landed like a small one)
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost) * (sp.tyAt ? TY.bomb[sp.tyAt.lv - 1] : 1), el = 'holy', col = TY.col;
  const opts = (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 40 }, extra);
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  const confetti = (x, y, d, n = 10) => world.timers.push({ t: d, fn: () => { for (const c2 of TY.confetti) impactBurst(world, x + rand(-10, 10), y + rand(-8, 4), c2, Math.ceil(n / 3), rand(-1, 1), -1); } });
  if (!sp.tyAt) return tyCharge(world, a, sp, b, link, boost);   // (first the letter is written and thrown; the rest is what happens where it opens)
  const at = sp.tyAt, me = a, i = at.lv - 1, R = TY.radius[i];
  const foes = enemiesOf(world, me).filter(o => !o.dead && Math.hypot(o.x - at.x, o.y - at.y) < R + L * 2);
  a = Object.assign(Object.create(me), { x: at.x, y: at.y });   // (every step below happens round the open letter, dealt by you)
  // a polite bow: a soft ring, a heart over the hero, and a thank-you hit on every foe near
  strike(world, me, a.x, a.y, R, 0, opts({ base: b, launch: TY.launch[i], pop: 220, push: 120 }));
  fx('xf_stars', a.x, a.y - 12, 1, 60); fx('xf_heart', a.x, a.y - 40, 0.9, 120);   // (the bow: a burst of stars and a heart over the hero; free packs, tools/build_extra_fx.py)
  world.rings.push({ x: a.x, y: a.y, r: R, t: 0, col }, { x: a.x, y: a.y, r: R * 0.6, t: -80, col: '#ffffff' });
  foes.forEach((o, i) => { const d = 200 + i * 60; say(o.x, o.y - 34, d, pick(TY.words)); confetti(o.x, o.y - 14, d, 6); fx('xf_hit_white', o.x, o.y - 12, 0.9, d); });
  // feel-good: a little healing for you
  world.timers.push({ t: 300, fn: () => { if (!me.dead) heal(world, me, Math.round(me.maxHp * (TY.heal + L * 0.005))); } });
  if (L >= 3) for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2, x = a.x + Math.cos(an) * 50, y = a.y + Math.sin(an) * 30, d = 450 + k * 90; confetti(x, y, d, 12); fx('xf_firework', x, y - 10, 0.55, d); strike(world, me, x, y, 26, d, opts({ base: b * 0.25, pop: 120 })); }
  if (L >= 5) world.timers.push({ t: 520, fn: () => { for (const o of foes) if (!o.dead && !o.heavy) { o.x += (a.x - o.x) * 0.35; o.y += (a.y - o.y) * 0.35; } fx('xf_heart', a.x, a.y - 30, 1.1, 0); say(a.x, a.y - 64, 0, 'group hug!', '#ffd24a'); } });
  if (L >= 7) { strike(world, me, a.x, a.y, 70, 800, opts({ base: b * 0.5, launch: 200, pop: 160 })); say(a.x, a.y - 76, 800, 'standing ovation!', '#ffd24a'); confetti(a.x, a.y - 20, 820, 18); fx('xf_firework', a.x, a.y - 20, 1, 800); fx('xf_stars', a.x, a.y - 10, 1.1, 860); }
  if (L >= 8) foes.slice(0, 6).forEach((o, i) => { const d = 950 + i * 70; say(o.x, o.y - 46, d, '♥', '#ff6a8a'); fx('xf_heart', o.x, o.y - 24, 0.7, d); strike(world, me, o.x, o.y, 18, d, opts({ base: b * 0.35 })); });
  if (L >= 10) { const d = 1250; fx('xf_firework', a.x, a.y - 30, 1, d); fx('xf_firework', a.x - 40, a.y - 50, 0.7, d + 180); fx('xf_firework', a.x + 40, a.y - 50, 0.7, d + 320); fx('xf_magic_holy', a.x, a.y - 8, 1.2, d + 60); confetti(a.x, a.y - 24, d + 80, 24); say(a.x, a.y - 88, d, 'see you tomorrow!', '#ffffff');
    world.timers.push({ t: d + 100, fn: () => { world.shake = Math.max(world.shake || 0, 3); world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }); } });
    strike(world, me, a.x, a.y, 110, d + 150, opts({ base: b * (1 + L * 0.08), pop: 220 })); }
  // (no pickup ding on every cast: it comes every 4 s; the user: "annoying seeing that pop up with the ding sound", 2026-11-27)
}
// THE CHARGE: cannonChargeTick (combat.js) runs it, as it does the Ki Bomb's, with this kind's own words, times, held test and throw
const TY_CHARGE = { min: 260, max: 3200, kanji: '感謝',
  words: [{ at: 0, s: 'WRITING A LETTER', col: '#ffd0e8' }, { at: 900, s: 'THANKS!', col: '#ffb8e0' }, { at: 1800, s: 'THANK YOU!', col: '#ffd24a' }, { at: 2800, s: 'THANK YOU SO MUCH!', col: '#ffffff' }],
  shout: ['THANKS!', 'THANK YOU!', 'THANK YOU SO MUCH!', 'THANK YOU FOR PLAYING!'],
  // held: the level key, the mouse on the slot, or a finger resting on it
  held: () => {
    if (isDown(LV.key, LV.key2)) return true;
    const H = LV.hud, on = (x, y) => H && x >= H.x - 6 && x < H.x + H.s + 6 && y >= H.y - 6 && y < H.y + H.s + 6;
    if (typeof TPRESS === 'object' && TPRESS.id != null) return on(TPRESS.x, TPRESS.y);
    return !!mouse.down && on(mouse.x, mouse.y);
  },
  gather: (world, a, c) => { if (Math.random() < 0.5) { const y = tyLetterY(a, tyLevel(c.t)), x0 = a.x + rand(-70, 70), y0 = a.y + rand(-10, 20), life = 520; world.particles.push({ x: x0, y: y0, vx: (a.x - x0) * 1000 / life, vy: (y - y0) * 1000 / life, t: 0, life, col: pick(TY.confetti), size: 2 }); } },
  fire: (world, a, dir, base, opts, ms) => { const S = opts.ty; tyThrow(world, a, dir, S, tyLevel(ms)); },
};
const tyLevel = ms => TY_CHARGE.words.filter(s => ms >= s.at).length;
const tyLetterY = (a, lv) => a.y - (a.z || 0) - 46 - [10, 16, 23, 33][lv - 1];   // (the letter's middle, its foot always the same height over the head)
function tyCharge(world, a, sp, b, link, boost) {
  const S = { sp, link, boost }, dir = a.dir; a.state = 'cast'; setAnim(a, actorAnims(a).charge ? 'charge' : 'cast', true); a.vx = a.vy = 0;
  const fx = { tybomb: true, owner: a, t: 0, dur: 1e9 }; world.fx.push(fx);
  if (window.GAME && GAME.world === world && a === world.player) { a.cannonCharge = { t: 0, slot: 0, dir, base: b, opts: { ty: S }, fx, K: TY_CHARGE }; a.castLen = 400; return; }
  // (anyone else holds it for the second size, then lets go)
  const ms = TY_CHARGE.words[1].at; a.castLen = ms + 380; fx.dur = ms + 60; world.timers.push({ t: ms, fn: () => { if (!a.dead) tyThrow(world, a, dir, S, 2); } });
}
function tyThrow(world, a, dir, S, lv) {
  const foe = nearestEnemy(world, a, 230), [dx, dy] = DV[dir], to = foe ? { x: foe.x, y: foe.y } : { x: a.x + dx * 140, y: a.y + dy * 100 };
  a.dir = foe ? dirTo(foe.x - a.x, foe.y - a.y) : dir; a.state = 'cast'; setAnim(a, 'cast', true); a.castLen = 380; a.invuln = Math.max(a.invuln || 0, 380);
  world.fx.push({ tyfly: true, lv, x0: a.x, y0: tyLetterY(a, lv), x1: to.x, y1: to.y, t: 0, dur: TY.fly });
  world.timers.push({ t: TY.fly, fn: () => {
    world.fx.push({ tyopen: true, lv, x: to.x, y: to.y, t: 0, dur: 620 }); const life = 1400 + lv * 120;
    world.spellName = { str: TY_CHARGE.shout[lv - 1], col: lv > 2 ? '#ffd24a' : TY.col, t: life, life, team: a.team, big: true, cannon: Math.min(0.9, lv / 4), kanji: '感謝' };
    world.shake = Math.max(world.shake || 0, 1 + lv); world.hitStop = Math.max(world.hitStop || 0, 40 + lv * 20);
    for (let n = 0; n < 16 + lv * 12; n++) { const an = Math.random() * Math.PI * 2, s = rand(50, 130 + lv * 30); world.particles.push({ x: to.x, y: to.y - 12, vx: Math.cos(an) * s, vy: Math.sin(an) * s * 0.6 - 50, t: 0, life: rand(400, 900), col: pick(TY.confetti), size: 2 }); }
    if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
    thankYouCast(world, a, Object.assign({}, S.sp, { tyAt: { x: to.x, y: to.y, lv } }), S.link, S.boost);
  } });
}
// A FINGER on the level slot: a tap only counts when it lifts and a long press is for the tooltip (touch.js), so a held finger never
// started the letter. With this card in the slot the press itself starts it, and lifting lets go.
// (called by touch.js as a finger lands on the game)
function tyPress() {
  const G = window.GAME, H = LV.hud; if (!G || G.menu || !H || performance.now() - H.t > 500) return;
  const c = lvCard(G.profile); if (!c || c.sp !== TY.sp || TPRESS.x < H.x - 6 || TPRESS.x >= H.x + H.s + 6 || TPRESS.y < H.y - 6 || TPRESS.y >= H.y + H.s + 6) return;
  clearTimeout(TPRESS.timer); TPRESS.fired = true; lvTap = true;
}
function drawThanksBomb(f) {
  const im = img(TY.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const C = TY.cell, put = (lv, x, y, al = 1) => { ctx.globalAlpha *= al; ctx.drawImage(im, (lv - 1) * C, 0, C, C, Math.round(x - C / 2), Math.round(y - C / 2), C, C); };
  const sm = ctx.imageSmoothingEnabled; ctx.save(); ctx.imageSmoothingEnabled = false;
  if (f.tybomb) { const a = f.owner, c = a.cannonCharge, lv = c && c.K ? tyLevel(c.t) : f.t > TY_CHARGE.words[1].at - 60 ? 2 : 1; put(lv, a.x, tyLetterY(a, lv) + Math.round(Math.sin(f.t / 260))); }
  else if (f.tyfly) { const q = f.t / f.dur; put(f.lv, f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - 14 - f.y0) * q * q - Math.sin(q * Math.PI) * 14); }
  else { const q = f.t / f.dur; put(f.lv, f.x, f.y - 14 - q * 16, q < 0.45 ? 1 : 1 - (q - 0.45) / 0.55); }   // (lands, lifts and fades)
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}
// THE LETTER: every player gets the card once, as soon as this reaches their save
const TY_MAIL = { key: TY.key, title: 'Thank you for playing!', text: 'From all of us: thank you for playing, hunter. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.' };
function thankYouTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[TY.key] || hsOwned(pr, 'thanks')) return;
  sendMail(game, { ...TY_MAIL, gifts: { cards: [{ hl: 'thanks' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); thankYouTick(game); return r; }; }
