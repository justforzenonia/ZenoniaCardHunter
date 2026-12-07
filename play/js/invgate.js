// THE GATE OF THE GODS (2026-12-05): how an invader arrives. The user asked whether dropping from the sky was the best way in,
// then for a door it comes out of, "the same door as full metal alchamist along with the hands that come out" (an original
// gate with that feel was made instead of a copy), "the hero just apears more anime villian ariving feel", and, after the drawn
// door did not blend, picked option 2 of the game's own carved double door (object 260) in dark stone; then BUILD IT.
// Mock-ups: tools/art/invasion/gate_mock.js and tools/art/invasion/mockups/gate/.
//
// The arrival, on one clock (ms, INVG.tl): a little way from you (INVG.spots, on screen) the door rises from the ground, chained
// shut; it strains at its chains, red light leaking through its seam; the chains snap; it opens on its own frames onto a dark
// doorway; black hands reach out; two red eyes open in the dark; the invader walks out slowly, the hands clinging to them; they
// plant a foot (cracks, a dust ring, a small jolt, a glint), and the hunt begins; their aura burns, their name card slides in,
// the door shuts behind them and sinks.
// It replaces the fall from the sky circle (invasion.js invTick's 'fall' phase keeps its clock, D.fallT, now INV.fall long).
const INVG = {
  tl: { rise: [0, 1000], chain: [1000, 1900], glow: [1100, 1800], open: [2000, 2900], hands: [2500, 3600], eyes: [3500, 4000], out: [4200, 6000],
    grip: [4400, 5600], back: [5600, 6700], plant: 6000, aura: [6000, 6500], auraOut: [8200, 9200], card: [6300, 6650], cardOut: [9300, 9650],
    close: [6700, 7100], sink: [7700, 8700], dim: [3400, 4200], end: [8700, 9700] },
  // where the door stands: beside you, well on screen (the screen is ~670 x 380 world px), the nearest to `best` across and `dy`
  // up or down first; its picture and the ground before it must be clear of every object (trees, rocks, houses) and wall
  // (kept clear of the HUD: the status window at the left, the news at the right, the hunt's bar low in the middle)
  dx: [100, 200], dy: [-80, 40], best: 140,
  // (no room there, in thick woods: anywhere else on screen, not too near; only then one area away, as the sky circle did)
  wide: { dx: [60, 260], dy: [-150, 50], min: 100 },
  // (still none, in a small clearing: anywhere on screen, even where the HUD may cover a corner of it)
  any: { dx: [60, 300], dy: [-150, 170], min: 100 },
  walk: 18,        // how far the invader walks out (px): from deep in the doorway to the spot before it
  foot: 13,        // the door's foot stands this far behind the spot they end on
  dim: 0.3,        // how much the world darkens while they come (the door and the invader are drawn again over it)
  stone: ['#1a1820', '#2e2b36', '#45414f', '#5f5a6a', '#7d7887', '#a09aa8', '#c8c3cc'],
  red: { r0: '#4a0810', r1: '#8a1420', r2: '#d8302a', r3: '#ff8a64', blk: '#050308' },
};
INV.fall = INVG.tl.plant;   // (the 'fall' phase now lasts until the invader's first step out of the gate lands)

// ---------------------------------------------------------------- the art, made once
const INVG_ART = { door: null, hole: null, seam: null, dc: null, dg: null, hc: null, hg: null, mask: null };
const INVG_DW = 64, INVG_DH = 68, INVG_MIDX = 32, INVG_OX0 = 9, INVG_OX1 = 54, INVG_OY0 = 14, INVG_OY1 = 66;
const INVG_HW = 190, INVG_HH = 190, INVG_HOX = 63, INVG_HOY = 60;   // the hands' canvas, the door's corner at (HOX, HOY) in it
function invgCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// object 260's ten frames (0-2 chained, 3-4 closed, 5-9 opening), gold made dark stone by brightness; null until the art is in
function invgArt() {
  const A = INVG_ART; if (A.door) return A;
  try {
    const im = img(D.objects.img), B = D.objects.banks['260']; if (!im || !im.width || !B) return null;
    const ramp = INVG.stone.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), door = [];
    for (let i = 0; i < 10; i++) {
      const f = D.objects.frames[B.f[i]], [c, g] = invgCanvas(INVG_DW, INVG_DH); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, INVG_DW, INVG_DH), q = d.data; let mn = 255, mx = 0;
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = 0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2]; mn = Math.min(mn, L); mx = Math.max(mx, L); }
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = (0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2] - mn) / (mx - mn + 1e-6); [q[k], q[k + 1], q[k + 2]] = ramp[Math.min(6, Math.floor(L * 7))]; }
      g.putImageData(d, 0, 0); door.push({ c, a: q });
    }
    // the doorway: what the open door (frame 9) leaves see-through that the closed one (frame 3) covers
    const hole = []; for (let y = 6; y < INVG_DH; y++) for (let x = 6; x < INVG_DW - 6; x++) { const k = (y * INVG_DW + x) * 4 + 3; if (!door[9].a[k] && door[3].a[k]) hole.push([x, y]); }
    // the dark seam down the middle of the closed door, where red light leaks before it opens
    const seam = []; for (let y = 14; y < 64; y++) for (const x of [31, 32]) { const k = (y * INVG_DW + x) * 4; if (door[3].a[k + 3] && door[3].a[k] < 70) seam.push([x, y]); }
    [A.dc, A.dg] = invgCanvas(INVG_DW, INVG_DH); [A.hc, A.hg] = invgCanvas(INVG_HW, INVG_HH); A.mask = new Uint8Array(INVG_HW * INVG_HH);
    Object.assign(A, { door, hole, seam });
    return A;
  } catch (e) { return null; }
}
// the hands: eleven arms from round the doorway, each a chain of eight bones swaying on a travelling wave, a palm and five
// three-jointed fingers that open and close; drawn into a mask, then black with a dark red rim (lit from below)
const INVG_ARMS = [[24, 96, 2.35], [33, 102, 1.95], [51, 102, 1.2], [60, 96, 0.8], [20, 70, 2.75], [64, 70, 0.4], [26, 48, 2.55], [58, 48, 0.6], [36, 36, 2.1], [48, 36, 1.05], [42, 90, 1.57]]
  .map(([ox, oy, a], i) => ({ ox: INVG_OX0 + (ox - 14) * 46 / 56, oy: INVG_OY0 + (oy - 22) * 52 / 82, a, len: (30 + ((i * 7) % 4) * 6 + (oy > 80 ? 8 : 0)) * 0.8,
    ph: i * 1.37, sp: 0.8 + ((i * 5) % 4) * 0.12, delay: (i * 0.09) % 0.5 }));
