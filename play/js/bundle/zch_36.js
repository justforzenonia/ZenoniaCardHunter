'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_36.js'] = 1;
// ==== js/layerfinisher.js ====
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

;
// ==== js/onemanarmy.js ====
'use strict';
// ONE MAN ARMY: THE CIRCUIT FIELD (2026-12-08, rebuilt). The user: "ok we are redoing one man army it doesnt feel right", "all of
// it", "magic circuit on the ground spreading and anything in that area gets hit its beams from all direction", then "make sure it
// blends with the game" / "the original was fine just want to blend with the terrain like its on top of the tile", "the fusion
// cards are circling the zone keeping the zone up", "make sure they dont stack when circling and each start from a point and are
// seprate from each other", BUILD IT. (The first version, the cut-in and the cards floating over the head with a swoop, a shot and a
// staff / sword / shield true form: _scrapped/onemanarmy_before_circuitfield_2026-12-08.js. Plan: the notes' OMA_REDO_PLAN.md.)
// Choices the user made:
//   * how it starts: as before, a chance as you transcend (10%, +5% for each level of the Layer skill 'army', 300 Layer XP a
//     level, 75% at 13); it needs a fusion card set and does not spend it
//   * thin magic circuits race out over the ground from the hero's feet and close in a ring with glowing nodes round its rim. The
//     field STAYS WHERE IT OPENED for the whole Layer, and it is drawn with the ground: the hero, the monsters and the trees stand
//     on it, and only the lances fly over them
//   * the fusion card's cards ride the rim and keep the field up: each rises out of its own point (two opposite, three a third of
//     the way round), and they all go round at one speed, so they stay apart and never stack
//   * every foe inside the field takes a volley of four lances from four sides of the rim, one after another; a volley comes every
//     1.5 s at first and quickens to every 0.6 s over 12 s. One blow per foe per volley (the lances' sum), so the sounds stay calm
//   * THE DOME (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): a see-through pixel lattice dome
//     stands on the field (back half with the ground, front half in lateDraw), rising from the rim as the field opens and sinking
//     on armyEnd; it glows brighter as the ramp climbs. The lances became beams: from the dome's apex and lattice joints straight
//     down onto each foe, a white core with an edge in a card's colour, a small flash where it starts and a small ring where it
//     lands, 120 ms each. The volleys keep quickening for the whole cast (ARMY_RAMP below), and the beams a foe grow 4 -> 6
//   * the last card of a three-card fusion still buffs attack (fire, lightning, wind, dark, poison) or defence (the rest), +5% and
//     +1% for every 2 s of fighting, up to +30%
//   * at level 13 the field is bigger and fires twice the lances (eight a foe; 8 -> 10 beams as the ramp climbs, 2026-12-09)
// (2026-12-09, the user: "make One man army cirlce/dome wider area and make the skill from 75% to 100%": the field 1.5x as wide
// (130x62 -> 195x93, the grand one 170x80 -> 255x120, with more nodes, traces and lattice joints to match; the dome a little lower,
// 0.8 -> 0.6 of its width, so the grand dome's top stays on screen), and the chance about +6.9% a level: 10% at the start, 100% at 13)
const ARMY = { base: 0.10, per: 0.9 / 13, cap: 1, sc: 1.1,
  open: 800, ring: 0.6, rx: 195, ry: 93, rxBig: 255, ryBig: 120, nodes: 16, nodesBig: 22, lances: 4, lancesBig: 8,
  traces: 66, traceMin: 75, traceMax: 255, grow: 390,
  lanceK: 0.1, lanceMs: 160, lanceGap: 70, foeGap: 30, maxFoes: 8, out: 450,
  cardRise: 350, cardGap: 120, cardLift: 14, cardSpin: 0.6,
  buff0: 0.05, buffStep: 0.01, buffEveryMs: 2000, buffMax: 0.30, calm: 8000,
  domeH: 0.6, domeRings: 4, domeM: 22, domeMBig: 28, domeAt: 560, domeRise: 400, domeA: [0.18, 0.35],
  beamMs: 120, beamFlash: 60, beamRing: 110, beamsUp: 2, beams: 1, beamSpread: 150, domeTraceA: 1.5, domePulseMs: 1400 };
// THE RAMP (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): the volleys keep
// quickening the whole time the field is out, never flat. t = ms since the field opened, r = 1 - exp(-t / tau) (0 -> 1):
//   gap(t)  = gapMin + (gap0 - gapMin) * exp(-t / tau) = 250 + 1250 * exp(-t / 20 s)   (1.5 s, ~0.98 s at 10 s, ~0.71 s at 20 s,
//             ~0.53 s at 30 s, ~0.42 s at 40 s, -> 0.25 s)
//   damage a volley is scaled by k(t) = (gap(t) / gap0) * (1 + (dps - 1) * r), so damage per second = k / gap is
//   (1 + 1.5 * r) / gap0: it starts as before (k = 1 at t = 0) and rises smoothly to at most 2.5x at the fastest rate.
//   The beams a foe rise with r too (+ARMY.beamsUp), but the damage counts only the base beams (ARMY.lances / lancesBig).
const ARMY_RAMP = { tau: 20000, gap0: 1500, gapMin: 250, dps: 2.5 };
const ARMY_ATK_EL = new Set(['fire', 'lightning', 'wind', 'dark', 'poison']);
const armyChance = a => Math.min(ARMY.cap, ARMY.base + ARMY.per * lsk(a, 'army'));
const armyBig = a => lsk(a, 'army') >= LAYER_SKILLS.army.max;
const armyBuff = a => Math.min(ARMY.buffMax, ARMY.buff0 + ARMY.buffStep * Math.floor((a.fightMs || 0) / ARMY.buffEveryMs));
const armyLerp = (P, r) => P[0] + (P[1] - P[0]) * r;
const armyCol = c => (ELEMENTS[(cardSpell(c) || {}).el] || {}).col || '#ffd23f';

