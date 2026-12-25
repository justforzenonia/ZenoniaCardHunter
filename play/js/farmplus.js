'use strict';
// MORE GARDEN UPGRADES (2026-12-24, the user: "more garden upgrades"; all six of FIX_LIST_2026-12-24.md item 19). They are bought on the
// Farm Board's BUILD tab like the Coop and the Silo, each farm its own (farmyard.js YARD.builds, pr.yard.built / .tb[town].built):
//   GREENHOUSE       the first five plots are always watered and grow 40% faster
//   COMPOST HEAP     each game morning up to 6 spare crops (over 20 of a kind in your bag, the cheapest first) become fertilizer, 2 for 1
//   FLOWER BORDER    butterflies over the field, and cards drop 5% more often everywhere
//   PRESERVES SHED   each game morning up to 4 spare crops (the dearest first) become preserves, which sell for 2.5 times as much
//   STRAW GUARDIAN   the Scarecrow's big brother: golden crops and buried cards turn up more often in this field
//   LEVEL 2          of the Coop, Barn, Silo and Water Mill (built[id] = 2)
// Nothing new is built on the map: Hearthvale has no free ground.
const FPLUS = { row: 5, green: 1.4, mill2: 1.15, keep: 20, compost: 6, shed: 4, jam: 2.5, card: 0.05, gold: 0.04, cardSoil: 0.03 };
Object.assign(YARD.builds, {
  green: { name: 'Greenhouse', gold: 5000, lv: 4, item: 'lettuce', desc: 'First 5 plots: always wet, 40% faster' },
  compost: { name: 'Compost Heap', gold: 2500, lv: 3, item: 'wheat', desc: 'Mornings: spare crops become fertilizer' },
  border: { name: 'Flower Border', gold: 3500, lv: 4, item: 'moonflower', desc: 'Butterflies, and 5% more card drops' },
  shed: { name: 'Preserves Shed', gold: 5500, lv: 6, item: 'berry', desc: 'Mornings: spare crops become preserves' },
  straw: { name: 'Straw Guardian', gold: 7000, lv: 7, item: 'scarecrow', desc: 'More golden crops and buried cards here' },
});
YARD.builds.coop.up = { gold: 6000, lv: 7, desc: 'Every chicken here lays three eggs' };
YARD.builds.barn.up = { gold: 9000, lv: 8, desc: 'Animals here are ready twice as fast' };
YARD.builds.silo.up = { gold: 12000, lv: 9, desc: 'Every harvest here gives two more crops' };
YARD.builds.mill.up = { gold: 15000, lv: 10, desc: 'Waters the field, and it grows 15% faster' };
for (const id of ['green', 'compost', 'border', 'shed', 'straw']) if (!YARD_KEYS.includes(id)) YARD_KEYS.push(id);
// preserves: one kind for each crop, with the crop's own picture
const fpCrops = () => Object.keys(CROPS).filter(k => !CROPS[k].long && ITEMS[k]);
for (const k of fpCrops()) { const I = ITEMS[k]; ITEMS['jam_' + k] = { name: `${I.name} Preserves`, icon: I.icon, icon2: I.icon2, kind: 'food', hunger: I.hunger + 6, sell: Math.round(I.sell * FPLUS.jam), desc: 'From your Preserves Shed. Sells for more than the fresh crop.' }; }
const fpGreen = (pr, i) => { const c = farmPlots()[i]; return !!c && built(pr, 'green', c.town) && plotsOf(c.town ?? null).indexOf(i) < FPLUS.row; };
const fpGrow = (pr, P) => { const i = (pr.farm || []).indexOf(P), c = farmPlots()[i]; return c ? (fpGreen(pr, i) ? FPLUS.green : 1) * (builtLv(pr, 'mill', c.town) > 1 ? FPLUS.mill2 : 1) : 1; };
// each game morning (home.js, with the other chores): one line for everything made
function fpMorning(game) {
  const pr = game.profile, spare = k => itemCount(pr, k) - FPLUS.keep; let fert = 0, used = 0; const jam = {};
  for (const t of yardTowns()) {
    if (built(pr, 'shed', t)) for (let n = 0; n < FPLUS.shed; n++) { const k = fpCrops().filter(c => spare(c) > 0).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell)[0]; if (!k) break; addItem(pr, k, -1); addItem(pr, 'jam_' + k, 1); jam[k] = (jam[k] || 0) + 1; }
    if (built(pr, 'compost', t) && typeof matGive === 'function') for (let n = 0; n < FPLUS.compost; n += 2) { const k = fpCrops().filter(c => spare(c) > 1).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell)[0]; if (!k) break; addItem(pr, k, -2); used += 2; fert++; }
  }
  if (fert) matGive(pr, MAT.fert, fert);
  const L = Object.entries(jam).map(([k, n]) => `${n} × ${ITEMS['jam_' + k].name}`); if (fert) L.push(`${fert} fertilizer from ${used} spare crops`);
  if (L.length) game.toast(`This morning at the farm: ${L.join(', ')}`, '#ffe9a8');
  return !!L.length;
}
{ const base = onMonsterKill; onMonsterKill = (game, w, m, ...a) => {
  const r = base(game, w, m, ...a), pr = game.profile;
  if (m && !m.ally && !m.mimic && D.monsters[m.sp] && yardTowns().some(t => built(pr, 'border', t)) && Math.random() < CARD_DROP(m.tier || 0) * FPLUS.card) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
  return r;
}; }
// the butterflies: four small ones over a field with a Flower Border, by day
const FP_FLY = ['#ff9ad0', '#ffd24a', '#9fd8ff', '#ffffff'];
{ const base = drawDoorHints; drawDoorHints = (w, now) => {
  const r = base(w, now), G = window.GAME;
  try {
    if (G && G.world === w && w.overworld && !w.interior && !(typeof isNight === 'function' && isNight(G.profile))) for (const t of yardTowns()) {
      if (!built(G.profile, 'border', t)) continue; const L = plotsOf(t).map(i => farmPlots()[i]); if (!L.length || Math.hypot(L[0].x - w.player.x, L[0].y - w.player.y) > 420) continue;
      const xs = L.map(c => c.x), ys = L.map(c => c.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 10, ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 8;
      FP_FLY.forEach((col, i) => { const u = now / 5200 + i * 1.7, x = Math.round(cx + Math.sin(u * 1.3 + i) * rx), y = Math.round(cy - 12 + Math.sin(u * 2.1 + i * 2) * ry), open = Math.floor(now / 130 + i) % 2;
        // (a soft shadow, a dark edge, big upper and small lower wings, folded or open)
        ctx.fillStyle = 'rgba(0,20,0,0.18)'; ctx.fillRect(x - 2, y + 12, 5, 1);
        const W = open ? [[-4, -3, 4, 4], [1, -3, 4, 4], [-3, 1, 3, 2], [1, 1, 3, 2]] : [[-2, -4, 2, 5], [1, -4, 2, 5], [-1, 1, 1, 2], [1, 1, 1, 2]];
        ctx.fillStyle = '#3a2030'; for (const [a, b, c, d] of W) ctx.fillRect(x + a, y + b, c, d);
        ctx.fillStyle = col; for (const [a, b, c, d] of W) ctx.fillRect(x + a + (open && a < 0 ? 1 : 0), y + b + (b < 0 ? 1 : 0), Math.max(1, c - (open ? 1 : 0)), Math.max(1, d - 1));
        ctx.fillStyle = '#2a1a20'; ctx.fillRect(x, y - 3, 1, 5); });
    }
  } catch (e) {}
  return r;
}; }
