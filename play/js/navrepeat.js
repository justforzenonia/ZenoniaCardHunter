'use strict';
// HOLD TO SCROLL (2026-11-30, the user: "Unable to just scroll through with holding up or down", then BUILD IT). Every input turned a
// key into one press: the keyboard dropped the browser's repeats (core.js keydown: a key already down adds no press), the gamepad and
// the touch stick press once and then only hold (gamepad.js padPress, touch.js setDirs), and menus read presses (ui.js navInput, hit).
// Now, while a menu is open, a direction held down presses again on its own: first after NAVREP.wait, then every NAVREP.step, a little
// faster once held past NAVREP.fast. It works at the input itself (the presses are added just after a frame's input is cleared, for
// the next frame), so every list, grid and menu in the game scrolls this way, from the keyboard, a gamepad or the touch stick alike.
// Not over a talk box (up and down do nothing there), and never in the world, where a held direction walks.
const NAVREP = { wait: 380, step: 95, fast: 1600, fastStep: 55,
  dirs: [['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']], held: null, t0: 0, next: 0 };
function navRepeatTick() {
  const G = window.GAME, m = G && G.menu, now = performance.now();
  if (!m || m.type === 'dialog') { NAVREP.held = null; NAVREP.menu = null; return; }
  // the one direction held (the first found), by the key that is down
  let code = null;
  for (const pair of NAVREP.dirs) { const k = pair.find(c => keys.has(c)); if (k) { code = k; break; } }
  // (a key already held when the menu opened, from walking, never repeats until it is let go)
  if (m !== NAVREP.menu) { NAVREP.menu = m; NAVREP.held = code; NAVREP.next = Infinity; return; }
  if (code !== NAVREP.held) { NAVREP.held = code; NAVREP.t0 = now; NAVREP.next = now + NAVREP.wait; return; }
  if (!code || now < NAVREP.next) return;
  pressed.add(code);
  NAVREP.next = now + (now - NAVREP.t0 > NAVREP.fast ? NAVREP.fastStep : NAVREP.step);
}
{ const base = endFrameInput; endFrameInput = (...a) => { const r = base(...a); try { navRepeatTick(); } catch (e) {} return r; }; }
