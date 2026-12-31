'use strict';
// THE SOUL OF VELMOTH (2026-11-26): a LEVEL card. The secret raid boss, Velmoth the Hollow Sage, sometimes leaves his
// soul behind as a card with NO RANK: it has a level instead (c.hl = { lv, k }), shown as "LV n" wherever a rank would be
// (defs.js rankStr / rankLabel). It levels up from kills made while it is in your deck or spell slots: 100 kills for
// level 2, 200 more for level 3, 300 more for level 4, 400 for level 5, then 500 a level from level 5 on (LIST2 decision 5,
// 2026-11-28: was up to 2,000 a level from level 20; LV 100 is now ~48,500 kills), and NO level cap: it levels forever
// (HSOUL.need). A card's saved level and kills are kept; it just needs fewer for its next levels. Inside, its level
// stands for a rank (level 1 = A, level 5 = SSS+, hsoulTier) so every system that reads c.tier still works; its spell
// hits harder again from level 6 (+12% a level to level 10, then +5% a level for ever, hsoulPow). It cannot be fused or fed (inventory.js). Its spell, Hollow Eclipse, is the showpiece:
// effects from PVFX Foundry by nerijs (CC0, tools/build_hollow_fx.py -> assets/hollow_fx.png), more of them each level.
// drop: the Fallen Goddess is extremely rare (1% of the day's full haul, 0.3% of the rest) and only ever once per player
const HSOUL = { sp: 'rz056h', max: Infinity, need: L => 100 * Math.min(L, 5), drop: 0.01, dropAgain: 0.003, col: '#c9a8ff', boost: 0.12 };
const hsoulTier = L => Math.min(9, 4 + L);
// every kill it takes to reach level L from level 1 (G6: the capped curve, for selling and any totals)
const hsoulTotal = L => { let t = 0; for (let i = 1; i < (L || 1); i++) t += HSOUL.need(i); return t; };
SPECIES[HSOUL.sp] = { name: 'Fallen Goddess', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'evade', trait: 'Hollow Soul',
  spell: { ...SPECIES.rz056.spell, n: 'Hollow Eclipse', d: 'The goddess answers: a sigil opens under your foe, three shadow Sages strike, and the dark folds in. Every level wakes more of it', short: 'Hollow Eclipse: grows grander with every level the card gains.' } };
if (D.monsters && D.monsters.rz056) D.monsters[HSOUL.sp] = D.monsters.rz056;   // (his own art on the card)
// THE NAMES (2026-11-26, the user: "rename the cards"): the dark form is the Fallen Goddess, the holy form the Holy Goddess
// (the portrait shows the goddess fallen or in her light, hsGoddess); her spell is still Hollow Eclipse
// (a level card's kind: c.hl.theme, none for the Fallen Goddess; other kinds add their name, species, palette, ladder and powers
// to these tables: the Thank You card, thankyou.js)
const hsTheme = c => (c && c.hl && c.hl.theme) || 'dark';
const HS_NAMES = { dark: 'Fallen Goddess', holy: 'Holy Goddess' }, HS_SPECIES = {}, HS_SHORT = {}, HS_FOOT = {};
const hsName = c => HS_NAMES[hsTheme(c)] || HS_NAMES.dark;
{ const base = cardName; cardName = c => c && c.hl ? hsName(c) : base(c); }
// a box in the frames' own pixel border, from the outside in: black, light gold, gold, dark gold, a dark line, then the fill
// (ap: screen or layer pixels per art pixel), so anything laid on the card matches the picture's own windows
// the back's panel edge, per card (2026-11-26, to match the frames: silver on the Star, silver and crimson on the Moonwatch,
// gold and red on the Thank You card; the goddesses keep gold). Five rings, outside in, then the fill.
const HS_PANEL = {
  star: { edge: ['#05081a', '#f0f8ff', '#c4d6ec', '#7d8fae', '#0a1024'], fill: '#0e1430' },
  moon: { edge: ['#0a0204', '#eceef4', '#b8bcc8', '#8a2234', '#1a0408'], fill: '#110c1c' },
  thanks: { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' } };
function hsGoldBox(g, x, y, w, h, ap, fill, edge) {
  (edge || ['#0a0100', '#f5dc7a', '#e6c64a', '#9d8546', '#1e0500']).forEach((col, i) => { g.fillStyle = col; g.fillRect(x + i * ap, y + i * ap, w - 2 * i * ap, h - 2 * i * ap); });
  g.fillStyle = fill; g.fillRect(x + 5 * ap, y + 5 * ap, w - 10 * ap, h - 10 * ap);
}
// (2026-12-19, lead's decision on the tester's "the Heart feels like no value") a kind may start above level 1: HS_START[theme]
// (the Goddess's Heart: LV 6, one node lit on each of its six lines, heart.js); hl.start notes it, so a lift is done only once
const HS_START = { heart: 6 };
function makeHollowCard(theme) { const L = HS_START[theme] || 1, c = { uid: uid(), sp: HS_SPECIES[theme] || HSOUL.sp, tier: hsoulTier(L), hl: { lv: L, k: 0 } }; if (theme && theme !== 'dark') c.hl.theme = theme; if (L > 1) c.hl.start = L; return c; }
// EACH LEVEL CARD IS UNIQUE (the user): one Fallen Goddess and one Holy Goddess at most, counting cards and Storage
const hsOwned = (pr, theme) => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].some(c => c && c.hl && hsTheme(c) === (theme || 'dark'));
// THE HOLY GODDESS comes only by mail, one real calendar month after the save first met this (pr.hsStart: older saves had no
// start date, so their month starts the first time they load with this): a letter carrying her card, sent once
const HS_HOLY_MAIL = { key: 'holyGoddess', title: 'A light from the stair', text: 'A month has passed since you set out, hunter. Something came down the golden stair for you: the Holy Goddess, a card with no rank. She grows with every kill, for ever. There is only one of her.' };
function hsHolyDue(pr) { pr.hsStart = pr.hsStart || Date.now(); const d = new Date(pr.hsStart); d.setMonth(d.getMonth() + 1); return Date.now() >= d.getTime(); }
function hsHolyTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function') return;
  if ((pr.mailKeys || {})[HS_HOLY_MAIL.key] || hsOwned(pr, 'holy') || !hsHolyDue(pr)) return;
  sendMail(game, { ...HS_HOLY_MAIL, gifts: { cards: [{ hl: 'holy' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hsHolyTick(game); return r; }; }
// the card's info page line (inventory.js)
function hsoulInfo(c) {
  const H = c.hl, L = H.lv || 1;
  return `A LEVEL card: it has no rank and no limit. It grows from kills made while it is in your deck or spell slots, for ever: an elite counts 3, a Guardian, boss or Alpha 10, a raid boss 50, each minute of play adds 1 (up to 60 a day), and a maxed Layer's XP feeds it (10 XP = 1 kill) (level ${L}, ${H.k || 0} / ${HSOUL.need(L)} kills to level ${L + 1}; spell power x${hsoulPow(L).toFixed(2)}). It cannot be fused or fed.`;
}
// its spell: the level rides along (sp.hlv), and past level 5 the power keeps climbing
const hsoulPow = L => 1 + HSOUL.boost * Math.max(0, Math.min(L, 10) - 5) + 0.05 * Math.max(0, L - 10);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl) { const L = c.hl.lv || 1; s.hlv = L; s.power = Math.round(s.power * hsoulPow(L)); if (c.hl.theme === 'holy') { s.hholy = true; s.el = 'holy'; s.name = 'Radiant Eclipse'; } } return s; }; }   // (the Holy Goddess: holy, Radiant Eclipse)

// ---- levelling by kills (2026-11-26, the user agreed: kills stay the main way, stronger foes count for more, and active play
// time adds a little, capped each day, so a quiet night of farming or fishing still nudges it and leaving the game open does not)
//   an elite counts 3 kills, a Guardian, boss, mini boss or Alpha 10, a raid boss 50 (HS_GAIN)
//   play time: 1 kill's worth per minute you are really playing (a key, click, touch or a step in the last minute), at most 60 a day
const HS_GAIN = { elite: 3, boss: 10, raid: 50, minute: 60000, idle: 60000, cap: 60 };
const hsKillWorth = m => m.raid ? HS_GAIN.raid : (m.boss || m.guardian != null || m.miniBoss || m.eliteEvt) ? HS_GAIN.boss : m.elite ? HS_GAIN.elite : 1;
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => { const r = ok(game, w, m); if (m && !m.ally) hsoulGain(game, w, hsKillWorth(m)); return r; }; }
function hsoulGain(game, w, n) {
  const pr = game.profile; if (!pr || !pr.cards || !(n > 0)) return;
  const live = new Set([...(pr.deck || []), ...(pr.spells || []).filter(Boolean)]);
  for (const c of pr.cards) {
    if (!c.hl || !live.has(c.uid)) continue;
    const H = c.hl; H.lv = H.lv || 1; if (H.lv >= HSOUL.max) continue;
    H.k = (H.k || 0) + n;
    while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, w, c); }
  }
}
const hsoulKill = (game, w) => hsoulGain(game, w, 1);
const HS_ACT = { at: 0, x: 0, y: 0 };
function hsoulTime(game, dt) {
  const pr = game.profile, w = game.world, p = w && w.player; if (!pr || game.scene !== 'world' || !p) return;
  const now = performance.now();
  if (keys.size || mouse.down || Math.abs(p.x - HS_ACT.x) + Math.abs(p.y - HS_ACT.y) > 2) HS_ACT.at = now;
  HS_ACT.x = p.x; HS_ACT.y = p.y;
  if (now - HS_ACT.at > HS_GAIN.idle) return;
  const T = pr.hsTime && pr.hsTime.day === dayNo() ? pr.hsTime : (pr.hsTime = { day: dayNo(), ms: 0, n: 0 });
  if (T.n >= HS_GAIN.cap) return;
  T.ms += dt;
  if (T.ms >= HS_GAIN.minute) { T.ms -= HS_GAIN.minute; T.n++; hsoulGain(game, w, 1); }
}
{ const ok = playTick; playTick = (game, dt) => { ok(game, dt); hsoulTime(game, dt); }; }
function hsoulLevelUp(game, w, c) {
  const p = w && w.player, L = c.hl.lv;
  if (game.refreshPlayer) game.refreshPlayer();
  game.toast(L === 10 ? `${cardName(c).toUpperCase()} reaches LEVEL ${L}: Hollow Eclipse is whole, and it keeps on growing` : `${cardName(c).toUpperCase()} rises to LEVEL ${L}! (${HSOUL.need(L)} kills to the next)`, HSOUL.col);
  if (p) { hsoulRise(w, p, L); floatText(w, p.x, p.y - 56, `SOUL LEVEL ${L}`, HSOUL.col, 12); }
  game.save();
}
// the level-up (and the drop): a summoning circle opens under you, the halo settles over your head, a burst of light
function hsoulRise(w, p, L) {
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) w.fx.push(f); };
  fx('hv_portal', p.x, p.y + 4, 1, 0); fx('hv_circle', p.x, p.y + 4, 0.9, 150);
  fx('hv_nova', p.x, p.y - 14, 0.9, 700); fx('hv_crown', p.x, p.y - 40, 0.9, 800);
  w.rings.push({ x: p.x, y: p.y, r: 40, t: -700, col: HSOUL.col }, { x: p.x, y: p.y, r: 24, t: -780, col: '#ffffff' });
  w.shake = Math.max(w.shake || 0, 3);
}

