'use strict';
// TWO INVASION LEVEL CARDS (2026-12-02, the user's design; plan, mock-ups and every answer in DESIGN.md "Invasion level cards").
// Level cards like the Star and the Moon (hollowsoul.js, starmoon.js): no rank, they level for ever from kills, one each,
// and they only work while they sit in the level slot (lvslot.js, key 4). Both come by letter from the God of War:
//   THE GATE CARD (armoury)  survive 10 invasions (the Pact of the Gods, invasion.js). Its spell opens golden gates in the
//                            air behind you and looses a volley of weapons, drawn from the game's own weapon icons, at foes.
//                            Frame: Gemini's weapon throne with the king's sword in its arch (the user's picks).
//   THE COMBO CARD (chain)   win 10 invasions as the invader. Always on while equipped: longer strings, higher launchers,
//                            juggles that last, blows that slam airborne foes into the ground, spells cast mid-combo that hit
//                            harder; key 4 casts its finisher, which lifts the foes round you and slams them down.
//                            Frame: Gemini's fight scene (a launch, an air juggle, a slam).
// The user will choose the names later: every name lives in IVC.names, nowhere else.
const IVC = {
  names: { armoury: { card: "War God's Armoury", short: 'Armoury', spell: 'Hundred Gates' },
    chain: { card: 'The Unbroken Chain', short: 'Chain', spell: 'Last Link' } },
  need: 10,
  armoury: { sp: 'ivgate', art: '017', col: '#ffd76a', el: 'holy', key: 'invArmoury' },
  chain: { sp: 'ivchain', art: '021', col: '#ff6a5a', el: 'earth', key: 'invChain' },
  // the weapon icons the gates throw (Zenonia 2 item sheet, rows 0-1: swords, sabres, daggers)
  weapons: [2, 5, 9, 11, 12, 15, 20, 24, 27, 30, 33, 36, 39, 40, 43, 47, 50],
  // the combo card: how many blows before the launcher (it swaps the 3rd-blow launcher for more blows until then)
  string: 6, slamAfter: 6,
};
const ivName = (th, k) => IVC.names[th][k];

