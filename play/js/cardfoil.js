// cardfoil.js (2026-12-05): the SSS+ card foil. The user: "SSS+ cards are foil, graphic can be seen during card info".
// Only SSS+ (tier 9), and only in the card info popup (drawCardPopup, inventory.js). Every other screen draws as before.
// The look is the approved v2 mock-up (the chain-card session's card-foil notes, foil_v2_exact.png, Spectral Lance row),
// matched to Sprite Fusion's "Card Foil" clip:
// - the picture's ground becomes a dithered night sky with grey stars; the monster and every word stay untouched
// - a film of first-order light in upright stripes, 4x4 Bayer dither fixed to the card, plus a small glare on the frame
// - specks, discs, rings, diamonds, stars and swirls on three layers (0 / 1.2 / 2.4 foil px of slide), seeded by the card,
//   each lit whole from its centre by a grating (1400 nm, orders 1-8), coloured from the clip's 12 hues x 4 steps
// - no blending: every foil pixel is one palette colour, stamped as a block of 2 x 2 card px
// - the card leans away from the pointer (up to 20 degrees, true perspective, solved backward, nearest pixel)
// For a recording: FOIL.force = { turn: -15, tip: 6 } holds a lean (degrees); FOIL.sweep = true rocks it slowly;
// FOIL.force = null and FOIL.sweep = false give it back to the pointer.
const FOIL = { G: 2, pad: 14, max: 20, force: null, sweep: false, turn: 0, tip: 0, t: 0, base: null, lean: null, tries: 0 };
const FOIL_HX = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// the clip's foil palette: red (long waves) to violet (short), each dark -> pastel
const FOIL_PAL = [
  ['#592125', '#ab3b2e', '#ff5d3b', '#ffb7a8'], ['#593d2e', '#ab7642', '#ffb258', '#ffddb5'],
  ['#59512a', '#aba038', '#ffef4a', '#fff8ae'], ['#485722', '#87ab29', '#cbff34', '#e8ffa5'],
  ['#2a5731', '#49ab49', '#70ff61', '#c0ffb9'], ['#0d5740', '#0dab66', '#1aff8c', '#99ffcc'],
  ['#0d574e', '#0dab83', '#1affb6', '#99ffdf'], ['#0d5761', '#0dabaa', '#1affef', '#99fff8'],
  ['#0d3c66', '#0d73b5', '#1aaeff', '#99dbff'], ['#1c0f66', '#2d17b5', '#4828ff', '#aea0ff'],
  ['#270a66', '#420db5', '#671aff', '#bc99ff'], ['#300a66', '#560db5', '#851aff', '#c999ff']].map(r => r.map(FOIL_HX));
const FOIL_SKY = ['#181425', '#262b44', '#3a4466'].map(FOIL_HX);
const FOIL_STAR = ['#8b9bb4', '#c0cbdc', '#ffffff'].map(FOIL_HX);
const FOIL_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);

// each shape's pixels round its centre
function foilStamp(kind, size, flare) {
  const p = [];
  if (kind === 'speck') p.push([0, 0]);
  else if (kind === 'disc') { const r = size; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.8) p.push([x, y]); }
  else if (kind === 'ring') { const R = size + 2; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d >= R - 0.6 && d <= R + 0.5) p.push([x, y]); } }
  else if (kind === 'diamond') { for (let y = -size; y <= size; y++) for (let x = -size; x <= size; x++) if (Math.abs(x) + Math.abs(y) <= size) p.push([x, y]); }
  else if (kind === 'star4') { p.push([0, 0]); const arm = 2 + (flare ? 1 : 0); for (let k = 1; k <= arm; k++) p.push([k, 0], [-k, 0], [0, k], [0, -k]); }
  else if (kind === 'star8') {
    // the clip's lavender sparkle: a 3x3 heart with long points
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) p.push([x, y]);
    const arm = 3 + (flare ? 1 : 0); for (let k = 2; k <= arm; k++) p.push([k, 0], [-k, 0], [0, k], [0, -k]);
  } else if (kind === 'swirl') {
    const seen = new Set();
    for (let k = 0; k < 11; k++) { const a = k * 0.75, rr = 0.5 + k * 0.33, x = Math.round(Math.cos(a) * rr), y = Math.round(Math.sin(a) * rr); if (!seen.has(x + ',' + y)) { seen.add(x + ',' + y); p.push([x, y]); } }
  }
  return p;
}

