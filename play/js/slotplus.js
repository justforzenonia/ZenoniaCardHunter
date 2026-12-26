'use strict';
// THE SLOT MACHINE, SIX IDEAS (2026-12-26, the user: "BUILD IT" to S1, S2, S4, S8, S10 and S13 of SLOT_IDEAS.md). Loaded last, over gacha.js,
// bigsummon.js, pachinko.js and slotstrip.js. No odds, coins or guarantees are changed here: only what you see and press.
//   S1  FIFTEEN SMALL SCENES for a best card of rank A or below (4 summons in 5), never the same one twice in SLOTP.rest summons
//   S2  THE SKY HINT  once the first reel stands, the strip's sky takes a colour, and it always tells the truth:
//                     blue = B or below · gold = A · red = S or SS · rainbow = SSS or SSS+. The first times, words say so
//   S4  THE STAR      the creature on the card you won plays in the scene (a spell or support card floats in as its picture)
//   S8  TURN THE CARDS YOURSELF   the cards land face down; tap one to turn it, Space turns the next, FLIP ALL or Enter the rest. The best lies last
//   S10 NEW           a NEW plate under a card you did not hold before, with how far its card set or the sticker album is now
//   S13 THE BARS      the two ceilings (S and SS) are bars on the mileage plate, which fill after every summon
// Saved: pr.slotSeen (the last scenes), pr.skySeen (how often each sky was explained).
const SLOTP = { rest: 8, low: 2600, hintIn: 500, say: 3, all: { x: 26, y: 296, w: 112, h: 32 }, best: 650, gap: 90, after: 350, bar: null,
  sky: { gold: { say: 'Golden sky: a rank A!', cols: ['#ffb020', '#ffd860'], mote: '#fff2b0' }, red: { say: 'Red sky: an S or SS!', cols: ['#c81838', '#ff7a5a'], mote: '#ffc0a0' }, rainbow: { say: 'Rainbow sky: SSS or better!', cols: null, mote: '#ffffff' } } };
const spSky = b => (b >= 8 ? 'rainbow' : b >= 6 ? 'red' : b >= 5 ? 'gold' : null);

// ---------------------------------------------------------------- S4: the star of the scene
function spStar(m, anim, dir, x, y, h, now) {
  const c = slotBest(m);
  if (charBank(c.sp)) { slotMon(c.sp, anim, dir, x, y, h, now, c.tier); return; }
  const by = y - h - 2 + Math.round(Math.sin(now / 260) * 1.5); monsterPreview(c.sp, Math.round(x - h / 2), by, h, h, c.tier, now, 'idle', 1);
  for (let i = 0; i < 4; i++) { const a = now / 420 + i * 1.57; slotPx(x + Math.cos(a) * h * 0.6, by + h / 2 + Math.sin(a) * h * 0.4, 1, 1, i % 2 ? '#ffe9a8' : '#ffffff'); }
}
// the card comes out at x from time a
function spGive(m, t, x, now, a = 0.62) {
  const k = slotEase(t, a, a + 0.14); if (k <= 0) return;
  slotCard(m, x, 18, slotLerp(6, 28, k), now); slotBurst(x, 18, (t - a) / (1 - a), 14, 24, ['#ffe08a', '#ffffff', '#ffb84a']);
}
const spItem = (id, x, y, s) => iconCentered('items', itemIcon(id), Math.round(x), Math.round(y), s);
const spHop = (now, k = 0, h = 4, ms = 170) => Math.round(Math.abs(Math.sin(now / ms + k)) * h);
const spHeart = (x, y, c) => { slotPx(x - 3, y, 2, 2, c); slotPx(x + 1, y, 2, 2, c); slotPx(x - 3, y + 1, 6, 2, c); slotPx(x - 2, y + 3, 4, 1, c); slotPx(x - 1, y + 4, 2, 1, c); };

