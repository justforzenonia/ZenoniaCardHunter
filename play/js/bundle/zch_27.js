'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_27.js'] = 1;
// ==== js/netlink.js ====
'use strict';
// FAST ONLINE PLAY (2026-12-12, the user: "connecting to people when invading was so laggy it was unplayable"; BUILD IT).
// Before this, every message was its own web request through the game server, and each kind waited for the one before it. A key
// took four trips (the friend sends it, the host asks for it, the host sends the world, the friend asks for it): an invader saw
// their own hero move 0.9-1.6 s after pressing a key, and the world came about 3 times a second instead of 16.
//   1. ONE OPEN LINE (a WebSocket, tools/serve.py /net/ws). The friend's keys and the host's snapshots are pushed the moment they
//      are made, both ways. When the line can't open (an older server) or drops, the game goes on with the old requests and
//      tries the line again a few seconds later.
//   2. AN INVADER MOVES THEIR OWN HERO on their own screen at once and sends where they stand with their keys. The host takes that
//      place when it is a fair one (no faster than their own speed since their last report, not inside a wall) and runs the
//      fight as before. While the host has the invader busy (a swing, a hit, a fall, the landing) the invader's screen follows the
//      host. A swing starts on the invader's screen at once too; the host's swing (and its damage) starts from that same spot.
//   3. PROFILES ONLY WHEN CHANGED. Each friend's and the host's whole profile (10-20 KB) rode in a snapshot every 2 s; on the open
//      line every snapshot arrives, so they now go only when one changed (and every 10 s anyway).
// (profSkip: what ticks on by itself every moment, the clock and play time, isn't a change worth sending a profile for)
// Co-op friends get 1 and 3; 2 is for invaders only (a co-op friend is pulled along and held near the host, which the host decides).
// (2026-12-23, ONLINE_STABILITY_LIST.md items 15, 16 and 34, the user: "the stability was still bad"; BUILD IT: first batch)
// quick: the waits before each try to open the line again (the first at once; it was 3 s, then up to 15 s; now every 2 s for the
// first half minute, so a signal that comes back is used at once); hang: a try that hasn't opened by then
// is given up; steady: a line up this long was a good one, and the tries start over; offFor: with a server that has no line, the
// next look; ping / pingSnap: how often "still there?" is asked, quiet and while snapshots go; dead: no answer for this long and the
// line is taken for dead (a phone going from Wi-Fi to mobile data leaves one that looks open; it took 6-8 s), deadNow: right after
// the phone said its network changed; busyMin / busyMax: THE QUEUE. A snapshot is only sent while the one before the last has
// arrived within about three times the usual trip: a slow upload then sends fewer, newer pictures, never a pile of old ones
const NETWS = { inPoll: 250, maxBuf: 8 << 10, quick: [0, 250, 750, 1500, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 5000], hang: 3000, steady: 3000, offFor: 60000, ping: 1000, pingSnap: 200, dead: 2500, deadNow: 1000, busyMin: 300, busyMax: 1500, giveUp: 6, keep: 20000, profEvery: 10000, profSkip: new Set(['clock', 'playMs', 'playToday', 'playDays', 'hsTime', 'hungerAcc', 'rwGot']) };
// tol: how far (seconds of running) a reported place may be from the host's own; slack: pixels on top
// lead: how far (seconds of running) the host may walk an invader on with their held keys past their last report
const NETP = { tol: 0.3, slack: 12, lead: 0.15, fresh: 400 };

function netWsUrl(path) {
  const u = new URL(srvUrl('net/' + path), location.href);
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.href;
}
// each host and guest frame (net.js): open the line, or try again a little after it dropped
function netWsTick(game, N) {
  netTry('steady', () => netSteadyTick(game, N));
  if (N && N.wsOff && N.wsOffTill && performance.now() > N.wsOffTill) { N.wsOff = false; N.wsFails = 0; }
  if (!N || N.ws || N.wsOff || N.taken || N.lost || N.rehosting || N.rejoining || typeof WebSocket !== 'function') return;
  if (performance.now() < (N.wsRetryAt || 0)) return;
  if (N.role === 'guest' && !N.gid) return;
  netWsOpen(game, N);
}
function netWsOpen(game, N) {
  const path = (N.role === 'host' ? `ws?room=${N.room}` : `ws?room=${N.room}&gid=${N.gid}`) + (NETZ.ok ? '&z=1' : '') + '&p=1';
  let ws; try { ws = new WebSocket(netWsUrl(netKeyed(path))); } catch (e) { N.wsOff = true; return; }
  N.ws = ws; N.wsUp = false; N.wsZ = false; ws.binaryType = 'arraybuffer';
  // (pings: asked and not answered yet, {n, at}; got: snapshots received on this line, told with each ping so the server never has
  // more than a few on their way here)
  const L = { born: performance.now(), up: 0, tick: performance.now(), keepAt: 0, n: 0, got: 0, gotSaid: 0, pings: [], rx: performance.now(), pp: false }; N.line = L;
  const gone = () => game.net !== N;
  // (left the room, or a newer line replaced this one: closed. Now and then a one-letter keep-alive, so the line isn't cut while
  // the game is quiet, a host's tab in the background)
  const watch = setInterval(() => {
    if (gone() || N.ws !== ws) { clearInterval(watch); try { ws.close(); } catch (e) {} return; }
    const now = performance.now(), slept = now - L.tick > 1600; L.tick = now;
    if (!N.wsUp) { if (now - L.born > NETWS.hang && !slept) drop('no answer'); return; }
    if (ws.readyState !== 1) return;
    if (!L.pp) { if (now - L.keepAt > NETWS.keep) { L.keepAt = now; try { ws.send('p'); } catch (e) {} } return; }
    // (this page stood still, a phone asleep: its unanswered pings say nothing about the line; asked afresh)
    if (slept) L.pings.length = 0;
    const P = L.pings[0], most = now < (N.shakyTill || 0) ? NETWS.deadNow : NETWS.dead;
    if (P && now - P.at > most && now - L.rx > most) { drop('dead line'); return; }
    if (now - (L.pingAt || 0) >= (L.got !== L.gotSaid ? NETWS.pingSnap : NETWS.ping) - 20) netPing(N);
  }, 200);
  // (the line is over: the next try, at once the first time, netWsTick. Also called for one that is dead without having closed)
  const drop = why => {
    if (N.ws !== ws) return;
    const now = performance.now(), was = N.wsUp;
    N.ws = null; N.wsUp = false; clearInterval(watch);
    try { ws.close(); } catch (e) {}
    if (L.up && now - L.up > NETWS.steady) N.wsFails = 0;
    N.wsFails = (N.wsFails || 0) + 1;
    // (a server with no line at all, an older one: after a few tries the game stays on the requests, and looks again in a minute)
    if (!N.wsEver && N.wsFails >= NETWS.giveUp) { N.wsOff = true; N.wsOffTill = now + NETWS.offFor; }
    // (a little at random, so a room full of phones doesn't knock on the server all at once the moment it comes back)
    N.wsRetryAt = now + NETWS.quick[Math.min(N.wsFails, NETWS.quick.length) - 1] * (0.75 + Math.random() * 0.5) + Math.random() * 100;
    if (was) { N.dropAt = now; netNote('line lost', why); }
  };
  ws.onopen = () => {
    if (gone() || N.ws !== ws) { try { ws.close(); } catch (e) {} return; }
    N.wsUp = true; N.wsEver = true; L.up = L.rx = L.tick = performance.now();
    netNote('line open', N.dropAt ? `after ${Math.round(L.up - N.dropAt)} ms` : ''); N.dropAt = 0;
  };
  ws.onmessage = ev => {
    if (gone() || N.ws !== ws) return;
    L.rx = NETR.okAt = performance.now();
    // (invasion.js: a game whose own line keeps answering knows its connection is fine)
    if (typeof INV_NET !== 'undefined') INV_NET.ok = performance.now();
    // (2026-12-13: a squeezed snapshot, unsqueezed in turn, so they stay in order: NETZ)
    if (typeof ev.data !== 'string') {
      if (N.role !== 'guest') return;
      L.got++; netStat('got', ev.data.byteLength);
      N.zInN = (N.zInN || 0) + 1;
      N.zIn = (N.zIn || Promise.resolve()).then(() => netUnsqueeze(ev.data)).then(t => {
        if (gone() || N.ws !== ws) return;
        const m = JSON.parse(t);
        netGuestSnap(game, N, m);
      }).catch(e => console.warn('net line', e)).then(() => { N.zInN--; });
      return;
    }
    try {
      const m = JSON.parse(ev.data);
      if (m && m.pong !== undefined) { netPong(N, L, m.pong); return; }
      if (m && m.z !== undefined && m.at === undefined) { N.wsZ = m.z === 1; L.pp = !!m.pp; if (L.pp) netPing(N); return; }
      if (N.role === 'host') { const G = m && N.guests[m.g]; if (G) { G.lastIn = performance.now(); NETR.okAt = G.lastIn; netHostInput(game, G, m.i); } }
      else {
        L.got++; netStat('got', ev.data.length);
        // (2026-12-23: a picture too small to be squeezed waits for the squeezed ones before it, or it would overtake them)
        if (N.zInN > 0) N.zIn = N.zIn.then(() => { if (!gone() && N.ws === ws) netGuestSnap(game, N, m); }).catch(e => console.warn('net line', e));
        else netGuestSnap(game, N, m);
      }
    } catch (e) { console.warn('net line', e); }
  };
  ws.onerror = ws.onclose = () => drop('closed');
}
// "STILL THERE?" (2026-12-23, items 1, 2, 15 and 34): the server answers each at once (tools/serve.py _ws, p=1). The answer's time is
// the ping (N.rtt, the middle of the last few; N.rttMin the best), a missing one a dead line, a late one a full upload (netLineBusy)
function netPing(N) {
  const L = N.line, ws = N.ws; if (!L || !L.pp || !ws || ws.readyState !== 1) return;
  if (L.pings.length > 40) L.pings.shift();
  L.pingAt = performance.now(); L.gotSaid = L.got; L.pings.push({ n: ++L.n, at: L.pingAt });
  try { ws.send('P' + L.n + (N.role === 'guest' ? ':' + L.got : '')); } catch (e) {}
}
function netPong(N, L, n) {
  const P = L.pings.find(p => p.n === n); if (!P) return;
  L.pings = L.pings.filter(p => p.n > n);
  netRtt(N, performance.now() - P.at);
}
function netRtt(N, ms) {
  const R = N.rtts = N.rtts || []; R.push(ms); if (R.length > 9) R.shift();
  N.rtt = R.slice().sort((a, b) => a - b)[R.length >> 1]; N.rttAt = performance.now();
  N.rttMin = N.rttMin ? Math.min(ms, N.rttMin * 1.002) : ms;
  netStat('rtt', ms);
}
// (host) earlier pictures are still on their way: this one waits, and the next will be newer
function netLineBusy(N) {
  const L = N.line, ws = N.ws; if (!ws) return false;
  if (ws.bufferedAmount > NETWS.maxBuf) return true;
  const P = L && L.pp && L.pings[0]; if (!P) return false;
  return performance.now() - P.at > Math.min(NETWS.busyMax, Math.max(NETWS.busyMin, (N.rttMin || 100) * 3 + 60));
}
// THE HOST'S KEY (2026-12-23, item 5, two hosts at once): the server gives whoever opens a room, or takes one over, its key, and every
// call only the host may make carries it. A host who was away while a friend took over has an old key: the server says so (409),
// and their game goes back in as a friend instead of running a second fight (onlineraid.js orTaken).
const NET_KEYS = {};
const netKeyed = path => {
  const m = /[?&]room=([A-Z]{4})\b/.exec(path), k = m && NET_KEYS[m[1]];
  return k && !/[?&](gid|hk)=/.test(path) && /^(hello|in|snap|leave|raidopen|raidgive|invopen|invclose|visopen|visclose|ws)\?/.test(path) ? path + '&hk=' + k : path;
};
function netTaken(game, N) {
  if (N.taken) return; N.taken = true; netNote('room taken over');
  if (N.oraid && typeof orTaken === 'function') { orTaken(game, N); return; }
  netRoomLost(game);
}
// THIS GAME'S OWN NUMBERING (items 7 and 8). ep: each host's game stamps its snapshots, so a friend knows a new host's first ones
// (whose clock starts over) from old ones come late. re: each friend's rewards are numbered from 1 for as long as the host remembers
// them; a friend starts counting again when it changes, and says which numbering their answer is about. Before, a friend back after a
// drop answered "I have 57", and the host threw away rewards 1 to 57 of the new count: raid coins, loot, EXP.
const netRnd = () => Math.random().toString(36).slice(2, 8);
const NET_EP = netRnd();
function netAckOk(G, i) {
  if (i.re !== undefined) return i.re === G.re;
  // (a friend on an older game, counting further than this host ever did: the rewards waiting move on past their count)
  if (i.ack > G.rwSeq) { const d = i.ack; G.rwSeq += d; for (const e of G.rw) e.n += d; return false; }
  return true;
}
// what the connection did, for the lag report and the ping marks (netcare.js, loaded later)
const netNote = (kind, more) => { try { if (typeof netCareNote === 'function') netCareNote(kind, more); } catch (e) {} };
const netStat = (k, v) => { try { if (typeof netCareStat === 'function') netCareStat(k, v); } catch (e) {} };
// SQUEEZED SNAPSHOTS (2026-12-13, the user: "yes, add it"): the line's own squeezing (permessage-deflate) never reached players,
// as Render's proxy drops it, so the host's game squeezes each snapshot itself (raw deflate, the browser's own CompressionStream)
// and sends it as a binary message: a 5.8 KB snapshot goes as about 1.5 KB. The server (tools/serve.py, z=1) unsqueezes one copy
// for games that can't and for the requests fallback, and passes the squeezed one on to friends whose game can. Small ones
// (under NETZ.min characters) go as they are. Done one after another (zOut), so they leave in order; with more than NETZ.queue
// waiting, the next goes unsqueezed rather than late.
const NETZ = { min: 400, queue: 3, ok: (() => { try { new CompressionStream('deflate-raw'); new DecompressionStream('deflate-raw'); return true; } catch (e) { return false; } })() };
const netSqueeze = t => new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
const netUnsqueeze = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
function netWsSnap(N, t) {
  const ws = N.ws; if (!ws) return;
  // (each with a ping close behind it, so the host knows when it has arrived)
  const L = N.line, out = b => { if (ws.readyState !== 1) return; ws.send(b); netStat('sent', b.length || b.byteLength); if (L && N.line === L && performance.now() - (L.pingAt || 0) >= NETWS.pingSnap) netPing(N); };
  if (!N.wsZ || t.length < NETZ.min || (N.zWait || 0) >= NETZ.queue) { if (!N.zWait) out(t); else N.zOut = N.zOut.then(() => out(t)); return; }
  N.zWait = (N.zWait || 0) + 1;
  N.zOut = (N.zOut || Promise.resolve()).then(() => netSqueeze(t)).then(out, () => out(t)).finally(() => { N.zWait--; });
}
// net.js netApi: a guest's keys and messages go down the line when it is up (null: send them the old way)
function netWsIn(path, body) {
  // (2026-12-13: opening or joining a room says which online version this game speaks, NET_PROTO)
  if (/^(host|join|raidtake)(\?|$)/.test(path) && body && typeof body === 'object') { body.proto = NET_PROTO; body.build = window.ZCH_BUILD || 'dev'; return null; }
  const N = window.GAME && GAME.net; if (!N || N.role !== 'guest' || path !== N.IN) return null;
  if (body && typeof body === 'object') netOutbox(N, body);
  // (2026-12-13, item 9: while the game is hidden, every message, the background heartbeat too, says this player stepped away)
  if (body && typeof body === 'object' && body.mx !== undefined && document.hidden) body.brb = 1;
  if (body && typeof body === 'object' && body.mx !== undefined) netPredStamp(N, body);
  // (which reward count the answer is about, and this friend's ping for the marks beside the names)
  if (body && typeof body === 'object') { if (N.re !== undefined) body.re = N.re; if (N.rtt) body.pg = Math.round(N.rtt); }
  if (!N.wsUp || !N.ws || N.ws.readyState !== 1) return null;
  try { N.ws.send(typeof body === 'string' ? body : JSON.stringify(body)); } catch (e) { return null; }
  N.sentAt = performance.now();
  return Promise.resolve({ ok: true });
}
// net.js netSnapshot: true when the profiles can stay out of this snapshot (every friend is on the line and none changed)
function netProfilesSame(game, N, profs) {
  const gs = Object.values(N.guests);
  if (!N.wsUp || !gs.length || gs.some(G => !G.ws)) { N.profKey = null; return false; }
  let key; try { key = JSON.stringify([game.profile, profs], (k, v) => NETWS.profSkip.has(k) ? undefined : v); } catch (e) { return false; }
  const now = performance.now();
  if (key === N.profKey && now - (N.profAt || 0) < NETWS.profEvery) return true;
  N.profKey = key; N.profAt = now; return false;
}

// ---- 2. THE INVADER'S OWN HERO
// (host) the invader may walk on their own screen: free, standing on the ground, landed, not thrown, not stunned
const netPredFree = a => a.state === 'free' && !a.dead && !a.dying && !(a.z > 0) && !a.vx && !a.vy && !(a.invArrive > 0) && !a.invDone && !a.driving && !a.riding && !(a.status && a.status.shock);
// (host) the place an invader's screen reports, taken when fair; otherwise counted as refused (rj), and their screen jumps to the host's
function netPredTake(game, G, i) {
  const w = game.world, a = netGuestActor(w, G.gid); if (!a || !(a.invader || a.oraid)) return;   // (2026-12-22: a raid hunter walks on their own screen too, onlineraid.js)
  // (the host has them (a swing, a hit, a throw): its place stands, and the next report is checked against it, below)
  if (!netPredFree(a)) { G.pAt = 0; return; }
  const px = +i.px, py = +i.py; if (!isFinite(px) || !isFinite(py)) return;
  const sp = speedOf(a) * RUN.mul, now = performance.now(), B = w.bounds;
  // (fair: no further from their last report than their own speed carries them in the time between; with no recent report
  // (just landed, just back from a hit) near where the host has them. The host walking them on with held keys between reports
  // doesn't count: a phone with slower frames, or reports in bunches on the old requests, would be refused for nothing)
  const recent = G.pAt && now - G.pAt < 1000;
  const fair = recent ? Math.hypot(px - G.px, py - G.py) <= sp * ((now - G.pAt) / 1000 + NETP.tol) + NETP.slack : Math.hypot(px - a.x, py - a.y) <= sp * NETP.tol + NETP.slack;
  // (2026-12-23, netfeel.js: their screen takes over from a place the host's hero stood on a moment ago, before the held keys
  // walked it on: any place of the last half second will do, and one the host stood on is no wall)
  const near = !recent && (G.hist || []).slice(-30).find(e => Math.hypot(px - e.x, py - e.y) <= sp * NETP.tol + NETP.slack), stood = near && Math.hypot(px - near.x, py - near.y) < 8;
  const inside = !B || (px >= B.x0 + 8 && px <= B.x1 - 8 && py >= B.y0 + 16 && py <= B.y1 - 4);
  // (a wall: refused only for a step into one. A hero already standing in a blocked spot (pushed against a crate) may stand there
  // and step out, as combat.js moveBy lets them)
  const wall = w.blocked(px, py, a) && !w.blocked(a.x, a.y, a) && Math.hypot(px - a.x, py - a.y) >= 1;
  if ((fair || near) && inside && (!wall || stood)) {
    a.x = px; a.y = py; if (i.pd >= 0 && i.pd <= 3) a.dir = i.pd | 0;
    G.px = px; G.py = py; G.pAt = now;
  } else { G.prj = (G.prj || 0) + 1; G.pAt = 0; }
}
// (host) between reports the host walks the invader on with their held keys, but never more than NETP.lead ahead of the last
// report: a phone whose frames are slower walks less in the same time (each frame's step is capped), and a host running ahead
// would make its next report look unfair
function netPredLeash(w) {
  const game = window.GAME, N = game && game.net; if (!N || N.role !== 'host' || w !== game.world) return;
  const now = performance.now();
  for (const G of Object.values(N.guests)) {
    if (!G.pAt || now - G.pAt > NETP.fresh) continue;
    const a = netGuestActor(w, G.gid); if (!a || !(a.invader || a.oraid) || !netPredFree(a)) continue;
    const max = speedOf(a) * RUN.mul * Math.min(NETP.lead, (now - G.pAt) / 1000) + 2, dx = a.x - G.px, dy = a.y - G.py, d = Math.hypot(dx, dy);
    if (d > max) { a.x = G.px + dx * max / d; a.y = G.py + dy * max / d; }
  }
}
// (checked as the host reads the friends' keys, just before each step of the world; main.js's stepWorld loads after this file)
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => { try { netPredLeash(w); } catch (e) {} return base(game, w, safe, dt); };
}
// (host) each snapshot tells the invader whether they may walk on their own (pv), how many places were refused (rj) and their
// true speed (pspd: hastes, snares, meals and food cards are all counted on the host)
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w);
    try {
      if (S && S.me && !S.away) for (const G of netGuestList(game)) {
        const a = netGuestActor(w, G.gid); if (!a || !(a.invader || a.oraid)) continue;
        const m = S.me[G.gid] = S.me[G.gid] || {};
        m.pv = netPredFree(a) ? 1 : 0; m.rj = G.prj || 0; m.pspd = Math.round(speedOf(a) * 100) / 100;
      }
    } catch (e) {}
    return S;
  };
}
// (invader) a step on their own screen, the way combat.js playerFree walks a hero, without pushing anything (the host does that)
function netPredMove(w, a, dx, dy) {
  const stuck = w.blocked(a.x, a.y, a);
  if (stuck || !w.blocked(a.x + dx, a.y, a)) a.x += dx;
  if (stuck || !w.blocked(a.x, a.y + dy, a)) a.y += dy;
  const B = w.bounds; if (B) { a.x = clamp(a.x, B.x0 + 8, B.x1 - 8); a.y = clamp(a.y, B.y0 + 16, B.y1 - 4); }
}
// (a friend) what their own hero does on their screen before the host answers: netfeel.js netPredStep, netPredStamp
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const r = base(game, dt);
    try { netPredStep(game, dt); } catch (e) { console.warn('own steps', e); if (game.net) game.net.pred = null; }
    return r;
  };
}
// ---- 3. STEADY ONLINE PLAY (2026-12-13, the user: "need a list of ways to improve the stability in online game play", then
// "build it 1-14"). Each part below says which item of that list it is.
// GAME VERSIONS (item 4): v is the online version this game speaks, min the oldest it still plays with. 2 is the open line and
// the invader's own steps (2026-12-12); a version 1 game (from before) still plays with it the old way. Raise v when messages
// change; raise min only when an older game could no longer play along (it is then told to update: tools/serve.py answers 426).
const NET_PROTO = { v: 4, min: 1 };
// okAt / failAt: the game server's last answer and last failure; outage: the server is down while this device's internet works
// (the game's own website still answers); hold: how long a hunt or room waits for the server, or for a reopened room, before it is
// called off (nothing won or lost); drop / brbDrop: how long a silent friend is waited for (one who said they stepped away:
// longer); window: how long friends have to come back into a reopened room; retry: between tries to reopen or rejoin
const NETR = { okAt: performance.now(), failAt: 0, outage: false, outageAt: 0, probeAt: 0, boot: null, hp: null, hold: 90000, drop: 15000, brbDrop: 60000, window: 30000, retry: 2000 };
// every answer and failure from the game server (net.js netApi)
function netSaw(path, status, j, ms) {
  const now = performance.now();
  if (status > 0 && status < 500) { NETR.okAt = now; NETR.outage = false; } else NETR.failAt = now;
  if (j && typeof j === 'object' && !Array.isArray(j)) { if (j.room && j.hk !== undefined && /^(host|raidtake)/.test(path)) { if (j.hk) NET_KEYS[j.room] = j.hk; else delete NET_KEYS[j.room]; } if (j.boot) NETR.boot = j.boot; if (j.hp) NETR.hp = j.hp; }
  // (item 7: the server no longer counts this friend in the room (410, after a long silence): back in as the same player)
  const game = window.GAME, N = game && game.net;
  // (off the line: the ping is how long such a small request takes)
  if (N && !N.wsUp && status === 200 && /^(in|hello|ping)\b/.test(path)) netRtt(N, ms);
  if (status === 410 && N && N.role === 'guest' && path === N.IN) netGuestRoomGone(game, N, 410);
}
// each frame with a room (netWsTick): is the server down? has a wait gone on too long?
function netSteadyTick(game, N) {
  if (!N || N.lost) return;
  const now = performance.now();
  // (item 3: the server silent for 4 s. Is it the server or this device's internet? The game's website answering means the server)
  if (!NETR.outage && NETR.failAt > NETR.okAt && now - NETR.okAt > 4000 && now - NETR.probeAt > 5000 && window.ZCH_SITE) {
    NETR.probeAt = now;
    const site = String(window.ZCH_SITE);
    fetch(site + (site.includes('?') ? '&' : '?') + 'up=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).then(() => {
      if (NETR.failAt > NETR.okAt && !NETR.outage) { NETR.outage = true; NETR.outageAt = performance.now(); const g = window.GAME; if (g && g.net) g.toast('The game server is restarting · waiting for it', '#ffb07a'); }
    }, () => {});
  }
  const holding = NETR.outage || N.rehosting || N.rejoining;
  if (holding && !N.holdAt) N.holdAt = NETR.outage ? NETR.outageAt : now;
  if (!holding && N.holdAt && !netWaitingBack(N)) N.holdAt = 0;
  if (holding && now - N.holdAt > NETR.hold) netGiveUp(game, N, NETR.outage ? 'The game server did not come back' : 'The room could not be found again');
}
// (item 3) waiting on the server or a reopened room: nobody counts as gone or fled (net.js, invasion.js)
function netHolding(game) {
  const N = game && game.net; if (!N || N.lost) return false;
  const now = performance.now();
  return (NETR.outage && now - NETR.outageAt < NETR.hold) || !!N.rehosting || !!N.rejoining || netWaitingBack(N);
}
// (host) a reopened room still waiting for a friend: one not heard from since it reopened, for at most NETR.window
const netWaitingBack = N => !!N.rehostAt && performance.now() - N.rehostAt < NETR.window && Object.values(N.guests || {}).some(G => !(G.lastIn > N.rehostAt));
function netHoldLeft(game) {
  const N = game && game.net; if (!N) return 0;
  const now = performance.now();
  if (netWaitingBack(N)) return Math.max(0, NETR.window - (now - N.rehostAt));
  return N.holdAt ? Math.max(0, NETR.hold - (now - N.holdAt)) : 0;
}
// (item 3) the wait ran out: the host's room closes as before (an invasion is called off, nothing won or lost: invasion.js), and
// a friend or invader goes back to the title
function netGiveUp(game, N, why) {
  N.rehosting = false; N.rejoining = false; N.holdAt = 0; NETR.outage = false;
  if (N.role === 'host') { if (game.net === N) netRoomLost(game); return; }
  if (game.invGuest && !game.invRes && typeof INV !== 'undefined') game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true };
  N.lost = 1; game.toast(why + ' · back to the title', '#ff9a8a');
}
// did the server start again since this game last heard from it? (a room gone after a restart is opened again; one gone
// because the host closed it, or 10 idle minutes, is not)
function netBootChanged() {
  const was = NETR.boot;
  return fetch(srvUrl('net/boot'), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => !!(j && j.boot && was && j.boot !== was)).catch(() => false);
}
// (item 3, host) the room is gone (net.js): after a server restart it is opened again with the same code, and the friends' and
// invader's games come back into it by themselves
function netRoomGone(game, N) {
  if (N.rehosting || N.lost) return;
  N.rehosting = true; N.holdAt = N.holdAt || performance.now();
  netBootChanged().then(changed => {
    if (game.net !== N) return;
    if (!changed) { N.rehosting = false; N.holdAt = 0; netRoomLost(game); return; }
    game.toast('The game server restarted · opening your room again', '#ffb07a');
    netRehost(game, N);
  });
}
function netRehost(game, N) {
  if (game.net !== N || !N.rehosting) return;
  netApi('host?want=' + N.room, { seed: WORLD_SEED, profile: game.profile }).then(r => {
    if (game.net !== N || !N.rehosting) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    N.rehosting = false;
    // (someone else took the code meanwhile: the friends couldn't find this one, so the room closes as before)
    if (r.room !== N.room) { netApi('leave?room=' + r.room, {}).catch(() => {}); N.holdAt = 0; netRoomLost(game); return; }
    const now = performance.now(); N.rehostAt = now;
    for (const G of Object.values(N.guests)) G.lastIn = now;
    N.holdAt = 0;
    N.profKey = null; N.hostT = 0; N.wsFails = 0; N.wsRetryAt = 0;
    // (the old line let go first, so closing it isn't counted as a failed try)
    if (N.ws) { const old = N.ws; N.ws = null; N.wsUp = false; try { old.close(); } catch (e) {} }
    if (game.inv && typeof invAnnounce === 'function') invAnnounce(game);
    game.toast(`Room ${N.room} is open again · friends are coming back`, '#8fd8ff');
  }).catch(() => setTimeout(() => netRehost(game, N), NETR.retry));
}
// (items 3 and 7, a friend or invader) the room is gone (404) or this player is no longer in it (410): after a server restart, or
// a long silence, back in as the same player, as soon as the host's room is there again
function netGuestRoomGone(game, N, code) {
  if (N.rejoining || N.lost) return;
  N.rejoining = true; N.holdAt = N.holdAt || performance.now();
  if (code === 410) { netRejoin(game, N); return; }
  netBootChanged().then(changed => {
    if (game.net !== N) return;
    if (!changed) { N.rejoining = false; N.holdAt = 0; N.lost = 1; game.toast('The host closed the room · back to the title', '#ff9a8a'); return; }
    game.toast('The game server restarted · finding the host again', '#ffb07a');
    netRejoin(game, N);
  });
}
function netRejoin(game, N) {
  if (game.net !== N || !N.rejoining || N.lost) return;
  const pr = netMine(game); if (game.invGuest) pr.invasion = 1;
  netApi(`join?room=${N.room}&want=${N.gid}`, game.visGuest ? { profile: pr, vk: visKey() } : { profile: pr }).then(r => {
    if (game.net !== N) return;
    N.rejoining = false;
    if (r.gid && r.gid !== N.gid) { N.gid = r.gid; N.IN = `in?room=${N.room}&gid=${r.gid}`; }
    if (r.hp) N.hostP = r.hp[0]; if (r.gen) N.gen = r.gen;
    N.anyNext = true; netNote('back in the room');
    N.heard = performance.now(); N.slow = false; N.wsFails = 0; N.wsRetryAt = 0;
    // (the old line let go first, so closing it isn't counted as a failed try)
    if (N.ws) { const old = N.ws; N.ws = null; N.wsUp = false; try { old.close(); } catch (e) {} }
    game.toast('Back in the room', '#8fd8ff');
  }).catch(e => {
    if (game.visGuest && (e === 404 || e === 410)) { visHome(game, 'Their world has closed for now'); return; }
    if (e === 426) { netGiveUp(game, N, 'The host’s game is a different version now'); return; }
    setTimeout(() => netRejoin(game, N), NETR.retry);
  });
}
// (items 6 and 9, host) how long a silent friend is waited for: 15 s (phones drop their signal for 5-10 s often), a minute for a
// co-op friend who said they stepped away (an invader's wait is the hunt's own: invasion.js INV.grace)
const netDropAfter = G => (G.inp && G.inp.brb && !G.inv ? NETR.brbDrop : NETR.drop);

