'use strict';
// THE BEHEMOTH'S SCREAM (2026-12-23, the user: "if raid boss scream a shockwave hits you blocking/silence your player unable to use
// skills or layer for 10second if hit does it at 50% low Hp does also below 25% so it does the AOE shoxk wave 2 times"; BUILD IT).
//   WHEN     once at half and once at a quarter of the boss's health. One great blow past both marks: the second waits until the
//            first one's silence is over. A fight carried on by a new host starts past the marks its health is already under.
//   WARNING  ORSC.warn ms: the boss stands still and rears up, a pixel ring closes on it, then the wave runs out over the floor.
//   HIT      each hunter on their own as the wave passes their feet: silenced ORSC.hush ms flat. A dash (or anything else that
//            can't be hurt just then) goes through it, also one up to ORSC.dashEase ms before; a perfect parry turns it; a plain guard does not. No damage.
//   HUSHED   a.hushT: no Q / E / R, level card or fusion, no Layer (nor Ki, which sits in its place). A Layer already on runs on.
//            It is the Silenced debuff (debuffs.js, status.silence) with the Layer added: a cure potion ends both.
// The host's game decides; the wave is one entry of world.fx, which every friend's screen gets (net.js NET_VIS), and a friend's
// own hushT comes with the rest of their hero's numbers (NET_ME).
const ORSC = { marks: [0.5, 0.25], warn: 1500, speed: 300, hush: 10000, parryEase: 450, dashEase: 700, flat: 1.4, rear: 0.1, col: '#5ae8d8', heard: null, slots: false };
NET_ME.push('hushT');
const hushed = a => !!a && a.hushT > 0;
const orscFloor = () => ({ x0: OR_LOOK.floor.x0 * T, x1: (OR_LOOK.floor.x1 + 1) * T, y0: OR_LOOK.floor.y0 * T, y1: (OR_LOOK.floor.y1 + 1) * T });
const orscDist = (S, x, y) => Math.hypot(x - S.x, (y - S.y) * ORSC.flat);
function orscSay(world, a) { const now = performance.now(); if (a._silT > now) return; a._silT = now + 900; floatText(world, a.x, a.y - 50, 'SILENCED', '#ffffff', 8); }
function orscLift(w) { for (const a of w.actors) if (a.hushT > 0) { a.hushT = 0; if (a.status) delete a.status.silence; } }

