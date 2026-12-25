'use strict';
// I JUST NEED 1 CHANCE! (2026-12-25, the user: "a new card that has golden cards … 3 swirling around and this card negates 5 hits of any
// kind wears of when the hits are used up", then gold on our own card frame, wings and a halo on the swirling cards, small, slow, "uses the
// face of the character/player thats using it", a blank card free by mail once per character, SSS+, and "50% reduction for the 5 hits", then
// "10 seconds after shield is gone").
//   THE CARDS   three small gold cards go round the caster, 12 s a lap, in front and behind: the small card frame in gold (assets/
//               chance_float.png), the game's white-gold wings (journey.js WING_SPR), a pixel halo, the caster's own face in the window
//   THE GUARD   a.chance = { left, t0, hit, which, end }: each blow, shot or spell that would land takes one of ONE.hits instead and does
//               nothing. No timer. A raised guard, a dodge and the Guardian Halo come first, so they save a hit (combat.js dealDamage).
//   HALF        once used, whatever else hurts (burn, poison, what gets through a raised guard) is halved while a hit is left, and for
//               10 seconds after the last one (oneSoft)
//   ONLINE      the host runs it; the hits left travel with each hero (net.js oc), the pictures are made on every screen (oneNet)
// It is an Arcana card (summons, chests, the Monster Book) and OmegaKingX's third skill (martialgod.js, omegabrain.js).
const ONE = { sp: 'onechance', key: 'onechance1', tier: 9, hits: 5, soft: 0.5, after: 10000, lap: 12000, rx: 29, ry: 10, w: 14.6, fade: 700, flash: 220, num: '#ffd75a',
  full: 'assets/card_frame_chance.png', mini: 'assets/mini_frame_chance.png', float: 'assets/chance_float.png',
  ink: '#fff2d0', soft2: '#ffd98a', line: 'rgba(255,220,140,0.3)', name: ['#fffdf0', '#ffe27a', '#b8791c', '#3a1c06', '#1c0c02'] };
D.uiImgs.push(ONE.full, ONE.mini, ONE.float);   // (loaded with the other frames: core.js)
const oneUp = a => !!(a && a.chance && a.chance.left > 0);

