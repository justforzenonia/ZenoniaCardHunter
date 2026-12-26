'use strict';
// SIDE ZONE EVENTS (2026-12-25, the user: "give me a massive list of randomness mmo's do in there wilds", then "the sides of the wilds
// example: use the side zones for most events", then BUILD IT for the ten picks and the plan below).
// The Heights above the road and the Depths below it (sideareas.js) are where most random things now happen:
//   ABOVE (calmer)     RAINBOW        a light rain passes, a rainbow comes out and ends at a chest
//                      SPIRIT         a small light by the road leads you up to a hidden chest
//                      SHRINE         a strange orb: touch it for a random blessing or a short curse
//                      STRAY          a lost animal; feed it on three different in-game days and it moves to your farm
//                      MOON GARDEN    glowing flowers on some nights, with rare seeds, gone at dawn
//   BELOW (dangerous)  GREEDY PACK    four golden runners flee in different directions; corner them
//                      TREASURE MAPS  a dropped map (bag, KEY page) with a picture of a spot; dig there
//   ON THE ROAD        ESCORT         walk a traveller to the next area; keep foes off them
//                      BROKEN CART    beat the thieves, then the merchant sells to you 30% cheaper
//   EITHER             SECRET MERCHANT  three minutes, rare goods
// Hordes, wandering elites and healing springs (events.js) go to a side zone SW.side of the time too; runners and meteors stay near you.
// Every event waits as a SIGN (w.sw.L): a calm message and a mark on the radar. Timed ones start when you arrive. One sign a side zone,
// SW.max at once, never on top of the zone's cache, its guards, its shrine or its Alpha. Online only the host has them, like wildfinds.js.
const SW = {
  side: 0.8, max: 3, gap: [55000, 110000], first: [15000, 35000], wait: 240000, clear: 74,
  kinds: [['goblins', 1], ['rainbow', 1], ['spirit', 1.1], ['shrine', 1.1], ['stray', 0.8], ['merchant', 0.7], ['escort', 0.22], ['cart', 0.22]],
  up: ['rainbow', 'spirit', 'shrine', 'stray'], down: ['goblins'], road: ['escort', 'cart'],
  gob: { n: 4, ms: 45000, speed: 92, sight: 150, hp: 1.3 },
  rain: { zones: [0, 1, 2, 4], ms: 22000, fade: 4000 },
  spirit: { speed: 78, lead: 74, start: [70, 150] },
  stray: { need: 3, kinds: ['chicken', 'sheep', 'cow', 'pig'], reach: 38 },
  moon: { chance: 0.4, n: 6, reach: 24 },
  map: { max: 3, elite: 0.25, gob: 0.4, chest: 0.05, guards: 3, reach: 36 },
  shop: { ms: 180000, off: 0.3 },
  cart: { thieves: 4 },
  esc: { speed: 50, near: 170, hearts: 3, hurtMs: 1500, foes: 3, at: [0.22, 0.52, 0.8] },
};
const SW_INFO = {
  horde: ['a pack gathers', '#ff9a5a'], elite: ['a strong foe prowls', '#ff7a6a'], spring: ['a healing spring', '#8fffd0'],
  goblins: ['greedy thieves', '#ffd23f'], rainbow: ['a rainbow lands', '#ffc8f0'], spirit: ['a small light', '#bfe8ff'],
  shrine: ['a strange shrine', '#c8a8ff'], stray: ['a lost animal', '#ffb0c0'], moon: ['flowers glow', '#a8c8ff'],
  merchant: ['a secret merchant', '#ffd27a'], escort: ['a traveller needs you', '#ffe9a8'], cart: ['a cart in trouble', '#ff9a8a'], dig: ['your map\'s X', '#ff8a7a'],
};
const swOf = w => w.sw || (w.sw = { L: [], t: rand(...SW.first), scan: 0 });
const swOn = (game, w) => !!(w && w.overworld && !w.interior && !w.cave && !w.rift && w.player && wfHost(game));
const swIn = (u, x, y, pad = 0) => x >= (u.ox - pad) * T && x <= (u.ox + u.w + pad) * T && y >= (u.oy - pad) * T && y <= (u.oy + u.h + pad) * T;
const swGold = (game, n) => { game.profile.gold = (game.profile.gold || 0) + n; };
const swRankOf = S => Math.max(0, Math.min(9, S.u ? sideAreaRank(S.R, S.u) : areaRank(S.R)));
const swSay = (game, S) => { const [t, col] = SW_INFO[S.kind], at = S.u ? (S.u.below ? 'Below the road' : 'Above the road') : 'On the road'; game.toast(`${at}: ${t} · see radar`, col); };
const swChime = (...n) => { try { if (typeof SFX !== 'undefined' && SFX.unlock && !n.length) SFX.unlock(); else if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup(); } catch (e) {} };

// ---- places
// open ground in a box of tiles: 5x5 reachable, off water, decks and the plank bridges, clear of every picture and of what is there already
function swSpot(w, R, B, o = {}) {
  const x0 = (B.ox + 3) * T + (o.left || 0), x1 = (B.ox + B.w - 3) * T, y0 = (B.oy + 4) * T, y1 = (B.oy + B.h - 3) * T, p = w.player, keep = (o.avoid || []).slice(), SWL = swOf(w).L, pad = o.pad || 14;
  if (B.below !== undefined) { keep.push(sideSpot(w, R, B), sideSpot(w, R, B, true)); }
  for (const S of SWL) keep.push(S);
  for (const q of [GAME.profile.stray, ...(GAME.profile.tmaps || [])]) { const A = q && swMapAt(q); if (A) keep.push(A); }   // (a stray's place and every map's X, seen yet or not)
  for (const a of w.actors) if ((a.alphaKey || a.sideWarden) && swIn(B, a.x, a.y)) keep.push(a.home || a);
  let boxes = null;
  for (let t = 0; t < 220; t++) {
    const x = rand(x0, x1), y = rand(y0, y1), d = Math.hypot(x - p.x, y - p.y);
    if ((o.min && d < o.min) || (o.max && d > o.max)) continue;
    if (keep.some(q => Math.hypot(q.x - x, q.y - y) < (t < 140 ? SW.clear : SW.clear * 0.85))) continue;
    if ((w.nodes || []).some(N => Math.abs(N.x - x) < 26 + pad && Math.abs(N.y - y) < 34 + pad / 2)) continue;   // (a herb patch or an ore vein: the same key gathers it)
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 12, y) || w.blocked(x - 12, y)) continue;
    if (inRiverAt(x, y) || onDeck(w, x, y) || inTown(x)) continue;
    // (a rainbow's other foot stands on open land too)
    if (o.foot && (!mapReach(w.map, x - o.foot, y) || !mapReach(w.map, x - o.foot + 16, y) || inRiverAt(x - o.foot, y))) continue;
    const tx = Math.floor(x / T), ty = Math.floor(y / T); let open = true;
    for (let dy = -2; dy <= 2 && open; dy++) for (let dx = -2; dx <= 2; dx++) if (!mapReach(w.map, (tx + dx) * T + 8, (ty + dy) * T + 8)) { open = false; break; }
    if (!open || (R.subs || []).some(u => (u.path || []).some(([px, py]) => Math.abs(px - tx) <= 2 && Math.abs(py - ty) <= 2))) continue;
    if (!boxes) boxes = objsBetween(w, x0 - 120, x1 + 120).map(q => propBox(q, -1e9, 1e9)).filter(Boolean);
    if (boxes.some(([bx, by, bw, bh]) => x - pad < bx + bw && x + pad > bx && y - (o.tall || 18) < by + bh && y + 4 > by)) continue;
    return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
}
// a walk between two points over open cells (cheapest first, inside the box of both ends), as each cell's middle; null: no way
// (fly: may also cross cells where something stands, for a light that floats, and a map's drawn trail)
function swPath(w, ax, ay, bx, by, fly, pad = 34) {
  const M = w.map, a = [Math.floor(ax / T), Math.floor(ay / T)], b = [Math.floor(bx / T), Math.floor(by / T)];
  const x0 = Math.max(0, Math.min(a[0], b[0]) - pad), x1 = Math.min(M.w - 1, Math.max(a[0], b[0]) + pad), y0 = Math.max(0, Math.min(a[1], b[1]) - pad), y1 = Math.min(M.h - 1, Math.max(a[1], b[1]) + pad), W = x1 - x0 + 1;
  const ok = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]);
  // (round trees, crates and statues too, with a little room at each side: an escort kept catching on them)
  const free = (x, y) => (x === b[0] && y === b[1]) || (!w.blocked(x * T + 8, y * T + 10) && !w.blocked(x * T + 3, y * T + 10) && !w.blocked(x * T + 13, y * T + 10));
  if (!ok(...a) || !ok(...b)) return null;
  const N = W * (y1 - y0 + 1), prev = new Int32Array(N).fill(-1), cost = new Int32Array(N).fill(1e9), st = (a[1] - y0) * W + a[0] - x0, end = (b[1] - y0) * W + b[0] - x0, Q = [[st]]; prev[st] = st; cost[st] = 0;
  // (cheapest first, by whole-number cost: 1 a cell, 7 where something stands for a floating light, so it goes round what you must go round)
  for (let k = 0; k < Q.length; k++) for (let h = 0; Q[k] && h < Q[k].length; h++) {
    const c = Q[k][h], cx = c % W + x0, cy = Math.floor(c / W) + y0; if (cost[c] < k) continue; if (c === end) { k = Q.length; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!ok(cx + dx, cy + dy)) continue; const j = (cy + dy - y0) * W + cx + dx - x0; if (cost[j] <= k + 1) continue;
      const open = free(cx + dx, cy + dy) && !w.blocked((cx + dx / 2) * T + 8, (cy + dy / 2) * T + 10); if (!open && !fly) continue;
      const v = k + (open ? 1 : 7); if (v < cost[j]) { cost[j] = v; prev[j] = c; (Q[v] = Q[v] || []).push(j); }
    }
  }
  if (prev[end] < 0) return null;
  const out = []; for (let c = end; prev[c] !== c; c = prev[c]) out.push([(c % W + x0) * T + 8, (Math.floor(c / W) + y0) * T + 10]);
  out.reverse(); return out;
}
// a free side zone near the hero (this area first, then its neighbours), above or below, or null
function swSide(w, want) {
  const here = regionIndexAt(w.player.x), L = swOf(w).L, out = [], pr = GAME.profile, day = sideToday(pr), alpha = (R, u) => (alphaDue(R, u, day) && (pr.sideAlpha || {})[sideKey(R, u)] !== day) || w.actors.some(a => a.alphaKey === sideKey(R, u) && !a.dead);
  for (const d of [0, -1, 1]) {
    const R = REGIONS[here + d]; if (!wfMoody(R)) continue;
    for (const u of R.subs || []) if ((want == null || !!u.below === want) && !L.some(S => S.u === u) && !alpha(R, u) && !swIn(u, w.player.x, w.player.y)) out.push({ R, u });
    if (out.length && Math.random() < 0.75) break;
  }
  return out.length ? pick(out) : null;
}
function swPut(game, w, S, quiet) { S.t = 0; S.at = 0; S.wait = S.wait || SW.wait; swOf(w).L.push(S); if (!quiet) swSay(game, S); return S; }
function swEnd(w, S) { S.gone = true; for (const a of S.npcs || []) { a.remove = true; w.rings.push({ x: a.x, y: a.y, r: 14, t: 0, col: '#fff2c8' }); } if (S.chest && !S.chest.opened) S.chest.remove = true; }
function swChest(w, x, y, loot) {
  const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]); if (!o) return null;
  o.swLoot = loot; w.objects.push(o); w._grid = null; w.rings.push({ x, y, r: 26, t: 0, col: '#ffe9a8' }); return o;
}
function swFoe(w, R, sp, rank, x, y, extra) {
  const at = findOpen(w, x, y), m = makeMonster(sp, Math.max(0, Math.min(9, rank)), at.x, at.y); if (!m) return null;
  Object.assign(m, { region: R.zone, area: R.key, home: { x: at.x, y: at.y } }, extra); w.actors.push(m); w.rings.push({ x: at.x, y: at.y, r: 14, t: 0, col: '#ffb07a' }); return m;
}
const swPool = R => { const Z = ZONES[R.zone]; return Z.mobs.concat(Z.mobs2 || []).filter(id => D.monsters[id] && SPECIES[id]); };
function swNpc(w, x, y, label) {
  const id = pick(WANDER_NPCS.filter(i => D.npcs[i])), a = baseActor('npc', 2, x, y);
  Object.assign(a, { npc: id, label, role: 'road', h: 26, home: { x, y }, ai: { still: true }, sw: true, marker: '#ffd23f' }); w.actors.push(a); return a;
}
const swSpeak = (a, s, t = 2800) => { a.say = { s, t }; };

