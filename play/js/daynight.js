'use strict';
// Day and night. A full day is 12 minutes of play (kept on the profile as pr.clock, so it carries on after saving):
// day 06:00–19:12, dusk until 21:36, night until 04:05, then dawn. At night (nightK → 1) the Wilds turn dangerous and
// rich: monsters hit 30% harder and take 25% less damage, they appear twice as fast and in twice the numbers, black
// holes tear open twice as often, and drops (cards, gear, goods, meat) are 60% more likely, gold +30%. The world
// darkens to a deep blue with lamp posts and the hero carrying their own small pool of light.

const DAY = { len: 720000, dusk: 0.55, night: 0.65, dawn: 0.92, start: 0.08 };
const NIGHT = { dmg: 0.3, guard: 0.25, spawn: 2, pop: 2, holes: 2, drops: 1.6, gold: 1.3 };
function dayPhase(pr) { return ((pr && pr.clock != null ? pr.clock : DAY.start * DAY.len) / DAY.len) % 1; }
// 0 by day, 1 at night, easing through dusk and dawn
function nightK(pr) {
  const f = dayPhase(pr);
  if (f < DAY.dusk) return 0;
  if (f < DAY.night) return (f - DAY.dusk) / (DAY.night - DAY.dusk);
  if (f < DAY.dawn) return 1;
  return 1 - (f - DAY.dawn) / (1 - DAY.dawn);
}
const isNight = pr => nightK(pr) > 0.5;
const nightNow = () => window.GAME && GAME.profile ? nightK(GAME.profile) : 0;
// how much a night bonus applies right now: 1 by day, `full` at the dead of night
// LIST2 decision 3 (gentle, 2026-11-28): below Lv NIGHT_CALM.lv the night only looks like night: no stronger foes, no extra
// spawns or black holes (and so no night loot bonus either; every caller of nightMul is one of those boosts)
const NIGHT_CALM = { lv: 5 };
const nightCalm = pr => !!pr && (pr.lv || 1) < NIGHT_CALM.lv;
const nightMul = full => (window.GAME && nightCalm(GAME.profile) ? 1 : 1 + (full - 1) * nightNow());
function clockText(pr) {
  const h = (dayPhase(pr) * 24 + 6) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
function dayTick(game, w, dt) {
  const pr = game.profile; if (!pr) return;
  if (pr.clock == null) pr.clock = DAY.start * DAY.len;
  const was = isNight(pr);
  if (pr.clock + dt >= DAY.len) pr.day = (pr.day || 0) + 1;   // a new day (the rent counts these)
  pr.clock = (pr.clock + dt) % DAY.len;
  const now = isNight(pr);
  if (now && !was) game.toast(nightCalm(pr) ? `Night falls — a calm one: the Wilds stay gentle for you until Lv ${NIGHT_CALM.lv}` : 'Night falls — monsters grow stronger and bolder, but they carry more loot', '#9fb8ff');
  if (!now && was) game.toast('Dawn breaks — the Wilds grow calmer', '#ffe9a8');
}
// the darkness: a blue veil over the world with soft holes of light around the hero and every lit lamp; a warm
// glow at dusk and dawn
const DARK = document.createElement('canvas');
// (the veil's own resolution: pixels per game pixel, at most RES; rockcaves.js uses it too)
const DARK_RES = 1, DUSK_LIGHT = { on: true, a: 0.11, col: 'rgb(255,133,0)' };
function drawDayNight(w, cam, now) {
  if (!w || (w.interior && !w.dimFarm) || w.cave || (w.rift && w.rift.oraid)) return;   // (the online raid's castle hall and crypt are indoors, lit by torches: 2026-12-23)
  const pr = GAME.profile, k = nightK(pr), f = dayPhase(pr);
  const warm = f > DAY.dusk - 0.04 && f < DAY.night + 0.02 ? 1 - Math.abs((f - (DAY.dusk + DAY.night) / 2) / 0.07) : f > DAY.dawn - 0.02 ? 1 - Math.abs((f - (DAY.dawn + 1) / 2) / 0.05) : 0;
  // (LAG REPORT 4UX4EW, 2026-12-26: soft light makes a phone's chip read the whole screen back; on a phone or with PERFORMANCE Fast it is one
  // plain layer, DUSK_LIGHT, fitted to the lands' colours, and none at the lowest effects)
  const low = typeof QL !== 'undefined' && QL.lv >= 3;
  if (warm > 0 && !low && DUSK_LIGHT.on && (SET.fast || (typeof TOUCH !== 'undefined' && TOUCH.on))) { ctx.save(); ctx.globalAlpha = DUSK_LIGHT.a * Math.min(1, warm); ctx.fillStyle = DUSK_LIGHT.col; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  else if (warm > 0 && !low) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,140,60,${0.45 * Math.min(1, warm)})`; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  if (k <= 0.01) return;
  // (LAG REPORT XFVKAU, 2026-12-07: the veil is a flat colour with soft round holes, so it is drawn at one pixel per game pixel and
  // put down scaled up smoothly: the same look, a quarter or less of the pixels cleared, filled and cut every frame)
  const DR = Math.min(RES, DARK_RES);
  if (DARK.width !== VW * DR) { DARK.width = VW * DR; DARK.height = VH * DR; }
  const g = DARK.getContext('2d'); g.setTransform(DR, 0, 0, DR, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH);
  g.fillStyle = `rgba(10,16,52,${0.62 * k})`; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out';
  const Z = w.zoom || ZOOM, hole = (wx, wy, r, a) => {
    const x = (wx - cam.x) * Z, y = (wy - cam.y) * Z; if (x < -r || y < -r || x > VW + r || y > VH + r) return;
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const p = w.player; hole(p.x, p.y - 14, 70 * Z / 1.5, 0.85);
  // (2026-11-27, improvement list B10) the lamp posts are found once per world, not by scanning every object every frame;
  // looked for again when the object list is replaced or changes length, and every 2 s in case one was swapped in place
  const OB = w.objects || [];
  if (w._lampSrc !== OB || w._lampN !== OB.length || !(now - w._lampT < 2000)) { w._lampSrc = OB; w._lampN = OB.length; w._lampT = now; w._lampAll = OB.filter(o => o.bank === '006'); }
  const lamps = w._lampAll.filter(o => o.fi !== 1);
  for (const o of lamps) hole(o.x, o.bottom - 40, 55 * Z / 1.5, 0.9);
  if (typeof campSpots === 'function' && !w.dimFarm) for (const S of campSpots()) hole(S.fire.x, S.fire.y - 6, 60 * Z / 1.5, 0.9);   // every town's campfire
  { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(DARK, 0, 0, VW, VH); ctx.imageSmoothingEnabled = sm; }
  // the lamps' own warm glow
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const o of lamps) {
    const x = (o.x - cam.x) * Z, y = (o.bottom - 40 - cam.y) * Z; if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, 26 * Z / 1.5); rg.addColorStop(0, `rgba(255,220,140,${0.45 * k})`); rg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 26 * Z / 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// the day/night sky under the area name, in pixel art: a wide window onto the sky of the hour — colours through dawn, day,
// sunset and night; the sun arcing across with its glow (orange near the horizon), a crescent moon by night; clouds
// drifting by day, stars twinkling and now and then a shooting star by night; two layers of hills with pines, and
// fireflies at dusk. Since 2026-12-03 it sits inside the area banner (drawClock below), its ends fading with the plate
const PHASES = [
  { name: 'DAWN', from: DAY.dawn - 1, to: 0.06, col: '#ffc08a', sky: ['#6a7ad8', '#ffb07a'] },
  { name: 'DAY', from: 0.06, to: DAY.dusk, col: '#ffe08a', sky: ['#4aa8f0', '#bfe8ff'] },
  { name: 'DUSK', from: DAY.dusk, to: DAY.night, col: '#ff9a6a', sky: ['#5a3a8a', '#ff8a5a'] },
  { name: 'NIGHT', from: DAY.night, to: DAY.dawn, col: '#a8b8ff', sky: ['#070b26', '#1e2a64'] },
];
function dayPhaseInfo(pr) {
  const f = dayPhase(pr), ff = f >= DAY.dawn ? f - 1 : f;
  const P = PHASES.find(p => ff >= p.from && ff < p.to) || PHASES[1];
  return { P, f, ff, k: (ff - P.from) / (P.to - P.from) };
}
const SKY_KEYS = [   // [phase (from dawn's start), sky top, horizon]
  [-0.08, '#1a1a4a', '#e07a6a'], [0.02, '#6aa0e8', '#ffd0a0'], [0.1, '#3a98f0', '#bfe8ff'], [0.5, '#3a98f0', '#bfe8ff'],
  [0.57, '#4a3a8a', '#ff8a5a'], [0.64, '#141a4a', '#3a2a6a'], [0.7, '#060a24', '#16204a'], [0.88, '#060a24', '#16204a'], [0.92, '#1a1a4a', '#e07a6a'],
];
function skyAt(ff) {
  for (let i = 1; i < SKY_KEYS.length; i++) { const [f1, t1, b1] = SKY_KEYS[i], [f0, t0, b0] = SKY_KEYS[i - 1];
    if (ff <= f1) { const k = (ff - f0) / (f1 - f0); return [mixCol(t0, t1, k), mixCol(b0, b1, k)]; } }
  return [SKY_KEYS[0][1], SKY_KEYS[0][2]];
}
// The sky is painted as pixel art: one canvas pixel per game pixel, square blocks only (no smooth gradients or soft
// circles), then drawn up without smoothing so it sits with the game's sprites.
const SKY = { W: 120, H: 24, hz: 16, repaint: 100 };
const SKYC = document.createElement('canvas'); SKYC.width = SKY.W; SKYC.height = SKY.H;
const CLOUD = ['  ####    ', ' ######## ', '##########', ' ######## '];
const PINE = [1, 1, 3, 3, 5, 5, 7];
const DISC = [[-1, 1], [-2, 2], [-3, 3], [-3, 3], [-3, 3], [-2, 2], [-1, 1]];   // a radius-3 pixel disc, row by row
function paintSky(g, ff, nk, P, now) {
  const { W, H, hz } = SKY, [top, bot] = skyAt(ff), dusky = P.name === 'DUSK' || P.name === 'DAWN';
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
  // banded sky, dithered where the bands meet
  const bands = 6, bh = hz / bands;
  for (let b = 0; b < bands; b++) {
    const c = mixCol(top, bot, b / (bands - 1)); g.fillStyle = c; g.fillRect(0, Math.round(b * bh), W, Math.ceil(bh) + 1);
    if (b < bands - 1) { const c2 = mixCol(top, bot, (b + 1) / (bands - 1)), y = Math.round((b + 1) * bh) - 1; g.fillStyle = c2; for (let x = (y & 1); x < W; x += 2) g.fillRect(x, y, 1, 1); }
  }
  // stars, one twinkling at a time, and now and then a shooting star
  if (nk > 0.2) {
    for (let i = 0; i < 22; i++) { const sx = (i * 37 + 5) % W, sy = (i * 11 + 2) % (hz - 3); if (Math.sin(now / (500 + i * 37) + i) < -0.6) continue;
      px(sx, sy, i % 5 ? '#ffffff' : '#ffe8a0'); if (i % 7 === 0 && Math.sin(now / 300 + i) > 0.7) { px(sx - 1, sy, '#9fb0ff'); px(sx + 1, sy, '#9fb0ff'); px(sx, sy - 1, '#9fb0ff'); px(sx, sy + 1, '#9fb0ff'); } }
    const sk = (now % 7000) / 7000; if (sk < 0.1) { const q = sk / 0.1, fx = 20 + q * 60, fy = 2 + q * 6; for (let t = 0; t < 4; t++) px(fx - t * 2, fy - t, t ? '#9fb0ff' : '#ffffff'); }
  }
  // the sun: a pixel disc with a dithered glow, gold by day and orange near the horizon
  const su = (ff + 0.03) / 0.65;
  if (su > -0.05 && su < 1.05) {
    const arc = Math.sin(Math.max(0, Math.min(1, su)) * Math.PI), sx = Math.round(6 + su * (W - 12)), sy = Math.round(hz + 1 - arc * (hz - 5)), low = arc < 0.35;
    const glow = mixCol(bot, '#fff6c0', 0.45); g.fillStyle = glow;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const r = dx * dx + dy * dy; if (r > 16 && r <= 30 && ((dx + dy) & 1) === 0) g.fillRect(sx + dx, sy + dy, 1, 1); }
    DISC.forEach(([a, b], i) => { g.fillStyle = low ? '#ff8a3a' : '#ffd040'; g.fillRect(sx + a, sy - 3 + i, b - a + 1, 1); });
    DISC.slice(1, 5).forEach(([a, b], i) => { g.fillStyle = low ? '#ffc070' : '#fff6c0'; g.fillRect(sx + a + 1, sy - 2 + i, Math.max(1, b - a - 1), 1); });
  }
  // the moon: a pixel crescent
  const mu = ((ff - 0.58 + 1) % 1) / 0.42;
  if (mu >= 0 && mu <= 1) {
    const mx = Math.round(6 + mu * (W - 12)), my = Math.round(hz + 1 - Math.sin(mu * Math.PI) * (hz - 5));
    DISC.forEach(([a, b], i) => { g.fillStyle = '#eef0ff'; g.fillRect(mx + a, my - 3 + i, b - a + 1, 1); });
    DISC.forEach(([a, b], i) => { g.fillStyle = mixCol(top, bot, 0.25); g.fillRect(mx + a + 2, my - 4 + i, b - a + 1, 1); });   // the shadow bite
  }
  // clouds drifting (warm at dusk and dawn, dim by night)
  const cl = dusky ? '#ffd8c0' : mixCol('#ffffff', top, nk * 0.7), cs = mixCol(cl, top, 0.35);
  for (let i = 0; i < 3; i++) {
    const cx = Math.round(((now / (220 + i * 90) + i * 47) % (W + 24)) - 12), cy = 2 + i * 3;
    CLOUD.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') px(cx + rx, cy + ry, ry === CLOUD.length - 1 ? cs : cl); });
  }
  // far hills: stepped, with a light rim
  const far = nk > 0.5 ? '#1a2a5a' : dusky ? '#6a5a7a' : '#6ab06a', farHi = mixCol(far, '#ffffff', 0.25);
  for (let x = 0; x < W; x++) { const h = Math.round(3 + Math.sin(x * 0.09 + 1) * 2 + Math.sin(x * 0.23) * 1); g.fillStyle = far; g.fillRect(x, hz - h, 1, h + 2); px(x, hz - h, farHi); }
  // the near ground with pines
  const near = nk > 0.5 ? '#0a1430' : dusky ? '#3a3a4a' : '#3a8a3a', nearHi = mixCol(near, '#ffffff', 0.18), trunk = mixCol(near, '#000000', 0.4);
  g.fillStyle = near; g.fillRect(0, hz + 2, W, H - hz - 2); g.fillStyle = nearHi; g.fillRect(0, hz + 2, W, 1);
  // (the right-hand pines keep to the right edge whatever the sky's width: 98, 106, 113 at the old 120)
  for (const tx of [8, 14, W - 22, W - 14, W - 7]) {
    PINE.forEach((w2, i) => { g.fillStyle = near; g.fillRect(tx - (w2 >> 1), hz - 5 + i, w2, 1); });
    g.fillStyle = nearHi; g.fillRect(tx, hz - 5, 1, 2); g.fillStyle = trunk; g.fillRect(tx, hz + 2, 1, 2);
  }
  if (nk > 0.2 || dusky) for (let i = 0; i < 6; i++) { const q = (now / 2200 + i * 0.37) % 1; if (Math.sin(q * Math.PI) < 0.4) continue; px(10 + (i * 19) % (W - 20), hz - 1 - Math.floor(q * 5), '#e8ff8a'); }
}
// CLOCK IN THE AREA BANNER (2026-12-03, the user: "the night and day timer frame needs redesign", then "frames arnt what im
// looking for", "the timer isnt blending with the banner", and chose option G "with out the diamond on the edges", BUILD IT).
// The area banner grows to hold the clock: the area's name on top, the little sky across its middle (its two ends fading out
// with the plate), and the time ◆ phase under it, all on the banner's own dark plate between its two gold hairlines (the
// look of hud.js drawAreaRibbon, which is not drawn while this is). Pictures: tools/art/clock/mockups/optionG2_*.png.
// Everything that used to sit at fixed heights under the clock (rent, the night's rules, the event strip, the event pill,
// the message pills, the event banner) now follows HUD_TOP: the clock sets where its foot is, and each row is placed under
// the last one, so nothing can overlap.
const CLOCK_BN = { y: 4, h: 46, minW: 160, maxW: 260, skyH: 20, skyY: 14, rowY: 39.5, plate: 'rgba(26,17,11,0.88)', ink: '#f4ecd8', dia: '#e8be64', fade: 0.18 };
const HUD_TOP = { y: 70, t: -1e9, left: 999, lowL: 999, low: 0 };
// the sky's spot this frame (rainyday.js draws its drizzle there)
const CLOCK_SKY = { x: 0, y: 0, w: 0, h: 0 };
const hudTopOn = () => performance.now() - HUD_TOP.t < 250;
// one row under the clock: a small plate with square corners (dark outline, coloured edge, dark inside) and 7 px words
// ONE STRIP (2026-12-27, the user: "events that pop up below the timer should be 1 strip not multiple and rotate through the strips in slow
// intervals"): every line asked for in a frame is gathered; one of them shows, HUD_STRIP.each ms at a time, softly changing. A new line
// shows at once, then they take turns. (Known by its words without the numbers, so a countdown is one line.)
const HUD_STRIP = { each: 6000, fade: 350, next: [], list: [], key: '', at: 0, seen: new Set() };
function hudTopPlate(str, col, edge, alpha = 1) { if (HUD_STRIP.next.length > 20) HUD_STRIP.next = []; HUD_STRIP.next.push({ str: String(str), col, edge, alpha, key: String(str).replace(/[\d.,:%]+/g, '') }); return Math.round(HUD_TOP.y); }
function hudStripDraw() {
  const S = HUD_STRIP, now = performance.now(), L = S.list = S.next; S.next = [];
  if (!L.length) { S.key = ''; S.seen.clear(); return; }
  if (!S.seen.size) for (const e of L) S.seen.add(e.key);   // (several at once: they simply take turns)
  const fresh = L.find(e => !S.seen.has(e.key)), keys = new Set(L.map(e => e.key)); let i = L.findIndex(e => e.key === S.key);
  for (const k of S.seen) if (!keys.has(k)) S.seen.delete(k);
  if (i < 0 || (fresh && now - S.at > 1500)) { i = fresh ? L.indexOf(fresh) : 0; S.at = now; }
  else if (L.length > 1 && now - S.at > S.each) { i = (i + 1) % L.length; S.at = now; }
  const E = L[i]; S.key = E.key; S.seen.add(E.key);
  const t = now - S.at, k = L.length > 1 ? Math.min(1, t / S.fade, Math.max(0, (S.each - t) / S.fade)) : Math.min(1, t / S.fade);
  hudStripPlate(E.str, E.col, E.edge, E.alpha * Math.max(0, k));
}
function hudStripPlate(str, col, edge, alpha = 1) {
  const size = 7, w = Math.round(textW(str, size) + 14), x = Math.round(VW / 2 - w / 2), y = Math.round(HUD_TOP.y);
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#1a0e06'; ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = edge; ctx.fillRect(x + 1, y + 1, w - 2, 10);
  ctx.fillStyle = 'rgba(18,10,14,0.94)'; ctx.fillRect(x + 2, y + 2, w - 4, 8);
  text(str, VW / 2, y + 6.2, col, size);
  ctx.restore();
  if (y > 64) HUD_TOP.left = Math.min(HUD_TOP.left, x);   // (how far left the lower rows reach: buffbar.js keeps its columns clear)
  HUD_TOP.y = y + 14;
  return y;
}
// the sky with its two ends faded the way the banner's plate fades (an alpha mask over the pixel sky; its pixels stay square)
const SKYM = document.createElement('canvas');
function clockSky(w, h, now, pr) {
  const { P, ff } = dayPhaseInfo(pr), nk = nightK(pr);
  if (SKYC.width !== w || SKYC.height !== h) { SKYC.width = w; SKYC.height = h; SKYM.width = w; SKYM.height = h; SKYC._at = -1e9; }
  if (!(now - SKYC._at < SKY.repaint)) {
    SKYC._at = now;
    // (paintSky reads its size from SKY: set to this width for the moment)
    const sw = SKY.W, sh = SKY.H, sz = SKY.hz; SKY.W = w; SKY.H = h; SKY.hz = Math.round(h * 2 / 3);
    try { paintSky(SKYC.getContext('2d'), ff, nk, P, now); } finally { SKY.W = sw; SKY.H = sh; SKY.hz = sz; }
    const g = SKYM.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.drawImage(SKYC, 0, 0);
    const m = g.createLinearGradient(0, 0, w, 0), f = CLOCK_BN.fade;
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(f, '#000'); m.addColorStop(1 - f, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }
  return SKYM;
}
function drawClock(now) {
  const pr = GAME.profile; if (!pr) return;
  const B = CLOCK_BN, { P } = dayPhaseInfo(pr), nk = nightK(pr), ct = clockText(pr);
  // (2026-12-07: on touch the ☰ and ⛶ buttons stand at game x 227-252, touch.js; a long area name such as "Verdant Fields ·
  // Mossy Ford (20/20)" ran under them. There the name fits beside them: a little smaller first, then the area part alone.)
  let name = (GAME.world && GAME.world.name) || '', ns = 7.5;
  if (typeof TOUCH !== 'undefined' && TOUCH.on) {
    const room = (VW / 2 - 256) * 2;
    if (textW(name, ns) > room) ns = 7;
    if (textW(name, ns) > room && name.includes(' · ')) name = name.split(' · ').slice(1).join(' · ');
  }
  const w = Math.round(Math.max(B.minW, Math.min(B.maxW, textW(name, ns) + 34))), x = VW / 2 - w / 2, y = B.y, h = B.h;
  const sw = w - 30, sx = Math.round(VW / 2 - sw / 2), sy = y + B.skyY;
  // the banner: its plate (with the ribbon's soft shadow), the two gold hairlines, the name, and the time ◆ phase row
  const banner = () => {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 3 * RES; ctx.shadowOffsetY = 1 * RES;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(26,17,11,0)'); g.addColorStop(0.15, B.plate); g.addColorStop(0.85, B.plate); g.addColorStop(1, 'rgba(26,17,11,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
    const lg = ctx.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, 'rgba(232,190,100,0)'); lg.addColorStop(0.5, 'rgba(232,190,100,0.9)'); lg.addColorStop(1, 'rgba(232,190,100,0)');
    ctx.fillStyle = lg; ctx.fillRect(x, y, w, 0.8); ctx.fillRect(x, y + h - 0.8, w, 0.8);
    text(name, VW / 2, y + 7.4, B.ink, ns);
    text(ct, VW / 2 - 16, y + B.rowY, B.ink, 8);
    ctx.fillStyle = B.dia; ctx.save(); ctx.translate(VW / 2 + 4, y + B.rowY); ctx.rotate(Math.PI / 4); ctx.fillRect(-1.6, -1.6, 3.2, 3.2); ctx.restore();
    text(P.name, VW / 2 + 24, y + B.rowY + 0.2, P.col, 7);
  };
  // HUD LAYER: the banner is kept as one picture per name, time and phase (hudbake.js hlBake) and the sky is drawn over it fresh
  if (!(typeof hlBake === 'function' && hlBake('clock', 'clkG|' + name + '|' + ns + '|' + w + '|' + ct + '|' + P.name + '|' + P.col, x - 4, y - 4, w + 8, h + 8, 4, banner))) banner();
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(clockSky(sw, B.skyH, now, pr), sx, sy); ctx.restore();
  CLOCK_SKY.x = sx; CLOCK_SKY.y = sy; CLOCK_SKY.w = sw; CLOCK_SKY.h = B.skyH;
  // the rows under it start here
  HUD_TOP.foot = y + h + 2; HUD_TOP.half = w / 2;   // (hud.js worldTag keeps the world's name signs out from under the clock)
  HUD_TOP.low = HUD_TOP.y; HUD_TOP.lowL = HUD_TOP.left; HUD_TOP.left = VW; HUD_TOP.y = y + h + 3; HUD_TOP.t = performance.now(); HUD_TOP.cardSet = false;   // (unlocks.js drawGoalCard)
  hudStripDraw();
  // what night means
  if (nk > 0.5) {
    const nl = nightCalm(pr) ? `☾ NIGHT · calm until Lv ${NIGHT_CALM.lv}` : `☾ foes ×${(1 + NIGHT.dmg).toFixed(1)} · spawns ×${NIGHT.spawn} · loot ×${NIGHT.drops}`;
    hudTopPlate(nl, '#c8d4ff', '#5a6ab8', Math.min(1, (nk - 0.5) * 4));
  }
  // the rent: owed (red) or coming up within 5 days
  const R = pr.rent;
  if (R && !R.owned && !R.paused && (R.owed || (R.due != null && R.due - (pr.day || 0) <= 5))) {
    const away = R.lordNext != null && typeof gameNow === 'function' ? Math.max(0, Math.ceil((R.lordNext - gameNow(pr)) / (DAY.len / 24) * 60)) : 0;
    const s = R.hunted ? `⚔ HUNTED · RENT ${RENT.gold} G${away ? ` · landlord back in ${away} min` : ''}` : R.owed && R.back != null ? `RENT DUE · mercenaries back in ${Math.max(0, R.back - (pr.day || 0))} d` : R.owed ? `RENT DUE · ${RENT.gold} G` : `rent in ${R.due - (pr.day || 0)} day${R.due - (pr.day || 0) === 1 ? '' : 's'}`;
    hudTopPlate(s, R.owed ? `rgba(255,${R.hunted ? 90 : 160},90,${0.75 + 0.25 * Math.sin(now / 250)})` : '#ffd8a0', R.owed ? '#a83a2a' : '#8a5210');
  }
  // hunting in the background for a world to invade: what the last look found (invasion.js invSeekLine)
  { const L = typeof invSeekLine === 'function' && invSeekLine(GAME); if (L) hudTopPlate(L, '#ffd0c8', '#8a2a24'); }
  // (the Blood Moon, invmore2.js, 2026-12-07)
  { const L = typeof invmMoonLine === 'function' && invmMoonLine(GAME); if (L) hudTopPlate(L, '#ffb0a8', '#a01a1a'); }
}
const rgbaOfClock = (col, a) => { const c = cssRgba(col); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
