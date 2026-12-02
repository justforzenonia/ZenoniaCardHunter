'use strict';
// PERFORMANCE MEMOS (2026-11-27, from the improvement list, B2 and B4). Loaded last, so it wraps the finished functions.
//   B2  enemiesOf(world, a) built a new filtered list of every actor for every monster, every frame (N x N work in a crowded
//       fight). Now one list per side (team) is built once per frame and shared; a hero in a friendly duel still gets its own.
//   B4  cardStacks(pr) copied, sorted and grouped the whole card collection 8-12 times a frame while the inventory was open.
//       Now the last result is reused while a quick fingerprint of the cards, the deck, the spell slots, the fusion and the
//       open menu is unchanged, so a change to any card shows at once.
const PMEMO = { f: 0 };
{ const ef = endFrameInput; endFrameInput = (...a) => { PMEMO.f++; return ef(...a); }; }
// ---- B2
{
  const base = enemiesOf, cache = new Map(); let f = -1, w0 = null;
  enemiesOf = (world, a) => {
    if (!a || a.duelLive || !world) return base(world, a);
    if (f !== PMEMO.f || w0 !== world) { cache.clear(); f = PMEMO.f; w0 = world; }
    let L = cache.get(a.team); if (!L) { L = base(world, a); cache.set(a.team, L); }
    return L;
  };
}
// ---- B4 (the key also carries the F element filter and the slot being filled: they change the list too)
function pmHash(h, s) { s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
function pmCardsSig(pr) {
  let h = (pr.cards || []).length | 0;
  for (const c of pr.cards || []) {
    h = pmHash(h, c.uid);
    h = (h * 31 + (c.tier | 0) + (c.aw | 0) * 7 + (c.eng ? 97 + (c.eng.tier | 0) : 0) + (c.fusion ? 5 : 0) + (c.hl ? (c.hl.lv | 0) * 3 + 1 : 0)) | 0;
    if (c.eng) h = pmHash(h, c.eng.id); if (c.skin) h = pmHash(h, c.skin); if (c.skinOwn) h = pmHash(h, c.skinOwn.join(','));
  }
  for (const u of pr.deck || []) h = pmHash(h, u);
  for (const u of pr.spells || []) h = pmHash(h, u || '-');
  return pmHash(h, pr.fusion || '');
}
{
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    if (!pr || !pr.cards) return base(pr);
    const M = window.GAME && GAME.menu, key = M ? M.type + ':' + (M.tab || '') + ':' + (M.cardEl || '') + ':' + (M.fillSlot != null ? M.fillSlot : '') : '-', sig = pmCardsSig(pr);
    if (memo && memo.pr === pr && memo.sig === sig && memo.key === key) return memo.out;
    const out = base(pr); memo = { pr, sig, key, out }; return out;
  };
}
// ---- B1 / E5 (2026-11-27): on PERFORMANCE = Fast (Settings; meant for slower phones) the world is drawn without its per-sprite
// filters (glows, tints, drop-shadows) and blurred shadows, the costliest effects on a phone's GPU. Sharp looks as before, and
// menus are untouched (Soul Frame colours still show there). Only while drawWorld runs.
{
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'filter'), sd = Object.getOwnPropertyDescriptor(P, 'shadowBlur');
  let off = false;
  if (fd && fd.set) Object.defineProperty(P, 'filter', { configurable: true, enumerable: fd.enumerable, get: fd.get, set(v) { if (off && v !== 'none') return; fd.set.call(this, v); } });
  if (sd && sd.set) Object.defineProperty(P, 'shadowBlur', { configurable: true, enumerable: sd.enumerable, get: sd.get, set(v) { if (off && v) return; sd.set.call(this, v); } });
  const dw = drawWorld;
  drawWorld = (...a) => { off = !!(typeof SET !== 'undefined' && SET.fast); try { return dw(...a); } finally { off = false; } };
  // (B14: ground chunks painted ahead in idle time, world.js bgIdlePaint, are painted under the same rule as inside drawWorld)
  PMEMO.asWorld = fn => { const o = off; off = !!(typeof SET !== 'undefined' && SET.fast); try { return fn(); } finally { off = o; } };
}
// ---- B15 (2026-11-27): THE HERO'S SPEED. speedOf runs through five layers (combat.js, then foeelite, vehicles, cavetraps and
// foodcards.js), and a hero's speed is asked for several times a frame (moving, the car's checks and sound, the animals).
// A hero's last answer is kept for the frame (PMEMO.f) and used again only while every value those layers read is the same
// (a status, a meal, the car's throttle, a snare...), so a change in the middle of a frame still shows at once.
{
  const base = speedOf, M = { f: -1, a: null, v: 0, k: [] };
  speedOf = a => {
    if (!a || a.kind !== 'player' || !a.status || (a.foodBuff && !a.foodBuff.E)) return base(a);
    const P = a.passives, me = a.meal, fb = a.foodBuff, k = M.k;
    const sw = P ? P.swift : undefined, lb = a.transcend > 0 ? layerBoost(a) : 0, ms = me ? me.speed : undefined, sn = a.snareUntil > performance.now();
    if (M.f === PMEMO.f && M.a === a && k[0] === a.spd && k[1] === sw && k[2] === lb && k[3] === ms && k[4] === a.devSpeed && k[5] === a.driving
      && k[6] === (a.weedsT > 0) && k[7] === (a.spellHasteT > 0) && k[8] === !!a.status.slow && k[9] === !!a.status.freeze && k[10] === a.elite
      && k[11] === a.vThrottle && k[12] === sn && k[13] === (fb ? fb.E.speed : undefined)) return M.v;
    const v = base(a);
    M.f = PMEMO.f; M.a = a; M.v = v;
    k[0] = a.spd; k[1] = sw; k[2] = lb; k[3] = ms; k[4] = a.devSpeed; k[5] = a.driving; k[6] = a.weedsT > 0; k[7] = a.spellHasteT > 0;
    k[8] = !!a.status.slow; k[9] = !!a.status.freeze; k[10] = a.elite; k[11] = a.vThrottle; k[12] = sn; k[13] = fb ? fb.E.speed : undefined;
    return v;
  };
}
// ---- PHONE LAG FIXES (2026-11-28, the user's phone playtest; DESIGN.md "Phone lag fixes"). PWARM: work done ahead in idle time,
// one small job per idle moment (requestIdleCallback), so the frame where it would be needed finds it ready.
//   pwarmAdd(key, fn): queue fn once per key; fn returns false to be called again later (not loaded yet, or one step of several).
//   Every second or so pwarmWatch looks at where the hero is and queues what may be needed soon:
//   - the Wilds: the sheets of the monsters that live round the hero, decoded (a new monster's first draw decoded its sheet then)
//   - the hero's three skills: their effect frames' colour copies (world.js fcTinted), so a first cast draws no new filter passes
//   - a town: the Summoning Shrine's cabinet (cabinet.js cabBake, two full-screen bakes), its art, and the card wall's art
//   - the Summoning Shrine open: the cabinet's other four lights, used during a summon
//   - a black hole opening: its banner's crest and title (journey.js buildCrest, holeTitlePix), the wings and its plate's art
//   fn(deadline) may return 'step': one step of a longer job done (morecards.js tintStep); the job stays first in the queue
//   (2026-11-28, DESIGN.md "Colouring in small steps"), so what was queued first (the monsters near the hero) is finished first.
const PWARM = { q: [], keys: new Set(), done: new Set(), busy: false, f: 0, g: null, gl: undefined };
function pwarmAdd(key, fn) {
  if (PWARM.keys.has(key) || PWARM.done.has(key)) return;
  PWARM.keys.add(key); PWARM.q.push({ key, fn, n: 0, s: 0 }); pwarmKick();
}
function pwarmKick() {
  if (PWARM.busy || !PWARM.q.length) return;
  PWARM.busy = true;
  if (typeof requestIdleCallback === 'function') requestIdleCallback(pwarmRun, { timeout: 2000 });
  else setTimeout(() => pwarmRun(null), 150);
}
function pwarmRun(dl) {
  PWARM.busy = false;
  const J = PWARM.q.shift(); if (!J) return;
  let r = true;
  try { r = J.fn(dl); } catch (e) { r = true; }
  const done = r !== false;
  if (r === 'step' && ++J.s < 20000) PWARM.q.unshift(J);
  else if (done || ++J.n > 60) { PWARM.keys.delete(J.key); if (done) PWARM.done.add(J.key); } else PWARM.q.push(J);
  // (a short breath between jobs, so a frame always gets in between)
  if (PWARM.q.length) setTimeout(pwarmKick, 30);
}
// an image decoded ahead (its first draw no longer decodes it in the middle of a frame)
function pwarmImg(src) {
  if (!src) return;
  pwarmAdd('img:' + src, () => { const im = img(src); if (!im || !im.complete || !im.naturalWidth) return false; if (im.decode) im.decode().catch(() => {}); return true; });
}
// a canvas made in idle time is painted now (a one-pixel read), not later in the frame that first shows it
function pwarmFlush(c) { try { if (c && c.getContext) c.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) {} }
// the same without a wait (2026-11-28): the browser paints a canvas only when it is first used; copying it into a WebGL texture
// makes the graphics card paint it now, and the main thread goes on (no read-back, so the canvas also stays on the card).
// false when there is no WebGL (the caller then uses pwarmFlush)
function pwarmGpu(c) {
  try {
    let G = PWARM.gl;
    if (G === undefined) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1;
      const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      G = PWARM.gl = gl ? { gl, t: gl.createTexture() } : null;
      if (G) { gl.bindTexture(gl.TEXTURE_2D, G.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); }
    }
    if (!G || !c || G.gl.isContextLost()) return false;
    const gl = G.gl;
    gl.bindTexture(gl.TEXTURE_2D, G.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    // (then back to one pixel, so the copy's memory is let go)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.flush();
    return true;
  } catch (e) { return false; }
}
// the filter string as the canvas gives it back (the colour copies are keyed by it)
function pwarmFilter(f) { const g = PWARM.g || (PWARM.g = document.createElement('canvas').getContext('2d')); g.filter = 'none'; g.filter = f; return g.filter; }
function pwarmSkills(p) {
  // (on PERFORMANCE = Fast the world draws no filters at all: nothing to make)
  if ((typeof SET !== 'undefined' && SET.fast) || typeof fcTinted !== 'function' || !p || !p.spells || !D.fx || !D.fx.skill) return;
  const B = D.fx.skill, im = B.canvas || img(B.imgs ? B.imgs[0] : B.img);
  for (const sp of p.spells) {
    if (!sp || sp.fx == null) continue;
    const f0 = elementFilter(sp.el), f = pwarmFilter((f0 === 'none' ? '' : f0 + ' ') + `hue-rotate(${sp.hue || 0}deg)`);
    pwarmAdd('skill:' + sp.fx + '|' + f, () => {
      if (!im || !im.complete || !im.naturalWidth) return false;
      if (!fcColorOnly(f)) return true;
      const seen = new Set();
      for (let d = 0; d < 4; d++) { const seq = B.anims[fxDir(sp.fx, d)]; if (!seq) continue; for (const e of seq) { const r = e && B.frames[e[0]]; if (!r || seen.has(e[0])) continue; seen.add(e[0]); FCACHE.frame = -2; FCACHE.made = 0; const E = fcTinted(im, r[0], r[1], r[2], r[3], f); if (E) pwarmFlush(E.c); } }
      return true;
    });
  }
}
function pwarmWilds(w) {
  const R = typeof regionAt === 'function' && regionAt(w.player.x); if (!R || R.zone < 0) return;
  for (const zi of [R.zone, R.zone + 1]) {
    const Z = ZONES[zi]; if (!Z) continue;
    for (const sp of (Z.mobs || []).concat(Z.mobs2 || [])) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
  }
}
function pwarmShrine(open) {
  if (typeof cabBake !== 'function') return;
  for (const th of open ? ['dark', 'green', 'red', 'rainbow'] : ['violet', 'gold']) pwarmAdd('cab:' + th, () => { pwarmFlush(cabBake(th)); return true; });
  if (open) return;
  for (const s of [CASINO.fx.sheet, CASINO.coin.sheet, CASINO.hall, 'assets/card_back.png', 'assets/ui_crown.png']) pwarmImg(s);
  const rows = typeof casinoWallCards === 'function' && casinoWallCards();
  if (rows) for (const row of rows) for (const [sp] of row) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
}
function pwarmHole(c) {
  if (typeof buildCrest !== 'function' || !c) return;
  const rank = caveRank(c), T = holeTier(rank), H = holeTheme(rank, T), name = dreadOf(rank).name;
  pwarmAdd('crest:' + rank + '|' + T, () => { buildCrest(rank, T); return true; });
  pwarmAdd('htitle:' + name + '|' + T, () => { holeTitlePix(name, fontPx(name.length > 16 ? 18 + T : 21 + T * 1.5), H, T); return true; });
  pwarmAdd('wings', () => { if (!WING_IMG.naturalWidth) return false; WING_IMG.decode().catch(() => {}); return true; });
  const A = HOLE_PLATE_ART[HOLE_DREAD.indexOf(dreadOf(rank))]; if (A) pwarmImg(A.src);
}
function pwarmWatch() {
  const G = window.GAME, w = G && G.world, p = w && w.player;
  if (!G || G.scene !== 'world' || !p || !G.profile) return;
  if (G.menu && G.menu.type === 'gacha') { if (!G.menu.results) pwarmShrine(true); return; }
  // (2026-12-02, the user's lag report HF5FUT: on a phone each cabinet bake is one 100-135 ms job, and it ran anywhere in town, even
  // behind other menus. On touch it now waits until the hero is near the Card Hall, on the way to the summons, with no menu open)
  const nearHall = () => { const H = VILLAGE.shops.find(q => q.id === 'cards'); return !H || Math.hypot(p.x - (H.bx * T + 8 + TOWN_OX), p.y - (H.by * T + TOWN_OY)) < 220; };
  if (w.overworld && !w.interior && typeof inTown === 'function' && inTown(p.x)) { if (!(typeof TOUCH !== 'undefined' && TOUCH.on) || (!G.menu && nearHall())) pwarmShrine(false); }
  else if (w.overworld && !w.interior) pwarmWilds(w);
  pwarmSkills(p);
  if (w.caves) for (const c of w.caves) if (c.open) pwarmHole(c);
}
{ const ef = endFrameInput; endFrameInput = (...a) => { if (++PWARM.f % 45 === 0) { try { pwarmWatch(); } catch (e) {} } return ef(...a); }; }
