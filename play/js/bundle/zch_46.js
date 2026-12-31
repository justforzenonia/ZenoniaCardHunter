'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_46.js'] = 1;
// ==== js/netlight.js ====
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

;
// ==== js/dimfarm.js ====
'use strict';
// THE DIMENSIONAL FARM (2026-12-24, the user: "for 20 level farm points a skill for a demensional Farm that can enter clicking A card
// shows up same as the goddess location but its a sepreate card cant be teleported to ... 50 by 50 plot of land use the same grass tile
// as heartvale beginer area, a card to the bottom right is there to exit this area plot is also connected to all other plot so buffs you
// gain from the farm board is also applied", and "i want this instantace to look beutiful so clouds above etc").
//   THE SKILL     FARM_SKILLS.dim (home.js): one level, 20 Farm Points.
//   THE CARD      once learned, a card floats beside Hearthvale's field. Click or tap it beside you, or press Enter. It is not a
//                 waystone: TRAVEL does not list it and nothing takes you there but the card.
//   THE LAND      50 x 50 tiles of Hearthvale's own grass (tileset 7) floating in an open sky of the hour: clouds below, around and
//                 above, their shadows on the grass, small islands, butterflies by day, stars and fireflies at night. 154 plots in 11
//                 rows of 14, a Farm Board, a well and the fountain (both fill the can), and the card home at the bottom right.
//   THE GODDESS   Minori, Goddess of the Harvest, stands in the little square where the two roads cross (2026-12-25, the user: "in this
//                 farm world a goddess is in the middle"). She sells every FOOD CARD the other goddesses do and, she alone, the COMBINED ones
//                 (foodcards.js).
//   ITS PLOTS     are farmPlots() like any other, last in the list, town 'dim' (home.js DIM, DIMF): every Farm Skill works on them, and so
//                 does the best level of each building on any farm of yours (farmyard.js builtLv).
// It is a world like a house's room (houses.js enterHouse), marked w.dimFarm where mapWorld builds it, so a friend's game in online
// co-op builds the very same land. Nothing new is saved but the skill and the plots.
const DIMA = { key: 'dimfarm', card: [37, 25], out: [46, 47], spawn: [42, 47], board: [18, 5], well: [32, 5], fountain: [400, 44], reach: 110, near: 26, col: '#9fe0ff',
  isles: [[2, 12, 4, 3, 'pine'], [3, 40, 3, 2, 'bloom'], [62, 20, 4, 3, 'pine'], [63, 47, 3, 2, 'flower']], bg: null, clouds: null };
const dimX = tx => (DIMF.ox + tx) * T, dimY = ty => (DIMF.oy + ty) * T, dimAt = ([tx, ty]) => ({ x: dimX(tx) + 8, y: dimY(ty) + 12 });
const dimOnLand = (x, y, m = 0) => x > dimX(0) + m && x < dimX(DIMF.land) - m && y > dimY(0) + m && y < dimY(DIMF.land) - m;
const dimCardAt = w => w.dimFarm ? dimAt(DIMA.out) : { x: TOWN_OX + DIMA.card[0] * T + 8, y: TOWN_OY + DIMA.card[1] * T + 12 };
const dimNear = (w, c, d = DIMA.near) => !!w.player && Math.hypot(w.player.x - c.x, w.player.y - c.y) < d;
const dimNearBoard = w => dimNear(w, dimAt(DIMA.board)), dimNearCard = w => dimNear(w, dimCardAt(w));
const dimNearWell = w => dimNear(w, dimAt(DIMA.well)) || (w.player.y < dimY(6) && Math.abs(w.player.x - dimX(0) - DIMA.fountain[0]) < 72);
// (whose card it is: a friend sees the host's)
const dimOwner = () => { const G = window.GAME, N = G && G.net; return N && N.role === 'guest' ? N.host : G && G.profile; };
const dimHas = pr => !!(pr && pr.farmer && pr.farmer.sk && pr.farmer.sk.dim);

// ---------------------------------------------------------------- the land
{
  const M = blankMap(DIMF.w, DIMF.h, 7, 0), S = (tx, ty, s = 1) => { M.solid[(DIMF.oy + ty) * M.w + DIMF.ox + tx] = s; };
  M.ground.fill(0); M.solid.fill(1); M.name = 'Dimensional Farm';
  for (let y = 0; y < DIMF.land; y++) for (let x = 0; x < DIMF.land; x++) S(x, y, x < 1 || y < 1 || x >= DIMF.land - 1 || y >= DIMF.land - 1 ? 1 : 0);
  const put = (bank, fi, tx, ty, solid) => placeObj(M, bank, fi, dimX(tx) + 8, dimY(ty) + 14, solid);
  for (const [tx, ty] of [[2, 3], [5, 2], [8, 3], [11, 2], [14, 3]]) for (const x of [tx, DIMF.land - 1 - tx]) { put(1, 2, x, ty); S(x, ty); }   // pines along the back
  M.objB.push([11, 2, dimX(0) + DIMA.fountain[0], dimY(0) + DIMA.fountain[1], 0]);   // the fountain, where the road begins
  for (let x = 22; x < 28; x++) for (const y of [2, 3]) S(x, y);
  put(42, 0, ...DIMA.well); S(...DIMA.well); S(...DIMA.board);
  for (const y of [7, 16, 25, 33, 42]) for (const x of [22, 27]) { put(6, 0, x, y); S(x, y); }   // lamps down the road
  for (const x of [11, 38]) put(6, 1, x, 6);   // two benches
  for (const [f, x, y] of [[0, 3, 5], [1, 16, 6], [2, 7, 6], [0, 34, 6], [2, 41, 5], [1, 46, 6], [1, 5, 25], [2, 12, 30], [0, 18, 25], [2, 31, 30], [0, 37, 25], [1, 44, 30], [0, 6, 47], [2, 14, 48], [1, 19, 46], [2, 30, 49], [0, 36, 49]]) put(66, f, x, y);
  for (const [x, y] of [[1, 6], [48, 6], [1, 48], [48, 49], [10, 48]]) put(43, 0, x, y);
  for (const [x, y] of [[20, 4], [30, 4], [2, 48], [21, 48]]) put(11, 1, x, y);
  for (const x of [24, 25]) S(x, 27);   // the goddess of the farm
  M.spawn = M.entry = [dimX(DIMA.spawn[0]) + 8, dimY(DIMA.spawn[1]) + 8];
  floodReach(M, DIMF.ox + DIMA.spawn[0], DIMF.oy + DIMA.spawn[1]);
  MAPS[DIMA.key] = M;
}
// a tile of tileset 7 with its lake cut away (the originals' grass banks stand in water; here it is sky)
function dimCut(im, t) {
  const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
  const id = g.getImageData(0, 0, T, T), d = id.data;
  for (let k = 0; k < d.length; k += 4) if ((d[k + 2] > d[k] + 14 && d[k + 2] > d[k + 1] + 4) || (d[k] > 170 && d[k + 1] > 190 && d[k + 2] > 170)) d[k + 3] = 0;   // (and its white foam)
  g.putImageData(id, 0, 0); return c;
}
// one floating island: grass with the originals' bank round it, and bare rock hanging below, ragged, darker toward its foot (in tiles)
function dimIsland(g, im, cut, tx, ty, w, h, deep) {
  const put = (t, x, y) => g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T), X = tx * T, Y = ty * T, W = w * T, H = h * T;
  // the rock, on its own canvas so its foot can be bitten away
  const c = document.createElement('canvas'); c.width = W; c.height = deep; const r = c.getContext('2d'); r.imageSmoothingEnabled = false;
  for (let x = 0; x < w; x++) {
    const s = 120 + (x % 2), sx = (s % 16) * T, sy = Math.floor(s / 16) * T;
    for (let y = T; y < deep; y += 9) r.drawImage(im, sx, sy + 7, T, 9, x * T, y, T, 9);
    r.drawImage(im, sx, sy, T, T, x * T, 0, T, T);
  }
  for (let k = 1; k < 7; k++) { r.fillStyle = 'rgba(34,18,48,0.15)'; r.fillRect(0, Math.round(deep * k / 7), W, deep); }
  let n = 0;
  for (let x = 0; x < W; x += 2) {
    // (broad hanging crags of uneven size, stepped a few pixels at a time)
    const u = (x + 1) / W, side = Math.min(1, Math.min(u, 1 - u) * W / 110);
    if (x % 6 === 0) n = h088Hash(tx * 31 + x, ty * 17);
    const crag = 0.5 + 0.28 * Math.sin(x / 31 + tx) + 0.16 * Math.sin(x / 13.7 + ty) + 0.12 * Math.sin(x / 71);
    const d = Math.max(5, Math.round((0.35 + 0.65 * Math.sin(Math.PI * u)) * side ** 0.7 * deep * (0.42 + 0.44 * crag + 0.12 * n) / 3) * 3);
    r.clearRect(x, d, 2, deep); r.fillStyle = '#3a2030'; r.fillRect(x, d - 2, 2, 2);
  }
  g.drawImage(c, X, Y + H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = X + x * T, py = Y + y * T, L = x === 0, R = x === w - 1;
    if (y === 0 && (L || R)) g.drawImage(cut[L ? 74 : 75], px, py);
    else if (L || R) g.drawImage(cut[L ? 76 : 77], px, py);
    else put(y === 0 ? 114 + (x % 2) : H088.grass[h088Hash(tx + x, ty + y) < 0.5 ? 0 : 1], px, py);
  }
}
// the road, in the same tiles and by the same rules as Hearthvale's (hearth088.js): two tiles wide, its edge drawn on the grass beside it
function dimRoad(g, im) {
  const on = (x, y) => (x >= 23 && x <= 26 && y >= 26 && y <= 29) || (x >= 24 && x <= 25 && y >= 4 && y <= 47) || (y >= 27 && y <= 28 && x >= 2 && x <= 47) || (y >= 46 && y <= 47 && x >= 24 && x <= 46);
  for (let y = 0; y < DIMF.land; y++) for (let x = 0; x < DIMF.land; x++) {
    let t = null, flip = false;
    if (on(x, y)) t = H088.road[h088Hash(x, y) < 0.5 ? 0 : 1];
    else {
      const n = on(x, y - 1), s = on(x, y + 1), w = on(x - 1, y), e = on(x + 1, y);
      if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { t = e ? 95 : 92; flip = true; }   // (the tiles have no such inner corner: the other one, upside down)
      else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
      else if (on(x + 1, y + 1)) t = 86; else if (on(x - 1, y + 1)) t = 87; else if (on(x + 1, y - 1)) t = 96; else if (on(x - 1, y - 1)) t = 97;
    }
    if (t == null) continue;
    g.save(); g.translate(dimX(x), dimY(y) + (flip ? T : 0)); if (flip) g.scale(1, -1); g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); g.restore();
  }
}
function dimGround() {
  if (DIMA.bg) return DIMA.bg;
  const im = tilesetImg(H088.ts), ob = img(D.objects.img); if (!im || !TILESET_FIX[H088.ts] || !ob || !ob.complete || !ob.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = DIMF.w * T; c.height = DIMF.h * T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const cut = {}; for (const t of [74, 75, 76, 77]) cut[t] = dimCut(im, t);
  for (const [x, y, w, h, what] of DIMA.isles) {
    dimIsland(g, im, cut, x, y, w, h, 40 + w * 8);
    const r = objRec(what === 'pine' ? '001' : what === 'bloom' ? '043' : '066', what === 'pine' ? 2 : 0);
    if (r) g.drawImage(ob, r[0], r[1], r[2], r[3], Math.round((x + w / 2) * T - r[2] / 2), Math.round((y + h) * T - 8 - r[3]), r[2], r[3]);
  }
  dimIsland(g, im, cut, DIMF.ox, DIMF.oy, DIMF.land, DIMF.land, 168);
  dimRoad(g, im);
  return (DIMA.bg = c);
}
{
  const mw = mapWorld;
  mapWorld = (key, bounds) => {
    const w = mw(key, bounds); if (key !== DIMA.key) return w;
    w.dimFarm = true; w.ifit = null;
    // (its pictures may still be on their way the first time)
    const lay = () => { const b = dimGround(); if (b) w.bg = b; else setTimeout(lay, 200); }; lay();
    w.decorBehind = (W, now) => drawFarm(W, now);
    return w;
  };
}

// ---------------------------------------------------------------- the sky and its clouds
// big clouds at the game's own pixel size: heaped tops, a flat blue-shaded base
function dimClouds() {
  if (DIMA.clouds) return DIMA.clouds;
  const R = seededRng(1224), out = [];
  for (let k = 0; k < 7; k++) {
    const W = 84 + Math.floor(R() * 90), H = 30 + Math.floor(R() * 18), n = 5 + Math.floor(R() * 4), B = [];
    for (let i = 0; i < n; i++) { const u = (i + 0.5 + (R() - 0.5) * 0.5) / n, hill = Math.sin(Math.PI * u); const r = H * (0.2 + 0.3 * hill * (0.7 + R() * 0.5)); B.push([u * (W - 24) + 12, H * 0.8 - r * 0.75, r]); }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    // (shaded by how deep under its own top edge a spot lies, so the heaps read round without hard wedges between them)
    const top = Array.from({ length: W }, (_, x) => Math.min(H, ...B.map(b => { const dx = (x - b[0]) * 0.8; return Math.abs(dx) < b[2] ? b[1] - Math.sqrt(b[2] * b[2] - dx * dx) : H; })));
    const soft = top.map((_, x) => { let s = 0, q = 0; for (let k = -7; k <= 7; k++) if (top[x + k] !== undefined) { s += top[x + k]; q++; } return s / q; });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = 9; for (const b of B) best = Math.min(best, Math.hypot((x - b[0]) * 0.8, y - b[1]) / b[2]);
      const foot = y > H * 0.72 && y < H * 0.88 && x > 8 + (y - H * 0.72) * 1.5 && x < W - 8 - (y - H * 0.72) * 1.5;
      if (best > 1 && !foot) continue; if (y >= H * 0.88) continue;
      const lit = (y - soft[x]) / H;
      g.fillStyle = y > H * 0.8 ? '#bcd3f2' : lit > 0.42 ? '#d3e3f9' : lit > 0.24 ? '#e8f1fd' : '#ffffff'; g.fillRect(x, y, 1, 1);
    }
    out.push(c);
  }
  return (DIMA.clouds = out);
}
// one drifting layer, laid out from its cells (nothing kept per frame): fn(picture, x, y) in screen units
function dimLayer(cam, now, L, pics, fn) {
  const [cw, ch] = L.cell, ox = -cam.x * ZOOM * L.par + now / 1000 * L.wind, oy = -cam.y * ZOOM * L.par;
  for (let i = Math.floor((-ox - 180) / cw); i <= Math.floor((VW - ox) / cw); i++) for (let j = Math.floor((-oy - 60) / ch); j <= Math.floor((VH - oy) / ch); j++) {
    if (SKY_HASH(i + L.id * 97, j) < L.gap) continue;
    fn(pics[Math.floor(SKY_HASH(j, i + L.id * 31) * pics.length)], Math.round((ox + i * cw + SKY_HASH(i + 5, j) * cw * 0.6) * RES) / RES, Math.round((oy + j * ch + SKY_HASH(i, j + 5 + L.id) * ch * 0.6) * RES) / RES);
  }
}
const DIM_SKY = [{ id: 1, par: 0.12, cell: [90, 52], wind: -3, gap: 0.35, a: 0.55, small: true }, { id: 2, par: 0.3, cell: [230, 96], wind: -6, gap: 0.25, a: 0.8 }, { id: 3, par: 0.55, cell: [300, 150], wind: -10, gap: 0.3, a: 0.95 }];
const DIM_OVER = { id: 4, par: 1.2, cell: [420, 230], wind: -17, gap: 0.3, a: 0.5 };
const dimDay = () => { const pr = window.GAME && GAME.profile; return pr && typeof nightK === 'function' ? 1 - nightK(pr) : 1; };
function drawDimSky(w, cam, now) {
  const pr = window.GAME && GAME.profile, ff = pr ? dayPhaseInfo(pr).ff : 0.3, day = dimDay(), [a, b] = skyAt(ff), g = ctx.createLinearGradient(0, 0, 0, VH);
  // (the night's veil is laid over everything after: the night sky starts lighter, so it ends deep blue and not black)
  g.addColorStop(0, mixCol(a, '#3a58c0', (1 - day) * 0.75)); g.addColorStop(1, mixCol(b, '#8fa0f0', (1 - day) * 0.7)); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (const L of DIM_SKY) { if (L.small && SET.fast) continue; ctx.globalAlpha = L.a * (0.55 + 0.45 * day); dimLayer(cam, now, L, L.small ? skyPuffs() : dimClouds(), (im, x, y) => ctx.drawImage(im, x, y)); }
  ctx.restore();
}
// over the land: the clouds' shadows, butterflies, and a few clouds drifting past above you, thin over the field and thinner still near you
function drawDimAbove(w, cam, now) {
  const Z = w.zoom || ZOOM, p = w.player, day = dimDay(); if (!p) return;
  ctx.save(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  if (!SET.fast && day > 0.2) {
    ctx.save(); ctx.beginPath(); ctx.rect(dimX(0) + 4, dimY(0) + 2, DIMF.land * T - 8, DIMF.land * T - 2); ctx.clip(); ctx.globalAlpha = 0.13 * day;
    const sh = cloudShapes().filter((_, k) => [0, 2, 3, 6, 7].includes(k)), cw = 430, ch = 300, ox = -now / 1000 * 11, oy = now / 1000 * 3;
    for (let i = Math.floor((cam.x - ox - 300) / cw); i <= Math.floor((cam.x + WVW - ox) / cw); i++) for (let j = Math.floor((cam.y - oy - 200) / ch); j <= Math.floor((cam.y + WVH - oy) / ch); j++) {
      if (SKY_HASH(i, j) < 0.3) continue; const s = sh[Math.floor(SKY_HASH(j, i) * sh.length)]; ctx.drawImage(s.c, i * cw + ox + SKY_HASH(i + 7, j) * 160, j * ch + oy + SKY_HASH(i, j + 7) * 120, s.w, s.h);
    }
    ctx.restore();
  }
  drawButterflies(w, cam, now);
  ctx.restore();
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const hx = (p.x - cam.x) * Z, hy = (p.y - 16 - cam.y) * Z;
  dimLayer(cam, now, DIM_OVER, dimClouds(), (im, x, y) => {
    const cx = x + im.width / 2, cy = y + im.height / 2, over = dimOnLand(cam.x + cx / Z, cam.y + cy / Z, -20), d = Math.max(0, Math.hypot(Math.max(0, Math.abs(cx - hx) - im.width / 2), Math.max(0, Math.abs(cy - hy) - im.height / 2)));
    ctx.globalAlpha = (over ? 0.34 : 0.8) * Math.min(1, 0.15 + d / 110); ctx.drawImage(im, x, y);
  });
  ctx.restore();
}
// after the night's veil, so they shine: stars where the sky is open, fireflies over the grass
function drawDimNight(w, cam, now) {
  const k = 1 - dimDay(), Z = w.zoom || ZOOM; if (k < 0.15) return;
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = SKY_HASH(i, 3) * VW, y = SKY_HASH(i, 9) * VH, wx = cam.x + x / Z, wy = cam.y + y / Z;
    if (dimOnLand(wx, wy, -10) || (wx > dimX(0) && wx < dimX(DIMF.land) && wy > dimY(DIMF.land) - 10 && wy < dimY(DIMF.land) + 170)) continue;
    ctx.globalAlpha = k * (0.45 + 0.4 * Math.sin(now / 900 + i * 2.3)); ctx.fillStyle = i % 5 ? '#ffffff' : '#ffe9a8'; const s = i % 7 ? 1 : 2; ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
  if (!SET.fast) for (let i = 0; i < 46; i++) {
    const t = now / 1000 + i * 9, wx = dimX(1) + SKY_HASH(i, 21) * (DIMF.land - 2) * T + Math.sin(t * 0.4) * 22, wy = dimY(1) + SKY_HASH(i, 27) * (DIMF.land - 2) * T + Math.sin(t * 0.63) * 12, x = (wx - cam.x) * Z, y = (wy - cam.y) * Z;
    if (x < 0 || y < 0 || x > VW || y > VH) continue; const a = k * Math.max(0, Math.sin(t * 1.3)); if (a < 0.05) continue;
    ctx.fillStyle = '#c8ff7a'; ctx.globalAlpha = a * 0.3; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); ctx.globalAlpha = a; ctx.fillStyle = '#f4ffc0'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  ctx.restore();
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && world.dimFarm) drawDimAbove(world, cam, now); return r; };
  const dn = drawDayNight;
  drawDayNight = (w, cam, now, ...a) => { const r = dn(w, cam, now, ...a); if (w && w.dimFarm) drawDimNight(w, cam, now); return r; };
}

// ---------------------------------------------------------------- the two cards
// the card's picture: a green island with its crops in the sky; the way home shows your house on Hearthvale's grass
function dimCardFace(W, H, now, home) {
  const x0 = -W / 2, y0 = -H / 2, g = ctx.createLinearGradient(0, y0, 0, -y0);
  g.addColorStop(0, home ? '#7ac0f0' : '#3f78d8'); g.addColorStop(1, home ? '#e8f6d0' : '#cdeaff'); ctx.fillStyle = g; rrect(ctx, x0, y0, W, H, 3); ctx.fill();
  // (the glow belongs to the card's edge alone: every little piece of the picture used to blur its own, ~14 a frame)
  ctx.shadowBlur = 0;
  ctx.save(); rrect(ctx, x0 + 2, y0 + 2, W - 4, H - 4, 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  const P = skyPuffs(), dr = (now / 260) % 60;
  ctx.globalAlpha = 0.9; ctx.drawImage(P[1], Math.round(x0 + 40 - dr), y0 + 8, P[1].width * 0.6, P[1].height * 0.6); ctx.drawImage(P[4], Math.round(x0 + 14 - dr * 0.6), y0 + 25, P[4].width * 0.6, P[4].height * 0.6); ctx.globalAlpha = 1;
  if (home) {
    ctx.fillStyle = '#5ad04a'; ctx.fillRect(x0, 9, W, 12); ctx.fillStyle = '#8fe060'; ctx.fillRect(x0, 9, W, 1);
    ctx.save(); ctx.translate(0, 3); ctx.scale(1.05, 1.05); HOUSE_ROW(0, 0); ctx.restore();
  } else {
    const y = 4;
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-9, y + 5, 18, 3); ctx.fillRect(-7, y + 8, 14, 2); ctx.fillRect(-4, y + 10, 8, 2); ctx.fillRect(-2, y + 12, 3, 2); ctx.fillStyle = '#5a3220'; ctx.fillRect(-9, y + 7, 18, 1); ctx.fillRect(-4, y + 11, 8, 1);
    ctx.fillStyle = '#4ac83a'; ctx.fillRect(-10, y, 20, 5); ctx.fillStyle = '#8fe860'; ctx.fillRect(-10, y, 20, 1); ctx.fillStyle = '#c88a5a'; ctx.fillRect(-7, y + 2, 14, 2);
    for (const [k, x] of [['carrot', -6], ['wheat', 0], ['berry', 6]]) iconCentered('items', itemIcon(k), x, y - 2, 9);
  }
  ctx.restore();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, x0 + 0.6, y0 + 0.6, W - 1.2, H - 1.2, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,210,0.6)'; ctx.lineWidth = 0.5; rrect(ctx, x0 + 2.2, y0 + 2.2, W - 4.4, H - 4.4, 2); ctx.stroke();
}
{
  const ds = drawSafePoints;
  drawSafePoints = (w, now, items) => {
    const r = ds(w, now, items); if (!w.dimFarm && (!w.overworld || w.interior || !dimHas(dimOwner()))) return r;
    const p = w.player, guest = GAME.net && GAME.net.role === 'guest';
    if (p && w.dimFarm && Math.abs(DIM_GOD.gx - p.x) < 400 && Math.abs(DIM_GOD.gy - p.y) < 320) goddessDrawItems(w, DIM_GOD, now, items);
    const c = dimCardAt(w); if (!p || Math.abs(c.x - p.x) > 460 || Math.abs(c.y - p.y) > 340) return r;
    items.push({ y: c.y, draw: () => {
      drawWaystone(c.x, c.y, w.dimFarm ? '#ffd27a' : DIMA.col, true, now, w.dimFarm ? 'WAY HOME' : 'DIMENSIONAL FARM', w.dimFarm ? 'back to Hearthvale' : guest ? "the host's farm in the sky" : 'your farm in the sky', (W, H) => dimCardFace(W, H, now, !!w.dimFarm));
      if (dimNear(w, c)) text(guest ? 'The host opens this card' : w.dimFarm ? 'Enter or click: go home' : 'Enter or click: go in', c.x, c.y + 12, '#ffe9a8', 7);
    } });
    return r;
  };
}
// ---------------------------------------------------------------- the goddess in the middle
GODDESSES.farm = ['Minori', 'Goddess of the Harvest', '']; GODDESS_HUE.farm = 0.29;   // (by name, not in the list: the goddesses of the Wilds are dealt by its length)
const DIM_GOD = { key: 'dimfarm', gi: 'farm', z: 0, k: 0, x: -999, y: -999, gx: dimX(25), gy: dimY(28) + 4,
  garden: [[22, 26, 0], [27, 26, 2], [22, 29, 1], [27, 29, 0], [22, 27, 2], [27, 28, 1]].filter(([x, y]) => y !== 27 && y !== 28).map(([x, y, fi]) => ({ x: dimX(x) + 8, y: dimY(y) + 12, fi })),
  lines: ['Every seed you water up here, I hear it grow.', 'A carrot is good. A carrot beside a warm skewer is better. Shall I show you?', 'Bring me your harvest and what you cook from it. I will make them one.',
    'No storm climbs this high. Take your time with your rows.', 'I knew this field when it was only a wish.'] };
const dimGodNear = w => tpGoddessNear(w, DIM_GOD);
function dimGodOpen(game) { game.openMenu(Object.assign(goddessMenu(DIM_GOD.key), { tab: 2, farmGod: true, fg: 3 })); }
{
  const gs = goddessStone;
  goddessStone = (game, m) => m && m.key === DIM_GOD.key ? (game.world && game.world.dimFarm ? DIM_GOD : null) : gs(game, m);
  // her shop is the one FOOD CARDS page: no weapon, gifts, heart or selling
  const ug = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    if (!m.farmGod) return ug(game, m, ...a);
    if (!goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput(); if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.fg = (m.fg + 1) % 4; m.fc = m.fcTop = 0; } else if (hit('KeyQ') || k.l) { m.fg = (m.fg + 3) % 4; m.fc = m.fcTop = 0; }
    updateFoodCardsTab(game, m, k);
  };
  const dg = drawGoddess;
  drawGoddess = (game, m, now) => {
    if (!m.farmGod) return dg(game, m, now);
    const tabs = GD.tabs, t0 = text; GD.tabs = [];
    text = (s, ...a) => t0(typeof s === 'string' && s.startsWith('Q / E tabs') ? 'Q / E or 1 to 4 kind · up / down choose · Enter buy (once each) · Esc leave' : s, ...a);
    try { dg(game, m, now); } finally { GD.tabs = tabs; text = t0; }
    goldTitle('FOOD CARDS', gdX0() + gdW() / 2 - 4, GD.y + 26, 12, now);
  };
}
// before anything else Enter or a click could mean (main.js updateWorldScene)
function dimTick(game, w, safe, calm) {
  const p = w && w.player; if (!p || p.dead || p.duelLive || (!w.dimFarm && (!safe || !w.overworld || w.interior || !dimHas(game.profile)))) return false;
  const c = dimCardAt(w), cam = w.cam, Z = w.zoom || ZOOM; let go = dimNear(w, c) && (hit('Enter') || (calm && hit('KeyJ', 'KeyF', 'Space')));
  if (!go && cam && clicked((c.x - 17 - cam.x) * Z, (c.y - 50 - cam.y) * Z, 34 * Z, 52 * Z)) {
    mouse.click = false;
    if (!dimNear(w, c, DIMA.reach)) { game.toast('Walk up to the card to use it', '#ffd27a'); return true; }
    go = true;
  }
  if (!go && w.dimFarm && cam && dimNear(w, { x: DIM_GOD.gx, y: DIM_GOD.gy }, DIMA.reach) && clicked((DIM_GOD.gx - 14 - cam.x) * Z, (DIM_GOD.gy - 40 - cam.y) * Z, 28 * Z, 42 * Z)) { mouse.click = false; dimGodOpen(game); return true; }
  if (!go) return false;
  if (w.dimFarm) dimLeave(game); else dimEnter(game);
  return true;
}
function dimEnter(game) {
  const at = dimCardAt(game.world);
  enterHouse(game, { key: DIMA.key, role: DIMA.key, place: 'Dimensional Farm', x: at.x, y: at.y });
  const w = game.world; w.actors = w.actors.filter(a => a.role !== DIMA.key);
  w.entry = { x: -9999, y: 1e9 };   // (no doormat to step on: only the card leads out)
  dimGlow(w);
}
function dimLeave(game) { exitHouse(game); dimGlow(game.world); game.toast('Back in Hearthvale', '#ffe9a8'); }
function dimGlow(w) {
  const p = w.player; w.flash = { t: 0, dur: 520, col: '#e8f6ff' };
  w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: DIMA.col }, { x: p.x, y: p.y, r: 18, t: -120, col: '#ffffff' });
  try { if (typeof fgoalChime === 'function') fgoalChime([523, 659, 784]); } catch (e) {}
}

// ---------------------------------------------------------------- its board, well and field
// A HUNDRED PLOTS ARE IN VIEW AT ONCE here, so what a field draws piece by piece in a town (home.js drawFarm) is kept as pictures: all the
// soil on one layer, touched only where a plot changes, and the sprouts of each stage swaying in DIM_SWAY steps, one picture a plot.
const DIM_SWAY = 24;
function dimSoilDraw(w) {
  const L = DIMA.soil || (DIMA.soil = { c: Object.assign(document.createElement('canvas'), { width: DIMF.land * T, height: DIMF.land * T }), st: {} }), cam = w.cam; if (!cam) return;
  const x0 = Math.max(0, Math.floor(cam.x - dimX(0)) - 1), y0 = Math.max(0, Math.floor(cam.y - dimY(0)) - 1), x1 = Math.min(L.c.width, Math.ceil(x0 + WVW + 4 + Math.min(0, cam.x - dimX(0)))), y1 = Math.min(L.c.height, Math.ceil(y0 + WVH + 4 + Math.min(0, cam.y - dimY(0))));
  if (x1 > x0 && y1 > y0) ctx.drawImage(L.c, x0, y0, x1 - x0, y1 - y0, dimX(0) + x0, dimY(0) + y0, x1 - x0, y1 - y0);
}
function dimSprouts() {
  if (DIMA.sprouts) return DIMA.sprouts;
  const c = document.createElement('canvas'); c.width = DIM_SWAY * 32; c.height = 4 * 40; const g = c.getContext('2d');
  for (let stage = 0; stage < 4; stage++) for (let f = 0; f < DIM_SWAY; f++) for (let j = 0; j < 4; j++) {
    const x = f * 32 + 16 - 8 + (j % 2) * 16, y = stage * 40 + 24 - 4 + Math.floor(j / 2) * 14, sway = Math.sin(f / DIM_SWAY * Math.PI * 2 + j) * 0.8, R = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(Math.round(a), b, w, h); };
    R('#2a7a1a', x, y - 2 - stage * 2, 1, 3 + stage * 2);
    R('#4ab83a', x - 2 + sway, y - 3 - stage * 2, 2, 1); R('#4ab83a', x + 1 + sway, y - 4 - stage * 2, 2, 1);
    if (stage >= 1) { R('#5ad04a', x - 3 + sway, y - 5 - stage, 3, 2); R('#5ad04a', x + 1 + sway, y - 6 - stage, 3, 2); }
    if (stage === 2) R('#ffffff', x - 1 + sway, y - 9 - stage, 3, 3);
  }
  return (DIMA.sprouts = c);
}
// a ripe crop's little star, drawn once at the screen's own sharpness
function dimGleam() {
  if (DIMA.gleam && DIMA.gleam.s === RES) return DIMA.gleam.c;
  const S = Math.max(2, Math.ceil(RES * ZOOM)) * 2, c = document.createElement('canvas'); c.width = c.height = 8 * S; const keep = ctx; ctx = c.getContext('2d');
  try { ctx.scale(S, S); gleam(4, 4, 3, '#fff6c8', 0.9); } finally { ctx = keep; }
  DIMA.gleam = { s: RES, c }; return c;
}
function dimPlotArt(c, i, P, pr, now, near) {
  const L = DIMA.soil, wet = P && P.crop && plotWet(P), v = !P ? 2 : wet ? 1 : 0, im = img(D.farmTiles);
  if (L && L.st[i] !== v && im && im.complete && im.naturalWidth) { const g = L.c.getContext('2d'), x = c.x - T - dimX(0), y = c.y - T - dimY(0); g.clearRect(x, y, 32, 32); g.drawImage(soilArt(im, c.x - T, c.y - T, v), x, y); L.st[i] = v; }
  if (!P || !P.crop) return;
  const C = CROPS[P.crop], k = plotProgress(P, pr), stage = k >= 1 ? 3 : Math.floor(k * 3), f = Math.floor(now / 600 / (Math.PI * 2) * DIM_SWAY) % DIM_SWAY;
  ctx.drawImage(dimSprouts(), f * 32, stage * 40, 32, 40, c.x - 16, c.y - 24, 32, 40);
  if (k >= 1) { if (ITEMS[P.crop]) iconCentered('items', itemIcon(P.crop), c.x, c.y + 1, 15); ctx.drawImage(dimGleam(), c.x + 6, c.y - 20 + Math.sin(now / 300 + i) * 2, 8, 8); }
  else if (!wet) waterDrop(c.x, c.y - 20 + Math.sin(now / 280 + i) * 1.5);
  // (a rare crop's time left, only on the plots around you: over a whole field of them the numbers hid the farm)
  const p = GAME.world.player;
  if (C.long && Math.abs(c.x - p.x) < 80 && Math.abs(c.y - p.y) < 60) {
    const night = P.crop === 'moonflower' && k >= 1 && typeof isNight === 'function' && isNight(pr);
    for (let q = 0; q < (night ? 4 : 2); q++) gleam(c.x - 10 + ((q * 13) % 22), c.y - 10 - (q % 2) * 8, night ? 3 : 2, C.col, 0.35 + 0.45 * Math.max(0, Math.sin(now / 900 + q * 2.1 + i)));
    if (k < 1 && near !== i) text(timeLeft((C.grow - plotGrown(P, pr)) / plotMul(P, pr)), c.x, c.y - 28, C.col, 7);
    else if (night && near !== i) text('Blooming: +1 tonight', c.x, c.y - 26, C.col, 7);
  }
}
function dimFieldArt(w, pr, F, now) {
  const b = dimAt(DIMA.board), v = dimAt(DIMA.well), f = { x: dimX(0) + DIMA.fountain[0], y: dimY(5) };
  drawFarmBoard(F, b.x, b.y);
  if (dimNearBoard(w)) text(`Enter: Farm Board${F.pts ? `  (${F.pts} point${F.pts > 1 ? 's' : ''} to spend!)` : ''}`, b.x, farmPromptY(w, b.x, b.y - 36), F.pts ? '#b8ff8a' : '#ffffff', 7);
  else if (dimNearWell(w)) { const c = dimNear(w, v) ? v : f; text(`Enter: fill the watering can (${F.water}/${canCap(pr)})`, c.x, farmPromptY(w, c.x, c === v ? c.y - 40 : c.y + 14), '#9fd8ff', 7); }
  // (six sprinklers a level, in the gaps between the plots of every other row)
  sprinklers(w, F, now, DIMA.spr || (DIMA.spr = [10, 33, 19, 42, 22].flatMap(y => [4, 10, 16, 30, 36, 42].map(x => [dimX(x) + 8, dimY(y) + 10]))));
}
{
  const hi = homeInteract;
  homeInteract = (game, w) => {
    if (!w || !w.dimFarm) return hi(game, w);
    if (dimGodNear(w)) { dimGodOpen(game); return true; }
    if (dimNearBoard(w)) { game.openMenu(farmMenu(DIM)); return true; }
    if (dimNearWell(w)) { const F = farmer(game.profile); F.water = canCap(game.profile); game.save(); game.toast(`Filled the watering can · ${F.water}/${F.water}`, '#9fd8ff'); return true; }
    const i = nearPlot(w); if (i >= 0) { plotInteract(game, i); return true; }
    return false;
  };
}

;
// ==== js/omegaranked.js ====
'use strict';
// OMEGAKINGX IN THE RANKED ARENA (2026-12-25, the user: "OmegakingX can also show up in ranked fights, every 2 to 3 fights he shows up game
// isnt over until he loses even if you beat the opponent").
//   WHEN      every 2nd or 3rd ranked fight (pvp.omgN counts down), a few seconds into round 1 or 2; at once if the rival falls first.
//             The Crown Seal keeps him away here too.
//   HOW       the same arrival as in the world (martialgod.js): the omen, the fall, three waves of pressure, Layer Ki, the Ki Bomb drawn in.
//             He is on nobody's side (a team of his own): all three can hit each other, and he and the rival choose whom they go for.
//   ROUNDS    a round is only yours when the rival AND he are down. He keeps his wounds into the next round and powers up again there,
//             until he has fallen once: then he is gone for this match. If you fall, the round is lost, as always.
//   NO STANDOFF  ranked blows land for 5%, so his wounds stay open, he has no Barrier that comes back, and after OMR.calm of a round his
//             blows and the ones he takes grow heavier together (omrHeavy)
//   REWARD    as in the world (omgPaid): 100 summon coins, 10 R coins, his card the first time, a win toward the seal.
// The state is game.arena.omr, kept apart from game.omg (the world's visit).
const OMR = { gap: [2, 3], at: [6000, 12000], swap: [4500, 8000], me: 0.6, team: 2, over: 5200, calm: 60000, step: 30000, more: 0.5, most: 6 };
const omrOf = game => (game && game.arena && game.arena.ranked && game.arena.omr) || null;
const omrBody = (O, w) => (O && w ? w.actors.find(a => a.omg === O.id && !a.remove) || null : null);
// is he part of this match, and not beaten yet?
const omrStands = O => !!O && O.due && O.phase !== 'over';
// one number per match: is this the fight he comes to?
function omrBegin(game) {
  const A = game.arena, P = pvpOf(game.profile), O = A.omr = { id: 'omr' + Date.now(), phase: 'wait', t: 0, hit: {}, due: false };
  Object.defineProperty(O, 'world', { enumerable: false, writable: true, value: null });
  if (P.omgN == null) P.omgN = randi(OMR.gap[0], OMR.gap[1]);
  P.omgN = Math.max(0, P.omgN - 1); O.due = P.omgN === 0 && !omgSealed(game.profile);
  O.round = randi(1, 2); O.at = rand(OMR.at[0], OMR.at[1]); return O;
}
// he drops in: a new body in this round's world (the first time from the sky, later at his spot, with the wounds he had)
function omrEnter(game, w, O, again) {
  const p = w.player, pr = game.profile, at = omgSpot(w, p, 74), P = O.P || (O.P = omgProfile(pr)), a = makePlayerActor(P, 1, at.x, at.y);
  omgMirror(a, pr, p); a.passives.barrier = 0; a.shield = 0; O.lv = pr.lv || 1; if (O.hp > 0) a.hp = Math.min(a.maxHp, O.hp);
  Object.assign(a, { omg: O.id, team: OMR.team, coop2: true, pvp: 2, marker: OMG.col, label: OMG.name, z: again ? 0 : OMG.fallZ, vz: 0, invuln: 1e9, dir: 2, layerCd: 1e9, chiLv: 1, kiPower: OMG.kiPower, driving: null });
  O.world = w; O.land = { x: at.x, y: at.y }; O.brain = O.flow = O.foe = O.bombFx = null; O.rings = []; w.actors.push(a);
  if (again) { O.phase = 'fight'; O.wave = 3; omgAgain(O, a); w.rings.push({ x: at.x, y: at.y, r: 24, t: 0, col: OMG.col }); return a; }
  O.phase = 'fall'; O.t = 0; pvpOf(pr).omgN = randi(OMR.gap[0], OMR.gap[1]); game.save();
  if (typeof invSound === 'function') invSound('arrive');
  game.toast(`${OMG.short} joins the match: it isn't over until he falls`, OMG.col); omgSay(O, 'So this is where you were. Show me how far you have come.');
  return a;
}
// no duel flags here: in the arena a fighter really falls
const omrFree = w => { for (const h of w.actors) if (h.kind === 'player' && h.duelId) { h.duelLive = false; h.duelId = null; } };
// one frame of him while a round is being fought
function omrStep(game, w, A, dt) {
  const O = A.omr || omrBegin(game), p = w.player, rival = w.p2; dt = Math.min(dt, 60);
  if (O.say) O.say.t += dt;
  if (!O.due) return;
  let a = omrBody(O, w);
  if (O.phase === 'over') { O.t += dt; if (a) { a.alpha = clamp(1 - (O.t - 1400) / 1400, 0, 1); a.vx = a.vy = 0; if (O.t > 2900) w.actors = w.actors.filter(x => x !== a); } return; }
  if (p.dead) return;
  if (O.phase === 'wait') {
    if (A.round < O.round) { if (!rival.dead) return; if (A.wins[0] < 1) return; }
    if (!(A.banner && A.banner.str.startsWith('Round'))) O.t += dt;
    if (O.t < O.at && !rival.dead) return;
    O.phase = 'omen'; O.t = 0; if (typeof invSound === 'function') invSound('drone'); game.toast('The air grows heavy. Someone is coming for you', OMG.col); return;
  }
  if (O.phase === 'omen') { if ((O.t += dt) >= OMG.omen) omrEnter(game, w, O, false); return; }
  // (a new round: the court is built anew, and he comes back to it)
  if (O.world !== w || !a) { if (A.banner && A.banner.str.startsWith('Round')) return; a = omrEnter(game, w, O, true); }
  if (a.dead || a.hp <= 0) { omrFell(game, w, O, a); return; }
  // (his wounds stay: ranked blows land for so little that his own healing would outrun them, and the match could never end)
  a.hp = O.hp = O.hp > 0 ? Math.min(O.hp, a.hp) : a.hp; O.t += dt;
  if (O.phase === 'fall') {
    const k = Math.min(1, O.t / OMG.fall), e = 1 - Math.pow(1 - k, 2); Object.assign(a, { z: Math.round(OMG.fallZ * (1 - e)), vz: 0, x: O.land.x, y: O.land.y, vx: 0, vy: 0, invuln: 1e9 });
    if (k >= 1) { a.z = 0; O.phase = 'rite'; O.t = 0; O.wave = 0; w.shake = Math.max(w.shake || 0, 2); w.rings.push({ x: a.x, y: a.y, r: 40, t: 0, col: OMG.col }); if (typeof invSound === 'function') invSound('land'); game.toast('Nothing can hurt him yet. Raise your guard against the waves', OMG.col); }
    return;
  }
  if (O.phase === 'rite') {
    // (his line is said once, in the strip under his panel, without the message the world shows as well)
    const first = !O.told; O.told = 1; omgRite(game, w, O, a, p, dt); if (O.phase !== 'fight') O.told = first ? 0 : 1; else if (first) omgSay(O, 'I have regressed so many times I lost count. Will this be the day I fall?');
    // (the waves press the rival as well: nobody has him for a friend)
    for (const R of O.rings || []) if (!rival.dead && !R.done.has(rival) && Math.hypot(rival.x - R.x, rival.y - R.y) <= R.t / 1000 * OMG.waveSpd) { R.done.add(rival); omgPress(w, rival); }
    omrFree(w);
  }
}
function omrFell(game, w, O, a) {
  O.phase = 'over'; O.t = 0; O.how = 'won'; O.hp = 0; if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
  Object.assign(a, { chiT: 0, kiSurge: false, cannonCharge: null });
  for (const h of [w.player, w.p2]) if (h.status) { if (h.status.pressure > 0) h.hushT = 0; for (const k of ['pressure', 'silence']) delete h.status[k]; }
  if (O.hit.h) O.got = omgPaid(game);
  omgSay(O, omgWinsOf(game.profile) >= OMG.keyWins ? 'Ten times. Keep my seal. Use it if you ever want peace.' : 'So this is how it feels. Until next time.');
  if (!w.p2.dead) game.arena.banner = { str: 'HE HAS FALLEN', sub: `Now beat ${arenaName(1)}`, t: 1800, t0: 1800 };
  game.save();
}
// who has lost this round, if it is over (main.js updateArenaScene): the hunter, or the rival once OmegaKingX is down too
function omrLoser(game, w, A, dt) {
  const p = w.player, q = w.p2; if (!A.ranked) return [p, q].find(a => a.dead);
  try { omrStep(game, w, A, dt); } catch (e) { console.warn('omega ranked', e); if (A.omr) { A.omr.due = false; const a = omrBody(A.omr, w); if (a) w.actors = w.actors.filter(x => x !== a); omrFree(w); } }
  if (p.dead) return p; if (!q.dead) return undefined;
  const O = A.omr; if (!omrStands(O) || (O.phase === 'wait' && A.round < O.round && A.wins[0] < 1)) return q;
  if (O.downRound !== A.round) { O.downRound = A.round; A.banner = { str: `${arenaName(1)} is down`, sub: `It isn't over until ${OMG.short} falls`, t: 2200, t0: 2200 }; }
  return undefined;
}
// who strikes the winner's pose: the rival, or him if he alone is left standing
const omrPose = (game, w, winner) => { const O = omrOf(game), a = omrBody(O, w); return winner.dead && omrStands(O) && a && !a.dead ? a : winner; };
// the camera holds you and the rival, or you and him once the rival is down
const omrSeen = (game, w) => { const O = omrOf(game), a = w.p2.dead && omrStands(O) ? omrBody(O, w) : null; return a || w.p2; };
// whom he and the rival go for: chosen again every few seconds
function omrPick(o, key, me, other, now) {
  if (!other || other.dead) return me; if (me.dead) return other;
  if (!(now < (o[key + 'At'] || 0))) { o[key + 'At'] = now + rand(OMR.swap[0], OMR.swap[1]); o[key] = Math.random() < OMR.me ? 0 : 1; }
  return o[key] ? other : me;
}
// (the rival's choice; he is no target while nothing can hurt him)
function omrFoe(game, w, a) { const O = omrOf(game), him = O && O.phase === 'fight' ? omrBody(O, w) : null; return a === w.p2 && him ? omrPick(O, 'rv', w.player, him, performance.now()) : w.player; }
function omrInput(game, w, a, dt) {
  const A = game.arena, O = omrOf(game); if (!O || O.phase !== 'fight' || A.state !== 'fight' || a.dead || w.player.dead) return NO_INPUT;
  const p = omrPick(O, 'foe', w.player, w.p2, performance.now()), d = Math.hypot(p.x - a.x, p.y - a.y);
  if (O.was !== p) { O.was = p; if (O.brain) { O.brain.was = p.state; O.brain.act = null; O.brain.clearAt = 0; } }
  const still = Math.hypot(a.x - (a.omgX ?? a.x), a.y - (a.omgY ?? a.y)) < 0.05 * dt / 16 && a.state === 'free'; a.omgX = a.x; a.omgY = a.y; a.omgStuck = d > 60 && still ? (a.omgStuck || 0) + dt : 0;
  const B = O.brain;
  if (a.omgStuck > 500 || (B && !omkClear(w, a, p, B))) if (a.state === 'free' || !B) { if (B) B.t += dt; const q = invPathDir(w, a, p, O); return { mx: q.x, my: q.y, atk: false, spell: [false, false, false], fusion: false }; }
  return omgThink(w, a, p, O, dt);
}
{ const base = omgInput; omgInput = (w, a, dt) => { const G = window.GAME, O = omrOf(G); return O && a.omg === O.id ? omrInput(G, w, a, dt) : base(w, a, dt); }; }
const omrHeavy = O => (O.phase === 'fight' ? Math.min(OMR.most, 1 + Math.floor(Math.max(0, O.t - OMR.calm + OMR.step) / OMR.step) * OMR.more) : 1);
// (your own blow on him: the win is yours to be paid for)
{ const base = dealDamage; dealDamage = (world, att, def, opts) => {
  const O = def && att && (def.omg || att.omg) ? omrOf(window.GAME) : null; if (!O || (O.id !== def.omg && O.id !== att.omg)) return base(world, att, def, opts);
  const hv = opts && !opts.reflected ? omrHeavy(O) : 1; if (hv > 1) opts = { ...opts, base: opts.base * hv }; if (!def.omg) return base(world, att, def, opts);
  const h0 = def.hp, r = base(world, att, def, opts), by = att.kind === 'player' ? att : att.owner; if (by && by === world.player && def.hp < h0) O.hit.h = 1; return r;
}; }
// the results: what beating him paid
{ const base = finishRanked; finishRanked = (game, won) => {
  const O = omrOf(game), done = game.arena && game.arena.resolved; base(game, won);
  const m = game.menu; if (!done && O && O.got && m && m.type === 'pvpres') m.rewards.push(`${OMG.short} beaten: ${O.got.join(' · ')}`);
}; }
// his panel between the two fighters' own, and his words under it
function omrDraw(game, w, now) {
  const O = omrOf(game); if (!O || !O.due || O.phase === 'wait' || O.phase === 'omen') return;
  const a = omrBody(O, w), x = VW / 2, W = 236, y = 5;
  if (O.phase !== 'over' || O.t < OMR.over) {
    ctx.fillStyle = 'rgba(16,10,4,0.88)'; rrect(ctx, x - W / 2, y, W, 38, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - W / 2 + 0.4, y + 0.4, W - 0.8, 37.2, 4); ctx.stroke();
    if (O.phase === 'over') { text('THE MARTIAL GOD HAS FALLEN', x, y + 12, OMG.col, 9); text(O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win', x, y + 27, '#fff4d8', Math.min(7.5, 7.5 * (W - 12) / Math.max(1, textW(O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win', 7.5)))); }
    else {
      const k = a ? clamp(a.hp / Math.max(1, a.maxHp), 0, 1) : 1, safe = O.phase !== 'fight';
      text(OMG.name, x - W / 2 + 7, y + 9, OMG.col, 7.5, 'left'); text(`${Math.round(100 * k)}%`, x + W / 2 - 7, y + 9, '#f0e0b8', 7.5, 'right');
      ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - W / 2 + 7, y + 17, W - 14, 5); ctx.fillStyle = safe ? '#9a9a9a' : '#e8a83a'; ctx.fillRect(x - W / 2 + 7, y + 17, Math.round((W - 14) * k), 5);
      text(O.phase === 'fall' ? 'HE IS COMING' : safe ? 'INVINCIBLE · he is gathering power' : omrHeavy(O) > 1 ? `Every blow lands harder: ×${omrHeavy(O)}` : 'The match ends only when he falls', x, y + 30, safe && Math.sin(now / 300) > 0 ? '#ffffff' : '#ffe9a8', 7.5);
    }
  }
  if (O.say && O.say.t < 5200) {
    const t = O.say.t, al = Math.min(1, t / 300, (5200 - t) / 500), wd = Math.min(VW - 40, Math.max(180, textW(O.say.s, 8) + 24)); ctx.save(); ctx.globalAlpha = Math.max(0, al);
    ctx.fillStyle = 'rgba(16,10,4,0.92)'; rrect(ctx, x - wd / 2, y + 50, wd, 17, 4); ctx.fill(); text(O.say.s, x, y + 58.5, '#fff4d8', 8); ctx.restore();
  }
}

;
// ==== js/smartrival.js ====
'use strict';
// SMART RIVALS (2026-12-27, the user: "after D rank Npc have smart card picker they chose card at ranom they belive will win them the game,
// the npc in rank progressivly become higher in stats and smartness"). Ranked Arena only, from C rank (league 3, 300 RP) up; F, E and D
// rivals stay as rankladder.js makes them. Invasions, the Shadow Self and training use the old arena thinking.
//   PICKER    a rival owns a pile of cards of its rank (SR.pool). It lays out many sets (3 spells, 5 for their passives, 2 fused), works out how
//             a fight with YOUR hero would go with each (srScore: how fast it falls, how fast you do) and takes one at random from its best few.
//             More sets tried and fewer left to choose from as the rank rises.
//   UNDERDOG  (the user: "if npc knows it will lose do to player having high stats it will equip card accordingly") when even its best set would
//             lose to your numbers (score under SR.under), it adds survival cards to the pile, tries three times as many sets and takes the best:
//             shields, healing, dodging, thorns and slows count by percent, so they answer high stats (srPick, sr.dog).
//   CASTING   it casts what is ready, paid for, in reach and useful now (srUse), not a random key; a low rank still slips (err).
//   ROUNDS    from A rank, after a lost round, it looks at what hurt it and lays out a new set from the same pile (srRound).
//   STATS     health and attack grow with the rank (more: +4% at C to +30% at SSS+, half of it for attack; the POWER on the VS screen counts it);
//             gear quality rises every rank, a set of 2 / 4 / 6 pieces from B / S / SSS, chosen by the same score.
//   CHAIN     (the user: "all npc after C has the chain level card") The Unbroken Chain is in its level slot, its level rising with the rank (chain):
//             two blows, a launcher, blows in the air, the slam (invcards.js; there the combo now works on a hero in ranked, for you as well).
//             As for you, mages and archers have no blows to chain. Its key 4 spell rests in the arena for both.
//   FAIR      it sees what you do late (react, in ms: never under 200) and never reads your keys. NO WALLS: ranked blows land for 5% but a
//             shield or a heal counts in full, so a rival has no Barrier (as OmegaKingX, omegaranked.js) and SR.heals heals or shields a round, one more as an underdog.
const SR = {
  from: 3, swap: 5, heals: 2,
  react: [420, 370, 330, 290, 260, 230, 200], err: [0.35, 0.25, 0.17, 0.11, 0.06, 0.03, 0], think: [420, 360, 300, 250, 210, 180, 150],
  tries: [8, 14, 24, 40, 70, 120, 200], best: [4, 4, 3, 3, 3, 2, 2], pool: [16, 17, 18, 20, 22, 24, 26], up: [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0],
  more: [0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3], q: [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 3]], set: [0, 2, 2, 4, 4, 6, 6],
  land: { bolt: 0.6, nova: 0.7, pillar: 0.55, summon: 0.5, rain: 0.45, dash: 0.6, beam: 0.5, quake: 0.5 },
  chain: [1, 1, 2, 2, 3, 4, 5], link: [0, 0, 4, 5, 6, 7, 8], chainHit: [0.12, 0.16, 0.22, 0.3, 0.4, 0.55, 0.75], hit: [0.12, 0.14, 0.17, 0.2, 0.25, 0.3, 0.38], tempo: 1.25,
  under: -0.15, dogSup: [['shield', 5], ['guard', 5], ['dodge', 5], ['heal', 3]], dogSig: ['hide', 'evade', 'thorns', 'vamp', 'barrier', 'frost', 'last'],
  sup: ['shield', 'guard', 'power', 'fury', 'crit', 'dodge', 'heal', 'speed'],
};
const srI = L => clamp(L - SR.from, 0, 6), srOf = game => { const R = game && game.arena && game.arena.ranked; return R && R.sr ? R.sr : null; };
const srSup = c => (!c.fusion && SPECIES[c.sp].spell && SPECIES[c.sp].spell.sup) || null;
// ---------- the pile of cards it owns
function srPool(L, cls, X) {   // (X: a season's own rival, rankseason.js: its style's cards come first)
  const i = srI(L), up = () => clamp(L + (Math.random() < SR.up[i] ? 1 : 0), 0, 9), ids = SPECIES_IDS.filter(id => !SPECIES[id].own), out = [];   // (own: a hero's own card, no one else's)
  if (CLASSES[cls].chef) for (const sp of CHEF_CARDS) out.push(makeCard(sp, up()));
  if (X) for (const id of rsMix(rsIds(X), Math.random).slice(0, 8)) { const k = ids.indexOf(id); if (k >= 0) { ids.splice(k, 1); out.push(makeCard(id, up())); } }
  while (out.length < SR.pool[i] && ids.length) out.push(makeCard(ids.splice(randi(0, ids.length - 1), 1)[0], up()));
  const kinds = SR.sup.slice(); for (let n = 0; n < 5; n++) { const own = X && X.style.sup ? kinds.findIndex(q => X.style.sup.includes(q)) : -1, k = kinds.splice(own >= 0 ? own : randi(0, kinds.length - 1), 1)[0]; out.push(makeCard(`sup_${k}${k === 'heal' ? randi(0, 3) : randi(Math.min(2, i), Math.min(8, 2 + i))}`, up())); }
  return out;
}
// ---------- how a fight would go. A: a fighter's worked-out numbers; ranked blows land for 5%, cooldowns run three times as long
const srMit = (S, P) => 100 / (100 + (S.def || 0) * 4) * (1 - Math.min(70, P.hide || 0) / 100) * (1 - Math.min(45, P.evade || 0) / 100);
function srSide(S, P, spells, rival) {
  const q = { ...P }; let spell = 0, heal = 0, crack = 0, more = 0; if (rival) { q.barrier = 0; S = { ...S, hp: S.hp * rival, atk: S.atk * (1 + rival) / 2 }; }
  const amp = (1 + S.atk / 40) * (1 + (S.spellAmp || 0) / 100);
  for (const s of spells) {
    if (!s) continue; const secs = s.cd / 1000 / RANKED_RULES.cdRate;
    if (s.sup) { const v = supportAt(s.sup, s.tier).v; if (s.sup.k) q[s.sup.k] = (q[s.sup.k] || 0) + v * Math.min(1, s.sup.secs / secs); else if (s.sup.now === 'hp' || s.sup.now === 'shield') { if (rival) more += v / 100 * SR.heals * 0.8; else heal += v / 100 * S.hp / Math.max(secs, 25) * 0.8; } continue; }
    const n = s.arch === 'rain' ? s.count : s.arch === 'bolt' ? Math.sqrt(s.count || 1) : 1; spell += s.power * n * amp * (SR.land[s.arch] || 0.5) / secs; if (s.el === 'earth' && s.status) crack = 1;
  }
  const mul = (1 + (q.brutal || 0) / 100 + (q.last || 0) / 400) * (1 + Math.min(75, (S.crit || 0) + (q.crit || 0)) / 100), melee = S.atk * 0.8 * (1 + (q.frenzy || 0) / 100);
  return { melee: melee * mul, spell: spell * mul, dot: melee * (q.venom || 0) / 100, crack, heal: heal + ((q.regen || 0) / 100 + (q.barrier || 0) / 100 / 8 * 0.6) * S.hp, vamp: (q.vamp || 0) / 100, thorns: (q.thorns || 0) / 100, mit: srMit(S, q), hp: S.hp * (1 + Math.min(1, more)) };
}
// (what Thorns can take from a hero in a second: combat.js THORN)
const srThorn = (v, S) => Math.min(v, S.hp * THORN.sec);
// seen: what really hurt it in the round before (melee and spells as shares), used in place of the guess
function srScore(A, B, seen) {
  const d = RANKED_RULES.dmg, bAll = B.melee + B.spell, bm = seen ? bAll * seen.melee : B.melee;
  const out = ((A.melee + A.spell) * (A.crack ? 1.12 : 1) * B.mit + A.dot * Math.sqrt(B.mit)) * d + srThorn(bm * A.thorns * 0.6 * d, B), inn = ((bAll) * A.mit + B.dot) * d + srThorn(A.melee * B.thorns * 0.6 * d, A);
  const kill = B.hp / Math.max(out * 0.2, out - B.heal - inn * B.vamp), fall = A.hp / Math.max(inn * 0.2, inn - A.heal - out * A.vamp);
  SR.last = Math.log(fall / kill); return SR.last - (SR.tempo - 1) * Math.log(Math.max(1, kill / 40));   // (tempo: a set that takes for ever to win is worth less; last: without it, for the underdog's sum)
}
const srStats = (pr, rival) => { const S = profileStats(pr); return srSide(S, S.passives || {}, S.spells || [], rival); };
// one card that heals or shields in a set, no more
const srOne = L => { let had = false; return L.filter(c => { if (!srSup(c).now) return true; if (had) return false; had = true; return true; }); };
// ---------- the picker. sr: { L, pool, base }; not: a set it must not take again
function srPick(sr, p2, foe, seen, not) {
  const i = srI(sr.L), keep = { deck: p2.deck, spells: p2.spells, fusion: p2.fusion }; p2.deck = []; p2.spells = [null, null, null]; p2.fusion = null;
  const S = profileStats(p2); Object.assign(p2, keep);
  const sets = [];
  const lay = (atk, sup, tries) => { for (let n = 0; n < tries; n++) {
    const L1 = atk.slice().sort(() => Math.random() - 0.5), k = Math.random(), s = k < 0.4 ? 0 : k < 0.85 ? 1 : 2, H = srOne(sup.slice().sort(() => Math.random() - 0.5)), keys = H.slice(0, s).concat(L1.splice(0, 3 - s));
    if (not && keys.every(c => not.includes(c.uid))) continue;
    const rest = L1.slice(0, 5), two = L1.slice(5, 7), P = sumPassives([...keys, ...rest, ...two].flatMap(cardPassives)); for (const id in S.passives) P[id] = Math.min(PASSIVES[id].cap, (P[id] || 0) + S.passives[id]);
    sets.push({ keys, rest, two, v: srScore(srSide(S, P, keys.map(cardSpell), 1 + SR.more[i]), foe, seen) + (sr.cast ? rsLean(sr.cast, keys) : 0), raw: SR.last });
  } sets.sort((a, b) => b.v - a.v); };
  lay(sr.pool.filter(c => !srSup(c)), sr.pool.filter(srSup), SR.tries[i]); sr.dog = !!sets.length && Math.max(...sets.map(s => s.raw)) < SR.under;
  if (sr.dog) {   // it can see it would lose: the survival cards come out
    if (!sr.dogPool) {
      const has = new Set(sr.pool.map(c => c.sp)), ids = SPECIES_IDS.filter(id => !SPECIES[id].own && !has.has(id) && SR.dogSig.includes(SPECIES[id].sig)).sort(() => Math.random() - 0.5).slice(0, 4 + i);
      sr.dogPool = [...SR.dogSup.map(([k, n]) => makeCard(`sup_${k}${n}`, sr.L)), ...ids.map(id => makeCard(id, sr.L))];
    }
    const all = [...sr.pool, ...sr.dogPool]; lay(all.filter(c => !srSup(c)), all.filter(srSup), SR.tries[i] * 3); return sets[0];
  }
  const T = sets.slice(0, SR.best[i]); return T[randi(0, T.length - 1)] || null;
}
// (own: Regret and the like are handed their own E card on key 1 whenever their stats are worked out without it, which pushed out a picked card; so it is among the cards, of the rank, and the picks stay)
function srTake(p2, X) {
  const mine = Object.keys(SPECIES).find(id => SPECIES[id].own && SPECIES[id].own === CLASSES[p2.cls].name), own = mine && (p2.srOwn || (p2.srOwn = makeCard(mine, clamp(p2.srL || SR.from, 0, 9))));
  const fz = fuseCards(X.two), lv = p2.cards.find(c => c.hl); p2.cards = [...X.keys, ...X.rest, ...X.two, fz]; if (lv) p2.cards.push(lv); if (own) p2.cards.push(own); p2.deck = [...X.keys, ...X.rest, ...X.two].map(c => c.uid); p2.spells = X.keys.map(c => c.uid); p2.fusion = fz.uid;
}
// ---------- its gear: better made every rank, and from B rank pieces of one set
// (and "and gears": an underdog, sr.dog, wears pieces one quality better and two more of its set; the set is chosen again with every new set of cards)
function srGear(p2, sr, foe, seen) {
  const i = srI(sr.L), dog = sr.dog ? 1 : 0, need = Math.min(6, SR.set[i] + dog * 2), worn = GEAR_SLOTS.map(s => p2.gear.find(g => g.uid === p2.eq[s])).filter(Boolean), was = sr.gset;
  if (sr.q == null || dog > sr.q) {
    for (const g of worn) { const q = Math.min(3, Math.max(g.q || 0, randi(SR.q[i][0], SR.q[i][1]) + dog)), k = GEAR_QUALITY[q].mul / GEAR_QUALITY[g.q || 0].mul; g.q = q; if (k > 1) for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k); delete g.set; }
    sr.q = dog;
  }
  if (!need) return false; let best = null;
  for (const id in GEAR_SETS) { worn.forEach((g, n) => { if (n < need) g.set = id; else delete g.set; }); const v = srScore(srStats(p2, 1 + SR.more[i]), foe, seen) + Math.random() * 0.1; if (!best || v > best.v) best = { id, v }; }
  worn.forEach((g, n) => { if (n < need) g.set = best.id; }); sr.gset = best.id; return !!was && was !== best.id;
}
// ---------- The Unbroken Chain in its level slot
function srChain(p2, sr) {
  const c = makeHollowCard('chain'); c.hl.lv = SR.chain[srI(sr.L)]; c.tier = hsoulTier(c.hl.lv); p2.cards.push(c); p2.lvSlot = c.uid; p2.srWall = true; sr.chain = c.hl.lv;
}
{
  const lv = ivChainLv, tick = ivChainTick;
  ivChainLv = a => { const w = window.GAME && GAME.world, sr = w && a && a === w.p2 ? srOf(GAME) : null; return sr ? (sr.chain ? lvEff(sr.chain) : 0) : lv(a); };
  ivChainTick = (w, dt) => { tick(w, dt); if (w.p2 && srOf(window.GAME) && GAME.world === w) tick({ player: w.p2, particles: w.particles }, dt); };
}
{
  const mr = makeRival;
  makeRival = pr => {
    const R = mr(pr), L = R.league; if (L < SR.from) return R;
    try {
      const foe = srStats(pr), sr = R.sr = { L, pool: srPool(L, R.p2.cls, R.cast), cast: R.cast, won: 0, hurt: { melee: 0, spell: 0 } }; R.p2.srL = L; srChain(R.p2, sr); srGear(R.p2, sr, foe);
      const X = srPick(sr, R.p2, foe); if (X) { srTake(R.p2, X); sr.keys = X.keys.map(c => c.uid); srGear(R.p2, sr, foe); } R.power = Math.round(powerOf(R.p2) * (1 + SR.more[srI(L)] * 0.75));
    } catch (e) { console.warn('smart rival', e); delete R.sr; }
    return R;
  };
}
// ---------- between rounds (A rank up): it lost, so it answers what beat it
function srRound(game) {
  const A = game.arena, R = A && A.ranked, sr = srOf(game); if (!sr) return; A.srNote = null;
  const lost = A.wins[0] > sr.won; sr.won = A.wins[0]; const H = sr.hurt, all = H.melee + H.spell; sr.hurt = { melee: 0, spell: 0 };
  if (!lost || sr.L < SR.swap || A.round < 2) return;
  const old = sr.keys || [], foe = srStats(game.profile), seen = all > 0 ? { melee: H.melee / all } : null, X = srPick(sr, R.p2, foe, seen, old); if (!X) return;
  srTake(R.p2, X); sr.keys = X.keys.map(c => c.uid); const gear = srGear(R.p2, sr, foe, seen), fresh = X.keys.filter(c => !old.includes(c.uid));
  if (fresh.length) A.srNote = `${R.p2.look.name} changed cards${gear ? ' and gear' : ''}: ${fresh.map(cardName).join(', ')}`;
}
{ const ma = makeArena; makeArena = (game, a, b, cpu) => { if (game.arena && game.arena.ranked) srRound(game); const w = ma(game, a, b, cpu);
  if (b && b.srWall) { const p = w.p2, k = 1 + SR.more[srI(leagueOf(pvpOf(game.profile).rp))]; p.passives.barrier = 0; p.maxHp = p.hp = Math.round(p.maxHp * k); p.atk = Math.round(p.atk * (1 + k) / 2 * 10) / 10; } return w; }; }
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const sr = def && world.p2 === def && world.arena ? srOf(window.GAME) : null, h = sr ? def.hp : 0, r = dd(world, att, def, opts);
    if (sr && att === world.player && def.hp < h) sr.hurt[opts.spell ? 'spell' : 'melee'] += h - def.hp; return r;
  };
}
// ---------- its thinking in the fight
// is this spell worth casting now? 0: no. d: how far you are, ax / side: along and across the way it would face
function srUse(me, foe, sp, d, dx, dy, st, dog) {
  const hp = me.hp / me.maxHp, on = k => (me.sup || []).some(b => b.k === k && b.t > 1500);
  if (sp.sup) {
    const S = sp.sup, left = (me.srHeals || 0) < SR.heals + (dog ? 1 : 0); if (S.now === 'hp') return hp < 0.55 && left ? 3 - hp : 0;
    if (S.now === 'shield') return left && hp < 0.85 && !(me.shield > me.maxHp * 0.08) && d < 130 ? 1.6 : 0; if (S.now) return 0;
    if (on(S.k)) return 0; if (S.k === 'swift') return d > 90 ? 0.8 : 0; if (S.k === 'hide' || S.k === 'evade') return d < 90 ? 1.2 : 0; return d < 100 ? 1.4 : 0;
  }
  const along = Math.max(Math.abs(dx), Math.abs(dy)), side = Math.min(Math.abs(dx), Math.abs(dy)), open = st === 'attack' || st === 'cast' || st === 'hurt', late = open ? 1.5 : 1, p = sp.power / (me.srTop || sp.power);
  switch (sp.arch) {
    case 'nova': return d < (sp.radius || 40) + 6 ? (1 + p) * late : 0;
    case 'dash': return along < 95 && side < 16 ? (0.9 + p) * late : 0;
    case 'beam': return along < 160 && side < 17 ? (0.8 + p) * late : 0;
    case 'quake': return along < 108 && side < 17 ? (0.8 + p) * late : 0;
    case 'bolt': return d < 150 ? (0.6 + p) * late : 0;
    default: return d < 160 ? (0.5 + p) * (open ? 1.8 : 0.9) : 0;   // (pillar, summon, rain: they land a moment later, so best while you are busy)
  }
}
{
  const ci = cpuInput;
  cpuInput = (w, me, foe, dt) => {
    const sr = w && me === w.p2 ? srOf(window.GAME) : null; if (!sr || !foe) return ci(w, me, foe, dt);
    // what it sees: you, as you were a moment ago
    const i = srI(sr.L), B = me.sr || (me.sr = { t: 0, seen: [], next: 0, hold: 0 }), H = B.seen; B.t += dt;
    if (B.foe !== foe) { B.foe = foe; H.length = 0; } if (!H.length || H[H.length - 1].s !== foe.state) H.push({ t: B.t, s: foe.state });
    while (H.length > 1 && H[1].t <= B.t - SR.react[i]) H.shift();
    const st = H[0].t <= B.t - SR.react[i] ? H[0].s : 'free', eye = Object.create(foe, { state: { value: st } }), inp = ci(w, me, eye, dt), up = me.transcend > 0;
    inp.spell = [false, false, false]; if (up) return inp;
    const ready = [0, 1, 2].filter(k => me.spells[k] && !(me.cds[k] > 0) && me.mp >= me.spells[k].mp); if (inp.layer && i >= 2 && !ready.length) inp.layer = false;
    if (me.srTop == null) me.srTop = Math.max(1, ...me.spells.map(s => (s && !s.sup ? s.power : 0)));
    const dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy);
    // mid-string: keep the blows coming to the slam, no spell in between
    // (a spell thrown out of a long combo lands up to three times as hard, so from A rank a string of SR.link blows ends in one when it can)
    const combo = me.state === 'attack' && me.hitLanded, long = combo && i >= 2 && (me.combo || 0) >= SR.link[i];
    if (me.ivUp && !(long && ready.some(k => !me.spells[k].sup))) { inp.dash = inp.block = inp.layer = false; inp.atk = d < 46 && Math.random() < SR.chainHit[i]; return inp; }
    if (me.state !== 'free' && !combo) return inp;
    if (d < 36 && st !== 'down' && !inp.block && !inp.dash && Math.random() < SR.hit[i]) inp.atk = true;   // it presses its attack, harder every rank
    if ((B.t < B.next && !long) || !ready.length || foe.dead) return inp; if (combo && i >= 2 && !long && !ready.some(k => me.spells[k].sup)) return inp; B.next = B.t + SR.think[i] * rand(0.8, 1.2); let pickK = -1;
    if (Math.random() < SR.err[i]) { if (d < 170 && Math.random() < 0.3) pickK = ready[randi(0, ready.length - 1)]; }   // a slip: any key, whether it helps or not, or a chance let go
    else {
      if (foe.invuln > 0 || st === 'dashing' || st === 'down') { if (!ready.some(k => me.spells[k].sup)) return inp; }
      let top = 0; for (const k of ready) {
        const sp = me.spells[k]; let v = srUse(me, foe, sp, d, dx, dy, st, sr.dog); if (!sp.sup && (foe.invuln > 0 || st === 'dashing' || st === 'down')) v = 0; if (v && !sp.sup && combo) v *= 2;
        // from A rank it keeps its strongest spell for an opening, though never for long
        if (v && i >= 2 && !sp.sup && sp.power >= me.srTop && !combo && st !== 'attack' && st !== 'cast' && st !== 'hurt') { if (!B.hold) B.hold = B.t; if (B.t - B.hold < 2000) v = 0; }
        if (v > top) { top = v; pickK = k; }
      }
    }
    if (pickK < 0) return inp;
    const sp = me.spells[pickK]; inp.spell[pickK] = true; inp.block = inp.dash = inp.atk = false; if (sp.power >= me.srTop) B.hold = 0; if (sp.sup && sp.sup.now) me.srHeals = (me.srHeals || 0) + 1;
    if (Math.abs(dx) >= Math.abs(dy)) { inp.mx = Math.sign(dx) || 1; inp.my = 0; } else { inp.mx = 0; inp.my = Math.sign(dy); }
    return inp;
  };
}
// ---------- the VS screen shows the three spells the rival chose
const SRV = { w: 40, h: 56, gap: 6, y: 60 };
{
  const dv = drawVs;
  drawVs = (game, m, now) => {
    dv(game, m, now); const R = m.rival, k = clamp((m.t - 800) / 300, 0, 1); if (!R || k <= 0) return;
    const L = [...R.p2.spells, R.p2.lvSlot].map(id => id && R.p2.cards.find(c => c.uid === id)).filter(Boolean), W = L.length * SRV.w + (L.length - 1) * SRV.gap, x0 = VW - 160 - W / 2;
    ctx.save(); ctx.globalAlpha = k; text(!R.sr ? 'THEIR CARDS' : R.sr.dog ? 'CARDS PICKED TO SURVIVE YOU' : 'CARDS PICKED TO BEAT YOU', x0 + W / 2, SRV.y - 8, '#e8f0ff', 7);
    L.forEach((c, i) => drawCardFront(c, x0 + i * (SRV.w + SRV.gap), SRV.y + (1 - k) * 8, SRV.w, SRV.h, now)); ctx.restore();
  };
}

;
// ==== js/quality.js ====
'use strict';
// QUALITY THAT LOOKS AFTER ITSELF (2026-12-25, the performance list items 12, 21, 38, 39 and 60). Loaded last.
//   EFFECTS        Full, Medium or Low (SETTINGS, DISPLAY), apart from PERFORMANCE (which is the sharpness)
//   AUTO EFFECTS   on: when frames come late for a while the effects step down, one step at a time, and come back once it runs
//                  smoothly; a step back up that fails waits longer before the next try, so it never flickers to and fro
//   BATTERY SAVER  one press: FRAME RATE 30 and Low effects; a second press puts your own settings back
// The steps (QL.lv, 0 is the full look). Monsters, spells, warnings, health bars and numbers are never touched:
//   1  at most 160 sparks and 40 floating numbers at once, no butterflies, no drifting motes over towns
//   2  at most 80 sparks and 24 numbers, no cloud shadows, no rings on the water, no dust at the feet
//   3  at most 40 sparks, no falling snow, leaves or sand, and no colour layers over the lands (zonemood.js, world.js drawGloom)
// (2026-12-25, lag report QHQ732: AUTO stopped at step 2, and a phone at 9 frames a second was left there. Now a phone still under about
// 22 frames a second at step 2 goes on to step 3, and stays at least a minute. A look every 90 frames took 10 s at that speed: now every
// 4 s at most. Frames of 0.4 to 1.5 s count as late too; they were left out)
// A hot phone (the app tells: MainActivity.java, zchHeat) holds at least step 1, a very hot one step 2.
const QL = { lv: 0, auto: 0, heat: 0, n: 0, late: 0, calm: 0, cool: 0, mode: 0, hold: 9000, up: 0, win: 90, winMs: 4000, few: 12, slow: 45, t0: 0, lateShare: 0.16, last: 0,
  sparks: [1e9, 160, 80, 40], floats: [1e9, 40, 24, 24], max: 3 };
// (2026-12-26, lag report 4UX4EW: every start began at the full look, so a slow phone played its first 40 s at 3 to 5 frames a second.
// The furthest step AUTO reached is kept (zch_ql) and the next start begins there; five played minutes without needing it lower it
// again. A phone under 10 frames a second goes to step 3 at once)
const QLK = { key: 'zch_ql', from: 0, worst: 0, ms: 0, keep: 300000, bad: 100 };
try { QL.auto = QLK.from = Math.max(0, Math.min(3, Math.floor(+localStorage.getItem(QLK.key)) || 0)); } catch (e) {}
function qlKeep() { try { localStorage.setItem(QLK.key, String(QLK.ms < QLK.keep ? Math.max(QLK.from, QLK.worst) : QLK.worst)); } catch (e) {} }
if (SET.fx == null) SET.fx = 'full';
if (SET.autoFx == null) SET.autoFx = true;
const qlBase = () => (SET.fx === 'low' ? 3 : SET.fx === 'medium' ? 1 : 0);
function qlSet() { QL.lv = Math.min(QL.max, Math.max(qlBase(), SET.autoFx ? QL.auto : 0, QL.heat, QL.mode)); }
// A STEADY 30 (2026-12-27, lag report DKM6AZ; BUILD IT): with the effects already light (step 2 or 3) that phone went on jumping between 20
// and 45 frames a second for an hour. Under QLT.low for QLT.need ms of play the game draws 30 even ones instead, which also lets a hot
// phone cool. After QLT.hold it tries 60 again; if that fails soon it goes back and waits twice as long, 8 minutes at most. Only with
// AUTO EFFECTS on and FRAME RATE 60, and your setting itself never changes.
const QLT = { low: 45, need: 20000, soon: 6000, win: 2000, hold0: 60000, hold: 60000, max: 480000, bad: 0, n: 0, t0: 0, since: 0, freed: -1e9 };
function qlSteadyOff() { QL.steady = false; QLT.bad = QLT.n = 0; QLT.hold = QLT.hold0; QLT.freed = -1e9; }
// true: steady now (AUTO EFFECTS leaves its steps as they are meanwhile)
function qlSteady(now, gap) {
  const S = QLT;
  if (QL.steady) { if (now - S.since > S.hold) { QL.steady = false; S.freed = now; S.bad = S.n = 0; } return QL.steady; }
  if (!S.n) S.t0 = now - gap;
  S.n++; const ms = now - S.t0; if (ms < S.win) return false;
  const fps = S.n / ms * 1000, trying = now - S.freed < S.hold0; S.n = 0;
  if (!trying && S.freed > 0) { S.hold = S.hold0; S.freed = -1e9; }
  S.bad = fps < S.low && QL.lv >= 2 ? S.bad + ms : Math.max(0, S.bad - ms);
  if (S.bad >= (trying ? S.soon : S.need)) { if (trying) S.hold = Math.min(S.max, S.hold * 2); QL.steady = true; S.since = now; S.bad = 0; }
  return QL.steady;
}
// one played frame: how long since the one before (menus, loading and a hidden page do not count)
function qlFrame(now) {
  const G = window.GAME, gap = now - QL.last; QL.last = now;
  if (!SET.autoFx || SET.fps === 30) qlSteadyOff();
  if (!SET.autoFx || !G || G.menu || document.hidden || !G.world || (G.scene !== 'world' && G.scene !== 'arena') || !(gap > 0 && gap < 1500)) { QL.n = QL.late = 0; QLT.n = 0; return; }
  if (qlSteady(now, gap)) { QL.n = QL.late = 0; return; }
  const want = SET.fps === 30 ? 33.4 : 16.7;
  { const b = QLK.ms; QLK.ms += gap; if (b < QLK.keep && QLK.ms >= QLK.keep && QLK.worst < QLK.from) qlKeep(); }
  if (!QL.n) QL.t0 = now - gap;
  QL.n++; if (gap > want * 1.55) QL.late++;
  const awful = QL.n >= QL.few && (now - QL.t0) / QL.n > QLK.bad && QL.late > QL.n * 0.7;
  if (!awful && QL.n < QL.win && (now - QL.t0 < QL.winMs || QL.n < QL.few)) return;
  const share = QL.late / QL.n, slow = (now - QL.t0) / QL.n > QL.slow; QL.n = QL.late = 0;
  if (share > QL.lateShare) {
    // (still late at this step: it is needed)
    if (QL.auto > QLK.worst) { QLK.worst = QL.auto; qlKeep(); }
    // (down a step; if this comes soon after a step up, the next try up waits twice as long, two minutes at most)
    if (now - QL.cool > 2500 && (QL.auto < 2 || (QL.auto === 2 && slow))) { if (now - QL.up < 12000) QL.hold = Math.min(120000, QL.hold * 2); QL.auto = awful ? 3 : QL.auto + 1; QL.cool = now; if (QL.auto > QLK.worst) { QLK.worst = QL.auto; qlKeep(); } }
    QL.calm = 0;
  } else if (share < 0.04) { QL.calm = QL.calm || now; if (QL.auto && now - QL.calm > (QL.auto === 3 ? Math.max(60000, QL.hold) : QL.hold)) { QL.auto--; QL.up = QL.cool = QL.calm = now; } } else QL.calm = 0;
  qlSet();
}
{ const ef = endFrameInput; endFrameInput = (...a) => { qlFrame(performance.now()); return ef(...a); }; }
// (0 cool .. 3 and more hot: Android's own thermal steps, 2 = moderate, 3 = severe)
window.zchHeat = n => { QL.hot = n; QL.heat = n >= 3 ? 2 : n >= 2 ? 1 : 0; qlSet(); };
// ---- what each step leaves out
{
  const skip = (at, fn) => function (...a) { return QL.lv >= at ? undefined : fn.apply(this, a); };
  // (the towns' butterflies ask QL.lv themselves, world.js: skipping all of it hid the golden butterfly)
  if (typeof drawTownAir === 'function') drawTownAir = skip(1, drawTownAir);
  drawCloudShadows = skip(2, drawCloudShadows); drawRipples = skip(2, drawRipples);
  // (2026-12-25, the user: caves showed as a plain wall you could walk through: skipping all of drawDust took the cave mouths, spikes and
  // traps with it. Now only the puffs, world.js drawDust, and the tyre tracks, vehicles.js, ask QL.lv themselves)
  drawWeather = skip(3, drawWeather); drawGloom = skip(3, drawGloom);
  if (typeof drawZoneMood === 'function') drawZoneMood = skip(3, drawZoneMood);
  const dw = drawWorld;
  drawWorld = (w, ...a) => {
    if (QL.lv && w) { const P = w.particles, F = w.floats, p = QL.sparks[QL.lv], f = QL.floats[QL.lv]; if (P && P.length > p) P.splice(0, P.length - p); if (F && F.length > f) F.splice(0, F.length - f); }
    return dw(w, ...a);
  };
}
// ---- the settings
// (EFFECTS or FRAME RATE changed by hand while it is on: your choice stands, and it counts as off)
function qlSaverOn() { if (SET.saverPrev && (SET.fps !== 30 || SET.fx !== 'low')) SET.saverPrev = null; return !!SET.saverPrev; }
// (phonefit.js offers 60 frames to a fast phone on 30: not while the saver is why)
if (typeof pfitFpsOk === 'function') { const ok = pfitFpsOk; pfitFpsOk = (...a) => !qlSaverOn() && ok(...a); }
function qlSaver() {
  if (qlSaverOn()) { Object.assign(SET, SET.saverPrev); SET.saverPrev = null; GAME.toast('Battery saver off', '#c9c1a8'); }
  else { SET.saverPrev = { fps: SET.fps, fx: SET.fx }; SET.fps = 30; SET.fx = 'low'; GAME.toast('Battery saver on: light effects', '#9fe8a8'); }
  qlSet(); setSave();
}
SET_ROWS.push({ id: 'fx', name: 'EFFECTS', steps: ['full', 'medium', 'low'], label: v => { qlSet(); return v === 'low' ? 'Low' : v === 'medium' ? 'Medium' : 'Full'; } },
  { id: 'autoFx', name: 'AUTO EFFECTS', steps: [true, false], label: v => { qlSet(); return v ? 'On  (fewer when it slows)' : 'Off'; } },
  { id: 'saver', name: 'BATTERY SAVER', steps: null, label: () => (qlSaverOn() ? 'On  (press to undo)' : 'Off  (press to save power)'), act: () => qlSaver() });
{ const G = SET_GROUPS.find(g => g.name === 'DISPLAY'); if (G) G.ids.splice(G.ids.indexOf('fps') + 1, 0, 'fx', 'autoFx', 'saver'); }
qlSet();
// ---- pictures read ahead, one at a time in idle moments (perfmemo.js PWARM): the inventory's scenery and icons, your cards' effects,
// and the monsters of the rift you stand in (the Wilds' own were done already)
{
  const base = pwarmWatch;
  pwarmWatch = () => {
    base();
    const G = window.GAME, w = G && G.world; if (!G || G.scene !== 'world' || !w || !w.player) return;
    if (typeof INVBG !== 'undefined' && INVBG.have.includes(invSceneKey(G))) pwarmImg(`assets/invbg/${invSceneKey(G)}.jpg`);
    for (const k of ['items', 'items2', 'home']) if (D.icons[k]) pwarmImg(D.icons[k].img);
    const B = D.fx && D.fx.skill; if (B && !B.canvas) for (const s of B.imgs || [B.img]) pwarmImg(s);
    if (w.rift && ZONES[w.rift.zone]) for (const sp of ZONES[w.rift.zone].mobs || []) { const M = D.monsters[sp]; if (M) for (const s of M.imgs || [M.img]) pwarmImg(s); }
  };
}
// ---- the Android app (ZenPowerPlugin.java; an older APK has none of it, and nothing changes)
// pictures of words, ovals and such can be made again at any time: let go of when the phone is short of memory in the background
function qlLetGo() { try { PIX.clear(); TEXTW_MEMO.clear(); PST.m.clear(); PST.x = PST.y = PST.h = 0; if (PST.g) PST.g.clearRect(0, 0, PST.size, PST.size); } catch (e) {} }
{
  const plug = typeof appPlugin === 'function' ? appPlugin('ZenPower') : null;
  if (plug) {
    try { plug.addListener('heat', e => { if (e) window.zchHeat(+e.level || 0); }); plug.addListener('memory', () => { if (document.hidden) qlLetGo(); }); } catch (e) {}
    // Android's own Battery mode for this game: the light effects of step 2 (your EFFECTS setting stays as it is)
    const ask = () => { try { plug.info({}).then(r => { QL.mode = r && r.mode === 3 ? 2 : 0; qlSet(); }).catch(() => {}); } catch (e) {} };
    ask(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
    // a 120 Hz screen shows each of the game's 60 pictures twice: 60 is asked for (saves battery, and the frames come evenly)
    try { plug.rate({ hz: 60 }).catch(() => {}); } catch (e) {}
  }
}
// AN OLD BROWSER ENGINE (item 64): the app draws through Android's WebView; one from before 2022 (version 100) is slower and misses things.
// Said once a week at most, in the app only, a little after the start.
if (typeof APPB !== 'undefined' && APPB) setTimeout(() => {
  try {
    const m = /Chrome\/(\d+)/.exec(navigator.userAgent), k = 'zch_oldview'; if (!m || +m[1] >= 100 || Date.now() - (+localStorage.getItem(k) || 0) < 6048e5) return;
    localStorage.setItem(k, String(Date.now())); GAME.toast('Tip: update "Android System WebView" in the Play Store and the game runs smoother', '#ffe9a8');
  } catch (e) {}
}, 45000);
// ---- THE WEBSITE'S GAME WITHOUT INTERNET (item 49): sw.js keeps the files of the build you last played in the browser, so the page opens
// with no connection too (online play still needs one). Only on the website: the app carries its files, and this PC always loads fresh.
try { performance.setResourceTimingBufferSize(3000); } catch (e) {}   // (every file loaded is on the list, not just the first 250)
if (window.ZCH_BUILD && !window.ZCH_LIVE && !(typeof APPB !== 'undefined' && APPB) && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) setTimeout(() => {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { const tell = () => { const w = r.active; if (w) w.postMessage({ keep: performance.getEntriesByType('resource').map(e => e.name), page: location.href.split(/[?#]/)[0], build: window.ZCH_BUILD }); }; tell(); setTimeout(tell, 60000); }).catch(() => {});
}, 12000);

;
// ==== js/curselight.js ====
'use strict';
// THE CURSE, IN ONE LIGHT LAYER (2026-12-25, lag reports QHQ732 and JQ8GFY: a TECNO phone at 9 frames a second in Twilight Grove
// and 44 to 55 in town; the S22 too runs that land at half the speed of the Verdant Fields; the user: "BUILD IT").
// A land whose seal still holds had three whole-screen layers: the gloom's multiply and its saturation (world.js drawGloom) and the
// land's own multiply (zonemood.js). Each of those blends makes a phone's graphics chip read the whole screen back before it can go
// on. On a phone (or with PERFORMANCE Fast) they are now one plain see-through picture. It is worked out per spot of the screen so
// that the land's usual colours (CURSE.see, measured from the undarkened ground) come out as the three layers made them, with the
// least error. The dawn after a Guardian falls, and every land without a curse, are drawn as before.
const CURSE = { on: true, w: 96, h: 54, key: '', c: null, mul: {}, painted: 0,
  // the average colour (0 to 1) of a land with no layers on, and how its colours spread and go together (rr, gg, bb, rg, rb, gb)
  see: { 1: { m: [0.255, 0.416, 0.304], v: [0.0368, 0.03, 0.0235, 0.0161, 0.0201, 0.0206] }, 3: { m: [0.523, 0.627, 0.727], v: [0.0537, 0.0511, 0.0799, 0.0409, 0.0456, 0.0596] } } };
const curseWanted = () => CURSE.on && ((typeof SET !== 'undefined' && SET.fast) || (typeof TOUCH !== 'undefined' && TOUCH.on)) && !(typeof QL !== 'undefined' && QL.lv >= 3);
// the land's own multiply, small: [r, g, b] 0 to 1 for each spot
function curseMul(key) {
  const D = ctx.canvas.width / VW, B = zmoodBake(key, D), M = CURSE.mul[key]; if (M && M.of === B) return M.d;
  const c = document.createElement('canvas'); c.width = CURSE.w; c.height = CURSE.h; const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(B.mul, 0, 0, CURSE.w, CURSE.h); const p = g.getImageData(0, 0, CURSE.w, CURSE.h).data, d = new Float32Array(CURSE.w * CURSE.h * 3);
  for (let i = 0, j = 0; i < p.length; i += 4, j += 3) { d[j] = p[i] / 255; d[j + 1] = p[i + 1] / 255; d[j + 2] = p[i + 2] / 255; }
  CURSE.mul[key] = { of: B, d }; return d;
}
// the one layer for this frame, or null when the full layers must be drawn: no curse on screen, or a dawn sweeping over it
function cursePicture(w, cam) {
  const pr = window.GAME && GAME.profile; if (!pr || !w || !w.overworld || w.interior || w.cave || w.rift || w.arena || GAME.scene !== 'world') return null;
  const Z = w.zoom || ZOOM, cleared = pr.cleared || {}, L = [];
  for (let z = 1; z < 4; z++) {
    if (!(GLOOM.str[z] > 0)) continue; const s = gloomSpan(z); if (!s) continue;
    const a = (s[0] - cam.x) * Z, b = (s[1] - cam.x) * Z; if (b < -60 || a > VW + 60) continue;
    if (cleared[z]) { if (w.wasDark && w.wasDark[z] && (!w.dawnT || w.dawnT[z] == null || performance.now() - w.dawnT[z] < GLOOM.dawn + 200)) return null; continue; }
    L.push({ z, a: Math.max(-61, Math.round(a)), b: Math.min(VW + 61, Math.round(b)) });
  }
  if (!L.length) return null;
  const nk = typeof nightK === 'function' ? nightK(pr) : 0, W = zmoodWeights(cam.x + VW / Z / 2), moods = [];
  for (const z in W) { const key = ZMOOD_KEY[z], k = Math.round(W[z] * ZMOOD[key || 'grove'].a * (1 - 0.45 * nk) * 100) / 100; if (key && W[z] > 0.01 && k > 0) moods.push([key, k]); }
  const id = `${VW}x${VH}x${ctx.canvas.width}|${L.map(q => `${q.z},${q.a},${q.b}`)}|${moods}`;
  if (id !== CURSE.key) { cursePaint(L, moods); CURSE.key = id; CURSE.painted++; }
  return CURSE.c;
}
function cursePaint(L, moods) {
  const { w, h } = CURSE, c = CURSE.c || (CURSE.c = document.createElement('canvas')); if (c.width !== w) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), im = g.createImageData(w, h), out = im.data, S = CURSE.see[L[0].z], [mr, mg, mb] = S.m, [rr, gg, bb, rg, rb, gb] = S.v, vs = rr + gg + bb;
  const lay = L.map(q => ({ q, c: GLOOM.col[q.z].match(/\d+/g).slice(0, 3).map(n => n / 255), s: GLOOM.str[q.z] })), M = moods.map(([key, k]) => [curseMul(key), k]);
  for (let x = 0; x < w; x++) {
    // how strong the gloom is in this column: whole inside the land, fading over 60 px outside it
    const X = (x + 0.5) / w * VW; let r1 = 1, g1 = 1, b1 = 1, grey = 0;
    for (const { q, c, s } of lay) { const f = X < q.a ? 1 - (q.a - X) / 60 : X > q.b ? 1 - (X - q.b) / 60 : 1; if (f <= 0) continue; const k = s * f; r1 *= 1 - k * (1 - c[0]); g1 *= 1 - k * (1 - c[1]); b1 *= 1 - k * (1 - c[2]); if (f === 1) grey = Math.max(grey, s * 0.9); }
    // after the grey a colour is (1 - grey) of itself and grey of its brightness (0.3, 0.59, 0.11)
    const R = 0.3 * grey * r1, G = 0.59 * grey * g1, B = 0.11 * grey * b1, kr = (1 - grey) * r1, kg = (1 - grey) * g1, kb = (1 - grey) * b1;
    const cr = kr * rr + R * rr + G * rg + B * rb, cg = kg * gg + R * rg + G * gg + B * gb, cb = kb * bb + R * rb + G * gb + B * bb, Y = R * mr + G * mg + B * mb;
    for (let y = 0; y < h; y++) {
      const i = y * w + x, j = i * 3; let ar = 1, ag = 1, ab = 1;
      for (const [d, k] of M) { ar *= 1 - k * (1 - d[j]); ag *= 1 - k * (1 - d[j + 1]); ab *= 1 - k * (1 - d[j + 2]); }
      // keep: how much of the picture under it stays (one number for all three colours, all a plain layer can do); the rest is its colour
      const keep = Math.max(0, Math.min(0.996, (ar * cr + ag * cg + ab * cb) / vs)), cov = 1 - keep, o = i * 4;
      out[o] = 255 * (ar * (kr * mr + Y) - keep * mr) / cov; out[o + 1] = 255 * (ag * (kg * mg + Y) - keep * mg) / cov; out[o + 2] = 255 * (ab * (kb * mb + Y) - keep * mb) / cov; out[o + 3] = 255 * cov;
    }
  }
  g.putImageData(im, 0, 0);
}
{
  const base = drawGloom, none = [0, 0, 0, 0];
  drawGloom = (w, cam, now) => {
    ZMOOD.graded = false; let c = null;
    if (curseWanted()) try { c = cursePicture(w, cam); } catch (e) { CURSE.on = false; console.warn('curse layer', e); }
    if (!c) return base(w, cam, now);
    // (the rest of the gloom's work goes on, with its own layers at no strength)
    const str = GLOOM.str; GLOOM.str = none; try { base(w, cam, now); } finally { GLOOM.str = str; }
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.drawImage(c, 0, 0, VW, VH); ctx.restore();
    ZMOOD.graded = true;   // (zonemood.js leaves its multiply out this frame)
  };
}

;
// ==== js/trackfold.js ====
'use strict';
// FOLD THE QUEST LIST (2026-12-25, the user: "have option to minimize the quest and holy goddess with a minus but press again opens
// back up"): a small button in the top right corner, "− Quests". A click or tap puts away the story, the daily contracts, the side
// quests, the Holy Goddess / Moonwatch chip and the First Steps / First Week list; it then reads "+ Quests" and brings them back.
// The arrows that point at a quest's place keep showing. Kept per device (settings.js SET.trackFold).
// Loaded last (boot.js), so it wraps every other wrapper of the two trackers.
const TFOLD = { w: 50, h: 13, y: 0.5, col: '#ffe08a', rect: null, at: 0, g: null, any: false };
const tfoldOn = () => !!SET.trackFold;
const tfoldDy = game => { try { return coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) { return 0; } };
const tfoldArena = game => typeof orIn === 'function' && orIn(game);   // (the Raid Arena hides the trackers itself: onlineraid.js)
// run fn with nothing reaching the screen but the goal pointers (they are drawn from inside the trackers)
function tfoldMute(fn) {
  if (!TFOLD.g) { const c = document.createElement('canvas'); c.width = c.height = 1; TFOLD.g = c.getContext('2d'); }
  const c0 = ctx, t0 = text, h0 = hudPill, p0 = drawGoalPointer; let wrote = false;
  TFOLD.g.save(); TFOLD.g.font = c0.font;
  const mute = (...a) => { if (a[0]) wrote = true; };
  ctx = TFOLD.g; text = mute; hudPill = () => { wrote = true; };
  drawGoalPointer = (...a) => { const m = text; ctx = c0; text = t0; try { return p0(...a); } finally { ctx = TFOLD.g; text = m; } };
  try { fn(); } finally { ctx = c0; text = t0; hudPill = h0; drawGoalPointer = p0; TFOLD.g.restore(); }
  return wrote;
}
{
  const base = storyTrackerH;   // (its band's height, also where a tap opens the journal: none while folded)
  storyTrackerH = game => (tfoldOn() ? 0 : base(game));
}
{
  const base = drawStoryTracker;
  drawStoryTracker = (game, w, now, ...r) => {
    TFOLD.any = !!(w && w.overworld && storyTrackRows(game));
    if (!tfoldOn() || tfoldArena(game)) return base(game, w, now, ...r);
    tfoldMute(() => base(game, w, now, ...r));
  };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now, ...r) => {
    if (tfoldArena(game)) { TFOLD.rect = null; return base(game, now, ...r); }
    let out;
    if (tfoldOn()) {
      if (tfoldMute(() => base(game, now, ...r))) TFOLD.any = true;
      // (nothing of it can be clicked while it is away)
      if (typeof WCHIP === 'object') { WCHIP.rect = null; WCHIP.low = -Infinity; }
      if (typeof FGOAL === 'object') FGOAL.rect = null;
      if (typeof WK1 === 'object') WK1.rect = null;
      if (typeof DAILY === 'object') DAILY.hud = null;
    } else {
      out = base(game, now, ...r);
      if ((typeof WCHIP === 'object' && (isFinite(WCHIP.low) || WCHIP.rect)) || (typeof FGOAL === 'object' && FGOAL.rect) || (typeof WK1 === 'object' && WK1.rect)) TFOLD.any = true;
    }
    if (!TFOLD.any) { TFOLD.rect = null; return out; }   // (no list: no button)
    // (co-op: the trackers sit lower, where TOTAL DAMAGE is, dmgfont.js: the button goes left of it)
    const side = tfoldDy(game) ? 92 : 0;
    const w = Math.max(TFOLD.w, Math.ceil(textW('Quests', 7)) + 22), P = { x: VW - 6 - w - side, y: TFOLD.y, w, h: TFOLD.h }, cx = P.x + 9.5, cy = P.y + P.h / 2;
    hudPill(P, TFOLD.col, '     Quests', '#fff4d8');
    ctx.fillStyle = TFOLD.col; ctx.fillRect(cx - 3.5, cy - 0.75, 7, 1.5); if (tfoldOn()) ctx.fillRect(cx - 0.75, cy - 3.5, 1.5, 7);
    TFOLD.rect = { x: P.x - 8, y: P.y + tfoldDy(game) - 1, w: w + 14, h: tfoldOn() ? 26 : 18 }; TFOLD.at = performance.now();
    return out;
  };
}
// the click or tap (taken before the world reads it, so it doesn't also swing a sword or open the journal)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = TFOLD.rect;
    if (R && G && G.scene === 'world' && !G.menu && performance.now() - TFOLD.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; SET.trackFold = !SET.trackFold; setSave(); }
    return uw(dt);
  };
}
// the buff icons' click and their whole list (buffbar.js), hooked on here, after every other wrapper of the world's step
{
  const dt0 = drawTip; drawTip = (game, now, dt) => { const r = dt0(game, now, dt); if (BROW.open && game.scene === 'world' && game.world && !game.menu && !game.goalCard) drawBuffPage(game, now); return r; };
  const uw = updateWorldScene; updateWorldScene = dt => {
    const g = window.GAME, R = BROW, p = g && g.world && g.world.player, tc = typeof TOUCH !== 'undefined' && TOUCH.on && document.getElementById('tc'), dim = R.open ? '0.12' : '';
    if (tc && tc.style.opacity !== dim) tc.style.opacity = dim;   // (a phone's stick and buttons fade while the list lies under them; they still work, and moving closes it)
    if (R.open) { if (!p || g.menu || g.scene !== 'world' || p.dead || Math.hypot(p.x - R.px, p.y - R.py) > 14) R.open = false; else if (mouse.click) { mouse.click = false; R.open = false; } }
    else if (p && R.rect && !g.menu && g.scene === 'world' && performance.now() - R.at < 250 && clicked(R.rect.x, R.rect.y, R.rect.w, R.rect.h)) { mouse.click = false; R.open = true; R.px = p.x; R.py = p.y; }
    return uw(dt);
  };
}

;
// ==== js/onechance.js ====
'use strict';
// I JUST NEED 1 CHANCE! (2026-12-25, the user: "a new card that has golden cards … 3 swirling around and this card negates 5 hits of any
// kind wears of when the hits are used up", then gold on our own card frame, wings and a halo on the swirling cards, small, slow, "uses the
// face of the character/player thats using it", a blank card free by mail once per character, SSS+, and "50% reduction for the 5 hits", then
// "10 seconds after shield is gone").
//   THE CARDS   three small gold cards go round the caster, 12 s a lap, in front and behind: the small card frame in gold (assets/
//               chance_float.png), the game's white-gold wings (journey.js WING_SPR), a pixel halo, the caster's own face in the window
//               (the same day, the user: "missing the floating wing effect and the image is a blurry block", BUILD IT to the mock-up:
//               the wings beat and the cards bob, ONE_BEAT; the card's own picture is one winged card in whole pixels, ONE_PIC)
//   THE GUARD   a.chance = { left, t0, hit, which, end }: each blow, shot or spell that would land takes one of ONE.hits instead and does
//               nothing. No timer. A raised guard, a dodge and the Guardian Halo come first, so they save a hit (combat.js dealDamage).
//   HALF        once used, whatever else hurts (burn, poison, what gets through a raised guard) is halved while a hit is left, and for
//               10 seconds after the last one (oneSoft)
//   ONLINE      the host runs it; the hits left travel with each hero (net.js oc), the pictures are made on every screen (oneNet)
// It is an Arcana card (summons, chests, the Monster Book) and OmegaKingX's third skill (martialgod.js, omegabrain.js).
const ONE = { sp: 'onechance', key: 'onechance1', tier: 9, hits: 5, soft: 0.5, after: 10000, lap: 12000, beat: 1800, rx: 29, ry: 10, w: 14.6, fade: 700, flash: 220, num: '#ffd75a',
  full: 'assets/card_frame_chance.png', mini: 'assets/mini_frame_chance.png', float: 'assets/chance_float.png',
  ink: '#fff2d0', soft2: '#ffd98a', line: 'rgba(255,220,140,0.3)', name: ['#fffdf0', '#ffe27a', '#b8791c', '#3a1c06', '#1c0c02'] };
D.uiImgs.push(ONE.full, ONE.mini, ONE.float);   // (loaded with the other frames: core.js)
const oneUp = a => !!(a && a.chance && a.chance.left > 0);

// ---------------------------------------------------------------- the card
{
  const words = 'Gold cards stop the next 5 hits of any kind';
  SPECIES[ONE.sp] = { name: 'I JUST NEED 1 CHANCE!', arcana: true, sig: 'barrier', trait: 'Golden Guard', note: '. Card used: 50% less damage, until 10s after the last hit',
    spell: { n: 'I JUST NEED 1 CHANCE!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'onechance', mp: 30, cd: 45000, d: words,
      sup: { flat: true, v: ONE.hits, secs: 0, also: null, label: 'Hit Guard', sign: '', unit: ' hits', fmt: () => words } } };
  if (!ARCANA_CARDS.includes(ONE.sp)) ARCANA_CARDS.push(ONE.sp);
}
function oneCast(world, a) {
  a.sup = (a.sup || []).filter(b => b.id !== ONE.sp); a.chance = { left: ONE.hits, t0: performance.now(), hit: 0, which: 0, end: 0 };
  world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#ffe08a' });
  for (let i = 0; i < 9; i++) { const an = i / 9 * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 20, y: a.y - 6 + Math.sin(an) * 7, vx: 0, vy: rand(-45, -20), t: 0, life: rand(350, 600), col: i % 2 ? '#ffe08a' : '#fffbe8', size: 2 }); }
}
{ const base = chefSkill; chefSkill = function (world, a, sp, ...r) { if (sp.sx === 'onechance') { oneCast(world, a); return true; } return base.call(this, world, a, sp, ...r); }; }
// a hit that would have landed: one of the five takes it (combat.js dealDamage, cavetraps.js)
function oneStop(world, def, att) {
  const C = def.chance, now = performance.now(), z = def.z || 0; C.left--; C.hit = now; C.which = C.left % 3;
  const tx = att && att !== def ? att.x - def.x : 1, ty = att && att !== def ? att.y - def.y : 0, tl = Math.hypot(tx, ty) || 1;
  impactBurst(world, def.x + tx / tl * 16, def.y - 13 - z + ty / tl * 9, '#ffe08a', 7, tx || 1, ty);
  floatText(world, def.x, def.y - 66 - z, 'BLOCKED', '#ffe9a0', 9);
  fightSfx(world, [def, att], 'block');
  if (C.left <= 0) oneEnd(def, now);
  return true;
}
// the last hit is used: the cards fly off, and half damage stays ONE.after more (the user: "10 seconds after shield is gone"), kept as one of
// the buffs under the status panel (gamelog.js), so its seconds show there and a menu or new gear can't lose it
function oneEnd(a, now) {
  const C = a.chance; C.left = 0; C.end = now;
  a.sup = (a.sup || []).filter(b => b.id !== ONE.sp); a.sup.push({ id: ONE.sp, k: 'hide', v: 0, t: ONE.after, max: ONE.after, label: 'Half damage', stat: '', col: '#ffd75a' });
}
// the rest of the harm is halved: while a hit is left, and for those seconds after
const oneSoft = (def, dmg) => ((def.chance && def.chance.left > 0) || (def.sup && def.sup.some(b => b.id === ONE.sp)) ? Math.max(1, Math.round(dmg * ONE.soft)) : dmg);
// each step: gone with its owner, and tidied away once the cards have flown off
{
  const base = updateActor; updateActor = function (world, a, ...r) {
    const C = a.chance; if (C && (a.dead || (C.left <= 0 && performance.now() - C.end > ONE.fade))) a.chance = null;
    return base.call(this, world, a, ...r);
  };
}
// (a friend's screen, net.js: n is the hits left the host tells, or nothing)
function oneNet(a, n) {
  const C = a.chance, now = performance.now();
  if (!(n > 0)) { if (C && C.left > 0) { C.hit = now; C.end = now; C.left = 0; } return C && now - C.end < ONE.fade ? C : null; }
  if (!C || C.end || n > C.left) return { left: n, t0: now, hit: 0, which: 0, end: 0, net: true };
  if (n < C.left) { C.left = n; C.hit = now; C.which = n % 3; }
  return C;
}

// ---------------------------------------------------------------- the little cards
const oneCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ONE_HALO = (() => {
  const rows = ['...ooooooooo...', '.oowwwwwwwyyoo.', 'owwyyyyyyyyyggo', 'oyyo.......oygo', 'oyyyooooooogggo', '.ooyyywwyyggoo.', '...ooooooooo...'], K = { o: '#9a5a12', w: '#ffffff', y: '#fff0a8', g: '#ffcf4a' };
  const c = oneCv(15, 7), g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (K[ch]) { g.fillStyle = K[ch]; g.fillRect(x, y, 1, 1); } })); return c;
})();
// each wing on its own: only its biggest connected shape is kept (the sheet has specks and neighbours round it)
const ONE_WINGS = {};
function oneWing(side) {
  if (ONE_WINGS[side]) return ONE_WINGS[side];
  if (!WING_IMG.naturalWidth) return null;   // (complete can read false while it is already drawable: journey.js)
  const [bx, by, w, h] = WING_SPR.whitegold[side], c = oneCv(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(WING_IMG, bx, by, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), id = new Int32Array(w * h); let best = 0, most = 0, n = 0;
  for (let k = 0; k < w * h; k++) {
    if (id[k] || d.data[k * 4 + 3] < 90) continue;
    n++; let cnt = 0; const st = [k]; id[k] = n;
    while (st.length) { const q = st.pop(), x = q % w; cnt++; for (const z of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (z >= 0 && z < w * h && !id[z] && d.data[z * 4 + 3] >= 90) { id[z] = n; st.push(z); } }
    if (cnt > most) { most = cnt; best = n; }
  }
  for (let k = 0; k < w * h; k++) if (id[k] !== best) d.data[k * 4 + 3] = 0;
  g.putImageData(d, 0, 0); return (ONE_WINGS[side] = c);
}
// the caster's face: 18 x 17 pixels of their own body sprite, facing you, no weapon. null while the sheet is loading
const ONE_FACES = new WeakMap();
function oneFace(a) {
  const B = a.banks; if (!B || !B.body || !B.anims) return null; if (ONE_FACES.has(B.body)) return ONE_FACES.get(B.body);
  const im = B.body.canvas || img(B.body.imgs ? B.body.imgs[0] : B.body.img); if (!im || im.complete === false || !(im.width || im.naturalWidth)) return null;
  const N = 200, t = oneCv(N, N), g = t.getContext('2d', { willReadFrequently: true }), A = B.anims.idle || B.anims.walk, e = seqFrame(A[2] || A[0], 0, true), keep = ctx; g.imageSmoothingEnabled = false;
  try { ctx = g; drawBankFrame(B.body, e, 100, 150); } finally { ctx = keep; }
  const d = g.getImageData(0, 0, N, N).data, at = (x, y) => d[(y * N + x) * 4 + 3] > 40; let X0 = N, X1 = 0, Y0 = N, Y1 = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y)) { if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
  if (Y1 <= Y0) return null;
  // (a small body has a big head, so more of it is face; the Iron Sentinel's helmet is not)
  const hh = Math.round((Y1 - Y0) * (a.cls !== 10 && Y1 - Y0 < 31 ? 0.87 : 0.74));
  for (let y = Y0 + 5; y < Y0 + hh; y++) for (let x = 0; x < N; x++) if (at(x, y)) { if (x < X0) X0 = x; if (x > X1) X1 = x; }
  const f = oneCv(18, 17); f.getContext('2d').drawImage(t, Math.round((X0 + X1 + 1) / 2) - 9, Y0 + hh - 17, 18, 17, 0, 0, 18, 17); ONE_FACES.set(B.body, f); return f;
}
// THE WINGS' BEAT: open, half, folded and lifted, half: [width, lift] of each step, ONE.beat ms for all four; each card a third behind the last
const ONE_BEAT = [[1, 0], [0.86, 0.07], [0.68, 0.13], [0.86, 0.07]];
// one card, W screen pixels wide (its wings and halo reach past that); no face: the blank card's pale gold window. null while art loads
function oneBuild(W, face, fold = 1, lift = 0) {
  const f = img(ONE.float), L = oneWing('L'), R = oneWing('R'); if (!f || !f.naturalWidth || !L || !R) return null;
  const q = W / f.naturalWidth, H = Math.round(f.naturalHeight * q), wh = Math.round(H * 0.86), ww = Math.round(wh * L.width / L.height), px = Math.max(1, Math.round(W / 20)), top = 8 * px;
  const c = oneCv(W + ww * 2 - Math.round(W * 0.2), top + H), g = c.getContext('2d'), cx = Math.round(c.width / 2), wy = Math.max(0, top + Math.round(H * 0.42 - wh / 2)), x0 = Math.round(cx - W / 2);
  g.imageSmoothingQuality = 'high'; const fw = Math.round(ww * fold), fy = Math.max(0, wy - Math.round(wh * lift)); g.drawImage(L, Math.round(cx - W * 0.4) - fw, fy, fw, wh); g.drawImage(R, Math.round(cx + W * 0.4), fy, fw, wh); g.drawImage(f, x0, top, W, H);
  const ax = Math.round(x0 + 45 * q), ay = Math.round(top + 44 * q), aw = Math.round(125 * q), ah = Math.round(119 * q), lg = g.createRadialGradient(ax + aw / 2, ay + ah / 2, 1, ax + aw / 2, ay + ah / 2, aw * 0.7);
  lg.addColorStop(0, face ? '#5a6ab0' : '#fff8dc'); lg.addColorStop(1, face ? '#1a1c40' : '#e6b64e'); g.fillStyle = lg; g.fillRect(ax, ay, aw, ah); g.imageSmoothingEnabled = false;
  if (face) { const r = Math.max(aw / 18, ah / 17), n = r < 1.25 ? 1 : r; g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); g.drawImage(face, Math.round(ax + aw / 2 - 9 * n), Math.round(ay + ah / 2 - 8.5 * n), Math.round(18 * n), Math.round(17 * n)); g.restore(); }
  const lw = Math.max(2, Math.round(W / 22)); g.strokeStyle = '#3a1c06'; g.lineWidth = lw; g.strokeRect(x0 + lw / 2, top + lw / 2, W - lw, H - lw);
  g.drawImage(ONE_HALO, Math.round(cx - 7.5 * px), 0, 15 * px, 7 * px); return c;
}
function oneTint(s, col) { const c = oneCv(s.width, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
// kept per face and size, for each step of the beat: the card, the one behind you (a little darker) and the one just struck (white)
const ONE_SET = new WeakMap(), ONE_BLANK = {};
function oneSprites(a, W) {
  const face = oneFace(a), key = face || ONE_BLANK; let M = ONE_SET.get(key); if (!M) ONE_SET.set(key, M = new Map()); let S = M.get(W); if (S) return S;
  const step = b => { const front = oneBuild(W, face, ...b); return front && { front, back: oneTint(front, 'rgba(70,30,10,0.2)'), white: oneTint(front, 'rgba(255,255,230,0.85)') }; };
  const open = step(ONE_BEAT[0]); if (!open) return null; const half = step(ONE_BEAT[1]); if (M.size > 5) M.clear();
  M.set(W, S = [open, half, step(ONE_BEAT[2]), half]); return S;
}
function oneRing(a, front, now) {
  const C = a.chance, t = ctx.getTransform(), B = oneSprites(a, Math.max(18, Math.round(ONE.w * t.a))); if (!B) return;
  // in: they grow out from the caster; out: they drift away and fade
  const born = Math.min(1, (now - C.t0) / 450), gone = C.end ? Math.min(1, (now - C.end) / ONE.fade) : 0, reach = (0.3 + 0.7 * (1 - (1 - born) ** 2)) * (1 + gone * 0.8), al = Math.min(1, born * 1.5) * (1 - gone); if (al <= 0) return;
  const cy = a.y - 12 - (a.z || 0), rx = ONE.rx * reach, ry = ONE.ry * reach;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const th = (now % ONE.lap) / ONE.lap * Math.PI * 2 + i * Math.PI * 2 / 3, s = Math.sin(th); if ((s >= 0) !== front) continue;
    const x = a.x + Math.cos(th) * rx, y = cy + s * ry + Math.sin(now / 500 + i * 2) * 1.8 - gone * 10, wk = 0.42 + 0.58 * Math.abs(s);
    for (let q = 1; q < 4; q++) { const u = th - q * 0.16; ctx.globalAlpha = al * (0.42 - q * 0.1); ctx.fillStyle = '#ffdc6e'; ctx.fillRect(Math.round(a.x + Math.cos(u) * rx) - 1, Math.round(cy + Math.sin(u) * ry + q * 5 - 9), 2, 2); }
    const S = B[Math.floor((now / ONE.beat + i / 3) % 1 * 4)];
    const im = C.hit && now - C.hit < ONE.flash && C.which === i ? S.white : front ? S.front : S.back, w = Math.max(2, Math.round(im.width * wk));
    ctx.save(); ctx.globalAlpha = al; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, Math.round(t.a * x + t.e - w / 2), Math.round(t.d * y + t.f - im.height / 2), w, im.height); ctx.restore();
  }
  ctx.restore();
}
// how many hits are left, over the head (above a title, when one is worn there)
function oneCount(a) {
  const pr = window.GAME && GAME.profile, mine = pr && GAME.world && a === GAME.world.player, up = mine && typeof TITLE_BY !== 'undefined' && TITLE_BY[pr.title] ? 38 : 24;
  text(String(a.chance.left), a.x, Math.round(a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) - up), ONE.num, 11);
}
{
  const base = drawActor; drawActor = function (a, now, ...r) {
    if (!a || !a.chance || a.dead || a.kind !== 'player') return base.call(this, a, now, ...r);
    const t = performance.now(); oneRing(a, false, t); const o = base.call(this, a, now, ...r); oneRing(a, true, t);
    if (a.chance.left > 0) { const W = window.GAME && GAME.scene === 'world' && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => { if (oneUp(a)) oneCount(a); }); else oneCount(a); }
    return o;
  };
}

// ---------------------------------------------------------------- the card's own look: our frames in gold at every rank, three blank cards in the window
let oneWorn = 0;
function oneWear(c, fn) {
  if (!c || c.sp !== ONE.sp || c.fusion || oneWorn) return fn();
  const F = CARD_FRAMES.map(q => [q.src, q.ink, q.soft, q.line]), M = MINI_FRAMES.slice(), N = NAME_METAL[c.tier];
  // (a frame colour bought with Souls still colours it: soulframes.js)
  if (typeof skinImgs === 'function') { const S = skinImgs(); S.add(img(ONE.full)); S.add(img(ONE.mini)); }
  oneWorn++; for (const q of CARD_FRAMES) { q.src = ONE.full; q.ink = ONE.ink; q.soft = ONE.soft2; q.line = ONE.line; } MINI_FRAMES.fill(ONE.mini); if (N) NAME_METAL[c.tier] = ONE.name;
  try { return fn(); } finally { oneWorn--; CARD_FRAMES.forEach((q, i) => { [q.src, q.ink, q.soft, q.line] = F[i]; }); M.forEach((v, i) => { MINI_FRAMES[i] = v; }); if (N) NAME_METAL[c.tier] = N; }
}
{ const b = drawCardFrameArt; drawCardFrameArt = function (c, ...a) { return oneWear(c, () => b.call(this, c, ...a)); }; }
{ const b = drawMiniFrameArt; drawMiniFrameArt = function (c, ...a) { return oneWear(c, () => b.call(this, c, ...a)); }; }
// is all its art in? (asked for as soon as a hero plays, oneMailTick, so the card is never drawn before its frame has loaded)
const oneReady = () => [ONE.full, ONE.mini, ONE.float].map(img).every(i => i && i.naturalWidth);
// (the foil view of an SSS+ card keeps its first picture: not made until the art is in, cardfoil.js)
if (typeof foilBase === 'function') { const b = foilBase; foilBase = function (c, ...a) { return c && c.sp === ONE.sp && !c.fusion && !oneReady() ? null : b.call(this, c, ...a); }; }
// THE PICTURE: one winged card, 40 x 25 pixels written out here, so it needs no picture file. (Before, three little cards were built from the
// wings' file, which img() does not know about: a card or skill button drawn before that file had come in was kept as an empty soft box by
// the kept card pictures (lagfix_cd.js) and buttons (hudbake.js) for good. The user: "make sure that blurry box isnt there".)
const ONE_PIX = { col: { a: '#9a5a12', b: '#ffffff', c: '#fff0a8', d: '#ffcf4a', e: '#6a4a28', f: '#3a1c06', g: '#e0c888', h: '#fff6c8', i: '#d8962e', j: '#7a4210', k: '#f6ecc8', l: '#fff8dc', m: '#f0c868', n: '#b8791c' }, rows: [
  '................aaaaaaaaa...............',
  '..............aabbbbbbbccaa.............',
  '.............abbcccccccccdda............',
  '.............acca.......acda............',
  '.............acccaaaaaaaddda............',
  '..............aacccbbccddaa.............',
  '................aaaaaaaaa...............',
  '........................................',
  '........................................',
  '..ee...........ffffffffff...........ee..',
  '.eggee........fddhhhhhhddf........eegge.',
  'eggbgge.......fdhiiiiiihdf.......eggbge.',
  '.egbbggeeee...fdijjjjjjidf...eeeeggbbge.',
  '.egkbbkgggge..fdijlllljidf..eggggkbbkge.',
  '.egkkbkkbbgge.fdijllllmidf.eggbbkbbkbge.',
  '.egbbbkbkkbge.fdijllllmidf.egbkkbbbbbge.',
  '.eggbbbbbkkkgefdijllllmidfegkkkbbbbbgge.',
  '..egggkkkbkbggfdijmmmmmidfggbkbkkkggge..',
  '..egkbbbkkkkkgfdiiiiiiiiifgkkkkkbbbkge..',
  '...egggkbkkkkkfddddddddddfkkkkkbkggge...',
  '....eegkbkkgkgfdnnnnnnndnfgkgkkbkgee....',
  '......eggggggefdnmmnmmnndfegggggge......',
  '.......eeeeee.fdnnnnnnndnf.eeeeee.......',
  '..............fdiddddddidf..............',
  '...............ffffffffff...............',
] };
const ONE_PIC = (() => { const c = oneCv(40, 25), g = c.getContext('2d'); ONE_PIX.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ONE_PIX.col[ch]) { g.fillStyle = ONE_PIX.col[ch]; g.fillRect(x, y, 1, 1); } })); return c; })();
const ONE_STARS = [[6, 3, '#ffcf4a'], [33, 1, '#fff0a8'], [9, 6, '#8a74c8'], [30, 6, '#ffcf4a'], [5, 25, '#8a74c8'], [11, 23, '#ffcf4a'], [28, 24, '#fff0a8'], [35, 26, '#8a74c8']];
{
  const base = arcanaArt; arcanaArt = function (sp, x, y, w, h) {
    if (sp !== ONE.sp) return base.call(this, sp, x, y, w, h);
    const t = ctx.getTransform(), sz = Math.min(w, h) * Math.abs(t.a), im = ONE_PIC;
    ctx.save();
    // (whole pixels from twice its size up; half steps only below that)
    { const q = sz * 1.2 / im.width, n = q < 1.75 ? Math.max(1, Math.round(q * 2) / 2) : Math.round(q), W = Math.round(im.width * n), H = Math.round(im.height * n), X = Math.round(t.a * (x + w / 2) + t.e - W / 2), Y = Math.round(t.d * (y + h / 2) + t.f - H / 2);
      // (in the card's window, which clips it: one flat night colour and a few gold pixels, so the white wings stand out; no soft light)
      if (oneWorn) { ctx.fillStyle = '#231a42'; ctx.fillRect(x - w * 0.1, y - h * 0.12, w * 1.2, h * 1.3); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; if (oneWorn) { const d = Math.max(1, Math.round(n)); for (const [px, py, c] of ONE_STARS) { ctx.fillStyle = c; ctx.fillRect(Math.round(X + px * n), Math.round(Y + py * n), d, d); } }
      ctx.drawImage(im, X, Y, W, H); }
    ctx.restore();
  };
}

// ---------------------------------------------------------------- the letter: one for every hero, new or old, once
const ONE_MAIL = { key: ONE.key, title: 'I JUST NEED 1 CHANCE!', text: 'A blank card for you, Hunter: it takes the face of whoever uses it, and stops 5 hits of any kind. Everyone deserves one chance.' };
function oneMailTick(game) {
  if (!ONE.ready) ONE.ready = oneReady();
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[ONE.key]) return;
  sendMail(game, { ...ONE_MAIL, gifts: { cards: [{ sp: ONE.sp, tier: ONE.tier }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); oneMailTick(game); return r; }; }

;
// ==== js/rewardcards.js ====
'use strict';
// REWARD CARDS THAT ARE NOT ALWAYS THE SAME (2026-12-26, the user: "im getting alot of the same cards ass Sss+ etc needs to be random",
// "reward wise", BUILD IT). Quests, rifts, the Tower, chapters, daily gifts and the rest picked from the 6 to 8 monsters of one land, so
// the high ranks kept handing out the same few cards.
//   rank S and up   any normal card in the game: every monster and its variants, the Arcana, the support cards and the villagers
//   below S         the land's own monsters, as before
//   both            cards you don't own at that rank yet come first, and the last RWC.last reward cards don't come again
// What a killed monster drops is still its own card, and no rank or chance changed. Raid bosses and OmegaKingX pay their own card on
// the first win and one of these after that (raids.js, netdungeon.js, martialgod.js).
const RWC = { from: 6, last: 20, all: null,
  // the kinds and how often each comes: monsters half the time (one of the 70, then its plain or one of its variant forms), so the
  // twelve colours of every monster don't crowd out the rest
  mix: { mon: 0.5, arcana: 0.22, npc: 0.18, support: 0.1 } };
// the normal cards: nothing that is one of a kind (raid, level, food and chef cards, the ones only a letter or a well gives)
function rwPool() {
  if (RWC.all) return RWC.all;
  const ok = id => { const S = SPECIES[id]; return !!(S && S.spell && !S.raid && !S.food && !S.chef && !S.own && id !== 'omega'); };
  const forms = {}; for (const id of Object.keys(SPECIES)) if (D.monsters[id] && ok(id)) { const b = SPECIES[id].base || id; (forms[b] = forms[b] || []).push(id); }
  return (RWC.all = { forms, mon: Object.keys(forms), arcana: ARCANA_CARDS.filter(ok), npc: NPC_CARD_IDS.filter(ok), support: SUPPORT_CARDS.filter(ok) });
}
// a reward card of this rank; pool: the land's cards, used below rank S
function rwCard(pool, tier) {
  const pr = window.GAME && GAME.profile, wide = tier >= RWC.from || !pool || !pool.length, W = rwPool();
  let L = pool, mon = false;
  if (wide) { let r = Math.random(), k = 'mon'; for (const q in RWC.mix) { if (r < RWC.mix[q]) { k = q; break; } r -= RWC.mix[q]; } mon = k === 'mon'; L = W[k]; }
  const forms = id => (mon && W.forms[id]) || [id];
  if (!pr) return makeCard(pick(forms(pick(L))), tier);
  const seen = pr.rwSeen = Array.isArray(pr.rwSeen) ? pr.rwSeen : [], own = new Set();   // (seen: the last reward cards, a monster's forms count as one)
  for (const c of [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])]) if (c && !c.fusion && c.tier >= tier) own.add(c.sp);
  // (a land has fewer cards than RWC.last: there only the latest half of it is held back)
  const late = new Set(seen.slice(-Math.min(RWC.last, Math.floor(L.length / 2)))), fresh = L.filter(id => !late.has(id)), base = fresh.length ? fresh : L;
  const neu = base.filter(id => forms(id).some(f => !own.has(f))), fam = pick(neu.length ? neu : base), F = forms(fam), Fn = F.filter(f => !own.has(f));
  seen.push(fam); if (seen.length > RWC.last) seen.splice(0, seen.length - RWC.last);
  return makeCard(pick(Fn.length ? Fn : F), tier);
}

;
// ==== js/constellation.js ====
'use strict';
// THE GREAT CONSTELLATION (2026-12-25, the user: "add a path of exile skill tree to the list", "try doing the same skills tree and
// method as guardian tales", then BUILD IT: D). A star tree for the end game, one for each hero (pr.gc), opened from the bag's STARS tab.
//   19 circles of six small stars round one big middle star, in a snowflake, and six far stars past its corners: 139 stars.
//   A small star: +1% attack (red), guard (blue) or life (green). A middle star opens when its six are lit: a power of its own.
//   Tap any star, near or far: the whole road to it is chosen and lit together. AUTO LIGHT picks what the hero can pay for.
//   Paid with shards (red: caves and rifts, blue: raids and the Abyss Tower, green: farm and fishing), Dream stars (OmegaKingX,
//   the weekly raid challenge, the Raid Arena, the tower's high boss floors) and gold. Take back returns all but the gold.
//   It opens in three steps: level 101; level 101 again after Regression; Ascension 50.
// The look and the layout: _mockups/constellation/mock2.js (look D). Loaded last (boot.js).
const GC = { col: '#ffd860', D: 53, RR: 14.5, pct: 1, asc: 50,
  star: [5, 10, 20, 30], gold: [2000, 3000, 5000, 8000], mid: [1, 2, 4, 6], midGold: [10000, 20000, 40000, 60000], zmin: 1, tip: 8, tipGold: 100000,
  gift: { a: 30, s: 1 }, harvDay: 60, omgDay: 2, towerFrom: 20 };
const GC_TY = {
  a: { n: 'attack', N: 'Attack', sh: 'Red shards', c: '#ff5a4e', hi: '#ffb0a0', lo: '#7a1a1a', from: 'Caves, black holes and rifts' },
  g: { n: 'guard', N: 'Guard', sh: 'Blue shards', c: '#4a9aff', hi: '#b8dcff', lo: '#163a7a', from: 'Raids and the Abyss Tower' },
  l: { n: 'life', N: 'Life', sh: 'Green shards', c: '#5ad86a', hi: '#c4ffc0', lo: '#17582a', from: 'Harvests and fishing' },
  s: { n: 'dream', N: 'Dream', sh: 'Dream stars', c: '#ffc83c', hi: '#fff4b8', lo: '#7a4a10', from: 'OmegaKingX, the weekly raid, the Raid Arena, high tower bosses' } };
const GC_GL = { a: ['.....#.', '....##.', '...##..', '#.##...', '.##....', '#.#....', '.......'], g: ['.......', '.#####.', '.#####.', '.#####.', '..###..', '...#...', '.......'], l: ['.......', '.##.##.', '.#####.', '.#####.', '..###..', '...#...', '.......'] };
// ---- the circles: hex place, ring, kind, the middle star's power (id, name, icon, words)
const GC_C = [
  [0, 0, 0, 'a', 'finish', 'Crimson Finish', 5, 'The last blow of a combo hits 30% harder.'],
  [1, -1, 1, 'a', 'heavy', 'Heavy Hand', 13, 'Foes above 80% health take 20% more damage from you.'],
  [1, 0, 1, 'g', 'stone', 'Stone Skin', 18, 'You take 8% less damage.'],
  [0, 1, 1, 'l', 'wind2', 'Second Wind', 4, 'Falling under 30% health heals 25% of it, once a minute.'],
  [-1, 1, 1, 'a', 'burn', 'Burning Edge', 34, 'Fire cards also burn the ground for 3 seconds.'],
  [-1, 0, 1, 'g', 'bright', 'Bright Shield', 23, 'Every 15 seconds you gain a shield worth 10% of your health.'],
  [0, -1, 1, 'l', 'breath', 'Deep Breath', 6, '1% of your mana comes back every second.'],
  [2, -2, 2, 'l', 'road', 'Long Road', 30, 'You walk 8% faster.'],
  [2, -1, 2, 'a', 'sun', 'Sunfire', 25, 'Burning foes take 15% more damage from you.'],
  [2, 0, 2, 'g', 'wall', 'Living Wall', 28, 'Stand still for a second: you take 20% less damage until you move.'],
  [1, 1, 2, 'l', 'forest', 'Old Forest', 32, 'After 5 seconds without a hit you heal 2% a second.'],
  [0, 2, 2, 'a', 'cry', 'War Cry', 10, 'Every kill: 3% more damage for 8 seconds, up to 15%.'],
  [-1, 2, 2, 'g', 'oath', 'Oath', 14, 'A perfect parry gives you a shield worth 12% of your health.'],
  [-2, 2, 2, 'l', 'meal', 'Warm Meal', 17, 'All healing on you is 20% stronger.'],
  [-2, 1, 2, 'a', 'red', 'Red Edge', 7, 'Under 40% health you deal 20% more damage.'],
  [-2, 0, 2, 'g', 'will', 'Iron Will', 27, 'A blow that would end you leaves 1 health, once every 3 minutes.'],
  [-1, -1, 2, 'l', 'reader', 'Star Reader', 0, 'Your cards are ready 8% sooner.'],
  [0, -2, 2, 'a', 'dragon', 'Dragon Step', 8, 'For 2 seconds after a dash you deal 20% more damage.'],
  [1, -2, 2, 'g', 'sharp', 'Sharp Wind', 1, 'For 2 seconds after a dash you take 25% less damage.'],
].map(([q, r, ring, ty, id, name, ic, d]) => ({ q, r, ring, ty, id, name, ic, d, x: (q + r / 2) * GC.D, y: r * GC.D * 0.866 }));
// THE NEW SKY (2026-12-27, the user: "expand constilation max level 250 so constilation should macth that"): a fourth ring of eighteen circles,
// six of them (42 stars) for each time the goddess raises the level limit: 150, 200, 250 (up: 1, 2, 3). They come after the old ones, so
// every saved star keeps its place. The six corner circles stand a little further out, past the far stars, and hang on their own ring.
[
  ['a', 'first', 'First Light', 3, 'Your first blow on each foe hits 50% harder.'], ['g', 'ward', 'Night Ward', 22, 'Above 80% health you take 12% less damage.'], ['l', 'dew', 'Morning Dew', 32, 'Every kill heals 3% of your health.'],
  ['a', 'keen', 'Keen Star', 9, '8% more critical hits.'], ['g', 'shell', 'Star Shell', 26, 'A blow worth over 20% of your health is cut by a quarter.'], ['l', 'fount', 'Star Fountain', 15, 'Every kill gives back 5% of your mana.'],
  ['a', 'giant', 'Giant\'s Bane', 20, 'Bosses take 15% more damage from you.'], ['g', 'hold', 'Stand Fast', 19, 'Bosses deal 15% less damage to you.'], ['l', 'oak', 'Old Oak', 16, 'Under 50% health you heal 1% a second.'],
  ['a', 'comet', 'Comet Cards', 29, 'Your cards hit 12% harder.'], ['g', 'quiet', 'Quiet Sky', 31, 'After 5 seconds without a hit, the next blow on you does half.'], ['l', 'swift', 'Swift Stars', 33, 'Your cards are ready 6% sooner.'],
  ['a', 'redc', 'Red Crown', 7, '10% more attack.'], ['g', 'bluec', 'Blue Crown', 28, '15% more guard.'], ['l', 'greenc', 'Green Crown', 11, '10% more life.'],
  ['a', 'twin', 'Twin Star', 2, 'Every 10th blow of yours lands twice.'], ['g', 'dawn', 'Dawn Shield', 18, 'Falling under 30% health gives a shield worth 30% of it, once a minute.'], ['l', 'wise', 'Wise Star', 0, '15% more EXP.'],
].forEach(([ty, id, name, ic, d], k) => {
  // (round the ring from the top left corner, three to a side: corner, then two between)
  const S = [[0, -3], [3, -3], [3, 0], [0, 3], [-3, 3], [-3, 0]], W = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], s = Math.floor(k / 3), j = k % 3, q = S[s][0] + W[s][0] * j, r = S[s][1] + W[s][1] * j;
  let x = (q + r / 2) * GC.D, y = r * GC.D * 0.866; if (!j) { const n = Math.hypot(x, y); x *= 1 + 14 / n; y *= 1 + 14 / n; }
  GC_C.push({ q, r, ring: 3, ty, id, name, ic, d, x, y, up: Math.floor(k / 6) + 1, corner: !j });
});
const GC_DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];   // (ring star i of a circle points way i)
const gcAt = (q, r) => GC_C.findIndex(c => c.q === q && c.r === r);
const gcPos = (c, i) => [GC_C[c].x + Math.cos(i * Math.PI / 3) * GC.RR, GC_C[c].y + Math.sin(i * Math.PI / 3) * GC.RR];
const GC_E = [];
GC_C.forEach((c, i) => GC_DIR.forEach(([a, b], d) => { const j = gcAt(c.q + a, c.r + b); if (j > i && (GC_C[j].ring !== c.ring ? !GC_C[j].corner : c.ring === 3 && (c.corner || GC_C[j].corner))) GC_E.push([i, d, j, (d + 3) % 6]); }));
const GC_TIP = [
  [2, 0, 0, 'fall', 'Falling Star', 35, 'Every 8th blow of yours calls down a star that strikes again.'],
  [0, 2, 1, 'echo', 'Golden Echo', 12, 'Your cards have a 15% chance to be cast twice.'],
  [-2, 2, 2, 'sky', 'Whole Sky', 21, 'Attack, guard and life: 8% more of each.'],
  [-2, 0, 3, 'veil', 'Moon Veil', 11, 'No single blow takes more than 35% of your health.'],
  [0, -2, 4, 'luck', 'Traveller\'s Luck', 2, '15% more EXP, and 25% more shards.'],
  [2, -2, 5, 'clear', 'Clear Sky', 33, 'Above 90% health you deal 15% more damage.'],
].map(([q, r, d, id, name, ic, w]) => { const c = gcAt(q, r), a = d * Math.PI / 3; return { c, i: d, id, name, ic, d: w, x: GC_C[c].x + Math.cos(a) * 36, y: GC_C[c].y + Math.sin(a) * 36 }; });
const GC_N = GC_C.length * 7 + GC_TIP.length;
// nodes: a small star c * 7 + i, a middle c * 7 + 6, a far star GC_C.length * 7 + t
const GC_T0 = GC_C.length * 7, GC_ADJ = Array.from({ length: GC_N }, () => []);
{
  const link = (a, b) => { GC_ADJ[a].push(b); GC_ADJ[b].push(a); };
  GC_C.forEach((c, k) => { for (let i = 0; i < 6; i++) link(k * 7 + i, k * 7 + (i + 1) % 6); });
  GC_E.forEach(([a, i, b, j]) => link(a * 7 + i, b * 7 + j));
  GC_TIP.forEach((T, t) => link(T.c * 7 + T.i, GC_T0 + t));
}
// ---------------------------------------------------------------- the hero's own tree
function gcOf(pr) {
  const g = pr.gc = pr.gc || {}; if (!Array.isArray(g.c)) g.c = []; while (g.c.length < GC_C.length) g.c.push(0);
  g.t = g.t || 0; g.sh = Object.assign({ a: 0, g: 0, l: 0, s: 0 }, g.sh); return g;
}
const gcLit = (g, n) => !!g && (n >= GC_T0 ? (g.t >> (n - GC_T0)) & 1 : (g.c[Math.floor(n / 7)] >> (n % 7)) & 1) === 1;
function gcSet(g, n) { if (n >= GC_T0) g.t |= 1 << (n - GC_T0); else g.c[Math.floor(n / 7)] |= 1 << (n % 7); }
function gcCount(g) { let n = 0; if (g && g.c) for (let i = 0; i < GC_N; i++) if (gcLit(g, i)) n++; return n; }
// the three steps: 1 = the inner circles, 2 = the outer ring, 3 = the far stars
function gcStage(pr) {
  if (!pr || lvPeak(pr) < MAX_LV) return 0;
  const R = pr.regress; if (!(R && R.n && (R.king || (pr.lv || 1) >= MAX_LV)) && lvCapN(pr) < 1) return 1;
  return ((pr.asc && pr.asc.lv) || 0) >= GC.asc ? 3 : 2;
}
const gcNeedStage = n => { if (n >= GC_T0) return 3; const C = GC_C[Math.floor(n / 7)]; return C.up ? 3 + C.up : C.ring < 2 ? 1 : 2; };
const GC_WHEN = ['', `Level ${MAX_LV}`, `${MAX_LV} again or 150`, `Ascension ${GC.asc}`, 'Limit 150', 'Limit 200', 'Limit 250'];
// the parts of the sky open to this hero: 1 to 3 the steps above, 4 to 6 the new ring's thirds
const gcOpen = pr => { const s = gcStage(pr), S = new Set(); for (let i = 1; i <= s; i++) S.add(i); if (s) for (let i = 1; i <= lvCapN(pr); i++) S.add(3 + i); return S; };
const gcSeen = (pr, c) => !GC_C[c].up || GC_C[c].up <= lvCapN(pr);   // (a part not given yet isn't shown)
const gcTotal = pr => GC_N - 42 * (3 - lvCapN(pr));
function gcCost(n, into = { a: 0, g: 0, l: 0, s: 0, gold: 0 }) {
  if (n >= GC_T0) { into.s += GC.tip; into.gold += GC.tipGold; return into; }
  const c = GC_C[Math.floor(n / 7)];
  if (n % 7 === 6) { into.s += GC.mid[c.ring]; into.gold += GC.midGold[c.ring]; } else { into[c.ty] += GC.star[c.ring]; into.gold += GC.gold[c.ring]; }
  return into;
}
const gcCostAll = L => { const K = { a: 0, g: 0, l: 0, s: 0, gold: 0 }; L.forEach(n => gcCost(n, K)); return K; };
const gcPays = (W, K) => W.a >= K.a && W.g >= K.g && W.l >= K.l && W.s >= K.s && W.gold >= K.gold;
const gcPurse = pr => Object.assign({}, gcOf(pr).sh, { gold: pr.gold || 0 });
// the shortest road from the lit stars to one of `goals`, unlit stars only (nothing lit yet: it starts in the centre circle)
function gcRoad(g, stage, goals) {
  const want = new Set(goals), from = new Map(), q = []; let any = false;
  for (let n = 0; n < GC_N; n++) if (n % 7 !== 6 && n < GC_T0 && gcLit(g, n)) { any = true; from.set(n, -1); q.push(n); }
  if (!any) for (let i = 0; i < 6; i++) { from.set(i, -1); q.push(i); }
  for (let h = 0; h < q.length; h++) {
    const n = q[h];
    if (want.has(n)) { const out = []; for (let k = n; k !== -1; k = from.get(k)) if (!gcLit(g, k)) out.unshift(k); return out; }
    if (n < GC_T0) for (const k of GC_ADJ[n]) if (!from.has(k) && stage.has(gcNeedStage(k))) { from.set(k, n); q.push(k); }
  }
  return null;
}
// what a choice would light, in order. S: { c } a circle, { c, i } a small star, { t } a far star, { auto: true }
function gcPlan(pr, S) {
  const g = gcOf(pr), stage = gcOpen(pr); if (!S) return [];
  if (S.auto) return gcAuto(pr);
  const top = S.t != null ? GC_T0 + S.t : S.c * 7 + (S.i != null ? S.i : 6); if (!stage.has(gcNeedStage(top)) || gcLit(g, top)) return [];
  if (S.t != null || S.i != null) return gcRoad(g, stage, [top]) || [];
  const h = { c: g.c.slice(), t: g.t }, out = [], take = L => L.forEach(n => { gcSet(h, n); out.push(n); });
  const mine = [0, 1, 2, 3, 4, 5].map(i => S.c * 7 + i), left = () => mine.filter(n => !gcLit(h, n));
  if (left().length === 6) { const L = gcRoad(h, stage, mine); if (!L) return []; take(L); }
  while (left().length) { const L = gcRoad(h, stage, left()); if (!L || !L.length) return out; take(L); }
  out.push(top); return out;
}
// AUTO LIGHT: middles that are ready, then the circle nearest to done, the inner rings first, while the purse holds
function gcAuto(pr) {
  const g = gcOf(pr), stage = gcOpen(pr), h = { c: g.c.slice(), t: g.t }, W = gcPurse(pr), out = []; if (!stage.size) return out;
  for (;;) {
    let best = -1, bs = -1, none = !h.c.some(v => v & 63);
    for (let n = 0; n < GC_N; n++) {
      if (gcLit(h, n) || !stage.has(gcNeedStage(n))) continue;
      const c = Math.floor(n / 7), mid = n < GC_T0 && n % 7 === 6;
      if (mid ? (h.c[c] & 63) !== 63 : none ? n > 5 : !GC_ADJ[n].some(k => k < GC_T0 && gcLit(h, k))) continue;
      if (!gcPays(W, gcCost(n))) continue;
      const v = n >= GC_T0 ? 50 : mid ? 100 - GC_C[c].ring : [0, 1, 2, 3, 4, 5].filter(i => (h.c[c] >> i) & 1).length + (3 - GC_C[c].ring) * 8;
      if (v > bs) { bs = v; best = n; }
    }
    if (best < 0) return out;
    const K = gcCost(best); for (const k in K) W[k] -= K[k]; gcSet(h, best); out.push(best);
  }
}
// the first stars of a plan the hero can pay for
function gcAfford(pr, L) { const W = gcPurse(pr), out = []; for (const n of L) { const K = gcCost(n); if (!gcPays(W, K)) break; for (const k in K) W[k] -= K[k]; out.push(n); } return out; }
// ---------------------------------------------------------------- what the lit stars do
// { a, g, l: percent, on: { power: true } } of a tree; null when nothing is lit
function gcSum(pr) {
  const g = pr && pr.gc; if (!g || !Array.isArray(g.c)) return null;
  const S = { a: 0, g: 0, l: 0, on: {} }; let any = false;
  g.c.forEach((v, k) => { const C = GC_C[k]; if (!v || !C) return; any = true; for (let i = 0; i < 6; i++) if ((v >> i) & 1) S[C.ty] += GC.pct; if ((v >> 6) & 1) S.on[C.id] = true; });
  GC_TIP.forEach((T, t) => { if (((g.t || 0) >> t) & 1) { S.on[T.id] = true; any = true; } });
  if (S.on.sky) { S.a += 8; S.g += 8; S.l += 8; }
  if (S.on.redc) S.a += 10; if (S.on.bluec) S.g += 15; if (S.on.greenc) S.l += 10;
  return any ? S : null;
}
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const st = base(pr, ...rest), S = gcSum(pr); if (!S) return st;
    st.atk = Math.round(st.atk * (1 + S.a / 100)); st.hp = Math.round(st.hp * (1 + S.l / 100)); st.def = Math.round(st.def * (1 + S.g / 100) * 10) / 10;
    if (S.on.road) st.spd = Math.round(st.spd * 1.08 * 10) / 10;
    if (S.on.reader) st.cdr = (st.cdr || 0) + 8;
    if (S.on.swift) st.cdr = (st.cdr || 0) + 6;
    if (S.on.keen) st.crit = Math.round(((st.crit || 0) + 8) * 10) / 10;
    return st;
  };
}
// the powers ride on the hero's body (a.gc), so a friend's hero has them in the host's world too. OmegaKingX has no tree of his own
{
  const base = makePlayerActor;
  makePlayerActor = (pr, ...rest) => { const a = base(pr, ...rest), S = gcSum(pr); if (a && S && Object.keys(S.on).length) a.gc = S.on; return a; };
  const kf = keepFightState;
  keepFightState = (old, fresh) => { const r = kf(old, fresh); if (old.gcs) fresh.gcs = old.gcs; return r; };
}
const gcs = a => a.gcs || (a.gcs = { still: 0, calm: 0, dash: 0, wind: 0, will: 0, bright: 4000, cry: 0, cryT: 0, hits: 0 });
const gcSay = (w, a, s, col) => { floatText(w, a.x, a.y - 52, s, col, 9); w.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col }); };
function gcShield(w, a, part) { const v = Math.round(a.maxHp * part); if ((a.shield || 0) < v) { a.shield = v; w.rings.push({ x: a.x, y: a.y, r: 18, t: 0, col: '#b8dcff' }); return true; } return false; }
{
  const base = dealDamage;
  dealDamage = (w, att, def, opts) => {
    const A = att && att.gc, B = def && def.gc; if ((!A && !B) || att === def) return base(w, att, def, opts);
    let m = 1; const live = !def.dead && !def.dying && def.hp > 0;
    if (A && !opts.echo && !opts.reflected) {
      const S = gcs(att), full = def.hp / Math.max(1, def.maxHp), me = att.hp / Math.max(1, att.maxHp);
      if (A.finish && opts.launch && !opts.spell) m *= 1.3;   // (the mage's burst and the archer's volley too: they are no melee)
      if (A.heavy && full > 0.8) m *= 1.2;
      if (A.sun && def.status && def.status.burn) m *= 1.15;
      if (A.cry && S.cryT > 0) m *= 1 + 0.03 * S.cry;
      if (A.red && me < 0.4) m *= 1.2;
      if (A.clear && me > 0.9) m *= 1.15;
      if (A.dragon && S.dash > 0) m *= 1.2;
      if (A.first && live && !(def.gcFirst && def.gcFirst.has(att.id))) { (def.gcFirst = def.gcFirst || new Set()).add(att.id); m *= 1.5; }
      if (A.giant && def.boss) m *= 1.15;
      if (A.comet && opts.spell) m *= 1.12;
    }
    if (B) {
      const S = gcs(def);
      if (B.stone) m *= 0.92;
      if (B.wall && S.still >= 1000) m *= 0.8;
      if (B.sharp && S.dash > 0) m *= 0.75;
      if (B.ward && def.hp > def.maxHp * 0.8) m *= 0.88;
      if (B.hold && att && att.boss) m *= 0.85;
      if (B.quiet && S.calm >= 5000) m *= 0.5;
    }
    if (A && A.oath && opts.reflected && gcShield(w, att, 0.12)) floatText(w, att.x, att.y - 58, 'OATH', '#b8dcff', 8);
    const h0 = def.hp, r = base(w, att, def, m === 1 ? opts : Object.assign({}, opts, { base: opts.base * m }));
    if (B && def.hp < h0) gcs(def).calm = 0;
    if (A && live && r) {
      const S = gcs(att);
      if (A.cry && def.kind === 'monster' && def.hp <= 0) { S.cry = Math.min(5, S.cryT > 0 ? S.cry + 1 : 1); S.cryT = 8000; }
      if (def.kind === 'monster' && def.hp <= 0 && !att.dead) { if (A.dew) heal(w, att, att.maxHp * 0.03); if (A.fount && att.maxMp) att.mp = Math.min(att.maxMp, att.mp + att.maxMp * 0.05); }
      if (A.twin && !opts.echo && !opts.reflected && def.hp < h0 && (S.twin = (S.twin || 0) + 1) >= 10) { S.twin = 0; w.timers.push({ t: 140, fn: () => { if (!def.dead && !def.dying && !def.remove && !att.dead) dealDamage(w, att, def, Object.assign({}, opts, { echo: true, launch: 0 })); } }); }
      if (A.fall && !opts.echo && !opts.reflected && def.hp < h0 && ++S.hits >= 8) { S.hits = 0; gcFall(w, att, def, opts); }
    }
    return r;
  };
}
// the blow about to be taken, asked right before the health goes (combat.js): Moon Veil, then Iron Will
function gcLast(w, a, dmg) {
  if (!a.gc) return dmg;
  if (a.gc.shell && dmg > a.maxHp * 0.2) dmg = Math.max(1, Math.round(dmg * 0.75));
  if (a.gc.veil) dmg = Math.min(dmg, Math.max(1, Math.round(a.maxHp * 0.35)));
  if (a.gc.will && dmg >= a.hp && a.hp > 0 && !(gcs(a).will > 0) && !a.duelLive) { gcs(a).will = 180000; a.invuln = Math.max(a.invuln || 0, 1500); gcSay(w, a, 'IRON WILL', '#ffe08a'); return Math.max(0, a.hp - 1); }
  return dmg;
}
// FALLING STAR: a small golden star drops on the foe and strikes for part of the same blow
function gcFall(w, att, def, opts) {
  w.fx.push(fxAt(FX.HOLY, def.x, def.y, 0.7));
  w.timers.push({ t: 220, fn: () => { if (!def.dead && !def.dying && !def.remove && !att.dead) dealDamage(w, att, def, { base: opts.base * 0.8, el: 'holy', spell: true, echo: true, launch: 0, pop: 120 }); } });
}
// BURNING EDGE: a patch of fire under the foe a fire card was thrown at: whoever stands in it keeps burning (quiet ticks, no stagger)
function gcGround(w, a, sp, link, boost) {
  const T = nearestEnemy(w, a, 170), x = T ? T.x : a.x + DV[a.dir][0] * 50, y = T ? T.y : a.y + DV[a.dir][1] * 50, base = sp.power * spellMult(a, sp, link, boost), B = ctrapBank('flame'), seq = B && (B.anims.idle[2] || B.anims.idle[0]); let left = 6;
  // (the caves' own ground fire: four small flames)
  const spots = [[-17, -3], [15, -5], [-4, 7], [6, -12]].map(([u, v]) => [x + u + rand(-3, 3), y + v + rand(-2, 2)]);
  const tick = () => {
    if (left-- <= 0 || a.dead || a.remove) return;
    for (const o of enemiesOf(w, a)) if (!o.dying && Math.hypot(o.x - x, (o.y - y) * 1.5) < 34 && !(o.invuln > 0)) { const b = o.status.burn; if (b && b.dps > base * 0.13) b.t = Math.max(b.t, 1500); else applyStatus(o, 'fire', base * 1.5, a); }
    if (seq) spots.forEach(([u, v], i) => w.fx.push({ bank: B, seq, x: u, y: v, t: -i * 40, scale: left ? 0.8 : 0.55, dur: 520 }));
    w.timers.push({ t: 500, fn: tick });
  };
  w.timers.push({ t: 350, fn: tick });
}
{
  const base = castSpell;
  castSpell = (w, a, sp, link, boost = 1, ...rest) => {
    const r = base(w, a, sp, link, boost, ...rest), P = a && a.gc; if (!P || !sp || a.gcEcho) return r;
    if (P.burn && sp.el === 'fire') gcGround(w, a, sp, link || 0, boost);
    // GOLDEN ECHO: the plain cards only (a card with its own signature runs its own course)
    if (P.echo && !sp.sx && !sp.chance && Math.random() < 0.15) w.timers.push({ t: 420, fn: () => {
      if (a.dead || a.dying || a.remove || a.hp <= 0 || !['free', 'cast', 'attack'].includes(a.state)) return;
      a.gcEcho = true; try { floatText(w, a.x, a.y - 56, 'ECHO', '#ffe08a', 9); base(w, a, sp, 0, 0.7); } finally { a.gcEcho = false; }
    } });
    return r;
  };
  const hl = heal;
  heal = (w, a, amt, ...rest) => hl(w, a, a && a.gc && a.gc.meal ? amt * 1.2 : amt, ...rest);
  const up = updateActor;
  updateActor = (w, a, dt, input) => {
    const P = a.gc; if (!P || a.dead || a.dying) return up(w, a, dt, input);
    const S = gcs(a), x0 = a.x, y0 = a.y, r = up(w, a, dt, input), sec = dt / 1000;
    S.still = Math.hypot(a.x - x0, a.y - y0) > 0.05 || a.state === 'dashing' ? 0 : S.still + dt; S.calm += dt;
    S.dash = a.state === 'dashing' ? 2000 : Math.max(0, S.dash - dt);
    for (const k of ['wind', 'will', 'cryT', 'dawn']) if (S[k] > 0) S[k] -= dt;
    if (a.dead || a.dying || a.hp <= 0) return r;
    if (P.breath && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.01 * sec);
    if (P.forest && S.calm > 5000) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.02 * sec * (P.meal ? 1.2 : 1));
    if (P.oak && a.hp < a.maxHp * 0.5) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.01 * sec * (P.meal ? 1.2 : 1));
    if (P.dawn && a.hp < a.maxHp * 0.3 && !(S.dawn > 0)) { S.dawn = 60000; gcShield(w, a, 0.3); gcSay(w, a, 'DAWN SHIELD', '#b8dcff'); }
    if (P.wind2 && a.hp < a.maxHp * 0.3 && !(S.wind > 0)) { S.wind = 60000; heal(w, a, a.maxHp * 0.25); gcSay(w, a, 'SECOND WIND', '#8df09a'); }
    if (P.bright && (S.bright -= dt) <= 0) { S.bright = 15000; gcShield(w, a, 0.1); }
    return r;
  };
}
setTimeout(function wait() {   // TRAVELLER'S LUCK: more EXP
  const g = window.GAME; if (!g || !g.gainExp) return void setTimeout(wait, 200);
  const ge = g.gainExp.bind(g); g.gainExp = (n, ...a) => { const S = g.profile && gcSum(g.profile); return ge(S && (S.on.luck || S.on.wise) ? Math.round(n * (1 + (S.on.luck ? 0.15 : 0) + (S.on.wise ? 0.15 : 0))) : n, ...a); };
}, 0);
// ---------------------------------------------------------------- the shards
// give: { a, g, l, s }; nothing until the tree has opened. why: a word for the message; quiet: no message
function gcGive(game, give, quiet) {
  const pr = game && game.profile; if (!pr || !gcStage(pr)) return false;
  gcHello(game);
  const g = gcOf(pr), S = gcSum(pr), out = [];
  for (const k of ['a', 'g', 'l', 's']) { let n = give[k] || 0; if (!n) continue; if (k !== 's' && S && S.on.luck) n = Math.floor(n * 1.25 + Math.random()); g.sh[k] += n; out.push(`+${n} ${n === 1 ? GC_TY[k].sh.slice(0, -1) : GC_TY[k].sh}`); }
  if (!quiet && out.length) game.toast(out.join('  ·  '), give.s ? GC_TY.s.c : GC_TY[Object.keys(give).find(k => give[k])].hi);
  if (game.net) game.net.profDirty = true; return true;
}
// the first time: a word that it is there, and enough to light the centre circle
function gcHello(game) {
  const pr = game.profile; if (!pr || !gcStage(pr)) return; const g = gcOf(pr); if (g.hi) return;
  g.hi = 1; for (const k in GC.gift) g.sh[k] += GC.gift[k];
  game.toast('THE GREAT CONSTELLATION is open: find it in your bag, on the STARS tab', GC.col); if (typeof SFX !== 'undefined') SFX.unlock(); game.save();
}
function gcDay(pr) { const g = gcOf(pr), d = dayNo(); if (!g.day || g.day.d !== d) g.day = { d }; return g.day; }
{
  const mk = onMonsterKill; onMonsterKill = (game, ...a) => { const r = mk(game, ...a); if (game.profile && !(game.profile.gc && game.profile.gc.hi)) gcHello(game); return r; };
  // red: a cave's chest, a vault, a black hole's boss, a rift survived
  const oc = openChest;
  openChest = (w, o) => { const was = o.opened, r = oc(w, o); if (!was && o.opened && window.GAME) { if (o.rcVault) gcGive(GAME, { a: 10 }); else if (o.rcChest) gcGive(GAME, { a: o.rcRich ? randi(6, 9) : randi(8, 12) }); } return r; };
  // (a garden cave's chest, nearly every cave's, opens on its own way: rockcaves.js rcFoodOpen; its mimic pays when beaten)
  const ro = rcFoodOpen; rcFoodOpen = (w, o) => { const r = ro(w, o); if (o.opened && window.GAME) gcGive(GAME, { a: randi(4, 6) }); return r; };
  const rl = rcFoodLoot; rcFoodLoot = (game, ...a) => { const r = rl(game, ...a); gcGive(game, { a: randi(6, 9) }); return r; };
  const bs = bumpStat; bumpStat = (k, ...a) => { const r = bs(k, ...a); if (k === 'holeBosses' && window.GAME) gcGive(GAME, { a: randi(8, 12) }); return r; };
  const qe = questEvent; questEvent = (game, k, ...a) => { const r = qe(game, k, ...a); if (k === 'rift') gcGive(game, { a: randi(8, 12) }); return r; };
  // blue: raids (the day's first of each pays most), tower floors
  const blue = (game, id) => { const D = gcDay(game.profile), K = D.raid = D.raid || {}, first = !K[id]; K[id] = 1; return first ? randi(24, 30) : randi(8, 11); };
  const rr = raidReward;
  raidReward = (game, w, R) => {
    const wk = w.rift && w.rift.weekly, S = wk && typeof wrState === 'function' ? wrState(game.profile) : null, c0 = S ? S.cleared || 0 : 0, r = rr(game, w, R);
    if (!(w.rift && w.rift.echo) && gcStage(game.profile)) { const s = S && !c0 && (S.cleared || 0) > 0 ? 3 : 0; gcGive(game, { g: blue(game, R.id), s }); game.save(); } return r;
  };
  const nd = netDungeonPaid;
  netDungeonPaid = (game, v) => { const r = nd(game, v); if (gcStage(game.profile)) { if (v.kind === 'raid') gcGive(game, { g: blue(game, v.id) }); else if (v.kind === 'tower') tower(game, v.floor); } return r; };
  // (a floor pays once a day; a boss floor from GC.towerFrom up also gives a Dream star, once a week)
  const tower = (game, f) => {
    const pr = game.profile; if (!gcStage(pr)) return; const D = gcDay(pr), F = D.fl = D.fl || {}; if (F[f]) return; F[f] = 1;
    const g = gcOf(pr), wk = weekNo(), boss = towerBoss(f); if (!g.tw || g.tw.wk !== wk) g.tw = { wk, f: {} };
    const s = boss && f >= GC.towerFrom && !g.tw.f[f] ? 1 : 0; if (s) g.tw.f[f] = 1; gcGive(game, { g: boss ? 6 : 2, s }, !boss); game.save();
  };
  const tc = towerCleared; towerCleared = (game, w) => { const r = tc(game, w); if (w.rift) tower(game, w.rift.floor); return r; };
  // green: harvests (a few a hundred, up to GC.harvDay a day; the farm's own hands count too), a catch
  const hp = harvestPlot;
  harvestPlot = (game, i, auto = false) => {
    const r = hp(game, i, auto), pr = game.profile;
    if (gcStage(pr) && Math.random() < (auto ? 0.05 : 0.2)) { const D = gcDay(pr); if ((D.h || 0) < GC.harvDay) { D.h = (D.h || 0) + 1; gcGive(game, { l: 1 }, true); GC.note = (GC.note || 0) + 1; GC.noteAt = performance.now(); } }
    return r;
  };
  const cf = catchFish; catchFish = (game, m) => { const f = m && m.fish, r = cf(game, m); if (f) { gcGive(game, { l: 1 + (f.rar || 0) }); game.save(); } return r; };
  const rt = ripeTick; ripeTick = (game, ...a) => {
    const F = game.profile && game.profile.farmer, at = F && F.fishAt, r = rt(game, ...a);
    if (F && at && F.fishAt > at && F.sk && F.sk.fisher && itemCount(game.profile, 'fish')) gcGive(game, { l: 2 });
    // (harvested shards are told together, not one by one)
    if (GC.note && performance.now() - GC.noteAt > 1500) { game.toast(`+${GC.note} ${GC.note === 1 ? 'Green shard' : 'Green shards'}`, GC_TY.l.hi); GC.note = 0; }
    return r;
  };
  // Dream stars: OmegaKingX (the first GC.omgDay wins of a day), the Raid Arena (the first clear of a day)
  const op = omgPaid; omgPaid = (game, ...a) => { const got = op(game, ...a), pr = game.profile; if (gcStage(pr)) { const D = gcDay(pr); if ((D.omg || 0) < GC.omgDay) { D.omg = (D.omg || 0) + 1; gcGive(game, { s: 2 }); if (Array.isArray(got)) got.push('+2 Dream stars'); game.save(); } } return got; };
  const pd = orPaid; orPaid = (game, v, ...a) => { const r = pd(game, v, ...a), pr = game.profile; if (gcStage(pr)) { const D = gcDay(pr), first = !D.or; D.or = 1; gcGive(game, { g: first ? 30 : 10, s: first ? 1 : 0 }); if (game.net && game.net.role === 'guest') saveGame(netMine(game)); else game.save(); } return r; };
  // the wallet shows them
  const zw = zwRows;
  zwRows = pr => {
    const rows = zw(pr); if (!pr || !gcStage(pr)) return rows; const g = gcOf(pr), at = rows.findIndex(r => r.name === 'Raid Marks') + 1;
    rows.splice(at, 0, ...['a', 'g', 'l', 's'].map(k => ({ name: GC_TY[k].sh, amt: g.sh[k].toLocaleString(), col: GC_TY[k].hi, icon: (x, y) => gcGem(ctx, k, x - 5, y - 5, 1.25), sub: GC_TY[k].from, where: 'Spent in the Great Constellation (the bag, STARS)' })));
    return rows;
  };
}
// ---------------------------------------------------------------- lighting and taking back
function gcLight(game, m) {
  const pr = game.profile, g = gcOf(pr), L = gcAfford(pr, m.plan || []); if (!L.length) return false;
  const K = gcCostAll(L); for (const k of ['a', 'g', 'l', 's']) g.sh[k] -= K[k]; pr.gold = (pr.gold || 0) - K.gold;
  const now = performance.now(); L.forEach((n, i) => { gcSet(g, n); m.fx.push({ n, at: now + Math.min(i * 70, 900) }); });
  const big = L.filter(n => n >= GC_T0 || n % 7 === 6);
  if (typeof SFX !== 'undefined') big.length ? SFX.unlock() : SFX.notice();
  for (const n of big) { const P = n >= GC_T0 ? GC_TIP[n - GC_T0] : GC_C[Math.floor(n / 7)]; game.toast(`${P.name}: ${P.d}`, GC.col); }
  game.save(); if (game.net) game.net.profDirty = true; gcLook(game, m, m.sel && m.sel.auto ? null : m.sel); return true;
}
function gcTakeBack(game, m) {
  const pr = game.profile, g = gcOf(pr), L = []; for (let n = 0; n < GC_N; n++) if (gcLit(g, n)) L.push(n); if (!L.length) { game.toast('No star is lit yet', '#c9c1a8'); return; }
  const K = gcCostAll(L);
  zAsk({ title: 'TAKE BACK ALL STARS?', name: `${L.length} stars go dark`, lines: ['Every shard and Dream star comes back.', `The ${K.gold.toLocaleString('en-US')} gold does not.`], yes: 'TAKE BACK', no: 'KEEP', col: GC.col,
    onYes: () => { for (const k of ['a', 'g', 'l', 's']) g.sh[k] += K[k]; g.c = g.c.map(() => 0); g.t = 0; game.save(); if (game.net) game.net.profDirty = true; gcLook(game, m, m.sel && m.sel.auto ? null : m.sel); } });
}
// ---------------------------------------------------------------- the screen
const GC_V = { x0: 158, x1: 476, y0: 27, y1: 337, zs: [1, 1.5, 2.2, 2.75], big: 2.1 };
function gcMenu() { const pr = window.GAME && GAME.profile; GC.zmin = pr && lvCapN(pr) ? 0.83 : 1; GC_V.zs[0] = GC.zmin; return { type: 'gc', z: GC.zmin, cx: 318, cy: 184, sel: null, plan: [], fx: [], t0: performance.now() }; }
// choose something: the plan, its cost and what the hero's numbers would be are worked out once
function gcLook(game, m, S) {
  const pr = game.profile, g = gcOf(pr); m.sel = S; m.plan = gcPlan(pr, S); m.can = gcAfford(pr, m.plan); m.cost = gcCostAll(m.plan);
  const L = m.can.length ? m.can : m.plan, h = { c: g.c.slice(), t: g.t }; L.forEach(n => gcSet(h, n));
  const st = p => { const s = profileStats(p); return [s.atk, s.def, s.hp]; };
  m.s0 = st(Object.assign({}, pr)); m.s1 = L.length ? st(Object.assign({}, pr, { gc: Object.assign({}, g, h) })) : m.s0; m.lit = gcCount(g); m.dirty = true;
}
function gcClamp(m) { const k = m.z, w = (GC.zmin < 1 ? 180 : 130) * k, h = (GC.zmin < 1 ? 165 : 135) * k; m.cx = clamp(m.cx, 318 - w, 318 + w); m.cy = clamp(m.cy, 184 - h, 184 + h); m.dirty = true; }
function gcZoom(m, z, x = 318, y = 184) { z = clamp(z, GC.zmin, 2.75); if (z === m.z) return; m.cx = x + (m.cx - x) * z / m.z; m.cy = y + (m.cy - y) * z / m.z; m.z = z; if (z <= GC.zmin + 0.02) { m.cx = 318; m.cy = 184; } gcClamp(m); }
function gcStep(m, d) {   // (− and +: round the chosen star when there is one)
  const Z = GC_V.zs, i = Z.findIndex(v => v >= m.z - 0.01), z = Z[clamp((i < 0 ? Z.length - 1 : i) + d, 0, Z.length - 1)], P = gcSelXY(m.sel);
  if (P && d > 0) { const px = m.cx + P[0] * m.z, py = m.cy + P[1] * m.z; m.cx += 318 - px; m.cy += 178 - py; gcZoom(m, z, 318, 178); } else gcZoom(m, z);
}
const gcSelXY = S => (!S || S.auto ? null : S.t != null ? [GC_TIP[S.t].x, GC_TIP[S.t].y] : S.i != null ? gcPos(S.c, S.i) : [GC_C[S.c].x, GC_C[S.c].y]);
// what lies under a tap: seen from far away a whole circle, close by the star itself
function gcPick(m, x, y) {
  const wx = (x - m.cx) / m.z, wy = (y - m.cy) / m.z; let best = null, bd = 1e9;
  GC_TIP.forEach((T, t) => { const d = Math.hypot(T.x - wx, T.y - wy); if (d < 13 && d < bd) { bd = d; best = { t }; } });
  GC_C.forEach((C, c) => {
    if (!gcSeen(GAME.profile, c)) return;
    const d = Math.hypot(C.x - wx, C.y - wy); if (d > 24) return;
    let i = -1, e = 1e9; for (let k = 0; k < 6; k++) { const P = gcPos(c, k), q = Math.hypot(P[0] - wx, P[1] - wy); if (q < e) { e = q; i = k; } }
    const near = TOUCH.on ? (m.z < 1.4 ? 0 : 7) : m.z < 1.4 ? 4 : 6.5, star = e < near && e < d;
    if ((star ? e : d) < bd) { bd = star ? e : d; best = star ? { c, i } : { c }; }
  });
  return best;
}
const GC_B = { x: [612, 4, 22, 17], auto: [8, 341, 76, 16], back: [88, 341, 62, 16], how: [154, 341, 92, 16], minus: [580, 341, 25, 16], plus: [608, 341, 25, 16], go: [493, 216, 126, 20] };
const gcHit = k => clicked(...GC_B[k]);
function updateGC(game, m) {
  GC_B.x = TOUCH.on ? [604, 1, 35, 23] : [612, 4, 22, 17];
  if (!m.s0) { gcHello(game); gcLook(game, m, { c: 0 }); }
  if (m.how) { updateGCHow(game, m); return; }
  const k = navInput(), act = v => { if (v && gcLook) gcLook(game, m, v); };
  if (k.back || gcHit('x')) { m.press = null; gcClose(game, m); return; }
  if (m.bag && hit('Tab', 'BracketRight', 'PageDown')) { gcClose(game, m, 1); return; }
  if (m.bag && hit('BracketLeft', 'PageUp')) { gcClose(game, m, -1); return; }
  if (gcHit('how') || hit('KeyH')) { m.press = null; m.how = gcShort(game, m) || 'a'; return; }
  { const t = ['a', 'g', 'l', 's'].find((t, i) => clicked(480, 259 + i * 16.5, 152, 16.5)); if (t) { m.press = null; m.how = t; return; } }
  if (gcHit('go') || k.ok) { if (m.plan.length && !m.can.length && gcShort(game, m)) { m.how = gcShort(game, m); return; } if (m.plan.length) { if (!gcLight(game, m)) game.toast('Not enough yet: the right side shows what is missing', '#ffb88a'); } return; }
  if (gcHit('auto') || hit('KeyQ')) { act({ auto: true }); if (!m.plan.length) { game.toast(gcStage(game.profile) ? 'Nothing you can pay for yet' : `Opens at level ${MAX_LV}`, '#c9c1a8'); act({ c: 0 }); } return; }
  if (gcHit('back') || hit('KeyT')) { gcTakeBack(game, m); return; }
  if (gcHit('minus') || hit('Minus', 'NumpadSubtract')) { gcStep(m, -1); return; }
  if (gcHit('plus') || hit('Equal', 'NumpadAdd')) { gcStep(m, 1); return; }
  const V = GC_V, inside = mouse.x > V.x0 && mouse.x < V.x1 && mouse.y > V.y0 && mouse.y < V.y1;
  // two fingers (the listeners below): zoom round the point between them
  if (GC.pinch) { const P = GC.pinch; m.press = null; if (P.d0 > 0 && P.d > 0) { gcZoom(m, m.z * P.d / P.d0, P.x, P.y); P.d0 = P.d; } m.held = true; mouse.wheel = 0; return; }
  if (mouse.wheel) { if (!m.press && inside && !mouse.down) gcZoom(m, m.z * (mouse.wheel > 0 ? 0.87 : 1.15), mouse.x, mouse.y); mouse.wheel = 0; }
  // a drag moves the sky, a tap chooses (when the finger or button lifts, so a drag never chooses)
  if (mouse.down) {
    if (!m.held && inside) m.press = { x: mouse.x, y: mouse.y, lx: mouse.x, ly: mouse.y, go: false };
    m.held = true; const P = m.press;
    if (P) { if (!P.go && Math.hypot(mouse.x - P.x, mouse.y - P.y) > 5) P.go = true; if (P.go) { m.cx += mouse.x - P.lx; m.cy += mouse.y - P.ly; gcClamp(m); } P.lx = mouse.x; P.ly = mouse.y; }
  } else {
    const P = m.press; m.press = null;
    if (P ? !P.go : mouse.click && inside && !m.held) { const S = gcPick(m, P ? P.x : mouse.x, P ? P.y : mouse.y); if (S) act(S); }
    m.held = false;
  }
  // the arrows walk from circle to circle
  const dx = (k.r ? 1 : 0) - (k.l ? 1 : 0), dy = (k.d ? 1 : 0) - (k.u ? 1 : 0);
  if (dx || dy) {
    const A = gcSelXY(m.sel && m.sel.i != null ? { c: m.sel.c } : m.sel) || [0, 0]; let best = null, bd = 1e9;
    const at = (S, x, y) => { const u = (x - A[0]) * dx + (y - A[1]) * dy, v = Math.abs((x - A[0]) * dy) + Math.abs((y - A[1]) * dx); if (u > 4 && v < u * 1.9) { const d = u + v * 1.2; if (d < bd) { bd = d; best = S; } } };
    GC_C.forEach((C, c) => { if (gcSeen(game.profile, c)) at({ c }, C.x, C.y); }); GC_TIP.forEach((T, t) => at({ t }, T.x, T.y));
    if (best) { act(best); const P = gcSelXY(best), x = m.cx + P[0] * m.z, y = m.cy + P[1] * m.z; if (x < 200 || x > 436 || y < 66 || y > 300) { m.cx += 318 - x; m.cy += 184 - y; gcClamp(m); } }
  }
}
// ---- HOW TO GET SHARDS (2026-12-25, the user: "player can click how to obtain and it explains"): a window over the page, one tab for each
// kind, every way with what it pays and how far you are today. Opened by its button, a line of the purse, H, or the button of a
// star you can't pay for yet (at the kind that is missing).
const gcShort = (game, m) => { const g = gcOf(game.profile); return ['s', 'a', 'g', 'l'].find(k => (m.cost[k] || 0) > g.sh[k]) || null; };
const GC_HOW = { x: 104, y: 34, w: 432, h: 292, tab: i => [116 + i * 103, 60, 99, 18], close: [270, 302, 100, 17] };
function gcWays(pr, k) {
  const D = gcDay(pr), g = gcOf(pr), n = o => Object.keys(o || {}).length, any = ['No limit', '#8ad8ff'], prog = (a, b, w) => [`${a} of ${b} ${w}`, a >= b ? '#8df09a' : '#ffe08a'], once = (done, w) => done ? [`Done ${w}`, '#8df09a'] : [`Not yet ${w}`, '#ffe08a'];
  if (k === 'a') return [
    ['Black hole bosses', 'In the Wilds. Holes open twice as often at night', '8–12', any],
    ['Rifts', '1 in 5 treasure chests in the Wilds. Survive 30 seconds', '8–12', any],
    ['Cave chests', 'Caves hide in the cliffs: walk along the foot of them', '4–6', ['Daily, each cave', '#ffe08a']],
    ['Cave mimics and monster caves', 'Beat the mimic, or open the chest at the end', '6–12', ['Daily, each cave', '#ffe08a']],
    ['Secret vaults', 'Hidden rooms deep in some monster caves', '10', ['Daily, each vault', '#ffe08a']]];
  const R = RAIDS.filter(q => !q.secret);   // (the secret ones pay too, but aren't given away here)
  if (k === 'g') return [
    ['Raids', 'At the Raid Herald. The same raid again that day: 8–11', '24–30', prog(R.filter(q => (D.raid || {})[q.id]).length, R.length, 'today')],
    ['Online Raid Arena', 'The first win of the day pays most, then 10 each', '30', once(D.or, 'today')],
    ['Abyss Tower', 'Each floor pays once a day. A boss floor pays 6', '2', [`${n(D.fl)} ${n(D.fl) === 1 ? 'floor' : 'floors'} today`, '#ffe08a']]];
  if (k === 'l') return [
    ['Fishing', 'Every fish you catch. Rarer fish give more', '1 or more', any],
    ['Harvesting', 'By hand 1 crop in 5, by your farm skills 1 in 20', '1', prog(D.h || 0, GC.harvDay, 'today')],
    ['Godly Fisher', 'Farm skill: every time it fishes for you', '2', any]];
  const W = typeof wrState === 'function' ? wrState(pr) : null, tw = g.tw && g.tw.wk === weekNo() ? n(g.tw.f) : 0;
  return [
    ['OmegaKingX', 'He comes for you once a day, and in ranked fights', '2', prog(Math.min(D.omg || 0, GC.omgDay), GC.omgDay, 'today')],
    ['Weekly raid challenge', 'At the Raid Herald. The first win of the week', '3', once(W && (W.cleared || 0) > 0, 'this week')],
    ['Tower boss floors', `From floor ${GC.towerFrom} up, each once a week`, '1', [`${tw} this week`, '#ffe08a']],
    ['Online Raid Arena', 'The first win of the day', '1', once(D.or, 'today')]];
}
function updateGCHow(game, m) {
  const k = navInput(), T = ['a', 'g', 'l', 's'], i = T.indexOf(m.how), H = GC_HOW; mouse.wheel = 0; m.press = null; m.held = !!mouse.down;
  const out = mouse.click && !(mouse.x > H.x && mouse.x < H.x + H.w && mouse.y > H.y && mouse.y < H.y + H.h);
  if (k.back || k.ok || out || hit('KeyH') || clicked(...H.close)) { m.how = null; mouse.click = false; return; }
  T.forEach((t, j) => { if (clicked(...H.tab(j))) m.how = t; });
  if (k.r || hit('Tab')) m.how = T[(i + 1) % 4]; else if (k.l) m.how = T[(i + 3) % 4];
}
function drawGCHow(game, m) {
  const H = GC_HOW, pr = game.profile, T = GC_TY[m.how], g = gcOf(pr), L = gcWays(pr, m.how), S = gcSum(pr), rh = Math.min(48, Math.floor(190 / L.length)), bh = rh - 3, y0 = Math.floor(bh / 2) - 6;
  ctx.fillStyle = 'rgba(4,4,16,0.72)'; ctx.fillRect(0, 26, 640, 311); zWindow(H.x, H.y, H.w, H.h, { fill: '#12143a' }); ctx.imageSmoothingEnabled = false;
  goldText('HOW TO GET SHARDS', 320, H.y + 14, 11, { spacing: 1 });
  ['a', 'g', 'l', 's'].forEach((t, i) => { const [x, y, w, h] = H.tab(i), on = t === m.how, Q = GC_TY[t]; ctx.fillStyle = on ? gcMix(Q.lo, Q.c, 0.25) : hovered(x, y, w, h) ? '#2a2c5c' : '#1a1c44'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = on ? Q.hi : '#5c68a8'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); gcGem(ctx, t, x + 6, y + 5, 1); gcFit(Q.sh, x + 18 + (w - 22) / 2, y + h / 2 + 0.5, w - 24, on ? '#ffffff' : '#d8dcf8', 8, 'center'); });
  L.forEach(([name, how, pay, st], i) => {
    const x = H.x + 12, y = 84 + i * rh, w = H.w - 24; ctx.fillStyle = 'rgba(6,7,30,0.75)'; ctx.fillRect(x, y, w, bh); ctx.fillStyle = T.c; ctx.fillRect(x, y, 2, bh);
    gcFit(name, x + 10, y + y0, 250, '#ffffff', 9); gcFit(how, x + 10, y + y0 + 13, 296, '#f4e6c8', 8);
    const pw = Math.min(60, textW(pay, 10)); gcFit(pay, x + w - 8, y + y0, 60, T.hi, 10, 'right'); gcGem(ctx, m.how, Math.round(x + w - 21 - pw), y + y0 - 4, 1); gcFit(st[0], x + w - 8, y + y0 + 13, 94, st[1], 8, 'right');
  });
  const y = 84 + L.length * rh + 9; if (y < 296) gcFit(S && S.on.luck && m.how !== 's' ? `You have ${g.sh[m.how].toLocaleString('en-US')} · Traveller's Luck adds 25% more` : `You have ${g.sh[m.how].toLocaleString('en-US')}`, 320, y, 380, '#ffe08a', 8, 'center');
  gcBtn(H.close, 'CLOSE', true);
}
// two fingers on the picture
{
  const F = new Map(), on = () => !!(window.GAME && GAME.menu && GAME.menu.type === 'gc'), upd = () => {
    if (F.size < 2 || !on()) { if (GC.pinch) GC.pinch = null; return; } const [a, b] = [...F.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (!GC.pinch) GC.pinch = { d0: d, d }; Object.assign(GC.pinch, { d, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  };
  cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { if (!on()) F.clear(); F.set(e.pointerId, tGameXY(e)); upd(); } }, true);
  cv.addEventListener('pointermove', e => { if (F.has(e.pointerId)) { F.set(e.pointerId, tGameXY(e)); upd(); } }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (F.delete(e.pointerId)) upd(); }, true);
}
// (a phone's own buttons lie over the picture: this page has its own, so they step aside while it is up)
{
  const css = document.createElement('style'); css.textContent = '#tc.gc > * { display: none !important; }'; document.head.appendChild(css);
  const ef = endFrameInput; endFrameInput = (...a) => { const t = document.getElementById('tc'), on = !!(window.GAME && GAME.menu && GAME.menu.type === 'gc'); if (t && t.classList.contains('gc') !== on) t.classList.toggle('gc', on); return ef(...a); };
}
// ---- pixels
const GC_SK = 'assets/icons_SkillIcon.png', GC_BASE = '#0d1030', GC_INK = '#ffe9a8', GC_FR = '#c9a85a';
const gcHex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const gcMix = (a, b, t) => { const A = gcHex(a), B = gcHex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function gcDisc(g, x, y, r, col) { g.fillStyle = col; const R = r + 0.35; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(Math.max(0, R * R - j * j))); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function gcDia(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function gcIcon(g, i, x, y, k, dark) { const s = Math.round(12 * k); x = Math.round(x - s / 2); y = Math.round(y - s / 2); g.drawImage(img(GC_SK), i * 13, 0, 12, 12, x, y, s, s); if (dark) { g.fillStyle = dark; g.fillRect(x, y, s, s); } }
function gcLine(g, x0, y0, x1, y1, col, w) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); g.fillStyle = col; const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)), o = Math.floor(w / 2);
  if (Math.max(x0, x1) < -4 || Math.min(x0, x1) > 644 || Math.max(y0, y1) < -4 || Math.min(y0, y1) > 364) return;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, w, w);
}
function gcGem(g, t, x, y, k) { const T = GC_TY[t], M = { o: '#0a0614', h: T.hi, c: T.c, L: T.lo }; ['...oo...', '..ohco..', '.ohhcco.', 'ohhcccLo', 'ohcccLLo', '.occcLo.', '..ocLo..', '...oo...'].forEach((row, j) => [...row].forEach((ch, i) => { if (M[ch]) { g.fillStyle = M[ch]; g.fillRect(x + i * k, y + j * k, k, k); } })); }
function gcLock(g, x, y, k) { ['.ooo.', 'o...o', 'ooooo', 'ohhho', 'ohhho', 'ooooo'].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = ch === 'o' ? '#1a1206' : '#ffd860'; g.fillRect(x + i * k, y + j * k, k, k); } })); g.fillStyle = '#d8c8a0'; g.fillRect(x + k, y, 3 * k, k); g.fillRect(x, y + k, k, k); g.fillRect(x + 4 * k, y + k, k, k); }
// small pictures made once: key -> canvas (its middle is the star's middle)
const GC_SP = new Map();
function gcSprite(key, R, make) { let c = GC_SP.get(key); if (!c) { c = document.createElement('canvas'); c.width = c.height = R * 2 + 1; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; make(g, R); GC_SP.set(key, c); } return c; }
const gcPut = (g, c, x, y) => { const R = (c.width - 1) / 2; x = Math.round(x); y = Math.round(y); if (x > -R && x < 640 + R && y > -R && y < 360 + R) g.drawImage(c, x - R, y - R); };
const gcGlow = (g, x, y, r, col) => { for (const [q, a] of [[1, 0.1], [0.8, 0.13], [0.6, 0.2]]) gcDisc(g, x, y, Math.round(r * q), hexA(col, a)); };
// the small stars are gold-rimmed medals (2026-12-25, the user picked look 3 of _mockups/constellation/stars_options.jpg, with a plain
// shield): coloured glass and the sign of what it gives; dimmed while not lit, blue steel while its circle isn't open yet
const GC_SIGN = {
  a: ['.......##', '......###', '.....###.', '#...###..', '##.###...', '.####....', '..##.....', '.#.##....', '#...#....'],
  g: ['.........', '#########', '#########', '#########', '#########', '#########', '.#######.', '..#####..', '....#....'],
  l: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'] };
function gcStarPic(ty, on, open, big, road) {
  return gcSprite(`s${ty}${+on}${+open}${+big}${+road}`, big ? 24 : 10, (g, c) => {
    const T = GC_TY[ty], r = big ? 10 : 4, q = v => gcMix(v, '#080a20', on ? 0 : open ? 0.4 : 0.64), G = on ? ['#fff6c8', '#ffc83c', '#8a5414'] : open ? ['#d8c088', '#94743a', '#4a3618'] : ['#7480bc', '#48528c', '#262c58'];
    if (on) gcGlow(g, c, c, big ? 21 : 8, T.c); if (road) gcDisc(g, c, c, r + (big ? 4 : 2), '#ffffff');
    gcDisc(g, c, c, r + 1, '#05061a'); gcDisc(g, c, c, r, G[2]); g.save(); g.beginPath(); g.rect(0, 0, c * 2 + 1, c + (big ? 2 : 1)); g.clip(); gcDisc(g, c, c, r, G[0]); g.restore();
    if (big) gcDisc(g, c, c, r - 1, G[1]); gcDisc(g, c, c, r - (big ? 2 : 1), q(T.lo));
    const sign = (dy, col) => GC_SIGN[ty].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') { g.fillStyle = col(j); g.fillRect(c - 4 + i, c - 4 + j + dy, 1, 1); } }));
    if (big) { gcDisc(g, c, c - 1, r - 4, q(gcMix(T.lo, T.c, 0.55))); sign(1, () => q('#05061a')); sign(0, j => q(j < 4 ? '#ffffff' : T.hi)); }
    else { g.fillStyle = q(T.c); g.fillRect(c - 1, c, 3, 1); g.fillRect(c, c - 1, 1, 3); g.fillStyle = on ? '#ffffff' : q(T.hi); g.fillRect(c, c, 1, 1); }
  });
}
function gcMidPic(C, on, open, ready, big, road) {
  return gcSprite(`m${C.id}${+on}${+open}${+ready}${+big}${+road}`, big ? 42 : 18, (g, c) => {
    const r = big ? 20 : 8; if (on) gcGlow(g, c, c, big ? 40 : 17, '#ffc83c'); if (road) gcDisc(g, c, c, r + (big ? 3 : 2), '#ffffff');
    gcDisc(g, c, c, r + 1, '#05061a'); gcDisc(g, c, c, r, on ? GC_INK : ready ? '#ffffff' : open ? '#c9a85a' : '#5c68a8'); gcDisc(g, c, c, r - (big ? 2 : 1), on ? '#8a4a10' : '#0a0c28');
    gcIcon(g, C.ic, c + (big ? 0 : 0.5), c + (big ? 0 : 0.5), big ? 2 : 1, on ? null : hexA(GC_BASE, open ? 0.35 : 0.62)); if (!open) gcLock(g, c + (big ? 11 : 3), c + (big ? 9 : 2), big ? 2 : 1);
  });
}
function gcTipPic(T, on, open, big, road) {
  return gcSprite(`t${T.id}${+on}${+open}${+big}${+road}`, big ? 42 : 20, (g, c) => {
    const r = big ? 24 : 11; if (on) gcGlow(g, c, c, big ? 40 : 18, '#ffc83c'); if (road) gcDia(g, c, c, r + 3, '#ffffff');
    gcDia(g, c, c, r + 1, '#05061a'); gcDia(g, c, c, r, on ? GC_INK : open ? '#c9a85a' : '#6a76b8'); gcDia(g, c, c, r - (big ? 2 : 1), on ? '#8a4a10' : '#0a0c28');
    gcIcon(g, T.ic, c, c, big ? 1.5 : 0.75, on ? null : hexA(GC_BASE, open ? 0.2 : 0.45));
  });
}
// the night sky, painted once a little bigger than the screen; it slides slowly behind the stars
function gcSky() {
  return gcSprite('sky', 0, () => {}) && (GC.sky || (GC.sky = (() => {
    const W = 760, H = 460, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), id = g.createImageData(W, H), d = id.data, rnd = seededRng(77), t = Array.from({ length: 4096 }, () => rnd());
    const v = (x, y) => t[((y & 63) << 6) | (x & 63)], s = q => q * q * (3 - 2 * q), N = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = s(x - X), fy = s(y - Y); return (v(X, Y) * (1 - fx) + v(X + 1, Y) * fx) * (1 - fy) + (v(X, Y + 1) * (1 - fx) + v(X + 1, Y + 1) * fx) * fy; };
    const pal = ['#080a22', '#0d1030', '#151640', '#231c56', '#38246c', '#4e2e7c'].map(gcHex), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = Math.pow(N(x / 60 + 9, y / 40 + 9) * 0.6 + N(x / 24 + 30, y / 18 + 5) * 0.28 + N(x / 9, y / 9) * 0.12, 1.5) * 1.5 - 0.05, q = Math.max(0, Math.min(pal.length - 1.001, e * (pal.length - 1))), i = Math.floor(q), p = pal[q - i > (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? i + 1 : i], o = (y * W + x) * 4;
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
    }
    g.putImageData(id, 0, 0); const r = seededRng(5);
    for (let i = 0; i < 620; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H), b = r(); g.fillStyle = b < 0.6 ? '#4c58a0' : b < 0.92 ? '#96a4e0' : '#ffffff'; g.fillRect(x, y, 1, 1); if (b > 0.985) { g.fillStyle = '#8a98e0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); } }
    return c;
  })()));
}
// the sky and the stars on a 640 x 360 picture, painted again only when something changed
function gcPaint(game, m) {
  const im = img(GC_SK), ok = im && (im.complete !== false) && (im.naturalWidth || im.width); if (!ok) { GC_SP.clear(); }
  if (!GC.low) { GC.low = document.createElement('canvas'); GC.low.width = 640; GC.low.height = 360; }
  if (!m.dirty && m.inked) return GC.low; m.dirty = false; m.inked = !!ok;
  const g = GC.low.getContext('2d'), pr = game.profile, T = gcOf(pr), st = gcOpen(pr), seen = c => gcSeen(pr, c), z = m.z, big = z >= GC_V.big, X = v => m.cx + v * z, Y = v => m.cy + v * z, W = z >= 1.9 ? 3 : 1, plan = new Set(m.plan), sky = gcSky();
  g.imageSmoothingEnabled = false; g.drawImage(sky, Math.round(clamp(-60 + (m.cx - 318) * 0.12, -120, 0)), Math.round(clamp(-50 + (m.cy - 184) * 0.12, -100, 0)));
  const lit = n => gcLit(T, n), open = n => st.has(gcNeedStage(n)), ln = (a, b, p, q) => {
    const on = lit(a) && lit(b), way = !on && (plan.has(a) || plan.has(b)) && (plan.has(a) || lit(a)) && (plan.has(b) || lit(b)), A = [X(p[0]), Y(p[1]), X(q[0]), Y(q[1])];
    if (way) { gcLine(g, ...A, '#ffffff', W + 1); return; } if (on) gcLine(g, ...A, '#c07a20', W + 2); gcLine(g, ...A, on ? GC_INK : open(a) && open(b) ? '#8a96dc' : '#46508e', W);
  };
  GC_TIP.forEach((P, t) => ln(P.c * 7 + P.i, GC_T0 + t, gcPos(P.c, P.i), [P.x, P.y]));
  GC_E.forEach(([a, i, b, j]) => seen(a) && seen(b) && ln(a * 7 + i, b * 7 + j, gcPos(a, i), gcPos(b, j)));
  GC_C.forEach((C, c) => { if (seen(c)) for (let i = 0; i < 6; i++) ln(c * 7 + i, c * 7 + (i + 1) % 6, gcPos(c, i), gcPos(c, (i + 1) % 6)); });
  GC_TIP.forEach((P, t) => { const n = GC_T0 + t; gcPut(g, gcTipPic(P, lit(n), open(n), big, plan.has(n)), X(P.x), Y(P.y)); });
  GC_C.forEach((C, c) => {
    if (!seen(c)) return;
    const n = c * 7 + 6, op = open(n); gcPut(g, gcMidPic(C, lit(n), op, op && !lit(n) && (T.c[c] & 63) === 63, big, plan.has(n)), X(C.x), Y(C.y));
    for (let i = 0; i < 6; i++) { const p = gcPos(c, i); gcPut(g, gcStarPic(C.ty, lit(c * 7 + i), op, big, plan.has(c * 7 + i)), X(p[0]), Y(p[1])); }
  });
  const S = gcSelXY(m.sel);
  if (S) { const x = Math.round(X(S[0])), y = Math.round(Y(S[1])), q = m.sel.i != null ? (big ? 17 : 8) : m.sel.t != null ? (big ? 30 : 15) : Math.round(GC.RR * z + (big ? 18 : 9)), l = big ? 9 : 5, w = big ? 2 : 1; g.fillStyle = '#ffffff'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = x + a * q, py = y + b * q; g.fillRect(a < 0 ? px : px - l + w, py, l, w); g.fillRect(px, b < 0 ? py : py - l + w, w, l); } }
  return GC.low;
}
function gcBtn(B, label, main, off) {
  const [x, y, w, h] = B, hov = !off && hovered(x, y, w, h); ctx.fillStyle = off ? '#241a18' : main ? (hov ? '#8a5418' : '#6e4212') : hov ? '#4a3420' : '#2a1c14'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = off ? '#5a4c40' : hov ? '#fff0b0' : main ? '#ffd860' : GC_FR; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  let s = main && h > 17 ? 9 : 8; while (s > 7 && textW(label, s) > w - 6) s -= 0.5; text(label, x + w / 2, y + h / 2 + 0.3, off ? '#a89880' : main ? '#fff3b0' : '#f4e6c8', s);
}
const gcN = v => (Math.abs(v) < 100 && v % 1 ? (Math.round(v * 10) / 10).toString() : Math.round(v).toLocaleString('en-US'));
// a line of words that always fits: smaller first, never under 7
const gcFit = (s, x, y, w, col, size, al = 'left') => { while (size > 7 && textW(s, size) > w) size -= 0.5; text(s, x, y, col, size, al); };
function drawGC(game, m, now) {
  if (!m.s0) return;
  const pr = game.profile, g = gcOf(pr), st = gcStage(pr);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(gcPaint(game, m), 0, 0);
  // a star just lit: a soft bloom that fades
  if (m.fx.length) {
    m.fx = m.fx.filter(F => now - F.at < 700);
    for (const F of m.fx) { const k = (now - F.at) / 700; if (k < 0) continue; const n = F.n, C = GC_C[Math.floor(n / 7)], P = n >= GC_T0 ? [GC_TIP[n - GC_T0].x, GC_TIP[n - GC_T0].y] : n % 7 === 6 ? [C.x, C.y] : gcPos(Math.floor(n / 7), n % 7), big = n >= GC_T0 || n % 7 === 6, r = Math.round((big ? 14 : 6) * Math.min(1.8, m.z) * (0.6 + k * 0.7)); ctx.globalAlpha = (1 - k) * 0.55; gcDisc(ctx, Math.round(m.cx + P[0] * m.z), Math.round(m.cy + P[1] * m.z), r, '#fff6d0'); }
    ctx.globalAlpha = 1;
  }
  const bar = (y, h) => { ctx.fillStyle = 'rgba(16,9,7,0.94)'; ctx.fillRect(0, y, 640, h); ctx.fillStyle = GC_FR; ctx.fillRect(0, y ? y - 1 : h, 640, 1); }, box = (x, y, w, h) => { ctx.fillStyle = 'rgba(16,10,22,0.94)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = GC_FR; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };
  bar(0, 25); bar(338, 22);
  goldText('THE GREAT CONSTELLATION', 320, 13, 13, { spacing: 1 }); text(`${m.lit} of ${gcTotal(pr)} stars`, GC_B.x[0] - 8, 13, '#f4e6c8', 8, 'right'); gcBtn(GC_B.x, '✕');
  // the hero, and what the chosen stars would change
  box(8, 34, 146, 104); const face = game.world && game.world.player && typeof oneFace === 'function' ? oneFace(game.world.player) : null; ctx.fillStyle = '#4a2030'; ctx.fillRect(14, 40, 38, 36); ctx.imageSmoothingEnabled = false; if (face) ctx.drawImage(face, 15, 41, 36, 34); ctx.strokeStyle = GC_INK; ctx.strokeRect(14.5, 40.5, 37, 35);
  gcFit((pr.look && pr.look.name) || CLASSES[pr.cls].name, 58, 47, 92, '#ffffff', 9); text(`Lv ${pr.lv || 1}`, 58, 59, '#ffe08a', 8, 'left'); for (let i = 0; i < 4; i++) text('✦', 62 + i * 11, 70.5, i <= st && st ? '#8ad8ff' : '#5a5474', 9);
  ['a', 'g', 'l'].forEach((t, i) => {
    const y = 87 + i * 15, T = GC_TY[t], a = gcN(m.s0[i]), b = gcN(m.s1[i]), up = m.s1[i] > m.s0[i]; ctx.fillStyle = hexA(T.c, 0.28); ctx.fillRect(12, y, 138, 13); ctx.fillStyle = T.hi; GC_GL[t].forEach((row, j) => [...row].forEach((ch, q) => { if (ch === '#') ctx.fillRect(16 + q, y + 3 + j, 1, 1); }));
    text(T.N, 27, y + 7, '#ffffff', 8, 'left'); if (!up) { text(a, 146, y + 7, '#f4e6c8', 8, 'right'); return; } const w = textW(b, 8); text(b, 146, y + 7, '#8df09a', 8, 'right'); text('›', 142 - w, y + 6.6, '#ffffff', 8, 'right'); text(a, 135 - w, y + 7, '#f4e6c8', 8, 'right');
  });
  // the steps in which it opens
  { const O = gcOpen(pr), nm = ['', 'Inner sky', 'Outer ring', 'Far stars', 'New stars 1', 'New stars 2', 'New stars 3']; box(8, 200, 146, 129); [1, 2, 3, 4, 5, 6].forEach(s => { const y = 210 + (s - 1) * 18, on = O.has(s), c = on ? '#8ad8ff' : '#d8c8a8'; gcFit(nm[s], 14, y, 100, c, 8); gcFit(on ? 'open' : GC_WHEN[s], 148, y, 80, c, 8, 'right'); }); gcFit(O.size < 6 ? 'More open as you grow' : 'The whole sky is open', 81, 321, 138, '#ffe08a', 8, 'center'); }
  gcPanel(game, m, gcOpen(pr), g);
  // the purse
  box(480, 255, 152, 74); ['a', 'g', 'l', 's'].forEach((t, i) => { const y = 261 + i * 16.5; gcGem(ctx, t, 487, y, 1.4); text(GC_TY[t].sh, 504, y + 6, '#f4e6c8', 8, 'left'); text(g.sh[t].toLocaleString('en-US'), 626, y + 6, '#ffffff', 8.5, 'right'); });
  gcBtn(GC_B.auto, 'AUTO LIGHT', true); gcBtn(GC_B.back, 'Take back'); gcBtn(GC_B.how, 'How to get shards'); gcBtn(GC_B.minus, '−'); gcBtn(GC_B.plus, '+');
  gcFit(TOUCH.on ? 'Tap any star · drag to move · pinch to zoom' : 'Click any star, near or far · drag to move · wheel to zoom', 413, 349.5, 318, '#f4e6c8', 8, 'center');
  if (m.how) drawGCHow(game, m);
  ctx.restore();
}
// the right side: the chosen circle, star or road
function gcPanel(game, m, st, g) {
  const X = 480, Y = 34, W = 152, S = m.sel || { c: 0 }, L = m.plan, P = S.auto ? null : S.t != null ? GC_TIP[S.t] : GC_C[S.c], ty = S.t != null || S.auto ? 's' : P.ty, T = GC_TY[ty], top = S.t != null ? GC_T0 + S.t : S.auto ? -1 : S.c * 7 + (S.i != null ? S.i : 6), shut = !S.auto && !st.has(gcNeedStage(top)), lit = !S.auto && gcLit(g, top);
  zWindow(X, Y, W, 214, { fill: '#12143a' }); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05061a'; ctx.fillRect(X + 12, Y + 13, 26, 26); if (S.auto || S.i != null) gcGem(ctx, ty, X + 17, Y + 18, 2); else gcIcon(ctx, P.ic, X + 25, Y + 26, 2);
  const head = S.auto ? ['AUTO LIGHT', `${L.length} stars`] : S.i != null ? [L.length > 1 ? 'THE ROAD' : 'STAR', L.length > 1 ? `${L.length} stars` : `+1% ${T.n}`] : [S.t != null ? 'FAR STAR' : 'CIRCLE', P.name];
  text(head[0], X + 44, Y + 19, T.hi, 8, 'left'); gcFit(head[1], X + 44, Y + 32, 96, '#ffffff', 10);
  let y = Y + 51; const para = (s, col, gap = 3) => { for (const q of wrap(s, W - 26, 8)) { text(q, X + 13, y, col, 8, 'left'); y += 10.5; } y += gap; };
  const n3 = { a: 0, g: 0, l: 0 }; L.forEach(n => { if (n < GC_T0 && n % 7 !== 6) n3[GC_C[Math.floor(n / 7)].ty]++; }); const sum = ['a', 'g', 'l'].filter(k => n3[k]).map(k => `+${n3[k]}% ${GC_TY[k].n}`).join(', ');
  if (S.auto) { para('The best stars you can pay for now, the inner circles first.', '#f4e6c8'); if (sum) para(sum, '#8df09a'); }
  else if (S.i != null) { if (L.length > 1) para('Every star on the way is lit with it.', '#f4e6c8'); if (sum) para(sum, '#8df09a'); para(`Its circle's middle star: ${P.name}`, '#ffe08a'); }
  else { if (S.c != null) { para(`Each star: +1% ${T.n}`, T.hi); para(lit ? 'The middle star is lit:' : 'The middle, when all six are lit:', '#f4e6c8', 1); } para(P.d, '#ffe08a'); }
  const B = GC_B.go, cy = Y + 128;
  if (shut) { ctx.fillStyle = hexA(GC_FR, 0.5); ctx.fillRect(X + 12, cy - 6, W - 24, 1); y = cy + 6; para(`Opens at: ${GC_WHEN[gcNeedStage(top)]}`, '#8ad8ff'); gcBtn(B, 'NOT OPEN YET', true, true); return; }
  if (lit) { gcBtn(B, '✦ LIT ✦', true, true); return; }
  ctx.fillStyle = hexA(GC_FR, 0.5); ctx.fillRect(X + 12, cy - 6, W - 24, 1);
  const rows = ['a', 'g', 'l', 's'].filter(k => m.cost[k]), rh = rows.length > 3 ? 11 : 13; let ry = cy;
  const have = (v, need, yy) => text(`${gcN(v)} / ${gcN(need)}`, X + W - 13, yy, v >= need ? '#8df09a' : '#ff9a8a', 8, 'right');
  for (const k of rows) { gcGem(ctx, k, X + 13, ry, 1.1); text(GC_TY[k].sh.replace(' shards', ''), X + 26, ry + 4.6, '#f4e6c8', 8, 'left'); have(g.sh[k], m.cost[k], ry + 4.6); ry += rh; }
  { const gold = game.profile.gold || 0; text('Gold', X + 13, ry + 4.6, '#ffe08a', 8, 'left'); text(m.cost.gold.toLocaleString('en-US'), X + W - 13, ry + 4.6, gold >= m.cost.gold ? '#8df09a' : '#ff9a8a', 8, 'right'); }
  const c = m.can.length, all = c === L.length; if (!c && gcShort(game, m)) { gcBtn(B, 'HOW TO GET MORE', true); return; } gcBtn(B, !c ? 'NOT ENOUGH YET' : all ? (c === 1 ? 'LIGHT IT' : `LIGHT ${c} STARS`) : `LIGHT ${c} OF ${L.length}`, true, !c);
}
MAIN_MENU_UPDATE.gc = (g, m, d) => updateGC(g, m, d);
MAIN_MENU_DRAW.gc = (g, m, t) => drawGC(g, m, t);
// ---- where it is: the bag's STARS tab, in the place of TITLES, which is a row of the pause menu now, under JOURNAL (2026-12-25, the user:
// "Add titles from the bag to the setting tabs and place constellation there"). It waits for level 101 like ASCENSION, and stays
// after a Regression. Closing it goes back to the bag; Tab and [ ] turn to the bag's next or last tab.
{
  INV_TABS.splice(INV_TABS.findIndex(t => t.id === 'titles'), 1, { id: 'gc', label: '✦ STARS', col: GC.col }); INV_TABS.forEach((t, i) => { t.x = INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap); });
  INV_TAB_LOCK.gc = 'ascension';
  // (endgaterows.js keeps the whole list and trims it)
  const L = ROW_FULL.pause; L.splice(L.findIndex(o => o.id === 'journal') + 1 || L.length - 1, 0, { id: 'titles', title: 'TITLES', sub: 'Every title you can earn. Wear one for its passives', col: '#e8be64' }); ROW_GATE.pause.titles = 'log';
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('titles'); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(titlesMenu()); return; } } }
    return up(game, m, dt);
  };
}
function gcFromBag(game, bag, tab0) { bag.tab = tab0 === 'gc' ? 'deck' : tab0; const m = gcMenu(); m.bag = bag; mouse.click = false; game.closeMenu(); game.openMenu(m); }
// d: 0 back to the tab you came from, 1 / -1 the bag's tab after or before STARS
function gcClose(game, m, d = 0) {
  const b = m.bag; game.closeMenu(); if (!b) return;
  if (d) { const T = INV_TABS.filter(t => invTabOpen(game.profile, t.id)).map(t => t.id); Object.assign(b, { tab: T[(T.indexOf('gc') + d + T.length) % T.length], cur: 0, scroll: 0 }); }
  mouse.click = false; game.openMenu(b);
}

;
// ==== js/raidlevel.js ====
'use strict';
// RAID LEVELS (2026-12-25, the user: "add level to the raid, add a goddess in the raid room, she changes the level of the raid, base
// level is the level it's at, goes up to level 10, each level getting harder"). Shiren, Goddess of Trials, stands before the stained
// glass in every raid room. Level 1 is the raid as it was; each level gives the Behemoth more health and stronger, quicker attacks
// (OR_LV and orLvX in onlineraid.js, used in orStartFight). The room's host chooses, friends can look. A change clears everybody's
// READY, so nobody goes in at a level they did not see. The level stays from fight to fight, and goes
// with the room when another hunter takes it over. A new room starts at the level its host set last (the same day, the user: "it remembers the
// raid level you set, increase to level 15"): pr.oraid.lv. R.rlPick: chosen in this very room, so orMerge leaves a lone host here; a level
// that was only remembered does not keep hunters apart. pr.oraid.top: the highest level this hunter has beaten.
const RLV = { at: { x: 272, y: 206 }, near: 30, col: '#ffb0a8', win: { x: 96, y: 36, w: 448, h: 278 },
  says: ['How brave are you today, hunter?', 'The Behemoth listens to me. A little.', 'Rest first, if you need to. I will wait.', 'Every trial ends. So will this one.'] };
GODDESSES.raid = ['Shiren', 'Goddess of Trials', '']; GODDESS_HUE.raid = 0.0;
const rlvLevel = game => { const V = orView(game); return (V && V.rl) || 1; };
const rlvWait = game => { const V = orView(game); return !!V && V.ph === 'wait' && !V.resume && !orArena(game); };
const rlvKept = pr => Math.max(1, Math.min(OR_LV.max, Math.floor(orState(pr).lv) || 1));
const rlvCol = l => (l > 10 ? mixCol('#ff5a4a', '#c878ff', (l - 10) / 5) : l <= 1 ? OR_BOSS.col : mixCol(l <= 5 ? '#8fffb0' : '#ffd23f', l <= 5 ? '#ffd23f' : '#ff5a4a', l <= 5 ? (l - 2) / 3 : (l - 5) / 5));

// (her red, softened once: the recolouring makes it a pure, glaring red)
let rlvSoftBank = null;
function rlvSprite(x, y, k, now) {
  const B = goddessBank('raid'); if (!B) return;
  if (rlvSoftBank !== B.canvas) { rlvSoftBank = B.canvas; const g = B.canvas.getContext('2d'), I = g.getImageData(0, 0, B.canvas.width, B.canvas.height), d = I.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] > 120 && d[i] - Math.max(d[i + 1], d[i + 2]) > 90) { d[i] = Math.round(d[i] * 0.8); d[i + 1] = Math.min(255, d[i + 1] + 34); d[i + 2] = Math.min(255, d[i + 2] + 44); }
    g.putImageData(I, 0, 0); }
  drawGoddessSprite('raid', x, y, k, now);
}
// ---- her in the room, on every screen (like the Raid Trader)
function rlvObject() {
  return { x: RLV.at.x, y: RLV.at.y, bottom: RLV.at.y, rlv: true, rtr: true, draw: (o, now) => {   // (rtr: put away in the arena with the trader)
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(o.x - 8, o.y - 1, 16, 3); ctx.fillRect(o.x - 6, o.y - 2, 12, 5);
    rlvSprite(o.x, o.y + Math.sin(now / 800) * 1.2 - 1, 1, now);
  } };
}
{ const base = orRoomWorld; orRoomWorld = () => { const w = base(); w.objects.push(rlvObject()); return w; }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.or && !T2.ora) w.objects.push(rlvObject()); return w; }; }
const rlvNear = w => { const p = w && w.player; return !!p && !w.oraArena && !p.dead && Math.hypot(p.x - RLV.at.x, p.y - RLV.at.y) < RLV.near; };
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game) || game.world.oraArena) return;
    const s = `${GODDESSES.raid[0]} · Raid level ${rlvLevel(game)}`, y = RLV.at.y - 44, wv = textW(s, 7) + 12;
    ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RLV.at.x - wv / 2, y - 6, wv, 12, 4); ctx.fill(); text(s, RLV.at.x, y + 0.2, RLV.col, 7);
    if (rlvNear(w)) { const t = 'Enter: raid level', tw = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RLV.at.x - tw / 2, y - 20, tw, 12, 4); ctx.fill(); text(t, RLV.at.x, y - 13.8, '#ffffff', 7); }
  };
}
{
  const base = orKeys;
  orKeys = game => {
    if (!game.menu && rlvNear(game.world) && rlvWait(game) && hit('Enter', 'NumpadEnter')) { consume('Enter'); consume('NumpadEnter'); game.openMenu(rlvMenu(game)); return; }
    return base(game);
  };
}

// ---- her window: fifteen levels, what the chosen one does, one button
function rlvMenu(game) { return { type: 'orlevel', tab: 0, cur: rlvLevel(game) - 1, t: 0 }; }
const rlvTab = i => ({ x: RLV.win.x + 150 + i * 93, y: RLV.win.y + 14, w: 90, h: 20 });
const rlvCell = i => ({ x: RLV.win.x + 150 + (i % 5) * 56, y: RLV.win.y + 42 + Math.floor(i / 5) * 35, w: 50, h: 31 });
const rlvGo = () => ({ x: RLV.win.x + 150, y: RLV.win.y + RLV.win.h - 40, w: 188, h: 22 });
const rlvShut = () => ({ x: RLV.win.x + 346, y: RLV.win.y + RLV.win.h - 40, w: 80, h: 22 });
function rlvSet(game, l) {
  const R = game.world && game.world.oraid; if (!orHost(game) || !R || R.ph !== 'wait' || R.goAt || R.resume) return false;
  l = Math.max(1, Math.min(OR_LV.max, l)); orState(game.profile).lv = l; R.rlPick = true; game.save(); if (l === (R.rl || 1)) return true;
  const any = Object.keys(R.ready).length; R.rl = l; R.ready = {}; R.cd = 0; R.go = false;
  orSay(game, `RAID LEVEL ${l}${any ? ' · press READY again' : ''}`); return true;
}
function updateRlv(game, m, dt) {
  m.t += dt || 0; const k = navInput(), host = orHost(game);
  if (!orIn(game) || !rlvWait(game)) { game.closeMenu(); return; }   // (the gate opened)
  const S = rlvShut(), B = rlvGo();
  if (k.back || clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; game.closeMenu(); return; }
  for (let i = 0; i < 3; i++) { const Q = rlvTab(i); if (clicked(Q.x, Q.y, Q.w, Q.h)) { m.tab = i; mouse.click = false; } }
  if (hit('KeyQ')) m.tab = (m.tab + 2) % 3; else if (hit('Tab', 'KeyE')) m.tab = (m.tab + 1) % 3;
  if (m.tab) { if (k.ok || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; (m.tab === 2 ? zcBuyOrUse : xcBuyOrUse)(game); } return; }
  const N = OR_LV.max; if (k.l) m.cur = (m.cur + N - 1) % N; if (k.r) m.cur = (m.cur + 1) % N; if (k.u) m.cur = (m.cur + N - 5) % N; if (k.d) m.cur = (m.cur + 5) % N;
  for (let i = 0; i < OR_LV.max; i++) { const C = rlvCell(i); if (clicked(C.x, C.y, C.w, C.h)) { m.cur = i; mouse.click = false; } }
  if (host && (k.ok || clicked(B.x, B.y, B.w, B.h))) { mouse.click = false; if (rlvSet(game, m.cur + 1)) { if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.closeMenu(); } }
}
function drawRlv(game, m, now) {
  const W = RLV.win, G = GODDESSES.raid, V = orView(game), at = rlvLevel(game), l = m.cur + 1, col = rlvCol(l), top = orState(game.profile).top || 0, host = orHost(game), ax = W.x + 76;
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(W.x, W.y, W.w, W.h);
  // her, large
  const gl = ctx.createRadialGradient(ax, W.y + 88, 6, ax, W.y + 88, 62); gl.addColorStop(0, 'rgba(255,150,140,0.26)'); gl.addColorStop(1, 'rgba(255,150,140,0)'); ctx.fillStyle = gl; ctx.fillRect(W.x + 12, W.y + 24, 128, 128);
  ctx.save(); ctx.imageSmoothingEnabled = false; rlvSprite(ax, W.y + 138 + Math.sin(now / 900) * 1.5, 3, now); ctx.restore();
  goldText(G[0].toUpperCase(), ax, W.y + 164, 11, { spacing: 1 }); text(G[1], ax, W.y + 178, RLV.col, 7);
  wrap(`"${RLV.says[Math.floor(now / 9000) % RLV.says.length]}"`, 116, 7).slice(0, 4).forEach((s, i) => text(s, ax, W.y + 196 + i * 11, '#e8e2cf', 7));
  ['RAID LEVEL', 'EXP CARD', 'Z COIN CARD'].forEach((s, i) => popupButton({ ...rlvTab(i), label: s, primary: m.tab === i, col: i ? '#ffd23f' : RLV.col }, now));
  if (m.tab) { drawXcShop(game, m, now); return; }
  for (let i = 0; i < OR_LV.max; i++) {
    const C = rlvCell(i), n = i + 1, on = i === m.cur, cc = rlvCol(n), hov = hovered(C.x, C.y, C.w, C.h);
    ctx.fillStyle = on ? mixCol(cc, '#1a100a', 0.66) : hov ? 'rgba(74,52,32,0.95)' : 'rgba(30,20,13,0.92)'; rrect(ctx, C.x, C.y, C.w, C.h, 4); ctx.fill();
    ctx.strokeStyle = on ? cc : hexA(cc, 0.45); ctx.lineWidth = on ? 1.6 : 0.9; rrect(ctx, C.x + 0.5, C.y + 0.5, C.w - 1, C.h - 1, 4); ctx.stroke();
    text(String(n), C.x + C.w / 2, C.y + (n === at || n <= top ? 11 : 16), on ? '#ffffff' : cc, 14);
    if (n === at) text('NOW', C.x + C.w / 2, C.y + 24, '#ffe9a8', 7); else if (n <= top) text('✓', C.x + C.w / 2, C.y + 24, '#8fffb0', 8);
  }
  // what it does
  const y0 = W.y + 150, x0 = W.x + 150, pc = q => `+${Math.round((orLvX(q, l) - 1) * 100)}%`;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, x0, y0, 276, 80, 5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.5); ctx.lineWidth = 0.9; rrect(ctx, x0 + 0.5, y0 + 0.5, 275, 79, 5); ctx.stroke();
  text(`LEVEL ${l}`, x0 + 10, y0 + 12, col, 8, 'left'); text(top ? `Highest win: level ${top}` : 'No raid win yet', x0 + 266, y0 + 12, '#c9c1a8', 7, 'right');
  [['Behemoth health', 'hp'], ['Behemoth attack', 'atk'], ['Attack speed', 'haste']].forEach(([s, q], i) => {
    const y = y0 + 28 + i * 14; text(s, x0 + 10, y, '#f0e8d8', 7.5, 'left'); text(l === 1 ? 'normal' : pc(q), x0 + 266, y, l === 1 ? '#c9c1a8' : col, 7.5, 'right');
  });
  text('Coins for each win', x0 + 10, y0 + 70, '#ffe9a8', 7.5, 'left'); { const s = `${orPay(l)} R`; text(s, x0 + 266, y0 + 70, '#ffd23f', 8, 'right'); drawRTok(x0 + 258 - textW(s, 8), y0 + 69.5, 11); }
  if (host) popupButton({ ...rlvGo(), label: l === at ? `STAY ON LEVEL ${l}` : `SET LEVEL ${l}  [Enter]`, primary: true, col }, now);
  else text('The room\'s host chooses the level', x0 + 94, rlvGo().y + 11, '#ffe9a8', 7.5);
  popupButton({ ...rlvShut(), label: 'CLOSE' }, now);
}
MAIN_MENU_UPDATE.orlevel = (g, m, d) => updateRlv(g, m, d);
MAIN_MENU_DRAW.orlevel = (g, m, n) => drawRlv(g, m, n);

// ---- THE GOLDEN EXP CARD (the same day, the user: "the goddess sells a key item, it's a golden card that passively gains exp, clicking
// on it in inventory gives you the option to absorb the exp or do it later", "the card has an R coin, only obtainable from that goddess,
// cost 150 coin"). A KEY item (the bag's KEY page). It fills by the real clock, also while the game is closed: one whole bar of the
// hero's own level in XC.fill ms, and holds no more than that. At level 101 the EXP goes to Ascension, as any EXP does.
const XC = { price: 150, fill: 8 * 3600000, col: '#ffd23f', art: 'assets/chance_float.png' };
const xcOf = pr => (pr && pr.keyItems && pr.keyItems.xpcard) || null;
const xcMax = pr => expBarNeed(pr);
function xcTick(pr) {   // what it holds now
  const S = xcOf(pr); if (!S) return 0; const now = Date.now(), cap = xcMax(pr), gone = Math.max(0, now - (S.at || now));
  S.xp = Math.min(cap, (+S.xp || 0) + gone / XC.fill * cap); S.at = now; return Math.floor(S.xp);
}
const xcFull = pr => xcTick(pr) >= xcMax(pr) - 1;
const xcLeft = pr => { const ms = (1 - Math.min(1, xcTick(pr) / xcMax(pr))) * XC.fill, M = Math.ceil(ms / 60000), h = Math.floor(M / 60), q = M % 60; return h ? `${h} h ${q} min` : `${q} min`; };
function drawXpCard(cx, cy, h, now, zc) {   // (zc: the Golden Z Coin Card's face, a Z coin and COIN)
  const im = img(XC.art), w = h * 214 / 289; if (!im || !im.complete || !im.naturalWidth) return;
  const k = 0.5 + 0.5 * Math.sin(now / 800);
  ctx.save(); ctx.shadowColor = '#ffd25a'; ctx.shadowBlur = (h > 60 ? 6 + 4 * k : 2 + 2 * k) * RES; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
  // (measured in the 214 x 289 art: the picture window's middle, and the name plate's)
  // (in the bag the card is 45 high: the coin stays inside its window and the plate is too small for a word)
  // (one size on both cards, 2026-12-25, the user: "make the R coin the same size as the Z coin card's")
  (zc ? drawZTok : drawRTok)(cx, cy - h / 2 + h * 107 / 289, Math.round(h * 0.373)); if (h > 60) text(zc ? 'COIN' : 'EXP', cx, cy - h / 2 + h * 203 / 289, '#fff4c8', 7);
}
function xcAsk(game) {
  const pr = game.profile, n = xcTick(pr);
  if (n < 1) { rlvTell(game, 'The Golden EXP Card is empty · it fills by itself', '#c9c1a8'); return; }
  zAsk({ title: 'ABSORB THE EXP?', name: `${n.toLocaleString('en-US')} EXP`, nameCol: '#ffe27a', lines: [xcFull(pr) ? 'The card is full' : `It keeps filling: full in ${xcLeft(pr)}`], yes: 'ABSORB', no: 'LATER', col: XC.col, onYes: () => {
    const got = xcTick(pr), S = xcOf(pr); if (!S || got < 1) return; S.xp = 0; S.at = Date.now();
    game.gainExp(got); rlvTell(game, `Absorbed ${got.toLocaleString('en-US')} EXP from the Golden EXP Card`, '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
function rlvTell(game, s, col) { const m = game.menu; if (m && m.type === 'orlevel') m.say = { s, col, at: performance.now() }; else game.toast(s, col); }
function xcBuyOrUse(game) {
  const pr = game.profile; if (xcOf(pr)) { xcAsk(game); return; }
  if (rTok(pr) < XC.price) { rlvTell(game, `You have ${rTok(pr)} of ${XC.price} R · a raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R`, '#ff9a8a'); return; }
  zAsk({ title: `BUY · ${XC.price} R`, name: 'Golden EXP Card', nameCol: '#ffe27a', lines: ['It gathers EXP for you, day and night', `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: XC.col, onYes: () => {
    if (xcOf(pr) || rTok(pr) < XC.price) return; pr.rtok = rTok(pr) - XC.price; keyItems(pr).xpcard = { xp: 0, at: Date.now() };
    rlvTell(game, 'The Golden EXP Card is yours: bag, KEY page', '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
// THE GOLDEN Z COIN CARD (2026-12-25, the user: "the raid boss room goddess also sells a Z coin card, same as the R, but it passively
// gains coins up to 100 when full"; asked which coin, the user chose Z coins). The same price, clock and KEY page as the EXP card:
// ZC.max summon coins in ZC.fill ms, and no more until they are collected. pr.keyItems.zcoincard = { n, at }, n with its fraction.
const ZC = { price: 150, max: 100, fill: 8 * 3600000 };
const zcOf = pr => (pr && pr.keyItems && pr.keyItems.zcoincard) || null;
function zcTick(pr) {   // whole coins it holds now
  const S = zcOf(pr); if (!S) return 0; const now = Date.now();
  S.n = Math.min(ZC.max, (+S.n || 0) + Math.max(0, now - (S.at || now)) / ZC.fill * ZC.max); S.at = now; return Math.floor(S.n + 1e-6);
}
const zcFull = pr => zcTick(pr) >= ZC.max;
const zcLeft = pr => { zcTick(pr); const M = Math.ceil((1 - zcOf(pr).n / ZC.max) * ZC.fill / 60000), h = Math.floor(M / 60), q = M % 60; return h ? `${h} h ${q} min` : `${q} min`; };
const zcWord = n => `${n} Z coin${n === 1 ? '' : 's'}`;
function drawZTok(cx, cy, s) {   // the Z summon coin (assets/coins.png, frame 8: the R coin's own outline, so the two are exactly one size)
  const im = img('assets/coins.png'); if (!im || im.complete === false || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, COIN_ICON * 32, 0, 32, 32, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s); ctx.restore();
}
function zcAsk(game) {
  const pr = game.profile, n = zcTick(pr);
  if (n < 1) { rlvTell(game, 'The Golden Z Coin Card is empty · it fills by itself', '#c9c1a8'); return; }
  zAsk({ title: 'COLLECT THE COINS?', name: zcWord(n), nameCol: '#ffe27a', lines: [zcFull(pr) ? 'The card is full' : `It keeps filling: full in ${zcLeft(pr)}`], yes: 'COLLECT', no: 'LATER', col: XC.col, onYes: () => {
    const got = zcTick(pr), S = zcOf(pr); if (!S || got < 1) return; S.n = Math.max(0, S.n - got); S.at = Date.now();
    pr.coins = (pr.coins || 0) + got; rlvTell(game, `+${zcWord(got)} from the Golden Z Coin Card`, '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
function zcBuyOrUse(game) {
  const pr = game.profile; if (zcOf(pr)) { zcAsk(game); return; }
  if (rTok(pr) < ZC.price) { rlvTell(game, `You have ${rTok(pr)} of ${ZC.price} R · a raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R`, '#ff9a8a'); return; }
  zAsk({ title: `BUY · ${ZC.price} R`, name: 'Golden Z Coin Card', nameCol: '#ffe27a', lines: ['It gathers Z coins for you, day and night', `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: XC.col, onYes: () => {
    if (zcOf(pr) || rTok(pr) < ZC.price) return; pr.rtok = rTok(pr) - ZC.price; keyItems(pr).zcoincard = { n: 0, at: Date.now() };
    rlvTell(game, 'The Golden Z Coin Card is yours: bag, KEY page', '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
// ONE OF EACH FOR A HERO (the same day, the user: "once players buy the Z card or EXP card, unable to buy another one, big sold out
// sticker"): the red sticker lies over the card she sold, and her button only takes out what yours holds.
function drawSoldOut(cx, cy, w, h) {
  const box = (q, col) => { const a = w / 2 - q, b = h / 2 - q; ctx.fillStyle = col; ctx.fillRect(-a + 3, -b, a * 2 - 6, b * 2); ctx.fillRect(-a, -b + 3, a * 2, b * 2 - 6); };
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12);
  ctx.save(); ctx.translate(2, 3); box(0, 'rgba(0,0,0,0.5)'); ctx.restore();
  box(0, '#3a0a0c'); box(1.5, '#fff0d0'); box(4, '#c8242c'); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-w / 2 + 7, -h / 2 + 4, w - 14, 5);
  text('SOLD OUT', 0, 1, '#ffffff', h * 0.6); ctx.restore();
}
function drawXcShop(game, m, now) {
  const zc = m.tab === 2, W = RLV.win, pr = game.profile, own = zc ? zcOf(pr) : xcOf(pr), price = zc ? ZC.price : XC.price, x0 = W.x + 150, y0 = W.y + 51, w0 = 276, h0 = 170;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, x0, y0, w0, h0, 5); ctx.fill(); ctx.strokeStyle = hexA(XC.col, 0.45); ctx.lineWidth = 0.9; rrect(ctx, x0 + 0.5, y0 + 0.5, w0 - 1, h0 - 1, 5); ctx.stroke();
  drawXpCard(x0 + 52, y0 + 70, 100, now, zc);
  const tx = x0 + 106; text(zc ? 'Golden Z Coin Card' : 'Golden EXP Card', tx, y0 + 18, '#ffe27a', 9, 'left'); text('KEY ITEM', tx, y0 + 31, '#8fffb0', 7, 'left');
  if (!own) wrap(zc ? `Gathers Z coins for summons by itself, even while the game is closed. It holds ${ZC.max}. Open it in your bag to collect them.` : 'Gathers EXP by itself, even while the game is closed. Open it in your bag to absorb the EXP, or leave it for later.', w0 - 116, 7.5).slice(0, 6).forEach((s, i) => text(s, tx, y0 + 46 + i * 12, '#f0e8d8', 7.5, 'left'));
  if (own) {
    text('Yours. She sells one to each hero.', tx, y0 + 114, '#ffe9a8', 7.5, 'left'); drawSoldOut(x0 + w0 / 2, y0 + 72, 224, 46);
    const n = zc ? zcTick(pr) : xcTick(pr), k = clamp(n / (zc ? ZC.max : xcMax(pr)), 0, 1), full = zc ? zcFull(pr) : xcFull(pr);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + 12, y0 + 136, w0 - 24, 7); ctx.fillStyle = XC.col; ctx.fillRect(x0 + 12, y0 + 136, Math.round((w0 - 24) * k), 7);
    text(zc ? `${n} / ${ZC.max} Z coins inside` : `${n.toLocaleString('en-US')} EXP inside`, x0 + 12, y0 + 155, '#ffffff', 7.5, 'left'); text(full ? 'FULL' : `full in ${zc ? zcLeft(pr) : xcLeft(pr)}`, x0 + w0 - 12, y0 + 155, '#ffe9a8', 7.5, 'right');
  } else {
    text(zc ? `Full after eight hours: ${ZC.max} Z coins` : 'Full after eight hours: one whole level bar', x0 + w0 / 2, y0 + 137, '#c9c1a8', 7);
    const s = `${price} R`, b = `you have ${rTok(pr)}`; drawRTok(x0 + 22, y0 + 154, 13); text(s, x0 + 32, y0 + 154.5, rTok(pr) >= price ? '#ffd23f' : '#ff9a8a', 9, 'left'); text(b, x0 + w0 - 12, y0 + 154.5, '#e8e2cf', 7.5, 'right');
  }
  popupButton({ ...rlvGo(), label: own ? (zc ? 'COLLECT THE COINS  [Enter]' : 'ABSORB THE EXP  [Enter]') : `BUY · ${price} R  [Enter]`, primary: !!own || rTok(pr) >= price, col: XC.col }, now);
  popupButton({ ...rlvShut(), label: 'CLOSE' }, now);
  const S = m.say; if (S && performance.now() - S.at < 4000) { const wv = Math.min(W.w - 20, textW(S.s, 7.5) + 20), y = W.y + W.h + 14; ctx.fillStyle = 'rgba(12,8,5,0.94)'; rrect(ctx, VW / 2 - wv / 2, y - 8, wv, 16, 4); ctx.fill(); ctx.strokeStyle = hexA(S.col, 0.7); ctx.lineWidth = 1; rrect(ctx, VW / 2 - wv / 2 + 0.5, y - 7.5, wv - 1, 15, 4); ctx.stroke(); text(S.s, VW / 2, y + 0.3, S.col, 7.5); }
}
// (messages wait until her window closes, like the Raid Trader's)
{ const base = drawToasts; drawToasts = (...a) => { const g = window.GAME, m = g && g.menu; if (!m || m.type !== 'orlevel') return base(...a); const T = g.toasts; g.toasts = []; try { return base(...a); } finally { g.toasts = T; } }; }
// its row on the bag's KEY page (raidtrader.js: e.use is what Enter or a second tap does; e.art draws its picture)
{ const base = rtrKeyList; rtrKeyList = pr => {
  const L = base(pr);
  if (zcOf(pr)) { const n = zcTick(pr); L.unshift({ id: 'zcoincard', name: 'Golden Z Coin Card', col: '#ffe27a', art: (x, y) => drawXpCard(x, y, 45, performance.now(), true), line: `${n} / ${ZC.max} Z coins${zcFull(pr) ? ' · FULL' : ''} · Enter: collect`,
    desc: zcFull(pr) ? 'Full. Collect the coins so it can fill again.' : `Fills by itself. Full in ${zcLeft(pr)}.`, use: g => zcAsk(g) }); }
  if (!xcOf(pr)) return L; const n = xcTick(pr);
  L.unshift({ id: 'xpcard', name: 'Golden EXP Card', col: '#ffe27a', art: (x, y) => drawXpCard(x, y, 45, performance.now()), line: `${n.toLocaleString('en-US')} EXP${xcFull(pr) ? ' · FULL' : ''} · Enter: absorb`,
    desc: xcFull(pr) ? 'Full. Absorb it now, or keep it for later: it holds one whole level bar.' : `Fills by itself. Full in ${xcLeft(pr)}.`, use: g => xcAsk(g) });
  return L;
}; }
// FULL CARDS TELL YOU (2026-12-27, the user: "reminder when golden exp and z coin is full"): a message when one fills up, again every XCF.again ms while
// it stays full, and a gold icon among your effects (buffbar.js) until you empty it.
const XCF = { every: 3000, again: 900000, at: {} };
const xcfList = pr => { const L = []; if (!pr) return L; if (xcOf(pr) && xcFull(pr)) L.push({ key: 'fullxp', name: 'Golden EXP Card is full', does: 'Bag, KEY page: absorb the EXP' }); if (zcOf(pr) && zcFull(pr)) L.push({ key: 'fullzc', name: 'Golden Z Coin Card is full', does: 'Bag, KEY page: collect the coins' }); return L; };
setInterval(() => {
  const g = window.GAME, pr = g && g.profile; if (!pr || (g.scene !== 'world' && g.scene !== 'hub') || (g.scene === 'world' && g.menu)) return;
  const now = Date.now(), L = xcfList(pr); for (const k in XCF.at) if (!L.some(q => q.key === k)) delete XCF.at[k];
  const q = L.find(e => !(now - XCF.at[e.key] < XCF.again)); if (q) { XCF.at[q.key] = now; g.toast(`${q.name.replace(' is', '')}! See Bag, KEY page`, '#ffe27a'); }
}, XCF.every);

;
// ==== js/guardsign.js ====
'use strict';
// THE GUARDIANS EXPLAIN THEMSELVES (2026-12-25, the user: "when new players play the game they are confused why they can't kill the
// boss"; "just the guardians"; BUILD IT). A zone's Guardian takes no damage until the hero has its level AND its Seal Key
// (journey.js updateJourney), and the line that said so was hidden behind its own name. Now, while it is warded:
//   a sign over it lists both needs with a tick or a cross, its bars are grey with a lock, a hit says NO DAMAGE (combat.js),
//   it stands still and attacks nobody, partners leave it alone (combat.js nearestEnemy), and the first hit on each one opens a
//   short talk box that says what to do next (pr.gwTold). a.wardNeed = [zone, the hero's level, has the key] is set here each
//   frame and sent to co-op friends (net.js gw): the host's own level and key count there.
const GWS = { near: 380, col: '#d8b8ff', ok: '#8fffb0', no: '#ff9a8a', w: 74, wait: 500 };
const gwLocked = a => !!(a && a.guardian != null && a.ward);
const gwName = a => (KITS[a.kit] || {}).name || a.label || 'The Guardian';
const gwChapter = zi => CHAPTERS.findIndex(C => C.zone === zi);
// where to go for its key: the Keeper only comes out once the chapter has reached that step
function gwKeyHow(pr, zi) {
  const ci = gwChapter(zi), C = CHAPTERS[ci]; if (!C) return '';
  const S = storyState(pr), A = keeperArea(zi), deep = A ? areaName(A.R) : 'the road', keeper = `The Key Keeper holds it, in the Depths below ${deep}.`;
  if (S.ch < ci) return `${keeper} First finish ${CHAPTERS[S.ch].title}.`;
  if (S.step < 0) return `${keeper} To begin, talk to the ${C.giver.name}${C.giver.town == null ? ' in Hearthvale' : ''}.`;
  const st = C.steps[S.step];
  if (st && st.id !== 'key' && C.steps.findIndex(q => q.id === 'key') > S.step) return `${keeper} Your next step on the way: ${stepText(st, C)}.`;
  return `${keeper} Go down there and beat it.`;
}
function gwExplain(game, zi, m) {
  const pr = game.profile, need = GUARDIAN_LV[zi], C = CHAPTERS[gwChapter(zi)], lvOk = (pr.lv || 1) >= need, keyOk = storyKeyOk(pr, zi), L = [];
  if (!lvOk) L.push(`Reach level ${need}. You are level ${pr.lv || 1}: defeat monsters and finish quests to grow.`);
  if (!keyOk && C) L.push(`Find the ${C.key}. ${gwKeyHow(pr, zi)}`);
  if (!L.length) return;
  const all = [`A seal protects ${gwName(m)}, so nothing can hurt it yet. You need ${L.length > 1 ? 'two things' : 'one more thing'} first.`, ...L];
  const D = dialogMenu(`${gwName(m)} · Guardian`, all[0], null); D.pages = all.slice(1); game.openMenu(D);
}
// a hit on a warded Guardian (combat.js): the word over it, and the talk box the first time
function gwHit(world, att, def) {
  floatText(world, def.x + 30, def.y - 2, 'NO DAMAGE', '#e8d8ff', 9);
  const G = window.GAME, pr = G && G.profile; if (!pr || G.world !== world || att !== world.player || (pr.gwTold && pr.gwTold[def.guardian])) return;
  (pr.gwTold = pr.gwTold || {})[def.guardian] = 1; G.gwAsk = { m: def, t: GWS.wait };
}
{
  const base = updateJourney;
  updateJourney = (game, w, dt) => {
    const r = base(game, w, dt), pr = game.profile;
    for (const G of w.guardians || []) { const m = G.m; if (m) m.wardNeed = gwLocked(m) && !m.dead ? [G.zi, pr.lv || 1, storyKeyOk(pr, G.zi) ? 1 : 0] : null; }
    const Q = game.gwAsk;
    if (Q && (Q.t -= dt) <= 0) { game.gwAsk = null; if (gwLocked(Q.m) && !Q.m.dead) {
      // (a menu would stop the game for a friend too: in co-op the same words come as messages)
      if (netGuestList(game).length) { const C = CHAPTERS[gwChapter(Q.m.guardian)]; game.toast(`${gwName(Q.m)} can't be hurt yet: reach level ${GUARDIAN_LV[Q.m.guardian]}${C ? ` and find the ${C.key}` : ''}`, GWS.col); }
      else if (!game.menu) gwExplain(game, Q.m.guardian, Q.m); else game.gwAsk = { m: Q.m, t: GWS.wait };
    } }
    return r;
  };
}
// calm until it can be fought
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => { if (!gwLocked(m)) return ai(world, m, dt); m.windup = null; m.chasing = false; m.vx = m.vy = 0; if (m.state === 'free') setAnim(m, 'idle', true); };
  // (the GUARD CRUSHER runs on its own clock in updateActor, guard.js: it must not wind up either)
  const gc = guardCrushTick;
  guardCrushTick = (world, a, dt) => { if (!gwLocked(a)) return gc(world, a, dt); a.crushWind = 0; a.crushT = null; };
  const kt = bossKitTick;
  bossKitTick = (world, a, dt) => { if (!gwLocked(a)) return kt(world, a, dt); a.hazards = []; if (a.fadeT > 0 || a.alpha < 1) { a.fadeT = 0; a.alpha = 1; } };
}
// ---- the sign (over the night's tint and every name near it)
function gwMark(x, y, ok) {   // a small pixel tick or cross
  ctx.fillStyle = ok ? GWS.ok : GWS.no;
  for (const [dx, dy] of ok ? [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]] : [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]]) ctx.fillRect(x + dx, y + dy, 1.4, 1.4);
}
function gwLock(x, y) {   // a grey padlock, 7 x 8
  ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x + 1, y, 5, 1); ctx.fillRect(x + 1, y, 1, 4); ctx.fillRect(x + 5, y, 1, 4); ctx.fillRect(x, y + 3, 7, 5);
  ctx.fillStyle = '#4a4656'; ctx.fillRect(x + 3, y + 5, 1, 2);
}
function gwSign(a) {
  const G = window.GAME, w = G && G.world, p = w && w.player; if (!p || Math.hypot(p.x - a.x, p.y - a.y) > GWS.near) return;
  const [zi, lv, key] = a.wardNeed, need = GUARDIAN_LV[zi], C = CHAPTERS[gwChapter(zi)], who = G.net && G.net.role === 'guest' ? 'the host is' : 'you are';
  const rows = [[lv >= need, lv >= need ? `Level ${need}` : `Level ${need} · ${who} ${lv}`]]; if (C) rows.push([!!key, `${C.key}${key ? '' : ' · not found'}`]);
  const title = `GUARDIAN · ${gwName(a)}`, W = Math.ceil(Math.max(textW(title, 7.5), ...rows.map(r => textW(r[1], 7) + 12)) + 16), H = 30 + rows.length * 11;
  let y = Math.round(a.y - (a.h || 26) * (a.scale || 1) + 4 - H); if (w.cam) y = Math.max(y, Math.round(w.cam.y + 83 / (w.zoom || ZOOM)));
  let x = Math.round(a.x - W / 2);
  // (your buff icons stand under the health bar: the sign steps below them, 2026-12-27)
  { const z = w.zoom || ZOOM, R = typeof BROW !== 'undefined' && BROW.rect; if (w.cam && R && (x - w.cam.x) * z < R.x + R.w && (x + W - w.cam.x) * z > R.x) y = Math.max(y, Math.round(w.cam.y + (R.y + R.h + 2) / z));
    if (w.cam && typeof RADAR !== 'undefined' && SET.radar !== false) { const q = RADAR.at(), r = RADAR.r + 3, X = (x - w.cam.x) * z, Y = (y - w.cam.y) * z; if (X < q.x + r && X + W * z > q.x - r && Y < q.y + r && Y + H * z > q.y - r) x = Math.round(w.cam.x + (q.x + r) / z); } }   // (and beside the round map)
  const mx = x + W / 2;
  ctx.save(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(18,12,30,0.92)'; rrect(ctx, x, y, W, H, 4); ctx.fill(); ctx.strokeStyle = 'rgba(200,160,255,0.85)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 4); ctx.stroke();
  text(title, mx, y + 8.5, '#ffd24a', 7.5);
  // its health, grey and locked
  const bw = GWS.w, bx = Math.round(mx - bw / 2 + 5), by = y + 16; ctx.fillStyle = PIXBAR.line; pxRound(bx, by, bw - 10, 8, 2); ctx.fillStyle = '#8c8a98'; pxRound(bx + 2, by + 2, bw - 14, 4, 1); ctx.fillStyle = '#b4b2c0'; ctx.fillRect(bx + 4, by + 2, bw - 18, 1);
  gwLock(bx - 10, by);
  rows.forEach(([ok, s], i) => { const ry = y + 31.5 + i * 11; gwMark(x + 8, ry - 3, ok); text(s, x + 19, ry, ok ? GWS.ok : '#ffffff', 7, 'left'); });
  ctx.restore();
}
{
  const base = drawNameplate;
  drawNameplate = function (a, y, now) {
    if (!gwLocked(a) || !a.wardNeed) return base.apply(this, arguments);
    a.plateBox = null; const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => gwSign(a));
  };
}

;
// ==== js/shardshop.js ====
'use strict';
// SHARDS FROM THE GODDESS (2026-12-25, the user: "able to trade gold or souls for shards when talking to goddess, price accordingly").
// A SHARDS tab in the store of every goddess of the Wilds: red, blue or green shards of the Great Constellation (constellation.js), 1, 5
// or 10 at a time. Dream stars are not sold: they stay a prize.
// The price, for ONE shard (the same day, the user: "this is end game they should cost alot for 1 and add ability to trade souls and food
// items off any kind 1000 of any kind for 1"; the first try, 1,000 G or 30 Souls each, was far too cheap): 50,000 G, or 1,500 Souls (a summon
// coin is 40 Souls or 1,250 G, so about the same), or 1,000 of any one food, from the bag and My Chest together. No daily limit.
// Traveller's Luck adds nothing to bought shards.
const SHSH = { gold: 50000, souls: 1500, food: 1000, n: [1, 5, 10], ks: ['a', 'g', 'l'], pays: ['gold', 'souls', 'food'] };
const SHSH_TAB = GD.tabs.push('SHARDS') - 1;
const shY = () => GD.y + 46;
const shPay = i => [gdX0() + i * (gdW() + 4) / 3, shY() + 38, (gdW() + 4) / 3 - 4, 20];
const shRow = i => [gdX0(), shY() + 64 + i * 34, gdW(), 30];
const shNum = i => [gdX0() + 92 + i * 85, shY() + 168, 81, 20];
const shArrow = i => [i ? gdX0() + gdW() - 34 : gdX0(), shY() + 194, 34, 24];   // the food before and after
const shBuy = () => ({ x: gdX0() + gdW() / 2 - 100, y: shY() + 227, w: 200, h: 24 });
const shWay = m => SHSH.pays[m.shP || 0];
const shCost = m => SHSH.n[m.shN || 0] * SHSH[shWay(m)];
// every food you have (crops, dishes, meat, fish; never seeds, tools or rare things), the biggest pile first; what is picked stays picked while there is any
const shFoodHave = (pr, f) => itemCount(pr, f) + ((pr.pantry || {})[f] || 0);
const shFoods = pr => [...new Set([...Object.keys(pr.items || {}), ...Object.keys(pr.pantry || {})])].filter(f => ITEMS[f] && ['crop', 'food'].includes(ITEMS[f].kind) && shFoodHave(pr, f) > 0).sort((a, b) => shFoodHave(pr, b) - shFoodHave(pr, a) || (a < b ? -1 : 1));
const shFood = (pr, m) => { const L = shFoods(pr); if (!L.includes(m.shF)) m.shF = L[0] || null; return m.shF; };
const shSum = (v, way, f) => `${v.toLocaleString('en-US')} ${way === 'gold' ? 'G' : way === 'souls' ? 'Souls' : f ? matName(f) : 'of one food'}`;
const shHas = (pr, way, f) => (way === 'food' ? (f ? shFoodHave(pr, f) : 0) : pr[way] || 0);
const shName = (k, n) => (n === 1 ? GC_TY[k].sh.slice(0, -1) : GC_TY[k].sh).toLowerCase();
function shStep(pr, m, d) { const L = shFoods(pr); if (L.length) m.shF = L[(L.indexOf(shFood(pr, m)) + d + L.length) % L.length]; }
function shAsk(game, m) {
  const pr = game.profile, k = SHSH.ks[m.cur || 0], T = GC_TY[k], n = SHSH.n[m.shN || 0], way = shWay(m), f = way === 'food' ? shFood(pr, m) : null, cost = shCost(m), have = shHas(pr, way, f);
  if (have < cost) { game.toast(way === 'food' && !f ? 'No food in your bag or chest to trade' : `${n} ${shName(k, n)}: ${shSum(cost, way, f)} (you have ${have.toLocaleString('en-US')})`, '#ff8a8a'); return; }
  zAsk({ title: n === 1 ? 'TRADE FOR THIS SHARD?' : 'TRADE FOR THESE SHARDS?', name: `${n} ${shName(k, n)} for ${shSum(cost, way, f)}`, nameCol: T.hi, lines: [`You will have ${(have - cost).toLocaleString('en-US')} left.`, 'For your Great Constellation.'], yes: 'TRADE', no: 'KEEP', col: T.hi,
    onYes: () => shGive(game, k, n, way, f, cost) });
}
function shGive(game, k, n, way, f, cost) {
  const pr = game.profile, T = GC_TY[k]; if (!pr || !gcStage(pr) || shHas(pr, way, f) < cost) return false;
  gcHello(game);
  if (way !== 'food') pr[way] -= cost;
  else { const bag = Math.min(cost, itemCount(pr, f)), rest = cost - bag; if (bag) addItem(pr, f, -bag); if (rest) { pr.pantry[f] -= rest; if (pr.pantry[f] <= 0) delete pr.pantry[f]; } }
  gcOf(pr).sh[k] += n;
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: T.hi });
  if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
  game.toast(`+${n} ${shName(k, n)}: light stars on the STARS tab of your bag`, T.hi);
  if (game.net) game.net.profDirty = true; game.save(); return true;
}
{
  const base = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    // (a confirm panel, the sell list and the farm's own goddess come first)
    if (m.farmGod || ZASK.cur || AS.ui) return base(game, m, ...a);
    const tab = m.tab || 0;
    // (SELL's own E goes back to the first tab: from it, E steps on to this one)
    if (tab === SHSH_TAB - 1 && hit('KeyE', 'Tab', 'ArrowRight', 'KeyD')) { m.tab = SHSH_TAB; m.cur = 0; return; }
    if (tab !== SHSH_TAB) return base(game, m, ...a);
    if (!goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput(); if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
    if (hit('KeyQ') || k.l) { m.tab = SHSH_TAB - 1; m.cur = 0; return; }
    for (let i = 0; i < GD.tabs.length; i++) { const T = gdTab(i); if (clicked(T.x, T.y, T.w, T.h)) { m.tab = i; m.cur = 0; return; } }
    if (!gcStage(game.profile)) return;
    if (k.u) m.cur = (m.cur + 2) % 3; if (k.d) m.cur = (m.cur + 1) % 3;
    if (hit('KeyG')) m.shP = ((m.shP || 0) + 1) % 3; if (hit('KeyN')) m.shN = ((m.shN || 0) + 1) % 3;
    if (shWay(m) === 'food') { if (hit('KeyF')) shStep(game.profile, m, 1); for (const i of [0, 1]) if (clicked(...shArrow(i))) { shStep(game.profile, m, i ? 1 : -1); return; } }
    for (let i = 0; i < 3; i++) { if (clicked(...shPay(i))) m.shP = i; if (clicked(...shRow(i))) m.cur = i; if (clicked(...shNum(i))) m.shN = i; }
    const B = shBuy(); if (k.ok || clicked(B.x, B.y, B.w, B.h)) shAsk(game, m);
  };
}
// a flat chip of her store: lit when chosen
function shChip([x, y, w, h], label, on, col) {
  ctx.fillStyle = on ? '#6a4a1c' : hovered(x, y, w, h) ? '#4a3220' : '#2e1e12'; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = on ? '#ffe08a' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, on ? col || '#ffffff' : '#e8d4a8', fitSize(label, w - 8, 8.5, 7));
}
{
  const base = drawGoddess;
  drawGoddess = (game, m, now) => {
    if (m.farmGod || (m.tab || 0) !== SHSH_TAB) return base(game, m, now);
    const pr = game.profile, open = pr && gcStage(pr);
    { const t0 = text; text = (s, ...a) => t0(s === undefined ? (open ? `Q / E tabs · up / down colour · G pay with ·${shWay(m) === 'food' ? ' F food ·' : ''} N how many · Enter trade · Esc leave` : 'Q / E tabs · Esc leave') : s, ...a); try { base(game, m, now); } finally { text = t0; } }
    if (!pr || !goddessStone(game, m)) return;
    const x0 = gdX0(), W = gdW(), y0 = shY();
    ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);
    text('SHARDS', x0 + 6, y0 + 10, '#ffe9a8', 10.5, 'left');
    if (!open) {
      ['These light the stars of the Great Constellation.', `It opens at level ${MAX_LV}. Come back to her then.`].forEach((s, i) => text(s, x0 + 6, y0 + 30 + i * 13, '#e8dccb', 8, 'left'));
      SHSH.ks.forEach((k, i) => gcGem(ctx, k, x0 + W / 2 - 62 + i * 48, y0 + 92, 3)); ctx.restore(); return;
    }
    text('They light your Great Constellation. What will you trade?', x0 + 6, y0 + 25, '#e8dccb', fitSize('They light your Great Constellation. What will you trade?', W - 12, 8, 7), 'left');
    const way = shWay(m), f = way === 'food' ? shFood(pr, m) : null, n = SHSH.n[m.shN || 0], cost = shCost(m), g = (pr.gc || {}).sh || {}, have = shHas(pr, way, f), can = have >= cost;
    [['GOLD', '#ffe27a'], ['SOULS', '#9ff0d0'], ['FOOD', '#ffc890']].forEach(([t, c], i) => shChip(shPay(i), t, (m.shP || 0) === i, c));
    SHSH.ks.forEach((k, i) => {
      const [x, y, w, h] = shRow(i), T = GC_TY[k], on = (m.cur || 0) === i;
      ctx.fillStyle = on ? gcMix(T.lo, '#1c120c', 0.35) : hovered(x, y, w, h) ? '#33231a' : '#271a12'; rrect(ctx, x, y, w, h, 5); ctx.fill();
      ctx.strokeStyle = on ? T.hi : 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
      gcGem(ctx, k, x + 9, y + 7, 2);
      text(T.sh, x + 34, y + 10, on ? '#ffffff' : '#f0e2c8', 9, 'left'); text(`For ${T.n} stars`, x + 34, y + 21.5, T.hi, 7.5, 'left');
      text(`You have ${(g[k] || 0).toLocaleString('en-US')}`, x + w - 9, y + h / 2 + 0.5, '#f4e6c8', 8.5, 'right');
    });
    text('HOW MANY', x0 + 6, shNum(0)[1] + 10.5, '#ffe9a8', 8.5, 'left');
    SHSH.n.forEach((q, i) => shChip(shNum(i), String(q), (m.shN || 0) === i));
    const yy = y0 + 206;
    if (way === 'food') {
      ctx.fillStyle = '#271a12'; rrect(ctx, x0 + 38, y0 + 194, W - 76, 24, 5); ctx.fill();
      if (f) {
        const s = `${matName(f)} · you have ${have.toLocaleString('en-US')}`, z = fitSize(s, W - 120, 8.5, 7), tw = textW(s, z), lx = x0 + W / 2 - (tw + 22) / 2;
        ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', matIcon(f), lx + 8, yy, 17); ctx.restore(); text(s, lx + 22, yy + 0.5, have >= cost ? '#ffe9a8' : '#e0c8a8', z, 'left');
        shChip(shArrow(0), '◀', false); shChip(shArrow(1), '▶', false);
      } else text('No food in your bag or chest', x0 + W / 2, yy + 0.5, '#e0c8a8', 8.5);
    } else text(way === 'gold' ? `Your gold: ${have.toLocaleString('en-US')}` : `Your Souls: ${have.toLocaleString('en-US')}`, x0 + W / 2, yy + 0.5, way === 'gold' ? '#ffd23f' : '#9ff0d0', 9);
    const lab = `${can ? 'TRADE' : 'NEEDS'} ${shSum(cost, way, f)}`;
    popupButton(Object.assign(shBuy(), { label: lab, primary: can, col: GC_TY[SHSH.ks[m.cur || 0]].hi }), now);
    ctx.restore();
  };
}
// HOW TO GET SHARDS says so too (constellation.js)
{
  const base = gcWays;
  gcWays = (pr, k) => { const L = base(pr, k), any = ['No limit', '#8ad8ff']; if (k !== 's') L.push(['A goddess of the Wilds', 'Her SHARDS tab. Trade gold, Souls or 1,000 of any food', '1', any]); return L; };
}

;
// ==== js/farmskills.js ====
'use strict';
// MORE FARM SKILLS (2026-12-25, the user: "add more farm skills so we can use excess farm exp points"). Everything on the first page costs
// 94 points in all, so a farmer past level 95 had points and nothing to buy. Twelve more on a second page of the Farm Board's SKILLS tab
// (their names and words: FARM_SKILLS in home.js, `more: true`; the page: farmboard.js); the last one, Earth's Gift, has no top level.
// They work in every field, the Dimensional Farm too. This file loads last: it wraps the farm's own steps.
//   sprout  a picked plant grows back by itself (with Auto Seed on, the seed it used comes back instead)
//   giant   a harvest is one giant crop: five times as many           (neither for the rare crops)
//   rare    Moonflower and Dragonfruit grow faster (plotMul, home.js)
//   dream   a sleep in your bed moves every growing crop ahead, once an hour by the real clock
//   herd    an animal gives one more (farmyard.js) · forager: a herb patch or ore vein gives a second time
//   market  the Grocer pays more for what the farm gives · orders: farm orders pay more
//   cook    a second dish for free (home.js) · hearty: SNACK and MEAL buffs last longer (home.js)
//   power   a harvest beside you: more attack for FSK.powerMs of play · gift: attack and health, for good
const fsSk = (pr, k) => (pr && pr.farmer && pr.farmer.sk && pr.farmer.sk[k]) || 0;
const fsRoll = (pr, k, p) => { const l = fsSk(pr, k); return l > 0 && Math.random() < l * p; };
// ---- SECOND SPROUT, GIANT CROPS, HARVEST POWER
{
  const base = harvestPlot;
  harvestPlot = (game, i, auto = false) => {
    const pr = game.profile, P0 = farmOf(pr)[i], crop = P0 && P0.crop, c = plotCentre(i), w = game.world; let n = base(game, i, auto); if (!crop || !CROPS[crop]) return n;
    const here = !!(plotLand(w) && plotHere(w, c)), note = farmNote(game);
    if (!CROPS[crop].long) {
      if (fsRoll(pr, 'giant', FSK.giant)) {
        const more = n * (FSK.giantX - 1); addItem(pr, crop, more); n += more; note.giant = (note.giant || 0) + 1; note.giantN = (note.giantN || 0) + n;
        if (here && w.rings.length < 40) { floatText(w, c.x, c.y - 34, 'GIANT CROP!', '#ffd23f', 9); for (let k = 0; k < 2; k++) w.rings.push({ x: c.x, y: c.y, r: 14 + k * 9, t: -k * 90, col: '#ffd23f' }); }
      }
      if (fsRoll(pr, 'sprout', FSK.sprout)) {
        const farm = farmOf(pr), Q = farm[i];
        if (Q && Q.crop) { if (ITEMS['seed_' + Q.crop]) addItem(pr, 'seed_' + Q.crop, 1); }   // (Auto Seed was there first: its seed comes back)
        else farm[i] = { tilled: true, crop, grown: 0, t: Date.now(), wet: 0 };
        note.sprout = (note.sprout || 0) + 1;
      }
    }
    if (fsSk(pr, 'power') && here) { const fresh = !(pr.harvPow > 0); pr.harvPow = FSK.powerMs; if (fresh) { game.refreshPlayer(); game.toast(`Harvest Power: +${Math.round(fsSk(pr, 'power') * FSK.power * 100)}% attack for ${FSK.powerMs / 60000} min`, '#ffd27a'); } }
    return n;
  };
}
{
  const base = farmNoteFlush;   // (told once for a whole field, like Auto Seed's)
  farmNoteFlush = game => {
    const N = game.farmNote, g = N && N.giant, gn = N && N.giantN, s = N && N.sprout; base(game); if (game.farmNote === N && N) { N.giant = N.giantN = N.sprout = 0; }
    if (g) game.toast(`Giant Crops! ${g} plot${g > 1 ? 's' : ''} gave ${gn} in all`, '#ffd23f');
    if (s) game.toast(`Second Sprout: ${s} plant${s > 1 ? 's' : ''} grew back`, '#8fffb0');
  };
}
{
  const base = farmStats;
  farmStats = (pr, st) => {
    base(pr, st);
    const g = fsSk(pr, 'gift') * FSK.gift, p = pr.harvPow > 0 ? fsSk(pr, 'power') * FSK.power : 0;
    if (g || p) st.atk = Math.round(st.atk * (1 + g + p) * 10) / 10; if (g) st.hp = Math.round(st.hp * (1 + g));
  };
}
{
  const base = restTick;   // (every frame of play, beside Well Rested's own clock)
  restTick = (game, dt) => { base(game, dt); const pr = game.profile; if (!pr || !(pr.harvPow > 0)) return; pr.harvPow -= dt; if (pr.harvPow <= 0) { pr.harvPow = 0; game.toast('Harvest Power wore off', '#c9c1a8'); game.refreshPlayer(); } };
}
// ---- SWEET DREAMS
{
  const base = updateSleep;
  updateSleep = (game, m, dt) => {
    const was = !!m.done; base(game, m, dt); const pr = game.profile, l = fsSk(pr, 'dream'), F = pr.farmer; if (was || !m.done || !l || !pr.farm) return;
    const now = Date.now(); if (F.dreamAt && F.dreamAt <= now && now - F.dreamAt < FSK.dreamGap) return;
    let n = 0; pr.farm.forEach((P, i) => { if (!P || !P.crop || !CROPS[P.crop] || plotLocked(pr, i) || plotProgress(P, pr) >= 1) return; settlePlot(P, pr); P.grown += l * FSK.dream * 60000; n++; });
    if (n) { F.dreamAt = now; game.toast(`Sweet Dreams: ${n} crop${n > 1 ? 's' : ''} grew ${l * FSK.dream} min while you slept`, '#c8d8ff'); game.save(); }
  };
}
// ---- FORAGER
{
  const base = nodeGather;
  nodeGather = (game, w) => {
    const N = w.nodeNear, r = base(game, w), pr = game.profile; if (!r || !N || !fsRoll(pr, 'forager', FSK.forager)) return r;
    let s; if (N.kind === 'herb') { const id = pick(NODES.crops), n = randi(NODES.herbN[0], NODES.herbN[1]); addItem(pr, id, n); s = `+${n} ${ITEMS[id].name}${craftNode(pr, 'herb', N.zone)}`; }
    else { const g = NODES.oreGold[0] + N.zone * NODES.oreGold[1]; pr.gold = (pr.gold || 0) + g; s = `+${g} G${craftNode(pr, 'ore', N.zone)}`; }
    game.toast(`Forager found more: ${s}`, '#b8ff8a'); game.save(); return r;
  };
}
// ---- MARKET FRIEND, TRUSTED FARMER
{
  const base = shopRows;
  shopRows = (game, m) => {
    const rows = base(game, m), l = fsSk(game.profile, 'market'); if (!l || m.tab !== 1 || m.role in GEAR_SHOPS) return rows;
    for (const r of rows) if (r.item && r.value != null && !r.friend && (ITEMS[r.item].kind === 'crop' || CROPS[r.item])) { r.friend = true; r.value = Math.round(r.value * (1 + l * FSK.market)); r.right = `+${r.value} G${r.market ? ' ★' : ''}`; }
    return rows;
  };
}
{
  const base = deliverOrder;
  deliverOrder = game => {
    const pr = game.profile, l = fsSk(pr, 'orders'), O = l ? farmOrder(pr) : null, can = O && itemCount(pr, O.crop) >= O.n, r = base(game); if (!can) return r;
    const g = Math.round(O.gold * l * FSK.orders), x = Math.round(O.xp * l * FSK.orders), c = l >= FARM_SKILLS.orders.max ? 1 : 0; pr.gold += g; pr.coins += c;
    game.toast(`Trusted Farmer: +${g} G${c ? ' · +1 coin' : ''} · +${x} Farm XP more`, '#ffd23f'); farmXp(game, x); game.save(); return r;
  };
}

;
// ==== js/sidewild.js ====
'use strict';
// SIDE ZONE EVENTS (2026-12-25, the user: "give me a massive list of randomness mmo's do in there wilds", then "the sides of the wilds
// example: use the side zones for most events", then BUILD IT for the ten picks and the plan below).
// The Heights above the road and the Depths below it (sideareas.js) are where most random things now happen:
//   ABOVE (calmer)     RAINBOW        a light rain passes, a rainbow comes out and ends at a chest
//                      SPIRIT         a small light by the road leads you up to a hidden chest
//                      SHRINE         a strange orb: touch it for a random blessing or a short curse
//                      STRAY          a lost animal; feed it on three different in-game days and it moves to your farm
//                      MOON GARDEN    glowing flowers on some nights, with rare seeds, gone at dawn
//   BELOW (dangerous)  GREEDY PACK    four golden runners flee in different directions; corner them
//                      TREASURE MAPS  a dropped map (bag, KEY page) with a picture of a spot; dig there
//   ON THE ROAD        ESCORT         walk a traveller to the next area; keep foes off them
//                      BROKEN CART    beat the thieves, then the merchant sells to you 30% cheaper
//   EITHER             SECRET MERCHANT  three minutes, rare goods
// Hordes, wandering elites and healing springs (events.js) go to a side zone SW.side of the time too; runners and meteors stay near you.
// Every event waits as a SIGN (w.sw.L): a calm message and a mark on the radar. Timed ones start when you arrive. One sign a side zone,
// SW.max at once, never on top of the zone's cache, its guards, its shrine or its Alpha. Online only the host has them, like wildfinds.js.
const SW = {
  side: 0.8, max: 3, gap: [55000, 110000], first: [15000, 35000], wait: 240000, clear: 74,
  kinds: [['goblins', 1], ['rainbow', 1], ['spirit', 1.1], ['shrine', 1.1], ['stray', 0.8], ['merchant', 0.7], ['escort', 0.22], ['cart', 0.22]],
  up: ['rainbow', 'spirit', 'shrine', 'stray'], down: ['goblins'], road: ['escort', 'cart'],
  gob: { n: 4, ms: 45000, speed: 92, sight: 150, hp: 1.3 },
  rain: { zones: [0, 1, 2, 4], ms: 22000, fade: 4000 },
  spirit: { speed: 78, lead: 74, start: [70, 150] },
  stray: { need: 3, kinds: ['chicken', 'sheep', 'cow', 'pig'], reach: 38 },
  moon: { chance: 0.4, n: 6, reach: 24 },
  map: { max: 3, elite: 0.25, gob: 0.4, chest: 0.05, guards: 3, reach: 36 },
  shop: { ms: 180000, off: 0.3 },
  cart: { thieves: 4 },
  esc: { speed: 50, near: 170, hearts: 3, hurtMs: 1500, foes: 3, at: [0.22, 0.52, 0.8] },
};
const SW_INFO = {
  horde: ['a pack gathers', '#ff9a5a'], elite: ['a strong foe prowls', '#ff7a6a'], spring: ['a healing spring', '#8fffd0'],
  goblins: ['greedy thieves', '#ffd23f'], rainbow: ['a rainbow lands', '#ffc8f0'], spirit: ['a small light', '#bfe8ff'],
  shrine: ['a strange shrine', '#c8a8ff'], stray: ['a lost animal', '#ffb0c0'], moon: ['flowers glow', '#a8c8ff'],
  merchant: ['a secret merchant', '#ffd27a'], escort: ['a traveller needs you', '#ffe9a8'], cart: ['a cart in trouble', '#ff9a8a'], dig: ['your map\'s X', '#ff8a7a'],
};
const swOf = w => w.sw || (w.sw = { L: [], t: rand(...SW.first), scan: 0 });
const swOn = (game, w) => !!(w && w.overworld && !w.interior && !w.cave && !w.rift && w.player && wfHost(game));
const swIn = (u, x, y, pad = 0) => x >= (u.ox - pad) * T && x <= (u.ox + u.w + pad) * T && y >= (u.oy - pad) * T && y <= (u.oy + u.h + pad) * T;
const swGold = (game, n) => { game.profile.gold = (game.profile.gold || 0) + n; };
const swRankOf = S => Math.max(0, Math.min(9, S.u ? sideAreaRank(S.R, S.u) : areaRank(S.R)));
const swSay = (game, S) => { const [t, col] = SW_INFO[S.kind], at = S.u ? (S.u.below ? 'Below the road' : 'Above the road') : 'On the road'; game.toast(`${at}: ${t} · see radar`, col); };
const swChime = (...n) => { try { if (typeof SFX !== 'undefined' && SFX.unlock && !n.length) SFX.unlock(); else if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup(); } catch (e) {} };

// ---- places
// open ground in a box of tiles: 5x5 reachable, off water, decks and the plank bridges, clear of every picture and of what is there already
function swSpot(w, R, B, o = {}) {
  const x0 = (B.ox + 3) * T + (o.left || 0), x1 = (B.ox + B.w - 3) * T, y0 = (B.oy + 4) * T, y1 = (B.oy + B.h - 3) * T, p = w.player, keep = (o.avoid || []).slice(), SWL = swOf(w).L, pad = o.pad || 14;
  if (B.below !== undefined) { keep.push(sideSpot(w, R, B), sideSpot(w, R, B, true)); }
  for (const S of SWL) keep.push(S);
  for (const q of [GAME.profile.stray, ...(GAME.profile.tmaps || [])]) { const A = q && swMapAt(q); if (A) keep.push(A); }   // (a stray's place and every map's X, seen yet or not)
  for (const a of w.actors) if ((a.alphaKey || a.sideWarden) && swIn(B, a.x, a.y)) keep.push(a.home || a);
  let boxes = null;
  for (let t = 0; t < 220; t++) {
    const x = rand(x0, x1), y = rand(y0, y1), d = Math.hypot(x - p.x, y - p.y);
    if ((o.min && d < o.min) || (o.max && d > o.max)) continue;
    if (keep.some(q => Math.hypot(q.x - x, q.y - y) < (t < 140 ? SW.clear : SW.clear * 0.85))) continue;
    if ((w.nodes || []).some(N => Math.abs(N.x - x) < 26 + pad && Math.abs(N.y - y) < 34 + pad / 2)) continue;   // (a herb patch or an ore vein: the same key gathers it)
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 12, y) || w.blocked(x - 12, y)) continue;
    if (inRiverAt(x, y) || onDeck(w, x, y) || inTown(x)) continue;
    // (a rainbow's other foot stands on open land too)
    if (o.foot && (!mapReach(w.map, x - o.foot, y) || !mapReach(w.map, x - o.foot + 16, y) || inRiverAt(x - o.foot, y))) continue;
    const tx = Math.floor(x / T), ty = Math.floor(y / T); let open = true;
    for (let dy = -2; dy <= 2 && open; dy++) for (let dx = -2; dx <= 2; dx++) if (!mapReach(w.map, (tx + dx) * T + 8, (ty + dy) * T + 8)) { open = false; break; }
    if (!open || (R.subs || []).some(u => (u.path || []).some(([px, py]) => Math.abs(px - tx) <= 2 && Math.abs(py - ty) <= 2))) continue;
    if (!boxes) boxes = objsBetween(w, x0 - 120, x1 + 120).map(q => propBox(q, -1e9, 1e9)).filter(Boolean);
    if (boxes.some(([bx, by, bw, bh]) => x - pad < bx + bw && x + pad > bx && y - (o.tall || 18) < by + bh && y + 4 > by)) continue;
    return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
}
// a walk between two points over open cells (cheapest first, inside the box of both ends), as each cell's middle; null: no way
// (fly: may also cross cells where something stands, for a light that floats, and a map's drawn trail)
function swPath(w, ax, ay, bx, by, fly, pad = 34) {
  const M = w.map, a = [Math.floor(ax / T), Math.floor(ay / T)], b = [Math.floor(bx / T), Math.floor(by / T)];
  const x0 = Math.max(0, Math.min(a[0], b[0]) - pad), x1 = Math.min(M.w - 1, Math.max(a[0], b[0]) + pad), y0 = Math.max(0, Math.min(a[1], b[1]) - pad), y1 = Math.min(M.h - 1, Math.max(a[1], b[1]) + pad), W = x1 - x0 + 1;
  const ok = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]);
  // (round trees, crates and statues too, with a little room at each side: an escort kept catching on them)
  const free = (x, y) => (x === b[0] && y === b[1]) || (!w.blocked(x * T + 8, y * T + 10) && !w.blocked(x * T + 3, y * T + 10) && !w.blocked(x * T + 13, y * T + 10));
  if (!ok(...a) || !ok(...b)) return null;
  const N = W * (y1 - y0 + 1), prev = new Int32Array(N).fill(-1), cost = new Int32Array(N).fill(1e9), st = (a[1] - y0) * W + a[0] - x0, end = (b[1] - y0) * W + b[0] - x0, Q = [[st]]; prev[st] = st; cost[st] = 0;
  // (cheapest first, by whole-number cost: 1 a cell, 7 where something stands for a floating light, so it goes round what you must go round)
  for (let k = 0; k < Q.length; k++) for (let h = 0; Q[k] && h < Q[k].length; h++) {
    const c = Q[k][h], cx = c % W + x0, cy = Math.floor(c / W) + y0; if (cost[c] < k) continue; if (c === end) { k = Q.length; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!ok(cx + dx, cy + dy)) continue; const j = (cy + dy - y0) * W + cx + dx - x0; if (cost[j] <= k + 1) continue;
      const open = free(cx + dx, cy + dy) && !w.blocked((cx + dx / 2) * T + 8, (cy + dy / 2) * T + 10); if (!open && !fly) continue;
      const v = k + (open ? 1 : 7); if (v < cost[j]) { cost[j] = v; prev[j] = c; (Q[v] = Q[v] || []).push(j); }
    }
  }
  if (prev[end] < 0) return null;
  const out = []; for (let c = end; prev[c] !== c; c = prev[c]) out.push([(c % W + x0) * T + 8, (Math.floor(c / W) + y0) * T + 10]);
  out.reverse(); return out;
}
// a free side zone near the hero (this area first, then its neighbours), above or below, or null
function swSide(w, want) {
  const here = regionIndexAt(w.player.x), L = swOf(w).L, out = [], pr = GAME.profile, day = sideToday(pr), alpha = (R, u) => (alphaDue(R, u, day) && (pr.sideAlpha || {})[sideKey(R, u)] !== day) || w.actors.some(a => a.alphaKey === sideKey(R, u) && !a.dead);
  for (const d of [0, -1, 1]) {
    const R = REGIONS[here + d]; if (!wfMoody(R)) continue;
    for (const u of R.subs || []) if ((want == null || !!u.below === want) && !L.some(S => S.u === u) && !alpha(R, u) && !swIn(u, w.player.x, w.player.y)) out.push({ R, u });
    if (out.length && Math.random() < 0.75) break;
  }
  return out.length ? pick(out) : null;
}
function swPut(game, w, S, quiet) { S.t = 0; S.at = 0; S.wait = S.wait || SW.wait; swOf(w).L.push(S); if (!quiet) swSay(game, S); return S; }
function swEnd(w, S) { S.gone = true; for (const a of S.npcs || []) { a.remove = true; w.rings.push({ x: a.x, y: a.y, r: 14, t: 0, col: '#fff2c8' }); } if (S.chest && !S.chest.opened) S.chest.remove = true; }
function swChest(w, x, y, loot) {
  const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]); if (!o) return null;
  o.swLoot = loot; w.objects.push(o); w._grid = null; w.rings.push({ x, y, r: 26, t: 0, col: '#ffe9a8' }); return o;
}
function swFoe(w, R, sp, rank, x, y, extra) {
  const at = findOpen(w, x, y), m = makeMonster(sp, Math.max(0, Math.min(9, rank)), at.x, at.y); if (!m) return null;
  Object.assign(m, { region: R.zone, area: R.key, home: { x: at.x, y: at.y } }, extra); w.actors.push(m); w.rings.push({ x: at.x, y: at.y, r: 14, t: 0, col: '#ffb07a' }); return m;
}
const swPool = R => { const Z = ZONES[R.zone]; return Z.mobs.concat(Z.mobs2 || []).filter(id => D.monsters[id] && SPECIES[id]); };
function swNpc(w, x, y, label) {
  const id = pick(WANDER_NPCS.filter(i => D.npcs[i])), a = baseActor('npc', 2, x, y);
  Object.assign(a, { npc: id, label, role: 'road', h: 26, home: { x, y }, ai: { still: true }, sw: true, marker: '#ffd23f' }); w.actors.push(a); return a;
}
const swSpeak = (a, s, t = 2800) => { a.say = { s, t }; };

// ---- rolling a new event
function swRoll(game, w, kind) {
  const pr = game.profile, R = regionAt(w.player.x), L = swOf(w).L; if (!wfMoody(R)) return null;
  if (!kind) {
    const K = SW.kinds.filter(([k]) => !L.some(S => S.kind === k) && !(k === 'stray' && (pr.stray || (pr.strayDay || -1) >= (pr.day || 0))) && !(k === 'rainbow' && !SW.rain.zones.includes(R.zone)) && !(k === 'cart' && L.some(S => S.kind === 'merchant')));
    let r = Math.random() * K.reduce((t, k) => t + k[1], 0); if (!K.length) return null; kind = K[0][0]; for (const k of K) { r -= k[1]; if (r <= 0) { kind = k[0]; break; } }
  }
  if (SW.road.includes(kind) || (kind === 'merchant' && Math.random() > SW.side)) return swRoad(game, w, R, kind);
  const q = swSide(w, SW.up.includes(kind) ? false : SW.down.includes(kind) ? true : null); if (!q) return null;
  const at = swSpot(w, q.R, q.u, { tall: kind === 'rainbow' ? 60 : 30, pad: kind === 'rainbow' ? 24 : 16, left: kind === 'rainbow' ? 112 : 0, foot: kind === 'rainbow' ? 104 : 0 }); if (!at) return null;
  const S = { kind, R: q.R, u: q.u, x: at.x, y: at.y };
  if (kind === 'spirit') {   // it starts by the road, near you, and must have a way up to its chest
    const p = w.player, s = swSpot(w, R, R, { min: SW.spirit.start[0], max: SW.spirit.start[1] }); if (!s) return null;
    S.path = swPath(w, s.x, s.y, at.x, at.y, true); if (!S.path) return null; S.i = 0; S.x = s.x; S.y = s.y; S.end = at; S.u0 = S.u; S.wait = 300000;
    swPut(game, w, S, true); game.toast(`A small light waits by the road · follow it`, SW_INFO.spirit[1]); return S;
  }
  if (kind === 'rainbow') { S.rain = SW.rain.ms; S.wait = SW.wait + SW.rain.ms; swPut(game, w, S, true); game.toast('A light rain begins to fall', '#bfd8f0'); return S; }
  if (kind === 'stray') { const k = pick(SW.stray.kinds); pr.stray = { key: q.R.key, k, n: 0, fed: -1, dx: at.x - q.u.ox * T, dy: at.y - q.u.oy * T, i: q.R.subs.indexOf(q.u) }; pr.strayDay = pr.day || 0; game.save(); swStrayPut(game, w, true); return pr.stray; }
  if (kind === 'merchant') swShopkeeper(w, S);
  return swPut(game, w, S);
}
function swRoad(game, w, R, kind) {
  const at = swSpot(w, R, R, { min: 170, max: 460, tall: 34, pad: kind === 'cart' ? 30 : 16 }); if (!at) return null;
  const S = { kind, R, x: at.x, y: at.y };
  if (kind === 'escort') {
    const i = REGIONS.indexOf(R), T2 = [i - 1, i + 1].map(j => REGIONS[j]).filter(q => q && (q.zone >= 0 || q.town)).sort(() => Math.random() - 0.5);
    for (const Q of T2) {   // the far end: a little way into the next area, or just before a town's first houses
      const west = Q.ox < R.ox, c = west ? Math.max(Q.ox + 2, Q.ox + Q.w - (Q.zone >= 0 ? Math.floor(Q.w / 2) : 4)) : Q.ox + (Q.zone >= 0 ? Math.floor(Q.w / 2) : 3), cell = roadCell(w, Q, c); if (!cell) continue;
      const path = swPath(w, at.x, at.y, cell[0] * T + 8, cell[1] * T + 8); if (path && path.length > 48) { S.path = path; S.to = Q.zone >= 0 ? areaName(Q) : regionName(REGIONS.indexOf(Q)); break; }
    }
    if (!S.path) return null;
    S.i = 0; S.hp = SW.esc.hearts; S.name = pick(['Nell', 'Corwin', 'Tilda', 'Hal', 'Ilse', 'Pip', 'Oona', 'Bram']); S.npc = swNpc(w, at.x, at.y, `Traveller ${S.name}`); S.npcs = [S.npc]; S.next = 0; S.hurt = 0;
  } else if (kind === 'cart') {
    S.foes = []; S.npc = swNpc(w, at.x + 26, at.y + 6, 'Merchant'); S.npcs = [S.npc]; S.shop = { off: SW.shop.off, left: null };
    const sp = swPool(R).sort((a, b) => SPECIES[b].spd - SPECIES[a].spd)[randi(0, 2)] || '006';
    for (let k = 0; k < SW.cart.thieves; k++) { const an = k / SW.cart.thieves * Math.PI * 2 + 0.6, m = swFoe(w, R, sp, areaRank(R), at.x + Math.cos(an) * 46, at.y + Math.sin(an) * 30, { swThief: S, label: 'Road Thief' }); if (m) S.foes.push(m); }
  } else swShopkeeper(w, S);
  return swPut(game, w, S);
}
function swShopkeeper(w, S) { S.shop = { off: 0, left: SW.shop.ms }; S.npc = swNpc(w, S.x, S.y, 'Secret Merchant'); S.npcs = [S.npc]; }

// hordes, elites and springs: most of the time they wait in a side zone and begin when you step in
{
  const se = startEvent, es = eventSpot;
  startEvent = (game, w, K) => {
    if (swOn(game, w) && ['horde', 'elite', 'spring'].includes(K[1]) && Math.random() < 0.9) {
      // (no room out there now: nothing this time, rather than one more on the road)
      if (swOf(w).L.filter(S => !S.keep).length >= SW.max || swOf(w).L.some(S => S.kind === K[1])) return;
      const q = swSide(w, K[1] === 'spring' ? false : true) || swSide(w), at = q && swSpot(w, q.R, q.u, { pad: 26 });
      if (at) swPut(game, w, { kind: K[1], K, R: q.R, u: q.u, x: at.x, y: at.y });
      return;
    }
    // (runners and meteors stay near you, but half as often: a side zone event takes the other half)
    if (swOn(game, w) && ['runner', 'meteor'].includes(K[1]) && Math.random() < 0.5) { if (swOf(w).L.filter(S => !S.keep).length < SW.max) swRoll(game, w, pick(['goblins', 'rainbow', 'spirit', 'shrine'].filter(k => k !== 'rainbow' || SW.rain.zones.includes(regionAt(w.player.x).zone)).filter(k => !swOf(w).L.some(S => S.kind === k)))); return; }
    return se(game, w, K);
  };
  eventSpot = (w, dmin, dmax) => {   // (while a side event begins: its own spot first, then open ground round it inside that side zone)
    const B = SW.box; if (!B) return es(w, dmin, dmax);
    if (!B.used) { B.used = true; return { x: B.S.x, y: B.S.y }; }
    for (let k = 0; k < 80; k++) {
      const a = Math.random() * Math.PI * 2, d = rand(24, 120), x = B.S.x + Math.cos(a) * d, y = B.S.y + Math.sin(a) * d * 0.75;
      if (swIn(B.S.u, x, y, -2) && mapReach(w.map, x, y) && !w.blocked(x, y) && !w.blocked(x, y - 12)) return { x, y };
    }
    return null;
  };
  SW.begin = (game, w, S) => { SW.box = { S }; try { se(game, w, S.K); } finally { SW.box = null; } S.gone = true; };
}

// ---- each frame
function swTick(game, w, dt) {
  if (!swOn(game, w)) return;
  const W = swOf(w), p = w.player, pr = game.profile, here = regionIndexAt(p.x), wild = !inTown(p.x) && REGIONS[here] && REGIONS[here].zone >= 0;
  for (const S of W.L) {
    S.t += dt; for (const a of S.npcs || []) if (a.say && (a.say.t -= dt) <= 0) a.say = null;
    if (!S.at && S.u && swIn(S.u, p.x, p.y) && !p.dead) { S.at = 1; swArrive(game, w, S); }
    if (!S.gone) SW_TICK[S.kind] && SW_TICK[S.kind](game, w, S, dt);
    const ri = REGIONS.indexOf(S.R);
    if (!S.gone && !S.keep && ((!S.at && S.t > S.wait) || (Math.abs(ri - here) > 2 && !S.going))) swEnd(w, S);
  }
  if (W.L.some(S => S.gone)) W.L = W.L.filter(S => !S.gone);
  if (!wild || p.dead) return;
  if ((W.scan -= dt) <= 0) { W.scan = 1000; swStrayPut(game, w); swMoonRoll(game, w); swDigs(game, w); }
  if ((W.t -= dt) > 0) return;
  W.t = rand(...SW.gap);
  if (W.L.filter(S => !S.keep).length < SW.max) { for (let k = 0; k < 4; k++) if (swRoll(game, w)) return; W.t = 12000; }
}
function swArrive(game, w, S) {
  if (S.K) { if (w.event) { S.at = 0; return; } SW.begin(game, w, S); return; }
  if (S.kind === 'goblins') {
    const sp = swPool(S.R).sort((a, b) => SPECIES[b].spd - SPECIES[a].spd)[randi(0, 1)]; S.foes = []; S.left = SW.gob.ms;
    for (let k = 0; k < SW.gob.n; k++) { const an = k / SW.gob.n * Math.PI * 2, m = swFoe(w, S.R, sp, swRankOf(S), S.x + Math.cos(an) * 26, S.y + Math.sin(an) * 16, { swGob: S, shiny: true, label: `Greedy ${SPECIES[sp].name}` }); if (m) { m.maxHp = m.hp = Math.round(m.maxHp * SW.gob.hp); S.foes.push(m); } }
    S.n = S.foes.length; game.toast(`Greedy thieves! Catch them before they slip away · ${S.n}`, '#ffd23f'); swChime(1);
  }
}
const SW_TICK = {
  goblins(game, w, S, dt) {
    if (!S.at) return; S.left -= dt; const live = S.foes.filter(m => !m.dead && !m.remove);
    if (!live.length) { swGold(game, 200 + S.R.zone * 150); game.profile.coins = (game.profile.coins || 0) + 2; game.toast(`Every thief caught! +${200 + S.R.zone * 150} G and 2 coins`, '#ffd23f'); swChime(); if (Math.random() < SW.map.gob) swMapGive(game, w, S.R); game.save(); S.gone = true; return; }
    if (S.left <= 0) { for (const m of live) { m.remove = true; w.rings.push({ x: m.x, y: m.y, r: 16, t: 0, col: '#ffd23f' }); } game.toast(live.length === S.n ? 'The thieves slipped away' : `You caught ${S.n - live.length} of ${S.n}. The rest slipped away`, '#c9c1a8'); S.gone = true; }
  },
  rainbow(game, w, S, dt) {
    if (S.rain > 0) { S.rain -= dt; if (S.rain <= SW.rain.fade && !S.bow) { S.bow = performance.now(); S.chest = swChest(w, S.x, S.y, { kind: 'rainbow', zone: S.R.zone, rank: swRankOf(S) }); swSay(game, S); swChime(1); } return; }
    if (S.chest && (S.chest.opened || S.chest.remove)) { S.out = (S.out || 0) + dt; if (S.out > 1600) S.gone = true; }
  },
  spirit(game, w, S, dt) {
    const p = w.player, F = SW.spirit, d = Math.hypot(p.x - S.x, p.y - S.y); S.keep = false; if (S.chest) { if (S.chest.opened) S.gone = true; return; }
    if (d < F.lead && !p.dead) S.go = true; else if (d > F.lead * 1.35) S.go = false;
    if (S.go) S.wait = S.t + 90000;
    if (!S.go) return;
    let step = F.speed * dt / 1000;
    while (step > 0) { const q = S.path[S.i]; if (!q) break; const dx = q[0] - S.x, dy = q[1] - S.y, l = Math.hypot(dx, dy); if (l <= step) { S.x = q[0]; S.y = q[1]; S.i++; step -= l; } else { S.x += dx / l * step; S.y += dy / l * step; step = 0; } }
    if (Math.random() < dt / 160) w.particles.push({ x: S.x + rand(-3, 3), y: S.y - 16 + rand(-3, 3), vx: 0, vy: 8, t: 0, life: 700, col: '#bfe8ff', size: 1.5 });
    if (S.i >= S.path.length) { S.x = S.end.x; S.y = S.end.y; S.chest = swChest(w, S.x, S.y, { kind: 'spirit', zone: S.R.zone, rank: swRankOf(S) }); S.wait = S.t + 180000; game.toast('The light fades into a hidden chest', '#bfe8ff'); swChime(1); }
  },
  shrine(game, w, S, dt) { if (S.used && (S.used -= dt) <= 0) S.gone = true; },
  merchant(game, w, S, dt) { swFace(w, S.npc); if (!S.at && Math.hypot(w.player.x - S.x, w.player.y - S.y) < 150) S.at = 1; if (S.at) { if (!S.hi) { S.hi = true; swSpeak(S.npc, 'Psst. Rare goods, but not for long.'); } S.shop.left -= dt; if (S.shop.left <= 0 && !(game.menu && game.menu.type === 'swshop')) { game.toast('The secret merchant packs up and is gone', '#c9c1a8'); swEnd(w, S); } } },
  cart(game, w, S, dt) {
    swFace(w, S.npc); const n = S.foes.filter(m => !m.dead && !m.remove).length; if (!S.at && Math.hypot(w.player.x - S.x, w.player.y - S.y) < 190) { S.at = 1; swSpeak(S.npc, 'Help! They are after my goods!'); }
    if (!n && !S.done) { S.done = true; S.at = 1; S.shop.left = SW.shop.ms; const g = 80 + S.R.zone * 70; swGold(game, g); game.gainExp(killExp(areaRank(S.R)) * 5); swSpeak(S.npc, 'You saved my cart! Anything you like, 30% off.', 4200); game.toast(`The cart is safe! +${g} G · Enter beside the merchant to shop`, '#ffd23f'); swChime(); game.save(); }
    if (S.done && (S.shop.left -= dt) <= 0 && !(game.menu && game.menu.type === 'swshop')) { game.toast('The merchant mends the wheel and rolls on', '#c9c1a8'); swEnd(w, S); }
  },
  escort(game, w, S, dt) {
    const E = SW.esc, n = S.npc, p = w.player, d = Math.hypot(p.x - n.x, p.y - n.y); S.x = n.x; S.y = n.y;
    if (!S.going) { swFace(w, n); if (!S.hi && d < 120) { S.hi = true; swSpeak(n, 'Going my way? I would feel safer with you.'); } return; }
    if (d > 900 && (S.lost = (S.lost || 0) + dt) > 25000) { game.toast(`${S.name} went on alone`, '#c9c1a8'); swEnd(w, S); return; } if (d < 900) S.lost = 0;
    const foe = w.actors.find(m => m.kind === 'monster' && !m.ally && !m.dead && !m.sleepy && Math.hypot(m.x - n.x, m.y - n.y) < 30);
    if (foe) { S.hurt += dt; setAnim(n, 'idle', true); if (S.hurt > E.hurtMs) { S.hurt = 0; S.hp--; floatText(w, n.x, n.y - 44, '-1 ♥', '#ff8a9a', 8); if (S.hp <= 0) { game.toast(`${S.name} ran home, shaken but safe. Maybe another day`, '#c9c1a8'); swEnd(w, S); return; } swSpeak(n, 'Ouch! Get it off me!'); } return; }
    S.hurt = Math.max(0, S.hurt - dt);
    if (S.next < E.at.length && S.i / S.path.length >= E.at[S.next]) {   // an ambush, a little way ahead
      S.next++; const sp = pick(swPool(regionAt(n.x) && regionAt(n.x).zone >= 0 ? regionAt(n.x) : S.R)), R = regionAt(n.x).zone >= 0 ? regionAt(n.x) : S.R, q = S.path[Math.min(S.path.length - 1, S.i + 8)];
      for (let k = 0; k < E.foes; k++) swFoe(w, R, sp, areaRank(R), q[0] + (k - 1) * 26, q[1] + (k % 2 ? -16 : 16), { aggro: true, provoked: true }); swSpeak(n, 'Look out!'); return;
    }
    if (d > E.near || p.dead) { setAnim(n, 'idle', true); n.dir = dirTo(p.x - n.x, p.y - n.y); return; }
    const q = S.path[S.i]; if (!q) { const z = S.R.zone, g = 260 + z * 220; swGold(game, g); game.profile.coins = (game.profile.coins || 0) + 2; game.gainExp(killExp(areaRank(S.R)) * 8); game.toast(`${S.name} is safe in ${S.to}! +${g} G and 2 coins`, '#ffd23f'); swChime(); if (Math.random() < 0.3) swMapGive(game, w, S.R); game.save(); swEnd(w, S); return; }
    let dx = q[0] - n.x, dy = q[1] - n.y, l = Math.hypot(dx, dy); const sp = E.speed * dt / 1000; if (l < 3 && S.path[S.i + 1]) { S.i++; dx = S.path[S.i][0] - n.x; dy = S.path[S.i][1] - n.y; l = Math.hypot(dx, dy) || 1; } else if (l < 3) { S.i++; return; }
    const x0 = n.x, y0 = n.y, mx = dx / l * Math.min(sp, l), my = dy / l * Math.min(sp, l);
    // (caught on a corner for a moment: they squeeze past it to the next step of the path)
    if (S.pass === S.i) { n.x += mx; n.y += my; } else moveBy(w, n, mx, my);
    n.dir = dirTo(dx, dy); setAnim(n, 'walk', true);
    if (Math.hypot(n.x - x0, n.y - y0) < sp * 0.2) { S.stuck = (S.stuck || 0) + dt; if (S.stuck > 200) { S.pass = S.i; S.stuck = 0; } } else S.stuck = 0;
  },
  stray(game, w, S, dt) { const A = S.A; A.t += dt; A.left -= dt; if (A.left <= 0) { A.left = rand(2500, 6000); A.act = A.act === 'eat' ? 'idle' : 'eat'; } const p = w.player; if (Math.hypot(p.x - A.x, p.y - A.y) < 60) A.dir = dirTo(p.x - A.x, p.y - A.y); if (!game.profile.stray) S.gone = true; },
  moon(game, w, S, dt) { S.fade = Math.min(1, (S.fade == null ? 0 : S.fade) + (isNight(game.profile) && S.fl.some(f => !f.got) ? dt : -dt) / 2500); if (S.fade <= 0 && S.t > 3000) S.gone = true; },
  dig() {},
};
function swFace(w, n) { const p = w.player; setAnim(n, 'idle', true); if (Math.hypot(p.x - n.x, p.y - n.y) < 80) n.dir = dirTo(p.x - n.x, p.y - n.y); }

// the greedy pack: they keep away from you, each its own way, and never leave their side zone
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const S = m.swGob; if (!S || m.state !== 'free' || m.stun > 0) return ai(world, m, dt);
    const p = world.player, dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1;
    m.vx = m.vy = 0;
    if (d > SW.gob.sight && !(m.gobRun > 0)) { setAnim(m, 'idle', true); m.dir = dirTo(-dx, -dy); return; }
    m.gobRun = d < SW.gob.sight ? 500 : m.gobRun - dt;
    if ((m.gobT = (m.gobT || 0) - dt) <= 0) {   // the best way out from here: away from you, on open ground, with a mind of its own
      m.gobT = rand(180, 320); let best = -1e9;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a); let far = 0; for (const s of [12, 26, 42]) { const x = m.x + ux * s, y = m.y + uy * s; if (!swIn(S.u, x, y, -2) || !mapReach(world.map, x, y) || world.blocked(x, y)) break; far = s; } if (!far) continue; const v = (ux * dx + uy * dy) / d + far / 42 + Math.random() * 0.5 + (m.gobA != null ? Math.cos(a - m.gobA) * 0.3 : 0); if (v > best) { best = v; m.gobB = a; } }
      m.gobA = best > -1e9 ? m.gobB : null;
    }
    if (m.gobA == null) { setAnim(m, 'idle', true); return; }
    const s = SW.gob.speed * dt / 1000, ux = Math.cos(m.gobA), uy = Math.sin(m.gobA); moveBy(world, m, ux * s, uy * s); m.dir = dirTo(ux, uy); setAnim(m, 'walk', true);
    if (Math.random() < 0.05) world.particles.push({ x: m.x + rand(-5, 5), y: m.y - 8, vx: 0, vy: 10, t: 0, life: 500, col: '#ffd23f', size: 1.5 });
  };
  const nw = npcWander; npcWander = (world, n, dt) => { if (n.sw) return; return nw(world, n, dt); };
  const ek = eventKill;
  eventKill = (game, w, m) => { const r = ek(game, w, m); try { if (m.eliteEvt && swOn(game, w) && Math.random() < SW.map.elite) swMapGive(game, w, regionAt(m.x)); } catch (e) {} return r; };
}

// ---- the chests' extra: on top of what every chest gives (props.js openChest)
{
  const co = chestOpened;
  chestOpened = (world, o) => {
    const r = co(world, o), game = window.GAME, C = o.swLoot;
    try {
      if (C) {
        const x = o.x, y = o.bottom + 10, z = C.zone, dig = C.kind === 'dig', g = (dig ? 420 : 160) + z * (dig ? 260 : 110); swGold(game, g); floatText(world, x, o.bottom - 40, `+${g} G`, '#ffd23f', 10);
        const seed = (id, dx) => world.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, x: x + dx, y, keep: true });
        if (C.kind === 'rainbow') { for (let i = 0; i < 3; i++) seed(dropSeed(C.rank), i * 14 - 14); world.drops.push({ kind: 'coin', item: { tier: 9 }, x: x + 24, y }); }
        if (C.kind === 'spirit' && Math.random() < 0.25) swMapGive(game, world, regionAt(o.x));
        if (dig) { const Z = ZONES[z]; world.drops.push({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), rareGate(Math.min(9, C.rank + 1))), x: x - 22, y }, { kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, C.rank + 1)), game.profile.cls), x: x + 22, y }); for (let i = 0; i < 3; i++) world.drops.push({ kind: 'coin', item: { tier: 9 }, x: x + i * 12 - 12, y: y + 8 }); if (Math.random() < 0.2) seed('seed_moonflower', 0); }
        game.save();
      } else if (swOn(game, world) && !o.sideCache && Math.random() < SW.map.chest) swMapGive(game, world, regionAt(o.x));
    } catch (e) { console.warn('sidewild', e); }
    return r;
  };
}

// ---- treasure maps: pr.tmaps = [{ id, key, i, dx, dy }], a spot in a side zone below the road (above, where an area has none)
const swMapAt = q => { const R = REGIONS.find(r => r.key === q.key), u = R && (R.subs || [])[q.i]; return u ? { R, u, x: u.ox * T + q.dx, y: u.oy * T + q.dy } : null; };
function swMapGive(game, w, R0) {
  const pr = game.profile, L = pr.tmaps = pr.tmaps || []; if (L.length >= SW.map.max || !R0 || !(R0.zone >= 0)) return false;
  const here = REGIONS.indexOf(R0), all = REGIONS.map((R, i) => ({ R, i })).filter(q => q.R.zone === R0.zone && wfMoody(q.R) && Math.abs(q.i - here) <= 5 && q.i !== here && (q.R.subs || []).length && !L.some(m => m.key === q.R.key));
  for (let k = 0; k < 8 && all.length; k++) {
    const R = pick(all).R, u = R.subs.find(s => s.below) || R.subs[0], at = swSpot(w, R, u); if (!at) continue;
    L.push({ id: Math.random().toString(36).slice(2, 8), key: R.key, i: R.subs.indexOf(u), dx: at.x - u.ox * T, dy: at.y - u.oy * T });
    game.toast('A TREASURE MAP! Look at it in your bag, KEY page', '#ffcf8a'); game.save(); return true;
  }
  return false;
}
// a mark for each map whose spot is near
function swDigs(game, w) {
  const W = swOf(w), here = regionIndexAt(w.player.x);
  for (const q of game.profile.tmaps || []) { if (W.L.some(S => S.map === q.id)) continue; const A = swMapAt(q); if (!A || Math.abs(REGIONS.indexOf(A.R) - here) > 1) continue; swPut(game, w, { kind: 'dig', map: q.id, R: A.R, u: A.u, x: A.x, y: A.y, keep: true, wait: 1e12 }, !!q.told); q.told = true; }
}
function swDig(game, w, S) {
  const pr = game.profile; pr.tmaps = (pr.tmaps || []).filter(q => q.id !== S.map); S.gone = true;
  for (let i = 0; i < 12; i++) w.particles.push({ x: S.x + rand(-8, 8), y: S.y, vx: rand(-40, 40), vy: rand(-90, -30), t: 0, life: rand(300, 520), col: i % 2 ? '#8a5a30' : '#b8844a', size: 2, drag: 0.92 });
  swChest(w, S.x, S.y, { kind: 'dig', zone: S.R.zone, rank: swRankOf(S) }); swChime(); game.toast('You dug up a buried chest!', '#ffd23f');
  if (S.u.below) { const sp = pick(swPool(S.R)); for (let k = 0; k < SW.map.guards; k++) { const a = k / SW.map.guards * Math.PI * 2 + 0.5; swFoe(w, S.R, sp, swRankOf(S), S.x + Math.cos(a) * 74, S.y + Math.sin(a) * 48, { aggro: true, provoked: true }); } game.toast('Something heard you digging…', '#ff9a7a'); }
  game.save();
}
// its picture: the side zone as a drawing on parchment, from the land itself
const SW_PIC = {};
function swMapPic(w, q) {
  if (SW_PIC[q.id]) return SW_PIC[q.id]; const A = swMapAt(q); if (!A || !w.map) return null;
  const u = A.u, k = 4, c = document.createElement('canvas'), M = w.map; c.width = u.w * k; c.height = u.h * k; const g = c.getContext('2d'), open = (x, y) => x >= u.ox && y >= u.oy && x < u.ox + u.w && y < u.oy + u.h && !M.solid[y * M.w + x] && (!M.reach || !!M.reach[y * M.w + x]), r = seededRng(hashStr(q.id));
  g.fillStyle = '#d9b77c'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < u.h; y++) for (let x = 0; x < u.w; x++) {
    const o = open(u.ox + x, u.oy + y), X = x * k, Y = y * k;
    if (o) { g.fillStyle = r() < 0.08 ? '#e6cb95' : '#efd9a8'; g.fillRect(X, Y, k, k); g.fillStyle = '#7a4c26'; if (!open(u.ox + x - 1, u.oy + y)) g.fillRect(X, Y, 1, k); if (!open(u.ox + x + 1, u.oy + y)) g.fillRect(X + k - 1, Y, 1, k); if (!open(u.ox + x, u.oy + y - 1)) g.fillRect(X, Y, k, 1); if (!open(u.ox + x, u.oy + y + 1)) g.fillRect(X, Y + k - 1, k, 1); }
    else if ((x + y * 2) % 5 === 0) { g.fillStyle = '#b98f55'; g.fillRect(X + 1, Y, 1, 3); g.fillRect(X, Y + 1, 3, 1); }
  }
  const P = u.path && u.path.length ? u.path[u.below ? u.path.length - 1 : 0] : null, way = P && swPath(w, P[0] * T + 8, P[1] * T + 8, A.x, A.y, true);
  if (way) { g.fillStyle = '#a8542e'; way.forEach(([x, y], i) => { if (i % 3 === 1) g.fillRect(Math.round((x / T - u.ox) * k) - 1, Math.round((y / T - u.oy) * k) - 1, 2, 2); }); }
  const X = Math.round(q.dx / T * k), Y = Math.round(q.dy / T * k); for (const [col, off] of [['#fff0cc', 1], ['#c8242c', 0]]) { g.fillStyle = col; for (let i = -5; i <= 5; i++) { g.fillRect(X + i - 1 - off, Y + i - 1 - off, 3 + off * 2, 3 + off * 2); g.fillRect(X + i - 1 - off, Y - i - 1 - off, 3 + off * 2, 3 + off * 2); } }
  return (SW_PIC[q.id] = c);
}
const SW_MAPWIN = { x: 170, y: 34, w: 300, h: 280 };
function swMapWhere(w, q) {
  const A = swMapAt(q); if (!A) return ['This map is of another land.', '']; const p = w.player, i = REGIONS.indexOf(A.R), n = i - regionIndexAt(p.x), side = A.u.below ? 'below the road' : 'above the road';
  return [`${areaName(A.R)}, ${side}`, `${ZONES[A.R.zone].name} · ${!w.overworld || w.interior || inTown(p.x) ? `stage ${areaStage(A.R).i} of ${areaStage(A.R).n}` : n === 0 ? 'you are in this area' : `${Math.abs(n)} area${Math.abs(n) > 1 ? 's' : ''} ${n < 0 ? 'west' : 'east'} of you`}`];
}
MAIN_MENU_UPDATE.swmap = (game, m) => { const B = SW_MAPWIN; if (navInput().back || hit('Enter', 'NumpadEnter', 'Space') || clicked(B.x + B.w / 2 - 50, B.y + B.h - 32, 100, 20) || (mouse.click && !clicked(B.x, B.y, B.w, B.h))) { mouse.click = false; consume('Enter'); if (m.back) game.openMenu(m.back); else game.closeMenu(); } };
MAIN_MENU_DRAW.swmap = (game, m, now) => {
  const B = SW_MAPWIN, q = (game.profile.tmaps || []).find(t => t.id === m.id), w = game.world; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); zWindow(B.x, B.y, B.w, B.h);
  goldText('TREASURE MAP', B.x + B.w / 2, B.y + 20, 11, { spacing: 1 }); const c = q && swMapPic(w, q);
  if (c) { const k = Math.min(1.45, (B.w - 48) / c.width, 158 / c.height), W = Math.round(c.width * k), H = Math.round(c.height * k), x = Math.round(B.x + (B.w - W) / 2), y = B.y + 36; ctx.fillStyle = '#5a3818'; ctx.fillRect(x - 3, y - 3, W + 6, H + 6); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x, y, W, H); ctx.restore(); }
  const L = q ? swMapWhere(w, q) : ['', '']; text(L[0], B.x + B.w / 2, B.y + 208, '#ffe9a8', fitSize(L[0], B.w - 40, 9, 7)); text(L[1], B.x + B.w / 2, B.y + 222, '#e8e2cf', fitSize(L[1], B.w - 40, 8, 7)); text(TOUCH.on ? 'Go to the red X and tap TALK to dig' : 'Go to the red X and press Enter to dig', B.x + B.w / 2, B.y + 236, '#c9e8c0', 7.5);
  popupButton({ x: B.x + B.w / 2 - 50, y: B.y + B.h - 32, w: 100, h: 20, label: 'CLOSE  [Esc]', primary: true }, now);
};
{ const base = rtrKeyList; rtrKeyList = pr => { const L = base(pr), w = window.GAME && GAME.world; if (w && w.player) for (const q of pr.tmaps || []) { const s = swMapWhere(w, q); L.unshift({ id: 'tmap', name: 'Treasure Map', col: '#ffcf8a', art: (x, y) => swScroll(x, y), line: 'Enter: look at the map', desc: `${s[0]}. ${s[1]}.`, use: g => { consume('Enter'); g.openMenu({ type: 'swmap', id: q.id, back: g.menu }); } }); } return L; }; }
function swScroll(x, y) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); const f = (c, ...r) => { ctx.fillStyle = c; ctx.fillRect(...r); }; f('#4a2c12', -14, -11, 28, 22); f('#efd9a8', -12, -9, 24, 18); f('#d9b77c', -12, -9, 3, 18); f('#d9b77c', 9, -9, 3, 18); f('#b98f55', -7, -5, 5, 2); f('#b98f55', -4, -2, 6, 2); f('#a8542e', -5, 4, 2, 2); f('#a8542e', -1, 3, 2, 2); f('#c8242c', 2, -1, 2, 2); f('#c8242c', 6, -1, 2, 2); f('#c8242c', 4, 1, 2, 2); f('#c8242c', 2, 3, 2, 2); f('#c8242c', 6, 3, 2, 2); ctx.restore(); }

// ---- the stray: saved in pr.stray, always in the same side zone until it moves to your farm
function swStrayPut(game, w, first) {
  const pr = game.profile, Q = pr.stray, W = swOf(w); if (!Q || W.L.some(S => S.kind === 'stray')) return;
  const A = swMapAt(Q); if (!A) { pr.stray = null; return; } if (Math.abs(REGIONS.indexOf(A.R) - regionIndexAt(w.player.x)) > 1) return;
  const at = findOpen(w, A.x, A.y); swPut(game, w, { kind: 'stray', R: A.R, u: A.u, x: at.x, y: at.y, keep: true, wait: 1e12, A: { k: Q.k, x: at.x, y: at.y, dir: 2, act: 'eat', t: 0, left: 3000 } }, !first && Q.fed === (pr.day || 0));
}
// room on a farm: Hearthvale's first, then an owned outpost's
const swRoom = pr => { for (const t of yardTowns()) if ((t == null || ownsTownHome(pr, t)) && yardAt(pr, t).kept.length < YARD.barnCap) return { t }; return null; };
function swFeed(game, w, S) {
  const pr = game.profile, Q = pr.stray, day = pr.day || 0, k = Q.k; if (Q.fed === day) { game.toast(`The ${k} nuzzles your hand. Bring food again tomorrow (${Q.n}/${SW.stray.need})`, '#ffd0dc'); return; }
  if (Q.n >= SW.stray.need - 1 && !swRoom(pr)) { game.toast(`The ${k} wants to come home with you, but your farms are full (${YARD.barnCap} animals each)`, '#ffb0a0'); return; }
  const food = YARD.feed.find(id => itemCount(pr, id) > 0) || ['bread', 'egg', 'milk'].find(id => ITEMS[id] && itemCount(pr, id) > 0); if (!food) { game.toast(`The ${k} looks hungry. Bring it a crop from your bag`, '#ffb0a0'); return; }
  addItem(pr, food, -1); Q.fed = day; Q.n++; for (let i = 0; i < 5; i++) w.particles.push({ x: S.x + rand(-8, 8), y: S.y - 22 - rand(0, 8), vx: rand(-6, 6), vy: -16, t: 0, life: 900, col: '#ff9ab8', size: 2 }); swChime(1);
  if (Q.n < SW.stray.need) { game.toast(`The ${k} eats your ${ITEMS[food].name.toLowerCase()} and trusts you a little more (${Q.n}/${SW.stray.need}). Come back tomorrow`, '#ffd0dc'); game.save(); return; }
  const H = swRoom(pr), Y = yardOf(pr), Z = yardAt(pr, H.t), i = Z.kept.length; Z.kept.push(k); (Y.love = Y.love || {})[H.t == null ? `k${i}` : `t${H.t}k${i}`] = 3;
  pr.stray = null; pr.strayDay = day + 1; S.gone = true; w.rings.push({ x: S.x, y: S.y, r: 26, t: 0, col: '#ff9ab8' }); swChime(); game.toast(`The ${k} is your friend now! It moved to your farm in ${farmName(H.t)}`, '#ff9ab8'); game.save();
}

// ---- the strange shrine
function swTouch(game, w, S) {
  const p = w.player, pr = game.profile, z = S.R.zone; S.used = 3000; S.at = 1; let msg, col = '#9fffd0';
  if (Math.random() < 0.65) {
    const r = Math.random();
    if (r < 0.3) { p.buffAtk = Math.max(p.buffAtk || 0, 180000); msg = 'Strength: +25% attack for 3 minutes'; }
    else if (r < 0.55) { p.spellHasteT = Math.max(p.spellHasteT || 0, 90000); msg = 'Quick mind: faster spells for 90 seconds'; }
    else if (r < 0.8) { p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; p.shield = Math.max(p.shield || 0, Math.round(p.maxHp * 0.3)); msg = 'Guard: fully healed, with a shield'; }
    else { const g = 200 + z * 160; swGold(game, g); pr.coins = (pr.coins || 0) + 1; msg = `Fortune: +${g} G and a coin`; col = '#ffd23f'; }
  } else { const k = pick(['weak', 'blind', 'soak', 'cursed']), g = 60 + z * 50; applyDebuff(w, p, k, null); swGold(game, g); msg = `${DEBUFFS[k].name} for a moment… but ${g} G lay at its foot`; col = '#d8a8ff'; }
  w.rings.push({ x: S.x, y: S.y, r: 40, t: 0, col }, { x: p.x, y: p.y, r: 22, t: -120, col }); swChime(1); game.toast(`The shrine answers. ${msg}`, col); game.save();
}

// ---- the moon garden: on some nights, rolled once a night
function swMoonRoll(game, w) {
  const pr = game.profile, day = pr.day || 0, W = swOf(w); if (!isNight(pr) || pr.moonN === day || W.L.some(S => S.kind === 'moon')) return;
  const go = SW.moonTest || hashStr(`${WORLD_SEED}:moon${day}`) % 100 < SW.moon.chance * 100; if (!go) { pr.moonN = day; return; }
  const q = swSide(w, false), at = q && swSpot(w, q.R, q.u, { pad: 44, tall: 34 }); if (!at) return; pr.moonN = day;
  const fl = []; for (let i = 0; i < SW.moon.n; i++) { const a = i / SW.moon.n * Math.PI * 2, x = Math.round(at.x + Math.cos(a) * 30), y = Math.round(at.y + Math.sin(a) * 18); if (mapReach(w.map, x, y) && !w.blocked(x, y)) fl.push({ x, y, art: [['202', 1], ['202', 2], ['202', 0]][i % 3], id: null }); }
  if (!fl.length) return; const ids = [Math.random() < 0.12 ? 'seed_dragonfruit' : 'seed_nectarine', 'seed_pumpkin', 'seed_nectarine', 'seed_berry', 'seed_tomato'].sort(() => Math.random() - 0.5), mf = randi(0, fl.length - 1);
  // (always one Moonflower Seed, however many flowers found room)
  fl.forEach((f, i) => { f.id = i === mf ? 'seed_moonflower' : ids[i % ids.length]; });
  swPut(game, w, { kind: 'moon', R: q.R, u: q.u, x: at.x, y: at.y, fl, wait: 1e12, keep: true });
}
const swFlower = (w, S) => S.kind === 'moon' && S.fade > 0.4 ? S.fl.find(f => !f.got && Math.hypot(f.x - w.player.x, f.y - w.player.y) < SW.moon.reach) : null;

// ---- Enter
function swNear(w) {
  const p = w.player; if (!p || p.dead || !w.sw) return null; let best = null, bd = 1e9; const try_ = (S, x, y, r, say) => { const d = Math.hypot(x - p.x, y - p.y); if (d < r && d < bd) { bd = d; best = { S, x, y, say }; } };
  for (const S of w.sw.L) {
    if (S.gone) continue;
    if (S.kind === 'shrine' && !S.used) try_(S, S.x, S.y, 34, 'Enter: touch the shrine');
    if (S.kind === 'dig') try_(S, S.x, S.y, SW.map.reach, 'Enter: dig');
    if (S.kind === 'stray') try_(S, S.x, S.y, SW.stray.reach, GAME.profile.stray && GAME.profile.stray.fed === (GAME.profile.day || 0) ? 'Enter: pet' : `Enter: give food (${(GAME.profile.stray || {}).n || 0}/${SW.stray.need})`);
    if (S.kind === 'merchant' || (S.kind === 'cart' && S.done)) try_(S, S.npc.x, S.npc.y, 38, 'Enter: shop');
    if (S.kind === 'escort' && !S.going) try_(S, S.npc.x, S.npc.y, 38, `Enter: walk with ${S.name}`);
    if (S.kind === 'moon') { const f = swFlower(w, S); if (f) { try_(S, f.x, f.y, SW.moon.reach, 'Enter: pick'); if (best && best.S === S) best.f = f; } }
  }
  return best;
}
function swInteract(game, w) {
  if (!swOn(game, w)) return false; const N = swNear(w); if (!N) return false; const S = N.S;
  if (S.kind === 'shrine') swTouch(game, w, S); else if (S.kind === 'dig') swDig(game, w, S); else if (S.kind === 'stray') swFeed(game, w, S);
  else if (S.shop) { game.openMenu({ type: 'swshop', S, cur: 0 }); swStock(game, S); }
  else if (S.kind === 'escort') { S.going = true; S.at = 1; S.npc.marker = null; swSpeak(S.npc, `Thank you! To ${S.to}, then.`); game.toast(`Walk ${S.name} to ${S.to}. Stay close and keep monsters away`, '#ffe9a8'); }
  else if (S.kind === 'moon') { const f = N.f; f.got = true; addItem(game.profile, f.id, 1); w.rings.push({ x: f.x, y: f.y, r: 16, t: 0, col: '#bfd4ff' }); swChime(1); game.toast(`Picked ${ITEMS[f.id].name}`, f.id === 'seed_moonflower' || f.id === 'seed_dragonfruit' ? '#ffd23f' : '#cfe0ff'); if (S.fl.every(q => q.got)) game.toast('The moon garden grows dim. Goodnight, garden', '#cfe0ff'); game.save(); }
  return true;
}
{ const wi = wandererInteract; wandererInteract = (game, w) => (w && w.overworld && swInteract(game, w)) || wi(game, w); }

// ---- the merchants' shop: five things, one of each
function swStock(game, S) {
  if (S.shop.L) return; const z = S.R.zone, Z = ZONES[z], pr = game.profile, rank = Math.min(9, Z.ranks[1]), cut = 1 - S.shop.off, P = n => Math.max(10, Math.round(n * cut / 10) * 10);
  const card = rwCard(Z.mobs.filter(id => D.monsters[id]), rank), arc = makeCard(pick(ARCANA_CARDS), Math.max(1, rank - 1)), gear = makeGear(pick(GEAR_SLOTS), rank, pr.cls);
  S.shop.L = [{ kind: 'card', it: card, price: P(cardWorth(card) * 3) }, { kind: 'card', it: arc, price: P(cardWorth(arc) * 3) }, { kind: 'gear', it: gear, price: P(gearPrice(gear) * 1.5) },
    { kind: 'map', name: 'Treasure Map', sub: 'A buried chest, somewhere near', price: P(1200 + z * 900) }, { kind: 'item', id: 'seed_moonflower', name: ITEMS.seed_moonflower.name, sub: 'Three real days to bloom, very rare', price: P(1500) }];
}
const SW_SHOP = { x: 130, y: 36, w: 380, h: 274 }, swRow = i => ({ x: SW_SHOP.x + 18, y: SW_SHOP.y + 50 + i * 36, w: SW_SHOP.w - 36, h: 33 }), swBuyBtn = () => ({ x: SW_SHOP.x + 70, y: SW_SHOP.y + SW_SHOP.h - 34, w: 150, h: 21 }), swShutBtn = () => ({ x: SW_SHOP.x + 232, y: SW_SHOP.y + SW_SHOP.h - 34, w: 80, h: 21 });
function swBuy(game, m) {
  const r = m.S.shop.L[m.cur], pr = game.profile; if (!r || r.sold) return; const say = (s, col) => { m.say = { s, col, at: performance.now() }; };
  if ((pr.gold || 0) < r.price) { say(`You need ${fmtG(r.price)}`, '#ff9a8a'); return; }
  if (r.kind === 'gear' && pr.gear.length >= 80) { say('Your gear storage is full (80)', '#ff9a8a'); return; }
  if (r.kind === 'map') { const n = (pr.tmaps || []).length; if (n >= SW.map.max) { say(`You can hold ${SW.map.max} maps`, '#ff9a8a'); return; } if (!swMapGive(game, game.world, m.S.R)) { say('He cannot find the map right now', '#ff9a8a'); return; } }
  else if (r.kind === 'item') addItem(pr, r.id, 1); else game.pickup({ kind: r.kind, item: r.it });
  pr.gold -= r.price; r.sold = true; swChime(); say('A pleasure doing business', '#9fffd0'); game.save();
}
MAIN_MENU_UPDATE.swshop = (game, m) => {
  const L = m.S.shop.L || [], k = navInput(), B = swBuyBtn(), C = swShutBtn(); if (k.back || clicked(C.x, C.y, C.w, C.h)) { mouse.click = false; game.closeMenu(); return; }
  if (k.u) m.cur = (m.cur + L.length - 1) % L.length; if (k.d) m.cur = (m.cur + 1) % L.length; let ok = k.ok || clicked(B.x, B.y, B.w, B.h);
  L.forEach((r, i) => { const Q = swRow(i); if (clicked(Q.x, Q.y, Q.w, Q.h)) m.cur = i; }); if (ok) { mouse.click = false; swBuy(game, m); }
};
MAIN_MENU_DRAW.swshop = (game, m, now) => {
  const W = SW_SHOP, S = m.S, L = S.shop.L || [], pr = game.profile; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); zWindow(W.x, W.y, W.w, W.h);
  goldText(S.title || (S.kind === 'cart') ? S.title || 'GRATEFUL MERCHANT' : 'SECRET MERCHANT', W.x + W.w / 2, W.y + 20, 11, { spacing: 1 }); text(S.sub ? S.sub : S.kind === 'cart' ? 'Everything 30% off, for saving the cart' : 'One of each, and only today', W.x + 20, W.y + 38, '#e8e2cf', 7.5, 'left'); text(`You have ${fmtG(pr.gold || 0)}`, W.x + W.w - 20, W.y + 38, '#ffd23f', 8, 'right');
  L.forEach((r, i) => { const B = swRow(i), on = m.cur === i, can = (pr.gold || 0) >= r.price; ctx.fillStyle = on ? 'rgba(255,216,96,0.16)' : 'rgba(0,0,0,0.3)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.strokeStyle = on ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    ctx.save(); if (r.sold) ctx.globalAlpha = 0.4;
    if (r.it) mktThumb(r.kind, r.it, B.x, B.y, now); else if (r.kind === 'map') swScroll(B.x + 20, B.y + B.h / 2); else if (r.id === 'coins') casinoCoin(B.x + 20, B.y + B.h / 2, 20, now); else iconCentered('items', itemIcon(r.id), B.x + 20, B.y + B.h / 2, 20);
    const nm = r.it ? mktItemName(r.kind, r.it) : r.name, sub = r.it ? `Rank ${RANKS[r.it.tier || 0]} ${r.kind === 'gear' ? 'gear' : 'card'}` : r.sub; text(nm, B.x + 42, B.y + 11, r.it ? rankColor(r.it.tier || 0, now) : '#ffe9a8', fitSize(nm, B.w - 130, 9, 7), 'left'); text(sub, B.x + 42, B.y + 23.5, '#e0d2b8', 7.5, 'left');
    ctx.restore(); text(r.sold ? 'SOLD' : fmtG(r.price), B.x + B.w - 10, B.y + B.h / 2 + 0.5, r.sold ? '#ff9a8a' : can ? '#ffd23f' : '#d8a088', 9, 'right'); });
  const r = L[m.cur]; popupButton({ ...swBuyBtn(), label: !r || r.sold ? 'SOLD' : `BUY · ${fmtG(r.price)}  [Enter]`, primary: !!r && !r.sold && (pr.gold || 0) >= r.price }, now); popupButton({ ...swShutBtn(), label: 'CLOSE' }, now);
  const Y = m.say; if (Y && now - Y.at < 3500) { const wv = textW(Y.s, 7.5) + 20, y = W.y + W.h + 13; ctx.fillStyle = 'rgba(12,8,5,0.94)'; rrect(ctx, VW / 2 - wv / 2, y - 8, wv, 16, 4); ctx.fill(); text(Y.s, VW / 2, y + 0.3, Y.col, 7.5); }
};

// ---- drawing
function swObj(bank, fi, x, y, k = 1, a = 1) { const r = objRec(bank, fi); if (!r) return 0; ctx.save(); ctx.globalAlpha *= a; ctx.imageSmoothingEnabled = false; ctx.drawImage(img(D.objects.img), r[0], r[1], r[2], r[3], Math.round(x - r[2] * k / 2), Math.round(y - r[3] * k), r[2] * k, r[3] * k); ctx.restore(); return r[3] * k; }
const swShade = (x, y, rx, ry, a = 0.24) => plOval(x, y, rx, ry, `rgba(0,0,0,${a})`);
function swGlow(w, x, y, r, col, a) { (w.nightDraw = w.nightDraw || []).push(() => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }); }
// the broken cart, in the crates' browns: a cream cover on hoops, one wheel on, one lying in the grass
let swCartPic = null;
function swCart() {
  if (swCartPic) return swCartPic; const c = document.createElement('canvas'); c.width = 60; c.height = 44; const g = c.getContext('2d'), f = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
  const wheel = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r + 0.4) continue; const rim = d > r - 2, sp = Math.abs(x) < 1 || Math.abs(y) < 1; if (rim || sp || d < 2) f(d > r - 0.8 ? '#3a200e' : rim ? '#8a5428' : '#6a3c1a', cx + x, cy + y, 1, 1); } };
  for (let x = 0; x < 38; x++) { const h = Math.round(Math.sqrt(1 - ((x - 18.5) / 19.5) ** 2) * 18), y = 22 - h, rib = x % 9 < 1; f('#4a2c12', 8 + x, y - 1, 1, h + 1); f(rib ? '#c0a878' : x > 26 ? '#d8c49a' : '#f0e2bc', 8 + x, y, 1, h); if (y < 20) f(rib ? '#d8c49a' : '#fff6dc', 8 + x, y, 1, 2); }
  f('#3a200e', 5, 21, 44, 11); f('#a8682e', 6, 22, 42, 9); f('#c8884a', 6, 22, 42, 2); f('#7a4820', 6, 26, 42, 1); f('#7a4820', 6, 30, 42, 1); for (const x of [6, 20, 34, 47]) f('#5a3416', x, 22, 1, 9); f('#3a200e', 48, 27, 10, 3); f('#8a5428', 48, 28, 9, 1);
  wheel(15, 34, 7); f('#3a200e', 38, 32, 3, 5); g.save(); g.translate(44, 40); g.scale(1, 0.45); g.restore(); for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y * 2.4); if (d <= 8.4 && (d > 5.6 || Math.abs(x) < 1 || y === 0)) f(d > 7.4 ? '#3a200e' : '#8a5428', 46 + x, 40 + y, 1, 1); }
  return (swCartPic = c);
}
function swDraw(w, now, items) {
  const p = w.player;
  for (const S of w.sw.L) {
    if (S.gone || Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 340) continue; const x = Math.round(S.x), y = Math.round(S.y);
    if (S.kind === 'shrine') items.push({ y, draw: () => { swShade(x, y - 2, 13, 5); const h = swObj('314', S.used ? 2 : 3, x, y + 2, 1, S.used ? Math.min(1, S.used / 900) : 1); if (!S.used) { swGlow(w, x, y - h + 8, 24, '#a890ff', 0.3 + 0.1 * Math.sin(now / 600)); worldTag([['STRANGE SHRINE', '#ffffff', 7.5], ['blessing or curse?', '#d8c0ff', 7]], x, y - h - 12); } } });
    if (S.kind === 'dig') { for (let i = -5; i <= 5; i++) { ctx.fillStyle = '#4a2a12'; ctx.fillRect(x + i * 1.5 - 2, y + i * 0.8 - 1, 4, 3); ctx.fillRect(x + i * 1.5 - 2, y - i * 0.8 - 1, 4, 3); } for (let i = -5; i <= 5; i++) { ctx.fillStyle = '#c8302c'; ctx.fillRect(x + i * 1.5 - 1, y + i * 0.8 - 1, 2, 2); ctx.fillRect(x + i * 1.5 - 1, y - i * 0.8 - 1, 2, 2); } gleam(x + 7, y - 8 + Math.sin(now / 300) * 2, 3, '#fff0b0', 0.9); }
    if (S.kind === 'spirit' && !S.chest) items.push({ y, draw: () => { const b = Math.sin(now / 420) * 3, cy = Math.round(y - 18 + b); ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x - 3, y, 6, 2); swGlow(w, x, cy, 24, '#9fd8ff', 0.6); (w.nightDraw = w.nightDraw || []).push(() => { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(x - 3, cy - 2, 6, 5); ctx.fillRect(x - 2, cy - 3, 4, 7); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, cy - 1, 4, 3); ctx.fillRect(x - 1, cy - 2, 2, 5); ctx.fillStyle = '#c8ecff'; ctx.fillRect(x - 1, cy - 6 - Math.floor(now / 200) % 2, 2, 2); }); } });
    if (S.kind === 'rainbow' && S.bow) { const a = Math.min(1, (now - S.bow) / 2500) * (S.out ? Math.max(0, 1 - S.out / 1500) : 1); items.push({ y: y - 3, draw: () => { const r = objRec('305', 1); if (r) swObj('305', 1, x - r[2] + 10, y + 1, 2, a * 0.92); } }); swGlow(w, x, y - 8, 26, '#ffe9c0', 0.35 * a); }
    if (S.kind === 'stray' && GAME.profile.stray) items.push({ y, draw: () => { drawAnimal(S.A); const h = S.A.k === 'chicken' ? 26 : 42, n = GAME.profile.stray.n; for (let i = 0; i < SW.stray.need; i++) swHeart(x - 11 + i * 11, y - h, i < n ? '#ff7a9a' : '#5a4a54'); } });
    if (S.kind === 'cart') items.push({ y: y + 2, draw: () => { swShade(x, y, 26, 6); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(swCart(), x - 30, y - 40); ctx.restore(); swObj('017', 0, x - 34, y + 3); } });
    if (S.kind === 'merchant') { swObj('206', 5, x, y + 24, 0.8); items.push({ y: y + 1, draw: () => { swObj('017', 0, x - 24, y + 4); swObj('206', 4, x + 22, y + 4); swGlow(w, x + 22, y - 12, 22, '#ffd890', 0.35); } }); }
    if (S.kind === 'moon') for (const f of S.fl) if (!f.got) { items.push({ y: f.y, draw: () => { swShade(f.x, f.y - 1, 6, 2, 0.18 * S.fade); swObj(f.art[0], f.art[1], f.x, f.y, 1, S.fade); } });
      swGlow(w, f.x, f.y - 9, 20, '#7fa8ff', Math.max(0, S.fade) * (0.26 + 0.08 * Math.sin(now / 700 + f.x)));
      // (lit from within: drawn once more over the night's tint, but not over a hero standing in front of it)
      if (!(p.y > f.y && p.y < f.y + 44 && Math.abs(p.x - f.x) < 22)) (w.nightDraw = w.nightDraw || []).push(() => swObj(f.art[0], f.art[1], f.x, f.y, 1, Math.max(0, S.fade) * 0.85));
    }
    if (S.kind === 'escort' && S.going) items.push({ y: y + 1, draw: () => { for (let i = 0; i < SW.esc.hearts; i++) swHeart(x - 11 + i * 11, y - 52, i < S.hp ? '#ff7a9a' : '#5a4a54'); } });
  }
  const N = !(GAME.menu) && swNear(w); if (N) (w.nightDraw = w.nightDraw || []).push(() => { const s = N.say, wd = textW(s, 7.5) + 12, y = N.y + 13; ctx.fillStyle = 'rgba(14,9,20,0.84)'; rrect(ctx, N.x - wd / 2, y - 6.5, wd, 13, 4); ctx.fill(); text(s, N.x, y + 0.3, '#ffe9a8', 7.5); });
}
function swHeart(x, y, col) { x = Math.round(x); y = Math.round(y); ctx.fillStyle = '#2a1018'; ctx.fillRect(x - 4, y - 3, 9, 5); ctx.fillRect(x - 3, y - 4, 3, 7); ctx.fillRect(x + 1, y - 4, 3, 7); ctx.fillRect(x - 2, y + 2, 5, 2); ctx.fillRect(x - 1, y + 3, 3, 2); ctx.fillStyle = col; ctx.fillRect(x - 3, y - 2, 7, 3); ctx.fillRect(x - 2, y - 3, 2, 5); ctx.fillRect(x + 1, y - 3, 2, 5); ctx.fillRect(x - 1, y + 1, 3, 2); ctx.fillRect(x, y + 3, 1, 1); }
{
  const ds = drawSideShrines; drawSideShrines = (w, now, items) => { const r = ds(w, now, items); try { if (w.sw && w.overworld && !w.interior) swDraw(w, now, items); } catch (e) { if (!swDraw.warned) { swDraw.warned = true; console.warn('sidewild draw', e); } } return r; };
  const st = safeTick; safeTick = (game, w, dt) => { const r = st(game, w, dt); try { swTick(game, w, dt); } catch (e) { if (!swTick.warned) { swTick.warned = true; console.warn('sidewild', e); } } return r; };
  // our lights and the Enter line go on top of the night (drawDayNight tints the finished picture)
  const dn = drawDayNight; drawDayNight = (w, cam, now, ...a) => {
    const r = dn(w, cam, now, ...a), L = w && w.nightDraw; if (!L || !L.length) return r; w.nightDraw = [];
    const k = w.zoom || ZOOM; ctx.save(); try { ctx.scale(k, k); ctx.translate(Math.round(-cam.x), Math.round(-cam.y)); for (const f of L) f(); } catch (e) { if (!swDraw.warned) { swDraw.warned = true; console.warn('sidewild light', e); } } ctx.restore(); return r;
  };
  // the light rain before a rainbow: thin slanted drops, soft at both ends
  const dw = drawWeather; drawWeather = (w, now, ...a) => {
    const r = dw(w, now, ...a), S = w.sw && w.overworld && !w.interior && w.sw.L.find(q => q.rain > 0); if (!S || (typeof inTown === 'function' && inTown(w.player.x))) return r;
    const k = Math.min(1, (SW.rain.ms - S.rain) / 3000, S.rain / SW.rain.fade); ctx.save(); ctx.globalAlpha = 0.1 * k; ctx.fillStyle = '#5a78a0'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#d8e8ff';
    for (let i = 0; i < 70; i++) { const v = 0.26 + (i % 5) * 0.03, y = (now * v + i * 97) % (VH + 20) - 10, x = ((i * 53.7 - y * 0.22) % VW + VW) % VW; ctx.fillRect(Math.round(x), Math.round(y), 1, 5); ctx.fillRect(Math.round(x) - 1, Math.round(y) + 5, 1, 4); } ctx.restore(); return r;
  };
  // the timers under the clock
  const zh = drawZoneEventHud; drawZoneEventHud = (game, now) => { const r = zh(game, now), w = game.world; if (!w || !w.sw || w.interior || !hudTopOn() || inTown(w.player.x)) return r;
    for (const S of w.sw.L) { let s = null; if (S.kind === 'goblins' && S.at) s = `GREEDY THIEVES · ${S.foes.filter(m => !m.dead && !m.remove).length} left · ${Math.max(0, Math.ceil(S.left / 1000))}s`; else if (S.kind === 'escort' && S.going) s = `ESCORT ${S.name.toUpperCase()} · ${Math.floor(S.i / S.path.length * 100)}%`; if (s) { hudTopPlate(s, '#ffe9b0', '#b8862a'); break; } } return r; };
  // the radar: a small star in the event's colour; at the rim while it is further off
  const dr = drawRadar; drawRadar = (world, now) => {
    const r = dr(world, now), G = window.GAME, p = world && world.player; if (!world || !world.sw || !G || G.world !== world || !p || !world.overworld || world.interior || G.menu || G.scene !== 'world' || SET.radar === false || inTown(p.x)) return r;
    const { x: cx, y: cy } = RADAR.at(), R = RADAR.r, k = R / RADAR.range; resetView(); ctx.save();
    for (const S of world.sw.L) { if (S.gone || (S.kind === 'rainbow' && !S.bow)) continue; const dx = (S.x - p.x) * k, dy = (S.y - p.y) * k, d = Math.hypot(dx, dy), rim = d > R - 5, q = rim ? (R - 1) / d : 1, x = Math.round(cx + dx * q), y = Math.round(cy + dy * q), col = SW_INFO[S.kind][1], b = rim && Math.sin(now / 400) > 0 ? 1 : 0;
      ctx.fillStyle = '#120a18'; ctx.fillRect(x - 4 - b, y - 1, 9 + b * 2, 3); ctx.fillRect(x - 1, y - 4 - b, 3, 9 + b * 2); ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = col; ctx.fillRect(x - 3 - b, y, 7 + b * 2, 1); ctx.fillRect(x, y - 3 - b, 1, 7 + b * 2); ctx.fillRect(x - 1, y - 1, 3, 3); }
    ctx.restore(); return r;
  };
}

;
// ==== js/sidepaths.js ====
'use strict';
// THE WAYS TO THE SIDE ZONES (2026-12-25, the user: "a better path that leads to side zones to show theres more to explore on the map").
// The way to the Heights or the Depths was a short strip of sand by its bridge, joined to nothing (none at all in the snow and the desert).
//   ROAD   it now branches off the area's own road, winds round the trees to the bridge and runs on a little way inside. Laid in each land's
//          own road tiles: map 088's sandy road in the green lands (the rules of hearth088.js), the frost cobbles in the snow (frostroad.js),
//          the brick road (tiles 4-6, 14-16, 24-26) in the desert, and on the cloud islands loose stepping stones cut from their own art (tiles
//          34 and 83), the user's pick C of 2026-12-25 ("path in the sky area is ugly it doesnt blend well with the cloud").
//   SIGN   a small signpost with a lantern where it leaves the road: an arrow up or down, and beside it what waits there.
// Only the picture changes: nothing here is solid and no ground opens or closes. Painted with the maps (world.js, paintOverworldSteps s2).
const SPATH = { on: true, inside: 9, near: 96, bend: 2.4 };
const spHash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
// gentle bends: a smooth noise the route prefers to follow
const spBend = (x, y) => { const s = 5, X = Math.floor(x / s), Y = Math.floor(y / s), fx = x / s - X, fy = y / s - Y, m = (a, b, k) => a + (b - a) * k; return m(m(spHash(X, Y), spHash(X + 1, Y), fx), m(spHash(X, Y + 1), spHash(X + 1, Y + 1), fx), fy); };
const spKind = ts => ts === 1 ? 'sand' : ts === 6 ? 'cobble' : ts === 3 ? 'brick' : ts === ISLES.ts ? 'cloud' : null;
// one map as a grid: what is open, what stands there, what is road already
function spGrid(q) {
  if (q.spG) return q.spG; const M = MAPS[q.map], W = M.w, H = M.h, stand = new Uint8Array(W * H), under = new Uint8Array(W * H), road = new Uint8Array(W * H), A = M.tileset === 1 && map088(M) ? bank088Art() : null;
  for (const [b, f, x, y] of M.objB || []) {
    const r = objRec(pad3(b), typeof wholeTree === 'function' ? wholeTree(pad3(b), f) : f); if (!r) continue; const x0 = x + r[4], y0 = y + r[5], x1 = x0 + r[2], y1 = y0 + r[3];
    const mark = (a, ax, ay, bx, by) => { for (let ty = Math.max(0, Math.floor(ay / T)); ty <= Math.min(H - 1, Math.floor((by - 1) / T)); ty++) for (let tx = Math.max(0, Math.floor(ax / T)); tx <= Math.min(W - 1, Math.floor((bx - 1) / T)); tx++) a[ty * W + tx] = 1; };
    mark(under, x0 + 3, y0 + 3, x1 - 3, y1); mark(stand, x0 + 3, Math.max(y0, y1 - 14), x1 - 3, y1);
  }
  if (A) for (let i = 0; i < W * H; i++) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0 && A.mat[t] === 'S') road[i] = 1; }
  if (M.tileset === ISLES.ts) for (let i = 0; i < W * H; i++) { const t = (M.ground[i] & 0xff) - 1; if (t !== 41 && t !== 17 && t !== 19) under[i] = 1; }   // (the clouds' rounded rims: the way keeps to their flat top)
  const open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = (q.oy + y) * WILDS.w + q.ox + x; return !WILDS.solid[i] && (!WILDS.reach || !!WILDS.reach[i]); };
  const G = { M, W, H, stand, under, road, open, A }; if (!(M.tileset === 1 && map088(M) && !A)) q.spG = G;   // (not kept while the land's art is still loading)
  return G;
}
// the cheapest way, two tiles wide, from a cell to the first cell `goal` accepts
// (narrow: only its own cell has to be open, for gaps one tile wide)
function spRoute(G, sx, sy, goal, narrow) {
  const { W, H } = G, N = W * H, cost = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), Q = [], s = sy * W + sx;
  const fits = (x, y) => x > 0 && y > 0 && x < W - 2 && y < H - 2 && G.open(x, y) && (narrow || G.open(x + 1, y) && G.open(x, y + 1) && G.open(x + 1, y + 1));
  const four = (a, i) => a[i] + a[i + 1] + a[i + W] + a[i + W + 1], put = (i, c) => { const k = Math.floor(c); (Q[k] = Q[k] || []).push(i); };
  cost[s] = 0; put(s, 0);
  for (let k = 0; k < Q.length; k++) for (let h = 0; Q[k] && h < Q[k].length; h++) {
    const i = Q[k][h]; if (done[i]) continue; done[i] = 1; const x = i % W, y = (i - x) / W;
    if (i !== s && goal(x, y)) { const out = []; for (let j = i; j !== s; j = prev[j]) out.push([j % W, Math.floor(j / W)]); out.push([sx, sy]); return out.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (!fits(nx, ny)) continue; const j = ny * W + nx; if (done[j]) continue;
      const c = cost[i] + 1 + spBend(nx, ny) * SPATH.bend + four(G.stand, j) * 30 + four(G.under, j) * 1.5; if (c < cost[j]) { cost[j] = c; prev[j] = i; put(j, c); }
    }
  }
  return null;
}
// the line people walk through an area with no road of its own: from its west crossing to its east one
function spWalk(R, G) {
  if (R.spW) return R.spW; const i = REGIONS.indexOf(R), set = new Uint8Array(G.W * G.H), end = (bd, x, dir) => { if (!bd) return null; const y = bd.y + Math.floor(bridgeRows(bd) / 2) - R.oy; for (let d = 0; d < 14; d++) for (const o of [0, -1, 1, -2, 2]) if (G.open(x + dir * d, y + o) && G.open(x + dir * d + 1, y + o) && G.open(x + dir * d, y + o + 1) && G.open(x + dir * d + 1, y + o + 1)) return [x + dir * d, y + o]; return null; };
  const a = end(WILDS.bridges[i - 1], 1, 1), b = end(WILDS.bridges[i], G.W - 3, -1), L = a && b ? spRoute(G, a[0], a[1], (x, y) => Math.abs(x - b[0]) <= 1 && Math.abs(y - b[1]) <= 1) : null;
  for (const [x, y] of L || []) set[y * G.W + x] = 1; return (R.spW = { set, any: !!L });
}
// the cells in a column from a map's edge up to (not with) row `to`
const spLead = (x, from, to) => { const L = []; for (let y = from; y !== to; y += Math.sign(to - from)) L.push([x, y]); return L; };
// every way out of an area: { P: road cells by map, sign } worked out once
function spPlan(R) { if (R.spP) return R.spP; const it = R.spJ || spPlanSteps(R); while (!it.next().done); R.spJ = null; return R.spP; }
function* spPlanSteps(R) {
  const out = new Map(), signs = [], lines = [], cloud = R.tileset === ISLES.ts, put = (q, x, y) => { let S = out.get(q); if (!S) out.set(q, S = new Set()); const G = spGrid(q); if (x >= 0 && y >= 0 && x < G.W && y < G.H) S.add(y * G.W + x); };
  const wide = (q, L) => { for (const [x, y] of L) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (spGrid(q).open(x + dx, y + dy)) put(q, x + dx, y + dy); };
  const T1 = R.spT && R.spT.length ? R.spT : null;   // (a goddess town: its ways are part of its own road)
  spGrid(R); yield; if (!T1 && spKind(R.tileset) !== 'sand') { spWalk(R, spGrid(R)); yield; }
  for (const u of R.subs || []) {
    if (!u.path || !u.path.length) continue; const xs = u.path.map(p => p[0]), ys = u.path.map(p => p[1]), gx = Math.min(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), G = spGrid(R), g2 = spGrid(u);
    for (const [x, y] of u.path) for (const q of T1 ? (T1.some(w => w.u === u && w.inside) ? [] : [u]) : [R, u]) if (y >= q.oy && y < q.oy + q.h && x >= q.ox && x < q.ox + q.w) for (const dx of x === gx ? [0, 1] : [0]) put(q, x + dx - q.ox, y - q.oy);
    yield;
    // to the road
    const tw = T1 && T1.find(w => w.u === u); const sx = gx - R.ox, sy = (u.below ? y0 - 2 : y1 + 1) - R.oy, isRoad = (x, y) => G.road[y * G.W + x] && G.open(x, y);
    const anyRoad = G.road.includes(1), toRoad = (x, y) => isRoad(x, y) || isRoad(x + 1, y) || isRoad(x, y + 1) || isRoad(x + 1, y + 1); let L = tw ? [[tw.x, tw.y]] : null;
    for (const nar of [false, true]) if (!L) L = anyRoad ? spRoute(G, sx, sy, toRoad, nar) : null;
    if (!L) { const K = spWalk(R, G); const near = (x, y) => K.set[y * G.W + x] === 1; L = K.any && (spRoute(G, sx, sy, near) || spRoute(G, sx, sy, near, true)) || null; }
    if (L && !tw) wide(R, L);
    if (cloud && L) lines.push([R, tw ? tw.line : [...spLead(gx - R.ox, u.below ? R.h - 1 : 0, sy), ...L]]);   // (the way as a line, for the stones)
    // a little way inside, towards the middle
    const ix = gx - u.ox, iy = (u.below ? y1 + 1 : y0 - 2) - u.oy, cx = u.w / 2, cy = u.h / 2, mid = (x, y) => Math.hypot(x - cx, y - cy) < 5, I = spRoute(g2, ix, iy, mid) || spRoute(g2, ix, iy, mid, true);
    if (I && !(tw && tw.inside)) wide(u, I.slice(0, SPATH.inside)); u.spIn = tw && tw.inside ? tw.inside.n : I ? Math.min(I.length, SPATH.inside) : 0; u.spLen = tw && tw.line ? tw.line.length : L ? L.length : 0;
    if (cloud && I) lines.push([u, [...spLead(ix, u.below ? 0 : u.h - 1, iy), ...I.slice(0, SPATH.inside)]]);
    if (!tw) signs.push({ R, u, L: L || [[sx, sy]] });   // (no signpost in a goddess town: its side grounds are part of her sanctuary)
  }
  yield;
  // (no piece is road on two opposite sides: such a one-cell gap is road)
  for (const [q, S] of out) { const G = spGrid(q), on = (x, y) => x >= 0 && y >= 0 && x < G.W && y < G.H && (S.has(y * G.W + x) || !!G.road[y * G.W + x]); for (let n = 0; n < 2; n++) for (const i of [...S]) { const x = i % G.W, y = (i - x) / G.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!on(nx, ny) && on(nx + dx, ny + dy) && G.open(nx, ny)) S.add(ny * G.W + nx); } } }
  // the signs: beside the path, close to where it leaves the road, on open ground with nothing over it
  const spots = [];
  for (const { u, L } of signs) {
    const G = spGrid(R), S = out.get(R) || new Set(), crate = (x, y) => { const w = typeof GAME !== 'undefined' && GAME && GAME.world, X = (R.ox + x) * T + 8, Y = (R.oy + y) * T + 14; return !!(w && w.overworld && w.objects.some(o => o.breakable && Math.abs(o.x - X) < 20 && Math.abs(o.y - Y) < 24)); },
      free = (x, y) => G.open(x, y) && !S.has(y * G.W + x) && !G.road[y * G.W + x] && !G.under[y * G.W + x] && (loose || G.open(x, y - 1) && !G.under[(y - 1) * G.W + x]); let at = null, loose = false;
    for (loose of [false, true]) for (let k = Math.max(0, L.length - 3); k >= 0 && !at; k--) for (const [dx, dy] of [[2, 0], [-1, 0], [2, 1], [-1, 1], [3, 0], [-2, 0], [0, -1], [0, 2], [3, 1], [-2, 1], [4, 0], [-3, 0], [0, -2], [1, 3]]) { const x = L[k][0] + dx, y = L[k][1] + dy; if (free(x, y) && !crate(x, y) && !spots.some(p => Math.abs(p.x - x) < 3 && Math.abs(p.y - y) < 3)) { at = { x, y }; break; } }
    if (at) spots.push({ ...at, u, wx: (R.ox + at.x) * T + 8, wy: (R.oy + at.y) * T + 14 });
  }
  R.spP = { cells: out, signs: spots, lines };
}
// THE GODDESS TOWNS (2026-12-25, the user: "the zones that lead a path at the goddess haru's haven 5/20 looks bad"): they have a road of their
// own, painted as soft shapes (M.sandShapes, worldgen.js), and a tiled way cut across it. Their ways are shapes of that same road instead:
// from the bridge straight to it, with at most one step aside round what stands in between. Added once, before the town is painted
const spTowns = () => REGIONS.filter(R => typeof isGoddessTown === 'function' && isGoddessTown(R) && (R.subs || []).length && (MAPS[R.map].sandShapes || []).length);
function spTownRoad(R) {
  if (R.spT) return R.spT; const M = MAPS[R.map], sky = R.tileset === ISLES.ts;
  // (the sky town's street was the ash lands' tile 29, pink with a brown rim up here: the clouds' carved stone, as the sky outpost has, worldgen.js skyify)
  if (sky) { M.sandTile = 97; M.sandRim = ['rgba(120,150,210,0.3)', '#ffffff']; M.pathTint = null; }
  const G = spGrid(R), SH = M.sandShapes, own = SH.slice(), ways = [];
  const on = (x, y) => own.some(s => s[0] === 'rect' ? x > s[1] && x < s[3] && y > s[2] && y < s[4] : ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 < 1), full = (x, y) => on(x + 0.5, y + 0.5) && on(x + 1.5, y + 0.5);
  const cost = (x, y) => { let c = 1; for (const X of [x, x + 1]) { if (!G.open(X, y)) return 1e9; const i = y * G.W + X; c += G.stand[i] * 30 + G.under[i] * 1.5; } return c; };
  for (const u of R.subs) {
    if (!u.path || !u.path.length) continue; const xs = u.path.map(p => p[0]), ys = u.path.map(p => p[1]), gx = Math.min(...xs) - R.ox, d = u.below ? -1 : 1, edge = u.below ? R.h - 1 : 0, lead = R.tileset === ISLES.ts ? 7 : 5; let best = null;
    const down = (x, y) => { let c = 0; const y0 = y; for (; y >= 0 && y < R.h; y += d) { if (full(x, y)) return { c, y }; c += cost(x, y); if (c > 1e8) return null; } return null; };
    // (straight, or aside at row t to column x: the aside is two tiles high as well)
    for (let x = 1; x < R.w - 2; x++) for (let t = edge + d; t > 0 && t < R.h - 1; t += d) {
      if (x === gx && t !== edge + d) break; let c = x === gx ? 0 : 6 + Math.abs(x - gx) * 0.5, ok = true; if (x !== gx && Math.abs(t - edge) < lead) c += 40;   // (no step aside right at the bridge)
      for (let y = edge; y !== t && ok; y += d) { if (full(gx, y)) ok = false; c += cost(gx, y); }
      if (x !== gx) for (let X = Math.min(x, gx); X <= Math.max(x, gx); X++) { c += (cost(X, t) + cost(X, t + d)) / 2; if (full(X, t) || full(X, t + d)) ok = false; }
      if (!ok || c > 1e8) continue; const e = down(x, t); if (e && (!best || c + e.c < best.c)) best = { c: c + e.c, x, t, y: e.y };
    }
    if (!best) continue; const r = 0.9, box = (x0, y0, x1, y1) => SH.push(['rect', Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), r]), out = u.below ? R.h + 1 : -1, foot = v => v + (d > 0 ? 1.4 : -0.4);
    if (sky) ;   // (stepping stones: w.line)
    else if (best.x === gx) box(gx, out, gx + 2, foot(best.y));
    else { const a = best.t + (d > 0 ? 0 : 1), b = a + 2 * d; box(gx, out, gx + 2, b); box(Math.min(gx, best.x), a, Math.max(gx, best.x) + 2, b); box(best.x, a, best.x + 2, foot(best.y)); }
    // (over the bridge it goes on a little way in the town's own road, ending round: not in the wilds' cobbles or bricks. The green lands' sandy road is the same sand)
    const w = { u, gx, ...best }; if (sky) { w.line = []; for (let y = edge; y !== best.t; y += d) w.line.push([gx, y]); for (let x = gx; x !== best.x; x += Math.sign(best.x - gx)) w.line.push([x, best.t]); for (let y = best.t; y !== best.y + d; y += d) w.line.push([best.x, y]); }
    else if (spKind(u.tileset) !== 'sand' && u.tileset === R.tileset) {
      const g2 = spGrid(u), ux = gx + R.ox - u.ox, e2 = u.below ? 0 : u.h - 1, d2 = -d; let n = 0; for (let y = e2; n < 8; y += d2, n++) if (y < 0 || y >= u.h || !g2.open(ux, y) || !g2.open(ux + 1, y) || (n > 3 && (g2.stand[y * g2.W + ux] || g2.stand[y * g2.W + ux + 1]))) break;
      const a = u.below ? -1 : u.h + 1, b = u.below ? n : u.h - n; if (n > 3) w.inside = { n, shape: ['rect', ux + u.ox, Math.min(a, b) + u.oy, ux + u.ox + 2, Math.max(a, b) + u.oy, r] };
    }
    ways.push(w);
  }
  return (R.spT = ways);
}
for (const R of spTowns()) try { spTownRoad(R); } catch (e) { console.warn('sidepaths', e); }
// the desert's bricks without the pale sand they are drawn on, so they lie on any of its sands
let SP_BRICK = null;
function spBrick(ts) {
  if (SP_BRICK) return SP_BRICK; const c = document.createElement('canvas'); c.width = ts.width; c.height = ts.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ts, 0, 0);
  const px = t => g.getImageData((t % 16) * T, Math.floor(t / 16) * T, T, T), key = (d, k) => (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], sand = new Set(), cut = {}; { const d = px(11).data; for (let k = 0; k < d.length; k += 4) sand.add(key(d, k)); }
  return (SP_BRICK = t => { if (cut[t]) return cut[t]; const id = px(t), D0 = id.data; if (t !== 15) for (let k = 0; k < D0.length; k += 4) if (sand.has(key(D0, k))) D0[k + 3] = 0; const o = document.createElement('canvas'); o.width = o.height = T; o.getContext('2d').putImageData(id, 0, 0); SOFT_ART.add(o); return (cut[t] = o); });
}
// THE STEPPING STONES of the cloud islands: three flat stones (tile 34) and three pebbles (tile 83), cut out of their white. They lie along the
// middle of the way, big ones left and right in turn as feet would fall, a small one or a pebble across from each
const SP_STONE = { step: 11, off: 6, cut: null, at: [[34, 0, 0, 14, 8], [34, 6, 8, 10, 8], [34, 0, 10, 6, 6], [83, 2, 2, 6, 4], [83, 1, 8, 5, 4], [83, 10, 10, 6, 4]] };
function spStones(ts) {
  if (SP_STONE.cut) return SP_STONE.cut; return (SP_STONE.cut = SP_STONE.at.map(([t, x, y, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ts, (t % 16) * T + x, Math.floor(t / 16) * T + y, w, h, 0, 0, w, h);
    if (t === 34) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let k = 0; k < d.length; k += 4) if (d[k] > 250 && d[k + 1] > 250) d[k + 3] = 0; g.putImageData(id, 0, 0); } SOFT_ART.add(c); return c; }));
}
function spLayStones(g, R, plan, X0, X1) {
  const ts = tilesetImg(ISLES.ts); if (!ts || !TILESET_FIX[ISLES.ts]) return false; const st = spStones(ts), road = isGoddessTown(R) ? MAPS[R.map].sandShapes || [] : [], tile = (t, x, y) => g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T);
  const paved = (x, y, m) => road.some(s => s[0] === 'rect' ? x > s[1] - m && x < s[3] + m && y > s[2] - m && y < s[4] + m : ((x - s[1]) / (s[3] + m)) ** 2 + ((y - s[2]) / (s[4] + m)) ** 2 < 1);
  for (const [q, L] of plan.lines || []) {
    const M = MAPS[q.map], W = M.w, H = M.h, flat = (x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return false; const t = (M.ground[y * W + x] & 0xff) - 1; return t === 41 || t === 17 || t === 19; };
    if (!L || !L.length || !L.some(([x]) => (q.ox + x + 3) * T > X0 && (q.ox + x - 2) * T < X1)) continue;
    // no flowers or wisps under it (the big bush is two tiles, 124 125: both go)
    const clear = new Set(); for (const [x, y] of L) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = x + dx, b = y + dy, i = b * W + a; if (!flat(a, b) || (q === R && paved(a + 0.5, b + 0.5, 0.6))) continue; const o = (M.overlay[i] & 0xff) - 1; if (o >= 119 && o <= 125 || (M.ground[i] & 0xff) - 1 !== 41) clear.add(i); if (o === 124 && flat(a + 1, b)) clear.add(i + 1); if (o === 125 && flat(a - 1, b)) clear.add(i - 1); }
    for (const i of clear) tile(41, (q.ox + i % W) * T, (q.oy + Math.floor(i / W)) * T);
    // the line in pixels, its corners rounded off
    let P = L.map(([x, y]) => [(x + 1) * T, (y + 1) * T]); for (let n = 0; n < 2; n++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p);
    let left = 4, k = 0; for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      for (; left < len; left += SP_STONE.step, k++) {
        const h = spHash(L[i][0] * 7 + k, L[i][1] * 5 + 3), side = k & 1 ? 1 : -1, put = (c, o, a) => { const X = ax + ux * (left + a) - uy * o, Y = ay + uy * (left + a) + ux * o; if (!flat((X - 5) / T, Y / T) || !flat((X + 5) / T, Y / T) || (q === R && paved(X / T, Y / T, 0.45))) return; const x = Math.round(q.ox * T + X - c.width / 2), y = Math.round(q.oy * T + Y - c.height / 2); if (h < 0.5) { g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, x, y); };
        put(st[h < 0.62 ? 0 : 1], side * SP_STONE.off, (h - 0.5) * 2); if (h > 0.2) put(st[2 + Math.floor(h * 97) % 4], -side * (SP_STONE.off + 2), 1);
      }
      left -= len;
    }
  }
  return true;
}
// painted with the area; true when it has laid the ways (world.js then leaves its short strips out)
function sidePathPaint(g, R, X0 = -1e9, X1 = 1e9) {
  if (!SPATH.on || !(R.subs || []).length) return false; const kind = spKind(R.tileset); if (!kind) return false;
  const plan = spPlan(R);
  for (const w of R.spT || []) if (w.inside && w.inside.shape) { const M = MAPS[R.map], ts = tilesetImg(R.tileset), s = w.inside.shape; if (ts && s[3] * T > X0 && s[1] * T < X1) paintSand(g, [s], ts, M.sandTile, M.sandRim, M.pathTint); }
  if (kind === 'cloud') return spLayStones(g, R, plan, X0, X1);
  for (const [q, S] of plan.cells) {
    if (spKind(q.tileset) !== kind) continue; const seen = x => (q.ox + x + 1) * T > X0 && (q.ox + x) * T < X1, G = spGrid(q), M = G.M, W = G.W, H = G.H, X = x => (q.ox + x) * T, Y = y => (q.oy + y) * T, p = (x, y) => x >= 0 && y >= 0 && x < W && y < H && S.has(y * W + x), on = (x, y) => p(x, y) || (x >= 0 && y >= 0 && x < W && y < H && G.road[y * W + x] === 1);
    const ends = y => (y < 0 && q.oy > R.oy) || (y >= H && q.oy < R.oy) || (q === R && (y < 0 || y >= H));   // (off the map's edge the bridge goes on: no brick or cobble rim there)
    if (kind === 'brick') {
      const ts = tilesetImg(q.tileset); if (!ts) return false; const cut = spBrick(ts);
      for (const i of S) { const x = i % W; if (!seen(x)) continue; const y = (i - x) / W, n = p(x, y - 1) || ends(y - 1), s = p(x, y + 1) || ends(y + 1), w = p(x - 1, y), e = p(x + 1, y), t = (!n ? 4 : !s ? 24 : 14) + (!w ? 0 : !e ? 2 : 1); g.drawImage(cut(t), X(x), Y(y)); }
      continue;
    }
    const near = new Set(); for (const i of S) { const x = i % W, y = (i - x) / W; if (!seen(x) && !seen(x - 1) && !seen(x + 1)) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !on(nx, ny)) near.add(ny * W + nx); } }
    if (kind === 'cobble') {
      const ts = tilesetImg(q.tileset); if (!ts || typeof froadArt !== 'function') return false; const cut = froadArt(ts).cutOf, mix = (a, b, x, y) => spHash(x, y) < 0.5 ? a : b;
      for (const i of S) { const x = i % W, y = (i - x) / W; if (seen(x)) g.drawImage(cut(FROAD.core), X(x), Y(y)); }
      for (const i of near) {
        const x = i % W, y = (i - x) / W, n = p(x, y - 1), s = p(x, y + 1), w = p(x - 1, y), e = p(x + 1, y); let t = null;
        if (s && e) t = 97; else if (s && w) t = 96; else if (n && e) t = 95; else if (n && w) t = 94; else if (s) t = mix(67, 68, x, y); else if (n) t = mix(77, 78, x, y); else if (e) t = mix(99, 101, x, y); else if (w) t = mix(98, 100, x, y);
        else if (p(x + 1, y + 1)) t = 66; else if (p(x - 1, y + 1)) t = 69; else if (p(x + 1, y - 1)) t = 76; else if (p(x - 1, y - 1)) t = 79;
        if (t != null) g.drawImage(cut(t), X(x), Y(y));
      }
      continue;
    }
    const A = G.A; if (!A) return false; const tile = (im, t, x, y, flip) => { if (!flip) { g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, X(x), Y(y), T, T); return; } g.save(); g.translate(X(x), Y(y) + T); g.scale(1, -1); g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); g.restore(); };
    for (const i of S) { const x = i % W, y = (i - x) / W; if (!G.road[i] && seen(x)) tile(A.ts, H088.road[spHash(x, y) < 0.5 ? 0 : 1], x, y); }
    for (const i of near) {
      const x = i % W, y = (i - x) / W, gt = (M.ground[i] & 0xff) - 1; if (gt < 0 || A.mat[gt] !== 'G') continue;   // (only grass takes a sandy edge: never a cliff, water or a wall's foot)
      const n = on(x, y - 1), s = on(x, y + 1), w = on(x - 1, y), e = on(x + 1, y); let t = null, flip = false;
      if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { t = e ? 95 : 92; flip = true; }
      else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
      else if (on(x + 1, y + 1)) t = 86; else if (on(x - 1, y + 1)) t = 87; else if (on(x + 1, y - 1)) t = 96; else if (on(x - 1, y - 1)) t = 97;
      if (t == null) continue; tile(A.ts, t, x, y, flip); const ov = (M.overlay[i] & 0xff) - 1; if (ov >= 0) tile(A.over, ov, x, y);
    }
  }
  return true;
}
// is this spot right by one of the signposts? (crates keep off it: props.js placeProp)
const sideSignNear = (R, x, y) => !!R.spP && R.spP.signs.some(s => Math.abs(s.wx - x) < 22 && Math.abs(s.wy - y) < 26);
// THE ROUTES ARE WORKED OUT AHEAD, a step an idle call, before the ground they lie on is painted (one area in one go could cost a phone a frame or two)
{ const idle = bgIdlePaint; bgIdlePaint = function (dl) {
  const Q = BG_IDLE, bg = Q.bg;
  if (SPATH.on && bg && bg === OVERWORLD_BG && waterRef() && !bank088Wait() && bgShown(bg) && !bgMenuWait(bg, Q.cam, Q.vw)) {
    const ch = bgIdleNext(bg, Q.cam, Q.vw), R = ch && REGIONS.find(r => !r.spP && (r.subs || []).length && r.ox * T < ch.x + ch.w + 4 * T && (r.ox + r.w) * T > ch.x - 4 * T);
    if (R) { Q.id = 0; try { const t0 = performance.now(); R.spJ = R.spJ || spPlanSteps(R); do { if (R.spJ.next().done) { R.spJ = null; break; } } while (performance.now() - t0 < 1.5); } catch (e) { R.spJ = null; R.spP = { cells: new Map(), signs: [] }; console.warn('sidepaths', e); } bgIdleAsk(); return; }
  }
  return idle(dl);
}; }
// the signpost, in the crates' browns: a board with an arrow, and a little lantern on its arm
const SP_SIGN = {};
function spSign(below) {
  if (SP_SIGN[below]) return SP_SIGN[below]; const c = document.createElement('canvas'); c.width = 26; c.height = 32; const g = c.getContext('2d'), f = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
  f('#3a200e', 9, 3, 5, 29); f('#8a5428', 10, 4, 3, 27); f('#a8682e', 10, 4, 1, 27); f('#5a3416', 12, 4, 1, 27);
  f('#3a200e', 1, 7, 20, 13); f('#a8682e', 2, 8, 18, 11); f('#c8884a', 2, 8, 18, 2); f('#7a4820', 2, 13, 18, 1); f('#7a4820', 2, 18, 18, 1); f('#5a3416', 3, 9, 1, 1); f('#5a3416', 18, 9, 1, 1); f('#5a3416', 3, 17, 1, 1); f('#5a3416', 18, 17, 1, 1);
  const rows = [[10, 2], [9, 4], [8, 6], [7, 8]]; rows.forEach(([x, w], i) => { const y = below ? 16 - i : 10 + i; f('#5a3416', x - 1, y, w + 2, 1); f('#fff0c0', x, y, w, 1); });
  f('#3a200e', 13, 3, 9, 2); f('#8a5428', 13, 3, 8, 1); f('#3a200e', 20, 5, 1, 2); f('#2a1a10', 18, 7, 6, 7); f('#ffd860', 19, 8, 4, 5); f('#fff6c8', 20, 9, 2, 3); f('#6a4a20', 18, 7, 6, 1); f('#6a4a20', 18, 13, 6, 1);
  return (SP_SIGN[below] = c);
}
function drawSideSigns(w, now, items) {
  const p = w.player, here = regionIndexAt(p.x), night = nightK(GAME.profile);
  for (const i of [here - 1, here, here + 1]) {
    const R = REGIONS[i]; if (!R || R.zone < 0 || !(R.subs || []).length || (typeof isGoddessTown === 'function' && isGoddessTown(R))) continue; if (!R.spP && !SPATH.on) continue;
    for (const s of spPlan(R).signs) {
      if (Math.abs(s.wx - p.x) > 440 || Math.abs(s.wy - p.y) > 320) continue; const x = Math.round(s.wx), y = Math.round(s.wy);
      items.push({ y, draw: () => { plOval(x, y - 1, 7, 2.5, 'rgba(0,0,0,0.24)'); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(spSign(!!s.u.below), x - 12, y - 32); ctx.restore(); } });
      if (night > 0.05) swGlow(w, x + 9, y - 22, 26, '#ffd070', 0.5 * night);
      if (Math.hypot(s.wx - p.x, s.wy - p.y) < SPATH.near && !GAME.menu && !GAME.banner) { const done = (GAME.profile.sideCache || {})[sideKey(R, s.u)] === sideToday(GAME.profile); worldTagLate(w, [[s.u.below ? 'THE DEPTHS' : 'THE HEIGHTS', '#ffe9a8', 7.5], [s.u.below ? 'stronger foes' + (done ? '' : ' · rich treasure') : 'gentle foes' + (done ? '' : ' · a supply chest'), s.u.below ? '#ffb8a0' : '#c8f0c0', 7]], x, y - 48); }
    }
  }
}
const worldTagLate = (w, L, x, y) => (w.nightDraw = w.nightDraw || []).push(() => worldTag(L, x, y));
{ const ds = drawSideShrines; drawSideShrines = (w, now, items) => { const r = ds(w, now, items); try { if (w.overworld && !w.interior) drawSideSigns(w, now, items); } catch (e) { if (!drawSideSigns.warned) { drawSideSigns.warned = true; console.warn('sidepaths', e); } } return r; }; }

;
// ==== js/stay.js ====
'use strict';
// THE FIRST HALF HOUR (2026-12-26, the user: "massive list to improve the game to retain people for minimum 30 min", then "build all").
// Measured that day over 30 days: of 107 new heroes 64% won a first fight and 17% played 10 minutes. The list's numbers are R1-R85
// (DESIGN.md "The 30 minute list"). This file: the played-time clock, the counts, the storm's power, the first summon, Tonight's Journey.

// ---- THE CLOCK: time really played. A minute with no key, tap or stick is a pause; menus count, the title and a hidden page do not.
// STAY.ms is since the page opened; pr.tonight.ms is today's (the day turns at midnight).
const STAY = { ms: 0, last: 0, at: performance.now(), idle: 60000 };
for (const ev of ['keydown', 'pointerdown', 'pointermove', 'touchmove']) addEventListener(ev, () => { STAY.at = performance.now(); }, { passive: true, capture: true });
const stayGuest = g => !!(g && g.net && g.net.role === 'guest');
const stayNew = pr => !!(pr && pr.firstDay && (pr.playMs || 0) < 3600000);
function stayPad() { try { for (const P of navigator.getGamepads ? navigator.getGamepads() : []) if (P && (P.buttons.some(b => b.pressed) || P.axes.some(a => Math.abs(a) > 0.4))) return true; } catch (e) {} return false; }
function stayTick() {
  const g = window.GAME, now = performance.now(), dt = Math.min(1500, now - (STAY.last || now)); STAY.last = now;
  if (!g || !g.profile || g.scene === 'title' || document.hidden) return;
  if (stayPad()) STAY.at = now;
  if (now - STAY.at > STAY.idle) return;
  STAY.ms += dt; jrnTick(g, dt);
}
setInterval(() => { try { stayTick(); } catch (e) { if (!stayTick.warned) { stayTick.warned = true; console.warn('stay', e); } } }, 500);

// ---- R83, R84: MORE COUNTS of how far new heroes get (funnel.js sends them: anonymous, and not when SHARE PLAY STATS is off)
{
  const min = n => (g, pr) => (pr.playMs || 0) >= n * 60000, at = ZFUN_STEPS.findIndex(s => s.k === 'min10');
  const past = i => (g, pr) => { const F = pr.firstDay; return !!F && F.v === 2 && (F.step === 'shore' ? (F.s || 0) > i : F.step !== 'start'); };
  ZFUN_STEPS.splice(at, 1, { k: 'min1', ok: min(1) }, { k: 'b_spell', ok: past(1) }, { k: 'b_big', ok: past(2) }, { k: 'b_town', ok: past(3) }, { k: 'min3', ok: min(3) },
    { k: 'homein', ok: (g, pr) => !!pr.firstDay && pr.firstDay.step === 'done' }, { k: 'sum1', ok: (g, pr) => (pr.pulls || 0) > 0 }, { k: 'min5', ok: min(5) }, { k: 'min10', ok: min(10) }, { k: 'min20', ok: min(20) }, { k: 'min30', ok: min(30) });
}
// one word to the counter, once per hero and word (the reason for stopping, and where a first visit ended)
function staySay(g, k, beacon) {
  const pr = g && g.profile, F = pr && pr.funnel; if (!F || !zfunOn() || !ZFUN.idRe.test(F.id || '') || (F.sent && F.sent[k])) return;
  const S = g.saved && g.saved.funnel; if (!S || S.id !== F.id) return;
  const b = String(window.ZCH_BUILD || 'dev').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 32) || 'dev', u = srvUrl(`stats/step?s=${k}&b=${encodeURIComponent(b)}&h=${F.id}`);
  (F.sent = F.sent || {})[k] = 1;
  try { if (beacon && navigator.sendBeacon) navigator.sendBeacon(u); else fetch(u, { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {}
}
// where the hero was when the page closed, in their first half hour (one of these seven words, nothing else)
function stayWhere(g) {
  const w = g.world, p = w && w.player, F = g.profile.firstDay;
  if (p && p.dead) return 'q_down'; if (F && F.step === 'shore') return 'q_beach'; if (g.menu) return 'q_menu';
  if (g.scene !== 'world' || !p) return 'q_hub'; if (w.home || w.interior) return 'q_house'; return inTown(p.x) ? 'q_town' : 'q_wild';
}
addEventListener('pagehide', () => { try { const g = window.GAME; if (g && g.profile && g.scene !== 'title' && stayNew(g.profile) && (g.profile.playMs || 0) < 1800000) staySay(g, stayWhere(g), true); } catch (e) {} });

// ---- R85: ONE QUESTION when a new hero saves and exits before half an hour, once ever, with SKIP first in line for the back key
const WHY = { box: { x: 150, y: 78, w: 340, h: 204 }, list: [['why_bed', 'Bedtime, I will be back'], ['why_busy', 'Something came up'], ['why_lost', 'I got lost or confused'], ['why_hard', 'It was too hard'], ['why_slow', 'It ran slowly'], ['why_bore', 'It got boring']] };
const whyBtn = i => ({ x: WHY.box.x + 16 + (i % 2) * 158, y: WHY.box.y + 58 + Math.floor(i / 2) * 32, w: 150, h: 25 }), WHY_SKIP = { x: 260, y: WHY.box.y + 162, w: 120, h: 22 };
{
  const bt = GAME.backToTitle;
  GAME.backToTitle = function (...a) {
    const pr = this.profile, ask = !!pr && this.scene !== 'title' && stayNew(pr) && !pr.whyAsked && !this.net && (pr.playMs || 0) > 30000 && (pr.playMs || 0) < 1800000 && (zfunOn() || STAY.test);
    if (ask) { pr.whyAsked = true; this.save(); }
    const out = bt.apply(this, a);
    if (ask && this.scene === 'title') this.menu = { type: 'whystop', t: 0, cur: 0, back: this.menu };
    return out;
  };
}
MAIN_MENU_UPDATE.whystop = (g, m, dt) => {
  m.t += dt; if (m.t < 350) return; const k = navInput(), n = WHY.list.length, done = i => { if (i != null) staySay(g, WHY.list[i][0]); mouse.click = false; g.menu = m.back; };
  if (k.back) return done(null); if (k.l || k.r) m.cur ^= 1; if (k.u) m.cur = (m.cur + n - 2) % n; if (k.d) m.cur = (m.cur + 2) % n;
  for (let i = 0; i < n; i++) { const B = whyBtn(i); if (clicked(B.x, B.y, B.w, B.h)) return done(i); }
  if (clicked(WHY_SKIP.x, WHY_SKIP.y, WHY_SKIP.w, WHY_SKIP.h)) return done(null); if (k.ok) done(m.cur);
};
MAIN_MENU_DRAW.whystop = (g, m, now) => {
  try { if (m.back && MAIN_MENU_DRAW[m.back.type]) MAIN_MENU_DRAW[m.back.type](g, m.back, now); } catch (e) {}
  const B = WHY.box; ctx.fillStyle = 'rgba(6,4,14,0.7)'; ctx.fillRect(0, 0, VW, VH); drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('WHAT MADE YOU STOP?', VW / 2, B.y + 25, 13, now); text('One tap helps make the game better. No name is sent.', VW / 2, B.y + 44, '#ffffff', 8);
  WHY.list.forEach(([, s], i) => popupButton({ ...whyBtn(i), label: s, on: i === m.cur, col: '#ffd27a' }, now)); popupButton({ ...WHY_SKIP, label: 'SKIP', col: '#c9c1a8' }, now);
};

// ---- R2: THE STORM'S POWER. A new hero wakes with the storm still in them: for the first fight (45 s at most) every blow lands like a
// legend's. It fades when the slimes are down; what is left is the hero's own strength, and a taste of what it can become.
const STORM = { ms: 45000, k: 14, col: '#9fe8ff' };
const stormOn = p => !!(p && p.stormT > 0);
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => {
  if (stormOn(att) && def && def.bsTag && opts && opts.base) { opts = { ...opts, base: opts.base * STORM.k }; att.tallyDummy = true; const out = base(world, att, def, opts, ...r); att.tallyDummy = true; return out; }   // (never a Combo record)
  return base(world, att, def, opts, ...r);
}; }
function stormTick(g, dt) {
  const w = g.world, p = w && w.player; if (!p) return; const F = g.profile.firstDay;
  if (F && F.v === 2 && F.step === 'shore' && !F.s && !F.stormed) { F.stormed = true; p.stormT = STORM.ms; }
  if (!stormOn(p)) return; p.stormT -= dt; p.stormFx = (p.stormFx || 0) - dt;
  if (p.stormFx <= 0) { p.stormFx = 620; w.rings.push({ x: p.x, y: p.y, r: 20, t: 0, col: STORM.col }); }
  if (F && (F.step !== 'shore' || F.s > 0)) p.stormT = 0;
  if (p.stormT <= 0) { p.stormT = 0; g.toast('The storm’s power fades. One day it will be your own.', STORM.col); }
}

// ---- R13: THE FREE x10 SUMMON OPENS BY ITSELF the moment the beach quest ends at home, and one of its cards is SS or better
const FIRST10 = { tier: 7, at: 6 };
{ const base = bsFinish; bsFinish = game => {
  const F = game.profile.firstDay, was = F && F.step === 'house', r = base(game);
  if (was && F.step === 'done' && F.v === 2 && F.random) F.askName = true;
  if (was && F.step === 'done' && F.v === 2 && !(game.profile.pulls > 0)) { if (game.profile.fgoals) game.profile.fgoals.welcome = false; F.gift10 = true; game.save(); }
  return r;
}; }
{ const base = summon; summon = function (game, m, n, ...a) {
  const F = game.profile && game.profile.firstDay, first = F && F.gift10 && n === 10 && (game.profile.coins || 0) >= n; if (!first) return base.call(this, game, m, n, ...a);
  const roll = gachaRoll; let k = 0; gachaRoll = () => { const c = roll(); if (++k === FIRST10.at && c.tier < FIRST10.tier) c.tier = FIRST10.tier; return c; };
  try { F.gift10 = false; return base.call(this, game, m, n, ...a); } finally { gachaRoll = roll; }
}; }
function first10Tick(g) {
  const F = g.profile.firstDay; if (!F || !F.gift10 || F.gift10Asked || g.menu || g.levelFx || g.goalCard || g.scene !== 'world') return;
  if ((g.profile.coins || 0) < 10) { F.gift10 = false; return; }
  F.gift10Asked = true; const m = dialogMenu('Grandpa', 'One more thing! Ten cards, for a hunter’s first night home. There is a very good one in there, I am sure of it.', null);
  m.onDone = () => { g.openMenu(gachaMenu()); }; g.openMenu(m);
}

// ---- R21: TONIGHT'S JOURNEY. Gifts for 5, 10, 15, 20 and 30 minutes of play today, the best one last. Nothing is lost by stopping: tomorrow
// is a new journey. Afterwards it says good night, it never asks for more. Saved: pr.tonight = { day, ms, got }.
const JRN = { notes: [523, 659, 784], steps: [
  { m: 5, name: 'gold', give: (g, pr) => { const n = 200 + 40 * Math.min(100, pr.lv || 1); pr.gold = (pr.gold || 0) + n; return `+${n.toLocaleString()} G`; } },
  { m: 10, name: '3 summon coins', give: (g, pr) => { pr.coins = (pr.coins || 0) + 3; return '+3 summon coins'; } },
  { m: 15, name: 'Souls', give: (g, pr) => { pr.souls = (pr.souls || 0) + 60; return '+60 Souls'; } },
  { m: 20, name: '5 summon coins', give: (g, pr) => { pr.coins = (pr.coins || 0) + 5; return '+5 summon coins'; } },
  { m: 30, name: 'an S card or better', give: (g, pr) => { let c = gachaRoll(); const t = Math.random() < 0.15 ? 7 : 6; if (c.tier < t) c.tier = t; g.pickup({ kind: 'card', item: c, force: true }); return `${cardName(c)}, rank ${RANKS[c.tier]}`; } }] };
const jrnDay = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function jrnRec(pr) { const d = jrnDay(); if (!pr.tonight || pr.tonight.day !== d) pr.tonight = { day: d, ms: 0, got: 0 }; return pr.tonight; }
// (a brand-new hero's journey starts counting at once, but its line waits until the beach is behind them: R69)
const jrnReady = pr => !(pr.firstDay && pr.firstDay.shore && !['done', 'home', 'fuse', 'house'].includes(pr.firstDay.step));
function jrnTick(g, dt) {
  const pr = g.profile; if (stayGuest(g) && !(g.saved && g.saved === pr)) return; const J = jrnRec(pr); J.ms += dt;
  const S = JRN.steps[J.got]; if (!S || J.ms < S.m * 60000 || !jrnReady(pr) || g.menu || g.scene !== 'world' || g.levelFx || g.goalCard) return;
  J.got++; const got = S.give(g, pr);
  try { fgoalChime(JRN.notes); } catch (e) {}
  g.toast(`☾ A gift for ${S.m} minutes of play: ${got}`, '#ffe08a');
  g.save();
}
// the first free line under everything the right-hand trackers show (the same sums as retention.js wk1Draw)
function stayTop(g) {
  let y = typeof storyTrackerH === 'function' && storyTrackerH(g) ? 24 + storyTrackerH(g) : 24; const now = performance.now();
  if (typeof WCHIP === 'object') { if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9); if (WCHIP.rect && now - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y + WCHIP.rect.h + 4); }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(g)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  for (const R of [FGOAL, WK1]) if (R.rect && now - R.at < 250) y = Math.max(y, R.rect.y + R.rect.h + 4);
  return y;
}
// (TOTAL DAMAGE, dmgfont.js, stands at the right from y 107 while a run of hits counts: these lines step aside for it)
const tallyUp = g => { const p = g.world && g.world.player; return !!(p && p.tallyT > 0 && p.tallyN >= 2 && SET.nums); };
// (2026-12-26, the user: "next gift got kinda anoying": the box with its countdown is gone from the screen. A gift says one small line when
// it comes, and the list waits in Esc, JOURNAL, TODAY'S GIFTS)
const jrnMenu = () => ({ type: 'jrngifts', cur: 0, scroll: 0, t: 0 }), JRN_CLOSE = { x: PM.x + PM.w - 92, y: PM.y + PM.h - 26, w: 78, h: 17, label: 'CLOSE  [Esc]' };
const jrnRows = g => { const J = jrnRec(g.profile); return JRN.steps.map((s, i) => ({ id: s.m, name: `${s.m} minutes`, sub: s.name[0].toUpperCase() + s.name.slice(1), right: i < J.got ? 'YOURS' : i === J.got ? 'NEXT' : '', rightCol: i < J.got ? '#8fffb0' : '#ffe08a' })); };
MAIN_MENU_UPDATE.jrngifts = (g, m, dt) => { m.t += dt; const N = panelNav(m, JRN.steps.length, 5); if (m.t > 120 && (N.back || btnHit(JRN_CLOSE))) g.closeMenu(); };
MAIN_MENU_DRAW.jrngifts = (g, m, now) => panelMenu(m, { title: 'TODAY’S GIFTS', rows: jrnRows(g), buttons: [JRN_CLOSE], info: `${Math.floor(jrnRec(g.profile).ms / 60000)} minutes played today · they come by themselves` }, now);
jnlAddRow({ id: 'gifts', title: 'TODAY’S GIFTS', sub: 'Five gifts for the time you play each day', col: '#ffe9a8', open: g => g.openMenu(jrnMenu()) });
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world') {
    if (!stayGuest(g)) { stormTick(g, dt); if (!nameTick(g)) first10Tick(g); }
  } } catch (e) { if (!stormTick.warned) { stormTick.warned = true; console.warn('stay world', e); } }
  return uw(dt);
}; }

// ---- R10: SKIP THE SHORE, for a player who knows how. A small button under the trackers, asked once; the shore's gold is paid in full
const skipBtn = () => ({ x: VW - 116, y: stayTop(window.GAME) + 2, w: 108, h: 20 });
const skipShown = g => { const F = g && g.profile && g.profile.firstDay; return !!(F && F.v === 2 && F.step === 'shore' && g.scene === 'world' && !g.menu && g.world.overworld && !g.world.interior); };
function skipShore(g) {
  const pr = g.profile, F = pr.firstDay, w = g.world, left = SHORE.quick.length - (F.s || 0); if (F.step !== 'shore') return;
  if (!F.kill) { const c = makeCard('006', FIRSTDAY.cardTier); g.pickup({ kind: 'card', item: c, force: true }); F.kill = 1; F.card = c.sp; }
  if (!F.card) { const L = pr.cards || []; F.card = L.length ? L[L.length - 1].sp : '006'; }
  pr.gold = (pr.gold || 0) + left * SHORE.gold; F.step = 'home'; F.skipped = true; w.player.stormT = 0;
  bsMoveParty(w, { x: HOME_DOOR.x + TOWN_OX + 30, y: HOME_DOOR.y + TOWN_OY + 40 }); fdToast(g, '★ Grandpa is waiting by your front door', SHORE.col); g.save();
}
// ---- R6: THE ATTACK BUTTON GLOWS until the first blow lands (a phone's button breathes gold; on a keyboard the key stands by the hero)
{ const st = document.createElement('style'); st.textContent = '@keyframes stayGlow{0%,100%{box-shadow:0 0 0 2px rgba(255,210,90,.35)}50%{box-shadow:0 0 0 7px rgba(255,210,90,.75),0 0 26px rgba(255,210,90,.8)}}#tc .b.stayglow{animation:stayGlow 1.1s ease-in-out infinite}'; document.head.appendChild(st); }
const glowWant = g => { const F = g && g.profile && g.profile.firstDay; if (!F || F.v !== 2 || F.step !== 'shore' || g.menu || g.scene !== 'world') return null; return !F.s && !F.kill && !F.slimesDown ? 'atk' : F.s === 1 && !F.spell ? 's0' : null; };
function glowTick(g) { const id = glowWant(g); if (glowTick.id === id) return; glowTick.id = id; for (const b of document.querySelectorAll('#tc .b')) b.classList.toggle('stayglow', b.dataset.id === id); }
setInterval(() => { try { glowTick(window.GAME); } catch (e) {} }, 300);
// ---- R7: THE PARTNER LEADS A PLAYER WHO STANDS STILL: after 7 s without a step they walk on ahead toward the green arrow and say so
const LEAD = { ms: 7000, ahead: 58, say: ['This way!', 'Come on, over here!', 'I’ll show you!'] };
function leadGoal(g) {
  const w = g.world, p = w && w.player, F = g.profile.firstDay; if (!p || !F || !fdActive(g.profile) || netShared(g) || g.menu || !w.overworld || w.interior) return null;
  if (LEAD.x == null || Math.hypot(p.x - LEAD.x, p.y - LEAD.y) > 5) { LEAD.x = p.x; LEAD.y = p.y; LEAD.at = performance.now(); LEAD.said = false; return null; }
  if (performance.now() - LEAD.at < LEAD.ms) return null; const t = fdGoal(g, w); if (!t) return null; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < 40) return null;
  const k = Math.min(LEAD.ahead, d - 20) / d; return { x: p.x + (t.x - p.x) * k, y: p.y + (t.y - p.y) * k };
}
{ const base = followSpot; followSpot = (o, m) => {
  const r = base(o, m), g = window.GAME;
  try { if (m && m.heroPartner && g && g.world && o === g.world.player) { const t = leadGoal(g); if (t) { if (!LEAD.said) { LEAD.said = true; floatText(g.world, m.x, m.y - 44, LEAD.say[Math.floor(Math.random() * 3)], '#ffe9a8', 9); } return t; } } } catch (e) {}
  return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  if (skipShown(g)) { const B = skipBtn(); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; zAsk({ stay: true, title: 'SKIP THE BEACH?', name: 'Go straight to Hearthvale', lines: ['You keep the first card and all the gold.'], yes: 'SKIP', no: 'STAY', onYes: () => skipShore(g) }); return; } }
  return uw(dt);
}; }
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => {
  const r = base(game, now);
  try {
    if (skipShown(game)) popupButton({ ...skipBtn(), label: 'SKIP THE BEACH', col: '#c9c1a8' }, now);
    const id = glowWant(game), w = game.world, p = w && w.player;
    if (id && p && w.cam && !TOUCH.on) { const Z = w.zoom || ZOOM, x = (p.x - w.cam.x) * Z, y = (p.y - w.cam.y) * Z - 74 - 3 * Math.abs(Math.sin(now / 260)), s = id === 'atk' ? 'J  or  SPACE' : 'Q', W = textW(s, 11) + 16; ctx.fillStyle = 'rgba(12,9,20,0.88)'; rrect(ctx, x - W / 2, y - 10, W, 20, 5); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.2; rrect(ctx, x - W / 2, y - 10, W, 20, 5); ctx.stroke(); text(s, x, y + 0.5, '#ffffff', 11); }
  } catch (e) {}
  return r;
}; }
// ---- R3: PLAY BEFORE NAMING. Class, partner, and the game begins (NAME & LOOK is a button beside the partners). Grandpa asks the name
// once the hero is home, unless it was chosen already
function nameLater(g) { const pr = g.profile, m = customMenu(pr.cls, pr); return Object.assign(m, { fdQuick: true, fdCur: TOUCH.on ? 1 : 0, t: 0, later: true, edit: false }); }
function nameTick(g) {
  const F = g.profile.firstDay; if (!F || !F.askName || F.step !== 'done' || g.menu || g.levelFx || g.goalCard || g.scene !== 'world' || netShared(g)) return false;
  F.askName = false; const m = dialogMenu('Grandpa', 'The postman was here. He wants to know what name to paint on your mailbox.', null); m.onDone = () => { g.openMenu(nameLater(g)); }; g.openMenu(m); return true;
}

;
// ==== js/trip.js ====
'use strict';
// THE TRIP (2026-12-26, the 30 minute list, "build all"): why the next ten minutes out in the Wilds are worth it. After js/stay.js.
//   R31 POWERS    every TRIP.every kills out there you get 1 of these powers at random. They last until you go home, so every trip is another one
//   R26, R32      a hunting streak: +1% EXP and gold for every 5 kills of the trip, 20% at most; it ends at home, never by standing still
//   R22 GOALS     pick 1 of 3 small goals (fight, explore, cozy); finish it, get paid, pick again. Asked for with a tap, never pushed
//   R28           every 10 minutes of play without a better piece of gear, the next kill drops one for your weakest slot
//   R30           minutes 25 to 30 of Tonight's Journey are golden: +50% EXP and gold
//   R14, R20      quicker early levels (defs.js expNeed), and the next thing that opens is always named
// A trip lives on the game, not the save: closing the page ends it. In a friend's game none of this runs for the guest.
// (more: other files' lines under the goal: g => null or { s, col, tap, p }: the highest p comes first, a phone has room for two or three)
const TRIP = { more: [], taps: [], every: 25, max: 6, streak: 5, cap: 20, col: '#c8a8ff', guard: 500 };
// (2026-12-26, the user: "for gift dont make it damage buff make it gold, exp, seed drop etc": the fighting powers are gone, these bring things
// home instead. gold and exp: tripMul; the others: tripLoot, a chance per kill)
const TRIP_POWERS = [
  { id: 'gold', name: 'Golden Touch', d: '+30% gold from monsters', gold: 0.3 }, { id: 'mind', name: 'Old Wisdom', d: '+20% EXP from monsters', exp: 0.2 },
  { id: 'seed', name: 'Green Thumb', d: 'Monsters drop seeds far more often', seed: 0.15 }, { id: 'food', name: 'Full Basket', d: 'Monsters drop food more often', food: 0.12 },
  { id: 'coin', name: 'Lucky Coin', d: 'Twice the chance of a summon coin', coin: COIN_DROP }, { id: 'soul', name: 'Soul Lantern', d: '+2 Souls from every monster', soul: 2 },
  { id: 'card', name: 'Card Finder', d: 'Monsters drop their card a third more often', card: 0.35 }, { id: 'wind', name: 'Wind Walker', d: '+15% move speed', p: { swift: 15 } }];
const TRIP_FOOD = ['meat', 'bread', 'berry', 'carrot'];
const tripLeft = R => TRIP_POWERS.filter(q => !R.L.some(z => z.id === q.id));
function tripLoot(g, w, m) {
  const pr = g.profile, S = {}; for (const P of tripOf(g).L) for (const k of ['seed', 'food', 'coin', 'soul', 'card']) if (P[k]) S[k] = P[k];
  const at = () => ({ x: m.x + rand(-10, 10), y: m.y + rand(-5, 5) }), item = id => w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, ...at() });
  if (S.seed && Math.random() < S.seed) item(dropSeed(m.tier)); if (S.food && Math.random() < S.food) item(pick(TRIP_FOOD));
  if (S.coin && Math.random() < S.coin) w.drops.push({ kind: 'coin', item: { tier: 9 }, ...at() }); if (S.soul) pr.souls = (pr.souls || 0) + S.soul;
  if (S.card && !m.mimic && Math.random() < CARD_DROP(m.tier || 0) * (isBossKill(m) ? 1 : DROP_MUL) * S.card) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), ...at() });
}
const tripOn = g => !!(g && g.profile && g.scene === 'world' && g.world && g.world.player && !stayGuest(g) && !(g.profile.firstDay && g.profile.firstDay.step === 'shore'));
const tripOut = g => { const w = g.world; return tripOn(g) && !w.home && !w.arena && !(w.overworld && !w.interior && inTown(w.player.x)) && !(w.interior && !w.rockCave && !w.cave); };
function tripOf(g) { if (!g.trip || g.trip.pr !== g.profile) g.trip = { pr: g.profile, kills: 0, picks: 0, L: [], due: 0 }; return g.trip; }
const tripStreak = R => Math.min(TRIP.cap, Math.floor(R.kills / TRIP.streak));
const tripGolden = pr => { const J = pr.tonight; return !!(J && J.day === jrnDay() && J.ms >= 1500000 && J.ms < 1800000); };
function tripMul(g, what) { const R = tripOf(g); return 1 + tripStreak(R) / 100 + R.L.reduce((s, P) => s + (P[what] || 0), 0) + (tripGolden(g.profile) ? 0.5 : 0); }
// the powers sit on the hero's own passives; a hero rebuilt by a level or new gear (a new passives object) gets them again
function tripWear(p, R) {
  if (!p.passives || (p.passives === R.obj && R.worn === R.L.length)) return;
  const from = p.passives === R.obj ? R.worn : 0; for (const P of R.L.slice(from)) for (const k in P.p || {}) p.passives[k] = Math.min(Math.max(PASSIVES[k].cap, p.passives[k] || 0), (p.passives[k] || 0) + P.p[k]);
  R.obj = p.passives; R.worn = R.L.length;
}
function tripEnd(g) {
  const R = tripOf(g), p = g.world.player; if (R.kills >= 10) g.toast(`Back home · ${R.kills} kills on this trip${R.L.length ? ` · ${R.L.length} bonus${R.L.length > 1 ? 'es' : ''} used` : ''}`, '#ffe9a8');
  g.trip = null; if (R.L.length && g.refreshPlayer) g.refreshPlayer();
}
function tripKill(g, m) {
  if (!tripOut(g) || !m || m.ally || m.pet || m.dummy) return; const R = tripOf(g); R.kills++; tripLoot(g, g.world, m);
  if (R.picks < TRIP.max && R.kills >= (R.picks + R.due + 1) * TRIP.every) R.due++;
  const pr = g.profile, G3 = pr.goal3; if (G3 && G3.id === 'fight') goal3Add(g, 1);
  // R28: a sure upgrade
  const S = pr.sureUp = pr.sureUp || { ms: 0 };
  if (S.ms >= 600000 && !m.boss) { const q = tripBetter(pr, m); S.ms = 0; if (q) { g.world.drops.push({ kind: 'gear', item: q, x: m.x, y: m.y, keep: true }); g.toast('Something good fell to the ground', '#ffe08a'); } }
}
// a piece for the weakest slot that beats what is worn, no higher than two ranks over this monster's own drops
function tripBetter(pr, m) {
  const worn = GEAR_SLOTS.map(s => ({ s, v: gearScore((pr.gear || []).find(x => x.uid === pr.eq[s])) || 0 })).sort((a, b) => a.v - b.v)[0], top = Math.min(9, (m.tier || 0) + 2);
  for (let t = Math.min(m.tier || 0, top); t <= top; t++) for (let k = 0; k < 6; k++) { const q = makeGear(worn.s, t, pr.cls); if (isUpgrade(pr, q)) return q; }
  return null;
}
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) {
  const on = tripOut(game) && m && !m.ally, g0 = on ? game.profile.gold || 0 : 0; if (on) game.tripExp = tripMul(game, 'exp'); let out;
  try { out = base.call(this, game, w, m, ...r); } finally { game.tripExp = 0; }
  try { if (on) { const n = Math.round(Math.max(0, (game.profile.gold || 0) - g0) * (tripMul(game, 'gold') - 1)); if (n > 0) game.profile.gold += n; tripKill(game, m); } } catch (e) { console.warn('trip', e); }
  return out;
}; }
{ const base = GAME.gainExp; GAME.gainExp = function (n, ...a) { return base.call(this, this.tripExp > 1 ? Math.round(n * this.tripExp) : n, ...a); }; }
// new gear or not: ten minutes of play since the last better piece was worn or picked up
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { let up = false; try { up = d && d.kind === 'gear' && d.item && isUpgrade(this.profile, d.item); } catch (e) {} const out = base.call(this, d, ...r); if (up && this.profile.sureUp) this.profile.sureUp.ms = 0; return out; }; }

// ---- R22: PICK 1 OF 3 GOALS. pr.goal3 = { id, have, need } while one runs; pr.goals3 counts the finished ones
const GOAL3 = [
  { id: 'fight', name: 'FIGHT', t: 'Defeat 20 monsters', need: 20, col: '#ff9a7a', pay: '3 summon coins' },
  { id: 'explore', name: 'EXPLORE', t: 'Walk through 3 new areas', need: 3, col: '#9fd8ff', pay: 'a treasure card' },
  { id: 'cozy', name: 'COZY', t: 'Farm, fish or gather 5 times', need: 5, col: '#a8f0b0', pay: '400 G and 2 coins' }];
const goal3Of = id => GOAL3.find(q => q.id === id);
function goal3Add(g, n) {
  const pr = g.profile, S = pr.goal3, Q = S && goal3Of(S.id); if (!Q) return; S.have = Math.min(Q.need, S.have + n); if (S.have < Q.need) return;
  pr.goal3 = null; pr.goals3 = (pr.goals3 || 0) + 1; let got = Q.pay;
  if (S.id === 'fight') pr.coins = (pr.coins || 0) + 3; else if (S.id === 'cozy') { pr.gold = (pr.gold || 0) + 400; pr.coins = (pr.coins || 0) + 2; }
  else { const c = gachaRoll(); c.tier = Math.max(c.tier, 3); g.pickup({ kind: 'card', item: c, force: true }); got = `${cardName(c)}, rank ${RANKS[c.tier]}`; }
  try { fgoalChime(JRN.notes); } catch (e) {} g.toast(`✔ ${Q.t} · ${got} · tap GOAL for the next one`, Q.col); g.save();
}
const farmMark = pr => { const F = pr.farmer || {}; return (F.lv || 1) * 1e6 + (F.xp || 0); };
function goal3Tick(g) {
  const pr = g.profile, S = pr.goal3, w = g.world; if (!S) return;
  if (S.id === 'explore' && w.overworld && !w.interior && w.region != null && !inTown(w.player.x)) { S.seen = S.seen || []; if (!S.seen.length && S.at == null) { S.at = w.region; S.seen.push(w.region); } else if (!S.seen.includes(w.region)) { S.seen.push(w.region); goal3Add(g, 1); } }
  if (S.id === 'cozy') { const k = farmMark(pr); if (S.f == null) S.f = k; if (k > S.f) { S.f = k; goal3Add(g, 1); } }
}
// ---- the two choosing screens: three plates, one tap
const pick3 = i => ({ x: VW / 2 - 246 + i * 168, y: 108, w: 156, h: 128 });
const pick3Menu = (kind, L) => ({ type: 'pick3', kind, L, cur: 0, t: 0 });
MAIN_MENU_UPDATE.pick3 = (g, m, dt) => {
  m.t += dt; const k = navInput(); if (m.t < TRIP.guard) return; const go = i => {
    mouse.click = false; const Q = m.L[i]; g.closeMenu();
    if (m.kind === 'tint') { tintSet(g, Q); return; }   // (cozy.js)
    if (m.kind === 'loan') { jrnRec(g.profile).loan = { sp: Q.sp, ms: LOAN.ms }; g.toast(`${Q.name} is yours for ten minutes, on Q`, LOAN.col); g.save(); return; }   // (hunt.js)
    if (m.kind === 'goal') { g.profile.goal3 = { id: Q.id, have: 0, need: Q.need }; g.toast(`GOAL: ${Q.t}`, Q.col); g.save(); }
  };
  if (k.back) { g.closeMenu(); return; }
  if (k.l) m.cur = (m.cur + 2) % 3; if (k.r) m.cur = (m.cur + 1) % 3;
  for (let i = 0; i < 3; i++) { const B = pick3(i); if (clicked(B.x, B.y, B.w, B.h)) return go(i); } if (k.ok) go(m.cur);
};
MAIN_MENU_DRAW.pick3 = (g, m, now) => {
  const goal = m.kind === 'goal'; ctx.fillStyle = 'rgba(6,4,14,0.66)'; ctx.fillRect(0, 0, VW, VH); goldTitle(goal ? 'PICK A GOAL' : m.kind === 'loan' ? 'BORROW ONE CARD' : m.kind === 'tint' ? 'COLOUR YOUR HOME' : '', VW / 2, 66, 15, now);
  text(goal ? 'Any one you like. When it is done, pick again.' : m.kind === 'tint' ? 'Your first night here. Which one feels like you?' : m.kind === 'loan' ? 'A goddess lends it to you, once a day. It takes the place of your Q card.' : '', VW / 2, 86, '#ffffff', 8.5);
  m.L.forEach((Q, i) => { const B = pick3(i), on = i === m.cur, col = Q.col || TRIP.col, cx = B.x + B.w / 2; rgPlate(B.x, B.y, B.w, B.h, on ? '#ffd23f' : 'rgba(170,150,255,0.7)', on ? '#4a3a78' : '#2e2648', '#15112a');
    text(Q.name, cx, B.y + 24, col, fitSize(Q.name, B.w - 16, 12, 9)); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(B.x + 18, B.y + 38, B.w - 36, 1);
    const pic = m.kind === 'loan'; wrap(Q.t || Q.d, B.w - 20, pic ? 8 : 9).slice(0, pic ? 2 : 3).forEach((s, j) => text(s, cx, B.y + (pic ? 88 : 56) + j * (pic ? 10 : 13), '#ffffff', pic ? 8 : 9)); if (pic) monsterPreview(Q.sp, cx - 30, B.y + 41, 60, 40, 9, now, 'idle', 1.5); if (Q.pay) text(Q.pay, cx, B.y + B.h - 16, '#ffe08a', 8); });
  const s = TOUCH.on ? 'Tap one' : '←→ choose · Enter: take it · Esc: none'; rgBacking(VW / 2, 252, textW(s, 8) + 20); text(s, VW / 2, 260, '#ffffff', 8);
};
const shuffled3 = L => { const A = L.slice(), out = []; while (out.length < 3 && A.length) out.push(A.splice(Math.floor(Math.random() * A.length), 1)[0]); return out; };
// (2026-12-27, the user: "I want Gift Pick to not show up, it just gives the buff": one bonus at random, one small line, no screen)
function tripGive(g, free) {
  const R = tripOf(g), Q = pick(tripLeft(R)), p = g.world.player; if (!Q) return; R.L.push(Q); if (!free) { R.picks++; R.due = Math.max(0, R.due - 1); }
  tripWear(p, R); g.world.rings.push({ x: p.x, y: p.y, r: 26, t: 0, col: TRIP.col }); g.toast(`${Q.name}: ${Q.d}, until you go home`, TRIP.col); try { fgoalChime([659, 880]); } catch (e) {}
}
// ---- once a frame in the world
function tripTick(g, dt) {
  if (!tripOn(g)) return; const w = g.world, p = w.player, out = tripOut(g), R = g.trip;
  if (g.trip && !out && !p.dead && (w.home || (w.overworld && !w.interior))) tripEnd(g);
  if (out && R) { tripWear(p, R);
    // (a pick waits for a calm moment: nobody near, no other screen, not in a duel)
    if (R.due > 0 && !g.menu && !p.dead && !p.driving && !p.duelLive && !g.levelFx && !g.goalCard && !w.rift && !(p.transcend > 0) && !w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && (a.chasing || Math.hypot(a.x - p.x, a.y - p.y) < 90))) { const L = tripLeft(R); if (!L.length) R.due = 0; else tripGive(g); } }
  goal3Tick(g); if (performance.now() - STAY.at < STAY.idle && out) { const S = g.profile.sureUp = g.profile.sureUp || { ms: 0 }; S.ms += dt; }
  const gold = tripGolden(g.profile); if (gold && !g.goldSaid) { g.goldSaid = true; g.toast('✦ The golden five minutes: +50% EXP and gold!', '#ffd23f'); } if (!gold) g.goldSaid = false;
}
// ---- the lines on screen: the goal pill, and the trip's own small line under it
const nextOpen = pr => { if ((pr.lv || 1) >= 15) return null; const L = UNLOCKS.filter(u => isFinite(u.lv) && u.lv > (pr.lv || 1) && !unlocked(pr, u.id)).sort((a, b) => a.lv - b.lv)[0]; return L ? `Next: ${L.name} at Lv ${L.lv}` : null; };
function tripDraw(g, now) {
  if (g.world && g.world.rift && g.world.rift.tower) { TRIP.rect = null; return; }   // (in the Abyss Tower the paths' signs stand there: abysspath.js)
  const pr = g.profile, S = pr.goal3, Q = S && goal3Of(S.id), R = g.trip, x1 = VW - 6; let y = stayTop(g) + 5;
  const pill = (s, col) => { if (y > (TOUCH.on ? 150 : 190)) return null; const w = Math.ceil(textW(s, 7.5)) + 16, P = { x: x1 - w, y, w, h: 15 }; ctx.fillStyle = 'rgba(20,14,30,0.82)'; rrect(ctx, P.x, P.y, w, 15, 5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 0.8; rrect(ctx, P.x + 0.5, P.y + 0.5, w - 1, 14, 5); ctx.stroke(); text(s, P.x + w / 2, P.y + 8, '#ffffff', 7.5); y += 18; return P; };
  TRIP.rect = pill(Q ? `${Q.t} ${S.have}/${S.need}` : '＋ GOAL: pick one', Q ? Q.col : '#ffe08a'); TRIP.at = now;
  TRIP.taps = []; for (const M of TRIP.more.map(f => f(g)).filter(Boolean).sort((a, b) => (b.p || 0) - (a.p || 0))) { const P = pill(M.s, M.col); if (P && M.tap) TRIP.taps.push({ P, tap: M.tap }); }
  { const H = huntPill(g); TRIP.loan = H ? pill(H[0], H[1]) : null; }   // (hunt.js)
  const nx = nextOpen(pr); if (nx) pill(nx, '#8fd0ff');
  { const C = pr.tonight && pr.tonight.day === jrnDay() && pr.tonight.chest; if (C && C.n > 0 && C.got < EVE.chestMax) pill(`Hunt chest ${C.n}/${EVE.chest}`, EVE.col); }   // (evening.js)
  if (R && R.kills >= TRIP.streak && tripOut(g)) pill(`Streak ${R.kills} · +${Math.round((tripMul(g, 'exp') - 1) * 100)}% EXP${R.L.length ? ` · ${R.L.length} bonus${R.L.length > 1 ? 'es' : ''}` : ''}`, TRIP.col);
}
const tripShown = g => !!(g && tripOn(g) && !tallyUp(g) && !g.menu && !netShared(g) && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done') && !g.world.arena && !(typeof tfoldOn === 'function' && tfoldOn()) && !orIn(g));
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => { const r = base(game, now); try { if (tripShown(game)) tripDraw(game, performance.now()); else TRIP.rect = null; } catch (e) { TRIP.rect = null; if (!tripDraw.warned) { tripDraw.warned = true; console.warn('trip lines', e); } } return r; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world') { const R = TRIP.rect; if (R && !g.menu && performance.now() - TRIP.at < 250) for (const { P, tap } of TRIP.taps) if (clicked(P.x, P.y, P.w, P.h)) { mouse.click = false; tap(); break; }
    if (R && !g.menu && performance.now() - TRIP.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; if (!g.profile.goal3) g.openMenu(pick3Menu('goal', GOAL3)); } if (!stayGuest(g)) tripTick(g, dt); } } catch (e) { if (!tripTick.warned) { tripTick.warned = true; console.warn('trip tick', e); } }
  return uw(dt);
}; }

;
// ==== js/slotstrip.js ====
'use strict';
// THE SLOTV MACHINE'S STRIP AND ITS BEST WIN (2026-12-26, the user: "slot machine should show the best thing you won after the 3 slots stop,
// add a small little video strip above slot and below the z symbol that plays a little scene each for the grade card you got").
//   THE STRIP     a small screen under the Z emblem, over the reels. While they spin the hero walks along it and gives nothing away
//   BEST WIN      once the last reel stands, the reels dim and the best card you pulled rises out of the middle one, with its name and
//                 rank, for SLOTV.show ms; then the machine goes on as before (blank, burst, fever: pachinko.js)
//   THE SCENES    A and below: a card found on the road · S: the hero cuts through a pack of slimes · SS: a wyvern brought down with a Ki
//                 ball · SSS: the behemoth in a thunderstorm · SSS+: the goddess comes down with the card, and OmegaKingX kneels
// All of it is the game's own art: the clock's pixel sky (daynight.js paintSky), your own hero and the real monsters; effects are square pixels.
const SLOTV = { x: 202, y: 43, w: 236, h: 38, fps: 80, show: b => (b >= 9 ? 5000 : b >= 8 ? 4200 : b >= 7 ? 3800 : b >= 6 ? 3400 : 2200), card: { w: 100, h: 150, cy: 176 }, sky: null };
const slotShown = m => !!(m && m.stopAt && m.t >= m.stopAt && !(m.pk && m.pk.jacked));
const slotBest = m => m.results.find(c => c.tier === m.best) || m.results[0];
{ const base = pachinkoStart; pachinkoStart = m => { base(m); m.stopAt = m.jack; const ms = SLOTV.show(m.best); m.jack += ms; m.intro += ms; }; }
{ const base = pachinkoTick; pachinkoTick = (m, dt) => {
  const r = base(m, dt), at = m.stopAt + 160; if (m.stopAt && m.t - dt < at && m.t >= at) try { fgoalChime(m.best >= 8 ? [523, 659, 784, 1047] : m.best >= 6 ? [523, 659, 784] : [523, 659]); } catch (e) {}
  return r;
}; }
// the cabinet's light while the best win stands: gold, and rainbow for SSS and over; the camera rests
{ const base = cabLight; cabLight = (m, now) => (m && m.results && slotShown(m) ? { a: 'gold', b: m.best >= 8 ? 'rainbow' : 'violet', mix: 0.35 + 0.35 * Math.sin(now / 260), col: '#ffd23f' } : base(m, now)); }
{ const base = pachinkoCamera; pachinkoCamera = (m, now) => { if (!slotShown(m)) base(m, now); }; }

// ---- small tools for the scenes, all in the strip's own pixels (0,0 is its top left; the ground is at y 33)
const slotSky = (ff, night, name, now) => {
  const c = SLOTV.sky || (SLOTV.sky = document.createElement('canvas')), W = SLOTV.w, H = SLOTV.h, key = `${ff}|${Math.floor(now / 100)}`;
  if (c.key !== key) { c.key = key; if (c.width !== W) { c.width = W; c.height = H; } const w0 = SKY.W, h0 = SKY.H, z0 = SKY.hz; SKY.W = W; SKY.H = H; SKY.hz = 24; try { paintSky(c.getContext('2d'), ff, night, { name }, now); } finally { SKY.W = w0; SKY.H = h0; SKY.hz = z0; } }
  ctx.drawImage(c, 0, 0);
};
const slotPx = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const slotHero = (anim, dir, x, y, now, s = 1) => { const pr = GAME.profile; drawPlayerPreview(pr.cls, pr.look, customWlook(GAME, { cls: pr.cls, edit: true }), anim, dir, Math.round(x), Math.round(y), s, now, true); };
function slotMon(sp, anim, dir, x, y, h, now, tier = 0) {
  const B = charBank(sp); if (!B) return; const A = B.anims[anim] || B.anims.walk || B.anims.idle, e = seqFrame(A[dir] || A[2], now, true), r = e && B.frames[e[0]]; if (!r) return;
  const i0 = B.frames[(seqFrame((B.anims.idle[dir] || B.anims.idle[2]), 0, true) || e)[0]] || r, s = h / i0[3], im = img(B.imgs[Math.min(B.imgs.length - 1, tier >= 8 ? 3 : tier >= 6 ? 2 : 0)]);
  drawRec(im, r, Math.round(x - (r[4] + r[2] / 2) * s), Math.round(y - (r[5] + r[3]) * s), false, s);
}
const slotEase = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const slotLerp = (a, b, k) => a + (b - a) * k;
// square sparks flying out of a point, k 0..1
function slotBurst(x, y, k, n, R, cols) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = R * (0.35 + ((i * 37) % 10) / 15) * Math.sqrt(k), s = k < 0.5 ? 2 : 1; slotPx(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + k * k * 6, s, s, cols[i % cols.length]); } }
// a pixel ball of light, radius r
function slotBall(x, y, r, a, b) { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); slotPx(x - w, y + j, w * 2 + 1, 1, a); if (Math.abs(j) < r - 1) { const v = Math.max(0, w - 2); slotPx(x - v, y + j, v * 2 + 1, 1, b); } } }
function slotSlash(x, y, k, col) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 12; i++) { const a = -1.3 + i * 0.22 + k * 0.5, r = 13; slotPx(x + Math.cos(a) * r, y + Math.sin(a) * r, i > 2 && i < 10 ? 2 : 1, 2, i % 3 ? col : '#ffffff'); } }
function slotBolt(x, seed, y1) { let q = x; for (let y = 0; y < y1; y += 3) { const n = q + (((seed * 31 + y * 17) % 7) - 3); slotPx(Math.min(q, n), y, Math.abs(n - q) + 2, 3, '#ffffff'); slotPx(q + 2, y, 1, 3, '#9fd8ff'); q = n; } }
const slotCard = (m, x, y, h, now) => drawCardFront(slotBest(m), x - h / 3, y - h / 2, h * 2 / 3, h, now, { small: true, label: false });

// ---- while the reels spin: the hero walks along the road; faster in a REACH, with question marks drifting by
function slotWait(m, now) {
  const reach = m.reach && m.t > PACHI.stops[2]; slotSky(reach ? 0.6 : 0.3, reach ? 0.6 : 0, reach ? 'DUSK' : 'DAY', now); slotHero('walk', 1, SLOTV.w / 2 - 20 + Math.sin(now / 900) * 8, 34, now * (reach ? 1.8 : 1));
  for (let i = 0; i < 3; i++) { const x = SLOTV.w - ((now / (reach ? 14 : 26) + i * 84) % (SLOTV.w + 20)); ctx.save(); ctx.globalAlpha = 0.9; text('?', x, 14 + (i % 2) * 6 + Math.sin(now / 300 + i) * 2, reach ? '#ff9aa8' : '#ffe9a8', 11); ctx.restore(); }
}
// ---- the scenes: t runs 0 to 1 over the time the best win stands
const SLOT_SCENES = {
  low(m, t, now) {   // a card found on the road
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.45), up = slotEase(t, 0.45, 0.65), hx = slotLerp(20, 104, k);
    slotHero(k < 1 ? 'walk' : 'win', k < 1 ? 1 : 2, hx, 34, now); slotCard(m, 128, slotLerp(29, 16, up), slotLerp(12, 26, up), now); slotBurst(128, 16, (t - 0.55) / 0.45, 14, 22, ['#ffe08a', '#ffffff', '#ffb84a']);
  },
  s(m, t, now) {   // three slimes, one dash, a rain of coins
    slotSky(0.58, 0.25, 'DUSK', now); const k = slotEase(t, 0.3, 0.52), hx = slotLerp(34, 184, k), dash = k > 0 && k < 1;
    [96, 126, 156].forEach((x, i) => { const hitAt = 0.36 + i * 0.05, d = (t - hitAt) / 0.4, hop = Math.abs(Math.sin(now / 170 + i)) * 5; if (t < hitAt) slotMon('006', 'walk', 3, x + (1 - slotEase(t, 0, 0.26)) * 90, 34 - hop, 13, now); else { slotSlash(x, 26, d * 2.4, '#fff2b0'); slotBurst(x, 27, d, 10, 20, ['#8ad0ff', '#ffffff', '#ffd23f']); for (let j = 0; j < 3; j++) { const q = Math.min(1, Math.max(0, d)); slotPx(x - 7 + j * 6, 30 - Math.sin(q * Math.PI) * (12 + j * 4), 3, 3, '#ffd23f'); slotPx(x - 7 + j * 6, 30 - Math.sin(q * Math.PI) * (12 + j * 4), 1, 1, '#fff6c8'); } } });
    if (dash) for (let i = 1; i < 5; i++) slotPx(hx - 8 - i * 7, 22 + (i % 3) * 3, 8, 1, i % 2 ? '#ffffff' : '#ffe08a');
    slotHero(dash ? 'atk1' : t < 0.3 ? 'idle' : 'win', t > 0.56 ? 2 : 1, hx, 34, now); if (t > 0.6) slotCard(m, 216, 18, slotLerp(8, 28, slotEase(t, 0.6, 0.75)), now);
  },
  ss(m, t, now) {   // a wyvern in the night, and a ball of Ki
    slotSky(0.78, 1, 'NIGHT', now); const come = slotEase(t, 0, 0.25), fly = slotEase(t, 0.46, 0.58), boom = (t - 0.58) / 0.34, wx = slotLerp(270, 176, come), wy = 30 + Math.sin(now / 240) * 2 + (boom > 0 ? Math.min(6, boom * 14) : 0);
    if (boom < 0.55) { ctx.save(); if (boom > 0) ctx.globalAlpha = Math.max(0, 1 - boom * 1.8); slotMon('024', boom > 0 ? 'hurt' : t > 0.25 ? 'attack' : 'walk', 3, wx, wy, 30, now, 6); ctx.restore(); }
    if (t > 0.2 && t < 0.46) { const r = Math.round(1 + slotEase(t, 0.2, 0.44) * 6); slotBall(50, 9, r, '#7ac8ff', '#ffffff'); for (let i = 0; i < 8; i++) { const q = (now / 500 + i / 8) % 1, a = i * 0.8; slotPx(50 + Math.cos(a) * 22 * (1 - q), 10 + Math.sin(a) * 14 * (1 - q), 1, 1, '#bfe8ff'); } }
    if (t >= 0.46 && t < 0.58) { const x = slotLerp(58, 168, fly), y = slotLerp(12, 20, fly); for (let i = 1; i < 6; i++) slotPx(x - i * 7, y - 2 + (i % 2) * 3, 6, 2, i < 3 ? '#bfe8ff' : '#5aa0e8'); slotBall(x, y, 7, '#7ac8ff', '#ffffff'); }
    if (boom > 0 && boom < 0.12) slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(255,255,255,0.75)'); slotBurst(174, 20, boom, 34, 46, ['#ffffff', '#7ac8ff', '#ffd23f', '#ff8a4a']);
    slotHero(t < 0.46 ? 'cast' : t < 0.62 ? 'atk2' : 'win', t > 0.66 ? 2 : 1, 50, 34, now); if (t > 0.7) slotCard(m, 176, 18, slotLerp(8, 28, slotEase(t, 0.7, 0.82)), now);
  },
  sss(m, t, now) {   // the behemoth in the storm: three leaps, three blades of light
    slotSky(0.8, 1, 'NIGHT', now); slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(40,10,60,0.35)'); const rise = slotEase(t, 0.02, 0.24), end = (t - 0.66) / 0.3, shake = t < 0.24 || (t > 0.4 && t < 0.72) ? Math.round(Math.sin(now / 18)) : 0;
    ctx.save(); ctx.translate(shake, 0); if (end < 0.7) { ctx.save(); if (end > 0) ctx.globalAlpha = Math.max(0, 1 - end * 1.5); slotMon('001', end > 0 ? 'hurt' : t > 0.24 ? 'attack' : 'walk', 3, 182, slotLerp(74, 36, rise) + (end > 0 ? end * 12 : 0), 36, now, 8); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const at = 0.14 + i * 0.17; if (t > at && t < at + 0.035) { slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(200,220,255,0.35)'); slotBolt(60 + i * 44, i + 3, 30); } }
    let hx = 44, hy = 34, an = 'idle'; for (let i = 0; i < 3; i++) { const a = 0.32 + i * 0.12, q = (t - a) / 0.12; if (q > 0 && q < 1) { hx = i % 2 ? slotLerp(206, 146, q) : slotLerp(i ? 146 : 44, i ? 206 : 206, q); hy = 34 - Math.sin(q * Math.PI) * 18; an = 'atk3'; slotSlash(178, 18, q, ['#ffd23f', '#ff9ae0', '#9fe8ff'][i]); } else if (q >= 1) hx = i % 2 ? 146 : 206; }
    if (t > 0.7) an = 'win'; for (let i = 0; i < 3; i++) { const a = now / 260 + i * 2.1, s = ['#ffd23f', '#ff9ae0', '#9fe8ff'][i]; slotPx(hx + Math.cos(a) * 13, hy - 16 + Math.sin(a) * 6, 2, 7, s); slotPx(hx + Math.cos(a) * 13, hy - 18 + Math.sin(a) * 6, 1, 2, '#ffffff'); }
    slotHero(an, t > 0.7 ? 2 : t > 0.44 && t < 0.56 ? 3 : 1, hx, hy, now); slotBurst(182, 18, end, 44, 60, ['#ffffff', '#ffd23f', '#ff6a4a', '#c08aff']); ctx.restore(); if (t > 0.76) slotCard(m, 120, 18, slotLerp(8, 30, slotEase(t, 0.76, 0.88)), now);
  },
  god(m, t, now) {   // the sky opens
    const k = slotEase(t, 0.02, 0.3); slotSky(0.72, 1, 'NIGHT', now); ctx.save(); ctx.globalAlpha = 0.34 * k; slotPx(0, 0, SLOTV.w, SLOTV.h, '#ffcf6a'); for (let i = 0; i < 24; i++) slotPx(i * 10, 0, 10, SLOTV.h, `hsl(${(i * 15 + Math.floor(now / 90) * 6) % 360},85%,66%)`); ctx.restore();
    const cx = 118, w = Math.round(6 + 34 * k); for (let y = 0; y < 34; y += 2) slotPx(cx - w / 2 - y * 0.35, y, w + y * 0.7, 2, `rgba(255,246,200,${0.6 * k})`); for (let i = 0; i < 22; i++) { const q = (now / 1300 + i * 0.137) % 1; slotPx(cx - 60 + ((i * 53) % 120), 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffe08a' : '#ffffff'); }
    const down = slotEase(t, 0.14, 0.42), B = typeof goddessBank === 'function' && goddessBank(8); if (B && B.anims.idle) { const e = seqFrame(B.anims.idle[2] || B.anims.idle.find(q => q && q.length), now, true), r = e && B.frames[e[0]]; if (r) { const s = 30 / r[3], y = slotLerp(-34, 0, down) + Math.sin(now / 420); ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(cx - r[2] * s / 2), Math.round(y), r[2] * s, r[3] * s); } }
    const ox = slotLerp(262, 190, slotEase(t, 0.24, 0.48)); slotMon('omega', t < 0.48 ? 'walk' : t < 0.56 ? 'idle' : 'down', 3, ox, 35, 27, now, 9);
    const give = slotEase(t, 0.56, 0.76), hx = 52; slotHero(t < 0.56 ? 'idle' : 'win', t < 0.56 ? 1 : 2, hx, 34 - Math.round(give * 3), now); if (t > 0.5) { const x = slotLerp(cx, hx + 26, give), y = slotLerp(20, 17, give) - Math.sin(give * Math.PI) * 6; slotCard(m, x, y, slotLerp(12, 32, give), now); slotBurst(x, y, ((t - 0.74) / 0.26), 40, 54, ['#ffffff', '#ffd23f', '#ff9ae0', '#9fe8ff', '#a8f0b0']); }
  },
};
const slotScene = b => (b >= 9 ? 'god' : b >= 8 ? 'sss' : b >= 7 ? 'ss' : b >= 6 ? 's' : 'low');
// ---- the strip itself: a dark glass in a chrome and gold rim like the machine's own, film holes along both ends
function drawSlotStrip(m, now) {
  const { x, y, w, h } = SLOTV, col = slotShown(m) ? rankSolid(m.best) : '#8ad0ff'; ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, x - 15, y - 5, w + 30, h + 11, 7); ctx.fill(); ctx.fillStyle = cabChrome(ctx, x - 13, y - 4, x + w + 13, y + h + 4); rrect(ctx, x - 13, y - 4, w + 26, h + 8, 6); ctx.fill();
  ctx.fillStyle = '#0a0614'; rrect(ctx, x - 11, y - 2, w + 22, h + 4, 4); ctx.fill(); ctx.strokeStyle = cabGold(ctx, x, y, x + w, y); ctx.lineWidth = 1; rrect(ctx, x - 13, y - 4, w + 26, h + 8, 6); ctx.stroke();
  const roll = Math.floor(now / SLOTV.fps) % 7; for (const hx of [x - 8, x + w + 3]) { ctx.save(); ctx.beginPath(); ctx.rect(hx, y - 1, 5, h + 2); ctx.clip(); for (let i = -1; i < 7; i++) { ctx.fillStyle = hexA(col.startsWith('#') ? col : '#ffffff', 0.85); ctx.fillRect(hx, y + i * 7 + roll, 5, 4); } ctx.restore(); }
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); ctx.imageSmoothingEnabled = false;
  try { if (slotShown(m)) SLOT_SCENES[slotScene(m.best)](m, Math.min(1, (m.t - m.stopAt) / SLOTV.show(m.best)), now); else slotWait(m, now); } catch (e) { if (!drawSlotStrip.warned) { drawSlotStrip.warned = true; console.warn('slot strip', e); } }
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(0, 0, w, 5); ctx.restore();
}
// ---- the best win: the card out of the middle reel, its rank and name on plates to both sides
function drawSlotBest(m, now) {
  const S = PACHI.screen, C = SLOTV.card, c = slotBest(m), t = m.t - m.stopAt, k = Math.min(1, t / 420), e = 1 - Math.pow(1 - k, 3), cx = VW / 2, s = 0.45 + 0.55 * e + 0.05 * Math.sin(k * Math.PI);
  ctx.fillStyle = `rgba(6,3,16,${0.68 * k})`; ctx.fillRect(S.x, SLOTV.y + SLOTV.h + 5, S.w, S.y + S.h - SLOTV.y - SLOTV.h - 5);
  ctx.save(); ctx.beginPath(); ctx.rect(S.x, SLOTV.y + SLOTV.h + 5, S.w, S.h); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, C.cy, 20, cx, C.cy, 150); g.addColorStop(0, hexA(rankSolid(c.tier), 0.55 * k)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 160, C.cy - 110, 320, 220); ctx.restore();
  ctx.save(); ctx.translate(cx, C.cy + (1 - e) * 20); ctx.scale(s * C.h / 186, s * C.h / 186); drawCardFront(c, -62, -93, 124, 186, now, { sel: true, detail: true }); ctx.restore();   // (drawn at the size its text is laid out for)
  if (t < 260) return; const a = Math.min(1, (t - 260) / 220), nm = cardName(c), L = wrap(nm, 132, 12).slice(0, 2); ctx.save(); ctx.globalAlpha *= a;
  // (2026-12-26, the user: "fix sss letter spilling past the reel") both sides stand in the middle of their reel, sx away, and fit its width with their outline
  const sx = PACHI.reelW + PACHI.reelGap, sw = PACHI.reelW - 14;
  text('BEST WIN', cx - sx, C.cy - 34, '#ffe9a8', 13); ctx.font = `44px ${FEVER.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const str = RANKS[c.tier], z = Math.min(1, sw / (ctx.measureText(str).width + 8)); ctx.translate(cx - sx, C.cy + 6); ctx.scale(z, z); ctx.strokeStyle = '#10040c'; ctx.lineWidth = 8; ctx.strokeText(str, 0, 0); ctx.fillStyle = rankColor(c.tier, now); ctx.fillText(str, 0, 0); ctx.restore();
  ctx.save(); ctx.globalAlpha *= a; L.forEach((q, i) => text(q, cx + sx, C.cy - (L.length - 1) * 8 + i * 16 - 6, '#ffffff', fitSize(q, sw, 12, 8))); const n = m.results.length; if (n > 1) text(`best of ${m.all ? m.all.length : n}`, cx + sx, C.cy + L.length * 8 + 10, '#ffe9a8', 8.5); ctx.restore();
}

;
// ==== js/evening.js ====
'use strict';
// THE NEXT HALF HOUR (2026-12-26, the 30 minute list, part 2: "Keep building first"). After js/trip.js. Numbers are the list's:
//   R12 a first real boss a few minutes in · R29 a roaming boss at minute 20 · R39 a slime rain at minute 12 (once a day each)
//   R15 the dog comes home at minute 8 · R19 OmegaKingX walks past · R24 the hunt chest · R25 "so close" before leaving · R41 the wish card
//   R36 gentler foes after two falls · R37 try a lost fight again at once · R46 one card short · R52 the dog digs · R69 less on a new screen
//   R76 falling costs nothing in the first hour
// The day's things sit on pr.tonight (stay.js): boss, rain, dig, chest, close. In a friend's game only the host gets them.
const EVE = { quiet: 0, chest: 60, chestMax: 3, col: '#ffd27a' };
// (a world open to visitors with nobody in it is still your own: 2026-12-26)
const eveShared = g => !!(g.net && (g.net.role === 'guest' || g.net.oraid || Object.keys(g.net.guests || {}).length));
const eveCalm = g => { const w = g.world, p = w.player; return tripOut(g) && w.overworld && !w.interior && !g.menu && !p.dead && !p.driving && !p.duelLive && !g.omg && !g.invChamp && !g.levelFx && !g.goalCard && !g.banner && !eveShared(g); };
const eveMark = m => { m.eve = true; return m; };

// ---- R12, R29: the bosses that find you. A big one of the area's own kind, with a name; it drops a sure card and gear
const EVE_NAMES = ['Old Mossback', 'Grumbling Tor', 'Lady Bramble', 'Big Hush', 'The Lost King', 'Sleepless Ode', 'Copper Maw'];
function eveBoss(g, big) {
  const w = g.world, s = eventSpot(w, 120, 190); if (!s) return null; const { R, pool, rank } = zoneMobs(w, regionAt(w.player.x)); if (!pool.length) return null;
  const sp = pool.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[Math.floor(Math.random() * Math.min(3, pool.length))], m = eveMark(makeMonster(sp, rank, s.x, s.y));
  Object.assign(m, { region: R.zone, area: R.key, home: { x: s.x, y: s.y }, heavy: true, aggro: true, scale: (m.scale || 1) * (big ? 1.9 : 1.6), label: EVE_NAMES[(jrnDay() + (big ? 3 : 0)) % EVE_NAMES.length], eveBoss: big ? 2 : 1 });
  m.maxHp = m.hp = Math.round(m.maxHp * (big ? 9 : 4)); m.atk *= big ? 1.25 : 0.9; w.actors.push(m); w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: EVE.col }, { x: m.x, y: m.y, r: 24, t: -140, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 2);
  g.banner = { kind: 'event', title: `✦ ${m.label} ✦`, sub: big ? 'It has been looking for you. A sure A card or better' : 'Your first real boss. Dodge, then strike!', t: 0, dur: 3600 }; try { fgoalChime([392, 330, 262]); } catch (e) {} return m;
}
function eveBossLoot(g, m) {
  const big = m.eveBoss === 2, pr = g.profile, w = g.world, c = makeCard(m.sp, Math.max(big ? 5 : 4, m.tier || 0)), q = makeGear(pick(GEAR_SLOTS), Math.min(9, (m.tier || 0) + (big ? 2 : 1)), pr.cls);
  w.drops.push({ kind: 'card', item: c, x: m.x - 8, y: m.y, keep: true }, { kind: 'gear', item: q, x: m.x + 8, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + (big ? 5 : 3); pr.gold = (pr.gold || 0) + (big ? 1500 : 500);
  g.toast(`${m.label} falls! +${big ? 5 : 3} summon coins · +${big ? '1,500' : 500} G`, EVE.col);
}
// ---- R39: slimes fall out of a clear sky, each with a little gold and now and then a coin
function eveRain(g) {
  const w = g.world, { R, rank } = zoneMobs(w, regionAt(w.player.x)); let n = 0;
  for (let i = 0; i < 16; i++) { const s = eventSpot(w, 40, 170); if (!s) continue; const m = eveMark(makeMonster('006', Math.max(0, rank - 1), s.x, s.y)); Object.assign(m, { region: R.zone, area: R.key, home: { ...s }, z: 130 + i * 22, vz: 0, state: 'air', juggled: 99, eveSlime: true, atk: m.atk * 0.2, spell: null }); w.actors.push(m); n++; }
  if (n) { g.banner = { kind: 'event', title: '✦ SLIME RAIN ✦', sub: 'They are full of gold. Catch them all!', t: 0, dur: 3000 }; try { fgoalChime([784, 659, 784, 880]); } catch (e) {} } return n;
}
// ---- R19: OmegaKingX walks past a new hero, once. Only a figure, never a fight
function eveCameoDraw(w, now) {
  const g = window.GAME, C = g && g.eveCam; if (!C || C.w !== w) return; const t = now - C.t0, p = w.player, walk = Math.min(1, t / 4200), x = C.x0 + (1 - walk) * 130, y = C.y0, up = t > 8200 ? (t - 8200) / 900 : 0;
  if (t > 9200) { g.eveCam = null; return; } ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (!up) { ctx.beginPath(); ctx.ellipse(x, y, 9, 3, 0, 0, 7); ctx.fill(); } slotMon('omega', walk < 1 ? 'walk' : 'idle', walk < 1 ? 3 : 2, x, y - up * up * 260, 34, now, 9); ctx.restore();
  if (t > 4300 && t < 8200) worldTag([['OmegaKingX', '#ffd23f', 8], ['You are still small. Come find me when you are strong.', '#ffffff', 8]], x, y - 48);
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items), g = window.GAME; if (g && g.eveCam && g.eveCam.w === w) items.push({ y: g.eveCam.y0 + 1, draw: () => eveCameoDraw(w, performance.now()) }); return r; }; }
// ---- R52: the dog noses about and digs something up, every 7 minutes of walking outdoors
function eveDig(g) {
  const w = g.world, d = w.actors.find(a => a.ally && a.owner === w.player && a.pet && !a.heroPartner && !a.dead); if (!d) return false;
  const r = Math.random(), z = Math.max(0, w.region != null && REGIONS[w.region] ? REGIONS[w.region].zone : 0), at = { x: d.x + 6, y: d.y + 2, keep: true };
  if (r < 0.4) { const id = dropSeed(z); w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, ...at }); } else if (r < 0.75) w.drops.push({ kind: 'goods', item: makeGoods(z + 1), ...at }); else if (r < 0.93) w.drops.push({ kind: 'coin', item: { tier: 9 }, ...at }); else w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), Math.min(9, z + 2), g.profile.cls), ...at });
  for (let i = 0; i < 8; i++) w.particles.push({ x: d.x + rand(-5, 9), y: d.y, vx: rand(-30, 30), vy: -rand(20, 60), t: 0, life: 450, col: '#8a5a30' }); floatText(w, d.x, d.y - 26, 'Dug something up!', '#ffe9a8', 8); return true;
}
// ---- R24: THE HUNT CHEST fills with every kill, sixty to a chest, three chests a day
const eveChest = pr => { const J = jrnRec(pr); J.chest = J.chest || { n: 0, got: 0 }; return J.chest; };
function eveKill(g, m) {
  if (!m || m.ally || m.pet || m.dummy) return; const pr = g.profile, w = g.world;
  if (m.eveBoss) eveBossLoot(g, m); if (m.eveSlime) { pr.gold = (pr.gold || 0) + 40 + 10 * (m.tier || 0); if (Math.random() < 0.12) w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x, y: m.y }); }
  if (!tripOut(g)) return; const C = eveChest(pr); if (C.got >= EVE.chestMax) return; C.n++; if (C.n < EVE.chest) return; C.n = 0; C.got++;
  const t = Math.min(9, 3 + C.got + Math.floor((pr.lv || 1) / 40)), c = gachaRoll(); c.tier = Math.max(c.tier, t); w.drops.push({ kind: 'card', item: c, x: m.x, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + 2; pr.souls = (pr.souls || 0) + 25;
  w.rings.push({ x: m.x, y: m.y, r: 30, t: 0, col: EVE.col }); try { fgoalChime(JRN.notes); } catch (e) {} g.toast(`Hunt chest open! A rank ${RANKS[c.tier]} card, +2 coins, +25 Souls${C.got < EVE.chestMax ? '' : ' · that was the last one today'}`, EVE.col);
}
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (!stayGuest(game)) { eveKill(game, m); wishKill(game, w, m); } } catch (e) { console.warn('evening kill', e); } return out; }; }

// ---- R41: THE WISH CARD. Choose one monster card; it turns up in summons (about 1 card in 40, a little more with every ten without it) and
// its monster drops it four times as often. When it comes, wish again. pr.wish = { sp, n }
const WISH = { base: 0.025, step: 0.01, max: 0.2, drop: 4 };
const wishHas = (pr, sp) => setOwned(pr).has(sp);
{ const base = summon; summon = function (game, m, n, ...a) {
  const W = game.profile && game.profile.wish; if (!W || !SPECIES[W.sp]) return base.call(this, game, m, n, ...a); const roll = gachaRoll, p = Math.min(WISH.max, WISH.base + WISH.step * (W.n || 0)); let hitIt = false, k = 0;
  gachaRoll = () => { const c = roll(); if (k++ < n && !hitIt && Math.random() < p) { c.sp = W.sp; hitIt = true; } return c; };
  let r; try { r = base.call(this, game, m, n, ...a); } finally { gachaRoll = roll; }
  if (m && m.results) { const got = (m.all || m.results).some(c => c.sp === W.sp); if (got) { game.profile.wish = null; game.profile.wishGot = (game.profile.wishGot || 0) + 1; game.toast(`Your wish came true: ${SPECIES[W.sp].name}!`, '#ff9ae0'); } else W.n = (W.n || 0) + Math.max(1, Math.floor(n / 10)); game.save(); }
  return r;
}; }
function wishKill(g, w, m) { const W = g.profile.wish; if (W && m && m.sp === W.sp && !m.ally && Math.random() < CARD_DROP(m.tier) * (WISH.drop - 1)) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier)), x: m.x, y: m.y, keep: true }); }
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { const out = base.call(this, d, ...r), W = this.profile && this.profile.wish; if (W && d && d.kind === 'card' && d.item && d.item.sp === W.sp) { this.profile.wish = null; this.toast(`Your wish came true: ${SPECIES[W.sp].name}!`, '#ff9ae0'); this.save(); } return out; }; }
const wishPool = pr => { const own = setOwned(pr), L = []; for (let z = 0; z < ZONES.length; z++) for (const sp of setMobs(z)) if (SPECIES[sp].spell && !L.some(q => q.sp === sp)) L.push({ sp, z, own: own.has(sp) }); return L.sort((a, b) => a.own - b.own || a.z - b.z); };
const wishMenu = back => ({ type: 'wish', L: wishPool(GAME.profile), cur: 0, page: 0, t: 0, back });
const wishCell = i => ({ x: 44 + (i % 6) * 93, y: 74 + Math.floor(i / 6) * 118, w: 87, h: 112 }), WISH_PG = d => ({ x: VW / 2 + (d < 0 ? -92 : 52), y: 316, w: 40, h: 20 });
MAIN_MENU_UPDATE.wish = (g, m, dt) => {
  m.t += dt; const k = navInput(), n = m.L.length, pages = Math.ceil(n / 12); if (m.t < 250) return; if (k.back) { g.closeMenu(); return; }
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n; if (k.u) m.cur = Math.max(0, m.cur - 6); if (k.d) m.cur = Math.min(n - 1, m.cur + 6); if (k.l || k.r || k.u || k.d) m.page = Math.floor(m.cur / 12);
  for (const d of [-1, 1]) { const B = WISH_PG(d); if (clicked(B.x, B.y, B.w, B.h)) { m.page = (m.page + pages + d) % pages; m.cur = m.page * 12; mouse.click = false; return; } }
  const take = i => { const Q = m.L[i]; if (!Q) return; mouse.click = false; g.profile.wish = { sp: Q.sp, n: 0 }; g.save(); g.closeMenu(); g.toast(`You wished for ${SPECIES[Q.sp].name}. Summons and ${ZONES[Q.z].name} may answer`, '#ff9ae0'); try { fgoalChime([659, 784, 1047]); } catch (e) {} };
  for (let i = 0; i < 12; i++) { const B = wishCell(i); if (clicked(B.x, B.y, B.w, B.h)) return take(m.page * 12 + i); } if (k.ok) take(m.cur);
};
MAIN_MENU_DRAW.wish = (g, m, now) => {
  const pr = g.profile, W = pr.wish, pages = Math.ceil(m.L.length / 12); ctx.fillStyle = 'rgba(8,5,18,0.93)'; ctx.fillRect(0, 0, VW, VH); goldTitle('MAKE A WISH', VW / 2, 24, 15, now); const s = W ? `Now wishing for ${SPECIES[W.sp].name}. Pick another to change it.` : 'Pick one card. It comes up more in summons, and its monster drops it 4 times as often.'; text(s, VW / 2, 46, '#ffffff', fitSize(s, VW - 60, 8.5, 7.5));
  m.L.slice(m.page * 12, m.page * 12 + 12).forEach((Q, i) => { const B = wishCell(i), on = m.page * 12 + i === m.cur, mine = W && W.sp === Q.sp; rgPlate(B.x, B.y, B.w, B.h, mine ? '#ff9ae0' : on ? '#ffd23f' : 'rgba(150,130,230,0.5)', on ? '#4a3a78' : '#2a2244', '#120f22'); monsterPreview(Q.sp, B.x + 12, B.y + 10, B.w - 24, 62, 0, now, 'idle', 2); const nm = SPECIES[Q.sp].name; text(nm, B.x + B.w / 2, B.y + 84, '#ffffff', fitSize(nm, B.w - 8, 8, 7)); text(Q.own ? 'owned' : ZONES[Q.z].name, B.x + B.w / 2, B.y + 99, Q.own ? '#c9c1a8' : '#9fd8ff', fitSize(ZONES[Q.z].name, B.w - 8, 7.5, 7)); });
  for (const d of [-1, 1]) { const B = WISH_PG(d); rgPlate(B.x, B.y, B.w, B.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text(d < 0 ? '◀' : '▶', B.x + B.w / 2, B.y + 10.5, '#ffffff', 9); } text(`${m.page + 1} / ${pages}`, VW / 2, 326, '#ffffff', 8.5);
};
pauseRowAdd({ id: 'wish', title: 'WISH CARD', sub: 'Pick a card you want: it comes to you more often', col: '#ff9ae0' }, [{ after: 'rank' }, { after: 'journal' }]);
{ const up = updatePause; updatePause = (game, m, dt) => { if (!m.view) { const i = pauseRowIdx('wish'); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; game.closeMenu(); game.openMenu(wishMenu()); return; } } } return up(game, m, dt); }; }

// ---- R36, R76: falls. Two within ten minutes and foes hit 30% softer for the next eight; in a hero's first hour a fall wears no gear
const SOFT = { ms: 480000, k: 0.7, span: 600000 };
function eveFall(g) { const L = g.eveFalls = (g.eveFalls || []).filter(t => performance.now() - t < SOFT.span); L.push(performance.now()); if (L.length >= 2) { g.eveSoft = performance.now() + SOFT.ms; L.length = 0; g.toast('Take a breath. Foes hit softer for a while', '#a8f0b0'); } }
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => { const g = window.GAME; if (def && g && g.eveSoft > performance.now() && g.world === world && def === world.player && att && att.kind === 'monster' && !att.ally && opts && opts.base) opts = { ...opts, base: opts.base * SOFT.k }; return base(world, att, def, opts, ...r); }; }
{ const base = gearLossOnDeath; gearLossOnDeath = (game, ...a) => (stayNew(game.profile) ? game.toast('A fall costs you nothing in your first hour', '#a8f0b0') : base(game, ...a)); }

// ---- R37: LOST A FIGHT? AGAIN, AT ONCE. A raid, a tower floor or a black hole that threw you out can be tried again from where you stand
{ const watch = (g, w0, name, again) => { const w = g.world; if (!w || !w.onPlayerDown || w === w0) return; const od = w.onPlayerDown; w.onPlayerDown = (...a) => { const r = od(...a); if (!netShared(g)) g.eveRetry = { name, again, at: performance.now() }; return r; }; };
  const er = enterRaid; enterRaid = (g, R, ...a) => { const w0 = g.world, r = er(g, R, ...a); if (R && !(g.world.rift && g.world.rift.echo)) watch(g, w0, R.name, () => enterRaid(g, R)); return r; };
  const et = enterTower; enterTower = (g, f, ...a) => { const w0 = g.world, r = et(g, f, ...a); watch(g, w0, `the Abyss Tower, floor ${(g.world.rift && g.world.rift.floor) || f}`, () => enterTower(g, f)); return r; };
  const ec = enterCave; enterCave = (g, c, ...a) => { const w0 = g.world, r = ec(g, c, ...a); watch(g, w0, 'the black hole', () => { const L = g.world.caves || []; if (L.includes(c)) enterCave(g, c); else g.toast('That black hole has closed', '#c9c1a8'); }); return r; }; }
function eveRetryTick(g) {
  const Q = g.eveRetry, w = g.world, p = w.player; if (!Q) return; if (performance.now() - Q.at > 30000) { g.eveRetry = null; return; }
  if (!w.overworld || w.interior || g.menu || !p || p.dead || p.hp <= 0 || w.reviveT > 0 || g.levelFx || ZASK.cur || performance.now() - Q.at < 1200) return;
  g.eveRetry = null; zAsk({ title: 'TRY AGAIN?', name: Q.name, lines: ['You start with full health.'], yes: 'AGAIN', no: 'NOT NOW', onYes: () => { p.hp = p.maxHp; p.mp = p.maxMp; Q.again(); } });
}

// ---- R46: one card short of a zone's set: said once a day
const eveShort = pr => { const own = setOwned(pr); let best = null; SETS.bonus.forEach((B, z) => { if (pr.sets && pr.sets[z]) return; const miss = setMobs(z).filter(id => !own.has(id)); if (miss.length && miss.length <= 2 && (!best || miss.length < best.miss.length)) best = { B, z, miss }; }); return best; };
// ---- R25: SO CLOSE. Leaving with something nearly done names it, once a day: up to three lines, and SAVE & EXIT is as easy as STAY
function eveClose(g) {
  const pr = g.profile, L = [], J = jrnRec(pr), S = JRN.steps[J.got], C = J.chest, need = expBarNeed(pr);
  if (S && S.m * 60000 - J.ms < 150000 && S.m * 60000 > J.ms) { const s = Math.ceil((S.m * 60000 - J.ms) / 1000); L.push([`Next gift in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}: ${S.name}`, '#ffe08a']); }
  if ((pr.lv || 1) < lvCap(pr) && pr.exp / need >= 0.85) L.push([`Level ${pr.lv + 1} is ${Math.max(1, Math.round((1 - pr.exp / need) * 100))}% away`, '#a8f0b0']);
  if (pr.goal3) { const Q = goal3Of(pr.goal3.id); if (Q && pr.goal3.have / Q.need >= 0.6) L.push([`${Q.t}: ${pr.goal3.have} of ${Q.need} done`, Q.col]); } if (C && C.n >= EVE.chest * 0.8) L.push([`The hunt chest needs ${EVE.chest - C.n} more kills`, EVE.col]);
  const Z = eveShort(pr); if (Z && Z.miss.length === 1) L.push([`One card short of the ${Z.B.name}: ${SPECIES[Z.miss[0]].name}`, '#9fd8ff']); return L.slice(0, 3);
}
const CLOSE_BOX = { x: 150, y: 96, w: 340, h: 164 }, closeBtn = i => ({ x: VW / 2 - 124 + i * 130, y: CLOSE_BOX.y + 124, w: 118, h: 24 });
{ const bt = GAME.backToTitle; GAME.backToTitle = function (...a) {
  const pr = this.profile, w = this.world; if (!pr || this.scene === 'title' || this.net || this.eveLeave || !w || jrnRec(pr).close || pr.tuckedIn > Date.now() - 5000) return bt.apply(this, a); let L = []; try { L = eveClose(this); } catch (e) {} if (!L.length) return bt.apply(this, a);
  jrnRec(pr).close = 1; this.menu = { type: 'soclose', L, cur: 0, t: 0, back: this.menu, go: () => { this.eveLeave = true; try { this.save(); this.saved = pr; bt.apply(this, a); } finally { this.eveLeave = false; } } };
}; }
MAIN_MENU_UPDATE.soclose = (g, m, dt) => { m.t += dt; if (m.t < 350) return; const k = navInput(), stay = () => { mouse.click = false; if (g.scene === 'hub') { g.closeMenu(); g.goAdventure(); } else g.closeMenu(); }; if (k.l || k.r) m.cur ^= 1; if (k.back) return stay(); for (let i = 0; i < 2; i++) { const B = closeBtn(i); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; return i ? m.go() : stay(); } } if (k.ok) (m.cur ? m.go() : stay()); };
MAIN_MENU_DRAW.soclose = (g, m, now) => { const B = CLOSE_BOX; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }); goldTitle('SO CLOSE', VW / 2, B.y + 26, 14, now); text('It all waits for you, tonight or tomorrow.', VW / 2, B.y + 46, '#ffffff', 8); m.L.forEach(([s, c], i) => text(s, VW / 2, B.y + 66 + i * 17, c, fitSize(s, B.w - 40, 9, 7.5))); ['STAY A LITTLE', 'SAVE & EXIT'].forEach((s, i) => popupButton({ ...closeBtn(i), label: s, primary: m.cur === i, on: m.cur === i, col: '#ffd27a' }, now)); };

// ---- R69: a new hero's first ten minutes: no event ticker and no item belt with one kind of potion in it
const eveBare = g => !!(g && g.profile && g.profile.firstDay && (g.profile.playMs || 0) < 600000 && g.scene === 'world');
{ const base = gevHud; gevHud = (game, now, ...a) => (eveBare(game) ? undefined : base(game, now, ...a)); }
{ const base = drawItemBelt; drawItemBelt = (game, now, ...a) => (eveBare(game) ? undefined : base(game, now, ...a)); }

// ---- the evening's clock, once a second in the world
function eveTick(g) {
  const pr = g.profile, w = g.world; if (!w || !w.player || stayGuest(g)) return; eveRetryTick(g); if (w.overworld && w.reviveT > 0 && !g.eveDown) { g.eveDown = true; eveFall(g); } else if (!(w.reviveT > 0)) g.eveDown = false;
  if (!eveCalm(g) || w.event || w.actors.some(a => a.eve && !a.dead)) return; const J = jrnRec(pr), fresh = stayNew(pr), ready = !pr.firstDay || pr.firstDay.step === 'done', ms = pr.playMs || 0; if (!ready) return;
  if (EVE.quiet > performance.now()) return; const did = () => { EVE.quiet = performance.now() + 60000; g.save(); };
  if (fresh && ms > 240000 && !pr.firstDay.boss) { if (eveBoss(g, false)) { pr.firstDay.boss = 1; did(); } return; }
  if (fresh && ms > 360000 && !pr.firstDay.cameo) { pr.firstDay.cameo = 1; const s = findOpen(w, w.player.x + 46, w.player.y - 26); g.eveCam = { w, t0: performance.now(), x0: s.x, y0: s.y }; did(); return; }
  if (fresh && ms > 480000 && !pr.pet && !pr.firstDay.dog && petsOf(pr).length < PET_MAX) { pr.firstDay.dog = 1; const F = farmer(pr); F.sk = F.sk || {}; F.sk.hound = Math.max(1, F.sk.hound || 0); adoptPet(g); did(); return; }
  if (J.ms > 720000 && !J.rain) { if (eveRain(g)) { J.rain = 1; did(); } return; } if (J.ms > 1200000 && !J.boss) { if (eveBoss(g, true)) { J.boss = 1; did(); } return; }
  if (pr.pet && (J.dig || 0) + 420000 < J.ms) { if (eveDig(g)) { J.dig = J.ms; did(); } return; } if (!J.short && J.ms > 120000) { J.short = 1; const Z = eveShort(pr); if (Z) g.toast(`${Z.miss.length === 1 ? 'One card' : 'Two cards'} short of the ${Z.B.name}: ${Z.miss.map(id => SPECIES[id].name).join(', ')}`, '#9fd8ff'); }
}
setInterval(() => { try { const g = window.GAME; if (g && g.profile && g.scene === 'world') eveTick(g); } catch (e) { if (!eveTick.warned) { eveTick.warned = true; console.warn('evening', e); } } }, 1000);

;
// ==== js/hunt.js ====
'use strict';
// FIGHTS AND CARDS (2026-12-26, the 30 minute list, part 3: "Fights and cards"). After js/evening.js.
//   R35 AUTO        the hero hunts by itself: the ⚔ AUTO button (or ;). Any step of your own takes over; it rests after 5 minutes untouched
//   R34 TRICKS      each area has one trick of its own today: hoppers leap, splitters split, poppers go off after they fall, blinkers vanish
//   R40 POCKET      a five-minute dungeon: three rooms, a power after each, a boss. Pause menu, three full prizes a day
//   R43 MASTERY     a card grows the more you cast it: ten levels, +2% power each, for every card of that kind (pr.cardUse)
//   R45 ALBUM       a sticker for every card you ever owned, prizes for every ten (pr.album). Pause menu
//   R42 ON LOAN     after ten minutes of play, once a day: borrow one of three SSS+ cards for ten minutes (it sits on Q)
const huntPause = (id, title, sub, col, after, open) => { pauseRowAdd({ id, title, sub, col }, [{ after }, { after: 'journal' }]); const up = updatePause; updatePause = (game, m, dt) => { if (!m.view) { const i = pauseRowIdx(id); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; game.closeMenu(); open(game); return; } } } return up(game, m, dt); }; };

// ==== R35: AUTO
// (2026-12-26, the user: "auto overlaps pet icon": it sat on the pet's button and on the phone's stick. Now above the pet and the level slot, clear of both)
const AUTO = { on: false, box: { get x() { return TOUCH.on ? 150 : 102; }, y: VH - 82, w: 43, h: 24 }, see: 340, idle: 300000, low: 0.35, pot: 0, cast: 0, D: {}, lost: 0, used: {}, wait: 0, mixAt: 0, save: 3500 };
// (2026-12-26, the user: "auto is unlocked after 1 regression i want people to play normal first play through")
const autoOpen = g => !!(g && rgOn(g.profile));
const autoOk = g => autoOpen(g) && tripOut(g) && !g.menu && !g.world.player.dead && !g.world.player.driving && !(g.net && g.net.role === 'guest');
const autoFoe = (w, p) => { let b = null, bd = AUTO.see; for (const a of w.actors) { if (a.kind !== 'monster' || a.ally || a.pet || a.dead || a.dying || a.dummy || a.animalBody || (a.guardian && !a.chasing) || (a.autoSkip || 0) > performance.now()) continue; const d = Math.hypot(a.x - p.x, a.y - p.y) * (a.chasing ? 0.7 : 1); if (d < bd) { bd = d; b = a; } } return b; };
const autoLoot = (w, p) => { let b = null, bd = 130; for (const d of w.drops || []) { if (d.taken || (d.autoSkip || 0) > performance.now() || !['card', 'gear', 'coin', 'item'].includes(d.kind)) continue; const k = Math.hypot(d.x - p.x, d.y - p.y); if (k < bd) { bd = k; b = d; } } return b; };
// (2026-12-27, the user: "Auto stands still and doesnt walk around"): with nothing near, it walks: to the nearest monster of this area, or
// about it, keeping out of towns, other areas, black holes and stairs. What it can't reach in 3 s is left alone for a while.
function autoRoam(w, p, dt) {
  const R = AUTO.R, now = performance.now(), ow = w.overworld && !w.interior, area = ow ? regionIndexAt(p.x) : -1; R.t -= dt; R.look -= dt;
  const okAt = (x, y) => { const B = w.bounds; return !(B && (x < B.x0 + 16 || x > B.x1 - 16 || y < B.y0 + 24 || y > B.y1 - 10)) && !w.blocked(x, y) && !(ow && (inTown(x) || regionIndexAt(x) !== area)) && !(w.caves || []).some(c => Math.hypot(c.x - x, c.y - y) < 90) && !(w.portals || []).some(c => Math.hypot(c.x - x, c.y - y) < 60) && !(w.map && w.map.rcStairs && Math.hypot(w.map.rcStairs.x - x, w.map.rcStairs.y - y) < 40); };
  // a monster further off, in the same area
  if (R.look <= 0) { R.look = 1200; let b = null, bd = 1100; for (const a of w.actors) { if (a.kind !== 'monster' || a.ally || a.pet || a.dead || a.dying || a.dummy || a.animalBody || a.guardian || (a.autoSkip || 0) > now || (ow && (inTown(a.x) || regionIndexAt(a.x) !== area))) continue; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; b = a; } } if (b) { R.foe = b; R.goal = { x: b.x, y: b.y }; R.t = 5000; } else R.foe = null; }
  if ((R.at -= dt) <= 0) { const moved = Math.hypot(p.x - R.x, p.y - R.y); R.at = 700; if (R.goal && moved < 8) { if (R.foe) R.foe.autoSkip = now + 8000; R.goal = R.foe = null; R.a += 1.6 + Math.random() * 1.6; } R.x = p.x; R.y = p.y; }
  if (R.goal && (R.t <= 0 || Math.hypot(R.goal.x - p.x, R.goal.y - p.y) < 18)) R.goal = null;
  for (let k = 0; !R.goal && k < 24; k++) { const a = R.a + (Math.random() - 0.5) * (0.9 + k * 0.25), d = 110 + Math.random() * 130 - k * 2, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (okAt(x, y)) { R.goal = { x, y }; R.a = a; R.t = 7000; } }
  return R.goal ? invPathDir(w, p, R.goal, R.D) : null;
}
// the target it walks to, watched: no nearer for 3 s and not in reach means it can't get there
function autoReach(T0, d, near, dt) {
  const C = AUTO.C; if (C.T !== T0) { C.T = T0; C.best = d; C.t = 0; return; } if (d < C.best - 6 || d <= near) { C.best = Math.min(C.best, d); C.t = d <= near && near > 20 ? 0 : C.t + (d <= near ? dt : 0); if (d > near) C.t = 0; } else C.t += dt;
  if (C.t > 3000) { T0.autoSkip = performance.now() + 8000; C.T = null; }
}
function autoSet(g, on, why) { AUTO.on = on; AUTO.D = {}; AUTO.R = { t: 0, look: 0, at: 700, x: 0, y: 0, a: Math.random() * 6.28, goal: null, foe: null, D: {} }; AUTO.C = {}; AUTO.lost = 0; if (why) g.toast(why, on ? '#a8f0b0' : '#c9c1a8'); }
// (2026-12-27, the user: "Auto mode doesnt use all the skills doesnt use layer or level card"): Q, E and R, the level card and the Layer (or the Ki
// in its place) take turns, the one rested longest first. One it lacks the MP for is saved up for, AUTO.save ms at most, so a dear spell gets its turn.
// While Layered it picks every rested card at once and layers them; the fusion card joins by itself as always.
function autoCast(g, w, p, foe, out) {
  if (p.hushT > 0 || p.stun > 0 || p.state === 'down' || p.state === 'hurt') return; const pr = g.profile, U = AUTO.used, now = performance.now(), face = () => { p.dir = dirTo(foe.x - p.x, foe.y - p.y); }, did = (k, ms) => { U[k] = now; AUTO.wait = 0; AUTO.cast = ms; };
  const rest = [0, 1, 2].filter(i => p.spells[i] && !(p.cds[i] > 0));
  if (p.transcend > 0) {
    if ((p.layeredT || 0) <= 0) {
      if (layeredPicks(p).length) { face(); out.layer = true; did('mix', 900); return; }
      if (!AUTO.mixAt) AUTO.mixAt = now; const all = p.spells.filter(Boolean).length;
      if (rest.length && (rest.length === all || now - AUTO.mixAt > 2500 || p.transcend < 2500)) { AUTO.mixAt = 0; p.selReq = [0, 1, 2].map(i => rest.includes(i)); AUTO.cast = 250; return; }
    }
  } else AUTO.mixAt = 0;
  const L = [], c = typeof lvCard === 'function' ? lvCard(pr) : null, lv = c && cardSpell(c);
  if (lv && now >= LV.readyAt) L.push({ k: 'lv', mp: lv.mp, go: () => { face(); lvCast(g, w, p); } });
  if (!(p.transcend > 0)) {
    for (const i of rest) L.push({ k: 's' + i, mp: p.spells[i].mp, go: () => { face(); out.spell = [i === 0, i === 1, i === 2]; } });
    if (unlocked(pr, 'layer') && (kiPicked(pr) ? (p.chi || 0) >= CHI.need && !(p.chiT > 0) && !(p.kiCharge > 0) : !((p.layerCd || 0) > 0))) L.push({ k: 'layer', mp: 0, go: () => { out.layer = true; } });
  }
  const can = q => p.mp >= Math.min(p.maxMp, q.mp + (q.mp ? p.maxMp * 0.1 : 0)); L.sort((a, b) => (U[a.k] || 0) - (U[b.k] || 0));
  let q = L[0]; if (!q) return; if (!can(q)) { if (!AUTO.wait) AUTO.wait = now; if (now - AUTO.wait < AUTO.save) return; q = L.find(can); if (!q) return; }
  q.go(); did(q.k, 900);
}
function autoInput(g, w, p, inp, dt) {
  // (your own hands first: any step, blow or card of yours plays as it is)
  if (inp.mx || inp.my || inp.atk || inp.fusion || inp.layer || inp.block || (inp.spell && inp.spell.some(Boolean))) return inp;
  if (performance.now() - STAY.at > AUTO.idle) { autoSet(g, false, 'AUTO is resting: five minutes with nobody at the keys'); return inp; }
  AUTO.pot -= dt; AUTO.cast -= dt; if (p.hp < p.maxHp * AUTO.low && AUTO.pot <= 0) { AUTO.pot = 4000; const q = quickPotion(g.profile); if (q) useBeltEntry(g, q); else if (p.hp < p.maxHp * 0.2) { autoSet(g, false, 'AUTO stopped: you are hurt and out of potions'); return inp; } }
  const C = CLASSES[g.profile.cls] || {}, far = C.style === 'mage' || C.style === 'bow' ? 95 : 26, foe = autoFoe(w, p), loot = autoLoot(w, p), fd = foe ? Math.hypot(foe.x - p.x, foe.y - p.y) : 1e9, out = { ...inp, spell: [false, false, false] };
  const T0 = loot && fd > 70 ? loot : foe; if (!AUTO.R) autoSet(g, true); if (!T0) { const q = p.state === 'free' ? autoRoam(w, p, dt) : null; if (q) { out.mx = q.x; out.my = q.y; } return out; }
  const dx = T0.x - p.x, dy = T0.y - p.y, d = Math.hypot(dx, dy);
  autoReach(T0, d, T0 === foe ? far + 14 : 12, dt);
  if (T0 !== foe || d > far || Math.abs(dy) > (far > 50 ? 40 : 16)) { const q = d > 40 ? invPathDir(w, p, T0, AUTO.D) : { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }; out.mx = q.x; out.my = q.y; }
  if (T0 === foe && d < far + 8) { p.dir = dirTo(dx, dy); out.atk = Math.floor(performance.now() / 90) % 2 === 0; }
  if (foe && fd < 130 && AUTO.cast <= 0) autoCast(g, w, p, foe, out);
  return out;
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const g = window.GAME; if (!AUTO.on || !g || w !== g.world || !autoOk(g)) return base(w, dt, inputFor); return base(w, dt, a => (a === w.player && a.duelLive !== true ? autoInput(g, w, a, inputFor(a) || NO_INPUT, dt) : inputFor(a))); }; }
function autoDraw(g, now) { const B = AUTO.box, on = AUTO.on; rgPlate(B.x, B.y, B.w, B.h, on ? '#8fffb0' : 'rgba(232,190,100,0.75)', on ? '#1c6a3a' : '#3a2a1c', on ? '#0e3a20' : '#1a120a'); text('⚔ AUTO', B.x + B.w / 2, B.y + 9, '#ffffff', 8); text(on ? 'ON' : TOUCH.on ? 'OFF' : 'OFF [;]', B.x + B.w / 2, B.y + 18, on ? '#b8ffd0' : '#e8d8b8', 7); }
const autoShown = g => !!(g && autoOpen(g) && g.scene === 'world' && !g.menu && g.world && tripOut(g) && !eveBare(g) && !(g.net && g.net.role === 'guest'));

// ==== R34: TRICKS. One in five common monsters of an area plays the area's trick of the day (none in some areas)
const TRICK = { chance: 0.2, minLv: 4, kinds: { hopper: ['Hopping', 'Hoppers leap at you. Step aside, then strike'], splitter: ['Splitting', 'Splitters break into two small ones when they fall'], popper: ['Popping', 'Poppers go off a moment after they fall. Step back!'], blinker: ['Blinking', 'Blinkers vanish when hurt and turn up behind you'] }, order: ['hopper', null, 'splitter', 'popper', null, 'blinker'] };
const trickOf = i => TRICK.order[(((i * 7 + jrnDay()) % TRICK.order.length) + TRICK.order.length) % TRICK.order.length];
function trickRoll(g, w, m) {
  if (m.trick !== undefined) return m.trick; m.trick = null; const i = regionIndexAt(m.x);
  if ((g.profile.lv || 1) < TRICK.minLv || m.boss || m.ally || m.pet || m.miniBoss || m.guardian || m.eve || m.shiny || m.giant || m.elite || m.horde || m.hunter || m.animalBody || m.dummy || m.netOf || m.foeRole || m.fcRoll || m.bsTag || inTown(m.x) || i < 0) return null;
  const k = trickOf(i); if (k && Math.random() < TRICK.chance) { m.trick = k; m.label = `${TRICK.kinds[k][0]} ${(SPECIES[m.sp] || {}).name || 'Monster'}`; } return m.trick;
}
{ const base = monsterAI; monsterAI = (world, m, dt) => {
  const g = window.GAME; if (g && g.world === world && world.overworld && !world.interior && !stayGuest(g)) {
    const k = trickRoll(g, world, m), p = world.player;
    if (k && p && !p.dead) { const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < 150 && !(g.profile.trickSeen || {})[k] && !p.duelLive) { (g.profile.trickSeen = g.profile.trickSeen || {})[k] = 1; g.toast(TRICK.kinds[k][1], '#ffd0a0'); }
      if (k === 'hopper') {
        if (m.hop) { m.hop.t += dt; const H = m.hop, q = Math.min(1, (H.t - 420) / 480); if (H.t < 420) { m.vx = m.vy = 0; return; } const x = H.x0 + (H.x1 - H.x0) * q, y = H.y0 + (H.y1 - H.y0) * q; if (!world.blocked(x, y, m)) { m.x = x; m.y = y; } m.z = Math.sin(q * Math.PI) * 34; if (q >= 1) { m.z = 0; m.hop = null; m.hopT = rand(3200, 5200); world.rings.push({ x: m.x, y: m.y, r: 24, t: 0, col: '#ffb070' }); if (Math.hypot(p.x - m.x, (p.y - m.y) * 1.3) < 24 && !(p.z > 6)) dealDamage(world, m, p, { base: m.atk * 1.2, push: 60 }); } return; }
        m.hopT = (m.hopT == null ? rand(800, 2600) : m.hopT) - dt; if (m.hopT <= 0 && d > 34 && d < 120 && m.state === 'free' && !(m.stun > 0)) { m.hop = { t: 0, x0: m.x, y0: m.y, x1: p.x, y1: p.y }; world.rings.push({ x: p.x, y: p.y, r: 24, t: -200, col: '#ff7050' }); return; }
      }
      if (k === 'blinker') { m.blT = (m.blT || 0) - dt; if (m.blHp == null) m.blHp = m.hp; if (m.hp < m.blHp - m.maxHp * 0.2 && m.blT <= 0 && m.state !== 'air' && m.hp > 0) { const v = DV[p.dir] || [0, 1], q = findOpen(world, p.x - v[0] * 34, p.y - v[1] * 30); world.rings.push({ x: m.x, y: m.y, r: 16, t: 0, col: '#c8a0ff' }, { x: q.x, y: q.y, r: 16, t: 0, col: '#c8a0ff' }); m.x = q.x; m.y = q.y; m.blT = 3500; m.stun = Math.max(m.stun || 0, 350); } m.blHp = Math.min(m.blHp, m.hp); }
    } }
  return base(world, m, dt);
}; }
function trickKill(g, w, m) {
  if (m.trick === 'splitter') for (const s of [-1, 1]) { const q = findOpen(w, m.x + s * 14, m.y + 2), c = makeMonster(m.sp, m.tier || 0, q.x, q.y); Object.assign(c, { region: m.region, area: m.area, home: { x: q.x, y: q.y }, trick: null, foeRole: null, fcRoll: false, scale: (m.scale || 1) * 0.65, label: `Small ${(SPECIES[m.sp] || {}).name || ''}`, invuln: 350, noDrop: true }); c.maxHp = c.hp = Math.max(1, Math.round(c.maxHp * 0.3)); c.atk *= 0.5; w.actors.push(c); w.rings.push({ x: q.x, y: q.y, r: 12, t: 0, col: '#a8f0b0' }); }
  if (m.trick === 'popper') { const x = m.x, y = m.y, atk = m.atk, R = 42; for (let i = 0; i < 3; i++) w.rings.push({ x, y, r: R, t: -i * 280, col: i === 2 ? '#ff4030' : '#ffb040' }); w.timers.push({ t: 900, fn: () => { const p = w.player; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; w.particles.push({ x, y: y - 6, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 30, t: 0, life: 420, col: i % 2 ? '#ffb040' : '#ff5030' }); } w.shake = Math.max(w.shake || 0, 2); if (p && !p.dead && Math.hypot(p.x - x, (p.y - y) * 1.3) < R) dealDamage(w, m, p, { base: atk * 1.5, push: 90 }); } }); }
}

// ==== R40: THE POCKET DUNGEON, on the Survival Rift's world (rifts.js) like the Tower, with w.rift.pocket set
const PKT = { ms: 300000, rooms: 3, each: 7, prizes: 3, col: '#9fe8ff', tint: '#2a5a7a' };
const pktDay = pr => { const J = jrnRec(pr); J.pkt = J.pkt || 0; return J; };
function enterPocket(g) {
  const pr = g.profile, outside = g.world; if (!outside || g.scene !== 'world' || !outside.overworld || netShared(g) || !outside.player || outside.player.dead || outside.player.duelLive) { g.toast(g.net ? 'The pocket dungeon is for one hunter alone' : 'Step outside first', '#ffb0a0'); return false; }
  if (outside.interior) { g.toast('Step outside first', '#ffb0a0'); return false; }
  const p = outside.player, z = clamp((pr.daily && pr.daily.zone) || 0, 0, ZONES.length - 1), L = REGIONS.filter(r => r.zone === z && r.map !== 'z3m' && regMap(r) && regMap(r).spawn), R = L[Math.floor(Math.random() * L.length)] || REGIONS.find(r => r.zone === 0), M = regMap(R), w = mapWorld(R.map), from = { x: p.x, y: p.y }, [sx, sy] = M.spawn;
  if (p.driving) { p.driving = g.vehOn = null; } w.rift = { pocket: true, zone: z, t: PKT.ms, room: 0, left: 0, spawnT: 0, gap: 900, kills: 0 }; w.name = 'Pocket Dungeon'; w.bg = tintCanvas(w.bg, PKT.tint);
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = from; w.onKill = m => { onMonsterKill(g, w, m); w.rift.kills++; }; w.onPlayerDown = () => { g.toast('The pocket dungeon folds up and drops you outside', '#ff8a8a'); w.leaveT = 1600; w.rift.failed = true; if (!netShared(g)) g.eveRetry = { name: 'the pocket dungeon', again: () => enterPocket(g), at: performance.now() }; };
  g.outside = outside; g.world = w; w.flash = { t: 0, dur: 700, col: PKT.col }; g.toast('POCKET DUNGEON: three rooms and a boss, five minutes', PKT.col); return true;
}
function pktSpawn(w, boss) {
  const p = w.player, Rf = w.rift, Z = ZONES[Rf.zone], M = w.map, slot = (Rf.slot = (Rf.slot || 0) + 1), pool = Z.mobs.filter(id => D.monsters[id]);
  for (let k = 0; k < 60; k++) { const a = k < 6 ? slot * 2.4 + k * 0.3 : Math.random() * 6.283, d = rand(90, 165), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const m = makeMonster(boss ? pool.slice().sort((q, r) => SPECIES[r].hp - SPECIES[q].hp)[0] : pick(pool), Math.min(9, Z.ranks[0] + (boss ? 2 : Rf.room > 1 ? 1 : 0)), x, y); Object.assign(m, { home: { x, y }, aggro: true, trick: null, dir: dirTo(p.x - x, p.y - y) });
    if (boss) { Object.assign(m, { boss: true, heavy: true, scale: 1.8, label: 'Keeper of the Pocket' }); m.maxHp = m.hp = Math.round(m.maxHp * 7); giveWildKit(m); } w.actors.push(m); w.rings.push({ x, y, r: boss ? 40 : 14, t: 0, col: PKT.col }); return m; }
  return null;
}
function pktTick(g, w, dt) {
  const Rf = w.rift; if (Rf.failed || Rf.done) return; const alive = w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length; Rf.t -= dt; if (Rf.t <= 0) { Rf.failed = true; w.leaveT = 1200; g.toast('Time is up. The pocket dungeon closes', '#ff8a8a'); return; }
  if (Rf.gap > 0) { Rf.gap -= dt; if (Rf.gap > 0 || g.menu) { if (Rf.gap <= 0) Rf.gap = 1; return; } if (Rf.power) { Rf.power = false; Rf.gap = 700; tripGive(g, true); return; } Rf.room++; Rf.left = Rf.room > PKT.rooms ? 1 : PKT.each; Rf.spawnT = 0; floatText(w, w.player.x, w.player.y - 58, Rf.room > PKT.rooms ? 'THE KEEPER' : `ROOM ${Rf.room} OF ${PKT.rooms}`, PKT.col, 12); return; }
  if (Rf.left > 0) { if ((Rf.spawnT -= dt) <= 0) { Rf.spawnT = 220; if (pktSpawn(w, Rf.room > PKT.rooms)) Rf.left--; } return; } if (alive) return;
  if (Rf.room > PKT.rooms) { Rf.done = true; pktPrize(g, w); w.leaveT = 3200; return; } const p = w.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.4); Rf.gap = 900; Rf.power = tripOf(g).L.length <= TRIP_POWERS.length - 3;
}
function pktPrize(g, w) {
  const pr = g.profile, Rf = w.rift, Z = ZONES[Rf.zone], J = pktDay(pr), full = J.pkt < PKT.prizes, quick = Rf.t > PKT.ms - 180000, used = PKT.ms - Rf.t; J.pkt++; for (const d of w.drops) if (['card', 'gear', 'goods', 'item'].includes(d.kind)) g.pickup(d); w.drops = [];
  const gold = 400 * (Rf.zone + 1) + (pr.lv || 1) * 10; pr.gold = (pr.gold || 0) + gold; g.gainExp(killExp(Z.ranks[1]) * 8); const got = [`+${gold} G`];
  if (full) { const c = rwCard(Z.mobs.filter(id => D.monsters[id]), Math.min(9, Z.ranks[1] + (quick ? 2 : 1))); g.pickup({ kind: 'card', item: c, force: true }); pr.coins = (pr.coins || 0) + 3; got.push('+3 coins', `${cardName(c)} (${RANKS[c.tier]})`); }
  const best = !pr.pktBest || used < pr.pktBest; if (best) pr.pktBest = Math.round(used); const mm = Math.floor(used / 60000), ss = Math.floor(used / 1000) % 60;
  g.goalCard = { at: performance.now(), head: 'POCKET DUNGEON CLEARED', title: `${mm}:${String(ss).padStart(2, '0')}${best ? ' · your best time' : ''}`, show: 5200, calmExempt: true, lines: [got.join(' · '), full ? (quick ? 'Under three minutes: the card is a rank better' : `${Math.max(0, PKT.prizes - J.pkt)} more full prizes today`) : 'Full prizes are back tomorrow'] }; try { fgoalChime(JRN.notes); } catch (e) {} g.save();
}
{ const base = updateRift; updateRift = (game, w, dt) => { if (!w.rift || !w.rift.pocket) return base(game, w, dt); w.actors = w.actors.filter(a => !a.remove); pktTick(game, w, dt); collectDrops(game, w, dt); updateProps(w, dt); if (w.leaveT != null) { w.leaveT -= dt; if (w.leaveT <= 0) exitRift(game); } }; }
{ const base = drawRiftOverlay; drawRiftOverlay = (w, now) => { if (!w.rift || !w.rift.pocket) return base(w, now); const Rf = w.rift, t = Math.max(0, Rf.t), x = VW / 2, n = Rf.left + w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length; rgPlate(x - 76, 7, 152, 36, PKT.col, '#1c3a4c', '#0c1a24'); text(Rf.done ? 'CLEARED!' : Rf.room > PKT.rooms ? 'THE KEEPER' : `ROOM ${Math.max(1, Rf.room)} OF ${PKT.rooms}`, x, 16, '#d8f4ff', 8); text(`${Math.floor(t / 60000)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}`, x, 31, t < 30000 ? '#ff9a8a' : '#ffffff', 13); text(`${n} left`, x + 68, 33, '#d8f4ff', 7.5, 'right'); }; }
// (its own clock stands where the day's clock and the event line are)
const inPocket = () => { const g = window.GAME; return !!(g && g.world && g.world.rift && g.world.rift.pocket); };
{ const base = drawClock; drawClock = (...a) => (inPocket() ? undefined : base(...a)); }
{ const base = gevHud; gevHud = (...a) => (inPocket() ? undefined : base(...a)); }
huntPause('pocket', 'POCKET DUNGEON', 'Five minutes: three rooms, a boss, a sure card', PKT.col, 'wish', g => { const n = pktDay(g.profile).pkt, b = g.profile.pktBest; zAsk({ title: 'POCKET DUNGEON', name: 'Three rooms and a boss in five minutes', lines: [n < PKT.prizes ? `Full prizes left today: ${PKT.prizes - n}` : 'Full prizes are back tomorrow. Gold and EXP still pay', b ? `Your best time: ${Math.floor(b / 60000)}:${String(Math.floor(b / 1000) % 60).padStart(2, '0')}` : 'Under three minutes makes the card a rank better'], yes: 'ENTER', no: 'LATER', col: PKT.col, onYes: () => enterPocket(g) }); });

// ==== R43: MASTERY. Casts are counted by the card's kind, so fusing, ranking up or selling one never loses it
const MAST = { at: [15, 40, 90, 170, 300, 480, 720, 1050, 1500, 2100], k: 0.02, col: '#ffb8e8' };
const mastLv = n => { let l = 0; while (l < MAST.at.length && n >= MAST.at[l]) l++; return l; };
const mastOf = (pr, sp) => mastLv(((pr && pr.cardUse) || {})[sp] || 0);
{ const base = castSpell; castSpell = (world, a, sp, ...r) => { const g = window.GAME, pr = g && g.profile, mine = pr && g.world === world && a === world.player && a.castSlot != null && sp && sp.sp && !sp.loan && !world.train; const out = base(world, a, sp, ...r);
  if (mine) { const U = pr.cardUse = pr.cardUse || {}, l0 = mastLv(U[sp.sp] || 0); U[sp.sp] = (U[sp.sp] || 0) + 1; const l1 = mastLv(U[sp.sp]); if (l1 > l0) { g.toast(`${(SPECIES[sp.sp] || {}).name || 'Your card'}: mastery ${l1} · +${Math.round(l1 * MAST.k * 100)}% power`, MAST.col); try { fgoalChime([784, 988]); } catch (e) {} } } return out; }; }
{ const base = spellMult; spellMult = (a, sp, ...r) => { const m = base(a, sp, ...r), g = window.GAME; return g && g.world && a === g.world.player && sp && sp.sp ? m * (1 + mastOf(g.profile, sp.sp) * MAST.k) : m; }; }
{ const base = drawCardPopup; drawCardPopup = (game, m, c, now) => { const r = base(game, m, c, now); try { if (c && !c.fusion && !c.hl && SPECIES[c.sp] && SPECIES[c.sp].spell) { const n = (game.profile.cardUse || {})[c.sp] || 0, l = mastLv(n), nx = MAST.at[l], s = `Mastery ${l}${l ? ` · +${Math.round(l * MAST.k * 100)}% power` : ''}${nx ? ` · ${n}/${nx} casts` : ' · the most there is'}`, W = textW(s, 8) + 18, x = POP.x + POP.W / 2, y = POP.y + POP.H + 10; ctx.fillStyle = 'rgba(12,8,20,0.9)'; rrect(ctx, x - W / 2, y - 8, W, 16, 5); ctx.fill(); ctx.strokeStyle = MAST.col; ctx.lineWidth = 0.8; ctx.stroke(); text(s, x, y + 0.5, '#ffffff', 8); } } catch (e) {} return r; }; }

// ==== R45: THE STICKER ALBUM. Every kind of card you have ever held; a page for each land, then the Arcana. Ten stickers, one prize
const ALB = { per: 12, col: '#ffe08a' };
const albPages = () => { if (ALB.P) return ALB.P; const P = [], used = new Set(); for (let z = 0; z < ZONES.length; z++) { const L = setMobs(z).filter(s => !used.has(s) && SPECIES[s]); L.forEach(s => used.add(s)); for (let i = 0; i < L.length; i += ALB.per) P.push({ name: ZONES[z].name, L: L.slice(i, i + ALB.per) }); } for (let i = 0, n = 1; i < ARCANA_CARDS.length; i += ALB.per, n++) P.push({ name: `Arcana ${n}`, L: ARCANA_CARDS.slice(i, i + ALB.per) }); return (ALB.P = P); };
const albAll = () => albPages().reduce((s, P) => s + P.L.length, 0), albHave = pr => { const A = pr.album || {}; let n = 0; for (const P of albPages()) for (const s of P.L) if (A[s]) n++; return n; };
function albScan(g, quiet) { const pr = g.profile, A = pr.album = pr.album || {}, all = new Set(albPages().flatMap(P => P.L)), fresh = []; for (const s of setOwned(pr)) if (all.has(s) && !A[s]) { A[s] = 1; fresh.push(s); } if (!fresh.length) return; pr.albNew = [...(pr.albNew || []), ...fresh].slice(-24); const n = albHave(pr); if (pr.albPaid == null) { pr.albPaid = 0; } const due = Math.floor(n / 10) - pr.albPaid; if (due > 0 && !quiet) g.toast(`Sticker album: ${n} stickers · a prize waits (pause menu)`, ALB.col); }
const albumMenu = () => ({ type: 'album', page: 0, t: 0 }), ALB_PRIZE = { x: VW / 2 - 90, y: 300, w: 180, h: 22 }, ALB_PG = d => ({ x: d < 0 ? 44 : VW - 88, y: 300, w: 44, h: 22 });
MAIN_MENU_UPDATE.album = (g, m, dt) => { m.t += dt; if (m.t < 200) return; const k = navInput(), n = albPages().length, pr = g.profile, due = Math.floor(albHave(pr) / 10) - (pr.albPaid || 0); if (k.back) { pr.albNew = []; g.closeMenu(); return; }
  if (k.l) m.page = (m.page + n - 1) % n; if (k.r) m.page = (m.page + 1) % n; for (const d of [-1, 1]) { const B = ALB_PG(d); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; m.page = (m.page + n + d) % n; } }
  if (due > 0 && (k.ok || clicked(ALB_PRIZE.x, ALB_PRIZE.y, ALB_PRIZE.w, ALB_PRIZE.h))) { mouse.click = false; pr.albPaid = (pr.albPaid || 0) + 1; const lv = pr.albPaid; pr.coins = (pr.coins || 0) + 5; pr.gold = (pr.gold || 0) + 500 * lv; g.toast(`Prize ${lv}: +5 summon coins · +${(500 * lv).toLocaleString()} G`, ALB.col); try { fgoalChime(JRN.notes); } catch (e) {} g.save(); } };
MAIN_MENU_DRAW.album = (g, m, now) => { const pr = g.profile, A = pr.album || {}, P = albPages()[m.page], have = albHave(pr), due = Math.floor(have / 10) - (pr.albPaid || 0), got = P.L.filter(s => A[s]).length; ctx.fillStyle = 'rgba(16,10,6,0.95)'; ctx.fillRect(0, 0, VW, VH); goldTitle('STICKER ALBUM', VW / 2, 22, 15, now); text(`${P.name} · ${got} of ${P.L.length}`, VW / 2, 42, '#ffffff', 9); text(`${have} of ${albAll()} stickers`, VW - 44, 22, '#ffe9a8', 8, 'right'); text(`Page ${m.page + 1} of ${albPages().length}`, 44, 22, '#ffe9a8', 8, 'left');
  P.L.forEach((s, i) => { const B = { x: 44 + (i % 6) * 93, y: 56 + Math.floor(i / 6) * 118, w: 87, h: 112 }, on = !!A[s], nu = on && (pr.albNew || []).includes(s); ctx.fillStyle = on ? '#7a5230' : 'rgba(255,240,210,0.07)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.strokeStyle = on ? '#ffe0a0' : 'rgba(255,240,210,0.35)'; ctx.lineWidth = 1; if (!on) ctx.setLineDash([4, 3]); rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke(); ctx.setLineDash([]); if (on) { ctx.fillStyle = '#f4ead0'; rrect(ctx, B.x + 6, B.y + 6, B.w - 12, 74, 4); ctx.fill(); }
    ctx.save(); if (!on) { ctx.filter = 'brightness(0)'; ctx.globalAlpha = 0.45; } monsterPreview(s, B.x + 12, B.y + 10, B.w - 24, 66, 0, now, 'idle', 2); ctx.restore(); const nm = on ? SPECIES[s].name : '?'; text(nm, B.x + B.w / 2, B.y + 96, '#ffffff', fitSize(nm, B.w - 8, 8.5, 7)); if (nu) text('NEW', B.x + B.w - 8, B.y + 13, '#ffd23f', 8, 'right'); });
  for (const d of [-1, 1]) popupButton({ ...ALB_PG(d), label: d < 0 ? '◀' : '▶', col: '#ffd27a' }, now); popupButton({ ...ALB_PRIZE, label: due > 0 ? `TAKE PRIZE  (${due})` : `Next prize at ${((pr.albPaid || 0) + 1) * 10} stickers`, primary: due > 0, col: due > 0 ? '#ffd27a' : '#c9c1a8' }, now); };
huntPause('album', 'STICKER ALBUM', 'Every card you ever held, and prizes', ALB.col, 'pocket', g => { albScan(g, true); g.openMenu(albumMenu()); });

// ==== R42: ON LOAN. pr.tonight.loan = { sp, ms }: it takes Q's place for ten minutes in the world; your own card comes back by itself
const LOAN = { from: 600000, ms: 600000, col: '#c8f0ff' };
const loanOf = pr => { const J = jrnRec(pr); return J.loan && J.loan.ms > 0 ? J.loan : null; }, loanDue = pr => { const J = jrnRec(pr); return J.ms >= LOAN.from && !J.loan; };
function loanAsk(g) { const own = setOwned(g.profile), L = shuffled3(ARCANA_CARDS.filter(s => SPECIES[s] && SPECIES[s].spell && !SPECIES[s].spell.sup && !own.has(s))).map(sp => { const s = cardSpell(makeCard(sp, 9)); return { sp, name: SPECIES[sp].name, d: SPECIES[sp].spell.short || `${ELEMENTS[s.el].name} · ${ARCH[s.arch] ? ARCH[s.arch].name : 'Arcana'}`, col: LOAN.col, pay: 'SSS+ for 10 minutes' }; }); if (L.length === 3) g.openMenu(pick3Menu('loan', L)); else { jrnRec(g.profile).loan = { sp: ARCANA_CARDS[0], ms: 0 }; g.toast('You own every card she could lend you', LOAN.col); } }
function loanTick(g, dt) { const pr = g.profile, Q = loanOf(pr), p = g.world.player; if (!Q) { if (p.spells && p.spells[0] && p.spells[0].loan) g.refreshPlayer(); return; } if (!p.spells || g.world.train) return; if (!p.spells[0] || p.spells[0].loan !== Q.sp) { const s = cardSpell(makeCard(Q.sp, 9)); s.loan = Q.sp; p.spells = [s, p.spells[1], p.spells[2]]; } if (tripOut(g)) { Q.ms -= dt; if (Q.ms <= 0) { Q.ms = 0; g.refreshPlayer(); g.toast(`${SPECIES[Q.sp].name} goes back to the goddess. Wish for it, and it may come to stay`, LOAN.col); g.save(); } } }

// ==== the lines, taps and ticks
function huntPill(g) { const pr = g.profile, Q = loanOf(pr); if (Q) return [`On loan: ${SPECIES[Q.sp].name} ${Math.floor(Q.ms / 60000)}:${String(Math.floor(Q.ms / 1000) % 60).padStart(2, '0')}`, LOAN.col]; return loanDue(pr) ? ['✦ Borrow an SSS+ card', LOAN.col] : null; }
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => { const r = base(game, now); try { if (autoShown(game)) autoDraw(game, now); } catch (e) {} return r; }; }
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (m && m.trick && !m.ally && !stayGuest(game)) trickKill(game, w, m); } catch (e) { console.warn('trick', e); } return out; }; }
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { const out = base.call(this, d, ...r); try { if (d && d.kind === 'card' && this.profile) albScan(this); } catch (e) {} return out; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world' && g.world && g.world.player) {
    if (AUTO.on && !autoOpen(g)) autoSet(g, false); if (autoShown(g) && !g.profile.autoSaid) { g.profile.autoSaid = 1; g.toast('AUTO is open: your hero can hunt by itself now', '#a8f0b0'); g.save(); }
    if (autoShown(g)) { const B = AUTO.box; if (clicked(B.x, B.y, B.w, B.h) || hit('Semicolon')) { mouse.click = false; autoSet(g, !AUTO.on, AUTO.on ? 'AUTO off' : 'AUTO on: your hero hunts. Move to take over'); } } else if (AUTO.on && !g.menu && !tripOut(g)) autoSet(g, false, 'AUTO off: you are home');
    if (!stayGuest(g)) loanTick(g, dt); const R = TRIP.loan; if (R && !g.menu && performance.now() - TRIP.at < 250 && clicked(R.x, R.y, R.w, R.h) && loanDue(g.profile)) { mouse.click = false; loanAsk(g); }
  } } catch (e) { if (!huntPill.warned) { huntPill.warned = true; console.warn('hunt', e); } }
  return uw(dt); }; }

;
// ==== js/cozy.js ====
'use strict';
// COZY (2026-12-26, the 30 minute list, part 4: "Cozy and story"). After js/hunt.js.
//   R51 HEARTS        townsfolk warm to you: a chat a day, a favour done. Five hearts each, a small gift at every one (pr.hearts)
//   R54 NIGHT MARKET  a lantern stall in Hearthvale after dark, five rare things, new ones every night (pr.nmkt)
//   R49 MEALS         a cooked meal lasts half an hour   ·  R18 a new hero's first crop is ripe in three minutes
//   R80 TOMORROW      the goodnight card says what will be ripe   ·  R17 pick your walls' colour on the first night home
//   R16 A SPIN        two minutes at the wheel of the pickup, once, before you own it
for (const k in MEAL_FX) if (MEAL_FX[k].slot === 'meal' && MEAL_FX[k].dur < 1800000) MEAL_FX[k].dur = 1800000;

// ==== R51: hearts. pr.hearts = { label: { n, day } }; n counts days talked (1) and favours done (3)
const HRT = { at: [2, 5, 10, 18, 30], col: '#ff8fb0', pix: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  lines: [['You came by again. I was hoping you would.', 'There you are. The day is better already.', 'Sit a while, if the road can wait.'],
    ['I kept the good chair free for you.', 'I told my sister about you. Only the nice parts.', 'You always listen. Not many do.'],
    ['When I was small I wanted to see the snow in Frostmere. I still do.', 'I leave a candle in the window when you are out late. Do not laugh.', 'My mother had a card like yours. She never told me where it came from.'],
    ['If you ever need a place to rest that is not yours, mine is open.', 'I used to count the days till the harvest. Now I count the days till you walk by.', 'You make this town feel bigger, and closer. I cannot explain it.'],
    ['Whatever is out there in the dark, come home from it. Please.', 'You are family now. That is all there is to it.', 'I do not worry about the seals any more. You have them.']] };
const hrtLv = n => { let l = 0; while (l < 5 && n >= HRT.at[l]) l++; return l; }, hrtOf = (pr, who) => ((pr.hearts || {})[who] || {}).n || 0;
const hrtFolk = a => !!(a && a.label && a.kind === 'npc' && (a.role === 'folk' || a.favour || ['gate', 'butcher', 'smith', 'food', 'general', 'gacha', 'cards', 'stylist', 'elder', 'folk'].includes(a.role)));
function hrtAdd(g, who, k) {
  const pr = g.profile, H = pr.hearts = pr.hearts || {}, E = H[who] = H[who] || { n: 0, day: 0 }, l0 = hrtLv(E.n); E.n += k; const l = hrtLv(E.n); if (l === l0) return false;
  const gold = 150 * l, coins = l >= 3 ? l - 1 : 0; pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + coins; let got = `+${gold} G${coins ? ` · +${coins} coins` : ''}`; if (l === 5) { const c = gachaRoll(); c.tier = Math.max(5, c.tier); g.pickup({ kind: 'card', item: c, force: true }); got += ` · ${cardName(c)} (${RANKS[c.tier]})`; }
  g.toast(`♥ ${who}: ${l} of 5 hearts · ${got}`, HRT.col); try { fgoalChime(l === 5 ? [523, 659, 784, 1047] : [659, 784]); } catch (e) {} g.save(); return true;
}
{ const base = townInteract; townInteract = (g, w) => {
  const pr = g.profile, st = () => { const S = pr.favours && pr.favours.day === dayNo() ? pr.favours.who : {}; return Object.keys(S).filter(k => S[k] === 2); }, d0 = st(), p = w.player; let a = null, bd = 30; for (const q of w.actors) if (q.role && !q.away) { const d = dist(q, p); if (d < bd) { bd = d; a = q; } }
  if (a && a.role === 'nightmkt') { nmktOpen(g); return true; }
  const r = base(g, w); if (!r || !a || !hrtFolk(a) || stayGuest(g)) return r; const H = pr.hearts = pr.hearts || {}, E = H[a.label] = H[a.label] || { n: 0, day: 0 }, fav = st().some(k => !d0.includes(k)), l = hrtLv(E.n), m = g.menu;
  if (m && m.type === 'dialog') { m.hearts = a.label; if (l && !fav && a.role === 'folk' && m.line === a.line && !String(a.line || '').includes('(') && Math.random() < 0.75) m.line = HRT.lines[l - 1][Math.abs(hashStr(`${a.label}${jrnDay()}`)) % 3]; }
  if (fav) hrtAdd(g, a.label, 3); else if (E.day !== jrnDay()) { E.day = jrnDay(); hrtAdd(g, a.label, 1); } return r;
}; }
function hrtDraw(x, y, on, s = 1.5) { HRT.pix.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') { ctx.fillStyle = on ? (j < 2 && (i === 1 || i === 2) ? '#ffd8e4' : '#ff5a86') : 'rgba(20,10,20,0.75)'; ctx.fillRect(x + i * s, y + j * s, s, s); } }); }
{ const base = drawDialog; drawDialog = (g, m, now, ...r) => { const out = base(g, m, now, ...r); if (m.hearts) { const n = hrtOf(g.profile, m.hearts), l = hrtLv(n), W = 5 * 14 + 12, x = VW - 46 - W, y = 224; ctx.fillStyle = 'rgba(12,8,20,0.88)'; rrect(ctx, x, y, W, 17, 5); ctx.fill(); ctx.strokeStyle = HRT.col; ctx.lineWidth = 0.8; ctx.stroke(); for (let i = 0; i < 5; i++) hrtDraw(x + 8 + i * 14, y + 4, i < l); } return out; }; }

// ==== R54: the night market
const NMK = { col: '#ffb870', at: [-120, 20], npc: '118' };
const nmkNight = pr => (pr.day || 0);
function nmktStock(pr) {
  const n = nmkNight(pr); if (pr.nmkt && pr.nmkt.n === n) return pr.nmkt; const lv = pr.lv || 1, up = Math.min(2, Math.floor(lv / 35)), own = setOwned(pr), P = v => Math.max(500, Math.round(v / 100) * 100), pool = SPECIES_IDS.filter(s => SPECIES[s] && !own.has(s)), c = makeCard(pick(pool.length ? pool : SPECIES_IDS), 4 + up), a = makeCard(pick(ARCANA_CARDS), 4 + up), q = makeGear(pick(GEAR_SLOTS), Math.min(9, 3 + up + Math.floor(lv / 25)), pr.cls);
  return (pr.nmkt = { n, L: [{ kind: 'card', it: c, price: P(cardWorth(c) * 2.5) }, { kind: 'card', it: a, price: P(cardWorth(a) * 2.5) }, { kind: 'gear', it: q, price: P(gearPrice(q) * 1.3) }, { kind: 'item', id: 'seed_moonflower', name: ITEMS.seed_moonflower.name, sub: 'Blooms in three real days, very rare', price: 1500 }, { kind: 'coins', name: '5 Summon Coins', sub: 'Still warm from the lantern', price: P(2500 + lv * 60), id: 'coins' }] });
}
function nmktOpen(g) { const S = nmktStock(g.profile); g.openMenu({ type: 'swshop', S: { kind: 'night', title: 'THE NIGHT MARKET', sub: 'Five rare things, gone at dawn', shop: { L: S.L } }, cur: 0 }); }
{ const base = swBuy; swBuy = (g, m) => { const r = m.S.shop.L[m.cur]; if (!r || r.kind !== 'coins') return base(g, m); const pr = g.profile; if (r.sold) return; if ((pr.gold || 0) < r.price) { m.say = { s: `You need ${fmtG(r.price)}`, col: '#ff9a8a', at: performance.now() }; return; } pr.gold -= r.price; pr.coins = (pr.coins || 0) + 5; r.sold = true; swChime(); m.say = { s: 'A pleasure doing business', col: '#9fffd0', at: performance.now() }; g.save(); }; }
function nmktTick(g) {
  const w = g.world, night = nightK(g.profile) > 0.5, a = w.actors.find(q => q.nmkt); if (!w.overworld || w.interior) return; if (!night) { if (a) w.actors = w.actors.filter(q => q !== a); return; } if (a || !inTown(w.player.x) || w.player.x < TOWN_OX - 40) return;
  const s = findOpen(w, ALTAR_W.x + NMK.at[0], ALTAR_W.y + NMK.at[1]), n = baseActor('npc', 2, s.x, s.y); Object.assign(n, { npc: D.npcs[NMK.npc] ? NMK.npc : GRANDPA.npc, label: 'Night Market', role: 'nightmkt', nmkt: true, h: 26, dir: 2, home: { ...s }, ai: { t: 0, still: true } }); w.actors.push(n); if (g.nmkSaid !== nmkNight(g.profile)) { g.nmkSaid = nmkNight(g.profile); g.toast('Lanterns by the fountain: the Night Market is open', NMK.col); }
}
// its rug and two lanterns, in square pixels, with their light on the night
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items), a = w.overworld && w.actors.find(q => q.nmkt); if (a) { items.push({ y: a.y - 12, draw: () => { const x = Math.round(a.x), y = Math.round(a.y); for (const [i, c] of [[0, '#7a2a3a'], [1, '#a83a4a'], [2, '#7a2a3a']]) { ctx.fillStyle = c; ctx.fillRect(x - 24, y - 6 + i * 4, 48, 4); } ctx.fillStyle = '#e8be64'; for (let i = -24; i < 24; i += 4) { ctx.fillRect(x + i, y - 7, 2, 1); ctx.fillRect(x + i, y + 6, 2, 1); } } });
  for (const s of [-1, 1]) items.push({ y: a.y + 1, draw: () => { const x = Math.round(a.x + s * 21), y = Math.round(a.y), k = Math.floor(now / 160 + s) % 3; ctx.fillStyle = '#4a3020'; ctx.fillRect(x - 1, y - 26, 2, 28); ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 4, y - 28, 8, 2); ctx.fillRect(x - 4, y - 18, 8, 2); ctx.fillStyle = '#ffcf6a'; ctx.fillRect(x - 3, y - 26, 6, 8); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, y - 24 + (k > 1 ? 1 : 0), 2, 4); swGlow(w, x, y - 22, 46, NMK.col, 0.4); } }); } return r; }; }

// ==== R18: the first crop
function firstCrop(g) { const F = g.profile.firstDay; if (!F || F.crop) return; const L = farmOf(g.profile); for (const P of L || []) if (P && P.crop && CROPS[P.crop] && !CROPS[P.crop].long) { F.crop = 1; P.grown = Math.max(P.grown || 0, CROPS[P.crop].grow - 180000); g.toast('Your very first crop. Water it, and it is ripe in about three minutes', '#c8e8a0'); g.save(); return; } }
// ==== R80: what the farm will have ready
{ const base = cbkLines; cbkLines = (pr, g) => { const out = base(pr, g); try { const n = {}; for (const P of farmOf(pr) || []) if (P && P.crop && ITEMS[P.crop]) n[P.crop] = (n[P.crop] || 0) + 1; const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (k) out.splice(1, 0, [`❀ ${n[k] > 1 ? `${n[k]} plots of ${ITEMS[k].name.toLowerCase()}` : ITEMS[k].name} ripening on your farm`, '#c8e8a0']); } catch (e) {} return out; }; }
// ==== R17: the first night's colours: three plates, painted at once, changed any time in the house
function tintAsk(g) { const F = g.profile.firstDay; if (!F || F.v !== 2 || F.tint || F.step !== 'done' || F.gift10 || F.askName || !g.world.home || g.menu || g.levelFx || g.goalCard || !(g.profile.pulls > 0)) return; F.tint = 1; g.openMenu(pick3Menu('tint', [3, 1, 2].map(i => ({ i, name: HOME_TINTS[i].name, d: 'A soft tint for walls and floor. Change it any time', col: HOME_TINTS[i].col })))); }
function tintSet(g, Q) { homeOf(g.profile).tint = Q.i; const w = g.world; if (w && w.home) { const out = g.outside, p = w.player; g.world = out; g.outside = null; out.player = p; out.actors.push(...w.actors.filter(a => a === p || (a.ally && a.owner === p))); enterHome(g, null); } g.toast(`${Q.name} walls. It feels like yours now`, Q.col); g.save(); }
// ==== R16: a spin in the pickup
const SPIN = { ms: 120000, col: '#8fd8ff' };
const spinDue = g => { const pr = g.profile, F = pr.firstDay; return !!(F && F.step === 'done' && !F.spin && (pr.playMs || 0) > 540000 && !Object.values(garageOf(pr).owned).some(Boolean) && tripOut(g) && g.world.overworld && canDrive(g.world, g.world.player) && !g.world.player.driving && !g.net); };
function spinGo(g) { const p = g.world.player, G = garageOf(g.profile), id = VEHICLE_MODELS[0].id; g.profile.firstDay.spin = 1; G.owned[id] = true; G.cur = id; g.spin = { ms: SPIN.ms, id }; vehGetIn(g, g.world, p, { x: p.x, y: p.y, dir: 1 }); g.toast('Two minutes at the wheel. Off you go!', SPIN.col); }
function spinTick(g, dt) { const S = g.spin, p = g.world.player; if (!S) return; if (p.driving) S.ms -= dt; if (S.ms > 0 && p.driving) return; if (S.ms > 0 && !S.out) { S.out = 1; } p.driving = g.vehOn = null; g.vehPark = null; const G = garageOf(g.profile); delete G.owned[S.id]; if (G.cur === S.id) G.cur = null; g.spin = null; g.toast('The pickup rolls home. Yours at the Farm Board, VEHICLES tab', SPIN.col); g.save(); }
// (never saved as owned while it is only lent)
{ const base = GAME.save; GAME.save = function (...a) { const S = this.spin, G = S && this.profile && garageOf(this.profile); if (!S) return base.apply(this, a); const c = G.cur; delete G.owned[S.id]; G.cur = null; try { return base.apply(this, a); } finally { G.owned[S.id] = true; G.cur = c; } }; }
TRIP.more.push(g => (spinDue(g) ? { s: 'Try the pickup: 2 minutes', col: SPIN.col, tap: () => spinGo(g) } : g.spin ? { s: `Your spin: ${Math.floor(g.spin.ms / 60000)}:${String(Math.floor(g.spin.ms / 1000) % 60).padStart(2, '0')}`, col: SPIN.col } : null));
setInterval(() => { try { const g = window.GAME; if (g && g.profile && g.scene === 'world' && g.world && g.world.player && !stayGuest(g)) { nmktTick(g); firstCrop(g); tintAsk(g); } } catch (e) { if (!nmktTick.warned) { nmktTick.warned = true; console.warn('cozy', e); } } }, 900);
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; try { if (g && g.spin && g.world && g.world.player && !g.menu) spinTick(g, dt); } catch (e) {} return uw(dt); }; }

;
// ==== js/tales.js ====
'use strict';
// STORY (2026-12-26, the 30 minute list, part 4: "Cozy and story"). After js/cozy.js.
//   R56 the partner talks as you walk · R57 and R23 TALES: short quests in three parts (the partner's own wish, the Lantern Thief)
//   R58 KAEL, the rival hunter, who turns up at eight levels of yours for a duel nobody dies of
//   R55, R59 a small film when a chapter ends, with a last line that looks ahead · R60 an old stone hunt in each land: three carvings, one cache
const partnerLive = g => { const P = partnerOf(g.profile), a = P && !P.dead && g.world.actors.find(q => q.heroPartner && !q.dead); return a ? { P, a } : null; };

// ==== R56: what the partner says, a line every minute and a half of walking, never twice the same in a row
const PTALK = { every: 95000, t: 40000, last: '', any: ['Do you ever wonder who built these roads?', 'My boots are full of sand again.', 'If we find a cat, we are keeping it.', 'I counted the clouds. Eleven. One looked like you.', 'You hum when you walk. Did you know?', 'I like it out here. Do not tell anyone.', 'One day we should walk this road with no reason at all.', 'I packed bread. I ate the bread. Sorry.', 'Left foot, right foot. We are very good at this.', 'What will you do when all the seals are open?'],
  night: ['The stars look close tonight. Like you could pull one down.', 'Stay near me. The dark is honest, but it is still dark.', 'It is late. We could just sit a while, you know.', 'Listen. Even the monsters are quiet.'], hurt: ['You are bleeding. Slow down, please.', 'Drink something before the next one. For me.'], streak: ['Look at you. They are running away!', 'I have stopped counting. Have you?'],
  zone: [['The Fields smell of rain. I missed that.', 'My aunt says the slimes used to be bigger. She is a liar.'], ['These woods watch you back. Be polite.', 'Did that tree just move? No. No, it did not.'], ['Do not look down. I looked down.', 'If I fall, tell them I was flying.'], ['My breath is freezing into little words.', 'Nothing should live here. And yet, here we are.'], ['Even the shade is hot.', 'The sand sings at noon. Can you hear it?']] };
function ptalkTick(g, dt) {
  const L = partnerLive(g), w = g.world, p = w.player; if (!L) return; if (L.a.say && (L.a.say.t -= dt) <= 0) L.a.say = null; if (!tripOut(g) || !w.overworld || g.menu || p.dead || p.driving || p.duelLive) return; PTALK.t -= dt; if (PTALK.t > 0 || w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && Math.hypot(a.x - p.x, a.y - p.y) < 110)) return;
  PTALK.t = PTALK.every + Math.random() * 40000; const z = REGIONS[w.region] ? REGIONS[w.region].zone : -1, S = p.hp < p.maxHp * 0.4 ? PTALK.hurt : g.trip && g.trip.kills > 30 && Math.random() < 0.3 ? PTALK.streak : nightK(g.profile) > 0.6 && Math.random() < 0.5 ? PTALK.night : PTALK.zone[z] && Math.random() < 0.4 ? PTALK.zone[z] : PTALK.any; let s = pick(S); if (s === PTALK.last) s = pick(PTALK.any); PTALK.last = s; L.a.say = { s, t: 5200 };
}
// ==== R57, R23: TALES. pr.tale = { id, s, have }, pr.tales = { id: 1 } once told. One at a time; each part starts with a few words
const TALES = {
  lantern: { name: 'The Lantern Thief', col: '#ffcf6a', who: () => 'Grandpa', due: (g, pr) => (pr.playMs || 0) > 720000 && (pr.lv || 1) >= 4, steps: [
    { k: 'areas', need: 2, t: 'Follow the small footprints: walk through 2 areas', say: ['Every lantern on our road went out last night, one by one. Somebody small did it. There are footprints, going west.', 'Would you have a look? I do not like the dark as much as I used to.'] },
    { k: 'kills', need: 15, t: 'His pack bars the way: defeat 15 monsters', say: ['The footprints stop here, and a pack begins. Whoever took the lanterns has friends with teeth.'] },
    { k: 'boss', need: 1, t: 'Catch the Lantern Thief', boss: 'The Lantern Thief', say: ['There! A big one, with eleven lanterns round its neck, and it looks... happy?'] }], end: ['It was cold, that is all. It wanted the light.', 'I let it keep one. The rest hang on our road again. Go to bed, hunter. You did a kind thing.'], pay: { coins: 8, gold: 1200, tier: 5 } },
  partner: { name: 'A Small Wish', col: '#a8e0ff', who: g => (partnerOf(g.profile) || {}).name || 'Your partner', due: (g, pr) => (pr.playMs || 0) > 1800000 && (pr.lv || 1) >= 8 && !!partnerLive(g), steps: [
    { k: 'farm', need: 6, t: 'Gather for the picnic: farm, fish or gather 6 times', say: ['Can I ask you for something? Not a fight. A picnic.', 'I never had one. We would need something fresh. Farm, fish, anything that grows.'] },
    { k: 'areas', need: 3, t: 'Find a good spot: walk through 3 areas', say: ['Now a place with a view. We will know it when we see it.'] },
    { k: 'boss', need: 1, t: 'Something is sitting on the good spot', boss: 'The Uninvited Guest', say: ['That is the one. That is the spot. And that is a very large somebody sitting on it.'] }], end: ['We ate everything. We talked about nothing. It was perfect.', 'Whatever happens on this road, I had this. Thank you.'], pay: { coins: 10, gold: 2000, tier: 6, bond: 2 } } };
const taleNow = pr => (pr.tale && TALES[pr.tale.id] ? { T: TALES[pr.tale.id], S: TALES[pr.tale.id].steps[pr.tale.s], Q: pr.tale } : null);
function taleSay(g, T, L, then) { const m = dialogMenu(T.who(g), L[0], null); m.pages = L.slice(1); m.onDone = then; g.openMenu(m); }
function taleStart(g, id) { const T = TALES[id]; g.profile.tale = { id, s: 0, have: 0 }; taleSay(g, T, T.steps[0].say, () => g.toast(`★ ${T.name}: ${T.steps[0].t}`, T.col)); g.save(); }
function taleAdd(g, k, n = 1) { const X = taleNow(g.profile); if (!X || !X.S || X.S.k !== k || X.Q.ready) return; X.Q.have = Math.min(X.S.need, (X.Q.have || 0) + n); if (X.Q.have >= X.S.need) { X.Q.ready = 1; g.save(); } }
function taleNext(g) {
  const pr = g.profile, X = taleNow(pr); if (!X || !X.Q.ready) return; X.Q.ready = 0; X.Q.s++; X.Q.have = 0; X.Q.seen = null; X.Q.f = null; const N = X.T.steps[X.Q.s]; try { fgoalChime([659, 784]); } catch (e) {}
  if (N) { taleSay(g, X.T, N.say, () => g.toast(`★ ${X.T.name}: ${N.t}`, X.T.col)); g.save(); return; }
  const P = X.T.pay, c = gachaRoll(); c.tier = Math.max(c.tier, P.tier); pr.tale = null; (pr.tales = pr.tales || {})[X.Q.id] = 1; pr.coins = (pr.coins || 0) + P.coins; pr.gold = (pr.gold || 0) + P.gold; if (P.bond) { const Q = partnerOf(pr); if (Q && !Q.dead) for (let i = 0; i < P.bond; i++) partnerExp(g, Math.max(0, expNeed(Q.lv) - Q.xp)); }
  taleSay(g, X.T, X.T.end, () => { g.pickup({ kind: 'card', item: c, force: true }); g.goalCard = { at: performance.now(), head: 'THE END', title: X.T.name, show: 5200, calmExempt: true, lines: [`+${P.coins} coins · +${P.gold} G · ${cardName(c)} (${RANKS[c.tier]})${P.bond ? ` · your partner gains ${P.bond} levels` : ''}`] }; }); g.save();
}
function taleTick(g) {
  const pr = g.profile, w = g.world, calm = eveCalm(g) && !w.actors.some(a => a.eve && !a.dead); if (!pr.tale) { if (calm && EVE.quiet < performance.now()) for (const id in TALES) if (!(pr.tales || {})[id] && (!pr.firstDay || pr.firstDay.step === 'done') && TALES[id].due(g, pr)) { EVE.quiet = performance.now() + 60000; taleStart(g, id); return; } return; }
  const X = taleNow(pr); if (!X || !X.S) { pr.tale = null; return; } if (X.Q.ready) { if (calm) taleNext(g); return; }
  if (X.S.k === 'areas' && w.overworld && !w.interior && w.region != null && !inTown(w.player.x)) { const V = X.Q.seen = X.Q.seen || [w.region]; if (!V.includes(w.region)) { V.push(w.region); taleAdd(g, 'areas'); } }
  if (X.S.k === 'farm') { const k = farmMark(pr); if (X.Q.f == null) X.Q.f = k; if (k > X.Q.f) { X.Q.f = k; taleAdd(g, 'farm'); } }
  if (X.S.k === 'boss' && calm && !(X.Q.next > performance.now())) { const b = eveBoss(g, false); if (b) { b.label = X.S.boss; b.taleBoss = true; g.banner = { kind: 'event', title: `✦ ${b.label} ✦`, sub: X.T.name, t: 0, dur: 3400 }; } X.Q.next = performance.now() + 45000; }
}
TRIP.more.push(g => { const X = taleNow(g.profile); return X && X.S ? { s: `★ ${X.S.t}${X.S.need > 1 ? ` ${X.Q.have || 0}/${X.S.need}` : ''}`, col: X.T.col } : null; });

// ==== R58: KAEL. pr.rival = { n: met, w: won, l: lost }. He has your numbers, a little less at first and a little more later
const RIV = { at: [6, 14, 22, 32, 44, 58, 72, 88], name: 'Kael', col: '#9ad0ff', cls: 2, time: 100000, hi: ['So you are the one everybody talks about. You are shorter than the stories.', 'Still alive? Good. I hate winning by default.', 'I opened the grove before you. By an hour. Ask anyone.', 'I dreamt about this. In the dream I won.', 'I had a partner once. You are lucky, you know that?', 'I do not hate you. I needed you to know that before I beat you.', 'We are the last two on this road. Funny, is it not?', 'One more. For all the ones before.'],
  won: ['Again. Next time bring something new.', 'That was close. Do not tell anyone it was close.'], lost: ['...Fine. You were better. Today.', 'Ha. All right. All right! Take this, before I change my mind.'] };
function rivalAsk(g) { const R = g.profile.rival = g.profile.rival || { n: 0, w: 0, l: 0 }, i = R.n; R.n++; const m = dialogMenu(`${RIV.name}, rival hunter`, RIV.hi[Math.min(i, RIV.hi.length - 1)], null); m.pages = [`You against me, down to the last breath but one. Nobody dies. ${R.w || R.l ? `You have ${R.w}, I have ${R.l}.` : 'What do you say?'}`]; m.onDone = () => zAsk({ title: 'A DUEL WITH KAEL?', name: `${RIV.name}, rival hunter`, lines: ['Nobody dies, and losing costs nothing.'], yes: 'DUEL', no: 'NOT TODAY', col: RIV.col, onYes: () => rivalStart(g, i), onNo: () => g.toast('Kael shrugs. "I will be around."', RIV.col) }); g.openMenu(m); g.save(); }
function rivalStart(g, i) {
  const w = g.world, p = w.player, pr = g.profile, s = findOpen(w, p.x + 80, p.y - 8), P = randomProfile(RIV.cls, clamp(Math.floor((pr.lv || 1) / 12), 0, 8)); P.lv = pr.lv || 1; P.look = { ...(P.look || {}), name: RIV.name, hair: 'white', outfit: 'violet' };
  const a = makePlayerActor(P, 1, s.x, s.y), id = 'riv' + Date.now(), k = 0.8 + i * 0.04; Object.assign(a, { rival: id, coop2: true, pvp: 1, marker: RIV.col, label: RIV.name, dir: 3, maxHp: Math.round(p.maxHp * k * 2.6), atk: p.atk * k * 0.42, spellAmp: -45, def: p.def, spd: p.spd, invuln: 1200, driving: null, layerCd: 1e9 }); a.hp = a.maxHp; w.actors = w.actors.filter(q => q.kind !== 'monster' || q.ally || Math.hypot(q.x - p.x, q.y - p.y) > 260 || q.boss || q.guardian != null); w.actors.push(a);
  p.hp = p.maxHp; p.mp = p.maxMp; g.riv = { id, a, w, t: 0, i }; for (const q of [p, a]) { q.duelId = id; q.duelLive = true; } w.rings.push({ x: a.x, y: a.y, r: 30, t: 0, col: RIV.col }); g.banner = { kind: 'event', title: '✦ KAEL ✦', sub: 'Your rival. Down to the last breath but one', t: 0, dur: 2600 }; try { fgoalChime([523, 392, 523]); } catch (e) {}
}
function rivalEnd(g, win) {
  const R = g.riv, pr = g.profile, S = pr.rival, p = g.world.player; if (!R) return; g.riv = null; for (const W of [R.w, g.world]) W.actors = W.actors.filter(q => q !== R.a); for (const q of R.w.actors.concat(g.world.actors)) if (q.duelId === R.id) { q.duelLive = false; q.duelId = null; } Object.assign(p, { duelLive: false, duelId: null, hp: p.maxHp, mp: p.maxMp, invuln: 2500, dead: false, dying: false, state: 'free' }); w0ring(g, p);
  if (win == null) { g.toast('Kael is gone. "Another time."', RIV.col); return; } if (win) S.w++; else S.l++; const L = win ? RIV.lost : RIV.won, m = dialogMenu(`${RIV.name}, rival hunter`, L[R.i % L.length], null);
  m.onDone = () => { if (win) { const c = gachaRoll(); c.tier = Math.max(c.tier, Math.min(8, 3 + Math.floor(R.i / 2) + 1)); pr.coins = (pr.coins || 0) + 5; g.pickup({ kind: 'card', item: c, force: true }); g.toast(`You beat Kael! +5 coins · ${cardName(c)} (${RANKS[c.tier]}) · ${S.w} to ${S.l}`, RIV.col); } else { pr.coins = (pr.coins || 0) + 1; g.toast(`Kael wins this one. +1 coin for the lesson · ${S.w} to ${S.l}`, RIV.col); } g.save(); }; g.openMenu(m);
}
const w0ring = (g, p) => g.world.rings.push({ x: p.x, y: p.y, r: 26, t: 0, col: RIV.col });
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const g = window.GAME, R = g && g.riv; if (!R || R.w !== w) return base(w, dt, inputFor); return base(w, dt, a => (a === R.a ? (w.hitStop > 0 || R.t < 1000 ? NO_INPUT : cpuInput(w, a, w.player, dt)) : inputFor(a))); }; }
{ const base = netDuelDown; netDuelDown = def => { if (def && String(def.duelId || '').startsWith('riv')) return; return base(def); }; }
function rivalTick(g, dt) { const R = g.riv, p = g.world.player; if (!R) return; if (g.world !== R.w || g.omg || g.invChamp || (g.net && g.net.duel)) { rivalEnd(g, null); return; } R.t += dt; for (const q of [p, R.a]) { q.duelId = R.id; q.duelLive = true; } if (R.a.hp <= 1) rivalEnd(g, true); else if (p.hp <= 1 || p.dead) rivalEnd(g, false); else if (R.t > RIV.time) rivalEnd(g, R.a.hp / R.a.maxHp < p.hp / p.maxHp); else if (Math.hypot(R.a.x - p.x, R.a.y - p.y) > 420) { const s = findOpen(g.world, p.x + 60, p.y); R.a.x = s.x; R.a.y = s.y; } }
const rivalDue = pr => { const n = (pr.rival || {}).n || 0; return n < RIV.at.length && (pr.lv || 1) >= RIV.at[n] && (pr.lv || 1) >= RIV.at[0]; };
{ const base = drawQuestTracker; drawQuestTracker = (g, now) => { const r = base(g, now), R = g.riv; if (R && !g.menu) { const W = 190, x = VW / 2 - W / 2, y = 62; rgPlate(x, y, W, 24, RIV.col, '#1c2a4c', '#0c1224'); text('KAEL', x + 8, y + 8, '#d8ecff', 8, 'left'); text(`${Math.ceil(Math.max(0, RIV.time - R.t) / 1000)} s`, x + W - 8, y + 8, '#ffffff', 8, 'right'); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x + 8, y + 15, W - 16, 4); ctx.fillStyle = '#5ab0ff'; ctx.fillRect(x + 8, y + 15, Math.round((W - 16) * clamp(R.a.hp / R.a.maxHp, 0, 1)), 4); } return r; }; }

// ==== R55, R59: THE FILMS. When a chapter ends (pr.story.ch moves on) a wide strip plays: the land behind, your hero, one line that looks ahead
const FILM = { w: 236, h: 62, k: 2.4, ms: 9500, col: '#ffe0a0', L: [
  { ff: 0.58, n: 0.3, day: 'DUSK', sp: '002', a: 'The first seal is open. The road does not end at the bridge any more.', b: 'Far off in the grove, a lantern goes out by itself.' }, { ff: 0.75, n: 1, day: 'NIGHT', sp: '014', a: 'The woods are quiet. Somebody is sleeping there for the first time in years.', b: 'High above, an island turns slowly, as if it were looking for you.' },
  { ff: 0.3, n: 0, day: 'DAY', sp: '024', a: 'You walked a road made of clouds, and it held.', b: 'From its last stone you can see snow. Something under it is breathing.' }, { ff: 0.9, n: 0.6, day: 'DAWN', sp: '001', a: 'The ice lets go of the world with a sound like a held breath.', b: 'And the Sun, which should be glad, turns its face away.' },
  { ff: 0.6, n: 0.4, day: 'DUSK', sp: '222', a: 'The ashes are still warm. You carry some of them with you now.', b: 'Three doors are left. The last one already knows your name.' }, { ff: 0.12, n: 0, day: 'DAWN', sp: null, a: 'The last light is yours. You could put it down now, and rest.', b: 'But look at your shadow. It is facing the other way.' }] };
function filmShow(g, i) { const F = FILM.L[i]; if (!F) return; g.openMenu({ type: 'film', F, i, t: 0 }); try { fgoalChime([392, 523, 659, 784]); } catch (e) {} }
function filmTick(g) { const pr = g.profile, S = pr.story; if (!S) return; const ch = S.step === -2 ? FILM.L.length : S.ch || 0; if (pr.filmCh == null) { pr.filmCh = ch; return; } if (ch < pr.filmCh) { pr.filmCh = ch; return; } if (ch > pr.filmCh && !g.menu && !g.levelFx && !g.goalCard && !g.banner && g.scene === 'world' && !g.world.player.dead && !netShared(g)) { const i = pr.filmCh; pr.filmCh = ch; filmShow(g, i); g.save(); } }
MAIN_MENU_UPDATE.film = (g, m, dt) => { m.t += dt; const k = navInput(); if (m.t > 900 && (k.ok || k.back || mouse.click)) { mouse.click = false; if (m.t < FILM.ms) m.t = FILM.ms; else g.closeMenu(); } };
let filmSky = null;
MAIN_MENU_DRAW.film = (g, m, now) => {
  const { F } = m, W = FILM.w, H = FILM.h, K = FILM.k, x = (VW - W * K) / 2, y = 66, t = m.t, q = Math.min(1, t / 700); ctx.fillStyle = `rgba(4,3,10,${0.94 * q})`; ctx.fillRect(0, 0, VW, VH); if (t < 200) return; const C = CHAPTERS[m.i]; if (C) goldTitle(C.title.toUpperCase(), VW / 2, 36, 13, now);
  filmSky = filmSky || document.createElement('canvas'); if (filmSky.width !== W) { filmSky.width = W; filmSky.height = H; } const at = Math.floor(now / 100); if (filmSky.at !== at || filmSky.f !== F) { filmSky.at = at; filmSky.f = F; const w0 = SKY.W, h0 = SKY.H, z0 = SKY.hz; SKY.W = W; SKY.H = H; SKY.hz = 42; try { paintSky(filmSky.getContext('2d'), F.ff, F.n, { name: F.day }, now); } finally { SKY.W = w0; SKY.H = h0; SKY.hz = z0; } }
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, W * K, H * K); ctx.clip(); ctx.translate(x, y); ctx.scale(K, K); ctx.imageSmoothingEnabled = false; ctx.drawImage(filmSky, 0, 0);
  const s = Math.min(1, t / 5200), hx = 24 + s * 128; if (F.sp) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (t - 600) / 2600)); slotMon(F.sp, t < 1500 ? 'hurt' : 'die', 3, 176, 55, 34, now, 6); ctx.restore(); if (t > 600) for (let i = 0; i < 16; i++) { const e = ((t - 600) / 2600 + i / 16) % 1; if (t < 4200) slotPx(160 + ((i * 29) % 34), 56 - e * 44, 1, 1, i % 2 ? '#ffe08a' : '#ffffff'); } }
  else { ctx.save(); ctx.globalAlpha = 0.55; ctx.filter = 'brightness(0)'; slotHero(s < 1 ? 'walk' : 'idle', s < 1 ? 3 : 0, hx + 12, 55, now); ctx.restore(); }
  slotHero(s < 1 ? 'walk' : 'idle', s < 1 ? 1 : 0, hx, 54, now); const P = partnerOf(g.profile), B = P && !P.dead && partnerBank(P.id, P.paint); if (B) try { const A = B.anims[s < 1 ? 'walk' : 'idle'] || B.anims.idle, e = seqFrame(A[s < 1 ? 1 : 0] || A[2], now, true), r = e && B.frames[e[0]]; if (r) { const z = Math.min(1, 28 / r[3]); drawBankFrame(B, e, Math.round(hx - 24 - (r[4] + r[2] / 2) * z), Math.round(54 - (r[5] + r[3]) * z), { scale: z }); } } catch (e) {} ctx.restore();
  ctx.strokeStyle = cabGold(ctx, x, y, x + W * K, y); ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, W * K + 2, H * K + 2); const type = (s, a) => s.slice(0, Math.max(0, Math.floor((t - a) / 34))); text(type(F.a, 900), VW / 2, 240, '#ffffff', fitSize(F.a, VW - 50, 10, 8)); if (t > 4600) text(type(F.b, 4600), VW / 2, 262, FILM.col, fitSize(F.b, VW - 50, 10, 8)); if (t > 1500) { const e = t < FILM.ms ? (TOUCH.on ? 'Tap to skip' : 'Enter: skip') : (TOUCH.on ? 'Tap to go on' : 'Enter: go on'); text(e, VW / 2, 306, '#d8ceb8', 8); }
};

// ==== R60: THE OLD STONES. Three carvings lie in each land; read all three and the third gives up a cache. pr.stones = { z: [ids] }
const STN = { near: 20, f: [0.2, 0.5, 0.85], col: '#b8f0e0', T: [['The first hunters slept here. They left the fire burning for us.', 'Seven went west. They laughed the whole way to the bridge.', 'If you can read this, sit down. You have walked enough today.'], ['We hung a lantern on every tree so nobody would be alone.', 'The dark did not take the lanterns. It borrowed them.', 'I buried my best card here. I hope you are kind to it.'], ['The islands were one field once. You can still see where they fit.', 'A child let go of a kite here. The kite is still flying.', 'We could not take the gold up the last stair. Help yourself.'], ['It was not always winter. Ask the oldest tree.', 'She waited for him at the gate. The ice waited with her.', 'What sleeps below dreams of the sea. Do not wake it for nothing.'], ['The Sun had a friend. We do not say the name at noon.', 'Water, forty steps down. We dug it for whoever comes next.', 'This is the last stone. Turn round. Look how far you came.']] };
function stoneAt(w, z, i) { return storySpot(w, z, STN.f[i], `oldstone${z}_${i}`); }
const stoneGot = (pr, z) => ((pr.stones || {})[z] || []);
function stoneTick(g) { const w = g.world, p = w.player, pr = g.profile; if (!w.overworld || w.interior || p.dead || g.menu || p.driving) return; const z = REGIONS[w.region] ? REGIONS[w.region].zone : -1; if (z < 0 || !STN.T[z]) return; const L = stoneGot(pr, z); for (let i = 0; i < 3; i++) { if (L.includes(i)) continue; const s = stoneAt(w, z, i); if (!s || Math.hypot(s.x - p.x, s.y - p.y) > STN.near) continue; const A = pr.stones = pr.stones || {}; (A[z] = A[z] || []).push(i); const n = A[z].length; w.rings.push({ x: s.x, y: s.y, r: 22, t: 0, col: STN.col }); try { fgoalChime([440, 659, 880]); } catch (e) {}
  const m = dialogMenu('An old stone', `"${STN.T[z][n - 1]}"`, null); m.onDone = () => { if (n < 3) g.toast(`Old stones of the ${ZONES[z].name}: ${n} of 3`, STN.col); else { const c = rwCard(setMobs(z), Math.min(9, ZONES[z].ranks[1] + 2)), q = makeGear(pick(GEAR_SLOTS), Math.min(9, ZONES[z].ranks[1] + 2), pr.cls); w.drops.push({ kind: 'card', item: c, x: s.x - 10, y: s.y + 6, keep: true }, { kind: 'gear', item: q, x: s.x + 10, y: s.y + 6, keep: true }); pr.gold = (pr.gold || 0) + 1000 * (z + 1); g.toast(`All three stones! The last one opens: a cache and +${(1000 * (z + 1)).toLocaleString()} G`, STN.col); } g.save(); }; g.openMenu(m); return; } }
function stoneDraw(x, y, now, read) { x = Math.round(x); y = Math.round(y); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 8, y - 1, 17, 3); const R = [[-4, 9, 9], [-6, 13, 7], [-7, 15, 9]]; let yy = y - 24; for (const [dx, w, h] of R) { ctx.fillStyle = '#5a6470'; ctx.fillRect(x + dx, yy, w, h); ctx.fillStyle = '#8a96a4'; ctx.fillRect(x + dx, yy, 2, h); ctx.fillRect(x + dx, yy, w, 1); ctx.fillStyle = '#3c444e'; ctx.fillRect(x + dx + w - 2, yy + 1, 2, h - 1); yy += h; } ctx.fillStyle = '#6a9a5a'; ctx.fillRect(x - 7, y - 3, 4, 2); ctx.fillRect(x + 4, y - 2, 4, 2); const k = read ? 0.35 : 0.65 + 0.35 * Math.sin(now / 500); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = STN.col; for (const [a, b, c, d] of [[-1, -20, 3, 1], [0, -19, 1, 5], [-3, -13, 2, 1], [2, -13, 2, 1], [-2, -11, 5, 1], [-1, -8, 1, 3], [1, -8, 1, 3]]) ctx.fillRect(x + a, y + b, c, d); ctx.restore(); }
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items), g = window.GAME, p = w && w.player; if (g && g.profile && p && w.overworld && !w.interior) { const z = REGIONS[w.region] ? REGIONS[w.region].zone : -1; if (z >= 0 && STN.T[z]) for (let i = 0; i < 3; i++) { const s = stoneAt(w, z, i); if (s && Math.abs(s.x - p.x) < 420 && Math.abs(s.y - p.y) < 300) items.push({ y: s.y, draw: () => stoneDraw(s.x, s.y, now, stoneGot(g.profile, z).includes(i)) }); } } return r; }; }

// ==== hooks and ticks
{ const base = onMonsterKill; onMonsterKill = function (g, w, m, ...r) { const out = base.call(this, g, w, m, ...r); try { if (m && !m.ally && !stayGuest(g)) { if (tripOut(g)) taleAdd(g, 'kills'); if (m.taleBoss) taleAdd(g, 'boss'); } } catch (e) {} return out; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; try { if (g && g.profile && g.scene === 'world' && g.world && g.world.player && !stayGuest(g)) { if (!g.menu) { rivalTick(g, dt); ptalkTick(g, dt); } stoneTick(g); } } catch (e) { if (!ptalkTick.warned) { ptalkTick.warned = true; console.warn('tales', e); } } return uw(dt); }; }
setInterval(() => { try { const g = window.GAME; if (!g || !g.profile || g.scene !== 'world' || !g.world || !g.world.player || stayGuest(g)) return; filmTick(g); taleTick(g); const pr = g.profile; if (rivalDue(pr) && !g.riv && (!pr.firstDay || pr.firstDay.step === 'done') && eveCalm(g) && EVE.quiet < performance.now() && !g.world.actors.some(a => a.eve && !a.dead)) { if (!pr.rival && (pr.lv || 1) > 14) pr.rival = { n: Math.max(0, RIV.at.filter(l => l <= pr.lv).length - 1), w: 0, l: 0 }; EVE.quiet = performance.now() + 60000; rivalAsk(g); } } catch (e) { if (!taleTick.warned) { taleTick.warned = true; console.warn('tales tick', e); } } }, 1000);

;
// ==== js/slotplus.js ====
'use strict';
// THE SLOT MACHINE, SIX IDEAS (2026-12-26, the user: "BUILD IT" to S1, S2, S4, S8, S10 and S13 of SLOT_IDEAS.md). Loaded last, over gacha.js,
// bigsummon.js, pachinko.js and slotstrip.js. No odds, coins or guarantees are changed here: only what you see and press.
//   S1  FIFTEEN SMALL SCENES for a best card of rank A or below (4 summons in 5), never the same one twice in SLOTP.rest summons
//   S2  THE SKY HINT  once the first reel stands, the strip's sky takes a colour, and it always tells the truth:
//                     blue = B or below · gold = A · red = S or SS · rainbow = SSS or SSS+. The first times, words say so
//   S4  THE STAR      the creature on the card you won plays in the scene (a spell or support card floats in as its picture)
//   S8  TURN THE CARDS YOURSELF   the cards land face down; tap one to turn it, Space turns the next, FLIP ALL or Enter the rest. The best lies last
//   S10 NEW           a NEW plate under a card you did not hold before, with how far its card set or the sticker album is now
//   S13 THE BARS      the two ceilings (S and SS) are bars on the mileage plate, which fill after every summon
// Saved: pr.slotSeen (the last scenes), pr.skySeen (how often each sky was explained).
const SLOTP = { rest: 8, low: 2600, hintIn: 500, say: 3, all: { x: 26, y: 296, w: 112, h: 32 }, best: 650, gap: 90, after: 350, bar: null,
  sky: { gold: { say: 'Golden sky: a rank A!', cols: ['#ffb020', '#ffd860'], mote: '#fff2b0' }, red: { say: 'Red sky: an S or SS!', cols: ['#c81838', '#ff7a5a'], mote: '#ffc0a0' }, rainbow: { say: 'Rainbow sky: SSS or better!', cols: null, mote: '#ffffff' } } };
const spSky = b => (b >= 8 ? 'rainbow' : b >= 6 ? 'red' : b >= 5 ? 'gold' : null);

// ---------------------------------------------------------------- S4: the star of the scene
function spStar(m, anim, dir, x, y, h, now) {
  const c = slotBest(m);
  if (charBank(c.sp)) { slotMon(c.sp, anim, dir, x, y, h, now, c.tier); return; }
  const by = y - h - 2 + Math.round(Math.sin(now / 260) * 1.5); monsterPreview(c.sp, Math.round(x - h / 2), by, h, h, c.tier, now, 'idle', 1);
  for (let i = 0; i < 4; i++) { const a = now / 420 + i * 1.57; slotPx(x + Math.cos(a) * h * 0.6, by + h / 2 + Math.sin(a) * h * 0.4, 1, 1, i % 2 ? '#ffe9a8' : '#ffffff'); }
}
// the card comes out at x from time a
function spGive(m, t, x, now, a = 0.62) {
  const k = slotEase(t, a, a + 0.14); if (k <= 0) return;
  slotCard(m, x, 18, slotLerp(6, 28, k), now); slotBurst(x, 18, (t - a) / (1 - a), 14, 24, ['#ffe08a', '#ffffff', '#ffb84a']);
}
const spItem = (id, x, y, s) => iconCentered('items', itemIcon(id), Math.round(x), Math.round(y), s);
const spHop = (now, k = 0, h = 4, ms = 170) => Math.round(Math.abs(Math.sin(now / ms + k)) * h);
const spHeart = (x, y, c) => { slotPx(x - 3, y, 2, 2, c); slotPx(x + 1, y, 2, 2, c); slotPx(x - 3, y + 1, 6, 2, c); slotPx(x - 2, y + 3, 4, 1, c); slotPx(x - 1, y + 4, 2, 1, c); };

// ---------------------------------------------------------------- S1: the small scenes (0,0 is the strip's top left, feet stand at y 34)
const SP_LOW = {
  // a card lies on the road, and its owner comes after it
  road(m, t, now) {
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.42), up = slotEase(t, 0.42, 0.58), hx = slotLerp(20, 104, k);
    slotHero(k < 1 ? 'walk' : 'win', k < 1 ? 1 : 2, hx, 34, now); slotCard(m, 132, slotLerp(29, 17, up), slotLerp(12, 28, up), now); slotBurst(132, 17, (t - 0.5) / 0.5, 14, 22, ['#ffe08a', '#ffffff', '#ffb84a']);
    const c = slotEase(t, 0.5, 0.78); spStar(m, c < 1 ? 'walk' : 'idle', 3, slotLerp(256, 172, c), 34 - (c < 1 ? spHop(now, 0, 3) : 0), 21, now);
  },
  // a bite, a pull, and it is no fish
  fish(m, t, now) {
    slotSky(0.34, 0, 'DAY', now); slotPx(124, 30, 112, 8, '#2f7cc4'); slotPx(124, 30, 112, 1, '#a8e6ff'); for (let i = 0; i < 9; i++) slotPx(128 + ((i * 29 + now / 60) % 104), 32 + (i % 3) * 2, 5, 1, '#62b4ec'); slotPx(122, 30, 3, 8, '#7a5a38');
    const pull = slotEase(t, 0.4, 0.62), dip = t > 0.24 && t < 0.4 ? spHop(now, 0, 3, 60) : 0, sx = slotLerp(150, 56, pull), sy = slotLerp(46, 34, pull) - Math.sin(pull * Math.PI) * 24;
    const tip = pull > 0 && pull < 1 ? [100, 4] : [120, 9]; if (t < 0.64) for (let i = 0; i <= 8; i++) slotPx(slotLerp(103, tip[0], i / 8), slotLerp(24, tip[1], i / 8), 2, 1, '#8a5a2a');
    if (pull < 1) { const bx = pull > 0 ? sx : 150, by = pull > 0 ? sy - 12 : 30 + dip; for (let i = 0; i < 12; i++) slotPx(slotLerp(tip[0], bx, i / 12), slotLerp(tip[1], by, i / 12) + (pull > 0 ? 0 : Math.sin(i / 12 * Math.PI) * 4), 1, 1, '#f4f8ff'); if (!pull) { slotPx(148, 28 + dip, 4, 2, '#ff4a4a'); slotPx(148, 30 + dip, 4, 1, '#ffffff'); } }
    if (pull > 0) spStar(m, pull < 1 ? 'hurt' : 'idle', pull < 1 ? 2 : 1, sx, sy, 20, now); slotBurst(150, 29, (t - 0.4) / 0.3, 18, 26, ['#ffffff', '#a8e6ff', '#62b4ec']);
    slotHero(pull > 0 && pull < 1 ? 'cast' : t > 0.64 ? 'win' : 'idle', t > 0.64 ? 2 : 1, 96, 34, now); spGive(m, t, 190, now, 0.64);
  },
  // the hound smells something
  dig(m, t, now) {
    slotSky(0.26, 0, 'DAY', now); const on = t < 0.44, up = slotEase(t, 0.44, 0.6); slotHero(t > 0.6 ? 'win' : 'idle', t > 0.6 ? 2 : 1, 46, 34, now);
    slotMon('n100', on ? 'walk' : 'idle', 1, 104 + (on ? Math.round(Math.sin(now / 40)) : 0), 34, 17, now * (on ? 2.4 : 1));
    if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SLOTV.w, 33); ctx.clip(); spStar(m, up < 1 ? 'hurt' : 'idle', 2, 136, slotLerp(56, 33, up), 20, now); ctx.restore(); }
    const h = Math.round(slotEase(t, 0, 0.4) * 5); for (let j = 0; j < h; j++) slotPx(136 - 12 + j * 2, 34 - j, 24 - j * 4, 1, j % 2 ? '#8a5c34' : '#6e4626');
    if (on) for (let i = 0; i < 9; i++) { const q = (now / 420 + i / 9) % 1; slotPx(122 - q * 34, 31 - Math.sin(q * Math.PI) * (8 + i % 4 * 3), 2, 2, i % 2 ? '#8a5c34' : '#a87a48'); }
    slotBurst(136, 28, (t - 0.44) / 0.3, 16, 24, ['#8a5c34', '#a87a48', '#ffe08a']); spGive(m, t, 188, now, 0.64);
  },
  // somebody took your bread
  thief(m, t, now) {
    slotSky(0.4, 0, 'DAY', now); const k = Math.min(1, t / 0.56), sx = slotLerp(-14, 156, k), hx = slotLerp(-74, 100, k), run = k < 1;
    spStar(m, run ? 'walk' : 'idle', run ? 1 : 3, sx, 34 - (run ? spHop(now, 0, 4, 90) : 0), 21, now * (run ? 2 : 1)); if (t < 0.66) spItem('bread', sx, 8 - (run ? spHop(now, 0, 3, 90) : 0), 12); else spItem('bread', 128, 30, 11);
    slotHero(run ? 'walk' : 'win', run ? 1 : 2, hx, 34, now * (run ? 2 : 1)); if (run) for (const x of [sx - 14, hx - 14]) for (let i = 0; i < 3; i++) { const q = (now / 260 + i / 3) % 1; slotPx(x - q * 12, 33 - q * 4, 2, 2, `rgba(255,255,255,${0.8 * (1 - q)})`); }
    spGive(m, t, 200, now, 0.64);
  },
  // a guest at the picnic
  picnic(m, t, now) {
    slotSky(0.36, 0, 'DAY', now); for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) slotPx(88 + x * 4 + (4 - y), 31 + y, 4, 1, (x + (y >> 1)) % 2 ? '#e85a5a' : '#fff4e4');
    spItem('pie', 100, 27, 11); spItem('cheese', 116, 28, 10); spItem('berry', 130, 28, 10);
    const k = slotEase(t, 0.04, 0.46), x = slotLerp(256, 158, k); spStar(m, k < 1 ? 'walk' : 'idle', 3, x, 34 - (k >= 1 ? spHop(now, 0, 3) : 0), 21, now); slotHero(t > 0.6 ? 'win' : 'idle', t > 0.6 ? 2 : 1, 70, 34, now);
    if (t > 0.46) { const q = Math.min(1, (t - 0.46) / 0.4); if (q < 1) spHeart(114, Math.round(18 - q * 14), '#ff6a9a'); } spGive(m, t, 206, now, 0.62);
  },
  // one of these pumpkins is not a pumpkin
  patch(m, t, now) {
    slotSky(0.56, 0.2, 'DUSK', now); const k = slotEase(t, 0, 0.36), out = slotEase(t, 0.42, 0.62); [98, 118, 162, 182].forEach((x, i) => spItem('pumpkin', x, 29 + (i % 2), 13));
    if (t < 0.42) spItem('pumpkin', 140 + (t > 0.14 ? Math.round(Math.sin(now / 34) * 2) : 0), 28, 16); else { spStar(m, out < 1 ? 'hurt' : 'idle', 3, 140, 34 - Math.sin(out * Math.PI) * 15, 21, now); if (out < 1) spItem('pumpkin', 140, slotLerp(28, -14, out), 13); }
    slotBurst(140, 27, (t - 0.42) / 0.3, 16, 26, ['#ff9a3a', '#ffd08a', '#6ab04a']); slotHero(k < 1 ? 'walk' : t > 0.64 ? 'win' : 'idle', t > 0.64 ? 2 : 1, slotLerp(12, 66, k), 34, now); spGive(m, t, 210, now, 0.64);
  },
  // the rain stops, and somebody slides down the rainbow
  rainbow(m, t, now) {
    const wet = 1 - slotEase(t, 0.16, 0.34); slotSky(0.36, 0, 'DAY', now); slotPx(0, 0, SLOTV.w, SLOTV.h, `rgba(50,70,110,${0.45 * wet})`); if (wet > 0) for (let i = 0; i < 34; i++) { const q = (now / 260 + i * 0.137) % 1; slotPx((i * 47) % SLOTV.w - q * 5, q * 34, 1, 4, `rgba(190,220,255,${0.8 * wet})`); }
    const grow = slotEase(t, 0.2, 0.42), cols = ['#ff5a5a', '#ffa03a', '#ffe04a', '#5ad06a', '#4aa8ff', '#a86aff']; for (let i = 0; i < 46 * grow; i++) { const a = Math.PI + i / 45 * Math.PI; cols.forEach((c, j) => slotPx(122 + Math.cos(a) * (58 - j * 2), 38 + Math.sin(a) * (34 - j * 2), 4, 2, c)); }
    const s = slotEase(t, 0.4, 0.66); if (t > 0.38) { const a = -Math.PI / 2 + s * Math.PI / 2 * 0.96, x = 122 + Math.cos(a) * 60, y = s >= 1 ? 34 : Math.min(34, 40 + Math.sin(a) * 34); spStar(m, s < 1 ? 'hurt' : 'idle', s < 1 ? 1 : 3, x, y, 20, now); }
    slotHero(t > 0.66 ? 'win' : 'idle', t > 0.66 ? 2 : 1, 40, 34, now); spGive(m, t, 214, now, 0.68);
  },
  // two eyes beyond the fire
  camp(m, t, now) {
    slotSky(0.78, 1, 'NIGHT', now); for (let r = 5; r > 0; r--) slotPx(96 - r * 9, 34 - r * 4, r * 18, r * 5, 'rgba(255,150,60,0.07)'); slotPx(88, 33, 17, 2, '#5a3a20'); slotPx(91, 32, 11, 1, '#7a5230');
    for (let i = 0; i < 7; i++) { const h = 4 + ((Math.floor(now / 90) * 7 + i * 5) % 6) + (3 - Math.abs(3 - i)) * 2; slotPx(90 + i * 2, 32 - h, 2, h, i % 6 ? '#ff8a2a' : '#e0501a'); if (i > 1 && i < 5) slotPx(90 + i * 2, 32 - h + 4, 2, h - 4, '#ffe07a'); } for (let i = 0; i < 5; i++) { const q = (now / 900 + i / 5) % 1; slotPx(94 + Math.sin(i * 3 + q * 5) * 5, 24 - q * 22, 1, 1, '#ffc04a'); }
    const k = slotEase(t, 0.34, 0.6); if (k <= 0) { if (Math.floor(now / 140) % 9) { slotPx(177, 22, 3, 3, '#ffe86a'); slotPx(184, 22, 3, 3, '#ffe86a'); slotPx(178, 23, 1, 2, '#7a1a1a'); slotPx(185, 23, 1, 2, '#7a1a1a'); } } else { ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.5); spStar(m, k < 1 ? 'walk' : 'idle', 3, slotLerp(182, 138, k), 34, 21, now); ctx.restore(); }
    slotHero(t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 66, 34, now); spGive(m, t, 190, now, 0.64);
  },
  // a present for a sleeper
  nap(m, t, now) {
    slotSky(0.44, 0, 'DAY', now); const wake = t > 0.7, k = slotEase(t, 0.04, 0.44), away = slotEase(t, 0.58, 0.78); slotHero(wake ? 'win' : 'down', wake ? 2 : 1, 76, 34, wake ? now : 99999);
    if (!wake) for (let i = 0; i < 3; i++) { const q = (now / 1500 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - q; text('z', 88 + q * 14 + Math.sin(q * 6) * 2, 22 - q * 18, '#ffffff', 7 + q * 3); ctx.restore(); }
    const x = slotLerp(slotLerp(256, 124, k), 188, away); spStar(m, k < 1 || (away > 0 && away < 1) ? 'walk' : 'idle', away > 0 && away < 1 ? 1 : 3, x, 34 - (k < 1 ? spHop(now, 0, 2, 240) : 0), 21, now); if (wake && t < 0.86) text('!', 76, 5, '#ffe04a', 10); spGive(m, t, 124, now, 0.52);
  },
  // a family out for a walk
  family(m, t, now) {
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.56), x = slotLerp(258, 104, k), go = k < 1; [24, 40, 56].forEach((d, i) => spStar(m, go ? 'walk' : 'idle', 3, x + d, 34 - spHop(now, i * 0.9, go ? 4 : 2, 120), 12, now + i * 90)); spStar(m, go ? 'walk' : 'idle', 3, x, 34, 22, now);
    slotHero(t > 0.4 ? 'win' : 'idle', 2, 54, 34, now); if (t > 0.5 && t < 0.9) spHeart(80, Math.round(16 - (t - 0.5) * 24), '#ff6a9a'); spGive(m, t, 200, now, 0.62);
  },
  // first to the flag
  race(m, t, now) {
    slotSky(0.32, 0, 'DAY', now); for (let y = 0; y < 14; y++) for (let x = 0; x < 2; x++) slotPx(178 + x * 3, 6 + y * 2, 3, 2, (x + y) % 2 ? '#ffffff' : '#20202a');
    const k = Math.min(1, t / 0.58), hx = slotLerp(8, 158, Math.pow(k, 1.15)), sx = slotLerp(4, 194, Math.pow(k, 1.45)), run = k < 1; spStar(m, run ? 'walk' : 'idle', run ? 1 : 3, sx, 31 - (run ? spHop(now, 0, 4, 80) : spHop(now, 0, 5)), 20, now * (run ? 2 : 1)); slotHero(run ? 'walk' : 'win', run ? 1 : 2, hx, 36, now * (run ? 2.2 : 1));
    if (run) for (let i = 0; i < 4; i++) { const q = (now / 240 + i / 4) % 1; slotPx(hx - 12 - q * 14, 34 - q * 4, 2, 2, `rgba(255,255,255,${0.8 * (1 - q)})`); } slotBurst(180, 12, (t - 0.55) / 0.35, 20, 34, ['#ff6a6a', '#ffe04a', '#6ad0ff', '#ffffff']); spGive(m, t, 120, now, 0.64);
  },
  // a star falls close by
  comet(m, t, now) {
    slotSky(0.76, 1, 'NIGHT', now); const f = Math.min(1, t / 0.32), x = slotLerp(20, 140, f), y = slotLerp(-6, 29, f), up = slotEase(t, 0.36, 0.56);
    if (f < 1) { for (let i = 1; i < 10; i++) slotPx(x - i * 5, y - i * 1.6, 4, 2, i < 4 ? '#ffffff' : i < 7 ? '#ffe08a' : '#ff9a4a'); slotBall(x, y, 3, '#ffe08a', '#ffffff'); } else { slotPx(124, 33, 32, 2, '#2a2038'); slotPx(130, 32, 20, 2, '#ff9a4a'); slotPx(134, 32, 12, 1, '#ffe9a8'); if (t < 0.36) slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(255,250,220,0.5)'); }
    if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SLOTV.w, 34); ctx.clip(); spStar(m, up < 1 ? 'hurt' : 'idle', 2, 140, slotLerp(54, 34, up), 21, now); ctx.restore(); } slotBurst(140, 28, (t - 0.32) / 0.34, 26, 38, ['#ffffff', '#ffe08a', '#ff9a4a']);
    slotHero(t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 56, 34, now); spGive(m, t, 194, now, 0.62);
  },
  // the snowman was hollow
  snowman(m, t, now) {
    slotSky(0.42, 0, 'DAY', now); slotPx(0, 31, SLOTV.w, 7, '#eef6ff'); slotPx(0, 31, SLOTV.w, 1, '#ffffff'); const ball = Math.max(0, Math.min(1, (t - 0.24) / 0.14)), hitIt = t > 0.38;
    if (!hitIt) { slotBall(142, 27, 7, '#dce9f8', '#ffffff'); slotBall(142, 16, 5, '#dce9f8', '#ffffff'); slotPx(139, 15, 1, 2, '#20202a'); slotPx(144, 15, 1, 2, '#20202a'); slotPx(141, 17, 3, 1, '#ff8a2a'); slotPx(137, 9, 10, 2, '#4a3a5a'); slotPx(139, 4, 6, 5, '#4a3a5a'); } else spStar(m, 'idle', 3, 142 + (t < 0.6 ? Math.round(Math.sin(now / 26)) : 0), 34, 21, now);
    if (ball > 0 && ball < 1) slotBall(slotLerp(68, 134, ball), 18 - Math.sin(ball * Math.PI) * 8, 2, '#dce9f8', '#ffffff'); slotBurst(142, 20, (t - 0.38) / 0.34, 26, 32, ['#ffffff', '#dce9f8', '#b8d4f0']);
    slotHero(t > 0.2 && t < 0.38 ? 'cast' : t > 0.62 ? 'win' : 'idle', t > 0.62 ? 2 : 1, 58, 34, now); for (let i = 0; i < 20; i++) { const q = (now / 3000 + i * 0.137) % 1; slotPx((i * 53 + Math.sin(q * 9 + i) * 5) % SLOTV.w, q * 34, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#ffffff'); } spGive(m, t, 196, now, 0.62);
  },
  // down by balloon
  balloon(m, t, now) {
    slotSky(0.38, 0, 'DAY', now); const k = slotEase(t, 0, 0.5), x = 142 + Math.sin(now / 420) * 5 * (1 - k), y = slotLerp(4, 34, k), off = Math.max(0, (t - 0.52) / 0.4), by = y - 34 - off * off * 60;
    [[-7, 2, '#ff6a7a', '#ffb0b8'], [0, -2, '#ffd04a', '#fff0a8'], [7, 2, '#6ac0ff', '#c0e8ff']].forEach(([dx, dy, a, b]) => { if (by + dy < -8) return; for (let i = 0; i < 9; i++) slotPx(x + slotLerp(dx, 0, i / 9), by + dy + 5 + i, 1, 1, '#f0f4ff'); slotBall(Math.round(x + dx), Math.round(by + dy), 4, a, b); });
    spStar(m, k < 1 ? 'hurt' : 'idle', 2, x, y, 20, now); slotHero(t > 0.58 ? 'win' : 'idle', t > 0.58 ? 2 : 1, 70, 34, now); spGive(m, t, 196, now, 0.6);
  },
  // three swings between friends
  spar(m, t, now) {
    slotSky(0.6, 0.3, 'DUSK', now); const i = Math.floor(t / 0.14), on = t < 0.56, mine = i % 2 === 0, q = (t % 0.14) / 0.14; slotHero(on ? (mine ? 'atk1' : 'hurt') : 'win', on ? 1 : 2, 98 + (on && mine ? 5 : 0), 34, now); spStar(m, on ? (mine ? 'hurt' : 'attack') : 'idle', 3, 132 - (on && !mine ? 5 : 0), 34, 21, now);
    if (on) { slotSlash(mine ? 126 : 104, 22, q, mine ? '#ffe9a8' : '#ffb0b8'); slotBurst(116, 22, q, 8, 16, ['#ffffff', '#ffe08a']); } if (t > 0.58 && t < 0.92) spHeart(115, Math.round(14 - (t - 0.58) * 24), '#ff6a9a'); spGive(m, t, 184, now, 0.62);
  },
};
SLOT_SCENES.low = (m, t, now) => {
  (SP_LOW[m.scene] || SP_LOW.road)(m, t, now);
  // (a rank A keeps the gold of its sky: motes of it drift through the scene)
  if (m.best >= 5) for (let i = 0; i < 12; i++) { const q = (now / 1700 + i * 0.137) % 1; slotPx((i * 61) % SLOTV.w, 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffd860' : '#fff6c8'); }
};
// in the big scenes the star drops in beside your card once the fight is won
for (const [id, x, at] of [['s', 142, 0.72], ['ss', 116, 0.78], ['sss', 70, 0.8], ['god', 154, 0.78]]) {
  const base = SLOT_SCENES[id];
  SLOT_SCENES[id] = (m, t, now) => { base(m, t, now); const k = slotEase(t, at, at + 0.09); if (k <= 0) return; spStar(m, k < 1 ? 'hurt' : 'idle', 2, x, slotLerp(-2, 34, k) - (k >= 1 ? spHop(now, 0, 3) : 0), 21, now); slotBurst(x, 32, (t - at - 0.07) / 0.13, 12, 18, ['#ffffff', '#ffe08a']); };
}
{ const base = SLOTV.show; SLOTV.show = b => (b < 6 ? SLOTP.low : base(b)); }
// which scene plays: one that has not been on for a while
function spPick(pr) {
  const seen = (pr && pr.slotSeen) || [], L = Object.keys(SP_LOW).filter(k => !seen.includes(k)), id = L[Math.floor(Math.random() * L.length)] || 'road';
  if (pr) pr.slotSeen = [...seen, id].slice(-SLOTP.rest);
  return id;
}

// ---------------------------------------------------------------- S2: the strip while the reels spin
slotWait = (m, now) => {
  const reach = m.reach && m.t > PACHI.stops[2], kind = spSky(m.best), u = kind ? Math.max(0, Math.min(1, (m.t - PACHI.stops[0]) / SLOTP.hintIn)) : 0, S = SLOTP.sky[kind], W = SLOTV.w, H = SLOTV.h;
  slotSky(0.3, 0, 'DAY', now);
  if (u > 0) {
    ctx.save(); ctx.globalAlpha = 0.72 * u;
    if (S.cols) for (let b = 0; b < 8; b++) slotPx(0, b * 3, W, 3, mixCol(S.cols[0], S.cols[1], b / 7)); else for (let i = 0; i < 30; i++) slotPx(i * 8, 0, 8, 24, `hsl(${(i * 12 + Math.floor(now / 140) * 4) % 360},90%,64%)`);
    ctx.globalAlpha = 0.3 * u; slotPx(0, 24, W, H - 24, S.cols ? S.cols[1] : '#ffd0ff');
    ctx.globalAlpha = u; for (let i = 0; i < 18; i++) { const q = (now / (reach ? 900 : 1500) + i * 0.137) % 1; slotPx((i * 59) % W, 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? S.mote : '#ffffff'); } ctx.restore();
  }
  slotHero('walk', 1, W / 2 - 20 + Math.sin(now / 900) * 8, 34, now * (reach ? 1.8 : 1));
  if (m.skySay && u > 0) { const s = S.say, w = textW(s, 8) + 12; ctx.save(); ctx.globalAlpha = u; slotPx(W - w - 3, 2, w, 12, 'rgba(16,6,24,0.72)'); text(s, W - w / 2 - 3, 8.5, '#ffffff', 8); ctx.restore(); return; }
  for (let i = 0; i < 3; i++) { const x = W - ((now / (reach ? 14 : 26) + i * 84) % (W + 20)); ctx.save(); ctx.globalAlpha = 0.9; text('?', x, 14 + (i % 2) * 6 + Math.sin(now / 300 + i) * 2, u > 0.5 ? '#ffffff' : '#ffe9a8', 11); ctx.restore(); }
};

// ---------------------------------------------------------------- the summon: remember what was new, and where the bars stood
const spSets = sp => SETS.bonus.map((_, z) => z).filter(z => setMobs(z).includes(sp));
{
  const base = summon;
  summon = function (game, m, n, ...a) {
    const pr = game.profile, c0 = pr ? pr.coins || 0 : 0, own = pr ? setOwned(pr) : null, album = pr ? { ...(pr.album || {}) } : {}, p0 = pr ? [pr.pity || 0, pr.pitySS || 0] : [0, 0];
    if (m) m.flips = null;
    const r = base.call(this, game, m, n, ...a);
    if (!pr || !m || !m.results || m.results.length < 2 || (pr.coins || 0) >= c0 || !m.stopAt) return r;
    // S8: the best card lies last (a x100 climbs toward it)
    if (m.all) m.results = m.results.slice().reverse(); else { const b = m.results.indexOf(slotBest(m)); m.results.push(m.results.splice(b, 1)[0]); }
    m.reelCards = null; m.flips = m.results.map(() => null); m.rt = 0;
    // S10: the best copy of every card you did not hold before this summon
    const all = m.all || m.results, now = setOwned(pr), top = new Map(), stick = typeof albPages === 'function' ? new Set(albPages().flatMap(P => P.L)) : new Set(); m.tags = new Map();
    for (const c of all) if (!own.has(c.sp) && (!top.has(c.sp) || top.get(c.sp).tier < c.tier)) top.set(c.sp, c);
    for (const [sp, c] of top) { const z = spSets(sp)[0]; m.tags.set(c, z != null ? `SET ${setMobs(z).filter(s => now.has(s)).length}/${setMobs(z).length}` : stick.has(sp) && !album[sp] ? 'ALBUM +1' : ''); }
    // S1, S2: the scene, and whether the sky is explained
    if (m.best < 6) m.scene = spPick(pr); const k = spSky(m.best); m.skySay = false; if (k) { const S = pr.skySeen = pr.skySeen || {}; S[k] = (S[k] || 0) + 1; m.skySay = S[k] <= SLOTP.say; }
    // S13: the bars run from here to there once you are back at the shrine
    SLOTP.bar = { pr, from: p0, to: [pr.pity || 0, pr.pitySS || 0], hit: [m.pityHit, m.pitySSHit], at: 0 };
    game.save(); return r;
  };
}

// ---------------------------------------------------------------- S8: the cards wait face down
const spEnd = m => REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500, spMs = (m, i) => (m.slow === i ? SLOTP.best : REVEAL.flipMs);
const spFlip = (m, i) => (m.flips[i] == null ? 0 : Math.min(1, Math.max(0, (m.rt - m.flips[i]) / spMs(m, i))));
const spTurned = m => m.flips.every((f, i) => f != null && m.rt > f + spMs(m, i) + SLOTP.after);
const spReady = m => m.rt >= Math.max(REVEAL.flipAt, REVEAL.fly + REVEAL.stagger * m.results.length);
function spTurn(m, i) {
  if (m.flips[i] != null) return; const c = m.results[i], last = m.flips.filter(f => f == null).length === 1;
  m.flips[i] = m.rt; if (last && c.tier >= 5 && !SET.motion) m.slow = i;
  try { fgoalChime(c.tier >= 8 ? [659, 784, 1047] : c.tier >= 6 ? [659, 784] : [[392, 440, 494, 523, 587, 659][c.tier] || 659]); } catch (e) {}
}
function spTurnAll(m) { let k = 0; m.flips.forEach((f, i) => { if (f == null) m.flips[i] = m.rt + SLOTP.gap * k++; }); if (k) try { fgoalChime([523, 659]); } catch (e) {} }
{
  const base = updateGacha;
  updateGacha = (game, m, dt, ...a) => {
    if (!m || !m.results || !m.flips || m.allView || m.mileView) return base(game, m, dt, ...a);
    const take = (...k) => { const h = hit(...k); if (h) k.forEach(consume); return h; };
    if (m.t < m.intro) {   // the machine: a press goes to the cards, which land face down
      if (m.t > 300 && (take('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF') || mouse.click)) { mouse.click = false; m.t = m.intro; m.rt = 0; return; }
      return base(game, m, dt, ...a);
    }
    m.rt += dt; const end = spEnd(m);
    if (spTurned(m)) { if (m.t <= m.intro + end) m.t = m.intro + end + 1; return base(game, m, dt, ...a); }
    if (m.peek) { base(game, m, dt, ...a); m.t = m.intro + Math.min(m.rt, end - 1); return; }
    m.t = m.intro + Math.min(m.rt, end - 1); pachinkoTick(m, dt);
    if (!spReady(m)) { take('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF'); mouse.click = false; return; }
    if (take('Enter', 'Escape', 'KeyF') || clicked(SLOTP.all.x, SLOTP.all.y, SLOTP.all.w, SLOTP.all.h)) { mouse.click = false; spTurnAll(m); return; }
    if (take('Space', 'KeyJ')) { const i = m.flips.indexOf(null); if (i >= 0) spTurn(m, i); return; }
    if (mouse.click) { const i = speekRects(m).findIndex(R => mouse.x >= R.x - 6 && mouse.x < R.x + R.w + 6 && mouse.y >= R.y - 6 && mouse.y < R.y + R.h + 6); mouse.click = false; if (i >= 0) { if (m.flips[i] == null) spTurn(m, i); else if (spFlip(m, i) >= 1) m.peek = { c: m.results[i], at: performance.now() }; } }
  };
}
// a small plate with words, for the tags: NEW on orange, and what it fills on dark beside it, in one plate
function spTag(s, x, y, size = 7.5, more = '') {
  const w1 = textW(s, size) + 8, w2 = more ? textW(more, size) + 8 : 0, w = w1 + w2, x0 = x - w / 2;
  ctx.fillStyle = 'rgba(20,10,30,0.94)'; rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.fill(); ctx.save(); rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.clip(); ctx.fillStyle = '#b8461a'; ctx.fillRect(x0, y - 5.5, w1, 11); ctx.restore();
  ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 0.8; rrect(ctx, x0, y - 5.5, w, 11, 3); ctx.stroke(); text(s, x0 + w1 / 2, y + 0.3, '#fff6c8', size); if (more) text(more, x0 + w1 + w2 / 2, y + 0.3, '#ffe9a8', size);
}
{
  const base = drawSummonReveal;
  drawSummonReveal = (m, now) => {
    if (!m.flips) return base(m, now);
    const t = m.t, end = spEnd(m), done = spTurned(m); m.t = done ? Math.max(m.rt, end + 1) : Math.min(m.rt, end - 1); try { base(m, now); } finally { m.t = t; }
    const R = speekRects(m), wait = m.flips.some(f => f == null), touch = typeof TOUCH === 'object' && TOUCH.on, next = m.flips.indexOf(null), over = Q => mouse.x >= Q.x && mouse.x < Q.x + Q.w && mouse.y >= Q.y && mouse.y < Q.y + Q.h;
    if (wait && spReady(m)) R.forEach((Q, i) => { if (m.flips[i] != null) return; const h = !touch && over(Q), a = h ? 0.95 : i === next ? 0.45 + 0.35 * Math.sin(now / 320) : 0; if (a <= 0) return; ctx.strokeStyle = `rgba(255,233,168,${a})`; ctx.lineWidth = 2; rrect(ctx, Q.x - 3, Q.y - 3, Q.w + 6, Q.h + 6, 5); ctx.stroke(); });
    R.forEach((Q, i) => { const s = m.tags && m.tags.get(Q.c); if (s == null || spFlip(m, i) < 1) return; const bob = Math.sin(now / 520 + i * 1.3) * 2.2; spTag(s ? 'NEW' : 'NEW!', Q.x + Q.w / 2, Q.y + Q.h + 7 + bob, 7.5, s); });
    if (wait && m.rt > REVEAL.flipAt) { popupButton({ ...SLOTP.all, label: touch ? 'FLIP ALL' : 'FLIP ALL (Enter)', primary: true, col: '#ffd860' }, now); text(touch ? 'Tap a card to turn it' : 'Click a card, or Space', SLOTP.all.x + SLOTP.all.w / 2, SLOTP.all.y + SLOTP.all.h + 11, '#ffffff', 8); }
  };
}
// the pages with every card of a x100 wear the NEW too
{
  const base = drawAllCards;
  drawAllCards = (m, now) => {
    const r = base(m, now), V = m.allView; if (!m.tags || !V || !m.all) return r; const x0 = (VW - (ALLV.cols * (ALLV.w + ALLV.gx) - ALLV.gx)) / 2;
    m.all.slice(V.page * ALLV.per, (V.page + 1) * ALLV.per).forEach((c, i) => { if (m.tags.has(c)) spTag('NEW', x0 + (i % ALLV.cols) * (ALLV.w + ALLV.gx) + ALLV.w / 2, ALLV.top + Math.floor(i / ALLV.cols) * (ALLV.h + ALLV.gy) + ALLV.h + 1.5, 7); });
    return r;
  };
}

// ---------------------------------------------------------------- S13: how full each ceiling is (bigsummon.js drawMilePlate asks)
// after a summon the bar runs to its new place: a guaranteed card fills it to the end first, flashes, and starts again
function spBarAt(pr, k, now) {
  const to = k ? pr.pitySS || 0 : pr.pity || 0, B = SLOTP.bar; if (!B || B.pr !== pr) return { v: to, flash: 0 };
  if (!B.at) B.at = now; const t = now - B.at, e = (a, b) => slotEase(t, a, b), max = (k ? PITY_SS : PITY).n; if (t > 2200) { if (k) SLOTP.bar = null; return { v: to, flash: 0 }; }
  if (B.hit[k]) return t < 1100 ? { v: slotLerp(B.from[k], max, e(200, 900)), flash: t > 800 ? (t - 800) / 300 : 0 } : { v: to * e(1300, 1900), flash: Math.max(0, 1 - (t - 1100) / 400) };
  return { v: slotLerp(B.from[k], to, e(200, 1300)), flash: 0 };
}
function spBars(pr, x, y, w, now) {
  [['S', PITY, '#ffb020', '#fff0b0'], ['SS', PITY_SS, '#ff5a6a', '#ffd0c8']].forEach(([name, P, a, b], k) => {
    const Q = spBarAt(pr, k, now), yy = y + k * 9.6, h = 8.6, f = Math.max(0, Math.min(1, Q.v / P.n)), left = Math.max(1, P.n - Math.round(Q.v));
    ctx.fillStyle = '#0e0418'; rrect(ctx, x, yy, w, h, 3); ctx.fill(); ctx.save(); rrect(ctx, x, yy, w, h, 3); ctx.clip(); const g = ctx.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, mixCol(a, '#ffffff', 0.25)); g.addColorStop(1, mixCol(a, '#000000', 0.35)); ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.fillRect(x, yy, w * f, h); if (f > 0.02) { ctx.fillStyle = b; ctx.fillRect(x + w * f - 1, yy, 1, h); }
    ctx.globalAlpha = 1; if (Q.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${0.8 * Q.flash})`; ctx.fillRect(x, yy, w, h); } ctx.restore(); ctx.strokeStyle = hexA(a, 0.8); ctx.lineWidth = 0.8; rrect(ctx, x, yy, w, h, 3); ctx.stroke();
    text(`${name} in at most ${left}`, x + w / 2, yy + h / 2 + 0.3, '#ffffff', 7);
  });
}

;
// ==== js/visit.js ====
'use strict';
// VISITING WORLDS (2026-12-26, the user: "i joined the raid room and sent me into a randoms person world, i want to turn that into a
// feature", then "build all": V1-V10 of VISIT_IDEAS.md). The server's side is in tools/serve.py (/net/vis*, /visit/*).
//   1 WANDER       a hub tile, a stone archway by Hearthvale's bridge and (10) one that opens now and then in the Wilds. It drops you
//                  into a random hunter's world as a friendly guest: online co-op (net.js), joined with ?visit=1.
//   2 OPEN MY WORLD  a switch on the WANDER screen, off until you turn it on. One visitor at a time; you can send them home or block them.
//   3 SAFETY       a visitor can't trade, duel, start runs, take drops, or farm (but may water a dry crop), and makes no monster
//                  harder. Words are the ready-made phrases and emotes. Their EXP from one kill is capped.
//   4 ECHOES       nobody on? Then a hunter's ECHO: a copy of their hero and home, sent while their world was open. Marked ECHO.
//   5 TOGETHER     one goal a visit: 20 monsters or a mini boss. Both are paid.
//   6 GIFTS        a flower, a meal or a note from a list, left for the host: it comes to them by letter.
//   7 VISITOR BOOK who came and what they left: a tab here, and a book on a little stand at home.
//   8 STAMPS       one for every different world; titles at 5, 20 and 50.
//   9 RAID TOGETHER  both go from the visit straight into one new raid room.
// WHO IS WHO: every game has a secret (localStorage zch_visit_key), sent only to the game server; others only see its hash, the id.
// pr.visit = { open, book: [], stamps: { id: {n, lv, c, k} }, rec: [ids], gd: { id: day }, got: [gift ids], ... }. Profiles are sent to other
// players, so the secret and the list of blocked hunters are kept outside them.
const VIS = {
  col: '#8fd8ff', key: 'Slash', cap: 0.05, book: 40, stamps: 400, wait: 240,
  goal: { need: 20, text: '20 foes or a mini boss', gold: 700, coins: 2, exp: 0.1, paidDay: 5 },
  hall: { x: -204, y: -34 },   // the archway on the sand, from Hearthvale's west gate
  wild: { every: 60000, chance: 0.3, ms: 180000, reach: 34 },
  btn: { x: 185, y: 42, w: 40, h: 13 },
  echo: { near: 46, lost: 380, see: 190, up: 6000, share: 20 * 3600e3 },
};
const VIS_NOTES = ['What a lovely home!', 'Thank you for the hunt!', 'Your farm looks wonderful.', 'Rest well tonight.', 'Good luck out there!', 'I will come by again.', 'Your hero looks amazing.', 'Stay warm, stay brave.'];
const VIS_MEALS = ['pumpsoup', 'fishstew', 'cheesetoast', 'carrotcake', 'bread'];
ITEMS.visflower = { name: "Visitor's Flower", icon: 17, kind: 'rare', hunger: 0, sell: 60, desc: 'Somebody walked through your world and left this for you.' };
const visPr = pr => { const V = pr.visit = pr.visit || {}; for (const k of ['book', 'rec', 'got']) if (!Array.isArray(V[k])) V[k] = []; for (const k of ['stamps', 'gd']) if (!V[k] || typeof V[k] !== 'object') V[k] = {}; return V; };
const visLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
const visSs = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; };
let visKeyMem = null;
function visKey() {
  if (visKeyMem) return visKeyMem; let k = visLs('zch_visit_key');
  if (!/^[a-z0-9]{32}$/.test(k || '')) { k = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); visLs('zch_visit_key', k); }
  return (visKeyMem = k);
}
const visBlk = () => { try { const L = JSON.parse(visLs('zch_visit_blk') || '[]'); return Array.isArray(L) ? L.filter(b => b && b.i) : []; } catch (e) { return []; } };
const visBlkSet = L => visLs('zch_visit_blk', JSON.stringify(L.slice(-60)));
const visBlkIds = () => visBlk().map(b => b.i);
const visPost = (path, body) => fetch(srvUrl('visit/' + path), { method: 'POST', body: JSON.stringify(Object.assign({ k: visKey() }, body)) }).then(r => (r.ok ? r.json() : r.json().catch(() => ({})).then(j => { throw Object.assign(new Error(j.err || 'no answer'), { code: r.status }); })));
const visName = game => netName(game.profile);
const visClass = c => (CLASSES[c] ? className(c) : 'Hunter');
const visClean = s => String(s || 'A hunter').slice(0, 24);
const visHosting = game => { const N = game.net; return N && N.role === 'host' && N.visit ? N.visit : null; };
const visMute = (game, fn) => { const t = game.toast; game.toast = () => {}; try { return fn(); } finally { game.toast = t; } };

// ---------------------------------------------------------------- THE ARCHWAY: the game's own carved stone gate (evilgate.js) with a calm blue whirl
let VIS_WHIRL = null;
function visArch(x, y, now, k = 1) {
  const A = evilDoorArt(); if (!A) return 0;
  const C = VIS_WHIRL = VIS_WHIRL || Object.assign(document.createElement('canvas'), { width: A.w, height: A.h }), at = Math.floor(now / 50);
  if (C.at !== at) {
    C.at = at; const q = C.getContext('2d'), cx = A.w / 2, cy = A.h * 0.62;
    q.globalCompositeOperation = 'source-over'; q.fillStyle = '#06283c'; q.fillRect(0, 0, A.w, A.h);
    for (let n = 0; n < 90; n++) { const t = n / 90, a = t * Math.PI * 5 - now / 900 + (n % 2) * Math.PI, rr = 2 + t * 22; q.fillStyle = n % 2 ? `rgba(150,235,255,${0.85 - t * 0.55})` : `rgba(80,190,170,${0.85 - t * 0.5})`; q.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 1.25), 2, 2); }
    q.fillStyle = '#f0ffff'; q.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
    q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0);
  }
  const w = Math.round(A.w * k), h = Math.round(A.h * k), X = Math.round(x - w / 2), Y = Math.round(y + 3 * k - h);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.frame, X, Y, w, h); ctx.drawImage(C, X, Y, w, h); ctx.restore(); return h;
}
function visArchWorld(w, x, y, now, near) {
  ctx.fillStyle = 'rgba(20,40,60,0.22)'; ctx.fillRect(x - 17, y, 34, 3); ctx.fillRect(x - 13, y + 3, 26, 1);
  const h = visArch(x, y, now);
  for (let i = 0; i < 4; i++) { const q = (now / 2600 + i / 4) % 1; ctx.save(); ctx.globalAlpha = Math.sin(q * Math.PI) * 0.8; ctx.fillStyle = i % 2 ? '#ffffff' : VIS.col; ctx.fillRect(Math.round(x + Math.sin(i * 2.3 + now / 1500) * 10), Math.round(y - 8 - q * 38), 1, 1); ctx.restore(); }
  (w.nightDraw = w.nightDraw || []).push(() => {
    text('Wander', x, y - h - 4, VIS.col, 8);
    if (near) { const s = 'Enter: visit a world', wd = textW(s, 7.5) + 12; ctx.fillStyle = 'rgba(14,9,20,0.84)'; rrect(ctx, x - wd / 2, y + 8, wd, 13, 4); ctx.fill(); text(s, x, y + 15, '#ffffff', 7.5); }
  });
}
const visHallAt = () => ({ x: TOWN_OX + VILLAGE.west[0] * T + VIS.hall.x, y: TOWN_OY + VILLAGE.west[1] * T + VIS.hall.y });
const visOut = game => { const w = game.world; return !!(w && game.scene === 'world' && w.overworld && !w.interior && !w.home && !w.cave && !w.rift && w.player && !w.player.dead); };
// the archway the hero stands at: { x, y } or null
function visNearArch(game) {
  if (!visOut(game) || (game.net && game.net.role === 'guest')) return null; const w = game.world, p = w.player, L = [visHallAt()];
  if (w.sw) for (const S of w.sw.L) if (S.kind === 'wander' && !S.gone) L.push(S);
  return L.find(q => Math.hypot(q.x - p.x, q.y - p.y) < VIS.wild.reach) || null;
}
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items), g = window.GAME, p = w && w.player;
    if (g && p && w.overworld && !w.interior && !w.home) {
      const near = !g.menu && visNearArch(g), L = [visHallAt()]; if (w.sw) for (const S of w.sw.L) if (S.kind === 'wander' && !S.gone) L.push(S);
      for (const q of L) if (Math.abs(q.x - p.x) < 440 && Math.abs(q.y - p.y) < 340) items.push({ y: q.y, draw: () => visArchWorld(w, q.x, q.y, now, !!near && near.x === q.x && near.y === q.y) });
    }
    return r;
  };
}
// ---- 10 A SURPRISE ARCHWAY in a side zone of the Wilds: once a game day at most, three minutes, a mark on the radar and nothing more
SW_INFO.wander = ['a gate to another world', VIS.col];
function visWildTick(game, dt) {
  const w = game.world, pr = game.profile; if (!visOut(game) || !swOn(game, w) || inTown(w.player.x) || (game.net && game.net.visit) || invLive(game) || game.omg) return;
  if ((game.visWildT = (game.visWildT ?? VIS.wild.every) - dt) > 0) return; game.visWildT = VIS.wild.every;
  const V = visPr(pr); if (V.wd === (pr.day || 0) || Math.random() > VIS.wild.chance) return;
  const S = swRoll(game, w, 'wander'); if (S && S.kind === 'wander') { S.wait = VIS.wild.ms; V.wd = pr.day || 0; }
}

// ---------------------------------------------------------------- THE WANDER SCREEN: tabs WANDER, VISITOR BOOK, STAMPS
function wanderMenu(tab = 0) { return { type: 'wander', tab, cur: 0, scroll: 0, t: 0 }; }
const VIS_CLOSE = { x: PM.x + PM.w - 92, y: PM.y + PM.h - 26, w: 78, h: 17, label: 'CLOSE  [Esc]' };
const visIcon = (n, dy = 0) => (x, y) => iconCentered('items', homeIcon(n), x, y + dy, 17);
// (2026-12-31, the user: "i hate these icons": the pictures of the WANDER, TOGETHER and VISIT pages, tools/build_together_icons.py)
const VIC = { planet: visIcon(66), boss: visIcon(15), hunter: visIcon(16), sword: visIcon(19), cup: visIcon(59), gifts: visIcon(60), glass: visIcon(61), open: visIcon(62), shut: visIcon(63), face: visIcon(64), block: visIcon(65), go: visIcon(57), map: visIcon(58), flower: visIcon(17), meal: visIcon(12), note: (x, y) => crLetter(x, y, 1.5) };
const visAgo = at => { const m = (Date.now() - at) / 60000; return m < 60 ? 'just now' : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 2880 ? 'yesterday' : `${Math.floor(m / 1440)} days ago`; };
const VIS_TITLES = [['vis5', 'Wanderer', 0, 5, ['swift']], ['vis20', 'World Walker', 2, 20, ['swift', 'regen']], ['vis50', 'Friend of Many Worlds', 3, 50, ['swift', 'regen', 'mana', 'evade']]];
const visStamps = pr => Object.keys((pr.visit && pr.visit.stamps) || {}).length;
for (const [id, name, tier, need, pas] of VIS_TITLES) { const t = { id, name, tier, how: `Visit ${need} different hunters' worlds (WANDER)`, prog: pr => [visStamps(pr), need] }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }
const visGiftWord = b => (b.i === 'flower' ? 'left a flower' : b.i === 'meal' ? 'left a warm meal' : b.i === 'note' ? `"${VIS_NOTES[b.k] || VIS_NOTES[0]}"` : 'came by');
function wanderRows(game, m) {
  const pr = game.profile, V = visPr(pr);
  if (m.tab === 1) return V.book.map(b => ({ name: `${visClean(b.n)} · Lv ${b.lv}`, sub: `${visClass(b.c || 0)} · ${visGiftWord(b)}`, right: visAgo(b.at), rightCol: '#c9c1a8', draw: VIC[b.i === 'flower' || b.i === 'meal' || b.i === 'note' ? b.i : 'hunter'] }));
  if (m.tab === 2) return Object.values(V.stamps).sort((a, b) => b.at - a.at).map(s => ({ name: `${visClean(s.n)}'s world`, sub: `Lv ${s.lv} ${visClass(s.c || 0)}${s.k > 1 ? ` · ${s.k} visits` : ''}`, right: visAgo(s.at), rightCol: '#c9c1a8', draw: VIC.go }));
  const n = m.count, B = visBlk();
  return [
    { id: 'go', name: 'VISIT A WORLD', col: '#c8f0ff', sub: n == null ? 'A random hunter near your level' : n ? `${n} world${n === 1 ? '' : 's'} open right now` : 'Nobody is open right now: you will meet an echo, a copy of a real hunter', draw: (x, y) => visArch(x, y + 9, performance.now(), 0.36) },
    { id: 'open', name: 'OPEN MY WORLD', sub: V.open ? 'Hunters may drop in, one at a time. Your echo greets them while you are away' : 'Off: nobody can visit you', right: V.open ? 'ON' : 'OFF', rightCol: V.open ? '#8fffb0' : '#c9c1a8', draw: V.open ? VIC.open : VIC.shut },
    { id: 'crowd', name: 'TOGETHER', col: '#ffe9a8', sub: 'World damage, the weekly league, the world boss, friends and notes', draw: VIC.hunter },   // (crowd.js)
    ...B.map(b => ({ id: 'unblk', b, name: `Blocked: ${visClean(b.n)}`, sub: 'They cannot visit you. Enter: unblock', draw: VIC.block, dim: true })),
  ];
}
MAIN_MENU_UPDATE.wander = (game, m, dt) => {
  m.t += dt; const rows = wanderRows(game, m), N = panelNav(m, rows.length, 3);
  if (!m.asked && invServer()) { m.asked = true; netApi('viscount').then(r => { m.count = r.open; }).catch(() => {}); visMail(game); }
  if (N.back || btnHit(VIS_CLOSE)) { game.closeMenu(); return; }
  if (!N.ok || m.tab || m.t < 250) return; const r = rows[m.cur]; if (!r) return;
  if (r.id === 'go') visFind(game);
  else if (r.id === 'open') visSwitch(game);
  else if (r.id === 'crowd') game.openMenu(crowdMenu());
  else if (r.id === 'unblk') { visBlkSet(visBlk().filter(b => b.i !== r.b.i)); game.toast(`${visClean(r.b.n)} may visit again`, VIS.col); visChanged(game); }
};
MAIN_MENU_DRAW.wander = (game, m, now) => {
  const s = visStamps(game.profile), next = VIS_TITLES.find(t => s < t[3]);
  panelMenu(m, { title: 'WANDER', tabs: ['WANDER', 'VISITORS', 'STAMPS'], rows: wanderRows(game, m), buttons: [VIS_CLOSE],
    empty: m.tab === 1 ? 'No visitors yet. Open your world and somebody may drop in.' : 'No stamps yet. Every new world you visit gives one.',
    info: m.tab === 2 ? (next ? `${s} world${s === 1 ? '' : 's'} · ${next[1]} at ${next[3]}` : `${s} worlds · every title earned`) : '' }, now);
};
function visSwitch(game) {
  const V = visPr(game.profile);
  if (V.open) { V.open = false; game.save(); visShut(game); game.toast('Your world is closed to visitors', '#c9c1a8'); visEchoOff(game); return; }
  if (!invServer()) { game.toast('No game server here: visits need to be online', '#ffb07a'); return; }
  zAsk({ title: 'OPEN YOUR WORLD?', name: 'Other hunters may drop in, one at a time', nameCol: VIS.col, col: VIS.col, yes: 'OPEN', no: 'NOT NOW',
    lines: ['They see your hero name, your hero and your home.', 'They cannot take, break or hurt anything, or type to you.', 'While you are away they meet your echo, a saved copy.', 'You can send them home, block them, or close again.'],
    onYes: () => { V.open = true; game.save(); game.toast('Your world is open to visitors', VIS.col); visEchoShare(game, true); } });
}
function visChanged(game) { const N = game.net; if (N) N.visSaid = null; const V = visPr(game.profile); if (V.open) visEchoShare(game, true); }

// ---------------------------------------------------------------- 1 LOOKING FOR A WORLD
function visWhyNot(game) {
  if (game.net && game.net.role === 'guest') return 'You are already visiting';
  if (typeof coopOn === 'function' && coopOn(game)) return 'Not while two play on one screen';
  if (invLive(game) || game.omg || game.riv) return 'Finish the fight first';
  if (game.net && Object.keys(game.net.guests || {}).length) return 'You have company in your own world';
  if (!invServer()) return 'No game server here: visits need to be online';
  return '';
}
function visFind(game) {
  const why = visWhyNot(game); if (why) { game.toast(why, '#ffb07a'); return; }
  if (game.visEcho) visEchoEnd(game, true);
  const m = { type: 'visfind', t: 0, msg: 'Looking for a world…' }, V = visPr(game.profile), lv = game.profile.lv || 1; game.openMenu(m);
  const on = () => game.menu === m && !m.done;
  netApi('visfind?pv=' + NET_PROTO.v + '&pmin=' + NET_PROTO.min, { k: visKey(), lv, blk: visBlkIds(), not: V.rec })
    .then(r => { if (!on()) return; m.done = true; m.msg = `${visClean(r.name)}'s world is open…`; setTimeout(() => { if (game.menu === m) visGo(game, r); }, 700); })
    .catch(e => {
      if (!on()) return;
      if (e !== 404) { m.msg = 'The game server did not answer. Try again in a moment'; m.done = true; return; }
      m.msg = 'Nobody is open right now · listening for an echo…';
      visPost('meet', { lv, not: V.rec.concat(visBlkIds()) }).catch(() => fetch(srvUrl('invboard/echo?lv=' + lv + '&rid=' + encodeURIComponent(invRid()))).then(x => (x.ok ? x.json() : null)).then(E => {
        if (!E || !E.name || !CLASS_PICKS().includes(Number(E.cls))) throw 0;
        return { id: '', plain: true, p: { cls: Number(E.cls), lv: clamp(E.lv | 0 || 1, 1, LV_TOP), look: Object.assign({}, E.look && typeof E.look === 'object' ? E.look : {}, { name: visClean(E.name) }) } };
      })).then(E => { if (!on()) return; m.done = true; m.msg = `An echo answers: ${visClean(E.p.look.name)}, Lv ${E.p.lv}`; setTimeout(() => { if (game.menu === m) visEchoGo(game, E); }, 900); })
        .catch(() => { if (on()) { m.done = true; m.msg = 'No worlds and no echoes yet. Open yours, and be the first!'; } });
    });
}
MAIN_MENU_UPDATE.visfind = (game, m, dt) => { m.t += dt; if (hit('Escape', 'Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) game.closeMenu(); };
function visPanel(title, msg, sub, now, cancel, dark = 0.86) {
  ctx.fillStyle = `rgba(6,8,14,${dark})`; ctx.fillRect(0, 0, VW, VH); const B = { x: VW / 2 - 150, y: 120, w: 300, h: 126 };
  ctx.fillStyle = 'rgba(40,26,17,0.96)'; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.strokeStyle = hexA(VIS.col, 0.8); ctx.lineWidth = 1.2; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
  goldText(title, VW / 2, B.y + 20, 13, { spacing: 1 }); wrap(msg, B.w - 30, 8).slice(0, 2).forEach((s, i) => text(s, VW / 2, B.y + 44 + i * 10, '#e8e2cf', 8));
  for (let i = 0; i < 4; i++) { ctx.fillStyle = Math.floor(now / 260) % 4 === i ? VIS.col : 'rgba(200,190,170,0.3)'; ctx.fillRect(VW / 2 - 21 + i * 12, B.y + 68, 6, 6); }
  text(sub, VW / 2, B.y + 87, '#c9c1a8', 7); if (cancel) popupButton({ x: VW / 2 - 50, y: 222, w: 100, h: 18, label: cancel }, now);
}
MAIN_MENU_DRAW.visfind = (game, m, now) => visPanel('WANDER', m.msg, 'You visit as a friendly guest. Leave whenever you like', now, 'CANCEL  [Esc]');
function visRec(pr, id) { if (!id) return; const V = visPr(pr); V.rec = V.rec.filter(i => i !== id).concat(id).slice(-6); }
function visStamp(game, s) {
  if (!s.id) return; const V = visPr(game.profile), O = V.stamps[s.id], first = !O;
  V.stamps[s.id] = { n: s.name, lv: s.lv, c: s.cls || 0, at: Date.now(), k: ((O && O.k) || 0) + 1 };
  const ids = Object.keys(V.stamps); if (ids.length > VIS.stamps) delete V.stamps[ids.sort((a, b) => V.stamps[a].at - V.stamps[b].at)[0]];
  if (first) { const n = ids.length; setTimeout(() => game.toast(`World stamp ${n}: ${s.name}'s world`, VIS.col), 2500); }
  game.save();
}
function visGo(game, r) {
  const pr = game.profile, w = game.world, from = game.scene === 'world' ? 'world' : 'hub';
  if (from === 'world') spotKeep(game);
  visRec(pr, r.id); visShut(game); if (game.inv) invShut(game); game.save(); if (typeof saveFlush === 'function') saveFlush();
  visSs('zch_vis_used', null); visSs('zch_visit', JSON.stringify({ name: visClean(r.name), id: r.id, lv: r.lv, from })); visSs('zch_cross', JSON.stringify({ v: 1, d: 'in', name: visClean(r.name), lv: r.lv, at: Date.now() }));
  location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&visit=1`);
}

// ---------------------------------------------------------------- THE VISITOR'S SIDE
// (net.js netGuestBoot) true: go in. A crossing is used once, so a reload brings you home instead of back in
function visBoot(game, room) {
  let V = null; try { V = JSON.parse(visSs('zch_visit') || 'null'); } catch (e) {}
  if (!V || visSs('zch_vis_used') === room) { location.replace(zchHref('index.html')); return false; }
  visSs('zch_vis_used', room); game.visGuest = { name: visClean(V.name), id: String(V.id || ''), lv: V.lv || 1, at: performance.now() }; return true;
}
function visHome(game, why) {
  if (game.visLeaving) return; game.visLeaving = true; const N = game.net;
  if (N && N.gid) { if (!N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); saveGame(netMine(game)); if (typeof saveFlush === 'function') saveFlush(); N.lost = 1; }
  visSs('zch_cross', JSON.stringify({ v: 1, d: 'home', why: why || '', at: Date.now() })); visSs('zch_vis_why', why || '');
  location.replace(zchHref('index.html?visback=1'));
}
function visBackBoot(g) {
  if (g.visBackDone || netParams().get('visback') !== '1') return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!g.world || g.scene !== 'title') return true;
  g.visBackDone = true; try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}
  if (!g.saved) return false;
  let V = {}; try { V = JSON.parse(visSs('zch_visit') || '{}') || {}; } catch (e) {}
  const why = visSs('zch_vis_why'); visSs('zch_vis_why', null); visSs('zch_visit', null);
  g.profile = g.saved; g.closeMenu(); if (V.from === 'world') g.goAdventure(); else g.goHub(); if (why) g.toast(why, VIS.col);
  return true;
}
{ const ut = MAIN_MENU_UPDATE.title; MAIN_MENU_UPDATE.title = (g, m2, d) => { if (visBackBoot(g)) return; ut(g, m2, d); }; }
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, m) => {
    const G = game.visGuest, r = base(game, N, m), s = N.snap; if (!G || !r || !s || game.visLeaving) return r;   // (m may be a small picture, only the changes: N.snap is the whole of it, netpack.js)
    if (s.host && s.host.look) s.host.look.name = G.name;   // (the name as the server passed it: no rude ones)
    if (s.host) { G.cls = s.host.cls; G.lv = s.host.lv || G.lv; }
    const X = s.vs; if (!X || X.id !== N.gid) return r; N.visit = { ...G, done: X.done };
    if (!G.stamped && G.cls != null) { G.stamped = true; bumpStat('visits'); visStamp(game, { id: G.id, name: G.name, lv: G.lv, cls: G.cls }); }
    if (X.bye) { visHome(game, `${G.name} said goodnight`); return r; }
    if (X.raid && !G.raid) {
      G.raid = true; game.visLeaving = true; saveGame(netMine(game)); if (typeof saveFlush === 'function') saveFlush(); visSs('zch_or_try', null); N.lost = 1;
      location.href = zchHref(`index.html?join=${X.raid.room}&seed=${X.raid.seed}&raid=1`); return r;
    }
    if (X.ask && X.ask !== G.asked && !game.menu) { G.asked = X.ask; zAsk({ title: 'RAID TOGETHER?', name: `${G.name} asks you along`, nameCol: VIS.col, col: VIS.col, yes: "LET'S GO", no: 'NOT NOW', lines: ['You both go to one raid room. From there, home.'], onYes: () => netPlaySend(game, { t: 'vis', k: 'raidyes' }), onNo: () => netPlaySend(game, { t: 'vis', k: 'raidno' }) }); }
    return r;
  };
}
// the raid room, or the world visited, isn't on the screen yet: a calm waiting screen instead of a stranger's town (the user, 2026-12-26)
function visWaiting(game) {
  const N = game.net, w = game.world, q = !N && game.netJoining && game.scene === 'title' && netParams(); if (q) return q.get('raid') === '1' ? 'raid' : q.get('visit') === '1' ? 'visit' : '';   // (still joining: the title never shows in between)
  if (!N || N.role !== 'guest' || game.scene !== 'world' || !w) return '';
  if (game.visLeaving) return 'visit';
  if (game.oraidGuest) return orIn(game) && w.player ? ((N.visSeen = true), '') : N.visSeen ? '' : 'raid';
  if (!game.visGuest) return '';
  if (N.visSeen) return ''; if (N.applied && w.player && w.actors.includes(w.player) && !N.away) { N.visSeen = true; return ''; } return 'visit';
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const N = game.net, G = game.visGuest; if (game.visLeaving) return;
    const W = visWaiting(game);
    if (W) {
      if (hit('Escape', 'Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) { if (G) visHome(game, ''); else { N.lost = 1; netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.replace(zchHref('index.html')); } return; }
      pressed.clear(); mouse.click = false; N.visWaitT = (N.visWaitT || 0) + dt;
      // (pictures come, but of the host's own world and not a raid room: that room isn't one any more, so another is looked for)
      N.visWrong = W === 'raid' && N.snap && !N.lost ? (N.visWrong || 0) + dt : 0;
      if (N.visWrong > 5000) { N.visWrong = -1e9; if (orAnew(game)) return; game.toast('That raid room has closed · try ONLINE RAID again', '#ffb07a'); N.lost = 1; return; }
      if (G && N.visWaitT > 25000) { visHome(game, `${G.name} could not be reached`); return; }
      return base(game, dt);
    }
    if (G) {
      if (N.lost > 1200) { visHome(game, `${G.name}'s world has closed for now`); return; }
      if (!N.lost && performance.now() - N.heard > 30000) { visHome(game, `Lost touch with ${G.name}'s world`); return; }
      const wheel = (game.netChat && game.netChat.open) || (game.netEmote && game.netEmote.open);
      if (!wheel && (hit('Escape') || visBtnHit(game))) { pressed.clear(); mouse.click = false; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(visMenu('guest')); return; }
    }
    return base(game, dt);
  };
}
{ const base = netGuestRoomGone; netGuestRoomGone = (game, N, code) => { if (game.visGuest && code !== 410) { visHome(game, `${game.visGuest.name}'s world has closed for now`); return; } return base(game, N, code); }; }
{ const base = netGuestBoot; netGuestBoot = game => { const r = base(game); if (game.visGuest && !game.visBt) { game.visBt = true; game.backToTitle = () => visHome(game, ''); } return r; }; }
// EXP from one kill is capped for a visitor, so a new hero in a strong hunter's world doesn't leap ahead (the goal's pay is not)
let visPaying = false;
{ const base = netGainExp; netGainExp = (game, n) => base(game, game.visGuest && !visPaying ? Math.min(n, Math.ceil(expNeed(game.profile.lv || 1) * VIS.cap)) : n); }

// ---------------------------------------------------------------- 2 and 3 THE HOST'S SIDE
function visBusy(game) {
  const w = game.world; return game.scene !== 'world' || !w || !w.player || !!w.visHome || !!w.arena || !!w.rift || !(w.home || (w.overworld && !w.interior)) || !!invLive(game) || !!game.omg || !!game.riv || !!game.visRaiding
    || (typeof coopOn === 'function' && coopOn(game)) || Object.keys(game.net.guests).length > 0 || (typeof fdActive === 'function' && !!game.profile.firstDay && fdActive(game.profile));
}
function visOpenRoom(game) {
  game.visOpening = true; game.visTry = performance.now() + 30000; netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: game.profile }).then(r => {
    game.visOpening = false;
    if (game.net || game.scene !== 'world' || !visPr(game.profile).open) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, visMine: true };
    addEventListener('pagehide', () => { if (game.net && game.net.room === r.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + r.room))); });
    if (game.inv && game.inv.offline) { game.inv.offline = false; invAnnounce(game); }   // (the pact was waiting for the server too: it shares this room)
  }).catch(() => { game.visOpening = false; });
}
function visHostTick(game) {
  const pr = game.profile; if (!pr || !pr.visit) return; const V = pr.visit, N = game.net, now = performance.now();
  if (N && N.role === 'guest') return;
  if (!V.open) { if (N && N.visOn) visShut(game); return; }
  if (!invServer()) return;
  if (!N) {
    if (game.scene !== 'world' || !game.world || game.visOpening || now < (game.visTry || 0) || (typeof coopOn === 'function' && coopOn(game))) { if (game.scene !== 'world') game.visIn = 0; return; }
    game.visIn = game.visIn || now;   // (the pact opens its own room first, and this one shares it)
    if (now - game.visIn > (invPr(pr).mode === 'on' && !(game.inv && game.inv.offline) ? 9000 : 2500)) visOpenRoom(game);
    return;
  }
  if (N.role !== 'host' || N.oraid || N.taken) return;
  if (!N.visMine && !(game.inv && game.inv.mine)) { if (N.visOn) { N.visOn = false; N.visSaid = null; netApi('visclose?room=' + N.room, {}).catch(() => {}); } return; }   // (a room opened for friends: theirs alone)
  const open = !visBusy(game), said = `${open}|${N.room}|${pr.lv}|${visBlkIds().length}`;
  if (said === N.visSaid && now - (N.visAt || 0) < 45000) return; N.visSaid = said; N.visAt = now; N.visOn = true;
  netApi('visopen?room=' + N.room, { k: visKey(), open, only: false, lv: pr.lv || 1, name: visName(game), seed: WORLD_SEED, blk: visBlkIds() }).catch(() => { N.visSaid = null; });
}
// the trip is over, or the switch went off: visitors go home and the room closes, unless the pact or friends are using it
function visShut(game) {
  const N = game.net; if (!N || N.role !== 'host' || !(N.visMine || N.visOn)) return;
  if (N.visit) visKick(game, N.visit.gid);
  if (N.visOn) { N.visOn = false; N.visSaid = null; netApi('visclose?room=' + N.room, {}).catch(() => {}); }
  if (!N.visMine) return;
  if (game.inv) { game.inv.mine = true; N.visMine = false; return; }   // (the pact keeps it, and closes it with itself)
  if (Object.keys(N.guests).length) return;
  netApi('leave?room=' + N.room, {}).catch(() => {}); game.net = null;
}
function visKick(game, gid) {
  const N = game.net; if (!N || !N.guests[gid]) return;
  netApi(`leave?who=guest&gid=${gid}&room=${N.room}`, {}).catch(() => {}); netGuestGone(game, gid);
}
// (told first, so their screen says goodnight and takes them home itself)
function visSendHome(game, block) {
  const N = game.net, X = visHosting(game); if (!X || N.visBye) return; N.visBye = true;
  if (block) { visBlkSet(visBlk().filter(b => b.i !== X.id).concat({ i: X.id, n: X.name })); visChanged(game); }
  game.toast(block ? `${X.name} is blocked and on the way home` : `${X.name} is on the way home`, VIS.col);
  setTimeout(() => { if (game.net === N) visKick(game, X.gid); }, 1500);
}
const visIs = (game, pid) => { const N = game.net, G = N && N.guests && N.guests[pid]; return !!(G && G.vis); };
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const id = prof && prof.visitor; if (!id) return base(game, gid, prof);
    const N = game.net, V = visPr(game.profile), old = Object.values(N.guests).find(G => G.vis === id && G.gid !== gid); if (old) visMute(game, () => netGuestGone(game, old.gid));
    delete prof.visitor;
    if (!V.open || visBlkIds().includes(id) || Object.keys(N.guests).some(g => g !== gid) || invLive(game)) { netApi(`leave?who=guest&gid=${gid}&room=${N.room}`, {}).catch(() => {}); return; }
    const name = visClean(netName(prof)), g = VIS.goal, back = N.visLast && N.visLast.id === id && performance.now() - N.visLast.at < 90000 ? N.visLast : null;
    N.visit = back ? { ...back, gid } : { gid, id, name, lv: prof.lv || 1, cls: prof.cls || 0 };   // (a dropped line that comes back is the same visit)
    N.visBye = N.visAsk = N.visRaid = null;
    N.pq = N.visit.done ? [] : (back && back.pq) || [{ id: (N.pqSeq = (N.pqSeq || 0) + 1), kind: 'kill', need: g.need, have: 0, text: g.text }];
    visMute(game, () => base(game, gid, prof)); const G = N.guests[gid]; if (!G) { N.visit = null; return; } G.vis = id; visTag(game, gid);
    if (back) return;
    game.toast(`${name} (Lv ${prof.lv || 1}) dropped in to visit`, VIS.col); try { fgoalChime([392, 523, 659]); } catch (e) {}
    visBook(game, { id, n: name, lv: prof.lv || 1, c: prof.cls || 0 });
  };
}
function visTag(game, gid) { const w = game.world, a = w && netGuestActor(w, gid), X = visHosting(game); if (a && X) { a.label = X.name; a.marker = VIS.col; } }
{ const base = netSpawnGuest; netSpawnGuest = (game, w, G) => { const a = base(game, w, G); if (a && G.vis) visTag(game, G.gid); return a; }; }
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const N = game.net, G = N.guests[gid]; if (!G || !G.vis) return base(game, gid); const X = N.visit;
    visMute(game, () => base(game, gid)); if (X && X.gid === gid) { N.visLast = { ...X, pq: N.pq, at: performance.now() }; N.visit = null; N.pq = []; N.visBye = N.visAsk = null; }
    if (X && !game.visRaiding) game.toast(`${X.name} went home`, VIS.col); if (game.menu && game.menu.type === 'vismenu' && game.menu.who === 'host') game.closeMenu(); game.save();
  };
}
{ const base = netRemember; netRemember = (game, prof) => { if (game.visGuest || (game.net && game.net.visit) || (prof && prof.visitor)) return; return base(game, prof); }; }
{ const base = netSnapshot; netSnapshot = (game, w) => { const S = base(game, w), N = game.net, X = N && N.visit; if (X) S.vs = { id: X.gid, bye: N.visBye || undefined, ask: N.visAsk || undefined, raid: N.visRaid || undefined, done: X.done || undefined }; return S; }; }
// what a visitor asks of the host's game, beyond their keys: watering, fishing, words and the visit's own messages. Nothing else
{ const base = netTradeMsg; netTradeMsg = (game, from, m) => (visHosting(game) ? undefined : base(game, from, m)); }
{ const base = netDuelMsg; netDuelMsg = (game, from, m) => (visHosting(game) ? undefined : base(game, from, m)); }
{ const base = netPlayMsg; netPlayMsg = (game, from, m) => { if (m && m.t === 'vis') { if (visIs(game, from)) visMsg(game, from, m); return; } if (visHosting(game) && (!m || m.t !== 'fish')) return; return base(game, from, m); }; }
{
  const base = netFarmHelp;
  netFarmHelp = (game, gid) => {
    if (!visIs(game, gid)) return base(game, gid);
    const w = game.world, a = netGuestActor(w, gid), me = w.player; if (!a || !w.overworld || w.interior) return; let i = -1; w.player = a; try { i = nearPlot(w); } finally { w.player = me; }
    const pr = game.profile, P = i >= 0 && farmOf(pr)[i]; if (P && P.crop && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) < 1 && !plotWet(P)) base(game, gid);
  };
}
{ const base = netRollScan; netRollScan = (game, w) => (game.net && game.net.visit ? undefined : base(game, w)); }
{ const base = netTradeKey; netTradeKey = (game, w) => { if (game.visGuest || visHosting(game)) { game.toast('No trades or duels on a visit. A visitor can leave a gift', '#c9c1a8'); return true; } return base(game, w); }; }
{ const base = netHomeInvite; netHomeInvite = (game, w) => (game.visGuest ? false : base(game, w)); }
{ const base = netPlaySend; netPlaySend = (game, m) => { if (game.visGuest && m && m.t !== 'vis' && m.t !== 'fish') { game.toast(`Only ${game.visGuest.name} can start that here`, '#c9c1a8'); return; } return base(game, m); }; }
// the host's menus don't stop the visitor: the world goes on (and nothing can hurt the host while they read)
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    const r = base(game, w, dt);
    try { const N = game.net; if (game.menu && N && N.visit && game.scene === 'world' && w === game.world && !invLive(game)) { const I = netGuestInputs(game, w, false, dt); if (w.player) w.player.invuln = Math.max(w.player.invuln || 0, 400); stepWorld(w, dt, a => (a.netGid ? (I && I[a.netGid]) || NO_INPUT : NO_INPUT)); } } catch (e) { console.warn('visit under a menu', e); }
    return r;
  };
}

// ---------------------------------------------------------------- 5 TOGETHER: the visit's one goal
function visPaid(game, S) {
  const pr = game.profile, V = visPr(pr), d = dayNo(); if (!V.pd || V.pd.d !== d) V.pd = { d, n: 0 }; V.pd.n++;
  const coins = V.pd.n <= VIS.goal.paidDay ? S.coins : 0, exp = Math.round(expNeed(pr.lv || 1) * S.exp); pr.gold = (pr.gold || 0) + S.gold; pr.coins = (pr.coins || 0) + coins;
  visPaying = true; try { if (game.net && game.net.role === 'guest') netGainExp(game, exp); else game.gainExp(exp); } finally { visPaying = false; }
  game.toast(`DONE TOGETHER! +${S.gold} G${coins ? ` · +${coins} coins` : ''} · +${exp} EXP`, '#8fffd0'); logAdd(game, 'You finished a goal together', '#8fffd0'); try { fgoalChime([523, 659, 784]); } catch (e) {} game.save();
}
{ const base = netPqPaid; netPqPaid = (game, S) => (S && S.vis ? visPaid(game, S) : base(game, S)); }
{
  const base = netPqEvent;
  netPqEvent = (game, kind, info = {}) => {
    const X = visHosting(game); if (!X) return base(game, kind, info); const N = game.net, q = (N.pq || [])[0]; if (kind !== 'kill' || !q || X.done || !netGuestActor(game.world, X.gid)) return;
    q.have = info.mini ? q.need : q.have + 1; if (q.have < q.need) return;
    X.done = true; N.pq = []; const S = { vis: 1, gold: VIS.goal.gold, coins: VIS.goal.coins, exp: VIS.goal.exp }; visPaid(game, S); const G = N.guests[X.gid]; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyQuest', v: S });
  };
}

// ---------------------------------------------------------------- 6 and 7 GIFTS AND THE BOOK
function visBook(game, b) {   // a new line, or the gift added to today's line of the same hunter
  const V = visPr(game.profile), O = b.id && V.book.find(q => q.id === b.id && Date.now() - q.at < 12 * 3600e3 && !q.i);
  if (O) Object.assign(O, b, { at: O.at }); else V.book.unshift({ at: Date.now(), ...b }); V.book.length = Math.min(V.book.length, VIS.book); game.save();
}
function visGiftIn(game, g) {   // g: { id, name, lv, cls, i, n, at }
  const V = visPr(game.profile), d = dayNo(), name = visClean(g.name), item = g.i === 'flower' ? 'visflower' : g.i === 'meal' ? VIS_MEALS[g.n % VIS_MEALS.length] : '';
  for (const k in V.gd) if (V.gd[k] !== d) delete V.gd[k];
  const twice = V.gd[g.id] === d; V.gd[g.id] = d; const gives = item && ITEMS[item] && !twice;   // (one flower or meal a day from the same hunter)
  const note = VIS_NOTES[g.n] || VIS_NOTES[0];
  visBook(game, { id: g.id, n: name, lv: g.lv, c: g.cls, i: g.i, k: g.n, ...(g.at ? { at: g.at } : {}) });
  if (g.i === 'note') sendMail(game, { title: `A note from ${name}`, from: `${name}, Lv ${g.lv}`, text: `"${note}"\n\n${name} visited your world and left this in your visitor book.` });
  else if (gives) sendMail(game, { title: g.i === 'flower' ? `A flower from ${name}` : `A meal from ${name}`, from: `${name}, Lv ${g.lv}`, text: g.i === 'flower' ? `${name} walked through your world and left a flower at your door.` : `${name} visited while the kettle was on, and left ${ITEMS[item].name} on your table.`, gifts: { items: { [item]: 1 } } });
}
// what waited on the server while you were away
function visMail(game) {
  const V = game.profile && game.profile.visit; if (!V || !(V.open || V.was) || !invServer() || (game.net && game.net.role === 'guest') || performance.now() < (game.visMailAt || 0)) return; game.visMailAt = performance.now() + 600000;
  const pr = game.profile;
  visPost('mail', {}).then(r => {
    if (game.profile !== pr || !Array.isArray(r.list) || !r.list.length) return; const L = r.list.slice(0, 20);
    for (const g of L) { if (!g || V.got.includes(g.u)) continue; V.got.push(g.u); visGiftIn(game, { id: g.by, name: g.name, lv: g.lv, cls: g.cls, i: g.i, n: g.n, at: g.at }); } V.got = V.got.slice(-60); game.save();
    visPost('ack', { n: L.length }).catch(() => {});
  }).catch(() => {});
}
function visGive(game, m, i, n) {
  const X = game.visGuest || (game.visEcho && game.visEcho.vis); if (!X || X.gave) return; const pr = game.profile;
  const said = () => { X.gave = true; game.toast(i === 'flower' ? `You left a flower for ${X.name}` : i === 'meal' ? `You left a warm meal for ${X.name}` : `You wrote in ${X.name}'s book`, '#ffc8e0'); try { fgoalChime([659, 784]); } catch (e) {} };
  game.closeMenu();
  if (game.visGuest) { netPlaySend(game, { t: 'vis', k: 'gift', i, n }); said(); return; }
  if (!X.id) { said(); return; }
  visPost('gift', { to: X.id, name: visName(game), lv: pr.lv || 1, cls: pr.cls || 0, i, n }).then(said).catch(e => game.toast(e.code === 429 || e.code === 404 ? (e.message === 'none' ? 'Their echo has faded: the gift could not be left' : e.message) : 'The gift could not be sent. Try again in a moment', '#ffb07a'));
}
function visMsg(game, from, m) {   // (host) a visitor's own messages
  const N = game.net, X = N.visit; if (!X || X.gid !== from) return;
  if (m.k === 'gift') {
    if (X.gave || !['flower', 'meal', 'note'].includes(m.i)) return; X.gave = true; const n = clamp(m.n | 0, 0, 63);
    visGiftIn(game, { id: X.id, name: X.name, lv: X.lv, cls: X.cls, i: m.i, n }); game.toast(m.i === 'note' ? `${X.name} wrote: ${VIS_NOTES[n] || VIS_NOTES[0]}` : `${X.name} left you a ${m.i === 'flower' ? 'flower' : 'warm meal'} · in your mail`, '#ffc8e0');
  } else if (m.k === 'raid') {
    if (N.visRaid || performance.now() < (X.askT || 0)) return; X.askT = performance.now() + 20000; X.wantRaid = true;
  } else if (m.k === 'raidyes') { if (N.visAsk) { N.visAsk = null; visRaidGo(game); } }
  else if (m.k === 'raidno') { if (N.visAsk) { N.visAsk = null; game.toast(`${X.name}: maybe later`, '#c9c1a8'); } }
}
// the book on its stand at home: the game's own nightstand with an open book on it, against the back wall where there is room
function visBookPlace(w, pr) {
  const M = w.map; if (!M || !w.home || w.hall) return; const V = pr.visit; if (!V || !(V.open || (V.book || []).length)) return;
  const free = (x, y) => x > 0 && y > 0 && x < M.w - 1 && y < M.h - 1 && !!M.reach[y * M.w + x] && !w.blocked(x * T + 8, y * T + 10), away = (x, y) => (w.homeFeats || []).every(f => Math.hypot(f.x - x * T - 8, f.y - y * T - 12) > 30) && w.objects.every(o => !o.decor || !o.d || Math.hypot(o.x - x * T - 8, o.y - y * T - 14) > 16) && w.actors.every(a => Math.hypot(a.x - x * T - 8, a.y - y * T - 12) > 26) && Math.hypot(w.entry.x - x * T - 8, w.entry.y - y * T) > 44;
  // (against a side wall on open floor, a step below the wall's own furniture: a tile higher it stood hidden behind the bookshelves)
  let best = null; for (let y = 6; y < M.h - 3 && !best; y++) for (const [x, d] of [[M.w - 2, -1], [1, 1]]) if (free(x, y) && free(x, y - 1) && free(x, y + 1) && free(x + d, y) && free(x + d, y + 1) && away(x, y)) { best = { x, y }; break; }
  if (!best) return; const x = best.x * T + 8, y = best.y * T + 13;
  const o = { x, y, bottom: y, box: { x: x - 7, y: y - 7, w: 14, h: 7 }, draw: (q, now) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 8, y - 1, 16, 2); drawObjSprite('100', 50, x, y);
    const r = objRec('100', 50), by = y - (r ? r[3] : 30) - 1; ctx.fillStyle = '#5a2c18'; ctx.fillRect(x - 6, by, 12, 6); ctx.fillStyle = '#fff6dc'; ctx.fillRect(x - 5, by, 5, 5); ctx.fillRect(x, by, 5, 5); ctx.fillStyle = '#d8c49a'; ctx.fillRect(x - 1, by, 1, 5); ctx.fillStyle = '#a08a6a'; for (const [dx, dy] of [[-4, 1], [-4, 3], [1, 1], [1, 3]]) ctx.fillRect(x + dx, by + dy, 3, 1);
    const g = window.GAME, p = g && g.world && g.world.player; if (p && !g.menu && Math.hypot(p.x - x, p.y - y) < 26) (g.world.nightDraw = g.world.nightDraw || []).push(() => text('Enter: visitor book', x, by - 7, '#ffffff', 7.5));
  } };
  w.objects.push(o); w._grid = null; w.visBook = o;
}
{ const base = enterHome; enterHome = (game, door = null) => { const r = base(game, door); try { if (game.world && game.world.home && !game.visBuilding) visBookPlace(game.world, game.profile); } catch (e) { console.warn('visitor book', e); } return r; }; }

// ---------------------------------------------------------------- 4 ECHOES
// your own: the hero as drawn and fought with, and the home. Sent while OPEN MY WORLD is on, about once a day and when it changes
function visTrim(pr) {
  const keep = new Set([...Object.values(pr.eq || {}), ...(Array.isArray(pr.deck) ? pr.deck : []), ...Object.values(pr.spells || {})].filter(v => typeof v === 'string' || typeof v === 'number'));
  const clean = (v, d = 0) => (v == null || typeof v === 'boolean' ? v : typeof v === 'number' ? (Number.isFinite(v) && Math.abs(v) < 1e12 ? Math.round(v * 1000) / 1000 : 0) : typeof v === 'string' ? (v.length <= 80 ? v : undefined) : d > 5 || typeof v !== 'object' ? undefined : Array.isArray(v) ? v.slice(0, 110).map(q => { const r = clean(q, d + 1); return r === undefined ? null : r; }) : Object.fromEntries(Object.entries(v).slice(0, 110).filter(([k]) => k.length <= 40 && !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, q]) => [k, clean(q, d + 1)]).filter(e => e[1] !== undefined)));
  const o = {}; for (const k of ['cls', 'look', 'lv', 'eq', 'deck', 'spells', 'attr', 'layerChoice', 'home', 'pedestals', 'title']) if (pr[k] !== undefined) o[k] = pr[k];
  o.cards = (pr.cards || []).filter(c => keep.has(c.uid)).slice(0, 40); o.gear = (pr.gear || []).filter(g => keep.has(g.uid)).slice(0, 20); o.relics = (pr.relics || []).filter(r => (pr.pedestals || []).includes(r.uid));
  const c = clean(o); if (JSON.stringify(c).length > 26000) { c.cards = []; delete c.deck; delete c.spells; } if (JSON.stringify(c).length > 26000 && c.home) { delete c.home.decor; delete c.home.stock; } return c;
}
function visEchoShare(game, now) {
  const pr = game.profile, V = visPr(pr), gone = Date.now() - (V.echoAt || 0); if (!V.open || !invServer() || (game.net && game.net.role === 'guest')) return; if (!now && (gone < VIS.echo.share || performance.now() < (game.visShareAt || 0))) return; game.visShareAt = performance.now() + 600000;
  V.was = 1; visPost('echo', { p: visTrim(pr), blk: visBlkIds() }).then(() => { V.echoAt = Date.now(); game.save(); }).catch(() => {});
}
function visEchoOff(game) { visPr(game.profile).echoAt = 0; visPost('echo', { off: 1 }).catch(() => game.toast('Your echo could not be taken down yet. Turn the switch on and off again later', '#ffb07a')); }
// another hunter's: a whole hero built from what was sent
function visEchoHero(E) {
  const q = E.p, cls = CLASSES[q.cls] ? q.cls : 0, lv = clamp(q.lv | 0 || 1, 1, LV_TOP);
  const build = P => { P.lv = lv; P.look = Object.assign({}, P.look, q.look, { name: visClean(q.look && q.look.name) }); if (q.title) { P.title = q.title; P.titles = { [q.title]: 1 }; } return P; };
  const full = () => { const P = newProfile(cls); for (const k of VIS_COPY) if (q[k] !== undefined && q[k] !== null) P[k] = JSON.parse(JSON.stringify(q[k])); P.cards = (P.cards || []).filter(c => c && SPECIES[c.sp]); P.gear = (P.gear || []).filter(g => g && g.stats); P.relics = Array.isArray(P.relics) ? P.relics.filter(Boolean) : []; build(P); if (!P.cards.length) throw 0; makePlayerActor(P, 1, 0, 0); return P; };
  let P; try { P = full(); } catch (e) { P = build(randomProfile(cls, clamp(Math.floor(lv / 12), 0, 8))); if (q.home && typeof q.home === 'object') P.home = JSON.parse(JSON.stringify(q.home)); }
  return P;
}
const VIS_COPY = ['cards', 'gear', 'eq', 'deck', 'spells', 'attr', 'layerChoice', 'home', 'relics', 'pedestals'];
function visEchoActor(E, team, x, y) { const a = makePlayerActor(E.P, team, x, y); Object.assign(a, { coop2: true, pvp: 1, visEcho: true, marker: VIS.col, label: `ECHO · ${E.vis.name}`, driving: null, layerCd: 1e9 }); return a; }
function visEchoGo(game, E) {
  let P; try { P = visEchoHero(E); } catch (e) { console.warn('echo', e); game.closeMenu(); game.toast('That echo faded before you reached it', '#ffb07a'); return; }
  const mine = game.profile, name = netName(P); game.closeMenu(); visShut(game);
  const at = visOut(game) ? { x: game.world.player.x, y: game.world.player.y } : null; if (!at) { game.goTown('home'); if (game.world.interior && game.outside) exitHouse(game); }
  const vis = { id: E.id || '', name, lv: P.lv, cls: P.cls, gave: false }; game.visBuilding = true;
  visMute(game, () => { game.profile = P; try { enterHome(game, null); } catch (e) { console.warn('echo home', e); } finally { game.profile = mine; game.visBuilding = false; } });
  const w = game.world; if (!w.home) { game.toast('That echo faded before you reached it', '#ffb07a'); return; }
  if (at) w.door = { x: at.x, y: at.y - 16, place: '' };   // (you step back out where the archway stood)
  w.visHome = P; w.name = `${name}'s Home`;
  for (const o of w.objects) if (typeof o.draw === 'function') { const d = o.draw; o.draw = (...a) => { const me = game.profile; game.profile = P; try { return d(...a); } finally { game.profile = me; } }; }
  const p = w.player, V = game.visEcho = { P, vis, w0: w, plain: !!E.plain, in: true, hunt: false, have: 0, D: {}, cast: 0 }, s = findOpen(w, w.map.w * T / 2 + 26, w.map.h * T / 2 + 18); V.a = visEchoActor(V, p.team, s.x, s.y); V.a.dir = 2; V.w = w; w.actors.push(V.a);
  visRec(mine, vis.id); bumpStat('visits'); visStamp(game, vis);
  game.banner = { kind: 'event', title: `${name.toUpperCase()}'S WORLD`, sub: E.plain ? 'An echo · a copy of a real hunter. The home is a guess' : 'An echo · a copy of a real hunter and their home', t: 0, dur: 3600 };
  setTimeout(() => { if (game.visEcho === V) game.toast(`Walk up to ${name} and press Enter`, VIS.col); }, 3800);
}
function visEchoEnd(game, quiet) {
  const E = game.visEcho; if (!E) return; game.visEcho = null; for (const W of [E.w, game.world, game.outside]) if (W && W.actors) { if (E.a && W.actors.includes(E.a)) W.rings.push({ x: E.a.x, y: E.a.y, r: 18, t: 0, col: VIS.col }); W.actors = W.actors.filter(a => a !== E.a); }
  if (!quiet) game.toast(E.done ? `${E.vis.name}'s echo fades, smiling` : `You left ${E.vis.name}'s world`, VIS.col);
}
// (world.js drawActor) the name over an echo, a visitor, or the hunter you visit, in place of the small arrow
function visOver(a, y) {
  const g = window.GAME; if (!g || g.scene !== 'world' || !g.world) return false;
  let n = ''; if (a.visEcho) n = a.label; else if (g.visGuest && a.netWho === 'h') n = g.visGuest.name; else if (a.netGid && !g.visGuest) { const V = visHosting(g); if (V && V.gid === a.netGid) n = V.name; }
  if (!n) return false; const W = g.world, x = a.x; (W.lateDraw = W.lateDraw || []).push(() => worldTag([[n, a.visEcho ? '#bfe6ff' : '#ffe9a8', 8]], x, y - 48)); return true;
}
function visEchoTick(game, dt) {
  const E = game.visEcho; if (!E) return; const w = game.world, p = w && w.player; if (game.scene !== 'world' || !p) { visEchoEnd(game, true); return; }
  if (w === E.w0) return;
  if (E.in) { E.in = false; if (!E.hunt) { visEchoEnd(game); return; } }
  if (E.done && (E.done += dt) > 5000) { visEchoEnd(game); return; }
  const ok = w.overworld && !w.interior && !w.home && !invLive(game) && !game.omg && !game.riv; let a = E.a && !E.a.remove && w.actors.includes(E.a) ? E.a : null;
  if (!ok) { if (a) w.actors = w.actors.filter(q => q !== a); return; }
  if (!a) {
    if (p.dead) return; const s = findOpen(w, p.x + 24, p.y + 6); a = E.a = visEchoActor(E, p.team, s.x, s.y); E.w = w;
    a.atk = Math.min(a.atk, p.atk * 0.6); a.spellAmp = Math.min(a.spellAmp || 0, -40); a.maxHp = clamp(a.maxHp, Math.round(p.maxHp * 0.7), Math.round(p.maxHp * 1.5)); a.hp = a.maxHp;   // (company, not a carry)
    w.actors.push(a); w.rings.push({ x: a.x, y: a.y, r: 18, t: 0, col: VIS.col }); return;
  }
  if (a.dead) { if ((E.downT = (E.downT || 0) + dt) > VIS.echo.up) { E.downT = 0; w.actors = w.actors.filter(q => q !== a); } return; } E.downT = 0;
  if (Math.hypot(a.x - p.x, a.y - p.y) > VIS.echo.lost) { const s = findOpen(w, p.x - 22, p.y + 6); a.x = s.x; a.y = s.y; a.vx = a.vy = 0; w.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col: VIS.col }); }
}
// how an echo moves: beside you, and at the nearest monster when one is close (the hunting helper's way, hunt.js)
function visEchoInput(w, a, E, dt) {
  const p = w.player; if (a.dead || w.hitStop > 0 || p.dead) return NO_INPUT; E.cast -= dt;
  let foe = E.done ? null : autoFoe(w, a); if (foe && (Math.hypot(foe.x - p.x, foe.y - p.y) > VIS.echo.see || Math.hypot(foe.x - a.x, foe.y - a.y) > VIS.echo.see)) foe = null;
  const t = foe || p, dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy), S = (CLASSES[E.P.cls] || {}).style, far = !foe ? VIS.echo.near : S === 'mage' || S === 'bow' ? 95 : 26, out = { ...NO_INPUT, spell: [false, false, false] };
  if (d > far || (foe && Math.abs(dy) > (far > 50 ? 40 : 16))) { const q = d > 40 ? invPathDir(w, a, t, E.D) : { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }; out.mx = q.x; out.my = q.y; }
  if (foe && d < far + 8) { a.dir = dirTo(dx, dy); out.atk = Math.floor(performance.now() / 110) % 2 === 0; }
  if (foe && d < 120 && E.cast <= 0) for (let i = 0; i < 3; i++) { const s = a.spells[i]; if (s && !(a.cds[i] > 0) && a.mp >= s.mp) { out.spell = [i === 0, i === 1, i === 2]; a.dir = dirTo(dx, dy); E.cast = 2600; break; } }
  return out;
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const g = window.GAME, E = g && g.visEcho; if (!E || !E.a || E.w !== w || w === E.w0) return base(w, dt, inputFor); return base(w, dt, a => (a === E.a ? visEchoInput(w, a, E, dt) : inputFor(a))); }; }
{
  const base = onMonsterKill;
  onMonsterKill = function (g, w, m, ...r) {
    const out = base.call(this, g, w, m, ...r), E = g && g.visEcho;
    try { if (E && E.hunt && !E.done && m && !m.ally && !m.dummy && E.w === w) { E.have = m.miniBoss ? VIS.goal.need : E.have + 1; if (E.have >= VIS.goal.need) { E.done = 1; visPaid(g, { gold: VIS.goal.gold, coins: VIS.goal.coins, exp: VIS.goal.exp }); E.a.say = { s: 'That was a good hunt.', t: 3500 }; } } } catch (e) { console.warn('echo goal', e); }
    return out;
  };
}
{
  const base = homeInteract;
  homeInteract = (game, w) => {
    if (!w.visHome) return base(game, w); const E = game.visEcho, p = w.player;
    if (E && E.a && Math.hypot(E.a.x - p.x, E.a.y - p.y) < 34) { game.openMenu(visMenu('echo')); return true; }
    if ((w.homeFeats || []).some(o => Math.hypot(p.x - o.x, p.y - o.y) < 24)) game.toast(`That belongs to ${netName(w.visHome)}`, '#c9c1a8');
    return true;
  };
}

// ---------------------------------------------------------------- 9 RAID TOGETHER
function visRaidGo(game) {
  const N = game.net, X = visHosting(game); if (!X || N.visRaid || game.visRaiding) return; game.visRaiding = true; game.toast('Opening a raid room for the two of you…', VIS.col);
  netApi('host', { seed: WORLD_SEED, profile: game.profile }).then(r => {
    if (game.net !== N || !N.visit) { netApi('leave?room=' + r.room, {}).catch(() => {}); game.visRaiding = false; return; }
    N.visRaid = { room: r.room, seed: WORLD_SEED };   // (in every picture for a moment, so the visitor surely has it)
    setTimeout(() => {
      if (game.net !== N) { game.visRaiding = false; return; }
      netApi('leave?room=' + N.room, {}).catch(() => {}); for (const W of [game.world, game.outside]) if (W && W.actors) W.actors = W.actors.filter(a => !a.netGid);
      if (game.inv) { invKeep(game); game.inv = null; }
      game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
      addEventListener('pagehide', () => { const M = game.net; if (M && M.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + M.room))); });
      orState(game.profile).last = null; game.closeMenu(); game.goTown('home'); orEnterRoom(game); if (game.world.oraid) game.world.oraid.mergeT = 40000; game.visRaiding = false;   // (not merged into another room before the friend is here)
    }, 1600);
  }).catch(() => { game.visRaiding = false; game.toast('The raid room could not be opened. Try again in a moment', '#ffb07a'); });
}
function visRaidAsk(game) {
  if (game.visGuest) { netPlaySend(game, { t: 'vis', k: 'raid' }); game.toast(`You asked ${game.visGuest.name} to raid together`, VIS.col); return; }
  const N = game.net, X = visHosting(game); if (!X || N.visAsk) return; N.visAsk = Date.now() % 1e9; game.toast(`You asked ${X.name} to raid together`, VIS.col); setTimeout(() => { if (N.visAsk) { N.visAsk = null; if (game.net === N) game.toast('No answer about the raid', '#c9c1a8'); } }, 25000);
}

// ---------------------------------------------------------------- THE VISIT MENU (the VISIT button, / or Esc for a visitor)
function visMenu(who, page = '') { return { type: 'vismenu', who, page, cur: 0, scroll: 0, t: 0 }; }
const visWho = (game, m) => (m.who === 'guest' ? game.visGuest : m.who === 'host' ? visHosting(game) : game.visEcho && game.visEcho.vis);
function visRows(game, m) {
  const X = visWho(game, m) || {}, E = game.visEcho;
  if (m.page === 'say') return [...NCHAT.map((s, i) => ({ id: 'chat', i, name: s, draw: VIC.note })), ...NEMOTE.list.map((s, i) => ({ id: 'chat', i: NEMOTE.base + i, name: s, col: '#c8f0ff', sub: 'Emote', draw: VIC.face }))];
  if (m.page === 'gift') return [{ id: 'gift', i: 'flower', n: 0, name: 'A flower', sub: 'Left at their door', draw: VIC.flower }, { id: 'gift', i: 'meal', n: Math.floor(Date.now() / 1000) % VIS_MEALS.length, name: 'A warm meal', sub: 'Left on their table', draw: VIC.meal }, ...VIS_NOTES.map((s, n) => ({ id: 'gift', i: 'note', n, name: `"${s}"`, sub: 'A note in their visitor book', draw: VIC.note }))];
  const gift = { id: 'pgift', name: 'LEAVE A GIFT', sub: X.gave ? 'You left one already' : 'A flower, a meal or a note. It costs you nothing', dim: !!X.gave, draw: VIC.gifts }, say = { id: 'psay', name: 'SAY SOMETHING', sub: 'Ready-made words and emotes', draw: VIC.note }, raid = { id: 'raid', name: 'RAID TOGETHER', sub: 'You both go to one raid room', draw: VIC.boss };
  if (m.who === 'guest') return [gift, say, raid, { id: 'home', name: 'GO HOME', sub: 'Back to your own world', draw: VIC.go }];
  if (m.who === 'host') return [say, raid, { id: 'bye', name: 'SEND HOME', sub: `${X.name || 'Your visitor'} goes home, and may come again`, draw: VIC.go }, { id: 'block', name: 'BLOCK', col: '#ffb0a0', sub: 'Sent home, and never matched with you again', draw: VIC.block }, { id: 'close', name: 'CLOSE MY WORLD', sub: 'Your visitor goes home and nobody else drops in', draw: VIC.shut }];
  return [gift, { id: 'hunt', name: E && E.hunt ? 'HUNTING TOGETHER' : 'HUNT TOGETHER', dim: !!(E && E.done), sub: E && E.done ? 'You did it already' : 'They come along to your Wilds: 20 monsters or a mini boss', draw: VIC.sword }, { id: 'home', name: 'GO HOME', sub: 'Back to your own world', draw: VIC.go }];
}
MAIN_MENU_UPDATE.vismenu = (game, m, dt) => {
  m.t += dt; const X = visWho(game, m); if (!X) { game.closeMenu(); return; } const rows = visRows(game, m), N = panelNav(m, rows.length), E = game.visEcho;
  if (N.back || btnHit(VIS_CLOSE)) { if (m.page) { m.page = ''; m.cur = m.scroll = 0; } else game.closeMenu(); return; }
  if (!N.ok || m.t < 250) return; const r = rows[m.cur]; if (!r || r.dim) return;
  if (r.id === 'psay' || r.id === 'pgift') { m.page = r.id.slice(1); m.cur = m.scroll = 0; m.t = 0; }
  else if (r.id === 'chat') { game.closeMenu(); netChatSay(game, r.i); }
  else if (r.id === 'gift') visGive(game, m, r.i, r.n);
  else if (r.id === 'raid') { game.closeMenu(); visRaidAsk(game); }
  else if (r.id === 'home') { game.closeMenu(); if (m.who === 'guest') visHome(game, `You visited ${X.name}`); else { const w = game.world; if (E) E.hunt = false; if (w.visHome) exitHouse(game); if (game.visEcho) visEchoEnd(game); } }
  else if (r.id === 'bye' || r.id === 'close') { game.closeMenu(); visSendHome(game); if (r.id === 'close') { visPr(game.profile).open = false; game.save(); visEchoOff(game); } }
  else if (r.id === 'block') zAsk({ title: 'BLOCK THIS HUNTER?', name: X.name, lines: ['They go home now and are never matched with you.', 'You can undo it on the WANDER screen.'], yes: 'BLOCK', no: 'CANCEL', col: '#ffb0a0', onYes: () => { game.closeMenu(); visSendHome(game, true); } });
  else if (r.id === 'hunt' && E) { E.hunt = true; game.closeMenu(); if (game.world.visHome) exitHouse(game); game.toast(`${X.name} comes along · defeat ${VIS.goal.need} monsters or a mini boss`, '#8fffd0'); }
};
MAIN_MENU_DRAW.vismenu = (game, m, now) => { const X = visWho(game, m) || {}; panelMenu(m, { title: m.page === 'say' ? 'SAY SOMETHING' : m.page === 'gift' ? 'LEAVE A GIFT' : m.who === 'host' ? 'YOUR VISITOR' : m.who === 'echo' ? 'AN ECHO' : 'VISITING', rows: visRows(game, m), info: `${X.name || ''} · Lv ${X.lv || 1} ${visClass(X.cls || 0)}`, buttons: [VIS_CLOSE] }, now); };

// ---------------------------------------------------------------- the button, the goal line, the waiting screen, and each frame
const visBtnWho = game => (game.scene !== 'world' || !game.world || game.menu ? '' : game.visGuest && game.net ? 'guest' : visHosting(game) ? 'host' : game.visEcho && !game.visEcho.done ? 'echo' : game.net && game.net.visOn && !game.world.rift ? 'open' : '');
function visBtnHit(game) { const B = VIS.btn; return !!visBtnWho(game) && (hit(VIS.key) || clicked(B.x, B.y, B.w, B.h)); }
{
  const base = updateWorldScene;
  updateWorldScene = dt => {
    const game = window.GAME, w = game.world, p = w && w.player;
    if (p && !p.dead && !game.menu) {
      if (visBtnHit(game)) { const k = visBtnWho(game); pressed.clear(); mouse.click = false; game.openMenu(k === 'open' ? wanderMenu() : visMenu(k)); return; }
      if (hit('Enter')) {
        if (visNearArch(game)) { pressed.delete('Enter'); game.openMenu(wanderMenu()); return; }
        const B = w.visBook; if (B && Math.hypot(B.x - p.x, B.y - p.y) < 26) { pressed.delete('Enter'); game.openMenu(wanderMenu(1)); return; }
      }
      const X = visHosting(game); if (X && X.wantRaid) { X.wantRaid = false; zAsk({ title: 'RAID TOGETHER?', name: `${X.name} asks you along`, nameCol: VIS.col, col: VIS.col, yes: "LET'S GO", no: 'NOT NOW', lines: ['You both leave for one raid room.'], onYes: () => visRaidGo(game), onNo: () => netChatSay(game, 2) }); }
    }
    return base(dt);
  };
}
{
  const base = playTick;
  playTick = (game, dt) => {
    base(game, dt); if (!game.profile || game.scene === 'title') return;
    try { visEchoTick(game, dt); visWildTick(game, dt); if ((game.visT = (game.visT || 0) - dt) <= 0) { game.visT = 1000; visHostTick(game); visEchoShare(game); visMail(game); } } catch (e) { if (!game.visErr) { game.visErr = 1; console.warn('visit', e); } }
  };
}
for (const k of ['goHub', 'goTraining', 'goArena', 'backToTitle']) { const base = GAME[k]; if (typeof base === 'function') GAME[k] = function (...a) { try { if (this.visEcho) visEchoEnd(this, true); if (this.net && this.net.role === 'host' && !invLive(this)) visShut(this); } catch (e) { console.warn('visit', e); } return base.apply(this, a); }; }
{ const base = orFindMenu; orFindMenu = (...a) => { const g = window.GAME; try { if (g && g.net && g.net.role === 'host') visShut(g); } catch (e) {} return base(...a); }; }
{
  const base = drawToasts;
  drawToasts = dt => {
    const game = window.GAME, now = performance.now(), W = game && visWaiting(game), k = game && visBtnWho(game);
    if (k) {
      const B = VIS.btn, hot = k !== 'open'; rgPlate(B.x, B.y, B.w, B.h, hot ? VIS.col : 'rgba(143,216,255,0.5)', hot ? '#1c4a66' : '#1c2c38', hot ? '#0e2838' : '#101a22'); text(hot ? 'VISIT' : 'OPEN', B.x + B.w / 2, B.y + B.h / 2 + 0.5, hot ? '#ffffff' : '#b8e4ff', 7);
      const E = game.visEcho; if (k === 'echo' && E.hunt) { const s = `TOGETHER · ${VIS.goal.text}  ${Math.min(E.have, VIS.goal.need)}/${VIS.goal.need}`, w = textW(s, 7.5) + 16; rgPlate(VW / 2 - w / 2, 66, w, 14, VIS.col, '#1c3a4c', '#0c1a24'); text(s, VW / 2, 73.5, '#ffffff', 7.5); }
    }
    if (W) visPanel(W === 'raid' ? 'ONLINE RAID' : 'WANDER', game.visLeaving ? 'Going home…' : W === 'raid' ? 'Joining the raid room…' : game.visGuest ? `Stepping into ${game.visGuest.name}'s world…` : 'Stepping into another world…', W === 'raid' ? 'The raid room opens in a moment' : 'You visit as a friendly guest. Leave whenever you like', now, game.net && !game.visLeaving ? 'CANCEL  [Esc]' : '', 1);
    return base(dt);
  };
}

;
// ==== js/crowd.js ====
'use strict';
// OTHER HUNTERS (2026-12-26, the 30 minute list, part 5: "build the other ones"). After js/visit.js. The server's side: tools/serve.py /crowd/*.
//   R61 GHOSTS      now and then another hunter's ghost walks by where they hunted; come close and you wave at each other
//   R62 JOIN        somebody's world is open right now: one tap and you are there (visit.js visFind)
//   R63 NOTES       ready-made words left on the ground for whoever comes next, with a thank-you back
//   R64 EVERYONE    one goal a week for all hunters together, four gifts on the way (2026-12-30: the WORLD DAMAGE bar, js/worlddmg.js)
//   R65 WORLD BOSS  the first quarter of every hour, one boss with one health bar for everybody who fights it, each in their own world
//   R66 LEAGUE      twenty hunters, one week. Points have a daily end, so nobody has to stay up for them
//   R67 GIFTS       a summon coin a day for a hunter you have met
//   R68 GUIDES      an old hand walks a new hero's first hunt with them, and hears of it when they reach Lv 10
// SHARING IS A CHOICE (pr.crowd.on: asked once, a switch on the TOGETHER screen). Off: you see the others, they never see you.
// Everything a hunter shares: hero name, class, level, looks, and the area they hunt in. No typed words anywhere.
// pr.crowd = { on, wk, p, day, dn, k, got, tier, last, met: {id: {n, lv, c, at}}, sent: {d, ids}, guide, guided, guideOn, bossDay, bossN }
const CRW = { every: 60000, first: 9000, col: '#a8d8ff', dayMax: 1000, killMin: 10, boss: { ms: 900000, m: 150, burst: 0.05, rate: 0.035, minLv: 3, day: 6, say: 7000 }, ghost: { min: 45000, max: 90000, ms: 17000, near: 30, pace: 0.036 }, notes: 3,
  tiers: ['Wood', 'Bronze', 'Silver', 'Gold', 'Moon', 'Star'], do: { hunt: 'hunted here', boss: 'met a boss here', farm: 'worked the fields here', fish: 'fished here', town: 'walked here', summon: 'summoned cards', cave: 'came out of a cave here', rest: 'rested here' } };
// (the numbers of these words are what is stored: only ever add at the end, 64 at most)
const CR_NOTES = ['Good hunting ahead.', 'Rest here a while.', 'What a lovely spot.', 'Watch your step here.', 'Strong foes nearby. Be ready.', 'You are doing well.', 'Eat something first.', 'Try fire here.', 'Try ice here.', 'Dodge, then strike.', 'Treasure is close, I think.', 'Do not give up!', 'I fell here once. Now I do not.', 'Look at the sky tonight.',
  'Bring your dog.', 'Good luck with your summons.', 'My farm is better than this.', 'Turn back at night.', 'I found a good card here.', 'Hello from another world.', 'You are not alone out here.', 'The view is best at dusk.', 'Take your time.', 'One more fight, then bed.', 'Thank you for reading this.'];
const CRX = { d: null, t: CRW.first, busy: false, off: 0, kills: 0, kb: 0, pb: 0, bt: 0, area: '', notes: [], nAt: 0, ghost: null, gT: 26000, waved: new Set(), B: null, seen: null, thanked: new Set(), test: false };
const crPr = pr => { const C = pr.crowd = pr.crowd && typeof pr.crowd === 'object' ? pr.crowd : {}; if (!C.met || typeof C.met !== 'object') C.met = {}; return C; };
const crShare = pr => !!(pr && pr.crowd && pr.crowd.on === true);
const crPost = (what, body) => fetch(srvUrl('crowd/' + what), { method: 'POST', body: JSON.stringify(Object.assign({ k: visKey() }, body)) }).then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) throw Object.assign(new Error(j.err || 'no answer'), { code: r.status }); return j; }));
const crMe = pr => ({ on: crShare(pr), ...(crShare(pr) ? { name: netName(pr), cls: pr.cls || 0, lv: pr.lv || 1, look: pr.look || {} } : {}) });
const crNow = () => Date.now() + CRX.off, crWeek = () => Math.floor((crNow() / 864e5 + 3) / 7), crNum = n => Math.round(n || 0).toLocaleString();
const crwCan = g => !!(g && g.profile && g.scene !== 'title' && invServer() && !stayGuest(g) && !(g.net && g.net.oraid));
// an area's name for the server: the same place in every hunter's world, whatever its seed
const crArea = (g, R = null) => { const w = g.world; if (!w || !w.overworld || w.interior || w.home || w.cave || w.rift || !w.player) return ''; R = R || regionAt(w.player.x); return R ? `${R.town ? 't' + R.town : String(R.map || R.key).replace(/[^A-Za-z0-9_@-]/g, '-').slice(0, 20)}` : ''; };
const crDoing = g => { const w = g.world, t = performance.now(); return g.scene !== 'world' || !w ? 'rest' : CRX.B && CRX.B.m ? 'boss' : w.cave || w.rockCave ? 'cave' : w.overworld && inTown(w.player.x) ? 'town' : t - (CRX.farmAt || -1e9) < 120000 ? 'farm' : t - (CRX.killAt || -1e9) < 90000 ? 'hunt' : 'rest'; };

// ---- this week's own numbers: points for the league, kills for everyone's goal
function crWk(g) { const C = crPr(g.profile), wk = crWeek(); if (C.wk !== wk) { if (C.wk && C.p >= 50) C.last = { wk: C.wk, p: C.p }; C.wk = wk; C.p = 0; C.k = 0; C.ek = 0; C.wme = 0; C.got = 0; } return C; }
function crPoints(g, n) { const C = crWk(g), d = jrnDay(); if (C.day !== d) { C.day = d; C.dn = 0; } n = Math.min(n, CRW.dayMax - C.dn); if (n > 0) { C.dn += n; C.p += n; } }
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (m && !m.ally && !m.pet && !m.dummy && !stayGuest(game)) {
  const now = performance.now(), C = crWk(game); if (now - CRX.bt > 60000) { CRX.bt = now; CRX.pb = 0; } CRX.killAt = now;
  wdKill(game, m); if (m.wboss) crBossPaid(game, m); else if (m.boss || m.miniBoss || m.eveBoss) crPoints(game, 15); else if (CRX.pb < CRW.killMin) { CRX.pb++; crPoints(game, 1); }
} } catch (e) { console.warn('crowd kill', e); } return out; }; }
// (goals, the hunt chest and farm work are read off the save once a second)
function crWatch(g) {
  const pr = g.profile, J = pr.tonight || {}, s = { pr, g3: pr.goals3 || 0, ch: (J.chest && J.chest.got) || 0, f: farmMark(pr) }, o = CRX.seen; CRX.seen = s; if (!o || o.pr !== pr) return;
  if (s.g3 > o.g3) crPoints(g, 20); if (s.ch > o.ch) crPoints(g, 30); if (s.f > o.f) { CRX.farmAt = performance.now(); crPoints(g, 2); }
}

// ---- the call a minute
function crSync(g) {
  const pr = g.profile, C = crWk(g), kills = Math.min(2000, Math.floor(C.ek || 0)), dmg = Math.min(WDG.call, Math.floor(C.w || 0)); CRX.busy = true;
  crPost('sync', { ...crMe(pr), area: crArea(g) || undefined, do: crDoing(g), kills, dmg, pts: C.p || 0, tier: C.tier || 0, blk: visBlkIds() }).then(r => {
    CRX.busy = false; if (g.profile !== pr) return; wdSent(g, r, kills, dmg); CRX.d = r; CRX.off = Math.abs(r.t - Date.now()) > 20000 ? r.t - Date.now() : 0; CRX.fail = 0;
    crGoalPay(g); crLove(g, r.love); crLast(g); visPr(pr).was = 1;
  }).catch(() => { CRX.busy = false; CRX.fail = (CRX.fail || 0) + 1; CRX.t = CRW.every * Math.min(5, CRX.fail); });
}
// ---- R64: the four gifts, for anyone with 20 of the kills
const CR_GIFTS = [['gold', (g, pr) => { const n = 500 + 40 * Math.min(100, pr.lv || 1); pr.gold = (pr.gold || 0) + n; return `+${crNum(n)} G`; }], ['4 summon coins', (g, pr) => { pr.coins = (pr.coins || 0) + 4; return '+4 summon coins'; }], ['80 Souls', (g, pr) => { pr.souls = (pr.souls || 0) + 80; return '+80 Souls'; }],
  ['an S card or better', g => { const c = gachaRoll(); c.tier = Math.max(6, c.tier); g.pickup({ kind: 'card', item: c, force: true }); return `${cardName(c)}, rank ${RANKS[c.tier]}`; }]];
function crGoalPay(g) {
  const D = CRX.d, C = crWk(g); if (!D || D.wk !== C.wk || (C.k || 0) < WDG.need) return; const n = Math.min(4, Math.floor(4 * D.goal / D.target)), L = [];
  while ((C.got || 0) < n) { L.push(CR_GIFTS[C.got || 0][1](g, g.profile)); C.got = (C.got || 0) + 1; } if (!L.length) return;
  g.toast(`World damage: this week’s bar is ${n * 25}% full · ${L.join(' · ')}`, '#ffe08a'); try { fgoalChime(JRN.notes); } catch (e) {} g.save();
}
function crLove(g, L) { if (!L || !(L.w || L.t)) return; const n = (L.w || 0) + (L.t || 0), gold = Math.min(20, n) * 50; g.profile.gold = (g.profile.gold || 0) + gold; g.toast(`♥ ${[L.t ? `${L.t} thanked your note` : '', L.w ? `${L.w} waved at your ghost` : ''].filter(Boolean).join(' · ')} · +${crNum(gold)} G`, HRT.col); g.save(); }
// ---- R66: how last week ended comes by letter
function crLast(g) {
  const pr = g.profile, C = crPr(pr), L = C.last; if (!L || CRX.lastAsk === L.wk) return; if (L.wk < crWeek() - 3) { C.last = null; return; } CRX.lastAsk = L.wk;
  crPost('last', { wk: L.wk }).then(r => {
    if (g.profile !== pr || !C.last) return; C.last = null; const n = r.place, up = n <= 5 && r.p >= 200 && (C.tier || 0) < CRW.tiers.length - 1, was = CRW.tiers[C.tier || 0]; if (up) C.tier = (C.tier || 0) + 1;
    sendMail(g, { key: `league${L.wk}`, title: `${was} League: place ${n} of ${r.of}`, from: 'The Guild of Hearthvale', text: `The week is over. You came in at place ${n} of ${r.of} with ${crNum(r.p)} points.${up ? ` You move up to the ${CRW.tiers[C.tier]} League.` : ''} Thank you for hunting with us.`, gifts: n === 1 ? { coins: 15, cards: [{ tier: 7 }] } : n <= 3 ? { coins: 10, cards: [{ tier: 6 }] } : n <= 10 ? { coins: 6, gold: 1500 } : { coins: 3, gold: 500 } }); g.save();
  }).catch(e => { if (e.code === 404) C.last = null; else CRX.lastAsk = 0; });
}

// ---- R61: a ghost. A figure only: nothing can hit it, and it hits nothing
function crHero(G) {
  const c = CLASSES[G.c] ? G.c : 0, P = randomProfile(c, clamp(Math.floor((G.l || 1) / 12), 0, 8)); P.lv = clamp(G.l | 0 || 1, 1, LV_TOP); P.look = Object.assign({}, P.look, G.k && typeof G.k === 'object' ? G.k : {}, { name: visClean(G.n) });
  const a = makePlayerActor(P, 0, 0, 0); a.alpha = 0; a.crGhost = true; setAnim(a, 'walk', true); return a;
}
const crAgo = at => { const m = (crNow() / 1000 - at) / 60; return m < 4 ? 'just now' : m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function crGhostGo(g, G) {
  const w = g.world, p = w.player, s = Math.random() < 0.5 ? -1 : 1, y = rand(-26, 34); let a; try { a = crHero(G); } catch (e) { return null; }
  const A = findOpen(w, p.x - s * 150, p.y + y), B = findOpen(w, p.x + s * 170, p.y + y * 0.5); if (!A || !B || Math.hypot(A.x - B.x, A.y - B.y) < 140) return null;
  a.x = A.x; a.y = A.y; a.dir = B.x > A.x ? 1 : 3; return (CRX.ghost = { G, a, w, to: B, t: 0, stop: 0 });
}
function crGhostTick(g, dt) {
  const w = g.world, p = w.player, X = CRX.ghost;
  if (!X) {
    if (!CRX.d || !w.overworld || w.interior || p.dead || p.driving || g.omg || g.invChamp || w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && a.chasing) || (CRX.gT -= dt) > 0) return; CRX.gT = rand(CRW.ghost.min, CRW.ghost.max);
    const L = (CRX.d.ghosts || []).filter(q => !CRX.shown || !CRX.shown.includes(q.id)), G = L.find(q => q.here) || L[0]; if (!G) { CRX.shown = []; return; } CRX.shown = (CRX.shown || []).concat(G.id).slice(-5); crGhostGo(g, G); return;
  }
  if (X.w !== w || X.t > CRW.ghost.ms) { CRX.ghost = null; return; } const a = X.a, d = Math.hypot(X.to.x - a.x, X.to.y - a.y); X.t += dt; a.t += dt;
  const near = Math.hypot(p.x - a.x, p.y - a.y) < CRW.ghost.near; if (near && !X.said) { X.said = true; X.stop = 2600; a.dir = Math.abs(p.x - a.x) > Math.abs(p.y - a.y) ? (p.x > a.x ? 1 : 3) : p.y > a.y ? 2 : 0; setAnim(a, 'idle', true); crWave(g, X.G); }
  if (X.stop > 0) { X.stop -= dt; if (X.stop <= 0) { a.dir = X.to.x > a.x ? 1 : 3; setAnim(a, 'walk', true); } }
  else if (d > 4) { const k = Math.min(1, CRW.ghost.pace * dt / d); a.x += (X.to.x - a.x) * k; a.y += (X.to.y - a.y) * k; } else X.t = Math.max(X.t, CRW.ghost.ms - 900);
  const want = w.blocked(a.x, a.y) ? 0.18 : 0.6; a.alpha = Math.min(want, X.t / 1200 * want, Math.max(0, (CRW.ghost.ms - X.t) / 900) * want);
}
function crWave(g, G) {
  const pr = g.profile, C = crPr(pr); floatText(g.world, g.world.player.x, g.world.player.y - 44, '♥', HRT.col, 11); g.toast(`${visClean(G.n)} waves back at you`, CRW.col); C.met[G.id] = { n: visClean(G.n), lv: G.l, c: G.c, at: Date.now() }; const k = Object.keys(C.met); if (k.length > 40) delete C.met[k.sort((a, b) => C.met[a].at - C.met[b].at)[0]];
  if (!CRX.waved.has(G.id)) { CRX.waved.add(G.id); crPost('thank', { kind: 'ghost', id: G.id }).catch(() => {}); }
}
function crGhostDraw(X, now) {
  const a = X.a; if (!(a.alpha > 0.01)) return; drawActor(a, now);
  ctx.save(); for (let i = 0; i < 5; i++) { const q = (now / 1700 + i / 5) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * a.alpha; ctx.fillStyle = i % 2 ? '#ffffff' : CRW.col; ctx.fillRect(Math.round(a.x + Math.sin(i * 2.1 + now / 900) * 9), Math.round(a.y - 2 - q * 30), 1, 1); } ctx.restore();
  if (a.alpha > 0.15 && X.G) { const s = X.G.here ? `${CRW.do[X.G.d] || CRW.do.rest}, ${crAgo(X.G.at)}` : `passing through, ${crAgo(X.G.at)}`, x = a.x, y = a.y - 54; (X.w.lateDraw = X.w.lateDraw || []).push(() => worldTag([[`${visClean(X.G.n)} · Lv ${X.G.l}`, '#d8f0ff', 8], [s, '#ffffff', 7.5]], x, y)); }
}

// ---- R63: notes on the ground
function crNotesGet(g, a) {
  const w = g.world, R = regionAt(w.player.x); CRX.area = a; CRX.nAt = performance.now(); CRX.notes = [];
  crPost('notes', { area: a, blk: visBlkIds() }).then(r => {
    if (CRX.area !== a || g.world !== w) return; const L = [];
    for (const N of r.list || []) { if (L.length >= CRW.notes || !CR_NOTES[N.t]) continue; const s = findOpen(w, (R.ox + N.x * R.w) * T, (R.oy + N.y * R.h) * T); if (!s || w.blocked(s.x, s.y) || Math.hypot(s.x - w.entry?.x, s.y - w.entry?.y) < 30 || L.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 40) || w.actors.some(q => q.role && Math.hypot(q.x - s.x, q.y - s.y) < 34)) continue; L.push({ ...N, n: visClean(N.n), x: s.x, y: s.y }); }
    CRX.notes = L; CRX.nw = w;
  }).catch(() => {});
}
const crNoteNear = g => { const w = g.world, p = w && w.player; return p && CRX.nw === w ? CRX.notes.find(N => Math.hypot(N.x - p.x, N.y - p.y) < 24) : null; };
// (the letter of the mailbox at home, js/housemail.js, in cream: z is the size of its pixels)
const crLetter = (x, y, z = 1) => { x = Math.round(x - 5 * z); y = Math.round(y - 4 * z); const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a * z, y + b * z, w * z, h * z); }; R('#4a2e1a', 0, 0, 11, 8); R('#fff3cf', 1, 1, 9, 6); for (const [a, b] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 4], [7, 3], [8, 2], [9, 1]]) R('#c79a55', a, b, 1, 1); R('#d8534a', 5, 4, 1, 2); };
function crNoteDraw(N, near, now) {
  const x = Math.round(N.x), y = Math.round(N.y), b = Math.floor(now / 500 + x) % 2; ctx.fillStyle = 'rgba(20,14,30,0.35)'; ctx.fillRect(x - 6, y, 12, 2); swGlow(window.GAME.world, x, y - 5, 17, '#ffe9a8', 0.45 + 0.12 * Math.sin(now / 700)); crLetter(x, y - 5 - b); ctx.fillStyle = '#ffffff'; if (Math.floor(now / 300 + y) % 5 === 0) ctx.fillRect(x + 5, y - 11, 1, 1);
  if (near) (near.lateDraw = near.lateDraw || []).push(() => worldTag([[`“${CR_NOTES[N.t]}”`, '#fff6dc', 9], [`${N.me ? 'Your own note' : N.n}${N.th ? ` · ♥ ${N.th}` : ''}`, '#ffe9a8', 7.5], ...(N.me || CRX.thanked.has(N.u) ? [] : [[TOUCH.on ? 'TALK: say thanks' : 'Enter: say thanks', '#ffffff', 7.5]])], x, y - 44));
}
function crThank(g, N) { if (N.me || CRX.thanked.has(N.u)) return false; CRX.thanked.add(N.u); N.th = (N.th || 0) + 1; floatText(g.world, N.x, N.y - 18, '♥', HRT.col, 11); g.toast(`${N.n} will hear of your thanks`, HRT.col); crPost('thank', { kind: 'note', id: N.u }).catch(() => {}); return true; }
function crNoteLeave(g, t) {
  const w = g.world, p = w && w.player, a = crArea(g); if (!crShare(g.profile)) { crAsk(g, true); return; }
  if (!a || !p) { g.toast('A note needs open ground: a town or the Wilds', '#ffb07a'); return; } const R = regionAt(p.x); g.closeMenu();
  crPost('note', { ...crMe(g.profile), area: a, fx: (p.x / T - R.ox) / R.w, fy: (p.y / T - R.oy) / R.h, t }).then(r => { CRX.notes = CRX.notes.filter(N => !N.me); const s = findOpen(w, p.x + 14, p.y + 4); CRX.nw = w; CRX.notes.push({ u: r.u, n: netName(g.profile), x: s.x, y: s.y, t, th: 0, me: true }); g.toast('Your note lies here for whoever comes next', CRW.col); }).catch(e => g.toast(e.code === 429 ? 'That is enough notes for now' : 'The note could not be left. Try again in a moment', '#ffb07a'));
}

// ---- R65: the hour's boss. Everyone has their own copy; what counts is the share of it each has beaten (f, 0 to 1 of one hero's boss)
const CR_BOSS = ['Emberjaw', 'The Drowned Bell', 'Grandmother Thorn', 'Hollow Antler', 'The Quiet Giant', 'Saltwing', 'Mother of Moss', 'The Ninth Lantern'];
const crHour = () => Math.floor(crNow() / 3600000), crBossLeft = () => CRW.boss.ms - crNow() % 3600000;
function crBoss() { const h = crHour(); const g = window.GAME, pr = g && g.profile; if (!CRX.B || CRX.B.h !== h || CRX.B.pr !== pr) { const S = (pr && pr.crowd && pr.crowd.boss) || {}, o = S.h === h; CRX.B = { h, pr, f: o ? S.f || 0 : 0, need: 1, others: 0, n: 0, who: [], m: null, over: !!(o && S.over), pool: CRW.boss.burst, at: 0, hs: [] }; } return CRX.B; }
// (your part of this hour's boss is kept with the save: a reload neither loses it nor pays twice)
const crBossKeep = B => { if (B.pr) crPr(B.pr).boss = { h: B.h, f: +B.f.toFixed(4), over: B.over }; };
const crBossOpen = g => !!CRX.d && crBossLeft() > 0 && !crBoss().over && (g.profile.lv || 1) >= CRW.boss.minLv && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done');
const crBossSp = h => { const L = []; for (const Z of ZONES) for (const s of Z.mobs.concat(Z.mobs2 || [])) if (D.monsters[s] && !L.includes(s) && D.monsters[s].h > 34) L.push(s); L.sort(); return L[(h * 7) % L.length]; };
// (it falls when everybody's blows add up to its health, or when you have beaten a whole boss's worth yourself: nobody is left waiting for hunters who went home)
const crBossShare = B => clamp(Math.min(1 - (B.others + B.f) / B.need, 1 - B.f), 0, 1);
function crBossGo(g) {
  const w = g.world, p = w.player, B = crBoss(); if (B.m || !tripOut(g) || !w.overworld || w.interior || p.dead) { if (!B.m) g.toast('The world boss waits out in the Wilds', '#ffd27a'); return; }
  const s = eventSpot(w, 90, 170) || findOpen(w, p.x + 120, p.y), { R, rank } = zoneMobs(w, regionAt(p.x)), m = makeMonster(crBossSp(B.h), rank, s.x, s.y); if (inTown(s.x)) return;
  Object.assign(m, { region: R.zone, area: R.key, home: { ...s }, heavy: true, aggro: true, eve: true, scale: 2.1, label: CR_BOSS[B.h % CR_BOSS.length], wboss: { tag: '' }, def: 0, atk: m.atk * 0.6 });
  m.maxHp = Math.max(200, Math.round(p.atk * CRW.boss.m)); m.hp = Math.max(1, m.maxHp * crBossShare(B)); B.m = m; B.w = w; B.at = 0; B.last = performance.now(); w.actors.push(m); w.rings.push({ x: m.x, y: m.y, r: 44, t: 0, col: '#ffd27a' }, { x: m.x, y: m.y, r: 28, t: -140, col: '#ffffff' });
  g.banner = { kind: 'event', title: `✦ ${m.label} ✦`, sub: 'One boss for every hunter. Your blows add up', t: 0, dur: 3200 }; try { fgoalChime([392, 330, 262]); } catch (e) {}
}
// (a blow never fells it by itself: it takes from your share, at a pace no build can jump past, and the share is the health bar)
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => {
  const B = CRX.B; if (!def || !def.wboss || def.dead || !B || B.m !== def || B.fell) return base(world, att, def, opts, ...r);
  const BIG = 1e14; def.hp = BIG; let out; try { out = base(world, att, def, opts, ...r); } finally { const f = Math.min((BIG - def.hp) / def.maxHp, B.pool, 0.05); if (f > 0) { B.f = Math.min(1, B.f + f); B.pool -= f; } def.hp = Math.max(1, def.maxHp * crBossShare(B)); } return out;
}; }
function crBossEnd(g) { const B = CRX.B, m = B.m; if (!m || m.dead) return; B.fell = true; m.hp = 0; m.invuln = 0; if (m.state === 'air') { m.state = 'free'; m.z = 0; } }   // (combat.js fells whatever stands at 0)
function crBossPaid(g, m) {
  const B = CRX.B, pr = g.profile, C = crPr(pr), w = g.world, d = jrnDay(); if (!B || B.over) return; B.over = true; B.m = null; B.hs = []; crBossTell(g); if (C.bossDay !== d) { C.bossDay = d; C.bossN = 0; } if (B.f < 0.05) { g.toast('The world boss has fallen', '#ffd27a'); return; } C.bossN++; if (C.bossN > CRW.boss.day) { g.toast('The world boss has fallen · today’s gifts are all yours already', '#ffd27a'); return; }
  const c = gachaRoll(), first = C.bossN === 1; c.tier = Math.max(c.tier, first ? 6 : 4); w.drops.push({ kind: 'card', item: c, x: m.x, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + 4; pr.gold = (pr.gold || 0) + 800; crPoints(g, 40);
  g.toast(`${m.label} falls! ${B.n > 1 ? `${B.n} hunters did it together · ` : ''}+4 summon coins · +800 G · a rank ${RANKS[c.tier]} card`, '#ffd27a'); try { fgoalChime([523, 659, 784]); } catch (e) {} g.save();
}
function crBossTell(g) {
  const B = CRX.B, sent = B.f; B.at = performance.now(); crBossKeep(B);
  crPost('boss', { ...crMe(g.profile), f: sent }).then(r => {
    if (CRX.B !== B) return; if (r.n) B.n = r.n; if (r.late) { if (r.down && B.m) { B.others = B.need; } else B.alone = true; return; } B.need = r.need; B.others = Math.max(0, (1 - r.left) * r.need - sent); B.down = r.down;
    if (B.over || !B.m) return; const w = B.w, L = (r.who || []).slice(0, 3); while (B.hs.length > L.length) B.hs.pop();
    L.forEach((q, i) => { if (B.hs[i] && B.hs[i].n === q.n) return; try { const a = crHero({ n: q.n, c: q.c, k: q.k, l: 30 }); a.alpha = 0.55; setAnim(a, 'attack', true); B.hs[i] = { n: q.n, a, w }; } catch (e) {} });
  }).catch(() => {});
}
function crBossTick(g, dt) {
  const B = CRX.B, w = g.world, p = w.player; if (!B || !B.m) return; const m = B.m; B.pool = Math.min(CRW.boss.burst, B.pool + CRW.boss.rate * dt / 1000);
  if (m.dead || m.remove) { B.m = null; B.hs = []; return; }
  if (B.fell) return;
  if (B.w !== w || !w.actors.includes(m) || Math.hypot(m.x - p.x, m.y - p.y) > 720) { if (B.w) B.w.actors = B.w.actors.filter(q => q !== m); B.m = null; B.hs = []; return; }
  // (poison and burning take health directly: counted the same way)
  const want = m.maxHp * crBossShare(B); if (m.hp < want - 1) { const f = Math.min((want - m.hp) / m.maxHp, B.pool); B.f = Math.min(1, B.f + f); B.pool -= f; } m.hp = Math.max(1, m.maxHp * crBossShare(B));
  if (crBossLeft() <= -60000) { w.actors = w.actors.filter(q => q !== m); w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: '#ffd27a' }); B.m = null; B.hs = []; B.over = true; g.toast(`${m.label} goes back to sleep. It returns with the next hour`, '#ffd27a'); return; }
  if (performance.now() - B.at > 8000) crBossTell(g); if (crBossShare(B) <= 0.001) { crBossEnd(g); return; }
  m.wboss.tag = B.n > 1 ? `${B.n} hunters` : 'World boss';
  B.hs.forEach((H, i) => { const a = H.a, s = i % 2 ? 1 : -1, x = m.x + s * (34 + i * 7), y = m.y + 8 - i * 9; a.x += (x - a.x) * Math.min(1, dt / 300); a.y += (y - a.y) * Math.min(1, dt / 300); if (!H.on) { H.on = true; a.x = x; a.y = y; } a.dir = s > 0 ? 3 : 1; a.t += dt; });
}

// ---- R67: a coin for a friend. Friends are hunters you met: worlds visited, visitors, ghosts waved at
function crFriends(pr) {
  const V = visPr(pr), C = crPr(pr), B = visBlkIds(), M = {}; for (const [id, s] of Object.entries(C.met)) M[id] = { id, n: s.n, lv: s.lv, c: s.c, at: s.at }; for (const b of V.book) if (b.id) M[b.id] = { id: b.id, n: b.n, lv: b.lv, c: b.c, at: b.at }; for (const [id, s] of Object.entries(V.stamps)) M[id] = { id, n: s.n, lv: s.lv, c: s.c, at: s.at };
  return Object.values(M).filter(q => /^[0-9a-f]{16}$/.test(q.id) && !B.includes(q.id)).sort((a, b) => b.at - a.at).slice(0, 40);
}
const crSent = pr => { const C = crPr(pr), d = jrnDay(); if (!C.sent || C.sent.d !== d) C.sent = { d, ids: [] }; return C.sent.ids; };
function crGift(g, F) {
  const pr = g.profile, S = crSent(pr); if (S.includes(F.id)) return; if (S.length >= 5) { g.toast('Five gifts a day. Tomorrow again', '#c9c1a8'); return; } if (!crShare(pr)) { crAsk(g, true); return; }
  S.push(F.id); crPost('gift', { to: F.id, name: netName(pr), lv: pr.lv || 1, cls: pr.cls || 0 }).then(() => { g.toast(`A summon coin is on its way to ${visClean(F.n)}`, HRT.col); g.save(); }).catch(e => { if (e.code !== 429) S.splice(S.indexOf(F.id), 1); g.toast(e.code === 429 ? e.message : 'The gift could not be sent. Try again in a moment', '#ffb07a'); });
}
{ const base = visGiftIn; visGiftIn = (game, G) => {
  if (!G || (G.i !== 'coin' && G.i !== 'guide')) return base(game, G); if (visBlkIds().includes(G.id)) return; const n = visClean(G.name);
  if (G.i === 'coin') { crPr(game.profile).met[G.id] = { n, lv: G.lv, c: G.cls, at: Date.now() }; sendMail(game, { title: `A coin from ${n}`, from: `${n}, Lv ${G.lv}`, text: `${n} thought of you today and sent a summon coin. You can send one back: WANDER, then TOGETHER, then FRIENDS.`, gifts: { coins: 1 } }); }
  else { const C = crPr(game.profile); C.taught = (C.taught || 0) + 1; sendMail(game, { title: `${n} has grown up`, from: 'The Guild of Hearthvale', text: `${n} took their first steps beside your echo, and reached level ${G.lv} today. That is ${C.taught} young hunter${C.taught > 1 ? 's' : ''} you have guided. Thank you.`, gifts: { coins: 10, gold: 1000 } }); }
}; }

// ---- R68: guides
const GDE = { lv: 30, grown: 10, col: '#ffe08a', say: ['Stay close. We do this one together.', 'Blow, blow, step back. There is no hurry.', 'Your cards are on Q, E and R. Use them often!', 'When you are tired, go home. It will all still be here.'] };
const guideWant = g => { const pr = g.profile, C = crPr(pr); return !!(pr.firstDay && pr.firstDay.step === 'done' && !C.guide && (pr.lv || 1) < GDE.grown && (pr.playMs || 0) < 3600000 && tripOn(g) && !g.visEcho && !eveShared(g)); };
function guideFind(g) { if (CRX.gAsk) return; CRX.gAsk = true; crPost('guide', { find: 1 }).then(E => { if (E && E.p && CLASSES[E.p.cls]) CRX.guide = E; }).catch(() => { setTimeout(() => { CRX.gAsk = false; }, 240000); }); }   // (nobody guides yet: asked again in a few minutes)
function guideGo(g) {
  const E = CRX.guide, pr = g.profile; let P; try { P = visEchoHero(E); } catch (e) { CRX.guide = null; return; } const vis = { id: E.id, name: netName(P), lv: P.lv, cls: P.cls, gave: false }; CRX.guide = null; crPr(pr).guide = E.id;
  g.visEcho = { P, vis, w0: null, in: false, hunt: true, have: 0, D: {}, cast: 0, a: null, w: null, guide: true, sayT: 1800, sayI: 0 }; g.toast(`${vis.name} walks with you: ${VIS.goal.need} monsters, then they rest`, GDE.col); g.save();
}
{ const base = visEchoActor; visEchoActor = (E, ...r) => { const a = base(E, ...r); if (E.guide) { a.label = `GUIDE · ${E.vis.name}`; a.marker = GDE.col; } return a; }; }
function guideTick(g, dt) {
  const E = g.visEcho, pr = g.profile, C = crPr(pr); if (E && E.guide && E.a && !E.done && (E.sayT -= dt) <= 0 && E.sayI < GDE.say.length) { E.sayT = 22000; let s = GDE.say[E.sayI++]; if (TOUCH.on) s = s.replace('are on Q, E and R', 'are the three round buttons'); E.a.say = { s, t: 5200 }; }
  if (C.guide && !C.guided && (pr.lv || 1) >= GDE.grown && !CRX.gDone) { CRX.gDone = true; crPost('guide', { done: C.guide, name: netName(pr), lv: pr.lv }).then(() => { C.guided = true; g.save(); }).catch(() => { CRX.gDone = false; CRX.gWait = performance.now() + 120000; }); }
}
function guideSwitch(g) {
  const pr = g.profile, C = crPr(pr); if (C.guideOn) { C.guideOn = 0; g.save(); crPost('guide', { off: 1 }).catch(() => {}); g.toast('You no longer guide new hunters', '#c9c1a8'); return; }
  if ((pr.lv || 1) < GDE.lv) { g.toast(`Guides are Lv ${GDE.lv} or more`, '#ffb07a'); return; }
  zAsk({ title: 'BE A GUIDE?', name: 'Your echo walks with new hunters', nameCol: GDE.col, col: GDE.col, yes: 'YES', no: 'NOT NOW', lines: ['A copy of your hero helps them for one hunt.', 'They see your hero: name, class, level, look and gear.', 'You get a letter and 10 coins when one reaches Lv 10.'], onYes: () => guideSend(g, true) });
}
function guideSend(g, say) { const pr = g.profile, C = crPr(pr); crPost('guide', { p: visTrim(pr) }).then(() => { C.guideOn = Date.now(); g.save(); if (say) g.toast('Thank you. New hunters will meet your echo', GDE.col); }).catch(() => { if (say) g.toast('That did not work. Try again in a moment', '#ffb07a'); }); }

// ---- the one question, and the switch
function crAsk(g, again) {
  const C = crPr(g.profile); C.asked = true;
  zAsk({ stay: true, title: 'MEET OTHER HUNTERS?', name: again ? 'This needs SHOW ME TO OTHERS' : 'Your hero can join the others', nameCol: CRW.col, col: CRW.col, yes: 'YES', no: 'NOT NOW', lines: ['Your ghost walks in their worlds, and you join the weekly league.', 'They see your hero: name, class, level, look and which area.', 'Change it any time: WANDER, then TOGETHER.'],
    onYes: () => { C.on = true; g.save(); CRX.t = 0; g.toast('The others can see you now', CRW.col); }, onNo: () => { C.on = C.on === true; g.save(); } });
}
// ---- THE TOGETHER SCREEN
function crowdMenu(tab = 0) { return { type: 'crowd', tab, cur: 0, scroll: 0, t: 0 }; }
const crEnds = () => { const ms = (7 - ((crNow() / 864e5 + 3) % 7)) * 864e5, h = Math.floor(ms / 3600000); return h >= 24 ? `${Math.floor(h / 24)} day${h >= 48 ? 's' : ''}` : `${Math.max(1, h)} h`; }, crClock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
function crowdRows(g, m) {
  const pr = g.profile, C = crWk(g), D = CRX.d;
  if (m.tab === 1) return ((D && D.league && D.league.rows) || []).map((q, i) => ({ name: `${i + 1}. ${visClean(q.n)}`, col: q.me ? '#ffe08a' : i < 3 ? '#fff6dc' : undefined, sub: `Lv ${q.l} ${visClass(q.c)}${q.me ? ' · you' : ''}`, right: crNum(q.me ? Math.max(q.p, C.p || 0) : q.p), draw: i < 3 ? VIC.cup : VIC.hunter }));
  if (m.tab === 2) { const S = crSent(pr); return crFriends(pr).map(F => ({ id: 'gift', F, name: `${visClean(F.n)} · Lv ${F.lv}`, sub: `${visClass(F.c || 0)} · ${S.includes(F.id) ? 'your coin is on its way' : 'send a summon coin, it costs you nothing'}`, right: S.includes(F.id) ? 'SENT' : 'SEND', rightCol: S.includes(F.id) ? '#8fffb0' : '#ffd23f', dim: S.includes(F.id), draw: VIC.hunter })); }
  if (m.tab === 3) return CR_NOTES.map((s, t) => ({ id: 'note', t, name: `“${s}”`, draw: (x, y) => crLetter(x, y, 1.5) }));
  const n = D ? D.open || 0 : 0, left = crBossLeft(), k = D ? Math.min(1, D.goal / D.target) : 0, nx = CR_GIFTS[C.got || 0], B = crBoss();
  return [{ id: 'wdmg', name: 'WORLD DAMAGE', col: '#ffe08a', sub: D && D.wdmg != null ? `Everyone’s damage · yours this week ${crNum(C.wme)}` : 'Looking for the others…', right: D && D.wdmg != null ? crNum(wdShown(g, performance.now())) : '', rightCol: '#ffd83f', draw: VIC.planet },
    { id: 'goal', name: 'THIS WEEK’S BAR', col: '#ffe08a', sub: D ? `${D.helpers ? `${D.helpers} hunter${D.helpers > 1 ? 's' : ''} · ` : ''}${(C.k || 0) < WDG.need ? `defeat ${WDG.need - Math.floor(C.k || 0)} more monsters for the gifts` : nx ? `next gift at ${((C.got || 0) + 1) * 25}%: ${nx[0]}` : 'all four gifts are yours'} · ends in ${crEnds()}` : 'Looking for the others…', right: `${Math.floor(k * 100)}%`, draw: VIC.gifts },
    { id: 'boss', name: 'WORLD BOSS', sub: B.over ? 'You were there this hour. Rest a while' : left > 0 ? `${CR_BOSS[B.h % CR_BOSS.length]} is awake, out in the Wilds` : 'The first 15 minutes of every hour, out in the Wilds', right: left > 0 && !B.over ? crClock(left) : `in ${Math.ceil((3600000 - crNow() % 3600000) / 60000)} min`, draw: VIC.boss },
    { id: 'join', name: 'JOIN A HUNTER', col: '#c8f0ff', sub: n ? `${n} world${n > 1 ? 's' : ''} open right now · one tap and you are there` : 'Nobody is open right now: you will meet an echo', draw: VIC.go },
    { id: 'share', name: 'SHOW ME TO OTHERS', sub: C.on ? 'They see your ghost, your notes and your place in the league' : 'Off: you see them, they never see you', right: C.on ? 'ON' : 'OFF', rightCol: C.on ? '#8fffb0' : '#c9c1a8', draw: VIC.glass },
    { id: 'guide', name: 'BE A GUIDE', sub: C.guideOn ? `Your echo helps new hunters${C.taught ? ` · ${C.taught} grown up` : ''}` : (pr.lv || 1) < GDE.lv ? `From Lv ${GDE.lv}: your echo helps new hunters` : 'Your echo walks a new hunter’s first hunt with them', right: C.guideOn ? 'ON' : 'OFF', rightCol: C.guideOn ? '#8fffb0' : '#c9c1a8', dim: (pr.lv || 1) < GDE.lv && !C.guideOn, draw: VIC.map }];
}
MAIN_MENU_UPDATE.crowd = (g, m, dt) => {
  m.t += dt; if (!m.asked && crwCan(g) && !CRX.busy && CRX.t < CRW.every - 15000) { m.asked = true; CRX.t = 0; } const rows = crowdRows(g, m), N = panelNav(m, rows.length, 4), pr = g.profile, C = crPr(pr); if (N.back || btnHit(VIS_CLOSE)) { g.closeMenu(); return; }
  if (!N.ok || m.t < 250) return; const r = rows[m.cur]; if (!r || r.dim) return;
  if (r.id === 'boss') { if (crBossOpen(g) && g.scene === 'world') { g.closeMenu(); crBossGo(g); } } else if (r.id === 'join') visFind(g); else if (r.id === 'guide') guideSwitch(g); else if (r.id === 'gift') crGift(g, r.F); else if (r.id === 'note') crNoteLeave(g, r.t);
  else if (r.id === 'share') { if (C.on) { C.on = false; g.save(); CRX.t = 0; g.toast('You are private again', '#c9c1a8'); } else crAsk(g); }
};
MAIN_MENU_DRAW.crowd = (g, m, now) => {
  const D = CRX.d, C = crWk(g), on = crShare(g.profile), lg = D && D.league, t = CRW.tiers[lg ? lg.t : C.tier || 0];
  panelMenu(m, { title: 'TOGETHER', tabs: ['TODAY', 'LEAGUE', 'FRIENDS', 'NOTES'], rows: crowdRows(g, m), buttons: [VIS_CLOSE], empty: !invServer() ? 'This needs the game online.' : m.tab === 2 ? 'Nobody yet. Wave at a ghost or visit a world.' : on ? 'Defeat a few monsters and your league opens in a minute.' : 'Turn on SHOW ME TO OTHERS to join the league.',
    info: m.tab === 1 ? `${t} League · top 5 move up · ends in ${crEnds()}` : m.tab === 2 ? `${5 - crSent(g.profile).length} of 5 gifts left today` : m.tab === 3 ? 'Pick one: it is left where you stand' : '' }, now);
};

// ---- the one line in the world: whatever matters most right now
TRIP.more.push(g => {
  if (!crwCan(g) || !CRX.d) return null; const w = g.world, B = CRX.B; if (B && B.m) return { s: `${B.m.label} ${Math.ceil(crBossShare(B) * 100)}%${B.n > 1 ? ` · ${B.n} hunters` : ''}`, col: '#ffd27a', p: 2 };
  if (CRX.guide && guideWant(g)) return { s: `Hunt with a guide: ${visClean(CRX.guide.p.look && CRX.guide.p.look.name)}, Lv ${CRX.guide.p.lv}`, col: GDE.col, p: 2, tap: () => guideGo(g) };
  if (crBossOpen(g) && !eveShared(g)) return tripOut(g) && w.overworld && !w.interior ? { s: `World boss ${crClock(crBossLeft())} · tap to fight`, col: '#ffd27a', p: 1, tap: () => crBossGo(g) } : { s: `World boss in the Wilds ${crClock(crBossLeft())}`, col: '#ffd27a', tap: () => g.openMenu(crowdMenu()) };
  if (CRX.d.open > 0 && !visWhyNot(g)) return { s: `${CRX.d.open} hunter${CRX.d.open > 1 ? 's' : ''} open · tap to join`, col: CRW.col, p: 1, tap: () => visFind(g) };
  const L = CRX.d.league, i = L ? L.rows.findIndex(q => q.me) : -1; if (i >= 0 && L.rows.length > 1) return { s: `${CRW.tiers[L.t]} League: place ${i + 1} of ${L.rows.length}`, col: CRW.col, p: -1, tap: () => g.openMenu(crowdMenu(1)) };
  return { s: `World damage: week ${Math.min(100, Math.floor(100 * CRX.d.goal / CRX.d.target))}%`, col: '#ffe08a', p: -1, tap: () => g.openMenu(crowdMenu()) };
});
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => {
  const r = base(w, now, items), g = window.GAME; if (!g || g.world !== w || !w.player) return r; const X = CRX.ghost, B = CRX.B, p = w.player;
  if (X && X.w === w) items.push({ y: X.a.y, draw: () => crGhostDraw(X, now) }); if (B && B.m && B.w === w) for (const H of B.hs) if (H.on) items.push({ y: H.a.y, draw: () => { crGhostDraw(H, now); const x = H.a.x, y = H.a.y - 46; (w.lateDraw = w.lateDraw || []).push(() => worldTag([[visClean(H.n), '#d8f0ff', 7.5]], x, y)); } });
  if (CRX.nw === w && w.overworld && !w.interior) for (const N of CRX.notes) if (Math.abs(N.x - p.x) < 440 && Math.abs(N.y - p.y) < 340) items.push({ y: N.y + 12, draw: () => crNoteDraw(N, !g.menu && Math.hypot(N.x - p.x, N.y - p.y) < 24 ? w : null, now) }); return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME; try { const w = g && g.world; if (w && w.player && g.profile && !g.menu && !stayGuest(g) && crwCan(g)) {
    if (hit('Enter')) { const N = crNoteNear(g); if (N && crThank(g, N)) { pressed.delete('Enter'); return; } }
    crGhostTick(g, dt); crBossTick(g, dt); guideTick(g, dt);
  } } catch (e) { if (!crSync.warned) { crSync.warned = true; console.warn('crowd', e); } } return uw(dt);
}; }
function crSecond(g) {
  if (!crwCan(g)) return; crWatch(g); const awake = performance.now() - STAY.at < STAY.idle && !document.hidden; if (awake && (CRX.t -= 1000) <= 0 && !CRX.busy) { CRX.t = CRW.every; crSync(g); } if (g.scene !== 'world' || !g.world || !g.world.player || stayGuest(g) || !CRX.d) return;
  const C = crPr(g.profile), a = crArea(g); if (a && !eveShared(g) && jrnReady(g.profile) && (a !== CRX.area || CRX.nw !== g.world && performance.now() - CRX.nAt > 5000 || performance.now() - CRX.nAt > 600000)) crNotesGet(g, a); if (guideWant(g)) guideFind(g); if (CRX.gWait && performance.now() > CRX.gWait) { CRX.gWait = 0; CRX.gDone = false; }
  if (C.on === undefined && !C.asked && (g.profile.playMs || 0) > 480000 && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done') && eveCalm(g) && !g.world.actors.some(q => q.kind === 'monster' && !q.ally && !q.dead && q.chasing)) crAsk(g);
  if (C.guideOn && Date.now() - C.guideOn > 7 * 864e5 && !CRX.gSent) { CRX.gSent = true; guideSend(g); }
  if (crBossOpen(g) && CRX.told !== crHour() && tripOut(g) && !g.banner && !eveShared(g) && crBossLeft() > 60000) { CRX.told = crHour(); g.toast(`${CR_BOSS[crHour() % CR_BOSS.length]} is awake! Tap World boss at the right`, '#ffd27a'); }
}
setInterval(() => { try { crSecond(window.GAME); } catch (e) { if (!crSecond.warned) { crSecond.warned = true; console.warn('crowd second', e); } } }, 1000);

;
// ==== js/worlddmg.js ====
'use strict';
// WORLD DAMAGE (2026-12-30, the user: "dragonball z battle of gods has a global counter i want one but for damage"; BUILD IT: A).
// After js/crowd.js. The server's side: tools/serve.py /crowd/sync (dmg in; wdmg, helpers and took back).
//   LIVE         /crowd/dmg, every few seconds (wdLive below)
//   THE NUMBER   every hunter's damage added up since the first day. It never starts again. Shown on the hub beside INVADE and on TOGETHER.
//   THE BAR      this week's, with the four gifts (crowd.js CR_GIFTS). It took the place of the weekly monster goal and goes on from it.
//                It does not count damage: a Lv 250 hero does 20,000 times a Lv 68 hero's and would fill it alone. It counts health taken:
//                a whole monster is 1, a boss 10, whatever anyone's level. At most WDG.minute a minute.
// What counts: hits, burns and helpers' blows on foes out in the world, caves, tower, rifts and raids. No dummies, no training, no arena, no duels.
// What is not sent yet is kept in the save (pr.crowd.w damage, .ek health), so an offline day is added at the next connection.
// pr.crowd: w, ek, wme (your damage this week), k (your health taken this week), wt (the last total seen), wv (the number last shown)
const WDG = { call: 1e12, need: 20, boss: 10, minute: 150, first: 1800, glide: 3600, live: 1.25e11, liveKills: 250, send: 6000, look: 3000, h: 13 };
const WDX = { left: new WeakMap(), mt: 0, mn: 0, pr: null, from: 0, to: 0, t0: 0, ms: 0, sent: false, pic: null, str: '', at: 0, g: { t: 0, n: 0 } };
const wdBoss = m => !!(m && (m.boss || m.miniBoss || m.eveBoss || m.wboss || m.guardian != null && m.guardian !== false));
// health taken from a foe: s, a share of one whole foe
function wdWork(g, m, s) {
  if (!(s > 0)) return; const C = crWk(g), now = performance.now(); if (now - WDX.mt > 60000 || now < WDX.mt) { WDX.mt = now; WDX.mn = 0; }
  const n = Math.min(s * (wdBoss(m) ? WDG.boss : 1), WDG.minute - WDX.mn); if (n > 0) { WDX.mn += n; C.k = (C.k || 0) + n; C.ek = (C.ek || 0) + n; }
}
function wdAdd(g, n) { if (!(n > 0) || !isFinite(n)) return; const C = crWk(g); n = Math.min(Math.round(n), WDG.call); C.w = Math.min(9e15, (C.w || 0) + n); C.wme = Math.min(9e15, (C.wme || 0) + n); }
// a blow landed (dmgfont.js dmgTally; def null: a burn's or poison's tick). Only this player's own: a co-op friend counts theirs on their side
function wdHit(h, def, n) {
  const g = window.GAME, w = g && g.world; if (!g || !g.profile || g.scene !== 'world' || !w || h !== w.player || stayGuest(g)) return;
  if (def ? def.dummy || def.ally || def.pet || def.netGid || def.coop2 : h.tallyDummy) return;
  if (!isFinite(n)) return; wdAdd(g, n); if (!def || def.kind !== 'monster' || !(def.maxHp > 0)) return;
  const L = WDX.left.has(def) ? WDX.left.get(def) : 1, s = Math.min(L, n / def.maxHp); if (s > 0) { WDX.left.set(def, L - s); wdWork(g, def, s); }
}
// a foe is down (crowd.js onMonsterKill): what no blow took from it (a curse, a black hole) is yours too, unless friends are here to have done it
function wdKill(g, m) { const L = WDX.left.has(m) ? WDX.left.get(m) : 1; WDX.left.set(m, 0); if (typeof netPartyGuests === 'function' && netPartyGuests()) return; wdWork(g, m, L); }
// a guest in a friend's world: their blows land on the host's side, so they are read off their own TOTAL DAMAGE, and a kill is a foe
{ const base = netKillHooks; netKillHooks = (game, w, K, ...a) => { const r = base(game, w, K, ...a); try { if (K && game.profile) wdWork(game, { miniBoss: K.mini, guardian: K.guardian }, 1); } catch (e) {} return r; }; }
setInterval(() => { try {
  const g = window.GAME, p = g && g.world && g.world.player, G = WDX.g; if (!p || !g.profile || g.scene !== 'world' || !stayGuest(g)) { G.t = G.n = 0; return; }
  const t = p.tally || 0, n = p.tallyN || 0; if (!(p.tallyT > 0)) { G.t = G.n = 0; return; }
  wdAdd(g, n < G.n || t < G.t ? t : t - G.t); G.t = t; G.n = n;
} catch (e) {} }, 400);
// the server has them (took): what was sent is no longer waiting. An older server knows no world damage: it stays with you
function wdSent(g, r, kills, dmg) {
  const C = crWk(g); if (r.took === false) return; C.ek = Math.max(0, (C.ek || 0) - kills); if (r.wdmg == null) return;
  C.w = Math.max(0, (C.w || 0) - dmg); C.wt = r.wdmg; if (dmg > 0 && !WDX.sent) { WDX.sent = true; if (g.save) g.save(); }   // (a waiting day is not sent twice)
}
// ---- LIVE (2026-12-31, the user: "make sure the world damage updates in real time"): a small call of its own, /crowd/dmg. In a fight what
// you did goes out every 6 s; with the hub or TOGETHER open the number is read every 3 s, and runs up to the new one without stopping.
// It stops while the page is hidden or nobody is at the game. The minute's sync still counts too (it takes a big offline day).
const WDL = { sent: -1e9, look: -1e9, wait: 0, fail: 0, asking: false };
const wdLooking = g => !!(g.menu && (g.menu.type === 'crowd' || g.scene === 'hub' && g.menu.type === 'hub'));
function wdLive(g) {
  if (!g || !g.profile || g.scene === 'title' || !invServer() || document.hidden || CRX.test || WDL.asking || CRX.busy) return;
  const now = performance.now(); const look = wdLooking(g); if (now < WDL.wait || now - STAY.at > (look ? 300000 : STAY.idle)) return;
  const pr = g.profile, C = crWk(g), was = CRX.d, send = now - WDL.sent >= WDG.send, kills = send ? Math.min(WDG.liveKills, Math.floor(C.ek || 0)) : 0, dmg = send ? Math.min(WDG.live, Math.floor(C.w || 0)) : 0;
  if (!(kills || dmg) && !(look && now - WDL.look >= WDG.look)) return;
  if (kills || dmg) { WDL.sent = now; CRX.busy = true; } WDL.look = now; WDL.asking = true;
  crPost('dmg', { kills, dmg }).then(r => {
    WDL.fail = 0; if (g.profile !== pr || r.wdmg == null || !(kills || dmg) && CRX.d !== was) return;   // (a sync came in between: its number is newer)
    if (kills || dmg) wdSent(g, r, kills, dmg); else C.wt = r.wdmg;
    const D = CRX.d; if (D) { D.wdmg = r.wdmg; if (D.wk === r.wk) { D.goal = r.goal; D.target = r.target; D.helpers = r.helpers; crGoalPay(g); } }
  }).catch(() => { WDL.fail++; WDL.wait = performance.now() + Math.min(300000, 15000 * 2 ** Math.min(5, WDL.fail - 1)); }).finally(() => { WDL.asking = false; if (kills || dmg) CRX.busy = false; });
}
setInterval(() => { try { wdLive(window.GAME); } catch (e) { if (!wdLive.warned) { wdLive.warned = true; console.warn('world damage live', e); } } }, 500);
const wdTotal = g => { const C = crPr(g.profile), t = CRX.d && CRX.d.wdmg != null ? CRX.d.wdmg : C.wt; return t == null ? null : t + Math.floor(C.w || 0); };

// ---- THE HUB'S TILE, beside INVADE (2026-12-31, the user: "world damage bar is small and other notifications overlap it", then "lets go with B".
// It was a thin strip under INVADE that the hub's messages were read in. They have a line of their own at the foot now: main.js drawToasts)
const wdBox = () => { const T = INV_TILE(); return { x: T.x + T.w + HUB_L.gap, y: T.y, w: T.w, h: T.h }; };
// the number runs up from where you last saw it, then keeps climbing with the live news
function wdShown(g, now) {
  const C = crPr(g.profile), T = wdTotal(g); if (T == null) return null; const still = typeof SET !== 'undefined' && SET.motion;
  if (WDX.pr !== g.profile) { WDX.pr = g.profile; WDX.from = WDX.to = Math.min(T, C.wv || 0); WDX.t0 = now; WDX.ms = 0; }
  const k = WDX.ms > 0 ? clamp((now - WDX.t0) / WDX.ms, 0, 1) : 1, v = WDX.from + (WDX.to - WDX.from) * (WDX.ms === WDG.first ? 1 - (1 - k) ** 3 : k);
  if (T !== WDX.to) { const quick = WDX.ms === 0 || now - WDX.seen > 2000; WDX.from = Math.min(v, T); WDX.to = T; WDX.t0 = now; WDX.ms = still ? 1 : quick ? WDG.first : WDG.glide; }
  WDX.seen = now; C.wv = Math.round(v); return Math.round(v);
}
function drawWorldDmg(g, m, now) {
  const B = wdBox(), on = !!m.wdOn, { x, w, h } = B, y = B.y + (on ? -2 : 0), col = '#ffd83f', D = CRX.d, n = wdShown(g, now), net = invServer();
  // (the glass, the gold wash, the inner line, the frame and the bevel are INVADE's, invasion.js drawInvTile)
  ctx.save(); ctx.shadowColor = on ? hexA(col, 0.6) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 10 : 4) * RES; ctx.shadowOffsetY = on ? 0 : 1.5 * RES;
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, on ? 'rgba(66,46,18,0.97)' : 'rgba(42,29,16,0.95)'); bg.addColorStop(1, 'rgba(12,8,14,0.94)');
  ctx.fillStyle = bg; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = on ? hexA(col, 0.9) : 'rgba(190,140,50,0.5)'; ctx.lineWidth = on ? 1.2 : 0.7; rrect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 5); ctx.stroke();
  hubFrame(x - 3, y - 3, w + 6, h + 6, 0.62);
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.10)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, w - 8, 7); }
  iconCentered('items', homeIcon(66), x + 27, y + 26, 36); goldText('WORLD DAMAGE', x + 51 + goldTextW('WORLD DAMAGE', 12) / 2, y + 16, 12, {});
  if (n != null) {
    const s = n.toLocaleString('en-US'); if (!WDX.pic || s !== WDX.str && (now - WDX.at > 45 || now < WDX.at)) { WDX.pic = dmgMake(WDX.pic || document.createElement('canvas'), s, DMG_TOTAL, false); WDX.str = s; WDX.at = now; }
    // (as big as fits, in whole screen pixels: a longer number is drawn a step smaller)
    const t = ctx.getTransform(), room = w - 51 - 9; let z = Math.max(1, Math.round(t.a * 1.55)); while (z > 1 && WDX.pic.width * z / t.a > room) z--;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; dmgPut(t, WDX.pic, x + 50 + WDX.pic.width * z / t.a / 2, y + 36, z); ctx.restore();
  }
  const by = y + 58;
  if (D && net) {
    // (a phone's BACK button lies over the tile's corner: the bar stops before it)
    const k = Math.min(1, D.goal / D.target), pw = textW('100%', 8), end = x + w - (typeof TOUCH !== 'undefined' && TOUCH.on ? 26 : 11), bx = x + 13 + textW('This week', 7.5) + 7, bw = end - pw - 6 - bx;
    text('This week', x + 13, by, '#f0e2c2', 7.5, 'left'); text(`${Math.floor(k * 100)}%`, end, by, '#ffe08a', 8, 'right');
    ctx.fillStyle = '#0c0705'; ctx.fillRect(bx, by - 4, bw, 8); ctx.fillStyle = '#f0b81e'; ctx.fillRect(bx + 1, by - 3, (bw - 2) * k, 6); ctx.fillStyle = '#ffe98a'; ctx.fillRect(bx + 1, by - 3, (bw - 2) * k, 1.5);
    ctx.strokeStyle = 'rgba(232,190,100,0.9)'; ctx.lineWidth = 0.8; ctx.strokeRect(bx, by - 4, bw, 8);
    for (const q of [0.25, 0.5, 0.75]) { ctx.fillStyle = q <= k ? '#6a4300' : '#c9a45a'; ctx.fillRect(bx + bw * q - 0.4, by - 3, 0.8, 6); }
  } else text(net ? 'Looking for the others…' : 'Go online to add yours', x + 13, by, '#f0e2c2', 7.5, 'left');
}
{ const dh = drawHub; drawHub = (game, m, now) => { const c = m.cur; if (m.wdOn) m.cur = -1; let r; try { r = dh(game, m, now); } finally { m.cur = c; } try { if (game.profile) drawWorldDmg(game, m, now); } catch (e) { if (!drawWorldDmg.warned) { drawWorldDmg.warned = true; console.warn('world damage', e); } } return r; }; }
{ const uh = updateHub; updateHub = (game, m, dt) => {
  if (!game.profile || game.invSeek && game.invSeek.go) return uh(game, m, dt);
  const B = wdBox(), open = () => { mouse.click = false; m.wdOn = false; game.openMenu(crowdMenu()); };
  if ((m.t || 0) >= HUBTAP.ms && clicked(B.x, B.y, B.w, B.h)) { open(); return; }
  if (m.wdOn) {
    if (hit('ArrowUp', 'KeyW')) { m.wdOn = false; return; }
    if (hit('ArrowLeft', 'KeyA')) { m.wdOn = false; m.invOn = true; return; }
    if (hit('Enter', 'Space', 'KeyJ')) { open(); return; }
    if (hit('ArrowDown', 'KeyS', 'ArrowRight', 'KeyD')) return;
    if (mouse.click) m.wdOn = false;
  } else if (m.invOn) { if (hit('ArrowRight', 'KeyD')) { m.invOn = false; m.wdOn = true; return; } }
  // (down from the bottom row goes to the tile under you)
  else if (m.cur >= 0 && HUB_OPTS[m.cur] && HUB_BTN(m.cur).row === HUB_GRID.length - 1 && HUB_BTN(m.cur).x + HUB_BTN(m.cur).w / 2 > B.x && hit('ArrowDown', 'KeyS')) { m.wdOn = true; return; }
  return uh(game, m, dt);
}; }

;
// ==== js/early.js ====
'use strict';
// THE SMALL ONES (2026-12-26, the 30 minute list, part 5). After js/crowd.js.
//   R11 SOMETHING GOOD   in a new hero's first ten minutes no minute goes by empty: after 60 s without a find, one lies at their feet
//   R75 LOST?            45 s without getting anywhere in the first hour: a trail of small lights runs to the goal, and one line says what it is
//   R78 SHORT WORDS      the tips in one breath each (English; the other languages keep their own full lines until they are translated)
//   R82 A REMINDER       the phone app only, off until you turn it on (SETTINGS, COMFORT): one quiet notice a day at the hour you pick,
//                        never on a day you already played, and it stops by itself after three without an answer (ZenRemindPlugin.java)
// R4 (the beach first) is in boot.js and core.js: ZCH_FIRST.

// ---- R11
const GLAD = { gap: 60000, end: 600000, i: 0, col: '#ffe9a8', list: [
  ['A summon coin, half in the sand!', 'A summon coin in the grass!', () => ({ kind: 'coin', item: { tier: 9 } })],
  ['Something shiny washed up here', 'Somebody dropped this. It fits you!', (g, z) => ({ kind: 'gear', item: tripBetter(g.profile, { tier: z }) || makeGear(pick(GEAR_SLOTS), Math.min(9, z + 1), g.profile.cls) })],
  ['Another coin. The sea is kind today', 'Another summon coin!', () => ({ kind: 'coin', item: { tier: 9 } })],
  ['A card between the shells!', 'A card, caught in the grass!', (g, z) => { const c = gachaRoll(); c.tier = clamp(c.tier, 2 + z, 5); return { kind: 'card', item: c }; }]] };
const gladMark = pr => (pr.lv || 1) * 1000 + (pr.coins || 0) + (pr.cards || []).length * 10 + (pr.gear || []).length * 10 + (pr.goals3 || 0) * 100 + (pr.pulls || 0) * 5;
function gladTick(g, dt) {
  const pr = g.profile, w = g.world, p = w.player, F = pr.firstDay; if (!F || (pr.playMs || 0) > GLAD.end) return; const k = gladMark(pr); if (GLAD.pr !== pr || k !== GLAD.k) { GLAD.pr = pr; GLAD.k = k; GLAD.t = 0; return; }
  if (performance.now() - STAY.at < STAY.idle) GLAD.t += dt; if (GLAD.t < GLAD.gap || g.menu || p.dead || p.driving || !w.overworld || w.interior || g.levelFx || g.goalCard || F.gift10 || F.askName) return;
  const R = regionAt(p.x), z = Math.max(0, R && R.zone), Q = GLAD.list[GLAD.i++ % GLAD.list.length], s = findOpen(w, p.x + (p.dir === 3 ? -30 : 30), p.y + 6); GLAD.t = 0;
  w.drops.push({ ...Q[2](g, z), x: s.x, y: s.y, keep: true }); w.rings.push({ x: s.x, y: s.y, r: 18, t: 0, col: GLAD.col }); g.toast(Q[F.step === 'shore' ? 0 : 1], GLAD.col);
}

// ---- R75
const LOST = { after: 45000, show: 14000, until: 0, col: '#ffe9a8' };
const lostMark = g => { const pr = g.profile, S = pr.story || {}, w = g.world; return [pr.lv, Math.floor(pr.exp || pr.xp || 0), S.ch, S.step, S.n, (pr.cards || []).length, pr.coins, pr.pulls, (pr.firstDay || {}).step, (pr.firstDay || {}).s, w.region, !!w.home, farmMark(pr)].join('|'); };
// where to, and why: the first quest, the story's place, else the nearest monster
function lostGoal(g) {
  const w = g.world, p = w.player, pr = g.profile; if (!w.overworld || w.interior) return null; const f = fdGoal(g, w); if (f) return { x: f.x, y: f.y, s: 'Follow the lights to your next step' };
  if (w.storyGoal) return { x: w.storyGoal.x, y: w.storyGoal.y, s: 'Follow the lights: your story goes on there' };
  let b = null, bd = 900; for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.dead && !a.dummy) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; b = a; } } if (b) return { x: b.x, y: b.y, s: 'Follow the lights: something to hunt' };
  return inTown(p.x) ? { x: TOWN_OX - 40, y: TOWN_OY + VILLAGE.west[1] * T, s: 'Follow the lights: the road west leads to the Wilds' } : null;
}
function lostGo(g) { const t = lostGoal(g), w = g.world; LOST.t = 0; if (t && Math.hypot(t.x - w.player.x, t.y - w.player.y) > 60) { LOST.until = performance.now() + LOST.show; LOST.w = w; g.toast(t.s, LOST.col); return true; } if (!w.overworld || w.interior) g.toast('The door leads back outside', LOST.col); return false; }
function lostTick(g, dt) {
  const pr = g.profile, p = g.world.player; if (!pr.firstDay || (pr.playMs || 0) > 3600000 || g.menu || p.dead || p.driving || netShared(g)) { LOST.t = 0; return; } const k = lostMark(g); if (k !== LOST.k) { LOST.k = k; LOST.t = 0; return; }
  if (g.world.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && a.chasing)) return; if (performance.now() - STAY.at < 15000) LOST.t = (LOST.t || 0) + dt; if (LOST.t > LOST.after) lostGo(g);
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => {
  const r = base(w, now, items), g = window.GAME; if (g && LOST.until > performance.now() && LOST.w === w && w.player) { const t = lostGoal(g), p = w.player; if (t) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (d < 40) LOST.until = 0; else {
    const L = Math.min(150, d - 16), n = 9, fade = Math.min(1, (LOST.until - performance.now()) / 1200); items.push({ y: p.y + 400, draw: () => { ctx.save(); for (let i = 0; i < n; i++) { const q = ((i / n) + now / 2600) % 1, x = Math.round(p.x + dx / d * (18 + q * L)), y = Math.round(p.y - 6 + dy / d * (18 + q * L) + Math.sin(now / 300 + i * 1.7) * 1.5); ctx.globalAlpha = Math.sin(q * Math.PI) * fade; ctx.fillStyle = 'rgba(255,214,122,0.45)'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, y - 1, 3, 3); } ctx.restore(); } }); } } } return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; try { if (g && g.profile && g.world && g.world.player && !stayGuest(g)) { gladTick(g, dt); lostTick(g, dt); } } catch (e) { if (!gladTick.warned) { gladTick.warned = true; console.warn('early', e); } } return uw(dt); }; }

// ---- R78: the same help, short. (The key words stay as they were, so touchwords.js still says TALK, BLOCK, MORE on a phone)
const TIPS_SHORT = {
  ripe: 'Your crops are ripe! Head home and press Enter on a plot to harvest.', hungry: 'You are getting hungry. Press B for MEAL TIME: a good meal also makes you stronger.', stats: 'You have stat points! Open Tab ▸ STATS and spend them. Each one makes you stronger.',
  dog: 'Grandpa keeps your dog for now. Reach Farm Level 2, then take LOYAL HOUND at the Farm Board.', dogpartner: 'Press N to feed your hound and give it a card. Fill its FOOD BAG and it stays alive.', reset: 'Level 100! You can reset your stat points, twice in all: Tab ▸ STATS ▸ Reset (R).',
  layer: 'Press V to transcend: +40% strength. Pick cards with Q/E/R, press V again and they become one skill.', gbreak: 'Your shield is worn out. Lower your guard for a moment and it comes back.', crusher: 'A red ring means a blow that breaks shields. Step out of the ring!', foeguard: 'That monster has a shield. Hit it from the side or behind.',
  pdodge: 'A perfect dodge! Attack right now: your next hit lands much harder.', charger: 'A red lane means a charge is coming. Step out of the lane, then strike while it is dazed.', foeroles: 'ARCHERS shoot, SHAMANS heal, WARLEADERS make others stronger. Take those out first.', reaction: 'Elements mix! Use a different element on a burning, frozen or poisoned foe and see what happens.',
  elemweak: 'Every monster is weak to one element: +25% damage. The little arrow shows you hit it.', newmove: 'A card with a gold dot has a move of its own. Click it in your collection to read it.', flawless: 'You won without taking a hit: extra EXP! It counts against 3 or more monsters.', breather: 'Out of a fight your HP slowly comes back, as long as you are not hungry.',
  chain: 'Cast two cards close together and the second hits harder. A third one ends the chain with a big hit.', rally: 'That was close! Nothing can hurt you for a moment. Step back and breathe.', guardian: 'A Guardian blocks the road. The sign over it shows what you still need.', cave: 'The black hole eats monsters to rank up. Step into its core to fight its boss for a huge hoard.',
  hole: 'It swallows monsters and grows. The bigger it gets, the better its hoard. It closes after 3 minutes.', holeguard: 'Beat its ten guards first. Then walk into the glowing core to face its boss.', dogfeed: 'Your hound is hurt! Put food in its FOOD BAG (N ▸ FOOD) and it never falls.', parry: 'Spells hurt? Hold L to deflect them. Block just as one lands and it flies back!',
  block: 'Getting hit a lot? Hold L to block. Block just as a blow lands and you stun them.', well: 'A "!" means the well is ready: press Enter. A card, gold, or a surprise.', animal: 'Press Enter beside a wild animal to lead it. The butcher in any town turns it into meat.', leading: 'Monsters hunt an animal you lead. Walk it home safely. No teleport until then.', butcher: 'Press Enter here: the animals you lead become meat for your kitchen.',
  alpha: 'An Alpha is tough and hits twice as hard, but always drops a card, gear, a relic and gold.', spring: 'Stand in the pond to heal and grow stronger. It fades after a short while.', node: 'Press Enter at a sparkle for herbs or ore. It grows back the next day.', sidearea: 'Up high it is gentler. Down deep it is deadlier, with richer chests.', miniboss: 'Every area has a mini boss. Tough, but its loot is far better.', lord: 'A huge boss, once a week. Eat the week\'s meal first (P shows which).',
  night: 'From Lv 5 the night is stronger: more monsters, and 60% better loot.', farm: 'Press Enter on a plot to till it, then again to plant. Keep the soil wet.', yard: 'Press Enter to feed a farm animal. Later it gives you eggs, milk or wool.', build: 'The Farm Board sells a Coop, a Barn, a Silo and a Water Mill.', water: 'A crop dried out! Press Enter to water it. Fill your can at the lake or a well.', rent: 'Rent is due soon: 2,500 G to the Landlord at the bridge. Pay three times and the house is yours.',
  gear: 'From rank D gear can belong to a set. Wear pieces of one set for a bonus. B equips your best.', fusion: 'Click a card and choose Fuse: cards become a stronger one.', cardsfull: 'You can hold 200 cards. Press X twice on a spare to sell it. The rest waits in Storage.', kiready: 'Your gauge is full: V releases it. You hit harder while it lasts.', kibomb: 'Hold its key to charge. In Ki form keep holding to absorb it and double every stat.', egg: 'A dog comes for the bone after 30 minutes. What it eats shapes what it becomes.',
  season: 'Press P. Everything you do fills one bar, with a gift at every step.', contracts: 'Three small jobs every day, paid the moment they are done. See the top right.', workshop: 'Press Z to make gear, tools and potions from what you gather.', dojo: 'Each town has a Dojo. Beat all five masters to learn Ki in Frostmere.' };
const wordsEn = () => tr('ONLINE MARKET') === 'ONLINE MARKET';
for (const id in TIPS_SHORT) { const L = TIPS[id]; if (!L) { console.warn('no tip', id); continue; } const long = L[1], s = TIPS_SHORT[id]; Object.defineProperty(L, 1, { get: () => (wordsEn() ? s : long), configurable: true, enumerable: true }); }

// ---- R82
const REMIND = { hours: [0, 18, 19, 20, 21], say: ['The kettle is on, and your farm is waiting. No hurry.', 'Tonight’s Journey has five small gifts for you, if you feel like it.', 'The lanterns are lit in Hearthvale. Come by if you like.'], P: typeof appPlugin === 'function' ? appPlugin('ZenRemind') : null };
function remindSet(h) {
  if (!REMIND.P) return; const back = () => { SET.remind = 0; setSave(); };
  REMIND.P.set({ hour: h || 0, title: 'Zenonia Card Hunters', lines: REMIND.say.map(s => tr(s)) }).then(r => { const g = window.GAME; if (h && r && r.allowed === false) { back(); if (g) g.toast('Your phone does not allow notices from this app', '#ffb07a'); } else if (g && h) g.toast(`One quiet notice at ${h}:00, only on days you have not played`, '#ffe9a8'); }).catch(back);
}
if (REMIND.P) {
  SET_ROWS.push({ id: 'remind', name: 'REMINDER', steps: null, label: () => (SET.remind ? `${SET.remind}:00  (one quiet notice)` : 'Off'), act: () => { SET.remind = REMIND.hours[(REMIND.hours.indexOf(SET.remind || 0) + 1) % REMIND.hours.length]; setSave(); remindSet(SET.remind); } });
  SET_GROUPS.find(q => q.name === 'COMFORT').ids.push('remind');
}

;
// ==== js/travelfast.js ====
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

;
// ==== js/layerwarm.js ====
'use strict';
// THE LAYER'S FIRST FRAMES MADE READY (2026-12-27, lag report JEAW4Y, the user: "BUILD IT"). On the user's S22 single frames of 120-180 ms in the
// Abyss Tower's fights. Two drawings of a Layer stood out on this PC (31 ms and 17 ms in the frame they came in):
//   the column of light (layerswords.js lpowColumn) was drawn anew every frame on a canvas resized every frame, two of them at the release. Now each
//     colour's column is drawn once (LCOL) and stretched to size: the same light, a plain picture to draw.
//   the hero in white (world.js whiteBanks) had their whole picture sheet recoloured in the frame the Layer began. Now it is done beforehand, a few
//     rows per idle moment (perfmemo.js PWARM), for the Layer you have picked; if it is not ready in time it is made then, as before.
const LWARM = { on: true, W: 64, H: 512, rows: 24, cols: new Map(), made: 0 };
function lcolPic(rgb) {
  let c = LWARM.cols.get(rgb); if (c) return c;
  c = document.createElement('canvas'); const W = c.width = LWARM.W, H = c.height = LWARM.H, g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, W, 0); hg.addColorStop(0, `rgba(${rgb},0)`); hg.addColorStop(0.5, `rgba(${rgb},1)`); hg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = hg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, H, 0, 0); for (let i = 0; i <= 10; i++) { const v = i / 10, k = Math.min(1, v / 0.12) * Math.pow(1 - v, 1.6); vg.addColorStop(v, `rgba(0,0,0,${Math.min(1, k * 1.6)})`); }
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (LWARM.cols.size > 24) LWARM.cols.clear(); LWARM.cols.set(rgb, c); return c;
}
{
  const base = lpowColumn;
  lpowColumn = (x, y, h, wd, rgb, al) => {
    if (!LWARM.on) return base(x, y, h, wd, rgb, al); if (h < 2 || al <= 0) return;
    const W = Math.max(2, Math.ceil(wd * 2)), H = Math.ceil(h);
    ctx.save(); ctx.globalAlpha = al; ctx.imageSmoothingEnabled = true; ctx.drawImage(lcolPic(rgb), Math.round(x - W / 2), Math.round(y - H), W, H); ctx.restore();
  };
}
// one job per hero sheet and Layer: style.js recolorBank, with the same key and the same colours, in steps
function lwarmBody(bank, outfitId) {
  const src = bank.canvas || img(bank.img || (bank.imgs && bank.imgs[0])), key = (bank.img || (bank.imgs && bank.imgs[0])) + '|ascendHair|' + outfitId, hair = STYLE_COLORS.ascendHair, outfit = STYLE_COLORS[outfitId];
  if (STYLE_CACHE[key]) return true; if (!src || (src.complete === false) || !(src.naturalWidth || src.width)) return false;
  let J = LWARM.job; if (!J || J.key !== key || J.src !== src) {
    const c = document.createElement('canvas'); c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0); LWARM.job = { key, src, c, g, y: 0 }; return 'step';
  }
  const h = Math.min(LWARM.rows, J.c.height - J.y);
  if (h > 0) {
    const id = J.g.getImageData(0, J.y, J.c.width, h), px = id.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const [hh, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]), part = pixelPart(hh, s, l), rgb = part === 'hair' ? applyColor(hh, s, l, hair) : part === 'outfit' && outfit && outfit.h != null ? applyColor(hh, s, l, outfit) : null;
      if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
    }
    J.g.putImageData(id, 0, J.y); J.y += h; return 'step';
  }
  const out = document.createElement('canvas'); out.width = J.c.width; out.height = J.c.height; out.getContext('2d').drawImage(J.c, 0, 0); pwarmGpu(out);
  if (!STYLE_CACHE[key]) STYLE_CACHE[key] = { ...bank, canvas: out }; LWARM.job = null; LWARM.made++; return true;
}
{
  const base = pwarmWatch;
  pwarmWatch = () => {
    base(); if (!LWARM.on) return;
    const w = GAME.world, p = w && w.player, B = p && p.banks && p.banks.body; if (!B || GAME.scene !== 'world' || typeof layerElementOf !== 'function') return;
    const el = layerElementOf(p), L = LAYER_ELS[el]; if (!L) return;
    pwarmAdd('lcol:' + el, () => { for (const c of [L.glow, cssRgba(L.inner).slice(0, 3).join(',')]) pwarmGpu(lcolPic(c)); return true; });
    if (L.cloth) pwarmAdd('lbody:' + (B.img || (B.imgs && B.imgs[0])) + '|' + L.cloth, () => lwarmBody(B, L.cloth));
  };
}
// THE FIRST TINTED EFFECT of a session cost 13-20 ms on this PC, whichever it was, and the ones after it 0.3 ms: the browser gets the big effect sheet and
// its colour filter ready then. One small drawing a sheet, in an idle moment at the title or the hub, does it before any fight.
setTimeout(() => {
  if (!LWARM.on || typeof pwarmAdd !== 'function') return; const B = D.fx && D.fx.skill, sheets = [D.spellcraft, B && !B.canvas && (B.imgs ? B.imgs[0] : B.img)].filter(Boolean);
  for (const s of sheets) { pwarmImg(s); pwarmAdd('fxtint:' + s, () => {
    const im = img(s); if (!im || !im.complete || !im.naturalWidth) return false;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.filter = 'hue-rotate(40deg) saturate(1.2)'; g.drawImage(im, 0, 0, 32, 32, 0, 0, 32, 32); pwarmGpu(c); return true;
  }); }
}, 3000);

;
// ==== js/rankseason.js ====
'use strict';
// RANKED SEASONS (2026-12-28, the user: "add season ranking, add a list of season in the ranking, doing this so people can experience new
// ranked npc"; their choices: a month each, everyone back to 0 RP, a new cast every season, the top players and your own results in the list).
//   WHEN      season n is the n-th month from January 2027, UTC, the same for everybody. Before it: the pre-season (0), with the rivals as they were.
//             Not to be mixed up with the 28-day SEASON of the P key (season.js): this one is always called a ranked season.
//   RESET     rsSync, never during a match: the season that ends is written into pvp.past { no, rp, top, w, l, vs, champ }, RP goes to 0, a letter
//             says so. pvp.best (the Arena board, all time), wins and losses in all are kept. pvp.sn: the season your RP belongs to.
//   CAST      rsCast(n): twelve rivals and a champion, worked out from the season's number alone, so everyone meets the same ones and no update is
//             needed. Each has a name, a title, a class and a style: an element, or a way of fighting (RS_STYLES). pvp.js makeRival asks rsPick who
//             comes: all twelve in turn before anyone comes twice. smartrival.js fills their pile with their style and leans their picks to it (RS.lean).
//   CHAMPION  in the last league, until beaten once in the season, then now and then: tougher (RS.champ), and the first win pays RS.coins.
//   RANKING   the fifth group, Seasons: a board for each season (rs0, rs1 ...; tools/serve.py season_no), newest first, and C for its rivals.
const RS = { y: 2027, m: 0, lean: 0.14, champ: { hp: 1.15, atk: 1.08, again: 0.2 }, coins: 50, grace: 3 * 864e5, keep: 60 };
const rsStart = n => Date.UTC(RS.y, RS.m + n - 1, 1);
const rsNow = (at = Date.now()) => { const d = new Date(at); return Math.max(0, (d.getUTCFullYear() - RS.y) * 12 + d.getUTCMonth() - RS.m + 1); };
const rsDays = (n, at = Date.now()) => Math.max(1, Math.ceil((rsStart(n) - at) / 864e5));   // (days until season n begins)
const rsIn = n => (rsDays(n) === 1 ? 'tomorrow' : `in ${rsDays(n)} days`);
const rsMonth = n => new Date(rsStart(n)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const rsName = n => (n ? `Season ${n}` : 'Pre-season');
// (a season just over can still be shared for three days)
const rsShut = n => { const c = rsNow(); return n > c || (n < c && !(n === c - 1 && Date.now() - rsStart(c) < RS.grace)); };
const RS_NAMES = ['Alder', 'Brannoc', 'Calla', 'Corvin', 'Delphine', 'Doran', 'Edda', 'Elric', 'Esme', 'Farren', 'Finch', 'Garrick', 'Ginevra', 'Hale', 'Hester', 'Idris', 'Imara', 'Isolde', 'Jarek', 'Jessamy',
  'Kestrel', 'Koda', 'Leofric', 'Linnea', 'Lucan', 'Maren', 'Marlow', 'Mirelle', 'Morwen', 'Nadia', 'Nestor', 'Niamh', 'Odalys', 'Orla', 'Osric', 'Pell', 'Perrin', 'Petra', 'Quill', 'Quinn', 'Ravenna', 'Roland',
  'Rosalind', 'Rune', 'Sable', 'Saffron', 'Senna', 'Silas', 'Sorrel', 'Tamsin', 'Thane', 'Theron', 'Tilda', 'Ulric', 'Una', 'Valen', 'Vesper', 'Wilhelm', 'Willa', 'Xanthe', 'Yarrow', 'Ysolde', 'Zephyr', 'Zinnia', 'Zoran'];
const RS_STYLES = [
  { el: 'fire', name: 'Fire', titles: ['Emberhand', 'the Kiln', 'Cinderborn'], say: ['Stay close to the fire.', 'I burn slowly, then all at once.'] },
  { el: 'ice', name: 'Ice', titles: ['Frostweaver', 'the Still Lake', 'Winterborn'], say: ['No hurry. The cold does the work.', 'Mind your step.'] },
  { el: 'lightning', name: 'Lightning', titles: ['Skysplitter', 'the Quick Storm', 'Thunderheel'], say: ['Blink and you miss it.', 'Hear that? Too late.'] },
  { el: 'wind', name: 'Wind', titles: ['Galestep', 'the Drifter', 'Highwind'], say: ['Catch me first.', 'The wind picked my cards.'] },
  { el: 'earth', name: 'Earth', titles: ['Stoneroot', 'the Old Hill', 'Ironmarrow'], say: ['Hills do not move for you.', 'Slow is fine. Slow wins.'] },
  { el: 'holy', name: 'Holy', titles: ['Dawnkeeper', 'the Lantern', 'Brightvow'], say: ['A fair fight, and a kind one.', 'The light favours patience.'] },
  { el: 'dark', name: 'Dark', titles: ['Duskmantle', 'the Quiet Hour', 'Nightpetal'], say: ['The lights go out early here.', 'I like the quiet.'] },
  { el: 'poison', name: 'Poison', titles: ['Thornbrew', 'the Herbalist', 'Marshbloom'], say: ['One sip is enough.', 'It only stings for a while.'] },
  { sup: ['shield', 'guard'], name: 'Shields', col: '#9fc8ff', titles: ['the Bulwark', 'Gatewarden', 'Shieldsong'], say: ['Tire yourself out. I can wait.', 'Knock as loudly as you like.'] },
  { sup: ['power', 'fury'], name: 'Fury', col: '#ff9a7a', titles: ['the Hammer', 'Redhand', 'Bearheart'], say: ['One good swing is all I need.', 'I came to hit things.'] },
  { sup: ['dodge', 'speed'], name: 'Evasion', col: '#a8f0d8', titles: ['Quickfoot', 'the Fox', 'Feathertread'], say: ['Nearly had me there.', 'Try the other side.'] },
  { sup: ['crit', 'heal'], name: 'Precision', col: '#ffe08a', titles: ['Hawkeye', 'the Tailor', 'Needlepoint'], say: ['I only need the one opening.', 'Measure twice, strike once.'] },
];
const RS_CHAMP = ['the Crowned', 'the Undefeated', 'Lord of the Arena', 'the Last Name on the Board'];
const rsRnd = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rsMix = (L, r) => { const A = L.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
const RS_CASTS = new Map();
function rsCast(n) {
  if (!(n > 0)) return []; if (RS_CASTS.has(n)) return RS_CASTS.get(n);
  const r = rsRnd(n * 7919 + 13), of = L => L[Math.floor(r() * L.length)], turn = Math.floor((n - 1) / 5), N = rsMix(RS_NAMES, rsRnd(turn * 104729 + 7)).slice(((n - 1) % 5) * 13);   // (65 names, 13 a season: none comes back for five seasons)
  const cls = [0, 1, 2, 3, 4, 6, 7, 8, 9, 14].filter(i => CLASSES[i] && !CLASSES[i].hidden), C = [...rsMix(cls, r), ...rsMix(cls, r)], S = rsMix(RS_STYLES, r), hair = ['orig', 'white', 'green', 'black'], fit = ['orig', 'violet', 'teal', 'red', 'white'], L = [];
  for (let i = 0; i < 13; i++) {
    const champ = i === 12, st = champ ? of(RS_STYLES) : S[i];
    L.push({ i, sn: n, champ, name: N[i], title: champ ? of(RS_CHAMP) : of(st.titles), cls: C[i], style: st, col: st.col || ELEMENTS[st.el].col, say: champ ? 'You climbed all this way. Good. So did I.' : of(st.say), look: { name: N[i], hair: of(hair), outfit: of(fit) } });
  }
  RS_CASTS.set(n, L); return L;
}
// who comes next: every one of the twelve once, in a mixed order, before anyone comes again
function rsPick(pr) {
  const n = rsNow(); if (!n) return null; const P = pvpOf(pr), L = rsCast(n), V = P.sn === n && P.vs || {};
  if (leagueOf(P.rp) >= LEAGUES.length - 1 && (!(V[12] && V[12][0]) || Math.random() < RS.champ.again)) return L[12];
  if (!P.bag || P.bag.sn !== n || !P.bag.L.length) { const last = P.bag && P.bag.last, A = rsMix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], Math.random); if (A[0] === last) A.push(A.shift()); P.bag = { sn: n, L: A }; }
  const i = P.bag.L.shift(); P.bag.last = i; return L[i];
}
// their own species first in the pile, as many as they have up to eight; the ids of a style
const rsIds = X => (X && X.style.el ? SPECIES_IDS.filter(id => !SPECIES[id].own && SPECIES[id].spell && !SPECIES[id].spell.sup && cardSpell(makeCard(id, 0)).el === X.style.el) : []);
// the simple rivals under C rank (pvp.js makeRival): most of their cards become their element's, each at its own rank
function rsDress(p2, X) {
  const ids = rsMix(rsIds(X), Math.random); p2.cards.filter(c => !c.fusion).slice(0, 7).forEach((c, k) => { if (ids[k] && !SPECIES[c.sp].chef) { const u = c.uid; Object.assign(c, makeCard(ids[k], c.tier), { uid: u }); } });
  p2.look = { ...p2.look, ...X.look };
}
// a smart rival's lean to its style, added to how good a set looks to it (smartrival.js srPick)
const rsLean = (X, keys) => (X ? RS.lean * keys.filter(c => (X.style.el ? !srSup(c) && cardSpell(c).el === X.style.el : srSup(c) && X.style.sup.some(k => c.sp.startsWith('sup_' + k)))).length * (X.style.sup ? 2 : 1) : 0);

// ---------- the season's own count, and its end
const rsPast = (pr, n) => ((pr.pvp && pr.pvp.past) || []).find(q => q.no === n) || null;
// your season n: { top, rp, w, l, vs } or null
function rsMine(pr, n) {
  const P = pr.pvp; if (!P) return null; if ((P.sn || 0) !== n) return rsPast(pr, n);
  return n ? { no: n, rp: P.rp, top: Math.max(P.sb || 0, P.rp || 0), w: P.sw || 0, l: P.sl || 0, vs: P.vs || {} } : { no: 0, rp: P.rp, top: Math.max(P.best || 0, P.rp || 0), w: P.wins || 0, l: P.losses || 0, vs: {} };
}
const rsBeaten = M => Object.keys((M && M.vs) || {}).filter(i => +i < 12 && M.vs[i][0] > 0).length, rsCrown = M => !!(M && M.vs && M.vs[12] && M.vs[12][0] > 0);
function rsSync(game) {
  const pr = game && game.profile, P = pr && pr.pvp; if (!P) return; const cur = rsNow(), was = P.sn, played = (P.wins || 0) + (P.losses || 0) > 0;
  if (P.sn == null) P.sn = cur && !played && !P.rp ? cur : 0;
  // (the device's clock was ahead and is right again: the season that was closed too early goes on where it was)
  if (P.sn > cur) {
    const q = rsPast(pr, cur); if (pr.mailKeys) for (let n = cur + 1; n <= P.sn; n++) delete pr.mailKeys['rs-' + n];
    P.past = (P.past || []).filter(o => o.no < cur); P.sn = cur; if (q) Object.assign(P, { rp: q.rp, sb: q.top, sw: q.w, sl: q.l, vs: q.vs });
  }
  if (P.sn === cur) {
    if (cur) P.sb = Math.max(P.sb || 0, P.rp || 0);
    else if (played && typeof sendMail === 'function' && rsDays(1) <= 14 && sendMail(game, { key: 'rs-soon', title: 'Ranked Season 1', from: 'The Arena Master', text: `The first ranked season begins on ${new Date(rsStart(1)).toLocaleString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}. Every hunter starts it at 0 RP, and twelve new rivals and a champion wait for you. Your best RP stays on the Arena board.` })) game.save();
    if (was == null) game.save(); return;
  }
  if (game.scene === 'arena' || (game.menu && (game.menu.type === 'vs' || game.menu.type === 'pvpres'))) return;   // (a match is finished in the season it began in)
  const M = rsMine(pr, P.sn), told = M.w + M.l > 0 || M.top > 0;
  if (told) P.past = [...(P.past || []).filter(q => q.no !== P.sn), { ...M, vs: { ...M.vs } }].slice(-RS.keep);
  Object.assign(P, { sn: cur, rp: 0, streak: 0, sb: 0, sw: 0, sl: 0, vs: {}, bag: null });
  if (played) {
    const L = LEAGUES[leagueOf(M.rp)];
    if (typeof sendMail === 'function') sendMail(game, { key: 'rs-' + cur, title: `Ranked ${rsName(cur)}`, from: 'The Arena Master', text: `${rsName(cur)} has begun: ${rsMonth(cur)}. ${told ? `You ended the ${M.no ? 'last season' : 'pre-season'} in ${L} League with ${M.rp} RP. ` : ''}Everyone starts again at 0 RP, with twelve new rivals and a new champion. Your results are kept in the RANKING, under Seasons.` });
    game.toast(`Ranked ${rsName(cur)} has begun: new rivals wait in the arena`, '#ffd27a');
  }
  game.save();
}
setInterval(() => { try { const g = window.GAME; if (g && g.profile && (g.scene === 'hub' || g.scene === 'world')) rsSync(g); rsHub(g); } catch (e) {} }, 1000);
{ const vm = vsMenu; vsMenu = game => { try { pvpOf(game.profile); rsSync(game); } catch (e) { console.warn('ranked season', e); } return vm(game); }; }
// a ranked match counts for the season, and against that rival
{ const fr = finishRanked; finishRanked = (game, won) => {
  const A = game.arena, done = A && A.resolved, R = A && A.ranked, X = R && R.cast; fr(game, won); if (done || !A || !A.resolved) return;
  const pr = game.profile, P = pvpOf(pr); if (won) P.sw = (P.sw || 0) + 1; else P.sl = (P.sl || 0) + 1; P.sb = Math.max(P.sb || 0, P.rp);
  if (X && X.sn === P.sn) {
    const V = P.vs || (P.vs = {}), q = V[X.i] || (V[X.i] = [0, 0]), first = X.champ && won && !q[0]; q[won ? 0 : 1]++;
    if (first) { pr.coins = (pr.coins || 0) + RS.coins; const m = game.menu; if (m && m.type === 'pvpres') m.rewards.unshift(`♛ Season champion beaten: +${RS.coins} summon coins`); }
  }
  game.save();
}; }
{ const ma = makeArena; makeArena = (game, a, b, cpu) => { const w = ma(game, a, b, cpu), X = game.arena && game.arena.ranked && game.arena.ranked.cast; if (X && X.champ && w.p2) { const p = w.p2; p.maxHp = p.hp = Math.round(p.maxHp * RS.champ.hp); p.atk = Math.round(p.atk * RS.champ.atk * 10) / 10; } return w; }; }
// ---------- on the hub's RANKED ARENA tile, and the VS screen
function rsHub(game) { const o = HUB_OPTS.find(q => q.id === 'ranked'); if (!o) return; const n = rsNow(); o.sub = n ? `Season ${n}: ${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left · win coins, cards and gear` : `Season 1 ${rsIn(1)} · win coins, cards and gear`; HUB_SHORT.ranked = n ? `Season ${n} · ${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left` : `Season 1 ${rsIn(1)}`; }
{ const dv = drawVs; drawVs = (game, m, now) => {
  dv(game, m, now); const X = m.rival && m.rival.cast, k = clamp((m.t - 800) / 300, 0, 1); if (!X || k <= 0) return;
  const V = ((game.profile.pvp || {}).vs || {})[X.i], x = VW - 160, s = V ? `You ${V[0]} : ${V[1]} ${X.name}` : 'You have not met before';
  ctx.save(); ctx.globalAlpha = k; const q = `“${X.say}”`; ctx.fillStyle = 'rgba(6,10,30,0.72)'; const w = Math.max(textW(q, 8), textW(s, 7.5) + 60) + 18; rrect(ctx, x - w / 2, 315, w, 30, 5); ctx.fill();
  text(q, x, 323.5, '#ffffff', 8); text(`${X.champ ? '♛ Champion' : X.style.name} · ${s}`, x, 336.5, X.champ ? '#ffd27a' : X.col, 7.5); ctx.restore();
}; }

// ---------- the RANKING's fifth group: a board for each season
function rsBoard(n) {
  const id = 'rs' + n; if (RK_BOARDS[id]) return id;
  RK_BOARDS[id] = { chip: rsName(n), rs: n, fmt: v => `${v} RP`, shut: () => rsShut(n), mine: pr => { const M = rsMine(pr, n); return M ? M.top : 0; },
    get sub() { const c = rsNow(); return n > c ? `Ranked ${rsName(n)} · begins ${rsIn(n)}` : !n ? `Before the first ranked season${n === c ? ` · Season 1 begins ${rsIn(1)}` : ''}` : `Ranked ${rsName(n)} · ${rsMonth(n)} · ${n === c ? `${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left` : 'over'}`; },
    get need() { return n > rsNow() ? `Begins ${rsIn(n)}: everyone at 0 RP` : rsShut(n) ? 'You did not play this season' : 'Win a Ranked Arena match to join'; },
    get none() { return n > rsNow() ? `${rsName(n)} begins ${rsIn(n)}` : rsShut(n) ? 'No one was here in this season' : 'No one is here yet: be the first'; },
    info: pr => { const M = rsMine(pr, n); return !M || !(M.w + M.l) ? '' : `${M.w} won · ${M.l} lost${n ? ` · ${rsBeaten(M)}/12${rsCrown(M) ? ' ♛' : ' rivals'}` : ''}`; } };
  return id;
}
const RS_GROUP = { name: 'Seasons', boards: [], few: 5 }; RK_GROUPS.push(RS_GROUP); RG.pills = [0, 1, 2, 3, 4].map(i => ({ x: 300 + i * 64.5, y: 22, w: 60, h: 16 }));
function rsBoards() { const c = rsNow(), top = Math.max(c, 1); if (RS_GROUP.top !== top) { RS_GROUP.top = top; RS_GROUP.boards = Array.from({ length: top + 1 }, (_, i) => rsBoard(top - i)); } }
rsBoards(); { const rm = rankMenu; rankMenu = () => { rsBoards(); return rm(); }; }
// ---------- C (or the button under the globe): the season's rivals
const RSW = { x: VW / 2 - 284, y: 22, w: 568, h: 312, btn: { x: 95, y: 325, w: 110, h: 18 } };
const rsOf = m => { const K = RK_BOARDS[rankBoard(m)]; return K && K.rs > 0 ? K.rs : 0; }, rsX = () => ({ x: RSW.x + RSW.w - 30, y: RSW.y + 7, w: 22, h: 20 });
{ const ur = updateRank; updateRank = (game, m) => {
  if (m.cast) { const k = navInput(), X = rsX(); if (k.back || k.ok || hit('KeyC') || clicked(X.x, X.y, X.w, X.h) || (mouse.click && !clicked(RSW.x, RSW.y, RSW.w, RSW.h))) { m.cast = 0; mouse.click = false; } return; }
  const n = rsOf(m), B = RSW.btn; if (n && (hit('KeyC') || clicked(B.x, B.y, B.w, B.h))) { m.cast = n; mouse.click = false; return; }
  ur(game, m);
}; }
{ const dr = drawRank; drawRank = (game, m, now) => {
  dr(game, m, now); const n = rsOf(m), B = RSW.btn; if (!n) return;
  rgPlate(B.x, B.y, B.w, B.h, '#ffd27a', '#3a3258', '#1a1530'); text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'SEASON RIVALS' : 'SEASON RIVALS (C)', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe8a0', 8);
  if (m.cast) rsDrawCast(game, m.cast, now);
}; }
function rsDrawCast(game, n, now) {
  const L = rsCast(n), M = rsMine(game.profile, n), V = (M && M.vs) || {}, { x, y, w, h } = RSW;
  ctx.fillStyle = 'rgba(4,3,10,0.82)'; ctx.fillRect(0, 0, VW, VH); rgPlate(x, y, w, h, '#ffd27a', '#2e2648', '#120f22');
  text(`THE RIVALS OF ${rsName(n).toUpperCase()}`, x + 16, y + 17, '#ffd27a', 12, 'left');
  const sub = n > rsNow() ? `${rsMonth(n)} · they arrive ${rsIn(n)}` : `${rsMonth(n)} · ${rsBeaten(M)} of 12 beaten`; text(sub, x + 26 + textW(`THE RIVALS OF ${rsName(n).toUpperCase()}`, 12), y + 17.5, '#f0ecff', 8, 'left');
  const cell = (X, cx, cy, cw, ch, z) => {
    const q = V[X.i], beat = q && q[0] > 0, col = X.champ ? '#ffd27a' : X.col; rgPlate(cx, cy, cw, ch, beat ? '#ffd27a' : hexA(col, 0.6), '#2a2244', '#15112a');
    ctx.save(); rrect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 5); ctx.clip(); try { drawPlayerPreview(X.cls, X.look, null, 'idle', 2, X.champ ? cx + cw / 2 : cx + 21, X.champ ? cy + 142 : cy + ch - 8, z, 0); } catch (e) {} ctx.restore();
    // (the name and title take the box's whole width; the class, style and score sit beside the hero)
    const tx = X.champ ? cx + cw / 2 : cx + 42, al = X.champ ? 'center' : 'left', room = X.champ ? cw - 12 : cw - 46, T0 = X.champ ? cy + 162 : cy + 12, hx = X.champ ? tx : cx + 8, wide = X.champ ? room : cw - 14;
    text(X.name, hx, T0, '#ffffff', fitSize(X.name, wide, X.champ ? 12 : 9.5, 7.5), al); text(X.title, hx, T0 + (X.champ ? 14 : 12), '#e8e4f8', fitSize(X.title, wide, 8, 7), al);
    const cn = className(X.cls), cz = fitSize(cn, room, 7.5, 7); text(cn, X.champ ? tx : Math.min(tx, cx + cw - 5 - textW(cn, cz)), T0 + (X.champ ? 28 : 30), '#cfc8ea', cz, al); text(X.style.name, tx, T0 + (X.champ ? 41 : 44), X.col, fitSize(X.style.name, room, 8, 7), al);
    const s = q ? `${q[0]} : ${q[1]}` : n > rsNow() ? '' : 'not met'; text(s, tx, T0 + (X.champ ? 56 : 58), q ? (beat ? '#ffd27a' : '#ffffff') : '#b8b0d8', X.champ ? 9 : 8, al);
  };
  const cx = x + 12, cy = y + 34, cw = 118, ch = 268; cell(L[12], cx, cy, cw, ch, 3); text('♛ CHAMPION', cx + cw / 2, cy + 14, '#ffd27a', 9);
  if (M || n <= rsNow()) text(rsCrown(M) ? 'Beaten this season' : 'Waits in the last league', cx + cw / 2, cy + ch - 12, '#f0ecff', fitSize('Waits in the last league', cw - 10, 7.5, 7));
  for (let i = 0; i < 12; i++) cell(L[i], x + 138 + (i % 4) * 105, y + 34 + Math.floor(i / 4) * 90, 101, 86, 1.6);
  const X = rsX(); rgPlate(X.x, X.y, X.w, X.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text('✕', X.x + X.w / 2, X.y + X.h / 2 + 0.5, '#ffffff', 9);
}

;
// ==== js/lockon.js ====
'use strict';
// AUTO LOCK-ON (2026-12-27, the user: "add auto lock on the nearest target i swing at nothing someties"; BUILD IT). A swing only
// turned to a foe within 46 px and never closed the gap: at 40 px fists hit 6 swings of 32 and swords 14, from 48 px nearly none.
//   PICK   each swing of your side's heroes takes the nearest foe within LOCK.r (shots: LOCK.far) and turns to it. The one the combo
//          is on stays the target. A direction held picks the foe on that side, or nobody: you can always switch or walk away.
//   STEP   a blade or fist takes a quick step, just far enough for the blow to land (moveBy: never through a wall or off a cliff).
// A foe behind a wall or on another level is left out, a calm animal unless you are right by it (calmfoes.js), and so is everybody
// when you stand at a crate or chest and no foe is close. combat.js startSwing and its 'attack' state call these; netfeel.js does the
// same on a friend's own screen. Rivals and invaders swing as before.
const LOCK = { on: true, r: 84, far: 170, keep: 24, hold: 900, near: 46, step: 64, speed: 480, till: 0.55, side: 0.35, ky: 1.15, sink: 5 };
const lonShoots = a => a.style === 'mage' || a.style === 'archer';
const lonPad = (a, input) => { a.lockX = input ? input.mx || 0 : 0; a.lockY = input ? input.my || 0 : 0; };
{ const base = updateActor; updateActor = function (world, a, dt, input) { if (a.kind === 'player') lonPad(a, input); return base.apply(this, arguments); }; }
const lonReach = a => (a.style === 'summoner' ? 24 : a.style === 'fist' ? 21 : 28) * (a.transcend > 0 && lsk(a, 'ascend') ? 1.35 : 1);
const lonBody = o => { const hb = hurtbox(o); return o.state === 'air' ? { x: hb.x, y: o.y - 26, w: hb.w, h: 30 } : hb; };   // (as combat.js meleeHits)
// (a friend's screen is not told which animals are calm: worked out as calmfoes.js does)
function lonCalm(w, a, o) {
  if (o.calm) return true;
  const G = window.GAME; if (!(G && G.net && G.net.role === 'guest') || w.rift || w.cave || w.dojo) return false;
  return !(o.boss || o.miniBoss || o.elite || o.alphaKey || o.guardian != null || o.dummy || o.hunter || o.evil) && o.hp >= o.maxHp && calmLv(a) >= 4 * (o.tier || 0) + CALM_FOES.gap;
}
function lonClear(w, a, o) {
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
  for (let s = 8; s < d - 12; s += 8) if (w.blocked(a.x + dx * s / d, a.y + dy * s / d, a)) return false;
  return true;
}
function lonAtProp(w, a) {
  if (!w.objects || typeof propHitArea !== 'function') return false;
  const b = meleeBox(a, lonReach(a));
  for (const o of objsBetween(w, b.x - 200, b.x + b.w + 200)) if (((o.hoard && !o.taken) || (o.box && !o.breaking && (o.breakable || (o.chest && !o.opened)))) && boxHit(b, propHitArea(o))) return true;
  return false;
}
// the foe this swing goes for, or null; undefined: not one of your side's heroes (combat.js then does as it always did)
function lonPick(w, a) {
  if (!LOCK.on || a.kind !== 'player' || !w.player || a.team !== w.player.team) return undefined;
  const now = performance.now(), hx = a.lockX || 0, hy = a.lockY || 0, hn = Math.hypot(hx, hy), R = lonShoots(a) ? LOCK.far : LOCK.r, was = a.lockT && now - (a.lockAt || -1e9) < LOCK.hold ? a.lockT : null, prop = !hn && lonAtProp(w, a);
  const L = [];
  for (const o of enemiesOf(w, a)) {
    if (o.state === 'down' || o.invuln > 0 || o.dying) continue;
    const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy * LOCK.ky);
    if (d > R + (o === was ? LOCK.keep : 0)) continue;
    if (d > LOCK.near && (prop || (o !== was && lonCalm(w, a, o)))) continue;
    // (standing in it, a foe has no side)
    if (hn && d > 14 && (dx * hx + dy * hy) / (Math.hypot(dx, dy) * hn) < LOCK.side) continue;
    L.push([o === was ? -1 : d, o]);
  }
  L.sort((p, q) => p[0] - q[0]);
  for (const [, o] of L) if (!(typeof platApart === 'function' && platApart(a, o)) && lonClear(w, a, o)) return o;
  return null;
}
// a swing begins: the target is kept, and the step it may take
function lonTake(a, o) { a.lockT = o || null; a.lockAt = performance.now(); a.lockGo = o && !lonShoots(a) ? LOCK.step : 0; }
// the step, a frame at a time, until the blow reaches. move: moveBy, or a friend's own netPredMove
function lonStep(w, a, dt, len, move) {
  const o = a.lockT; if (!(a.lockGo > 0) || !o) return;
  if (o.dead || a.t > len * LOCK.till) { a.lockGo = 0; return; }
  const b = meleeBox(a, lonReach(a)), h = lonBody(o), ox = Math.min(b.x + b.w, h.x + h.w) - Math.max(b.x, h.x), oy = Math.min(b.y + b.h, h.y + h.h) - Math.max(b.y, h.y);
  if (ox >= Math.min(LOCK.sink, h.w * 0.4) && oy >= Math.min(LOCK.sink, h.h * 0.4)) return;
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy); if (d < 8) { a.lockGo = 0; return; }
  const s = Math.min(LOCK.speed * dt / 1000, a.lockGo, d - 6); a.lockGo -= s; move(w, a, dx / d * s, dy / d * s);
}
// a shot goes for the same foe the hero turned to
const lonShot = a => (LOCK.on && a.lockT && !a.lockT.dead && performance.now() - (a.lockAt || -1e9) < LOCK.hold ? a.lockT : null);

;
// ==== js/fxlimit.js ====
'use strict';
// ONE LIMIT FOR EVERYTHING YOUR SIDE SHOWS (2026-12-27, lag report DKM6AZ; BUILD IT). castlight.js holds your side's effects to
// CLIGHT.fx at once, but it only marked those that began DURING castSpell and xfHit. What a card sends a moment later (world.timers)
// and what each blow leaves behind went uncounted: the Abyss Tower showed 66 to 110 at once on a phone at 29 frames a second.
// Here a cast or a blow of your side marks all it makes, its timers' work too, however far down the line. Loaded late, so every
// card's own castSpell is inside. Pictures only: strikes, shots and damage are lists of their own. A foe's effects are never marked.
function clRun(w, fn) {
  if (!w || !w.fx || !w.timers) return fn();
  const n = w.fx.length, m = w.timers.length;
  try { return fn(); } finally {
    clTag(w, n);
    for (let i = m; i < w.timers.length; i++) { const tm = w.timers[i]; if (tm.cl || typeof tm.fn !== 'function') continue; const f = tm.fn; tm.cl = true; tm.fn = () => clRun(w, f); }
  }
}
{ const base = castSpell; castSpell = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = dealDamage; dealDamage = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = castLayer; castLayer = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = castLayered; castLayered = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
if (typeof ivGatesTick === 'function') { const base = ivGatesTick; ivGatesTick = function (w, f) { return f && f.mine ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
// (what is held first and let go later: the letter, the Ki Bomb, the Spirit Cannon)
{ const base = tyThrow; tyThrow = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = fireKiBomb; fireKiBomb = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = fireCannon; fireCannon = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }

// THE PAUSE MENU'S BACKDROP: the world stands still behind it, 86% dark, and was drawn anew each time (28-42 ms a frame on that phone).
// It is drawn, kept as one picture and that is shown; a new one when the screen or a setting that changes it does, and twice a
// second while friends play on in it.
// (2026-12-28, lag report THF4B6; BUILD IT: the pet pages and the pet picker too, 35 frames a second in the Abyss Tower with the whole fight
// drawn behind them. Theirs is made anew once a second, as feeding and skills can change the pet in the world and the panels)
const PSTILL_MS = { pause: 0, pet: 1000, petpick: 1000 };
const PSTILL = { on: true, c: null, m: null, key: '', at: 0, n: 0 };
{
  const base = drawScene;
  drawScene = function (now) {
    const P = PSTILL, G = window.GAME, m = G && G.menu;
    if (!P.on || !m || !(m.type in PSTILL_MS) || G.scene !== 'world') { P.m = null; return base.apply(this, arguments); }
    const live = G.net && G.net.guests && Object.keys(G.net.guests).length, key = [cv.width, cv.height, SET.night, SET.fx, SET.nums, SET.radar, SET.hints, SET.textSize, SET.tsize].join();
    if (P.m === m && P.key === key && P.n > 1 && P.c && !(live && now - P.at > 500) && !(PSTILL_MS[m.type] && now - P.at > PSTILL_MS[m.type])) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.drawImage(P.c, 0, 0); ctx.restore(); return;
    }
    if (P.m !== m || P.key !== key) { P.m = m; P.key = key; P.n = 0; }
    const r = base.apply(this, arguments);
    if (++P.n > 1) {
      if (!P.c) P.c = document.createElement('canvas'); if (P.c.width !== cv.width || P.c.height !== cv.height) { P.c.width = cv.width; P.c.height = cv.height; }
      const g = P.c.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); P.at = now;
    }
    return r;
  };
}

;
// ==== js/locks.js ====
'use strict';
// LOCKS EVERYWHERE (2026-12-27, the user: "add a lock to cards and gears, locked cards alway show up first in equip list whether it card tab or
// sliding through selection of card, locked cards are always at the top or beginning of the list and they cant be sold if locked in any way").
//   The locks themselves: pr.deckLock (cards, deckplus.js deckLockToggle) and pr.gearLock (gear, invextras.js gearLockToggle); L on a keyboard.
//   Here: a LOCK button to tap (the CHARACTER page's top left on BAG and CARDS, and in a card's own window), and locked things first in every
//   list: the card grid, the deck scroll, the slide picker, merging, the partner's cards, the bag, Storage. Not sold: see each seller's own check.
const LOCKS = { btn: { x: 336, y: 62, w: 62, h: 15 } };
const lockFirst = (L, on) => { if (!L.some(on)) return L; return [...L.filter(on), ...L.filter(x => !on(x))]; };
{
  const sc = sortedCards; sortedCards = pr => { const k = (pr && pr.deckLock) || []; return k.length ? lockFirst(sc(pr), c => k.includes(c.uid)) : sc(pr); };
  const sg = sortedGear; sortedGear = (pr, slot) => { const k = (pr && pr.gearLock) || []; return k.length ? lockFirst(sg(pr, slot), g => k.includes(g.uid)) : sg(pr, slot); };
  const tl = tfList; tfList = (pr, m) => { const k = (pr && pr.deckLock) || []; return k.length ? lockFirst(tl(pr, m), st => st.cards.some(c => k.includes(c.uid))) : tl(pr, m); };
  const sr = storageRows; storageRows = (pr, tab, q) => { const k = (tab === 0 ? pr.deckLock : pr.gearLock) || []; return k.length ? lockFirst(sr(pr, tab, q), r => k.includes(r.ref.uid)) : sr(pr, tab, q); };
}
// the thing the button would lock: the chosen piece on BAG, the last card touched on CARDS
function lockPick(game, m) {
  const pr = game.profile; if (!pr || !m || m.type !== 'inv' || m.open != null || m.picker || m.circuit || m.fillSlot != null || m.placeCard) return null;
  if (m.tab === 'bag' && (!m.slotFilter || GEAR_SLOTS.includes(m.slotFilter))) { const g = sortedGear(pr, m.slotFilter)[m.cur]; return g ? { g, on: gearLocked(pr, g) } : null; }
  if (m.tab === 'cards' && m.touched) { const st = cardStacks(pr)[m.cur]; return st ? { st, on: st.cards.some(c => cardLocked(pr, c)) } : null; }
  return null;
}
// lock or unlock it, and keep it chosen where it now stands
function lockDo(game, m, K) {
  const pr = game.profile; m.confirm = null;
  if (K.g) { gearLockToggle(game, K.g); m.cur = Math.max(0, sortedGear(pr, m.slotFilter).indexOf(K.g)); keepVisible(m, BAG_GRID.cols, BAG_GRID.rows); return; }
  deckLockToggle(game, K.st.c.uid); const i = Math.max(0, cardStacks(pr).findIndex(s => s.cards.some(c => c.uid === K.st.c.uid)));
  if (m.open != null) m.open = i; m.cur = i; keepVisible(m, CARD_GRID.cols, CARD_GRID.rows);
}
const lockPopBtn = () => ({ x: POP.bx, y: 246, w: POP.bw, h: 18 });   // (under every button a card's window has, 237 at most, over its Esc line)
{
  const ui = updateInventory;
  updateInventory = (game, m, ...a) => {
    if ((typeof ZASK !== 'undefined' && ZASK.cur) || AS.ui || m.findOn || !game.profile) return ui(game, m, ...a);
    const K = lockPick(game, m), B = LOCKS.btn;
    if (K && (clicked(B.x, B.y, B.w, B.h) || hit('KeyL'))) { consume('KeyL'); mouse.click = false; lockDo(game, m, K); return; }
    if (m.type === 'inv' && m.open != null && !m.details) {
      const st = cardStacks(game.profile)[m.open], P = st && lockPopBtn(st.c);
      if (st && (clicked(P.x, P.y, P.w, P.h) || hit('KeyL'))) { consume('KeyL'); mouse.click = false; lockDo(game, m, { st }); return; }
    }
    return ui(game, m, ...a);
  };
  const di = drawInventory;
  drawInventory = (game, m, now, ...a) => {
    const r = di(game, m, now, ...a), K = lockPick(game, m); if (!K) return r; const B = LOCKS.btn, hov = hovered(B.x, B.y, B.w, B.h);
    ctx.save(); ctx.fillStyle = hov ? '#5a4630' : '#3a2618'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = K.on ? '#ffd860' : 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.stroke();
    drawLockMark(B.x + 6, B.y + 3); petInk(K.on ? 'UNLOCK' : 'LOCK', B.x + 18 + (B.w - 22) / 2, B.y + 8, K.on ? '#ffe9a8' : '#e8dcc0', 7, 'center'); ctx.restore(); return r;
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    const r = dp(game, m, c, now); if (!c || m.details || !game.profile) return r;
    const on = (m.stack ? m.stack.cards : [c]).some(x => cardLocked(game.profile, x)), B = lockPopBtn(c);
    popupButton({ ...B, label: on ? 'Locked · tap to unlock' : 'Lock (never sold)', col: '#ffd860', primary: on, hint: 'L' }, now); return r;
  };
  // the padlock on the slide picker's cards
  const pk = drawPicker;
  drawPicker = (game, m, now) => {
    const r = pk(game, m, now), pr = game.profile, p = m.picker; if (!p || !(pr.deckLock || []).length) return r;
    const L = pickerList(pr, m); for (let i = 0; i < L.length; i++) { const d = i - p.pos; if (Math.abs(d) < 3 && L[i].cards.some(c => cardLocked(pr, c))) { const R = pickerRect(d); drawLockMark(R.x + 4, R.y + 4); } } return r;
  };
}

;
// ==== js/lastspot.js ====
'use strict';
// WHERE YOU GOT OFF (2026-12-27, the user: "some reason we still get sent back home when entering adventure and not where we last got off"). The spot was
// only kept when you left by the hub button, was used up by the first ADVENTURE, and leaving from inside a cave, the tower or a dungeon threw it away; closing
// the app kept nothing. Now it is written down every LSPOT.every ms while you walk (a tiny note of its own in the browser, so no big save is needed) and
// stays until you walk somewhere else. Inside a cave or a building it is the way in. Read by main.js goHub / goAdventure and advcard.js.
const LSPOT = { every: 2000, t: 0, key: 'zch_spot' };
function spotNow(g) {
  const w = g && g.world, pr = g && g.profile; if (!w || !pr || !w.player || (g.net && g.net.role === 'guest') || (pr.firstDay && pr.firstDay.step !== 'done')) return null;
  const ok = q => (q && isFinite(q.x) && isFinite(q.y) ? { x: Math.round(q.x), y: Math.round(q.y) } : null);
  if (w.overworld && !w.interior) return ok(w.player);
  if (!g.outside || !g.outside.overworld) return null;
  return w.door ? ok({ x: w.door.x, y: w.door.y + 16 }) : ok(w.from);
}
function spotKeep(g) {
  const at = spotNow(g), pr = g && g.profile; if (!at) return; const L = pr.lastPos;
  if (L && Math.abs(L.x - at.x) + Math.abs(L.y - at.y) < 6) return;
  pr.lastPos = { ...at, at: Date.now() }; try { localStorage.setItem(LSPOT.key, JSON.stringify({ h: rankHeroId(pr), ...pr.lastPos })); } catch (e) {}
}
// the newer of the save's spot and the note's (a note of another hero does not count)
function spotLast(pr) {
  if (!pr) return null; let L = pr.lastPos || null;
  try { const N = JSON.parse(localStorage.getItem(LSPOT.key) || 'null'); if (N && N.h === rankHeroId(pr) && isFinite(N.x) && isFinite(N.y) && (!L || (N.at || 0) > (L.at || 0))) L = pr.lastPos = { x: N.x, y: N.y, at: N.at }; } catch (e) {}
  return L;
}
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const r = uw(dt), g = window.GAME;
  if (g && g.scene === 'world' && (LSPOT.t += dt) >= LSPOT.every) { LSPOT.t = 0; try { spotKeep(g); } catch (e) { LSPOT.t = -60000; console.warn('lastspot', e); } }
  return r;
}; }

;
// ==== js/farmhush.js ====
'use strict';
// A QUIETER FARM (2026-12-27, the user: "To many notifications for what happens at farm is to much"). What the farm does by itself (auto
// harvest, sprinklers, rain, replanting, the morning's chores, ripe crops, animals that are ready...) no longer shows a message each time:
// every line goes to the log (X), and one short line sums it up, at most once in FHUSH.every:
//   Farm: 12 Wheat, 3 Carrot, 5 watered, 4 replanted, animals ready
// What you do there by hand (tilling, planting, watering, picking, feeding) shares one row of the corner feed: the newest takes the place of
// the last (msgfeed.js, FHUSH.hand). Finds (a buried card, a new Farm Level) and "you can't" messages show as before.
const FHUSH = { every: 60000, wait: 4000, col: '#b8ff8a', Q: null, at: -1e9,
  auto: /^(Rain Charm: today|The sprinklers watered|Auto Harvest|The Silo filled|The Water Mill ground|Your bees made|This morning at the farm|Your dog dug up|Replanted \d|Golden Crops!|Golden Harvest: |Giant Crops!|Second Sprout: |Harvest Power|Sweet Dreams: |Godly Fisher caught|Ripe at the farm: |One of your farm animals has|\d+ of your farm animals have|Forager found more|Harvest: one more)/,
  hand: /^(Tilled |Planted |Watered the |Filled the watering can|Harvested |Dug up the |Fed |Collected \d|The \w+ is content|Gathered \d+ plot)/ };
function fhushAdd(game, s, col) {
  if (typeof logAdd === 'function') logAdd(game, s, col);
  const Q = FHUSH.Q && FHUSH.Q.pr === game.profile ? FHUSH.Q : (FHUSH.Q = { pr: game.profile, t: performance.now(), got: {}, wet: 0, seed: 0, fish: 0, ready: false, ripe: false, chores: 0 }); let m;
  if (/^(Auto Harvest|Golden Crops!)/.test(s)) for (const q of s.matchAll(/(\d+) × ([A-Z][A-Za-z' ]*?)(?=,| into|$)/g)) Q.got[q[2]] = (Q.got[q[2]] || 0) + +q[1];
  else if ((m = /watered (\d+)/.exec(s))) Q.wet += +m[1];
  else if ((m = /^Replanted (\d+)/.exec(s))) Q.seed += +m[1];
  else if ((m = /^Godly Fisher caught (\d+)/.exec(s))) Q.fish += +m[1];
  else if (/of your farm animals ha/.test(s)) Q.ready = true;
  else if (/^Ripe at/.test(s)) Q.ripe = true;
  else if (/^(The Silo|The Water Mill|Your bees|This morning|Your dog|Sweet Dreams|Giant Crops|Second Sprout|Golden Harvest: )/.test(s)) Q.chores++;
}
function fhushLine(Q) {
  const L = Object.entries(Q.got).sort((a, b) => b[1] - a[1]), out = L.slice(0, 2).map(([k, n]) => `${n} ${k}`); if (L.length > 2) out.push(`${L.slice(2).reduce((t, e) => t + e[1], 0)} more`);
  if (Q.ready) out.push('animals ready'); if (Q.ripe) out.push('crops ripe'); if (Q.fish) out.push(`${Q.fish} fish`); if (Q.wet) out.push(`${Q.wet} watered`); if (Q.seed) out.push(`${Q.seed} replanted`); if (Q.chores && !out.length) out.push('chores done');
  return out.length ? `Farm: ${out.join(', ')}` : '';
}
{ const base = drawToasts; drawToasts = (dt, ...a) => {
  const G = window.GAME, Q = FHUSH.Q, now = performance.now();
  if (G && Q && G.scene === 'world' && !G.menu && now - Q.t > FHUSH.wait && now - FHUSH.at > FHUSH.every) { FHUSH.Q = null; if (Q.pr === G.profile) { const s = fhushLine(Q); if (s) { FHUSH.at = now; G.toast(s, FHUSH.col); } } }
  return base(dt, ...a);
}; }
(function wait() {
  const g = window.GAME; if (!g || !g.toast) { setTimeout(wait, 200); return; }
  const t0 = g.toast;
  g.toast = function (str, col, ...a) { const s = String(str); if (this.profile && FHUSH.auto.test(s)) { fhushAdd(this, s, col); return; } return t0.call(this, str, col, ...a); };
})();

;
//# sourceMappingURL=zch_46.js.map
