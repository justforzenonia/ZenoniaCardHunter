'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_45.js'] = 1;
// ==== js/netfeel.js ====
'use strict';
// HOW ONLINE PLAY FEELS (2026-12-23, ONLINE_STABILITY_LIST.md, the user: "build second batch"). Items 88, 25, 90, 26, 23, 83, 24, 32,
// 30, 84, 14 and 19. The host's game still runs the fight; this file is what a friend's phone does so it doesn't feel far away, and
// what the host does so a friend is judged by what they saw.
//   ONE CLOCK (88)      each message carries the sender's time and comes back with the host's, so every phone knows the host's clock to
//                       a few ms (N.ck, netHostNow). Asked at the start and once a second after.
//   ONE MOMENT (25)     a friend's screen shows one moment of the host's fight, N.rt, a little in the past: places, swings, wind-ups,
//                       shots, numbers and sounds all of that same moment. Pictures wait in N.q till their moment has come.
//   TELEGRAPHS (90)     a wind-up travels with the time it will land and is drawn to end then (earlier on a slow line, by as much as
//                       the host can't look back).
//   SHOTS (26)          fly by themselves between pictures, along their own line.
//   YOUR OWN HERO (23)  walks, dashes, guards, swings the whole combo and starts a spell at once. Each press has a number (aq); the
//                       host says which it has played, so an older picture never pulls the hero back. A correction slides over
//                       NFEEL.slide ms (24). A swing that reaches a foe flashes and sounds at once; the number is the host's (32).
//   THE HOST LOOKS BACK (30, 84)   a friend's keys say which moment their screen showed (sv). A blow against them waits, at most
//                       NFEEL.back ms, for the keys of the moment it landed on their screen: guarding, parrying, dashing or already
//                       out of it there counts. Their own swings meet the monsters where they saw them.
//   MENUS (14)          with the bag open the pictures, the rewards and the line go on.
//   DROPPED (19)        nothing hurts a hunter whose line is gone, and they are safe for a moment when it is back.
// slide: how long a correction takes; back: how far the host looks back; min / max: how far in the past a friend's screen may be;
// rough: the same on a very uneven line, item 100;
// quiet: a friend silent this long is safe, safe: and stays so this long after coming back; grace: how much longer than the line's own
// delay the host may still be busy with a move this screen has finished (move: counted from when it began it, too)
const NFEEL = { slide: 100, back: 200, min: 55, max: 250, rough: 330, jump: 160, ahead: 100, quiet: 700, safe: 2000, grace: 150, move: 300, wait: 800, menuSend: 120, keepQ: 60, hist: 80 };
NET_ME.push('gBroken');

// ---- THE SHARED CLOCK (88)
// (friend) the host's time now, as this phone knows it
const netHostNow = N => performance.now() + (N && N.ck ? N.ck.off : N && N.io ? -N.io.off : 0);
function nfClock(N, s) {
  const E = s.me && s.me[N.gid] && s.me[N.gid].ce; if (!E || E[0] === N.ckLast) return;
  N.ckLast = E[0]; const now = performance.now(), trip = (now - E[0]) - (s.at - E[1]); if (!(trip >= 0 && trip < 5000)) return;
  const C = N.ck = N.ck || { L: [], off: 0, n: 0 };
  C.L.push({ off: ((E[1] - E[0]) + (s.at - now)) / 2, trip, at: now }); C.n++;
  // (the quickest trip of the last half minute says it best: the least time lost on the way)
  C.L = C.L.filter(e => now - e.at < 30000).slice(-30);
  const B = C.L.reduce((a, b) => (b.trip < a.trip ? b : a)); C.off = B.off; C.trip = B.trip;
}
// (friend) which moment of the host's fight this screen shows right now
const nfShown = N => (N.rt ? N.rt + Math.min(250, performance.now() - N.rtAt) : 0);
// (friend) how long the host's word takes to be seen here and answered there, as the host measures it
const nfLagOf = N => (N && N.lag) || 0;
// how much sooner a warning ends on a line the host can't look back all the way for
const nfEarly = lag => clamp(lag - NFEEL.back, 0, 250);
// the moment to show: behind the newest picture by one gap between pictures and what the slower ones are late, held steady
// (it runs up to a tenth faster or slower to follow the line, never in jumps)
function nfTime(N) {
  const now = performance.now(), O = N.io; if (!O) return 0;
  const late = O.late && O.late.length ? O.late.slice().sort((a, b) => a - b)[Math.floor(O.late.length * 0.9)] : 20;
  const D = N.delay = clamp(O.gap + late + 8, NFEEL.min, late > 170 && netSw('light') ? NFEEL.rough : NFEEL.max), want = now - O.off - D, el = Math.min(500, now - (N.rtAt || now));
  if (!N.rt || Math.abs(want - N.rt - el) > 400) N.rt = want;
  else N.rt += el + clamp(want - N.rt - el, -0.1 * el, 0.1 * el);
  N.rtAt = now; return N.rt;
}
function netInterpNote(N, s) {   // (netlink.js netGuestSnap: a picture came)
  if (!s || s.at == null || s.away) return;
  const O = N.io = N.io || { offs: [], late: [], gap: 60, last: 0, off: 0 }, d = performance.now() - s.at;
  O.offs.push(d); if (O.offs.length > 100) O.offs.shift();
  O.off = Math.min.apply(null, O.offs);
  O.late.push(Math.min(400, d - O.off)); if (O.late.length > 40) O.late.shift();
  if (O.last && s.at > O.last) O.gap = O.gap * 0.85 + Math.min(300, s.at - O.last) * 0.15;
  O.last = s.at;
}

// ---- ONE MOMENT (25): pictures wait for theirs
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const r = base(game, N, s); if (!r || !s) return r;
    netTry('clock', () => nfClock(N, s));
    const M = s.me && s.me[N.gid]; if (M && M.lg != null) N.lag = M.lg;
    const Q = N.q = N.q || []; Q.push(s); Object.defineProperty(s, '_got', { value: performance.now(), enumerable: false });
    // (a page that drew nothing for a while: its pictures become one)
    if (Q.length > NFEEL.keepQ) Q.splice(0, 2, nfJoin(Q[0], Q[1]));
    return r;
  };
}
// a picture passed over: what it alone told (words, sounds, profiles, the things on the ground) goes into the next
function nfJoin(a, b) {
  if (a.away || b.away) return b;
  if (a.fl && a.fl.length) b.fl = a.fl.concat(b.fl || []).slice(-40);
  if (a.sx && a.sx.length) b.sx = a.sx.concat(b.sx || []).slice(-12);
  if (a.vx && b.pk) b.vx = a.vx.concat(b.vx || []);
  for (const k of ['host', 'gp', 'ob']) if (a[k] && !b[k]) b[k] = a[k];
  const nf = (a.acts || []).filter(e => e.nf); if (nf.length) { const B = nfBy(b); for (const e of nf) { const q = B.get(e.i); if (q && !q.nf) q.nf = e.nf; } }
  return b;
}
const nfBy = s => s._by || (Object.defineProperty(s, '_by', { value: new Map((s.acts || []).map(e => [e.i, e])), enumerable: false }), s._by);
const nfMine = (N, s) => (s && s.acts ? s.acts.find(e => e.who === N.gid) : null);
const nfNewest = N => (N.q && N.q.length ? N.q[N.q.length - 1] : N.applied || N.snap);
// a correction seen: from where it was drawn to where it belongs, over NFEEL.slide ms (24)
function nfSlide(a, x, y, tx, ty) { const d = Math.hypot(x - tx, y - ty); a._o = d > 0.5 && d < NFEEL.jump ? { x: x - tx, y: y - ty, at: performance.now() } : null; }
function nfOff(a) {
  const o = a._o; if (!o) return null; const k = 1 - (performance.now() - o.at) / NFEEL.slide; if (k <= 0) { a._o = null; return null; }
  const e = k * k * (3 - 2 * k); return [o.x * e, o.y * e];
}
{
  const base = netApply;
  netApply = (game, w, S, dt) => {
    const N = game.net; if (!N || N.role !== 'guest' || !S) return base(game, w, S, dt);
    const Q = N.q = N.q || [], rt = nfTime(N) || S.at;
    let A = null; while (Q.length && (!N.applied || Q[0].away || Q[0].at <= rt)) { const s = Q.shift(); A = A ? nfJoin(A, s) : s; if (!N.applied && !A.away) break; }
    const old = N.applied, X = A || old || S, me0 = w && w.player, P = N.pred && N.pred.me === me0 && N.pred.on ? N.pred : null;
    const keep = P ? nfKeep(P, me0) : null, wt = me0 ? me0.t : 0, was = me0 ? [me0.x, me0.y] : null;
    const r = base(game, w, X, dt);
    if (X.away) return r;
    netTry('one moment', () => {
      const W = game.world, me = W && W.player; if (!W) return;
      if (A && W === w) nfFresh(N, W, X, rt);
      if (A) N.prevX = old && old !== X && !old.away && W === w ? old : null;
      nfPlaces(N, W, X, rt, dt);
      nfTells(N, W, X, rt);
      if (me && !nfOwnHero(game)) nfOwnNow(N, me, dt, was);
      if (me && me === me0) {
        // (this screen's own swing or cast runs on with its own clock while the host's is the same one)
        const T = N.pred && N.pred.over; if (!P && T) { if (me.anim === T.anim && performance.now() - T.at < 1500) me.t = Math.max(me.t, wt); else N.pred.over = null; }
        if (A) nfHost(N, W, me, X, was);
        if (P && P.on) nfPut(P, me, keep, X, N);
      }
    });
    return r;
  };
}
// who walks and fights on their own screen (netPredStep). A co-op friend doesn't: the host pulls them along and through doors, so
// their hero is the one thing shown from the newest picture instead of the moment the rest is at: any sooner is better
const nfOwnHero = game => !!(game.invGuest || game.oraidGuest);
function nfOwnNow(N, me, dt, was) {
  const S = nfNewest(N), e = S && !S.away && nfMine(N, S); if (!e) return;
  me.dir = e.d; me.anim = e.an; me.loop = e.lp; me.animMul = e.am || 1; me.state = e.st; me.t = (e.t || 0) + performance.now() - (S._got || performance.now());
  const x = was ? was[0] : e.x, y = was ? was[1] : e.y, far = Math.hypot(e.x - x, e.y - y) > NFEEL.jump, k = far ? 1 : 1 - Math.exp(-Math.min(dt, 100) / 45);
  me.x = me._lx = me.tx = x + (e.x - x) * k; me.y = me._ly = me.ty = y + (e.y - y) * k; me.z = far ? e.z || 0 : (me.z || 0) + ((e.z || 0) - (me.z || 0)) * Math.max(k, 0.5); me._o = null;
}
// a new picture is in: its timers moved on to the moment shown, shots along their line, this screen's own effects put back
function nfFresh(N, w, X, rt) {
  const lag = clamp(rt - X.at, 0, 400);
  for (const e of X.acts) { const a = N.acts[e.i]; if (!a) continue; a.t = (e.t || 0) + lag; if (a.crushWind > 0) a.crushWind = Math.max(1, a.crushWind - lag); }
  if (!X.pk) for (const p of w.projs || []) nfFly(p, lag);
  const L = N.loc; if (!L) return;
  const now = performance.now();
  // (the host's copies of what this screen has shown already: its own plain shots, the dash's ring)
  if (now < (L.shotTill || 0)) w.projs = (w.projs || []).filter(p => !(p.owner === w.player && (p.arrow || p.orb) && L.speeds.has(Math.round(Math.hypot(p.vx, p.vy)))));
  if (L.dash && now - L.dash.at < 900) w.rings = (w.rings || []).filter(q => !(q.r === 14 && q.col === '#9fe8ff' && Math.hypot(q.x - L.dash.x, q.y - L.dash.y) < 26));
  for (const k in L.fx) { L.fx[k] = L.fx[k].filter(o => nfAlive(k, o)); if (L.fx[k].length) w[k] = (w[k] || []).concat(L.fx[k]); }
}
const nfAlive = (k, o) => { const life = NET_VIS[k]; return k === 'projs' ? o.life > 0 : o.t < (life === 'dur' ? o.dur : life === 'life' ? o.life : life === 'impact' ? IMPACT_MS : life); };
// SHOTS FLY BY THEMSELVES (26): net.js netAgeVis moves each one every frame
function nfFly(p, dt) { p.t = (p.t || 0) + dt; p.life -= dt; p.x += (p.vx || 0) * dt / 1000; p.y += (p.vy || 0) * dt / 1000; }
// everyone's place at the moment shown: between the picture before it and the one after; run dry, on for a moment and then still
function nfPlaces(N, w, X, rt, dt) {
  const B = N.q && N.q.find(s => !s.away && s.at > X.at), P = N.pred, dry = !B && rt > X.at + 5, XB = nfBy(X), BB = B && nfBy(B), VB = N.prevX && nfBy(N.prevX);
  for (const a of w.actors) {
    if (P && P.on && a === P.me) continue;
    const p = XB.get(a.netId); if (!p) continue;
    let x = p.x, y = p.y; const q = BB && BB.get(a.netId), v = VB && VB.get(a.netId), lx = a._lx, ly = a._ly;
    if (q && Math.hypot(q.x - p.x, q.y - p.y) < NFEEL.jump) {
      const k = clamp((rt - X.at) / Math.max(1, B.at - X.at), 0, 1); x += (q.x - p.x) * k; y += (q.y - p.y) * k; if (q.z || p.z) a.z = (p.z || 0) + ((q.z || 0) - (p.z || 0)) * k;
    } else if (dry && v && Math.hypot(v.x - p.x, v.y - p.y) < NFEEL.jump) {
      const k = Math.min(NFEEL.ahead, rt - X.at) / Math.max(1, X.at - N.prevX.at); x += (p.x - v.x) * k; y += (p.y - v.y) * k;
    }
    // (pictures again after a dry spell: it slides to where it belongs)
    if (N.dry && !dry && lx != null) nfSlide(a, lx, ly, x, y);
    // (one far away is told every third picture, netpack.js: it glides there)
    if (p.fw && lx != null && Math.hypot(lx - x, ly - y) < NFEEL.jump) { const k = 1 - Math.exp(-Math.min(dt || 16, 100) / 110); x = lx + (x - lx) * k; y = ly + (y - ly) * k; }
    const o = nfOff(a); a._bx = x; a._by = y; if (o) { x += o[0]; y += o[1]; }
    a.x = a._lx = x; a.y = a._ly = y; a.tx = x; a.ty = y;
  }
  N.dry = dry;
}
// TELEGRAPHS (90): the newest word on when each blow lands. On a line slower than the host can look back they end that much sooner
function nfTells(N, w, X, rt) {
  const S = nfNewest(N); if (!S || S.away || !S.acts) return;
  const E = nfEarly(nfLagOf(N)), XB = nfBy(X);
  for (const e of S.acts) {
    if (!e.wu && !e.cw && !(XB.get(e.i) || {}).wu) continue;
    const a = N.acts[e.i], x = XB.get(e.i); if (!a) continue;
    const full = e.wu ? (e.wu[1] ? FOE_WINDUP.ms : BOSS_WINDUP) : 0, src = e.wu ? e : x && x.wu ? x : null;
    if (src && src.wu) { const at = src === e ? S.at : X.at, left = src.wu[0] + at - rt - E; a.windup = left > 0 && (left <= (full || BOSS_WINDUP) || (x && x.wu)) ? { t: left, small: !!src.wu[1], net: true } : null; }
    if (e.cw) { const left = e.cw + S.at - rt - E; a.crushWind = left > 0 && left <= GCRUSH.wind ? left : a.crushWind > 0 && left > 0 ? left : 0; }
  }
}