// SURE DELIVERY (item 5): trade moves, duel moves, chat, farm help, requests and profile changes used to be sent once and lost
// if that one message failed. Now each is numbered and sent again with every message until the host's snapshots say it has it
// (qa), and the host takes them once each, in order. Only with a host on version 2 or later (an older one reads them the old way).
const NET_SURE = ['tm', 'dm', 'ch', 'fm', 'cx', 'prof'];
function netOutbox(N, body) {
  if (!((N.hostP || (NETR.hp && NETR.hp[0]) || 1) >= 2)) return;
  const m = {}; let any = false;
  for (const k of NET_SURE) if (body[k] !== undefined) { m[k] = body[k]; delete body[k]; any = true; }
  const box = N.outbox = N.outbox || [];
  if (any) {
    // (only the newest profile matters)
    if (m.prof) for (const e of box) delete e.m.prof;
    box.push({ q: N.oq = (N.oq || 0) + 1, m });
  }
  if (box.length) body.sq = box.slice(0, 24);
}
// (host, net.js netHostInput) the numbered messages, each once and in order; one missing holds the rest until it comes again
function netHostOutbox(game, G, sq) {
  if (!Array.isArray(sq) || !sq.length) return;
  const L = sq.filter(e => e && e.q > 0).sort((a, b) => a.q - b.q);
  // (a friend new to this host, or back after leaving: their numbering starts where it is)
  if (G.qLow == null) G.qLow = L.length ? L[0].q - 1 : 0;
  for (const e of L) {
    if (e.q <= G.qLow) continue;
    if (e.q !== G.qLow + 1) break;
    G.qLow = e.q;
    const m = e.m || {};
    if (m.prof) netGuestProfile(game, G.gid, m.prof);
    netHostInput(game, G, { tm: m.tm, dm: m.dm, ch: m.ch, fm: m.fm, cx: m.cx });
  }
}
// (host) each snapshot says which numbered messages arrived (qa), and that the host stepped away (brb, item 9)
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w);
    netTry('sure', () => {
      const N = game.net; if (!S || !N) return;
      const qa = {}; let any = false;
      for (const G of netGuestList(game)) if (G.qLow != null) { qa[G.gid] = G.qLow; any = true; }
      if (any) S.qa = qa;
      S.ep = NET_EP; const re = {}; for (const G of netGuestList(game)) re[G.gid] = G.re = G.re || netRnd(); S.re = re;
      if (N.brb) S.brb = 1;
    });
    return S;
  };
}
// (friend) a snapshot in: the host's numbered-message receipts, the host stepping away, and its time for smooth movement
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const P = N.snap;
    if (s && P) {
      // (a new host, or the first word after coming back: their clock and count start over. Else an older picture come late is left out)
      if (s.ep !== P.ep || (s.ep === undefined && N.anyNext)) { N.io = null; N.ck = null; N.q = null; N.rt = 0; N.lag = 0; N.aq = 0; N.loc = null; N.wid = null; N.applied = null; N.pred = null; N.snap = null; netNote('new host heard'); }
      else if (s.at < P.at) return false;
    }
    if (s) { N.anyNext = false; const re = s.re && s.re[N.gid]; if (re !== undefined && re !== N.re) { N.re = re; N.ack = 0; } }
    const fresh = base(game, N, s);
    if (fresh) netTry('heard', () => {
      const qa = s.qa && s.qa[N.gid]; if (qa && N.outbox) N.outbox = N.outbox.filter(e => e.q > qa);
      if (s.brb && !N.brbSeen) { N.brbSeen = true; game.toast('The host stepped away for a moment · waiting for them', '#ffb07a'); } else if (!s.brb) N.brbSeen = false;
      netInterpNote(N, s);
    });
    return fresh;
  };
}

// STEPPED AWAY (item 9): the game hidden (a phone locked, another app in front): a friend tells the host they stepped away, so a
// co-op host waits a minute for them, and a host sends one last snapshot saying so. Coming back: everything is asked for again
// at once, the open line reopened, and the friends' silence while this host was away is not held against them. (An invasion
// keeps its own rule: away past 15 s counts as leaving, invasion.js AWAY TOO LONG.)
document.addEventListener('visibilitychange', () => {
  const game = window.GAME, N = game && game.net; if (!N || N.lost) return;
  netTry('away', () => {
    if (document.hidden) {
      if (N.role === 'guest') netApi(N.IN, { mx: 0, my: 0, brb: 1, ack: N.ack }).catch(() => {});
      else if (N.role === 'host' && game.world && Object.keys(N.guests).length) {
        // (sent as it is, not squeezed: squeezing finishes a moment later, when the phone may already have put the game to sleep)
        N.brb = true; const S = netSnapshot(game, game.world);
        if (N.wsUp && N.ws && N.ws.readyState === 1) N.ws.send(JSON.stringify(S)); else netApi('snap?room=' + N.room, S).catch(() => {});
      }
      return;
    }
    const now = performance.now(); N.brb = false;
    N.pollT = 0; N.sendT = 0; N.helloT = 0;
    if (!N.ws && !N.wsOff) N.wsRetryAt = 0;
    // (a line from before the phone slept is asked at once, and not waited for long)
    if (N.line) { N.line.pings.length = 0; N.shakyTill = now + 3000; netPing(N); }
    if (N.role === 'guest') N.heard = now;
    else for (const G of Object.values(N.guests)) if (!G.inv) G.lastIn = Math.max(G.lastIn || 0, now - 1000);
  });
});
// (items 6 and 9, host) a co-op friend gone quiet for 1.5 s, or stepped away, stands still and can't be hurt meanwhile, instead
// of walking on with the last keys heard
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    const out = base(game, w, safe, dt);
    netTry('still', () => {
      const now = performance.now();
      for (const G of netGuestList(game)) {
        if (G.inv || !((G.inp && G.inp.brb) || now - (G.lastIn || now) > 1500)) continue;
        if (out && out[G.gid]) out[G.gid] = NO_INPUT;
        const a = netGuestActor(w, G.gid); if (a && !a.dead) a.invuln = Math.max(a.invuln || 0, 300);
      }
    });
    return out;
  };
}
// (item 7, host) a friend who comes back (same player id) gets their own player number, place and message count back
{
  const baseGone = netGuestGone;
  netGuestGone = (game, gid) => {
    netTry('remember', () => {
      const N = game.net, G = N && N.guests[gid]; if (!G) return;
      const a = netGuestActor(game.world, gid);
      (N.mem = N.mem || {})[gid] = { slot: G.slot, at: performance.now(), x: a ? a.x : null, y: a ? a.y : null, qLow: G.qLow,
        // (2026-12-23, item 7: the rewards they had not got yet, and the count, wait for them)
        re: G.re, rw: G.rw, rwSeq: G.rwSeq, name: netName(G.prof) };
    });
    return baseGone(game, gid);
  };
  const baseJoin = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const N = game.net, M = N && N.mem && N.mem[gid];
    const r = baseJoin(game, gid, prof);
    netTry('welcome back', () => {
      const G = N && N.guests[gid]; if (!G || !M || (M.name && M.name !== netName(G.prof))) return;
      delete N.mem[gid]; G.re = M.re; G.rwSeq = M.rwSeq || 0; G.rw = M.rw || [];
      if (performance.now() - M.at > 120000) return;
      G.qLow = M.qLow;
      if (Object.values(N.guests).some(o => o !== G && o.slot === M.slot)) return;
      G.slot = M.slot;
      const a = netGuestActor(game.world, gid); if (!a) return;
      a.marker = NET_SLOT_COL[M.slot]; a.label = `Player ${M.slot}`;
      if (M.x != null && !game.world.blocked(M.x, M.y, a)) { a.x = M.x; a.y = M.y; }
    });
    return r;
  };
}

// SMALLER BIG FIGHTS (item 10): a snapshot whose spell and hit effects pass NET_VIS_BUDGET characters sends fewer, dust and
// sparkle going first, then sparks and rings, then the rest, so a phone's upload never stalls on one huge snapshot
const NET_VIS_BUDGET = 9000;
{
  const base = netVisPack;
  netVisPack = (w, near) => {
    let out = base(w, near); if (out.length <= NET_VIS_BUDGET) return out;
    const keep = Object.assign({}, NET_VIS_MAX);
    try {
      for (const cut of [{ particles: 12 }, { particles: 1, sparks: 12, rings: 12 }, { particles: 1, sparks: 1, rings: 6, other: 40 }, { particles: 1, sparks: 1, rings: 1, other: 16 }]) {
        Object.assign(NET_VIS_MAX, cut); out = base(w, near); if (out.length <= NET_VIS_BUDGET) break;
      }
    } finally { for (const k of Object.keys(NET_VIS_MAX)) delete NET_VIS_MAX[k]; Object.assign(NET_VIS_MAX, keep); }
    return out;
  };
}

// (SMOOTH MOVEMENT, item 11, and what a friend's screen shows when: netfeel.js, 2026-12-23)

;
// ==== js/nettrade.js ====
'use strict';
// TRADING in online co-op (net.js): T beside another player in the room opens a trade window on both games. Each side picks
// cards, gear (not what they are wearing, nor what their Hero Partner holds) and gold to give, sees the other's offer live, and
// presses R when happy. Any change to either offer clears both READY marks; when both are ready the swap happens.
// The HOST's game keeps every trade (N.trades) and decides it: a guest's moves ride in their key messages (tm), the state goes
// out in every snapshot, and each guest's half of a finished swap is a numbered reward (rw: 'trade'), resent until confirmed,
// that their own game applies to their own save. Each item gets a fresh id in its new owner's save.
const NTRADE = { reach: 60, goldStep: 100, goldBig: 1000, rows: 9 };
const ntMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
const ntName = (game, pid) => {
  const N = game.net; if (pid === ntMe(game)) return 'You';
  if (N.role === 'host') return netName((N.guests[pid] || {}).prof);
  return netName(pid === 'h' ? N.host : (N.peers || {})[pid]);
};
const ntList = game => game.net ? (game.net.role === 'host' ? Object.values(game.net.trades || {}) : game.net.trades || []) : [];
const ntFind = (game, id) => ntList(game).find(T => T.id === id);
const ntMine = game => ntList(game).find(T => T.a === ntMe(game) || T.b === ntMe(game));
const ntEmpty = () => ({ cards: [], gear: [], gold: 0 });
// what may go on the table: cards, and gear that is neither worn nor held by the Hero Partner
const ntCards = pr => pr.cards || [];
const ntGear = pr => (pr.gear || []).filter(g => !g.gs && !(pr.gearLock || []).includes(g.uid) && !GEAR_SLOTS.some(s => pr.eq && pr.eq[s] === g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)));

// T in the world (main.js for the host, net.js for a guest): trade with the nearest other player in reach
function netTradeKey(game, w) {
  const N = game.net, p = w.player; if (!N || !p || ntMine(game)) return false;
  let best = null, bd = NTRADE.reach;
  for (const a of w.actors) {
    if (a === p || a.kind !== 'player' || a.dead) continue;
    const pid = N.role === 'host' ? a.netGid : a.netWho; if (!pid || pid === ntMe(game)) continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = pid; }
  }
  if (!best) { game.toast('Stand next to a friend and press T to trade or duel', '#c9c1a8'); return true; }
  game.openMenu(netAskMenu(best)); return true;   // (trade or duel: netduel.js)
}
// a move in a trade: the host decides it at once; a guest's goes out with its next key message
function netTradeSend(game, m) {
  const N = game.net; if (N.role === 'host') netTradeMsg(game, 'h', m); else netApi(N.IN, { tm: [m] }).catch(() => {});   // (sent at once: the trade window has no key messages of its own)
}
// the host's side of every trade
function netTradeMsg(game, from, m) {
  const N = game.net; N.trades = N.trades || {}; const busy = pid => Object.values(N.trades).some(T => T.a === pid || T.b === pid);
  if (m.t === 'open') {
    if (busy(from) || busy(m.to)) return;
    const id = N.tradeSeq = (N.tradeSeq || 0) + 1;
    N.trades[id] = { id, a: from, b: m.to, offer: { [from]: ntEmpty(), [m.to]: ntEmpty() }, ready: {} };
    if (from === 'h' || m.to === 'h') game.openMenu(netTradeMenu(id));
    return;
  }
  const T = N.trades[m.id]; if (!T || (T.a !== from && T.b !== from)) return;
  if (m.t === 'cancel') { delete N.trades[m.id]; if ((T.a === 'h' || T.b === 'h') && game.menu && game.menu.type === 'ntrade') game.closeMenu(); game.toast('Trade called off', '#c9c1a8'); return; }
  if (m.t === 'offer') { T.offer[from] = { cards: (m.offer.cards || []).slice(0, 40), gear: (m.offer.gear || []).slice(0, 40), gold: Math.max(0, Math.floor(m.offer.gold || 0)) }; T.ready = {}; return; }
  if (m.t === 'ready') {
    T.ready[from] = !!m.v; if (!(T.ready[T.a] && T.ready[T.b])) return;
    delete N.trades[T.id];   // done: each side gives its own offer and gets the other's
    for (const [pid, other] of [[T.a, T.b], [T.b, T.a]]) {
      const give = T.offer[pid], get = T.offer[other], half = { give: { cards: give.cards.map(c => c.uid), gear: give.gear.map(g => g.uid), gold: give.gold }, get, with: other === 'h' ? netName(game.profile) : netName((N.guests[other] || {}).prof) };   // (the partner's own name, as each side sees it)
      if (pid === 'h') { netApplyTrade(game, half); if (game.menu && game.menu.type === 'ntrade') game.closeMenu(); }
      else { const G = N.guests[pid]; if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'trade', v: half }); } }
    }
  }
}
// one side of a finished swap, on that player's own save: their offer goes, the other's arrives (with fresh ids)
function netApplyTrade(game, half) {
  const pr = game.profile, give = half.give, get = half.get;
  const goneC = new Set(give.cards), goneG = new Set(give.gear);
  pr.cards = (pr.cards || []).filter(c => !goneC.has(c.uid)); pr.deck = (pr.deck || []).filter(u => !goneC.has(u)); pr.spells = (pr.spells || []).map(u => goneC.has(u) ? null : u);
  pr.gear = (pr.gear || []).filter(g => !goneG.has(g.uid)); for (const s of GEAR_SLOTS) if (pr.eq && goneG.has(pr.eq[s])) pr.eq[s] = null;
  pr.gold = Math.max(0, (pr.gold || 0) - (give.gold || 0)) + (get.gold || 0);
  // (2026-12-19, tester: a traded card goes to the bag up to CARD_BAG_MAX, core.js; this still said 120 and sent cards to Storage too early)
  for (const c of get.cards || []) { const k = JSON.parse(JSON.stringify(c)); k.uid = uid(); (pr.storage = pr.storage || { cards: [], gear: [] }); if (pr.cards.length >= CARD_BAG_MAX) pr.storage.cards.push(k); else pr.cards.push(k); }
  for (const g of get.gear || []) { const k = JSON.parse(JSON.stringify(g)); k.uid = uid(); if (pr.gear.length >= 80) (pr.storage = pr.storage || { cards: [], gear: [] }).gear.push(k); else pr.gear.push(k); }
  const n = (get.cards || []).length + (get.gear || []).length;
  const got = [n ? `${n} item${n === 1 ? '' : 's'}` : '', get.gold ? `${get.gold} G` : ''].filter(Boolean).join(' and ') || 'nothing';
  game.toast(`Trade done with ${half.with}: ${got} received`, '#8fffd0');
  logAdd(game, `Traded with ${half.with}`, '#8fffd0');
  game.save(); if (game.refreshPlayer) game.refreshPlayer();
}

// ---- the trade window (menu type 'ntrade', registered in main.js)
function netTradeMenu(id) { return { type: 'ntrade', id, tab: 0, cur: 0, scroll: 0, pick: { cards: new Set(), gear: new Set() }, gold: 0 }; }
function ntOfferOf(game, m) { const pr = game.profile; return { cards: ntCards(pr).filter(c => m.pick.cards.has(c.uid)), gear: ntGear(pr).filter(g => m.pick.gear.has(g.uid)), gold: m.gold }; }
function updateNetTrade(game, m, dt) {
  if (game.net && game.net.role === 'guest') netGuestPoll(game, dt);   // (a guest's window keeps the trade live)
  const T = ntFind(game, m.id); if (!T) { game.closeMenu(); return; }   // (called off or finished)
  const me = ntMe(game), pr = game.profile, list = m.tab === 0 ? ntCards(pr) : m.tab === 1 ? ntGear(pr) : [];
  if (hit('Escape')) { netTradeSend(game, { t: 'cancel', id: m.id }); game.net.tradeClosed = m.id; game.closeMenu(); return; }   // (tradeClosed: not reopened before the host hears)
  if (hit('ArrowLeft', 'KeyA')) { m.tab = (m.tab + 2) % 3; m.cur = 0; m.scroll = 0; }
  if (hit('ArrowRight', 'KeyD')) { m.tab = (m.tab + 1) % 3; m.cur = 0; m.scroll = 0; }
  let changed = false;
  if (m.tab < 2) {
    if (hit('ArrowUp', 'KeyW')) m.cur = Math.max(0, m.cur - 1);
    if (hit('ArrowDown', 'KeyS')) m.cur = Math.min(Math.max(0, list.length - 1), m.cur + 1);
    m.scroll = Math.min(Math.max(m.scroll, m.cur - NTRADE.rows + 1), m.cur);
    if (hit('Enter', 'Space') && list[m.cur]) { const S = m.tab === 0 ? m.pick.cards : m.pick.gear, u = list[m.cur].uid; if (S.has(u)) S.delete(u); else S.add(u); changed = true; }
  } else {
    const before = m.gold;
    if (hit('ArrowUp', 'KeyW')) m.gold += NTRADE.goldStep; if (hit('ArrowDown', 'KeyS')) m.gold -= NTRADE.goldStep;
    if (hit('PageUp', 'KeyE')) m.gold += NTRADE.goldBig; if (hit('PageDown', 'KeyQ')) m.gold -= NTRADE.goldBig;
    m.gold = Math.max(0, Math.min(pr.gold || 0, m.gold)); changed = m.gold !== before;
  }
  if (changed) netTradeSend(game, { t: 'offer', id: m.id, offer: ntOfferOf(game, m) });
  if (hit('KeyR')) netTradeSend(game, { t: 'ready', id: m.id, v: !(T.ready && T.ready[me]) });
}
function drawNetTrade(game, m, now) {
  const T = ntFind(game, m.id); if (!T) return;
  const me = ntMe(game), other = T.a === me ? T.b : T.a, pr = game.profile, mine = T.offer[me] || ntEmpty(), theirs = T.offer[other] || ntEmpty();
  ctx.fillStyle = 'rgba(6,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`TRADE WITH ${ntName(game, other).toUpperCase()}`, VW / 2, 34, 14, now);
  const panel = (x, w, title, col) => { ctx.fillStyle = 'rgba(40,26,17,0.92)'; rrect(ctx, x, 52, w, 250, 6); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, 52.5, w - 1, 249, 6); ctx.stroke(); text(title, x + w / 2, 64, col, 9); };
  // left: what you give (pick from your own bag)
  panel(16, 300, 'YOU GIVE', '#ffd27a');
  ['CARDS', 'GEAR', 'GOLD'].forEach((t, i) => { const x = 36 + i * 92, on = m.tab === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.9)' : 'rgba(60,40,25,0.8)'; rrect(ctx, x, 74, 84, 14, 4); ctx.fill(); text(t, x + 42, 81, on ? '#ffe9a8' : '#a8a0b8', 7); });
  if (m.tab < 2) {
    const list = m.tab === 0 ? ntCards(pr) : ntGear(pr), S = m.tab === 0 ? m.pick.cards : m.pick.gear;
    if (!list.length) text(m.tab === 0 ? 'No cards to give' : 'No spare gear (worn gear stays on you)', 166, 150, '#8a8298', 7);
    list.slice(m.scroll, m.scroll + NTRADE.rows).forEach((it, i) => {
      const y = 96 + i * 20, on = m.scroll + i === m.cur, picked = S.has(it.uid);
      if (on) { ctx.fillStyle = 'rgba(255,233,168,0.12)'; rrect(ctx, 24, y - 2, 284, 18, 3); ctx.fill(); }
      text(picked ? '☑' : '☐', 34, y + 7, picked ? '#8fffd0' : '#8a8298', 9);
      text(m.tab === 0 ? cardName(it) : it.name, 48, y + 7, rankColor(it.tier), 7.5, 'left'); text(`[${RANKS[it.tier]}]`, 300, y + 7, rankColor(it.tier), 7, 'right');
    });
  } else {
    text(`${m.gold} G`, 166, 150, '#ffd23f', 16); text(`You have ${pr.gold || 0} G`, 166, 172, '#a8a0b8', 7);
    text('↑↓ ±100 · Q / E ±1000', 166, 188, '#9aa4b8', 7);
  }
  // right: what they give (their offer, live)
  panel(324, 300, `${ntName(game, other).toUpperCase()} GIVES`, '#8fd8ff');
  const rows = [...theirs.cards.map(c => [cardName(c), c.tier]), ...theirs.gear.map(g => [g.name, g.tier])];
  if (!rows.length && !theirs.gold) text('Nothing yet', 474, 150, '#8a8298', 7);
  rows.slice(0, 10).forEach(([name, tier], i) => { text(name, 340, 84 + i * 18, rankColor(tier), 7.5, 'left'); text(`[${RANKS[tier]}]`, 608, 84 + i * 18, rankColor(tier), 7, 'right'); });
  if (rows.length > 10) text(`…and ${rows.length - 10} more`, 340, 84 + 10 * 18, '#a8a0b8', 7, 'left');
  if (theirs.gold) text(`+ ${theirs.gold} G`, 474, 280, '#ffd23f', 10);
  // ready marks and keys
  const rd = pid => T.ready && T.ready[pid];
  text(rd(me) ? '✔ YOU ARE READY' : 'You: not ready', 166, 314, rd(me) ? '#8fffd0' : '#c9b89a', 8);
  text(rd(other) ? `✔ ${ntName(game, other).toUpperCase()} IS READY` : `${ntName(game, other)}: not ready`, 474, 314, rd(other) ? '#8fffd0' : '#c9b89a', 8);
  text(`You give ${mine.cards.length + mine.gear.length} item(s)${mine.gold ? ` + ${mine.gold} G` : ''} · ←→ cards / gear / gold · ↑↓ choose · Enter pick · R ready · Esc call off`, VW / 2, VH - 14, '#9a917c', 7);
}

;
// ==== js/netduel.js ====
'use strict';
// FRIENDLY DUELS in online co-op (net.js): T beside another player opens a small choice, TRADE or DUEL. A duel challenge pops up on
// the other player's screen (Y accept, N decline). Accepted, a glowing ring appears where you stand (anywhere, even in town),
// both heroes are healed, and after a 3-2-1 the two of you can hurt each other, and only each other. Nobody dies: the first to
// drop to 1 HP loses (as in the Dojo), and stepping out of the ring or leaving the room forfeits. Everyone sees the ring and
// hears who won; both are healed again at the end. The HOST's game runs every duel (N.duel); guests send their moves (dm) in
// their key messages and see the duel in the snapshot.
const NDUEL = { ring: 96, out: 22, count: 3000, ask: 15000, show: 3500 };
const ndMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
const ndName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : netName(pid === 'h' ? N.host : (N.peers || {})[pid]); };
const ndActor = (game, w, pid) => pid === 'h' ? w.player : netGuestActor(w, pid);

// the little choice after T (menu type 'ntask'): trade or duel with the player beside you
function netAskMenu(to) { return { type: 'ntask', to, cur: 0 }; }
function updateNetAsk(game, m) {
  if (hit('Escape')) { game.closeMenu(); return; }
  if (hit('ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD')) m.cur = 1 - m.cur;
  let go = hit('Enter', 'Space', 'KeyJ') ? m.cur : -1;
  if (clicked(VW / 2 - 90, 150, 180, 24)) go = 0; if (clicked(VW / 2 - 90, 180, 180, 24)) go = 1;
  if (go < 0) return;
  game.closeMenu();
  if (go === 0) netTradeSend(game, { t: 'open', to: m.to });
  else { netDuelSend(game, { t: 'duel', to: m.to }); game.toast(`Duel challenge sent to ${ndName(game, m.to)}`, '#ffd27a'); }
}
function drawNetAsk(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(ndName(game, m.to).toUpperCase(), VW / 2, 126, 12, now);
  ['TRADE', 'DUEL'].forEach((t, i) => { const y = 150 + i * 30, on = m.cur === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.92)' : 'rgba(40,26,17,0.9)'; rrect(ctx, VW / 2 - 90, y, 180, 24, 5); ctx.fill(); text(t, VW / 2, y + 12, on ? '#ffe9a8' : '#d8d0c0', 10); });
  text('↑↓ choose · Enter · Esc: back', VW / 2, 228, '#9a917c', 7);
}
// a challenge for you (menu type 'nduelask'): Y accept, N decline
function netDuelAskMenu(from, id) { return { type: 'nduelask', from, id, t: 0 }; }
function updateNetDuelAsk(game, m, dt) {
  m.t += dt; if (m.t > NDUEL.ask) { game.closeMenu(); return; }
  if (hit('KeyY', 'Enter')) { netDuelSend(game, { t: 'yes', id: m.id }); game.closeMenu(); }
  else if (hit('KeyN', 'Escape')) { netDuelSend(game, { t: 'no', id: m.id }); game.closeMenu(); }
}
function drawNetDuelAsk(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(40,12,16,0.94)'; rrect(ctx, VW / 2 - 150, 130, 300, 70, 8); ctx.fill(); ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 149.5, 130.5, 299, 69, 8); ctx.stroke();
  text(`${ndName(game, m.from)} challenges you to a duel!`, VW / 2, 150, '#ffe9a8', 10);
  text(`Y: accept · N: decline   (${Math.ceil((NDUEL.ask - m.t) / 1000)}s)`, VW / 2, 178, '#ffb07a', 8);
}
// a move in a duel: the host decides it at once; a guest's goes straight out
function netDuelSend(game, m) { const N = game.net; if (N.role === 'host') netDuelMsg(game, 'h', m); else netApi(N.IN, { dm: [m] }).catch(() => {}); }
// the host's side: challenges, answers, the start
function netDuelMsg(game, from, m) {
  const N = game.net, w = game.world; if (!w) return;
  if (m.t === 'duel') {
    if (N.duel || (N.duelAsk && performance.now() - N.duelAsk.at < NDUEL.ask) || from === m.to) return;
    N.duelAsk = { id: (N.duelSeq = (N.duelSeq || 0) + 1), from, to: m.to, at: performance.now() };
    if (m.to === 'h') game.openMenu(netDuelAskMenu(from, N.duelAsk.id));
    return;
  }
  const A = N.duelAsk; if (!A || A.id !== m.id || from !== A.to) return; N.duelAsk = null;
  if (m.t === 'no') { netDuelNews(game, `${ndName(game, A.to)} turned down the duel`); return; }
  const a = ndActor(game, w, A.from), b = ndActor(game, w, A.to);
  if (!a || !b || a.dead || b.dead || Math.hypot(a.x - b.x, a.y - b.y) > NDUEL.ring * 2) { netDuelNews(game, 'The duel is off: you need to be together'); return; }
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  N.duel = { id: A.id, a: A.from, b: A.to, cx, cy, r: NDUEL.ring, phase: 'count', t: NDUEL.count };
  for (const x of [a, b]) Object.assign(x, { hp: x.maxHp, mp: x.maxMp, duelId: A.id, duelLive: false, driving: null, transcend: 0 });
  netDuelNews(game, `DUEL: ${ndName(game, A.from)} vs ${ndName(game, A.to)}!`);
}
// news for everyone in the room (host toast now; guests through the snapshot)
function netDuelNews(game, str) { const N = game.net; N.duelNews = { id: (N.duelNewsId = (N.duelNewsId || 0) + 1), str }; game.toast(str, '#ffd27a'); }
// each host frame (net.js netHostTick): the countdown, the ring, a forfeit, the end
function netDuelTick(game, w, dt) {
  const N = game.net, D = N.duel; if (!D) { if (N.duelAsk && performance.now() - N.duelAsk.at > NDUEL.ask) N.duelAsk = null; return; }
  const a = ndActor(game, w, D.a), b = ndActor(game, w, D.b);
  if (!a || !b) { netDuelEnd(game, w, a ? D.a : D.b, 'the other left'); return; }
  if (D.phase === 'count') { D.t -= dt; if (D.t <= 0) { D.phase = 'fight'; a.duelLive = b.duelLive = true; } return; }
  for (const [x, pid, other] of [[a, D.a, D.b], [b, D.b, D.a]]) if (Math.hypot(x.x - D.cx, x.y - D.cy) > D.r + NDUEL.out) { netDuelEnd(game, w, other, `${ndName(game, pid)} stepped out of the ring`); return; }
}
// a duelist dropped to 1 HP (combat.js holds them there): the other one wins
function netDuelDown(def) {
  const game = window.GAME, N = game && game.net, D = N && N.duel; if (!D || D.phase !== 'fight' || N.role !== 'host') return;
  const w = game.world, loser = ndActor(game, w, D.a) === def ? D.a : D.b;
  netDuelEnd(game, w, loser === D.a ? D.b : D.a, `${ndName(game, loser)} is down`);
}
function netDuelEnd(game, w, winner, why) {
  const N = game.net, D = N.duel; N.duel = null;
  for (const pid of [D.a, D.b]) { const x = ndActor(game, w, pid); if (x) Object.assign(x, { duelId: null, duelLive: false, hp: x.maxHp, mp: x.maxMp, dead: false, state: 'free' }); }
  netDuelNews(game, `${ndName(game, winner)} WINS THE DUEL! (${why})`);
}
// the ring on the ground (main.js, in world space) and the countdown (screen space), on every screen in the room
function netDuelState(game) { const N = game.net; return N && N.duel; }
function drawNetDuelRing(game, now) {
  const D = netDuelState(game); if (!D) return;
  const pulse = 0.55 + 0.3 * Math.sin(now / 160);
  ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = D.phase === 'fight' ? '#ff6a4a' : '#ffd27a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(D.cx, D.cy, D.r, D.r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = pulse * 0.25; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
function drawNetDuelHud(game, now) {
  const D = netDuelState(game); if (!D) return;
  const title = `${ndName(game, D.a)}  vs  ${ndName(game, D.b)}`; text(title, VW / 2, 52, '#ffd27a', 9);
  if (D.phase === 'count') { const n = Math.ceil(D.t / 1000); headText(n > 0 ? String(n) : 'FIGHT!', VW / 2, VH / 2 - 30, '#ffe9a8', 28); }
}

;
// ==== js/netparty.js ====
'use strict';
// THE PARTY in online co-op (net.js): quick chat, tougher fights for a bigger party, and reviving a friend by hand.
//   QUICK CHAT   , (comma) opens a little wheel of phrases; 1–8 says one (comma or Esc closes it). It never pauses the game.
//                What you say floats over your hero on every screen in the room for a few seconds, and lands in the log.
//   PARTY SIZE   with friends in your room, monsters take less from each blow (as if they had more health) and hit a little
//                harder, and drop more loot; everyone still gets the full EXP and gold for each kill.
//   REVIVE       stand beside a friend who is down and hold Enter: after a moment they are back on their feet at half health,
//                sooner than waiting it out. A ring fills over them while you hold.
// The HOST's game decides all three; guests send their phrase (ch) and their held Enter (rv) in their key messages.
const NPARTY = { show: 3500, keep: 12, hpPer: 0.6, hitPer: 0.15, lootPer: 0.25, reviveR: 28, reviveMs: 1500, reviveHp: 0.5 };
const NCHAT = ['Follow me!', 'Help!', 'Wait!', 'Over here!', 'Nice!', 'Thanks!', 'Go go go!', '*waves*'];

// ---- QUICK CHAT
// each world frame (main.js for the host, net.js for a guest), before anything else reads the keys: the wheel takes 1–8 for itself
function netChatKeys(game) {
  if (!game.net || game.menu || (typeof coopOn === 'function' && coopOn(game))) return false;   // (local co-op's Player 2 has the comma)
  const C = game.netChat = game.netChat || { open: false };
  const toggled = hit('Comma'); if (toggled) { C.open = !C.open; pressed.delete('Comma'); }   // (and on: a phrase or Esc in the same frame still counts)
  if (!C.open) return toggled;
  if (hit('Escape')) { C.open = false; pressed.delete('Escape'); return true; }
  for (let i = 0; i < NCHAT.length; i++) { const k = 'Digit' + (i + 1); if (hit(k)) { pressed.delete(k); C.open = false; netChatSay(game, i); return true; } }
  for (let i = 1; i <= 9; i++) pressed.delete('Digit' + i);   // (no spells or belt items while the wheel is up)
  return false;
}
function netChatSay(game, i) {
  const N = game.net; if (N.role === 'host') netChatHeard(game, 'h', i); else { N.sentAt = performance.now(); netApi(N.IN, { ch: i }).catch(() => {}); }
}
// the host keeps the latest phrases (N.chat, sent in the snapshot)
function netChatHeard(game, pid, i) {
  const N = game.net; if (!((i >= 0 && i < NCHAT.length) || (i >= NEMOTE.base && i < NEMOTE.base + NEMOTE.list.length))) return;   // (a phrase, or an emote: netquest.js)
  N.chat = (N.chat || []).filter(c => performance.now() - c.at < NPARTY.show); N.chatId = (N.chatId || 0) + 1;
  N.chat.push({ id: N.chatId, pid, i, at: performance.now() }); if (N.chat.length > NPARTY.keep) N.chat.shift();
  netChatLog(game, pid, i);
}
const netPidName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : netName(pid === 'h' ? N.host : (N.peers || {})[pid]); };
function netChatLog(game, pid, i) { logAdd(game, i >= NEMOTE.base ? `${netPidName(game, pid)} ${['waves', 'cheers', 'dances'][i - NEMOTE.base]}` : `${netPidName(game, pid)}: ${NCHAT[i]}`, '#cfe4ff'); }
// a guest keeps the phrases from the snapshot (with its own clock for how long each floats) and logs each new one once
function netChatFromSnap(game, s) {
  const N = game.net; N.chatSeen = N.chatSeen || 0; N.chatShown = (N.chatShown || []).filter(c => performance.now() - c.at < NPARTY.show);
  for (const c of s.chat || []) if (c.id > N.chatSeen) { N.chatSeen = c.id; N.chatShown.push({ pid: c.pid, i: c.i, at: performance.now() }); netChatLog(game, c.pid, c.i); }
}
// the wheel (screen space) and the speech bubbles (world space)
function drawNetChatWheel(game, now) {
  const C = game.netChat; if (!C || !C.open || !game.net) return;
  const x = 12, y = VH - 150; ctx.fillStyle = 'rgba(20,13,8,0.88)'; rrect(ctx, x, y, 132, 112, 6); ctx.fill(); ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 131, 111, 6); ctx.stroke();
  text('QUICK CHAT', x + 66, y + 9, '#8fd8ff', 7.5);
  NCHAT.forEach((s, i) => text(`${i + 1}  ${s}`, x + 10, y + 22 + i * 11, '#e8e2cf', 7, 'left'));
}
function netChatActor(game, w, pid) { const N = game.net; if (N.role === 'host') return pid === 'h' ? w.player : netGuestActor(w, pid); return w.actors.find(a => a.netWho === pid); }
// A speech bubble in the game's own style: a dark plate like the nameplates, a rim in the speaker's colour, light letters (the
// game's pixel text carries a dark outline, made for light letters on dark), the speaker's name above, just over their head.
// Drawn on the screen layer (main.js passes the camera) so the letters stay crisp instead of stretched by the world's zoom.
// One bubble per speaker (their latest phrase). Speakers side by side would cover each other, so their bubbles slide apart
// sideways in a row (kept centred on them) and each one's pointer runs down to its own speaker.
const NBUB = { size: 9, h: 17, pad: 7, gap: 4, name: 7, lift: 6 };
function drawNetChatBubbles(game, w, now, cam) {
  const N = game.net, latest = {}; if (!cam) return;
  for (const c of N.role === 'host' ? (N.chat || []) : (N.chatShown || [])) if (performance.now() - c.at < NPARTY.show) latest[c.pid] = c;
  const Zm = w.zoom || ZOOM, sx = x => (x - cam.x) * Zm, sy = y => (y - cam.y) * Zm, B = [];   // (world to screen)
  for (const c of Object.values(latest)) {
    const a = netChatActor(game, w, c.pid); if (!a) continue;
    if (c.i >= NEMOTE.base) { const ex = Math.round(sx(a.x)), ey = Math.round(sy(a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0))) - 20; ctx.save(); ctx.globalAlpha = Math.min(1, (NPARTY.show - (performance.now() - c.at)) / 400); drawNetEmote(c.i, ex, ey, performance.now() - c.at, a.marker || '#ffd27a'); ctx.restore(); continue; }   // (an emote plays over the hero instead: netquest.js)
    const s = NCHAT[c.i], who = netPidName(game, c.pid), tw = Math.round(Math.max(textW(s, NBUB.size) + NBUB.pad * 2, textW(who, NBUB.name) + 8)), cx = Math.round(sx(a.x));
    B.push({ c, a, s, who, tw, cx, x: cx - tw / 2, y: Math.round(sy(a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0)) - NBUB.lift - NBUB.h), col: a.marker || '#ffd27a' });
  }
  B.sort((p, q) => p.cx - q.cx);
  for (let i = 0; i < B.length;) {   // (each run of bubbles that would touch: laid out in a row, centred on its speakers)
    let j = i + 1; while (j < B.length && B[j].x < B[j - 1].x + B[j - 1].tw + NBUB.gap && Math.abs(B[j].y - B[j - 1].y) < NBUB.h + 12) { B[j].x = B[j - 1].x + B[j - 1].tw + NBUB.gap; j++; }
    if (j - i > 1) { const run = B.slice(i, j), want = run.reduce((t, b) => t + b.cx, 0) / run.length, got = (run[0].x + run[run.length - 1].x + run[run.length - 1].tw) / 2; for (const b of run) b.x += want - got; }
    i = j;
  }
  for (const b of B) {
    const age = performance.now() - b.c.at, bx = Math.round(b.x), by = b.y, mid = bx + b.tw / 2;
    ctx.save(); ctx.globalAlpha = Math.min(1, (NPARTY.show - age) / 400);
    const tip = Math.min(Math.max(b.cx, bx + 7), bx + b.tw - 7);
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(tip - 4, by + NBUB.h - 1); ctx.lineTo(tip + 4, by + NBUB.h - 1); ctx.lineTo(b.cx, by + NBUB.h + 6); ctx.fill();   // (the pointer, down to the speaker)
    ctx.fillStyle = 'rgba(24,16,10,0.92)'; rrect(ctx, bx, by, b.tw, NBUB.h, 4); ctx.fill();
    ctx.strokeStyle = b.col; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, b.tw - 1, NBUB.h - 1, 4); ctx.stroke();
    text(b.s, mid, by + NBUB.h / 2, '#fff6dc', NBUB.size);
    text(b.who, mid, by - 5, b.col, NBUB.name);   // (the name: the pixel text's own outline keeps it readable)
    ctx.restore();
  }
}

