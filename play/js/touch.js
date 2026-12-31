'use strict';
// TOUCH: the game on a phone or tablet. It wakes the first time the screen is touched (or with ?touch=1 in the address) and lays
// controls over the game, which press the very keys a keyboard would (core.js keys/pressed), so every system just works:
//   in the world    a joystick on the left to move; on the right ATTACK, DASH, BLOCK (held), LAYER, the three spells and TALK
//                   (Enter). Block and Layer hide until they are unlocked (unlocks.js). The buttons follow rebound keys (settings.js).
//   on the left     BAG (Tab), MAP (M), TOWER (U), MEALS (B) and MORE: partner, pets, log, titles, workshop, sets, season, the hub
//   top right       MENU (Esc) and full screen
//   in menus        the joystick moves the choice, OK (Enter) and BACK (Esc); a tap on the screen clicks, as the mouse does
// Held sideways the game fills the screen; held upright a card asks you to turn the device. On a tablet the controls grow with
// the screen. VIBRATION (settings.js): a light buzz when your hero is hit, a firmer one for a parry, a perfect dodge or a guard break.
// (2026-11-27, batch 3: long hints become key chips E8, hidden pills take no taps E11, controls shrink on short phones E12, safe
// areas E13, one finger per drag and let go in the background E15, press and hold for tooltips J6)
const TOUCH = { on: false, stick: { r: 54, pad: 0.2 }, dirs: { u: 'KeyW', d: 'KeyS', l: 'KeyA', r: 'KeyD' } };
// (TOUCH.held: every key a touch control holds down right now, so all of them can be let go at once: improvement list E15)
TOUCH.held = new Set();
const tDown = code => { if (!code) return; if (!keys.has(code)) pressed.add(code); keys.add(code); TOUCH.held.add(code); };
const tUp = code => { if (code) { keys.delete(code); TOUCH.held.delete(code); } };
// the keys for an action, in the world or in the arena (main.js SOLO / PV1)
const tMap = () => (window.GAME && GAME.scene === 'arena' ? PV1 : SOLO);
const tKey = {
  atk: () => tMap().atk[0], dash: () => tMap().dash[0], block: () => (tMap().block || [])[0], layer: () => tMap().layer[0],
  s0: () => tMap().spell[0][0], s1: () => tMap().spell[1][0], s2: () => tMap().spell[2][0],
  chat: () => 'Comma', emote: () => 'Period',
  talk: () => 'Enter', ok: () => 'Enter', back: () => 'Escape', menu: () => 'Escape', bag: () => 'Tab', map: () => 'KeyM', meal: () => 'KeyB',
  partner: () => 'KeyG', pets: () => 'KeyN', log: () => null, titles: () => 'KeyY', workshop: () => 'KeyZ', sets: () => 'KeyO', tower: () => 'KeyU', season: () => 'KeyP', book: () => 'Minus', hub: () => 'KeyH',
};
// taps on the game itself click, as the mouse does (core.js listens for mouse events only)
// ONE TAP, ONE CLICK (2026-11-08): after a touch a phone also sends a pretend mouse click (~300 ms later), which core.js counted as a
// second click, so toggles on the phone flipped open and straight shut (the user saw ALL STATS / passives "go in and out").
// Mouse events that follow a touch within 800 ms are stopped before the game sees them.
let tLastTouch = -1e9;
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') tLastTouch = performance.now(); }, true);
for (const ev of ['mousedown', 'mouseup', 'click']) addEventListener(ev, e => { if (e.target === cv && performance.now() - tLastTouch < 800) e.stopPropagation(); }, true);   // (only on the game canvas: real buttons and the save-file picker still get their clicks)
// a finger's page point in game pixels (null off the game)
function tGamePt(e) {
  const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
  const x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  return x >= 0 && x < VW && y >= 0 && y < VH ? { x, y } : null;
}
// one tap on the game at (x, y): a key named in a hint, else a click (also used by OK / BACK and the stick when a tap lands on
// something the menu or a hint can take: improvement list E6, 2026-11-27)
function tCanvasTap(x, y) {
  mouse.x = x; mouse.y = y; CLK.tapN++;
  // (2026-11-27, improvement list E2) a keycap's drawn box first, then a menu button, then the keycap's grown 24 px box
  if (tapHintAt(x, y, true)) return;
  if (!clkAt(x, y) && tapHintAt(x, y)) return;
  mouse.click = true; mouse.down = true;
}
// LONG PRESS FOR TOOLTIPS (2026-11-27, improvement list J6): hover-only info (item and skill tooltips) never showed on a phone, as
// every tap clicked. A finger on the game now moves the pointer there at once (hover works while it is held) and clicks:
//   when it lifts before TPRESS.hold ms     a tap: the click lands where the finger went down
//   when it moves more than TPRESS.slop     a drag (the item belt, a scrollbar, drag to scroll): the click lands at once
//   when it stays down TPRESS.hold ms       a long press: no click at all; the tooltip under it shows while held
// ONE FINGER (E15): only the finger that pressed the game moves the pointer and lets go of it (TPRESS.id), so lifting a thumb off
// the stick or a button no longer ends a belt drag.
const TPRESS = { id: null, x: 0, y: 0, timer: 0, long: false, fired: false, moved: false, hold: 450, slop: 6 };
const tGameXY = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / Math.max(1, r.width), y: (e.clientY - r.top) * VH / Math.max(1, r.height) }; };
// the held press becomes its click now, at the spot it began (J6)
function tPressFire() {
  const P = TPRESS; if (P.id == null || P.fired || P.long) return;
  P.fired = true; clearTimeout(P.timer); tCanvasTap(P.x, P.y);
}
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  // (a second finger while the first drags is left out; while the first only waits, its tap counts at once: E15)
  if (TPRESS.id != null && TPRESS.id !== e.pointerId) { if (TPRESS.fired && TPRESS.moved) return; tPressFire(); }
  const p = tGameXY(e); clearTimeout(TPRESS.timer);
  Object.assign(TPRESS, { id: e.pointerId, x: p.x, y: p.y, long: false, fired: false, moved: false });
  mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  const id = e.pointerId;
  TPRESS.timer = setTimeout(() => { if (TPRESS.id === id && !TPRESS.fired) { TPRESS.long = true; mouse.x = TPRESS.x; mouse.y = TPRESS.y; } }, TPRESS.hold);
  if (typeof tyPress === 'function') tyPress();   // (the Thank You letter is held, not tapped: thankyou.js)
});
// (a long press must not open the phone's own menu or text picker: J6)
cv.addEventListener('contextmenu', e => { if (TOUCH.on) e.preventDefault(); });
// TOUCH SLACK (2026-11-27, improvement list E9): small buttons (a side under 30 px: the bag's tabs, rows, chips) were hard to hit with
// a finger. Every clicked() box of a frame is remembered (CLK); a tap that lands on no box at all goes to the nearest small box within
// 6 px. A tap on a box always stays that box's, so the slack never steals from a button that was hit. Touch only.
// LIST2 item 15 (2026-11-28): CLK.grow holds tests a box is put through (b => a size in game px, or 0). A box one of them names is
// a target at least that tall and wide for a near-miss tap, by more than the usual 6 px if it needs it (firstday.js's name box,
// dice and START, its partner picker's buttons, the folded FIRST STEPS pill: phonefit.js fills the list). Still touch only, and
// still never taken from a box the tap really landed on.
const CLK = { now: [], last: [], empty: 0, slack: 6, small: 30, tapN: 0, pickN: -1, pick: null, grow: [] };
const clkNeed = b => { for (const f of CLK.grow) { let n = 0; try { n = f(b) || 0; } catch (e) {} if (n) return n; } return 0; };
const clkBack = b => b.w >= VW * 0.6 && b.h >= VH * 0.6;
const clkIn = (b, x, y) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
// a remembered menu box (not a whole-screen backdrop) under (x, y)
function clkAt(x, y) { for (const b of CLK.last) if (!clkBack(b) && clkIn(b, x, y)) return b; return null; }
function clkPick() {
  if (CLK.pickN === CLK.tapN) return CLK.pick;
  CLK.pickN = CLK.tapN; CLK.pick = null;
  const mx = mouse.x, my = mouse.y; let best = null, bd = 1e9;
  for (const b of CLK.last) {
    const back = clkBack(b);
    if (!back && clkIn(b, mx, my)) return null;
    if (back) continue;
    const need = CLK.grow.length ? clkNeed(b) : 0;
    if (!need && Math.min(b.w, b.h) > CLK.small) continue;
    const dx = Math.max(b.x - mx, 0, mx - (b.x + b.w)), dy = Math.max(b.y - my, 0, my - (b.y + b.h)), d = Math.hypot(dx, dy);
    // (LIST2 item 15: a grown box reaches out on each side by half of what it lacks, and by the usual slack at least)
    const near = need ? dx <= Math.max(CLK.slack, (need - b.w) / 2) && dy <= Math.max(CLK.slack, (need - b.h) / 2) : d <= CLK.slack;
    if (near && (d < bd - 0.01 || (Math.abs(d - bd) <= 0.01 && b.w * b.h < best.w * best.h))) { best = b; bd = d; }
  }
  return (CLK.pick = best);
}
{ const ef = endFrameInput; endFrameInput = (...a) => {
    if (CLK.now.length || ++CLK.empty > 2) { CLK.last = CLK.now; CLK.empty = 0; }
    CLK.now = []; return ef(...a);
  };
}
{ const c0 = clicked;
  clicked = function (x, y, w, h) {
    const r = c0.apply(this, arguments);
    if (!TOUCH.on) return r;
    if (CLK.now.length < 800) CLK.now.push({ x, y, w, h });
    if (r || !mouse.click || performance.now() - tLastTouch > 1000) return r;
    const P = clkPick(); return !!P && P.x === x && P.y === y && P.w === w && P.h === h;
  };
}
// HIDDEN PILLS TAKE NO TAPS (2026-11-27, improvement list E11): on a touch screen the side pills down the left (Partner, Log,
// Workshop, Sets, Tower, Season; see hudPill below) are not drawn, yet a tap where they would be, by the stick, still opened them.
// The ☰ Menu corner (pvp.js MENU_CORNER) lies under ATTACK, and a near miss of ATTACK opened the pause. On touch, out of a menu,
// those boxes never count as clicked and are not remembered for the near-miss slack (☰ at the top and MORE open them all).
function tHiddenBox(x, y, w, h) {
  if (!TOUCH.on || !window.GAME || GAME.menu) return false;
  const same = B => !!B && B.x === x && B.y === y && B.w === w && B.h === h;
  if (typeof MENU_CORNER !== 'undefined' && same(MENU_CORNER)) return true;
  if (GAME.scene !== 'world' || x >= 120) return false;
  for (const P of [typeof HERO_P !== 'undefined' && HERO_P.pill, typeof GLOG !== 'undefined' && GLOG.pill, typeof CRAFT !== 'undefined' && CRAFT.pill,
    typeof SETS !== 'undefined' && SETS.pill, typeof TOWER !== 'undefined' && TOWER.pill, typeof SEASON !== 'undefined' && SEASON.pill]) if (same(P)) return true;
  return false;
}
{ const c1 = clicked;
  clicked = function (x, y, w, h) { if (TOUCH.on && tHiddenBox(x, y, w, h)) return false; return c1.apply(this, arguments); };
}
// TAPPABLE KEY HINTS (2026-11-20, the user: "all keys work in mobile version"). Menus name their keys in hint lines ('D: details · O: sort
// · L: lock', the keycaps at the foot of the world). A phone has no keyboard, so on a touch screen every key named in a hint is a
// button: it gets a faint gold outline, and a tap on it presses that key. 'Q/E/R' is three buttons side by side; 'Shift+N' holds Shift.
const TAPK = { now: [], last: [] };
// (swapped once per drawn frame, 2026-11-27: swapped every screen refresh, at 30 fps on a 90/120 Hz phone the list was empty
// between draws and about half of the taps missed)
{ const ef = endFrameInput; endFrameInput = (...a) => { TAPK.last = TAPK.now; TAPK.now = []; return ef(...a); }; }
function tKeyCode(k) {
  k = String(k).trim().replace(/×\d+$/, '').trim();
  const named = { Enter: 'Enter', Tab: 'Tab', Esc: 'Escape', Escape: 'Escape', Space: 'Space', Shift: 'ShiftLeft', Backspace: 'Backspace', Del: 'Delete', Delete: 'Delete',
    '[': 'BracketLeft', ']': 'BracketRight', '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period', '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown', PgUp: 'PageUp', PgDn: 'PageDown', Home: 'Home', End: 'End' };
  if (named[k]) return [named[k]];
  if (/^[A-Za-z]$/.test(k)) return ['Key' + k.toUpperCase()];
  if (/^\d$/.test(k)) return ['Digit' + k];
  const m = /^Shift\+(.+)$/.exec(k); if (m) { const c = tKeyCode(m[1]); return c && ['ShiftLeft'].concat(c); }
  // (2026-11-27, improvement list E7) ';' (the co-op loot roll's PASS) and 'Ctrl+Z' style keys can be tapped too
  if (k === ';') return ['Semicolon'];
  const mc = /^Ctrl\+(.+)$/.exec(k); if (mc) { const c = tKeyCode(mc[1]); return c && ['ControlLeft'].concat(c); }
  return null;
}
// a key label drawn at (x, y, w, h) in the current transform: split into its keys ('Q/E/R', 'Tab / [ ]') and remember each one's box
function tapHint(label, x, y, w, h, size) {
  if (!TOUCH.on) return;
  const t = ctx.getTransform(), sx = VW / cv.width, sy = VH / cv.height, parts = String(label).split(/\s*\/\s*|\s+/).filter(Boolean);
  const fs = size || 6.3, full = textW(label, fs) || 1;
  let from = 0;
  for (const p of parts) {
    const codes = tKeyCode(p); const i = label.indexOf(p, from); from = i + p.length; if (!codes || i < 0) continue;
    const px = parts.length > 1 ? x + (w - full) / 2 + textW(label.slice(0, i), fs) : x, pw = parts.length > 1 ? textW(p, fs) : w;
    ctx.save(); ctx.strokeStyle = 'rgba(255,216,96,0.6)'; ctx.lineWidth = 0.7; rrect(ctx, px - 1.5, y - 0.5, pw + 3, h + 1, 2.5); ctx.stroke(); ctx.restore();
    const ax = (t.a * (px - 1.5) + t.c * y + t.e) * sx, ay = (t.b * (px - 1.5) + t.d * y + t.f) * sy, bw = t.a * (pw + 3) * sx, bh = t.d * h * sy;
    // TAP BOXES AT LEAST 24 PX (2026-11-27, improvement list E2): the box was the keycap plus 4 px, ~10 px wide. Now it is at least
    // 24 x 24 around the keycap (k: the drawn keycap itself); where boxes overlap ('Q/E/R') the tap goes to the nearest keycap
    const gw = Math.max(24, bw + 4), gh = Math.max(24, bh + 4), mx = ax + bw / 2, my = ay + bh / 2;
    TAPK.now.push({ x: mx - gw / 2, y: my - gh / 2, w: gw, h: gh, cx: mx, cy: my, k: { x: ax - 1, y: ay - 1, w: bw + 2, h: bh + 2 }, codes });
  }
}
// a key box under (x, y), nearest keycap centre first; onCap: only the drawn keycaps count
function tapHintFind(x, y, onCap) {
  let best = null, bd = 1e9;
  for (const b of TAPK.now.length ? TAPK.now : TAPK.last) {
    const r = onCap ? b.k || b : b; if (!(x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
    const d = Math.hypot(x - (b.cx != null ? b.cx : b.x + b.w / 2), (y - (b.cy != null ? b.cy : b.y + b.h / 2)) * 0.5); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function tapHintAt(x, y, onCap) {
  const best = tapHintFind(x, y, onCap);
  if (!best) return false;
  for (const c of best.codes) tDown(c);
  setTimeout(() => { for (const c of best.codes) tUp(c); }, 70);
  return true;
}
// the side pills down the left of the world (Partner, Log, Workshop, Sets, Tower, Tier) lay under the joystick on a phone, where they
// could not be read or tapped; the phone's MORE button opens every one of them, so on a touch screen they are not drawn (2026-11-20)
{ const hp0 = hudPill;
  hudPill = function (P, ...r) { if (TOUCH.on && P && P.x < 120 && window.GAME && GAME.scene === 'world' && !GAME.menu) return; return hp0.call(this, P, ...r); };
}
// plain hint lines in menus ('D: details · Q/E/R: set · ...'): each 'KEY: what it does' part names its key(s) before the colon
// KEY CHIPS FOR LONG HINTS (2026-11-27, improvement list E8): a hint line wider than the screen (the bag's is ~170 characters) lost
// both ends on a phone. On touch such a line is drawn as one short row of key chips instead ('Enter use', 'U take', 'F filter'...):
// each chip is the key in gold and the first word of what it does, and each key in it is tappable (the same TAPK boxes). The words
// shorten until the row fits; text stays at 7 px or more. Parts with no key in them ('click ×2', '↑↓ choose') are left out: a tap does those.
function tHintChips(str, y, size, t1) {
  const fs = Math.max(7, size), chips = [];
  for (const seg of str.split('·')) {
    const s = seg.trim(), c = s.indexOf(': '); if (c < 1 || c > 16) continue;
    const keysIn = s.slice(0, c).split(/\s*\/\s*|\s+/).filter(p => p && tKeyCode(p));
    if (!keysIn.length) continue;
    const act = s.slice(c + 2).replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || '';
    if (!chips.some(C => C.keys.join() === keysIn.join())) chips.push({ keys: keysIn, act });
  }
  if (!chips.length) return false;
  const gap = 3, pad = 4, sp = textW(' ', fs);
  const keyW = C => C.keys.reduce((a, k, i) => a + textW(k, fs) + (i ? textW('/', fs) : 0), 0);
  const cut = (a, n) => (n <= 0 ? '' : a.length > n ? a.slice(0, n) : a);
  const rowW = n => chips.reduce((a, C) => a + keyW(C) + (cut(C.act, n) ? sp + textW(cut(C.act, n), fs, false) : 0) + pad * 2 + gap, -gap);
  let n = 12; while (n > 0 && rowW(n) > VW - 8) n = n > 5 ? n - 2 : n - 1;
  // (still too wide with keys alone: a second row above, split in half)
  const rows = rowW(0) > VW - 8 ? [chips.slice(0, Math.ceil(chips.length / 2)), chips.slice(Math.ceil(chips.length / 2))] : [chips];
  const h = fs + 4;
  rows.forEach((row, ri) => {
    const ry = y - (rows.length - 1 - ri) * (h + 2);
    const W = row.reduce((a, C) => a + keyW(C) + (cut(C.act, n) ? sp + textW(cut(C.act, n), fs, false) : 0) + pad * 2 + gap, -gap);
    let cx = Math.max(4, (VW - W) / 2);
    for (const C of row) {
      const a = cut(C.act, n), cw = keyW(C) + (a ? sp + textW(a, fs, false) : 0) + pad * 2;
      ctx.fillStyle = 'rgba(16,10,6,0.86)'; rrect(ctx, cx, ry - h / 2, cw, h, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(255,216,96,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, cx + 0.3, ry - h / 2 + 0.3, cw - 0.6, h - 0.6, 3); ctx.stroke();
      let kx = cx + pad;
      C.keys.forEach((k, i) => {
        if (i) { t1('/', kx, ry, '#c9c1a8', fs, 'left', true); kx += textW('/', fs); }
        const kw = textW(k, fs); t1(k, kx, ry, '#ffd860', fs, 'left', true);
        tapHint(k, kx, ry - fs / 2 - 1, kw, fs + 2, fs); kx += kw;
      });
      if (a) t1(a, kx + sp, ry, '#f4ecd8', fs, 'left', false);
      cx += cw + gap;
    }
  });
  return true;
}
// (E13: the safe floor for hint lines on touch, in game y, set by fit() below: about 16 px above the screen's bottom edge, clear of
// the phone's swipe-up gesture zone; a menu hint line below it is lifted, at most 8 game px)
TOUCH.hintFloor = VH;
{ const t1 = text;
  text = function (str, x, y, col, size = 10, align = 'center', bold) {
    const hint = TOUCH.on && !TOUCH.plain && typeof str === 'string' && size <= 9 && str.indexOf(': ') > 0 && window.GAME && (GAME.menu || GAME.scene !== 'world' || TOUCH.hintWorld);
    if (!hint) return t1.apply(this, arguments);
    { const lo = y + size / 2 + 2 - TOUCH.hintFloor; if (lo > 0) y -= Math.min(8, lo); }
    const W0 = textW(str, size, bold), xa = align === 'left' ? x : align === 'right' ? x - W0 : x - W0 / 2;
    // (E8: a line that would run off either edge becomes key chips)
    if ((xa < 2 || xa + W0 > VW - 2) && tHintChips(str, y, size, t1)) return;
    const r = t1.call(this, str, x, y, col, size, align, bold);
    // (TOUCH.hintWorld: a world prompt that asks for a key, such as the co-op loot roll, turns it on while it draws: touchkeys.js, E7)
    {
      const W = W0, x0 = xa;
      let at = 0;
      for (const seg of str.split('·')) {
        const s = seg.trim(), i = str.indexOf(s, at); at = i + s.length; if (!s || i < 0) continue;
        const c = s.indexOf(': '); if (c < 1 || c > 16) continue;
        const label = s.slice(0, c);
        if (!label.split(/\s*\/\s*|\s+/).some(tKeyCode)) continue;
        // each key inside the label, at its own place along the line
        let from = 0;
        for (const p of label.split(/\s*\/\s*|\s+/).filter(Boolean)) {
          const j = label.indexOf(p, from); from = j + p.length; if (j < 0 || !tKeyCode(p)) continue;
          tapHint(p, x0 + textW(str.slice(0, i + j), size, bold), y - size / 2 - 1, textW(p, size, bold), size + 2, size);
        }
      }
    }
    return r;
  };
}
// (only the finger that pressed the game moves the pointer: E15. Past the slop a waiting press clicks where it began, and the
// pointer follows from the next move on, so the click is not shifted: J6)
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' || e.pointerId !== TPRESS.id) return;
  const p = tGameXY(e);
  if (!TPRESS.fired && !TPRESS.long && Math.hypot(p.x - TPRESS.x, p.y - TPRESS.y) > TPRESS.slop) { TPRESS.moved = true; tPressFire(); return; }
  mouse.x = p.x; mouse.y = p.y;
});
// a finger lifts: the press it began ends (a short one clicks first, J6); another finger lifting leaves it alone (E15)
function tPressEnd(e, cancel) {
  if (e.pointerType === 'mouse') return;
  tLastTouch = performance.now();   // (the phone's pretend mouse click follows the lift, which can be long after a long press)
  if (TPRESS.id == null) { mouse.down = false; return; }   // (OK / BACK and the stick tap through without a tracked press)
  if (e.pointerId !== TPRESS.id) return;
  clearTimeout(TPRESS.timer);
  if (!cancel) tPressFire();
  TPRESS.id = null; mouse.down = false;
}
addEventListener('pointerup', e => tPressEnd(e, false));
// DRAG TO SCROLL (2026-11-27: lists only scrolled by mouse wheel, so a long list took one stick flick per row on a phone). In a
// menu, a finger dragged up or down the game turns into wheel steps, one per TDRAG.step game pixels.
const TDRAG = { step: 16, y: null, acc: 0 };
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && TPRESS.id === e.pointerId) { TDRAG.y = e.clientY; TDRAG.acc = 0; } });
cv.addEventListener('pointermove', e => {
  // (the pressing finger only, E15; a long press slides the tooltip, not the list: J6)
  if (e.pointerType === 'mouse' || e.pointerId !== TPRESS.id || TPRESS.long || TDRAG.y == null || !(window.GAME && GAME.menu)) return;
  const r = cv.getBoundingClientRect(), dy = (e.clientY - TDRAG.y) * VH / r.height; TDRAG.y = e.clientY; TDRAG.acc += dy;
  while (TDRAG.acc <= -TDRAG.step) { TDRAG.acc += TDRAG.step; mouse.wheel = (mouse.wheel || 0) + 1; }
  while (TDRAG.acc >= TDRAG.step) { TDRAG.acc -= TDRAG.step; mouse.wheel = (mouse.wheel || 0) - 1; }
});
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && (TPRESS.id == null || e.pointerId === TPRESS.id)) TDRAG.y = null; });
addEventListener('pointercancel', e => { if (e.pointerType !== 'mouse' && (TPRESS.id == null || e.pointerId === TPRESS.id)) TDRAG.y = null; tPressEnd(e, true); });
function touchOn() {
  if (TOUCH.on) return; TOUCH.on = true;
  // LIST2 item 12 (2026-11-28): text is Large on touch unless the player chose a size (settings.js textSizeSet); a touch laptop
  // without a coarse pointer gets it here. The text memo is emptied, as Large on touch is a little bigger than Large with a mouse.
  if (typeof SET !== 'undefined' && !SET.textSizeSet && SET.textSize !== 'large') SET.textSize = 'large';
  if (typeof TEXT_MEMO !== 'undefined') TEXT_MEMO.ts = null;
  // the ITEM BELT (hud.js) sat bottom right, under ATTACK and DASH, where it could not be seen or tapped (2026-11-20): on a touch screen it
  // moves to the clear space on the left below the HP pills, with bigger sockets; a tap on a socket uses that item.
  // At 62,98 it lay on top of the round radar (radar.js, centre 46,148, r 32), the user: "item menu placement on mobile is ontop of
  // mini map" (2026-11-20). It now sits just right of the radar, level with it. On a 16:9 phone the BAG / MAP / MEALS / MORE column
  // lies over the game's left edge and hid the radar, so both move right of that column, measured from the page (tick, below).
  if (typeof BELT !== 'undefined') Object.assign(BELT, { x: 84, y: 122, s: 27, gap: 4 });
  TOUCH.colR = 0;   // (the left button column's right edge, in game x; 0 when it is off the game, beside it)
  const radarX = () => Math.max(46, TOUCH.colR + 32 + 8);
  const css = document.createElement('style');
  css.textContent = `
    html, body, canvas { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
    #tc { position: fixed; inset: 0; pointer-events: none; z-index: 5; font: 700 12px "ZCH Pixel", "Fredoka", "Trebuchet MS", system-ui, sans-serif; color: #fff4d8; }
    #tc .b { position: absolute; pointer-events: auto; display: flex; align-items: center; justify-content: center; text-align: center; border-radius: 50%;
      background: rgba(34,22,14,0.55); border: 2px solid rgba(255,216,96,0.65); box-shadow: 0 2px 8px rgba(0,0,0,0.45); line-height: 1.05; }
    #tc .b.on { background: rgba(255,216,96,0.45); border-color: #fff; }
    #tc .b.sq { border-radius: 10px; }
    #tc .b[data-id="bag"], #tc .b[data-id="map"], #tc .b[data-id="tower"], #tc .b[data-id="meal"] { background: rgba(34,22,14,0.78); }
    #tc .b.sq.on { background: rgba(255,216,96,0.45) !important; }
    #tc .stick { position: absolute; left: max(14px, env(safe-area-inset-left)); bottom: calc(20px + var(--sb, 0px)); width: 118px; height: 118px; border-radius: 50%; pointer-events: auto; touch-action: none; }
    #tc .stick::after { content: ''; position: absolute; inset: -14px; border-radius: 50%; }   /* (the thumb's area is a little bigger than the picture; 118 wide since 2026-12-28, was 100: "directional pad too small, make a bit bigger". With its area it still ends under the 152 px fit() keeps for it) */
    /* (2026-12-26, the user: "lets make it like a GBA directional keypad", then B, gold): a cross in the buttons' brown and gold; the
       arms you press light up. It is touched like the joystick it replaces: slide the thumb round it, between two arms walks diagonally */
    #tc .stick svg { position: absolute; left: -2px; top: -2px; width: 122px; height: 122px; pointer-events: none; opacity: 0.92; }
    #tc .stick .arm { fill: #4a2f1e; opacity: 0; } #tc .stick .tri { fill: #e8c070; } #tc .stick .cross { transition: transform 60ms; }
    #tc .stick .arm.on { opacity: 1; } #tc .stick .tri.on { fill: #fff6c8; }
    /* (2026-11-28, the user: "you removed the ability to scroll on phone with directional pad", then A: in menus the stick comes back
       at four fifths of its size, half see-through, low in the corner; js below: a quick tap on it goes to the menu) */
    #tc .stick.mini { transform: scale(0.68); transform-origin: left bottom; opacity: 0.5; bottom: calc(8px + var(--sb, 0px)); }
    #tc .hide { display: none; }
    #tc-turn { position: fixed; inset: 0; z-index: 9; display: none; align-items: center; justify-content: center; background: #0c0f16; color: #ffd860;
      font: 700 18px "ZCH Pixel", "Fredoka", "Trebuchet MS", system-ui, sans-serif; text-align: center; padding: 24px; }
    @media (orientation: portrait) { #tc-turn { display: flex; } }`;
  document.head.appendChild(css);
  const tc = document.createElement('div'); tc.id = 'tc';
  // (E13: a hidden probe reads the phone's bottom safe inset, env(safe-area-inset-bottom), in page px)
  const sbProbe = document.createElement('div');
  sbProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom, 0px);visibility:hidden;pointer-events:none';
  document.body.appendChild(sbProbe);
  const fit = () => {
    // SMALL PHONES (2026-11-27, improvement list E12): the zoom never went below 1, so on a phone ~360 px tall the MORE button ran
    // into the stick. The controls now scale with the screen from 0.6 up (a phone is about 390 px tall held sideways; a tablet gets
    // bigger buttons), and on a short screen they shrink until the left column (ends 238 px below the game's top) and the stick
    // (152 px tall from the bottom) fit one above the other. Settings TOUCH BUTTONS (small, normal, large) applies, within that cap.
    const sb = sbProbe.offsetHeight || 0, top0 = Math.max(0, cv.getBoundingClientRect().top);
    let z = Math.max(0.6, Math.min(1.6, Math.min(innerWidth, innerHeight) / 390)) * ((typeof SET !== 'undefined' && SET.tsize) || 1);
    // (2026-12-28: TOWER stands between the map and the meals, the user: "give tower it on tab on the side": the column ends 257 px down now, and the pad's own picture 138 up)
    z = Math.max(0.6, Math.min(z, (innerHeight - top0 - sb) / (257 + 145)));
    tc.style.zoom = String(z); tc.style.setProperty('--ct', (cv.getBoundingClientRect().top / z) + 'px');
    tc.style.setProperty('--sb', (sb / z) + 'px');
    // (E13: the hint floor in game y: 16 page px above the screen's bottom edge plus its safe inset, less any band below the game)
    { const g = cv.getBoundingClientRect(); if (g.height) TOUCH.hintFloor = VH - Math.max(0, 16 + sb - (innerHeight - g.bottom)) * VH / g.height; }
    // ☰ and ⛶ sit in the gap between the hero panel and the clock (game x ~190-250): at the top right they covered the
    // story and quest trackers (2026-11-08). Placed from the canvas itself, so any phone shape lines up.
    // (2026-12-07, the user: "menu button overlaps pact and crossing icon": the PACT and CROSS marks, invasion.js, now fill that
    // gap at game x 184-224. ☰ and ⛶ stand one above the other just right of them, game x 227-252 and y 3-50, sized from the
    // canvas so they always fit there: clear of the marks, the clock and the lines under it.)
    const r = cv.getBoundingClientRect(), k = r.width / VW;
    const bw = Math.min(40 * z, 25 * k), bh = Math.min(32 * z, (47 * k - 3) / 2);
    tc.style.setProperty('--tbx', ((r.left + 227 * k) / z) + 'px'); tc.style.setProperty('--tby', ((r.top + 3 * k) / z) + 'px');
    tc.style.setProperty('--tbw', (bw / z) + 'px'); tc.style.setProperty('--tbh', (bh / z) + 'px'); tc.style.setProperty('--tbf', Math.max(9, bh * 0.62 / z) + 'px'); };   // (--ct: where the game starts, below any letterbox band, so the left column clears the HUD)   // (a phone is about 390 px tall held sideways; a tablet gets bigger buttons)
  fit(); addEventListener('resize', fit); TOUCH.refit = () => { fit(); if (TOUCH.potion && TOUCH.potion.place) TOUCH.potion.place(); };
  // (E18, 2026-11-27: a phone turning, its address bar sliding or its keyboard opening changes the visual viewport without always
  // firing resize: the controls re-fit then too, and once more a moment later, when the new size has settled)
  { let again = 0; const later = () => { fit(); clearTimeout(again); again = setTimeout(fit, 300); };
    addEventListener('orientationchange', later); if (window.visualViewport) visualViewport.addEventListener('resize', later); }   // (pointer capture can fail for an odd pointer: a press must never depend on it)
  document.body.appendChild(tc);
  const turn = document.createElement('div'); turn.id = 'tc-turn'; turn.textContent = '↻ Turn your device sideways to play'; document.body.appendChild(turn);
  TOUCH.ends = [];
  // a button: held keys stay down while the finger is on it
  const btn = (id, label, css, opts = {}) => {
    const b = document.createElement('div'); b.className = 'b' + (opts.sq ? ' sq' : ''); b.innerHTML = label; b.dataset.id = id; Object.assign(b.style, css); tc.appendChild(b);
    let code = null;
    // (opts.pass, 2026-11-27, improvement list E6: OK and BACK in a menu hand a tap that lands on the menu's own button, or on a key
    // named in a hint, through to the game, so they never cover what is under them)
    if (opts.pass) b.addEventListener('pointerdown', e => { const P = tGamePt(e); if (P && opts.pass(P)) { e.preventDefault(); e.stopImmediatePropagation(); tCanvasTap(P.x, P.y); } });
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} code = (tKey[id] || (() => null))(); tDown(code); b.classList.add('on'); if (opts.tap) { setTimeout(() => tUp(code), 60); } });
    const end = () => { if (code) tUp(code); code = null; b.classList.remove('on'); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('lostpointercapture', end);
    TOUCH.ends.push(end);   // (E15: let go when the game goes to the background)
    return b;
  };
  // (OK / BACK let a tap through in a menu when it lands on a menu button that is not a big panel, or on a hint's keycap: E6)
  function tPassOK(P) {
    if (!(window.GAME && GAME.menu)) return false;
    if (tapHintFind(P.x, P.y, true)) return true;
    const b = clkAt(P.x, P.y); return !!b && b.w * b.h < VW * VH * 0.35;
  }
  // (E13: every bottom edge sits above the phone's bottom safe inset, --sb, set by fit(); the lowest controls keep 18-20 px from the
  // edge, out of the swipe-up gesture zone. The stick was 14 px up, DASH 18)
  // (2026-12-01, the user: "Back and ok button are over lapping in hub and other areas": right was max(v, the safe inset), so on a
  // phone with a camera cut-out on the right every button nearer the edge than the cut-out was pushed to the same line and they
  // stacked. Now each keeps its own distance from the safe edge: v + the inset.)
  const R = (v, b, w) => ({ right: `calc(${v}px + env(safe-area-inset-right, 0px))`, bottom: `calc(${b}px + var(--sb, 0px))`, width: w + 'px', height: w + 'px' });
  // (2026-12-24, the user: the bag picture and the three dots "look ugly, revert it back to original": BAG and MORE are words again, as
  // they were; MAP and MEALS keep their pictures. Later that day the user made a backpack of their own with Gemini: BAG shows it. TX: a word button's place, L: a picture's)
  const TX = (top, w = 62) => ({ left: 'max(8px, env(safe-area-inset-left))', top: `calc(var(--ct, 0px) + ${top}px)`, width: w + 'px', height: '30px' });
  const L = top => ({ left: 'max(8px, env(safe-area-inset-left))', top: `calc(var(--ct, 0px) + ${top}px)`, width: '65px', height: '33px', boxSizing: 'border-box', background: '' });   // (a column down the left edge, clear of the HUD panels)
  const ui = {
    atk: btn('atk', 'ATTACK', R(22, 24, 84)),
    dash: btn('dash', 'DASH', R(118, 22, 58)),
    block: btn('block', 'BLOCK', R(22, 120, 58)),
    layer: btn('layer', 'LAYER', R(118, 92, 54)),
    s0: btn('s0', '', R(186, 22, 46)), s1: btn('s1', '', R(184, 76, 46)), s2: btn('s2', '', R(176, 130, 46)),   // (LIST2 item 14: the card's own picture, below)
    talk: btn('talk', 'TALK', R(90, 158, 50), { tap: true }),
    ok: btn('ok', 'OK', R(22, 40, 70), { tap: true, pass: tPassOK }), back: btn('back', 'BACK', R(108, 24, 58), { tap: true, pass: tPassOK }),
    // POTION (2026-11-27, improvement list E7): the P key's quick potion; shows in a fight while a potion is in the bag
    // (2026-12-24, the user: "have the option to move the potion button around or get rid of it with a small x": below, tPotion)
    potion: btn('potion', '', R(240, 158, 42)),
    menu: btn('menu', '☰', { top: 'var(--tby, 8px)', left: 'var(--tbx, 200px)', width: 'var(--tbw, 36px)', height: 'var(--tbh, 30px)', fontSize: 'var(--tbf, 14px)', boxSizing: 'border-box' }, { sq: true, tap: true }),
    bag: btn('bag', '', L(94), { sq: true, tap: true }), map: btn('map', '', L(128), { sq: true, tap: true }),
    meal: btn('meal', '', L(162), { sq: true, tap: true }), more: null,
  };
  // LIST2 item 14 (2026-11-28): the spell buttons read Q / E / R, which mean nothing on a phone. Each now shows the HUD's own slot for
  // that card (its monster picture, element glow, rank ring, MP cost and cooldown sweep: hud.js skillSlot), copied from the screen
  // as the spell bar draws (tSpellDraw, below); an empty slot shows a faint +.
  TOUCH.spellIc = ['s0', 's1', 's2'].map(id => {
    const b = ui[id], c = document.createElement('canvas'), plus = document.createElement('span');
    c.width = c.height = 96;   // (drawn for the button since 2026-12-23, so it can be sharper than a copy off the screen)
    Object.assign(c.style, { position: 'absolute', left: '4px', top: '4px', width: '38px', height: '38px', borderRadius: '9px', pointerEvents: 'none', display: 'none' });
    plus.textContent = '+'; Object.assign(plus.style, { fontSize: '20px', opacity: '0.45', pointerEvents: 'none' });
    b.appendChild(c); b.appendChild(plus);
    return { b, c, g: c.getContext('2d'), plus, had: null };
  });
  // the pictures (assets/ui/hud_*.png, credits in hud_icons-LICENSE.txt), one art pixel to one page pixel of the button
  const pic = (b, path, label) => {
    const c = document.createElement('canvas'); c.width = c.height = 1; Object.assign(c.style, { imageRendering: 'pixelated', pointerEvents: 'none', display: 'block' });
    b.appendChild(c); b.title = label; b.setAttribute('role', 'button'); b.setAttribute('aria-label', label);
    (function put(n) { const im = img(path); if (im && im.complete && im.naturalWidth) { c.width = im.naturalWidth; c.height = im.naturalHeight; c.style.width = c.width + 'px'; c.style.height = c.height + 'px'; c.getContext('2d').drawImage(im, 0, 0); } else if (n < 200) setTimeout(put, 300, n + 1); })(0);
  };
  pic(ui.bag, 'assets/ui/hud_bag.png', 'Bag'); pic(ui.map, 'assets/ui/hud_map.png', 'Map'); pic(ui.meal, 'assets/ui/hud_meals.png', 'Meals'); pic(ui.potion, 'assets/ui/hud_potion.png', 'Potion');
  // THE POTION BUTTON: a tap drinks; hold it a moment (or push it) and it moves with the finger, its place kept on this device
  // (SET.potAt: the button's middle as a share of the screen); the small x takes it away (SET.potHide), MORE > POTION brings it back
  const tPotion = TOUCH.potion = { id: null, moved: false, hold: 380, slop: 12 };
  tPotion.place = () => {
    const A = SET.potAt, s = ui.potion.style, z = parseFloat(tc.style.zoom) || 1; if (!A) { Object.assign(s, { left: '', top: '' }, R(240, 158, 42)); return; }
    const w = innerWidth / z, h = innerHeight / z, x = Math.max(4, Math.min(w - 46, A.x * w - 21)), y = Math.max(10, Math.min(h - 50, A.y * h - 21));
    Object.assign(s, { right: 'auto', bottom: 'auto', left: x + 'px', top: y + 'px', width: '42px', height: '42px' });
  };
  tPotion.show = (on, G) => { SET.potHide = !on; if (on) delete SET.potAt; setSave(); tPotion.place(); if (G && G.toast) G.toast(on ? 'Potion button on: hold it to move it' : 'Potion button hidden (MORE: POTION)', '#c9c1a8'); };
  { const x = document.createElement('div'); x.textContent = '×'; x.dataset.id = 'potionX'; x.setAttribute('aria-label', 'Hide the potion button');
    Object.assign(x.style, { position: 'absolute', right: '-8px', top: '-8px', width: '17px', height: '17px', borderRadius: '50%', background: '#1a120c', border: '1.5px solid #ffd860', color: '#fff4d8', fontSize: '14px', lineHeight: '16px', textAlign: 'center', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: '1px', pointerEvents: 'auto' });
    // (a little wider to the touch than it looks)
    const pad = document.createElement('div'); Object.assign(pad.style, { position: 'absolute', inset: '-7px -9px -3px -3px', borderRadius: '50%' }); x.appendChild(pad);
    x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tPotion.show(false, window.GAME); }); ui.potion.appendChild(x); }
  ui.potion.addEventListener('pointerdown', e => { Object.assign(tPotion, { id: e.pointerId, moved: false, x0: e.clientX, y0: e.clientY, t0: performance.now() }); });
  ui.potion.addEventListener('pointermove', e => {
    if (tPotion.id !== e.pointerId) return;
    if (!tPotion.moved && (Math.hypot(e.clientX - tPotion.x0, e.clientY - tPotion.y0) > tPotion.slop || (performance.now() - tPotion.t0 > tPotion.hold && Math.hypot(e.clientX - tPotion.x0, e.clientY - tPotion.y0) > 3))) tPotion.moved = true;
    if (tPotion.moved) { SET.potAt = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; tPotion.place(); }
  });
  const potEnd = (e, ok) => {
    if (tPotion.id !== e.pointerId) return; tPotion.id = null;
    if (tPotion.moved) { setSave(); return; }
    if (!ok || performance.now() - tPotion.t0 > 900) return;   // (held still a long time: not a drink)
    const G = window.GAME, pr = G && G.profile; if (!G || G.menu || typeof quickPotion !== 'function') return;
    const q = quickPotion(pr); if (q && typeof useBeltEntry === 'function') useBeltEntry(G, q); else if (G.toast) G.toast('No potions: monsters and chests drop them', '#c9c1a8');
  };
  ui.potion.addEventListener('pointerup', e => potEnd(e, true)); ui.potion.addEventListener('pointercancel', e => potEnd(e, false));
  addEventListener('resize', () => setTimeout(tPotion.place, 60)); tPotion.place();
  // MORE: the screens that have a pill or a key of their own
  const more = document.createElement('div'); Object.assign(more.style, { position: 'absolute', left: 'calc(max(8px, env(safe-area-inset-left)) + 58px)', top: 'calc(var(--ct, 0px) + 94px)', display: 'none', gap: '6px', flexWrap: 'wrap', width: '294px', pointerEvents: 'auto' }); tc.appendChild(more);
  ui.more = btn('moreBtn', 'MORE', { ...TX(227), height: '26px' }, { sq: true });
  ui.tower = btn('tower', '', L(162), { sq: true, tap: true }); pic(ui.tower, 'assets/ui/hud_tower.png', 'Tower');   // (the Abyss Tower, out of MORE into a place of its own, "inbetween map and food tab")
  // (locked: the meals and MORE close the gap. Where the tower can't be entered, a house or a cave, it stays in its place and fades)
  const tCol = on => { if (tc._tow === on) return; tc._tow = on; const at = (b, y) => { b.style.top = `calc(var(--ct, 0px) + ${y}px)`; }; at(ui.meal, on ? 196 : 162); at(ui.more, on ? 230 : 196); };
  ui.more.addEventListener('pointerdown', () => { more.style.display = more.style.display === 'none' ? 'flex' : 'none'; });
  const moreBtns = {};   // (a locked system's button hides, as BLOCK and LAYER do: unlocks.js)
  for (const [id, label] of [['partner', 'PARTNER'], ['pets', 'PETS'], ['log', 'LOG'], ['titles', 'TITLES'], ['workshop', 'WORKSHOP'], ['sets', 'SETS'], ['season', 'SEASON'], ['book', 'BOOK'], ['hub', 'HUB'], ['chat', 'CHAT'], ['emote', 'EMOTE'], ['potShow', 'POTION'], ['beltShow', 'ITEM SLOT']]) {
    // (36 px tall, was 30: improvement list E9. CHAT and EMOTE, online co-op only, open the quick-chat and emote wheels: E7, 2026-11-27)
    const b = btn(id, label, { position: 'relative', width: '68px', height: '36px', fontSize: '10px' }, { sq: true, tap: true }); more.appendChild(b);
    b.addEventListener('pointerup', () => { more.style.display = 'none'; });
    if (id === 'log') b.addEventListener('pointerdown', () => { const G = window.GAME; if (G && !G.menu && G.scene === 'world' && G.world && (typeof unlocked !== 'function' || unlocked(G.profile, 'log'))) G.openMenu(logMenu()); });   // (opens the log at once: a quick X press could be missed)
    // (2026-12-24: the potion button and the item slot, brought back or hidden from here)
    if (id === 'potShow') b.addEventListener('pointerdown', () => tPotion.show(!!SET.potHide, window.GAME));
    if (id === 'beltShow') b.addEventListener('pointerdown', () => { if (typeof BELTMOVE !== 'undefined') BELTMOVE.setHidden(!SET.beltHide, window.GAME); });
    moreBtns[id] = b;
  }
  const full = document.createElement('div'); full.className = 'b sq'; full.innerHTML = '⛶'; Object.assign(full.style, { top: 'calc(var(--tby, 8px) + var(--tbh, 30px) + 3px)', left: 'var(--tbx, 200px)', width: 'var(--tbw, 36px)', height: 'var(--tbh, 30px)', fontSize: 'var(--tbf, 14px)', boxSizing: 'border-box' }); tc.appendChild(full);
  // (E18, 2026-11-27: no ⛶ where it can do nothing: in the Android app, already full screen, and where the page has no
  // Fullscreen API at all, as on an iPhone's Safari)
  { const d = document.documentElement, native = (() => { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { return false; } })();
    if (native || !d.requestFullscreen || document.fullscreenEnabled === false) full.classList.add('hide'); }
  full.addEventListener('pointerdown', e => { e.preventDefault(); const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (d.requestFullscreen) d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); });
  // the joystick: holds W/A/S/D (which also move the choice in menus)
  const stick = document.createElement('div'); stick.className = 'stick'; tc.appendChild(stick);
  { const plus = 'M23 6h20v17h17v20h-17v17h-20v-17h-17v-20h17z', arm = { u: '24,7', d: '24,41', l: '7,24', r: '41,24' }, tri = { u: '33,10 38,17 28,17', d: '33,56 38,49 28,49', l: '10,33 17,28 17,38', r: '56,33 49,28 49,38' };
    stick.innerHTML = `<svg viewBox="0 0 66 66"><path d="${plus}" transform="translate(0 1.6)" fill="rgba(0,0,0,0.55)"/><g class="cross" shape-rendering="crispEdges"><path d="${plus}" fill="#2c1b14" stroke="#d8a848" stroke-width="1.4"/><path d="M24.2 22V7.2h17.6M7.2 41V24.2H23M43 24.2h15.8" fill="none" stroke="#6d4a2c"/>`
      + Object.keys(arm).map(k => { const [x, y] = arm[k].split(','); return `<rect class="arm" data-k="${k}" x="${x}" y="${y}" width="18" height="18"/>`; }).join('') + '<circle cx="33" cy="33" r="6" fill="#1d110c" stroke="#8a6428" shape-rendering="auto"/>'
      + Object.keys(tri).map(k => `<polygon class="tri" data-k="${k}" points="${tri[k]}" shape-rendering="auto"/>`).join('') + '</g></svg>'; }
  const padParts = [...stick.querySelectorAll('[data-k]')], padCross = stick.querySelector('.cross');
  const padShow = on => { for (const e of padParts) e.classList.toggle('on', on.includes(e.dataset.k)); const v = (a, b) => (on.includes(b) ? 1 : 0) - (on.includes(a) ? 1 : 0); padCross.style.transform = on ? `translate(${v('l', 'r') * 0.8}px, ${v('u', 'd') * 0.8}px)` : ''; };
  let sid = null; const held = new Set();
  const setDirs = (dx, dy) => {
    const want = new Set(), S = TOUCH.stick, n = Math.hypot(dx, dy) / S.r;
    TOUCH.vec = n > S.pad ? { x: dx / S.r, y: dy / S.r } : null;   // (how far the thumb is from the middle: vehicles.js steers and sets the throttle by it)
    // (in a menu the stick presses the arrow keys: W/A/S/D are actions in some menus, S sells and A awakens; 2026-11-27)
    const D = window.GAME && GAME.menu ? { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' } : TOUCH.dirs;
    let lit = '';
    if (n > S.pad) { const ax = dx / Math.max(1, Math.hypot(dx, dy)), ay = dy / Math.max(1, Math.hypot(dx, dy)); if (ax > 0.38) lit += 'r'; if (ax < -0.38) lit += 'l'; if (ay > 0.38) lit += 'd'; if (ay < -0.38) lit += 'u'; for (const q of lit) want.add(D[q]); }
    for (const k of held) if (!want.has(k)) { tUp(k); held.delete(k); }
    for (const k of want) if (!held.has(k)) { tDown(k); held.add(k); }
    padShow(lit);
  };
  const stickAt = e => { const r = stick.getBoundingClientRect(); setDirs(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); };
  // (2026-11-27, improvement list E7: the co-op quick-chat and emote wheels open under the stick; a tap on one of their rows, or on any
  // key named in a hint there, picks it instead of grabbing the stick)
  stick.addEventListener('pointerdown', e => { const P = tGamePt(e); if (P && sid == null && tapHintFind(P.x, P.y, true)) { e.preventDefault(); e.stopImmediatePropagation(); tapHintAt(P.x, P.y, true); } }, true);
  // (2026-11-28) the small menu stick: it only steers once held a moment or pushed; a quick tap on it is a tap on the menu below
  // (2026-12-27, the user: "when in bag or any menu the directional pad still needs to slide down tapping it doesnt work"): a press on one of
  // its four arms steers at once, so a tap is one step; only the empty corners round the cross and its middle let a tap through
  const onArm = e => { const r = stick.getBoundingClientRect(), x = Math.abs((e.clientX - r.left) / r.width - 0.5), y = Math.abs((e.clientY - r.top) / r.height - 0.5); return Math.min(x, y) < 0.19 && Math.max(x, y) > 0.1 && Math.max(x, y) < 0.56; };
  const MSTICK = { holdMs: 140, move: 10, t0: 0, x0: 0, y0: 0, live: true };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (_) {}
    const mini = stick.classList.contains('mini'); MSTICK.t0 = performance.now(); MSTICK.x0 = e.clientX; MSTICK.y0 = e.clientY; MSTICK.live = !mini || onArm(e); if (MSTICK.live) stickAt(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId !== sid) return;
    if (!MSTICK.live && (performance.now() - MSTICK.t0 > MSTICK.holdMs || Math.hypot(e.clientX - MSTICK.x0, e.clientY - MSTICK.y0) > MSTICK.move)) MSTICK.live = true;
    if (MSTICK.live) stickAt(e); });
  const stickEnd = () => { sid = null; setDirs(0, 0); };
  stick.addEventListener('pointerup', e => {
    const tap = !MSTICK.live && stick.classList.contains('mini'); stickEnd();
    if (tap) { const P = tGamePt(e); if (P) tCanvasTap(P.x, P.y); }
  });
  stick.addEventListener('pointercancel', stickEnd);
  // LET GO IN THE BACKGROUND (2026-11-27, improvement list E15): a stick direction held while the phone switched apps stayed held on
  // return, and the hero walked on alone. When the page is hidden, loses focus or is put away, every touch control lets go.
  TOUCH.releaseAll = () => {
    try { stickEnd(); } catch (_) {}
    for (const f of TOUCH.ends) try { f(); } catch (_) {}
    for (const c of [...TOUCH.held]) tUp(c);
    clearTimeout(TPRESS.timer); TPRESS.id = null; TDRAG.y = null; mouse.down = false;
    if (typeof BELTMOVE !== 'undefined') BELTMOVE.drag = null;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) TOUCH.releaseAll(); });
  addEventListener('blur', () => TOUCH.releaseAll()); addEventListener('pagehide', () => TOUCH.releaseAll());
  // which buttons show: the fight set in the world and the arena, OK/BACK in menus; locked systems hide theirs
  // (E16, 2026-11-27: every write below happens only when its value changed, and tick runs once per drawn game frame, from
  // endFrameInput, instead of its own requestAnimationFrame loop at the screen's full refresh rate)
  const show = (el, on) => { on = !!on; if (el._shown !== on) { el._shown = on; el.classList.toggle('hide', !on); } };
  const setTxt = (el, s) => {
    if (el._txt === s) return; el._txt = s;
    // (only the label's own text: a hint badge inside the button, reacthint.js, stays)
    const f = el.firstChild; if (f && f.nodeType === 3) f.data = s; else el.insertBefore(document.createTextNode(s), f);
  };
  const setMore = v => { if (more.style.display !== v) more.style.display = v; };
  const tick = () => {
    const G = window.GAME, play = G && !G.menu && (G.scene === 'world' || G.scene === 'arena'), pr = G && G.profile;
    const open = id => (typeof unlocked === 'function' && pr ? unlocked(pr, id) : true);
    // a peaceful place (town, a house; not the dojo or a rock cave): the attack keys only talk there, so the phone shows TALK
    // alone instead of an ATTACK that does the same thing (and spells, block and Layer, which do nothing there). 2026-11-08
    const w = G && G.world, hp = w && w.player, calm = play && G.scene === 'world' && !!hp && (w.interior ? !w.dojoRoom && !w.rockCave && !w.rcRuins && !w.rcFight : !w.cave && !w.rift && typeof inTown === 'function' && inTown(hp.x));
    for (const id of ['atk', 's0', 's1', 's2']) show(ui[id], play && !calm); show(ui.dash, play);
    show(ui.block, play && !calm && open('block')); show(ui.layer, play && !calm && open('layer'));
    show(ui.talk, play && G.scene === 'world');
    if (ui.talk._calm !== calm) { ui.talk._calm = calm; Object.assign(ui.talk.style, calm ? R(22, 24, 84) : R(90, 158, 50)); ui.talk.style.fontSize = calm ? '15px' : ''; }   // (in town TALK sits where ATTACK is, big, under the thumb)
    for (const id of ['bag', 'map', 'meal', 'more']) show(ui[id], play && (G.scene === 'world' || (id === 'bag' && typeof zhBagOn === 'function' && zhBagOn())));   // (BAG in the Training Hall too, 2026-12-28)
    const towOn = open('tower'), towHere = !!(w && w.overworld && !w.interior && !w.cave && !w.rift); if (play) tCol(towOn); show(ui.tower, !!(play && G.scene === 'world' && towOn));   // (towHere: where its key works, main.js KeyU)
    // (2026-12-01, the user picked "fade in fights" for the buttons down the left: in a fight or on the move they fade to about a
    // third, still tappable, and come back after a moment standing still: hud.js sideFadeAlpha)
    { const fa = typeof sideFadeAlpha === 'function' && play && G.scene === 'world' ? Math.max(0.35, sideFadeAlpha()) : 1, o = fa > 0.99 ? '' : fa.toFixed(2);
      for (const id of ['bag', 'map', 'meal', 'more', 'tower']) { const v = id === 'tower' && !towHere ? '0.35' : o; if (ui[id] && ui[id].style.opacity !== v) ui[id].style.opacity = v; } }
    // the radar (radar.js loads after this file) and the item belt keep clear of the left column: checked every 20 frames
    tc._n = (tc._n || 0) + 1;
    if (play && (G.scene === 'world' || ui.bag._shown) && tc._n % 20 === 1) {
      const cr = cv.getBoundingClientRect(), br = ui.bag.getBoundingClientRect();
      TOUCH.colR = br.width && cr.width ? Math.max(0, (br.right - cr.left) * VW / cr.width) : 0;
      // (2026-12-26: on a squarer screen the column lies over the game: the partner's panel and the buff list start right of it)
      { const lx = TOUCH.colR > 0 ? Math.round(TOUCH.colR) + 4 : 6; if (typeof BUFF_LIST !== 'undefined') BUFF_LIST.x = lx; if (typeof HERO_P !== 'undefined') HERO_P.hud.x = lx; }
      if (typeof RADAR !== 'undefined' && !RADAR._touch) { RADAR._touch = true; RADAR.at = () => ({ x: radarX(), y: 148 }); }
      if (typeof BELT !== 'undefined') BELT.x = radarX() + 32 + 6;
    }
    if (!(play && G.scene === 'world')) setMore('none');
    for (const [id, uid] of [['log', 'log'], ['titles', 'log'], ['workshop', 'workshop'], ['sets', 'sets'], ['season', 'season']]) if (moreBtns[id]) show(moreBtns[id], open(uid));
    { const net = !!(G && G.net) && !(typeof coopOn === 'function' && coopOn(G)); show(moreBtns.chat, net); show(moreBtns.emote, net); }
    // (the POTION button: in a fight in the world while the bag holds a potion, looked up every 20 frames; E7)
    if (tc._n % 20 === 1) tc._pot = !!(play && G.scene === 'world' && !calm && typeof quickPotion === 'function' && quickPotion(pr));
    show(ui.potion, !!tc._pot && !SET.potHide && play && G.scene === 'world' && !calm);
    show(ui.menu, play || !!(G && G.menu)); show(ui.ok, !play); show(ui.back, !play);
    // OK / BACK IN MENUS (2026-11-27, improvement list E6): smaller and tucked into the bottom-right corner, a little see-through, while
    // a menu is open (they sat over the bag's grid, ALL STATS and the Season claim); taps on a menu button go through them (tPassOK)
    { const inMenu = !!(G && G.menu);
      if (tc._menuLay !== inMenu) { tc._menuLay = inMenu;
        Object.assign(ui.ok.style, inMenu ? R(6, 18, 46) : R(22, 40, 70)); Object.assign(ui.back.style, inMenu ? R(68, 21, 40) : R(108, 24, 58));   // (BACK 68 / 108 from the edge, was 58 / 104: 2 px from OK in menus, 2026-12-01)   // (18 px up, was 6: E13)
        ui.ok.style.opacity = ui.back.style.opacity = inMenu ? '0.8' : ''; ui.ok.style.fontSize = ui.back.style.fontSize = inMenu ? '11px' : ''; } }
    // ☰ and ⛶ sat on top of the bag's tabs, the hub's title and the title logo (2026-11-20, the user: "full screen and setting tab
    // sits ontop of the bag menu"). Outside play in the world they move to the screen's top-left corner, off the game, stacked
    // (2026-11-28: back in menus as a small faded stick, so lists scroll again; still none over a talk box, where it hid the speaker)
    { const mini = !!(G && G.menu); show(stick, !(G && G.menu && G.menu.type === 'dialog')); if (stick._mini !== mini) { stick._mini = mini; stick.classList.toggle('mini', mini); } }
    // (was: no stick in menus, 2026-11-27: it covered buttons there and swallowed taps; a tap picks)   // (a talk box only needs OK: the stick covered the speaker's picture, 2026-11-20)
    const corner = !(play && G.scene === 'world');
    if (tc._corner !== corner) { tc._corner = corner;
      Object.assign(ui.menu.style, corner ? { top: 'max(6px, env(safe-area-inset-top))', left: 'max(6px, env(safe-area-inset-left))', width: '36px', height: '30px', fontSize: '', boxSizing: '' } : { top: 'var(--tby, 8px)', left: 'var(--tbx, 200px)', width: 'var(--tbw, 36px)', height: 'var(--tbh, 30px)', fontSize: 'var(--tbf, 14px)', boxSizing: 'border-box' });
      Object.assign(full.style, corner ? { top: 'calc(max(6px, env(safe-area-inset-top)) + 38px)', left: 'max(4px, env(safe-area-inset-left))', width: '40px', height: '34px', fontSize: '', boxSizing: '' } : { top: 'calc(var(--tby, 8px) + var(--tbh, 30px) + 3px)', left: 'var(--tbx, 200px)', width: 'var(--tbw, 36px)', height: 'var(--tbh, 30px)', fontSize: 'var(--tbf, 14px)', boxSizing: 'border-box' }); }
    // (LIST2 item 14: the key letters are gone from the spell buttons; tSpellDraw draws the card there instead)
    // (HELD STICK REPEATS in menus, 2026-11-27: holding a direction moved the choice once; now after 350 ms it steps every 110 ms)
    { const t = performance.now(); if (G && G.menu && held.size) { if (!tc._repT0) tc._repT0 = t; else if (t - tc._repT0 > 350 && t - (tc._repLast || 0) > 110) { tc._repLast = t; for (const k of held) pressed.add(k); } } else tc._repT0 = 0; }
  };
  // (E16: driven from the game's frame; TOUCH.tick lets beltmove.js's ITEMS button ride on the same frame)
  TOUCH.tick = tick; TOUCH.after = [];
  { const ef = endFrameInput; endFrameInput = (...a) => {
      try { tick(); } catch (e) {}
      for (const f of TOUCH.after) try { f(); } catch (e) {}
      return ef(...a);
    }; }
  tick();
}
// LIST2 item 14 (2026-11-28): each spell button on the phone shows the HUD's own slot for that card. Until 2026-12-23 the slot was
// copied off the screen every other HUD redraw. Lag report FJZQE9: wherever you fight, the phone hitched 50-67 ms on exactly that
// beat (every 102-136 ms), while towns and menus, where these buttons are hidden, ran at 56-60 fps: a copy off the canvas being
// drawn makes the graphics chip finish it and set a whole copy of it aside. Now each button draws its slot itself, and only when
// what it shows has changed. What the bar drew is taken down as it draws (skillSlot's own arguments, and the little WEAK / CHAIN
// chips laid on the slots) and drawn again on the button. Only your own bar (the labels of the keys the phone presses, tMap).
const TSPELL = { gap: 5, rec: null, chips: null, draws: 0 };
if (typeof skillSlot === 'function') { const base = skillSlot; skillSlot = function (...a) { if (TSPELL.rec) TSPELL.rec.push(a); return base.apply(this, a); }; }
if (typeof reactChip === 'function') { const base = reactChip; reactChip = function (...a) { if (TSPELL.chips) TSPELL.chips.push({ t: ctx.getTransform(), al: ctx.globalAlpha, a }); return base.apply(this, a); }; }
// what a slot shows, in a few words: the same words, the same picture. Moving parts count in steps: the cooldown's sweep and number
// five times a second, a card just cast, just ready or tapped too early 16 times a second for its moment, a rainbow rank 4 times.
function tSpellSig(q, chips, now) {
  const [, , , card, el, , o = {}] = q, fresh = t => t && now - t < 700;
  return [card ? card.sp + '.' + card.tier : '-', el || '', o.mp, o.cd > 0 ? 'c' + (o.cdText ? Math.floor(parseFloat(o.cdText) * 5) : Math.round(o.cd * 24)) : 0, o.noMp ? 1 : 0, o.hush ? 1 : 0, o.picked ? 1 : 0, o.selectable ? 1 : 0,
    fresh(o.popT) || fresh(o.pokeT) || fresh(o.readyT) ? Math.floor(now / 60) : 0, card && card.tier === 9 ? Math.floor(now / 250) : 0, chips].join('|');
}
function tSpellDraw(rec, chips, t, now) {
  const S = TOUCH.spellIc; if (!S || !rec || rec.length < 3) return;
  for (let i = 0; i < 3; i++) {
    const I = S[i], q = rec[i], has = !!q[3];
    if (I.had !== has) { I.had = has; I.sig = ''; I.c.style.display = has ? '' : 'none'; I.plus.style.display = has ? 'none' : ''; }
    if (!has || I.b._shown === false) continue;
    const [x, y, s] = q, X = t.a * x + t.e, Y = t.d * y + t.f, W = t.a * s;
    const mine = (chips || []).map(c => ({ dx: (c.t.e - X) / t.a, dy: (c.t.f - Y) / t.a, k: c.t.a / t.a, al: Math.round(c.al * 4) / 4, a: c.a })).filter(c => c.dx > -4 && c.dy > -8 && c.dx < W / t.a + 1 && c.dy < W / t.a + 1);
    const sig = tSpellSig(q, mine.map(c => [c.a[0] && c.a[0].id || JSON.stringify(c.a).length, Math.round(c.dx), Math.round(c.dy), c.al].join(',')).join(';'), now) + '|' + Math.floor((now + i * 700) / 2000);   // (and anew every 2 s, so a picture that was still loading comes in)
    if (I.sig === sig) continue;
    I.sig = sig; TSPELL.draws++;
    const g = I.g, k = I.c.width / (s + 4), keep = ctx, rec0 = TSPELL.rec, ch0 = TSPELL.chips, hb = typeof HUDL !== 'undefined' ? HUDL.on : null;
    TSPELL.rec = TSPELL.chips = null; if (hb != null) HUDL.on = false;   // (the kept slot pictures sit on the bar's own pixels: drawn live here)
    ctx = g; g.save();
    try {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, I.c.width, I.c.height); g.setTransform(k, 0, 0, k, k * 2, k * 2); g.imageSmoothingEnabled = keep.imageSmoothingEnabled;
      skillSlot(0, 0, s, q[3], q[4], q[5], Object.assign({}, q[6], { key: '' }));
      for (const c of mine) { g.save(); g.translate(clamp(c.dx, 4, s - 3), Math.max(c.dy, 4)); g.scale(c.k, c.k);   // (a chip peeks out over the bar's slot: on the button it is moved in, so none of it is cut off)
        g.globalAlpha = c.al; g.imageSmoothingEnabled = false; reactChip(...c.a); g.restore(); }
    } catch (e) { I.sig = ''; } finally { g.restore(); ctx = keep; TSPELL.rec = rec0; TSPELL.chips = ch0; if (hb != null) HUDL.on = hb; }
  }
}
if (typeof drawSpellBar === 'function') { const base = drawSpellBar; drawSpellBar = function (a, keysLbl, cx, y, now) {
  if (!(TOUCH.on && TOUCH.spellIc && a && keysLbl === tMap().labels)) return base.apply(this, arguments);
  const t = ctx.getTransform(), rec = TSPELL.rec = [], chips = TSPELL.chips = []; let r;
  try { r = base.apply(this, arguments); } finally { TSPELL.rec = TSPELL.chips = null; }
  try { tSpellDraw(rec, chips, t, now); } catch (e) {}
  return r;
}; }
// VIBRATION: only once touch is on, on devices that can, and while the setting is on
const tBuzz = p => { if (TOUCH.on && navigator.vibrate && (typeof SET === 'undefined' || SET.vibe)) try { navigator.vibrate(p); } catch (e) {} };
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const G = window.GAME, me = G && G.world === world && def === world.player, hp0 = me ? def.hp : 0, r = dd(world, att, def, opts);
    if (me && def.hp < hp0) tBuzz(25);
    return r;
  };
  const ft = floatText;
  floatText = (world, x, y, str, ...r) => {
    const G = window.GAME; if (G && G.world === world && TOUCH.on) { const s = String(str); if (s === 'PARRY!') tBuzz(40); else if (s === 'PERFECT DODGE') tBuzz([15, 30, 15]); else if (s === 'GUARD BREAK') tBuzz(70); }
    return ft(world, x, y, str, ...r);
  };
}
addEventListener('touchstart', touchOn, { once: true, passive: true });
if (/[?&]touch=1/.test(location.search)) touchOn();