// the card drawn on its own canvas (device px), as the popup draws it; opt2 adds bare (no words) or nomon (no monster)
function foilRender(c, w, h, k, opt, nomon) {
  const P = FOIL.pad, cv2 = document.createElement('canvas');
  cv2.width = Math.round((w + 2 * P) * k); cv2.height = Math.round((h + 2 * P) * k);
  const g = cv2.getContext('2d', { willReadFrequently: true }), c0 = ctx, m0 = monsterPreview;
  g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
  try { ctx = g; if (nomon) monsterPreview = () => {}; drawCardFront(c, P, P, w, h, CARD_STILL, opt); }
  finally { ctx = c0; monsterPreview = m0; }
  return { cv: cv2, d: g.getImageData(0, 0, cv2.width, cv2.height) };
}

// everything that does not change with the lean: the renders, the masks, the night sky, the shapes
function foilBase(c, w, h, k, opt) {
  const F = cardFrameOf(c.tier), im = img(F.src);
  if (!im || !im.complete || !im.naturalWidth) return null;
  const full = foilRender(c, w, h, k, opt, false), bare = foilRender(c, w, h, k, Object.assign({}, opt, { bare: true }), false), nomon = foilRender(c, w, h, k, opt, true);
  const G = FOIL.G, FW = Math.ceil(CF.W / G), FH = Math.ceil(CF.H / G), s = w * k / CF.W, cs = G * s, o = FOIL.pad * k, W = full.cv.width, H = full.cv.height;
  const N = FW * FH, mon = new Uint8Array(N), txt = new Uint8Array(N), holey = new Uint8Array(N), fd = full.d.data, bd = bare.d.data, nd = nomon.d.data;
  let monN = 0;
  for (let Y = 0; Y < H; Y++) {
    const j = Math.floor((Y - o) / cs); if (j < 0 || j >= FH) continue;
    for (let X = 0; X < W; X++) {
      const i = Math.floor((X - o) / cs); if (i < 0 || i >= FW) continue;
      const q = (Y * W + X) * 4, n = j * FW + i;
      if (Math.abs(fd[q] - nd[q]) + Math.abs(fd[q + 1] - nd[q + 1]) + Math.abs(fd[q + 2] - nd[q + 2]) + Math.abs(fd[q + 3] - nd[q + 3]) > 24) { if (!mon[n]) monN++; mon[n] = 1; }
      if (Math.abs(fd[q] - bd[q]) + Math.abs(fd[q + 1] - bd[q + 1]) + Math.abs(fd[q + 2] - bd[q + 2]) + Math.abs(fd[q + 3] - bd[q + 3]) > 24) txt[n] = 1;
      if (fd[q + 3] < 200) holey[n] = 1;
    }
  }
  // the word boxes and the art window's bezel never take foil
  const box = new Uint8Array(N), mark = (x0, y0, x1, y1, arr) => { for (let y = Math.max(0, y0); y < Math.min(FH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(FW, x1); x++) arr[y * FW + x] = 1; };
  for (const key of ['name', 'rank', 'type', 'fx', 'fx2', 'pow', 'mp', 'cd']) { const r = CF[key]; mark(Math.floor((r[0] - 1) / G), Math.floor((r[1] - 1) / G), Math.floor((r[2] + 2) / G), Math.floor((r[3] + 2) / G), box); }
  { const [ox, oy, orr] = CF.orb; mark(Math.floor((ox - orr - 1) / G), Math.floor((oy - orr - 1) / G), Math.floor((ox + orr + 2) / G), Math.floor((oy + orr + 2) / G), box); }
  const a = CF.art.map(v => Math.floor(v / G)), bez = new Uint8Array(N), art = new Uint8Array(N);
  mark(a[0] - 3, a[1] - 3, a[2] + 3, a[3] + 3, bez); mark(a[0], a[1], a[2], a[3], art);
  const ground = new Uint8Array(N), frame = new Uint8Array(N), region = new Uint8Array(N);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const n = j * FW + i, edge = i > 0 && j > 0 && i < FW - 1 && j < FH - 1;
    ground[n] = art[n] && !mon[n] ? 1 : 0;
    frame[n] = edge && !box[n] && !bez[n] && !holey[n] && !txt[n] && !ground[n] ? 1 : 0;
    region[n] = ground[n] || frame[n];
  }
  // each foil px's colour: the card's own (its top-left device px), and the night sky on the picture's ground
  const col = new Uint8ClampedArray(N * 3), x0 = i => Math.ceil(o + i * cs);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const X = Math.min(W - 1, x0(i)), Y = Math.min(H - 1, x0(j)), q = (Y * W + X) * 4, n = j * FW + i;
    col[n * 3] = fd[q]; col[n * 3 + 1] = fd[q + 1]; col[n * 3 + 2] = fd[q + 2];
  }
  const orig = col.slice();
  const sd = String(c.sp == null ? c.uid : c.sp); let seed = 7; for (let i = 0; i < sd.length; i++) seed = (Math.imul(seed, 31) + sd.charCodeAt(i)) | 0;
  const r = rng(seed * 7919 + 13), ri = (lo, hi) => lo + Math.floor(r() * (hi - lo)), ch = arr => arr[Math.floor(r() * arr.length)];
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const n = j * FW + i; if (!ground[n]) continue;
    const t = (j - a[1]) / Math.max(1, a[3] - a[1]), band = Math.max(0, Math.min(2, Math.floor(t * 2.6 + (FOIL_BAYER[(j % 4) * 4 + i % 4] - 0.5) * 0.55))), sc = FOIL_SKY[band];
    col[n * 3] = sc[0]; col[n * 3 + 1] = sc[1]; col[n * 3 + 2] = sc[2];
  }
  for (let s2 = 0; s2 < 26; s2++) {
    const x = ri(a[0], a[2]), y = ri(a[1], a[1] + Math.floor((a[3] - a[1]) * 0.7)), st = FOIL_STAR[ch([0, 0, 1, 1, 2])], n = y * FW + x;
    if (ground[n]) { col[n * 3] = st[0]; col[n * 3 + 1] = st[1]; col[n * 3 + 2] = st[2]; }
  }
  // layer 0: specks everywhere (the frame's twinkle); layer 1: discs, rings, diamonds; layer 2: stars and swirls
  const shapes = [];
  for (let s2 = 0; s2 < 520; s2++) shapes.push({ L: 0, kind: 'speck', size: 1, x: ri(0, FW), y: ri(0, FH), phi: r() * Math.PI });
  for (let s2 = 0; s2 < 42; s2++) { const kd = ch(['disc', 'disc', 'ring', 'diamond']); shapes.push({ L: 1, kind: kd, size: kd === 'ring' ? ch([1, 2]) : ch([1, 2, 2]), x: ri(a[0] - 4, a[2] + 4), y: ri(a[1] - 4, a[3] + 4), phi: r() * Math.PI }); }
  for (let s2 = 0; s2 < 26; s2++) shapes.push({ L: 2, kind: ch(['star4', 'star4', 'star8', 'swirl']), size: 1, x: ri(a[0] - 4, a[2] + 4), y: ri(a[1] - 4, a[3] + 4), phi: r() * Math.PI });
  for (const sh of shapes) { sh.p = foilStamp(sh.kind, sh.size, false); sh.pf = foilStamp(sh.kind, sh.size, true); }
  return { full, FW, FH, cs, o, W, H, w, h, k, col, orig, frame, region, shapes, monN };
}

