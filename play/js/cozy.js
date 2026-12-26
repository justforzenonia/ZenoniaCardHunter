'use strict';
// COZY (2026-12-26, the 30 minute list, part 4: "Cozy and story"). After js/hunt.js.
//   R51 HEARTS        townsfolk warm to you: a chat a day, a favour done. Five hearts each, a small gift at every one (pr.hearts)
//   R54 NIGHT MARKET  a lantern stall in Hearthvale after dark, five rare things, new ones every night (pr.nmkt)
//   R49 MEALS         a cooked meal lasts half an hour   ·  R18 a new hero's first crop is ripe in three minutes
//   R80 TOMORROW      the goodnight card says what will be ripe   ·  R17 pick your walls' colour on the first night home
//   R16 A SPIN        two minutes at the wheel of the pickup, once, before you own it
for (const k in MEAL_FX) if (MEAL_FX[k].slot === 'meal' && MEAL_FX[k].dur < 1800000) MEAL_FX[k].dur = 1800000;

// ==== R51: hearts. pr.hearts = { label: { n, day } }; n counts days talked (1) and favours done (3)
const HRT = { at: [2, 5, 10, 18, 30], col: '#ff8fb0', pix: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  lines: [['You came by again. I was hoping you would.', 'There you are. The day is better already.', 'Sit a while, if the road can wait.'],
    ['I kept the good chair free for you.', 'I told my sister about you. Only the nice parts.', 'You always listen. Not many do.'],
    ['When I was small I wanted to see the snow in Frostmere. I still do.', 'I leave a candle in the window when you are out late. Do not laugh.', 'My mother had a card like yours. She never told me where it came from.'],
    ['If you ever need a place to rest that is not yours, mine is open.', 'I used to count the days till the harvest. Now I count the days till you walk by.', 'You make this town feel bigger, and closer. I cannot explain it.'],
    ['Whatever is out there in the dark, come home from it. Please.', 'You are family now. That is all there is to it.', 'I do not worry about the seals any more. You have them.']] };