// ---- WHERE YOUR FRIENDS ARE: a friend off the edge of your screen gets an arrow at the edge, pointing at them, in their colour,
// with their name and how far away they are (in tiles). Screen layer (main.js passes the camera).
function drawNetPartyArrows(game, w, now, cam) {
  const N = game.net, me = w.player; if (!cam || !me) return;
  const others = N.role === 'host' ? netGuestList(game).map(G => netGuestActor(w, G.gid)).filter(Boolean) : w.actors.filter(a => a.kind === 'player' && a !== me && a.netWho);
  for (const a of others) {
    const x = (a.x - cam.x) * (w.zoom || ZOOM), y = (a.y - 14 - cam.y) * (w.zoom || ZOOM), m = 22, top = 34, bot = 104;   // (bot: clear of the skill bar and a boss's health bar)
    if (x > m && x < VW - m && y > top && y < VH - 22) continue;   // (on screen: no arrow)
    const cx = VW / 2, cy = (top + VH - bot) / 2, dx = x - cx, dy = y - cy, k = Math.min((VW / 2 - m) / Math.abs(dx || 1e-6), (dy < 0 ? cy - top : VH - bot - cy) / Math.abs(dy || 1e-6));
    const ex = cx + dx * k, ey = cy + dy * k, ang = Math.atan2(dy, dx), col = N.role === 'host' ? a.marker : (a.netWho === 'h' ? '#ffd27a' : a.marker || '#8fd8ff');
    const name = N.role === 'host' ? a.label : a.netWho === 'h' ? netName(N.host) : (a.label || 'Friend'), tiles = Math.round(Math.hypot(a.x - me.x, a.y - me.y) / T);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.fillStyle = 'rgba(20,13,8,0.85)'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
    const lx = Math.max(40, Math.min(VW - 40, ex - Math.cos(ang) * 22)), ly = Math.max(16, Math.min(VH - 16, ey - Math.sin(ang) * 16));
    text(`${name} · ${tiles}`, lx, ly, col, 6.5);
    if (a.dead && Math.floor(now / 300) % 2) text('DOWN', lx, ly + 8, '#ff9a8a', 6.5);
  }
}

// ---- PARTY SIZE: tougher monsters and more loot with friends in the room (host only: combat.js and world.js ask)
const netPartyGuests = () => { const g = window.GAME; return g && g.net && g.net.role === 'host' ? Object.values(g.net.guests).filter(G => !G.vis).length : 0; };
function netPartyScale(att, def, dmg) {
  const n = netPartyGuests(); if (!n) return dmg;
  if (def.kind === 'monster' && !def.ally && att && att.kind !== 'monster') return Math.max(1, Math.round(dmg / (1 + NPARTY.hpPer * n)));   // (as if it had more health)
  if (att && att.kind === 'monster' && !att.ally && def.kind === 'player') return Math.max(1, Math.round(dmg * (1 + NPARTY.hitPer * n)));
  return dmg;
}
const netPartyLoot = () => 1 + NPARTY.lootPer * netPartyGuests();

// ---- REVIVE: each host frame (net.js netGuestInputs, for every friend who is down): anyone beside them holding Enter fills the ring
function netReviveTick(game, w, a, dt) {
  const N = game.net, helpers = [];
  const p = w.player; if (p && !p.dead && isDown('Enter') && Math.hypot(p.x - a.x, p.y - a.y) < NPARTY.reviveR) helpers.push(p);
  for (const G of Object.values(N.guests)) { if (G.gid === a.netGid || !(G.inp && G.inp.rv)) continue; const h = netGuestActor(w, G.gid); if (h && !h.dead && Math.hypot(h.x - a.x, h.y - a.y) < NPARTY.reviveR) helpers.push(h); }
  a.reviveHold = helpers.length ? (a.reviveHold || 0) + dt * helpers.length : Math.max(0, (a.reviveHold || 0) - dt * 2);
  if (a.reviveHold < NPARTY.reviveMs) return false;
  a.reviveHold = 0; Object.assign(a, { dead: false, dying: false, hp: Math.round(a.maxHp * NPARTY.reviveHp), mp: Math.round(a.maxMp * NPARTY.reviveHp), state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true);
  game.toast(`${a.label} is back on their feet, thanks to ${helpers.map(h => h === p ? netName(game.profile) : h.label).join(' and ')}!`, a.marker);
  return true;
}
// a guest is down nearby: Enter is for reviving, not talking (net.js asks before talk)
function netNearDowned(game, w) { const p = w.player; return !!p && w.actors.some(a => a !== p && a.kind === 'player' && a.dead && Math.hypot(a.x - p.x, a.y - p.y) < NPARTY.reviveR); }
// the ring over a fallen friend, and the prompt for whoever stands beside them (world space, every screen)
function drawNetRevive(game, w, now) {
  const me = w.player;
  for (const a of w.actors) {
    if (a.kind !== 'player' || !a.dead || a === me) continue;
    const y = a.y - 40, k = Math.min(1, (a.reviveHold || 0) / NPARTY.reviveMs);
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(a.x, y, 7, 0, Math.PI * 2); ctx.stroke();
    if (k > 0) { ctx.strokeStyle = '#8fffd0'; ctx.beginPath(); ctx.arc(a.x, y, 7, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    if (me && Math.hypot(me.x - a.x, me.y - a.y) < NPARTY.reviveR) text('Hold Enter to revive', a.x, y - 14, '#8fffd0', 7);
  }
}

;
// ==== js/netboss.js ====
'use strict';
// PARTY BOSS HUNTS in online co-op (net.js): while at least one friend is with the host out in the Wilds (not in town, not down a
// hole), a PARTY BOSS turns up every couple of minutes not far from the group: the region's toughest kind, a rank above the
// region, twice as big, with the wild bosses' fighting kit and health for the whole party. It never appears for someone alone.
// Beaten, it leaves a REWARD CHEST for everyone: each player (host and every friend there) gets their own card of the boss's
// kind, a piece of gear for their own class and gold, in their own save (a guest's share is a numbered reward, 'partyChest').
// If the party walks away from it for half a minute it slips off. The HOST's game runs it all.
const NBOSS = { first: 60000, every: 120000, near: 170, far: 1100, lose: 30000, hpBase: 10, hpPer: 6, gold: 400 };
function netBossTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host' || !w || !w.overworld || w.interior) return;
  const p = w.player, here = netGuestList(game).filter(G => { const a = netGuestActor(w, G.gid); return a && !a.dead; });
  let B = N.pboss && w.actors.includes(N.pboss) ? N.pboss : null;
  if (B && B.dead) { if (!B.netPaid) netBossPaid(game, w, B); N.pboss = null; N.pbT = NBOSS.every; return; }
  if (B) {   // the party walked off: it slips away
    const heroes = [p, ...here.map(G => netGuestActor(w, G.gid))], close = heroes.some(h => h && Math.hypot(h.x - B.x, h.y - B.y) < NBOSS.far);
    B.netLost = close ? 0 : (B.netLost || 0) + dt;
    if (B.netLost > NBOSS.lose) { B.remove = true; N.pboss = null; N.pbT = NBOSS.every; netDuelNews(game, `The party boss ${B.label} slipped away`); }
    return;
  }
  if (!here.length || !p || p.dead || inTown(p.x)) return;
  const R = REGIONS[regionIndexAt(p.x)]; if (!R || R.zone < 0) return;
  N.pbT = (N.pbT == null ? NBOSS.first : N.pbT) - dt; if (N.pbT > 0) return;
  N.pbT = NBOSS.every; netBossSpawn(game, w, R, here.length + 1);
}
function netBossSpawn(game, w, R, players) {
  const N = game.net, p = w.player, Z = ZONES[R.zone], pool = Z.mobs.filter(id => D.monsters[id] && SPECIES[id]); if (!pool.length) return;
  const sp = pool.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], rank = Math.min(9, Z.ranks[1] + 1);
  const side = Math.random() < 0.5 ? -1 : 1, q = findOpen(w, p.x + side * NBOSS.near, p.y + rand(-30, 30));
  const m = makeMonster(sp, rank, q.x, q.y);
  Object.assign(m, { boss: true, partyBoss: true, scale: 2, heavy: true, smart: true, home: { x: q.x, y: q.y }, region: regionIndexAt(q.x) }); giveWildKit(m);
  m.label = `Party Boss · ${SPECIES[sp].name}`;
  m.maxHp = m.hp = Math.round(m.maxHp * (NBOSS.hpBase + NBOSS.hpPer * players)); m.atk *= 1.5; m.def += rank * 2;
  w.actors.push(m); N.pboss = m;
  w.rings.push({ x: m.x, y: m.y, r: 60, t: 0, col: '#ffb84a' }); w.shake = Math.max(w.shake || 0, 6);
  netDuelNews(game, `A PARTY BOSS appears: ${SPECIES[sp].name}! Beat it together for a chest each`);
}
// the reward chest: one share for everyone who was there
function netBossPaid(game, w, B) {
  const N = game.net; B.netPaid = true;
  const chest = makeMapObject([3, 0, Math.round(B.x), Math.round(B.y)]); if (chest) { w.objects.push(chest); w._grid = null; openChest(w, chest); }
  const share = { sp: B.sp, tier: B.tier, gold: NBOSS.gold * (B.tier + 1), name: SPECIES[B.sp].name };
  netPartyChest(game, share);   // the host's own share
  for (const G of netGuestList(game)) if (netGuestActor(w, G.gid)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyChest', v: share }); }
  netDuelNews(game, `PARTY BOSS DEFEATED: ${share.name}! A reward chest for everyone`);
  netPqEvent(game, 'pboss');   // (a party contract, netquest.js)
}
// one player's share of the chest, on their own save (the host's at once; a guest's when it arrives)
function netPartyChest(game, S) {
  const pr = game.profile, rp = game.refreshPlayer;
  game.pickup({ kind: 'card', item: makeCard(S.sp, S.tier), force: true });
  game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), S.tier, pr.cls) });
  pr.gold = (pr.gold || 0) + S.gold; bumpStat('partyBosses');
  game.toast(`Party chest: a ${RANKS[S.tier]} card, gear and ${S.gold} G`, '#ffd23f'); logAdd(game, `Party boss ${S.name} beaten`, '#ffd23f');
  game.save(); if (rp) game.refreshPlayer = rp;
}

;
// ==== js/netquest.js ====
'use strict';
// PARTY QUESTS, SPECTATING AND EMOTES in online co-op (net.js).
//   PARTY QUESTS  whenever friends are in the room, three shared contracts are up for the whole party ("Together, defeat 20
//                 monsters", "Beat a party boss", ...). Anyone's kill or chest counts. A finished one pays every player there in
//                 their own save (gold, Summon Coins, a quarter of a level's EXP; a guest's share is the numbered reward
//                 'partyQuest') and a fresh one takes its place. Everyone sees a small PARTY tracker. The host keeps them (N.pq).
//   SPECTATE      a guest who is down watches a friend instead of their own fallen hero; ← → switches whom.
//   EMOTES        . (period) opens a wheel: 1 Wave, 2 Cheer, 3 Dance. A little animated pixel glyph plays over your hero on every
//                 screen (sent like quick chat: an emote is a chat entry numbered from NEMOTE.base).
const NPQ = { gold: 700, coins: 2, exp: 0.25, keep: 3 };
const NPQ_KINDS = [
  { kind: 'kill', need: 20, text: n => `Defeat ${n} monsters` },   // (short: they fit the tracker)
  { kind: 'elite', need: 8, text: n => `Defeat ${n} rank D+` },
  { kind: 'pboss', need: 1, text: () => 'Beat a party boss' },
  { kind: 'chest', need: 2, text: n => `Open ${n} chests` },
  { kind: 'mini', need: 1, text: () => 'Beat a mini boss' },
];
// the host's contracts: three different ones, refilled as they finish
function netPqFill(N) {
  N.pq = N.pq || []; if (N.visit) return;
  while (N.pq.length < NPQ.keep) {
    const free = NPQ_KINDS.filter(K => !N.pq.some(q => q.kind === K.kind)), K = pick(free.length ? free : NPQ_KINDS);
    N.pq.push({ id: (N.pqSeq = (N.pqSeq || 0) + 1), kind: K.kind, need: K.need, have: 0, text: K.text(K.need) });
  }
}
// something happened in the host's world with friends there (world.js kills, props.js chests, netboss.js)
function netPqEvent(game, kind, info = {}) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !w || !netGuestList(game).some(G => netGuestActor(w, G.gid))) return;
  netPqFill(N);
  for (const q of N.pq) {
    const hit = q.kind === kind || (q.kind === 'elite' && kind === 'kill' && (info.tier || 0) >= 2) || (q.kind === 'mini' && kind === 'kill' && info.mini);
    if (!hit || q.have >= q.need) continue;
    q.have++; if (q.have < q.need) continue;
    const share = { text: q.text, gold: NPQ.gold, coins: NPQ.coins, exp: NPQ.exp };   // done: everyone there is paid
    netPqPaid(game, share);
    for (const G of netGuestList(game)) if (netGuestActor(w, G.gid)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyQuest', v: share }); }
  }
  const before = N.pq.length; N.pq = N.pq.filter(q => q.have < q.need); if (N.pq.length < before) netPqFill(N);
}
// one player's pay for a finished party quest, on their own save (a guest's EXP goes through their own level-up)
function netPqPaid(game, S) {
  const pr = game.profile; pr.gold = (pr.gold || 0) + S.gold; pr.coins = (pr.coins || 0) + S.coins;
  const exp = Math.round(expNeed(pr.lv || 1) * S.exp);
  if (game.net && game.net.role === 'guest') netGainExp(game, exp); else game.gainExp(exp);
  game.toast(`PARTY QUEST DONE: ${S.text}! +${S.gold} G, +${S.coins} coins, +${exp} EXP`, '#8fffd0'); logAdd(game, `Party quest done: ${S.text}`, '#8fffd0');
  bumpStat('partyQuests'); game.save();
}
// the tracker: under the party's small bars on the right
function drawNetPq(game, w, now) {
  const N = game.net; if (!N) return;
  const list = N.role === 'host' ? (netGuestList(game).length ? N.pq || [] : []) : N.pqShown || []; if (!list.length) return;
  const bars = N.role === 'host' ? Math.max(0, netGuestList(game).length - 1) : w.actors.filter(a => a.kind === 'player' && a !== w.player && a.netWho && a.netWho !== 'h').length;
  const W = N.visit || game.visGuest ? 134 : 106, x = VW - 6 - W, y0 = 84 + bars * 16 + 4;
  ctx.fillStyle = 'rgba(20,13,8,0.78)'; rrect(ctx, x, y0, W, 12 + list.length * 11, 3); ctx.fill();
  text(N.visit || game.visGuest ? 'TOGETHER' : 'PARTY QUESTS', x + W / 2, y0 + 6, '#8fffd0', 6.5);
  list.forEach((q, i) => { const y = y0 + 16 + i * 11, done = q.have >= q.need; text(q.text.length > 26 ? q.text.slice(0, 25) + '…' : q.text, x + 4, y, done ? '#8fffd0' : '#e8e2cf', 5.8, 'left'); text(`${q.have}/${q.need}`, x + W - 4, y, '#ffd27a', 5.8, 'right'); });
}

// ---- SPECTATE: a downed guest's camera follows a living friend (main.js asks for the target)
function netSpectateTarget(game, w) {
  const N = game.net, me = w.player; if (!N || N.role !== 'guest' || !me || !me.dead) return null;
  const alive = w.actors.filter(a => a.kind === 'player' && a !== me && !a.dead && a.netWho); if (!alive.length) return null;
  N.specIdx = ((N.specIdx || 0) % alive.length + alive.length) % alive.length; return alive[N.specIdx];
}
function netSpectateKeys(game, w) {   // (net.js netGuestFrame, while down)
  const N = game.net; if (!w.player || !w.player.dead) return;
  if (hit('ArrowRight', 'KeyD')) N.specIdx = (N.specIdx || 0) + 1; if (hit('ArrowLeft', 'KeyA')) N.specIdx = (N.specIdx || 0) - 1;
}
function drawNetSpectate(game, w) {
  const t = netSpectateTarget(game, w); if (!t) return;
  const name = t.netWho === 'h' ? netName(game.net.host) : t.label || 'Friend';
  text(`Watching ${name} · ← → switch`, VW / 2, 134, '#cfe4ff', 8);
}

// ---- EMOTES: . opens the wheel; 1–3 plays one (an emote rides the quick-chat path as entry NEMOTE.base + n)
const NEMOTE = { base: 100, list: ['Wave', 'Cheer', 'Dance'] };
function netEmoteKeys(game) {
  if (!game.net || game.menu || (typeof coopOn === 'function' && coopOn(game))) return false;
  const E = game.netEmote = game.netEmote || { open: false }, C = game.netChat;
  const toggled = hit('Period'); if (toggled) { E.open = !E.open; pressed.delete('Period'); if (E.open && C) C.open = false; }
  if (!E.open) return toggled;
  if (hit('Escape')) { E.open = false; pressed.delete('Escape'); return true; }
  for (let i = 0; i < NEMOTE.list.length; i++) { const k = 'Digit' + (i + 1); if (hit(k)) { pressed.delete(k); E.open = false; netChatSay(game, NEMOTE.base + i); return true; } }
  for (let i = 1; i <= 9; i++) pressed.delete('Digit' + i);
  return false;
}
function drawNetEmoteWheel(game) {
  const E = game.netEmote; if (!E || !E.open || !game.net) return;
  const x = 12, y = VH - 104; ctx.fillStyle = 'rgba(20,13,8,0.88)'; rrect(ctx, x, y, 100, 52, 6); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 99, 51, 6); ctx.stroke();
  text('EMOTES', x + 50, y + 9, '#ffd27a', 7.5);
  NEMOTE.list.forEach((s, i) => text(`${i + 1}  ${s}`, x + 10, y + 22 + i * 10, '#e8e2cf', 7, 'left'));
}
// the little animation over the hero (screen layer: netparty.js draws an emote entry with this instead of a speech bubble)
function drawNetEmote(i, cx, by, age, col) {
  const t = age / 1000, k = i - NEMOTE.base;
  ctx.fillStyle = 'rgba(24,16,10,0.88)'; rrect(ctx, cx - 18, by - 6, 36, 22, 5); ctx.fill();   // (a small dark plate, like the speech bubbles, so it reads on any ground)
  ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, cx - 17.5, by - 5.5, 35, 21, 5); ctx.stroke();
  if (k === 0) {   // Wave: a little figure waving its arm, side to side
    text(Math.floor(t * 4) % 2 ? 'o/' : '\\o', cx, by + 6, col, 12);
  } else if (k === 1) {   // Cheer: arms up, hopping, sparks around it
    const hop = Math.abs(Math.sin(t * 9)) * 6; text('\\o/', cx, by + 6 - hop, col, 12);
    for (let s = 0; s < 3; s++) { const a = t * 4 + s * 2.1; text('✦', cx + Math.cos(a) * 16, by + 2 + Math.sin(a) * 7 - hop, '#ffe9a8', 7); }
  } else {   // Dance: swaying, with notes rising
    const sway = Math.sin(t * 7) * 5; text(Math.floor(t * 3) % 2 ? '~o~' : '\\o/', cx + sway, by + 6, col, 11);
    for (let s = 0; s < 2; s++) { const u = (t * 0.9 + s * 0.5) % 1; text(s ? '♫' : '♪', cx + (s ? 12 : -12) + Math.sin(u * 6) * 3, by - u * 16, '#cfe4ff', 8); }
  }
}

;
// ==== js/netfarm.js ====
'use strict';
// THE SHARED FARM AND HOME VISITS in online co-op (net.js).
//   FARM HELP    a friend in the host's town presses Enter on one of the host's plots or farm animals: the HOST's game does the
//                work on the host's own save, as if the host had pressed it there. Rough ground is tilled; tilled soil (and the empty tilled plots beside it in the row) is planted
//                with the host's most plentiful seed (no menu); a growing crop is watered (a helper brings their own can, so the host's
//                stays full); a ripe one is harvested into the host's bag; a hungry animal is fed from the host's crops, a ready one
//                collected. Everyone hears what was done.
//   THE FARM     each friend sees the host's fields (drawFarm with the host's save), not their own.
//   HOME VISITS  inside the host's home a friend's Enter on the storage chest or the stove opens THEIR OWN storage and kitchen.
const NFARM = { reach: 26 };
// the guest's Enter (net.js netGuestTalk): true when it was meant for the farm or the home
function netFarmTalk(game, w) {
  const N = game.net, p = w.player;
  if (w.home) {   // the host's home: its chest and stove serve the friend's own save
    let f = null, bd = 24; for (const o of w.homeFeats || []) if (o.kind === 'chest' || o.kind === 'stove') { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; f = o; } }
    if (!f) return false;
    game.openMenu(f.kind === 'chest' ? storageMenu() : kitchenMenu()); return true;
  }
  if (w.dimFarm && dimGodNear(w)) { dimGodOpen(game); return true; }   // (the Dimensional Farm's goddess, on the friend's own save too)
  if (nearCamp(w, 'fire')) { game.openMenu(campfireMenu()); return true; }   // the town's campfire and pantry, on the friend's own save (a roast is shared: netplay.js)
  if (nearCamp(w, 'chest')) { game.openMenu(pantryMenu()); return true; }
  if ((!w.dimFarm && (!w.overworld || w.interior || !inTown(p.x))) || nearPlot(w) < 0) return false;
  N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack, fm: 1 }).catch(() => {}); return true;
}
// a yard animal ask (after the town folk had nothing to say): the host checks for one by the friend
function netFarmAnimal(game, w) {
  const N = game.net; if (!w.overworld || w.interior || !inTown(w.player.x)) return false;
  N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack, fm: 1 }).catch(() => {}); return true;
}
// the host's game: friend gid pressed Enter on the farm
function netFarmHelp(game, gid) {
  const N = game.net, w = game.world, a = w && netGuestActor(w, gid); if (!a || a.dead || (!w.dimFarm && (!w.overworld || w.interior || !inTown(a.x)))) return;
  const pr = game.profile, F = farmer(pr), who = N.guests[gid] ? netName(N.guests[gid].prof) : 'A friend', said = [], toast = game.toast, me = w.player, near = w.yardNear;
  game.toast = (s, c) => said.push(s);   // (what was done is told to everyone, with the friend's name)
  w.player = a;
  try {
    const i = nearPlot(w);
    if (i >= 0) {
      const P = farmOf(pr)[i];
      if (P && P.tilled && !P.crop && !plotLocked(pr, i) && plotOpen(pr, i)) netFarmPlant(game, i);
      else { const can = F.water; F.water = Math.max(1, can); plotInteract(game, i); F.water = can; if (game.menu && game.menu.type === 'plant') game.closeMenu(); }
    } else {
      let A = null, bd = YARD.reach; for (const B of w.animals || []) { if (!B.farm || !B.yardKey) continue; const d = Math.hypot(B.x - a.x, B.y - a.y); if (d < bd) { bd = d; A = B; } }
      if (A) { w.yardNear = A; yardTend(game, w); }
    }
  } catch (e) { console.warn('co-op farm', e); }
  finally { w.player = me; w.yardNear = near; game.toast = toast; }
  if (!said.length) return;
  N.hostT = 0;   // (the host's save goes out with the next snapshot, so the friend sees the field change at once)
  netDuelNews(game, `${who}: ${(said.find(s => /^Harvested/.test(s)) || said[said.length - 1]).replace(/ · can \d+\/\d+/, '')}`);   // (a harvest line wins over a Prize Crop or level message after it: farmrow.js)   // (the host's can is untouched)
}
// tilled soil and a friend's Enter: the host's most plentiful seed goes in (updatePlant without its menu)
function netFarmPlant(game, i) {
  const pr = game.profile, seeds = seedIds(pr).sort((x, y) => itemCount(pr, y) - itemCount(pr, x)), id = seeds[0];
  if (!id) { game.toast('No seeds in the host’s bag: the Grocer sells them', '#ffd27a'); return; }
  if (typeof plantRow === 'function') { plantRow(game, i, id); return; }   // (the whole row, like R in the host's seed list: home.js)
  addItem(pr, id, -1);
  const fresh = farmOf(pr)[i] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; fertilize(pr, fresh);
  farmXp(game, 2); game.save();
  const c = plotCentre(i); game.world.rings.push({ x: c.x, y: c.y, r: 16, t: 0, col: '#8fffb0' });
  game.toast(`Planted ${ITEMS[ITEMS[id].crop].name} on the host’s farm`, '#8fffb0');
}
// a friend's screen shows the host's fields and yard (the host's save in place of their own while it is drawn)
{
  const withHost = (fn, args) => { const N = window.GAME && GAME.net, mine = GAME.profile; if (!N || N.role !== 'guest' || !N.host) return fn(...args); GAME.profile = N.host; try { return fn(...args); } finally { GAME.profile = mine; } };
  const df = drawFarm; drawFarm = (...args) => withHost(df, args);
}

