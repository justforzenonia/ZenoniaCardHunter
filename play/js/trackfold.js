'use strict';
// FOLD THE QUEST LIST (2026-12-25, the user: "have option to minimize the quest and holy goddess with a minus but press again opens
// back up"): a small button in the top right corner, "− Quests". A click or tap puts away the story, the daily contracts, the side
// quests, the Holy Goddess / Moonwatch chip and the First Steps / First Week list; it then reads "+ Quests" and brings them back.
// The arrows that point at a quest's place keep showing. Kept per device (settings.js SET.trackFold).
// Loaded last (boot.js), so it wraps every other wrapper of the two trackers.
const TFOLD = { w: 50, h: 13, y: 0.5, col: '#ffe08a', rect: null, at: 0, g: null, any: false };
const tfoldOn = () => !!SET.trackFold;
const tfoldDy = game => { try { return coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) { return 0; } };
const tfoldArena = game => typeof orIn === 'function' && orIn(game);   // (the Raid Arena hides the trackers itself: onlineraid.js)
// run fn with nothing reaching the screen but the goal pointers (they are drawn from inside the trackers)
function tfoldMute(fn) {
  if (!TFOLD.g) { const c = document.createElement('canvas'); c.width = c.height = 1; TFOLD.g = c.getContext('2d'); }
  const c0 = ctx, t0 = text, h0 = hudPill, p0 = drawGoalPointer; let wrote = false;
  TFOLD.g.save(); TFOLD.g.font = c0.font;
  const mute = (...a) => { if (a[0]) wrote = true; };
  ctx = TFOLD.g; text = mute; hudPill = () => { wrote = true; };
  drawGoalPointer = (...a) => { const m = text; ctx = c0; text = t0; try { return p0(...a); } finally { ctx = TFOLD.g; text = m; } };
  try { fn(); } finally { ctx = c0; text = t0; hudPill = h0; drawGoalPointer = p0; TFOLD.g.restore(); }
  return wrote;
}
{
  const base = storyTrackerH;   // (its band's height, also where a tap opens the journal: none while folded)
  storyTrackerH = game => (tfoldOn() ? 0 : base(game));
}
{
  const base = drawStoryTracker;
  drawStoryTracker = (game, w, now, ...r) => {
    TFOLD.any = !!(w && w.overworld && storyTrackRows(game));
    if (!tfoldOn() || tfoldArena(game)) return base(game, w, now, ...r);
    tfoldMute(() => base(game, w, now, ...r));
  };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now, ...r) => {
    if (tfoldArena(game)) { TFOLD.rect = null; return base(game, now, ...r); }
    let out;
    if (tfoldOn()) {
      if (tfoldMute(() => base(game, now, ...r))) TFOLD.any = true;
      // (nothing of it can be clicked while it is away)
      if (typeof WCHIP === 'object') { WCHIP.rect = null; WCHIP.low = -Infinity; }
      if (typeof FGOAL === 'object') FGOAL.rect = null;
      if (typeof WK1 === 'object') WK1.rect = null;
      if (typeof DAILY === 'object') DAILY.hud = null;
    } else {
      out = base(game, now, ...r);
      if ((typeof WCHIP === 'object' && (isFinite(WCHIP.low) || WCHIP.rect)) || (typeof FGOAL === 'object' && FGOAL.rect) || (typeof WK1 === 'object' && WK1.rect)) TFOLD.any = true;
    }
    if (!TFOLD.any) { TFOLD.rect = null; return out; }   // (no list: no button)
    // (co-op: the trackers sit lower, where TOTAL DAMAGE is, dmgfont.js: the button goes left of it)
    const side = tfoldDy(game) ? 92 : 0;
    const w = Math.max(TFOLD.w, Math.ceil(textW('Quests', 7)) + 22), P = { x: VW - 6 - w - side, y: TFOLD.y, w, h: TFOLD.h }, cx = P.x + 9.5, cy = P.y + P.h / 2;
    hudPill(P, TFOLD.col, '     Quests', '#fff4d8');
    ctx.fillStyle = TFOLD.col; ctx.fillRect(cx - 3.5, cy - 0.75, 7, 1.5); if (tfoldOn()) ctx.fillRect(cx - 0.75, cy - 3.5, 1.5, 7);
    TFOLD.rect = { x: P.x - 8, y: P.y + tfoldDy(game) - 1, w: w + 14, h: tfoldOn() ? 26 : 18 }; TFOLD.at = performance.now();
    return out;
  };
}
// the click or tap (taken before the world reads it, so it doesn't also swing a sword or open the journal)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = TFOLD.rect;
    if (R && G && G.scene === 'world' && !G.menu && performance.now() - TFOLD.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; SET.trackFold = !SET.trackFold; setSave(); }
    return uw(dt);
  };
}
// the buff icons' click and their whole list (buffbar.js), hooked on here, after every other wrapper of the world's step
{
  const dt0 = drawTip; drawTip = (game, now, dt) => { const r = dt0(game, now, dt); if (BROW.open && game.scene === 'world' && game.world && !game.menu && !game.goalCard) drawBuffPage(game, now); return r; };
  const uw = updateWorldScene; updateWorldScene = dt => {
    const g = window.GAME, R = BROW, p = g && g.world && g.world.player, tc = typeof TOUCH !== 'undefined' && TOUCH.on && document.getElementById('tc'), dim = R.open ? '0.12' : '';
    if (tc && tc.style.opacity !== dim) tc.style.opacity = dim;   // (a phone's stick and buttons fade while the list lies under them; they still work, and moving closes it)
    if (R.open) { if (!p || g.menu || g.scene !== 'world' || p.dead || Math.hypot(p.x - R.px, p.y - R.py) > 14) R.open = false; else if (mouse.click) { mouse.click = false; R.open = false; } }
    else if (p && R.rect && !g.menu && g.scene === 'world' && performance.now() - R.at < 250 && clicked(R.rect.x, R.rect.y, R.rect.w, R.rect.h)) { mouse.click = false; R.open = true; R.px = p.x; R.py = p.y; }
    return uw(dt);
  };
}
