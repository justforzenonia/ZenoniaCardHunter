'use strict';
// A NEW LEVEL CARD SHOWS UP LIKE A PUZZLE PIECE (2026-12-19, the user: "all level cards obtained should show up the same way a puzzle
// piece shows up and that animation"). puzzle.js's pop-up B, the Kirby fly-in, now plays for every level card the moment it is
// yours, however it came (a letter taken out of the mailbox, the gate, the King, the forge, the altar...):
//   the world dims a little; the card pops up in the middle with a soft chime and rests there, bobbing, in twinkles, a small card
//   under it naming it; then it floats in an arc, shrinking, trailing little lights, to the LEVEL SLOT left of the spell bar, and
//   plops into it (a squash, a ring of sparkles, a three-note chime, four for the first level card you ever had).
// If your level slot is empty, the new card is put in it; if another card is there, it stays, and the card under the pop-up says
// so (the new one is on the LEVEL tab).
// It waits as the puzzle piece does (menus, level-ups, banners, the black hole's message, titles, the welcome card), and a puzzle
// piece and a level card never show at once. Cards you already had when this came in are not shown again.
// Saved: pr.lvShown = { theme: time shown }.
const LVR = { col: '#c9a8ff', gold: '#ffe08a', w: 96, h: 145, t: { pop: 380, hold: 1900, fly: 2700, plop: 3050, out: 3600, end: 4000 } };
// every level card the hero holds (cards and storage), by theme
function lvrOwned(pr) {
  const out = new Map();
  for (const c of [...(pr.cards || []), ...((pr.storage || {}).cards || [])]) if (c && c.hl && typeof hsTheme === 'function') { const t = hsTheme(c); if (!out.has(t)) out.set(t, c); }
  return out;
}
function lvrTick(game) {
  const pr = game.profile; if (!pr || game.scene === 'title') return;
  const own = lvrOwned(pr);
  // (the first time: what the hero already holds is counted as shown)
  if (!pr.lvShown) { pr.lvShown = {}; for (const t of own.keys()) pr.lvShown[t] = 1; return; }
  for (const [t, c] of own) if (!pr.lvShown[t]) {
    pr.lvShown[t] = Date.now();
    const first = Object.keys(pr.lvShown).length === 1;
    (game.lvrQ = game.lvrQ || []).push({ theme: t, uid: c.uid, first });
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { lvrTick(game); } catch (e) { console.warn('lvreveal', e); } return r; }; }
// a puzzle piece waits for a level card, and the other way round
{ const pb = puzPopBusy; puzPopBusy = game => pb(game) || !!game.lvrFx; }
function lvrCard(pr, F) { return [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.uid === F.uid) || null; }
function drawLevelReveal(game, now) {
  const pr = game.profile; if (!pr) return;
  let F = game.lvrFx;
  if (!F) {
    if (!game.lvrQ || !game.lvrQ.length || game.puzFx || puzPopBusy(game)) return;
    F = game.lvrFx = { ...game.lvrQ.shift(), t: 0, last0: now };
    const c = lvrCard(pr, F); if (!c) { game.lvrFx = null; return; }
    // (an empty level slot takes it; the slot it flies to is the one on the HUD)
    if (!lvCard(pr) && typeof lvEquip === 'function' && pr.cards.includes(c)) { const toast = game.toast; game.toast = () => {}; try { F.equipped = lvEquip(game, c.uid); } finally { game.toast = toast; } }
    F.heart = F.theme === 'heart' && pr.heartSlot === c.uid; F.inSlot = F.heart || lvCard(pr) === c;   // (the Goddess's Heart has a slot of its own: it flies into you)
    puzChime([784], 0, 0.04);
  }
  if (game.menu || game.scene !== 'world') { F.last0 = now; return; }   // (a menu came up: it waits, hidden, and picks up where it was)
  const c = lvrCard(pr, F); if (!c) { game.lvrFx = null; return; }
  const dt = Math.max(0, Math.min(50, now - F.last0)); F.last0 = now; F.t += dt;
  const T = LVR.t, t = F.t, end = T.end + (F.first ? 800 : 0); if (t > end) { game.lvrFx = null; return; }
  const cx = VW / 2, cy = 120, W = LVR.w, H = LVR.h;
  // where it lands: the level slot on the HUD (LV.hud, lvslot.js). In a town the spell bar is not shown, so the slot itself shows for
  // the moment, where it sits out in the world (2026-12-19, the user: "do 7"; before, it landed on the hints' Tab keycap)
  const fresh = o => o && performance.now() - o.t < 2500, live = F.heart || (typeof LV === 'object' && fresh(LV.hud));
  const hud = F.heart ? lvrHeroAt(game) : live ? LV.hud : lvrSlotAt();
  const sx0 = hud.x + hud.s / 2, sy0 = hud.y + hud.s / 2, small = hud.s / W;
  const fade = Math.min(1, t / 250, (end - t) / 400);
  ctx.save();
  // the world dims a little (cozy: no shake, no flash)
  ctx.fillStyle = `rgba(16,8,4,${0.26 * fade})`; ctx.fillRect(0, 0, VW, VH);
  const draw = (x, y, s, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    // its glow, the card's own violet
    ctx.save(); ctx.shadowColor = LVR.col; ctx.shadowBlur = 10 * (typeof RES === 'number' ? RES : 2); ctx.fillStyle = 'rgba(201,168,255,0.35)'; rrect(ctx, -W / 2, -H / 2, W, H, 5); ctx.fill(); ctx.restore();
    drawHollowCardBig(c, -W / 2, -H / 2, W, H, now); ctx.restore(); };
  // the town's slot: it fades in as the card sets off, holds it after the plop, and fades with the rest
  if (!live) {
    const sa = Math.max(0, Math.min(1, (t - T.hold + 200) / 400, (end - t) / 400));
    if (sa > 0) { ctx.save(); ctx.globalAlpha = sa; lvrSlotDraw(hud, t >= T.plop && F.inSlot ? c : t >= T.fly ? null : (F.inSlot ? null : lvCard(pr)), F.inSlot ? null : lvCard(pr), now); ctx.restore(); }
  }
  if (t < T.fly) {
    // the card: it pops up, rests with a little bob, then floats in an arc to the slot, shrinking
    let x = cx, y = cy, s = Math.max(0.01, puzBack(Math.min(1, t / T.pop))), rot = 0.06;
    if (t >= T.pop && t < T.hold) y += Math.sin((t - T.pop) / 300) * 2;
    else if (t >= T.hold) { const k = puzEase((t - T.hold) / (T.fly - T.hold)); x = cx + (sx0 - cx) * k; y = cy + (sy0 - cy) * k - Math.sin(k * Math.PI) * 46; s = 1 + (small - 1) * k; rot = 0.06 * (1 - k);
      // its trail of little lights
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 14; j++) { const q = Math.max(0, k - j * 0.035); if (q <= 0) break; const tx = cx + (sx0 - cx) * q, ty = cy + (sy0 - cy) * q - Math.sin(q * Math.PI) * 46;
        ctx.globalAlpha = (1 - j / 15) * 0.7; ctx.fillStyle = j % 3 ? LVR.gold : '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 - j * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (t < T.hold + 200) puzTwinkles(cx, cy, 86, 18, LVR.gold, now, Math.min(1, t / 300) * (t > T.hold ? 1 - (t - T.hold) / 200 : 1));
    draw(x, y, s, rot);
  } else if (t < T.plop) {
    // the plop: a squash and a bounce in the slot, and a ring of sparkles
    const u = (t - T.fly) / (T.plop - T.fly), q = Math.sin(u * Math.PI * 2) * (1 - u) * 0.2;
    if (!F.plopped) { F.plopped = true; puzChime(F.first ? [659, 784, 988, 1319] : [659, 784, 988]); }
    ctx.save(); ctx.translate(sx0, sy0); ctx.scale(1 + q, 1 - q); if (typeof lvBlock === 'function') lvBlock(c, -hud.s / 2, -hud.s / 2, hud.s); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; ctx.strokeStyle = LVR.gold; ctx.lineWidth = 1.2 * (1 - u) + 0.3;
    ctx.beginPath(); ctx.ellipse(sx0, sy0, 8 + u * 24, 7 + u * 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    puzTwinkles(sx0, sy0, 14 + u * 18, 8, LVR.gold, now, 1 - u);
  } else if (!F.inSlot) {
    // (another card holds the slot: the new one goes back to the LEVEL tab, a soft fade where it landed)
    const u = Math.min(1, (t - T.plop) / 300); ctx.save(); ctx.globalAlpha = 1 - u; if (typeof lvBlock === 'function') lvBlock(c, hud.x, hud.y, hud.s); ctx.restore();
  }
  // the little card under it: what it is and where it went
  const ca = Math.max(0, Math.min(1, (t - 180) / 300, (T.hold + 300 - t) / 300));
  if (ca > 0) {
    const bw = 220, bx = cx - bw / 2, by = cy + H / 2 + 10, name = (typeof HS_NAMES === 'object' && HS_NAMES[F.theme]) || cardName(c);
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(16,10,6,0.92)'; rrect(ctx, bx, by, bw, 38, 7); ctx.fill(); ctx.strokeStyle = '#d8c0ff'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 37, 7); ctx.stroke();
    text(F.heart ? "THE GODDESS'S HEART" : F.first ? 'YOUR FIRST LEVEL CARD!' : 'A LEVEL CARD!', cx, by + 12, F.heart ? '#ffd8ec' : '#ffe9a8', 12);
    text(F.heart ? 'Always on · see it at Menu: HEART' : F.inSlot ? `${name} · in your level slot (${LV.label})` : `${name} · on your LEVEL tab`, cx, by + 27, '#fff4d8', 8);
    ctx.restore();
  }
  ctx.restore();
}
// where you stand on the screen (the Heart goes to you)
function lvrHeroAt(game) {
  const w = game.world, p = w && w.player, C = w && w.cam, s = 26; if (!p || !C) return { x: VW / 2 - s / 2, y: VH / 2, s };
  const k = VW / (typeof WVW === 'number' ? WVW : VW); return { x: clamp((p.x - C.x) * k, 40, VW - 40) - s / 2, y: clamp((p.y - C.y) * k - 18, 60, VH - 40) - s / 2, s };
}
// the level slot's place out in the world (lvslot.js's drawSpellBar wrap, with the solo bar's centre and height, main.js)
function lvrSlotAt() {
  const s = typeof SLOT === 'number' ? SLOT : 26, cx = VW / 2, gap = 5, side = 30 + 3 * s + 2 * gap;
  return { x: Math.min(cx - side - 10 - s - 8 - ((typeof LV === 'object' && LV.gap) || 8), VW / 2 - 154 - s - 8), y: VH - 44, s };
}
// the slot as the HUD draws it: its frame and key, a card's block (c), or the card already in it (old) under the new one
function lvrSlotDraw(h, c, old, now) {
  const card = c || old;
  try { skillSlot(h.x, h.y, h.s, null, null, now, { key: LV.label }); } catch (e) { ctx.fillStyle = 'rgba(16,10,24,0.85)'; rrect(ctx, h.x, h.y, h.s, h.s, 4); ctx.fill(); }
  if (card && typeof lvBlock === 'function') lvBlock(card, h.x, h.y, h.s);
  ctx.strokeStyle = LV.col; ctx.lineWidth = 1; rrect(ctx, h.x - 1.5, h.y - 1.5, h.s + 3, h.s + 3, 4); ctx.stroke();
  if (!card) text('LEVEL', h.x + h.s / 2, h.y + h.s / 2, 'rgba(200,170,255,0.5)', 5.5);
}
// it draws where the puzzle piece draws (over the world, under menus)
{ const hb = drawHoleBanner; drawHoleBanner = (game, now) => { const r = hb(game, now); try { drawLevelReveal(game, now); } catch (e) { console.warn('level reveal', e); game.lvrFx = null; } return r; }; }
// titles and unlock cards wait for it, as they do for a puzzle piece
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.lvrFx || game.titleFx) return tf(game, now);
  const q = game.titleQ; game.titleQ = null;
  try { return tf(game, now); } finally { game.titleQ = q && game.titleQ ? q.concat(game.titleQ) : q || game.titleQ; }
}; }
{ const uc = drawUnlockCard; drawUnlockCard = (game, now) => (game.lvrFx && !game.unlockCard ? undefined : uc(game, now)); }