;
// ==== js/netdungeon.js ====
'use strict';
// CO-OP DUNGEON RUNS AND THE TOWER CLIMB in online co-op (net.js). Friends already follow the host down black holes, into Survival
// Rifts, raids and the Abyss Tower, and see the same timer and floor banner. This makes them real party runs:
//   SHARES     a rift survived, a raid beaten or a tower floor cleared pays every friend there in their own save, as if they had
//              run it alone (a numbered reward, 'dungeon'): the rift's rare card, gear for their own class and EXP; the raid's haul
//              by their own raid record (the full haul once a day); a tower floor's coins (and a card on boss floors) the first
//              time THEY clear it, so a friend climbs their own best with you.
//   HARDER     a bigger party meets more: the rift sends extra monsters, and each tower floor holds half as many again per friend
//              (boss floors keep their one Warden, who is tougher through the party's health scaling, netparty.js).
//   BREATHERS  between tower floors every friend heals too, like the host.
const NDUN = { riftMore: 0.5, towerMore: 0.5, towerCap: 2 };
const netDunHere = game => { const w = game.world; return netGuestList(game).filter(G => { const a = netGuestActor(w, G.gid); return a; }); };
function netDungeonShare(game, v) {
  if (netDunHere(game).length) bumpStat('coopRuns');   // (a party stat: netsocial.js)
  for (const G of netDunHere(game)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'dungeon', v }); }
}
// one friend's share, on their own save (net.js netRewards)
function netDungeonPaid(game, v) {
  const pr = game.profile, Z = ZONES[v.zone] || ZONES[0], pool = Z.mobs.filter(id => D.monsters[id]);
  if (v.kind === 'rift') {
    const rank = Math.min(9, Z.ranks[1] + 1);
    game.pickup({ kind: 'card', item: rwCard(pool, rank) }); game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rank, pr.cls) });
    if (Math.random() < 0.3) { pr.coins = (pr.coins || 0) + 1; }
    netGainExp(game, killExp(Z.ranks[1]) * (10 + v.kills)); questEvent(game, 'rift');
    game.toast(`RIFT SURVIVED TOGETHER! ${v.kills} kills: a rare card and gear are yours`, '#ffd23f'); logAdd(game, 'Survival Rift cleared with friends', '#ffd23f');
  } else if (v.kind === 'tower') {
    const T2 = towerOf(pr), f = v.floor;
    if (f <= towerTop(pr)) { game.toast(`Floor ${f} cleared together (your best is ${towerTop(pr)})`, TOWER.col); return; }
    T2.best = Math.max(T2.best || 0, f); abSeasonUp(game, f); const coins = 1 + Math.floor(f / TOWER.boss); pr.coins = (pr.coins || 0) + coins; seasonGain(game, TOWER.seasonPts);
    if (towerBoss(f)) { const sh = AB.first * abMul(f); abGain(game, sh); game.toast(`FLOOR ${f} CLEARED · your new best · +${coins} coins and ${fmtN(sh)} shards`, '#ffd23f'); }
    else game.toast(`Floor ${f} cleared · your new best · +${coins} coin${coins > 1 ? 's' : ''}`, TOWER.col);
    logAdd(game, `Abyss Tower: Floor ${f} with friends`, TOWER.col);
  } else if (v.kind === 'raid') {
    const R = raidOf(v.id); if (!R) return;
    const S = raidState(pr), s = S[R.id] || (S[R.id] = { clears: 0 }), first = !s.clears, today = dayNo(), full = s.day !== today;
    s.clears++; s.best = s.best ? Math.min(s.best, v.ms) : v.ms; if (full) s.day = today;
    const k = full ? 1 : RAID.again, i = RAIDS.indexOf(R), gold = Math.round(RAID.gold * (1 + i * 0.5) * k);
    pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + Math.round(RAID.coins * k);
    if (full) {
      const tier = first || Math.random() < RAID.sssPlus ? 9 : 8, got = first ? makeCard(R.sp, tier) : rwCard(null, tier);
      game.pickup({ kind: 'card', item: got, force: true });
      for (let n = 0; n < 2; n++) game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 8, pr.cls) });
      game.toast(`${R.name} FALLS! Your share: ${first ? 'its card' : cardName(got)} (${RANKS[tier]}), two SSS pieces and ${gold.toLocaleString('en-US')} G`, '#ffd23f');
    } else game.toast(`${R.name} falls again: ${gold.toLocaleString('en-US')} G (your full haul returns tomorrow)`, '#ffd23f');
    netGainExp(game, killExp(9) * 40); logAdd(game, `Raid: ${R.name} beaten with friends`, '#ffd23f');
  }
  bumpStat('coopRuns'); game.net.profDirty = true;
}
// the host's side: each run's pay also goes to the friends there, and the runs grow with the party
{
  const rr = riftReward, tc = towerCleared, rd = raidReward, tf = towerFloor, rs = riftSpawn;
  riftReward = (game, w) => { rr(game, w); netDungeonShare(game, { kind: 'rift', zone: w.rift.zone, kills: w.rift.kills }); };
  raidReward = (game, w, R) => { rd(game, w, R); netDungeonShare(game, { kind: 'raid', id: R.id, ms: Math.round(performance.now() - w.rift.start) }); };
  towerCleared = (game, w) => {
    tc(game, w);
    for (const G of netDunHere(game)) { const a = netGuestActor(w, G.gid); if (a && !a.dead) { a.hp = Math.min(a.maxHp, a.hp + a.maxHp * TOWER.heal); a.mp = Math.min(a.maxMp, a.mp + a.maxMp * TOWER.heal); } }
    netDungeonShare(game, { kind: 'tower', floor: w.rift.floor, zone: w.rift.zone });
  };
  towerFloor = (game, w) => {
    tf(game, w); const n = netPartyGuests(), Rf = w.rift;
    if (n && !towerBoss(Rf.floor)) Rf.left = Math.min(TOWER.maxMon * NDUN.towerCap, Math.round(Rf.left * (1 + NDUN.towerMore * n)));
  };
  riftSpawn = w => { rs(w); const n = netPartyGuests(); if (n && Math.random() < NDUN.riftMore * n) rs(w); };
}

;
// ==== js/netpets.js ====
'use strict';
// GUEST PETS AND PARTNERS in online co-op (net.js): each friend's own hound, wolf, drake and hero partner come along into the
// host's world and fight beside THEIR hero (built from the friend's save, with its stats, card and level). The host's game runs
// them like its own (a.netOf = the friend's id). They never touch the host's companions or either save: if one falls it only rests
// and comes back to its friend after a while (a hero partner's fall is never for good here).
const NPET = { check: 1000, rest: 20000 };
const netPetsOf = (w, gid) => w.actors.filter(a => a.netOf === gid && !a.remove);
// the host's world frame (net.js netHostTick): bring each friend's companions, and drop any whose friend is not here
function netPetsTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host' || !w || !netShareable(w) || game.scene === 'arena') return;
  if ((N.petT = (N.petT || 0) - dt) > 0) return; N.petT = NPET.check;
  const now = performance.now(); N.petRest = N.petRest || {};
  w.actors = w.actors.filter(a => !a.netOf || (a.owner && w.actors.includes(a.owner) && !a.owner.remove && N.guests[a.netOf]));
  for (const G of netGuestList(game)) {
    const ga = netGuestActor(w, G.gid); if (!ga || ga.dead) continue;
    netPetsSpawn(game, w, G, ga, ['pet', 'wolf', 'drake', 'hero'].filter(k => (N.petRest[G.gid + ':' + k] || 0) > now));   // (one that fell rests; the others still come)
  }
}
// spawn what the friend has and is not already out (spawnDog and spawnPartner read the friend's save for that moment)
function netPetsSpawn(game, w, G, ga, resting = []) {
  const mine = game.profile, all = w.actors, had = new Set(netPetsOf(w, G.gid).map(a => a.netPartner ? 'hero' : a.petKind || 'pet').concat(resting));
  if (['pet', 'wolf', 'drake', 'hero'].every(k => had.has(k) || (k === 'hero' ? !(G.prof.partner && !G.prof.partner.dead) : !G.prof[k] || G.prof[k].dead))) return;
  w.actors = all.filter(a => !a.heroPartner);   // (spawnPartner looks for any partner already out: the host's must not count)
  let made = [];
  game.profile = G.prof;
  try { spawnDog(w, ga); made = w.actors.filter(a => !all.includes(a)); }
  catch (e) { console.warn('co-op pets', e); }
  finally { game.profile = mine; w.actors = all.concat(made); }
  for (const a of made) {
    const k = a.heroPartner ? 'hero' : a.petKind || 'pet';
    if (had.has(k)) { a.remove = true; continue; }
    a.netOf = G.gid;
    if (a.heroPartner) { a.heroPartner = false; a.netPartner = G.prof.partner.id; a.netPaint = G.prof.partner.paint; a.label = G.prof.partner.name; }   // (netPaint: their colours, relayed on, partnerstyle.js)   // (not the host's partner: none of its record or its fall)
  }
  w.actors = w.actors.filter(a => !a.remove);
}
// one of them fell in the host's world (combat.js kill): it rests, then comes back
function netPetDown(world, a) {
  setAnim(a, 'die'); a.remove = true; const N = window.GAME && GAME.net;
  floatText(world, a.x, a.y - 30, `${a.label || 'A friend’s partner'} needs a rest`, '#ff9a8a', 8);
  if (N && N.role === 'host') { N.petRest = N.petRest || {}; N.petRest[a.netOf + ':' + (a.netPartner ? 'hero' : a.petKind || 'pet')] = performance.now() + NPET.rest; }
}
// over its head: its name (for a partner) and its health
function drawNetPetBars(a, y) {
  const top = y - (a.h || 26) * (a.scale || 1) - 5, w = 22, f = Math.max(0, a.hp / a.maxHp);
  if (a.label) text(a.label, a.x, top - 7, a.owner && a.owner.marker || '#8fd8ff', 6.5);
  drawMiniCapsule(a.x, top - 3, w + 2, f);   // (the companions' capsule: world.js)
}

;
// ==== js/netplay.js ====
'use strict';
// FRIENDS START RUNS, FISHING AND COOKING TOGETHER, AND LOOT ROLLS in online co-op (net.js).
//   RUNS        a friend can open the Abyss Tower (U) or the Raid Herald's list themselves. Choosing one asks the host ("Lady
//               Mirabel wants to climb the Abyss Tower from Floor 6. Go in together?"); on Y the whole party goes in.
//   FISHING     anyone fishing while a friend fishes too gets a party bonus on each catch: a quarter more gold per friend and an
//               extra fish. A small "Fishing" plate shows over everyone at it.
//   FEAST       whoever roasts something at a campfire shares it: every other player by that fire gets the same snack buff in
//               their own save. Friends use the town campfires and pantries like their own (netfarm.js opens them).
//   LOOT ROLLS  a rare card or piece of gear (rank A and up) that falls with friends near goes up for a roll instead of to whoever
//               is closest: K NEED, ; PASS (L is block), ten seconds. The highest roll among NEED wins; if everyone passes, the nearest keeps it.
const NPLAY = { askMs: 20000, fishGold: 0.25, feastR: 90, rollTier: 5, rollR: 260, rollMs: 10000 };
const npName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : pid === 'h' ? netName(N.host) : netName((N.peers || {})[pid]); };
const npMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
// a message to the host (straight in when you are the host)
function netPlaySend(game, m) { const N = game.net; if (N.role === 'host') netPlayMsg(game, 'h', m); else { N.sentAt = performance.now(); netApi(N.IN, { cx: m }).catch(() => {}); } }
function netPlayMsg(game, from, m) {   // (net.js in-poll: a guest's i.cx)
  const N = game.net; if (!m || !m.t) return;
  if (m.t === 'run') netRunAsked(game, from, m);
  else if (m.t === 'fish') { N.fishers = N.fishers || {}; if (m.on) N.fishers[from] = true; else delete N.fishers[from]; }
  else if (m.t === 'feast') netFeast(game, from, m.id);
  else if (m.t === 'rv') { const R = N.roll; if (R && R.id === m.id && R.who.includes(from)) R.votes[from] = !!m.need; }
}
// each host world frame (net.js netHostTick)
function netPlayTick(game, w, dt) {
  const N = game.net, now = performance.now();
  if (N.runAsk && now - N.runAsk.at > NPLAY.askMs) { netDuelNews(game, `${npName(game, N.runAsk.from)}'s run request ran out`); N.runAsk = null; }
  if (N.runAsk && !N.runAsk.open && !game.menu) { N.runAsk.open = true; game.openMenu({ type: 'nrunask', t: 0 }); }
  if (N.fishers) for (const k of Object.keys(N.fishers)) if (k === 'h' ? !(game.menu && game.menu.type === 'tlfish') : !N.guests[k]) delete N.fishers[k];   // (the host's world runs only when no window is up: not fishing)
  netRollTick(game, w);
  netFriendTitles(game, dt);   // (netsocial.js)
}

// ---- RUNS: a friend's choice in the tower or raid list goes to the host as a request
const netRunName = m => m.k === 'home' ? `a visit to ${m.who || 'a friend'}'s home` : m.k === 'tower' ? `the Abyss Tower from Floor ${m.f}` : `the raid on ${(raidOf(m.id) || { name: 'a raid boss' }).name}`;
{
  const et = enterTower, er = enterRaid, guest = game => game.net && game.net.role === 'guest';
  enterTower = (game, f, ...more) => { if (!guest(game)) return et(game, f, ...more); netPlaySend(game, { t: 'run', k: 'tower', f }); game.toast(`Asked the host to start ${netRunName({ k: 'tower', f })}`, '#8fd8ff'); };
  enterRaid = (game, R) => { if (!guest(game)) return er(game, R); netPlaySend(game, { t: 'run', k: 'raid', id: R.id }); game.toast(`Asked the host to start ${netRunName({ k: 'raid', id: R.id })}`, '#8fd8ff'); };
}
function netRunAsked(game, from, m) {
  const N = game.net, w = game.world;
  if (!w || !w.overworld || w.interior || w.cave || w.rift || N.runAsk) { netDuelNews(game, `${npName(game, from)} wants to start ${netRunName(m)}, but the host can't go right now`); return; }
  N.runAsk = { from, k: m.k, f: m.f, id: m.id, who: npName(game, from), at: performance.now() };
  netDuelNews(game, m.k === 'home' ? `${npName(game, from)} invites the party into their home` : `${npName(game, from)} wants to start ${netRunName(m)}`);
}
function updateNetRunAsk(game, m, dt) {
  const N = game.net, A = N && N.runAsk; m.t += dt; if (!A) { game.closeMenu(); return; }
  if (hit('KeyY', 'Enter')) {
    game.closeMenu(); N.runAsk = null; netDuelNews(game, `The party goes into ${netRunName(A)}!`);
    if (A.k === 'home') netEnterFriendHome(game, A.from);   // (netsocial.js)
    else if (A.k === 'tower') enterTower(game, Math.max(1, A.f | 0)); else { const R = raidOf(A.id); if (R) enterRaid(game, R); }
  } else if (hit('KeyN', 'Escape')) { game.closeMenu(); N.runAsk = null; netDuelNews(game, `The host turned down ${netRunName(A)} for now`); }
}
function drawNetRunAsk(game, m, now) {
  const A = game.net && game.net.runAsk; if (!A) return;
  ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(40,26,17,0.94)'; rrect(ctx, VW / 2 - 170, 130, 340, 74, 8); ctx.fill(); ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 169.5, 130.5, 339, 73, 8); ctx.stroke();
  text(A.k === 'home' ? `${npName(game, A.from)} invites you to` : `${npName(game, A.from)} wants to start`, VW / 2, 148, '#e8e2cf', 9);
  text(netRunName(A), VW / 2, 163, '#ffe9a8', 10);
  text(`Y: go in together · N: not now   (${Math.max(0, Math.ceil((NPLAY.askMs - (performance.now() - A.at)) / 1000))}s)`, VW / 2, 186, '#8fd8ff', 8);
}

// ---- FISHING TOGETHER
const netFishMates = game => { const N = game.net; if (!N) return 0; const list = N.role === 'host' ? Object.keys(N.fishers || {}) : (N.snap && N.snap.fsh) || []; return list.filter(k => k !== npMe(game)).length; };
{
  const uf = updateFish, cf = catchFish;
  updateFish = (game, m, dt) => {
    const N = game.net; if (N && !m.netOn) { m.netOn = true; netPlaySend(game, { t: 'fish', on: 1 }); }
    if (N && N.role === 'guest') netGuestPoll(game, dt);   // (a guest's snapshots keep coming while the fishing window is up: who else is at it)
    uf(game, m, dt);
    if (N && game.menu !== m) netPlaySend(game, { t: 'fish', on: 0 });
  };
  catchFish = (game, m) => {
    cf(game, m); const n = netFishMates(game); if (!n || !m.fish) return;
    const pr = game.profile, more = Math.round(m.gold * NPLAY.fishGold * n); pr.gold = (pr.gold || 0) + more; m.gold += more; addItem(pr, 'fish', 1); game.save();
    game.toast(`Fishing together (${n + 1} at it): +${more} G and an extra fish`, '#9fd8ff');
  };
}
function drawNetFishers(game, w, cam) {
  const N = game.net; if (!N || !cam) return;
  const list = N.role === 'host' ? Object.keys(N.fishers || {}) : (N.snap && N.snap.fsh) || [];
  for (const pid of list) {
    if (pid === npMe(game)) continue; const a = netChatActor(game, w, pid); if (!a) continue;
    const x = Math.round((a.x - cam.x) * (w.zoom || ZOOM)), y = Math.round((a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0) - cam.y) * (w.zoom || ZOOM)) - 12;
    ctx.fillStyle = 'rgba(30,20,13,0.85)'; rrect(ctx, x - 22, y - 6, 44, 12, 4); ctx.fill(); text('Fishing', x, y, '#9fd8ff', 6.5);
  }
}

// ---- THE CAMPFIRE FEAST: what one roasts, everyone by the fire tastes
{
  const uc = updateCampfire;
  updateCampfire = (game, m) => {
    const R = CAMPFIRE_RECIPES[m.cur], had = R ? itemCount(game.profile, R.out) : 0; uc(game, m);
    if (game.net && R && itemCount(game.profile, R.out) > had) netPlaySend(game, { t: 'feast', id: R.out });
  };
}
function netFeast(game, from, id) {
  const N = game.net, w = game.world, F = MEAL_FX[id]; if (!w || !F) return;
  const cook = from === 'h' ? w.player : netGuestActor(w, from); if (!cook) return;
  const fire = campSpots().map(S => S.fire).find(f => Math.hypot(cook.x - f.x, cook.y - f.y) < 40); if (!fire) return;
  const near = a => a && Math.hypot(a.x - fire.x, a.y - fire.y) < NPLAY.feastR, who = npName(game, from), v = { id, from: who };
  let n = 0;
  if (from !== 'h' && near(w.player)) { netFeastGot(game, v); n++; }
  for (const G of netGuestList(game)) if (G.gid !== from && near(netGuestActor(w, G.gid))) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'feast', v }); n++; }
  if (n) { netStatTo(game, from, 'feasts'); w.rings.push({ x: fire.x, y: fire.y, r: NPLAY.feastR * 0.6, t: 0, col: '#ffb060' }); netDuelNews(game, `${who} shared ${ITEMS[id].name} round the campfire: ${F.name} for ${n} friend${n > 1 ? 's' : ''}`); }
}
function netFeastGot(game, v) {   // (the host's own, or a guest's numbered reward 'feast')
  const pr = game.profile, F = MEAL_FX[v.id]; if (!F) return;
  pr[F.slot] = { id: v.id, ms: F.dur };
  if (game.net.role === 'guest') game.net.profDirty = true; else game.refreshPlayer();
  game.toast(`${v.from} shared ${ITEMS[v.id].name}: ${F.name} for ${Math.round(F.dur / 60000)} min (${mealText(F)})`, '#ffb060'); game.save();
}

// ---- LOOT ROLLS
{
  const cd = collectDrops;
  collectDrops = (game, w, dt) => { netRollScan(game, w); cd(game, w, dt); };
}
const netRollItemName = d => { try { return d.kind === 'card' ? cardName(d.item) : d.item.name || 'gear'; } catch (e) { return d.kind; } };
// the host's game: a rare drop with friends near is lifted out for a roll
function netRollScan(game, w) {
  const N = game.net; if (!N || N.role !== 'host' || !Object.keys(N.guests).length || !w.drops.length) return;
  for (const d of w.drops) {
    if (d.noRoll || d.taken || (d.kind !== 'card' && d.kind !== 'gear') || !d.item || (d.item.tier | 0) < NPLAY.rollTier) continue;
    const heroes = [['h', w.player], ...netGuestList(game).map(G => [G.gid, netGuestActor(w, G.gid)])].filter(([, a]) => a && Math.hypot(a.x - d.x, a.y - d.y) < NPLAY.rollR);
    if (heroes.length < 2) { d.noRoll = true; continue; }
    heroes.sort((p, q) => Math.hypot(p[1].x - d.x, p[1].y - d.y) - Math.hypot(q[1].x - d.x, q[1].y - d.y));
    d.taken = true; (N.rollQ = N.rollQ || []).push({ kind: d.kind, item: d.item, who: heroes.map(h => h[0]), nearest: heroes[0][0] });
    w.rings.push({ x: d.x, y: d.y, r: 26, t: 0, col: '#ffd23f' }, { x: d.x, y: d.y, r: 14, t: -100, col: '#ffffff' });
  }
  w.drops = w.drops.filter(d => !d.taken);
}
function netRollTick(game, w) {
  const N = game.net, now = performance.now();
  if (!N.roll && N.rollQ && N.rollQ.length) { const q = N.rollQ.shift(); N.roll = Object.assign(q, { id: (N.rollSeq = (N.rollSeq || 0) + 1), at: now, votes: {}, name: netRollItemName(q), rank: RANKS[q.item.tier | 0] }); }
  const R = N.roll; if (!R) return;
  const live = R.who.filter(k => k === 'h' || N.guests[k]);
  if (now - R.at < NPLAY.rollMs && !live.every(k => k in R.votes)) return;
  N.roll = null;
  const need = live.filter(k => R.votes[k]), rolls = need.map(k => [k, 1 + Math.floor(Math.random() * 100)]).sort((p, q) => q[1] - p[1]);
  const win = rolls.length ? rolls[0][0] : live.includes(R.nearest) ? R.nearest : 'h';
  netStatTo(game, win, 'lootWon'); if (win === 'h') game.pickup({ kind: R.kind, item: R.item }); else netShare(game, 'drop', { kind: R.kind, item: R.item }, win);
  const how = rolls.length ? `rolled ${rolls[0][1]}${rolls.length > 1 ? ' (' + rolls.slice(1).map(([k, n]) => `${npName(game, k)} ${n}`).join(', ') + ')' : ''}` : 'everyone passed';
  netDuelNews(game, `Loot roll · Rank ${R.rank} ${R.name}: ${npName(game, win)} wins, ${how}`);
}
// K NEED, ; PASS while a roll you are in is up (main.js for the host, net.js for a guest: before anything else reads the keys)
function netRollKeys(game) {
  const N = game.net; if (!N || game.menu) return;
  const R = N.role === 'host' ? N.roll : N.snap && N.snap.roll, me = npMe(game); if (!R || !R.who.includes(me)) return;
  N.rollVoted = N.rollVoted || {}; if (N.rollVoted[R.id] !== undefined || (N.role === 'host' && me in R.votes)) return;
  const need = hit('KeyK'), pass = !need && hit('Semicolon'); if (!need && !pass) return;
  pressed.delete('KeyK'); pressed.delete('Semicolon'); N.rollVoted[R.id] = need;
  netPlaySend(game, { t: 'rv', id: R.id, need });
}
function drawNetRoll(game) {
  const N = game.net; if (!N) return;
  const R = N.role === 'host' ? N.roll : N.snap && N.snap.roll; if (!R) return;
  const me = npMe(game), left = Math.max(0, Math.ceil(((N.role === 'host' ? NPLAY.rollMs - (performance.now() - R.at) : R.left - (performance.now() - (N.heard || 0)))) / 1000));
  const mine = N.rollVoted && N.rollVoted[R.id], inIt = R.who.includes(me), x = VW / 2 - 120, y = 70;   // (under the area banner and clock)
  ctx.fillStyle = 'rgba(24,16,6,0.9)'; rrect(ctx, x, y, 240, 38, 6); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 239, 37, 6); ctx.stroke();
  text(`LOOT ROLL · Rank ${R.rank} ${R.kind === 'card' ? 'card' : 'gear'}`, VW / 2, y + 9, '#ffd23f', 7);
  text(R.name.length > 34 ? R.name.slice(0, 33) + '…' : R.name, VW / 2, y + 20, '#ffffff', 7.5);
  text(!inIt ? `Your friends are rolling for it · ${left}s` : mine === undefined ? `K: NEED · ;: PASS   (${left}s)` : `You chose ${mine ? 'NEED' : 'PASS'} · waiting (${left}s)`, VW / 2, y + 31, inIt && mine === undefined ? '#ffe9a8' : '#c9b89a', 7);
}
// what the guests are told (net.js snapshot)
{
  const ns = netSnapshot;
  netSnapshot = (game, w) => {
    const S = ns(game, w), N = game.net, R = N.roll;
    S.fsh = Object.keys(N.fishers || {});
    S.roll = R ? { id: R.id, kind: R.kind, name: R.name, rank: R.rank, who: R.who, left: NPLAY.rollMs - (performance.now() - R.at) } : null;
    return S;
  };
}

;
// ==== js/netsocial.js ====
'use strict';
// PARTY TITLES AND STATS, AND FRIENDS' HOMES in online co-op (net.js).
//   PARTY STATS   each save counts what it did with friends (pr.stats, bumpStat): kills with friends there, party bosses and
//                 quests, runs finished together, loot rolls won, friends revived, campfire feasts shared and how many different
//                 friends it has played with. The ONLINE CO-OP screen shows them as your PARTY RECORD.
//   PARTY TITLES  nine titles (titles.js) are earned from them, worn like any other; a guest earns theirs too. The friends list
//                 shows the title each friend wore when you last played.
//   FRIENDS' HOMES a friend who stands at their home's door in Hearthvale and presses Enter invites the party in. On the host's
//                 Y, the host's game builds that home from the FRIEND's save (layout, tint, furniture, decor) and everyone goes in.
//                 Each player's Enter on the chest or the stove opens their own storage or kitchen; the rest is the owner's.
const NSOCIAL_TITLES = [
  ['partyanimal', 'Party Animal',  0, 'Play with 3 different friends online',   'friendsMet', 3,    ['swift']],
  ['feastmaker',  'Feast Maker',   1, 'Share 15 campfire feasts with friends',  'feasts', 15,       ['regen', 'mana']],
  ['squad',       'Squad Up',      1, 'Beat 5 party bosses',                    'partyBosses', 5,   ['brutal', 'hide']],
  ['contract',    'Contract Crew', 1, 'Finish 10 party quests',                 'partyQuests', 10,  ['crit', 'barrier']],
  ['lifeline',    'Lifeline',      2, 'Revive fallen friends 25 times',         'revives', 25,      ['regen', 'hide', 'barrier']],
  ['raidparty',   'Raid Party',    2, 'Finish 20 runs with friends',            'coopRuns', 20,     ['brutal', 'evade', 'mana']],
  ['luckyhand',   'Lucky Hand',    2, 'Win 10 loot rolls',                      'lootWon', 10,      ['crit', 'vamp', 'evade']],
  ['warband',     'Warband',       3, 'Defeat 2,000 monsters with friends',     'coopKills', 2000,  ['brutal', 'crit', 'frenzy', 'unstop']],
  ['guildleader', 'Guild Leader',  4, 'Beat 50 party bosses',                   'partyBosses', 50,  ['brutal', 'crit', 'hide', 'vamp', 'barrier']],
];
for (const [id, name, tier, how, k, need, pas] of NSOCIAL_TITLES) {
  const t = { id, name, tier, how, prog: pr => [titleStat(pr, k), need], party: true };
  TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas;
}
const NSOCIAL_RECORD = [['Kills with friends', 'coopKills'], ['Party bosses', 'partyBosses'], ['Party quests', 'partyQuests'], ['Runs together', 'coopRuns'], ['Loot rolls won', 'lootWon'], ['Friends revived', 'revives'], ['Feasts shared', 'feasts'], ['Friends met', 'friendsMet']];
// a party stat for one player: the host's own at once, a guest's as a numbered reward ('stat')
function netStatTo(game, pid, k) {
  const N = game.net; if (!N || N.role !== 'host') return;
  if (pid === 'h') { bumpStat(k); return; }
  const G = N.guests[pid]; if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'stat', v: k }); }
}
// a guest's titles: earned on their own save; a new one goes out with their profile so everyone sees it worn
function netGuestTitles(game, dt) {
  const pr = game.profile, n = Object.keys(pr.titles || {}).length, worn = pr.title;
  titlesTick(game, dt);
  if (Object.keys(pr.titles || {}).length !== n || pr.title !== worn) game.net.profDirty = true;
  netFriendTitles(game, dt);
}
// every few seconds: the title each friend here wears now, onto your friends list
function netFriendTitles(game, dt) {
  const N = game.net, pr = game.profile; if ((N.ftT = (N.ftT || 0) - dt) > 0 || !pr || !pr.coopFriends) return; N.ftT = 5000;
  const profs = N.role === 'host' ? Object.values(N.guests).map(G => G.prof) : [N.host, ...Object.entries(N.peers || {}).filter(([k]) => k !== N.gid).map(([, v]) => v)];
  for (const prof of profs) { if (!prof) continue; const f = pr.coopFriends.find(q => q.name === netName(prof)), t = TITLE_BY[prof.title]; if (f) { f.title = t && prof.titles && prof.titles[t.id] ? t.name : ''; f.lv = prof.lv || f.lv; } }
}
// the friends list keeps how many different friends you have met, and the title each one wore
{
  const nr = netRemember;
  netRemember = (game, prof) => {
    const pr = game.profile, name = netName(prof); if (!pr || !prof || name === netName(pr)) return;
    const met = pr.coopMet = pr.coopMet || []; if (!met.includes(name)) { met.push(name); if (met.length > 200) met.shift(); bumpStat('friendsMet'); }
    nr(game, prof);
    const f = (pr.coopFriends || []).find(q => q.name === name), t = TITLE_BY[prof.title]; if (f) f.title = t && prof.titles && prof.titles[t.id] ? t.name : '';
  };
}
// a friend helped someone back up (netparty.js revive): each helper's count
{
  const rt = netReviveTick;
  netReviveTick = (game, w, a, dt) => {
    const p = w.player, near = h => h && !h.dead && Math.hypot(h.x - a.x, h.y - a.y) < NPARTY.reviveR;
    const helpers = [...(p && isDown('Enter') && near(p) ? ['h'] : []), ...Object.values(game.net.guests).filter(G => G.gid !== a.netGid && G.inp && G.inp.rv && near(netGuestActor(w, G.gid))).map(G => G.gid)];
    const up = rt(game, w, a, dt); if (up) for (const pid of helpers) netStatTo(game, pid, 'revives');
    return up;
  };
}
// the PARTY RECORD on the ONLINE CO-OP screen (net.js drawNetMenu)
function drawNetRecord(game) {
  const pr = game.profile; if (!pr) return; const x = 24;
  text('PARTY RECORD', x + 70, 116, '#ffd27a', 8);
  NSOCIAL_RECORD.forEach(([label, k], i) => { const y = 132 + i * 13; text(label, x, y, '#c9c1a8', 7, 'left'); text(String(titleStat(pr, k)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), x + 140, y, '#ffffff', 7, 'right'); });
  const got = NSOCIAL_TITLES.filter(t => pr.titles && pr.titles[t[0]]).length;
  text(`Party titles ${got}/${NSOCIAL_TITLES.length} · Y shows them`, x + 70, 132 + NSOCIAL_RECORD.length * 13 + 6, '#c88aff', 6.5);
}

// ---- FRIENDS' HOMES
const netHomeOwner = (game, ho) => { const N = game.net; return !ho ? N.host : ho === N.gid ? game.profile : (N.peers || {})[ho]; };
// a guest's Enter at their home's door in Hearthvale (net.js netGuestTalk, through netFarmTalk's town check)
function netHomeInvite(game, w) {
  const p = w.player, N = game.net; if (!w.overworld || w.interior || Math.hypot(p.x - (HOME_DOOR.x + TOWN_OX), p.y - (HOME_DOOR.y + TOWN_OY + 10)) > 26) return false;
  netPlaySend(game, { t: 'run', k: 'home' }); game.toast('You invited the party into your home: waiting for the host', '#8fd8ff'); return true;
}
// the host said yes: the friend's home, built from their save, and everyone in
function netEnterFriendHome(game, gid) {
  const N = game.net, G = N.guests[gid]; if (!G) return;
  const mine = game.profile, toast = game.toast; game.profile = G.prof; game.toast = () => {};
  try { enterHome(game, null); } catch (e) { console.warn('friend home', e); } finally { game.profile = mine; game.toast = toast; }
  const w = game.world; if (!w.home) return;
  w.netHomeOf = gid;
  for (const o of w.objects) if (typeof o.draw === 'function' && !o.netHost) { const d = o.draw; o.draw = (...args) => { const me = game.profile; game.profile = G.prof; try { return d(...args); } finally { game.profile = me; } }; o.netHost = true; }
  game.toast(`Welcome to ${netName(G.prof)}'s home`, '#ffe9a8');
}
// the host inside a friend's home: their own chest and stove; the rest belongs to the owner
{
  const hi = homeInteract;
  homeInteract = (game, w) => {
    if (!w.netHomeOf || !w.home) return hi(game, w);
    const p = w.player; let f = null, bd = 24; for (const o of w.homeFeats || []) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; f = o; } }
    if (!f) return false;
    if (f.kind === 'chest') game.openMenu(storageMenu()); else if (f.kind === 'stove') game.openMenu(kitchenMenu());
    else game.toast(`That belongs to ${netName((game.net.guests[w.netHomeOf] || {}).prof)}: your own chest and stove work here`, '#c9c1a8');
    return true;
  };
}