// ---- YOUR OWN HERO (23, 83, 24, 32)
// P (N.pred): on: this screen has the hero; st: 'free' | 'dash' | 'block' | 'swing' | 'cast'; x, y: where it stands; wait: the number of
// the last press begun here; since: the picture on which control came back; endRt: the moment the last move here ended
const nfEdges = p => !!(p && (p.atk || p.dash || p.layer || p.spell.some(Boolean)));
function netPredStamp(N, body) {   // (netlink.js netWsIn: with the keys)
  const P = N.pred, now = performance.now();
  if (body.atk || body.dash || body.layer || (body.spell && body.spell.some(Boolean))) { N.aq = (N.aq || 0) + 1; N.aqAt = now;
    // (pressed while the host has the hero: this screen waits for the host to have played it before it takes over again)
    if (P && !P.on) { P.wait = N.aq; P.at = P.wAt = now; } }
  if (N.aq) body.aq = N.aq;
  if (N.rt) body.sv = Math.round(nfShown(N));
  // (the clock: every message at first, then once a second)
  if (!N.ck || N.ck.n < 8 || now - (N.ctAt || 0) > 1000) { body.ct = Math.round(now * 10) / 10; N.ctAt = now; }
  if (P && P.on && P.me) { body.px = Math.round(P.x * 10) / 10; body.py = Math.round(P.y * 10) / 10; body.pd = P.me.dir; }
}
function nfKeep(P, me) { const K = {}; for (const k of ['x', 'y', 'z', 'dir', 'anim', 't', 'loop', 'state', 'running', 'animMul', 'blockT', 'trail', 'castLen']) K[k] = me[k]; return K; }
function nfPut(P, me, K, X, N) {
  Object.assign(me, K);
  const M = X.me && X.me[N.gid] || {}, now = performance.now();
  // (cooldowns begun here, till the host has begun them too)
  if (P.dashAt && !(M.aq >= P.dq)) me.dashCd = Math.max(me.dashCd || 0, DASH.cd - (now - P.dashAt)), me.dashCdMax = DASH.cd;
  if (P.cd && !(M.aq >= P.cd.q)) { if (me.cds) me.cds[P.cd.i] = Math.max(me.cds[P.cd.i] || 0, P.cd.ms - (now - P.cd.at)); } else P.cd = null;
}
function nfLose(P, me) { P.on = false; P.over = me.anim === 'idle' || me.anim === 'walk' ? null : { anim: me.anim, at: performance.now() }; P.st = 'host'; P.moveT = 0; me.running = false; }
// a new picture: does the host have the hero (hit, thrown, moved, a move this screen didn't begin)?
function nfHost(N, w, me, X, was) {
  const P = N.pred; if (!P || P.me !== me || !P.on || X.at <= P.since) return;
  const M = X.me && X.me[N.gid] || {}, H = nfMine(N, X) || {}, st = H.st, acked = nfAcked(P, M);
  // (when the host began the last press: a line that stood still for a moment began it late)
  if (acked && P.ack !== P.wait) { P.ack = P.wait; P.ackRt = X.at; }
  let lose = false, back = false;
  if (H.dd) lose = true;
  else if ((M.rj || 0) !== P.rj) { P.rj = M.rj || 0; lose = true; }
  else if (st === 'hurt' || st === 'air' || st === 'down') lose = !(P.st === 'dash' && !acked);   // (a dash on its way breaks out of it)
  else if (st === 'cast') lose = P.st !== 'cast' || acked;   // (its own cast: the host's from here, with its effects)
  else if (P.st === 'cast' && acked) back = st === 'free';   // (the host didn't cast: out of mana by a hair, silenced)
  else if (P.st === 'free' && (st !== 'free' || M.pv === 0)) lose = acked && X.at > Math.max((P.endRt || 0) + nfLagOf(N), (P.ackRt || 0) + NFEEL.move) + NFEEL.grace;   // (still busy with a move finished here long ago)
  if (back) { P.st = 'free'; P.endRt = X.at; }
  if (!lose) return;
  const x = was ? was[0] : me.x, y = was ? was[1] : me.y; nfLose(P, me);
  nfSlide(me, x, y, H.x == null ? x : H.x, H.y == null ? y : H.y);
  me.x = me._lx = x; me.y = me._ly = y;
}
const nfMute = { m: {} };
// a sound this screen has played already: the host's copy is left out once (netsfx.js)
const nfMuteAdd = k => { const L = nfMute.m[k] = (nfMute.m[k] || []).filter(t => performance.now() < t); if (L.length < 4) L.push(performance.now() + 700); };
const nfMuted = k => { const L = nfMute.m[k]; if (!L || !L.length) return false; const now = performance.now(); while (L.length && L[0] < now) L.shift(); return L.length ? (L.shift(), true) : false; };
// effects made here and only here: kept beside the host's lists, which every picture replaces
function nfLocal(N, w, fn) {
  const L = N.loc = N.loc || { fx: {}, speeds: new Set() }, n = {}; for (const k in NET_VIS) { w[k] = w[k] || []; n[k] = w[k].length; }
  const st = w.strikes, sh = w.shake, hs = w.hitStop; w.strikes = [];
  try { fn(); } finally { w.strikes = st || []; w.shake = sh; w.hitStop = hs; }
  for (const k in NET_VIS) if (k !== 'drops' && w[k].length > n[k]) L.fx[k] = (L.fx[k] || []).concat(w[k].slice(n[k]));
  return L;
}
const nfSound = (k, ...a) => { if (typeof SFX === 'undefined' || !SFX[k]) return; nfMuteAdd(k); SFX[k](...a); };
// A HIT YOU FEEL AT ONCE (32): the foe flashes and shudders, a small spark, the sound. Its number comes with the host's word
function nfHitFeel(N, w, me, o, x, y) {
  const now = performance.now(); if (o._felt > now - 60) return; o._felt = now;
  o.flashT = 90; o.vibUntil = now + 96; if (o.kind === 'monster' && !o.ally && !o.dummy) hitJolt(o, o.x - me.x || 1, o.y - me.y);
  const L = heroLayer(me), dx = o.x - me.x || 1, dy = o.y - me.y;
  nfLocal(N, w, () => impactBurst(w, x == null ? o.x - clamp(dx * 0.15, -6, 6) : x, (y == null ? o.y : y) - 14 - (o.z || 0), L ? L.bloom : '#ffd27a', 5, dx, dy));
  nfSound('hit', { big: false, crit: false, magic: false, hurtPlayer: false });
}
function nfFace(me, pad) { if (pad && (pad.mx || pad.my)) me.dir = pad.mx ? (pad.mx > 0 ? 1 : 3) : (pad.my > 0 ? 2 : 0); }
function nfIdle(P, me, N) { P.st = 'free'; P.endRt = nfShown(N); me.state = 'free'; setAnim(me, 'idle', true); }
function nfSwing(N, w, P, me, name) {   // (combat.js startSwing: turn to a foe close by)
  let best = null, bd = AIM_RANGE; const lock = lonPick(w, me);   // (lockon.js, as the host will)
  if (lock !== undefined) { best = lock; lonTake(me, lock); }
  else for (const o of enemiesOf(w, me)) { if (o.state === 'down') continue; const d = Math.hypot(o.x - me.x, (o.y - me.y) * 1.4); if (d < bd) { bd = d; best = o; } }
  if (best) me.dir = dirTo(best.x - me.x, best.y - me.y);
  P.st = 'swing'; P.queued = false; P.hit = new Set(); P.shot = false; me.state = 'attack'; me.running = false; setAnim(me, name); me.t = 0;
  if (me.style !== 'mage' && me.style !== 'archer') nfSound('swing', name === 'atk3');
}
function nfDash(N, w, P, me, pad) {
  let dx = pad.mx, dy = pad.my; if (!dx && !dy) [dx, dy] = DV[me.dir]; const n = Math.hypot(dx, dy) || 1; nfFace(me, pad);
  P.st = 'dash'; P.dash = { t: DASH.dur, dx: dx / n, dy: dy / n }; P.dashAt = performance.now(); P.dq = nfWait(P, N); P.moveT = RUN.after + 1;
  me.state = 'dashing'; me.z = 0; me.trail = []; me.dashCd = me.dashCdMax = DASH.cd; setAnim(me, 'walk', true);
  const L = nfLocal(N, w, () => w.rings.push({ x: P.x, y: P.y, r: 14, t: 120, col: '#9fe8ff' })); L.dash = { x: P.x, y: P.y, at: P.dashAt };
  nfSound('dash');
}
// the number of the press being played: the one just sent, or the next to go
const nfPress = N => (performance.now() - (N.aqAt || -1e9) < 5 ? N.aq : (N.aq || 0) + 1);
const nfWait = (P, N) => { P.wAt = performance.now(); return (P.wait = nfPress(N)); };
// has the host played it? (one on the older version never says: taken as played after a while)
const nfAcked = (P, M) => !P.wait || M.aq >= P.wait || (M.ce === undefined && M.aq === undefined && performance.now() - P.wAt > 450);
// may this press begin here? By the newest word from the host, moved on to when the press gets there
const nfDashOk = (N, P, M, S) => (P.dashAt && !(M.aq >= P.dq) ? performance.now() - P.dashAt >= DASH.cd : (M.dashCd || 0) - (netHostNow(N) - S.at) <= 30);
function nfCastable(N, P, me, M, S, i) {
  const sp = me.spells && me.spells[i]; if (!sp || me.transcend > 0 || me.hushT > 0 || me.mp < sp.mp) return null;
  const left = P.cd && P.cd.i === i && !(M.aq >= P.cd.q) ? P.cd.ms : ((M.cds || [])[i] || 0) - (netHostNow(N) - S.at); return left <= 30 ? sp : null;
}
function nfCast(N, w, P, me, sp, i) {   // (only its beginning: the pose, the sound, a small sigil. The spell itself is the host's)
  P.st = 'cast'; P.at = performance.now(); nfWait(P, N); me.state = 'cast'; me.running = false;
  setAnim(me, 'cast'); me.castLen = castFit(me, 'cast', CAST_FIT.min, CAST_FIT.max); fitAnim(me, 'cast', me.castLen);
  if (sp) { const ms = sp.cd * (1 - (me.cdr || 0) / 100); P.cd = { i, ms, at: P.at, q: P.wait }; if (me.cds) me.cds[i] = ms; const L = heroLayer(me); nfLocal(N, w, () => w.rings.push({ x: P.x, y: P.y, r: 12, t: 60, col: L.bloom })); }
  nfSound('cast', false);
}
// each frame, once the picture is in
function netPredStep(game, dt) {
  const N = game.net, w = game.world, me = w && w.player;
  if (!N || N.role !== 'guest' || !nfOwnHero(game) || !me || me.netWho !== N.gid || N.lost || N.away || !N.applied) { if (N) N.pred = null; return; }
  const now = performance.now(), S = nfNewest(N), M = (S.me && S.me[N.gid]) || {}, H = nfMine(N, S);
  let P = N.pred; if (!P || P.me !== me) P = N.pred = { me, on: false, st: 'host', rj: M.rj || 0, x: me.x, y: me.y, since: 0, wait: 0, endRt: 0, moveT: 0 };
  nfOwnFx(N, w, me, dt);
  const pad = game.menu ? null : readPad(SOLO), known = H && !H.dd && me.hp > 0 && !me.dead;
  if (!P.on) {
    // (down, thrown or reeling: a dash that is ready breaks out of it at once, as it will on the host)
    if (pad && pad.dash && known && ['hurt', 'air', 'down'].includes(me.state) && ['hurt', 'air', 'down'].includes(H.st) && nfDashOk(N, P, M, S)) { P.on = true; P.since = S.at; P.rj = M.rj || 0; P.x = me.x; P.y = me.y; nfDash(N, w, P, me, pad); }
    else if (known && ((M.pv === 1 && H.st === 'free') || (H.st === 'block' && !me.gBroken)) && (nfAcked(P, M) || now - P.wAt > NFEEL.wait) && (M.rj || 0) >= 0 && S.at > P.since) {
      P.on = true; P.since = S.at; P.rj = M.rj || 0; P.over = null; P.x = H.x; P.y = H.y; P.moveT = 0; nfSlide(me, me.x, me.y, H.x, H.y); nfIdle(P, me, N); P.endRt = S.at;
      if (H.st === 'block' && pad && pad.block) { P.st = 'block'; me.state = 'block'; me.blockT = (M.blockT || 0) + Math.max(0, netHostNow(N) - S.at); }   // (still guarding)
    } else return;
  }
  const x0 = me.x, y0 = me.y; me.x = P.x; me.y = P.y;
  const step = Math.min(dt, 100);
  if (pad && pad.dash && P.st !== 'dash' && P.st !== 'cast' && nfDashOk(N, P, M, S)) nfDash(N, w, P, me, pad);
  switch (P.st) {
    case 'dash': {
      const d = P.dash; d.t -= dt; netPredMove(w, me, d.dx * DASH.speed * dt / 1000, d.dy * DASH.speed * dt / 1000);
      (me.trail = me.trail || []).push({ x: me.x, y: me.y, t: 0 });
      if (d.t <= 0) nfIdle(P, me, N);
      break;
    }
    case 'block':
      me.blockT = (me.blockT || 0) + dt; nfFace(me, pad);
      if (!pad || !pad.block || me.gBroken) nfIdle(P, me, N);
      break;
    case 'swing': nfSwinging(N, w, P, me, pad, dt, M, S); break;
    case 'cast': if (now - P.at > NFEEL.wait) nfIdle(P, me, N); break;
    default: nfFree(N, w, P, me, pad, step, M, S);
  }
  if (P.on) { P.x = me.x; P.y = me.y; const o = nfOff(me); if (o) { me.x += o[0]; me.y += o[1]; } me._lx = me.x; me._ly = me.y; } else { me.x = x0; me.y = y0; }
}
function nfFree(N, w, P, me, pad, dt, M, S) {   // (combat.js playerFree)
  me.state = 'free'; lonPad(me, pad);
  if (pad && pad.layer && !(me.transcend > 0) && !((M.layerCd || 0) > 0) && !(me.hushT > 0)) { nfCast(N, w, P, me); return; }
  if (pad && pad.block && !me.gBroken) { P.st = 'block'; me.state = 'block'; me.blockT = 0; me.running = false; setAnim(me, 'idle', true); return; }
  if (pad) for (let i = 0; i < 3; i++) if (pad.spell[i]) { const sp = nfCastable(N, P, me, M, S, i); if (sp) { nfFace(me, pad); nfCast(N, w, P, me, sp, i); return; } }
  if (pad && pad.atk && !(me.counterT > 0) && !me.driving) { nfSwing(N, w, P, me, 'atk1'); P.chain = 0; nfWait(P, N); return; }
  if (pad && (pad.mx || pad.my)) {
    nfFace(me, pad); P.moveT += dt; me.running = P.moveT > RUN.after;
    const n = Math.hypot(pad.mx, pad.my), sp = (me.pspd || speedOf(me)) * (me.running && !me.driving ? RUN.mul : 1) * dt / 1000;
    netPredMove(w, me, pad.mx / n * sp, pad.my / n * sp); setAnim(me, 'walk', true);
  } else { P.moveT = 0; me.running = false; setAnim(me, 'idle', true); }
}
function nfSwinging(N, w, P, me, pad, dt, M, S) {   // (combat.js 'attack' and meleeHits)
  const len = animLen(me), k = me.t / Math.max(1, len);
  if (k < 0.6) netPredMove(w, me, DV[me.dir][0] * LUNGE * dt / 1000, DV[me.dir][1] * LUNGE * dt / 1000);
  if (me.lockGo > 0) lonStep(w, me, dt, len, netPredMove);
  lonPad(me, pad);
  if (k >= 0.25 && k <= 0.72) {
    if (me.style === 'mage' || me.style === 'archer') { if (!P.shot) { P.shot = true; nfShoot(N, w, P, me); } }
    else {
      const box = meleeBox(me, (me.style === 'summoner' ? 24 : me.style === 'fist' ? 21 : 28) * (me.transcend > 0 && lsk(me, 'ascend') ? 1.35 : 1));
      for (const o of enemiesOf(w, me)) if (!P.hit.has(o.netId) && overlap(box, hurtbox(o))) { P.hit.add(o.netId); P.landed = performance.now(); nfHitFeel(N, w, me, o); }
    }
  }
  if (pad && pad.atk && k > 0.2) P.queued = true;
  // (a spell out of a combo needs a hit that landed)
  if (pad && performance.now() - (P.landed || -1e9) < 600) for (let i = 0; i < 3; i++) if (pad.spell[i]) { const sp = nfCastable(N, P, me, M, S, i); if (sp) { nfFace(me, pad); nfCast(N, w, P, me, sp, i); return; } }
  if (k < 1) return;
  const air = enemiesOf(w, me).some(o => o.state === 'air' && !o.dead && dist(o, me) < 60);
  let next = { atk1: 'atk2', atk2: 'atk3', atk3: air ? 'atk1' : null }[me.anim];
  if (me.style === 'fist') { P.chain = (P.chain || 0) + 1; next = FIST_CHAIN[P.chain] || (air ? (P.chain = 0, 'atk1') : null); }
  if (P.queued && next) { nfFace(me, pad); nfSwing(N, w, P, me, next); } else nfIdle(P, me, N);
}
// a mage's or archer's plain shot leaves at once, flies here and is felt here; the host's copy of it is not drawn (nfFresh)
function nfShoot(N, w, P, me) {
  if (me.style === 'mage' && me.anim === 'atk3' && !(typeof isEcneGun === 'function' && isEcneGun(me))) { nfSound('cast', true); return; }   // (the third bursts at the foe: the host's)
  me.hitIds.delete('shot'); nfMuteAdd(me.style === 'archer' ? 'bow' : 'cast');
  const x = me.x, n = (w.projs || []).length, L = nfLocal(N, w, () => (me.style === 'mage' ? mageShot : arrowShot)(w, me, MELEE[me.anim]));
  for (const p of w.projs.slice(n)) { p.mine = true; p.hit = new Set(); L.speeds.add(Math.round(Math.hypot(p.vx, p.vy))); }
  L.shotTill = performance.now() + 2000;
}
// this screen's own shots meeting a foe or a wall, and every foe's flash fading (netAgeVis has moved them)
function nfOwnFx(N, w, me, dt) {
  for (const a of w.actors) { if (a.flashT > 0) a.flashT -= dt; }
  if (me.trail && me.trail.length) { for (const g of me.trail) g.t += dt; me.trail = me.trail.filter(g => g.t < 160); }
  const L = N.loc && N.loc.fx.projs; if (!L || !L.length) return;
  for (const p of L) {
    if (!p.mine || p.life <= 0) continue;
    if (w.tileSolid && w.tileSolid(p.x, p.y)) { p.life = 0; continue; }
    for (const o of enemiesOf(w, me)) if (!p.hit.has(o.netId) && Math.hypot(o.x - p.x, o.y - p.y) < p.r + 6) { p.hit.add(o.netId); nfHitFeel(N, w, me, o, p.x, p.y); if (!p.pierce) p.life = 0; break; }
  }
  w.projs = w.projs.filter(p => p.life > 0);
}
// a press goes out the moment it is made, not with the next message (up to 50 ms later); so does raising or lowering the guard
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const N = game.net; if (N && !N.lost && !game.menu) { const p = readPad(SOLO); if (nfEdges(p) || !!p.block !== !!N.wasBlock) N.sendT = 0; N.wasBlock = !!p.block; }
    return base(game, dt);
  };
}