// ---- rolling a new event
function swRoll(game, w, kind) {
  const pr = game.profile, R = regionAt(w.player.x), L = swOf(w).L; if (!wfMoody(R)) return null;
  if (!kind) {
    const K = SW.kinds.filter(([k]) => !L.some(S => S.kind === k) && !(k === 'stray' && (pr.stray || (pr.strayDay || -1) >= (pr.day || 0))) && !(k === 'rainbow' && !SW.rain.zones.includes(R.zone)) && !(k === 'cart' && L.some(S => S.kind === 'merchant')));
    let r = Math.random() * K.reduce((t, k) => t + k[1], 0); if (!K.length) return null; kind = K[0][0]; for (const k of K) { r -= k[1]; if (r <= 0) { kind = k[0]; break; } }
  }
  if (SW.road.includes(kind) || (kind === 'merchant' && Math.random() > SW.side)) return swRoad(game, w, R, kind);
  const q = swSide(w, SW.up.includes(kind) ? false : SW.down.includes(kind) ? true : null); if (!q) return null;
  const at = swSpot(w, q.R, q.u, { tall: kind === 'rainbow' ? 60 : 30, pad: kind === 'rainbow' ? 24 : 16, left: kind === 'rainbow' ? 112 : 0, foot: kind === 'rainbow' ? 104 : 0 }); if (!at) return null;
  const S = { kind, R: q.R, u: q.u, x: at.x, y: at.y };
  if (kind === 'spirit') {   // it starts by the road, near you, and must have a way up to its chest
    const p = w.player, s = swSpot(w, R, R, { min: SW.spirit.start[0], max: SW.spirit.start[1] }); if (!s) return null;
    S.path = swPath(w, s.x, s.y, at.x, at.y, true); if (!S.path) return null; S.i = 0; S.x = s.x; S.y = s.y; S.end = at; S.u0 = S.u; S.wait = 300000;
    swPut(game, w, S, true); game.toast(`A small light waits by the road · follow it`, SW_INFO.spirit[1]); return S;
  }
  if (kind === 'rainbow') { S.rain = SW.rain.ms; S.wait = SW.wait + SW.rain.ms; swPut(game, w, S, true); game.toast('A light rain begins to fall', '#bfd8f0'); return S; }
  if (kind === 'stray') { const k = pick(SW.stray.kinds); pr.stray = { key: q.R.key, k, n: 0, fed: -1, dx: at.x - q.u.ox * T, dy: at.y - q.u.oy * T, i: q.R.subs.indexOf(q.u) }; pr.strayDay = pr.day || 0; game.save(); swStrayPut(game, w, true); return pr.stray; }
  if (kind === 'merchant') swShopkeeper(w, S);
  return swPut(game, w, S);
}
function swRoad(game, w, R, kind) {
  const at = swSpot(w, R, R, { min: 170, max: 460, tall: 34, pad: kind === 'cart' ? 30 : 16 }); if (!at) return null;
  const S = { kind, R, x: at.x, y: at.y };
  if (kind === 'escort') {
    const i = REGIONS.indexOf(R), T2 = [i - 1, i + 1].map(j => REGIONS[j]).filter(q => q && (q.zone >= 0 || q.town)).sort(() => Math.random() - 0.5);
    for (const Q of T2) {   // the far end: a little way into the next area, or just before a town's first houses
      const west = Q.ox < R.ox, c = west ? Math.max(Q.ox + 2, Q.ox + Q.w - (Q.zone >= 0 ? Math.floor(Q.w / 2) : 4)) : Q.ox + (Q.zone >= 0 ? Math.floor(Q.w / 2) : 3), cell = roadCell(w, Q, c); if (!cell) continue;
      const path = swPath(w, at.x, at.y, cell[0] * T + 8, cell[1] * T + 8); if (path && path.length > 48) { S.path = path; S.to = Q.zone >= 0 ? areaName(Q) : regionName(REGIONS.indexOf(Q)); break; }
    }
    if (!S.path) return null;
    S.i = 0; S.hp = SW.esc.hearts; S.name = pick(['Nell', 'Corwin', 'Tilda', 'Hal', 'Ilse', 'Pip', 'Oona', 'Bram']); S.npc = swNpc(w, at.x, at.y, `Traveller ${S.name}`); S.npcs = [S.npc]; S.next = 0; S.hurt = 0;
  } else if (kind === 'cart') {
    S.foes = []; S.npc = swNpc(w, at.x + 26, at.y + 6, 'Merchant'); S.npcs = [S.npc]; S.shop = { off: SW.shop.off, left: null };
    const sp = swPool(R).sort((a, b) => SPECIES[b].spd - SPECIES[a].spd)[randi(0, 2)] || '006';
    for (let k = 0; k < SW.cart.thieves; k++) { const an = k / SW.cart.thieves * Math.PI * 2 + 0.6, m = swFoe(w, R, sp, areaRank(R), at.x + Math.cos(an) * 46, at.y + Math.sin(an) * 30, { swThief: S, label: 'Road Thief' }); if (m) S.foes.push(m); }
  } else swShopkeeper(w, S);
  return swPut(game, w, S);
}
function swShopkeeper(w, S) { S.shop = { off: 0, left: SW.shop.ms }; S.npc = swNpc(w, S.x, S.y, 'Secret Merchant'); S.npcs = [S.npc]; }

