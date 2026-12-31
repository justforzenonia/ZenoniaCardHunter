'use strict';
// THE GODDESS'S HEART (2026-11-27, the user: "a level card that can be bought in the goddess store but costs absurdly high Souls;
// it has its own menu/slot that gives passives and has lines going outward from it"; chose a passive web, 5,000,000 Souls (G5, 2026-11-27: now 500,000) and
// Gemini frame art, prompts in tools/art/gemini_hollow/PROMPTS_HEART.md). A level card like the others (hollowsoul.js): no rank,
// one per hunter, grows for ever from kills. It is never cast and never goes in the deck or the level slot: it sits in its own
// HEART SLOT (pr.heartSlot), and its screen (pause menu: HEART, or its card's button) shows it in the middle of a PASSIVE WEB:
// six lines of light running outward from it, each a passive (HEART.branches), with a node on the line for every step it has
// grown. A new node lights at every level to 30, every 2 levels to 60, then every 5 for ever, going round the six lines in turn.
// Until its own frames come back from Gemini it wears the Star Ascendant's frames.
const HEART = { theme: 'heart', price: 500000, col: '#ffb8d8', key: 'heartBought',
  // (2026-11-27, the user: "the passives she gives should be focused on other things, not more damage or the same stats you can
  // already upgrade in game"): six lines that help everything else instead; their effects are hooked in at the end of this file
  branches: [
    { id: 'fortune', name: 'Fortune', per: 2, unit: '% card drops' },
    { id: 'bounty', name: 'Bounty', per: 3, unit: '% gold' },
    { id: 'wisdom', name: 'Wisdom', per: 2, unit: '% EXP' },
    { id: 'soul', name: 'Soulkeeper', per: 3, unit: '% Souls' },
    { id: 'kin', name: 'Kinship', per: 4, unit: '% level growth' },
    { id: 'harvest', name: 'Harvest', per: 3, unit: '% extra harvest' },
  ] };
HS_NAMES.heart = "Goddess's Heart"; HS_SHORT.heart = 'Heart'; HS_PALS.heart = HS_HOLY;
HS_INK.heart = { top: '#fff4fa', mid: '#ffb8d8', line: '#3a0a22' };
// (2026-11-27, the user picked "Rose night", option A of _mockups/heart_frame_options.jpg) the Heart's own frames:
// the Star's, with a rose sky, pink stars and a pixel heart in the gem (tools/make_heart_frame.py); same boxes as the Star's
HS_FRAMES.heart = { big: Object.assign({}, HS_FRAMES.star.big, { src: 'assets/card_frame_heart_pixel.png', runes: 'card_frame_heart_pixel', ink: '#fff0f6', soft: '#f0c8dc' }),
  mini: Object.assign({}, HS_FRAMES.star.mini, { src: 'assets/mini_frame_heart_pixel.png' }) };
