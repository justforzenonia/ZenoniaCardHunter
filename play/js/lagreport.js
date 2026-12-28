'use strict';
// LAG RECORDER (2026-11-28; the user plays on an Android phone and says it still lags). SETTINGS ▸ DISPLAY ▸ LAG REPORT turns it
// on (kept in SET.lagRec, so it also records from the next start). While it is on:
//   - every browser frame is timed (the gap between frames, as js/fpsmeter.js does) and so is the time spent inside the game's
//     own frame() (wrapped below). A frame whose gap or work is over LAG.hitchMs is a HITCH, kept with what was going on:
//     the scene, the open menu, the place (zone, town, cave, interior, rift), monsters and effects alive, a spell cast, a black
//     hole open, the vehicle, the idle-time jobs that ran just before it (perfmemo.js PWARM and the others: requestIdleCallback
//     is wrapped to time them; one over LAG.idleLongMs is kept on its own list with its function name), and the JS heap.
//   - the browser's own long tasks (PerformanceObserver 'longtask', where the phone has it) are listed too.
//   - a small chip in the bottom-left corner (beside the move stick on touch) says "● REC  fps · hitches" (a DOM box, never over the HUD's panels).
//   Only the last LAG.max hitches are kept (a ring), with small counters per scene and per zone. Nothing names the player:
//   the hero is only its level, class and zone. SEND LAG REPORT posts it to the game server (tools/serve.py /lag/report), which
//   answers with a short code the player passes on; tools/lag_fetch.py CODE reads it back. If the server does not answer, the
//   report is copied to the clipboard instead. What was recorded is kept over a restart (localStorage, written when the page hides).
const LAG = { hitchMs: 34, idleLongMs: 12, max: 400, maxIdle: 150, maxLong: 150, maxHeap: 120, store: 'zch_lagrec',
  on: false, t0: 0, recMs: 0, runs: 0, ring: [], idle: [], long: [], heap: [], by: {}, zones: {},
  frames: 0, drawn: 0, hitches: 0, h60: 0, h100: 0, worst: 0, workMax: 0,
  prevNow: 0, prevWork: 0, drew: false, castNow: '', castPrev: '', idleRun: [], lastIdle: null,
  gaps: [], works: [], hz: 0, hzAt: 0,
  key: '-', zone: '-', keyAt: 0, sec: { t: 0, n: 0, fps: 0 }, chip: null, tick: 0, obs: null, code: null, copyNext: false, busy: false };