// ---- AN OPEN MENU (14): main.js calls this for a friend with any menu up. No keys are read: the menu has them
function netGuestMenuFrame(game, dt) {
  const N = game.net, w = game.world; if (!N || !w || !N.wObj) return;
  netTry('menu line', () => { if (typeof orGuestWatch === 'function') orGuestWatch(game, dt); netWsTick(game, N); });
  if (N.lost) { N.lost += dt; if (N.lost > 2500) location.href = zchHref('index.html'); return; }
  if ((N.sendT -= dt) <= 0) { N.sendT = NFEEL.menuSend; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack, prof: N.profDirty ? netMine(game) : undefined }).catch(() => {}); N.held = {}; N.wasBlock = false; N.profDirty = false; }
  if (game.menu && game.menu.type !== 'ntrade') netGuestPoll(game, dt);   // (the trade window asks for them itself)
  if (N.snap) netApply(game, w, N.snap, dt);
  const W = game.world; for (const a of W.actors) a.t = (a.t || 0) + dt;
  netTry('vis', () => netAgeVis(W, dt));
  W.floats = (W.floats || []).filter(f => (f.t += dt) < floatLife(f, 900)); for (const f of W.floats) { f.y -= dt * 0.03; f.x += (f.vx || 0) * dt / 1000; }
  netTry('own steps', () => netPredStep(game, dt));
}

