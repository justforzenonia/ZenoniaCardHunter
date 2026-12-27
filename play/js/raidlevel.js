'use strict';
// RAID LEVELS (2026-12-25, the user: "add level to the raid, add a goddess in the raid room, she changes the level of the raid, base
// level is the level it's at, goes up to level 10, each level getting harder"). Shiren, Goddess of Trials, stands before the stained
// glass in every raid room. Level 1 is the raid as it was; each level gives the Behemoth more health and stronger, quicker attacks
// (OR_LV and orLvX in onlineraid.js, used in orStartFight). The room's host chooses, friends can look. A change clears everybody's
// READY, so nobody goes in at a level they did not see. The level stays from fight to fight, and goes
// with the room when another hunter takes it over. A new room starts at the level its host set last (the same day, the user: "it remembers the
// raid level you set, increase to level 15"): pr.oraid.lv. R.rlPick: chosen in this very room, so orMerge leaves a lone host here; a level
// that was only remembered does not keep hunters apart. pr.oraid.top: the highest level this hunter has beaten.
const RLV = { at: { x: 272, y: 206 }, near: 30, col: '#ffb0a8', win: { x: 96, y: 36, w: 448, h: 278 },
  says: ['How brave are you today, hunter?', 'The Behemoth listens to me. A little.', 'Rest first, if you need to. I will wait.', 'Every trial ends. So will this one.'] };
GODDESSES.raid = ['Shiren', 'Goddess of Trials', '']; GODDESS_HUE.raid = 0.0;
const rlvLevel = game => { const V = orView(game); return (V && V.rl) || 1; };
const rlvWait = game => { const V = orView(game); return !!V && V.ph === 'wait' && !V.resume && !orArena(game); };
const rlvKept = pr => Math.max(1, Math.min(OR_LV.max, Math.floor(orState(pr).lv) || 1));
const rlvCol = l => (l > 10 ? mixCol('#ff5a4a', '#c878ff', (l - 10) / 5) : l <= 1 ? OR_BOSS.col : mixCol(l <= 5 ? '#8fffb0' : '#ffd23f', l <= 5 ? '#ffd23f' : '#ff5a4a', l <= 5 ? (l - 2) / 3 : (l - 5) / 5));

// (her red, softened once: the recolouring makes it a pure, glaring red)
let rlvSoftBank = null;
function rlvSprite(x, y, k, now) {
  const B = goddessBank('raid'); if (!B) return;
  if (rlvSoftBank !== B.canvas) { rlvSoftBank = B.canvas; const g = B.canvas.getContext('2d'), I = g.getImageData(0, 0, B.canvas.width, B.canvas.height), d = I.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] > 120 && d[i] - Math.max(d[i + 1], d[i + 2]) > 90) { d[i] = Math.round(d[i] * 0.8); d[i + 1] = Math.min(255, d[i + 1] + 34); d[i + 2] = Math.min(255, d[i + 2] + 44); }
    g.putImageData(I, 0, 0); }
  drawGoddessSprite('raid', x, y, k, now);
}
// ---- her in the room, on every screen (like the Raid Trader)
function rlvObject() {
  return { x: RLV.at.x, y: RLV.at.y, bottom: RLV.at.y, rlv: true, rtr: true, draw: (o, now) => {   // (rtr: put away in the arena with the trader)
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(o.x - 8, o.y - 1, 16, 3); ctx.fillRect(o.x - 6, o.y - 2, 12, 5);
    rlvSprite(o.x, o.y + Math.sin(now / 800) * 1.2 - 1, 1, now);
  } };
}
{ const base = orRoomWorld; orRoomWorld = () => { const w = base(); w.objects.push(rlvObject()); return w; }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.or && !T2.ora) w.objects.push(rlvObject()); return w; }; }
const rlvNear = w => { const p = w && w.player; return !!p && !w.oraArena && !p.dead && Math.hypot(p.x - RLV.at.x, p.y - RLV.at.y) < RLV.near; };
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game) || game.world.oraArena) return;
    const s = `${GODDESSES.raid[0]} · Raid level ${rlvLevel(game)}`, y = RLV.at.y - 44, wv = textW(s, 7) + 12;
    ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RLV.at.x - wv / 2, y - 6, wv, 12, 4); ctx.fill(); text(s, RLV.at.x, y + 0.2, RLV.col, 7);
    if (rlvNear(w)) { const t = 'Enter: raid level', tw = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RLV.at.x - tw / 2, y - 20, tw, 12, 4); ctx.fill(); text(t, RLV.at.x, y - 13.8, '#ffffff', 7); }
  };
}
{
  const base = orKeys;
  orKeys = game => {
    if (!game.menu && rlvNear(game.world) && rlvWait(game) && hit('Enter', 'NumpadEnter')) { consume('Enter'); consume('NumpadEnter'); game.openMenu(rlvMenu(game)); return; }
    return base(game);
  };
}

