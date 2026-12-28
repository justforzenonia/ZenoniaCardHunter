'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_42.js'] = 1;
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
// ==== js/kipick.js ====
'use strict';
// KI ENHANCE, MANY AT ONCE (2026-12-22, the user: "Easy way to upgrade or pick more then one for upgrading KI card").
// At the Fusion Altar, once a Ki card is in the MERGE slots, K or the PICK MANY button opens this screen:
// - tick as many cards as you like (a click or Enter on a card), or use a quick button: ALL RANK F–D or ALL DUPLICATES;
// - the Ki card's rank and Ki bar after feeding are shown before you press;
// - ENHANCE asks once more, then feeds them all through ki.js (kiPlan / kiEnhance): the Ki rules are unchanged, it never
//   fails and costs no gold, and the altar then plays its usual Ki result.
// The quick buttons never pick a card in your deck, spell slots or fusion socket, a locked card (L), or an SSS / SSS+ card; a
// click can still tick a deck card (the confirm line says so), but never a locked one. They also stop adding once the Ki is full.
const KPK = {
  B: { x: 40, y: 28, w: 560, h: 302 },
  card: { x: 62, y: 66, w: 92, h: 128 },
  chips: [{ id: 'low', label: 'ALL RANK F–D', x: 190, w: 100 }, { id: 'dupe', label: 'ALL DUPLICATES', x: 296, w: 104 }, { id: 'clear', label: 'CLEAR', x: 406, w: 62 }],
  chipY: 62, chipH: 16,
  grid: { x: 190, y: 86, cw: 50, ch: 64, cols: 8, rows: 3 },
  btn: { x: 250, y: 296, w: 140, h: 18 },
  col: '#9fe8ff',
};
const kpkLocked = (pr, c) => typeof cardLocked === 'function' && cardLocked(pr, c);
// a card the quick buttons leave alone
const kpkKeep = (pr, c) => inUse(pr, c) > 0 || kpkLocked(pr, c) || c.tier >= 8;
// the cards that can be fed to this Ki card: lowest rank first
function kpkList(pr, base) {
  return pr.cards.filter(c => c !== base && !c.hl && !isKi(c)).sort((a, b) => a.tier - b.tier || (a.fusion ? 1 : 0) - (b.fusion ? 1 : 0) || (a.sp || '').localeCompare(b.sp || ''));
}
const kpkCards = (pr, m) => m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
const kpkPlan = (pr, m) => kiPlan([m.base, ...kpkCards(pr, m)]);
const kpkFull = plan => plan && !plan.error && plan.tier >= 9 && plan.xp >= KI.need(9);
// a short line under the cards (toasts would sit over the quick buttons)
function kpkSay(m, s, col) { m.say = { s, col, at: performance.now() }; }
function kiPickMenu(game, base, back) { return { type: 'kipick', base, back, sel: [], cur: 0, scroll: 0, confirm: false, t: 0 }; }
// add cards to the picks, one by one, until the Ki would be full
function kpkAdd(pr, m, cards) {
  let n = 0;
  for (const c of cards) { if (m.sel.includes(c.uid)) continue; if (kpkFull(kpkPlan(pr, m))) break; m.sel.push(c.uid); n++; }
  return n;
}
function kpkQuick(game, m, id) {
  const pr = game.profile, list = kpkList(pr, m.base); m.confirm = false;
  if (id === 'clear') { m.sel = []; return; }
  if (kpkFull(kpkPlan(pr, m))) { kpkSay(m, 'Its Ki is already full with these cards', '#ffd27a'); return; }
  let want = [];
  if (id === 'low') want = list.filter(c => c.tier <= 2 && !kpkKeep(pr, c));
  if (id === 'dupe') {   // every copy after the best one of each monster (the one in use, else the highest rank, else the most awakened)
    const by = new Map(); for (const c of pr.cards) { if (c === m.base || c.hl || isKi(c) || c.fusion) continue; const g = by.get(c.sp) || []; g.push(c); by.set(c.sp, g); }
    for (const g of by.values()) { if (g.length < 2) continue; g.sort((a, b) => inUse(pr, b) - inUse(pr, a) || b.tier - a.tier || (b.aw || 0) - (a.aw || 0)); want.push(...g.slice(1).filter(c => !kpkKeep(pr, c))); }
    want.sort((a, b) => a.tier - b.tier);
  }
  const n = kpkAdd(pr, m, want);
  kpkSay(m, n ? `Ticked ${n} card${n === 1 ? '' : 's'}${kpkFull(kpkPlan(pr, m)) ? ' (that fills its Ki)' : ''}` : id === 'low' ? 'No spare cards of rank F, E or D (deck, locked and SSS cards are left alone)' : 'No spare copies to feed', n ? KPK.col : '#ffd27a');
}
function updateKiPick(game, m, dt) {
  const pr = game.profile, G = KPK.grid, list = kpkList(pr, m.base); m.t += dt;
  if (typeof zAskUpdate === 'function' && zAskUpdate(game)) return;   // (the FEED? panel is open)
  if (!pr.cards.includes(m.base)) { game.openMenu(m.back || mergeMenu()); return; }   // (the Ki card is gone: back to the altar)
  m.sel = m.sel.filter(u => list.some(c => c.uid === u));
  if (hit(...KEYS_BACK)) { m.back ? game.openMenu(m.back) : game.closeMenu(); return; }
  if (mouse.wheel) { const top = Math.max(0, Math.ceil(list.length / G.cols) - G.rows); m.scroll = clamp(m.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; m.cur = clamp(m.cur, m.scroll * G.cols, Math.min(list.length - 1, (m.scroll + G.rows) * G.cols - 1)); }
  for (const C of KPK.chips) if (clicked(C.x, KPK.chipY, C.w, KPK.chipH)) { kpkQuick(game, m, C.id); return; }
  if (hit('Digit1')) { kpkQuick(game, m, 'low'); return; }
  if (hit('Digit2')) { kpkQuick(game, m, 'dupe'); return; }
  if (hit('Digit3')) { kpkQuick(game, m, 'clear'); return; }
  let pick = null;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 6, G.ch - 6)) { m.cur = idx; pick = list[idx]; }
  }
  const k = gridNav(m, list.length, G.cols); keepVisible(m, G.cols, G.rows);
  if (!pick && k.ok) pick = list[m.cur];
  if (pick) {
    const i = m.sel.indexOf(pick.uid); m.confirm = false;
    if (i >= 0) m.sel.splice(i, 1);
    else if (kpkLocked(pr, pick)) kpkSay(m, `${cardName(pick)} is locked (L): unlock it to feed it`, '#ffd27a');
    else if (kpkFull(kpkPlan(pr, m))) kpkSay(m, 'Its Ki is already full: more cards would be wasted', '#ffd27a');
    else m.sel.push(pick.uid);
    return;
  }
  const B = KPK.btn;
  if (hit('Space', 'KeyG') || clicked(B.x, B.y, B.w, B.h)) {
    const plan = kpkPlan(pr, m);
    if (!m.sel.length) { kpkSay(m, 'Tick the cards to feed first', '#ffd27a'); return; }
    if (!plan || plan.error) { kpkSay(m, plan ? plan.error : 'No Ki card', '#ffd27a'); return; }
    const feed = () => { const now2 = kpkPlan(pr, m); if (!now2 || now2.error) return; const alt = m.back || mergeMenu(); alt.sel = []; alt.confirm = false; kiEnhance(game, alt, now2); game.openMenu(alt); };
    if (typeof zAsk !== 'function') { if (!m.confirm) { m.confirm = true; return; } feed(); return; }
    zAsk({ title: 'FEED THESE CARDS?', name: `${cardName(m.base)}  ·  +${plan.gain} Ki${plan.up ? `  ·  rank ${RANKS[m.base.tier]} → ${RANKS[plan.tier]}` : ''}`, nameCol: KPK.col,
      lines: [kpkCostLine(pr, kpkCards(pr, m)), 'Feeding never fails and costs no gold.'], yes: 'FEED', no: 'NOT NOW', col: KPK.col, onYes: feed, onNo: () => { m.confirm = false; } });
  }
}
// one line on what the picks will cost you: how many, and any from the deck or of rank A and up
function kpkCostLine(pr, cards) {
  const deck = cards.filter(c => inUse(pr, c) > 0).length, hi = cards.filter(c => c.tier >= 5).length;
  return `${cards.length} card${cards.length === 1 ? '' : 's'} will be used up${deck ? ` · ${deck} from your deck` : ''}${hi ? ` · ${hi} of rank A or higher` : ''}`;
}
function drawKiPick(game, m, now) {
  const pr = game.profile, B = KPK.B, G = KPK.grid, list = kpkList(pr, m.base), cards = kpkCards(pr, m), plan = kpkPlan(pr, m), base = m.base;
  for (let y = 0; y < VH; y += 16) for (let x = 0; x < VW; x += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#332215' : '#3d281a'; ctx.fillRect(x, y, 16, 16); }   // (the altar's own checker floor)
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('KI ENHANCE', VW / 2, B.y + 18, 13, now);
  // the Ki card, and what feeding does to it
  const C = KPK.card, cx = C.x + C.w / 2;
  ctx.save(); ctx.shadowColor = hexA(KPK.col, 0.6); ctx.shadowBlur = (6 + 3 * Math.sin(now / 400)) * RES; drawCardArt(base, C.x, C.y, C.w, C.h, now, { label: false }); ctx.restore();
  text(cardName(base), cx, C.y + C.h + 12, KPK.col, 8.5);
  const ok = plan && !plan.error, tier = ok ? plan.tier : base.tier, xp = ok ? plan.xp : (base.kiXp || 0);
  text(ok && plan.up ? `RANK ${RANKS[base.tier]}  →  ${RANKS[tier]}` : `RANK ${RANKS[tier]}`, cx, C.y + C.h + 26, ok && plan.up ? '#ffd23f' : rankColor(tier, now), 8.5);
  const bw = 100, bx = cx - bw / 2, by = C.y + C.h + 36, kk = tier >= 9 ? Math.min(1, xp / KI.need(9)) : Math.min(1, xp / KI.need(tier)), k0 = ok && plan.up ? 0 : Math.min(1, (base.kiXp || 0) / KI.need(tier));
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, by, bw, 7, 3.5); ctx.fill();
  if (kk > 0) { ctx.fillStyle = hexA(KPK.col, 0.55); rrect(ctx, bx, by, Math.max(7, bw * kk), 7, 3.5); ctx.fill(); }
  if (k0 > 0) { ctx.fillStyle = KPK.col; rrect(ctx, bx, by, Math.max(7, bw * k0), 7, 3.5); ctx.fill(); }
  text(tier >= 9 ? (kpkFull(plan) ? 'Ki full · SSS+' : `Ki ${Math.floor(xp)} / ${KI.need(9)}`) : `Ki ${Math.floor(xp)} / ${KI.need(tier)}`, cx, by + 16, '#bfefff', 7);
  text(cards.length ? `+${ok ? plan.gain : 0} Ki · ${cards.length} card${cards.length === 1 ? '' : 's'}` : 'tick cards to feed', cx, by + 28, cards.length ? '#ffffff' : '#c9c1a8', 7.5);
  text('never fails · no gold', cx, by + 40, '#c9c1a8', 7);
  // the quick buttons
  for (const Q of KPK.chips) {
    const hov = hovered(Q.x, KPK.chipY, Q.w, KPK.chipH), y = KPK.chipY;
    ctx.fillStyle = hov ? 'rgba(159,232,255,0.22)' : 'rgba(0,0,0,0.4)'; rrect(ctx, Q.x, y, Q.w, KPK.chipH, 4); ctx.fill();
    ctx.strokeStyle = hov ? KPK.col : 'rgba(201,168,90,0.7)'; ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, y + 0.5, Q.w - 1, KPK.chipH - 1, 4); ctx.stroke();
    text(Q.label, Q.x + Q.w / 2, y + KPK.chipH / 2 + 0.4, Q.id === 'clear' ? '#ffb0a0' : '#ffe9a8', 7.5);
  }
  text(`${cards.length} ticked`, G.x + G.cols * G.cw - 6, KPK.chipY + KPK.chipH / 2, cards.length ? KPK.col : '#c9c1a8', 7.5, 'right');
  // the cards
  if (!list.length) text('No other cards to feed', G.x + G.cols * G.cw / 2, G.y + 80, '#c9c1a8', 8.5);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i, x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch, w = G.cw - 6, h = G.ch - 6;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(200,170,110,0.14)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke(); continue; }
    const c = list[idx], on = m.sel.includes(c.uid);
    drawCardArt(c, x, y, w, h, now, { small: true });
    if (on) {
      ctx.fillStyle = 'rgba(159,232,255,0.2)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
      ctx.strokeStyle = KPK.col; ctx.lineWidth = 1.4; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke();
      ctx.fillStyle = '#0e2a30'; ctx.beginPath(); ctx.arc(x + 7, y + 7, 5.6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = KPK.col; ctx.lineWidth = 1; ctx.stroke(); text('✓', x + 7, y + 7.5, '#ffffff', 7.5);   // (top left: the rank stays readable top right)
    }
    if (inUse(pr, c) > 0) { ctx.fillStyle = 'rgba(12,8,5,0.85)'; rrect(ctx, x + 2, y + h - 11, 26, 9, 3); ctx.fill(); text('DECK', x + 15, y + h - 6.4, '#ffd27a', 7); }
    if (kpkLocked(pr, c) && typeof drawLockMark === 'function') drawLockMark(x + 1, y + 10);
    if (idx === m.cur) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; rrect(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 4); ctx.stroke(); }
  }
  const rowsAll = Math.ceil(list.length / G.cols);
  if (rowsAll > G.rows) {   // a thin scroll bar right of the grid
    const sx = G.x + G.cols * G.cw - 2, sh = G.rows * G.ch - 6, kh = Math.max(12, sh * G.rows / rowsAll), ky = G.y + (sh - kh) * (m.scroll / (rowsAll - G.rows));
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, sx, G.y, 3, sh, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,233,168,0.7)'; rrect(ctx, sx, ky, 3, kh, 1.5); ctx.fill();
  }
  const it = list[m.cur], say = m.say && performance.now() - m.say.at < 2600 ? m.say : null;
  if (say) text(say.s, G.x + G.cols * G.cw / 2 - 3, G.y + G.rows * G.ch + 5, say.col, 7.5);
  else if (it) text(`${cardName(it)} · ${rankLabel(it)} · +${KI.gain(it)} Ki${inUse(pr, it) > 0 ? ' · in your deck' : ''}${kpkLocked(pr, it) ? ' · locked' : ''}`, G.x + G.cols * G.cw / 2 - 3, G.y + G.rows * G.ch + 5, '#e8e2cf', 7.5);
  // the button
  const Bt = KPK.btn, can = cards.length > 0 && plan && !plan.error;
  if (m.confirm) text('PRESS AGAIN: ' + kpkCostLine(pr, cards), VW / 2, Bt.y - 9, '#ff9a8a', 7.5);
  popupButton({ ...Bt, label: m.confirm ? 'PRESS AGAIN TO FEED' : `ENHANCE${cards.length ? ' ×' + cards.length : ''}${TOUCH && TOUCH.on ? '' : '  [Space]'}`, primary: can, danger: m.confirm, armed: m.confirm, col: KPK.col }, now);
  if (!(TOUCH && TOUCH.on)) text('click / Enter: tick a card · 1: rank F–D · 2: duplicates · 3: clear · Space: enhance · Esc: back', VW / 2, B.y + B.h + 8, '#c9c1a8', 7);
}
// toasts wait while this screen is up, as at the altar (they sat over the quick buttons); the FEED? panel still draws
{ const base = drawToasts; drawToasts = (dt, ...a) => {
  const g = window.GAME; if (!(g && g.menu && g.menu.type === 'kipick')) return base(dt, ...a);
  const T = g.toasts; g.toasts = []; try { return base(dt, ...a); } finally { T.forEach(t => { t.t += dt; }); g.toasts = T.concat(g.toasts); }
}; }
if (typeof BG_MENU_FULL !== 'undefined') BG_MENU_FULL.add('kipick');   // (it covers the whole screen: no ground painting behind it)
MAIN_MENU_UPDATE.kipick = (g, m, d) => updateKiPick(g, m, d);
MAIN_MENU_DRAW.kipick = (g, m, n) => drawKiPick(g, m, n);
// THE ALTAR'S WAY IN: with a Ki card in the MERGE slots, K or the PICK MANY button (where PROTECT sits for a merge) opens the screen
const KPK_ALTAR = { x: 396, y: 240, w: 132, h: 14 };
const kpkAltarBase = (pr, m) => { if (m.result || m.fail || m.anim > 0 || m.guide || (typeof ZASK !== 'undefined' && ZASK.cur)) return null; const kp = kiPlan(m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean)); return kp && kp.base && kp.base.tier < 9 ? kp.base : null; };
{ const base = updateFusion; updateFusion = (game, m, dt) => {
  const b = game.profile && kpkAltarBase(game.profile, m);
  if (b && (hit('KeyK') || clicked(KPK_ALTAR.x, KPK_ALTAR.y, KPK_ALTAR.w, KPK_ALTAR.h))) {
    const v = kiPickMenu(game, b, m); v.sel = m.sel.filter(u => u !== b.uid); m.confirm = false; game.openMenu(v); return;
  }
  return base(game, m, dt);
}; }
{ const base = drawFusion; drawFusion = (game, m, now) => {
  base(game, m, now);
  const b = game.profile && kpkAltarBase(game.profile, m); if (!b) return;
  const A = KPK_ALTAR, hov = hovered(A.x, A.y, A.w, A.h);
  ctx.fillStyle = hov ? '#2a6a8a' : '#1e4a62'; rrect(ctx, A.x, A.y, A.w, A.h, 4); ctx.fill();
  ctx.strokeStyle = `rgba(159,232,255,${0.6 + 0.3 * Math.sin(now / 300)})`; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 4); ctx.stroke();
  text(TOUCH && TOUCH.on ? 'PICK MANY' : 'PICK MANY  [K]', A.x + A.w / 2, A.y + A.h / 2 + 0.4, '#e8faff', 7.5);
}; }

;
// ==== js/onlineraid.js ====
'use strict';
// ONLINE RAID (2026-12-22, the user: "Replace coop with online raid play up to 4 people to defeat a boss as fast as possible this
// will require alot of net stability, when entering online raid drop down in a room waiting for 3 other people to drop in").
// Their choices: online co-op is gone (the hub's ONLINE tile is ONLINE RAID); rooms take strangers only (no codes); the gate opens
// when 4 are READY, or after 15 s of waiting the host may start with 2 or 3; one new raid-only boss, The Ashen Behemoth;
// each clear pays 2 Raid tokens (R; ORAID.pay). In the room everyone walks about freely ("able to walk around in the waiting room").
// It runs on the online play of net.js and netlink.js: the HOST's game runs the room and the fight, the others see it and send
// their keys. tools/serve.py matches the rooms (/net/raidfind, raidopen, raidcount, raidrec).
//   ROOM    the raid arena's court. Four pads: each hunter drops onto theirs in a beam of light. READY (Y, or the button).
//   FIGHT   the boss in the same arena. A clock counts up; the party panel shows each hunter's health and damage dealt.
//           A fallen hunter stays down until a friend holds Enter beside them (or a Revive Card: the Raid Trader). All down:
//           the raid is lost. The boss falls: everyone +2 R, the clear time, the week's record.
//   AFTER   back in the room with the same party, ready for another go.
// (solo: the user, 2026-12-22: "let solo start after 45 seconds": a lone hunter may START ALONE after 45 s; 2 or 3 still wait 60 s. 2026-12-24, the user: "Raid timer 15 seconds": both are 15 s now)
const ORAID = { pay: 2, resumeWait: 12000, take: 6000, takeBrb: 25000, turn: 2500, quiet: 2500, line: 2200, wait: 15000, solo: 15000, soloHold: 15000, min: 1, max: 4, count: 3000, back: 6000, mergeEvery: 5000, recEvery: 30000, padHold: 60000, enrage: 720000, hpX: 4, addHp: 0.003, hear: 8000, own: 20000, adds: 30000, nAdds: 2, maxAdds: 3, addScale: 0.8, sendOr: 1,
  fadeOut: 450, fadeIn: 700 };
