'use strict';
// THE SLOTV MACHINE'S STRIP AND ITS BEST WIN (2026-12-26, the user: "slot machine should show the best thing you won after the 3 slots stop,
// add a small little video strip above slot and below the z symbol that plays a little scene each for the grade card you got").
//   THE STRIP     a small screen under the Z emblem, over the reels. While they spin the hero walks along it and gives nothing away
//   BEST WIN      once the last reel stands, the reels dim and the best card you pulled rises out of the middle one, with its name and
//                 rank, for SLOTV.show ms; then the machine goes on as before (blank, burst, fever: pachinko.js)
//   THE SCENES    A and below: a card found on the road · S: the hero cuts through a pack of slimes · SS: a wyvern brought down with a Ki
//                 ball · SSS: the behemoth in a thunderstorm · SSS+: the goddess comes down with the card, and OmegaKingX kneels
// All of it is the game's own art: the clock's pixel sky (daynight.js paintSky), your own hero and the real monsters; effects are square pixels.
const SLOTV = { x: 202, y: 43, w: 236, h: 38, fps: 80, show: b => (b >= 9 ? 5000 : b >= 8 ? 4200 : b >= 7 ? 3800 : b >= 6 ? 3400 : 2200), card: { w: 100, h: 150, cy: 176 }, sky: null };
const slotShown = m => !!(m && m.stopAt && m.t >= m.stopAt && !(m.pk && m.pk.jacked));
const slotBest = m => m.results.find(c => c.tier === m.best) || m.results[0];
{ const base = pachinkoStart; pachinkoStart = m => { base(m); m.stopAt = m.jack; const ms = SLOTV.show(m.best); m.jack += ms; m.intro += ms; }; }
{ const base = pachinkoTick; pachinkoTick = (m, dt) => {
  const r = base(m, dt), at = m.stopAt + 160; if (m.stopAt && m.t - dt < at && m.t >= at) try { fgoalChime(m.best >= 8 ? [523, 659, 784, 1047] : m.best >= 6 ? [523, 659, 784] : [523, 659]); } catch (e) {}
  return r;
}; }
// the cabinet's light while the best win stands: gold, and rainbow for SSS and over; the camera rests
{ const base = cabLight; cabLight = (m, now) => (m && m.results && slotShown(m) ? { a: 'gold', b: m.best >= 8 ? 'rainbow' : 'violet', mix: 0.35 + 0.35 * Math.sin(now / 260), col: '#ffd23f' } : base(m, now)); }
{ const base = pachinkoCamera; pachinkoCamera = (m, now) => { if (!slotShown(m)) base(m, now); }; }

