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
  omgSay(O, omgWinsOf(game.profile) >= OMG.keyWins ? 'Ten times. Keep my seal. Call me when you want me.' : 'So this is how it feels. Until next time.');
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
// (2026-12-25, lag report QHQ732: AUTO stopped at step 2, and a phone at 9 frames a second was left there. Now a phone still under about
// 22 frames a second at step 2 goes on to step 3, and stays at least a minute. A look every 90 frames took 10 s at that speed: now every
// 4 s at most. Frames of 0.4 to 1.5 s count as late too; they were left out)
// A hot phone (the app tells: MainActivity.java, zchHeat) holds at least step 1, a very hot one step 2.
const QL = { lv: 0, auto: 0, heat: 0, n: 0, late: 0, calm: 0, cool: 0, mode: 0, hold: 9000, up: 0, win: 90, winMs: 4000, few: 12, slow: 45, t0: 0, lateShare: 0.16, last: 0,
  sparks: [1e9, 160, 80, 40], floats: [1e9, 40, 24, 24], max: 3 };
if (SET.fx == null) SET.fx = 'full';
if (SET.autoFx == null) SET.autoFx = true;
const qlBase = () => (SET.fx === 'low' ? 3 : SET.fx === 'medium' ? 1 : 0);
function qlSet() { QL.lv = Math.min(QL.max, Math.max(qlBase(), SET.autoFx ? QL.auto : 0, QL.heat, QL.mode)); }
// one played frame: how long since the one before (menus, loading and a hidden page do not count)
function qlFrame(now) {
  const G = window.GAME, gap = now - QL.last; QL.last = now;
  if (!SET.autoFx || !G || G.menu || document.hidden || !G.world || (G.scene !== 'world' && G.scene !== 'arena') || !(gap > 0 && gap < 1500)) { QL.n = QL.late = 0; return; }
  const want = SET.fps === 30 ? 33.4 : 16.7;
  if (!QL.n) QL.t0 = now - gap;
  QL.n++; if (gap > want * 1.55) QL.late++;
  if (QL.n < QL.win && (now - QL.t0 < QL.winMs || QL.n < QL.few)) return;
  const share = QL.late / QL.n, slow = (now - QL.t0) / QL.n > QL.slow; QL.n = QL.late = 0;
  if (share > QL.lateShare) {
    // (down a step; if this comes soon after a step up, the next try up waits twice as long, two minutes at most)
    if (now - QL.cool > 2500 && (QL.auto < 2 || (QL.auto === 2 && slow))) { if (now - QL.up < 12000) QL.hold = Math.min(120000, QL.hold * 2); QL.auto++; QL.cool = now; }
    QL.calm = 0;
  } else if (share < 0.04) { QL.calm = QL.calm || now; if (QL.auto && now - QL.calm > (QL.auto === 3 ? Math.max(60000, QL.hold) : QL.hold)) { QL.auto--; QL.up = QL.cool = QL.calm = now; } } else QL.calm = 0;
  qlSet();
}
{ const ef = endFrameInput; endFrameInput = (...a) => { qlFrame(performance.now()); return ef(...a); }; }
// (0 cool .. 3 and more hot: Android's own thermal steps, 2 = moderate, 3 = severe)
window.zchHeat = n => { QL.heat = n >= 3 ? 2 : n >= 2 ? 1 : 0; qlSet(); };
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
  star: [5, 10, 20], gold: [2000, 3000, 5000], mid: [1, 2, 4], midGold: [10000, 20000, 40000], tip: 8, tipGold: 100000,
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
const GC_DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];   // (ring star i of a circle points way i)
const gcAt = (q, r) => GC_C.findIndex(c => c.q === q && c.r === r);
const gcPos = (c, i) => [GC_C[c].x + Math.cos(i * Math.PI / 3) * GC.RR, GC_C[c].y + Math.sin(i * Math.PI / 3) * GC.RR];
const GC_E = [];
GC_C.forEach((c, i) => GC_DIR.forEach(([a, b], d) => { const j = gcAt(c.q + a, c.r + b); if (j > i && GC_C[j].ring !== c.ring) GC_E.push([i, d, j, (d + 3) % 6]); }));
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
  const R = pr.regress; if (!(R && R.n && (R.king || (pr.lv || 1) >= MAX_LV))) return 1;
  return ((pr.asc && pr.asc.lv) || 0) >= GC.asc ? 3 : 2;
}
const gcNeedStage = n => (n >= GC_T0 ? 3 : GC_C[Math.floor(n / 7)].ring < 2 ? 1 : 2);
const GC_WHEN = ['', `Level ${MAX_LV}`, `Level ${MAX_LV} again`, `Ascension ${GC.asc}`];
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
    if (n < GC_T0) for (const k of GC_ADJ[n]) if (!from.has(k) && gcNeedStage(k) <= stage) { from.set(k, n); q.push(k); }
  }
  return null;
}
// what a choice would light, in order. S: { c } a circle, { c, i } a small star, { t } a far star, { auto: true }
function gcPlan(pr, S) {
  const g = gcOf(pr), stage = gcStage(pr); if (!S) return [];
  if (S.auto) return gcAuto(pr);
  const top = S.t != null ? GC_T0 + S.t : S.c * 7 + (S.i != null ? S.i : 6); if (gcNeedStage(top) > stage || gcLit(g, top)) return [];
  if (S.t != null || S.i != null) return gcRoad(g, stage, [top]) || [];
  const h = { c: g.c.slice(), t: g.t }, out = [], take = L => L.forEach(n => { gcSet(h, n); out.push(n); });
  const mine = [0, 1, 2, 3, 4, 5].map(i => S.c * 7 + i), left = () => mine.filter(n => !gcLit(h, n));
  if (left().length === 6) { const L = gcRoad(h, stage, mine); if (!L) return []; take(L); }
  while (left().length) { const L = gcRoad(h, stage, left()); if (!L || !L.length) return out; take(L); }
  out.push(top); return out;
}
// AUTO LIGHT: middles that are ready, then the circle nearest to done, the inner rings first, while the purse holds
function gcAuto(pr) {
  const g = gcOf(pr), stage = gcStage(pr), h = { c: g.c.slice(), t: g.t }, W = gcPurse(pr), out = []; if (!stage) return out;
  for (;;) {
    let best = -1, bs = -1, none = !h.c.some(v => v & 63);
    for (let n = 0; n < GC_N; n++) {
      if (gcLit(h, n) || gcNeedStage(n) > stage) continue;
      const c = Math.floor(n / 7), mid = n < GC_T0 && n % 7 === 6;
      if (mid ? (h.c[c] & 63) !== 63 : none ? n > 5 : !GC_ADJ[n].some(k => k < GC_T0 && gcLit(h, k))) continue;
      if (!gcPays(W, gcCost(n))) continue;
      const v = n >= GC_T0 ? 50 : mid ? 100 - GC_C[c].ring : [0, 1, 2, 3, 4, 5].filter(i => (h.c[c] >> i) & 1).length + (2 - GC_C[c].ring) * 8;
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
  return any ? S : null;
}
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const st = base(pr, ...rest), S = gcSum(pr); if (!S) return st;
    st.atk = Math.round(st.atk * (1 + S.a / 100)); st.hp = Math.round(st.hp * (1 + S.l / 100)); st.def = Math.round(st.def * (1 + S.g / 100) * 10) / 10;
    if (S.on.road) st.spd = Math.round(st.spd * 1.08 * 10) / 10;
    if (S.on.reader) st.cdr = (st.cdr || 0) + 8;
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
    }
    if (B) {
      const S = gcs(def);
      if (B.stone) m *= 0.92;
      if (B.wall && S.still >= 1000) m *= 0.8;
      if (B.sharp && S.dash > 0) m *= 0.75;
    }
    if (A && A.oath && opts.reflected && gcShield(w, att, 0.12)) floatText(w, att.x, att.y - 58, 'OATH', '#b8dcff', 8);
    const h0 = def.hp, r = base(w, att, def, m === 1 ? opts : Object.assign({}, opts, { base: opts.base * m }));
    if (B && def.hp < h0) gcs(def).calm = 0;
    if (A && live && r) {
      const S = gcs(att);
      if (A.cry && def.kind === 'monster' && def.hp <= 0) { S.cry = Math.min(5, S.cryT > 0 ? S.cry + 1 : 1); S.cryT = 8000; }
      if (A.fall && !opts.echo && !opts.reflected && def.hp < h0 && ++S.hits >= 8) { S.hits = 0; gcFall(w, att, def, opts); }
    }
    return r;
  };
}
// the blow about to be taken, asked right before the health goes (combat.js): Moon Veil, then Iron Will
function gcLast(w, a, dmg) {
  if (!a.gc) return dmg;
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
    for (const k of ['wind', 'will', 'cryT']) if (S[k] > 0) S[k] -= dt;
    if (a.dead || a.dying || a.hp <= 0) return r;
    if (P.breath && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.01 * sec);
    if (P.forest && S.calm > 5000) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.02 * sec * (P.meal ? 1.2 : 1));
    if (P.wind2 && a.hp < a.maxHp * 0.3 && !(S.wind > 0)) { S.wind = 60000; heal(w, a, a.maxHp * 0.25); gcSay(w, a, 'SECOND WIND', '#8df09a'); }
    if (P.bright && (S.bright -= dt) <= 0) { S.bright = 15000; gcShield(w, a, 0.1); }
    return r;
  };
}
setTimeout(function wait() {   // TRAVELLER'S LUCK: more EXP
  const g = window.GAME; if (!g || !g.gainExp) return void setTimeout(wait, 200);
  const ge = g.gainExp.bind(g); g.gainExp = (n, ...a) => { const S = g.profile && gcSum(g.profile); return ge(S && S.on.luck ? Math.round(n * 1.15) : n, ...a); };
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
function gcMenu() { return { type: 'gc', z: 1, cx: 318, cy: 184, sel: null, plan: [], fx: [], t0: performance.now() }; }
// choose something: the plan, its cost and what the hero's numbers would be are worked out once
function gcLook(game, m, S) {
  const pr = game.profile, g = gcOf(pr); m.sel = S; m.plan = gcPlan(pr, S); m.can = gcAfford(pr, m.plan); m.cost = gcCostAll(m.plan);
  const L = m.can.length ? m.can : m.plan, h = { c: g.c.slice(), t: g.t }; L.forEach(n => gcSet(h, n));
  const st = p => { const s = profileStats(p); return [s.atk, s.def, s.hp]; };
  m.s0 = st(Object.assign({}, pr)); m.s1 = L.length ? st(Object.assign({}, pr, { gc: Object.assign({}, g, h) })) : m.s0; m.lit = gcCount(g); m.dirty = true;
}
function gcClamp(m) { const k = m.z, w = 130 * k, h = 135 * k; m.cx = clamp(m.cx, 318 - w, 318 + w); m.cy = clamp(m.cy, 184 - h, 184 + h); m.dirty = true; }
function gcZoom(m, z, x = 318, y = 184) { z = clamp(z, 1, 2.75); if (z === m.z) return; m.cx = x + (m.cx - x) * z / m.z; m.cy = y + (m.cy - y) * z / m.z; m.z = z; if (z <= 1.02) { m.cx = 318; m.cy = 184; } gcClamp(m); }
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
    GC_C.forEach((C, c) => at({ c }, C.x, C.y)); GC_TIP.forEach((T, t) => at({ t }, T.x, T.y));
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
  const g = GC.low.getContext('2d'), pr = game.profile, T = gcOf(pr), st = gcStage(pr), z = m.z, big = z >= GC_V.big, X = v => m.cx + v * z, Y = v => m.cy + v * z, W = z >= 1.9 ? 3 : 1, plan = new Set(m.plan), sky = gcSky();
  g.imageSmoothingEnabled = false; g.drawImage(sky, Math.round(clamp(-60 + (m.cx - 318) * 0.12, -120, 0)), Math.round(clamp(-50 + (m.cy - 184) * 0.12, -100, 0)));
  const lit = n => gcLit(T, n), open = n => gcNeedStage(n) <= st, ln = (a, b, p, q) => {
    const on = lit(a) && lit(b), way = !on && (plan.has(a) || plan.has(b)) && (plan.has(a) || lit(a)) && (plan.has(b) || lit(b)), A = [X(p[0]), Y(p[1]), X(q[0]), Y(q[1])];
    if (way) { gcLine(g, ...A, '#ffffff', W + 1); return; } if (on) gcLine(g, ...A, '#c07a20', W + 2); gcLine(g, ...A, on ? GC_INK : open(a) && open(b) ? '#8a96dc' : '#46508e', W);
  };
  GC_TIP.forEach((P, t) => ln(P.c * 7 + P.i, GC_T0 + t, gcPos(P.c, P.i), [P.x, P.y]));
  GC_E.forEach(([a, i, b, j]) => ln(a * 7 + i, b * 7 + j, gcPos(a, i), gcPos(b, j)));
  GC_C.forEach((C, c) => { for (let i = 0; i < 6; i++) ln(c * 7 + i, c * 7 + (i + 1) % 6, gcPos(c, i), gcPos(c, (i + 1) % 6)); });
  GC_TIP.forEach((P, t) => { const n = GC_T0 + t; gcPut(g, gcTipPic(P, lit(n), open(n), big, plan.has(n)), X(P.x), Y(P.y)); });
  GC_C.forEach((C, c) => {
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
  goldText('THE GREAT CONSTELLATION', 320, 13, 13, { spacing: 1 }); text(`${m.lit} of ${GC_N} stars`, GC_B.x[0] - 8, 13, '#f4e6c8', 8, 'right'); gcBtn(GC_B.x, '✕');
  // the hero, and what the chosen stars would change
  box(8, 34, 146, 104); const face = game.world && game.world.player && typeof oneFace === 'function' ? oneFace(game.world.player) : null; ctx.fillStyle = '#4a2030'; ctx.fillRect(14, 40, 38, 36); ctx.imageSmoothingEnabled = false; if (face) ctx.drawImage(face, 15, 41, 36, 34); ctx.strokeStyle = GC_INK; ctx.strokeRect(14.5, 40.5, 37, 35);
  gcFit((pr.look && pr.look.name) || CLASSES[pr.cls].name, 58, 47, 92, '#ffffff', 9); text(`Lv ${pr.lv || 1}`, 58, 59, '#ffe08a', 8, 'left'); for (let i = 0; i < 4; i++) text('✦', 62 + i * 11, 70.5, i <= st && st ? '#8ad8ff' : '#5a5474', 9);
  ['a', 'g', 'l'].forEach((t, i) => {
    const y = 87 + i * 15, T = GC_TY[t], a = gcN(m.s0[i]), b = gcN(m.s1[i]), up = m.s1[i] > m.s0[i]; ctx.fillStyle = hexA(T.c, 0.28); ctx.fillRect(12, y, 138, 13); ctx.fillStyle = T.hi; GC_GL[t].forEach((row, j) => [...row].forEach((ch, q) => { if (ch === '#') ctx.fillRect(16 + q, y + 3 + j, 1, 1); }));
    text(T.N, 27, y + 7, '#ffffff', 8, 'left'); if (!up) { text(a, 146, y + 7, '#f4e6c8', 8, 'right'); return; } const w = textW(b, 8); text(b, 146, y + 7, '#8df09a', 8, 'right'); text('›', 142 - w, y + 6.6, '#ffffff', 8, 'right'); text(a, 135 - w, y + 7, '#f4e6c8', 8, 'right');
  });
  // the steps in which it opens
  box(8, 262, 146, 67); [1, 2, 3].forEach(s => { const y = 273 + (s - 1) * 15, on = st >= s; text('✦'.repeat(s + 1), 14, y, on ? '#8ad8ff' : '#d8c8a8', 8, 'left'); gcFit(on ? 'open' : GC_WHEN[s], 148, y, 84, on ? '#8ad8ff' : '#d8c8a8', 8, 'right'); }); gcFit(st < 3 ? 'More open as you grow' : 'The whole sky is open', 81, 319, 138, '#ffe08a', 8, 'center');
  gcPanel(game, m, st, g);
  // the purse
  box(480, 255, 152, 74); ['a', 'g', 'l', 's'].forEach((t, i) => { const y = 261 + i * 16.5; gcGem(ctx, t, 487, y, 1.4); text(GC_TY[t].sh, 504, y + 6, '#f4e6c8', 8, 'left'); text(g.sh[t].toLocaleString('en-US'), 626, y + 6, '#ffffff', 8.5, 'right'); });
  gcBtn(GC_B.auto, 'AUTO LIGHT', true); gcBtn(GC_B.back, 'Take back'); gcBtn(GC_B.how, 'How to get shards'); gcBtn(GC_B.minus, '−'); gcBtn(GC_B.plus, '+');
  gcFit(TOUCH.on ? 'Tap any star · drag to move · pinch to zoom' : 'Click any star, near or far · drag to move · wheel to zoom', 413, 349.5, 318, '#f4e6c8', 8, 'center');
  if (m.how) drawGCHow(game, m);
  ctx.restore();
}
// the right side: the chosen circle, star or road
function gcPanel(game, m, st, g) {
  const X = 480, Y = 34, W = 152, S = m.sel || { c: 0 }, L = m.plan, P = S.auto ? null : S.t != null ? GC_TIP[S.t] : GC_C[S.c], ty = S.t != null || S.auto ? 's' : P.ty, T = GC_TY[ty], top = S.t != null ? GC_T0 + S.t : S.auto ? -1 : S.c * 7 + (S.i != null ? S.i : 6), shut = !S.auto && gcNeedStage(top) > st, lit = !S.auto && gcLit(g, top);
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
const xcMax = pr => expNeed(Math.min(pr.lv || 1, MAX_LV));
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
  const x = Math.round(a.x - W / 2);
  ctx.save(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(18,12,30,0.92)'; rrect(ctx, x, y, W, H, 4); ctx.fill(); ctx.strokeStyle = 'rgba(200,160,255,0.85)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 4); ctx.stroke();
  text(title, a.x, y + 8.5, '#ffd24a', 7.5);
  // its health, grey and locked
  const bw = GWS.w, bx = Math.round(a.x - bw / 2 + 5), by = y + 16; ctx.fillStyle = PIXBAR.line; pxRound(bx, by, bw - 10, 8, 2); ctx.fillStyle = '#8c8a98'; pxRound(bx + 2, by + 2, bw - 14, 4, 1); ctx.fillStyle = '#b4b2c0'; ctx.fillRect(bx + 4, by + 2, bw - 18, 1);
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
        if (dig) { const Z = ZONES[z]; world.drops.push({ kind: 'card', item: makeCard(pick(Z.mobs.filter(id => D.monsters[id])), rareGate(Math.min(9, C.rank + 1))), x: x - 22, y }, { kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, C.rank + 1)), game.profile.cls), x: x + 22, y }); for (let i = 0; i < 3; i++) world.drops.push({ kind: 'coin', item: { tier: 9 }, x: x + i * 12 - 12, y: y + 8 }); if (Math.random() < 0.2) seed('seed_moonflower', 0); }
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
  const card = makeCard(pick(Z.mobs.filter(id => D.monsters[id])), rank), arc = makeCard(pick(ARCANA_CARDS), Math.max(1, rank - 1)), gear = makeGear(pick(GEAR_SLOTS), rank, pr.cls);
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
  goldText(S.kind === 'cart' ? 'GRATEFUL MERCHANT' : 'SECRET MERCHANT', W.x + W.w / 2, W.y + 20, 11, { spacing: 1 }); text(S.kind === 'cart' ? 'Everything 30% off, for saving the cart' : 'One of each, and only today', W.x + 20, W.y + 38, '#e8e2cf', 7.5, 'left'); text(`You have ${fmtG(pr.gold || 0)}`, W.x + W.w - 20, W.y + 38, '#ffd23f', 8, 'right');
  L.forEach((r, i) => { const B = swRow(i), on = m.cur === i, can = (pr.gold || 0) >= r.price; ctx.fillStyle = on ? 'rgba(255,216,96,0.16)' : 'rgba(0,0,0,0.3)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.strokeStyle = on ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    ctx.save(); if (r.sold) ctx.globalAlpha = 0.4;
    if (r.it) mktThumb(r.kind, r.it, B.x, B.y, now); else if (r.kind === 'map') swScroll(B.x + 20, B.y + B.h / 2); else iconCentered('items', itemIcon(r.id), B.x + 20, B.y + B.h / 2, 20);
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
//# sourceMappingURL=zch_43.js.map