// the grating's light at a foil px for a groove direction (gx, gy): [order or 0, hue 0-11, glare 0-1]
function foilLight(B, px, py, gx, gy, eye, lamp, out) {
  const X = px - B.FW / 2, Y = py - B.FH / 2;
  let vx = eye[0] - X, vy = eye[1] - Y, vz = eye[2]; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
  let lx = lamp[0] - X, ly = lamp[1] - Y, lz = lamp[2]; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
  const s = Math.abs((lx + vx) * gx + (ly + vy) * gy);
  out[0] = 0; out[1] = 0;
  for (let n = 1; n <= 8; n++) { const lam = 1400 * s / n; if (lam >= 400 && lam <= 680) { out[0] = n; out[1] = Math.max(0, Math.min(11, Math.round((660 - lam) / (240 / 11)))); break; } }
  const hz = (lz + vz) / Math.hypot(lx + vx, ly + vy, lz + vz);
  out[2] = Math.max(0, Math.min(1, (hz - 0.997) / 0.003));
  return out;
}

// eye and lamp in card space for a lean (radians): undo the turn (about y), then the tip (about x)
function foilRot(v, turn, tip) {
  let c = Math.cos(-turn), s = Math.sin(-turn);
  const x = c * v[0] + s * v[2], y = v[1], z = -s * v[0] + c * v[2];
  c = Math.cos(-tip); s = Math.sin(-tip);
  return [x, c * y - s * z, s * y + c * z];
}

