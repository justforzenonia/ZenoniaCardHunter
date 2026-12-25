'use strict';
// SHARDS FROM THE GODDESS (2026-12-25, the user: "able to trade gold or souls for shards when talking to goddess, price accordingly").
// A SHARDS tab in the store of every goddess of the Wilds: red, blue or green shards of the Great Constellation (constellation.js), 1, 5
// or 10 at a time. Dream stars are not sold: they stay a prize.
// The price, for ONE shard (the same day, the user: "this is end game they should cost alot for 1 and add ability to trade souls and food
// items off any kind 1000 of any kind for 1"; the first try, 1,000 G or 30 Souls each, was far too cheap): 50,000 G, or 1,500 Souls (a summon
// coin is 40 Souls or 1,250 G, so about the same), or 1,000 of any one food, from the bag and My Chest together. No daily limit.
// Traveller's Luck adds nothing to bought shards.
const SHSH = { gold: 50000, souls: 1500, food: 1000, n: [1, 5, 10], ks: ['a', 'g', 'l'], pays: ['gold', 'souls', 'food'] };
const SHSH_TAB = GD.tabs.push('SHARDS') - 1;
const shY = () => GD.y + 46;
const shPay = i => [gdX0() + i * (gdW() + 4) / 3, shY() + 38, (gdW() + 4) / 3 - 4, 20];
const shRow = i => [gdX0(), shY() + 64 + i * 34, gdW(), 30];
const shNum = i => [gdX0() + 92 + i * 85, shY() + 168, 81, 20];
const shArrow = i => [i ? gdX0() + gdW() - 34 : gdX0(), shY() + 194, 34, 24];   // the food before and after
const shBuy = () => ({ x: gdX0() + gdW() / 2 - 100, y: shY() + 227, w: 200, h: 24 });
const shWay = m => SHSH.pays[m.shP || 0];
const shCost = m => SHSH.n[m.shN || 0] * SHSH[shWay(m)];
// every food you have (crops, dishes, meat, fish; never seeds, tools or rare things), the biggest pile first; what is picked stays picked while there is any
const shFoodHave = (pr, f) => itemCount(pr, f) + ((pr.pantry || {})[f] || 0);
const shFoods = pr => [...new Set([...Object.keys(pr.items || {}), ...Object.keys(pr.pantry || {})])].filter(f => ITEMS[f] && ['crop', 'food'].includes(ITEMS[f].kind) && shFoodHave(pr, f) > 0).sort((a, b) => shFoodHave(pr, b) - shFoodHave(pr, a) || (a < b ? -1 : 1));
const shFood = (pr, m) => { const L = shFoods(pr); if (!L.includes(m.shF)) m.shF = L[0] || null; return m.shF; };
const shSum = (v, way, f) => `${v.toLocaleString('en-US')} ${way === 'gold' ? 'G' : way === 'souls' ? 'Souls' : f ? matName(f) : 'of one food'}`;
const shHas = (pr, way, f) => (way === 'food' ? (f ? shFoodHave(pr, f) : 0) : pr[way] || 0);
const shName = (k, n) => (n === 1 ? GC_TY[k].sh.slice(0, -1) : GC_TY[k].sh).toLowerCase();
function shStep(pr, m, d) { const L = shFoods(pr); if (L.length) m.shF = L[(L.indexOf(shFood(pr, m)) + d + L.length) % L.length]; }
function shAsk(game, m) {
  const pr = game.profile, k = SHSH.ks[m.cur || 0], T = GC_TY[k], n = SHSH.n[m.shN || 0], way = shWay(m), f = way === 'food' ? shFood(pr, m) : null, cost = shCost(m), have = shHas(pr, way, f);
  if (have < cost) { game.toast(way === 'food' && !f ? 'No food in your bag or chest to trade' : `${n} ${shName(k, n)}: ${shSum(cost, way, f)} (you have ${have.toLocaleString('en-US')})`, '#ff8a8a'); return; }
  zAsk({ title: n === 1 ? 'TRADE FOR THIS SHARD?' : 'TRADE FOR THESE SHARDS?', name: `${n} ${shName(k, n)} for ${shSum(cost, way, f)}`, nameCol: T.hi, lines: [`You will have ${(have - cost).toLocaleString('en-US')} left.`, 'For your Great Constellation.'], yes: 'TRADE', no: 'KEEP', col: T.hi,
    onYes: () => shGive(game, k, n, way, f, cost) });
}
function shGive(game, k, n, way, f, cost) {
  const pr = game.profile, T = GC_TY[k]; if (!pr || !gcStage(pr) || shHas(pr, way, f) < cost) return false;
  gcHello(game);
  if (way !== 'food') pr[way] -= cost;
  else { const bag = Math.min(cost, itemCount(pr, f)), rest = cost - bag; if (bag) addItem(pr, f, -bag); if (rest) { pr.pantry[f] -= rest; if (pr.pantry[f] <= 0) delete pr.pantry[f]; } }
  gcOf(pr).sh[k] += n;
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: T.hi });
  if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
  game.toast(`+${n} ${shName(k, n)}: light stars on the STARS tab of your bag`, T.hi);
  if (game.net) game.net.profDirty = true; game.save(); return true;
}
{
  const base = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    // (a confirm panel, the sell list and the farm's own goddess come first)
    if (m.farmGod || ZASK.cur || AS.ui) return base(game, m, ...a);
    const tab = m.tab || 0;
    // (SELL's own E goes back to the first tab: from it, E steps on to this one)
    if (tab === SHSH_TAB - 1 && hit('KeyE', 'Tab', 'ArrowRight', 'KeyD')) { m.tab = SHSH_TAB; m.cur = 0; return; }
    if (tab !== SHSH_TAB) return base(game, m, ...a);
    if (!goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput(); if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
    if (hit('KeyQ') || k.l) { m.tab = SHSH_TAB - 1; m.cur = 0; return; }
    for (let i = 0; i < GD.tabs.length; i++) { const T = gdTab(i); if (clicked(T.x, T.y, T.w, T.h)) { m.tab = i; m.cur = 0; return; } }
    if (!gcStage(game.profile)) return;
    if (k.u) m.cur = (m.cur + 2) % 3; if (k.d) m.cur = (m.cur + 1) % 3;
    if (hit('KeyG')) m.shP = ((m.shP || 0) + 1) % 3; if (hit('KeyN')) m.shN = ((m.shN || 0) + 1) % 3;
    if (shWay(m) === 'food') { if (hit('KeyF')) shStep(game.profile, m, 1); for (const i of [0, 1]) if (clicked(...shArrow(i))) { shStep(game.profile, m, i ? 1 : -1); return; } }
    for (let i = 0; i < 3; i++) { if (clicked(...shPay(i))) m.shP = i; if (clicked(...shRow(i))) m.cur = i; if (clicked(...shNum(i))) m.shN = i; }
    const B = shBuy(); if (k.ok || clicked(B.x, B.y, B.w, B.h)) shAsk(game, m);
  };
}
// a flat chip of her store: lit when chosen
function shChip([x, y, w, h], label, on, col) {
  ctx.fillStyle = on ? '#6a4a1c' : hovered(x, y, w, h) ? '#4a3220' : '#2e1e12'; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = on ? '#ffe08a' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, on ? col || '#ffffff' : '#e8d4a8', fitSize(label, w - 8, 8.5, 7));
}
{
  const base = drawGoddess;
  drawGoddess = (game, m, now) => {
    if (m.farmGod || (m.tab || 0) !== SHSH_TAB) return base(game, m, now);
    const pr = game.profile, open = pr && gcStage(pr);
    { const t0 = text; text = (s, ...a) => t0(s === undefined ? (open ? `Q / E tabs · up / down colour · G pay with ·${shWay(m) === 'food' ? ' F food ·' : ''} N how many · Enter trade · Esc leave` : 'Q / E tabs · Esc leave') : s, ...a); try { base(game, m, now); } finally { text = t0; } }
    if (!pr || !goddessStone(game, m)) return;
    const x0 = gdX0(), W = gdW(), y0 = shY();
    ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);
    text('SHARDS', x0 + 6, y0 + 10, '#ffe9a8', 10.5, 'left');
    if (!open) {
      ['These light the stars of the Great Constellation.', `It opens at level ${MAX_LV}. Come back to her then.`].forEach((s, i) => text(s, x0 + 6, y0 + 30 + i * 13, '#e8dccb', 8, 'left'));
      SHSH.ks.forEach((k, i) => gcGem(ctx, k, x0 + W / 2 - 62 + i * 48, y0 + 92, 3)); ctx.restore(); return;
    }
    text('They light your Great Constellation. What will you trade?', x0 + 6, y0 + 25, '#e8dccb', fitSize('They light your Great Constellation. What will you trade?', W - 12, 8, 7), 'left');
    const way = shWay(m), f = way === 'food' ? shFood(pr, m) : null, n = SHSH.n[m.shN || 0], cost = shCost(m), g = (pr.gc || {}).sh || {}, have = shHas(pr, way, f), can = have >= cost;
    [['GOLD', '#ffe27a'], ['SOULS', '#9ff0d0'], ['FOOD', '#ffc890']].forEach(([t, c], i) => shChip(shPay(i), t, (m.shP || 0) === i, c));
    SHSH.ks.forEach((k, i) => {
      const [x, y, w, h] = shRow(i), T = GC_TY[k], on = (m.cur || 0) === i;
      ctx.fillStyle = on ? gcMix(T.lo, '#1c120c', 0.35) : hovered(x, y, w, h) ? '#33231a' : '#271a12'; rrect(ctx, x, y, w, h, 5); ctx.fill();
      ctx.strokeStyle = on ? T.hi : 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
      gcGem(ctx, k, x + 9, y + 7, 2);
      text(T.sh, x + 34, y + 10, on ? '#ffffff' : '#f0e2c8', 9, 'left'); text(`For ${T.n} stars`, x + 34, y + 21.5, T.hi, 7.5, 'left');
      text(`You have ${(g[k] || 0).toLocaleString('en-US')}`, x + w - 9, y + h / 2 + 0.5, '#f4e6c8', 8.5, 'right');
    });
    text('HOW MANY', x0 + 6, shNum(0)[1] + 10.5, '#ffe9a8', 8.5, 'left');
    SHSH.n.forEach((q, i) => shChip(shNum(i), String(q), (m.shN || 0) === i));
    const yy = y0 + 206;
    if (way === 'food') {
      ctx.fillStyle = '#271a12'; rrect(ctx, x0 + 38, y0 + 194, W - 76, 24, 5); ctx.fill();
      if (f) {
        const s = `${matName(f)} · you have ${have.toLocaleString('en-US')}`, z = fitSize(s, W - 120, 8.5, 7), tw = textW(s, z), lx = x0 + W / 2 - (tw + 22) / 2;
        ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', matIcon(f), lx + 8, yy, 17); ctx.restore(); text(s, lx + 22, yy + 0.5, have >= cost ? '#ffe9a8' : '#e0c8a8', z, 'left');
        shChip(shArrow(0), '◀', false); shChip(shArrow(1), '▶', false);
      } else text('No food in your bag or chest', x0 + W / 2, yy + 0.5, '#e0c8a8', 8.5);
    } else text(way === 'gold' ? `Your gold: ${have.toLocaleString('en-US')}` : `Your Souls: ${have.toLocaleString('en-US')}`, x0 + W / 2, yy + 0.5, way === 'gold' ? '#ffd23f' : '#9ff0d0', 9);
    const lab = `${can ? 'TRADE' : 'NEEDS'} ${shSum(cost, way, f)}`;
    popupButton(Object.assign(shBuy(), { label: lab, primary: can, col: GC_TY[SHSH.ks[m.cur || 0]].hi }), now);
    ctx.restore();
  };
}
// HOW TO GET SHARDS says so too (constellation.js)
{
  const base = gcWays;
  gcWays = (pr, k) => { const L = base(pr, k), any = ['No limit', '#8ad8ff']; if (k !== 's') L.push(['A goddess of the Wilds', 'Her SHARDS tab. Trade gold, Souls or 1,000 of any food', '1', any]); return L; };
}