// FRAME ERRORS (2026-12-19, after report DK6XA7: the dog page threw on every frame on the player's phone and the report could only
// show it as 0.8 fps, not which line). Every uncaught error is kept, recording on or off: its message, the top of its stack, the
// place and menu, how many times and when first and last. The same error counts up instead of filling the list (20 kinds at most).
// Kept over a restart (localStorage zch_frameerr) and sent with the lag report (rep.frameErr); lag_fetch.py prints them.
const LAGE = { list: [], max: 20, store: 'zch_frameerr', dirty: false };
try { LAGE.list = JSON.parse(localStorage.getItem(LAGE.store) || '[]') || []; } catch (e) { LAGE.list = []; }
function lagErr(err, msg) {
  try {
    const m = String(msg || (err && err.message) || err || '?').slice(0, 300);
    const st = (err && err.stack ? String(err.stack).split('\n').slice(1, 6).map(l => l.trim().replace(/^at /, '').replace(/\?v=[^:]*/, '').replace(/https?:\/\/[^/]+\//, '')) : []).join(' < ').slice(0, 600);
    const k = m + '|' + (st.split(' < ')[0] || (typeof FRAME_STEP === 'string' ? FRAME_STEP : '')), now = Date.now();
    let e = LAGE.list.find(x => x.k === k);
    const G = window.GAME, M = G && G.menu;
    if (e) { e.n++; e.last = now; }
    else {
      e = { k, msg: m, stack: st, n: 1, first: now, last: now, where: (G ? G.scene || '-' : '-') + (M ? ' / menu ' + M.type + (M.tab != null ? ' tab ' + M.tab : '') + (M.kind ? ' ' + M.kind : '') : '') + (typeof FRAME_STEP === 'string' && FRAME_STEP ? ' · in ' + FRAME_STEP : '') };
      LAGE.list.push(e); if (LAGE.list.length > LAGE.max) LAGE.list.shift();
      lagErrSave(); return;
    }
    LAGE.dirty = true;
  } catch (x) {}
}
function lagErrSave() { LAGE.dirty = false; try { localStorage.setItem(LAGE.store, JSON.stringify(LAGE.list)); } catch (e) {} }
addEventListener('error', ev => { if (ev && (ev.error || ev.message) && !(ev.target && ev.target !== window)) lagErr(ev.error, ev.message); });
addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; if (r && (r instanceof Error)) lagErr(r); });
setInterval(() => { if (LAGE.dirty) lagErrSave(); }, 5000);
addEventListener('pagehide', () => { if (LAGE.dirty) lagErrSave(); });
// ---------------------------------------------------------------- the settings rows (DISPLAY, under FRAME RATE)
{
  const rows = [
    { id: 'lagRec', name: 'LAG REPORT', steps: [false, true], label: v => (v ? 'On  (recording)' : 'Off') },
    { id: 'lagSend', name: 'SEND LAG REPORT', steps: null, label: () => lagRowLabel(), act: () => lagSend() },
  ];
  const at = SET_ROWS.findIndex(R => R.id === 'fps');
  SET_ROWS.splice(at < 0 ? SET_ROWS.length : at + 1, 0, ...rows);
  const G = SET_GROUPS.find(g => g.name === 'DISPLAY');
  if (G) { const i = G.ids.indexOf('fps'); G.ids.splice(i < 0 ? G.ids.length : i + 1, 0, 'lagRec', 'lagSend'); }
}
function lagRowLabel() {
  if (LAG.busy) return 'Sending…';
  if (LAG.copyNext) return 'Press to copy the report';
  if (LAG.code) return `Sent · code ${LAG.code}`;
  if (!LAG.frames) { let e = false; try { e = (localStorage.getItem('zch_rifterr') || '[]').length > 2; } catch (x) {} if (e) return 'A raid error was kept · press to send'; }
  if (!LAG.frames && LAGE.list.length) return 'An error was kept · press to send';
  if (!LAG.frames && typeof netCareAny === 'function' && netCareAny()) return 'Your online play was noted · press to send';
  if (!LAG.frames) return SET.lagRec ? 'Recording · play a little first' : 'Turn LAG REPORT on first';
  return LAG.hitches ? `${LAG.hitches} slow moment${LAG.hitches === 1 ? '' : 's'} · press to send` : 'Smooth so far · press to send';
}
// ---------------------------------------------------------------- what was going on (only worked out for a hitch, or twice a second)
function lagPlace(w) {
  if (!w) return ['none', '-'];
  const p = w.player;
  try {
    if (w.rift) return ['rift', (w.rift.name || w.name || 'rift') + ''];
    if (w.cave) return ['cave', (w.name || 'black hole') + ''];
    if (w.interior) return ['interior', (typeof w.interior === 'string' ? w.interior : w.interior.name || w.interior.id || w.name || 'inside') + ''];
    if (w.overworld && p && typeof regionAt === 'function') {
      const R = regionAt(p.x), town = typeof inTown === 'function' && inTown(p.x);
      const name = !R ? 'road' : R.zone < 0 ? areaName(R) : `${ZONES[R.zone].name} · ${areaName(R)}`;
      return [town ? 'town' : 'wilds', name];
    }
    return [w.overworld ? 'overworld' : 'other', (w.name || '-') + ''];
  } catch (e) { return ['other', '-']; }
}
// the open menu's name, with its tab ('inv:bag'): 2026-12-24, lag report 7AZR6D had a slow inventory and could not say which tab
function lagMenuName(m) {
  const t = typeof m.tab === 'string' || typeof m.tab === 'number' ? ':' + String(m.tab).slice(0, 24) : '';
  return m.type + (m.view ? ':' + m.view : '') + t;
}
// KEPT PER PLACE (2026-12-24, lag report 7AZR6D: the ring holds the last 400 hitches only, so the slowest areas, played early on, had
// none left). Each area and menu keeps its LAGK.worst longest hitches (k: 1) and LAGK.some drawn evenly by chance from all of them
// (k: 2, the usual slow frame there, not only the one-off freezes). They go in the report's own hitches list, so the server needs
// nothing new.
const LAGK = { worst: 4, some: 4, by: {} };
const lagKeepKey = H => (H.zone || H.sc || '-') + '|' + (H.menu || '');
const lagSize = H => Math.max(H.gap || 0, H.work || 0);
function lagKeep(H) {
  const key = lagKeepKey(H), K = LAGK.by[key] || (LAGK.by[key] = { n: 0, worst: [], some: [] });
  K.n++;
  let least = 0; for (let i = 1; i < K.worst.length; i++) if (lagSize(K.worst[i]) < lagSize(K.worst[least])) least = i;
  if (K.worst.length < LAGK.worst) { K.worst.push(H); H.k = 1; return; }
  if (lagSize(H) > lagSize(K.worst[least])) { delete K.worst[least].k; K.worst[least] = H; H.k = 1; return; }
  if (K.some.length < LAGK.some) { K.some.push(H); H.k = 2; return; }
  const i = Math.floor(Math.random() * K.n);
  if (i < LAGK.some) { delete K.some[i].k; K.some[i] = H; H.k = 2; }
}
// the last hitches and the kept ones as one list, oldest first
function lagHitchList() {
  const S = new Set(LAG.ring);
  for (const key in LAGK.by) for (const L of [LAGK.by[key].worst, LAGK.by[key].some]) for (const H of L) S.add(H);
  return [...S].sort((a, b) => a.t - b.t);
}
// (after a restart: the kept ones are known by their mark; n is at least the kept ones, so later hitches still get their turn)
function lagKeepRestore(list) {
  LAGK.by = {};
  for (const H of list) {
    const key = lagKeepKey(H), K = LAGK.by[key] || (LAGK.by[key] = { n: 0, worst: [], some: [] });
    K.n++; if (H.k === 1) K.worst.push(H); else if (H.k === 2) K.some.push(H);
  }
}
function lagKeyNow() {
  const G = window.GAME, m = G && G.menu, w = G && G.world;
  const [kind, zone] = G && G.scene === 'world' ? lagPlace(w) : [G ? G.scene || '-' : '-', '-'];
  LAG.key = (G ? G.scene || '-' : '-') + (m ? ' / menu ' + lagMenuName(m) : ' / ' + kind);
  LAG.zone = G && G.scene === 'world' ? zone : '-';
}
function lagCtx(cast) {
  const G = window.GAME, w = G && G.world, p = w && w.player, m = G && G.menu, o = {};
  o.sc = G ? G.scene || '-' : '-';
  if (m) o.menu = lagMenuName(m);
  if (w && o.sc === 'world') {
    const [kind, zone] = lagPlace(w); o.kind = kind; o.zone = zone;
    let mon = 0; for (const a of w.actors || []) if (a.kind === 'monster' && !a.dead) mon++;
    o.mon = mon; o.act = (w.actors || []).length;
    o.fx = 0; for (const f of w.fx || []) if (!(f.t < 0)) o.fx++; for (const s of w.summons || []) if (!(s.t < 0)) o.fx++;   // (only what shows: below)
    o.part = (w.particles || []).length + (w.sparks || []).length + (w.slashes || []).length + (w.floats || []).length;
    o.proj = (w.bolts || []).length + (w.projectiles || w.shots || []).length + (w.circles || []).length;
    if (w.caves && w.caves.some(c => c.open)) o.hole = 1;
    if (p && p.driving) o.veh = String(p.driving);
  }
  if (G && G.net) o.net = G.net.role || 1;
  if (cast) o.cast = cast;
  if (performance.memory) o.heap = Math.round(performance.memory.usedJSHeapSize / 1048576);
  return o;
}
// ---------------------------------------------------------------- timing every frame
// THE FRAME'S WORK SPLIT (2026-12-22, lag report ERFDP8: the Dojo did 12 ms of frame() work a frame on the user's phone and under
// 1 ms on this PC, and nothing in the report said which part). Each kept hitch also says how long its frame spent in
// updateWorldScene (up) and in drawScene (dr): the rest of work is the menus, the toasts and the online host. Wrapped once, at the
// first timed frame, so every script's own wrappers are inside.
const LAGS = { up: 0, dr: 0, on: false };
function lagSplitWrap() {
  LAGS.on = true;
  for (const [nm, k] of [['updateWorldScene', 'up'], ['drawScene', 'dr']]) {
    const f = window[nm]; if (typeof f !== 'function') continue;
    window[nm] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { LAGS[k] += performance.now() - t; } };
  }
}
function lagAfter(now, work) {
  if (!LAGS.on) { try { lagSplitWrap(); } catch (e) {} }
  const up = LAGS.up, dr = LAGS.dr; LAGS.up = LAGS.dr = 0;
  const gap = LAG.prevNow ? now - LAG.prevNow : 0; LAG.prevNow = now;
  const prevWork = LAG.prevWork; LAG.prevWork = work;
  const idle = LAG.idleRun; LAG.idleRun = [];
  const castPrev = LAG.castPrev; LAG.castPrev = LAG.castNow;
  // (a hidden page or a long pause, like the phone sleeping, is not lag)
  if (!gap || gap > 3000 || document.hidden) { LAG.castNow = ''; return; }
  // (the frame after a heat and graphics probe waited for that probe: not counted, lagProbe below)
  if (LAGP.skip) { LAGP.skip = false; LAG.castNow = ''; return; }
  LAG.frames++; LAG.recMs += gap;
  // (the screen's refresh rate: the median browser frame gap, worked out every 2 s; the game's own frame() work, drawn frames only)
  LAG.gaps.push(gap); if (LAG.gaps.length > 120) LAG.gaps.shift();
  if (now - LAG.hzAt > 2000 && LAG.gaps.length >= 30) { LAG.hzAt = now; const s = LAG.gaps.slice().sort((x, y) => x - y); LAG.hz = Math.round(1000 / s[s.length >> 1]); }
  if (LAG.drew) {
    LAG.works.push(work); if (LAG.works.length > 600) LAG.works.shift();
    LAG.drawn++;
    const S = LAG.sec; S.n++; if (now - S.t >= 1000) { S.fps = Math.round(S.n * 1000 / (now - S.t)); S.t = now; S.n = 0; }
  }
  if (now - LAG.keyAt > 500) { LAG.keyAt = now; lagKeyNow(); }
  const B = LAG.by[LAG.key] || (LAG.by[LAG.key] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0, wk: 0, holes: 0 });
  const Z = LAG.zones[LAG.zone] || (LAG.zones[LAG.zone] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0, wk: 0, holes: 0 });
  // (2026-12-02, after report HF5FUT: the game's own frame() work and the black holes drawn, per place, so a report tells whether a
  // slow place is the game's work or the phone's drawing)
  const hd = typeof CAVE_DRAWN === 'object' ? CAVE_DRAWN.n : 0;
  for (const C of [B, Z]) { C.ms += gap; if (LAG.drew) { C.f++; C.wk = (C.wk || 0) + work; C.holes = (C.holes || 0) + hd; C.up = (C.up || 0) + up; C.dr = (C.dr || 0) + dr; } }
  if (work > LAG.workMax) LAG.workMax = work;
  if (gap > LAG.hitchMs || work > LAG.hitchMs) {
    LAG.hitches++; if (gap > 60) LAG.h60++; if (gap > 100) LAG.h100++; if (gap > LAG.worst) LAG.worst = gap;
    for (const C of [B, Z]) { C.h++; if (gap > 60) C.h60++; if (gap > C.worst) C.worst = Math.round(gap); }
    const cast = [castPrev, LAG.castNow].filter(Boolean).join(' then ');
    const H = Object.assign({ t: Math.round(now - LAG.t0), gap: Math.round(gap), work: +work.toFixed(1), prev: +prevWork.toFixed(1), up: +up.toFixed(1), dr: +dr.toFixed(1) }, lagCtx(cast));
    if (idle.length) H.idle = idle.map(([n, ms]) => `${n} ${ms.toFixed(1)}`);
    else if (LAG.lastIdle && now - LAG.lastIdle[2] < 100) H.idleJust = `${LAG.lastIdle[0]} ${LAG.lastIdle[1].toFixed(1)}`;
    lagKeep(H);
    LAG.ring.push(H); if (LAG.ring.length > LAG.max) LAG.ring.shift();
  }
  LAG.castNow = '';
}
// ---------------------------------------------------------------- heat and graphics probes
// (2026-12-12, after reports CDHWUX + WKBECS: the phone's slow places had little of the game's own work, so the time went to the
// phone's drawing or to the phone slowing itself down when warm. Every LAGP.every ms, just after a drawn frame:
//   cpu: a fixed sum timed. It takes the same time all session unless the phone slows its processor (heat, power saving).
//   gpu: one pixel of the frame just drawn copied out. That has to wait until the graphics chip has finished the frame, so it is
//        about how long the phone takes to draw a frame after the game hands it over.
//   with the place, the fps of the last second, monsters alive, the battery (charging, level) and the browser's own pressure
//   reading where it has one. The frame after a probe waited for it, so it is left out of the counts.)
const LAGP = { every: 10000, at: 0, max: 240, list: [], g: null, bat: null, pres: '', skip: false, sink: 0 };
try { if (navigator.getBattery) navigator.getBattery().then(b => { LAGP.bat = b; }, () => {}); } catch (e) {}
try {
  if (typeof PressureObserver === 'function') {
    const o = new PressureObserver(L => { const r = L[L.length - 1]; if (r) LAGP.pres = r.state; });
    const q = o.observe('cpu'); if (q && q.catch) q.catch(() => {});
  }
} catch (e) {}
function lagCpuBench() {
  let x = 1; const t = performance.now();
  for (let i = 0; i < 20000; i++) x = (x * 48271 + i) % 2147483647;
  const ms = performance.now() - t; LAGP.sink = x; return ms;
}
function lagGpuProbe() {
  if (typeof cv === 'undefined' || !cv.width) return -1;
  if (!LAGP.g) { const c = document.createElement('canvas'); c.width = c.height = 1; LAGP.g = c.getContext('2d', { willReadFrequently: true }); }
  const t = performance.now();
  LAGP.g.drawImage(cv, cv.width >> 1, cv.height >> 1, 1, 1, 0, 0, 1, 1); LAGP.g.getImageData(0, 0, 1, 1);
  return performance.now() - t;
}
// (2026-12-28, after report MV974L, which could not say whether the game or the phone was slow, nor what went on: LAGA.at = when you last
// arrived by a trip or a door, LAGA.zn = when the zone's name changed; lagGround = pieces of ground near you not painted yet; lagBare = the
// graphics chip on a small picture of its own, with nothing of the game in it: slow there too means the phone itself)
const LAGA = { at: 0, zn: 0, w: null, x: 0, zone: '', g: null };
function lagWhere(now) {
  const w = window.GAME && GAME.world, p = w && w.player; if (!p) return;
  if (w !== LAGA.w || Math.abs(p.x - LAGA.x) > 600) LAGA.at = now;
  if (LAG.zone !== LAGA.zone) { LAGA.zone = LAG.zone; LAGA.zn = now; }
  LAGA.w = w; LAGA.x = p.x;
}
function lagGround() {
  const w = window.GAME && GAME.world, bg = w && w.bg; if (!w || !w.overworld || !bg || !bg.lazy || !bg.chunks || !w.player) return -1;
  const far = BG_CHUNK * 3; let n = 0; for (const c of bg.chunks) if (!c.c && c.x < w.player.x + far && c.x + c.w > w.player.x - far) n++;
  return n;
}
function lagBare() {
  if (!LAGP.g) return -1;
  if (!LAGA.g) { const c = document.createElement('canvas'); c.width = c.height = 256; LAGA.g = c.getContext('2d'); }
  const g = LAGA.g, t = performance.now(); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#203040' : '#405060'; g.fillRect(i, i, 240, 240); }
  LAGP.g.drawImage(g.canvas, 128, 128, 1, 1, 0, 0, 1, 1); LAGP.g.getImageData(0, 0, 1, 1); return performance.now() - t;
}
const lagFxName = f => (f.vfx ? String(f.vfx) : f.puzFall ? 'puzzle' : f.seq ? 'sheet' : Object.keys(f).find(k => !/^(x|y|t|dur|owner)$/.test(k)) || '?').slice(0, 22);
function lagProbe() {
  const now = performance.now(), G = window.GAME;
  if (!LAG.on || !LAG.drew || document.hidden || now - LAGP.at < LAGP.every || !G || G.scene === 'title') return;
  LAGP.at = now;
  const cpu = lagCpuBench(), gpu = lagGpuProbe(), bare = lagBare(); LAGP.skip = true;
  const w = G.world, E = { t: Math.round(now - LAG.t0), cpu: +cpu.toFixed(2), gpu: +gpu.toFixed(1), at: LAG.key, zone: LAG.zone, fps: LAG.sec.fps };
  if (w && G.scene !== 'hub') { let m = 0; for (const a of w.actors || []) if (a.kind === 'monster' && !a.dead) m++; E.mon = m; }
  E.bare = +bare.toFixed(1); E.ar = Math.round((now - LAGA.at) / 1000); E.zn = Math.round((now - LAGA.zn) / 1000); E.gl = lagGround(); if (typeof softOn === 'function' && softOn()) E.soft = 1; E.up = Math.round(now / 1000);
  const B = LAGP.bat; if (B) { E.chg = B.charging ? 1 : 0; E.lvl = Math.round(B.level * 100); }
  if (LAGP.pres) E.pr = LAGP.pres;
  // (2026-12-27, after report DKM6AZ, which could not say whether the phone was hot or which card filled the screen: Android's own heat
  // step (0 cool, 2 moderate, 3 severe), the effects step, a steady 30, and the effects alive with the busiest three)
  if (typeof QL !== 'undefined') { if (QL.hot != null) E.heat = QL.hot; E.q = QL.lv; if (QL.steady) E.st = 1; }
  // (2026-12-28, report THF4B6 blamed the wrong ones: effects still waiting their turn were counted, summoned giants were not)
  if (w && w.fx) { const c = {}; let n = 0; for (const f of w.fx) { if (f.t < 0) continue; const k = lagFxName(f); c[k] = (c[k] || 0) + 1; n++; } for (const s of w.summons || []) if (!(s.t < 0)) { const k = 'summon ' + s.sp; c[k] = (c[k] || 0) + 1; n++; } if (n) E.fx = n; if (n) E.top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x.join(':')).join(' '); }
  const L = LAGP.list; L.push(E);
  // (full: every second one of the older half goes, so a long session keeps its whole length, more thinly further back)
  // (2026-12-24: but a place's first three probes always stay, or a short visit to a slow area ends with none)
  if (L.length > LAGP.max) {
    const h = L.length >> 1, seen = {};
    LAGP.list = L.slice(0, h).filter((e, i) => { const k = e.at + '|' + e.zone; seen[k] = (seen[k] || 0) + 1; return i % 2 === 0 || seen[k] <= 3; }).concat(L.slice(h));
    if (LAGP.list.length > LAGP.max) LAGP.list = LAGP.list.filter((e, i) => i % 2 === 0);
  }
}
{
  const base = frame;
  frame = now => {
    if (!LAG.on) return base(now);
    const t = performance.now(); LAG.drew = false;
    try { return base(now); } finally { try { lagAfter(now, performance.now() - t); lagWhere(performance.now()); lagProbe(); } catch (e) {} }
  };
}
{ const ef = endFrameInput; endFrameInput = (...a) => { LAG.drew = true; return ef(...a); }; }
// a spell cast this frame (each kind of cast, by its function's name)
for (const nm of ['castSpell', 'castFusion', 'castLayer', 'castLayered']) {
  try {
    const base = window[nm]; if (typeof base !== 'function') continue;
    const wrapped = function (...a) { if (LAG.on) LAG.castNow = nm; return base.apply(this, a); };
    if (nm === 'castSpell') castSpell = wrapped;
    else if (nm === 'castFusion') castFusion = wrapped;
    else if (nm === 'castLayer') castLayer = wrapped;
    else castLayered = wrapped;
  } catch (e) {}
}
// idle-time jobs: each one timed (a PWARM job by its key), a long one kept on its own list
if (typeof window.requestIdleCallback === 'function') {
  const ric = window.requestIdleCallback.bind(window);
  window.requestIdleCallback = (cb, opt) => ric(dl => {
    if (!LAG.on || typeof cb !== 'function') return cb(dl);
    let name = cb.name || 'anonymous';
    // (2026-12-22, lag report ERFDP8: named by the job pwarmRun will run, the first that is not low, else the first; it was the
    // first in the queue, so a label waiting in front, 'lbl:0:WINTER MARKET', took the name of a tileset copy run behind it)
    try { if (name === 'pwarmRun' && typeof PWARM === 'object' && PWARM.q[0]) name += ':' + (PWARM.q.find(q => !q.low) || PWARM.q[0]).key; } catch (e) {}
    const t = performance.now();
    try { return cb(dl); } finally {
      const ms = performance.now() - t, now = performance.now();
      LAG.idleRun.push([name, ms]); if (LAG.idleRun.length > 8) LAG.idleRun.shift();
      LAG.lastIdle = [name, ms, now];
      if (ms > LAG.idleLongMs) {
        const E = { t: Math.round(now - LAG.t0), ms: +ms.toFixed(1), name: name.slice(0, 120), at: LAG.key, zone: LAG.zone };
        LAG.idle.push(E); if (LAG.idle.length > LAG.maxIdle) LAG.idle.shift();
      }
    }
  }, opt);
}
function lagLongTasks(on) {
  try {
    if (!on) { if (LAG.obs) LAG.obs.disconnect(); LAG.obs = null; return; }
    if (LAG.obs || typeof PerformanceObserver !== 'function' || !(PerformanceObserver.supportedEntryTypes || []).includes('longtask')) return;
    LAG.obs = new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        LAG.long.push({ t: Math.round(e.startTime - LAG.t0), ms: Math.round(e.duration), at: LAG.key, zone: LAG.zone });
        if (LAG.long.length > LAG.maxLong) LAG.long.shift();
      }
    });
    LAG.obs.observe({ entryTypes: ['longtask'] });
  } catch (e) { LAG.obs = null; }
}
// ---------------------------------------------------------------- the corner chip
// (the bottom-left corner of the game, where no HUD is drawn: on touch just right of the move stick, else right of the key list
// down the left edge (game x 84).
// The top bar is full outdoors (the hero panel, ☰ ⛶, the place and clock plate, the trackers). Hidden while a menu is open.)
function lagChipPlace(box) {
  const G = window.GAME, hide = !G || !!G.menu || G.scene !== 'world';
  box.style.display = hide ? 'none' : '';
  const c = typeof cv !== 'undefined' && cv.getBoundingClientRect(); if (hide || !c || !c.width) return;
  const st = typeof TOUCH !== 'undefined' && TOUCH.on && document.querySelector('#tc > .stick');
  const r = st && st.getBoundingClientRect(), k = c.width / VW;
  const left = r && r.width ? r.right + 6 : c.left + 84 * k;
  box.style.left = Math.round(left) + 'px'; box.style.top = Math.round(Math.min(innerHeight, c.bottom) - box.offsetHeight - 6) + 'px';
}
function lagChip(on) {
  if (!on) { if (LAG.chip) LAG.chip.remove(); LAG.chip = null; return; }
  if (!LAG.chip) {
    const box = LAG.chip = document.createElement('div'); box.id = 'lag-chip';
    box.style.cssText = 'position:fixed;z-index:20;padding:2px 6px;border-radius:5px;background:rgba(14,8,6,0.82);border:1px solid rgba(255,140,120,0.45);color:#ffe9d0;font:600 10px/1.25 "Trebuchet MS",system-ui,sans-serif;pointer-events:none;white-space:pre;letter-spacing:0.2px';
    document.body.appendChild(box);
  }
  const box = LAG.chip, fps = LAG.sec.fps;
  const cap = typeof SET !== 'undefined' && SET.fps === 30 ? 30 : 60, hz = LAG.hz ? ` · ${LAG.hz} Hz` : '';
  const s = `● REC  ${fps} fps\ncap ${cap}${hz}\n${LAG.hitches} hitch${LAG.hitches === 1 ? '' : 'es'}`, t = typeof tr === 'function' ? s.split('\n').map(L => tr(L)).join('\n') : s;
  if (box.textContent !== t) box.textContent = t;
  lagChipPlace(box);
}
// ---------------------------------------------------------------- on / off (the settings row only changes SET.lagRec: looked at twice a second)
function lagReset() {
  LAGP.list = []; LAGP.at = 0; LAGP.skip = false; LAGK.by = {};
  Object.assign(LAG, { gaps: [], works: [], hz: 0, hzAt: 0, t0: performance.now(), recMs: 0, runs: 1, ring: [], idle: [], long: [], heap: [], by: {}, zones: {}, frames: 0, drawn: 0, hitches: 0, h60: 0, h100: 0, worst: 0, workMax: 0, code: null, copyNext: false });
}
function lagStart(quiet) {
  if (LAG.on) return;
  // (at start-up a recording that was on carries on; turned on in SETTINGS, it starts afresh)
  if (!quiet || !lagRestore()) { lagReset(); try { localStorage.removeItem(LAG.store); } catch (e) {} }
  LAG.on = true; LAG.prevNow = 0; LAG.sec = { t: performance.now(), n: 0, fps: 0 };
  lagLongTasks(true); lagChip(true);
  if (!quiet && window.GAME) GAME.toast('Lag recorder on: play as usual, then SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT', '#ffc8b0');
}
function lagStop() {
  if (!LAG.on) return;
  LAG.on = false; lagLongTasks(false); lagChip(false);
  if (window.GAME) GAME.toast('Lag recorder off · what it recorded can still be sent', '#c9c1a8');
}
// (a recording left on starts with the game, quietly: a slow or hidden page may run its timers late)
if (typeof SET !== 'undefined' && SET.lagRec) { try { lagStart(true); } catch (e) {} }
setInterval(() => {
  try {
    const want = typeof SET !== 'undefined' && !!SET.lagRec;
    if (want !== LAG.on) { if (want) lagStart(false); else lagStop(); }
    LAG.tick++;
    if (!LAG.on) return;
    lagChip(true);
    if (LAG.tick % 20 === 0 && performance.memory) { LAG.heap.push([Math.round(performance.now() - LAG.t0), Math.round(performance.memory.usedJSHeapSize / 1048576)]); if (LAG.heap.length > LAG.maxHeap) LAG.heap.shift(); }
  } catch (e) {}
}, 500);
// kept over a restart: written when the page hides (a phone may close a hidden page), read back when recording starts again
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !LAG.on || !LAG.frames) return;
  try { localStorage.setItem(LAG.store, JSON.stringify({ at: Date.now(), r: lagReport() })); } catch (e) {}
});
function lagRestore() {
  try {
    const S = JSON.parse(localStorage.getItem(LAG.store) || 'null'); if (!S || !S.r || Date.now() - S.at > 2 * 86400000) return false;
    const R = S.r, sh = -(R.recMs || 0) - 1000;
    lagReset();
    const move = L => (L || []).map(e => Object.assign({}, e, { t: (e.t || 0) + sh }));
    // (the summary keeps work and holes as per-frame averages: back to totals, so new frames add to them rightly)
    for (const O of [R.sum.byScene || {}, R.sum.byZone || {}]) for (const k in O) { const C = O[k]; C.wk = (C.wk || 0) * (C.f || 0); C.holes = (C.holes || 0) * (C.f || 0); C.up = (C.up || 0) * (C.f || 0); C.dr = (C.dr || 0) * (C.f || 0); }
    LAGP.list = move(R.probes);
    const HL = move(R.hitches); lagKeepRestore(HL);
    Object.assign(LAG, { recMs: R.recMs || 0, runs: (R.runs || 1) + 1, ring: HL.slice(-LAG.max), idle: move(R.idle), long: move(R.long), by: R.sum.byScene || {}, zones: R.sum.byZone || {},
      frames: R.sum.frames || 0, drawn: R.sum.drawn || 0, hitches: R.sum.hitches || 0, h60: R.sum.over60 || 0, h100: R.sum.over100 || 0, worst: R.sum.worst || 0, workMax: R.sum.workMax || 0 });
    return true;
  } catch (e) { return false; }
}
// ---------------------------------------------------------------- the report
function lagReport() {
  const G = window.GAME, pr = G && G.profile, n = navigator;
  const fps = C => (C.ms ? +(C.f * 1000 / C.ms).toFixed(1) : 0), round = O => { const o = {}; for (const k in O) { const C = O[k]; o[k] = { f: C.f, ms: Math.round(C.ms), h: C.h, h60: C.h60, wk: C.f ? +((C.wk || 0) / C.f).toFixed(1) : 0, up: C.f ? +((C.up || 0) / C.f).toFixed(1) : 0, dr: C.f ? +((C.dr || 0) / C.f).toFixed(1) : 0, holes: C.f ? +((C.holes || 0) / C.f).toFixed(1) : 0, worst: C.worst, fps: fps(C) }; } return o; };
  let cls = ''; try { cls = pr && CLASSES[pr.cls] ? CLASSES[pr.cls].name : ''; } catch (e) {}
  const rep = {
    v: 1, build: window.ZCH_BUILD || 'dev', live: window.ZCH_LIVE || '', apk: window.ZCH_APK_BUILD || '', at: new Date().toISOString(), recMs: Math.round(LAG.recMs), runs: LAG.runs,
    app: !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform()),
    device: { ua: n.userAgent, scr: [screen.width, screen.height], view: [innerWidth, innerHeight], dpr: devicePixelRatio || 1, cores: n.hardwareConcurrency || 0, mem: n.deviceMemory || 0,
      touch: typeof TOUCH !== 'undefined' && !!TOUCH.on, canvas: typeof cv !== 'undefined' ? [cv.width, cv.height] : null },
    set: { res: typeof RES !== 'undefined' ? RES : null, fast: !!SET.fast, fx: SET.fx, autoFx: SET.autoFx, fxStep: typeof QL !== 'undefined' ? QL.lv : null, fpsCap: SET.fps, text: SET.textSize, lang: SET.lang, night: SET.night, motion: !!SET.motion, tsize: SET.tsize },
    hero: pr ? { lv: pr.lv | 0, cls, zone: LAG.zone } : null,
    sum: { frames: LAG.frames, drawn: LAG.drawn, fps: LAG.recMs ? +(LAG.drawn * 1000 / LAG.recMs).toFixed(1) : 0, hitches: LAG.hitches, over60: LAG.h60, over100: LAG.h100,
      worst: Math.round(LAG.worst), workMax: +LAG.workMax.toFixed(1), hz: LAG.hz, fpsCap: SET.fps === 30 ? 30 : 60, fpsNow: LAG.sec.fps, workMed: lagPct(LAG.works, 0.5), workP90: lagPct(LAG.works, 0.9), hitchMs: LAG.hitchMs, idleLong: LAG.idle.length, longTasks: LAG.long.length, longTaskApi: !!LAG.obs,
      byScene: round(LAG.by), byZone: round(LAG.zones) },
    hitches: lagHitchList(), idle: LAG.idle.slice(), long: LAG.long.slice(), heap: LAG.heap.slice(),
    probes: LAGP.list.slice(), probeEvery: LAGP.every, pressureApi: typeof PressureObserver === 'function', batteryApi: !!LAGP.bat,
  };
  // (2026-11-30, after report YUF3UZ: the ground painter's steps of each kind, world.js BG_TUNE: [size now, steps, slowest ms], so
  // a long idle job can be traced to the step behind it)
  try { if (typeof BG_TUNE !== 'undefined') { rep.bgTune = {}; for (const k in BG_TUNE.s) { const s = BG_TUNE.s[k]; rep.bgTune[k] = [s.n, s.steps, +s.worst.toFixed(1)]; } } } catch (e) {}
  // (2026-12-28: the last arrivals behind a cover, travelfast.js and advcard.js: how long the ground took, and the part of it beside the view)
  try { rep.sum.cover = { slow: tfSlow(), trips: TFAST.log.slice(-6), card: ADVCARD.last || null, cpu: BG_JOB.cpu, soft: SOFTW.n }; } catch (e) {}
  // (2026-11-30: the errors the rift guard caught in a raid, the tower or a rift (riftguard.js), so a player's black screen can be traced)
  try { const E = JSON.parse(localStorage.getItem('zch_rifterr') || '[]'); if (E.length) rep.riftErr = E; } catch (e) {}
  // (2026-12-23: what the connection did, netcare.js)
  try { const N = typeof netCareReport === 'function' && netCareReport(); if (N) rep.net = N; } catch (e) {}
  // (2026-12-19: every uncaught error, LAGE above)
  if (LAGE.list.length) rep.frameErr = LAGE.list.map(({ k, ...e }) => e);
  // (the server takes 200 KB at most: the oldest hitches go first)
  let s = JSON.stringify(rep);
  while (s.length > 190000 && rep.hitches.length > 20) { rep.hitches = lagTrim(rep.hitches); rep.idle.splice(0, Math.ceil(rep.idle.length / 5)); rep.long.splice(0, Math.ceil(rep.long.length / 5)); rep.probes = rep.probes.filter((e, i) => i % 3 !== 0); s = JSON.stringify(rep); }
  return rep;
}
// a fifth of the hitches taken out: the oldest that no place kept, then the oldest chance picks, then the oldest of all
function lagTrim(L) {
  let n = Math.ceil(L.length / 5);
  for (const k of [undefined, 2, 1]) L = L.filter(H => !(n > 0 && H.k === k && n--));
  return L;
}
// (a percentile of a list of times, in ms with one decimal)
function lagPct(L, q) { if (!L.length) return 0; const s = L.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(1); }
function lagCopy(text) {
  const old = () => {
    try {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
    } catch (e) { return false; }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => old());
  return Promise.resolve(old());
}
function lagSend() {
  const G = GAME;
  if (LAG.busy) return;
  // (a caught raid or tower error is worth sending even with nothing recorded: riftguard.js)
  let riftErr = false; try { riftErr = (localStorage.getItem('zch_rifterr') || '[]').length > 2; } catch (e) {}
  if (!LAG.frames && !riftErr && !LAGE.list.length && !(typeof netCareAny === 'function' && netCareAny())) return G.toast(SET.lagRec ? 'Play a little first: nothing is recorded yet' : 'Turn LAG REPORT on and play a little first', '#ffc8b0');
  const body = JSON.stringify(lagReport());
  if (LAG.copyNext) {
    return lagCopy(body).then(ok => { if (ok) LAG.copyNext = false; G.toast(ok ? 'Report copied: paste it in a message' : 'Copying did not work here: try again in a moment', ok ? '#8fffd0' : '#ffb070'); });
  }
  LAG.busy = true; G.toast('Sending the lag report…', '#c9c1a8');
  const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => ac && ac.abort(), 15000);
  fetch(srvUrl('lag/report'), { method: 'POST', body, signal: ac ? ac.signal : undefined })
    .then(r => r.json()).then(j => {
      clearTimeout(tm); LAG.busy = false;
      if (!j || !j.code) throw new Error('no code');
      LAG.code = j.code; LAG.copyNext = false;
      G.toast(`Lag report sent · code ${j.code} · please pass the code on`, '#8fffd0');
    }).catch(() => {
      clearTimeout(tm); LAG.busy = false;
      lagCopy(body).then(ok => {
        LAG.copyNext = !ok;
        G.toast(ok ? 'The server did not answer: the report was copied instead, paste it in a message' : 'The server did not answer: press SEND LAG REPORT again to copy the report', '#ffb070');
      });
    });
}