// (take: a host silent this long loses the room to the next hunter; takeBrb: one whose phone said they only stepped away for a moment;
// turn: each hunter's turn to take it after the one before; quiet: silence shown on screen; line: no answer from the server for this
// long is this hunter's own signal, and then nobody 'left')
const OR_BOSS = { id: 'ash', sp: '001', name: 'The Ashen Behemoth', el: 'ice', col: '#5ae8d8', h: 67, scale: 1.9, hp: 60, atk: 0.1 };   // (2026-12-22: 2.4 -> 1.9, the user: "to much on screen")
// (2026-12-25, raid levels 1 to 15 (first 10; the same day, the user: "increase to level 15"), raidlevel.js: what each level past the first adds to the boss's health, attack and pace)
const OR_LV = { max: 15, hp: 0.25, atk: 0.15, haste: 0.04 }, orLvX = (k, l) => 1 + OR_LV[k] * (Math.max(1, Math.min(OR_LV.max, l || 1)) - 1);
// (the same day, the user: "amount of coin gained from level raid increases, base 2 and so on": 2 R at level 1, one more each level, 16 R at level 15)
const orPay = l => ORAID.pay + Math.max(1, Math.min(OR_LV.max, Math.floor(l) || 1)) - 1;
const OR_PADS = [[12, 17], [15, 17], [18, 17], [21, 17]];   // (tiles: under ARENA2's two start marks and between them)
const orPadXY = i => ({ x: OR_PADS[i][0] * T + 8, y: OR_PADS[i][1] * T + 8 });
// (the arena's start marks: under the pads, two rows further down the pit, the boss five rows above the pads)
const orMarkXY = i => ({ x: OR_PADS[i][0] * T + 8, y: (OR_PADS[i][1] + 2) * T + 8 });
// (2026-12-23, the user: "x4 the boss health": ORAID.hpX. Clear times start again with it, S.x: nobody could beat one from the old
// boss; the old best is kept in S.bestX1. The boss rages after 12 min instead of 5, and its adds are as tough as before, ORAID.addHp)
const orState = pr => { const S = pr.oraid || (pr.oraid = { clears: 0, best: 0, last: null, x: ORAID.hpX }); if (S.x !== ORAID.hpX) { if (S.best) S.bestX1 = S.best; S.best = 0; S.x = ORAID.hpX; } return S; };
// THE ROOMS' LOOK (2026-12-22, the user: "the maps look awful", then picked Szadi art's free packs, brighter level B): the
// waiting room is a castle hall (Rogue Fantasy Castle), the arena a crypt (Rogue Fantasy Catacombs), each one picture the
// court's size made by tools/build_szadi_rooms.py (assets/raid, credit in its LICENSE.txt). The court map stays under them
// for its size, but its walls are redrawn to the pictures' floor (tiles x 3-30, rows 8-22) and its statue and braziers go.
const OR_LOOK = { room: 'assets/raid/room_castle.png', arena: 'assets/raid/room_crypt.png', floor: { x0: 3, x1: 30, y0: 8, y1: 22 }, drop: ['039', '100'], map: null, cv: {} };
function orMap() {
  if (OR_LOOK.map) return OR_LOOK.map;
  const M0 = typeof evilCourtMap === 'function' ? evilCourtMap() : MAPS.arena2, F = OR_LOOK.floor, solid = M0.solid.slice();
  for (let y = 0; y < M0.h; y++) for (let x = 0; x < M0.w; x++) solid[y * M0.w + x] = x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1 ? 1 : 0;
  return (OR_LOOK.map = Object.assign({}, M0, { solid }));
}
// the room's or the arena's picture as a canvas, once it has loaded (till then the world keeps what it had, and takes the
// picture the moment it arrives, if it is still that room)
function orLookBg(w, which) {
  if (OR_LOOK.cv[which]) { w.bg = OR_LOOK.cv[which]; return; }
  const im = img(OR_LOOK[which]); if (!im) return;
  const make = () => { if (!im.naturalWidth) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return (OR_LOOK.cv[which] = c); };
  if (im.complete && make()) { w.bg = OR_LOOK.cv[which]; return; }
  im.addEventListener('load', () => { const c = OR_LOOK.cv[which] || make(); if (c && !!w.oraArena === (which === 'arena') && w.rift && w.rift.oraid) w.bg = c; }, { once: true });
}
// a raid world (the host's, or a friend's copy) dressed as the room or the arena: the redrawn walls, no court statue or braziers
function orDress(w, which) {
  const M = orMap(); w.map = M; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(M, x, y);
  w.objects = w.objects.filter(o => !OR_LOOK.drop.includes(String(o.bank))); w._grid = null;
  orLookBg(w, which);
}
// (2026-12-22, raid update item 9: the RAID DAMAGE board) the most damage this hero dealt in one raid fight, won or lost: S.dmg
function orDmgRec(game, d) { const S = orState(game.profile), v = Math.round(+d || 0); if (v > (S.dmg || 0)) { S.dmg = v; S.dmgCards = rkCardsNow(game.profile); return true; } return false; }
const orIn = game => { const w = game && game.world; return !!(w && w.rift && w.rift.oraid); };
const orHost = game => !!(game.net && game.net.role === 'host' && game.net.oraid);
// the rooms this game has hosted or left in the last moments: never matched into again (orFindMenu)
const orOwnList = S => (Array.isArray(S.own) ? S.own : []);
const orOwnRooms = pr => orOwnList(orState(pr)).filter(o => Date.now() - o.at < ORAID.own).map(o => o.room);
const orOwnRoom = (S, room) => { S.own = orOwnList(S).filter(o => o.room !== room && Date.now() - o.at < ORAID.own).concat({ room, at: Date.now() }); };
const orFmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---- FINDING A ROOM (the hub's ONLINE RAID tile)
function orFindMenu() { return { type: 'orfind', t: 0, msg: 'Looking for a raid room…', busy: false }; }
function orFind(game, m) {
  if (m.busy) return; m.busy = true; m.msg = 'Looking for a raid room…';
  const last = orState(game.profile).last, back = last && Date.now() - last.at < ORAID.padHold && !orOwnRooms(game.profile).includes(last.room) ? last.room : '';
  // (never back into the room this game was hosting a moment ago: the server may not have heard yet that it closed)
  const own = orOwnRooms(game.profile), not = own.length ? '&not=' + own.join(',') : '';
  const ask = q => netApi('raidfind?' + q + not + '&pv=' + NET_PROTO.v + '&pmin=' + NET_PROTO.min);
  // (a hunter who just lost their connection goes back to their own room first, fight or not)
  (back ? ask('want=' + back).catch(() => ask('x=1')) : ask('x=1')).then(r => {
    if (game.menu !== m) return;
    m.msg = r.back ? 'Back to your room…' : `Found a room with ${r.n} hunter${r.n === 1 ? '' : 's'} · dropping in…`;
    orState(game.profile).last = { room: r.room, at: Date.now() }; game.save();
    setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 500);
  }).catch(e => {
    if (game.menu !== m) return;
    if (e === 404) orOpenRoom(game, m);
    else { m.busy = false; m.msg = srvBase() ? `${srvHost()} did not answer · trying again…` : 'The game server did not answer · trying again…'; m.retry = 4000; }
  });
}
function updateOrFind(game, m, dt) {
  m.t += dt;
  if (hit('Escape') || hit('Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) { game.closeMenu(); return; }
  if (!m.started) { m.started = true; orFind(game, m); }
  if (m.retry != null && (m.retry -= dt) <= 0) { m.retry = null; orFind(game, m); }
}
function drawOrFind(game, m, now) {
  ctx.fillStyle = 'rgba(8,5,3,0.84)'; ctx.fillRect(0, 0, VW, VH);
  const B = { x: VW / 2 - 150, y: 120, w: 300, h: 126 };
  ctx.fillStyle = 'rgba(40,26,17,0.96)'; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill();
  ctx.strokeStyle = hexA(OR_BOSS.col, 0.8); ctx.lineWidth = 1.2; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
  goldText('ONLINE RAID', VW / 2, B.y + 20, 13, { spacing: 1 });
  text(m.msg, VW / 2, B.y + 48, '#e8e2cf', 8);
  for (let i = 0; i < 4; i++) { const on = Math.floor(now / 260) % 4 === i; ctx.fillStyle = on ? OR_BOSS.col : 'rgba(200,190,170,0.3)'; ctx.fillRect(VW / 2 - 21 + i * 12, B.y + 66, 6, 6); }
  text('Up to four hunters race one boss · strangers only', VW / 2, B.y + 86, '#c9c1a8', 7);
  popupButton({ x: VW / 2 - 50, y: 222, w: 100, h: 18, label: 'CANCEL  [Esc]' }, now);
}

// ---- HOSTING: no open room anywhere, so this hunter opens one and waits in it
function orOpenRoom(game, m) {
  const pr = game.profile; m.msg = 'No open room · opening one…'; netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    if (game.menu !== m) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
    addEventListener('pagehide', () => { const N = game.net; if (N && N.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + N.room))); });
    orState(pr).last = null;
    game.closeMenu(); game.goTown('home', { keep: true }); orEnterRoom(game);
  }).catch(() => { if (game.menu !== m) return; m.busy = false; m.msg = 'Could not open a room · trying again…'; m.retry = 4000; });
}
// the raid arena's court, with its four pads (the same on every computer: the recipe carries 'court')
function orRoomWorld() {
  const w = mapWorld('arena2');
  w.rift = { oraid: true }; orDress(w, 'room');
  w.netRecipe = Object.assign({}, w.netRecipe, { court: 1 });
  w.name = 'Raid Room'; w.portals = [];
  for (let i = 0; i < 4; i++) { const P = orPadXY(i); w.objects.push({ ground: true, x: P.x, y: P.y, bottom: P.y, orPad: i, draw: (o, now) => orDrawPad(o, now) }); }
  return w;
}
function orEnterRoom(game, rs) {
  const outside = game.world, p = outside.player, w = orRoomWorld(), P = orPadXY(0);
  const from = { x: p.x, y: p.y + 18 };   // (the way back out, taken before the move, as raids.js does)
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = P.x + (a === p ? 0 : rand(-14, 14)); a.y = P.y + (a === p ? 0 : 12); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  p.z = 150; orBeam(w, P.x, P.y);
  w.player = p; w.from = from;
  w.onKill = q => { if (q.oraidBoss) return; onMonsterKill(game, w, q); };
  w.onPlayerDown = () => {};   // (the host falls like anyone: a friend's hand, a Revive Card, or the whole party down)
  w.oraid = { ph: 'wait', since: performance.now(), ready: {}, pads: { h: 0 }, held: {}, dmg: {}, t0: 0, cd: 0, msgT: 0, rec: null, recT: 0, mergeT: ORAID.mergeEvery, rl: rs ? rs.rl || 1 : rlvKept(game.profile) };
  // (taken over from a host who left mid-fight: the fight carries on once the party is back, orTakeBoot)
  if (rs && rs.ph === 'fight') { w.oraid.resume = Object.assign({}, rs, { at: performance.now() }); w.oraid.mergeT = 1e9; }
  else if (rs) w.oraid.mergeT = 30000;
  game.outside = outside; game.world = w; orFadeHook(); orLeaveHook(game); orWarm(game);
  { const S = orState(game.profile); if (game.net) orOwnRoom(S, game.net.room); } try { sessionStorage.removeItem('zch_or_try'); } catch (e) {}
  game.toast(rs ? 'You took the raid room over · the others are coming back' : 'RAID ROOM · walk about while hunters drop in · Y: ready', OR_BOSS.col);
  orListing(game);
}
// a beam of light where a hunter lands (small and brief: a calm game)
function orBeam(w, x, y) {
  w.bolts.push({ x1: x, y1: y - 170, x2: x, y2: y, t: 0, dur: 520, seed: Math.random() * 1000, w: 2.6, col: '#c8fff6' });
  w.rings.push({ x, y, r: 22, t: -380, col: OR_BOSS.col });
}
// the room's place on the server's list: open while waiting with room to spare
function orListing(game) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !N.oraid || !w || !w.oraid) return;
  const n = 1 + Object.keys(N.guests).length, open = w.oraid.ph === 'wait' && n < ORAID.max;
  const key = `${open}|${n}`; if (N.orList === key) return; N.orList = key;
  netApi('raidopen?room=' + N.room, { open, n, seed: WORLD_SEED }).catch(() => { N.orList = null; });
}
// a pad: a stepped ring of light on the court, brighter when its hunter is READY
function orDrawPad(o, now) {
  const V = orView(window.GAME); if (!V) return;
  const pid = Object.keys(V.pads).find(k => V.pads[k] === o.orPad), on = pid && V.ready[pid], x = Math.round(o.x), y = Math.round(o.y);
  const col = pid ? (on ? '#8fffd0' : OR_BOSS.col) : '#d8c8a8', a = pid ? 0.85 + 0.15 * Math.sin(now / 400 + o.orPad) : 0.55;
  // (stepped pixel rows: a flat oval of light, never a smooth shape)
  const rows = [[8, -4], [13, -3], [16, -2], [17, -1], [17, 0], [16, 1], [13, 2], [8, 3]];
  ctx.save();
  ctx.globalAlpha = a * 0.3; ctx.fillStyle = col; for (const [hw, r] of rows) ctx.fillRect(x - hw, y + r, hw * 2, 1);
  ctx.globalAlpha = a; ctx.fillStyle = '#1a2a2a'; for (const [hw, r] of rows) { ctx.fillRect(x - hw - 1, y + r, 1, 1); ctx.fillRect(x + hw, y + r, 1, 1); }
  ctx.fillStyle = col; for (const [hw, r] of rows) { ctx.fillRect(x - hw, y + r, 2, 1); ctx.fillRect(x + hw - 2, y + r, 2, 1); }
  ctx.fillRect(x - 8, y - 4, 16, 1); ctx.fillRect(x - 8, y + 3, 16, 1);
  ctx.restore();
}
// ---- THE HOST'S ROOM, each frame
function orTick(game, w, dt) {
  const N = game.net, R = w.oraid; if (!R) return;
  w.actors = w.actors.filter(a => !a.remove);
  if (!N || N.role !== 'host' || N.taken) return;   // (taken: another hunter runs this fight now, orTaken)
  const now = performance.now(), heroes = orHeroes(game, w), n = heroes.length;
  // (a hunter's pad is theirs while they are in, and kept a minute for one who lost their connection: orGuestJoined)
  for (const k of Object.keys(R.pads)) if (k !== 'h' && !N.guests[k]) { const G = R.held[k]; if (!G) delete R.pads[k]; }
  for (const k of Object.keys(R.ready)) if (k !== 'h' && !N.guests[k]) delete R.ready[k];
  for (const k of Object.keys(R.held)) if (now - R.held[k].at > ORAID.padHold) delete R.held[k];
  if ((R.recT -= dt) <= 0) { R.recT = ORAID.recEvery; orFetchRec(R); }
  orListing(game);
  if (R.ph !== 'fight') orSafe(game, w, heroes, dt);
  // (the gate opened: the screen darkens, then the party is in the arena and the boss stands up: orToArena)
  if (R.ph === 'wait' && R.goAt) {
    if (now - R.goAt >= ORAID.fadeOut) { const Z = R.goZ; R.goAt = 0; R.goZ = null; orStartFight(game, w, orHeroes(game, w), Z); }
    return;
  }
  if (R.ph === 'wait' && R.resume) {
    const Z = R.resume, back = heroes.filter(h => Z.names.includes(h.name)).length;
    if (back >= Math.max(1, Z.names.length) || now - Z.at > ORAID.resumeWait) { R.resume = null; R.mergeT = ORAID.mergeEvery; R.goAt = now; R.goZ = Z; }
    return;
  }
  if (R.ph === 'wait') {
    // (a lone host looks for a room with more hunters every few seconds and moves into it, so two never wait apart)
    // (not once a lone hunter's own start is counting down, nor once they chose a level: others still find their room)
    if (n === 1 && !(R.cd > 0) && !R.go && !R.rlPick && (R.mergeT -= dt) <= 0) { R.mergeT = ORAID.mergeEvery; orMerge(game, w); }
    const all = n > 0 && heroes.every(h => R.ready[h.pid]);
    if (R.cd > 0) {
      if (!all || n < ORAID.min) { R.cd = 0; orSay(game, 'Someone is not ready · the countdown stops'); }
      else if ((R.cd -= dt) <= 0) { R.cd = 0; R.goAt = now; }
    } else if (all && n >= ORAID.max) { R.cd = ORAID.count; orSay(game, 'Four hunters ready · the gate opens in 3'); }
    else if (all && n >= ORAID.min && R.go) { R.cd = ORAID.count; orSay(game, n === 1 ? 'Ready alone · the gate opens in 3' : `${n} hunters ready · the gate opens in 3`); }
    R.go = false;
  } else if (R.ph === 'fight') {
    const m = w.orBoss;
    // a fallen host is stood up by a friend holding Enter beside them (net.js gives the guests the same: netReviveTick)
    const p = w.player; if (p && p.dead) { p.label = netName(game.profile); netReviveTick(game, w, p, dt); }
    if (m && (m.dead || m.hp <= 0)) { orWon(game, w, heroes); return; }
    if (heroes.length && heroes.every(h => h.a.dead || h.a.hp <= 0)) { orLost(game, w); return; }
    if (!R.rage && now - R.t0 > ORAID.enrage * orLvX('hp', R.rl) && m) { R.rage = true; m.atk *= 2; m.kitHaste *= 1.5; w.flash = { t: 0, dur: 600, col: '#ff5a5a' }; orSay(game, `${OR_BOSS.name} ENRAGES · double damage`); }
    if ((R.addT -= dt) <= 0 && m) { R.addT = ORAID.adds; orAdds(game, w, m, n); }
  } else if (R.ph === 'won' || R.ph === 'lost') {
    if ((R.backT -= dt) <= 0) orBackToRoom(game, w);
  }
}
// SAFE OUT OF THE FIGHT (2026-12-23, the user: "im at 0 health in raid room and cant do anything": a burn from the fight went on
// after the way back had filled their health, and the waiting room had no way to stand up). Once it is won or lost, and in the
// waiting room: debuffs go, no blow lands (the dealDamage wrapper below), and whoever is down in the room is up again in a moment.
let orBadKeys = null;   // (debuffs.js loads later: its list is read on first use)
function orSafe(game, w, heroes, dt) {
  const R = w.oraid; orBadKeys = orBadKeys || DB_OLD_KEYS.concat(Object.keys(DEBUFFS));
  for (const h of heroes) {
    const a = h.a; if (a.duelLive) continue;
    if (a.status) for (const k of orBadKeys) if (a.status[k]) delete a.status[k];
    if (R.ph !== 'wait' || !(a.dead || a.dying || a.hp <= 0)) { a.orDownT = 0; continue; }
    if ((a.orDownT = (a.orDownT || 0) + dt) < 1200) continue;
    a.orDownT = 0; Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, z: 0, vz: 0, coopDown: 0, invuln: 1500 }); orPlace(w, h, a.x, a.y, true);
  }
}
// everyone in the room: the host and each friend, with their id (pid: 'h' or a guest's gid)
function orHeroes(game, w) {
  const out = [], p = w.player; if (p) out.push({ pid: 'h', a: p, name: netName(game.profile) });
  for (const G of netGuestList(game)) { const a = netGuestActor(w, G.gid); if (a) out.push({ pid: G.gid, a, name: netName(G.prof), G }); }
  return out;
}
function orSay(game, s) { const w = game.world; if (w && w.oraid) { w.oraid.say = { s, at: performance.now(), n: (w.oraid.say ? w.oraid.say.n : 0) + 1 }; } game.toast(s, OR_BOSS.col); }
function orFetchRec(R) { netApi('raidrec?x=' + ORAID.hpX).then(r => { R.rec = r && r.x === ORAID.hpX ? r : null; }).catch(() => {}); }
// how long a room waits before its host may start short of four: 15 s, alone or with two or three (2026-12-24)
// (the user, 2026-12-23: "when solo you can just replay if you want to no need to wait": after a raid fought alone, at once, until
// another hunter drops in)
const orStartAfter = (n, R) => (n === 1 ? (R && R.solo ? 0 : ORAID.solo) : ORAID.wait);
// THE SOLO REPLAY: FIGHT AGAIN (G) on the result of a raid fought alone. The hero goes back through the room (loot picked up, health
// full) with the 3-second count already running; Y there still stops it
const orSoloEnd = game => { const N = game.net, w = game.world; return !!(N && N.role === 'host' && w && w.oraid && w.oraid.n === 1 && !Object.keys(N.guests).length); };
function orAgain(game) { const R = game.world.oraid; if (!R || R.again || !R.solo || (R.ph !== 'won' && R.ph !== 'lost')) return; R.again = true; R.backT = Math.min(R.backT, ORAID.fadeOut); }
function orMerge(game, w) {
  const N = game.net; if (!N || N.orMerging) return; N.orMerging = true;
  netApi(`raidfind?not=${N.room}&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
    N.orMerging = false; const R = w.oraid;
    if (game.net !== N || !R || R.ph !== 'wait' || Object.keys(N.guests).length) return;
    // (only into a room that has waited longer, or has more hunters: two lone hosts never swap into each other's rooms)
    if (r.n < 2 && !(r.room < N.room)) return;
    game.toast('Another raid room has hunters waiting · moving you there', OR_BOSS.col);
    N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {});
    orState(game.profile).last = { room: r.room, at: Date.now() }; game.save();
    setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 400);
  }).catch(() => { N.orMerging = false; });
}
// THE FIGHT: the boss stands up in the court; its health is four times (ORAID.hpX) the solo raid's for each hunter there, so a party of four needs
// four times the blows, shared out: how fast it falls is up to the hunters
function orStartFight(game, w, heroes, Z) {
  const R = w.oraid, P = orPadXY(0), Q = orPadXY(3), x = (P.x + Q.x) / 2, y = (ARENA2.p1[1] - 4) * T + 8;   // (one row lower than before the arena: clear of the raid's bar)
  orToArena(game, w, heroes);   // (another place: the waiting room stays as it was for after)
  const avgHp = heroes.reduce((s, h) => s + (h.a.maxHp || 100), 0) / Math.max(1, heroes.length);
  let hp = 0; for (const h of heroes) hp += raidBossHp(h.a, OR_BOSS) * ORAID.hpX * orLvX('hp', R.rl);
  const m = makeMonster(OR_BOSS.sp, 9, x, y);
  Object.assign(m, { boss: true, oraidBoss: true, heavy: true, aggro: true, label: OR_BOSS.name, h: OR_BOSS.h, scale: OR_BOSS.scale, home: { x, y },
    maxHp: Math.round(hp), atk: avgHp * OR_BOSS.atk * RAID.hit * orLvX('atk', R.rl), def: RAID.def, spd: 46, spell: cardSpell({ sp: OR_BOSS.sp, tier: 9 }) });
  m.hp = m.maxHp; m.ai.cast = 6000; giveKit(m, 'sovereign'); m.label = OR_BOSS.name; m.kitHaste = RAID.haste * orLvX('haste', R.rl);
  if (m.passives) delete m.passives.evade;   // (it never dodges: see THE STEADY BOSS below)
  // (2026-12-23, the user: "when boss explodeds it insta kills me": 6 in 10 bosses rolled the Death Burst passive, combat.js kill,
  // which hits for a share of the BOSS's own health. It never has it)
  if (m.passives) delete m.passives.burst;
  w.actors.push(m); w.orBoss = m; w.raidBoss = m;
  Object.assign(R, { ph: 'fight', t0: performance.now(), dmg: {}, rage: false, addT: ORAID.adds, cd: 0, n: heroes.length, names: Object.fromEntries(heroes.map(h => [h.pid, h.name])) });
  for (const h of heroes) R.dmg[h.pid] = 0;
  if (Z) {   // (carried on: the boss's health as a share of the new party's, the clock and each hunter's damage)
    m.hp = Math.max(1, Math.round(m.maxHp * clamp(Z.frac, 0.01, 1))); R.t0 = performance.now() - (Z.t || 0);
    for (const h of heroes) R.dmg[h.pid] = (Z.dmg && Z.dmg[h.name]) || 0;
    orSay(game, `The fight carries on · ${OR_BOSS.name} at ${Math.round(Z.frac * 100)}%`); orListing(game); return;
  }
  w.flash = { t: 0, dur: 700, col: OR_BOSS.col }; w.shake = 6;
  orSay(game, `THE GATE OPENS · ${OR_BOSS.name}${R.rl > 1 ? ` · level ${R.rl}` : ''} · ${heroes.length} hunter${heroes.length > 1 ? 's' : ''}`);
  orListing(game);
}
function orAdds(game, w, m, n) {
  const sp = 'r032';
  // (at most ORAID.maxAdds alive at once: a wave tops them up, it never piles more on)
  const alive = w.actors.filter(a => a.raidAdd && !a.dead && !a.remove && a.hp > 0).length;
  for (let i = 0; i < Math.min(ORAID.nAdds + Math.floor(n / 2), ORAID.maxAdds - alive); i++) {
    const an = Math.random() * Math.PI * 2, s = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(sp, 8, s.x, s.y);
    Object.assign(a, { aggro: true, raidAdd: true, home: { x: s.x, y: s.y }, maxHp: Math.max(1, Math.round(m.maxHp * ORAID.addHp)), atk: m.atk * 0.4, scale: ORAID.addScale });
    a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s.x, y: s.y, r: 18, t: -i * 80, col: OR_BOSS.col });
  }
}
function orWon(game, w, heroes) {
  const R = w.oraid, ms = Math.round(performance.now() - R.t0), names = heroes.map(h => h.name);
  R.ph = 'won'; R.won = ms; R.backT = ORAID.back; R.solo = orSoloEnd(game);
  for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.dead && a.raidAdd) { a.hp = 0; a.remove = true; }
  // every hunter there: +2 R (ORAID.pay) and the clear time (the friends' in their own save: net.js rewards)
  for (const h of heroes) {
    const dmg = Math.round((R.dmg && R.dmg[h.pid]) || 0);
    if (h.pid === 'h') orPaid(game, { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid });
    else { const G = h.G; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'orwin', v: { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid } }); }
  }
  // (2026-12-23, online stability item 7: a hunter whose signal dropped just before the end fought too: their +2 R waits for them)
  { const M = game.net.mem || {}, now = performance.now(); for (const gid in M) { const Q = M[gid], dmg = Math.round((R.dmg && R.dmg[gid]) || 0); if (!dmg || !Q.rw || now - Q.at > ORAID.padHold) continue; Q.rwSeq = (Q.rwSeq || 0) + 1; Q.rw.push({ n: Q.rwSeq, k: 'orwin', v: { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid } }); } }
  netApi('raidrec', { ms, names, x: ORAID.hpX }).then(r => { R.rec = r; }).catch(() => {});
  w.flash = { t: 0, dur: 900, col: '#ffffff' };
  orSay(game, `${OR_BOSS.name} FALLS in ${orFmt(ms)} · +${orPay(R.rl)} R for every hunter`);
}
function orLost(game, w) {
  const R = w.oraid; R.ph = 'lost'; R.backT = ORAID.back; R.solo = orSoloEnd(game);
  // (a lost fight's damage still counts for the RAID DAMAGE board: each hunter's own save)
  for (const h of orHeroes(game, w)) { const dmg = Math.round((R.dmg && R.dmg[h.pid]) || 0); if (!dmg) continue;
    if (h.pid === 'h') { if (orDmgRec(game, dmg)) game.save(); } else { const G = h.G; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'ordmg', v: { dmg } }); } }
  orSay(game, 'Every hunter is down · the raid is lost · back to the room');
}
// what still lies on the arena's floor when the party goes back: shared out in turn, so nothing is left behind (a potion is not kept)
function orSweep(game, w) {
  const H = orHeroes(game, w), L = (w.drops || []).filter(d => !d.taken && d.kind !== 'potion'); w.drops = []; if (!H.length) return;
  L.forEach((d, i) => { const h = H[i % H.length];
    if (h.pid !== 'h') netShare(game, 'drop', { kind: d.kind, item: d.item }, h.pid); else if (d.kind === 'coin') pickCoin(game); else game.pickup(d); });
}
// back on the pads with the same party: the boss and its claws go, everyone stands up, nobody is ready yet
function orBackToRoom(game, w) {
  const R = w.oraid;
  orSweep(game, w);
  w.actors = w.actors.filter(a => !(a.kind === 'monster' && !a.ally)); w.orBoss = null; w.raidBoss = null;
  w.strikes = (w.strikes || []).filter(s => s.owner && s.owner.kind === 'player');   // (what the boss still had in the air stays behind)
  orToRoom(game, w);
  for (const h of orHeroes(game, w)) {
    const i = R.pads[h.pid] != null ? R.pads[h.pid] : 0, P = orPadXY(i), a = h.a;
    Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, coopDown: 0, invuln: 1500 }); orPlace(w, h, P.x, P.y, true);
  }
  Object.assign(R, { ph: 'wait', ready: {}, cd: 0, won: 0, since: performance.now() });
  // (a lone hunter who may go again at once is not moved to another room for the first moments)
  if (R.solo) R.mergeT = Math.max(R.mergeT || 0, ORAID.soloHold);
  if (R.again) { R.again = false; if (orSoloEnd(game)) { R.ready.h = true; R.cd = ORAID.count; } }
  orListing(game);
}
// a clear in this player's own save
function orPaid(game, v) {
  const pr = game.profile, S = orState(pr);
  pr.rtok = (pr.rtok || 0) + orPay(v.rl); S.clears = (S.clears || 0) + 1; const own = v.x === ORAID.hpX, first = !S.best; if (own && (!S.best || v.ms < S.best)) S.best = v.ms;   // (a clear in the room of a host still on the older game, with the small boss, is no record)
 
  orDmgRec(game, v.dmg);
  const rl = Math.max(1, Math.min(OR_LV.max, v.rl || 1)); S.top = Math.max(S.top || 0, rl);   // (the highest level beaten: raidlevel.js)
  if (typeof bumpStat === 'function') bumpStat('oraids');
  game.toast(`RAID CLEAR${rl > 1 ? ` · LEVEL ${rl}` : ''} · ${orFmt(v.ms)}${own && !first && v.ms <= S.best ? ' · a new personal best!' : ''} · +${orPay(rl)} R (you have ${pr.rtok})`, '#ffd23f');
  if (game.net && game.net.role === 'guest') saveGame(netMine(game)); else game.save();
}

// ---- THE ARENA (2026-12-22, the user: "to much on screen when fighting the raid boss and its better if we get transported to
// another instance this should be the waiting area"; they picked the ash pit, _mockups/raid_update/fight_arenaB.jpg). The gate
// takes the party out of the waiting room into the raid arena: the same floor plan, now the crypt (THE ROOMS' LOOK above),
// with no trader and no pads. A win or a loss brings everyone back to their pads. The host's world stays one world (the room's
// state, the party and the connection carry on): its look, its name and its things change, and the friends' screens build the
// same from the world's tag (T2.ora). In the arena the field's HUD is put away (orCalmHud).
// (2026-12-22: the arena was the court recoloured in ash and teal, orArenaBg, till the crypt picture replaced it)
const OR_ARENA = { name: 'Raid Arena', calm: false, held: null, later: /^New title|Monster Book|[Cc]ontract/ };
const orArena = game => orIn(game) && !!game.world.oraArena;
// a hero the host sets down somewhere new: a friend's own screen lets go of where it had them walking (netlink.js: their next
// report would pull them back), and a drop comes down on a beam of light
function orPlace(w, h, x, y, drop) {
  const a = h.a, q = findOpen(w, x, y);
  Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, state: 'free' }); setAnim(a, 'idle', true);
  if (h.G) { h.G.prj = (h.G.prj || 0) + 1; h.G.pAt = 0; }
  if (drop) { a.z = 120; orBeam(w, q.x, q.y); }
}
// (host) into the arena: each hunter on the start mark under their pad
function orToArena(game, w, heroes) {
  const R = w.oraid;
  if (!w.oraArena) {
    w.orRoom = { bg: w.bg, objects: w.objects, name: w.name };
    w.objects = w.objects.filter(o => o.orPad == null && !o.rtr); w.name = OR_ARENA.name; w.oraArena = true; orLookBg(w, 'arena');
    if (game.net) game.net.wObj = null;   // (a new world tag, so the friends' screens build the arena: net.js netWorldTag)
    orCalmHud(game);
  }
  heroes.forEach((h, k) => { const i = R.pads[h.pid] != null ? R.pads[h.pid] : k % 4, P = orMarkXY(i); orPlace(w, h, P.x, P.y, true); });
  w.orInAt = performance.now();
}
// (host) back to the waiting room as it was
function orToRoom(game, w) {
  if (w.oraArena && w.orRoom) { Object.assign(w, { bg: w.orRoom.bg, objects: w.orRoom.objects, name: w.orRoom.name }); w.orRoom = null; }
  w.oraArena = false; orLookBg(w, 'room'); if (game.net) game.net.wObj = null; w.orInAt = performance.now();
  orCalmLater(game);
}
// THE CALM FIGHT SCREEN: what the field's HUD shows that a boss fight doesn't need is put away in the arena (wrapped once, the
// first time a party goes in, on every screen: host and friends). Kept: the hero's plate, the raid's bar and clock, the party
// panel, the skill bar, the items, the buffs and the hound's button.
const OR_CALM = ['drawQuestTracker', 'drawStoryTracker', 'drawLogFeed', 'drawLogPill', 'drawSeasonPill', 'drawTowerPill', 'drawSetsPill', 'drawCraftPill',
  'drawPartnerPill', 'drawVehicleChip', 'drawReturnPointer', 'drawZoneEventHud', 'drawComboCounter', 'drawDmgTally', 'drawHeroTitle', 'pearlOverHead'];
function orCalmHud(game) {
  if (OR_ARENA.calm) return; OR_ARENA.calm = true; orFadeHook();
  for (const nm of OR_CALM) { const base = window[nm]; if (typeof base !== 'function') continue; window[nm] = function (...a) { if (orArena(window.GAME)) return; return base.apply(this, a); }; }
  // (the little buttons down the sides: Mail, first goals, the waiting chip and the rest. None, and a tap where one was is no click)
  { const base = window.hudPill; if (typeof base === 'function') window.hudPill = function (P, ...a) { if (orArena(window.GAME)) { if (mouse.click && P && mouse.x >= P.x && mouse.x < P.x + P.w && mouse.y >= P.y && mouse.y < P.y + P.h) mouse.click = false; return; } return base.call(this, P, ...a); }; }
  // (the big NEW TITLE! sweep waits in its queue until the room: one already playing goes back to the front of it)
  { const base = window.drawTitleFx; if (typeof base === 'function') window.drawTitleFx = function (g, now) { if (orArena(g)) { if (g.titleFx) { (g.titleQ = g.titleQ || []).unshift(g.titleFx.id); g.titleFx = null; } return; } return base.call(this, g, now); }; }
  // (the boss's own plate over its head: its name and health are on the raid's bar)
  { const base = window.drawNameplate; if (typeof base === 'function') window.drawNameplate = function (a, ...r) { if (a && (a.oraidBoss || a.label === OR_BOSS.name) && orArena(window.GAME)) return; return base.call(this, a, ...r); }; }
  // (a new title, a Monster Book page, a daily contract: their notes wait for the way back to the room)
  const t0 = game.toast; game.toast = function (s, ...r) { if (orArena(game) && typeof s === 'string' && OR_ARENA.later.test(s)) { (OR_ARENA.held = OR_ARENA.held || []).push([s, ...r]); return; } return t0.call(this, s, ...r); };
}
function orCalmLater(game) { const L = OR_ARENA.held; OR_ARENA.held = null; if (L) for (const a of L.slice(-4)) game.toast(...a); }
// (the fade: wrapped once a room is entered, after every file has loaded, so it lies over all the room's draws: the trader's name too)
function orFadeHook() {
  if (OR_ARENA.fade) return; OR_ARENA.fade = true;
  const base = drawNetRevive; drawNetRevive = (g, w, now) => { base(g, w, now); if (w && w.rift && w.rift.oraid) try { orFade(g, w, now); } catch (e) {} };
}
// the screen darkens as the party goes and lightens where it lands (in the world, every frame, under the HUD)
function orFade(game, w, now) {
  const N = game.net, R = w.oraid, fo = ORAID.fadeOut; let out = 0;
  if (N && N.role === 'host' && R) out = R.goAt ? (now - R.goAt) / fo : (R.ph === 'won' || R.ph === 'lost') && R.backT < fo ? 1 - R.backT / fo : 0;
  else if (N && N.or && N.or.tr) { N.orOutAt = N.orOutAt || now; out = now - N.orOutAt > 2500 ? 0 : (now - N.orOutAt) / fo; }
  else if (N) N.orOutAt = 0;
  const inn = w.orInAt ? 1 - (now - w.orInAt) / ORAID.fadeIn : 0, k = clamp(Math.max(out, inn), 0, 1); if (!(k > 0)) return;
  ctx.fillStyle = `rgba(6,10,12,${k.toFixed(3)})`; ctx.fillRect(-600, -600, w.map.w * T + 1200, w.map.h * T + 1200);
}

// ---- WHAT EVERY SCREEN DRAWS FROM: the host's own state, or the copy in each snapshot (S.or)
function orView(game) {
  if (!game) return null; const w = game.world, N = game.net;
  if (N && N.role === 'host' && w && w.oraid) {
    const R = w.oraid, hs = orHeroes(game, w), now = performance.now(), m = w.orBoss;
    return { ph: R.ph, rl: R.rl || 1, n: hs.length, pg: Object.fromEntries(hs.map(h => [h.pid, h.G ? (now - (h.G.lastIn || now) > ORAID.quiet ? -1 : (h.G.inp && h.G.inp.pg) || 0) : orLineOk() ? Math.round(N.rtt || 0) : -1])), ready: R.ready, pads: R.pads, names: Object.fromEntries(hs.map(h => [h.pid, h.name])), lv: Object.fromEntries(hs.map(h => [h.pid, h.a.lv || 1])),
      hp: Object.fromEntries(hs.map(h => [h.pid, [Math.max(0, Math.round(h.a.hp)), h.a.maxHp, h.a.dead ? 1 : 0]])), dmg: R.dmg,
      rg: Object.fromEntries(hs.map(h => [h.pid, typeof pearlRg === 'function' ? pearlRg(h.pid === 'h' ? game.profile : h.G && h.G.prof) : 0]).filter(q => q[1])),
      t: R.ph === 'fight' ? now - R.t0 : R.ph === 'won' ? R.won : now - R.since, bh: m ? [Math.max(0, Math.round(m.hp)), m.maxHp] : null, sh: typeof orshView === 'function' ? orshView(m) : null, cd: R.cd, rec: R.rec, won: R.won, me: 'h',
      may: R.ph === 'wait' && hs.length >= ORAID.min && hs.length < ORAID.max && now - R.since >= orStartAfter(hs.length, R), wait: Math.max(0, orStartAfter(hs.length, R) - (now - R.since)), say: R.say, rage: R.rage, tr: R.goAt || ((R.ph === 'won' || R.ph === 'lost') && R.backT < ORAID.fadeOut) ? 1 : 0, resume: R.resume ? Math.max(0, ORAID.resumeWait - (now - R.resume.at)) : 0,
      again: (R.ph === 'won' || R.ph === 'lost') && R.solo && !R.again && ORAID.back - R.backT > 500 ? 1 : 0 };
  }
  if (N && N.role === 'guest' && N.or) return Object.assign({}, N.or, { me: N.gid, pg: orMyPings(N), t: N.or.t + (performance.now() - (N.orAt || performance.now())) * (N.or.ph === 'fight' || N.or.ph === 'wait' ? 1 : 0) });
  return null;
}
// (host) the view in every snapshot, so a friend's panel never waits for the boss to come near them
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w);
    try { if (S && !S.away && w.oraid && game.net.oraid) { const V = orView(game); delete V.me; S.or = V; S.orHeir = orHeirOrder(game); } } catch (e) {}
    return S;
  };
}
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const r = base(game, N, s);
    if (r && s && s.or) { N.or = s.or; N.orAt = performance.now(); if (s.orHeir) N.orHeir = s.orHeir; if (s.or.say && (!N.orSaid || s.or.say.n !== N.orSaid)) { if (N.orSaid != null) game.toast(s.or.say.s, OR_BOSS.col); N.orSaid = s.or.say.n; } }
    return r;
  };
}
// the order friends take over the room in if the host goes (orHandOff): the lowest player number first
// (2026-12-23, item 95: the phone that can best run the fight first, in steps, so near equals keep their turn: netlight.js nltCost)
const orHostRank = G => Math.floor((G.hs == null ? 50 : G.hs) / 20);
const orHeirOrder = game => netGuestList(game).slice().sort((a, b) => (a.inp && a.inp.brb ? 1 : 0) - (b.inp && b.inp.brb ? 1 : 0) || orHostRank(a) - orHostRank(b) || a.slot - b.slot).map(G => G.gid);

// ---- JOINING: a friend's hero drops onto a free pad (or the one they had, coming back within a minute)
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const w = game.world, R = w && w.oraid;
    if (!R || !game.net.oraid) return base(game, gid, prof);
    const name = netName(prof); let pad = null;
    for (const [k, H] of Object.entries(R.held)) if (H.name === name) { pad = H.pad; delete R.held[k]; break; }
    const used = new Set(Object.values(R.pads)); if (pad == null || used.has(pad)) pad = [1, 2, 3, 0].find(i => !used.has(i));
    R.pads[gid] = pad == null ? 1 : pad; R.solo = false;
    const toast = game.toast; game.toast = () => {}; try { base(game, gid, prof); } finally { game.toast = toast; }
    orSay(game, `${name} dropped in · ${1 + Object.keys(game.net.guests).length} of 4 hunters${R.rl > 1 ? ` · raid level ${R.rl}` : ''}`);
    orListing(game); orWarm(game);
  };
}
{
  const base = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    const a = base(game, w, G); const R = w && w.oraid; if (!a || !R) return a;
    const i = R.pads[G.gid] != null ? R.pads[G.gid] : 1, P = orPadXY(i), q = findOpen(w, P.x, P.y);
    Object.assign(a, { x: q.x, y: q.y, z: 150, oraid: true, label: netName(G.prof) }); orBeam(w, q.x, q.y);
    return a;
  };
}
// a friend left or lost their connection: their pad is kept a minute for them
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const w = game.world, R = w && w.oraid, G = game.net && game.net.guests[gid];
    if (R && G && R.pads[gid] != null) R.held[gid] = { name: netName(G.prof), pad: R.pads[gid], at: performance.now() };
    if (R) { delete R.ready[gid]; delete R.pads[gid]; }
    const r = base(game, gid); if (R) orListing(game); return r;
  };
}
// READY (Y or the button) and START (the host, once allowed): a friend's press goes to the host as a message
{
  const base = netPlayMsg;
  netPlayMsg = (game, from, m) => {
    if (m && m.t === 'ordy') { const w = game.world, R = w && w.oraid; if (R && R.ph === 'wait') { if (m.on) R.ready[from] = true; else delete R.ready[from]; } return; }
    return base(game, from, m);
  };
}
function orToggleReady(game) {
  const V = orView(game); if (!V || V.ph !== 'wait') return;
  const on = !V.ready[V.me];
  if (game.net.role === 'host') { const R = game.world.oraid; if (on) R.ready.h = true; else delete R.ready.h; }
  else { netPlaySend(game, { t: 'ordy', on: on ? 1 : 0 }); (game.net.or.ready = game.net.or.ready || {})[V.me] = on || undefined; }
}
// the buttons under the room panel (screen space)
const OR_BTN = { ready: { x: VW / 2 - 62, y: 64, w: 124, h: 20 }, start: { x: VW / 2 + 70, y: 64, w: 110, h: 20 }, again: { x: VW / 2 - 66, y: 50, w: 132, h: 20 }, leave: { x: 8, y: VH - 30, w: 84, h: 18 }, leaveA: { x: 8, y: VH - 24, w: 50, h: 14 } };
// (in the arena the LEAVE button is a small one: the calm fight screen)
const orLeaveBtn = game => (orArena(game) ? OR_BTN.leaveA : OR_BTN.leave);
// keys in the room, read before the world takes its own (main.js updateWorldScene; a friend's netGuestFrame)
function orKeys(game) {
  const V = orView(game); if (!V) return;
  const B = OR_BTN;
  if (V.ph === 'wait' && !V.resume) {
    if (hit('KeyY') || clicked(B.ready.x, B.ready.y, B.ready.w, B.ready.h)) { consume('KeyY'); mouse.click = false; orToggleReady(game); }
    if (game.net.role === 'host' && V.may && (hit('KeyG') || clicked(B.start.x, B.start.y, B.start.w, B.start.h))) { consume('KeyG'); mouse.click = false; game.world.oraid.go = true; if (!V.ready.h) game.world.oraid.ready.h = true; }
  }
  if (V.again && (hit('KeyG') || clicked(B.again.x, B.again.y, B.again.w, B.again.h))) { consume('KeyG'); mouse.click = false; orAgain(game); return; }
  const L = orLeaveBtn(game); if (game.net.role === 'host' && clicked(L.x, L.y, L.w, L.h)) { mouse.click = false; orAskLeave(game); }
}
function orAskLeave(game) {
  const go = () => orLeave(game);
  if (typeof zAsk === 'function') zAsk({ title: orArena(game) ? 'LEAVE THE RAID?' : 'LEAVE THE RAID ROOM?', name: 'You go back home', nameCol: '#ffe9a8', lines: ['Another hunter in the room takes it over.'], yes: 'LEAVE', no: 'STAY', col: OR_BOSS.col, onYes: go });
  else go();
}
// EVERY WAY OUT CLOSES THE ROOM (2026-12-23, the user: "leaving and joining back make me join my own room results in freezing"). Only
// LEAVE did: RETURN TO MAIN MENU, HOME and SAVE & EXIT left the room open on the server, so ONLINE RAID a moment later found it,
// joined it as a friend and waited in an empty town for a host who was gone. Now going anywhere else from the room closes it.
function orCloseRoom(game) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !N.oraid) return;
  N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {});
  if (w && w.oraid) { w.actors = w.actors.filter(a => !a.netGid); N.guests = {}; try { orSweep(game, w); } catch (e) {} w.oraid = null; }
  const S = orState(game.profile); S.last = null; orOwnRoom(S, N.room);
  game.net = null;
}
function orLeaveHook(game) {
  if (OR_ARENA.leaveHook) return; OR_ARENA.leaveHook = true;
  for (const k of ['goHub', 'goTown', 'backToTitle', 'goAdventure', 'goTraining', 'goArena']) { const base = game[k]; if (typeof base !== 'function') continue; game[k] = function (...a) { if (orIn(game) && orHost(game)) orCloseRoom(game); return base.apply(this, a); }; }
  // (and any way out not named here: a room its host has not been in for two looks closes)
  let out = 0; setInterval(() => { if (!orHost(game) || orIn(game)) { out = 0; return; } if (++out >= 2) { out = 0; orCloseRoom(game); } }, 1000);
}
function orLeave(game) {
  const N = game.net, w = game.world;
  if (N && N.role === 'host') { N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {}); }
  if (N && N.role === 'guest') { netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); return; }
  if (w) { w.actors = w.actors.filter(a => !a.netGid && !(a.kind === 'monster' && !a.ally)); orSweep(game, w); }   // (alone in the list now: all of it is yours)
  { const S = orState(game.profile); S.last = null; if (N && N.room) orOwnRoom(S, N.room); } game.net = null;
  if (w && game.outside) exitRift(game); game.save();
  game.toast('You left the raid room', '#c9c1a8');
}
// THE ROOM'S WORLD each host frame: rifts.js runs a rift's own tick; this one is the room's
{
  const base = updateRift;
  // (2026-12-23, the user: "droped items arnt able to be picked up in raid": every rift's own tick ends by collecting the drops
  // near the heroes, and this one never did. The host's game does it for everyone: a friend's share goes to them, world.js)
  updateRift = (game, w, dt) => { if (w.rift && w.rift.oraid) { orTick(game, w, dt); if (game.world === w && w.oraid && game.net && game.net.role === 'host') collectDrops(game, w, dt); return; } return base(game, w, dt); };
}
{
  const base = updateWorldScene;
  updateWorldScene = dt => { const g = window.GAME; if (g && orIn(g) && g.net) orKeys(g); return base(dt); };
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { if (orIn(game) && !game.menu) try { orKeys(game); } catch (e) {} return base(game, dt); };
}
// a raid hit counts toward its hunter's damage (a pet, partner or summon's for its owner)
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (world.oraid && world.oraid.ph !== 'fight' && def && def.kind === 'player' && att !== def && !def.duelLive) return false;   // (no blow lands on a hunter once the fight is over: orSafe)
    if (!def || !def.oraidBoss || !world.oraid) return base(world, att, def, opts);
    const before = def.hp, r = base(world, att, def, opts), lost = Math.max(0, before - Math.max(0, def.hp));
    if (lost > 0) { let a = att, k = 0; while (a && a.owner && a.owner !== a && k++ < 4) a = a.owner; const pid = a === world.player ? 'h' : a && a.netGid; if (pid) world.oraid.dmg[pid] = (world.oraid.dmg[pid] || 0) + lost; }
    return r;
  };
}
// THE STEADY BOSS (2026-12-22, the user: "boss doesnt dodge in raid but cant be stun locked it can walk even after being hit
// repeatidly"; BUILD IT). Only the Ashen Behemoth: no Evasion (orStartFight) and no COMBO BREAK dash; a blow flashes and nudges it,
// and it goes on with what it was doing. Freeze still slows it, shock doesn't stop it. The two reels a hunter earns with a PERFECT
// PARRY (its blow reflected, its crusher broken) stay: one short reel each, and more blows don't make it longer.
const OR_STEADY = { nudge: 12, slide: 40 };
const orReeling = b => b.orReel > performance.now();
{
  const base = react;
  react = function (world, att, def, opts) {
    if (!def.oraidBoss || def.hp <= 0 || def.dying) return base.apply(this, arguments);
    if (orReeling(def)) return;
    const dx = def.x - att.x, dy = def.y - att.y, n = Math.hypot(dx, dy) || 1;
    def.vx = dx / n * OR_STEADY.nudge; def.vy = dy / n * OR_STEADY.nudge;
  };
  const brk = bossComboBreak;
  bossComboBreak = function (world, att, def) { if (!def.oraidBoss) return brk.apply(this, arguments); };
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const r = dd.apply(this, arguments);
    // (its own blow met a guard and it reels now: a perfect parry's reward)
    if (att && att.oraidBoss && !att.dead && att.hp > 0 && def && def.state === 'block' && att.state === 'hurt' && !orReeling(att)) { att.orReel = performance.now() + Math.min(2000, att.stun || 0); att.orWas = null; }   // (after it: a fresh start, not the parried swing)
    return r;
  };
  // what stops a foe without a blow (level cards, card forms, STEAM, a level-up's shockwave) sets its state from outside: before its
  // turn it is put back to what it was doing, its swing or cast where it was
  const STOP = { hurt: 1, air: 1, down: 1 }, KEEP = ['state', 'anim', 'loop', 't', 'dash', 'dashing', 'castLen', 'animMul', 'hitLanded'];
  const ua = updateActor;
  updateActor = function (world, b, dt, input) {
    if (!b.oraidBoss || b.dead || b.dying || b.hp <= 0.5) return ua.apply(this, arguments);
    const reel = orReeling(b);
    if (!reel && STOP[b.state]) {
      if (b.orWas) { Object.assign(b, b.orWas.k); for (const id of b.orWas.ids) b.hitIds.add(id); } else { b.state = 'free'; setAnim(b, 'idle', true); }
      b.z = b.vz = b.stun = b.downT = b.juggled = 0; b.bounced = false;
    }
    const v = Math.hypot(b.vx || 0, b.vy || 0); if (v > OR_STEADY.slide) { b.vx *= OR_STEADY.slide / v; b.vy *= OR_STEADY.slide / v; }
    const st = b.status, sh = st.shock || 0; if (sh) st.shock = 0;   // (its time still runs, for the icon and the reactions)
    const r = ua.apply(this, arguments);
    if (sh) { const left = Math.max(sh - dt, st.shock || 0); if (left > 0) st.shock = left; else delete st.shock; }
    if (!STOP[b.state]) { const W = b.orWas = { k: {}, ids: [...b.hitIds] }; for (const k of KEEP) W.k[k] = b[k]; }
    return r;
  };
}
// (the party's size is in the boss's own health, so the party scaling of net.js leaves the boss and its claws alone)
{
  const base = netPartyScale;
  netPartyScale = (att, def, dmg) => (def && (def.oraidBoss || def.raidAdd) && orIn(window.GAME)) || (att && (att.oraidBoss || att.raidAdd) && orIn(window.GAME)) ? dmg : base(att, def, dmg);
}
// in the raid a fallen friend is not stood up by the clock: a friend's hand (Enter), or a Revive Card
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    if (w && w.oraid) for (const G of netGuestList(game)) { const a = netGuestActor(w, G.gid); if (a && (a.dead || a.hp <= 0)) a.coopDown = -1e9; }
    return base(game, w, safe, dt);
  };
}
// a friend's own save: the clear (+2 R)
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net; try { for (const e of list || []) { if (e.n <= N.ack) continue; if (e.k === 'orwin') orPaid(game, e.v); else if (e.k === 'ordmg' && orDmgRec(game, e.v && e.v.dmg)) saveGame(netMine(game)); } } catch (e) { console.warn('raid reward', e); }
    return base(game, w, list);
  };
}
// (friend) the host's room: the court and its pads built here too
{
  const base = netWorldTag;
  netWorldTag = (game, w) => { const T2 = base(game, w); if (w.rift && w.rift.oraid) { T2.or = 1; if (w.oraArena) T2.ora = 1; } return T2; };
}
{
  const base = netGuestWorld;
  netGuestWorld = (game, T2) => {
    // (the room or the arena: no "Following the host into…" note, the screen fades instead)
    const t0 = game.toast; if (T2 && T2.or) game.toast = () => {}; let w; try { w = base(game, T2); } finally { game.toast = t0; }
    if (!w || !T2.or) return w;
    w.rift = { oraid: true }; w.name = 'Raid Room'; w.orInAt = performance.now(); orFadeHook();
    if (T2.ora) { w.oraArena = true; orDress(w, 'arena'); w.name = OR_ARENA.name; orCalmHud(game); return w; }
    orWarm(game); orDress(w, 'room');   // (the arena: no pads, THE ARENA above)
    for (let i = 0; i < 4; i++) { const P = orPadXY(i); w.objects.push({ ground: true, x: P.x, y: P.y, bottom: P.y, orPad: i, draw: (o, now) => orDrawPad(o, now) }); }
    orCalmLater(game); return w;
  };
}
// (friend) a reload with ?raid=1: this tab is a raid hunter
{
  const base = netGuestBoot;
  netGuestBoot = game => { if (netParams().get('raid') === '1') game.oraidGuest = true; return base(game); };
}

// ---- THE SCREEN
// names over every hunter, and READY marks, in the world (main.js draws this with the fallen friends' rings)
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game)) return; const V = orView(game); if (!V) return;
    for (const a of w.actors) {
      if (a.kind !== 'player' || a.remove) continue;
      const pid = a === w.player ? V.me : a.netWho || a.netGid || (a === w.player ? 'h' : null), name = (pid && V.names[pid]) || a.label; if (!name) continue;
      const y = Math.round(a.y + 9), on = V.ph === 'wait' && pid && V.ready[pid];
      const wv = textW(name, 7) + (on ? 14 : 8);
      ctx.fillStyle = 'rgba(16,10,6,0.78)'; rrect(ctx, a.x - wv / 2, y - 6, wv, 11, 3); ctx.fill();
      text(name, a.x - (on ? 3 : 0), y - 0.3, a === w.player ? '#ffe9a8' : '#e8f4ff', 7);
      if (on) text('✓', a.x + wv / 2 - 6, y - 0.3, '#8fffd0', 7);
    }
  };
}
function orPanel(x, y, w, h, col) {
  ctx.fillStyle = 'rgba(22,14,8,0.86)'; rrect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = hexA(col || OR_BOSS.col, 0.7); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 6); ctx.stroke();
}
const orFitName = (s, max) => { s = String(s || ''); if (textW(s, 7) <= max) return s; while (s.length > 1 && textW(s + '…', 7) > max) s = s.slice(0, -1); return s + '…'; };
function orHud(game, w, now) {
  const V = orView(game); if (!V) return;
  const pids = Object.keys(V.names).sort((a, b) => (V.pads[a] ?? 9) - (V.pads[b] ?? 9));
  if (V.ph === 'wait') {
    // the room panel, top centre
    orPanel(VW / 2 - 130, 8, 260, 50);
    goldText(`RAID ROOM · LEVEL ${V.rl || 1}`, VW / 2, 19, 10, { spacing: 1 });
    const allR = V.n > 0 && pids.every(k => V.ready[k]);
    const line = V.resume ? `The fight carries on when the party is back · ${Math.ceil(V.resume / 1000)} s` : V.cd > 0 ? `The gate opens in ${Math.ceil(V.cd / 1000)}` : V.n >= ORAID.max ? (allR ? 'Everyone is ready' : 'Four hunters · press READY') :
      V.may ? (V.n === 1 ? (allR ? 'You may start alone' : 'Alone · ready up to start') : allR ? `The host may start with ${V.n}` : `${V.n} hunters · ready up to start`) :
      `Waiting for hunters · ${V.n} of 4${V.n >= ORAID.min ? ` · ${V.n === 1 ? 'start alone' : `start with ${V.n}`} in ${Math.ceil(V.wait / 1000)} s` : ''}`;
    text(line, VW / 2, 34, V.cd > 0 ? '#ffd23f' : '#ffffff', 8);
    const R = V.rec, mine = orState(game.profile).best;
    text(`Week's record ${R && R.wbest ? orFmt(R.wbest.ms) : '—'}  ·  Your best ${mine ? orFmt(mine) : '—'}`, VW / 2, 47, '#c9c1a8', 7);
    // the hunters, right
    orPanel(VW - 140, 92, 132, 18 + pids.length * 22);
    text('HUNTERS', VW - 74, 102, '#ffe9a8', 7.5);
    // (the signal mark stands before the name, as in the fight's DAMAGE panel)
    pids.forEach((k, i) => { const y = 117 + i * 22, on = V.ready[k]; orPingMark(VW - 133, y - 3.5, V.pg && V.pg[k]); if (V.rg && V.rg[k] && typeof pearlName === 'function') pearlName(V.names[k], VW - 120, y, 7.5, V.rg[k], 'left'); else text(V.names[k], VW - 120, y, k === V.me ? '#ffe9a8' : '#ffffff', 7.5, 'left'); text(`Lv ${V.lv ? V.lv[k] || 1 : 1}`, VW - 120, y + (V.rg && V.rg[k] ? 11 : 9), '#c9c1a8', 7, 'left'); text(on ? 'READY' : 'not ready', VW - 14, y + 4, on ? '#8fffd0' : '#c9c1a8', 7, 'right'); });
    // the buttons
    const me = V.ready[V.me];
    if (!V.resume) popupButton({ ...OR_BTN.ready, label: me ? '✓ READY  [Y]' : 'READY  [Y]', primary: !me, col: me ? '#8fffd0' : OR_BOSS.col }, now);
    if (V.may && game.net.role === 'host') popupButton({ ...OR_BTN.start, label: V.n === 1 ? 'START ALONE  [G]' : `START WITH ${V.n}  [G]`, primary: true, col: '#ffd23f' }, now);
  } else {
    // the boss bar and the clock, top centre
    const bh = V.bh, k = bh ? Math.max(0, bh[0] / Math.max(1, bh[1])) : V.ph === 'won' ? 0 : 1;
    // (2026-12-23, the user: "boss health takes up alot of the screen and should also add his shiled below health": was 300 x 36, now
    // 200 x 32 with the shield's line under the health, orshield.js. On a phone it starts right of the menu buttons, which sat on it)
    const BW = 200, bx = typeof TOUCH !== 'undefined' && TOUCH.on ? 258 : VW / 2 - BW / 2, bi = BW - 14, sh = V.sh;
    orPanel(bx, 5, BW, 32, V.rage ? '#ff5a5a' : OR_BOSS.col);
    const clock = V.ph === 'won' ? `CLEAR ${orFmt(V.won)}` : V.ph === 'lost' ? 'LOST' : orFmt(V.t);
    text(clock, bx + BW - 7, 12.5, V.ph === 'won' ? '#ffd23f' : '#ffffff', 8, 'right');
    // (the name, below half the DEBUFFS tag, and the clock share one line; a phone draws small text larger, so the longest pair that fits)
    const cw = textW(clock, 8), LV = V.rl > 1 ? ` LV ${V.rl}` : '', nm = OR_BOSS.name.toUpperCase() + LV, short = nm.replace('THE ', ''), tag = sh && sh[3] && V.ph === 'fight';
    const fit = (tag ? [[nm, 'DEBUFFS ×2'], [short, 'DEBUFFS ×2'], [short, 'DEBUFF ×2'], ['BEHEMOTH' + LV, 'DEBUFFS ×2'], ['BEHEMOTH' + LV, '×2']] : [[nm, ''], [short, '']]).find(q => textW(q[0], 7) + (q[1] ? textW(q[1], 7) + 6 : 0) + cw + 6 <= bi) || ['BEHEMOTH' + LV, tag ? '×2' : ''];
    text(fit[0], bx + 7, 12.5, OR_BOSS.col, 7, 'left');
    if (fit[1]) text(fit[1], bx + BW - 13 - cw, 12.5, '#ff9a8a', 7, 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx + 7, 18, bi, 8);
    ctx.fillStyle = V.rage ? '#ff5a5a' : OR_BOSS.col; ctx.fillRect(bx + 7, 18, Math.round(bi * k), 8);
    text(bh ? `${bh[0].toLocaleString('en-US')} / ${bh[1].toLocaleString('en-US')}` : '', bx + BW / 2, 22.3, '#ffffff', 7);
    // (the shield: bright while it stands; below half health a broken one fills dimly until it is whole again)
    ctx.fillStyle = '#16303a'; ctx.fillRect(bx + 7, 28, bi, 4);
    if (sh && V.ph === 'fight') {
      const up = sh[0] > 0, q = Math.round(bi * clamp(up ? sh[0] / Math.max(1, sh[1]) : sh[2], 0, 1));
      if (q > 0) { ctx.fillStyle = up ? '#bff4ff' : '#4a7f90'; ctx.fillRect(bx + 7, 28, q, 4); if (up) { ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + 7, 28, q, 1); } }
    }
    // the party: health and damage dealt, right. (2026-12-22, the user: "party damage should be smaller and vertical less its
    // taking on the screen"; they picked A, _mockups/raid_update/party_dmg_A.jpg) One 12 px row a hunter: the name, the damage
    // shortened and its share, the health a 2 px line under it; up under the boss bar's right end (the arena has no Mail pill
    // or daily line there). It was 142 x 96 with four hunters; now 116 x 64.
    const tot = pids.reduce((s, q) => s + ((V.dmg && V.dmg[q]) || 0), 0) || 1, PW = 116, px0 = VW - PW - 6, py0 = 46, rh = 12;
    const kd = d => (d >= 1e6 ? (d / 1e6).toFixed(1) + 'm' : d >= 1000 ? (d / 1000).toFixed(1) + 'k' : String(Math.round(d)));
    orPanel(px0, py0, PW, 16 + pids.length * rh);
    text('DAMAGE', px0 + PW / 2, py0 + 7.5, '#ffe9a8', 7);
    pids.forEach((q, i) => {
      const y = py0 + 14 + i * rh, H = (V.hp && V.hp[q]) || [0, 1, 1], down = H[2], d = (V.dmg && V.dmg[q]) || 0;
      const rt = down ? 'DOWN' : `${kd(d)} · ${Math.round(d / tot * 100)}%`, pearl = V.rg && V.rg[q] && typeof pearlName === 'function';
      orPingMark(px0 + 5, y + 0.5, V.pg && V.pg[q]);
      const nm = orFitName(V.names[q], PW - 21 - textW(rt, 7) - 5 - (pearl ? 11 : 0));   // (a long name is cut with … so it never runs into the numbers)
      if (pearl) pearlName(nm, px0 + 16, y + 4, 7, V.rg[q], 'left');   // (a regressed hero's pearl name, pearl.js)
      else text(nm, px0 + 16, y + 4, q === V.me ? '#ffe9a8' : '#ffffff', 7, 'left');
      text(rt, px0 + PW - 5, y + 4, down ? '#ff9a8a' : '#ffd23f', 7, 'right');
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px0 + 5, y + 8.5, PW - 10, 2);
      ctx.fillStyle = down ? '#7a3a3a' : '#7be38a'; ctx.fillRect(px0 + 5, y + 8.5, Math.round((PW - 10) * Math.max(0, H[0] / Math.max(1, H[1]))), 2);
    });
    if (V.again) popupButton({ ...OR_BTN.again, label: 'FIGHT AGAIN  [G]', primary: true, col: '#ffd23f' }, now);
    const me = V.hp && V.hp[V.me]; if (me && me[2] && V.ph === 'fight') text('You are down · a friend can hold Enter beside you', VW / 2, 120, '#ff9a8a', 9);
  }
  orNetBanner(game, V.ph === 'wait' ? 90 : 42);
  if (game.net.role === 'host') popupButton({ ...orLeaveBtn(game), label: 'LEAVE' }, now);
  else text(orArena(game) ? 'Esc: leave the raid' : 'Esc: leave the room', 50, VH - 21, '#c9c1a8', 7);
}
{
  const hb = netHostHud; netHostHud = (game, w, now) => orIn(game) ? orHud(game, w, now) : hb(game, w, now);
  const gb = netGuestHud; netGuestHud = (game, w, now) => orIn(game) ? orHud(game, w, now) : gb(game, w, now);
}
// (the room is a rift to the game, so no rift clock: its own HUD is above)
// (the day clock and its event banner sit where the room's own panel goes: the room is outside the day's time)
{ const base = drawClock; drawClock = (...a) => (orIn(window.GAME) ? undefined : base(...a)); }
{ const base = drawRiftOverlay; drawRiftOverlay = (w, now) => (w.rift && w.rift.oraid ? undefined : base(w, now)); }
MAIN_MENU_UPDATE.orfind = (g, m, d) => updateOrFind(g, m, d);
MAIN_MENU_DRAW.orfind = (g, m, n) => drawOrFind(g, m, n);
// ---- THE HUB: ONLINE CO-OP is now ONLINE RAID (the user: "Remove it completely")
{
  const o = HUB_OPTS.find(x => x.id === 'online'); if (o) Object.assign(o, { title: 'ONLINE RAID', sub: 'Four hunters race one boss · strangers drop in to fill your room', icon: '⚔', col: OR_BOSS.col });
  const base = hubChoose;
  hubChoose = (game, id) => { if (id === 'online') { game.openMenu(orFindMenu()); return; } return base(game, id); };
}
// (the room has its own panels where the day's event line and the co-op party quests would go: neither runs in a raid room)
{ const base = gevHud; gevHud = (game, now) => (orIn(game) ? undefined : base(game, now)); }
{ const base = drawNetPq; drawNetPq = (game, w, now) => (orIn(game) ? undefined : base(game, w, now)); }
// (2026-12-23, the user: "remove the raid name box from the left and also no need to show quest in this room so remove the quest from
// the right along with the holy goddess wording pill": no quest lines anywhere in the raid; the waiting pill, waitchip.js, is drawn
// with them. The THIS RAID box is gone from orHud)
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => (orIn(game) ? undefined : base(game, now)); }
{ const base = drawStoryTracker; drawStoryTracker = (game, w, now, ...a) => (orIn(game) ? undefined : base(game, w, now, ...a)); }
// (the boss's health is on the raid's own bar, with the clock: not twice)
{ const base = drawBossBar; drawBossBar = (game, w, now) => (orIn(game) ? undefined : base(game, w, now)); }