// ---------------------------------------------------------------- the two species (their cards' spells)
SPECIES[IVC.armoury.sp] = { name: ivName('armoury', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Treasury Eye',
  spell: { n: ivName('armoury', 'spell'), a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'ivgates', mp: 30, cd: 9000, always: true,
    d: 'Golden gates open in the air behind you and loose a volley of weapons at your foes',
    short: `${ivName('armoury', 'spell')}: golden gates loose a volley of weapons.` } };
SPECIES[IVC.chain.sp] = { name: ivName('chain', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Open Guard',
  spell: { n: ivName('chain', 'spell'), a: 'nova', el: 'earth', fx: FX.HOLY, icon: 31, sx: 'ivlastlink', mp: 26, cd: 8000, always: true,
    d: 'The foes round you are lifted into the air and slammed into the ground; a longer combo hits harder',
    short: `${ivName('chain', 'spell')}: lift the foes round you and slam them down.` } };
// their pictures where a card shows a creature (the Cursed Blade and the Dark Knight; the banks may load a moment after this)
setTimeout(function ivWait() {
  let ok = true;
  for (const k of ['armoury', 'chain']) { const S = IVC[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } }
  if (!ok) setTimeout(ivWait, 400);
}, 0);
for (const th of ['armoury', 'chain']) { HS_NAMES[th] = ivName(th, 'card'); HS_SHORT[th] = ivName(th, 'short'); HS_SPECIES[th] = IVC[th].sp; }
HS_PALS.armoury = HS_HOLY;
HS_INK.armoury = { top: '#fff6d0', mid: '#f0b838', line: '#3a0408' };
HS_INK.chain = { top: '#ffffff', mid: '#d8dce8', line: '#3a060c' };
HS_PANEL.armoury = { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' };
HS_PANEL.chain = { edge: ['#0a0204', '#eceef4', '#9aa0b0', '#8a2234', '#1a0408'], fill: '#110c1c' };
HS_FOOT.armoury = L => `${IVG.count} gates${L >= 5 ? ', two volleys' : ''}`;
HS_FOOT.chain = L => 'full combos while equipped';

// ---------------------------------------------------------------- the frames (Gemini's pictures, cut by the build of 2026-12-02)
// Boxes in the pictures' own pixels. The throne's arch and the fight scene are part of the pictures, so no creature is drawn
// in their windows (hsPortrait, below). grid sets the text size (108 art pixels across the big card, 117 the small one).
// (2026-12-05: the ladder boxes' right edge was 390-392, past the stat plate's drawn edge at about 370 in both pictures, so the
// panel's words ran under the plate; now 362)
HS_FRAMES.armoury = {
  big: { src: 'assets/card_frame_armoury_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [127, 29, 460, 81], orb: [525.5, 53, 30],
    plaque: [403, 125, 563, 179], port: [290.5, 360.5, 40], spell: [16, 506, 568, 541], track: [19, 557, 564, 567], blurb: [30, 580, 392, 670],
    ladder: [30, 672, 362, 862], cols: 1, pow: [402, 707, 467, 774], mp: [495, 708, 561, 773], cd: [402, 802, 562, 861], ink: '#fff4d8', soft: '#f0d8a8' },
  mini: { src: 'assets/mini_frame_armoury_pixel.png', W: 588, H: 887, grid: 588 / 117, pixel: true, orb: [64, 59.5, 34], tag: [492, 23, 561, 92],
    lvbox: [492, 23, 561, 92], port: [293, 365.5, 40, 40], name: [138, 18, 454, 92], bar: [16, 506, 571, 540],
    cells: [[26, 575, 278, 701], [308, 576, 561, 701], [26, 731, 278, 859], [308, 731, 561, 859]], badge: [420, 460] } };
HS_FRAMES.chain = {
  big: { src: 'assets/card_frame_chain_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [123, 24, 465, 87], orb: [526, 56, 32],
    plaque: [399, 120, 569, 184], port: [300, 300, 40], spell: [10, 500, 578, 550], track: [45, 575, 540, 589], blurb: [45, 595, 390, 690],
    ladder: [45, 692, 362, 858], cols: 1, pow: [398, 706, 470, 776], mp: [492, 706, 564, 776], cd: [398, 798, 564, 864], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_chain_pixel.png', W: 591, H: 888, grid: 591 / 117, pixel: true, orb: [65.5, 58, 34], tag: [489, 21, 564, 94],
    lvbox: [489, 21, 564, 94], port: [300, 300, 40, 40], name: [133, 13, 462, 96], bar: [13, 503, 578, 548],
    cells: [[23, 572, 285, 707], [306, 572, 567, 707], [21, 727, 285, 863], [306, 727, 571, 864]], badge: [430, 460] } };
// THE CHAIN CARD'S WINDOW (2026-12-05, the user: "a tekken combo or something similar in the rectangle frame"). The pictures
// have a steel window frame (tools/make_chain_frame.py) with a clear window; the game draws the fight in it with its own sprites:
// the Martial Artist punching an orc, a hit counter and the move's inputs. Every position comes from measured sprite boxes
// (the chain-card notes, PLACEMENT_RULES.md): both on one floor line, facing each other, one spark on the contact, nothing under
// the band. win = the window in art px; the big card's band steps round the LV plaque (the frame picture covers that corner).
HS_FRAMES.chain.big.win = [13, 27, 95, 85];
HS_FRAMES.chain.mini.win = [14, 31, 103, 90];
const IVC_SCENE = { G: 52, hx: 28, hits: 8,
  font: { 8: ['111', '101', '111', '101', '111'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], S: ['111', '100', '111', '001', '111'] } };
function ivChainScene(X, Y, a, W, H) {
  // X, Y: the window's top-left on screen; a: screen px per art px; W x H: the window in art px. The fight is laid out for
  // 82 x 58 and centred in a wider window (the small card's).
  const S = IVC_SCENE, ox = Math.floor((W - 82) / 2), G = S.G, hx = S.hx + ox, fx = hx + 10, hy = G - 2, fy = G - 33;
  const P = (x, y, w, h, col) => { const x0 = Math.round(X + x * a), y0 = Math.round(Y + y * a);
    ctx.fillStyle = col; ctx.fillRect(x0, y0, Math.max(1, Math.round(X + (x + w) * a) - x0), Math.max(1, Math.round(Y + (y + h) * a) - y0)); };
  const band = ['#2a0a10', '#4a1016', '#6c171b'];
  // the dojo wall: three crimson bands with checker rows between them
  for (let y = 0; y < 38; y++) {
    const b = y < 12 ? 0 : y < 14 ? -1 : y < 26 ? 1 : y < 28 ? -2 : 2;
    if (b >= 0) P(0, y, W, 1, band[b]);
    else { const lo = b === -1 ? 0 : 1; for (let x = 0; x < W; x++) P(x, y, 1, 1, band[(x + y) % 2 ? lo : lo + 1]); }
  }
  // the stone floor from the seam at y 38; the fighters' feet stand on G
  P(0, 38, W, 1, '#9a9ca0'); P(0, 39, W, 1, '#5d5b67'); P(0, 40, W, H - 40, '#3e3c48');
  for (let r = 0; 44 + r * 4 < H; r++) { const y = 44 + r * 4; P(0, y, W, 1, '#1e1f26'); for (let x = (r % 2 ? 3 : 9); x < W; x += 12) P(x, y - 3, 1, 3, '#1e1f26'); }
  P(hx - 6, G + 1, 11, 1, '#1e1f26'); P(fx + 12, G + 1, 18, 1, '#1e1f26');
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  // the orc faces left as drawn; the Martial Artist's dir 1 faces right
  monsterPreview('201', X + fx * a, Y + fy * a, 32 * a, 34 * a, 0, 300, 'hurt', 0.5 * a);
  drawPlayerPreview('5', null, null, 'atk2', 1, X + hx * a, Y + hy * a, a, 90, true);
  ctx.imageSmoothingEnabled = sm;
  // the spark, halfway between the fist and the orc's chest
  { const x = hx + 11, y = hy - 14; P(x - 1, y - 1, 3, 3, '#ffffff');
    for (let k = 2; k <= 4; k++) { const col = k < 4 ? '#ffd24a' : '#f77622'; P(x - k, y, 1, 1, col); P(x + k, y, 1, 1, col); P(x, y - k, 1, 1, col); P(x, y + k, 1, 1, col); }
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) P(x + dx, y + dy, 1, 1, '#ffd24a'); }
  // the hit counter and the inputs, top-left on the wall, each glyph with a dark edge
  const glyph = (ch, x, y, s, col) => { const g = S.font[ch], w = g[0].length;
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) P(x + c * s + dx, y + r * s + dy, s, s, '#1e1f26');
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') P(x + c * s, y + r * s, s, s, col);
    return w * s + s; };
  { let x = ox + 3; for (const ch of String(S.hits)) x += glyph(ch, x, 3, 2, '#ffd24a'); x += 1; for (const ch of 'HITS') x += glyph(ch, x, 7, 1, '#ffffff'); }
  { const iy = 16, X0 = ox + 1, Wc = '#ffffff';
    const cap = (x, draw) => { P(x, iy, 7, 7, '#1e1f26'); P(x + 1, iy + 1, 5, 5, '#3e3c48'); P(x + 1, iy + 1, 5, 1, '#5d5b67'); draw(x + 1, iy + 1); };
    cap(X0, (x, y) => { P(x + 2, y, 1, 4, Wc); P(x + 1, y + 2, 3, 1, Wc); P(x + 2, y + 4, 1, 1, Wc); });
    cap(X0 + 8, (x, y) => { P(x + 1, y + 1, 1, 1, Wc); P(x + 2, y + 2, 1, 1, Wc); P(x + 3, y + 3, 1, 1, Wc); P(x + 1, y + 3, 3, 1, Wc); P(x + 3, y + 1, 1, 3, Wc); });
    cap(X0 + 16, (x, y) => { P(x, y + 2, 4, 1, Wc); P(x + 2, y + 1, 1, 3, Wc); P(x + 4, y + 2, 1, 1, Wc); });
    P(X0 + 25, iy + 3, 3, 1, '#ffd24a'); P(X0 + 26, iy + 2, 1, 3, '#ffd24a');
    const btn = (x, col, hi) => { P(x + 1, iy, 5, 7, '#1e1f26'); P(x, iy + 1, 7, 5, '#1e1f26'); P(x + 1, iy + 1, 5, 5, col); P(x + 2, iy + 1, 3, 1, hi); P(x + 1, iy + 2, 1, 2, hi); };
    btn(X0 + 30, '#e43b44', '#ff9a9a'); btn(X0 + 38, '#4ea8ff', '#bfe6ff'); }
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c);
    if (th === 'chain' && F.win) {
      // back from the portrait's centre to the card's corner (k = screen px per art px), then the window
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { ivChainScene(X, Y, k, w1 - w0, h1 - h0); } catch (e) { console.warn('ivChainScene', e); }
      ctx.restore(); return;
    }
    if (th === 'armoury' || th === 'chain') return;
    return base(F, P, cx, cy, rx, ry, k, now, c);
  };
}

