'use strict';
// MAGIC CIRCUITS: thin pixel traces, like a circuit board, for One Man Army's field (onemanarmy.js).
// (This file was the LAYERED x4's cut-in: black bars, a dimmed frozen fight, the words slamming in and FUSION BLADE. The user,
// 2026-12-28: "remove that effect on x4 layer that zooms in and a sword comes down, remove the pause anf freezing effect"; the cards
// drop on the foe in a stack instead, layerswords.js cardStack. The cut-in is kept in _scrapped/2026-12-28_layer_x4_cards.)
const LF = { violet: '#b884ff' };
// ---- the circuits: straight pixel runs that turn sideways and back out, like a circuit board
function lfTrace(r, x, y, dx, dy, total, col) {
  x = Math.round(x); y = Math.round(y);
  const ox = dx, oy = dy, pts = [[x, y]]; let len = 0;
  while (len < total) {
    const seg = Math.round(dx === ox && dy === oy ? 6 + r() * 22 : 3 + r() * 12);
    x += dx * seg; y += dy * seg; len += seg; pts.push([x, y]);
    if (dx === ox && dy === oy) { if (r() < 0.6) { const s = r() < 0.5 ? 1 : -1; dx = oy * s; dy = ox * s; } }
    else { dx = ox; dy = oy; }
  }
  return { pts, len, col, d: r() * 200, w: r() < 0.3 ? 2 : 1 };
}
const lfCol = (r, cols) => r() < 0.5 ? LF.violet : cols[Math.floor(r() * cols.length)];
// out of one point, every way
function lfStarTraces(r, x, y, n, l0, l1, cols) {
  const out = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < n; i++) { const [dx, dy] = D[i % 4]; out.push(lfTrace(r, x + (r() - 0.5) * 16, y + (r() - 0.5) * 10, dx, dy, (dx ? 1.4 : 0.8) * (l0 + r() * (l1 - l0)), lfCol(r, cols))); }
  return out;
}
// THIN, LIKE THE INVENTORY BOOK (2026-12-07, the user: "the magic circuits are to fat match the same way as the inventory", BUILD
// IT): booktech.js etches its traces as a 0.6 px line over a faint 2 px glow, short 45-degree jogs at the bends, 2.4 px pads at
// the ends and small round sparks running along. The circuits here follow the camera but keep that size on the screen at any
// zoom: every width is divided by the camera's zoom (LFZ.z, set each frame).
const LFZ = { z: 1 };
// the part of a trace up to length L (and whether it is the whole of it)
function lfPart(T, L) {
  const out = [T.pts[0]]; let left = L;
  for (let k = 1; k < T.pts.length; k++) {
    const [x0, y0] = T.pts[k - 1], [x1, y1] = T.pts[k], sl = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    if (left >= sl) { out.push(T.pts[k]); left -= sl; continue; }
    const u = sl ? left / sl : 0; out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]); return out;
  }
  return out;
}
// the bends cut off at 45 degrees (a jog of c screen pixels, never more than a third of either side)
function lfChamfer(pts, c) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1], l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by);
    const d = Math.min(c, l1 / 3, l2 / 3); if (!(d > 0)) { out.push(pts[i]); continue; }
    out.push([bx - (bx - ax) / l1 * d, by - (by - ay) / l1 * d], [bx + (cx - bx) / l2 * d, by + (cy - by) / l2 * d]);
  }
  out.push(pts[pts.length - 1]); return out;
}
// a faint wide glow, then the fine line
function lfStroke(pts, ox, oy, col, a) {
  if (pts.length < 2 || a <= 0) return;
  const z = LFZ.z, P = lfChamfer(pts, 4 / z);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = col;
  ctx.beginPath(); P.forEach(([x, y], k) => k ? ctx.lineTo(ox + x, oy + y) : ctx.moveTo(ox + x, oy + y));
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 * a; ctx.lineWidth = 2 / z; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.95 * a; ctx.lineWidth = 0.6 / z; ctx.stroke();
  ctx.restore();
}
function lfPad(x, y, col, a) { const z = LFZ.z, s = 2.4 / z; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.restore(); }
function lfDot(x, y, r, col, a) { const z = LFZ.z; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r / z, 0, 7); ctx.fill(); ctx.restore(); }
function lfAlong(T, d) {
  for (let k = 1; k < T.pts.length; k++) {
    const [x0, y0] = T.pts[k - 1], [x1, y1] = T.pts[k], sl = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    if (d <= sl) { const u = sl ? d / sl : 0; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]; }
    d -= sl;
  }
  return T.pts[T.pts.length - 1];
}
// one trace grown to length L at (cx, cy), alpha a: the fine line, a pad where it leaves, a bright speck at its tip while it
// runs, then a pad at its end and small sparks flowing out along it
function lfDrawTrace(T, cx, cy, L, a, now) {
  if (L <= 0 || a <= 0) return;
  const done = L >= T.len, P = lfPart(T, Math.min(L, T.len));
  lfStroke(P, cx, cy, T.col, a);
  lfPad(cx + T.pts[0][0], cy + T.pts[0][1], T.col, 0.8 * a);
  if (!done) { const [hx, hy] = P[P.length - 1]; lfDot(cx + hx, cy + hy, 1.2, '#ffffff', a); return; }
  const [ex, ey] = T.pts[T.pts.length - 1]; lfPad(cx + ex, cy + ey, T.col, a);
  for (let j = 0; j < 2; j++) { const [px, py] = lfAlong(T, ((now * 0.3 + T.d * 3 + j * T.len / 2) % T.len)); lfDot(cx + px, cy + py, 1, '#ffffff', 0.85 * a); }
}