// ---------------------------------------------------------------- the card
{
  const words = 'Gold cards stop the next 5 hits of any kind';
  SPECIES[ONE.sp] = { name: 'I JUST NEED 1 CHANCE!', arcana: true, sig: 'barrier', trait: 'Golden Guard', note: '. Card used: 50% less damage, until 10s after the last hit',
    spell: { n: 'I JUST NEED 1 CHANCE!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'onechance', mp: 30, cd: 45000, d: words,
      sup: { flat: true, v: ONE.hits, secs: 0, also: null, label: 'Hit Guard', sign: '', unit: ' hits', fmt: () => words } } };
  if (!ARCANA_CARDS.includes(ONE.sp)) ARCANA_CARDS.push(ONE.sp);
}
function oneCast(world, a) {
  a.sup = (a.sup || []).filter(b => b.id !== ONE.sp); a.chance = { left: ONE.hits, t0: performance.now(), hit: 0, which: 0, end: 0 };
  world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#ffe08a' });
  for (let i = 0; i < 9; i++) { const an = i / 9 * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 20, y: a.y - 6 + Math.sin(an) * 7, vx: 0, vy: rand(-45, -20), t: 0, life: rand(350, 600), col: i % 2 ? '#ffe08a' : '#fffbe8', size: 2 }); }
}
{ const base = chefSkill; chefSkill = function (world, a, sp, ...r) { if (sp.sx === 'onechance') { oneCast(world, a); return true; } return base.call(this, world, a, sp, ...r); }; }
// a hit that would have landed: one of the five takes it (combat.js dealDamage, cavetraps.js)
function oneStop(world, def, att) {
  const C = def.chance, now = performance.now(), z = def.z || 0; C.left--; C.hit = now; C.which = C.left % 3;
  const tx = att && att !== def ? att.x - def.x : 1, ty = att && att !== def ? att.y - def.y : 0, tl = Math.hypot(tx, ty) || 1;
  impactBurst(world, def.x + tx / tl * 16, def.y - 13 - z + ty / tl * 9, '#ffe08a', 7, tx || 1, ty);
  floatText(world, def.x, def.y - 66 - z, 'BLOCKED', '#ffe9a0', 9);
  if (typeof SFX !== 'undefined' && SFX.block) SFX.block();
  if (C.left <= 0) oneEnd(def, now);
  return true;
}
// the last hit is used: the cards fly off, and half damage stays ONE.after more (the user: "10 seconds after shield is gone"), kept as one of
// the buffs under the status panel (gamelog.js), so its seconds show there and a menu or new gear can't lose it
function oneEnd(a, now) {
  const C = a.chance; C.left = 0; C.end = now;
  a.sup = (a.sup || []).filter(b => b.id !== ONE.sp); a.sup.push({ id: ONE.sp, k: 'hide', v: 0, t: ONE.after, max: ONE.after, label: 'Half damage', stat: '', col: '#ffd75a' });
}
// the rest of the harm is halved: while a hit is left, and for those seconds after
const oneSoft = (def, dmg) => ((def.chance && def.chance.left > 0) || (def.sup && def.sup.some(b => b.id === ONE.sp)) ? Math.max(1, Math.round(dmg * ONE.soft)) : dmg);
// each step: gone with its owner, and tidied away once the cards have flown off
{
  const base = updateActor; updateActor = function (world, a, ...r) {
    const C = a.chance; if (C && (a.dead || (C.left <= 0 && performance.now() - C.end > ONE.fade))) a.chance = null;
    return base.call(this, world, a, ...r);
  };
}
// (a friend's screen, net.js: n is the hits left the host tells, or nothing)
function oneNet(a, n) {
  const C = a.chance, now = performance.now();
  if (!(n > 0)) { if (C && C.left > 0) { C.hit = now; C.end = now; C.left = 0; } return C && now - C.end < ONE.fade ? C : null; }
  if (!C || C.end || n > C.left) return { left: n, t0: now, hit: 0, which: 0, end: 0, net: true };
  if (n < C.left) { C.left = n; C.hit = now; C.which = n % 3; }
  return C;
}