// ---- the boss (host): when it screams, and the wave
function orscStart(w, b) {
  const F = orscFloor(), S = { orscream: true, id: Math.round(performance.now()), x: Math.round(b.x), y: Math.round(b.y), t: 0, warn: ORSC.warn };
  const far = Math.max(...[[F.x0, F.y0], [F.x1, F.y0], [F.x0, F.y1], [F.x1, F.y1]].map(q => orscDist(S, q[0], q[1])));
  S.dur = S.warn + far / ORSC.speed * 1000 + 200;
  w.fx.push(S); b.orScr++; b.scream = { S, r: 0, base: b.scale, done: new Set() }; b.scrWait = S.warn + 1000 + ORSC.hush; b.vx = b.vy = 0;
  floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'SCREAM!', ORSC.col, 12);
  if (window.GAME && GAME.world === w) orSay(GAME, 'The Behemoth draws breath · dash through its scream');
}
function orscHit(w, a, ms = ORSC.hush) {   // (ms: the tower's Wardens silence for less, towerroad.js)
  if (a.dead || a.hp <= 0 || a.devGod) return;
  // (a dash just before it counts: one away from the boss outruns the wave, which would catch the hunter as the dash ends)
  const dashed = a.dashCd > 0 && (a.dashCdMax || DASH.cd) - a.dashCd < ORSC.dashEase;
  if (a.state === 'dashing' || dashed || a.invuln > 0) { floatText(w, a.x, a.y - 44, 'DODGED', '#9fe8ff', 9); return; }
  if (a.state === 'block' && a.blockT < guardPerfect(a) + ORSC.parryEase) {
    a.blockFlash = 160; floatText(w, a.x, a.y - 44, 'PARRY!', '#ffe08a', 11); w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: '#ffe08a' });
    if (typeof SFX !== 'undefined') SFX.parry(); return;
  }
  if (typeof tmBell === 'function' && tmBell(w, a)) return;   // (a Quiet Bell takes it: towermarket.js)
  a.hushT = ms; a.status.silence = Math.max(a.status.silence || 0, ms); a._silT = performance.now() + 900;
  floatText(w, a.x, a.y - 50, `SILENCED · ${ms / 1000} s`, '#ffffff', 9);
}
function orscTick(w, b, dt) {
  const f = b.hp / Math.max(1, b.maxHp);
  if (b.orScr == null) { b.orScr = ORSC.marks.filter(k => f <= k).length; b.scrWait = 0; }
  while ((b.orOwe || 0) < ORSC.marks.length && f <= ORSC.marks[b.orOwe || 0]) b.orOwe = (b.orOwe || 0) + 1;   // (marks passed: it heals a little, a mark once passed stays owed)
  const X = b.scream;
  if (X) {
    const S = X.S; S.t = X.t = (X.t || 0) + dt;
    if (S.t < S.warn) { const k = S.t / S.warn; b.scale = X.base * (1 + ORSC.rear * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2)); return; }
    if (!X.out) { X.out = true; b.scale = X.base; w.shake = Math.max(w.shake || 0, 3); }
    // (2026-12-23: a friend is met by the wave where their own screen shows it, a moment behind: netfeel.js nfBack)
    const r = (S.t - S.warn) / 1000 * ORSC.speed;
    for (const h of orHeroes(window.GAME, w)) if (!X.done.has(h.pid) && orscDist(S, h.a.x, h.a.y) <= r - (h.G && typeof nfBack === 'function' ? nfBack(h.G) / 1000 * ORSC.speed : 0)) { X.done.add(h.pid); orscHit(w, h.a); }
    X.r = r; if (S.t >= S.dur) b.scream = null;
    return;
  }
  if (b.scrWait > 0) b.scrWait -= dt;
  if (b.orScr < (b.orOwe || 0) && !(b.scrWait > 0) && b.state === 'free' && !b.windup && !b.dash && !(b.fadeT > 0) && !orReeling(b)) orscStart(w, b);
}
const orscWarning = b => !!(b.scream && b.scream.S.t < b.scream.S.warn);
{
  const base = monsterAI;
  monsterAI = function (world, m, dt) {
    if (orscWarning(m)) { m.vx = m.vy = 0; setAnim(m, 'idle', true); return; }   // (rooted while it draws breath)
    return base.apply(this, arguments);
  };
  const kit = bossKitTick;
  bossKitTick = function (w, a, dt) { if (orscWarning(a) && a.kitT) for (const k in a.kitT) a.kitT[k] = Math.max(a.kitT[k], 900); return kit.apply(this, arguments); };   // (no new hazards over the warning)
}
{ const won = orWon; orWon = function (game, w) { orscLift(w); return won.apply(this, arguments); }; }
{ const lost = orLost; orLost = function (game, w) { orscLift(w); return lost.apply(this, arguments); }; }

// ---- the hushed hunter's controls
{
  const ua = updateActor;
  updateActor = function (world, a, dt, input) {
    if (a.oraidBoss && !a.dead && !a.dying && a.hp > 0.5) orscTick(world, a, dt);
    if (a.hushT > 0) {
      if (!(a.status && a.status.silence > 0) || a.dead) a.hushT = 0;   // (cured)
      else {
        a.hushT = Math.max(0, a.hushT - dt);
        if (input && (input.layer || input.fusion || a.layerReq)) orscSay(world, a);
        a.layerReq = false; a.selReq = null; a.haloHoldAt = 0;
        if (input && (input.layer || input.layerHeld || input.fusion)) input = Object.assign({}, input, { layer: false, layerHeld: false, fusion: false });
        return ua.call(this, world, a, dt, input);
      }
    }
    return ua.apply(this, arguments);
  };
  const lv = lvCast;
  lvCast = function (game, w, a) { if (hushed(a)) { orscSay(w, a); return; } return lv.apply(this, arguments); };
}

