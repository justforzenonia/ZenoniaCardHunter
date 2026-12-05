'use strict';
// THE CABINET: the summon happens inside a premium pachinko machine that fills the view, a lacquered gold-rimmed console with lit
// glass dome buttons in front of a huge screen. Every part of the cabinet takes its light from the stage of the summon, so the
// frame is pre-rendered once per colour and cross-faded (cabLight).
// (2026-12-05, THE Z CARD FRAME, the user's pick after three rounds of mock-ups: "I want the Z card to be main focus, I WANT
// CARDS!" The frame is built from the game's own card back: the card's glowing Z emblem crowning the screen in a gold ring,
// tilted Z cards down both sides, a studded chrome
// rim trimmed in the card's gold with a gem in each gold corner, LED columns at the edges, and the violet crystal wall behind,
// calmer and darker toward the edges. Mock-ups, notes and the Gemini art it follows are in the side-session notes, summon-frame/.
// The old crystal frame (side gems, crown) is in _scrapped/cabinet.js.before_zcard_frame_2026-12-05.)
// (2026-12-05, later: the crown was first a big Z card with a fan of Z cards behind it. The user: "Make the fanning cards
// smaller ... eye sore with 2 of the same cards like that", then "remove the fanning cards", then "remove that card and replace
// it with the Shrine Z symbol". It is now the Z emblem cut from the card back. The card crown is in
// _scrapped/cabinet.js.before_z_sigil_crown_2026-12-05. Then "make the shrine symbol smaller": 46 across was cut to 26, about
// the height of the rim, the user's pick of four sizes.)
const CAB = {
  seed: 7, sweepMs: 9,
  themes: {
    violet: { hue: n => 272 + n * 42, sat: 88, light: 1, col: '#b48aff' },
    green: { hue: n => 165 + n * 34, sat: 95, light: 1.05, col: '#4affc0' },
    red: { hue: n => 350 + n * 14, sat: 95, light: 1, col: '#ff3048' },
    gold: { hue: n => 42 + n * 12, sat: 95, light: 1.1, col: '#ffd23f' },
    rainbow: { hue: (n, x, y) => (x * 0.7 + y * 0.9 + n * 30 + 360) % 360, sat: 100, light: 1.1, col: '#ffffff' },
    dark: { hue: n => 262 + n * 20, sat: 50, light: 0.26, col: '#3a2a5a' },
  },
  // the Z cards: side = [x, y, tilt] down the left (mirrored on the right); sigil = the crown: the card back's Z emblem
  // (a circle of the card back art, centre sx, sy, radius sr) drawn d across at (x, y) in a gold ring; ledX = the LED columns; wall = facet size, dimming, edge darkening
  cards: { w: 46, h: 69, side: [[30, 22, -0.34], [46, 94, 0.26], [31, 166, -0.22], [46, 238, 0.3]], sigil: { x: 320, y: 26, d: 26, sx: 120, sy: 165, sr: 56 } },
  ledX: 6, rim: 12, wall: { cell: 44, dim: 0.72, edge: 0.5 },
  tray: { top: 292, peak: 276 }, plate: { w: 236, y: 258, h: 28 },
  bake: {},
};
// the LED studs along the middle of the chrome rim (top and sides; the console hides the bottom)
CAB.studs = (() => { const S = PACHI.screen, p = [], d = 6.5; for (let x = S.x + 22; x < S.x + S.w - 14; x += 22) p.push([x, S.y - d]); for (let y = S.y + 22; y < S.y + S.h - 10; y += 22) { p.push([S.x - d, y]); p.push([S.x + S.w + d, y]); } return p; })();
// (LAG REPORT HF5FUT, 2026-12-03: each light is a ready-made picture, assets/cab/<name>.png, made by cabBakeDraw below with the
// same seed, so the same pixels; drawing one on the user's phone took 100-135 ms, a stall wherever it ran. Until its picture has
// loaded a light is drawn as before. After changing cabBakeDraw or CAB, make the pictures again: tools/test/cab_export.js)
const cabPic = name => 'assets/cab/' + name + '.png';
function cabBake(name) {
  const im = img(cabPic(name));
  if (im && im.complete && im.naturalWidth) return im;
  // (drawn while the picture loads, and kept only until it has; not kept before the card back has loaded, or the frame would
  // stay without its cards)
  if (CAB.bake[name]) return CAB.bake[name];
  const c = cabBakeDraw(name), cb = img(CARD_BACK); if (cb && cb.complete && cb.naturalWidth) CAB.bake[name] = c;
  return c;
}
const cabHsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${Math.max(0, Math.min(97, l))}%)`;
const cabChrome = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#ffffff', '#8a94a8', '#eef2f8', '#4a5468', '#dfe5ef', '#7a8498', '#ffffff'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabGold = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabRound = (g, d) => { const S = PACHI.screen; g.roundRect(S.x - d, S.y - d, S.w + 2 * d, S.h + 2 * d, Math.max(1, S.r + d)); };
const cabPoly = (g, P) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
// one Z card back, turned by a, with a coloured glow round it and optionally darkened
function cabCard(g, x, y, w, h, a, glow, blur, dark) {
  const im = img(CARD_BACK); g.save(); g.translate(x, y); g.rotate(a);
  if (glow) { g.shadowColor = glow; g.shadowBlur = blur; }
  if (im && im.complete && im.naturalWidth) g.drawImage(im, -w / 2, -h / 2, w, h); else { g.fillStyle = '#1a1440'; g.fillRect(-w / 2, -h / 2, w, h); }
  g.shadowBlur = 0; if (dark) { g.fillStyle = `rgba(6,2,16,${dark})`; g.fillRect(-w / 2, -h / 2, w, h); }
  g.restore();
}
function cabBakeDraw(name) {
  const T = CAB.themes[name], S = PACHI.screen, cx = VW / 2, E = CAB.cards, Wl = CAB.wall, c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  const g = c.getContext('2d'), r = rng(CAB.seed + 11), glow = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light); g.scale(2, 2);
  g.save(); g.beginPath(); g.rect(0, 0, VW, VH); cabRound(g, 0); g.clip('evenodd');
  g.fillStyle = '#08040e'; g.fillRect(0, 0, VW, VH);
  // the crystal wall: a jittered grid cut into triangles, each with its own light, brightest near the screen
  const C = Wl.cell, pts = [];
  for (let j = 0; j <= Math.ceil(VH / C) + 1; j++) { pts[j] = []; for (let i = 0; i <= Math.ceil(VW / C) + 1; i++) pts[j][i] = [i * C + (r() - 0.5) * C * 0.7, j * C + (r() - 0.5) * C * 0.7]; }
  const tri = (a, b, d) => {
    const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, n = r() * 2 - 1, dist = Math.max(Math.abs(x - VW / 2) - S.w / 2, Math.abs(y - (S.y + S.h / 2)) - S.h / 2), near = 1 - Math.min(1, Math.max(0, dist) / 70);
    const l = (18 + r() * r() * 66 + near * 14) * T.light * Wl.dim * (1 - Wl.edge * Math.min(1, Math.max(0, dist - 20) / 60));
    g.fillStyle = cabHsl(T.hue(n, x, y), T.sat, l); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; cabPoly(g, [a, b, d]); g.fill(); g.stroke();
  };
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < pts[j].length - 1; i++) { const a = pts[j][i], b = pts[j][i + 1], d = pts[j + 1][i], e = pts[j + 1][i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(b, e, d); } else { tri(a, b, e); tri(a, e, d); } }
  const vg = g.createRadialGradient(cx, 160, 220, cx, 160, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  // the LED columns' chrome channels, then the Z cards down both sides
  for (const x of [CAB.ledX, VW - CAB.ledX]) { g.fillStyle = '#0c0816'; g.fillRect(x - 4.5, 0, 9, 300); g.fillStyle = cabChrome(g, x - 5, 0, x + 5, 0); g.fillRect(x - 5, 0, 1, 300); g.fillRect(x + 4, 0, 1, 300); }
  for (const s of [1, -1]) for (const [x, y, a] of E.side) cabCard(g, s > 0 ? x : VW - x, y, E.w, E.h, s * a, glow, 16, 0);
  g.restore();
  // the chrome rim, bevelled, with a gold trim outside and a thin gold line round the screen
  const out = CAB.rim;
  g.fillStyle = 'rgba(0,0,0,0.8)'; g.beginPath(); cabRound(g, out + 2); cabRound(g, -1); g.fill('evenodd');
  g.fillStyle = cabChrome(g, S.x, S.y - out, S.x + S.w, S.y + S.h + out); g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  const sh = g.createLinearGradient(0, S.y - out, 0, S.y + S.h + out); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = sh; g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 0.8; g.beginPath(); cabRound(g, out - 0.6); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 1.2; g.beginPath(); cabRound(g, 0.2); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.6; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x - 14, 0, S.x + S.w + 14, 0); g.lineWidth = 2.2; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x, 0, S.x + S.w, 0); g.lineWidth = 0.9; g.beginPath(); cabRound(g, -0.2); g.stroke();
  for (const [x, y] of CAB.studs) { g.fillStyle = '#1a1024'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.6; g.stroke(); }
  // gold corner brackets with a gem, as on the card itself (blue and violet in turn)
  [[S.x - out, S.y - out, 1, 1, 210], [S.x + S.w + out, S.y - out, -1, 1, 280], [S.x - out, S.y + S.h + out, 1, -1, 280], [S.x + S.w + out, S.y + S.h + out, -1, -1, 210]].forEach(([x, y, sx, sy, hu]) => {
    const P = [[x, y], [x + sx * 26, y], [x + sx * 22, y + sy * 4], [x + sx * 4, y + sy * 4], [x + sx * 4, y + sy * 22], [x, y + sy * 26]];
    g.fillStyle = 'rgba(0,0,0,0.6)'; cabPoly(g, P.map(p => [p[0], p[1] + 1.5])); g.fill();
    g.fillStyle = cabGold(g, x, y, x + sx * 26, y + sy * 26); cabPoly(g, P); g.fill(); g.strokeStyle = '#4a2604'; g.lineWidth = 0.6; g.stroke();
    const gx = x + sx * 7.5, gy = y + sy * 7.5, gg = g.createRadialGradient(gx - 1, gy - 1, 0.5, gx, gy, 4.2); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.35, `hsl(${hu},100%,62%)`); gg.addColorStop(1, `hsl(${hu},100%,22%)`);
    g.fillStyle = cabGold(g, gx - 5, gy - 5, gx + 5, gy + 5); g.beginPath(); g.arc(gx, gy, 5.2, 0, 7); g.fill(); g.fillStyle = gg; g.beginPath(); g.arc(gx, gy, 4, 0, 7); g.fill();
  });
  // the crown: a halo, motes above it, then the Z emblem on a dark disc glowing in the stage colour, in a gold ring
  const hal = g.createRadialGradient(cx, 28, 4, cx, 28, 70); hal.addColorStop(0, cabHsl(T.hue(0, cx, 20), 100, 70 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.55)')); hal.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hal; g.fillRect(cx - 80, 0, 160, 100); g.restore();
  g.fillStyle = '#fff6c8'; for (let i = 0; i < 16; i++) { const an = -Math.PI * (0.08 + r() * 0.84), d = 40 + r() * 34, x = cx + Math.cos(an) * d * 1.25, y = 70 + Math.sin(an) * d; if (y < 30) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x, y, 0.6 + r() * 0.7, 0, 7); g.fill(); } } g.globalAlpha = 1;
  const Z = E.sigil, zr = Z.d / 2, cb = img(CARD_BACK);
  g.save(); g.shadowColor = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.9)'); g.shadowBlur = 16; g.fillStyle = '#0c0a2a'; g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.fill(); g.restore();
  if (cb && cb.complete && cb.naturalWidth) { g.save(); g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.clip(); g.drawImage(cb, Z.sx - Z.sr, Z.sy - Z.sr, 2 * Z.sr, 2 * Z.sr, Z.x - zr, Z.y - zr, Z.d, Z.d); g.restore(); }
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.4; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  g.strokeStyle = cabGold(g, Z.x - zr, Z.y - zr, Z.x + zr, Z.y + zr); g.lineWidth = 2; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  return c;
}
// which light the cabinet is in right now: { a, b, mix (how far from a to b), col }
function cabLight(m, now) {
  if (!m || !m.results) return { a: 'violet', b: 'gold', mix: 0.5 + 0.5 * Math.sin(now / 1800), col: '#c8a0ff' };
  const P = PACHI, k = m.pk, age = k.jacked ? m.t - k.jacked : -1;
  if (age >= 0) { if (age < P.blank) return { a: 'dark', b: 'dark', mix: 0, col: '#3a2a5a' }; return { a: 'rainbow', b: m.best >= P.bigFrom ? 'rainbow' : 'gold', mix: 0.5 + 0.5 * Math.sin(now / 200), col: `hsl(${(now / 3) % 360},100%,65%)` }; }
  if (m.t < P.start) return { a: 'dark', b: 'violet', mix: Math.min(1, m.t / P.start), col: '#b48aff' };
  if (m.reach && m.t > P.stops[2]) { const on = Math.floor(now / 110) % 2; return { a: 'green', b: 'red', mix: on * Math.min(1, (m.t - P.stops[2]) / 1600), col: on ? '#ff3048' : '#4affc0' }; }
  return { a: 'violet', b: 'green', mix: Math.min(1, Math.max(0, (m.t - P.start) / 900)), col: '#6ac8ff' };
}
function drawCabinetFrame(L, now) {
  const S = PACHI.screen, F = CASINO.fx, A = cabBake(L.a), cx = VW / 2, col = L.col.startsWith('#') ? L.col : '#ffffff'; ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(A, 0, 0, VW, VH); if (L.mix > 0 && L.b !== L.a) { ctx.globalAlpha = L.mix; ctx.drawImage(cabBake(L.b), 0, 0, VW, VH); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.roundRect(S.x - 5, S.y - 5, S.w + 10, S.h + 10, S.r + 4); ctx.clip('evenodd');
  ctx.globalCompositeOperation = 'lighter';
  const sx = ((now / CAB.sweepMs) % (VW + 400)) - 200, sw = ctx.createLinearGradient(sx - 90, 0, sx + 90, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  for (const x of [CAB.ledX, VW - CAB.ledX]) for (let i = 0; i < 22; i++) { const y = 10 + i * 12, on = (i + Math.floor(now / 70)) % 3 === 0; ctx.fillStyle = on ? L.col : 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 7; i++) { const q = ((now / 900) + i * 0.37) % 1, x = i % 2 ? 36 + (i % 3) * 12 : VW - 36 - (i % 3) * 12, y = 30 + (i * 97) % 240; casinoFx(F.star8, F.white, x, y, 36 * Math.sin(q * Math.PI), q * 2, 1); }
  // the rim's studs light one in five, chasing slowly round in the stage's colour, and the crown card breathes
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  CAB.studs.forEach(([x, y], i) => {
    const on = (i + Math.floor(now / 120)) % 5 === 0;
    if (on) { const G = ctx.createRadialGradient(x, y, 0, x, y, 5.5); G.addColorStop(0, hexA(col, 0.6)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); }
    ctx.fillStyle = on ? hexA('#ffffff', 0.8) : hexA(col, 0.22); ctx.beginPath(); ctx.arc(x, y, on ? 1.6 : 1.4, 0, 7); ctx.fill();
  });
  const k = 0.1 + 0.06 * Math.sin(now / 900), G = ctx.createRadialGradient(cx, 28, 2, cx, 28, 40); G.addColorStop(0, hexA(col, k)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - 40, 0, 80, 70);
  ctx.restore();
}
// the console in front of the screen: black-violet lacquer with crystal facets catching the light, a gold rim along its curved
// top, a strip of lights under the rim chasing in the machine's colour, and the screen's
// light spilling down over it
function cabTrayCurve(T, y0, join) { ctx[join ? 'lineTo' : 'moveTo'](0, T.top + 6 + y0); ctx.quadraticCurveTo(VW * 0.28, T.top + 2 + y0, VW * 0.4, T.peak + 8 + y0); ctx.quadraticCurveTo(VW / 2, T.peak - 8 + y0, VW * 0.6, T.peak + 8 + y0); ctx.quadraticCurveTo(VW * 0.72, T.top + 2 + y0, VW, T.top + 6 + y0); }
function cabTrayY(T, x) {   // the height of the rim at x (the curve sampled, close enough for lights)
  const u = x / VW, seg = (p0, p1, p2, t) => (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  if (u < 0.4) return seg(T.top + 6, T.top + 2, T.peak + 8, u / 0.4); if (u < 0.6) return seg(T.peak + 8, T.peak - 8, T.peak + 8, (u - 0.4) / 0.2); return seg(T.peak + 8, T.top + 2, T.top + 6, (u - 0.6) / 0.4);
}
function drawCabinetTray(L, now) {
  const T = CAB.tray, shape = () => { ctx.beginPath(); ctx.moveTo(0, VH); cabTrayCurve(T, 0, true); ctx.lineTo(VW, VH); ctx.closePath(); };
  ctx.save(); const g = ctx.createLinearGradient(0, T.peak, 0, VH); g.addColorStop(0, '#3a1c58'); g.addColorStop(0.25, '#1a0c2a'); g.addColorStop(1, '#06030a'); ctx.fillStyle = g; shape(); ctx.fill();
  shape(); ctx.clip();
  const r = rng(91); ctx.globalCompositeOperation = 'lighter';   // crystal facets in the lacquer
  for (let i = 0; i < 26; i++) { const x = r() * VW, y = T.peak + r() * (VH - T.peak), w = 18 + r() * 40, k = (Math.sin(now / 1400 + i) + 1) / 2; ctx.fillStyle = hexA(L.col.startsWith('#') ? L.col : '#c8a0ff', 0.03 + 0.05 * k); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + w * 0.3); ctx.lineTo(x + w * 0.4, y + w * 0.7); ctx.closePath(); ctx.fill(); }
  const lit = ctx.createLinearGradient(0, T.peak, 0, T.peak + 70); lit.addColorStop(0, L.col); lit.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.32; ctx.fillStyle = lit; ctx.fillRect(0, T.peak, VW, 72); ctx.globalAlpha = 1;
  const sx = ((now / 7) % (VW + 300)) - 150, sw = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.1)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, T.peak, VW, VH - T.peak);   // a gleam running along it
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  // the gold rim, then the lights under it
  const rim = ctx.createLinearGradient(0, 0, VW, 0); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((c, i) => rim.addColorStop(i / 6, c));
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 6; ctx.beginPath(); cabTrayCurve(T, 1); ctx.stroke();
  ctx.strokeStyle = rim; ctx.lineWidth = 3.5; ctx.beginPath(); cabTrayCurve(T, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); cabTrayCurve(T, -1); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 46; i++) {
    const x = 7 + i * (VW - 14) / 45, y = cabTrayY(T, x) + 7, on = (i + Math.floor(now / 80)) % 4 === 0, near = (i + Math.floor(now / 80)) % 4 === 1;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(x, y, 0, x, y, 7); G.addColorStop(0, L.col); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.7; ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.restore(); }
    ctx.fillStyle = on ? '#ffffff' : near ? L.col : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(x, y, on ? 1.8 : 1.3, 0, Math.PI * 2); ctx.fill();
  }
}
// a lit glass dome button. Returns nothing: GBTN decides the clicks
function cabDome(cx, cy, rx, ry, col, on, hov, now) {
  const F = CASINO.fx, press = hov ? 2 : 0;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 1.08, ry * 0.56, 0, 0, Math.PI * 2); ctx.fill();
  const ring = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); ['#6a3606', '#fff0b8', '#c8861a', '#fff6c8', '#6a3606'].forEach((c, i) => ring.addColorStop(i / 4, c)); ctx.fillStyle = ring; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.1, ry * 0.7, 0, 0, Math.PI * 2); ctx.fill();   // a gold socket
  ctx.fillStyle = '#0a0410'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.0, ry * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(cx, cy + ry * 0.4, 2, cx, cy + ry * 0.4, rx * 1.5); G.addColorStop(0, hexA(col.startsWith('#') ? col : '#ffffff', hov ? 0.5 : 0.3)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - rx * 1.5, cy - ry, rx * 3, ry * 3); ctx.restore(); }   // its light on the console
  ctx.translate(0, press);
  const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.45, 2, cx, cy, rx * 1.05); if (on) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, '#10061c'); } else { g.addColorStop(0, '#8a8698'); g.addColorStop(1, '#16121e'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  if (on) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.clip(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); casinoFx(F.twirl1, F.white, 0, 0, rx * 2.6, now / 300, hov ? 1 : 0.7); casinoFx(F.star9, F.gold, 0, 0, rx * 2.2 + 8 * Math.sin(now / 160), 0, 0.6); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx - rx * 0.12, cy - ry * 0.3, rx * 0.62, ry * 0.42, -0.2, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
}
function drawLogoPlate(str, now) {
  const P = CAB.plate, cx = VW / 2, y = P.y, w = P.w / 2, h = P.h, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.18, '#c8861a'); g.addColorStop(1, '#2a0a30');
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w + 16, y); ctx.lineTo(cx + w - 16, y); ctx.lineTo(cx + w, y + h / 2); ctx.lineTo(cx + w - 16, y + h); ctx.lineTo(cx - w + 16, y + h); ctx.lineTo(cx - w, y + h / 2); ctx.closePath(); ctx.fill(); ctx.restore();
  feverWord(str, cx, y + h / 2 - 1, 15, 9999, 0, true, now);
}
function ledPlate(x, y, w, h, value, now, sub) {
  const fx = x - 8, fy = y - 15, fw = w + 16, fh = h + (sub ? 34 : 22);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('CREDITS', x + w / 2, fy + 7.5, '#ffe08a', 7);
  ctx.fillStyle = '#16040a'; rrect(ctx, x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,90,0.5)'; ctx.lineWidth = 1; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `15px ${FEVER.font}`; ctx.fillStyle = 'rgba(255,50,60,0.12)'; ctx.fillText('8888', x + w / 2, y + h / 2); ctx.shadowColor = '#ff3a4a'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = '#ff4a5a'; ctx.fillText(String(value).padStart(4, '0'), x + w / 2, y + h / 2); ctx.restore();
  if (sub) text(sub, x + w / 2, y + h + 9, '#e8dcff', 7);
}
function clipScreen() { const S = PACHI.screen; ctx.beginPath(); ctx.roundRect(S.x, S.y, S.w, S.h, S.r); ctx.clip(); }
