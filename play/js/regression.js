'use strict';
// REGRESSION (2026-12-13, the user's design; every answer and the mock-ups in notes regression/ and _mockups/regression).
//   LEVEL 101   the cap is 101 (defs.js MAX_LV). The first time you reach it, a giant white hand comes down out of a ring of
//               light (the user's own drawing, restyled to the game's pixels: tools/make_regression_art.py, assets/hand_sheet)
//               and touches your forehead; a great light; when it clears a gate stands behind you: the game's carved double
//               door (object 260, as the invasions' gate) in the gate of light's white and gold, its doorway full of light,
//               the goddess above it and angels coming down round it (the user: "use old door but same color scheme").
//   THE CHOICE  walk through: you wake outside your house in Hearthvale at level 1, keeping EVERYTHING (gear, cards, gold, pets,
//               farm, quests, places, Ascension points) and the stats of your 100 levels (defs.js statLv), and the DEVOUR level
//               card is yours. Not yet: the gate waits beside your house until you walk into it.
//   REGRESSED   foes have twice the HP and hit twice as hard; levels up to 101 need twice the EXP.
//   HIGHER      (2026-12-27) at 101, 150 and 200 the goddess asks: Regression, or the limit 50 levels up (150, 200, 250) with 42 new stars in
//               the constellation. At 250 only Regression is left. Regression can be done again and again: every time all the levels' stats
//               are kept (regress.keep adds up) and foes grow one step (x2, x3, x4). A raised limit stays (regress.cap).
//   SECOND 101  the King (OmegaKingX, whose card already holds King's Legion) comes down and gives you his card: COURT OF THE
//               DEVOURED. Then the level stays 101 and EXP goes to Ascension as before.
//   DEVOUR      (the user's 16-frame hand, assets/devour_hand; the dragon was scrapped the same day) key 4, every 30 s after it
//               ends: a dark hand rises out of the ground in front of you, the Dimensional Caves' black hole swells over its
//               palm for 10 s pulling the foes round it in (each one swallowed drops its card, 100%), then the hand clenches on
//               it. A boss is only crushed, and swallowed too if the crush leaves it under 5% health.
//   COURT       key 4, every 60 s: the King's crown over you, and a golden court of random monsters rises to fight beside you for 20 s.
//               (2026-12-27, the user: "should summon 10 as base level and goes up to 20, the enemies that is summoned are always gold and is
//               random they are x3 the stats of there counter parts"): 10 at Lv 1, one more a level, 20 from Lv 11. Until then: the six strongest it ate.
// Both cards are level cards (hollowsoul.js): one each, no rank, they level for ever from kills and work from the level slot.
// Their frames (tools/make_regression_frames.py) recolour approved ones: the Chain's steel window (Devour, the hand and its black
// hole shown in it) and the Armoury's throne (Court, its red turned royal violet).
const REGR = {
  keep: MAX_LV - 1, foeK: 2, expK: 2, exec: 0.05,
  names: { devour: { card: 'Devour', short: 'Devour', spell: 'Devour' },
    court: { card: 'Court of the Devoured', short: 'Court', spell: 'Court of the Devoured' } },
  devour: { sp: 'rgdevour', art: '024', col: '#e8b850', el: 'dark', cd: 30000, mp: 30 },
  court: { sp: 'rgcourt', art: 'omega', col: '#ffd76a', el: 'holy', cd: 60000, mp: 40, n: 10, most: 20, k: 3, ms: 20000, floor: 5 },
  // the gate of light's colours (the mock-up the user picked), darkest to brightest
  ramp: ['#8a5c1e', '#c08a30', '#e8b850', '#ffd76a', '#fff0b8', '#fffbe8', '#ffffff'],
  light: ['#fff0b8', '#fffbe8', '#ffffff'],
};
const rgName = (th, k) => REGR.names[th][k];
const rgOf = pr => (pr.regress = pr.regress || { n: 0 });
const rgOn = pr => !!(pr && pr.regress && pr.regress.n);
// twice the EXP for every level while regressed (not for Ascension past the cap)
function regExpMul() { const pr = window.GAME && GAME.profile; return pr && rgOn(pr) && (pr.lv || 1) < MAX_LV ? REGR.expK : 1; }
// foes at double strength: only in the world your own regressed hero plays (not duels, not as an online guest)
// (2026-12-27: Regression again and again: foes x2 after the first, x3 after the second, x4 after the third...)
const rgFoeK = pr => 1 + Math.max(0, (pr && pr.regress && pr.regress.n) || 0);
function rgFoesOn(w) { const G = window.GAME; return !!(G && G.profile && rgOn(G.profile) && w && w === G.world && G.scene === 'world' && !(G.net && G.net.role === 'guest')); }