// ---- the screen: the wave on the floor, the greyed slots
// a ring of 2 px blocks, only where the floor is (the crypt's walls stay clean)
function orscRing(S, r, col, al, F, gap) {
  if (r < 4) return; const n = Math.ceil(Math.PI * 2 * r / (gap || 2.2)); let px = -1, py = -1;
  ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, x = Math.round((S.x + Math.cos(t) * r) / 2) * 2, y = Math.round((S.y + Math.sin(t) * r / ORSC.flat) / 2) * 2;
    if ((x === px && y === py) || x < F.x0 || x > F.x1 - 2 || y < F.y0 || y > F.y1 - 2) continue; px = x; py = y; ctx.rect(x, y, 2, 2);
  }
  ctx.fill();
}
function orscDraw(S) {
  const F = S.f || orscFloor(); ctx.save();
  if (S.t < S.warn) {
    const k = S.t / S.warn, r = 30 + (1 - k) * 62;
    orscRing(S, r + 2, '#0a1a22', 0.7, F); orscRing(S, r, ORSC.col, 0.55 + 0.4 * k, F);
    orscRing(S, 30, '#ffffff', 0.25 + 0.5 * k, F, 7);
  } else {
    const r = (S.t - S.warn) / 1000 * ORSC.speed;
    orscRing(S, r + 3, '#0a1a22', 0.75, F); orscRing(S, r + 1, '#ffffff', 0.95, F); orscRing(S, r - 1, ORSC.col, 0.95, F); orscRing(S, r - 3, ORSC.col, 0.8, F);
    orscRing(S, r - 9, ORSC.col, 0.4, F, 4.4); orscRing(S, r - 16, ORSC.col, 0.22, F, 7);
  }
  ctx.restore();
}
function orscHear(S) {   // (each screen plays its own: a low breath in, then a short soft roar)
  const part = S.t < S.warn ? 'in' : 'out', key = S.id + part; if (ORSC.heard === key) return; ORSC.heard = key;
  if (typeof rgSound === 'function') rgSound(part === 'in' ? 'rise' : 'roar');
}
{
  const base = drawBossFx;
  drawBossFx = function (w, now) { base.apply(this, arguments); for (const f of w.fx || []) if (f && f.orscream && f.t < f.dur) { orscDraw(f); orscHear(f); } };
  const fx = drawFx;
  drawFx = function (f) { if (f && f.orscream) return; return fx.apply(this, arguments); };
}
// the slots: dark, the Silenced icon on them, and the seconds left on LAYER (skillSlot draws o.hush, hud.js; so the phone's
// buttons, which draw their slot themselves, get it too: touch.js)
{
  const base = drawSpellBar;
  drawSpellBar = function (a) { ORSC.slots = hushed(a); try { return base.apply(this, arguments); } finally { ORSC.slots = false; } };
  const lb = drawLayerButton;
  drawLayerButton = function (a, cx, cy, key, now) { const r = lb.apply(this, arguments); if (hushed(a)) ORSC.after = { cx, cy, s: Math.ceil(a.hushT / 1000), now }; return r; };
  // (after the Ki cup, which is drawn over the crest)
  const ki = drawKiOnLayer;
  drawKiOnLayer = function (game, a, cx, cy, now) { const r = ki.apply(this, arguments); orscCrest(); return r; };
}
function orscCrest() {
  const C = ORSC.after; if (!C) return; ORSC.after = null; const R = 15;
  ctx.save(); ctx.fillStyle = 'rgba(8,8,18,0.74)'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; ctx.lineTo(C.cx + Math.cos(t) * R, C.cy + Math.sin(t) * R); } ctx.fill(); ctx.restore();
  dbIcon('silence', C.cx - 6, C.cy - 11, 12, C.now); text(String(C.s), C.cx, C.cy + 7, '#ffffff', 8);
}
// the phone's own LAYER button
if (typeof TOUCH !== 'undefined') {
  let el = null, last = '';
  const f = () => {
    const G = window.GAME, a = G && G.world && G.world.player, s = hushed(a) ? String(Math.ceil(a.hushT / 1000)) : ''; if (s === last) return;
    el = el || document.querySelector('.b[data-id="layer"]'); if (!el) return;
    last = s; el.textContent = s ? s + ' s' : 'LAYER'; el.style.filter = s ? 'grayscale(1) brightness(0.8)' : '';
  };
  const ef = endFrameInput; endFrameInput = (...a) => { if (TOUCH.on) try { f(); } catch (e) {} return ef(...a); };
}
// the list on the left: a friend's screen has only hushT (their statuses stay with the host)
{ const B = typeof BUFFS !== 'undefined' && BUFFS.find(q => q.key === 'silence'); if (B) { const g = B.get; B.get = a => g(a) || a.hushT || 0; } }
