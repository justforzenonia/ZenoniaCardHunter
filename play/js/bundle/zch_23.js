'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_23.js'] = 1;
// ==== js/heart.js ====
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
const heartOnLine = (L, b) => { const n = heartNodes(L), B = HEART.branches.length; return Math.floor(n / B) + (b < n % B ? 1 : 0); };
const heartNextAt = L => { let l = L + 1; while (heartNodes(l) === heartNodes(L)) l++; return l; };
// the card back's list: the six lines
HS_LADDERS.heart = HEART.branches.map((B, i) => [i + 1, B.name]);
HS_POWER_SETS.heart = HEART.branches.map((B, i) => [i + 1, `${B.name} line`, L => `+${+(heartOnLine(L, i) * B.per).toFixed(1)}${B.unit} (${heartOnLine(L, i)} nodes)`, null, 0]);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl && c.hl.theme === 'heart') { s.name = 'Passive web'; s.el = 'holy'; s.hholy = true; } return s; }; }
const heartCard = pr => pr && pr.heartSlot && [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.uid === pr.heartSlot && c.hl) || null;
// THE PASSIVES, on top of everything else
{ const base = profileStats; profileStats = pr => { const st = base(pr), c = heartCard(pr); if (c) { const L = c.hl.lv || 1; HEART.branches.forEach((B, i) => { const n = heartOnLine(L, i) * B.per; if (n && B.apply) B.apply(st, n); }); } return st; }; }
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
GD.tabs.push('HER HEART');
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
  pr.souls -= HEART.price; pr[HEART.key] = true; if (typeof unlock === 'function') unlock(game, 'heart'); if (typeof lvSend === 'function') lvSend(game, 'heart', 'bought'); else { const c = makeHollowCard('heart'); pr.cards.push(c); pr.heartSlot = c.uid; }   // (by letter, lvmail.js: it takes its slot when you take it out)
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 46, t: 0, col: HEART.col }, { x: p.x, y: p.y, r: 28, t: -140, col: '#ffffff' });
  game.toast("She seals her heart in a letter for you: the GODDESS'S HEART is in your mailbox", HEART.col); game.save();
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
  wrap('A level card with no rank. It sits in its own Heart slot and is never cast: six lines of light grow outward from it, Vigor, Might, Focus, Guard, Keen and Grace, and every few levels a new node lights on one of them, for good.', tw, 7.5)
    .slice(0, 7).forEach((l, i) => text(l, tx, y0 + 28 + i * 11, '#e8dccb', 7.5, 'left'));
  text('One of a kind. It grows with every kill, for ever.', tx, y0 + 112, '#c9b89a', 7, 'left');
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
  const pr = game.profile, c = heartCard(pr), cx = VW / 2, cy = PM.y + PM.h / 2 + 2, B = { x: PM.x - 28, y: PM.y - 4, w: PM.w + 56, h: PM.h + 8 };
  ctx.fillStyle = 'rgba(10,6,12,0.78)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PM.x - 30, PM.y - 6, PM.w + 60, PM.h + 12, { fill: '#140c12' });
  const ink = c ? hsInk(c) : HS_INK.heart, t = now - (m.t0 || -1e9), E = (a, d) => heartEase(t, a, d);
  heartDepth(B, cx, cy, ink, now, { core: E(350, 450), out: E(700, 450), orb: [0, 1, 2].map(i => E(1050 + i * 180, 420)), t });
  ctx.save(); ctx.globalAlpha = E(0, 400); goldText("THE GODDESS'S HEART", VW / 2, PM.y + 10, 13, { spacing: 2, glow: hexA(ink.mid, 0.5) }); ctx.restore();
  if (!c) { text(`Not yours yet: the goddess sells her heart for ${HEART.price.toLocaleString()} Souls (her store, HER HEART tab)`, VW / 2, cy + 74, '#e8dccb', 8); text('Esc: close', VW / 2, PM.y + PM.h + 10, '#9a917c', 7); return; }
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
  const nx = heartNextAt(L); ctx.save(); ctx.globalAlpha = E(2250, 400);
  text(`${heartNodes(L)} nodes lit · the next lights at level ${nx} · ${(c.hl.k || 0).toLocaleString()} / ${HSOUL.need(L).toLocaleString()} kills`, VW / 2, PM.y + PM.h - 4, '#e8e2cf', 7);
  ctx.restore(); text(t < HEART_ANIM.end ? 'Any key: skip' : 'Its passives always count, from its own slot · Esc: close', VW / 2, PM.y + PM.h + 10, '#9a917c', 7);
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
    out.heart = { open: true, how: `The goddess sells her heart in her store (HER HEART tab) for ${HEART.price.toLocaleString()} Souls`,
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
const heartBonus = (pr, id) => { const c = heartCard(pr), i = HEART.branches.findIndex(B => B.id === id); return c && i >= 0 ? heartOnLine(c.hl.lv || 1, i) * HEART.branches[i].per / 100 : 0; };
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


;
// ==== js/calmpop.js ====
'use strict';
// FEWER POP-UPS (2026-11-27, the user: "too much going on screen with pop-ups"; said BUILD IT to: one message at a time, small
// things to the log, no "+G" over every kill, calmer big cards and banners, and a POP-UPS setting). SETTINGS > POP-UPS:
//   FEW (the default)  only the newest message shows, a little shorter; small passive messages (pickups, +Souls / +coins / +gold,
//                      progress counts, level-card and Heart progress, bonus harvests, hunting heads-ups) go quietly to the
//                      journal's log instead of the screen; no "+12 G" floats over defeated monsters (the HUD's gold counts it);
//                      one big story card per sitting, and none while a fight is close (it waits, then the next ones are logged);
//                      an area's banner only the first time you find it (its name is always on the HUD), a zone's when you
//                      first arrive in it this sitting.
//   ALL                as before.
// Feedback for something you just did (a key press, a click, a menu) is never sent to the log.
const CALM = { life: 2200, few: () => (SET.popups || 'few') === 'few',
  minor: [/^Found /, /^\+\d/, /^★ \+\d+ summon coin/, /^Soulkeeper:/, /^Harvest: one more/, /lights a new node/, /^Weekly challenges: \d/,
    /^Hollow Fragment \d/, /^Elite nearby/, /^New for your Monster Book/, /^★ Your target is near/, /\(upgrade\)$/, / equipped to [QER]$/,
    /Renown/, /^Caught /, /^The net also/, /^☆ Monster of the Day/, /^A treasure chest/, /prowls/, /^New mail/, /^Sent to Storage/] };
if (!['few', 'all'].includes(SET.popups)) SET.popups = 'few';
{ const at = SET_ROWS.findIndex(R => R.id === 'tips');
  SET_ROWS.splice(at >= 0 ? at + 1 : SET_ROWS.length, 0, { id: 'popups', name: 'POP-UPS', steps: ['few', 'all'], label: v => (v === 'all' ? 'All' : 'Few  (calm)') }); }
// 1. small things to the log (passive ones only: not raised by a key, a click or an open menu)
let calmInputAt = -1e9;
addEventListener('keydown', () => { calmInputAt = performance.now(); }, true);
addEventListener('pointerdown', () => { calmInputAt = performance.now(); }, true);
(function calmWrap() {
  const g = window.GAME; if (!g || !g.toast) { setTimeout(calmWrap, 200); return; }
  const t0 = g.toast;
  g.toast = function (str, col) {
    const s = String(str), ev = window.event, mine = (ev && /^(key|pointer|mouse|click|touch)/.test(ev.type)) || this.menu || performance.now() - calmInputAt < 400;
    if (CALM.few() && !mine && CALM.minor.some(re => re.test(s))) { if (typeof logAdd === 'function') logAdd(this, s, col); return; }
    return t0.call(this, str, col);
  };
})();
// LIST2 item 4: a GUIDANCE toast (calmPriorityToast: Grandpa's errand, firstday.js) lives its full life and a little longer
// (CALM_PRIO.slow), is never cut short by a newer one, and the next message waits until it has gone; a First Steps tick
// waits CALM_PRIO.after more after it. Marked by its words (game.toast takes only words and a colour; several wrappers pass it on).
const CALM_PRIO = { words: new Map(), slow: 0.45, after: 1500, end: -1e9 };
function calmPriorityToast(game, str, col) {
  if (!game || !game.toast) return;
  CALM_PRIO.words.set(String(str), performance.now());
  for (const [k, at] of CALM_PRIO.words) if (performance.now() - at > 60000) CALM_PRIO.words.delete(k);
  game.toast(str, col);
}
// 2. one message at a time: the older ones fade out early, and every message is a little shorter
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME, now = performance.now();
  if (G && G.toasts) {
    let up = false;
    for (const t of G.toasts) {
      if (t.calmPrio == null) { t.calmPrio = CALM_PRIO.words.has(String(t.str)); if (t.calmPrio) CALM_PRIO.words.delete(String(t.str)); }
      if (t.calmPrio) { up = true; t.t -= (dt || 0) * CALM_PRIO.slow; }
    }
    if (up) { CALM_PRIO.end = now; G.toastNext = Math.max(G.toastNext || 0, now + 120); G.newsNext = Math.max(G.newsNext || 0, now + 120); }
    const W = G.toastWait;
    if (!up && W && W.length && /^✔ First steps/.test(String(W[0][0])) && now - CALM_PRIO.end < CALM_PRIO.after) { G.toastNext = Math.max(G.toastNext || 0, CALM_PRIO.end + CALM_PRIO.after); G.newsNext = Math.max(G.newsNext || 0, CALM_PRIO.end + CALM_PRIO.after); }
  }
  if (G && G.toasts && CALM.few()) { TOAST_LOOK.life = CALM.life; const n = G.toasts.length; G.toasts.forEach((t, i) => { if (i < n - 1 && !t.calmPrio && t.t < CALM.life - 300) t.t = CALM.life - 300; }); }
  else TOAST_LOOK.life = 2600;
  return base(dt);
}; }
// 3. no "+12 G" over every defeated monster
{ const base = floatText; floatText = (world, x, y, str, ...a) => (CALM.few() && /^\+\d[\d,]* G$/.test(String(str)) ? undefined : base(world, x, y, str, ...a)); }
// 4. big story cards: one per sitting, never while a fight is close (it waits); later ones go to the log
const calmFight = g => { const w = g.world, p = w && w.player; return !!(p && w.actors && w.actors.some(o => o !== p && !o.dead && o.team !== p.team && o.kind !== 'npc' && Math.hypot(o.x - p.x, o.y - p.y) < 170)); };
// LIST2 item 3: an onboarding card (card.calmExempt: the FIRST STEPS welcome, firstgoals.js; YOUR JOURNEY, unlocks.js) always
// shows: it still waits out a close fight, but never goes to the log, and it is never pushed out of the waiting spot
{ let shown = 0, held = [];
  const calmLog = (game, C) => { if (typeof logAdd === 'function') logAdd(game, [C.head, C.title, C.line].filter(Boolean).join(' · '), '#ffe9a8'); };
  const base = drawGoalCard; drawGoalCard = (game, now, ...a) => {
    if (!CALM.few()) return base(game, now, ...a);
    const C = game.goalCard;
    if (C && !C.calmSeen) {
      const ex = !!C.calmExempt;
      if (!ex && shown >= 1) { calmLog(game, C); game.goalCard = null; return false; }
      if (calmFight(game) || held.length) {
        // (waiting: an onboarding card joins the line; another card takes the place of a waiting one that is not onboarding)
        if (ex) held.push(C);
        else { const i = held.findIndex(H => !H.calmExempt); if (i >= 0) { calmLog(game, held[i]); held[i] = C; } else if (!held.length) held.push(C); else calmLog(game, C); }
        game.goalCard = null; return false;
      }
      C.calmSeen = true; C.at = now; shown++;
    }
    if (!game.goalCard && held.length && !calmFight(game)) { const H = held.shift(); if (H.calmExempt || shown < 1) { game.goalCard = H; H.calmSeen = true; H.at = now; shown++; } else calmLog(game, H); }
    return base(game, now, ...a);
  }; }
// 5. banners: an area's only when you first find it; a zone's on your first arrival there this sitting
{ const zones = new Set();
  const base = journeyEnter; journeyEnter = (game, w, R, prevR, ...a) => {
    const r = base(game, w, R, prevR, ...a), B = game.banner; if (!CALM.few() || !B) return r;
    if (B.kind === 'chapter') { if (zones.has(R.zone)) game.banner = null; else zones.add(R.zone); }
    else if (B.kind === 'area' && !B.discovered) game.banner = null;
    return r;
  }; }

;
// ==== js/lvmail.js ====
'use strict';
// LEVEL CARDS COME BY MAIL (2026-11-27, the user: "add a check people get their level card delivered to mail"; chose all three):
//   1. EVERY LEVEL CARD BY LETTER: one won any way (Velmoth's drop, the forge, the Twilight Goddess, the goddess store, a gift)
//      arrives as a letter in the mailbox instead of straight into your cards; you take it out there. (game.pickup of a level card
//      becomes a letter, except while a letter is being claimed.) Each is noted in pr.lvEarned[theme] = { at, by, claimed }.
//   2. A SAFETY CHECK: now and then (with the mailbox's own check) every level card you have earned but do not hold, with no
//      letter for it waiting, is sent again ("a letter that went astray"). Earned means: noted in pr.lvEarned, or its rule is met
//      (the Holy Goddess's month, the story's end for Thank You, Ascension 10, 8 weekly weeks, the Heart bought, the Twilight
//      Goddess beaten).
//   3. A CHECKLIST: lvMailState(pr, theme) says where each card's letter is (not earned / waiting in the mailbox / received on a
//      date); the Soul Altar shows it under each card's path.
const LVMAIL = { claiming: false, every: 5000, last: 0,
  from: { dark: 'Velmoth, the Hollow Sage', holy: 'The golden stair', thanks: 'The Puddle Slime', twilight: 'The Twilight Goddess', star: 'A falling star', moon: 'The Moonwatch Warden', heart: 'The goddess' },
  text: theme => `A level card for you, hunter: the ${HS_NAMES[theme] || 'level card'}. It has no rank and grows with every kill, for ever. There is only one, and it is yours. Take it out of this letter.` };
const lvEarned = pr => pr.lvEarned = pr.lvEarned || {};
const lvLetterFor = (pr, theme) => (pr.mail || []).find(M => !M.claimed && ((M.gifts && M.gifts.cards) || []).some(c => c && c.hl === theme));
function lvSend(game, theme, by, again) {
  const pr = game.profile; if (!pr || hsOwned(pr, theme) || lvLetterFor(pr, theme)) return;
  const E = lvEarned(pr); E[theme] = E[theme] || { at: Date.now(), by }; E[theme].sent = Date.now();
  sendMail(game, { title: again ? `${HS_NAMES[theme]}: a letter that went astray` : `A level card: ${HS_NAMES[theme]}`, from: LVMAIL.from[theme] || '', text: LVMAIL.text(theme), gifts: { cards: [{ hl: theme }] } });
}
// 1. a level card picked up becomes a letter
(function lvWrap() {
  const g = window.GAME; if (!g || !g.pickup) { setTimeout(lvWrap, 200); return; }
  const base = g.pickup;
  g.pickup = function (d, ...a) {
    if (d && d.kind === 'card' && d.item && d.item.hl && !LVMAIL.claiming && this.profile) { lvSend(this, hsTheme(d.item), 'won'); return; }
    return base.call(this, d, ...a);
  };
})();
{ const base = mailClaim; mailClaim = (game, M, ...a) => {
  const lv = ((M && M.gifts && M.gifts.cards) || []).filter(c => c && c.hl).map(c => c.hl);
  LVMAIL.claiming = true; let r; try { r = base(game, M, ...a); } finally { LVMAIL.claiming = false; }
  const pr = game.profile;
  if (r && pr) for (const t of lv) { const E = lvEarned(pr); E[t] = E[t] || { at: M.at || Date.now(), by: 'mail' }; E[t].claimed = Date.now();
    if (t === 'heart' && typeof heartCard === 'function' && !heartCard(pr)) { const c = pr.cards.find(x => x.hl && hsTheme(x) === 'heart'); if (c) pr.heartSlot = c.uid; } }
  return r;
}; }
// 2. the safety check: earned but not held, and no letter waiting: send it again
const LV_RULES = {
  holy: pr => !!(pr.mailKeys || {}).holyGoddess,
  thanks: pr => !!(pr.story && pr.story.done) && !!(pr.mailKeys || {})[typeof TY === 'object' ? TY.key : 'thanksCard'],
  star: pr => ((pr.asc && pr.asc.lv) || 0) >= 10,
  moon: pr => (pr.wrWeeks || 0) >= 8,
  heart: pr => !!pr.heartBought,
  twilight: pr => typeof raidState === 'function' && ((raidState(pr).goddess || {}).clears || 0) > 0,
};
function lvCheck(game) {
  const pr = game.profile, now = Date.now(); if (!pr || typeof sendMail !== 'function' || now - LVMAIL.last < LVMAIL.every) return; LVMAIL.last = now;
  for (const t of Object.keys(HS_NAMES)) {
    const earned = !!lvEarned(pr)[t] || (LV_RULES[t] && LV_RULES[t](pr));
    if (earned && !hsOwned(pr, t) && !lvLetterFor(pr, t)) lvSend(game, t, 'rule', true);
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); lvCheck(game); return r; }; }
// 3. where a card's letter is, for the checklist
function lvMailState(pr, t) {
  const E = lvEarned(pr)[t], own = hsOwned(pr, t), L = lvLetterFor(pr, t);
  if (L) return { k: 'waiting', line: 'Its letter is waiting in your mailbox' };
  if (own) { const at = E && (E.claimed || E.at); return { k: 'got', line: at ? `Received ${new Date(at).toLocaleDateString()}` : 'Received' }; }
  return { k: 'none', line: 'Its letter comes when you earn it' };
}
// the goddess store's Heart and the forge now send letters too (they called pickup or pushed the card)
if (typeof HEART === 'object') HEART.byMail = true;

;
// ==== js/rank.js ====
'use strict';
// THE RANKING BOARD (2026-11-27, the user: "add a ranking board: how many days it took to reach the end game"; chose both kinds,
// "if they want to upload the win days with their name they can", and all three finish lines). Pause menu > RANKING.
//   FINISH LINES  story (the Sun Sovereign falls: pr.story.done), lv100 (level MAX_LV), ch6 (Chapter VII, the last chapter:
//                 G8, 2026-11-27, every chapter done, Chapter VI and the Homecoming epilogue both; the id stays 'ch6' so saved
//                 results, this device's list and the server's board, which knows the lines story / lv100 / ch6, still read). Each is written once in pr.finish[line] = { at, days, playMs, est } when first reached:
//                 days = calendar days from the hero's first day (pr.born) to that day, counting both; playMs = play time then.
//   FIRST DAY     pr.born, set when a hero is new; an older hero gets its earliest known play day (pr.playDays, the Holy
//                 Goddess's month start) and is marked est ("about"). A line already reached before this was added is also
//                 marked est: the day is the day it was first seen, so the count is an upper bound.
//   THIS DEVICE   every finish of every hero played here, kept apart from the save (localStorage zch_rank) so it survives a new
//                 game; fastest first.
//   ONLINE        through the game server (tools/serve.py /rank/): only results you choose to SHARE, with your hero's name; one
//                 per device and line, the best kept. Nothing is sent unless you press SHARE.
// (G8: the third line is the last chapter, Chapter VII · Homecoming, with Chapter VI done too; its id stays 'ch6')
const RANK = { lines: ['story', 'lv100', 'ch6'], names: { story: 'The Sun Sovereign', lv100: `Level ${MAX_LV}`, ch6: 'Chapter VII' },
  sub: { story: 'the story’s end', lv100: 'the level cap', ch6: 'every chapter, the Homecoming too' }, col: '#ffd27a', key: 'zch_rank', ridKey: 'zch_rank_id' };
// LIST2 item 10 (2026-11-28): each save slot shares on the online board under its own id (slot 1 keeps 'zch_rank_id', slot 2
// uses 'zch_rank_id_s2', core.js saveSlotTag), so a slot 2 hero no longer replaces slot 1's line. The device list (zch_rank) stays shared.
RANK.ridKey = saveSlotTag(RANK.ridKey);
const rankDayMs = d => d * 864e5 + new Date(d * 864e5).getTimezoneOffset() * 60000;   // (local midnight of day number d, as dayNo counts)
function rankBorn(pr) {
  if (pr.born) return pr.born;
  const P = pr.playDays || {}, days = Object.keys(P).filter(k => /^\d+$/.test(k)).map(Number), cands = [];
  if (days.length) cands.push(rankDayMs(Math.min(...days)));
  if (P._pruned) cands.push(rankDayMs(+P._pruned - 7));
  if (pr.hsStart) cands.push(pr.hsStart);
  const fresh = (pr.playMs || 0) < 10 * 60000 && (pr.lv || 1) <= 2;
  pr.born = fresh || !cands.length ? Date.now() : Math.min(...cands); pr.bornEst = !fresh;
  return pr.born;
}
const rankDays = (pr, at) => Math.max(1, dayNo(at) - dayNo(rankBorn(pr)) + 1);
const rankHeroId = pr => pr.heroId || (pr.heroId = 'h' + Math.round(rankBorn(pr)).toString(36) + (pr.cls || ''));   // (from the hero's first day, so it stays the same even before the save is written)
function rankReached(pr, line) {
  if (line === 'story') return !!(pr.story && pr.story.done);
  if (line === 'lv100') return (pr.lv || 1) >= MAX_LV;
  // G8: the last story chapter (the last in CHAPTERS, Chapter VI) is complete and so is Chapter VII · Homecoming (homecoming.js)
  if (line === 'ch6') {
    if (typeof CHAPTERS === 'undefined' || !CHAPTERS.length || !pr.story) return false;
    const i = CHAPTERS.length - 1, last = pr.story.ch > i || pr.story.step === -2;
    return last && !!(pr.homecoming && pr.homecoming.step === 'done');
  }
  return false;
}
const rankLocal = () => { try { return JSON.parse(localStorage.getItem(RANK.key) || '[]'); } catch (e) { return []; } };
function rankKeep(pr, line, F) {
  const L = rankLocal().filter(e => !(e.hero === rankHeroId(pr) && e.line === line));
  L.push({ hero: rankHeroId(pr), name: (pr.look && pr.look.name) || 'Hero', cls: (CLASSES[pr.cls] || {}).name || '', line, days: F.days, playMs: F.playMs, at: F.at, est: !!F.est });
  try { localStorage.setItem(RANK.key, JSON.stringify(L.slice(-200))); } catch (e) {}
}
// each second: write a finish line the first time it is reached
function rankTick(game) {
  const pr = game.profile; if (!pr || game.scene !== 'world') return;
  rankBorn(pr); const F = pr.finish = pr.finish || {}, first = !pr.finishSeen; pr.finishSeen = true; let changed = false;
  for (const line of RANK.lines) {
    if (F[line] || !rankReached(pr, line)) continue;
    const at = Date.now(); F[line] = { at, days: rankDays(pr, at), playMs: Math.round(pr.playMs || 0), est: !!pr.bornEst || first };
    rankKeep(pr, line, F[line]); changed = true;
    if (!first) game.toast(`${RANK.names[line]} reached in ${F[line].days} day${F[line].days === 1 ? '' : 's'}! See it on the RANKING board (pause menu)`, RANK.col);
  }
  if (changed) game.save();
}
setInterval(() => { try { if (window.GAME) rankTick(GAME); } catch (e) {} }, 1000);
// the online board
const rankRid = () => { try { let r = localStorage.getItem(RANK.ridKey); if (!r) { r = 'r' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(RANK.ridKey, r); } return r; } catch (e) { return 'r' + Math.random().toString(36).slice(2); } };
async function rankCall(path, body) {
  const r = await fetch(typeof srvUrl === 'function' ? srvUrl(path) : path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 400) throw new Error('http ' + r.status); return r.json();
}
// THE SCREEN (2026-11-27, the user: "the menu for ranking looks flat"; "it's online and use the magic circuit effect"; "add a globe
// being projected"; BUILD IT to the mock-up). Online first: a globe of light projected from a crystal on a stone-and-gold
// dais at the left (it turns slowly; a pin for each hunter who shared, the top three in gold, silver and bronze), circuit
// lines (deckcircuit.js dcVein) from its edge to the top three, raised plates with medals for the list on the right, the
// three finish lines as pills at the top, and YOUR HERO in a sunken panel at the bottom with the SHARE button. If the game
// server can't be reached, the list shows the heroes played on this device instead. Text follows the readable-text rule:
// 7.5 px or more, near-white, on dark backings over the background.
const RG = { holo: 0.65, sphere: 0.766, tone: null, gx: 150, gy: 132, R: 60, pt: 248, lx: 300, lw: 318, ly: 48, lb: 288, land: null, crystal: 0,
  pills: [{ x: 300, y: 22, w: 96, h: 16 }, { x: 402, y: 22, w: 84, h: 16 }, { x: 492, y: 22, w: 84, h: 16 }],
  share: { x: 506, y: 306, w: 100, h: 20 }, labels: ['Sun Sovereign', `Level ${MAX_LV}`, 'Chapter VII'],
  med: [['#ffe08a', '#9a6a10', '#ffd27a'], ['#f0f2fa', '#6a6e80', '#d8dcf0'], ['#f0b888', '#7a4220', '#e0a878']] };
const rankMenu = () => ({ type: 'rank', line: 0, scroll: 0, online: {}, tried: {}, offline: {}, busy: false, msg: '' });
const rankFmtTime = ms => { const h = Math.floor((ms || 0) / 3600000), m = Math.floor((ms || 0) / 60000) % 60; return h ? `${h}h ${m}m` : `${m}m`; };
const rankOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// the rows to show: the online board, or this device's heroes when the server can't be reached
function rankData(game, m) {
  const line = RANK.lines[m.line], O = m.online[line];
  if (O && O.top) return { rows: O.top, n: O.n || O.top.length, online: true };
  if (m.offline[line]) { const rows = rankLocal().filter(e => e.line === line).sort((a, b) => a.days - b.days || a.playMs - b.playMs); return { rows, n: rows.length, online: false }; }
  return null;
}
function rankIsMe(pr, line, e, D) {
  const F = (pr.finish || {})[line]; if (!F) return false;
  if (!D.online) return e.hero === rankHeroId(pr);
  return !!(pr.rankShared && pr.rankShared[line]) && e.name === ((pr.look && pr.look.name) || 'Hero') && e.days === F.days;
}
function rankLoad(m, line) {
  if (m.busy) return; m.busy = true; m.tried[line] = true; m.msg = '';
  rankCall(`rank/list?line=${line}`).then(r => { if (r.err) { m.offline[line] = true; m.msg = r.err; } else m.online[line] = r; })
    .catch(() => { m.offline[line] = true; }).finally(() => { m.busy = false; });
}
function rankShare(game, m) {
  const pr = game.profile, line = RANK.lines[m.line], F = (pr.finish || {})[line];
  if (!F) { m.msg = `Reach ${RANK.names[line]} first`; return; }
  if (m.busy) return; m.busy = true; m.msg = 'Sharing…';
  rankCall('rank/post', { rid: rankRid(), name: (pr.look && pr.look.name) || 'Hero', cls: (CLASSES[pr.cls] || {}).name || '', line, days: F.days, playMs: F.playMs, est: !!F.est })
    .then(r => { if (r.err) { m.msg = r.err; return; } pr.rankShared = pr.rankShared || {}; pr.rankShared[line] = true; pr.rankPlace = pr.rankPlace || {}; pr.rankPlace[line] = r.place; game.save();
      m.msg = `Shared: you are ${rankOrd(r.place)} on the online board`; delete m.online[line]; m.offline[line] = false; m.busy = false; rankLoad(m, line); })
    .catch(() => { m.msg = 'Could not reach the game server'; }).finally(() => { m.busy = false; });
}
// the rows' places on screen: the top three taller, then as many as fit, from the scroll
function rankLayout(D, scroll) {
  const out = []; let y = RG.ly;
  for (let i = scroll; D && i < D.rows.length; i++) { const h = i < 3 ? 30 : 23; if (y + h > RG.lb) break; out.push({ i, y, h }); y += h + 5; }
  return out;
}
function updateRank(game, m) {
  const k = navInput(); if (k.back) { game.closeMenu(); return; }
  const to = i => { if (i !== m.line) { m.line = i; m.scroll = 0; m.msg = ''; } };
  if (k.l) to((m.line + 2) % 3); if (k.r) to((m.line + 1) % 3);
  if (hit('KeyQ')) to((m.line + 2) % 3); if (hit('KeyE') || hit('Tab')) to((m.line + 1) % 3);
  RG.pills.forEach((P, i) => { if (clicked(P.x, P.y, P.w, P.h)) to(i); });
  const line = RANK.lines[m.line]; if (!m.tried[line] && !m.busy) rankLoad(m, line);
  const D = rankData(game, m), n = D ? D.rows.length : 0, fit = rankLayout(D, m.scroll).length;
  if (k.u) m.scroll = Math.max(0, m.scroll - 1); if (k.d && m.scroll + fit < n) m.scroll++;
  const B = RG.share; if (clicked(B.x, B.y, B.w, B.h) || k.ok) rankShare(game, m);
}
// ---- drawing
function rgBack(now) {
  const g = ctx.createRadialGradient(VW * 0.25, VH * 0.42, 10, VW * 0.5, VH * 0.5, VW * 0.8);
  g.addColorStop(0, '#221c40'); g.addColorStop(0.55, '#0f0c20'); g.addColorStop(1, '#05040a'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.strokeStyle = 'rgba(150,130,230,0.055)'; ctx.lineWidth = 0.6; const R = 12, hw = R * Math.sqrt(3);
  for (let row = 0, y = 0; y < VH + R; row++, y += R * 1.5) for (let x = (row % 2 ? hw / 2 : 0); x < VW + hw; x += hw) {
    ctx.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  const r = seededRng(909);
  for (let n = 0; n < 7; n++) {
    let x = 20 + r() * (VW - 40), y = 20 + r() * (VH - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(18, Math.min(VW - 18, x + (r() - 0.5) * 160)); else y = Math.max(18, Math.min(VH - 18, y + (r() - 0.5) * 120)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    ctx.strokeStyle = 'rgba(140,120,230,0.13)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,150,255,0.28)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(170,150,255,0.45)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(a - 1.5, b - 1.5, 3, 3);
    if (n % 2 === 0) { const [a, b] = heartAlong(pts, ((now / 6000) + n * 0.31) % 1); ctx.fillStyle = 'rgba(230,220,255,0.8)'; ctx.beginPath(); ctx.arc(a, b, 1.1, 0, 7); ctx.fill(); }
  }
  const x = 10, y = 10, w = VW - 20, h = VH - 20;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3; rrect(ctx, x, y, w, h, 8); ctx.stroke();
  const fg = ctx.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, '#f0d28a'); fg.addColorStop(0.5, '#a07a30'); fg.addColorStop(1, '#e0bc70');
  ctx.strokeStyle = fg; ctx.lineWidth = 1.4; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,210,138,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, x + 4, y + 4, w - 8, h - 8, 6); ctx.stroke();
  ctx.fillStyle = '#e8c878';
  for (const [cx, cy, sx, sy] of [[x + 6, y + 6, 1, 1], [x + w - 6, y + 6, -1, 1], [x + 6, y + h - 6, 1, -1], [x + w - 6, y + h - 6, -1, -1]]) { ctx.fillRect(cx, cy, 14 * sx, 1.5 * sy); ctx.fillRect(cx, cy, 1.5 * sx, 14 * sy); }
}
function rgGlobe(cx, cy, R, now, nPins) {
  const rot = now / 11000, tilt = 0.38;
  const P = (lat, lon) => { const l = lon + rot, x = Math.cos(lat) * Math.sin(l), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(l); return [cx + x * R, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R, y * Math.sin(tilt) + z * Math.cos(tilt)]; };
  const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  sg.addColorStop(0, 'rgba(150,215,255,0.42)'); sg.addColorStop(0.65, 'rgba(50,110,200,0.22)'); sg.addColorStop(1, 'rgba(30,60,150,0.4)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  const seg = (a, b) => { ctx.strokeStyle = `rgba(150,220,255,${(a[2] + b[2]) / 2 > 0 ? 0.42 : 0.08})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  ctx.lineWidth = 0.6;
  for (let m = 0; m < 12; m++) { let pv = null; for (let k = 0; k <= 24; k++) { const p = P(-Math.PI / 2 + k * Math.PI / 24, m * Math.PI / 6); if (pv) seg(pv, p); pv = p; } }
  for (const lat of [-1.05, -0.52, 0, 0.52, 1.05]) { let pv = null; for (let k = 0; k <= 48; k++) { const p = P(lat, k * Math.PI / 24); if (pv) seg(pv, p); pv = p; } }
  if (!RG.land) { const r = seededRng(77), L = []; for (const [la, lo, s] of [[0.55, 0.3, 1], [0.25, 1.5, 0.8], [-0.45, 2.3, 1.1], [0.75, 3.5, 0.9], [-0.2, 4.5, 1.2], [0.35, 5.4, 0.7]]) for (let i = 0; i < 90 * s; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.45 * s; L.push([la + Math.sin(a) * d * 0.75, lo + Math.cos(a) * d]); } RG.land = L; }
  for (const [la, lo] of RG.land) { const p = P(la, lo); if (p[2] < 0) continue; ctx.fillStyle = `rgba(190,238,255,${0.2 + 0.5 * p[2]})`; ctx.fillRect(p[0] - 0.9, p[1] - 0.9, 1.8, 1.8); }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(8,16,40,0.2)';
  const sc = (now / 60) % 3; for (let y = cy - R + sc; y < cy + R; y += 3) ctx.fillRect(cx - R, y, 2 * R, 0.7); ctx.restore();
  const hg = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.55);
  hg.addColorStop(0, 'rgba(255,255,255,0.3)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(170,228,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,228,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, R + 5, -0.9, 0.9); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-now / 14000); ctx.strokeStyle = 'rgba(170,228,255,0.35)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R + 9), Math.sin(a) * (R + 9)); ctx.lineTo(Math.cos(a) * (R + (i % 3 ? 11 : 14)), Math.sin(a) * (R + (i % 3 ? 11 : 14))); ctx.stroke(); }
  ctx.restore();
  const r = seededRng(31);   // (a pin for each hunter who shared, up to 24; where they sit is decoration only)
  for (let i = 0; i < Math.min(24, nPins); i++) { const la = (r() - 0.5) * 2.2, lo = r() * 6.28, p = P(la, lo); if (p[2] < 0.05) continue; const c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    ctx.globalAlpha = 0.4 + 0.6 * p[2]; ctx.strokeStyle = c; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 7); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1] - 8, i < 3 ? 2.4 : 1.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}