// ---------------------------------------------------------------- the little cards
const oneCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ONE_HALO = (() => {
  const rows = ['...ooooooooo...', '.oowwwwwwwyyoo.', 'owwyyyyyyyyyggo', 'oyyo.......oygo', 'oyyyooooooogggo', '.ooyyywwyyggoo.', '...ooooooooo...'], K = { o: '#9a5a12', w: '#ffffff', y: '#fff0a8', g: '#ffcf4a' };
  const c = oneCv(15, 7), g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (K[ch]) { g.fillStyle = K[ch]; g.fillRect(x, y, 1, 1); } })); return c;
})();
// each wing on its own: only its biggest connected shape is kept (the sheet has specks and neighbours round it)
const ONE_WINGS = {};
function oneWing(side) {
  if (ONE_WINGS[side]) return ONE_WINGS[side];
  if (!WING_IMG.complete || !WING_IMG.naturalWidth) return null;
  const [bx, by, w, h] = WING_SPR.whitegold[side], c = oneCv(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(WING_IMG, bx, by, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), id = new Int32Array(w * h); let best = 0, most = 0, n = 0;
  for (let k = 0; k < w * h; k++) {
    if (id[k] || d.data[k * 4 + 3] < 90) continue;
    n++; let cnt = 0; const st = [k]; id[k] = n;
    while (st.length) { const q = st.pop(), x = q % w; cnt++; for (const z of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (z >= 0 && z < w * h && !id[z] && d.data[z * 4 + 3] >= 90) { id[z] = n; st.push(z); } }
    if (cnt > most) { most = cnt; best = n; }
  }
  for (let k = 0; k < w * h; k++) if (id[k] !== best) d.data[k * 4 + 3] = 0;
  g.putImageData(d, 0, 0); return (ONE_WINGS[side] = c);
}
// the caster's face: 18 x 17 pixels of their own body sprite, facing you, no weapon. null while the sheet is loading
const ONE_FACES = new WeakMap();
function oneFace(a) {
  const B = a.banks; if (!B || !B.body || !B.anims) return null; if (ONE_FACES.has(B.body)) return ONE_FACES.get(B.body);
  const im = B.body.canvas || img(B.body.imgs ? B.body.imgs[0] : B.body.img); if (!im || im.complete === false || !(im.width || im.naturalWidth)) return null;
  const N = 200, t = oneCv(N, N), g = t.getContext('2d', { willReadFrequently: true }), A = B.anims.idle || B.anims.walk, e = seqFrame(A[2] || A[0], 0, true), keep = ctx; g.imageSmoothingEnabled = false;
  try { ctx = g; drawBankFrame(B.body, e, 100, 150); } finally { ctx = keep; }
  const d = g.getImageData(0, 0, N, N).data, at = (x, y) => d[(y * N + x) * 4 + 3] > 40; let X0 = N, X1 = 0, Y0 = N, Y1 = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y)) { if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
  if (Y1 <= Y0) return null;
  // (a small body has a big head, so more of it is face; the Iron Sentinel's helmet is not)
  const hh = Math.round((Y1 - Y0) * (a.cls !== 10 && Y1 - Y0 < 31 ? 0.87 : 0.74));
  for (let y = Y0 + 5; y < Y0 + hh; y++) for (let x = 0; x < N; x++) if (at(x, y)) { if (x < X0) X0 = x; if (x > X1) X1 = x; }
  const f = oneCv(18, 17); f.getContext('2d').drawImage(t, Math.round((X0 + X1 + 1) / 2) - 9, Y0 + hh - 17, 18, 17, 0, 0, 18, 17); ONE_FACES.set(B.body, f); return f;
}
// one card, W screen pixels wide (its wings and halo reach past that); no face: the blank card's pale gold window. null while art loads
function oneBuild(W, face) {
  const f = img(ONE.float), L = oneWing('L'), R = oneWing('R'); if (!f || !f.complete || !f.naturalWidth || !L || !R) return null;
  const q = W / f.naturalWidth, H = Math.round(f.naturalHeight * q), wh = Math.round(H * 0.86), ww = Math.round(wh * L.width / L.height), px = Math.max(1, Math.round(W / 20)), top = 8 * px;
  const c = oneCv(W + ww * 2 - Math.round(W * 0.2), top + H), g = c.getContext('2d'), cx = Math.round(c.width / 2), wy = Math.max(0, top + Math.round(H * 0.42 - wh / 2)), x0 = Math.round(cx - W / 2);
  g.imageSmoothingQuality = 'high'; g.drawImage(L, cx - W * 0.4 - ww, wy, ww, wh); g.drawImage(R, cx + W * 0.4, wy, ww, wh); g.drawImage(f, x0, top, W, H);
  const ax = Math.round(x0 + 45 * q), ay = Math.round(top + 44 * q), aw = Math.round(125 * q), ah = Math.round(119 * q), lg = g.createRadialGradient(ax + aw / 2, ay + ah / 2, 1, ax + aw / 2, ay + ah / 2, aw * 0.7);
  lg.addColorStop(0, face ? '#5a6ab0' : '#fff8dc'); lg.addColorStop(1, face ? '#1a1c40' : '#e6b64e'); g.fillStyle = lg; g.fillRect(ax, ay, aw, ah); g.imageSmoothingEnabled = false;
  if (face) { const r = Math.max(aw / 18, ah / 17), n = r < 1.25 ? 1 : r; g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); g.drawImage(face, Math.round(ax + aw / 2 - 9 * n), Math.round(ay + ah / 2 - 8.5 * n), Math.round(18 * n), Math.round(17 * n)); g.restore(); }
  const lw = Math.max(2, Math.round(W / 22)); g.strokeStyle = '#3a1c06'; g.lineWidth = lw; g.strokeRect(x0 + lw / 2, top + lw / 2, W - lw, H - lw);
  g.drawImage(ONE_HALO, Math.round(cx - 7.5 * px), 0, 15 * px, 7 * px); return c;
}
function oneTint(s, col) { const c = oneCv(s.width, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
// kept per face and size: the card, the one behind you (a little darker) and the one just struck (white)
const ONE_SET = new WeakMap(), ONE_BLANK = {};
function oneSprites(a, W) {
  const face = oneFace(a), key = face || ONE_BLANK; let M = ONE_SET.get(key); if (!M) ONE_SET.set(key, M = new Map()); let S = M.get(W); if (S) return S;
  const front = oneBuild(W, face); if (!front) return null; if (M.size > 5) M.clear();
  M.set(W, S = { front, back: oneTint(front, 'rgba(70,30,10,0.2)'), white: oneTint(front, 'rgba(255,255,230,0.85)') }); return S;
}
function oneRing(a, front, now) {
  const C = a.chance, t = ctx.getTransform(), S = oneSprites(a, Math.max(18, Math.round(ONE.w * t.a))); if (!S) return;
  // in: they grow out from the caster; out: they drift away and fade
  const born = Math.min(1, (now - C.t0) / 450), gone = C.end ? Math.min(1, (now - C.end) / ONE.fade) : 0, reach = (0.3 + 0.7 * (1 - (1 - born) ** 2)) * (1 + gone * 0.8), al = Math.min(1, born * 1.5) * (1 - gone); if (al <= 0) return;
  const cy = a.y - 12 - (a.z || 0), rx = ONE.rx * reach, ry = ONE.ry * reach;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const th = (now % ONE.lap) / ONE.lap * Math.PI * 2 + i * Math.PI * 2 / 3, s = Math.sin(th); if ((s >= 0) !== front) continue;
    const x = a.x + Math.cos(th) * rx, y = cy + s * ry + Math.sin(now / 500 + i * 2) * 0.8 - gone * 10, wk = 0.42 + 0.58 * Math.abs(s);
    for (let q = 1; q < 4; q++) { const u = th - q * 0.16; ctx.globalAlpha = al * (0.42 - q * 0.1); ctx.fillStyle = '#ffdc6e'; ctx.fillRect(Math.round(a.x + Math.cos(u) * rx) - 1, Math.round(cy + Math.sin(u) * ry + q * 5 - 9), 2, 2); }
    const im = C.hit && now - C.hit < ONE.flash && C.which === i ? S.white : front ? S.front : S.back, w = Math.max(2, Math.round(im.width * wk));
    ctx.save(); ctx.globalAlpha = al; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, Math.round(t.a * x + t.e - w / 2), Math.round(t.d * y + t.f - im.height / 2), w, im.height); ctx.restore();
  }
  ctx.restore();
}
// how many hits are left, over the head (above a title, when one is worn there)
function oneCount(a) {
  const pr = window.GAME && GAME.profile, mine = pr && GAME.world && a === GAME.world.player, up = mine && typeof TITLE_BY !== 'undefined' && TITLE_BY[pr.title] ? 38 : 24;
  text(String(a.chance.left), a.x, Math.round(a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) - up), ONE.num, 11);
}
{
  const base = drawActor; drawActor = function (a, now, ...r) {
    if (!a || !a.chance || a.dead || a.kind !== 'player') return base.call(this, a, now, ...r);
    const t = performance.now(); oneRing(a, false, t); const o = base.call(this, a, now, ...r); oneRing(a, true, t);
    if (a.chance.left > 0) { const W = window.GAME && GAME.scene === 'world' && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => { if (oneUp(a)) oneCount(a); }); else oneCount(a); }
    return o;
  };
}