// ---- small tools for the scenes, all in the strip's own pixels (0,0 is its top left; the ground is at y 33)
const slotSky = (ff, night, name, now) => {
  const c = SLOTV.sky || (SLOTV.sky = document.createElement('canvas')), W = SLOTV.w, H = SLOTV.h, key = `${ff}|${Math.floor(now / 100)}`;
  if (c.key !== key) { c.key = key; if (c.width !== W) { c.width = W; c.height = H; } const w0 = SKY.W, h0 = SKY.H, z0 = SKY.hz; SKY.W = W; SKY.H = H; SKY.hz = 24; try { paintSky(c.getContext('2d'), ff, night, { name }, now); } finally { SKY.W = w0; SKY.H = h0; SKY.hz = z0; } }
  ctx.drawImage(c, 0, 0);
};
const slotPx = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const slotHero = (anim, dir, x, y, now, s = 1) => { const pr = GAME.profile; drawPlayerPreview(pr.cls, pr.look, customWlook(GAME, { cls: pr.cls, edit: true }), anim, dir, Math.round(x), Math.round(y), s, now, true); };
function slotMon(sp, anim, dir, x, y, h, now, tier = 0) {
  const B = charBank(sp); if (!B) return; const A = B.anims[anim] || B.anims.walk || B.anims.idle, e = seqFrame(A[dir] || A[2], now, true), r = e && B.frames[e[0]]; if (!r) return;
  const i0 = B.frames[(seqFrame((B.anims.idle[dir] || B.anims.idle[2]), 0, true) || e)[0]] || r, s = h / i0[3], im = img(B.imgs[Math.min(B.imgs.length - 1, tier >= 8 ? 3 : tier >= 6 ? 2 : 0)]);
  drawRec(im, r, Math.round(x - (r[4] + r[2] / 2) * s), Math.round(y - (r[5] + r[3]) * s), false, s);
}
const slotEase = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const slotLerp = (a, b, k) => a + (b - a) * k;
// square sparks flying out of a point, k 0..1
function slotBurst(x, y, k, n, R, cols) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = R * (0.35 + ((i * 37) % 10) / 15) * Math.sqrt(k), s = k < 0.5 ? 2 : 1; slotPx(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + k * k * 6, s, s, cols[i % cols.length]); } }
// a pixel ball of light, radius r
function slotBall(x, y, r, a, b) { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); slotPx(x - w, y + j, w * 2 + 1, 1, a); if (Math.abs(j) < r - 1) { const v = Math.max(0, w - 2); slotPx(x - v, y + j, v * 2 + 1, 1, b); } } }
function slotSlash(x, y, k, col) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 12; i++) { const a = -1.3 + i * 0.22 + k * 0.5, r = 13; slotPx(x + Math.cos(a) * r, y + Math.sin(a) * r, i > 2 && i < 10 ? 2 : 1, 2, i % 3 ? col : '#ffffff'); } }
function slotBolt(x, seed, y1) { let q = x; for (let y = 0; y < y1; y += 3) { const n = q + (((seed * 31 + y * 17) % 7) - 3); slotPx(Math.min(q, n), y, Math.abs(n - q) + 2, 3, '#ffffff'); slotPx(q + 2, y, 1, 3, '#9fd8ff'); q = n; } }
const slotCard = (m, x, y, h, now) => drawCardFront(slotBest(m), x - h / 3, y - h / 2, h * 2 / 3, h, now, { small: true, label: false });

