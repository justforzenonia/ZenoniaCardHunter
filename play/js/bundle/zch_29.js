'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_29.js'] = 1;
// ==== js/touch.js ====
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
    const hint = TOUCH.on && typeof str === 'string' && size <= 9 && str.indexOf(': ') > 0 && window.GAME && (GAME.menu || GAME.scene !== 'world' || TOUCH.hintWorld);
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

;
// ==== js/gamepad.js ====
'use strict';
// CONTROLLERS: any gamepad the browser knows (the standard layout: Xbox, PlayStation, Switch Pro and most others). It is read
// every frame and presses the same keys a keyboard would (core.js keys/pressed, as touch.js does), so every system just works.
//   left stick / D-pad   move (and the choice in menus)
//   A                    attack · OK in menus            B   dash · BACK in menus
//   X                    talk (Enter) · C in menus (the Monster Book's card view)   Y   Layer
//   LB / RB / RT         spells 1 / 2 / 3 (LB / RB switch tabs in menus)   LT  block (held)
//   START                pause (Esc)                    SELECT / BACK  bag (Tab)
//   left stick click     map (M)                        right stick click  meals (B)
// The fight buttons follow rebound keys (settings.js), and the arena's keys in the arena.
const PAD = { dead: 0.4, seen: false, prev: {} };
const padPlay = () => window.GAME && !GAME.menu && (GAME.scene === 'world' || GAME.scene === 'arena');
// SELECT CHORDS (2026-11-27: a controller had no way to the level card, the potions, fusion select or the partner). In play,
// hold SELECT and press A: level card (4) · B: first potion slot (5) · Y: partner (G). (X: fusion select, removed 2026-12-07.) SELECT tapped
// alone still opens the bag (Tab), on release.
const padChord = () => !!(PAD.sel && padPlay());
const padMap = () => (window.GAME && GAME.scene === 'arena' ? PV1 : SOLO);
// what each button presses right now (in play, or in a menu)
const PAD_BTN = {
  0: () => (padChord() ? (PAD.chordUsed = true, 'Digit4') : padPlay() ? padMap().atk[0] : 'Enter'), 1: () => (padChord() ? (PAD.chordUsed = true, 'Digit5') : padPlay() ? padMap().dash[0] : 'Escape'),
  2: () => (padChord() ? null : padPlay() ? 'Enter' : 'KeyC'), 3: () => (padChord() ? (PAD.chordUsed = true, 'KeyG') : padPlay() ? padMap().layer[0] : null),
  4: () => (padPlay() ? padMap().spell[0][0] : 'KeyQ'), 5: () => (padPlay() ? padMap().spell[1][0] : 'KeyE'),   // (in menus LB / RB switch tabs: Q / E)
  6: () => (padPlay() ? (padMap().block || [])[0] : null), 7: () => (padPlay() ? padMap().spell[2][0] : null),
  // (in play SELECT is a modifier; a tap alone opens the bag on release, padTick). 2026-12-07: this note used to sit mid-line and
  // commented out 10 and 11, so the stick clicks (map, meals) did nothing.
  8: () => (padPlay() ? null : 'Tab'), 9: () => 'Escape', 10: () => 'KeyM', 11: () => 'KeyB',
  12: () => (padPlay() ? 'KeyW' : 'ArrowUp'), 13: () => (padPlay() ? 'KeyS' : 'ArrowDown'), 14: () => (padPlay() ? 'KeyA' : 'ArrowLeft'), 15: () => (padPlay() ? 'KeyD' : 'ArrowRight'),   // (arrows in menus: W/A/S/D are actions in some)
};
const padPress = c => { if (!c) return; if (!keys.has(c)) pressed.add(c); keys.add(c); };
const padLift = c => { if (c) keys.delete(c); };
(function padTick() {
  requestAnimationFrame(padTick);
  const list = navigator.getGamepads ? navigator.getGamepads() : []; const g = [...(list || [])].find(p => p && p.connected); if (!g) return;
  if (!PAD.seen) { PAD.seen = true; if (window.GAME && GAME.toast) GAME.toast('Controller ready: A attack · B dash · LT block · Y Layer · START pause · hold SELECT + A/B/X/Y: level card, potion, fusion, partner', '#9fd8ff'); }
  const now = {};
  g.buttons.forEach((b, i) => { if (PAD_BTN[i] && (b.pressed || b.value > 0.5)) now['b' + i] = true; });
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;   // the left stick acts as the D-pad
  if (ax < -PAD.dead) now.b14 = true; if (ax > PAD.dead) now.b15 = true; if (ay < -PAD.dead) now.b12 = true; if (ay > PAD.dead) now.b13 = true;
  const wasSel = PAD.sel; PAD.sel = !!now.b8;
  if (PAD.sel && !wasSel) PAD.chordUsed = false;
  if (!PAD.sel && wasSel && padPlay() && !PAD.chordUsed) { padPress('Tab'); setTimeout(() => padLift('Tab'), 60); }
  for (const k in PAD.prev) if (!now[k]) { padLift(PAD.prev[k]); delete PAD.prev[k]; }   // let go: the key it held comes up
  for (const k in now) if (!(k in PAD.prev)) { const code = PAD_BTN[k.slice(1)](); PAD.prev[k] = code; padPress(code); }   // pressed: its key goes down (held keys stay down while held)
})();
addEventListener('gamepadconnected', () => { PAD.seen = false; });