// ---------------------------------------------------------------- the card's own look: our frames in gold at every rank, three blank cards in the window
let oneWorn = 0;
function oneWear(c, fn) {
  if (!c || c.sp !== ONE.sp || c.fusion || oneWorn) return fn();
  const F = CARD_FRAMES.map(q => [q.src, q.ink, q.soft, q.line]), M = MINI_FRAMES.slice(), N = NAME_METAL[c.tier];
  // (a frame colour bought with Souls still colours it: soulframes.js)
  if (typeof skinImgs === 'function') { const S = skinImgs(); S.add(img(ONE.full)); S.add(img(ONE.mini)); }
  oneWorn++; for (const q of CARD_FRAMES) { q.src = ONE.full; q.ink = ONE.ink; q.soft = ONE.soft2; q.line = ONE.line; } MINI_FRAMES.fill(ONE.mini); if (N) NAME_METAL[c.tier] = ONE.name;
  try { return fn(); } finally { oneWorn--; CARD_FRAMES.forEach((q, i) => { [q.src, q.ink, q.soft, q.line] = F[i]; }); M.forEach((v, i) => { MINI_FRAMES[i] = v; }); if (N) NAME_METAL[c.tier] = N; }
}
{ const b = drawCardFrameArt; drawCardFrameArt = function (c, ...a) { return oneWear(c, () => b.call(this, c, ...a)); }; }
{ const b = drawMiniFrameArt; drawMiniFrameArt = function (c, ...a) { return oneWear(c, () => b.call(this, c, ...a)); }; }
// is all its art in? (asked for as soon as a hero plays, oneMailTick, so the card is never drawn before its frame has loaded)
const oneReady = () => [ONE.full, ONE.mini, ONE.float].map(img).every(i => i && i.complete && i.naturalWidth) && !!oneWing('L') && !!oneWing('R');
// (the foil view of an SSS+ card keeps its first picture: not made until the art is in, cardfoil.js)
if (typeof foilBase === 'function') { const b = foilBase; foilBase = function (c, ...a) { return c && c.sp === ONE.sp && !c.fusion && !oneReady() ? null : b.call(this, c, ...a); }; }
const ONE_ART = new Map();
{
  const base = arcanaArt; arcanaArt = function (sp, x, y, w, h) {
    if (sp !== ONE.sp) return base.call(this, sp, x, y, w, h);
    const t = ctx.getTransform(), sz = Math.min(w, h) * Math.abs(t.a), W = Math.max(5, Math.round(sz * 0.21)); let im = ONE_ART.get(W);
    if (!im) { im = oneBuild(W, null); if (im) { if (ONE_ART.size > 30) ONE_ART.clear(); ONE_ART.set(W, im); } }
    ctx.save(); const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, w * 0.8); g.addColorStop(0, '#8a5a1c'); g.addColorStop(0.55, '#3a2030'); g.addColorStop(1, '#140c22');
    if (oneWorn) { ctx.fillStyle = g; ctx.fillRect(x - w * 0.1, y - h * 0.1, w * 1.2, h * 1.25); }   // (in the card's window, which clips it)
    else { const R = Math.min(w, h) * 0.63, s = ctx.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, R); s.addColorStop(0, '#c8882ecc'); s.addColorStop(1, '#c8882e00'); ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, R, 0, Math.PI * 2); ctx.fill(); }   // (on its own, a soft glow like the other Arcana: ui.js arcanaArt)
    if (im) { const k = 1 / (Math.abs(t.a) || 1); ctx.imageSmoothingQuality = 'high'; for (const [dx, dy] of [[-0.245, 0.2], [0.245, 0.2], [0, -0.17]]) ctx.drawImage(im, x + w / 2 + (dx * sz - im.width / 2) * k, y + h / 2 + (dy * sz - im.height / 2) * k, im.width * k, im.height * k); }
    ctx.restore();
  };
}

// ---------------------------------------------------------------- the letter: one for every hero, new or old, once
const ONE_MAIL = { key: ONE.key, title: 'I JUST NEED 1 CHANCE!', text: 'A blank card for you, Hunter: it takes the face of whoever uses it, and stops 5 hits of any kind. Everyone deserves one chance.' };
function oneMailTick(game) {
  if (!ONE.ready) ONE.ready = oneReady();
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[ONE.key]) return;
  sendMail(game, { ...ONE_MAIL, gifts: { cards: [{ sp: ONE.sp, tier: ONE.tier }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); oneMailTick(game); return r; }; }