// the roll, as the Layer bursts open
{
  const lb = layerBurst;
  layerBurst = (world, a, ...r) => {
    const out = lb(world, a, ...r);
    try { if (a && !a.dead && a.kind === 'player' && a.transcend > 0 && a.fusion && Math.random() < armyChance(a)) armyStart(world, a); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
function armyStart(world, a) {
  const parts = fusionParts(a.fusion).slice(0, 3); if (parts.length < 2) return;
  const now = performance.now(), big = armyBig(a), n = parts.length, cols = parts.map(armyCol);
  const rx = big ? ARMY.rxBig : ARMY.rx, ry = big ? ARMY.ryBig : ARMY.ry, N = big ? ARMY.nodesBig : ARMY.nodes;
  // each card's own starting point on the rim: two face each other, three stand a third of the way round from each other
  const start = parts.map((c, i) => -Math.PI / 2 + i * Math.PI * 2 / n);
  const r = rng(Math.floor(Math.random() * 1e9));
  a.army = { t0: now, x: Math.round(a.x), y: Math.round(a.y + 2), rx, ry, big, cols, step: -1, next: now + ARMY.open + 200, lances: [], hits: [],
    traces: lfStarTraces(r, 0, 0, ARMY.traces, ARMY.traceMin, ARMY.traceMax * rx / ARMY.rx, cols.concat([LF.violet])),
    nodes: Array.from({ length: N }, (_, i) => { const an = i / N * Math.PI * 2 + 0.13; return { x: Math.cos(an) * rx, y: Math.sin(an) * ry, col: cols[i % n] }; }),
    cards: parts.map((card, i) => ({ card, sp: cardSpell(card), i, a0: start[i], col: cols[i] })),
    buff: n >= 3 ? parts[2] : null, dome: armyDomeMake(big), beams: [] };
  a.armyGone = null;
  world.spellName = { str: 'ONE MAN ARMY', word: 'ONE MAN ARMY', tag: `FUSION ×${n + 1} · ${big ? 'GRAND ' : ''}CIRCUIT FIELD`, col: '#ffd23f', cols,
    t: 1800, life: 1800, team: a.team, big: true, cannon: 0, layerA: true };
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
}
function armyEnd(a) {
  if (a.army) a.armyGone = { A: a.army, t: performance.now() };   // (the field fades out, armyDrawGround)
  a.army = null; a.armyAtk = 0; a.armyDef = 0;
}
const armyIn = (A, o) => ((o.x - A.x) / A.rx) ** 2 + ((o.y - A.y) / A.ry) ** 2 < 1;
// the ramp r (0 -> 1, never flat), the volley gap and the damage scale: see ARMY_RAMP (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on")
const armyRampOf = (A, now) => 1 - Math.exp(-Math.max(0, now - A.t0 - ARMY.open) / ARMY_RAMP.tau);
const armyGapOf = r => ARMY_RAMP.gapMin + (ARMY_RAMP.gap0 - ARMY_RAMP.gapMin) * (1 - r);
const armyDmgK = r => armyGapOf(r) / ARMY_RAMP.gap0 * (1 + (ARMY_RAMP.dps - 1) * r);
// the dome's lattice (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): rings of joints from the rim
// (ring 0) up to the apex, every other ring turned half a step so the links make a hex-like net. Joints are kept as angles (th
// round the field, ph up from the rim) and placed each frame by armyDomePts, so the dome can rise and sink
function armyDomeMake(big) {
  const R = ARMY.domeRings, M0 = big ? ARMY.domeMBig : ARMY.domeM, J = [], rings = [], E = [];
  for (let j = 0; j < R; j++) {
    const ph = j * Math.PI / 2 / R, m = Math.max(4, Math.round(M0 * Math.cos(ph))), ring = [];
    for (let i = 0; i < m; i++) { ring.push(J.length); J.push({ th: (i + (j % 2) * 0.5) / m * Math.PI * 2 + 0.13, ph, j }); }
    rings.push(ring);
  }
  const apex = J.length; J.push({ th: Math.PI / 2, ph: Math.PI / 2, j: R });
  const angD = (p, q) => { const d = Math.abs(p - q) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
  const up = J.map(() => []);
  const link = (p, q) => E.push({ p, q, front: Math.sin(J[p].th) + Math.sin(J[q].th) > 0 || q === apex });
  for (let j = 0; j < R; j++) {
    const ring = rings[j];
    // the ring's own links (not on the rim, which the field already draws)
    if (j > 0) ring.forEach((p, i) => link(p, ring[(i + 1) % ring.length]));
    if (j === R - 1) { ring.forEach(p => { link(p, apex); up[p].push(apex); }); continue; }
    // up to the two nearest joints of the ring above
    for (const p of ring) rings[j + 1].map(q => [angD(J[p].th, J[q].th), q]).sort((u, v) => u[0] - v[0]).slice(0, 2).forEach(u => { link(p, u[1]); up[p].push(u[1]); });
  }
  // the magic circle flowing up the dome (2026-12-09, the user: "same magic circle is flowing through the dome and beams can be seen from inside dome because the beams are firing from every direction inside that dome"): circuit
  // traces from every other rim joint climb the lattice to the apex (turning left or right at each ring), each with a pulse of
  // light running up it, so the dome reads as the ground's circle carried on upward
  const traces = rings[0].filter((p, i) => i % 2 === 0).map((p0, ti) => {
    const path = [p0]; let cur = p0, k = ti;
    while (cur !== apex && up[cur].length) { cur = up[cur][k % up[cur].length]; k = k * 7 + 3; path.push(cur); }
    return { path, ph: (ti * 0.37) % 1 };
  });
  return { J, E, apex, rings, traces };
}
// how far the dome stands: rising over ARMY.domeRise as the field opens, sinking with the fade after armyEnd
const armyDomeS = (A, now, fade) => { const u = Math.min(1, Math.max(0, (now - A.t0 - ARMY.domeAt) / ARMY.domeRise)); return (1 - (1 - u) * (1 - u)) * fade; };
function armyDomePts(A, s) {
  const H = ARMY.domeH * A.rx * s;
  return A.dome.J.map(P => ({ x: A.x + Math.cos(P.th) * Math.cos(P.ph) * A.rx, y: A.y + Math.sin(P.th) * Math.cos(P.ph) * A.ry - Math.sin(P.ph) * H, front: Math.sin(P.th) > 0 || P.j === ARMY.domeRings }));
}
// a 1 px pixel line, added to the current path as squares (no smoothing over the pixel art)
function armyPxLine(x0, y0, x1, y1, ox, oy) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) ctx.rect(Math.round(x0 + (x1 - x0) * i / n) + (ox || 0), Math.round(y0 + (y1 - y0) * i / n) + (oy || 0), 1, 1);
}
// one half of the dome: thin violet links and light points at the joints, faint, brighter as the ramp climbs
function armyDrawDome(A, now, fade, front) {
  const D = A.dome; if (!D) return;
  const s = armyDomeS(A, now, fade); if (s <= 0.02) return;
  const r = armyRampOf(A, now), al = armyLerp(ARMY.domeA, r) * Math.min(1, s * 1.4), P = armyDomePts(A, s);
  ctx.save();
  ctx.globalAlpha = al; ctx.fillStyle = LF.violet; ctx.beginPath();
  for (const e of D.E) if (e.front === front) armyPxLine(P[e.p].x, P[e.p].y, P[e.q].x, P[e.q].y);
  ctx.fill();
  // the circuit traces over the lattice, a little brighter, alternating violet and the cards' colours, and their pulses
  if (D.traces) D.traces.forEach((T, ti) => {
    const col = ti % 2 ? A.cols[(ti >> 1) % A.cols.length] : LF.violet, n = T.path.length - 1;
    ctx.globalAlpha = Math.min(1, al * ARMY.domeTraceA); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = P[T.path[i]], q = P[T.path[i + 1]];
      if ((D.J[T.path[i + 1]].j === ARMY.domeRings ? true : p.front || q.front) === front) armyPxLine(p.x, p.y, q.x, q.y);
    }
    ctx.fill();
    const u = ((now / ARMY.domePulseMs + T.ph) % 1) * n, si = Math.min(n - 1, Math.floor(u)), f = u - si;
    const p = P[T.path[si]], q = P[T.path[si + 1]], seg = D.J[T.path[si + 1]].j === ARMY.domeRings || p.front || q.front;
    if (seg === front) {
      const x = Math.round(p.x + (q.x - p.x) * f), y = Math.round(p.y + (q.y - p.y) * f);
      ctx.globalAlpha = Math.min(1, al * 2.6); ctx.fillStyle = col; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      ctx.globalAlpha = Math.min(1, al * 3.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
    }
  });
  ctx.fillStyle = '#ffffff';
  P.forEach((p, i) => {
    if (p.front !== front || D.J[i].j === 0) return;
    ctx.globalAlpha = Math.min(1, al + 0.2 + 0.12 * Math.sin(now / 320 + i * 1.7));
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  });
  ctx.restore();
}
// every frame for every player (wrapped round layerSwordsTick, which combat.js calls each frame)
{
  const lt = layerSwordsTick;
  layerSwordsTick = (world, a, dt, ...r) => {
    const out = lt(world, a, dt, ...r);
    try {
      if (a.kind === 'player') {
        const now = performance.now();
        if (a.fightLast && now - a.fightLast < ARMY.calm) a.fightMs = (a.fightMs || 0) + dt; else a.fightMs = 0;
        if (a.army) { if (!(a.transcend > 0) || a.dead || world !== (a.armyWorld || (a.armyWorld = world))) { armyEnd(a); a.armyWorld = null; } else armyTick(world, a, now); }
      }
    } catch (e) { console.warn('one man army', e); armyEnd(a); }
    return out;
  };
}
function armyTick(world, a, now) {
  const A = a.army;
  // a volley: every foe inside (the nearest first, at most ARMY.maxFoes) takes beams from the dome's apex and joints, one after
  // another, spread over at most 90% of the gap so the volleys never pile up as they quicken (2026-12-09)
  if (now >= A.next) {
    const r = armyRampOf(A, now), gap = armyGapOf(r), k = armyDmgK(r);
    A.next = now + gap;
    // (2026-12-09, the user, after trying 3 beams +1 a second: "that was a bad idea i can see it causing problems lets make it shoot 5
    // beams from random directions": every foe takes ARMY.beams (5) at the same moment, each from a random joint of the dome; the
    // damage still follows the ramp above and counts the base beams, L0)
    const L0 = A.big ? ARMY.lancesBig : ARMY.lances, L = ARMY.beams, D = A.dome, RN = ARMY.domeRings;
    const angD = (p, q) => { const d = Math.abs(p - q) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
    // (2026-12-10, the user: "one man army shoot 1 beam at a time": one beam a foe each volley, from a random spot on the dome,
    // and the foes' beams one after another across 90% of the gap, at most ARMY.beamSpread ms apart, so they never fire together)
    const bGap = 0, nF = Math.max(1, Math.min(ARMY.maxFoes, enemiesOf(world, a).filter(o => armyIn(A, o)).length)), fGap = Math.min(ARMY.beamSpread, gap * 0.9 / nF);
    const foes = enemiesOf(world, a).filter(o => armyIn(A, o)).sort((p, q) => dist(p, A) - dist(q, A)).slice(0, ARMY.maxFoes);
    foes.forEach((f, fi) => {
      let last = 0;
      // beams from every direction (2026-12-09, the user: "same magic circle is flowing through the dome and beams can be seen from inside dome because the beams are firing from every direction inside that dome"): each from a
      // joint spread evenly round the dome (with a random turn per foe), on a different ring each time (low side joints, the
      // upper rings, now and then the apex), so they cross inside the dome
      const turn = Math.random() * Math.PI * 2, ring0 = Math.floor(Math.random() * RN);
      for (let b = 0; b < L; b++) {
        const th = turn + Math.random() * Math.PI * 2, rj = 1 + Math.floor(Math.random() * RN);
        const ji = rj >= RN ? D.apex : D.rings[rj].reduce((m, q) => angD(D.J[q].th, th) < angD(D.J[m].th, th) ? q : m, D.rings[rj][0]);
        const at = now + b * bGap + fi * fGap, back = ji !== D.apex && Math.sin(D.J[ji].th) <= 0;
        last = at; A.beams.push({ ji, f, at, back, col: A.cols[b % A.cols.length] });
      }
      A.hits.push({ f, at: last + 30, n: L0, k });
    });
  }
  A.hits = A.hits.filter(H => {
    if (now < H.at) return true;
    if (H.f && !H.f.dead) armyHit(world, a, H.f, H.n, H.k);
    return false;
  });
  A.beams = A.beams.filter(l => now < l.at + ARMY.beamMs + ARMY.beamRing);
  // the last card's buff, set every frame from the fight clock; a small word each time it grows a step
  if (A.buff && now - A.t0 > ARMY.open) {
    const el = (cardSpell(A.buff) || {}).el, v = armyBuff(a), atk = ARMY_ATK_EL.has(el); a.armyAtk = atk ? v : 0; a.armyDef = atk ? 0 : v;
    const step = Math.round(v * 100);
    if (step !== A.step) { A.step = step; const p = armyCardPos(A, A.cards[2], now); floatText(world, p.x, p.y - 26, `+${step}% ${atk ? 'ATK' : 'DEF'}`, atk ? '#ffb070' : '#9fe0ff', 7); }
  }
}
// one blow a volley: the base beams' share each, from the cards' spells, in the first card's element; k is the ramp's damage
// scale (armyDmgK: damage per second rises to at most 2.5x as the volleys quicken, 2026-12-09)
function armyHit(world, a, foe, n, k) {
  const A = a.army || {}, cards = A.cards || [], pw = cards.length ? cards.reduce((s, c) => s + ((c.sp && c.sp.power) || 10), 0) / cards.length : 10;
  const el = (cards[0] && cards[0].sp && cards[0].sp.el) || layerPal(a).dmg;
  dealDamage(world, a, foe, { base: pw * (1 + (a.atk || 10) / 40) * ARMY.lanceK * n * (k || 1), el, spell: true, status: true, pop: 120, push: 12, capMax: LAYER.capChain });
  const f = vfxAt(EX(el, 'impact_small'), foe.x, foe.y - 10, 0.45); if (f) world.fx.push(f);
}
// the fight clock: any blow between a hero and a foe keeps it running
{
  const dd = dealDamage;
  dealDamage = (world, att, def, ...r) => {
    const now = performance.now();
    if (att && def && att !== def) { if (att.kind === 'player' && def.kind !== 'player') att.fightLast = now; if (def.kind === 'player' && att.kind !== 'player') def.fightLast = now; }
    return dd(world, att, def, ...r);
  };
}
// where a card stands on the rim: rising out of its own point (one after another), then all going round at one speed
function armyCardPos(A, c, now) {
  const e = now - A.t0, rise = Math.min(1, Math.max(0, (e - ARMY.open * 0.7 - c.i * ARMY.cardGap) / ARMY.cardRise));
  const an = c.a0 + Math.max(0, e - ARMY.open - 200) / 1000 * ARMY.cardSpin, x = A.x + Math.cos(an) * A.rx, y = A.y + Math.sin(an) * A.ry;
  const lift = ARMY.cardLift * (1 - Math.pow(1 - rise, 2)), bob = rise >= 1 ? Math.sin(now / 500 + c.i * 2.1) * 1.2 : 0;
  return { x, y, an, rise, lift, bob, front: Math.sin(an) > 0 };
}

// ---- drawing. THE GROUND PASS goes with the terrain (wrapped round drawJourney, which drawWorld calls just before the objects and
// people), so everyone stands on the field; the near cards and the lances go in world.lateDraw, over everyone
function armyDrawGround(a, now) {
  let A = a.army, fade = 1;
  if (!A && a.armyGone) { A = a.armyGone.A; fade = 1 - (now - a.armyGone.t) / ARMY.out; if (fade <= 0) { a.armyGone = null; return; } }
  if (!A) return;
  const e = now - A.t0, grow = Math.min(1, e / ARMY.open), L = grow * ARMY.grow * A.rx / ARMY.rx, cx = A.x, cy = A.y, sc = Math.min(1, grow * 1.15), z = LFZ.z;
  LFZ.z = 1;
  try {
    ctx.save(); ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.ellipse(cx, cy, A.rx * sc, A.ry * sc, 0, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.14 * grow * fade; ctx.fillStyle = '#2a1050'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.translate(cx, cy); ctx.scale(1, 0.5);   // (the circuits lie flat on the ground)
    for (const T of A.traces) lfDrawTrace(T, 0, 0, L - T.d * 0.3, fade, now);
    ctx.restore();
    if (grow > ARMY.ring) {   // the rim: a fine ring in violet and a fainter one in the first card's colour
      const k = (grow - ARMY.ring) / (1 - ARMY.ring) * fade;
      ctx.save(); ctx.lineWidth = 0.7; ctx.globalAlpha = k; ctx.strokeStyle = LF.violet; ctx.beginPath(); ctx.ellipse(cx, cy, A.rx, A.ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = A.cols[0]; ctx.beginPath(); ctx.ellipse(cx, cy, A.rx + 3, A.ry + 1.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (grow >= 1) for (const N of A.nodes) { lfPad(cx + N.x, cy + N.y, '#ffffff', fade); lfPad(cx + N.x, cy + N.y - 1, N.col, 0.9 * fade); }
    // the back half of the dome, behind everyone (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on")
    armyDrawDome(A, now, fade, false);
  } finally { LFZ.z = z; }
  for (const c of A.cards) { const P = armyCardPos(A, c, now); if (!P.front) armyDrawCard(A, c, P, now, fade * 0.85); }   // the far cards, behind everyone
  const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => armyDrawLate(A, performance.now(), fade));
}
function armyDrawCard(A, c, P, now, al) {
  if (P.rise <= 0) return;
  if (P.rise < 1) {   // its starting point: a small ring opening where it comes up
    ctx.save(); ctx.globalAlpha = (1 - P.rise) * al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(P.x), Math.round(P.y), 4 + 8 * P.rise, 2 + 4 * P.rise, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  const y = P.y - P.lift + P.bob;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * P.rise * al; ctx.fillStyle = c.col;   // the thread of light holding the ring up
  ctx.fillRect(Math.round(P.x), Math.round(y + 10), 1, Math.max(1, Math.round(P.lift - 10))); ctx.restore();
  ctx.save(); ctx.translate(Math.round(P.x), Math.round(y)); ctx.scale(ARMY.sc, ARMY.sc);
  lcardBlit(c.card, 0, 0, Math.cos(P.an) * 0.18, P.rise * al, 1, now); ctx.restore();
}
function armyDrawLate(A, now, fade) {
  // the beams from the back of the dome, then the front half of the dome over them, then the beams from the front, so the
  // beams read as inside the dome (2026-12-09)
  armyDrawBeams(A, now, fade, true);
  armyDrawDome(A, now, fade, true);
  armyDrawBeams(A, now, fade, false);
  // the near cards, in front
  for (const c of A.cards) { const P = armyCardPos(A, c, now); if (P.front) armyDrawCard(A, c, P, now, fade); }
}
// the beams (2026-12-09, they replace the lances): from a dome joint straight down onto the foe, a crisp white core (2 px at
// first, then 1) with a 1 px edge in a card's colour each side, a small plus of light where it starts and a small pixel ring
// where it lands; ARMY.beamMs each. No shake, no flash over the screen
function armyDrawBeams(A, now, fade, back) {
  if (!A.beams || !A.beams.length || !A.dome) return;
  const P = armyDomePts(A, armyDomeS(A, now, 1));
  ctx.save();
  for (const b of A.beams) {
    const u = now - b.at; if (u < 0 || !b.f || !!b.back !== back) continue;
    const S = P[b.ji], x0 = Math.round(S.x), y0 = Math.round(S.y), x1 = Math.round(b.f.x), y1 = Math.round(b.f.y - 2);
    if (u < ARMY.beamMs) {
      const al = Math.min(1, (ARMY.beamMs - u) / 40) * fade, wide = u < 50, vert = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
      const ox = vert ? 1 : 0, oy = vert ? 0 : 1, cw = wide ? 2 : 1;
      ctx.globalAlpha = 0.85 * al; ctx.fillStyle = b.col; ctx.beginPath();
      armyPxLine(x0, y0, x1, y1, -ox, -oy); armyPxLine(x0, y0, x1, y1, ox * cw, oy * cw); ctx.fill();
      ctx.globalAlpha = al; ctx.fillStyle = '#ffffff'; ctx.beginPath();
      armyPxLine(x0, y0, x1, y1, 0, 0); if (wide) armyPxLine(x0, y0, x1, y1, ox, oy); ctx.fill();
      if (u < ARMY.beamFlash) {
        const q = 1 - u / ARMY.beamFlash; ctx.globalAlpha = q * fade; ctx.fillStyle = '#ffffff';
        ctx.fillRect(x0 - 1, y0, 3, 1); ctx.fillRect(x0, y0 - 1, 1, 3);
        ctx.globalAlpha = 0.7 * q * fade; ctx.fillStyle = b.col;
        ctx.fillRect(x0 - 2, y0, 1, 1); ctx.fillRect(x0 + 2, y0, 1, 1); ctx.fillRect(x0, y0 - 2, 1, 1); ctx.fillRect(x0, y0 + 2, 1, 1);
      }
    }
    const rt = ARMY.beamMs + ARMY.beamRing;
    if (u < rt) {
      const q = u / rt, rx = 2 + 6 * q, ry = 1 + 3 * q;
      ctx.globalAlpha = (1 - q) * 0.9 * fade; ctx.fillStyle = b.col; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2; ctx.rect(Math.round(x1 + Math.cos(an) * rx), Math.round(b.f.y + Math.sin(an) * ry), 1, 1); }
      ctx.fill();
    }
  }
  ctx.restore();
}
{
  const dj = drawJourney;
  drawJourney = (world, now, ...r) => {
    const out = dj(world, now, ...r);
    try { for (const a of world.actors) if (a.kind === 'player' && (a.army || a.armyGone)) armyDrawGround(a, now); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}

;
// ==== js/msgfeed.js ====
'use strict';
// THE CORNER FEED (2026-12-09, the user: "words appearing on screen for everything is there a better option", then picked A
// "with ligned up icons"): out in the world, messages no longer show as lines across the top. They go to a small feed in the
// bottom-right corner (where the log's feed was, gamelog.js): at most two rows, each a little icon on a dark plate and one short
// line, every icon in one column, and a row fades after about two seconds. The same words again count up (x2) instead of adding
// a row. Inside a menu, messages still show at the top as before (they answer what you just did there); guidance toasts
// (calmpop.js calmPriorityToast: Grandpa's errand, First Steps) keep their place at the top; the hub keeps its news strip.
// SETTINGS > POP-UPS: Corner (the new default), Few, All. The full history is still the log (X).
const MSGF = { life: 2000, fade: 400, max: 2, w: 210, rowH: 14, size: 7.5, items: [],
  // the game's own item icons (the 'items' sheet), picked by the words; the first match wins
  icons: [
    [/soul/i, 83], [/\bcards?\b|summon/i, 155], [/\b(coins?|gold|sold|bought)\b|\+\d[\d,]* ?G\b/i, 81],
    [/harvest|crops?\b|plant|seeds?\b|water|farm|milk|eggs?\b|wool|ripe|tilled/i, 143], [/\b(pets?|hound|wolf|dog|drake|bone)\b/i, 140],
    [/\blevel\b|\bLv\b|\bexp\b|\bXP\b/i, 138], [/cave|grotto|hollow|door|\bkey\b|ruins/i, 151],
    [/defeat|boss|monster|elite|black hole|invad|fight|slain|hunt/i, 12], [/crystal|\bore\b|\bgems?\b|mined|gather/i, 86],
    [/\bheal|\bHP\b|revive|potion/i, 125], [/mail|letter|goddess/i, 133], [/quest|task|challenge|✔|done|found/i, 82]],
  icon0: 133 };
const msgfOn = () => (SET.popups || 'feed') === 'feed';
// (a save from before the corner feed had 'few', the old default: moved to the new default once; a later choice stays)
if (!SET.feedV) { SET.feedV = 1; if (!SET.popups || SET.popups === 'few') SET.popups = 'feed'; try { setSave(); } catch (e) {} }
{ const R = SET_ROWS.find(R => R.id === 'popups');
  if (R) { R.steps = ['feed', 'few', 'all']; R.label = v => (v === 'all' ? 'All' : v === 'few' ? 'Few  (top line)' : 'Corner  (calm)'); } }
const msgfIcon = s => { for (const [re, i] of MSGF.icons) if (re.test(s)) return i; return MSGF.icon0; };
function msgfPush(str, col) {
  const s = String(str), now = performance.now(), L = MSGF.items, same = L.find(e => e.s === s && now - e.t < MSGF.life + MSGF.fade);
  if (same) { same.n++; same.t = now; same.c = col || same.c; return; }
  L.push({ s, c: col === 'rainbow' ? '#ffd23f' : col || '#fff', i: msgfIcon(s), n: 1, t: now, y: null, x: 14 });
  // (a third row: the oldest goes at once, fading out over a short moment)
  while (L.length > MSGF.max) L.shift();
}
// the toasts: a new one, out in the world with no menu open, goes to the feed; the guidance ones stay up top
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME; if (!G || !G.toasts) return base(dt);
  const feed = msgfOn() && G.scene === 'world' && !G.menu;
  const prio = t => t.calmPrio === true || (t.calmPrio == null && typeof CALM_PRIO !== 'undefined' && CALM_PRIO.words.has(String(t.str)));
  for (const t of G.toasts) if (!t.fed) { t.fed = 1; if (feed && !prio(t)) { t.feed = 1; msgfPush(t.str, t.col); } }
  if (!G.toasts.some(t => t.feed)) return base(dt);
  // (the ones sent to the feed are not drawn up top: they age out quietly, the rest are drawn as before)
  const quiet = G.toasts.filter(t => t.feed); G.toasts = G.toasts.filter(t => !t.feed);
  try { base(dt); } finally { G.toasts = G.toasts.concat(quiet.filter(t => (t.t += dt || 0) < 3000)); }
}; }
// the feed itself, in the log feed's place (the log's own feed of passive lines is not drawn while the corner feed is on)
{ const base = drawLogFeed; drawLogFeed = (game, now) => {
  if (!msgfOn()) return base(game, now);
  const w = game.world; if (!game.profile || !w || game.menu || game.scene !== 'world') return;
  const t = performance.now(), L = MSGF.items = MSGF.items.filter(e => t - e.t < MSGF.life + MSGF.fade); if (!L.length) return;
  // (on a phone the corner is under ATTACK, LAYER and the spells: the feed sits left of the buttons, as the log's feed did)
  const ph = typeof TOUCH !== 'undefined' && TOUCH.on, gR = ph ? 430 : GLOG.right, gB = ph ? 250 : GLOG.bottom, x0 = gR - MSGF.w, S = MSGF.size;
  L.forEach((e, i) => {
    const ty = gB - (L.length - 1 - i) * MSGF.rowH, age = t - e.t;
    e.y = e.y == null ? ty + 6 : e.y + (ty - e.y) * Math.min(1, 0.25);
    e.x = e.x * 0.75;
    const a = Math.max(0, Math.min(1, age / 150, (MSGF.life + MSGF.fade - age) / MSGF.fade)); if (a <= 0) return;
    const cnt = e.n > 1 ? `  ×${e.n}` : '', room = MSGF.w - 22 - textW(cnt, S);
    let s = e.s; if (textW(s, S) > room) { while (s.length > 4 && textW(s + '…', S) > room) s = s.slice(0, -1); s += '…'; }
    const str = s + cnt, tw = 20 + textW(str, S) + 6, x = x0 + e.x, y = e.y;
    ctx.save(); ctx.globalAlpha = a;
    // the plate: warm cocoa with a soft gold edge, like the message pills; the icon in its own little round well
    ctx.fillStyle = 'rgba(30,18,12,0.82)'; rrect(ctx, x, y - 6, tw, 12, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 0.6; rrect(ctx, x + 0.3, y - 5.7, tw - 0.6, 11.4, 5.7); ctx.stroke();
    ctx.fillStyle = '#0e0806'; ctx.beginPath(); ctx.arc(x + 7, y, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(224,166,58,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
    iconCentered('items', e.i, x + 7, y, 9);
    text(str, x + 15, y + 0.3, e.c, S, 'left');
    ctx.restore();
  });
}; }

;
// ==== js/lagfix_xf.js ====
'use strict';
// LAG REPORTS XFVKAU + GZ2VJY (2026-12-07, the user's phone and tablet, then BUILD IT). Loaded last, so these wrappers sit outside
// every other one. (The rest of this round is in place: zonemood.js flat grade, daynight.js / rockcaves.js veil at DARK_RES,
// main.js HUD TILES.)
//
// 1. RAINBOW LABELS IN STEPS. A rainbow colour (an hsl() whose hue turns with the time: SSS+ ranks, rainbow titles and their stars,
//    big combo counts) made a new label every time it was drawn, as no two frames had the same hue: the text drawn afresh, its
//    hard edge worked out pixel by pixel (core.js textHardEdge, a read of the label's pixels), ~180 labels a second on the HUD alone,
//    and the label store (PIX, 900 kept) churned, so ordinary labels were pushed out and made again too. The hue now moves in
//    LAGFIX.hueStep degree steps: each step's label is made once and kept. (At the fastest rainbow, now / 3, a step lasts 30 ms,
//    two frames: the colour still runs smoothly round.)
const LAGFIX = { hueStep: 10, made: 0 };
function hueStepCol(s) {
  if (typeof s !== 'string' || s.charCodeAt(0) !== 104 || s.charCodeAt(3) !== 40 || !s.startsWith('hsl(')) return s;
  return s.replace(/^hsl\(\s*(-?[\d.]+)/, (m, h) => 'hsl(' + ((((Math.round(+h / LAGFIX.hueStep) * LAGFIX.hueStep) % 360) + 360) % 360));
}
const hueStepShades = sh => {
  if (!Array.isArray(sh)) return sh;
  let any = false; for (const c of sh) if (typeof c === 'string' && c.charCodeAt(0) === 104) { any = true; break; }
  if (!any) return sh;
  const out = sh.map(hueStepCol); if (sh.k !== undefined) out.k = out.join('/'); return out;
};
{
  const base = text;
  text = function (str, x, y, col) {
    if (typeof col === 'string' && col.charCodeAt(0) === 104) { const a = Array.prototype.slice.call(arguments); a[3] = hueStepCol(col); return base.apply(this, a); }
    return base.apply(this, arguments);
  };
}
{ const base = shadeOf; shadeOf = col => base(hueStepCol(col)); }
{ const base = pixText; pixText = (str, px, weight, shades, outline) => base(str, px, weight, hueStepShades(shades), outline); }
// (goldText's colours, opt.cols, reach pixText as its shades: stepped there)
// 4a. LABEL WARM-UP without the rainbow. perfmemo.js notes the labels a page makes, to make them again at the next start; a rainbow
//     label was noted once per hue, so the list (400 kept) filled with colours of the same few words and the warm-up made hundreds
//     of labels nobody would draw again. Rainbow labels are no longer noted, and the old ones are taken off the list.
if (typeof PLABEL !== 'undefined' && typeof plabelNote === 'function') {
  const hasHsl = a => Array.isArray(a) && Array.isArray(a[3]) && a[3].some(c => typeof c === 'string' && c.indexOf('hsl(') >= 0);
  const n0 = PLABEL.list.length;
  PLABEL.list = PLABEL.list.filter(a => !hasHsl(a));
  if (PLABEL.list.length !== n0) {
    PLABEL.seen = new Set(PLABEL.list.map(a => JSON.stringify(a)));
    try { localStorage.setItem(PLABEL.key, JSON.stringify(PLABEL.list)); } catch (e) {}
  }
  const base = plabelNote;
  plabelNote = a => { if (!hasHsl(a)) base(a); };
}
// 4b. THE TILESETS' CPU COPIES AHEAD. A ground chunk painted on the CPU needs a CPU copy of each tileset it uses (world.js
//     tilesetSoft), made the first time from the graphics card's copy: a read that waits for everything the graphics card has to do,
//     on the phone the frame being shown too (the longest idle jobs in both reports, 60-150 ms, in the Wilds). They are now made in
//     idle time at the title screen and the hub, where a short wait shows nothing, for every tileset the Wilds and the water use.
//     (One by one, as PWARM jobs; one not loaded yet is tried again later.)
function lagfixWarmTilesets() {
  if (typeof REGIONS === 'undefined' || typeof tilesetImg !== 'function' || typeof tilesetSoft !== 'function' || typeof pwarmAdd !== 'function') return;
  const sets = new Set();
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) if (q && q.tileset !== undefined) sets.add(q.tileset);
  for (const t of sets) pwarmAdd('tsoft:' + t, () => {
    const c = tilesetImg(t); if (!(c instanceof HTMLCanvasElement)) return false;
    if (!TILESET_SOFT.has(c)) { tilesetSoft(c); LAGFIX.made++; }
    return true;
  });
  pwarmAdd('tsoft:water', () => {
    const W = typeof waterRef === 'function' ? waterRef() : null; if (!W || !W.tile) return false;
    if (W.tile instanceof HTMLCanvasElement && !TILESET_SOFT.has(W.tile)) { tilesetSoft(W.tile); LAGFIX.made++; }
    return true;
  });
}
// (once the title is up, as the label warm-up)
setTimeout(() => { try { lagfixWarmTilesets(); } catch (e) {} }, 4500);

;
// ==== js/lagfix_cd.js ====
'use strict';
// LAG REPORTS CDHWUX + WKBECS (2026-12-12, the user's phone and tablet, then BUILD IT). Loaded last, after lagfix_xf.js.
//
// CARD PICTURES. The small card frames (inventory.js drawMiniFrameArt: the fusion screen, the inventory, the deck board, the
//    picker) were drawn from scratch every frame: the frame on a blurred shadow, the portrait's light, the monster, five labels.
//    ~0.14 ms a card on this PC, 28 cards on the fusion page (the tablet: ~23 ms a frame, 23 fps). A card is a still picture
//    (CARD_STILL), so once a card has been drawn at the same size twice, it is drawn once into a picture of its own and that is
//    put down after. A different card, rank, skin, size, language or pick gives a new picture; a card whose art was still loading
//    is drawn again (CCACHE.again).

// ---------------------------------------------------------------- card pictures
const CCACHE = { on: true, map: new Map(), seen: new Map(), keys: new WeakMap(), max: 140, refreshMs: 400, hits: 0, made: 0 };
function ccacheCardKey(c) {
  const rt = performance.now(); let k = CCACHE.keys.get(c);
  if (!k || rt - k.t > CCACHE.refreshMs) { k = { s: JSON.stringify(c), t: rt }; CCACHE.keys.set(c, k); }
  return k.s;
}
{
  const base = drawMiniFrameArt;
  drawMiniFrameArt = function (c, x0, y0, w0, h0, now, opt = {}) {
    const direct = () => base.call(this, c, x0, y0, w0, h0, now, opt);
    if (!CCACHE.on || !c || !(w0 > 0 && h0 > 0)) return direct();
    const t = ctx.getTransform(), S = t.a;
    // (a card drawn turned, scaled in a pop or through a filter or a blend is drawn as before)
    if (t.b || t.c || Math.abs(S - t.d) > 1e-6 || Math.abs(S - RES) > 1e-3 || ctx.filter !== 'none' || ctx.globalCompositeOperation !== 'source-over' || ctx.shadowBlur) return direct();
    let key;
    try {
      const pv = typeof SKIN_PV !== 'undefined' && SKIN_PV && SKIN_PV.uid === c.uid ? SKIN_PV.id : '';
      key = `${ccacheCardKey(c)}|${JSON.stringify(opt)}|${(w0 * S).toFixed(1)}x${(h0 * S).toFixed(1)}|${S}|${pv}|${(window.SET && SET.lang) || ''}`;
    } catch (e) { return direct(); }
    const rt = performance.now();
    let E = CCACHE.map.get(key);
    if (!E) {
      // (a size seen once may be a card growing in an animation: drawn as before until it is seen again)
      const n = CCACHE.seen.get(key);
      if (!n || rt - n > 1500) { if (CCACHE.seen.size > 3000) CCACHE.seen.clear(); CCACHE.seen.set(key, rt); return direct(); }
    }
    if (!E || rt > E.again) {
      const pad = Math.ceil(10 * RES + 3), cw = Math.ceil(w0 * S) + 2 * pad, chh = Math.ceil(h0 * S) + 2 * pad;
      const cv = E ? E.c : document.createElement('canvas'); cv.width = cw; cv.height = chh;
      const g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, pad - x0 * S, pad - y0 * S);
      const keep = ctx, imgBase = img; let miss = false, r;
      img = src => { const i = imgBase(src); if (i instanceof HTMLImageElement && (!i.complete || !i.naturalWidth)) miss = true; return i; };
      ctx = g;
      try { r = base.call(this, c, x0, y0, w0, h0, now, opt); } catch (e) { r = false; } finally { ctx = keep; img = imgBase; }
      if (!r) { if (E) CCACHE.map.delete(key); return direct(); }
      const gen = E ? E.gen + 1 : 0;
      // (drawn again a little later, twice, in case a monster's sprite was still loading; at once while a picture is missing)
      E = { c: cv, pad, gen, again: miss ? rt + 250 : gen === 0 ? rt + 1200 : gen === 1 ? rt + 4000 : Infinity };
      CCACHE.made++;
    } else CCACHE.hits++;
    CCACHE.map.delete(key); CCACHE.map.set(key, E);
    while (CCACHE.map.size > CCACHE.max) CCACHE.map.delete(CCACHE.map.keys().next().value);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(E.c, Math.round(x0 * S + t.e) - E.pad, Math.round(y0 * S + t.f) - E.pad);
    ctx.restore();
    return true;
  };
}

;
//# sourceMappingURL=zch_36.js.map
