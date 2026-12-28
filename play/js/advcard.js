'use strict';
// THE WAY INTO THE WORLD (2026-12-22, lag report ERFDP8: pressing ADVENTURE builds the whole world, makeOverworld, in one go:
// 330-450 ms on this PC, the hub stood still for 0.6-0.7 s on the user's phone. The user picked mock-up A,
// _mockups/adventure_card_options.jpg). ADVENTURE from the hub now shows a card first: the hub's own picture of Hearthvale
// (pvp.js HUB_SNAP) fades in over ADVCARD.inMs, the place's name in gold on a dark band at the bottom, "The road out of the
// hub is opening..." under it. The world is built behind the whole card (the screen keeps showing it while the build runs),
// and the card then fades out over the first moments in the world (ADVCARD.outMs).
//   Words: HEARTHVALE, or the area you left off in (main.js goAdventure, pr.lastPos) with "Back where you left off...".
//   Not for: a first day or the beach start (firstday.js, beachstart.js: their own way in), an online room, a hub with no
//   picture yet, or ADVCARD.on = false; those go in at once, as before.
//   While the card fades in the hub takes no taps or keys. If something else takes the game out of the hub meanwhile (an
//   invasion crossing), the card goes and nothing is built.
// Loaded last (boot.js FILES), so it wraps every other goAdventure from outside.
const ADVCARD = { on: true, inMs: 220, outMs: 380, slice: 30, ahead: 500, most: 4000, s: null, go: false };
{
  const ga = GAME.goAdventure;
  GAME.goAdventure = function (...a) {
    const S = ADVCARD, pr = this.profile;
    let skip = ADVCARD.go || !S.on || !!S.s || this.scene !== 'hub' || !!this.net || typeof HUB_SNAP === 'undefined' || !HUB_SNAP || !pr;
    try { if (!skip && ((typeof fdIsFresh === 'function' && fdIsFresh(pr)) || (typeof bsOn === 'function' && bsOn(pr)))) skip = true; } catch (e) { skip = true; }
    if (skip) return ga.apply(this, a);
    S.s = { t: 0, a, self: this, phase: 'in', words: advCardWords(pr), call: ga };
  };
}
// the ground beside the view that is not painted yet (world.js bgIdleNext, from where you will stand)
function advCardAhead(w) {
  const bg = w.bg; if (!w.overworld || !bg || !bg.lazy || !bg.chunks) return null;
  const vw = VW / (w.zoom || ZOOM); return bgIdleNext(bg, { x: clamp(w.player.x - vw / 2, 0, Math.max(0, WILDS.w * T - vw)) }, vw);
}
// the name in gold and the line under it
function advCardWords(pr) {
  let place = 'HEARTHVALE', line = 'The road out of the hub is opening...';
  try {
    const L = spotLast(pr);
    if (L && isFinite(L.x) && isFinite(L.y) && typeof regionIndexAt === 'function' && typeof regionName === 'function') {
      const R = REGIONS[regionIndexAt(L.x)], nm = String(regionName(regionIndexAt(L.x)) || '').replace(/^.*· /, '').replace(/ \(.*$/, '');
      if (R && !R.town && nm) { place = nm.toUpperCase(); line = 'Back where you left off...'; }
    }
  } catch (e) {}
  return { place, line };
}
function advCardDraw(k, S) {
  if (!(k > 0) || typeof HUB_SNAP === 'undefined' || !HUB_SNAP) return;
  const W = VW, H = VH;
  resetView(); ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(HUB_SNAP, 0, 0, W, H);
  ctx.fillStyle = 'rgba(14,9,6,0.18)'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, H - 100, 0, H - 40); g.addColorStop(0, 'rgba(14,9,6,0)'); g.addColorStop(0.35, 'rgba(14,9,6,0.72)'); g.addColorStop(1, 'rgba(14,9,6,0.82)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const P = S.words.place; let sz = 26; while (sz > 14 && textW(P, sz) > W - 40) sz -= 2;
  text(P, W / 2, H - 58, '#ffd27a', sz);
  text(S.words.line, W / 2, H - 34, '#ffe9a8', 10);
  // (three small lights, the middle one lit, stepping along while the card fades in)
  const on = Math.floor(S.t / 120) % 3;
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i === on ? '#ffd27a' : 'rgba(255,233,168,0.35)'; ctx.fillRect(Math.round(W / 2 - 10 + i * 8), H - 22, 4, 4); }
  ctx.restore(); resetView();
}
{
  const fb = frameBody;
  frameBody = (now, dt) => {
    const S = ADVCARD.s;
    if (!S) return fb(now, dt);
    const g = S.self;
    if (S.phase === 'in') {
      if (g.scene !== 'hub') { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      fb(now, dt);
      S.t += Math.min(dt, 50);
      advCardDraw(S.t / ADVCARD.inMs, S);
      if (S.t >= ADVCARD.inMs) S.phase = 'build';
      return;
    }
    if (S.phase === 'build') {
      // (the whole card was shown last frame and stays on screen while the world is built)
      if (g.scene !== 'hub') { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      // (the hub's button closed its menu, but main.js frameBody made a fresh hub menu while the card faded in: closed again here,
      // or it stayed open over the world)
      if (g.menu && g.menu.type === 'hub') g.closeMenu();
      ADVCARD.go = true;
      try { S.call.apply(g, S.a); } catch (e) { ADVCARD.s = null; throw e; } finally { ADVCARD.go = false; }
      // (2026-12-27, lag report DKM6AZ, BUILD IT: the view was painted in this same frame, 0.4 s of the 0.5-1 s the card stood still, and the ground
      // beside it just after, while you walked: one stop of 0.7 s. Both are painted now behind the card, a slice a frame, its lights moving)
      if (typeof tfNext === 'function' && tfNext(g.world)) { S.phase = 'paint'; S.t0 = performance.now(); S.seen = 0; tfSlowStart(); advCardDraw(1, S); return; }
      S.phase = 'out'; S.t = 0;
      fb(now, dt);
      advCardDraw(1, S);
      return;
    }
    if (S.phase === 'paint') {
      const w = g.world, t = performance.now();
      if (g.scene !== 'world' || !w || !w.player) { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      if (g.net && g.net.role === 'host') netHostTick(g, w, dt);
      let ch = null;
      while (performance.now() - t < ADVCARD.slice) {
        ch = tfNext(w); if (!ch) { S.seen = S.seen || performance.now(); ch = performance.now() - S.seen < (tfSlow() ? TFSLOW.ahead : ADVCARD.ahead) ? advCardAhead(w) : null; }
        if (!ch || !bgJobRun(w.bg, ch, Math.max(1, ADVCARD.slice - (performance.now() - t)))) break;
      }
      S.t += Math.min(dt, 50); S.long = Math.max(S.long || 0, performance.now() - t);
      if (!ch || performance.now() - S.t0 > ADVCARD.most + (tfSlow() ? TFSLOW.ahead : 0)) { S.phase = 'out'; S.t = 0; ADVCARD.last = { ahead: Math.round(S.seen ? performance.now() - S.seen : 0), ms: Math.round(performance.now() - S.t0), slice: Math.round(S.long) }; fb(now, dt); }
      advCardDraw(1, S);
      return;
    }
    fb(now, dt);
    S.t += Math.min(dt, 50);
    if (S.t >= ADVCARD.outMs || g.scene === 'hub' || g.scene === 'title') { ADVCARD.s = null; return; }
    advCardDraw(1 - S.t / ADVCARD.outMs, S);
  };
}
