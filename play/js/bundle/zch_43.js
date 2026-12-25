'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_43.js'] = 1;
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
  omgSay(O, omgWinsOf(game.profile) >= OMG.keyWins ? 'Four times. Keep my seal. Call me when you want me.' : 'So this is how it feels. Until next time.');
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
// A hot phone (the app tells: MainActivity.java, zchHeat) holds at least step 1, a very hot one step 2.
const QL = { lv: 0, auto: 0, heat: 0, n: 0, late: 0, calm: 0, cool: 0, mode: 0, hold: 9000, up: 0, win: 90, lateShare: 0.16, last: 0,
  sparks: [1e9, 160, 80, 40], floats: [1e9, 40, 24, 24], max: 3 };
if (SET.fx == null) SET.fx = 'full';
if (SET.autoFx == null) SET.autoFx = true;
const qlBase = () => (SET.fx === 'low' ? 3 : SET.fx === 'medium' ? 1 : 0);
function qlSet() { QL.lv = Math.min(QL.max, Math.max(qlBase(), SET.autoFx ? QL.auto : 0, QL.heat, QL.mode)); }
// one played frame: how long since the one before (menus, loading and a hidden page do not count)
function qlFrame(now) {
  const G = window.GAME, gap = now - QL.last; QL.last = now;
  if (!SET.autoFx || !G || G.menu || document.hidden || !G.world || (G.scene !== 'world' && G.scene !== 'arena') || !(gap > 0 && gap < 400)) return;
  const want = SET.fps === 30 ? 33.4 : 16.7;
  QL.n++; if (gap > want * 1.55) QL.late++;
  if (QL.n < QL.win) return;
  const share = QL.late / QL.n; QL.n = QL.late = 0;
  if (share > QL.lateShare) {
    // (down a step; if this comes soon after a step up, the next try up waits twice as long, two minutes at most)
    if (now - QL.cool > 2500 && QL.auto < 2) { if (now - QL.up < 12000) QL.hold = Math.min(120000, QL.hold * 2); QL.auto++; QL.cool = now; }
    QL.calm = 0;
  } else if (share < 0.04) { QL.calm = QL.calm || now; if (QL.auto && now - QL.calm > QL.hold) { QL.auto--; QL.up = QL.cool = QL.calm = now; } } else QL.calm = 0;
  qlSet();
}
{ const ef = endFrameInput; endFrameInput = (...a) => { qlFrame(performance.now()); return ef(...a); }; }
// (0 cool .. 3 and more hot: Android's own thermal steps, 2 = moderate, 3 = severe)
window.zchHeat = n => { QL.heat = n >= 3 ? 2 : n >= 2 ? 1 : 0; qlSet(); };
// ---- what each step leaves out
{
  const skip = (at, fn) => function (...a) { return QL.lv >= at ? undefined : fn.apply(this, a); };
  drawButterflies = skip(1, drawButterflies);
  if (typeof drawTownAir === 'function') drawTownAir = skip(1, drawTownAir);
  drawCloudShadows = skip(2, drawCloudShadows); drawRipples = skip(2, drawRipples); drawDust = skip(2, drawDust);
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

;
//# sourceMappingURL=zch_43.js.map