// ---- the drop: now and then, the Hollow Sage leaves his soul behind (a tenth of full clears, 4% of the rest)
{ const ok = raidReward; raidReward = (game, w, R) => {
  const s = raidState(game.profile)[R.id], full = !s || s.day !== dayNo(); ok(game, w, R);
  if (R.id !== 'sage' || hsOwned(game.profile, 'dark') || Math.random() >= (full ? HSOUL.drop : HSOUL.dropAgain)) return;
  game.pickup({ kind: 'card', item: makeHollowCard(), force: true });
  game.toast('Something stays behind where Velmoth fell: the FALLEN GODDESS, a card with no rank. It grows with every kill.', HSOUL.col);
  if (w.player) hsoulRise(w, w.player, 1); game.save();
}; }

// ---- Hollow Eclipse (raids.js raidSkill hands the Soul's cast here): the more levels, the more of it wakes
//  1+ a hex sigil under the foe, three shadow Sages and a burst of night from each, then the void implodes
//  3+ a gravity well drags the foes together first     5+ three void rifts tear open round them
//  7+ a ring of shadow spikes                          8+ shadow tendrils seize every foe close by
//  10 time stops: a clock face shatters before it all begins
function hollowSoulCast(world, a, sp, base, opts, tp) {
  const HL = !!sp.hholy, K = n => (HL && n !== 'time' ? 'hh_' : 'hv_') + n;   // (the Holy Goddess casts the same steps in light: hh_ effects, no shadow Sages)
  const L = sp.hlv || 1, col = sp.hholy ? '#ffe28a' : HSOUL.col, pre = L >= 10 ? 650 : 0;
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  world.spellName = { str: `${HL ? 'RADIANT' : 'HOLLOW'} ECLIPSE · LV ${L}`, col: HL ? '#ffe28a' : col, t: 2000, team: a.team, big: true };
  if (L >= 10) { fx(K('time'), tp.x, tp.y - 20, 1.1, 0); world.timers.push({ t: 520, fn: () => { world.flash = { t: 0, dur: 260, col: '#e8dcff' }; } }); }
  fx(K('circle'), a.x, a.y + 4, 0.8, pre); fx(K('sigil'), tp.x, tp.y, 1 + L * 0.04, pre + 80);
  if (L >= 3) {
    fx(K('well'), tp.x, tp.y, 1 + L * 0.05, pre + 200);
    const pull = enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 110 + L * 6);
    world.timers.push({ t: pre + 600, fn: () => { for (const o of pull) if (!o.dead && !o.heavy) { o.x += (tp.x - o.x) * 0.45; o.y += (tp.y - o.y) * 0.45; } } });
  }
  for (let k = 0; k < 3; k++) {   // the three shadow Sages, each with its burst of night
    const an = k / 3 * Math.PI * 2 - Math.PI / 2, dx = Math.cos(an) * 50, dy = Math.sin(an) * 30, dl = pre + 250 + k * 200;
    if (!HL) world.summons.push({ sp: 'rz056', x: tp.x + dx, y: tp.y + dy, dir: dirTo(-dx || 1, -dy || 0), t: -dl + 100, dur: 1100 - k * 100, pal: 0, team: a.team, glow: true, scale: 1.1 });
    fx(K('burst'), tp.x + dx * 0.3, tp.y + dy * 0.3, 0.9 + L * 0.03, dl + 180);
    strike(world, a, tp.x, tp.y, 34, dl + 240, opts({ base: base * 0.4, pop: 150 }));
  }
  if (L >= 5) for (let k = 0; k < 3; k++) {
    const an = k / 3 * Math.PI * 2 + 0.5, x = tp.x + Math.cos(an) * 62, y = tp.y + Math.sin(an) * 36, dl = pre + 450 + k * 120;
    fx(K('rift'), x, y, 0.9, dl); strike(world, a, x, y, 26, dl + 200, opts({ base: base * 0.3, pop: 120 }));
  }
  if (L >= 7) for (let k = 0; k < 6; k++) {
    const an = k / 6 * Math.PI * 2, x = tp.x + Math.cos(an) * 46, y = tp.y + Math.sin(an) * 28;
    fx(K('spikes'), x, y + 6, 0.8, pre + 900 + k * 40);
  }
  if (L >= 7) strike(world, a, tp.x, tp.y, 70, pre + 1000, opts({ base: base * 0.5, launch: 220, pop: 180 }));
  if (L >= 8) for (const o of enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 140).slice(0, 6)) {
    fx(K('tendrils'), o.x, o.y + 4, 0.9, pre + 820); strike(world, a, o.x, o.y, 20, pre + 1000, opts({ base: base * 0.3, status: true }));
  }
  const fin = pre + 1150;   // the finale: the void folds in on the foe
  fx(K('implode'), tp.x, tp.y - 6, 0.85 + L * 0.05, fin);
  world.timers.push({ t: fin + 120, fn: () => { world.shake = Math.max(world.shake || 0, 3 + Math.min(4, L * 0.4)); world.rings.push({ x: tp.x, y: tp.y, r: 70 + L * 6, t: 0, col }, { x: tp.x, y: tp.y, r: 44 + L * 3, t: -80, col: '#ffffff' }); } });
  strike(world, a, tp.x, tp.y, 70 + L * 5, fin + 200, opts({ base: base * (1 + L * 0.08), pop: 220, status: true }));
  world.timers.push({ t: fin + 300, fn: () => { if (!a.dead && a.maxMp) a.mp = Math.min(a.maxMp, (a.mp || 0) + Math.round(a.maxMp * (0.1 + L * 0.01))); } });
  return true;
}