// ---- her window: fifteen levels, what the chosen one does, one button
function rlvMenu(game) { return { type: 'orlevel', tab: 0, cur: rlvLevel(game) - 1, t: 0 }; }
const rlvTab = i => ({ x: RLV.win.x + 150 + i * 93, y: RLV.win.y + 14, w: 90, h: 20 });
const rlvCell = i => ({ x: RLV.win.x + 150 + (i % 5) * 56, y: RLV.win.y + 42 + Math.floor(i / 5) * 35, w: 50, h: 31 });
const rlvGo = () => ({ x: RLV.win.x + 150, y: RLV.win.y + RLV.win.h - 40, w: 188, h: 22 });
const rlvShut = () => ({ x: RLV.win.x + 346, y: RLV.win.y + RLV.win.h - 40, w: 80, h: 22 });
function rlvSet(game, l) {
  const R = game.world && game.world.oraid; if (!orHost(game) || !R || R.ph !== 'wait' || R.goAt || R.resume) return false;
  l = Math.max(1, Math.min(OR_LV.max, l)); orState(game.profile).lv = l; R.rlPick = true; game.save(); if (l === (R.rl || 1)) return true;
  const any = Object.keys(R.ready).length; R.rl = l; R.ready = {}; R.cd = 0; R.go = false;
  orSay(game, `RAID LEVEL ${l}${any ? ' · press READY again' : ''}`); return true;
}
function updateRlv(game, m, dt) {
  m.t += dt || 0; const k = navInput(), host = orHost(game);
  if (!orIn(game) || !rlvWait(game)) { game.closeMenu(); return; }   // (the gate opened)
  const S = rlvShut(), B = rlvGo();
  if (k.back || clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; game.closeMenu(); return; }
  for (let i = 0; i < 3; i++) { const Q = rlvTab(i); if (clicked(Q.x, Q.y, Q.w, Q.h)) { m.tab = i; mouse.click = false; } }
  if (hit('KeyQ')) m.tab = (m.tab + 2) % 3; else if (hit('Tab', 'KeyE')) m.tab = (m.tab + 1) % 3;
  if (m.tab) { if (k.ok || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; (m.tab === 2 ? zcBuyOrUse : xcBuyOrUse)(game); } return; }
  const N = OR_LV.max; if (k.l) m.cur = (m.cur + N - 1) % N; if (k.r) m.cur = (m.cur + 1) % N; if (k.u) m.cur = (m.cur + N - 5) % N; if (k.d) m.cur = (m.cur + 5) % N;
  for (let i = 0; i < OR_LV.max; i++) { const C = rlvCell(i); if (clicked(C.x, C.y, C.w, C.h)) { m.cur = i; mouse.click = false; } }
  if (host && (k.ok || clicked(B.x, B.y, B.w, B.h))) { mouse.click = false; if (rlvSet(game, m.cur + 1)) { if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.closeMenu(); } }
}
function drawRlv(game, m, now) {
  const W = RLV.win, G = GODDESSES.raid, V = orView(game), at = rlvLevel(game), l = m.cur + 1, col = rlvCol(l), top = orState(game.profile).top || 0, host = orHost(game), ax = W.x + 76;
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(W.x, W.y, W.w, W.h);
  // her, large
  const gl = ctx.createRadialGradient(ax, W.y + 88, 6, ax, W.y + 88, 62); gl.addColorStop(0, 'rgba(255,150,140,0.26)'); gl.addColorStop(1, 'rgba(255,150,140,0)'); ctx.fillStyle = gl; ctx.fillRect(W.x + 12, W.y + 24, 128, 128);
  ctx.save(); ctx.imageSmoothingEnabled = false; rlvSprite(ax, W.y + 138 + Math.sin(now / 900) * 1.5, 3, now); ctx.restore();
  goldText(G[0].toUpperCase(), ax, W.y + 164, 11, { spacing: 1 }); text(G[1], ax, W.y + 178, RLV.col, 7);
  wrap(`"${RLV.says[Math.floor(now / 9000) % RLV.says.length]}"`, 116, 7).slice(0, 4).forEach((s, i) => text(s, ax, W.y + 196 + i * 11, '#e8e2cf', 7));
  ['RAID LEVEL', 'EXP CARD', 'Z COIN CARD'].forEach((s, i) => popupButton({ ...rlvTab(i), label: s, primary: m.tab === i, col: i ? '#ffd23f' : RLV.col }, now));
  if (m.tab) { drawXcShop(game, m, now); return; }
  for (let i = 0; i < OR_LV.max; i++) {
    const C = rlvCell(i), n = i + 1, on = i === m.cur, cc = rlvCol(n), hov = hovered(C.x, C.y, C.w, C.h);
    ctx.fillStyle = on ? mixCol(cc, '#1a100a', 0.66) : hov ? 'rgba(74,52,32,0.95)' : 'rgba(30,20,13,0.92)'; rrect(ctx, C.x, C.y, C.w, C.h, 4); ctx.fill();
    ctx.strokeStyle = on ? cc : hexA(cc, 0.45); ctx.lineWidth = on ? 1.6 : 0.9; rrect(ctx, C.x + 0.5, C.y + 0.5, C.w - 1, C.h - 1, 4); ctx.stroke();
    text(String(n), C.x + C.w / 2, C.y + (n === at || n <= top ? 11 : 16), on ? '#ffffff' : cc, 14);
    if (n === at) text('NOW', C.x + C.w / 2, C.y + 24, '#ffe9a8', 7); else if (n <= top) text('✓', C.x + C.w / 2, C.y + 24, '#8fffb0', 8);
  }
  // what it does
  const y0 = W.y + 150, x0 = W.x + 150, pc = q => `+${Math.round((orLvX(q, l) - 1) * 100)}%`;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, x0, y0, 276, 80, 5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.5); ctx.lineWidth = 0.9; rrect(ctx, x0 + 0.5, y0 + 0.5, 275, 79, 5); ctx.stroke();
  text(`LEVEL ${l}`, x0 + 10, y0 + 12, col, 8, 'left'); text(top ? `Highest win: level ${top}` : 'No raid win yet', x0 + 266, y0 + 12, '#c9c1a8', 7, 'right');
  [['Behemoth health', 'hp'], ['Behemoth attack', 'atk'], ['Attack speed', 'haste']].forEach(([s, q], i) => {
    const y = y0 + 28 + i * 14; text(s, x0 + 10, y, '#f0e8d8', 7.5, 'left'); text(l === 1 ? 'normal' : pc(q), x0 + 266, y, l === 1 ? '#c9c1a8' : col, 7.5, 'right');
  });
  text('Coins for each win', x0 + 10, y0 + 70, '#ffe9a8', 7.5, 'left'); { const s = `${orPay(l)} R`; text(s, x0 + 266, y0 + 70, '#ffd23f', 8, 'right'); drawRTok(x0 + 258 - textW(s, 8), y0 + 69.5, 11); }
  if (host) popupButton({ ...rlvGo(), label: l === at ? `STAY ON LEVEL ${l}` : `SET LEVEL ${l}  [Enter]`, primary: true, col }, now);
  else text('The room\'s host chooses the level', x0 + 94, rlvGo().y + 11, '#ffe9a8', 7.5);
  popupButton({ ...rlvShut(), label: 'CLOSE' }, now);
}
MAIN_MENU_UPDATE.orlevel = (g, m, d) => updateRlv(g, m, d);
MAIN_MENU_DRAW.orlevel = (g, m, n) => drawRlv(g, m, n);