// ---- WHEN THE HOST GOES (net stability): the next hunter in line takes the room over under the same code (the server's
// /net/raidtake), the others rejoin it as the same players, and a fight in progress carries on where it was
// (a friend) the room gone, or the host silent for ORAID.take: the hand-off starts
{
  const base = netGuestRoomGone;
  netGuestRoomGone = (game, N, code) => { if (game.oraidGuest && code !== 410) { orHandOff(game, N); return; } return base(game, N, code); };
}
// (2026-12-23, ONLINE_STABILITY_LIST.md items 6, 9 and 20; BUILD IT: first batch)
// WHOSE SIGNAL IS IT? The server answers every second or so (netlink.js netPing), so a hunter hearing nothing from anyone has lost
// their own signal: the screen says RECONNECTING with the time their place is kept, and nobody takes a room over. Only with the
// server answering and the host silent is it the host: then the room passes on, after 6 s, or 25 s for one who only stepped away.
const orLineOk = () => performance.now() - NETR.okAt < ORAID.line;
function orHandOff(game, N) {
  if (N.orHand || N.lost) return;
  N.orHand = { at: performance.now(), findT: 0, busy: false, tried: 0 }; netNote('host gone');
  game.toast(N.snap && N.snap.bh ? 'A faster game leads the raid from here · a moment' : 'The host is gone · the room passes to the next hunter', OR_BOSS.col);
}
// when the host was last known to be there: their last picture, or the moment this hunter's own signal came back
// (giveAt: a host who put the game away in a fight has handed the room on: nethand.js)
const orHostHeard = N => N.giveAt || Math.max(N.orAt || N.orJoinAt || 0, N.orLineAt || 0);
const orTakeAfter = N => (N.giveAt ? ORAID.takeGive : !N.orAt ? ORAID.hear : N.snap && N.snap.brb ? ORAID.takeBrb : ORAID.take);
function orGuestWatch(game, dt) {
  const N = game.net; if (!N || N.role !== 'guest' || !game.oraidGuest || N.lost) return;
  const now = performance.now();
  // (joined, and never a word from its host: this hunter takes the room over, or after a while looks for another: orAnew)
  if (!N.orJoinAt) N.orJoinAt = now;
  // (nothing heard for a second: the server is asked, so a quiet host and a lost signal are told apart, on an older server too)
  if (now - NETR.okAt > 1000 && now - (N.orAskAt || 0) > 1000) { N.orAskAt = now; netApi('ping').catch(() => {}); }
  const ok = orLineOk(); if (!ok) N.orOff = N.orOff || now; else if (N.orOff) { N.orOff = 0; N.orLineAt = now; N.orJoinAt = Math.max(N.orJoinAt, now - 1000); }
  if (N.orAt && !N.orHeard) { N.orHeard = true; try { sessionStorage.removeItem('zch_or_try'); } catch (e) {} }
  if (!ok || N.rejoining || NETR.outage) return;
  if (!N.orAt && now - N.orJoinAt > ORAID.hear * 4) { N.orJoinAt = now; if (orAnew(game)) return; }
  if (!N.orHand) { if (now - orHostHeard(N) > orTakeAfter(N)) orHandOff(game, N); return; }
  const H = N.orHand;
  if (N.orAt > H.at && !N.giveAt) { N.orHand = null; netNote('host back'); return; }   // (the host's pictures come again: theirs or the new host's)
  if (H.busy || (H.findT -= dt) > 0) return;
  // (is the room there, and whose is it? A new host's: back in as the same player, once, and their game is given time to start.
  // Nobody's: the next in line takes it, each hunter's turn ORAID.turn after the one before, so one who is gone too is passed over)
  H.findT = 1500; H.busy = true;
  netApi(`raidfind?want=${N.room}&q=1&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
    if (!r.back) throw 404;   // (another room's: their own has no host. An older server answers so)
    H.busy = false; if (game.net !== N || N.orHand !== H) return;
    H.free = 0; if (r.loading) H.wait = true;
    // (taken, and this hunter had asked for it: perhaps the yes got lost, so asked once more; a no means it is somebody else's)
    if (r.loading && H.tk && H.own !== r.gen) { H.own = r.gen; orTake(game, N, H); return; }
    if (!r.gen || r.gen !== N.gen) { if (!N.rejoining) { N.rejoining = true; N.holdAt = 0; netRejoin(game, N); } }
  }).catch(e => {
    H.busy = false; if (game.net !== N || N.orHand !== H || e !== 404) return;
    H.wait = false; const t = performance.now(); H.free = H.free || t;
    const order = N.orHeir || [], i = order.indexOf(N.gid);
    if (t - H.free >= (i < 0 ? order.length : i) * ORAID.turn) orTake(game, N, H);
  });
}
// (the host) another hunter runs this room now, as this game was silent too long (a call, another app, a lost signal): what was won
// here is saved, and the hunter goes back into the same fight as a friend. The two games used to fight over the room.
function orTaken(game, N) {
  const S = orState(game.profile), room = N.room; N.orLeaving = true; game.save();
  game.toast(N.bestTo ? 'A faster game leads the raid now · going back in' : 'You were away · another hunter leads the raid now · going back in', OR_BOSS.col);
  let left = 8;
  const go = () => {
    if (game.net !== N) return;
    netApi(`raidfind?want=${room}&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
      if (game.net !== N) return;
      S.last = { room, at: Date.now() }; S.own = orOwnList(S).filter(o => o.room !== room); game.save();
      location.href = zchHref(`index.html?join=${room}&seed=${r.seed}&raid=1`);
    }).catch(e => { if (game.net !== N) return; if (e !== 404 && --left > 0) { setTimeout(go, 1500); return; } netRoomLost(game); });
  };
  go();
}
// (the host) the room is gone for good: home, and a new search, instead of a raid room with nobody in it
{
  const base = netRoomLost;
  netRoomLost = game => {
    if (!orHost(game)) return base(game);
    netNote('room lost'); orCloseRoom(game); game.goHub(); game.toast('The raid room closed · looking for another', OR_BOSS.col); game.openMenu(orFindMenu());
  };
}
// WHAT THE CONNECTION IS DOING, in words, once it has been quiet for a moment (orHud): [the line, seconds left or null, colour]
function orNetLine(game) {
  const N = game.net, now = performance.now(); if (!N) return null;
  const s = (from, all) => Math.max(0, Math.ceil((all - (now - from)) / 1000));
  if (N.taken) return ['Going back into the raid…', null, '#ffd27a'];
  if (NETR.outage) return ['The game server is restarting · waiting for it', s(NETR.outageAt, NETR.hold), '#ffb07a'];
  if (!orLineOk()) {
    const from = NETR.okAt; if (N.role === 'host' && !Object.keys(N.guests).length) return ['Reconnecting…', null, '#ffb07a'];
    return N.role === 'host' ? ['Reconnecting · you lead the raid for', s(from, ORAID.take), '#ffb07a'] : ['Reconnecting · your place is kept for', s(from, NETR.drop), '#ffb07a'];
  }
  if (N.role !== 'guest' || !N.orAt) return null;
  if (N.rejoining) return ['Going back into the room…', null, '#ffd27a'];
  if (N.orHand) return [N.orHand.wait ? 'The next hunter takes over · the raid goes on in a moment' : 'The room passes to the next hunter', null, '#ffd27a'];
  if (N.snap && N.snap.bh) return ['A faster game leads the raid from here · a moment', null, '#ffd27a'];
  if (now - orHostHeard(N) < ORAID.quiet) return null;
  const left = s(orHostHeard(N), orTakeAfter(N));
  return N.snap && N.snap.brb ? ['The host stepped away · waiting', left, '#ffd27a'] : ['The host has a bad signal · waiting', left, '#ffd27a'];
}
function orNetBanner(game, y) {
  const L = orNetLine(game); if (!L) return;
  const s = L[1] == null ? L[0] : `${L[0]} ${L[1]} s`, wv = textW(s, 8) + 20;
  // (a long one moves left, clear of the hunters' list on the right)
  const x = Math.min(VW / 2 - wv / 2, VW - 144 - wv); orPanel(x, y, wv, 18, L[2]); text(s, x + wv / 2, y + 9.3, L[2], 8);
}
// A PING MARK beside each hunter's name: three pixel bars, green, amber or red, a red cross for one not heard from. Each hunter's own
// trip to the game server and back
const OR_PING = { ok: 130, mid: 260 };
const orMyPings = N => { const p = Object.assign({}, N.or.pg), now = performance.now(); p[N.gid] = orLineOk() ? Math.round(N.rtt || 0) : -1; if (now - (N.orAt || now) > ORAID.quiet) p.h = -1; return p; };
function orPingMark(x, y, ms) {
  if (!ms) return;
  x = Math.round(x); y = Math.round(y);
  if (ms < 0) { ctx.fillStyle = '#ff6a5a'; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 1 + i, y + 1 + i, 1, 1); ctx.fillRect(x + 5 - i, y + 1 + i, 1, 1); } return; }
  const n = ms <= OR_PING.ok ? 3 : ms <= OR_PING.mid ? 2 : 1, col = n === 3 ? '#7be38a' : n === 2 ? '#ffd23f' : '#ff6a5a';
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i < n ? col : 'rgba(200,190,170,0.35)'; ctx.fillRect(x + i * 3, y + 4 - i * 2, 2, 2 + i * 2); }
}
// start the search again from the hub, after a reload (?raidgo=1). At most three times in a row, then the title says why
function orAnew(game) {
  let n = 0; try { n = +sessionStorage.getItem('zch_or_try') || 0; if (n >= 3) { sessionStorage.removeItem('zch_or_try'); return false; } sessionStorage.setItem('zch_or_try', String(n + 1)); } catch (e) { return false; }
  const N = game.net; if (N && N.role === 'guest') { N.lost = 1; netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); }
  location.replace(zchHref('index.html?raidgo=1')); return true;
}
// (net.js: the join was refused: the room closed or filled up on the way in. A game of another version is told so, as before)
const orJoinFailed = (game, e) => netParams().get('raid') === '1' && e !== 426 && orAnew(game);
function orAnewBoot(game) {
  if (netParams().get('raidgo') !== '1' || game.orAnewed) return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.orAnewed = true; try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}
  const pr = game.saved || loadGame(); if (!pr) return false;
  game.profile = pr; game.closeMenu(); game.goHub(); game.openMenu(orFindMenu()); return true;
}
// (tk: asked again with the same mark when the answer got lost on the way, the server says yes again: before, the room then stood
// 30 s with nobody loading it)
function orTake(game, N, H) {
  H.busy = true; H.tried = performance.now(); H.tk = H.tk || netRnd();
  const mine = netMine(game);
  netApi(`raidtake?room=${N.room}&tk=${H.tk}`, { seed: WORLD_SEED, profile: mine }).then(r => {
    if (game.net !== N) return;
    netNote('taking the room over');
    // (what the new host's game carries on from: the boss's health and the clock as this screen last saw them)
    const V = N.or || {}, rs = { ph: V.ph, rl: V.rl || 1, frac: V.bh ? V.bh[0] / Math.max(1, V.bh[1]) : 1, t: V.t || 0, names: Object.entries(V.names || {}).filter(e => e[0] !== 'h').map(e => e[1]), dmg: {}, hk: r.hk };
    for (const [k, nm] of Object.entries(V.names || {})) rs.dmg[nm] = (V.dmg && V.dmg[k]) || 0;
    if (typeof nhBeforeTake === 'function') nhBeforeTake(game, N, rs);   // (the whole fight, and this hunter's own rewards: nethand.js)
    try { sessionStorage.setItem('zch_oraid_resume', JSON.stringify(rs)); } catch (e) {}
    saveGame(netMine(game)); N.lost = 1;
    location.href = zchHref(`index.html?oraidown=${r.room}&seed=${WORLD_SEED}`);
  }).catch(e => {
    netNote('take-over not answered', String(e && e.message || e));
    if (e !== 409 && e !== 503 && (H.again = (H.again || 0) + 1) <= 4) { setTimeout(() => { if (game.net === N && N.orHand === H) orTake(game, N, H); else H.busy = false; }, 400); return; }
    H.busy = false; H.free = 0;   // (someone was quicker, or the host is back: looked at again in a moment)
  });
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { try { orGuestWatch(game, dt); } catch (e) { console.warn('raid hand-off', e); } return base(game, dt); };
}
// (2026-12-23: while that game is still loading it already tells the server it is there, every 2 s, so a slow phone is not passed over
// and one that failed is missed within seconds)
if (new URLSearchParams(location.search).get('oraidown')) {
  const room = new URLSearchParams(location.search).get('oraidown'); let left = 45;
  try { const rs = JSON.parse(sessionStorage.getItem('zch_oraid_resume') || 'null'); if (rs && rs.hk) NET_KEYS[room] = rs.hk; } catch (e) {}
  const iv = setInterval(() => { if (!NET_KEYS[room] || (window.GAME && GAME.net) || --left < 0) { clearInterval(iv); return; } netApi('hello?room=' + room).catch(() => {}); }, 2000);
}
// (the new host) the reload with ?oraidown=CODE: the hunter's own save, the room by its code, the raid room, the fight to carry on
function orTakeBoot(game) {
  const room = netParams().get('oraidown'); if (!room || game.orTook) return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.orTook = true;
  try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}   // (a reload later is an ordinary start)
  let rs = null; try { rs = JSON.parse(sessionStorage.getItem('zch_oraid_resume') || 'null'); sessionStorage.removeItem('zch_oraid_resume'); } catch (e) {}
  const pr = game.saved || loadGame() || newProfile(0); game.profile = JSON.parse(JSON.stringify(pr));
  netDataPaths(); if (rs && rs.hk) NET_KEYS[room] = rs.hk;
  game.net = { role: 'host', room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
  addEventListener('pagehide', () => { const N = game.net; if (N && N.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + N.room))); });
  game.closeMenu(); game.goTown('home'); orEnterRoom(game, rs && rs.ph ? rs : null);
  return true;
}
{
  const base = MAIN_MENU_UPDATE.title;
  MAIN_MENU_UPDATE.title = (g, m, d) => { if (orTakeBoot(g) || orAnewBoot(g)) return; return base(g, m, d); };
}
// ---- THE ASHEN BEHEMOTH'S LOOK (the user picked B on 2026-12-22, _mockups/raid_update/ru_boss_pick.jpg): the Inferno Behemoth
// (001, its third palette) in ash grey and bone, its fire turned cold teal, its eyes ember red, holding the Colossus' (026) great
// spear behind it. Every pixel is the game's own art, recoloured to stepped ramps (no smooth shades); the sheet is built here
// once the two sprites have loaded, the recipe of _mockups/raid_update/boss_mock.js. The boss carries it as its own bank (a.bank,
// world.js), so it moves with the Behemoth's own animations.
const OR_ASH = { bank: null, pad: 16, spearAt: [-6, -14],
  ramps: { main: ['#1c1a1e', '#34303a', '#55505c', '#7d7684', '#aaa2b0', '#d8d0dc'], fire: ['#0a4a4a', '#18a0a0', '#5ae8d8', '#d8fff8'], eye: ['#2a0a0a', '#8a1a1a', '#ff5a3a', '#ffd0a0'], st: ['#1a2a30', '#3a5a64', '#6a9aa4', '#b8e8f0', '#ffffff'] } };
