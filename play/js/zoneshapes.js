'use strict';
// ZONES WITHOUT BOXES (2026-12-28, the user: "so trees arnt placed like a box with an opening at the top/bottom", then BUILD IT). Every area of the
// Wilds was a rectangle of land in the sea with a straight wall of trees along its top and bottom, and a side zone had one narrow gap to come in by.
// The builder still lays them out that way, so that every random roll after them stays as it was. Once the land is finished (after openplaces.js) this
//   COAST   cuts the outline: bays, points and rounded corners. A cut cell is the open sea (M.sea, the tileset's own water tile), drawn with the same
//           shore as the rest (world.js edgeTrim, seaShores). A side zone gets one of four shapes (ZSHAPE.kinds); a road area keeps its river banks
//           and is cut along the top and the bottom.
//   WOOD    takes the old wall trees out (M.band) and plants a wood of uneven depth along the new coast, open to the water here and there, with
//           loose trees before it.
//   WAY IN  the land runs out to the bridge on both sides of it, and the wood opens wider and wider from there.
// Kept clear of it all: the road and its trails, the places off it, plateaus, tents, pools, waystones and crossings. The cloud isles have their own shapes.
const ZSHAPE = { on: true, kinds: ['round', 'long', 'bean', 'grove'], way: 3, least: 0.62, count: {}, n: 0 };
const zsNoise = rnd => { const sx = Math.floor(rnd() * 1e6), sy = Math.floor(rnd() * 1e6);
  const h = (x, y) => { let v = ((x + sx) * 374761393 + (y + sy) * 668265263) >>> 0; v = ((v ^ (v >>> 13)) * 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  return (x, y, s) => { x /= s; y /= s; const X = Math.floor(x), Y = Math.floor(y), e = t => t * t * (3 - 2 * t), fx = e(x - X), fy = e(y - Y), m = (a, b, k) => a + (b - a) * k; return m(m(h(X, Y), h(X + 1, Y), fx), m(h(X, Y + 1), h(X + 1, Y + 1), fx), fy); }; };
function* zoneShapes() {
  const WW = WILDS.w, maps = new Map(), stones = OPLACE.stones || opStones(), old = WILDS.reach.slice();
  for (const R of REGIONS) for (const q of [R, ...(R.subs || [])]) { const M = MAPS[q.map]; if (!M || !M.band || !M.gen || M.town || M.z2field || M.tileset === ISLES.ts || R.zone < 0) continue; (maps.get(M) || maps.set(M, []).get(M)).push({ q, R, sub: q !== R }); }
  let tick = 0;
  for (const [M, U] of maps) {
    ZSHAPE.ms = (ZSHAPE.ms || 0) + (tick ? performance.now() - tick : 0); yield; tick = performance.now();
    const w = M.w, h = M.h, n = w * h, sub = U[0].sub, TH = ZONE_THEMES[U[0].R.zone], key = String(U[0].q.map).split('~')[0], rnd = seededRng([...key].reduce((a, c) => (a * 47 + c.charCodeAt(0)) >>> 0, (WORLD_SEED ^ 0x5ea5) >>> 0)), rr = (a, b) => a + rnd() * (b - a), noise = zsNoise(rnd);
    const inn = (x, y) => x >= 0 && y >= 0 && x < w && y < h, I = (x, y) => y * w + x;
    // ---- what stays as it is. keep: 1 land that stays, 2 and no new tree there either
    const keep = new Uint8Array(n), hold = (x0, y0, x1, y1, v) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, x1); x++) keep[I(x, y)] = Math.max(keep[I(x, y)], v); };
    const segs = []; for (let k = 0; k + 1 < (M.trail || []).length; k++) segs.push([...M.trail[k], ...M.trail[k + 1]]); for (const s of M.spurs || []) segs.push(s);
    for (const [ax, ay, bx, by] of segs) { hold(Math.min(ax, bx) - 4, Math.min(ay, by) - 4, Math.max(ax, bx) + 4, Math.max(ay, by) + 4, 1); hold(Math.min(ax, bx) - 2, Math.min(ay, by) - 2, Math.max(ax, bx) + 2, Math.max(ay, by) + 2, 2); }
    for (const p of M.pockets || []) { hold(p.x0 - 3, p.y0 - 3, p.x1 + 3, p.y1 + 3, 1); hold(p.x0 - 1, p.y0 - 1, p.x1 + 1, p.y1 + 1, 2); }
    for (const s of M.waterShapes || []) hold(s[1] - s[3] - 4, s[2] - s[4] - 4, s[1] + s[3] + 4, s[2] + s[4] + 4, 2);
    for (const [b, f, ox, oy] of M.objB) { const r = objFrame(b, f); if (r && r[2] > 44 && !M.band.has([b, f, ox, oy].join())) hold((ox + r[4]) / 16 - 2, (oy + r[5]) / 16 - 1, (ox + r[4] + r[2]) / 16 + 2, (oy + r[5] + r[3]) / 16 + 3, 2); }
    if (M.goddessTown) { const [x0, y0, x1, y1] = M.goddessTown.box; hold(x0 - 3, y0 - 3, x1 + 3, y1 + 3, 1); hold(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 2); hold(0, M.goddessTown.road[0] - 3, w - 1, M.goddessTown.road[1] + 3, 2); }   // (its street, shops and plaza)
    const ways = [];   // the ways in: [column, from the top?]
    for (const { q, R, sub } of U) {
      for (const P of PLAT.list) hold(P.x - 3 - q.ox, P.y - 3 - q.oy, P.x + P.w + 2 - q.ox, P.y + P.h + 2 - q.oy, 2);
      for (const [a, b] of stones) { const x = a - q.ox, y = b - q.oy; if (x > -4 && y > -4 && x < w + 4 && y < h + 4) { hold(x - 4, y - 4, x + 4, y + 4, 1); hold(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 2); } }
      if (!sub) for (const b of WILDS.bridges) if (b) { if (b.x0 >= q.ox - 8 && b.x0 < q.ox + 8 || b.x1 >= q.ox - 2 && b.x1 < q.ox + 8) hold(0, b.y - q.oy - 4, Math.max(5, b.x1 - q.ox + 2), b.y + b.h - q.oy + 4, 2); if (b.x0 >= q.ox + w - 8 && b.x0 < q.ox + w + 2) hold(Math.min(w - 6, b.x0 - q.ox - 2), b.y - q.oy - 4, w - 1, b.y + b.h - q.oy + 4, 2); }
      for (const u of sub ? [q] : q.subs || []) if (u.path && u.path.length) ways.push([Math.min(...u.path.map(p => p[0])) - q.ox + 0.5, sub ? !!u.below : !u.below]);
    }
    // the land runs out to each bridge, wider the further in
    for (const [gx, top] of ways) for (let k = 0; k < 11; k++) { const y = top ? k : h - 1 - k, r = ZSHAPE.way + 0.35 * k + 0.6 * (noise(gx, k, 3) - 0.5); hold(gx - r, y, gx + r + 0.5, y, 1); hold(gx - r + 0.6, y, gx + r, y, 2); }
    // ---- THE COAST
    const sea = new Uint8Array(n), kind = sub ? ZSHAPE.kinds[Math.floor(rnd() * 4)] : 'road'; ZSHAPE.count[kind] = (ZSHAPE.count[kind] || 0) + 1;
    const open0 = M.solid.reduce ? M.solid.reduce((a, v) => a + (v ? 0 : 1), 0) : 0, p1 = rnd() * 6.28, p2 = rnd() * 6.28, p3 = rnd() * 6.28, bay = [rr(-0.35, 0.35), (ways[0] ? ways[0][1] : rnd() < 0.5) ? 1.02 : -1.02], bend = rnd() < 0.5 ? 1 : -1;
    const lay = k => {   // (k: how deep it cuts)
      sea.fill(0); const memo = new Map();   // (worked out once for each block of two by two cells)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (keep[I(x, y)]) continue; const X = Math.floor(x / 2) * 2 + 1, Y = Math.floor(y / 2) * 2 + 1, mk = sub ? Y * 99 + X : (y < h / 2 ? 0 : 99) + X; let s = memo.get(mk);
        if (sub) { if (s === undefined) {
          let a = (X - w / 2) / (w / 2), b = (Y - h / 2) / (h / 2); if (kind === 'long') b = b * 1.14 + bend * 0.2 * Math.sin(a * 2.8);
          const t = Math.atan2(b, a), p = kind === 'round' ? 2.3 : 2.9, d = (Math.abs(a) ** p + Math.abs(b) ** p) ** (1 / p);
          s = d + k * (0.07 * Math.sin(2 * t + p1) + 0.06 * Math.sin(3 * t + p2) + 0.04 * Math.sin(5 * t + p3) + 0.14 * (noise(X, Y, 5) - 0.5) + 0.16 * (noise(X + 50, Y, 2.6) - 0.5)) > 0.97 - 0.05 * k || (kind === 'bean' && Math.hypot((a - bay[0]) * 1.5, b - bay[1]) < 0.5 * k)
            || Math.min(X, w - X) < k * (6 * noise(X < w / 2 ? 0 : 300, Y, 4.5) - 1.6) || Math.min(Y, h - Y) < k * (5 * noise(X, Y < h / 2 ? 600 : 900, 5) - 1.6); memo.set(mk, s); }
        } else {
          const e = Math.min(X, w - X), up = y < h / 2, c = Math.max(0, 7 - e) * 0.75, d = s !== undefined ? s : k * (c + Math.max(0, 5.2 * noise(X, up ? 0 : 400, 9) + 3.4 * noise(X, up ? 40 : 440, 3.4) - 1.7));
          memo.set(mk, d); s = (up ? y : h - 1 - y) < Math.round(d);
        }
        if (s) sea[I(x, y)] = 1;
      }
      // no thin spits and no narrow inlets: land and sea are both made of blocks three cells wide
      const out3 = (x, y) => !inn(x, y) || sea[I(x, y)], blocks = v => { const ok = new Uint8Array(n); for (let y = -1; y < h - 1; y++) for (let x = -1; x < w - 1; x++) { let all = true; for (let j = 0; j < 3 && all; j++) for (let i = 0; i < 3; i++) if ((out3(x + i, y + j) ? 1 : 0) !== v) { all = false; break; } if (all) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (inn(x + i, y + j)) ok[I(x + i, y + j)] = 1; } return ok; };
      { const L = blocks(0); for (let i = 0; i < n; i++) if (!sea[i] && !L[i] && !keep[i]) sea[i] = 1; const W3 = blocks(1); for (let i = 0; i < n; i++) if (sea[i] && !W3[i]) sea[i] = 0; }
      // no lone cells: a cell of sea with land on three sides is land, and the other way round
      const S = (x, y) => !inn(x, y) || sea[I(x, y)];
      for (let g = 0; g < 6; g++) { let c = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = S(x - 1, y) + S(x + 1, y) + S(x, y - 1) + S(x, y + 1), i = I(x, y); if (sea[i] && (m <= 1 || (!S(x - 1, y) && !S(x + 1, y)) || (!S(x, y - 1) && !S(x, y + 1)))) { sea[i] = 0; c++; } else if (!sea[i] && !keep[i] && (m >= 3 || (S(x - 1, y) && S(x + 1, y)) || (S(x, y - 1) && S(x, y + 1)))) { sea[i] = 1; c++; } } if (!c) break; }
    };
    const flood = (start, ok) => { const s = new Uint8Array(n), st = start.filter(ok), go = i => { if (!s[i] && ok(i)) { s[i] = 1; st.push(i); } }; for (const i of st) s[i] = 1; while (st.length) { const i = st.pop(), x = i % w; if (x + 1 < w) go(i + 1); if (x) go(i - 1); if (i + w < n) go(i + w); if (i >= w) go(i - w); } return s; };
    const home = []; { const cx = sub ? Math.floor(ways[0] ? ways[0][0] : w / 2) : Math.floor(w / 2), cy = sub ? (ways[0] && ways[0][1] ? 4 : h - 5) : Math.round((M.trail && M.trail[1] ? M.trail[1][1] : h / 2)); let best = -1, bd = 1e9; for (let i = 0; i < n; i++) if (!M.solid[i] && M.reach[i]) { const d = Math.hypot(i % w - cx, (i - i % w) / w - cy); if (d < bd) { bd = d; best = i; } } home.push(best); }
    for (let k = 1.15; k > 0.2; k -= 0.2) {
      lay(k);
      const edge = []; for (let i = 0; i < n; i++) { const x = i % w, y = (i - x) / w; if (!x || !y || x === w - 1 || y === h - 1) edge.push(i); }
      const out = flood(edge, i => !!sea[i]); for (let i = 0; i < n; i++) if (sea[i] && !out[i]) sea[i] = 0;   // (no lakes)
      const land = flood(home, i => !sea[i]); for (let i = 0; i < n; i++) if (!sea[i] && !land[i]) sea[i] = 1;   // (no islets)
      let left = 0; for (let i = 0; i < n; i++) if (!sea[i] && !M.solid[i]) left++; if (left >= open0 * ZSHAPE.least) break;
    }
    // ---- THE WOOD: how far each cell is from the water, and how deep the wood is there
    const far = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = I(x, y); let d = sea[i] ? 0 : y === 0 || y === h - 1 || (sub && (x === 0 || x === w - 1)) ? 1 : 99; if (x && far[i - 1] + 1 < d) d = far[i - 1] + 1; if (y && far[i - w] + 1 < d) d = far[i - w] + 1; far[i] = d; }
    for (let i = n - 1; i >= 0; i--) { if ((i + 1) % w && far[i + 1] + 1 < far[i]) far[i] = far[i + 1] + 1; if (i + w < n && far[i + w] + 1 < far[i]) far[i] = far[i + w] + 1; }
    const depth = (x, y) => { const v = noise(x, y, 6.5) * 0.75 + noise(x + 90, y, 3) * 0.25, d = (v - (sub ? 0.32 : 0.25)) * (sub ? 12 : 13); return d < 1.2 ? 0 : Math.min(6.5, 1.6 + d); };
    const wood = new Uint8Array(n), mid = kind === 'grove' ? [w / 2 + rr(-5, 5), h / 2 + rr(-1.5, 1.5), rr(3.2, 4.6), rr(2, 2.8)] : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = I(x, y); if (sea[i] || keep[i] === 2) continue; if (far[i] <= depth(x, y) || (mid && ((x - mid[0]) / mid[2]) ** 2 + ((y - mid[1]) / mid[3]) ** 2 < 0.75 + 0.5 * noise(x, y, 3))) wood[i] = 1; }
    // ---- laid down: the old wall goes, the sea comes in, the new wood is planted
    const was = M.solid.slice(), bandAt = M.bandCells, set = (i, v) => { M.solid[i] = v; const x = i % w, y = (i - x) / w; for (const { q } of U) { const g = (q.oy + y) * WW + q.ox + x; WILDS.solid[g] = v; if (v) WILDS.reach[g] = 0; } if (v) M.reach[i] = 0; };
    const gone = M.shapeGone = [];   // (what went into the sea: landmarks.js still counts it, so that its rolls stay as they were)
    M.objB = M.objB.filter(o => { if (M.band.has(o.join())) return false; const r = objFrame(o[0], o[1]); if (!r) return true; const x = Math.floor((o[2] + r[4] + r[2] / 2) / 16), y = Math.floor((o[3] + r[5] + r[3] - 2) / 16); if (inn(x, y) && sea[I(x, y)]) { gone.push(o); return false; } return true; });
    const foot = new Set(M.objB.map(([b, f, ox, oy]) => { const r = objFrame(b, f); return r ? Math.floor((ox + r[4] + r[2] / 2) / 16) + ',' + Math.floor((oy + r[5] + r[3] - 2) / 16) : ''; })), under = i => foot.has((i % w) + ',' + Math.floor(i / w));
    for (let i = 0; i < n; i++) if (sea[i]) { setTile(M, i % w, Math.floor(i / w), TH.pool, 1); M.overlay[i] = 0; set(i, 1); } else if (bandAt.has(i) && !wood[i] && was[i] && !under(i) && !(PLAT.walls && U.some(({ q }) => PLAT.walls.has((q.oy + Math.floor(i / w)) * WW + q.ox + i % w)))) set(i, 0);
    const planted = M.objB.length;
    const can = (x, y) => inn(x, y) && wood[I(x, y)], stand = new Set();
    // (a crown needs land behind it: tidyworld.js takes out whatever hangs over the water)
    for (let y = 1; y < h; y += 2) for (let x = y % 4 === 1 ? 0 : 1; x < w; x += 2) {
      if (!can(x, y) || foot.has(x + ',' + y) || y < 3 || sea[I(x, y - 1)] || sea[I(x, y - 2)] || (x > 0 && sea[I(x - 1, y)]) || (x + 1 < w && sea[I(x + 1, y)])) continue;
      stand.add(x + ',' + y);
    }
    for (const s of stand) { const [x, y] = s.split(',').map(Number), front = !stand.has((x - 1) + ',' + (y + 2)) && !stand.has((x + 1) + ',' + (y + 2)), T1 = TH.band[front ? 1 : 0]; placeObj(M, T1[0], T1[1], x * 16 + 8, y * 16 + (y + 1 < h && !sea[I(x, y + 1)] ? 14 : 10)); foot.add(s); for (const [a, b] of [[x, y], [x, y - 1], [x + 1, y], [x + 1, y - 1]]) if (can(a, b)) set(I(a, b), 1); }
    // (a wood cell no tree's picture covers is open ground, as world.js openBareWalls makes it: here already, so that the shore knows)
    { const cov = new Uint8Array(n); for (const [b, f, ox, oy] of M.objB) { const q = objFrame(b, f); if (!q) continue; const x0 = ox + q[4] + 3, x1 = ox + q[4] + q[2] - 3, y0 = oy + q[5] + 3, y1 = oy + q[5] + q[3] - 1; for (let y = Math.max(0, Math.ceil((y0 - 8) / 16)); y < h && y * 16 + 8 <= y1; y++) for (let x = Math.max(0, Math.ceil((x0 - 8) / 16)); x < w && x * 16 + 8 <= x1; x++) cov[I(x, y)] = 1; }
      for (let i = 0; i < n; i++) if (M.solid[i] && !sea[i] && !cov[i] && (bandAt.has(i) || wood[i]) && !U.some(({ q }) => PLAT.walls.has((q.oy + Math.floor(i / w)) * WW + q.ox + i % w))) set(i, 0); }
    // loose trees and bushes before the wood, and by the open shore
    const isOpen = (x, y) => inn(x, y) && !M.solid[I(x, y)];
    for (let y = 2; y < h - 1; y++) for (let x = 2; x < w - 2; x++) { const i = I(x, y); if (!isOpen(x, y) || keep[i] || foot.has(x + ',' + y) || (M.overlay[i] & 0xff) || far[i] < 2) continue; const e = far[i] - depth(x, y); if (e > 4 || rnd() > (e < 2 ? 0.09 : 0.045) || !opJoined(isOpen, x, y)) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => foot.has((x + a) + ',' + (y + b)))) continue; const o = rnd() < 0.62 ? TH.band[1] : TH.hedge; placeObj(M, o[0], o[1], x * 16 + 8, y * 16 + 14); foot.add(x + ',' + y); set(i, 1); }
    M.shapeNew = new Set(M.objB.slice(planted).map(o => o.join()));
    // whatever can no longer be walked to is wood too; the ground opened by the old wall can be
    const walk = flood(home, i => !M.solid[i]); for (let i = 0; i < n; i++) { if (M.solid[i]) continue; if (!walk[i]) { if (M.reach[i]) set(i, 1); continue; } M.reach[i] = 1; const x = i % w, y = (i - x) / w; for (const { q } of U) { const g = (q.oy + y) * WW + q.ox + x; if (!WILDS.solid[g]) WILDS.reach[g] = 1; } }
    M.sea = sea; M.riverSides = !sub; delete M._trim; M.shape = kind; ZSHAPE.n++;
  }
  ZSHAPE.now = WILDS.reach.slice(); ZSHAPE.old = old;
}
// (?squares=1 on the test port 8768: the old outlines, to compare)
if (ZSHAPE.on && !(location.port === '8768' && /[?&]squares=1/.test(location.search))) {
  const it = zoneShapes(); if (!(window.zchBootJob && zchBootJob('zoneshapes', it))) { try { for (let r = it.next(); !r.done; r = it.next()) {} } catch (e) { console.warn('zoneshapes:', e); } }
}
