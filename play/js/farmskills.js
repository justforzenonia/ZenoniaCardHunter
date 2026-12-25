'use strict';
// MORE FARM SKILLS (2026-12-25, the user: "add more farm skills so we can use excess farm exp points"). Everything on the first page costs
// 94 points in all, so a farmer past level 95 had points and nothing to buy. Twelve more on a second page of the Farm Board's SKILLS tab
// (their names and words: FARM_SKILLS in home.js, `more: true`; the page: farmboard.js); the last one, Earth's Gift, has no top level.
// They work in every field, the Dimensional Farm too. This file loads last: it wraps the farm's own steps.
//   sprout  a picked plant grows back by itself (with Auto Seed on, the seed it used comes back instead)
//   giant   a harvest is one giant crop: five times as many           (neither for the rare crops)
//   rare    Moonflower and Dragonfruit grow faster (plotMul, home.js)
//   dream   a sleep in your bed moves every growing crop ahead, once an hour by the real clock
//   herd    an animal gives one more (farmyard.js) · forager: a herb patch or ore vein gives a second time
//   market  the Grocer pays more for what the farm gives · orders: farm orders pay more
//   cook    a second dish for free (home.js) · hearty: SNACK and MEAL buffs last longer (home.js)
//   power   a harvest beside you: more attack for FSK.powerMs of play · gift: attack and health, for good
const fsSk = (pr, k) => (pr && pr.farmer && pr.farmer.sk && pr.farmer.sk[k]) || 0;
const fsRoll = (pr, k, p) => { const l = fsSk(pr, k); return l > 0 && Math.random() < l * p; };
// ---- SECOND SPROUT, GIANT CROPS, HARVEST POWER
{
  const base = harvestPlot;
  harvestPlot = (game, i, auto = false) => {
    const pr = game.profile, P0 = farmOf(pr)[i], crop = P0 && P0.crop, c = plotCentre(i), w = game.world; let n = base(game, i, auto); if (!crop || !CROPS[crop]) return n;
    const here = !!(plotLand(w) && plotHere(w, c)), note = farmNote(game);
    if (!CROPS[crop].long) {
      if (fsRoll(pr, 'giant', FSK.giant)) {
        const more = n * (FSK.giantX - 1); addItem(pr, crop, more); n += more; note.giant = (note.giant || 0) + 1; note.giantN = (note.giantN || 0) + n;
        if (here && w.rings.length < 40) { floatText(w, c.x, c.y - 34, 'GIANT CROP!', '#ffd23f', 9); for (let k = 0; k < 2; k++) w.rings.push({ x: c.x, y: c.y, r: 14 + k * 9, t: -k * 90, col: '#ffd23f' }); }
      }
      if (fsRoll(pr, 'sprout', FSK.sprout)) {
        const farm = farmOf(pr), Q = farm[i];
        if (Q && Q.crop) { if (ITEMS['seed_' + Q.crop]) addItem(pr, 'seed_' + Q.crop, 1); }   // (Auto Seed was there first: its seed comes back)
        else farm[i] = { tilled: true, crop, grown: 0, t: Date.now(), wet: 0 };
        note.sprout = (note.sprout || 0) + 1;
      }
    }
    if (fsSk(pr, 'power') && here) { const fresh = !(pr.harvPow > 0); pr.harvPow = FSK.powerMs; if (fresh) { game.refreshPlayer(); game.toast(`Harvest Power: +${Math.round(fsSk(pr, 'power') * FSK.power * 100)}% attack for ${FSK.powerMs / 60000} min`, '#ffd27a'); } }
    return n;
  };
}
{
  const base = farmNoteFlush;   // (told once for a whole field, like Auto Seed's)
  farmNoteFlush = game => {
    const N = game.farmNote, g = N && N.giant, gn = N && N.giantN, s = N && N.sprout; base(game); if (game.farmNote === N && N) { N.giant = N.giantN = N.sprout = 0; }
    if (g) game.toast(`Giant Crops! ${g} plot${g > 1 ? 's' : ''} gave ${gn} in all`, '#ffd23f');
    if (s) game.toast(`Second Sprout: ${s} plant${s > 1 ? 's' : ''} grew back`, '#8fffb0');
  };
}
{
  const base = farmStats;
  farmStats = (pr, st) => {
    base(pr, st);
    const g = fsSk(pr, 'gift') * FSK.gift, p = pr.harvPow > 0 ? fsSk(pr, 'power') * FSK.power : 0;
    if (g || p) st.atk = Math.round(st.atk * (1 + g + p) * 10) / 10; if (g) st.hp = Math.round(st.hp * (1 + g));
  };
}
{
  const base = restTick;   // (every frame of play, beside Well Rested's own clock)
  restTick = (game, dt) => { base(game, dt); const pr = game.profile; if (!pr || !(pr.harvPow > 0)) return; pr.harvPow -= dt; if (pr.harvPow <= 0) { pr.harvPow = 0; game.toast('Harvest Power wore off', '#c9c1a8'); game.refreshPlayer(); } };
}
// ---- SWEET DREAMS
{
  const base = updateSleep;
  updateSleep = (game, m, dt) => {
    const was = !!m.done; base(game, m, dt); const pr = game.profile, l = fsSk(pr, 'dream'), F = pr.farmer; if (was || !m.done || !l || !pr.farm) return;
    const now = Date.now(); if (F.dreamAt && F.dreamAt <= now && now - F.dreamAt < FSK.dreamGap) return;
    let n = 0; pr.farm.forEach((P, i) => { if (!P || !P.crop || !CROPS[P.crop] || plotLocked(pr, i) || plotProgress(P, pr) >= 1) return; settlePlot(P, pr); P.grown += l * FSK.dream * 60000; n++; });
    if (n) { F.dreamAt = now; game.toast(`Sweet Dreams: ${n} crop${n > 1 ? 's' : ''} grew ${l * FSK.dream} min while you slept`, '#c8d8ff'); game.save(); }
  };
}
// ---- FORAGER
{
  const base = nodeGather;
  nodeGather = (game, w) => {
    const N = w.nodeNear, r = base(game, w), pr = game.profile; if (!r || !N || !fsRoll(pr, 'forager', FSK.forager)) return r;
    let s; if (N.kind === 'herb') { const id = pick(NODES.crops), n = randi(NODES.herbN[0], NODES.herbN[1]); addItem(pr, id, n); s = `+${n} ${ITEMS[id].name}${craftNode(pr, 'herb', N.zone)}`; }
    else { const g = NODES.oreGold[0] + N.zone * NODES.oreGold[1]; pr.gold = (pr.gold || 0) + g; s = `+${g} G${craftNode(pr, 'ore', N.zone)}`; }
    game.toast(`Forager found more: ${s}`, '#b8ff8a'); game.save(); return r;
  };
}
// ---- MARKET FRIEND, TRUSTED FARMER
{
  const base = shopRows;
  shopRows = (game, m) => {
    const rows = base(game, m), l = fsSk(game.profile, 'market'); if (!l || m.tab !== 1 || m.role in GEAR_SHOPS) return rows;
    for (const r of rows) if (r.item && r.value != null && !r.friend && (ITEMS[r.item].kind === 'crop' || CROPS[r.item])) { r.friend = true; r.value = Math.round(r.value * (1 + l * FSK.market)); r.right = `+${r.value} G${r.market ? ' ★' : ''}`; }
    return rows;
  };
}
{
  const base = deliverOrder;
  deliverOrder = game => {
    const pr = game.profile, l = fsSk(pr, 'orders'), O = l ? farmOrder(pr) : null, can = O && itemCount(pr, O.crop) >= O.n, r = base(game); if (!can) return r;
    const g = Math.round(O.gold * l * FSK.orders), x = Math.round(O.xp * l * FSK.orders), c = l >= FARM_SKILLS.orders.max ? 1 : 0; pr.gold += g; pr.coins += c;
    game.toast(`Trusted Farmer: +${g} G${c ? ' · +1 coin' : ''} · +${x} Farm XP more`, '#ffd23f'); farmXp(game, x); game.save(); return r;
  };
}
