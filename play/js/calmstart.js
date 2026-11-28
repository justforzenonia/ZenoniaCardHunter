'use strict';
// ONE THING AT A TIME (2026-11-28, the user: "Yes, fix then publish"). On a new hero's first fight the STATUS WINDOW tip, the
// big place banner (VERDANT FIELDS, with its Chapter I line, journey.js game.banner) and the rest landed on screen at once.
// Now a new tip waits while a place or chapter banner is showing, and for a short breath after it fades; a tip already on
// screen is left alone, and nothing is lost: tips stay in their queue (tips.js tipQ) and come a moment later.
const TIPHOLD = { after: 1500 };
{
  const base = drawTip;
  drawTip = (game, now, dt) => {
    const B = game && game.banner;
    if (B) TIPHOLD.until = performance.now() + TIPHOLD.after;
    // (no tip is up yet, and a banner is up or has just faded: hold the next tip back)
    if (game && !game.tip && (B || performance.now() < (TIPHOLD.until || 0))) return;
    return base(game, now, dt);
  };
}