;
// ==== js/netsfx.js ====
'use strict';
// SOUND FOR FRIENDS in online co-op (net.js). The host's game runs every fight, so until now only the host heard it: a guest's
// swings, hits, blocks, parries and kills were silent on their own screen. Now the host notes each combat sound as it plays and
// the next snapshot carries the list; each guest plays them once (sfx.js still rate-limits them, so a crowd doesn't turn to
// noise). Only fight sounds travel: the host's own menus (summons, fusions, pickups) stay on the host's screen.
const NSFX = { keys: ['swing', 'hit', 'block', 'parry', 'kill', 'dash', 'bow', 'cast', 'smite', 'hurt', 'guardBreak', 'burst', 'crushWarn', 'crush', 'steady', 'horn', 'ouch', 'mage', 'shot'], max: 16, q: [], own: false };
// (2026-12-25, combat.js fightSfx: a blow's sound belongs to one fighter. The host's own stays here (netSfxOwn); a friend's goes to that friend alone,
// with their id as the third part (netSfxTo). Sounds with no owner still go to everyone.)
const netSfxOwn = (k, v) => { NSFX.own = true; try { SFX[k](v); } finally { NSFX.own = false; } };
const netSfxTo = (gid, k, v) => { const N = window.GAME && GAME.net; if (N && N.role === 'host' && (N.guests || {})[gid] && NSFX.q.length < NSFX.max) NSFX.q.push([k, v === undefined ? 0 : v, gid]); };
// the host: note each fight sound while friends are in the room
for (const k of NSFX.keys) {
  const f = SFX[k]; if (!f) continue;
  SFX[k] = (...a) => {
    const N = window.GAME && GAME.net;
    if (!NSFX.own && N && N.role === 'host' && Object.keys(N.guests || {}).length && NSFX.q.length < NSFX.max) NSFX.q.push(a.length ? [k, a[0]] : [k]);
    return f(...a);
  };
}
// what the guests are told (net.js snapshot): the sounds since the last one
{
  const ns = netSnapshot;
  netSnapshot = (game, w) => { const S = ns(game, w); S.sx = S.away ? [] : NSFX.q.splice(0); NSFX.q.length = 0; return S; };
}
// a guest plays each snapshot's sounds once (not those of their own moves, which their screen has played already: netfeel.js nfMuted)
{
  const na = netApply;
  netApply = (game, w, S, dt) => {
    const fresh = S && S !== game.net.applied && !S.away;
    const r = na(game, w, S, dt);
    if (fresh && S.sx) for (const [k, v, to] of S.sx) if ((!to || to === game.net.gid) && NSFX.keys.includes(k) && SFX[k] && !(typeof nfMuted === 'function' && nfMuted(k))) SFX[k](v);
    return r;
  };
}

;
// ==== js/netsidekick.js ====
'use strict';
// SIDEKICK in online co-op (net.js): a friend more than 5 levels below the host would be flattened by the host's monsters, so
// while they are in the host's world their hero fights at the host's level less 3: more HP, MP and attack, by the same steps a
// level-up gives (defs.js LV_GROWTH). It only touches the hero the host's game runs; the friend's own save, level and EXP are
// their own, and EXP still comes in as usual. The party hears it once when they arrive.
const NSIDE = { gap: 5, under: 3 };
function netSidekick(game, a, prof) {
  const host = game.profile.lv || 1, lv = prof.lv || 1, to = host - NSIDE.under, n = to - lv;
  if (!a || host - lv <= NSIDE.gap || n <= 0) return 0;
  const f = a.maxHp ? a.hp / a.maxHp : 1, fm = a.maxMp ? a.mp / a.maxMp : 1;
  a.maxHp += Math.round(n * LV_GROWTH.hp); a.hp = a.maxHp * f;
  if (a.maxMp) { a.maxMp += Math.round(n * LV_GROWTH.mp); a.mp = a.maxMp * fm; }
  a.atk += n * LV_GROWTH.atk; a.sideLv = to;
  return to;
}
{
  const sg = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    const a = sg(game, w, G); if (!a) return a;
    const to = netSidekick(game, a, G.prof);
    if (to && !G.sideTold) { G.sideTold = true; if (typeof netDuelNews === 'function') netDuelNews(game, `${netName(G.prof)} fights at Lv ${to} beside you (sidekick)`); }
    return a;
  };
  const gp = netGuestProfile;
  netGuestProfile = (game, gid, prof) => {
    const r = gp(game, gid, prof), w = game.world, a = w && netGuestActor(w, gid);
    if (a && !a.sideLv) netSidekick(game, a, prof);   // (rebuilt from a new save: boosted again)
    return r;
  };
}

;
// ==== js/main.js ====
'use strict';
// Game controller: scenes, input mapping, HUD, toasts, saving, main loop.

const SOLO = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  atk: ['KeyJ', 'KeyF'], spell: [['KeyQ', 'Digit1'], ['KeyE', 'Digit2'], ['KeyR', 'Digit3']], fusion: [], fsel: [], dash: ['ShiftLeft', 'ShiftRight', 'KeyK'], block: ['KeyL'], layer: ['KeyV', 'Space'], labels: ['Q', 'E', 'R', '', 'Shift', 'V', 'L'] };
const PV1 = { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], atk: ['KeyF'], spell: [['KeyQ'], ['KeyE'], ['KeyR']], fusion: [], fsel: [], dash: ['ShiftLeft'], block: ['KeyH'], layer: ['KeyG', 'KeyT'], labels: ['Q', 'E', 'R', '', 'LShift', 'G', 'H'] };
const PV2 = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['KeyK'], spell: [['KeyI'], ['KeyO'], ['KeyP']], fusion: [], fsel: [], dash: ['ShiftRight', 'Semicolon'], block: ['Period'], layer: ['KeyL', 'Quote'], labels: ['I', 'O', 'P', '', 'RShift', 'L', '.'] };
function readPad(map) {
  return {
    mx: (isDown(...map.right) ? 1 : 0) - (isDown(...map.left) ? 1 : 0),
    my: (isDown(...map.down) ? 1 : 0) - (isDown(...map.up) ? 1 : 0),
    atk: hit(...map.atk), spell: map.spell.map(k => hit(...k)), fusion: false, fsel: false, block: isDown(...(map.block || [])), dash: hit(...map.dash), layer: hit(...map.layer), layerHeld: isDown(...map.layer),
  };
}
// A COPY OF THE SAVE ON DISK (tools/serve.py /save): the browser's storage has come back empty after app restarts, so each save
// is also sent to the local server, at most every 4 s (and once more as the page closes). Only game.save does this: a co-op guest
// replaces game.save (net.js) and the test tools stub it, so neither ever writes the real game's copy.
const DISK = { gap: 4000, last: 0, timer: null, pend: null };
// J4: worldgen.js has read its seed by now: localStorage.getItem is put back as it was (core.js SAVE_SLOT)
if (SAVE_SLOT.gi) { try { Storage.prototype.getItem = SAVE_SLOT.gi; } catch (e) {} SAVE_SLOT.gi = null; }
// D5: every hero read from a save goes through migrateProfile, so a packed save (savepack.js) is expanded there first
{ const mp = migrateProfile; migrateProfile = (pr, ...rest) => mp(typeof saveUnpack === 'function' ? saveUnpack(pr) : pr, ...rest); }
// LIST2 item 9 (2026-11-28): only backups are kept packed. A hero handed over still packed (a backup, an imported file, a cloud,
// archive or GET HERO copy) is expanded first wherever it is written in the full form: the main save (saveGame), the disk and app
// copies, exports, the online backup. A copy is expanded, never the caller's hero; a full hero is passed through untouched.
{ const sj = saveJson; saveJson = (s, pack) => {
  if (pack || !s || typeof s !== 'object' || s._zc == null || typeof saveUnpack !== 'function') return sj(s, pack);
  let f = null; try { f = saveUnpack(JSON.parse(JSON.stringify(s))); } catch (e) { f = null; }
  return sj(f && f._zc == null ? f : s, pack);
}; }
// LIST2 item 9: the text a hero restored from a backup is written back as (the full form; the packed text only when the browser
// would not take the bigger full one, so the hero is never lost)
// LIST2 item 11: when a hero was made, from the times only a new hero gets: the first-steps list's start (firstgoals.js, made
// with the hero), the first day (firstday.js) and the ranking's first day when it was seen, not guessed (rank.js born, bornEst
// false). The earliest of them counts; an older hero with none of them returns null.
const HERO_YOUNG_MS = 7 * 864e5;
function heroMadeAt(pr) {
  if (!pr || typeof pr !== 'object') return null;
  const c = [];
  if (pr.fgoals && pr.fgoals.on && pr.fgoals.at > 0) c.push(+pr.fgoals.at);
  if (pr.firstDay && pr.firstDay.at > 0) c.push(+pr.firstDay.at);
  if (pr.born > 0 && pr.bornEst === false) c.push(+pr.born);
  return c.length ? Math.min(...c) : null;
}
function heroYoung(pr) { const t = heroMadeAt(pr); return t != null && Date.now() - t < HERO_YOUNG_MS; }
function saveRestoreWrite(p, packed) {
  try { localStorage.setItem(SAVE_KEY, saveJson(p)); return true; } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, packed); return true; } catch (e) { return false; }
}
// J4: the PC server keeps one disk copy per device (saves/slot_<port>.json) and takes no slot name, so the disk copy is slot 1's
// alone. In slot 2 or 3 nothing reaches it: diskSave writes nothing, and any other call to the disk copy (/save, its list and
// archive: the closing beacon in diary.js, PREVIOUS HEROES, GET HERO's archive step) answers 'not here' without being sent.
// Hero codes (/save/share), the market and the rest are untouched.
const SLOT_DISK = { on: SAVE_SLOT.now === 1, re: /^(\.\/)?save(\/list|\/archive)?([?#]|$)/ };
if (!SLOT_DISK.on) {
  try {
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? Promise.resolve(new Response('', { status: 404 })) : f0(u, o));
  } catch (e) {}
  try {
    if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? true : b0(u, d)); }
  } catch (e) {}
}
// A6: how many cards Storage at home takes from pickups (a full collection's overflow); generous, far above normal play
// (2026-11-30, a player: over 1,000 kinds of card and Storage sold past 500: now 3,000, two or three of every kind; about 37 bytes a card in the save)
const HOME_STORE_CAP = 3000;
function diskSave(pr) {
  // (J4: slot 1's alone)
  if (!SLOT_DISK.on) return;
  DISK.pend = pr; if (DISK.timer) return;
  DISK.timer = setTimeout(() => { DISK.timer = null; const p = DISK.pend; DISK.pend = null; if (!p) return; DISK.last = Date.now(); fetch('save', { method: 'POST', body: saveJson(p) }).then(r => { if (!r.ok) throw 0; DISK.okAt = Date.now(); DISK.fails = 0; }).catch(() => { DISK.fails = (DISK.fails || 0) + 1; DISK.failAt = Date.now(); }); }, Math.max(0, DISK.gap - (Date.now() - DISK.last)));
}
// (batch 2: not when GET HERO has just put another hero in place, settings.js: the waiting copy is the old hero)
addEventListener('pagehide', () => { if (DISK.pend && typeof heroMovedAway === 'function' && heroMovedAway()) DISK.pend = null; if (DISK.pend && navigator.sendBeacon) { navigator.sendBeacon('save', saveJson(DISK.pend)); DISK.pend = null; } });
// at start-up, when the browser has no save but the disk copy does, it comes back (never for a guest joining a friend's room)
// A save that can't be read (damaged, or written by a test) must never stop the game from opening: it is set aside, untouched,
// under zenonia_card_hunters_v1_bad, and the game goes on as if there were none, so the disk copy (diskRestore) can put the
// last good save back.
// (D3/F5, 2026-11-27: SAVE_BOOT.bad is set when the save could not be read, so the start-up chain can also try the IndexedDB
// backups; SAVE_BOOT.from names where a restored save came from, for the toast)
const SAVE_BOOT = { bad: false, from: null };
// D3 (2026-11-27): THE BACKUP STORE. The three rolling backups (savefile.js) moved out of localStorage, where they shared the ~5 MB
// with the main save, into IndexedDB (database zch_store, object store kv, key 'zch_backups', the same [{ at, lv, name, data }]
// list). Defined here, before savefile.js loads, so the start-up restore below can read it too. Every call resolves (never
// rejects): null / undefined / false when IndexedDB is missing or fails, and savefile.js then keeps using localStorage.
const BKDB = { name: 'zch_store', store: 'kv', open: null };
function bkOpen() {
  if (BKDB.open) return BKDB.open;
  BKDB.open = new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    try {
      if (!window.indexedDB) { fin(null); return; }
      const rq = indexedDB.open(BKDB.name, 1);
      rq.onupgradeneeded = () => { try { if (!rq.result.objectStoreNames.contains(BKDB.store)) rq.result.createObjectStore(BKDB.store); } catch (e) {} };
      rq.onsuccess = () => { const db = rq.result; try { db.onversionchange = () => { try { db.close(); } catch (e) {} BKDB.open = null; }; } catch (e) {} fin(db); };
      rq.onerror = () => fin(null); rq.onblocked = () => fin(null);
      // (a browser that never answers, as some private modes do: treated as no IndexedDB)
      setTimeout(() => fin(null), 4000);
    } catch (e) { fin(null); }
  });
  return BKDB.open;
}
function bkGet(key) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(undefined); return; }
    try { const rq = db.transaction(BKDB.store, 'readonly').objectStore(BKDB.store).get(key); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(undefined); } catch (e) { res(undefined); }
  }));
}
// read, change and write one key in a single transaction (two tabs can't lose each other's backup); resolves with the value
// written once the transaction has finished, or null when it failed
function bkUpdate(key, fn) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(null); return; }
    try {
      const tx = db.transaction(BKDB.store, 'readwrite'), st = tx.objectStore(BKDB.store); let val = null;
      const rq = st.get(key);
      rq.onsuccess = () => { try { val = fn(rq.result); st.put(val, key); } catch (e) { val = null; try { tx.abort(); } catch (e2) {} } };
      tx.oncomplete = () => res(val); tx.onerror = () => res(null); tx.onabort = () => res(null);
    } catch (e) { res(null); }
  }));
}
// F5 (2026-11-27): the Android app's Filesystem plugin, reached straight through the native bridge (appbridge.js loads too late
// for the start-up restore). null outside the app or when the APK lacks the plugin.
function appFs() {
  try {
    const C = window.Capacitor; if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || typeof C.nativePromise !== 'function') return null;
    const H = C.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === 'Filesystem')) return null;
    return (m, o) => C.nativePromise('Filesystem', m, o || {});
  } catch (e) { return null; }
}
// F5: the app's own copy of the save (appbridge.js writes it; Directory DATA, inside the app's private storage)
// (J4: per slot; slot 1 keeps these names, slot 2 is zenonia_save_s2.json and zenonia_save_prev_s2.json)
const APP_SAVE = { file: saveSlotTag('zenonia_save') + '.json', prev: saveSlotTag('zenonia_save_prev') + '.json' };
// J4: this slot's backup list (savefile.js; slot 1 keeps 'zch_backups') and where an unreadable save is set aside
const SLOT_KEYS = { backups: saveSlotTag('zch_backups'), bad: SAVE_KEY + '_bad' };
function safeLoad() {
  try { let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e0) {} const g = loadGame(); if (raw && !g) throw new Error('unreadable'); const p = migrateProfile(g); if (p && !Array.isArray(p.gear)) throw new Error('no gear'); return p; }   // (a garbled save reads as nothing: treat it as damaged so a backup can step in)
  catch (e) {
    console.warn('Save could not be read; set aside', e);
    SAVE_BOOT.bad = true;
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { localStorage.setItem(SLOT_KEYS.bad, raw); localStorage.removeItem(SAVE_KEY); } } catch (e2) {}
    // the newest backup that reads cleanly takes its place (savefile.js keeps them in 'zch_backups')
    try { for (const B of JSON.parse(localStorage.getItem(SLOT_KEYS.backups) || '[]')) { try { const p = migrateProfile(JSON.parse(B.data)); if (p && Array.isArray(p.gear)) { saveRestoreWrite(p, B.data); console.warn('Save restored from a backup'); SAVE_BOOT.from = 'backup'; return p; } } catch (e3) {} } } catch (e4) {}
    return null;
  }
}
function diskRestore() {
  if (game.saved || !SLOT_DISK.on || /[?&]join=/.test(location.search)) return Promise.resolve();
  return fetch('save').then(r => (r.ok ? r.json() : null)).then(p => {
    if (!p || !p.lv || !Array.isArray(p.gear)) return;
    let m; try { m = migrateProfile(p); } catch (e) { return; }   // (a damaged disk copy is left alone too)
    saveGame(p); game.saved = m; game.diskRestored = true;
  }).catch(() => {});
}
// D3: a save that could not be read, with no backup left in localStorage (they moved to IndexedDB): the newest IndexedDB backup
// that reads cleanly takes its place, exactly as safeLoad does with the localStorage ones (before the disk copy is asked)
function idbBackupRestore() {
  if (game.saved || !SAVE_BOOT.bad) return Promise.resolve();
  return bkGet(SLOT_KEYS.backups).then(L => {
    if (game.saved || !Array.isArray(L)) return;
    for (const B of L) {
      let p; try { p = migrateProfile(JSON.parse(B.data)); } catch (e) { p = null; }
      if (!p || !Array.isArray(p.gear)) continue;
      saveRestoreWrite(p, B.data);
      console.warn('Save restored from a backup'); game.saved = p; SAVE_BOOT.from = 'backup'; return;
    }
  }).catch(() => {});
}
// F5: in the Android app, when the browser storage has no save (and neither backup nor disk copy brought one back), the app's own
// copy does, the same way the disk copy does (saveGame, then CONTINUE). Never for a guest joining a friend's room.
function appFileRestore() {
  const fs = appFs();
  if (!fs || game.saved || /[?&]join=/.test(location.search)) return Promise.resolve();
  const read = path => fs('readFile', { path, directory: 'DATA', encoding: 'utf8' }).then(r => {
    let p; try { p = JSON.parse(r && r.data); } catch (e) { return null; }
    if (!p || !p.lv || !Array.isArray(p.gear)) return null;
    try { return { p, m: migrateProfile(JSON.parse(r.data)) }; } catch (e) { return null; }
  }).catch(() => null);
  return read(APP_SAVE.file).then(x => x || read(APP_SAVE.prev)).then(x => {
    if (!x || game.saved || !x.m) return;
    saveGame(x.p); game.saved = x.m; game.diskRestored = true; SAVE_BOOT.from = 'app';
  }).catch(() => {});
}
const NO_INPUT = { mx: 0, my: 0, atk: false, spell: [false, false, false], fusion: false };

const game = {
  profile: null, saved: safeLoad(), reveals: [], scene: 'title', world: null, menu: { type: 'title', cur: 0 }, toasts: [],
  // D1: the browser copy goes through saveQueue (core.js: at most about once a second, at once when the page hides or closes)
  save() { if (this.profile) { if (this.profile.shopBought && this.profile.shopBought.length > 40) this.profile.shopBought = this.profile.shopBought.slice(-24); saveQueue(this.profile); this.saved = this.profile; diskSave(this.profile); } },
  toast(str, col = '#fff') { this.toasts.push({ str, col, t: 0 }); if (this.toasts.length > 5) this.toasts.shift(); if (col !== '#ff8a8a' || /black hole/i.test(str)) logAdd(this, str, col); },   // (the log keeps what happened, not 'you can't do that')
  openMenu(m) { this.menu = m; },
  closeMenu() { this.menu = null; this.refreshPlayer(); },
  openDialog(name, line, role) { this.menu = dialogMenu(name, line, role); },
  refreshPlayer() {
    const w = this.world;
    if (!w || !w.player || !this.profile || this.scene === 'arena') return;
    const old = w.player, fresh = makePlayerActor(this.profile, 0, old.x, old.y);
    // keep the fight state — incl. the Layer skill (transcendence, cooldown, exhaustion) so opening the inventory
    // never cancels or resets it
    keepFightState(old, fresh);   // mid-dash, mid-cast or stunned: carry on exactly where it was
    for (const b of fresh.sup || []) fresh.passives[b.k] = (fresh.passives[b.k] || 0) + b.v;   // (support cards' buffs too)
    if (fresh.kiSurge) kiSurgeStat(fresh, 2);   // (its stats were rebuilt from scratch)
    fresh.hp = Math.max(1, Math.round(fresh.maxHp * old.hp / old.maxHp));
    fresh.mp = Math.min(fresh.maxMp, old.mp);
    w.actors[w.actors.indexOf(old)] = fresh; w.player = fresh;
    // familiars follow the deck: replace them with the current picks
    w.actors = w.actors.filter(a => !(a.ally && a.owner === old && !a.pet));
    w.respawns = w.respawns.filter(r => r.owner !== old || r.pet);
    for (const a of w.actors) if (a.pet && a.owner === old) a.owner = fresh;   // the dog stays (same HP, same place)
    for (const r of w.respawns) if (r.pet && r.owner === old) r.owner = fresh;
    spawnFamiliars(w, fresh);
    if (!w.respawns.some(r => r.pet)) spawnDog(w, fresh);
    if (typeof petRefresh === 'function') petRefresh(this);   // (the partners' share of your strength: pet.js)
  },
  // The whole game world is one overworld; `from` only picks where in town you appear.
  goTown(from) {
    this.outside = null; this.titleW = null; this.hubOW = null;
    grantCoins(this);
    const spawn = from === 'home' ? { x: HOME_DOOR.x, y: HOME_DOOR.y + 18, dir: 2 } : { x: VILLAGE.spawn[0] * T + 8, y: VILLAGE.spawn[1] * T + 8, dir: 2 };
    this.world = makeOverworld(this, spawn); this.scene = 'world';
    if (from === 'start') this.toast('Welcome to Hearthvale! Your home is in the south-east · the road west leads into the Wilds', '#ffe9a8');
  },
  // the PvP hub is the main screen; everything else comes and goes from it
  goHub() {
    // (2026-12-01, the user: going to the hub and back to adventure "should remember players last position": out in the world, or
    // just inside a house or shop (then its door), the spot is kept in pr.lastPos and ADVENTURE puts you back there)
    try {
      // (2026-12-22: not from the title: CONTINUE comes through here, and the title's background town is no place you left off,
      // so the next ADVENTURE put you outdoors by the town square in place of at home. The saved spot stays as it was.)
      if (this.scene !== 'title') spotKeep(this);   // (lastspot.js; a cave or a dungeon: its way in)
    } catch (e) {}
    // (2026-12-27, lag report JEAW4Y: the outdoor world you leave is kept, for the way back in without building it again: travelfast.js tfWorld)
    this.hubOW = this.net && this.net.role === 'guest' ? null : [this.world, this.outside].find(w => w && w.overworld && !w.interior && !w.title) || null;
    this.titleW = owForTitle(this);   // (kept for SAVE & EXIT from the hub: backToTitle)
    this.outside = null; this.arena = null; this.world = null;
    grantCoins(this);
    this.scene = 'hub'; this.menu = hubMenu();
    this.save();
  },
  // LIST2 item 11 (2026-11-28): CONTINUE on the title. A hero made less than 7 days ago goes straight into the world, the way
  // ADVENTURE goes from the hub; every other hero (and one whose start is not known) opens the hub as before.
  goContinue() {
    // (2026-11-28, the user: "main menu then hub": CONTINUE opens the hub for every hero; LIST2 item 11 sent a hero under a week
    // old straight into the world)
    this.goHub();
  },
  // Adventure always begins in Hearthvale: the road west out of town leads into the Wilds (no jumping ahead to a zone)
  // an adventure starts inside your home in Hearthvale; out the door, the road west leads into the Wilds
  goAdventure() {
    const L = spotLast(this.profile);
    if (L && !this.net && isFinite(L.x) && isFinite(L.y)) {   // back where you left off (goHub)
      this.goTown('home', { keep: true });
      const w = this.world, p = w && w.player;
      if (p) {
        const at = typeof findOpen === 'function' ? findOpen(w, L.x, L.y) : L; p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.dir = 2;
        for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-18, 18); a.y = p.y + rand(6, 14); a.vx = a.vy = 0; }
        if (typeof regionIndexAt === 'function') { w.region = regionIndexAt(p.x); if (typeof regionName === 'function') w.name = regionName(w.region); }
        if (w.cam) { w.cam.x = p.x - VW / 2 / (w.zoom || ZOOM); w.cam.y = p.y - VH / 2 / (w.zoom || ZOOM); }
        this.toast(w.name ? `Back where you left off · ${w.name}` : 'Back where you left off', '#ffe9a8');
        return;
      }
    }
    this.goTown('home', { keep: true }); enterHome(this, typeof homePointDoor === 'function' ? homePointDoor(this.profile) : null);   // (your home point: towns.js)
    this.toast(typeof homePointOf === 'function' && homePointOf(this.profile) != null ? `Home sweet home in ${homePlace(this.profile)}` : 'Home sweet home — step outside and take the road west into the Wilds', '#ffe9a8');
  },
  backToTitle() {
    // D1: leaving to the title writes the queued save now
    try { saveFlush(); } catch (e) {}
    this.profile = this.saved || newProfile(0);
    // (LAG REPORT 4UX4EW, 2026-12-26: a TECNO phone froze 3.2 s here, building a whole new world just for the title's backdrop. The
    // overworld you were in is used again; only leaving from a place without one, such as the coliseum, still builds it)
    this.world = owForTitle(this) || makeOverworld(this, { x: ALTAR.x, y: ALTAR.y + 40 }); this.world.player.alpha = 0; this.titleW = null; this.hubOW = null; this.outside = null;
    this.scene = 'title'; this.profile = null; this.arena = null; this.menu = { type: 'title', cur: this.saved ? 1 : 0 };   // (CONTINUE picked when there is a save)
  },
  goTraining() {   // the training dummy in the coliseum (training.js)
    this.arena = { training: true, cpu: false, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'TRAINING', t: 1100, t0: 1100 } };
    this.world = makeTrainingArena(this); this.scene = 'arena';
  },
  goArena(p2, cpu) {
    this.arena = { p2, cpu, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'Round 1', t: 1300 } };
    this.world = makeArena(this, this.profile, p2, cpu); this.scene = 'arena';
  },
  gainExp(n) {
    const pr = this.profile;
    const meal = this.world && this.world.player && this.world.player.meal;
    if (meal && meal.exp) n = Math.round(n * meal.exp);
    partnerExp(this, n);
    if (pr.lv >= lvCap(pr)) return;
    pr.exp += n;
    let ups = 0;
    while (pr.lv < lvCap(pr) && pr.exp >= expNeed(pr.lv)) { pr.exp -= expNeed(pr.lv); pr.lv++; ups++; }
    ascLevels(this, ups);
    if (ups) {
      this.refreshPlayer();
      const p = this.world && this.world.player;
      if (p) {
        p.hp = p.maxHp; p.mp = p.maxMp; p.invuln = Math.max(p.invuln || 0, 1500);
        const w = this.world;
        for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 36 + k * 22, t: -k * 120, col: k ? '#fff0b0' : '#ffd23f' });
        // the shockwave: everything close is thrown back and stunned for a moment
        for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.dead) {
          const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d > 90 || d < 1) continue;
          m.vx = dx / d * 240; m.vy = dy / d * 240; m.stun = Math.max(m.stun || 0, 600); if (m.state !== 'air') { m.state = 'hurt'; setAnim(m, 'hurt', true); }
        }
        w.flash = { t: 0, dur: 500, col: '#fff6c8' }; w.shake = Math.max(w.shake || 0, 4);
        if (typeof SFX !== 'undefined') { SFX.smite(); setTimeout(() => SFX.cast(), 160); }
      }
      if (pr.lv >= RESET_LV && typeof tipEvent === 'function') tipEvent(this, 'reset');   // stat reset unlocked
      logAdd(this, `LEVEL UP! You reached Lv ${pr.lv}`, '#ffd23f');
      this.levelFx = { t: 0, lv: pr.lv, ups, gains: { hp: LV_GROWTH.hp * ups, mp: LV_GROWTH.mp * ups, atk: Math.round(LV_GROWTH.atk * ups), pts: POINTS_PER_LV * ups } };
    }
    this.save();
  },
  pickup(d) {
    const pr = this.profile;
    if (typeof SFX !== 'undefined') SFX.pickup();
    if (d.kind === 'card') {
      if (pr.cards.length >= CARD_BAG_MAX && !d.force) {   // a full collection never loses a card: it waits in Storage at home (d.force: one-of-a-kind rewards)
        pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards = pr.storage.cards || [];
        // A6: Storage holds up to HOME_STORE_CAP cards (cards already there are never removed); past that a found card is sold for its gold
        if (pr.storage.cards.length >= HOME_STORE_CAP) { const g = typeof sellCard === 'function' ? sellCard(d.item) : 0; pr.gold = (pr.gold || 0) + g; this.toast(`Storage at home is full (${HOME_STORE_CAP} cards): ${cardName(d.item)} was sold for ${g} G`, '#ffd27a'); return; }
        pr.storage.cards.push(d.item); this.toast(`Collection full: ${cardName(d.item)} sent to Storage at home`, '#ffd27a'); return;
      }
      pr.cards.push(d.item); logAdd(this, `New card: ${cardName(d.item)} (rank ${RANKS[d.item.tier]})`, rankColor(d.item.tier));
      questEvent(this, 'card');
      if (pr.deck.length < deckMax(pr)) pr.deck.push(d.item.uid);
      // an empty Q/E/R slot takes the new card straight away
      pr.spells = pr.spells || [];
      const free = [0, 1, 2].find(i => !pr.spells[i] || !pr.cards.some(c => c.uid === pr.spells[i]));
      if (free !== undefined && !d.item.fusion && equipSpell(this, d.item.uid, free)) { this.refreshPlayer(); this.toast(`${cardName(d.item)} equipped to ${'QER'[free]}`, '#8fffd0'); }
      this.reveals.push({ card: d.item, t: 0 });   // card flips from its back to its face
      if (this.reveals.length > 3) this.reveals.shift();
    } else if (d.kind === 'relic') {
      pr.relics = pr.relics || []; pr.relics.push(d.item);
      this.toast(`RELIC! ${d.item.name} — ${relicLine(d.item)}. Set it on a pedestal at home`, '#ffd23f'); logIcon(this, d.item.icon);
    } else if (d.kind === 'item') {
      addItem(pr, d.item.id, d.item.n || 1); this.toast(`Found ${ITEMS[d.item.id].name}`, '#e8d8a8'); logIcon(this, itemIcon(d.item.id));
    } else if (d.kind === 'goods') {
      pr.goods = pr.goods || {};
      pr.goods[d.item.idx] = (pr.goods[d.item.idx] || 0) + 1;
      this.toast(`Found ${d.item.name}`, '#e8d8a8'); logIcon(this, d.item.icon);
      tipEvent(this, 'goods');
    } else {
      if (pr.gear.length >= 80) { this.toast('Gear storage full (80)', '#ff8a8a'); return; }
      pr.gear.push(d.item);
      this.toast(`Gear! [${RANKS[d.item.tier]}] ${d.item.name}`, rankColor(d.item.tier)); logIcon(this, d.item.icon);      // auto-equip upgrades
      const upgraded = equipBest(pr);
      if (upgraded.includes(d.item)) { this.toast(`Equipped ${d.item.name} (upgrade)`, '#8fffd0'); this.refreshPlayer(); }
    }
    this.save();
  },
};
if (game.saved) game.menu.cur = 1;   // with a save, the title starts on CONTINUE: Enter carries on, it never starts a new hero by accident