function invgHands(A, now, ext, grip, chX, chY) {
  const M = A.mask, W = INVG_HW, H = INVG_HH; M.fill(0);
  const dot = (x, y, r) => { for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H && (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 <= r * r) M[yy * W + xx] = 1; };
  const line = (x0, y0, x1, y1, r0, r1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let i = 0; i <= n; i++) { const k = i / n; dot(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k); } };
  for (const R of INVG_ARMS) {
    const e = Math.max(0, Math.min(1, (ext - R.delay) / (1 - R.delay))), L = R.len * e; if (L < 1) continue;
    let x = INVG_HOX + R.ox, y = INVG_HOY + R.oy, ang = R.a; const n = 8, seg = L / n;
    // (while they grip, the hands bend toward the invader)
    const toCh = Math.atan2(chY + INVG_HOY - y, chX + INVG_HOX - x);
    for (let i = 0; i < n; i++) {
      ang += Math.sin(now / 1000 * 2.0 * R.sp - i * 0.7 + R.ph) * 0.17 * (0.5 + i / n);
      if (grip > 0 && i > 3) { let dA = toCh - ang; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); ang += dA * 0.22 * grip; }
      const nx = x + Math.cos(ang) * seg, ny = y + Math.sin(ang) * seg;
      line(x, y, nx, ny, 2.7 - i * 0.14, 2.7 - (i + 1) * 0.14); x = nx; y = ny;
    }
    const open = 0.5 + 0.5 * Math.sin(now / 1000 * 2.8 * R.sp + R.ph * 1.3), curl = (1 - open) * 1.2 + grip * 0.8;
    dot(x, y, 2.8); dot(x + Math.cos(ang) * 1.5, y + Math.sin(ang) * 1.5, 2.4);
    for (let f = 0; f < 5; f++) {
      let fa = ang + (f - 2) * 0.45 * (0.45 + open * 0.75), fx = x + Math.cos(fa) * 2.4, fy = y + Math.sin(fa) * 2.4;
      const fl = f === 0 ? 3 : f === 4 ? 3.2 : 4.4;
      for (let j = 0; j < 3; j++) { fa += curl * (f < 2 ? -1 : f > 2 ? 1 : 0.35) * (0.25 + j * 0.3); const gx = fx + Math.cos(fa) * fl / 1.5, gy = fy + Math.sin(fa) * fl / 1.5; line(fx, fy, gx, gy, 1.0 - j * 0.15, 0.85 - j * 0.15); fx = gx; fy = gy; }
    }
  }
  const Dd = A.hg.createImageData(W, H), p = Dd.data, m = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (m(x, y)) { const top = !m(x, y - 1) || !m(x - 1, y); p[i] = top ? 46 : 6; p[i + 1] = top ? 10 : 3; p[i + 2] = top ? 18 : 9; p[i + 3] = 255; }
    else if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) { const lit = m(x, y + 1); p[i] = lit ? 168 : 96; p[i + 1] = lit ? 26 : 12; p[i + 2] = lit ? 34 : 24; p[i + 3] = 255; }
  }
  A.hg.putImageData(Dd, 0, 0);
}