// the painted base toned to the scene: a little darker and less saturated, a cool blue light from the globe on its top half
function rgToned(im) {
  if (RG.tone) return RG.tone;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = 'brightness(0.82) saturate(0.8)'; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, 'rgba(120,190,255,0.32)'); lg.addColorStop(0.45, 'rgba(90,120,220,0.12)'); lg.addColorStop(1, 'rgba(20,10,40,0.35)');
  g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  return (RG.tone = c);
}
// the user's own painting of the globe: since the same day a tiny round planet ("make the globe like a real globe with mini trees";
// a little world with a cottage, trees, a pond and a car; the game's Z seal set on the cottage's roof, "2" of four). Earlier:
// (same day: "the globe part looks less like the in-game graphics"; painted from a prompt,
// like the base and the hub icon). A painting can't turn, so it stays still and is kept alive calmly: one faint scanline band
// drifting down through it, and a pin for each hunter who shared (up to 24, the top three gold, silver, bronze) blinking
// softly in turn. Until the picture loads, the drawn turning globe (rgGlobe).
// the planet painting turned into a hologram (made once per strength): its colours pulled toward pale blue, a cool light from
// above and a deeper blue below, and fine dark scanlines; shared with the loading screen's look
function rgHolo(im, k) {
  const key = 'h' + k; if (RG[key]) return RG[key];
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = `saturate(${1 - 0.65 * k}) brightness(${1 + 0.12 * k})`; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(120,200,255,${0.42 * k})`; g.fillRect(0, 0, c.width, c.height);
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, `rgba(220,245,255,${0.18 * k})`); lg.addColorStop(1, `rgba(40,90,200,${0.25 * k})`); g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = `rgba(10,20,50,${0.28 * k})`; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1.5);
  return (RG[key] = c);
}
function rgGlobeArt(cx, cy, R, now, nPins) {
  const im = img('assets/rank_globe.png'); if (!(im && im.complete && im.naturalWidth)) return rgGlobe(cx, cy, R, now, nPins);
  const w = 2 * R / RG.sphere, h = w * im.naturalHeight / im.naturalWidth;   // (the picture is wider than its sphere: the trees stand out round it)
  // (part of the projection, same day: "doesn't blend with the whole projection"; BUILD IT to "Medium": colours pulled toward the
  // beam's pale blue, a little see-through, fine scanlines, a faint rim of light and a soft glow where the beam meets it)
  const k = RG.holo, flick = 1 - 0.04 * k * (Math.sin(now / 90) * Math.sin(now / 37) > 0.6 ? 1 : 0);
  ctx.save(); ctx.globalAlpha = (1 - 0.22 * k) * flick; ctx.imageSmoothingEnabled = true; ctx.drawImage(rgHolo(im, k), cx - w / 2, cy - h / 2, w, h); ctx.restore();
  ctx.save(); ctx.strokeStyle = `rgba(170,228,255,${0.55 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R + 0.5, 0, 7); ctx.stroke();
  const gl = ctx.createRadialGradient(cx, cy + R, 2, cx, cy + R, R * 0.8); gl.addColorStop(0, `rgba(150,220,255,${0.3 * k})`); gl.addColorStop(1, 'rgba(150,220,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  const by = cy - R + ((now / 5200) % 1) * 2 * R, sg = ctx.createLinearGradient(0, by - 10, 0, by + 10);
  sg.addColorStop(0, 'rgba(190,235,255,0)'); sg.addColorStop(0.5, `rgba(190,235,255,${0.1 + 0.12 * k})`); sg.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - R, by - 10, 2 * R, 20);
  ctx.restore();
  const r = seededRng(31), on = Math.floor(now / 900);
  for (let i = 0; i < Math.min(24, nPins); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.78, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.9), c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    const lit = on % Math.max(1, Math.min(24, nPins)) === i;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 6, 3, 7);
    ctx.fillStyle = c; ctx.fillRect(x, y - 6, 1, 6); ctx.fillRect(x - 1.5, y - 9, 3.5, 3.5);
    if (lit) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 0.5, y - 8.5, 1.5, 1.5); }
  }
}
// the lines from the globe to the top three, in the pixel style (same day, the user: "the lines connecting to the names don't
// blend in well"; BUILD IT to the mock-up): 1 px lines in the globe's pale blue with a dark drop shadow, square pads at the
// bends, a small gold socket on the globe's rim, the last stretch and its pad in the medal colour, a 2 px spark stepping along
function rgPixVein(pts, col, now, i) {
  const P = pts.map(([x, y]) => [Math.round(x), Math.round(y)]), n = P.length;
  // the line: 1 px, the globe's pale blue; the last stretch in the medal colour
  for (let j = 0; j + 1 < n; j++) {
    const [ax, ay] = P[j], [bx, by] = P[j + 1], last = j === n - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay + 1, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax + 1, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
    ctx.fillStyle = last ? col : 'rgba(150,215,250,0.75)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
  }
  // square pads at the bends, the medal colour at the plate end
  for (let j = 1; j < n; j++) { const [x, y] = P[j], end = j === n - 1; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 1, 4, 4); ctx.fillStyle = end ? col : '#9fd8f8'; ctx.fillRect(x - 1, y - 1, 3, 3); if (!end) { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x, y, 1, 1); } }
  // the socket on the globe's rim: a small gold-ringed square
  { const [x, y] = P[0]; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 3, y - 2, 7, 6); ctx.fillStyle = '#c9963a'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#1a1630'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#bfe8ff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  // a 2 px spark stepping along, one pixel at a time
  const seg = P.slice(1).map((q, j) => Math.abs(q[0] - P[j][0]) + Math.abs(q[1] - P[j][1])), tot = seg.reduce((a, b) => a + b, 0);
  let d = Math.floor(((now / 2400 + i * 0.29) % 1) * tot), j = 0; while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
  const [ax, ay] = P[j], [bx, by] = P[j + 1], sx = ax + Math.sign(bx - ax) * Math.min(d, Math.abs(bx - ax)), sy = ay + Math.sign(by - ay) * Math.min(d, Math.abs(by - ay));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 0.5, sy - 0.5, 2, 2);
}
function rgBeam(cx, top, bot, R) {
  // (the beam is wider at the top, the user: "a bit more wide"; and it no longer ends in a flat edge above the crystal, "the
  // projection cone cuts off at the bottom": it tapers down into the crystal's tip, brightest there, with a soft glow on the tip)
  const tip = bot + 14, g = ctx.createLinearGradient(0, tip, 0, top); g.addColorStop(0, 'rgba(150,220,255,0.5)'); g.addColorStop(0.2, 'rgba(130,210,255,0.32)'); g.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 3, tip); ctx.lineTo(cx - R - 12, top); ctx.lineTo(cx + R + 12, top); ctx.lineTo(cx + 3, tip); ctx.closePath(); ctx.fill();
  const gl = ctx.createRadialGradient(cx, bot + 6, 0, cx, bot + 6, 16); gl.addColorStop(0, 'rgba(200,240,255,0.45)'); gl.addColorStop(1, 'rgba(200,240,255,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, bot + 6, 16, 0, 7); ctx.fill(); ctx.restore();
}
// a short upright cylinder, shaded like metal or stone: top at y, height h
function rgCyl(cx, y, rx, ry, h, dark, mid, lite, trim) {
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, dark); g.addColorStop(0.28, lite); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx, y); ctx.lineTo(cx - rx, y + h); ctx.ellipse(cx, y + h, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, y); ctx.closePath(); ctx.fill();
  const t = ctx.createLinearGradient(0, y - ry, 0, y + ry); t.addColorStop(0, lite); t.addColorStop(1, dark);
  ctx.fillStyle = t; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.fill();
  if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, y + h, rx, ry, 0, 0, Math.PI); ctx.stroke(); }
}
// the projector: a stone step, an engraved drum with runes, a turning rune ring, three gold claws holding a floating crystal
function rgPedestal(cx, ty, now) {
  const gold = ctx.createLinearGradient(cx - 60, 0, cx + 60, 0); gold.addColorStop(0, '#6a4a12'); gold.addColorStop(0.3, '#ffe7a0'); gold.addColorStop(0.6, '#c9963a'); gold.addColorStop(1, '#5a3a0a');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(cx, ty + 44, 70, 11, 0, 0, 7); ctx.fill();
  rgCyl(cx, ty + 30, 60, 11, 9, '#15131c', '#3a3644', '#5e5a6a', gold);
  rgCyl(cx, ty + 12, 40, 8, 18, '#0f0d16', '#2c2838', '#4a4560', gold);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 40, ty + 12, 80, 26); ctx.clip();
  for (let i = -3; i <= 3; i++) { const x = cx + Math.sin(i * 0.42) * 40, k = Math.cos(i * 0.42);
    ctx.strokeStyle = `rgba(240,210,138,${0.25 * k})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, ty + 15 + 2 * k); ctx.lineTo(x, ty + 30 + 6 * k); ctx.stroke();
    if (i < 3) { const x2 = cx + Math.sin((i + 0.5) * 0.42) * 40, k2 = Math.cos((i + 0.5) * 0.42); ctx.fillStyle = `rgba(140,215,255,${0.35 + 0.35 * k2 * (0.6 + 0.4 * Math.sin(now / 900 + i))})`; ctx.fillRect(x2 - 1.2, ty + 21 + 5 * k2, 2.4, 2.4); } }
  ctx.restore();
  ctx.fillStyle = '#07060c'; ctx.beginPath(); ctx.ellipse(cx, ty + 12, 30, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx, ty + 12); ctx.scale(1, 6 / 30); ctx.rotate(now / 8000); ctx.strokeStyle = 'rgba(140,215,255,0.6)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(180,235,255,0.8)'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(Math.cos(a) * 18 - 2, Math.sin(a) * 18 - 2, 4, 4); } ctx.restore();
  const cy = ty - 12 + Math.sin(now / 1400) * 1.2;
  for (const s of [-1, 0, 1]) {
    const bx = cx + s * 25, by = ty + 12 + (s ? 3 : 6), tx = cx + s * 12, tyy = cy + 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx + s * 27, cy + 12, tx, tyy); ctx.stroke();
    ctx.strokeStyle = gold; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,245,210,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1.45, 1.45);
  const P = [[0, -11], [7, -3], [5, 7], [0, 10], [-5, 7], [-7, -3]];
  const cg = ctx.createLinearGradient(-7, -11, 7, 10); cg.addColorStop(0, '#e8f8ff'); cg.addColorStop(0.45, '#6cc4f0'); cg.addColorStop(1, '#1a4a8a');
  ctx.fillStyle = cg; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,70,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 10); ctx.moveTo(-7, -3); ctx.lineTo(7, -3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(-1, -9); ctx.lineTo(-5.5, -3.5); ctx.lineTo(-2, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  RG.crystal = cy - 15;
}
function rgPlate(x, y, w, h, rim, a, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 2, y + 3, w, h, 5); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x + 5, y + 1.6); ctx.lineTo(x + w - 5, y + 1.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x + 5, y + h - 1.2); ctx.lineTo(x + w - 5, y + h - 1.2); ctx.stroke();
}
function rgMedal(x, y, r, M, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, r, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 0, x, y, r); g.addColorStop(0, M[0]); g.addColorStop(1, M[1]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = M[1]; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, r - 2.2, 0, 7); ctx.stroke();
  ctx.fillStyle = M[1]; ctx.beginPath(); ctx.arc(x, y, r - 3.2, 0, 7); ctx.fill(); text(String(n), x, y + 0.6, '#ffffff', 8.5);
}
function rgSocket(x, y, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(150,130,230,0.6)'; ctx.lineWidth = 0.8; ctx.stroke(); text(String(n), x, y + 0.5, '#ffffff', n > 99 ? 7.5 : 8);
}
function rgPill(P, label, on) {
  const { x, y, w, h } = P;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 1, y + 2, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (on) { g.addColorStop(0, '#a07020'); g.addColorStop(1, '#5a3a0a'); } else { g.addColorStop(0, '#3a3258'); g.addColorStop(1, '#1a1530'); }
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : '#f0ecff', fitSize(label, w - 10, 8, 7.5));
}
const rgBacking = (cx, y, w, h = 15) => { ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, cx - w / 2, y, w, h, 5); ctx.fill(); };
function drawRank(game, m, now) {
  const pr = game.profile, line = RANK.lines[m.line], D = rankData(game, m), F = (pr.finish || {})[line], { gx, gy, R, pt, lx, lw } = RG;
  rgBack(now);
  text(D && !D.online ? 'THIS DEVICE' : 'ONLINE RANKING', gx + 1, 32, 'rgba(0,0,0,0.7)', 15); text(D && !D.online ? 'THIS DEVICE' : 'ONLINE RANKING', gx, 31, '#ffd27a', 15);
  const sub = D && !D.online ? 'The game server can’t be reached: heroes played here' : `Days from a hero’s first day to ${RANK.sub[line]}`;
  text(sub, gx, 46, '#f0ecff', fitSize(sub, 250, 7.5, 7.5));
  // (the painted base, blended in, same day: "doesn't blend well"; BUILD IT to the mock-up: toned to the scene and lit blue from
  // the globe (rgToned), a shadow and a pool of the beam's light on the floor under it, a soft light spilling over its top)
  { const im = img('assets/rank_pedestal.png');
    if (im && im.complete && im.naturalWidth) { const w = 100, h = w * im.naturalHeight / im.naturalWidth, top = pt + 52 - h;
      const sh = ctx.createRadialGradient(gx, pt + 50, 4, gx, pt + 50, 70); sh.addColorStop(0, 'rgba(0,0,0,0.65)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.22); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(gx, pt + 50, 70, 0, 7); ctx.fill(); ctx.restore();
      const pool = ctx.createRadialGradient(gx, pt + 50, 2, gx, pt + 50, 64); pool.addColorStop(0, 'rgba(120,205,255,0.16)'); pool.addColorStop(1, 'rgba(120,205,255,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.25); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(gx, pt + 50, 64, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(rgToned(im), gx - w / 2, top, w, h); ctx.restore(); RG.crystal = top + 2;
      const sp = ctx.createRadialGradient(gx, top + 16, 1, gx, top + 16, 34); sp.addColorStop(0, 'rgba(150,220,255,0.22)'); sp.addColorStop(1, 'rgba(150,220,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(gx, top + 16); ctx.scale(1, 0.32); ctx.translate(-gx, -(top + 16)); ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(gx, top + 16, 34, 0, 7); ctx.fill(); ctx.restore(); }
    else rgPedestal(gx, pt, now); }
  rgBeam(gx, gy - R * 0.25, RG.crystal || pt, R); rgGlobeArt(gx, gy, R, now, D ? D.n : 0);
  const cnt = !D ? 'Asking the game server…' : D.online ? `${D.n} hunter${D.n === 1 ? ' has' : 's have'} shared` : `${D.n} hero${D.n === 1 ? '' : 'es'} on this device`;
  rgBacking(gx, pt + 58, Math.max(124, textW(cnt, 8) + 20)); text(cnt, gx, pt + 66, '#ffffff', 8);
  RG.pills.forEach((P, i) => rgPill(P, RG.labels[i], i === m.line));
  // the list
  const L = rankLayout(D, m.scroll);
  if (!D || !D.rows.length) {
    const s = !D ? 'Asking the game server…' : D.online ? 'No one has shared a result yet: be the first' : `No hero here has reached ${RANK.names[line]} yet`;
    rgBacking(lx + lw / 2, 150, textW(s, 8) + 24, 18); text(s, lx + lw / 2, 159, '#ffffff', 8);
  }
  for (const { i, y, h } of L) {
    const e = D.rows[i], top = i < 3, me = rankIsMe(pr, line, e, D), M = RG.med[i];
    if (top) { const sy = gy - 22 + i * 22, sx = gx + Math.sqrt(Math.max(0, R * R - (sy - gy) ** 2)) + 2;
      rgPixVein([[sx, sy], [262 + i * 8, sy], [262 + i * 8, y + h / 2], [lx, y + h / 2]], M[2], now, i); }
    rgPlate(lx, y, lw, h, me ? '#ffd27a' : top ? hexA(M[2], 0.8) : 'rgba(150,130,230,0.45)', top ? '#2e2648' : '#221c38', top ? '#15112a' : '#120f22');
    if (top) rgMedal(lx + 16, y + h / 2, 10, M, i + 1); else rgSocket(lx + 16, y + h / 2, i + 1);
    const nm = `${e.name || 'Hero'}${me ? '  (you)' : ''}`, days = `${e.est ? '≤ ' : ''}${e.days} day${e.days === 1 ? '' : 's'}`;
    text(nm, lx + 34, y + (top ? 10.5 : h / 2 + 0.5), '#ffffff', fitSize(nm, top ? 200 : 76, top ? 9 : 8.5, 7.5), 'left');
    if (top) text(`${e.cls ? e.cls + ' · ' : ''}${rankFmtTime(e.playMs)} played`, lx + 34, y + 22, '#e8e4f8', 7.5, 'left');
    else text(`${e.cls ? e.cls + ' · ' : ''}${rankFmtTime(e.playMs)}`, lx + 116, y + h / 2 + 0.5, '#e8e4f8', 7.5, 'left');
    text(days, lx + lw - 12, y + h / 2 + 0.5, top ? M[2] : '#ffd27a', top ? 11 : 9, 'right');
  }
  if (D && (m.scroll > 0 || (L.length && L[L.length - 1].i < D.rows.length - 1))) text(`${m.scroll > 0 ? '▲ ' : ''}${L.length ? L[0].i + 1 : 0}–${L.length ? L[L.length - 1].i + 1 : 0} of ${D.rows.length}${L.length && L[L.length - 1].i < D.rows.length - 1 ? ' ▼' : ''}`, lx + lw, RG.lb + 3, '#f0ecff', 7.5, 'right');
  // your hero
  const py = 296; lvcInset(lx, py, lw, 40, 6);
  ctx.strokeStyle = 'rgba(232,190,100,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.5, py + 0.5, lw - 1, 39, 6); ctx.stroke();
  text('YOUR HERO', lx + 12, py + 11, '#f0ecff', 7.5, 'left');
  if (F) {
    const big = `${F.est ? '≤ ' : ''}${F.days} day${F.days === 1 ? '' : 's'}`, place = pr.rankPlace && pr.rankPlace[line];
    text(big, lx + 12, py + 27, '#ffd27a', 14, 'left');
    const s2 = m.msg || (pr.rankShared && pr.rankShared[line] ? `${place ? rankOrd(place) + ' when shared · ' : 'Shared · '}${rankFmtTime(F.playMs)} played` : `Not shared yet · ${rankFmtTime(F.playMs)} played`);
    text(s2, lx + 18 + textW(big, 14), py + 28, '#ffffff', fitSize(s2, lw - 140 - textW(big, 14), 8, 7.5), 'left');
  } else text(m.msg || `Reach ${RANK.names[line]} to join the board`, lx + 12, py + 27, '#ffffff', 8, 'left');
  const B = RG.share, can = !!F && !m.busy;
  rgPlate(B.x, B.y, B.w, B.h, can ? '#ffd27a' : 'rgba(150,140,120,0.6)', can ? '#6a4a18' : '#2e2a26', can ? '#3a2408' : '#1a1814');
  text(pr.rankShared && pr.rankShared[line] ? 'SHARE AGAIN' : 'SHARE MY RESULT', B.x + B.w / 2, B.y + B.h / 2 + 0.5, can ? '#ffffff' : '#c8c0b0', 8);
  rgBacking(VW / 2, VH - 14, 260, 13); text('←→ finish line · ↑↓ scroll · Enter: share · Esc: close', VW / 2, VH - 7.5, '#ffffff', 7.5);
}
// the pause menu: RANKING, under JOURNAL
// (A9, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx; a hidden row is never pressed)
{ pauseRowAdd({ id: 'rank', title: 'RANKING', sub: 'The online board: days to reach the end game', col: RANK.col }, { after: 'journal' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('rank');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(rankMenu()); return; } } }
    return up(game, m, dt);
  }; }
// ON THE HUB (2026-11-27, the user: "ranking is also in the HUB menu"; BUILD IT to a globe button beside the mail seal):
// a small still globe of light, RANKING (K) under it; K, a click or a tap opens the ranking, Esc comes back to the hub.
const RANK_HUB = { x: VW - 76, y: 22, r: 12, hit: { x: VW - 104, y: 4, w: 56, h: 44 } };
// (the icon, same day: the user said the first one, a flat blue ball, "looks ugly"; they picked A of three mock-ups: the ranking
// screen in small, a globe of light projected from a crystal on a tiny gold-rimmed dais. They then painted it from a prompt:
// assets/rank_icon.png, its black background keyed out (source in tools/art/rankicon). rkHubIcon is the drawn stand-in.)
const rkGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#e0b860'); g.addColorStop(0.75, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function rkHubIcon(x, y, now) {
  const R = 9, gy = y - 4, rot = now / 6000;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 3, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#1c1628'); g.addColorStop(0.3, '#6e5e88'); g.addColorStop(1, '#120e1c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 12, y + 9); ctx.lineTo(x - 12, y + 13); ctx.ellipse(x, y + 13, 12, 3, 0, Math.PI, 0, true); ctx.lineTo(x + 12, y + 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rkGold(x - 12, 0, x + 12, 0); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + 9, 12, 3, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#9ee4ff'; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + 2.4, y + 7.5); ctx.lineTo(x, y + 10); ctx.lineTo(x - 2.4, y + 7.5); ctx.closePath(); ctx.fill();
  const bg = ctx.createLinearGradient(0, y + 5, 0, gy); bg.addColorStop(0, 'rgba(120,205,255,0.35)'); bg.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - 1.5, y + 5); ctx.lineTo(x - R, gy); ctx.lineTo(x + R, gy); ctx.lineTo(x + 1.5, y + 5); ctx.closePath(); ctx.fill();
  const sg = ctx.createRadialGradient(x - 3, gy - 3, 1, x, gy, R); sg.addColorStop(0, 'rgba(190,235,255,0.75)'); sg.addColorStop(1, 'rgba(40,90,180,0.55)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(220,245,255,0.7)'; ctx.lineWidth = 0.5;
  for (let m = 0; m < 4; m++) { const k = Math.cos(rot + m * Math.PI / 4); ctx.beginPath(); ctx.ellipse(x, gy, Math.abs(k) * R, R, 0, 0, 7); ctx.stroke(); }
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, gy + k * R, Math.sqrt(1 - k * k) * R, 1.2, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,235,255,0.95)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x + 3, gy - 4, 1.4, 0, 7); ctx.fill();
}
function drawHubRank(now) {
  const { x, y, r, hit: H } = RANK_HUB, hov = mouse.x >= H.x && mouse.x < H.x + H.w && mouse.y >= H.y && mouse.y < H.y + H.h;
  const im = img('assets/rank_icon.png'), S = hov ? 33 : 31;   // (the user's own painting, from their Gemini prompt; until it loads, the drawn one)
  if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x - S / 2, y - 1 - S / 2, S, S); ctx.restore(); }
  else { ctx.save(); ctx.translate(x, y - 3); if (hov) ctx.scale(1.08, 1.08); rkHubIcon(0, 0, now); ctx.restore(); }
  ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, x - 27, y + r + 3, 54, 11, 4); ctx.fill();
  text('RANKING (K)', x, y + r + 8.8, '#ffffff', 7.5);
}
{ const dh = drawHub; drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubRank(now); };
  const uh = updateHub; updateHub = (game, m, dt) => {
    const H = RANK_HUB.hit;
    if (game.profile && (hit('KeyK') || clicked(H.x, H.y, H.w, H.h))) { game.openMenu(rankMenu()); return; }
    uh(game, m, dt);
  }; }

;
// ==== js/homecoming.js ====
'use strict';
// THE EPILOGUE: CHAPTER VII · HOMECOMING (2026-11-27, the user: "lets do epilogue chapter"; it opens right after the ending).
// No fighting. When the whole story ends (the Sovereign fallen and Chapters V and VI complete) a letter from Grandpa comes. Then:
//   1. ELDERS    visit the Elder of each of the five towns, in any order. Each has new words for you now the seals are broken,
//                and gives you a KEEPSAKE for your house (in Decorate > PLACE; never sold in the catalogue). Their town hangs a
//                string of paper lanterns over the Elder's square once you have been.
//   2. PORCH     go home: Grandpa is there whatever the day, waiting for you.
//   3. FESTIVAL  that evening the whole of Hearthvale gathers at the fountain: a quiet night scene with small fireworks, and the
//                last page, HOMEWARD. It gives the last keepsake, the Homeward Lantern.
// It begins after Chapter VI · The Last Light (batch 5 item 7: hcStoryOver; before, it began beside Chapters V and VI). Kept in pr.homecoming = { step, towns: { i: day }, at }.
const HC = { col: '#ffc9a8', edge: '#3a2010', lines: 3, near: 60,
  keep: [
    { id: 'kmoss', name: 'Mossbrook Lantern', art: '034:0', comfort: 4 },
    { id: 'kdusk', name: 'Duskhollow Dawn', b: 28, comfort: 4 },
    { id: 'kcloud', name: 'Cloudhold Banner', art: '038', n: 10, ms: 130, comfort: 4 },
    { id: 'kfrost', name: 'Frostmere Rug', b: 54, comfort: 4, flat: true },
    { id: 'kmirage', name: 'Mirage Spring Pool', art: '032:1', comfort: 4, flat: true, s: 0.7 },
    { id: 'khome', name: 'Homeward Lantern', art: '034:0', comfort: 6 },
  ],
  // what each Elder says now (by OUTPOSTS index: Mossbrook, Duskhollow, Cloudhold, Frostmere, Mirage Springs)
  elders: [
    ['There you are. The whole village has been talking about nothing else.',
     'The woods are only woods again. The children went berry picking yesterday and came home before dark, laughing.',
     'Take this lantern. We hung one in every window the night you broke the last seal. Keep it lit, hunter.'],
    ['Duskhollow used to wake to fog that never lifted. This week we had a sunrise. A real one, gold all the way down the valley.',
     'Half the town stood in the street to watch it. Old Merrin cried. She says it was the cold. It was not the cold.',
     'I had it painted, so you would see it too. Hang it somewhere you wake up.'],
    ['The forge has not been this busy in my lifetime. Not swords, mind. Ploughs, hinges, bells. Peaceful work.',
     'The smiths asked me to give you this. They stitched it themselves, on their days off, and argued about every colour.',
     'Come up and see the sparks some evening. They look like little stars over the cliffs.'],
    ['The ice on the lake let go in the night. You could hear it singing, all the way to the hills.',
     'There is grass by the frost gate now. Grass! We keep going out just to stand on it.',
     'Here: a rug from our weavers. It is warm. Everything here is a little warmer now.'],
    ['The springs run clear again, and the pond sings when the wind goes over it. I did not know it could do that.',
     'The travellers are back, too. Tents all along the dunes, music every night.',
     'A little of the spring, for your house. It will not dry up. Nothing here does any more.'],
  ],
  letter: 'Hunter, I hear it is over. Truly over this time: the Raid Herald says the last of that fire went out when the Maw fell. I knew you would do it, though I did not sleep much while you were at it. The Elders of all five towns keep sending me word that they want to see you, so go and let them make a fuss of you. Then come home. I will be on the porch. Grandpa',
  porch: ['There you are. Sit down, sit down. Let me look at you.',
    'All five towns? They will be talking about you for a hundred years. Your grandmother would have liked that. She liked a fuss.',
    'You know what I thought about, the whole time you were gone? Not the seals. Not the Sovereign. Just this porch, and you coming up the road.',
    'Tonight the town is having a little festival at the fountain. Nothing grand. Lanterns, a few fireworks, too much soup. Go on ahead. I will be right behind you.'],
  festival: ['The lanterns go up one by one, and the whole of Hearthvale comes out to watch.',
    'The five Elders came down the long roads to be here. Grandpa saved you a seat by the fountain.',
    'Nobody talks about the seals tonight. Somewhere behind the crowd, someone is winding a music box.',
    'Grandpa: "You went a long way, and you came back. That is the part I like best."'],
};
// the keepsakes join the house's furniture, but are never sold
for (const K of HC.keep) if (!decorOf(K.id)) HOME_DECOR.push({ gold: 0, ...K, need: [() => false, 'A keepsake from the Homecoming'] });
const hcState = pr => pr.homecoming || null;
const hcVisited = H => Object.keys(H.towns || {}).length;
// the start: the ending is done, Grandpa writes
// Batch 5 item 7: it waits until Chapter VI is complete as well (the same test as rank.js's 'ch6' line), so Grandpa's
// "it is over" letter no longer lands while Chapter V is saying the fire went into things. A hero already in the Homecoming
// (pr.homecoming set) keeps going as before; storyState first re-checks an old save against the chapters as they are now.
function hcStoryOver(pr) {
  if (!pr || !(pr.story && pr.story.done) || typeof CHAPTERS === 'undefined' || !CHAPTERS.length) return false;
  const S = typeof storyState === 'function' ? storyState(pr) : pr.story, i = CHAPTERS.length - 1;
  return S.ch > i || (S.ch >= i && S.step === -2);
}
function hcTick(game) {
  const pr = game.profile; if (!pr || pr.homecoming || !hcStoryOver(pr) || typeof sendMail !== 'function') return;
  pr.homecoming = { step: 'elders', towns: {}, at: Date.now() };
  sendMail(game, { key: 'homecoming', title: 'A letter from Grandpa', from: 'Grandpa', text: HC.letter });
  game.toast('★ Chapter VII · Homecoming: visit the Elders of the five towns', '#ffd23f');
  game.save();
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hcTick(game); return r; }; }
// 1. the Elders: their new words and a keepsake (the main story's own talk comes first when that Elder is closing a chapter)
const hcStoryFirst = (pr, a) => { const C = storyChapter(pr), st = storyStep(pr); return !!C && ((st && st.id === 'town' && a.storyTown === C.zone) || (giverMatch(a, C) && (storyState(pr).step === -1 || st))); };
{ const base = storyTalk; storyTalk = (game, w, a, ...r) => {
  const pr = game.profile, H = pr && hcState(pr);
  if (!H || H.step !== 'elders' || !a || a.role !== 'story' || a.storyTown == null || H.towns[a.storyTown] != null || hcStoryFirst(pr, a)) return base(game, w, a, ...r);
  const i = a.storyTown, L = HC.elders[i] || HC.elders[0], m = dialogMenu(a.label, L[0], null); m.pages = L.slice(1);
  m.onDone = () => {
    H.towns[i] = dayNo(); const K = HC.keep[i], B = homeBits(pr); B.stock[K.id] = (B.stock[K.id] || 0) + 1;
    game.toast(`A keepsake: the ${K.name}. Place it at home (Decorate > PLACE)`, '#ffd27a');
    if (hcVisited(H) >= OUTPOSTS.length) { H.step = 'porch'; game.toast('★ Homecoming: go home. Grandpa is waiting on the porch', '#ffd23f'); }
    else game.toast(`★ Homecoming: ${hcVisited(H)} of ${OUTPOSTS.length} Elders visited`, '#ffd23f');
    game.save();
  };
  game.openMenu(m); return true;
}; }
// 2. the porch: Grandpa is home whatever the day, and has something to say
{ const base = homeCompany; homeCompany = (game, w, party, ...r) => {
  const out = base(game, w, party, ...r), H = game.profile && hcState(game.profile);
  if (H && H.step === 'porch' && !w.actors.some(a => a.role === 'grandpa') && D.npcs[GRANDPA.npc]) {
    const a = baseActor('npc', 2, 7 * T + 8, 10 * T + 8);
    Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, home: { x: a.x, y: a.y }, ai: { t: 0, still: true } }); w.actors.push(a);
  }
  return out;
}; }
{ const base = grandpaVisit; grandpaVisit = (game, ...r) => {
  const pr = game.profile, H = pr && hcState(pr); if (!H || H.step !== 'porch') return base(game, ...r);
  const m = dialogMenu('Grandpa', HC.porch[0], null); m.pages = HC.porch.slice(1);
  m.onDone = () => { H.step = 'festival'; pr.grandpa = pr.grandpa || true; game.toast('★ Homecoming: the festival at the Hearthvale fountain', '#ffd23f'); game.save(); };
  game.openMenu(m);
}; }
// 3. the festival: walk up to the fountain and the night begins
{ const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r), pr = game.profile, H = pr && hcState(pr);
  if (H && H.step === 'festival' && !game.menu && w && w.overworld && !w.interior && typeof ALTAR_W === 'object' && Math.hypot(w.player.x - ALTAR_W.x, w.player.y - ALTAR_W.y) < HC.near) game.openMenu(homewardMenu());
  return out;
}; }
function homewardMenu() { return { type: 'homeward', t: 0, page: 0, shownAt: 1600, fw: [], nextFw: 1800, sky: [], nextSky: 300 }; }
function updateHomeward(game, m, dt) {
  m.t += dt; const pr = game.profile, H = hcState(pr), last = HC.festival.length;
  if (m.t > m.nextFw && m.page <= last) { m.nextFw = m.t + 1100 + Math.random() * 900; hwBurst(m); }
  for (const f of m.fw) f.t += dt; m.fw = m.fw.filter(f => f.t < f.life);
  if (m.t > m.nextSky) { m.nextSky = m.t + 500 + Math.random() * 700; m.sky.push({ x: 30 + Math.random() * (VW - 60), y: VH - 40 - Math.random() * 60, v: 0.008 + Math.random() * 0.006, t: 0, c: Math.floor(Math.random() * 3) }); }
  for (const L of m.sky) { L.t += dt; L.y -= dt * L.v; } m.sky = m.sky.filter(L => L.y > -10);
  if (m.t < m.shownAt + 900) return;   // (each page stays a moment before it can be turned)
  const k = navInput(); if (!(k.ok || k.back || clicked(0, 0, VW, VH))) return;
  m.page++; m.shownAt = m.t;
  if (m.page > last) {
    game.closeMenu();
    if (H && H.step !== 'done') { H.step = 'done'; H.doneAt = Date.now(); const B = homeBits(pr); B.stock.khome = (B.stock.khome || 0) + 1;
      game.toast('★ Chapter VII · Homecoming complete. A keepsake: the Homeward Lantern', '#ffd23f'); game.save(); }
  }
}
// a small, soft firework: a ring of sparks that spreads and fades
function hwBurst(m) {
  const cols = ['#ffd27a', '#ffb3c8', '#a8d8ff', '#c8f0b0', '#e8d0ff'], col = cols[Math.floor(Math.random() * cols.length)];
  const x = 60 + Math.random() * (VW - 120), y = 26 + Math.random() * 70, n = 16, sp = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.2; sp.push({ a, v: 0.85 + Math.random() * 0.3 }); }
  m.fw.push({ x, y, col, sp, t: 0, life: 1500, r: 16 + Math.random() * 8 });
}
function drawHomeward(game, m, now) {
  const k = Math.min(1, m.t / 1400), last = HC.festival.length;
  ctx.save();
  ctx.fillStyle = `rgba(10,12,34,${0.58 * k})`; ctx.fillRect(0, 0, VW, VH);   // (night falls over the town)
  for (const f of m.fw) {
    const p = f.t / f.life, rr = f.r * (1 - Math.pow(1 - p, 2)), fall = p * p * 6;
    ctx.globalAlpha = Math.max(0, 1 - p) * 0.85; ctx.fillStyle = f.col;
    for (const s of f.sp) ctx.fillRect(f.x + Math.cos(s.a) * rr * s.v - 0.7, f.y + Math.sin(s.a) * rr * s.v + fall - 0.7, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  hwSky(m, k);
  if (k >= 1) {
    const a = Math.min(1, (m.t - m.shownAt) / 600);
    ctx.globalAlpha = a;
    if (m.page < last) {
      const s = HC.festival[m.page], bw = Math.min(VW - 40, textW(s, 8) + 30), bx = (VW - bw) / 2, by = VH - 62;
      ctx.fillStyle = 'rgba(20,14,10,0.78)'; rrect(ctx, bx, by, bw, 26, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 25, 6); ctx.stroke();
      text(s, VW / 2, by + 13, '#fff4d8', fitSize(s, bw - 20, 8, 7));
    } else {
      ctx.fillStyle = 'rgba(20,14,10,0.72)'; rrect(ctx, VW / 2 - 150, VH / 2 - 34, 300, 68, 8); ctx.fill();
      text('HOMEWARD', VW / 2, VH / 2 - 14, '#ffe9a8', 16);
      text('Thank you for playing, hunter.', VW / 2, VH / 2 + 6, '#fff4d8', 8);
      text('The roads stay open: rest when you like, wander when you want.', VW / 2, VH / 2 + 19, '#e8dcc0', 7);
    }
    if (m.t - m.shownAt > 900) text('Enter / click', VW / 2, m.page < last ? VH - 70 : VH / 2 + 44, 'rgba(255,233,168,0.75)', 7);
  }
  ctx.restore();
}
// sky lanterns rising slowly over the town during the festival (straight up: no swaying)
function hwSky(m, k) {
  const cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  for (const L of m.sky) {
    const a = k * Math.min(1, L.t / 800) * Math.min(1, (L.y + 10) / 80);
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#ffc878'; ctx.beginPath(); ctx.arc(L.x, L.y + 3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.fillStyle = cols[L.c]; rrect(ctx, L.x - 2.5, L.y, 5, 6, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(L.x - 1, L.y + 4, 2, 1.5);
  }
  ctx.globalAlpha = 1;
}
// THE TOWNS' LANTERNS: a string of paper lanterns over the Elder's square in each town you have visited
{ const dw = drawWorld; drawWorld = (world, cam, bg, now) => {
  const r = dw(world, cam, bg, now), G = window.GAME, H = G && G.profile && hcState(G.profile); cam = (world && world.cam) || cam;
  if (!H || !world || !world.overworld || world.interior || G.world !== world || !cam) return r;
  const Z = world.zoom || ZOOM;
  for (const i of Object.keys(H.towns || {})) {
    const E = elderSpot(+i); if (!E) continue;
    const sx = (E.x - cam.x) * Z, sy = (E.y - cam.y) * Z; if (sx < -120 || sx > VW + 120 || sy < -120 || sy > VH + 120) continue;
    resetView(); ctx.save(); ctx.translate(sx, sy - 84 * Z); ctx.scale(Z, Z); hcGarland(now); ctx.restore();
  }
  return r;
}; }
function hcGarland(now) {
  const w = 120, n = 7, cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  ctx.fillStyle = 'rgba(70,46,26,0.95)'; ctx.fillRect(-w / 2 - 2, -4, 3, 86); ctx.fillRect(w / 2 - 1, -4, 3, 86);   // (two thin posts)
  ctx.strokeStyle = 'rgba(60,40,24,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, 16, w / 2, 0); ctx.stroke();
  for (let i = 1; i < n; i++) {
    const t = i / n, x = -w / 2 + w * t, y = 16 * 2 * t * (1 - t) + 1;
    ctx.fillStyle = 'rgba(255,200,120,0.14)'; ctx.beginPath(); ctx.arc(x, y + 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[i % cols.length]; rrect(ctx, x - 3.5, y + 1, 7, 9, 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,50,20,0.9)'; ctx.fillRect(x - 2.5, y, 5, 1.2); ctx.fillRect(x - 2.5, y + 9.4, 5, 1.2);
  }
}
// THE TRACKER: a line under the story's, with a soft pointer toward the next Elder, home, or the fountain
function hcTarget(game) {
  const pr = game.profile, H = hcState(pr), w = game.world; if (!H || !w || !w.player) return null;
  if (H.step === 'elders') { let best = null, bd = 1e9; for (const O of OUTPOSTS) { if (H.towns[O.i] != null) continue; const E = elderSpot(O.i); if (!E) continue; const d = Math.hypot(E.x - w.player.x, E.y - w.player.y); if (d < bd) { bd = d; best = E; } } return best; }
  if (H.step === 'porch') return { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY };
  if (H.step === 'festival') return typeof ALTAR_W === 'object' ? ALTAR_W : null;
  return null;
}
{ const base = drawDailyTracker; drawDailyTracker = (game, y, ...r) => {
  const pr = game.profile, H = pr && hcState(pr), w = game.world;
  if (H && H.step !== 'done' && w && w.overworld) {
    const line = H.step === 'elders' ? `Visit the five Elders ${hcVisited(H)}/${OUTPOSTS.length}` : H.step === 'porch' ? 'Go home: Grandpa is on the porch' : 'The festival at the fountain';
    text('⌂ Chapter VII · Homecoming', VW - 8, y, '#ffc9a8', 7.5, 'right'); text(line, VW - 8, y + 10, '#fff4d8', 7, 'right');
    const tgt = !w.interior && hcTarget(game); if (tgt && w.cam) drawGoalPointer(w, tgt, performance.now(), HC.col, HC.edge, false, 1);
    y += 22;
  }
  return base(game, y, ...r);
}; }

;
// ==== js/booktech.js ====
'use strict';
// THE BOOK IN MAGIC TECHNOLOGY (2026-11-27, the user: "let's update the colour scheme on the book; the design looks fake and stale;
// update it with magic technology circuit in mind"; BUILD IT to the canvas mock-up). The inventory book only:
//   FRAME   a dark violet-navy plate, a thin gold rim, a fine blue inner line; at each corner a piece of electronic runes (below).
//   PAGES   dark glass with a faint hex lattice; etched circuit traces run only in the pages' margins (never under the rows),
//           a few sparks travelling along them.
//   SPINE   a thin circuit bus (gold, blue, gold) with gold pads and one small pulse running down it.
//   TABS    violet glass with each tab's own colour stripe; the open tab has a gold rim and white text.
//   COLOURS every warm dark brown the book's pages paint (panels, plates, the page-turn flap, the Bag's brown pages) is turned
//           into the same violet-navy at the same lightness while the book is drawn (BT.on): fills, strokes and gradient stops.
//           Golds, bright text and the cards' own pictures are left alone.
const BT = { on: false, cache: new Map(), hue: 252, traces: {} };
// a warm dark brown -> violet-navy of the same lightness; anything else unchanged
function btMap(v) {
  if (typeof v !== 'string') return v;
  const hit = BT.cache.get(v); if (hit !== undefined) return hit;
  // B16 (2026-11-27): the cache is bounded (animated alphas make endless new colour strings): emptied when it grows large
  if (BT.cache.size > 1500) BT.cache.clear();
  let r, g, b, a = 1, m;
  if (/^#[0-9a-f]{6}$/i.test(v)) { const n = parseInt(v.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(v))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] != null ? +m[4] : 1; }
  else { BT.cache.set(v, v); return v; }
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
  let out = v;
  if (d > 0.02) {
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360;
    // (opaque: only the dark browns, so warm text colours stay; see-through washes: any warm tone, a cream highlight turning lavender)
    if (h >= 8 && h <= 52 && s > 0.12 && (l < 0.42 || a <= 0.65)) {
      const s2 = Math.min(0.42, s * 0.7 + 0.12), l2 = l < 0.42 ? Math.min(0.5, l * 1.08) : Math.min(0.78, l), c = (1 - Math.abs(2 * l2 - 1)) * s2, hh = BT.hue / 60, x = c * (1 - Math.abs(hh % 2 - 1)), m0 = l2 - c / 2;
      const [r1, g1, b1] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
      out = `rgba(${Math.round((r1 + m0) * 255)},${Math.round((g1 + m0) * 255)},${Math.round((b1 + m0) * 255)},${a})`;
    }
  }
  BT.cache.set(v, out); return out;
}
// the remap, on the screen's own context and on gradient stops, only while the book is drawn
{ const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle', 'strokeStyle']) { const d = Object.getOwnPropertyDescriptor(P, k);
    Object.defineProperty(ctx, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, BT.on ? btMap(v) : v); } }); }
  const add = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (o, c) { return add.call(this, o, BT.on ? btMap(c) : c); }; }
{ const base = drawInventory; drawInventory = (...a) => { BT.on = true; try { return base(...a); } finally { BT.on = false; } }; }
// ---- the chrome
// B16 (2026-11-27): the lattice never moves, so each page's is drawn once to its own canvas at the screen's resolution and
// stamped every frame (it was ~150 hex paths a page, every frame); made again only if the page, alpha or resolution changes
const BT_HEX = new Map();
function btHex(P, a) {
  const k = typeof RES === 'number' && RES > 0 ? RES : 1, col = BT.on ? btMap(`rgba(150,130,230,${a})`) : `rgba(150,130,230,${a})`, key = [P.x, P.y, P.w, P.h, a, k, col].join('|');
  let pic = BT_HEX.get(key);
  if (pic === undefined) {
    pic = null;
    try {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(P.w * k)); c.height = Math.max(1, Math.ceil(P.h * k));
      const g = c.getContext('2d'); g.setTransform(c.width / P.w, 0, 0, c.height / P.h, -P.x * c.width / P.w, -P.y * c.height / P.h);
      g.beginPath(); rrect(g, P.x, P.y, P.w, P.h, 5); g.clip();
      g.strokeStyle = col; g.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
      for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
        g.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } g.closePath(); g.stroke();
      }
      pic = c;
    } catch (e) { pic = null; }
    if (BT_HEX.size > 8) BT_HEX.clear();
    BT_HEX.set(key, pic);
  }
  if (pic) { ctx.drawImage(pic, P.x, P.y, P.w, P.h); return; }
  btHexDraw(P, a);
}
// (the lattice drawn straight to the screen: only if its canvas could not be made)
function btHexDraw(P, a) {
  ctx.save(); ctx.beginPath(); rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.clip();
  ctx.strokeStyle = `rgba(150,130,230,${a})`; ctx.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
  for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}
// margin traces: along the page's edges, inside a band of BT_BAND px, each with a short right-angled jog
const BT_BAND = 9;
function btTraces(P, seed) {
  const k = P.x + ':' + P.y + ':' + seed; if (BT.traces[k]) return BT.traces[k];
  const r = seededRng(seed), out = [], b = BT_BAND - 3;
  for (let n = 0; n < 8; n++) {
    const side = n % 4, len = 30 + r() * 60, jog = 2 + r() * (b - 3);
    if (side === 0) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + 3; out.push([[x, y], [x + jog, y + 6], [x + jog, y + len], [x, y + len + 6]]); }
    else if (side === 1) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + P.w - 3; out.push([[x, y], [x - jog, y + 6], [x - jog, y + len], [x, y + len + 6]]); }
    else if (side === 2) { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + P.h - 3; out.push([[x, y], [x + 6, y - jog], [x + len, y - jog], [x + len + 6, y]]); }
    else { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + 3; out.push([[x, y], [x + 6, y + jog], [x + len, y + jog], [x + len + 6, y]]); }
  }
  return (BT.traces[k] = out.map(pts => pts.map(([x, y]) => [Math.round(x) + 0.5, Math.round(y) + 0.5])));
}
// (LAG REPORT 5ZJ98E, 2026-12-04: the book's body with its wide soft shadow (16 px blur over the whole book) was blurred afresh every
// frame, the heaviest single drawing of the inventory for the graphics card; on the phone the inventory stalled up to 2.9 s. It never
// changes, so it is kept as one picture (hudbake.js hlBake) and stamped; the corners, which shimmer, are still drawn live)
function btFrameBody(B) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 16 * RES; ctx.shadowOffsetY = 6 * RES;
  const fg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); fg.addColorStop(0, '#221c38'); fg.addColorStop(1, '#0d0a18');
  ctx.fillStyle = fg; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); rim.addColorStop(0, '#f6dc96'); rim.addColorStop(0.5, '#9a7230'); rim.addColorStop(1, '#e2be72');
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6; rrect(ctx, B.x + 0.8, B.y + 0.8, B.w - 1.6, B.h - 1.6, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,215,255,0.28)'; ctx.lineWidth = 0.6; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 6); ctx.stroke();
}
function btFrame(B) {
  if (!(typeof hlBake === 'function' && hlBake('btFrame', 'btf|' + B.x + ',' + B.y + ',' + B.w + ',' + B.h, B.x, B.y, B.w, B.h, 34, () => btFrameBody(B)))) btFrameBody(B);
  const now = performance.now();
  btCorner(B.x + 3, B.y + 3, 1, 1, now, 0); btCorner(B.x + B.w - 3, B.y + 3, -1, 1, now, 2); btCorner(B.x + 3, B.y + B.h - 3, 1, -1, now, 4); btCorner(B.x + B.w - 3, B.y + B.h - 3, -1, -1, now, 6);
}
function btPage(P, seed, now) {
  const pg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); pg.addColorStop(0, '#1a1530'); pg.addColorStop(1, '#0c0a1a');
  ctx.fillStyle = pg; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
  btHex(P, 0.05);
  btTraces(P, seed).forEach((pts, i) => {
    ctx.strokeStyle = 'rgba(140,120,230,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(175,155,255,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(190,170,255,0.55)'; for (const [x, y] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    if (i % 3 === 0) { const [x, y] = heartAlong(pts, ((now / 4200) + i * 0.27) % 1); ctx.fillStyle = 'rgba(225,215,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill(); }
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1.2; rrect(ctx, P.x + 0.6, P.y + 0.6, P.w - 1.2, P.h - 1.2, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, P.x + 2, P.y + 2, P.w - 4, P.h - 4, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(P.x + 6, P.y + 2.5); ctx.lineTo(P.x + P.w - 6, P.y + 2.5); ctx.stroke();
}
function btSpine(now) {
  const x = 320, y0 = PAGE_L.y + 4, y1 = PAGE_L.y + PAGE_L.h - 4;
  const sg = ctx.createLinearGradient(316, 0, 324, 0); sg.addColorStop(0, '#0a0814'); sg.addColorStop(0.5, '#2a2244'); sg.addColorStop(1, '#0a0814');
  ctx.fillStyle = sg; ctx.fillRect(316.5, y0 - 2, 7, y1 - y0 + 4);
  for (const dx of [-2, 0, 2]) { ctx.strokeStyle = dx ? 'rgba(232,190,100,0.45)' : 'rgba(140,215,255,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + dx + 0.5, y0); ctx.lineTo(x + dx + 0.5, y1); ctx.stroke(); }
  for (let y = y0 + 12; y < y1; y += 36) { ctx.fillStyle = '#ecd08a'; ctx.fillRect(x - 2, y - 1.5, 4, 3); }
  const f = (now / 3600) % 1, py = y0 + (y1 - y0) * f;
  for (let j = 0; j < 8; j++) { ctx.fillStyle = j ? `rgba(140,215,255,${0.5 * (1 - j / 8)})` : 'rgba(255,255,255,0.95)'; ctx.fillRect(x - 0.5, py - j * 2.2, 1.6, 1.6); }
}
function btTab(t, on, tx, ty, tw) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, tx + 1, ty + 2, tw, 24, 4); ctx.fill();
  const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#3e3466' : '#262040'); tg.addColorStop(1, on ? '#1c1736' : '#120f22');
  ctx.fillStyle = tg; rrect(ctx, tx, ty, tw, 24, 4); ctx.fill();
  if (t.col) { ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.4); ctx.fillRect(tx + 4, ty + 2.5, tw - 8, on ? 2.2 : 1.4); }
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.45)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, tx + 0.5, ty + 0.5, tw - 1, 23, 4); ctx.stroke();
}
// the book's chrome, redrawn (this replaces invextras.js's brown Bag look too: every tab, the Bag included, is the same book now)
drawBookChrome = function (m, now) {
  ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, VW, VH);
  if (typeof invScenery === 'function') invScenery(window.GAME, now);
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,4,14,0.65)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  goldTitle('INVENTORY', VW / 2, 18, 17, now);
  INV_TABS.forEach(t => {
    const on = m.tab === t.id, ty = BOOK.y - (on ? 19 : 15), tw = INV_TAB.w;
    btTab(t, on, t.x, ty, tw);
    if (invTabOpen(GAME.profile, t.id)) text(t.label, t.x + tw / 2, ty + 11, on ? '#ffffff' : '#e0dcf4', 8);
    else { ctx.fillStyle = 'rgba(8,6,14,0.7)'; rrect(ctx, t.x, ty, tw, 24, 4); ctx.fill(); text(`🔒 Lv ${invTabLv(t.id)}`, t.x + tw / 2, ty + 11, '#c8c0e0', 7.5); }
  });
  { const B = HOME_BTN, hov = hovered(B.x, B.y, B.w, B.h), ty = BOOK.y - (hov ? 19 : 15);
    btTab({ col: '#ffd27a' }, hov, B.x, ty, B.w); text('⌂ HOME [T]', B.x + B.w / 2, ty + 11, '#ffffff', 7.5); }
  btFrame(BOOK); btPage(PAGE_L, 11, now); btPage(PAGE_R, 23, now); btSpine(now);
  for (const [s, x] of [['L', 50], ['R', 590]]) { ctx.fillStyle = 'rgba(20,16,36,0.9)'; rrect(ctx, x - 6, BOOK.y - 12.5, 12, 13, 3); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 0.8; rrect(ctx, x - 5.5, BOOK.y - 12, 11, 12, 3); ctx.stroke(); text(s, x, BOOK.y - 6, '#ffffff', 8.5); }
};

// THE CORNERS: ELECTRONIC RUNES (same day, the user: "the corner of the book looks flat, it's just lines", then "electronic runes";
// BUILD IT to the mock-up). A dark metal corner piece with a gold rim fills the frame's border at each corner; along each arm four
// small runes drawn as circuit traces (angular strokes, a pad at each end), dim blue, one lit at a time in turn with a speck of
// light running through it; a cut crystal in a gold ring at the joint.
const btGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.35, '#e0b860'); g.addColorStop(0.7, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function btGem(x, y, r, c0, c1) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x, y - r + 1.2); ctx.lineTo(x + r + 1, y + 1.2); ctx.lineTo(x, y + r + 1.2); ctx.lineTo(x - r + 1, y + 1.2); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.strokeStyle = c1; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke();
}
const BT_RUNES = (() => { const r = seededRng(4711), out = [];
  for (let n = 0; n < 8; n++) { const strokes = [], k = 2 + Math.floor(r() * 2);
    let x = Math.floor(r() * 3) * 2, y = 0; const pts = [[x, y]];
    for (let s = 0; s < 3 + k; s++) { const d = Math.floor(r() * 4); if (d === 0) y = Math.min(8, y + 2 + Math.floor(r() * 2) * 2); else if (d === 1) x = x >= 3 ? x - 2 : x + 2; else if (d === 2) { x = x >= 3 ? x - 2 : x + 2; y = Math.min(8, y + 2); } else y = Math.min(8, y + 4); pts.push([x, y]); }
    strokes.push(pts);
    const bx = Math.floor(r() * 3) * 2, by = 2 + Math.floor(r() * 3) * 2; strokes.push([[bx, by], [bx === 4 ? 2 : bx + 2, by]]);
    out.push(strokes); }
  return out; })();
function btRune(i, x, y, lit, f) {
  const R = BT_RUNES[i % BT_RUNES.length], k = 0.95;
  ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
  for (const pts of R) {
    ctx.strokeStyle = lit ? 'rgba(170,235,255,0.95)' : 'rgba(110,170,220,0.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); pts.forEach(([a, b], j) => ctx[j ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); ctx.stroke();
    ctx.fillStyle = lit ? '#e8f8ff' : 'rgba(150,200,240,0.6)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x + a * k - 0.8, y + b * k - 0.8, 1.6, 1.6);
  }
  if (lit) { const pts = R[0], seg = pts.length - 1, t = f * seg, j = Math.min(seg - 1, Math.floor(t)), u = t - j;
    const px = x + (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u) * k, py = y + (pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u) * k;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 1, 0, 7); ctx.fill(); }
}
function btCorner(x, y, sx, sy, now, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  const L = 62, T = 12, P = [[-2, -2], [L, -2], [L, T - 5], [L - 5, T], [T + 6, T], [T, T + 6], [T, L - 5], [T - 5, L], [-2, L]];
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a + 1.5, b + 2)); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, L, L); g.addColorStop(0, '#2e2850'); g.addColorStop(1, '#100c20');
  ctx.fillStyle = g; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = btGold(0, 0, L, L); ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,220,0.5)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1, L - 2); ctx.lineTo(-1, -1); ctx.lineTo(L - 2, -1); ctx.stroke();
  // the runes along each arm, lit one at a time
  const slots = [[16, 1.5], [27, 1.5], [38, 1.5], [49, 1.5], [1.5, 16], [1.5, 27], [1.5, 38], [1.5, 49]], cyc = now / 650, on = Math.floor(cyc) % slots.length, f = cyc % 1;
  ctx.save(); ctx.scale(sx, sy);   // (runes stay upright: undo the mirroring)
  slots.forEach(([a, b], i) => btRune(i + seed, a * sx - (sx < 0 ? 5 : 0), b * sy - (sy < 0 ? 8 : 0), i === on, f));
  ctx.restore();
  ctx.restore();
  // the node at the joint: a small cut crystal in a gold ring
  const cx = x + sx * 5, cy = y + sy * 5;
  ctx.fillStyle = '#0c0a18'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = btGold(cx - 6, cy - 6, cx + 6, cy + 6); ctx.lineWidth = 1.4; ctx.stroke();
  btGem(cx, cy, 3.6, '#9ee4ff', '#1a4a8a');
}

;
// ==== js/loadhero.js ====
'use strict';
// THE LOADING SCREEN'S HERO (2026-11-27, with the energy-ball loading screen, js/loadscreen.js). The loading screen runs before the
// game's own code and art, so it can't draw the hero itself: while you play, three small pictures of your hero are kept in the
// browser (localStorage zch_ls_hero): arms raised in two poses (the 'cast' animation, facing down, at 250 and 500 ms) and the
// throw (the first strike, 'atk1', at 360 ms, with no slash effect). They're made again whenever the class or the look changes.
// A new player, or a browser without them, gets the default hero in assets/loadhero/0-2.png.
// The pictures are drawn in the screen's top-left corner at the very start of a frame and the corner is put straight back, so
// nothing shows.
// (2026-11-30, the user: "when ki bomb is thrown only 1 character throws it other characters just turn side ways", then BUILD IT:
// the throw was each class's first strike at 360 ms, which for most classes is a half-turned swing, some with their own slash art.
// It is now the forward 'cast' pose for every class; the loading screen's bow and lunge make it the throw)
// (2026-12-03, the user: "some character during loading move left right before throwing bomb, i want them in idle frame 1 hand
// up then throwing down bomb", then BUILD IT. The two gathering pictures were the cast at 250 and 500 ms, which for several classes
// are different frames, half turned, so the hero rocked left and right. Now the hero holds ONE front-facing hands-up frame of
// their cast while the ball gathers, then a bowed-forward frame for the throw. LH_POSE: [hands up, throw] frame numbers in each
// class's facing-down 'cast', picked by eye for every class; a class with no cast holds its idle frame. Pictures 0 and 1 are both
// the hands-up frame (older loading screens still swap between 0 and 1), picture 2 is the throw. The cast's own effect art (the
// ice sweep, wings of light) is left off.)
const LH = { key: 'zch_ls_hero', sig: null, at: 0, every: 5000 };
const LH_POSE = { 0: [4, 1], 1: [3, 1], 2: [3, 1], 3: [3, 1], 4: [3, 1], 5: [3, 1], 6: [11, 7], 7: [5, 9], 8: [5, 1], 9: [1, 10], 11: [3, 1], 12: [3, 0], 13: [1, 0], def: [3, 1] };
function lhPoses(pr) {
  const B = playerBanks(pr.cls || 0, pr.look || null, null), seq = B.anims.cast && B.anims.cast[2];
  const pair = LH_POSE[pr.cls || 0] || LH_POSE.def;
  if (!seq || seq.length <= Math.max(...pair)) return [['idle', 1], ['idle', 1], ['idle', 1]];
  const at = i => { let t = 0; for (let j = 0; j < i; j++) t += seq[j][1]; return t + seq[i][1] / 2; };
  return [['cast', at(pair[0])], ['cast', at(pair[0])], ['cast', at(pair[1])]];
}
// LIST2 item 10 (2026-11-28): one set of pictures per save slot (slot 1 keeps 'zch_ls_hero', slot 2 'zch_ls_hero_s2', core.js
// saveSlotTag), so playing slot 2 no longer puts its hero on slot 1's loading screen
LH.key = saveSlotTag(LH.key);
function lhCapture(pr) {
  // (NATIVE RESOLUTION 2026-11-28: the canvas may now be 3x and more; each hero is still drawn at most 2x, O px, as before, so
  // the saved pictures stay crisp and take no more room in the browser's storage than they did)
  const S = cv.width / VW, W = 80, D = Math.round(W * S), O = Math.min(D, W * 2), keep = ctx.getImageData(0, 0, D, D), out = [];
  const pb = playerBanks;
  playerBanks = (...a) => { const B = pb(...a); return B && B.fx ? { ...B, fx: null } : B; };   // (no cast effect art; put back below)
  try {
    for (const [anim, t] of lhPoses(pr)) {
      ctx.save(); ctx.setTransform(O / W, 0, 0, O / W, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, W); drawPlayerPreview(pr.cls || 0, pr.look || null, null, anim, 2, W / 2, 64, 2, t, true); ctx.restore();
      const c = document.createElement('canvas'); c.width = c.height = O; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, O, O, 0, 0, O, O);
      const px = g.getImageData(0, 0, O, O).data; let n = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 40) n++;
      if (n < 40) return null;   // (the hero's art isn't ready yet: try again later)
      out.push(c.toDataURL('image/png'));
    }
  } finally { playerBanks = pb; ctx.putImageData(keep, 0, 0); }
  return out;
}
function lhMaybe(now) {
  if (now - LH.at < LH.every) return; LH.at = now;
  const G = window.GAME, pr = G && (G.profile || G.saved); if (!pr) return;
  const sig = JSON.stringify([pr.cls || 0, pr.look || null]); if (sig === LH.sig) return;
  const pics = lhCapture(pr); if (!pics) return;
  try { localStorage.setItem(LH.key, JSON.stringify(pics)); } catch (e) {}
  LH.sig = sig;
}
{ const base = frame; frame = now => { try { lhMaybe(now); } catch (e) {} return base(now); }; }

;
// ==== js/titlecircle.js ====
'use strict';
// THE TITLE SCREEN: THE GREAT MAGIC CIRCLE (2026-11-27, the user: "title seems to be the only thing I like, everything else feels
// like it can be improved"; then mock-ups "in the style of anime and manga covers, with magic circuits in mind"; they picked E,
// "the background is empty" -> E3, "the diamonds don't blend well" -> soft points of light; BUILD IT). The logo is unchanged.
//   BACKGROUND  violet depths (a still layer, drawn once: a deep radial wash, faint speed lines from the centre, halftone dots
//               along the top), faint rows of card backs drifting the opposite way to their neighbours, two giant rune rings
//               turning very slowly across the whole screen, and small points of light drifting up with a faint glow.
//   CIRCLE      the hero in the middle of a great magic circuit: three rune rings turning at different speeds, ten circuit
//               traces running out with sparks, and six card backs orbiting slowly.
//   UI          the logo above (smaller), a name plate under the hero, NEW GAME and CONTINUE as slanted glass caption boxes,
//               and SETTINGS, GUIDE and RANKING under them. The diary (D), previous heroes (P), save slots (H), keepsake photo
//               and session recap / tips still draw over it from their own files; the slots pill and the recap line are moved
//               so they don't sit on the new buttons.
// ui.js drawTitle and updateTitle hand over to tcDraw and TC (button places) when this file is loaded.
const TC = { cx: VW / 2, cy: 236, still: null,
  btn: [{ x: VW / 2 - 166, y: 300, w: 156, h: 24 }, { x: VW / 2 + 10, y: 300, w: 156, h: 24 }], solo: { x: VW / 2 - 78, y: 300, w: 156, h: 24 },
  small: ['SETTINGS', 'GUIDE', 'RANKING'].map((label, i) => ({ label, x: VW / 2 - 98 + i * 66, y: 330, w: 62, h: 15 })) };
// (the add-ons' places, set as the title is drawn because some of those files load after this one: the slots pill moves to the
// top right corner, the recap / tip line moves up under the logo)
function tcPlaceAddOns() {
  if (typeof SLOTUI === 'object') { SLOTUI.btn.x = VW - 8 - SLOTUI.btn.w; SLOTUI.btn.y = 10; }
  if (typeof RECAP === 'object') RECAP.y = 118;
}
const tcBtnRect = (game, i) => game.saved ? TC.btn[i] : TC.solo;
// the still layer: wash, speed lines and halftone dots, drawn once at the screen's resolution
function tcStill() {
  const S = cv.width / VW; if (TC.still && TC.still.S === S) return TC.still.c;
  const c = document.createElement('canvas'); c.width = Math.round(VW * S); c.height = Math.round(VH * S); const g = c.getContext('2d'); g.scale(S, S);
  const { cx, cy } = TC, w = g.createRadialGradient(cx, cy, 20, cx, cy, VW * 0.8); w.addColorStop(0, '#2a2058'); w.addColorStop(0.6, '#120e2a'); w.addColorStop(1, '#05040a'); g.fillStyle = w; g.fillRect(0, 0, VW, VH);
  const r = seededRng(11); g.strokeStyle = 'rgba(180,170,255,0.08)';
  for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, a0 = 110 + r() * 40; g.lineWidth = 0.4 + r() * 1.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * a0, cy + Math.sin(a) * a0); g.lineTo(cx + Math.cos(a) * 600, cy + Math.sin(a) * 600); g.stroke(); }
  g.fillStyle = 'rgba(150,130,230,0.1)';
  for (let y = 0; y < 120; y += 7) for (let x = (y / 7) % 2 ? 3.5 : 0; x < VW; x += 7) { const rr = 2.2 * (1 - y / 120); if (rr > 0.3) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }
  TC.still = { S, c }; return c;
}
function tcRing(cx, cy, R, now, col, speed, ticks) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(now / speed); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  for (let i = 0; i < ticks; i++) { const a = i / ticks * Math.PI * 2, L = i % 4 ? 3 : 7; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * (R + L), Math.sin(a) * (R + L)); ctx.stroke();
    if (i % 6 === 0) { ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.fillRect(-2, -R - 13, 4, 3); ctx.fillRect(-0.5, -R - 16, 1, 6); ctx.restore(); } }
  ctx.restore();
}
function tcTrace(pts, now, i) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = 'rgba(160,215,255,0.18)'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(160,215,255,0.85)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.fillStyle = 'rgba(160,215,255,0.9)'; for (const [x, y] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  const [sx, sy] = heartAlong(pts, ((now / 2600) + i * 0.31) % 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, sy, 1.3, 0, 7); ctx.fill(); ctx.restore();
}
// a slanted glass caption box (the buttons)
function tcBox(B, label, on, now, slant = 8) {
  const { x, y, w, h } = B, P = [[x + slant, y], [x + w, y], [x + w - slant, y + h], [x, y + h]];
  const path = () => { ctx.beginPath(); P.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); };
  ctx.save(); ctx.translate(2, 3); path(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, on ? '#4c3c80' : '#2a2346'); g.addColorStop(1, on ? '#1e1838' : '#110e20'); path(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = on ? '#ffe7a0' : '#a8884a'; ctx.lineWidth = on ? 1.5 : 1; ctx.stroke();
  ctx.strokeStyle = on ? 'rgba(170,230,255,0.75)' : 'rgba(150,130,230,0.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x + 6, y + h - 4); ctx.lineTo(x + w * 0.3, y + h - 4); ctx.lineTo(x + w * 0.3 + 4, y + h - 8); ctx.lineTo(x + w * 0.55, y + h - 8); ctx.stroke();
  if (on) { ctx.save(); path(); ctx.clip(); const sh = ((now / 2400) % 1) * (w + 60) - 30, sg = ctx.createLinearGradient(x + sh - 20, 0, x + sh + 20, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,245,215,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(x, y, w, h); ctx.restore(); }
  text(label, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : '#e8e2f8', h > 20 ? 10.5 : 7.5);
}
function tcDraw(game, m, now) {
  resetView(); tcPlaceAddOns(); const { cx, cy } = TC, s = game.saved;
  // (the fan of card backs behind the logo's name, as ui.js's own title draws it)
  { const LG = TITLE_LOGO; LG.cards = () => { if (typeof drawCardBack !== 'function') return; const F = TITLE_FAN, k = LG.w / 707, w = F.w * k, h = F.h * k;
      for (let i = 0; i < F.n; i++) { const t = (i - (F.n - 1) / 2) * F.tilt; ctx.save(); ctx.translate(cx - LG.w / 2 + F.x * k, LG.y + F.y * k); ctx.rotate(t); ctx.translate(0, -F.r * k); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5 * RES; drawCardBack(-w / 2, -h / 2, w, h, now); ctx.restore(); } }; }
  ctx.drawImage(tcStill(), 0, 0, VW, VH);
  // faint rows of card backs drifting the opposite way to their neighbours
  const cb = img('assets/card_back.png');
  if (cb && cb.complete && cb.naturalWidth) { ctx.save(); ctx.globalAlpha = 0.16; const cw = 46, ch = 64, gp = 12;
    for (let r = 0, y = -10; y < VH; r++, y += ch + 10) { const dir = r % 2 ? 1 : -1, off = (((now / 1000) * (8 + r % 3 * 3) * dir) % (cw + gp) + (cw + gp)) % (cw + gp); for (let x = -cw - gp + off; x < VW + cw; x += cw + gp) ctx.drawImage(cb, x, y, cw, ch); }
    ctx.restore(); }
  // two giant rune rings across the screen, and points of light drifting up
  ctx.save(); ctx.globalAlpha = 0.5; tcRing(cx, cy, 300, now, 'rgba(160,140,240,0.35)', 40000, 120); tcRing(cx, cy, 250, now, 'rgba(255,215,130,0.22)', -50000, 90); ctx.restore();
  for (let i = 0; i < 34; i++) { const k = ((now / (9000 + (i % 5) * 1700)) + i * 0.173) % 1, x = (i * 151.3 + Math.sin(now / 2300 + i) * 16) % VW, y = VH + 10 - k * (VH + 30), a = Math.sin(k * Math.PI);
    const gl = ctx.createRadialGradient(x, y, 0, x, y, 6); gl.addColorStop(0, `rgba(170,225,255,${0.35 * a})`); gl.addColorStop(1, 'rgba(170,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = `rgba(235,248,255,${0.85 * a})`; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, i % 4 ? 2 : 3, i % 4 ? 2 : 3); }
  { const vg = ctx.createRadialGradient(cx, cy, 90, cx, cy, VW * 0.65); vg.addColorStop(0, 'rgba(6,4,14,0)'); vg.addColorStop(1, 'rgba(4,2,10,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); }
  // the great magic circuit
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, r1 = 160 + (i % 3) * 30, x0 = cx + Math.cos(a) * 112, y0 = cy + Math.sin(a) * 112 * 0.9, x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1 * 0.9;
    tcTrace([[x0, y0], [x1, y0 + (y1 - y0) * 0.5], [x1, y1]], now, i); }
  tcRing(cx, cy, 108, now, 'rgba(160,225,255,0.6)', 14000, 60); tcRing(cx, cy, 84, now, 'rgba(255,215,130,0.55)', -10000, 44); tcRing(cx, cy, 60, now, 'rgba(200,180,255,0.5)', 7000, 32);
  if (cb && cb.complete && cb.naturalWidth) for (let i = 0; i < 6; i++) { const a = now / 9000 + i / 6 * Math.PI * 2, x = cx + Math.cos(a) * 132, y = cy + Math.sin(a) * 40; ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(a)); ctx.drawImage(cb, x - 10, y - 14, 20, 28); ctx.restore(); }
  { const gl = ctx.createRadialGradient(cx, cy, 5, cx, cy, 70); gl.addColorStop(0, 'rgba(190,230,255,0.35)'); gl.addColorStop(1, 'rgba(190,230,255,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - 80, cy - 80, 160, 160); }
  if (s) { ctx.save(); ctx.imageSmoothingEnabled = false; try { drawPlayerPreview(s.cls, s.look || {}, 3, 'idle', 2, cx, cy + 30, 4, now, true); } catch (e) {} ctx.restore(); }
  // the logo, as the player designed it, above
  { const LG = TITLE_LOGO, li = img(LG.src), k = 0.62;
    if (li && li.complete && li.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(cx, 0); ctx.scale(k, k); ctx.translate(-cx, -LG.y);
      if (LG.cards) LG.cards(); ctx.drawImage(li, cx - LG.w / 2, LG.y, LG.w, LG.h); ctx.restore(); } }
  // the hero's plate, the buttons
  if (s) { ctx.fillStyle = 'rgba(8,6,16,0.72)'; rrect(ctx, cx - 86, 270, 172, 22, 6); ctx.fill(); ctx.strokeStyle = 'rgba(232,190,100,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, cx - 85.5, 270.5, 171, 21, 6); ctx.stroke();
    text(`${(s.look && s.look.name) || 'Hero'} · Lv ${s.lv || 1} ${className(s.cls)}`, cx, 277.5, '#ffd27a', 8); text(`${s.cards.length} cards · ${s.stats.kills} kills`, cx, 286.5, '#e8e4f8', 7); }
  if (!m.diary && !m.prev && !m.slots) {
    if (s) { tcBox(TC.btn[0], 'NEW GAME', m.cur === 0, now); tcBox(TC.btn[1], 'CONTINUE', m.cur === 1, now); } else tcBox(TC.solo, 'NEW GAME', m.cur === 0, now);
    TC.small.forEach((B, i) => tcBox(B, B.label, m.cur === 10 + i, now, 5));
  }
  // (a dark backing for the session recap or tip line, which sessionrecap.js writes at RECAP.y: the recap's lines at y, y+10,
  // y+20; a tip at y+6. The box is centred on them.)
  if (typeof RECAP === 'object' && !m.prev && (game.lastRecap || (s && typeof tipsOn === 'function' && tipsOn()))) { const R = game.lastRecap, top = R ? RECAP.y - 7 : RECAP.y - 1, h = R ? (R.next ? 34 : 24) : 14; ctx.fillStyle = 'rgba(8,6,16,0.72)'; rrect(ctx, cx - 170, top, 340, h, 6); ctx.fill(); }
  text('Built from the original Zenonia sprites (Gamevil, 2009) — fan project, not for distribution', VW / 2, 352, '#b8b0c8', 7);
  if (typeof GAME_VERSION !== 'undefined') text(`v${GAME_VERSION}`, VW - 8, 352, '#c8b890', 7, 'right');
}
// the three small buttons: SETTINGS (the pause menu's own settings page), GUIDE (the guide in a new tab), RANKING; each comes
// back to the title. Picked with a click or tap, or with the arrows (they're 10, 11, 12 in the title's list).
const tcTitleMenu = game => ({ type: 'title', cur: game.saved ? 1 : 0 });
function tcSmall(game, i) {
  if (i === 0) { game.menu = { type: 'pause', cur: 0, view: 'settings', t: 0, tab: (typeof SET_UI === 'object' && SET_UI.tab) || 0, row: 0, top: 0, fromTitle: true }; return; }
  if (i === 1) { try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); return; }
  const r = rankMenu(); r.fromTitle = true; game.menu = r;
}
{ const up = updatePause; updatePause = (game, m, dt) => { const r = up(game, m, dt); if (m.fromTitle && game.scene === 'title' && (game.menu !== m || !m.view)) game.menu = tcTitleMenu(game); return r; }; }
// (the ranking reads the hero from game.profile, which is empty on the title: it's shown the saved hero instead)
const tcAsSaved = game => Object.assign(Object.create(game), { profile: game.saved || {} });
{ const ur = updateRank; updateRank = (game, m, ...a) => { if (!m.fromTitle) return ur(game, m, ...a); const g = tcAsSaved(game), r = ur(g, m, ...a); if (g.menu !== m) game.menu = tcTitleMenu(game); return r; };
  const dr = drawRank; drawRank = (game, m, ...a) => m.fromTitle ? dr(tcAsSaved(game), m, ...a) : dr(game, m, ...a); }

;
// ==== js/touchkeys.js ====
'use strict';
// TOUCH KEYS FOR KEY-ONLY PROMPTS (2026-11-27, improvement list E7 and E9). Loads after netplay.js, netparty.js, netquest.js and
// beltmove.js (it wraps their drawing). On a touch screen only (touch.js TOUCH.on):
//   loot roll      the co-op loot roll's 'K: NEED · ;: PASS' line is tappable, like the hint lines in menus
//   quick chat     each row of the quick-chat wheel (MORE > CHAT) and of the emote wheel (MORE > EMOTE) is a button for its number key
//                  (LIST2 item 15, 2026-11-28: on touch drawn as a panel of 32 px buttons, tkWheel below)
//   item belt      a tap on the last socket's top corner used the item there, not the hide 'x' beside it (E9)
// a whole-row tap box for (x, y, w, h) in the current transform, pressing the given key codes (the same list touch.js taps read)
function tapRow(x, y, w, h, codes) {
  if (typeof TOUCH === 'undefined' || !TOUCH.on || typeof TAPK === 'undefined') return;
  const t = ctx.getTransform(), sx = VW / cv.width, sy = VH / cv.height;
  const ax = (t.a * x + t.c * y + t.e) * sx, ay = (t.b * x + t.d * y + t.f) * sy, bw = t.a * w * sx, bh = t.d * h * sy;
  const B = { x: ax, y: ay, w: bw, h: bh };
  TAPK.now.push({ x: ax, y: ay, w: bw, h: bh, cx: ax + bw / 2, cy: ay + bh / 2, k: B, codes });
}
// the loot roll: its key line counts as a hint while it draws (touch.js text wrapper, TOUCH.hintWorld)
if (typeof drawNetRoll === 'function') {
  const base = drawNetRoll;
  drawNetRoll = function (...a) {
    if (typeof TOUCH === 'undefined' || !TOUCH.on) return base.apply(this, a);
    TOUCH.hintWorld = true;
    try { return base.apply(this, a); } finally { TOUCH.hintWorld = false; }
  };
}
// LIST2 item 15 (2026-11-28): on a touch screen the quick-chat and emote wheels were lists of 10-11 px rows under the stick, too
// thin for a finger. There they are drawn instead as a small panel of 32 px buttons, clear of the stick and the right-hand
// buttons (TKWHEEL: where and how big); each button presses its number key, as before. A mouse or keyboard keeps the old lists.
const TKWHEEL = { x: 120, bottom: VH - 112, bw: 70, bh: 32, gap: 4, pad: 8, head: 16 };
function tkWheel(title, col, list) {
  const K = TKWHEEL, cols = Math.min(4, list.length), rows = Math.ceil(list.length / cols);
  const W = K.pad * 2 + cols * K.bw + (cols - 1) * K.gap, H = K.head + rows * K.bh + (rows - 1) * K.gap + K.pad, x = K.x, y = K.bottom - H;
  ctx.save();
  ctx.fillStyle = 'rgba(20,13,8,0.9)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  text(title, x + W / 2, y + 9, col, 7.5);
  list.forEach((s, i) => {
    const bx = x + K.pad + (i % cols) * (K.bw + K.gap), by = y + K.head + Math.floor(i / cols) * (K.bh + K.gap);
    ctx.fillStyle = 'rgba(255,236,200,0.07)'; rrect(ctx, bx, by, K.bw, K.bh, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,216,96,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, K.bw - 0.8, K.bh - 0.8, 5); ctx.stroke();
    text(String(i + 1), bx + 6, by + 8, '#ffd860', 7, 'left');
    // (the phrase, cut with an ellipsis if Large text makes it wider than its button)
    let p = String(s); while (p.length > 3 && textW(p, 7) > K.bw - 8) p = p.slice(0, -2) + '…';
    text(p, bx + K.bw / 2, by + K.bh / 2 + 4, '#f4ecd8', 7);
    tapRow(bx - K.gap / 2, by - K.gap / 2, K.bw + K.gap, K.bh + K.gap, ['Digit' + (i + 1)]);
  });
  ctx.restore();
}
const tkTouch = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof TAPK !== 'undefined';
// the quick-chat wheel (netparty.js drawNetChatWheel)
if (typeof drawNetChatWheel === 'function') {
  const base = drawNetChatWheel;
  drawNetChatWheel = function (game, ...r) {
    const C = game && game.netChat;
    if (!tkTouch() || !(C && C.open && game.net && typeof NCHAT !== 'undefined')) return base.call(this, game, ...r);
    tkWheel('QUICK CHAT', '#8fd8ff', NCHAT.slice(0, 9));
  };
}
// the emote wheel (netquest.js drawNetEmoteWheel)
if (typeof drawNetEmoteWheel === 'function') {
  const base = drawNetEmoteWheel;
  drawNetEmoteWheel = function (game, ...r) {
    const E = game && game.netEmote;
    if (!tkTouch() || !(E && E.open && game.net && typeof NEMOTE !== 'undefined')) return base.call(this, game, ...r);
    tkWheel('EMOTES', '#ffd27a', NEMOTE.list.slice(0, 9));
  };
}
// the belt's hide 'x' (beltmove.js: a circle of tap radius 11 on the plate's top-right corner) reached into the last socket, so a tap
// on that socket's top corner hid the belt. A tap inside a socket now uses the item; the x keeps the rest of its circle.
if (typeof drawItemBelt === 'function' && typeof BELTMOVE !== 'undefined') {
  const base = drawItemBelt;
  drawItemBelt = function (game, ...r) {
    if (typeof TOUCH !== 'undefined' && TOUCH.on && mouse.click && !SET.beltHide && !BELTMOVE.drag && game && game.profile && typeof beltSlot === 'function') {
      const w = 4 * BELT.s + 3 * BELT.gap + 10, xc = BELT.x + w - 2, yc = BELT.y + 2, S = beltSlot(3);
      const inSock = mouse.x >= S.x && mouse.x < S.x + S.w && mouse.y >= S.y && mouse.y < S.y + S.h;
      if (inSock && Math.hypot(mouse.x - xc, mouse.y - yc) <= 11) {
        const it = beltItems(game.profile)[3]; mouse.click = false;
        if (it) useBeltEntry(game, it);
      }
    }
    return base.call(this, game, ...r);
  };
}

;
// ==== js/devguard.js ====
'use strict';
// DEV HEROES STAY OFF THE ONLINE BOARDS (2026-11-27, with dev.js "this PC only"): a hero that has ever had the dev panel
// (devHero: pr.dev set, or the OmegaKingX class) never posts to the online ranking or the shared market; reading them is fine.
// (Loaded after rank.js and market.js, whose callers it wraps.)
{
  const blocked = body => !!(body && window.GAME && typeof devHero === 'function' && devHero(GAME.profile));
  if (typeof rankCall === 'function') { const b = rankCall; rankCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
  if (typeof mktCall === 'function') { const b = mktCall; mktCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
}

;
// ==== js/perfmemo.js ====
'use strict';
// PERFORMANCE MEMOS (2026-11-27, from the improvement list, B2 and B4). Loaded last, so it wraps the finished functions.
//   B2  enemiesOf(world, a) built a new filtered list of every actor for every monster, every frame (N x N work in a crowded
//       fight). Now one list per side (team) is built once per frame and shared; a hero in a friendly duel still gets its own.
//   B4  cardStacks(pr) copied, sorted and grouped the whole card collection 8-12 times a frame while the inventory was open.
//       Now the last result is reused while a quick fingerprint of the cards, the deck, the spell slots, the fusion and the
//       open menu is unchanged, so a change to any card shows at once.
const PMEMO = { f: 0 };
{ const ef = endFrameInput; endFrameInput = (...a) => { PMEMO.f++; return ef(...a); }; }
// ---- B2
{
  const base = enemiesOf, cache = new Map(); let f = -1, w0 = null;
  enemiesOf = (world, a) => {
    if (!a || a.duelLive || !world) return base(world, a);
    if (f !== PMEMO.f || w0 !== world) { cache.clear(); f = PMEMO.f; w0 = world; }
    let L = cache.get(a.team); if (!L) { L = base(world, a); cache.set(a.team, L); }
    return L;
  };
}
// ---- B4 (the key also carries the F element filter and the slot being filled: they change the list too)
function pmHash(h, s) { s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
function pmCardsSig(pr) {
  let h = (pr.cards || []).length | 0;
  for (const c of pr.cards || []) {
    h = pmHash(h, c.uid);
    h = (h * 31 + (c.tier | 0) + (c.aw | 0) * 7 + (c.eng ? 97 + (c.eng.tier | 0) : 0) + (c.fusion ? 5 : 0) + (c.hl ? (c.hl.lv | 0) * 3 + 1 : 0)) | 0;
    if (c.eng) h = pmHash(h, c.eng.id); if (c.skin) h = pmHash(h, c.skin); if (c.skinOwn) h = pmHash(h, c.skinOwn.join(','));
  }
  for (const u of pr.deck || []) h = pmHash(h, u);
  for (const u of pr.spells || []) h = pmHash(h, u || '-');
  return pmHash(h, pr.fusion || '');
}
{
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    if (!pr || !pr.cards) return base(pr);
    const M = window.GAME && GAME.menu, key = M ? M.type + ':' + (M.tab || '') + ':' + (M.cardEl || '') + ':' + (M.fillSlot != null ? M.fillSlot : '') : '-', sig = pmCardsSig(pr);
    if (memo && memo.pr === pr && memo.sig === sig && memo.key === key) return memo.out;
    const out = base(pr); memo = { pr, sig, key, out }; return out;
  };
}
// ---- B1 / E5 (2026-11-27): on PERFORMANCE = Fast (Settings; meant for slower phones) the world is drawn without its per-sprite
// filters (glows, tints, drop-shadows) and blurred shadows, the costliest effects on a phone's GPU. Sharp looks as before, and
// menus are untouched (Soul Frame colours still show there). Only while drawWorld runs.
{
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'filter'), sd = Object.getOwnPropertyDescriptor(P, 'shadowBlur');
  let off = false;
  if (fd && fd.set) Object.defineProperty(P, 'filter', { configurable: true, enumerable: fd.enumerable, get: fd.get, set(v) { if (off && v !== 'none') return; fd.set.call(this, v); } });
  if (sd && sd.set) Object.defineProperty(P, 'shadowBlur', { configurable: true, enumerable: sd.enumerable, get: sd.get, set(v) { if (off && v) return; sd.set.call(this, v); } });
  const dw = drawWorld;
  drawWorld = (...a) => { off = !!(typeof SET !== 'undefined' && SET.fast); try { return dw(...a); } finally { off = false; } };
  // (B14: ground chunks painted ahead in idle time, world.js bgIdlePaint, are painted under the same rule as inside drawWorld)
  PMEMO.asWorld = fn => { const o = off; off = !!(typeof SET !== 'undefined' && SET.fast); try { return fn(); } finally { off = o; } };
}
// ---- B15 (2026-11-27): THE HERO'S SPEED. speedOf runs through five layers (combat.js, then foeelite, vehicles, cavetraps and
// foodcards.js), and a hero's speed is asked for several times a frame (moving, the car's checks and sound, the animals).
// A hero's last answer is kept for the frame (PMEMO.f) and used again only while every value those layers read is the same
// (a status, a meal, the car's throttle, a snare...), so a change in the middle of a frame still shows at once.
{
  const base = speedOf, M = { f: -1, a: null, v: 0, k: [] };
  speedOf = a => {
    if (!a || a.kind !== 'player' || !a.status || (a.foodBuff && !a.foodBuff.E)) return base(a);
    const P = a.passives, me = a.meal, fb = a.foodBuff, k = M.k;
    const sw = P ? P.swift : undefined, lb = a.transcend > 0 ? layerBoost(a) : 0, ms = me ? me.speed : undefined, sn = a.snareUntil > performance.now();
    if (M.f === PMEMO.f && M.a === a && k[0] === a.spd && k[1] === sw && k[2] === lb && k[3] === ms && k[4] === a.devSpeed && k[5] === a.driving
      && k[6] === (a.weedsT > 0) && k[7] === (a.spellHasteT > 0) && k[8] === !!a.status.slow && k[9] === !!a.status.freeze && k[10] === a.elite
      && k[11] === a.vThrottle && k[12] === sn && k[13] === (fb ? fb.E.speed : undefined)) return M.v;
    const v = base(a);
    M.f = PMEMO.f; M.a = a; M.v = v;
    k[0] = a.spd; k[1] = sw; k[2] = lb; k[3] = ms; k[4] = a.devSpeed; k[5] = a.driving; k[6] = a.weedsT > 0; k[7] = a.spellHasteT > 0;
    k[8] = !!a.status.slow; k[9] = !!a.status.freeze; k[10] = a.elite; k[11] = a.vThrottle; k[12] = sn; k[13] = fb ? fb.E.speed : undefined;
    return v;
  };
}
// ---- PHONE LAG FIXES (2026-11-28, the user's phone playtest; DESIGN.md "Phone lag fixes"). PWARM: work done ahead in idle time,
// one small job per idle moment (requestIdleCallback), so the frame where it would be needed finds it ready.
//   pwarmAdd(key, fn): queue fn once per key; fn returns false to be called again later (not loaded yet, or one step of several).
//   Every second or so pwarmWatch looks at where the hero is and queues what may be needed soon:
//   - the Wilds: the sheets of the monsters that live round the hero, decoded (a new monster's first draw decoded its sheet then)
//   - the hero's three skills: their effect frames' colour copies (world.js fcTinted), so a first cast draws no new filter passes
//   - a town: the Summoning Shrine's cabinet (cabinet.js cabBake, two full-screen bakes), its art, and the card wall's art
//   - the Summoning Shrine open: the cabinet's other four lights, used during a summon
//   - a black hole opening: its banner's crest and title (journey.js buildCrest, holeTitlePix), the wings and its plate's art
//   fn(deadline) may return 'step': one step of a longer job done (morecards.js tintStep); the job stays first in the queue
//   (2026-11-28, DESIGN.md "Colouring in small steps"), so what was queued first (the monsters near the hero) is finished first.
const PWARM = { q: [], keys: new Set(), done: new Set(), busy: false, f: 0, g: null, gl: undefined };
// (low: 2026-12-03, a job run only when no other is waiting: the label warm-up below)
function pwarmAdd(key, fn, low = false) {
  if (PWARM.keys.has(key) || PWARM.done.has(key)) return;
  PWARM.keys.add(key); PWARM.q.push({ key, fn, n: 0, s: 0, low }); pwarmKick();
}
function pwarmKick() {
  if (PWARM.busy || !PWARM.q.length) return;
  PWARM.busy = true;
  if (typeof requestIdleCallback === 'function') requestIdleCallback(pwarmRun, { timeout: 2000 });
  else setTimeout(() => pwarmRun(null), 150);
}
function pwarmRun(dl) {
  PWARM.busy = false;
  // (the first job that is not low, else the first low one)
  let i = PWARM.q.findIndex(q => !q.low); if (i < 0) i = 0;
  const J = PWARM.q.splice(i, 1)[0]; if (!J) return;
  let r = true;
  try { r = J.fn(dl); } catch (e) { r = true; }
  const done = r !== false;
  if (r === 'step' && ++J.s < 20000) PWARM.q.unshift(J);
  else if (done || ++J.n > 60) { PWARM.keys.delete(J.key); if (done) PWARM.done.add(J.key); } else PWARM.q.push(J);
  // (a short breath between jobs, so a frame always gets in between)
  if (PWARM.q.length) setTimeout(pwarmKick, 30);
}
// an image decoded ahead (its first draw no longer decodes it in the middle of a frame)
function pwarmImg(src) {
  if (!src) return;
  pwarmAdd('img:' + src, () => { const im = img(src); if (!im || !im.complete || !im.naturalWidth) return false; if (im.decode) im.decode().catch(() => {}); return true; });
}
// a canvas made in idle time is painted now (a one-pixel read), not later in the frame that first shows it
function pwarmFlush(c) { try { if (c && c.getContext) c.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) {} }
// the same without a wait (2026-11-28): the browser paints a canvas only when it is first used; copying it into a WebGL texture
// makes the graphics card paint it now, and the main thread goes on (no read-back, so the canvas also stays on the card).
// false when there is no WebGL (the caller then uses pwarmFlush)
function pwarmGpu(c) {
  try {
    let G = PWARM.gl;
    if (G === undefined) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1;
      const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      G = PWARM.gl = gl ? { gl, t: gl.createTexture() } : null;
      if (G) { gl.bindTexture(gl.TEXTURE_2D, G.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); }
    }
    if (!G || !c || G.gl.isContextLost()) return false;
    const gl = G.gl;
    gl.bindTexture(gl.TEXTURE_2D, G.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    // (then back to one pixel, so the copy's memory is let go)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.flush();
    return true;
  } catch (e) { return false; }
}
// the filter string as the canvas gives it back (the colour copies are keyed by it)
function pwarmFilter(f) { const g = PWARM.g || (PWARM.g = document.createElement('canvas').getContext('2d')); g.filter = 'none'; g.filter = f; return g.filter; }
function pwarmSkills(p) {
  // (on PERFORMANCE = Fast the world draws no filters at all: nothing to make)
  if ((typeof SET !== 'undefined' && SET.fast) || typeof fcTinted !== 'function' || !p || !p.spells || !D.fx || !D.fx.skill) return;
  const B = D.fx.skill, im = B.canvas || img(B.imgs ? B.imgs[0] : B.img);
  for (const sp of p.spells) {
    if (!sp || sp.fx == null) continue;
    const f0 = elementFilter(sp.el), f = pwarmFilter((f0 === 'none' ? '' : f0 + ' ') + `hue-rotate(${sp.hue || 0}deg)`);
    pwarmAdd('skill:' + sp.fx + '|' + f, () => {
      if (!im || !im.complete || !im.naturalWidth) return false;
      if (!fcColorOnly(f)) return true;
      const seen = new Set();
      for (let d = 0; d < 4; d++) { const seq = B.anims[fxDir(sp.fx, d)]; if (!seq) continue; for (const e of seq) { const r = e && B.frames[e[0]]; if (!r || seen.has(e[0])) continue; seen.add(e[0]); FCACHE.frame = -2; FCACHE.made = 0; const E = fcTinted(im, r[0], r[1], r[2], r[3], f); if (E) pwarmFlush(E.c); } }
      return true;
    });
  }
}
function pwarmWilds(w) {
  const R = typeof regionAt === 'function' && regionAt(w.player.x); if (!R || R.zone < 0) return;
  for (const zi of [R.zone, R.zone + 1]) {
    const Z = ZONES[zi]; if (!Z) continue;
    for (const sp of (Z.mobs || []).concat(Z.mobs2 || [])) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
  }
}
function pwarmShrine(open) {
  if (typeof cabBake !== 'function') return;
  // (2026-12-03, HF5FUT: the cabinet's lights are ready-made pictures now (cabinet.js cabPic): each is decoded ahead, off the main
  // thread, instead of drawn here, 100-135 ms a light on the user's phone)
  for (const th of open ? ['dark', 'green', 'red', 'rainbow'] : ['violet', 'gold']) pwarmImg(cabPic(th));
  if (open) return;
  for (const s of [CASINO.fx.sheet, CASINO.coin.sheet, CASINO.hall, 'assets/card_back.png', 'assets/ui_crown.png']) pwarmImg(s);
  const rows = typeof casinoWallCards === 'function' && casinoWallCards();
  if (rows) for (const row of rows) for (const [sp] of row) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
}
function pwarmHole(c) {
  if (typeof buildCrest !== 'function' || !c) return;
  const rank = caveRank(c), T = holeTier(rank), H = holeTheme(rank, T), name = dreadOf(rank).name;
  pwarmAdd('crest:' + rank + '|' + T, () => { buildCrest(rank, T); return true; });
  pwarmAdd('htitle:' + name + '|' + T, () => { holeTitlePix(name, fontPx(name.length > 16 ? 18 + T : 21 + T * 1.5), H, T); return true; });
  pwarmAdd('wings', () => { if (!WING_IMG.naturalWidth) return false; WING_IMG.decode().catch(() => {}); return true; });
  const A = HOLE_PLATE_ART[HOLE_DREAD.indexOf(dreadOf(rank))]; if (A) pwarmImg(A.src);
}
function pwarmWatch() {
  const G = window.GAME, w = G && G.world, p = w && w.player;
  if (!G || G.scene !== 'world' || !p || !G.profile) return;
  if (G.menu && G.menu.type === 'gacha') { if (!G.menu.results) pwarmShrine(true); return; }
  // (2026-12-02, the user's lag report HF5FUT: on a phone each cabinet bake is one 100-135 ms job, and it ran anywhere in town, even
  // behind other menus. On touch it now waits until the hero is near the Card Hall, on the way to the summons, with no menu open)
  const nearHall = () => { const H = VILLAGE.shops.find(q => q.id === 'cards'); return !H || Math.hypot(p.x - (H.bx * T + 8 + TOWN_OX), p.y - (H.by * T + TOWN_OY)) < 220; };
  if (w.overworld && !w.interior && typeof inTown === 'function' && inTown(p.x)) { if (!(typeof TOUCH !== 'undefined' && TOUCH.on) || (!G.menu && nearHall())) pwarmShrine(false); }
  else if (w.overworld && !w.interior) pwarmWilds(w);
  pwarmSkills(p);
  if (w.caves) for (const c of w.caves) if (c.open) pwarmHole(c);
}
{ const ef = endFrameInput; endFrameInput = (...a) => { if (++PWARM.f % 45 === 0) { try { pwarmWatch(); } catch (e) {} } return ef(...a); }; }
// ---- LABEL WARM-UP (2026-12-03, lag report HF5FUT: the inventory froze 65-130 ms on its first opening on the user's phone, the hub
// 145 ms, the login page 55 ms; on this PC the inventory's first frame was 35 ms against 2 ms after, much of it its text labels, each
// drawn once and kept (core.js pixText), ~5 ms each on the phone). The labels made while a page is open are noted (without digits,
// which change: counts, prices, timers; at most PLABEL.max, the latest kept) in localStorage 'zch_labels'; at the next start they
// are made again in idle time, one per idle moment (PWARM), so a page opens with its labels ready. Through the outermost pixText,
// so the text size, the language and its font give the same labels as the page would.
const PLABEL = { key: 'zch_labels', max: 400, list: [], seen: new Set(), dirty: false, warming: false, saveT: 0 };
{
  try { const L = JSON.parse(localStorage.getItem(PLABEL.key) || '[]'); if (Array.isArray(L)) for (const a of L) if (Array.isArray(a) && a.length === 5) { const k = JSON.stringify(a); if (!PLABEL.seen.has(k)) { PLABEL.seen.add(k); PLABEL.list.push(a); } } } catch (e) {}
  const base = pixText;
  pixText = (str, px, weight, shades, outline) => {
    const n = PIX.size, P = base(str, px, weight, shades, outline);
    if (PIX.size > n && !PLABEL.warming && window.GAME && GAME.menu && typeof str === 'string' && str.length < 48 && !/\d/.test(str) && Array.isArray(shades)) plabelNote([str, px, weight, shades.slice(0, 3), outline === undefined ? null : outline]);
    return P;
  };
}
function plabelNote(a) {
  const k = JSON.stringify(a);
  if (PLABEL.seen.has(k)) return;
  PLABEL.seen.add(k); PLABEL.list.push(a);
  while (PLABEL.list.length > PLABEL.max) PLABEL.seen.delete(JSON.stringify(PLABEL.list.shift()));
  PLABEL.dirty = true;
  if (!PLABEL.saveT) PLABEL.saveT = setTimeout(() => { PLABEL.saveT = 0; if (!PLABEL.dirty) return; PLABEL.dirty = false; try { localStorage.setItem(PLABEL.key, JSON.stringify(PLABEL.list)); } catch (e) {} }, 8000);
}
// (a few seconds after the start, once the title is up: one label per idle job)
setTimeout(() => {
  PLABEL.list.slice().forEach((a, i) => pwarmAdd('lbl:' + i + ':' + a[0], () => {
    PLABEL.warming = true;
    try { pixText(a[0], a[1], a[2], a[3], a[4]); } finally { PLABEL.warming = false; }
    return true;
  }, true));
}, 4000);

;
// ==== js/hudbake.js ====
'use strict';
// BAKED HUD PANELS (2026-11-27, improvement list B3). hudNine (ui.js) lays a 9-slice panel as nine drawImage calls; under a
// shadow (the spell-bar slots' drop shadow, hud.js skillSlot) every piece was blurred on its own, for 5+ slots every frame.
// Now each panel, with whatever shadow is set, is drawn once into a small canvas at the screen's real pixels, the same nine
// pieces in the same order at the same sub-pixel place (so it comes out pixel for pixel the same), and that copy is stamped
// after. It is baked again when its size, place, art or shadow changes (a slot being picked, the bar moving). Only the moving
// parts (cards, cooldowns, glows, text) are drawn fresh each frame, as before.
// Falls back to the old drawing when the panel is faded, blended, turned or scaled (a slot's pop), or the art isn't loaded.
// (This copies hudNine's 3x3 layout: if hudNine's cutting changes in ui.js, change hbDraw to match.)
const HBAKE = { map: new Map(), max: 80, made: 0, frame: -1, perFrame: 8 };
function hbDraw(g, im, x, y, w, h, k) {
  const C = 32, D = C * k, X = [x, x + D, x + w - D], Y = [y, y + D, y + h - D], W = [D, w - D * 2, D], H = [D, h - D * 2, D];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.drawImage(im, c * C, r * C, C, C, X[c], Y[r], W[c], H[r]);
}
{
  const base = hudNine;
  hudNine = (src, x, y, w, h, k, ...rest) => {
    const im = img(src); if (!im || !im.complete || !im.naturalWidth) return base(src, x, y, w, h, k, ...rest);
    if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none' || ctx.drawImage !== CanvasRenderingContext2D.prototype.drawImage) return base(src, x, y, w, h, k, ...rest);
    const t = ctx.getTransform(), S = t.a;
    // (NATIVE RESOLUTION, 2026-11-28: RES may be fractional, 2.575; a browser keeping the drawing scale in single precision
    // reads it back a hair off, so the scale is compared within 1e-5)
    if (t.b || t.c || S !== t.d || Math.abs(S - RES) > 1e-5 || !(w > 0 && h > 0)) return base(src, x, y, w, h, k, ...rest);
    const blur = ctx.shadowBlur || 0, ox = ctx.shadowOffsetX || 0, oy = ctx.shadowOffsetY || 0, col = ctx.shadowColor;
    const pad = Math.ceil(blur * 1.5 + Math.max(Math.abs(ox), Math.abs(oy))) + 2;
    const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
    const key = src + '|' + w + 'x' + h + '|' + k + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + blur + ',' + ox + ',' + oy + ',' + col;
    const M = HBAKE.map;
    let e = M.get(key);
    if (e) { M.delete(key); M.set(key, e); }
    else {
      const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
      if (HBAKE.frame !== fr) { HBAKE.frame = fr; HBAKE.made = 0; }
      if (HBAKE.made >= HBAKE.perFrame) return base(src, x, y, w, h, k, ...rest);
      HBAKE.made++;
      const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = ox; g.shadowOffsetY = oy;
      g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
      try { hbDraw(g, im, x, y, w, h, k); } catch (err) { return base(src, x, y, w, h, k, ...rest); }
      e = { c, pad }; M.set(key, e);
      while (M.size > HBAKE.max) M.delete(M.keys().next().value);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
    ctx.restore();
    return true;
  };
}
// B5 (2026-11-27): BAKED HUD BITS. The side pills, the hint keycaps, the Enter keycaps and the LAYER seal's gold and crystal made
// fresh gradients and filled 3-5 paths each, every frame. hbStamp bakes such a still part once into a small canvas at the
// screen's real pixels, with the same drawing at the same sub-pixel place (as hudNine above), and stamps that copy after.
// key: everything the part's look depends on (size, colour, state); the place on screen is added here (scale and the 1/64 px
// phase). draw(g) draws the part through g at its usual coordinates. Returns false (the caller draws it the old way) when the
// part is faded, blended, filtered, shadowed, turned or skewed, or this frame's baking budget is spent.
const HBK = { map: new Map(), max: 200, made: 0, frame: -1, perFrame: 12 };
function hbStamp(key, x, y, w, h, pad, draw) {
  if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none') return false;
  if (ctx.shadowBlur || ctx.shadowOffsetX || ctx.shadowOffsetY) return false;
  const t = ctx.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) return false;
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
  // (the line style left set by earlier drawing is part of the look: copied into the bake and the key)
  const dash = ctx.getLineDash(), ls = ctx.lineCap + ctx.lineJoin + ctx.miterLimit + (dash.length ? dash.join(',') + '@' + ctx.lineDashOffset : '');
  const k = key + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + pad + '|' + ls;
  const M = HBK.map;
  let e = M.get(k);
  if (e) { M.delete(k); M.set(k, e); }
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HBK.frame !== fr) { HBK.frame = fr; HBK.made = 0; }
    if (HBK.made >= HBK.perFrame) return false;
    HBK.made++;
    const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
    const g = c.getContext('2d');
    g.lineCap = ctx.lineCap; g.lineJoin = ctx.lineJoin; g.miterLimit = ctx.miterLimit; if (dash.length) { g.setLineDash(dash); g.lineDashOffset = ctx.lineDashOffset; }
    g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
    try { draw(g); } catch (err) { return false; }
    e = { c, pad }; M.set(k, e);
    while (M.size > HBK.max) M.delete(M.keys().next().value);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
  ctx.restore();
  return true;
}
// ---------------------------------------------------------------- HUD LAYER (2026-11-29, phone smoothness item 2)
// The HUD's still parts (the skill slots' frames under and over the card, the key gems, the side pills, the coin / gold / souls /
// hunger chips, the name plate, the HP and MP bars under and over their light sweep and their frames and numbers, the item
// belt's plate and sockets, the clock's frame and plaque) are kept as small pictures and stamped while nothing they show
// changes; the moving parts (light sweeps, pulses, cooldown sweeps, glows) and the scaled sprites (cards, icons) are drawn
// fresh each frame, in the same order. The inherited styles a part may use without setting them (smoothing, line width,
// ends, joins) are part of its key; the colours and fonts are always set by the drawings themselves.
// hlBake(slot, key, x, y, w, h, pad, draw): slot names one HUD part (one kept picture each, so memory stays small); key holds
// every value its look depends on. On a new key draw() runs once with ctx pointed at the slot's canvas (core.js ctx is a let
// for this), at the screen's real pixels and the same sub-pixel place, so it comes out as the live drawing. Then the copy is
// stamped. The drawing styles it leaves set (fill, stroke, line, font) are put on the screen's context after, as the live
// drawing would have left them. Returns false (the caller draws live, as before) when the part is faded, blended, filtered,
// shadowed or turned, while text or the card pictures are swapped for the moment (photo.js, touchwords.js, lvslot.js), when a
// picture it uses has not loaded yet (the copy is used once, not kept), or when this frame's baking budget is spent.
// The text size, language, font, resolution and screen size are part of every key (hlEnv). HUDL.on = false draws all live.
const HUDL = { on: true, slots: new Map(), made: 0, frame: -1, perFrame: 12, ids: new WeakMap(), nid: 0, txt: null, mp: null, n: { hit: 0, bake: 0, live: 0 }, inc: false, im0: null };
function hlId(o) {
  if (o == null) return '0';
  let v = HUDL.ids.get(o); if (!v) { v = ++HUDL.nid; HUDL.ids.set(o, v); }
  return v;
}
function hlEnv() {
  const S = typeof SET !== 'undefined' ? SET : null, I = typeof I18N !== 'undefined' ? I18N : null;
  return (RES + ',' + VW + 'x' + VH + ',' + cv.width + 'x' + cv.height + ',' + FONT + ',' + (S && S.textSize) + ',' + (S && S.bright) + ',' + (I && I.lang) + ',' + hlId(I && I.dict) + ',' + hlId(pixText) + ',' + hlId(shadeOf) + ',' + hlId(typeof tr === 'function' ? tr : null));
}
function hlImg(src) {
  const i = HUDL.im0(src);
  if (i && !(i.complete && i.naturalWidth)) HUDL.inc = true;
  return i;
}
const HL_ST = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'direction'];
function hlBake(slot, key, x, y, w, h, pad, draw) {
  const c0 = ctx, N = HUDL.n;
  if (!HUDL.on) { N.live++; return false; }
  // (text or the card pictures swapped for the moment: photo.js, touchwords.js, lvslot.js. A kept part that writes text or draws a
  // card is then drawn live; one that does neither is still stamped)
  const swT = !!HUDL.txt && text !== HUDL.txt, swM = !!HUDL.mp && monsterPreview !== HUDL.mp;
  // (HUDL.alphaOk: the caller fades the stamp itself, hud.js side pills; the copy is still made at full strength, on its own canvas)
  if ((c0.globalAlpha !== 1 && !HUDL.alphaOk) || c0.shadowBlur || c0.shadowOffsetX || c0.shadowOffsetY || c0.globalCompositeOperation !== 'source-over' || c0.filter !== 'none') { N.live++; return false; }
  const t = c0.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) { N.live++; return false; }
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy, P = Math.ceil(pad * S) + 1;
  // (the inherited styles a drawing may use without setting them: smoothing for its pictures, the line's width, ends and joins;
  // the colours and the font are always set by the drawings that use them)
  const k = key + '|' + hlEnv() + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + P + '|' + (c0.imageSmoothingEnabled ? c0.imageSmoothingQuality : 'off') + ',' + c0.lineWidth + c0.lineCap + c0.lineJoin + c0.miterLimit;
  let e = HUDL.slots.get(slot);
  if (e && ((swT && e.t) || (swM && e.m))) { N.live++; return false; }
  if (e && e.k === k) N.hit++;
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HUDL.frame !== fr) { HUDL.frame = fr; HUDL.made = 0; }
    if (HUDL.made >= HUDL.perFrame) { N.live++; return false; }
    HUDL.made++;
    if (!e) { e = { c: document.createElement('canvas'), k: null, P: 0, ch: null, dash: null }; HUDL.slots.set(slot, e); }
    const c = e.c, cw = Math.ceil(w * S + fx) + P * 2, chh = Math.ceil(h * S + fy) + P * 2;
    // (a new size sets the canvas afresh; the same size is cleared and its context put back to its first state)
    if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; g.clearRect(0, 0, cw, chh);
    // (the drawing starts from the styles the screen's context has now, as the live drawing would)
    const dash = c0.getLineDash();
    for (const s of HL_ST) g[s] = c0[s];
    g.setLineDash(dash);
    const st0 = HL_ST.map(s => g[s]);
    g.setTransform(S, 0, 0, S, P + fx - S * x, P + fy - S * y);
    e.k = null;
    let ok = false;
    g.save();
    try { ctx = g; } catch (err) { g.restore(); HUDL.on = false; N.live++; return false; }
    // (a part baked inside another one's bake: the picture check is already on, and what it finds counts for both)
    const nested = img === hlImg, inc0 = HUDL.inc; HUDL.inc = false; if (!nested) { HUDL.im0 = img; img = hlImg; }
    // (and whether it writes text or draws a card, noted while it draws)
    const t1 = text, m1 = monsterPreview; let usedT = false, usedM = false;
    text = function () { usedT = true; return t1.apply(this, arguments); };
    monsterPreview = function () { usedM = true; return m1.apply(this, arguments); };
    try { draw(); ok = true; } catch (err) { ok = false; }
    finally { ctx = c0; if (!nested) img = HUDL.im0; text = t1; monsterPreview = m1; }
    e.t = usedT; e.m = usedM;
    const inc = HUDL.inc; HUDL.inc = inc0 || inc;
    // (what the drawing left set, measured before the save above is undone: kept as the list of styles it changed, put on the
    // screen's context after every stamp. A drawing that left a transform, a fade or a shadow behind is drawn live instead:
    // the live one would have left it on the screen)
    const t2 = g.getTransform();
    if (ok && (t2.a !== S || t2.d !== S || t2.b || t2.c || Math.abs(t2.e - (P + fx - S * x)) > 1e-6 || Math.abs(t2.f - (P + fy - S * y)) > 1e-6 || g.globalAlpha !== 1 || g.globalCompositeOperation !== 'source-over' || g.filter !== 'none' || g.shadowBlur || g.shadowOffsetX || g.shadowOffsetY)) ok = false;
    if (ok) {
      const ch = []; HL_ST.forEach((s, i) => { const v = g[s]; if (v !== st0[i]) ch.push(s, v); });
      const d2 = g.getLineDash(); e.ch = ch; e.dash = d2.join(',') !== dash.join(',') ? d2 : null;
    }
    g.restore();
    if (!ok) { N.live++; return false; }
    // (a copy made with a picture still loading, or with text or a card drawn while swapped, is used this once and not kept)
    e.P = P; e.k = inc || (swT && usedT) || (swM && usedM) ? null : k; N.bake++;
  }
  // (one whole-pixel copy, 1:1: the transform is put back after, the rest of the context is untouched)
  // (LAG REPORT 5ZJ98E, 2026-12-04: the transform is put back from its six numbers; handing setTransform the DOMMatrix itself cost
  // ~3.5 us more each time, and the HUD stamps ~46 parts a frame)
  c0.setTransform(1, 0, 0, 1, 0, 0);
  c0.drawImage(e.c, ix - e.P, iy - e.P);
  c0.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
  const ch = e.ch; for (let i = 0; i < ch.length; i += 2) c0[ch[i]] = ch[i + 1];
  if (e.dash) c0.setLineDash(e.dash);
  return true;
}
// the text and the card pictures as they are at the start of the frame: a part drawn while they are swapped is drawn live
{
  const ds = drawScene;
  drawScene = (...a) => { HUDL.txt = text; HUDL.mp = monsterPreview; return ds(...a); };
}

;
// ==== js/invasion.js ====
'use strict';
// INVASIONS: THE PACT OF THE GODS (2026-12-01; the user studied Dark Souls / Elden Ring invasions with Claude, shaped the rules and
// said "BUILD IT"; study notes in INVASION_STUDY.md, mock-ups in tools/art/invasion/mockups).
//   THE PACT    every time you go into ADVENTURE (Lv 10 and up, with a game server), a dark page asks whether rival hunters
//               may cross into your world. I AGREE opens your world for that trip and agrees to all of it: no more questions.
//               NOT TONIGHT keeps the trip peaceful. Survive 100 invasions, or claim 100 victories as an invader, and the
//               Gods bless you (a MYTHIC title, a gold halo everyone online sees, +5% HP / MP / ATK / DEF, a blessed SSS+ card).
//   INVADE      a hub tile. The game server picks a random open world near your level (their level from yours x 0.9 to
//               yours x 1.1 + 20) and the page crosses into it (online co-op's join, marked as an invader).
//   ARRIVAL     a red rune circle opens in the sky one area away from the host and the invader floats down its beam, lands
//               in a rune circle on the ground and the hunt is on. Each of you is a red mark on the other's radar, and an
//               arrow at the screen's edge points the way with the distance.
//   THE FIGHT   the whole map is the battlefield (towns too). Monsters ignore the invader (they are on the invader's side:
//               team 1) and keep fighting the host. Nobody dies: at 1 HP you are beaten (the duel rule, combat.js). The host
//               cannot run: travel points, teleporters, doors and the hub are sealed while a rival hunts them. Quitting is
//               losing. After 5 minutes whoever dealt more damage wins (a tie goes to the host).
//   REWARDS     given, never taken: the winner gets gold (40 + level x 6), 15 ranked points and an invasion seal; the loser
//               keeps everything. A host who just fought rests 3 minutes before the next invader can come.
// How: the host's pact opens an online co-op room (net.js) and marks it open on the server (tools/serve.py /net/invopen).
// An invader joins it like a co-op friend, flagged by the join; the host's game makes them an invader (team 1, a red marker,
// never pulled along: net.js netGuestInputs) and runs the fight as a special duel (game.net.duel with inv: true), so the
// snapshot carries it to the invader's screen. The rest of the duel code is untouched.
const INV = { minLv: 10, time: 300000, cool: 180000, fall: 2600, fallZ: 100, goal: 100, rp: 15, gold: lv => 40 + lv * 6, end: 6500, minGap: 520, col: '#ff4a3a', dark: '#5a0c14' };
const invPr = pr => pr.pact || (pr.pact = { survived: 0, wins: 0, fights: 0, seals: 0 });
// (2026-12-07) who you are to the server's line and to CROSS BACK: a seeker id for this page, a crossing id kept in the save
const INV_SID = 's' + Math.random().toString(36).slice(2, 12);
function invCid(pr) { const P = invPr(pr); if (!P.cid) P.cid = 'c' + Math.random().toString(36).slice(2, 14); return P.cid; }
const invServer = () => !window.ZCH_STATIC || (typeof srvBase === 'function' && !!srvBase());
// the hunt on now: an online invader's (game.net.duel) or a Fallen Champion's (game.invChamp, no network needed)
const invLive = game => { if (!game) return null; const D = game.net && game.net.duel; if (D && D.inv) return D; const C = game.invChamp; return C && C.inv ? C : null; };
// FALLEN CHAMPIONS (2026-12-02, the user: "The God of War is sending Fallin Champions"): while your pact is open, out in the
// wilds (not a town), not resting, the game rolls once a minute (1 in 6, never in the first 2 minutes of the pact). A computer
// hero built like you (your level +-2, your cards' rank, your league's arena skill) drops from the sky circle and hunts you under
// the same rules. Smaller pay than a real player; it counts toward the 100 survived. Works offline too (no game server).
INV.champ = { roll: 60000, chance: 1 / 6, grace: 120000, gold: lv => 20 + lv * 3, rp: 5, near: 110, far: 1400, lost: 20000, stuck: 1600, sharper: 0.4 };
// (sharper: a champion fights 0.4 better than an arena rival of your league; at the Rookie league's 0.6 it barely struck back)
// (2026-12-02, BUILD IT: powMin / powMax, how far its strength follows your build's power; hpMin, no champion while you are
// under 60% HP; bossGap, none with a boss or Guardian this near; omen, the 5 s warning before it falls)
Object.assign(INV.champ, { powMin: 0.7, powMax: 1.35, hpMin: 0.6, bossGap: 600, miniGap: 220, omen: 5000 });
// (2026-12-04, the user: "offline invaders are weak ... they should scale with the players stats". Its HP and attack only
// followed the square root of your power against its own, 1.16x at most, and nothing else of yours. Now it MIRRORS your hero as
// it stands, gear, titles and blessings included: mirror is how much of each of your stats it takes; skillMin, the least
// fighting sense it has, whatever your league; gentle, how much softer it is after two champions in a row beat you.)
Object.assign(INV.champ, { mirror: { hp: 1.05, atk: 1, def: 1, crit: 1, spd: 1, mp: 1, spellAmp: 1, cdr: 1 }, skillMin: 1.2, gentle: 0.9 });
// (grace, 2026-12-03: how long a silent player is waited for before the hunt counts them as gone; quiet: after this long
// without the host's world, the invader's screen says it is reconnecting)
INV.grace = 15000; INV.quiet = 3000;
const INV_CHAMP_FIRST = ['Aldric', 'Garrow', 'Kaedra', 'Sevrin', 'Morwen', 'Talos', 'Ysolde', 'Brannoch', 'Veyla', 'Corvin', 'Ilsabet', 'Dagran', 'Ruthe', 'Osric', 'Maelis', 'Thorne'];
const INV_CHAMP_EPI = ['the Oathless', 'the Unburied', 'Ashborn', 'Coldmarch', 'of the Last Siege', 'the Hollow Crown', 'Emberfall', 'the Ninefold', 'the Broken Banner', 'Gravewalker', 'the Red Vow', 'of the Ashen Field'];
// THE GOD OF WAR speaks: a short strip above the hunt timer (5 s), a different line for a champion and for a living player
const INV_GOD = {
  champ: '"Rise, fallen one. Bring me this hunter\'s strength."',
  player: '"A living hunter walks into your world. Show me who is worthy."',
  champLost: '"Enough. Return to the dust, champion."',
  champWon: '"You fell. Rest, hunter. I will send another."',
  playerLost: '"You held your ground. I am watching you."',
  playerWon: '"The living took this one. Rise, and be ready."',
};
// the Fallen Champion's look (the user picked A, "Ember"): the hero sprite burnt to embers, a thin red rim (one drop-shadow only:
// the frames go through drawFiltered's cache, see Umbra's lag fix in shadowself.js)
const INV_CHAMP_FILTER = 'sepia(1) hue-rotate(-38deg) saturate(3.2) brightness(0.85) contrast(1.2) drop-shadow(0 0 2px #ff2a1a)';
// how blessed a hero is: 1 for one hundred (survived or won), 2 for both
const invBlessed = pr => { const P = pr && pr.pact; return P ? (P.survived >= INV.goal ? 1 : 0) + (P.wins >= INV.goal ? 1 : 0) : 0; };
const BY4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---------------------------------------------------------------- the server side of the pact (host)
// not open to a new invader: mid-hunt, resting after one, or indoors (an invader can only land out in the world)
const invBusy = game => { const w = game.world, I = game.inv; return !!invLive(game) || (I && performance.now() < I.coolUntil) || game.scene !== 'world' || !w || !w.overworld || !!w.interior; };
function invAnnounce(game) {
  const N = game.net, I = game.inv; if (!N || N.role !== 'host' || !I) return;
  const busy = invBusy(game);
  I.sentBusy = busy; I.sentAt = performance.now();
  netApi('invopen?room=' + N.room, { lv: game.profile.lv || 1, name: netName(game.profile), seed: WORLD_SEED, busy, cid: invCid(game.profile) }).catch(() => {});
}
// (quiet: the saved choice put back at the start of an ADVENTURE, with no sound or toast)
function invOpen(game, quiet) {
  const pr = game.profile; game.inv = { open: true, mine: false, coolUntil: 0, done: new Set() };
  const sealed = () => { invAnnounce(game); if (quiet) return; invSound('seal'); game.toast('The pact is sealed. Rival hunters may cross into your world', INV.col); };
  // (no game server: only the God of War's Fallen Champions can come, 2026-12-02)
  const alone = msg => { game.inv.offline = true; if (quiet) return; invSound('seal'); game.toast(msg, INV.col); };
  if (game.net && game.net.role === 'host') { sealed(); return; }
  if (game.net) { game.inv = null; return; }
  if (!invServer()) { alone("The pact is sealed. Offline, only the God of War's Fallen Champions can come"); return; }
  netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    if (!game.inv) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false };
    game.inv.mine = true;
    addEventListener('pagehide', () => { if (game.net && game.net.room === r.room) navigator.sendBeacon(srvUrl('net/leave?room=' + r.room)); });
    sealed();
  }).catch(() => { if (game.inv) alone("The game server did not answer: only the God of War's Fallen Champions can come"); });
}
// the trip is over (the hub, the title): the world is closed to invaders, and the room too if the pact opened it and no friend is in
function invShut(game) {
  const I = game.inv, N = game.net; if (!I) return; game.inv = null;
  if (!N || N.role !== 'host') return;
  netApi('invclose?room=' + N.room, {}).catch(() => {});
  if (I.mine && !netGuestList(game).some(G => !G.inv)) {
    netApi('leave?room=' + N.room, {}).catch(() => {});
    for (const W of [game.world, game.outside]) if (W && W.actors) W.actors = W.actors.filter(a => !a.netGid);
    game.net = null;
  }
}

// ---------------------------------------------------------------- the invader arrives (host)
// one area away: the next wild area along the road (not a town), at its entry point, never closer than INV.minGap
function invLanding(w, p) {
  const far = q => Math.hypot(q.x - p.x, q.y - p.y) >= INV.minGap;
  try {
    const i = regionIndexAt(p.x), ok = R => R && R.zone >= 0 && !R.town && R.spawn;
    for (const k of [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3]) { const R = REGIONS[k]; if (!ok(R)) continue; const q = findOpen(w, R.spawn[0], R.spawn[1]); if (q && far(q)) return q; }
  } catch (e) {}
  for (const dx of [-760, 760, -1100, 1100]) { const q = findOpen(w, p.x + dx, p.y); if (q && far(q)) return q; }
  return findOpen(w, p.x - 700, p.y);
}
function invFlags(a, D) {
  Object.assign(a, { invader: true, team: 1, coop2: true, pvp: 1, marker: INV.col, label: D && D.champ ? D.name : 'Invader', driving: null });
  if (D) { a.duelId = D.id; a.duelLive = D.phase === 'fight'; }
}
function invStart(game, G) {
  const N = game.net, w = game.world, p = w && w.player; if (!p || !w.overworld || w.interior) return false;
  const at = invLanding(w, p), a = makePlayerActor(G.prof, 1, at.x, at.y); a.layerM = G.prof.layerM || {};
  const id = (N.duelSeq = (N.duelSeq || 0) + 1);
  N.duelAsk = null;
  N.duel = { id, inv: true, a: 'h', b: G.gid, phase: 'fall', t: INV.time, fallT: 0, land: { x: Math.round(at.x), y: Math.round(at.y) }, dmg: { h: 0, i: 0 }, hp: {}, name: netName(G.prof), host: netName(game.profile), ilv: G.prof.lv || 1, hlv: game.profile.lv || 1 };
  invFlags(a, N.duel); Object.assign(a, { netGid: G.gid, z: INV.fallZ, vz: 0, invArrive: INV.fall, invuln: INV.fall + 1500, dir: 2 });
  w.actors.push(a);
  N.duel.world = w; N.duel.pos = { x: p.x, y: p.y };
  Object.defineProperty(N.duel, 'world', { enumerable: false });
  Object.defineProperty(N.duel, 'pos', { enumerable: false });
  Object.defineProperty(N.duel, 'hp', { enumerable: false });
  p.duelId = id; p.duelLive = false;
  invAnnounce(game);
  invSound('arrive');
  netDuelNews(game, `A rival has crossed into your world: ${N.duel.name} (Lv ${N.duel.ilv})`);
  invGod(game, 'player');
  return true;
}
// news of the hunt: shared with online friends when there are any, else a toast
function invNews(game, s) { if (game.net && typeof netDuelNews === 'function') netDuelNews(game, s); else game.toast(s, '#ffd27a'); }
// the opponent's body in the host's world: the champion, or the invader's actor
function invFoeActor(game, D) {
  const W = D.world || game.world; if (!W || !W.actors) return null;
  return D.champ ? W.actors.find(a => a.invChampId === D.id && !a.remove) || null : netGuestActor(W, D.b);
}

// ---------------------------------------------------------------- FALLEN CHAMPIONS (host, online or not)
let INV_CHAMP_SEQ = 0;
// a champion built like you: your level, your deck's best card rank, every stat point spent evenly (its stats then mirror yours)
function invChampProfile(pr) {
  const cls = pick(CLASS_PICKS()), deck = new Set(pr.deck || []), tiers = (pr.cards || []).filter(c => deck.has(c.uid)).map(c => c.tier || 0);
  const tier = clamp(tiers.length ? Math.max(...tiers) : Math.floor((pr.lv || 1) / 10), 0, 9);
  const P = randomProfile(cls, tier); P.lv = clamp(pr.lv || 1, 1, MAX_LV);
  const total = (P.lv - 1) * POINTS_PER_LV; P.attr = {}; let left = total;
  ATTRS.forEach((A, i) => { const n = i === ATTRS.length - 1 ? left : Math.floor(total / ATTRS.length); P.attr[A.id] = n; left -= n; });
  const first = pick(INV_CHAMP_FIRST);
  P.look = Object.assign({}, P.look, { name: first });
  return { P, name: `${first} ${pick(INV_CHAMP_EPI)}` };
}
function invChampStart(game) {
  const w = game.world, p = w && w.player;
  if (!p || p.dead || !w.overworld || w.interior || w.cave || w.rift || invLive(game) || (game.net && game.net.duel)) return false;
  const pr = game.profile, PP = invPr(pr), C = invChampProfile(pr), at = invLanding(w, p), a = makePlayerActor(C.P, 1, at.x, at.y);
  const id = 1e6 + (++INV_CHAMP_SEQ), L = typeof leagueOf === 'function' && typeof pvpOf === 'function' ? leagueOf(pvpOf(pr).rp || 0) : 0;
  // (after two champions in a row beat you, the next is a little gentler: a hidden count, never shown)
  const gentle = (PP.champLoss || 0) >= 2;
  const D = { id, inv: true, champ: true, a: 'h', b: 'champ', phase: 'fall', t: INV.time, fallT: 0, land: { x: Math.round(at.x), y: Math.round(at.y) }, dmg: { h: 0, i: 0 }, name: C.name, host: netName(pr), ilv: C.P.lv, hlv: pr.lv || 1, skill: Math.max(INV.champ.skillMin - (gentle ? 0.2 : 0), Math.min(2, (typeof cpuSkillFor === 'function' ? cpuSkillFor(L) : 0.6) + INV.champ.sharper - (gentle ? 0.2 : 0))) };
  for (const [k, v] of [['world', w], ['pos', { x: p.x, y: p.y }], ['hp', {}]]) Object.defineProperty(D, k, { value: v, writable: true, enumerable: false });
  game.invChamp = D;
  invFlags(a, D); Object.assign(a, { invChampId: id, invCpu: true, z: INV.fallZ, vz: 0, invArrive: INV.fall, invuln: INV.fall + 1500, dir: 2 });
  // (as strong as you: every stat mirrors your hero's own, as it stands now; a little softer after two losses in a row)
  try { invChampMirror(a, p, gentle ? INV.champ.gentle : 1); D.pow = Math.round(a.maxHp / Math.max(1, p.maxHp) * 100) / 100; } catch (e) { console.warn('champion mirror', e); }
  w.actors.push(a);
  p.duelId = id; p.duelLive = false;
  if (game.inv) invAnnounce(game);
  invSound('arrive');
  invNews(game, `The God of War sends a Fallen Champion: ${D.name} (Lv ${D.ilv})`);
  invGod(game, 'champ');
  return true;
}
// the champion takes your hero's stats (INV.champ.mirror of each), times k
function invChampMirror(a, p, k) {
  const M = INV.champ.mirror, num = v => typeof v === 'number' && isFinite(v);
  if (num(p.maxHp)) a.maxHp = a.hp = Math.max(1, Math.round(p.maxHp * M.hp * k));
  if (num(p.maxMp)) a.maxMp = a.mp = Math.max(1, Math.round(p.maxMp * M.mp));
  for (const s of ['atk', 'def']) if (num(p[s])) a[s] = Math.max(1, Math.round(p[s] * M[s] * k));
  for (const s of ['crit', 'spd', 'spellAmp', 'cdr']) if (num(p[s])) a[s] = p[s] * M[s];
}
// a quiet moment only: no zone event on, no boss or Guardian near, and the hero not hurt
function invChampCalm(game) {
  const w = game.world, p = w && w.player; if (!p) return false;
  if (w.event || p.hp < p.maxHp * INV.champ.hpMin) return false;
  // (a wandering mini boss is in most areas: it only counts when close enough to be a fight)
  return !w.actors.some(a => {
    if (a === p || a.dead) return false;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (a.miniBoss && !a.guardian && !a.lord) return d < INV.champ.miniGap;
    return (a.boss || a.guardian || a.lord || a.storyFinal || a.shadowSelf) && d < INV.champ.bossGap;
  });
}
// once a minute, out in the wilds with the pact open and nothing else going on: 1 in 6. Then 5 s of warning (the omen) first.
// (the practice hunt, FACE A CHAMPION on the INVADE screen, was removed 2026-12-04 at the user's word)
function invChampFrame(game, dt) {
  if (!game || game.scene !== 'world') return;
  const D = game.invChamp;
  if (D) { if (!(game.net && game.net.duel && game.net.duel.inv)) invTick(game, game.world, dt, D); return; }
  const I = game.inv, w = game.world, p = w && w.player, now = performance.now();
  if (game.invOmen) { invOmenTick(game, dt); return; }
  if (!(I && I.open) || !p || game.menu || (game.net && (game.net.role === 'guest' || game.net.duel))) return;
  if (I.champAt == null) I.champAt = now + INV.champ.grace;
  if (now < I.champAt || now < (I.coolUntil || 0)) return;
  if (p.dead || !w.overworld || w.interior || w.cave || w.rift || inTown(p.x) || !invChampCalm(game)) return;
  if ((I.rollT = (I.rollT || 0) + dt) < INV.champ.roll) return;
  I.rollT = 0;
  if (Math.random() < INV.champ.chance) invOmenStart(game);
}
// THE OMEN (2026-12-02, the user said BUILD IT to "a warning before a champion drops in"): for 5 s the world darkens a little
// and a heartbeat sounds ("The sky darkens... something is coming"). If the moment stops being quiet (a town, an event, a boss
// near, the hero hurt) it lifts and the champion waits for another roll.
function invOmenStart(game) {
  game.invOmen = { t: 0 };
  invSound('drone');
  game.toast('The sky darkens... something is coming', '#ff8a7a');
}
function invOmenTick(game, dt) {
  const O = game.invOmen, w = game.world, p = w && w.player;
  if (!p || p.dead || !w.overworld || w.interior || w.cave || w.rift || inTown(p.x) || !invChampCalm(game)) { game.invOmen = null; return; }
  O.t += dt;
  if (O.t >= INV.champ.omen) { game.invOmen = null; invChampStart(game); }
}
// the champion's moves: the arena's computer player up close (your league's skill), a path round trees and cliffs from afar
function invCpuInput(w, a, dt) {
  const game = window.GAME, D = game && game.invChamp, p = w.player;
  if (!D || D.id !== a.invChampId || D.phase !== 'fight' || a.invDone || !p || p.dead) return NO_INPUT;
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  // (lost or stuck: the champion steps through the shadows to somewhere near you, never on top of you)
  const moved = Math.hypot(a.x - (a.invLastX ?? a.x), a.y - (a.invLastY ?? a.y)); a.invLastX = a.x; a.invLastY = a.y;
  const still = moved < 0.05 * dt / 16 && a.state === 'free';
  a.invStuckT = d > INV.champ.near && still ? (a.invStuckT || 0) + dt : 0;
  a.invFarT = d > INV.champ.far ? (a.invFarT || 0) + dt : 0;
  if (a.invStuckT > INV.champ.stuck || a.invFarT > INV.champ.lost) { invChampStep(w, a, p); return NO_INPUT; }
  // (close by but held up by a tree or a rock: it walks the path round for a moment)
  a.invNearStuck = d > 40 && d <= INV.champ.near && still ? (a.invNearStuck || 0) + dt : 0;
  if (a.invNearStuck > 600) a.invRoundT = 900;
  if (a.invRoundT > 0) { a.invRoundT -= dt; const s = invPathDir(w, a, p, D); return { mx: s.x, my: s.y, atk: false, spell: [false, false, false], fusion: false }; }
  if (d <= INV.champ.near) {
    const keep = game.arena; game.arena = { cpuSkill: D.skill || 1 };
    try { return cpuInput(w, a, p, dt); } finally { game.arena = keep; }
  }
  const s = invPathDir(w, a, p, D);
  return { mx: s.x, my: s.y, atk: false, spell: [false, false, false], fusion: false, dash: d > 220 && Math.random() < 0.004 };
}
function invChampStep(w, a, p) {
  w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: INV.col });
  let q = null;
  for (let i = 0; i < 8 && !q; i++) { const ang = Math.random() * Math.PI * 2, c = findOpen(w, p.x + Math.cos(ang) * 150, p.y + Math.sin(ang) * 90); if (Math.hypot(c.x - p.x, c.y - p.y) >= 100 && !w.blocked(c.x, c.y)) q = c; }
  q = q || findOpen(w, p.x + 140, p.y);
  a.x = q.x; a.y = q.y; a.vx = a.vy = 0; a.invStuckT = a.invFarT = 0; a.invLastX = a.x; a.invLastY = a.y;
  w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: INV.col });
}
// a walking map toward the host (tiles, breadth first, redrawn every 0.7 s), kept small: the box round you both, 24 tiles spare
function invPathDir(w, a, p, D) {
  const now = performance.now(), ptx = Math.floor(p.x / T), pty = Math.floor(p.y / T);
  let F = D.flow;
  if (!F || now - F.at > 700 || Math.abs(F.tx - ptx) + Math.abs(F.ty - pty) > 2 || a.x < F.x0 * T || a.x >= (F.x0 + F.W) * T || a.y < F.y0 * T || a.y >= (F.y0 + F.H) * T) {
    F = null;
    const B = w.bounds || { x0: 0, y0: 0, x1: 1e9, y1: 1e9 };
    const x0 = Math.max(Math.floor(B.x0 / T), Math.floor(Math.min(a.x, p.x) / T) - 24), x1 = Math.min(Math.ceil(B.x1 / T), Math.ceil(Math.max(a.x, p.x) / T) + 24);
    const y0 = Math.max(Math.floor(B.y0 / T), Math.floor(Math.min(a.y, p.y) / T) - 24), y1 = Math.min(Math.ceil(B.y1 / T), Math.ceil(Math.max(a.y, p.y) / T) + 24);
    const W = x1 - x0, H = y1 - y0;
    if (W > 0 && H > 0 && W * H <= 36000) {
      const pass = new Uint8Array(W * H), dist = new Int16Array(W * H).fill(-1), q = new Int32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pass[y * W + x] = w.blocked((x0 + x) * T + T / 2, (y0 + y) * T + T / 2) ? 0 : 1;
      const sx = ptx - x0, sy = pty - y0;
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) {
        let h = 0, t = 0; dist[sy * W + sx] = 0; q[t++] = sy * W + sx;
        while (h < t) {
          const i = q[h++], x = i % W, y = (i - x) / W, nd = dist[i] + 1;
          if (x > 0 && pass[i - 1] && dist[i - 1] < 0) { dist[i - 1] = nd; q[t++] = i - 1; }
          if (x < W - 1 && pass[i + 1] && dist[i + 1] < 0) { dist[i + 1] = nd; q[t++] = i + 1; }
          if (y > 0 && pass[i - W] && dist[i - W] < 0) { dist[i - W] = nd; q[t++] = i - W; }
          if (y < H - 1 && pass[i + W] && dist[i + W] < 0) { dist[i + W] = nd; q[t++] = i + W; }
        }
      }
      F = { at: now, tx: ptx, ty: pty, x0, y0, W, H, pass, dist };
    }
    D.flow = F || { at: now, tx: ptx, ty: pty, x0: 0, y0: 0, W: 0, H: 0, none: true };
  }
  const straight = () => ({ x: Math.abs(p.x - a.x) > 3 ? Math.sign(p.x - a.x) : 0, y: Math.abs(p.y - a.y) > 3 ? Math.sign(p.y - a.y) : 0 });
  if (!F || F.none) return straight();
  const cx = Math.floor(a.x / T) - F.x0, cy = Math.floor(a.y / T) - F.y0, W = F.W, H = F.H, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? F.dist[y * W + x] : -1;
  const here = at(cx, cy); if (here < 0) return straight();
  let best = null, bd = here;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    // (a corner is cut only when both sides of it are open)
    if (dx && dy && (at(cx + dx, cy) < 0 || at(cx, cy + dy) < 0)) continue;
    const v = at(cx + dx, cy + dy); if (v >= 0 && v < bd) { bd = v; best = [dx, dy]; }
  }
  if (!best) return straight();
  const gx = (F.x0 + cx + best[0]) * T + T / 2, gy = (F.y0 + cy + best[1]) * T + T / 2;
  return { x: Math.abs(gx - a.x) > 2 ? Math.sign(gx - a.x) : 0, y: Math.abs(gy - a.y) > 2 ? Math.sign(gy - a.y) : 0 };
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => base(w, dt, a => a && a.invCpu ? invCpuInput(w, a, dt) : inputFor(a));
}
// the champion looks burnt to embers, with a thin red rim
{
  const af = actorFilter;
  actorFilter = a => a && a.invChampId ? INV_CHAMP_FILTER : af(a);
}
// the God of War's line: what it says, shown for 5 s
function invGod(game, key) { if (INV_GOD[key]) game.invGodLine = { s: INV_GOD[key], at: performance.now() }; }
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    if (!prof || !prof.invasion) return base(game, gid, prof);
    delete prof.invasion;
    const N = game.net, I = game.inv;
    if (!I || (I.done && I.done.has(gid))) return;
    if (invLive(game) || !game.world || !game.world.overworld || game.world.interior) return;
    N.guests[gid] = { gid, prof, slot: 5, inv: true, inp: { mx: 0, my: 0 }, edges: {}, rw: [], rwSeq: 0, lastIn: performance.now() };
    N.guests[gid].inp0 = N.guests[gid].inp;
    N.hostT = 0;
    if (!invStart(game, N.guests[gid])) delete N.guests[gid];
  };
}
NET_SLOT_COL[5] = INV.col;
// a rebuilt hero (they levelled up or changed gear) stays an invader; one that went missing comes back where they were
{
  const base = netGuestProfile;
  netGuestProfile = (game, gid, prof) => { const r = base(game, gid, prof), G = game.net && game.net.guests[gid]; if (G && G.inv) { const a = netGuestActor(game.world, gid); if (a) invFlags(a, invLive(game)); } return r; };
}
{
  const base = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    if (!G || !G.inv) return base(game, w, G);
    const D = invLive(game); if (!D || !w || w !== D.world || netGuestActor(w, G.gid)) return null;
    const q = findOpen(w, D.land.x, D.land.y), a = makePlayerActor(G.prof, 1, q.x, q.y); a.layerM = G.prof.layerM || {};
    a.netGid = G.gid; invFlags(a, D); if (D.phase === 'over') a.invDone = true; w.actors.push(a); return a;
  };
}

// ---------------------------------------------------------------- the fight (host): the fall, the hunt, the end
{
  const base = netDuelTick;
  // (a champion's hunt is ticked by invChampFrame, so an online friend's duel code never sees it)
  netDuelTick = (game, w, dt) => { const D = invLive(game); if (D && !D.champ) return invTick(game, w, dt, D); return base(game, w, dt); };
}
function invTick(game, w, dt, D) {
  const N = game.net, p = (D.world || w).player, a = invFoeActor(game, D);
  if (D.phase === 'over') {
    D.overT = (D.overT || 0) + dt;
    // (a beaten or victorious champion goes back to the dust: it fades out)
    if (D.champ && a) a.alpha = Math.max(0, 1 - D.overT / (INV.end - 800));
    if (D.overT > INV.end) invClear(game);
    return;
  }
  // (the champion's body went missing: the hunt is called off, nothing won or lost)
  if (D.champ && !a) { invClear(game); return; }
  if (!a || !p) return;
  invFlags(a, D);
  if (D.phase === 'fall') {
    invSeal(game, D);
    // (the fall waits for the invader's game to be in the world, sending keys, so they see their own arrival; 12 s at most)
    const G = !D.champ && N && N.guests[D.b];
    if (G && G.inp === G.inp0 && (D.waitT = (D.waitT || 0) + dt) < 12000) { a.z = INV.fallZ; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = INV.fall; return; }
    D.fallT += dt; const k = Math.min(1, D.fallT / INV.fall), e = 1 - Math.pow(1 - k, 2);
    a.z = Math.round(INV.fallZ * (1 - e)); a.vz = 0; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = Math.max(1, INV.fall - D.fallT);
    if (k >= 1) {
      D.phase = 'fight'; a.z = 0; a.invArrive = 0; a.invuln = 600;
      p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true; D.hp = { h: p.hp, i: a.hp };
      w.shake = Math.max(w.shake || 0, 2);
      invSound('land');
      invNews(game, `${D.name} has come through the gate. The hunt is on!`);
    }
    return;
  }
  // (the invader went silent: the hunt holds still, the timer stopped and nobody hurt, until they are back or INV.grace runs
  // out; D.pause, the seconds left, rides in the snapshot so both screens can say so)
  const G = !D.champ && N && N.guests[D.b], silent = G ? performance.now() - (G.lastIn || 0) : 0;
  D.pause = G && silent >= NET.gone ? Math.max(1, Math.ceil((INV.grace - silent) / 1000)) : 0;
  if (D.pause) {
    p.invuln = Math.max(p.invuln || 0, 400); a.invuln = Math.max(a.invuln || 0, 400); a.vx = a.vy = 0;
    p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true;
    invTally(D, p, a); invSeal(game, D);
    return;
  }
  D.t -= dt;
  p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true;
  invTally(D, p, a);
  invSeal(game, D);
  if (D.t <= 0) invEnd(game, D.dmg.h >= D.dmg.i ? 'h' : D.b, 'time ran out');
}
// the damage each side has dealt, from how far each one's HP fell since the last look
function invTally(D, p, a) {
  if (!p || !a) return;
  if (D.hp.h == null) D.hp = { h: p.hp, i: a.hp };
  if (p.hp < D.hp.h) D.dmg.i += D.hp.h - p.hp;
  if (a.hp < D.hp.i) D.dmg.h += D.hp.i - a.hp;
  D.hp.h = p.hp; D.hp.i = a.hp;
  D.dmg.h = Math.round(D.dmg.h); D.dmg.i = Math.round(D.dmg.i);
}
// no running: the host stays in the world the hunt began in, and can't jump across it (travel points, teleporters)
function invSeal(game, D) {
  const W = D.world, p = W && W.player; if (!W || !p) return;
  if (game.world !== W || game.scene !== 'world') {
    // (the door or teleporter moved the hero and their pets and partner into the new place: all of them come back out)
    const X = game.world, party = X && X !== W && X.actors ? X.actors.filter(a => a === p || (a.ally && a.owner === p) || a.heroPartner) : [];
    if (X && X !== W && X.actors) X.actors = X.actors.filter(a => !party.includes(a));
    for (const a of party) if (!W.actors.includes(a)) { W.actors.push(a); if (a !== p) { a.x = D.pos.x + rand(-18, 18); a.y = D.pos.y + rand(6, 14); a.vx = a.vy = 0; } }
    if (!W.actors.includes(p)) W.actors.push(p);
    if (game.scene === 'world' || game.scene === 'hub') { game.world = W; game.outside = null; game.scene = 'world'; game.menu = null; }
    p.x = D.pos.x; p.y = D.pos.y; p.vx = p.vy = 0;
    invSealToast(game);
    return;
  }
  if (Math.hypot(p.x - D.pos.x, p.y - D.pos.y) > 260) { p.x = D.pos.x; p.y = D.pos.y; p.vx = p.vy = 0; invSealToast(game); return; }
  D.pos.x = p.x; D.pos.y = p.y;
}
function invSealToast(game) { const t = performance.now(); if (t - (game.invSealT || 0) < 2500) return; game.invSealT = t; game.toast('A rival is hunting you. The way is sealed: stand and fight', INV.col); }
// someone fell (combat.js holds a duelist at 1 HP and calls netDuelDown)
{
  const base = netDuelDown;
  netDuelDown = def => {
    const game = window.GAME, D = invLive(game);
    if (!D) return base(def);
    if (D.phase !== 'fight' || (!D.champ && game.net.role !== 'host')) return;
    const W = D.world || game.world, a = invFoeActor(game, D);
    // (the blow that ends it counts too: it lands before the next tally)
    invTally(D, W.player, a);
    if (def === W.player) invEnd(game, D.b, `${D.host} fell`);
    else if (def === a) invEnd(game, 'h', `${D.name} fell`);
  };
}
// the invader left (Esc, closed the game, lost the network): they fled, the host survived
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const D = invLive(game), G0 = game.net && game.net.guests[gid];
    // RECONNECT GRACE (2026-12-03): an invader who went silent (a phone losing signal) is waited for INV.grace (15 s) before it
    // counts as fleeing; meanwhile invTick holds the hunt still. One who said goodbye (Esc, closed the game) while still sending
    // keys is gone at once, as before.
    if (D && !D.champ && D.b === gid && D.phase !== 'over' && G0 && G0.inv) {
      const silent = performance.now() - (G0.lastIn || 0);
      if (silent >= NET.gone && silent < INV.grace) return;
      // (past the grace: if it was the host's own connection that failed, the invader has it)
      if (silent >= INV.grace && !invNetFine()) { invEnd(game, D.b, `${D.host} lost the connection`); return; }
    }
    if (D && D.b === gid && D.phase !== 'over') invEnd(game, 'h', `${D.name} fled`);
    if (game.inv && game.net && game.net.guests[gid] && game.net.guests[gid].inv) {
      game.inv.done.add(gid);
      const N = game.net; for (const W of [game.world, game.outside, D && D.world]) if (W && W.actors) W.actors = W.actors.filter(a => a.netGid !== gid);
      delete N.guests[gid];
      return;
    }
    return base(game, gid);
  };
}
function invEnd(game, winner, why) {
  const N = game.net, D = invLive(game); if (!D || D.phase === 'over') return;
  const W = D.world || game.world, p = W.player, a = invFoeActor(game, D), hostWon = winner === 'h';
  D.phase = 'over'; D.winner = hostWon ? 'h' : 'i'; D.why = why; D.overT = 0;
  for (const x of [p, a]) if (x) Object.assign(x, { duelLive: false, duelId: null, hp: x.maxHp, mp: x.maxMp, dead: false, dying: false, state: 'free' });
  // (no poison or burn ticking on after the hunt, and a moment's grace from a blow already on its way)
  for (const x of [p, a]) if (x && x.status) { delete x.status.poison; delete x.status.burn; }
  if (p) p.invuln = Math.max(p.invuln || 0, 2500);
  if (a) { a.invDone = true; a.invuln = 1e9; }
  const pr = game.profile, P = invPr(pr); P.fights++;
  // (defLive: living invaders only, for the DEFENDERS board; the user, 2026-12-07: "only live")
  if (hostWon && !D.champ) P.defLive = (P.defLive || 0) + 1;
  if (hostWon) { P.survived++; invLog(pr, { k: 's', who: D.name, lv: D.ilv, champ: !!D.champ, dmg: D.dmg.h }); invPay(game, pr, true, !!D.champ); } else invLoserSeal(game, pr);
  // (two champions in a row beating you make the next one gentler: invChampStart)
  if (D.champ) P.champLoss = hostWon ? 0 : (P.champLoss || 0) + 1;
  invTune(game, { side: 'h', champ: !!D.champ, won: hostWon, why, dur: INV.time - D.t, dealt: D.dmg.h, taken: D.dmg.i, foeLv: D.ilv, pow: D.pow, skill: D.skill });
  const G = !D.champ && N && N.guests[D.b];
  if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'inv', v: { won: !hostWon, why, host: D.host, hlv: D.hlv, dmg: [D.dmg.h, D.dmg.i] } }); }
  if (game.inv) { game.inv.coolUntil = performance.now() + INV.cool; game.inv.done.add(D.b); invAnnounce(game); }
  invNews(game, hostWon ? `${D.host} SURVIVED THE INVASION! (${why})` : `${D.name} CLAIMS VICTORY! (${why})`);
  invGod(game, D.champ ? (hostWon ? 'champLost' : 'champWon') : (hostWon ? 'playerLost' : 'playerWon'));
  game.save();
}
// the result has been shown: the duel is cleared and the invader (who goes home by themselves) is let go
function invClear(game) {
  const N = game.net, D = invLive(game); if (!D) return;
  const W = D.world; if (W && W.player) Object.assign(W.player, { duelLive: false, duelId: null });
  if (D.champ) {
    game.invChamp = null;
    for (const X of [game.world, W]) if (X && X.actors) X.actors = X.actors.filter(a => a.invChampId !== D.id);
    if (game.inv) invAnnounce(game);
    return;
  }
  N.duel = null;
  const G = N.guests[D.b]; if (G && G.inv) { for (const X of [game.world, W]) if (X && X.actors) X.actors = X.actors.filter(a => a.netGid !== D.b); delete N.guests[D.b]; }
  if (game.inv) invAnnounce(game);
}
// rewards: gold, ranked points and a seal (the winner only); the Gods' blessing at one hundred
// REWARDS (2026-12-02, the user said BUILD IT). Given, never taken:
//   a living player won against: 40 + lv x 6 gold, 15 RP, 3 seals · a Fallen Champion: 20 + lv x 3 gold, 5 RP, 1 seal, and
//   1 in 4 a piece of gear of the zone's best rank · the loser: 1 seal for standing up to them.
//   The first win of each day doubles its seals. Milestones at 10 / 25 / 50 / 75 survived or claimed: a title and 5 / 10 /
//   20 / 30 seals. What was won shows in the spoils panel at the hunt's end (game.invSpoils), not as a toast.
const INV_SEALS = { player: 3, champ: 1, lose: 1, gearOdds: 0.25 };
const INV_MILES = [{ n: 10, seals: 5, tier: 1 }, { n: 25, seals: 10, tier: 2 }, { n: 50, seals: 20, tier: 3 }, { n: 75, seals: 30, tier: 4 }];
const INV_MILE_NAMES = { s: ['Stands Fast', 'Unbowed', 'Iron Hearth', 'Last Light'], i: ['Trespasser', 'Red Hand', 'Worldbreaker', 'Herald of War'] };
const invToday = () => typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5);
function invPay(game, pr, survived, champ) {
  const P = invPr(pr), g = (champ ? INV.champ.gold : INV.gold)(pr.lv || 1), rp = champ ? INV.champ.rp : INV.rp;
  const first = P.sealDay !== invToday(); P.sealDay = invToday();
  let seals = (champ ? INV_SEALS.champ : INV_SEALS.player) * (first ? 2 : 1);
  pr.gold = (pr.gold || 0) + g;
  if (typeof pvpOf === 'function') { const V = pvpOf(pr); V.rp = (V.rp || 0) + rp; }
  const S = { won: true, gold: g, rp, first, at: performance.now() };
  // (a champion beaten: 1 in 4, a piece of gear of the best rank the zone it fell in gives)
  if (champ && (game.invGearRoll != null ? game.invGearRoll : Math.random()) < INV_SEALS.gearOdds) {
    game.invGearRoll = null;
    try {
      const w = game.world, p = w && w.player, R = p && REGIONS[regionIndexAt(p.x)], Z = R && ZONES[Math.max(0, R.zone)], tier = clamp(Z ? Z.ranks[1] : Math.floor((pr.lv || 1) / 10), 0, 9);
      const item = makeGear(pick(GEAR_SLOTS), tier, pr.cls); game.pickup({ kind: 'gear', item }); S.gear = item.name || 'a piece of gear';
    } catch (e) { console.warn('champion gear', e); }
  }
  // (a milestone just reached: its title comes by the titles' own check, its seals here)
  const key = survived ? 's' : 'i', n = survived ? P.survived : P.wins, M = INV_MILES.find(x => x.n === n);
  if (M) { seals += M.seals; S.mile = `${n} ${survived ? 'survived' : 'victories'}: the title ${INV_MILE_NAMES[key][INV_MILES.indexOf(M)]}`; }
  P.seals = (P.seals || 0) + seals; S.seals = seals;
  game.invSpoils = S;
  invBoardPost(game);
  invSound('win');
  const reached = n >= INV.goal;
  P.blessCard = P.blessCard || {};
  if (reached && !P.blessCard[key]) {
    { P.blessCard[key] = Date.now(); try { const c = makeCard(invBlessSpecies(key), RANKS.length - 1); c.godBless = key; game.pickup({ kind: 'card', item: c }); } catch (e) { console.warn('blessed card', e); } }
    game.toast('THE GODS HAVE BLESSED YOU: a gold halo, +5% to every stat and a blessed SSS+ card', '#ffe9a8');
    if (game.refreshPlayer) game.refreshPlayer();
  }
}
// TUNING NOTES (2026-12-03, the user said BUILD IT to "tuning from your real play"): every hunt, won or lost, is noted in
// pr.pact.tune (the last 30, never shown anywhere: losses stay hidden). Read from the save afterwards to tune champion strength,
// the timer and potions: how long it lasted, damage both ways, potions used (game.invPots), the champion's power and skill, how it
// ended. Nothing in the game reads it.
function invTune(game, e) {
  const P = invPr(game.profile);
  P.tune = [...(P.tune || []), Object.assign({ at: Date.now(), lv: game.profile.lv || 1, pots: game.invPots || 0 }, e)].slice(-30);
  game.invPots = 0;
}
{
  const base = useBeltEntry;
  useBeltEntry = (game, e) => { const D = invLive(game); if (D && D.phase === 'fight') game.invPots = (game.invPots || 0) + 1; return base(game, e); };
}
// the loser keeps everything and is given a seal for standing up to them
function invLoserSeal(game, pr) {
  const P = invPr(pr); P.seals = (P.seals || 0) + INV_SEALS.lose;
  game.invSpoils = { won: false, seals: INV_SEALS.lose, at: performance.now() };
  invSound('lose');
}
// the blessed card: a survivor is given The Twilight Goddess, an invader The Fallen Seraph (SSS+), else the strongest kind there is
function invBlessSpecies(key) {
  const want = key === 'i' ? 'r036' : 'gdss';
  if (SPECIES[want] && D.monsters[want]) return want;
  return Object.keys(SPECIES).filter(k => D.monsters[k]).sort((a, b) => (SPECIES[b].hp || 0) - (SPECIES[a].hp || 0))[0];
}

// ---------------------------------------------------------------- the invader's side (guest)
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net;
    for (const e of list || []) if (e && e.k === 'inv' && e.n > N.ack) invGuestResult(game, e.v);
    return base(game, w, list);
  };
}
function invGuestResult(game, v) {
  if (game.invRes && !game.invRes.none) return;
  const pr = game.profile, P = invPr(pr); P.fights++;
  { const Dn = game.net && game.net.duel; invTune(game, { side: 'i', champ: false, won: !!v.won, why: v.why || '', dur: Dn && Dn.t != null ? INV.time - Dn.t : 0, dealt: v.dmg ? v.dmg[1] : Dn && Dn.dmg ? Dn.dmg.i : 0, taken: v.dmg ? v.dmg[0] : Dn && Dn.dmg ? Dn.dmg.h : 0, foeLv: v.hlv || (Dn && Dn.hlv) || 0 }); }
  if (v.won) { P.wins++; invLog(pr, { k: 'c', who: v.host || 'a hunter', lv: v.hlv || 0, champ: false, dmg: (v.dmg && v.dmg[1]) || 0 }); invPay(game, pr, false, false); } else invLoserSeal(game, pr);
  game.invRes = { won: !!v.won, why: v.why || '', at: performance.now() };
  try { saveGame(netMine(game)); } catch (e) {}
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const N = game.net;
    if (game.invGuest && N && N.lost && !game.invRes) { if (N.seen) invGuestResult(game, { won: true, why: 'the host fled' }); else game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true }; }
    // (that world closed before the hunt began: back home, nothing won or lost)
    if (game.invGuest && N && !N.seen && !game.invRes && (game.invWait = (game.invWait || 0) + dt) > 25000) { game.toast('That world closed before you could cross. Back home', '#ffb07a'); game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true }; }
    // (the host's world went quiet mid-hunt: "reconnecting" with a countdown; past INV.grace the host counts as gone)
    const Dq = N && N.duel && N.duel.inv ? N.duel : null;
    if (game.invGuest && Dq && Dq.phase === 'fight' && !game.invRes && N.heard) {
      const quiet = performance.now() - N.heard;
      game.invQuiet = quiet >= INV.quiet ? Math.max(1, Math.ceil((INV.grace - quiet) / 1000)) : 0;
      if (quiet >= INV.grace) { game.invQuiet = 0; invGuestResult(game, invNetFine() ? { won: true, why: 'the host was gone too long' } : { won: false, why: 'your connection was lost' }); }
    } else game.invQuiet = 0;
    if (game.invGuest && game.invRes && !game.invRes.left && performance.now() - game.invRes.at > INV.end) {
      game.invRes.left = true;
      if (N && !N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {});
      location.href = 'index.html?invback=1'; return;
    }
    return base(game, dt);
  };
}

// WHOSE CONNECTION FAILED (2026-12-03): each game notes when its own calls to the game server last got an answer (INV_NET.ok).
// When the other side goes quiet past the grace, a game whose own calls kept working gives the hunt to itself (the other one
// left), and a game whose own calls were failing gives it to the other side: the one who lost their connection never wins by it.
const INV_NET = { ok: performance.now() };
{
  const f0 = window.fetch;
  window.fetch = function (u, ...a) {
    const pr = f0.call(this, u, ...a);
    try { if (/(^|\/)net\//.test(String((u && u.url) || u))) pr.then(r => { if (r && r.status < 500) INV_NET.ok = performance.now(); }, () => {}); } catch (e) {}
    return pr;
  };
}
const invNetFine = () => performance.now() - INV_NET.ok < NET.gone;
// AWAY TOO LONG (2026-12-03): a phone put to sleep (or the game hidden) stops the game itself, so neither side's countdown runs
// on that screen. On coming back after more than INV.grace, the hunt is settled the way the other side already settled it: a host
// who was away has lost it (the invader's screen claimed it), an invader who was away goes home with a loser's seal.
document.addEventListener('visibilitychange', () => {
  const G = window.GAME; if (!G) return; const now = performance.now();
  if (document.hidden) { G.invHiddenAt = now; return; }
  const away = G.invHiddenAt ? now - G.invHiddenAt : 0; G.invHiddenAt = 0;
  if (away < INV.grace) return;
  try {
    const D = invLive(G); if (!D || D.champ || D.phase !== 'fight') return;
    if (G.net && G.net.role === 'host') invEnd(G, D.b, `${D.host} was away`);
    else if (G.invGuest && !G.invRes) invGuestResult(G, { won: false, why: 'you were away too long' });
  } catch (e) { console.warn('invasion away', e); }
});
// ---------------------------------------------------------------- the host can't slip away
{
  const g = GAME;
  for (const k of ['goHub', 'goTown', 'goTraining', 'goArena']) {
    const base = g[k]; if (typeof base !== 'function') continue;
    g[k] = function (...a) {
      const D = invLive(this);
      if (D && (D.champ || this.net.role === 'host') && D.phase !== 'over') { invSealToast(this); return; }
      if (k === 'goHub') { this.invPactDue = 0; invShut(this); }
      return base.apply(this, a);
    };
  }
  const bt = g.backToTitle;
  g.backToTitle = function (...a) {
    const D = invLive(this);
    if (D && (D.champ || (this.net && this.net.role === 'host')) && D.phase !== 'over') invEnd(this, D.b, `${D.host} fled`);
    if (this.invChamp) invClear(this);
    invShut(this);
    return bt.apply(this, a);
  };
}
// the per-frame host check: the pact's open/busy state stays true on the server
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    const r = base(game, w, dt), I = game.inv;
    if (I && game.net && game.net.role === 'host') {
      const busy = invBusy(game);
      if (busy !== I.sentBusy || performance.now() - (I.sentAt || 0) > 60000) invAnnounce(game);
      const D = invLive(game); if (D && !D.champ && !Object.keys(game.net.guests).length) invTick(game, w, dt, D);
    }
    return r;
  };
}

// ---------------------------------------------------------------- THE PACT page (menu type 'invpact')
// THE PACT'S TIMING (2026-12-02, the user: "option to make it online offline or not today comes up every 3-5 adventure days",
// then "between 18-30 min" of adventuring): the page asks ONLINE (living hunters and champions), OFFLINE (champions only, no
// room opened) or NOT TODAY, and the choice stays (pr.pact.mode: 'on' / 'off' / 'none') until the page comes back after a
// random 2-4 full in-game days spent out in the world (pr.pact.advMs counts up to pr.pact.nextMs; hub, menus and hunts don't count).
// The first ADVENTURE from Lv 10 asks; after that each ADVENTURE puts the saved choice back without asking.
// 2026-12-06, the user: make it come back after 2-4 full in-game days instead of 18-30 minutes. A day is DAY.len (daynight.js,
// 12 minutes of play), so this is 24-48 minutes out in the world. Older saves still waiting on a target below 2 days get a new
// one in invAskTick (the time they already spent keeps counting).
INV.ask = { days: [2, 4], get min() { return this.days[0] * invDayLen(); }, get max() { return this.days[1] * invDayLen(); } };
function invDayLen() { return typeof DAY === 'object' && DAY.len > 0 ? DAY.len : 720000; }
const INV_MODES = [
  { id: 'on', name: 'ONLINE', key: 'KeyY', fill: '#6a0e12', edge: '#ff5a4a', ink: '#ffe0d8', col: '#ffb0a0', say: 'Living hunters and the Fallen Champions may come.' },
  { id: 'off', name: 'OFFLINE', key: 'KeyO', fill: '#2a1040', edge: '#c08aff', ink: '#f0e0ff', col: '#e0a0ff', say: 'Only the God of War\'s Fallen Champions may come.' },
  { id: 'none', name: 'NOT TODAY', key: 'KeyN', fill: '#2a2a2a', edge: '#bdbdbd', ink: '#ffffff', col: '#c9b8a8', say: 'Your world stays your own until the pact returns.' },
];
function invPactMenu() { return { type: 'invpact', t: 0, cur: 0 }; }
const invNextAsk = () => Math.round(INV.ask.min + Math.random() * (INV.ask.max - INV.ask.min));
function invPactChoose(game, m, mode) {
  if (m.done) return; m.done = true;
  game.closeMenu();
  const P = invPr(game.profile); P.advMs = 0; P.nextMs = invNextAsk();
  invSetMode(game, mode);
  game.save();
}
// put a choice in place: ONLINE opens a room (as before), OFFLINE opens the world to champions only, NOT TODAY closes it
function invSetMode(game, mode, quiet) {
  const P = invPr(game.profile); P.mode = mode;
  if (invLive(game)) return;
  if (mode === 'on') { if (game.inv && !game.inv.offline) return; invShut(game); invOpen(game, quiet); return; }
  invShut(game);
  if (mode === 'off') {
    game.inv = { open: true, mine: false, offline: true, coolUntil: 0, done: new Set() };
    if (!quiet) { invSound('seal'); game.toast("The pact is sealed offline: only the God of War's Fallen Champions may come", '#e0a0ff'); }
    return;
  }
  if (!quiet) game.toast('Not today. Your world stays your own until the pact returns', '#c9b89a');
}
// THE PACT row in the pause menu (2026-12-02, the user said BUILD IT to "a way to close your world mid-trip"): it shows your
// choice and Enter (or a click on the chosen row) steps ONLINE -> OFFLINE -> NOT TODAY. Never while a rival hunts you.
// Only from Lv 10, out in the world, never as someone's guest. The row is put in or taken out of endgaterows.js's full list
// (ROW_FULL.pause) on world frames, so the menu has it the moment it opens.
const INV_PAUSE_ROW = { id: 'pact', title: 'THE PACT', sub: '', col: '#ff8a7a' };
if (typeof PAUSE_ICONS === 'object') PAUSE_ICONS.pact = '✦';
function invPauseRowSync(game) {
  const L = typeof ROW_FULL === 'object' ? ROW_FULL.pause : null; if (!L) return;
  const pr = game.profile, P = pr && invPr(pr), want = !!(pr && (pr.lv || 1) >= INV.minLv && P.mode && !(game.net && game.net.role === 'guest'));
  const i = L.indexOf(INV_PAUSE_ROW);
  if (want && i < 0) { const at = L.findIndex(o => o.id === 'inv'); L.splice(at >= 0 ? at + 1 : 1, 0, INV_PAUSE_ROW); }
  else if (!want && i >= 0) L.splice(i, 1);
  if (want) { const M = INV_MODES.find(x => x.id === P.mode) || INV_MODES[2]; INV_PAUSE_ROW.title = `THE PACT: ${M.name}`; INV_PAUSE_ROW.sub = 'Enter: online, offline or not today'; INV_PAUSE_ROW.col = M.col; }
}
{
  const base = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.indexOf(INV_PAUSE_ROW);
    if (i >= 0 && !m.view) {
      const B = PAUSE_BTN(i), onIt = m.cur === i, go = (onIt && hit(...KEYS_OK)) || (onIt && clicked(B.x, B.y, B.w, B.h));
      if (go) {
        consume(...KEYS_OK); mouse.click = false;
        if (invLive(game)) { invSealToast(game); return; }
        const P = invPr(game.profile), order = ['on', 'off', 'none'], next = order[(order.indexOf(P.mode) + 1) % 3];
        invSetMode(game, next); invPauseRowSync(game); game.save();
        return;
      }
    }
    return base(game, m, dt);
  };
}
// the adventure clock: time out in the world (not the hub, not under a page, not mid-hunt) counts toward the page's return
function invAskTick(game, dt) {
  const pr = game && game.profile; if (!pr || game.scene !== 'world' || game.menu || game.invPactDue) return;
  if ((pr.lv || 1) < INV.minLv || (game.net && game.net.role === 'guest') || invLive(game)) return;
  const P = invPr(pr); if (!P.mode) return;
  if (P.nextMs == null || P.nextMs < INV.ask.min) P.nextMs = invNextAsk();
  P.advMs = (P.advMs || 0) + Math.min(dt, 250);
  if (P.advMs >= P.nextMs) game.invPactDue = performance.now();
}
const INVP = { panel: { x: 18, y: 46, w: 286, h: 262 }, sky: { x: 0.74, y: 40 }, ground: 236, hero: { x: 0.53, y: 272 }, spot: { x: 0.6, y: 224 }, gap: 96, show: 600, open: 1500, fall: 3900, land: 4300, panelIn: 2800,
  // silBox: the box round the hero (logical px, their feet `foot` from its top) the falling hunter's shape is drawn in (invArt)
  silBox: { w: 200, h: 200, foot: 150 } };
function invPactBtns() { const P = INVP.panel, y = P.y + P.h - 40, w = 80, gap = 7, x0 = P.x + P.w / 2 - (w * 3 + gap * 2) / 2; return INV_MODES.map((M, i) => ({ x: x0 + i * (w + gap), y, w, h: 22, M })); }
function updateInvPact(game, m, dt) {
  m.t += dt;
  if (m.t < 500) { mouse.click = false; return; }
  if (m.rec) { updateInvRecords(game, m, INVP.panel); return; }
  if (m.t > INVP.panelIn) {
    const B = invRecRect(INVP.panel); m.recHot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    if (hit('KeyR') || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invRecOpen(game, m); return; }
  }
  if (m.t < INVP.panelIn && hit('Enter', 'Space', 'KeyJ', 'Escape')) { m.t = Math.max(INVP.land + 400, INVP.panelIn); return; }   // (a skip goes to the eye open, invgate.js)
  if (hit('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW')) m.cur = (m.cur + 2) % 3;
  if (hit('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS')) m.cur = (m.cur + 1) % 3;
  if (hit('KeyY')) { invPactChoose(game, m, 'on'); return; }
  if (hit('KeyO')) { invPactChoose(game, m, 'off'); return; }
  if (hit('KeyN', 'Escape')) { invPactChoose(game, m, 'none'); return; }
  if (hit('Enter', 'Space', 'KeyJ')) { invPactChoose(game, m, INV_MODES[m.cur].id); return; }
  for (const B of invPactBtns()) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invPactChoose(game, m, B.M.id); return; }
  for (const [i, B] of invPactBtns().entries()) if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) m.cur = i;
}
// ---------------------------------------------------------------- RECORDS (2026-12-02, the user: "dont show losses just invades and
// wins"): every invasion you were in and every win, your last 10 wins, and two top 10 boards, DEFENDERS and INVADERS (sharing is your choice).
// Opened with R (or the RECORDS button) on the pact page and on the INVADE screen. pr.pact.log keeps the last 10 wins.
const INV_LOG_MAX = 10;
function invLog(pr, e) { const P = invPr(pr); P.log = [Object.assign({ at: Date.now() }, e), ...(P.log || [])].slice(0, INV_LOG_MAX); }
const invWinsAll = P => (P.survived || 0) + (P.wins || 0);
const invRecRect = P => ({ x: P.x + P.w - 66, y: P.y + 9, w: 56, h: 15 });
function invRecBtn(P, hot, k) {
  const B = invRecRect(P);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = hot ? '#6a0e12' : '#3a080a'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
  ctx.strokeStyle = hot ? '#ff5a4a' : '#a0242a'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
  text('RECORDS', B.x + B.w / 2, B.y + 7.5, hot ? '#ffe0d8' : '#ffb0a8', 7.5);
  if (!(typeof TOUCH === 'object' && TOUCH.on)) text('R: records', P.x + P.w - 30, P.y + P.h - 8, '#8a7a78', 7);
  ctx.restore();
}
function invRecOpen(game, m) { m.rec = true; m.recTab = m.recTab || 'wins'; invSound('seal'); }
// TWO TOP 10s (2026-12-07, the user: "add ranking top 10 most defeated invaders and onther one for most succesful invades"): the
// one HUNTERS board (total wins) became DEFENDERS (the most living invaders defeated in their own world; Fallen Champions don't count, the user: "only live") and INVADERS (the
// most successful invasions), each a top 10 (tools/serve.py /invboard/list?by=def|inv). Sharing is still one choice for both.
const INV_REC_TABS = [['wins', 'WINS'], ['def', 'DEFENDERS'], ['inv', 'INVADERS'], ['shrine', 'SEAL SHRINE']];
const INV_BOARDS = { def: { col: 'DEFEATED', what: 'most living invaders defeated', mine: P => P.defLive || 0, unit: 'defeated' }, inv: { col: 'INVADED', what: 'most successful invasions', mine: P => P.wins || 0, unit: 'won' } };
const invIsBoard = id => !!INV_BOARDS[id];
const invRecTabs = P => { const w = Math.floor((P.w - 36 - 6) / INV_REC_TABS.length); return INV_REC_TABS.map(([id, nm], i) => ({ id, nm, x: P.x + 18 + i * (w + 2), y: P.y + 74, w, h: 15 })); };
function invRecTab(game, m, id) {
  m.recTab = id; if (!invIsBoard(id) || (m.board && m.board.by === id)) return;
  // (a shared hero's two counts go up first, once a visit: an entry from before the two boards only had its total)
  const P = invPr(game.profile);
  if (P.share && !m.boardSent && invServer()) { m.boardSent = true; m.board = { state: 'load', top: [], by: id }; invBoardPost(game, () => invBoardLoad(game, m, m.recTab)); return; }
  invBoardLoad(game, m, id);
}
function updateInvRecords(game, m, P) {
  if (hit('Escape', 'KeyR', 'Backspace')) { m.rec = false; return; }
  { const ti = Math.max(0, INV_REC_TABS.findIndex(T => T[0] === m.recTab)), n = INV_REC_TABS.length;
    if (hit('ArrowLeft', 'KeyA')) { invRecTab(game, m, INV_REC_TABS[(ti + n - 1) % n][0]); return; }
    if (hit('ArrowRight', 'KeyD', 'Tab')) { invRecTab(game, m, INV_REC_TABS[(ti + 1) % n][0]); return; } }
  for (const B of invRecTabs(P)) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invRecTab(game, m, B.id); return; }
  // (a BACK button for touch, bottom left)
  { const B = invRecBack(P); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; m.rec = false; return; } }
  if (m.recTab === 'shrine') { if (updateInvShrine(game, m, P)) return; }
  if (invIsBoard(m.recTab)) {
    const S = invShareRect(P);
    if (hit('KeyS') || clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; invShareToggle(game, m); return; }
    if (m.board && m.board.state === 'err' && hit('Enter', 'Space', 'KeyJ')) { invBoardLoad(game, m, m.recTab); return; }
  }
  // (a click outside the panel goes back)
  if (mouse.click && !(mouse.x >= P.x && mouse.x < P.x + P.w && mouse.y >= P.y && mouse.y < P.y + P.h)) { mouse.click = false; m.rec = false; }
}
function invAgo(at) {
  const s = Math.max(0, (Date.now() - (at || 0)) / 1000);
  if (s < 3600) return s < 120 ? 'just now' : `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172800) return 'yesterday';
  return `${Math.floor(s / 86400)} days ago`;
}
const invShareRect = P => ({ x: P.x + 18, y: P.y + P.h - 40, w: P.w - 36, h: 14 });
function drawInvRecords(game, m, now, P) {
  const cx = P.x + P.w / 2, pr = game.profile, PP = invPr(pr);
  ctx.fillStyle = '#080306'; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = '#6e0f12'; ctx.lineWidth = 1.5; rrect(ctx, P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,74,58,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, P.x + 3, P.y + 3, P.w - 6, P.h - 6, 3); ctx.stroke();
  text('HUNTER RECORDS', cx, P.y + 18, '#ff4a3a', 13);
  // (the two totals: every invasion you were in, either side, and every win; losses are never shown)
  const box = (x, label, n, col) => {
    ctx.fillStyle = 'rgba(40,8,12,0.9)'; rrect(ctx, x, P.y + 32, 118, 34, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(176,36,42,0.7)'; ctx.lineWidth = 0.7; rrect(ctx, x + 0.5, P.y + 32.5, 117, 33, 3); ctx.stroke();
    text(String(n), x + 59, P.y + 45, col, 13); text(label, x + 59, P.y + 59, '#d8c8c0', 7.5);
  };
  box(P.x + 18, 'INVASIONS', PP.fights || 0, '#ff8a7a'); box(P.x + P.w - 136, 'WINS', invWinsAll(PP), '#ffd76a');
  for (const B of invRecTabs(P)) {
    const on = m.recTab === B.id;
    ctx.fillStyle = on ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(B.nm, B.x + B.w / 2, B.y + 8, on ? '#ffe0d8' : '#a08a88', 7.5);
  }
  const y0 = P.y + 100;
  if (m.recTab === 'shrine') drawInvShrine(game, m, now, P);
  else if (!invIsBoard(m.recTab)) {
    const rows = PP.log || [];
    if (!rows.length) { text('No wins yet.', cx, y0 + 30, '#e8d8d0', 8); text('Each win will be written here.', cx, y0 + 44, '#a08a88', 7.5); }
    rows.slice(0, INV_LOG_MAX).forEach((r, i) => {
      const y = y0 + i * 12.5;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(60,10,14,0.35)'; ctx.fillRect(P.x + 14, y - 6, P.w - 28, 12); }
      text(r.k === 's' ? 'Survived' : 'Claimed', P.x + 18, y, r.k === 's' ? '#ffd76a' : '#ff8a7a', 7.5, 'left');
      text(r.champ ? r.who : r.lv ? `${r.who} (Lv ${r.lv})` : r.who, P.x + 66, y, r.champ ? '#e0b0ff' : '#ffe9d8', 7.5, 'left');
      text(invAgo(r.at), P.x + 172, y, '#9a8a88', 7, 'left');
      text(`${r.dmg || 0} dmg`, P.x + P.w - 18, y, '#c9b0a8', 7, 'right');
    });
    if (rows.some(r => r.champ)) text('violet: a Fallen Champion of the God of War', cx, P.y + P.h - 24, '#b89ac8', 7);
  } else {
    const B = m.board || { state: 'load' };
    if (B.state === 'off') text('The hunter boards need a game server (SETTINGS > GAME SERVER).', cx, y0 + 30, '#e8d8d0', 7.5);
    else if (B.state === 'load') { text('Reading the board', cx, y0 + 30, '#e8d8d0', 8); for (let i = 0; i <= Math.floor(now / 400) % 3; i++) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(cx - 4 + i * 4, y0 + 40, 2, 2); } }
    else if (B.state === 'err') { text(B.msg || 'The board could not be reached.', cx, y0 + 30, '#e8d8d0', 7.5); text('Enter: try again', cx, y0 + 44, '#a08a88', 7.5); }
    else {
      const K = INV_BOARDS[m.recTab];
      text('RANK', P.x + 22, y0 - 4, '#8a7a78', 7, 'left'); text(`TOP 10 · ${K.what}`, cx + 6, y0 - 4, '#a08a88', 7); text(K.col, P.x + P.w - 22, y0 - 4, '#8a7a78', 7, 'right');
      if (!B.top.length) text('Nobody has shared yet. Be the first.', cx, y0 + 26, '#e8d8d0', 7.5);
      B.top.slice(0, 10).forEach((r, i) => {
        const y = y0 + 8 + i * 11;
        if (i % 2 === 0) { ctx.fillStyle = 'rgba(60,10,14,0.35)'; ctx.fillRect(P.x + 14, y - 5, P.w - 28, 10); }
        text(String(i + 1), P.x + 26, y, i === 0 ? '#ffd76a' : '#d8c8c0', 7.5, 'center');
        text(`${r.name}  (Lv ${r.lv})`, P.x + 54, y, '#ffe9d8', 7.5, 'left');
        text(String(r.n), P.x + P.w - 22, y, i < 3 ? '#ffd76a' : '#ff8a7a', 7.5, 'right');
      });
    }
    const S = invShareRect(P), on = !!PP.share;
    // (no server, nothing to share with)
    if (B.state === 'off') { invRecFooter(m, P); return; }
    ctx.fillStyle = on ? 'rgba(90,12,20,0.6)' : 'rgba(40,8,12,0.9)'; rrect(ctx, S.x, S.y, S.w, S.h, 3); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,90,74,0.6)' : 'rgba(176,36,42,0.5)'; ctx.lineWidth = 0.7; rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 3); ctx.stroke();
    const me = `${(pr.look && pr.look.name) || 'Hero'} (Lv ${pr.lv || 1})`;
    const K = INV_BOARDS[m.recTab], mine = `${K.mine(PP)} ${K.unit}`;
    text(on ? (B.place ? `You: #${B.place}  ·  ${me}  ·  ${mine}  ·  S: stop sharing` : `Shared: ${me}  ·  ${mine}  ·  S: stop sharing`) : 'S: share my hero\'s name and wins on both boards', cx, S.y + 7.5, on ? '#ffe0d8' : '#c9a8a0', 7.5);
  }
  invRecFooter(m, P);
}
// THE BOARDS (tools/serve.py /invboard/list?by=def|inv, /invboard/post): only heroes who chose to share
async function invBoardCall(path, body) {
  const r = await fetch(srvUrl(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error((j && j.err) || 'The board could not be reached.');
  return j || {};
}
const invRid = () => typeof rankRid === 'function' ? rankRid() : 'r' + Math.random().toString(36).slice(2);
function invBoardLoad(game, m, by) {
  by = INV_BOARDS[by] ? by : 'def';
  if (!invServer()) { m.board = { state: 'off', top: [], by }; return; }
  const B = m.board = { state: 'load', top: [], by };
  invBoardCall('invboard/list?by=' + by + '&rid=' + encodeURIComponent(invRid())).then(r => { if (m.board !== B) return; Object.assign(B, { state: 'ok', top: r.top || [], place: r.place || 0, n: r.n || 0 }); })
    .catch(e => { if (m.board === B) Object.assign(B, { state: 'err', msg: String(e.message || e) }); });
}
function invShareToggle(game, m) {
  const pr = game.profile, P = invPr(pr);
  if (!invServer()) { game.toast('The hunter boards need a game server', '#ffd27a'); return; }
  if (P.share) {
    P.share = false; game.save();
    invBoardCall('invboard/post', { rid: invRid(), off: true }).then(() => invBoardLoad(game, m, m.recTab)).catch(() => {});
    game.toast('Your hero is off both hunter boards', '#c9b89a');
    return;
  }
  P.share = true; game.save();
  m.boardSent = true;
  invBoardPost(game, () => invBoardLoad(game, m, m.recTab));
}
// after each win (and when sharing is switched on): your hero's name, level and wins
function invBoardPost(game, then) {
  const pr = game.profile, P = invPr(pr); if (!P.share || !invServer()) return;
  invBoardCall('invboard/post', { rid: invRid(), name: (pr.look && pr.look.name) || 'Hero', lv: pr.lv || 1, wins: invWinsAll(P), dl: P.defLive || 0, inv: P.wins || 0 })
    .then(() => { if (then) then(); })
    .catch(e => { if (then) { game.toast(String(e.message || e), '#ff9a8a'); then(); } });
}
// the records' foot: a BACK button (for touch) and the keys
const invRecBack = P => ({ x: P.x + 10, y: P.y + P.h - 17, w: 46, h: 13 });
function invRecFooter(m, P) {
  const B = invRecBack(P), hot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hot ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
  ctx.strokeStyle = hot ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = 0.7; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
  text('◀ BACK', B.x + B.w / 2, B.y + 7, hot ? '#ffe0d8' : '#c9a8a0', 7);
  const hint = (typeof TOUCH === 'object' && TOUCH.on) ? (m.recTab === 'shrine' ? 'Tap a row twice to buy · tap a tab to switch' : 'Tap a tab to switch') : m.recTab === 'shrine' ? 'Enter: buy · Left / Right: switch · R or Esc: back' : 'Left / Right: switch · R or Esc: back';
  // (kept clear of the BACK button: centred in the room to its right, smaller only if it must be)
  const room = P.w - (B.x - P.x) - B.w - 16; let hs = 7; while (hs > 6 && textW(hint, hs) > room) hs -= 0.5;
  text(hint, B.x + B.w + 8 + room / 2, P.y + P.h - 10, '#8a7a78', hs);
}

// ---------------------------------------------------------------- THE SEAL SHRINE (2026-12-02, the user said BUILD IT)
// Invasion seals were counted but bought nothing. The Shrine (the third tab of the records) sells, for seals only:
//   Ember Frame (12)      a token: the Ember colour, put on a card at its FRAME page (K, soulframes.js), where Ember can also be
//                         bought straight away for 12 seals. A card keeps it like any frame colour.
//   Ember Card Back (20)  every card back, once (pr.backOwn, as the Souls colours)
//   Blood Moon Wallpaper (15)  the house's back wall, once (pr.wallpapers, hatgifts.js)
//   Soul Shard (6)        +100 kills on the level card in your level slot (as the Raid Shop's)
//   3 Summon Coins (4) · 2,000 gold (3)
// All three Ember pieces are the game's own art recoloured (no new pictures). pr.pact.emberTok = Ember Frame tokens.
const INV_EMBER = { id: 'ember', name: 'Ember', col: '#ff8a5a', cost: 12, back: 20, seal: true, f: 'sepia(1) hue-rotate(-30deg) saturate(2.6) brightness(0.95)', b: 'sepia(1) hue-rotate(-35deg) saturate(3) brightness(0.8)' };
const INV_WALL = { id: 'wp_bloodmoon', name: 'Blood Moon', from: 'the Seal Shrine', col: '#8a1a20', f: 'sepia(0.75) hue-rotate(-35deg) saturate(2.2) brightness(0.62)' };
const INV_SHRINE = [
  { id: 'frame', name: 'Ember Frame', d: 'a card frame colour: put it on at a card\'s FRAME page (K)', cost: 12, ember: true },
  { id: 'back', name: 'Ember Card Back', d: 'every card back, the whole game', cost: 20, ember: true, once: pr => (pr.backOwn || []).includes('ember') },
  { id: 'wall', name: 'Blood Moon Wallpaper', d: 'your house\'s back wall', cost: 15, ember: true, once: pr => Array.isArray(pr.wallpapers) && pr.wallpapers.includes(INV_WALL.id) },
  { id: 'shard', name: 'Soul Shard', d: '+100 kills on your level card', cost: 6 },
  { id: 'coins', name: '3 Summon Coins', d: '', cost: 4 },
  { id: 'gold', name: '2,000 gold', d: '', cost: 3 },
];
if (typeof SKIN === 'object' && !SKIN.list.some(s => s.id === 'ember')) SKIN.list.push(INV_EMBER);
// (hatgifts.js loads after this file: the wallpaper joins its list the first time it is needed)
function invWallJoin() { if (typeof HATG === 'object' && HATG.walls && !HATG.walls[INV_WALL.id]) HATG.walls[INV_WALL.id] = { name: INV_WALL.name, from: INV_WALL.from, col: INV_WALL.col, f: INV_WALL.f }; }
const invShrineRow = (P, i) => ({ x: P.x + 14, y: P.y + 117 + i * 19 - 8, w: P.w - 28, h: 17 });
function drawInvShrine(game, m, now, P) {
  invWallJoin();
  const pr = game.profile, PP = invPr(pr), y0 = P.y + 100, cur = m.shrineCur || 0;
  invSealIcon(P.x + 24, y0 - 1); text(`${PP.seals || 0} invasion seal${(PP.seals || 0) === 1 ? '' : 's'}`, P.x + 32, y0 - 1, '#ffb0a0', 7.5, 'left');
  text(PP.emberTok ? `${PP.emberTok} Ember Frame${PP.emberTok > 1 ? 's' : ''} to put on` : 'only the Shrine sells these', P.x + P.w - 18, y0 - 1, PP.emberTok ? '#ff8a5a' : '#8a7a78', 7, 'right');
  INV_SHRINE.forEach((I, i) => {
    const R = invShrineRow(P, i), y = R.y + 8, on = i === cur, owned = I.once && I.once(pr);
    ctx.fillStyle = on ? 'rgba(90,12,20,0.75)' : i % 2 ? 'rgba(40,8,12,0.5)' : 'rgba(60,10,14,0.35)'; rrect(ctx, R.x, R.y, R.w, R.h, 2); ctx.fill();
    if (on) { ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 0.7; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 2); ctx.stroke(); }
    const col = I.ember ? '#ff8a5a' : '#f4ecd8';
    // (2026-12-04: a row held its name and its note on two lines, which ran into each other at Large text on a phone. One line a
    // row now; the chosen row's note is written under the list.)
    text(I.name, P.x + 20, y, col, 7.5, 'left');
    if (owned) text('OWNED', P.x + P.w - 20, y, '#9ad88a', 7.5, 'right');
    else { invSealIcon(P.x + P.w - 30, y); text(String(I.cost), P.x + P.w - 22, y, (PP.seals || 0) >= I.cost ? '#ffd76a' : '#7a7080', 8, 'left'); }
  });
  const C = INV_SHRINE[cur], ny = invShrineRow(P, INV_SHRINE.length - 1).y + 26;
  if (C && C.d) wrap(C.d, P.w - 36, 7).slice(0, 2).forEach((l, i) => text(l, P.x + P.w / 2, ny + i * 9, '#c9b0a8', 7));
}
// up and down choose, Enter (or a second tap on the chosen row) buys. Returns true when it used the key or the tap.
function updateInvShrine(game, m, P) {
  const n = INV_SHRINE.length; m.shrineCur = m.shrineCur || 0;
  if (hit('ArrowUp', 'KeyW')) { m.shrineCur = (m.shrineCur + n - 1) % n; return true; }
  if (hit('ArrowDown', 'KeyS')) { m.shrineCur = (m.shrineCur + 1) % n; return true; }
  for (let i = 0; i < n; i++) { const R = invShrineRow(P, i); if (clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; if (m.shrineCur === i) invShrineBuy(game, INV_SHRINE[i]); else m.shrineCur = i; return true; } }
  if (hit('Enter', 'Space', 'KeyJ')) { invShrineBuy(game, INV_SHRINE[m.shrineCur]); return true; }
  return false;
}
function invShrineBuy(game, I) {
  const pr = game.profile, PP = invPr(pr), have = PP.seals || 0;
  if (I.once && I.once(pr)) { game.toast(`You already have the ${I.name}`, '#c9c1a8'); return; }
  if (have < I.cost) { game.toast(`${I.name} costs ${I.cost} seals: you have ${have}`, '#ff9a7a'); return; }
  let said = `Bought ${I.name}`;
  if (I.id === 'frame') { PP.emberTok = (PP.emberTok || 0) + 1; said = 'An Ember Frame: put it on a card at its FRAME page (K)'; }
  else if (I.id === 'back') { pr.backOwn = [...(pr.backOwn || []), 'ember']; pr.backSkin = 'ember'; said = 'Every card back now wears Ember'; }
  else if (I.id === 'wall') { invWallJoin(); if (!Array.isArray(pr.wallpapers)) pr.wallpapers = []; pr.wallpapers.push(INV_WALL.id); said = 'Blood Moon Wallpaper: choose it at your house\'s wardrobe'; }
  else if (I.id === 'shard') {
    const c = typeof lvCard === 'function' && lvCard(pr); if (!c || !c.hl) { game.toast('Put a level card in your level slot first', '#ff9a7a'); return; }
    const H = c.hl; H.k = (H.k || 0) + 100; while (H.k >= HSOUL.need(H.lv || 1)) { H.k -= HSOUL.need(H.lv || 1); H.lv = (H.lv || 1) + 1; c.tier = hsoulTier(H.lv); if (typeof hsoulLevelUp === 'function') hsoulLevelUp(game, game.world, c); }
  }
  else if (I.id === 'coins') { for (let k = 0; k < 3; k++) pickCoin(game); }
  else if (I.id === 'gold') pr.gold = (pr.gold || 0) + 2000;
  PP.seals = have - I.cost;
  invSound('seal'); game.toast(`${said} (${PP.seals} seals left)`, '#ff8a5a'); game.save();
}
// the FRAME page (soulframes.js): Ember is paid with an Ember Frame token if you have one, else 12 seals; the Ember back with 20
// seals. The Souls colours are untouched.
{
  const rows = skinRows;
  skinRows = (pr, c) => rows(pr, c).map(R => {
    if (R.id !== 'ember' || R.on || R.own) return R;
    const PP = invPr(pr);
    return Object.assign({}, R, { right: R.k === 'frame' ? (PP.emberTok ? '1 TOKEN' : `${INV_EMBER.cost} SEALS`) : `${INV_EMBER.back} SEALS` });
  });
  const act = skinAct;
  skinAct = (game, m, c, R) => {
    if (!R || R.id !== 'ember' || R.on || R.own) return act(game, m, c, R);
    const pr = game.profile, PP = invPr(pr), have = PP.seals || 0;
    if (R.k === 'frame') {
      if (PP.emberTok) PP.emberTok--;
      else if (have >= INV_EMBER.cost) PP.seals = have - INV_EMBER.cost;
      else { game.toast(`Ember is bought with invasion seals: ${INV_EMBER.cost} (you have ${have}), or a token from the Seal Shrine`, '#ff9a7a'); return; }
      c.skinOwn = [...(c.skinOwn || []), 'ember']; c.skin = 'ember';
      game.toast(`${cardName(c)} now wears Ember`, INV_EMBER.col);
    } else {
      if (have < INV_EMBER.back) { game.toast(`The Ember back costs ${INV_EMBER.back} invasion seals (you have ${have})`, '#ff9a7a'); return; }
      PP.seals = have - INV_EMBER.back; pr.backOwn = [...(pr.backOwn || []), 'ember']; pr.backSkin = 'ember';
      game.toast('Every card back now wears Ember', INV_EMBER.col);
    }
    if (m && m.skin) { m.skin.ask = null; m.skin.fx = performance.now(); }
    invSound('seal'); game.save();
  };
}

// the pieces of the picture, made once: the night forest (the real Wilds, drawn by the game at night with nobody about), the
// sky circle, the beam, the ground circle and the falling hunter (your own hero's shape, black, rimmed red, red-eyed)
let INV_ART = null, INV_EDGE = null;
// the night under the pact: the very spot where you stand, drawn by the game at night with nobody about, then darkened and
// given dark edges. Your hero is placed where they really are, right of the panel, and the hunter lands beside them (A.heroX,
// A.heroY, A.sx, A.gy). Until 2026-12-04 it was always the Wilds west of Hearthvale; the user: "the area that the pact
// happens in doesnt make sense it takes me to a differnt map and does pact not where im at"; option A picked, BUILD IT.
function invArtBg(game, A) {
  const W = A.W, H = A.H, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if (!A.bg) A.bg = mk(W, H);
  { const g0 = A.bg.getContext('2d'); g0.setTransform(1, 0, 0, 1, 0, 0); g0.globalCompositeOperation = 'source-over'; g0.fillStyle = '#000'; g0.fillRect(0, 0, W, H); }
  const keepCtx = ctx, pr = game.profile, keepClock = pr.clock, ow = game.world, pl = ow && ow.player;
  A.heroX = Math.round(VW * INVP.hero.x); A.heroY = INVP.hero.y;
  try {
    if (!pl) throw new Error('no world');
    // (the camera puts your hero at INVP.spot on the page, beside the panel; at the map's left edge it may look past it (that
    // darkness is behind the panel), but never past the right, top or bottom, so the hunter always lands on real ground; a
    // room's own fitted view is kept)
    const Z = ow.zoom || ZOOM, b = ow.bounds, vw = VW / Z, vh = VH / Z;
    let cam = ow.interior ? cameraFor(ow, pl) : null;
    // (a room's view moves right when your hero would stand at the panel's edge, as at a dojo's door)
    if (cam && (pl.x - cam.x) * Z < INVP.panel.x + INVP.panel.w + 30) cam = { x: Math.round(cam.x - (VW * INVP.spot.x - (pl.x - cam.x) * Z) / Z), y: cam.y };
    if (!cam) {
      const cy = pl.y - INVP.spot.y / Z;
      cam = { x: Math.round(Math.min(pl.x - (VW * INVP.spot.x) / Z, b.x1 - vw)), y: Math.round(b.y1 - b.y0 < vh ? (b.y0 + b.y1 - vh) / 2 : clamp(cy, b.y0, b.y1 - vh)) };
    }
    A.heroX = Math.round((pl.x - cam.x) * Z); A.heroY = Math.round((pl.y - cam.y) * Z);
    const keepA = ow.actors, keepAn = ow.animals, keepD = ow.drops, keepR = drawRadar;
    ow.actors = []; ow.animals = []; ow.drops = []; drawRadar = () => {};
    pr.clock = 0.78 * DAY.len;
    try { ctx = A.bg.getContext('2d'); resetView(); drawWorld(ow, cam, ow.bg, performance.now()); }
    finally { ctx = keepCtx; ow.actors = keepA; ow.animals = keepAn; ow.drops = keepD; drawRadar = keepR; pr.clock = keepClock; }
  } catch (e) { const g = A.bg.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c1020'; g.fillRect(0, 0, W, H); }
  // the hunter lands on your hero's row, to their right (to their left when the right is too near the screen's edge)
  A.gy = Math.max(INVP.sky.y + 90, Math.min(VH - 30, A.heroY));
  A.sx = A.heroX + INVP.gap <= VW - 50 ? A.heroX + INVP.gap : A.heroX - INVP.gap;
  {
    const g = A.bg.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#34305a'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,2,12,0.24)'; g.fillRect(0, 0, W, H);
    // (the dithered dark edges are made once, as pixels in one go, and kept: painted a pixel at a time on every redraw they were
    // most of the page's freeze on a phone, lag report HF5FUT, 2026-12-02)
    if (!INV_EDGE || INV_EDGE.width !== VW || INV_EDGE.height !== VH) {
      INV_EDGE = mk(VW, VH); const l = INV_EDGE.getContext('2d'), D = l.createImageData(VW, VH), px = D.data;
      for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
        const dx = (x - VW / 2) / (VW / 2), dy = (y - VH / 2) / (VH / 2), d = Math.sqrt(dx * dx + dy * dy), lvl = Math.max(0, Math.min(16, Math.floor((d - 0.62) * 22)));
        if (BY4[y & 3][x & 3] < lvl) { const i = (y * VW + x) * 4; px[i] = 3; px[i + 1] = 1; px[i + 2] = 6; px[i + 3] = 255; }
      }
      l.putImageData(D, 0, 0);
    }
    g.imageSmoothingEnabled = false; g.drawImage(INV_EDGE, 0, 0, W, H);
  }
}
function invArt(game, redo) {
  if (INV_ART && INV_ART.W === cv.width && INV_ART.H === cv.height && !redo) return INV_ART;
  if (INV_ART && redo) { invArtBg(game, INV_ART); return INV_ART; }
  const W = cv.width, H = cv.height, R = W / VW, A = { W, H, R };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  invArtBg(game, A);
  const keepCtx = ctx, ow = game.world && game.world.overworld ? game.world : game.outside && game.outside.overworld ? game.outside : null;
  // the dark red glow behind the sky circle (logical pixels, 200 x 70; the circle itself is the Layer's, drawn live since
  // 2026-12-04, in drawInvPact)
  A.sky = mk(200, 70);
  {
    const l = A.sky.getContext('2d'), cx = 100, cy = 35, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -30; y <= 30; y++) for (let x = -96; x <= 96; x++) { const d = (x * x) / 9216 + (y * y) / 900; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#6a0c1c'); }
  }
  // the beam (logical pixels, 80 wide, from the circle to the ground)
  const beamH = INVP.ground - INVP.sky.y; A.beam = mk(80, beamH);
  {
    const l = A.beam.getContext('2d');
    for (let y = 0; y < beamH; y++) { const t = y / beamH, wd = 38 * (1 - t) + 9 * t; for (let k = Math.round(-wd); k <= Math.round(wd); k++) { const core = Math.abs(k) < wd * 0.35; if (BY4[y & 3][(40 + k) & 3] < (core ? 6 : 3)) { l.fillStyle = core ? '#e83a3a' : '#a01422'; l.fillRect(40 + k, y, 1, 1); } } }
    for (let i = 0; i < 26; i++) { l.fillStyle = '#ffb08a'; l.fillRect(40 + ((i * 29) % 50) - 25, 12 + ((i * 37) % (beamH - 20)), 1, 1); }
  }
  // the dark red glow under the ground circle (logical pixels, 170 x 80; its circle is the Layer's too)
  A.ground = mk(170, 80);
  {
    const l = A.ground.getContext('2d'), cx = 85, cy = 40, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -34; y <= 34; y++) for (let x = -80; x <= 80; x++) { const d = (x * x) / 6400 + (y * y) / 1156; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#8a1420'); }
  }
  // the hunter: your own hero drawn once, then turned to a black shape with a red rim
  try {
    const p = (game.world && game.world.player) || (ow && ow.player);
    if (p) {
      // (LAG REPORT 5ZJ98E, 2026-12-04: drawn on a box round the hero, INVP.silBox logical px, not the whole screen: reading back and
      // scanning the full screen's 1.4 million pixels for the shape was ~35 ms on a PC and most of the page's 965 ms on the phone)
      const BX = INVP.silBox, BW = Math.ceil(BX.w * R), BH = Math.ceil(BX.h * R);
      const oc = mk(BW, BH), o = oc.getContext('2d'), cam = { x: p.x - BX.w / 2, y: p.y - BX.foot };
      ctx = o; ctx.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
      // (invuln 0: a hero still blinking after a respawn is drawn as nothing half the time, which left no hunter, 2026-12-04)
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 2, hat: null, shine: 0, invBless: 0, anim: 'idle', t: 0, driving: null, riding: null, dead: false, alpha: 1, invuln: 0 });
      try { drawActor(c, 0); } finally { ctx = keepCtx; }
      o.setTransform(1, 0, 0, 1, 0, 0);
      const d = o.getImageData(0, 0, BW, BH).data; let x0 = BW, y0 = BH, x1 = 0, y1 = 0;
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) if (d[(y * BW + x) * 4 + 3] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 > x0) {
        const rr = Math.max(1, Math.round(R)), sw = x1 - x0 + 1 + rr * 2, sh = y1 - y0 + 1 + rr * 2;
        const body = mk(sw, sh), b = body.getContext('2d'); b.drawImage(oc, x0, y0, sw - rr * 2, sh - rr * 2, rr, rr, sw - rr * 2, sh - rr * 2);
        const blk = mk(sw, sh), k = blk.getContext('2d'); k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#030204'; k.fillRect(0, 0, sw, sh);
        const red = mk(sw, sh), r2 = red.getContext('2d'); r2.drawImage(body, 0, 0); r2.globalCompositeOperation = 'source-in'; r2.fillStyle = '#ff3a2e'; r2.fillRect(0, 0, sw, sh);
        const S = mk(sw, sh), s = S.getContext('2d'); for (const [ax, ay] of [[-rr, 0], [rr, 0], [0, -rr], [0, rr]]) s.drawImage(red, ax, ay); s.drawImage(blk, 0, 0);
        A.sil = S; A.silEye = { x: sw / 2, y: rr + (y1 - y0) * 0.22 };
      }
    }
  } catch (e) { ctx = keepCtx; }
  INV_ART = A; return A;
}
function drawInvPact(game, m, now) {
  // (the picture is kept between openings: the forest is drawn twice at most, the second time after the ground has finished
  // building, 0.6 s in; it was redrawn six times on every opening, the rest of HF5FUT's freeze)
  // (made again when the hero's look changed: the falling hunter is their shape)
  const lookKey = `${game.profile.cls}|${JSON.stringify(game.profile.look || {})}`;
  if (INV_ART && INV_ART.lookKey && INV_ART.lookKey !== lookKey) INV_ART = null;
  // (the picture is where you stand, so it is made again on every opening: at the start and once more at 0.6 s)
  if (!m.placed) { m.placed = true; m.fresh = true; if (INV_ART) invArt(game, true); }
  { const A1 = invArt(game); if (!A1.lookKey) { A1.lookKey = lookKey; m.fresh = true; } }
  if (m.fresh && !m.redrawn && m.t > 600) { m.redrawn = true; invArt(game, true); }
  const A = invArt(game), W = A.W, H = A.H, R = A.R, t = m.t, g = ctx;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.globalAlpha = Math.min(1, t / INVP.show); g.drawImage(A.bg, 0, 0); g.globalAlpha = 1;
  const sx = A.sx != null ? A.sx : Math.round(VW * INVP.sky.x), sy = INVP.sky.y, gy = A.gy != null ? A.gy : INVP.ground;
  // the Gate of the Gods rises, its chains snap, it opens and the hands reach out (invgate.js, 2026-12-05, the user: "Yes, the gate";
  // the sky circle, the beam and the falling hunter were drawn here before)
  try { invgPactBack(A, t, now, sx, gy); } catch (err) {}
  // your hero, small and lit, watching
  try {
    const p = game.world && game.world.player;
    if (p) {
      const hx = A.heroX != null ? A.heroX : Math.round(VW * INVP.hero.x), hy2 = A.heroY != null ? A.heroY : INVP.hero.y;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      for (let y = -24; y <= 24; y++) for (let x = -34; x <= 34; x++) { const d = (x * x) / 1156 + (y * y) / 576; if (d < 1 && BY4[(hy2 + y) & 3][(hx + x) & 3] < Math.floor((1 - d) * 5)) { g.fillStyle = '#ffe2a0'; g.fillRect((hx + x) * R, (hy2 - 6 + y) * R, Math.ceil(R), Math.ceil(R)); } }
      g.restore();
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 1, driving: null, riding: null });
      ctx.save(); ctx.setTransform(R, 0, 0, R, (hx - p.x) * R, (hy2 - p.y) * R); drawActor(c, now); ctx.restore();
    }
  } catch (e) {}
  // the hunter walks out of the gate, the hands clinging to them (invgate.js)
  try { invgPactFront(A, t, now, sx, gy); } catch (err) {}
  g.restore();
  // the pact itself
  const k = Math.max(0, Math.min(1, (t - INVP.panelIn) / 600)); if (k <= 0) return;
  if (m.rec) { ctx.save(); ctx.globalAlpha = k; drawInvRecords(game, m, now, INVP.panel); ctx.restore(); return; }
  const P = INVP.panel, pr = game.profile, PP = invPr(pr);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(8,3,6,0.9)'; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = '#6e0f12'; ctx.lineWidth = 1.5; rrect(ctx, P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,74,58,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, P.x + 3, P.y + 3, P.w - 6, P.h - 6, 3); ctx.stroke();
  const cx = P.x + P.w / 2;
  text('PACT OF THE GODS', cx, P.y + 18, '#ff4a3a', 13);
  // (2026-12-04, the user found words overlapping on a phone: at Large text the "next at 10" note ran over the count and the
  // last line was wider than the page. Each bar's note now has its own line under it, the long line wraps, and the lines sit a
  // little closer to make room.)
  const lines = [['Something has noticed you.', '#e8d8d0'], ['Others walk this land with red in their eyes.', '#e8d8d0'], ['Open your world, and they will come for you.', '#e8d8d0'], ['', ''], ['Survive 100 invasions, or claim 100 victories', '#ffe2c0'], ['by invading others, and the Gods will bless you.', '#ffe2c0']];
  lines.forEach(([s, c], i) => { if (s) text(s, cx, P.y + 36 + i * 11, c, 8); });
  const bar = (y, label, n, col, dark, key) => {
    text(label, P.x + 22, y, '#d8c8c0', 7.5, 'left'); text(`${Math.min(n, INV.goal)} / ${INV.goal}`, P.x + P.w - 22, y, col, 7.5, 'right');
    ctx.fillStyle = dark; ctx.fillRect(P.x + 22, y + 6, P.w - 44, 4); ctx.fillStyle = col; ctx.fillRect(P.x + 22, y + 6, Math.round((P.w - 44) * Math.min(1, n / INV.goal)), 4);
    // (the milestones: a notch at 10, 25, 50 and 75, lit once reached, and the next one named beside the label)
    for (const M of INV_MILES) { const x = Math.round(P.x + 22 + (P.w - 44) * M.n / INV.goal), got = n >= M.n; ctx.fillStyle = '#0a0204'; ctx.fillRect(x - 2, y + 4, 5, 8); ctx.fillStyle = got ? col : '#6a5a58'; ctx.fillRect(x - 1, y + 5, 3, 6); ctx.fillStyle = got ? '#fff3c0' : '#9a8a88'; ctx.fillRect(x, y + 6, 1, 1); }
    const nx = INV_MILES.find(M => n < M.n);
    if (nx) text(`next at ${nx.n}: ${INV_MILE_NAMES[key][INV_MILES.indexOf(nx)]}, ${nx.seals} seals`, P.x + P.w - 22, y + 17, key === 's' ? '#b8a080' : '#b88a80', 7, 'right');
  };
  bar(P.y + 108, 'Invasions survived', PP.survived || 0, '#ffd76a', '#3a2e1a', 's');
  bar(P.y + 136, 'Victories as an invader', PP.wins || 0, '#ff8a7a', '#3a1e1e', 'i');
  text('The whole land is your battlefield. Travel and doors', cx, P.y + 167, '#c9a8a0', 7);
  text('are sealed while a rival hunts you. Nobody loses items.', cx, P.y + 176, '#c9a8a0', 7);
  const MS = INV_MODES[m.cur] || INV_MODES[0];
  wrap(MS.id === 'on' && !invServer() ? 'No game server: only the Fallen Champions can come for now.' : MS.say, P.w - 24, 7.5).slice(0, 2).forEach((l, i, L) => text(l, cx, P.y + 189 + i * 9 - (L.length - 1) * 4, MS.col, 7.5));
  wrap('Your choice holds until the pact returns, in 2 to 4 days of adventure.', P.w - 24, 7).slice(0, 2).forEach((l, i) => text(l, cx, P.y + 201 + i * 9, '#a89890', 7));
  invPactBtns().forEach((B, i) => {
    const on = m.cur === i, M = B.M;
    ctx.fillStyle = on ? M.fill : '#140608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? M.edge : '#5a3a3a'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(M.name, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? M.ink : '#b8a8a8', 8.5);
  });
  // (on a touch screen the keys mean nothing, and their keycaps crowded the RECORDS hint: the buttons are tapped instead)
  if ((typeof TOUCH === 'object' && TOUCH.on)) text('Tap a choice · tap RECORDS for your records', cx, P.y + P.h - 8, '#8a7a78', 7);
  else text('Y: online · O: offline · N or Esc: not today', cx - 18, P.y + P.h - 8, '#8a7a78', 7);
  invRecBtn(P, m.recHot, k);
  ctx.restore();
}
// (joining by link, a co-op friend or an invader: the title's join check runs before anything else on the title, so no title
// wrapper that returns early (the event banner's open window, the save slots) can keep a joining player waiting there)
{ const ut = MAIN_MENU_UPDATE.title; MAIN_MENU_UPDATE.title = (g, m2, d) => { if (typeof netGuestBoot === 'function' && netParams().get('join') && netGuestBoot(g)) return; if (invBackBoot(g)) return; return ut(g, m2, d); }; }
// BACK FROM A HUNT (2026-12-04): an invader's page comes home as index.html?invback=1 and goes straight into their own ADVENTURE
// (it used to stop at the title), with the background search still on. Waits, like a join, until the start-up is done.
function invBackBoot(g) {
  if (g.invBackDone || netParams().get('invback') !== '1') return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!g.world || g.scene !== 'title') return true;
  g.invBackDone = true;
  try { history.replaceState(null, '', 'index.html'); } catch (e) {}
  if (!g.saved) return false;
  g.profile = g.saved; g.closeMenu(); g.goAdventure();
  return true;
}
MAIN_MENU_UPDATE.invpact = (g, m2, d) => updateInvPact(g, m2, d);
MAIN_MENU_DRAW.invpact = (g, m2, t) => drawInvPact(g, m2, t);
// the pact is asked every time you go into ADVENTURE (from Lv 10, never as someone's guest; offline only champions come)
{
  const ga = GAME.goAdventure;
  GAME.goAdventure = function (...a) {
    const r = ga.apply(this, a);
    try {
      const pr = this.profile, N = this.net;
      if (pr && (pr.lv || 1) >= INV.minLv && !(N && N.role === 'guest') && !this.inv) {
        // (the first time it asks; after that the saved choice is put back quietly and the page waits for its 2-4 in-game days)
        const P = invPr(pr);
        if (!P.mode) this.invPactDue = performance.now();
        else if (P.mode !== 'none') invSetMode(this, P.mode, true);
      }
    } catch (e) { console.warn('pact', e); }
    return r;
  };
}
// (opened on the first world frame with no other page open: a welcome letter or a login reward goes first)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      invSeekTick(G, dt);
      invAskTick(G, dt);
      invPauseRowSync(G);
      invWallJoin();
      // (never over a hunt, or while a champion's coming is foretold: it waits for the next free moment)
      if (G && G.invPactDue && G.scene === 'world' && !G.menu && !invLive(G) && !G.invOmen) {
        G.invPactDue = 0; if (G.toasts) G.toasts.length = 0; G.openMenu(invPactMenu()); invSound('drone'); return;
      }
    } catch (e) { console.warn('pact', e); }
    const r = uw(dt);
    try { invChampFrame(G, dt); } catch (e) { console.warn('champion', e); }
    return r;
  };
}

