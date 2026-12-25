'use strict';
// LIGHTER DRAWING (2026-12-25, the performance list, the user: "build everything on the list that can be done now"). Measured with
// tools/test/perf_bench.js at a phone's picture size on FAST. Nothing here is meant to change how the game looks.
//   STAMPED OVALS   the shadow and the rank ring under everyone, the radar's dots: a hand-drawn oval costs the graphics chip a lot, and a
//                   crowd needs ~90 of them a frame. Each size and colour is drawn once into one shared picture (PST), then stamped.
//                   (One copy per size and colour. A first version kept one per quarter pixel of offset too: a moving crowd remade
//                   them all the time, 5 -> 31 ms of work a frame.)
//   CALM MENUS      a full page with nobody touching it is drawn every other frame (30 a second); any tap, key, drag, pointer move or
//                   scroll draws every frame again for a while (MCALM)
// PST.on = false and MCALM.on = false go back to the old way (for on / off tests).
const PST = { on: true, c: null, g: null, size: 1024, m: new Map(), x: 0, y: 0, h: 0, n: { hit: 0, make: 0, live: 0 } };
function pstPath(x, y, rx, ry, col, lw) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); }
}
// an oval at (x, y); lw 0 fills it, else the line's width. The caller's fade (globalAlpha) is kept.
function plOval(x, y, rx, ry, col, lw = 0) {
  const c = ctx, t = c.getTransform(), S = t.a;
  if (!PST.on || t.b || t.c || Math.abs(t.d - S) > 1e-6 || !(S > 0) || !(rx > 0 && ry > 0) || typeof col !== 'string' || col[0] === 'h' || c.globalCompositeOperation !== 'source-over' || c.filter !== 'none' || c.shadowBlur) { PST.n.live++; return pstPath(x, y, rx, ry, col, lw); }
  const RX = Math.round(rx * S * 4), RY = Math.round(ry * S * 4), LW = Math.round(lw * S * 8);
  if (!RX || !RY || RX > 1000 || RY > 1000 || LW > 100 || (lw && !LW)) { PST.n.live++; return pstPath(x, y, rx, ry, col, lw); }
  let C = PST.m.get(col); if (!C) { if (PST.m.size > 200) PST.m.clear(); C = new Map(); PST.m.set(col, C); }
  const key = (RX * 1024 + RY) * 128 + LW; let e = C.get(key);
  if (e) PST.n.hit++;
  else {
    const hw = Math.ceil(RX / 4 + LW / 16) + 2, hh = Math.ceil(RY / 4 + LW / 16) + 2, w = hw * 2 + 1, h = hh * 2 + 1;
    if (!PST.c) { PST.c = document.createElement('canvas'); PST.c.width = PST.c.height = PST.size; PST.g = PST.c.getContext('2d'); }
    if (PST.x + w + 1 > PST.size) { PST.x = 0; PST.y += PST.h; PST.h = 0; }
    if (PST.y + h + 1 > PST.size) { PST.g.clearRect(0, 0, PST.size, PST.size); PST.m.clear(); PST.m.set(col, C = new Map()); PST.x = PST.y = PST.h = 0; }
    const g = PST.g; g.beginPath(); g.ellipse(PST.x + hw + 0.5, PST.y + hh + 0.5, RX / 4, RY / 4, 0, 0, Math.PI * 2);
    if (LW) { g.strokeStyle = col; g.lineWidth = LW / 8; g.stroke(); } else { g.fillStyle = col; g.fill(); }
    e = { x: PST.x, y: PST.y, w, h, ox: hw + 0.5, oy: hh + 0.5 }; C.set(key, e); PST.n.make++;
    PST.x += w + 1; PST.h = Math.max(PST.h, h + 1);
  }
  const sm = c.imageSmoothingEnabled; if (!sm) c.imageSmoothingEnabled = true;
  const di = c.drawImage === seamlessImage ? CanvasRenderingContext2D.prototype.drawImage : c.drawImage;
  di.call(c, PST.c, e.x, e.y, e.w, e.h, x - e.ox / S, y - e.oy / S, e.w / S, e.h / S);
  if (!sm) c.imageSmoothingEnabled = false;
}
// hudbake.js hbStamp for parts drawn with the game's own helpers (they draw to ctx): ctx points at the copy while it is made
function plStamp(key, x, y, w, h, pad, draw) {
  return hbStamp(key, x, y, w, h, Math.ceil(pad * RES), g => { const c0 = ctx; ctx = g; g.imageSmoothingEnabled = false; try { draw(); } finally { ctx = c0; } });
}
const plReady = (...srcs) => srcs.every(s => { const i = img(s); return i && i.complete && i.naturalWidth; });

// ---- CALM MENUS
const MCALM = { on: true, gap: 24, wake: 700, types: new Set(['inv', 'pet', 'fusion', 'farm', 'shop', 'storage', 'kitchen', 'pantry', 'wardrobe', 'dining', 'titles', 'journal', 'journey', 'quest', 'sets', 'custom', 'craft', 'glog', 'credits', 'season', 'tower',
  'trials', 'mbook', 'market', 'mail', 'echo', 'lvcards', 'wrshop', 'soulaltar', 'rank', 'goddess', 'travel', 'netmenu', 'pause', 'trophies', 'dojoboard', 'dojoroad', 'tlboard', 'tlbook', 'zones', 'raid', 'login']), at: 0, busy: 0, m: null, sig: '', skipped: 0, owed: 0 };
// true: this frame may leave the picture as it is. dt it leaves out is owed to the next drawn frame (toasts and reveals count it)
function menuCalm(game, now, dt) {
  const M = MCALM, m = game.menu;
  if (!M.on || !m || !M.types.has(m.type) || m.anim > 0 || (game.reveals && game.reveals.length)) { M.m = null; M.at = now; return false; }
  const sig = `${mouse.x},${mouse.y},${m.scroll || 0},${m.tab},${m.cur},${m.sel && m.sel.length},${m.confirm ? 1 : 0}`;
  if (m !== M.m || sig !== M.sig || mouse.down || mouse.click || pressed.size || typed.length) { M.m = m; M.sig = sig; M.busy = now + M.wake; }
  if (now < M.busy || now - M.at >= M.gap || now < M.at) { M.at = now; return false; }
  // (the key hints a finger can tap are listed as they are drawn, touch.js TAPK: the last drawn list stays good)
  if (typeof TAPK !== 'undefined') TAPK.now = TAPK.last;
  M.skipped++; M.owed += dt; return true;
}