// ---------------------------------------------------------------- the two species (their cards' spells)
SPECIES[REGR.devour.sp] = { name: rgName('devour', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'brutal', trait: 'Bottomless',
  spell: { n: rgName('devour', 'spell'), a: 'nova', el: 'dark', fx: FX.HOLY, icon: 31, sx: 'rgdevour', mp: REGR.devour.mp, cd: REGR.devour.cd, always: true,
    d: 'A hand rises out of the ground and a black hole swells over its palm for 10 s, swallowing the foes round it; each one drops its card',
    short: 'Devour: a black hole in a giant hand swallows the foes round it; each drops its card.' } };
SPECIES[REGR.court.sp] = { name: rgName('court', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Royal Decree',
  spell: { n: rgName('court', 'spell'), a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'rgcourt', mp: REGR.court.mp, cd: REGR.court.cd, always: true,
    d: 'The King\'s crown over you: 10 to 20 random golden monsters rise and fight beside you, each three times as strong as the wild ones',
    short: 'Court of the Devoured: a golden army rises to fight for you.' } };
setTimeout(function rgWait() {
  let ok = true;
  for (const k of ['devour', 'court']) { const S = REGR[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } }
  if (!ok) setTimeout(rgWait, 400);
}, 0);
for (const th of ['devour', 'court']) { HS_NAMES[th] = rgName(th, 'card'); HS_SHORT[th] = rgName(th, 'short'); HS_SPECIES[th] = REGR[th].sp; }
HS_INK.devour = { top: '#ffe9a8', mid: '#e8b850', line: '#1a0624' };
HS_INK.court = { top: '#fff6d0', mid: '#f0b838', line: '#22063a' };
HS_PANEL.devour = { edge: ['#0a0210', '#e8d8ff', '#a890c8', '#e8b850', '#160622'], fill: '#120a1c' };
HS_PANEL.court = { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#7a3aa8', '#160522'], fill: '#140c26' };
HS_FOOT.devour = L => 'every foe before it, swallowed';
const rgCourtN = L => Math.min(REGR.court.most, REGR.court.n + Math.max(0, (L || 1) - 1));
HS_FOOT.court = L => `${rgCourtN(L)} golden monsters, x${REGR.court.k} strong`;

// ---------------------------------------------------------------- the frames: the Chain's and the Armoury's, recoloured
// (same art, same measured boxes: only the pictures differ)
{
  const copy = (F, from, to) => JSON.parse(JSON.stringify(F).split(from).join(to));
  HS_FRAMES.devour = copy(HS_FRAMES.chain, '_chain_', '_devour_');
  // (2026-12-13: Court had the Armoury's throne and looked just like that card; the user: use the hand, the one that comes down.
  // It takes the Chain's window frame too, in royal violet and gold, the white hand of the gate in its window: rgCourtScene)
  HS_FRAMES.court = copy(HS_FRAMES.chain, '_chain_', '_court_');
  HS_FRAMES.devour.big.ink = '#fff0d0'; HS_FRAMES.devour.big.soft = '#e8d0a8';
  for (const [a, b] of [['chain', 'devour'], ['chain', 'court']]) for (const z of ['card', 'mini']) {
    const A = `assets/${z}_frame_${a}_pixel.png`, B = `assets/${z}_frame_${b}_pixel.png`;
    if (HS_HOLE[A]) HS_HOLE[B] = HS_HOLE[A].slice();
    if (HS_BAR[A]) HS_BAR[B] = HS_BAR[A].slice();
  }
}
// DEVOUR'S HAND (the user's own 16 frames, tools/make_devour_hand.py: 70 x 140 cells in one row, the wrist at the bottom middle)
// 0-2 the ground cracks, 3-5 the hand rises, 6 the open palm, 11 the palm lit gold, 12 the fingers closing on the orb, 13 the
// crush, 14 the fist, 15 the fist sinking. The black hole over the palm is the game's own: the Dimensional Caves' (caves.js).
const RGV_SHEET = { src: 'assets/devour_hand.png', w: 70, h: 140, ax: 35, ay: 132 };
function rgDvHandFrame(i, x, y, s = 1, alpha = 1) {
  const im = img(RGV_SHEET.src); if (!im || !im.complete || !im.naturalWidth) return;
  const S = RGV_SHEET; ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(im, i * S.w, 0, S.w, S.h, Math.round(x - S.ax * s), Math.round(y - S.ay * s), Math.round(S.w * s), Math.round(S.h * s));
  ctx.restore();
}
// the cave's black hole, r its size (30 is a cave hole of the lowest rank), rank 0-9 (its ring turns red-gold from rank 6)
function rgHole(cx, cy, r, rank, coreK, now) {
  if (r < 0.6) return;
  drawGalaxy(cx, cy, r, now, 1, false, coreK);
  drawPhotonRing(cx, cy, r, rank, now, r * 0.13 * coreK);
}
// THE CAST'S TIMELINE (ms from the cast; the mock-up the user approved, 2026-12-13: "BUILD IT")
const RGV = {
  rise: 900,                  // the crack (0-300, 100 ms a frame) and the hand coming up (300-900, 200 ms a frame)
  hold: 10000,                // the black hole swells over the palm for 10 s, pulling foes in
  sink: 420,                  // its last 0.42 s: yanked down into the palm, shrinking to the fist's orb
  shut: [[12, 110], [13, 120], [14, 290]],   // then the fingers snap shut, the crush, the fist
  gone: 900, fade: 400,       // the fist sinking, then fading
  ahead: 50,                  // the hand stands this far in front of you
  top: 96, palm: 48,          // the hole's middle over the wrist: over the fingertips, then in the palm
  r0: 3, r1: 31.5, rPalm: 7.2,     // its size: a spark, full, the orb in the fist
  pull0: 70, pull1: 190,      // how far it pulls (from the hand's foot), as it grows
};
RGV.end = RGV.rise + RGV.hold;
RGV.total = RGV.end + RGV.shut.reduce((n, [, ms]) => n + ms, 0) + RGV.gone + RGV.fade;
const rgEaseOut = u => 1 - Math.pow(1 - u, 1.6);
// where the cast stands at t: which frame, and the hole (null when there is none)
function rgDvAt(t) {
  const R = RGV; let fr = 15, hole = null, alpha = 1;
  if (t < 300) fr = Math.floor(t / 100);
  else if (t < R.rise) fr = 3 + Math.floor((t - 300) / 200);
  else if (t < R.end - R.sink) fr = 6;
  else if (t < R.end) fr = 11;
  else { let u = R.end; fr = 15; for (const [f, ms] of R.shut) { if (t < u + ms) { fr = f; break; } u += ms; }
    if (fr === 15 && t > u + R.gone) alpha = Math.max(0, 1 - (t - u - R.gone) / R.fade); }
  if (t >= R.rise && t < R.end + 70) {
    const g = rgEaseOut(Math.min(1, (t - R.rise) / (R.hold - R.sink)));
    let r = R.r0 + (R.r1 - R.r0) * g, dy = R.top, dx = 1, a = 1;
    if (t >= R.end - R.sink) { const k = Math.pow(Math.min(1, (t - (R.end - R.sink)) / R.sink), 3); r = R.r1 + (R.rPalm - R.r1) * k; dy = R.top + (R.palm - R.top) * k; dx = 1 - k; }
    if (t >= R.end) a = Math.max(0, 1 - (t - R.end) / 70);
    hole = { r, dx, dy, a, g, rank: Math.round(g * 9), coreK: 1 + g * ((typeof HOLE_GROW === 'object' ? HOLE_GROW.max : 1.6) - 1) };
  }
  return { fr, hole, alpha };
}
// THE DEVOUR CARD'S WINDOW: the hand rising out of its crack, the black hole swelling over its palm, the fist closing on it, in
// a loop (X, Y: the window's corner on screen; a: screen px per art px; W x H: the window in art px)
const RGD_CARD = { loop: 5200, bg: {} };
// (the hand's sheet is asked for a little after start-up, so the card's window is never empty the first time it is opened)
setTimeout(() => { try { img(RGV_SHEET.src); } catch (e) { } }, 4000);
function rgDevourScene(X, Y, a, W, H, now, still) {
  const P = (x, y, w, h, col) => { const x0 = Math.round(X + x * a), y0 = Math.round(Y + y * a);
    ctx.fillStyle = col; ctx.fillRect(x0, y0, Math.max(1, Math.round(X + (x + w) * a) - x0), Math.max(1, Math.round(Y + (y + h) * a) - y0)); };
  // the dark: four violet bands, dotted into one another, a violet glow where the black hole hangs
  // (made once per window size at one art pixel a pixel, then drawn scaled)
  const key = W + 'x' + H; let bg = RGD_CARD.bg[key];
  if (!bg) {
    bg = RGD_CARD.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
    const band = ['#0c0412', '#160820', '#200c2e', '#2c1240'], halo = ['#3a1a52', '#552a72', '#7a44a0'];
    const hx = W / 2 + 2, hy = H * 0.36, hr = Math.min(W, H) * 0.62;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b;
      for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - hx) / 1.25, y - hy) / hr, t = BY4[y & 3][x & 3] / 16; let col = null;
        if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.45; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
        g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, Math.round(X), Math.round(Y), Math.round(W * a), Math.round(H * a)); ctx.imageSmoothingEnabled = sm; }
  // embers rising
  for (let i = 0; i < 9; i++) { const ex = (i * 37 + 11) % W, ey = H - ((now / 30 + i * 53) % (H + 10)); if (ey > 0 && ey < H) P(ex, ey, 1, 1, i % 3 ? '#e8b850' : '#fff0b8'); }
  // the cast squeezed into the loop: the swell takes 3.4 s here, not 10
  const u = now % RGD_CARD.loop, sq = RGV.rise + 3400; let t = u < RGV.rise ? u : u < sq ? RGV.rise + (u - RGV.rise) / 3400 * RGV.hold : RGV.end + (u - sq);
  // (the small card is kept as a still picture, hsMiniImg: it always shows the open palm under a grown black hole)
  if (still) t = RGV.rise + 6000;
  if (t > RGV.total) return;
  // a tall window shows the whole hand; a short wide one (the small card) comes in close on its fingers and the black hole
  // (the cell's rows 20-108), the wrist below the window's foot
  const tall = H >= W * 0.8, s = tall ? H / RGV_SHEET.h * 0.98 : H / 88, wx = X + W / 2 * a, wy = tall ? Y + (H - 1) * a : Y + (H + 24 * s) * a, S = rgDvAt(t);
  rgDvHandFrame(S.fr, wx, wy, s * a, S.alpha);
  if (S.hole && S.hole.a > 0) { ctx.save(); ctx.globalAlpha *= S.hole.a; rgHole(wx + S.hole.dx * s * a, wy - S.hole.dy * s * a, S.hole.r * s * a, S.hole.rank, S.hole.coreK, now); ctx.restore(); }
}
// THE COURT CARD'S WINDOW: the white hand of the gate (assets/hand_sheet.png, the one that comes down at level 101) in a loop:
// its ring of light, the hand coming down through it, the touch and its light, the hand drawing back, a star left behind
const RGC_CARD = { seq: [[0, 260], [1, 300], [2, 300], [3, 420], [4, 520], [5, 520], [6, 340], [7, 380], [-1, 260]], bg: {} };
RGC_CARD.loop = RGC_CARD.seq.reduce((n, [, ms]) => n + ms, 0);
setTimeout(() => { try { img(RGH_SHEET.src); } catch (e) { } }, 4200);
function rgCourtScene(X, Y, a, W, H, now, still) {
  // a royal night: violet bands, dotted into one another, warm gold light where the hand comes down
  const key = W + 'x' + H; let bg = RGC_CARD.bg[key];
  if (!bg) {
    bg = RGC_CARD.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
    const band = ['#0e0620', '#170a30', '#22103e', '#2e1650'], halo = ['#4a2a62', '#7a5070', '#b88a5a'];
    const hx = W / 2, hy = H * 0.42, hr = Math.min(W, H) * 0.7;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b;
      for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - hx) / 1.3, y - hy) / hr, t = BY4[y & 3][x & 3] / 16; let col = null;
        if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.6; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
        g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, Math.round(X), Math.round(Y), Math.round(W * a), Math.round(H * a)); ctx.imageSmoothingEnabled = sm; }
  // gold motes drifting down
  for (let i = 0; i < 8; i++) { const ex = (i * 41 + 7) % W, ey = (now / 40 + i * 47) % (H + 10) - 5; if (ey > 0 && ey < H) { ctx.fillStyle = i % 3 ? '#ffd76a' : '#fff0b8'; ctx.fillRect(Math.round(X + ex * a), Math.round(Y + ey * a), Math.max(1, Math.round(a)), Math.max(1, Math.round(a))); } }
  // which frame (the small card, a still picture, always shows the hand reaching down)
  let fr = 3;
  if (!still) { let u = now % RGC_CARD.loop; for (const [f, ms] of RGC_CARD.seq) { if (u < ms) { fr = f; break; } u -= ms; } }
  if (fr < 0) return;
  const im = img(RGH_SHEET.src); if (!im || !im.complete || !im.naturalWidth) return;
  const S = RGH_SHEET, s = H / S.h * 1.12 * a, cx = X + W / 2 * a, ty = Y + H * 0.86 * a;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, (fr % S.cols) * S.w, Math.floor(fr / S.cols) * S.h, S.w, S.h, Math.round(cx - S.ax * s), Math.round(ty - S.ay * s), Math.round(S.w * s), Math.round(S.h * s));
  ctx.restore();
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c);
    if (th === 'devour' && F.win) {
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { rgDevourScene(X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('rgDevourScene', e); }
      ctx.restore(); return;
    }
    if (th === 'court' && F.win) {
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { rgCourtScene(X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('rgCourtScene', e); }
      ctx.restore(); return;
    }
    if (th === 'devour' || th === 'court') return;
    return base(F, P, cx, cy, rx, ry, k, now, c);
  };
}

// ---------------------------------------------------------------- what each level wakes (lvbalance.js moves them to levels 1-5)
HS_LADDERS.devour = [[1, 'Devour'], [3, 'Tremor'], [5, 'Wider pull'], [7, 'Iron grip'], [10, 'Feast']];
HS_POWER_SETS.devour = [
  [1, 'Devour', 'key 4: a black hole in a giant hand pulls in the foes round it for 10 s, each one drops its card; a boss the clench leaves under 5% health is swallowed too', 1, 1],
  [3, 'Tremor', 'the hand rising stuns the foes beside you', null, 0],
  [5, 'Wider pull', 'it pulls from a third further', null, 0],
  [7, 'Iron grip', 'its clench crushes a boss 50% harder', null, 0],
  [10, 'Feast', 'every foe it swallows heals you 3% of your HP', null, 0],
];
HS_LADDERS.court = [[1, 'The Court rises'], [3, 'Royal guard'], [5, 'Crowned blades'], [7, 'Loyal unto death'], [10, "The King's own"]];
HS_POWER_SETS.court = [
  [1, 'The Court rises', L => `key 4: ${rgCourtN(L)} random golden monsters fight for you, with x${REGR.court.k} the stats of the wild ones (one more each level, up to ${REGR.court.most})`, 1, 1],
  [3, 'Royal guard', 'the spirits take 30% less damage', null, 0],
  [5, 'Crowned blades', 'the spirits hit 30% harder', null, 0],
  [7, 'Loyal unto death', 'a spirit that falls bursts in golden light', null, 0],
  [10, "The King's own", L => `the spirits stay ${Math.round(rgCourtMs(L) / 1000)} s`, null, 0],
];
const rgCourtMs = L => (L >= 10 ? 25000 : REGR.court.ms);
{
  const base = cardSpell;
  cardSpell = c => {
    const s = base(c); if (!s || !c || !c.hl) return s;
    if (c.sp === REGR.devour.sp) { s.name = rgName('devour', 'spell'); s.el = 'dark'; s.cd = REGR.devour.cd; }
    if (c.sp === REGR.court.sp) { s.name = rgName('court', 'spell'); s.el = 'holy'; s.cd = REGR.court.cd; }
    return s;
  };
}
{
  const base = cardPassives;
  cardPassives = c => {
    const set = c && c.sp === REGR.devour.sp ? [['crit', 'Bottomless'], ['burst', 'Event Horizon'], ['regen', 'Feast'], ['thorns', 'Iron Grip']]
      : c && c.sp === REGR.court.sp ? [['crit', 'Royal Decree'], ['barrier', 'Crown'], ['mana', 'Tribute'], ['regen', 'Court Rites']] : null;
    // (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
  };
}
if (typeof LCAST === 'object') {
  LCAST.theme.devour = { col: '#e8b850', light: '#f0d8ff', notes: [196, 247, 294] };
  LCAST.theme.court = { col: '#ffd76a', light: '#fff4c8', notes: [523, 659, 784] };
  setTimeout(function rgFx() {
    const S = window.SPELL_FX; if (!S || !S.lv_holy_aura) { setTimeout(rgFx, 500); return; }
    for (const part of ['aura', 'ring']) { if (!S[`lv_devour_${part}`] && S[`lv_dark_${part}`]) S[`lv_devour_${part}`] = S[`lv_dark_${part}`]; if (!S[`lv_court_${part}`] && S[`lv_holy_${part}`]) S[`lv_court_${part}`] = S[`lv_holy_${part}`]; }
  }, 0);
}
if (typeof LCOMBO === 'object') { LCOMBO.ki.devour = 25; LCOMBO.ki.court = 25; }
// lvbalance.js loads after this file: its damage goal and the always-on bonuses, once it is there
setTimeout(function rgLvb() {
  if (typeof LVB !== 'object') { setTimeout(rgLvb, 300); return; }
  LVB.dps.devour = 2.0; LVB.dps.court = 2.0;
  LVB.bonus.devour = ['Hunger', 'always on: a foe your blows leave under 5% health dies at once'];
  LVB.bonus.court = ["King's dignity", 'always on: +8% max HP and +8% attack'];
}, 0);
// the level card in your level slot, and its level (only for the hero this screen plays)
function rgSlotLv(a, th) {
  const G = window.GAME; if (!G || !G.world || a !== G.world.player || typeof lvCard !== 'function') return 0;
  const c = lvCard(G.profile); return c && hsTheme(c) === th ? (typeof lvEff === 'function' ? lvEff(c.hl.lv || 1) : c.hl.lv || 1) : 0;
}