// ---------------------------------------------------------------- INVADE (a hub tile, menu type 'invfind')
// (2026-12-04, the user: "i want it to take same amount of size as adventure but it at the bottom". It was a slim red strip;
// now it is a full-width tile under the hub's bottom row, as tall as ADVENTURE, with the hub tiles' frame. Its window shows
// Hearthvale at night (pvp.js HUB_L made the tiers shorter to fit it). Down from the bottom row selects it, up goes back; a click
// or tap anywhere chooses it.)
// (2026-12-05, the user: "the invasion image in the hub doesnt make sense", then, once invaders came through the Gate of the Gods
// (invgate.js), "C, build it": the window shows that gate open, its eleven hands reaching out of the dark and two red eyes in the
// doorway, no hero; the icon is the same door, small and open, eyes inside. It was a red sky circle, beam and ground circle with a
// black hunter of your shape, the old arrival. Mock-ups: tools/art/invasion/hub_tile_gate_mock.js.)
const INV_TILE = () => ({ x: HUB_L.right.x, y: HUB_L.util.y + HUB_L.util.h + HUB_L.gap, w: HUB_L.right.w, h: HUB_L.prim.h });
let INV_HUB_PIC = null;
// the tile's picture, made once (again only when the screen size or the town picture changes): the town darkened to night and
// faded in from the left at screen resolution, a red glow where the gate stands; P.gate is the gate's own canvas (invHubGate)
// (the gate drawn at s of its size, held at gate-clock t: hands out, eyes lit; it stands at P.cx, its spot 10 px below P.gy)
const INV_HUB_GATE = { s: 0.75, t: 4000 };
function invHubPic(game, w, h) {
  const R = cv.width / VW, key = `${w}x${h}@${R}|${HUB_SNAP ? 1 : 0}`;
  if (INV_HUB_PIC && INV_HUB_PIC.key === key) return INV_HUB_PIC;
  const mk = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(a)); c.height = Math.max(1, Math.round(b)); return c; };
  const P = { key, R, w, h, bg: mk(w * R, h * R), gate: mk(w * R, h * R), cx: Math.round(w * 0.6), gy: h - 13 };
  const g = P.bg.getContext('2d'), W = P.bg.width, H = P.bg.height;
  if (HUB_SNAP) {
    const SR = HUB_SNAP.width / VW, sw = Math.min(VW, w * 2), sh = Math.min(VH, h * 2), sx = VW / 2 - sw / 2, sy = Math.min(VH - sh, VH / 2 - sh / 2 + 34);
    g.imageSmoothingEnabled = false; g.drawImage(HUB_SNAP, sx * SR, sy * SR, sw * SR, sh * SR, 0, 0, W, H);
  } else { const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#0a0c1c'); sk.addColorStop(1, '#1c1424'); g.fillStyle = sk; g.fillRect(0, 0, W, H); }
  // (night, the way the pact page darkens the Wilds)
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#34305a'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,2,12,0.12)'; g.fillRect(0, 0, W, H);
  // (a red glow on the ground before the gate)
  { const gx = P.cx * R, gy = P.gy * R, rg = g.createRadialGradient(gx, gy, 2, gx, gy, 46 * R); rg.addColorStop(0, 'rgba(255,60,40,0.4)'); rg.addColorStop(1, 'rgba(255,60,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  // (faded in from the left, so it melts into the tile)
  g.globalCompositeOperation = 'destination-in'; { const fg = g.createLinearGradient(0, 0, 60 * R, 0); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fg; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'source-over';
  INV_HUB_PIC = P;
  return P;
}
// the gate in the tile's window, painted into P.gate each frame (its hands sway): the Gate of the Gods' own drawing (invgate.js
// invgDrawBack/invgDrawFront) held open at INV_HUB_GATE.t, the stone shaded for night as on the Pact page. False until its art loads.
function invHubGate(P, now) {
  if (typeof invgArt !== 'function' || !invgArt()) return false;
  const G = INV_HUB_GATE, g = P.gate.getContext('2d'), keep = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, P.gate.width, P.gate.height);
  ctx = g;
  try {
    g.setTransform(P.R * G.s, 0, 0, P.R * G.s, 0, 0); g.imageSmoothingEnabled = false;
    const D = { phase: 'fall', fallT: G.t, land: { x: Math.round(P.cx / G.s), y: Math.round((P.gy + 10) / G.s) }, shade: INVG.pactShade };
    invgDrawBack(D, now); invgDrawFront(D, null, now);
  } catch (e) { return false; } finally { ctx = keep; }
  return true;
}
// the icon's gate (2026-12-05, the user: "the invade door on the banner doesnt blend wells", "i was talking about the door on the
// left", then "C, build it"): the open door (frame 9) at k screen px per art px, its doorway black, the stone shaded into the tile's
// dark reds and fading out at its foot instead of a flat cut; drawn at sc of that (mock-ups tools/art/invasion/hub_icon_gate_mock.js).
// Made once per screen resolution; null until the gate's art loads.
let INV_ICON_DOOR = null;
function invIconDoor() {
  if (INV_ICON_DOOR && INV_ICON_DOOR.res === RES) return INV_ICON_DOOR;
  const A = typeof invgArt === 'function' && invgArt(); if (!A) return null;
  const k = Math.max(1, Math.round(RES * 0.55)), w = INVG_DW * k, h = INVG_DH * k, c = document.createElement('canvas'); c.width = w; c.height = h;
  const o = c.getContext('2d'); o.imageSmoothingEnabled = false;
  o.fillStyle = INVG.red.blk; for (const [x, y] of A.hole) o.fillRect(x * k, y * k, k, k);
  o.drawImage(A.door[9].c, 0, 0, w, h);
  o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(120,20,30,0.45)'; o.fillRect(0, 0, w, h); o.fillStyle = 'rgba(10,2,8,0.3)'; o.fillRect(0, 0, w, h);
  o.globalCompositeOperation = 'destination-out'; const fg = o.createLinearGradient(0, h * 0.72, 0, h); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); o.fillStyle = fg; o.fillRect(0, 0, w, h);
  return (INV_ICON_DOOR = { res: RES, c, k, sc: 0.72 });
}
// the tile, in the hub tiles' own look (pvp.js hubTile): dark glass, a wash of red from the left, the gold corners, and when
// chosen a lift, a red glow, the light sweep and an Enter cue
function drawInvTile(game, T, on, now) {
  const pr = game.profile, locked = (pr.lv || 1) < INV.minLv, col = INV.col, x = T.x, y = T.y + (on ? -2 : 0), seeking = !!invPr(pr).seek;
  ctx.save();
  ctx.shadowColor = on ? hexA(col, 0.7) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 10 : 4) * RES; ctx.shadowOffsetY = on ? 0 : 1.5 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + T.h); g.addColorStop(0, on ? 'rgba(58,14,18,0.96)' : 'rgba(34,10,13,0.9)'); g.addColorStop(1, on ? 'rgba(26,6,10,0.93)' : 'rgba(10,4,10,0.88)');
  ctx.fillStyle = g; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.restore();
  // the window: Hearthvale at night, the gate open in it, the hands reaching out of the dark, the eyes in the doorway
  const vx = x + T.w * 0.48, vy = y + 4, vw = Math.round(T.w * 0.52 - 4), vh = T.h - 8, P = invHubPic(game, vw, vh);
  ctx.save(); rrect(ctx, vx, vy, vw, vh, 6); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (!on || locked) ctx.globalAlpha = locked ? 0.5 : 0.85;
  ctx.drawImage(P.bg, vx, vy, vw, vh);
  if (invHubGate(P, now)) ctx.drawImage(P.gate, vx, vy, vw, vh);
  ctx.restore();
  // a wash of red from the left, the inner line, the gold corners, the glassy top bevel
  const wg = ctx.createLinearGradient(x, 0, x + T.w * 0.7, 0); wg.addColorStop(0, hexA(col, locked ? 0.05 : on ? 0.22 : 0.12)); wg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wg; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.strokeStyle = on ? hexA(col, 0.9) : locked ? 'rgba(150,140,120,0.3)' : 'rgba(176,36,42,0.6)'; ctx.lineWidth = on ? 1.2 : 0.7; rrect(ctx, x + 2.5, y + 2.5, T.w - 5, T.h - 5, 5); ctx.stroke();
  ctx.save(); if (locked) ctx.globalAlpha = 0.55; if (!hubFrame(x - 3, y - 3, T.w + 6, T.h + 6, 0.62)) { ctx.strokeStyle = goldFrameGrad(y, T.h); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, T.w - 1, T.h - 1, 6); ctx.stroke(); } ctx.restore();
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.10)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, T.w - 8, 7); }
  if (on) {
    ctx.save(); rrect(ctx, x, y, T.w, T.h, 6); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const k = ((now / 1800) % 1.4) - 0.2, sx = x + k * T.w, sg = ctx.createLinearGradient(sx - 34, 0, sx + 34, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,200,180,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x, y, T.w, T.h); ctx.restore();
  }
  // the icon: a ring with the gate in it, open, in the tile's dark reds, red eyes in its dark
  const cx = x + 44, cy = y + T.h / 2, pulse = on ? 0.5 + 0.5 * Math.sin(now / 520) : 0;
  ctx.strokeStyle = hexA(col, locked ? 0.25 : 0.35 + 0.35 * pulse); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = hexA(locked ? '#8a826e' : col, 0.1 + 0.08 * pulse); ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
  ctx.save(); if (locked) ctx.globalAlpha = 0.5;
  { const I = invIconDoor();
    if (I) {
      // (placed on whole screen pixels, clipped to the ring)
      const m = ctx.getTransform(), dw = I.c.width * I.sc / RES, dh = I.c.height * I.sc / RES, top = cy - dh * 0.55;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 21.5, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(I.c, Math.round(m.e + (cx - dw / 2) * m.a), Math.round(m.f + top * m.d), Math.round(I.c.width * I.sc), Math.round(I.c.height * I.sc));
      ctx.restore();
      if (Math.sin(now / 1300) > -0.9) { const ey = Math.round(top + 46 * I.k * I.sc / RES);
        ctx.fillStyle = '#ff3a2e'; ctx.fillRect(cx - 3, ey, 2, 1.2); ctx.fillRect(cx + 1, ey, 2, 1.2); ctx.fillStyle = '#ffd0b0'; ctx.fillRect(cx - 3, ey, 0.8, 1.2); ctx.fillRect(cx + 1, ey, 0.8, 1.2); }
    } else { ctx.fillStyle = '#030204'; ctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 8, 6, 17); ctx.fillStyle = '#ff2a24'; ctx.fillRect(Math.round(cx) - 2, Math.round(cy) - 5, 1, 1); ctx.fillRect(Math.round(cx) + 1, Math.round(cy) - 5, 1, 1); }
  }
  ctx.restore();
  // the title and its line
  if (on && !locked) goldText('INVADE', x + 84 + goldTextW('INVADE', 17) / 2, y + T.h / 2 - 14, 17, { spacing: 2, glow: hexA(col, 0.7) });
  else text('INVADE', x + 84, y + T.h / 2 - 14, locked ? '#8a826e' : '#ff8a7a', 16, 'left');
  const sub = seeking ? `Crossing worlds${'.'.repeat(1 + Math.floor(now / 500) % 3)}` : 'Cross into a hunter\'s world and claim victory';
  hubWrap(sub, 7.5, T.w * 0.48 - 70, 3).forEach((s, i) => text(s, x + 84, y + T.h / 2 + 6 + i * 10, locked ? '#8a826e' : seeking ? '#ff8a7a' : on ? '#ffe0d8' : '#c9a8a0', 7.5, 'left', false));
  if (on && !locked) { const ew = textW('Enter ▶', 8) + 12; ctx.fillStyle = 'rgba(10,4,8,0.75)'; rrect(ctx, x + T.w - 14 - ew, y + T.h - 22, ew, 13, 6.5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 0.7; rrect(ctx, x + T.w - 13.6 - ew, y + T.h - 21.6, ew - 0.8, 12.2, 6); ctx.stroke(); text('Enter ▶', x + T.w - 14 - ew / 2, y + T.h - 15.4, '#ff8a7a', 8); }
  // (below Lv 10: the level plate across the foot, as on the hub's other locked tiles)
  if (locked) {
    const s = `LOCKED · OPENS AT Lv ${INV.minLv}`, sz = 8, tw = textW(s, sz) + 14, ly = y + T.h - 17, lx = x + (T.w - tw) / 2;
    ctx.fillStyle = 'rgba(8,6,14,0.88)'; rrect(ctx, lx, ly, tw, 13, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.4, ly + 0.4, tw - 0.8, 12.2, 6); ctx.stroke();
    text(s, lx + tw / 2, ly + 6.8, '#ffe9a8', sz);
  }
}
{
  const base = updateHub;
  updateHub = (game, m, dt) => {
    try { invSeekTick(game, dt); } catch (e) { console.warn('invade search', e); }
    if (game.invSeek && game.invSeek.go) return;
    const S = INV_TILE();
    if (clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; m.invOn = true; hubChoose(game, 'invade'); return; }
    if (m.invOn) {
      if (hit('ArrowUp', 'KeyW')) { m.invOn = false; return; }
      if (hit('Enter', 'Space', 'KeyJ')) { hubChoose(game, 'invade'); return; }
      if (hit('ArrowDown', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD')) return;
      if (!mouse.click) return;
      m.invOn = false;
    } else if (m.cur >= 0 && HUB_OPTS[m.cur] && HUB_BTN(m.cur).row === HUB_GRID.length - 1 && hit('ArrowDown', 'KeyS')) { m.invOn = true; return; }
    return base(game, m, dt);
  };
}
{
  const base = drawHub;
  drawHub = (game, m, now) => {
    const c = m.cur; if (m.invOn) m.cur = -1;
    let r; try { r = base(game, m, now); } finally { m.cur = c; }
    try { drawInvTile(game, INV_TILE(), !!m.invOn, now); } catch (e) { console.warn('invade tile', e); }
    try { invSeekDraw(game, now); } catch (e) {}
    return r;
  };
}
{
  const hc = hubChoose;
  hubChoose = (game, id) => {
    if (id !== 'invade') return hc(game, id);
    if ((game.profile.lv || 1) < INV.minLv) { game.toast(`Invasions open at Lv ${INV.minLv}`, '#ffb07a'); return; }
    if (!invServer()) { game.openMenu({ type: 'invfind', t: 0, msg: '', state: 'offline' }); return; }
    game.openMenu(invFindMenu(game));
  };
}
// THE INVADE SCREEN (2026-12-04, the user: "remove the face of champion option ... and can have it serching in backround for
// people as you play. Example: player agrees and first person it finds auto joins that world"). It looks once at opening. If no
// world is open it offers HUNT IN THE BACKGROUND: once agreed (pr.pact.seek, kept in the save) the game keeps looking while you
// play (invSeekTick), and the first world it finds takes you in after a 5 s warning you can stay out of (the user chose the
// warning). The FACE A CHAMPION practice hunt is gone: champions only come through the pact.
function invFindMenu(game) { const m = { type: 'invfind', t: 0, msg: '', state: 'look' }; invSearch(game, m); return m; }
function invSearch(game, m) {
  m.state = 'look'; m.msg = ''; m.t = 0;
  invFind(game).then(r => {
    if (game.menu !== m) return;
    m.state = 'found'; m.found = r; m.t = 0;
    invSound('arrive');
  }).catch(() => { if (game.menu !== m) return; m.state = invPr(game.profile).seek ? 'seeking' : 'none'; m.t = 0; });
}
// ask the server for a world (2026-12-07): a found world, or { none, pact, ready } (pact: worlds online with a pact, ready: open
// right now), kept in game.invLook for the status line
// (peek: only look, holding nothing: CROSS BACK's card asks every 2 s whether the invader's world is open yet, invmore.js)
function invFind(game, want, peek) {
  invCid(game.profile);
  const q = 'invfind?lv=' + (game.profile.lv || 1) + (peek ? '' : '&claim=1') + '&sid=' + INV_SID + (want ? '&want=' + encodeURIComponent(want) : '') + invNotMine(game);
  return fetch(srvUrl('net/' + q)).then(r => r.json().catch(() => ({})).then(j => {
    if (r.ok && j && j.room) { if (!peek) game.invLook = { at: performance.now(), pact: null, ready: 1 }; return j; }
    if (want) return Promise.reject(j && j.gone ? 'gone' : 'closed');
    game.invLook = { at: performance.now(), pact: j && j.pact != null ? j.pact : null, ready: (j && j.ready) || 0, place: (j && j.place) || 0, line: (j && j.line) || 0 };
    return Promise.reject(r.status);
  }), e => { game.invLook = { at: performance.now(), err: true }; return Promise.reject(e); });
}
// the line under the clock while you hunt in the background: that it is looking, and what the last look found
function invSeekLine(game) {
  const pr = game && game.profile; if (!pr || !pr.pact || !pr.pact.seek || game.scene !== 'world' || invLive(game)) return '';
  const S = game.invSeek, L = game.invLook;
  if (S && S.go) return '';
  if (!invSeekOk(game)) return '⚔ Invade search paused (a fight, a menu or friends here)';
  if (!L) return '⚔ Crossing worlds…';
  if (L.err) return '⚔ Crossing worlds · the game server is not answering';
  if (L.pact == null) return '⚔ Crossing worlds…';
  if (!L.pact) return '⚔ Crossing worlds · no pact world online yet';
  if (L.ready && L.place > 1) return `⚔ Crossing worlds · ${invOrd(L.place)} in line for ${L.ready} open world${L.ready === 1 ? '' : 's'}`;
  return `⚔ Crossing worlds · ${L.pact} pact world${L.pact === 1 ? '' : 's'} online, none open (indoors or mid-hunt)`;
}
const invOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// (never your own world, when your pact has opened one)
const invNotMine = game => (game.net && game.net.role === 'host' && game.net.room ? '&not=' + game.net.room : '');
// (the records sit in the middle of the INVADE screen)
const INV_FIND_PANEL = () => ({ x: Math.round(VW / 2 - 143), y: 46, w: 286, h: 262 });
function updateInvFind(game, m, dt) {
  m.t += dt;
  if (m.rec) { updateInvRecords(game, m, INV_FIND_PANEL()); return; }
  if (m.state === 'found') {
    if (m.t > 1600 && !m.gone) { m.gone = true; invCross(game, m.found); }
    return;
  }
  const act = id => {
    if (id === 'search') invSearch(game, m);
    else if (id === 'seek') invSeekSet(game, true);
    else if (id === 'stop') { invSeekSet(game, false); m.state = 'none'; }
    else if (id === 'rec') invRecOpen(game, m);
    else game.closeMenu();
  };
  for (const B of invFindBtns(m)) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; act(B.id); return; }
  if (hit('KeyR')) { act('rec'); return; }
  if (hit('Escape')) { act('back'); return; }
  if (m.state === 'none' && hit('Enter', 'Space', 'KeyJ')) { act('seek'); return; }
  if (m.state === 'seeking' && hit('Enter', 'Space', 'KeyJ')) { act('search'); return; }
  if (m.state === 'seeking' && hit('KeyX')) { act('stop'); return; }
}
// the screen's buttons, tappable
function invFindBtns(m) {
  const ids = m.state === 'look' ? ['rec', 'back'] : m.state === 'none' ? ['seek', 'rec', 'back'] : m.state === 'seeking' ? ['search', 'stop', 'rec', 'back'] : ['rec', 'back'];
  const names = { seek: 'CROSS WORLDS', search: 'SEARCH NOW', stop: 'STOP CROSSING', rec: 'RECORDS', back: 'BACK' }, gap = 6;
  const wd = id => Math.max(50, Math.ceil(textW(names[id], 7.5)) + 16);
  const tot = ids.reduce((s, id) => s + wd(id), 0) + gap * (ids.length - 1); let x = Math.round(VW / 2 - tot / 2);
  return ids.map(id => { const w = wd(id), B = { id, name: names[id], x, y: Math.round(VH / 2 + 62), w, h: 18 }; x += w + gap; return B; });
}
function drawInvFind(game, m, now) {
  ctx.fillStyle = 'rgba(4,1,4,0.94)'; ctx.fillRect(0, 0, VW, VH);
  if (m.rec) { drawInvRecords(game, m, now, INV_FIND_PANEL()); return; }
  const cx = VW / 2, cy = VH / 2 - 20;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const pulse = 0.55 + 0.25 * Math.sin(now / 700);
  for (let a = 0; a < Math.PI * 2; a += 0.02) { ctx.fillStyle = `rgba(255,74,58,${pulse})`; ctx.fillRect(Math.round(cx + Math.cos(a + now / 4000) * 46), Math.round(cy + Math.sin(a + now / 4000) * 14), 1, 1); }
  for (let a = 0; a < Math.PI * 2; a += 0.03) { ctx.fillStyle = 'rgba(176,20,30,0.8)'; ctx.fillRect(Math.round(cx + Math.cos(a - now / 3000) * 34), Math.round(cy + Math.sin(a - now / 3000) * 10), 1, 1); }
  ctx.restore();
  text('INVADE', cx, 64, '#ff4a3a', 16);
  const dots = () => { for (let i = 0; i <= Math.floor(now / 400) % 3; i++) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(cx - 4 + i * 4, cy + 52, 2, 2); } };
  if (m.state === 'look') { text('Searching for a world to cross into', cx, cy + 40, '#e8d8d0', 9); dots(); }
  else if (m.state === 'found') { text(`A world has opened: ${m.found.name || 'a hunter'} (Lv ${m.found.lv || '?'})`, cx, cy + 40, '#ffe0d0', 9); text('Crossing over…', cx, cy + 56, '#ff8a7a', 8); }
  else if (m.state === 'offline') text('Invading needs a game server (SETTINGS > GAME SERVER).', cx, cy + 40, '#e8d8d0', 9);
  else if (m.state === 'seeking') { text('Crossing worlds.', cx, cy + 36, '#ffe0d0', 9); text('Keep playing: the first world that opens takes you in, after a 5 s warning.', cx, cy + 50, '#c9a8a0', 7.5); }
  else { text('No world is open to invaders right now.', cx, cy + 36, '#e8d8d0', 9); text('Cross worlds: keep playing, and the first world that opens takes you in.', cx, cy + 50, '#c9a8a0', 7.5); }
  // (2026-12-07, the user: "change it from backround hunt to Finding prey", then "Crossing Worlds": every word of it reads that now)
  // (2026-12-07) what the last look saw: a world only opens while its hunter is out in the Wilds or a town, not indoors or on the hub
  { const L = game.invLook; if ((m.state === 'seeking' || m.state === 'none') && L && L.pact != null) text(L.ready && L.place > 1 ? `You are ${invOrd(L.place)} in line: the hunters before you cross first` : L.pact ? `${L.pact} pact world${L.pact === 1 ? '' : 's'} online now, none open: their hunters are indoors, on the hub or mid-hunt` : 'No pact world online on this server yet', cx, cy + 62, '#e0b0a8', 7); }
  if (m.state !== 'found') {
    for (const B of invFindBtns(m)) {
      const hot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h, main = B.id === 'seek' || (B.id === 'search' && m.state === 'seeking');
      ctx.fillStyle = hot || main ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
      ctx.strokeStyle = hot || main ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = main ? 1 : 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
      text(B.name, B.x + B.w / 2, B.y + 9.5, hot || main ? '#ffffff' : '#e0c8c0', 7.5);
    }
    const touch = typeof TOUCH === 'object' && TOUCH.on;
    const hint = touch ? 'Tap a choice' : m.state === 'look' ? 'R: records · Esc: back' : m.state === 'none' ? 'Enter: cross worlds · R: records · Esc: back' : m.state === 'seeking' ? 'Enter: search now · X: stop crossing · R: records · Esc: back' : 'R: records · Esc: back';
    text(hint, cx, VH / 2 + 92, '#9a8a88', 7);
  }
  text('Win and claim gold, ranked points and invasion seals · lose and you keep everything, and a seal', cx, VH - 22, '#8a7a78', 7);
}
// ---------------------------------------------------------------- HUNTING IN THE BACKGROUND
// While pr.pact.seek is on, the game asks the server for an open world every INV_SEEK.every as you play (the hub, towns and the
// wilds), never mid-hunt, in a boss or Guardian fight, in a menu, while the pact page is due or while co-op friends are in
// your room. The world it finds is held for you on the server (claim=1, 20 s), a banner warns for INV_SEEK.warn, and then you
// cross. Esc or a tap on the banner keeps you here (the search waits INV_SEEK.stay, then goes on). The search stays on until
// you stop it on the INVADE screen; after the hunt you come straight back into your own ADVENTURE (?invback=1).
// (2026-12-07, the user: "When you pick online is the hunt actively trying to find a world thats online non stop": it asked every
// 12 s; now every 5 s, the first ask 3 s after you start)
// (2026-12-07, the line on the server, first come first served: every 2 s, so you keep your place and cross soon after a world opens)
const INV_SEEK = { every: 2000, first: 1500, warn: 5000, stay: 90000 };
function invSeekSet(game, on) {
  const P = invPr(game.profile); P.seek = !!on; game.save();
  game.invSeek = { t: INV_SEEK.first, busy: false, go: null };
  if (on) { game.closeMenu(); invSound('seal'); game.toast('Crossing worlds: keep playing. The first world that opens takes you in', INV.col); }
  else game.toast('You stopped crossing worlds', '#c9a8a0');
}
function invSeekOk(game) {
  const pr = game.profile, N = game.net; if (!pr || (pr.lv || 1) < INV.minLv || !invServer()) return false;
  if (game.invGuest || (N && N.role === 'guest') || netGuestList(game).some(G => !G.inv)) return false;
  if (invLive(game) || game.invOmen || game.invPactDue) return false;
  if (game.scene === 'hub') return !game.menu || game.menu.type === 'hub';
  if (game.scene !== 'world' || game.menu) return false;
  const w = game.world, p = w && w.player; if (!p || p.dead || w.event) return false;
  return !w.actors.some(a => a !== p && !a.dead && (a.boss || a.guardian || a.lord || a.storyFinal || a.shadowSelf) && Math.hypot(a.x - p.x, a.y - p.y) < INV.champ.bossGap);
}
function invCross(game, found) {
  try { game.save(); } catch (e) {}
  try { if (game.inv) invShut(game); } catch (e) {}
  location.href = `index.html?join=${found.room}&seed=${found.seed}&inv=1`;
}
// (below the area name and clock at the top of the world)
const INV_SEEK_BANNER = () => ({ x: Math.round(VW / 2 - 130), y: 50, w: 260, h: 40 });
function invSeekTick(game, dt) {
  if (!game || !game.profile) return;
  const P = invPr(game.profile), S = game.invSeek || (game.invSeek = { t: INV_SEEK.first, busy: false, go: null });
  if (S.go) {
    if (!P.seek || !invSeekOk(game)) { S.go = null; S.t = INV_SEEK.every; game.toast('The way closed before you crossed. The search goes on', '#ffb07a'); return; }
    const B = INV_SEEK_BANNER();
    if (hit('Escape') || clicked(B.x, B.y, B.w, B.h)) {
      consume('Escape'); mouse.click = false; S.go = null; S.t = INV_SEEK.stay;
      game.toast('You stay in your world. The search goes on in a while', '#c9a8a0'); return;
    }
    S.go.t -= dt;
    if (S.go.t <= 0 && !S.go.gone) { S.go.gone = true; invCross(game, S.go.found); }
    return;
  }
  if (!P.seek || !invSeekOk(game)) return;
  if ((S.t -= dt) > 0 || S.busy) return;
  S.t = INV_SEEK.every; S.busy = true;
  invFind(game).then(r => {
    S.busy = false;
    if (!r || !r.room || !P.seek || !invSeekOk(game) || game.invSeek !== S) return;
    S.go = { found: r, t: INV_SEEK.warn }; invSound('arrive');
  }).catch(() => { S.busy = false; });
}
// the warning banner, at the top of the screen: who, and the count
function invSeekDraw(game, now) {
  const S = game && game.invSeek, G = S && S.go; if (!G) return;
  const B = INV_SEEK_BANNER(), n = Math.max(1, Math.ceil(G.t / 1000)), f = G.found;
  resetView(); ctx.save();
  ctx.fillStyle = 'rgba(10,2,4,0.94)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = Math.sin(now / 250) > 0 ? '#ff5a4a' : 'rgba(255,74,58,0.6)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  goldText('A WORLD HAS OPENED', B.x + B.w / 2, B.y + 10, 9, { spacing: 1, glow: 'rgba(255,74,58,0.7)' });
  text(`${f.name || 'A hunter'} (Lv ${f.lv || '?'}) · crossing in ${n}`, B.x + B.w / 2, B.y + 22, '#ffe0d8', 8);
  text(typeof TOUCH === 'object' && TOUCH.on ? 'Tap here to stay' : 'Esc or click here: stay', B.x + B.w / 2, B.y + 32, '#c9a8a0', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.invfind = (g, m2, d) => updateInvFind(g, m2, d);
MAIN_MENU_DRAW.invfind = (g, m2, t) => drawInvFind(g, m2, t);
// ---------------------------------------------------------------- in the world: the circle and beam, the HUD, the radar, the halo
// THE ARRIVAL (2026-12-04, BUILD IT): the red sky circle, its dotted beam and the ground circle, the two circles drawn as the
// Layer's own ground circle (effects.js drawGroundCircle: runes, a seven-point star and nodes, slowly turning) in blood reds.
// The user first disliked the plain red rings ("lets use the Layer but make it evil"); a whole Blood Layer arrival (column,
// aura, upright circle) was built, then they said "the original was fine i just wanted the top and bottom circle layer
// cirlces", saw that mock-up (tools/art/invasion/mockups/lc_*.png) and said BUILD IT. The beam is the original one.
const INV_RING = { tint: ['#ff2a24', '#b0101e', '#ff6a5a', '#7a0010'], sky: [48, 13], ground: [38, 12], hold: 1500 };
// how strongly the arrival shows (0-1), or null once it is over: in over the fall's first 0.5 s, out over 1.5 s after landing
function invArrivalK(D) {
  if (D.phase === 'fall') return Math.min(1, (D.fallT || 0) / 500);
  if (D.phase === 'fight' && D.t > INV.time - INV_RING.hold) return Math.max(0, (D.t - (INV.time - INV_RING.hold)) / INV_RING.hold);
  return null;
}
// the invader's own body on this screen: the champion or the guest's actor for a host, your own hero for an invader
function invArrivalActor(game, D) { return D.champ || (game.net && game.net.role === 'host') ? invFoeActor(game, D) : game.world && game.world.player; }
// one Layer ground circle in blood reds
function invLayerRing(x, y, rx, ry, now, al) {
  const prev = CIRCLE_TINT; CIRCLE_TINT = INV_RING.tint;
  ctx.save();
  try { drawGroundCircle(ctx, x, y, rx, ry, now, al); } finally { ctx.restore(); CIRCLE_TINT = prev; }
}
// the arrival at the landing spot: the dark disc under the sky circle, the beam, a faint dark pool, then the two circles
function invDrawArrival(D, now) {
  const k = invArrivalK(D); if (k == null || !D.land) return;
  const x = D.land.x, gy = D.land.y, sy = gy - INV.fallZ - 22, al = Math.max(0.15, k);
  ctx.save(); ctx.globalAlpha = al;
  for (let yy = -14; yy <= 14; yy++) for (let xx = -50; xx <= 50; xx++) { const d = (xx * xx) / 2500 + (yy * yy) / 196; if (d < 1 && BY4[(Math.round(sy) + yy) & 3][(x + xx) & 3] < Math.floor((1 - d) * 7)) { ctx.fillStyle = '#6a0c1c'; ctx.fillRect(Math.round(x + xx), Math.round(sy + yy), 1, 1); } }
  for (let yy = Math.round(sy) + 4; yy < gy; yy++) { const t = (yy - sy) / (gy - sy), wd = 24 * (1 - t) + 8 * t; for (let xx = Math.round(-wd); xx <= Math.round(wd); xx++) { const core = Math.abs(xx) < wd * 0.35; if (BY4[yy & 3][(x + xx) & 3] < (core ? 7 : 3)) { ctx.fillStyle = core ? '#ff4a3a' : '#b01828'; ctx.fillRect(Math.round(x + xx), yy, 1, 1); } } }
  // (the pool keeps the ground circle red on bright sand)
  ctx.globalAlpha = 0.35 * al; ctx.fillStyle = '#3a0008'; ctx.beginPath(); ctx.ellipse(x, gy, INV_RING.ground[0] + 2, INV_RING.ground[1] + 1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  invLayerRing(x, sy, INV_RING.sky[0], INV_RING.sky[1], now, al);
  invLayerRing(x, gy, INV_RING.ground[0], INV_RING.ground[1], now, al);
}
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    if (invArrivalK(D) == null) return;
    try { invDrawArrival(D, now); } catch (e) {}
    // (the arrival is drawn after the world's actors, so the beam and circles covered the invader: it is drawn again on top)
    // (the title above a hero is queued on w.lateDraw by drawActor: the second drawing's copy is dropped, or it showed twice)
    const L = game.world && game.world.lateDraw, n = L ? L.length : 0;
    try { const a = invArrivalActor(game, D); if (a && !a.remove && !a.dead) drawActor(a, now); } catch (e) {}
    if (L && game.world.lateDraw === L) L.length = n; else if (!L && game.world) game.world.lateDraw = null;
  };
}
// the small round red wax seal (the Seal Shrine, the spoils): a darker rim and a pale pair of crossed blades
function invSealIcon(x, y) {
  x = Math.round(x); y = Math.round(y);
  for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const d = xx * xx + yy * yy; if (d <= 17) { ctx.fillStyle = d >= 11 ? '#6a0a10' : (xx + yy < -2 ? '#e0383a' : '#b0141e'); ctx.fillRect(x + xx, y + yy, 1, 1); } }
  ctx.fillStyle = '#ffd0b0'; for (let i = -2; i <= 2; i++) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x - i, y + i, 1, 1); }
}
// the HUD's PACT mark (2026-12-04): a tiny pact scroll, its wooden rods top and bottom, ink lines, and a wax seal hanging below
function invPactScroll(x, y, seal) {
  x = Math.round(x); y = Math.round(y);
  const p = (xx, yy, c) => { ctx.fillStyle = c; ctx.fillRect(x + xx, y + yy, 1, 1); };
  ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 3, y - 4, 7, 7);
  ctx.fillStyle = '#b89a70'; ctx.fillRect(x - 4, y - 5, 9, 1); ctx.fillRect(x - 4, y + 3, 9, 1);
  p(-5, -5, '#8a6a40'); p(5, -5, '#8a6a40'); p(-5, 3, '#8a6a40'); p(5, 3, '#8a6a40');
  ctx.fillStyle = '#a08868'; ctx.fillRect(x - 2, y - 3, 5, 1); ctx.fillRect(x - 2, y - 1, 4, 1); ctx.fillRect(x - 2, y + 1, 5, 1);
  p(2, 4, seal); p(1, 5, seal); p(2, 5, seal); p(3, 5, seal); p(2, 6, '#3a0610');
  ctx.globalAlpha = 0.4; p(1, 5, '#ffffff'); ctx.globalAlpha = 1;
}
// the HUD's HUNT mark (2026-12-04): the pact page's sky circle in little, with three pale lights going round and a beam down
function invHuntRing(x, y, t) {
  x = Math.round(x); y = Math.round(y);
  const p = (xx, yy, c) => { ctx.fillStyle = c; ctx.fillRect(xx, yy, 1, 1); };
  for (let a = 0; a < Math.PI * 2; a += 0.05) p(Math.round(x + Math.cos(a) * 4.5), Math.round(y + Math.sin(a) * 2), '#ff4a3a');
  for (let k = 0; k < 3; k++) { const a = t + k * 2.09; p(Math.round(x + Math.cos(a) * 4.5), Math.round(y + Math.sin(a) * 2), '#ffd0a0'); }
  p(x, y - 4, '#ff8a7a'); p(x, y - 3, '#ff4a3a'); p(x, y - 1, '#c0141e');
}
// THE SPOILS (2026-12-02): the hunt's end, with what you were given (game.invSpoils, set by invPay / invLoserSeal)
function invDrawSpoils(game, D, me) {
  const won = (D.winner === 'h') === (me === 'h'), S = game.invSpoils && performance.now() - game.invSpoils.at < INV.end + 3000 ? game.invSpoils : null;
  const extra = S ? [S.first && S.won ? ['first win today: seals doubled', '#ff8a7a'] : null, S.gear ? [`the champion dropped ${S.gear}`, '#ffd27a'] : null, S.mile ? [S.mile, '#e0b0ff'] : null].filter(Boolean) : [];
  const x = VW / 2, h = (S ? 40 : 26) + extra.length * 10, y = VH - 78 - h, w = 240;
  ctx.fillStyle = '#0a0306'; rrect(ctx, x - w / 2, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,74,58,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - w / 2 + 0.4, y + 0.4, w - 0.8, h - 0.8, 4); ctx.stroke();
  text(won ? (me === 'h' ? 'YOU SURVIVED' : 'VICTORY CLAIMED') : (me === 'h' ? 'YOU WERE BEATEN' : 'YOUR INVASION FAILED'), x, y + 10, won ? '#ffd76a' : '#ff8a7a', 10);
  text(D.why || '', x, y + 21, '#c9b0a8', 7);
  if (!S) return;
  ctx.fillStyle = 'rgba(255,74,58,0.25)'; ctx.fillRect(Math.round(x - w / 2 + 12), Math.round(y + 27), w - 24, 1);
  const ry = Math.round(y + 35);
  if (S.won) {
    // (gold: a little round coin; ranked points: a violet gem; seals: the wax seal)
    const cx0 = Math.round(x - 84);
    ctx.fillStyle = '#7a4a08'; ctx.fillRect(cx0 - 3, ry - 2, 7, 5); ctx.fillRect(cx0 - 2, ry - 3, 5, 7); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx0 - 2, ry - 2, 5, 5); ctx.fillStyle = '#fff3c0'; ctx.fillRect(cx0 - 1, ry - 2, 1, 1);
    text(`+${S.gold} G`, cx0 + 7, ry, '#ffe9a8', 8, 'left');
    const gx = Math.round(x - 22); ctx.fillStyle = '#3a1e5a'; for (let i = -3; i <= 3; i++) ctx.fillRect(gx - (3 - Math.abs(i)), ry + i, (3 - Math.abs(i)) * 2 + 1, 1); ctx.fillStyle = '#c8a0ff'; for (let i = -2; i <= 2; i++) ctx.fillRect(gx - (2 - Math.abs(i)), ry + i, (2 - Math.abs(i)) * 2 + 1, 1);
    text(`+${S.rp} RP`, gx + 7, ry, '#e0c8ff', 8, 'left');
    invSealIcon(x + 34, ry); text(`+${S.seals} seal${S.seals > 1 ? 's' : ''}`, x + 41, ry, '#ffb0a0', 8, 'left');
  } else { invSealIcon(x - 52, ry); text(`+${S.seals} seal for standing up to them`, x - 45, ry, '#ffb0a0', 8, 'left'); }
  extra.forEach(([s, c], i) => text(s, x, ry + 11 + i * 10, c, 7));
}
// the place the other one stands in, as the HUD names areas (journey.js areaLabel), or '' when there is none to name
function invWhere(game) {
  try {
    const f = invFoe(game), w = game.world; if (!f || !w || !w.overworld || typeof areaLabel !== 'function') return '';
    const R = REGIONS[regionIndexAt(f.x)]; const s = R ? areaLabel(R) : ''; return typeof s === 'string' ? s : '';
  } catch (e) { return ''; }
}
// the opponent: who they are on this screen
function invFoe(game) {
  const D = invLive(game), w = game.world; if (!D || !w) return null;
  if (D.champ || game.net.role === 'host') return invFoeActor(game, D);
  return w.actors.find(a => a.netWho === 'h' && !a.remove) || null;
}
{
  const base = drawNetDuelHud;
  drawNetDuelHud = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    const me = D.champ || game.net.role === 'host' ? 'h' : 'i', mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const x = VW / 2, y = VH - 92, w = 220;
    if (D.phase === 'over') { invDrawSpoils(game, D, me); return; }
    // (in the fight the panel has a third line: where the other one is, or the reconnect countdown, 2026-12-03)
    const ph = D.phase === 'fight' ? 38 : 28;
    ctx.fillStyle = 'rgba(10,3,6,0.82)'; rrect(ctx, x - w / 2, y - 9, w, ph, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,74,58,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - w / 2 + 0.4, y - 8.6, w - 0.8, ph - 0.8, 4); ctx.stroke();
    if (D.phase === 'fall') { text(D.ilv ? `${D.name} IS COMING…` : 'A RIVAL IS COMING…', x, y + 5, '#ff8a7a', 9); return; }
    if (D.phase === 'over') {
      const won = (D.winner === 'h') === (me === 'h');
      text(won ? (me === 'h' ? 'YOU SURVIVED' : 'VICTORY CLAIMED') : (me === 'h' ? 'YOU WERE BEATEN' : 'YOUR INVASION FAILED'), x, y + 1, won ? '#ffd76a' : '#ff8a7a', 10);
      text(D.why || '', x, y + 12, '#c9b0a8', 7);
      return;
    }
    text(`${D.host}`, x - w / 2 + 8, y - 1, '#ffd76a', 7.5, 'left'); text(`${D.name}`, x + w / 2 - 8, y - 1, '#ff8a7a', 7.5, 'right');
    const held = D.pause || (me === 'i' && game.invQuiet);
    text(mm(Math.max(0, Math.ceil(D.t / 1000))), x, y - 1, held ? '#9a8a88' : D.t < 30000 ? '#ff6a5a' : '#ffe9d8', 9);
    const tot = D.dmg.h + D.dmg.i, bw = w - 16, hw = tot > 0 ? Math.round(bw * D.dmg.h / tot) : Math.round(bw / 2);
    ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - w / 2 + 8, y + 8, bw, 4);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - w / 2 + 8, y + 8, hw, 4); ctx.fillStyle = '#e83a3a'; ctx.fillRect(x - w / 2 + 8 + hw, y + 8, bw - hw, 4);
    text(`damage ${D.dmg.h}`, x - w / 2 + 8, y + 16, '#d8c8b0', 7, 'left'); text(`${D.dmg.i} damage`, x + w / 2 - 8, y + 16, '#d8b0a8', 7, 'right');
    // (the third line: a reconnect countdown first, else where the other one is)
    const blink = Math.sin(now / 300) > 0 ? '#ffb07a' : '#ffd8b0';
    if (me === 'i' && game.invQuiet) text(`Reconnecting to ${D.host}'s world · ${game.invQuiet} s`, x, y + 25, blink, 7.5);
    else if (D.pause) text(me === 'h' ? `${D.name} lost the connection · waiting ${D.pause} s` : `The hunt waits for your connection · ${D.pause} s`, x, y + 25, blink, 7.5);
    else { const at = invWhere(game); if (at) text(me === 'i' ? `your prey is in ${at}` : `${D.name} is in ${at}`, x, y + 25, '#ffb0a0', 7.5); }
  };
}
// with no network (main.js draws the duel ring and panel only online), a champion's hunt is drawn from these two
{
  const base = drawDoorHints;
  drawDoorHints = (w, now) => {
    const r = base(w, now), G = window.GAME;
    try {
      if (G && !G.net && G.invChamp && G.world === w) drawNetDuelRing(G, now);
    } catch (e) {}
    return r;
  };
}
// the omen: the world (not the HUD) darkens to a dim red, a slow breath, over the 5 s before a champion falls. Laid on after
// the day and night shading, which is drawn over the world just before the HUD.
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME, O = G && G.invOmen;
    try {
      if (O && G.world === w) {
        const k = Math.min(1, O.t / 1200) * (0.8 + 0.2 * Math.sin(now / 420));
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(26,2,10,${(0.32 * k).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
      }
      // (the arrival at night: the night's veil dims everything under it, so the circles, the beam and the invader are drawn
      // again over it (drawNetDuelRing draws the invader too), lit in their own red; only for the ~4 s the arrival lasts)
      const D = G && G.world === w && invLive(G), nk = D && invArrivalK(D) != null && typeof nightK === 'function' ? nightK(G.profile) : 0;
      if (nk > 0.01 && D.land) {
        const Z = w.zoom || ZOOM;
        ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); ctx.globalAlpha = Math.min(1, nk * 1.1);
        try { drawNetDuelRing(G, now); } finally { ctx.restore(); }
      }
    } catch (e) {}
    return r;
  };
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => {
    const r = base(game, now);
    try {
      if (game && game.scene === 'world') {
        const D = invLive(game);
        if (D && D.champ && !game.net) drawNetDuelHud(game, now);
        invGodDraw(game, now);
      }
    } catch (e) {}
    return r;
  };
}
// THE HUNT ARROW (2026-12-03, the user: "the invader should be shown where the person they are hunting are"): whoever you face
// (a champion, the invader, or for an invader the host they hunt) gets a big red arrow at the screen's edge when out of sight,
// with their name and the distance on a dark plate (readable, 7.5 px). It replaces the small friend arrow (netparty.js) for them.
function invHuntArrow(game, D, now) {
  const w = game.world, p = w && w.player, f = invFoe(game); if (!f || !p || D.phase !== 'fight') return;
  if (D.world && w !== D.world) return;
  const z = w.zoom || ZOOM, dx = (f.x - p.x) * z, dy = (f.y - (f.z || 0) - p.y) * z;
  if (Math.abs(dx) < VW / 2 - 16 && Math.abs(dy) < VH / 2 - 16) return;
  const k = Math.min((VW / 2 - 26) / Math.max(1, Math.abs(dx)), (VH / 2 - 44) / Math.max(1, Math.abs(dy))), x = VW / 2 + dx * k, y = VH / 2 + dy * k, ang = Math.atan2(dy, dx);
  const pulse = Math.sin(now / 300) > 0 ? 1.5 : 0;
  resetView(); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang);
  ctx.fillStyle = '#1a0204'; ctx.beginPath(); ctx.moveTo(13 + pulse, 0); ctx.lineTo(-8, -10); ctx.lineTo(-4, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INV.col; ctx.beginPath(); ctx.moveTo(10 + pulse, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  const me = D.champ || (game.net && game.net.role === 'host') ? 'h' : 'i', who = me === 'h' ? D.name : D.host;
  const s = `${who} · ${Math.round(Math.hypot(f.x - p.x, f.y - p.y) / T)} m`, tw = textW(s, 7.5) + 10;
  const lx = Math.round(Math.max(tw / 2 + 4, Math.min(VW - tw / 2 - 4, x - Math.cos(ang) * 34))), ly = Math.round(Math.max(10, Math.min(VH - 10, y - Math.sin(ang) * 18)));
  ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, lx - tw / 2, ly - 6, tw, 12, 3); ctx.fill();
  text(s, lx, ly, '#ffb0a0', 7.5);
}
// (drawn after the Spirit Cannon's words, the last thing over every world screen, so the side buttons and panels never hide it)
{
  const base = drawCannonWords;
  drawCannonWords = (w, now, ...rest) => {
    const r = base(w, now, ...rest), G = window.GAME;
    try { const D = G && G.scene === 'world' && !G.menu && invLive(G); if (D) invHuntArrow(G, D, now); } catch (e) {}
    try { if (G && G.scene === 'world' && !G.menu) invSeekDraw(G, now); } catch (e) {}
    return r;
  };
}
// (netparty.js's friend arrow leaves the one you hunt, or who hunts you, to the hunt arrow)
{
  const base = drawNetPartyArrows;
  drawNetPartyArrows = (game, w, now, cam) => {
    const D = invLive(game), f = D && D.phase !== 'over' ? invFoe(game) : null, i = f && w && w.actors ? w.actors.indexOf(f) : -1;
    if (i < 0) return base(game, w, now, cam);
    w.actors.splice(i, 1);
    try { return base(game, w, now, cam); } finally { w.actors.splice(i, 0, f); }
  };
}
// THE GOD OF WAR's strip: above the hunt timer, fading in and out over 5 s
function invGodDraw(game, now) {
  const L = game.invGodLine; if (!L) return;
  // (its 5 s count only while it can be seen: a page opened over the world holds it back)
  const step = Math.max(0, Math.min(100, now - (L.last ?? now))); L.last = now;
  if (game.menu) return;
  const t = L.t = (L.t || 0) + step; if (t > 5000) { game.invGodLine = null; return; }
  // (above the spoils panel once the hunt is over, above the hunt's own panel before)
  const Dl = invLive(game), a = Math.min(1, t / 400, (5000 - t) / 500), x = VW / 2, y = Dl && Dl.phase === 'over' ? VH - 176 : VH - 130, wd = Math.max(240, Math.min(VW - 40, textW(L.s, 7.5) + 70));
  resetView(); ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,2,4,0.92)'; rrect(ctx, x - wd / 2, y - 12, wd, 32, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,74,58,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, x - wd / 2 + 0.5, y - 11.5, wd - 1, 31, 4); ctx.stroke();
  // (two crossed blades, the God of War's mark)
  const ix = Math.round(x - wd / 2 + 16), iy = Math.round(y + 4);
  ctx.fillStyle = INV.col; for (let i = -5; i <= 5; i++) { ctx.fillRect(ix + i, iy + i, 1, 1); ctx.fillRect(ix - i, iy + i, 1, 1); }
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(ix - 6, iy - 6, 2, 2); ctx.fillRect(ix + 5, iy - 6, 2, 2);
  goldText('THE GOD OF WAR', x + 8, y - 2, 9, { spacing: 1, glow: 'rgba(255,74,58,0.7)' });
  text(L.s, x + 8, y + 11, '#ffe9d8', 7.5);
  ctx.restore();
}
// the champion's red eyes (looking down or to the side; none from behind)
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    const r = base(a, now, opts);
    if (a && a.invChampId && !a.dead && (a.alpha == null || a.alpha > 0.3)) {
      try {
        const d = a.dir, hy = Math.round(a.y - (a.z || 0) - (a.h || 30) * INV_EYE.k), hx = Math.round(a.x), sx = d === 1 ? 1 : d === 3 ? -1 : 0;
        if (d !== 0) {
          // (each eye: two red pixels with a pale hot one at its heart, as the pact page's hunter has)
          const eye = ex => { ctx.fillStyle = '#ff2a24'; ctx.fillRect(ex, hy, 2, 1); ctx.fillStyle = '#ffd0b0'; ctx.fillRect(ex + (ex < hx ? 1 : 0), hy, 1, 1); };
          if (sx) eye(hx + sx * INV_EYE.side - (sx < 0 ? 1 : 0));
          else { eye(hx - INV_EYE.gap - 1); eye(hx + INV_EYE.gap - 1); }
        }
      } catch (e) {}
    }
    return r;
  };
}
const INV_EYE = { k: 0.55, gap: 3, side: 3 };
// THE RED EVIL AURA (2026-12-04, the user: the offline invaders "didnt have red evil aura"). Every invader wears it, the God of
// War's champions and living hunters alike: a dark red pool at the feet, dithered like the pact's rune circles (no smooth
// gradient), with embers and wisps of dark smoke rising round the body. Drawn behind the hero, outside the champion's ember
// filter so it stays red, in place of the hero's own chosen aura while they hunt. A living invader also gets the thin red rim
// the champions have. On the invader's own screen their hero wears it too (game.invGuest).
const INV_AURA = { rx: 15, ry: 5, motes: 12, rise: 34, period: 1150, rim: 'drop-shadow(0 0 2px #ff2a1a)' };
const invAuraOn = a => {
  if (!a || a.kind !== 'player' || a.dead || a.driving || (a.alpha != null && a.alpha < 0.3)) return false;
  if (a.invader || a.invChampId) return true;
  const G = window.GAME; return !!(G && G.invGuest && G.world && a === G.world.player && !(G.invRes && G.invRes.none));
};
function invEvilAura(a, now) {
  const x = Math.round(a.x), gy = Math.round(a.y), y = Math.round(a.y - (a.z || 0)), A = INV_AURA, br = 0.5 + 0.5 * Math.sin(now / 420);
  ctx.save(); ctx.filter = 'none'; ctx.globalAlpha = a.alpha ?? 1;
  // the pool at the feet: dense and bright red at the heart, sparse dark red at the rim, breathing
  for (let yy = -5; yy <= 5; yy++) for (let xx = -A.rx; xx <= A.rx; xx++) {
    const d = (xx * xx) / (A.rx * A.rx) + (yy * yy) / (A.ry * A.ry); if (d >= 1) continue;
    if (BY4[(gy + yy) & 3][(x + xx) & 3] < Math.floor((1 - d) * (11 + 4 * br)) + 1) { ctx.fillStyle = d < 0.25 ? '#ff3a2a' : d < 0.6 ? '#c0141e' : '#6a0a14'; ctx.fillRect(x + xx, gy + yy, 1, 1); }
  }
  // the glow: the game's own aura (as a hero's chosen aura is drawn, world.js drawAura), in blood red, twice over for strength
  if (typeof drawAura === 'function') { drawAura(a.x, a.y, '#ff2a1a', now); drawAura(a.x, a.y, '#b0101a', now + 600); }
  // embers and smoke rising round the body: hot at the bottom, dark smoke as they climb, gone at the top
  for (let i = 0; i < A.motes; i++) {
    const k = ((now / A.period) + i / A.motes) % 1, side = i % 2 ? 1 : -1, sx = Math.round(x + side * (5 + 3 * Math.sin(i * 2.1 + now / 500)) + Math.sin(k * 6 + i) * 1.5), sy = Math.round(y - 2 - k * A.rise);
    ctx.globalAlpha = (a.alpha ?? 1) * Math.sin(k * Math.PI);
    if (k < 0.45) { ctx.fillStyle = i % 3 ? '#ff4a3a' : '#ffb070'; ctx.fillRect(sx, sy, 1, i % 3 ? 2 : 1); }
    else { ctx.fillStyle = '#2a0408'; ctx.fillRect(sx, sy, 2, 1); ctx.fillStyle = '#6a0c14'; ctx.fillRect(sx, sy - 1, 1, 1); }
  }
  ctx.restore();
}
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    if (!invAuraOn(a)) return base(a, now, opts);
    try { invEvilAura(a, now || performance.now()); } catch (e) {}
    // (their own chosen aura steps aside while they hunt)
    const B = a.banks, keep = B && B.aura; if (keep) B.aura = null;
    try { return base(a, now, opts); } finally { if (keep) B.aura = keep; }
  };
}
// (the thin red rim, for a living invader: the champions already have it in their ember look)
{
  const af = actorFilter;
  actorFilter = a => { const f = af(a); return f === 'none' && invAuraOn(a) && !a.invChampId ? INV_AURA.rim : f; };
}
// the pact's mark beside your health while your world is open
{
  const base = drawHUD;
  drawHUD = (a, slot, now, ...rest) => {
    const r = base(a, slot, now, ...rest), game = window.GAME;
    try {
      if (slot === 0 && game && game.inv && a === (game.world && game.world.player) && !game.menu) {
        const x = 186, y = 9, lit = !!invLive(game);
        // (2026-12-04, the user found the old red bar ugly and picked the pact scroll: a little parchment with a wax seal hanging
        // from it. The seal is red online, bright while a hunt is on, violet offline.)
        ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, x - 2, y - 3, 40, 14, 3); ctx.fill();
        invPactScroll(x + 5, y + 3, lit ? '#ff4a3a' : game.inv.offline ? '#9a4ae0' : '#c0141e');
        text('PACT', x + 24, y + 4, lit ? '#ff8a7a' : game.inv.offline ? '#d8b0ff' : '#d88a80', 7);
      }
      // (hunting in the background: a small HUNT mark under PACT. 2026-12-04, the user's pick: the pact page's sky circle in
      // little, its lights going round while the search runs.)
      if (slot === 0 && game && game.profile && invPr(game.profile).seek && !game.invGuest && a === (game.world && game.world.player) && !game.menu) {
        const x = 186, y = game.inv ? 25 : 9;
        ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, x - 2, y - 3, 40, 14, 3); ctx.fill();
        invHuntRing(x + 4, y + 4, performance.now() / 400);
        text('CROSS', x + 24, y + 4, '#ff8a7a', 7);
      }
    } catch (e) {}
    return r;
  };
}
{
  const base = drawRadar;
  drawRadar = (world, now) => {
    const r = base(world, now);
    try {
      const G = window.GAME, D = invLive(G); if (!D || D.phase === 'over' || G.world !== world || G.menu || (typeof SET !== 'undefined' && SET.radar === false)) return r;
      const f = invFoe(G), p = world.player; if (!f || !p || !world.overworld) return r;
      const { x: cx, y: cy } = RADAR.at(), RR = RADAR.r, k = RR / RADAR.range;
      let dx = (f.x - p.x) * k, dy = (f.y - p.y) * k; const d = Math.hypot(dx, dy); if (d > RR - 4) { dx *= (RR - 4) / d; dy *= (RR - 4) / d; }
      resetView(); const s = 3 + (Math.sin(now / 500) > 0 ? 1 : 0);
      ctx.fillStyle = '#1a0204'; ctx.fillRect(Math.round(cx + dx - s / 2 - 1), Math.round(cy + dy - s / 2 - 1), s + 2, s + 2);
      ctx.fillStyle = INV.col; ctx.fillRect(Math.round(cx + dx - s / 2), Math.round(cy + dy - s / 2), s, s);
    } catch (e) {}
    return r;
  };
}
// THE GODS' BLESSING: a gold halo over the hero (seen by everyone online: the halo comes from the hero's own save) and +5% stats
{
  const base = makePlayerActor;
  makePlayerActor = (pr, ...rest) => { const a = base(pr, ...rest); try { const b = invBlessed(pr); if (b) a.invBless = b; } catch (e) {} return a; };
}
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const st = base(pr, ...rest);
    if (st && invBlessed(pr)) { for (const k of ['hp', 'mp', 'atk', 'def']) if (typeof st[k] === 'number') st[k] = Math.round(st[k] * 1.05); }
    return st;
  };
}
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    const r = base(a, now, opts);
    if (a && a.invBless && a.kind === 'player' && !a.dead && !a.driving) {
      try {
        const n = a.invBless, hx = Math.round(a.x), hy = Math.round(a.y - (a.z || 0) - (a.h || 30) - 1);
        for (let i = 0; i < n; i++) {
          const rx = 7 - i, ry = 2.2, oy = hy - i * 4;
          ctx.fillStyle = 'rgba(40,24,0,0.55)';
          for (let t = 0; t < 40; t++) { const ang = t / 40 * Math.PI * 2; ctx.fillRect(Math.round(hx + Math.cos(ang) * rx), Math.round(oy + Math.sin(ang) * ry) + 1, 1, 1); }
          for (let t = 0; t < 40; t++) { const ang = t / 40 * Math.PI * 2, sh = (Math.sin(ang * 2 + now / 700) + 1) / 2; ctx.fillStyle = sh > 0.75 ? '#fff3c0' : sh > 0.35 ? '#ffd23f' : '#c8961e'; ctx.fillRect(Math.round(hx + Math.cos(ang) * rx), Math.round(oy + Math.sin(ang) * ry), 1, 1); }
        }
      } catch (e) {}
    }
    return r;
  };
}
// the blessed card: a gold rim and a small star on its face
{
  const base = drawCardFront;
  drawCardFront = (c, x, y, w, h, ...rest) => {
    const r = base(c, x, y, w, h, ...rest);
    if (c && c.godBless) { try { ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.fillStyle = '#fff3c0'; ctx.fillRect(Math.round(x + w - 5), Math.round(y + 3), 2, 2); ctx.restore(); } catch (e) {} }
    return r;
  };
}
// the two MYTHIC titles
{
  const add = (id, name, how, prog) => { if (TITLE_BY[id]) return; const t = { id, name, tier: 5, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; };
  add('godsurvivor', 'God-Blessed Survivor', 'Survive 100 invasions (the Pact of the Gods)', pr => [invPr(pr).survived || 0, INV.goal]);
  add('godinvader', 'God-Blessed Invader', 'Claim 100 victories as an invader', pr => [invPr(pr).wins || 0, INV.goal]);
  TITLE_PASSIVES.godsurvivor = ['hide', 'regen', 'barrier', 'last', 'brutal', 'crit'];
  TITLE_PASSIVES.godinvader = ['brutal', 'crit', 'vamp', 'swift', 'frenzy', 'unstop'];
  // the milestone titles on the way (2026-12-02): 10 / 25 / 50 / 75 survived, and the same claimed as an invader
  INV_MILES.forEach((M, i) => {
    add(`invs${M.n}`, INV_MILE_NAMES.s[i], `Survive ${M.n} invasions (the Pact of the Gods)`, pr => [invPr(pr).survived || 0, M.n]);
    add(`invi${M.n}`, INV_MILE_NAMES.i[i], `Claim ${M.n} victories as an invader`, pr => [invPr(pr).wins || 0, M.n]);
    TITLE_BY[`invs${M.n}`].tier = M.tier; TITLE_BY[`invi${M.n}`].tier = M.tier;
    // (like the other titles, each carries passives: one more at each step, from the blessing titles' own lists)
    TITLE_PASSIVES[`invs${M.n}`] = ['regen', 'barrier', 'last', 'hide'].slice(0, i + 1);
    TITLE_PASSIVES[`invi${M.n}`] = ['brutal', 'crit', 'vamp', 'swift'].slice(0, i + 1);
  });
}

// ---------------------------------------------------------------- sound: a low drone, a heartbeat, the landing thud (Web Audio,
// quiet, through the effects bus like every other effect)
function invSound(kind) {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime, out = A.fx;
    const tone = (f0, f1, dur, vol, type, at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + Math.min(0.08, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    };
    const beat = at => { tone(70, 48, 0.18, 0.22, 'sine', at); tone(62, 44, 0.16, 0.16, 'sine', at + 0.24); };
    if (kind === 'drone') { tone(55, 52, 4.2, 0.07, 'sawtooth'); tone(82, 79, 4.2, 0.04, 'sine'); beat(1.2); beat(2.2); beat(3.2); }
    else if (kind === 'arrive') { tone(220, 110, 1.4, 0.05, 'triangle'); beat(0.3); beat(1.1); }
    else if (kind === 'land') { tone(90, 38, 0.5, 0.25, 'sine'); tone(140, 60, 0.3, 0.06, 'triangle', 0.02); }
    else if (kind === 'seal') { tone(110, 55, 1.2, 0.08, 'sawtooth'); beat(0.4); }
    else if (kind === 'win') { tone(392, 392, 0.5, 0.06, 'triangle'); tone(523, 523, 0.7, 0.05, 'triangle', 0.18); }
    else if (kind === 'lose') { tone(196, 98, 1.0, 0.06, 'triangle'); }
  } catch (e) {}
}

;
//# sourceMappingURL=zch_23.js.map