// ---- THE HOST: WHAT EACH FRIEND SAW (30, 84)
{
  const base = netHostInput;
  netHostInput = (game, G, i) => {
    if (i && i.mx !== undefined) {
      const now = performance.now();
      if (i.ct != null) G.ct = [i.ct, now];
      if (i.sv) { G.sv = i.sv; G.svAt = now; const L = clamp(now - i.sv, 0, 1000); G.lag = G.lag == null ? L : G.lag * 0.85 + L * 0.15; }
      if (i.aq) G.aqIn = i.aq;
    }
    return base(game, G, i);
  };
}
const nfBack = G => (G && G.sv && netSw('lookback') && performance.now() - G.svAt < 3000 ? Math.min(NFEEL.back, G.lag || 0) : 0);
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w);
    netTry('answers', () => { if (S && S.me && !S.away) for (const G of netGuestList(game)) { const m = S.me[G.gid]; if (!m) continue; if (G.aqDone) m.aq = G.aqDone; if (G.lag != null) m.lg = Math.round(G.lag); if (G.ct) { m.ce = [G.ct[0], Math.round(G.ct[1] * 10) / 10]; } } });
    return S;
  };
}
// a shot travels as what draws it: not its damage, nor whom it has hit
{
  const base = netVisPack;
  netVisPack = (w, near) => {
    const L = w.projs; if (!L || !L.length) return base(w, near);
    w.projs = L.map(p => { const { opts, hit: h, team, boomBase, ...r } = p; return r; });
    try { return base(w, near); } finally { w.projs = L; }
  };
}
// (a frame frozen by a blow plays no presses: a friend's are kept for the next one, as the host's own are, main.js stepWorld. Before,
// they were lost. So are the ones that reach a hero still in their dash, by a message that came early)
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    const now = performance.now(), stop = w && w.hitStop > 0, was = new Map();
    for (const G of netGuestList(game)) was.set(G.gid, Object.assign({}, G.edges));
    const out = base(game, w, safe, dt);
    netTry('presses', () => {
      for (const G of netGuestList(game)) {
        const e = was.get(G.gid), o = out && out[G.gid]; if (!e) continue;
        const a = netGuestActor(w, G.gid), held = a && a.state === 'dashing' && (e.atk || e.s0 || e.s1 || e.s2 || e.layer) && now - (G.heldAt || now) < 200;
        if (!stop && !held) { G.heldAt = 0; G.aqDone = G.aqIn; continue; }
        if (held && !G.heldAt) G.heldAt = now;
        const k = Object.assign({}, e, G.edges); delete k.dash; G.edges = k;
        if (o && o !== NO_INPUT) out[G.gid] = Object.assign({}, o, { atk: false, layer: false, fsel: false, spell: [false, false, false] });
      }
    });
    return out;
  };
}
// THE LAST MOMENTS, kept each frame: each friend's hero as their keys made it, by the moment their screen showed; where the monsters were
function nfRecord(game, w) {
  const now = performance.now(); let any = false;
  for (const G of netGuestList(game)) {
    const a = netGuestActor(w, G.gid); if (!a || !G.sv) continue; any = true;
    const L = G.hist = G.hist || []; L.push({ sv: G.sv + (now - G.svAt), st: a.state, bt: a.blockT || 0, inv: a.invuln || 0, x: a.x, y: a.y, z: a.z || 0 }); if (L.length > NFEEL.hist) L.shift();
  }
  if (any) for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.dead) { const L = m._nh = m._nh || []; L.push([now, m.x, m.y]); while (L.length > 2 && now - L[1][0] > 260) L.shift(); }
}
const nfThen = (G, t) => { const L = G.hist; if (!L || !L.length) return null; for (let i = L.length - 1; i >= 0; i--) if (L[i].sv <= t) return L[i]; return L[0]; };
// the shape of a blow, so one already left on the friend's screen misses: a strike's circle or box, a shot, a monster's own swing
function nfShape(w, att, opts) {
  const s = (w.strikes || []).find(q => q.opts === opts); if (s) return s.rect ? { rect: Object.assign({}, s.rect) } : { x: s.x, y: s.y, r: s.r };
  const p = (w.projs || []).find(q => q.opts === opts); if (p) return { x: p.x, y: p.y, r: p.r, shot: true };
  if (att.kind === 'monster' && att.state === 'attack' && opts.melee) return { box: meleeBox(att, 18 + (att.h || 26) * 0.35 * att.scale) };
  return null;
}
function nfOut(F, x, y) {
  const by = 3; if (!F) return false;
  if (F.rect) return !overlap({ x: F.rect.x - by, y: F.rect.y - by, w: F.rect.w + by * 2, h: F.rect.h + by * 2 }, { x: x - 6, y: y - 20, w: 12, h: 22 });
  if (F.box) return !overlap({ x: F.box.x - by, y: F.box.y - by, w: F.box.w + by * 2, h: F.box.h + by * 2 }, { x: x - 8, y: y - 26, w: 16, h: 28 });
  return Math.hypot(x - F.x, (y - F.y) * (F.shot ? 1 : 1.3)) >= F.r + 6 + by;
}
const NFJ = { L: [], on: false };
const nfRaid = w => !!(w && w.oraid && w.oraid.ph === 'fight' && window.GAME && GAME.world === w && GAME.net && GAME.net.role === 'host');
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (!NFJ.on && def && def.netGid && att && att !== def && opts && !def.dead && def.hp > 0 && att.team !== def.team && nfRaid(world) && (!(def.invuln > 0) || def.state === 'dashing')) {
      const G = GAME.net.guests[def.netGid];
      if (G && G.sv && (G.lag || 0) > 25 && netSw('lookback')) { NFJ.L.push({ t: performance.now(), gid: def.netGid, att, opts, F: nfShape(world, att, opts), w: world }); return true; }
    }
    return dd.apply(this, arguments);
  };
}
// a blow that waited: judged once the friend's keys of that moment are here, or after NFEEL.back ms by the last ones there are
function nfJudge(game, w) {
  if (!NFJ.L.length) return; const now = performance.now(), L = NFJ.L; NFJ.L = [];
  for (const B of L) {
    const G = game.net && game.net.guests && game.net.guests[B.gid]; if (!G || B.w !== w || !nfRaid(w)) continue;
    const age = now - B.t, still = now - G.svAt;
    if (G.sv < B.t - nfEarly(G.lag || 0) && age < Math.min(NFEEL.back, (G.lag || 0) + 60)) { NFJ.L.push(B); continue; }
    // (nothing heard since the blow: the line may be gone, and a dropped hunter is not hurt: item 19)
    if (still > 350) { if (age < NFEEL.quiet) NFJ.L.push(B); continue; }
    const def = netGuestActor(w, B.gid); if (!def || def.dead || def.hp <= 0) continue;
    NFJ.on = true; try { nfLand(G, w, B, def); } catch (e) { console.warn('a blow looked back at', e); } finally { NFJ.on = false; }
  }
}
function nfLand(G, w, B, def) {
  // (a line slower than the look back: that screen's warnings ended this much sooner, nfTells)
  const R = nfThen(G, B.t - nfEarly(G.lag || 0)), was = { state: def.state, blockT: def.blockT, invuln: def.invuln }; if (!R) { dealDamage(w, B.att, def, B.opts); return; }
  const guard = R.st === 'block', dash = R.st === 'dashing' && R.inv > 0;
  if (!guard && !dash && !(def.invuln > 0) && nfOut(B.F, R.x, R.y)) return;   // (already out of it on their screen)
  if (guard) { def.state = 'block'; def.blockT = R.bt; } else if (dash) { def.state = 'dashing'; def.invuln = R.inv; }
  else if (def.state === 'block') def.blockT = 1e4;   // (raised a moment too late for a parry: it is a plain guard)
  const set = def.state, bt = def.blockT;
  dealDamage(w, B.att, def, B.opts);
  if (def.state === set) def.state = was.state;
  if (def.blockT === bt) def.blockT = was.blockT;
  if (dash) def.invuln = Math.max(was.invuln, 0);
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const G = window.GAME, on = G && G.net && G.net.role === 'host' && G.world === w; if (on) netTry('look back', () => nfJudge(G, w));
    const r = base(w, dt, inputFor);
    if (on) netTry('last moments', () => nfRecord(G, w));
    return r;
  };
}
// a friend's turn: the monsters stand where that friend saw them, for as long as their swing or spell takes aim
{
  const ua = updateActor;
  updateActor = function (world, a, dt, input) {
    const G = a.netGid && nfRaid(world) ? GAME.net.guests[a.netGid] : null, back = nfBack(G); if (back < 25) return ua.apply(this, arguments);
    const t = performance.now() - back, L = [];
    for (const m of world.actors) {
      const H = m._nh; if (!H || m.dead || m.ally || m.remove || Math.abs(m.x - a.x) > 260) continue;
      let q = H[H.length - 1]; for (let i = H.length - 1; i >= 0; i--) if (H[i][0] <= t) { q = H[i]; break; } else q = H[i];
      const dx = q[1] - m.x, dy = q[2] - m.y, d = Math.hypot(dx, dy); if (d < 1 || d > 60) continue; L.push([m, dx, dy]); m.x = q[1]; m.y = q[2];
    }
    if (!L.length) return ua.apply(this, arguments);
    try { return ua.apply(this, arguments); } finally { for (const [m, dx, dy] of L) { m.x -= dx; m.y -= dy; } }
  };
}

// ---- A DROPPED HUNTER IS SAFE (19), and for NFEEL.safe ms once back. (An invader keeps the hunt's own rules, invasion.js)
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    const out = base(game, w, safe, dt);
    netTry('dropped', () => {
      const now = performance.now();
      for (const G of netGuestList(game)) {
        const a = netGuestActor(w, G.gid); if (!a || G.inv) continue;
        const q = now - (G.lastIn || now), away = !!(G.inp && G.inp.brb), gone = away || q > (G.sv ? NFEEL.quiet : 1500);
        if (gone && !a.dead) {
          if (!G.goneAt) { G.goneAt = now; G.goneHp = a.hp; }
          if (out && out[G.gid]) out[G.gid] = NO_INPUT;
          a.invuln = Math.max(a.invuln || 0, 300); a.hp = Math.max(a.hp, Math.min(a.maxHp, G.goneHp));   // (a burn waits too)
        } else if (G.goneAt) {
          const long = now - G.goneAt > 800; G.goneAt = 0;
          if (!a.dead && nfRaid(w)) { a.invuln = Math.max(a.invuln || 0, long ? NFEEL.safe : 600); if (long) floatText(w, a.x, a.y - 46, 'BACK · SAFE 2 s', '#9fe8ff', 9); }
        }
      }
    });
    return out;
  };
}
{   // (one who was gone so long that they had to come in again)
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => { const r = base(game, gid, prof); netTry('safe landing', () => { const w = game.world, a = netGuestActor(w, gid); if (a && nfRaid(w)) a.invuln = Math.max(a.invuln || 0, NFEEL.safe); }); return r; };
}

