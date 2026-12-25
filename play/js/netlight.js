'use strict';
// LIGHTER HOSTING (2026-12-23, ONLINE_STABILITY_LIST.md, the user: "build 3rd batch"). Items 40, 95, 41, 42, 100, 108 and 109.
//   FULL SPEED (41)     a frame never counted for more than 50 ms, so a phone at under 20 frames a second ran the fight in slow motion for
//                       everybody. While online the time left over is played too, in steps of its own that aren't drawn.
//   LIGHTER (42, 100)   a host whose frames are slow, or whose line (or a friend's) is bad, goes to a lighter way by itself: fewer sparks,
//                       fewer pictures a second when the upload is full, more smoothing (netfeel.js nfTime) on a friend's uneven line; back when
//                       it has been good for a while. NLT.lv 0, 1 or 2.
//   THE BEST PHONE (40, 95)   each game measures itself in the raid room (frames, line, battery, how the last fights ran): NLT.cost, lower
//                       is better. When the host is really weak and a friend much better, the room passes to the friend before the fight,
//                       once a room. The next in line (onlineraid.js orHeirOrder) goes by it too.
//   A RECORD (108)      when a raid ends each game tells the server how its connection was: numbers only, no name, no room, no hero.
//                       tools/net_record.py shows them.
//   SWITCHES (109)      netSw(name), js/settings.js: the website's server.json can turn a part off for everyone (tools/net_switch.py):
//                       small, light, catchup, besthost, record, lookback.
// over: the most time made up in one frame; slow / fine: ms a frame that is too slow, and fine again; on / off: how long it has to
// be bad, or good, before the light way changes; send: ms between pictures at each level; late: a friend's pictures this late = a bad line
const NLIGHT = { over: 150, slow: 43, fine: 37, on: 4000, off: 12000, send: [60, 90, 130], late: 170, skips: 4, late2: 60000,
  caps: [null, { particles: 3, sparks: 2, rings: 2 }, { particles: 0, sparks: 0, rings: 1, slashes: 2 }], keep: [0, 60, 20], keepS: [0, 24, 8],
  room: 10000, sure: 12000, weak: 55, better: 0.55, giveUp: 14000, say: 3000 };
const NLT = { lv: 0, why: '', badAt: 0, goodAt: 0, wait: NLIGHT.off, sec: [], work: [], rtt: [], skip: [], step: 4, bh: null, F: null, over: 0,
  caps: () => NLIGHT.caps[NLT.lv] };
const nltQ = (L, q) => { if (!L.length) return 0; const s = L.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const nltFriends = N => Object.keys(N.guests || {}).length > 0;

// ---- EACH FRAME: how long it took, and what is left of it (main.js FRAME_ALL)
{
  const base = frame;
  frame = now => {
    const t = performance.now(); FRAME_ALL = 0;
    try { return base(now); } finally {
      const N = window.GAME && GAME.net;
      if (FRAME_ALL && N && GAME.scene === 'world' && !document.hidden && FRAME_ALL < 1000) {
        NLT.work.push(performance.now() - t); if (NLT.work.length > 200) NLT.work.shift();
        let B = NLT.sec[NLT.sec.length - 1]; if (!B || t - B.at >= 1000) { B = { at: t, ms: 0, n: 0, slow: 0 }; NLT.sec.push(B); if (NLT.sec.length > 20) NLT.sec.shift(); }
        B.ms += FRAME_ALL; B.n++; if (FRAME_ALL > NLIGHT.slow) B.slow++;
        const F = NLT.F; if (F) { F.n++; F.ms += FRAME_ALL; if (FRAME_ALL > NLIGHT.slow) F.slow++; }
      }
    }
  };
}
// (the time this frame may still make up; taken once)
function nltOver() { const o = Math.min(NLIGHT.over, FRAME_ALL > 1000 ? 0 : FRAME_ALL - 50); return o > 4 && netSw('catchup') ? o : 0; }
// this frame's presses were the first step's: the others see only what is held
function nltQuiet(fn) {
  const Pz = [...pressed], mc = mouse.click; pressed.clear(); mouse.click = false;
  try { fn(); } finally { for (const k of Pz) pressed.add(k); mouse.click = mc; }
}
// (host) FULL SPEED: the fight goes on for the whole of a slow frame (41)
{
  const base = updateWorldScene;
  updateWorldScene = dt => {
    const g = window.GAME, N = g && g.net; if (!N || N.role !== 'host' || !nltFriends(N)) return base(dt);
    const w = g.world, m = g.menu, t = performance.now(), r = base(dt); NLT.step = NLT.step * 0.9 + (performance.now() - t) * 0.1;
    let left = FRAME_ALL && !NLT.did ? nltOver() : 0; NLT.did = true; if (!left) return r;
    // (never more than half of the time it makes up: a phone whose fight itself is the slow part would only fall further behind)
    left = Math.min(left, 50 * Math.floor(left * 0.5 / Math.max(0.5, NLT.step)));
    if (left > 4) nltQuiet(() => { while (left > 4 && g.scene === 'world' && g.world === w && g.menu === m && g.net === N) { const d = Math.min(50, left); left -= d; base(d); } });
    return r;
  };
}
// (friend) their own hero and what flies on their screen, for the whole of a slow frame
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const r = base(game, dt), N = game.net, w = game.world, left = FRAME_ALL ? nltOver() : 0;
    if (left && N && !N.lost && w && !game.menu && game.scene === 'world') netTry('make up', () => nltQuiet(() => { for (let l = left; l > 4; l -= 50) netPredStep(game, Math.min(50, l)); netAgeVis(w, left); }));
    netTry('light', () => nltTick(game, N, w)); return r;
  };
}