// ---- THE LEVEL CARD'S OWN LOOK (2026-11-26, the user: "a different layout/look, same frame/card, a colour scheme that
// gives the feel it can infinitely level up"). Its own frame at every level (Gemini's ouroboros card, below), and inside: a tunnel of rings falling away to a bright vanishing point behind
// Velmoth, an infinity mark in place of the element gem, LEVEL n on the rank strip, and a new effect box: the kill bar to
// the next level and the ladder of what each level woke, running off into the infinity mark. Still images, like every card.
const HS_LOOK = { void: '#0e0820', deep: '#26104c', mid: '#6a3cc8', glow: '#b48cff', cyan: '#7fe8ff', pink: '#ff9ae6', gold: '#ffd860', hue: 265 };
// the HOLY colours (Gemini's gold-and-pearl card with wings and clouds, 2026-11-26): a level card with c.hl.theme 'holy'
const HS_HOLY = { void: '#5a4418', deep: '#b8903c', mid: '#e0b850', glow: '#fff0b0', cyan: '#bfe6ff', pink: '#ffe0f4', gold: '#ffd860', hue: 45 };
const HS_PALS = {};
const hsPal = c => HS_PALS[hsTheme(c)] || (hsTheme(c) === 'holy' ? HS_HOLY : HS_LOOK);
const HS_LADDER = [[1, 'Sigil and Sages'], [3, 'Gravity well'], [5, 'Void rifts'], [7, 'Shadow spikes'], [8, 'Shadow tendrils'], [10, 'Time stops']];
const HS_LADDERS = {};
const hsLadder = c => HS_LADDERS[hsTheme(c)] || HS_LADDER;
// the infinity mark: a lemniscate, drawn (fonts differ on the glyph)
function hsInfinity(x, y, r, lw, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, d = 1 + Math.sin(a) ** 2, px = x + r * Math.cos(a) / d, py = y + r * Math.sin(a) * Math.cos(a) / d * 1.25; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.stroke(); ctx.restore();
}
// THE ORB'S INFINITY (2026-11-26, the user: "the infinity symbol doesn't match the card's look, isn't blending well and some
// aren't centred"). Drawn as pixel art at the frame's own pixel size (F.grid frame units per art pixel), about 60% of the orb's
// inner width, centred on the orb as measured from the art, in the card's own inks (HS_INK, like its name): a light top row,
// the main tone, a darker bottom row, and a one-pixel outline in the card's dark.
const HS_INF = ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'];
// (2026-11-26, the user: "the infinity symbol and level aren't smoothly aligned or sized"): every block snaps to whole screen
// pixels, centred on the orb's own pixel; an orb too small for the 9x5 shape (a tiny card) gets a 5x3 one. hsInfGeom gives the
// shape, its block size and where it sits, so the small card's level can sit on the same line at the same height.
const HS_INF_S = ['.#.#.', '#.#.#', '.#.#.'];
// (2026-12-05, the user: "the infinity symbols aren't centred and aren't fitting in the circle frame in some of them", then BUILD IT)
// Each frame's round opening, measured from its own art (a circle fitted to the ring's inner edge on 96 rays): its centre and
// inner radius in the frame's units. F.orb was set by hand and was up to 1.5 art pixels off, with radii from 0.8 to 1.25 of the
// real opening, so the same rule gave a different look on every card. The Heart's frame shares the Star's opening.
const HS_HOLE = {
  'assets/card_frame_pixel.png': [110.2, 13.1, 7.7], 'assets/mini_frame_pixel.png': [13.1, 11.6, 7.5],
  'assets/card_frame_holy_pixel.png': [742.7, 82.4, 52.2], 'assets/mini_frame_holy_pixel.png': [93.6, 84.2, 56.4],
  'assets/card_frame_thanks_pixel.png': [745.6, 88.2, 53.2], 'assets/mini_frame_thanks_pixel.png': [94.9, 84.8, 56.8],
  'assets/card_frame_star_pixel.png': [746.3, 85.5, 46.2, 1], 'assets/mini_frame_star_pixel.png': [87.4, 86.3, 46.5, 1],
  'assets/card_frame_heart_pixel.png': [746.6, 85.4, 46.2, 1], 'assets/mini_frame_heart_pixel.png': [87.4, 86.4, 46.4, 1],
  'assets/card_frame_moon_pixel.png': [753.3, 83.8, 55.2, 1], 'assets/mini_frame_moon_pixel.png': [87, 85.9, 56.5, 1],
  'assets/card_frame_portrait_pixel.png': [717.5, 83.5, 24.4], 'assets/mini_frame_portrait_pixel.png': [86.6, 85.9, 25.4],
  'assets/card_frame_armoury_pixel.png': [524.8, 52.4, 37.3], 'assets/mini_frame_armoury_pixel.png': [63.5, 58.2, 40.4],
  'assets/card_frame_chain_pixel.png': [525.6, 56, 41.2, 1], 'assets/mini_frame_chain_pixel.png': [64.5, 58.2, 41.4, 1] };
// ONE RULE for every card: the ∞ is HS_INF_W of the opening's width (with its outline where that shows), its blocks are whole
// DEVICE pixels (the canvas runs at the screen's own resolution, so a block is no longer 3 screen pixels at a time) and it is
// centred on the opening's exact middle. A frame not in HS_HOLE falls back to F.orb.
const HS_INF_W = 0.6;
// The outline counts in the ∞'s width only where it can be seen (HS_HOLE's 4th value, 1): on the gold, purple and Armoury cards
// the dark outline melts into the dark opening, while the Moon's and Chain's dark red on navy and the Star's and Heart's dark
// outline on pale glass stand out, so there the rule measures the ∞ with its outline (checked side by side, 2026-12-05).
function hsInfGeom(F, x, y, k) {
  // (while a card turns over, the canvas is squeezed sideways: then the ∞ is drawn in the canvas's own units, unsnapped)
  const [ox, oy, orr] = HS_HOLE[F.src] || F.orb, T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0;
  const T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a;
  const cxD = (x + ox * k) * s + T.e, cyD = (y + oy * k) * s + T.f, dD = 2 * orr * k * s;
  // (the block size nearest the rule, of the two whole sizes around it, as long as the ∞ with its outline stays inside the ring)
  const u = (HS_HOLE[F.src] || [])[3] ? 11 : 9, t = dD * HS_INF_W / u;
  let pat = HS_INF, P = dev ? [Math.floor(t), Math.ceil(t)].filter(p => p >= 1 && 11 * p <= dD * 0.95).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0] || 1 : t;
  if (11 * P > dD * 0.95) pat = HS_INF_S;
  const cw = pat[0].length, ch = pat.length, rd = v => dev ? Math.round(v) : v, x0D = rd(cxD - cw * P / 2), y0D = rd(cyD - ch * P / 2);
  // (device pixels for the drawing; cy and h in the canvas's own units, for the small card's level that sits on the ∞'s line)
  return { pat, P, cw, ch, x0D, y0D, dev, cx: (x0D + cw * P / 2 - T.e) / s, cy: (y0D + ch * P / 2 - T.f) / s, h: ch * P / s };
}
function hsOrbInf(F, x, y, k, c) {
  const G = hsInfGeom(F, x, y, k), { pat, P, cw, ch, x0D: x0, y0D: y0 } = G, ink = hsInk(c), on = (i, j) => j >= 0 && j < ch && pat[j][i] === '#';
  ctx.save(); if (G.dev) ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = ink.line;
  for (let j = -1; j <= ch; j++) for (let i = -1; i <= cw; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) ctx.fillRect(x0 + i * P, y0 + j * P, P, P);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (on(i, j)) { ctx.fillStyle = !on(i, j - 1) && j < ch / 2 - 0.5 ? ink.top : !on(i, j + 1) && j > ch / 2 ? shade(ink.mid, -0.22) : ink.mid; ctx.fillRect(x0 + i * P, y0 + j * P, P, P); }
  ctx.restore(); return G;
}
// a seeded random, so the stars never move between draws
const hsRng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// the endless tunnel behind the portrait: rings shrinking toward a white-hot vanishing point, the hue walking violet,
// blue and pink, and a scatter of stars
function hsTunnel(ax, ay, aw, ah, round, P = HS_LOOK, g2 = ctx) {
  const cx = ax + aw / 2, cy = ay + ah * 0.4, R = Math.hypot(aw, ah) * 0.6;
  const g = g2.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.05, P.cyan); g.addColorStop(0.16, P.glow); g.addColorStop(0.42, P.deep); g.addColorStop(1, P.void);
  g2.fillStyle = g; g2.fillRect(ax, ay, aw, ah);
  for (let i = 9; i >= 0; i--) {
    const s = Math.pow(0.74, i), rw = aw * 1.15 * s, rh = ah * 1.1 * s, hue = P.hue + Math.sin(i * 0.9) * (P.hue > 200 ? 40 : 14) + i * (P.hue > 200 ? 6 : 2);
    g2.strokeStyle = `hsla(${hue},90%,${62 + i * 3}%,${0.18 + (9 - i) * 0.05})`; g2.lineWidth = Math.max(0.5, 2.2 * s + 0.4);
    rrect(g2, cx - rw / 2, cy - rh / 2, rw, rh, Math.max(1, (round || 10) * s)); g2.stroke();
  }
  const r = hsRng(56), st = Math.max(0.6, aw / 90);
  for (let i = 0; i < 26; i++) { const sx = ax + r() * aw, sy = ay + r() * ah, b = r(), z = st * (b > 0.85 ? 1.6 : 1); g2.fillStyle = b > 0.8 ? '#ffffff' : b > 0.5 ? P.cyan : P.pink; g2.globalAlpha = 0.35 + b * 0.5; g2.fillRect(sx, sy, z, z); }
  g2.globalAlpha = 1;
}
// (grid: frame units per art pixel, for the pixel layer below; orb: the gem's dark middle, measured off the art, 2026-11-26)
// the frames. DARK: Gemini's PIXEL-ART ouroboros cards (2026-11-26, the painted ones "looked way too AI"), kept as drawn
// by tools/cut_pixel_frames.py; their windows are measured in the art's grid pixels (124 x 188 big, 118 x 158 small). HOLY:
// its pixel-art pair, measured in the pictures' own pixels (below).
// ladder: where the level list goes (cols to a row; the "for ever" line under it); blurb: the short line and the passive.
const HSF_PIX = { src: 'assets/card_frame_pixel.png', W: 124, H: 188, grid: 1, pixel: true, name: [5.6, 5.2, 99.2, 20.5], orb: [110.2, 13, 7.7], plaque: [84, 27, 119, 39],
  port: [40.5, 65.5, 26], spell: [5, 106, 119, 116], track: [7, 120, 118, 125], blurb: [6, 128, 119, 142], ladder: [6, 143, 80, 185], cols: 1,
  pow: [83, 146, 99, 164], mp: [102, 146, 118, 164], cd: [83, 167, 118, 183], ink: '#f4ecff', soft: '#c8b8e8' };