;
// ==== js/nethand.js ====
'use strict';
// THE RAID CARRIES ON, AND EVERY REWARD COMES ONCE (2026-12-23, ONLINE_STABILITY_LIST.md items 77, 97, 102, with 11; the user: "build
// second batch").
//   THE WHOLE FIGHT (77, 11)   twice a second the host's pictures carry the fight as it stands (S.ofs): the boss's place, health,
//                    shield, scream marks and rage, its minions, every hunter's health, mana, cooldowns and debuffs, the damage board,
//                    and rewards still on their way. Whoever takes the room over goes on from exactly there.
//   HANDED OVER      a host who puts the game away in a fight hands the room on: their phone says so to the friends and to the server
//                    (raidgive), and after NHAND.give ms (a glance at a message is no hand-over) the next hunter takes it. The host
//                    comes back as a friend (onlineraid.js orTaken). LEAVE and closing the game hand it over at once, as before.
//                    In the waiting room, with no fight to save, a host who steps away is waited for as before.
//   REJOIN (97)      for NHAND.back ms after a crash the hub has a REJOIN YOUR RAID button, while that raid is still there.
//   REWARDS (102)    each has its own number (u), kept in the hero's save beside what it gave (pr.rwGot): the same one again gives
//                    nothing. The raid's own pay goes by the fight's number, and a hunter who saw the win but whose host was gone
//                    before the pay came is paid by their own game.
const NHAND = { every: 500, give: 3000, back: 180000, mark: 5000, look: 8000, keep: 120, owed: 60, late: 3000, key: 'zch_raid_live' };
ORAID.takeGive = NHAND.give;

// ---- REWARDS (102)
const nhGot = pr => (Array.isArray(pr.rwGot) ? pr.rwGot : (pr.rwGot = []));
function nhMark(pr, u) { const L = nhGot(pr); if (L.includes(u)) return false; L.push(u); if (L.length > NHAND.keep) L.splice(0, L.length - NHAND.keep); return true; }
// (the raid's own pay carries the fight's number, v.fid, and is told apart by that: orPaid below)
const nhStamp = L => { for (const e of L || []) if (!e.u && !(e.v && e.v.fid)) e.u = netRnd() + netRnd().slice(0, 2); };
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net, pr = game.profile;
    const L = (list || []).map(e => (e.n > N.ack && e.u && !nhMark(pr, e.u) ? { n: e.n, k: 'got' } : e));
    return base(game, w, L);
  };
}
{
  const base = orPaid;
  orPaid = function (game, v) { if (v && v.fid && !nhMark(game.profile, 'w' + v.fid)) return; return base.apply(this, arguments); };
}
// (a friend) the win was on this screen and no pay came with it
function nhOwnPay(game, N, now) {
  const O = N.orWin; if (!O || (!now && performance.now() - O.at < NHAND.late)) return; N.orWin = null;
  if (!nhGot(game.profile).includes('w' + O.v.fid)) { netNote('paid itself'); orPaid(game, O.v); }
}

// ---- THE WHOLE FIGHT, in the host's pictures
const nhR = v => Math.round(v * 1000) / 1000;
// (only what is plain numbers: a status may point at who left it)
function nhStatus(st) {
  const o = {}; for (const k in st || {}) { const v = st[k]; if (typeof v === 'number') { if (v > 0) o[k] = Math.round(v); } else if (v && typeof v === 'object' && v.t > 0) { const q = {}; for (const j in v) if (typeof v[j] === 'number' || typeof v[j] === 'boolean') q[j] = typeof v[j] === 'number' ? nhR(v[j]) : v[j]; o[k] = q; } }
  return o;
}
function nhFight(game, w) {
  const R = w.oraid, m = w.orBoss, N = game.net, now = performance.now(), F = { fid: R.fid, ph: R.ph, t: Math.round(R.ph === 'fight' ? now - R.t0 : R.won || 0), rage: R.rage ? 1 : 0, addT: Math.round(R.addT || 0), h: {}, ow: {} };
  if (R.ph === 'fight' && m && !m.dead) {
    const H = m.orSh; F.b = { x: Math.round(m.x), y: Math.round(m.y), d: m.dir, hp: nhR(m.hp / m.maxHp), sh: H ? [nhR((m.shield || 0) / H.max), Math.round(H.grow), H.up ? 1 : 0] : null, owe: m.orOwe || 0, scr: m.orScr || 0, wait: Math.round(m.scrWait || 0), st: nhStatus(m.status) };
    F.a = w.actors.filter(a => a.raidAdd && !a.dead && !a.remove && a.hp > 0).map(a => [Math.round(a.x), Math.round(a.y), nhR(a.hp / a.maxHp)]);
  }
  for (const h of orHeroes(game, w)) {
    const a = h.a; F.h[h.pid] = { nm: h.name, dmg: Math.round((R.dmg && R.dmg[h.pid]) || 0), hp: a.dead ? 0 : nhR(a.hp / Math.max(1, a.maxHp)), mp: nhR((a.mp || 0) / Math.max(1, a.maxMp || 1)), x: Math.round(a.x), y: Math.round(a.y), cds: (a.cds || []).map(c => Math.round(c || 0)), lc: Math.round(a.layerCd || 0), fu: a.fusionUsed ? 1 : 0, hush: Math.round(a.hushT || 0), st: nhStatus(a.status) };
  }
  // (one who is out for a moment keeps their place on the board)
  for (const pid in R.dmg || {}) if (!F.h[pid] && R.dmg[pid] > 0) F.h[pid] = { nm: (R.names || {})[pid] || '', dmg: Math.round(R.dmg[pid]) };
  for (const G of netGuestList(game)) if (G.rw.length) F.ow[G.gid] = G.rw.slice(-NHAND.owed);
  for (const gid in N.mem || {}) if (N.mem[gid].rw && N.mem[gid].rw.length) F.ow[gid] = N.mem[gid].rw.slice(-NHAND.owed);
  return F;
}
const nhGiving = game => { const N = game.net, w = game.world; return !!(N && N.role === 'host' && N.oraid && w && w.oraid && w.oraid.ph === 'fight' && Object.keys(N.guests).length); };
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const N = game.net; netTry('numbers', () => { for (const G of netGuestList(game)) nhStamp(G.rw); });
    const S = base(game, w);
    netTry('the fight', () => {
      const R = w && w.oraid; if (!S || S.away || !N.oraid || !R) return;
      if (S.or && R.fid) S.or.fid = R.fid;
      const now = performance.now(), give = !!(N.brb && nhGiving(game)); if (give) S.give = 1;
      if (R.ph === 'wait' || !Object.keys(N.guests).length || (!give && now - (R.fsAt || 0) < NHAND.every)) return;
      R.fsAt = now; S.ofs = nhFight(game, w);
    });
    return S;
  };
}
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const r = base(game, N, s); if (!r || !s) return r;
    if (s.ofs) N.ofs = s.ofs;
    if (s.give) N.giveAt = N.giveAt || performance.now(); else if (!s.away) N.giveAt = 0;
    netTry('the win', () => {
      const V = s.or; if (!V) return;
      if (V.ph === 'won' && V.fid && N.orWinFid !== V.fid && V.names && V.names[N.gid]) { N.orWinFid = V.fid; N.orWin = { at: performance.now(), v: { ms: V.won, n: Object.keys(V.names).length, dmg: Math.round((V.dmg && V.dmg[N.gid]) || 0), x: ORAID.hpX, fid: V.fid } }; }
      nhOwnPay(game, N);
    });
    return r;
  };
}

// ---- THE NEXT HUNTER goes on from it
// before this hunter's game starts again as the host: what was still on its way to them is theirs now (onlineraid.js orTake)
function nhBeforeTake(game, N, rs) {
  netTry('own rewards', () => {
    const L = N.ofs && N.ofs.ow && N.ofs.ow[N.gid]; if (L && L.length) { const ack = N.ack; netRewards(game, game.world, L); N.ack = Math.max(ack, N.ack); }
    nhOwnPay(game, N, true);
  });
  if (!N.ofs) return;
  rs.me = N.gid; rs.fs = Object.assign({}, N.ofs, { ow: Object.assign({}, N.ofs.ow) }); delete rs.fs.ow[N.gid];
  // (the clock stood still while nobody led the fight)
  if (rs.ph === 'fight' && N.ofs.ph === 'fight') { rs.t = N.or && N.or.t ? N.or.t : N.ofs.t; if (rs.frac === 1 && N.ofs.b) rs.frac = N.ofs.b.hp; }
}
{
  const base = orEnterRoom;
  orEnterRoom = function (game, rs) {
    const r = base.apply(this, arguments), R = game.world && game.world.oraid;
    if (R && rs && rs.fs) R.carry = { fs: rs.fs, me: rs.me, h: rs.ph === 'fight' ? Object.assign({}, rs.fs.h) : {}, ow: rs.fs.ow || {} };
    return r;
  };
}
// each hunter as they were: by their player number, else by name (the old host has a new number now)
function nhMine(C, pid, name) {
  const L = C.h; if (!L) return null; let k = pid === 'h' ? C.me : pid; if (!(L[k] && L[k].nm === name)) k = Object.keys(L).find(q => L[q].nm === name && (q === 'h' || !/^g/.test(pid) || !L[pid]));
  const E = k && L[k]; if (!E) return null; delete L[k]; return E;
}
function nhHero(w, h, E, up) {
  const a = h.a, R = w.oraid; if (E.dmg && R.dmg) R.dmg[h.pid] = Math.max(R.dmg[h.pid] || 0, E.dmg);
  if (E.hp == null) return;
  a.mp = Math.round(a.maxMp * (E.mp || 0)); if (Array.isArray(E.cds) && a.cds) a.cds = a.cds.map((c, i) => Math.max(c || 0, E.cds[i] || 0));
  if (E.lc) { a.layerCd = Math.max(a.layerCd || 0, E.lc); a.layerCdMax = Math.max(a.layerCdMax || 0, a.layerCd); } if (E.fu) a.fusionUsed = true;
  a.status = Object.assign(a.status || {}, JSON.parse(JSON.stringify(E.st || {}))); if (E.hush > 0) a.hushT = E.hush;
  orPlace(w, h, E.x, E.y);
  const hp = up && !(E.hp > 0) ? 0.3 : E.hp;
  if (hp > 0) { a.hp = Math.max(1, Math.round(a.maxHp * hp)); a.invuln = Math.max(a.invuln || 0, NFEEL.safe); }
  else { Object.assign(a, { hp: 0, dead: true, state: 'dead', status: {}, hushT: 0 }); setAnim(a, 'die'); }
}
{
  const base = orStartFight;
  orStartFight = function (game, w, heroes, Z) {
    const r = base.apply(this, arguments), R = w.oraid, C = R.carry, F = C && C.fs;
    R.fid = (Z && F && F.fid) || netRnd() + netRnd();
    if (!Z || !F || !F.b) { R.carry = null; return r; }
    netTry('carry on', () => {
      const m = w.orBoss, b = F.b, q = findOpen(w, b.x, b.y);
      m.x = q.x; m.y = q.y; if (b.d != null) m.dir = b.d; m.hp = Math.max(1, Math.round(m.maxHp * clamp(b.hp, 0, 1)));
      m.orOwe = b.owe; m.orScr = b.scr; m.scrWait = Math.max(3000, b.wait || 0); m.status = Object.assign(m.status || {}, b.st);
      if (b.sh) { if (m.passives) delete m.passives.barrier; const max = Math.max(1, Math.round(m.maxHp * ORSH.size)); m.orSh = { max, grow: b.sh[1], up: !!b.sh[2] }; m.shield = Math.round(max * clamp(b.sh[0], 0, 1)); }
      if (F.rage) { R.rage = true; m.atk *= 2; m.kitHaste *= 1.5; }
      R.addT = Math.max(5000, F.addT || ORAID.adds);
      for (const [x, y, hp] of F.a || []) { const n = w.actors.length; const o = ORAID.nAdds; ORAID.nAdds = 1; try { orAdds(game, w, m, 0); } finally { ORAID.nAdds = o; } const a = w.actors[n]; if (a) { const s = findOpen(w, x, y); a.x = s.x; a.y = s.y; a.hp = Math.max(1, Math.round(a.maxHp * hp)); } }
      // (with nobody left standing, as the one who was has gone: everyone gets up again)
      const L = heroes.map(h => [h, nhMine(C, h.pid, h.name)]), up = !L.some(([, E]) => !E || E.hp == null || E.hp > 0);
      for (const [h, E] of L) if (E) nhHero(w, h, E, up);
    });
    return r;
  };
}
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const r = base(game, gid, prof);
    netTry('carried', () => {
      const w = game.world, R = w && w.oraid, C = R && R.carry, G = game.net && game.net.guests[gid]; if (!C || !G) return;
      const E0 = C.fs.h && C.fs.h[gid], ow = C.ow[gid];
      if (ow && E0 && E0.nm === netName(prof)) { delete C.ow[gid]; for (const e of ow) { G.rwSeq++; G.rw.push(Object.assign({}, e, { n: G.rwSeq })); } }
      // (in late, the fight already on: the old host coming back as a friend)
      if (R.ph !== 'fight') return; const E = nhMine(C, gid, netName(prof)), a = netGuestActor(w, gid); if (E && a) nhHero(w, { pid: gid, a, G, name: netName(prof) }, E, false);
    });
    return r;
  };
}
{ const base = orBackToRoom; orBackToRoom = function (game, w) { if (w.oraid && w.oraid.carry) w.oraid.carry.h = {}; return base.apply(this, arguments); }; }

