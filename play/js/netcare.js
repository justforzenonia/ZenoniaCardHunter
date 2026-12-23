'use strict';
// THE CONNECTION'S OWN NOTES (2026-12-23, ONLINE_STABILITY_LIST.md, the user: "just played with someone its in the lag report when i
// played with him and the stability was still bad"; BUILD IT: first batch). Items 1 and 17.
//   NOTES   while online, every 5 s one row: the ping (middle and worst), the longest wait between two pictures, how many came and
//           went and how big, how many were skipped as the upload was full. Beside them what happened and when: a line lost or dead,
//           how long until it was back, the phone's network changing, the host gone, a room taken over. They ride in every lag report
//           (rep.net; tools/lag_fetch.py prints them), kept over the reloads that joining and taking over a room do. The last day only,
//           with the room's code (so both players' reports can be laid side by side) and nobody's name.
//   PHONE   the phone says when its network changes or comes back: the line is asked at once, or opened again at once, instead of
//           waiting to find out.
const NETC = { every: 5000, maxRows: 240, maxEv: 160, keep: 864e5, store: 'zch_net', rows: [], ev: [], acc: null, at: 0, room: '', dirty: false, saveAt: 0, type: '' };
try { const S = JSON.parse(localStorage.getItem(NETC.store) || 'null'); if (S && Date.now() - S.at < NETC.keep) { NETC.rows = (S.rows || []).filter(r => Date.now() - r[0] < NETC.keep); NETC.ev = (S.ev || []).filter(e => Date.now() - e[0] < NETC.keep); } } catch (e) {}
function netCareNote(kind, more) {
  NETC.ev.push([Date.now(), String(kind).slice(0, 40), more == null ? '' : String(more).slice(0, 60)]); if (NETC.ev.length > NETC.maxEv) NETC.ev.shift();
  NETC.dirty = true;
}
const netCareNew = () => ({ rtt: [], got: 0, gotB: 0, gap: 0, last: 0, sent: 0, sentB: 0, skip: 0 });
function netCareStat(k, v) {
  const A = NETC.acc = NETC.acc || netCareNew();
  if (k === 'rtt') A.rtt.push(v);
  else if (k === 'skip') A.skip++;
  else if (k === 'sent') { A.sent++; A.sentB += v || 0; }
  else if (k === 'got') { const now = performance.now(); if (A.last) A.gap = Math.max(A.gap, now - A.last); A.last = now; A.got++; A.gotB += v || 0; }
}
setInterval(() => {
  const G = window.GAME, N = G && G.net, now = performance.now();
  if (!N) { if (NETC.room) { netCareNote('left the room'); NETC.room = ''; } NETC.acc = null; NETC.at = now; if (NETC.dirty) netCareSave(); return; }
  if (N.room !== NETC.room) { NETC.room = N.room; netCareNote(N.role === 'host' ? 'hosting' : 'joined', N.room); }
  if (now - NETC.at < NETC.every) return;
  const A = NETC.acc || netCareNew(), held = NETC.at ? now - NETC.at : 0; NETC.at = now;
  // (a picture that has not come yet counts as a wait too)
  if (N.role === 'guest' && A.last) A.gap = Math.max(A.gap, now - A.last);
  const R = A.rtt.sort((a, b) => a - b), n = N.role === 'host' ? 1 + Object.keys(N.guests || {}).length : N.or ? N.or.n || 0 : 0;
  // [time, host 1 / friend 0, players, ping, worst ping, longest wait for a picture, pictures in, KB in, pictures out, KB out, skipped, on the line 1 / requests 0]
  NETC.rows.push([Date.now(), N.role === 'host' ? 1 : 0, n, R.length ? Math.round(R[R.length >> 1]) : -1, R.length ? Math.round(R[R.length - 1]) : -1, Math.round(A.gap), A.got, +(A.gotB / 1024).toFixed(1), A.sent, +(A.sentB / 1024).toFixed(1), A.skip, N.wsUp ? 1 : 0]);
  if (NETC.rows.length > NETC.maxRows) NETC.rows.shift();
  if (held > 9000) netCareNote('the game stood still', `${Math.round(held / 1000)} s`);
  NETC.acc = Object.assign(netCareNew(), { last: A.last }); NETC.dirty = true;
  if (now - NETC.saveAt > 30000) netCareSave();
}, 1000);
function netCareSave() { NETC.dirty = false; NETC.saveAt = performance.now(); try { localStorage.setItem(NETC.store, JSON.stringify({ at: Date.now(), rows: NETC.rows, ev: NETC.ev })); } catch (e) {} }
addEventListener('pagehide', () => { if (NETC.dirty) netCareSave(); });
document.addEventListener('visibilitychange', () => {
  if (window.GAME && GAME.net) netCareNote(document.hidden ? 'the game was hidden' : 'the game is back');
  if (document.hidden && NETC.dirty) netCareSave();
});
// (lagreport.js: what the connection did, in every report; a report can be sent for it alone, with LAG REPORT never turned on)
const netCareAny = () => NETC.rows.length > 0;
function netCareReport() {
  if (!NETC.rows.length && !NETC.ev.length) return null;
  const c = navigator.connection || {};
  return { now: Date.now(), type: NETC.type || c.type || '', eff: c.effectiveType || '', rtt: c.rtt || 0, down: c.downlink || 0, rows: NETC.rows.slice(), ev: NETC.ev.slice() };
}
// ---- THE PHONE'S NETWORK CHANGED (item 17)
function netCareShift(type, back) {
  const was = NETC.type; NETC.type = type || was;
  if (!back && was === NETC.type) return;
  const N = window.GAME && GAME.net; if (!N) return;
  netCareNote(back ? 'the internet is back' : 'the network changed', back ? type || '' : `${was || '?'} to ${NETC.type}`);
  if (type === 'none') return;
  N.shakyTill = performance.now() + 4000; N.wsFails = 0; N.wsRetryAt = 0;
  if (N.line) { N.line.pings.length = 0; netPing(N); }
}
addEventListener('online', () => netCareShift(NETC.type === 'none' ? '' : NETC.type, true));
addEventListener('offline', () => { if (window.GAME && GAME.net) netCareNote('the internet is gone'); });
try { const c = navigator.connection; if (c && c.addEventListener) { NETC.type = c.type || ''; c.addEventListener('change', () => { if (c.type) netCareShift(c.type); }); } } catch (e) {}
// (the Android app hears it from the phone itself: ZenNetPlugin.java. While online it also keeps the Wi-Fi from napping between
// messages, Android's own low-delay mode for games, item 75)
{
  const plug = typeof appPlugin === 'function' ? appPlugin('ZenNet') : null; let on = null;
  if (plug) {
    try { plug.addListener('net', e => { if (e && e.type) netCareShift(e.type); }); } catch (e) {}
    setInterval(() => {
      const want = !!(window.GAME && GAME.net) && !document.hidden; if (want === on) return; on = want;
      try { Promise.resolve(plug.fast({ on: want })).then(r => { if (want) netCareNote('fast Wi-Fi', r && r.mode); }, () => {}); } catch (e) {}
    }, 1000);
  }
}