// ---------------------------------------------------------------- the casts (they bypass levelcast.js's wrapper, so they call
// its spectacle themselves, as invcards.js does)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const own = sp && (sp.sx === 'rgdevour' || sp.sx === 'rgcourt');
    if (!own) return base(world, a, sp, link, boost);
    if (sp.sx === 'rgdevour') rgDevourCast(world, a, sp, link || 0, boost || 1); else rgCourtCast(world, a, sp, link || 0, boost || 1);
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
// a soft sound of our own (the effects bus): bells, a growl, a bite
function rgSound(kind) {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime, out = A.fx;
    const tone = (f0, f1, dur, vol, type, at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    };
    if (kind === 'ring') [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 1.6, 0.035, 'sine', i * 0.18));
    else if (kind === 'touch') { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f * 1.002, 2.4, 0.04, 'sine', i * 0.06)); tone(262, 262, 2.6, 0.05, 'triangle'); }
    else if (kind === 'gate') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 1.8, 0.03, 'sine', 0.2 + i * 0.22));
    else if (kind === 'walk') [1319, 1047, 784, 523].forEach((f, i) => tone(f, f, 1.4, 0.03, 'sine', i * 0.15));
    else if (kind === 'rise') { tone(62, 48, 0.9, 0.08, 'sawtooth'); tone(41, 36, 1.0, 0.1, 'sine'); }
    else if (kind === 'roar') { tone(110, 58, 0.9, 0.07, 'sawtooth'); tone(82, 44, 1.1, 0.09, 'square'); tone(55, 40, 1.2, 0.1, 'sine'); }
    else if (kind === 'pull') tone(180, 60, 0.6, 0.04, 'triangle');
    else if (kind === 'bite') { tone(140, 40, 0.25, 0.12, 'square'); tone(70, 30, 0.35, 0.12, 'sine'); }
    else if (kind === 'king') [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 1.6, 0.035, 'triangle', i * 0.16));
    else if (kind === 'court') { [523, 659, 784].forEach((f, i) => tone(f, f, 1.4, 0.035, 'triangle', i * 0.1)); tone(131, 131, 1.6, 0.05, 'sine'); }
  } catch (e) {}
}
// (the story's bosses and other set foes are not food, as for the black holes: caves.js holeFood; they are only bitten)
const rgBossy = m => !!(m.boss || m.miniBoss || m.guardian != null || m.eliteEvt || m.raidBoss || m.alphaKey || m.wellGuard || m.storyKeeper || m.storyFinal || m.trialSovereign || m.weeklyLord || m.wellBoss || m.sqBoss);

// ---- DEVOUR: a hand rises out of the ground in front of you; the Dimensional Caves' black hole swells over its palm for 10 s and
// pulls the foes round it in, each one swallowed (its card dropped) the moment it reaches the core; then the hand snaps shut on it
function rgDevourCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost);
  a.castLen = 600;
  world.spellName = { str: (L >= 10 ? `${rgName('devour', 'spell')} · LV ${sp.hlvShown || L}` : rgName('devour', 'spell')).toUpperCase(), col: REGR.devour.col, t: 2200, team: a.team, big: true };
  // in front of you; looking straight up or down, on the nearer foe's side
  const dv = DV[a.dir] || [1, 0]; let face = Math.sign(dv[0]);
  if (!face) { const f = enemiesOf(world, a).filter(o => !o.dead).sort((p, q) => dist(p, a) - dist(q, a))[0]; face = f && f.x < a.x ? -1 : 1; }
  const G = { rgDevour: true, mine: a.kind === 'player', owner: a, t: 0, dur: RGV.total + 50, face, x: Math.round(a.x + face * RGV.ahead), y: Math.round(a.y + 2), b, L,
    wide: L >= 5 ? 1.33 : 1, caught: [], bosses: new Set(), did: {}, eaten: 0 };
  world.fx.push(G);
  // its cooldown counts from when the fist has gone (the user's OK, 2026-12-13), so the long cast doesn't eat into it
  if (a.kind === 'player' && typeof LV === 'object' && LV.castAt && performance.now() - LV.castAt < 100) { LV.readyAt += RGV.total; LV.cdMax += RGV.total; }
  rgSound('rise');
  return G;
}
// the hole's middle in the world (z: its height over the ground) and how far it pulls, at the cast's time
function rgHoleAt(G) {
  const S = rgDvAt(G.t); if (!S.hole) return null;
  const H = S.hole; return { x: G.x + H.dx, y: G.y, z: H.dy, r: H.r, reach: (RGV.pull0 + (RGV.pull1 - RGV.pull0) * H.g) * G.wide, H };
}
function rgDevourTick(w, G, dt) {
  const a = G.owner, t = G.t, at = (k, ms, f) => { if (t >= ms && !G.did[k]) { G.did[k] = true; f(); } };
  // the hand is up: a low rumble, and (LV 3) the foes beside you reel
  at('up', RGV.rise, () => {
    rgSound('pull'); w.shake = Math.max(w.shake || 0, 2);
    if (G.L >= 3 && a) for (const o of enemiesOf(w, a)) if (!o.dead && o.kind === 'monster' && dist(o, a) < 90) { o.stun = Math.max(o.stun || 0, 1500); if (o.state !== 'air') { o.state = 'hurt'; setAnim(o, 'hurt', true); } }
  });
  const O = rgHoleAt(G);
  // THE PULL: while the hole is open, every foe in its reach is caught and drawn up into it, spiralling and shrinking; one that
  // reaches the core is swallowed there and then. A boss is too big: it only feels the crush.
  if (O && a && t < RGV.end) {
    for (const o of enemiesOf(w, a)) {
      if (o.dead || o.remove || o.rgEat || o.dying) continue;
      const d = Math.hypot(o.x - O.x, (o.y - O.y) * 1.6); if (d > O.reach) continue;
      if (o.kind !== 'monster' || o.ally || o.pet || rgBossy(o) || o.mimic) { G.bosses.add(o); continue; }
      o.rgEat = { t: 0, x0: o.x, y0: o.y, s0: o.scale || 1, ang: Math.random() * 6.28, ms: 650 + Math.min(500, d * 2) };
      o.state = 'hurt'; o.stun = 99999; o.vx = o.vy = 0; setAnim(o, 'hurt', true);
      G.caught.push(o);
    }
    for (const o of G.caught) {
      if (o.dead || !o.rgEat) continue;
      const E = o.rgEat; E.t += dt; const k = Math.min(1, E.t / E.ms), kk = k * k; E.ang += dt / 1000 * (4 + 14 * k);
      const sw = (1 - k) * 12;
      o.x = E.x0 + (O.x - E.x0) * kk + Math.cos(E.ang) * sw; o.y = E.y0 + (O.y - E.y0) * kk; o.z = O.z * kk + Math.sin(E.ang) * sw * 0.4;
      o.vx = o.vy = 0; o.state = 'hurt'; o.stun = 99999; o.scale = E.s0 * (1 - 0.85 * kk); o.alpha = 1 - 0.6 * kk;
      if (k >= 1) { rgSwallow(w, a, o); G.eaten++; rgFeast(w, G, a, 1);
        for (let q = 0; q < 5; q++) w.particles.push({ x: O.x + rand(-4, 4), y: O.y - O.z + rand(-4, 4), vx: rand(-40, 40), vy: rand(-40, 20), t: 0, life: 300, col: q % 2 ? '#ffd76a' : '#b890e8', size: 1.6 }); }
    }
    G.caught = G.caught.filter(o => !o.dead && !o.remove && o.rgEat);
    // dust and light streaming into it
    if (Math.random() < dt / 40) { const an = Math.random() * 6.28, rr = O.reach * rand(0.5, 1), ox = O.x + Math.cos(an) * rr, oy = O.y + Math.sin(an) * rr * 0.6;
      w.particles.push({ x: ox, y: oy, vx: (O.x - ox) * 1.8, vy: (O.y - O.z - oy) * 1.8, t: 0, life: 480, col: Math.random() < 0.5 ? '#b890e8' : '#e8b850', size: 1.6 }); }
  }
  // THE CLENCH: what is still on its way in is swallowed; a boss in reach is crushed, and finished if left under 5% health
  at('shut', RGV.end, () => {
    rgSound('bite'); w.shake = Math.max(w.shake || 0, 3);
    const px = G.x, py = G.y - RGV.palm;
    w.rings.push({ x: px, y: py, r: 10, t: 0, col: '#b890e8' });
    for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2, v = rand(50, 110); w.particles.push({ x: px, y: py, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6 - 20, t: 0, life: rand(300, 480), col: k % 3 ? '#b890e8' : k % 2 ? '#ffd76a' : '#fff0b8', size: 1.8 }); }
    let now = 0;
    for (const o of G.caught) { if (o.dead || o.remove) continue; rgSwallow(w, a, o); now++; }
    const reach = (RGV.pull1 * G.wide) * 1.1;
    for (const o of G.bosses) {
      if (o.dead || o.remove || Math.hypot(o.x - G.x, (o.y - G.y) * 1.6) > reach) continue;
      if (a) dealDamage(w, a, o, { base: G.b * (G.L >= 7 && o.kind === 'monster' ? 1.5 : 1), el: 'dark', spell: true, status: true, pop: 120, push: 30 });
      const f = vfxAt('xf_hit_white', o.x, o.y - 14, 0.8, {}); if (f) w.fx.push(f);
      if (o.kind === 'monster' && !o.dead && o.maxHp && o.hp > 0 && o.hp < o.maxHp * REGR.exec) { rgSwallow(w, a, o, true); now++; }
    }
    G.eaten += now; rgFeast(w, G, a, now);
    if (G.eaten > 1) floatText(w, px, py - 30, `${G.eaten} DEVOURED`, '#f0d8ff', 10);
    G.caught = [];
  });
  if (t >= RGV.total) G.dur = 0;
}
// FEAST (LV 10): every foe swallowed heals you 3% of your HP
function rgFeast(w, G, a, n) {
  if (!n || G.L < 10 || !a || a.dead) return;
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.03 * n);
  G.fed = (G.fed || 0) + n; if (!G.fedAt || performance.now() - G.fedAt > 700) { G.fedAt = performance.now(); floatText(w, a.x, a.y - 50, `FEAST +${G.fed}`, '#ffd76a', 9); G.fed = 0; }
}
// a foe swallowed: gone at once, credited as a kill (EXP, quests, drops), its card dropped for sure (onMonsterKill below), and
// the strongest are remembered for the King's Court
function rgSwallow(w, a, o, boss) {
  o.rgEaten = true; o.rgEat = null;
  if (o.hp > 0) o.hp = 0;
  try { kill(w, o); } catch (e) { console.warn('rgSwallow', e); }
  o.remove = true;
  floatText(w, o.x, o.y - 30, boss ? 'EXECUTED' : 'DEVOURED', boss ? '#ffd76a' : '#e0c8ff', boss ? 10 : 8);
  for (let k = 0; k < 6; k++) w.particles.push({ x: o.x + rand(-6, 6), y: o.y - 8, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, life: 400, col: k % 2 ? '#e8b850' : '#9a6ac8', size: 1.8 });
  const G = window.GAME, pr = G && G.profile;
  if (pr && o.sp && SPECIES[o.sp] && !SPECIES[o.sp].raid) {
    const R = rgOf(pr), E = (R.eaten = R.eaten || []), s = Math.round((o.rgBase || o.maxHp || 1) * (1 + (o.tier || 0) * 0.5));
    const had = E.find(e => e.sp === o.sp);
    if (had) { if (s > had.s) { had.s = s; had.tier = o.tier || 0; } } else E.push({ sp: o.sp, tier: o.tier || 0, s });
    E.sort((p, q) => q.s - p.s); E.length = Math.min(E.length, 12);
    R.ate = (R.ate || 0) + 1;
  }
}
function rgDevourDraw(G) {
  const S = rgDvAt(G.t); if (S.alpha <= 0) return;
  rgDvHandFrame(S.fr, G.x, G.y, 1, S.alpha);
  // the black hole hangs high over the hand: drawn in the late pass, over the town's tall props (a bench behind the hand cut
  // through its ring)
  if (S.hole && S.hole.a > 0) {
    const H = S.hole, x = G.x + H.dx, y = G.y - H.dy, now = performance.now(), W = window.GAME && GAME.world;
    const draw = () => { ctx.save(); ctx.globalAlpha *= H.a; rgHole(x, y, H.r, H.rank, H.coreK, now); ctx.restore(); };
    if (W && W.fx.includes(G)) (W.lateDraw = W.lateDraw || []).push(draw); else draw();
  }
}
{
  const base = drawFx;
  drawFx = f => (f && f.rgDevour ? rgDevourDraw(f) : f && f.rgCrown ? rgCrownDraw(f) : f && f.rgRise ? rgRiseDraw(f) : base(f));
}

