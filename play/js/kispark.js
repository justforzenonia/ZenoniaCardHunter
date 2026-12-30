'use strict';
// KI SPARK (2026-12-29, the user: "i want ki spark to be alot of pnches instead of slashes when using ki"). Z SPARK (zspark.js) while a hero is in
// Ki form: an x4 critical makes a KI SPARK, the Ki twin of LAYER SPARK, in the Ki flame's orange, or its blue after a Ki Surge; and every finisher
// that begins in Ki form, silver and gold too, is a flurry of punches from the hero's side in place of the cuts, one big one landing the last blow.
// They are air punches, never a drawn fist (the user, the same day: "make it just air punches with out the ist").
// Counts, times, damage and the boss limits are Z SPARK's own. If Ki form ends before the finisher begins, it is cuts again and the KI SPARKs
// turn gold, as with a Layer. No pause, flash or shake. Pictures are kept in half art pixels, like the cuts.
const KIS = {
  pal: [null,
    { halo: '#4a1400', body: '#ff7a10', bloom: '#ff9a2e', inner: '#ffcf6e' },
    { halo: '#08245c', body: '#2f86f0', bloom: '#6accff', inner: '#dcf8ff' }],
  tone: [['#46536e', '#7d8cab', '#b4c0d6', '#e2e8f4', '#ffffff'], ['#8a5a00', '#e0980c', '#ffcc22', '#fff08a', '#fffef0'], ['#a02c06', '#ee6a0c', '#ffab2c', '#ffe48c', '#fffcf0'], ['#0a4a9a', '#42b6ff', '#7bcfff', '#b8e8ff', '#ffffff']],   // (silver, gold, Ki, Ki Surge: the deep edge to the white tip)
  ways: 16, run: 5, ms: 135, far: [40, 23, 8, 0, 0], size: [6, 9, 11, 12, 0], trail: [12, 26, 34, 0, 0],   // (a blast: directions, pictures, how long it is seen; picture by picture how far from the foe it still is, how wide its front, how long its wake)
  rings: [[], [], [[-21, 7]], [[-10, 13], [-26, 8]], [[-6, 16]]],   // (the pressure rings behind the front: where, how wide)
  shout: 90, word: 300, last: [110, 330],   // (a new ORA this often, how long one is read; the last fist lands, and is gone)
};
const zsKi = h => (h && h.chiT > 0 ? (kiIsBlue(h) ? 2 : 1) : 0);
const zsPal = (h, ki) => KIS.pal[ki] || heroLayer(h);
const KIS_RGB = new Map(), kisRgb = c => { let v = KIS_RGB.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); KIS_RGB.set(c, v = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0); } return v; };
// draws into one big scratch square, then keeps only the part that was used (a phone pays for every empty pixel too)
let KIS_PAD = null;
function kisPic(w, put) {
  if (!KIS_PAD || KIS_PAD.length < w * w) KIS_PAD = new Uint32Array(w * w); const d = KIS_PAD; let x0 = w, y0 = w, x1 = -1, y1 = -1;
  put((x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= w) return; d[y * w + x] = kisRgb(c); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
  const W = Math.max(1, x1 - x0 + 1), H = Math.max(1, y1 - y0 + 1), c = zsCan(W, H), g = c.getContext('2d'), I = g.createImageData(W, H), o = new Uint32Array(I.data.buffer);
  for (let y = 0; y < H && x1 >= 0; y++) { const a = (y + y0) * w + x0; o.set(d.subarray(a, a + W), y * W); d.fill(0, a, a + W); }
  g.putImageData(I, 0, 0); return { c, x: x0, y: y0 };
}
// THE RUSH (2026-12-30, the user: "lets do itthe way, jojo adventure he says ororororororororo", then, in place of the fists, "use air canons
// pnches"): a rush of air cannon blasts from the hero's side, many at once, the shout piling up behind the hero, and one huge blast for the last blow. A
// blast is a curved front of pressed air with rings behind it, that burst open where it lands. The stars are the original game's hit stars
// (assets/ki_hooks.png, tools/build_ki_hooks.py). All in the five tones of the original skill effects.
function kisPx(name, w, h) {
  const K = KIS.px = KIS.px || {}; if (K[name]) return K[name]; const im = img('assets/' + name + '.png'); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = zsCan(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return K[name] = g.getImageData(0, 0, w, h).data;
}
function kisStar(A, tone, i) {   // (3 the big star, 4 its rays alone, 5 a small one)
  const key = 'h' + i, had = A.cuts.get(key); if (had) return had; const D = kisPx('ki_hooks', 720, 120); if (!D) return null;
  const P = kisPic(120, px => { for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) { const n = (y * 720 + i * 120 + x) * 4; if (D[n + 3]) px(x, y, tone[Math.min(4, Math.round(D[n] / 60))]); } });
  const out = { c: P.c, x: P.x - 60, y: P.y - 60 }; A.cuts.set(key, out); return out;
}
function kisAir(A, tone, way, f) {   // (its middle: the tip of the front)
  const key = 'a' + way + '_' + f, had = A.cuts.get(key); if (had) return had;
  const an = way * Math.PI / 8, ca = Math.cos(an), sa = Math.sin(an), R = 52, r = KIS.size[f], len = KIS.trail[f], thin = [2, 2, 2.2, 2.2, 1.6][f];
  const P = kisPic(R * 2, px => { for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
    const u = (x - R) * ca + (y - R) * sa, v = (y - R) * ca - (x - R) * sa; let t = -1;
    // the wake: one streak, thinning
    const q = len ? (-u - r * 0.7) / len : 2; if (q >= 0 && q < 1 && Math.abs(v) < 2.6 * (1 - q)) t = q < 0.3 ? 3 : q < 0.65 ? 2 : 1;
    // the rings: seen from the side, the near half light and the far half deep; the last ones break up
    for (const [c, b] of KIS.rings[f]) { const a = b * 0.4, du = u - c, e = Math.hypot(du / a, v / b), g = Math.hypot(du / a / a, v / b / b) || 1, d = Math.abs(e * (e - 1) / g); if (d < thin && !(f === KIS.run - 1 && Math.sin(Math.atan2(v / b, du / a) * 5 + c) > 0.55)) t = d < thin * 0.5 ? (du > -a * 0.2 ? 4 : 2) : (du > -a * 0.2 ? 2 : 1); }
    // the front: a crescent, white along its nose
    if (r) { const o = r - Math.hypot(u + r, v), i = Math.hypot(u + r * 1.72, v) - r * 1.02; if (o > 0 && i > 0) t = o < 0.9 ? 1 : i < 0.9 ? 1 : o < 2.6 ? 4 : o < 4.2 ? 3 : 2; }
    if (t >= 0) px(x, y, tone[Math.max(0, t - (f ? 0 : 1))]);
  } });
  const out = { c: P.c, x: P.x - R, y: P.y - R }; A.cuts.set(key, out); return out;
}
const kisMid = a => a.y - (a.z || 0) - clamp((a.h || 26) * (a.scale || 1) * 0.42, 11, 34);
const kisWay = (h, a, off) => ((Math.round(Math.atan2((a.y - h.y) || 0, (a.x - h.x) || 0.01) / Math.PI * 8 + off) % 16) + 16) % 16;
function kisDraw(S, A, M, h, full, now, hs, sx, sy, k, ki, t, n, still) {
  const tone = KIS.tone[k < 2 ? k : ki + 1], put = (P, x, y, z) => { if (P) ctx.drawImage(P.c, x + P.x * hs * z, y + P.y * hs * z, P.c.width * hs * z, P.c.height * hs * z); };
  S.cuts = S.cuts.filter(c => now - c.t < KIS.ms);
  for (let i = S.cuts.length - 1; i >= 0; i--) { const c = S.cuts[i];   // (the newest first: the far ones lie under those that land)
    if (c.way === undefined) { c.way = kisWay(h, c.a, rand(-0.8, 0.8)); const an = c.way * Math.PI / 8, o = rand(-17, 17), d = rand(-5, 4); c.dx = -Math.sin(an) * o + Math.cos(an) * d; c.dy = Math.cos(an) * o * 0.85 + Math.sin(an) * d; }
    const f = Math.min(KIS.run - 1, Math.floor((now - c.t) / KIS.ms * KIS.run)), an = c.way * Math.PI / 8, x = sx(c.a.x + c.dx), y = sy(kisMid(c.a) + c.dy), far = KIS.far[f] * hs;
    if (f === 3 && c.star) put(kisStar(A, tone, 5), x + Math.round(Math.cos(an) * 7) * hs, y + Math.round(Math.sin(an) * 7) * hs, 1);
    put(kisAir(A, tone, c.way, f), x - Math.round(Math.cos(an) * far), y - Math.round(Math.sin(an) * far), 1);
  }
  // the last blow: a huge blast and the big star behind it (in a crowd the others get a plain one)
  const q = S.nAt ? now - S.nAt : 0;
  if (full && S.nAt && q < KIS.last[1]) for (const m of M) {
    const z = m === M[0] ? Math.max(1, Math.round(hs * 1.6)) / hs : 1;
    const w = kisWay(h, m.a, 0), an = w * Math.PI / 8, x = sx(m.a.x), y = sy(kisMid(m.a)), f = q < 40 ? 0 : q < 75 ? 1 : q < KIS.last[0] ? 2 : q < 250 ? 3 : 4, far = KIS.far[f] * hs * z;
    if (f > 2) put(kisStar(A, tone, m !== M[0] ? 5 : q < 220 ? 3 : 4), x + Math.round(Math.cos(an) * 10) * hs, y + Math.round(Math.sin(an) * 10) * hs, 1);
    put(kisAir(A, tone, w, f), x - Math.round(Math.cos(an) * far), y - Math.round(Math.sin(an) * far), z);
  }
}
// the shout, behind the hero: three words at most, the newest lowest, and a longer one with the last blow; only where no number stands
function kisShout(S, A, M, h, now, t, n, still) {
  const W = S.ora = S.ora || { L: [], at: 0, n: 0 }, side = M[0].a.x < h.x ? 1 : -1;
  if (!S.nAt && now - W.at >= (still ? 400 : KIS.shout * 1.4)) { W.at = now; W.L.push({ t: now, i: W.n++ }); }
  if (S.nAt && !W.end) { W.end = now; W.L = []; }
  W.L = W.L.filter(o => now - o.t < KIS.word).slice(-3);
  const say = (word, dx, y) => { const P = zsNum(A, word), w = P.width * n / t.a; for (const d of [side, -side]) if (!zsTaken(h.x + d * dx, y, w, 12)) { dmgPut(t, P, h.x + d * dx, y, n); return; } };
  if (W.end) { if (now - W.end < 520) say('ORAAA!', 24, h.y - 32); return; }
  for (const o of W.L) say('ORA!', [20, 32, 24][o.i % 3], h.y - 12 - (o.i % 3) * 12 - (still ? 0 : Math.round((now - o.t) / 100)));
}
// made ready while the Z fills, a few at a time, so the first punches don't stutter
function kisWarm(A, k, ki) {
  const tone = KIS.tone[k < 2 ? k : ki + 1]; let n = 0; for (let i = 3; i < 6; i++) if (!A.cuts.has('h' + i) && !kisStar(A, tone, i)) return false;
  for (let w = 0; w < 16; w++) for (let f = 0; f < KIS.run; f++) if (!A.cuts.has('a' + w + '_' + f)) { if (!kisAir(A, tone, w, f) || ++n >= 3) return false; } return true;
}
