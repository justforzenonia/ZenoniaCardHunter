'use strict';
// THE LAYERED ×4 FINISHER (2026-12-07). The user: "that doesnt look like a finishing anime style Finisher", BUILD IT to a first
// anime cut-in; then "lets use the Fusion card as the finally ultimate with the words still included somewhere"; then a card
// clicked into a slot with circuits off its edges; then "replace slot with magic circut and have it layer circle on right left
// card on the right pans over to the both fusing magic circut going everywhere pans over to the card ontop of magic circle and
// alot of magic circuit flowing every where from the circle" and BUILD IT. (Earlier versions in _scrapped/layerfinisher_before_
// fusion_card / _before_slot_circuits / _before_circle_fuse_2026-12-07.js.) When the hero fires a LAYERED ×4 (Q, E, R and the
// fusion card, combat.js castLayered), just before the blast the fight stands still (world.hitStop) and, in real time:
//   1 TIME STOPS     black letterbox bars slam in from the top and bottom; one inverted black-and-white impact frame
//   2 TWO SIDES      the fusion card flies out of the hero to the LEFT and stands in a frame of glowing magic circuits; the
//                    Layer's own six-ring magic circle opens on the RIGHT
//   3 THE PAN        the camera pushes in on the card, then pans across to the circle
//   4 THE FUSING     it pulls back as card and circle slide together, circuits bridging them; they meet in a flash and
//                    circuits shoot out everywhere
//   5 ON THE CIRCLE  the camera pushes in on the card standing full size on top of the spinning circle, masses of circuits
//                    pouring out of the circle's rim in every direction; 四層 · LAYERED ×4 over it
//   6 THE HIT        the card flares white, the world moves again into the Fusion Blade, speed lines rush at the foe and
//                    FUSION BLADE stamps in; then it all fades
// Everything is drawn on a small STAGE (card at -LF.sep, circle at +LF.sep, the middle of the screen at 0,0) seen through a
// moving camera (cam x, y and zoom z); the frozen picture behind is blown up with the same camera, in big pixels.
// (2026-12-08, the user: "make the fusion a slight bit slower when combining", BUILD IT: card and circle slide together over
// 300 ms, not 160; everything after moves 140 ms later. Was fuse 1060, push 1300, tag 1320, flare 1700, freeze 1900, end 2450)
const LF = { bars: 120, inv0: 120, inv1: 200, flash1: 260, open: 260, fly: 220, toCard: 520, onCard: 700, toCircle: 760, onCircle: 900,
  fuse: 1200, push: 1440, tag: 1460, flare: 1840, freeze: 2040, end: 2590, barH: 34, cw: 44, ch: 66, sep: 88, cr: 44,
  kanji: '四層', violet: '#b884ff', bird: 1.35 };