// ---------------------------------------------------------------- what each level wakes, and the passives
HS_LADDERS.armoury = [[1, 'Six gates'], [3, 'Gate rain'], [5, 'Quick fire'], [7, 'The great gate'], [10, 'Twelve gates']];
// (2026-12-03 rework: the gates stay open, follow you and chase the foes; lvbalance.js moves these steps to levels 1-5 and sets
// the damage; the shares here only say how a cast's damage is split, the whole cast's damage is shared out over its weapons)
HS_POWER_SETS.armoury = [
  [1, 'Fifteen gates', L => `open one after another behind you for ${Math.round(IVG.openMs(L) / 1000)} s, following you; each fires at the foes near you`, 1, 1],
  [3, 'Gate rain', 'gates open over far foes and drop blades on them', null, 0],
  [5, 'Quick fire', 'the gates fire faster', null, 0],
  [7, 'The great gate', 'a great gate drops a giant blade on the strongest foe', null, 0],
  [10, 'The longest gates', L => `the gates stay open ${Math.round(IVG.openMs(L) / 1000)} s`, null, 0],
];
HS_LADDERS.chain = [[1, 'Ground, air, slam'], [3, 'Longer air string'], [5, 'Wider slam'], [7, 'Combo cast'], [10, ivName('chain', 'spell')]];
HS_POWER_SETS.chain = [
  [1, 'Ground, air, slam', 'always on: launcher, 4 air blows, then a slam', null, 0],
  [3, 'Longer air string', 'always on: 6 blows in the air before the slam', null, 0],
  [5, 'Wider slam', 'always on: 8 air blows, a wider slam shockwave', null, 0],
  [7, 'Combo cast', 'always on: Q / E / R cast in a combo of 5 or more hit 20% harder', null, 0],
  [10, ivName('chain', 'spell'), L => 'key 4: lift every foe round you and slam them down, growing every level', L => 1 + L * 0.08, 1],
];
{
  const base = cardSpell;
  cardSpell = c => {
    const s = base(c); if (!s || !c || !c.hl) return s;
    if (c.sp === IVC.armoury.sp) { s.name = ivName('armoury', 'spell'); s.el = 'holy'; }
    if (c.sp === IVC.chain.sp) { s.name = ivName('chain', 'spell'); s.el = 'earth'; }
    return s;
  };
}
{
  const base = cardPassives;
  cardPassives = c => {
    const set = c && c.sp === IVC.armoury.sp ? [['crit', 'Treasury Eye'], ['burst', 'Royal Volley'], ['mana', "King's Vault"], ['barrier', 'Gold Aegis']]
      : c && c.sp === IVC.chain.sp ? [['crit', 'Open Guard'], ['evade', 'Footwork'], ['regen', 'Second Wind'], ['thorns', 'Iron Knuckles']] : null;
    // (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
  };
}
// the cut-in and the big-cast layers (levelcast.js): their colours, chimes, and some of the holy / twilight layers lent to
// them (only the aura and the ring: the bursts and the mark hid the gates and the fight)
if (typeof LCAST === 'object') {
  LCAST.theme.armoury = { col: '#ffd76a', light: '#fff4c8', notes: [523, 659, 784] };
  LCAST.theme.chain = { col: '#ff6a5a', light: '#ffd8d0', notes: [392, 494, 587] };
  setTimeout(function ivFx() {
    const S = window.SPELL_FX; if (!S || !S.lv_holy_aura) { setTimeout(ivFx, 500); return; }
    for (const part of ['aura', 'ring']) if (!S[`lv_armoury_${part}`] && S[`lv_holy_${part}`]) S[`lv_armoury_${part}`] = S[`lv_holy_${part}`];
    for (const part of ['aura', 'ring']) if (!S[`lv_chain_${part}`] && S[`lv_twilight_${part}`]) S[`lv_chain_${part}`] = S[`lv_twilight_${part}`];
  }, 0);
}

