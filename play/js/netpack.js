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