;
// ==== js/savearchive.js ====
'use strict';
// PREVIOUS HEROES on the title: the server keeps a hero that a New Game (or another hero) replaced (tools/serve.py save_archive).
// When there are any, the title shows "P: previous heroes (N)". P (or a click on it) opens the list: up/down to choose, Enter twice
// to bring that hero back. The current hero is archived first, so nothing is lost either way. Esc goes back.
const PREV = { y: 302, rows: 8, rowH: 18 };
// where the 'P: previous heroes' line sits: with a saved hero, on the left under it (and under 'D: diary', diary.js), so the
// hero's own links stay together and the middle keeps to the session recap; with no hero, in the middle as before
const prevAt = game => game.saved ? { x: 112, y: game.saved.diary && game.saved.diary.length ? 320 : 309 } : { x: VW / 2, y: PREV.y };
function prevHeroesLoad(game) {
  if (game.prevLoading || /[?&]join=/.test(location.search)) return;
  game.prevLoading = true;
  fetch('save/list').then(r => (r.ok ? r.json() : [])).then(list => { game.prevHeroes = Array.isArray(list) ? list : []; }).catch(() => { game.prevHeroes = []; });
}
function prevHeroRestore(game, row) {
  fetch('save/archive?f=' + encodeURIComponent(row.f)).then(r => (r.ok ? r.json() : null)).then(p => {
    if (!p || !p.lv) { game.toast('That hero could not be read', '#ff8a8a'); return; }
    saveGame(p); game.saved = migrateProfile(p);
    fetch('save?keep=1', { method: 'POST', body: JSON.stringify(p) }).catch(() => {}).then(() => { game.prevLoading = false; prevHeroesLoad(game); });   // (the hero it replaces goes into the archive)
    game.menu = { type: 'title', cur: 1 };
    game.toast(`${(p.look && p.look.name) || 'Your hero'}, Lv ${p.lv}, is back. Press CONTINUE.`, '#8fffb0');
  }).catch(() => game.toast('That hero could not be read', '#ff8a8a'));
}
{
  const ut = updateTitle;
  updateTitle = (game, m) => {
    prevHeroesLoad(game);
    const list = game.prevHeroes || [];
    if (m.prev) {
      const k = navInput(), n = Math.min(list.length, PREV.rows);
      if (k.back || !n) { m.prev = false; m.confirm = null; return; }
      if (k.u) { m.pick = (m.pick + n - 1) % n; m.confirm = null; }
      if (k.d) { m.pick = (m.pick + 1) % n; m.confirm = null; }
      if (k.ok) { if (m.confirm === m.pick) { m.prev = false; prevHeroRestore(game, list[m.pick]); } else m.confirm = m.pick; }
      return;
    }
    const PA = prevAt(game);
    if (list.length && (hit('KeyP') || clicked(PA.x - 60, PA.y - 6, 120, 12))) { m.prev = true; m.pick = 0; m.confirm = null; return; }
    return ut(game, m);
  };
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    const list = game.prevHeroes || []; if (!list.length) return;
    if (!m.prev) { const PA = prevAt(game); text(`P: previous heroes (${list.length})`, PA.x, PA.y, 'rgba(240,200,112,0.92)', 7.5); return; }
    const n = Math.min(list.length, PREV.rows), W = 390, H = 46 + n * PREV.rowH, x = VW / 2 - W / 2, y = VH / 2 - H / 2;
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(16,10,24,0.96)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('PREVIOUS HEROES', VW / 2, y + 14, 10, { spacing: 2 });
    list.slice(0, n).forEach((r, i) => {
      const ry = y + 34 + i * PREV.rowH, on = i === m.pick, d = new Date(r.at * 1000);
      if (on) { ctx.fillStyle = 'rgba(255,224,138,0.12)'; ctx.fillRect(x + 8, ry - 8, W - 16, PREV.rowH - 2); }
      text(r.name, x + 18, ry, on ? '#ffe9a8' : '#e8e2cf', 8, 'left');
      text(`Lv ${r.lv} · ${r.gold} G`, x + W * 0.42, ry, '#c8c0d8', 7, 'left');
      text(`${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, x + W - 16, ry, '#b8ae96', 7, 'right');
    });
    text(m.confirm != null ? `Enter again to bring back ${list[m.confirm].name} (your current hero is kept in the archive)` : '↑↓ choose · Enter: bring back · Esc: back', VW / 2, y + H - 9, m.confirm != null ? '#ffd27a' : '#b8ae96', 7);
  };
}

;
// ==== js/book.js ====
'use strict';
// THE MONSTER BOOK (key - [minus], or MORE ▸ BOOK on touch; it was 9 until 2026-11-08, when 9 became the car's key): every monster in the game on one page. One you have defeated shows its
// portrait, how many you have beaten and the best card of it you hold; one you have not met yet is a dark "?". Each species
// you defeat for the first time adds a page, and every 10 pages pays a reward (MBOOK.prize). A co-op friend's kills count for
// them too (net.js netKill). pr.book = { sp: kills }, pr.bookAt = { sp: where it was first beaten }.
// A WHERE TO HUNT guide too: a page says which zone the monster lives in (ZONES mobs / mobs2: 52 of them) and where you first
// beat it; one not met yet shows as a dark silhouette of its shape, with its zone if it has one.
const MBOOK = { key: 'Minus', cols: 8, cell: { w: 46, h: 38 }, every: 10, rows: 7, prize: n => ({ coins: 8, gold: 25 * n }) };   // (rows: how many show at once; it scrolls)
const mbookList = () => Object.keys(SPECIES).filter(k => SPECIES[k] && SPECIES[k].name && !SPECIES[k].hush).sort();   // (hush: a hidden hero's cards)
// (a zone's bookHome: monsters filed under it though an earlier zone also has them: the desert's sand golems, scorpions, mummies)
const MBOOK_ZONE = {}; ZONES.forEach((Z, z) => (Z.bookHome || []).forEach(sp => { MBOOK_ZONE[sp] = z; })); ZONES.forEach((Z, z) => [...(Z.mobs || []), ...(Z.mobs2 || [])].forEach(sp => { if (MBOOK_ZONE[sp] == null) MBOOK_ZONE[sp] = z; }));
// where a monster fell: the area of the road, or the kind of place off it
function mbookPlace(w, x) {
  if (!w) return null;
  if (w.overworld && typeof regionAt === 'function') { const R = regionAt(x); if (R) return R.zone < 0 ? areaName(R) : `${ZONES[R.zone].name} · ${areaName(R)}`; }
  return w.cave ? 'a black hole' : w.rift ? 'a rift' : w.raidBoss ? 'a raid' : 'off the road';
}
function mbookKill(game, sp, where) {
  const pr = game.profile; if (!pr || !sp || !SPECIES[sp]) return;
  pr.book = pr.book || {}; const first = !pr.book[sp]; pr.book[sp] = (pr.book[sp] || 0) + 1;
  pr.bookAt = pr.bookAt || {}; if (where && !pr.bookAt[sp]) pr.bookAt[sp] = where;
  if (!first) return;
  if (typeof dailyEvent === 'function') dailyEvent(game, 'newpage');   // (the daily contract, daily.js)
  mbookZoneCheck(game, sp);
  const n = Object.keys(pr.book).length;
  { const nf = `New for your Monster Book: ${SPECIES[sp].name}`; if (game.toasts) game.toasts = game.toasts.filter(t => t.str !== nf); if (game.toastWait) game.toastWait = game.toastWait.filter(e => e[0] !== nf); }   // (beaten soon after it was spotted: this line takes the place of the 'New for' one rather than stacking under it)
  game.toast(`Monster Book: ${SPECIES[sp].name} added (${n}/${mbookList().length}) · press -`, '#c8a8ff');
  if (n % MBOOK.every === 0) {
    const P = MBOOK.prize(n); pr.coins = (pr.coins || 0) + P.coins; pr.gold = (pr.gold || 0) + P.gold;
    game.toast(`Monster Book: ${n} pages! +${P.coins} coins, +${P.gold} G`, '#ffd860');
  }
}
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => { const r = ok(game, w, m); if (m && !m.ally) mbookKill(game, m.sp, mbookPlace(w, m.x)); return r; }; }
{ const nk = netKill; netKill = (game, w, K) => { const r = nk(game, w, K); if (K) mbookKill(game, K.sp, mbookPlace(w, K.x)); return r; }; }
// opening it: 9 in the world, for the host and a guest alike
function mbookKeyCheck(game) { if (!game.menu && game.scene === 'world' && hit(MBOOK.key)) { consume(MBOOK.key); game.openMenu(monsterBookMenu()); } }
{ const u = updateWorldScene; updateWorldScene = dt => { mbookKeyCheck(GAME); return u(dt); }; }
{ const g = netGuestFrame; netGuestFrame = (game, dt) => { mbookKeyCheck(game); return g(game, dt); }; }
// I4 (batch 5): inside the Journal, Q / E (LB / RB) turn the Journal's tabs, so the book's own filters move with [ / ] (LT / RT)
const mbookQE = m => (m && m.jnl ? '[ / ]' : 'Q / E');
function monsterBookMenu() { return { type: 'mbook', cur: 0, scroll: 0, t: 0, f: 0 }; }
const MBOOK_RECT = () => { const C = MBOOK.cell, gw = MBOOK.cols * C.w; return { x: 26, y: 64, gw, gh: MBOOK.rows * C.h, rows: MBOOK.rows }; };
// FILTERS along the top (Q / E, or a click): everything, one zone's monsters, those off the road, or only the pages still empty
const MBOOK_FILTERS = [
  { name: 'ALL', ok: () => true },
  ...ZONES.map((Z, z) => ({ name: Z.name.split(' ')[0].toUpperCase(), ok: sp => MBOOK_ZONE[sp] === z })),
  { name: 'OFF ROAD', ok: sp => MBOOK_ZONE[sp] == null },
  { name: 'MISSING', ok: (sp, B) => !B[sp] },
  { name: 'NO CARD', ok: (sp, B, best) => !!B[sp] && best[sp] == null },   // (beaten, but its card not yet yours: a card-hunting list)
  { name: 'WEEKLY', weekly: true, ok: () => false },   // (not a list: this week's five to hunt, drawMbookWeekly)
  { name: 'RECORD', record: true, ok: () => false },   // (not a list: your hunter's record, drawMbookRecord)
];
// A ZONE COMPLETE: every monster of one zone in the book pays once: coins, gold and a card of one of that zone's monsters at
// the zone's top rank (pr.bookZones = { z: when }). Its filter tab then wears a ✓.
const MBOOK_ZONE_PRIZE = z => ({ coins: 20 + 10 * z, gold: 1500 * (z + 1), tier: ZONES[z].ranks[1] });
// the furthest zone whose monsters the hunting lists (Monster of the Day, weekly hunts, gifts) may pick: the story's zone, or the
// desert once the Frozen Abyss's Guardian has opened the road into it (the story's zone stops at the Abyss)
const mbookZoneMax = pr => { const z = typeof storyZone === 'function' ? storyZone(pr) : 0; return pr && pr.cleared && pr.cleared[3] && ZONES[4] ? Math.max(z, 4) : z; };
const mbookZoneSpecies = z => mbookList().filter(sp => MBOOK_ZONE[sp] === z);
function mbookZoneCheck(game, sp) {
  const pr = game.profile, z = MBOOK_ZONE[sp]; if (z == null || !pr) return;
  pr.bookZones = pr.bookZones || {}; if (pr.bookZones[z]) return;
  const all = mbookZoneSpecies(z); if (!all.every(s2 => pr.book && pr.book[s2])) return;
  pr.bookZones[z] = Date.now();
  const P = MBOOK_ZONE_PRIZE(z), pool = all.filter(id => !D.monsters || D.monsters[id]), c = rwCard(pool.length ? pool : all, P.tier);
  pr.coins = (pr.coins || 0) + P.coins; pr.gold = (pr.gold || 0) + P.gold; game.pickup({ kind: 'card', item: c });
  game.toast(`MONSTER BOOK: ${ZONES[z].name} complete! All ${all.length} pages · +${P.coins} coins, +${P.gold} G, a ${rankLabel(c)} card`, '#ffd860');
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
const mbookTabName = (i, pr) => { const F = MBOOK_FILTERS[i], z = i - 1; return z >= 0 && z < ZONES.length && pr && pr.bookZones && pr.bookZones[z] ? `${F.name} ✓` : F.name; };
// the best rank of each monster's card you hold (bag and storage)
function mbookBest(pr) {
  const best = {}; if (!pr) return best;
  const all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])];
  for (const c of all) if (c && c.sp && !c.fusion && (best[c.sp] == null || c.tier > best[c.sp])) best[c.sp] = c.tier;
  return best;
}
const mbookView = (game, m) => { const pr = game.profile, B = (pr && pr.book) || {}, F = MBOOK_FILTERS[m.f || 0], best = mbookBest(pr); return mbookList().filter(sp => F.ok(sp, B, best)); };
function mbookTabs() {   // where each filter tab sits
  let x = 26; const out = [];
  const pr = window.GAME && GAME.profile;
  const tw = MBOOK_FILTERS.map((F, i) => Math.round(textW(mbookTabName(i, pr), 6))), room = VW - 52, natural = tw.reduce((a, b) => a + b + 15, 0) - 3;
  const pad = natural <= room ? 12 : Math.max(4, Math.floor((room - tw.reduce((a, b) => a + b, 0) - 2 * (tw.length - 1)) / tw.length)), gap = natural <= room ? 3 : 2;   // (squeeze the padding when the tabs would run off the page)
  MBOOK_FILTERS.forEach((F, i) => { const w = tw[i] + pad; out.push({ x, y: 47, w, h: 11 }); x += w + gap; });   // (textW: the game's own text measure)
  return out;
}
const mbookScroll = m => { const row = Math.floor(m.cur / MBOOK.cols); m.scroll = Math.max(Math.min(m.scroll || 0, row), row - MBOOK.rows + 1); return m.scroll; };
function updateMonsterBook(game, m, dt) {
  if (!m.swept) { m.swept = true; const pr = game.profile; if (pr && pr.book) ZONES.forEach((Z, z) => { const s = mbookZoneSpecies(z)[0]; if (s && !(pr.bookZones && pr.bookZones[z])) mbookZoneCheck(game, s); }); }   // (a zone already complete when its pages changed pays now)
  m.t += dt; const k = navInput(), C = MBOOK.cell, R = MBOOK_RECT(), NF = MBOOK_FILTERS.length;
  if (m.card) {   // looking at a card: any key or a click puts it away (and nothing else happens this frame)
    if (m.t > 200 && (k.back || k.ok || hit('KeyC') || hit(MBOOK.key) || mouse.click)) { consume('KeyC', MBOOK.key, 'Escape', 'Enter'); m.card = null; m.t = 0; }
    return;
  }
  if (MBOOK_FILTERS[m.f || 0].record && hit('KeyS') && m.t > 150) { consume('KeyS'); m.snap = true; }   // (RECORD: S saves a picture of the page)
  let f = m.f || 0; if (hit('KeyQ')) { consume('KeyQ'); f = (f + NF - 1) % NF; } if (hit('KeyE')) { consume('KeyE'); f = (f + 1) % NF; }
  mbookTabs().forEach((b, i) => { if (clicked(b.x, b.y, b.w, b.h)) f = i; });
  if (f !== (m.f || 0)) { m.f = f; m.cur = 0; m.scroll = 0; }
  const L = mbookView(game, m), n = Math.max(1, L.length); m.cur = Math.min(m.cur, n - 1);
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u) m.cur = (m.cur - MBOOK.cols + n) % n; if (k.d) m.cur = (m.cur + MBOOK.cols) % n;
  // (2026-12-01, the user: "Able to just scroll in monster book": the mouse wheel, and a finger dragged up or down on a phone
  // (touch.js TDRAG turns it into wheel steps), scroll the pages a row at a time; the chosen page comes along, in its column)
  if (!m.wheelOn) { m.wheelOn = true; mouse.wheel = 0; }   // (scrolls from before the book opened don't count)
  if (mouse.wheel) {
    const rows = Math.ceil(n / MBOOK.cols), top = Math.max(0, Math.min(Math.max(0, rows - MBOOK.rows), (m.scroll || 0) + Math.sign(mouse.wheel)));
    mouse.wheel = 0; m.scroll = top;
    const row = Math.floor(m.cur / MBOOK.cols), col = m.cur % MBOOK.cols, want = Math.max(top, Math.min(top + MBOOK.rows - 1, row));
    if (want !== row) m.cur = Math.min(n - 1, want * MBOOK.cols + col);
  }
  const s0 = mbookScroll(m);
  for (let i = s0 * MBOOK.cols; i < Math.min(n, (s0 + MBOOK.rows) * MBOOK.cols); i++) { const x = R.x + (i % MBOOK.cols) * C.w, y = R.y + (Math.floor(i / MBOOK.cols) - s0) * C.h; if (clicked(x, y, C.w - 2, C.h - 2)) m.cur = i; }
  mbookScroll(m);
  {   // C (or a click on "Best card"): your best copy of this monster's card, full size
    const Rr = MBOOK_RECT(), px = Rr.x + Rr.gw + 14, pw = VW - 26 - px - 8, sp = mbookView(game, m)[m.cur];
    if (sp && m.t > 150 && (hit('KeyC') || clicked(px + 8, Rr.y + 141, pw - 16, 13))) {
      consume('KeyC'); const c = mbookBestCard(game.profile, sp);
      if (c) { m.card = c; m.t = 0; return; } game.toast("You don't hold its card yet", '#c9c1a8');
    }
  }
  if (k.ok && m.t > 150 && mbookView(game, m).length) {   // Enter: hunt this one (again: stop)
    const pr = game.profile, sp = mbookView(game, m)[m.cur]; pr.hunt = pr.hunt === sp ? null : sp; MBOOK_HUNT.last = 0;
    game.toast(pr.hunt ? `Hunting ${SPECIES[sp].name}: it shows as a gold star on the radar` : 'Hunt target cleared', '#ffd860');
  }
  if ((k.back || hit(MBOOK.key)) && m.t > 150) { consume(MBOOK.key); game.closeMenu(); }
}
function drawMonsterBook(game, m, now) {
  const pr = game.profile || {}, B = pr.book || {}, L = mbookView(game, m), C = MBOOK.cell, R = MBOOK_RECT(), all = mbookList();
  ctx.fillStyle = 'rgba(6,4,14,0.78)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = '#1c120c'; rrect(ctx, 14, 14, VW - 28, VH - 28, 8); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(14, VH - 28); ctx.lineWidth = 1.4; rrect(ctx, 14.5, 14.5, VW - 29, VH - 29, 8); ctx.stroke();
  const got = L.filter(sp => B[sp]).length, gotAll = all.filter(sp => B[sp]).length, F = MBOOK_FILTERS[m.f || 0];
  goldText('MONSTER BOOK', VW / 2, 26, 12, { spacing: 2 });
  text(`${gotAll} / ${all.length} pages · every ${MBOOK.every} pays a reward${(m.f || 0) && !F.record && !F.weekly ? `  ·  ${F.name}: ${F.name === 'MISSING' ? L.length + ' to find' : got + ' / ' + L.length}` : ''}`, VW / 2, 39, '#b8b0c8', 6.5);
  mbookTabs().forEach((b, i) => {
    const on = i === (m.f || 0);
    ctx.fillStyle = on ? '#7a52c8' : '#3a2618'; rrect(ctx, b.x, b.y, b.w, b.h, 3); ctx.fill();
    if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 3); ctx.stroke(); }
    const done = mbookTabName(i, pr) !== MBOOK_FILTERS[i].name;
    text(mbookTabName(i, pr), b.x + b.w / 2, b.y + b.h / 2 + 0.5, on ? '#ffffff' : done ? '#ffd860' : '#9a90b0', 6);
  });
  { const T = mbookTabs(), end = T[T.length - 1].x + T[T.length - 1].w; if (end < VW - 82) text(`${mbookQE(m)}: filter`, VW - 30, 52.5, '#6a6080', 5.5, 'right'); }   // (only while the tabs leave room: arcanabook.js adds one)
  if (F.weekly) { drawMbookWeekly(pr, now); text(`${mbookQE(m)}: other tabs · - or Esc close`, VW / 2, VH - 22, '#9a917c', 6.5); return; }
  if (F.record) {
    drawMbookRecord(pr, now);
    if (m.snap) { m.snap = false; mbookSaveRecord(pr); }   // (S: after the page is drawn, before the footer)
    text(`S: save a picture · ${mbookQE(m)}: other tabs · - or Esc close`, VW / 2, VH - 22, '#9a917c', 6.5); return;
  }
  if (!L.length) { text(F.name === 'MISSING' ? 'Every page is filled. Well hunted!' : 'Nothing here yet', VW / 2, VH / 2, '#9a917c', 9); text('←↑↓→ choose · 9 or Esc close', VW / 2, VH - 22, '#9a917c', 6.5); return; }
  const s0 = mbookScroll(m), rowsAll = Math.ceil(L.length / MBOOK.cols);
  if (rowsAll > MBOOK.rows) { const th = R.gh * MBOOK.rows / rowsAll, ty = R.y + R.gh * s0 / rowsAll; ctx.fillStyle = '#302014'; ctx.fillRect(R.x + R.gw + 2, R.y, 3, R.gh); ctx.fillStyle = '#c8a8ff'; ctx.fillRect(R.x + R.gw + 2, ty, 3, th); }
  const best = mbookBest(pr), feat = mbookFeatured(pr);
  L.forEach((sp, i) => {
    const row = Math.floor(i / MBOOK.cols) - s0; if (row < 0 || row >= MBOOK.rows) return;
    const x = R.x + (i % MBOOK.cols) * C.w, y = R.y + row * C.h, sel = i === m.cur, have = !!B[sp];
    ctx.fillStyle = have ? '#3a2618' : '#0c0812'; rrect(ctx, x, y, C.w - 2, C.h - 2, 4); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd860' : have ? '#4a3a6a' : '#302014'; ctx.lineWidth = sel ? 1.6 : 1; rrect(ctx, x + 0.5, y + 0.5, C.w - 3, C.h - 3, 4); ctx.stroke();
    if (have) { ctx.save(); ctx.beginPath(); rrect(ctx, x + 1, y + 1, C.w - 4, C.h - 4, 3); ctx.clip(); monsterPreview(sp, x + 3, y + 2, C.w - 8, C.h - 8, 2, 0, 'idle', 4); ctx.restore(); text(`${B[sp]}`, x + C.w - 6, y + C.h - 8, '#ffe08a', 5.5, 'right'); }
    else { ctx.save(); ctx.beginPath(); rrect(ctx, x + 1, y + 1, C.w - 4, C.h - 4, 3); ctx.clip(); ctx.filter = 'brightness(0) invert(0.32)'; ctx.globalAlpha = 0.6; monsterPreview(sp, x + 3, y + 2, C.w - 8, C.h - 8, 2, 0, 'idle', 4); ctx.restore(); }   // (a silhouette: its shape, not its look)
    if (best[sp] != null) {   // you hold its card: a tiny card in the corner, in its best rank's colour
      const rc = rankColor(best[sp], now), bx = x + 3, by = y + 3;
      ctx.fillStyle = '#0c0812'; rrect(ctx, bx - 0.5, by - 0.5, 8, 10, 1.5); ctx.fill();
      ctx.fillStyle = rc === 'rainbow' ? `hsl(${(now / 8) % 360},90%,65%)` : rc; rrect(ctx, bx, by, 7, 9, 1.2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(bx + 1.2, by + 1.2, 4.6, 1);
    }
    if (sp === feat) {   // the Monster of the Day: an orange diamond in the top-right corner
      const dx = x + C.w - 8, dy = y + 6; ctx.fillStyle = MBOOK_DAY.col; ctx.beginPath(); ctx.moveTo(dx, dy - 3.5); ctx.lineTo(dx + 3.5, dy); ctx.lineTo(dx, dy + 3.5); ctx.lineTo(dx - 3.5, dy); ctx.closePath(); ctx.fill();
    }
  });
  // the chosen page
  const sp = L[m.cur], S = SPECIES[sp], have = !!B[sp], px = R.x + R.gw + 14, pw = VW - 26 - px - 8, py = R.y;
  ctx.fillStyle = '#281a11'; rrect(ctx, px, py, pw, VH - py - 30, 6); ctx.fill();
  if (have) {
    monsterPreview(sp, px + 10, py + 6, pw - 20, 96, 4, 0, 'idle', 8);
    const bt = mbookBest(pr)[sp], best = bt == null ? -1 : bt;   // (bag and storage, as the grid's badge)
    const cap = e => e[0].toUpperCase() + e.slice(1), wk = S.spell && typeof ELEM_WEAK !== 'undefined' && ELEM_WEAK.of[S.spell.el];   // (elemweak.js)
    const el = S.spell && S.spell.el ? cap(S.spell.el) + (typeof ELEM_WEAK !== 'undefined' && ELEM_WEAK.resist ? ' (resists)' : '') + (wk ? ` · weak to ${cap(wk)}` : '') : '—';   // (it resists its own element: elemweak.js)
    text(S.name, px + pw / 2, py + 112, '#ffe8b0', 9);
    {   // mastery: stars, the bonus, the next goal
      const st = mbookStars(pr, sp), nx = MBOOK_MASTERY[st];
      const line = `${st ? '★'.repeat(st) + ` +${Math.round((MBOOK_MASTERY[st - 1].mul - 1) * 100)}% dmg` : 'No mastery yet'}${nx ? ` · next at ${nx.n} kills` : ' · mastered'}`;
      text(line, px + pw / 2, py + 121, st ? '#ffd860' : '#7a7090', 5.5);
    }
    [['Defeated', `${B[sp]}`], ['Best card', best >= 0 ? RANKS[best] : 'none yet'], ['Element', el], ['Spell', S.spell ? S.spell.n : '—']].forEach(([a, b], i) => {
      text(a, px + 12, py + 135 + i * 13, '#9a917c', 7, 'left'); text(b, px + pw - 12, py + 135 + i * 13, '#e8e2cf', 7, 'right');
    });
    mbookWhere(sp, px, pw, py + 192, (pr.bookAt || {})[sp]);
  } else {
    ctx.save(); ctx.filter = 'brightness(0) invert(0.32)'; ctx.globalAlpha = 0.7; monsterPreview(sp, px + 10, py + 6, pw - 20, 96, 4, 0, 'idle', 8); ctx.restore();
    text('Not met yet', px + pw / 2, py + 112, '#9a917c', 8); text('Defeat one to fill this page', px + pw / 2, py + 128, '#6a6080', 6.5);
    mbookWhere(sp, px, pw, py + 150, null);
  }
  if (sp === mbookFeatured(pr)) text('◆ MONSTER OF THE DAY · card drops ×2', px + pw / 2, py + 8, MBOOK_DAY.col, 6);
  const hunting = pr.hunt === sp;   // the hunt line at the foot of the page
  ctx.fillStyle = hunting ? 'rgba(255,216,96,0.18)' : 'rgba(255,255,255,0.05)'; rrect(ctx, px + 8, py + 244, pw - 16, 16, 4); ctx.fill();
  text(hunting ? '★ HUNTING · Enter to stop' : 'Enter: hunt this one', px + pw / 2, py + 252, hunting ? '#ffd860' : '#9a917c', 6.5);
  text('←↑↓→ choose · Enter hunt · C card · 9 or Esc close', VW / 2, VH - 22, '#9a917c', 6.5);
  if (m.card) {   // your card, full size
    const c = m.card, w = 190, h = Math.round(w * 330 / 240), x = VW / 2 - w / 2, y = 34;
    ctx.fillStyle = 'rgba(6,4,14,0.82)'; ctx.fillRect(0, 0, VW, VH);
    drawCardFront(c, x, y, w, h, now);
    text(`${rankStr(c)} · ${typeof cardName === 'function' ? cardName(c) : SPECIES[c.sp].name}`, VW / 2, y + h + 12, '#ffe8b0', 8);
    text('any key or click to put it away', VW / 2, y + h + 24, '#9a917c', 6);
  }
}
// where to hunt it: its zone (if it lives on the road), and where you first beat it
function mbookWhere(sp, px, pw, y, at) {
  const z = MBOOK_ZONE[sp];
  text('Lives in', px + 12, y, '#9a917c', 7, 'left');
  const also = ZONES.filter((Z, i) => i !== z && [...(Z.mobs || []), ...(Z.mobs2 || [])].includes(sp)).map(Z => Z.name.split(' ')[0]);   // (other zones it roams too)
  text(z != null ? ZONES[z].name + (also.length ? ` · also ${also.join(', ')}` : '') : 'Off the road: black holes, rifts, the tower…', px + pw / 2, y + 12, z != null ? '#9fe8a8' : '#b8b0c8', z != null ? 7 : 6, 'center');
  if (at) { text('First beaten at', px + 12, y + 30, '#9a917c', 7, 'left'); text(at, px + pw / 2, y + 42, '#e8e2cf', 6, 'center'); }
}
// TITLES for a fuller book (titles.js awards them in the world, as with every title; a co-op friend earns their own)
const MBOOK_TITLES = [
  { id: 'naturalist', name: 'Naturalist', tier: 1, need: 25, pas: ['regen', 'mana'] },
  { id: 'monsterscholar', name: 'Monster Scholar', tier: 3, need: 100, pas: ['crit', 'mana', 'barrier'] },
  { id: 'grandbestiarist', name: 'Grand Bestiarist', tier: 4, need: 250, pas: ['crit', 'brutal', 'regen', 'barrier'] },
];
for (const B of MBOOK_TITLES) {
  const t = { id: B.id, name: B.name, tier: B.tier, how: `Fill ${B.need} pages of the Monster Book`, prog: pr => [Object.keys(pr.book || {}).length, B.need] };
  TITLE_LIST.push(t); TITLE_BY[B.id] = t; TITLE_PASSIVES[B.id] = B.pas;
}
// NEW FOR YOUR BOOK: a monster whose page is still empty wears a small purple sparkle at the end of its health bar, and the first time
// one of each kind comes near on screen you hear about it once ("New for your Monster Book: X"). A co-op friend's copy carries
// its species too, so it works for them on their own book.
const MBOOK_NEW = { near: 200, col: '#c8a8ff', told: new Set(), gap: 15000, last: 0 };   // (gap: at most one alert this often, so a new hero with an empty book isn't buried in them; the tags still show)
{
  const dn = drawNameplate;
  drawNameplate = (a, y, now) => {
    const r = dn(a, y, now);
    const G = window.GAME, pr = G && G.profile;
    if (!pr || a.ally || a.dead || a.kind !== 'monster' || !a.sp || !SPECIES[a.sp] || (pr.book && pr.book[a.sp])) return r;
    const B = a.plateBox; if (!B) return r;   // (the plate's own box, world.js drawNameplate)
    ctx.save();
    const h = B.h, x = B.x + B.w + 1, top = B.top;
    const cx = B.x + B.w + 3, cy = top + h / 2;   // a small purple sparkle just past the bar's end
    ctx.fillStyle = '#2a1c12'; ctx.fillRect(cx - 2, cy - 1, 5, 3); ctx.fillRect(cx - 1, cy - 2, 3, 5);
    ctx.fillStyle = MBOOK_NEW.col; ctx.fillRect(cx - 1, cy, 3, 1); ctx.fillRect(cx, cy - 1, 1, 3);
    ctx.restore();
    const p = G.world && G.world.player;
    if (p && !MBOOK_NEW.told.has(a.sp) && performance.now() - MBOOK_NEW.last > MBOOK_NEW.gap && Math.hypot(a.x - p.x, a.y - p.y) < MBOOK_NEW.near) { MBOOK_NEW.told.add(a.sp); MBOOK_NEW.last = performance.now(); G.toast(`New for your Monster Book: ${SPECIES[a.sp].name}`, MBOOK_NEW.col); }
    return r;
  };
}
// HUNT TARGET (Enter on a page): that monster shows as a gold star on the radar (radar.js), you're told the first time each one
// comes near, and beating one says so with the best card of it you hold. pr.hunt = species.
const MBOOK_HUNT = { near: 300, col: '#ffd860', gap: 30000, last: 0 };   // (gap: at most one "near" alert this often for your target, however many of it are about)
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    const G = window.GAME, pr = G && G.profile, p = world && world.player; if (!pr || !pr.hunt || !p || G.world !== world || G.menu) return r;
    for (const a of world.actors) if (a.kind === 'monster' && !a.dead && !a.ally && a.sp === pr.hunt && performance.now() - MBOOK_HUNT.last > MBOOK_HUNT.gap && Math.hypot(a.x - p.x, a.y - p.y) < MBOOK_HUNT.near) {
      MBOOK_HUNT.last = performance.now(); G.toast(`★ Your target is near: ${SPECIES[a.sp].name}`, MBOOK_HUNT.col); break;
    }
    // the nearest one out of sight (within 640 px): a gold ★ arrow, further in than the elite arrow (foeelite.js) and the story's
    let best = null, bd = 640; const Z = world.zoom || ZOOM;
    for (const a of world.actors) {
      if (a.kind !== 'monster' || a.dead || a.ally || a.sp !== pr.hunt || !world.cam) continue;
      const sx = (a.x - world.cam.x) * Z, sy = (a.y - world.cam.y) * Z, d = Math.hypot(a.x - p.x, a.y - p.y);
      if (sx > 20 && sx < VW - 20 && sy > 30 && sy < VH - 60) continue;
      if (d < bd) { bd = d; best = { sx, sy }; }
    }
    if (best) {
      resetView(); const cx = VW / 2, cy = VH / 2, an = Math.atan2(best.sy - cy, best.sx - cx), m = 96;
      const k = Math.min((VW / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (VH / 2 - 60) / Math.abs(Math.sin(an) || 1e-6));
      const ax = cx + Math.cos(an) * k, ay = Math.max(m, Math.min(VH - 74, cy + Math.sin(an) * k));
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 170);
      ctx.fillStyle = MBOOK_HUNT.col; ctx.strokeStyle = '#3a2404'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      text(`★ ${Math.round(bd / T)}`, ax - Math.cos(an) * 16, ay - Math.sin(an) * 12, MBOOK_HUNT.col, 6);
    }
    return r;
  };
}
{
  const mk = mbookKill;
  mbookKill = (game, sp, where) => {
    const r = mk(game, sp, where), pr = game.profile;
    if (pr && pr.hunt && sp === pr.hunt) { const b = mbookBest(pr)[sp]; game.toast(`★ Target down: ${SPECIES[sp].name} · best card ${b == null ? 'none yet' : RANKS[b]}`, MBOOK_HUNT.col); }
    return r;
  };
}
// MONSTER OF THE DAY: each real day one monster from the zones your story has reached is featured, and its card drops twice
// as often (an extra roll at the usual chance on each kill). You're told the first time you're in the Wilds that day; its
// Monster Book cell wears an orange diamond and its page says so.
const MBOOK_DAY = { col: '#ffa040' };
function mbookFeatured(pr) {
  if (!pr || typeof dayNo !== 'function') return null;
  const zmax = mbookZoneMax(pr), pool = mbookList().filter(sp => MBOOK_ZONE[sp] != null && MBOOK_ZONE[sp] <= zmax);
  if (!pool.length) return null;
  const r = rng(dayNo() * 131 + 7); return pool[Math.floor(r() * pool.length)];
}
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (m && !m.ally && !m.mimic && m.sp && m.sp === mbookFeatured(game.profile) && Math.random() < CARD_DROP(m.tier || 0) * (isBossKill(m) ? 1 : DROP_MUL) * nightMul(NIGHT.drops))   // (the same chance as its first roll: world.js onMonsterKill)
      w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });   // (its second chance)
    return r;
  };
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    const G = window.GAME, pr = G && G.profile, p = world && world.player;
    if (pr && p && G.world === world && world.overworld && !G.menu && pr.motd !== dayNo() && (regionAt(p.x) || {}).zone >= 0) {
      const sp = mbookFeatured(pr); pr.motd = dayNo();
      if (sp) G.toast(`☆ Monster of the Day: ${SPECIES[sp].name} (${ZONES[MBOOK_ZONE[sp]].name}): its card drops twice as often today`, MBOOK_DAY.col);
    }
    return r;
  };
}
// your best copy of a monster's card (bag or storage), for the book's card view
function mbookBestCard(pr, sp) {
  let best = null; if (!pr) return null;
  for (const c of [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])]) if (c && c.sp === sp && !c.fusion && (!best || c.tier > best.tier)) best = c;
  return best;
}
// MASTERY: beat the same monster often and you learn it. Stars at 10, 50 and 200 kills of a species, each adding damage against
// it (3%, 6%, 10%); the page shows the stars and the next goal, and a toast marks each new star. The bonus is on your own
// hero's hits (a co-op friend's mastery lives on their own save, so the host can't apply it).
const MBOOK_MASTERY = [{ n: 10, mul: 1.03 }, { n: 50, mul: 1.06 }, { n: 200, mul: 1.10 }];
const mbookStars = (pr, sp) => { const k = (pr && pr.book && pr.book[sp]) || 0; return MBOOK_MASTERY.filter(M => k >= M.n).length; };
{
  const mk = mbookKill;
  mbookKill = (game, sp, where) => {
    const pr = game.profile, s0 = mbookStars(pr, sp), r = mk(game, sp, where), s1 = mbookStars(pr, sp);
    if (s1 > s0 && SPECIES[sp]) game.toast(`MASTERY ${'★'.repeat(s1)} ${SPECIES[sp].name}: +${Math.round((MBOOK_MASTERY[s1 - 1].mul - 1) * 100)}% damage to them`, '#ffd860');
    return r;
  };
}
// (B13, 2026-11-27: a table entry now; the 'mastery' table's one wrapper sits here in the chain, dojolesson.js and
// levelcast.js add their entries to it)
dmgBonusStage('mastery');
dmgBonusAdd('mastery', (world, att, def, opts) => {
  const G = window.GAME;
  if (att && def && def.sp && opts && opts.base && G && G.world === world && att === world.player && !def.ally) {
    const s = mbookStars(G.profile, def.sp); if (s) opts = { ...opts, base: opts.base * MBOOK_MASTERY[s - 1].mul };
  }
  return opts;
});
// RECORD (the last tab): your hunter's record at a glance
function drawMbookRecord(pr, now) {
  const B = pr.book || {}, all = mbookList(), best = mbookBest(pr), x = 40, y = 70, W = VW - 80;
  const pages = all.filter(sp => B[sp]).length, kills = Object.values(B).reduce((a, n) => a + n, 0);
  const zones = ZONES.filter((Z, z) => pr.bookZones && pr.bookZones[z]).length, stars = all.reduce((a, sp) => a + mbookStars(pr, sp), 0);
  const carded = all.filter(sp => best[sp] != null).length, top = Object.entries(B).sort((a, b) => b[1] - a[1])[0];
  let rare = null; for (const sp in best) if (!rare || best[sp] > best[rare]) rare = sp;
  const feat = mbookFeatured(pr);
  ctx.fillStyle = '#281a11'; rrect(ctx, x, y - 6, W, 252, 8); ctx.fill();
  const rows = [
    ['Monsters defeated', `${kills}`],
    ['Pages filled', `${pages} / ${all.length}  (${Math.round(pages / all.length * 100)}%)`],
    ['Zones completed', `${zones} / ${ZONES.length}`],
    ['Mastery stars', `${stars} ★`],
    ['Species with a card', `${carded} / ${all.length}`],
    ['Rarest card', rare ? `${RANKS[best[rare]]} · ${SPECIES[rare].name}` : 'none yet'],
    ['Most hunted', top ? `${SPECIES[top[0]] ? SPECIES[top[0]].name : top[0]} · ${top[1]}` : 'nobody yet'],
    ['Hunting', pr.hunt && SPECIES[pr.hunt] ? `★ ${SPECIES[pr.hunt].name}` : 'nothing (Enter on a page)'],
    ['Monster of the Day', feat ? `◆ ${SPECIES[feat].name}` : '—'],
  ];
  rows.forEach(([a, b], i) => {
    const ry = y + 12 + i * 26;
    if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(x + 8, ry - 10, W - 16, 22); }
    text(a, x + 22, ry, '#9a917c', 8, 'left'); text(b, x + W - 22, ry, i === 7 ? '#ffd860' : i === 8 ? '#ffa040' : '#e8e2cf', 8, 'right');
  });
  // a bar of the book's progress
  const bx = x + 22, bw = W - 44, by = y + 238; ctx.fillStyle = '#0c0812'; rrect(ctx, bx, by, bw, 6, 3); ctx.fill();
  ctx.fillStyle = '#c8a8ff'; rrect(ctx, bx, by, Math.max(4, bw * pages / all.length), 6, 3); ctx.fill();
}
// RECORD ▸ S: the page as a picture, saved by the browser (zenonia-record-<name>-<date>.png), to show a friend
function mbookSaveRecord(pr) {
  try {
    const name = ((pr.look && pr.look.name) || 'hero').replace(/[^\w-]+/g, '_'), day = new Date().toISOString().slice(0, 10);
    cv.toBlob(b => {
      if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `zenonia-record-${name}-${day}.png`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      if (window.GAME) GAME.toast('Record picture saved (look in your Downloads)', '#c8a8ff');
    }, 'image/png');
  } catch (e) { if (window.GAME) GAME.toast("Couldn't save the picture here", '#ff8a8a'); }
}
// WEEKLY HUNT (the WEEKLY tab): five monsters from the zones your story has reached, the same all week (a new list each Monday).
// Beat each one 5 times. Each finished pays 3 coins and 300 G; all five pay 20 coins, 2,000 G and a card of one of them at its
// zone's top rank. A co-op friend's kills count on their own list. pr.wk = { week, list: [{ sp, have }], paid }.
const MBOOK_WEEK = { n: 5, need: 5, one: { coins: 3, gold: 300 }, all: { coins: 20, gold: 2000 }, col: '#9fe8a8' };
function mbookWeek(pr) {
  if (!pr || typeof weekNo !== 'function') return null;
  const wk = weekNo();
  if (!pr.wk || pr.wk.week !== wk) {
    const zmax = mbookZoneMax(pr), pool = mbookList().filter(sp => MBOOK_ZONE[sp] != null && MBOOK_ZONE[sp] <= zmax);
    const r = rng(wk * 977 + 31), pick = [];
    while (pick.length < Math.min(MBOOK_WEEK.n, pool.length)) { const sp = pool[Math.floor(r() * pool.length)]; if (!pick.includes(sp)) pick.push(sp); }
    pr.wk = { week: wk, list: pick.map(sp => ({ sp, have: 0 })), paid: false };
  }
  return pr.wk;
}
{
  const mk = mbookKill;
  mbookKill = (game, sp, where) => {
    const r = mk(game, sp, where), pr = game.profile, W = mbookWeek(pr); if (!W) return r;
    const e = W.list.find(x => x.sp === sp && x.have < MBOOK_WEEK.need); if (!e) return r;
    e.have++;
    if (e.have >= MBOOK_WEEK.need) {
      pr.coins = (pr.coins || 0) + MBOOK_WEEK.one.coins; pr.gold = (pr.gold || 0) + MBOOK_WEEK.one.gold;
      const left = W.list.filter(x => x.have < MBOOK_WEEK.need).length;
      game.toast(`Weekly hunt: ${SPECIES[sp].name} done (+${MBOOK_WEEK.one.coins} coins, +${MBOOK_WEEK.one.gold} G) · ${left ? left + ' to go' : 'all five!'}`, MBOOK_WEEK.col);
      if (!left && !W.paid) {
        W.paid = true; const top = W.list[Math.floor(Math.random() * W.list.length)].sp, z = MBOOK_ZONE[top] || 0;
        pr.coins += MBOOK_WEEK.all.coins; pr.gold += MBOOK_WEEK.all.gold; game.pickup({ kind: 'card', item: makeCard(top, ZONES[z].ranks[1]) });
        game.toast(`WEEKLY HUNT COMPLETE! +${MBOOK_WEEK.all.coins} coins, +${MBOOK_WEEK.all.gold} G and a ${SPECIES[top].name} card`, '#ffd860');
      }
    }
    return r;
  };
}
function drawMbookWeekly(pr, now) {
  const W = mbookWeek(pr), x = 40, y = 70, wd = VW - 80; if (!W) return;
  ctx.fillStyle = '#281a11'; rrect(ctx, x, y - 6, wd, 252, 8); ctx.fill();
  const days = 7 - ((dayNo() + 3) % 7);
  text(`This week's hunt · beat each ${MBOOK_WEEK.need} times · a new list in ${days} day${days > 1 ? 's' : ''}`, VW / 2, y + 6, '#c8bfa8', 7);
  W.list.forEach((e, i) => {
    const ry = y + 22 + i * 38, S = SPECIES[e.sp], done = e.have >= MBOOK_WEEK.need, z = MBOOK_ZONE[e.sp];
    ctx.fillStyle = done ? 'rgba(159,232,168,0.10)' : 'rgba(255,255,255,0.03)'; rrect(ctx, x + 10, ry, wd - 20, 34, 5); ctx.fill();
    ctx.save(); ctx.beginPath(); rrect(ctx, x + 14, ry + 2, 34, 30, 4); ctx.clip();
    if (!(pr.book && pr.book[e.sp])) { ctx.filter = 'brightness(0) invert(0.32)'; ctx.globalAlpha = 0.7; }
    monsterPreview(e.sp, x + 15, ry + 3, 32, 28, 2, 0, 'idle', 4); ctx.restore();
    text(S.name, x + 56, ry + 11, done ? MBOOK_WEEK.col : '#ffe8b0', 8, 'left');
    text(z != null ? ZONES[z].name : 'off the road', x + 56, ry + 23, '#9a917c', 6, 'left');
    const bx = x + wd - 190, bw = 120; ctx.fillStyle = '#0c0812'; rrect(ctx, bx, ry + 13, bw, 8, 4); ctx.fill();
    ctx.fillStyle = done ? MBOOK_WEEK.col : '#c8a8ff'; rrect(ctx, bx, ry + 13, Math.max(6, bw * Math.min(1, e.have / MBOOK_WEEK.need)), 8, 4); ctx.fill();
    text(done ? '✓ done' : `${e.have} / ${MBOOK_WEEK.need}`, x + wd - 24, ry + 17, done ? MBOOK_WEEK.col : '#e8e2cf', 7, 'right');
  });
  text(W.paid ? '★ All five done this week. Well hunted!' : `All five: +${MBOOK_WEEK.all.coins} coins, +${MBOOK_WEEK.all.gold} G and a top-rank card`, VW / 2, y + 236, W.paid ? '#ffd860' : '#9a917c', 6.5);
}

;
// ==== js/arcanabook.js ====
'use strict';
// ARCANA in the Monster Book: a last tab listing every Arcana skill card (ARCANA_CARDS). The ones you have held show their art in
// colour and the rest stay dark. The highlighted card shows its element, its type, its move in words, how many you hold and your
// best rank, and where Arcana come from. The arrows choose, Enter or C shows your best copy full size.
// ("Held" counts the bag and Storage now; a card you sold or fused away goes dark again.)
const ABOOK = { cols: 12, rows: 5, cw: 34, ch: 40, x: 24, y: 66, px: 440, py: 64, pw: 176, ph: 252 };
MBOOK_FILTERS.push({ name: 'ARCANA', arcana: true, ok: () => false });
const abookHeld = (pr, id) => [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])].filter(c => c.sp === id);
function abookBest(pr, id) { return abookHeld(pr, id).reduce((b, c) => (!b || (c.tier || 0) > (b.tier || 0) ? c : b), null); }
const abookOn = m => !!MBOOK_FILTERS[m.f || 0].arcana;
// F cycles what the grid lists: every Arcana, only the ones you hold, or only the new moves
const ABOOK_SHOW = ['all', 'held', 'new moves'];
const abookList = (pr, m) => { const f = m.af || 0; return ARCANA_CARDS.filter(id => f === 0 || (f === 1 ? abookHeld(pr, id).length > 0 : typeof ARCANA2 !== 'undefined' && !!ARCANA2[id])); };
{
  const um = updateMonsterBook;
  updateMonsterBook = (game, m, dt) => {
    if (!abookOn(m) || m.card) return um(game, m, dt);
    if (hit('KeyF')) { consume('KeyF'); m.af = ((m.af || 0) + 1) % ABOOK_SHOW.length; m.ac = 0; m.as = 0; }
    const L = abookList(game.profile, m), k = navInput(), n = Math.max(1, L.length), A = ABOOK; m.ac = Math.min(m.ac || 0, n - 1);
    if (k.l) m.ac = (m.ac + n - 1) % n; if (k.r) m.ac = (m.ac + 1) % n;
    if (k.u) m.ac = (m.ac - A.cols + n) % n; if (k.d) m.ac = (m.ac + A.cols) % n;
    const row = Math.floor(m.ac / A.cols); m.as = Math.max(Math.min(m.as || 0, row), row - A.rows + 1);
    if (mouse.wheel) { m.as = clamp((m.as || 0) + Math.sign(mouse.wheel), 0, Math.max(0, Math.ceil(n / A.cols) - A.rows)); mouse.wheel = 0; }
    for (let i = m.as * A.cols; i < Math.min(n, (m.as + A.rows) * A.cols); i++) { const x = A.x + (i % A.cols) * A.cw, y = A.y + (Math.floor(i / A.cols) - m.as) * A.ch; if (clicked(x, y, A.cw - 2, A.ch - 2)) { m.ac = i; mouse.click = false; } }
    if (hit('KeyT') && m.t > 150 && L[m.ac]) { consume('KeyT'); arcanaTry(game, L[m.ac]); return; }
    if ((hit('KeyC') || hit('Enter')) && m.t > 150) {
      consume('KeyC', 'Enter'); const c = L[m.ac] && abookBest(game.profile, L[m.ac]);
      if (c) { m.card = c; m.t = 0; return; } game.toast("You don't hold this one yet", '#c9c1a8'); return;
    }
    const keep = m.cur; m.cur = 0; const r = um(game, m, dt); m.cur = keep; return r;   // (the book itself still handles the tabs and closing)
  };
  const dm = drawMonsterBook;
  drawMonsterBook = (game, m, now) => {
    const r = dm(game, m, now); if (!abookOn(m) || m.card) return r;
    const pr = game.profile || {}, A = ABOOK, L = abookList(pr, m), n = ARCANA_CARDS.length, nl = L.length;
    ctx.fillStyle = '#1c120c'; ctx.fillRect(18, 60, VW - 36, VH - 76); ctx.fillRect(60, 33, VW - 120, 11);   // (over the book's empty-list words, its page count and its footer)
    const held = ARCANA_CARDS.filter(id => abookHeld(pr, id).length).length;
    const ever = new Set([...Object.keys(pr.arcanaSeen || {}), ...ARCANA_CARDS.filter(id => abookHeld(pr, id).length)]).size,   // (seen before, or held right now)
      next = (Math.floor(ever / 10) + 1) * 10;
    text(`Arcana: ${held} / ${n} held · ${ever} kind${ever === 1 ? '' : 's'} in all${next <= n ? ` · ${next} kinds pays ${next} Summon coins` : ''} · from Summons, hoards, chests, bosses`, VW / 2, 39, '#d0c8e0', 7);
    const s0 = m.as || 0;
    for (let i = s0 * A.cols; i < Math.min(nl, (s0 + A.rows) * A.cols); i++) {
      const id = L[i], x = A.x + (i % A.cols) * A.cw, y = A.y + (Math.floor(i / A.cols) - s0) * A.ch, on = i === (m.ac || 0), have = abookHeld(pr, id).length > 0;
      ctx.fillStyle = on ? 'rgba(122,82,200,0.5)' : '#302014'; rrect(ctx, x, y, A.cw - 2, A.ch - 2, 3); ctx.fill();
      if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, A.cw - 3, A.ch - 3, 3); ctx.stroke(); }
      ctx.save(); if (!have) { ctx.filter = 'brightness(0) invert(0.25)'; ctx.globalAlpha = 0.7; } arcanaArt(id, x + 2, y + 2, A.cw - 6, A.ch - 6); ctx.restore();
      if (id.startsWith('wv')) { ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(x + A.cw - 7, y + 5, 2, 0, Math.PI * 2); ctx.fill(); }   // (the New Arcana wear a little gold dot)
      { const st = typeof arcStars === 'function' ? arcStars(pr, id) : 0; if (st) text('★'.repeat(st), x + 3, y + A.ch - 8, '#ffd860', 7, 'left'); }   
      if (typeof arcanaFeatured === 'function' && id === arcanaFeatured()) { ctx.fillStyle = '#d8c8ff'; ctx.beginPath(); ctx.moveTo(x + 6, y + 2); ctx.lineTo(x + 9.5, y + 5.5); ctx.lineTo(x + 6, y + 9); ctx.lineTo(x + 2.5, y + 5.5); ctx.closePath(); ctx.fill(); }
    }
    if (!nl) text(m.af === 1 ? 'You hold no Arcana yet' : 'None yet', A.x + A.cols * A.cw / 2, A.y + 90, '#c8bcd8', 8);
    const rows = Math.ceil(nl / A.cols); if (rows > A.rows) { const h = A.rows * A.ch - 4, bh = h * A.rows / rows; ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, A.x + A.cols * A.cw + 2, A.y, 3, h, 2); ctx.fill(); ctx.fillStyle = '#c8a8ff'; rrect(ctx, A.x + A.cols * A.cw + 2, A.y + (h - bh) * s0 / (rows - A.rows), 3, bh, 2); ctx.fill(); }
    // the chosen card
    if (!nl) { text(`F: show ${ABOOK_SHOW[((m.af || 0) + 1) % 3]} · Q / E other tabs · 9 or Esc close`, VW / 2, VH - 22, '#b8ae96', 7); return r; }
    const id = L[m.ac || 0], S = SPECIES[id], sp = cardSpell(makeCard(id, 5)), best = abookBest(pr, id), cnt = abookHeld(pr, id).length, P = A;
    ctx.fillStyle = '#281a11'; rrect(ctx, P.px, P.py, P.pw, P.ph, 6); ctx.fill();
    ctx.save(); if (!best) { ctx.filter = 'brightness(0) invert(0.3)'; ctx.globalAlpha = 0.7; } arcanaArt(id, P.px + 40, P.py + 6, P.pw - 80, 82); ctx.restore();
    text(S.name, P.px + P.pw / 2, P.py + 98, best ? '#ffe8b0' : '#b8ae96', 9);
    text(`${ELEMENTS[S.spell.el].name} · ${sp.sup ? sp.sup.label : ARCH[S.spell.a].name}${id.startsWith('wv') ? ' · a new move' : ''}`, P.px + P.pw / 2, P.py + 110, ELEMENTS[S.spell.el].col, 7);
    const lines = wrapLines(sp.formText || (sp.sup ? `${sp.desc}${S.note || ''}.` : cap(ARCH[S.spell.a].desc) + '.'), P.pw - 30, 7).slice(0, typeof arcanaPairsOf === 'function' && arcanaPairsOf(id).length > 1 ? 4 : 5);
    lines.forEach((L, i) => text(L, P.px + 10, P.py + 126 + i * 11, '#e8e2cf', 7, 'left'));
    if (typeof arcanaPairsOf === 'function') arcanaPairsOf(id).slice(0, 2).forEach((Q, qi) => {   // its pairs (up to two): the partner by name, the pair's own name once found
      const other = Q[0] === id ? Q[1] : Q[0], found = (pr.pairsFound || {})[Q[2]], first = Q[0] === id;
      text(`${first ? 'Then' : 'After'} ${SPECIES[other].name}: ${found ? Q[2] : '? pair'}`, P.px + 10, P.py + 126 + lines.length * 11 + 4 + qi * 11, found ? '#ffd860' : '#c8bcd8', 7, 'left');
    });
    const yb = P.py + 196;
    text('Held', P.px + 10, yb, '#b8ae96', 7, 'left'); text(cnt ? `${cnt}` : 'not yet', P.px + P.pw - 10, yb, cnt ? '#e8e2cf' : '#a89cb8', 7, 'right');
    text('Best rank', P.px + 10, yb + 12, '#b8ae96', 7, 'left'); text(best ? RANKS[best.tier || 0] : '—', P.px + P.pw - 10, yb + 12, best ? '#ffd860' : '#a89cb8', 7, 'right');
    if (!sp.sup) { const used = ((pr.arcUse || {})[id]) || 0, st = typeof arcStars === 'function' ? arcStars(pr, id) : 0, nx = typeof ARC_MASTERY !== 'undefined' && ARC_MASTERY[st];
      text('Mastery', P.px + 10, yb + 24, '#b8ae96', 7, 'left'); text(st ? '★'.repeat(st) : '—', P.px + P.pw - 10, yb + 24, st ? '#ffd860' : '#a89cb8', 7, 'right');
      text(`cast ${used} time${used === 1 ? '' : 's'}${nx ? ` · next star at ${nx.n}` : ' · mastered'}`, P.px + P.pw / 2, yb + 36, '#c8bcd8', 7, 'center'); }
    text(best ? 'Enter or C: see your best copy' : 'Summons · hoards · chests · bosses', P.px + P.pw / 2, yb + 49, '#c8bcd8', 7, 'center');
    text(`Showing ${ABOOK_SHOW[m.af || 0]} · F: show ${ABOOK_SHOW[((m.af || 0) + 1) % 3]} · T: try it · Enter or C card · Q / E tabs · Esc close`, VW / 2, VH - 22, '#b8ae96', 7);
    return r;
  };
}
// FEATURED ARCANA OF THE DAY (the Summoning Shrine): each real day one Arcana is in the spotlight. When a summon lands on an Arcana
// (1 in 5 of them, gacha.js gachaRoll), it is the featured one ARCANA_FEAT.share of the time, at the rank that was rolled. The
// shrine shows which one, in a small panel under YOUR RECORD.
const ARCANA_FEAT = { share: 0.4, col: '#d8c8ff', box: { x: 431, y: 146, w: 126, h: 48 } };
const arcanaFeatured = () => ARCANA_CARDS[(dayNo() * 5 + 1) % ARCANA_CARDS.length];
{
  const gr = gachaRoll;
  gachaRoll = (...args) => {
    const c = gr(...args);
    if (c && SPECIES[c.sp] && SPECIES[c.sp].arcana && ARCANA_CARDS.includes(c.sp) && Math.random() < ARCANA_FEAT.share) return makeCard(arcanaFeatured(), c.tier);
    return c;
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now); if (m.results) return r;   // (only on the shrine itself, not over the cards you just drew)
    const B = ARCANA_FEAT.box, id = arcanaFeatured(), S = SPECIES[id];
    ctx.fillStyle = 'rgba(32,21,13,0.88)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = ARCANA_FEAT.col; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    arcanaArt(id, B.x + 3, B.y + 7, 34, 34);
    text('FEATURED TODAY', B.x + 40, B.y + 10, ARCANA_FEAT.col, 7, 'left');
    text(S.name, B.x + 40, B.y + 23, '#ffffff', S.name.length > 13 ? 7 : 7.5, 'left');
    text(`${Math.round(ARCANA_FEAT.share * 100)}% · click: try`, B.x + 40, B.y + 36, '#c8bcd8', 7, 'left');
    return r;
  };
}
// ARCANA MASTERY: each Arcana kind counts your casts of it (pr.arcUse, your own hero only, never echoes). At 50, 200 and 500 casts
// it earns a star and its spells hit 5%, 10% and 15% harder for you (applied as you cast, so a friend's game is untouched).
// The ARCANA page shows the stars, the count and the next goal; a toast marks each new star.
const ARC_MASTERY = [{ n: 50, mul: 1.05 }, { n: 200, mul: 1.1 }, { n: 500, mul: 1.15 }];
const arcStars = (pr, id) => ARC_MASTERY.filter(M => ((pr && pr.arcUse) || {})[id] >= M.n).length;
{
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const G = window.GAME, pr = G && G.profile;
    if (pr && a && world === G.world && a === world.player && sp && sp.sp && SPECIES[sp.sp] && SPECIES[sp.sp].arcana && !sp.echoed && !sp.sup) {
      const st = arcStars(pr, sp.sp); if (st) sp = { ...sp, power: Math.round(sp.power * ARC_MASTERY[st - 1].mul) };
      const r = cs(world, a, sp, ...rest);
      if (typeof dailyEvent === 'function') { dailyEvent(G, 'arcana'); if (typeof ARCANA2 !== 'undefined' && ARCANA2[sp.sp]) dailyEvent(G, 'arcana'); }   // (the Arcana contract: a new-move card counts twice)
      const U = pr.arcUse = pr.arcUse || {}; U[sp.sp] = (U[sp.sp] || 0) + 1;
      const M = ARC_MASTERY.find(m => m.n === U[sp.sp]);
      if (M) G.toast(`${SPECIES[sp.sp].name} mastery ${'★'.repeat(arcStars(pr, sp.sp))} · ${Math.round((M.mul - 1) * 100)}% more power`, '#ffd860');
      return r;
    }
    return cs(world, a, sp, ...rest);
  };
}
// a daily contract for Arcana (daily.js CONTRACTS): cast them 10 times, a card with a new move counting twice
if (typeof CONTRACTS !== 'undefined' && !CONTRACTS.arcana) CONTRACTS.arcana = () => ({ need: 10, text: 'Cast Arcana spells 10 times (a gold-dot card counts twice)' });
// ARCANA SWAP (the Summoning Shrine, under the featured panel): three SPARE Arcana go to the Card Oracle for today's featured
// Arcana, at the lowest rank of the three. A spare is any copy of an Arcana kind beyond your best one of it, and never a card in
// your deck, on Q / E / R, your fusion card, or one kept in a loadout. The lowest-ranked spares go first.
const ARC_SWAP = { n: 3, btn: { x: 431, y: 198, w: 126, h: 17 } };
function arcSpares(pr) {
  const busy = new Set([...(pr.deck || []), ...(pr.spells || []), pr.fusion, ...(pr.loadouts || []).filter(Boolean).flatMap(L => [...(L.deck || []), ...(L.spells || []), L.fusion])].filter(Boolean));
  const by = {}; for (const c of pr.cards || []) if (c && !c.fusion && SPECIES[c.sp] && SPECIES[c.sp].arcana && ARCANA_CARDS.includes(c.sp)) (by[c.sp] = by[c.sp] || []).push(c);
  const out = []; for (const L of Object.values(by)) { L.sort((a, b) => (b.tier || 0) - (a.tier || 0)); out.push(...L.slice(1).filter(c => !busy.has(c.uid))); }
  return out.sort((a, b) => (a.tier || 0) - (b.tier || 0));
}
{
  const ug = updateGacha;
  updateGacha = (game, m, dt) => {
    if (!m.results) { const F = ARCANA_FEAT.box; if (clicked(F.x, F.y, F.w, F.h)) { mouse.click = false; arcanaTry(game, arcanaFeatured()); return; } }   // (a click on the featured panel: try it)
    if (!m.results) { const B = ARC_SWAP.btn; if (clicked(B.x, B.y, B.w, B.h)) {
      mouse.click = false; const pr = game.profile, S = arcSpares(pr);
      if (S.length < ARC_SWAP.n) { game.toast(`The Oracle needs ${ARC_SWAP.n} spare Arcana (extra copies, not in your deck): you have ${S.length}`, '#ffb0a0'); return; }
      const give = S.slice(0, ARC_SWAP.n), tier = Math.min(...give.map(c => c.tier || 0)), got = makeCard(arcanaFeatured(), tier);
      pr.cards = pr.cards.filter(c => !give.includes(c)); pr.cards.push(got); if (game.reveals) game.reveals.push({ card: got, t: 0 });
      game.toast(`The Card Oracle swaps ${give.map(c => SPECIES[c.sp].name).join(', ')} for ${SPECIES[got.sp].name} (${RANKS[tier]})`, ARCANA_FEAT.col); game.save(); return;
    } }
    return ug(game, m, dt);
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now); if (m.results || !game.profile) return r;
    const B = ARC_SWAP.btn, n = arcSpares(game.profile).length, ok = n >= ARC_SWAP.n, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = ok ? (hov ? 'rgba(90,60,140,0.95)' : 'rgba(60,40,100,0.92)') : 'rgba(32,21,13,0.85)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = ok ? ARCANA_FEAT.col : '#5a5070'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    text(`SWAP 3 SPARES FOR IT (${n})`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, ok ? '#ffffff' : '#b8ae96', 7);
    return r;
  };
}
// ELEMENT ARCANA FROM BOSSES: a mini boss, guardian or boss (world.js isBossKill) has a 1 in 4 chance to drop an Arcana of its own
// element (a fire boss, a fire Arcana), at a rank rolled from its own like any card drop; it lands on the ground beside it.
const ARC_BOSS = { chance: 0.25 };
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (m && !m.ally && !m.mimic && typeof isBossKill === 'function' && isBossKill(m) && Math.random() < ARC_BOSS.chance) {
      const el = SPECIES[m.sp] && SPECIES[m.sp].spell && SPECIES[m.sp].spell.el, pool = ARCANA_CARDS.filter(id => SPECIES[id].spell.el === el);
      const id = pick(pool.length ? pool : ARCANA_CARDS);
      w.drops.push({ kind: 'card', item: makeCard(id, dropRank(m.tier)), x: m.x + rand(-10, 10), y: m.y + rand(-6, 6) });
    }
    return r;
  };
}
// TRY IT (T on the ARCANA page): any Arcana, held or not, goes on your Q slot at rank C in the training arena for a go at the dummy.
// It is not yours: nothing is saved, your own spells come back after. Esc from that training puts you straight back where you were
// (the world you left is kept), not in the Arena hub. Not while playing online (host or guest), not from inside a fight's arena.
const ARC_TRY = { tier: 3 };
function arcanaTry(game, id) {
  if (game.net) { game.toast('Trying cards waits until you are playing on your own', '#ffb0a0'); return; }   // (a host leaving the world would leave friends behind)
  if (game.scene !== 'world' || !game.world) { game.toast('Open the book out in the world to try a card', '#ffb0a0'); return; }
  game.tryBack = { world: game.world, scene: game.scene, outside: game.outside };
  game.menu = null; game.goTraining();
  const p = game.world && game.world.player; if (!p) return;
  p.spells = [cardSpell(makeCard(id, ARC_TRY.tier)), p.spells[1], p.spells[2]]; p.cds = [0, 0, 0];
  game.arena.banner = { str: `TRY: ${SPECIES[id].name} on Q`, t: 1600, t0: 1600 };
  game.toast(`Trying ${SPECIES[id].name} (rank C) on Q · Esc to go back`, '#d8c8ff');
}
{
  const gh = game.goHub;
  game.goHub = function (...a) {
    const B = this.tryBack;
    if (B && this.arena && this.arena.training) { this.tryBack = null; this.arena = null; this.world = B.world; this.scene = B.scene; this.outside = B.outside; this.menu = null; this.refreshPlayer(); this.toast('Back from trying', '#c9c1a8'); return; }
    this.tryBack = null; return gh.apply(this, a);
  };
}