// WORDS ONLY FOR THE PLAIN x4 (2026-12-07, the user: "remove that and leave just the kanji animation the fusion animation leave it
// just for one man army"). A LAYERED x4 now plays a short cut-in: the bars, the impact frame, 四層 · LAYERED ×4 slamming in, a
// white flare and FUSION BLADE as the blast lands. No card, circle, circuits or camera: those are One Man Army's (onemanarmy.js).
const LFW = { ...LF, open: 260, tag: 300, flare: 950, freeze: 1150, end: 1700, fuse: 1e9, onCircle: 1e9 };
// words (2026-12-07, One Man Army plays this cut-in too, onemanarmy.js): { kanji, tag, stamp } in place of 四層 · LAYERED ×4 and FUSION BLADE
function layerFinisherStart(world, a, picks, target, words = {}) {
  if (!window.GAME || GAME.world !== world || a !== world.player) return;
  const cols = picks.map(p => ELEMENTS[p.el].col), C = cols.length ? cols : ['#ffffff'], r = rng(Math.floor(Math.random() * 1e6));
  world.finisher = { at: performance.now(), cols: C, hero: a, card: a.fusion || null, cardCv: null,
    frameTr: lfEdgeTraces(r, LF.cw / 2 + 4, LF.ch / 2 + 4, 14, 10, 30, C),
    burstTr: lfStarTraces(r, 0, 10, 34, 90, 230, C),
    rimTr: lfRimTraces(r, LF.cr * 1.25, LF.cr * 0.46, 40, C),
    x: target ? target.x : a.x + DV[a.dir][0] * 80, y: target ? target.y : a.y + DV[a.dir][1] * 80, sfx: {},
    kanji: words.kanji || LF.kanji, tag: words.tag || 'LAYERED ×4', stamp: words.stamp || 'FUSION BLADE', lite: !!words.lite };
  if (world.spellName && world.spellName.layered) world.spellName = null;
  // (hitStop runs down at 1 / HIT_STOP per ms: this freezes the fight for LF.freeze ms)
  world.hitStop = Math.max(world.hitStop || 0, (words.lite ? LFW : LF).freeze / HIT_STOP);
}
const lfEase = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const lfEase2 = k => { k = Math.max(0, Math.min(1, k)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const lfK = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lfMix = (a, b, k) => a + (b - a) * k;
function lfSound(F, key, fn) { if (F.sfx[key]) return; F.sfx[key] = 1; try { fn(); } catch (e) {} }
const lfNote = (f, p) => { if (typeof letterNote === 'function') letterNote(f, p); };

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
// from the four edges of a box (half sizes hw, hh) around 0,0
function lfEdgeTraces(r, hw, hh, n, l0, l1, cols) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 4, u = r() * 2 - 1;
    const [x, y, dx, dy] = side === 0 ? [u * (hw - 3), -hh, 0, -1] : side === 1 ? [hw, u * (hh - 3), 1, 0] : side === 2 ? [u * (hw - 3), hh, 0, 1] : [-hw, u * (hh - 3), -1, 0];
    out.push(lfTrace(r, x, y, dx, dy, l0 + r() * (l1 - l0), lfCol(r, cols)));
  }
  return out;
}
// out of one point, every way
function lfStarTraces(r, x, y, n, l0, l1, cols) {
  const out = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < n; i++) { const [dx, dy] = D[i % 4]; out.push(lfTrace(r, x + (r() - 0.5) * 16, y + (r() - 0.5) * 10, dx, dy, (dx ? 1.4 : 0.8) * (l0 + r() * (l1 - l0)), lfCol(r, cols))); }
  return out;
}
// from the circle's rim (an ellipse rx, ry around 0,0), outward along the rim's main direction there
function lfRimTraces(r, rx, ry, n, cols) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const an = (i / n) * Math.PI * 2 + r() * 0.12, cx = Math.cos(an), cy = Math.sin(an), side = Math.abs(cx) * rx > Math.abs(cy) * ry * 2.2;
    const dx = side ? Math.sign(cx) : 0, dy = side ? 0 : Math.sign(cy) || 1;
    out.push(lfTrace(r, cx * rx, cy * ry, dx, dy, (side ? 90 : 50) + r() * (side ? 200 : 110), lfCol(r, cols)));
  }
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
// a live bridge from (x0, y0) to (x1, y1): out, a jog up or down at the middle, on; drawn up to share k
function lfBridge(x0, y0, x1, y1, k, col, a) {
  const mx = (x0 + x1) / 2, T = { pts: [[x0, y0], [mx, y0], [mx, y1], [x1, y1]] };
  T.len = Math.abs(mx - x0) + Math.abs(y1 - y0) + Math.abs(x1 - mx);
  const P = lfPart(T, T.len * k); lfStroke(P, 0, 0, col, a); lfPad(x0, y0, col, 0.8 * a);
  if (k < 1) { const [hx, hy] = P[P.length - 1]; lfDot(hx, hy, 1.2, '#ffffff', a); } else lfPad(x1, y1, col, a);
}
// ---- the fusion card, drawn once on its own canvas, big and with its text (as the card popup draws it)
const LF_CARD = { rw: 168, rh: Math.round(168 * CF.H / CF.W), k: 1.4 };
function lfCardCanvas(F) {
  if (F.cardCv || !F.card) return F.cardCv;
  const k = RES * LF_CARD.k, cv2 = document.createElement('canvas'); cv2.width = Math.round(LF_CARD.rw * k); cv2.height = Math.round(LF_CARD.rh * k);
  const g = cv2.getContext('2d'), c0 = ctx; g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
  try { ctx = g; drawCardFront(F.card, 0, 0, LF_CARD.rw, LF_CARD.rh, CARD_STILL, { sel: true, detail: true }); } catch (e) { ctx = c0; return null; } finally { ctx = c0; }
  return (F.cardCv = cv2);
}
// (lit: the card stands in the circle's core (BUILD IT 2026-12-07 to "the card doesnt blend with the layer center"): its rim glows
// in the circle's colours, turning through the four cards' colours, and a soft wash of that light plays over it)
const lfMixHex = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = sh => Math.round(((A >> sh) & 255) + (((B >> sh) & 255) - ((A >> sh) & 255)) * k);
  return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
