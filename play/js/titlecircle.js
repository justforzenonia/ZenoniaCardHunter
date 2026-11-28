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