// ---- COURT OF THE DEVOURED: the crown, and the spirits of what Devour ate
function rgCourtCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, G = window.GAME, pr = G && G.profile;
  a.castLen = 600;
  world.spellName = { str: rgName('court', 'spell').toUpperCase(), col: REGR.court.col, t: 2200, team: a.team, big: true };
  // (2026-12-27: any monster of the Wilds, as strong as one of its kind would be right here, regressed foes' double health and blows counted, times three)
  const all = [...new Set(ZONES.flatMap(Z => Z.mobs.concat(Z.mobs2 || [])))].filter(id => D.monsters[id] && SPECIES[id] && D.monsters[id].h <= 48), N = rgCourtN(sp.hlvShown || L), pool = [];
  let deck = []; while (pool.length < N && all.length) { if (!deck.length) deck = all.slice().sort(() => Math.random() - 0.5); pool.push(deck.pop()); }
  const R0 = world.overworld && !world.interior ? regionAt(a.x) : G && G.outside && G.outside.overworld && world.from ? regionAt(world.from.x) : null, foe = world.actors.find(m => m.kind === 'monster' && !m.ally && !m.pet && !m.dead && !m.boss && m.tier != null);
  const rank = R0 && R0.zone >= 0 ? areaRank(R0) : foe ? foe.tier : Math.min(9, Math.floor(((pr && pr.lv) || 1) / 11)), K = REGR.court.k * (pr && rgOn(pr) ? rgFoeK(pr) : 1);
  // the old court goes before the new one rises
  for (const m of world.actors) if (m.rgCourt && m.owner === a && !m.dead) m.legionT = 1;
  const ms = rgCourtMs(L);
  world.fx.push({ rgCrown: true, owner: a, t: 0, dur: 2200 });
  rgSound('court');
  pool.forEach((id, i) => {
    world.timers.push({ t: 500 + i * 90, fn: () => {
      if (a.dead) return;
      // (in two rings round you, the inner one ten strong)
      const n = pool.length, out = i >= 10, inN = Math.min(10, n), an = out ? (i - 10 + 0.5) / (n - 10) * Math.PI * 2 : i / inN * Math.PI * 2, r = out ? 74 : 46, at = findOpen(world, a.x + Math.cos(an) * r, a.y + Math.sin(an) * r * 0.6), m = makeMonster(id, Math.max(REGR.court.floor, Math.min(9, rank)), at.x, at.y);
      Object.assign(m, { bank: rgGoldBank(id, m.pal) || undefined, ally: true, owner: a, team: a.team, slot: (i % 10 - 4.5) * 0.6, scale: 0.9, rgCourt: L, legionT: ms, rgAt: { x: Math.cos(an) * r, y: Math.sin(an) * r * 0.6 } });
      m.maxHp = Math.round(m.maxHp * K); m.def *= REGR.court.k; m.atk *= K * (L >= 5 ? 1.3 : 1) * (1 + 0.04 * ((sp.hlvShown || L) - 1)); m.spell = null; m.home = { x: m.x, y: m.y }; m.hp = m.maxHp;
      if (m.ai) m.ai.t = 0;
      m.alpha = 0; m.rgIn = 0;
      world.actors.push(m);
      world.fx.push({ rgRise: true, x: Math.round(m.x), y: Math.round(m.y), t: 0, dur: 900 });
      world.rings.push({ x: m.x, y: m.y, r: 18, t: 0, col: '#ffd76a' });
      for (let k = 0; k < 5; k++) world.particles.push({ x: m.x + rand(-8, 8), y: m.y, vx: rand(-10, 10), vy: rand(-70, -30), t: 0, life: 600, col: k % 2 ? '#fff0b8' : '#ffd76a', size: 1.6 });
    } });
  });
}
// the spirits: gold, taking less (LV 3), and bursting in light when they fall (LV 7)
// (bright gold with a one-pixel rim of pale light, 2026-12-13: plain sepia read as a dull brown, not a royal court)
const RG_GOLD_F = 'grayscale(1) sepia(1) saturate(3.4) hue-rotate(-4deg) brightness(1.42) contrast(1.08) drop-shadow(0 0 1px #fff3c0)';
// (a phone draws the same gold without the rim: colours alone need one copy of a monster's sheet, a rim needs one for every frame, and there can be 20)
const RG_GOLD_T = RG_GOLD_F.replace(/ drop-shadow.*$/, '');
// (2026-12-27, the user: "monster that is summoned arnt gold they are normal colors": PERFORMANCE = Fast draws no canvas filters at all, so
// the gold was gone there. Each monster's sheet is now painted gold once, pixel by pixel, and the Court wears that on every setting; also
// never under a level 50 monster's strength, REGR.court.floor, wherever you call it)
const RG_GOLD = { map: new Map(), max: 24, ramp: ['#3a1c06', '#7a4a10', '#b8801c', '#e8b030', '#ffd84a', '#ffee90', '#fffbe0'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) };
function rgGoldBank(sp, pal) {
  const B = D.monsters[sp]; if (!B || B.den) return null; const im = B.canvas || img(B.imgs ? B.imgs[Math.min(pal || 0, B.imgs.length - 1)] : B.img), W = im && (im.naturalWidth || im.width), H = im && (im.naturalHeight || im.height); if (!W || !H || im.complete === false) return null;
  const key = sp + '|' + (pal || 0), M = RG_GOLD.map; let G = M.get(key); if (G) { M.delete(key); M.set(key, G); return G; }
  try {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H), q = d.data, hist = new Uint32Array(256); let n = 0;
    for (let i = 0; i < q.length; i += 4) if (q[i + 3] > 20) { hist[(q[i] * 77 + q[i + 1] * 150 + q[i + 2] * 29) >> 8]++; n++; }
    // (from its own darkest to its own brightest, so a dark monster turns as gold as a pale one)
    let lo = 0, hi = 255, s = 0; while (lo < 255 && (s += hist[lo]) < n * 0.04) lo++; s = 0; while (hi > lo + 1 && (s += hist[hi]) < n * 0.03) hi--;
    const R = RG_GOLD.ramp, lut = Array.from({ length: 256 }, (_, v) => { const k = Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(k)), f = k - i; return R[i].map((a, j) => Math.round(a + (R[i + 1][j] - a) * f)); });
    for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const L = lut[(q[i] * 77 + q[i + 1] * 150 + q[i + 2] * 29) >> 8]; q[i] = L[0]; q[i + 1] = L[1]; q[i + 2] = L[2]; }
    g.putImageData(d, 0, 0); G = Object.assign({}, B, { canvas: c }); M.set(key, G); while (M.size > RG_GOLD.max) M.delete(M.keys().next().value); return G;
  } catch (e) { return null; }
}
{ const np = drawNameplate; drawNameplate = (a, ...r) => (a && a.rgCourt ? undefined : np(a, ...r)); }   // (no names or bars over the Court: up to 20 at once hid the fight)
{
  const af = actorFilter;
  // each stands in its own place in the two rings round you (all of them trailing behind made one heap)
  const fs = followSpot; followSpot = (o, m, ...r) => (m && m.rgAt && o ? { x: o.x + m.rgAt.x, y: o.y + m.rgAt.y } : fs(o, m, ...r));
  actorFilter = a => (a && a.rgCourt ? (a.bank && a.bank.canvas ? (TOUCH.on ? 'none' : 'drop-shadow(0 0 1px #fff3c0)') : TOUCH.on ? RG_GOLD_T : RG_GOLD_F) : af(a));
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts = {}) => {
    // REGRESSED: foes hit twice as hard
    if (att && att.kind === 'monster' && !att.ally && !att.pet && def && (def.kind === 'player' || def.ally || def.pet) && opts && opts.base != null && rgFoesOn(world)) opts = Object.assign({}, opts, { base: opts.base * rgFoeK(window.GAME && GAME.profile) });
    if (def && def.rgCourt >= 3 && opts && opts.base != null) opts = Object.assign({}, opts, { base: opts.base * 0.7 });
    const r = base(world, att, def, opts);
    // HUNGER (Devour in the level slot): a foe your blows leave under 5% health dies at once
    if (r !== false && att && att.kind === 'player' && def && def.kind === 'monster' && !def.ally && !def.pet && !def.dead && !def.dying && def.hp > 0 && def.maxHp && def.hp < def.maxHp * REGR.exec && rgSlotLv(att, 'devour')) {
      def.hp = 0; def.dying = true; floatText(world, def.x, def.y - 34, 'FINISHED', '#e0c8ff', 8);
    }
    return r;
  };
}
// KING'S DIGNITY (Court in the level slot): +8% max HP and attack
{
  const base = profileStats;
  profileStats = pr => {
    const st = base(pr);
    try { const c = pr && typeof lvCard === 'function' ? lvCard(pr) : null; if (c && hsTheme(c) === 'court') { st.hp = Math.round(st.hp * 1.08); st.atk = Math.round(st.atk * 1.08 * 10) / 10; } } catch (e) {}
    return st;
  };
}
// the crown over the caster: a pixel crown in the King's gold and violet, rising, ringed with light
// (a pixel crown with the game's dark outline: o violet gems, p a gem's light, g gold, h its highlight, d its shade)
const RG_CROWN = [
  '...p.....p.....p...',
  '..ooo...ooo...ooo..',
  '..ggg...ggg...ggg..',
  '..hgg..ghggg..hgg..',
  '.ghggg.ghggg.ghggg.',
  '.ghggggghgggggghggg',
  '.hhhhhhhhhhhhhhhhhg',
  '.ggopggggopggggopgg',
  '.gggggggggggggggggg',
  '.dddddddddddddddddd',
];
const RG_CROWN_COL = { o: '#9a4ad8', p: '#e8c8ff', g: '#ffd76a', h: '#fff0b8', d: '#c08a30' };
// a spirit rising: a dotted column of gold light that grows up from the ground and thins away
function rgRiseDraw(F) {
  const t = F.t, k = Math.min(1, t / 260), out = t > 520 ? Math.max(0, 1 - (t - 520) / 380) : 1; if (out <= 0) return;
  const S = 2, half = 7, top = Math.round(70 * k);
  ctx.save(); ctx.globalAlpha = out;
  for (let y = 0; y < top; y += S) for (let x = -half; x < half; x += S) {
    const e = Math.abs(x + S / 2) / half, f = y / Math.max(1, top), v = (1 - e) * 13 * (1 - f * 0.7);
    const b = BY4[(y / S) & 3][((x + 64) / S) & 3]; if (b >= v) continue;
    ctx.fillStyle = b < v - 7 ? '#ffffff' : b < v - 3 ? '#fff0b8' : '#ffd76a'; ctx.fillRect(F.x + x, F.y - y, S, S); }
  ctx.restore();
}
// (2026-12-13: the user's own crown, the card backs' Z and cyan circuits on gold, assets/court_crown.png from
// tools/make_regression_frames.py; the small pixel crown RG_CROWN above was called ugly)
const RG_ZCROWN = 'assets/court_crown.png';
setTimeout(() => { try { img(RG_ZCROWN); } catch (e) { } }, 4400);
function rgCrownDraw(F) {
  const a = F.owner; if (!a) return; const t = F.t, k = Math.min(1, t / 400), out = t > 1700 ? Math.max(0, 1 - (t - 1700) / 500) : 1; if (out <= 0) return;
  const im = img(RG_ZCROWN); if (!im || !im.complete || !im.naturalWidth) return;
  // (game pixels 1:1, its foot where the old crown's foot was, over the hero's name and title tags)
  const W = im.naturalWidth, H = im.naturalHeight;
  const x0 = Math.round(a.x - W / 2), y0 = Math.round(a.y - 74 - H - (a.z || 0) - 12 * (1 - k));
  ctx.save(); ctx.globalAlpha = out * k;
  // its glow, dotted
  for (let y = -12; y < H + 10; y++) for (let x = -14; x < W + 14; x++) { const d = Math.hypot((x - W / 2) / (W / 2 + 12), (y - H / 2) / (H / 2 + 10)); if (d < 1 && BY4[(y + 64) & 3][(x + 64) & 3] < (1 - d) * 9) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(x0 + x, y0 + y, 1, 1); } }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x0, y0);
  ctx.restore();
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const r = base(w, dt, inputFor);
    try {
      for (const f of w.fx) if (f.rgDevour) rgDevourTick(w, f, dt);
      // REGRESSED: foes come with twice the health (each once, the first time it is seen)
      if (rgFoesOn(w)) for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.pet && !m.animalBody && !m.rgHp && !m.dead) { m.rgHp = 1; m.rgBase = m.maxHp; const fk = rgFoeK(window.GAME && GAME.profile); m.maxHp = Math.round(m.maxHp * fk); m.hp = Math.round(m.hp * fk); }
      // a court spirit rising: fading in over half a second
      for (const m of w.actors) if (m.rgCourt && m.rgIn != null && m.rgIn < 1) { m.rgIn = Math.min(1, m.rgIn + dt / 500); m.alpha = m.rgIn; }
      // (your hero is made anew when a menu closes: the Court follows the new one)
      if (w.player) for (const m of w.actors) if (m.rgCourt && m.owner !== w.player && m.team === w.player.team && !w.actors.includes(m.owner)) m.owner = w.player;
      // a court spirit that falls bursts in light (LV 7)
      for (const m of w.actors) if (m.rgCourt && (m.dead || m.remove) && !m.rgGone) {
        m.rgGone = 1;
        if (m.rgCourt >= 7 && m.owner) { strike(w, m.owner, m.x, m.y, 34, 0, { base: (m.atk || 10) * 3, el: 'holy', spell: true, pop: 80, push: 30 }); const f = vfxAt('xf_boom_gold', m.x, m.y - 10, 0.8, {}); if (f) w.fx.push(f); }
      }
    } catch (e) { console.warn('regression', e); }
    return r;
  };
}
// a swallowed foe always drops its card
{
  const base = onMonsterKill;
  onMonsterKill = (game, w, m, ...rest) => {
    const r = base(game, w, m, ...rest);
    try { if (m && m.rgEaten && !m.mimic && m.sp && w && w.drops) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) }); } catch (e) { console.warn('rgDrop', e); }
    return r;
  };
}