// ---- while the reels spin: the hero walks along the road; faster in a REACH, with question marks drifting by
function slotWait(m, now) {
  const reach = m.reach && m.t > PACHI.stops[2]; slotSky(reach ? 0.6 : 0.3, reach ? 0.6 : 0, reach ? 'DUSK' : 'DAY', now); slotHero('walk', 1, SLOTV.w / 2 - 20 + Math.sin(now / 900) * 8, 34, now * (reach ? 1.8 : 1));
  for (let i = 0; i < 3; i++) { const x = SLOTV.w - ((now / (reach ? 14 : 26) + i * 84) % (SLOTV.w + 20)); ctx.save(); ctx.globalAlpha = 0.9; text('?', x, 14 + (i % 2) * 6 + Math.sin(now / 300 + i) * 2, reach ? '#ff9aa8' : '#ffe9a8', 11); ctx.restore(); }
}
// ---- the scenes: t runs 0 to 1 over the time the best win stands
const SLOT_SCENES = {
  low(m, t, now) {   // a card found on the road
    slotSky(0.3, 0, 'DAY', now); const k = slotEase(t, 0, 0.45), up = slotEase(t, 0.45, 0.65), hx = slotLerp(20, 104, k);
    slotHero(k < 1 ? 'walk' : 'win', k < 1 ? 1 : 2, hx, 34, now); slotCard(m, 128, slotLerp(29, 16, up), slotLerp(12, 26, up), now); slotBurst(128, 16, (t - 0.55) / 0.45, 14, 22, ['#ffe08a', '#ffffff', '#ffb84a']);
  },
  s(m, t, now) {   // three slimes, one dash, a rain of coins
    slotSky(0.58, 0.25, 'DUSK', now); const k = slotEase(t, 0.3, 0.52), hx = slotLerp(34, 184, k), dash = k > 0 && k < 1;
    [96, 126, 156].forEach((x, i) => { const hitAt = 0.36 + i * 0.05, d = (t - hitAt) / 0.4, hop = Math.abs(Math.sin(now / 170 + i)) * 5; if (t < hitAt) slotMon('006', 'walk', 3, x + (1 - slotEase(t, 0, 0.26)) * 90, 34 - hop, 13, now); else { slotSlash(x, 26, d * 2.4, '#fff2b0'); slotBurst(x, 27, d, 10, 20, ['#8ad0ff', '#ffffff', '#ffd23f']); for (let j = 0; j < 3; j++) { const q = Math.min(1, Math.max(0, d)); slotPx(x - 7 + j * 6, 30 - Math.sin(q * Math.PI) * (12 + j * 4), 3, 3, '#ffd23f'); slotPx(x - 7 + j * 6, 30 - Math.sin(q * Math.PI) * (12 + j * 4), 1, 1, '#fff6c8'); } } });
    if (dash) for (let i = 1; i < 5; i++) slotPx(hx - 8 - i * 7, 22 + (i % 3) * 3, 8, 1, i % 2 ? '#ffffff' : '#ffe08a');
    slotHero(dash ? 'atk1' : t < 0.3 ? 'idle' : 'win', t > 0.56 ? 2 : 1, hx, 34, now); if (t > 0.6) slotCard(m, 216, 18, slotLerp(8, 28, slotEase(t, 0.6, 0.75)), now);
  },
  ss(m, t, now) {   // a wyvern in the night, and a ball of Ki
    slotSky(0.78, 1, 'NIGHT', now); const come = slotEase(t, 0, 0.25), fly = slotEase(t, 0.46, 0.58), boom = (t - 0.58) / 0.34, wx = slotLerp(270, 176, come), wy = 30 + Math.sin(now / 240) * 2 + (boom > 0 ? Math.min(6, boom * 14) : 0);
    if (boom < 0.55) { ctx.save(); if (boom > 0) ctx.globalAlpha = Math.max(0, 1 - boom * 1.8); slotMon('024', boom > 0 ? 'hurt' : t > 0.25 ? 'attack' : 'walk', 3, wx, wy, 30, now, 6); ctx.restore(); }
    if (t > 0.2 && t < 0.46) { const r = Math.round(1 + slotEase(t, 0.2, 0.44) * 6); slotBall(50, 9, r, '#7ac8ff', '#ffffff'); for (let i = 0; i < 8; i++) { const q = (now / 500 + i / 8) % 1, a = i * 0.8; slotPx(50 + Math.cos(a) * 22 * (1 - q), 10 + Math.sin(a) * 14 * (1 - q), 1, 1, '#bfe8ff'); } }
    if (t >= 0.46 && t < 0.58) { const x = slotLerp(58, 168, fly), y = slotLerp(12, 20, fly); for (let i = 1; i < 6; i++) slotPx(x - i * 7, y - 2 + (i % 2) * 3, 6, 2, i < 3 ? '#bfe8ff' : '#5aa0e8'); slotBall(x, y, 7, '#7ac8ff', '#ffffff'); }
    if (boom > 0 && boom < 0.12) slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(255,255,255,0.75)'); slotBurst(174, 20, boom, 34, 46, ['#ffffff', '#7ac8ff', '#ffd23f', '#ff8a4a']);
    slotHero(t < 0.46 ? 'cast' : t < 0.62 ? 'atk2' : 'win', t > 0.66 ? 2 : 1, 50, 34, now); if (t > 0.7) slotCard(m, 176, 18, slotLerp(8, 28, slotEase(t, 0.7, 0.82)), now);
  },
  sss(m, t, now) {   // the behemoth in the storm: three leaps, three blades of light
    slotSky(0.8, 1, 'NIGHT', now); slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(40,10,60,0.35)'); const rise = slotEase(t, 0.02, 0.24), end = (t - 0.66) / 0.3, shake = t < 0.24 || (t > 0.4 && t < 0.72) ? Math.round(Math.sin(now / 18)) : 0;
    ctx.save(); ctx.translate(shake, 0); if (end < 0.7) { ctx.save(); if (end > 0) ctx.globalAlpha = Math.max(0, 1 - end * 1.5); slotMon('001', end > 0 ? 'hurt' : t > 0.24 ? 'attack' : 'walk', 3, 182, slotLerp(74, 36, rise) + (end > 0 ? end * 12 : 0), 36, now, 8); ctx.restore(); }
    for (let i = 0; i < 4; i++) { const at = 0.14 + i * 0.17; if (t > at && t < at + 0.035) { slotPx(0, 0, SLOTV.w, SLOTV.h, 'rgba(200,220,255,0.35)'); slotBolt(60 + i * 44, i + 3, 30); } }
    let hx = 44, hy = 34, an = 'idle'; for (let i = 0; i < 3; i++) { const a = 0.32 + i * 0.12, q = (t - a) / 0.12; if (q > 0 && q < 1) { hx = i % 2 ? slotLerp(206, 146, q) : slotLerp(i ? 146 : 44, i ? 206 : 206, q); hy = 34 - Math.sin(q * Math.PI) * 18; an = 'atk3'; slotSlash(178, 18, q, ['#ffd23f', '#ff9ae0', '#9fe8ff'][i]); } else if (q >= 1) hx = i % 2 ? 146 : 206; }
    if (t > 0.7) an = 'win'; for (let i = 0; i < 3; i++) { const a = now / 260 + i * 2.1, s = ['#ffd23f', '#ff9ae0', '#9fe8ff'][i]; slotPx(hx + Math.cos(a) * 13, hy - 16 + Math.sin(a) * 6, 2, 7, s); slotPx(hx + Math.cos(a) * 13, hy - 18 + Math.sin(a) * 6, 1, 2, '#ffffff'); }
    slotHero(an, t > 0.7 ? 2 : t > 0.44 && t < 0.56 ? 3 : 1, hx, hy, now); slotBurst(182, 18, end, 44, 60, ['#ffffff', '#ffd23f', '#ff6a4a', '#c08aff']); ctx.restore(); if (t > 0.76) slotCard(m, 120, 18, slotLerp(8, 30, slotEase(t, 0.76, 0.88)), now);
  },
  god(m, t, now) {   // the sky opens
    const k = slotEase(t, 0.02, 0.3); slotSky(0.72, 1, 'NIGHT', now); ctx.save(); ctx.globalAlpha = 0.34 * k; slotPx(0, 0, SLOTV.w, SLOTV.h, '#ffcf6a'); for (let i = 0; i < 24; i++) slotPx(i * 10, 0, 10, SLOTV.h, `hsl(${(i * 15 + Math.floor(now / 90) * 6) % 360},85%,66%)`); ctx.restore();
    const cx = 118, w = Math.round(6 + 34 * k); for (let y = 0; y < 34; y += 2) slotPx(cx - w / 2 - y * 0.35, y, w + y * 0.7, 2, `rgba(255,246,200,${0.6 * k})`); for (let i = 0; i < 22; i++) { const q = (now / 1300 + i * 0.137) % 1; slotPx(cx - 60 + ((i * 53) % 120), 34 - q * 34, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffe08a' : '#ffffff'); }
    const down = slotEase(t, 0.14, 0.42), B = typeof goddessBank === 'function' && goddessBank(8); if (B && B.anims.idle) { const e = seqFrame(B.anims.idle[2] || B.anims.idle.find(q => q && q.length), now, true), r = e && B.frames[e[0]]; if (r) { const s = 30 / r[3], y = slotLerp(-34, 0, down) + Math.sin(now / 420); ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(cx - r[2] * s / 2), Math.round(y), r[2] * s, r[3] * s); } }
    const ox = slotLerp(262, 190, slotEase(t, 0.24, 0.48)); slotMon('omega', t < 0.48 ? 'walk' : t < 0.56 ? 'idle' : 'down', 3, ox, 35, 27, now, 9);
    const give = slotEase(t, 0.56, 0.76), hx = 52; slotHero(t < 0.56 ? 'idle' : 'win', t < 0.56 ? 1 : 2, hx, 34 - Math.round(give * 3), now); if (t > 0.5) { const x = slotLerp(cx, hx + 26, give), y = slotLerp(20, 17, give) - Math.sin(give * Math.PI) * 6; slotCard(m, x, y, slotLerp(12, 32, give), now); slotBurst(x, y, ((t - 0.74) / 0.26), 40, 54, ['#ffffff', '#ffd23f', '#ff9ae0', '#9fe8ff', '#a8f0b0']); }
  },
};
const slotScene = b => (b >= 9 ? 'god' : b >= 8 ? 'sss' : b >= 7 ? 'ss' : b >= 6 ? 's' : 'low');
// ---- the strip itself: a dark glass in a chrome and gold rim like the machine's own, film holes along both ends
function drawSlotStrip(m, now) {
  const { x, y, w, h } = SLOTV, col = slotShown(m) ? rankSolid(m.best) : '#8ad0ff'; ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, x - 15, y - 5, w + 30, h + 11, 7); ctx.fill(); ctx.fillStyle = cabChrome(ctx, x - 13, y - 4, x + w + 13, y + h + 4); rrect(ctx, x - 13, y - 4, w + 26, h + 8, 6); ctx.fill();
  ctx.fillStyle = '#0a0614'; rrect(ctx, x - 11, y - 2, w + 22, h + 4, 4); ctx.fill(); ctx.strokeStyle = cabGold(ctx, x, y, x + w, y); ctx.lineWidth = 1; rrect(ctx, x - 13, y - 4, w + 26, h + 8, 6); ctx.stroke();
  const roll = Math.floor(now / SLOTV.fps) % 7; for (const hx of [x - 8, x + w + 3]) { ctx.save(); ctx.beginPath(); ctx.rect(hx, y - 1, 5, h + 2); ctx.clip(); for (let i = -1; i < 7; i++) { ctx.fillStyle = hexA(col.startsWith('#') ? col : '#ffffff', 0.85); ctx.fillRect(hx, y + i * 7 + roll, 5, 4); } ctx.restore(); }
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); ctx.imageSmoothingEnabled = false;
  try { if (slotShown(m)) SLOT_SCENES[slotScene(m.best)](m, Math.min(1, (m.t - m.stopAt) / SLOTV.show(m.best)), now); else slotWait(m, now); } catch (e) { if (!drawSlotStrip.warned) { drawSlotStrip.warned = true; console.warn('slot strip', e); } }
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(0, 0, w, 5); ctx.restore();
}
// ---- the best win: the card out of the middle reel, its rank and name on plates to both sides
function drawSlotBest(m, now) {
  const S = PACHI.screen, C = SLOTV.card, c = slotBest(m), t = m.t - m.stopAt, k = Math.min(1, t / 420), e = 1 - Math.pow(1 - k, 3), cx = VW / 2, s = 0.45 + 0.55 * e + 0.05 * Math.sin(k * Math.PI);
  ctx.fillStyle = `rgba(6,3,16,${0.68 * k})`; ctx.fillRect(S.x, SLOTV.y + SLOTV.h + 5, S.w, S.y + S.h - SLOTV.y - SLOTV.h - 5);
  ctx.save(); ctx.beginPath(); ctx.rect(S.x, SLOTV.y + SLOTV.h + 5, S.w, S.h); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, C.cy, 20, cx, C.cy, 150); g.addColorStop(0, hexA(rankSolid(c.tier), 0.55 * k)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 160, C.cy - 110, 320, 220); ctx.restore();
  ctx.save(); ctx.translate(cx, C.cy + (1 - e) * 20); ctx.scale(s * C.h / 186, s * C.h / 186); drawCardFront(c, -62, -93, 124, 186, now, { sel: true, detail: true }); ctx.restore();   // (drawn at the size its text is laid out for)
  if (t < 260) return; const a = Math.min(1, (t - 260) / 220), nm = cardName(c), L = wrap(nm, 132, 12).slice(0, 2); ctx.save(); ctx.globalAlpha *= a;
  // (2026-12-26, the user: "fix sss letter spilling past the reel") both sides stand in the middle of their reel, sx away, and fit its width with their outline
  const sx = PACHI.reelW + PACHI.reelGap, sw = PACHI.reelW - 14;
  text('BEST WIN', cx - sx, C.cy - 34, '#ffe9a8', 13); ctx.font = `44px ${FEVER.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const str = RANKS[c.tier], z = Math.min(1, sw / (ctx.measureText(str).width + 8)); ctx.translate(cx - sx, C.cy + 6); ctx.scale(z, z); ctx.strokeStyle = '#10040c'; ctx.lineWidth = 8; ctx.strokeText(str, 0, 0); ctx.fillStyle = rankColor(c.tier, now); ctx.fillText(str, 0, 0); ctx.restore();
  ctx.save(); ctx.globalAlpha *= a; L.forEach((q, i) => text(q, cx + sx, C.cy - (L.length - 1) * 8 + i * 16 - 6, '#ffffff', fitSize(q, sw, 12, 8))); const n = m.results.length; if (n > 1) text(`best of ${m.all ? m.all.length : n}`, cx + sx, C.cy + L.length * 8 + 10, '#ffe9a8', 8.5); ctx.restore();
}