// ---------------------------------------------------------------- the gate card's spell: the gates and the volley
// Each gate is one entry in world.fx (drawn in the world, under the damage numbers): it opens, a weapon pokes out of it
// toward its target, flies (one or two volleys), and the gate closes. The damage is a strike where the weapon lands.
// (2026-12-03, the user: "when used the portal is supposed to stay open"; "follow behind you"; "timed, longer per level ... make sure
// it follows any enemies and lets fix the pixel of the weapons a bit", then BUILD IT): the gates now stay open IVG.openMs(L)
// (8 s at LV 1, 15 s by LV 10), hang in an arc behind you and move with you, and each fires again and again: a weapon that
// chases its foe until it lands. The cooldown starts when they close. Weapons are pre-turned pixel pictures (ivWeaponPic).
const IVG = { open: 180, close: 220, poke: 220, speed: 360, life: 1600, fire: 800, fireFast: 560, rain: 1800, range: L => 210 + L * 4,
  openMs: L => Math.min(15000, 8000 + (L - 1) * 778),
  // ONE AFTER ANOTHER (2026-12-05, the user: "the portal is suppose to randomly apear 1 after another", then "A, build it"): the
  // gates used to open together in a neat arc. Now each opens on its own in a random order, gap ms apart (gapMany with 12), at its
  // own random spot in a loose cloud behind you (an angle in an, a distance in r, at least apart px from the others), keeps that
  // spot while it follows you, fires only once it is open, and they close one by one in another random order.
  gap: [120, 180], gapMany: [80, 120],
  // FIFTEEN, NEVER TOUCHING, FIRING FASTER (2026-12-05, the user: "base 15 gates and no gates overlap they pick up speed longer the
  // gate are open caps firing speed 15%", then "15, build it"): count gates at every level (it was 6, 12 from LV 10). Their spots
  // are picked at random from a honeycomb of slots behind you, slot px apart on screen (a ring is 19 px across, so none touch),
  // inside a half-ellipse cloud (cloud: half-width, height; hole: the space kept clear round the hero); the nearest near slots
  // are drawn from, so the cloud stays close. Each fires faster the longer the gates have been open, up to rampMax (+15%).
  count: 15, slot: 22, cloud: [104, 76], hole: [30, 24], near: 26, rampMax: 0.15 };
