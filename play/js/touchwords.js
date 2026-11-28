'use strict';
// TOUCH WORDS (LIST2 items 13 and 12, 2026-11-28, the user: "build it"). On a phone the tips, the UNLOCKED card, the title's
// rotating tips and the TRY AGAIN / welcome-back cards said "Hold L", "Press V", "Press Z (or the pill on the left)", "X opens
// the log", "Shift dashes", "Press 5-8": keys a phone does not have. While touch is on (touch.js TOUCH.on) those phrases are
// said with the phone's own buttons (touch.js: ATTACK, DASH, BLOCK, LAYER, FUSE, TALK, POTION, BAG, MAP, MEALS, MORE and its
// PARTNER, PETS, LOG, TITLES, WORKSHOP, SETS, TOWER, SEASON, BOOK and HUB, and ☰ for the pause menu). Keys named inside a menu
// ("Tab ▸ STATS ▸ Auto spend (V)") stay: those menus' hint lines are tappable keys on a phone.
// Item 12: Large text on a phone is about 1.3x (settings.js), so the busiest boxes are kept inside: a line too wide for its card
// shrinks a little (never under ~9 px) and is then cut with an ellipsis; the UNLOCKED card's line wraps onto two; the tip's lines
// and the FIRST STEPS rows get a little more room; the trackers' lines are cut short past TWORDS.trackW.
// Nothing here is saved. A mouse and keyboard see everything exactly as before.
const TWORDS = { memo: new Map(), minK: 0.86, unlockW: 284, goalW: 304, titleW: VW - 24, trackW: 300, tipRow: 10, fgRow: 11, fgW: 176, fg0: null,
  rules: [
    [/Press Z \(or the pill on the left\)/g, 'Tap MORE ▸ WORKSHOP'],
    [/\bDash \(Shift\)/g, 'DASH'],
    [/\(Shift or K\)/g, '(the DASH button)'],
    [/\bShift dashes you\b/g, 'DASH gets you'],
    [/\bShift dashes\b/g, 'DASH gets you'],
    [/\bShift\b/g, 'DASH'],
    [/Press 5, 6, 7 or 8 to use a potion from your item belt/g, 'Tap POTION, or a socket of your item belt, to drink a potion'],
    [/\bkeys 5-8 drink one\b/g, 'POTION or the item belt drinks one'],
    [/\bPress 5-8\b/g, 'Tap the item belt'],
    [/\bpress 5-8\b/g, 'tap the item belt'],
    [/\b(keys )?5-8\b/g, 'the item belt'],
    [/\bHold L to block\b/g, 'Hold BLOCK to guard'],
    [/\bHold L\b/g, 'Hold BLOCK'],
    [/\bhold L\b/g, 'hold BLOCK'],
    [/\bthe L button\b/g, 'the BLOCK button'],
    [/\bPress V\b/g, 'Tap LAYER'],
    [/\bpress V\b/g, 'tap LAYER'],
    [/\bV releases it\b/g, 'LAYER releases it'],
    [/\(Q\/E\/R\/C\)/g, '(the spell buttons and FUSE)'],
    [/\bQ ?\/ ?E ?\/ ?R\b/g, 'the spell buttons'],
    [/\bwith C in battle\b/g, 'with FUSE in battle'],
    [/\bPress Enter\b/g, 'Tap TALK'],
    [/\bpress Enter\b/g, 'tap TALK'],
    [/\bEnter beside\b/g, 'TALK beside'],
    [/\bPress M\b/g, 'Tap MAP'],
    [/\(press B\)/g, '(MEALS)'],
    [/\bPress B\b/g, 'Tap MEALS'],
    [/\bpress B\b/g, 'tap MEALS'],
    [/\(N ▸ FOOD\)/g, '(MORE ▸ PETS ▸ FOOD)'],
    [/\bPress N\b/g, 'Tap MORE ▸ PETS'],
    [/\bPress P\b/g, 'Tap MORE ▸ SEASON'],
    [/\bP opens\b/g, 'MORE ▸ SEASON opens'],
    [/\bPress X\b/g, 'Tap MORE ▸ LOG'],
    [/\bX opens\b/g, 'MORE ▸ LOG opens'],
    [/\bPress Z\b/g, 'Tap MORE ▸ WORKSHOP'],
    [/\bPress O\b/g, 'Tap MORE ▸ SETS'],
    [/\bPress U\b/g, 'Tap MORE ▸ TOWER'],
    [/\bPress Y\b/g, 'Tap MORE ▸ TITLES'],
    [/\bY opens your titles\b/g, 'MORE ▸ TITLES opens your titles'],
    [/\(H\)/g, '(MORE ▸ HUB)'],
    [/Monster Book \(-\)/g, 'Monster Book (MORE ▸ BOOK)'],
    [/Press 0 to turn the music and sound on or off\./g, '☰ ▸ SETTINGS ▸ SOUND sets the music and sound.'],
    [/\bEsc ▸/g, '☰ ▸'],
    [/\bEsc now shows\b/g, '☰ now shows'],
    [/\bOpen Tab\b/g, 'Open BAG'],
    [/\bTab ▸ BAG ▸/g, 'BAG ▸'],
    [/\bTab ▸/g, 'BAG ▸'],
    [/\(Tab\)/g, '(BAG)'],
    [/\bHold its key\b/g, 'Hold its button'],
    [/\bHold the skill key\b/g, 'Hold the spell button'],
    [/\bPress attack\b/g, 'Tap ATTACK'],
    [/\bpress attack\b/g, 'tap ATTACK'],
    [/\bclick or tap\b/g, 'tap'],
    [/\bClick\b/g, 'Tap'],
    [/\bclick\b/g, 'tap'],
  ] };