function orAshRecol(data, pick) {
  const R = {}; for (const k in OR_ASH.ramps) R[k] = OR_ASH.ramps[k].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 10) continue;
    const r = p[i], g = p[i + 1], b = p[i + 2], L = (0.3 * r + 0.59 * g + 0.11 * b) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const s = mx ? d / mx : 0;
    const k = pick(h, s, L); if (!k) continue;
    const ramp = R[k], j = Math.max(0, Math.min(ramp.length - 1, Math.floor(L * ramp.length * 1.08)));
    p[i] = ramp[j][0]; p[i + 1] = ramp[j][1]; p[i + 2] = ramp[j][2];
  }
  return data;
}
// (2026-12-23, lag report XPGGX4: a fight's first seconds were its slowest. The sheet used to be made in one go in the frame the boss
// stood up, each of its frames read back from the graphics card. Now it is made a few frames at a time in the waiting room (orWarm),
// on canvases kept in plain memory, so nothing is read back; orAshBank finishes whatever is left if the boss comes sooner)
function orAshStep(n) {   // -> null: the sprites aren't loaded yet · false: more to do · true: done
  if (OR_ASH.bank) return true;
  const B = D.monsters[OR_BOSS.sp], C = D.monsters['026']; if (!B || !C) return null;
  const im = img(B.imgs[Math.min(2, B.imgs.length - 1)]), ic = img(C.imgs[0]);
  if (!im || !ic || !im.complete || !ic.complete || !im.naturalWidth || !ic.naturalWidth) return null;
  const P = OR_ASH.pad, soft = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  let J = OR_ASH.job;
  if (!J) {
    // the spear: the left strip of the Colossus' standing frame (facing down)
    const cs = (C.anims.idle || Object.values(C.anims)[0])[2] || (C.anims.idle || Object.values(C.anims)[0])[0], cr = C.frames[cs[0][0]];
    const [sp, sg] = soft(9, cr[3]);
    sg.drawImage(ic, cr[0], cr[1], 9, cr[3], 0, 0, 9, cr[3]); sg.putImageData(orAshRecol(sg.getImageData(0, 0, 9, cr[3]), (h, s, L) => (L < 0.1 ? null : 'st')), 0, 0);
    // every Behemoth frame, recoloured, with the spear behind it, laid out on one sheet
    const cells = B.frames.map(f => [f[2] + P * 2, f[3] + P * 2]), W = 1024;
    let x = 0, y = 0, rowH = 0; const at = cells.map(([w, h]) => { if (x + w > W) { x = 0; y += rowH; rowH = 0; } const a = [x, y]; x += w; rowH = Math.max(rowH, h); return a; });
    const [sheet, g] = soft(W, y + rowH); g.imageSmoothingEnabled = false;
    J = OR_ASH.job = { sp, at, sheet, g, i: 0 };
  }
  for (const end = Math.min(B.frames.length, J.i + n); J.i < end; J.i++) {
    const f = B.frames[J.i], [cx, cy] = J.at[J.i], [fc, fg] = soft(f[2], f[3]);
    fg.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    fg.putImageData(orAshRecol(fg.getImageData(0, 0, f[2], f[3]), (h, s, L) => (L < 0.1 ? null : s > 0.45 && h < 55 && L > 0.45 ? 'fire' : s > 0.4 && (h < 20 || h > 330) ? 'eye' : 'main')), 0, 0);
    J.g.drawImage(J.sp, cx + P + OR_ASH.spearAt[0], cy + P + OR_ASH.spearAt[1]); J.g.drawImage(fc, cx + P, cy + P);
  }
  if (J.i < B.frames.length) return false;
  // (the finished sheet on an ordinary canvas, which the graphics card keeps)
  const out = document.createElement('canvas'); out.width = J.sheet.width; out.height = J.sheet.height; out.getContext('2d').drawImage(J.sheet, 0, 0);
  const frames = B.frames.map((f, i) => [J.at[i][0], J.at[i][1], f[2] + P * 2, f[3] + P * 2, f[4] - P, f[5] - P]);
  OR_ASH.bank = { canvas: out, frames, anims: B.anims, h: B.h }; OR_ASH.job = null;
  return true;
}
function orAshBank() { return orAshStep(1e9) ? OR_ASH.bank : null; }
// THE FIGHT MADE READY IN THE WAITING ROOM (both screens), one small job per idle moment (perfmemo.js PWARM): the arena's picture, the
// boss's sheet, the minions, the spell sheets and the monsters of every hunter's cards, so none is decoded in the middle of a blow
function orWarm(game) {
  if (typeof pwarmAdd !== 'function') return;
  pwarmAdd('or:arena', () => {
    const im = img(OR_LOOK.arena); if (!im || !im.complete || !im.naturalWidth) return false;
    if (!OR_LOOK.cv.arena) { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); OR_LOOK.cv.arena = c; }
    pwarmGpu(OR_LOOK.cv.arena); return true;
  });
  pwarmAdd('or:ash', () => { const r = orAshStep(4); if (r === null) return false; if (!r) return 'step'; pwarmGpu(OR_ASH.bank.canvas); return true; });
  pwarmImg(D.spellFx); pwarmImg(D.spellcraft);
  const mon = sp => { const M = D.monsters[sp]; if (M && M.imgs) M.imgs.forEach(pwarmImg); }; mon('r032'); mon('026');
  const N = game.net || {}, prs = [game.profile].concat(Object.values(N.guests || {}).map(G => G.prof), N.hostP || []);
  for (const pr of prs) if (pr && Array.isArray(pr.cards)) for (const u of (pr.deck || [])) { const c = pr.cards.find(k => k && k.uid === u); if (c && typeof c.sp === 'string') mon(c.sp); }
}
// (both screens) the boss in the raid wears it: the host's actor, and each friend's copy from the snapshots
function orAshDress(w) {
  if (!w || !w.rift || !w.rift.oraid) return;
  for (const a of w.actors) if (a.kind === 'monster' && !a.bank && a.sp === OR_BOSS.sp && (a.oraidBoss || a.boss || a.label === OR_BOSS.name)) { const b = orAshBank(); if (b) { a.bank = b; a.pal = 0; } }
}
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => { try { orAshDress(w); } catch (e) {} return base(game, w, now); };
}
// (host) a menu open in the raid room (the bag, the Raid Trader) doesn't stop the room: main.js steps the world only with no menu
// up, so the room is stepped here with the host's keys held back (the menu has had them), and the friends never freeze
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    if (game.menu && orIn(game) && w === game.world && game.scene === 'world') {
      const K = [...keys], Pz = [...pressed], mc = mouse.click; keys.clear(); pressed.clear(); mouse.click = false;
      try { updateWorldScene(dt); } catch (e) { console.warn('raid room under a menu', e); }
      finally { for (const k of K) keys.add(k); for (const k of Pz) pressed.add(k); mouse.click = mc; }
    }
    return base(game, w, dt);
  };
}

