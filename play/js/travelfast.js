'use strict';
// TRAVEL WITHOUT THE FREEZE (2026-12-26, lag report AUWS5D, the user: "BUILD IT"). Every trip from a waystone built the whole world
// anew (makeOverworld: 0.3-0.55 s on this PC) and then painted the new view in one go (0.6-0.9 s): 0.6-1.2 s of standing still on
// the user's S22. Now the world you are in is kept, as when you walk there, and the ground is painted a slice a frame behind a
// short dark fade with the place's name.
//   The hero and those with you are made anew on arrival, as before: full health, abilities ready.
//   Built anew all the same: another day has begun, a duel, invasion or OmegaKingX is on (they end when the world changes), or there is no
//   outdoor world to go back to.
// Loaded last (boot.js), so it wraps every other travelTo and frameBody.
const TFAST = { on: true, inMs: 140, outMs: 260, slice: 40, most: 4000, s: null, keep: false, log: [] };
// SLOW PHONES PAINT IT ALL FIRST (2026-12-28, lag report MV974L, the user: "BUILD IT: 1 and 2"). A TECNO crawled at 1 to 4 frames a second for 50 s after
// an arrival, then ran again at once. Only the view was painted behind the cover; the ground beside it followed in small steps while you played, a
// quarter second apart on a slow phone. On a phone at the lightest effects the cover now stays until that ground is done too, TFSLOW.ahead ms more
// at most, and the maps are drawn by the processor from the start (world.js BG_JOB.cpu).
const TFSLOW = { on: true, ahead: 2500, test: null };
const tfSlow = () => TFSLOW.test != null ? TFSLOW.test : TFSLOW.on && typeof TOUCH !== 'undefined' && TOUCH.on && typeof QL !== 'undefined' && (QL.auto >= 3 || QLK.from >= 3);
// (a new place: how slow the last one ran does not say how far ahead to paint here)
function tfSlowStart() { if (tfSlow()) { BG_JOB.cpu = true; BG_JOB.lag = 16; } }
// the outdoor world to travel in, or null: a new one is needed
function tfWorld(game) {
  if (!TFAST.on || (game.scene !== 'world' && game.scene !== 'hub') || (game.net && game.net.role === 'guest')) return null;
  const out = w => !!(w && w.overworld && !w.interior && !w.home && !w.cave && !w.rift && w.player && w.map && w.actors);
  const W = game.scene === 'hub' ? (out(game.hubOW) ? game.hubOW : null) : out(game.world) ? game.world : out(game.outside) ? game.outside : null;
  if (!W || W.tfDay !== wdDay() || W.tfPr !== game.profile) return null;
  if (game.riv || game.omg || invLive(game) || (game.net && game.net.duel)) return null;
  return W;
}
{
  const base = makeOverworld;
  makeOverworld = (game, ...a) => { const w = base(game, ...a); w.tfDay = wdDay(); w.tfPr = game.profile; return w; };
}
// main.js goTown('home') in the world as it is: the same hero as a new world would hold, at the front door
function tfHome(game, W) {
  const old = new Set([game.world && game.world.player, W.player, ...W.actors.filter(a => a.kind === 'player' && !a.netGid && !a.visEcho && !a.coop2)]);
  grantCoins(game); game.outside = null; game.titleW = null; game.hubOW = null; game.vehPark = null;
  W.actors = W.actors.filter(a => !old.has(a) && !(a.ally && old.has(a.owner)) && !a.netGid);   // (friends online come in beside you again: net.js)
  if (W.respawns) W.respawns = W.respawns.filter(r => !old.has(r.owner));
  W.reviveT = null; W.hitStop = 0; W.shake = 0; W.flash = null;
  const s = findOpen(W, HOME_DOOR.x + TOWN_OX, HOME_DOOR.y + 18 + TOWN_OY), p = makePlayerActor(game.profile, 0, s.x, s.y);
  p.dir = 2; W.actors.push(p); W.player = p; spawnFamiliars(W, p); spawnDog(W, p);
  W.region = regionIndexAt(p.x); W.name = regionName(W.region); W.popAt = null; W.spawnT = 0;
  game.world = W; game.scene = 'world'; if (game.net) game.net.wid = (game.net.wid || 0) + 1;   // (a friend's screen takes it as the new place it is)
}
{
  const base = GAME.goTown;
  // (2026-12-27, lag report JEAW4Y, the user: "BUILD IT": 0.7-1.1 s of standing still on every way home out of the Abyss Tower, a raid or the hub, and into a
  // raid room. They ask with { keep: true }: teleportHome, goAdventure, orOpenRoom. A new hero, a Regression and the like do not ask, and get a new world.)
  GAME.goTown = function (from, o, ...a) { const W = (TFAST.keep || (o && o.keep)) && from === 'home' ? tfWorld(this) : null; if (!W) return base.call(this, from, o, ...a);
    tfHome(this, W);
    // (home out of the tower or a raid with the ground there gone: a slow phone gets the cover instead of standing still)
    if (tfSlow() && !TFAST.s && !(typeof ADVCARD !== 'undefined' && ADVCARD.s) && !this.net && tfNext(W)) { tfSlowStart(); TFAST.s = { phase: 'paint', guest: true, t: 0, t0: performance.now(), longest: 0, goMs: 0, w: W, place: 'HEARTHVALE' }; }
  };
}
{
  const base = travelTo;
  const go = (game, dest) => { TFAST.keep = true; try { base(game, dest); } finally { TFAST.keep = false; } };
  TFAST.go = go;
  travelTo = (game, dest) => {
    if (TFAST.s) return;
    if (!TFAST.on || game.scene !== 'world' || (typeof ADVCARD !== 'undefined' && ADVCARD.s)) { go(game, dest); return; }
    TFAST.s = { phase: 'in', t: 0, dest, w: game.world };
  };
}
// the ground on screen that is not painted yet, nearest the middle first
function tfNext(w) {
  const bg = w.bg; if (!w.overworld || !bg || !bg.lazy || !bg.chunks || !waterRef() || bank088Wait()) return null;
  const vw = VW / (w.zoom || ZOOM), mid = clamp(w.player.x, vw / 2, WILDS.w * T - vw / 2); let best = null, bd = Infinity;
  for (const ch of bg.chunks) if (!ch.c && ch.x < mid + vw / 2 + 24 && ch.x + ch.w > mid - vw / 2 - 24) { const d = Math.abs(ch.x + ch.w / 2 - mid); if (d < bd) { bd = d; best = ch; } }
  return best;
}
function tfCover(k, S) {
  resetView(); ctx.save(); ctx.globalAlpha = clamp(k, 0, 1); ctx.fillStyle = '#0e0906'; ctx.fillRect(0, 0, VW, VH);
  if (S.place) {
    let sz = 24; while (sz > 14 && textW(S.place, sz) > VW - 60) sz -= 2;
    text(S.place, VW / 2, VH / 2 - 8, '#ffd27a', sz);
    const on = Math.floor(performance.now() / 160) % 3; for (let i = 0; i < 3; i++) { ctx.fillStyle = i === on ? '#ffd27a' : 'rgba(255,233,168,0.35)'; ctx.fillRect(Math.round(VW / 2 - 10 + i * 8), Math.round(VH / 2 + 16), 4, 4); }
  }
  ctx.restore(); resetView();
}
{
  const fb = frameBody;
  const quiet = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
  frameBody = (now, dt) => {
    const S = TFAST.s, g = GAME; if (!S) { fb(now, dt); if (TFAST.s && TFAST.s.guest) tfCover(1, TFAST.s); return; }
    if (S.phase === 'in') {
      quiet(); fb(now, dt); S.t += Math.min(dt, 50);
      if (g.scene !== 'world' || g.world !== S.w) { TFAST.s = null; return; }   // (something else took you away meanwhile: no trip)
      tfCover(S.t / TFAST.inMs, S); if (S.t >= TFAST.inMs) S.phase = 'go'; return;
    }
    if (S.phase === 'go') {
      quiet(); const t = performance.now(); if (g.menu) g.closeMenu();
      try { TFAST.go(g, S.dest); } catch (e) { TFAST.s = null; throw e; }
      const R = REGIONS[g.world.region]; S.place = String(g.world.name || '').replace(/^.*· /, '').replace(/ \(.*$/, '').toUpperCase() || (R && R.town ? 'HEARTHVALE' : '');
      S.kept = g.world === S.w || S.w.door != null; S.goMs = performance.now() - t; S.phase = 'paint'; S.t = 0; S.t0 = performance.now(); S.longest = 0; tfSlowStart(); tfCover(1, S); return;
    }
    if (S.phase === 'paint') {
      quiet(); const t = performance.now(), w = g.world;
      if (g.scene !== 'world' || !w || !w.player) { TFAST.s = null; return fb(now, dt); }
      if (g.net && g.net.role === 'host') netHostTick(g, w, dt); else if (g.net && g.net.role === 'guest') netGuestFrame(g, dt);   // (friends stay connected)
      const more = () => { S.seen = S.seen || performance.now(); return tfSlow() && performance.now() - S.seen < TFSLOW.ahead ? advCardAhead(w) : null; };
      let ch; while (performance.now() - t < TFAST.slice && (ch = tfNext(w) || more())) if (!bgJobRun(w.bg, ch, Math.max(1, TFAST.slice - (performance.now() - t)))) break;
      S.longest = Math.max(S.longest, performance.now() - t); tfCover(1, S);
      if (!(tfNext(w) || more()) || performance.now() - S.t0 > TFAST.most + (tfSlow() ? TFSLOW.ahead : 0)) { S.ahead = S.seen ? performance.now() - S.seen : 0; S.phase = 'show'; } return;
    }
    if (S.phase === 'show') {   // (the first picture of the new place, still under the cover: its monsters and first drawings are made here)
      quiet(); const t = performance.now(); fb(now, dt); tfCover(1, S); S.show = performance.now() - t; S.phase = 'out'; S.t = 0;
      TFAST.log.push({ go: Math.round(S.goMs), paint: Math.round(t - S.t0), ahead: Math.round(S.ahead || 0), slice: Math.round(S.longest), show: Math.round(S.show) }); if (TFAST.log.length > 20) TFAST.log.shift(); return;
    }
    fb(now, dt); S.t += Math.min(dt, 50);
    if (S.t >= TFAST.outMs || g.scene !== 'world') { TFAST.s = null; return; }
    tfCover(1 - S.t / TFAST.outMs, S);
  };
}
// A FRIEND ONLINE is carried along when the host travels, and their screen painted the new place in one go too: the same cover there. Their
// place's name follows them as well (it kept the name of where they had come outdoors).
const TGUEST = { x: null, w: null, far: 1500 };
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt, ...a) => {
    const r = base(game, dt, ...a), w = game.world, p = w && w.player;
    if (!w || !w.overworld || !p) { TGUEST.x = null; return r; }
    w.tfPr = null;   // (a friend's world, as the host shows it: never kept as your own)
    const i = regionIndexAt(p.x); if (i !== w.region || w.tfNamed !== i) { w.region = w.tfNamed = i; w.name = regionName(i); }
    if (TFAST.on && !TFAST.s && TGUEST.w === w && TGUEST.x != null && Math.abs(p.x - TGUEST.x) > TGUEST.far && tfNext(w))
      TFAST.s = { phase: 'paint', guest: true, t: 0, t0: performance.now(), longest: 0, goMs: 0, w, place: String(w.name || '').replace(/^.*· /, '').replace(/ \(.*$/, '').toUpperCase() };
    TGUEST.w = w; TGUEST.x = p.x; return r;
  };
  const ds = drawScene;
  drawScene = now => { if (TFAST.s && TFAST.s.guest && TFAST.s.phase === 'paint') return; return ds(now); };
}
// THE FIRST LOOK AT THE DECK (AUWS5D: 90-170 ms of work in the frame that opened it, nearly all of it drawings made once and kept: the
// book, the letters, the card frames). They are made behind the adventure's loading card instead: the page is drawn once, and the card,
// still whole, is laid over it in the same frame, so it is never seen.
const TWARM = { on: true, pr: null, ms: 0 };
function tfWarmDeck(game) {
  if (!TWARM.on || TWARM.pr === game.profile || game.menu || typeof MAIN_MENU_DRAW === 'undefined' || !MAIN_MENU_DRAW.inv) return;
  // (the page lists what you have seen, for its NEW dots: put back as it was, invextras.js)
  const pr = game.profile, seen = pr.invKnown && pr.invKnown.slice(), t = performance.now(); TWARM.pr = pr;
  try { resetView(); ctx.save(); MAIN_MENU_DRAW.inv(game, inventoryMenu(), t); } catch (e) { console.warn('deck warm-up', e); } finally { ctx.restore(); frameReset(); resetView(); if (seen) pr.invKnown = seen; else delete pr.invKnown; }
  TWARM.ms = performance.now() - t;
}
{
  const fb = frameBody;
  frameBody = (now, dt) => {
    const S = typeof ADVCARD !== 'undefined' && ADVCARD.s, was = S && S.phase; fb(now, dt);
    if ((was === 'build' || was === 'paint') && ADVCARD.s === S && S.phase === 'out') { tfWarmDeck(GAME); advCardDraw(1, S); }
  };
}
