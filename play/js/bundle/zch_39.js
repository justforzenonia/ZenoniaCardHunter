'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_39.js'] = 1;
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
// quiet: a friend silent this long is safe, safe: and stays so this long after coming back; grace: how much longer than the line's own
// delay the host may still be busy with a move this screen has finished (move: counted from when it began it, too)
const NFEEL = { slide: 100, back: 200, min: 55, max: 250, jump: 160, ahead: 100, quiet: 700, safe: 2000, grace: 150, move: 300, wait: 800, menuSend: 120, keepQ: 60, hist: 80 };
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
  const D = N.delay = clamp(O.gap + late + 8, NFEEL.min, NFEEL.max), want = now - O.off - D, el = Math.min(500, now - (N.rtAt || now));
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
  for (const p of w.projs || []) nfFly(p, lag);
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
  o.flashT = 90; o.vibUntil = now + 96;
  const L = heroLayer(me), dx = o.x - me.x || 1, dy = o.y - me.y;
  nfLocal(N, w, () => impactBurst(w, x == null ? o.x - clamp(dx * 0.15, -6, 6) : x, (y == null ? o.y : y) - 14 - (o.z || 0), L ? L.bloom : '#ffd27a', 5, dx, dy));
  nfSound('hit', { big: false, crit: false, magic: false, hurtPlayer: false });
}
function nfFace(me, pad) { if (pad && (pad.mx || pad.my)) me.dir = pad.mx ? (pad.mx > 0 ? 1 : 3) : (pad.my > 0 ? 2 : 0); }
function nfIdle(P, me, N) { P.st = 'free'; P.endRt = nfShown(N); me.state = 'free'; setAnim(me, 'idle', true); }
function nfSwing(N, w, P, me, name) {   // (combat.js startSwing: turn to a foe close by)
  let best = null, bd = AIM_RANGE;
  for (const o of enemiesOf(w, me)) { if (o.state === 'down') continue; const d = Math.hypot(o.x - me.x, (o.y - me.y) * 1.4); if (d < bd) { bd = d; best = o; } }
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
  setAnim(me, 'cast'); me.castLen = Math.min(CAST_FIT.max, Math.max(CAST_FIT.min, animLen(me, 'cast'))); fitAnim(me, 'cast', me.castLen);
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
  me.state = 'free';
  if (pad && pad.layer && !(me.transcend > 0) && !((M.layerCd || 0) > 0) && !(me.hushT > 0)) { nfCast(N, w, P, me); return; }
  if (pad && pad.block && !me.gBroken) { P.st = 'block'; me.state = 'block'; me.blockT = 0; me.running = false; setAnim(me, 'idle', true); return; }
  if (pad) for (let i = 0; i < 3; i++) if (pad.spell[i]) { const sp = nfCastable(N, P, me, M, S, i); if (sp) { nfFace(me, pad); nfCast(N, w, P, me, sp, i); return; } }
  if (pad && pad.atk && !(me.counterT > 0) && !me.driving) { nfSwing(N, w, P, me, 'atk1'); P.chain = 0; nfWait(P, N); return; }
  if (pad && (pad.mx || pad.my)) {
    nfFace(me, pad); P.moveT += dt; me.running = P.moveT > RUN.after;
    const n = Math.hypot(pad.mx, pad.my), sp = (me.pspd || speedOf(me)) * (me.running ? RUN.mul : 1) * dt / 1000;
    netPredMove(w, me, pad.mx / n * sp, pad.my / n * sp); setAnim(me, 'walk', true);
  } else { P.moveT = 0; me.running = false; setAnim(me, 'idle', true); }
}
function nfSwinging(N, w, P, me, pad, dt, M, S) {   // (combat.js 'attack' and meleeHits)
  const len = animLen(me), k = me.t / Math.max(1, len);
  if (k < 0.6) netPredMove(w, me, DV[me.dir][0] * LUNGE * dt / 1000, DV[me.dir][1] * LUNGE * dt / 1000);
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
  W.floats = (W.floats || []).filter(f => (f.t += dt) < 900); for (const f of W.floats) { f.y -= dt * 0.03; f.x += (f.vx || 0) * dt / 1000; }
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
const nfBack = G => (G && G.sv && performance.now() - G.svAt < 3000 ? Math.min(NFEEL.back, G.lag || 0) : 0);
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
      if (G && G.sv && (G.lag || 0) > 25) { NFJ.L.push({ t: performance.now(), gid: def.netGid, att, opts, F: nfShape(world, att, opts), w: world }); return true; }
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
      if (F.rage) { R.rage = true; m.atk *= 2; m.kitHaste = RAID.haste * 1.5; }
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
//# sourceMappingURL=zch_39.js.map