// ---- THE HOST PUTS THE GAME AWAY: the server is told too, so it lets the next hunter have the room
document.addEventListener('visibilitychange', () => {
  const game = window.GAME, N = game && game.net; if (!N || N.role !== 'host' || N.taken) return;
  netTry('hand over', () => {
    if (document.hidden) { if (nhGiving(game)) { N.gave = true; navigator.sendBeacon(srvUrl('net/' + netKeyed('raidgive?room=' + N.room + '&on=1'))); } }
    else if (N.gave) { N.gave = false; netApi('raidgive?room=' + N.room + '&on=0', {}).catch(() => {}); }
  });
});

// ---- REJOIN YOUR RAID (97)
const NHB = { at: 0, busy: false, r: null };
const nhLive = () => { try { const M = JSON.parse(localStorage.getItem(NHAND.key) || 'null'); return M && Date.now() - M.at < NHAND.back && Date.now() >= M.at - 5000 ? M : null; } catch (e) { return null; } };
const nhForget = () => { NHB.r = null; try { localStorage.removeItem(NHAND.key); } catch (e) {} };
setInterval(() => { const g = window.GAME, N = g && g.net; if (!N || N.lost || N.taken || N.orLeaving || !orIn(g) || !(orHost(g) || g.oraidGuest)) return; try { localStorage.setItem(NHAND.key, JSON.stringify({ room: N.room, at: Date.now(), seed: WORLD_SEED })); } catch (e) {} }, NHAND.mark);
// (left on purpose: no button)
{ const base = orCloseRoom; orCloseRoom = function () { nhForget(); return base.apply(this, arguments); }; }
{ const base = orLeave; orLeave = function (game) { nhForget(); if (game.net) game.net.orLeaving = true; return base.apply(this, arguments); }; }
function nhLook(game, now) {
  const M = nhLive(); if (!M) { NHB.r = null; return; }
  if (NHB.busy || now - NHB.at < NHAND.look) return; NHB.busy = true; NHB.at = now;
  // (a hero who is new on this phone, or one with raids still locked, has no raid to go back to)
  netApi(`raidfind?want=${M.room}&q=1&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => { NHB.r = r && r.back && r.room === M.room ? r : null; }, () => { NHB.r = null; }).finally(() => { NHB.busy = false; });
}
function nhBox() {
  const M = nhLive(); if (!M || !NHB.r) return null; const s = Math.max(0, Math.ceil((NHAND.back - (Date.now() - M.at)) / 1000));
  const label = `REJOIN YOUR RAID${typeof TOUCH !== 'undefined' && TOUCH.on ? '' : ' (R)'} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, w = Math.ceil(textW(label, 8)) + 22;
  return { x: 18, y: 14, w, h: 20, label };   // (over the hero card, left of the title: the seals have the right side)
}
function nhRejoin(game) {
  const r = NHB.r; if (!r || NHB.going) return; NHB.going = true; const S = orState(game.profile);
  S.last = { room: r.room, at: Date.now() }; S.own = orOwnList(S).filter(o => o.room !== r.room); game.save(); game.toast('Back to your raid…', OR_BOSS.col);
  setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 300);
}
{
  const base = updateHub;
  updateHub = (game, m, dt) => {
    netTry('rejoin', () => { if (game.profile && !hubLocked(game.profile, 'online')) nhLook(game, performance.now()); else NHB.r = null; });
    const B = nhBox(); if (B && (hit('KeyR') || clicked(B.x - 2, B.y - 4, B.w + 4, B.h + 8))) { consume('KeyR'); mouse.click = false; nhRejoin(game); return; }
    return base(game, m, dt);
  };
  const dh = drawHub;
  drawHub = (game, m, now) => { dh(game, m, now); const B = nhBox(); if (B) { popupButton(B, now); ctx.strokeStyle = hexA(OR_BOSS.col, 0.55 + 0.35 * Math.sin(now / 600)); ctx.lineWidth = 1; rrect(ctx, B.x - 1.5, B.y - 1.5, B.w + 3, B.h + 3, 6); ctx.stroke(); } };
}

;
// ==== js/netpack.js ====
'use strict';
// SMALL PICTURES (2026-12-23, ONLINE_STABILITY_LIST.md, the user: "build 3rd batch"). Items 35, 85, 36, 37, 86 and 87. The host's game
// sends friends a picture of the fight about 15 times a second. Each one used to carry everything again, 8.3 KB (2.3 KB squeezed) in a
// raid of three, most of it the same sparks as the picture before.
//   ONLY WHAT CHANGED (35, 85)   a picture is told as the difference from one that every friend has confirmed (their messages say which
//                       they have: sk). A lost picture breaks nothing: the next one doesn't build on it. A friend who has none of the
//                       last ones (just in, or back after a drop) gets one whole picture.
//   CLOCKS RUN ON       what only counts up or down (a swing's time, cooldowns, the raid's clock) is told when it does something else.
//   ONCE EACH (36)      effects, words, sounds, the things on the ground and profiles are numbered events, sent once. A friend who
//                       misses some says so (eg) and they are sent again, in order. Shots and sparks live on by themselves there.
//   PROFILES (37)       only the parts of a hero's save that changed, both ways.
//   NEAR FIRST (86)     monsters and townsfolk far from every friend are told every third picture.
//   Whole pixels and short codes (87).
// It is used when every friend in the room is on the open line and speaks it; else the pictures go whole, as before.
// keep: pictures remembered on both sides; full: the shortest time between two whole pictures for one friend; quiet: a friend silent
// this long is not waited for; far / farEvery: item 86; log: how long an event can still be sent again
const NPACK = { keep: 64, full: 700, quiet: 1200, far: { x: 300, y: 210 }, farEvery: 3, log: 4000, again: 250 };
const npOff = () => typeof netSw === 'function' && !netSw('small');
NET_PROTO.v = 5;

// ---- ONE ENTRY AND ITS CLOCKS. An entry is {v: fields, m: which clocks run (1 up, -1 down)}
// (how far a running clock may be off before it is told again, in ms, and which way it usually goes)
const NP_CLOCK = { t: [30, 1], 'wu.0': [10, -1], cw: [10, -1], ct: [60, -1], ru: [60, -1], tc: [60, -1], 'fa.0': [30, -1],
  comboT: [80, -1], tallyT: [80, -1], dashCd: [40, -1], layerCd: [60, -1], hushT: [60, -1], chainLeft: [60, -1], blockT: [25, 1], 'cds.0': [40, -1], 'cds.1': [40, -1], 'cds.2': [40, -1],
  wait: [60, -1], resume: [60, -1], clock: [60, 1] };