;
// ==== js/raidtrader.js ====
'use strict';
// THE RAID TRADER (2026-12-22, the user's item 2, with items 7, 8, 12 and 13 that feed into it; mockups _mockups/raid_update/
// ru_2_trader.jpg, ru_7_raid_fight_revive.jpg, ru_12_smith_reforge_kit.jpg, ru_13_key_items_tab.jpg). A merchant in every raid
// room (onlineraid.js) who takes RAID TOKENS (R): each raid boss a hunter helps to fell gives 2 R (pr.rtok; ORAID.pay). The user's prices:
//   SSS+ ASCENSION CARD  12 R  you give it a card (any but a level card) and that card becomes rank SSS+
//   HUNTER'S GRIMOIRE    20 R  the "book upgrade": "truly mix and match cards and use it in any slot": a fusion card may sit on
//                              Q / E / R, and casting it casts every card it is mixed from, together. Fusing copies of one
//                              card stacks it: each copy casts.
//   AUTO PLANTER          8 R  a KEY item: seeds you pick up, and those already in your bag, go into free plots at home
//   MENDING KIT           6 R  a KEY item with 3 uses: the moment a piece of gear breaks it is mended. A Smith reforges it.
//   REVIVE CARD           2 R  raids only: beside a fallen partner, C (or the prompt) brings them straight back at full health
// KEY ITEMS sit in the bag's KEY page (K, or its button): they never sell and never go to the pantry.
const RTR = { npc: '125', name: 'Raid Trader', at: { x: 120, y: 246 }, near: 30, col: '#ffd27a',
  price: { asc: 12, grim: 20, plant: 8, mend: 6, rv: 2 }, mendUses: 3, reforgeG: 600, plantEvery: 1500 };