// hordes, elites and springs: most of the time they wait in a side zone and begin when you step in
{
  const se = startEvent, es = eventSpot;
  startEvent = (game, w, K) => {
    if (swOn(game, w) && ['horde', 'elite', 'spring'].includes(K[1]) && Math.random() < 0.9) {
      // (no room out there now: nothing this time, rather than one more on the road)
      if (swOf(w).L.filter(S => !S.keep).length >= SW.max || swOf(w).L.some(S => S.kind === K[1])) return;
      const q = swSide(w, K[1] === 'spring' ? false : true) || swSide(w), at = q && swSpot(w, q.R, q.u, { pad: 26 });
      if (at) swPut(game, w, { kind: K[1], K, R: q.R, u: q.u, x: at.x, y: at.y });
      return;
    }
    // (runners and meteors stay near you, but half as often: a side zone event takes the other half)
    if (swOn(game, w) && ['runner', 'meteor'].includes(K[1]) && Math.random() < 0.5) { if (swOf(w).L.filter(S => !S.keep).length < SW.max) swRoll(game, w, pick(['goblins', 'rainbow', 'spirit', 'shrine'].filter(k => k !== 'rainbow' || SW.rain.zones.includes(regionAt(w.player.x).zone)).filter(k => !swOf(w).L.some(S => S.kind === k)))); return; }
    return se(game, w, K);
  };
  eventSpot = (w, dmin, dmax) => {   // (while a side event begins: its own spot first, then open ground round it inside that side zone)
    const B = SW.box; if (!B) return es(w, dmin, dmax);
    if (!B.used) { B.used = true; return { x: B.S.x, y: B.S.y }; }
    for (let k = 0; k < 80; k++) {
      const a = Math.random() * Math.PI * 2, d = rand(24, 120), x = B.S.x + Math.cos(a) * d, y = B.S.y + Math.sin(a) * d * 0.75;
      if (swIn(B.S.u, x, y, -2) && mapReach(w.map, x, y) && !w.blocked(x, y) && !w.blocked(x, y - 12)) return { x, y };
    }
    return null;
  };
  SW.begin = (game, w, S) => { SW.box = { S }; try { se(game, w, S.K); } finally { SW.box = null; } S.gone = true; };
}

// ---- each frame
function swTick(game, w, dt) {
  if (!swOn(game, w)) return;
  const W = swOf(w), p = w.player, pr = game.profile, here = regionIndexAt(p.x), wild = !inTown(p.x) && REGIONS[here] && REGIONS[here].zone >= 0;
  for (const S of W.L) {
    S.t += dt; for (const a of S.npcs || []) if (a.say && (a.say.t -= dt) <= 0) a.say = null;
    if (!S.at && S.u && swIn(S.u, p.x, p.y) && !p.dead) { S.at = 1; swArrive(game, w, S); }
    if (!S.gone) SW_TICK[S.kind] && SW_TICK[S.kind](game, w, S, dt);
    const ri = REGIONS.indexOf(S.R);
    if (!S.gone && !S.keep && ((!S.at && S.t > S.wait) || (Math.abs(ri - here) > 2 && !S.going))) swEnd(w, S);
  }
  if (W.L.some(S => S.gone)) W.L = W.L.filter(S => !S.gone);
  if (!wild || p.dead) return;
  if ((W.scan -= dt) <= 0) { W.scan = 1000; swStrayPut(game, w); swMoonRoll(game, w); swDigs(game, w); }
  if ((W.t -= dt) > 0) return;
  W.t = rand(...SW.gap);
  if (W.L.filter(S => !S.keep).length < SW.max) { for (let k = 0; k < 4; k++) if (swRoll(game, w)) return; W.t = 12000; }
}
function swArrive(game, w, S) {
  if (S.K) { if (w.event) { S.at = 0; return; } SW.begin(game, w, S); return; }
  if (S.kind === 'goblins') {
    const sp = swPool(S.R).sort((a, b) => SPECIES[b].spd - SPECIES[a].spd)[randi(0, 1)]; S.foes = []; S.left = SW.gob.ms;
    for (let k = 0; k < SW.gob.n; k++) { const an = k / SW.gob.n * Math.PI * 2, m = swFoe(w, S.R, sp, swRankOf(S), S.x + Math.cos(an) * 26, S.y + Math.sin(an) * 16, { swGob: S, shiny: true, label: `Greedy ${SPECIES[sp].name}` }); if (m) { m.maxHp = m.hp = Math.round(m.maxHp * SW.gob.hp); S.foes.push(m); } }
    S.n = S.foes.length; game.toast(`Greedy thieves! Catch them before they slip away · ${S.n}`, '#ffd23f'); swChime(1);
  }
}
const SW_TICK = {
  goblins(game, w, S, dt) {
    if (!S.at) return; S.left -= dt; const live = S.foes.filter(m => !m.dead && !m.remove);
    if (!live.length) { swGold(game, 200 + S.R.zone * 150); game.profile.coins = (game.profile.coins || 0) + 2; game.toast(`Every thief caught! +${200 + S.R.zone * 150} G and 2 coins`, '#ffd23f'); swChime(); if (Math.random() < SW.map.gob) swMapGive(game, w, S.R); game.save(); S.gone = true; return; }
    if (S.left <= 0) { for (const m of live) { m.remove = true; w.rings.push({ x: m.x, y: m.y, r: 16, t: 0, col: '#ffd23f' }); } game.toast(live.length === S.n ? 'The thieves slipped away' : `You caught ${S.n - live.length} of ${S.n}. The rest slipped away`, '#c9c1a8'); S.gone = true; }
  },
  rainbow(game, w, S, dt) {
    if (S.rain > 0) { S.rain -= dt; if (S.rain <= SW.rain.fade && !S.bow) { S.bow = performance.now(); S.chest = swChest(w, S.x, S.y, { kind: 'rainbow', zone: S.R.zone, rank: swRankOf(S) }); swSay(game, S); swChime(1); } return; }
    if (S.chest && (S.chest.opened || S.chest.remove)) { S.out = (S.out || 0) + dt; if (S.out > 1600) S.gone = true; }
  },
  spirit(game, w, S, dt) {
    const p = w.player, F = SW.spirit, d = Math.hypot(p.x - S.x, p.y - S.y); S.keep = false; if (S.chest) { if (S.chest.opened) S.gone = true; return; }
    if (d < F.lead && !p.dead) S.go = true; else if (d > F.lead * 1.35) S.go = false;
    if (S.go) S.wait = S.t + 90000;
    if (!S.go) return;
    let step = F.speed * dt / 1000;
    while (step > 0) { const q = S.path[S.i]; if (!q) break; const dx = q[0] - S.x, dy = q[1] - S.y, l = Math.hypot(dx, dy); if (l <= step) { S.x = q[0]; S.y = q[1]; S.i++; step -= l; } else { S.x += dx / l * step; S.y += dy / l * step; step = 0; } }
    if (Math.random() < dt / 160) w.particles.push({ x: S.x + rand(-3, 3), y: S.y - 16 + rand(-3, 3), vx: 0, vy: 8, t: 0, life: 700, col: '#bfe8ff', size: 1.5 });
    if (S.i >= S.path.length) { S.x = S.end.x; S.y = S.end.y; S.chest = swChest(w, S.x, S.y, { kind: 'spirit', zone: S.R.zone, rank: swRankOf(S) }); S.wait = S.t + 180000; game.toast('The light fades into a hidden chest', '#bfe8ff'); swChime(1); }
  },
  shrine(game, w, S, dt) { if (S.used && (S.used -= dt) <= 0) S.gone = true; },
  merchant(game, w, S, dt) { swFace(w, S.npc); if (!S.at && Math.hypot(w.player.x - S.x, w.player.y - S.y) < 150) S.at = 1; if (S.at) { if (!S.hi) { S.hi = true; swSpeak(S.npc, 'Psst. Rare goods, but not for long.'); } S.shop.left -= dt; if (S.shop.left <= 0 && !(game.menu && game.menu.type === 'swshop')) { game.toast('The secret merchant packs up and is gone', '#c9c1a8'); swEnd(w, S); } } },
  cart(game, w, S, dt) {
    swFace(w, S.npc); const n = S.foes.filter(m => !m.dead && !m.remove).length; if (!S.at && Math.hypot(w.player.x - S.x, w.player.y - S.y) < 190) { S.at = 1; swSpeak(S.npc, 'Help! They are after my goods!'); }
    if (!n && !S.done) { S.done = true; S.at = 1; S.shop.left = SW.shop.ms; const g = 80 + S.R.zone * 70; swGold(game, g); game.gainExp(killExp(areaRank(S.R)) * 5); swSpeak(S.npc, 'You saved my cart! Anything you like, 30% off.', 4200); game.toast(`The cart is safe! +${g} G · Enter beside the merchant to shop`, '#ffd23f'); swChime(); game.save(); }
    if (S.done && (S.shop.left -= dt) <= 0 && !(game.menu && game.menu.type === 'swshop')) { game.toast('The merchant mends the wheel and rolls on', '#c9c1a8'); swEnd(w, S); }
  },
  escort(game, w, S, dt) {
    const E = SW.esc, n = S.npc, p = w.player, d = Math.hypot(p.x - n.x, p.y - n.y); S.x = n.x; S.y = n.y;
    if (!S.going) { swFace(w, n); if (!S.hi && d < 120) { S.hi = true; swSpeak(n, 'Going my way? I would feel safer with you.'); } return; }
    if (d > 900 && (S.lost = (S.lost || 0) + dt) > 25000) { game.toast(`${S.name} went on alone`, '#c9c1a8'); swEnd(w, S); return; } if (d < 900) S.lost = 0;
    const foe = w.actors.find(m => m.kind === 'monster' && !m.ally && !m.dead && !m.sleepy && Math.hypot(m.x - n.x, m.y - n.y) < 30);
    if (foe) { S.hurt += dt; setAnim(n, 'idle', true); if (S.hurt > E.hurtMs) { S.hurt = 0; S.hp--; floatText(w, n.x, n.y - 44, '-1 ♥', '#ff8a9a', 8); if (S.hp <= 0) { game.toast(`${S.name} ran home, shaken but safe. Maybe another day`, '#c9c1a8'); swEnd(w, S); return; } swSpeak(n, 'Ouch! Get it off me!'); } return; }
    S.hurt = Math.max(0, S.hurt - dt);
    if (S.next < E.at.length && S.i / S.path.length >= E.at[S.next]) {   // an ambush, a little way ahead
      S.next++; const sp = pick(swPool(regionAt(n.x) && regionAt(n.x).zone >= 0 ? regionAt(n.x) : S.R)), R = regionAt(n.x).zone >= 0 ? regionAt(n.x) : S.R, q = S.path[Math.min(S.path.length - 1, S.i + 8)];
      for (let k = 0; k < E.foes; k++) swFoe(w, R, sp, areaRank(R), q[0] + (k - 1) * 26, q[1] + (k % 2 ? -16 : 16), { aggro: true, provoked: true }); swSpeak(n, 'Look out!'); return;
    }
    if (d > E.near || p.dead) { setAnim(n, 'idle', true); n.dir = dirTo(p.x - n.x, p.y - n.y); return; }
    const q = S.path[S.i]; if (!q) { const z = S.R.zone, g = 260 + z * 220; swGold(game, g); game.profile.coins = (game.profile.coins || 0) + 2; game.gainExp(killExp(areaRank(S.R)) * 8); game.toast(`${S.name} is safe in ${S.to}! +${g} G and 2 coins`, '#ffd23f'); swChime(); if (Math.random() < 0.3) swMapGive(game, w, S.R); game.save(); swEnd(w, S); return; }
    let dx = q[0] - n.x, dy = q[1] - n.y, l = Math.hypot(dx, dy); const sp = E.speed * dt / 1000; if (l < 3 && S.path[S.i + 1]) { S.i++; dx = S.path[S.i][0] - n.x; dy = S.path[S.i][1] - n.y; l = Math.hypot(dx, dy) || 1; } else if (l < 3) { S.i++; return; }
    const x0 = n.x, y0 = n.y, mx = dx / l * Math.min(sp, l), my = dy / l * Math.min(sp, l);
    // (caught on a corner for a moment: they squeeze past it to the next step of the path)
    if (S.pass === S.i) { n.x += mx; n.y += my; } else moveBy(w, n, mx, my);
    n.dir = dirTo(dx, dy); setAnim(n, 'walk', true);
    if (Math.hypot(n.x - x0, n.y - y0) < sp * 0.2) { S.stuck = (S.stuck || 0) + dt; if (S.stuck > 200) { S.pass = S.i; S.stuck = 0; } } else S.stuck = 0;
  },
  stray(game, w, S, dt) { const A = S.A; A.t += dt; A.left -= dt; if (A.left <= 0) { A.left = rand(2500, 6000); A.act = A.act === 'eat' ? 'idle' : 'eat'; } const p = w.player; if (Math.hypot(p.x - A.x, p.y - A.y) < 60) A.dir = dirTo(p.x - A.x, p.y - A.y); if (!game.profile.stray) S.gone = true; },
  moon(game, w, S, dt) { S.fade = Math.min(1, (S.fade == null ? 0 : S.fade) + (isNight(game.profile) && S.fl.some(f => !f.got) ? dt : -dt) / 2500); if (S.fade <= 0 && S.t > 3000) S.gone = true; },
  dig() {},
};
function swFace(w, n) { const p = w.player; setAnim(n, 'idle', true); if (Math.hypot(p.x - n.x, p.y - n.y) < 80) n.dir = dirTo(p.x - n.x, p.y - n.y); }