// ---------------------------------------------------------------- the art of the events
// the gate: object 260's ten frames (0-2 chained, 3-4 closed, 5-9 opening) in the gate of light's colours, by brightness
// (as invgate.js makes them dark stone); with the doorway the open door leaves (filled with light as it is drawn)
const RGA = { door: null, hole: null, angel: null, angelW: 0, angelH: 0 };
function rgDoorArt() {
  if (RGA.door) return RGA;
  try {
    const im = img(D.objects.img), B = D.objects.banks['260']; if (!im || !im.width || !B) return null;
    const ramp = REGR.ramp.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), door = [];
    for (let i = 0; i < 10; i++) {
      const f = D.objects.frames[B.f[i]], [c, g] = invgCanvas(INVG_DW, INVG_DH); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, INVG_DW, INVG_DH), q = d.data; let mn = 255, mx = 0;
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = 0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2]; mn = Math.min(mn, L); mx = Math.max(mx, L); }
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = (0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2] - mn) / (mx - mn + 1e-6); [q[k], q[k + 1], q[k + 2]] = ramp[Math.min(6, Math.floor(L * 7))]; }
      g.putImageData(d, 0, 0); door.push({ c, a: q });
    }
    const hole = []; for (let y = 6; y < INVG_DH; y++) for (let x = 6; x < INVG_DW - 6; x++) { const k = (y * INVG_DW + x) * 4 + 3; if (!door[9].a[k] && door[3].a[k]) hole.push([x, y]); }
    RGA.door = door; RGA.hole = hole;
    return RGA;
  } catch (e) { return null; }
}
// the gate standing with its foot's middle at (x, y): open (0..1 of its opening), lit (its doorway's light), alpha
function rgDrawDoor(x, y, open, lit, alpha, now) {
  const A = rgDoorArt(); if (!A) return;
  const X = Math.round(x - INVG_DW / 2), Y = Math.round(y - INVG_DH), fr = open <= 0 ? 3 : Math.min(9, 5 + Math.floor(open * 4.99));
  ctx.save(); ctx.globalAlpha = alpha;
  // its glow round it, dotted
  const g = 0.6 + 0.4 * Math.sin(now / 500);
  for (let yy = -8; yy < INVG_DH + 2; yy += 1) for (let xx = -10; xx < INVG_DW + 10; xx += 1) {
    const dx = Math.max(0, Math.abs(xx - INVG_DW / 2) - INVG_DW / 2 + 12), d = Math.hypot(dx, yy < 0 ? -yy : 0) / 10;
    if (d > 0 && d < 1 && BY4[(yy + 64) & 3][(xx + 64) & 3] < (1 - d) * 7 * g * lit) { ctx.fillStyle = '#fff6d0'; ctx.fillRect(X + xx, Y + yy, 1, 1); }
  }
  // the doorway's light, shimmering up through it
  if (open > 0 && lit > 0) {
    const sh = Math.floor(now / 90);
    for (const [hx, hy] of A.hole) {
      const dx = Math.abs(hx + 0.5 - INVG_DW / 2) / 14;
      const col = dx < 0.45 ? '#ffffff' : BY4[(hy + sh) & 3][hx & 3] < 12 ? '#fffbe8' : '#fff0b8';
      if (open < 1 && BY4[hy & 3][hx & 3] > open * 16) continue;
      ctx.fillStyle = col; ctx.fillRect(X + hx, Y + hy, 1, 1);
    }
  }
  ctx.drawImage(A.door[fr].c, X, Y);
  ctx.restore();
}
// a pool of light on the ground (dotted)
function rgPool(x, y, rx, ry, dens) {
  for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) {
    const d = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry);
    if (d < 1 && BY4[(y + yy + 256) & 3][(x + xx + 256) & 3] < Math.floor((1 - d) * dens)) { ctx.fillStyle = d < 0.3 ? '#fffbe8' : d < 0.65 ? '#fff0b8' : '#ffd76a'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1); }
  }
}
// an angel: the goddess's sprite in pale light with a gold rim (made once)
function rgAngelArt() {
  if (RGA.angel) return RGA;
  const B = typeof goddessBank === 'function' ? goddessBank(8) : null; if (!B) return null;
  const sq = (B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length))) || null; if (!sq) return null;
  const r = B.frames[sq[0][0]], W = r[2] + 2, H = r[3] + 2;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
  const [tc, tg] = mk(r[2], r[3]); tg.drawImage(B.canvas, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  const d = tg.getImageData(0, 0, r[2], r[3]), q = d.data;
  for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const L = (0.3 * q[i] + 0.59 * q[i + 1] + 0.11 * q[i + 2]) / 255; const c = L < 0.25 ? [150, 118, 70] : L < 0.5 ? [228, 206, 160] : L < 0.75 ? [250, 244, 228] : [255, 255, 255]; q[i] = c[0]; q[i + 1] = c[1]; q[i + 2] = c[2]; }
  tg.putImageData(d, 0, 0);
  const [rc, rg] = mk(r[2], r[3]); rg.drawImage(tc, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#c8902a'; rg.fillRect(0, 0, r[2], r[3]);
  const [ac, ag] = mk(W, H); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) ag.drawImage(rc, x, y); ag.drawImage(tc, 1, 1);
  Object.assign(RGA, { angel: ac, angelW: W, angelH: H });
  return RGA;
}
function rgWings(x, y, w) {
  if (typeof WING_IMG === 'undefined' || !WING_IMG.complete || !WING_IMG.naturalWidth) return;
  const S = WING_SPR.whitegold; ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(WING_IMG, ...S.L, x - w, y - w * 0.55, w, w * 1.03); ctx.drawImage(WING_IMG, ...S.R, x, y - w * 0.55, w, w * 1.03); ctx.restore();
}
// an angel standing with its feet at (x, y), scale s
function rgAngel(x, y, s, flap) {
  const A = rgAngelArt(); if (!A) return;
  rgWings(x, y - 12 * s, 13 * s * (1 + 0.05 * flap));
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.angel, Math.round(x - A.angelW * s / 2), Math.round(y - A.angelH * s), A.angelW * s, A.angelH * s); ctx.restore();
}
// the gate's company: the goddess over it and eight angels; k: how far down they have come (0..1)
const RG_ANGELS = [[-46, -2], [46, -2], [-92, -40], [92, -40], [-70, -110], [70, -110], [-120, -80], [120, -80]];
function rgHost(x, y, k, now) {
  RG_ANGELS.forEach(([ox, oy], i) => {
    const ki = Math.max(0, Math.min(1, k * 1.6 - i * 0.08)); if (ki <= 0) return;
    const e = 1 - (1 - ki) ** 3, bob = Math.sin(now / 600 + i) * 2;
    ctx.save(); ctx.globalAlpha = Math.min(1, ki * 2); rgAngel(x + ox, y + oy - (1 - e) * 170 + bob, 1, Math.sin(now / 200 + i)); ctx.restore();
  });
  const kg = Math.max(0, Math.min(1, k * 1.3 - 0.25)); if (kg <= 0) return;
  const e = 1 - (1 - kg) ** 3, gy = y - INVG_DH - 26 - (1 - e) * 200 + Math.sin(now / 700) * 2;
  const B = goddessBank(8), sq = B && B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length));
  ctx.save(); ctx.globalAlpha = Math.min(1, kg * 2);
  rgWings(x, gy - 34, 30);
  if (B && sq) { const fr = B.frames[sq[0][0]], s = 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(B.canvas, fr[0], fr[1], fr[2], fr[3], Math.round(x - fr[2] * s / 2), Math.round(gy - fr[3] * s), fr[2] * s, fr[3] * s); }
  ctx.restore();
}
// the hand (the user's drawing, assets/hand_sheet.png: 8 frames; ax, ay: the fingertip at the touch)
const RGH_SHEET = { src: 'assets/hand_sheet.png', w: 302, h: 275, cols: 4, ax: 153, ay: 207 };
// off (px, up is negative): the hand below the ring's front rim slides by it, while the ring and the arm inside it stay put; the
// arm comes straight down out of the ring in every picture, so the two halves always meet. RGH_RIM: the rim's lower edge, an
// ellipse fitted to the pictures (2026-12-19)
const RGH_RIM = { cx: 152, cy: 40, rx: 120, ry: 24 };
// sc: its size (the first 101 draws it at RGH_FIRST_SCALE: the user found it too big at full size, 2026-12-19); the fingertip
// stays on (x, y) at any size
const RGH_FIRST_SCALE = 0.6;
function rgHand(i, x, y, alpha, off = 0, sc = 1) {
  const im = img(RGH_SHEET.src); if (!im || !im.complete || !im.naturalWidth || alpha <= 0) return;
  const S = RGH_SHEET, sx = (i % S.cols) * S.w, sy = Math.floor(i / S.cols) * S.h;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha); ctx.imageSmoothingEnabled = false;
  let X = Math.round(x - S.ax), Y = Math.round(y - S.ay);
  if (sc !== 1) { ctx.translate(Math.round(x), Math.round(y)); ctx.scale(sc, sc); X = -S.ax; Y = -S.ay; }
  off = Math.round(off);
  if (!off) ctx.drawImage(im, sx, sy, S.w, S.h, X, Y, S.w, S.h);
  else {
    // the hand, seen only below the rim's curve; the ring and the arm above it, still
    const R = RGH_RIM, top = R.cy - R.ry;
    ctx.save(); ctx.beginPath(); ctx.moveTo(X, Y + R.cy); ctx.lineTo(X + R.cx - R.rx, Y + R.cy);
    ctx.ellipse(X + R.cx, Y + R.cy, R.rx, R.ry, 0, Math.PI, 0, true);
    ctx.lineTo(X + S.w, Y + R.cy); ctx.lineTo(X + S.w, Y + S.h); ctx.lineTo(X, Y + S.h); ctx.closePath(); ctx.clip();
    ctx.drawImage(im, sx, sy + top, S.w, S.h - top, X, Y + top + off, S.w, S.h - top); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + S.w, Y); ctx.lineTo(X + S.w, Y + R.cy); ctx.lineTo(X + R.cx + R.rx, Y + R.cy);
    ctx.ellipse(X + R.cx, Y + R.cy, R.rx, R.ry, 0, 0, Math.PI, false);
    ctx.lineTo(X, Y + R.cy); ctx.closePath(); ctx.clip();
    ctx.drawImage(im, sx, sy, S.w, S.h, X, Y, S.w, S.h); ctx.restore();
  }
  ctx.restore();
}
// the hand at time t of the first 101: layers [picture, alpha, slide]; one picture blends into the next over a short moment
const rgHEaseOut = k => 1 - Math.pow(1 - k, 3), rgHEaseIn = k => k * k * k;
function rgHandAt(t) {
  const [h0, h1] = RGT.hand, L = [], B = 110, D = 100;
  const blend = (a, b, at, al = 1, oa = 0, ob = 0) => { const k = Math.max(0, Math.min(1, (t - at) / B)); if (k < 1) L.push([a, al, oa]); if (k > 0) L.push([b, al * k, ob]); };
  if (t < h0) { L.push([0, Math.min(1, t / 600), 0]); return L; }
  if (t < RGT.touch) {
    // the reach: fast out of the ring, easing in to the touch; the poses turn as it comes
    const u = (t - h0) / (h1 - h0), off = -D * (1 - rgHEaseOut(u)), a = Math.min(1, (t - h0) / 180);
    L.push([0, 1 - a, 0]);
    const at1 = h0 + (h1 - h0) * 0.42, at2 = h0 + (h1 - h0) * 0.76;
    if (t < at2) blend(1, 2, at1, a, off, off); else blend(2, 3, at2, a, off, off);
    return L;
  }
  if (t < RGT.ripple) {
    // the touch: a little press, and back
    const k = (t - RGT.touch) / (RGT.ripple - RGT.touch), off = 2 * Math.sin(Math.PI * Math.min(1, k * 1.6));
    blend(3, 4, RGT.touch - B * 0.5, 1, off, off); return L;
  }
  if (t < RGT.gone[0]) { blend(4, 5, RGT.ripple, 1); return L; }
  if (t < RGT.gone[1]) {
    // back up into the ring, faster as it goes, fading; then the last of the ring
    const k = (t - RGT.gone[0]) / (RGT.gone[1] - RGT.gone[0]), al = 1 - k, off = -90 * rgHEaseIn(Math.min(1, k * 1.3));
    if (k < 0.08) blend(5, 6, RGT.gone[0], al, 0, off);
    else if (k < 0.55) L.push([6, al, off]);
    else blend(6, 7, RGT.gone[0] + (RGT.gone[1] - RGT.gone[0]) * 0.55, al, off, 0);
  }
  return L;
}
// the King: OmegaKingX's own sheet, twice size, in gold light
function rgKing(x, y, now, alpha) {
  const B = D.monsters.omega; if (!B) return;
  const seq = (B.anims.idle && (Array.isArray(B.anims.idle[0]) && Array.isArray(B.anims.idle[0][0]) ? B.anims.idle[2] || B.anims.idle.find(q => q && q.length) : B.anims.idle)) || null;
  const e = seq && seqFrame(seq, now, true); if (!e) return;
  ctx.save(); ctx.globalAlpha = alpha;
  for (let yy = -64; yy < 4; yy++) for (let xx = -26; xx < 27; xx++) { const d = Math.hypot(xx / 26, (yy + 30) / 34); if (d < 1 && BY4[(yy + 64) & 3][(xx + 64) & 3] < (1 - d) * 8) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1); } }
  ctx.filter = 'brightness(1.12)'; drawBankFrameF(B, e, x, y, { scale: 2 }); ctx.filter = 'none';
  ctx.restore();
}

