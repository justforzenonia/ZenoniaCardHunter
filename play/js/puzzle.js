'use strict';
// THE HUNTERS' PORTRAIT (2026-11-30, the user: "add puzzles in-game kill 1000 of that enemy you get a puzzle piece ... shows
// up same way a black hole message shows up but shows a puzzle piece instead and adds to the portrait example: kirby games",
// then "i want 1 portait that fills the pieces after its complete you get a unique Level card for completing it"; of the
// mock-ups they took pop-up B (the Kirby fly-in) and Screen 2 (the night stage), and asked for the plop into place).
//   PIECES     one jigsaw of PUZ.cols x PUZ.rows pieces, cut from a picture (PUZ.pic: the user's Zenonia banner). Every
//              PUZ.per kills of ONE kind of monster (the Monster Book's count, pr.book, so co-op kills and kills from before
//              this existed count too) gives a piece, at 1000, 2000, 3000... of that kind; it fills a random empty spot.
//   THE POP-UP a piece pops up in the middle (a soft chime), a card under it names the monster; then it floats in an arc to
//              a small portrait in the top-right corner and plops into its spot (a squash, a sparkle ring, a three-note chime).
//              It waits for level-ups, banners, the black hole's message, title sweeps and open menus, and never shakes.
//   THE PAGE   the Journal's PORTRAIT tab (after MONSTERS): the portrait on a purple night stage, the count, and the three
//              kinds of monster closest to their next piece. Pieces you have not seen there yet drop into place, one by one.
//              Arrows (or the mouse / a tap) pick a piece: it says which monster gave it.
//   THE CARD   the last piece sends a letter with THE HUNTERS' PORTRAIT, a level card (hollowsoul.js: no rank, levels for ever
//              from kills, one per player). Its window shows the banner's winged logo. Its spell PIECE BY PIECE drops puzzle pieces
//              on the foes near you; Layer and Ki give it its own twists (FRAMED, MISSING PIECES; levelcast.js).
// Saved: pr.puz = { got: { slot: species }, by: { species: pieces given }, seen: { slot: 1 }, done: time }.
// THE PICTURE (2026-11-30, later: the user sent their Zenonia banner, "the image of the card for the portrait is the zenonia logo"):
// the winged ZENONIA logo and a fan of card backs on a starry night, 1360 x 480 (assets/puzzle_portrait.jpg, from
// discord_profile_banner45.png). It is wide, so the jigsaw is 8 x 3 (still 24 pieces, square ones), cut from the banner less
// 40 px each side (crop); focus is the logo's middle, which the card's window shows. (It was the Verdant Fields painting, 6 x 4.)
const PUZ = { cols: 8, rows: 3, per: 1000, pic: 'assets/puzzle_portrait.jpg', crop: [40, 0, 1280, 480], focus: [547, 240], name: "THE HUNTERS' PORTRAIT",
  mail: 'puzzlePortrait', col: '#c9a8ff', gold: '#ffe08a', mini: { x: VW - 212, y: 92, w: 192, h: 72 },
  page: { x: 110, y: 62, w: 420, h: 158 }, t: { pop: 380, hold: 1500, fly: 2300, plop: 2650, out: 3300, end: 3700 } };