// ---------------------------------------------------------------- scene updates
// keys pressed during a freeze frame count on the first frame after it
function flushPressBuf(w) {
  if (!w.pressBuf || w.hitStop > 0) return;
  for (const k of w.pressBuf) pressed.add(k);
  w.pressBuf = null;
}
function updateWorldScene(dt) {
  const w = game.world, p = w.player;
  flushPressBuf(w);
  if (game.net) { netRollKeys(game); netChatKeys(game); netEmoteKeys(game); if (isDown('Enter') && netNearDowned(game, w)) pressed.delete('Enter'); }   // online co-op: the quick-chat wheel, and Enter beside a fallen friend revives instead of talking (netparty.js)
  const safe = w.interior ? !w.dojoRoom : !w.cave && !w.rift && inTown(p.x);   // town and houses are peaceful: talk instead of attacking (the Dojo is for fighting; indoors, map coordinates mean nothing to inTown)
  const calm = safe && !w.rockCave && !w.rcRuins && !w.rcFight;   // a rock cave is entered like a house (its doors and Enter work as indoors), but it has monsters: you fight there
  if (w.dojoRoom && !w.dojo && hit('Enter') && townInteract(game, w)) return;   // the Dojo Master waits: Enter talks (and starts the match)
  if (hit('Tab', 'KeyI')) { game.openMenu(inventoryMenu(game)); return; }
  if (hit('KeyT') && game.net && netTradeKey(game, w)) return;   // trade with a friend beside you (online co-op: nettrade.js)
  if (hit('Escape') || clicked(MENU_CORNER.x, MENU_CORNER.y, MENU_CORNER.w, MENU_CORNER.h)) { game.openMenu(pauseMenu()); return; }   // pause: resume / main menu / exit
  if (hit('KeyM')) { game.openMenu(journeyMenu()); return; }
  if (storyTrackerH(game) && clicked(VW - 220, 14, 216, storyTrackerH(game) + 4)) { game.openMenu(journalMenu(game)); return; }   // THE STORY JOURNAL (storybeats.js)
  if (hit('KeyB')) { game.openMenu(diningMenu()); return; }   // MEAL TIME: the eating screen
  if (hit('KeyY')) { game.openMenu(titlesMenu()); return; }   // TITLES
  if (hit('KeyP') || clicked(SEASON.pill.x, SEASON.pill.y, SEASON.pill.w, SEASON.pill.h)) { game.openMenu(seasonMenu()); return; }   // THE SEASON
  if (hit('KeyX') || clicked(GLOG.pill.x, GLOG.pill.y, GLOG.pill.w, GLOG.pill.h)) { game.openMenu(logMenu()); return; }   // THE LOG
  if (hit('KeyZ') || clicked(CRAFT.pill.x, CRAFT.pill.y, CRAFT.pill.w, CRAFT.pill.h)) { game.openMenu(craftMenu()); return; }   // THE WORKSHOP
  if (hit('KeyO') || clicked(SETS.pill.x, SETS.pill.y, SETS.pill.w, SETS.pill.h)) { game.openMenu(setsMenu()); return; }   // CARD SETS
  if ((hit('KeyU') || clicked(TOWER.pill.x, TOWER.pill.y, TOWER.pill.w, TOWER.pill.h)) && !w.cave && !w.rift && w.overworld && !w.interior) { game.openMenu(towerMenu()); return; }   // THE ABYSS TOWER
  if (isDev(game.profile) && (hit('Backquote') || clicked(DEV_BTN.x, DEV_BTN.y, DEV_BTN.w, DEV_BTN.h))) { game.openMenu(devMenu()); return; }   // OmegaKingX's developer panel
  devTick(game, w);
  titlesTick(game, dt);
  if (hit(HERO_P.key) && !(partnerOf(game.profile) || {}).dead) { game.openMenu(partnerMenu()); return; }   // the Hero Partner (heropartner.js)
  if (hit('KeyN')) { if (petsOf(game.profile).length) { game.openMenu(petMenu()); return; } game.toast('No partner yet — adopt a dog with Loyal Hound at the Farm Board', '#c9c1a8'); }
  tipsTick(game, dt);
  hungerTick(game, w, dt);
  autoEatTick(game, w, dt);   // the Auto Feast farm skill
  petTick(game, w, dt);       // the dog's hunger
  dayTick(game, w, dt); restTick(game, dt); partnerBondTick(w, dt);
  if (hit('KeyH') && !w.cave && !w.rift && !leadingBlocks(game)) { game.goHub(); return; }
  if (!calm) beltInput(game);   // the item belt: 5–8, P, or a click
  if (hit('Enter') && !w.interior && vehParkedInteract(game, w)) return;   // get in the parked car (vehicles.js)
  if (safe && !w.interior && hit('Enter') && saleDoorEnter(game, w)) return;   // a house for sale (houses.js)
  if (typeof dimTick === 'function' && dimTick(game, w, safe, calm)) return;   // the Dimensional Farm's cards, by click or Enter (dimfarm.js)
  if (safe && !p.duelLive && (calm ? hit('Enter', 'KeyJ', 'KeyF', 'Space') : hit('Enter')) && (homeInteract(game, w) || townInteract(game, w))) return;   // (in a duel J swings)
  if (!safe && hit('Enter') && !w.interior && (wellInteract(game, w) || wellLuck(game, w))) return;   // a Windmill Hill well (wellquest.js)
  if (!safe && hit('Enter') && typeof tpInteract === 'function' && tpInteract(game, w)) return;   // a travel point or a goddess (travelpoints.js)
  if (!safe && hit('Enter') && storyNpcInteract(game, w)) return;   // someone a chapter sent you to find (storybeats.js)
  if (!safe && hit('Enter') && wandererInteract(game, w)) return;   // a traveller in the Wilds
  if (hit('Enter') && w.overworld && !w.interior && nodeGather(game, w)) return;   // a herb patch or ore vein (nodes.js)
  if (hit('Enter') && w.overworld && !w.interior && animalLead(game, w)) return;   // a wild animal to lead (animals.js)
  const inp = readPad(coopOn(game) ? coop1Map() : SOLO);   // (in co-op the arrows belong to Player 2: coop.js)
  chiTick(game, w, dt);   // the Ki gauge (chi.js)
  const mine = calm && !p.duelLive ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp;
  if (calm) p.layerReq = false;
  const drive = vehicleInput(game, w, mine);   // the 9 key, parking in town, no fighting at the wheel (vehicles.js)
  const p2in = coopInput(game, w, safe, dt);   // Player 2 (coop.js)
  const netIn = game.net && game.net.role === 'host' ? netGuestInputs(game, w, safe, dt) : null;   // online friends (net.js)
  // (your shadow, the last boss, plays as the arena's computer player: shadowself.js)
  stepWorld(w, dt, a => a === p ? drive : a.netGid ? ((netIn && netIn[a.netGid]) || NO_INPUT) : a.coop2 ? (p2in || NO_INPUT) : a.shadowSelf && !a.dead && !p.dead ? cpuInput(w, a, p, dt) : NO_INPUT);
  if (p.x === p.x && p.y === p.y) p.lastGoodPos = { x: p.x, y: p.y };   // SAFETY NET: a hero whose position turned NaN (a bad push or teleport) would break the camera,
  else { const g = p.lastGoodPos || { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY + 18 }; p.x = g.x; p.y = g.y; p.vx = p.vy = 0; if (!updateWorldScene.nanWarned) { updateWorldScene.nanWarned = true; console.warn('hero position was NaN: put back', g); } }   // and with it culling: the whole world drawn every frame
  vehicleAfter(game, w, dt); vehShieldTick(game, w, dt);   // a crash at full speed, the car's shield (vehicles.js)
  if (w.interior) { dojoTick(game, w, dt); updateInterior(game, w, dt, inp); return; }
  if (w.cave) { updateCave(game, w, dt); return; }
  if (w.rift) { updateRift(game, w, dt); return; }
  updateOverworld(game, w, dt);
  if (game.world === w && evilGateTick(game, w, dt)) return;   // the dark teleporter (evilgate.js)
  if (game.world === w) updateRandomChests(game, w, dt);
  if (game.world === w && updateCaves(game, w, dt)) return;
  if (game.world === w) { bgmTick(w); updateZoneEvents(game, w, dt); updateWanderers(game, w, dt); grandpaTick(game, w, dt); storyTick(game, w); dailyTick(game, w); trialTick(game, w); landmarkTick(game, w); sqTick(game, w); grandpaFade(game, w, dt); rentTick(game, w, dt); landlordFade(w, dt); safeTick(game, w, dt); sideTick(game, w, dt); }   // events, travellers, Grandpa, the rent
  if (game.world === w && w.overworld && !w.interior && zoneDoorTick(game, w, dt, inp)) return;   // the giant trees and the camps (tentfolk.js)
  if (safe && checkDoors(game, w, dt, inp)) return;
  if (p.x > w.bounds.x1 - 16) { p.x = w.bounds.x1 - 24; game.openMenu(arenaMenu()); }
}
function updateArenaScene(dt) {
  const w = game.world, A = game.arena;
  flushPressBuf(w);
  if (A.banner) {
    A.banner.t -= dt;
    if (A.banner.t <= 0) A.banner = A.banner.str.startsWith('Round') ? { str: 'FIGHT!', t: 650, t0: 650 } : null;   // ROUND n ... FIGHT!
  }
  if (A.ranked && !w.rankPrimed) { w.rankPrimed = true; for (const a of w.actors) if (a.cds && a.spells) { for (let i = 0; i < 3; i++) if (a.spells[i]) a.cds[i] = a.spells[i].cd; if (a.kind === 'player') a.layerCd = a.layerCdMax = layerCdOf(a) * RANKED_RULES.layerCd; } }   // ranked: every round opens with the spells and the Layer on cooldown (RANKED_RULES)
  if (A.state === 'match') {
    if (A.ranked) { if (!A.resolved) finishRanked(game, A.wins[0] === 2); stepWorld(w, dt, () => NO_INPUT); return; }
    if (hit('Enter')) game.goArena(A.p2, A.cpu);
    if (hit('Escape')) game.goHub();
    stepWorld(w, dt, () => NO_INPUT);
    return;
  }
  if (hit('Escape')) { if (A.ranked) { A.wins = [0, 2]; A.state = 'match'; } else game.goHub(); return; }   // leaving a ranked match = forfeit
  const frozen = A.banner && A.state === 'fight' && A.banner.str.startsWith('Round');
  stepWorld(w, dt, a => {
    if (frozen || A.state !== 'fight') return NO_INPUT;
    if (a === w.player) return readPad(PV1);
    if (A.training) return NO_INPUT;
    return A.cpu ? cpuInput(w, a, omrFoe(game, w, a), dt) : readPad(PV2);   // (omegaranked.js: the rival may turn on OmegaKingX)
  });
  if (A.training) { trainingTick(w, dt); if (w.player.dead || w.player.hp <= 0) { w.player.hp = w.player.maxHp; w.player.dead = false; } return; }   // (no rounds: the dummy never falls)
  if (A.state === 'fight') {
    const loser = omrLoser(game, w, A, dt);   // (omegaranked.js: with OmegaKingX in the match, a round is won only when he is down too)
    if (loser) {
      const winner = loser === w.player ? w.p2 : w.player, pose = omrPose(game, w, winner);
      A.wins[winner.pvp]++;
      pose.state = 'win'; pose.dir = 2; setAnim(pose, 'win', true);
      A.state = 'roundEnd'; A.timer = 2600;
      // K.O.: slow motion, a white flash and a heavy camera kick
      w.slowmo = 900; w.flash = { t: 0, dur: 320, col: '#ffffff' }; w.shake = Math.max(w.shake, 7);
      if (typeof SFX !== 'undefined') SFX.kill();
      A.banner = { str: 'K.O.!', sub: pose !== winner ? `${OMG.short} takes you down · the round is lost` : `${arenaName(winner.pvp)} wins the round`, t: 2400, t0: 2400 };
    }
  } else if (A.state === 'roundEnd') {
    A.timer -= dt;
    if (A.timer <= 0) {
      if (A.wins[0] === 2 || A.wins[1] === 2) { A.state = 'match'; }
      else {
        A.round++;
        game.world = makeArena(game, game.profile, A.p2, A.cpu);
        A.state = 'fight'; A.banner = { str: 'Round ' + A.round, sub: A.srNote || '', t: A.srNote ? 2400 : 1300, t0: A.srNote ? 2400 : 1300 };   // (srNote: the rival changed its cards, smartrival.js)
      }
    }
  }
}
// who is fighting: your hero's name, the ranked rival's name, or CPU / P2
function arenaName(side) {
  const A = game.arena, pr = game.profile;
  if (side === 0) return (pr && pr.look && pr.look.name) || 'P1';
  return A && A.ranked ? A.ranked.name : A && A.cpu ? 'CPU' : 'P2';
}
function stepWorld(w, dt, inputFor) {
  if (w.hitStop > 0) {   // frozen for impact — but remember every key pressed meanwhile (replayed when it ends)
    w.hitStop -= dt / HIT_STOP;
    if (pressed.size) w.pressBuf = new Set([...(w.pressBuf || []), ...pressed]);
    for (const a of w.actors) if (a.kind === 'player' && !a.dead) { const i = inputFor(a); if (i && i.dash) a.dashBuf = 200; }
    return;
  }
  if (w.slowmo > 0) { w.slowmo -= dt; dt *= 0.4; }
  const P = w.player;
  NPC_FAR.n++;
  let heroes = null;
  for (let ai = 0; ai < w.actors.length; ai++) {
    const a = w.actors[ai];
    // monsters far off-screen sleep until the hero comes near (keeps the big world fast)
    if (a.kind === 'monster' && !a.ally && P && Math.abs(a.x - P.x) > 520 && a.state === 'free') continue;
    // PHONE FRAME WORK (2026-11-28, item 3a): townsfolk more than NPC_FAR (1.5 screens) from every hero (you, a co-op partner, an
    // online friend) take their turn every NPC_FAR.every-th frame with the time gone by since (so they walk and animate as far in
    // the same time); near anyone they are updated every frame again, with any time still owed. Out in the Wilds ~100 of the
    // ~127 actors updated each frame were the towns' folk far behind. (The host sends friends only what is near them: net.js.)
    let d = dt;
    if (a.kind === 'npc' && P) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      let far = true;
      for (const h of heroes) if (Math.abs(a.x - h.x) <= NPC_FAR.x && Math.abs(a.y - h.y) <= NPC_FAR.y) { far = false; break; }
      if (far) { a.farDt = (a.farDt || 0) + dt; if ((NPC_FAR.n + ai) % NPC_FAR.every) continue; d = a.farDt; a.farDt = 0; }
      else if (a.farDt) { d = dt + a.farDt; a.farDt = 0; }
    }
    // OFF-SCREEN MONSTERS (2026-12-06, the user's lag report HCJRVW: ~60 monsters awake round the hero in the Wilds, their
    // thinking a big part of the phone's 18 ms frames). A monster outside the view of every hero (your camera, and the view round
    // any other hero: a co-op partner) takes its turn every other frame with the time gone by since, so it walks and attacks as
    // far in the same time; on screen it is updated every frame again, with any time still owed. Bosses and a monster being
    // swallowed by a black hole always run every frame.
    else if (a.kind === 'monster' && !a.ally && !a.boss && !a.sucked && P && !a.dead) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      if (monOffScreen(w, a, heroes)) { a.offDt = (a.offDt || 0) + dt; if ((NPC_FAR.n + ai) % MON_OFF.every) continue; d = a.offDt; a.offDt = 0; }
      else if (a.offDt) { d = dt + a.offDt; a.offDt = 0; }
    }
    if (a.state !== 'win') updateActor(w, a, d, inputFor(a)); else a.t += d;
  }
  updateEntities(w, dt);
}
const NPC_FAR = { x: WVW * 1.5, y: WVH * 1.5, every: 4, n: 0 };
const MON_OFF = { every: 2, m: 40 };
// hudLayer: draw() runs with ctx pointed at the HUD's own full-size canvas (same drawing scale), at most HUD_LAYER.ms apart, or at
// once when sig changes, the canvas size changes, or there is input this frame (a tap, a click, a held button, a key, typing:
// some HUD parts read the click while they draw). The kept picture is put over the screen every frame. HUD_LAYER.on = false
// draws the HUD straight onto the screen every frame, as before.
const HUD_LAYER = { on: true, ms: 50, c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };
const HUD_LAYER_B = { c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };   // (the rifts' second half: the trackers)
// HUD TILES (LAG REPORT XFVKAU, 2026-12-07, then BUILD IT): the HUD's kept picture was put over the whole screen every frame, and
// cleared whole at each redraw, though most of it is empty (the panels sit round the edges). While the HUD draws into it, every
// drawing call on its canvas marks the screen tiles (HUD_TILE.sz device px) its box covers: rectangles, pictures, text, paths
// (each point as it is added, through the transform of that moment), padded for line widths, shadows and filters. A call whose
// reach can't be known (a Path2D, a filter-free composite that changes pixels outside the shape) marks the whole screen. Only the
// marked tiles, joined into rectangles, are put down each frame and cleared at the next redraw. Too many rectangles, or most of
// the screen, and the picture is put down whole, as before. HUD_TILE.on = false: always whole. HUD_TILE.check(L) (tests): the
// count of drawn pixels outside the marked tiles (0 = nothing lost).
const HUD_TILE = { on: true, sz: 32, full: 0.6, maxRects: 40, fulls: 0, parts: 0,
  ops: new Set(['copy', 'source-in', 'source-out', 'destination-in', 'destination-atop']), fontPx: new Map() };
function hudTrack(L, W, H) {
  const S = HUD_TILE.sz, cols = Math.ceil(W / S), rows = Math.ceil(H / S);
  let k = L.tk;
  if (!k || k.cols !== cols || k.rows !== rows || k.W !== W || k.H !== H) {
    k = L.tk = { cols, rows, W, H, m: new Uint8Array(cols * rows), all: true, mt: null, on: false, hasP: false, p0x: 0, p0y: 0, p1x: 0, p1y: 0, rects: null };
    hudTrackHook(L);
  }
  return k;
}
function hudTrackHook(L) {
  const g = L.g, P = CanvasRenderingContext2D.prototype;
  if (g.__hudTrack) return; g.__hudTrack = true;
  const K = () => L.tk;
  for (const n of ['setTransform', 'resetTransform', 'transform', 'translate', 'scale', 'rotate', 'restore', 'reset']) {
    if (typeof P[n] !== 'function') continue;
    g[n] = function () { const k = K(); if (k) k.mt = null; return P[n].apply(this, arguments); };
  }
  const mt = k => k.mt || (k.mt = g.getTransform());
  const markDev = (k, x0, y0, x1, y1) => {
    if (k.all) return;
    if (!(x0 > -1e7 && y0 > -1e7 && x1 < 1e7 && y1 < 1e7)) { k.all = true; return; }
    if (x1 <= 0 || y1 <= 0 || x0 >= k.W || y0 >= k.H || x1 <= x0 || y1 <= y0) return;
    const S = HUD_TILE.sz, c0 = Math.max(0, Math.floor(x0 / S)), c1 = Math.min(k.cols - 1, Math.floor(x1 / S));
    const r0 = Math.max(0, Math.floor(y0 / S)), r1 = Math.min(k.rows - 1, Math.floor(y1 / S));
    for (let r = r0; r <= r1; r++) { const o = r * k.cols; for (let c = c0; c <= c1; c++) k.m[o + c] = 1; }
  };
  // the extra reach of this call's shadow and filter, in device px (-1: it changes pixels anywhere)
  const reach = () => {
    if (HUD_TILE.ops.has(g.globalCompositeOperation)) return -1;
    let pad = 2;
    if ((g.shadowBlur > 0 || g.shadowOffsetX || g.shadowOffsetY) && g.shadowColor !== 'rgba(0, 0, 0, 0)') pad += g.shadowBlur * 2 + Math.max(Math.abs(g.shadowOffsetX), Math.abs(g.shadowOffsetY)) + 2;
    const f = g.filter;
    if (f && f !== 'none') { let sum = 0; f.replace(/(-?[\d.]+)px/g, (m, v) => { sum += Math.abs(+v); return m; }); pad += sum * 3 * Math.max(1, mt(K()).a) + 8; }
    return pad;
  };
  const scaleOf = m => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  // a box in the drawing's own units, through the transform, padded
  const markUser = (k, x, y, w, h, pad) => {
    if (pad < 0) { k.all = true; return; }
    const m = mt(k), xa = Math.min(x, x + w), xb = Math.max(x, x + w), ya = Math.min(y, y + h), yb = Math.max(y, y + h);
    if (!m.b && !m.c) {
      const X0 = m.a * xa + m.e, X1 = m.a * xb + m.e, Y0 = m.d * ya + m.f, Y1 = m.d * yb + m.f;
      markDev(k, Math.min(X0, X1) - pad, Math.min(Y0, Y1) - pad, Math.max(X0, X1) + pad, Math.max(Y0, Y1) + pad); return;
    }
    let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
    for (let i = 0; i < 4; i++) { const px = i & 1 ? xb : xa, py = i & 2 ? yb : ya, X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
      if (X < ax) ax = X; if (X > bx) bx = X; if (Y < ay) ay = Y; if (Y > by) by = Y; }
    markDev(k, ax - pad, ay - pad, bx + pad, by + pad);
  };
  const live = () => { const k = K(); return k && k.on && !k.all ? k : null; };
  const wrap = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = live(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrap('fillRect', (k, a) => markUser(k, +a[0], +a[1], +a[2], +a[3], reach()));
  wrap('strokeRect', (k, a) => { const r = reach(); markUser(k, +a[0], +a[1], +a[2], +a[3], r < 0 ? r : r + g.lineWidth * scaleOf(mt(k))); });
  wrap('drawImage', (k, a) => {
    const im = a[0], r = reach();
    if (a.length >= 9) markUser(k, +a[5], +a[6], +a[7], +a[8], r);
    else if (a.length >= 5) markUser(k, +a[1], +a[2], +a[3], +a[4], r);
    else markUser(k, +a[1], +a[2], im.width || im.videoWidth || 0, im.height || im.videoHeight || 0, r);
  });
  const textBox = (k, a, stroke) => {
    let r = reach(); if (r < 0) { k.all = true; return; }
    const F = HUD_TILE.fontPx; let px = F.get(g.font); if (px === undefined) { const m = /(\d+(?:\.\d+)?)px/.exec(g.font); px = m ? +m[1] : 40; F.set(g.font, px); }
    let w = P.measureText.call(g, String(a[0])).width; if (a[3] !== undefined && +a[3] < w) w = +a[3];
    if (stroke) r += g.lineWidth * scaleOf(mt(k));
    markUser(k, +a[1] - w - px, +a[2] - px * 1.6, (w + px) * 2, px * 3.2, r);
  };
  wrap('fillText', (k, a) => textBox(k, a, false));
  wrap('strokeText', (k, a) => textBox(k, a, true));
  wrap('putImageData', (k, a) => { const im = a[0]; markDev(k, +a[1] - 1, +a[2] - 1, +a[1] + im.width + 1, +a[2] + im.height + 1); });
  // the path: its box in device px, grown as each point is added
  const pt = (k, x, y, r = 0) => {
    const m = mt(k); let ax, ay, bx, by;
    if (r) { const s = r * scaleOf(m), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; ax = X - s; bx = X + s; ay = Y - s; by = Y + s; }
    else { ax = bx = m.a * x + m.c * y + m.e; ay = by = m.b * x + m.d * y + m.f; }
    if (!k.hasP) { k.hasP = true; k.p0x = ax; k.p0y = ay; k.p1x = bx; k.p1y = by; return; }
    if (ax < k.p0x) k.p0x = ax; if (ay < k.p0y) k.p0y = ay; if (bx > k.p1x) k.p1x = bx; if (by > k.p1y) k.p1y = by;
  };
  const pts = (k, a, n) => { for (let i = 0; i + 1 < n; i += 2) pt(k, +a[i], +a[i + 1]); };
  // (the path is kept whether or not this redraw is being marked, so a fill just after the start sees all of it)
  const wrapP = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = K(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrapP('beginPath', k => { k.hasP = false; });
  wrapP('moveTo', (k, a) => pts(k, a, 2));
  wrapP('lineTo', (k, a) => pts(k, a, 2));
  wrapP('quadraticCurveTo', (k, a) => pts(k, a, 4));
  wrapP('bezierCurveTo', (k, a) => pts(k, a, 6));
  wrapP('arcTo', (k, a) => { pt(k, +a[0], +a[1], Math.abs(+a[4]) || 0); pt(k, +a[2], +a[3], Math.abs(+a[4]) || 0); });
  wrapP('arc', (k, a) => pt(k, +a[0], +a[1], Math.abs(+a[2]) || 0.001));
  wrapP('ellipse', (k, a) => pt(k, +a[0], +a[1], Math.max(Math.abs(+a[2]), Math.abs(+a[3])) || 0.001));
  const box = (k, a) => { const m = mt(k), x = +a[0], y = +a[1], w = +a[2], h = +a[3]; pt(k, x, y); pt(k, x + w, y); pt(k, x, y + h); pt(k, x + w, y + h); void m; };
  wrapP('rect', box);
  wrapP('roundRect', box);
  const usePath = (k, a, extra) => {
    if (a.length && typeof Path2D !== 'undefined' && a[0] instanceof Path2D) { k.all = true; return; }
    const r = reach(); if (r < 0) { k.all = true; return; }
    if (!k.hasP) return;
    const pad = r + extra; markDev(k, k.p0x - pad, k.p0y - pad, k.p1x + pad, k.p1y + pad);
  };
  wrap('fill', (k, a) => usePath(k, a, 0));
  wrap('stroke', (k, a) => usePath(k, a, g.lineWidth * scaleOf(mt(k)) * (g.lineJoin === 'miter' ? Math.max(1, g.miterLimit) : 1) + 2));
}
// (something took a marking call off the canvas, as drawWorld's seam fix does with drawImage: whole this time, and put back)
const HUD_TILE_NAMES = ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'fill', 'stroke', 'beginPath', 'moveTo', 'lineTo', 'arc', 'rect', 'setTransform', 'restore'];
function hudTrackIntact(L) {
  const g = L.g; for (const n of HUD_TILE_NAMES) if (!Object.prototype.hasOwnProperty.call(g, n)) { g.__hudTrack = false; hudTrackHook(L); return false; }
  return true;
}
// the marked tiles as rectangles (device px), or null when the picture should be put down whole
function hudRects(k) {
  if (k.all) return null;
  const S = HUD_TILE.sz, out = [], open = new Map(); let area = 0;
  for (let r = 0; r <= k.rows; r++) {
    const runs = new Set();
    if (r < k.rows) { const o = r * k.cols; for (let c = 0; c < k.cols; c++) if (k.m[o + c]) { let e = c; while (e + 1 < k.cols && k.m[o + e + 1]) e++; runs.add(c * 1000 + e); c = e; } }
    for (const [key, R] of open) if (!runs.has(key)) { out.push(R); open.delete(key); }
    for (const key of runs) {
      const R = open.get(key);
      if (R) R[3] += S;
      else { const c0 = Math.floor(key / 1000), c1 = key % 1000; open.set(key, [c0 * S, r * S, (c1 - c0 + 1) * S, S]); }
    }
  }
  for (const R of out) { R[2] = Math.min(R[2], k.W - R[0]); R[3] = Math.min(R[3], k.H - R[1]); area += R[2] * R[3]; }
  if (out.length > HUD_TILE.maxRects || area > HUD_TILE.full * k.W * k.H) return null;
  return out;
}
HUD_TILE.check = (L = HUD_LAYER) => {
  const k = L.tk; if (!k || !k.rects) return { whole: true };
  const d = L.g.getImageData(0, 0, k.W, k.H).data, inR = new Uint8Array(k.W * k.H);
  for (const [x, y, w, h] of k.rects) for (let j = y; j < y + h; j++) inR.fill(1, j * k.W + x, j * k.W + x + w);
  let out = 0, drawn = 0; for (let i = 0; i < inR.length; i++) if (d[i * 4 + 3]) { drawn++; if (!inR[i]) out++; }
  return { out, drawn, rects: k.rects.length, area: +(k.rects.reduce((s, R) => s + R[2] * R[3], 0) / (k.W * k.H)).toFixed(3) };
};
function hudLayer(now, sig, draw, L = HUD_LAYER) {
  if (!HUD_LAYER.on) return draw();
  const W = cv.width, H = cv.height;
  if (!L.c) { L.c = document.createElement('canvas'); L.g = L.c.getContext('2d'); }
  const sized = L.c.width !== W || L.c.height !== H; if (sized) { L.c.width = W; L.c.height = H; }
  const key = sig + '|' + (game.menu ? game.menu.type : '') + '|' + RES + '|' + W + 'x' + H;
  const input = mouse.click || mouse.down || pressed.size > 0 || typed.length > 0;
  L.frames++;
  if (sized || input || key !== L.sig || now - L.at >= HUD_LAYER.ms || now < L.at) {
    const g = L.g, keep = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    // (HUD TILES: only what the last redraw marked is cleared; whole when it was put down whole, or the size changed)
    const k = HUD_TILE.on ? hudTrack(L, W, H) : (L.tk = null);
    if (k && k.rects && !sized) { for (const R of k.rects) g.clearRect(R[0], R[1], R[2], R[3]); } else g.clearRect(0, 0, W, H);
    if (k) { k.m.fill(0); k.all = !hudTrackIntact(L); k.rects = null; k.hasP = false; }
    const t = keep.getTransform(); g.setTransform(t.a, t.b, t.c, t.d, t.e, t.f); g.imageSmoothingEnabled = keep.imageSmoothingEnabled;
    g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)'; g.font = keep.font; g.textAlign = keep.textAlign; g.textBaseline = keep.textBaseline;
    ctx = g;
    if (k) k.on = true;
    try { draw(); } catch (e) { if (k) k.all = true; throw e; } finally { ctx = keep; if (k) { k.on = false; if (!hudTrackIntact(L)) k.all = true; k.rects = hudRects(k); if (k.rects) HUD_TILE.parts++; else HUD_TILE.fulls++; } }
    L.at = now; L.sig = key; L.redraws++;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.imageSmoothingEnabled = false;
  const rs = HUD_TILE.on && L.tk ? L.tk.rects : null;
  if (rs) { for (const R of rs) ctx.drawImage(L.c, R[0], R[1], R[2], R[3], R[0], R[1], R[2], R[3]); } else ctx.drawImage(L.c, 0, 0);
  ctx.restore();
}
function monOffScreen(w, a, heroes) {
  const cam = w.cam, Z = w.zoom || ZOOM, vw = VW / Z, vh = VH / Z, M = MON_OFF.m;
  if (!cam || a.x > cam.x - M && a.x < cam.x + vw + M && a.y > cam.y - M && a.y < cam.y + vh + M + 40) return false;
  for (const h of heroes) if (h !== w.player && Math.abs(a.x - h.x) < vw / 2 + M && Math.abs(a.y - h.y) < vh / 2 + M + 40) return false;
  return true;
}

// ---------------------------------------------------------------- drawing
// the menus that cover the whole screen with their own picture: the world is not drawn under them (drawScene)
const SCENE_HIDDEN_BY = new Set(['inv', 'fusion']);
const titleHides = () => game.scene === 'title' && !!game.menu && game.menu.type === 'title' && typeof tcDraw === 'function';
// the overworld the hero is in (or stands inside a house, cave or rift of), made ready as the title's backdrop: the town with its
// villagers, and nothing of the fight: no monsters, helpers, shots, sparks, loot or black holes. null when there is none
function owForTitle(g) {
  const W = [g.world, g.outside, g.titleW].find(w => w && w.overworld && !w.interior && w.map && w.objects && w.player); if (!W || g.net) return null; if (W.title) return W;
  const w = Object.assign({}, W, newWorld(W.bounds), { blocked: W.blocked, title: true }), p = W.player;
  w.player = Object.assign({}, p, { alpha: 0, x: ALTAR_W.x, y: ALTAR_W.y + 40, vx: 0, vy: 0 });
  w.actors = W.actors.filter(a => a.kind === 'npc' && a !== p && !a.invader); w.actors.push(w.player);
  w.objects = W.objects.slice(); if (W.caves) w.caves = []; delete w.dread; delete w.cam; w.region = regionIndexAt(w.player.x); w.name = regionName(w.region);
  return w;
}
// the events that show the world as a picture of their own: no HUD over them (regression.js: the hand, the gate, the King)
// (2026-12-30, the user: "make sure no words overlap": the HUD's words showed through every page's dark glass, under its title and its key
// line. It now rests while any page is open; its picture comes back with the first frame after)
const HUD_HIDDEN_BY = { has: () => true };
function drawScene(now) {
  const w = game.world;
  ctx.fillStyle = '#160f09'; ctx.fillRect(0, 0, VW, VH);
  // (2026-12-26, lag report 4UX4EW: the title's magic circle covers the whole screen, titlecircle.js, so the town under it was never seen)
  if (titleHides()) return;
  if (game.scene === 'hub') { arenaBackdrop(now, 0.6); return; }   // the colosseum behind every hub screen
  if (!w) return;
  // (LAG REPORT 5ZJ98E, 2026-12-04: the inventory paints its own scenery over the whole screen (drawBookChrome, invscene.js), so the
  // world and HUD drawn under it were never seen: ~4.5 ms a frame on a PC, and the phone stalled up to 2.9 s with it open)
  if (game.menu && SCENE_HIDDEN_BY.has(game.menu.type)) return;
  let cam;
  if (game.scene === 'arena') cam = cameraFor(w, { x: (w.player.x + omrSeen(game, w).x) / 2, y: (w.player.y + omrSeen(game, w).y) / 2 });
  else cam = cameraFor(w, (game.net && netSpectateTarget(game, w)) || (coopOn(game) ? coopCamTarget(w) : w.player));   // (a downed online guest watches a friend: netquest.js)   // (in co-op, between you both)
  if (game.scene === 'title') cam = { x: Math.round(clamp(ALTAR_W.x - WVW / 2 + Math.sin(now / 6000) * 60, w.bounds.x0, w.bounds.x1 - WVW)), y: Math.round(ALTAR_W.y - WVH / 2 - 10) };
  const safe = game.scene === 'world' && (w.interior ? !w.dojoRoom && !w.rockCave && !w.rcFight : !w.cave && !w.rift && inTown(w.player.x));   // (a rock cave shows the fighting HUD)
  w.showTags = game.scene === 'world' && !safe;
  drawWorld(w, cam, w.bg, now);
  ctx.save(); ctx.scale(w.zoom || ZOOM, w.zoom || ZOOM); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  if (game.net && game.scene === 'world') { drawNetDuelRing(game, now); drawNetRevive(game, w, now); }   // a duel's ring, fallen friends (netduel.js, netparty.js)
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) { drawDoorHints(w, now); if (w.overworld) drawZoneDoors(w, now); }   // (the dark teleporter is drawn with the world, sorted by depth)
  if (w.interior && !w.dimFarm) text('▼ Exit', w.entry.x, w.entry.y + 10, 'rgba(255,233,168,0.8)', 7);
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) {
    text('◀ TO THE WILDS', TOWN_OX + VILLAGE.west[0] * T + 30, TOWN_OY + VILLAGE.west[1] * T - 14, '#ffd23f', 8);
    text('Fusion Fountain', ALTAR_W.x, ALTAR_W.y - 60, '#ffe9a8', 8);
  }
  ctx.restore();

  if (game.scene === 'world') {
    const p = w.player;
    drawDayNight(w, cam, now);
    drawWeather(w, now);
    // THE HUD AS A KEPT PICTURE (2026-12-06, the user's lag report HCJRVW, then BUILD IT): the panels, skill bar, item belt, clock,
    // pills and trackers were a third of the phone's drawing every frame. Out of rifts they are drawn into their own picture
    // (hudLayer below) at most HUD_LAYER.ms apart, and that picture is put down on the other frames; at once on any tap, click or
    // key, a menu opening or closing, or a change of place. A rift draws them as before (its overlay sits between them).
    const hudA = () => {
      drawHUD(p, 0, now, w.name);
      if (coopOn(game)) drawCoopHud(game, w, now);   // Player 2 (coop.js)
      else if (game.net && game.net.role === 'guest') netGuestHud(game, w, now);
      else if (game.net && game.net.role === 'host') netHostHud(game, w, now);   // your friends' panels (net.js)
      if (!w.interior && !(w.rift && w.rift.tower)) drawClock(now);   // (no day or night in the Abyss Tower: its shard counter sits there)
      drawZoneEventHud(game, now);
      if (!safe) drawSpellBar(p, SOLO.labels, VW / 2, VH - 44, now);
      if (!safe && !game.menu) drawItemBelt(game, now);   // potions and the like, right of the skill bar
      drawDogButton(game, now);   // the hound's own button (N)
      if (!game.menu) drawBuffList(p, game.profile, partnerOf(game.profile) && !partnerOf(game.profile).dead ? HERO_P.hud.y + HERO_P.hud.h + 4 : 76, now);   // every buff and debuff with its time left (buffbar.js)
      drawVehicleChip(game, now);   // (vehicles.js)
      drawSeasonPill(game, now); drawTowerPill(game, now); drawSetsPill(game, now); drawCraftPill(game, now); drawPartnerPill(game, now); drawPartnerHud(game, now); drawRelicHud(game, now); drawLogPill(game, now); drawLogFeed(game, now);   // (Well Rested and the boosts are rows of the buff list: buffbar.js)
    };
    const hudB = () => {
      if (!game.menu) { const dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; ctx.save(); ctx.translate(0, dy); drawStoryTracker(game, w, now); drawQuestTracker(game, now); ctx.restore(); drawReturnPointer(game, w, now); drawBossBar(game, w, now); }   // (in co-op the trackers sit under Player 2's HUD)
    };
    // (2026-12-07, lag report TDY4F9: rifts still ran at ~26 fps; there the two halves are kept pictures of their own, with the
    // rift's overlay drawn fresh between them, as before)
    if (game.menu && HUD_HIDDEN_BY.has(game.menu.type)) { /* (no HUD) */ } else if (w.rift) { const rs = `${safe}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}|rift`; hudLayer(now, rs, hudA); (w.rift.evil ? drawEvilOverlay : w.rift.raid ? drawRaidOverlay : w.rift.tower ? drawTowerOverlay : drawRiftOverlay)(w, now); hudLayer(now, rs, hudB, HUD_LAYER_B); }
    else hudLayer(now, `${safe}|${!!w.interior}|${!!w.cave}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}`, () => { hudA(); hudB(); });
    // (online: speech bubbles, the duel's names and countdown, the quick-chat and emote wheels, drawn fresh over the HUD each frame)
    if (game.net) { drawNetChatBubbles(game, w, now, cam); drawNetDuelHud(game, now); drawNetChatWheel(game, now); drawNetEmoteWheel(game); drawNetPq(game, w, now); drawNetSpectate(game, w); drawNetFishers(game, w, cam); drawNetRoll(game); }   // (speech bubbles on the screen layer: crisp, not stretched by the camera's zoom)   // a duel's names and countdown, the quick-chat wheel (netduel.js, netparty.js)   // an online guest: the host's panel, and their own fall (net.js)
    if (!game.menu && !game.levelFx && !game.holeBanner) drawBanner(game, now, Math.max(0, Math.min(50, now - (game.bannerLast || now)))); game.bannerLast = now;   // (an area banner waits for a level-up to finish)
    drawTip(game, now, Math.max(0, Math.min(50, now - (game.tipLast || now)))); game.tipLast = now;
    drawLevelUp(game, w, cam, now);
    drawTitleFx(game, now);   // a new title sweeps in
    drawHoleBanner(game, now);
    if (game.menu && HUD_HIDDEN_BY.has(game.menu.type)) { /* (no hints) */ } else if (game.net && game.net.role === 'guest') keyHints(game.visGuest ? ',: chat · .: emote · /: visit menu · Tab: inventory · Esc: go home' : ',: chat · Enter: talk · T: trade or duel · Tab: inventory · Esc: leave the room', VH - 11, '#cfe4ff');   // (a guest can't talk or go home from here: net.js)
    else if (safe) keyHints('Tab: inventory · Enter: talk · H: back to the Hub', VH - 11);   // (keycaps on a soft pill: hud.js)
    if (!game.menu) { drawMenuCorner(now); drawDevButton(game, now); }
  }
  if (game.scene === 'arena') {
    const A = game.arena;
    // (2026-12-25: both fighters' panels and skill bars, ~5 ms a frame, are a kept picture here too, like the world's HUD)
    hudLayer(now, `arena|${!!A.training}|${A.ranked ? 1 : 0}|${A.wins}|${arenaName(0)}|${arenaName(1)}`, () => {
    drawHUD(w.player, 0, now, `${arenaName(0)} · ${className(w.player.cls)}`); drawBuffList(w.player, game.profile, 72, now);   // (buffbar.js)
    if (A.training) { drawSpellBar(w.player, PV1.labels, VW / 2, VH - 44, now); drawTrainingPanel(w, now); }   // (training.js)
    else { drawHUD(w.p2, 1, now, `${arenaName(1)} · ${className(w.p2.cls)}`);
    drawSpellBar(w.player, PV1.labels, VW * 0.25, VH - 44, now);
    drawSpellBar(w.p2, PV2.labels, VW * 0.75, VH - 44, now); }
    if (!A.training) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      ctx.fillStyle = A.wins[i] > k ? '#ffd23f' : 'rgba(0,0,0,0.5)';
      ctx.fillRect(i === 0 ? 8 + k * 9 : VW - 15 - k * 9, 62, 7, 4);
    }
    });
    omrDraw(game, w, now);   // (omegaranked.js)
    if (A.banner) {
      const B = A.banner, k = 1 - B.t / (B.t0 || B.t || 1), pop = 1 + 0.9 * Math.max(0, 1 - k * 6);
      const ko = B.str === 'K.O.!', fight = B.str === 'FIGHT!';
      const up = B.sub && B.str.startsWith('Round') ? 22 : 0;   // (the note about changed cards stays clear of the fighters' heads)
      goldText(B.str.toUpperCase(), VW / 2, VH / 2 - 46 - up, (ko ? 36 : fight ? 30 : 22) * pop,
        ko ? { glow: 'rgba(255,60,40,0.9)', spacing: 4, cols: ['#ffffff', '#ffd860', '#ff3a1a', '#ffe8a0'] } : { glow: 'rgba(255,200,80,0.8)', spacing: 3 });
      if (B.sub) text(B.sub, VW / 2, VH / 2 - 18 - up, '#ffffff', 9);
    }
    if (A.state === 'match' && !A.ranked) {
      panel(140, 140, 360, 70, '#ffd23f');
      const win = A.wins[0] === 2 ? 0 : 1;
      headText(`${arenaName(win).toUpperCase()} WINS THE MATCH!`, VW / 2, 162, win === 0 ? '#ff8a7a' : '#7fc0ff', 18);
      text('Enter: rematch · Esc: back to the Hub', VW / 2, 190, '#e8e2cf', 10);
    }
  }
  if (w.spellName && w.spellName.keep && game.scene !== 'title') {   // (2026-12-27, the user: no skill names on screen; only the Dojo's own words, keep: true)
    const s = w.spellName;
    const sz = s.big ? 11 : 8.5, fit = Math.max(8, Math.min(sz, sz * (VW * 0.7) / Math.max(1, textW(s.str, sz))));   // long layered names shrink to fit
    if (s.cannon != null && s.life) drawCannonShout(s, now); else text(s.str, VW / 2, 84, s.col, fit);
  }
  if (game.scene === 'world') drawCannonWords(w, now);   // the Spirit Cannon's words climbing as it charges (hud.js)
  if (game.net && game.scene === 'world' && !game.menu) drawNetPartyArrows(game, w, now, cam);   // friends off screen: on top of everything (netparty.js)
}