const rTok = pr => pr.rtok || 0;
const keyItems = pr => pr.keyItems || (pr.keyItems = {});
const grimOn = pr => !!(pr && pr.grimoire);
// the R coin (the Z coin's own pixels with an R: assets/rtoken.png), drawn at any size without smoothing
function drawRTok(cx, cy, s) {
  const im = img('assets/rtoken.png'); if (!im || im.complete === false || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s); ctx.restore();
}
// a round badge with a sign in it, for the rows with no item icon (the Grimoire, the Mending Kit)
function rtrGem(x, y, col, sign) {
  ctx.fillStyle = 'rgba(12,8,5,0.85)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.stroke(); text(sign, x, y + 0.5, col, 8);
}

// ---- THE TRADER IN THE ROOM: drawn on every screen (each hunter shops with their own save), beside the pads
function rtrObject() {
  return { x: RTR.at.x, y: RTR.at.y, bottom: RTR.at.y, rtr: true, draw: (o, now) => {
    const B = D.npcs[RTR.npc]; if (!B) return;
    const seq = B.anims.idle[2] || B.anims.idle[0], e = seq[Math.floor(now / 260) % seq.length];
    drawBankFrameF(B, e, o.x, o.y, { pal: 0 });
  } };
}
{
  const base = orRoomWorld;
  orRoomWorld = () => { const w = base(); w.objects.push(rtrObject()); return w; };
}
{
  const base = netGuestWorld;
  netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.or && !T2.ora) w.objects.push(rtrObject()); return w; };   // (not in the arena: onlineraid.js)
}
const rtrNear = w => { const p = w && w.player; return !!p && !w.oraArena && !p.dead && Math.hypot(p.x - RTR.at.x, p.y - RTR.at.y) < RTR.near; };
// its name over its head, and "Enter: trade" when you stand by it (world space: onlineraid.js draws names here too)
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game) || game.world.oraArena) return;   // (the trader stays in the waiting room)
    const y = RTR.at.y - 40, s = RTR.name, wv = textW(s, 7) + 22;
    ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RTR.at.x - wv / 2, y - 6, wv, 12, 4); ctx.fill();
    drawRTok(RTR.at.x - wv / 2 + 8, y, 9); text(s, RTR.at.x + 5, y + 0.2, RTR.col, 7);
    if (rtrNear(w)) { const t = 'Enter: trade', tw = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RTR.at.x - tw / 2, RTR.at.y + 20, tw, 12, 4); ctx.fill(); text(t, RTR.at.x, RTR.at.y + 26.2, '#ffffff', 7); }
  };
}
// Enter beside it opens the counter (before the room's own keys: onlineraid.js orKeys)
{
  const base = orKeys;
  orKeys = game => {
    const w = game.world;
    if (!game.menu && rtrNear(w) && hit('Enter', 'NumpadEnter')) { consume('Enter'); consume('NumpadEnter'); game.openMenu(rtrMenu()); return; }
    return base(game);
  };
}