// ---------------------------------------------------------------- the clock and the state at a moment
function invgEase(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
function invgSeg(t, ab) { return invgEase((t - ab[0]) / (ab[1] - ab[0])); }
// the arrival's clock (ms) for a hunt, or null once the gate has gone: the fall phase's own clock, then the fight's first seconds
function invgClock(D) {
  if (!D || !D.land) return null;
  if (D.phase === 'fall') return D.fallT || 0;
  if (D.phase === 'fight') { const t = INV.fall + (INV.time - (D.t || 0)); return t < INVG.tl.end[1] ? t : null; }
  return null;
}
function invgState(t) {
  const T = INVG.tl, S = k => invgSeg(t, k);
  return { t, rise: S(T.rise) * (1 - S(T.sink)), glow: S(T.glow) * (1 - S(T.open)), open: S(T.open) * (1 - S(T.close)),
    chain: t >= T.chain[0] && t < T.chain[1], broke: t - T.chain[1], ext: S(T.hands) * (1 - S(T.back)), grip: S(T.grip) * (1 - S(T.back)),
    eyes: S(T.eyes), out: Math.max(0, Math.min(1, (t - T.out[0]) / (T.out[1] - T.out[0]))), since: t - T.plant,
    aura: S(T.aura) * (1 - S(T.auraOut)), card: S(T.card) * (1 - S(T.cardOut)), dim: S(T.dim) * (1 - S(T.end)) };
}
// where the door stands for a hunt: its corner (world px)
function invgDoorAt(D) { return { bx: Math.round(D.land.x - INVG_DW / 2), by: Math.round(D.land.y - INVG.foot - INVG_DH) }; }
// the invader's spot at a moment: deep in the doorway, then out before it (a heavy bob on each of four steps)
function invgWalk(D, S) { const o = S.out, step = o > 0 && o < 1 ? Math.abs(Math.sin(o * Math.PI * 4)) : 0; return { x: D.land.x, y: Math.round(D.land.y - INVG.walk * (1 - o) - step * 1.5) }; }

// ---------------------------------------------------------------- the invader's body while the gate is open (host)
{
  const base = invTick;
  invTick = (game, w, dt, D) => {
    const r = base(game, w, dt, D);
    try {
      if (D && D.phase === 'fall' && D.land) {
        const a = invFoeActor(game, D);
        if (a) { const S = invgState(D.fallT || 0), at = invgWalk(D, S); a.z = 0; a.vz = 0; a.x = at.x; a.y = at.y; a.dir = 2; a.alpha = Math.max(0, Math.min(1, (S.out - 0.04) * 3)); }
      } else if (D && D.phase === 'fight' && invgClock(D) != null) { const a = invFoeActor(game, D); if (a && a.alpha != null && a.alpha < 1) a.alpha = 1; }
      invgSounds(D);
    } catch (e) {}
    return r;
  };
}
// the door stands a little way from you, on screen, so you see it come (the sky circle came one area away)
{
  const base = invLanding;
  invLanding = (w, p) => {
    try {
      const C = [], W = INVG.wide;
      for (let dx = INVG.dx[0]; dx <= INVG.dx[1]; dx += 15) for (let dy = INVG.dy[0]; dy <= INVG.dy[1]; dy += 15) for (const sx of [1, -1]) C.push([sx * dx, dy, Math.abs(dx - INVG.best) + Math.abs(dy) * 1.2]);
      [W, INVG.any].forEach((V, n) => { for (let dx = V.dx[0]; dx <= V.dx[1]; dx += 20) for (let dy = V.dy[0]; dy <= V.dy[1]; dy += 20) for (const sx of [1, -1]) if (Math.hypot(dx, dy) >= V.min) C.push([sx * dx, dy, 1000 * (n + 1) + Math.abs(Math.hypot(dx, dy) - INVG.best)]); });
      C.sort((a, b) => a[2] - b[2]);
      for (const [dx, dy] of C) { const q = { x: Math.round(p.x + dx), y: Math.round(p.y + dy) }; if (invgClear(w, q)) return q; }
    } catch (e) {}
    return base(w, p);
  };
}
// is the door's spot clear: inside the world, not in a town, no wall or object under the door, its picture or the walk out
function invgClear(w, q) {
  const B = w.bounds, x0 = q.x - INVG_DW / 2 - 4, x1 = q.x + INVG_DW / 2 + 4, y0 = q.y - INVG.foot - INVG_DH - 2, y1 = q.y + 6;
  if (x0 < B.x0 + 8 || x1 > B.x1 - 8 || y0 < B.y0 + 4 || y1 > B.y1 - 4) return false;
  if (typeof inTown === 'function' && inTown(q.x)) return false;
  // (the generated woods are solid ground. The door is drawn over the world, so trees behind it are fine; its footing and the ground
  // before it, where a tree would stand in front of it and be covered, must be open)
  const fy = q.y - INVG.foot;
  for (let y = fy - 10; y <= y1 + 26; y += 6) for (let x = x0 + 2; x <= x1 - 2; x += 6) if (w.blocked(x, y)) return false;
  // (the forests and the maps' big objects are painted into the ground (objA, each region's map): looked at too)
  if (w.overworld && typeof REGIONS !== 'undefined') {
    const i = regionIndexAt(q.x);
    for (const R of [REGIONS[i - 1], REGIONS[i], REGIONS[i + 1]]) {
      if (!R) continue;
      for (const u of [R, ...(R.subs || [])]) {
        const M = MAPS[u.map]; if (!M || !M.objA) continue; const ux = u.ox * T, uy = u.oy * T;
        if (x1 < ux - 200 || x0 > ux + (M.w || 0) * T + 200) continue;
        for (const [bank, fi, ox, oy] of M.objA) { const r = objRec(pad3(bank), fi); if (!r || r[3] < 8) continue;
          const rx = ux + ox + r[4], ry = uy + oy + r[5]; if (ry + r[3] < fy - 4) continue; if (rx < x1 && rx + r[2] > x0 && ry < y1 && ry + r[3] > y0) return false; }
      }
    }
  }
  const G = objGrid(w);
  for (let c = Math.floor(x0 / 128); c <= Math.floor(x1 / 128); c++) for (const o of G.get(c) || []) {
    const f = objFrame(o.bank, o.fi); if (!f || f[3] < 8) continue;
    const ox = o.x + f[4], oy = o.y + f[5]; if (oy + f[3] < fy - 4) continue;   // (behind the door: covered, as it should be)
    if (ox < x1 && ox + f[2] > x0 && oy < y1 && oy + f[3] > y0) return false;
  }
  return true;
}
// sounds at the gate's moments: the chains rattle, snap, the door grinds open and shut (each once a hunt)
let INVG_SND = { id: null, done: {} };
function invgSounds(D) {
  const t = invgClock(D); if (t == null) return;
  if (INVG_SND.id !== D.id) INVG_SND = { id: D.id, done: {} };
  const at = (k, ms, f) => { if (t >= ms && !INVG_SND.done[k]) { INVG_SND.done[k] = true; if (t < ms + 400) f(); } };
  const T = INVG.tl;
  at('rattle', T.chain[0], () => invgSound('rattle')); at('snap', T.chain[1], () => invgSound('snap'));
  at('open', T.open[0], () => invgSound('grind')); at('close', T.close[0], () => invgSound('grind'));
}
function invgSound(kind) {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime, out = A.fx;
    const tone = (f0, f1, dur, vol, type, at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    };
    if (kind === 'rattle') for (let i = 0; i < 9; i++) tone(1500 + (i % 3) * 260, 1100, 0.05, 0.025, 'triangle', i * 0.1);
    else if (kind === 'snap') { tone(1800, 700, 0.12, 0.05, 'triangle'); tone(1300, 500, 0.1, 0.035, 'triangle', 0.05); tone(120, 60, 0.25, 0.08, 'sine'); }
    else if (kind === 'grind') { tone(70, 58, 0.9, 0.06, 'sawtooth'); tone(52, 46, 0.9, 0.08, 'sine'); }
  } catch (e) {}
}