// the greedy pack: they keep away from you, each its own way, and never leave their side zone
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const S = m.swGob; if (!S || m.state !== 'free' || m.stun > 0) return ai(world, m, dt);
    const p = world.player, dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1;
    m.vx = m.vy = 0;
    if (d > SW.gob.sight && !(m.gobRun > 0)) { setAnim(m, 'idle', true); m.dir = dirTo(-dx, -dy); return; }
    m.gobRun = d < SW.gob.sight ? 500 : m.gobRun - dt;
    if ((m.gobT = (m.gobT || 0) - dt) <= 0) {   // the best way out from here: away from you, on open ground, with a mind of its own
      m.gobT = rand(180, 320); let best = -1e9;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a); let far = 0; for (const s of [12, 26, 42]) { const x = m.x + ux * s, y = m.y + uy * s; if (!swIn(S.u, x, y, -2) || !mapReach(world.map, x, y) || world.blocked(x, y)) break; far = s; } if (!far) continue; const v = (ux * dx + uy * dy) / d + far / 42 + Math.random() * 0.5 + (m.gobA != null ? Math.cos(a - m.gobA) * 0.3 : 0); if (v > best) { best = v; m.gobB = a; } }
      m.gobA = best > -1e9 ? m.gobB : null;
    }
    if (m.gobA == null) { setAnim(m, 'idle', true); return; }
    const s = SW.gob.speed * dt / 1000, ux = Math.cos(m.gobA), uy = Math.sin(m.gobA); moveBy(world, m, ux * s, uy * s); m.dir = dirTo(ux, uy); setAnim(m, 'walk', true);
    if (Math.random() < 0.05) world.particles.push({ x: m.x + rand(-5, 5), y: m.y - 8, vx: 0, vy: 10, t: 0, life: 500, col: '#ffd23f', size: 1.5 });
  };
  const nw = npcWander; npcWander = (world, n, dt) => { if (n.sw) return; return nw(world, n, dt); };
  const ek = eventKill;
  eventKill = (game, w, m) => { const r = ek(game, w, m); try { if (m.eliteEvt && swOn(game, w) && Math.random() < SW.map.elite) swMapGive(game, w, regionAt(m.x)); } catch (e) {} return r; };
}

// ---- the chests' extra: on top of what every chest gives (props.js openChest)
{
  const co = chestOpened;
  chestOpened = (world, o) => {
    const r = co(world, o), game = window.GAME, C = o.swLoot;
    try {
      if (C) {
        const x = o.x, y = o.bottom + 10, z = C.zone, dig = C.kind === 'dig', g = (dig ? 420 : 160) + z * (dig ? 260 : 110); swGold(game, g); floatText(world, x, o.bottom - 40, `+${g} G`, '#ffd23f', 10);
        const seed = (id, dx) => world.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, x: x + dx, y, keep: true });
        if (C.kind === 'rainbow') { for (let i = 0; i < 3; i++) seed(dropSeed(C.rank), i * 14 - 14); world.drops.push({ kind: 'coin', item: { tier: 9 }, x: x + 24, y }); }
        if (C.kind === 'spirit' && Math.random() < 0.25) swMapGive(game, world, regionAt(o.x));
        if (dig) { const Z = ZONES[z]; world.drops.push({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), rareGate(Math.min(9, C.rank + 1))), x: x - 22, y }, { kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, C.rank + 1)), game.profile.cls), x: x + 22, y }); for (let i = 0; i < 3; i++) world.drops.push({ kind: 'coin', item: { tier: 9 }, x: x + i * 12 - 12, y: y + 8 }); if (Math.random() < 0.2) seed('seed_moonflower', 0); }
        game.save();
      } else if (swOn(game, world) && !o.sideCache && Math.random() < SW.map.chest) swMapGive(game, world, regionAt(o.x));
    } catch (e) { console.warn('sidewild', e); }
    return r;
  };
}