const twOn = () => typeof TOUCH !== 'undefined' && TOUCH.on;
const twLarge = () => twOn() && typeof SET !== 'undefined' && SET.textSize === 'large';
// a string in touch wording (kept, as the same few lines are drawn every frame)
function twTouch(str) {
  if (typeof str !== 'string' || !str) return str;
  const M = TWORDS.memo; let out = M.get(str); if (out !== undefined) return out;
  out = str; for (const [re, to] of TWORDS.rules) out = out.replace(re, to);
  if (M.size > 600) M.clear();
  M.set(str, out); return out;
}
// a string cut with an ellipsis until it is no wider than maxW (k: the scale it will be drawn at)
function twTrim(str, size, bold, maxW, k = 1) {
  let s = String(str); while (s.length > 4 && textW(s, size, bold) * k > maxW) s = s.slice(0, -2) + '…';
  return s;
}
// text() through t1, kept within maxW: drawn a little smaller first (TWORDS.minK at most), then cut
function twFit(t1, self, str, x, y, col, size = 10, align = 'center', bold = true, maxW = VW) {
  const s0 = String(str), w = textW(s0, size, bold);
  if (w <= maxW) return t1.call(self, s0, x, y, col, size, align, bold);
  const k = Math.max(TWORDS.minK, maxW / w), s = twTrim(s0, size, bold, maxW, k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  try { return t1.call(self, s, 0, 0, col, size, align, bold); } finally { ctx.restore(); }
}
// runs draw() with text() swapped for fn(t1, ...its arguments), and always puts it back
function twWithText(fn, draw) {
  const t1 = text;
  text = function (...a) { return fn(t1, this, ...a); };
  try { return draw(); } finally { text = t1; }
}
// ---------------------------------------------------------------- the tip window (tips.js drawTip)
// its message is reworded for the time it draws (TIPS itself is put back at once); on Large text its lines sit 10 px apart (9:
// the letters touched) and the tip's title is kept inside the window
if (typeof drawTip === 'function') {
  const base = drawTip;
  drawTip = (game, now, dt) => {
    if (!twOn() || !game || typeof TIPS === 'undefined') return base(game, now, dt);
    const id = game.tip ? game.tip.id : (game.tipQ || [])[0], T0 = id && TIPS[id];
    if (!T0) return base(game, now, dt);
    TIPS[id] = [T0[0], twTouch(T0[1])];
    const large = twLarge(), titleW = 178 * 886 / 1082 - 35;
    let n = 0, y0 = 0;
    try {
      return twWithText((t1, self, str, x, y, col, size, align, bold) => {
        if (large && size === 6.5 && bold === false) { if (!n) y0 = y; y = y0 + n * TWORDS.tipRow; n++; }
        if (size === 9 && align === 'left') return twFit(t1, self, str, x, y, col, size, align, bold, titleW);
        return t1.call(self, str, x, y, col, size, align, bold);
      }, () => base(game, now, dt));
    } finally { TIPS[id] = T0; }
  };
}
// ---------------------------------------------------------------- the UNLOCKED card (unlocks.js drawUnlockCard)
// its how-to line in touch wording, on one line or wrapped onto two inside the card (it was one line, which Large text pushed
// past the card's edges)
if (typeof drawUnlockCard === 'function') {
  const base = drawUnlockCard;
  drawUnlockCard = (game, now, ...r) => {
    const C = game && game.unlockCard, U = C && typeof UNLOCK_BY !== 'undefined' && UNLOCK_BY[C.id];
    if (!twOn() || !U || !U.how) return base(game, now, ...r);
    const how = U.how;
    return twWithText((t1, self, str, x, y, col, size = 10, align = 'center', bold = true) => {
      if (str !== how) return t1.call(self, str, x, y, col, size, align, bold);
      const s = twTouch(how), W = TWORDS.unlockW;
      if (textW(s, size, bold) <= W) return t1.call(self, s, x, y, col, size, align, bold);
      let L = wrap(s, W - 8, size);
      if (L.length > 2) L = wrap(s, (W - 8) / TWORDS.minK, size);
      if (L.length > 2) L = [L[0], L.slice(1).join(' ')];
      twFit(t1, self, L[0], x, y - 5.5, col, size, align, bold, W);
      if (L[1]) twFit(t1, self, L[1], x, y + 5.5, col, size, align, bold, W);
    }, () => base(game, now, ...r));
  };
}
// ---------------------------------------------------------------- the story cards (unlocks.js drawGoalCard)
// TRY AGAIN's tips and the welcome-back lines (sessionrecap.js), the FIRST STEPS welcome (firstgoals.js): touch wording, and each
// line kept inside the 320 px card
if (typeof drawGoalCard === 'function') {
  const base = drawGoalCard;
  drawGoalCard = (game, now, ...r) => {
    if (!twOn() || !game || !game.goalCard) return base(game, now, ...r);
    return twWithText((t1, self, str, x, y, col, size, align, bold) => twFit(t1, self, twTouch(str), x, y, col, size, align, bold, TWORDS.goalW), () => base(game, now, ...r));
  };
}
// ---------------------------------------------------------------- the title (sessionrecap.js: its rotating tips and THIS SESSION)
if (typeof drawTitle === 'function') {
  const base = drawTitle;
  drawTitle = (game, m, now, ...r) => {
    if (!twOn()) return base(game, m, now, ...r);
    const y0 = typeof RECAP !== 'undefined' ? RECAP.y - 2 : VH, y1 = y0 + 30;
    return twWithText((t1, self, str, x, y, col, size, align, bold) => {
      const s = typeof str === 'string' ? str : String(str);
      if (s.startsWith('Tip: ') || (y >= y0 && y <= y1)) return twFit(t1, self, twTouch(s), x, y, col, size, align, bold, TWORDS.titleW);
      return t1.call(self, str, x, y, col, size, align, bold);
    }, () => base(game, m, now, ...r));
  };
}
// ---------------------------------------------------------------- the spell bar's LAYER line (hud.js drawSpellBar)
// while transcended it said "press V" and "Q / E / R / C or click": on a phone, tap LAYER and tap the cards on the bar
if (typeof drawSpellBar === 'function') {
  const base = drawSpellBar;
  drawSpellBar = function (...a) {
    if (!twOn()) return base.apply(this, a);
    return twWithText((t1, self, str, ...r) => {
      let s = str;
      if (typeof s === 'string') {
        if (s.startsWith('Pick cards to layer:')) s = 'Pick cards to layer: tap them on the bar';
        else if (/^LAYER ×\d+ ready — press /.test(s)) s = s.replace(/— press .*$/, '— tap LAYER');
      }
      return t1.call(self, s, ...r);
    }, () => base.apply(this, a));
  };
}
// ---------------------------------------------------------------- the trackers (chapters.js, quests.js, daily.js)
// on Large text a very long goal line is cut short (an ellipsis) so it never runs under the phone's ☰ button. The side list's
// lines are cut while it gathers them (drawQuestTracker sizes its band to what it gathered), the story tracker's as it draws.
if (typeof drawStoryTracker === 'function' && typeof drawQuestTrackerLines === 'function') {
  const trim = (t1, self, str, x, y, col, size = 10, align = 'center', bold = true) =>
    t1.call(self, typeof str === 'string' && align === 'right' ? twTrim(str, size, bold, TWORDS.trackW) : str, x, y, col, size, align, bold);
  const bs = drawStoryTracker;
  drawStoryTracker = (game, w, now, ...r) => (twLarge() ? twWithText(trim, () => bs(game, w, now, ...r)) : bs(game, w, now, ...r));
  const bq = drawQuestTrackerLines;
  drawQuestTrackerLines = (game, now, ...r) => (twLarge() ? twWithText(trim, () => bq(game, now, ...r)) : bq(game, now, ...r));
}
// ---------------------------------------------------------------- FIRST STEPS (firstgoals.js)
// on Large text on a phone its rows are 11 px apart (9: the 10 px letters overlapped) and the panel a little wider; set back
// to firstgoals.js's own values otherwise
if (typeof FGOAL === 'object' && typeof drawQuestTracker === 'function') {
  TWORDS.fg0 = { row: FGOAL.row, w: FGOAL.w };
  const base = drawQuestTracker;
  drawQuestTracker = (game, now, ...r) => {
    const big = twLarge(), F = TWORDS.fg0;
    FGOAL.row = big ? Math.max(F.row, TWORDS.fgRow) : F.row; FGOAL.w = big ? Math.max(F.w, TWORDS.fgW) : F.w;
    return base(game, now, ...r);
  };
}