// ---------------------------------------------------------------- S1: the small scenes (0,0 is the strip's top left, feet stand at y 34)
const SP_LOW = {
  // a card lies on the road, and its owner comes after it
  road(m, t, now) {
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.42), up = slotEase(t, 0.42, 0.58), hx = slotLerp(20, 104, k);
    slotHero(k < 1 ? 'walk' : 'win', k < 1 ? 1 : 2, hx, 34, now); slotCard(m, 132, slotLerp(29, 17, up), slotLerp(12, 28, up), now); slotBurst(132, 17, (t - 0.5) / 0.5, 14, 22, ['#ffe08a', '#ffffff', '#ffb84a']);
    const c = slotEase(t, 0.5, 0.78); spStar(m, c < 1 ? 'walk' : 'idle', 3, slotLerp(256, 172, c), 34 - (c < 1 ? spHop(now, 0, 3) : 0), 21, now);
  },
  // a bite, a pull, and it is no fish
  fish(m, t, now) {
    slotSky(0.34, 0, 'DAY', now); slotPx(124, 30, 112, 8, '#2f7cc4'); slotPx(124, 30, 112, 1, '#a8e6ff'); for (let i = 0; i < 9; i++) slotPx(128 + ((i * 29 + now / 60) % 104), 32 + (i % 3) * 2, 5, 1, '#62b4ec'); slotPx(122, 30, 3, 8, '#7a5a38');
    const pull = slotEase(t, 0.4, 0.62), dip = t > 0.24 && t < 0.4 ? spHop(now, 0, 3, 60) : 0, sx = slotLerp(150, 56, pull), sy = slotLerp(46, 34, pull) - Math.sin(pull * Math.PI) * 24;
    const tip = pull > 0 && pull < 1 ? [100, 4] : [120, 9]; if (t < 0.64) for (let i = 0; i <= 8; i++) slotPx(slotLerp(103, tip[0], i / 8), slotLerp(24, tip[1], i / 8), 2, 1, '#8a5a2a');
    if (pull < 1) { const bx = pull > 0 ? sx : 150, by = pull > 0 ? sy - 12 : 30 + dip; for (let i = 0; i < 12; i++) slotPx(slotLerp(tip[0], bx, i / 12), slotLerp(tip[1], by, i / 12) + (pull > 0 ? 0 : Math.sin(i / 12 * Math.PI) * 4), 1, 1, '#f4f8ff'); if (!pull) { slotPx(148, 28 + dip, 4, 2, '#ff4a4a'); slotPx(148, 30 + dip, 4, 1, '#ffffff'); } }
    if (pull > 0) spStar(m, pull < 1 ? 'hurt' : 'idle', pull < 1 ? 2 : 1, sx, sy, 20, now); slotBurst(150, 29, (t - 0.4) / 0.3, 18, 26, ['#ffffff', '#a8e6ff', '#62b4ec']);
    slotHero(pull > 0 && pull < 1 ? 'cast' : t > 0.64 ? 'win' : 'idle', t > 0.64 ? 2 : 1, 96, 34, now); spGive(m, t, 190, now, 0.64);
  },
  // the hound smells something
  dig(m, t, now) {
    slotSky(0.26, 0, 'DAY', now); const on = t < 0.44, up = slotEase(t, 0.44, 0.6); slotHero(t > 0.6 ? 'win' : 'idle', t > 0.6 ? 2 : 1, 46, 34, now);
    slotMon('n100', on ? 'walk' : 'idle', 1, 104 + (on ? Math.round(Math.sin(now / 40)) : 0), 34, 17, now * (on ? 2.4 : 1));
    if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SLOTV.w, 33); ctx.clip(); spStar(m, up < 1 ? 'hurt' : 'idle', 2, 136, slotLerp(56, 33, up), 20, now); ctx.restore(); }
    const h = Math.round(slotEase(t, 0, 0.4) * 5); for (let j = 0; j < h; j++) slotPx(136 - 12 + j * 2, 34 - j, 24 - j * 4, 1, j % 2 ? '#8a5c34' : '#6e4626');
    if (on) for (let i = 0; i < 9; i++) { const q = (now / 420 + i / 9) % 1; slotPx(122 - q * 34, 31 - Math.sin(q * Math.PI) * (8 + i % 4 * 3), 2, 2, i % 2 ? '#8a5c34' : '#a87a48'); }
    slotBurst(136, 28, (t - 0.44) / 0.3, 16, 24, ['#8a5c34', '#a87a48', '#ffe08a']); spGive(m, t, 188, now, 0.64);
  },
  // somebody took your bread
  thief(m, t, now) {
    slotSky(0.4, 0, 'DAY', now); const k = Math.min(1, t / 0.56), sx = slotLerp(-14, 156, k), hx = slotLerp(-74, 100, k), run = k < 1;
    spStar(m, run ? 'walk' : 'idle', run ? 1 : 3, sx, 34 - (run ? spHop(now, 0, 4, 90) : 0), 21, now * (run ? 2 : 1)); if (t < 0.66) spItem('bread', sx, 8 - (run ? spHop(now, 0, 3, 90) : 0), 12); else spItem('bread', 128, 30, 11);
    slotHero(run ? 'walk' : 'win', run ? 1 : 2, hx, 34, now * (run ? 2 : 1)); if (run) for (const x of [sx - 14, hx - 14]) for (let i = 0; i < 3; i++) { const q = (now / 260 + i / 3) % 1; slotPx(x - q * 12, 33 - q * 4, 2, 2, `rgba(255,255,255,${0.8 * (1 - q)})`); }
    spGive(m, t, 200, now, 0.64);
  },
  // a guest at the picnic
  picnic(m, t, now) {
    slotSky(0.36, 0, 'DAY', now); for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) slotPx(88 + x * 4 + (4 - y), 31 + y, 4, 1, (x + (y >> 1)) % 2 ? '#e85a5a' : '#fff4e4');
    spItem('pie', 100, 27, 11); spItem('cheese', 116, 28, 10); spItem('berry', 130, 28, 10);
    const k = slotEase(t, 0.04, 0.46), x = slotLerp(256, 158, k); spStar(m, k < 1 ? 'walk' : 'idle', 3, x, 34 - (k >= 1 ? spHop(now, 0, 3) : 0), 21, now); slotHero(t > 0.6 ? 'win' : 'idle', t > 0.6 ? 2 : 1, 70, 34, now);
    if (t > 0.46) { const q = Math.min(1, (t - 0.46) / 0.4); if (q < 1) spHeart(114, Math.round(18 - q * 14), '#ff6a9a'); } spGive(m, t, 206, now, 0.62);
  },
  // one of these pumpkins is not a pumpkin
  patch(m, t, now) {
    slotSky(0.56, 0.2, 'DUSK', now); const k = slotEase(t, 0, 0.36), out = slotEase(t, 0.42, 0.62); [98, 118, 162, 182].forEach((x, i) => spItem('pumpkin', x, 29 + (i % 2), 13));
    if (t < 0.42) spItem('pumpkin', 140 + (t > 0.14 ? Math.round(Math.sin(now / 34) * 2) : 0), 28, 16); else { spStar(m, out < 1 ? 'hurt' : 'idle', 3, 140, 34 - Math.sin(out * Math.PI) * 15, 21, now); if (out < 1) spItem('pumpkin', 140, slotLerp(28, -14, out), 13); }
    slotBurst(140, 27, (t - 0.42) / 0.3, 16, 26, ['#ff9a3a', '#ffd08a', '#6ab04a']); slotHero(k < 1 ? 'walk' : t > 0.64 ? 'win' : 'idle', t > 0.64 ? 2 : 1, slotLerp(12, 66, k), 34, now); spGive(m, t, 210, now, 0.64);
  },
  // the rain stops, and somebody slides down the rainbow
  rainbow(m, t, now) {
    const wet = 1 - slotEase(t, 0.16, 0.34); slotSky(0.36, 0, 'DAY', now); slotPx(0, 0, SLOTV.w, SLOTV.h, `rgba(50,70,110,${0.45 * wet})`); if (wet > 0) for (let i = 0; i < 34; i++) { const q = (now / 260 + i * 0.137) % 1; slotPx((i * 47) % SLOTV.w - q * 5, q * 34, 1, 4, `rgba(190,220,255,${0.8 * wet})`); }
    const grow = slotEase(t, 0.2, 0.42), cols = ['#ff5a5a', '#ffa03a', '#ffe04a', '#5ad06a', '#4aa8ff', '#a86aff']; for (let i = 0; i < 46 * grow; i++) { const a = Math.PI + i / 45 * Math.PI; cols.forEach((c, j) => slotPx(122 + Math.cos(a) * (58 - j * 2), 38 + Math.sin(a) * (34 - j * 2), 4, 2, c)); }
    const s = slotEase(t, 0.4, 0.66); if (t > 0.38) { const a = -Math.PI / 2 + s * Math.PI / 2 * 0.96, x = 122 + Math.cos(a) * 60, y = s >= 1 ? 34 : Math.min(34, 40 + Math.sin(a) * 34); spStar(m, s < 1 ? 'hurt' : 'idle', s < 1 ? 1 : 3, x, y, 20, now); }
    slotHero(t > 0.66 ? 'win' : 'idle', t > 0.66 ? 2 : 1, 40, 34, now); spGive(m, t, 214, now, 0.68);
  },
  // two eyes beyond the fire
  camp(m, t, now) {
    slotSky(0.78, 1, 'NIGHT', now); for (let r = 5; r > 0; r--) slotPx(96 - r * 9, 34 - r * 4, r * 18, r * 5, 'rgba(255,150,60,0.07)'); slotPx(88, 33, 17, 2, '#5a3a20'); slotPx(91, 32, 11, 1, '#7a5230');
    for (let i = 0; i < 7; i++) { const h = 4 + ((Math.floor(now / 90) * 7 + i * 5) % 6) + (3 - Math.abs(3 - i)) * 2; slotPx(90 + i * 2, 32 - h, 2, h, i % 6 ? '#ff8a2a' : '#e0501a'); if (i > 1 && i < 5) slotPx(90 + i * 2, 32 - h + 4, 2, h - 4, '#ffe07a'); } for (let i = 0; i < 5; i++) { const q = (now / 900 + i / 5) % 1; slotPx(94 + Math.sin(i * 3 + q * 5) * 5, 24 - q * 22, 1, 1, '#ffc04a'); }
    const k = slotEase(t, 0.34, 0.6); if (k <= 0) { if (Math.floor(now / 140) % 9) { slotPx(177, 22, 3, 3, '#ffe86a'); slotPx(184, 22, 3, 3, '#ffe86a'); slotPx(178, 23, 1, 2, '#7a1a1a'); slotPx(185, 23, 1, 2, '#7a1a1a'); } } else { ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); spStar(m, k < 1 ? 'walk' : 'idle', 3, slotLerp(182, 138, k), 34, 21, now); ctx.restore(); }
    slotHero(t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 66, 34, now); spGive(m, t, 190, now, 0.64);
  },
  // a present for a sleeper
  nap(m, t, now) {
    slotSky(0.44, 0, 'DAY', now); const wake = t > 0.7, k = slotEase(t, 0.04, 0.44), away = slotEase(t, 0.58, 0.78); slotHero(wake ? 'win' : 'down', wake ? 2 : 1, 76, 34, wake ? now : 99999);
    if (!wake) for (let i = 0; i < 3; i++) { const q = (now / 1500 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - q; text('z', 88 + q * 14 + Math.sin(q * 6) * 2, 22 - q * 18, '#ffffff', 7 + q * 3); ctx.restore(); }
    const x = slotLerp(slotLerp(256, 124, k), 188, away); spStar(m, k < 1 || (away > 0 && away < 1) ? 'walk' : 'idle', away > 0 && away < 1 ? 1 : 3, x, 34 - (k < 1 ? spHop(now, 0, 2, 240) : 0), 21, now); if (wake && t < 0.86) text('!', 76, 5, '#ffe04a', 10); spGive(m, t, 124, now, 0.52);
  },
  // a family out for a walk
  family(m, t, now) {
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.56), x = slotLerp(258, 104, k), go = k < 1; [24, 40, 56].forEach((d, i) => spStar(m, go ? 'walk' : 'idle', 3, x + d, 34 - spHop(now, i * 0.9, go ? 4 : 2, 120), 12, now + i * 90)); spStar(m, go ? 'walk' : 'idle', 3, x, 34, 22, now);
    slotHero(t > 0.4 ? 'win' : 'idle', 2, 54, 34, now); if (t > 0.5 && t < 0.9) spHeart(80, Math.round(16 - (t - 0.5) * 24), '#ff6a9a'); spGive(m, t, 200, now, 0.62);
  },
  // first to the flag
  race(m, t, now) {
    slotSky(0.32, 0, 'DAY', now); for (let y = 0; y < 14; y++) for (let x = 0; x < 2; x++) slotPx(178 + x * 3, 6 + y * 2, 3, 2, (x + y) % 2 ? '#ffffff' : '#20202a');
    const k = Math.min(1, t / 0.58), hx = slotLerp(8, 158, Math.pow(k, 1.15)), sx = slotLerp(4, 194, Math.pow(k, 1.45)), run = k < 1; spStar(m, run ? 'walk' : 'idle', run ? 1 : 3, sx, 31 - (run ? spHop(now, 0, 4, 80) : spHop(now, 0, 5)), 20, now * (run ? 2 : 1)); slotHero(run ? 'walk' : 'win', run ? 1 : 2, hx, 36, now * (run ? 2.2 : 1));
    if (run) for (let i = 0; i < 4; i++) { const q = (now / 240 + i / 4) % 1; slotPx(hx - 12 - q * 14, 34 - q * 4, 2, 2, `rgba(255,255,255,${0.8 * (1 - q)})`); } slotBurst(180, 12, (t - 0.55) / 0.35, 20, 34, ['#ff6a6a', '#ffe04a', '#6ad0ff', '#ffffff']); spGive(m, t, 120, now, 0.64);
  },
  // a star falls close by
  comet(m, t, now) {
    slotSky(0.76, 1, 'NIGHT', now); const f = Math.min(1, t / 0.32), x = slotLerp(20, 140, f), y = slotLerp(-6, 29, f), up = slotEase(t, 0.36, 0.56);
    if (f < 1) { for (let i = 1; i < 10; i++) slotPx(x - i * 5, y - i * 1.6, 4, 2, i < 4 ? '#ffffff' : i < 7 ? '#ffe08a' : '#ff9a4a'); slotBall(x, y, 3, '#ffe08a', '#ffffff'); } else { slotPx(124, 33, 32, 2, '#2a2038'); slotPx(130, 32, 20, 2, '#ff9a4a'); slotPx(134, 32, 12, 1, '#ffe9a8'); if (t < 0.36) slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(255,250,220,0.5)'); }
    if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SLOTV.w, 34); ctx.clip(); spStar(m, up < 1 ? 'hurt' : 'idle', 2, 140, slotLerp(54, 34, up), 21, now); ctx.restore(); } slotBurst(140, 28, (t - 0.32) / 0.34, 26, 38, ['#ffffff', '#ffe08a', '#ff9a4a']);
    slotHero(t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 56, 34, now); spGive(m, t, 194, now, 0.62);
  },
  // the snowman was hollow
  snowman(m, t, now) {
    slotSky(0.42, 0, 'DAY', now); slotPx(0, 31, SLOTV.w, 7, '#eef6ff'); slotPx(0, 31, SLOTV.w, 1, '#ffffff'); const ball = Math.max(0, Math.min(1, (t - 0.24) / 0.14)), hitIt = t > 0.38;
    if (!hitIt) { slotBall(142, 27, 7, '#dce9f8', '#ffffff'); slotBall(142, 16, 5, '#dce9f8', '#ffffff'); slotPx(139, 15, 1, 2, '#20202a'); slotPx(144, 15, 1, 2, '#20202a'); slotPx(141, 17, 3, 1, '#ff8a2a'); slotPx(137, 9, 10, 2, '#4a3a5a'); slotPx(139, 4, 6, 5, '#4a3a5a'); } else spStar(m, 'idle', 3, 142 + (t < 0.6 ? Math.round(Math.sin(now / 26)) : 0), 34, 21, now);
    if (ball > 0 && ball < 1) slotBall(slotLerp(68, 134, ball), 18 - Math.sin(ball * Math.PI) * 8, 2, '#dce9f8', '#ffffff'); slotBurst(142, 20, (t - 0.38) / 0.34, 26, 32, ['#ffffff', '#dce9f8', '#b8d4f0']);
    slotHero(t > 0.2 && t < 0.38 ? 'cast' : t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 58, 34, now); for (let i = 0; i < 20; i++) { const q = (now / 3000 + i * 0.137) % 1; slotPx((i * 53 + Math.sin(q * 9 + i) * 5) % SLOTV.w, q * 34, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#ffffff'); } spGive(m, t, 196, now, 0.62);
  },
  // down by balloon
  balloon(m, t, now) {
    slotSky(0.38, 0, 'DAY', now); const k = slotEase(t, 0, 0.5), x = 142 + Math.sin(now / 420) * 5 * (1 - k), y = slotLerp(4, 34, k), off = Math.max(0, (t - 0.52) / 0.4), by = y - 34 - off * off * 60;
    [[-7, 2, '#ff6a7a', '#ffb0b8'], [0, -2, '#ffd04a', '#fff0a8'], [7, 2, '#6ac0ff', '#c0e8ff']].forEach(([dx, dy, a, b]) => { if (by + dy < -8) return; for (let i = 0; i < 9; i++) slotPx(x + slotLerp(dx, 0, i / 9), by + dy + 5 + i, 1, 1, '#f0f4ff'); slotBall(Math.round(x + dx), Math.round(by + dy), 4, a, b); });
    spStar(m, k < 1 ? 'hurt' : 'idle', 2, x, y, 20, now); slotHero(t > 0.58 ? 'win' : 'idle', t > 0.58 ? 2 : 1, 70, 34, now); spGive(m, t, 196, now, 0.6);
  },
  // three swings between friends
  spar(m, t, now) {
    slotSky(0.6, 0.3, 'DUSK', now); const i = Math.floor(t / 0.14), on = t < 0.56, mine = i % 2 === 0, q = (t % 0.14) / 0.14; slotHero(on ? (mine ? 'atk1' : 'hurt') : 'win', on ? 1 : 2, 98 + (on && mine ? 5 : 0), 34, now); spStar(m, on ? (mine ? 'hurt' : 'attack') : 'idle', 3, 132 - (on && !mine ? 5 : 0), 34, 21, now);
    if (on) { slotSlash(mine ? 126 : 104, 22, q, mine ? '#ffe9a8' : '#ffb0b8'); slotBurst(116, 22, q, 8, 16, ['#ffffff', '#ffe08a']); } if (t > 0.58 && t < 0.92) spHeart(115, Math.round(14 - (t - 0.58) * 24), '#ff6a9a'); spGive(m, t, 184, now, 0.62);
  },
};
SLOT_SCENES.low = (m, t, now) => {
  (SP_LOW[m.scene] || SP_LOW.road)(m, t, now);
  // (a rank A keeps the gold of its sky: motes of it drift through the scene)
  if (m.best >= 5) for (let i = 0; i < 12; i++) { const q = (now / 1700 + i * 0.137) % 1; slotPx((i * 61) % SLOTV.w, 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffd860' : '#fff6c8'); }
};
// in the big scenes the star drops in beside your card once the fight is won
for (const [id, x, at] of [['s', 142, 0.72], ['ss', 116, 0.78], ['sss', 70, 0.8], ['god', 154, 0.78]]) {
  const base = SLOT_SCENES[id];
  SLOT_SCENES[id] = (m, t, now) => { base(m, t, now); const k = slotEase(t, at, at + 0.09); if (k <= 0) return; spStar(m, k < 1 ? 'hurt' : 'idle', 2, x, slotLerp(-2, 34, k) - (k >= 1 ? spHop(now, 0, 3) : 0), 21, now); slotBurst(x, 32, (t - at - 0.07) / 0.13, 12, 18, ['#ffffff', '#ffe08a']); };
}
{ const base = SLOTV.show; SLOTV.show = b => (b < 6 ? SLOTP.low : base(b)); }
// which scene plays: one that has not been on for a while
function spPick(pr) {
  const seen = (pr && pr.slotSeen) || [], L = Object.keys(SP_LOW).filter(k => !seen.includes(k)), id = L[Math.floor(Math.random() * L.length)] || 'road';
  if (pr) pr.slotSeen = [...seen, id].slice(-SLOTP.rest);
  return id;
}

// ---------------------------------------------------------------- S2: the strip while the reels spin
slotWait = (m, now) => {
  const reach = m.reach && m.t > PACHI.stops[2], kind = spSky(m.best), u = kind ? Math.max(0, Math.min(1, (m.t - PACHI.stops[0]) / SLOTP.hintIn)) : 0, S = SLOTP.sky[kind], W = SLOTV.w, H = SLOTV.h;
  slotSky(0.3, 0, 'DAY', now);
  if (u > 0) {
    ctx.save(); ctx.globalAlpha = 0.72 * u;
    if (S.cols) for (let b = 0; b < 8; b++) slotPx(0, b * 3, W, 3, mixCol(S.cols[0], S.cols[1], b / 7)); else for (let i = 0; i < 30; i++) slotPx(i * 8, 0, 8, 24, `hsl(${(i * 12 + Math.floor(now / 140) * 4) % 360},90%,64%)`);
    ctx.globalAlpha = 0.3 * u; slotPx(0, 24, W, H - 24, S.cols ? S.cols[1] : '#ffd0ff');
    ctx.globalAlpha = u; for (let i = 0; i < 18; i++) { const q = (now / (reach ? 900 : 1500) + i * 0.137) % 1; slotPx((i * 59) % W, 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? S.mote : '#ffffff'); } ctx.restore();
  }
  slotHero('walk', 1, W / 2 - 20 + Math.sin(now / 900) * 8, 34, now * (reach ? 1.8 : 1));
  if (m.skySay && u > 0) { const s = S.say, w = textW(s, 8) + 12; ctx.save(); ctx.globalAlpha = u; slotPx(W - w - 3, 2, w, 12, 'rgba(16,6,24,0.72)'); text(s, W - w / 2 - 3, 8.5, '#ffffff', 8); ctx.restore(); return; }
  for (let i = 0; i < 3; i++) { const x = W - ((now / (reach ? 14 : 26) + i * 84) % (W + 20)); ctx.save(); ctx.globalAlpha = 0.9; text('?', x, 14 + (i % 2) * 6 + Math.sin(now / 300 + i) * 2, u > 0.5 ? '#ffffff' : '#ffe9a8', 11); ctx.restore(); }
};

// ---------------------------------------------------------------- the summon: remember what was new, and where the bars stood
const spSets = sp => SETS.bonus.map((_, z) => z).filter(z => setMobs(z).includes(sp));
{
  const base = summon;
  summon = function (game, m, n, ...a) {
    const pr = game.profile, c0 = pr ? pr.coins || 0 : 0, own = pr ? setOwned(pr) : null, album = pr ? { ...(pr.album || {}) } : {}, p0 = pr ? [pr.pity || 0, pr.pitySS || 0] : [0, 0];
    if (m) m.flips = null;
    const r = base.call(this, game, m, n, ...a);
    if (!pr || !m || !m.results || m.results.length < 2 || (pr.coins || 0) >= c0 || !m.stopAt) return r;
    // S8: the best card lies last (a x100 climbs toward it)
    if (m.all) m.results = m.results.slice().reverse(); else { const b = m.results.indexOf(slotBest(m)); m.results.push(m.results.splice(b, 1)[0]); }
    m.reelCards = null; m.flips = m.results.map(() => null); m.rt = 0;
    // S10: the best copy of every card you did not hold before this summon
    const all = m.all || m.results, now = setOwned(pr), top = new Map(), stick = typeof albPages === 'function' ? new Set(albPages().flatMap(P => P.L)) : new Set(); m.tags = new Map();
    for (const c of all) if (!own.has(c.sp) && (!top.has(c.sp) || top.get(c.sp).tier < c.tier)) top.set(c.sp, c);
    for (const [sp, c] of top) { const z = spSets(sp)[0]; m.tags.set(c, z != null ? `SET ${setMobs(z).filter(s => now.has(s)).length}/${setMobs(z).length}` : stick.has(sp) && !album[sp] ? 'ALBUM +1' : ''); }
    // S1, S2: the scene, and whether the sky is explained
    if (m.best < 6) m.scene = spPick(pr); const k = spSky(m.best); m.skySay = false; if (k) { const S = pr.skySeen = pr.skySeen || {}; S[k] = (S[k] || 0) + 1; m.skySay = S[k] <= SLOTP.say; }
    // S13: the bars run from here to there once you are back at the shrine
    SLOTP.bar = { pr, from: p0, to: [pr.pity || 0, pr.pitySS || 0], hit: [m.pityHit, m.pitySSHit], at: 0 };
    game.save(); return r;
  };
}

// ---------------------------------------------------------------- S8: the cards wait face down
const spEnd = m => REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500, spMs = (m, i) => (m.slow === i ? SLOTP.best : REVEAL.flipMs);
const spFlip = (m, i) => (m.flips[i] == null ? 0 : Math.min(1, Math.max(0, (m.rt - m.flips[i]) / spMs(m, i))));
const spTurned = m => m.flips.every((f, i) => f != null && m.rt > f + spMs(m, i) + SLOTP.after);
const spReady = m => m.rt >= Math.max(REVEAL.flipAt, REVEAL.fly + REVEAL.stagger * m.results.length);
function spTurn(m, i) {
  if (m.flips[i] != null) return; const c = m.results[i], last = m.flips.filter(f => f == null).length === 1;
  m.flips[i] = m.rt; if (last && c.tier >= 5 && !SET.motion) m.slow = i;
  try { fgoalChime(c.tier >= 8 ? [659, 784, 1047] : c.tier >= 6 ? [659, 784] : [[392, 440, 494, 523, 587, 659][c.tier] || 659]); } catch (e) {}
}
function spTurnAll(m) { let k = 0; m.flips.forEach((f, i) => { if (f == null) m.flips[i] = m.rt + SLOTP.gap * k++; }); if (k) try { fgoalChime([523, 659]); } catch (e) {} }
{
  const base = updateGacha;
  updateGacha = (game, m, dt, ...a) => {
    if (!m || !m.results || !m.flips || m.allView || m.mileView) return base(game, m, dt, ...a);
    const take = (...k) => { const h = hit(...k); if (h) k.forEach(consume); return h; };
    if (m.t < m.intro) {   // the machine: a press goes to the cards, which land face down
      if (m.t > 300 && (take('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF') || mouse.click)) { mouse.click = false; m.t = m.intro; m.rt = 0; return; }
      return base(game, m, dt, ...a);
    }
    m.rt += dt; const end = spEnd(m);
    if (spTurned(m)) { if (m.t <= m.intro + end) m.t = m.intro + end + 1; return base(game, m, dt, ...a); }
    if (m.peek) { base(game, m, dt, ...a); m.t = m.intro + Math.min(m.rt, end - 1); return; }
    m.t = m.intro + Math.min(m.rt, end - 1); pachinkoTick(m, dt);
    if (!spReady(m)) { take('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF'); mouse.click = false; return; }
    if (take('Enter', 'Escape', 'KeyF') || clicked(SLOTP.all.x, SLOTP.all.y, SLOTP.all.w, SLOTP.all.h)) { mouse.click = false; spTurnAll(m); return; }
    if (take('Space', 'KeyJ')) { const i = m.flips.indexOf(null); if (i >= 0) spTurn(m, i); return; }
    if (mouse.click) { const i = speekRects(m).findIndex(R => mouse.x >= R.x - 6 && mouse.x < R.x + R.w + 6 && mouse.y >= R.y - 6 && mouse.y < R.y + R.h + 6); mouse.click = false; if (i >= 0) { if (m.flips[i] == null) spTurn(m, i); else if (spFlip(m, i) >= 1) m.peek = { c: m.results[i], at: performance.now() }; } }
  };
}
// a small plate with words, for the tags: NEW on orange, and what it fills on dark beside it, in one plate
function spTag(s, x, y, size = 7.5, more = '') {
  const w1 = textW(s, size) + 8, w2 = more ? textW(more, size) + 8 : 0, w = w1 + w2, x0 = x - w / 2;
  ctx.fillStyle = 'rgba(20,10,30,0.94)'; rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.fill(); ctx.save(); rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.clip(); ctx.fillStyle = '#b8461a'; ctx.fillRect(x0, y - 5.5, w1, 11); ctx.restore();
  ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 0.8; rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.stroke(); text(s, x0 + w1 / 2, y + 0.3, '#fff6c8', size); if (more) text(more, x0 + w1 + w2 / 2, y + 0.3, '#ffe9a8', size);
}
{
  const base = drawSummonReveal;
  drawSummonReveal = (m, now) => {
    if (!m.flips) return base(m, now);
    const t = m.t, end = spEnd(m), done = spTurned(m); m.t = done ? Math.max(m.rt, end + 1) : Math.min(m.rt, end - 1); try { base(m, now); } finally { m.t = t; }
    const R = speekRects(m), wait = m.flips.some(f => f == null), touch = typeof TOUCH === 'object' && TOUCH.on, next = m.flips.indexOf(null), over = Q => mouse.x >= Q.x && mouse.x < Q.x + Q.w && mouse.y >= Q.y && mouse.y < Q.y + Q.h;
    if (wait && spReady(m)) R.forEach((Q, i) => { if (m.flips[i] != null) return; const h = !touch && over(Q), a = h ? 0.95 : i === next ? 0.45 + 0.35 * Math.sin(now / 320) : 0; if (a <= 0) return; ctx.strokeStyle = `rgba(255,233,168,${a})`; ctx.lineWidth = 2; rrect(ctx, Q.x - 3, Q.y - 3, Q.w + 6, Q.h + 6, 5); ctx.stroke(); });
    R.forEach((Q, i) => { const s = m.tags && m.tags.get(Q.c); if (s == null || spFlip(m, i) < 1) return; const bob = Math.sin(now / 520 + i * 1.3) * 2.2; spTag(s ? 'NEW' : 'NEW!', Q.x + Q.w / 2, Q.y + Q.h + 7 + bob, 7.5, s); });
    if (wait && m.rt > REVEAL.flipAt) { popupButton({ ...SLOTP.all, label: touch ? 'FLIP ALL' : 'FLIP ALL (Enter)', primary: true, col: '#ffd860' }, now); text(touch ? 'Tap a card to turn it' : 'Click a card, or Space', SLOTP.all.x + SLOTP.all.w / 2, SLOTP.all.y + SLOTP.all.h + 11, '#ffffff', 8); }
  };
}
// the pages with every card of a x100 wear the NEW too
{
  const base = drawAllCards;
  drawAllCards = (m, now) => {
    const r = base(m, now), V = m.allView; if (!m.tags || !V || !m.all) return r; const x0 = (VW - (ALLV.cols * (ALLV.w + ALLV.gx) - ALLV.gx)) / 2;
    m.all.slice(V.page * ALLV.per, (V.page + 1) * ALLV.per).forEach((c, i) => { if (m.tags.has(c)) spTag('NEW', x0 + (i % ALLV.cols) * (ALLV.w + ALLV.gx) + ALLV.w / 2, ALLV.top + Math.floor(i / ALLV.cols) * (ALLV.h + ALLV.gy) + ALLV.h + 1.5, 7); });
    return r;
  };
}

// ---------------------------------------------------------------- S13: how full each ceiling is (bigsummon.js drawMilePlate asks)
// after a summon the bar runs to its new place: a guaranteed card fills it to the end first, flashes, and starts again
function spBarAt(pr, k, now) {
  const to = k ? pr.pitySS || 0 : pr.pity || 0, B = SLOTP.bar; if (!B || B.pr !== pr) return { v: to, flash: 0 };
  if (!B.at) B.at = now; const t = now - B.at, e = (a, b) => slotEase(t, a, b), max = (k ? PITY_SS : PITY).n; if (t > 2200) { if (k) SLOTP.bar = null; return { v: to, flash: 0 }; }
  if (B.hit[k]) return t < 1100 ? { v: slotLerp(B.from[k], max, e(200, 900)), flash: t > 800 ? (t - 800) / 300 : 0 } : { v: to * e(1300, 1900), flash: Math.max(0, 1 - (t - 1100) / 400) };
  return { v: slotLerp(B.from[k], to, e(200, 1300)), flash: 0 };
}
function spBars(pr, x, y, w, now) {
  [['S', PITY, '#ffb020', '#fff0b0'], ['SS', PITY_SS, '#ff5a6a', '#ffd0c8']].forEach(([name, P, a, b], k) => {
    const Q = spBarAt(pr, k, now), yy = y + k * 9.6, h = 8.6, f = Math.max(0, Math.min(1, Q.v / P.n)), left = Math.max(1, P.n - Math.round(Q.v));
    ctx.fillStyle = '#0e0418'; rrect(ctx, x, yy, w, h, 3); ctx.fill(); ctx.save(); rrect(ctx, x, yy, w, h, 3); ctx.clip(); const g = ctx.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, mixCol(a, '#ffffff', 0.25)); g.addColorStop(1, mixCol(a, '#000000', 0.35)); ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.fillRect(x, yy, w * f, h); if (f > 0.02) { ctx.fillStyle = b; ctx.fillRect(x + w * f - 1, yy, 1, h); }
    ctx.globalAlpha = 1; if (Q.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${0.8 * Q.flash})`; ctx.fillRect(x, yy, w, h); } ctx.restore(); ctx.strokeStyle = hexA(a, 0.8); ctx.lineWidth = 0.8; rrect(ctx, x, yy, w, h, 3); ctx.stroke();
    text(`${name} in at most ${left}`, x + w / 2, yy + h / 2 + 0.3, '#ffffff', 7);
  });
}