;
// ==== js/followfix.js ====
'use strict';
// UNSTICK: a partner or pet following you walks straight for its place behind you (combat.js followSpot), and a tree or a wall
// in the way simply stops it. Unless you walk more than 260 px off (when it is brought to you), it would push against that tree
// for good. So: one that has been trying to walk for a moment and has hardly moved hops to an open spot beside you, with a puff.
const UNSTICK = { wait: 900, moved: 0.2 };   // (moved: the share of the step it should have made that counts as getting somewhere)
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const x0 = m.x, y0 = m.y, r = ai(world, m, dt);
    if (!m.ally || !m.owner || m.dead || m.riding || world.home || !m.pacing) { m.stuckT = 0; return r; }
    const o = m.owner, want = speedOf(m) * 1.3 * dt / 1000, moved = Math.hypot(m.x - x0, m.y - y0);
    if (Math.hypot(m.x - o.x, m.y - o.y) < 30 || moved >= want * UNSTICK.moved) { m.stuckT = 0; return r; }
    m.stuckT = (m.stuckT || 0) + dt;
    if (m.stuckT >= UNSTICK.wait) {
      m.stuckT = 0;
      world.particles.push(...Array.from({ length: 8 }, (_, i) => ({ x: m.x, y: m.y - 10, vx: Math.cos(i * 0.785) * 50, vy: Math.sin(i * 0.785) * 30, t: 0, life: 360, col: '#e8f4ff', size: 2, drag: 0.9 })));
      const side = (m.slot || 0) % 2 ? 1 : -1, q = findOpen(world, o.x + side * 18, o.y + 6);
      m.x = q.x; m.y = q.y; m.vx = m.vy = 0; m.pacing = false;
      world.rings.push({ x: m.x, y: m.y, r: 14, t: 0, col: '#e8f4ff' });
    }
    return r;
  };
}
// THE HERO, BOXED IN (2026-11-20, the user: "im stuck"): a rock cave's one-tile nook let the hero in and, a pixel off centre, not out
// again: every way blocked. One who cannot take a step in any direction for a moment steps out to the nearest open ground.
const HERO_TRAP = { wait: 700, step: 8, r: 24 };
function heroTrapTick(game, w, dt) {
  const p = w && w.player; if (!p || p.dead || game.menu || p.state !== 'free' || p.riding) { if (p) p.trapT = 0; return; }
  const S = HERO_TRAP.step, shut = (x, y) => [[S, 0], [-S, 0], [0, S], [0, -S]].every(([dx, dy]) => w.blocked(x + dx, y + dy, p));
  if (!shut(p.x, p.y)) { p.trapT = 0; return; }
  if ((p.trapT = (p.trapT || 0) + dt) < HERO_TRAP.wait) return;
  p.trapT = 0;
  const tx0 = Math.floor(p.x / T), ty0 = Math.floor(p.y / T);
  for (let r = 1; r <= HERO_TRAP.r; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = (tx0 + dx) * T + 8, y = (ty0 + dy) * T + 8;
    if (w.map && w.map.reach && !mapReach(w.map, x, y)) continue;
    if (w.blocked(x, y, p) || shut(x, y)) continue;
    w.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: '#ffffff' });
    p.x = x; p.y = y; p.vx = p.vy = 0; return;
  }
}
{
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { heroTrapTick(game, w, dt); return ui(game, w, dt, inp); };
  const uo = updateOverworld;
  updateOverworld = (game, w, dt) => { heroTrapTick(game, w, dt); return uo(game, w, dt); };
}

;
//# sourceMappingURL=zch_29.js.map
