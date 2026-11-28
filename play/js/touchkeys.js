'use strict';
// TOUCH KEYS FOR KEY-ONLY PROMPTS (2026-11-27, improvement list E7 and E9). Loads after netplay.js, netparty.js, netquest.js and
// beltmove.js (it wraps their drawing). On a touch screen only (touch.js TOUCH.on):
//   loot roll      the co-op loot roll's 'K: NEED · ;: PASS' line is tappable, like the hint lines in menus
//   quick chat     each row of the quick-chat wheel (MORE > CHAT) and of the emote wheel (MORE > EMOTE) is a button for its number key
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
// the quick-chat wheel: rows at y + 22 + i * 11 (netparty.js drawNetChatWheel, box at 12, VH - 150, 132 wide)
if (typeof drawNetChatWheel === 'function') {
  const base = drawNetChatWheel;
  drawNetChatWheel = function (game, ...r) {
    const out = base.call(this, game, ...r), C = game && game.netChat;
    if (C && C.open && game.net && typeof NCHAT !== 'undefined') { const x = 12, y = VH - 150; NCHAT.forEach((_, i) => { if (i < 9) tapRow(x + 2, y + 22 + i * 11 - 5.5, 128, 11, ['Digit' + (i + 1)]); }); }
    return out;
  };
}
// the emote wheel: rows at y + 22 + i * 10 (netquest.js drawNetEmoteWheel, box at 12, VH - 104, 100 wide)
if (typeof drawNetEmoteWheel === 'function') {
  const base = drawNetEmoteWheel;
  drawNetEmoteWheel = function (game, ...r) {
    const out = base.call(this, game, ...r), E = game && game.netEmote;
    if (E && E.open && game.net && typeof NEMOTE !== 'undefined') { const x = 12, y = VH - 104; NEMOTE.list.forEach((_, i) => tapRow(x + 2, y + 22 + i * 10 - 5, 96, 10, ['Digit' + (i + 1)])); }
    return out;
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
