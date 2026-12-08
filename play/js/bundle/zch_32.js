'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_32.js'] = 1;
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
// ONE MAN ARMY (2026-12-07, the user: "lets make it a chance the cards will be above you and when that chance hits the animation of
// the fusion happens and the cards will be flaoting 1 attacks 2nd one shoots 3rd one buffs players attack or defense by how much time
// has passed", then "add higher chance in layer upgrade tree for all layers make it take 1000 to level 1 stat up can get up to 75%
// chance to trigger x4 Fusion 1 MAN ARMY", BUILD IT). Choices the user made: the chance is rolled as you transcend; the buff grows
// with the time spent in the fight; the third card's element picks attack or defence; a fusion card made of two cards gets the
// attack and shoot cards only.
//   * the chance: ARMY.base + ARMY.per for each level of the Layer skill 'army' (layers.js, 1000 Layer XP a level, up to 75%)
//   * it needs a fusion card set; it does not spend it (the x4 Fusion Blade and the Guardian Halo still work that Layer)
//   * the cards the fusion card was made from spiral up out of the hero, meet in a flash over their head, then float there in a row
//     until the Layer ends: card 1 swoops through the nearest foe, card 2 fires its spell's shot, card 3 lifts attack or defence
//   * the fight clock (a.fightMs) runs while you are hitting or being hit (ARMY.calm ms of quiet resets it), Layer or not
// MOVEMENT (then the user: "the movement of the cards look very stiff", BUILD IT): every card is a little body on a soft spring
// (armySpring: position and tilt, a touch under-damped so it overshoots and settles). It trails the hero and leans away from where
// they run; at rest it bobs, sways and tilts on its own rhythm and the row breathes. The attack card winds up, dashes in an arc
// with afterimages, flips through the foe and bounces home; the shooter kicks back with a glint; the buff card turns over now and
// then and hops when the buff grows. The entrance spirals up, quickening, into the flash, then the spring carries the cards out.
const ARMY = { base: 0.10, per: 0.05, cap: 0.75, meet: 760, range: 170,
  atkEvery: 2000, atkK: 0.35, shotEvery: 1500, shotFly: 300, shotK: 0.25,
  buff0: 0.05, buffStep: 0.01, buffEveryMs: 2000, buffMax: 0.30, calm: 8000, sc: 1.1, gap: 12, fan: 0.32 };
const ARMY_MOVE = { k: 110, damp: 0.62, rk: 150, rdamp: 0.68, bob: 3, sway: 1.6, tilt: 0.1, breathe: 0.06, lean: 0.0028, leanMax: 0.32,
  wind: 150, dash: 300, arc: 18, ghost: 170, glint: 220, turn: 760, turnEvery: [3800, 5600], hop: 110 };