const npClock = k => NP_CLOCK[k] || (k.startsWith('ss.') ? NP_SS : null), NP_SS = [100, -1];
const npRun = (v, m, el) => (m > 0 ? v + el : m < 0 ? (v >= 0 ? Math.max(0, v - el) : v - el) : v);
const npSame = (a, b) => a === b || (a && b && typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));
const NP_NONE = { v: {}, m: {} };
// (host) cur told from base (el ms older); prev: the picture before this one (el1 ms older), to see which way a clock goes.
// Returns [the entry as the friends will have it, what to send or null]
function npDiff(base, cur, prev, el, el1) {
  const B = base.v, V = {}, M = Object.assign({}, base.m), out = {}, del = []; let any = false;
  for (const k in cur) {
    let v = cur[k]; if (v === undefined) continue; const b = B[k], C = npClock(k);
    if (C && typeof v === 'number') {
      v = Math.round(v); const mode = M[k] || 0;
      if (typeof b === 'number') { const p = npRun(b, mode, el); if (Math.abs(p - v) <= C[0]) { V[k] = p; continue; } }
      const q = prev && prev.v[k]; let now = typeof b === 'number' ? mode : C[1];
      if (typeof q === 'number') { const d = v - q, by = Math.max(8, el1 * 0.25); if (Math.abs(d) <= Math.min(by, el1 * 0.2)) now = 0; else if (Math.abs(d - el1) <= by) now = 1; else if (Math.abs(d + el1) <= by) now = -1; }
      V[k] = v; out[k] = now === mode ? v : [v, now]; if (now) M[k] = now; else delete M[k]; any = true; continue;
    }
    if (npSame(b, v)) { V[k] = b; continue; }
    // (kept as a copy: the game goes on changing its own lists, and one compared with itself never looks changed)
    V[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; out[k] = V[k]; delete M[k]; any = true;
  }
  for (const k in B) if (!(k in V)) { del.push(k); delete M[k]; any = true; }
  return [{ v: V, m: M }, any ? (del.length ? [out, del] : [out]) : null];
}
// (friend) the same, the other way
function npUndiff(base, d, el) {
  const B = base.v, V = {}, M = Object.assign({}, base.m), out = d && d[0] || {};
  for (const k in B) V[k] = M[k] && typeof B[k] === 'number' ? npRun(B[k], M[k], el) : B[k];
  for (const k in out) { let v = out[k]; if (Array.isArray(v) && npClock(k)) { if (v[1]) M[k] = v[1]; else delete M[k]; v = v[0]; } else if (typeof v !== 'number') delete M[k]; V[k] = v; }
  for (const k of d && d[1] || []) { delete V[k]; delete M[k]; }
  return { v: V, m: M };
}
// lists and tables inside an entry laid flat (cds.0, hp.g1), so one number in them is one number sent
const NP_FLAT = { cds: 'a', wu: 'a', fa: 'a', ss: 's', hp: 'o', pg: 'o', dmg: 'o' };
const NP_AN = ['idle', 'walk', 'atk1', 'atk2', 'atk3', 'skill', 'cast', 'hurt', 'knock', 'down', 'die', 'free', 'attack', 'block', 'air', 'dashing', 'dead', 'player', 'monster', 'npc'];
function npFlat(e) {
  const o = {};
  for (const k in e) {
    const v = e[k], f = NP_FLAT[k]; if (v === undefined) continue;
    if (k === 'an' || k === 'st' || k === 'k') { const i = NP_AN.indexOf(v); o[k] = i < 0 ? v : i; }
    else if (f === 'a' && Array.isArray(v)) v.forEach((q, i) => { o[k + '.' + i] = q; });
    else if (f === 's' && typeof v === 'string') for (const s of v.split(',')) { const [n, ms] = s.split(':'); o['ss.' + n] = ms === undefined ? '' : +ms; }
    else if (f === 'o' && v && typeof v === 'object' && !Array.isArray(v)) for (const n in v) o[k + '.' + n] = v[n];
    else o[k] = v;
  }
  return o;
}
function npUnflat(V, tables) {
  const o = {};
  for (const k in V) {
    const v = V[k], i = k.indexOf('.');
    if (k === 'an' || k === 'st' || k === 'k') { o[k] = typeof v === 'number' ? NP_AN[v] : v; continue; }
    if (i < 0) { o[k] = v; continue; }
    const a = k.slice(0, i), b = k.slice(i + 1), f = NP_FLAT[a];
    if (f === 'a') (o[a] = o[a] || [])[+b] = v; else if (f === 's') o[a] = (o[a] ? o[a] + ',' : '') + (v === '' ? b : b + ':' + v); else (o[a] = o[a] || {})[b] = v;
  }
  for (const t of tables || []) if (!o[t]) o[t] = {};
  return o;
}

// ---- PROFILES (37): the parts that changed since last time. last: {part: its text}
const NP_PSKIP = new Set([...NETWS.profSkip, 'mail', 'glog']);
NETWS.profSkip.add('mail'); NETWS.profSkip.add('glog');
function npPatch(last, pr) {
  const s = {}, d = []; let any = false;
  for (const k in pr) { if (NP_PSKIP.has(k)) continue; const t = JSON.stringify(pr[k]); if (t === undefined || last[k] === t) continue; last[k] = t; s[k] = JSON.parse(t); any = true; }
  for (const k in last) if (pr[k] === undefined) { delete last[k]; d.push(k); any = true; }
  return any ? (d.length ? [s, d] : [s]) : null;
}
const npTexts = pr => { const L = {}; for (const k in pr) if (!NP_PSKIP.has(k)) { const t = JSON.stringify(pr[k]); if (t !== undefined) L[k] = t; } return L; };
function npPatched(pr, p) { const o = Object.assign({}, pr, p[0]); for (const k of p[1] || []) delete o[k]; return o; }

// ================================================================ THE HOST
const npState = N => N.pk || (N.pk = { q: 0, st: new Map(), e: 0, from: 1, log: [], id: 0, fx: new WeakMap(), live: new Map(), profs: {}, ob: '', obAt: 0 });
// (every friend on the line, and each has said which picture they have)
function npOn(N) {
  if (npOff() || !N.wsUp) return false; const gs = Object.values(N.guests || {});
  return gs.length > 0 && gs.every(G => G.ws && G.sk !== undefined);
}
const npEv = (P, at, d) => { P.log.push({ n: ++P.e, at, d }); };
{
  const base = netHostInput;
  netHostInput = (game, G, i) => {
    if (i && i.sk !== undefined) {
      const mine = i.sh === NET_EP, P = game.net && game.net.pk;
      G.sk = mine && P && i.sk <= P.q ? i.sk : 0; G.skAt = performance.now();
      if (mine && P) { G.en = i.en || 0; if (i.eg) G.eg = 1; }
      if (!mine) G.en = 0;
    }
    return base(game, G, i);
  };
}
// the picture's effects: new ones, ones that changed their course, ones that ended early
const NP_STILL = { particles: 1, sparks: 1, rings: 1, slashes: 1 };
const NP_PKEYS = ['x', 'y', 'vx', 'vy', 't', 'life', 'col', 'size', 'streak', 'drag'], NP_PSET = new Set(NP_PKEYS);
function npFx(o, k, w) {
  let r = o; if (k === 'projs') { const { opts, hit: h, team, boomBase, ...q } = o; r = q; }
  const p = JSON.parse(netPackJSON(r, w)); for (const n of ['x', 'y', 'vx', 'vy', 't', 'life', 'z']) if (typeof p[n] === 'number') p[n] = Math.round(p[n]);
  return p;
}
const npNew = (id, k, p) => {
  if (k === 'particles' && Object.keys(p).every(n => NP_PSET.has(n))) { const L = NP_PKEYS.map(n => (p[n] === undefined ? 0 : p[n] === true ? 1 : p[n])); while (L.length && !L[L.length - 1]) L.pop(); return ['P', id, L]; }
  return ['v', id, k, p];
};
function npFxChange(r, p, at) {
  const el = at - r.at, o = {}; let any = false;
  if (r.k === 'projs') {
    const x = r.p.x + (r.p.vx || 0) * el / 1000, y = r.p.y + (r.p.vy || 0) * el / 1000;
    if (Math.hypot(p.x - x, p.y - y) > 5 || Math.abs((p.vx || 0) - (r.p.vx || 0)) > 6 || Math.abs((p.vy || 0) - (r.p.vy || 0)) > 6) { for (const n of ['x', 'y', 'vx', 'vy', 'life', 't']) o[n] = p[n]; any = true; }
  }
  for (const n in p) {
    if (n === 'life' || (r.k === 'projs' && (n === 'x' || n === 'y' || n === 'vx' || n === 'vy' || n === 't'))) continue;
    const a = r.p[n], b = p[n];
    if (n === 't') { if (Math.abs((a || 0) + el - b) > 150) { o.t = b; any = true; } continue; }
    if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(a - b) > (n === 'x' || n === 'y' || n === 'z' ? 1 : Math.max(0.02, Math.abs(a) * 0.03))) { o[n] = b; any = true; } } else if (!npSame(a, b)) { o[n] = b; any = true; }
  }
  for (const n in r.p) if (n !== 'life' && p[n] === undefined) { o[n] = null; any = true; }
  if (!any) return null; if (o.t === undefined) o.t = p.t; if (o.t === undefined) delete o.t;
  r.p = Object.assign({}, r.p, p); r.at = at; return o;
}
const npEnds = (r, at) => { const el = at - r.at + 90, p = r.p, life = NET_VIS[r.k]; return r.k === 'projs' ? p.life - el <= 0 : !!life && (p.t || 0) + el >= (life === 'dur' ? p.dur : life === 'life' ? p.life : life === 'impact' ? IMPACT_MS : life); };
function npVis(N, w, near, at) {
  const P = npState(N), seen = new Set(), cap = (typeof NLT !== 'undefined' && NLT.caps()) || null;
  for (const k in NET_VIS) {
    let L = (w[k] || []).filter(o => o && (o.x == null || near(o))); const max = NET_VIS_MAX[k] || NET_VIS_MAX.other; if (L.length > max) L = L.slice(-max);
    let fresh = 0;
    for (const o of L) {
      const r = P.fx.get(o);
      if (r === 0) continue;
      if (!r) {
        if (cap && cap[k] !== undefined && ++fresh > cap[k]) { P.fx.set(o, 0); continue; }
        const q = { id: ++P.id, k, p: npFx(o, k, w), at }; P.fx.set(o, q); P.live.set(q.id, [q, o]); npEv(P, at, npNew(q.id, k, q.p)); seen.add(q.id); continue;
      }
      seen.add(r.id); if (NP_STILL[k]) continue;
      const u = npFxChange(r, npFx(o, k, w), at); if (u) npEv(P, at, ['u', r.id, u]);
    }
  }
  for (const [id, [r, o]] of P.live) if (!seen.has(id)) { P.live.delete(id); P.fx.delete(o); if (!NP_STILL[r.k] && !npEnds(r, at)) npEv(P, at, ['g', id]); }
}
// (net.js netSnapshot asks for the effects here: while small pictures go they are taken as events)
const NPV = { on: false };
{
  const base = netVisPack;
  netVisPack = (w, near) => { if (!NPV.on) return base(w, near); NPV.near = near; return undefined; };
}
const NP_ONCE = new Set(['at', 'acts', 'me', 'or', 'fl', 'sx', 'vis', 'ob', 'host', 'gp', 'ofs']);
// what goes out this time, as text (net.js netHostTick)
function npSend(game, N, w) {
  // (whole ones for now: somebody new, or on the requests. The numbering goes on, and the first small one after it stands on its own)
  if (!npOn(N)) { if (N.pk) N.pk.st.clear(); return JSON.stringify(netSnapshot(game, w)); }
  NPV.on = true; NPV.near = null; let S; try { S = netSnapshot(game, w); } finally { NPV.on = false; }
  try { return JSON.stringify(npPack(game, N, w, S)); }
  catch (e) { console.warn('small picture', e); if (N.pk) N.pk.st.clear(); for (const G of Object.values(N.guests)) G.sk = undefined; return JSON.stringify(netSnapshot(game, w)); }
}
function npPack(game, N, w, S) {
  const P = npState(N), now = performance.now(), at = Math.round(S.at), q = ++P.q, gs = Object.values(N.guests), last = P.st.get(q - 1);
  // which picture everyone has. A friend with none that is still remembered gets a whole one, and is taken to have it from then on
  let need = false, b = 0; const has = [];
  for (const G of gs) {
    if (now - (G.skAt || 0) > NPACK.quiet) { G.fullQ = 0; continue; }
    let h = P.st.has(G.sk) ? G.sk : 0; if (G.fullQ > h && P.st.has(G.fullQ) && now - G.fullAt < NPACK.full) h = G.fullQ;
    const lost = G.eg && P.log.length && (G.en || 0) + 1 < P.log[0].n;
    if (!h || lost) need = true; else has.push(h);
  }
  if (has.length) b = Math.min(...has); else if (!need) b = P.st.has(q - 1) ? q - 1 : 0;
  const full = need || !b; if (full) { b = 0; for (const G of gs) { G.fullQ = q; G.fullAt = now; G.eg = 0; } }
  const base = full ? { at, A: new Map(), M: {}, O: null, R: NP_NONE } : P.st.get(b), el = at - base.at, el1 = last ? at - last.at : 60;
  const C = { at, A: new Map(), M: {}, O: null, R: null }, m = { f: 5, h: NET_EP, q, at }; if (!full) m.b = b;
  // everyone in the fight; far ones stay as last told, two pictures in three (86)
  const near = gs.map(G => netGuestActor(w, G.gid)).filter(Boolean), A = [];
  for (const e of S.acts || []) {
    const pv = last && last.A.get(e.i), far = near.length > 0 && e.k !== 'player' && !e.b && !e.wu && !near.some(h => Math.abs(h.x - e.x) < NPACK.far.x && Math.abs(h.y - e.y) < NPACK.far.y);
    let cur = npFlat(e); if (far) cur.fw = 1;
    if (far && pv && pv.v.fw && (q + e.i) % NPACK.farEvery) { cur = {}; for (const k in pv.v) cur[k] = pv.m[k] && typeof pv.v[k] === 'number' ? npRun(pv.v[k], pv.m[k], el1) : pv.v[k]; }
    const [E, d] = npDiff(base.A.get(e.i) || NP_NONE, cur, pv, el, el1); C.A.set(e.i, E); if (d || !base.A.has(e.i)) A.push([e.i].concat(d || [{}]));
  }
  if (A.length) m.A = A;
  const gone = []; for (const i of base.A.keys()) if (!C.A.has(i)) gone.push(i); if (gone.length) m.G = gone;
  const Me = {}; let anyMe = false;
  for (const g in S.me || {}) { const [E, d] = npDiff(base.M[g] || NP_NONE, npFlat(S.me[g]), last && last.M[g], el, el1); C.M[g] = E; if (d || !base.M[g]) { Me[g] = d || [{}]; anyMe = true; } }
  for (const g in base.M) if (!C.M[g]) { Me[g] = 0; anyMe = true; }
  if (anyMe) m.M = Me;
  if (S.or) {
    const V = Object.assign({}, S.or, { t: Math.round(S.or.t || 0), pg: Object.fromEntries(Object.entries(S.or.pg || {}).map(([k, v]) => [k, v > 4 ? Math.round(v / 10) * 10 : v])) });
    const [E, d] = npDiff(base.O || NP_NONE, npFlat(V), last && last.O, el, el1); C.O = E; if (d || !base.O) m.O = d || [{}];
  } else if (base.O) m.O = 0;
  const rest = {}; for (const k in S) if (!NP_ONCE.has(k) && S[k] !== undefined) rest[k] = S[k];
  { const [E, d] = npDiff(base.R, rest, last && last.R, el, el1); C.R = E; if (d) m.R = d; }
  P.st.set(q, C); for (const k of P.st.keys()) { if (k > q - NPACK.keep) break; P.st.delete(k); }
  // what happens once
  for (const f of S.fl || []) npEv(P, at, ['f', f.x, f.y, f.s, f.c, f.z]);
  for (const s of S.sx || []) npEv(P, at, ['s'].concat(s));
  if (NPV.near) npVis(N, w, NPV.near, at);
  if (S.ob && !full) { const t = JSON.stringify(S.ob.base) + S.ob.dyn; if (t !== P.ob || now - P.obAt > 5000) { P.ob = t; P.obAt = now; npEv(P, at, ['o', S.ob]); } }
  if (S.ofs) npEv(P, at, ['q', S.ofs]);
  if (full) npWhole(game, N, w, P, m, at, S);
  else if (S.host || S.gp) {
    const pp = {}, h = S.host && npPatch(P.profs.h = P.profs.h || {}, S.host); if (h) pp.h = h;
    for (const g in S.gp || {}) { const x = npPatch(P.profs[g] = P.profs[g] || {}, S.gp[g]); if (x) (pp.g = pp.g || {})[g] = x; }
    if (pp.h || pp.g) npEv(P, at, ['p', pp]);
  }
  // (a friend missed some: from there again. Everyone else leaves out what they have)
  for (const G of gs) if (G.eg && now - (G.egAt || 0) > NPACK.again) { G.egAt = now; G.eg = 0; P.from = Math.min(P.from, (G.en || 0) + 1); }
  while (P.log.length && (at - P.log[0].at > NPACK.log || P.log.length > 900)) P.log.shift();
  const L = P.log.filter(e => e.n >= P.from); m.n = L.length ? L[0].n : P.e + 1;
  if (L.length) { m.e = L.map(e => e.d); if (L[0].at !== at) m.ea = L.map(e => at - e.at); }
  P.from = P.e + 1;
  return m;
}
// a whole picture stands on its own: every effect alive, the things on the ground, everyone's profile
function npWhole(game, N, w, P, m, at, S) {
  m.F = P.e; m.V = []; for (const [id, [r, o]] of P.live) m.V.push(npNew(id, r.k, npFx(o, r.k, w)));
  const p = w.player, hs = [p, ...w.actors.filter(a => a.netGid && !a.remove)].filter(Boolean);
  if (!S.away && typeof netObjPack === 'function') { m.ob = netObjPack(w, hs); P.ob = JSON.stringify(m.ob.base) + m.ob.dyn; P.obAt = performance.now(); }
  // (named so the server never leaves this picture out: tools/serve.py keep)
  m.host = game.profile; m.gp = Object.fromEntries(netGuestList(game).map(G => [G.gid, G.prof]));
  P.profs = { h: npTexts(game.profile) }; for (const g in m.gp) P.profs[g] = npTexts(m.gp[g]);
}