PUZ.n = PUZ.cols * PUZ.rows;
// ---------------------------------------------------------------- the jigsaw's shape
// every inner edge gets a knob pushed one way or the other, from a fixed seed, so a piece always matches its neighbours
const PUZ_EDGE = (() => {
  let s = 20261130; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, H = [], V = [];
  for (let y = 0; y < PUZ.rows; y++) { H[y] = []; for (let x = 0; x < PUZ.cols - 1; x++) H[y][x] = r() < 0.5 ? 1 : -1; }
  for (let y = 0; y < PUZ.rows - 1; y++) { V[y] = []; for (let x = 0; x < PUZ.cols; x++) V[y][x] = r() < 0.5 ? 1 : -1; }
  return { H, V };
})();
// one edge from (x0,y0) to (x1,y1); k pushes its knob out to the left of the direction of travel (0: a flat border)
function puzEdge(g, x0, y0, x1, y1, k) {
  if (!k) { g.lineTo(x1, y1); return; }
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * k, ny = ux * k;
  const P = (a, b) => [x0 + ux * L * a + nx * L * b, y0 + uy * L * a + ny * L * b];
  const p = [P(0.36, 0), P(0.40, 0.02), P(0.34, 0.22), P(0.5, 0.24), P(0.66, 0.22), P(0.60, 0.02), P(0.64, 0)];
  g.lineTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.lineTo(x1, y1);
}
// the outline of piece i of a portrait drawn at x, y, w, h
function puzPath(g, i, x, y, w, h) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, X = x + c * pw, Y = y + r * ph, E = PUZ_EDGE;
  const top = r ? -E.V[r - 1][c] : 0, right = c < PUZ.cols - 1 ? E.H[r][c] : 0, bot = r < PUZ.rows - 1 ? E.V[r][c] : 0, left = c ? -E.H[r][c - 1] : 0;
  g.beginPath(); g.moveTo(X, Y);
  puzEdge(g, X, Y, X + pw, Y, -top); puzEdge(g, X + pw, Y, X + pw, Y + ph, -right); puzEdge(g, X + pw, Y + ph, X, Y + ph, -bot); puzEdge(g, X, Y + ph, X, Y, -left);
  g.closePath();
}
const puzPic = () => { const im = img(PUZ.pic); return im && im.complete && im.naturalWidth ? im : null; };
function puzPaint(g, x, y, w, h) {
  const im = puzPic(), C = PUZ.crop;
  if (im) g.drawImage(im, C[0], C[1], C[2], C[3], x, y, w, h);
  else { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f0d8a0'); gr.addColorStop(0.5, '#6a9a50'); gr.addColorStop(1, '#3a5a2a'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
}
// ---------------------------------------------------------------- the save
function puzState(pr) { const P = pr.puz = pr.puz || {}; P.got = P.got || {}; P.by = P.by || {}; P.seen = P.seen || {}; return P; }
const puzCount = pr => Object.keys(puzState(pr).got).length;
// pieces owed to one kind of monster: one for every PUZ.per of its kills, while empty spots last
function puzCheck(game, sp) {
  const pr = game.profile; if (!pr || !sp || !pr.book) return 0;
  const P = puzState(pr), owed = Math.floor((pr.book[sp] || 0) / PUZ.per); let n = 0;
  while ((P.by[sp] || 0) < owed) {
    const free = []; for (let i = 0; i < PUZ.n; i++) if (P.got[i] == null) free.push(i);
    if (!free.length) break;
    const slot = free[Math.floor(Math.random() * free.length)];
    P.got[slot] = sp; P.by[sp] = (P.by[sp] || 0) + 1; n++;
    const cnt = puzCount(pr), last = cnt >= PUZ.n;
    if (last && !P.done) P.done = Date.now();
    (game.puzQ = game.puzQ || []).push({ slot, sp, kills: P.by[sp] * PUZ.per, n: cnt, last });
    if (last) { game.toast(`${PUZ.name} is whole! A level card is on its way to your mailbox`, PUZ.col); puzMailTick(game); }
  }
  if (n) game.save();
  return n;
}
{ const mk = mbookKill; mbookKill = (game, sp, where) => { const r = mk(game, sp, where); try { puzCheck(game, sp); } catch (e) { console.warn('puzzle', e); } return r; }; }
// once per hero loaded: kills from before (pr.book) settle up (their pop-ups come one by one)
function puzSync(game) {
  const pr = game.profile; if (!pr || game.puzSynced === pr) return; game.puzSynced = pr;
  for (const sp of Object.keys(pr.book || {})) puzCheck(game, sp);
}
// the whole portrait's letter, once
const PUZ_MAIL = { title: 'The portrait is whole', text: 'Piece by piece, monster by monster, you finished the Hunters\' Portrait. The painter framed it, and something stepped out of the frame for you: The Hunters\' Portrait, a level card. It grows with every kill, for ever. There is only one, and it is yours.' };
function puzMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || !(pr.puz && pr.puz.done) || (pr.mailKeys || {})[PUZ.mail] || (typeof hsOwned === 'function' && hsOwned(pr, 'portrait'))) return;
  sendMail(game, { key: PUZ.mail, ...PUZ_MAIL, gifts: { cards: [{ hl: 'portrait' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { puzSync(game); puzMailTick(game); } catch (e) { console.warn('puzzle', e); } return r; }; }
// ---------------------------------------------------------------- a portrait, drawn once into its own canvas
// (the clipped pieces are drawn only when what shows changes: the page and the corner draw one picture a frame)
const PUZ_CACHE = new Map();
function puzCanvas(pr, w, h, hide, hole) {
  const got = puzState(pr).got, res = typeof RES === 'number' ? RES : 2, key = `${w}|${h}|${res}|${hole}|${Object.keys(got).join(',')}|${[...hide].join(',')}|${puzPic() ? 1 : 0}`;
  let C = PUZ_CACHE.get(key); if (C) return C;
  if (PUZ_CACHE.size > 6) PUZ_CACHE.clear();
  const pad = Math.ceil(Math.max(w / PUZ.cols, h / PUZ.rows) * 0.3);
  C = document.createElement('canvas'); C.width = Math.ceil((w + pad * 2) * res); C.height = Math.ceil((h + pad * 2) * res); C.pad = pad;
  const g = C.getContext('2d'); g.scale(res, res); g.translate(pad, pad); g.imageSmoothingQuality = 'high';
  g.fillStyle = hole; g.fillRect(0, 0, w, h);
  const ph = h / PUZ.rows, lw = Math.max(0.5, w / 420);
  for (let i = 0; i < PUZ.n; i++) {
    const have = got[i] != null && !hide.has(i), c = i % PUZ.cols, r = Math.floor(i / PUZ.cols);
    g.save(); puzPath(g, i, 0, 0, w, h);
    if (have) { g.clip(); puzPaint(g, 0, 0, w, h); g.restore(); g.save(); puzPath(g, i, 0, 0, w, h); g.strokeStyle = 'rgba(40,24,10,0.5)'; g.lineWidth = lw; g.stroke(); }
    else {
      g.fillStyle = (r + c) % 2 ? '#241c34' : '#2a2140'; g.fill();
      g.strokeStyle = 'rgba(200,180,255,0.4)'; g.lineWidth = lw; g.setLineDash([lw * 2.5, lw * 2.5]); g.stroke(); g.setLineDash([]);
      if (ph >= 20) { g.fillStyle = 'rgba(215,200,255,0.6)'; g.font = `700 ${Math.round(ph * 0.34)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', (c + 0.5) * w / PUZ.cols, (r + 0.5) * ph); }
    }
    g.restore();
  }
  PUZ_CACHE.set(key, C); return C;
}
function puzDrawPortrait(pr, x, y, w, h, hide = new Set(), hole = '#1a1426') {
  const C = puzCanvas(pr, w, h, hide, hole); ctx.drawImage(C, x - C.pad, y - C.pad, w + C.pad * 2, h + C.pad * 2);
}
// one piece on its own, its middle at cx, cy: drawn as part of a portrait w x h, squashed by sx, sy and turned by rot
function puzPiece(g, i, cx, cy, w, h, opt = {}) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, rim = opt.rim || '#ffe8a0';
  g.save(); g.globalAlpha *= opt.a == null ? 1 : opt.a; g.translate(cx, cy); g.rotate(opt.rot || 0); g.scale(opt.sx || 1, opt.sy || 1); g.translate(-(c + 0.5) * pw, -(r + 0.5) * ph);
  if (opt.glow !== false) { g.save(); g.shadowColor = rim; g.shadowBlur = Math.max(3, pw * 0.16) * (typeof RES === 'number' ? RES : 2); puzPath(g, i, 0, 0, w, h); g.fillStyle = rim; g.fill(); g.restore(); }
  g.save(); puzPath(g, i, 0, 0, w, h); g.clip(); puzPaint(g, 0, 0, w, h);
  const sh = g.createLinearGradient(c * pw, r * ph, c * pw + pw, r * ph + ph); sh.addColorStop(0, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = sh; g.fillRect(c * pw - pw, r * ph - ph, pw * 3, ph * 3); g.restore();
  // (a thin edge: the user found pw / 26 too thick on the big pop-up piece, 2026-11-30)
  const lw = Math.max(0.5, pw / 72); puzPath(g, i, 0, 0, w, h); g.strokeStyle = '#3a2208'; g.lineWidth = lw * 1.8; g.stroke(); g.strokeStyle = rim; g.lineWidth = lw; g.stroke();
  g.restore();
}
// little four-point twinkles round a point (fixed places, each breathing on its own)
function puzTwinkles(cx, cy, R, n, col, now, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const an = i * 2.399, rr = R * (0.45 + 0.55 * ((i * 0.618) % 1)), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.75, s = 1 + (i % 2);
    ctx.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(now / 420 + i * 1.7))); ctx.fillStyle = i % 3 ? col : '#ffffff';
    ctx.fillRect(x, y - s, 1, s * 2 + 1); ctx.fillRect(x - s, y, s * 2 + 1, 1);
  }
  ctx.restore();
}
function puzChime(notes, gap = 0.13, peak = 0.045) {
  if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * gap, peak));
}
// ---------------------------------------------------------------- THE POP-UP (B: the Kirby fly-in)
const puzEase = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const puzBack = k => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
function puzPopBusy(game) { return !!(game.menu || game.levelFx || game.banner || game.holeBanner || game.titleFx || game.unlockCard || game.goalCard || game.scene !== 'world'); }
function drawPuzzlePop(game, now) {
  const pr = game.profile; if (!pr) return;
  let F = game.puzFx;
  if (!F) { if (!game.puzQ || !game.puzQ.length || puzPopBusy(game)) return; F = game.puzFx = { ...game.puzQ.shift(), t: 0, last0: now }; puzChime([784], 0, 0.04); }
  if (game.menu || game.scene !== 'world') { F.last0 = now; return; }   // (a menu came up: the pop-up waits, hidden, and picks up where it was)
  const dt = Math.max(0, Math.min(50, now - F.last0)); F.last0 = now; F.t += dt;
  const T = PUZ.t, t = F.t, end = T.end + (F.last ? 1600 : 0); if (t > end) { game.puzFx = null; return; }
  const M = PUZ.mini, cx = VW / 2 - 40, cy = 128, BW = PUZ.cols * 50, BH = PUZ.rows * 50, big = 1.25;   // (the piece drawn as part of a portrait BW x BH: 50 px cells)
  // the slot's middle in the corner portrait, and the piece's size there
  const c = F.slot % PUZ.cols, r = Math.floor(F.slot / PUZ.cols), sx0 = M.x + (c + 0.5) * M.w / PUZ.cols, sy0 = M.y + (r + 0.5) * M.h / PUZ.rows, small = M.w / BW;
  const fade = Math.min(1, t / 250, (end - t) / 400);
  ctx.save();
  // the world dims a little (cozy: no shake, no flash)
  ctx.fillStyle = `rgba(16,8,4,${0.26 * fade})`; ctx.fillRect(0, 0, VW, VH);
  // the corner portrait: it comes in while the piece rests, and the slot waits, glowing
  const ma = Math.max(0, Math.min(1, (t - 1100) / 400, (end - t) / 400));
  if (ma > 0) {
    ctx.save(); ctx.globalAlpha = ma;
    ctx.fillStyle = 'rgba(14,9,6,0.9)'; rrect(ctx, M.x - 10, M.y - 22, M.w + 20, M.h + 32 + (F.last ? 12 : 0), 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 1; rrect(ctx, M.x - 9.5, M.y - 21.5, M.w + 19, M.h + 31 + (F.last ? 12 : 0), 6); ctx.stroke();
    const landed = t >= T.fly, hide = new Set((game.puzQ || []).map(q => q.slot)); if (!landed) hide.add(F.slot);   // (pieces still waiting their turn stay out of the picture too)
    puzDrawPortrait(pr, M.x, M.y, M.w, M.h, hide);
    text(`THE PORTRAIT  ${landed ? F.n : F.n - 1} / ${PUZ.n}`, M.x + M.w / 2, M.y - 11, landed ? PUZ.gold : '#ffe9a8', 8);
    if (!landed) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 8 * RES; puzPath(ctx, F.slot, M.x, M.y, M.w, M.h); ctx.strokeStyle = `rgba(255,240,160,${0.55 + 0.45 * Math.sin(now / 160)})`; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
    if (F.last && t > T.plop) { ctx.globalAlpha = ma * Math.min(1, (t - T.plop) / 400); text('WHOLE! Check your mailbox', M.x + M.w / 2, M.y + M.h + 10, PUZ.col, 7); }
    ctx.restore();
  }
  if (t < T.fly) {
    // the piece: it pops up, rests with a little bob, then floats in an arc to its spot, shrinking
    let x = cx, y = cy, s = big * puzBack(Math.min(1, t / T.pop)), rot = 0.12;
    if (t < T.pop) s = Math.max(0.01, s);
    else if (t < T.hold) y += Math.sin((t - T.pop) / 300) * 2;
    else { const k = puzEase((t - T.hold) / (T.fly - T.hold)); x = cx + (sx0 - cx) * k; y = cy + (sy0 - cy) * k - Math.sin(k * Math.PI) * 46; s = big + (small - big) * k; rot = 0.12 * (1 - k);
      // its trail of little lights
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 14; j++) { const q = Math.max(0, k - j * 0.035); if (q <= 0) break; const tx = cx + (sx0 - cx) * q, ty = cy + (sy0 - cy) * q - Math.sin(q * Math.PI) * 46;
        ctx.globalAlpha = (1 - j / 15) * 0.7; ctx.fillStyle = j % 3 ? PUZ.gold : '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 - j * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (t < T.hold + 200) puzTwinkles(cx, cy, 58, 16, PUZ.gold, now, Math.min(1, t / 300) * (t > T.hold ? 1 - (t - T.hold) / 200 : 1));
    puzPiece(ctx, F.slot, x, y, BW * s, BH * s, { rot });
  } else if (t < T.plop) {
    // the plop: a squash and a bounce in its spot, and a ring of sparkles
    const u = (t - T.fly) / (T.plop - T.fly), q = Math.sin(u * Math.PI * 2) * (1 - u) * 0.2;
    if (!F.plopped) { F.plopped = true; puzChime(F.last ? [659, 784, 988, 1319] : [659, 784, 988]); }
    puzPiece(ctx, F.slot, sx0, sy0, M.w, M.h, { sx: 1 + q, sy: 1 - q, glow: true });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2 * (1 - u) + 0.3;
    ctx.beginPath(); ctx.ellipse(sx0, sy0, 6 + u * 22, 5 + u * 16, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    puzTwinkles(sx0, sy0, 12 + u * 16, 8, PUZ.gold, now, 1 - u);
  }
  // the little card under the piece: what it is and where it came from
  const ca = Math.max(0, Math.min(1, (t - 180) / 300, (T.hold + 300 - t) / 300));
  if (ca > 0) {
    const bw = 200, bx = cx - bw / 2, by = cy + 40, name = SPECIES[F.sp] ? SPECIES[F.sp].name : 'monsters';
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(16,10,6,0.92)'; rrect(ctx, bx, by, bw, 38, 7); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 37, 7); ctx.stroke();
    text(F.last ? 'THE LAST PIECE!' : 'A PUZZLE PIECE!', cx, by + 12, '#ffe9a8', 12);
    text(`${name} · ${F.kills} defeated`, cx, by + 27, '#fff4d8', 8);
    ctx.restore();
  }
  ctx.restore();
}
// A NEW TITLE OR AN UNLOCK CARD WAITS FOR THE PIECE (2026-11-30, the user's BUILD IT after a test showed the TITLE! sweep landing on
// top of the pop-up): the pop-up already waited for them; now a title sweep (titles.js) or unlock card (unlocks.js) does not start
// while a piece is showing, and starts as soon as it has plopped. One already showing carries on.
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.puzFx || game.titleFx) return tf(game, now);
  const q = game.titleQ; game.titleQ = null;
  try { return tf(game, now); } finally { game.titleQ = q && game.titleQ ? q.concat(game.titleQ) : q || game.titleQ; }
}; }
{ const uc = drawUnlockCard; drawUnlockCard = (game, now) => (game.puzFx && !game.unlockCard ? undefined : uc(game, now)); }
{ const hb = drawHoleBanner; drawHoleBanner = (game, now) => { const r = hb(game, now); try { drawPuzzlePop(game, now); } catch (e) { console.warn('puzzle pop', e); game.puzFx = null; } return r; }; }
// ---------------------------------------------------------------- THE PAGE (Journal ▸ PORTRAIT: the night stage)
JNL_TABS.splice(jnlIdx('monsters') + 1, 0, { id: 'portrait', label: 'PORTRAIT', col: '#e6d8ff' });
{ const jm = jnlMake; jnlMake = (game, id) => {
  if (id !== 'portrait') return jm(game, id);
  const m = { type: 'glog', tab: 0, cur: 0, scroll: 0, t: 0, jpage: 'portrait', sel: -1, drops: [] }, P = puzState(game.profile);
  // pieces not seen on this page yet drop into place, one after another; they count as seen from now
  let k = 0; for (let i = 0; i < PUZ.n; i++) if (P.got[i] != null && !P.seen[i]) { m.drops.push({ slot: i, at: 350 + k++ * 260 }); P.seen[i] = 1; }
  if (k) game.save();
  return m;
}; }
// the kinds of monster closest to their next piece
function puzClosest(pr, n = 3) {
  const B = pr.book || {};
  return Object.keys(B).filter(sp => SPECIES[sp] && SPECIES[sp].name).map(sp => ({ sp, k: B[sp] % PUZ.per })).sort((a, b) => b.k - a.k).slice(0, n);
}
function puzSlotAt(mx, my) {
  const G = PUZ.page; if (mx < G.x || mx >= G.x + G.w || my < G.y || my >= G.y + G.h) return -1;
  return Math.floor((my - G.y) / (G.h / PUZ.rows)) * PUZ.cols + Math.floor((mx - G.x) / (G.w / PUZ.cols));
}
{ const up = updateJnlPage; updateJnlPage = (game, m, dt) => {
  if (m.jpage !== 'portrait') return up(game, m, dt);
  m.t = (m.t || 0) + dt;
  if (hit(...KEYS_BACK)) { consume(...KEYS_BACK); game.closeMenu(); return; }
  const mv = (dx, dy) => { if (m.sel < 0) { m.sel = 0; return; } const c = (m.sel % PUZ.cols + dx + PUZ.cols) % PUZ.cols, r = (Math.floor(m.sel / PUZ.cols) + dy + PUZ.rows) % PUZ.rows; m.sel = r * PUZ.cols + c; };
  if (hit('ArrowLeft', 'KeyA')) mv(-1, 0); if (hit('ArrowRight', 'KeyD')) mv(1, 0); if (hit('ArrowUp', 'KeyW')) mv(0, -1); if (hit('ArrowDown', 'KeyS')) mv(0, 1);
  consume('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS');
  const s = puzSlotAt(mouse.x, mouse.y); if (s >= 0 && (mouse.click || m.mx !== mouse.x || m.my !== mouse.y)) m.sel = s;
  m.mx = mouse.x; m.my = mouse.y; if (s >= 0 && mouse.click) mouse.click = false;
}; }
{ const dp = drawJnlPage; drawJnlPage = (game, m, now) => {
  if (m.jpage !== 'portrait') return dp(game, m, now);
  const pr = game.profile, P = puzState(pr), G = PUZ.page, n = puzCount(pr), whole = n >= PUZ.n, t = m.t || 0;
  // the night stage: a purple sky, a few stars breathing, soft rays behind the portrait
  const sky = ctx.createRadialGradient(VW / 2, 150, 20, VW / 2, 150, 420); sky.addColorStop(0, '#3a2468'); sky.addColorStop(1, '#0e0820'); ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
  puzTwinkles(VW / 2, 175, 330, 60, '#c9a8ff', now, 0.8);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2 + now / 9000, wd = 0.07, len = 260, gr = ctx.createRadialGradient(VW / 2, G.y + G.h / 2, 10, VW / 2, G.y + G.h / 2, len);
    gr.addColorStop(0, whole ? 'rgba(255,224,138,0.5)' : 'rgba(180,140,255,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.globalAlpha = 0.2;
    ctx.beginPath(); ctx.moveTo(VW / 2, G.y + G.h / 2); ctx.arc(VW / 2, G.y + G.h / 2, len, an - wd, an + wd); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the frame: a glow, then two thin lines (gold once it is whole)
  const fc = whole ? '#ffd27a' : '#c9a8ff', fc2 = whole ? '#fff0c0' : '#e6d8ff';
  ctx.save(); ctx.shadowColor = fc; ctx.shadowBlur = 14 * RES; ctx.fillStyle = '#0e0820'; ctx.fillRect(G.x - 6, G.y - 6, G.w + 12, G.h + 12); ctx.restore();
  ctx.strokeStyle = fc; ctx.lineWidth = 2; ctx.strokeRect(G.x - 5, G.y - 5, G.w + 10, G.h + 10); ctx.lineWidth = 1; ctx.strokeStyle = fc2; ctx.strokeRect(G.x - 2.5, G.y - 2.5, G.w + 5, G.h + 5);
  // the portrait, with the pieces still to drop held back; then each drops in and plops
  const falling = new Set(m.drops.filter(d => t < d.at + 520).map(d => d.slot));
  puzDrawPortrait(pr, G.x, G.y, G.w, G.h, falling, '#120a24');
  for (const d of m.drops) {
    const u = (t - d.at) / 520; if (u >= 1.6) continue;
    const c = d.slot % PUZ.cols, r = Math.floor(d.slot / PUZ.cols), cx = G.x + (c + 0.5) * G.w / PUZ.cols, cy = G.y + (r + 0.5) * G.h / PUZ.rows;
    if (u < -0.6) continue;
    if (u < 0) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 6 * RES; puzPath(ctx, d.slot, G.x, G.y, G.w, G.h); ctx.strokeStyle = `rgba(255,240,160,${0.4 + 0.3 * Math.sin(now / 150)})`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); continue; }
    if (u < 0.6) { const k = u / 0.6; puzPiece(ctx, d.slot, cx, cy - 34 * (1 - k * k), G.w, G.h, { a: Math.min(1, k * 3), rot: 0.08 * (1 - k) }); }
    else if (u < 1) { if (!d.chimed) { d.chimed = true; puzChime([784, 988], 0.1, 0.035); } const v = (u - 0.6) / 0.4, q = Math.sin(v * Math.PI * 2) * (1 - v) * 0.16; puzPiece(ctx, d.slot, cx, cy, G.w, G.h, { sx: 1 + q, sy: 1 - q }); }
    else { const v = (u - 1) / 0.6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - v; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, 10 + v * 30, 8 + v * 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); puzTwinkles(cx, cy, 20, 8, PUZ.gold, now, 1 - v); }
  }
  // the piece picked with the arrows or the mouse
  if (m.sel >= 0) { ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 6 * RES; puzPath(ctx, m.sel, G.x, G.y, G.w, G.h); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
  // the name, the count and its bar
  text(PUZ.name + (whole ? '  ·  WHOLE' : ''), VW / 2, G.y + G.h + 18, whole ? '#ffe9a8' : '#e6d8ff', 13);
  const bx = VW / 2 - 110, by = G.y + G.h + 29; ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, bx, by, 220, 9, 3); ctx.fill();
  ctx.fillStyle = whole ? '#e0b850' : '#b48cff'; if (n) { rrect(ctx, bx + 1, by + 1, 218 * n / PUZ.n, 7, 2.5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, 219, 8, 3); ctx.stroke();
  text(`${n} / ${PUZ.n}`, VW / 2, by + 4.5, '#ffffff', 7);
  // what the picked piece is, or how pieces come
  const sel = m.sel >= 0 ? P.got[m.sel] : undefined;
  const line = m.sel < 0 ? `Every ${PUZ.per} kills of one kind of monster adds a piece (${PUZ.per}, ${PUZ.per * 2}, ${PUZ.per * 3}…)`
    : sel != null ? `Piece ${m.sel + 1}: from ${SPECIES[sel] ? SPECIES[sel].name : 'a monster'}` : `Piece ${m.sel + 1}: still missing`;
  text(line, VW / 2, by + 19, sel != null ? PUZ.gold : '#e8e2f8', 8);
  // the three kinds closest to their next piece (or, once it is whole, what it gave)
  const top = whole ? [] : puzClosest(pr);
  if (whole) {
    const own = typeof hsOwned === 'function' && hsOwned(pr, 'portrait');
    text(own ? 'Whole! Its level card, The Hunters\' Portrait, is yours' : 'Whole! Its level card is waiting in your mailbox', VW / 2, by + 50, '#ffe9a8', 9);
  } else if (!top.length) text('Defeat monsters: their kills count toward their next piece', VW / 2, by + 50, '#e8e2f8', 8);
  else top.forEach((o, i) => {
    const w = 144, x = VW / 2 - (top.length * w + (top.length - 1) * 12) / 2 + i * (w + 12), y = by + 33;   // (just under the line above: the wide 8 x 3 portrait is short)
    ctx.fillStyle = 'rgba(14,8,32,0.9)'; rrect(ctx, x, y, w, 34, 6); ctx.fill(); ctx.strokeStyle = 'rgba(201,168,255,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, 33, 6); ctx.stroke();
    text(SPECIES[o.sp].name, x + 8, y + 11, '#f3e8d6', 8, 'left'); text(`${o.k}/${PUZ.per}`, x + w - 8, y + 11, '#e6d8ff', 7, 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x + 8, y + 20, w - 16, 6); ctx.fillStyle = '#b48cff'; ctx.fillRect(x + 9, y + 21, (w - 18) * o.k / PUZ.per, 4);
  });
  text(`${whole ? '' : 'Whole: a one-of-a-kind LEVEL CARD  ·  '}←↑↓→ look at a piece  ·  Q / E: Journal tabs  ·  Esc close`, VW / 2, 350, '#d8c8f0', 7);
}; }
// ---------------------------------------------------------------- THE LEVEL CARD: The Hunters' Portrait
const PZC = { sp: 'pzpt', art: '008', col: '#ffe08a', el: 'holy', mul: 1.2 };
SPECIES[PZC.sp] = { name: "The Hunters' Portrait", raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Perfect Fit',
  spell: { n: 'Piece by Piece', a: 'nova', el: PZC.el, fx: FX.HOLY, icon: 31, sx: 'jigsaw', mp: 28, cd: 8000, always: true,
    d: 'Puzzle pieces fall on the foes near you', short: 'Piece by Piece: puzzle pieces fall on the foes near you.' } };
// its sprite where a card shows one (the Thorn Dryad); its window shows the picture itself
setTimeout(function wait() { if (!D.monsters[PZC.sp]) { if (D.monsters[PZC.art]) D.monsters[PZC.sp] = D.monsters[PZC.art]; else setTimeout(wait, 400); } }, 0);
HS_NAMES.portrait = "The Hunters' Portrait"; HS_SHORT.portrait = 'Portrait'; HS_SPECIES.portrait = PZC.sp;
HS_INK.portrait = { top: '#fffbe6', mid: '#ffd27a', line: '#14062a' };
HS_FOOT.portrait = L => `${PUZ.n} pieces, every one yours`;
HS_LADDERS.portrait = [[1, 'Falling pieces'], [3, 'Corner piece'], [5, 'Edge pieces'], [7, 'The missing piece'], [10, 'The whole picture']];
HS_POWER_SETS.portrait = [
  [1, 'Falling pieces', 'six pieces, shared by the foes near', 0.8, 6],
  [3, 'Corner piece', L => `a moment untouchable, and ${3 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Edge pieces', 'eight more, shared by the foes near', 0.3, 8],
  [7, 'The missing piece', 'a great piece on the strongest foe', 1.2, 1],
  [10, 'The whole picture', L => 'on the strongest foe, grows every level', L => 1 + L * 0.08, 1],
];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === PZC.sp) { s.name = 'Piece by Piece'; s.el = PZC.el; } return s; }; }
// (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
{ const base = cardPassives; cardPassives = c => c && c.sp === PZC.sp ? [['crit', 'Perfect Fit'], ['mana', 'Patient Hands'], ['regen', 'Quiet Evening'], ['last', 'The Last Piece']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: PZC.mul, trait })).concat(base(c).filter(p => p.eng)) : base(c); }
// ITS OWN FRAMES (2026-11-30, the user: "make the portrait its own level Card", "has to fit the theme Puzzle look"; of the puzzle
// mock-ups they took B, "Night puzzle box", and drew it with Gemini). Gemini's pictures are kept as drawn: a violet night cut into
// gold-seamed jigsaw pieces, one piece lifted out and floating over its hole, and the art window shaped as one big jigsaw piece
// (knobs out of its right and bottom). tools/cut_portrait_frame.js cut them out, opened the window, dimmed the socket's gem and
// gave the big card the usual block of three stat boxes (Gemini drew three tiny squares there). Boxes in the pictures' own pixels
// (792 x 1095); grid sets the text size: the big card's six rows fit its panel at 150 art pixels across (128 crowded them); the small
// card's 117 matches the others.
const PZF = { W: 792, H: 1095, win: [78, 194, 445, 471] };
HS_FRAMES.portrait = {
  big: { src: 'assets/card_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 150, pixel: true, name: [60, 54, 567, 124], orb: [717, 85, 30],
    plaque: [518, 189, 729, 246], port: [261.5, 332.5, 140], win: PZF.win, spell: [72, 641, 721, 702], track: [229, 764, 565, 781], blurb: [64, 796, 729, 840],
    ladder: [64, 840, 497, 1036], cols: 1, pow: [517, 859, 601, 920], mp: [633, 859, 717, 920], cd: [517, 952, 717, 1020], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 117, pixel: true, orb: [86, 85.5, 34], tag: [660, 55, 729, 124],
    port: [261.5, 332.5, 183.5, 138.5], win: PZF.win, name: [164, 54, 608, 124], bar: [72, 641, 721, 702],
    cells: [[64, 751, 371, 871], [422, 751, 729, 871], [64, 914, 371, 1033], [422, 914, 729, 1034]], badge: [430, 460] } };
// the card's window: the picture fills the jigsaw window, cut round its focus, the logo (the frame on top gives the window its
// rounded shape)
{ const hp = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (hsTheme(c) !== 'portrait' || !puzPic()) return hp(F, P, cx, cy, rx, ry, k, now, c);
  const im = puzPic(), kk = k / F.grid, ox = cx - F.port[0] * kk, oy = cy - F.port[1] * kk;
  if (!F.win) {   // (a frame without a window of its own: the picture in the round window)
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip(); const h = ry * 2, w = h * PUZ.crop[2] / PUZ.crop[3]; puzPaint(ctx, cx - w / 2, cy - ry, w, h); ctx.restore(); return;
  }
  const m = 6, [x0, y0, x1, y1] = F.win, w = (x1 - x0 + 2 * m) * kk, h = (y1 - y0 + 2 * m) * kk, ar = w / h, IW = im.naturalWidth, IH = im.naturalHeight;
  let ch = IH, cw = ch * ar; if (cw > IW) { cw = IW; ch = cw / ar; }
  const sx = Math.max(0, Math.min(IW - cw, PUZ.focus[0] - cw / 2)), sy = Math.max(0, Math.min(IH - ch, PUZ.focus[1] - ch / 2));
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, sx, sy, cw, ch, ox + (x0 - m) * kk, oy + (y0 - m) * kk, w, h); ctx.restore();
}; }
// THE SPELL: pieces of the picture fall from the sky
{ const df = drawFx; drawFx = f => {
  if (!f.puzFall) return df(f);
  if (f.t < 0) return;
  const k = Math.min(1, f.t / 360), u = Math.max(0, (f.t - 360) / Math.max(1, f.dur - 360)), S = f.size, y = f.y - f.drop * (1 - k * k);
  const q = k >= 1 && u < 0.4 ? Math.sin(u / 0.4 * Math.PI * 2) * (1 - u / 0.4) * 0.18 : 0;
  puzPiece(ctx, f.slot, f.x, y - S * 0.2, S * PUZ.cols, S * PUZ.rows, { a: Math.min(1, f.t / 120) * (1 - Math.max(0, (u - 0.5) / 0.5)), sx: 1 + q, sy: 1 - q, rot: f.rot * (1 - k), glow: true });
}; }
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'jigsaw' ? jigsawCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function jigsawCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = PZC.col, b = sp.power * spellMult(a, sp, link, boost);
  const opts = (extra = {}) => Object.assign({ base: b, el: PZC.el, status: true, spell: true, pop: 150, push: 30 }, extra);
  const piece = (x, y, d, size = 20) => world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x, y, t: -d, dur: 1000, size, drop: 70 + size, rot: (Math.random() - 0.5) * 0.8 });
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'PIECE BY PIECE · THE WHOLE PICTURE' : 'PIECE BY PIECE', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a));
  // falling pieces: one on each of up to six foes near you
  // (a hit lands where its foe is by then, spare pieces go round again: stardebuffs.js, 2026-12-27)
  const big = foes.length ? foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p) : null, off = i => [Math.cos(i * 2.4) * 9, Math.sin(i * 2.4) * 5];
  lcSpread(foes, 6, (o, i) => { const d = 80 + i * 90, [ox, oy] = i < foes.length ? [0, 0] : off(i); piece(o.x + ox, o.y + oy, d); lcHitFoe(world, a, o, d + 360, 22, opts({ base: b * 0.8 })); });
  if (!foes.length) for (let i = 0; i < 3; i++) piece(a.x + (i - 1) * 26, a.y + 10, 80 + i * 90, 16);
  // corner piece: a moment untouchable, and a little HP back
  if (L >= 3) world.timers.push({ t: 380, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (3 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'corner piece', col); } });
  // edge pieces: a ring of eight lands round you
  if (L >= 5) for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, x = a.x + Math.cos(an) * 70, y = a.y + Math.sin(an) * 42; piece(x, y, 600 + i * 50, 16); }
  if (L >= 5) lcSpread(foes, 8, (o, i) => lcHitFoe(world, a, o, 960 + i * 50, 26, opts({ base: b * 0.3, pop: 110 })));
  // the missing piece: a great one on the strongest foe
  if (L >= 7 && big) { const d = 950; piece(big.x, big.y, d, 38); lcHitFoe(world, a, big, d + 360, 50, opts({ base: b * 1.2, pop: 200 }), q => { say(q.x, q.y - 60, 0, 'the missing piece!', '#ffffff'); world.rings.push({ x: q.x, y: q.y, r: 40, t: 0, col }); }); }
  // the whole picture: pieces all round the strongest foe, and one hit that grows every level
  if (L >= 10) { const d = 1300, c = big || a; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2, rr = 40 + (i % 3) * 26; piece(c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr * 0.6, d + i * 30, 18); }
    const land = q => { world.rings.push({ x: q.x, y: q.y, r: 110, t: 0, col }, { x: q.x, y: q.y, r: 70, t: -80, col: '#ffffff' }); say(q.x, q.y - 80, 0, 'the whole picture!', '#ffffff'); };
    if (big) lcHitFoe(world, a, big, d + 700, 110, opts({ base: b * (1 + L * 0.08), pop: 220 }), land); else world.timers.push({ t: d + 700, fn: () => land(a) }); }
}
// WITH LAYER AND KI (levelcast.js): its spectacle borrows the star card's soft gold light; its twists are its own
//   FRAMED (Layer)          foes near are drawn together into a frame and held still a moment, then a great piece lands on them
//   MISSING PIECES (Ki)     for 8 s each foe you defeat drops a little piece that gives back 3% of your HP
const PZC_KI = { ms: 8000, heal: 0.03 };
if (typeof LCOMBO === 'object') LCOMBO.ki.portrait = 20;
{ const lt = lcTheme; lcTheme = (a, sp) => { const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null; return c && hsTheme(c) === 'portrait' && !(sp && sp.hholy) ? 'star' : lt(a, sp); }; }
{ const lc = lcCombo; lcCombo = (world, a, sp, mode) => {
  const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  if (!(c && hsTheme(c) === 'portrait' && sp && sp.sx === 'jigsaw')) return lc(world, a, sp, mode);
  const tag = (s2, col2) => { if (LCAST.cut0) { LCAST.cut0.tag = s2; LCAST.cut0.tagCol = col2; } floatText(world, a.x, a.y - 58, s2, col2, 10); };
  if (mode === 'ki') {
    const cost = LCOMBO.ki.portrait; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; }
    a.chi -= cost; tag('SOUL BURST', '#ffe9a8'); PZC_KI.until = performance.now() + PZC_KI.ms; floatText(world, a.x, a.y - 72, 'MISSING PIECES', PZC.col, 9); return;
  }
  tag('RESONANCE', PZC.col);
  const tp = lcTarget(world, a), el = a.layerEl || PZC.el, base = sp.power * (typeof spellMult === 'function' ? spellMult(a, sp) : 1);
  const near = enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 200);
  for (const o of near) { if (!o.heavy) { o.x += (tp.x - o.x) * 0.5; o.y += (tp.y - o.y) * 0.5; } o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1200); o.vx = o.vy = 0; if (typeof setAnim === 'function') setAnim(o, 'hurt'); }
  world.rings.push({ x: tp.x, y: tp.y, r: 60, t: 0, col: PZC.col });
  floatText(world, tp.x, tp.y - 50, 'FRAMED', PZC.col, 10);
  world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: tp.x, y: tp.y, t: -500, dur: 1100, size: 40, drop: 110, rot: 0.3 });
  world.timers.push({ t: 860, fn: () => { if (GAME.world !== world) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 90) dealDamage(world, a, o, { base: base * 0.9, el, spell: true, pop: 180 }); } });
}; }
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => {
  const r = ok(game, w, m);
  if (PZC_KI.until > performance.now() && m && !m.ally && w && w.player && !w.player.dead) {
    w.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: m.x, y: m.y, t: 0, dur: 800, size: 14, drop: 30, rot: 0.4 });
    heal(w, w.player, Math.round(w.player.maxHp * PZC_KI.heal), true);
  }
  return r;
}; }
// THE SOUL ALTAR shows its path beside the others
if (typeof SALT === 'object') { SALT.order.push('portrait'); SALT.short.portrait = 'Portrait'; }
{ const sp0 = soulAltarPaths; soulAltarPaths = pr => {
  const out = sp0(pr), o = typeof hsOwned === 'function' && hsOwned(pr, 'portrait'), mailed = !!(pr.mailKeys || {})[PUZ.mail], n = puzCount(pr);
  out.portrait = { open: true, how: `Finish the Hunters' Portrait (Journal ▸ PORTRAIT): a piece for every ${PUZ.per} kills of one kind`,
    steps: [[n >= PUZ.n || mailed || o, `Pieces ${n} / ${PUZ.n}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
    line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `pieces ${n} / ${PUZ.n}`, f: o ? 1 : mailed ? 0.9 : 0.85 * n / PUZ.n };
  return out;
}; }
{ const ss = saltShort; saltShort = (t, p, pr) => t === 'portrait' && !/yours|mailbox/.test(p.line) ? `${puzCount(pr)}/${PUZ.n}` : ss(t, p, pr); }