// (its ring glows the same panels as the Star's: the same glyph boxes, assets/ring_glow.js)
if (window.HOLY_RUNES && HOLY_RUNES.card_frame_star_pixel && !HOLY_RUNES.card_frame_heart_pixel) HOLY_RUNES.card_frame_heart_pixel = HOLY_RUNES.card_frame_star_pixel;
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
// ITS COLOURS FROM ITS OWN FRAME (2026-11-27, the user: "colour needs to correlate to the card"). Once the card's big frame has
// loaded, its colours are read from the picture itself: the metal round its edge, light, main and darkest, and its strongest
// tint, and HS_INK.heart becomes those (its name, its ∞ and its whole screen follow). Today the Heart wears the Star frame, so
// silver and moonstone blue; when its own frame comes, the colours follow it with no other change.
function hsFrameInk(F) {
  const im = F && img(F.src); if (!im || !im.complete || !im.naturalWidth) return null;
  const W = 120, H = Math.round(W * im.naturalHeight / im.naturalWidth), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, W, H); let d; try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return null; }
  const px = [], band = Math.round(W * 0.07);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x > band && x < W - band && y > band && y < H - band) continue;   // (the frame's edge only, not its art or its boxes)
    const i = (y * W + x) * 4, a = d[i + 3]; if (a < 200) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    px.push({ r, g: gg, b, l: 0.3 * r + 0.59 * gg + 0.11 * b, s: mx ? (mx - mn) / mx : 0 });
  }
  if (px.length < 50) return null;
  const avg = L => { const n = L.length || 1, s = L.reduce((t, p) => [t[0] + p.r, t[1] + p.g, t[2] + p.b], [0, 0, 0]); return s.map(v => v / n); };
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const byL = [...px].sort((p, q) => p.l - q.l), n = byL.length, metal = byL.filter(p => p.l > 70);
  const top = avg(byL.slice(Math.floor(n * 0.9))), line = avg(byL.slice(0, Math.max(1, Math.floor(n * 0.08))));
  // the main tone: the brighter metal, leaning to its strongest tint, kept light enough to glow on the dark screen
  const tint = avg([...metal].sort((p, q) => q.s - p.s).slice(0, Math.max(1, Math.floor(metal.length * 0.25))));
  const body = avg(metal.filter(p => p.l > 120).length ? metal.filter(p => p.l > 120) : metal);
  let mid = body.map((v, i) => v * 0.45 + tint[i] * 0.55); const ml = 0.3 * mid[0] + 0.59 * mid[1] + 0.11 * mid[2];
  if (ml < 165) mid = mid.map(v => v + (255 - v) * (165 - ml) / (255 - ml));
  return { top: hex(top.map(v => v + (255 - v) * 0.35)), mid: hex(mid), line: hex(line.map(v => v * 0.7)) };
}
// (LIST2 item 17: it waits for the frame to be asked for by a draw, so this read never makes the big picture load by itself)
// (and a small Heart card asks for the big frame too, so its inks are read from it just as before)
{ const base = hsMiniImg; hsMiniImg = (F, w) => { const H = HS_FRAMES.heart; if (H && F === H.mini) img(H.big.src); return base(F, w); }; }
setTimeout(function heartInkWait() { const F = HS_FRAMES.heart && HS_FRAMES.heart.big, ld = F && typeof IMGS !== 'undefined' && IMGS[F.src]; const k = ld && ld.complete && ld.naturalWidth ? hsFrameInk(F) : null; if (k) Object.assign(HS_INK.heart, k); else setTimeout(heartInkWait, 1000); }, 0);
HS_FOOT.heart = L => `${heartNodes(L)} nodes lit in its web`;
// the web: how many nodes are lit at level L, and how many on each line
const heartNodes = L => Math.min(L, 30) + Math.floor(Math.max(0, Math.min(L, 60) - 30) / 2) + Math.floor(Math.max(0, L - 60) / 5);
const heartOwn = (L, b) => { const n = heartNodes(L), B = HEART.branches.length; return Math.floor(n / B) + (b < n % B ? 1 : 0); };
// (and the nodes won in the Abyss's graveyard, for good: pr.zg.h, abysspath.js)
const heartGift = (pr, b) => (pr && pr.zg && pr.zg.h && pr.zg.h[b]) || 0, heartOnLine = (L, b) => heartOwn(L, b) + heartGift(window.GAME && GAME.profile, b);
const heartWon = () => HEART.branches.reduce((n, B, i) => n + heartGift(window.GAME && GAME.profile, i), 0);
const heartNextAt = L => { let l = L + 1; while (heartNodes(l) === heartNodes(L)) l++; return l; };
// the card back's list: the six lines
HS_LADDERS.heart = HEART.branches.map((B, i) => [i + 1, B.name]);
HS_POWER_SETS.heart = HEART.branches.map((B, i) => [i + 1, `${B.name} line`, L => `+${+(heartOnLine(L, i) * B.per).toFixed(1)}${B.unit} (${heartOnLine(L, i)} nodes)`, null, 0]);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl && c.hl.theme === 'heart') { s.name = 'Passive web'; s.el = 'holy'; s.hholy = true; } return s; }; }
const heartCard = pr => pr && pr.heartSlot && [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.uid === pr.heartSlot && c.hl) || null;
// (2026-12-19) the old profileStats hook is gone: no line has had an apply() since the lines became Fortune, Bounty and the rest
// (2026-11-27), so it did nothing; the six effects are hooked at the end of this file (heartBonus).
// IT STARTS AT LV 6 (2026-12-19, lead's decision on the tester's "500,000 Souls and it feels like no value"; price unchanged): a new
// Heart is made at LV 6 (hollowsoul.js HS_START), one node lit on each of the six lines. A Heart from before, below LV 6, is
// lifted to LV 6 once (its kills toward the next level are kept: they are always below the 500 LV 6 needs); hl.start marks it
// done, so a Heart sold for Souls (levelsell.js, reborn at LV 1) is not lifted again.
const HEART_START = (typeof HS_START === 'object' && HS_START.heart) || 6;
const heartLift = { at: 0, pr: null };
function heartLiftCheck(game) {
  const pr = game && game.profile, now = performance.now(); if (!pr || (heartLift.pr === pr && now - heartLift.at < 5000)) return; heartLift.pr = pr; heartLift.at = now;
  for (const c of [...(pr.cards || []), ...((pr.storage || {}).cards || [])]) {
    if (!c || !c.hl || c.hl.theme !== 'heart' || c.hl.start) continue;
    const H = c.hl; H.start = HEART_START;
    if ((H.lv || 1) >= HEART_START) continue;
    H.lv = HEART_START; H.k = Math.min(H.k || 0, HSOUL.need(HEART_START) - 1); c.tier = hsoulTier(H.lv);
    if (game.toast) game.toast("The Goddess's Heart now beats at LV 6: one node lit on each of its six lines", HEART.col);
    if (game.save) game.save();
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); heartLiftCheck(game); return r; }; }
// WHAT IT GIVES, IN PLAIN WORDS (2026-12-19, tester): each line's share at level L, the next node (its line, before → after, the
// level it lights at), the kills to go, and why it is not working when it is not in its slot (heartWarn), for the store and its screen
const heartLineVal = (L, i) => +(heartOnLine(L, i) * HEART.branches[i].per).toFixed(1);
function heartNextNode(L) { const lv = heartNextAt(L), i = heartNodes(L) % HEART.branches.length; return { lv, B: HEART.branches[i], a: heartLineVal(L, i), b: heartLineVal(lv, i) }; }
const heartNextLine = L => { const N = heartNextNode(L); return `Next node at LV ${N.lv}: ${N.B.name} +${N.a}% → +${N.b}%`; };
function heartWarn(pr) {
  if (!pr || heartCard(pr) || !(pr[HEART.key] || hsOwned(pr, 'heart'))) return '';
  return hsOwned(pr, 'heart') ? 'Not in its slot: it gives nothing. Set it on the ∞ LEVEL tab' : "Open the goddess's letter in your mailbox to set the Heart";
}
// IT GROWS from every kill, like a level card in the deck
{ const base = hsoulGain; hsoulGain = (game, w, n) => {
  base(game, w, n); const pr = game.profile, c = heartCard(pr); if (!c || !(n > 0) || (pr.deck || []).includes(c.uid)) return;
  const H = c.hl; H.lv = H.lv || 1; H.k = (H.k || 0) + n;
  while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, w, c); if (heartNodes(H.lv) > heartNodes(H.lv - 1)) game.toast(`The Goddess's Heart lights a new node: ${HEART.branches[(heartNodes(H.lv) - 1) % HEART.branches.length].name}`, HEART.col); }
}; }
// never in the deck or the level slot: its card page offers its own slot instead
{ const base = lvEquip; lvEquip = (game, uid) => { const c = (game.profile.cards || []).find(x => x.uid === uid); if (c && c.hl && c.hl.theme === 'heart') { heartSet(game, c); return false; } return base(game, uid); }; }
function heartSet(game, c) { const pr = game.profile; pr.heartSlot = c.uid; pr.deck = (pr.deck || []).filter(u => u !== c.uid); pr.spells = (pr.spells || []).map(u => u === c.uid ? null : u); if (game.refreshPlayer) game.refreshPlayer(); game.save(); game.toast("The Goddess's Heart beats in its own slot (pause menu: HEART)", HEART.col); }
{ const base = cardPopupButtons; cardPopupButtons = (pr, c, m) => {
  const B = base(pr, c, m); if (!c || !c.hl || c.hl.theme !== 'heart' || m.details) return B;
  return B.map(b => b.act === 'lvslot' || b.act === 'lvoff' ? { ...b, label: pr.heartSlot === c.uid ? 'Open its passive web' : 'Set in the Heart slot', act: 'heartopen', col: HEART.col, on: false, primary: true } : b);
}; }
{ const base = updateCardPopup; updateCardPopup = (game, m) => {
  const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl && c.hl.theme === 'heart' && !m.details) {
    const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'heartopen');
    if (b && (clicked(b.x, b.y, b.w, b.h) || hit(LV.key, 'Enter'))) { if (game.profile.heartSlot !== c.uid) heartSet(game, c); game.closeMenu(); game.openMenu(heartMenu()); return; }
  }
  return base(game, m);
}; }
// THE GODDESS STORE: a fourth tab, HER HEART, once per hunter
GD.tabs.push('HEART');
const heartBuyBtn = () => ({ x: gdX0() + gdW() - 132, y: GD.y + GD.h - 62, w: 120, h: 24 });
{ const base = updateGoddess; updateGoddess = (game, m) => {
  if ((m.tab || 0) !== 3) return base(game, m);
  const k = navInput(), pr = game.profile;
  if (k.back) { game.closeMenu(); return; }
  if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
  if (hit('KeyQ') || k.l) { m.tab = 2; m.cur = 0; return; }
  for (let i = 0; i < GD.tabs.length; i++) { const B = gdTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; return; } }
  const B = heartBuyBtn(); if (!(k.ok || clicked(B.x, B.y, B.w, B.h))) return;
  if (pr[HEART.key] || hsOwned(pr, 'heart')) { game.toast('Her heart is already yours: there is only one', '#c9c1a8'); return; }
  if ((pr.souls || 0) < HEART.price) { game.toast(`Her heart costs ${HEART.price.toLocaleString()} Souls (you have ${(pr.souls || 0).toLocaleString()})`, '#ff8a8a'); return; }
  // H2: buying it opens the HEART row of the pause menu at once (unlocks.js), with its UNLOCKED card
  pr.souls -= HEART.price; pr[HEART.key] = true; if (typeof unlock === 'function') unlock(game, 'heart'); { const c = makeHollowCard('heart'), t = Date.now(); pr.cards.push(c); pr.heartSlot = c.uid; try { lvEarned(pr).heart = { at: t, by: 'bought', sent: t, claimed: t }; } catch (e) {} if (game.refreshPlayer) game.refreshPlayer(); }   // (2026-12-31, the user: "i got scared thinking i never got my heart goddess card but it was sent to mail": no letter, it is in its slot at once, and lvreveal.js shows it big as you leave her menu)
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 46, t: 0, col: HEART.col }, { x: p.x, y: p.y, r: 28, t: -140, col: '#ffffff' });
  game.toast("The GODDESS'S HEART is yours. It beats in its own slot (pause menu: HEART)", HEART.col); game.save();
}; }
{ const base = drawGoddess; drawGoddess = (game, m, now) => {
  if ((m.tab || 0) !== 3) return base(game, m, now);
  { const t0 = text; text = (s, ...a) => t0(s === undefined ? 'Q / E tabs · Enter buy · Esc leave' : s, ...a); try { base(game, m, now); } finally { text = t0; } }   // (the store's key hints have three tabs: this one gets its own)
  const pr = game.profile, x0 = gdX0(), W = gdW(), y0 = GD.y + 46, own = !!(pr[HEART.key] || hsOwned(pr, 'heart'));
  ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);   // (over the weapon panel the base drew for this tab)
  const c = heartCard(pr) || (HEART.ghost = HEART.ghost || makeHollowCard('heart'));
  drawHollowMini(c, x0, y0, 96, 140, now, own ? {} : { dim: false });
  const tx = x0 + 106, tw = W - 110;
  text("THE GODDESS'S HEART", tx, y0 + 10, '#ffd8ec', 10.5, 'left');
  // (2026-12-19, tester: "it feels like no value") the old words named lines it never had (Vigor, Might...): now it says plainly
  // what it gives (at LV 6 when you buy it, or now), the next node, the kills to go, and a warning when it is not working
  wrap('A level card with no rank, never cast. From its own Heart slot it helps everything else: six lines of light, and every few levels a new node lights on one of them, for good.', tw, 7.5)
    .slice(0, 4).forEach((l, i) => text(l, tx, y0 + 26 + i * 10, '#e8dccb', 7.5, 'left'));
  const hc = heartCard(pr), hL = hc ? hc.hl.lv || 1 : HEART_START, warn = heartWarn(pr);
  text(hc ? `WHAT IT GIVES NOW · LV ${hL}` : own ? 'WHAT IT WILL GIVE' : `IT ARRIVES AT LV ${hL} AND GIVES`, tx, y0 + 70, '#ffd8ec', 7.5, 'left');
  HEART.branches.forEach((Br, i) => { const v = heartLineVal(hL, i), s = `${Br.name} +${v}${Br.unit}`, x = tx + (i % 2) * (tw / 2), y = y0 + 82 + (i >> 1) * 10;
    text(s, x, y, v ? '#ffe8f2' : '#8a7a84', fitSize(s, tw / 2 - 4, 7, 7), 'left'); });
  text(heartNextLine(hL), tx, y0 + 116, '#ffc8e0', 7, 'left');
  text(hc ? `${(hc.hl.k || 0).toLocaleString()} / ${HSOUL.need(hL).toLocaleString()} kills to LV ${hL + 1} · grows while in its slot` : 'One of a kind. It grows from every kill while in its slot.', tx, y0 + 127, '#c9b89a', 7, 'left');
  if (warn) { ctx.fillStyle = 'rgba(60,30,10,0.85)'; rrect(ctx, tx - 4, y0 + 134, tw + 4, 14, 3); ctx.fill(); text(warn, tx, y0 + 141, '#ffc27a', fitSize(warn, tw - 4, 7.5, 7), 'left'); }
  const s = `${(pr.souls || 0).toLocaleString()} Souls`; text(s, tx, GD.y + GD.h - 50, '#9ff0d0', 8, 'left');
  const B = heartBuyBtn(), can = (pr.souls || 0) >= HEART.price;
  ctx.fillStyle = own ? 'rgba(40,60,50,0.9)' : can ? 'rgba(110,40,80,0.95)' : 'rgba(40,24,30,0.9)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
  ctx.strokeStyle = own ? '#8fffd0' : HEART.col; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
  text(own ? 'YOURS' : `${HEART.price.toLocaleString()} Souls`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, own ? '#8fffd0' : can ? '#ffffff' : '#c9a0b8', 8);
  ctx.restore();
}; }
// THE HEART SCREEN: the card in the middle of its web
// OPENING (2026-11-27, the user: "I want the menu to be animated"): the screen builds itself like their magic-circle sample,
// step by step, then keeps turning: embers round the medallion as it rises (0 s), the core circle ignites (0.35 s), the outer
// boundary ignites (0.7 s), the three orbits swing in one by one (1.05 s), the six lines run out to their tiles one after
// another and each tile opens as its line arrives (1.5 s), the words last; all done by HEART_ANIM.end. Any key or a click
// during it skips to the end; after it, Enter or Esc closes.
const HEART_ANIM = { end: 2700 };
function heartMenu() { return { type: 'heart', t0: performance.now() }; }
function updateHeart(game, m) {
  const k = navInput(); if (k.back) { game.closeMenu(); return; }
  if (performance.now() - (m.t0 || 0) < HEART_ANIM.end) { if (k.ok || mouse.click) m.t0 = performance.now() - HEART_ANIM.end; return; }
  if (k.ok) game.closeMenu();
}
const heartEase = (t, a, d) => { const x = Math.max(0, Math.min(1, (t - a) / d)); return x * x * (3 - 2 * x); };
// (2026-11-27, the user: "the effects don't match the one in the main deck; add the layer effect behind the card and the lines
// going out from it", "layer colours match the card equipped"): the deck's Magic Circuit look (deckcircuit.js), in the colours
// of the card in the Heart slot (its HS_INK). Behind the card: the edges darken, a soft glow, two dashed rings turning against
// each other, a slowly turning six-point star, a band of light running round a ring, motes drifting up. The six lines are the
// deck's circuit traces (dcVein: a thin line of light, fine branches off it, a right-angle bend) with the light flowing OUTWARD,
// and the nodes are small glowing pads along them.
// THE LEVEL CARD LAYOUT (2026-11-27, the user: "use both of those examples and build the level card layout": their layer-system
// sample, Desktop/R-R game/layer system, and the deck's Magic Circuit). Behind the card, in the colours of the card in the slot:
//   LAYER 1  the core: a rune band round the card (two rings, small rune marks between them, four little medallions) and a
//            six-point star inside it, turning slowly
//   LAYER 3  the outer boundary: a wider double ring with its own rune band and medallions, a seven-point star reaching from the
//            core to it, turning the other way; sparks drifting up off it
//   LAYER 4  the gyroscope: three thin orbital rings, tilted, slowly turning round the card
// and out from it the deck's circuit board: the six lines as circuit traces (dcVein, light flowing outward), node pads, and
// a lit circuit in each corner of the board. The rings are painted once per colour set (HEART_CIRCLE) and turned when drawn.
const HEART_CORE = 46, HEART_OUT = 78, HEART_RING = HEART_OUT + 2;   // (the core sits snug round the medallion, HEART_HUB 34)
const HEART_RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const HEART_CIRCLE = {};
function heartCircle(ink, kind) {
  const key = kind + ink.mid; if (HEART_CIRCLE[key]) return HEART_CIRCLE[key];
  const R = kind === 'core' ? HEART_CORE : HEART_OUT, S = Math.ceil((R + 14) * 2), c = document.createElement('canvas'); c.width = c.height = S * RES;
  const g = c.getContext('2d'); g.scale(RES, RES); g.translate(S / 2, S / 2); g.lineCap = 'round'; g.shadowColor = ink.mid; g.shadowBlur = 1.5;
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  const band = kind === 'core' ? 7 : 9, rIn = R - band, n = kind === 'core' ? 20 : 30;
  ring(R, 0.7, hexA(ink.mid, 0.8)); ring(rIn, 0.5, hexA(ink.mid, 0.6)); ring(R + 3, 0.35, hexA(ink.top, 0.35));
  // the rune band: small rune letters round it, pale, with four medallions
  g.shadowBlur = 0; g.fillStyle = hexA(ink.top, 0.4); g.font = `${band - 1.5}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { if (i % (n / 4) === 0) continue; const a = i / n * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -(rIn + band / 2)); g.fillText(HEART_RUNES[(i * 7 + (kind === 'core' ? 3 : 0)) % HEART_RUNES.length], 0, 0.5); g.restore(); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * (rIn + band / 2), y = Math.sin(a) * (rIn + band / 2);
    g.fillStyle = ink.line; g.beginPath(); g.arc(x, y, band * 0.55, 0, Math.PI * 2); g.fill(); g.strokeStyle = hexA(ink.mid, 0.6); g.lineWidth = 0.6; g.stroke(); g.fillStyle = hexA(ink.top, 0.7); g.fillRect(x - 0.5, y - 0.5, 1, 1); }
  // the star: six points in the core, seven reaching out in the boundary
  g.shadowBlur = 0; g.strokeStyle = hexA(ink.mid, 0.35); g.lineWidth = 0.5;
  const pts = kind === 'core' ? 6 : 7, step = kind === 'core' ? 2 : 3, sr = rIn - 1;
  g.beginPath(); for (let k = 0; k <= pts; k++) { const a = (k * step % pts) / pts * Math.PI * 2 - Math.PI / 2; k ? g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr) : g.moveTo(Math.cos(a) * sr, Math.sin(a) * sr); }
  if (kind === 'core') { g.moveTo(Math.cos(Math.PI / 6) * sr, Math.sin(Math.PI / 6) * sr); for (let k = 0; k <= 3; k++) { const a = Math.PI / 6 + k * Math.PI * 2 / 3 - Math.PI; g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr); } }
  g.stroke();
  return (HEART_CIRCLE[key] = c);
}
function heartBlit(c, cx, cy, rot, sc = 1) { const S = c.width / RES * sc; ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(c, -S / 2, -S / 2, S, S); ctx.restore(); }
// an orbital ring: an ellipse tilted by tilt, turning (spin moves the bright part round it), thin double line
function heartOrbit(cx, cy, rx, ry, tilt, spin, ink, a) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.strokeStyle = hexA(ink.mid, 0.45 * a); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(ink.top, 0.25 * a); ctx.beginPath(); ctx.ellipse(0, 0, rx - 3, ry - 2, 0, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 18; k++) { const t = spin - k * 0.05; ctx.strokeStyle = `rgba(255,255,255,${0.42 * a * (1 - k / 18)})`; ctx.lineWidth = 1.8 - k * 0.08; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, t - 0.05, t); ctx.stroke(); }
  ctx.restore();
}
function heartDepth(B, cx, cy, ink, now, A = { core: 1, out: 1, orb: [1, 1, 1], t: 1e9 }) {
  ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip();
  const vg = ctx.createRadialGradient(cx, cy, 60, cx, cy, 250); vg.addColorStop(0, hexA(ink.line, 0.35)); vg.addColorStop(1, 'rgba(4,2,8,0.7)'); ctx.fillStyle = vg; ctx.fillRect(B.x, B.y, B.w, B.h);
  heartTech(B, cx, cy, ink, now, A);
  // the corner circuits, as on the deck's board
  for (const [x, y] of [[B.x + 14, B.y + 14], [B.x + B.w - 14, B.y + 14], [B.x + 14, B.y + B.h - 14], [B.x + B.w - 14, B.y + B.h - 14]]) {
    const sx = x < cx ? 1 : -1, sy = y < cy ? 1 : -1;
    for (const p of [[[x + sx * 8, y], [x + sx * 34, y], [x + sx * 40, y + sy * 6]], [[x, y + sy * 8], [x, y + sy * 30], [x + sx * 6, y + sy * 36]]]) dcTrace(ctx, p, hexA(ink.mid, 0.7), 0.8);
    ctx.fillStyle = hexA(ink.mid, 0.22); ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink.mid; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = ink.top; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  ctx.globalCompositeOperation = 'lighter';
  const back = ctx.createRadialGradient(cx, cy, 8, cx, cy, HEART_OUT + 24); back.addColorStop(0, hexA(ink.mid, 0.1 * Math.max(0.25, A.core))); back.addColorStop(0.75, hexA(ink.mid, 0.06)); back.addColorStop(1, hexA(ink.mid, 0));
  ctx.fillStyle = back; ctx.fillRect(cx - HEART_OUT - 26, cy - HEART_OUT - 26, (HEART_OUT + 26) * 2, (HEART_OUT + 26) * 2);
  // layer 3, the outer boundary, and layer 1, the core, turning against each other; light running round the boundary
  if (A.out > 0) { ctx.globalAlpha = 0.6 * A.out; heartBlit(heartCircle(ink, 'out'), cx, cy, -now / 26000 - (1 - A.out) * 1.2, 0.75 + 0.25 * A.out); }
  if (A.core > 0) { ctx.globalAlpha = 0.6 * A.core; heartBlit(heartCircle(ink, 'core'), cx, cy, now / 18000 + (1 - A.core) * 1.5, 0.6 + 0.4 * A.core); }
  ctx.globalAlpha = 1;
  for (const [a0, R] of [[350, HEART_CORE], [700, HEART_OUT]]) { const f = (A.t - a0) / 520; if (f > 0 && f < 1) { ctx.strokeStyle = hexA(ink.top, 0.7 * (1 - f)); ctx.lineWidth = 3 * (1 - f) + 0.5; ctx.beginPath(); ctx.arc(cx, cy, R * (0.7 + 0.45 * f), 0, Math.PI * 2); ctx.stroke(); } }   // (each circle's ignition: a ring of light swelling out and fading)
  if (A.t < 1400) for (let i = 0; i < 40; i++) { const f = ((A.t / 900) + i * 0.137) % 1, a0 = i * 2.39996, r = HEART_HUB + 6 + f * 14, al = Math.sin(f * Math.PI) * (1 - Math.max(0, (A.t - 900) / 500));   // (the first step: embers round the medallion)
    ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = i % 2 ? ink.top : ink.mid; ctx.fillRect(Math.round(cx + Math.cos(a0) * r), Math.round(cy + Math.sin(a0) * r - f * 6), 1.5, 1.5); }
  ctx.globalAlpha = 1;
  const sw = now / 2200 % (Math.PI * 2);
  for (let k = 0; k < 16; k++) { const a = sw - k * 0.04; ctx.strokeStyle = `rgba(255,255,255,${0.18 * A.out * (1 - k / 16)})`; ctx.lineWidth = 1.2 - k * 0.05; ctx.beginPath(); ctx.arc(cx, cy, HEART_OUT, a - 0.05, a); ctx.stroke(); }
  // layer 4, the gyroscope: three tilted rings turning slowly round the card
  for (let i = 0; i < 3; i++) if (A.orb[i] > 0) heartOrbit(cx, cy, (HEART_OUT + 8) * (0.55 + 0.45 * A.orb[i]), (26 + i * 4) * (0.55 + 0.45 * A.orb[i]), i * Math.PI / 3 + now / 30000 + (1 - A.orb[i]) * 2, now / 1600 + i * 2.1, ink, 0.4 * A.orb[i]);
  // sparks drifting up off the boundary
  for (let i = 0; i < 34; i++) {
    const k = ((now / (5200 + (i % 6) * 900)) + i * 0.171) % 1, a0 = i * 2.39996, x = cx + Math.cos(a0) * HEART_OUT + Math.sin(now / 1300 + i) * 4, y = cy + Math.sin(a0) * HEART_OUT * 0.9 - k * 46;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.75 * A.out; ctx.fillStyle = [ink.top, ink.mid, '#ffffff'][i % 3]; ctx.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2);
  }
  ctx.restore();
}
// a line's path: straight out from the outer ring, then a right-angle turn sideways, like the deck's traces
// C9 (2026-11-27): heartPath() removed here, it was never called.
function heartAlong(pts, f) {
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), tot = seg.reduce((x, y) => x + y, 0);
  let t = f * tot, j = 0; while (j < seg.length - 1 && t > seg[j]) t -= seg[j++]; const k = t / (seg[j] || 1); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k];
}
// the first share f of a path, as its own path
function heartPart(pts, f) {
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), tot = seg.reduce((x, y) => x + y, 0), out = [pts[0]];
  let acc = 0; for (let j = 0; j < seg.length; j++) { if (acc + seg[j] < f * tot) { out.push(pts[j + 1]); acc += seg[j]; } else { out.push(heartAlong(pts, f)); break; } }
  return out;
}
// (2026-11-27, the user: "the lines leading to the buff look nothing like the sample, and the card isn't centred to the circle and
// doesn't look like it's a part of it, it just looks like it's on top"). As the deck's Magic Circuit: the card is a round
// MEDALLION in the middle (its portrait in a ringed disc of its own metal, notches turning round the rim, a name plate under it),
// the rune core snug round it on the same centre; each line is one continuous circuit trace (dcVein) from the outer ring, with
// junction dots where it leaves the ring and at its bend, plugging into a BUFF TILE like a deck card place (its name and total,
// a soft glow under it, the nodes lit on that line as pips under it; a line with none yet is a dark, empty tile).
const HEART_HUB = 34, HEART_TILE = { w: 92, h: 30 };
function heartHub(c, cx, cy, ink, now) {
  const R = HEART_HUB;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(now / 9000); ctx.fillStyle = ink.mid;   // the notches, turning
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ctx.fillRect(-4, -R - 4, 8, 7); } ctx.restore();
  const gg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gg.addColorStop(0, ink.top); gg.addColorStop(0.5, ink.mid); gg.addColorStop(1, ink.line);
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink.line; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = ink.top; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, Math.PI * 2); ctx.stroke();
  const F = hsFrameMini(c); HEART_FLOAT.scale = HEART_FLOAT.big; hsPortrait(F, hsPal(c), cx, cy, R - 6, R - 6, 1, now || 1, c); HEART_FLOAT.scale = 1;
  ctx.strokeStyle = hexA(ink.line, 0.9); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 6, 0, Math.PI * 2); ctx.stroke();
  [ink.top, ink.mid, ink.top, ink.mid].forEach((col, i) => { const a = Math.PI / 4 + i * Math.PI / 2, x = cx + Math.cos(a) * (R - 2), y = cy + Math.sin(a) * (R - 2);
    ctx.fillStyle = ink.line; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); });
  // the name plate under it
  const str = `${HS_SHORT[hsTheme(c)] ? cardName(c).toUpperCase() : 'LEVEL CARD'} · LV ${c.hl.lv || 1}`, w = Math.max(80, ctw(str, 7) + 18), y = cy + R - 6;
  const pg = ctx.createLinearGradient(0, y, 0, y + 15); pg.addColorStop(0, ink.line); pg.addColorStop(1, '#0a0408');
  ctx.fillStyle = pg; rrect(ctx, cx - w / 2, y, w, 15, 4); ctx.fill(); ctx.strokeStyle = ink.mid; ctx.lineWidth = 1; rrect(ctx, cx - w / 2 + 0.5, y + 0.5, w - 1, 14, 4); ctx.stroke();
  hsNameText(str, cx, y + 7.5, 7, 0.04, ink);
}
// where each line goes: out from the outer ring, a right-angle turn, into its tile
function heartRoute(cx, cy, b, n) {
  const a = -Math.PI / 2 + b / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), s = [cx + dx * (HEART_RING + 2), cy + dy * (HEART_RING + 2)];
  if (Math.abs(dx) < 0.1) { const m = [cx, cy + dy * (HEART_RING + 18)], side = dy < 0 ? 1 : -1, t = { x: cx + side * 104, y: m[1] }; return { pts: [s, m, [t.x - side * HEART_TILE.w / 2, t.y]], tile: t, bend: m }; }
  const m = [cx + dx * (HEART_RING + 18), cy + dy * (HEART_RING + 18)], side = Math.sign(dx), t = { x: cx + side * 184, y: m[1] };
  return { pts: [s, m, [t.x - side * HEART_TILE.w / 2, t.y]], tile: t, bend: m };
}
function heartTile(Br, lit, t, ink, now, b) {
  const W = HEART_TILE.w, H = HEART_TILE.h, x = t.x - W / 2, y = t.y - H / 2, on = lit > 0, k = 0.5 + 0.5 * Math.sin(now / 520 + b);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, x + 2, y + 3, W, H, 5); ctx.fill();
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(t.x, t.y); ctx.scale(1, 0.5); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, W * 0.62); g.addColorStop(0, hexA(ink.mid, 0.12 + 0.06 * k)); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.fillRect(-W, -W, W * 2, W * 2); ctx.restore(); }
  const fg = ctx.createLinearGradient(0, y, 0, y + H); fg.addColorStop(0, on ? hexA(ink.line, 0.95) : 'rgba(26,16,24,0.95)'); fg.addColorStop(1, 'rgba(8,4,8,0.95)');
  ctx.fillStyle = fg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = on ? ink.mid : hexA(ink.mid, 0.3); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  ctx.strokeStyle = on ? hexA(ink.top, 0.5) : 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.6; rrect(ctx, x + 2.5, y + 2.5, W - 5, H - 5, 3); ctx.stroke();
  const v = +(lit * Br.per).toFixed(1);
  text(Br.name, t.x, y + 10, on ? '#fff4fa' : '#8a7a84', 8);
  { const vs = on ? `+${v}${Br.unit}` : 'not lit yet'; text(vs, t.x, y + 21, on ? ink.mid : '#6a5a64', fitSize(vs, W - 8, 7, 5.5)); }
  // the nodes lit on this line, as pips under the tile
  const show = Math.min(lit, 12), pw = 3, gap = 2, px0 = t.x - (show * (pw + gap) - gap) / 2 - (lit > 12 ? 8 : 0);
  for (let i = 0; i < show; i++) { ctx.fillStyle = ink.line; ctx.fillRect(px0 + i * (pw + gap) - 0.5, y + H + 3.5, pw + 1, pw + 1); ctx.fillStyle = i % 2 ? ink.mid : ink.top; ctx.fillRect(px0 + i * (pw + gap), y + H + 4, pw, pw); }
  if (lit > 12) text(`+${lit - 12}`, px0 + show * (pw + gap) + 8, y + H + 5.5, ink.mid, 7);
  ctx.restore();
}
function heartJunction(x, y, ink) { ctx.save(); ctx.fillStyle = hexA(ink.mid, 0.3); ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ink.mid; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 0.5, Math.round(y) - 0.5, 1, 1); ctx.restore(); }
function drawHeart(game, m, now) {
  const pr = game.profile, c = heartCard(pr), cx = VW / 2, cy = PMB.y + PMB.h / 2 + 2, B = { x: PMB.x - 28, y: PMB.y - 4, w: PMB.w + 56, h: PMB.h + 8 };
  ctx.fillStyle = 'rgba(10,6,12,0.78)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PMB.x - 30, PMB.y - 6, PMB.w + 60, PMB.h + 12, { fill: '#140c12' });
  const ink = c ? hsInk(c) : HS_INK.heart, t = now - (m.t0 || -1e9), E = (a, d) => heartEase(t, a, d);
  heartDepth(B, cx, cy, ink, now, { core: E(350, 450), out: E(700, 450), orb: [0, 1, 2].map(i => E(1050 + i * 180, 420)), t });
  ctx.save(); ctx.globalAlpha = E(0, 400); goldText("THE GODDESS'S HEART", VW / 2, PMB.y + 10, 13, { spacing: 2, glow: hexA(ink.mid, 0.5) }); ctx.restore();
  if (!c) { const warn = heartWarn(pr); if (warn) { const ww = ctw(warn, 8) + 20; ctx.fillStyle = 'rgba(20,10,6,0.9)'; rrect(ctx, VW / 2 - ww / 2, cy + 66, ww, 16, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,194,122,0.5)'; ctx.lineWidth = 1; rrect(ctx, VW / 2 - ww / 2 + 0.5, cy + 66.5, ww - 1, 15, 4); ctx.stroke(); } text(warn || `Not yours yet: the goddess sells her heart for ${HEART.price.toLocaleString()} Souls (her store, HER HEART tab)`, VW / 2, cy + 74, warn ? '#ffc27a' : '#e8dccb', 8); text('Esc: close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7); return; }
  const L = c.hl.lv || 1, nB = HEART.branches.length;
  HEART.branches.forEach((Br, b) => {
    const Rt = heartRoute(cx, cy, b, nB), lit = heartOnLine(L, b), at = 1500 + b * 110, lp = E(at, 420), tp = E(at + 330, 280);   // (this line runs out, then its tile opens)
    if (lp <= 0) return;
    const pts = lp < 1 ? heartPart(Rt.pts, lp) : Rt.pts;
    if (lit) dcVein(ctx, pts, ink.mid, now, 40 + b);
    else { ctx.save(); ctx.strokeStyle = hexA(ink.mid, 0.18); ctx.lineWidth = 0.9; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); }
    if (lp < 1) { const [hx, hy] = pts[pts.length - 1]; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 6); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }   // (the running head of the line)
    heartJunction(Rt.pts[0][0], Rt.pts[0][1], ink); if (lp > 0.3) heartJunction(Rt.bend[0], Rt.bend[1], ink);
    if (tp > 0) { ctx.save(); ctx.globalAlpha = tp; ctx.translate(Rt.tile.x, Rt.tile.y); ctx.scale(0.85 + 0.15 * tp, 0.85 + 0.15 * tp); ctx.translate(-Rt.tile.x, -Rt.tile.y); heartTile(Br, lit, Rt.tile, ink, now, b); ctx.restore(); }
  });
  { const h = E(0, 450); ctx.save(); ctx.globalAlpha = h; ctx.translate(cx, cy); ctx.scale(0.6 + 0.4 * h, 0.6 + 0.4 * h); ctx.translate(-cx, -cy); heartHub(c, cx, cy, ink, now); ctx.restore(); }   // (the medallion rises first)
  ctx.save(); ctx.globalAlpha = E(2250, 400);
  // (2026-12-19) the next node in plain words (its line, before → after), then the level, the kills to go and the nodes lit
  text(heartNextLine(L), VW / 2, PMB.y + PMB.h - 15, '#ffc8e0', 7.5);
  text(`LV ${L} · ${(c.hl.k || 0).toLocaleString()} / ${HSOUL.need(L).toLocaleString()} kills to LV ${L + 1} · ${heartNodes(L)} nodes lit${heartWon() ? ` + ${heartWon()} won` : ''}`, VW / 2, PMB.y + PMB.h - 4, '#e8e2cf', 7);
  ctx.restore(); text(t < HEART_ANIM.end ? 'Any key: skip' : 'Its passives always count, from its own slot · Esc: close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7);
}
// the pause menu: HEART, under ASCENSION
// (A9, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx; a hidden row is never pressed)
// I2 (batch 5, 2026-11-27): the row opens the inventory's ∞ LEVEL tab on the Heart (its one home: the numbers, its slot and the
// "Open her web" button for the passive web); Esc there comes back to this pause menu (zBack, js/zscreens.js)
{ pauseRowAdd({ id: 'heart', title: 'HEART', sub: "The Goddess's Heart on the ∞ LEVEL tab, and its passive web", col: HEART.col }, { after: 'ascension' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('heart');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) {
          const L = typeof levelCardsMenu === 'function' ? levelCardsMenu() : null;
          if (!L) { game.closeMenu(); game.openMenu(heartMenu()); return; }
          const at = lvcRows(game.profile).findIndex(r => r.th === 'heart'); if (at >= 0) L.cur = at;
          L.zBack = m; HS_VIEW = null; game.closeMenu(); game.openMenu(L); return;
        } } }
    return up(game, m, dt);
  }; }
// the Soul Altar: a seventh card
if (typeof SALT === 'object') { SALT.order.push('heart'); SALT.short.heart = 'Heart';
  const base = soulAltarPaths; soulAltarPaths = pr => { const out = base(pr), o = hsOwned(pr, 'heart'), s = pr.souls || 0;
    out.heart = { open: true, how: `The goddess sells her heart in her store (HEART tab) for ${HEART.price.toLocaleString()} Souls`,
      steps: [[s >= HEART.price || o, `Gather ${HEART.price.toLocaleString()} Souls`], [o, 'Buy it from the goddess']],
      line: o ? 'yours' : `${s.toLocaleString()} / ${HEART.price.toLocaleString()} Souls`, f: o ? 1 : Math.min(1, s / HEART.price) }; return out; };
  const sh = saltShort; saltShort = (t, p, pr) => t === 'heart' && !/yours/.test(p.line) ? `${Math.floor(Math.min(1, (pr.souls || 0) / HEART.price) * 100)}%` : sh(t, p, pr); }
// THE LEVEL CARDS PAGE (levelcards.js, the user: "the Goddess's Heart menu should be connected with level cards, right?"): with
// the Heart chosen there, its first button is "Set in the Heart slot", or once it is in, "Open its passive web" (Enter or a
// click), which opens the Heart screen; Esc on that screen comes back to the Level Cards page, on the Heart.
if (typeof lvcButtons === 'function') {
  { const base = lvcButtons; lvcButtons = (pr, c, m) => { const B = base(pr, c, m); if (!c || !c.hl || c.hl.theme !== 'heart') return B;
    return B.map(b => b.act === 'on' || b.act === 'off' ? { ...b, label: pr.heartSlot === c.uid ? 'Open her web' : 'Set in Heart slot', act: 'heart', col: hsInk(c).mid, primary: true, hint: 'Enter' } : b); }; }
  { const base = updateLevelCards; updateLevelCards = (game, m) => {
    const pr = game.profile, rows = lvcRows(pr), c = rows[m.cur] && rows[m.cur].c;
    if (c && c.hl && c.hl.theme === 'heart') {
      const b = lvcButtons(pr, c, m).find(x => x.act === 'heart'), k = navInput();
      if (b && !k.back && (k.ok || clicked(b.x, b.y, b.w, b.h))) {
        if (pr.heartSlot !== c.uid) heartSet(game, c);
        const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
      }
    }
    return base(game, m);
  }; }
  { const base = updateHeart; updateHeart = (game, m) => {
    if (m.from === 'lvcards' && navInput().back) { game.closeMenu(); const L = levelCardsMenu(); L.cur = m.lvCur || 0; L.backTab = m.backTab; L.zBack = m.zBack; game.openMenu(L); return; }
    return base(game, m);
  }; }
}
// its words on that page: "HEART · LV n" on its hand card, "in its Heart slot", how it grows, what Enter does and its WEB
// plate (it is never cast). A9 (2026-11-27): through levelcards.js's named word slot LVC_WORDS, not by matching drawn strings.
if (typeof LVC_WORDS === 'object') LVC_WORDS.hook = (key, c, d) => {
  const pr = window.GAME && GAME.profile;
  if (!pr || !c || !c.hl || c.hl.theme !== 'heart') return null;
  const inSlot = pr.heartSlot === c.uid, L = c.hl.lv || 1;
  if (key === 'handLv') return inSlot ? { s: `HEART · ${d.s}`, col: '#ffd23f' } : null;
  if (key === 'slotVal') return inSlot && !d.slot ? { s: 'in its Heart slot', col: '#ffd23f' } : null;
  if (key === 'hint') return { enter: 'passive web' };
  if (key === 'grows') return { s: 'Grows from kills while it is in its Heart slot' };
  if (key === 'power') return { icon: '◆', label: 'WEB', val: `${heartNodes(L)} nodes · next LV ${heartNextAt(L)}` };
  return null;
};

// SHE MOVES (2026-11-27, the user: "the character should move"): in the Heart's portrait, wherever it is drawn live (its screen's
// medallion and its big card; small cards pass no time and stay still) the goddess floats slowly up and down (a 2.2 s rise and
// fall), her loop plays a little slower, and a soft glow in the card's colours swells behind her with the float. In the
// medallion she is drawn a little larger (HEART_FLOAT.big).
const HEART_FLOAT = { ms: 2200, amp: 0.07, pace: 0.7, big: 1.18 };
{ const base = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (!c || hsTheme(c) !== 'heart' || !now) return base(F, P, cx, cy, rx, ry, k, now, c);
  const ink = hsInk(c), s = 0, sc = HEART_FLOAT.scale || 1;   // (2026-11-27, the user: "the goddess is moving, she shouldn't be", "still everywhere": no float, no loop, no swelling glow)
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#18173a'; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  const r0 = hsRng(77); for (let i = 0; i < 9; i++) { const a = r0() * Math.PI * 2, d = 0.45 + r0() * 0.5; ctx.fillStyle = i % 3 ? '#ffffff' : ink.top; ctx.fillRect(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), 1, 1); }
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, ry); g.addColorStop(0, hexA(ink.mid, 0.38 + 0.14 * s)); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.66, rx * (0.42 - 0.05 * s), ry * 0.08, 0, 0, Math.PI * 2); ctx.fill();   // (her shadow shrinks as she rises)
  if (!hsGoddess(true, cx, cy - ry * 0.04, rx * sc, ry * sc, 0)) monsterPreview(c.sp, cx - rx * 0.82, cy - ry * 0.8, rx * 1.64, ry * 1.5, 9, now, 'idle', 3);
  ctx.restore();
}; }
// THE MAGIC TECHNOLOGY BACKGROUND (same day, the user: "the background looks empty, this is magic technology"), all faint and
// slow, in the card's colours, under everything else on the Heart screen:
//   an etched circuit board across the whole board (hair-thin traces at right angles, tiny pads), painted once per colour set;
//   sparks of light now and then running along a few of its traces;
//   a rune-hex lattice behind the circle, fading out towards the edges, a few cells holding a rune;
//   a slow scan turning round the medallion, catching the lattice as it passes.
const HEART_TECH = {};
function heartBoard(B, cx, cy, ink) {
  const key = ink.mid + B.w + 'x' + B.h; if (HEART_TECH[key]) return HEART_TECH[key];
  const r = seededRng(4242), traces = [], step = 10, avoid = (x, y) => Math.hypot(x - cx, y - cy) < HEART_OUT + 34;
  for (let t = 0; t < 70 && traces.length < 46; t++) {
    let x = B.x + 8 + Math.round(r() * (B.w - 16) / step) * step, y = B.y + 8 + Math.round(r() * (B.h - 16) / step) * step; if (avoid(x, y)) continue;
    const pts = [[x, y]]; let dir = r() < 0.5 ? 0 : 1, ok = true;
    for (let s = 0, n = 2 + Math.floor(r() * 3); s < n; s++) {
      const len = (2 + Math.floor(r() * 6)) * step * (r() < 0.5 ? -1 : 1); if (dir === 0) x += len; else y += len;
      if (x < B.x + 6 || x > B.x + B.w - 6 || y < B.y + 6 || y > B.y + B.h - 6 || avoid(x, y)) { ok = false; break; }
      pts.push([x, y]); dir = 1 - dir;
    }
    if (ok && pts.length > 2) traces.push(pts);
  }
  const c = document.createElement('canvas'); c.width = Math.ceil(B.w * RES); c.height = Math.ceil(B.h * RES); const g = c.getContext('2d'); g.scale(RES, RES); g.translate(-B.x, -B.y);
  g.lineCap = 'square'; g.lineJoin = 'miter';
  for (const pts of traces) {
    g.strokeStyle = hexA(ink.mid, 0.13); g.lineWidth = 0.8; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    for (const [x, y] of [pts[0], pts[pts.length - 1]]) { g.fillStyle = hexA(ink.mid, 0.28); g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillStyle = hexA(ink.line, 0.9); g.fillRect(x - 0.5, y - 0.5, 1, 1); }
    for (let k = 1; k < pts.length - 1; k++) { g.fillStyle = hexA(ink.mid, 0.2); g.fillRect(pts[k][0] - 1, pts[k][1] - 1, 2, 2); }
  }
  // the rune-hex lattice round the centre
  const hx = document.createElement('canvas'), R = 160, S = R * 2; hx.width = hx.height = S * RES; const h = hx.getContext('2d'); h.scale(RES, RES); h.translate(R, R);
  const s = 9, w = Math.sqrt(3) * s; h.font = '6px serif'; h.textAlign = 'center'; h.textBaseline = 'middle';
  for (let q = -12; q <= 12; q++) for (let p = -12; p <= 12; p++) {
    const x = (p + (q % 2 ? 0.5 : 0)) * w, y = q * s * 1.5, d = Math.hypot(x, y); if (d > R - 10 || d < HEART_HUB + 4) continue;
    const a = 0.32 * (1 - d / R); h.strokeStyle = hexA(ink.mid, a); h.lineWidth = 0.6; h.beginPath();
    for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; k ? h.lineTo(x + Math.cos(an) * s, y + Math.sin(an) * s) : h.moveTo(x + Math.cos(an) * s, y + Math.sin(an) * s); } h.closePath(); h.stroke();
    if (r() < 0.16) { h.fillStyle = hexA(ink.top, a * 1.6); h.fillText(HEART_RUNES[Math.floor(r() * HEART_RUNES.length)], x, y + 0.5); }
  }
  return (HEART_TECH[key] = { c, traces, hex: hx, R });
}
function heartTech(B, cx, cy, ink, now, A) {
  const T = heartBoard(B, cx, cy, ink), on = Math.min(1, (A.t || 1e9) / 600);
  ctx.save(); ctx.globalAlpha = on; ctx.drawImage(T.c, B.x, B.y, B.w, B.h); ctx.restore();
  // a few sparks running along the board's traces
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) {
    const cyc = now / 3200 + k * 0.29, i = Math.floor(cyc * 1.7 + k * 11) % T.traces.length, f = cyc % 1, pts = T.traces[i];
    for (let j = 0; j < 8; j++) { const [x, y] = heartAlong(pts, Math.max(0, f - j * 0.02)), a = (1 - j / 8) * Math.sin(f * Math.PI) * on; ctx.fillStyle = j ? hexA(ink.mid, 0.6 * a) : `rgba(255,255,255,${0.9 * a})`; ctx.fillRect(Math.round(x) - (j ? 0.5 : 1), Math.round(y) - (j ? 0.5 : 1), j ? 1 : 2, j ? 1 : 2); }
  }
  // the hex lattice
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.75 * on; ctx.drawImage(T.hex, cx - T.R, cy - T.R, T.R * 2, T.R * 2); ctx.globalAlpha = 1;
  // (the turning scan that swept round over the lattice is gone: the user 2026-11-27, "remove that sonar effect")
  ctx.restore();
}
// HUD brackets on the buff tiles: corner marks just outside each tile, a thin tick line above it, and a status light that blinks
// slowly (lit lines only)
{ const base = heartTile; heartTile = (Br, lit, t, ink, now, b) => {
  base(Br, lit, t, ink, now, b);
  const W = HEART_TILE.w, H = HEART_TILE.h, x = t.x - W / 2 - 3, y = t.y - H / 2 - 3, w = W + 6, h = H + 6, L = 6, on = lit > 0;
  ctx.save(); ctx.strokeStyle = hexA(ink.mid, on ? 0.75 : 0.3); ctx.lineWidth = 1;
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.beginPath(); ctx.moveTo(px + sx * L, py); ctx.lineTo(px, py); ctx.lineTo(px, py + sy * L); ctx.stroke(); }
  ctx.fillStyle = hexA(ink.mid, on ? 0.5 : 0.2); for (let i = 0; i < 9; i++) ctx.fillRect(x + 10 + i * 4, y - 3, 1, i % 3 ? 1.5 : 2.5);
  if (on) { const k = 0.5 + 0.5 * Math.sin(now / 900 + b * 1.3); ctx.fillStyle = hexA(ink.top, 0.4 + 0.5 * k); ctx.fillRect(x + w - 8, y - 3.5, 2.5, 2.5); }
  ctx.restore();
}; }
// THE SIX LINES' EFFECTS (2026-11-27): each line gives heartBonus(pr, id), a share (0.12 = +12%), while the Heart is in its slot.
const heartBonus = (pr, id) => { const c = heartCard(pr), i = HEART.branches.findIndex(B => B.id === id); return c && i >= 0 ? (heartOwn(c.hl.lv || 1, i) + heartGift(pr, i)) * HEART.branches[i].per / 100 : 0; };
const heartRoll = x => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);   // (a share of a whole, rounded by chance)
// Fortune: a second chance at a card from a monster, worth the bonus share of its usual card drop
{ const base = onMonsterKill; onMonsterKill = (game, w, m, ...a) => { const r = base(game, w, m, ...a), f = heartBonus(game.profile, 'fortune');
  if (f && m && !m.mimic && Math.random() < CARD_DROP(m.tier || 0) * f) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
  return r; }; }
// Bounty: more gold from monsters and from the treasure hoards
{ const base = gainGold; gainGold = (game, w, m, mul = 1) => base(game, w, m, mul * (1 + heartBonus(game.profile, 'bounty'))); }
{ const base = takeHoard; takeHoard = (world, o) => { const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, r = base(world, o), b = pr ? heartBonus(pr, 'bounty') : 0;
  if (pr && b && (pr.gold || 0) > g0) pr.gold += Math.round(((pr.gold || 0) - g0) * b); return r; }; }
// Wisdom: more EXP, from everything that gives it
{ let done = false; (function wait() { const g = window.GAME; if (!g || !g.gainExp) { setTimeout(wait, 250); return; } if (done) return; done = true;
  const ge = g.gainExp; g.gainExp = (n, ...a) => ge(n > 0 ? heartRoll(n * (1 + heartBonus(g.profile, 'wisdom'))) : n, ...a); })(); }
// Soulkeeper: more Souls from every source (melting, the Hall of Echoes, the Monster Book, selling level cards, letters): each
// rise in pr.souls is topped up by the bonus share, checked four times a second
{ const S = { pr: null, last: 0 }; setInterval(() => { const g = window.GAME, pr = g && g.profile; if (!pr) return;
  const v = pr.souls || 0; if (S.pr !== pr) { S.pr = pr; S.last = v; return; }
  if (v > S.last) { const b = heartBonus(pr, 'soul'), add = b ? heartRoll((v - S.last) * b) : 0; if (add) { pr.souls = v + add; if (g.toast && add >= 5) g.toast(`Soulkeeper: +${add} Souls`, HEART.col); } }
  S.last = pr.souls || 0; }, 250); }
// Kinship: level cards gather their kills faster
{ const base = hsoulGain; hsoulGain = (game, w, n) => base(game, w, n > 0 ? heartRoll(n * (1 + heartBonus(game.profile, 'kin'))) : n); }
// Harvest: a chance of one more crop at every harvest, and one more fish on a catch
{ const base = seasonHarvest; seasonHarvest = (game, crop, ...a) => { const r = base(game, crop, ...a), b = heartBonus(game.profile, 'harvest');
  if (b && crop && Math.random() < b) { addItem(game.profile, crop, 1); game.toast(`Harvest: one more ${ITEMS[crop] ? ITEMS[crop].name : crop}`, HEART.col); } return r; }; }
{ const base = catchFish; catchFish = (game, m, ...a) => { const r = base(game, m, ...a), b = heartBonus(game.profile, 'harvest');
  if (b && m && m.got && Math.random() < b) { addItem(game.profile, m.got[0], 1); game.toast(`Harvest: one more ${ITEMS[m.got[0]].name}`, HEART.col); } return r; }; }
// ITS CARD SHOWS ITS WEB, NOT A SPELL (2026-11-27, the user said BUILD IT to cleaning up its card): it is never cast and gives
// no combat passive, so its card's boxes show the web (hollowsoul.js asks heartWeb): nodes lit, the level of the next node and
// its strongest line; it has no card passive (the Hollow Sage's dodge it was built on never applied, and now is not shown).
function heartWeb(c) {
  const L = (c && c.hl && c.hl.lv) || 1; let bi = 0, bv = -1;
  HEART.branches.forEach((B, i) => { const v = heartOnLine(L, i) * B.per; if (v > bv) { bv = v; bi = i; } });
  const B = HEART.branches[bi], v = +bv.toFixed(1);
  return { nodes: heartNodes(L), next: heartNextAt(L), best: `${B.name} +${v}%`, bestName: B.name, bestV: `+${v}%`, bestShort: B.name.slice(0, 4) };
}
{ const base = cardPassives; cardPassives = c => c && c.hl && c.hl.theme === 'heart' ? [] : base(c); }