// ---- treasure maps: pr.tmaps = [{ id, key, i, dx, dy }], a spot in a side zone below the road (above, where an area has none)
const swMapAt = q => { const R = REGIONS.find(r => r.key === q.key), u = R && (R.subs || [])[q.i]; return u ? { R, u, x: u.ox * T + q.dx, y: u.oy * T + q.dy } : null; };
function swMapGive(game, w, R0) {
  const pr = game.profile, L = pr.tmaps = pr.tmaps || []; if (L.length >= SW.map.max || !R0 || !(R0.zone >= 0)) return false;
  const here = REGIONS.indexOf(R0), all = REGIONS.map((R, i) => ({ R, i })).filter(q => q.R.zone === R0.zone && wfMoody(q.R) && Math.abs(q.i - here) <= 5 && q.i !== here && (q.R.subs || []).length && !L.some(m => m.key === q.R.key));
  for (let k = 0; k < 8 && all.length; k++) {
    const R = pick(all).R, u = R.subs.find(s => s.below) || R.subs[0], at = swSpot(w, R, u); if (!at) continue;
    L.push({ id: Math.random().toString(36).slice(2, 8), key: R.key, i: R.subs.indexOf(u), dx: at.x - u.ox * T, dy: at.y - u.oy * T });
    game.toast('A TREASURE MAP! Look at it in your bag, KEY page', '#ffcf8a'); game.save(); return true;
  }
  return false;
}
// a mark for each map whose spot is near
function swDigs(game, w) {
  const W = swOf(w), here = regionIndexAt(w.player.x);
  for (const q of game.profile.tmaps || []) { if (W.L.some(S => S.map === q.id)) continue; const A = swMapAt(q); if (!A || Math.abs(REGIONS.indexOf(A.R) - here) > 1) continue; swPut(game, w, { kind: 'dig', map: q.id, R: A.R, u: A.u, x: A.x, y: A.y, keep: true, wait: 1e12 }, !!q.told); q.told = true; }
}
function swDig(game, w, S) {
  const pr = game.profile; pr.tmaps = (pr.tmaps || []).filter(q => q.id !== S.map); S.gone = true;
  for (let i = 0; i < 12; i++) w.particles.push({ x: S.x + rand(-8, 8), y: S.y, vx: rand(-40, 40), vy: rand(-90, -30), t: 0, life: rand(300, 520), col: i % 2 ? '#8a5a30' : '#b8844a', size: 2, drag: 0.92 });
  swChest(w, S.x, S.y, { kind: 'dig', zone: S.R.zone, rank: swRankOf(S) }); swChime(); game.toast('You dug up a buried chest!', '#ffd23f');
  if (S.u.below) { const sp = pick(swPool(S.R)); for (let k = 0; k < SW.map.guards; k++) { const a = k / SW.map.guards * Math.PI * 2 + 0.5; swFoe(w, S.R, sp, swRankOf(S), S.x + Math.cos(a) * 74, S.y + Math.sin(a) * 48, { aggro: true, provoked: true }); } game.toast('Something heard you digging…', '#ff9a7a'); }
  game.save();
}
// its picture: the side zone as a drawing on parchment, from the land itself
const SW_PIC = {};
function swMapPic(w, q) {
  if (SW_PIC[q.id]) return SW_PIC[q.id]; const A = swMapAt(q); if (!A || !w.map) return null;
  const u = A.u, k = 4, c = document.createElement('canvas'), M = w.map; c.width = u.w * k; c.height = u.h * k; const g = c.getContext('2d'), open = (x, y) => x >= u.ox && y >= u.oy && x < u.ox + u.w && y < u.oy + u.h && !M.solid[y * M.w + x] && (!M.reach || !!M.reach[y * M.w + x]), r = seededRng(hashStr(q.id));
  g.fillStyle = '#d9b77c'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < u.h; y++) for (let x = 0; x < u.w; x++) {
    const o = open(u.ox + x, u.oy + y), X = x * k, Y = y * k;
    if (o) { g.fillStyle = r() < 0.08 ? '#e6cb95' : '#efd9a8'; g.fillRect(X, Y, k, k); g.fillStyle = '#7a4c26'; if (!open(u.ox + x - 1, u.oy + y)) g.fillRect(X, Y, 1, k); if (!open(u.ox + x + 1, u.oy + y)) g.fillRect(X + k - 1, Y, 1, k); if (!open(u.ox + x, u.oy + y - 1)) g.fillRect(X, Y, k, 1); if (!open(u.ox + x, u.oy + y + 1)) g.fillRect(X, Y + k - 1, k, 1); }
    else if ((x + y * 2) % 5 === 0) { g.fillStyle = '#b98f55'; g.fillRect(X + 1, Y, 1, 3); g.fillRect(X, Y + 1, 3, 1); }
  }
  const P = u.path && u.path.length ? u.path[u.below ? u.path.length - 1 : 0] : null, way = P && swPath(w, P[0] * T + 8, P[1] * T + 8, A.x, A.y, true);
  if (way) { g.fillStyle = '#a8542e'; way.forEach(([x, y], i) => { if (i % 3 === 1) g.fillRect(Math.round((x / T - u.ox) * k) - 1, Math.round((y / T - u.oy) * k) - 1, 2, 2); }); }
  const X = Math.round(q.dx / T * k), Y = Math.round(q.dy / T * k); for (const [col, off] of [['#fff0cc', 1], ['#c8242c', 0]]) { g.fillStyle = col; for (let i = -5; i <= 5; i++) { g.fillRect(X + i - 1 - off, Y + i - 1 - off, 3 + off * 2, 3 + off * 2); g.fillRect(X + i - 1 - off, Y - i - 1 - off, 3 + off * 2, 3 + off * 2); } }
  return (SW_PIC[q.id] = c);
}
const SW_MAPWIN = { x: 170, y: 34, w: 300, h: 280 };
function swMapWhere(w, q) {
  const A = swMapAt(q); if (!A) return ['This map is of another land.', '']; const p = w.player, i = REGIONS.indexOf(A.R), n = i - regionIndexAt(p.x), side = A.u.below ? 'below the road' : 'above the road';
  return [`${areaName(A.R)}, ${side}`, `${ZONES[A.R.zone].name} · ${!w.overworld || w.interior || inTown(p.x) ? `stage ${areaStage(A.R).i} of ${areaStage(A.R).n}` : n === 0 ? 'you are in this area' : `${Math.abs(n)} area${Math.abs(n) > 1 ? 's' : ''} ${n < 0 ? 'west' : 'east'} of you`}`];
}
MAIN_MENU_UPDATE.swmap = (game, m) => { const B = SW_MAPWIN; if (navInput().back || hit('Enter', 'NumpadEnter', 'Space') || clicked(B.x + B.w / 2 - 50, B.y + B.h - 32, 100, 20) || (mouse.click && !clicked(B.x, B.y, B.w, B.h))) { mouse.click = false; consume('Enter'); if (m.back) game.openMenu(m.back); else game.closeMenu(); } };
MAIN_MENU_DRAW.swmap = (game, m, now) => {
  const B = SW_MAPWIN, q = (game.profile.tmaps || []).find(t => t.id === m.id), w = game.world; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); zWindow(B.x, B.y, B.w, B.h);
  goldText('TREASURE MAP', B.x + B.w / 2, B.y + 20, 11, { spacing: 1 }); const c = q && swMapPic(w, q);
  if (c) { const k = Math.min(1.45, (B.w - 48) / c.width, 158 / c.height), W = Math.round(c.width * k), H = Math.round(c.height * k), x = Math.round(B.x + (B.w - W) / 2), y = B.y + 36; ctx.fillStyle = '#5a3818'; ctx.fillRect(x - 3, y - 3, W + 6, H + 6); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x, y, W, H); ctx.restore(); }
  const L = q ? swMapWhere(w, q) : ['', '']; text(L[0], B.x + B.w / 2, B.y + 208, '#ffe9a8', fitSize(L[0], B.w - 40, 9, 7)); text(L[1], B.x + B.w / 2, B.y + 222, '#e8e2cf', fitSize(L[1], B.w - 40, 8, 7)); text(TOUCH.on ? 'Go to the red X and tap TALK to dig' : 'Go to the red X and press Enter to dig', B.x + B.w / 2, B.y + 236, '#c9e8c0', 7.5);
  popupButton({ x: B.x + B.w / 2 - 50, y: B.y + B.h - 32, w: 100, h: 20, label: 'CLOSE  [Esc]', primary: true }, now);
};
{ const base = rtrKeyList; rtrKeyList = pr => { const L = base(pr), w = window.GAME && GAME.world; if (w && w.player) for (const q of pr.tmaps || []) { const s = swMapWhere(w, q); L.unshift({ id: 'tmap', name: 'Treasure Map', col: '#ffcf8a', art: (x, y) => swScroll(x, y), line: 'Enter: look at the map', desc: `${s[0]}. ${s[1]}.`, use: g => { consume('Enter'); g.openMenu({ type: 'swmap', id: q.id, back: g.menu }); } }); } return L; }; }
function swScroll(x, y) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); const f = (c, ...r) => { ctx.fillStyle = c; ctx.fillRect(...r); }; f('#4a2c12', -14, -11, 28, 22); f('#efd9a8', -12, -9, 24, 18); f('#d9b77c', -12, -9, 3, 18); f('#d9b77c', 9, -9, 3, 18); f('#b98f55', -7, -5, 5, 2); f('#b98f55', -4, -2, 6, 2); f('#a8542e', -5, 4, 2, 2); f('#a8542e', -1, 3, 2, 2); f('#c8242c', 2, -1, 2, 2); f('#c8242c', 6, -1, 2, 2); f('#c8242c', 4, 1, 2, 2); f('#c8242c', 2, 3, 2, 2); f('#c8242c', 6, 3, 2, 2); ctx.restore(); }