// ---------------------------------------------------------------- drawing (world px, inside the world's transform)
// under the invader: the door (rising, its seam glowing, chained, opening, shutting, sinking), the broken links, the cracks and
// dust of the first step, the red pool of their aura
function invgDrawBack(D, now) {
  const t = invgClock(D), A = invgArt(); if (t == null || !A) return;
  const S = invgState(t), { bx, by } = invgDoorAt(D), g = ctx, R = INVG.red;
  g.save(); g.imageSmoothingEnabled = false;
  if (S.rise > 0) {
    const fi0 = S.open > 0 ? 4 + Math.min(5, Math.round(S.open * 5)) : S.broke >= 0 ? 3 : S.chain ? Math.floor(now / 70) % 3 : 0, fi = fi0 === 4 && S.open < 0.05 ? 3 : fi0;
    const dg = A.dg; dg.clearRect(0, 0, INVG_DW, INVG_DH);
    if (fi >= 5) for (const [x, y] of A.hole) {
      const d = Math.hypot((x - INVG_MIDX + 0.5) / 20, (y - 50) / 30), lv = Math.floor((1 - d) * 7 * S.open * (0.85 + 0.15 * Math.sin(now / 420)));
      dg.fillStyle = lv > 0 && BY4[y & 3][x & 3] < lv ? (lv > 4 ? '#46060e' : '#22040a') : R.blk; dg.fillRect(x, y, 1, 1);
    }
    dg.drawImage(A.door[fi].c, 0, 0);
    if (S.glow > 0 && fi < 5) for (const [x, y] of A.seam) { const k = S.glow * (0.6 + 0.4 * Math.sin(now / 200 + y * 0.35)); dg.fillStyle = k > 0.8 ? R.r3 : k > 0.5 ? R.r2 : R.r1; dg.fillRect(x, y, 1, 1); }
    const show = Math.round(INVG_DH * S.rise), jig = S.chain ? (Math.floor(now / 50) % 2 ? 1 : -1) : 0;
    g.fillStyle = 'rgba(10,4,12,0.32)'; g.fillRect(bx - 2, by + INVG_DH - 3, INVG_DW + 4, 5);
    // (D.shade: the Pact page's night picture shades the stone to match it; the red glow stays bright)
    if (D.shade) { A.dg.globalCompositeOperation = 'source-atop'; A.dg.fillStyle = `rgba(8,6,24,${D.shade})`; A.dg.fillRect(0, 0, INVG_DW, INVG_DH); A.dg.globalCompositeOperation = 'source-over';
      if (S.glow > 0 && fi < 5) for (const [x, y] of A.seam) { const k = S.glow * (0.6 + 0.4 * Math.sin(now / 200 + y * 0.35)); A.dg.fillStyle = k > 0.8 ? R.r3 : k > 0.5 ? R.r2 : R.r1; A.dg.fillRect(x, y, 1, 1); } }
    g.drawImage(A.dc, 0, 0, INVG_DW, show, bx + jig, by + INVG_DH - show, INVG_DW, show);
    // (rising and sinking: dust at its foot)
    if (S.rise < 1) for (let i = 0; i < 14; i++) { const k = ((now / 650) + i / 14) % 1, dx = (i * 41) % (INVG_DW + 8) - 4; g.fillStyle = i % 2 ? '#8a8070' : '#6a6050'; g.globalAlpha = (1 - k) * 0.85; g.fillRect(bx + dx, by + INVG_DH - 2 - Math.round(k * 7), 2, 1); }
    g.globalAlpha = 1;
    // the broken chain links, flung out and falling
    if (S.broke >= 0 && S.broke < 700) { const k = S.broke / 700; for (let i = 0; i < 12; i++) { const vx = ((i * 37) % 13 - 6) * 3.2, vy = -10 - (i * 7) % 9;
      g.fillStyle = i % 3 ? '#7d7887' : '#c8c3cc'; g.globalAlpha = 1 - k * k; g.fillRect(Math.round(bx + 32 + vx * k * 1.6), Math.round(by + 48 + vy * k + 60 * k * k), i % 2 ? 2 : 1, 1); } g.globalAlpha = 1; }
  }
  const at = invgWalk(D, S), fx = D.land.x, fy = D.land.y;
  if (S.since > 0) {
    // the cracks the first planted step leaves, glowing, then cooling away
    const grow = Math.min(1, S.since / 160), cool = Math.max(0, 1 - S.since / 3200);
    if (cool > 0) for (const [i, [dx, dy, L]] of [[-1, 0.1, 15], [1, -0.05, 13], [-1, 0.55, 9], [1, 0.5, 11], [-0.4, 1, 6], [0.5, 1, 7]].entries()) {
      let x = fx, y = fy; const n = Math.round(L * grow);
      g.fillStyle = cool > 0.5 ? '#ff6a40' : cool > 0.2 ? '#a81c22' : '#3a1016'; g.globalAlpha = Math.min(1, cool * 3);
      for (let j = 0; j < n; j++) { x += dx; y += dy + (((i * 7 + j * 3) % 5) - 2) * 0.25; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    }
    g.globalAlpha = 1;
    if (S.since < 500) { const k = S.since / 500, r = 6 + k * 22; g.fillStyle = '#8a8070'; g.globalAlpha = (1 - k) * 0.9;
      for (let a = 0; a < Math.PI * 2; a += 0.22) g.fillRect(Math.round(fx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r * 0.35), 2, 1); g.globalAlpha = 1; }
  }
  if (S.aura > 0) { g.globalAlpha = S.aura * 0.8; g.fillStyle = '#5a0c18'; for (let yy = -2; yy <= 2; yy++) { const hw = Math.round(11 * Math.sqrt(1 - (yy / 3) ** 2)); g.fillRect(at.x - hw, at.y + yy, hw * 2, 1); } g.globalAlpha = 1; }
  g.restore();
}
// over the invader: the wisps and embers off them, the eyes in the dark, the glint, the hands
function invgDrawFront(D, a, now) {
  const t = invgClock(D), A = invgArt(); if (t == null || !A) return;
  const S = invgState(t), { bx, by } = invgDoorAt(D), g = ctx, at = a && D.phase !== 'fall' ? { x: Math.round(a.x), y: Math.round(a.y) } : invgWalk(D, S);
  g.save(); g.imageSmoothingEnabled = false;
  const top = at.y - 28, ex = at.x, ey = at.y - 21;
  const wisp = Math.max(S.aura, S.out > 0 && S.out < 1 ? 0.7 : 0);
  if (wisp > 0) for (let i = 0; i < 16; i++) { const k = ((now / (i % 2 ? 1100 : 800)) + i / 16) % 1, wx = at.x - 8 + ((i * 37) % 17), wy = top + 28 * (0.25 + 0.7 * ((i * 13) % 10) / 10) - k * 20;
    g.fillStyle = i % 3 === 0 && S.aura > 0 ? (k < 0.4 ? '#ff6a40' : '#a81c22') : (i % 2 ? '#1a0a14' : '#3a0c1a'); g.globalAlpha = (1 - k) * wisp; g.fillRect(Math.round(wx + Math.sin(k * 5 + i) * 2), Math.round(wy), i % 3 ? 2 : 1, 1); }
  g.globalAlpha = 1;
  // the eyes, alone in the dark before the invader is seen
  if (S.eyes > 0 && S.out < 0.35) { const ew = S.eyes < 1 ? Math.max(1, Math.round(2 * S.eyes)) : 2; g.globalAlpha = Math.min(1, (0.35 - S.out) * 5);
    g.fillStyle = '#ff2a24'; g.fillRect(ex - 3, ey, ew, 1); g.fillRect(ex + 1, ey, ew, 1); g.fillStyle = '#ffd0b0'; g.fillRect(ex - 3, ey, 1, 1); g.fillRect(ex + 1, ey, 1, 1); g.globalAlpha = 1; }
  // the glint as the foot comes down: a small four-pointed star at the eye
  if (S.since > 80 && S.since < 420) { const k = (S.since - 80) / 340, r = Math.round(Math.sin(k * Math.PI) * 5), gx = ex + 3, gy = ey;
    g.fillStyle = '#fff0e0'; g.fillRect(gx - r, gy, r * 2 + 1, 1); g.fillRect(gx, gy - r, 1, r * 2 + 1); g.fillStyle = '#ff8a64'; g.fillRect(gx - 1, gy - 1, 3, 3); g.fillStyle = '#fff0e0'; g.fillRect(gx, gy, 1, 1); }
  if (S.ext > 0) { invgHands(A, now, S.ext, S.grip, at.x - bx, at.y - 14 - by); g.drawImage(A.hc, bx - INVG_HOX, by - INVG_HOY); }
  g.restore();
}
// the hunt's arrival on screen now: the gate's clock (invasion.js asks this; null once it has gone)
invArrivalK = D => invgClock(D) == null ? null : 1;
invDrawArrival = (D, now) => invgDrawBack(D, now);
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const r = base(game, now), D = invLive(game);
    try { if (D && invgClock(D) != null) invgDrawFront(D, invArrivalActor(game, D), now); } catch (e) {}
    return r;
  };
}
// the world darkens a little while they come; the gate and the invader are drawn again over it, lit
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME;
    try {
      const D = G && G.world === w && invLive(G), t = D && invgClock(D);
      if (t != null && !G.invOmen) {
        const k = invgState(t).dim;
        if (k > 0.01) {
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(14,4,16,${(INVG.dim * k).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
          const Z = w.zoom || ZOOM; ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
          try { drawNetDuelRing(G, now); } finally { ctx.restore(); }
        }
      }
    } catch (e) {}
    return r;
  };
}
// the name card, slid in from the left onto a slanted dark band as the first step lands (screen px, over the HUD; high, clear of the
// hunt's panel low in the middle)
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => {
    const r = base(game, now);
    try {
      const D = game && game.scene === 'world' && invLive(game), t = D && invgClock(D);
      if (t != null) { const k = invgState(t).card; if (k > 0) invgCard(game, D, k); }
    } catch (e) {}
    return r;
  };
}
function invgCard(game, D, k) {
  const me = D.champ || (game.net && game.net.role === 'host') ? 'h' : 'i';
  const tag = me === 'i' ? 'YOUR PREY  ·  you have crossed into their world' : D.champ ? `FALLEN ${D.style && typeof INVM_STYLES === 'object' && INVM_STYLES[D.style] ? INVM_STYLES[D.style].tag : 'CHAMPION'}  ·  sent by the God of War` : 'INVADER  ·  a living hunter', name = me === 'i' ? D.host : D.name;
  const bw = Math.min(VW * 0.62, 300), bh = 40, y0 = Math.round(VH * 0.27), x0 = Math.round(-bw + (VW / 2 - bw / 2 + bw) * k);
  ctx.save();
  ctx.fillStyle = 'rgba(12,4,12,0.92)'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + bw, y0); ctx.lineTo(x0 + bw - 14, y0 + bh); ctx.lineTo(x0, y0 + bh); ctx.fill();
  ctx.fillStyle = '#b01c26'; ctx.fillRect(x0, y0 - 2, bw - 1, 2); ctx.fillRect(x0, y0 + bh, bw - 15, 2);
  text(tag, x0 + 12, y0 + 10, '#ff6a58', 8, 'left');
  text(name || '', x0 + 12, y0 + 27, '#fff2ea', 15, 'left');
  ctx.restore();
}

