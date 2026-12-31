'use strict';
// THE TITLE SCREEN KEEPS ITS OWN LETTERS (2026-12-30, the user: "make all words except the title screen the same font as the damage"):
// every word in the game is in the pixel font (core.js FONT, tools/build_pixel_font.py); while the title itself is being drawn the
// round font is put back, so it looks as it always did. A window opened over it has the game's letters. Vietnamese has its own font
// (langpick.js) and is left alone. This file comes after everything that wraps drawTitle.
{
  const base = drawTitle;
  drawTitle = function (...a) {
    if (!FONT_PIXEL || FONT !== FONT_PIXEL + FONT_ROUND) return base.apply(this, a);
    const f = FONT; FONT = FONT_ROUND;
    try { return base.apply(this, a); } finally { FONT = f; }
  };
}
// THE KEY LINE UNDER A PAGE (2026-12-30, the user: "make sure no words overlap and easy to read"): it stood right on the world, its signs and
// tags showing between its words, and at the Large size a long one ran off both sides. It now has a dark pill of its own; one too wide is
// squeezed a little, and past that it goes onto two lines. (On a phone a line too wide is made of key chips instead: touch.js.)
{
  const t1 = text;
  text = function (str, x, y, col, size = 10, align = 'center', bold) {
    if (!(y >= 338 && size <= 8 && align === 'center' && x === VW / 2 && typeof str === 'string' && str.length > 14 && window.GAME && GAME.menu && GAME.menu.type !== 'title')) return t1.apply(this, arguments);
    const room = VW - 24, w = textW(str, size, bold), px = typeof setTextPx === 'function' ? setTextPx(size) : size;
    if (w > room && typeof TOUCH !== 'undefined' && TOUCH.on && str.indexOf(': ') > 0) return t1.apply(this, arguments);
    const pill = (W, y0, y1) => { ctx.fillStyle = 'rgba(16,10,8,0.74)'; rrect(ctx, x - W / 2 - 7, y0 - px / 2 - 2.5, W + 14, y1 - y0 + px + 5, 6); ctx.fill(); };
    if (w <= room) { pill(w, y, y); return t1.apply(this, arguments); }
    if (w <= room * 1.12) { pill(room, y, y); return textIn(room, str, x, y, col, size, align, bold); }
    const S = (typeof tr === 'function' ? tr(str) : str).split(/\s*·\s*/); let k = 1, best = 1e9;
    for (let i = 1; i < S.length; i++) { const v = Math.max(textW(S.slice(0, i).join(' · '), size, bold), textW(S.slice(i).join(' · '), size, bold)); if (v < best) { best = v; k = i; } }
    const L = [S.slice(0, k).join(' · '), S.slice(k).join(' · ')], LH = px * 1.25, y1 = Math.min(y + LH / 2, VH - px / 2 - 3), y0 = y1 - LH;
    pill(Math.min(room, best), y0, y1); L.forEach((s, i) => { if (s) textIn.call(this, room, s, x + 0.001, i ? y1 : y0, col, size, align, bold); });
  };
}
// (the saved choice of LETTERS, in case the font had loaded before the settings were read)
lettersSet();