// the foiled card at one lean, as a canvas in device px (wider than the card, so the near side has room)
function foilLean(B, tdeg, pdeg) {
  const turn = tdeg * Math.PI / 180, tip = pdeg * Math.PI / 180, FW = B.FW, FH = B.FH;
  const eye = foilRot([0, 0, 2.2 * FW], turn, tip), lamp = foilRot([-1.1 * FW, -1.5 * FW, 1.9 * FW], turn, tip);
  const col = B.col.slice(), L = [0, 0, 0];
  // the film: upright grooves, order 1 only, half the pixels by the dither; it keeps each pixel's own lightness
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const n = j * FW + i; if (!B.region[n]) continue;
    const thr = FOIL_BAYER[(j % 4) * 4 + i % 4];
    foilLight(B, i, j, 1, 0, eye, lamp, L);
    if (L[0] === 1 && thr < 0.5) {
      const lum = (col[n * 3] + col[n * 3 + 1] + col[n * 3 + 2]) / 765, st = Math.max(0, Math.min(3, Math.round(lum * 3.4 - 0.3) + 1)), pc = FOIL_PAL[L[1]][st];
      col[n * 3] = pc[0]; col[n * 3 + 1] = pc[1]; col[n * 3 + 2] = pc[2];
    }
    if (B.frame[n] && L[2] > 0.2 && thr < 0.5) { const pc = FOIL_PAL[L[1]][3]; col[n * 3] = pc[0]; col[n * 3 + 1] = pc[1]; col[n * 3 + 2] = pc[2]; }
  }
  // the shapes, each lit whole from its centre and stamped whole; deeper layers slide further
  for (const sh of B.shapes) {
    const depth = [0, 1.2, 2.4][sh.L], cx = Math.round(sh.x + depth * Math.tan(turn)), cy = Math.round(sh.y + depth * Math.tan(tip));
    foilLight(B, cx, cy, Math.cos(sh.phi), Math.sin(sh.phi), eye, lamp, L);
    if (!L[0]) continue;
    const step = L[0] === 1 ? 3 : L[0] === 2 ? 2 : L[0] === 3 ? 1 : 0;
    if (sh.L === 0 && step < 1) continue;
    const pc = FOIL_PAL[L[1]][step];
    for (const [dx, dy] of (L[0] === 1 ? sh.pf : sh.p)) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= FW || y >= FH) continue;
      const n = y * FW + x; if (!B.region[n] || (step === 0 && B.frame[n])) continue;
      col[n * 3] = pc[0]; col[n * 3 + 1] = pc[1]; col[n * 3 + 2] = pc[2];
    }
  }
  // stamp every changed foil px as one solid block over the card
  const W = B.W, H = B.H, src = new Uint8ClampedArray(B.full.d.data), at = i => Math.ceil(B.o + i * B.cs);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const n = j * FW + i; if (!B.region[n]) continue;
    const r0 = col[n * 3], g0 = col[n * 3 + 1], b0 = col[n * 3 + 2];
    if (r0 === B.orig[n * 3] && g0 === B.orig[n * 3 + 1] && b0 === B.orig[n * 3 + 2]) continue;
    for (let Y = at(j), Y1 = Math.min(H, at(j + 1)); Y < Y1; Y++) for (let X = at(i), X1 = Math.min(W, at(i + 1)); X < X1; X++) { const q = (Y * W + X) * 4; src[q] = r0; src[q + 1] = g0; src[q + 2] = b0; src[q + 3] = 255; }
  }
  // the lean: every screen px takes the one card px its ray meets (nearest, no blending)
  const OW = Math.round(W * 1.16), OH = Math.round(H * 1.12), out = new ImageData(OW, OH), od = out.data, f = 2.2 * B.w * B.k;
  const ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip);
  const ex = [ct, 0, st], ey = [st * sp, cp, -ct * sp], nr = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
  for (let Y = 0; Y < OH; Y++) {
    const v = Y + 0.5 - OH / 2;
    for (let X = 0; X < OW; X++) {
      const u = X + 0.5 - OW / 2, tt = -(nr[2] * f) / (nr[0] * u + nr[1] * v - nr[2] * f);
      const Px = u * tt, Py = v * tt, Pz = f * (1 - tt);
      const sx = Math.floor(ex[0] * Px + ex[1] * Py + ex[2] * Pz + W / 2), sy = Math.floor(ey[0] * Px + ey[1] * Py + ey[2] * Pz + H / 2);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const q = (sy * W + sx) * 4, p = (Y * OW + X) * 4;
      od[p] = src[q]; od[p + 1] = src[q + 1]; od[p + 2] = src[q + 2]; od[p + 3] = src[q + 3];
    }
  }
  const cv2 = document.createElement('canvas'); cv2.width = OW; cv2.height = OH; cv2.getContext('2d').putImageData(out, 0, 0);
  return cv2;
}