// ---------------------------------------------------------------- the Pact page (2026-12-05, the user: "Yes, the gate")
// The page's picture (invasion.js drawInvPact) shows the gate too, in place of the sky circle, the beam and the falling hunter:
// the same clock run INVG.pactSpeed times faster from INVP.show, so the first step lands at INVP.land (Enter skips to just after
// it), and held once the door has shut (it does not sink: the hunter stands before it). The page draws in device pixels; these
// draw in its logical ones (x R).
INVG.pactSpeed = INV.fall / (INVP.land - INVP.show);
INVG.pactHold = 7400;
INVG.pactShade = 0.45;   // (how much the night picture shades the door's stone)
function invgPactD(t, sx, gy) {
  const gt = Math.min(INVG.pactHold, Math.max(0, (t - INVP.show) * INVG.pactSpeed));
  const land = { x: sx, y: gy }, shade = INVG.pactShade;
  return gt < INV.fall ? { phase: 'fall', fallT: gt, land, shade } : { phase: 'fight', t: INV.time - (gt - INV.fall), land, shade };
}
function invgPactBack(A, t, now, sx, gy) {
  if (t <= INVP.show) return;
  ctx.save(); ctx.setTransform(A.R, 0, 0, A.R, 0, 0); ctx.imageSmoothingEnabled = false;
  try { invgDrawBack(invgPactD(t, sx, gy), now); } finally { ctx.restore(); }
}
function invgPactFront(A, t, now, sx, gy) {
  if (t <= INVP.show) return;
  const D = invgPactD(t, sx, gy), gt = invgClock(D); if (gt == null) return;
  const S = invgState(gt), R = A.R, g = ctx;
  // the hunter's shape (your own hero's, black, red-rimmed): small and deep in the doorway, then out before it, red-eyed
  if (A.sil && S.out > 0) {
    const at = invgWalk(D, S), sc = 0.72 + 0.28 * S.out, w = Math.round(A.sil.width * sc), h = Math.round(A.sil.height * sc);
    const x = Math.round(at.x * R - w / 2), y = Math.round((at.y + 1) * R - h);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = Math.min(1, S.out * 3);
    g.drawImage(A.sil, x, y, w, h); g.globalAlpha = 1;
    if (S.out >= 0.35) { const ex = x + A.silEye.x * sc, ey = Math.round(y + A.silEye.y * sc), s = Math.ceil(R);
      g.fillStyle = '#ff2a24'; g.fillRect(Math.round(ex - 3 * R), ey, 2 * s, s); g.fillRect(Math.round(ex + R), ey, 2 * s, s);
      g.fillStyle = '#ffb090'; g.fillRect(Math.round(ex - 3 * R), ey, s, s); g.fillRect(Math.round(ex + R), ey, s, s); }
    g.restore();
  }
  ctx.save(); ctx.setTransform(R, 0, 0, R, 0, 0); ctx.imageSmoothingEnabled = false;
  try { invgDrawFront(D, null, now); } finally { ctx.restore(); }
  // the giant eye in the torn sky above them (below)
  try { INVG_EYE.draw(A, t, now, sx); } catch (e) {}
}

