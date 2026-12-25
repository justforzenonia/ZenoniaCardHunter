'use strict';
// FEWER INVISIBLE WALLS IN THE WILDS (2026-12-07, the user: "Way to many invisible walls/collision", then "the walls are in the
// wilds"). Two kinds of block were found that you could not see coming:
//   1 WALLS LEFT BY TREES THAT ARE GONE: the area maps the Wilds are stitched from mark each tree's ground solid, and pines carry
//     no box of their own (their map cells are their collision). The thinning and tidying passes leave out about 4,000 of the
//     maps' trees, but their cells stayed solid: a wall on bare grass, or under the edge of a neighbour's leaves. A solid cell
//     opens when, in a Wild area: its ground is one of that area's common open-ground tiles (so cliffs, water and walls never
//     open), nothing is laid over it, it is no object's footprint (a tree's trunk, +-14 px round its foot; a rock's, hut's or
//     crate's whole base), at most one picture covers it (where crowns overlap, in a forest, it stays shut), it is not water,
//     and it touches open ground (or one more cell in from it).
//   2 LONE BUSHES: the white flower bush 43:0 and the small bush 11:0 are hedge pieces as well as scattered decoration. A hedge
//     (two or more side by side) still blocks; a lone one is walked through like the flowers.
// Run once per overworld (makeOverworld), after everything is placed. WALK.on = false leaves the Wilds as they were.
const WALK = { on: true, share: 0.04, bushes: new Set(['043:0', '011:0']), near: 22, nearY: 14, pad: 8, trunk: 14, trunkH: 28, tall: 1.4, depth: 2, skip: new Set(['049']) };
// which pixels of an object's picture are drawn (cut once per frame from the atlas; null if the atlas cannot be read: its box counts)
const WALK_MASK = new Map();
function walkMask(f) {
  if (WALK_MASK.has(f)) return WALK_MASK.get(f);
  let A = null;
  try {
    const im = img(D.objects.img);
    if (im && im.width) {
      const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
      const g = c.getContext('2d'); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, f[2], f[3]).data, a = new Uint8Array(f[2] * f[3]);
      for (let k = 0; k < a.length; k++) a[k] = d[k * 4 + 3] > 60 ? 1 : 0;
      A = { w: f[2], h: f[3], a };
    }
  } catch (e) { A = null; }
  WALK_MASK.set(f, A); return A;
}
function wildsWalk(w) {
  if (!WALK.on || !w || !w.map || !w.objects) return;
  const m = w.map, regs = REGIONS.filter(r => r.zone >= 0 && r.zone < 5 && !r.town && r.key !== 'town' && MAPS[r.map]);
  const inWild = x => regs.some(R => x >= R.ox * T && x < (R.ox + R.w) * T);
  // 2 lone bushes
  const hedge = w.objects.filter(o => o.box && (o.bank === '043' || o.bank === '011') && inWild(o.x)), bush = hedge.filter(o => WALK.bushes.has(o.bank + ':' + o.fi));
  let bushes = 0;
  // (2026-12-25: every bush was held against every hedge piece of the Wilds, ~60 ms a build; now only against those in its own and
  // the two neighbouring strips, WALK.near wide: the same answers)
  const strips = new Map(), strip = x => Math.floor(x / WALK.near); for (const q of hedge) { const k = strip(q.x), L = strips.get(k); if (L) L.push(q); else strips.set(k, [q]); }
  for (const o of bush) {   // (a hedge alternates 11:0 and 11:1: any hedge piece beside it makes it a hedge)
    const s = strip(o.x), twin = [s - 1, s, s + 1].some(k => (strips.get(k) || []).some(q => q !== o && Math.abs(q.x - o.x) < WALK.near && Math.abs(q.bottom - o.bottom) < WALK.nearY));
    if (!twin) { o.box = null; o.walkThrough = true; bushes++; }
  }
  // 1 walls left by trees that are gone (the map is kept between visits: its cells open once)
  let cells = 0;
  if (m._walked) { w._walkStats = { bushes, cells: m._walked }; return; }
  const foot = new Uint8Array(m.w * m.h), cover = new Uint8Array(m.w * m.h);   // some object's footprint / how many pictures are drawn over the cell's middle
  const mark = (x0, x1, y0, y1) => {
    for (let ty = Math.max(0, Math.ceil((y0 - 8) / T)); ty <= Math.min(m.h - 1, Math.floor((y1 - 8) / T)); ty++)
      for (let tx = Math.max(0, Math.ceil((x0 - 8) / T)); tx <= Math.min(m.w - 1, Math.floor((x1 - 8) / T)); tx++) foot[ty * m.w + tx] = 1;
  };
  for (const o of w.objects) {
    if (o.ground || o.walkThrough || !inWild(o.x)) continue;
    const b = o.box; if (b) mark(b.x - WALK.pad, b.x + b.w + WALK.pad, b.y - WALK.pad, b.y + b.h + WALK.pad);
    const f = objFrame(o.bank, o.fi), bt = o.bottom ?? o.y;
    if (f && !WALK.skip.has(o.bank)) {   // the cells whose middle its picture really covers (a pine is a cone: its box's corners are bare)
      const A = walkMask(f), X0 = o.x + f[4], Y0 = o.y + f[5];
      for (let ty = Math.max(0, Math.ceil((Y0 + f[3] * 0.15 - 8) / T)); ty <= Math.min(m.h - 1, Math.floor((Y0 + f[3] - 8) / T)); ty++)
        for (let tx = Math.max(0, Math.ceil((X0 - 8) / T)); tx <= Math.min(m.w - 1, Math.floor((X0 + f[2] - 8) / T)); tx++) {
          const ax = Math.floor(tx * T + 8 - X0), ay = Math.floor(ty * T + 8 - Y0);
          if (A && !A.a[Math.min(A.h - 1, ay) * A.w + Math.min(A.w - 1, ax)]) continue;
          const i = ty * m.w + tx; cover[i] = Math.min(9, cover[i] + 1);
        }
    }
    if (!f || f[3] > f[2] * WALK.tall) mark(o.x - WALK.trunk, o.x + WALK.trunk, bt - WALK.trunkH, bt + 6);   // a tree: its trunk
    else mark(o.x + f[4] + f[2] * 0.08 - 6, o.x + f[4] + f[2] * 0.92 + 6, bt - Math.max(WALK.trunkH, f[3] * 0.45), bt + 6);   // its base
  }
  const cand = new Set();
  for (const R of regs) {
    const M = MAPS[R.map], hist = {}; let tot = 0;
    for (let k = 0; k < M.w * M.h; k++) if (!M.solid[k] && !(M.overlay[k] & 0xff)) { const g = M.ground[k] & 0xff; hist[g] = (hist[g] || 0) + 1; tot++; }
    const open = new Set(Object.keys(hist).filter(g => hist[g] > tot * WALK.share).map(Number));
    for (let y = 1; y < M.h - 1; y++) for (let x = 1; x < M.w - 1; x++) {
      const tx = R.ox + x, ty = R.oy + y, i = ty * m.w + tx, k = y * M.w + x;
      if (tx >= m.w || ty >= m.h || !m.solid[i] || foot[i] || cover[i] > 1 || (M.overlay[k] & 0xff) || !open.has(M.ground[k] & 0xff)) continue;
      if (waterAtPx(tx * T + 8, ty * T + 8)) continue;
      cand.add(i);
    }
  }
  const side = [1, -1, m.w, -m.w], todo = new Set();
  let ring = [...cand].filter(i => side.some(d => !m.solid[i + d]));
  for (let step = 0; step < WALK.depth && ring.length; step++) {
    for (const i of ring) todo.add(i);
    ring = [...new Set(ring.flatMap(i => side.map(d => i + d)).filter(j => cand.has(j) && !todo.has(j)))];
  }
  for (const i of todo) m.solid[i] = 0;
  m._walkCells = [...todo];   // (kept for checks: which cells opened)
  for (const i of todo) { cells++; if (m.reach && side.some(d => m.reach[i + d])) m.reach[i] = 1; }
  m._walked = cells || 1; w._walkStats = { bushes, cells };
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { wildsWalk(w); } catch (e) { console.warn('wildswalk:', e); } return w; };
}