// ---- THE COUNTER
function rtrMenu() { return { type: 'rtrader', cur: 0, scroll: 0 }; }
function rtrRows(game) {
  const pr = game.profile, K = keyItems(pr), now = performance.now(), have = rTok(pr), P = RTR.price;
  const row = (id, o) => Object.assign({ id, right: `${P[id]} R`, rightCol: have >= P[id] ? '#ffd23f' : '#8a6a4a' }, o);
  const back = (x, y, col) => { try { drawCardBack(x - 7, y - 10, 14, 20, now, { glow: col, blur: 5 * RES }); } catch (e) {} };
  return [
    row('asc', { draw: (x, y) => back(x, y, 'rgba(255,120,240,0.8)'), name: 'SSS+ Ascension Card', sub: 'Give it any card (not a level card): that card becomes rank SSS+', col: '#ff9af0' }),
    grimOn(pr) ? row('grim', { draw: (x, y) => rtrGem(x, y, '#e0b0ff', '❖'), name: 'Hunter\'s Grimoire · yours', sub: 'Fusion cards fit Q/E/R and cast every card they are mixed from', right: 'OWNED', rightCol: '#8fffb0', col: '#e0b0ff' })
      : row('grim', { draw: (x, y) => rtrGem(x, y, '#e0b0ff', '❖'), name: 'Hunter\'s Grimoire (book upgrade)', sub: 'Fusion cards fit Q/E/R and cast every card they are mixed from', col: '#e0b0ff' }),
    K.planter ? row('plant', { icon: itemIcon('seed_wheat'), name: 'Auto Planter · KEY ITEM · yours', sub: 'Switch it on or off in your bag\'s KEY page (Tab, then K)', right: 'OWNED', rightCol: '#8fffb0', col: '#8fffb0' })
      : row('plant', { icon: itemIcon('seed_wheat'), name: 'Auto Planter · KEY ITEM', sub: 'Seeds you pick up, and those in your bag, go into free plots at home', col: '#8fffb0' }),
    row('rv', { draw: (x, y) => back(x, y, 'rgba(140,255,180,0.8)'), name: `Revive Card  (you have ${pr.rvCards || 0})`, sub: 'Raids only: C beside a fallen partner brings them straight back', col: '#8fffd0' }),
    K.mend ? row('mend', { draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: `Mending Kit · KEY ITEM · ${K.mend.uses}/${RTR.mendUses} uses`, sub: 'Out of uses? A Smith reforges it (REPAIR tab)', right: 'OWNED', rightCol: '#8fffb0', col: '#ffd27a' })
      : row('mend', { draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: 'Mending Kit · KEY ITEM', sub: `Mends gear the moment it breaks · ${RTR.mendUses} uses`, col: '#ffd27a' }),
  ];
}
// (while the counter or the card list is up, what happened is said inside the panel: a toast would cover its top row)
function rtrSay(game, s, col) {
  const m = game.menu; if (m && (m.type === 'rtrader' || m.type === 'rtrasc')) m.say = { s, col: col || '#ffe9a8', at: performance.now() }; else game.toast(s, col);
}
{
  const base = drawToasts;
  drawToasts = (...a) => { const g = window.GAME, m = g && g.menu; if (!m || (m.type !== 'rtrader' && m.type !== 'rtrasc')) return base(...a); const T = g.toasts; g.toasts = []; try { return base(...a); } finally { g.toasts = T; } };
}
function rtrSayDraw(m) {
  const S = m.say; if (!S || performance.now() - S.at > 4000) return;
  const y = PM.y + PM.h - 44, wv = Math.min(PM.w - 40, textW(S.s, 7.5) + 20);
  ctx.fillStyle = 'rgba(12,8,5,0.9)'; rrect(ctx, VW / 2 - wv / 2, y - 7, wv, 14, 4); ctx.fill();
  ctx.strokeStyle = hexA(S.col, 0.7); ctx.lineWidth = 1; rrect(ctx, VW / 2 - wv / 2 + 0.5, y - 6.5, wv - 1, 13, 4); ctx.stroke();
  text(S.s, VW / 2, y + 0.3, S.col, 7.5);
}
function rtrPay(game, id) {
  const pr = game.profile, cost = RTR.price[id];
  if (rTok(pr) < cost) { rtrSay(game, `Not enough Raid tokens: ${cost} R (you have ${rTok(pr)}). A raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R, by its level.`, '#ff9a8a'); return false; }
  pr.rtok = rTok(pr) - cost; return true;
}
function updateRtrader(game, m) {
  const pr = game.profile, rows = rtrRows(game), nav = panelNav(m, rows.length), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r || r.right === 'OWNED') return;
  const K = keyItems(pr);
  if (r.id === 'asc') { if (rTok(pr) < RTR.price.asc) { rtrPay(game, 'asc'); return; } game.openMenu(rtrAscMenu(m)); return; }
  const P = RTR.price[r.id];
  zAsk({ title: `BUY · ${P} R`, name: r.name.replace(/ ·.*$| \(.*$/, ''), nameCol: r.col, lines: [r.sub, `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: RTR.col, onYes: () => {
    if (!rtrPay(game, r.id)) return;
    if (r.id === 'grim') { pr.grimoire = true; rtrSay(game, 'THE HUNTER\'S GRIMOIRE is yours: fusion cards now fit Q / E / R', '#e0b0ff'); }
    else if (r.id === 'plant') { K.planter = { on: true, day: dayNo(), n: 0 }; rtrSay(game, 'AUTO PLANTER is on: seeds go straight into free plots at home', '#8fffb0'); }
    else if (r.id === 'mend') { K.mend = { uses: RTR.mendUses }; rtrSay(game, `MENDING KIT: broken gear is mended at once · ${RTR.mendUses} uses`, '#ffd27a'); }
    else if (r.id === 'rv') { pr.rvCards = (pr.rvCards || 0) + 1; rtrSay(game, `REVIVE CARD bought · you have ${pr.rvCards}`, '#8fffd0'); }
    game.refreshPlayer(); game.save();
  } });
}
function drawRtrader(game, m, now) {
  const pr = game.profile;
  panelMenu(m, { title: 'RAID TRADER', rows: rtrRows(game), info: `Each raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} Raid tokens (R), more at higher levels.`, keys: '↑↓ choose · Enter buy · Esc close' }, now);
  const s = `× ${rTok(pr)}`; text(s, PM.x + PM.w - 18, PM.y + 16, '#ffe9a8', 8.5, 'right'); drawRTok(PM.x + PM.w - 28 - textW(s, 8.5), PM.y + 16, 14);
  rtrSayDraw(m);
}
MAIN_MENU_UPDATE.rtrader = (g, m, d) => updateRtrader(g, m, d);
MAIN_MENU_DRAW.rtrader = (g, m, n) => drawRtrader(g, m, n);
BG_MENU_FULL.add('rtrader');

// ---- THE SSS+ ASCENSION CARD: pick the card that becomes SSS+ (level cards show a level, not a rank: never; SSS+ already: no)
// (2026-12-26, the user: "has to be a better menu ... i have to scroll for my card": a grid of 24 cards, those you use first, chips to
// show only some, a sort, FIND by name (cardsearch.js), the card now and at SSS+ side by side with its numbers, one ASCEND button.
// It stays open afterwards, the new SSS+ card glowing. A fusion ascends with every card inside it: defs.js fuseInside.)
const rtrAscable = c => c && !c.hl && (c.tier || 0) < 9;
const RAS = {
  B: { x: 14, y: 22, w: 612, h: 312 }, col: '#ff9af0',
  now: { x: 32, y: 60, w: 72, h: 100 }, then: { x: 124, y: 60, w: 72, h: 100 }, mid: 114, lines: 196,
  chips: [['all', 'ALL', 34], ['deck', 'MY DECK', 56], ['fusion', 'FUSION', 50], ['ki', 'KI', 28]], chipX: 212, chipY: 52, chipH: 17,
  sort: { x: 392, w: 98 }, find: { x: 494, w: 116 }, sorts: ['rank', 'newest', 'element'],
  grid: { x: 212, y: 75, cw: 49.5, ch: 74, cols: 8, rows: 3 }, btn: { x: 34, y: 300, w: 160, h: 22 }, foot: 306,
};
const RAS_HAS = { all: () => true, deck: (c, pr) => inUse(pr, c) > 0, fusion: c => !!c.fusion, ki: c => isKi(c) };
function rtrAscMenu(back) { return { type: 'rtrasc', cur: 0, scroll: 0, only: 'all', sort: 0, back }; }
// one list per frame's worth of the same choices: the cards you use first, then the sort
function rtrAscList(pr, m = {}) {
  const at = new Map(pr.cards.map((c, i) => [c, i])), k = m.sort || 0, rank = (a, b) => (b.tier || 0) - (a.tier || 0);
  const by = k === 1 ? () => 0 : k === 2 ? (a, b) => String(cardElement(a)).localeCompare(String(cardElement(b))) || rank(a, b) : rank;
  return pr.cards.filter(c => rtrAscable(c) && RAS_HAS[m.only || 'all'](c, pr) && findMatch(cardName(c), m.findQ)).sort((a, b) => inUse(pr, b) - inUse(pr, a) || by(a, b) || at.get(b) - at.get(a));
}
function rtrAscSay(m, s, col) { m.say = { s, col, at: performance.now() }; }
const rtrAscPick = (pr, m, list) => (m.done && pr.cards.includes(m.done.c) ? m.done.c : list[m.cur]);
function rtrAscend(game, m, c) {
  const pr = game.profile;
  if (rTok(pr) < RTR.price.asc) { rtrAscSay(m, `You need ${RTR.price.asc} R (you have ${rTok(pr)}). Win raids for more.`, '#ff9a8a'); return; }
  zAsk({ title: `ASCEND TO SSS+ · ${RTR.price.asc} R`, name: cardName(c), nameCol: '#ffc8f6', lines: [`Rank ${RANKS[c.tier || 0]} becomes SSS+. This can't be undone.`, ...(c.fusion ? ['Every card inside it counts as SSS+ too.'] : []), `You have ${rTok(pr)} R`], yes: 'ASCEND', no: 'NOT NOW', col: RAS.col, onYes: () => {
    if (!pr.cards.includes(c) || !rtrAscable(c) || !rtrPay(game, 'asc')) return;
    const was = JSON.parse(JSON.stringify(c)); c.tier = 9; bumpStat('ascended');
    if (game.world && game.world.player) game.world.rings.push({ x: game.world.player.x, y: game.world.player.y, r: 24, t: 0, col: RAS.col });
    m.done = { c, was, at: performance.now() }; m.say = null; if (typeof cuePlay === 'function') cuePlay([523, 659, 784]);
    game.refreshPlayer(); game.save();
  } });
}
function updateRtrAsc(game, m) {
  if (zAskUpdate(game)) return;   // (the ASCEND? panel is open)
  const pr = game.profile, G = RAS.grid, back = () => game.openMenu(m.back || rtrMenu());
  if (findBarClick(m, m.findRect)) { m.done = null; return; }
  if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { m.done = null; findStart(m); return; }
  if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }   // (Esc clears a search before it goes back)
  findTyping(m);
  if (hit(...KEYS_BACK)) { back(); return; }
  const only = id => { m.only = id; m.cur = 0; m.scroll = 0; m.done = null; }, order = () => { m.sort = ((m.sort || 0) + 1) % RAS.sorts.length; m.cur = 0; m.scroll = 0; m.done = null; };
  let cx = RAS.chipX; for (const [id, , w] of RAS.chips) { if (clicked(cx, RAS.chipY, w, RAS.chipH)) { only(id); return; } cx += w + 3; }
  if (hit('KeyF')) { const i = RAS.chips.findIndex(q => q[0] === m.only); only(RAS.chips[(i + 1) % RAS.chips.length][0]); return; }
  if (hit('KeyO') || clicked(RAS.sort.x, RAS.chipY, RAS.sort.w, RAS.chipH)) { order(); return; }
  const list = rtrAscList(pr, m), n = list.length;
  if (mouse.wheel) { const top = Math.max(0, Math.ceil(n / G.cols) - G.rows); m.scroll = clamp(m.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; m.cur = clamp(m.cur, m.scroll * G.cols, Math.max(0, Math.min(n - 1, (m.scroll + G.rows) * G.cols - 1))); }
  for (let i = 0; i < G.cols * G.rows; i++) {
    const at = m.scroll * G.cols + i; if (at >= n) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 3, G.ch - 3)) { m.cur = at; m.done = null; return; }
  }
  const was = m.cur, k = gridNav(m, n, G.cols); keepVisible(m, G.cols, G.rows); if (m.cur !== was || (m.done && (k.l || k.r || k.u || k.d))) m.done = null;
  const c = rtrAscPick(pr, m, list), B = RAS.btn, press = clicked(B.x, B.y, B.w, B.h);
  if (m.done) { if (press || k.ok) m.done = null; return; }
  if (c && (press || k.ok)) rtrAscend(game, m, c);
}
// what SSS+ gives this card, as short lines: [label, now, at SSS+]
function rtrAscGains(was) {
  const up = Object.assign({}, was, { tier: 9 }), L = [];
  if (was.fusion) L.push(['Power', fusionPower(was), fusionPower(up)]);
  const a = cardSpell(was), b = cardSpell(up);
  if (a && a.stat) L.push([a.sup.label, a.stat, b.stat]); else if (a) L.push(['Power', a.power, b.power]);
  if (a && !(a.sup && a.sup.flat)) L.push(['Cooldown', `${(a.cd / 1000).toFixed(1)}s`, `${(b.cd / 1000).toFixed(1)}s`]);
  const P = cardPassives(was), Q = cardPassives(up); P.slice(0, 2).forEach((p, i) => { const q = Q[i]; if (!q || !PASSIVES[p.id]) return; const f = z => (z.id === 'regen' || z.id === 'mana') && (z.tier || 0) < REGEN_TIER ? 'No regeneration before SSS+' : PASSIVES[z.id].fmt(passiveValue(z.id, z.tier) * (z.mul || 1)); L.push([null, f(p), f(q).replace(/ \(SSS\+.*\)$/, '')]); });
  return L;
}
function rtrAscChip(x, y, w, h, s, on, col) {
  const hov = hovered(x, y, w, h);
  ctx.fillStyle = on ? 'rgba(255,154,240,0.26)' : hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = on ? RAS.col : hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4); ctx.stroke();
  text(s, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : col || '#ffe9a8', 7);
}
function drawRtrAsc(game, m, now) {
  const pr = game.profile, B = RAS.B, G = RAS.grid, list = rtrAscList(pr, m), n = list.length, touch = findTouch();
  for (let y = 0; y < VH; y += 16) for (let x = 0; x < VW; x += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#332215' : '#3d281a'; ctx.fillRect(x, y, 16, 16); }   // (the altar's checker floor)
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('SSS+ ASCENSION', VW / 2, B.y + 18, 13, now);
  const rs = `× ${rTok(pr)}`; text(rs, B.x + B.w - 18, B.y + 18, '#ffe9a8', 8.5, 'right'); drawRTok(B.x + B.w - 28 - textW(rs, 8.5), B.y + 18, 14);
  // left: the card now, and at SSS+
  const c = rtrAscPick(pr, m, list), D = m.done && c === m.done.c ? m.done : null, was = D ? D.was : c, N = RAS.now, T = RAS.then, mid = RAS.mid;
  if (c) {
    const up = Object.assign({}, was, { tier: 9 }), glow = D ? Math.max(0, 1 - (now - D.at) / 1600) : 0;
    text('NOW', N.x + N.w / 2, N.y - 6, '#c9c1a8', 7); text('SSS+', T.x + T.w / 2, T.y - 6, '#ffc8f6', 7);
    ctx.save(); if (D) ctx.globalAlpha = 0.45; drawCardArt(was, N.x, N.y, N.w, N.h, now, { small: true }); ctx.restore();
    ctx.save(); ctx.shadowColor = hexA(RAS.col, 0.55 + 0.45 * glow); ctx.shadowBlur = (6 + 12 * glow) * RES; drawCardArt(up, T.x, T.y, T.w, T.h, now, { small: true }); ctx.restore();
    text('→', mid, N.y + N.h / 2, '#ffe9a8', 12);
    const fit = (s, w, z) => { let L = String(s); while (L.length > 4 && textW(L, z) > w) L = L.slice(0, -2) + '…'; return L; };
    text(fit(cardName(c), 172, 8.5), mid, N.y + N.h + 13, '#fff4e0', 8.5);
    text(D ? 'is rank SSS+ now!' : `Rank ${RANKS[was.tier || 0]} → SSS+${inUse(pr, c) ? ' · in your deck' : ''}`, mid, N.y + N.h + 25, D ? '#ffc8f6' : '#e8d2a0', 7);
    let y = RAS.lines + 4;
    for (const [lab, a, b] of rtrAscGains(was)) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, 30, y - 7, 168, lab ? 14 : 24, 3); ctx.fill();
      if (lab) { text(fit(lab, 70, 7), 36, y + 0.3, '#c9c1a8', 7, 'left'); text(`${a} → ${b}`, 192, y + 0.3, a === b ? '#c9c1a8' : '#b8ffb0', 7.5, 'right'); y += 17; }
      else { text(fit(a, 158, 7), 36, y + 0.3, '#c9c1a8', 7, 'left'); text(fit(`→ ${b}`, 158, 7), 36, y + 10, a === b ? '#c9c1a8' : '#b8ffb0', 7, 'left'); y += 27; }
    }
    if (was.fusion) wrapLines('Cards inside count as SSS+ too', 160, 7).slice(0, 2).forEach((s, i) => text(s, mid, y + 4 + i * 10, '#ffd27a', 7));
    const can = rTok(pr) >= RTR.price.asc;
    popupButton({ ...RAS.btn, label: D ? 'CHOOSE ANOTHER' : `ASCEND · ${RTR.price.asc} R${touch ? '' : '  [Enter]'}`, primary: !D && can, col: RAS.col }, now);
  } else text('No card chosen', mid, 160, '#c9c1a8', 8);
  // right: the chips, the sort, FIND
  let cx = RAS.chipX; for (const [id, lab, w] of RAS.chips) { rtrAscChip(cx, RAS.chipY, w, RAS.chipH, lab, m.only === id); cx += w + 3; }
  rtrAscChip(RAS.sort.x, RAS.chipY, RAS.sort.w, RAS.chipH, `SORT${touch ? '' : ' (O)'}: ${RAS.sorts[m.sort || 0].toUpperCase()}`, false);
  m.findRect = findBar(m, RAS.find.x, RAS.chipY, RAS.find.w, RAS.chipH, now, { count: m.findQ ? n : null, chipW: 44 });
  // the cards
  if (!n) text(m.findQ ? `No card here has "${m.findQ}" in its name` : m.only !== 'all' ? 'No card here can ascend' : 'Every card you hold is SSS+ already, or a level card', G.x + G.cols * G.cw / 2, G.y + 90, '#e8dcc0', 8);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const at = m.scroll * G.cols + i, x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch, w = G.cw - 4.5, h = G.ch - 9; if (at >= n) break;
    const q = list[at]; drawCardArt(q, x, y, w, h, now, { small: true });
    if (inUse(pr, q) > 0) { ctx.fillStyle = 'rgba(12,8,5,0.9)'; rrect(ctx, x + 2, y + h - 5, w - 4, 10, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,122,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, x + 2.4, y + h - 4.6, w - 4.8, 9.2, 3); ctx.stroke(); text('IN DECK', x + w / 2, y + h + 0.4, '#ffd27a', 7); }
    if (at === m.cur && !D) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; rrect(ctx, x - 1.5, y - 1.5, w + 3, h + (inUse(pr, q) > 0 ? 8 : 3), 4); ctx.stroke(); }
  }
  const rowsAll = Math.ceil(n / G.cols);
  if (rowsAll > G.rows) {
    const sx = G.x + G.cols * G.cw, sh = G.rows * G.ch - 8, kh = Math.max(12, sh * G.rows / rowsAll), ky = G.y + (sh - kh) * (m.scroll / (rowsAll - G.rows));
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, sx, G.y, 3, sh, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,233,168,0.7)'; rrect(ctx, sx, ky, 3, kh, 1.5); ctx.fill();
  }
  const say = m.say && performance.now() - m.say.at < 3500 ? m.say : null, gx = G.x + G.cols * G.cw / 2;
  if (say) text(say.s, gx, RAS.foot, say.col, 7.5);
  else if (n) text(`${n} card${n === 1 ? '' : 's'}${rowsAll > G.rows ? touch ? ' · swipe for more' : ' · scroll for more' : ''} · level cards have no rank`, gx, RAS.foot, '#c9c1a8', 7);
  if (!touch) text('arrows / click: choose · F: show · O: sort · /: find · Enter: ascend · Esc: back', VW / 2, B.y + B.h + 10, '#c9c1a8', 7);
}
MAIN_MENU_UPDATE.rtrasc = (g, m, d) => updateRtrAsc(g, m, d);
MAIN_MENU_DRAW.rtrasc = (g, m, n) => drawRtrAsc(g, m, n);
BG_MENU_FULL.add('rtrasc');

// ---- THE HUNTER'S GRIMOIRE: a fusion card on a spell key is a spell made of every card it is mixed from (copies stack: each
// copy is cast), its power theirs added up, its cost a little under theirs together, its wait the longest of them
function grimSpell(c) {
  const parts = fusionSpells(c).filter(Boolean); if (!parts.length) return null;
  const S = Object.assign({}, parts[0]);
  return Object.assign(S, { name: c.name, parts, tier: c.tier, grim: true, power: parts.reduce((s, q) => s + q.power, 0),
    mp: Math.round(parts.reduce((s, q) => s + q.mp, 0) * 0.7), cd: Math.max(...parts.map(q => q.cd)), desc: `Casts ${parts.map(q => q.name).join(' + ')} together` });
}
{
  const base = profileStats;
  profileStats = pr => {
    const st = base(pr);
    if (grimOn(pr) && st && st.spells) st.spells = (pr.spells || []).map((u, i) => { const c = u && pr.cards.find(x => x.uid === u); return c && c.fusion ? grimSpell(c) : st.spells[i]; });
    return st;
  };
}
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost = 1) => {
    if (!sp || !sp.parts) return base(world, a, sp, link, boost);
    let r; sp.parts.forEach((q, i) => { const x = base(world, a, q, link, boost); if (!i) r = x; });
    world.spellName = { str: `GRIMOIRE · ${sp.name}`, col: '#e0b0ff', t: 1600, team: a.team };
    return r;
  };
}
// the Spell Deck's card list for a spell key: fusion cards too, with the Grimoire
{
  const base = pickerList;
  pickerList = (pr, m) => grimOn(pr) && !pickFuse(m) ? tfList(pr, m) : base(pr, m);   // (the FUSION place lists fusion cards only: inventory.js)
}
// (N / Shift+N, the best deck, keeps your spells: a fusion card on a key too)
{
  const base = deckKeep;
  deckKeep = pr => { const out = base(pr); if (grimOn(pr)) for (const u of pr.spells || []) if (u && !out.includes(u) && pr.cards.some(c => c.uid === u)) out.push(u); return out.slice(0, deckMax(pr)); };
}