// ---- THE LIGHT WAY (42, 100)
{
  const base = netCareStat;
  netCareStat = (k, v) => {
    const F = NLT.F, now = performance.now();
    if (k === 'rtt') { NLT.rtt.push(v); if (NLT.rtt.length > 30) NLT.rtt.shift(); if (F) F.rtt.push(v); }
    else if (k === 'skip') { NLT.skip.push(now); if (NLT.skip.length > 20) NLT.skip.shift(); if (F) F.skip++; }
    else if (k === 'got') { if (F) { if (F.last) { const g = now - F.last; F.gaps.push(Math.round(g)); if (F.gaps.length > 6000) F.gaps.shift(); if (g > 500) F.long++; } F.last = now; F.b += v || 0; } }
    else if (k === 'sent' && F) F.b += v || 0;
    return base(k, v);
  };
}
{
  const base = netCareNote;
  netCareNote = (kind, more) => { const F = NLT.F; if (F) { if (kind === 'line lost') F.drop++; if (/^host gone/.test(kind) || kind === 'room taken over') F.take++; } return base(kind, more); };
}
const nltGap = n => { const L = NLT.sec.slice(-n - 1, -1); let ms = 0, k = 0; for (const b of L) { ms += b.ms; k += b.n; } return L.length >= n && k ? ms / k : 0; };
// (friend) their line is bad: the pictures come late
const nltWeak = N => { const O = N.io; return !!(O && O.late && O.late.length >= 20 && nltQ(O.late, 0.85) > NLIGHT.late); };
function nltTick(game, N, w) {
  const now = performance.now(); if (!N || !w) return;
  if (now - (NLT.at || 0) >= 500) {
    NLT.at = now; nltFight(game, N);
    const gap = nltGap(3), host = N.role === 'host', skips = NLT.skip.filter(t => now - t < 5000).length, weak = host && Object.values(N.guests || {}).some(G => G.wk && now - G.wkAt < 5000);
    const on = netSw('light') && (host ? nltFriends(N) : true), slow = gap > NLIGHT.slow, line = host && (skips >= NLIGHT.skips || weak);
    if (!on) { NLT.lv = 0; NLT.badAt = NLT.goodAt = 0; }
    else if (slow || line) {
      NLT.goodAt = 0; NLT.badAt = NLT.badAt || now;
      // (a friend's bad line alone: the first step at most)
      const most = slow || skips >= NLIGHT.skips ? 2 : 1;
      if (NLT.lv < most && now - NLT.badAt >= NLIGHT.on) { nltLevel(NLT.lv + 1, slow ? 'frames' : skips >= NLIGHT.skips ? 'upload' : 'a friend’s line'); NLT.badAt = now; if (now - (NLT.easedAt || -1e9) < NLIGHT.late2) NLT.wait = Math.min(60000, NLT.wait * 2); }
    } else if (NLT.lv && gap <= NLIGHT.fine && !skips) {
      NLT.badAt = 0; NLT.goodAt = NLT.goodAt || now;
      if (now - NLT.goodAt >= NLT.wait) { nltLevel(NLT.lv - 1, 'better'); NLT.goodAt = now; NLT.easedAt = now; }
    } else NLT.badAt = NLT.goodAt = 0;
    if (!NLT.lv && now - (NLT.easedAt || 0) > NLIGHT.late2) NLT.wait = NLIGHT.off;
  }
  if (NLT.lv && NLT.why === 'frames') nltThin(w);
}
function nltLevel(lv, why) { NLT.lv = lv; if (why !== 'better') NLT.why = why; if (NLT.F) NLT.F.lv = Math.max(NLT.F.lv, lv); netNote('light ' + lv, why); }
// fewer sparks drawn here: those far from this screen's own hero, the other hunters', go first
function nltThin(w) {
  const p = w.player; if (!p) return;
  for (const [k, max] of [['particles', NLIGHT.keep[NLT.lv]], ['sparks', NLIGHT.keepS[NLT.lv]]]) {
    const L = w[k]; if (!L || L.length <= max) continue;
    const D = L.map(o => Math.hypot((o.x || 0) - p.x, (o.y || 0) - p.y)), cut = D.slice().sort((a, b) => a - b)[max]; let n = 0;
    w[k] = L.filter((o, i) => D[i] <= cut && n++ < max);
  }
}
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    // (a slow frame counted for 50 ms here too, so a slow host sent half as many pictures as it should)
    if (game.net && FRAME_ALL > 50) game.net.sendT -= Math.min(150, FRAME_ALL - 50);
    const r = base(game, w, dt), N = game.net; NLT.did = false; if (!N || N.role !== 'host') return r;
    // (fewer pictures only when they don't fit through the upload: on slow frames or a friend's uneven line it would only add delay)
    if (NLT.lv && NLT.why === 'upload' && N.sendT === NET.send) N.sendT = NLIGHT.send[NLT.lv];
    netTry('light', () => { nltTick(game, N, w); nltPick(game, N, w); });
    return r;
  };
}
{
  const base = netPredStamp;
  netPredStamp = (N, body) => {
    base(N, body); const now = performance.now(); if (now - (N.hsAt || 0) < NLIGHT.say) return; N.hsAt = now;
    if (nltWeak(N)) body.wk = 1; const c = nltCost(); if (c != null) body.hs = c;
  };
}
{
  const base = netHostInput;
  netHostInput = (game, G, i) => {
    if (i && i.hs !== undefined && Number.isFinite(+i.hs)) { G.hs = clamp(+i.hs, 0, 999); G.hsAt = performance.now(); }
    if (i && i.wk) { G.wk = 1; G.wkAt = performance.now(); }
    return base(game, G, i);
  };
}