// HOLY: Gemini's pixel-art holy cards (a gold rune ring, clouds, the stair up to the gates; kept as drawn, cut by
// tools/cut_pixel_frames.py), measured in their pictures' own pixels. runes: the ring's glyphs (tools/holy_runes.py)
const HSF_HOLY = { src: 'assets/card_frame_holy_pixel.png', W: 835, H: 1263, grid: 6.577, pixel: true, runes: 'card_frame_holy_pixel', name: [38, 36, 668, 134], orb: [742.2, 82.5, 51.2],
  plaque: [565, 175, 800, 260], port: [290, 427, 164], spell: [25, 708, 817, 767], track: [40, 805, 795, 828], blurb: [40, 845, 820, 950], ladder: [40, 955, 520, 1240], cols: 1,
  pow: [558, 983, 675, 1092], mp: [688, 983, 805, 1092], cd: [558, 1108, 805, 1225], ink: '#f4ecff', soft: '#d8d0f0' };
// small cards: name (a rect), bar (where the kill bar goes: a rect, or the third cell), cells (power, MP, then the
// passive or the bar, then the cooldown)
const HSM_PIX = { src: 'assets/mini_frame_pixel.png', W: 118, H: 158, grid: 1, pixel: true, orb: [13.2, 11.5, 7.5], tag: [90, 4, 113, 17], port: [58, 50.5, 24, 24],
  name: [26, 4, 83, 18], bar: [6, 88, 112, 95], cells: [[5, 101, 56, 125], [62, 101, 112, 125], [5, 129, 56, 152], [62, 129, 112, 152]], badge: [93, 75] };
const HSM_HOLY = { src: 'assets/mini_frame_holy_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [93.8, 84.3, 55.4], tag: [667, 25, 850, 142], port: [439, 380, 179, 179],
  name: [20, 655, 858, 708], cells: [[30, 745, 430, 933], [450, 745, 853, 933], [30, 955, 430, 1150], [450, 955, 853, 1150]], badge: [700, 560] };
// each kind's own frames (a kind with none uses the holy pair if gold, else the dark pair): the Thank You card's are in thankyou.js
const HS_FRAMES = {};
const hsFrameBig = c => (HS_FRAMES[hsTheme(c)] || {}).big || (hsPal(c) === HS_HOLY ? HSF_HOLY : HSF_PIX);
const hsFrameMini = c => (HS_FRAMES[hsTheme(c)] || {}).mini || (hsPal(c) === HS_HOLY ? HSM_HOLY : HSM_PIX);
// THE GODDESS IN THE PORTRAIT (2026-11-26, the user: "I want the hero in the centre to be an evil goddess form and a holy"):
// the dark card shows the goddess fallen (Seraphine's sprite, goddess.js, recoloured: her white robe and wings into
// violet-black, her gold into crimson, her skin pale and cold), the holy card the goddess in her own white and gold
// (goddessBank 8, Hikari, who keeps Seraphine's colours).
let HS_EVIL = null;
function hsEvilBank() {
  if (HS_EVIL) return HS_EVIL;
  const B = D.npcs[GODDESS_ART]; if (!B) return null;
  const im = img(B.imgs ? B.imgs[0] : B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const [h, s2, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); let H, S, Lt;
    if ((h < 38 || h > 330) && l > 0.55 && s2 > 0.15) { H = 260; S = 0.12; Lt = l * 0.92; }   // (skin, pinkish to peach: pale, a little cold)
    else if (h >= 24 && h < 70 && s2 > 0.3) { H = 345; S = 0.7; Lt = 0.08 + l * 0.32; }   // (gold hair and trim: a deep dark wine, so her pale face shows)
    else if (l > 0.62 || s2 <= 0.3 || (h >= 170 && h < 300)) { H = 272; S = 0.5; Lt = 0.12 + l * 0.38; }   // (the pale lavender robe, wings and hat: violet-black, light enough to stand off the dark window)
    else { H = 345; S = Math.min(1, s2 * 1.1); Lt = l * 0.55; }   // (any other colour, her lips and cheeks: a darker crimson)
    const [r, gg, b] = hsl2rgb(H, S, Lt); px[i] = r; px[i + 1] = gg; px[i + 2] = b;
  }
  g.putImageData(d, 0, 0);
  return (HS_EVIL = { canvas: c, frames: B.frames, anims: B.anims });
}
// the goddess standing in the portrait window (centred, about two thirds of its height); false if her picture is not ready
function hsGoddess(holy, cx, cy, rx, ry, now) {
  const B = holy ? (typeof goddessBank === 'function' && goddessBank(8)) : hsEvilBank(); if (!B) return false;
  const seq = (B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length))) || [], e = seqFrame(seq, now, true); if (!e) return false;
  const r = B.frames[e[0]]; if (!r) return false;
  const sc = ry * 1.45 / r[3], sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(cx - r[2] * sc / 2), Math.round(cy - r[3] * sc / 2 + ry * 0.04), r[2] * sc, r[3] * sc);
  ctx.imageSmoothingEnabled = sm; return true;
}
// the portrait: the pixel card keeps Gemini's plain night (its dark blue, a few square stars); the holy one has the tunnel
function hsPortrait(F, P, cx, cy, rx, ry, k, now, c) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (F.pixel) {   // the pixel card keeps Gemini's plain night in the window: its own dark blue and a few square stars
    ctx.fillStyle = '#18173a'; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    const r = hsRng(77); for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = 0.45 + r() * 0.5, b = r(); ctx.fillStyle = b > 0.6 ? '#7fe8ff' : b > 0.3 ? '#ff7ad8' : '#ffffff'; ctx.fillRect(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d * 0.9), Math.max(1, k), Math.max(1, k)); }
  } else hsTunnel(cx - rx, cy - ry, rx * 2, ry * 2, rx, P);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 0.45, ry * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  if (HS_SPECIES[hsTheme(c)] || !hsGoddess(P === HS_HOLY, cx, cy, rx, ry, now)) monsterPreview(c.sp, cx - rx * 0.82, cy - ry * 0.8, rx * 1.64, ry * 1.5, 9, now, 'idle', 3);   // (Velmoth, until her picture loads)
  ctx.restore();
}
function hsFrameImg(F, im, x, y, w, h, glow, sel) {
  // (the pixel card is Gemini's full picture: drawn smooth so its pixels shrink evenly, and with no glow round it)
  ctx.save(); if (!F.pixel || sel) { ctx.shadowColor = sel ? 'rgba(255,255,255,0.9)' : glow; ctx.shadowBlur = (sel ? 8 : 6) * RES; }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, x, y, w, h); ctx.restore();
}
// THE RUNES GLOW one at a time, going slowly round the ring (the user), and only on the big card, when it is being looked at;
// the small cards stay still like every card. Each glyph is lifted from its own picture (assets/<card>_runes.png) and laid
// over itself with added light and a soft halo, fading in and out over HS_RUNE.ms.
const HS_RUNE = { ms: 1700, glow: '#fff3b0' };
function hsRunes(F, x, y, k, u) {
  const R = window.HOLY_RUNES && HOLY_RUNES[F.runes], im = R && img(`assets/${F.runes}_runes.png`); if (!R || !im || !im.complete || !im.naturalWidth) return;
  hsRingWave(R, im, x, y, k, u, HS_WAVE.kinds[(F.runes.match(/star|moon|thanks|holy/) || ['holy'])[0]]);
}
// THE FLOWING WAVE (2026-11-26, the user on the star and moon rings: "doesn't seem smooth, just looks like a ball of light going
// around", then "do that to the other level cards"). No round halo: only the pieces themselves light (a rune, a star, the
// constellation lines, a moon), with a faint glow hugging their shape. A crest of light moves round the ring, about three pieces
// lit at once (the one ahead brightening, the one behind dimming), easing in and out, one piece every K.ms.
// over: pale pieces on a pale band (the star's silver, the Thank You card's gold) are drawn over it with their glow, plus a
// little added light; the others (the holy card's navy band, the moons) are added as light.
const HS_WAVE = { span: 1.5, kinds: {
  holy: { ms: 1900, peak: 0.85, glow: '#fff3b0', blur: 5, over: false },
  thanks: { ms: 1900, peak: 0.9, glow: '#fff8e0', blur: 7, over: true },
  star: { ms: 2400, peak: 0.85, glow: '#bfe8ff', blur: 7, over: true },
  moon: { ms: 2400, peak: 0.8, glow: '#bfe8ff', blur: 4, over: false } } };