// the honeycomb of slots behind the caster (screen offsets from the spot above their head), nearest first
const IVG_SLOTS = (() => {
  const S = [], s = IVG.slot, h = s * Math.sqrt(3) / 2, [cw, ch] = IVG.cloud, [hw, hh] = IVG.hole;
  for (let row = 0; row * h <= ch + 8; row++) for (let x = -cw; x <= cw; x += s) {
    const ox = x + (row & 1 ? s / 2 : 0), oy = 8 - row * h;
    if ((ox / cw) ** 2 + ((oy - 8) / ch) ** 2 > 1 || (ox / hw) ** 2 + ((oy - 8) / hh) ** 2 < 1) continue;
    S.push({ ox, oy });
  }
  return S.sort((p, q) => Math.hypot(p.ox, p.oy * 1.3) - Math.hypot(q.ox, q.oy * 1.3));
})();
// a gate's spot behind the caster, from its own slot (dv: the way they face)
function ivGateSpot(a, g, dv) { return { x: a.x + g.ox - dv[0] * 14, y: a.y - 34 + g.oy - dv[1] * 8 - (a.z || 0) }; }
// (this file loads after levelcast.js, whose castSpell wrapper adds the cut-in and the big layers: these two casts never reach it,
// so they call its spectacle themselves, the same way it would)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const own = sp && (sp.sx === 'ivgates' || sp.sx === 'ivlastlink');
    if (!own) return base(world, a, sp, link, boost);
    if (sp.sx === 'ivgates') ivGatesCast(world, a, sp, link || 0, boost || 1); else ivLastLinkCast(world, a, sp, link || 0, boost || 1);
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
function ivKit(world, a, sp, link, boost, el) {
  const b = sp.power * spellMult(a, sp, link, boost);
  return { b, opts: (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 30 }, extra),
    fx: (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); } };
}
function ivGatesCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, Lr = sp.hlvShown || L, { b } = ivKit(world, a, sp, link, boost, 'holy');
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('armoury', 'spell')} · LV ${L}` : ivName('armoury', 'spell')).toUpperCase(), col: IVC.armoury.col, t: 2000, team: a.team, big: true };
  const n = IVG.count, open = IVG.openMs(Lr), every = L >= 5 ? IVG.fireFast : IVG.fire;
  // one cast's damage, shared out over every weapon it is expected to throw (the gates, the rain, the great gate's blade x4)
  // (the fire speeds up evenly to +rampMax over the open time: on average half that)
  const shots = n * open / every * (1 + IVG.rampMax / 2) + (L >= 3 ? open / IVG.rain : 0) + (L >= 7 ? 4 : 0);
  for (const f of world.fx) if (f.ivGates && f.mine === (a.kind === 'player')) f.open = Math.min(f.open, f.t);   // (older gates close)
  const W = IVC.weapons, w0 = Math.floor(Math.random() * W.length), G = { ivGates: true, mine: a.kind === 'player', owner: a, t: 0, open, dur: open + IVG.close + IVG.life,
    n, every, per: b / shots, el: 'holy', L, gates: [], drops: [], blades: [], rainT: IVG.rain * 0.4, great: L >= 7 ? 1100 : -1, fastUntil: 0, W0: w0 };
  // (each gate: its own spot, kept clear of the others; its own moment to open and to close, in random orders)
  const rr = ([lo, hi]) => lo + Math.random() * (hi - lo), gapR = n > 6 ? IVG.gapMany : IVG.gap, dv0 = DV[a.dir] || [1, 0];
  const order = [...Array(n).keys()].sort(() => Math.random() - 0.5), shut = [...Array(n).keys()].sort(() => Math.random() - 0.5);
  const openAt = [], closeOff = []; let at = 0, cl = 0;
  for (const i of order) { openAt[i] = at; at += rr(gapR); }
  for (const i of shut) { closeOff[i] = cl; cl += rr(gapR); }
  const slots = IVG_SLOTS.slice(0, Math.max(n, IVG.near)).sort(() => Math.random() - 0.5);
  for (let i = 0; i < n; i++) {
    const sl = slots[i % slots.length];
    const g = { ox: sl.ox, oy: sl.oy, openAt: openAt[i], closeOff: closeOff[i], cool: openAt[i] + IVG.open + 120 + Math.random() * every * 0.5, w: W[(w0 + i * 3) % W.length], ang: Math.PI * 0.5 };
    Object.assign(g, ivGateSpot(a, g, dv0)); G.gates.push(g);
  }
  G.closeSpan = cl; G.dur += cl;
  world.fx.push(G);
  // the cooldown counts from when the gates close (lvslot.js set it from now)
  if (window.GAME && GAME.world && a === GAME.world.player && typeof LV === 'object') { LV.readyAt += open; LV.cdMax = (LV.cdMax || 0) + open; }
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  return G;
}
// the gates' work each frame: follow the caster, choose foes, fire, and steer each weapon to its foe
function ivGatesTick(w, G, dt) {
  const a = G.mine ? w.player : G.owner;
  if (!a || a.dead) { G.open = Math.min(G.open, G.t); }
  const opening = G.t < G.open, dv = a ? DV[a.dir] || [1, 0] : [1, 0], R = IVG.range(G.L);
  const foes = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R) : [];
  const fast = G.t < G.fastUntil ? 0.5 : 1;
  G.gates.forEach((g, i) => {
    if (a) {
      // its own spot in the cloud behind you, moving with you (a gate not open yet waits there, unseen)
      const { x: tx, y: ty } = ivGateSpot(a, g, dv);
      const k = G.t < (g.openAt || 0) ? 1 : Math.min(1, dt / 120); g.x += (tx - g.x) * k; g.y += (ty - g.y) * k;
    }
    if (!opening) return;
    // each gate takes its own foe: the i-th nearest, so the volley spreads
    const near = foes.slice().sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y));
    const foe = near.length ? near[i % near.length] : null;
    if (foe) g.ang = Math.atan2(foe.y - 12 - (foe.z || 0) - g.y, foe.x - g.x);
    g.cool -= dt; if (g.cool > 0) return;
    if (!foe) { g.cool = 160; return; }
    g.cool = G.every * fast * (0.85 + Math.random() * 0.3) / (1 + IVG.rampMax * Math.min(1, G.t / G.open));
    G.blades.push({ x: g.x, y: g.y, foe, w: g.w, base: G.per, age: 0, ang: g.ang });
    g.w = IVC.weapons[(IVC.weapons.indexOf(g.w) + 5) % IVC.weapons.length];
  });
  // GATE RAIN (LV 3): a gate opens over a foe further out and drops its blade straight down
  if (opening && G.L >= 3 && (G.rainT -= dt) <= 0) {
    G.rainT = IVG.rain;
    const far = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R * 1.4).sort((p, q) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(p.x - a.x, p.y - a.y))[0] : null;
    if (far) { const d = { x: far.x, y: far.y - 64, t: 0, R: 8 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: far, w: IVC.weapons[(G.W0 + 7) % IVC.weapons.length], base: G.per, age: -IVG.poke, ang: Math.PI / 2, drop: d }); }
  }
  // THE GREAT GATE (LV 7): once, a giant blade on the strongest foe
  if (opening && G.great >= 0 && G.t >= G.great && a) {
    G.great = -1;
    const big = foes.reduce((p, q) => (!p || (q.maxHp || 0) > (p.maxHp || 0) ? q : p), null);
    if (big) { const d = { x: big.x, y: big.y - 86, t: 0, R: 15 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: big, w: 9, base: G.per * 4, age: -IVG.poke * 1.6, ang: Math.PI / 2, drop: d, big: true }); }
  }
  for (const d of G.drops) d.t += dt;
  G.drops = G.drops.filter(d => d.t < 900);
  // the weapons: each steers to where its foe is now; a foe that falls first hands it to the next one near
  G.blades = G.blades.filter(bl => {
    bl.age += dt; if (bl.age < 0) return true;
    if (bl.age > IVG.life) return false;
    let o = bl.foe;
    if (!o || o.dead) { o = a ? enemiesOf(w, a).filter(q => !q.dead && Math.hypot(q.x - bl.x, q.y - bl.y) < 120).sort((p, q) => Math.hypot(p.x - bl.x, p.y - bl.y) - Math.hypot(q.x - bl.x, q.y - bl.y))[0] : null; bl.foe = o; if (!o) return false; }
    const tx = o.x, ty = o.y - 12 - (o.z || 0), dx = tx - bl.x, dy = ty - bl.y, d = Math.hypot(dx, dy), step = IVG.speed * (bl.big ? 1.3 : 1) * dt / 1000;
    if (d <= step + 4) {
      if (a) dealDamage(w, a, o, { base: bl.base, el: G.el, status: true, spell: true, pop: bl.big ? 180 : 100, push: bl.big ? 40 : 18 });
      const f = vfxAt(bl.big ? 'xf_boom_gold' : 'xf_hit_white', tx, ty, bl.big ? 0.9 : 0.5, {}); if (f) w.fx.push(f);
      if (bl.big) w.shake = Math.max(w.shake || 0, 2);
      return false;
    }
    bl.ang = Math.atan2(dy, dx); bl.x += dx / d * step; bl.y += dy / d * step;
    return true;
  });
  if (!opening && !G.blades.length && G.t > G.open + (G.closeSpan || 0) + IVG.close) G.dur = 0;
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { for (const f of w.fx) if (f.ivGates) ivGatesTick(w, f, dt); } catch (e) { console.warn('ivGates', e); } return r; };
}
// a gate's ring, drawn once per size and ripple step on its own little canvas (the pixels of a gate: a solid gold rim and
// see-through amber ripples). 2026-12-03, the user: "the portal needs to be transparent but can see the ripples": the inside
// used to be a dark brown fill with a near-black core; now nothing is painted between the ripples, so the ground shows through.
const IVG_RING = {};
function ivRing(R, step) {
  const key = R + ':' + step; if (IVG_RING[key]) return IVG_RING[key];
  const S = R * 2 + 1, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy * 1.15); if (d > R + 0.5) continue;
    const rip = Math.sin(d * 1.3 - step * 0.9);
    let col = null, al = 1;
    if (d > R - 0.9) col = '#fff0a8'; else if (d > R - 1.9) col = '#f0b838'; else if (d > R - 2.9) col = '#a05a10';
    else if (rip > 0.6) { col = '#ffcf5a'; al = 0.7; } else if (rip > 0.1) { col = '#c07818'; al = 0.35; }
    if (!col) continue;
    g.globalAlpha = al; g.fillStyle = col; g.fillRect(dx + R, dy + R, 1, 1);
  }
  g.globalAlpha = 1;
  return (IVG_RING[key] = c);
}
// CRISP WEAPONS (2026-12-03, the user: "fix the pixel of the weapons a bit"): a weapon used to be turned to any angle and resized
// as it was drawn, which smeared its pixels. Now each icon is turned once into 16 directions at its own size, pixel for pixel
// (no smoothing, every pixel either there or not), kept, and drawn on whole pixels at 1x (2x for the great blade).
const IVW_PIC = {};
function ivWeaponPic(i, step) {
  const key = i + ':' + step; if (IVW_PIC[key] !== undefined) return IVW_PIC[key];
  const B = D.icons && D.icons.items2, rec = B && B.frames[i], im = rec && img(B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const S = 26, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.translate(S / 2, S / 2); g.rotate(step * Math.PI / 8 - Math.PI * 0.75);
  g.drawImage(im, rec[0], rec[1], rec[2], rec[3], -rec[2] / 2, -rec[3] / 2, rec[2], rec[3]);
  const id = g.getImageData(0, 0, S, S), px = id.data; for (let k = 3; k < px.length; k += 4) px[k] = px[k] > 110 ? 255 : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(id, 0, 0);
  return (IVW_PIC[key] = c);
}
function ivWeapon(i, x, y, ang, k = 1) {
  const step = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16, c = ivWeaponPic(i, step); if (!c) return;
  const s = c.width * k; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x - s / 2), Math.round(y - s / 2), s, s); ctx.restore();
}
function ivGatesDraw(G) {
  const t = G.t, rip = Math.floor(t / 80) % 7;
  for (const g of G.gates) {
    // (each gate grows open at its own moment and shuts at its own moment)
    const tg = t - (g.openAt || 0), oc = G.open + (g.closeOff || 0);
    const og = tg < 0 ? 0 : tg < IVG.open ? tg / IVG.open : t > oc ? Math.max(0, 1 - (t - oc) / IVG.close) : 1;
    if (og <= 0.05) continue;
    const R = Math.max(1, Math.round(9 * og)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(g.x - R), Math.round(g.y - R));
    // the next weapon pokes out of its gate toward its foe just before it flies
    if (t < G.open && g.cool < IVG.poke) { const p = 1 - Math.max(0, g.cool) / IVG.poke; ivWeapon(g.w, g.x + Math.cos(g.ang) * 4 * p, g.y + Math.sin(g.ang) * 4 * p, g.ang); }
  }
  for (const d of G.drops) { const k = d.t < IVG.open ? d.t / IVG.open : d.t > 700 ? Math.max(0, 1 - (d.t - 700) / 200) : 1; if (k > 0.05) { const R = Math.max(1, Math.round(d.R * k)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(d.x - R), Math.round(d.y - R)); } }
  for (const bl of G.blades) {
    if (bl.age < 0) { if (bl.drop) ivWeapon(bl.w, bl.x, bl.y + 4 * (1 + bl.age / IVG.poke), bl.ang, bl.big ? 2 : 1); continue; }
    const ux = Math.cos(bl.ang), uy = Math.sin(bl.ang);
    // a short gold streak behind it, in single pixels
    for (let k = 5; k < 22; k++) {
      if ((k * 7) % 5 === 0) continue;
      ctx.fillStyle = k < 10 ? '#fff2b0' : k < 16 ? '#f0b840' : '#a06a1a'; ctx.globalAlpha = Math.max(0, 1 - k / 24);
      ctx.fillRect(Math.round(bl.x - ux * k), Math.round(bl.y - uy * k), 1, 1);
    }
    ctx.globalAlpha = 1;
    ivWeapon(bl.w, bl.x, bl.y, bl.ang, bl.big ? 2 : 1);
  }
}
{
  const base = drawFx;
  drawFx = f => f && f.ivGates ? ivGatesDraw(f) : base(f);
}
// ---------------------------------------------------------------- the combo card: always on while it is in the level slot
// The level of the combo card in your level slot, or 0 (only for the hero this screen plays).
function ivChainLv(a) {
  const G = window.GAME; if (!G || !G.world || a !== G.world.player || typeof lvCard !== 'function') return 0;
  // (its steps' level: lvbalance.js moves every step to levels 1-5, lvEff)
  const c = lvCard(G.profile); return c && hsTheme(c) === 'chain' ? (typeof lvEff === 'function' ? lvEff(c.hl.lv || 1) : c.hl.lv || 1) : 0;
}
// THE COMBO (2026-12-03, the user: "Chain changes your actual combo and goes from basic to an air attack in to a slam", the hero
// "leaps up too", then BUILD IT). While the card is in the level slot the attack button runs one string, from level 1: two
// ground blows; the launcher throws the foe up and you leap after it; air blows keep it hanging (IVCH.air: 4, then 6, then 8);
// the next press dives and slams it into the ground, a shockwave hitting the foes beside it (wider later). Dash cancels as ever.
// A launcher that lifts nothing starts the string again on the ground. Not for the ranged styles (mage, archer).
// (2026-12-05, the user: "longer air combo into the slam", picked twice as many air blows: 4, then 6, then 8)
const IVCH = { air: L => (L >= 5 ? 8 : L >= 3 ? 6 : 4), lift: 42, rise: 220, dive: 420, slamR: L => (L >= 5 ? 46 : 32), slamK: 1.8 };
const ivChainOn = a => { const L = ivChainLv(a); return L && a.style !== 'mage' && a.style !== 'archer' ? L : 0; };
{
  const pf = playerFree;
  playerFree = (world, a, ...rest) => { a.ivFresh = true; if (a.kind === 'player' && a.ivUp) a.ivUp = 0; return pf(world, a, ...rest); };
  const ss = startSwing;
  startSwing = (world, a, name) => {
    const L = a.kind === 'player' ? ivChainOn(a) : 0;
    if (!L) { a.ivFresh = false; return ss(world, a, name); }
    if (a.ivFresh) { a.ivN = 0; a.ivFresh = false; a.ivUp = 0; }
    a.ivN = (a.ivN || 0) + 1; a.ivSlamNow = false;
    // (its Soul Burst: for a while every string opens straight with the launcher)
    if (a.ivN === 1 && a.ivKiUntil > performance.now()) a.ivN = 3;
    const n = a.ivN, H = IVCH.air(L);
    if (n <= 2) name = n === 1 ? 'atk1' : 'atk2';
    else if (n === 3) name = 'atk3';
    else if (!a.ivUp) { a.ivN = 1; name = 'atk1'; }
    else if (n <= 3 + H) name = n % 2 ? 'atk1' : 'atk2';
    else { name = 'atk3'; a.ivSlamNow = true; a.ivN = 0; }
    return ss(world, a, name);
  };
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts = {}) => {
    const L = att && att.kind === 'player' && opts.melee ? ivChainOn(att) : 0;
    if (!L || !def || (def.kind === 'player' && !rankedOn(world) && !att.omg)) return base(world, att, def, opts);   // (2026-12-27: in the Ranked Arena it works on the other fighter too, both ways)
    if (att.ivSlamNow) {
      // THE SLAM: no lift; the foe is driven down, the hero dives after it
      const r = base(world, att, def, Object.assign({}, opts, { launch: 0, pop: 0 }));
      if (r !== false && !att.ivDiving) {
        att.ivDiving = true; att.ivUp = 0;
        const dmg = att.atk * IVCH.slamK * (1 + (L - 1) * 0.05), rad = IVCH.slamR(L);
        if (!def.dead && def.state === 'air') ivSlamDown(world, att, def, dmg, rad);
        else world.timers.push({ t: 90, fn: () => ivSlamHit(world, att, def.x, def.y, dmg, rad) });
      }
      return r;
    }
    const was = def.state === 'air', r = base(world, att, def, opts);
    if (r === false || def.dead) return r;
    if (att.anim === 'atk3' && att.ivN === 3 && def.state === 'air') { att.ivUp = 1; att.ivZ = att.ivZ || 0; }   // the launcher: leap after it
    else if (att.ivUp && was && def.state === 'air') { def.vz = Math.max(def.vz || 0, 80); def.juggled = Math.max(0, (def.juggled || 0) - 0.6); }   // air blows: it hangs
    // (2026-12-05: with 8 air blows each blow's pop carried the foe up to ~50 px over the hero, so it hangs just above them)
    if (att.ivUp && was && def.state === 'air' && def.z > IVCH.lift + 12) def.vz = Math.min(def.vz || 0, 10);
    return r;
  };
}
// the hero's height through the string: up after the launcher, held in the air, a dive for the slam, then down
function ivChainTick(w, dt) {
  const a = w.player; if (!a || a.dead) return;
  if (!a.ivUp && !a.ivDiving && !(a.ivZ > 0)) return;
  if (a.state === 'hurt' || a.state === 'down' || a.state === 'dashing') { a.ivUp = 0; a.ivDiving = false; }
  let z = a.ivZ || 0;
  if (a.ivDiving) z = Math.max(0, z - IVCH.dive * dt / 1000);
  else if (a.ivUp) z = Math.min(IVCH.lift, z + IVCH.rise * dt / 1000);
  else z = Math.max(0, z - IVCH.rise * dt / 1000);
  if (a.ivDiving && z <= 0) {
    a.ivDiving = false;
    for (let k = 0; k < 6; k++) w.particles.push({ x: a.x + rand(-8, 8), y: a.y - 1, vx: rand(-34, 34), vy: rand(-20, -6), t: 0, life: 300, col: '#d8c8a8', size: 2.2, puff: true });
  }
  a.ivZ = z; a.z = z;
}
// a foe driven straight down into the ground: when it lands, the slam hits it and anything close beside it
function ivSlamDown(world, att, def, base, r) {
  def.vz = -380; def.hang = 0; def.bounced = true; def.ivAir = 0;
  def.ivSlam = { att, base, r: r || 26 };
  (world.ivSlams = world.ivSlams || []).push(def);
}
function ivSlamTick(world) {
  if (!world.ivSlams || !world.ivSlams.length) return;
  world.ivSlams = world.ivSlams.filter(o => {
    if (!o.ivSlam) return false;
    if (o.state === 'air' && !o.dead && o.z > 0.5) return true;
    const S = o.ivSlam; o.ivSlam = null;
    ivSlamHit(world, S.att, o.x, o.y, S.base, S.r);
    return false;
  });
}
// the slam's blow where it lands: it and the foes beside it (r), dust, a ring and SLAM!
function ivSlamHit(world, att, x, y, base, r) {
  {
    const o = { x, y };
    strike(world, att, o.x, o.y, r || 26, 0, { base, el: 'earth', spell: false, pop: 0, push: 40 });
    const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.7, {}); if (f) world.fx.push(f);
    for (let k = 0; k < 8; k++) world.particles.push({ x: o.x + rand(-10, 10), y: o.y - 1, vx: rand(-40, 40), vy: rand(-26, -8), t: 0, life: 360, col: '#d8c8a8', size: 2.6, puff: true });
    world.rings.push({ x: o.x, y: o.y, r: r || 26, t: 0, col: '#e8d8b8' });
    world.shake = Math.max(world.shake || 0, 3);
    floatText(world, o.x, o.y - 40, 'SLAM!', '#ffd27a', 9);
  }
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { ivSlamTick(w); ivChainTick(w, dt); } catch (e) { console.warn('ivSlam', e); } return r; };
}
// COMBO CAST (LV 7): Q / E / R cast in a combo of 5 or more hit 20% harder
{
  const base = spellMult;
  spellMult = (a, sp, ...rest) => { const m = base(a, sp, ...rest); return a && ivChainLv(a) >= 7 && (a.combo || 0) >= 5 && !(sp && sp.hlv) ? m * 1.2 : m; };
}
// THE FINISHER (key 4): the foes round you are lifted, then slammed down; a longer combo hits harder
function ivLastLinkCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, { b, opts, fx } = ivKit(world, a, sp, link, boost, 'earth');
  const chainN = Math.min(40, a.combo > 0 && a.comboT > 0 ? a.combo : 0), mul = 1 + chainN * 0.025;
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('chain', 'spell')} · LV ${L}` : ivName('chain', 'spell')).toUpperCase(), col: IVC.chain.col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 80 + L * 2).sort((p, q) => dist(p, a) - dist(q, a)).slice(0, 8);
  fx('xf_hit_white', a.x, a.y - 14, 0.9, 0);
  foes.forEach((o, i) => {
    const d = 80 + i * 40;
    fx('xf_hit_white', o.x, o.y - 10, 0.7, d);
    strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35, launch: 260, pop: 180, push: 10 }));
  });
  // the slam: every lifted foe is driven down (heavy ones that did not leave the ground take the blow where they stand)
  const slamBase = b * 0.9 * mul * (L >= 10 ? 1 + L * 0.08 : 1);
  world.timers.push({ t: 700, fn: () => {
    for (const o of foes) {
      if (o.dead) continue;
      if (o.state === 'air') ivSlamDown(world, a, o, slamBase);
      else strike(world, a, o.x, o.y, 22, 0, opts({ base: slamBase, pop: 0, push: 40 }));
    }
    if (chainN >= 10) floatText(world, a.x, a.y - 58, `${chainN}-HIT LINK`, IVC.chain.col, 9);
  } });
  if (!foes.length) fx('xf_boom_gold', a.x + (DV[a.dir] || [1, 0])[0] * 30, a.y, 0.7, 120);
  if (typeof SFX !== 'undefined' && SFX.swing) SFX.swing(true);
}