// ---- THE BEST PHONE LEADS (40, 95)
const NLT_PAST = (() => { try { const v = JSON.parse(localStorage.getItem('zch_fight_run') || 'null'); return v && v.s >= 0 ? v : null; } catch (e) { return null; } })();
// this game as a host, lower is better: about 10 for a good PC, 25 for a good phone, over NLIGHT.weak for one that makes the fight stutter
function nltCost() {
  const L = NLT.sec.slice(0, -1); if (L.length < 7) return null; let n = 0, slow = 0; for (const b of L) { n += b.n; slow += b.slow; }
  const med = nltQ(NLT.rtt, 0.5), jit = nltQ(NLT.rtt, 0.9) - med, B = typeof LAGP !== 'undefined' && LAGP.bat;
  return Math.round(slow / Math.max(1, n) * 120 + Math.min(60, nltQ(NLT.work, 0.8)) + Math.min(400, med) / 8 + Math.min(200, jit) / 4 + (B && !B.charging && B.level < 0.2 ? 25 : 0) + (NLT_PAST ? NLT_PAST.s * 90 : 0));
}
function nltPick(game, N, w) {
  const R = w && w.oraid, now = performance.now(); if (!N.oraid || !R || N.taken) return;
  if (N.bestTo) {
    // (they never came for it, or left: this game goes on leading)
    if (now - N.bestAt > NLIGHT.giveUp || !N.guests[N.bestTo] || R.ph !== 'wait' || R.goAt) { N.bestTo = null; netNote('kept the room'); netApi('raidgive?room=' + N.room + '&on=0', {}).catch(() => {}); }
    return;
  }
  if (now - (NLT.pickAt || 0) < 1000) return; NLT.pickAt = now;
  if (R.ph !== 'wait' || R.cd > 0 || R.go || R.goAt || R.resume || document.hidden || !netSw('besthost') || !N.wsUp) { N.bestT = N.weakAt = 0; return; }
  if (!nltFriends(N)) { N.bestT = 0; return; }
  N.bestT = N.bestT || now; if (now - N.bestT < NLIGHT.room) return;
  let done = false; try { done = sessionStorage.getItem('zch_best') === N.room; } catch (e) {} if (done) return;
  const mine = nltCost(), L = Object.values(N.guests).filter(G => G.hs != null && now - G.hsAt < 9000 && !(G.inp && G.inp.brb)).sort((a, b) => a.hs - b.hs), G = L[0];
  // (steadily so: the change costs everyone about half a minute)
  if (mine == null || mine < NLIGHT.weak || !G || G.hs > mine * NLIGHT.better) { N.weakAt = 0; return; }
  N.weakAt = N.weakAt || now; if (now - N.weakAt < NLIGHT.sure) return;
  try { sessionStorage.setItem('zch_best', N.room); } catch (e) {}
  N.bestTo = G.gid; N.bestAt = now; netNote('a better host', `${mine} to ${G.hs}`);
  orSay(game, `${netName(G.prof)}'s game runs faster · it leads the raid from here`);
  netApi('raidgive?room=' + N.room + '&on=1', {}).catch(() => { N.bestTo = null; });
}
{
  const base = netSnapshot;
  netSnapshot = (game, w) => { const S = base(game, w), N = game.net; if (S && N && N.bestTo) { S.give = 1; S.bh = N.bestTo; if (S.orHeir) S.orHeir = [N.bestTo, ...S.orHeir.filter(g => g !== N.bestTo)]; } return S; };
}
{   // (a friend: whoever takes it has been in this room's change of hosts: it doesn't pass again)
  const base = orTake;
  orTake = function (game, N) { if (N.snap && N.snap.bh) try { sessionStorage.setItem('zch_best', N.room); } catch (e) {} return base.apply(this, arguments); };
}