function hsRingWave(R, im, x, y, k, u, K) {
  const n = R.glyphs.length, pos = performance.now() / K.ms % n;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.shadowColor = K.glow; ctx.shadowBlur = K.blur * u * RES;
  R.glyphs.forEach((g, j) => {
    let d = j - pos; d -= Math.round(d / n) * n;
    if (Math.abs(d) >= HS_WAVE.span) return;
    const c = Math.cos(Math.PI / 2 * d / HS_WAVE.span), a = K.peak * c * c, [bx0, by0, bx1, by1] = g.box, dx = x + bx0 * k, dy = y + by0 * k, dw = (bx1 - bx0) * k, dh = (by1 - by0) * k;
    ctx.globalCompositeOperation = K.over ? 'source-over' : 'lighter'; ctx.globalAlpha = a; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh);
    if (K.over) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.35; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh); }
  });
  ctx.restore();
}
// ---- THE PIXEL LAYER (2026-11-26, the user: "the details and layout of them and the gauge look bad; the gauge should match
// the card's aesthetic"). Every word, the gauge and the stat icons are drawn on a small canvas at the art's own pixel size
// (F.grid: frame units per art pixel; ls: layer pixels per art pixel), blown up over the card with hard edges; the words go
// on top in the game's own lettering (hsReplay). Two inks only (cream and gold). Kept per card state, so it is drawn once, not every frame.
const HSX = { cream: '#f4ead2', gold: '#ffd24a', dim: '#5a5478', shade: '#0a0816',
  dark: { hi: '#e0ccff', mid: '#9a6cf0', lo: '#5a34b0' }, holy: { hi: '#fff4a8', mid: '#ffcc33', lo: '#b8800c' }, empty: { top: '#2a2650', mid: '#15132e' } };
// tiny pixel icons, one character per art pixel (. clear, # main, + light, - dark)
const HS_ICON = {
  sword: ['.....+#', '....+#.', '.-.+#..', '..##...', '..-#...', '.#..-..', '#......'],
  drop:  ['..+..', '..#..', '.+##.', '.###.', '#+###', '####-', '.###.'],
  glass: ['#####', '.+#-.', '..#..', '..+..', '.-#+.', '.###.', '#####'],
  inf:   ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'],
  dia:   ['..#..', '.#+#.', '#+##-', '.#-#.', '..#..'] };
const HS_ICON_COL = { sword: ['#f0e6c8', '#ffffff', '#8a8070'], drop: ['#5ab8ff', '#cfeeff', '#2a6ab0'], glass: ['#ffd24a', '#fff4a8', '#b8800c'], inf: ['#7fe8ff', '#ffffff', '#2a8aa8'] };
function hsIcon(g, name, x, y, ls, cols) {
  const [m, l, d] = cols || HS_ICON_COL[name]; HS_ICON[name].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return; g.fillStyle = ch === '+' ? l : ch === '-' ? d : m; g.fillRect(Math.round(x + i * ls), Math.round(y + j * ls), ls, ls); }));
}
// WORDS (2026-11-26, the user: the pixel font "doesn't look like the other in-game cards"): the layer no longer draws
// letters. hsPxText records each word (where it goes, in layer pixels, its ink, alignment and room), the layer keeps the
// list, and hsReplay draws them on the card in the game's own lettering after the layer is laid down: the name in the
// card-title metal like every card (NAME_METAL 8, white into gold), the rest in the game's text, at the size the pixel
// letters had (never under 7). HS_SC: screen pixels per layer pixel for the layer being built.
let HS_SC = 1;
const hsSize = gs => Math.max(7, 7 * gs * HS_SC * 1.2);
const hsTW = (g, str, gs) => ctw(str, hsSize(gs)) / HS_SC;
function hsPxText(g, str, x, y, gs, col, align = 'left', maxW = 0) {
  const size = maxW ? fitSize(str, maxW * HS_SC, hsSize(gs), 5) : hsSize(gs);
  (g.hsTexts = g.hsTexts || []).push({ str, x, y, col, size, align, maxW: maxW * HS_SC });
  return ctw(str, size) / HS_SC;
}
// LEVEL-CARD NAMES (2026-11-26, the user: the name's "text and font size don't match the border", "names are too tiny and not
// centred", "make sure it blends well with the card"). The name is sized from its own bar (letters 0.68 of its height), centred
// both ways in it, and drawn in inks taken from that card's frame (HS_INK: a light top, the main tone, and an outline in the
// bar's darkest colour). A long name first tightens its spacing, may shrink to 85%, and past that the card's short name is used.
const HS_INK = {
  dark: { top: '#fff4ff', mid: '#d6bcff', line: '#14062a' }, twilight: { top: '#fff4ff', mid: '#e8c8ff', line: '#14062a' },
  holy: { top: '#fffbe6', mid: '#ffd24a', line: '#3a2406' }, thanks: { top: '#fff6dc', mid: '#ffcf6a', line: '#3e0a12' },
  star: { top: '#ffffff', mid: '#cfe6ff', line: '#101a40' }, moon: { top: '#ffffff', mid: '#c8ccda', line: '#34080f' } };
const hsInk = c => HS_INK[hsTheme(c)] || HS_INK.dark;
function hsNameFit(str, short, bw, bh) {
  // (NATIVE RESOLUTION 2026-11-28: letter spacing in RES_LOOK units, the 2x it was tuned at, so the title fits the same at any RES)
  const fs0 = bh * 0.68, room = bw - bh * 0.5, W = (s, fs, sp) => { ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; };
  for (const s of [str, short].filter(Boolean)) for (const [k, sp] of [[1, 0.06], [1, 0.02], [0.93, 0.02], [0.85, 0.02]]) { const w = W(s, fs0 * k, sp); if (w <= room) return { str: s, fs: fs0 * k, sp, w }; }
  const s = short || str; let fs = fs0 * 0.85; while (fs > 4 && W(s, fs, 0.02) > room) fs -= 0.25; return { str: s, fs, sp: 0.02, w: W(s, fs, 0.02) };
}
function hsNameText(str, cx, cy, fs, sp, ink) {
  ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const y = cy + fs * 0.05;
  ctx.globalAlpha = 0.55; ctx.fillStyle = ink.line; ctx.fillText(str, cx + fs * 0.05, y + fs * 0.09); ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1, fs * 0.2); ctx.strokeStyle = ink.line; ctx.strokeText(str, cx, y);
  const g = ctx.createLinearGradient(0, y - fs * 0.45, 0, y + fs * 0.45); g.addColorStop(0, ink.top); g.addColorStop(0.5, ink.mid); g.addColorStop(1, shade(ink.mid, -0.12));
  ctx.fillStyle = g; ctx.fillText(str, cx, y); ctx.restore();
}
// a soft dark shade behind words laid over bright art (the holy banner's cloud): no edge, just enough to read them
function hsSoftShade(cx, cy, rw, rh) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, rh / rw); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
  g.addColorStop(0, 'rgba(14,10,34,0.78)'); g.addColorStop(0.6, 'rgba(14,10,34,0.5)'); g.addColorStop(1, 'rgba(14,10,34,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function hsReplay(L, x, y, sc) {
  for (const t of L.texts || []) {
    const px = x + t.x * sc, py = y + t.y * sc;
    if (t.shade && t.col !== 'HSNAME') hsSoftShade(px, py, Math.min(t.maxW || 999, ctw(t.str, t.size)) * 0.62 + 8, t.size * 0.95);
    if (t.col === 'HSNAME') { const sz = hsNameFit(t.str, t.short, t.bw * sc, t.bh * sc); if (t.shade) hsSoftShade(px, py, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, px, py, sz.fs, sz.sp, t.ink); }
    else if (t.col === 'NAME') cardNameText(t.str, px, py, t.maxW || 999, t.size / 1.1, 8, 0);
    else ct(t.str, px, py, t.col, t.size, t.align);
  }
}
// the gauge: square blocks in the gold track, each with a light top row and a dark bottom row, empty ones in the panel's blue
// THE KILLS BAR (2026-12-05, the user: "is the exp bar for level card not centered for the exp bar frame", then BUILD IT). The
// inside of each big frame's bar, measured from its art (the dark trough between the bar's light top line and its lower line):
// [left, top, right, bottom] in the frame's units. The old track boxes were typed by eye: the Armoury's sat on the rim above
// the bar, the Star/Moon/Holy/Thanks ones took in part of the top line, and the Chain's thin bar rounded its blocks down
// onto the lower line. The blocks are now drawn on the screen in whole device pixels, centred both ways in the measured inside,
// with the same share of margin on every card (DESIGN.md: RULE, place things inside frame art from measured pixels).
const HS_BAR = {
  'assets/card_frame_pixel.png': [6.7, 120.9, 116.9, 122.9], 'assets/card_frame_holy_pixel.png': [44, 809.5, 792, 828],
  'assets/card_frame_thanks_pixel.png': [39, 822, 796, 841], 'assets/card_frame_star_pixel.png': [33, 824.5, 799, 842.5],
  'assets/card_frame_heart_pixel.png': [33, 824.5, 799, 842.5], 'assets/card_frame_moon_pixel.png': [36, 826.5, 805, 845.5],
  'assets/card_frame_portrait_pixel.png': [226, 766, 568, 782], 'assets/card_frame_armoury_pixel.png': [23, 574.5, 561, 587.5],
  'assets/card_frame_chain_pixel.png': [45, 575.5, 539, 588.5] };