// THE RAMP (then the user: "icrease attack rate and speed longer its out", BUILD IT): from the flash to ARMY_RAMP.ms later the
// attack and shoot cards go from the first number of each pair to the second: how often they strike, the wind-up, the dash, the
// shot's flight; their springs stiffen a little (snappier home), the rim brightens and the motes rise faster. Damage per hit is unchanged.
const ARMY_RAMP = { ms: 12000, atkEvery: [2000, 900], shotEvery: [1500, 600], wind: [150, 80], dash: [300, 170], shotFly: [300, 170], k: 0.5 };
const armyRamp = (a, now) => a.army && a.army.flashed ? Math.min(1, Math.max(0, (now - a.army.t0 - ARMY.meet) / ARMY_RAMP.ms)) : 0;
const armyLerp = (P, r) => P[0] + (P[1] - P[0]) * r;
// the third card's element: attack for the fierce ones, defence for the steady ones
const ARMY_ATK_EL = new Set(['fire', 'lightning', 'wind', 'dark', 'poison']);
const ARMY_MELEE = ['dash', 'pillar', 'quake', 'summon'], ARMY_MAGE = ['bolt', 'beam', 'rain', 'nova'];
const armyChance = a => Math.min(ARMY.cap, ARMY.base + ARMY.per * lsk(a, 'army'));
const armyBuff = a => Math.min(ARMY.buffMax, ARMY.buff0 + ARMY.buffStep * Math.floor((a.fightMs || 0) / ARMY.buffEveryMs));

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
  // WHO DOES WHAT, AND WHERE (2026-12-08, the user: "the attack melee fusion card in the middle and mage on the left", BUILD IT):
  // a melee card (its spell a dash, pillar, quake or summon) is the attack card and stands in the middle; a mage card (bolt, beam,
  // rain or nova) is the shooter, on the left; the last card buffs, on the right. With no card of a kind, the next one in line.
  const arch = c => (cardSpell(c) || {}).arch, left = parts.slice();
  const take = kinds => { const j = left.findIndex(c => kinds.includes(arch(c))); return left.splice(j >= 0 ? j : 0, 1)[0]; };
  const atk = take(ARMY_MELEE), shot = take(ARMY_MAGE), buff = left[0];
  const order = buff ? [[shot, 'shot'], [atk, 'atk'], [buff, 'buff']] : [[shot, 'shot'], [atk, 'atk']];
  const now = performance.now(), cy = a.y - (a.z || 0) - 14;
  a.army = { t0: now, shots: [], step: -1, cards: order.map(([card, role], i) => ({ card, role, sp: cardSpell(card), i, wait: 600 + i * 300, mode: 'intro',
    x: a.x, y: cy, vx: 0, vy: 0, rot: 0, vr: 0, spin: 1, ghosts: [], turnAt: now + ARMY.meet + 2400 + i * 900 })) };
  const n = parts.length + 1, P = layerPal(a);
  // THE CUT-IN (then the user: "the fusion transion is with the trigering of one man army", picked "The big x4 finisher", BUILD IT):
  // on your own screen the LAYERED x4 finisher plays first (layerfinisher.js, its words changed), and the cards come out as it fades
  if (typeof layerFinisherStart === 'function' && window.GAME && GAME.world === world && a === world.player) {
    const foe = nearestEnemy(world, a, 230);
    layerFinisherStart(world, a, parts.map(c => ({ el: cardSpell(c).el })), foe, { kanji: '一騎当千', tag: 'ONE MAN ARMY', stamp: `FUSION ×${n}` });
    if (world.finisher) { a.army.t0 = now + LF.end - 250; for (const c of a.army.cards) c.turnAt += LF.end; return; }
  }
  world.spellName = { str: `×${n} FUSION — ONE MAN ARMY`, col: '#ffd23f', t: 2200, team: a.team, big: true };
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
  world.rings.push({ x: a.x, y: cy, r: 14, t: 0, col: P.mote });
}
// where a card rests (then the user: "to high up needs to be behind the halo", "the cards a bit to big"): fanned out behind the
// Layer's halo over the head, the middle card standing up behind it and the side ones lower and leaning out, drawn behind the
// hero (transcendAura's back pass) so the head and the halo stay in front. Each card bobs, sways and tilts on its own rhythm,
// and the fan slowly breathes in and out.
function armyHome(a, i, n, now) {
  const M = ARMY_MOVE, off = i - (n - 1) / 2, ph = i * 2.1, br = 1 + M.breathe * Math.sin(now / 1700), sw = now / (1300 + i * 170) + ph;
  const hy = a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) + 3, cy = hy - 7 + Math.abs(off) * 4;
  return { x: a.x + off * ARMY.gap * br + Math.sin(sw) * M.sway * 0.6, y: cy + Math.sin(now / (820 + i * 130) + ph * 1.3) * M.bob * 0.7, rot: off * ARMY.fan + Math.sin(sw + 0.8) * M.tilt * 0.7 };
}
// one step of the spring, toward (tx, ty) and the tilt trot; s in seconds
function armySpring(c, tx, ty, trot, s, km = 1) {
  const M = ARMY_MOVE, k = M.k * km, d = 2 * Math.sqrt(k) * M.damp, rd = 2 * Math.sqrt(M.rk) * M.rdamp;
  c.vx += (k * (tx - c.x) - d * c.vx) * s; c.vy += (k * (ty - c.y) - d * c.vy) * s; c.x += c.vx * s; c.y += c.vy * s;
  c.vr += (M.rk * (trot - c.rot) - rd * c.vr) * s; c.rot += c.vr * s;
}
// set a card's place by hand (the entrance, the dash), keeping its speed so the spring takes over smoothly afterwards
function armyPlace(c, x, y, rot, s) {
  if (s > 0) { c.vx = (x - c.x) / s; c.vy = (y - c.y) / s; c.vr = (rot - c.rot) / s; }
  c.x = x; c.y = y; c.rot = rot;
}
const armyClamp = (v, m) => Math.max(-m, Math.min(m, v));
function armyEnd(a) { a.army = null; a.armyAtk = 0; a.armyDef = 0; }
// every frame for every player (wrapped round layerSwordsTick, which combat.js calls each frame)
{
  const lt = layerSwordsTick;
  layerSwordsTick = (world, a, dt, ...r) => {
    const out = lt(world, a, dt, ...r);
    try {
      if (a.kind === 'player') {
        const now = performance.now();
        if (a.fightLast && now - a.fightLast < ARMY.calm) a.fightMs = (a.fightMs || 0) + dt; else a.fightMs = 0;
        if (a.army) { if (!(a.transcend > 0) || a.dead || world !== (a.armyWorld || (a.armyWorld = world))) { armyEnd(a); a.armyWorld = null; } else armyTick(world, a, dt, now); }
      }
    } catch (e) { console.warn('one man army', e); armyEnd(a); }
    return out;
  };
}
function armyTick(world, a, dt, now) {
  if (now < a.army.t0) return;   // (the cut-in is still playing)
  const A = a.army, n = A.cards.length, M = ARMY_MOVE, e = now - A.t0, s = Math.min(dt, 50) / 1000;
  const meetY = armyHome(a, 1, 3, now).y - 14, ramp = armyRamp(a, now), km = 1 + ARMY_RAMP.k * ramp;
  if (!A.flashed && e >= ARMY.meet) {   // the fusion: a flash where the cards meet, and the spring throws them out to their places
    A.flashed = true; const P = layerPal(a);
    world.rings.push({ x: a.x, y: meetY, r: 10, t: 0, col: '#ffffff' }, { x: a.x, y: meetY, r: 18, t: -90, col: P.mote });
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; world.particles.push({ x: a.x, y: meetY, vx: Math.cos(an) * 90, vy: Math.sin(an) * 60, t: 0, life: 380, col: i % 2 ? '#ffffff' : '#ffd23f', size: 1.4, drag: 0.9 }); }
    for (const c of A.cards) { c.mode = 'rest'; c.spin = 1; c.vx = (c.i - 1) * 120; c.vy = -40; c.vr = (c.i - 1) * 3; }
  }
  for (const c of A.cards) {
    c.ghosts = c.ghosts.filter(g => now - g.t < M.ghost); c.ramp = c.role === 'buff' ? 0 : ramp;
    if (c.mode === 'intro') {   // spiralling up out of the hero, quickening as they close in on the meeting point
      const u = Math.min(1, e / ARMY.meet), q = Math.pow(u, 1.6), th = c.i * Math.PI * 2 / n + q * 7, r = 16 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.8), y0 = a.y - (a.z || 0) - 14;
      armyPlace(c, a.x + Math.cos(th) * r, y0 + (meetY - y0) * (1 - Math.pow(1 - u, 2)) + Math.sin(th) * r * 0.35, Math.sin(th) * 0.25, s);
      c.spin = 0.62 + 0.38 * Math.cos(th * 1.5);
      continue;
    }
    // (the slots are always left, middle, right: with two cards the right one stays empty)
    const home = armyHome(a, c.i, 3, now);
    if (c.mode === 'wind') {   // the attack card draws back and up, tilting away, before it goes
      c.t += dt; const f = c.foe;
      if (!f || f.dead) { c.mode = 'rest'; c.wait = 300; }
      else if (c.t >= armyLerp(ARMY_RAMP.wind, ramp)) { c.mode = 'dash'; c.t = 0; c.sx = c.x; c.sy = c.y; c.r0 = c.rot; }
      else { armySpring(c, home.x - c.dir * 7, home.y - 7, -c.dir * 0.35, s, km * 1.3); continue; }
    }
    if (c.mode === 'dash') {   // an arc through the foe, quickening, flipping once on the way, leaving afterimages
      c.t += dt; const f = c.foe;
      if (!f || f.dead) { c.mode = 'rest'; c.wait = 400; }
      else {
        const u = Math.min(1, c.t / armyLerp(ARMY_RAMP.dash, ramp)), v = u * u * (1.6 - 0.6 * u), tx = f.x, ty = f.y - 14, mx = (c.sx + tx) / 2, my = Math.min(c.sy, ty) - M.arc;
        const x = (1 - v) * (1 - v) * c.sx + 2 * (1 - v) * v * mx + v * v * tx, y = (1 - v) * (1 - v) * c.sy + 2 * (1 - v) * v * my + v * v * ty;
        c.ghosts.push({ x: c.x, y: c.y, rot: c.rot, t: now });
        armyPlace(c, x, y, c.r0 * (1 - v) + c.dir * Math.PI * 2 * v * v, s);
        if (u >= 1) {   // the hit: a bounce back up and away, the flip still turning out, the spring brings it home
          armyHit(world, a, f, c, ARMY.atkK);
          c.mode = 'rest'; c.wait = armyLerp(ARMY_RAMP.atkEvery, ramp); c.foe = null;
          c.rot -= c.dir * Math.PI * 2; c.vx = -c.dir * 140; c.vy = -150; c.vr = c.dir * 9;
        }
        continue;
      }
    }
    // resting: on the spring toward home, leaning away from where it is being pulled
    let trot = home.rot + armyClamp(-c.vx * M.lean, M.leanMax);
    if (c.role === 'buff') {   // now and then it turns over, showing its back for a moment
      const p = (now - c.turnAt) / M.turn;
      if (p >= 1) c.turnAt = now + M.turnEvery[0] + Math.random() * (M.turnEvery[1] - M.turnEvery[0]);
      c.spin = p > 0 && p < 1 ? Math.cos(p * Math.PI * 2) : 1;
    }
    armySpring(c, home.x, home.y, trot, s, c.role === 'buff' ? 1 : km);
    if (c.role === 'buff') continue;
    c.wait -= dt; if (c.wait > 0) continue;
    const foe = nearestEnemy(world, a, ARMY.range);
    if (!foe) { c.wait = 250; continue; }
    const dir = Math.sign(foe.x - c.x) || 1;
    if (c.role === 'atk') Object.assign(c, { mode: 'wind', foe, t: 0, dir });
    else {   // the shooter: a kick back and up, tilting away, with a glint at its tip
      A.shots.push({ x0: c.x + dir * 3, y0: c.y - 8, foe, t: 0, el: c.sp.el, c, fly: armyLerp(ARMY_RAMP.shotFly, ramp) });
      c.wait = armyLerp(ARMY_RAMP.shotEvery, ramp); c.glint = now; c.vx -= dir * 45; c.vy -= 90; c.vr -= dir * 5;
    }
  }
  A.shots = A.shots.filter(S => {
    S.t += dt; if (S.t < S.fly) return true;
    if (S.foe && !S.foe.dead) armyHit(world, a, S.foe, S.c, ARMY.shotK);
    return false;
  });
  // card 3: the buff, set every frame from the fight clock; a hop, a glow and a small word each time it grows a step
  const B = A.cards.find(c => c.role === 'buff');
  if (B && A.flashed) {
    const v = armyBuff(a), atk = ARMY_ATK_EL.has(B.sp.el); a.armyAtk = atk ? v : 0; a.armyDef = atk ? 0 : v;
    const step = Math.round(v * 100);
    if (step !== A.step) {
      if (A.step >= 0) { B.vy -= M.hop; B.vr += (Math.random() < 0.5 ? -1 : 1) * 2.5; }
      A.step = step; B.pulse = now; floatText(world, B.x, B.y - 12, `+${step}% ${atk ? 'ATK' : 'DEF'}`, atk ? '#ffb070' : '#9fe0ff', 7);
    }
  }
}
function armyHit(world, a, foe, c, k) {
  const sp = c.sp, el = sp.el || layerPal(a).dmg;
  dealDamage(world, a, foe, { base: (sp.power || 10) * (1 + (a.atk || 10) / 40) * k, el, spell: true, status: true, pop: 150, push: 30, capMax: LAYER.capChain });
  const f = vfxAt(EX(el, 'impact_small'), foe.x, foe.y - 10, 0.5); if (f) world.fx.push(f);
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
// the resting cards are drawn behind the hero (transcendAura's back pass, world.js); the flying card, its afterimages, the shots
// and the glints with the Layer's swords (lateDraw), over everything
{
  const ta = transcendAura;
  transcendAura = (a, y, behind, ...r) => {
    if (behind) try { if (a.army && a.transcend > 0) drawArmy(a, performance.now(), 'back'); } catch (e) { console.warn('one man army', e); }
    return ta(a, y, behind, ...r);
  };
  const dl = drawLayerSwords;
  drawLayerSwords = (a, now, ...r) => {
    const out = dl(a, now, ...r);
    try { if (a.army && a.transcend > 0) drawArmy(a, now, 'front'); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
function armyBlit(c, x, y, rot, al, spin, now) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(ARMY.sc, ARMY.sc);
  lcardBlit(c.card, 0, 0, rot, al, spin, now);
  ctx.restore();
}
// THE GLOW (the user: "the glow needs work"): no soft round blob any more, a pixel rim round the card in its element's colour (one
// bright line hugging the frame, a fainter one outside it), breathing slowly, brighter as the buff card grows; and two or three
// pixel motes drifting up off it
function armyRim(c, now, k) {
  const col = (ELEMENTS[c.sp.el] || {}).col || '#ffffff', w = LCARD.w, h = LCARD.h, sx = Math.max(0.2, Math.abs(c.spin));
  const pul = c.pulse ? Math.max(0, 1 - (now - c.pulse) / 500) : 0, br = 0.5 + 0.18 * Math.sin(now / 420 + c.i * 1.7) + 0.4 * pul + 0.35 * (c.ramp || 0);
  ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.scale(ARMY.sc, ARMY.sc); ctx.rotate(c.rot); ctx.scale(sx, 1);
  ctx.globalAlpha = k * br * 0.45; ctx.fillStyle = col;
  ctx.fillRect(-w / 2 - 2, -h / 2 - 1, w + 4, 1); ctx.fillRect(-w / 2 - 2, h / 2, w + 4, 1); ctx.fillRect(-w / 2 - 2, -h / 2, 1, h); ctx.fillRect(w / 2 + 1, -h / 2, 1, h);
  ctx.globalAlpha = k * Math.min(1, br); ctx.fillStyle = col;
  ctx.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, 1); ctx.fillRect(-w / 2 - 1, h / 2, w + 2, 1); ctx.fillRect(-w / 2 - 1, -h / 2, 1, h); ctx.fillRect(w / 2, -h / 2, 1, h);
  ctx.restore();
  for (let m = 0; m < 3; m++) {   // the motes: each rises from the card's top edge, drifts a little and fades, then starts again
    const T = 1400 - 650 * (c.ramp || 0), u = ((now + c.i * 470 + m * T / 3) % T) / T, mx = Math.round(c.x + (m - 1) * 5 + Math.sin(u * 6 + m) * 1.5), my = Math.round(c.y - h * ARMY.sc / 2 - u * 9);
    ctx.globalAlpha = k * (1 - u) * 0.85; ctx.fillStyle = m === 1 ? '#ffffff' : col; ctx.fillRect(mx, my, 1, 1);
  }
  ctx.globalAlpha = 1;
}
function drawArmy(a, now, pass) {
  const A = a.army, M = ARMY_MOVE, flying = c => c.mode === 'dash';
  if (now < A.t0) return;
  if (pass === 'back') {   // the resting cards, behind the hero and the halo
    const al = Math.min(1, (now - A.t0) / 160);
    for (const c of A.cards) if (!flying(c)) { if (c.mode !== 'intro') armyRim(c, now, al); armyBlit(c, c.x, c.y, c.rot, al, c.spin, now); }
    return;
  }
  for (const S of A.shots) {   // a shot: a bright mote with a short tail in its element's colour
    const u = Math.min(1, S.t / S.fly), f = S.foe, tx = f.x, ty = f.y - 12, col = (ELEMENTS[S.el] || {}).col || '#ffffff';
    for (let j = 3; j >= 0; j--) { const v = Math.max(0, u - j * 0.06), x = S.x0 + (tx - S.x0) * v, y = S.y0 + (ty - S.y0) * v - Math.sin(v * Math.PI) * 10; ctx.fillStyle = j ? col : '#ffffff'; ctx.globalAlpha = j ? 0.35 + 0.15 * (3 - j) : 1; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, j ? 2 : 3, j ? 2 : 3); }
    ctx.globalAlpha = 1;
  }
  for (const c of A.cards) {
    for (const g of c.ghosts) { const k = 1 - (now - g.t) / M.ghost; if (k > 0) armyBlit(c, g.x, g.y, g.rot, 0.28 * k, 1, now); }   // (the dash's afterimages)
    if (flying(c)) { armyRim(c, now, 1); armyBlit(c, c.x, c.y, c.rot, 1, c.spin, now); }
    if (c.glint) {   // the shooter's glint: a little four-point star of pixels at its tip, fading
      const k = 1 - (now - c.glint) / M.glint, col = (ELEMENTS[c.sp.el] || {}).col || '#ffffff';
      if (k > 0) { const gx = Math.round(c.x + Math.sin(c.rot) * 10), gy = Math.round(c.y - Math.cos(c.rot) * 10), L = 1 + Math.round(2 * k); ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - L, gy, L * 2 + 1, 1); ctx.fillRect(gx, gy - L, 1, L * 2 + 1); ctx.fillStyle = col; ctx.fillRect(gx, gy, 1, 1); ctx.globalAlpha = 1; }
    }
  }
}
// the buff icon over the head sits where the middle card now stands: while the cards are up it moves to the right of the fan
{
  const dh = drawHeadIcons;
  drawHeadIcons = (a, y, now, ...r) => (a && a.army && a.transcend > 0 ? dh({ ...a, x: a.x + 26 }, y + 4, now, ...r) : dh(a, y, now, ...r));
}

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
//# sourceMappingURL=zch_32.js.map
