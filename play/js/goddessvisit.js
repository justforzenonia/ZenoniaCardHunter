'use strict';
// THE GODDESSES' CARDS AND THEIR DAILY BLESSING (2026-11-30, the user: "Goddess cards arnt at the travel points" and "Give people
// more of a reason to visit the goddess", then BUILD IT).
//   6 Every travel point floated the plain card back. Now its card is the goddess's own: her picture on a card washed in her colour
//     with a gold rim (safepoints.js drawWaystone's face, travelpoints.js). And the first time you speak to each goddess she gives
//     you her card (Seraphine's, the goddess art's own card, nz081), at the rank of her lands: twelve to collect along the road.
//   7 The only reason to come back was paying for her gifts. Now the first goddess you speak to each day gives her blessing for
//     free: you are healed in full and her favour gives +10% EXP until the day ends; and every different goddess you visit that day
//     (up to three) gives 1 summon coin. Her screen shows what today's visits have given.
// Saved: pr.gdCards = { stop key: 1 } (her card given), pr.gdDay = { day, seen: [stop keys] } (today's visits).
const GDV = { card: 'nz081', favour: 0.1, coins: 1, coinMax: 3 };
const gdvToday = pr => { const d = dayNo(); if (!pr.gdDay || pr.gdDay.day !== d) pr.gdDay = { day: d, seen: [] }; return pr.gdDay; };
const gdvTotal = w => (w && typeof midStones === 'function' ? midStones(w).length : 10);
const gdvFavour = pr => !!(pr && pr.gdDay && pr.gdDay.day === dayNo() && pr.gdDay.seen.length);

// ---------------------------------------------------------------- 6. her card, floating at the travel point
function goddessCardFace(gi, W, H, now, lit) {
  const [r, g, b] = typeof gdHue === 'function' ? gdHue(gi) : [255, 236, 170];
  const bg = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bg.addColorStop(0, `rgb(${Math.round(r * 0.55)},${Math.round(g * 0.45)},${Math.round(b * 0.6)})`); bg.addColorStop(1, `rgb(${Math.round(r * 0.22)},${Math.round(g * 0.16)},${Math.round(b * 0.3)})`);
  ctx.fillStyle = bg; rrect(ctx, -W / 2, -H / 2, W, H, 3); ctx.fill();
  // a soft halo behind her
  const hl = ctx.createRadialGradient(0, -2, 1, 0, -2, W * 0.55); hl.addColorStop(0, `rgba(${r},${g},${b},0.75)`); hl.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = hl; ctx.fillRect(-W / 2, -H / 2, W, H);
  ctx.save(); rrect(ctx, -W / 2 + 2, -H / 2 + 2, W - 4, H - 4, 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (typeof drawGoddessSprite === 'function') drawGoddessSprite(gi, 0, H / 2 - 5, 0.62, now);
  ctx.restore();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, -W / 2 + 0.6, -H / 2 + 0.6, W - 1.2, H - 1.2, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,210,0.6)'; ctx.lineWidth = 0.5; rrect(ctx, -W / 2 + 2.2, -H / 2 + 2.2, W - 4.4, H - 4.4, 2); ctx.stroke();
  // a little gold star at the top
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 1.2 : 2.8; ctx.lineTo(Math.cos(a) * rr, -H / 2 + 4.5 + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------- 6 and 7. speaking to her
function goddessVisit(game, key) {
  const pr = game.profile, w = game.world; if (!pr || !w || !w.overworld) return;
  const S = (typeof midStones === 'function' ? midStones(w) : []).find(q => q.key === key); if (!S) return;
  const G = GODDESSES[S.gi], Z = ZONES[S.z], p = w.player, notes = [];
  // her card, once per goddess
  pr.gdCards = pr.gdCards || {};
  if (!pr.gdCards[key] && SPECIES[GDV.card] && typeof makeCard === 'function') {
    const c = makeCard(GDV.card, Math.min(9, Z.ranks[0] + 1));
    if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
    pr.gdCards[key] = 1;
    notes.push(`her card (rank ${RANKS[c.tier]}) · ${Object.keys(pr.gdCards).length} of ${gdvTotal(w)} goddess cards`);
  }
  // her blessing of the day
  const T = gdvToday(pr);
  if (!T.seen.includes(key)) {
    const first = !T.seen.length; T.seen.push(key);
    if (first) { p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; notes.push(`healed · her favour: +${Math.round(GDV.favour * 100)}% EXP today`); }
    if (T.seen.length <= GDV.coinMax) { pr.coins = (pr.coins || 0) + GDV.coins; notes.push(`+${GDV.coins} summon coin (${T.seen.length}/${GDV.coinMax} goddesses today)`); }
  }
  if (!notes.length) return;
  w.rings.push({ x: S.gx, y: S.gy - 10, r: 30, t: 0, col: '#ffc8e8' }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
  try { if (typeof fgoalChime === 'function') fgoalChime([523, 659, 784]); } catch (e) {}
  game.toast(`${G[0]}’s blessing: ${notes.join(' · ')}`, '#ffc8e8');
  game.save();
}
{ const base = goddessMenu; goddessMenu = key => { const m = base(key); try { if (window.GAME) goddessVisit(GAME, key); } catch (e) { console.warn('goddessvisit', e); } return m; }; }
// her favour: +10% EXP for the rest of the day
{ const base = GAME.gainExp; GAME.gainExp = function (n, ...r) { if (gdvFavour(this.profile) && n > 0) n = Math.round(n * (1 + GDV.favour)); return base.call(this, n, ...r); }; }
// on her screen: what today's visits have given (a plate under TODAY'S GIFTS)
{ const base = drawGoddess; drawGoddess = (game, m, now) => {
  const r = base(game, m, now), pr = game.profile; if (!pr) return r;
  const T = gdvToday(pr), n = T.seen.length, s1 = n ? `Her favour today: +${Math.round(GDV.favour * 100)}% EXP` : 'Her blessing waits for you', s2 = `Goddesses today ${Math.min(n, GDV.coinMax)}/${GDV.coinMax} · cards ${Object.keys(pr.gdCards || {}).length}/${gdvTotal(game.world && game.world.overworld ? game.world : game.outside)}`;
  // (on TODAY'S GIFTS, under the three gifts: on the left it covered her words)
  if (m.tab !== 1) return r;
  const x = gdX0(), w = gdW() - 150, y = GD.y + GD.h - 60;
  ctx.fillStyle = 'rgba(10,6,16,0.82)'; rrect(ctx, x, y, w, 24, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,232,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 23.2, 5); ctx.stroke();
  text(s1, x + w / 2, y + 7.5, '#ffd8ee', 7.5);
  text(s2, x + w / 2, y + 17, '#e8e2cf', 7.5);
  return r;
}; }