const hrtLv = n => { let l = 0; while (l < 5 && n >= HRT.at[l]) l++; return l; }, hrtOf = (pr, who) => ((pr.hearts || {})[who] || {}).n || 0;
const hrtFolk = a => !!(a && a.label && a.kind === 'npc' && (a.role === 'folk' || a.favour || ['gate', 'butcher', 'smith', 'food', 'general', 'gacha', 'cards', 'stylist', 'elder', 'folk'].includes(a.role)));
function hrtAdd(g, who, k) {
  const pr = g.profile, H = pr.hearts = pr.hearts || {}, E = H[who] = H[who] || { n: 0, day: 0 }, l0 = hrtLv(E.n); E.n += k; const l = hrtLv(E.n); if (l === l0) return false;
  const gold = 150 * l, coins = l >= 3 ? l - 1 : 0; pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + coins; let got = `+${gold} G${coins ? ` · +${coins} coins` : ''}`; if (l === 5) { const c = gachaRoll(); c.tier = Math.max(5, c.tier); g.pickup({ kind: 'card', item: c, force: true }); got += ` · ${cardName(c)} (${RANKS[c.tier]})`; }
  g.toast(`♥ ${who}: ${l} of 5 hearts · ${got}`, HRT.col); try { fgoalChime(l === 5 ? [523, 659, 784, 1047] : [659, 784]); } catch (e) {} g.save(); return true;
}
{ const base = townInteract; townInteract = (g, w) => {
  const pr = g.profile, st = () => { const S = pr.favours && pr.favours.day === dayNo() ? pr.favours.who : {}; return Object.keys(S).filter(k => S[k] === 2); }, d0 = st(), p = w.player; let a = null, bd = 30; for (const q of w.actors) if (q.role && !q.away) { const d = dist(q, p); if (d < bd) { bd = d; a = q; } }
  if (a && a.role === 'nightmkt') { nmktOpen(g); return true; }
  const r = base(g, w); if (!r || !a || !hrtFolk(a) || stayGuest(g)) return r; const H = pr.hearts = pr.hearts || {}, E = H[a.label] = H[a.label] || { n: 0, day: 0 }, fav = st().some(k => !d0.includes(k)), l = hrtLv(E.n), m = g.menu;
  if (m && m.type === 'dialog') { m.hearts = a.label; if (l && !fav && a.role === 'folk' && m.line === a.line && !String(a.line || '').includes('(') && Math.random() < 0.75) m.line = HRT.lines[l - 1][Math.abs(hashStr(`${a.label}${jrnDay()}`)) % 3]; }
  if (fav) hrtAdd(g, a.label, 3); else if (E.day !== jrnDay()) { E.day = jrnDay(); hrtAdd(g, a.label, 1); } return r;
}; }
function hrtDraw(x, y, on, s = 1.5) { HRT.pix.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') { ctx.fillStyle = on ? (j < 2 && (i === 1 || i === 2) ? '#ffd8e4' : '#ff5a86') : 'rgba(20,10,20,0.75)'; ctx.fillRect(x + i * s, y + j * s, s, s); } }); }
{ const base = drawDialog; drawDialog = (g, m, now, ...r) => { const out = base(g, m, now, ...r); if (m.hearts) { const n = hrtOf(g.profile, m.hearts), l = hrtLv(n), W = 5 * 14 + 12, x = VW - 46 - W, y = 224; ctx.fillStyle = 'rgba(12,8,20,0.88)'; rrect(ctx, x, y, W, 17, 5); ctx.fill(); ctx.strokeStyle = HRT.col; ctx.lineWidth = 0.8; ctx.stroke(); for (let i = 0; i < 5; i++) hrtDraw(x + 8 + i * 14, y + 4, i < l); } return out; }; }

// ==== R54: the night market
const NMK = { col: '#ffb870', at: [-120, 20], npc: '118' };
const nmkNight = pr => (pr.day || 0);
function nmktStock(pr) {
  const n = nmkNight(pr); if (pr.nmkt && pr.nmkt.n === n) return pr.nmkt; const lv = pr.lv || 1, up = Math.min(2, Math.floor(lv / 35)), own = setOwned(pr), P = v => Math.max(500, Math.round(v / 100) * 100), pool = SPECIES_IDS.filter(s => SPECIES[s] && !own.has(s)), c = makeCard(pick(pool.length ? pool : SPECIES_IDS), 4 + up), a = makeCard(pick(ARCANA_CARDS), 4 + up), q = makeGear(pick(GEAR_SLOTS), Math.min(9, 3 + up + Math.floor(lv / 25)), pr.cls);
  return (pr.nmkt = { n, L: [{ kind: 'card', it: c, price: P(cardWorth(c) * 2.5) }, { kind: 'card', it: a, price: P(cardWorth(a) * 2.5) }, { kind: 'gear', it: q, price: P(gearPrice(q) * 1.3) }, { kind: 'item', id: 'seed_moonflower', name: ITEMS.seed_moonflower.name, sub: 'Blooms in three real days, very rare', price: 1500 }, { kind: 'coins', name: '5 Summon Coins', sub: 'Still warm from the lantern', price: P(2500 + lv * 60), id: 'coins' }] });
}
function nmktOpen(g) { const S = nmktStock(g.profile); g.openMenu({ type: 'swshop', S: { kind: 'night', title: 'THE NIGHT MARKET', sub: 'Five rare things, gone at dawn', shop: { L: S.L } }, cur: 0 }); }
{ const base = swBuy; swBuy = (g, m) => { const r = m.S.shop.L[m.cur]; if (!r || r.kind !== 'coins') return base(g, m); const pr = g.profile; if (r.sold) return; if ((pr.gold || 0) < r.price) { m.say = { s: `You need ${fmtG(r.price)}`, col: '#ff9a8a', at: performance.now() }; return; } pr.gold -= r.price; pr.coins = (pr.coins || 0) + 5; r.sold = true; swChime(); m.say = { s: 'A pleasure doing business', col: '#9fffd0', at: performance.now() }; g.save(); }; }
function nmktTick(g) {
  const w = g.world, night = nightK(g.profile) > 0.5, a = w.actors.find(q => q.nmkt); if (!w.overworld || w.interior) return; if (!night) { if (a) w.actors = w.actors.filter(q => q !== a); return; } if (a || !inTown(w.player.x) || w.player.x < TOWN_OX - 40) return;
  const s = findOpen(w, ALTAR_W.x + NMK.at[0], ALTAR_W.y + NMK.at[1]), n = baseActor('npc', 2, s.x, s.y); Object.assign(n, { npc: D.npcs[NMK.npc] ? NMK.npc : GRANDPA.npc, label: 'Night Market', role: 'nightmkt', nmkt: true, h: 26, dir: 2, home: { ...s }, ai: { t: 0, still: true } }); w.actors.push(n); if (g.nmkSaid !== nmkNight(g.profile)) { g.nmkSaid = nmkNight(g.profile); g.toast('Lanterns by the fountain: the Night Market is open', NMK.col); }
}
// its rug and two lanterns, in square pixels, with their light on the night
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items), a = w.overworld && w.actors.find(q => q.nmkt); if (a) { items.push({ y: a.y - 12, draw: () => { const x = Math.round(a.x), y = Math.round(a.y); for (const [i, c] of [[0, '#7a2a3a'], [1, '#a83a4a'], [2, '#7a2a3a']]) { ctx.fillStyle = c; ctx.fillRect(x - 24, y - 6 + i * 4, 48, 4); } ctx.fillStyle = '#e8be64'; for (let i = -24; i < 24; i += 4) { ctx.fillRect(x + i, y - 7, 2, 1); ctx.fillRect(x + i, y + 6, 2, 1); } } });
  for (const s of [-1, 1]) items.push({ y: a.y + 1, draw: () => { const x = Math.round(a.x + s * 21), y = Math.round(a.y), k = Math.floor(now / 160 + s) % 3; ctx.fillStyle = '#4a3020'; ctx.fillRect(x - 1, y - 26, 2, 28); ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 4, y - 28, 8, 2); ctx.fillRect(x - 4, y - 18, 8, 2); ctx.fillStyle = '#ffcf6a'; ctx.fillRect(x - 3, y - 26, 6, 8); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, y - 24 + (k > 1 ? 1 : 0), 2, 4); swGlow(w, x, y - 22, 46, NMK.col, 0.4); } }); } return r; }; }