// ---- THE MENDING KIT: the moment a piece breaks it is mended (a charge used); a Smith reforges an empty or used kit
{
  const base = gearWearOne;
  gearWearOne = (game, g, n) => {
    const K = keyItems(game.profile).mend;
    if (g && K && K.uses > 0 && K.auto !== false && !gearBroken(g) && gearDur(g) - n <= 0) {
      g.dur = gearDurMax(g); K.uses--;
      game.toast(`✦ Mending Kit mended ${g.name} · ${K.uses} use${K.uses === 1 ? '' : 's'} left${K.uses ? '' : ': a Smith can reforge it'}`, '#ffd27a'); game.save(); return;
    }
    return base(game, g, n);
  };
}
{
  const base = repairRows;
  repairRows = game => {
    const rows = base(game), pr = game.profile, K = keyItems(pr).mend; if (!K || K.uses >= RTR.mendUses) return rows;
    const price = (RTR.mendUses - K.uses) * RTR.reforgeG;
    rows.unshift({ reforge: true, icon: null, draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: 'Reforge Mending Kit', sub: `${K.uses}/${RTR.mendUses} uses · back to ${RTR.mendUses}`, right: `${price} G`, price, rightCol: (pr.gold || 0) >= price ? '#ffd23f' : '#8a6a4a' });
    return rows;
  };
}
{
  const base = repairPick;
  repairPick = (game, r) => {
    if (!r || !r.reforge) return base(game, r);
    const pr = game.profile, K = keyItems(pr).mend; if (!K) return;
    if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${r.price} G)`, '#ff8a8a'); return; }
    pr.gold -= r.price; K.uses = RTR.mendUses; game.toast(`Mending Kit reforged · ${RTR.mendUses} uses`, '#ffd27a'); game.save();
  };
}

// CHOOSE WHAT TO MEND (2026-12-24, the user: "dont have an option to select what to repair with the mending repair kit"): Enter on the
// kit (bag, KEY page) lists every worn-down piece, what you wear first, the most worn at the top. Enter asks once, then mends it for
// one use. A switches the kit's own mending at the moment something breaks on or off.
const MEND_AUTO = () => ({ x: PM.x + 18, y: PM.y + PM.h - 26, w: 190, h: 17 });
function mendMenu(back) { return { type: 'mend', cur: 0, scroll: 0, back }; }
function mendRows(pr) {
  const worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean)), part = g => gearDur(g) / Math.max(1, gearDurMax(g));
  return (pr.gear || []).filter(g => g && gearDur(g) < gearDurMax(g)).sort((a, b) => (worn.has(b.uid) - worn.has(a.uid)) || part(a) - part(b)).map(g => {
    const d = Math.max(0, Math.ceil(gearDur(g))), mx = gearDurMax(g), bad = gearBroken(g);
    return { ref: g, icon: g.icon, name: `[${RANKS[g.tier]}] ${g.name}`, col: rankColor(g.tier), sub: worn.has(g.uid) ? 'You wear this' : typeof partnerHolds === 'function' && partnerHolds(pr, g.uid) ? 'Your partner holds this' : 'In your bag', right: bad ? 'BROKEN' : `${d} / ${mx}`, rightCol: bad ? '#ff8a8a' : d < mx * 0.3 ? '#ffb060' : '#8fffb0' };
  });
}
MAIN_MENU_UPDATE.mend = (game, m) => {
  const pr = game.profile, K = keyItems(pr).mend, leave = () => { if (m.back) game.openMenu(m.back); else game.closeMenu(); }; if (!K) { leave(); return; }
  const B = MEND_AUTO();
  if (hit('KeyA') || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; K.auto = K.auto === false; game.save(); return; }
  const rows = mendRows(pr), nav = panelNav(m, rows.length, 0);
  if (nav.back) { consume(...KEYS_BACK); leave(); return; }
  const r = nav.ok && rows[m.cur]; if (!r) return;
  consume(...KEYS_OK);
  if (!(K.uses > 0)) { game.toast(`The Mending Kit is used up: a Smith reforges it for ${RTR.mendUses * RTR.reforgeG} G`, '#ff9a8a'); return; }
  const g = r.ref;
  zAsk({ title: 'MEND THIS PIECE?', name: r.name, nameCol: r.col, lines: [`${r.right} now, good as new after.`, `Takes 1 use: ${K.uses} left, ${K.uses - 1} after.`], yes: 'MEND', no: 'NOT NOW', col: '#ffd27a', onYes: () => {
    if (!(K.uses > 0) || !pr.gear.includes(g)) return;
    const was = gearBroken(g); g.dur = gearDurMax(g); K.uses--; if (was && game.refreshPlayer) game.refreshPlayer();
    if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
    game.toast(`✦ Mended ${g.name} · ${K.uses} use${K.uses === 1 ? '' : 's'} left`, '#ffd27a'); game.save();
  } });
};
MAIN_MENU_DRAW.mend = (game, m, now) => {
  const pr = game.profile, K = keyItems(pr).mend; if (!K) return;
  panelMenu(m, { title: `MENDING KIT · ${K.uses} / ${RTR.mendUses} USES`, rows: mendRows(pr), empty: 'All your gear is as good as new.',
    buttons: [{ ...MEND_AUTO(), label: `Mend what breaks by itself: ${K.auto === false ? 'OFF' : 'ON'} [A]`, col: K.auto === false ? '#c9c1a8' : '#8fffb0' }], keys: '↑↓ choose · Enter mend · A auto · Esc back' }, now);
};

// ---- THE AUTO PLANTER: every so often, while it is on, seeds in the bag (just picked up, or there before) go into free plots at
// home: Hearthvale's, and each outpost home's you own. A free plot is empty soil with nothing growing.
function rtrPlantTick(game, dt) {
  const pr = game.profile, P = pr && keyItems(pr).planter; if (!P || !P.on) return;
  if ((rtrPlantTick.t = (rtrPlantTick.t || 0) - dt) > 0) return; rtrPlantTick.t = RTR.plantEvery;
  const seeds = seedIds(pr); if (!seeds.length) return;
  const farm = farmOf(pr), free = farm.map((F, i) => i).filter(i => !plotLocked(pr, i) && !(farm[i] && farm[i].crop));
  if (!free.length) return;
  if (P.day !== dayNo()) { P.day = dayNo(); P.n = 0; }
  let n = 0;
  for (const id of seeds) while (itemCount(pr, id) > 0 && free.length) {
    const i = free.splice(Math.floor(Math.random() * free.length), 1)[0];
    addItem(pr, id, -1); const F = farm[i] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 };
    if (typeof fertilize === 'function') fertilize(pr, F); n++;
  }
  if (!n) return;
  P.n += n; game.toast(`Auto Planter: ${n} seed${n === 1 ? '' : 's'} planted at home · ${P.n} today`, '#8fffb0'); game.save();
}
{
  const base = updateWorldScene;
  updateWorldScene = dt => { const g = window.GAME; if (g && g.profile) try { rtrPlantTick(g, dt); } catch (e) { console.warn('auto planter', e); } return base(dt); };
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { try { rtrPlantTick(game, dt); } catch (e) {} return base(game, dt); };
}

// ---- THE REVIVE CARD (raids): beside a fallen partner, C uses one: they stand up at full health at once. A friend's card goes
// to the host's game as a message; the host's own works on the spot.
function rtrReviveActor(game, w, a, by) {
  Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, reviveHold: 0, invuln: 1500 }); setAnim(a, 'idle', true);
  w.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#8fffd0' });
  orSay(game, `${a === w.player ? netName(game.profile) : a.label} is back at full health · ${by}'s Revive Card`);
}
function rtrFallenNear(w) {
  const me = w.player; if (!me || me.dead) return null;
  return w.actors.find(a => a !== me && a.kind === 'player' && a.dead && !a.remove && Math.hypot(a.x - me.x, a.y - me.y) < NPARTY.reviveR + 6) || null;
}
function rtrReviveKey(game) {
  const w = game.world, V = orView(game); if (!V || V.ph !== 'fight' || !hit('KeyC')) return;
  const pr = game.profile, a = rtrFallenNear(w); if (!a) return;
  consume('KeyC');
  if (!(pr.rvCards > 0)) { game.toast('No Revive Cards: the Raid Trader sells them for 2 R', '#ff9a8a'); return; }
  pr.rvCards--; game.save();
  if (game.net.role === 'host') rtrReviveActor(game, w, a, netName(pr));
  else netPlaySend(game, { t: 'orrv', who: a.netWho || a.netGid || 'h' });
  game.toast(`Revive Card used · ${pr.rvCards} left`, '#8fffd0');
}
{
  const base = orKeys;
  orKeys = game => { try { rtrReviveKey(game); } catch (e) { console.warn('revive card', e); } return base(game); };
}
{
  const base = netPlayMsg;
  netPlayMsg = (game, from, m) => {
    if (m && m.t === 'orrv') {
      const w = game.world, R = w && w.oraid; if (!R || R.ph !== 'fight') return;
      const a = m.who === 'h' ? w.player : netGuestActor(w, m.who), G = game.net.guests[from];
      if (a && a.dead) rtrReviveActor(game, w, a, G ? netName(G.prof) : 'a friend');
      return;
    }
    return base(game, from, m);
  };
}
// the prompt beside a fallen partner says so
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    const V = orIn(game) && orView(game); if (!V || V.ph !== 'fight') return;
    const a = rtrFallenNear(w), n = game.profile.rvCards || 0; if (!a) return;
    text(n ? `C: Revive Card (${n})` : 'Revive Cards: the Raid Trader', a.x, a.y - 66, n ? '#ffffff' : '#c9c1a8', 7);
  };
}

// ---- THE BAG'S KEY PAGE (K on the bag tab, or its button): what each key item does, the Auto Planter's switch
const RTR_KEYBTN = { x: PAGE_L.x + PAGE_L.w - 58, y: PAGE_L.y + 4, w: 48, h: 13 };
function rtrKeyList(pr) {
  const K = keyItems(pr), L = [];
  if (K.planter) L.push({ id: 'planter', name: 'Auto Planter', col: '#8fffb0', icon: itemIcon('seed_wheat'), line: `${K.planter.on ? 'ON' : 'OFF'} · planted ${K.planter.day === dayNo() ? K.planter.n : 0} seeds today`, desc: 'Seeds you pick up or carry are planted in free plots at home.' });
  if (K.mend) L.push({ id: 'mend', name: 'Mending Kit', col: '#ffd27a', gem: '⚒', line: `${K.mend.uses} / ${RTR.mendUses} uses · Enter: choose what to mend`, desc: `Mends any piece you pick. Auto ${K.mend.auto === false ? 'OFF' : 'ON'}: also gear the moment it breaks. A Smith refills it.` });
  if (grimOn(pr)) L.push({ id: 'grim', name: 'Hunter\'s Grimoire', col: '#e0b0ff', gem: '❖', line: 'Fusion cards fit Q / E / R', desc: 'A fusion card on Q/E/R casts every card in it at once. Fused copies stack.' });
  if (pr.rvCards) L.push({ id: 'rv', name: `Revive Cards × ${pr.rvCards}`, col: '#8fffd0', card: true, line: 'Raids only', desc: 'Beside a fallen partner in a raid, C brings them back at full health.' });
  return L;
}
{
  const base = updateBagTab;
  updateBagTab = (game, m) => {
    const pr = game.profile;
    if (m.tab && m.tab !== 'bag') return base(game, m);   // (2026-12-24, the user: "can see key button in level card menu": the level tab borrows the bag's page)
    if (hit('KeyK') || clicked(RTR_KEYBTN.x, RTR_KEYBTN.y, RTR_KEYBTN.w, RTR_KEYBTN.h)) { m.slotFilter = m.slotFilter === 'key' ? null : 'key'; m.cur = 0; m.scroll = 0; mouse.click = false; return; }
    if (m.slotFilter !== 'key') return base(game, m);
    if (hit('KeyG')) { m.slotFilter = 'goods'; m.cur = 0; return; }
    if (hit('KeyF')) { m.slotFilter = null; m.cur = 0; return; }
    const L = rtrKeyList(pr), k = navInput();
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(Math.max(0, L.length - 1), m.cur + 1);
    let ok = k.ok;
    const top0 = Math.max(0, m.cur - 3);   // (four rows fit: the list moves with the choice)
    L.forEach((e, i) => { if (i >= top0 && i < top0 + 4 && clicked(PAGE_L.x + 14, PAGE_L.y + 34 + (i - top0) * 54, PAGE_L.w - 28, 50)) { if (m.cur === i) ok = true; m.cur = i; } });
    const e = L[m.cur];
    if (ok && e && e.id === 'planter') { const P = keyItems(pr).planter; P.on = !P.on; game.toast(`Auto Planter ${P.on ? 'ON' : 'OFF'}`, '#8fffb0'); game.save(); }
    if (ok && e && e.id === 'mend') { consume(...KEYS_OK); game.openMenu(mendMenu(m)); return; }
    if (ok && e && e.use) e.use(game, e);
  };
}
{
  const base = drawBagPage;
  drawBagPage = (game, m, now) => {
    if (m.tab && m.tab !== 'bag') return base(game, m, now);
    if (m.slotFilter !== 'key') { base(game, m, now); rtrKeyButton(m, now); return; }
    const pr = game.profile, L = rtrKeyList(pr);
    pageHeader('KEY ITEMS', PAGE_L); rtrKeyButton(m, now);
    if (!L.length) { ink('No key items yet.', PAGE_L.x + PAGE_L.w / 2, 150, INK_SOFT, 9, 'center'); ink('The Raid Trader in every raid room sells them.', PAGE_L.x + PAGE_L.w / 2, 166, INK_SOFT, 7.5, 'center'); }
    const top0 = Math.max(0, m.cur - 3); if (L.length > 4) text(`${m.cur + 1} / ${L.length} ↑↓`, PAGE_L.x + 40, PAGE_L.y + 11, '#ffe9a8', 7);
    L.forEach((e, i) => {
      if (i < top0 || i >= top0 + 4) return;
      const x = PAGE_L.x + 14, y = PAGE_L.y + 34 + (i - top0) * 54, w = PAGE_L.w - 28, sel = i === m.cur;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.2)' : 'rgba(0,0,0,0.22)'; rrect(ctx, x, y, w, 50, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, 49, 4); ctx.stroke(); }
      // (e.art: a picture as tall as the row, 2026-12-25, so the golden cards' coins sit inside their frames; its words move right)
      const ix = x + 14, iy = y + 14, tx = e.art ? x + 42 : x + 30, dx = e.art ? x + 42 : x + 8;
      if (e.art) e.art(x + 21, y + 25); else if (e.icon != null) iconCentered('items', e.icon, ix, iy, 17); else if (e.card) { try { drawCardBack(ix - 7, iy - 10, 14, 20, now, { glow: 'rgba(140,255,180,0.8)', blur: 4 * RES }); } catch (er) {} } else rtrGem(ix, iy, e.col, e.gem);
      text(e.name, tx, y + 9, e.col, 8, 'left'); text(e.line, tx, y + 20, '#ffffff', 7, 'left');
      wrap(e.desc, w - 6 - (dx - x), 7).slice(0, 2).forEach((ln, j) => text(ln, dx, y + 32 + j * 9, '#e8e2cf', 7, 'left'));
    });
    ink('Key items never sell, never go to the pantry', PAGE_L.x + PAGE_L.w / 2, PAGE_L.y + PAGE_L.h - 14, INK_SOFT, 7, 'center');
  };
}
function rtrKeyButton(m, now) {
  const B = RTR_KEYBTN, on = m.slotFilter === 'key', hov = hovered(B.x, B.y, B.w, B.h);
  ctx.fillStyle = on ? 'rgba(255,215,120,0.32)' : hov ? 'rgba(255,215,120,0.18)' : 'rgba(0,0,0,0.4)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.7)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text('KEY [K]', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#ffe9a8', 7);
}

;
// ==== js/castlight.js ====
'use strict';
// LIGHTER BIG CASTS (2026-12-23, lag report FJZQE9: in the Raid Arena the phone fell to 5-10 fps with 1000-2000 sparks and 50-90
// effects at once: fusion cards on Q / E / R, the Hunter's Grimoire, cast every card in them together, and each hit throws its own
// sparks). Only pictures are left out, never a blow: the strikes, projectiles and damage are lists of their own.
//   SPARKS    at most CLIGHT.sparks alive; past that the oldest go, which are nearly faded
//   EFFECTS   of your own side's spells and hits, as each one starts: one that is the twin of another (the same picture, place and
//             moment) is left out, and so is any past CLIGHT.fx showing at once. A foe's effects are never touched: they warn you.
const CLIGHT = { sparks: 450, sparksFast: 300, fx: 44, fxFast: 34, fxLow: 26, room: 6, near: 8, ms: 120, mine: new WeakSet(), shown: new WeakSet(), cut: { sparks: 0, twins: 0, over: 0 } };
const clFast = () => typeof SET !== 'undefined' && !!SET.fast;
// a plain picture effect: nothing holds on to it and nothing else is done with it (charges, beams, gates and the like are left be)
const clPlain = f => !!f && (!!f.vfx || !!(f.seq && f.bank) || !!f.puzFall) && !f.held && !f.owner && !f.kbeam && !f.kcharge && !f.ivGates && !f.rgDevour;
// the little ones: hit flashes, sparks, twinkles, falling puzzle pieces
const clSmall = f => !!f.puzFall || (f.vfx ? /hit|spark|twinkle|heart|small|mote|petal/.test(f.vfx) : f.scale < 0.6);
const clSide = (w, a) => !!a && !!w && !!w.player && a.team === w.player.team;
function clTag(w, from) { for (let i = from; i < w.fx.length; i++) if (clPlain(w.fx[i])) CLIGHT.mine.add(w.fx[i]); }
function clTwin(L, f) {
  for (const g of L) if (g !== f && CLIGHT.shown.has(g) && g.dur > 0 && (f.vfx ? g.vfx === f.vfx : g.seq === f.seq) && Math.abs(g.x - f.x) < CLIGHT.near && Math.abs(g.y - f.y) < CLIGHT.near
    && Math.abs(g.t - f.t) < CLIGHT.ms && Math.abs(g.scale - f.scale) < 0.15 && (g.filter || '') === (f.filter || '')) return true;
  return false;
}
{
  const base = castSpell;
  castSpell = (world, a, ...r) => { const n = world && world.fx ? world.fx.length : 0, out = base(world, a, ...r); if (world && world.fx && clSide(world, a)) clTag(world, n); return out; };
}
{
  const base = xfHit;
  xfHit = (world, att, ...r) => { const n = world && world.fx ? world.fx.length : 0, out = base(world, att, ...r); if (world && world.fx && clSide(world, att)) clTag(world, n); return out; };
}
{
  const base = updateEntities;
  updateEntities = (world, dt) => {
    const r = base(world, dt), P = world.particles, max = clFast() ? CLIGHT.sparksFast : CLIGHT.sparks;
    if (P && P.length > max) { CLIGHT.cut.sparks += P.length - max; P.splice(0, P.length - max); }
    const L = world.fx; if (!L || !L.length) return r;
    // (2026-12-27, lag report DKM6AZ: fxlimit.js now marks all your side shows, so the big pictures and the little sparks share the
    // room: a full screen leaves out or ends the little ones first, never a card's own big moment)
    const cap = typeof QL !== 'undefined' && QL.lv >= 3 ? CLIGHT.fxLow : clFast() ? CLIGHT.fxFast : CLIGHT.fx; let on = 0, cut = false;
    for (const f of L) if (CLIGHT.shown.has(f)) on++;
    for (const f of L) {
      if (f.t < 0 || CLIGHT.shown.has(f) || !CLIGHT.mine.has(f)) continue;
      const twin = clTwin(L, f);
      if (!twin && on >= cap && !clSmall(f)) { const old = L.find(g => CLIGHT.shown.has(g) && g.dur > 0 && clSmall(g)); if (old) { old.dur = -1; on--; cut = true; CLIGHT.cut.over++; } }
      if (twin || on >= (clSmall(f) ? cap : cap + CLIGHT.room)) { f.dur = -1; cut = true; CLIGHT.cut[twin ? 'twins' : 'over']++; } else { CLIGHT.shown.add(f); on++; }
    }
    if (cut) compactIn(L, f => f.t < f.dur);
    return r;
  };
}

;
//# sourceMappingURL=zch_42.js.map