function hsBarDraw(F, x, y, k, f, pal) {
  const B = HS_BAR[F.src]; if (!B) return;
  // (while a card turns over the canvas is squeezed sideways: then it is drawn in the canvas's own units, unsnapped)
  const T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0, T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a, rd = v => dev ? Math.round(v) : v;
  const X0 = (x + B[0] * k) * s + T.e, X1 = (x + B[2] * k) * s + T.e, Y0 = (y + B[1] * k) * s + T.f, Y1 = (y + B[3] * k) * s + T.f;
  const art = F.grid * k * s, Hd = Y1 - Y0, m = Math.max(1, rd(Hd * 0.2)), bh = Math.max(2, rd(Hd - 2 * m)), by = rd((Y0 + Y1) / 2 - bh / 2);
  const bw = Math.max(3, rd(art * 4)), gap = Math.max(1, rd(art)), mx = Math.max(m, rd(art)), W = X1 - X0 - 2 * mx;
  const n = Math.max(4, Math.floor((W + gap) / (bw + gap))), bx0 = rd(X0 + (X1 - X0 - (n * (bw + gap) - gap)) / 2), on = Math.round(Math.min(1, f) * n), row = Math.max(1, rd(bh * 0.2));
  ctx.save(); if (dev) ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const bx = bx0 + i * (bw + gap), C = i < on ? pal : null;
    ctx.fillStyle = C ? C.mid : HSX.empty.mid; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = C ? C.hi : HSX.empty.top; ctx.fillRect(bx, by, bw, row);
    if (C) { ctx.fillStyle = C.lo; ctx.fillRect(bx, by + bh - row, bw, row); }
  }
  ctx.restore();
}
function hsPxGauge(g, x, y, w, h, f, pal, ls) {
  const bw = 4 * ls, gap = ls, n = Math.max(4, Math.floor((w + gap) / (bw + gap))), x0 = Math.round(x + (w - (n * (bw + gap) - gap)) / 2), on = Math.round(f * n);
  for (let i = 0; i < n; i++) {
    const bx = x0 + i * (bw + gap), C = i < on ? pal : null;
    g.fillStyle = C ? C.mid : HSX.empty.mid; g.fillRect(bx, y, bw, h);
    g.fillStyle = C ? C.hi : HSX.empty.top; g.fillRect(bx, y, bw, ls);
    if (C) { g.fillStyle = C.lo; g.fillRect(bx, y + h - ls, bw, ls); }
  }
}
const HS_LAYER = new Map();
function hsLayer(key, w, h, draw) {
  let L = HS_LAYER.get(key); if (L) return L;
  if (HS_LAYER.size > 40) HS_LAYER.clear();
  L = document.createElement('canvas'); L.width = w; L.height = h; const g = L.getContext('2d'); g.imageSmoothingEnabled = false; g.hsTexts = []; draw(g); L.texts = g.hsTexts; HS_LAYER.set(key, L); return L;
}
function hsBlitLayer(L, x, y, w, h) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(L, x, y, w, h); ctx.imageSmoothingEnabled = sm; hsReplay(L, x, y, w / L.width); }
// the big card's layer
function hsLayerBig(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['big', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.bare ? 1 : 0, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  // text sizes: gb (headings: one art pixel per font pixel) and gm (the rest, two thirds of that), never mixed by shrinking
  const gb = ls, gm = Math.max(1, Math.round(ls * 2 / 3));
  return hsLayer(key, aw * ls, ah * ls, g => {
    if (opt.bare) return;
    const T = (str, r, col, size, align = 'center') => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, align === 'center' ? (x0 + x1) / 2 : align === 'right' ? x1 - 2 * ls : x0 + 2 * ls, (y0 + y1) / 2, size * ls, col, align, x1 - x0 - 4 * ls); };
    { const [x0, y0, x1, y1] = R(F.name);   // the name: sized and centred in its own bar, in the card's own inks (hsNameText)
      (g.hsTexts = g.hsTexts || []).push({ str: cardName(c), short: HS_SHORT[hsTheme(c)] || '', x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0, shade: holy }); }
    T(`LV ${L}`, F.plaque, HSX.cream, gb / ls);
    T(`${sp.name} · ${ELEMENTS[sp.el].name}`, F.spell, HSX.cream, gm / ls);
    // (a frame whose bar was measured, HS_BAR, gets its blocks from hsBarDraw on the screen instead, centred in device pixels)
    if (!HS_BAR[F.src]) { const [x0, y0, x1, y1] = R(F.track); hsPxGauge(g, x0 + ls, y0 + ls, x1 - x0 - 2 * ls, Math.max(2 * ls, y1 - y0 - 2 * ls), Math.min(1, Hk / need), pal, ls); }
    // the panel: the count, the heading, the six powers as diamonds, the next power, the passive, and "for ever"
    const [bx0, by0, bx1] = R(F.blurb), [lx0, , lx1, ly1] = R(F.ladder), mid = (bx0 + bx1) / 2, lmid = (lx0 + lx1) / 2, rows = 6, step = (ly1 - by0) / (rows + 0.4);
    let yy = by0 + step * 0.55;
    hsPxText(g, `${Hk} / ${need} kills`, mid, yy, gm, HSX.cream, 'center'); yy += step;
    hsPxText(g, `LV ${L}  >  LV ${L + 1}`, lmid, yy, gb, HSX.gold, 'center', lx1 - lx0); yy += step;
    { const LAD = hsLadder(c), n = LAD.length, dw = 5 * ls, gap = 3 * ls, x0 = Math.round(lmid - (n * (dw + gap) - gap) / 2);
      LAD.forEach(([lv], i) => hsIcon(g, 'dia', x0 + i * (dw + gap), yy - dw / 2, ls, L >= lv ? [pal.mid, pal.hi, pal.lo] : [HSX.dim, '#7a7498', '#3a3458'])); }
    yy += step;
    const next = hsLadder(c).find(([lv]) => lv > L), pv = cardPassives(c)[0];
    hsPxText(g, hsTheme(c) === 'heart' && typeof heartNextAt === 'function' ? `Next node: level ${heartNextAt(L)}` : next ? `Next: ${next[1]}` : `More power every level`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    if (pv) hsPxText(g, `${HS_SPECIES[hsTheme(c)] && pv.trait ? pv.trait : PASSIVES[pv.id].name} ${(PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0]}`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    // "∞ grows without end": the ∞ and the words laid out together and centred in the panel (2026-12-05, the user: on the War God's
    // Armoury the words ran under the stat box; its ladder box reached past the plate's drawn edge, invcards.js). Words that still
    // don't fit at the smallest size say "grows forever".
    { const iw = 9 * ls, gp = 2 * ls, room = lx1 - lx0 - iw - gp - ls;
      let str = 'grows without end'; if (ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC > room) str = 'grows forever';
      const tw = Math.min(room, ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC), xs = Math.round(lmid - (iw + gp + tw) / 2);
      hsPxText(g, str, xs + iw + gp + tw / 2, yy, gm, HSX.gold, 'center', room); hsIcon(g, 'inf', xs, yy - 2.5 * ls, ls, holy ? [pal.mid, pal.hi, pal.lo] : null); }
    // the stat plate: a pixel sword, drop and hourglass beside their numbers
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, gm, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, ih = HS_ICON[icon].length * ls, tw = hsTW(g, str, gm), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (iw + 2 * ls + tw <= x1 - x0 - 4 * ls) { const sx = Math.round(cx - (iw + 2 * ls + tw) / 2); hsIcon(g, icon, sx, Math.round(cy - ih / 2), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, gm, HSX.cream, 'left'); }
      else { const top = Math.round(cy - (ih + 2 * ls + hsSize(gm) / HS_SC) / 2); hsIcon(g, icon, Math.round(cx - iw / 2), top, ls); hsPxText(g, str, cx, top + ih + 2 * ls + hsSize(gm) / HS_SC / 2, gm, HSX.cream, 'center', x1 - x0 - 2 * ls); } };   // (a narrow cell: the icon above its number)
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, gm, HSX.cream, 'center', x1 - x0 - 4 * ls); };   // (the Goddess's Heart is never cast: its web, not a spell)
      T(F.pow, `◆${W.nodes}`); T(F.mp, `LV${W.next}`); T(F.cd, W.best); }
    else { stat(F.pow, 'sword', String(spellPow(sp))); stat(F.mp, 'drop', String(sp.mp)); stat(F.cd, 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
  });
}
// the small card's layer (not at icon size: there the plain badge and big numbers stay)
function hsLayerMini(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['mini', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.name === false ? 0 : 1, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  return hsLayer(key, aw * ls, ah * ls, g => {
    const T = (str, r, col, size) => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, size * ls, col, 'center', x1 - x0 - 4 * ls); };
    const NM = (str, short, r) => { const [x0, y0, x1, y1] = R(r); (g.hsTexts = g.hsTexts || []).push({ str, short, x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0 }); };
    if (opt.name !== false) NM(cardName(c), HS_SHORT[hsTheme(c)] || cardName(c).split(' ')[0], F.name);   // (the small card: name and LV in the card's own inks, sized from their bars, like the big card)
    NM(`LV ${L}`, '', F.tag);
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, ls * 1.4, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, cy = (y0 + y1) / 2, sx = Math.round((x0 + x1) / 2 - (iw + 2 * ls + hsTW(g, str, ls * 1.4)) / 2);
      hsIcon(g, icon, sx, Math.round(cy - 3.5 * ls), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, ls * 1.4, HSX.cream, 'left', x1 - sx - iw - 4 * ls); };
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, ls * 1.4, HSX.cream, 'center', x1 - x0 - 4 * ls); };
      T(F.cells[0], `◆${W.nodes}`); T(F.cells[1], `LV${W.next}`); T(F.cells[3], W.bestV); T(F.cells[2], W.bestName); }
    else { stat(F.cells[0], 'sword', String(spellPow(sp))); stat(F.cells[1], 'drop', String(sp.mp)); stat(F.cells[3], 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
    const gr = F.bar || F.cells[2], [x0, y0, x1, y1] = R(gr), gh = Math.max(3 * ls, Math.min(y1 - y0 - 2 * ls, 5 * ls));
    hsPxGauge(g, x0 + 2 * ls, Math.round((y0 + y1) / 2 - gh / 2), x1 - x0 - 4 * ls, gh, Math.min(1, Hk / need), pal, ls);
    if (F.bar) { const pv = cardPassives(c)[0]; if (pv) { const [x0, y0, x1, y1] = R(F.cells[2]), v = (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0], tw = hsTW(g, v, ls * 1.4), sx = Math.round((x0 + x1) / 2 - (tw + 7 * ls) / 2), cy = (y0 + y1) / 2;
      hsIcon(g, 'dia', sx, Math.round(cy - 2.5 * ls), ls, [pal.mid, pal.hi, pal.lo]); hsPxText(g, v, sx + 7 * ls, cy, ls * 1.4, HSX.cream, 'left'); } }
  });
}
// the big card (info page, summon reveal, fusion)
function drawHollowCardBig(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameBig(c), im = img(F.src);
  if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, detail = w >= 100, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, pr] = F.port, r = (pr + F.grid) * k; hsPortrait(F, P, x + pcx * k, y + pcy * k, r, r, k * F.grid, now, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, opt.sel);
  if (F.runes && detail) hsRunes(F, x, y, k, u);
  hsOrbInf(F, x, y, k, c);
  hsBlitLayer(hsLayerBig(c, F, P, perArt >= 1.6 ? 3 : perArt >= 1 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (!opt.bare) { const L = c.hl.lv || 1; hsBarDraw(F, x, y, k, (c.hl.k || 0) / HSOUL.need(L), P === HS_HOLY ? HSX.holy : HSX.dark); }
  if (opt.badge) { const gx = x + w - 10 * u, gy = y + 10 * u; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(gx, gy, Math.max(4, 8 * u), 0, Math.PI * 2); ctx.fill(); ct(opt.badge, gx, gy + 0.3, '#2a1404', Math.max(4, 8 * u)); }
  ctx.restore(); return true;
}
// the small card (collection grid, deck board, card strip, picker)
// LIST2 item 17 (2026-11-28): the small frames have quarter-size copies (tools/make_mini_quarter.py, <name>_q4.png). A card
// drawn no wider on screen than the copy uses it, so the full ~850 px picture is only decoded for a big small card; a copy that
// fails to load falls back to the full picture, and a full picture not loaded yet borrows the copy if that one is ready.
const HS_Q4 = new Set(['assets/mini_frame_pixel.png', 'assets/mini_frame_holy_pixel.png', 'assets/mini_frame_thanks_pixel.png', 'assets/mini_frame_star_pixel.png', 'assets/mini_frame_moon_pixel.png', 'assets/mini_frame_heart_pixel.png']);
const hsReady = i => !!(i && i.complete && i.naturalWidth);
function hsMiniImg(F, w) {
  const qs = HS_Q4.has(F.src) ? F.src.replace(/\.png$/, '_q4.png') : null;
  if (qs) { const q = img(qs), qw = hsReady(q) ? q.naturalWidth : Math.round(w * RES);
    if (w * RES <= qw) { if (hsReady(q)) return q; if (!q.tries) { const f = IMGS[F.src]; return hsReady(f) ? f : null; } }
    else { const f = img(F.src); if (hsReady(f)) return f; if (hsReady(q)) return q; return null; } }
  const f = img(F.src); return hsReady(f) ? f : null;
}
function drawHollowMini(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameMini(c);
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const im = hsMiniImg(F, w); if (!im) return false;
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, B = r => [x + r[0] * k, y + r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k];
  const L = c.hl.lv || 1, sp = cardSpell(c), pow = spellPow(sp), small = w < 64, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, rx, ry] = F.port; hsPortrait(F, P, x + pcx * k, y + pcy * k, (rx + F.grid) * k, (ry + F.grid) * k, k * F.grid, 0, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, false);
  if (opt.sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2); }
  // (no ∞ on the small card: too small to see, the user asked it gone 2026-11-27; the big card and its back keep theirs)
  if (small) {   // icon size (2026-11-26, the user: "4 squares at the bottom but 2 big numbers, it doesn't look good"): one value in
    // each square, centred in it and sized from it (never under 7 px), the level in its own tag, all in the card's own inks
    const ink = hsInk(c), pv = cardPassives(c)[0], pvs = pv ? (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0] : '';
    const put = (r, str, col) => { if (!str) return; const [cx, cy, cw, ch] = B(r), sz = hsNameFit(str, '', cw, ch), fs = Math.max(7, sz.fs); hsNameText(str, cx + cw / 2, cy + ch / 2, fs, sz.sp, col ? { ...ink, mid: col, top: shade(col, 0.45) } : ink); };
    { const G = hsInfGeom(F, x, y, k), [bx, , bw] = B(F.lvbox || F.tag), fs = Math.max(7, G.h / 0.7), lv = ctw(`LV ${L}`, fs) <= bw - 2 ? `LV ${L}` : String(L);   // (the level: in the top-right box on the orb's row, centred on the ∞'s line, as tall as it)
      hsNameText(lv, Math.round(bx + bw / 2), G.cy, fs, 0.02, ink); }
    // (2026-12-30: a card under 30 px wide, the LEVEL SLOT's, is too narrow for four numbers of 7 px; they ran into each other: only the level)
    if (w < 30 || opt.nums === false) {}
    else if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c); put(F.cells[0], `◆${W.nodes}`); put(F.cells[1], `LV${W.next}`, '#8fd8ff'); put(F.cells[2], W.bestShort); put(F.cells[3], W.bestV); }
    else { put(F.cells[0], String(pow), '#ffd58a'); put(F.cells[1], String(sp.mp), '#8fd8ff'); put(F.cells[2], pvs); put(F.cells[3], `${(sp.cd / 1000).toFixed(1)}s`); }
  } else hsBlitLayer(hsLayerMini(c, F, P, perArt >= 1.6 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (opt.badge) dcKeyGem(opt.badge, x + F.badge[0] * k, y + F.badge[1] * k, Math.max(6, 16 * w / 215));
  ctx.restore(); return true;
}
{ const big = drawCardFrameArt; drawCardFrameArt = (c, ...a) => c && c.hl ? drawHollowCardBig(c, ...a) : big(c, ...a); }
{ const mini = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => c && c.hl ? drawHollowMini(c, ...a) : mini(c, ...a); }
// LIST2 item 17 (2026-11-28): the frames are no longer asked for at start (~80 MB of pixels for every level card's frames); each
// loads the first time a level card is drawn, and until then that card draws the plain card frame for a moment

// ---- THE BACK OF THE LEVEL CARD (2026-11-26, the user: "back side of the card shows all info on the unlocked skills and
// their stats"). In the card's big view (the info popup) a tap on the card, or B, turns it over with a short flip
// (HS_VIEW: which card, which side, when it turned). The back keeps the card's own frame, darkened under a panel listing
// every power of Hollow Eclipse in level order: what it does and its numbers, worked out from the card's spell and the
// hero's own spell strength (castSpell: base = power x spellMult), the ones not reached yet dimmed with the level that
// wakes them. Under the list: the whole cast's damage, MP, cooldown, and the MP it gives back.
let HS_VIEW = null;
const HS_FLIP_MS = 320;
// the powers, as hollowSoulCast casts them: [level, name, what it does, damage share of the base or null, hits]
// (the Holy Goddess's Radiant Eclipse does the same in light: its own names for each step, same numbers)
const HS_POWERS_HOLY = [['Three holy smites', 'a lance of light from each'], ['The light folds in', 'the finale, growing every level'], ['Purifying pull', null],
  ['Divine beams', 'three pillars of light'], ['Falling swords', 'a ring of holy swords'], ['Pillars of light', 'on up to six foes, with its status'], ['Time stops', 'a clock shatters before it all begins']];
const HS_POWER_SETS = {};
const HS_POWERS = [
  [1, 'Three shadow Sages', 'a burst of night from each', 0.4, 3],
  [1, 'The void folds in', L => `the finale, growing every level`, L => 1 + L * 0.08, 1],
  [3, 'Gravity well', L => `pulls in foes within ${110 + L * 6} px`, null, 0],
  [5, 'Void rifts', 'three tears in the air', 0.3, 3],
  [7, 'Shadow spikes', 'a ring that throws foes up', 0.5, 1],
  [8, 'Shadow tendrils', 'seize up to six foes, with its status', 0.3, 6],
  [10, 'Time stops', 'a clock shatters before it all begins', null, 0],
];
function hsBase(c) {
  const sp = cardSpell(c), p = window.GAME && GAME.world && GAME.world.player;
  return Math.round(sp.power * (p && typeof spellMult === 'function' ? spellMult(p, sp) : 1));
}
function drawHollowBack(c, x0, y0, w0, h0, now) {
  const P = hsPal(c), holy = P === HS_HOLY, F = hsFrameBig(c), im = img(F.src); if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, L = c.hl.lv || 1, sp = cardSpell(c), base = hsBase(c);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h);
  const [nx, ny, nw, nh] = [x + F.name[0] * k, y + F.name[1] * k, (F.name[2] - F.name[0]) * k, (F.name[3] - F.name[1]) * k];
  // the panel over everything under the banner, in the card's own dark blue with a gold edge
  const px = x + 6 * u, py = ny + nh + 5 * u, pw = w - 12 * u, ph = y + h - py - 6 * u;
  { const PN = HS_PANEL[hsTheme(c)]; hsGoldBox(ctx, px, py, pw, ph, k * F.grid, PN ? PN.fill : holy ? '#14122e' : '#0e0a20', PN && PN.edge); }   // (the frame's own pixel border)
  { const sz = hsNameFit(sp.name, '', nw, nh); if (holy) hsSoftShade(nx + nw / 2, ny + nh / 2, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, nx + nw / 2, ny + nh / 2, sz.fs, sz.sp, hsInk(c)); }
  hsOrbInf(F, x, y, k, c);
  // (the words stay inside the pixel border: its five art pixels, plus a little room)
  const bd = 5 * k * F.grid, pad = bd + 4 * u, iw = pw - 2 * pad, s1 = Math.max(7, 8.6 * u), s2 = Math.max(7, 7.4 * u), lx = px + pad, rx = px + pw - pad;
  let yy = py + bd + 8 * u;
  { const hd = hsTheme(c) === 'heart' ? `LEVEL ${L}  ·  its passive web` : `LEVEL ${L}  ·  ${ELEMENTS[sp.el].name}  ·  base ${base}`; ct(hd, px + pw / 2, yy, HSX.gold, fitSize(hd, iw, s1)); } yy += 13 * u;
  let total = 0;
  for (const [pi, [lv, name0, what0, share, hits]] of (HS_POWER_SETS[hsTheme(c)] || HS_POWERS).entries()) {
    const HN = hsTheme(c) === 'holy' && HS_POWERS_HOLY[pi], name = HN ? HN[0] : name0, what = HN && HN[1] ? HN[1] : what0, on = L >= lv, sh = typeof share === 'function' ? share(L) : share, txt = typeof what === 'function' ? what(L) : what;
    const head = `${on ? '◆' : '◇'} LV ${lv}  ${name}`, dmg = sh ? `${hits > 1 ? hits + ' x ' : ''}${Math.round(base * sh)}` : '';
    if (on && sh) total += Math.round(base * sh) * (lv === 8 ? 1 : hits);   // (tendrils counted on one foe)
    ct(head, lx, yy, on ? HSX.cream : 'rgba(200,184,232,0.45)', fitSize(head, iw - 44 * u, s1), 'left');
    if (dmg) ct(dmg, rx, yy, on ? (holy ? '#ffe28a' : '#ffb0d8') : 'rgba(200,184,232,0.4)', s1, 'right');
    yy += s1 * 1.15;
    ct(on ? txt : `wakes at level ${lv}`, lx + 9 * u, yy, on ? HSX.soft || '#c8b8e8' : 'rgba(200,184,232,0.35)', fitSize(on ? txt : `wakes at level ${lv}`, iw - 10 * u, s2), 'left', false);
    yy += s2 * 1.5;
  }
  const beyond = hsTheme(c) === 'heart' ? 'Grows without end: a new node every few levels' : `Grows without end: power x${hsoulPow(L).toFixed(2)}`;
  hsInfinity(lx + 4 * u, yy, 4.5 * u, Math.max(0.6, 1.1 * u), holy ? HSX.gold : '#7fe8ff');
  ct(beyond, lx + 12 * u, yy, HSX.cream, fitSize(beyond, iw - 14 * u, s2), 'left', false); yy += s2 * 1.7;
  ctx.fillStyle = 'rgba(255,210,74,0.35)'; ctx.fillRect(lx, yy - s2 * 0.8, iw, Math.max(1, u));
  const foot = hsTheme(c) === 'heart' && typeof heartWeb === 'function' ? [`${heartWeb(c).nodes} nodes lit in its web`, `next node at level ${heartWeb(c).next}  ·  never cast, always counts`] : [total ? `Whole cast ~${total} damage` : 'As strong as your own hits', `${sp.mp} MP  ·  ${(sp.cd / 1000).toFixed(1)}s  ·  ${HS_FOOT[hsTheme(c)] ? HS_FOOT[hsTheme(c)](L) : `gives back ${10 + L}% MP`}`];
  ct(foot[0], px + pw / 2, yy + s1 * 0.4, HSX.gold, fitSize(foot[0], iw, s1)); ct(foot[1], px + pw / 2, yy + s1 * 1.6, HSX.cream, fitSize(foot[1], iw, s2));
  yy += s1 * 3;   // (then the card's passives, by their own names: the Thank You card's are its jokes)
  for (const pv of cardPassives(c)) { if (yy > py + ph - bd - s2) break; const t2 = `◆ ${pv.trait || PASSIVES[pv.id].name}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1))}`; ct(t2, lx, yy, HSX.cream, fitSize(t2, iw, s2), 'left', false); yy += s2 * 1.35; }
  ctx.restore(); return true;
}
// the flip: the card squeezes to an edge and opens on its other side
{ const front = drawHollowCardBig; drawHollowCardBig = (c, x0, y0, w0, h0, now, opt = {}) => {
  const V = HS_VIEW && c && HS_VIEW.uid === c.uid && w0 >= 100 ? HS_VIEW : null; if (!V) return front(c, x0, y0, w0, h0, now, opt);
  const t = Math.min(1, (performance.now() - V.t) / HS_FLIP_MS), back = t < 0.5 ? !V.back : V.back, sx = Math.max(0.03, Math.abs(Math.cos(t * Math.PI)));
  ctx.save(); ctx.translate(x0 + w0 / 2, 0); ctx.scale(sx, 1); ctx.translate(-(x0 + w0 / 2), 0);
  const ok = back ? drawHollowBack(c, x0, y0, w0, h0, now) : front(c, x0, y0, w0, h0, now, opt);
  ctx.restore(); return ok;
}; }
// the info popup: tap the card or press B to turn it; a hint under it; the view forgets the card when the popup closes
{ const up = updateCardPopup; updateCardPopup = (game, m) => {
  const st = cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl) {
    if (!HS_VIEW || HS_VIEW.uid !== c.uid) HS_VIEW = { uid: c.uid, back: false, t: 0 };
    if (hit('KeyB') || clicked(POP.x, POP.y, POP.W, POP.H)) { HS_VIEW.back = !HS_VIEW.back; HS_VIEW.t = performance.now(); if (typeof SFX !== 'undefined' && SFX.click) SFX.click(); return; }
  } else HS_VIEW = null;
  const r = up(game, m); if (m.open == null) HS_VIEW = null; return r;
}; }
{ const dp = drawCardPopup; drawCardPopup = (game, m, c, now) => {
  const r = dp(game, m, c, now);
  if (c && c.hl) ct(HS_VIEW && HS_VIEW.back ? 'Tap the card (B) to turn it back' : 'Tap the card (B) to see its powers', POP.x + POP.W / 2, POP.y + POP.H + 7, '#e8dcc8', 7.4);
  return r;
}; }