// Picked-up cards fly in face-down, flip to reveal, then slide away (stacked top-right).
// new cards flip in at the right: a little smaller, and at most three at once (cozy, 2026-11-06; they were 76 by 118, all at once)
const REVEAL_LOOK = { w: 62, h: 96, max: 3 };
function drawReveals(dt, now) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'layerscene'].includes(game.menu.type);
  game.reveals.forEach((r, i) => {
    if (i >= REVEAL_LOOK.max) return;   // (the rest wait their turn: a big haul comes in three at a time)
    r.t += dt;
    if (full) return;
    const T = r.t, W = REVEAL_LOOK.w, H = REVEAL_LOOK.h;
    const inK = Math.min(1, T / 300), outK = Math.max(0, (T - 2300) / 300);
    const x = VW - 44 - i * (W + 8) + (1 - inK) * 80 + outK * 80, y = 124;
    const flip = Math.min(1, Math.max(0, (T - 300) / 450));
    ctx.save(); ctx.globalAlpha = Math.min(inK, 1 - outK);
    if (flip >= 0.5) {   // reveal burst
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const b = Math.max(0, 1 - (T - 525) / 500);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 60);
      rg.addColorStop(0, rankColor(r.card.tier, now)); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha *= 0.35 * b + 0.1; ctx.fillStyle = rg;   // (a gentle glow) ctx.fillRect(x - 60, y - 60, 120, 120);
      ctx.restore();
    }
    drawCardFlip(r.card, x, y, W, H, flip, now);
    ctx.restore();
  });
  game.reveals = game.reveals.filter(r => r.t < 2600);
}
// the message pills: cozy and brief (2026-11-06: softer, smaller, shorter, one new one at a time: sessionrecap.js TOAST_PACE)
const TOAST_LOOK = { life: 2600, size: 8.2, fill: 'rgba(46,28,18,0.72)', edge: 'rgba(255,214,150,0.5)' };
// (2026-12-31: a message too wide for the screen ran off both sides. It is wrapped now, and stays longer: its clock runs slower by its lines)
function toastLines(t, max) {
  const w = textW(t.str, TOAST_LOOK.size); if (w <= max) { t.lk = null; return (t.ln = [t.str]); }
  const k = max + ':' + Math.round(w); if (t.lk !== k) { t.lk = k; t.ln = wrap(t.str, max, TOAST_LOOK.size); }
  return t.ln;
}
function drawToasts(dt) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'gacha', 'layerscene', 'pause'].includes(game.menu.type);   // keep big screens clean (and the pause menu: news lines sat over RESUME; they are in the log)
  // (2026-12-31: on the hub they are read one after another on a line of their own at the foot, under INVADE and WORLD DAMAGE)
  if (game.scene === 'hub' && game.menu && game.menu.type === 'hub' && game.toasts.length) {
    const t = game.toasts[0], R = HUB_L.right, S = TOAST_LOOK, ls = toastLines(t, R.w - 20), str = ls[Math.min(ls.length - 1, Math.floor(t.t / S.life * ls.length))]; t.t += dt / ls.length; t.y = HUB_L.news;
    const w = Math.min(R.w, textW(str, S.size) + 16), cx = R.x + R.w / 2, k = Math.min(1, (R.w - 12) / textW(str, S.size)); ctx.save(); ctx.globalAlpha = clamp(Math.min((S.life - t.t) / 400, t.t / 200), 0, 1);
    ctx.fillStyle = 'rgb(46,28,18)'; rrect(ctx, cx - w / 2, t.y - 6, w, 12, 5); ctx.fill(); ctx.strokeStyle = S.edge; ctx.lineWidth = 0.6; rrect(ctx, cx - w / 2 + 0.3, t.y - 5.7, w - 0.6, 11.4, 4.7); ctx.stroke();
    ctx.translate(cx, t.y); ctx.scale(k, k); text(str, 0, 0, t.col === 'rainbow' ? '#ffd23f' : t.col, S.size); ctx.restore();
    game.toasts = game.toasts.filter(q => q.t < S.life); return;
  }
  game.toasts.forEach((t, i) => {
    if (full) { t.t += dt; return; }
    const ls = toastLines(t, VW - 40), LH = 11, more = q => (toastLines(q, VW - 40).length - 1) * LH; t.t += dt / ls.length;
    // each toast sits on a soft dark pill so it reads over any ground; it slides in from a little above, and when an older
    // one goes the rest glide up into place instead of jumping (a new one rises in from just below)
    const news = game.scene === 'hub' && game.menu && game.menu.type === 'hub' && typeof HUB_L !== 'undefined', j = i - Math.max(0, game.toasts.length - 2);   // on the hub: the newest two, in the news strip along the foot (pvp.js HUB_L)
    if (news && j < 0) return;
    // (2026-12-03: out in the world the pills start under the clock's banner and its rows, daynight.js HUD_TOP)
    const top = game.scene === 'world' && typeof hudTopOn === 'function' && hudTopOn() ? HUD_TOP.y + 5 : 70;
    // (2026-12-20: over the quest board and the story journal the pills sat on their headings: there they gather at the
    // window's foot (the board's: over its key hint, under the frame), the newest lowest, clear of its title and rows)
    // (2026-12-20, farm bug check) the farm's windows too: the seed list, My Chest, the campfire, the kitchen and the Farm Board
    const foot = game.menu && (game.menu.type === 'quest' ? QB.y + QB.h + 18 : game.menu.type === 'journal' ? JN.y + JN.h - 26 : game.menu.type !== 'hub' ? VH - 8 : null);   // (2026-12-30: now every page's: a message in the middle sat on the page's own words)
    const a = Math.min(1, (TOAST_LOOK.life - t.t) / 400, t.t / 200), ty = news ? HUB_L.news + j * 13 : foot ? foot - (game.toasts.length - 1 - i) * 13 - game.toasts.slice(i).reduce((n, q) => n + more(q), 0) : top + i * 13 + game.toasts.slice(0, i).reduce((n, q) => n + more(q), 0) + (game.scene === 'arena' ? 30 : 0);
    t.y = t.y == null ? ty + 6 : Math.abs(ty - t.y) > 60 ? ty : t.y + (ty - t.y) * Math.min(1, dt / 90);   // (a jump across the screen, into or out of the hub's strip, just snaps)
    ctx.globalAlpha = Math.max(0, a);
    const S = TOAST_LOOK, tw = Math.max(...ls.map(l => textW(l, S.size))) + 14, g = bigG() * 1.2, xh = more(t); ctx.fillStyle = foot ? 'rgb(46,28,18)' : S.fill; rrect(ctx, VW / 2 - tw / 2, t.y - 5 - g, tw, 10 + 2 * g + xh, 5); ctx.fill();   // a warm cocoa pill with a soft gold edge
    ctx.strokeStyle = S.edge; ctx.lineWidth = 0.6; rrect(ctx, VW / 2 - tw / 2 + 0.3, t.y - 4.7 - g, tw - 0.6, 9.4 + 2 * g + xh, 4.7); ctx.stroke();
    ls.forEach((l, q) => text(l, VW / 2, t.y + q * LH, t.col === 'rainbow' ? '#ffd23f' : t.col, S.size));
    ctx.globalAlpha = 1;
  });
  game.toasts = game.toasts.filter(t => t.t < TOAST_LOOK.life);
}

// a hero rebuilt from their profile (new gear, a level) keeps the fight state: the Layer skill (transcendence, cooldown,
// exhaustion), spell cooldowns, buffs, a dash or a stun, the car. Used by refreshPlayer and for an online Player 2 (net.js)
// (2026-12-24, the user: "protection card dissapear sometimes": the Layer Art too, lart, with its pace and the Great Sword's fuel,
// and One Man Army's field and buff. The Layer went on without them after any menu, level, title or new gear)
function keepFightState(old, fresh) {
  for (const k of ['dir', 'state', 'anim', 't', 'loop', 'z', 'vz', 'combo', 'comboT', 'tally', 'tallyN', 'tallyT', 'zs', 'zv', 'cds', 'fgauge', 'dead', 'driving', 'vDir', 'vStun', 'vSpd', 'vPrev', 'vWant', 'vFroze', 'steps', 'transcend', 'transcendMax', 'cannonCharge', 'layerCd', 'layerCdMax', 'lxpRun', 'exhausted', 'layerEl', 'layerSel', 'arcT', 'fusionUsed', 'layeredT', 'dashCd', 'dashing', 'dash', 'trail', 'castLen', 'invuln', 'chi', 'chiT', 'chiMax', 'chiAt', 'kiCharge', 'chiOn', 'chiLv', 'kiSurge', 'kiSurgeAt', 'stun', 'vx', 'vy', 'juggled', 'blockT', 'blockHeld', 'wellFed', 'heatT', 'sharpT', 'smokeT', 'buffAtk', 'status', 'sup', 'chance', 'duelId', 'duelLive']) if (old[k] !== undefined) fresh[k] = old[k];
  // (only while the Layer lasts: one cut short, by a duel say, leaves nothing behind)
  if (old.transcend > 0 && !old.dead) for (const k of ['lart', 'fsword', 'army', 'armyWorld', 'armyAtk', 'armyDef', 'armyGone']) if (old[k] !== undefined) fresh[k] = old[k];
}

// ---------------------------------------------------------------- loop
// B15 (2026-11-27): the menus' update and draw tables, made once instead of as two new objects (and a dozen closures) every
// frame. Each entry looks its function up by name when it runs, as the old per-frame tables did, so a function wrapped
// or replaced by a later script is still the one called; the arguments are the same three.
const MAIN_MENU_UPDATE = {
  title: (g, m2, d) => updateTitle(g, m2, d), class: (g, m2, d) => updateClass(g, m2, d), inv: (g, m2, d) => updateInventory(g, m2, d),
  fusion: (g, m2, d) => updateFusion(g, m2, d), arena: (g, m2, d) => updateArena(g, m2, d), dialog: (g, m2, d) => updateDialog(g, m2, d),
  login: (g, m2, d) => updateLoginBoard(g, m2, d), season: (g, m2, d) => updateSeason(g, m2, d), tower: (g, m2, d) => updateTowerMenu(g, m2, d),
  sets: (g, m2, d) => updateSets(g, m2, d), custom: (g, m2, d) => updateCustom(g, m2, d), charpick: (g, m2, d) => updateCharPick(g, m2, d),
  craft: (g, m2, d) => updateCraft(g, m2, d), glog: (g, m2, d) => updateLog(g, m2, d), credits: (g, m2, d) => updateCredits(g, m2, d),
  curio: (g, m2, d) => updateCurio(g, m2, d), ritual: (g, m2, d) => updateRitual(g, m2, d), sleep: (g, m2, d) => updateSleep(g, m2, d),
  homeward: (g, m2, d) => updateHomeward(g, m2, d), decor: (g, m2, d) => updateDecor(g, m2, d), decorplace: (g, m2, d) => updateDecorPlace(g, m2, d),
  trophies: (g, m2, d) => updateTrophies(g, m2, d), heropartner: (g, m2, d) => updateHeroPartner(g, m2, d),
  pstyle: (g, m2, d) => updatePartnerStyle(g, m2, d), evilpick: (g, m2, d) => updateEvilPick(g, m2, d),
  partnerwarn: (g, m2, d) => updatePartnerWarn(g, m2, d), gacha: (g, m2, d) => updateGacha(g, m2, d), quest: (g, m2, d) => updateQuestMenu(g, m2, d),
  journey: (g, m2, d) => updateJourneyMenu(g, m2, d), trials: (g, m2, d) => updateTrialsMenu(g, m2, d), tlfish: (g, m2, d) => updateFish(g, m2, d),
  tlforge: (g, m2, d) => updateForge(g, m2, d), tlduel: (g, m2, d) => updateDuel(g, m2, d), tlboard: (g, m2, d) => updateBoard(g, m2, d),
  tlcrier: (g, m2, d) => updateCrier(g, m2, d), tlbook: (g, m2, d) => updateFishBook(g, m2, d), hub: (g, m2, d) => updateHub(g, m2, d),
  vs: (g, m2, d) => updateVs(g, m2, d), pvpres: (g, m2, d) => updatePvpRes(g, m2, d), zones: (g, m2, d) => updateZones(g, m2, d),
  pause: (g, m2, d) => updatePause(g, m2, d), shop: (g, m2, d) => updateShop(g, m2, d), storage: (g, m2, d) => updateStorage(g, m2, d),
  pedestal: (g, m2, d) => updatePedestal(g, m2, d), kitchen: (g, m2, d) => updateKitchen(g, m2, d), plant: (g, m2, d) => updatePlant(g, m2, d),
  farm: (g, m2, d) => updateFarmMenu(g, m2, d), pantry: (g, m2, d) => updatePantry(g, m2, d), wardrobe: (g, m2, d) => updateWardrobe(g, m2, d),
  dining: (g, m2, d) => updateDining(g, m2, d), pet: (g, m2, d) => updatePetMenu(g, m2, d), campfire: (g, m2, d) => updateCampfire(g, m2, d),
  titles: (g, m2, d) => updateTitlesMenu(g, m2, d), travel: (g, m2, d) => updateTravel(g, m2, d), goddess: (g, mm, dt) => updateGoddess(g, mm, dt),
  buyhome: (g, m2, d) => updateBuyHome(g, m2, d), homepoint: (g, m2, d) => updateHomePoint(g, m2, d), journal: (g, m2, d) => updateJournal(g, m2, d),
  netmenu: (g, m2, d) => updateNetMenu(g, m2, d), ntrade: (g, m2, d) => updateNetTrade(g, m2, d), ntask: (g, m2, d) => updateNetAsk(g, m2, d),
  nduelask: (g, m2, d) => updateNetDuelAsk(g, m2, d), nrunask: (g, m2, d) => updateNetRunAsk(g, m2, d),
  layerscene: (g, m2, d) => updateLayerScene(g, m2, d), raid: (g, m2, d) => updateRaidMenu(g, m2, d), dev: (g, m2, d) => updateDev(g, m2, d),
  mbook: (g, m2, d) => updateMonsterBook(g, m2, d), dojoboard: (g, m2, d) => updateDojoBoard(g, m2, d),
  dojoroad: (g, m2, d) => updateDojoRoad(g, m2, d), market: (g, m2, d) => updateMarket(g, m2, d), mail: (g, m2, d) => updateMail(g, m2, d),
  echo: (g, m2) => updateEchoHall(g, m2), lvcards: (g, m2) => updateLevelCards(g, m2), asc: (g, m2) => updateAscMenu(g, m2),
  wrshop: (g, m2) => updateWrShop(g, m2), soulaltar: (g, m2) => updateSoulAltar(g, m2), rank: (g, m2) => updateRank(g, m2),
  heart: (g, m2) => updateHeart(g, m2)
};
const MAIN_MENU_DRAW = {
  title: (g, m2, t) => drawTitle(g, m2, t), class: (g, m2, t) => drawClass(g, m2, t), inv: (g, m2, t) => drawInventory(g, m2, t),
  fusion: (g, m2, t) => drawFusion(g, m2, t), arena: (g, m2, t) => drawArenaMenu(g, m2, t), dialog: (g, m2, t) => drawDialog(g, m2, t),
  login: (g, m2, t) => drawLoginBoard(g, m2, t), season: (g, m2, t) => drawSeason(g, m2, t), tower: (g, m2, t) => drawTowerMenu(g, m2, t),
  sets: (g, m2, t) => drawSets(g, m2, t), custom: (g, m2, t) => drawCustom(g, m2, t), charpick: (g, m2, t) => drawCharPick(g, m2, t),
  craft: (g, m2, t) => drawCraft(g, m2, t), glog: (g, m2, t) => drawLog(g, m2, t), credits: (g, m2, t) => drawCredits(g, m2, t),
  curio: (g, m2, t) => drawCurio(g, m2, t), ritual: (g, m2, t) => drawRitual(g, m2, t), sleep: (g, m2, t) => drawSleep(g, m2, t),
  homeward: (g, m2, t) => drawHomeward(g, m2, t), decor: (g, m2, t) => drawDecor(g, m2, t), decorplace: (g, m2, t) => drawDecorPlace(g, m2, t),
  trophies: (g, m2, t) => drawTrophies(g, m2, t), heropartner: (g, m2, t) => drawHeroPartner(g, m2, t),
  pstyle: (g, m2, t) => drawPartnerStyle(g, m2, t), evilpick: (g, m2, t) => drawEvilPick(g, m2, t),
  partnerwarn: (g, m2, t) => drawPartnerWarn(g, m2, t), gacha: (g, m2, t) => drawGacha(g, m2, t), quest: (g, m2, t) => drawQuestMenu(g, m2, t),
  journey: (g, m2, t) => drawJourneyMenu(g, m2, t), trials: (g, m2, t) => drawTrialsMenu(g, m2, t), tlfish: (g, m2, t) => drawFish(g, m2, t),
  tlforge: (g, m2, t) => drawForge(g, m2, t), tlduel: (g, m2, t) => drawDuel(g, m2, t), tlboard: (g, m2, t) => drawBoard(g, m2, t),
  tlcrier: (g, m2, t) => drawCrier(g, m2, t), tlbook: (g, m2, t) => drawFishBook(g, m2, t), hub: (g, m2, t) => drawHub(g, m2, t),
  vs: (g, m2, t) => drawVs(g, m2, t), pvpres: (g, m2, t) => drawPvpRes(g, m2, t), zones: (g, m2, t) => drawZones(g, m2, t),
  pause: (g, m2, t) => drawPause(g, m2, t), shop: (g, m2, t) => drawShop(g, m2, t), storage: (g, m2, t) => drawStorage(g, m2, t),
  pedestal: (g, m2, t) => drawPedestal(g, m2, t), kitchen: (g, m2, t) => drawKitchen(g, m2, t), plant: (g, m2, t) => drawPlant(g, m2, t),
  farm: (g, m2, t) => drawFarmMenu(g, m2, t), pantry: (g, m2, t) => drawPantry(g, m2, t), wardrobe: (g, m2, t) => drawWardrobe(g, m2, t),
  dining: (g, m2, t) => drawDining(g, m2, t), pet: (g, m2, t) => drawPetMenu(g, m2, t), campfire: (g, m2, t) => drawCampfireMenu(g, m2, t),
  titles: (g, m2, t) => drawTitlesMenu(g, m2, t), travel: (g, m2, t) => drawTravel(g, m2, t), goddess: (g, mm, now) => drawGoddess(g, mm, now),
  buyhome: (g, m2, t) => drawBuyHome(g, m2, t), homepoint: (g, m2, t) => drawHomePoint(g, m2, t), journal: (g, m2, t) => drawJournal(g, m2, t),
  netmenu: (g, m2, t) => drawNetMenu(g, m2, t), ntrade: (g, m2, t) => drawNetTrade(g, m2, t), ntask: (g, m2, t) => drawNetAsk(g, m2, t),
  nduelask: (g, m2, t) => drawNetDuelAsk(g, m2, t), nrunask: (g, m2, t) => drawNetRunAsk(g, m2, t),
  layerscene: (g, m2, t) => drawLayerScene(g, m2, t), raid: (g, m2, t) => drawRaidMenu(g, m2, t), dev: (g, m2, t) => drawDev(g, m2, t),
  mbook: (g, m2, t) => drawMonsterBook(g, m2, t), dojoboard: (g, m2, t) => drawDojoBoard(g, m2, t), dojoroad: (g, m2, t) => drawDojoRoad(g, m2, t),
  market: (g, m2, t) => drawMarket(g, m2, t), mail: (g, m2, t) => drawMail(g, m2, t), echo: (g, m2, t) => drawEchoHall(g, m2, t),
  lvcards: (g, m2, t) => drawLevelCards(g, m2, t), asc: (g, m2, n) => drawAscMenu(g, m2, n), wrshop: (g, m2, n) => drawWrShop(g, m2, n),
  soulaltar: (g, m2, n) => drawSoulAltar(g, m2, n), rank: (g, m2, n) => drawRank(g, m2, n), heart: (g, m2, n) => drawHeart(g, m2, n)
};
let last = performance.now();
let FRAME_ALL = 0;
function frame(now) {
  requestAnimationFrame(frame);   // asked for first, so an error in one frame can't stop the game for good
  // (FRAME RATE caps at the chosen rate, 2026-11-27: 60 ran at 90-120 on fast phone screens, hot and hungry for battery)
  if (now - last < ((typeof SET !== 'undefined' && SET.fps === 30) || (typeof QL !== 'undefined' && QL.steady) ? 29 : 15)) return;   // FRAME RATE 30 (settings.js; phones start there): every other screen frame is skipped, so a phone runs cooler
  const dt = Math.max(0, Math.min(50, now - last)); FRAME_ALL = now - last; last = now;   // (FRAME_ALL: the whole of it. Online the rest is played too: netlight.js)
  // SAFETY NET (2026-12-19, lag report DK6XA7: the dog page threw on every frame on a newer phone Chrome, so endFrameInput was never
  // reached; the last tap and keys stayed pressed and fired again each frame, flipping the tabs back and forth). A frame that throws
  // still forgets this frame's taps and keys (the error goes on to the console and the lag report, lagreport.js LAGE).
  let done = false;
  try { frameBody(now, dt); done = true; } finally { if (!done) { pressed.clear(); typed.length = 0; mouse.click = false; } }
}
// (FRAME_STEP: the step this frame is on, so an error with no stack, like a browser's colour error, still says where: lagreport.js)
let FRAME_STEP = '';
function frameBody(now, dt) {
  FRAME_STEP = 'update';
  if (!game.menu && game.scene === 'hub') game.menu = hubMenu();   // closing Deck / Summon / Versus returns to the hub
  const m = game.menu;
  // (2026-12-23, the user: "when i tape buy it double or triple clicks talking to merchant in raid room so i cant buy anything": the
  // YES / NO box was only answered by the screens that asked for it; the Raid Trader and the raid room never did, so it shut by itself.
  // Here it is answered over every menu, and over the world with no menu open: what is under it gets none of this frame's taps and keys)
  const asking = typeof zAskUpdate === 'function' && zAskUpdate(game);
  if (m) {
    if (!asking) MAIN_MENU_UPDATE[m.type](game, m, dt);
    // (2026-12-23, online stability item 14: a friend's bag or map open no longer stops their connection: netfeel.js)
    if (game.scene === 'world' && game.net && game.net.role === 'guest' && typeof netGuestMenuFrame === 'function') netGuestMenuFrame(game, dt);
    if (game.world && game.scene === 'title' && !titleHides()) { updateEntities(game.world, dt); for (const a of game.world.actors) if (a.kind === 'npc') updateActor(game.world, a, dt, NO_INPUT); }
  } else if (game.scene === 'world') { if (game.net && game.net.role === 'guest') netGuestFrame(game, dt); else updateWorldScene(dt); }   // (an online guest only draws the host's world: net.js)
  if (game.scene === 'world' && game.world && game.net && game.net.role === 'host') netHostTick(game, game.world, dt);   // (online co-op host: keeps talking to the guest even while a menu is open, net.js)
  // (2026-12-30, the user: "exiting bag takes me to hub menu for training": the hall read the same keys as the bag open over it, so the Esc or
  // BACK that closed the bag also left the hall. With any menu up at the start of the frame, training waits, as the world does)
  else if (game.scene === 'arena' && !(m && game.arena && game.arena.training)) updateArenaScene(dt);
  frameReset();   // (core.js: no leftover filter or blend from the last frame)
  // BOUNCING NAME TAGS (2026-12-13): the tags placed last frame are forgotten here, as each drawn frame starts (hud.js WTAG),
  // so a tag never dodges its own old copy when two frames are drawn between screen refreshes
  // (2026-12-25, CALM MENUS, perflight.js: a still page left alone is drawn every other frame; the picture simply stays)
  if (menuCalm(game, now, dt)) { playTick(game, dt); FRAME_STEP = ''; endFrameInput(); return; }
  if (typeof WTAG !== 'undefined') WTAG.rects.length = 0;
  FRAME_STEP = 'draw world';
  drawScene(now);
  const mm = game.menu;
  FRAME_STEP = 'draw menu';
  if (mm) MAIN_MENU_DRAW[mm.type](game, mm, now);
  FRAME_STEP = 'reveals and toasts';
  playTick(game, dt);   // the playtime clock (journey.js)
  dt += MCALM.owed; MCALM.owed = 0;   // (the time of the frames a calm menu left out)
  drawReveals(dt, now);
  drawToasts(dt);
  FRAME_STEP = '';
  endFrameInput();
}