// ---------------------------------------------------------------- the eye over the Pact page (2026-12-05, BUILD IT)
// The user: "when champion comes out The 1 Giant eyes above him opens thats when the pact shows up, the eye only shows during this
// pact page only", then "need it more ominus more scarry" (mock-ups: tools/art/invasion/pact_eye_mock.js, mockups/gate/pact_eye*).
// As the hunter's foot lands the sky tears open over them (a jagged black rift edged with glowing crimson cracks, the picture
// jolts and darkens under a dim red bleed); the eye opens slowly inside it (catching a third of the way), a sickly yellowed,
// heavily veined white, a near-black iris with a burning core, a slit pupil that narrows as it fixes on your hero, thick wrinkled
// lids with jagged lashes, a tear of blood crawling from each corner; it stares at your hero, twitching now and then. The pact
// panel comes in once it is open (INVP.panelIn). Only on the page, never in the world.
const INVG_EYE = (() => {
  const E = { rx: 62, ry: 25, iris: 17, y: 56, rift: [3900, 4350], open: [4300, 5000] };
  const BY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const W = 2 * E.rx + 80, H = 2 * E.ry + 110, cx = W / 2, cy = 52;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // the almond's half height at x, fully open
  const half = x => { const u = Math.abs(x) / E.rx; return u >= 1 ? 0 : E.ry * Math.pow(1 - u * u, 0.75); };
  // the rift: a jagged edge round the eye, wider than it (its half height per column, a little ragged), made once
  const RX = E.rx + 16, riftH = []; for (let X = -RX; X <= RX; X++) { const u = Math.abs(X) / RX; riftH.push(u >= 1 ? 0 : (E.ry + 11) * Math.pow(1 - u * u, 0.6) + (rnd() - 0.5) * 5 + (X % 7 === 0 ? 4 : 0)); }
  const riftAt = X => riftH[Math.max(0, Math.min(riftH.length - 1, Math.round(X) + RX))];
  // cracks running out from the rift into the sky, made once
  const cracks = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + rnd() * 0.3; let x = Math.cos(a) * RX * 0.92, y = Math.sin(a) * (E.ry + 10); const n = 6 + (rnd() * 12 | 0), pts = [];
    for (let j = 0; j < n; j++) { x += Math.cos(a) * 1.4 + (rnd() - 0.5) * 1.8; y += Math.sin(a) * 0.9 + (rnd() - 0.5) * 1.4; pts.push([Math.round(x), Math.round(y)]); } cracks.push(pts); }
  // veins over the white: crooked, branching lines from both corners toward the iris
  const veins = []; for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1; let x = side * (E.rx - 2 - rnd() * 6), y = (rnd() - 0.5) * 14; const n = 10 + (rnd() * 18 | 0);
    for (let j = 0; j < n; j++) { x -= side * (0.8 + rnd() * 1.2); y += (rnd() - 0.5) * 2.2; veins.push([Math.round(x), Math.round(y), j < 4 ? 2 : 1]); } }
  // where the eye looks: at your hero (left and down), with a sudden small jump now and then
  const look = now => { const k = Math.floor(now / 1300), j = (k * 7919) % 5; const base = [-12, 4], tw = now % 1300 < 160 ? [[3, -2], [-3, 1], [2, 2], [0, -2], [-2, -1]][j] : [0, 0]; return [base[0] + tw[0], base[1] + tw[1]]; };
  function paint(now, rift, lid, t) {
    const D = g.createImageData(W, H), p = D.data, set = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; p[i] = col[0]; p[i + 1] = col[1]; p[i + 2] = col[2]; p[i + 3] = 255; };
    const [lx, ly] = look(now), pulse = 0.85 + 0.15 * Math.sin(now / 260), pupil = 2.6 - 1.5 * Math.min(1, Math.max(0, (t - E.open[1]) / 900));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x - cx + 0.5, Y = y - cy + 0.5, h = half(X) * lid, rh = riftAt(X) * rift;
      if (Math.abs(Y) < h) {
        // the eye: the white (yellowed, darker toward the corners and under the lid), the iris, the slit
        const ix = X - lx, iy = Y - ly, ir = Math.hypot(ix, iy * 1.05);
        let col;
        if (ir < E.iris) {
          const k = ir / E.iris;
          col = k > 0.9 ? [22, 2, 6] : k > 0.72 ? [70, 4, 12] : k > 0.45 ? [150, 14, 22] : k > 0.25 ? [222, 52, 30] : [255, 150, 70];
          if (k > 0.45 && k < 0.9 && BY[y & 3][x & 3] < 4) col = [40, 2, 8];   // (dark fibres in the iris)
          if (Math.abs(ix) < pupil * (1 - Math.pow(Math.abs(iy) / E.iris, 2)) + 0.3) col = [2, 0, 2];   // the slit
          if (ix > -9 && ix < -6 && iy > -9 && iy < -6) col = [255, 226, 200];   // the glint
        } else {
          const u = Math.abs(X) / E.rx, under = Y < -h + 5 ? 2 : Y < -h + 9 ? 1 : 0;
          col = u > 0.82 ? [120, 72, 58] : u > 0.65 ? [160, 118, 88] : [196, 172, 128];
          if (under === 2) col = [70, 40, 36]; else if (under === 1) col = col.map(v => v * 0.7 | 0);
          if (Math.abs(Y) > h - 2 && u < 0.9) col = [118, 40, 40];   // (raw red where the lids meet it)
        }
        set(x, y, col);
      } else if (Math.abs(Y) < h + 4 && Math.abs(X) < E.rx + 3 && lid > 0.02) {
        // the lids: thick, almost black, wrinkled, a raw red edge against the eye
        const d = Math.abs(Y) - h; set(x, y, d < 1.2 ? [130, 12, 24] : (Math.round(X * 0.5 + Y) % 5 === 0 ? [44, 10, 20] : [20, 4, 12]));
      } else if (Math.abs(Y) < rh) {
        // the rift: a black tear in the sky, a deep red swirl far in it
        const d = Math.hypot(X / RX, Y / (E.ry + 11)), lv = Math.floor((1 - d) * 6 * pulse);
        set(x, y, Math.abs(Math.abs(Y) - rh) < 1.3 ? [190, 24, 30] : BY[y & 3][x & 3] < lv - 2 ? [52, 4, 12] : [6, 1, 4]);
      } else {
        // the sky bleeds a dim red round the rift (dithered)
        const d = Math.hypot(X / (RX + 34), Y / (E.ry + 44)); if (d >= 1) continue;
        const lv = Math.floor((1 - d) * 10 * rift * pulse);
        if (BY[y & 3][x & 3] < lv) set(x, y, lv > 7 ? [150, 14, 26] : lv > 4 ? [90, 6, 18] : [48, 2, 12]);
      }
    }
    // the cracks into the sky, glowing, growing as the rift tears open
    for (const pts of cracks) { const n = Math.round(pts.length * rift); for (let j = 0; j < n; j++) { const [x, y] = pts[j]; set(cx + x, cy + y, j < n - 2 ? [210, 40, 36] : [255, 120, 80]); } }
    if (lid > 0.04) {
      // the veins over the white
      for (const [vx, vy, w] of veins) if (Math.abs(vy) < half(vx) * lid - 1 && Math.hypot(vx - lx, vy - ly) > E.iris + 0.5) { set(cx + vx, cy + vy, [150, 20, 28]); if (w > 1) set(cx + vx, cy + vy + 1, [110, 14, 22]); }
      // jagged lashes along the upper lid, and a deep crease over it
      for (let X = -E.rx + 8; X <= E.rx - 8; X++) { const top = cy - half(X) * lid - 4;
        if (X % 5 === 0) { const L = 3 + ((X * 13) & 3); for (let j = 0; j < L; j++) set(cx + X + Math.round(X / E.rx * j), top - j, [12, 2, 8]); }
        set(cx + X, top - 4 - (1 - Math.abs(X) / E.rx) * 4, [70, 8, 22]); }
      // blood tears from both corners, crawling down
      const tl = Math.min(1, Math.max(0, (t - E.open[1]) / 2200));
      for (const s of [-1, 1]) { const x0 = cx + s * (E.rx - 5), y0 = cy + 2, L = Math.round(tl * 34);
        for (let j = 0; j < L; j++) { const x = x0 + Math.round(Math.sin(j * 0.3 + s) * 1.2); set(x, y0 + j, j > L - 3 ? [220, 30, 30] : [130, 8, 16]); if (j < L - 6) set(x + 1, y0 + j, [80, 4, 12]); }
        if (L > 2) { set(x0, y0 + L, [240, 50, 40]); set(x0 + 1, y0 + L, [160, 10, 20]); } }
    }
    g.putImageData(D, 0, 0);
  }
  return { E, draw: (A, t, now, sx) => {
    const r0 = (t - E.rift[0]) / (E.rift[1] - E.rift[0]); if (r0 <= 0) return;
    const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k), rift = ease(r0), o = (t - E.open[0]) / (E.open[1] - E.open[0]);
    // (the eye opens slowly, catches halfway, then opens the rest of the way)
    const lid = o <= 0 ? 0 : o < 0.45 ? ease(o / 0.45) * 0.35 : o < 0.6 ? 0.35 : 0.35 + 0.65 * ease((o - 0.6) / 0.4);
    paint(now, rift, lid, t);
    const R = A.R, shake = r0 > 0 && r0 < 1.2 ? Math.round(Math.sin(now / 23) * R) : 0;
    const x = Math.round((sx - W / 2) * R) + shake, y = Math.round((E.y - cy) * R);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    // (the whole picture darkens a little under it)
    ctx.fillStyle = `rgba(20,0,6,${(0.28 * rift).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(c, x, y, W * R, H * R); ctx.restore();
  } };
})();
INVP.panelIn = INVG_EYE.E.open[1];   // (the pact panel comes in once the eye is open)
