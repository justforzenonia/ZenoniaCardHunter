'use strict';
// K4 WINTER HEARTH (batch 6, 2026-11-27, the user: "BUILD IT"). From 18 to 31 December (real calendar: the same window as the
// Winter Hearth letter, mail.js MAIL_HOLIDAYS 'christmas', read from there) Hearthvale dresses for winter:
//   SNOW      a light, calm snowfall: town air's own Frostmere snowflakes (townair.js TAIR_LOOK[3]) over Hearthvale instead of
//             its petals, a little slower. Still only a dozen flakes on screen.
//   GARLANDS  a thin pine garland along the front eave of every house in town (bank 013), sagging a little between nails,
//             with red berries and small gold bows (at night the bows glow softly). Anchors set by hand per house picture.
//   LANTERNS  the Homecoming's string of paper lanterns (homecoming.js hcGarland), smaller, over the Dojo lane where it meets
//             the plaza: its two posts stand in the pair of round hedges either side of the lane (tiles 22 and 26, row 12).
//   MARKET    a small market stall (the Harvest Stall art, home_art 040:1) on the plaza's open sand south-east of the fountain
//             (tiles 25.7-27.6, rows 22-23: clear of the spawn point, the benches, the road, the lanes and every door), with a
//             vendor behind it. Enter beside it opens WINTER MARKET: warm treats and three winter decorations (only sold here,
//             in the house catalogue they show as locked with where to find them).
// Nothing is saved but what you buy (pr.items, pr.home.stock: the existing fields). Test: window.__whForce = true / false.
// Lantern Night (lanternnight.js) shares the stall: when both are on, the stall sells both lists.
const WHX = {
  look: { cols: ['#ffffff', '#e8f2ff', '#f4f8ff'], size: 2, fall: 9, sway: 12, glow: false },
  // the stall: its centre, the line its base stands on (village tiles), and its blocked foot
  stall: { tx: 26.6, ty: 23.94, art: '040:1', reach: 30, tag: 58 },
  arch: { tx: 24.4, ty: 12.9, half: 32 },
  vendor: '117',
  treats: [['warmmilk', 70], ['carrotcake', 110], ['pie', 150], ['cheesetoast', 240]],
  decor: [
    { id: 'wh_lantern', name: 'Hearth Lantern', fx: 'ember', art: '034:0', gold: 2500, comfort: 3 },
    { id: 'wh_shrub', name: 'Snowy Shrub', fx: 'frost', art: '034:6', gold: 2000, comfort: 2 },
    { id: 'wh_mat', name: 'Frosted Mat', fx: 'frost', art: '006:5', gold: 1500, comfort: 2, flat: true },
  ],
  // the garland's nails along each house picture's front eave (bank 013 frame -> frame-local pixels, left to right)
  eaves: {
    1: [[6, 49], [26, 42], [48, 37], [70, 42], [90, 49]], 2: [[2, 45], [13, 38], [24, 32], [35, 38], [46, 45]], 3: [[2, 45], [13, 38], [24, 32], [35, 38], [46, 45]],
    4: [[3, 45], [13, 38], [24, 33], [35, 38], [46, 45]], 5: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]], 7: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]],
    8: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]], 9: [[19, 41], [29, 44], [38, 45], [47, 44], [57, 41]], 10: [[17, 34], [27, 37], [37, 38], [47, 37], [57, 34]],
    12: [[28, 38], [37, 35], [46, 34], [55, 35], [64, 38]], 13: [[6, 50], [21, 40], [36, 32], [51, 40], [66, 50]], 14: [[22, 33], [32, 37], [41, 38], [50, 37], [60, 33]],
  },
};
// the winter decorations: into the house catalogue (locked there: only the market sells them), tinted the luxhome way when it is loaded
for (const d of WHX.decor) {
  if (decorOf(d.id)) continue;
  let art = d.art;
  if (typeof LUX === 'object' && typeof HA === 'object' && HA.frames[d.art]) { art = `lux:${d.fx}:${d.art}`; HA.frames[art] = HA.frames[d.art]; }
  HOME_DECOR.push({ id: d.id, name: d.name, art, gold: d.gold, comfort: d.comfort, flat: d.flat, need: [() => false, 'Sold at the Winter Market in Hearthvale (18-31 Dec)'] });
}
// is it Winter Hearth? (the letter's own window; checked at most once a second)
function whxOn() {
  if (typeof window.__whForce === 'boolean') return window.__whForce;
  const t = Date.now(); if (whxOn.at && t - whxOn.at < 1000) return whxOn.v;
  const H = typeof MAIL_HOLIDAYS === 'object' && MAIL_HOLIDAYS.find(h => h.id === 'christmas'), from = H ? H.from : [12, 18], to = H ? H.to : [12, 31];
  const d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  whxOn.at = t; whxOn.v = md >= from[0] * 100 + from[1] && md <= to[0] * 100 + to[1];
  return whxOn.v;
}
// out in Hearthvale itself (the east end of the overworld), not in a house, cave or rift
const whxInTown = w => !!(w && w.overworld && !w.interior && !w.cave && !w.rift && w.player && w.player.x >= TOWN_OX - 4);
// the stall is out when Winter Hearth or Lantern Night is on (lanternnight.js lnxOn)
const whxLantern = () => typeof lnxOn === 'function' && lnxOn();
const whxStallOn = () => whxOn() || whxLantern();
const whxStallPos = () => ({ x: WHX.stall.tx * T + TOWN_OX, y: WHX.stall.ty * T + TOWN_OY });
// 1. SNOW: Frostmere's flakes over Hearthvale while it lasts
{
  const base = drawTownAir;
  drawTownAir = (world, cam, now) => {
    if (!cam || !whxOn() || tairTown(cam.x + WVW / 2) !== 'hv') return base(world, cam, now);
    const keep = TAIR_LOOK.hv; TAIR_LOOK.hv = WHX.look;
    try { return base(world, cam, now); } finally { TAIR_LOOK.hv = keep; }
  };
}
// 2. GARLANDS: Hearthvale's houses, found once per object list
function whxHouses(w) {
  const OB = w.objects || [];
  if (w._whxSrc !== OB || w._whxN !== OB.length) { w._whxSrc = OB; w._whxN = OB.length; w._whxH = OB.filter(o => o.bank === '013' && WHX.eaves[o.fi] && o.x >= TOWN_OX - 4); }
  return w._whxH;
}
function whxGarland(o, now, night) {
  const rec = objRec('013', o.fi), A = WHX.eaves[o.fi]; if (!rec || !A) return;
  const ox = Math.round(o.x + rec[4]), oy = Math.round(o.y + rec[5]), sag = 1.5;
  ctx.save(); ctx.globalAlpha = 1;
  for (let k = 0; k < A.length - 1; k++) {
    const [ax, ay] = A[k], [bx, by] = A[k + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = Math.round(ox + ax + (bx - ax) * u), y = Math.round(oy + ay + (by - ay) * u + sag * Math.sin(Math.PI * u));
      ctx.fillStyle = '#2e5e34'; ctx.fillRect(x, y, 1, 1);
      ctx.fillStyle = i % 2 ? '#5a9a4a' : '#2e5e34'; ctx.fillRect(x, y - 1, 1, 1);
    }
    // a cluster of red berries where it hangs lowest
    const mx = Math.round(ox + (ax + bx) / 2), my = Math.round(oy + (ay + by) / 2 + sag);
    ctx.fillStyle = '#d8453a'; ctx.fillRect(mx, my + 1, 2, 2); ctx.fillStyle = '#96281f'; ctx.fillRect(mx, my + 2, 1, 1); ctx.fillStyle = '#ffb0a0'; ctx.fillRect(mx + 1, my + 1, 1, 1);
  }
  // small gold bows on the nails between; a soft warm glow on them at night
  for (let k = 1; k < A.length - 1; k++) {
    const x = ox + A[k][0], y = oy + A[k][1];
    if (night > 0.2) { ctx.globalAlpha = 0.25 * night * (0.8 + 0.2 * Math.sin(now / 900 + k + o.x)); ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x + 0.5, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillStyle = '#e8a83a'; ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
}
// 3. the Homecoming lanterns over the Dojo lane, smaller, their posts in the two round hedges
function whxArch(now) {
  if (typeof hcGarland !== 'function') return;
  const x = WHX.arch.tx * T + TOWN_OX, y = WHX.arch.ty * T + TOWN_OY, s = WHX.arch.half / 60;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y - 82 * s)); ctx.scale(s, s); hcGarland(now); ctx.restore();
}
// 4. THE STALL: the Harvest Stall art with its vendor behind it
function whxVendorNpc() { const L = whxLantern() && typeof LNX === 'object' ? LNX.vendor : WHX.vendor; return D.npcs[L] ? L : Object.keys(D.npcs)[0]; }
function whxDrawVendor(x, y) {
  const B = D.npcs[whxVendorNpc()], e = B && B.anims && B.anims.idle && B.anims.idle[2] && B.anims.idle[2][0]; if (!e) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(B, e, Math.round(x), Math.round(y)); ctx.restore();
}
function whxDrawStall(now) {
  const P = whxStallPos(), sx = P.x, by = P.y;
  drawHomeArt(WHX.stall.art, sx, by - 10);
  // a short string of lanterns along the stall's top: warm for winter, the season week's colour on Lantern Night
  const col = whxLantern() && typeof lnxWeek === 'function' ? lnxWeek().col : '#ffcf7a';
  ctx.save(); ctx.strokeStyle = 'rgba(60,40,24,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sx - 14, by - 29); ctx.quadraticCurveTo(sx, by - 24, sx + 14, by - 29); ctx.stroke();
  for (const [dx, dy] of [[-7, -27.5], [0, -26.5], [7, -27.5]]) { ctx.fillStyle = col; rrect(ctx, sx + dx - 1.5, by + dy, 3, 4, 1); ctx.fill(); ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(sx + dx - 0.5, by + dy + 2.5, 1, 1); }
  ctx.restore();
}
function whxStallNear(w) {
  if (!whxStallOn() || !whxInTown(w)) return null;
  const P = whxStallPos(), p = w.player, d = Math.hypot(P.x - p.x, P.y + 4 - p.y);
  return d < WHX.stall.reach ? d : null;
}
// the stall's foot is solid (only while it is out): the lower half of its picture
function whxBlock(w) {
  if (w._whxBlk || !w.overworld || !w.blocked) return; w._whxBlk = true;
  const base = w.blocked;
  w.blocked = (x, y, a) => { if (whxStallOn()) { const P = whxStallPos(); if (x > P.x - 14 && x < P.x + 14 && y > P.y - 14 && y < P.y + 1) return true; } return base(x, y, a); };
}
// everything in the world's depth order (sideareas.js drawSideShrines hands out the list)
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    if (!w || !w.overworld || w.interior || !w.player || !w.cam) return r;
    const winter = whxOn(), lantern = whxLantern(); if (!winter && !lantern) return r;
    const cam = w.cam, Z = w.zoom || ZOOM, vw = VW / Z, vh = VH / Z, seen = (x, y, m) => x > cam.x - m && x < cam.x + vw + m && y > cam.y - m && y < cam.y + vh + m * 2;
    if (cam.x + vw < TOWN_OX - 40) return r;   // (nowhere near Hearthvale)
    const night = typeof nightK === 'function' ? nightK(GAME.profile) : 0;
    if (winter) for (const o of whxHouses(w)) if (seen(o.x, o.y, 100)) items.push({ y: (o.sortY ?? o.bottom ?? o.y) + 0.01, draw: () => whxGarland(o, now, night) });
    const ax = WHX.arch.tx * T + TOWN_OX, ay = WHX.arch.ty * T + TOWN_OY;
    if (seen(ax, ay, 80)) items.push({ y: ay, draw: () => whxArch(now) });
    const P = whxStallPos();
    if (seen(P.x, P.y, 60)) {
      whxBlock(w);
      items.push({ y: P.y - 23, draw: () => whxDrawVendor(P.x, P.y - 22) });
      items.push({ y: P.y, draw: () => whxDrawStall(now) });
      const near = whxStallNear(w), title = whxMarketName();
      if (Math.hypot(P.x - w.player.x, P.y - w.player.y) < 90) items.push({ y: P.y + 40, draw: () => {
        worldTag([[title, lantern ? lnxWeek().col : '#ffe0b0', 7.5]], P.x, P.y - WHX.stall.tag);
        if (near != null && !(window.GAME && GAME.menu)) text(`Enter: ${title}`, P.x, P.y + 10, '#ffe9a8', 7);
      } });
    }
    return r;
  };
}
const whxMarketName = () => whxLantern() ? (whxOn() ? 'Lantern Night Market' : 'Lantern Night Stall') : 'Winter Market';
// Enter beside the stall opens it, unless a person with something to say stands nearer
{
  const base = townInteract;
  townInteract = (game, w) => {
    const d = whxStallNear(w);
    if (d != null) {
      const p = w.player; let nearer = false;
      for (const a of w.actors) if (a.role && !a.away && dist(a, p) < d) { nearer = true; break; }
      if (!nearer) { game.openMenu(whxMenu()); return true; }
    }
    return base(game, w);
  };
}
// THE MENU: the shared shop panel (home.js panelMenu / panelNav), buy only
function whxMenu() { return { type: 'whstall', cur: 0, scroll: 0 }; }
function whxRows(game) {
  const pr = game.profile, H = homeBits(pr), out = [], gold = pr.gold || 0;
  const food = (id, price, sub) => { if (ITEMS[id] && !out.some(r => r.item === id)) out.push({ item: id, icon: itemIcon(id), name: ITEMS[id].name, sub: sub || ITEMS[id].desc, right: fmtG(price), price, rightCol: gold >= price ? '#ffd23f' : '#8a6a4a' }); };
  if (whxLantern() && typeof lnxRows === 'function') for (const [id, price, sub] of lnxRows(pr)) food(id, price, sub);
  if (whxOn()) {
    for (const [id, price] of WHX.treats) food(id, price);
    for (const d0 of WHX.decor) {
      const d = decorOf(d0.id); if (!d) continue;
      const draw = typeof luxRowDraw === 'function' && d.art.slice(0, 4) === 'lux:' ? luxRowDraw(d) : decorRow(d);
      out.push({ decor: d, draw, name: d.name, sub: `Decoration · Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: fmtG(d0.gold), price: d0.gold, rightCol: gold >= d0.gold ? '#ffd23f' : '#8a6a4a' });
    }
  }
  return out;
}
function updateWhStall(game, m) {
  if (!whxStallOn()) { game.closeMenu(); return; }
  const pr = game.profile, rows = whxRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${fmtG(r.price)})`, '#ff8a8a'); return; }
  pr.gold -= r.price;
  if (r.decor) { const H = homeBits(pr); H.stock[r.decor.id] = (H.stock[r.decor.id] || 0) + 1; game.toast(`Bought the ${r.decor.name}: place it at home (Decorate > PLACE)`, '#ffd27a'); }
  else { addItem(pr, r.item, 1); game.toast(`Bought ${ITEMS[r.item].name}`, '#ffe9a8'); }
  game.save();
}
function drawWhStall(game, m, now) {
  const lantern = whxLantern(), W = lantern && typeof lnxWeek === 'function' ? lnxWeek() : null;
  panelMenu(m, { title: whxMarketName().toUpperCase(), gold: game.profile.gold || 0, rows: whxRows(game), empty: 'The stall is packing up for tonight.',
    info: lantern ? `Lantern Night · ${W ? W.name : ''} treats` : 'Winter Hearth · 18-31 December', keys: '↑↓ choose · Enter buy · Esc close' }, now);
}
MAIN_MENU_UPDATE.whstall = (g, m2, d) => updateWhStall(g, m2, d);
MAIN_MENU_DRAW.whstall = (g, m2, t) => drawWhStall(g, m2, t);