// ---- THE GOLDEN EXP CARD (the same day, the user: "the goddess sells a key item, it's a golden card that passively gains exp, clicking
// on it in inventory gives you the option to absorb the exp or do it later", "the card has an R coin, only obtainable from that goddess,
// cost 150 coin"). A KEY item (the bag's KEY page). It fills by the real clock, also while the game is closed: one whole bar of the
// hero's own level in XC.fill ms, and holds no more than that. At level 101 the EXP goes to Ascension, as any EXP does.
const XC = { price: 150, fill: 8 * 3600000, col: '#ffd23f', art: 'assets/chance_float.png' };
const xcOf = pr => (pr && pr.keyItems && pr.keyItems.xpcard) || null;
const xcMax = pr => expNeed(Math.min(pr.lv || 1, MAX_LV));
function xcTick(pr) {   // what it holds now
  const S = xcOf(pr); if (!S) return 0; const now = Date.now(), cap = xcMax(pr), gone = Math.max(0, now - (S.at || now));
  S.xp = Math.min(cap, (+S.xp || 0) + gone / XC.fill * cap); S.at = now; return Math.floor(S.xp);
}
const xcFull = pr => xcTick(pr) >= xcMax(pr) - 1;
const xcLeft = pr => { const ms = (1 - Math.min(1, xcTick(pr) / xcMax(pr))) * XC.fill, M = Math.ceil(ms / 60000), h = Math.floor(M / 60), q = M % 60; return h ? `${h} h ${q} min` : `${q} min`; };
function drawXpCard(cx, cy, h, now, zc) {   // (zc: the Golden Z Coin Card's face, a Z coin and COIN)
  const im = img(XC.art), w = h * 214 / 289; if (!im || !im.complete || !im.naturalWidth) return;
  const k = 0.5 + 0.5 * Math.sin(now / 800);
  ctx.save(); ctx.shadowColor = '#ffd25a'; ctx.shadowBlur = (h > 60 ? 6 + 4 * k : 2 + 2 * k) * RES; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
  // (measured in the 214 x 289 art: the picture window's middle, and the name plate's)
  // (in the bag the card is 45 high: the coin stays inside its window and the plate is too small for a word)
  // (one size on both cards, 2026-12-25, the user: "make the R coin the same size as the Z coin card's")
  (zc ? drawZTok : drawRTok)(cx, cy - h / 2 + h * 107 / 289, Math.round(h * 0.373)); if (h > 60) text(zc ? 'COIN' : 'EXP', cx, cy - h / 2 + h * 203 / 289, '#fff4c8', 7);
}
function xcAsk(game) {
  const pr = game.profile, n = xcTick(pr);
  if (n < 1) { rlvTell(game, 'The Golden EXP Card is empty · it fills by itself', '#c9c1a8'); return; }
  zAsk({ title: 'ABSORB THE EXP?', name: `${n.toLocaleString('en-US')} EXP`, nameCol: '#ffe27a', lines: [xcFull(pr) ? 'The card is full' : `It keeps filling: full in ${xcLeft(pr)}`], yes: 'ABSORB', no: 'LATER', col: XC.col, onYes: () => {
    const got = xcTick(pr), S = xcOf(pr); if (!S || got < 1) return; S.xp = 0; S.at = Date.now();
    game.gainExp(got); rlvTell(game, `Absorbed ${got.toLocaleString('en-US')} EXP from the Golden EXP Card`, '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
function rlvTell(game, s, col) { const m = game.menu; if (m && m.type === 'orlevel') m.say = { s, col, at: performance.now() }; else game.toast(s, col); }
function xcBuyOrUse(game) {
  const pr = game.profile; if (xcOf(pr)) { xcAsk(game); return; }
  if (rTok(pr) < XC.price) { rlvTell(game, `You have ${rTok(pr)} of ${XC.price} R · a raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R`, '#ff9a8a'); return; }
  zAsk({ title: `BUY · ${XC.price} R`, name: 'Golden EXP Card', nameCol: '#ffe27a', lines: ['It gathers EXP for you, day and night', `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: XC.col, onYes: () => {
    if (xcOf(pr) || rTok(pr) < XC.price) return; pr.rtok = rTok(pr) - XC.price; keyItems(pr).xpcard = { xp: 0, at: Date.now() };
    rlvTell(game, 'The Golden EXP Card is yours: bag, KEY page', '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
// THE GOLDEN Z COIN CARD (2026-12-25, the user: "the raid boss room goddess also sells a Z coin card, same as the R, but it passively
// gains coins up to 100 when full"; asked which coin, the user chose Z coins). The same price, clock and KEY page as the EXP card:
// ZC.max summon coins in ZC.fill ms, and no more until they are collected. pr.keyItems.zcoincard = { n, at }, n with its fraction.
const ZC = { price: 150, max: 100, fill: 8 * 3600000 };
const zcOf = pr => (pr && pr.keyItems && pr.keyItems.zcoincard) || null;
function zcTick(pr) {   // whole coins it holds now
  const S = zcOf(pr); if (!S) return 0; const now = Date.now();
  S.n = Math.min(ZC.max, (+S.n || 0) + Math.max(0, now - (S.at || now)) / ZC.fill * ZC.max); S.at = now; return Math.floor(S.n + 1e-6);
}
const zcFull = pr => zcTick(pr) >= ZC.max;
const zcLeft = pr => { zcTick(pr); const M = Math.ceil((1 - zcOf(pr).n / ZC.max) * ZC.fill / 60000), h = Math.floor(M / 60), q = M % 60; return h ? `${h} h ${q} min` : `${q} min`; };
const zcWord = n => `${n} Z coin${n === 1 ? '' : 's'}`;
function drawZTok(cx, cy, s) {   // the Z summon coin (assets/coins.png, frame 8: the R coin's own outline, so the two are exactly one size)
  const im = img('assets/coins.png'); if (!im || im.complete === false || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, COIN_ICON * 32, 0, 32, 32, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s); ctx.restore();
}
function zcAsk(game) {
  const pr = game.profile, n = zcTick(pr);
  if (n < 1) { rlvTell(game, 'The Golden Z Coin Card is empty · it fills by itself', '#c9c1a8'); return; }
  zAsk({ title: 'COLLECT THE COINS?', name: zcWord(n), nameCol: '#ffe27a', lines: [zcFull(pr) ? 'The card is full' : `It keeps filling: full in ${zcLeft(pr)}`], yes: 'COLLECT', no: 'LATER', col: XC.col, onYes: () => {
    const got = zcTick(pr), S = zcOf(pr); if (!S || got < 1) return; S.n = Math.max(0, S.n - got); S.at = Date.now();
    pr.coins = (pr.coins || 0) + got; rlvTell(game, `+${zcWord(got)} from the Golden Z Coin Card`, '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
function zcBuyOrUse(game) {
  const pr = game.profile; if (zcOf(pr)) { zcAsk(game); return; }
  if (rTok(pr) < ZC.price) { rlvTell(game, `You have ${rTok(pr)} of ${ZC.price} R · a raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R`, '#ff9a8a'); return; }
  zAsk({ title: `BUY · ${ZC.price} R`, name: 'Golden Z Coin Card', nameCol: '#ffe27a', lines: ['It gathers Z coins for you, day and night', `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: XC.col, onYes: () => {
    if (zcOf(pr) || rTok(pr) < ZC.price) return; pr.rtok = rTok(pr) - ZC.price; keyItems(pr).zcoincard = { n: 0, at: Date.now() };
    rlvTell(game, 'The Golden Z Coin Card is yours: bag, KEY page', '#ffe27a'); if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); game.save();
  } });
}
// ONE OF EACH FOR A HERO (the same day, the user: "once players buy the Z card or EXP card, unable to buy another one, big sold out
// sticker"): the red sticker lies over the card she sold, and her button only takes out what yours holds.
function drawSoldOut(cx, cy, w, h) {
  const box = (q, col) => { const a = w / 2 - q, b = h / 2 - q; ctx.fillStyle = col; ctx.fillRect(-a + 3, -b, a * 2 - 6, b * 2); ctx.fillRect(-a, -b + 3, a * 2, b * 2 - 6); };
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12);
  ctx.save(); ctx.translate(2, 3); box(0, 'rgba(0,0,0,0.5)'); ctx.restore();
  box(0, '#3a0a0c'); box(1.5, '#fff0d0'); box(4, '#c8242c'); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-w / 2 + 7, -h / 2 + 4, w - 14, 5);
  text('SOLD OUT', 0, 1, '#ffffff', h * 0.6); ctx.restore();
}
function drawXcShop(game, m, now) {
  const zc = m.tab === 2, W = RLV.win, pr = game.profile, own = zc ? zcOf(pr) : xcOf(pr), price = zc ? ZC.price : XC.price, x0 = W.x + 150, y0 = W.y + 51, w0 = 276, h0 = 170;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, x0, y0, w0, h0, 5); ctx.fill(); ctx.strokeStyle = hexA(XC.col, 0.45); ctx.lineWidth = 0.9; rrect(ctx, x0 + 0.5, y0 + 0.5, w0 - 1, h0 - 1, 5); ctx.stroke();
  drawXpCard(x0 + 52, y0 + 70, 100, now, zc);
  const tx = x0 + 106; text(zc ? 'Golden Z Coin Card' : 'Golden EXP Card', tx, y0 + 18, '#ffe27a', 9, 'left'); text('KEY ITEM', tx, y0 + 31, '#8fffb0', 7, 'left');
  if (!own) wrap(zc ? `Gathers Z coins for summons by itself, even while the game is closed. It holds ${ZC.max}. Open it in your bag to collect them.` : 'Gathers EXP by itself, even while the game is closed. Open it in your bag to absorb the EXP, or leave it for later.', w0 - 116, 7.5).slice(0, 6).forEach((s, i) => text(s, tx, y0 + 46 + i * 12, '#f0e8d8', 7.5, 'left'));
  if (own) {
    text('Yours. She sells one to each hero.', tx, y0 + 114, '#ffe9a8', 7.5, 'left'); drawSoldOut(x0 + w0 / 2, y0 + 72, 224, 46);
    const n = zc ? zcTick(pr) : xcTick(pr), k = clamp(n / (zc ? ZC.max : xcMax(pr)), 0, 1), full = zc ? zcFull(pr) : xcFull(pr);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + 12, y0 + 136, w0 - 24, 7); ctx.fillStyle = XC.col; ctx.fillRect(x0 + 12, y0 + 136, Math.round((w0 - 24) * k), 7);
    text(zc ? `${n} / ${ZC.max} Z coins inside` : `${n.toLocaleString('en-US')} EXP inside`, x0 + 12, y0 + 155, '#ffffff', 7.5, 'left'); text(full ? 'FULL' : `full in ${zc ? zcLeft(pr) : xcLeft(pr)}`, x0 + w0 - 12, y0 + 155, '#ffe9a8', 7.5, 'right');
  } else {
    text(zc ? `Full after eight hours: ${ZC.max} Z coins` : 'Full after eight hours: one whole level bar', x0 + w0 / 2, y0 + 137, '#c9c1a8', 7);
    const s = `${price} R`, b = `you have ${rTok(pr)}`; drawRTok(x0 + 22, y0 + 154, 13); text(s, x0 + 32, y0 + 154.5, rTok(pr) >= price ? '#ffd23f' : '#ff9a8a', 9, 'left'); text(b, x0 + w0 - 12, y0 + 154.5, '#e8e2cf', 7.5, 'right');
  }
  popupButton({ ...rlvGo(), label: own ? (zc ? 'COLLECT THE COINS  [Enter]' : 'ABSORB THE EXP  [Enter]') : `BUY · ${price} R  [Enter]`, primary: !!own || rTok(pr) >= price, col: XC.col }, now);
  popupButton({ ...rlvShut(), label: 'CLOSE' }, now);
  const S = m.say; if (S && performance.now() - S.at < 4000) { const wv = Math.min(W.w - 20, textW(S.s, 7.5) + 20), y = W.y + W.h + 14; ctx.fillStyle = 'rgba(12,8,5,0.94)'; rrect(ctx, VW / 2 - wv / 2, y - 8, wv, 16, 4); ctx.fill(); ctx.strokeStyle = hexA(S.col, 0.7); ctx.lineWidth = 1; rrect(ctx, VW / 2 - wv / 2 + 0.5, y - 7.5, wv - 1, 15, 4); ctx.stroke(); text(S.s, VW / 2, y + 0.3, S.col, 7.5); }
}
// (messages wait until her window closes, like the Raid Trader's)
{ const base = drawToasts; drawToasts = (...a) => { const g = window.GAME, m = g && g.menu; if (!m || m.type !== 'orlevel') return base(...a); const T = g.toasts; g.toasts = []; try { return base(...a); } finally { g.toasts = T; } }; }
// its row on the bag's KEY page (raidtrader.js: e.use is what Enter or a second tap does; e.art draws its picture)
{ const base = rtrKeyList; rtrKeyList = pr => {
  const L = base(pr);
  if (zcOf(pr)) { const n = zcTick(pr); L.unshift({ id: 'zcoincard', name: 'Golden Z Coin Card', col: '#ffe27a', art: (x, y) => drawXpCard(x, y, 45, performance.now(), true), line: `${n} / ${ZC.max} Z coins${zcFull(pr) ? ' · FULL' : ''} · Enter: collect`,
    desc: zcFull(pr) ? 'Full. Collect the coins so it can fill again.' : `Fills by itself. Full in ${zcLeft(pr)}.`, use: g => zcAsk(g) }); }
  if (!xcOf(pr)) return L; const n = xcTick(pr);
  L.unshift({ id: 'xpcard', name: 'Golden EXP Card', col: '#ffe27a', art: (x, y) => drawXpCard(x, y, 45, performance.now()), line: `${n.toLocaleString('en-US')} EXP${xcFull(pr) ? ' · FULL' : ''} · Enter: absorb`,
    desc: xcFull(pr) ? 'Full. Absorb it now, or keep it for later: it holds one whole level bar.' : `Fills by itself. Full in ${xcLeft(pr)}.`, use: g => xcAsk(g) });
  return L;
}; }
// FULL CARDS TELL YOU (2026-12-27, the user: "reminder when golden exp and z coin is full"): a message when one fills up, again every XCF.again ms while
// it stays full, and a gold icon among your effects (buffbar.js) until you empty it.
const XCF = { every: 3000, again: 900000, at: {} };
const xcfList = pr => { const L = []; if (!pr) return L; if (xcOf(pr) && xcFull(pr)) L.push({ key: 'fullxp', name: 'Golden EXP Card is full', does: 'Bag, KEY page: absorb the EXP' }); if (zcOf(pr) && zcFull(pr)) L.push({ key: 'fullzc', name: 'Golden Z Coin Card is full', does: 'Bag, KEY page: collect the coins' }); return L; };
setInterval(() => {
  const g = window.GAME, pr = g && g.profile; if (!pr || (g.scene !== 'world' && g.scene !== 'hub') || (g.scene === 'world' && g.menu)) return;
  const now = Date.now(), L = xcfList(pr); for (const k in XCF.at) if (!L.some(q => q.key === k)) delete XCF.at[k];
  const q = L.find(e => !(now - XCF.at[e.key] < XCF.again)); if (q) { XCF.at[q.key] = now; g.toast(`${q.name.replace(' is', '')}! See Bag, KEY page`, '#ffe27a'); }
}, XCF.every);