// ---------------------------------------------------------------- their Layer and Ki twists (levelcast.js lcCombo)
// (2026-12-03, with the rework: the two invasion cards had none)
//   Armoury  RESONANCE: the gates fire in your Layer's element and stay open 3 s longer   SOUL BURST: for 4 s the gates fire twice as fast
//   Chain    RESONANCE: the slam lands twice, the second in your Layer's element          SOUL BURST: for 8 s every string opens with the launcher
if (typeof LCOMBO === 'object') { LCOMBO.ki.armoury = 25; LCOMBO.ki.chain = 20; }
if (typeof lcCombo === 'function') {
  const base = lcCombo;
  lcCombo = (world, a, sp, mode) => {
    const th = typeof lcTheme === 'function' ? lcTheme(a, sp) : '';
    if (th !== 'armoury' && th !== 'chain') return base(world, a, sp, mode);
    if (mode === 'ki') { const cost = LCOMBO.ki[th] || 20; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; } a.chi -= cost; }
    const tag = mode === 'layer' ? 'RESONANCE' : 'SOUL BURST', col = mode === 'layer' ? LCAST.theme[th].col : '#ffe9a8';
    if (LCAST.cut0) { LCAST.cut0.tag = tag; LCAST.cut0.tagCol = col; } floatText(world, a.x, a.y - 58, tag, col, 10);
    if (th === 'armoury') {
      const G = world.fx.filter(f => f.ivGates && f.mine).pop(); if (!G) return;
      if (mode === 'layer') { G.el = a.layerEl || 'holy'; G.open += 3000; G.dur += 3000; if (typeof LV === 'object') LV.readyAt += 3000; }
      else G.fastUntil = G.t + 4000;
    } else if (mode === 'layer') {
      const el = a.layerEl || 'holy', b = sp.power * spellMult(a, sp);
      world.timers.push({ t: 1050, fn: () => { if (a.dead) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - a.x, o.y - a.y) < 90) { dealDamage(world, a, o, { base: b * 0.5, el, spell: true, pop: 0, push: 30 }); const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.6, {}); if (f) world.fx.push(f); } } });
    } else a.ivKiUntil = performance.now() + 8000;
  };
}
// ---------------------------------------------------------------- how they come: by letter from the God of War
const IVC_MAIL = {
  armoury: { title: 'The God of War opens his vault', from: 'The God of War',
    text: `Ten times they crossed into your world, hunter, and ten times you stood your ground. A king keeps every weapon ever made; now some of them answer you. Take the ${ivName('armoury', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
  chain: { title: 'The God of War salutes an invader', from: 'The God of War',
    text: `Ten worlds you crossed into, hunter, and ten hunts you won. Your blows never stopped falling, so here is a card that never lets them: ${ivName('chain', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
};
function ivMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || typeof invPr !== 'function') return;
  const P = invPr(pr), keys = pr.mailKeys || {};
  if ((P.survived || 0) >= IVC.need && !keys[IVC.armoury.key] && !hsOwned(pr, 'armoury')) sendMail(game, { key: IVC.armoury.key, ...IVC_MAIL.armoury, gifts: { cards: [{ hl: 'armoury' }] } });
  if ((P.wins || 0) >= IVC.need && !keys[IVC.chain.key] && !hsOwned(pr, 'chain')) sendMail(game, { key: IVC.chain.key, ...IVC_MAIL.chain, gifts: { cards: [{ hl: 'chain' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { ivMailTick(game); } catch (e) { console.warn('ivMail', e); } return r; }; }
// their paths on the level-card page (levelcards.js lvcPath reads the Soul Altar's list)
if (typeof soulAltarPaths === 'function') {
  const base = soulAltarPaths;
  soulAltarPaths = pr => {
    const out = base(pr), own = t => hsOwned(pr, t), P = typeof invPr === 'function' ? invPr(pr) : {}, mk = pr.mailKeys || {};
    for (const [th, n, word] of [['armoury', P.survived || 0, 'Survive'], ['chain', P.wins || 0, 'Win']]) {
      const o = own(th), mailed = !!mk[IVC[th].key], m = Math.min(n, IVC.need);
      out[th] = { open: true, how: th === 'armoury' ? `Survive ${IVC.need} invasions (the Pact of the Gods): the God of War writes to you`
        : `Win ${IVC.need} invasions as the invader (the Pact of the Gods): the God of War writes to you`,
        steps: [[n >= IVC.need || mailed || o, `${word} ${m} / ${IVC.need}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
        line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `${m} / ${IVC.need}`, f: o ? 1 : mailed ? 0.9 : 0.8 * m / IVC.need };
    }
    return out;
  };
}