function lfCard(F, x, y, sc, rot, flare, now, lit, persp = 0) {
  const cv2 = lfCardCanvas(F); if (!cv2) return;
  const n = F.cols.length, ph = now / 420, i0 = Math.floor(ph) % n, lc = lit ? lfMixHex(F.cols[i0], F.cols[(i0 + 1) % n], ph % 1) : null;
  const W = LF.cw, H = LF.ch * (1 - 0.14 * persp), top = 1 - 0.16 * persp;   // (seen a little from above: shorter, the top edge narrower)
  const wAt = v => W * (top + (1 - top) * v);   // the width at height v (0 top, 1 bottom)
  const shape = () => { ctx.beginPath(); ctx.moveTo(-wAt(0) / 2, -H / 2); ctx.lineTo(wAt(0) / 2, -H / 2); ctx.lineTo(W / 2, H / 2); ctx.lineTo(-W / 2, H / 2); ctx.closePath(); };
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.imageSmoothingEnabled = true;
  // the glow round it (the rank's colour; the circle's turning colours once it stands in the circle)
  ctx.save(); ctx.shadowColor = lit ? lc : rankColor(F.card.tier, now); ctx.shadowBlur = (lit ? 12 + 5 * Math.sin(now / 110) : 8 + 4 * Math.sin(now / 120)) * RES;
  ctx.fillStyle = '#05030a'; shape(); ctx.fill(); ctx.restore();
  if (persp > 0) {   // in rows, each scaled to its width
    const R = 48, sw = cv2.width, sh = cv2.height;
    for (let i = 0; i < R; i++) { const v0 = i / R, v1 = (i + 1) / R, wv = wAt((v0 + v1) / 2);
      ctx.drawImage(cv2, 0, sh * v0, sw, sh * (v1 - v0) + 0.5, -wv / 2, -H / 2 + H * v0, wv, H * (v1 - v0) + 0.15); }
  } else ctx.drawImage(cv2, -W / 2, -H / 2, W, H);
  if (lit) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, hexA(lc, 0.05)); g.addColorStop(0.6, hexA(lc, 0.14 * lit)); g.addColorStop(1, hexA('#ffffff', 0.22 * lit));
    ctx.fillStyle = g; shape(); ctx.fill();
    ctx.strokeStyle = lc; ctx.globalAlpha = 0.85 * lit; ctx.lineWidth = 0.9 / (LFZ.z * sc); shape(); ctx.stroke();
    ctx.restore();
  }
  if (flare > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${0.9 * flare})`; shape(); ctx.fill(); }
  ctx.restore();
}
// the circuit frame the card stands in (instead of a slot): a fine violet outline drawing itself round from the top left, small
// gold pads at its corners, and short traces off it
function lfCardFrame(F, x, y, k, now) {
  if (k <= 0) return;
  const hw = LF.cw / 2 + 4, hh = LF.ch / 2 + 4, p = Math.min(1, k * 1.6);
  const T = { pts: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]], len: 4 * (hw + hh) };
  ctx.save(); ctx.lineJoin = 'miter'; ctx.strokeStyle = LF.violet;
  const P = lfPart(T, T.len * p); ctx.beginPath(); P.forEach(([px, py], i) => i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py));
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.lineWidth = 2 / LFZ.z; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.95; ctx.lineWidth = 0.6 / LFZ.z; ctx.stroke(); ctx.restore();
  for (const [cx2, cy2] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) lfPad(x + cx2, y + cy2, '#ffd23f', p);
  for (const T2 of F.frameTr) lfDrawTrace(T2, x, y, (k * 700 - T2.d * 0.6) * 0.5, 1, now);
}
// the Layer's own magic circle (effects.js drawFusionCircle), opened fast: ground circle, then whatever stands on it, then orbits
function lfCircleC(t, x, y) {
  const lt = t - LF.open, full = 6 * CIRCLE_STEP_MS;
  return { x, y, t: lt < 320 ? Math.max(1, lt * full / 320) : full + (lt - 320), dur: 1e9, r: LF.cr, tint: null };
}
// ---- the camera: where it looks (x, y on the stage) and how close (z), by time
const LF_CAM = [[0, 0, 0, 1], [LF.toCard, 0, 0, 1], [LF.onCard, -LF.sep, -4, 1.75], [LF.toCircle, -LF.sep, -4, 1.75], [LF.onCircle, LF.sep, 6, 1.75],
  [LF.fuse, 0, 22, 1.15], [LF.push, 0, 30, 2.3], [99999, 0, 30, 2.3]];
function lfCam(t) {
  for (let i = 1; i < LF_CAM.length; i++) { const [t1, x1, y1, z1] = LF_CAM[i]; if (t <= t1) { const [t0, x0, y0, z0] = LF_CAM[i - 1], k = lfEase2((t - t0) / (t1 - t0)); return { x: lfMix(x0, x1, k), y: lfMix(y0, y1, k), z: lfMix(z0, z1, k) }; } }
  return { x: 0, y: 30, z: 2.3 };
}
function drawLayerFinisher(game, now) {
  const w = game.world, F = w && w.finisher; if (!F) return;
  const L = F.lite ? LFW : LF, t = Math.max(0, now - F.at); if (t > L.end) { w.finisher = null; return; }
  const Zw = w.zoom || ZOOM, wcam = cameraFor(w, w.player), O = { x: VW / 2, y: VH / 2 }, cam = F.lite ? { x: 0, y: 0, z: 1 } : lfCam(t), z = cam.z;
  // 1 THE IMPACT: its sound only now
  // (2026-12-08, the user: "remove the white/black pause in x4", BUILD IT: the inverted black-and-white frame and the white flash
  // after it are gone, from the plain x4 and One Man Army both; the sound stays)
  if (t >= L.inv0) lfSound(F, 'hit', () => { if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite(); });
  // the frozen picture behind, seen through the same camera (blown up in big pixels as it pushes in)
  if (t >= L.toCard && t < L.freeze && (z > 1.01 || Math.abs(cam.x) > 0.5)) {
    const cv0 = ctx.canvas, k = cv0.width / VW;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv0, (O.x + cam.x - O.x / z) * k, (O.y + cam.y - O.y / z) * k, (VW / z) * k, (VH / z) * k, 0, 0, cv0.width, cv0.height); ctx.restore();
  }
  // the world dims while time stands still, darker as the camera closes in
  const dim = t < L.freeze ? Math.min(1, t / L.bars) * Math.min(0.85, 0.5 + 0.25 * (z - 1)) : 0;
  if (dim > 0 && t >= L.flash1) { ctx.fillStyle = `rgba(4,2,10,${dim})`; ctx.fillRect(0, 0, VW, VH); }
  // 6 THE HIT: speed lines rush at the foe once the world moves again
  if (t >= L.freeze) {
    const k = lfK(t, L.freeze, L.end), fx = (F.x - wcam.x) * Zw, fy = (F.y - 12 - wcam.y) * Zw, R = Math.hypot(VW, VH), r = rng(Math.floor(now / 40));
    ctx.save(); ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`;
    for (let i = 0; i < 40; i++) { const an = r() * Math.PI * 2, wd = 0.008 + r() * 0.014, inner = 60 + r() * 70;
      ctx.beginPath(); ctx.moveTo(fx + Math.cos(an) * inner, fy + Math.sin(an) * inner); ctx.lineTo(fx + Math.cos(an - wd) * R, fy + Math.sin(an - wd) * R); ctx.lineTo(fx + Math.cos(an + wd) * R, fy + Math.sin(an + wd) * R); ctx.fill(); }
    ctx.restore();
    const fade = 1 - lfK(t, L.end - 300, L.end);
    if (t >= L.freeze + 60) { const slam = 1 - lfEase(lfK(t, L.freeze + 60, L.freeze + 200));
      cannonBand(VW / 2, 70, 170, 0.75 * fade);
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(VW / 2, 82); ctx.transform(1, 0, -0.2, 1, 0, 0); ctx.scale(1 + 1.2 * slam, 1 + 1.2 * slam);
      cannonLetters(F.stamp || 'FUSION BLADE', 12, '#ffd23f', 1.6, 1.2 * (1 - k), now); ctx.restore();
      lfSound(F, 'blade', () => { lfNote(784, 0.04); setTimeout(() => lfNote(1175, 0.035), 90); }); }
  }
  // 2-5 THE STAGE
  if (t >= L.open && t < L.freeze) {
    const flare = lfK(t, L.flare, L.freeze), kj = lfEase2(lfK(t, L.onCircle, L.fuse)), fused = t >= L.fuse;
    const circY = 30, core = circY, cardX = lfMix(-LF.sep, 0, kj), circX = lfMix(LF.sep, 0, kj), cardY = lfMix(-4, core, kj), a = 1 - 0.4 * flare;
    LFZ.z = z; ctx.save(); ctx.translate(O.x, O.y); ctx.scale(z, z); ctx.translate(-cam.x, -cam.y);
    if (!F.lite) {
    // the circle (its ground ring first)
    const circ = lfCircleC(t, circX, circY), circOpen = lfK(t, L.open, L.open + 200);
    const orbits = (front, al) => { ctx.save(); ctx.beginPath(); if (front) ctx.rect(circX - 400, core, 800, 400); else ctx.rect(circX - 400, core - 400, 800, 400); ctx.clip();
      ctx.globalAlpha = al; ctx.translate(circX, core); ctx.scale(1, LF.bird); ctx.translate(-circX, -core);
      drawFusionCircle(ctx, { ...circ, y: circ.y + 20 }, 'orbits'); ctx.restore(); };
    // (once the card stands in it, the rune ring opens wider round it and rounder, seen from a little above)
    const kg = lfEase(lfK(t, L.fuse, L.push)), gw = 1 + 0.6 * kg, gb = gw * (1 + (LF.bird - 1) * kg);
    ctx.save(); ctx.globalAlpha = circOpen; ctx.translate(circX, circY); ctx.scale(gw, gb); ctx.translate(-circX, -circY); drawFusionCircle(ctx, circ, 'ground'); ctx.restore();
    lfSound(F, 'open', () => { lfNote(523, 0.035); setTimeout(() => lfNote(659, 0.03), 110); });
    // the circuits out of the circle's rim, everywhere, once the card stands on it
    if (fused) for (const T of F.rimTr) lfDrawTrace(T, circX, circY, (t - L.fuse - 120 - T.d * 0.7) * 0.6, a, now);
    // the bridges while they slide together
    if (t >= L.onCircle && !fused) {
      const kb = lfK(t, L.onCircle - 80, L.onCircle + 80);
      F.cols.concat([LF.violet, LF.violet]).forEach((c, i) => { const yy = cardY - 24 + i * 9;
        lfBridge(cardX + LF.cw / 2 + 4, yy, circX - LF.cr * 1.2, circY - 14 + i * 5, kb, c, 1); });
    }
    // the burst of circuits as they meet
    if (fused) { const kb = lfK(t, L.fuse, L.fuse + 900); for (const T of F.burstTr) lfDrawTrace(T, 0, 0, (t - L.fuse - T.d * 0.3) * 1.1, a * (1 - 0.55 * kb), now); }
    // once fused: the rings' far halves behind the card, the core's white light and the ground ring's light pooled under it
    if (fused) {
      orbits(false, circOpen);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      cannonGlow(circX, core, 46, '#ffffff', 0.32 + 0.08 * Math.sin(now / 140));
      cannonGlow(circX, circY, 60, F.cols[Math.floor(now / 420) % F.cols.length], 0.3);
      ctx.restore();
    }
    // the card: out of the hero into its place on the left, in its circuit frame; on the circle once fused
    if (F.card && t >= L.fly) {
      let x = cardX, y = cardY, sc = 1, rot = 0;
      const kf = lfK(t, L.fly, L.toCard - 40);
      if (kf < 1) {
        const hx = (w.player.x - wcam.x) * Zw - O.x, hy = (w.player.y - 26 - wcam.y) * Zw - O.y, e = lfEase(kf);
        x = lfMix(hx, cardX, e); y = lfMix(hy, cardY, e) - Math.sin(e * Math.PI) * 30; sc = 0.35 + 0.65 * e; rot = (1 - e) * 2.4;
      }
      if (!fused) lfCardFrame(F, x, y, lfK(t, L.toCard - 60, L.toCircle), now);
      lfCard(F, x, y, sc, rot, flare, now, fused ? lfK(t, L.fuse, L.fuse + 300) : 0, fused ? lfEase(lfK(t, L.fuse, L.push)) : 0);
    }
    // the circle's orbits over it all until the card stands in it; then only their near halves, passing in front of it
    if (!fused) { ctx.save(); ctx.globalAlpha = circOpen; drawFusionCircle(ctx, circ, 'orbits'); ctx.restore(); }
    else orbits(true, 0.6 * circOpen);
    }
    ctx.restore();
    // the meeting flash
    const kf2 = lfK(t, L.fuse, L.fuse + 260);
    if (!F.lite && fused && kf2 < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; cannonGlow(O.x + (0 - cam.x) * z, O.y + (10 - cam.y) * z, 140, '#ffffff', 0.9 * (1 - kf2)); ctx.restore();
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - kf2)})`; ctx.fillRect(0, 0, VW, VH); }
    if (!F.lite && fused) lfSound(F, 'fuse', () => { if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast(); lfNote(784, 0.04); setTimeout(() => lfNote(1047, 0.035), 90); setTimeout(() => lfNote(1319, 0.03), 180); });
    // the words: 四層 · LAYERED ×4 over the card, on a dark ribbon
    if (t >= L.tag) {
      const sl = 1 - lfEase(lfK(t, L.tag, L.tag + 120)), ty = LF.barH + 22;
      const KP = pixText(F.kanji || LF.kanji, fontPx(16), 700, shadeOf('#ffd23f'), '#ffffff'), lw = [...(F.tag || 'LAYERED ×4')].reduce((s2, c) => s2 + textW(c, 11), 0) + 1.4 * 9, tw = KP.w + 8 + lw;
      cannonBand(O.x, ty - 13, tw / 2 + 40, 0.85 * (1 - flare));
      ctx.save(); ctx.globalAlpha = 1 - flare; ctx.translate(O.x, ty); ctx.transform(1, 0, -0.2, 1, 0, 0); ctx.scale(1 + 1.4 * sl, 1 + 1.4 * sl);
      drawPix(KP, -tw / 2, 0); ctx.translate(-tw / 2 + KP.w + 8 + lw / 2, 1); cannonLetters(F.tag || 'LAYERED ×4', 11, '#ffffff', 1.4, 0.5, now); ctx.restore();
      lfSound(F, 'tag', () => lfNote(659, 0.04));
    }
    // the flare: the screen whitens into the blast
    if (flare > 0) { ctx.fillStyle = `rgba(255,255,255,${0.8 * flare * flare})`; ctx.fillRect(0, 0, VW, VH); }
  }
  // THE BARS: slam in, hold while time stands still, slide away as it moves again
  const bh = LF.barH * (t < L.bars ? lfEase(t / L.bars) : t < L.freeze ? 1 : 1 - lfEase(lfK(t, L.freeze, L.freeze + 250)));
  if (bh > 0.5) { ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, VW, bh); ctx.fillRect(0, VH - bh, VW, bh); }
}
{
  const base = drawScene;
  drawScene = (now, ...rest) => { const r = base(now, ...rest); try { const G = window.GAME; if (G && G.world && G.world.finisher && G.scene === 'world') drawLayerFinisher(G, now); } catch (e) { if (window.GAME && GAME.world) GAME.world.finisher = null; console.warn('layer finisher', e); } return r; };
}