// drawCardPopup's card for an SSS+ card; false when the plain card should be drawn instead
function foilCardPopup(c, x0, y0, w0, h0, opt) {
  if (!c || c.tier !== 9 || typeof CF !== 'object') return false;
  let w = w0, h = w0 * CF.H / CF.W; if (h > h0) { h = h0; w = h0 * CF.W / CF.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, T = ctx.getTransform(), k = T.a;
  if (!(k > 0) || w < 100) return false;
  const key = [c.uid, c.sp, c.tier, c.hl ? 1 : 0, cardName(c), (c.passives || []).length, c.sun ? 1 : 0, w, h, k, opt.sel ? 1 : 0].join('|');
  if (!FOIL.base || FOIL.base.key !== key) {
    // a card whose monster sprite has not loaded yet is built again (up to 40 frames) so its mask is right
    let B = null; try { B = foilBase(c, w, h, k, opt); } catch (err) { B = null; }
    if (!B) return false;
    const waiting = !B.monN && !c.fusion && FOIL.tries < 40;
    FOIL.tries = waiting ? FOIL.tries + 1 : 0;
    B.key = waiting ? key + '#wait' : key; FOIL.base = B; FOIL.lean = null;
  }
  const B = FOIL.base;
  // the lean: forced (recording), a slow rock, or away from the pointer while it is over the card
  const tnow = performance.now(), dt = Math.min(0.1, Math.max(0, (tnow - (FOIL.t || tnow)) / 1000)); FOIL.t = tnow;
  let tt = 0, tp = 0;
  if (FOIL.force) { tt = +FOIL.force.turn || 0; tp = +FOIL.force.tip || 0; }
  else if (FOIL.sweep) { tt = 18 * Math.sin(tnow / 4000 * Math.PI * 2); tp = 7 * Math.sin(tnow / 5300 * Math.PI * 2); }
  else if (mouse.x >= x - 6 && mouse.x <= x + w + 6 && mouse.y >= y - 6 && mouse.y <= y + h + 6) {
    tt = -FOIL.max * Math.max(-1, Math.min(1, (mouse.x - (x + w / 2)) / (w / 2)));
    tp = FOIL.max * Math.max(-1, Math.min(1, (mouse.y - (y + h / 2)) / (h / 2)));
  }
  if (FOIL.force) { FOIL.turn = tt; FOIL.tip = tp; }
  else { const e = Math.min(1, dt * 9); FOIL.turn += (tt - FOIL.turn) * e; FOIL.tip += (tp - FOIL.tip) * e; if (Math.abs(FOIL.turn - tt) < 0.05) FOIL.turn = tt; if (Math.abs(FOIL.tip - tp) < 0.05) FOIL.tip = tp; }
  const qt = Math.round(FOIL.turn * 4) / 4, qp = Math.round(FOIL.tip * 4) / 4, lk = qt + '|' + qp;
  if (!FOIL.lean || FOIL.lean.k !== lk) FOIL.lean = { k: lk, cv: foilLean(B, qt, qp) };
  const L = FOIL.lean.cv, cx = T.a * (x + w / 2) + T.e, cy = T.d * (y + h / 2) + T.f;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(L, Math.round(cx - L.width / 2), Math.round(cy - L.height / 2));
  ctx.restore();
  return true;
}