// ---- the stray: saved in pr.stray, always in the same side zone until it moves to your farm
function swStrayPut(game, w, first) {
  const pr = game.profile, Q = pr.stray, W = swOf(w); if (!Q || W.L.some(S => S.kind === 'stray')) return;
  const A = swMapAt(Q); if (!A) { pr.stray = null; return; } if (Math.abs(REGIONS.indexOf(A.R) - regionIndexAt(w.player.x)) > 1) return;
  const at = findOpen(w, A.x, A.y); swPut(game, w, { kind: 'stray', R: A.R, u: A.u, x: at.x, y: at.y, keep: true, wait: 1e12, A: { k: Q.k, x: at.x, y: at.y, dir: 2, act: 'eat', t: 0, left: 3000 } }, !first && Q.fed === (pr.day || 0));
}
// room on a farm: Hearthvale's first, then an owned outpost's
const swRoom = pr => { for (const t of yardTowns()) if ((t == null || ownsTownHome(pr, t)) && yardAt(pr, t).kept.length < YARD.barnCap) return { t }; return null; };
function swFeed(game, w, S) {
  const pr = game.profile, Q = pr.stray, day = pr.day || 0, k = Q.k; if (Q.fed === day) { game.toast(`The ${k} nuzzles your hand. Bring food again tomorrow (${Q.n}/${SW.stray.need})`, '#ffd0dc'); return; }
  if (Q.n >= SW.stray.need - 1 && !swRoom(pr)) { game.toast(`The ${k} wants to come home with you, but your farms are full (${YARD.barnCap} animals each)`, '#ffb0a0'); return; }
  const food = YARD.feed.find(id => itemCount(pr, id) > 0) || ['bread', 'egg', 'milk'].find(id => ITEMS[id] && itemCount(pr, id) > 0); if (!food) { game.toast(`The ${k} looks hungry. Bring it a crop from your bag`, '#ffb0a0'); return; }
  addItem(pr, food, -1); Q.fed = day; Q.n++; for (let i = 0; i < 5; i++) w.particles.push({ x: S.x + rand(-8, 8), y: S.y - 22 - rand(0, 8), vx: rand(-6, 6), vy: -16, t: 0, life: 900, col: '#ff9ab8', size: 2 }); swChime(1);
  if (Q.n < SW.stray.need) { game.toast(`The ${k} eats your ${ITEMS[food].name.toLowerCase()} and trusts you a little more (${Q.n}/${SW.stray.need}). Come back tomorrow`, '#ffd0dc'); game.save(); return; }
  const H = swRoom(pr), Y = yardOf(pr), Z = yardAt(pr, H.t), i = Z.kept.length; Z.kept.push(k); (Y.love = Y.love || {})[H.t == null ? `k${i}` : `t${H.t}k${i}`] = 3;
  pr.stray = null; pr.strayDay = day + 1; S.gone = true; w.rings.push({ x: S.x, y: S.y, r: 26, t: 0, col: '#ff9ab8' }); swChime(); game.toast(`The ${k} is your friend now! It moved to your farm in ${farmName(H.t)}`, '#ff9ab8'); game.save();
}

// ---- the strange shrine
function swTouch(game, w, S) {
  const p = w.player, pr = game.profile, z = S.R.zone; S.used = 3000; S.at = 1; let msg, col = '#9fffd0';
  if (Math.random() < 0.65) {
    const r = Math.random();
    if (r < 0.3) { p.buffAtk = Math.max(p.buffAtk || 0, 180000); msg = 'Strength: +25% attack for 3 minutes'; }
    else if (r < 0.55) { p.spellHasteT = Math.max(p.spellHasteT || 0, 90000); msg = 'Quick mind: faster spells for 90 seconds'; }
    else if (r < 0.8) { p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; p.shield = Math.max(p.shield || 0, Math.round(p.maxHp * 0.3)); msg = 'Guard: fully healed, with a shield'; }
    else { const g = 200 + z * 160; swGold(game, g); pr.coins = (pr.coins || 0) + 1; msg = `Fortune: +${g} G and a coin`; col = '#ffd23f'; }
  } else { const k = pick(['weak', 'blind', 'soak', 'cursed']), g = 60 + z * 50; applyDebuff(w, p, k, null); swGold(game, g); msg = `${DEBUFFS[k].name} for a moment… but ${g} G lay at its foot`; col = '#d8a8ff'; }
  w.rings.push({ x: S.x, y: S.y, r: 40, t: 0, col }, { x: p.x, y: p.y, r: 22, t: -120, col }); swChime(1); game.toast(`The shrine answers. ${msg}`, col); game.save();
}

// ---- the moon garden: on some nights, rolled once a night
function swMoonRoll(game, w) {
  const pr = game.profile, day = pr.day || 0, W = swOf(w); if (!isNight(pr) || pr.moonN === day || W.L.some(S => S.kind === 'moon')) return;
  const go = SW.moonTest || hashStr(`${WORLD_SEED}:moon${day}`) % 100 < SW.moon.chance * 100; if (!go) { pr.moonN = day; return; }
  const q = swSide(w, false), at = q && swSpot(w, q.R, q.u, { pad: 44, tall: 34 }); if (!at) return; pr.moonN = day;
  const fl = []; for (let i = 0; i < SW.moon.n; i++) { const a = i / SW.moon.n * Math.PI * 2, x = Math.round(at.x + Math.cos(a) * 30), y = Math.round(at.y + Math.sin(a) * 18); if (mapReach(w.map, x, y) && !w.blocked(x, y)) fl.push({ x, y, art: [['202', 1], ['202', 2], ['202', 0]][i % 3], id: null }); }
  if (!fl.length) return; const ids = [Math.random() < 0.12 ? 'seed_dragonfruit' : 'seed_nectarine', 'seed_pumpkin', 'seed_nectarine', 'seed_berry', 'seed_tomato'].sort(() => Math.random() - 0.5), mf = randi(0, fl.length - 1);
  // (always one Moonflower Seed, however many flowers found room)
  fl.forEach((f, i) => { f.id = i === mf ? 'seed_moonflower' : ids[i % ids.length]; });
  swPut(game, w, { kind: 'moon', R: q.R, u: q.u, x: at.x, y: at.y, fl, wait: 1e12, keep: true });
}
const swFlower = (w, S) => S.kind === 'moon' && S.fade > 0.4 ? S.fl.find(f => !f.got && Math.hypot(f.x - w.player.x, f.y - w.player.y) < SW.moon.reach) : null;

// ---- Enter
function swNear(w) {
  const p = w.player; if (!p || p.dead || !w.sw) return null; let best = null, bd = 1e9; const try_ = (S, x, y, r, say) => { const d = Math.hypot(x - p.x, y - p.y); if (d < r && d < bd) { bd = d; best = { S, x, y, say }; } };
  for (const S of w.sw.L) {
    if (S.gone) continue;
    if (S.kind === 'shrine' && !S.used) try_(S, S.x, S.y, 34, 'Enter: touch the shrine');
    if (S.kind === 'dig') try_(S, S.x, S.y, SW.map.reach, 'Enter: dig');
    if (S.kind === 'stray') try_(S, S.x, S.y, SW.stray.reach, GAME.profile.stray && GAME.profile.stray.fed === (GAME.profile.day || 0) ? 'Enter: pet' : `Enter: give food (${(GAME.profile.stray || {}).n || 0}/${SW.stray.need})`);
    if (S.kind === 'merchant' || (S.kind === 'cart' && S.done)) try_(S, S.npc.x, S.npc.y, 38, 'Enter: shop');
    if (S.kind === 'escort' && !S.going) try_(S, S.npc.x, S.npc.y, 38, `Enter: walk with ${S.name}`);
    if (S.kind === 'moon') { const f = swFlower(w, S); if (f) { try_(S, f.x, f.y, SW.moon.reach, 'Enter: pick'); if (best && best.S === S) best.f = f; } }
  }
  return best;
}
function swInteract(game, w) {
  if (!swOn(game, w)) return false; const N = swNear(w); if (!N) return false; const S = N.S;
  if (S.kind === 'shrine') swTouch(game, w, S); else if (S.kind === 'dig') swDig(game, w, S); else if (S.kind === 'stray') swFeed(game, w, S);
  else if (S.shop) { game.openMenu({ type: 'swshop', S, cur: 0 }); swStock(game, S); }
  else if (S.kind === 'escort') { S.going = true; S.at = 1; S.npc.marker = null; swSpeak(S.npc, `Thank you! To ${S.to}, then.`); game.toast(`Walk ${S.name} to ${S.to}. Stay close and keep monsters away`, '#ffe9a8'); }
  else if (S.kind === 'moon') { const f = N.f; f.got = true; addItem(game.profile, f.id, 1); w.rings.push({ x: f.x, y: f.y, r: 16, t: 0, col: '#bfd4ff' }); swChime(1); game.toast(`Picked ${ITEMS[f.id].name}`, f.id === 'seed_moonflower' || f.id === 'seed_dragonfruit' ? '#ffd23f' : '#cfe0ff'); if (S.fl.every(q => q.got)) game.toast('The moon garden grows dim. Goodnight, garden', '#cfe0ff'); game.save(); }
  return true;
}
{ const wi = wandererInteract; wandererInteract = (game, w) => (w && w.overworld && swInteract(game, w)) || wi(game, w); }