// ---------------------------------------------------------------- the events (menus: the world holds still under them)
// phases of the first 101 (ms)
// (2026-12-19: the user found the hand slow and not fluid; the reach is now one eased slide of 0.9 s, touching at 1.9 s, and
// everything after it comes 0.6 s sooner)
const RGT = { ring: 0, hand: [1000, 1900], touch: 1900, ripple: 2300, white: [2400, 2900, 3400, 4400], gone: [3400, 4200], open: [3700, 4500], host: [4300, 6700], talk: 6700 };
const RG_TALK = {
  first: [
    'Hunter. You have climbed as high as any soul may climb.',
    'Beyond this gate the road begins again: your house, your first steps, level 1. All you carry comes with you, and so does your strength.',
    'The world will meet you twice as fierce, and every level will ask twice the effort. In return, something old and hungry will answer your call: Devour.',
  ],
  // (2026-12-27, the user: "after hitting level 101 goddess will come down saying if you want to keep regressing and pushing your stats or
  // expand your constilation map and level cap to 150 ... max level 250": rgLines puts these together)
  go: next => `Or stay on this road: I will raise your limit to level ${next}, and new stars will join your constellation. Which will it be?`,
  next: lv => `Level ${lv}, hunter. The stars have watched every step of it.`,
  over: (n, dev) => `Walk through the gate and begin again at level 1. You keep all you carry and all your strength, and the world will meet you ${n} times as fierce.`,
  top: 'There is no higher road than this one. Only the gate remains, whenever you want to begin again. Will you walk through?',
  again: 'The gate has waited for you, hunter. Walk through and begin again at level 1, with all your strength?',
  raised: 'Then climb on, hunter. The sky has made room for you.',
  no: 'Then it will wait beside your house, for as long as you need.',
  king: [
    'So. You came back down to the bottom, and climbed it all again. Few ever do.',
    'What your black hole swallowed is not gone. It kneels now, and it will rise when you call.',
    'Take my card, regressor: the Court of the Devoured.',
  ],
};
// a NEW TITLE (Living Legend, The Eternal: earned at 101) waits while the event is about to open, so it never shows over the
// hand (2026-12-19); the menu itself holds it after that
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.titleFx && REGR.dueAt && game.titleQ && game.titleQ.length) { const q = game.titleQ; game.titleQ = null; try { return tf(game, now); } finally { game.titleQ = q; } }
  return tf(game, now);
}; }
function rgOpen(game, kind, extra) {
  const p = game.world && game.world.player; if (!p) return;
  game.openMenu(Object.assign({ type: kind === 'king' ? 'rgking' : 'regress', t: 0, line: 0, shown: 0, cur: 0, phase: 'show', x: p.x, y: p.y }, extra || {}));
  try { p.vx = p.vy = 0; if (p.state !== 'air') { p.state = 'free'; setAnim(p, 'idle', true); } } catch (e) {}
}
// where the gate stands at home: on the fenced lawn beside your house in Hearthvale, up its steps (measured 2026-12-13: the ground
// right of the door is the Waystone and the shore cliff, the left is your farm; the lawn is open grass a gate's width all round)
const rgHomeGate = () => ({ x: HOME_DOOR.x + TOWN_OX + 176, y: HOME_DOOR.y + TOWN_OY - 96 });
// the dialogue box (as drawDialog draws one), the words typing in; with choices under the last line
function rgSay(name, line, shown, now, choices, cur) {
  zWindow(48, 250, 544, 96);
  zTab(62, 238, Math.max(90, textW(name, 10) + 30), 22);
  text(name, 77, 249.5, '#e8eef8', 10, 'left');
  let left = shown;
  wrap(line, 500, 10).forEach((ln, i) => { if (left <= 0) return; text(ln.slice(0, left), 70, 280 + i * 15, '#f0ece2', 10, 'left', false); left -= ln.length + 1; });
  if (choices) choices.forEach((c, i) => { const B = rgBtn(i, choices.length); zTab(B.x, B.y, B.w, B.h); text((i === cur ? '▶ ' : '') + c, B.x + B.w / 2, B.y + 11.5, i === cur ? '#ffe08a' : '#e8eef8', 10); });
  else if (shown >= line.length) text('▼', 572, 332 + Math.sin(now / 150) * 1.5, '#d8e0ee', 9);
}
const rgBtn = (i, n = 2) => ({ x: (VW - (n * 150 - 12)) / 2 + i * 150, y: 318, w: 138, h: 22 });
// during the two events the camera glides up so the hero stands low on the screen: the hand comes down from far above them,
// and the gate, the goddess and her angels stand over them
{
  const base = cameraFor;
  cameraFor = (world, target) => {
    const g = window.GAME, m = g && g.menu;
    if (m && (m.type === 'regress' || m.type === 'rgking') && g.world === world && target === world.player) {
      const vh = VH / (world.zoom || ZOOM);
      return base(world, { x: target.x, y: target.y - vh * (m.camS || 0) });
    }
    return base(world, target);
  };
}
// the world's camera transform, to draw in the world under the menu
function rgWorldView(w) {
  const Z = w.zoom || ZOOM, cam = cameraFor(w, w.player);
  resetView(); ctx.save(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
}
// typing and advancing the words; true once the last line is done
function rgTalkStep(m, lines, dt) {
  const line = lines[m.line] || '', k = navInput(), tap = mouse.click; if (tap) mouse.click = false;
  m.shown = Math.min(line.length, (m.shown || 0) + dt * 0.06);
  if (k.ok || tap) { if (m.shown < line.length) m.shown = line.length; else if (m.line < lines.length - 1) { m.line++; m.shown = 0; } else return true; }
  return false;
}

// ---- THE FIRST 101: the hand, the light, the gate, the goddess, the choice
// how far up the camera sits (rgCam): high while the hand comes down, lower while words are on screen (the box covers the foot of it)
// (2026-12-19: with the hand at 0.6 size the camera rose too far for it; while the hand shows it rises 0.12, and glides on up to
// 0.24 inside the white, unseen, for the gate and the goddess)
function rgCam(m, dt) { const want = m.phase === 'talk' || m.phase === 'choice' || m.phase === 'no' || m.phase === 'card' ? 0.08 : m.type === 'regress' && !m.house && m.t < RGT.white[1] ? 0.12 : 0.24; m.camS = (m.camS || 0) + (want - (m.camS || 0)) * Math.min(1, dt / 350); }
// what she says and what you may answer. The limit goes 101, 150, 200, 250 (defs.js LV_CAPS); at 250 only the gate is left
function rgLines(m, pr) {
  const next = lvCapNext(pr), last = next ? RG_TALK.go(next) : RG_TALK.top, n = rgFoeK(pr) + 1;
  if (m.quick) return [RG_TALK.next(pr.lv || 1), RG_TALK.over(n), last];
  return m.house ? [RG_TALK.again, last] : [...RG_TALK.first, last];
}
const rgOpts = pr => { const next = lvCapNext(pr); return next ? [['walk', 'Regression'], ['raise', `On to level ${next}`], ['no', 'Not yet']] : [['walk', 'Regression'], ['no', 'Not yet']]; };
function rgRaise(game) {
  const pr = game.profile, R = rgOf(pr), next = lvCapNext(pr); if (!next) { game.closeMenu(); return; }
  R.cap = next; R.seen = true; R.offer = false; R.asked = null; game.closeMenu();
  const w = game.world, p = w && w.player;
  if (p) { w.flash = { t: 0, dur: 900, col: '#fffdf2' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 160, col: k ? '#fff6c8' : '#ffd76a' }); floatText(w, p.x, p.y - 56, `LEVEL LIMIT ${next}`, '#ffe9a8', 12); }
  game.toast(`Your level limit is ${next} now, and 42 new stars wait in your constellation (bag, STARS)`, '#ffe9a8');
  if (typeof logAdd === 'function') logAdd(game, `The goddess raised your level limit to ${next}`, '#ffe08a');
  if (game.net) game.net.profDirty = true; game.save();
}
function rgUpdate(game, m, dt) {
  m.t += dt; rgCam(m, dt);
  const p = game.world && game.world.player; if (!p) { game.closeMenu(); return; }
  const at = (k, ms, f) => { if (m.t >= ms && !m['s_' + k]) { m['s_' + k] = 1; f(); } };
  if (!m.house) {
    at('ring', 100, () => rgSound('ring'));
    at('touch', RGT.touch, () => rgSound('touch'));
    at('gate', RGT.open[0], () => rgSound('gate'));
  } else at('gate', 0, () => rgSound('gate'));
  const lines = m.lines || (m.lines = rgLines(m, game.profile)), O = m.opts || (m.opts = rgOpts(game.profile));
  if (m.phase === 'show' && m.t >= (m.house ? 900 : RGT.talk)) { m.phase = 'talk'; m.line = 0; m.shown = 0; }
  else if (m.phase === 'show' && !m.house && m.t > 600 && (hit(...KEYS_BACK))) m.t = Math.max(m.t, RGT.white[1]);   // (Esc: on to the gate)
  if (m.phase === 'talk') { if (rgTalkStep(m, lines, dt)) { m.phase = 'choice'; m.cur = O.length - 1; } return; }   // (on 'Not yet': a tap too many never chooses for you)
  if (m.phase === 'choice') {
    const k = navInput(); if (k.l || k.u) m.cur = (m.cur + O.length - 1) % O.length; else if (k.r || k.d) m.cur = (m.cur + 1) % O.length;
    let pick = k.ok ? m.cur : -1;
    if (hit('KeyN') || k.back) pick = O.length - 1;
    for (let i = 0; i < O.length; i++) { const B = rgBtn(i, O.length); if (clicked(B.x, B.y, B.w, B.h)) { pick = i; mouse.click = false; } }
    const what = pick >= 0 && O[pick][0];
    if (what === 'walk') { m.phase = 'walk'; m.t0 = m.t; rgSound('walk'); }
    else if (what === 'raise') { m.phase = 'raise'; rgSound('ring'); }
    else if (what === 'no') { m.phase = 'no'; m.shown = 0; }
    return;
  }
  if (m.phase === 'raise') { m.no = m.no || { line: 0, shown: 0 }; if (rgTalkStep(m.no, [RG_TALK.raised], dt)) rgRaise(game); return; }
  if (m.phase === 'no') { m.no = m.no || { line: 0, shown: 0 }; if (rgTalkStep(m.no, [RG_TALK.no], dt)) rgDecline(game); return; }
  if (m.phase === 'walk') {
    // the hero walks up into the light; then all is white, and they wake at home
    const k = m.t - m.t0;
    p.dir = 0; if (p.anim !== 'walk') setAnim(p, 'walk', true); p.t = (p.t || 0) + dt;
    const gy = m.gy != null ? m.gy : p.y; p.y = Math.max(gy - 22, p.y - dt * 0.03);
    if (k > 1600) rgRegress(game);
  }
}
function rgDraw(game, m, now) {
  const w = game.world, p = w && w.player; if (!p) return;
  const t = m.t, foreY = m.y - Math.round((p.h || 28) * 0.85);
  // the gate stands where it touched, its foot a little behind the hero (the comment on the camera: rgCam)
  if (m.gx == null) { m.gx = Math.round(m.x); m.gy = Math.round(m.y - 14); }
  // the light from above warms the scene
  { const warm = m.house ? Math.min(1, t / 900) * 0.6 : Math.min(1, t / 900) * (t > RGT.white[3] ? 0.6 : 1);
    resetView(); ctx.save(); ctx.globalAlpha = 0.22 * warm; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = '#ffe6a0'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  rgWorldView(w);
  try {
    // the gate (once the light has cleared, or at once when you come back to it)
    const gk = m.quick ? Math.min(1, t / 700) : m.house ? 1 : Math.max(0, Math.min(1, (t - RGT.white[1]) / 600));
    if (gk > 0) {
      const open = m.house ? 1 : Math.max(0, Math.min(1, (t - RGT.open[0]) / (RGT.open[1] - RGT.open[0])));
      rgPool(m.gx, m.gy - 2, 56, 12, 9);
      rgDrawDoor(m.gx, m.gy, open, 1, gk, now);
      // the hero before it, drawn again on top
      drawActor(p, now);
      const hk = m.house ? Math.min(1, t / 900) : Math.max(0, Math.min(1, (t - RGT.host[0]) / (RGT.host[1] - RGT.host[0])));
      if (hk > 0) rgHost(m.gx, m.gy, hk, now);
    }
    if (!m.house) {
      // the hand: the ring, down to the forehead, the touch, the ripples, then back up into the ring and gone
      for (const [fr, al, off] of rgHandAt(t)) rgHand(fr, m.x, foreY, al, off, RGH_FIRST_SCALE);
    }
  } finally { ctx.restore(); resetView(); }
  // the great light
  if (!m.house) {
    const [w0, w1, w2, w3] = RGT.white, k = t < w0 ? 0 : t < w1 ? (t - w0) / (w1 - w0) : t < w2 ? 1 : t < w3 ? 1 - (t - w2) / (w3 - w2) : 0;
    if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  }
  if (m.phase === 'walk') { const k = Math.min(1, (t - m.t0) / 1500); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  // the goddess's words
  const lines = m.lines || rgLines(m, game.profile), O = m.opts || rgOpts(game.profile);
  if (m.phase === 'talk') rgSay('The Goddess', lines[m.line], Math.floor(m.shown), now);
  else if (m.phase === 'choice') rgSay('The Goddess', lines[lines.length - 1], 9999, now, O.map(o => o[1]), m.cur);
  else if (m.phase === 'raise') rgSay('The Goddess', RG_TALK.raised, Math.floor((m.no && m.no.shown) || 0), now);
  else if (m.phase === 'no') rgSay('The Goddess', RG_TALK.no, Math.floor((m.no && m.no.shown) || 0), now);
  else if (m.phase === 'show' && t > 700) text('Esc: skip', VW - 10, VH - 10, 'rgba(255,248,224,0.75)', 7, 'right');
}
// THE OFFER, AGAIN (2026-12-24, the user: "you decline the offer ever 2 days she will send a screen message saying the offer to regress
// is still on the table yes or no option if yes telephones player next to the door"): every two real days after a "Not yet", in a quiet
// moment out in the open. Yes sets you down beside the gate of light by your house; no, and she asks again in two days.
const REGR_ASK = { every: 2 * 864e5, calm: 4000 };
function rgAskTick(g, w, p, R) {
  if (R.askAt == null) R.askAt = Date.now();   // (declined before this came: she asks in the next quiet moment)
  if (Date.now() < R.askAt || g.levelFx || typeof zAsk !== 'function' || (typeof ZASK !== 'undefined' && ZASK.cur) || g.net) { REGR_ASK.t = 0; return; }
  const busy = p.duelLive || g.invChamp || g.omg || g.invOmen || p.driving || p.state !== 'free' || p.hp < p.maxHp * 0.6 || w.event || w.actors.some(a => (a.chasing || a.boss) && !a.dead && Math.hypot(a.x - p.x, a.y - p.y) < 320);
  if (busy) { REGR_ASK.t = 0; return; }
  const now = performance.now(); if (!REGR_ASK.t) { REGR_ASK.t = now; return; } if (now - REGR_ASK.t < REGR_ASK.calm) return;
  REGR_ASK.t = 0; R.askAt = Date.now() + REGR_ASK.every; g.save();
  zAsk({ title: 'THE GODDESS', name: lvCapNext(g.profile) ? '"My offer still stands: begin again, or climb higher."' : '"The offer to regress is still on the table."', nameCol: '#ffe9a8', lines: ['Yes takes you to the gate of light beside your house.', 'You still choose there. No: she asks again in 2 days.'],
    yes: 'YES', no: 'NOT YET', col: '#ffe9a8', onYes: () => rgToGate(g) });
}
function rgToGate(g) {
  const w = g.world, p = w && w.player; if (!w || !w.overworld || w.interior || !p) return;
  const G = rgHomeGate(), at = findOpen(w, G.x - 44, G.y + 10), R = rgOf(g.profile);
  w.rings.push({ x: p.x, y: p.y, r: 26, t: 0, col: '#ffe9a8' });
  for (const a of w.actors) if (a === p || (a.ally && a.owner === p) || a.heroPartner) { a.x = at.x + (a === p ? 0 : rand(-14, 14)); a.y = at.y + (a === p ? 0 : rand(4, 10)); a.vx = a.vy = 0; if (a.steps) a.steps = null; }
  p.dir = 1; p.lastGoodPos = { x: at.x, y: at.y }; R.away = true;
  w.flash = { t: 0, dur: 500, col: '#fff8e0' }; w.rings.push({ x: at.x, y: at.y, r: 30, t: 0, col: '#ffe9a8' });
  g.toast('The gate of light is right beside you: walk into it when you are ready', '#ffe9a8');
}
function rgDecline(game) {
  const pr = game.profile, R = rgOf(pr); R.seen = true; R.offer = true; R.asked = lvCap(pr); R.away = false; R.askAt = Date.now() + REGR_ASK.every;
  game.closeMenu();
  game.toast('The gate of light waits beside your house in Hearthvale: walk into it when you are ready', '#ffe9a8');
  game.save();
}
function rgRegress(game) {
  const pr = game.profile, R = rgOf(pr);
  R.keep = (R.keep || (R.n ? REGR.keep : 0)) + Math.max(0, (pr.lv || 1) - 1); R.n = (R.n || 0) + 1; R.asked = null; R.at = Date.now(); R.seen = true; R.offer = false;
  pr.lv = 1; pr.exp = 0;
  const newD = !hsOwned(pr, 'devour');
  if (newD) { pr.cards.push(makeHollowCard('devour')); const E = typeof lvEarned === 'function' ? lvEarned(pr) : null; if (E) E.devour = { at: Date.now(), by: 'regression', claimed: Date.now() }; }
  game.closeMenu();
  game.goTown('home');
  game.refreshPlayer();
  const w = game.world, p = w && w.player;
  if (p) { p.hp = p.maxHp; p.mp = p.maxMp; w.flash = { t: 0, dur: 1600, col: '#fffdf2' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 160, col: k ? '#fff6c8' : '#ffd76a' }); floatText(w, p.x, p.y - 56, 'REGRESSION', '#ffe9a8', 12); }
  game.toast(newD ? 'Level 1 again, with all you had. DEVOUR is yours: put it in your level slot (LEVEL tab, key 4)' : `Level 1 again, with all your strength. Foes are ${rgFoeK(pr)} times as fierce now`, '#ffe9a8');
  if (typeof logAdd === 'function') logAdd(game, newD ? 'Regression: back to level 1, and the Devour card' : `Regression ${R.n}: back to level 1, foes x${rgFoeK(pr)}`, '#ffe08a');
  game.save();
}

// ---- THE SECOND 101: the King comes down
const RGK = { ring: 0, down: [700, 2600], talk: 2900 };
function rgKingUpdate(game, m, dt) {
  m.t += dt; rgCam(m, dt);
  const at = (k, ms, f) => { if (m.t >= ms && !m['s_' + k]) { m['s_' + k] = 1; f(); } };
  at('ring', 50, () => rgSound('ring')); at('king', RGK.down[1] - 300, () => rgSound('king'));
  if (m.phase === 'show' && m.t >= RGK.talk) { m.phase = 'talk'; m.line = 0; m.shown = 0; }
  if (m.phase === 'talk' && rgTalkStep(m, RG_TALK.king, dt)) { m.phase = 'card'; m.t1 = m.t; rgSound('gate'); }
  if (m.phase === 'card' && m.t - m.t1 > 2200) rgKingGive(game);
}
function rgKingDraw(game, m, now) {
  const w = game.world, p = w && w.player; if (!p) return;
  const t = m.t, kx = Math.round(m.x + 46), ky = Math.round(m.y - 4);
  rgWorldView(w);
  try {
    // the ring of light opens high above (the hand's ring, empty), and the King comes down through it
    const rk = Math.min(1, t / 600) * (m.phase === 'card' ? Math.max(0, 1 - (t - m.t1) / 1500) : 1);
    // (the sheet's ring sits 167 px over its anchor, 100 at the first 101's size: this hangs it about 60 px over the King's head,
    // the same size as the hand's ring, 2026-12-19)
    if (rk > 0) rgHand(0, kx, ky + 50 - Math.round(167 * (1 - RGH_FIRST_SCALE)), rk * 0.9, 0, RGH_FIRST_SCALE);
    const k = Math.max(0, Math.min(1, (t - RGK.down[0]) / (RGK.down[1] - RGK.down[0]))), e = 1 - (1 - k) ** 3;
    if (k > 0) { rgPool(kx, ky, 26, 7, 8 * e); rgKing(kx, ky - (1 - e) * 110, now, Math.min(1, k * 2)); }
    drawActor(p, now);
  } finally { ctx.restore(); resetView(); }
  if (m.phase === 'talk') rgSay('OmegaKingX, the King', RG_TALK.king[m.line], Math.floor(m.shown), now);
  // his card, held out over his head (the real card, as the collection draws it), then flying down to you
  if (m.phase === 'card') {
    if (!m.card) m.card = makeHollowCard('court');
    const k = Math.min(1, (t - m.t1) / 700), fly = Math.max(0, Math.min(1, (t - m.t1 - 1500) / 700));
    const h = 104 * (1 - fly * 0.85), wd = h * 0.66, x = VW / 2 - wd / 2, y = 34 + (1 - k) * 14 + fly * 150;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5) * (1 - fly * 0.9);
    // its glow, dotted
    for (let yy = -14; yy < h + 14; yy += 2) for (let xx = -14; xx < wd + 14; xx += 2) { const d = Math.hypot((xx - wd / 2) / (wd / 2 + 14), (yy - h / 2) / (h / 2 + 14)); if (d < 1 && d > 0.55 && BY4[(yy >> 1) & 3][(xx >> 1) & 3] < (1 - d) * 30) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 2, 2); } }
    try { drawHollowMini(m.card, x, y, wd, h, now); } catch (e) {}
    ctx.restore();
    if (fly < 0.3) text(rgName('court', 'card').toUpperCase(), VW / 2, 22, '#ffe08a', 11);
  }
}
function rgKingGive(game) {
  const pr = game.profile, R = rgOf(pr); R.king = Date.now();
  if (!hsOwned(pr, 'court')) { pr.cards.push(makeHollowCard('court')); const E = typeof lvEarned === 'function' ? lvEarned(pr) : null; if (E) E.court = { at: Date.now(), by: 'regression', claimed: Date.now() }; }
  game.closeMenu();
  const w = game.world, p = w && w.player;
  if (p) { w.flash = { t: 0, dur: 900, col: '#fff6c8' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 140, col: k ? '#fff6c8' : '#ffd76a' }); }
  game.toast(`${rgName('court', 'card')} is yours: a level card for your level slot (LEVEL tab, key 4)`, '#ffe08a');
  if (typeof logAdd === 'function') logAdd(game, `The King gave you his card: ${rgName('court', 'card')}`, '#ffe08a');
  game.save();
}
MAIN_MENU_UPDATE.regress = (g, m, dt) => rgUpdate(g, m, dt);
MAIN_MENU_DRAW.regress = (g, m, now) => rgDraw(g, m, now);
MAIN_MENU_UPDATE.rgking = (g, m, dt) => rgKingUpdate(g, m, dt);
MAIN_MENU_DRAW.rgking = (g, m, now) => rgKingDraw(g, m, now);

