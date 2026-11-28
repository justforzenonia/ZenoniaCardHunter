'use strict';
// J4 (2026-11-27): HERO SLOTS. Up to three heroes on one device (core.js SAVE_SLOT). The title shows the hero of the slot in use
// (CONTINUE plays them); a small HEROES button at the right (H, a click or a tap, or the arrows down to it with keys or a
// gamepad) opens the three slots with each hero's name, class, level and play time. Picking another slot reloads the page into
// it, as IMPORT SAVE does; an empty slot then opens on choosing a new hero. Slot 1 is the save every player already had.
// Each slot has its own backups, app copy and online backup code; the PC's disk copy (saves/slot_<port>.json) is slot 1's only.
const SLOTUI = { btn: { x: VW - 112 - 62, y: 312, w: 124, h: 16 }, box: { w: 400, rowH: 46 }, moving: false };
// what each slot holds: { n, name, cls, lv, ms } or { n, empty } or { n, bad } (a save that could not be read)
function slotRows(game) {
  const out = [];
  for (let n = 1; n <= SAVE_SLOT.n; n++) {
    let p = null, bad = false;
    if (n === SAVE_SLOT.now) p = game.saved;
    else { try { const raw = localStorage.getItem(saveSlotKey(n)); if (raw) { p = JSON.parse(raw); if (!p || !p.lv) { p = null; bad = true; } } } catch (e) { p = null; bad = true; } }
    if (!p) { out.push(bad ? { n, bad: true } : { n, empty: true }); continue; }
    let cn = 'Hero'; try { cn = className(p.cls); } catch (e) {}
    out.push({ n, name: (p.look && p.look.name) || 'Hero', cls: cn, lv: p.lv || 1, ms: p.playMs || 0 });
  }
  return out;
}
function slotsOpen(game, m) { m.slots = true; m.slotRows = slotRows(game); m.slotPick = SAVE_SLOT.now - 1; }
const slotBox = () => { const B = SLOTUI.box, h = 64 + SAVE_SLOT.n * B.rowH; return { x: VW / 2 - B.w / 2, y: VH / 2 - h / 2, w: B.w, h }; };
const slotRowRect = i => { const X = slotBox(); return { x: X.x + 16, y: X.y + 34 + i * SLOTUI.box.rowH, w: X.w - 32, h: SLOTUI.box.rowH - 6 }; };
// into slot n: the save in play is written first, then nothing writes until the page has reloaded into the new slot
function slotSwitch(game, n, fresh) {
  if (SLOTUI.moving) return;
  try { saveFlush(); } catch (e) {}
  let ok = false;
  try { localStorage.setItem(SAVE_SLOT.key, String(n)); ok = localStorage.getItem(SAVE_SLOT.key) === String(n); } catch (e) {}
  if (!ok) { game.toast('The browser would not switch slots', '#ff8a8a'); return; }
  try { sessionStorage.setItem('zch_slotgo', fresh ? 'new' : 'hero'); } catch (e) {}
  SLOTUI.moving = true;
  // (as sfUse does: the hero of this page must not be written over the next one while the page reloads)
  game.save = () => {}; game.heroMoving = true;
  setTimeout(() => location.reload(), 250);
}
function slotPickRow(game, m, i) {
  const R = m.slotRows[i]; if (!R) return;
  if (R.n === SAVE_SLOT.now) { m.slots = false; m.cur = game.saved ? 1 : 0; return; }
  if (R.bad) { game.toast(`Slot ${R.n}'s save could not be read: open it to let the backups put it right`, '#ffd27a'); }
  slotSwitch(game, R.n, !!R.empty);
}
{
  const ut = updateTitle;
  updateTitle = (game, m) => {
    if (m.slots) {
      const k = navInput(), n = m.slotRows.length;
      if (k.back) { m.slots = false; return; }
      if (k.u) m.slotPick = (m.slotPick + n - 1) % n;
      if (k.d) m.slotPick = (m.slotPick + 1) % n;
      for (let i = 0; i < n; i++) { const r = slotRowRect(i); if (clicked(r.x, r.y, r.w, r.h)) { if (m.slotPick === i) k.ok = true; m.slotPick = i; } }
      const X = slotBox(); if (mouse.click && !clicked(X.x, X.y, X.w, X.h)) { m.slots = false; return; }
      if (k.ok) slotPickRow(game, m, m.slotPick);
      return;
    }
    const B = SLOTUI.btn;
    if (!m.diary && !m.prev && !SLOTUI.moving && (hit('KeyH') || clicked(B.x, B.y, B.w, B.h))) { m.cur = 2; slotsOpen(game, m); return; }
    return ut(game, m);
  };
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    if (m.diary || m.prev) return;
    if (!m.slots) {
      const B = SLOTUI.btn, on = m.cur === 2, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
      ctx.save(); ctx.shadowColor = on ? '#ffd25a' : 'rgba(0,0,0,0.7)'; ctx.shadowBlur = (on ? 8 : 3) * RES;
      const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); g.addColorStop(0, on || hov ? '#5a3e1c' : '#3e2819'); g.addColorStop(1, '#140c10');
      ctx.fillStyle = g; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.restore();
      ctx.strokeStyle = on ? '#ffd860' : hov ? '#d8b070' : 'rgba(216,168,80,0.7)'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
      if (on) for (const dx of [-9, B.w + 9]) { ctx.fillStyle = '#ffd25a'; const ax = B.x + dx, ay = B.y + B.h / 2, s = dx < 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(ax, ay - 3); ctx.lineTo(ax + 5 * s, ay); ctx.lineTo(ax, ay + 3); ctx.fill(); }
      text(`H: HEROES · slot ${SAVE_SLOT.now} of ${SAVE_SLOT.n}`, B.x + B.w / 2, B.y + B.h / 2 + 0.4, on ? '#ffe9a8' : '#f0e4c8', 7.5);
      return;
    }
    // the three slots, in the game's iron frame
    ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(0, 0, VW, VH);
    const X = slotBox(); drawIronFrame(X);
    goldTitle('YOUR HEROES', VW / 2, X.y + 18, 12, now);
    m.slotRows.forEach((R, i) => {
      const r = slotRowRect(i), on = i === m.slotPick, cur = R.n === SAVE_SLOT.now;
      drawSlatePage(r, on ? '#5a3e24' : '#3d281a', on ? '#2e1e12' : '#251810');
      if (on) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, r.x + 0.6, r.y + 0.6, r.w - 1.2, r.h - 1.2, 4); ctx.stroke(); }
      text(`SLOT ${R.n}`, r.x + 12, r.y + 12, on ? '#ffe9a8' : '#e8be64', 8, 'left');
      if (cur) text('playing now', r.x + r.w - 12, r.y + 12, '#9fe8b4', 7.5, 'right');
      if (R.empty) { text('Empty', r.x + 12, r.y + 28, '#c8c0b0', 8, 'left'); text('NEW HERO', r.x + r.w - 12, r.y + 28, on ? '#ffe9a8' : '#e8d8b0', 8.5, 'right'); return; }
      if (R.bad) { text('This save could not be read', r.x + 12, r.y + 28, '#ffc46b', 8, 'left'); return; }
      text(`${R.name}`, r.x + 12, r.y + 28, '#fff4e0', 9, 'left');
      text(`${R.cls} · Lv ${R.lv} · ${typeof fmtPlay === 'function' ? fmtPlay(R.ms) : Math.round(R.ms / 60000) + ' min'} played`, r.x + r.w - 12, r.y + 28, '#e8e2cf', 7.5, 'right');
    });
    text('↑↓ choose · Enter: play this slot · Esc: back', VW / 2, X.y + X.h - 13, '#d8cfb8', 7.5);
  };
}