// ---- A RECORD OF THE CONNECTION, from every raid (108)
function nltFight(game, N) {
  const w = game.world, R = N.role === 'host' ? w && w.oraid : game.oraidGuest ? N.or : null, ph = R && R.ph, F = NLT.F;
  if (ph === 'fight') { if (!F || F.net !== N) NLT.F = { net: N, at: performance.now(), n: 0, ms: 0, slow: 0, rtt: [], gaps: [], long: 0, skip: 0, drop: 0, take: 0, b: 0, last: 0, lv: NLT.lv, pl: 1 }; else F.pl = Math.max(F.pl, N.role === 'host' ? 1 + Object.keys(N.guests).length : N.or.n || 2); return; }
  if (!F) return; NLT.F = null; const ms = performance.now() - F.at; if (ms < 15000 || F.net !== N) return;
  if (F.n > 200) { const s = +(F.slow / F.n).toFixed(3), P = NLT_PAST; try { localStorage.setItem('zch_fight_run', JSON.stringify({ s: +(P ? P.s * 0.4 + s * 0.6 : s).toFixed(3) })); } catch (e) {} }
  if (F.pl < 2 || !netSw('record')) return;   // (alone: no connection to tell about)
  const r = Math.round, E = { v: 1, h: N.role === 'host' ? 1 : 0, n: F.pl, s: r(ms / 1000), rt: r(nltQ(F.rtt, 0.5)), rw: r(nltQ(F.rtt, 1)), g: r(nltQ(F.gaps, 0.5)), gw: r(nltQ(F.gaps, 1)), gl: F.long, sk: F.skip, dr: F.drop, tk: F.take, fps: F.ms ? r(F.n * 1000 / F.ms) : 0, sl: r(F.slow / Math.max(1, F.n) * 100), kb: +(F.b / ms).toFixed(1), lv: F.lv, ph: typeof TOUCH !== 'undefined' && TOUCH.on ? 1 : 0, ws: N.wsUp ? 1 : 0, sm: N.role === 'host' ? (N.pk ? 1 : 0) : N.dk && N.dk.q ? 1 : 0, w: ph === 'won' ? 1 : 0, b: String(window.ZCH_BUILD || 'dev').slice(0, 24) };
  NLT.said = E; netApi('raidstat', E).catch(() => {});
}