// ================================================================ THE FRIEND
const npMine = N => N.dk || (N.dk = { h: '', st: new Map(), q: 0, E: 0, gap: 0 });
// a small picture made whole again (null: it builds on one this game doesn't have)
function npUnpack(N, m) {
  let D = npMine(N); if (D.h !== m.h) { N.dk = null; D = npMine(N); D.h = m.h; }
  if (m.q <= D.q) return null;
  const base = m.b ? D.st.get(m.b) : { at: m.at, A: new Map(), M: {}, O: null, R: NP_NONE }; if (!base) return null;
  const el = m.at - base.at, C = { at: m.at, A: new Map(), M: {}, O: null, R: null }, gone = new Set(m.G || []), ch = new Map((m.A || []).map(e => [e[0], e.slice(1)]));
  for (const [i, E] of base.A) if (!gone.has(i) && !ch.has(i)) C.A.set(i, npUndiff(E, null, el));
  for (const [i, d] of ch) C.A.set(i, npUndiff(base.A.get(i) || NP_NONE, d, el));
  const Me = m.M || {}; for (const g in base.M) if (!(g in Me)) C.M[g] = npUndiff(base.M[g], null, el); for (const g in Me) if (Me[g]) C.M[g] = npUndiff(base.M[g] || NP_NONE, Me[g], el);
  C.O = m.O === 0 ? null : m.O ? npUndiff(base.O || NP_NONE, m.O, el) : base.O ? npUndiff(base.O, null, el) : null;
  C.R = npUndiff(base.R, m.R, el);
  D.q = m.q; D.st.set(m.q, C); for (const k of D.st.keys()) { if (k > m.q - NPACK.keep) break; D.st.delete(k); }
  const S = Object.assign({}, C.R.v, { at: m.at, pk: 1, acts: [], me: {}, fl: [], sx: [], vx: [] });
  for (const E of C.A.values()) S.acts.push(npUnflat(E.v)); for (const g in C.M) S.me[g] = npUnflat(C.M[g].v); if (C.O) S.or = npUnflat(C.O.v, ['hp', 'pg', 'dmg']);
  // what happens once, in order: only what follows the last one this game has
  if (m.F !== undefined && m.n > D.E + 1) { D.E = m.F; S.whole = 1; }
  if (m.F !== undefined) { S.vx.push(...m.V.map(d => [d, m.at])); S.host = m.host; S.gp = m.gp; if (m.ob) S.ob = m.ob; D.host = m.host; D.gp = Object.assign({}, m.gp); }
  const L = m.e || [];
  if (m.n > D.E + 1) D.gap = 1;
  else L.forEach((d, i) => { const n = m.n + i; if (n <= D.E) return; D.E = n; D.gap = 0; npEvent(D, S, d, m.at - (m.ea ? m.ea[i] : 0), m.at); });
  return S;
}
function npEvent(D, S, d, at, now) {
  const age = now - at, k = d[0];
  if (k === 'f') { if (age < 700) S.fl.push({ x: d[1], y: d[2], s: d[3], c: d[4], z: d[5] }); }
  else if (k === 's') { if (age < 400) S.sx.push(d.slice(1)); }
  else if (k === 'o') S.ob = d[1];
  else if (k === 'q') S.ofs = d[1];
  else if (k === 'p') { const p = d[1]; if (p.h && D.host) S.host = D.host = npPatched(D.host, p.h); if (p.g) { D.gp = Object.assign({}, D.gp); for (const g in p.g) D.gp[g] = npPatched(D.gp[g] || {}, p.g[g]); S.gp = D.gp; } }
  else S.vx.push([d, at]);
}
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    if (!s || s.f !== 5) { if (s && !s.away && s.acts) N.plainAt = performance.now(); return base(game, N, s); }
    const S = npUnpack(N, s); if (!S) { N.heard = performance.now(); return false; }
    return base(game, N, S);
  };
}
// each message to the host: which picture this game has, and up to which event (netlink.js netWsIn, after its own words)
{
  const base = netPredStamp;
  netPredStamp = (N, body) => {
    base(N, body);
    { const D = npMine(N); body.sk = D.q; if (D.h) body.sh = D.h; body.en = D.E; if (D.gap) body.eg = 1; }
    // (87: what is not pressed is not said)
    for (const k of ['block', 'lh', 'atk', 'dash', 'layer', 'fsel', 'veh', 'rv']) if (body[k] === false) delete body[k];
    if (body.spell && !body.spell.some(Boolean)) delete body.spell; if (body.prof === undefined) delete body.prof;
  };
}
// the effects of the pictures played since the last frame, into this screen's own (net.js netApply). rt: the moment shown
function npEffects(N, w, S) {
  const X = N.vx = N.vx && N.vxW === N.wid ? N.vx : new Map(), rt = N.rt || S.at, dp = netDataPaths().byPath; N.vxW = N.wid;
  const back = v => (!v || typeof v !== 'object' ? v : v.$a !== undefined ? N.acts[v.$a] || null : v.$d !== undefined ? dp[v.$d] || null : (Array.isArray(v) ? v.forEach((q, i) => { v[i] = back(q); }) : Object.keys(v).forEach(k => { v[k] = back(v[k]); }), v));
  for (const [d, at] of S.vx || []) {
    const id = d[1], age = clamp(rt - at, 0, 5000);
    if (d[0] === 'g') { X.delete(id); continue; }
    if (d[0] === 'u') { const r = X.get(id); if (!r) continue; const u = back(d[2]); for (const k in u) if (u[k] === null) delete r.o[k]; else r.o[k] = u[k]; if (u.t !== undefined || u.x !== undefined) npAge(r.k, r.o, age, u); continue; }
    if (X.has(id)) continue;
    let k = d[2], o = d[3]; if (d[0] === 'P') { k = 'particles'; o = {}; d[2].forEach((v, i) => { if (v || i < 6) o[NP_PKEYS[i]] = NP_PKEYS[i] === 'streak' ? !!v : v; }); } else o = back(o);
    npAge(k, o, age); X.set(id, { k, o });
  }
  S.vx = null;
  for (const k in NET_VIS) w[k] = [];
  for (const [id, r] of X) { if (r.k !== 'drops' && !nfAlive(r.k, r.o)) { X.delete(id); continue; } w[r.k].push(r.o); }
}
function npAge(k, o, ms, u) {
  if (k === 'projs') { if (u && u.x === undefined) return; nfFly(o, ms); return; }
  if (!u || u.t !== undefined) o.t = (o.t || 0) + ms;
  if (k === 'particles') { o.x += (o.vx || 0) * ms / 1000; o.y += (o.vy || 0) * ms / 1000; }
}
{   // (what lies on the ground bobs by its own time here, as the host tells it once)
  const base = netAgeVis;
  netAgeVis = (w, dt) => { const N = window.GAME && GAME.net; if (N && N.vx && w.drops) for (const o of w.drops) if (typeof o.t === 'number') o.t += dt; return base(w, dt); };
}

// ---- A FRIEND'S OWN PROFILE (37), told to the host in parts too, through SURE DELIVERY (netlink.js), so every part arrives, in order
{
  const base = netOutbox;
  netOutbox = (N, body) => {
    const v = N.hostP || (NETR.hp && NETR.hp[0]) || 1;
    if (body.prof && v >= 5 && !npOff()) { if (N.pfSaid) { const p = npPatch(N.pfSaid, body.prof); delete body.prof; if (p) body.pf = p; } else N.pfSaid = npTexts(body.prof); }
    else if (body.prof) N.pfSaid = null;
    return base(N, body);
  };
  NET_SURE.push('pf');
}
{
  const base = netHostOutbox;
  netHostOutbox = (game, G, sq) => {
    // (parts become the whole profile here, in the order they come: base takes each message once)
    if (Array.isArray(sq)) { let pr = G.prof, low = G.qLow == null ? -1 : G.qLow; for (const e of sq.filter(x => x && x.q > low).sort((a, b) => a.q - b.q)) if (e.m) { if (e.m.prof) pr = e.m.prof; if (e.m.pf) { pr = e.m.prof = npPatched(pr, e.m.pf); delete e.m.pf; } } }
    return base(game, G, sq);
  };
}

;
//# sourceMappingURL=zch_45.js.map
