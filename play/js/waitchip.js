'use strict';
// THE CALENDAR WAITS ON THE HUD (G10, batch 5, 2026-11-27; the user said "begin"): two level cards come only with real time,
// the Holy Goddess (her letter, a calendar month after the journey began) and the Moonwatch Warden (the weekly raid challenge
// cleared in 8 different weeks). Until now only the Soul Altar showed how far along they were. While such a wait is running,
// a small calm chip sits under the right-hand trackers ("✧ Holy Goddess · 12 days", "☾ Moonwatch 3/8 weeks"); a click or tap
// opens the Soul Altar on that card, and Esc there comes straight back to the world.
// It waits for SEASON & DAILY (Lv 6) like the daily contracts, so a brand-new hero's screen stays clear. Nothing is saved.
const WCHIP = { col: '#c9a8ff', h: 13, gapBelow: 5, rect: null, at: 0 };
function wchipLines(pr) {
  if (!pr || typeof soulAltarPaths !== 'function' || (typeof unlocked === 'function' && !unlocked(pr, 'season'))) return [];
  const own = t => typeof hsOwned === 'function' && hsOwned(pr, t), mk = pr.mailKeys || {}, out = [];
  if (pr.hsStart && !own('holy') && !mk.holyGoddess && typeof saltHolyDue === 'function') {
    const left = saltHolyDue(pr.hsStart) - Date.now();
    if (left > 0) out.push({ t: 'holy', s: `✧ Holy Goddess · ${saltLeft(left)}` });
  }
  const n = pr.wrWeeks || 0;
  if (n > 0 && n < 8 && !own('moon') && !mk.moonWarden) out.push({ t: 'moon', s: `☾ Moonwatch ${n}/8 weeks` });
  return out;
}
const wchipShown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.world.rift && game.world.rift.tower));   // (not over the Abyss Tower's signs)
// the band's lowest line: drawQuestTrackerLines writes through text() (gathered by drawQuestTracker), so the y of each line is seen here
{
  const base = drawQuestTrackerLines;
  drawQuestTrackerLines = (game, now) => {
    const t0 = text; let low = -Infinity;
    text = (...a) => { if (a[2] != null && a[0]) low = Math.max(low, a[2]); return t0(...a); };
    try { return base(game, now); } finally { text = t0; WCHIP.low = low; }
  };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    WCHIP.low = -Infinity; const r = base(game, now);
    try {
      const L = wchipShown(game) ? wchipLines(game.profile) : []; if (!L.length) { WCHIP.rect = null; return r; }
      const label = L.map(e => e.s).join('  ·  '), w = Math.ceil(textW(label, 7)) + 14;
      let y = Math.max(26, (isFinite(WCHIP.low) ? WCHIP.low : 20) + 8 + WCHIP.gapBelow);
      if (typeof hmailPillShown === 'function' && hmailPillShown(game) && y < HMAIL.pill.y + 16) y = HMAIL.pill.y + 16;   // (clear of the ✉ Mail pill, housemail.js)
      const P = { x: VW - 6 - w, y, w, h: WCHIP.h };
      hudPill(P, WCHIP.col, label, '#efe4ff');
      // (in co-op main.js draws the trackers moved down; the same offset, for the click box)
      let dy = 0; try { dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) {}
      WCHIP.rect = { x: P.x, y: P.y + dy, w: P.w, h: P.h, t: L[0].t }; WCHIP.at = performance.now();
    } catch (e) { WCHIP.rect = null; }
    return r;
  };
}
// the click: the Soul Altar on that card; Esc there goes back to the world (not to the Raid board)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = WCHIP.rect;
    if (R && wchipShown(G) && performance.now() - WCHIP.at < 250 && clicked(R.x, R.y, R.w, R.h) && typeof soulAltarMenu === 'function') {
      mouse.click = false; const m = soulAltarMenu(), i = SALT.order.indexOf(R.t); if (i >= 0) m.cur = i; m.wchip = true; G.openMenu(m); return;
    }
    return uw(dt);
  };
  const us = updateSoulAltar;
  updateSoulAltar = (game, m, ...a) => {
    if (m && m.wchip) { const k = navInput(); if (k.back) { game.closeMenu(); return; } }
    return us(game, m, ...a);
  };
}