// SMOOTHER START-UP (2026-11-29): the first world took ~8 s in one go, the loading screen frozen and the page deaf to taps. Most of
// it was work that depends only on the world seed and is kept once made: the tidy grid of water, bridges and paths (tidyworld.js
// tidyGridSteps, ~4 s) and the landmark and site checks of every area (landmarks.js lmStaticSteps, ~2 s). Here they are made
// first, a slice of ZCH_WARM.slice ms at a time with a breath for the loading screen after each (boot.js zchBreathe), and the
// message under the logo counts them up ("Building the world… 42%"). makeOverworld then finds them made: the same world as before.
// (PHONE START-UP, 2026-12-08: slices of 12 ms, each followed by a ~16 ms breath, left the user's phone waiting more than working;
// 32 ms slices keep the loading screen moving at about 20 frames a second and cut the breaths by more than half)
const ZCH_WARM = { slice: 32 };
async function zchWarmWorld() {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0))), status = document.getElementById('load');
  const jobs = [], seen = new Set();
  if (typeof tidyGridJob === 'function') jobs.push({ n: WILDS.h * Math.ceil(WILDS.w / ((typeof TIDY === 'object' && TIDY.stepTiles) || WILDS.w)), it: () => tidyGridJob() });
  if (typeof lmStaticSteps === 'function') {
    const want = R => { if (!R || seen.has(R)) return; seen.add(R); jobs.push({ n: R.h * Math.ceil(R.w / (typeof LM_STEP_TILES === 'number' ? LM_STEP_TILES : R.w)), it: () => lmStaticSteps(R) }); };
    // (the areas the landmarks look in, then every area that gets sites: the same ones planLandmarks and planSites ask about)
    try { for (let z = 0; z < LANDMARKS.length; z++) zoneAreas(z).slice(1, -1).filter(R => !isGoddessTown(R)).forEach(want); } catch (e) {}
    try { for (const R of REGIONS) if (R.zone != null && R.zone >= 0 && !R.town && !isGoddessTown(R) && SITES.pieces[R.zone]) want(R); } catch (e) {}
  }
  const total = jobs.reduce((a, J) => a + J.n, 0) || 1; let done = 0, t = performance.now(), shownPct = -1;
  const show = () => { const pct = Math.min(99, Math.floor(100 * done / total)); if (status && pct !== shownPct) { shownPct = pct; status.textContent = `Building the world… ${pct}%`; } };
  for (const J of jobs) {
    let it = null; try { it = J.it(); } catch (e) { it = null; }
    let k = 0;
    if (it) for (;;) {
      let r; try { r = it.next(); } catch (e) { console.warn('start-up warm-up:', e); break; }
      if (r.done) break;
      k++; done++;
      if (performance.now() - t > ZCH_WARM.slice) { show(); await breathe(); t = performance.now(); }
    }
    done += Math.max(0, J.n - k);
  }
  if (status) status.textContent = 'Building the world…';
  try { performance.mark('zch-warm'); } catch (e) {}
}
// then, once the title's world is built, the ground it shows (Hearthvale round the fountain, the hub's picture too): its chunks
// painted in slices (world.js bgJobRun, the idle painter's own steps) before the title appears, instead of all at once in the
// title's first frame. (After the world, not before: part of that ground is painted from what makeOverworld sets up.)
async function zchWarmGround(w) {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0)));
  try {
    const bg = w && w.bg; if (!bg || !bg.chunks || typeof bgJobRun !== 'function' || !waterRef()) return;
    const x0 = w.player.x - WVW, x1 = w.player.x + WVW;
    for (const ch of bg.chunks) {
      if (ch.c || ch.x >= x1 || ch.x + ch.w <= x0) continue;
      for (let n = 0; n < 3000 && !ch.c; n++) {
        if (!bgJobRun(bg, ch, ZCH_WARM.slice) && !ch.job) break;
        if (!ch.c) await breathe();
      }
      await breathe();
    }
  } catch (e) { console.warn('start-up ground:', e); }
}
preloadAll().then(idbBackupRestore).then(diskRestore).then(appFileRestore).then(zchWarmWorld).then(() => new Promise(r => setTimeout(r, 30))).then(() => {   // (a moment for the 'Building' line to show)
  // title backdrop: the town with villagers wandering
  game.profile = game.saved || newProfile(0);
  game.world = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
  game.world.player.alpha = 0;
  game.scene = 'title';
  game.profile = null;
  return zchWarmGround(game.world);
}).then(() => {
  let auto = false; try { auto = sessionStorage.getItem('zch_autostart') === '1'; sessionStorage.removeItem('zch_autostart'); } catch (e) {}
  // just made a new hero: their new world is ready. ONBOARDING 2/6: straight out of the front door, no lobby (firstday.js)
  if (auto && game.saved) { game.profile = game.saved; game.closeMenu(); if (typeof fdStartHere === 'function' && fdIsFresh(game.profile)) fdStartHere(game, {}); else game.goHub(); }
  { let sec = false; try { sec = sessionStorage.getItem('zch_secret') === '1'; sessionStorage.removeItem('zch_secret'); } catch (e) {}
    if (sec && game.profile) secretToast(game); }   // (the secret Assassin name, ui.js customDone)
  // J4: just switched hero slots (saveslots.js): an empty slot opens straight on choosing a new hero, a filled one says whose it is
  { let sw = null; try { sw = sessionStorage.getItem('zch_slotgo'); sessionStorage.removeItem('zch_slotgo'); } catch (e) {}
    if (sw && !auto) {
      if (!game.saved) { if (sw === 'new') game.menu = { type: 'class', cur: 0 }; game.toast(`Hero slot ${SAVE_SLOT.now} · a new hero begins here`, '#ffe9a8'); }
      else { if (game.menu && game.menu.type === 'title') game.menu.cur = 1; game.toast(`Hero slot ${SAVE_SLOT.now} · ${(game.saved.look && game.saved.look.name) || 'Hero'}, Lv ${game.saved.lv || 1}`, '#ffe9a8'); }
    } }
  if (game.diskRestored || SAVE_BOOT.from === 'backup') { game.toast(`Save restored from ${SAVE_BOOT.from === 'app' ? "the app's own copy" : SAVE_BOOT.from === 'backup' ? 'a backup' : 'disk'}: ${(game.saved.look && game.saved.look.name) || 'your hero'}, Lv ${game.saved.lv}`, '#8fffb0'); if (game.menu && game.menu.type === 'title') game.menu.cur = 1; }   // (CONTINUE picked)
  { const s = document.getElementById('load'); if (s) s.remove(); }
  requestAnimationFrame(frame);
  try { performance.mark('zch-title'); } catch (e) {}
  // SMOOTHER START-UP (2026-11-29): the hub's ADVENTURE picture of Hearthvale (pvp.js hubSnapshot) is made from this title world in
  // idle time once the title has settled, so the hub's first frame no longer builds a whole second world (~1.2 s). Leaving the
  // title for the hub before then makes it on the way, from the same world (one drawing, not a build).
  { const snapNow = () => { try { const W = game.world; if (typeof hubSnapshot === 'function' && !HUB_SNAP && !HUB_SNAP_TRIED && game.scene === 'title' && W && W.overworld && W.player) hubSnapshot(game, performance.now(), W); } catch (e) {} };
    setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(snapNow, { timeout: 3000 }); else snapNow(); }, 1500);
    const gh = game.goHub; game.goHub = function (...a) { snapNow(); const r = gh.apply(this, a); if (typeof loginWarmSoon === 'function') loginWarmSoon(this); return r; }; }
}).catch(e => {   // (start-up failed: say so instead of loading for ever, boot.js zchStuck)
  console.error(e); const s = document.getElementById('load');
  if (s && window.zchStuck) window.zchStuck(`${s.textContent} ${(e && e.message) || e}`);
});

window.GAME = game;


// E18 (2026-11-27): SHARP PIXELS. core.js fitCanvas stretches the canvas to fill the window by any fraction, which blurs the
// pixel art. Where the window allows, the canvas is shown at a whole-number multiple of its own pixels instead (one canvas pixel
// = 1, 2, 3... screen pixels, measured in device pixels so a phone's or a zoomed screen's pixel ratio counts), letterboxed in
// the dark page, when that loses less than PIXFIT.lose of the size; otherwise the full fit stays. It runs after core.js's own
// listeners (registered later), also on visualViewport resize and orientationchange, and then lets touch.js re-place its buttons.
// NATIVE RESOLUTION (2026-11-28): the canvas is now made at the screen's own pixel size at load (core.js RES_FIT), so the whole
// multiple is normally 1 (1:1, nothing resampled). The fitting itself moved to core.js resFit (placed on whole screen pixels;
// smoothly scaled, not square-pixel stretched, when no whole multiple fits within PIXFIT.lose); pixFit keeps its name and hooks.
const PIXFIT = { lose: 0.15, on: true };
function pixFit() { resFit(); }
fitCanvas = pixFit;
{
  let again = 0;
  const refit = () => { pixFit(); if (typeof TOUCH !== 'undefined' && TOUCH.refit) TOUCH.refit(); };
  // (a phone reports its new size a moment after it turns: fit again shortly after)
  const later = () => { refit(); clearTimeout(again); again = setTimeout(refit, 250); };
  addEventListener('resize', later); addEventListener('orientationchange', later);
  if (window.visualViewport) visualViewport.addEventListener('resize', later);
  try { new ResizeObserver(() => pixFit()).observe(document.documentElement); } catch (e) {}
  pixFit();
}
;
// ==== js/extrafx.js ====
'use strict';
// THE EXTRA EFFECTS IN PLAY (2026-11-26, the user chose them: "hits and crits" and "statuses and drops"). Small, calm effects
// from the free CC0 packs (tools/build_extra_fx.py -> assets/extra_fx.png, xf_*):
//   HITS      your melee hits leave a small hit spark, a crit a bigger one (combat.js dealDamage calls xfHit)
//   STATUSES  a foe set burning, poisoned, frozen, shocked or cracked gets a little burst of that element, once as it starts
//   DROPS     a rare drop (a card or gear of rank SS or more, or a relic) twinkles as it lands and now and then while it waits
const XF = { hitK: 0.6, critK: 0.9, rareTier: 7, twinkleMs: 2600,
  status: { fire: ['xf_hit_fire', 0.9], poison: ['xf_boom_toxic', 0.5], ice: ['xf_magic_ice', 0.6], lightning: ['xf_gv_spark', 0.5], earth: ['xf_hit_big', 0.6] } };
const xfPush = (w, key, x, y, k) => { const f = typeof vfxAt === 'function' && vfxAt(key, x, y, k); if (f && w && w.fx) w.fx.push(f); };
function xfHit(world, att, x, y, crit) {
  if (!att || att.kind !== 'player') return;
  xfPush(world, crit ? 'xf_hit_big' : 'xf_hit', x, y + 6, crit ? XF.critK : XF.hitK);
}
// statuses: the element's burst, only when the status starts (not every time it is topped up)
{ const base = applyStatus; applyStatus = (def, el, b, att) => {
  const s = def && def.status, was = s && (el === 'fire' ? !!s.burn : el === 'poison' ? !!s.poison : el === 'ice' ? s.freeze > 0 : el === 'lightning' ? s.shock > 0 : el === 'earth' ? s.crack > 0 : true);
  const r = base(def, el, b, att);
  const X = XF.status[el], w = window.GAME && GAME.world;
  if (!was && X && w && def && !def.dead) xfPush(w, X[0], def.x, def.y - 14 - (def.z || 0), X[1]);
  return r;
}; }
// rare drops: a twinkle as one lands, then every couple of seconds while it lies there
const xfRare = d => d && ((d.kind === 'card' || d.kind === 'gear') && d.item && (d.item.tier || 0) >= XF.rareTier || d.kind === 'relic' || (d.item && d.item.hl));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor);
  if (w && w.drops) for (const d of w.drops) {
    if (!xfRare(d)) continue;
    if (d.xfT == null) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_stars', d.x, d.y - 10, 0.6); }
    else if ((d.xfT -= dt) <= 0) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_twinkle', d.x + rand(-6, 6), d.y - 12 + rand(-4, 4), 1); }
  }
  return r;
}; }

;
// ==== js/lvslot.js ====
'use strict';
// THE LEVEL SLOT (2026-11-26, the user: "an extra slot just for level cards, only 1 equipped, and in the deck only 1"; chose
// key 5, now 0, and "level slot only"). A level card (hollowsoul.js, c.hl) never goes in Q/E/R: it has its own slot, cast with 4 (or
// a tap on its button left of the spell bar). At most ONE level card is in the deck, and that one IS the equipped one: putting
// another in (Add to Deck, a spell key, the dev button) swaps it for the one there (lvNormalize keeps the newcomer).
// pr.lvSlot = its uid. Its cooldown is kept by time (LV.readyAt), so a fresh hero actor (refreshPlayer) keeps it.
// (2026-11-27, the user: the slot and the item belt were "overlapping": both used 5, and the Thank You card's slime looked like a
// potion. Now its own key, 0, and the slot shows a small level-card block: the card's colours, an ∞ and its level.)
// (later the same day: 0 was also the sound's mute key, sfx.js, so the level card moved to 4; fusion select keeps C)
const LV = { key: 'Digit4', key2: 'Numpad4', label: '4', readyAt: 0, col: '#c9a8ff', gap: 8 };
const lvCard = pr => pr && pr.lvSlot && (pr.cards || []).find(c => c.uid === pr.lvSlot && c.hl) || null;
const lvIsLevel = (pr, u) => { const c = (pr.cards || []).find(x => x.uid === u); return !!(c && c.hl); };
// one level card in the deck (the newest wins), none in Q/E/R, and the slot is the one in the deck
function lvNormalize(pr) {
  if (!pr || !pr.deck) return;
  const inDeck = pr.deck.filter(u => lvIsLevel(pr, u));
  if (inDeck.length > 1) { const keep = inDeck.find(u => u !== pr.lvSlot) || inDeck[inDeck.length - 1]; pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u) || u === keep); }
  if (pr.spells) {
    const inSpells = pr.spells.filter(u => u && lvIsLevel(pr, u));
    if (inSpells.length) {   // a level card in Q/E/R (an older save, or a key pressed in the deck screen): it moves to its own slot
      pr.spells = pr.spells.map(u => u && lvIsLevel(pr, u) ? null : u);
      const u = inSpells[0];
      if (!pr.deck.includes(u)) { pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x)); pr.deck.push(u); }
      else pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x) || x === u);
    }
  }
  pr.lvSlot = pr.deck.find(u => lvIsLevel(pr, u)) || null;
}
// equip a level card: it takes the deck's level place (or an ordinary card's last place if the deck is full)
function lvEquip(game, uid) {
  const pr = game.profile; if (!lvIsLevel(pr, uid)) return false;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u));
  if (pr.deck.length >= deckMax(pr)) { const out = [...pr.deck].reverse().find(u => !pr.spells.includes(u)); if (!out) { game.toast('Deck is full — remove a card from the deck first', '#ff8a8a'); return false; } pr.deck = pr.deck.filter(u => u !== out); }
  pr.deck.push(uid); pr.lvSlot = uid; pr.spells = pr.spells.map(u => u === uid ? null : u);
  const c = pr.cards.find(x => x.uid === uid); game.toast(`${cardName(c)} → level slot (${LV.label})`, LV.col);
  if (game.refreshPlayer) game.refreshPlayer(); game.save(); return true;
}
// a level card sent to Q/E/R goes to the level slot instead
{ const base = equipSpell; equipSpell = (game, uid, slot) => lvIsLevel(game.profile, uid) ? lvEquip(game, uid) : base(game, uid, slot); }
// every save and every hero rebuild keeps the rules
{ const G = () => window.GAME; let wrapped = false;
  const wrap = () => { const g = G(); if (!g || wrapped) return; wrapped = true;
    const sv = g.save.bind(g); g.save = (...a) => { lvNormalize(g.profile); return sv(...a); };
    const rp = g.refreshPlayer.bind(g); g.refreshPlayer = (...a) => { lvNormalize(g.profile); return rp(...a); }; };
  (function wait() { if (G() && G().save && G().refreshPlayer) wrap(); else setTimeout(wait, 200); })(); }
// the card screen: a level card shows LEVEL SLOT (4) where the Q / E / R buttons would be
{ const base = cardPopupButtons; cardPopupButtons = (pr, c, m) => {
  const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
  const qer = B.filter(b => /^spell\d$/.test(b.act || '')); if (!qer.length) return B;
  const dh = B.find(b => b.head === 'DECK'), x = qer[0].x, y = qer[0].y, w = qer[qer.length - 1].x + qer[qer.length - 1].w - x, on = pr.lvSlot === c.uid;
  const head = B.find(b => b.head === 'SPELL SLOT'); if (head) head.head = 'LEVEL SLOT';   // (a level card goes in the deck by going in this slot, so its own DECK buttons go)
  return B.filter(b => !qer.includes(b) && b.act !== 'pickslot' && b.act !== 'deck' && b.head !== 'DECK' && b.act !== 'undeck').concat([{ label: on ? `Take out of the level slot` : `Equip to level slot (${LV.label})`, act: on ? 'lvoff' : 'lvslot', on, col: on ? '#ffb88a' : LV.col, x, y, w, h: 22, primary: !on }]);
}; }
{ const base = updateCardPopup; updateCardPopup = (game, m) => {
  const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl && !m.details) {
    const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lvslot' || x.act === 'lvoff'), pr = game.profile;
    if (b && (clicked(b.x, b.y, b.w, b.h) || hit(LV.key, 'Enter'))) {
      if (b.act === 'lvslot') lvEquip(game, c.uid);
      else { pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save(); }
      return;
    }
  }
  return base(game, m);
}; }
// CASTING with 5 (or a tap on the slot)
let lvTap = false;
function lvCast(game, w, a) {
  const pr = game.profile, c = lvCard(pr); if (!c) { floatText(w, a.x, a.y - 44, 'No level card in the level slot', '#aaa', 8); return; }
  const sp = cardSpell(c), now = performance.now();
  if (a.transcend > 0 || a.dead || a.state === 'down' || a.state === 'hurt') return;
  if (now < LV.readyAt) { LV.poke = now; return; }
  if (a.mp < sp.mp) { floatText(w, a.x, a.y - 44, 'Not enough MP', '#7fb6ff', 8); a.mpShort = { at: now, need: sp.mp }; return; }
  a.mp -= sp.mp; LV.readyAt = now + sp.cd * (1 - (a.cdr || 0) / 100); LV.castAt = now; LV.cdMax = sp.cd * (1 - (a.cdr || 0) / 100);
  // (the Training Hall's practice board logs the cast: training.js)
  if (typeof tpLog === 'function') tpLog(w, sp, '4');
  if (typeof TPRAC === 'object') TPRAC.lv = true;
  try { castSpell(w, a, sp, a.combo > 0 && a.comboT > 0 ? Math.min(10, a.combo) : 0); } finally { if (typeof TPRAC === 'object') TPRAC.lv = false; }
  lvSkillPose(a);
}
// THE HERO'S SPECIAL MOVE (2026-12-08, the user: "i dont think all the characters are using theyre full sprite attack
// animation"; BUILD IT): every hero sheet has a special move of its own (the 'skill' animation: the Paladin's charging leap,
// Lu's great slash, Daza's leap, Ecne's bazooka, a power burst for the others) that nothing played. A level card's big cast
// now plays it, whole, sped up to fit at most LV_POSE.max ms; the hero can't be hurt while it plays (it holds them in place).
// (heroes on a sheet of their own — Chef Daddy, OmegaKingX, the Archer, the Iron Sentinel — have no such frames: they keep the cast)
const LV_POSE = { max: 1100 };
function lvSkillPose(a) {
  const C = a && CLASSES[a.cls];
  if (!C || a.cannonCharge || a.kind !== 'player' || a.state !== 'cast' || a.dash || C.sheet || (C.bodySheet && !C.ownSkill) || C.mon) return;
  const A = actorAnims(a); if (!A.skill || !A.skill.some(s => s && s.length)) return;
  setAnim(a, 'skill'); const ms = castFit(a, 'skill', 0, LV_POSE.max);
  a.castLen = Math.max(a.castLen || 0, ms); fitAnim(a, 'skill', ms); a.invuln = Math.max(a.invuln || 0, a.castLen);
}
// where the level slot works: out in the world, and in the Training Hall's PRACTICE (2026-12-05, the user: "make sure level
// cards is also able to be used in training if unlocked"); duels and the other drills keep it resting (levelcast.js)
const lvSlotScene = (g, w) => !!g && (g.scene === 'world' || (g.scene === 'arena' && !!(w && w.train && w.train.practice)));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor), g = window.GAME;
  if (g && (LV.normT = (LV.normT || 0) - dt) <= 0) { LV.normT = 500; lvNormalize(g.profile); }   // (the rules hold even between saves)
  if (g && lvSlotScene(g, w) && !g.menu && w === g.world && w.player && (hit(LV.key, LV.key2) || lvTap)) lvCast(g, w, w.player);
  lvTap = false; return r;
}; }
// THE HUD: the level slot left of the spell bar, with its key under it; a tap on it casts
{ const base = drawSpellBar; drawSpellBar = (a, keysLbl, cx, y, now) => {
  base(a, keysLbl, cx, y, now);
  const g = window.GAME; if (!g || !lvSlotScene(g, g.world) || a !== (g.world && g.world.player)) return;
  const pr = g.profile, c = lvCard(pr), s = SLOT, gap = 5, side = 30 + 3 * s + 2 * gap, x = Math.min(cx - side - 10 - s - 8 - LV.gap, VW / 2 - 154 - s - 8), sy = y;   // (left of the ITEMS bring-back button, beltmove.js DESK_BTN at VW/2 - 154, so they never overlap)
  // (2026-12-09, the user: "make pet and number 4 lign up": the pet button, pet.js drawPetButton, sits just left of this slot)
  LV.hud = { x, y: sy, s, t: performance.now() };
  const sp = c && cardSpell(c), t = performance.now(), left = Math.max(0, LV.readyAt - t);
  const mp0 = monsterPreview; if (c) monsterPreview = (spId, bx, by, bw, bh, ...rest) => (spId === c.sp ? lvBlock(c, x, sy, s) : mp0(spId, bx, by, bw, bh, ...rest));   // (the card's block in place of its creature)
  try { skillSlot(x, sy, s, c, sp && sp.el, now, { cd: left > 0 && LV.cdMax ? left / LV.cdMax : 0, cdText: left > 0 ? (left / 1000).toFixed(1) : '', noMp: sp && a.mp < sp.mp,
    mp: sp ? sp.mp : null, key: LV.label, popT: LV.castAt, pokeT: LV.poke }); } finally { monsterPreview = mp0; }
  // (the goddess portrait that was drawn here for the goddess cards is replaced by the block for every level card)
  ctx.strokeStyle = LV.col; ctx.lineWidth = 1; rrect(ctx, x - 1.5, sy - 1.5, s + 3, s + 3, 4); ctx.stroke();   // (a violet ring: the level slot)
  if (!c) text('LEVEL', x + s / 2, sy + s / 2, 'rgba(200,170,255,0.5)', 5.5);
  if (clicked(x, sy, s, s)) lvTap = true;
}; }
// the level-card block: the card's own colours (hsInk), an ∞ on top and its level under it
function lvBlock(c, x, y, s) {
  const ink = typeof hsInk === 'function' ? hsInk(c) : { top: '#fff', mid: LV.col, line: '#1a0a2a' };
  ctx.save(); rrect(ctx, x + 1, y + 1, s - 2, s - 2, 3); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, hexA(ink.mid, 0.55)); g.addColorStop(1, ink.line);
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = hexA(ink.top, 0.5); ctx.lineWidth = 0.8; rrect(ctx, x + 3, y + 3, s - 6, s - 6, 2); ctx.stroke();
  if (typeof hsInfinity === 'function') hsInfinity(x + s / 2, y + s * 0.36, s * 0.22, Math.max(1, s * 0.07), ink.top);
  const L = `LV ${(c.hl && c.hl.lv) || 1}`; text(L, x + s / 2, y + s * 0.7, '#ffffff', fitSize(L, s - 6, 7, 5));
  ctx.restore();
}

;
// ==== js/arcana2gift.js ====
'use strict';
// (loaded after main.js, which defines updateWorldScene; the cards themselves are in arcana2.js)
// A GIFT TO TRY ONE: every hero (new or old) gets one of the New Arcana once, at rank C, after about ARCANA2_GIFT.wait ms out in the
// world with no monster close and no menu open (not as an online guest). It flips in like a summoned card, with a note.
const ARCANA2_GIFT = { wait: 8000, tier: 3, calm: 200 };
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME, pr = G && G.profile, w = G && G.world, p = w && w.player;
    // (FIRST 15 MINUTES, 2026-11-08: a brand-new hero used to get this 8 s into their first walk, with the 'gold dot' tip right
    // after, before summons or ranks meant anything. It now waits until SUMMON has opened (unlocks.js: Lv 6 or the first
    // Guardian) and for a quiet moment: no journey card, level-up or other card flipping in)
    if (pr && !pr.arcana2Gift && G.scene === 'world' && !G.menu && p && !p.dead && !(G.net && G.net.role === 'guest')
      && (typeof unlocked !== 'function' || unlocked(pr, 'summon')) && !G.goalCard && !G.levelFx && !(G.reveals && G.reveals.length)
      && !w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.hypot(a.x - p.x, a.y - p.y) < ARCANA2_GIFT.calm)) {
      G.a2T = (G.a2T || 0) + dt;
      if (G.a2T >= ARCANA2_GIFT.wait) {
        const c = makeCard(pick(Object.keys(ARCANA2)), ARCANA2_GIFT.tier); pr.arcana2Gift = c.sp;
        if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
        if (G.reveals) G.reveals.push({ card: c, t: 0 });
        G.toast(`A gift from the Card Oracle: ${SPECIES[c.sp].name}, one of ${Object.keys(ARCANA2).length} new Arcana · find the rest in Summons, hoards and from bosses`, '#d8c8ff');
        G.save();
      }
    }
    return r;
  };
}
// ARCANA COLLECTING: every Arcana kind you have ever held is remembered (pr.arcanaSeen, checked once a second out in the world,
// so a summon counts as soon as you step back out). Every tenth kind pays Summon coins (ARCANA_MILES.coins x the count: 10 coins
// at 10 kinds … 50 at 50), once each; a hero who already holds many is paid for each tenth they have passed. The Arcanist title
// comes at 30 kinds (titles.js picks it up). The Monster Book's ARCANA tab shows the next reward (arcanabook.js).
const ARCANA_MILES = { every: 10, coins: 1, title: 30 };
const arcanaSeenCount = pr => Object.keys((pr && pr.arcanaSeen) || {}).length;
function arcanaSeenTick(game) {
  const pr = game.profile; if (!pr) return;
  const S = pr.arcanaSeen = pr.arcanaSeen || {}, before = Object.keys(S).length;
  for (const c of [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])]) if (c && c.sp && SPECIES[c.sp] && SPECIES[c.sp].arcana && ARCANA_CARDS.includes(c.sp)) S[c.sp] = 1;
  if (Object.keys(S).some(id => ARCANA2[id]) && typeof tipEvent === 'function' && !(pr.tips && pr.tips.newmove)) tipEvent(game, 'newmove');   // (the first card with a gold dot: what it means)
  const n = Object.keys(S).length; if (n === before && (pr.arcanaPaid || 0) >= Math.floor(n / ARCANA_MILES.every) * ARCANA_MILES.every) return;
  let paid = pr.arcanaPaid || 0;
  for (let m = paid + ARCANA_MILES.every; m <= n; m += ARCANA_MILES.every) {
    const coins = m * ARCANA_MILES.coins; pr.coins = (pr.coins || 0) + coins; paid = m;
    game.toast(`Arcana collection: ${m} kinds! +${coins} Summon coins`, '#d8c8ff');
  }
  pr.arcanaPaid = paid; game.save();
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME;
    if (G && G.profile && G.scene === 'world' && !(G.net && G.net.role === 'guest')) { G.arcT = (G.arcT || 0) + dt; if (G.arcT >= 1000) { G.arcT = 0; arcanaSeenTick(G); } }
    return r;
  };
}
if (!TITLE_BY.arcanist) {
  const t = { id: 'arcanist', name: 'Arcanist', tier: 2, how: `Hold ${ARCANA_MILES.title} different Arcana (in all)`, prog: pr => [Math.min(ARCANA_MILES.title, arcanaSeenCount(pr)), ARCANA_MILES.title] };
  TITLE_LIST.push(t); TITLE_BY.arcanist = t; TITLE_PASSIVES.arcanist = ['mana', 'barrier', 'crit'];
}
// the deck grows with your level (deckplus.js deckMax): a toast the first time each new place opens
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME, pr = G && G.profile;
    if (pr && typeof deckMax === 'function' && G.scene === 'world') { const n = deckMax(pr); if (pr.deckMaxSeen == null) pr.deckMaxSeen = n; else if (n > pr.deckMaxSeen) { pr.deckMaxSeen = n; G.toast(`Your deck grows: it now holds ${n} cards`, '#ffd860'); G.save(); } }
    return r;
  };
}
// DRAW PILE (deckplus.js): the card coming next sits on a small dark label at the spell bar's top-left corner
{
  const dsb = drawSpellBar;
  drawSpellBar = (a, keysLbl, cx, y, now) => {
    const r = dsb(a, keysLbl, cx, y, now), G = window.GAME, pr = G && G.profile, w = G && G.world;
    if (pr && pr.drawPile && w && a === w.player && G.scene === 'world' && typeof drawPileInit === 'function') {
      drawPileInit(pr, a); const u = a.pile[0], c = u && pr.cards.find(q => q.uid === u);
      const t = c ? `NEXT: ${SPECIES[c.sp] ? SPECIES[c.sp].name : 'card'} · ${a.pile.length} in pile` : 'NEXT: — (deck has no more)', W = (30 + 3 * SLOT + 2 * 5) * 2, x0 = cx - W / 2 - 10, tw = textW(t, 7) + 10;
      ctx.fillStyle = 'rgba(22,15,9,0.92)'; rrect(ctx, x0, y - 24, tw, 12, 3); ctx.fill(); text(t, x0 + tw / 2, y - 18, '#ffd860', 7);
      const F = a.drawFlip, k = F ? (now - F.t) / 320 : 1;   // a card just drawn into a slot: the slot flips (a white sheen that narrows to its middle) for a third of a second
      if (k < 1) { const sx = cx - W / 2 + F.slot * (SLOT + 5), sw = SLOT * Math.abs(Math.cos(k * Math.PI)); ctx.save(); ctx.globalAlpha = 0.55 * (1 - k); ctx.fillStyle = '#ffffff'; rrect(ctx, sx + (SLOT - sw) / 2, y, sw, SLOT, 3); ctx.fill(); ctx.restore(); }
    }
    return r;
  };
}
// NEW CARD, NEW SYNERGY: when a card you pick up joins your deck and turns a synergy on, the gold synergy note follows; when your
// deck is full but the new card could finish a synergy by swapping out a spare card, a soft note says so (H on the Spell Deck page).
if (window.GAME && typeof deckFinishSwap === 'function') {
  const pk = GAME.pickup;
  GAME.pickup = function (d) {
    if (!d || d.kind !== 'card' || !this.profile || !d.item || d.item.fusion) return pk.call(this, d);
    const pr = this.profile, synB = deckSynText(deckSynergy(pr)), r = pk.call(this, d);
    try {
      if (pr.deck.includes(d.item.uid)) deckSynNote(this, synB);
      else if (pr.cards.includes(d.item)) { const B = deckFinishSwap(pr, [d.item]); if (B) this.toast(`${cardName(d.item)} could give you ${B.gain.map(synName).join(', ')} (H on the Spell Deck page finds the swap)`, '#9fe8ff'); }
    } catch (e) {}
    return r;
  };
}

;
//# sourceMappingURL=zch_27.js.map