// ---- when they happen: in the world, out of doors, nothing else open, playing on your own or hosting
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const r = base(w, dt, inputFor);
    try {
      const g = window.GAME, pr = g && g.profile;
      if (!g || !pr || g.scene !== 'world' || g.menu || w !== g.world || (g.net && g.net.role === 'guest') || w.interior) return r;
      const p = w.player; if (!p || p.dead || p.state === 'air' || w.rift || w.cave) return r;
      const R = rgOf(pr), now = performance.now();
      const king = (pr.lv || 1) >= MAX_LV && R.n && !R.king, ask = (pr.lv || 1) >= lvCap(pr) && R.asked !== lvCap(pr);
      if (king || ask) {
        // (a moment after the level-up's own light)
        if (!REGR.dueAt || REGR.dueAt > now + 4000) REGR.dueAt = now + 1800;
        // (2026-12-19: the LEVEL UP banner, 3 s, was still on screen as the hand came down: the user said fix it. While it shows,
        // the hand waits, and comes 0.7 s after it has gone)
        if (g.levelFx) REGR.dueAt = Math.max(REGR.dueAt, now + 700);
        if (now >= REGR.dueAt && !w.actors.some(a => a.invader && !a.dead)) { REGR.dueAt = 0; if (king) rgOpen(g, 'king'); else rgOpen(g, 'first', R.seen ? { house: true, quick: true } : null); }
        return r;
      }
      // the gate beside your house
      if (R.offer && w.overworld) {
        rgAskTick(g, w, p, R);
        const G = rgHomeGate(), d = Math.hypot(p.x - G.x, (p.y - G.y) * 1.6);
        if (d > 34) R.away = true;
        else if (d < 12 && R.away) { R.away = false; rgOpen(g, 'first', { house: true, gx: G.x, gy: G.y, phase: 'show' }); }
      }
    } catch (e) { console.warn('regression event', e); }
    return r;
  };
}
// the gate standing at home, depth-sorted with everyone
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    try {
      const g = window.GAME, pr = g && g.profile;
      if (pr && pr.regress && pr.regress.offer && w.overworld && !w.interior && !(g.menu && g.menu.type === 'regress')) {
        const G = rgHomeGate(), draw = () => { rgPool(G.x, G.y - 2, 40, 9, 7); rgDrawDoor(G.x, G.y, 1, 1, 1, now); };
        if (items) items.push({ y: G.y - 4, draw }); else draw();
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- the Soul Altar, the letters, the safety re-send
if (typeof SALT === 'object') { SALT.order.push('devour', 'court'); SALT.short.devour = 'Devour'; SALT.short.court = 'Court'; }
if (typeof LVMAIL === 'object') { LVMAIL.from.devour = 'The goddess'; LVMAIL.from.court = 'OmegaKingX, the King'; }
if (typeof LV_RULES === 'object') { LV_RULES.devour = pr => rgOn(pr); LV_RULES.court = pr => !!(pr.regress && pr.regress.king); }
if (typeof soulAltarPaths === 'function') {
  const base = soulAltarPaths;
  soulAltarPaths = pr => {
    const out = base(pr), R = pr.regress || {}, top = lvPeak(pr) >= MAX_LV, oD = hsOwned(pr, 'devour'), oC = hsOwned(pr, 'court');
    out.devour = { open: true, how: `Reach level ${MAX_LV} and walk through the gate of light: Regression, back to level 1 with all you have`,
      steps: [[top, `Reach level ${MAX_LV}`], [!!R.n || oD, 'Walk through the gate'], [oD, 'Devour is yours']],
      line: oD ? 'yours' : top ? 'the gate waits' : `Lv ${Math.min(pr.lv || 1, MAX_LV)} / ${MAX_LV}`, f: oD ? 1 : top ? 0.9 : 0.8 * Math.min(1, (pr.lv || 1) / MAX_LV) };
    const lv2 = R.n ? Math.min(pr.lv || 1, MAX_LV) : 0;
    out.court = { open: !!R.n || oC, how: `After Regression, reach level ${MAX_LV} a second time: the King comes down with his card`,
      steps: [[!!R.n, 'Regress'], [!!R.n && (pr.lv || 1) >= MAX_LV, `Reach level ${MAX_LV} again`], [oC, 'The King gives you his card']],
      line: oC ? 'yours' : R.n ? `Lv ${lv2} / ${MAX_LV}` : 'secret', f: oC ? 1 : R.n ? 0.8 * lv2 / MAX_LV : 0 };
    return out;
  };
}
