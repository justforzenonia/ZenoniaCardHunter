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
const NETWS = { inPoll: 250, maxBuf: 8 << 10, quick: [0, 250, 750, 1500, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 5000], hang: 3000, steady: 3000, offFor: 60000, ping: 1000, pingSnap: 200, dead: 2500, deadNow: 1000, busyMin: 300, busyMax: 1500, giveUp: 6, keep: 20000, profEvery: 10000, profSkip: new Set(['clock', 'playMs', 'playToday', 'playDays', 'hsTime', 'hungerAcc']) };
// tol: how far (seconds of running) a reported place may be from the host's own; slack: pixels on top; act: how long the invader's
// screen waits for the host to start a move before following it again
// lead: how far (seconds of running) the host may walk an invader on with their held keys past their last report
const NETP = { tol: 0.3, slack: 12, act: 800, swing: 1500, lead: 0.15, fresh: 400 };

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
      N.zIn = (N.zIn || Promise.resolve()).then(() => netUnsqueeze(ev.data)).then(t => {
        if (gone() || N.ws !== ws) return;
        const m = JSON.parse(t);
        netGuestSnap(game, N, m);
      }).catch(e => console.warn('net line', e));
      return;
    }
    try {
      const m = JSON.parse(ev.data);
      if (m && m.pong !== undefined) { netPong(N, L, m.pong); return; }
      if (m && m.z !== undefined && m.at === undefined) { N.wsZ = m.z === 1; L.pp = !!m.pp; if (L.pp) netPing(N); return; }
      if (N.role === 'host') { const G = m && N.guests[m.g]; if (G) { G.lastIn = performance.now(); NETR.okAt = G.lastIn; netHostInput(game, G, m.i); } }
      else { L.got++; netStat('got', ev.data.length); netGuestSnap(game, N, m); }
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
  return k && !/[?&](gid|hk)=/.test(path) && /^(hello|in|snap|leave|raidopen|invopen|invclose|ws)\?/.test(path) ? path + '&hk=' + k : path;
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
  const inside = !B || (px >= B.x0 + 8 && px <= B.x1 - 8 && py >= B.y0 + 16 && py <= B.y1 - 4);
  // (a wall: refused only for a step into one. A hero already standing in a blocked spot (pushed against a crate) may stand there
  // and step out, as combat.js moveBy lets them)
  const wall = w.blocked(px, py, a) && !w.blocked(a.x, a.y, a) && Math.hypot(px - a.x, py - a.y) >= 1;
  if (fair && inside && !wall) {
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
// (invader) where they stand rides with their keys
function netPredStamp(N, body) {
  const P = N.pred; if (!P || P.mode === 'host' || !P.me) return;
  body.px = Math.round(P.me.x * 10) / 10; body.py = Math.round(P.me.y * 10) / 10; body.pd = P.me.dir;
}
// (invader) a step on their own screen, the way combat.js playerFree walks a hero, without pushing anything (the host does that)
function netPredMove(w, a, dx, dy) {
  const stuck = w.blocked(a.x, a.y, a);
  if (stuck || !w.blocked(a.x + dx, a.y, a)) a.x += dx;
  if (stuck || !w.blocked(a.x, a.y + dy, a)) a.y += dy;
  const B = w.bounds; if (B) { a.x = clamp(a.x, B.x0 + 8, B.x1 - 8); a.y = clamp(a.y, B.y0 + 16, B.y1 - 4); }
}
// (invader) each frame after the snapshot is in: 'walk' moves the hero here, 'act' holds it while the host starts a move,
// 'host' follows the host's snapshots
function netPredStep(game, dt) {
  const N = game.net, w = game.world, me = w && w.player;
  if (!N || N.role !== 'guest' || !(game.invGuest || game.oraidGuest) || !me || me.netWho !== N.gid || N.lost || N.away) { if (N) N.pred = null; return; }
  let P = N.pred; if (!P || P.me !== me) P = N.pred = { me, mode: 'host', rj: me.rj || 0, moveT: 0, swing: null };
  const now = performance.now();
  if (P.swing && now - P.swing.at > NETP.swing) P.swing = null;
  if (P.mode === 'act' && now - P.at > NETP.act) P.mode = 'host';
  if (P.mode === 'host') {
    if (me.pv === 1 && me.state === 'free' && !me.dead && (me.rj || 0) === P.rj && !game.menu) { P.mode = 'walk'; P.moveT = 0; }
    else return;
  }
  if (P.mode !== 'walk') return;
  const pad = game.menu ? null : readPad(SOLO);
  if (pad && (pad.atk || pad.dash || pad.layer || pad.block || pad.layerHeld || pad.spell.some(Boolean))) {
    P.mode = 'act'; P.at = now; me.running = false; P.moveT = 0;
    if (pad.atk && !pad.dash && !pad.layer && !pad.spell.some(Boolean)) { setAnim(me, 'atk1'); me.state = 'attack'; P.swing = { anim: 'atk1', at: now }; }
    else setAnim(me, 'idle', true);
    return;
  }
  if (pad && (pad.mx || pad.my)) {
    me.dir = pad.mx ? (pad.mx > 0 ? 1 : 3) : (pad.my > 0 ? 2 : 0);
    P.moveT += dt; me.running = P.moveT > RUN.after;
    const n = Math.hypot(pad.mx, pad.my), sp = (me.pspd || speedOf(me)) * (me.running ? RUN.mul : 1) * Math.min(dt, 100) / 1000;
    netPredMove(w, me, pad.mx / n * sp, pad.my / n * sp);
    setAnim(me, 'walk', true);
  } else { P.moveT = 0; me.running = false; setAnim(me, 'idle', true); }
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const r = base(game, dt);
    try { netPredStep(game, dt); } catch (e) { console.warn('own steps', e); if (game.net) game.net.pred = null; }
    return r;
  };
}
// (invader) a snapshot doesn't pull their own hero back while they walk or wait for the host to start their move
{
  const base = netApply;
  netApply = (game, w, S, dt) => {
    const N = game.net, P = N && N.pred, me = P && w && w.player === P.me ? P.me : null;
    const keep = me && P.mode !== 'host' ? { x: me.x, y: me.y, dir: me.dir, anim: me.anim, t: me.t, loop: me.loop, state: me.state, running: me.running, animMul: me.animMul } : null;
    const myT = me ? me.t : 0, fresh = N && S !== N.applied;
    const r = base(game, w, S, dt);
    if (!me || w.player !== me) return r;
    if (fresh) {
      // (the host refused a place: its place stands, and walking on resumes from there)
      if ((me.rj || 0) !== P.rj) { P.rj = me.rj || 0; P.mode = 'host'; }
      // (hit, thrown, stunned: the host has them)
      else if (P.mode === 'walk' && me.pv !== 1) P.mode = 'host';
      // (the host started the move, or anything else that isn't standing free)
      else if (P.mode === 'act' && me.state !== 'free') P.mode = 'host';
    }
    if (P.mode !== 'host' && keep) { Object.assign(me, keep); return r; }
    // (the swing the invader's screen started at once runs on with its own clock while the host's is the same swing)
    if (P.swing) { if (me.anim === P.swing.anim) me.t = Math.max(me.t, myT); else P.swing = null; }
    return r;
  };
}

// ---- 3. STEADY ONLINE PLAY (2026-12-13, the user: "need a list of ways to improve the stability in online game play", then
// "build it 1-14"). Each part below says which item of that list it is.
// GAME VERSIONS (item 4): v is the online version this game speaks, min the oldest it still plays with. 2 is the open line and
// the invader's own steps (2026-12-12); a version 1 game (from before) still plays with it the old way. Raise v when messages
// change; raise min only when an older game could no longer play along (it is then told to update: tools/serve.py answers 426).
const NET_PROTO = { v: 3, min: 1 };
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
  netApi(`join?room=${N.room}&want=${N.gid}`, { profile: pr }).then(r => {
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
      if (s.ep !== P.ep || (s.ep === undefined && N.anyNext)) { N.io = null; N.wid = null; N.applied = null; N.pred = null; N.snap = null; netNote('new host heard'); }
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

// SMOOTH MOVEMENT (item 11, friend): everyone else is drawn a moment in the past (about 1.6 snapshots, 70-250 ms), sliding between
// the two snapshots around that moment, so snapshots arriving unevenly on mobile data don't show as jerks. When the snapshots
// run dry it glides on for at most NETI.ahead ms, then falls back to easing toward the newest place (net.js).
const NETI = { min: 70, max: 250, ahead: 100, keep: 10, jump: 160, stale: 600 };
function netInterpNote(N, s) {
  if (!s || s.at == null || s.away) return;
  const O = N.io = N.io || { offs: [], gap: 60, last: 0, off: 0 };
  O.offs.push(performance.now() - s.at); if (O.offs.length > 30) O.offs.shift();
  O.off = Math.min.apply(null, O.offs);
  if (O.last && s.at > O.last) O.gap = O.gap * 0.85 + Math.min(1000, s.at - O.last) * 0.15;
  O.last = s.at;
}
{
  const base = netApply;
  netApply = (game, w, S, dt) => {
    const N = game.net, fresh = N && S && S !== N.applied && !S.away;
    const r = base(game, w, S, dt);
    netTry('smooth', () => {
      if (!N || !N.io || !S || S.away) return;
      if (fresh && S.acts) for (const s of S.acts) {
        const a = N.acts[s.i]; if (!a) continue;
        const L = a._smp = a._smp || [], z = L[L.length - 1];
        if (z && Math.hypot(s.x - z.x, s.y - z.y) > NETI.jump) L.length = 0;
        if (!z || S.at > z.t) L.push({ t: S.at, x: s.x, y: s.y });
        if (L.length > NETI.keep) L.shift();
      }
      const O = N.io, P = N.pred, mine = P && P.mode !== 'host' ? P.me : null;
      const rt = performance.now() - O.off - Math.max(NETI.min, Math.min(NETI.max, O.gap * 1.6));
      for (const a of w.actors) {
        const L = a._smp; if (!L || L.length < 2 || a === mine) continue;
        const z = L[L.length - 1]; if (rt - z.t > NETI.stale) continue;
        if (rt >= z.t) {
          const y = L[L.length - 2], k = Math.min(NETI.ahead, rt - z.t) / Math.max(1, z.t - y.t);
          a.x = z.x + (z.x - y.x) * Math.min(1, k); a.y = z.y + (z.y - y.y) * Math.min(1, k); continue;
        }
        let i = L.length - 2; while (i > 0 && L[i].t > rt) i--;
        const p = L[i], q = L[i + 1], k = Math.max(0, Math.min(1, (rt - p.t) / Math.max(1, q.t - p.t)));
        a.x = p.x + (q.x - p.x) * k; a.y = p.y + (q.y - p.y) * k;
      }
    });
    return r;
  };
}