// ---- the merchants' shop: five things, one of each
function swStock(game, S) {
  if (S.shop.L) return; const z = S.R.zone, Z = ZONES[z], pr = game.profile, rank = Math.min(9, Z.ranks[1]), cut = 1 - S.shop.off, P = n => Math.max(10, Math.round(n * cut / 10) * 10);
  const card = rwCard(Z.mobs.filter(id => D.monsters[id]), rank), arc = makeCard(pick(ARCANA_CARDS), Math.max(1, rank - 1)), gear = makeGear(pick(GEAR_SLOTS), rank, pr.cls);
  S.shop.L = [{ kind: 'card', it: card, price: P(cardWorth(card) * 3) }, { kind: 'card', it: arc, price: P(cardWorth(arc) * 3) }, { kind: 'gear', it: gear, price: P(gearPrice(gear) * 1.5) },
    { kind: 'map', name: 'Treasure Map', sub: 'A buried chest, somewhere near', price: P(1200 + z * 900) }, { kind: 'item', id: 'seed_moonflower', name: ITEMS.seed_moonflower.name, sub: 'Three real days to bloom, very rare', price: P(1500) }];
}
const SW_SHOP = { x: 130, y: 36, w: 380, h: 274 }, swRow = i => ({ x: SW_SHOP.x + 18, y: SW_SHOP.y + 50 + i * 36, w: SW_SHOP.w - 36, h: 33 }), swBuyBtn = () => ({ x: SW_SHOP.x + 70, y: SW_SHOP.y + SW_SHOP.h - 34, w: 150, h: 21 }), swShutBtn = () => ({ x: SW_SHOP.x + 232, y: SW_SHOP.y + SW_SHOP.h - 34, w: 80, h: 21 });
function swBuy(game, m) {
  const r = m.S.shop.L[m.cur], pr = game.profile; if (!r || r.sold) return; const say = (s, col) => { m.say = { s, col, at: performance.now() }; };
  if ((pr.gold || 0) < r.price) { say(`You need ${fmtG(r.price)}`, '#ff9a8a'); return; }
  if (r.kind === 'gear' && pr.gear.length >= 80) { say('Your gear storage is full (80)', '#ff9a8a'); return; }
  if (r.kind === 'map') { const n = (pr.tmaps || []).length; if (n >= SW.map.max) { say(`You can hold ${SW.map.max} maps`, '#ff9a8a'); return; } if (!swMapGive(game, game.world, m.S.R)) { say('He cannot find the map right now', '#ff9a8a'); return; } }
  else if (r.kind === 'item') addItem(pr, r.id, 1); else game.pickup({ kind: r.kind, item: r.it });
  pr.gold -= r.price; r.sold = true; swChime(); say('A pleasure doing business', '#9fffd0'); game.save();
}
MAIN_MENU_UPDATE.swshop = (game, m) => {
  const L = m.S.shop.L || [], k = navInput(), B = swBuyBtn(), C = swShutBtn(); if (k.back || clicked(C.x, C.y, C.w, C.h)) { mouse.click = false; game.closeMenu(); return; }
  if (k.u) m.cur = (m.cur + L.length - 1) % L.length; if (k.d) m.cur = (m.cur + 1) % L.length; let ok = k.ok || clicked(B.x, B.y, B.w, B.h);
  L.forEach((r, i) => { const Q = swRow(i); if (clicked(Q.x, Q.y, Q.w, Q.h)) m.cur = i; }); if (ok) { mouse.click = false; swBuy(game, m); }
};
MAIN_MENU_DRAW.swshop = (game, m, now) => {
  const W = SW_SHOP, S = m.S, L = S.shop.L || [], pr = game.profile; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); zWindow(W.x, W.y, W.w, W.h);
  goldText(S.title || (S.kind === 'cart') ? S.title || 'GRATEFUL MERCHANT' : 'SECRET MERCHANT', W.x + W.w / 2, W.y + 20, 11, { spacing: 1 }); text(S.sub ? S.sub : S.kind === 'cart' ? 'Everything 30% off, for saving the cart' : 'One of each, and only today', W.x + 20, W.y + 38, '#e8e2cf', 7.5, 'left'); text(`You have ${fmtG(pr.gold || 0)}`, W.x + W.w - 20, W.y + 38, '#ffd23f', 8, 'right');
  L.forEach((r, i) => { const B = swRow(i), on = m.cur === i, can = (pr.gold || 0) >= r.price; ctx.fillStyle = on ? 'rgba(255,216,96,0.16)' : 'rgba(0,0,0,0.3)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.strokeStyle = on ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    ctx.save(); if (r.sold) ctx.globalAlpha = 0.4;
    if (r.it) mktThumb(r.kind, r.it, B.x, B.y, now); else if (r.kind === 'map') swScroll(B.x + 20, B.y + B.h / 2); else if (r.id === 'coins') casinoCoin(B.x + 20, B.y + B.h / 2, 20, now); else iconCentered('items', itemIcon(r.id), B.x + 20, B.y + B.h / 2, 20);
    const nm = r.it ? mktItemName(r.kind, r.it) : r.name, sub = r.it ? `Rank ${RANKS[r.it.tier || 0]} ${r.kind === 'gear' ? 'gear' : 'card'}` : r.sub; text(nm, B.x + 42, B.y + 11, r.it ? rankColor(r.it.tier || 0, now) : '#ffe9a8', fitSize(nm, B.w - 130, 9, 7), 'left'); text(sub, B.x + 42, B.y + 23.5, '#e0d2b8', 7.5, 'left');
    ctx.restore(); text(r.sold ? 'SOLD' : fmtG(r.price), B.x + B.w - 10, B.y + B.h / 2 + 0.5, r.sold ? '#ff9a8a' : can ? '#ffd23f' : '#d8a088', 9, 'right'); });
  const r = L[m.cur]; popupButton({ ...swBuyBtn(), label: !r || r.sold ? 'SOLD' : `BUY · ${fmtG(r.price)}  [Enter]`, primary: !!r && !r.sold && (pr.gold || 0) >= r.price }, now); popupButton({ ...swShutBtn(), label: 'CLOSE' }, now);
  const Y = m.say; if (Y && now - Y.at < 3500) { const wv = textW(Y.s, 7.5) + 20, y = W.y + W.h + 13; ctx.fillStyle = 'rgba(12,8,5,0.94)'; rrect(ctx, VW / 2 - wv / 2, y - 8, wv, 16, 4); ctx.fill(); text(Y.s, VW / 2, y + 0.3, Y.col, 7.5); }
};