// ==== R18: the first crop
function firstCrop(g) { const F = g.profile.firstDay; if (!F || F.crop) return; const L = farmOf(g.profile); for (const P of L || []) if (P && P.crop && CROPS[P.crop] && !CROPS[P.crop].long) { F.crop = 1; P.grown = Math.max(P.grown || 0, CROPS[P.crop].grow - 180000); g.toast('Your very first crop. Water it, and it is ripe in about three minutes', '#c8e8a0'); g.save(); return; } }
// ==== R80: what the farm will have ready
{ const base = cbkLines; cbkLines = (pr, g) => { const out = base(pr, g); try { const n = {}; for (const P of farmOf(pr) || []) if (P && P.crop && ITEMS[P.crop]) n[P.crop] = (n[P.crop] || 0) + 1; const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (k) out.splice(1, 0, [`❀ ${n[k] > 1 ? `${n[k]} plots of ${ITEMS[k].name.toLowerCase()}` : ITEMS[k].name} ripening on your farm`, '#c8e8a0']); } catch (e) {} return out; }; }
// ==== R17: the first night's colours: three plates, painted at once, changed any time in the house
function tintAsk(g) { const F = g.profile.firstDay; if (!F || F.v !== 2 || F.tint || F.step !== 'done' || F.gift10 || F.askName || !g.world.home || g.menu || g.levelFx || g.goalCard || !(g.profile.pulls > 0)) return; F.tint = 1; g.openMenu(pick3Menu('tint', [3, 1, 2].map(i => ({ i, name: HOME_TINTS[i].name, d: 'A soft tint for walls and floor. Change it any time', col: HOME_TINTS[i].col })))); }
function tintSet(g, Q) { homeOf(g.profile).tint = Q.i; const w = g.world; if (w && w.home) { const out = g.outside, p = w.player; g.world = out; g.outside = null; out.player = p; out.actors.push(...w.actors.filter(a => a === p || (a.ally && a.owner === p))); enterHome(g, null); } g.toast(`${Q.name} walls. It feels like yours now`, Q.col); g.save(); }
// ==== R16: a spin in the pickup
const SPIN = { ms: 120000, col: '#8fd8ff' };
const spinDue = g => { const pr = g.profile, F = pr.firstDay; return !!(F && F.step === 'done' && !F.spin && (pr.playMs || 0) > 540000 && !Object.values(garageOf(pr).owned).some(Boolean) && tripOut(g) && g.world.overworld && canDrive(g.world, g.world.player) && !g.world.player.driving && !g.net); };
function spinGo(g) { const p = g.world.player, G = garageOf(g.profile), id = VEHICLE_MODELS[0].id; g.profile.firstDay.spin = 1; G.owned[id] = true; G.cur = id; g.spin = { ms: SPIN.ms, id }; vehGetIn(g, g.world, p, { x: p.x, y: p.y, dir: 1 }); g.toast('Two minutes at the wheel. Off you go!', SPIN.col); }
function spinTick(g, dt) { const S = g.spin, p = g.world.player; if (!S) return; if (p.driving) S.ms -= dt; if (S.ms > 0 && p.driving) return; if (S.ms > 0 && !S.out) { S.out = 1; } p.driving = g.vehOn = null; g.vehPark = null; const G = garageOf(g.profile); delete G.owned[S.id]; if (G.cur === S.id) G.cur = null; g.spin = null; g.toast('The pickup rolls home. Yours at the Farm Board, VEHICLES tab', SPIN.col); g.save(); }
// (never saved as owned while it is only lent)
{ const base = GAME.save; GAME.save = function (...a) { const S = this.spin, G = S && this.profile && garageOf(this.profile); if (!S) return base.apply(this, a); const c = G.cur; delete G.owned[S.id]; G.cur = null; try { return base.apply(this, a); } finally { G.owned[S.id] = true; G.cur = c; } }; }
TRIP.more.push(g => (spinDue(g) ? { s: 'Try the pickup: 2 minutes', col: SPIN.col, tap: () => spinGo(g) } : g.spin ? { s: `Your spin: ${Math.floor(g.spin.ms / 60000)}:${String(Math.floor(g.spin.ms / 1000) % 60).padStart(2, '0')}`, col: SPIN.col } : null));
setInterval(() => { try { const g = window.GAME; if (g && g.profile && g.scene === 'world' && g.world && g.world.player && !stayGuest(g)) { nmktTick(g); firstCrop(g); tintAsk(g); } } catch (e) { if (!nmktTick.warned) { nmktTick.warned = true; console.warn('cozy', e); } } }, 900);
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; try { if (g && g.spin && g.world && g.world.player && !g.menu) spinTick(g, dt); } catch (e) {} return uw(dt); }; }
