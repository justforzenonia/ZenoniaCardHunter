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