// ---- drawing
function swObj(bank, fi, x, y, k = 1, a = 1) { const r = objRec(bank, fi); if (!r) return 0; ctx.save(); ctx.globalAlpha *= a; ctx.imageSmoothingEnabled = false; ctx.drawImage(img(D.objects.img), r[0], r[1], r[2], r[3], Math.round(x - r[2] * k / 2), Math.round(y - r[3] * k), r[2] * k, r[3] * k); ctx.restore(); return r[3] * k; }
const swShade = (x, y, rx, ry, a = 0.24) => plOval(x, y, rx, ry, `rgba(0,0,0,${a})`);
function swGlow(w, x, y, r, col, a) { (w.nightDraw = w.nightDraw || []).push(() => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }); }
// the broken cart, in the crates' browns: a cream cover on hoops, one wheel on, one lying in the grass
let swCartPic = null;
function swCart() {
  if (swCartPic) return swCartPic; const c = document.createElement('canvas'); c.width = 60; c.height = 44; const g = c.getContext('2d'), f = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
  const wheel = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r + 0.4) continue; const rim = d > r - 2, sp = Math.abs(x) < 1 || Math.abs(y) < 1; if (rim || sp || d < 2) f(d > r - 0.8 ? '#3a200e' : rim ? '#8a5428' : '#6a3c1a', cx + x, cy + y, 1, 1); } };
  for (let x = 0; x < 38; x++) { const h = Math.round(Math.sqrt(1 - ((x - 18.5) / 19.5) ** 2) * 18), y = 22 - h, rib = x % 9 < 1; f('#4a2c12', 8 + x, y - 1, 1, h + 1); f(rib ? '#c0a878' : x > 26 ? '#d8c49a' : '#f0e2bc', 8 + x, y, 1, h); if (y < 20) f(rib ? '#d8c49a' : '#fff6dc', 8 + x, y, 1, 2); }
  f('#3a200e', 5, 21, 44, 11); f('#a8682e', 6, 22, 42, 9); f('#c8884a', 6, 22, 42, 2); f('#7a4820', 6, 26, 42, 1); f('#7a4820', 6, 30, 42, 1); for (const x of [6, 20, 34, 47]) f('#5a3416', x, 22, 1, 9); f('#3a200e', 48, 27, 10, 3); f('#8a5428', 48, 28, 9, 1);
  wheel(15, 34, 7); f('#3a200e', 38, 32, 3, 5); g.save(); g.translate(44, 40); g.scale(1, 0.45); g.restore(); for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y * 2.4); if (d <= 8.4 && (d > 5.6 || Math.abs(x) < 1 || y === 0)) f(d > 7.4 ? '#3a200e' : '#8a5428', 46 + x, 40 + y, 1, 1); }
  return (swCartPic = c);
}
function swDraw(w, now, items) {
  const p = w.player;
  for (const S of w.sw.L) {
    if (S.gone || Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 340) continue; const x = Math.round(S.x), y = Math.round(S.y);
    if (S.kind === 'shrine') items.push({ y, draw: () => { swShade(x, y - 2, 13, 5); const h = swObj('314', S.used ? 2 : 3, x, y + 2, 1, S.used ? Math.min(1, S.used / 900) : 1); if (!S.used) { swGlow(w, x, y - h + 8, 24, '#a890ff', 0.3 + 0.1 * Math.sin(now / 600)); worldTag([['STRANGE SHRINE', '#ffffff', 7.5], ['blessing or curse?', '#d8c0ff', 7]], x, y - h - 12); } } });
    if (S.kind === 'dig') { for (let i = -5; i <= 5; i++) { ctx.fillStyle = '#4a2a12'; ctx.fillRect(x + i * 1.5 - 2, y + i * 0.8 - 1, 4, 3); ctx.fillRect(x + i * 1.5 - 2, y - i * 0.8 - 1, 4, 3); } for (let i = -5; i <= 5; i++) { ctx.fillStyle = '#c8302c'; ctx.fillRect(x + i * 1.5 - 1, y + i * 0.8 - 1, 2, 2); ctx.fillRect(x + i * 1.5 - 1, y - i * 0.8 - 1, 2, 2); } gleam(x + 7, y - 8 + Math.sin(now / 300) * 2, 3, '#fff0b0', 0.9); }
    if (S.kind === 'spirit' && !S.chest) items.push({ y, draw: () => { const b = Math.sin(now / 420) * 3, cy = Math.round(y - 18 + b); ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x - 3, y, 6, 2); swGlow(w, x, cy, 24, '#9fd8ff', 0.6); (w.nightDraw = w.nightDraw || []).push(() => { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(x - 3, cy - 2, 6, 5); ctx.fillRect(x - 2, cy - 3, 4, 7); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, cy - 1, 4, 3); ctx.fillRect(x - 1, cy - 2, 2, 5); ctx.fillStyle = '#c8ecff'; ctx.fillRect(x - 1, cy - 6 - Math.floor(now / 200) % 2, 2, 2); }); } });
    if (S.kind === 'rainbow' && S.bow) { const a = Math.min(1, (now - S.bow) / 2500) * (S.out ? Math.max(0, 1 - S.out / 1500) : 1); items.push({ y: y - 3, draw: () => { const r = objRec('305', 1); if (r) swObj('305', 1, x - r[2] + 10, y + 1, 2, a * 0.92); } }); swGlow(w, x, y - 8, 26, '#ffe9c0', 0.35 * a); }
    if (S.kind === 'stray' && GAME.profile.stray) items.push({ y, draw: () => { drawAnimal(S.A); const h = S.A.k === 'chicken' ? 26 : 42, n = GAME.profile.stray.n; for (let i = 0; i < SW.stray.need; i++) swHeart(x - 11 + i * 11, y - h, i < n ? '#ff7a9a' : '#5a4a54'); } });
    if (S.kind === 'cart') items.push({ y: y + 2, draw: () => { swShade(x, y, 26, 6); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(swCart(), x - 30, y - 40); ctx.restore(); swObj('017', 0, x - 34, y + 3); } });
    if (S.kind === 'merchant') { swObj('206', 5, x, y + 24, 0.8); items.push({ y: y + 1, draw: () => { swObj('017', 0, x - 24, y + 4); swObj('206', 4, x + 22, y + 4); swGlow(w, x + 22, y - 12, 22, '#ffd890', 0.35); } }); }
    if (S.kind === 'moon') for (const f of S.fl) if (!f.got) { items.push({ y: f.y, draw: () => { swShade(f.x, f.y - 1, 6, 2, 0.18 * S.fade); swObj(f.art[0], f.art[1], f.x, f.y, 1, S.fade); } });
      swGlow(w, f.x, f.y - 9, 20, '#7fa8ff', Math.max(0, S.fade) * (0.26 + 0.08 * Math.sin(now / 700 + f.x)));
      // (lit from within: drawn once more over the night's tint, but not over a hero standing in front of it)
      if (!(p.y > f.y && p.y < f.y + 44 && Math.abs(p.x - f.x) < 22)) (w.nightDraw = w.nightDraw || []).push(() => swObj(f.art[0], f.art[1], f.x, f.y, 1, Math.max(0, S.fade) * 0.85));
    }
    if (S.kind === 'escort' && S.going) items.push({ y: y + 1, draw: () => { for (let i = 0; i < SW.esc.hearts; i++) swHeart(x - 11 + i * 11, y - 52, i < S.hp ? '#ff7a9a' : '#5a4a54'); } });
  }
  const N = !(GAME.menu) && swNear(w); if (N) (w.nightDraw = w.nightDraw || []).push(() => { const s = N.say, wd = textW(s, 7.5) + 12, y = N.y + 13; ctx.fillStyle = 'rgba(14,9,20,0.84)'; rrect(ctx, N.x - wd / 2, y - 6.5, wd, 13, 4); ctx.fill(); text(s, N.x, y + 0.3, '#ffe9a8', 7.5); });
}
function swHeart(x, y, col) { x = Math.round(x); y = Math.round(y); ctx.fillStyle = '#2a1018'; ctx.fillRect(x - 4, y - 3, 9, 5); ctx.fillRect(x - 3, y - 4, 3, 7); ctx.fillRect(x + 1, y - 4, 3, 7); ctx.fillRect(x - 2, y + 2, 5, 2); ctx.fillRect(x - 1, y + 3, 3, 2); ctx.fillStyle = col; ctx.fillRect(x - 3, y - 2, 7, 3); ctx.fillRect(x - 2, y - 3, 2, 5); ctx.fillRect(x + 1, y - 3, 2, 5); ctx.fillRect(x - 1, y + 1, 3, 2); ctx.fillRect(x, y + 3, 1, 1); }
{
  const ds = drawSideShrines; drawSideShrines = (w, now, items) => { const r = ds(w, now, items); try { if (w.sw && w.overworld && !w.interior) swDraw(w, now, items); } catch (e) { if (!swDraw.warned) { swDraw.warned = true; console.warn('sidewild draw', e); } } return r; };
  const st = safeTick; safeTick = (game, w, dt) => { const r = st(game, w, dt); try { swTick(game, w, dt); } catch (e) { if (!swTick.warned) { swTick.warned = true; console.warn('sidewild', e); } } return r; };
  // our lights and the Enter line go on top of the night (drawDayNight tints the finished picture)
  const dn = drawDayNight; drawDayNight = (w, cam, now, ...a) => {
    const r = dn(w, cam, now, ...a), L = w && w.nightDraw; if (!L || !L.length) return r; w.nightDraw = [];
    const k = w.zoom || ZOOM; ctx.save(); try { ctx.scale(k, k); ctx.translate(Math.round(-cam.x), Math.round(-cam.y)); for (const f of L) f(); } catch (e) { if (!swDraw.warned) { swDraw.warned = true; console.warn('sidewild light', e); } } ctx.restore(); return r;
  };
  // the light rain before a rainbow: thin slanted drops, soft at both ends
  const dw = drawWeather; drawWeather = (w, now, ...a) => {
    const r = dw(w, now, ...a), S = w.sw && w.overworld && !w.interior && w.sw.L.find(q => q.rain > 0); if (!S || (typeof inTown === 'function' && inTown(w.player.x))) return r;
    const k = Math.min(1, (SW.rain.ms - S.rain) / 3000, S.rain / SW.rain.fade); ctx.save(); ctx.globalAlpha = 0.1 * k; ctx.fillStyle = '#5a78a0'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#d8e8ff';
    for (let i = 0; i < 70; i++) { const v = 0.26 + (i % 5) * 0.03, y = (now * v + i * 97) % (VH + 20) - 10, x = ((i * 53.7 - y * 0.22) % VW + VW) % VW; ctx.fillRect(Math.round(x), Math.round(y), 1, 5); ctx.fillRect(Math.round(x) - 1, Math.round(y) + 5, 1, 4); } ctx.restore(); return r;
  };
  // the timers under the clock
  const zh = drawZoneEventHud; drawZoneEventHud = (game, now) => { const r = zh(game, now), w = game.world; if (!w || !w.sw || w.interior || !hudTopOn() || inTown(w.player.x)) return r;
    for (const S of w.sw.L) { let s = null; if (S.kind === 'goblins' && S.at) s = `GREEDY THIEVES · ${S.foes.filter(m => !m.dead && !m.remove).length} left · ${Math.max(0, Math.ceil(S.left / 1000))}s`; else if (S.kind === 'escort' && S.going) s = `ESCORT ${S.name.toUpperCase()} · ${Math.floor(S.i / S.path.length * 100)}%`; if (s) { hudTopPlate(s, '#ffe9b0', '#b8862a'); break; } } return r; };
  // the radar: a small star in the event's colour; at the rim while it is further off
  const dr = drawRadar; drawRadar = (world, now) => {
    const r = dr(world, now), G = window.GAME, p = world && world.player; if (!world || !world.sw || !G || G.world !== world || !p || !world.overworld || world.interior || G.menu || G.scene !== 'world' || SET.radar === false || inTown(p.x)) return r;
    const { x: cx, y: cy } = RADAR.at(), R = RADAR.r, k = R / RADAR.range; resetView(); ctx.save();
    for (const S of world.sw.L) { if (S.gone || (S.kind === 'rainbow' && !S.bow)) continue; const dx = (S.x - p.x) * k, dy = (S.y - p.y) * k, d = Math.hypot(dx, dy), rim = d > R - 5, q = rim ? (R - 1) / d : 1, x = Math.round(cx + dx * q), y = Math.round(cy + dy * q), col = SW_INFO[S.kind][1], b = rim && Math.sin(now / 400) > 0 ? 1 : 0;
      ctx.fillStyle = '#120a18'; ctx.fillRect(x - 4 - b, y - 1, 9 + b * 2, 3); ctx.fillRect(x - 1, y - 4 - b, 3, 9 + b * 2); ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = col; ctx.fillRect(x - 3 - b, y, 7 + b * 2, 1); ctx.fillRect(x, y - 3 - b, 1, 7 + b * 2); ctx.fillRect(x - 1, y - 1, 3, 3); }
    ctx.restore(); return r;
  };
}
