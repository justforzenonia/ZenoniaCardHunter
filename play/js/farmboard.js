'use strict';
// THE FARM BOARD: the same iron frame and slate pages as the partner screens. The left page is your farm at a glance (level, XP, the watering can, the Blessing);
// the right page has three tabs: FARM (today's order and the next plot), SKILLS (what your Farm Points buy) and BUILD (the farmyard).
const FB = { fieldRows: [['wheat', 'wheat', 'carrot'], ['tomato', 'berry', 'lettuce'], ['pumpkin', 'carrot', 'wheat']], theme: '#4a9a58', tabs: ['FARM', 'SKILLS', 'BUILD', 'VEHICLES'], tabCol: ['#ffd27a', '#b8ff8a', '#8fd8ff', '#ff9a7a'], tile: { w: 165, h: 30, gap: 2 } };   // (tile 34 to 30 high, 2026-12-24: room for the Dimensional Farm's own row)
// (2026-11-20, the user: "vehicle tab doesnt fit in farm board": the partner screens' PU_TAB is spaced for three tabs, so the
// fourth ran past the frame; the Farm Board spreads its four evenly over the right page)
const FB_TAB = i => { const n = FB.tabs.length, w = (PU_R.w - 8) / n - 4; return { x: PU_R.x + 4 + i * (w + 4), y: PU.y - 19, w, h: 19 }; };
const FARM_KEYS = Object.keys(FARM_SKILLS);
// (2026-12-20, farm idea 4) GATHER ALL RIPE: at a Farm Board, H (or the green button on the left page) harvests every ripe crop of
// that board's own field at once, the way Auto Harvest does (one summed-up message; Auto Seed still replants)
const fbOrdArrow = r => { const C = fbFarmCard(0); return { x: r ? C.x + 130 : C.x + 80, y: C.y + 84, w: 18, h: 14 }; };
const fbGatherBtn = () => ({ x: PU_L.x + 12, y: PU_L.y + 242, w: PU_L.w - 24, h: 15 });
const fbRipeHere = (pr, town) => farmPlots().map((c, i) => i).filter(i => farmPlots()[i].town === (town ?? null) && !plotLocked(pr, i) && plotOpen(pr, i) && pr.farm && pr.farm[i] && pr.farm[i].crop && CROPS[pr.farm[i].crop] && plotProgress(pr.farm[i], pr) >= 1);
function fbGather(game, m) {
  const pr = game.profile, L = fbRipeHere(pr, m.town); if (!L.length) { game.toast('Nothing is ripe in this field yet', '#c9c1a8'); return; }
  const got = {}; for (const i of L) { const crop = pr.farm[i].crop; got[crop] = (got[crop] || 0) + harvestPlot(game, i, true); }
  game.toast(`Gathered ${L.length} plot${L.length > 1 ? 's' : ''}: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0');
  farmNoteFlush(game); game.save();
}
function farmMenu(town = null) { return { type: 'farm', tab: 0, cur: 0, town }; }
const fbCount = m => m.tab === 0 ? 2 : m.tab === 1 ? FARM_KEYS.length : m.tab === 3 ? VEHICLE_MODELS.length : YARD_KEYS.length;   // (VEHICLES: vehicles.js)
const fbFarmCard = i => i ? { x: PU_R.x + 12, y: PU_R.y + 172, w: PU_R.w - 24, h: 66 } : { x: PU_R.x + 12, y: PU_R.y + 34, w: PU_R.w - 24, h: 130 };
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): eight farming skills in four rows, then the
// two HOME skills (FARM_SKILLS[k].home, listed last) on their own row under a HOME heading, then the Now / Next box
// (2026-12-25) twelve more on a SECOND PAGE (FARM_SKILLS[k].more, listed last, six rows): the page is the one the chosen skill is on, so the
// arrow keys walk on to it, and the button by the title turns it for a finger
const FB_MORE = FARM_KEYS.findIndex(k => FARM_SKILLS[k].more), fbPage = m => m.cur >= FB_MORE ? 1 : 0;
const fbMoreBtn = () => ({ x: PU_R.x + PU_R.w - 88, y: PU_R.y + 5, w: 76, h: 16 });
const fbSkill = i => { if (i >= FB_MORE) { const j = i - FB_MORE; return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; }
  const home = !!FARM_SKILLS[FARM_KEYS[i]].home, j = home ? i - FARM_KEYS.findIndex(k => FARM_SKILLS[k].home) : i;
  return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: home ? PU_R.y + 167 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap) : PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; };
// Auto Seed's KEEP 1 switch (free, any level): a small chip on its tile; K also flips it while Auto Seed is chosen
// (2026-12-19, tester fixes: with Large text on a phone "KEEP 1 OFF" ran out of its chip) the chip grows to fit its longest label
const fbKeep = () => { const R = fbSkill(FARM_KEYS.indexOf('seed')), w = Math.max(48, textW('KEEP 1 OFF', 7) + 5); return { x: R.x + R.w - 4 - w, y: R.y + R.h - 13, w, h: 10 }; };
function fbKeepToggle(game) {
  const F = farmer(game.profile); F.keepSeed = !F.keepSeed; game.save();
  game.toast(F.keepSeed ? 'Auto Seed keeps your last seed of each kind' : 'Auto Seed may use your last seed', '#b8ff8a');
}
// (2026-12-19, tester: "auto seed can't be turned off") Auto Seed's own ON/OFF switch, left of KEEP 1 (free, any level; O also
// flips it while Auto Seed is chosen). Saved as F.autoSeedOff: a save without it keeps Auto Seed on, as before.
// It reads AUTO ON / AUTO OFF; where that would run into the level marks (Large text) it is just ON / OFF.
const fbAuto = () => {
  const K = fbKeep(), R = fbSkill(FARM_KEYS.indexOf('seed')), long = K.x - 4 - (R.x + 63) >= textW('AUTO OFF', 7) + 5, w = long ? Math.max(44, textW('AUTO OFF', 7) + 5) : textW('OFF', 7) + 8;
  return { x: K.x - 4 - w, y: K.y, w, h: K.h, long };
};
function fbAutoToggle(game) {
  const F = farmer(game.profile); F.autoSeedOff = !F.autoSeedOff; game.save();
  game.toast(F.autoSeedOff ? 'Auto Seed is OFF: harvested plots stay empty for you to plant' : 'Auto Seed is ON: harvested plots are replanted from your bag', '#b8ff8a');
}
// (four fit, 2026-12-24: the list moves only when the choice leaves it, so a second click lands on the row it was meant for; the two
// arrows by the title turn it by four, for a finger)
const fbTop = m => { let t = m.yt || 0; const c = m.tab === 2 ? m.cur || 0 : 0; if (c < t) t = c; if (c > t + 3) t = c - 3; return (m.yt = Math.max(0, Math.min(YARD_KEYS.length - 4, t))); };
const fbYardArrow = d => ({ x: PU_R.x + PU_R.w - (d ? 32 : 56), y: PU_R.y + 9, w: 20, h: 18 });
const fbYard = i => ({ x: PU_R.x + 12, y: PU_R.y + 36 + i * 58, w: PU_R.w - 24, h: 52 });
const fbRect = (m, i) => m.tab === 0 ? fbFarmCard(i) : m.tab === 1 ? (i >= FB_MORE ? 1 : 0) === fbPage(m) ? fbSkill(i) : { x: -999, y: -999, w: 0, h: 0 } : m.tab === 3 ? vehRow(i) : i >= fbTop(m) && i < fbTop(m) + 4 ? fbYard(i - fbTop(m)) : { x: -999, y: -999, w: 0, h: 0 };
function fbAct(game, m) {
  const pr = game.profile, F = farmer(pr);
  if (m.tab === 0) { if (m.cur === 0) deliverOrder(game); else plotBuy(game, m.town ?? null); return; }
  if (m.tab === 2) { yardBuild(game, YARD_KEYS[m.cur], m.town ?? null); return; }
  if (m.tab === 3) { vehAct(game, m); return; }
  const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], cost = farmSkCost(key, F.sk[key]);
  if (F.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  // (Godly Fisher asks for fish and no points)
  if (S.fish) {
    const have = fishHave(pr); if (have < S.fish) { game.toast(`${S.name} needs ${S.fish} fish in your bag, Fresh or Prize — you have ${have}`, '#ff8a8a'); return; }
    fishPay(pr); F.sk[key] = 1; F.fishAt = Date.now() + FISHER.every; game.save(); game.toast(`${S.name} unlocked · ${S.desc(1)}`, '#9fd8ff'); return;
  }
  if (F.pts <= 0) { game.toast('No farming points — farm more to reach the next Farm Level', '#ff8a8a'); return; }
  if (F.pts < cost) { game.toast(`${S.name} needs ${cost} Farm Points — you have ${F.pts}`, '#ff8a8a'); return; }
  // growth so far counts at the old speed
  if (key === 'thumb' || key === 'rare') for (const P of farmOf(pr)) if (P && P.crop) settlePlot(P, pr);
  F.pts -= cost; F.sk[key]++; if (key === 'can') F.water++;
  if (key === 'sprink') F.sprinkAt = 0;
  if (key === 'hound') adoptPet(game);   // the dog arrives at once
  if (key === 'gift' || key === 'power') game.refreshPlayer();
  game.save(); game.toast(`${S.name} → ${F.sk[key]} · ${S.desc(F.sk[key])}`, '#b8ff8a');
}
function updateFarmMenu(game, m) {
  const k = navInput(), tabTo = t => { m.tab = (t + FB.tabs.length) % FB.tabs.length; m.cur = 0; }; if (k.back) { game.closeMenu(); return; }
  if (hit('Tab') || hit('KeyE')) tabTo(m.tab + 1); if (hit('KeyQ')) tabTo(m.tab - 1); FB.tabs.forEach((_, i) => { const B = FB_TAB(i); if (clicked(B.x, PU.y - 19, B.w, 20)) tabTo(i); });
  const n = fbCount(m), cols = m.tab === 1 ? 2 : 1;
  if (k.u) m.cur = (m.cur + n - cols) % n; if (k.d) m.cur = (m.cur + cols) % n;
  if (cols > 1 && k.l) m.cur = (m.cur + n - 1) % n; if (cols > 1 && k.r) m.cur = (m.cur + 1) % n;
  if (m.tab === 1) { const B = fbMoreBtn(); if (clicked(B.x, B.y, B.w, B.h)) { m.cur = fbPage(m) ? 0 : FB_MORE; return; } }
  for (let i = 0; i < n; i++) { const R = fbRect(m, i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (m.tab === 2) for (const d of [0, 1]) { const A = fbYardArrow(d); if (clicked(A.x, A.y, A.w, A.h)) { const t = Math.max(0, Math.min(n - 4, fbTop(m) + (d ? 4 : -4))); m.yt = t; m.cur = Math.max(t, Math.min(t + 3, m.cur)); return; } }
  if (m.tab === 3) vehCustom(game, m, k);   // paint and tint (vehicles.js)
  if (m.tab === 0 && m.cur === 0 && (k.l || k.r)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + (k.r ? 1 : F.orders.length - 1)) % F.orders.length; farmOrder(game.profile); }
  if (m.tab === 0) for (const [d, A] of [[-1, fbOrdArrow(0)], [1, fbOrdArrow(1)]]) if (clicked(A.x, A.y, A.w, A.h)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + d + F.orders.length) % F.orders.length; farmOrder(game.profile); m.cur = 0; return; }
  if (m.tab !== 3) { const G = fbGatherBtn(); if (hit('KeyH') || (fbRipeHere(game.profile, m.town).length && clicked(G.x, G.y, G.w, G.h))) { fbGather(game, m); return; } }
  if (m.tab === 1 && !fbPage(m)) { const K = fbKeep(); if (clicked(K.x, K.y, K.w, K.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyK'))) { fbKeepToggle(game); return; } }
  // (2026-12-19, tester) the AUTO ON/OFF chip: a click or tap, or O while Auto Seed is chosen
  if (m.tab === 1 && !fbPage(m)) { const A = fbAuto(); if (clicked(A.x, A.y, A.w, A.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyO'))) { fbAutoToggle(game); return; } }
  if (k.ok) fbAct(game, m);
}
// a framed card, gold-edged when it is the one chosen
function fbCard(R, sel, lit) {
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, sel ? '#3f5a48' : '#34405a'); g.addColorStop(0.55, sel ? '#27382e' : '#3c2819'); g.addColorStop(1, '#1f140d'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
  ctx.save(); rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.clip(); ctx.fillStyle = lit || '#563924'; ctx.fillRect(R.x, R.y, 3, R.h); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(R.x, R.y, R.w, 1.5); ctx.restore();
  ctx.strokeStyle = sel ? '#ffd860' : goldFrameGrad(R.y, R.h); ctx.lineWidth = sel ? 1.5 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
}
function fbSocket(x, y, r, col, lit) { puSocket(x, y, r, '', col, lit, false); }
function fbChip(x, y, w, ic, v, col) { ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, x, y, w, 17, 3); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 16.2, 3); ctx.stroke(); if (typeof ic === 'number') iconCentered('items', ic, x + 10, y + 8.5, 12); else text(ic, x + 10, y + 8.5, col, 8); petInk(v, x + 20, y + 8.5, col, 8.5, 'left'); }
function drawFarmMenu(game, m, now) {
  const pr = game.profile, F = farmer(pr), sh = puShades({ col: FB.theme }), need = farmXpNeed(F.lv), cap = canCap(pr), town = m.town == null ? 'HEARTHVALE' : m.town === DIM ? 'DIMENSIONAL' : OUTPOST_TOWNS[m.town].name.toUpperCase();
  ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(0, 0, VW, VH); goldTitle('FARM BOARD', VW / 2, 12, 15, now);
  FB.tabs.forEach((t, i) => {
    const B = FB_TAB(i), on = m.tab === i, ty = PU.y - (on ? 19 : 15), c = FB.tabCol[i];
    ctx.save(); ctx.shadowColor = on ? hexA(c, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES; const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#4a5670' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f'); ctx.fillStyle = tg; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? c : mixCol(c, '#000000', 0.45); ctx.fillRect(B.x + 3, ty + 2, B.w - 6, on ? 2.4 : 1.6); ctx.strokeStyle = on ? '#ffd860' : '#5a6478'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
    text(i === 1 && F.pts ? `SKILLS (${F.pts})` : t, B.x + B.w / 2, ty + 10, on ? '#ffffff' : '#9aa4b8', 8);
  });
  drawIronFrame(PU, sh.plate[0], sh.plate[1]); drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  const hg = ctx.createLinearGradient(242, 0, 250, 0); hg.addColorStop(0, '#563924'); hg.addColorStop(0.5, '#9aa4b8'); hg.addColorStop(1, '#563924'); ctx.fillStyle = hg; ctx.fillRect(243, PU_L.y + 2, 6, PU_L.h - 4);
  if (m.tab === 3) { drawVehicleTab(game, m, now); return; }   // the garage (vehicles.js)
  // left page: a little field under the sky, with the Farm Level on a gold medal
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 112 }, cx = PU_L.x + PU_L.w / 2, my = A.y + 46;
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const sky = ctx.createLinearGradient(0, A.y, 0, A.y + A.h); sky.addColorStop(0, '#6ab8e0'); sky.addColorStop(0.62, '#d8eeb0'); sky.addColorStop(0.64, '#5aa048'); sky.addColorStop(1, '#2a5a2a'); ctx.fillStyle = sky; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.fillStyle = 'rgba(255,240,170,0.9)'; ctx.beginPath(); ctx.arc(A.x + 30, A.y + 24, 9, 0, Math.PI * 2); ctx.fill();
  // (2026-11-20, the user: "i dont know what those are change it to something that represents farming": the little coloured
  // bars are now the game's own crop icons, three rows of them growing in furrows of tilled soil, nodding in the breeze)
  // (2026-12-20, farm idea 17) the more Green Thumb you have learned, the fuller the little field: 5 crops a row, up to 8
  { const rows = FB.fieldRows, n = 5 + Math.floor((F.sk.thumb || 0) * 3 / 10), step = (A.w - 8) / n;
    for (let r = 0; r < rows.length; r++) {
      const y = A.y + 80 + r * 12; ctx.fillStyle = '#5a3a1e'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 4); ctx.fillStyle = '#7a5230'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < n; i++) { const crop = rows[r][i % rows[r].length], bob = Math.round(Math.sin(now / 800 + i * 0.9 + r * 1.7)); if (ITEMS[crop]) iconCentered('items', itemIcon(crop), A.x + 4 + step * (i + 0.5) + (r % 2) * step * 0.25, y - 1 + bob, 13); }
      ctx.restore();
    } }
  ctx.restore(); ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.6, A.y + 0.6, A.w - 1.2, A.h - 1.2, 5); ctx.stroke();
  ctx.fillStyle = 'rgba(22,15,9,0.92)'; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#422c1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, my, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8fffb0'; ctx.beginPath(); ctx.arc(cx, my, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, F.xp / need)); ctx.stroke(); ctx.strokeStyle = goldFrameGrad(my - 30, 60); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.stroke();
  petInk('FARM LV', cx, my - 11, '#9aa4b8', 7, 'center', false); goldTitle(String(F.lv), cx, my + 6, 18, now);
  const Nm = { x: PU_L.x + 14, y: PU_L.y + 124, w: PU_L.w - 28, h: 20 }, ng = ctx.createLinearGradient(0, Nm.y, 0, Nm.y + Nm.h); ng.addColorStop(0, '#3a2a14'); ng.addColorStop(1, '#17100a'); ctx.fillStyle = ng; rrect(ctx, Nm.x, Nm.y, Nm.w, Nm.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Nm.y, Nm.h); ctx.lineWidth = 1; rrect(ctx, Nm.x + 0.5, Nm.y + 0.5, Nm.w - 1, Nm.h - 1, 4); ctx.stroke(); goldTitle(`${town} FARM`, cx, Nm.y + 10, 9.5, now);
  const bx = PU_L.x + 12, bw = PU_L.w - 24; puBar(bx, PU_L.y + 150, bw, F.xp / need, '#8fffb0', '★', `Farm XP ${F.xp} / ${need}`); puBar(bx, PU_L.y + 165, bw, F.water / cap, '#58b8e8', '💧', `Watering can ${F.water} / ${cap}`);
  fbChip(bx, PU_L.y + 182, bw, '✦', F.pts ? `${F.pts} Farm Point${F.pts === 1 ? '' : 's'} to spend` : 'No Farm Points right now', F.pts ? '#8fffb0' : '#9aa4b8');
  const bless = blessingText(F.lv).split(': ')[1] || ''; ctx.fillStyle = 'rgba(70,50,12,0.5)'; rrect(ctx, bx, PU_L.y + 203, bw, 36, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(PU_L.y + 203, 36); ctx.lineWidth = 0.9; rrect(ctx, bx + 0.5, PU_L.y + 203.5, bw - 1, 35, 4); ctx.stroke();
  petInk("Farmer's Blessing", cx, PU_L.y + 214, '#ffd27a', 8, 'center'); petInk(bless, cx, PU_L.y + 229, '#f0e6d2', 8, 'center', false);
  // this board's field at a glance (2026-12-21: only its own plots): ripe, dry and growing, with its Full Field bonus
  const ft = m.town ?? null, ff = fullField(pr, ft);
  let rp = 0, dr = 0, gr = 0; plotsOf(ft).forEach(i => { const P = (pr.farm || [])[i]; if (!P || !P.crop) return; if (plotProgress(P, pr) >= 1) rp++; else if (plotWet(P)) gr++; else dr++; });
  const rh = fbRipeHere(pr, m.town).length;
  if (rh) { const G = fbGatherBtn(); popupButton({ ...G, label: `GATHER ${rh} RIPE  [H]`, primary: true, col: '#8fffb0' }, now); }
  else if (rp + dr + gr) petInk(`Field: ${rp} ripe · ${dr} dry · ${gr} growing${ff ? ' · Full +30%' : ''}`, cx, PU_L.y + 250, dr ? '#ffd27a' : rp ? '#8fffb0' : '#c8e8a0', 7.5, 'center', false);
  else petIn(PU_L.w - 20, ff ? 'FULL FIELD: +30% growth' : `Plant ${fullNeed(ft)} plots for a Full Field bonus`, cx, PU_L.y + 250, ff ? '#8fffb0' : '#b8ae96', 7.5, 'center', false);
  petInk('Tab: next page · Esc: close', cx, PU_L.y + PU_L.h - 12, '#9aa4b8', 7.5, 'center', false);
  // right page
  const O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0, ready = have >= O.n, midR = PU_R.x + PU_R.w / 2;
  if (m.tab === 0) {
    partnerHeading("TODAY'S ORDER", PU_R.y + 18, now);
    const C = fbFarmCard(0); fbCard(C, m.cur === 0, ready ? '#8fffb0' : '#ffb060'); fbSocket(C.x + 40, C.y + 44, 28, ready ? '#8fffb0' : '#ffd27a', true); iconCentered('items', itemIcon(O.crop), C.x + 40, C.y + 44, 34);
    goldTitle(`${O.n} × ${ITEMS[O.crop].name.toUpperCase()}`, C.x + 196, C.y + 18, 12, now); puBar(C.x + 82, C.y + 32, C.w - 96, have / O.n, ready ? '#8fffb0' : '#ffb060', '✓', `You have ${have} of ${O.n}`);
    { const F2 = farmer(pr), A0 = fbOrdArrow(0), A1 = fbOrdArrow(1); text('◀', A0.x + 9, A0.y + 7, '#ffd27a', 8); text('▶', A1.x + 9, A1.y + 7, '#ffd27a', 8); text(`Order ${F2.oi + 1}/${F2.orders.length}`, (A0.x + A1.x) / 2 + 9, A0.y + 7, '#f0e6d2', 7);
      petInk(`Today ${ordersToday(F2)}/3 · all 3: +${ORDER3.gold} G`, A1.x + 24, A0.y + 7, ordersToday(F2) >= 3 ? '#8fffb0' : '#9aa4b8', 7, 'left', false); }
    fbChip(C.x + 82, C.y + 50, 80, 200021, `${O.gold} G`, '#ffd23f'); fbChip(C.x + 166, C.y + 50, 62, '●', `${O.coins} coin${O.coins > 1 ? 's' : ''}`, '#ffe08a'); fbChip(C.x + 232, C.y + 50, 84, '★', `${O.xp} Farm XP`, '#8fffb0');
    popupButton({ x: C.x + C.w / 2 - 80, y: C.y + 98, w: 160, h: 22, label: ready ? 'DELIVER [Enter]' : `NEED ${O.n - have} MORE`, primary: ready, col: '#ffc07a' }, now);
    const P = plotRow(pr, m.town ?? null), D = fbFarmCard(1); fbCard(D, m.cur === 1, '#ffd27a'); fbSocket(D.x + 32, D.y + 33, 20, '#ffd27a', true); if (P.draw) P.draw(D.x + 32, D.y + 33); else if (P.icon != null) iconCentered('items', P.icon, D.x + 32, D.y + 33, 26);
    petIn(D.w - 78 - (P.right ? textW(P.right, 10) : 0), P.name, D.x + 60, D.y + 20, P.col || '#f0e6d2', 9.5, 'left'); petIn(D.w - 72, P.sub || '', D.x + 60, D.y + 38, '#c8d0e0', 8, 'left', false); if (P.right) text(P.right, D.x + D.w - 12, D.y + 20, P.rightCol || '#ffd23f', 10, 'right');
    // (2026-12-20, farm ideas 8 and 11) your seed bag, in the order card's free band, and the hoe you farm with, at the foot
    { const S = seedIds(pr).slice(0, 7); petInk(S.length ? 'Seeds:' : 'Seeds: none · the Grocer sells them', C.x + 82, C.y + 76, '#9aa4b8', 7, 'left', false);
      ctx.save(); ctx.imageSmoothingEnabled = false; S.forEach((id, j) => { const sx = C.x + 118 + j * 30; iconCentered('items', itemIcon(id), sx, C.y + 76, 12); text(String(itemCount(pr, id)), sx + 8, C.y + 78, '#f0e6d2', 7, 'left'); }); ctx.restore(); }
    { const H = CRAFT.hoe.find(([r]) => matHave(pr, r) > 0); petInk(H ? `Hoe: ${matName(H[0])} · ${Math.round(H[1] * 100)}% chance of one more crop` : 'No hoe yet: craft one at the Workshop for more crops', midR, PU_R.y + 270, H ? '#c8e8a0' : '#9aa4b8', 7, 'center', false); }
    petInk(typeof marketCrop === 'function' ? `Market today: ${ITEMS[marketCrop()].name} sells for double at the Grocer` : 'Plant, water, harvest and tend animals for Farm XP', midR, PU_R.y + 256, typeof marketCrop === 'function' ? '#ffd27a' : '#9aa4b8', 7.5, 'center', false);
  } else if (m.tab === 1) {
    const page = fbPage(m); partnerHeading(page ? 'MORE SKILLS' : 'FARM SKILLS', PU_R.y + 13, now);
    popupButton({ ...fbMoreBtn(), label: page ? '◀ PAGE 1' : 'PAGE 2 ▶', primary: false, col: '#b8ff8a' }, now);
    if (!page) { const hy = PU_R.y + 159, hw = textW('HOME', 8) / 2 + 10; ctx.fillStyle = '#7a5a34'; ctx.fillRect(PU_R.x + 16, hy, midR - hw - PU_R.x - 16, 1); ctx.fillRect(midR + hw, hy, PU_R.x + PU_R.w - 16 - midR - hw, 1); petInk('HOME', midR, hy, '#ffd27a', 8, 'center'); }
    FARM_KEYS.forEach((k, i) => {
      if ((i >= FB_MORE ? 1 : 0) !== page) return;
      const S = FARM_SKILLS[k], l = F.sk[k], R = fbSkill(i), max = l >= S.max, on = m.cur === i, cost = farmSkCost(k, l), cy = R.y + R.h / 2;
      fbCard(R, on, max ? '#ffd23f' : l ? '#8fffb0' : '#563924'); fbSocket(R.x + 19, cy, 13, max ? '#ffd23f' : '#8fffb0', l > 0);
      if (S.npc) npcRow(S.npc)(R.x + 19, cy); else iconCentered('items', S.item ? itemIcon(S.item) : homeIcon(S.icon), R.x + 19, cy, 16);
      petInk(S.name, R.x + 38, R.y + 10, on ? '#ffffff' : '#e0e6f0', 8.5, 'left');
      if (S.max === Infinity) petInk(`Level ${l} · no limit`, R.x + 38, R.y + 22.5, l ? '#8fffb0' : '#c9c1a8', 7, 'left', false);
      else { const w = Math.min(10, (R.w - 50) / S.max - 2); for (let p = 0; p < S.max; p++) { ctx.fillStyle = p < l ? (max ? '#ffd23f' : '#8fffb0') : 'rgba(0,0,0,0.55)'; ctx.fillRect(R.x + 38 + p * (w + 2), R.y + 20, w, 6); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.5; ctx.strokeRect(R.x + 38.25 + p * (w + 2), R.y + 20.25, w - 0.5, 5.5); } }
      if (!max) { const ok = S.fish ? fishHave(pr) >= S.fish : F.pts >= cost, cs = S.fish ? `${S.fish} fish` : `${cost} pt`, bw = Math.max(23, textW(cs, 7) + 8), by = R.x + 38 + textW(S.name, 8.5) > R.x + R.w - 8 - bw ? R.y + R.h - 14 : R.y + 4;   // (a long name at the large text size: the price goes under it)
        ctx.fillStyle = ok ? '#2a6a3a' : 'rgba(0,0,0,0.5)'; rrect(ctx, R.x + R.w - 4 - bw, by, bw, 11, 3); ctx.fill(); text(cs, R.x + R.w - 4 - bw / 2, by + 5.5, ok ? '#d8ffd8' : '#9aa4b8', 7); }
      if (k === 'seed') { const K = fbKeep(), kon = !!F.keepSeed; ctx.fillStyle = kon ? '#24505e' : 'rgba(0,0,0,0.55)'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill(); ctx.strokeStyle = kon ? '#8fd8ff' : '#563924'; ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.4, K.y + 0.4, K.w - 0.8, K.h - 0.8, 3); ctx.stroke(); text(`KEEP 1 ${kon ? 'ON' : 'OFF'}`, K.x + K.w / 2, K.y + K.h / 2 + 0.5, kon ? '#d8f4ff' : '#b8ae96', 7); }
      // (2026-12-19, tester) Auto Seed's ON/OFF switch, the same chip look: green when on
      if (k === 'seed') { const A = fbAuto(), aon = !F.autoSeedOff; ctx.fillStyle = aon ? '#2a6a3a' : 'rgba(0,0,0,0.55)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill(); ctx.strokeStyle = aon ? '#8fffb0' : '#a05a4a'; ctx.lineWidth = 0.7; rrect(ctx, A.x + 0.4, A.y + 0.4, A.w - 0.8, A.h - 0.8, 3); ctx.stroke(); text(`${A.long ? 'AUTO ' : ''}${aon ? 'ON' : 'OFF'}`, A.x + A.w / 2, A.y + A.h / 2 + 0.5, aon ? '#d8ffd8' : '#ffb8a8', 7); }
    });
    const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], l = F.sk[key], max = l >= S.max, cost = farmSkCost(key, l), X = PU_R.x + 12, Y = PU_R.y + 233, W = PU_R.w - 24;
    ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, X, Y, W, 41, 5); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, X + 0.5, Y + 0.5, W - 1, 40, 5); ctx.stroke();
    const how = max ? 'Fully learned' : S.fish ? `${fishHave(pr) >= S.fish ? 'Enter: give' : 'Needs'} ${S.fish} fish, Fresh or Prize in any mix (you have ${fishHave(pr)})` : F.pts >= cost ? `Enter: spend ${cost} point${cost > 1 ? 's' : ''}` : `Needs ${cost} Farm Point${cost > 1 ? 's' : ''}: level up your farm`;
    petInk(`Now: ${key === 'seed' && l && F.autoSeedOff ? 'switched OFF, harvested plots stay empty' : S.desc(l)}`.slice(0, 66), X + 7, Y + 11, '#d8d8e0', 7, 'left', false); if (!max) petInk(`Next: ${S.desc(l + 1)}`.slice(0, 66), X + 7, Y + 23, '#8fffb0', 7, 'left', false);
    // (2026-12-19, tester) Auto Seed's hint names both of its switches
    petInk(key === 'seed' ? `${how} · O: Auto Seed ${F.autoSeedOff ? 'OFF' : 'ON'} · K: keep 1 ${F.keepSeed ? 'ON' : 'OFF'}` : how, X + 7, Y + 34, '#9aa4b8', 7, 'left', false);
  } else {
    partnerHeading(m.town == null || m.town === DIM ? 'THE FARMYARD' : `THE ${OUTPOSTS[m.town].name.toUpperCase()} FARMYARD`, PU_R.y + 18, now);
    const top0 = fbTop(m); text(`${m.cur + 1} / ${YARD_KEYS.length}`, PU_R.x + 14, PU_R.y + 18, '#ffe9a8', 7.5, 'left');
    for (const d of [0, 1]) { const A = fbYardArrow(d), on = d ? top0 < YARD_KEYS.length - 4 : top0 > 0; ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill(); ctx.strokeStyle = on ? '#e8b84a' : '#563924'; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 3); ctx.stroke(); text(d ? '▼' : '▲', A.x + A.w / 2, A.y + A.h / 2, on ? '#ffe9a8' : '#7a6a58', 8); }
    yardRows(pr, m.town ?? null).forEach((r, i) => {
      if (i < top0 || i >= top0 + 4) return;
      const R = fbYard(i - top0), has = r.has, B = r.B, can = r.can; fbCard(R, m.cur === i, has ? '#ffd23f' : can ? '#8fffb0' : '#563924'); fbSocket(R.x + 28, R.y + R.h / 2, 19, has ? '#ffd23f' : '#8fd8ff', has); r.draw(R.x + 28, R.y + R.h / 2);
      petInk(B.name, R.x + 56, R.y + 16, m.cur === i ? '#ffffff' : '#e0e6f0', 10, 'left'); inkIn(R.w - 78 - textW(r.right, 10), B.desc, R.x + 56, R.y + 29, '#c8d0e0', 7.5, 'left', false, petInk); petInk(has ? 'Built: working for this farm' : r.sale ? `Buy the house in ${OUTPOSTS[m.town].name} first` : `Needs Farm Level ${B.lv}`, R.x + 56, R.y + 41, has ? '#ffd23f' : !r.sale && F.lv >= B.lv ? '#8fffb0' : '#ff9a8a', 7.5, 'left', false); text(r.right, R.x + R.w - 12, R.y + R.h / 2, r.rightCol, 10, 'right');
    });
  }
}
