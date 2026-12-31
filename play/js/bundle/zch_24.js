'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_24.js'] = 1;
// ==== js/trials.js ====
'use strict';
// THE TRIALS OF THE SUN — the endgame, opened by the ending (pr.story.done). The Sovereign's power burned off into the
// Guardians, and they rise again stronger: every Guardian in the world is now a TRIAL boss of your current tier (all
// the same strength whatever the zone), with its kit sped up and one borrowed move (bosses.js TRIAL_EXTRA). Bring down
// all four and the Sun Sovereign rises again in the temple; beat it and the next, harder tier begins. Without end.
// SUN SIGILS come from every Trial kill (most for each tier's first) and buy things found nowhere else, at the Sigil
// Exchange (M, then T). pr.trial = { tier, done: { zone: true }, sigils, bought: { id: n } }.

const TRIAL = { hp: 16000, sovHp: 45000, atk: 1.7, sovAtk: 2, hpStep: 1.4, atkStep: 1.2, haste: 0.12, hasteMax: 1.6 };
const trialsOpen = pr => !!(pr && pr.story && pr.story.done);
function trialState(pr) { return pr.trial || (pr.trial = { tier: 1, done: {}, sigils: 0, bought: {} }); }
const trialTier = pr => trialsOpen(pr) ? trialState(pr).tier : 0;
const trialCount = S => [0, 1, 2, 3].filter(z => S.done[z]).length;
// a Trial boss's strength comes from its tier alone, measured from the Abyss's toughest kind at SSS+
function trialStats(m, T, sov) {
  const sp = ZONES[3].mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  m.maxHp = m.hp = Math.round((sov ? TRIAL.sovHp : TRIAL.hp) * Math.pow(TRIAL.hpStep, T - 1));
  m.atk = SPECIES[sp].dmg * DMG_MULT[9] * (sov ? TRIAL.sovAtk : TRIAL.atk) * Math.pow(TRIAL.atkStep, T - 1);
  m.trial = T; m.kitHaste = Math.min(TRIAL.hasteMax, 1 + TRIAL.haste * T); m.shiny = true;
}
const trialSigils = (T, sov, first) => sov ? 30 + T * 10 : first ? 6 + T * 2 : 2;
// each world frame (main.js): old Guardians out of sight give way to this tier's, and the Sovereign rises when all four are down
function trialTick(game, w) {
  const pr = game.profile; if (!trialsOpen(pr) || !w.overworld || !w.guardians) return;
  const S = trialState(pr), p = w.player; if (!p) return;
  for (const G of w.guardians) if (G.m && !G.m.dead && !G.m.remove && G.m.trial !== S.tier && Math.abs(G.m.x - p.x) > 520) { G.m.remove = true; G.m = null; G.t = 1; }
  if (trialCount(S) < 4 || w.actors.some(a => a.trialSovereign && !a.dead)) return;
  const at = finalSpot(w); if (!at || Math.abs(p.x - at.x) > 700) return;
  const sp = ZONES[3].mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], m = makeMonster(sp, 9, at.x, at.y);
  Object.assign(m, { boss: true, trialSovereign: true, scale: STORY_FINAL.scale, heavy: true, home: { x: at.x, y: at.y } });
  giveKit(m, 'sovereign'); trialStats(m, S.tier, true); m.label = STORY_FINAL.name;
  w.actors.push(m);
  if (w._trialSeen !== S.tier) { w._trialSeen = S.tier; w.shake = Math.max(w.shake || 0, 8); w.flash = { t: 0, dur: 900, col: '#ffe9a8' }; game.toast(`THE SUN SOVEREIGN RISES AGAIN — Trial ${S.tier}`, '#ffd23f'); }
}
function trialKill(game, w, m) {
  const pr = game.profile, S = trialState(pr), T = m.trial;
  if (m.trialSovereign) {
    const sig = trialSigils(T, true);
    S.sigils += sig; pr.gold = (pr.gold || 0) + 10000 * T; game.gainExp(expNeed(pr.lv || 1) * 2);
    game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 9, pr.cls) });
    if (T === S.tier) { S.tier++; S.done = {}; }
    w.flash = { t: 0, dur: 1100, col: '#ffe9a8' };
    game.toast(`☀ TRIAL ${T} CLEARED — +${sig} Sun Sigils. The Guardians rise stronger: Trial ${S.tier}.`, '#ffd23f');
    game.save(); return;
  }
  const first = T === S.tier && !S.done[m.guardian], sig = trialSigils(T, false, first);
  S.sigils += sig; game.gainExp(Math.round(expNeed(pr.lv || 1) * (first ? 0.5 : 0.1)));
  if (first) {
    S.done[m.guardian] = true; pr.gold = (pr.gold || 0) + 2500 * T;
    const n = trialCount(S);
    game.toast(n < 4 ? `☀ Trial ${T}: ${n} of 4 Guardians down — +${sig} Sun Sigils` : `☀ All four have fallen — +${sig} Sun Sigils. The Sun Temple stirs…`, '#ffd23f');
  } else game.toast(`Guardian defeated again — +${sig} Sun Sigils`, '#ffe9a8');
  game.save();
}
// ---------------------------------------------------------------- the Sigil Exchange
const sunCard = () => Object.assign(rwCard(ZONES[3].mobs.filter(id => D.monsters[id]), 9), { sun: true });
const TRIAL_SHOP = [
  { id: 'cache', name: 'Sun Cache', how: '5,000 G and 10 coins', cost: 10, buy(game, pr) { pr.gold = (pr.gold || 0) + 5000; pr.coins = (pr.coins || 0) + 10; } },
  { id: 'gear', name: 'Sunforged Gear', how: 'A random SSS+ piece for your class', cost: 30, buy(game, pr) { game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 9, pr.cls) }); } },
  { id: 'card', name: 'Sunforged Card', how: 'SSS+, gold-rimmed, passive 25% stronger', cost: 50, buy(game) { game.pickup({ kind: 'card', item: sunCard() }); } },
  { id: 'title', name: 'Title: Sunbearer', how: 'A MYTHIC title, sold once', cost: 120, once: true, buy() {} },
];
const trialRow = i => ({ x: 322, y: 74 + i * 50, w: 298, h: 44 });
const trialBuyBtn = R => ({ x: R.x + R.w - 62, y: R.y + 10, w: 54, h: 24 });
const TRIAL_MAP_BTN = { x: VW - 122, y: 12, w: 110, h: 18 };   // on the journey map
function trialsMenu() { return { type: 'trials', t: 0, sel: 0 }; }
function trialBuy(game, I) {
  const pr = game.profile, S = trialState(pr), sold = I.once && S.bought[I.id];
  if (sold) { game.toast('You already own this', '#c9c1a8'); return; }
  if (S.sigils < I.cost) { game.toast(`${I.name} costs ${I.cost} Sun Sigils — you have ${S.sigils}`, '#ff8a8a'); return; }
  S.sigils -= I.cost; S.bought[I.id] = (S.bought[I.id] || 0) + 1; I.buy(game, pr);
  game.toast(`☀ ${I.name} bought`, '#ffd23f'); game.save();
}
function updateTrialsMenu(game, m, dt) {
  m.t += dt;
  if (hit('Escape', 'KeyT', 'KeyM')) { game.closeMenu(); return; }
  if (hit('ArrowUp', 'KeyW')) m.sel = (m.sel + TRIAL_SHOP.length - 1) % TRIAL_SHOP.length;
  if (hit('ArrowDown', 'KeyS')) m.sel = (m.sel + 1) % TRIAL_SHOP.length;
  if (hit('Enter')) trialBuy(game, TRIAL_SHOP[m.sel]);
  TRIAL_SHOP.forEach((I, i) => { if (clicked(...Object.values(trialBuyBtn(trialRow(i))))) { m.sel = i; trialBuy(game, I); } });
}
function drawTrialsMenu(game, m, now) {
  const pr = game.profile, S = trialState(pr), n = trialCount(S);
  ctx.fillStyle = 'rgba(6,4,12,0.92)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('TRIALS OF THE SUN', VW / 2, 22, 16, now);
  text('The Guardians rise again, stronger each time. Bring them down.', VW / 2, 38, '#c9b89a', 7);
  panel(20, 56, 288, 262);
  text(`TRIAL ${S.tier}`, 164, 72, '#ffd23f', 11);
  text(`Guardians ×${Math.round(Math.pow(TRIAL.hpStep, S.tier - 1) * 100) / 100} HP   ·   ×${Math.round(Math.pow(TRIAL.atkStep, S.tier - 1) * 100) / 100} attack`, 164, 86, '#9a917c', 7);
  GUARDIAN_KITS.forEach((k, z) => {
    const y = 106 + z * 30, done = S.done[z];   // (30 a row: the desert's guardian made five, and the Sovereign was written over it)
    text(done ? '✔' : '☠', 38, y, done ? '#8fffd0' : '#ff8a8a', 9);
    text(KITS[k].name, 52, y - 5, KITS[k].col, 8, 'left');
    text(`${ZONES[z].name} — ${z < 4 ? 'the seal bridge' : 'extra Sigils'}`, 52, y + 6, '#9a917c', 6.5, 'left');
    text(done ? `+2 Sigils again` : `+${trialSigils(S.tier, false, true)} Sigils`, 296, y, done ? '#9a917c' : '#ffe08a', 7, 'right');
  });
  const y = 106 + GUARDIAN_KITS.length * 30, open = n >= 4;
  text(open ? '☀' : '✖', 38, y, open ? '#ffd23f' : '#5a5468', 9);
  text('The Sun Sovereign', 52, y - 5, open ? '#ffd23f' : '#6a6478', 8, 'left');
  text(open ? 'Waiting in the Sun Temple' : `Rises when all four fall (${n}/4)`, 52, y + 6, '#9a917c', 6.5, 'left');
  text(`+${trialSigils(S.tier, true)} Sigils`, 296, y, open ? '#ffe08a' : '#6a6478', 7, 'right');
  text(`Trials cleared: ${S.tier - 1}`, 164, 296, '#c9b89a', 7.5);
  // the Exchange
  text('SIGIL EXCHANGE', 322, 62, '#ffe9a8', 8.5, 'left');
  text(`☀ ${S.sigils} Sun Sigils`, 620, 62, '#ffd23f', 8.5, 'right');
  TRIAL_SHOP.forEach((I, i) => {
    const R = trialRow(i), B = trialBuyBtn(R), sold = I.once && S.bought[I.id], can = !sold && S.sigils >= I.cost;
    panel(R.x, R.y, R.w, R.h, i === m.sel ? '#ffd23f' : '#6a5a3a');
    text(I.name, R.x + 8, R.y + 13, '#ffe9a8', 8, 'left');
    text(I.how, R.x + 8, R.y + 28, '#c9b89a', 6.5, 'left');
    ctx.fillStyle = can ? '#7a5a14' : '#342216'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    text(sold ? 'OWNED' : `☀ ${I.cost}`, B.x + B.w / 2, B.y + 12, can ? '#ffe9a8' : '#7a7488', 8);
  });
  text('↑ ↓ / Enter or click: buy   ·   T / Esc: close', VW / 2, VH - 12, '#9a917c', 7);
}
// a Sunforged card's gold rim, over its frame
function drawSunRim(x, y, w, h, ar) {
  let cw = w, ch = w * ar; if (ch > h) { ch = h; cw = h / ar; }
  const cx = x + (w - cw) / 2, cy = y + (h - ch) / 2;
  ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1, cw * 0.022); ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 4 * RES;
  rrect(ctx, cx + 0.5, cy + 0.5, cw - 1, ch - 1, Math.max(2, cw * 0.05)); ctx.stroke(); ctx.restore();
}

;
// ==== js/landmarks.js ====
'use strict';
// LANDMARKS: the set pieces that make each zone a place you remember, built from the game's own object art. Every zone
// has its own compositions, placed from the world seed a few areas apart along the road, so the same hero always finds
// them in the same spot:
//   Verdant Fields  Windmill Hill · the Great Oak · the Old Colonnade · a Hunters' Camp
//   Twilight Grove  Spirit Hollow · the Hollow Giant · the Sunken Cloister
//   Skyreach Isles    the Old Foundry · the Hall of Kings · the Titan Graveyard · a Dune Camp
//   Frozen Abyss    an Igloo Hamlet · the Crystal Garden · the Frozen Leviathan · the Ice Arches
// A piece only goes down on open ground with a walkable ring around it, so it can never close off a road.
// Walking up to one for the first time counts it as discovered (pr.landmarks), with a little EXP.
// Items: [bank, frame, x, y, ground?], x/y in tiles from the piece's top-left, at the sprite's bottom centre. No fire
// here, ever (FIRE_BANKS also refuses it).
const LANDMARKS = [
  [ { name: 'Windmill Hill', w: 18, h: 12, n: 2, items: [[58, 0, 4, 7.5], [296, 0, 14, 7.5], [58, 0, 9, 12], [59, 0, 2.5, 11.5], [59, 0, 15.5, 11.5], [42, 0, 9, 4]] },
    { name: 'The Great Oak', w: 18, h: 12, n: 2, items: [[46, 2, 9, 10], [55, 11, 2.5, 10], [55, 11, 15.5, 11], [60, 0, 3.5, 5], [60, 0, 14.5, 5]] },
    { name: 'The Old Colonnade', w: 16, h: 11, n: 2, items: [[68, 1, 2, 4.5], [68, 2, 6, 4.5], [68, 2, 10, 4.5], [68, 1, 14, 4.5], [68, 0, 2, 10], [68, 1, 6, 10], [68, 1, 10, 10], [68, 0, 14, 10], [75, 0, 8, 7.6]] },
    { name: "The Hunters' Camp", w: 16, h: 10, n: 1, items: [[5, 0, 5, 7], [5, 0, 12, 8.5], [59, 0, 3.5, 9.5], [42, 0, 13, 4]] } ],
  [ { name: 'Spirit Hollow', w: 18, h: 12, n: 2, items: [[201, 1, 4, 7], [201, 1, 14, 7], [201, 0, 9, 5], [201, 0, 3, 11], [201, 0, 15, 11], [201, 2, 9, 10], [60, 0, 6.5, 9.5], [60, 0, 11.5, 9.5]] },
    { name: 'The Hollow Giant', w: 18, h: 12, n: 2, items: [[46, 3, 9, 10], [46, 4, 3.5, 11], [55, 11, 15, 10], [248, 1, 14, 6]] },
    { name: 'The Sunken Cloister', w: 18, h: 12, n: 2, items: [[298, 0, 3, 5], [298, 0, 7, 5], [298, 0, 11, 5], [298, 0, 15, 5], [298, 0, 3, 11], [298, 0, 7, 11], [298, 0, 11, 11], [298, 0, 15, 11], [248, 0, 9, 9], [285, 0, 5, 8.5], [285, 0, 13, 8.5]] } ],
  [ { name: 'The Old Foundry', w: 18, h: 12, n: 2, items: [[272, 0, 4, 7], [272, 4, 13, 7.5], [272, 0, 5, 11.8], [273, 0, 9, 2.5], [293, 0, 11, 10.5], [293, 1, 13.5, 11]] },
    { name: 'The Hall of Kings', w: 18, h: 11, n: 2, items: [[33, 2, 2, 4.5], [33, 6, 5.5, 4.5], [33, 2, 9, 4.5], [33, 6, 12.5, 4.5], [33, 2, 16, 4.5], [33, 2, 2, 10], [33, 6, 5.5, 10], [33, 4, 9, 10], [33, 6, 12.5, 10], [33, 2, 16, 10]] },
    { name: 'The Titan Graveyard', w: 18, h: 11, n: 2, items: [[247, 1, 6, 6.5], [247, 0, 13, 10], [29, 0, 2, 10.5], [29, 1, 11, 4.5], [247, 4, 15.5, 4.5], [247, 5, 2.5, 4.5]] },
    { name: 'The Dune Camp', w: 16, h: 10, n: 1, items: [[47, 0, 8, 7, true], [47, 1, 3, 9, true], [5, 0, 5, 7], [5, 0, 12, 8], [246, 0, 14.5, 3.5], [29, 0, 2, 3.5]] } ],
  [ { name: 'The Igloo Hamlet', w: 18, h: 12, n: 2, items: [[41, 3, 6.5, 6.5], [41, 1, 14, 6], [41, 0, 3, 11], [41, 2, 14.5, 11], [42, 1, 9, 10.5], [40, 1, 1, 3.5], [40, 1, 17, 3]] },
    { name: 'The Crystal Garden', w: 18, h: 11, n: 2, items: [[264, 0, 4, 6], [264, 0, 9, 4.5], [264, 0, 14, 6], [264, 7, 3, 10], [264, 7, 15, 10], [254, 0, 9, 9.5], [264, 14, 6, 9], [264, 14, 12, 9]] },
    { name: 'The Frozen Leviathan', w: 16, h: 10, n: 1, items: [[262, 0, 8, 7], [264, 15, 2, 9], [264, 15, 14, 9], [264, 7, 8, 9.8], [50, 5, 2.5, 4], [50, 5, 13.5, 4]] },
    { name: 'The Ice Arches', w: 16, h: 9, n: 2, items: [[265, 0, 3, 5], [265, 1, 8, 5], [265, 2, 13, 5], [264, 7, 5.5, 8], [264, 7, 10.5, 8]] } ],
];
const LANDMARK_FOUND = { r: 130, exp: 0.1 };
const LM_RING = 1;   // walkable tiles kept clear all the way round a piece
const LM_CLEAR = new Set(['001', '002', '040', '043', '045', '050', '066']);   // trees, rocks and flowers make way for a set piece
// which tiles of an area can hold a piece, as a summed table so any rectangle is one lookup
// (2026-11-29, smoother start-up) the checks that depend only on the world seed (river, cliff ground, water, bridges, side-area
// paths, plateaus) are worked out ahead by lmStaticSteps, a row of tiles a step, which main.js's start-up runs a slice at a time
// with breaths for the loading screen (all of it ran inside the first makeOverworld: ~2 s). The two that look at the world being
// built (walkable ground, the decks) stay in landmarkTable, asked in the same order as before. Only made once the map art is
// ready (waterRef: cliffGround reads it), as it is when the first world is built; otherwise landmarkTable asks everything itself.
const LM_STEP_TILES = 32;
function* lmStaticSteps(R) {
  if (R._lm || R._lms || typeof waterRef !== 'function' || !waterRef()) return;
  const ML = regMap(R), W = R.w, H = R.h, river = new Uint8Array(W * H), rest = new Uint8Array(W * H);
  // (the map picture cliffGround reads: drawn a row of tiles a step, the way world.js's idle painter draws one (MAP_PRE), then read
  // once in a step of its own; cliffGround and mapBg take it from there exactly as if they had drawn it themselves)
  if ((R.tileset === 1 || R.tileset === 201) && typeof GROUND_PX === 'object' && !GROUND_PX[R.map]) {
    const key = R.map, M = MAPS[key];
    if (M && typeof MAP_BG === 'object' && !MAP_BG[key] && typeof renderMapBgSteps === 'function' && typeof MAP_PRE === 'object' && !MAP_PRE.has(M)) {
      // PHONE START-UP (2026-12-08): only a CPU map is drawn out step by step here (flush = soft). A graphics-card map is not: on the
      // user's phone each draw-out waited for the graphics card, ~375 waits a map, 32 of the 54 s before the title. Its row steps stay,
      // and cliffGround's one read below draws it out in a single wait. The same pixels either way.
      const noObjA = key !== 'arena2', soft = mapSoft(key), P = { gen: renderMapBgSteps(M, noObjA, soft, soft), noObjA, soft, c: null };
      MAP_PRE.set(M, P);
      let r = P.gen.next(); while (!r.done) { yield; r = P.gen.next(); }
      P.c = r.value;
    }
    cliffGround(R, R.ox * T + 8, R.oy * T + 8); yield;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tx = R.ox + x, ty = R.oy + y, px = tx * T + 8, py = ty * T + 8, i = y * W + x;
      river[i] = inRiverAt(px, py) ? 1 : 0;
      rest[i] = cliffGround(R, px, py) || waterTile(ML.tileset, (ML.ground[y * ML.w + x] & 0xff) - 1)
        || WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 3 && ty <= b.y + bridgeRows(b) + 2)
        || (R.subs || []).some(u => (u.path || []).some(([qx, qy]) => Math.abs(qx - tx) <= 2 && Math.abs(qy - ty) <= 2))
        || (typeof platNear === 'function' && platNear(tx, ty, 3)) ? 1 : 0;
      // (a step every LM_STEP_TILES tiles, so a slower phone still gets its frames)
      if ((x + 1) % LM_STEP_TILES === 0 || x === W - 1) yield;
    }
  }
  if (!R._lms) R._lms = { river, rest };
}
// (old: the ground as it was before zoneshapes.js cut the coasts, so that every random pick falls as it always did)
function landmarkTable(w, R, old = false) {
  if (old ? R._lm0 : R._lm) return old ? R._lm0 : R._lm;
  const ML = regMap(R), W = R.w, H = R.h, S = new Int32Array((W + 1) * (H + 1)), St = R._lms;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = R.ox + x, ty = R.oy + y, px = tx * T + 8, py = ty * T + 8, g = ty * WILDS.w + tx, was = old && ZSHAPE.old[g] !== ZSHAPE.now[g];
    const bad = was ? !ZSHAPE.old[g] : St ? !mapReach(w.map, px, py) || St.river[y * W + x] || onDeck(w, px, py) || St.rest[y * W + x]
      : !mapReach(w.map, px, py) || inRiverAt(px, py) || onDeck(w, px, py) || cliffGround(R, px, py) || waterTile(ML.tileset, (ML.ground[y * ML.w + x] & 0xff) - 1)
      || WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 3 && ty <= b.y + bridgeRows(b) + 2)
      || (R.subs || []).some(u => (u.path || []).some(([qx, qy]) => Math.abs(qx - tx) <= 2 && Math.abs(qy - ty) <= 2))
      || (typeof platNear === 'function' && platNear(tx, ty, 3));   // (clear of the plateaus and their stairs: plateaus.js)
    // (and off the road and out of its rooms, worldgen.js POCKETS: a room's piece is put in by sites.js)
    const bad2 = bad || genKeep(ML, x, y);
    S[(y + 1) * (W + 1) + x + 1] = (bad2 ? 1 : 0) + S[y * (W + 1) + x + 1] + S[(y + 1) * (W + 1) + x] - S[y * (W + 1) + x];
  }
  if (old) return (R._lm0 = S);
  if (!ML.sea || R._lm0) R._lms = null;
  return (R._lm = S);
}
// (2026-11-29, smoother start-up) LM_FIX: while a plan is searched (planLandmarks, sites.js planSites) nothing is added to or taken
// from the world, so each area's fixed things are listed once for the whole search, not again for every try (~0.5-0.9 s of the
// first makeOverworld). Outside a search it is null and every call lists them itself, as before.
let LM_FIX = null;
// a random top-left tile where piece L and its ring fit in area R, on open ground with nothing fixed in the way
function landmarkSpot(w, R, L, r) {
  const cut = regMap(R).sea && typeof ZSHAPE !== 'undefined' && ZSHAPE.old, S = landmarkTable(w, R, !!cut), W = R.w, M = LM_RING, a = L.w + M * 2 + 1, b = L.h + M * 2 + 1, spots = [];
  for (let y = 1; y + b < R.h - 1; y++) for (let x = 1; x + a < W - 1; x++)
    if (!(S[(y + b) * (W + 1) + x + a] - S[y * (W + 1) + x + a] - S[(y + b) * (W + 1) + x] + S[y * (W + 1) + x])) spots.push([x, y]);
  const fix0 = LM_FIX && LM_FIX.objs === w.objects && LM_FIX.n === w.objects.length ? LM_FIX.m.get(R) : null;
  const mine = cut && regMap(R).shapeNew, isNew = o => mine && mine.has([o.bank === undefined ? '' : +o.bank, o.fi, Math.round(o.x) - R.ox * T, Math.round(o.y) - R.oy * T].join());   // (nor are its new bushes in the way)
  const fixed = fix0 || [...(cut ? w.objects.filter(o => !o.box || !isNew(o)) : w.objects), ...(cut ? (regMap(R).shapeGone || []).map(o => makeMapObject([o[0], o[1], o[2] + R.ox * T, o[3] + R.oy * T])).filter(Boolean) : [])].filter(o => o.box && !LM_CLEAR.has(o.bank) && o.box.x < (R.ox + R.w) * T && o.box.x + o.box.w > R.ox * T);
  if (LM_FIX && !fix0) { if (LM_FIX.objs !== w.objects || LM_FIX.n !== w.objects.length) { LM_FIX.m.clear(); LM_FIX.objs = w.objects; LM_FIX.n = w.objects.length; } LM_FIX.m.set(R, fixed); }
  for (let t = 0; t < 40 && spots.length; t++) {
    const [x, y] = spots.splice(Math.floor(r() * spots.length), 1)[0], x0 = (R.ox + x) * T, y0 = (R.oy + y) * T, x1 = x0 + a * T, y1 = y0 + b * T;
    if (fixed.some(o => o.box.x < x1 && o.box.x + o.box.w > x0 && o.box.y < y1 && o.box.y + o.box.h > y0)) continue;
    if ((w.guardians || []).some(G => G.at && Math.abs(G.at.x - (x0 + x1) / 2) < 260)) continue;
    // (the coast or its wood is there now: the nearest clear ground instead, zoneshapes.js)
    if (cut) { const N = landmarkTable(w, R), ok = (x, y) => !(N[(y + b) * (W + 1) + x + a] - N[y * (W + 1) + x + a] - N[(y + b) * (W + 1) + x] + N[y * (W + 1) + x]); let best = null, bd = 1e9;
      if (!ok(x, y)) { for (let v = 1; v + b < R.h - 1; v++) for (let u = 1; u + a < W - 1; u++) { const d = Math.hypot(u - x, v - y); if (d >= bd || !ok(u, v)) continue; const p = (R.ox + u) * T, q = (R.oy + v) * T; if (fixed.some(o => o.box.x < p + a * T && o.box.x + o.box.w > p && o.box.y < q + b * T && o.box.y + o.box.h > q)) continue; bd = d; best = [u, v]; } if (!best) continue; const at = [R.ox + best[0] + M, R.oy + best[1] + M]; at.was = [R.ox + x + M, R.oy + y + M]; return at; } }
    return [R.ox + x + M, R.oy + y + M];
  }
  return null;
}
// the ground a piece takes (its own tiles and LM_RING round them), and whether an object makes way for it there
function lmRect(rx, ry, L) { const M = LM_RING; return [(rx - M) * T, (ry - M) * T, (rx + L.w + M + 1) * T, (ry + L.h + M + 1) * T]; }
const lmGone = (o, r) => !o.chest && o.x >= r[0] && o.x < r[2] && o.bottom >= r[1] && o.bottom < r[3] && (!o.box || LM_CLEAR.has(o.bank));
function landmarkPlace(w, R, rx, ry, L, z, site = false) {
  const r = lmRect(rx, ry, L);
  // (2026-11-29: the same objects make way, in one pass; the list is only copied when something does)
  { const A = w.objects; let out = null;
    for (let i = 0; i < A.length; i++) { const o = A[i], gone = lmGone(o, r); if (gone) { if (!out) out = A.slice(0, i); } else if (out) out.push(o); }
    if (out) w.objects = out; }
  landmarkAdd(w, R, rx, ry, L, z, site);
}
// (2026-12-03, lag report HF5FUT: the putting in, apart from the making way, so sites.js placeSites can clear the ground of all its
// pieces in one pass)
function landmarkAdd(w, R, rx, ry, L, z, site = false) {
  for (const it of L.items) {
    const S = z === 2 && SKY_SWAP[it[0]], bank = S ? S[0] : it[0], fi = S ? S[1] : it[1], [, , tx, ty, ground] = it;
    const f = objFrame(bank, fi); if (!f) continue;
    const o = makeMapObject([bank, fi, Math.round((rx + tx) * T - (f[4] + f[2] / 2)), Math.round((ry + ty) * T - (f[5] + f[3]))]); if (!o) continue;
    o.region = R; if (!site) o.landmark = L.name;
    if (ground) { o.ground = true; o.box = null; }
    else if (GIANT_TREE(o)) giantTreeBox(o);
    else if (!o.box && f[3] >= 20) { const bw = Math.min(f[2] * 0.72, 90), bh = Math.min(f[3] * 0.3, 28); o.box = { x: rx * T + tx * T - bw / 2, y: o.bottom - bh, w: bw, h: bh }; }
    w.objects.push(o);
  }
  if (!site) (w.landmarks = w.landmarks || []).push({ name: L.name, z, x: (rx + L.w / 2) * T, y: (ry + L.h / 2) * T, key: `${z}:${L.name}:${w.landmarks ? w.landmarks.filter(q => q.name === L.name).length : 0}` });
  w._grid = null;
}
// the search runs once per world seed (a return to town rebuilds the Wilds, the same pieces in the same spots)
function lmSearch(f) { LM_FIX = { objs: null, n: -1, m: new Map() }; try { return f(); } finally { LM_FIX = null; } }
const LM_PLAN = {};
function placeLandmarks(w) {
  const plan = LM_PLAN[WORLD_SEED] || (LM_PLAN[WORLD_SEED] = lmSearch(() => planLandmarks(w)));
  for (const [z, i, ri, rx, ry] of plan) landmarkPlace(w, REGIONS[ri], rx, ry, LANDMARKS[z][i], z);
}
function planLandmarks(w) {
  const r = seededRng((WORLD_SEED ^ 0x51ED) >>> 0), out = [];
  for (let z = 0; z < LANDMARKS.length; z++) {
    const regs = zoneAreas(z).slice(1, -1).filter(R => !isGoddessTown(R)); if (!regs.length) continue;
    const pieces = LANDMARKS[z].flatMap((L, i) => Array.from({ length: L.n }, () => i)), step = regs.length / pieces.length;
    const order = pieces.map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), taken = new Set();
    order.forEach((i, n) => {
      const first = Math.floor(n * step);   // spaced along the road: each looks in its own stretch of areas first, then on
      for (let k = 0; k < regs.length; k++) {
        const R = regs[(first + k) % regs.length]; if (taken.has(R)) continue;   // one to an area
        const at = landmarkSpot(w, R, LANDMARKS[z][i], r); if (!at) continue;
        taken.add(R); out.push([z, i, REGIONS.indexOf(R), at[0], at[1]]); break;
      }
    });
  }
  return out;
}
// each world frame (main.js): walking up to a landmark for the first time
function landmarkTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.landmarks || game.menu) return;
  wellTick(game, w);
  const seen = pr.landmarks || (pr.landmarks = {});
  for (const L of w.landmarks) {
    if (seen[L.key] || Math.abs(L.x - p.x) > LANDMARK_FOUND.r || Math.hypot(L.x - p.x, L.y - p.y) > LANDMARK_FOUND.r) continue;
    seen[L.key] = true; game.gainExp(Math.round(expNeed(pr.lv || 1) * LANDMARK_FOUND.exp));
    game.toast(`★ Discovered ${L.name} (${Object.keys(seen).length} of ${w.landmarks.length} landmarks)`, '#ffe9a8'); game.save();
  }
}

;
// ==== js/townlife.js ====
'use strict';
// TOWN LIFE: why you stop in a town. Every outpost has its people, who wander about, talk and hand out daily errands,
// and something you can only do there:
//   Mossbrook  the Old Angler's pond: FISHING, a Fish Book of twelve kinds
//   Duskhollow the Lantern Table: CARD DUELS, best of five, against five locals
//   Cloudhold the Master Smith: REFORGING your gear to +5, hammered by hand
//   Frostmere  the Ice Angler's hole: FISHING for twelve kinds of cold-water fish
// All of it earns that town's RENOWN (five levels, each paying gold and coins, the last a card), kept on the Town Crier's
// board. pr.town = { renown: { town: points }, fish: { id: { n, best } }, duels: { id: wins }, errand: { day, list } }.

const TL_RENOWN = [100, 250, 450, 700, 1000];
// each town's windows in its own colours: moss, dusk violet, ember, ice
const TOWN_FRAME = [{ top: '#eaffb8', bot: '#6aa84a', fill: '#141c14' }, { top: '#ecdcff', bot: '#8a6ad8', fill: '#2a1c12' }, { top: '#ffd8a0', bot: '#d8602a', fill: '#201210' }, { top: '#eafaff', bot: '#6ab8e8', fill: '#302014' }];
const tlState = pr => pr.town || (pr.town = { renown: {}, fish: {}, duels: {}, errand: null });
const tlLevel = (pr, i) => { const n = tlState(pr).renown[i] || 0; return TL_RENOWN.filter(v => n >= v).length; };
function tlGain(game, i, n) {
  const pr = game.profile, S = tlState(pr), before = tlLevel(pr, i);
  S.renown[i] = (S.renown[i] || 0) + n;
  for (let L = before + 1; L <= tlLevel(pr, i); L++) {
    const gold = 500 * (i + 1) * L, coins = 3 * L; pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + coins;
    if (L === TL_RENOWN.length) game.pickup({ kind: 'card', item: rwCard(ZONES[i].mobs.filter(id => D.monsters[id]), Math.min(9, ZONES[i].ranks[1] + 1)) });
    game.toast(`⌂ ${OUTPOST_TOWNS[i].name} Renown ${L}! +${gold} G · +${coins} coins${L === TL_RENOWN.length ? ' · and a rare card' : ''}`, '#ffd27a');
  }
}
// ---------------------------------------------------------------- the people
const TL_FOLK = [
  [ { npc: '102', name: 'Farmer Tilda', x: 14, y: 21, line: 'The mills have not stopped once since the seals started to crack. The wind is wrong.' },
    { npc: '115', name: 'Little Pip', x: 30, y: 22, line: 'I counted the windmill sails to a hundred. Then I lost count. Then I started again!' },
    { npc: '109', name: 'Washer Bree', x: 45, y: 21, line: 'Hang it out by dawn or the Fields will have it smelling of moss by noon.' },
    { npc: '106', name: 'Old Corvin', x: 57, y: 21, line: 'I hunted these Fields before you were born. Fish are harder. Fish think.' } ],
  [ { npc: '110', name: 'Lamplighter Ves', x: 16, y: 21, line: 'Every lamp here is lit by hand. Let one go out and the woods lean closer.' },
    { npc: '117', name: 'Sable the Bard', x: 31, y: 21, line: 'I have a song about the Unseen. Nobody ever stays to the end of it.' },
    { npc: '101', name: 'Herbalist Oona', x: 46, y: 21, line: 'The spirit trees hum at dusk. If you hum back, do not be surprised when they answer.' },
    { npc: '107', name: 'Grandfather Rook', x: 56, y: 21, line: 'Sit at the Lantern Table, hunter. Cards say more about you than steel does.' } ],
  [ { npc: '106', name: 'Foundrywoman Hale', x: 13, y: 21, line: 'Those engines were old when my family came here. We only keep them turning.' },
    { npc: '108', name: 'Ash Trader Dov', x: 30, y: 21, line: 'Everything here is sold with a thumbprint of soot on it. That is how you know it is real.' },
    { npc: '118', name: 'Kiln-Keeper Ira', x: 44, y: 21, line: 'The kings on those pillars never blink. I checked. I check every night.' },
    { npc: '121', name: 'Young Bram', x: 54, y: 21, line: 'The Master says I can hold the hammer once I stop flinching at sparks.' } ],
  [ { npc: '103', name: 'Hearth-Warden Sif', x: 22, y: 21, line: 'The last fire at the end of the world, and it is a very small one. We guard it well.' },
    { npc: '113', name: 'Icewright Olen', x: 38, y: 21, line: 'Good snow packs tight. Good igloos outlast the people who built them.' },
    { npc: '109', name: 'Auntie Ragna', x: 47, y: 21, line: 'Eat. You look like the wind has had you for a week.' },
    { npc: '115', name: 'Tam Two-Mittens', x: 58, y: 21, line: 'I lost a mitten in the crystal garden. It is still there. It is purple now.' } ],
];
const TL_JOBS = [['a basket of bread', 'the road gossip'], ['a letter sealed in wax', 'a borrowed kettle'], ['some news from the Wilds', 'a jar of honey'], ['a mended cloak', 'an old debt, paid at last']];
const TL_SPOT = [
  [{ tl: 'fish', npc: '106', name: 'Old Angler', x: 40, y: 21.4 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 26, y: 21.2 }],
  [{ tl: 'duel', npc: '113', name: 'Lantern Keeper', x: 38, y: 21.8 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 42, y: 21.8 }],
  [{ tl: 'forge', npc: '104', name: 'Master Smith', x: 12, y: 21.2 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 37, y: 21.8 }],
  [{ tl: 'fish', npc: '106', name: 'Ice Angler', x: 28, y: 9.8 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 33, y: 21.8 }],
];
function townLifeSpawn(w) {
  for (const O of OUTPOSTS) {
    const L = outpostLayout(O.i);
    const put = (P, still, extra) => {
      if (!D.npcs[P.npc]) return;
      // an original-map town (worldgen.js ORIG_TOWNS) is a different shape: the spots, made for the long generated strip, are
      // spread across its width onto its road; the angler goes to its water
      if (L.orig) P = extra && extra.tl === 'fish' && L.angler ? { ...P, x: L.angler[0], y: L.angler[1] } : { ...P, x: 2 + P.x * (L.W - 4) / 70, y: P.y + (L.road[0] - 15) }; const at = findOpen(w, O.x0 + P.x * T + 8, O.R.oy * T + P.y * T + 8), a = baseActor('npc', 2, at.x, at.y);
      Object.assign(a, { npc: P.npc, label: P.name, role: 'tl', town: O.i, h: 26, home: { x: at.x, y: at.y }, ai: { t: rand(0, 3000), still, roam: !still, nightOff: 'favour' in (extra || {}) } }, extra); w.actors.push(a);
    };
    (TL_SPOT[O.i] || []).forEach(P => put(P, true, { tl: P.tl }));
    (TL_FOLK[O.i] || []).forEach(P => put(P, false, { tl: 'folk', line: P.line }));
    folkToday(FOLK.outposts[O.i], OUTPOST_OUT, F => F[2], O.i + 1).forEach(([npc, name, x, y, line, still]) => put({ npc, name, x, y }, !!still, { tl: 'folk', line, favour: !line.includes('(') }));   // the rest of the town (folk.js)
  }
}
// today's errands: in each town, three people each have something for a neighbour
function tlErrands(pr) {
  const S = tlState(pr), today = dayNo();
  if (!S.errand || S.errand.day !== today) {
    const r = rng(today * 31 + 5);
    S.errand = { day: today, list: TL_FOLK.map((F, i) => [0, 1, 2].map(k => { const a = (k + today) % F.length, b = (a + 1 + Math.floor(r() * (F.length - 1))) % F.length; return { from: F[a].name, to: F[b].name, what: TL_JOBS[(k + today + i) % TL_JOBS.length][Math.floor(r() * 2)], state: 0 }; })) };
  }
  return S.errand.list;
}
function townLifeTalk(game, w, a) {
  if (a.role !== 'tl') return false;
  const pr = game.profile, i = a.town;
  if (a.tl === 'fish') { game.openDialog(a.label, i === 0 ? 'Quiet water, good company. Rod is yours if you want it.' : FISH_SET[i] === 2 ? 'Best water in a hundred miles of sand. The fish think so too. Sit, cast, take your time.' : 'The ice is thin here. Whatever is under it is hungry.', null); game.menu.onDone = () => game.openMenu(fishMenu(i)); return true; }
  if (a.tl === 'forge') { game.openDialog(a.label, 'Bring me what you wear. Three clean strokes and it comes back better. Miss, and you only pay for my time.', null); game.menu.onDone = () => game.openMenu(forgeMenu()); return true; }
  if (a.tl === 'duel') { game.openDialog(a.label, 'Five sit at this table. Beat them with what you carry. First to three rounds.', null); game.menu.onDone = () => game.openMenu(duelBoard()); return true; }
  if (a.tl === 'crier') { game.openMenu(crierMenu(i)); return true; }
  if (wellTalk(game, a) || sqTalk(game, a)) return true;   // the quests' people (wellquest.js, sidequests.js)
  const list = tlErrands(pr)[i], going = list.find(e => e.state === 1);
  if (going && going.to === a.label) {
    going.state = 2; const gold = 150 * (i + 1); pr.gold = (pr.gold || 0) + gold; tlGain(game, i, 40); game.gainExp(Math.round(expNeed(pr.lv || 1) * 0.08));
    game.openDialog(a.label, `Oh, ${going.what}, from ${going.from}? Thank you. Here, for your trouble.`, null); game.toast(`Errand done: +${gold} G · +40 Renown`, '#ffd27a'); game.save(); return true;
  }
  const mine = !going && list.find(e => e.state === 0 && e.from === a.label);
  if (mine) { mine.state = 1; game.openDialog(a.label, `Would you take ${mine.what} over to ${mine.to}? They are about town somewhere.`, null); game.toast(`Errand: find ${mine.to}`, '#ffe9a8'); game.save(); return true; }
  game.openDialog(a.label, (typeof lookCompliment === 'function' && lookCompliment(game, a)) || a.line, null); return true;   // (a new look gets noticed: lookchat.js)
}
function crierMenu(town) { return { type: 'tlcrier', town, cur: 0, scroll: 0 }; }
function crierRows(game, m) {
  const pr = game.profile, i = m.town, S = tlState(pr), L = tlLevel(pr, i), jobs = tlErrands(pr)[i], fishN = Object.keys(S.fish).length;
  const Q = SIDE_QUESTS.find(q => q.town === i), st = Q && sqStep(pr, Q), rows = [
    { name: `Renown ${L} of ${TL_RENOWN.length}`, sub: ' ', right: `${S.renown[i] || 0}`, rightCol: '#ffd27a', col: '#ffd27a' },
    ...jobs.map(e => ({ name: e.state === 2 ? `✔ ${e.from} to ${e.to}` : `Errand: ${e.from} to ${e.to}`, sub: e.state === 2 ? 'Done, with thanks' : e.state === 1 ? `Take ${e.what} to ${e.to}` : `Talk to ${e.from}`, right: e.state === 2 ? '' : '+40', dim: e.state === 2 })),
  ];
  const Fv = pr.favours && pr.favours.day === dayNo() ? pr.favours : null; if (Fv) for (const who in Fv.who) if (Fv.who[who] === 1) rows.push({ name: `Favour: ${(Fv.ask || {})[who] || 'something small'}`, sub: `For ${who}`, right: '' });
  if (Q) rows.push({ name: `Side quest: ${Q.name}`, sub: sqDone(pr, Q.id) ? 'Finished' : st ? st.hint : `${Q.giver} is looking for help (level ${Q.lv})`, right: sqDone(pr, Q.id) ? '✔' : '', dim: sqDone(pr, Q.id), col: '#8fd8ff' });
  rows.push({ name: 'Fish Book', sub: 'Every water you have fished', right: `${fishN}/${FISH.flat().length}` }, { name: 'Lantern Table', sub: 'Duskhollow card duels', right: `${Object.keys(S.duels).length}/${DUELISTS.length}` });
  return rows;
}
function updateCrier(game, m) { const rows = crierRows(game, m), nav = panelNav(m, rows.length, 0); if (nav.back || nav.ok) game.closeMenu(); }
function drawCrier(game, m, now) {
  const pr = game.profile, S = tlState(pr), L = tlLevel(pr, m.town), n = S.renown[m.town] || 0, a = L ? TL_RENOWN[L - 1] : 0, b = TL_RENOWN[L] || a, k = b > a ? (n - a) / (b - a) : 1;
  panelMenu(m, { title: `${OUTPOST_TOWNS[m.town].name.toUpperCase()} NOTICE BOARD`, rows: crierRows(game, m), gold: pr.gold || 0, keys: 'Enter / Esc: close', frame: TOWN_FRAME[m.town] }, now);
  const x = PM.lx + 13, y = pmRowY(0) + 22 - (m.scroll || 0) * 1e4, w = 190;   // the Renown bar, in its row, with a pip for each level
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x, y, w, 3, 1); ctx.fill(); ctx.fillStyle = '#ffd27a'; rrect(ctx, x, y, Math.max(2, w * k), 3, 1); ctx.fill();
  for (let i = 0; i < TL_RENOWN.length; i++) { ctx.fillStyle = i < L ? '#ffd23f' : 'rgba(255,255,255,0.2)'; ctx.fillRect(x + w + 8 + i * 7, y - 1, 4, 4); }
}

// ---------------------------------------------------------------- fishing
// Cast, wait, strike on the bite, then hold to keep your catch bar over the fish until the meter fills.
const FISH = [
  [ ['Pond Minnow', 0, 12], ['Mossy Carp', 0, 25], ['Bluegill', 0, 22], ['Reed Pike', 1, 60], ['Windmill Trout', 1, 70], ['Copper Bream', 1, 80], ['Old Boot', 0, 1], ['Moonback Perch', 2, 180], ['Silver Eel', 2, 220], ['Lily King', 3, 500], ['Golden Koi', 3, 700], ['The Old One', 4, 2000] ],
  [ ['Frost Smelt', 0, 60], ['Ice Dace', 0, 70], ['Pale Cod', 0, 80], ['Glass Herring', 1, 220], ['Snowfin', 1, 260], ['Bluefrost Char', 1, 300], ['Frozen Mitten', 0, 1], ['Crystal Sturgeon', 2, 700], ['Abyss Lamprey', 2, 800], ['Aurora Salmon', 3, 1800], ['Glacier Pike', 3, 2200], ['The Deep Sleeper', 4, 6000] ],
  [ ['Date Minnow', 0, 90], ['Sand Carp', 0, 100], ['Palm Gudgeon', 0, 110], ['Dune Barb', 1, 300], ['Mirage Tetra', 1, 340], ['Copper Catfish', 1, 380], ['Lost Sandal', 0, 1], ['Scarab Perch', 2, 900], ['Sand Eel', 2, 1000], ['Sunfish', 3, 2400], ['Oasis Pharaoh', 3, 2800], ['The Well-Singer', 4, 8000] ],   // (Mirage Springs' pond)
].map((L, t) => L.map(([name, rar, gold], k) => ({ id: `${t}.${k}`, name, rar, gold })));
const FISH_RAR = { chance: [50, 28, 14, 6, 2], col: ['#e8e2cf', '#8fffd0', '#6ac8ff', '#c88aff', '#ffd23f'], name: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'], speed: [0.8, 1.1, 1.5, 1.9, 2.5], zone: [64, 56, 48, 42, 34] };
const FISH_SET = { 0: 0, 4: 2 };   // which fish each town's water holds: Mossbrook the pond's, Mirage Springs the oasis's, the rest the ice's
function fishMenu(town) { return { type: 'tlfish', town, set: FISH_SET[town] ?? 1, st: 'wait', t: 0, wait: rand(2000, 6000) }; }
function lakeFish() { const m = fishMenu(0); m.town = null; return m; }   // Hearthvale's lake: Mossbrook's fish, without the Renown
function rollFish(set) {
  let roll = Math.random() * 100, rar = 0; for (const c of FISH_RAR.chance) { if (roll < c) break; roll -= c; rar++; }
  rar = Math.min(rar, 4); return pick(FISH[set].filter(f => f.rar === rar));
}
function updateFish(game, m, dt) {
  m.t += dt; const act = hit('Space', 'Enter', 'KeyJ') || mouse.click, H = 150;
  if (hit('Escape')) { game.closeMenu(); return; }
  if (hit('KeyB') && m.st !== 'reel') { game.closeMenu(); game.openMenu(fishBook(m)); return; }
  if (m.st === 'wait') { if (m.t > m.wait) { m.st = 'bite'; m.t = 0; if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup(); } else if (act) { m.st = 'early'; m.t = 0; } }
  else if (m.st === 'early') { if (m.t > 900) Object.assign(m, { st: 'wait', t: 0, wait: rand(2000, 6000) }); }
  else if (m.st === 'bite') {
    if (act) { const f = rollFish(m.set); Object.assign(m, { st: 'reel', t: 0, fish: f, fy: H / 2, fv: 0, fgo: H / 2, bar: H / 2, bv: 0, meter: 0.3 }); }
    else if (m.t > 900) Object.assign(m, { st: 'miss', t: 0 });
  } else if (m.st === 'reel') {
    const k = dt / 16, sp = FISH_RAR.speed[m.fish.rar], zone = FISH_RAR.zone[m.fish.rar];
    if (Math.random() < 0.02 * sp * k) m.fgo = rand(6, H - 6);
    m.fv += (m.fgo - m.fy) * 0.002 * sp * k; m.fv *= 0.94; m.fy = clamp(m.fy + m.fv * k, 4, H - 4);
    m.bv += (isDown('Space', 'Enter', 'KeyJ') || mouse.down ? -0.34 : 0.26) * k; m.bv *= 0.96; m.bar += m.bv * k;
    if (m.bar < zone / 2) { m.bar = zone / 2; m.bv = 0; } if (m.bar > H - zone / 2) { m.bar = H - zone / 2; m.bv = 0; }
    m.meter += (Math.abs(m.fy - m.bar) < zone / 2 ? 0.00012 : -0.0001 * (1 + m.fish.rar * 0.25)) * dt;
    if (m.meter >= 1) catchFish(game, m);
    else if (m.meter <= 0) Object.assign(m, { st: 'miss', t: 0 });
  } else if ((m.st === 'done' || m.st === 'miss') && m.t > 350 && act) Object.assign(m, { st: 'wait', t: 0, wait: rand(2000, 6000), fish: null });
}
function catchFish(game, m) {
  const pr = game.profile, S = tlState(pr), f = m.fish, size = Math.round(rand(10, 30) * (1 + f.rar * 0.6)) , rec = S.fish[f.id], first = !rec;
  S.fish[f.id] = { n: (rec ? rec.n : 0) + 1, best: Math.max(rec ? rec.best : 0, size) };
  const gold = f.gold * (first ? 3 : 1); pr.gold = (pr.gold || 0) + gold; if (m.town != null) tlGain(game, m.town, 4 + f.rar * 4 + (first ? 15 : 0));   // (Hearthvale's lake has no Renown)
  const got = FISH_JUNK[f.id] ? null : f.rar < 2 ? ['fish', 1] : ['prizefish', f.rar > 3 ? 3 : 1]; if (got) { addItem(pr, got[0], got[1]); game.toast(`Caught ${f.name}: +${got[1]} ${ITEMS[got[0]].name}`, '#9fd8ff'); }   // (cook it at a campfire)
  const water = craftFish(pr, f.rar); if (water) game.toast(`The net also brought up ${matName(water)}`, '#9fd8ff');
  Object.assign(m, { st: 'done', t: 0, size, first, gold, got }); game.save();
}
// the scene: a window onto the water with the bobber on it, dusk-blue pond or pale ice, ripples spreading from the float
const FISH_SCENE = [['#7ad0e8', '#2a7ab0', '#123a68'], ['#c8e8f8', '#6aa8d8', '#23487a']];
// the fish themselves: 'Critters of Yonder - Gone Fishing' by Ajiyuu, one 16x16 cell per fish in FISH's order
// (assets/fish_sheet.png). The two bits of junk are the game's own boot and glove icons.
const FISH_SHEET = 'assets/fish_sheet.png', FISH_JUNK = { '0.6': ITEM2_BASE + 568, '1.6': ITEM2_BASE + 480, '2.6': ITEM2_BASE + 568 };
// the oasis fish have no cells of their own: each is one of the sheet's fish in warm desert colours ([row, cell, colour filter])
const FISH_ART = {
  '2.0': [0, 0, 'sepia(0.6) saturate(1.6) hue-rotate(-10deg)'], '2.1': [0, 1, 'sepia(0.35) saturate(1.3) hue-rotate(-8deg)'], '2.2': [1, 1, 'hue-rotate(170deg) saturate(1.2)'],
  '2.3': [0, 3, 'sepia(0.4) saturate(1.5) brightness(1.1)'], '2.4': [1, 3, 'hue-rotate(150deg) saturate(1.6)'], '2.5': [1, 2, 'sepia(0.5) saturate(1.8) hue-rotate(-15deg)'],
  '2.7': [0, 2, 'hue-rotate(35deg) saturate(1.3)'], '2.8': [0, 8, 'sepia(0.7) saturate(1.4) brightness(1.15)'], '2.9': [0, 10, 'hue-rotate(25deg) saturate(1.4) brightness(1.1)'],
  '2.10': [1, 11, 'sepia(0.3) saturate(1.6) brightness(1.15)'], '2.11': [1, 9, 'hue-rotate(40deg) saturate(1.5) brightness(1.2)'],
};
function drawFishIcon(f, x, y, size, opt = {}) {
  const [set, k] = f.id.split('.').map(Number), im = img(FISH_SHEET); ctx.save(); ctx.imageSmoothingEnabled = false;
  const A = FISH_ART[f.id];
  if (opt.hidden) ctx.filter = 'brightness(0) opacity(0.6)'; else if (A) ctx.filter = A[2];
  if (FISH_JUNK[f.id]) iconCentered('items', FISH_JUNK[f.id], x, y, size);
  else if (im && im.complete && im.naturalWidth) ctx.drawImage(im, (A ? A[1] : k) * 16, (A ? A[0] : set) * 16, 16, 16, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  ctx.restore();
}
// the scene's colours: a summer pond at Mossbrook (and Hearthvale's lake), a frozen hole at Frostmere
const FISH_LOOK = [
  { sky: ['#8acff0', '#d4f0ec'], hill: '#6aa860', tree: '#2f6a3a', tree2: '#3f844a', water: ['#6cc0dc', '#4aa0cc', '#2f80bc', '#22669e', '#184e84', '#123e6c'], band: 'rgba(200,240,255,0.55)', pad: ['#2f8a3e', '#5ab84e', '#1e5a2a'], flower: ['#ffb0d0', '#ffe08a'], reed: ['#5a7a2e', '#8aa040'], head: '#7a4a24', wood: ['#5a3a20', '#3e2614', '#7a5230'] },
  { sky: ['#cfe6f6', '#f2faff'], hill: '#eef6fb', tree: '#7ea4bc', tree2: '#a8c4d6', water: ['#9ad4ee', '#78bce4', '#5aa2d4', '#4284be', '#2e68a2', '#22507e'], band: 'rgba(240,252,255,0.6)', pad: ['#e8f6ff', '#ffffff', '#9ac4e0'], flower: null, reed: ['#8a9ca8', '#b8c8d2'], head: '#6a5a50', wood: ['#5a4634', '#3e3024', '#7a6450'] },
  { sky: ['#f6c070', '#fff0c8'], hill: '#e8b868', tree: '#3e7a34', tree2: '#5a9a3e', palm: '#7a5a34', water: ['#7ad8d0', '#52c0c0', '#34a0ac', '#26849a', '#1c6880', '#16526a'], band: 'rgba(230,255,240,0.5)', pad: ['#4a9a40', '#7ac85a', '#2a6a2a'], flower: ['#ffffff', '#ffd27a'], reed: ['#a08440', '#c8a85a'], head: '#8a6a30', wood: ['#7a5430', '#56381e', '#9a7040'] },   // Mirage Springs: a hot sky, sand dunes, palms, a teal pool with white lotus
];
const FISH_FRAME = [['#fff0b0', '#c08a30'], ['#eafaff', '#6ab8e8'], ['#fff4c8', '#e0a040']], FISH_TITLE = ['POND FISHING', 'ICE FISHING', 'OASIS FISHING'];
// a round red-and-white bobber, outlined, with a little stick on top (x, y = where it sits on the water)
function drawBobber(x, y, sunk) {
  const px = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, w, h); };
  px(0, -11, 1, 3, '#2a1a10');   // the stick
  px(-2, -8, 5, 1, '#2a1a10'); px(-3, -7, 7, 1, '#2a1a10'); px(-3, -7, 1, 7, '#2a1a10'); px(3, -7, 1, 7, '#2a1a10');
  px(-2, -7, 5, 3, '#e83a3a'); px(-2, -7, 2, 1, '#ff9a8a'); px(-2, -4, 5, 1, '#b82222');   // red cap, a highlight, its shade
  if (!sunk) { px(-2, -3, 5, 3, '#f4f0e8'); px(1, -2, 1, 2, '#c8c0b4'); px(-2, 0, 5, 1, '#2a1a10'); }   // the white belly (under water when it dips)
}
function drawFish(game, m, now) {
  const W = 400, H = 250, x0 = VW / 2 - W / 2, y0 = VH / 2 - H / 2, wx = x0 + 18, wy = y0 + 40, ww = W - 36 - (m.st === 'reel' ? 58 : 0), wh = 128, L = FISH_LOOK[m.set], cx = Math.round(wx + ww / 2), cy = wy + 70;
  const [T1, T2] = FISH_FRAME[m.set];   // the frame's colour: gold for Mossbrook, ice for Frostmere, warm sand for Mirage Springs
  ctx.fillStyle = 'rgba(18,12,8,0.6)'; ctx.fillRect(0, 0, VW, VH); kFrame(x0, y0, W, H, { top: T1, bot: T2, fill: L.wood[1] });
  // inside the frame: warm wooden planks, and a lantern at each top corner
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 6, y0 + 6, W - 12, H - 12); ctx.clip();
  for (let y = y0 + 6, i = 0; y < y0 + H; y += 12, i++) { ctx.fillStyle = i % 2 ? L.wood[0] : L.wood[1]; ctx.fillRect(x0, y, W, 12); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0, y + 11, W, 1); ctx.fillStyle = 'rgba(255,220,170,0.08)'; ctx.fillRect(x0, y, W, 1);
    for (let k = 0; k < 6; k++) { const gx = x0 + ((i * 53 + k * 71) % W); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(gx, y + 4 + (k % 3) * 2, 10 + (k % 4) * 6, 1); } }
  ctx.restore();
  for (const lx of [x0 + 24, x0 + W - 24]) {   // lanterns
    const fl = 0.85 + 0.15 * Math.sin(now / 160 + lx), ly = y0 + 22;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(lx, ly, 1, lx, ly, 40); gl.addColorStop(0, `rgba(255,190,90,${0.35 * fl})`); gl.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gl; ctx.fillRect(lx - 40, ly - 40, 80, 80); ctx.restore();
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(lx - 4, ly - 6, 9, 12); ctx.fillStyle = `rgba(255,${Math.round(200 * fl)},110,1)`; ctx.fillRect(lx - 3, ly - 4, 7, 8); ctx.fillStyle = '#fff4c8'; ctx.fillRect(lx - 1, ly - 2, 3, 4); ctx.fillStyle = '#2a1a10'; ctx.fillRect(lx - 2, ly - 8, 5, 2); ctx.fillRect(lx, ly - 11, 1, 3);
  }
  goldText(FISH_TITLE[m.set], VW / 2, y0 + 20, 13, { glow: 'rgba(255,200,80,0.5)' }); kDivider(VW / 2, y0 + 20, 62, T1, T2);
  // ---- the pond, in pixels
  ctx.save(); ctx.beginPath(); rrect(ctx, wx, wy, ww, wh, 6); ctx.clip(); ctx.imageSmoothingEnabled = false;
  const sky = ctx.createLinearGradient(0, wy, 0, wy + 24); sky.addColorStop(0, L.sky[0]); sky.addColorStop(1, L.sky[1]); ctx.fillStyle = sky; ctx.fillRect(wx, wy, ww, 24);
  const bank = wy + 22;   // the far bank: low hills and a row of round trees
  for (let x = 0; x < ww; x += 2) { const hy = Math.round(5 + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9 + 1)); ctx.fillStyle = L.hill; ctx.fillRect(wx + x, bank - hy, 2, hy + 2); }
  if (L.palm) for (let k = 0; k < Math.ceil(ww / 30); k++) {   // the oasis: palms on the far bank, a trunk leaning a little and a crown of fronds
    const tx = wx + k * 30 + ((k * 11) % 13), h = 12 + (k % 3) * 3, lean = (k % 2 ? 1 : -1), top = bank - 2 - h;
    ctx.fillStyle = L.palm; for (let j = 0; j < h; j++) ctx.fillRect(tx + Math.round(lean * j * j / (h * 4)), bank - 2 - j, 2, 1);
    const cx2 = tx + Math.round(lean * h / 4) + 1; ctx.fillStyle = k % 2 ? L.tree : L.tree2;
    for (const [dx, dy] of [[-6, 2], [-4, 0], [-2, -1], [0, -2], [2, -1], [4, 0], [6, 2], [-5, 3], [5, 3]]) ctx.fillRect(cx2 + dx - 1, top + dy, 3, 2);
  } else
  for (let k = 0; k < Math.ceil(ww / 18); k++) { const tx = wx + k * 18 + ((k * 7) % 9), r = 5 + (k % 3); ctx.fillStyle = k % 2 ? L.tree : L.tree2; ctx.beginPath(); ctx.arc(tx, bank - 3, r, Math.PI, 0); ctx.fill(); ctx.fillRect(tx - r, bank - 3, r * 2, 3); }
  const top = bank + 1, deep = wy + wh;   // the water: six bands, dithered where they meet
  for (let y = top; y < deep; y++) { const t = (y - top) / (deep - top) * (L.water.length - 1), i = Math.floor(t), f = t - i; for (let x = 0; x < ww; x += 2) { const pick = f > 0.5 && ((x + y) % 4 === 0 || f > 0.8) ? i + 1 : i; ctx.fillStyle = L.water[Math.min(L.water.length - 1, pick)]; ctx.fillRect(wx + x, y, 2, 1); } }
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(wx, top, ww, 1);   // the far bank's bright waterline
  for (let i = 0; i < 16; i++) { const ly = top + 6 + ((i * 37) % (deep - top - 10)), len = 6 + (i % 4) * 5, x = wx + ((i * 61 + now / (60 + (i % 3) * 30)) % (ww + len)) - len; ctx.fillStyle = L.band; ctx.fillRect(Math.round(x), ly, len, 1); if (i % 3 === 0) ctx.fillRect(Math.round(x) + 2, ly + 1, len - 4, 1); }   // drifting shimmer
  for (let i = 0; i < 7; i++) { const tw = (Math.sin(now / 260 + i * 2.3) + 1) / 2; if (tw < 0.7) continue; ctx.fillStyle = '#ffffff'; ctx.fillRect(wx + ((i * 89) % ww), top + 4 + ((i * 29) % 40), 1, 1); }   // sparkles
  for (let i = 0; i < 2; i++) { const t = now / (7000 + i * 2600) + i * 0.5, fx = wx + ((t % 1) * (ww + 40)) - 20, fy = top + 40 + i * 26 + Math.sin(now / 900 + i) * 4; ctx.fillStyle = 'rgba(52,34,22,0.28)'; ctx.beginPath(); ctx.ellipse(fx, fy, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(Math.round(fx) - 10, Math.round(fy) - 1, 3, 2); }   // fish shadows gliding by
  for (const [lx, ly, r, fl] of [[0.16, 0.42, 7, 1], [0.27, 0.62, 5, 0], [0.78, 0.36, 6, 0], [0.86, 0.58, 8, 1]]) {   // lily pads (ice floes at Frostmere)
    const X = Math.round(wx + ww * lx), Y = Math.round(wy + wh * ly + Math.sin(now / 1400 + lx * 9)), R = r;
    ctx.fillStyle = L.pad[2]; ctx.beginPath(); ctx.ellipse(X, Y + 1, R, R * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.pad[0]; ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.pad[1]; ctx.fillRect(X - Math.round(R * 0.6), Y - 1, Math.round(R * 0.7), 1);
    if (L.flower) { ctx.fillStyle = L.water[2]; ctx.fillRect(X + 1, Y - 2, Math.round(R * 0.7), 2); if (fl) { ctx.fillStyle = L.flower[0]; ctx.fillRect(X - 2, Y - 4, 4, 3); ctx.fillRect(X - 1, Y - 5, 2, 1); ctx.fillStyle = L.flower[1]; ctx.fillRect(X - 1, Y - 3, 2, 1); } }
  }
  const bite = m.st === 'bite', bob = bite ? Math.round(Math.sin(now / 35) * 2 + 2) : Math.round(Math.sin(now / 420) * 1);
  for (let i = 0; i < 3; i++) { const q = ((now / (bite ? 420 : 1600)) + i / 3) % 1, rx = 6 + q * 30; ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - q)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx + 0.5, cy + 1.5, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.stroke(); }   // ripples round the float
  // the rod over the dock, bottom right, and the line sagging out to the float
  const rbx = wx + ww - 10, rby = wy + wh - 5, rtx = wx + ww - 44, rty = wy + wh - 40;   // the rod: its butt on the dock's corner, its tip out over the water (where the line starts)
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(rtx, rty); ctx.quadraticCurveTo((rtx + cx) / 2, Math.max(rty, cy) + 8, cx, cy - 10 + bob); ctx.stroke();
  drawBobber(cx, cy + bob, bite && Math.sin(now / 35) > 0);
  if (bite) for (let i = 0; i < 5; i++) { const q = ((now / 300) + i / 5) % 1, a = i * 1.3; ctx.fillStyle = `rgba(255,255,255,${1 - q})`; ctx.fillRect(Math.round(cx + Math.cos(a) * (3 + q * 8)), Math.round(cy - 2 - Math.sin(q * Math.PI) * 7), 1, 1); }   // splash
  if (m.st === 'reel') { ctx.globalAlpha = 0.6; drawFishIcon(m.fish, cx + Math.sin(now / 240) * 24, cy + 24 + Math.cos(now / 310) * 6, 32, { hidden: true }); ctx.globalAlpha = 1; }   // its shadow under the water
  for (let k = 0; k < 7; k++) {   // cattails in the near corner, swaying
    const bx = wx + 4 + k * 5 + (k % 2) * 2, h = 18 + (k * 7) % 14, sw = Math.round(Math.sin(now / 900 + k) * 1.5);
    ctx.fillStyle = k % 2 ? L.reed[0] : L.reed[1]; ctx.fillRect(bx, deep - h, 1, h); ctx.fillRect(bx + sw, deep - h - 3, 1, 4);
    if (k % 2 === 0) { ctx.fillStyle = L.head; ctx.fillRect(bx - 1 + sw, deep - h - 9, 3, 6); ctx.fillRect(bx + sw, deep - h - 11, 1, 2); }
  }
  ctx.fillStyle = L.wood[2]; ctx.fillRect(wx + ww - 70, deep - 9, 70, 9); ctx.fillStyle = L.wood[0]; for (let x = wx + ww - 70; x < wx + ww; x += 14) ctx.fillRect(x, deep - 9, 1, 9); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(wx + ww - 70, deep - 9, 70, 1);   // the dock's end
  ctx.fillStyle = L.wood[1]; ctx.fillRect(wx + ww - 62, deep - 12, 4, 12); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(rbx, rby); ctx.lineTo(rtx, rty); ctx.stroke(); ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(rbx, rby); ctx.lineTo(rtx, rty); ctx.stroke();   // a post, and the rod propped on the dock, its tip where the line starts
  ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(rbx, rby); ctx.lineTo(rbx + (rtx - rbx) * 0.2, rby + (rty - rby) * 0.2); ctx.stroke(); ctx.fillStyle = '#e8e2cf'; ctx.fillRect(Math.round(rbx + (rtx - rbx) * 0.28) - 1, Math.round(rby + (rty - rby) * 0.28) - 1, 3, 3); ctx.restore();   // (the cork handle and the reel)
  if (m.st === 'done') {
    const up = Math.min(1, m.t / 260), f = m.fish, col = FISH_RAR.col[f.rar], [r, g2, b] = cssRgba(col), G = ctx.createRadialGradient(cx, wy + 50, 4, cx, wy + 50, 70); G.addColorStop(0, `rgba(${r},${g2},${b},0.55)`); G.addColorStop(1, `rgba(${r},${g2},${b},0)`);
    ctx.globalAlpha = up; ctx.fillStyle = 'rgba(18,12,8,0.55)'; ctx.fillRect(wx, wy, ww, wh); ctx.fillStyle = G; ctx.fillRect(wx, wy, ww, wh);
    drawFishIcon(f, cx, wy + 50 - (1 - up) * 18, 64); ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3; rrect(ctx, wx - 1, wy - 1, ww + 2, wh + 2, 7); ctx.stroke();   // a dark wooden rim round the window, then its gold edge
  ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, wx + 0.5, wy + 0.5, ww - 1, wh - 1, 6); ctx.stroke();
  const ly = wy + wh + 16, msg = (t, c = '#fff0d0', s = 9) => text(t, VW / 2, ly, c, s), sub = t => text(t, VW / 2, ly + 15, '#d8c0a0', 7);
  if (m.st === 'wait') { msg('Waiting for a bite…'); sub('Pressing too soon scares the fish'); }
  else if (m.st === 'early') msg('Too soon! The fish scattered.', '#ff9a7a');
  else if (bite) msg('!!  STRIKE NOW  !!', '#ffd23f', 12);
  else if (m.st === 'miss') { msg('It got away.', '#ff9a7a'); sub('Space: cast again · Esc: leave'); }
  else if (m.st === 'reel') { msg('Hold Space to lift your bar. Keep it on the fish!', '#fff0d0', 8); }
  else if (m.st === 'done') {
    const f = m.fish; if (m.first) text('NEW!', wx + ww - 26, wy + 16, '#ffd23f', 10);
    text(f.name, VW / 2, wy + 92, FISH_RAR.col[f.rar], 11); text(`${FISH_RAR.name[f.rar]} · ${m.size} cm`, VW / 2, wy + 106, '#e8e2cf', 7.5);
    msg(`+${m.gold} G${m.got ? ` · +${m.got[1]} ${ITEMS[m.got[0]].name}` : ''}`, '#ffd23f', 10); sub('Space: cast again · Esc: leave');
  }
  if (m.st === 'reel') {   // the reel: your bar and the fish in a wooden frame, the catch meter beside it
    const px = wx + ww + 16, py = wy, BH = 150, zone = FISH_RAR.zone[m.fish.rar];
    ctx.fillStyle = L.water[5]; rrect(ctx, px - 8, py - 4, 16, BH + 8, 4); ctx.fill(); ctx.strokeStyle = '#c9a85a'; rrect(ctx, px - 7.5, py - 3.5, 15, BH + 7, 4); ctx.stroke();
    const on = Math.abs(m.fy - m.bar) < zone / 2, bg = ctx.createLinearGradient(px - 6, 0, px + 6, 0); bg.addColorStop(0, on ? '#6affb0' : '#7ab0a0'); bg.addColorStop(1, on ? '#2ab070' : '#3a6a60');
    ctx.fillStyle = bg; rrect(ctx, px - 6, py + m.bar - zone / 2, 12, zone, 3); ctx.fill();
    drawFishIcon(m.fish, px, py + m.fy, 16, { hidden: true });
    ctx.fillStyle = L.wood[1]; rrect(ctx, px + 16, py - 4, 9, BH + 8, 3); ctx.fill(); const mg = ctx.createLinearGradient(0, py + BH, 0, py); mg.addColorStop(0, '#ff9a5a'); mg.addColorStop(1, '#8fffd0'); ctx.fillStyle = mg; ctx.fillRect(px + 18, py + BH * (1 - m.meter), 5, BH * m.meter);
  }
  text(`Fish Book ${Object.keys(tlState(game.profile).fish).length} / ${FISH.flat().length}   ·   B: open`, VW / 2, y0 + H - 14, '#e8c890', 7);
}
// the Fish Book: every kind, unknown ones hidden
// the Fish Book's pages, one per water in FISH's order (K3, batch 5: later waters push their own page here, as wildfish.js does)
const FISH_BOOK_TABS = [{ name: 'Pond', town: 0 }, { name: 'Ice', town: 3 }, { name: 'Oasis', town: 4 }];
// (opened from the water you are fishing, it opens on that water's page)
function fishBook(back) { return { type: 'tlbook', cur: 0, scroll: 0, tab: back && back.set != null && FISH[back.set] ? back.set : 0, back }; }
function updateFishBook(game, m) { const rows = FISH[m.tab].length, nav = panelNav(m, rows, FISH.length); if (nav.back || hit('KeyB')) { game.closeMenu(); if (m.back) game.openMenu(m.back); } }
function drawFishBook(game, m, now) {
  const S = tlState(game.profile).fish;
  const tab = FISH_BOOK_TABS[m.tab] || FISH_BOOK_TABS[0];
  panelMenu(m, { title: 'FISH BOOK', frame: tab.frame || TOWN_FRAME[tab.town], tabs: FISH_BOOK_TABS.map(t => t.name), keys: '← → turn the page · Esc: back · fish art by Ajiyuu', rows: FISH[m.tab].map(f => { const r = S[f.id]; return r ? { name: f.name, sub: `${FISH_RAR.name[f.rar]} · best ${r.best} cm · caught ${r.n}`, right: `${f.gold} G`, col: FISH_RAR.col[f.rar], draw: (x, y) => drawFishIcon(f, x, y, 16) } : { name: '? ? ?', sub: `${FISH_RAR.name[f.rar]} · not caught yet`, dim: true, draw: (x, y) => drawFishIcon(f, x, y, 16, { hidden: true }) }; }) }, now);
}

// ---------------------------------------------------------------- the Master Smith's reforge
const FORGE = { max: 5, boost: 0.08, swing: 0.0016 };
const forgeCost = g => 300 * ((g.plus || 0) + 1) * (g.tier + 1);
function forgeMenu() { return { type: 'tlforge', cur: 0, scroll: 0, ham: null }; }
const forgeGear = pr => GEAR_SLOTS.map(s => pr.gear.find(g => g.uid === pr.eq[s])).filter(Boolean);
function updateForge(game, m, dt) {
  const pr = game.profile, list = forgeGear(pr);
  if (m.ham) {
    const H = m.ham; H.t += dt;
    if (H.show > 0) { H.show -= dt; if (H.show <= 0) { if (H.done) m.ham = null; } return; }
    H.pos = 0.5 + 0.5 * Math.sin(H.t * FORGE.swing * (1 + H.hits.length * 0.35));
    if (hit('Space', 'Enter', 'KeyJ') || mouse.click) {
      const miss = Math.abs(H.pos - 0.5); H.hits.push(miss < 0.05 ? 2 : miss < 0.14 ? 1 : 0);
      if (H.hits.length === 3) finishForge(game, m, H); else H.show = 250;
    }
    if (hit('Escape') && !H.hits.length) m.ham = null;
    return;
  }
  const nav = panelNav(m, list.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const g = list[m.cur]; if (!g) return;
  if ((g.plus || 0) >= FORGE.max) { game.toast('That piece can take no more', '#c9c1a8'); return; }
  const cost = forgeCost(g); if ((pr.gold || 0) < cost) { game.toast(`Reforging costs ${cost} G — you have ${pr.gold || 0}`, '#ff8a8a'); return; }
  pr.gold -= cost; m.ham = { g, t: 0, pos: 0, hits: [], show: 0, done: false };
}
function finishForge(game, m, H) {
  const score = H.hits.reduce((a, b) => a + b, 0), g = H.g; H.done = true; H.show = 1500;
  if (score < 3) { H.result = 'The metal cools too soon. Nothing gained.'; H.col = '#ff9a7a'; tlGain(game, 2, 6); game.save(); return; }
  const k = 1 + FORGE.boost * (score === 6 ? 2 : 1); g.plus = (g.plus || 0) + 1;
  for (const s in g.stats) g.stats[s] = s === 'crit' || s === 'spd' ? Math.round(g.stats[s] * k * 10) / 10 : Math.ceil(g.stats[s] * k);
  H.result = score === 6 ? `PERFECT! +${g.plus}, double strength` : `Well struck! Now +${g.plus}`; H.col = score === 6 ? '#ffd23f' : '#8fffd0';
  tlGain(game, 2, score === 6 ? 40 : 20); game.refreshPlayer(); game.save();
}
function drawForge(game, m, now) {
  const pr = game.profile, list = forgeGear(pr);
  panelMenu(m, { title: "THE MASTER SMITH'S ANVIL", frame: TOWN_FRAME[2], gold: pr.gold || 0, empty: 'You are wearing nothing to reforge.', keys: '↑↓ choose · Enter reforge · Esc close',
    rows: list.map(g => ({ name: `${g.name}${g.plus ? ' +' + g.plus : ''}`, sub: (g.plus || 0) >= FORGE.max ? 'Fully reforged' : `Three strokes: land them in the middle`, right: (g.plus || 0) >= FORGE.max ? 'MAX' : `${forgeCost(g)} G`, rightCol: (pr.gold || 0) >= forgeCost(g) ? '#ffd23f' : '#ff8a8a' })) }, now);
  const H = m.ham; if (!H) return;
  const W = 340, wh = 170, x0 = VW / 2 - W / 2, y0 = VH / 2 - wh / 2, x = x0 + 30, y = y0 + 84, w = W - 60;
  ctx.fillStyle = 'rgba(6,4,14,0.8)'; ctx.fillRect(0, 0, VW, VH); zWindow(x0, y0, W, wh, TOWN_FRAME[2]);
  const glow = ctx.createRadialGradient(VW / 2, y0 + 150, 4, VW / 2, y0 + 150, 170); glow.addColorStop(0, 'rgba(255,120,40,0.28)'); glow.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = glow; ctx.fillRect(x0, y0, W, wh);
  goldText("THE MASTER'S ANVIL", VW / 2, y0 + 20, 12, { glow: 'rgba(255,160,80,0.5)' }); kDivider(VW / 2, y0 + 20, 74, TOWN_FRAME[2].top, TOWN_FRAME[2].bot);
  text(`${H.g.name}${H.g.plus ? ' +' + H.g.plus : ''}`, VW / 2, y0 + 40, '#ffe9a8', 9); text(H.result ? '' : `Stroke ${Math.min(3, H.hits.length + 1)} of 3: press Space on the gold`, VW / 2, y0 + 54, '#c9b89a', 7);
  ctx.fillStyle = '#0a0a12'; rrect(ctx, x - 2, y - 2, w + 4, 18, 3); ctx.fill(); ctx.strokeStyle = '#c9a85a'; rrect(ctx, x - 1.5, y - 1.5, w + 3, 17, 3); ctx.stroke();
  ctx.fillStyle = '#5a3414'; ctx.fillRect(x, y, w, 14); ctx.fillStyle = '#b06a20'; ctx.fillRect(x + w * 0.36, y, w * 0.28, 14); const gg = ctx.createLinearGradient(0, y, 0, y + 14); gg.addColorStop(0, '#fff0a0'); gg.addColorStop(1, '#e8a820'); ctx.fillStyle = gg; ctx.fillRect(x + w * 0.45, y, w * 0.1, 14);
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 3 * RES; ctx.fillRect(x + w * H.pos - 1.5, y - 4, 3, 22); ctx.shadowBlur = 0;
  if (H.show > 0 && !H.done) { const k = H.show / 250, sx = x + w * H.pos; ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i++) { const an = i * 2.4, r = (1 - k) * (20 + (i % 4) * 8); ctx.fillRect(sx + Math.cos(an) * r, y + 7 + Math.sin(an) * r * 0.7, 2, 2); } }   // sparks off the stroke
  [0, 1, 2].forEach(i => { const v = H.hits[i]; text(v == null ? '○' : ['✖', '✔', '★'][v], VW / 2 - 26 + i * 26, y + 34, v == null ? '#6a6478' : ['#ff8a8a', '#8fffd0', '#ffd23f'][v], 12); });
  if (H.result) text(H.result, VW / 2, y0 + 54, H.col, 9.5);
}

// ---------------------------------------------------------------- the Lantern Table
// Best of five. You are dealt six cards and play one a round; they lay theirs face down. A card scores its rank (+1), +3 if its
// element beats the other's, −2 if the other's beats it, and a little luck; the house adds its skill (edge) and wins ties.
// The better the duelist, the less you see of their card (hint) and the closer their cards come to your best.
const DUELISTS = [
  { id: 'wick', npc: '103', name: 'Wick the Apprentice', rank: 2, gold: 300, edge: 0, hint: 'full', lift: -2 },
  { id: 'marlo', npc: '107', name: 'Marlo Two-Decks', rank: 4, gold: 700, edge: 0.5, hint: 'element', lift: -2 },
  { id: 'ves', npc: '118', name: 'Widow Ves', rank: 5, gold: 1400, edge: 0.75, hint: 'half', lift: -1 },
  { id: 'hollow', npc: '121', name: 'The Hollow Clerk', rank: 7, gold: 2800, edge: 1, hint: 'none', lift: -1 },
  { id: 'keeper', npc: '113', name: 'The Lantern Keeper', rank: 9, gold: 6000, edge: 1.5, hint: 'none', lift: -2 },
];
const DUEL_HINT = { full: 'shows their card', element: 'shows only the element', half: 'shows it every other round', none: 'hides their cards' };
const DUEL_EL = ['fire', 'wind', 'earth', 'lightning', 'ice', 'poison', 'holy', 'dark'];
const elBeats = (a, b) => { const i = DUEL_EL.indexOf(a), n = DUEL_EL.length; return i >= 0 && DUEL_EL[(i + 1) % n] === b; };
const duelScore = (c, o, edge) => c.tier + 1 + (elBeats(cardElement(c), cardElement(o)) ? 3 : 0) - (elBeats(cardElement(o), cardElement(c)) ? 2 : 0) + edge + rand(0, 2);
// how much of their card you see this round
const duelSees = m => { const h = m.who.hint; return h === 'full' ? 2 : h === 'element' ? 1 : h === 'half' ? (m.round % 2 === 0 ? 1 : 0) : 0; };
function duelBoard() { return { type: 'tlboard', cur: 0, scroll: 0 }; }
function updateBoard(game, m) {
  const nav = panelNav(m, DUELISTS.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const pr = game.profile; if (pr.cards.length < 6) { game.toast('You need six cards to sit at this table', '#ff8a8a'); return; }
  const D2 = DUELISTS[m.cur], sp = ZONES[1].mobs.filter(id => D.monsters[id]), hand = pr.cards.slice().sort(() => Math.random() - 0.5).slice(0, 6);
  const best = Math.max(...hand.map(c => c.tier)), base = Math.max(D2.rank - 1, best + D2.lift);   // (their cards keep up with yours; tuned by simulation to win about 9 in 10 against Wick down to 1 in 4 against the Keeper with a hand at their rank)
  game.closeMenu(); game.openMenu({ type: 'tlduel', who: D2, hand, foe: Array.from({ length: 5 }, () => makeCard(pick(sp), clamp(base + randi(-1, 0), 0, 9))), round: 0, you: 0, them: 0, cur: 0, show: 0, last: null, t: 0, deal: 0 });
}
function drawBoard(game, m, now) {
  const S = tlState(game.profile);
  panelMenu(m, { title: 'THE LANTERN TABLE', frame: TOWN_FRAME[1], gold: game.profile.gold || 0, keys: '↑↓ choose · Enter sit down · Esc leave', rows: DUELISTS.map(d => ({ name: d.name, sub: `Rank ${RANKS[d.rank]}+ · ${DUEL_HINT[d.hint]}${d.edge ? ` · house +${d.edge}` : ''} · ${d.gold} G`, right: S.duels[d.id] ? `${S.duels[d.id]} wins` : 'unbeaten', rightCol: S.duels[d.id] ? '#8fffd0' : '#c9c1a8' })) }, now);
}
function updateDuel(game, m, dt) {
  m.t += dt; m.deal += dt;
  if (m.over) { if (m.t > 300 && (hit('Space', 'Enter', 'Escape') || mouse.click)) { game.closeMenu(); game.openMenu(duelBoard()); } return; }
  if (m.show > 0) { m.show -= dt; if (m.show <= 0) { m.last = null; m.deal = 0; if (m.you >= 3 || m.them >= 3 || m.round >= 5) endDuel(game, m); } return; }
  const k = navInput(), n = m.hand.length; if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  let play = k.ok || hit('Space');
  m.hand.forEach((c, i) => { if (clicked(duelX(i, n), 248, 58, 84)) { m.cur = i; play = true; } });
  if (!play) return;
  const c = m.hand.splice(m.cur, 1)[0], f = m.foe[m.round], a = duelScore(c, f, 0), b = duelScore(f, c, m.who.edge);
  const win = a > b; if (win) m.you++; else m.them++;   // (ties go to the house)
  m.round++; m.cur = 0; m.last = { c, f, a, b, win }; m.show = 1900;
}
function endDuel(game, m) {
  const pr = game.profile, S = tlState(pr), id = m.who.id, won = m.you > m.them; m.over = true; m.won = won; m.t = 0;
  if (!won) { m.prize = 'Sit down again when you are ready.'; tlGain(game, 1, 8); return; }
  const first = !S.duels[id]; S.duels[id] = (S.duels[id] || 0) + 1; const gold = first ? m.who.gold : Math.round(m.who.gold * 0.2); pr.gold = (pr.gold || 0) + gold; tlGain(game, 1, first ? 60 : 25);
  if (first) game.pickup({ kind: 'card', item: rwCard(ZONES[1].mobs.filter(s => D.monsters[s]), m.who.rank) });
  m.prize = `+${gold} G${first ? ' and a rank ' + RANKS[m.who.rank] + ' card' : ''}`; game.save();
}
const duelX = (i, n) => VW / 2 - n * 32 + i * 64 + 3;
// the Lantern Table, played out of doors: a meadow of the Wilds' own grass tiles with a forest edge of the game's trees (whole, never
// cut by the top of the screen), bushes and flowers, a plank table with a lantern where the cards are laid, and petals on the breeze.
// The meadow is painted once (DUEL_MEADOW); the rest moves.
const DUEL_LAY = { table: { x: 128, y: 100, w: 384, h: 136 } };
let DUEL_MEADOW = null;
function duelMeadow() {
  if (DUEL_MEADOW) return DUEL_MEADOW;
  const R0 = REGIONS.find(r => r.tileset === 1), ts = tilesetImg(1), t = R0 ? groundTile(R0.map) : null, ob = img(D.objects.img);
  if (!ts || t == null || !ob || !ob.complete) return null;
  const c = document.createElement('canvas'); c.width = VW * RES; c.height = VH * RES; const g = c.getContext('2d'); g.scale(RES, RES); g.imageSmoothingEnabled = false;
  for (let y = 0; y < VH; y += T) for (let x = 0; x < VW; x += T) g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T);
  const r = seededRng(4242), put = (bank, fi, x, y) => { const rec = objRec(bank, fi); if (rec) g.drawImage(ob, rec[0], rec[1], rec[2], rec[3], Math.round(x + rec[4]), Math.round(y + rec[5]), rec[2], rec[3]); };
  for (let i = 0; i < 40; i++) put('001', 3, r() * VW, 60 + r() * (VH - 60));   // wildflowers in the grass
  const tree = (fi, x, y) => { const rec = objRec('001', fi); if (rec) put('001', fi, x, Math.max(y, 3 - rec[5])); };   // a tree whose top stays on screen
  for (let x = 0; x < VW; x += 34 + r() * 30) tree(r() < 0.5 ? 1 : 0, x + 10, r() * 8);   // the forest edge: a back row, then a front row
  for (let x = -10; x < VW + 20; x += 26 + r() * 10) tree(r() < 0.5 ? 1 : 2, x, 14 + r() * 14);
  for (const [x, y] of [[30, 120], [612, 110], [24, 330], [618, 340], [110, 350], [530, 352]]) put('011', r() < 0.5 ? 0 : 1, x, y);   // bushes round the meadow
  const v = g.createRadialGradient(VW / 2, VH / 2 + 30, 140, VW / 2, VH / 2, 420); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,30,10,0.35)'); g.fillStyle = v; g.fillRect(0, 0, VW, VH);
  return (DUEL_MEADOW = c);
}
// a pixel plank table: its shadow on the grass, planks with seams, grain and knots, a lit edge, a front apron and legs, the two
// places where the cards are laid, and a small lantern between them
function duelPlanks(now) {
  const B = DUEL_LAY.table, ap = 10;
  ctx.fillStyle = 'rgba(0,30,0,0.35)'; ctx.fillRect(B.x + 6, B.y + B.h + ap, B.w - 4, 8);
  ctx.fillStyle = '#4a2c14'; for (const x of [B.x + 10, B.x + B.w - 18]) ctx.fillRect(x, B.y + B.h, 8, ap + 30);   // legs
  ctx.fillStyle = '#6a4224'; ctx.fillRect(B.x, B.y + B.h, B.w, ap); ctx.fillStyle = '#4a2c14'; ctx.fillRect(B.x, B.y + B.h + ap - 2, B.w, 2);   // the apron
  for (let y = 0, i = 0; y < B.h; y += 17, i++) {   // the planks
    const h = Math.min(17, B.h - y); ctx.fillStyle = i % 2 ? '#9c6a3a' : '#a8743f'; ctx.fillRect(B.x, B.y + y, B.w, h);
    ctx.fillStyle = 'rgba(255,220,160,0.12)'; ctx.fillRect(B.x, B.y + y, B.w, 1); ctx.fillStyle = '#5a3818'; ctx.fillRect(B.x, B.y + y + h - 1, B.w, 1);
    ctx.fillStyle = 'rgba(90,50,20,0.35)'; for (let k = 0; k < 5; k++) { const gx = B.x + ((i * 71 + k * 83) % (B.w - 40)) + 10; ctx.fillRect(gx, B.y + y + 4 + (k % 3) * 4, 18 + (k % 2) * 10, 1); }
    ctx.fillStyle = '#6a4020'; ctx.fillRect(B.x + ((i * 131) % (B.w - 30)) + 15, B.y + y + 7, 3, 2);   // a knot
    ctx.fillStyle = '#5a3818'; ctx.fillRect(B.x + ((i * 97 + 60) % (B.w - 20)) + 10, B.y + y, 1, h);   // a butt joint
  }
  ctx.fillStyle = '#c89058'; ctx.fillRect(B.x, B.y, B.w, 2); ctx.fillStyle = '#4a2c14'; ctx.fillRect(B.x, B.y, 2, B.h + ap); ctx.fillRect(B.x + B.w - 2, B.y, 2, B.h + ap);
  ctx.fillStyle = 'rgba(40,20,8,0.35)'; for (const x of [VW / 2 - 76, VW / 2 + 76]) { rrect(ctx, x - 39, 110, 78, 108, 6); ctx.fill(); }   // the card places
  const lx = VW / 2, ly = 112, fl = 0.8 + 0.2 * Math.sin(now / 130);   // the lantern
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34); G.addColorStop(0, `rgba(255,190,90,${0.35 * fl})`); G.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = G; ctx.fillRect(lx - 34, ly - 34, 68, 68); ctx.restore();
  ctx.fillStyle = 'rgba(40,20,8,0.4)'; ctx.fillRect(lx - 6, ly + 8, 13, 3);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(lx - 5, ly - 9, 11, 2); ctx.fillRect(lx - 5, ly + 7, 11, 2); ctx.fillRect(lx - 1, ly - 12, 3, 3);
  ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx - 4, ly - 7, 9, 14); ctx.fillStyle = '#fff4c8'; ctx.fillRect(lx - 1, ly - 3 + Math.round(Math.sin(now / 160)), 3, 6);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(lx - 4, ly - 7, 1, 14); ctx.fillRect(lx + 4, ly - 7, 1, 14);
}
function duelTable(now, m) {
  const bg = duelMeadow(); if (bg) ctx.drawImage(bg, 0, 0, VW, VH); else { ctx.fillStyle = '#4a8a3a'; ctx.fillRect(0, 0, VW, VH); }
  duelPlanks(now);
  ctx.fillStyle = 'rgba(12,28,12,0.6)'; rrect(ctx, VW / 2 - 140, 42, 280, 52, 8); ctx.fill();   // soft plates so the words read over the trees and the planks
  if (m && !m.last && !m.over) { ctx.fillStyle = 'rgba(20,10,6,0.62)'; rrect(ctx, VW / 2 - 76 - 76, 138, 152, 50, 6); ctx.fill(); }
  ctx.save();   // petals on the breeze
  for (let i = 0; i < 18; i++) { const k = ((now / (9000 + (i % 4) * 2500)) + i * 0.171) % 1, x = (k * (VW + 60)) - 30, y = (i * 47 + Math.sin(now / 900 + i) * 20 + k * 40) % VH; ctx.fillStyle = i % 3 ? '#ffd8e8' : '#fff4c8'; ctx.globalAlpha = 0.85; ctx.fillRect(Math.round(x), Math.round(y), i % 5 ? 2 : 3, 1); ctx.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1); }
  ctx.restore();
}
// a lantern for each round taken: dark, or lit in the side's colour
function duelPips(x, y, n, col, now) {
  for (let i = 0; i < 3; i++) {
    const lx = x + i * 14, on = i < n;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(lx, y, 1, lx, y, 12); G.addColorStop(0, hexA(col, 0.6)); G.addColorStop(1, hexA(col, 0)); ctx.fillStyle = G; ctx.fillRect(lx - 12, y - 12, 24, 24); ctx.restore(); }
    ctx.fillStyle = '#1a1014'; ctx.fillRect(lx - 3, y - 7, 7, 2); ctx.fillRect(lx, y - 9, 1, 2);
    ctx.fillStyle = on ? col : 'rgba(255,255,255,0.12)'; rrect(ctx, lx - 3.5, y - 5, 8, 10, 2); ctx.fill(); ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8; rrect(ctx, lx - 3.5, y - 5, 8, 10, 2); ctx.stroke();
    if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(lx - 0.5, y - 2 + Math.sin(now / 140 + i) * 0.5, 2, 4); }
  }
}
function drawDuel(game, m, now) {
  duelTable(now, m);
  goldText('THE LANTERN TABLE', VW / 2, 54, 13, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  text('YOU', 196, 70, '#8fffd0', 8); duelPips(176, 86, m.you, '#8fffd0', now); text(m.who.name, VW - 196, 70, '#ff9a7a', 8); duelPips(VW - 216, 86, m.them, '#ff9a7a', now);
  text(`Round ${Math.min(5, m.round + (m.last ? 0 : 1))} of 5`, VW / 2, 76, '#c9b89a', 7.5); if (m.who.edge) text(`house +${m.who.edge} · ties to the house`, VW / 2, 87, '#a89070', 6);
  if (m.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 118, VW, 96); goldText(m.won ? 'YOU TAKE THE TABLE' : 'THE TABLE IS LOST', VW / 2, 148, 17, { spacing: 2, glow: m.won ? 'rgba(255,200,80,0.7)' : 'rgba(255,90,70,0.6)' });
    text(m.prize, VW / 2, 176, '#e8e2cf', 9.5); text('Space: back to the table', VW / 2, 198, '#a8a0b8', 7); return;
  }
  if (m.last) {   // both cards slide onto their spots, turn over together, then the winner lights up
    const e = 1900 - m.show, sl = Math.min(1, e / 260), ease = 1 - (1 - sl) ** 3, k = Math.max(0, Math.min(1, (e - 260) / 320)), win = m.last.win;
    const yc = 164 + (1 - ease) * 120, yf = 164 - (1 - ease) * 120;
    drawCardFlip(m.last.c, VW / 2 - 76, yc, 70, 100, k, now, false); drawCardFlip(m.last.f, VW / 2 + 76, yf, 70, 100, k, now, false);
    text('VS', VW / 2, 164, '#ffe9a8', 11);
    if (k >= 1) {
      const pop = Math.min(1, (e - 580) / 180), wx = VW / 2 + (win ? -76 : 76), wc = win ? '#8fffd0' : '#ff9a7a';
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(wx, 164, 10, wx, 164, 80); G.addColorStop(0, hexA(wc, 0.35 * pop)); G.addColorStop(1, hexA(wc, 0)); ctx.fillStyle = G; ctx.fillRect(wx - 80, 84, 160, 160); ctx.restore();
      ctx.strokeStyle = wc; ctx.lineWidth = 2; rrect(ctx, wx - 37, 112, 74, 104, 6); ctx.stroke();
      text(m.last.a.toFixed(1), VW / 2 - 76, 230, win ? '#8fffd0' : '#a8a0b8', 10 + 3 * pop); text(m.last.b.toFixed(1), VW / 2 + 76, 230, win ? '#a8a0b8' : '#ff9a7a', 10 + 3 * pop);
      goldText(win ? 'ROUND TO YOU' : 'ROUND TO THEM', VW / 2, 252, 11, { glow: win ? 'rgba(120,255,180,0.5)' : 'rgba(255,120,90,0.5)' });
    }
    return;
  }
  const f = m.foe[m.round], fe = cardElement(f), sees = duelSees(m), col = sees ? (EL_THEME[fe] || EL_THEME.holy)[0] : '#8a7a68', best = DUEL_EL.find(e => elBeats(e, fe));
  const dy = Math.min(1, m.deal / 300), slide = (1 - (1 - dy) ** 3);   // their card slides onto its spot, face down
  drawCardBack(VW / 2 + 76 - 35, 114 - (1 - slide) * 90, 70, 100, now, { glow: col, blur: sees ? 8 : 3 });
  if (!sees) text('?', VW / 2 + 76, 164, '#ffe9a8', 18);
  const say = sees === 2 ? [`They hold a ${fe} card, rank ${RANKS[f.tier]}`, `${best ? best[0].toUpperCase() + best.slice(1) : 'Nothing'} beats it.`] : sees === 1 ? [`They hold a ${fe} card`, `${best ? best[0].toUpperCase() + best.slice(1) : 'Nothing'} beats it. Its rank is hidden.`] : ['Their card is face down', 'Read nothing: trust your strongest, or save it'];
  text(say[0], VW / 2 - 76, 150, col, 8); text(say[1], VW / 2 - 76, 164, '#c9b89a', 6.6);
  text(`${m.hand.length} cards · ${5 - m.round} to play`, VW / 2 - 76, 180, '#a89070', 6.4);
  m.hand.forEach((c, i) => {
    const el = cardElement(c), sel = i === m.cur, x = duelX(i, m.hand.length), y = (sel ? 240 : 248) + (1 - slide) * 20, beats = sees && elBeats(el, fe), loses = sees && elBeats(fe, el);
    drawTFCard(c, x, y, 58, 84, now, { name: true, sel }); if (beats) text('▲', x + 52, y + 6, '#8fffd0', 9); if (loses) text('▼', x + 52, y + 6, '#ff8a7a', 9);
    text(el, x + 29, y + 90, (EL_THEME[el] || EL_THEME.holy)[0], 6.2);
  });
  text('← → choose · Enter or click: play', VW / 2, VH - 4, '#9a917c', 6.2);
}

;
// ==== js/chi.js ====
'use strict';
// THE KI SYSTEM: what the last Dojo's Grandmaster teaches (pr.chi = { lv, xp }; in code it keeps its first name, chi, to
// stay apart from the Ki cards in ki.js). Once learned the hero carries a Ki
// gauge, the cup on the Layer button. It fills as you land blows (faster still with a perfect parry) and drains slowly.
// Pick it on the inventory's KI tab and it takes the Layer button's place: with about a third of the gauge, the button releases it all at once: a shockwave that throws back everything near you, then Ki form:
// harder hits for as long as the gauge lasts, Spirit Cannon shots on every basic attack, and a faster Ki Bomb. It can't be refilled until it runs dry. The fuller the gauge, the bigger the release. Every release trains Ki, up to level 5.
const CHI = { max: 100, hit: 8, parry: 20, need: 30, formDrain: 0.01 / 9, drain: 0.0012, reach: 110, levels: [5, 15, 30, 50] };
// (2026-12-24, the user: "Ki should be able to fill up from all source of damage"): a blow as before; each hit of a spell, a pet's,
// partner's or summon's hit, each burn or poison tick of yours and each hit you take give a little too. All of those but blows share
// one cap (CHI.flow a second), so a spell of twenty small hits doesn't fill the whole gauge at once.
Object.assign(CHI, { spell: 4, helper: 3, tick: 1, hurt: 4, flow: 22 });
function kiAdd(a, n, small) {
  if (!a || !a.chiOn || a.chiT > 0 || a.dead || !(n > 0)) return;
  if (small) {
    const now = performance.now(), F = a.kiFlow || (a.kiFlow = { at: now, left: CHI.flow });
    F.left = Math.min(CHI.flow, F.left + (now - F.at) * CHI.flow / 1000); F.at = now;
    n = Math.min(n, F.left); F.left -= n;
  }
  a.chi = Math.min(CHI.max, (a.chi || 0) + n);
}
// the hero a hit belongs to: themself, or the hunter of a pet, partner or summon (combat.js critHero)
function kiGain(att, opts) {
  if (!att) return;
  if (att.chiOn) { if (opts.spell) kiAdd(att, CHI.spell, true); else kiAdd(att, CHI.hit + (att.kiGather || 0)); return; }
  if (att.ally || att.pet) { const h = critHero(att); if (h && h.chiOn) kiAdd(h, CHI.helper, true); }
}
const kiMine = att => { const h = att && critHero(att); return h && h.chiOn ? 1 : 0; };   // (kept on a burn or poison: its ticks are yours)
const chiPower = lv => 1.3 + 0.1 * lv;
function chiUnlock(game) { const pr = game.profile; pr.chi = pr.chi || { lv: 1, xp: 0 }; game.refreshPlayer(); kiBombGrant(game); }
const kiPicked = pr => !!(pr && pr.chi && pr.layerChoice === 'ki');
// KI MASTERY: past Level 5 the training goes on. Level 5 gives 3 points and every 4 releases after that one more, spent on
// the KI tab (pr.chi.m = { power, well, gather, bomb }, each up to KI_M.max).
const KI_M = { max: 5, base: 3, every: 4, from: 50, btn: { w: 62, h: 15 }, row: { x: 10, h: 42, w: 250 },
  skills: { power: { name: 'Inner Power', d: l => `Ki form hits ${l * 6}% harder` }, well: { name: 'Deep Well', d: l => `Ki form lasts ${l * 10}% longer` }, gather: { name: 'Quick Gathering', d: l => `Each blow gives ${l} more Ki` }, bomb: { name: 'Bomb Heart', d: l => `Ki Bomb hits ${l * 12}% harder` } } };
const kiM = (K, k) => (K && K.m && K.m[k]) || 0;
const kiMSpent = K => Object.keys(KI_M.skills).reduce((n, k) => n + kiM(K, k), 0);
const kiMPoints = K => !K || K.lv < CHI.levels.length + 1 ? 0 : Math.max(0, KI_M.base + Math.floor(Math.max(0, K.xp - KI_M.from) / KI_M.every) - kiMSpent(K));
const kiDrain = K => CHI.formDrain / (1 + kiM(K, 'well') * 0.1);
const kiMRow = i => ({ x: PAGE_R.x + KI_M.row.x, y: PAGE_R.y + 50 + i * KI_M.row.h, w: KI_M.row.w, h: KI_M.row.h - 4 });
const kiMBtn = () => ({ x: PAGE_R.x + PAGE_R.w - KI_M.btn.w - 8, y: PAGE_R.y + 6, w: KI_M.btn.w, h: KI_M.btn.h });
function kiMLearn(game, k) {
  const pr = game.profile, K = pr.chi; if (kiMPoints(K) <= 0 || kiM(K, k) >= KI_M.max) return;
  K.m = K.m || {}; K.m[k] = kiM(K, k) + 1; game.toast(`${KI_M.skills[k].name} ${K.m[k]} · ${KI_M.skills[k].d(K.m[k])}`, '#ffe08a'); game.save();
}
// KI SURGE: a Ki Bomb absorbed in Ki form (kibomb.js) doubles every stat until the gauge runs dry
const KI_SURGE = { stats: ['atk', 'def', 'crit', 'spd', 'maxHp', 'maxMp'], flare: 600, filter: 'hue-rotate(170deg) saturate(1.3) brightness(1.15)' };
function kiSurgeStat(a, mul) { for (const s of KI_SURGE.stats) a[s] *= mul; a.hp = Math.round(a.hp * mul); a.mp *= mul; }
function kiSurgeStart(a) { if (a.kiSurge) return; a.kiSurge = true; a.kiSurgeAt = performance.now(); kiSurgeStat(a, 2); }
function kiSurgeEnd(a) { if (!a.kiSurge) return; a.kiSurge = false; kiSurgeStat(a, 0.5); }
// in Ki form every basic attack also fires a Spirit Cannon, if one is equipped: free, instant and at its lowest charge
function kiCannonShot(world, a) {
  if (a.kind !== 'player' || !(a.chiT > 0)) return;
  const sp = a.spells.find(s => s && s.sx === 'cannon'); if (!sp) return;
  const base = sp.power * spellMult(a, sp), opts = (extra = {}) => Object.assign({ base, el: sp.el, status: sp.status, spell: true, pop: 170, push: 40, tw: sp.tw }, extra);
  fireCannon(world, a, a.dir, base, opts, CANNON.min, true);
}
function chiTick(game, w, dt) {
  const pr = game.profile, p = w.player; if (!pr || !p) return;
  kiBombGrant(game);   // heroes who learned Ki before the Ki Bomb existed
  dojoCannonRepair(game);
  p.chiOn = kiPicked(pr); if (!p.chiOn) { p.chiT = 0; kiSurgeEnd(p); return; }
  p.chiLv = pr.chi.lv; p.chi = p.chi || 0; p.kiPower = kiM(pr.chi, 'power') * 0.06; p.kiGather = kiM(pr.chi, 'gather'); p.kiBombUp = 1 + kiM(pr.chi, 'bomb') * 0.12;
  if (p.kiCharge > 0) {   // held in place while the Ki comes in, the ground shaking harder and harder
    p.kiCharge -= dt; p.state = 'cast'; p.castLen = Math.max(p.castLen || 0, 200); p.vx = p.vy = 0; w.shake = Math.max(w.shake || 0, 1 + 3 * (1 - p.kiCharge / KI_TRANS.gather));
    if (p.kiCharge <= 0) { p.kiCharge = 0; if (!p.dead) kiBurst(game, w, p); }
  }
  if (p.chiT > 0) {
    const dr = kiDrain(pr.chi); p.chi = Math.max(0, p.chi - dr * dt); p.chiT = p.chi / dr; if (!(p.chiT > 0)) kiSurgeEnd(p);   // Ki form lasts exactly as long as the gauge
    if (Math.random() < 0.3) w.particles.push({ x: p.x + rand(-9, 9), y: p.y - rand(0, 26), vx: 0, vy: -36, t: 0, life: 420, col: kiIsBlue(p) ? '#9fe8ff' : '#ffe08a', size: 2 });
  } else p.chi = Math.max(0, p.chi - CHI.drain * dt);
}
// the Layer button, with Ki picked on the inventory's KI tab (combat.js tryLayer)
function kiRelease(game, w, p) {
  if (p.chiT > 0 || p.kiCharge > 0) return false;   // already in Ki form, or gathering
  if ((p.chi || 0) < CHI.need) { floatText(w, p.x, p.y - 44, `Ki ${Math.floor(p.chi || 0)} / ${CHI.need}`, '#ffe08a', 8); return false; }
  // the hero plants their feet and the Ki is drawn in (drawKiGather); the release itself lands when that's done (chiTick, kiBurst)
  const G = KI_TRANS.gather; p.kiCharge = G; p.invuln = Math.max(p.invuln || 0, G + 400); p.vx = p.vy = 0; p.state = 'cast'; setAnim(p, 'cast', true); p.castLen = G + 150;
  w.fx.push({ kigather: true, owner: p, t: 0, dur: G });
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast(true);
  return true;
}
function kiBurst(game, w, p) {
  const pr = game.profile, T = KI_TRANS, k = p.chi / CHI.max; p.chiT = p.chiMax = p.chi / kiDrain(pr.chi); p.chiAt = performance.now();
  w.rings.push({ x: p.x, y: p.y, r: CHI.reach * 0.6, t: 0, col: '#ffe08a' }, { x: p.x, y: p.y, r: CHI.reach, t: -100, col: '#ffffff' });
  w.shake = Math.max(w.shake || 0, 12); w.hitStop = Math.max(w.hitStop || 0, 110); w.flash = { t: 0, dur: 340, col: '#fff6d8' }; floatText(w, p.x, p.y - 50, 'KI RELEASE!', '#ffd23f', 12);
  w.fx.push({ kiburst: true, owner: p, t: 0, dur: T.burst });
  for (let i = 0; i < T.sparks; i++) { const an = Math.random() * Math.PI * 2, sp = rand(160, 380); w.particles.push({ x: p.x, y: p.y - 14, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, t: 0, life: rand(300, 700), col: i % 3 ? '#ffe08a' : '#ffffff', size: rand(1.5, 3), streak: true, drag: 0.93 }); }
  for (let i = 0; i < T.rocks; i++) w.particles.push({ x: p.x + rand(-16, 16), y: p.y - rand(0, 6), vx: rand(-90, 90), vy: rand(-170, -60), t: 0, life: rand(350, 650), col: i % 2 ? '#8a8478' : '#5e5a50', size: rand(2, 3.5), drag: 0.95 });
  for (let i = 0; i < T.dust; i++) { const an = i / T.dust * Math.PI * 2; w.particles.push({ x: p.x + Math.cos(an) * 10, y: p.y + Math.sin(an) * 4, vx: Math.cos(an) * 120, vy: Math.sin(an) * 44, t: 0, life: 520, col: '#d8c8a8', size: 3.5, puff: true, drag: 0.93 }); }
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
  for (const o of enemiesOf(w, p)) if (Math.hypot(o.x - p.x, (o.y - p.y) * 1.3) < CHI.reach) dealDamage(w, p, o, { base: (p.atk || 10) * (1.5 + 0.3 * pr.chi.lv) * (0.5 + k), spell: true, launch: 220, el: 'holy' });
  pr.chi.xp++; const L = CHI.levels.filter(n => pr.chi.xp >= n).length + 1;
  if (L > pr.chi.lv) { pr.chi.lv = L; game.toast(`☯ Ki Level ${L}! Your release hits harder`, '#ffe08a'); game.save(); }
}
// the inventory's KI tab: left, your Ki and the switch that puts it on the Layer button; right, how it works
const KI_TAB = { emblem: 112, emblemY: 138, btn: { w: 196, h: 26, y: 268 }, bar: { w: 170, h: 7, y: 208 } };
const kiTabBtn = () => { const B = KI_TAB.btn; return { x: PAGE_L.x + (PAGE_L.w - B.w) / 2, y: B.y, w: B.w, h: B.h }; };
function setKiActive(game, on) {
  const pr = game.profile; if (!pr.chi) { game.toast('Beat the Last Grandmaster in Frostmere to learn Ki', '#ff9a7a'); return; }
  if (on) { if (LAYER_ELS[pr.layerChoice]) pr.layerBack = pr.layerChoice; pr.layerChoice = 'ki'; game.toast('Ki takes the place of Layer', '#ffe08a'); }
  else { pr.layerChoice = pr.layerBack || 'holy'; game.toast(`Back to Layer: ${LAYER_ELS[pr.layerChoice].name}`, LAYER_ELS[pr.layerChoice].mote); }
  game.save();
}
function updateKiTab(game, m) {
  const k = navInput(), B = kiTabBtn(), G = kiMBtn(); if (k.ok || clicked(B.x, B.y, B.w, B.h)) setKiActive(game, !kiPicked(game.profile));
  if (game.profile.chi && clicked(G.x, G.y, G.w, G.h)) m.kiGuide = !m.kiGuide;
  if (game.profile.chi && !m.kiGuide) Object.keys(KI_M.skills).forEach((id, i) => { const R = kiMRow(i); if (clicked(R.x, R.y, R.w, R.h)) kiMLearn(game, id); });
}
function drawKiTab(game, m, now) {
  const P = PAGE_L, pr = game.profile, K = pr.chi, cx = P.x + P.w / 2, T = KI_TAB, on = kiPicked(pr), B = kiTabBtn(), b = T.bar, p = window.GAME && GAME.world && GAME.world.player;
  pageHeader('KI', P); kiEmblem(cx, T.emblemY, T.emblem + (on ? 3 * Math.sin(now / 300) : 0), !!K);
  if (K) {
    const next = CHI.levels[K.lv - 1], prev = CHI.levels[K.lv - 2] || 0, q = next ? Math.max(0, Math.min(1, (K.xp - prev) / (next - prev))) : 1;
    ink(`Level ${K.lv}`, cx, 202, '#8a5a00', 10, 'center');
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, cx - b.w / 2, b.y + 8, b.w, b.h, 3); ctx.fill(); ctx.fillStyle = '#e0a832'; rrect(ctx, cx - b.w / 2, b.y + 8, Math.max(3, b.w * q), b.h, 3); ctx.fill();
    ink(next ? `${K.xp} / ${next} releases to Level ${K.lv + 1}` : 'Mastered', cx, b.y + 24, INK_SOFT, 7, 'center', false);
    ink(on ? `Gauge ${Math.floor((p && p.chi) || 0)} / ${CHI.max}` : 'Not on your Layer button', cx, b.y + 37, on ? '#2a6a2a' : INK_SOFT, 7.5, 'center', false);
  } else ink('Locked', cx, 208, '#6a6458', 10, 'center');
  const hov = hovered(B.x, B.y, B.w, B.h), col = !K ? '#4a4656' : on ? '#2a7a4a' : hov ? '#e0a832' : '#c08a20';
  ctx.fillStyle = col; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
  text(!K ? 'LOCKED' : on ? '✓ ACTIVE · CLICK TO USE LAYER' : 'USE KI ON THE LAYER BUTTON', cx, B.y + B.h / 2, '#ffffff', 8);
}
// the KI tab's right-hand page
function drawKiPage(game, m, now) {
  const P = PAGE_R, pr = game.profile, K = pr.chi, cx = P.x + P.w / 2; goldTitle('KI', cx, 66, 12, now);
  if (!K) { ink('Not learned yet.', cx, 92, INK, 9, 'center'); ink('Beat all five dojos, ending with the Last Grandmaster', cx, 108, INK_SOFT, 7, 'center', false); ink('in Frostmere, to learn it.', cx, 119, INK_SOFT, 7, 'center', false); return; }
  const next = CHI.levels[K.lv - 1], G = kiMBtn(); popupButton({ ...G, label: m.kiGuide ? 'MASTERY' : 'GUIDE', col: '#ffd860' }, now);
  ink(`Level ${K.lv}${next ? ` · ${K.xp} / ${next} releases` : ' · Mastered'}`, cx, 88, '#2a6a2a', 8, 'center');
  if (!m.kiGuide) {
    const pts = kiMPoints(K); ink(next ? 'Mastery opens at Level 5' : `${pts} mastery point${pts === 1 ? '' : 's'} · 1 more every ${KI_M.every} releases`, cx, 100, pts ? '#8a5a00' : INK_SOFT, 7, 'center', false);
    Object.keys(KI_M.skills).forEach((id, i) => {
      const S = KI_M.skills[id], l = kiM(K, id), R = kiMRow(i), can = pts > 0 && l < KI_M.max, hov = hovered(R.x, R.y, R.w, R.h);
      ctx.fillStyle = hov && can ? 'rgba(255,214,120,0.16)' : 'rgba(0,0,0,0.22)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
      ctx.strokeStyle = can ? '#ffd860' : 'rgba(200,210,230,0.2)'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke();
      ink(S.name, R.x + 8, R.y + 10, INK, 8);
      ink(l ? S.d(l) : `Level 1: ${S.d(1)}`, R.x + 8, R.y + 25, INK_SOFT, 6.8, 'left', false);
      for (let p = 0; p < KI_M.max; p++) { ctx.fillStyle = p < l ? '#ffd25a' : 'rgba(200,210,230,0.25)'; rrect(ctx, R.x + R.w - 62 + p * 11, R.y + 7, 9, 5, 1.5); ctx.fill(); }
      if (can) ink('+ LEARN', R.x + R.w - 8, R.y + 25, '#8a5a00', 7, 'right');
    });
    return;
  }
  [['Replaces Layer', 'Switch it on and the Layer button releases Ki instead.'], ['Gathering', `Blow +${CHI.hit}, perfect parry +${CHI.parry}, spell hit +${CHI.spell}; burns, pets and hits taken a little.`], ['Release', `From ${CHI.need} up: a shockwave that throws back everything near you.`], ['Afterwards', `Ki form: hits at ×${(chiPower(K.lv) + kiM(K, 'power') * 0.06).toFixed(2).replace(/0$/, '')} until the gauge runs dry, up to ${Math.round(CHI.max / kiDrain(K) / 1000)} s.`], ['Spirit Cannon', 'Equipped: in Ki form every basic attack fires one, free.'], ['Ki Bomb', `Charges ×${KIB.kiRate} in Ki form. Hold once full to absorb it: all stats ×2.`]].forEach(([a, b], i) => { const y = 106 + i * 30; ink(a, P.x + 14, y, INK, 8); ink(b, P.x + 14, y + 13, INK_SOFT, 6.8, 'left', false); });
}
// with Ki picked, the Layer button is a cup of Ki: glowing liquid fills it from the bottom as Ki builds, with a rippling
// surface. The dragon sits in it, gold below the surface and grey above. During a release the cup becomes a little sky
// (drawKiSky), with the gauge as a ring round it.
const KI_CUP = { r: 16, wave: 1.2, waveLen: 0.4, waveMs: 170, deep: '#a83a08', high: '#d9700f', top: '#fff0b0' };
function drawKiOnLayer(game, a, cx, cy, now) {
  if (!kiPicked(game.profile)) return;
  const C = KI_CUP, R = C.r, ready = (a.chi || 0) >= CHI.need, level = Math.min(1, (a.chi || 0) / CHI.max), line = cy + R - 2 * R * level;
  if (a.chiT > 0) { drawKiSky(a, cx, cy, level, now); return; }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#120a18'; ctx.fill(); ctx.clip();
  if (level > 0) {
    const y = x => line + Math.sin(x * C.waveLen + now / C.waveMs) * C.wave * (level < 1 ? 1 : 0), g = ctx.createLinearGradient(0, cy + R, 0, cy - R);
    g.addColorStop(0, C.deep); g.addColorStop(1, C.high); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx - R, cy + R); for (let x = -R; x <= R; x++) ctx.lineTo(cx + x, y(x)); ctx.lineTo(cx + R, cy + R); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.top; ctx.lineWidth = 1; ctx.beginPath(); for (let x = -R; x <= R; x++) ctx.lineTo(cx + x, y(x)); ctx.stroke();
  }
  ctx.restore();
  kiEmblemLive(a, cx, cy, 26, level >= 1 ? cy - R * 2 : line, ready, now);
}
// THE KI DRAGON (assets/ki_dragon.png): the coiled dragon stands behind the hero for the first seconds of a release, the long
// one flies through the Ki button's little sky, and the sheet's emblem marks Ki in the HUD.
const KI_DRAGON = { sheet: 'assets/ki_dragon.png', stripW: 481, stripH: 85, coilW: 77, coilH: 124, coils: 7, coilMs: 110, coilIn: 260, coilLife: 5000, coilOut: 900, coilScale: 0.6, emblem: 64, slice: 3 };
function kiEmblem(cx, cy, size, lit) {
  const D = KI_DRAGON, im = img(D.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); if (!lit) ctx.filter = 'grayscale(1) brightness(0.75)';
  ctx.drawImage(im, D.coilW * D.coils, D.stripH, D.emblem, D.emblem, cx - size / 2, cy - size / 2, size, size); ctx.restore();
}
// the emblem on the HUD is alive: each Ki gain makes it jump. Once a release is ready it sways, pulses and glows with
// sparks circling it. Gold below the cup's surface (line), grey above.
function kiEmblemLive(a, cx, cy, size, line, ready, now) {
  const D = KI_DRAGON, im = img(D.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const chi = a.chi || 0; if (a.kiShown != null && chi > a.kiShown) a.kiPop = now; a.kiShown = chi;
  const pop = a.kiPop ? Math.max(0, 1 - (now - a.kiPop) / 180) : 0, lit = ready, half = size / 2;
  const sc = 1 + 0.03 * Math.sin(now / 420) + 0.2 * pop + (ready ? 0.07 * Math.sin(now / 150) : 0);
  const spin = ready ? Math.sin(now / 300) * 0.16 : Math.sin(now / 900) * 0.05;
  const art = () => ctx.drawImage(im, D.coilW * D.coils, D.stripH, D.emblem, D.emblem, -half, -half, size, size);
  ctx.save();
  if (lit) {
    ctx.globalCompositeOperation = 'lighter'; const r = 19 + 2 * Math.sin(now / 130), g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r); g.addColorStop(0, 'rgba(255,190,70,0.5)'); g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  }
  const draw = () => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin); ctx.scale(sc, sc); art(); ctx.restore(); };
  ctx.save(); ctx.filter = 'grayscale(1) brightness(0.7)'; draw(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(cx - size, line, size * 2, size * 2); ctx.clip(); draw(); ctx.restore();
  if (lit) for (let i = 0, n = 3; i < n; i++) {   // the sparks
    const an = now / 240 + i * Math.PI * 2 / n, r = 18 + Math.sin(now / 90 + i) * 1.2;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#ffe08a'; ctx.fillRect(Math.round(cx + Math.cos(an) * r) - 1, Math.round(cy + Math.sin(an) * r) - 1, 2, 2);
  }
  ctx.restore();
}
// THE KI SKY: during a release the cup is a window on the dragon flying through the clouds, with far clouds drifting behind
// it and near ones sweeping over it. It burns blue-white after a Ki Bomb is absorbed. The ring round it is the Ki left.
const KI_SKY = { scale: 0.34, x: -13, y: -13, wave: 2.2, waveLen: 44, waveMs: 150, bob: 1.5, far: { n: 3, ms: 70, y: [-11, -2, 8], col: 'rgba(255,255,255,0.65)' }, near: { n: 2, ms: 28, y: [-6, 6], col: '#ffffff' },
  sky: ['#2f6fd8', '#8fc8f0', '#ffe2a0'], surge: ['#16307e', '#3a8ae0', '#bff4ff'] };
function kiSkyClouds(cx, cy, L, now) {
  const R = KI_CUP.r, span = R * 2 + CLOUD[0].length + 6;
  ctx.fillStyle = L.col;
  for (let i = 0; i < L.n; i++) {
    const x = Math.round(cx - R - CLOUD[0].length + ((now / L.ms + i * span / L.n) % span)), y = Math.round(cy + L.y[i]);   // (it flies left, so the sky runs right)
    CLOUD.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') ctx.fillRect(x + rx, y + ry, 1, 1); });
  }
}
function drawKiSky(a, cx, cy, level, now) {
  const S = KI_SKY, D = KI_DRAGON, R = KI_CUP.r, cols = a.kiSurge ? S.surge : S.sky, im = img(D.sheet), sm = ctx.imageSmoothingEnabled;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(0, cy - R, 0, cy + R); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  kiSkyClouds(cx, cy, S.far, now);
  if (im && im.complete && im.naturalWidth) {
    const x0 = cx + S.x, y0 = cy + S.y + Math.sin(now / 420) * S.bob, n = Math.ceil((R * 2 + 4) / S.scale);
    ctx.imageSmoothingEnabled = true;
    for (let x = 0; x < n; x += D.slice) ctx.drawImage(im, x, 0, D.slice, D.stripH, x0 + x * S.scale, y0 + Math.sin(x / S.waveLen - now / S.waveMs) * S.wave, D.slice * S.scale + 0.4, D.stripH * S.scale);
    ctx.imageSmoothingEnabled = sm;
  }
  kiSkyClouds(cx, cy, S.near, now);
  ctx.restore();
  const ring = (k, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, R - 0.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); };
  ring(1, 'rgba(10,8,16,0.75)', 2.2); if (level > 0) ring(level, a.kiSurge ? '#9fe8ff' : '#ffd25a', 1.6);
}
// THE TRANSFORMATION: first the gathering (the world dims, light and pebbles are drawn in, a ring closes on the hero), then
// the burst (a pillar of light, a shockwave along the ground, speed lines, flying rock and dust).
const KI_TRANS = { gather: 700, burst: 900, dim: 0.55, rays: 18, pull: 96, pebbles: 10, ring: 80, pillar: 44, lines: 22, sparks: 30, rocks: 12, dust: 12 };
function drawKiGather(f) {
  const a = f.owner, T = KI_TRANS, k = f.t / f.dur, cx = Math.round(a.x), fy = Math.round(a.y), cy = fy - 14, r = rng(11), jig = Math.floor(f.t / 40) % 2 ? 1 : -1;
  ctx.save();
  ctx.fillStyle = `rgba(6,8,22,${T.dim * Math.min(1, k * 4)})`; ctx.fillRect(cx - 900, cy - 700, 1800, 1400);
  drawActor(a, performance.now());   // (the hero stays lit)
  const R = T.ring * (1 - k) + 10; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1 + k * 1.5; ctx.beginPath(); ctx.ellipse(cx, fy, R, R * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < T.pebbles; i++) {   // the ground lets go of its pebbles
    const an = r() * Math.PI * 2, d = 14 + r() * 24, up = 10 + r() * 22; ctx.fillStyle = i % 2 ? '#8a8478' : '#5e5a50';
    ctx.fillRect(Math.round(cx + Math.cos(an) * d) + (i % 3 ? jig : 0), Math.round(fy + Math.sin(an) * d * 0.4 - k * up), 2, 2);
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt'; ctx.lineWidth = 1.5;
  for (let i = 0; i < T.rays; i++) {   // light pouring in
    const an = r() * Math.PI * 2, q = (r() + k * 2.2) % 1, d = T.pull * (1 - q * q) + 4, len = 6 + q * 12, c = Math.cos(an), s = Math.sin(an) * 0.7;
    ctx.globalAlpha = Math.min(1, q * 3); ctx.strokeStyle = i % 3 ? '#ffd25a' : '#ffffff'; ctx.beginPath(); ctx.moveTo(cx + c * d, cy + s * d); ctx.lineTo(cx + c * (d + len), cy + s * (d + len)); ctx.stroke();
  }
  ctx.globalAlpha = 1; const cr = 4 + k * 18, g = ctx.createRadialGradient(cx, cy, 1, cx, cy, cr); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,214,110,0.55)'); g.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
  if (k > 0.6) { ctx.fillStyle = `rgba(255,240,190,${(k - 0.6) / 0.4 * 0.6})`; const w = 1 + (k - 0.6) * 10; ctx.fillRect(cx - w, fy - 300, w * 2, 300); }   // the first thread of the pillar
  ctx.restore();
}
function drawKiBurst(f) {
  const a = f.owner, T = KI_TRANS, k = f.t / f.dur, e = 1 - Math.pow(1 - k, 3), left = 1 - k, cx = Math.round(a.x), fy = Math.round(a.y), r = rng(23);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = left;
  for (const [q, col] of [[1, '#ffd25a'], [0.7, '#ffffff']]) { const R = (20 + e * CHI.reach * 1.3) * q; ctx.strokeStyle = col; ctx.lineWidth = 1 + left * 6; ctx.beginPath(); ctx.ellipse(cx, fy, R, R * 0.42, 0, 0, Math.PI * 2); ctx.stroke(); }   // the shockwave along the ground
  ctx.lineWidth = 0.5 + left * 2;
  for (let i = 0; i < T.lines; i++) {   // speed lines tearing outward
    const an = r() * Math.PI * 2, d = 30 + r() * 20 + e * 150, len = 8 + left * 26 + r() * 10, c = Math.cos(an), s = Math.sin(an) * 0.65;
    ctx.strokeStyle = i % 3 ? '#ffffff' : '#ffe08a'; ctx.beginPath(); ctx.moveTo(cx + c * d, fy - 14 + s * d); ctx.lineTo(cx + c * (d + len), fy - 14 + s * (d + len)); ctx.stroke();
  }
  ctx.globalAlpha = 1; const w = T.pillar * Math.pow(left, 1.6);   // the pillar of light, thinning fast
  for (const [q, col] of [[1, 'rgba(255,190,70,0.35)'], [0.6, 'rgba(255,236,170,0.7)'], [0.25, '#ffffff']]) { ctx.fillStyle = col; ctx.fillRect(cx - w * q, fy - 320, w * q * 2, 324); }
  ctx.restore();
}
function kiDragonCoil(a, y, age, now) {
  const D = KI_DRAGON, im = kiSheet(D.sheet, kiIsBlue(a)); if (!im || !im.complete || !im.naturalWidth) return;
  if (age >= D.coilLife) return;   // it stays for the first few seconds only
  const k = Math.min(1, age / D.coilIn), fade = Math.min(1, (D.coilLife - age) / D.coilOut), ga = ctx.globalAlpha, n = D.coils * 2 - 2, s = Math.floor(now / D.coilMs) % n, fr = s < D.coils ? s : n - s, dw = Math.round(D.coilW * D.coilScale), h = Math.round(D.coilH * D.coilScale * k), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = ga * fade;   // (it rises up out of the ground, breathes back and forth, and fades away)
  ctx.drawImage(im, fr * D.coilW, D.stripH, D.coilW, D.coilH, Math.round(a.x - dw / 2), Math.round(y) + 8 - h, dw, h);
  ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = ga;
}
// THE RELEASE'S AURA: the anime power-up flame (assets/ki_aura.png, 6 frames) burning behind the hero. White streaks shoot
// straight up through it and stepped arcs crackle round it; on release it flares huge and white, then settles.
const KI_RISE = { sheet: 'assets/ki_rise.png', cell: 96, cols: 8, frames: 32, frame: 50, scale: 0.8, feet: 76, fit: 1.55 };
const KI_AURA = { sheet: 'assets/ki_aura.png', cw: 80, ch: 84, frames: 6, frame: 90, foot: 3, fit: 0.58, tall: 0.56, w: 20, h: 38, flicker: 66, flare: 360 };
// in Ki form the hero themself changes: skin and clothes run gold, with a white rim and a glow that pulses
function kiFormFilter(now, surge) { if (surge) return `sepia(1) hue-rotate(170deg) saturate(2.2) brightness(${(1.25 + 0.1 * Math.sin(now / 70)).toFixed(2)}) drop-shadow(0 0 0.6px #ffffff) drop-shadow(0 0 3px rgba(90,190,255,0.95))`; return `sepia(0.6) saturate(2) brightness(${(1.2 + 0.1 * Math.sin(now / 90)).toFixed(2)}) drop-shadow(0 0 0.6px #fff6c8) drop-shadow(0 0 2.5px rgba(255,190,60,0.95))`; }
// energy rising from the feet, over the flame and behind the hero (Aura38 by Soluna Software, CC0, recoloured and pixelated)
function kiRise(a, cx, base, now, flameW) {
  const R = KI_RISE, im = kiSheet(R.sheet, kiIsBlue(a)); if (!im || !im.complete || !im.naturalWidth) return;
  const n = Math.floor(now / R.frame) % R.frames, s = R.cell * R.scale, w = flameW * R.fit;   // (as wide as the flame around it)
  ctx.drawImage(im, (n % R.cols) * R.cell, Math.floor(n / R.cols) * R.cell, R.cell, R.cell, Math.round(cx - w / 2), Math.round(base - R.feet * R.scale), w, s);
}
// THE BLUE FLAME (2026-12-24, the user: "when absorbing ki bomb aura sprite needed to turn blue it stayed orange"): it turned by a
// canvas filter, which PERFORMANCE = Fast skips and some phones don't have, and only after the bomb was in. Now the flame, the rising
// energy and the dragon have blue sheets of their own, made once from the orange ones (red and blue swapped, a little lighter), and
// they are used from the moment the bomb starts to sink in.
const KI_BLUE = {};
function kiSheet(path, blue) {
  const im = img(path); if (!blue || !im || !im.complete || !im.naturalWidth) return im;
  if (KI_BLUE[path]) return KI_BLUE[path];
  try {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const q = g.getImageData(0, 0, c.width, c.height), d = q.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const r = d[i], b = d[i + 2]; d[i] = b; d[i + 1] = Math.min(255, d[i + 1] * 0.85 + r * 0.22); d[i + 2] = Math.max(r, b); }
    g.putImageData(q, 0, 0); Object.defineProperty(c, 'complete', { value: true }); c.naturalWidth = c.width; c.naturalHeight = c.height;
    return (KI_BLUE[path] = c);
  } catch (e) { return im; }
}
const kiIsBlue = a => !!(a && (a.kiSurge || (a.cannonCharge && a.cannonCharge.over)));
function kiAura(a, y, behind, now) {
  const A = KI_AURA, surge = a.kiSurge, blue = kiIsBlue(a), age = now - (a.chiAt || 0), flare = Math.max(0, 1 - age / A.flare, surge ? 1 - (now - a.kiSurgeAt) / KI_SURGE.flare : 0), ending = a.chiT < 700, f = Math.floor(now / A.flicker);
  if (ending && f % 2) return;   // it stutters out
  const cx = Math.round(a.x), base = Math.round(y) + 3, S = (surge ? 1.25 : 1) + flare * 0.7, W = A.w * S, H = A.h * S, r = rng(f * 7 + 3), box = (x, y0, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y0, w, h); };
  ctx.save();
  if (behind) {
    kiDragonCoil(a, y, age, now);   // (behind the flame, so it rises out of the fire)
    const im = kiSheet(A.sheet, blue), dw = A.cw * S * A.fit, dh = A.ch * S * A.tall, sm = ctx.imageSmoothingEnabled;   // the flame
    if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.floor(now / A.frame) % A.frames * A.cw, 0, A.cw, A.ch, Math.round(cx - dw / 2), Math.round(base + A.foot - dh), Math.round(dw), Math.round(dh)); kiRise(a, cx, base, now, dw); ctx.imageSmoothingEnabled = sm; }
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, base - 2, 2, cx, base - 2, W * 1.3); g.addColorStop(0, blue ? 'rgba(90,190,255,0.5)' : 'rgba(255,170,60,0.45)'); g.addColorStop(1, blue ? 'rgba(60,140,255,0)' : 'rgba(255,120,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, base, W * 1.3, W * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 0; i < 9; i++) {   // white streaks tearing upward
      const q = ((now / 240) + i * 0.37) % 1, x = cx + Math.round((r() - 0.5) * W * 1.7), len = 4 + r() * 8;
      box(x, Math.round(base - q * H - len), 1, len, i % 3 ? (blue ? '#ffffff' : '#fffbe0') : blue ? '#9fe8ff' : '#ffe08a');
    }
    if (flare > 0) { ctx.globalAlpha = flare * 0.8; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, base - H * 0.45, W * 0.9, H * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }   // the flash of the release
    ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 1;
    for (let i = 0; i < 2 + (f % 3 === 0 ? 2 : 0); i++) {   // stepped arcs
      let x = cx + Math.round((r() - 0.5) * W * 2.1), yy = base - Math.round(r() * H * 0.45); ctx.beginPath(); ctx.moveTo(x, yy);
      for (let k = 0; k < 5; k++) { if (k % 2) x += Math.round((r() - 0.5) * 12); else yy -= 4 + Math.round(r() * 6); ctx.lineTo(x, yy); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

;
// ==== js/wellquest.js ====
'use strict';
// THE WELL ON WINDMILL HILL: a side quest that ends with a second partner, the LOYAL WOLF (pet.js: the same system as
// the hound, and both walk with you at once). Something is whimpering at the bottom of the well:
//   1 hear it at the well · 2 ask Washer Bree in Mossbrook for rope · 3 clear the beasts that are prowling the Fields
//   4 lower the rope, and what has been keeping the pup down there comes up instead · 5 pull the pup out
// pr.wellq = { step, n }. Step numbers: 0 unheard, 1 need rope, 2 hunting, 3 ready to lower, 4 fighting, 5 pup, 6 done.
const WELLQ = { hunt: 15, near: 38, lurker: { hp: 3.5, minHp: 900, rank: 3 } };
const wellQ = pr => pr.wellq || (pr.wellq = { step: 0, n: 0 });
function wellNear(w) {
  const p = w.player; let best = null, bd = WELLQ.near;
  if (w._mhOf !== w.objects) { w._mhOf = w.objects; w._mhWells = w.objects.filter(o => o.landmark === 'Windmill Hill' && o.bank === '042'); }   // (found again only when the object list is replaced)
  const wells = w._mhWells;
  for (const o of wells) { const d = Math.hypot(o.x - p.x, o.bottom - p.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
const wellDialog = (game, first, pages, done) => { const m = dialogMenu('The Old Well', first, null); m.pages = pages; m.onDone = done; game.openMenu(m); };
// Enter beside a Windmill Hill well (main.js)
function wellInteract(game, w) {
  const pr = game.profile, Q = wellQ(pr), o = wellNear(w); if (!o || Q.step >= 6) return false;
  if (Q.step === 0) wellDialog(game, 'You lean over the stones. Far below, something whimpers.', ['It sounds small. And cold. The rope here rotted away long ago.', 'The washerwomen of Mossbrook will have rope, if you ask.'], () => { Q.step = 1; game.save(); });
  else if (Q.step === 1) game.openDialog('The Old Well', 'The whimpering goes on. You need rope. Washer Bree, in Mossbrook.', null);
  else if (Q.step === 2) game.openDialog('The Old Well', `The beasts are still prowling near here. Bree said to clear them first (${Q.n}/${WELLQ.hunt}).`, null);
  else if (Q.step === 3) wellDialog(game, 'You tie off Bree\'s line and let it down.', ['It goes taut. Something has hold of it. Something much bigger than a pup.'], () => { Q.step = 4; game.save(); wellLurker(game, w, o); });
  else if (Q.step === 4) { if (!w.actors.some(a => a.wellBoss && !a.dead)) wellLurker(game, w, o); else return false; }
  else if (Q.step === 5) wellDialog(game, 'The line comes up light. A grey pup is clinging to it, all ribs and eyes.', ['It looks at you for a long moment. Then it shakes itself dry and sits at your heel.'], () => {
    Q.step = 6; pr.wolf = pr.wolf || { lv: 1, xp: 0, pts: 1, sk: {}, card: null }; petOf(pr, 'wolf'); spawnDog(w, w.player, 'wolf');
    game.toast('The LOYAL WOLF joins you! It fights beside your hound. Press N, then Tab to train it', '#ffd27a'); game.gainExp(Math.round(expNeed(pr.lv || 1) * 0.5)); game.save();
  });
  return true;
}
function wellLurker(game, w, o) {
  const p = w.player, Z = ZONES[0], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], at = findOpen(w, o.x + 40, o.bottom + 10), L = WELLQ.lurker;
  const m = makeMonster(sp, L.rank, at.x, at.y);
  Object.assign(m, { boss: true, wellBoss: true, heavy: true, scale: 1.6, label: 'Well Lurker', home: { x: at.x, y: at.y } }); giveWildKit(m);
  m.maxHp = m.hp = Math.round(Math.max(L.minHp, p.maxHp * L.hp)); w.actors.push(m);
  w.rings.push({ x: at.x, y: at.y, r: 40, t: 0, col: '#8fd8ff' }); w.shake = Math.max(w.shake || 0, 5); game.toast('The WELL LURKER climbs out!', '#ff9a7a');
}
function wellBossKill(game) { const pr = game.profile, Q = wellQ(pr); if (Q.step === 4) { Q.step = 5; game.toast('The line slackens. Go back to the well.', '#ffe9a8'); game.save(); } }
// the hunt, from the same kill events as the contracts (quests.js)
function wellEvent(game, type, info) {
  const Q = wellQ(game.profile); if (Q.step !== 2 || type !== 'kill' || info.zone !== 0) return;
  if (++Q.n >= WELLQ.hunt) { Q.step = 3; game.toast('The Fields are quiet. Go back to the well with the rope.', '#ffe9a8'); game.save(); }
}
// Washer Bree, in Mossbrook (townlife.js)
function wellTalk(game, a) {
  const Q = wellQ(game.profile); if (Q.step !== 1 || a.label !== 'Washer Bree') return false;
  game.openDialog(a.label, `A pup down the old well? Take my spare line. But the beasts up there will have your throat while you are tying knots. Clear ${WELLQ.hunt} of them first.`, null);
  Q.step = 2; Q.n = 0; game.save(); return true;
}
// walking up to the well the first time, and the line in the tracker
function wellTick(game, w) {
  wellsPlace(w);
  const pr = game.profile; if (!pr || wellQ(pr).step >= 6) return;
  const o = wellNear(w), on = !!o; if (on && !w._wellHere) game.toast(pr.wellq.step === 0 ? 'A faint whimper comes from the well. Press Enter.' : 'The old well. Press Enter.', '#ffe9a8'); w._wellHere = on;
}
function wellTracker(game, y) {
  const pr = game.profile, Q = pr && pr.wellq; if (!Q || !Q.step || Q.step >= 6) return y;
  const line = [null, 'Ask Washer Bree in Mossbrook for rope', `Clear the Verdant Fields ${Q.n}/${WELLQ.hunt}`, 'Take the rope back to the well', 'Defeat the Well Lurker', 'Pull the pup out of the well'][Q.step];
  text('◆ The Well on Windmill Hill', VW - 8, y, '#8fd8ff', 7.5, 'right'); text(line, VW - 8, y + 10, '#fff4d8', 6.6, 'right');
  return y + 22;
}
// THE WILD WELLS: every well out in the zones can be tried again 24 in-game hours after the last time (pr.wells[key] = when), and shows a "!" while it
// can. What's down there is settled by the well and the day, so coming back can't change it. Three things can come up: a lost
// PET (it takes a Rope from the Grocer, used up; without one the well keeps it for you to come back), a CARD from F to A, or GOLD
// AND FOOD, with a boss that climbs out after them. Mostly it's just cold water.
const WELLS = { bank: '042', near: 34, pet: 0.1, card: 0.2, boss: 0.2, gold: [80, 40], food: ['bread', 'berry', 'carrot', 'tomato'], bossHp: 3, zones: [1, 2] };
const wellKey = o => `${Math.round(o.x)},${Math.round(o.y)}`;
const wellClock = pr => (pr.day || 0) * DAY.len + (pr.clock || 0);
// how long until a well can be tried again (older saves kept the day number, not the time)
function wellWait(pr, key) { const v = (pr.wells || {})[key]; if (v == null) return 0; return Math.max(0, (v < 1e5 ? v * DAY.len : v) + DAY.len - wellClock(pr)); }
// Twilight Grove and the Skyreach Isles came with no wells: one in each of their areas (the same spot every visit)
function wellsPlace(w) {
  if (w.wellsPut || !w.overworld) return; w.wellsPut = true; w.wildWells = null;
  REGIONS.forEach(R => { if (!WELLS.zones.includes(R.zone)) return; const r = rng(hashStr(`well${R.key}${WORLD_SEED}`));
    for (let k = 0; k < 80; k++) { const x = (R.ox + 4 + r() * (R.w - 8)) * T, y = (R.oy + 5 + r() * (R.h - 9)) * T; if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x - 16, y) || w.blocked(x + 16, y) || w.blocked(x, y - 16) || w.blocked(x, y + 12)) continue;
      const o = makeMapObject([42, 0, Math.round(x), Math.round(y), true]); if (o) w.objects.push(o); break; }
  });
}
const wildWells = w => w.wildWells || (w.wildWells = w.objects.filter(o => o.bank === WELLS.bank && !inTown(o.x) && regionAt(o.x).zone >= 0));
function wellOpen(game, o) { if (!o || o.bank !== WELLS.bank) return false; const w = game.world, pr = game.profile; return !!(pr && w && w.overworld && !w.interior && wildWells(w).includes(o) && !wellWait(pr, wellKey(o))); }
function wildWellNear(w) { const p = w.player; let best = null, bd = WELLS.near; for (const o of wildWells(w)) { const d = Math.hypot(o.x - p.x, o.bottom - p.y); if (d < bd) { bd = d; best = o; } } return best; }
// Enter beside a wild well (main.js)
function wellLuck(game, w) {
  if (!w.overworld) return false; const o = wildWellNear(w); if (!o) return false;
  const pr = game.profile, day = sideToday(pr), key = wellKey(o); pr.wells = pr.wells || {};
  if (wellWait(pr, key)) { game.toast(`Nothing more down there yet. Try again in ${Math.ceil(wellWait(pr, key) / (DAY.len / 24))} hours`, '#c9c1a8'); return true; }
  const r = hashStr(`${key}:${day}`) % 1000 / 1000, Z = WELLS, pet = !pr.wolf ? 'wolf' : !pr.drake ? 'drake' : null, zone = regionAt(o.x).zone, used = () => { pr.wells[key] = wellClock(pr); game.save(); };
  if (r < Z.pet && pet) {
    if (!((pr.items || {}).rope > 0)) { game.openDialog('The Old Well', 'Something is alive down there, far below. You would need a Rope to reach it. The Grocer sells them.', null); return true; }
    addItem(pr, 'rope', -1); used();
    if (pet === 'wolf') { wellQ(pr).step = 6; pr.wolf = { lv: 1, xp: 0, pts: 1, sk: {}, card: null }; petOf(pr, 'wolf'); spawnDog(w, w.player, 'wolf'); game.toast('You pull a grey pup out of the well: the LOYAL WOLF joins you!', '#ffd27a'); }
    else giveDrakeEgg(game);
    return true;
  }
  if (r < Z.pet + Z.card) { used(); const c = rwCard(ZONES[zone].mobs.filter(id => D.monsters[id]), rareGate(randi(0, 5))); game.pickup({ kind: 'card', item: c }); game.toast(`The bucket comes up with a card: ${cardName(c)} (${rankStr(c)})`, '#ffd27a'); return true; }
  if (r < Z.pet + Z.card + Z.boss) {
    used(); const g = Z.gold[0] + Z.gold[1] * zone * 3 + randi(0, Z.gold[1]), food = pick(Z.food); pr.gold = (pr.gold || 0) + g; addItem(pr, food, 2); floatText(w, o.x, o.bottom - 44, `+${g} G`, '#ffd23f', 10);
    const R = regionAt(o.x), at = findOpen(w, o.x + 44, o.bottom + 8), m = makeMonster(pick(ZONES[zone].mobs.filter(id => D.monsters[id])), Math.min(9, areaRank(R) + 1), at.x, at.y);
    Object.assign(m, { boss: true, wellGuard: true, heavy: true, scale: 1.5, label: 'Well Lurker', home: { x: at.x, y: at.y }, region: zone, area: R.key }); giveWildKit(m); m.maxHp = m.hp = Math.round(m.maxHp * Z.bossHp); w.actors.push(m);
    w.rings.push({ x: at.x, y: at.y, r: 40, t: 0, col: '#8fd8ff' }); w.shake = Math.max(w.shake || 0, 5); game.toast(`${g} G and ${ITEMS[food].name}… and something climbs out after them!`, '#ff9a7a'); return true;
  }
  used(); game.toast('Only cold water. Try again another day', '#c9c1a8'); return true;
}

;
// ==== js/sidequests.js ====
'use strict';
// SIDE QUESTS: a story for a landmark in each zone past the first (the first has the well, wellquest.js). Each is a list
// of steps; a person in the town beyond the zone hands it out, and each ends in something found nowhere else.
//   THE LANTERNS GO OUT (Twilight Grove)  Lamplighter Ves   the Sunken Cloister   a card: Lantern Soul
//   THE DEAD ENGINE     (Skyreach Isles)    Foundrywoman Hale the Old Foundry       a weapon: the Foundry Maul
//   THE PURPLE MITTEN   (Frozen Abyss)    Tam Two-Mittens   the Frozen Leviathan  a title and the Frost Charm
//   THE CROOKED GATE    (Verdant Fields)  Old Corvin        the dark teleporters  an S rank buff card and coins
// Steps: talk (to a person, by name) · visit (walk up to a landmark) · hunt (n kills in a zone) · evil (n evil NPCs beaten, evilgate.js) · boss (rises at a
// landmark, with a Guardian's kit, bosses.js). pr.sq = { id: { step, n } }; a quest not in pr.sq has not started.
const SIDE_QUESTS = [
  { id: 'lanterns', name: 'The Lanterns Go Out', lv: 18, zone: 1, town: 1, giver: 'Lamplighter Ves', steps: [
    { type: 'talk', who: 'Lamplighter Ves', say: ['Three lamps went dark last night. I lit them again. They went dark again, and the oil was still full.', 'Something is drinking the light. It comes from the old cloister in the Grove. Would you look?'], hint: 'Talk to Lamplighter Ves in Duskhollow' },
    { type: 'visit', lm: 'The Sunken Cloister', say: ['Every candle stub here has burned out from the inside.', 'Pale wicks hang in the air between the pillars. They were waiting for someone to come.'], hint: 'Go to the Sunken Cloister in Twilight Grove' },
    { type: 'hunt', zone: 1, n: 20, say: 'The wicks scatter into the woods. Thin them out.', hint: 'Hunt the wicks in Twilight Grove' },
    { type: 'boss', lm: 'The Sunken Cloister', label: 'The Wick Wraith', kit: 'unseen', hint: 'Return to the Sunken Cloister', say: 'The last of the light gathers into a shape.' },
    { type: 'talk', who: 'Lamplighter Ves', say: ['The lamps are holding. All of them.', 'This was burning in the Wraith, wasn\'t it? Keep it. A soul like that wants to stay lit.'], hint: 'Tell Lamplighter Ves' },
  ], reward(game) { game.pickup({ kind: 'card', item: makeCard('lanternsoul', 6), force: true }); return 'the LANTERN SOUL card, found nowhere else'; } },
  { id: 'engine', name: 'The Dead Engine', lv: 32, zone: 2, town: 2, giver: 'Foundrywoman Hale', steps: [
    { type: 'talk', who: 'Foundrywoman Hale', say: ['One of the old engines out in the Depths stopped last week. They never stop. Not in my family\'s memory.', 'Go and see what stopped it. I will have the tools ready.'], hint: 'Talk to Foundrywoman Hale in Cloudhold' },
    { type: 'visit', lm: 'The Old Foundry', say: ['The great gears have seized, packed with ash and chewed metal.', 'Whatever did this has been feeding here. Its young are everywhere.'], hint: 'Go to the Old Foundry in the Skyreach Isles' },
    { type: 'hunt', zone: 2, n: 25, say: 'Clear them out of the Depths so the engine can be opened.', hint: 'Clear the Skyreach Isles' },
    { type: 'boss', lm: 'The Old Foundry', label: 'The Engine Heart', kit: 'molten', hint: 'Return to the Old Foundry', say: 'The engine shudders. Something inside it opens its eyes.' },
    { type: 'talk', who: 'Foundrywoman Hale', say: ['I heard it from here. It is turning again.', 'Its core was still hot, so I poured it. This maul is the only one there will ever be. Take it.'], hint: 'Tell Foundrywoman Hale' },
  ], reward(game) {
    const pr = game.profile, g = makeGear('weapon', Math.min(9, (pr.lv >= 45 ? 8 : 7)), pr.cls);
    g.name = 'Foundry Maul'; g.unique = true; for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * 1.3);
    game.pickup({ kind: 'gear', item: g }); return 'the FOUNDRY MAUL, a one-of-a-kind weapon';
  } },
  { id: 'mitten', name: 'The Purple Mitten', lv: 48, zone: 3, town: 3, giver: 'Tam Two-Mittens', steps: [
    { type: 'talk', who: 'Tam Two-Mittens', say: ['I lost a mitten in the Crystal Garden. It is purple now. It was not purple before.', 'Auntie says leave it. But it moved. Mittens do not move. Please?'], hint: 'Talk to Tam Two-Mittens in Frostmere' },
    { type: 'visit', lm: 'The Crystal Garden', say: ['There it is, frozen into a crystal, glowing faintly.', 'A trail of the same purple runs off across the ice, toward the bones.'], hint: 'Go to the Crystal Garden in the Frozen Abyss' },
    { type: 'visit', lm: 'The Frozen Leviathan', say: ['The trail ends under the great skeleton.', 'The ice is thin here, and something below it is breathing. The creatures of the Abyss have felt it too.'], hint: 'Follow the trail to the Frozen Leviathan' },
    { type: 'hunt', zone: 3, n: 25, say: 'They are all coming here. Thin them before it wakes.', hint: 'Hold back the Frozen Abyss' },
    { type: 'boss', lm: 'The Frozen Leviathan', label: 'The Sleeper Beneath', kit: 'glacier', hint: 'Return to the Frozen Leviathan', say: 'The ice splits. The mitten was only ever a lure.' },
    { type: 'talk', who: 'Tam Two-Mittens', say: ['You found it! It is very cold. And very purple. I love it.', 'Auntie says to give you this. It was for the winter, but she says you have had enough winter.'], hint: 'Bring the mitten to Tam' },
  ], reward(game) { game.profile.frostCharm = true; return 'the FROST CHARM (slows and freezes wear off fast) and a new title'; } },
  { id: 'crooked', name: 'The Crooked Gate', lv: 4, zone: 0, town: 0, giver: 'Old Corvin', steps: [
    { type: 'talk', who: 'Old Corvin', say: ['Something has been tearing holes in the Fields. Purple ones. I walked into one by mistake, and I do not make mistakes.', 'There was a robed figure on the far side with a beast at heel, and they were expecting someone. Step through the next one you find and put a stop to three of them.'], hint: 'Talk to Old Corvin in Mossbrook' },
    { type: 'evil', n: 3, say: 'Find a dark teleporter out in the zones and step on it.', hint: 'Beat evil NPCs through dark teleporters' },
    { type: 'talk', who: 'Old Corvin', say: ['Three of them, and you walked back out. The holes have been quieter since.', 'One of them dropped this on my step, the day I got home. I have no use for it. You do.'], hint: 'Tell Old Corvin' },
  ], reward(game) { game.pickup({ kind: 'card', item: makeCard(pick(SUPPORT_CARDS), 6), force: true }); game.profile.coins = (game.profile.coins || 0) + 5; return 'an S rank buff card and 5 summon coins'; } },
];
SPECIES.lanternsoul = { name: 'Lantern Soul', arcana: true, sig: 'mana', trait: 'Keeper of Lamps', spell: Object.assign({}, SPECIES[ARCANA_CARDS.find(id => SPECIES[id].spell.el === 'holy')].spell, { n: 'Lantern Soul', d: 'The Wick Wraith\'s stolen light, let go all at once' }) };
const SQ_NEAR = 130, sqOf = (pr, id) => (pr.sq = pr.sq || {})[id];
const sqStep = (pr, Q) => { const S = sqOf(pr, Q.id); return S && S.step < Q.steps.length ? Q.steps[S.step] : null; };
const sqDone = (pr, id) => { const Q = SIDE_QUESTS.find(q => q.id === id), S = sqOf(pr, id); return !!S && S.step >= Q.steps.length; };
const sqSpots = (w, Q, lm) => { const L = (w.landmarks || []).filter(l => l.z === Q.zone); const named = L.filter(l => l.name === lm); return named.length ? named : L; };   // (a world without that piece: any landmark of the zone)
function sqAdvance(game, Q) {
  const pr = game.profile, S = sqOf(pr, Q.id); S.step++; S.n = 0;
  const st = sqStep(pr, Q);
  if (!st) {
    const what = Q.reward(game), gold = Math.round(1500 * (Q.zone + 1)); pr.gold = (pr.gold || 0) + gold; game.gainExp(expNeed(pr.lv || 1));
    game.toast(`★ ${Q.name} complete! ${what}, ${gold} G`, '#ffd23f');
  } else if (st.type === 'hunt' || st.type === 'evil') game.toast(st.say, '#ffe9a8');
  game.save();
}
function sqDialog(game, name, lines, then) { const m = dialogMenu(name, lines[0], null); m.pages = lines.slice(1); m.onDone = then; game.openMenu(m); }
// a townsperson: starts a quest or takes the next step (townlife.js)
function sqTalk(game, a) {
  const pr = game.profile;
  for (const Q of SIDE_QUESTS) {
    const S = sqOf(pr, Q.id);
    if (!S && Q.giver === a.label) {
      if ((pr.lv || 1) < Q.lv) { game.openDialog(a.label, `${a.line} (Come back at level ${Q.lv}: I may have need of you then.)`, null); return true; }
      pr.sq[Q.id] = { step: 0, n: 0 };
    }
    const st = sqStep(pr, Q); if (!st || st.type !== 'talk' || st.who !== a.label) continue;
    sqDialog(game, a.label, st.say, () => sqAdvance(game, Q)); return true;
  }
  return false;
}
// each world frame: reaching a landmark, and the boss rising there
function sqTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.overworld) return;
  if (pr.frostCharm && p.status) { if (p.status.slow > 700) p.status.slow = 700; if (p.status.freeze > 700) p.status.freeze = 700; }
  if (game.menu) return;
  for (const Q of SIDE_QUESTS) {
    const st = sqStep(pr, Q); if (!st || (st.type !== 'visit' && st.type !== 'boss')) continue;
    const at = sqSpots(w, Q, st.lm).find(l => Math.hypot(l.x - p.x, l.y - p.y) < SQ_NEAR); if (!at) continue;
    if (st.type === 'visit') { sqDialog(game, Q.name, st.say, () => sqAdvance(game, Q)); return; }
    if (!w.actors.some(a => a.sqBoss === Q.id && !a.dead)) { sqBoss(game, w, Q, st, at); return; }
  }
}
function sqBoss(game, w, Q, st, at) {
  const p = w.player, Z = ZONES[Q.zone], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], o = findOpen(w, at.x, at.y), m = makeMonster(sp, Z.ranks[1], o.x, o.y);
  Object.assign(m, { boss: true, sqBoss: Q.id, heavy: true, scale: 1.8, home: { x: o.x, y: o.y } });
  m.maxHp = m.hp = Math.round(Math.max(m.maxHp * 7, p.maxHp * 5)); m.atk *= 1.4;
  giveKit(m, st.kit); m.label = st.label; w.actors.push(m);
  w.rings.push({ x: o.x, y: o.y, r: 50, t: 0, col: '#ffd27a' }); w.shake = Math.max(w.shake || 0, 6); game.toast(st.say, '#ff9a7a');
}
function sqBossKill(game, m) { const Q = SIDE_QUESTS.find(q => q.id === m.sqBoss), st = Q && sqStep(game.profile, Q); if (st && st.type === 'boss') sqAdvance(game, Q); }
function sqEvent(game, type, info) {
  if (type === 'evil') { for (const Q of SIDE_QUESTS) { const st = sqStep(game.profile, Q); if (st && st.type === 'evil' && ++sqOf(game.profile, Q.id).n >= st.n) sqAdvance(game, Q); } return; }
  if (type !== 'kill') return;
  for (const Q of SIDE_QUESTS) { const st = sqStep(game.profile, Q); if (!st || st.type !== 'hunt' || info.zone !== st.zone) continue; const S = sqOf(game.profile, Q.id); if (++S.n >= st.n) sqAdvance(game, Q); }
}
function sqTracker(game, y) {
  const pr = game.profile; if (!pr) return y;
  for (const Q of SIDE_QUESTS) {
    const st = sqStep(pr, Q); if (!st) continue; const S = sqOf(pr, Q.id);
    text(`◆ ${Q.name}`, VW - 8, y, '#8fd8ff', 7.5, 'right'); text(st.n ? `${st.hint} ${S.n}/${st.n}` : st.hint, VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22;
  }
  return y;
}

// ---------------------------------------------------------------- the hollow trees
// THE TREE FOLK: the giant trees have doors (object bank 46, frames 2 and 3), and someone lives in each: a person picked
// from the world seed. Walk in at the trunk (tentfolk.js) and they ask a small favour, a new one each day; do it and they pay 10
// summon coins, enough for a ×10 summon. pr.trees = { key: { day, kind, need, have, state } }, state 0 asked for
// nothing yet, 1 on the job, 2 paid.
const TREE_FOLK = [['101', 'Mira the Wanderer'], ['102', 'Tinker Pip'], ['106', 'Archivist Lena'], ['108', 'Granny Mae'], ['110', 'Little Rosa'], ['112', 'Ranger Faye'], ['114', 'Priestess Sera'], ['117', 'Sister Agnes'], ['118', 'Old Mariner'], ['124', 'Hermit Grumm'], ['125', 'Weaver Ilse'], ['126', 'Veteran Kord']];
const TREE_JOBS = {
  hunt:  { need: 20, ask: 'The beasts outside have been scratching at my door all night. Thin them out? Twenty should do it.', hint: n => `Defeat 20 monsters (${n}/20)` },
  chest: { need: 2, ask: 'I hear the Wilds are full of old chests. Crack open two for me and tell me what the world has been hiding.', hint: n => `Open 2 treasure chests (${n}/2)` },
  mini:  { need: 1, ask: 'Something big has been stamping about out there and my teacups keep falling. Bring down a mini boss for me.', hint: n => `Defeat a mini boss (${n}/1)` },
  cave:  { need: 1, ask: 'There is a hole in the sky again. I can hear it from in here. Go in and finish what is at the bottom of it.', hint: n => `Beat a black hole's boss (${n}/1)` },
  food:  { need: 6, ask: 'The larder is bare, and I do not go out. Six bits of food would see me through. Crops, bread, anything.', hint: () => 'Bring 6 food to the tree' },
};
const TREE_PAY = 10, treeKey = o => `${o.x}:${o.bottom}`;
function treeState(pr, key) {
  const T = pr.trees || (pr.trees = {}), today = dayNo(); let S = T[key];
  if (!S || S.day !== today) {
    const r = seededRng((WORLD_SEED ^ (today * 7919)) + key.split(':').reduce((a, b) => a * 31 + +b, 0)), kinds = Object.keys(TREE_JOBS), kind = kinds[Math.floor(r() * kinds.length)];
    S = T[key] = { day: today, kind, need: TREE_JOBS[kind].need, have: 0, state: 0 };
  }
  return S;
}
const treePerson = key => TREE_FOLK[Math.abs(key.split(':').reduce((a, b) => (a * 31 + Math.round(+b) + WORLD_SEED) | 0, 7)) % TREE_FOLK.length];
// walking in at the trunk (tentfolk.js)
function treeInteract(game, w, o) {
  const key = treeKey(o), [npc, label] = treePerson(key), f = objRec('046', o.fi);
  if (!MAPS.int_home1 || !D.npcs[npc]) return false;
  const cx = o.x + f[4] + f[2] / 2, out = findOpen(w, cx, o.bottom + 22);   // (you come back out on open ground below the door)
  enterHouse(game, { key: 'int_home1', role: 'tree', npc, label, treeKey: key, place: `${label}'s Tree`, x: out.x, y: out.y - 16 });
  return true;
}
// talking to whoever lives there (world.js townInteract)
function treeTalk(game, w, a) {
  if (a.role !== 'tree' || !w.door) return false;
  const pr = game.profile, S = treeState(pr, w.door.treeKey), J = TREE_JOBS[S.kind];
  if (S.state === 2) { game.openDialog(a.label, 'Thank you again. Come by tomorrow, I am sure to need something.', null); return true; }
  if (S.state === 0) { S.state = 1; game.openDialog(a.label, `${J.ask} I can pay in summon coins, ${TREE_PAY} of them.`, null); game.save(); return true; }
  if (S.kind === 'food' && !payFood(pr, S.need)) { game.openDialog(a.label, `Six bits of food, if you can. You are carrying ${edibleCount(pr)}.`, null); return true; }
  if (S.kind !== 'food' && S.have < S.need) { game.openDialog(a.label, `Still at it? ${J.hint(S.have)}.`, null); return true; }
  S.state = 2; pr.coins = (pr.coins || 0) + TREE_PAY; game.openDialog(a.label, `Just what I needed. Here: ${TREE_PAY} summon coins, as promised. Spend them well.`, null);
  game.toast(`★ +${TREE_PAY} summon coins: enough for a ×10 summon!`, '#ffd23f'); game.save(); return true;
}
function treeEvent(game, type, info) {
  const T = game.profile.trees; if (!T) return;
  for (const k in T) { const S = T[k]; if (S.state !== 1 || S.day !== dayNo()) continue;
    if ((S.kind === 'hunt' && type === 'kill') || (S.kind === 'mini' && type === 'kill' && info.mini) || S.kind === type) S.have = Math.min(S.need, S.have + 1); }
}
function treeTracker(game, y) {
  const T = game.profile && game.profile.trees; if (!T) return y;
  for (const k in T) { const S = T[k]; if (S.state !== 1 || S.day !== dayNo()) continue;
    const ready = S.kind !== 'food' && S.have >= S.need; text('◆ A Favour for the Tree Folk', VW - 8, y, '#8fffd0', 7.5, 'right'); text(ready ? 'Go back to the tree for your coins' : TREE_JOBS[S.kind].hint(S.have), VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22; }
  return y;
}

;
// ==== js/kibomb.js ====
'use strict';
// KI BOMB: the ultimate technique, an SSS+ Ki card that only comes to someone who has learned Ki (kiBombGrant). Hold the
// spell's key and a giant sphere gathers overhead through 4 charge levels; let go and it is hurled at the nearest foe,
// or ahead of you, and detonates. Every hit is a guaranteed critical. A level is a bigger sphere, a wider blast and far
// more damage. Knocked out of the charge, it is lost. In Ki form it charges twice as fast, and if you keep holding once it
// is full the sphere sinks into you instead: KI SURGE (chi.js). The art is assets/ki_bomb.png: row 0 gathering, row 1 the swirling
// sphere, row 2 the blast. The charge itself runs on a.cannonCharge with c.bomb set (cannonChargeTick, combat.js).
const KIB = {
  card: 'kibomb', max: 3500, min: 300, fly: 420, frame: 110, rise: 24, kiRate: 2, absorb: 1200,
  absorbWord: { at: 3500, s: 'ABSORBING KI', col: '#9fe8ff' },
  words: [{ at: 0, s: 'KI GATHERING', col: '#9fe8ff' }, { at: 1000, s: 'KI RISING', col: '#6ac8ff' }, { at: 2000, s: 'KI OVERFLOWING', col: '#ffd23f' }, { at: 3000, s: 'MAXIMUM CHARGE', col: '#ffffff' }],
  power: [1.6, 2.6, 4, 6], radius: [70, 90, 115, 150], launch: [260, 300, 340, 400],
  shout: [['KI BOMB', '#9fe8ff'], ['GREAT KI BOMB', '#bff4ff'], ['ULTIMATE KI BOMB', '#ffe08a'], ['FINAL KI BOMB', '#ffffff']],
  sheet: 'assets/ki_bomb.png', cell: 128, cellH: 120, blastW: 176, blastY: 78,
};
ARCH.ultimate = { name: 'Ultimate', pow: 1.5, mp: 60, cd: 30000, desc: 'gathers a giant sphere and hurls it' };
SPECIES.kibomb = {
  name: 'Ki Bomb', arcana: true, ki: true, sig: 'brutal', trait: 'Overflowing Ki',
  sigs: [['brutal', 'Overflowing Ki'], ['crit', 'Perfect Strike'], ['vamp', 'Life Force'], ['frenzy', 'Battle Spirit'], ['last', 'Final Resolve']],
  spell: { n: 'Ki Bomb', a: 'ultimate', el: 'lightning', fx: FX.BEAM, icon: 31, sheet: true, vfx: 'kb_charge', art: 'kb_charge', sx: 'kibomb', short: 'Hold to charge 4 levels, then hurl. Always crits.', d: 'Hold to gather a giant sphere through 4 charge levels, then hurl it. Every hit is a guaranteed critical' },
};
const kiBombLevel = ms => KIB.words.filter(s => ms >= s.at).length;
const kiBombScale = k => 0.4 + 0.6 * k;
const kiBombY = (a, k) => a.y - (a.z || 0) - KIB.rise - 48 * kiBombScale(k);
function kiBombStart(world, a, base, opts) {
  a.state = 'cast'; setAnim(a, a.kind === 'player' ? (actorAnims(a).charge ? 'charge' : 'cast') : 'attack', true); a.vx = a.vy = 0;
  const fx = { kibomb: true, owner: a, t: 0, dur: 1e9 }, dir = a.dir; world.fx.push(fx);
  if (a.kind === 'player' && a.castSlot != null) { fx.held = true; a.cannonCharge = { t: 0, slot: a.castSlot, dir, base, opts, fx, bomb: true }; a.castLen = 400; return; }
  const ms = KIB.words[1].at; a.castLen = ms + 380; fx.dur = ms + 120;
  world.timers.push({ t: ms, fn: () => fireKiBomb(world, a, dir, base, opts, ms) });
}
// sparks streaming up into the sphere while it gathers
function kiBombGather(world, a, c) {
  const k = Math.min(1, c.t / KIB.max), y = kiBombY(a, k);
  if (c.over) {   // absorbing: the sparks run the other way, down into you
    for (let i = 0; i < 3; i++) { const x0 = a.x + rand(-34, 34), y0 = y + rand(-20, 20), life = 300; world.particles.push({ x: x0, y: y0, vx: (a.x - x0) * 1000 / life, vy: (a.y - 14 - y0) * 1000 / life, t: 0, life, col: i ? '#9fe8ff' : '#ffffff', size: 2 }); }
    return;
  }
  for (let i = 0; i < 2; i++) { const x0 = a.x + rand(-90, 90), y0 = a.y + rand(-14, 24), life = 520; world.particles.push({ x: x0, y: y0, vx: (a.x - x0) * 1000 / life, vy: (y - y0) * 1000 / life, t: 0, life, col: i ? '#bfeaff' : '#ffffff', size: 2 }); }
}
// the sphere is gone, into the hero: every stat doubled until the Ki runs out
function kiAbsorb(world, a, c) {
  a.cannonCharge = null; c.fx.dur = 0; a.castLen = 420; kiSurgeStart(a);
  world.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#9fe8ff' }, { x: a.x, y: a.y, r: 110, t: -100, col: '#ffffff' });
  world.shake = Math.max(world.shake, 8); world.hitStop = Math.max(world.hitStop, 120); world.flash = { t: 0, dur: 320, col: '#dff4ff' };
  for (let n = 0; n < 60; n++) { const an = Math.random() * Math.PI * 2, sp = rand(80, 260); world.particles.push({ x: a.x, y: a.y - 14, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, t: 0, life: rand(300, 700), col: n % 3 ? '#9fe8ff' : '#ffffff', size: 2 }); }
  world.spellName = { str: 'KI ABSORBED  ALL STATS ×2', col: '#bff4ff', t: 2000, life: 2000, team: a.team, big: true, cannon: 1, kanji: '気吸収' };
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
function fireKiBomb(world, a, dir, base, opts, ms) {
  if (a.dead) return;
  const L = kiBombLevel(ms), k = Math.min(1, ms / KIB.max), foe = nearestEnemy(world, a, 230), [dx, dy] = DV[dir];
  const to = foe ? { x: foe.x, y: foe.y } : { x: a.x + dx * 150, y: a.y + dy * 110 };
  a.dir = foe ? dirTo(foe.x - a.x, foe.y - a.y) : dir; a.state = 'cast'; setAnim(a, 'cast', true); a.castLen = 380;
  world.fx.push({ kibombfly: true, x0: a.x, y0: kiBombY(a, k), x1: to.x, y1: to.y, s: kiBombScale(k), t: 0, dur: KIB.fly });
  world.timers.push({ t: KIB.fly, fn: () => kiBombBlast(world, a, to.x, to.y, L, base, opts) });
}
function kiBombBlast(world, a, x, y, L, base, opts) {
  const i = L - 1, R = KIB.radius[i], [str, col] = KIB.shout[i], life = 1500 + L * 150;
  strike(world, a, x, y, R, 0, opts({ base: base * KIB.power[i] * (a.kiBombUp || 1), critBonus: 100, launch: KIB.launch[i], pop: 300, push: 200 }));
  world.fx.push({ kiblast: true, x, y, s: R / 83, t: 0, dur: KIB.frame * 6 });
  for (let n = 0; n < 40 + L * 15; n++) { const an = Math.random() * Math.PI * 2, sp = rand(60, 200 + L * 40); world.particles.push({ x, y: y - 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.55 - 40, t: 0, life: rand(300, 700), col: n % 3 ? '#bfeaff' : '#ffffff', size: 2 }); }
  world.rings.push({ x, y, r: R, t: 0, col: '#bfeaff' }); world.rings.push({ x, y, r: R * 0.6, t: 0, col: '#ffffff' });
  world.shake = Math.max(world.shake, 6 + L * 2); world.hitStop = Math.max(world.hitStop, 80 + L * 30);
  world.flash = { t: 0, dur: 220 + L * 60, col: '#dff4ff' };
  world.spellName = { str, col, t: life, life, team: a.team, big: a.kind === 'player', cannon: a.kind === 'player' ? L / 4 : 0, kanji: '気弾' };   // (drawn by drawCannonShout, hud.js)
  fightSfx(world, a, 'smite');
}
function drawKiBomb(f) {
  const im = img(KIB.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const C = KIB.cell, H = KIB.cellH, blit = (row, fr, x, y, s) => ctx.drawImage(im, fr * C, row * H, C, H, Math.round(x - C * s / 2), Math.round(y - H * s / 2), Math.round(C * s), Math.round(H * s));
  const sm = ctx.imageSmoothingEnabled; ctx.save(); ctx.imageSmoothingEnabled = false;
  if (f.kibomb) {
    const a = f.owner, held = a.cannonCharge, k = held ? Math.min(1, held.t / KIB.max) : Math.min(1, f.t / KIB.words[1].at), q = held && held.over ? (held.over / KIB.absorb) ** 2 : 0, s = kiBombScale(k) * (1 - q * 0.85), y0 = kiBombY(a, k), y = y0 + (a.y - (a.z || 0) - 14 - y0) * q, n = Math.floor(k * 14);
    if (n < 8) blit(0, n, a.x, y, s * 1.33); else blit(1, Math.floor(f.t / 80) % 8, a.x, y, s);
  } else if (f.kibombfly) {
    const q = f.t / f.dur; blit(1, Math.floor(f.t / 60) % 8, f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - 8 - f.y0) * q * q, f.s);
  } else {
    const W = KIB.blastW, fr = Math.min(5, Math.floor(f.t / KIB.frame));
    ctx.drawImage(im, fr * W, 2 * H, W, H, Math.round(f.x - W * f.s / 2), Math.round(f.y - KIB.blastY * f.s), Math.round(W * f.s), Math.round(H * f.s));
  }
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}
// the card itself comes with learning Ki. It is a technique you know, not a thing you own: if it is ever discarded it returns
function kiBombGrant(game) {
  const pr = game.profile, has = c => c.sp === KIB.card; if (!pr.chi || pr.cards.some(has) || ((pr.storage || {}).cards || []).some(has)) return;
  const first = !pr.kiBomb, c = makeCard(KIB.card, 9); pr.kiBomb = 1;
  game.pickup({ kind: 'card', item: c, force: true });
  if (first) game.toast('Ki flows through you: you learned the ultimate KI BOMB card!', '#9fe8ff');
}

;
// ==== js/pachinko.js ====
'use strict';
// THE PACHINKO SUMMON: every summon plays out on the big screen of a premium machine (cabinet.js). In order: DARK, the best
// card as a black silhouette rimmed with light; REELS, three huge reels that always land on the best rank pulled, with a
// REACH (リーチ) from rank A up, the last reel crawling while the cabinet strobes; BLANK, the screen dies for a beat and you see
// the pins and glass; BURST, a rainbow explosion of crystal and a giant kanji; then FEVER, the card itself in huge close-up.
// The balls are simulated (pachinkoTick) and live on the menu as m.pk; the timing comes from PACHI.
const PACHI = {
  screen: { x: 74, y: 32, w: 492, h: 240, r: 14 }, field: { x: 74, y: 32, w: 492, h: 240 },
  pinDX: 30, pinDY: 24, pinTop: 44, pinR: 2, ball: 3.5, gravity: 640, bounce: 0.55, maxBalls: 150, spawn: 90,
  start: 1100, stops: [1900, 2900, 2400], reachStop: 4300, reachFrom: 5, spin: 0.018, ease: 260, reachEase: 1500, blank: 420, kanjiIn: 180,
  hold: 3000, holdBig: 3800, bigFrom: 6, floodFor: 900, reelW: 136, reelH: 166, reelGap: 14, reelDY: 22, shards: 70,
};
// what the machine calls your pull: [kanji, the word before FEVER]
const pachiTitle = best => best >= 9 ? ['神当たり', 'GOD'] : best >= 8 ? ['超大当たり', 'MEGA'] : best >= PACHI.bigFrom ? ['大当たり', 'SUPER'] : best >= PACHI.reachFrom ? ['大当たり', 'BIG'] : ['当たり', 'LUCKY'];
// THE FEVER SCREEN: the jackpot takes over the whole machine. Rainbow rays and chrome bars blast out from the centre, the
// best card you pulled stands huge in the middle, and giant 3D block letters slam in one by one in front of it: gold for a
// LUCKY FEVER, rainbow from BIG up. The words are in the game's own letters, the kanji in Dela Gothic One (free, SIL Open Font License, assets/DelaGothicOne.ttf).
const FEVER = { in: 1500, font: '"ZCH Pixel", "Dela Gothic One", Impact, sans-serif', cy: 138, rays: 28, bars: 26, sparks: 26, word: 62, kanji: 40, wordY: 232, kanjiY: 60, bigKanji: 104, pop: 170, gap: 55, depth: 12, maxW: 600, rainbowFrom: 5, art: 236 };
try { const f = new FontFace('Dela Gothic One', 'url(assets/DelaGothicOne.ttf)'); f.load().then(x => document.fonts.add(x)).catch(() => {}); } catch (e) {}
const PACHI_PINS = (() => {
  const P = PACHI, F = P.field, rows = [];
  for (let r = 0, y = P.pinTop; y < F.y + F.h - 8; r++, y += P.pinDY) { const row = []; for (let x = F.x + 12 + (r % 2 ? P.pinDX / 2 : 0); x < F.x + F.w - 8; x += P.pinDX) row.push({ x, y }); rows.push(row); }
  return rows;
})();
function pachinkoStart(m) {
  const P = PACHI; m.reelCards = null; m.reach = m.best >= P.reachFrom; m.jack = m.reach ? P.reachStop : P.stops[1];
  m.intro = m.jack + (m.best >= P.bigFrom ? P.holdBig : P.hold);
  m.pk = { balls: [], spawn: 0, jacked: 0, ticked: -99 };
}
// where a reel is on its strip at time t: it runs at a steady speed, eases off, and lands exactly on the rank pulled
function pachiReel(m, i, t) {
  const P = PACHI, last = i === 1 && m.reach, T = last ? P.reachStop : P.stops[i], D = last ? P.reachEase : P.ease, r = T - Math.max(t, P.start);
  return m.best - (r <= 0 ? 0 : r < D ? P.spin * r * r / (2 * D) : P.spin * D / 2 + P.spin * (r - D));
}
// the cards the three reels land on: a single pull's card on all three, else the three best pulled (best in the middle)
function pachiTargets(m) {
  if (m.reelCards) return m.reelCards;
  const R = (m.results || []).slice().sort((a, b) => b.tier - a.tier), c0 = R[0] || { sp: SPECIES_IDS[0], tier: m.best || 0 };
  return (m.reelCards = R.length < 3 ? [c0, c0, c0] : [R[1], R[0], R[2]]);
}
function pachiBall(k, x, y, vx, vy) { if (k.balls.length < PACHI.maxBalls) k.balls.push({ x, y, vx, vy }); }
function pachinkoTick(m, dt) {
  const P = PACHI, k = m.pk, F = P.field, was = m.t - dt, pass = at => was < at && m.t >= at, snd = typeof SFX !== 'undefined' ? SFX : null, s = Math.min(dt, 33) / 1000;
  // each reel's stop sound is told which reel it is (its side in stereo) and how many reels landed before it (its note
  // climbs C, E, G), for the music-box sounds in sfx.js (2026-12-05)
  const stopAt = P.stops.map((st, i) => m.reach && i === 1 ? P.reachStop : st);
  stopAt.forEach((at, i) => { if (pass(at) && snd) snd.reelStop(i, stopAt.filter(b => b < at).length); });
  if (pass(P.stops[2]) && m.reach && snd) snd.reach();
  if (m.t >= P.start && m.t < m.jack && snd) { const p = Math.floor(pachiReel(m, 1, m.t)); if (p !== k.ticked) { k.ticked = p; snd.reelTick(p); } }
  if (m.t >= m.jack && !k.jacked) k.jacked = m.jack;
  if (pass(m.jack + P.blank) && snd) snd.jackpot(m.best >= P.bigFrom);
  const flooding = k.jacked && m.t < m.intro + P.floodFor;   // the balls: a few in the blank beat, then the flood
  k.spawn -= dt;
  if (k.spawn <= 0 && flooding) {
    const big = m.t > m.jack + P.blank; k.spawn = big ? P.spawn / 3 : P.spawn;
    for (let i = 0, n = big ? 2 + Math.floor(m.best / 3) : 1; i < n; i++) pachiBall(k, F.x + 14 + Math.random() * (F.w - 28), F.y + 4, rand(-40, 40), rand(0, 60));
  }
  for (const b of k.balls) {
    b.vy += P.gravity * s; b.x += b.vx * s; b.y += b.vy * s;
    if (b.x < F.x + 6) { b.x = F.x + 6; b.vx = Math.abs(b.vx) * P.bounce; } else if (b.x > F.x + F.w - 6) { b.x = F.x + F.w - 6; b.vx = -Math.abs(b.vx) * P.bounce; }
    const row = PACHI_PINS[Math.round((b.y - P.pinTop) / P.pinDY)] || [], reach = P.ball + P.pinR;
    for (const q of row) {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = q.x + nx * reach; b.y = q.y + ny * reach;
      if (vn < 0) { b.vx -= (1 + P.bounce) * vn * nx; b.vy -= (1 + P.bounce) * vn * ny; b.vx += rand(-14, 14); if (snd) snd.pin(); }
    }
    if (b.y > F.y + F.h) b.gone = true;
  }
  k.balls = k.balls.filter(b => !b.gone);
}
// a silver ball, drawn once and stamped
const pachiBallArt = (() => { let c = null; return () => {
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), rg = g.createRadialGradient(6, 5, 0.6, 8, 8, 8);
  rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.35, '#d8dee8'); rg.addColorStop(0.75, '#7c8698'); rg.addColorStop(1, '#2a303c');
  g.fillStyle = rg; g.beginPath(); g.arc(8, 8, 7.6, 0, Math.PI * 2); g.fill(); return c;
}; })();
// the camera: leans in on the REACH, slams on the burst, shakes, and settles for the FEVER
function pachinkoCamera(m, now) {
  const P = PACHI, k = m.pk, age = k.jacked ? m.t - k.jacked - P.blank : -9999, reach = m.reach && !k.jacked ? Math.min(1, Math.max(0, (m.t - P.stops[2]) / 900)) : 0, z = age >= 0 ? 1 + 0.12 * Math.max(0, 1 - age / 300) : 1 + 0.07 * reach;
  const amp = age < 0 ? reach * 1.2 : (m.best >= P.bigFrom ? 11 : 7) * Math.max(0, 1 - age / 1000), cx = VW / 2, cy = VH * 0.42;
  ctx.translate(cx + Math.sin(now / 23) * amp, cy + Math.cos(now / 19) * amp); ctx.scale(z, z); ctx.translate(-cx, -cy);
}
function drawPachinko(game, m, now) {
  const P = PACHI, S = P.screen, k = m.pk, age = k.jacked ? m.t - k.jacked : -1, hit = age >= 0, L = cabLight(m, now), burst = age - P.blank, pr = game.profile;
  ctx.fillStyle = '#08040e'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); clipScreen();
  if (!hit && m.t < P.start) drawSilhouette(m, now, m.t / P.start, 1);
  else if (!hit) drawBigReels(m, now);
  else if (burst < 0) drawBlankBoard(m, now);
  else if (age < FEVER.in) drawBurst(m, now, burst);
  else drawFeverScreen(m, now, age);
  // (the strip under the Z and the best win: slotstrip.js, 2026-12-26)
  if (!hit && slotShown(m)) drawSlotBest(m, now);
  ctx.restore();
  drawCabinetFrame(L, now);
  if (!hit) drawSlotStrip(m, now);
  drawCabinetTray(L, now);
  if (!(hit && age >= P.blank)) drawLogoPlate('SUMMONING SHRINE', now);
  summonTokens(pr.coins || 0, now, true);
  ledPlate(420, 312, 86, 24, pr.coins || 0, now);
  if (m.reach && !hit && m.t > P.stops[2] && !slotShown(m)) { const s = 1 + 0.07 * Math.sin(now / 60); ctx.save(); ctx.translate(VW / 2, 106); ctx.scale(s, s); feverWord('リーチ!', 0, 0, 34, 9999, 0, true, now); ctx.restore(); }
  if (hit && burst >= 0) drawJackpotWords(m, now, age, burst);
  if (hit && burst >= 0 && burst < 240) { ctx.fillStyle = `rgba(255,255,255,${1 - burst / 240})`; ctx.fillRect(-20, -20, VW + 40, VH + 40); }
  if (m.t < m.intro) text('Click to skip', 92, VH - 16, `rgba(255,255,255,${0.6 + 0.3 * Math.sin(now / 250)})`, 8);
}
// DARK: the best card as a black shape, rimmed with light, swelling toward you
function drawSilhouette(m, now, q, a) {
  const S = PACHI.screen, cx = VW / 2, cy = S.y + S.h / 2 + 6, c = m.results.find(x => x.tier === m.best) || m.results[0], D = 250 + q * 60, F = CASINO.fx, pulse = 0.7 + 0.3 * Math.sin(now / 120);
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 300); bg.addColorStop(0, '#3a1a70'); bg.addColorStop(1, '#06030e'); ctx.fillStyle = bg; ctx.fillRect(S.x, S.y, S.w, S.h);
  casinoFx(F.star9, F.violet, cx, cy, D * 1.5, now / 2400, pulse); drawMagicCircle(cx, cy, 104, now / 700, 0.5 * a, false);
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha *= a; ctx.filter = `brightness(0) drop-shadow(0 0 2px #e0d0ff) drop-shadow(0 0 7px rgba(150,90,255,${pulse}))`; monsterPreview(c.sp, -D / 2, -D / 2, D, D, c.tier, now, 'idle', 3); ctx.restore();
  for (let i = 0; i < 26; i++) { const t = ((now / 900) + i * 0.137) % 1, x = S.x + (i * 151) % S.w; ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8; ctx.fillStyle = i % 3 ? '#c8a0ff' : '#ffffff'; ctx.fillRect(x, S.y + S.h - t * S.h, 1.8, 7); } ctx.globalAlpha = 1;
}
// REELS: three huge drums filling the screen, with speed behind them
function drawBigReels(m, now) {
  const P = PACHI, S = P.screen, cy = S.y + S.h / 2 + P.reelDY, x0 = VW / 2 - (P.reelW * 3 + P.reelGap * 2) / 2, reaching = m.reach && m.t > P.stops[2] && !(m.stopAt && m.t >= m.stopAt), red = reaching && Math.floor(now / 110) % 2;
  const bg = ctx.createRadialGradient(VW / 2, cy, 40, VW / 2, cy, 320); bg.addColorStop(0, reaching ? (red ? '#c01830' : '#0ca078') : '#2a2a90'); bg.addColorStop(1, '#040410'); ctx.fillStyle = bg; ctx.fillRect(S.x, S.y, S.w, S.h);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = reaching ? (red ? 'rgba(255,90,110,0.16)' : 'rgba(90,255,200,0.16)') : 'rgba(120,150,255,0.13)'; for (let i = 0, n = 20, sp = now / (reaching ? 240 : 800); i < n; i++) { const a0 = sp + i / n * Math.PI * 2, w = 0.1; ctx.beginPath(); ctx.moveTo(VW / 2, cy); ctx.lineTo(VW / 2 + Math.cos(a0 - w) * 460, cy + Math.sin(a0 - w) * 460); ctx.lineTo(VW / 2 + Math.cos(a0 + w) * 460, cy + Math.sin(a0 + w) * 460); ctx.fill(); } ctx.restore();
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (P.reelW + P.reelGap), y = cy - P.reelH / 2, pos = pachiReel(m, i, m.t), stopped = m.t >= (i === 1 && m.reach ? P.reachStop : P.stops[i]);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8 * RES; ctx.fillStyle = '#c8d0de'; rrect(ctx, x - 3, y - 3, P.reelW + 6, P.reelH + 6, 9); ctx.fill(); ctx.restore();
    const bg2 = ctx.createLinearGradient(0, y, 0, y + P.reelH); bg2.addColorStop(0, '#6a6e7c'); bg2.addColorStop(0.5, '#ffffff'); bg2.addColorStop(1, '#6a6e7c');
    ctx.save(); ctx.fillStyle = bg2; rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.fill(); rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.clip();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    // (2026-11-20, the user: "its the same 3 slots regardless of card obtained": the reels showed rank letters and always landed on three of
    // the same; now each spins through monster cards and lands on a card you really pulled: a single summon's card on all three,
    // a x10's three best. Its rank shows under the reel once it stops.)
    const tgt = pachiTargets(m)[i];
    for (let n = Math.floor(pos) - 1; n <= Math.floor(pos) + 2; n++) {
      const sy = cy + (pos - n) * P.reelH * 0.74; if (Math.abs(sy - cy) > P.reelH) continue;
      const land = n === Math.round(m.best), sp = land ? tgt.sp : SPECIES_IDS[Math.abs((n * 7919 + i * 104729) % SPECIES_IDS.length)], A = P.reelW - 22;
      ctx.save(); monsterPreview(sp, x + 11, sy - A / 2, A, A, land ? tgt.tier : 0, now, 'idle', 3); ctx.restore();
      if (!stopped && (i !== 1 || !m.reach || m.t < P.reachStop - P.reachEase)) { ctx.fillStyle = 'rgba(240,244,250,0.5)'; ctx.fillRect(x, sy - A / 2, P.reelW, A); }
    }
    if (stopped) { const str = RANKS[tgt.tier], sz = 22; ctx.font = `${sz}px ${FEVER.font}`; ctx.strokeStyle = '#10040c'; ctx.lineWidth = sz * 0.16; ctx.strokeText(str, x + P.reelW / 2, y + P.reelH - 18); ctx.fillStyle = rankColor(tgt.tier, now); ctx.fillText(str, x + P.reelW / 2, y + P.reelH - 18); }
    const drum = ctx.createLinearGradient(0, y, 0, y + P.reelH); drum.addColorStop(0, 'rgba(0,0,0,0.8)'); drum.addColorStop(0.26, 'rgba(0,0,0,0)'); drum.addColorStop(0.74, 'rgba(0,0,0,0)'); drum.addColorStop(1, 'rgba(0,0,0,0.8)'); ctx.fillStyle = drum; ctx.fillRect(x, y, P.reelW, P.reelH);
    ctx.restore();
    if (stopped) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.stroke(); }
    if (reaching && i === 1) { ctx.strokeStyle = red ? '#ffffff' : '#ff2030'; ctx.lineWidth = 4; rrect(ctx, x - 2, y - 2, P.reelW + 4, P.reelH + 4, 8); ctx.stroke(); }
  }
}
// BLANK: the picture dies. For a beat you are looking at the board itself through the glass
function drawBlankBoard(m, now) {
  const P = PACHI, S = P.screen, im = img(CASINO.hall); ctx.fillStyle = '#04030a'; ctx.fillRect(S.x, S.y, S.w, S.h);
  if (im && im.complete && im.naturalWidth) { ctx.globalAlpha = 0.28; ctx.drawImage(im, S.x, S.y, S.w, S.h); ctx.globalAlpha = 1; }   // the room reflected in the glass
  for (const row of PACHI_PINS) for (const q of row) { ctx.fillStyle = '#b8862a'; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.arc(q.x - 0.5, q.y - 0.5, 0.7, 0, Math.PI * 2); ctx.fill(); }
  const art = pachiBallArt(), r = P.ball; for (const b of m.pk.balls) ctx.drawImage(art, b.x - r, b.y - r, r * 2, r * 2);
}
function feverRays(cx, cy, now, n, light) {
  for (let i = 0; i < n; i++) { const a0 = now / 1100 + i / n * Math.PI * 2, w = Math.PI / n * (i % 2 ? 0.7 : 1.2), R = 520; ctx.fillStyle = `hsl(${(i * 47 + now / 6) % 360},100%,${(i % 2 ? 62 : 48) * light}%)`; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0 - w) * R, cy + Math.sin(a0 - w) * R); ctx.lineTo(cx + Math.cos(a0 + w) * R, cy + Math.sin(a0 + w) * R); ctx.fill(); }
}
// BURST: crystal shards of every colour exploding out of the screen
function drawBurst(m, now, burst) {
  const P = PACHI, S = P.screen, V = FEVER, cx = VW / 2, cy = S.y + S.h / 2, F = CASINO.fx, r = rng(11), q = Math.min(1, burst / 700), e = 1 - Math.pow(1 - q, 3);
  ctx.fillStyle = '#2a0a5a'; ctx.fillRect(S.x, S.y, S.w, S.h); feverRays(cx, cy, now, V.rays, 0.9);
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260); glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.5, 'rgba(255,250,220,0.6)'); glow.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = glow; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < P.shards; i++) { const an = r() * Math.PI * 2, d = 30 + e * (120 + r() * 340), s = 8 + r() * 30, rot = an + r() * 6 + now / 300, x = cx + Math.cos(an) * d, y = cy + Math.sin(an) * d * 0.75; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = `hsl(${(i * 37 + now / 5) % 360},100%,${55 + r() * 30}%)`; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.55, 0); ctx.lineTo(0, s * 0.8); ctx.lineTo(-s * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  casinoFx(F.star9, F.white, cx, cy, 420 * e + 100, now / 800, 1 - q * 0.6); casinoFx(F.ring, F.white, cx, cy, 700 * e, 0, 1 - q);
}
// FEVER: the card itself, huge and bright, in the wheel of light
function drawFeverScreen(m, now, age) {
  const V = FEVER, S = PACHI.screen, t = age - V.in, cx = VW / 2, cy = V.cy, c = m.results.find(x => x.tier === m.best) || m.results[0];
  ctx.fillStyle = '#3a0a5a'; ctx.fillRect(S.x, S.y, S.w, S.h); feverRays(cx, cy, now, V.rays, 1);
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 200); glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.45, 'rgba(255,245,200,0.85)'); glow.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = glow; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < V.bars; i++) {   // chrome bars blasting outward
    const q = ((now / 700) + i * 0.137) % 1, an = i * 2.39996, d = 40 + q * q * 420, len = 16 + q * 46, th = 2 + q * 5, x0 = cx + Math.cos(an) * d, y0 = cy + Math.sin(an) * d, x1 = cx + Math.cos(an) * (d + len), y1 = cy + Math.sin(an) * (d + len);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#3a4252'; ctx.lineWidth = th + 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const g = ctx.createLinearGradient(x0 - th, y0 - th, x0 + th, y0 + th); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#aab4c6'); g.addColorStop(1, '#f0f4fa'); ctx.strokeStyle = g; ctx.lineWidth = th; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  drawMagicCircle(cx, cy, 122, now / 400, 1, true, false);
  const art = pachiBallArt(); m.pk.balls.forEach((b, i) => { if (i % 3) ctx.drawImage(art, b.x - 4, b.y - 4, 8, 8); else casinoCoin(b.x, b.y, 15, now + i * 41); });   // balls and gold coins pouring down
  const pop = Math.min(1, t / 240), e = 1 - Math.pow(1 - pop, 3), sc = (1.9 - 0.9 * e) * (1 + 0.035 * Math.sin(now / 90)), D = V.art;
  ctx.save(); ctx.translate(cx, cy + 6); ctx.scale(sc, sc); monsterPreview(c.sp, -D / 2, -D / 2, D, D, c.tier, now, 'idle', 3); ctx.restore();
  for (let i = 0; i < V.sparks; i++) { const q = ((now / 520) + i * 0.29) % 1; casinoFx(CASINO.fx.star7, CASINO.fx.white, S.x + (i * 151.7) % S.w, S.y + (i * 97.3) % S.h, 44 * Math.sin(q * Math.PI), q, 1); }
}
// the words sit in front of the frame, so they burst out of the screen
function drawJackpotWords(m, now, age, burst) {
  const V = FEVER, P = PACHI, cx = VW / 2, cy = P.screen.y + P.screen.h / 2, [kanji, word] = pachiTitle(m.best), rainbow = m.best >= V.rainbowFrom, fade = Math.min(1, (m.intro + 200 - m.t) / 250);
  ctx.save(); ctx.globalAlpha = Math.max(0, fade);
  if (age < V.in) {   // the kanji fills the screen, gold and enormous
    ctx.font = `${V.bigKanji}px ${V.font}`; const fit = Math.min(1, 500 / ctx.measureText(kanji).width), hb = burst - P.kanjiIn; if (hb > 0) feverWord(kanji, cx, cy, V.bigKanji * fit, hb * 1.6, 0, false, now);
  } else {
    const t = age - V.in; ctx.font = `${V.word}px ${V.font}`;
    const w1 = ctx.measureText(word).width + word.length * feverGap(word, V.word), w2 = ctx.measureText('FEVER').width + 5 * feverGap('FEVER', V.word), gap = V.word * 0.35, fit = Math.min(1, V.maxW / (w1 + w2 + gap)), size = V.word * fit, total = (w1 + w2 + gap) * fit;
    feverWord(kanji, cx, V.kanjiY, V.kanji, 9999, 0, rainbow, now);
    feverWord(word, cx - total / 2 + w1 * fit / 2, V.wordY, size, t - 120, -0.08, rainbow, now);
    feverWord('FEVER', cx + total / 2 - w2 * fit / 2, V.wordY - 4, size * 1.08, t - 120 - word.length * V.gap, 0.05, rainbow, now);
  }
  ctx.restore();
}
// one word of giant 3D block letters, each slamming in after the last: a dark outline, gold sides, then the bright face
const feverGap = (str, size) => (typeof FONT_PIXEL === 'string' && FONT_PIXEL && /^[ -~]+$/.test(str) ? size * 0.13 : 0);   // (2026-12-30: the pixel letters stand a little apart, so their thick edges don't cover each other)
function feverWord(str, x, y, size, t, tilt, rainbow, now) {
  const V = FEVER, D = V.depth * size / V.word, chars = [...str];
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `${size}px ${V.font}`;
  const sp = feverGap(str, size), widths = chars.map(ch => ctx.measureText(ch).width + sp), W = widths.reduce((a, b) => a + b, 0); let lx = -W / 2;
  chars.forEach((ch, i) => {
    const w = widths[i], at = lx + w / 2; lx += w;
    const p = Math.min(1, (t - i * V.gap) / V.pop); if (p <= 0) return;
    const e = 1 - Math.pow(1 - p, 3), u = (at / (W / 2 || 1)), sc = (2.6 - 1.6 * e) * (1 + Math.abs(u) * 0.12), bob = Math.sin(now / 130 + i * 0.9) * 1.6 + Math.abs(u) * -5;
    ctx.save(); ctx.translate(at, bob); ctx.rotate(u * 0.05); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, p * 2);
    ctx.strokeStyle = '#10040c'; ctx.lineWidth = size * 0.11; ctx.strokeText(ch, D * 0.6, D);
    for (let d = D; d >= 1; d -= 1) { ctx.fillStyle = `hsl(${36 + (d / D) * 8},100%,${58 - (d / D) * 40}%)`; ctx.fillText(ch, d * 0.6, d); }
    const g = ctx.createLinearGradient(-w / 2, -size / 2, w / 2, size / 2);
    if (rainbow) for (let n = 0; n <= 6; n++) g.addColorStop(n / 6, `hsl(${(now / 5 + i * 34 + n * 58) % 360},100%,58%)`);
    else { g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffc21f'); g.addColorStop(1, '#ff8a10'); }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.05; ctx.strokeText(ch, 0, 0); ctx.fillStyle = g; ctx.fillText(ch, 0, 0);
    const gloss = ctx.createLinearGradient(0, -size / 2, 0, size * 0.05); gloss.addColorStop(0, 'rgba(255,255,255,0.75)'); gloss.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gloss; ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

;
// ==== js/casino.js ====
'use strict';
// THE CASINO SHRINE: the Summoning Shrine as a grand casino hall. The magic circle is still the heart of it, now a great
// gold-rimmed prize wheel of the ten ranks with runes, a hexagram and a pentagram of light turning inside, sweeps of light
// racing round it and bulbs chasing round its rim. It spins up when you hover a summon button (m.ang, updateGacha). The same
// circle turns behind the pachinko screen and the FEVER winner. The paytable shows the true drop rates (GACHA_RATES).
// Art: glows from Kenney's Particle Pack (CC0), the coin from "3D Spinning Gold
// Coin Sprite" on OpenGameArt (CC0), the hall generated with Pollinations (flux), behind everything and dimmed.
const CASINO = {
  circle: { x: VW / 2, y: 196, r: 112, tilt: 0.42 }, deck: { w: 58, h: 80, y: 104 }, pillars: 8, pillarH: 104, orbit: 12, parallax: { hall: 12, wheel: 4, deck: 8 },
  table: { x: 84, y: 40, w: 104, h: 216, top: 29, row: 18.6 }, record: { x: 452, y: 40, w: 104, h: 100 },
  spots: [[120, 900, 0.35], [320, 1300, -0.28], [520, 1100, 0.3]], hall: 'assets/casino_hall.jpg',
  fx: { sheet: 'assets/casino_fx.png', cell: 128, star7: 0, star8: 1, star9: 2, ring: 3, light: 4, magic: 5, twirl1: 6, twirl2: 7, spark: 8, white: 0, gold: 1, violet: 2 },
  stack: { w: 28, h: 38, step: 1.1 }, stacks: [[32, 350, 11, -0.14], [68, 350, 7, 0.1], [104, 350, 4, -0.05], [536, 350, 4, 0.05], [572, 350, 7, -0.1], [608, 350, 11, 0.14]],   // [x, foot, cards, lean]
  coin: { sheet: 'assets/coins.png', w: 32, h: 32, frames: 8, ms: 80 },   // the Z summon coin, spinning
  wall: { rows: 3, per: 10, w: 44, h: 64, gap: 10, top: 40, rowGap: 12, ms: [38, 30, 44], dim: 0.55, wait: 700 }, rain: 16, glints: 7,
};
// one glow from the sheet, added as light
function casinoFx(i, tint, x, y, size, rot = 0, a = 1) {
  const F = CASINO.fx, im = img(F.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, i * F.cell, tint * F.cell, F.cell, F.cell, -size / 2, -size / 2, size, size); ctx.restore();
}
function casinoCoin(x, y, size, now) {
  const C = CASINO.coin, im = img(C.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.drawImage(im, (Math.floor(now / C.ms) % C.frames) * C.w, 0, C.w, C.h, x - size / 2, y - size / 2, size, size);
}
// the wheel: pass the turn it is at, its strength (0-1), and whether it is the full wheel or only the circle of light
function drawMagicCircle(cx, cy, R, ang, a = 1, wheel = true, plate = true) {
  const F = CASINO.fx, n = RANKS.length, seg = Math.PI * 2 / n, ring = 22, inner = R - ring, ring2 = inner - 8, now = performance.now();
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha *= a;
  if (wheel) { casinoFx(F.ring, F.violet, 0, 0, R * 3.1, 0, 0.9); casinoFx(F.light, F.gold, 0, 0, R * 2.9, ang * 0.5, 0.45); }
  if (wheel) {
    if (plate) { const disc = ctx.createRadialGradient(0, 0, 8, 0, 0, inner); disc.addColorStop(0, '#2a1450'); disc.addColorStop(1, '#08020f'); ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.rotate(ang);
    for (let i = 0; i < n; i++) {   // a slice for each rank, deep at the hub and bright at the rim
      const col = rankSolid(i), g = ctx.createRadialGradient(0, 0, inner, 0, 0, R); g.addColorStop(0, shadeOf(col)[2]); g.addColorStop(1, col); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, R, i * seg, (i + 1) * seg); ctx.arc(0, 0, inner, (i + 1) * seg, i * seg, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(i * seg) * inner, Math.sin(i * seg) * inner); ctx.lineTo(Math.cos(i * seg) * R, Math.sin(i * seg) * R); ctx.stroke();
      ctx.save(); ctx.rotate((i + 0.5) * seg + Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${RANKS[i].length > 2 ? 8 : 11}px ${FEVER.font}`; ctx.lineJoin = 'round'; ctx.strokeStyle = '#120414'; ctx.lineWidth = 2.5; ctx.strokeText(RANKS[i], 0, -(R - ring / 2)); ctx.fillStyle = '#ffffff'; ctx.fillText(RANKS[i], 0, -(R - ring / 2)); ctx.restore();
    }
    ctx.restore();
    const gold = ctx.createConicGradient(ang * 0.3, 0, 0); ['#fff6c8', '#c8861a', '#fff0b8', '#8a4a08', '#fff6c8', '#c8861a', '#fff6c8'].forEach((c, i) => gold.addColorStop(i / 6, c));
    ctx.strokeStyle = gold; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, R + 3, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.stroke();
  }
  // the magic: a ring of runes, a hexagram and a pentagram of light, turning the other way
  casinoFx(F.magic, F.violet, 0, 0, ring2 * 2.3, -ang * 0.9, 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, ring2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e0d0ff'; for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2 - ang * 1.4; ctx.fillRect(Math.cos(an) * (ring2 - 5) - 1.5, Math.sin(an) * (ring2 - 5) - 1.5, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  ctx.strokeStyle = '#b48aff'; ctx.lineWidth = 1.6;
  for (const off of [0, Math.PI / 3]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const an = off - ang * 0.7 + i * Math.PI * 2 / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * (ring2 - 12), Math.sin(an) * (ring2 - 12)); } ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';
  if (wheel) { casinoFx(F.twirl1, F.gold, 0, 0, R * 2.5, now / 420, 0.95); casinoFx(F.twirl2, F.white, 0, 0, R * 2.3, -now / 640, 0.5); }   // sweeps of light racing round it
  if (wheel) {
    for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2, on = (i + Math.floor(now / 70)) % 4 === 0; ctx.fillStyle = on ? '#fffbe0' : '#6a3a0c'; ctx.beginPath(); ctx.arc(Math.cos(an) * (R + 3), Math.sin(an) * (R + 3), on ? 2.3 : 1.5, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < CASINO.glints; i++) { const q = ((now / 1100) + i * 0.37) % 1, an = i * 2.39996; casinoFx(F.star8, F.white, Math.cos(an) * (R + 3), Math.sin(an) * (R + 3), 34 * Math.sin(q * Math.PI), q, 1); }   // glints off the gold
    const pg = ctx.createLinearGradient(0, -R - 14, 0, -R + 10); pg.addColorStop(0, '#fff6c8'); pg.addColorStop(1, '#c8861a'); ctx.fillStyle = pg; ctx.strokeStyle = '#3a1404'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -R + 11); ctx.lineTo(-9, -R - 12); ctx.lineTo(9, -R - 12); ctx.closePath(); ctx.fill(); ctx.stroke();   // the pointer
  }
  ctx.restore();
}
const casinoMouse = () => Math.max(-1, Math.min(1, (mouse.x - VW / 2) / (VW / 2)));
// behind the wheel, a wall of cards scrolling past: three rows of real cards (every rank), the middle row running the other
// way, dimmed so the wheel stands out. Each row is drawn once onto the main canvas, copied into a strip and then just slid
// along (CASINO_WALL); until the card art has loaded the rows are card backs.
// PHONE LAG FIX (2026-11-28): the three rows were drawn in one frame, 30 cards at once, and most of the wall's cards are variants,
// whose coloured sheets (morecards.js tintedBank, three palettes each) were all made on the spot: the big hitch a moment after
// the Summoning Shrine opened. Now one row is drawn per frame, a variant on it is drawn through its filter once (TINT.noBuild:
// the strip keeps the picture, so its sheets are not needed), and the cards' art is decoded ahead in idle time (perfmemo.js PWARM,
// casinoWallCards). The same cards as before, in the same places.
let CASINO_WALL = null, CASINO_WALL_T = 0, CASINO_WALL_P = null, CASINO_WALL_CARDS = null;
function casinoWallCards() {
  if (CASINO_WALL_CARDS) return CASINO_WALL_CARDS;
  const W = CASINO.wall, ids = Object.keys(SPECIES).filter(id => D.monsters[id]); if (!ids.length) return null;
  const r = rng(77), rows = [];
  for (let k = 0; k < W.rows; k++) { const row = []; for (let i = 0; i < W.per; i++) { const sp = ids[Math.floor(r() * ids.length)]; row.push([sp, Math.floor(r() * r() * 10)]); } rows.push(row); }
  return (CASINO_WALL_CARDS = rows);
}
function casinoWallBake(now) {
  const W = CASINO.wall, cards = casinoWallCards(); if (!cards) return null;
  const P = CASINO_WALL_P || (CASINO_WALL_P = []), k = P.length, sw = W.per * (W.w + W.gap);
  const c = document.createElement('canvas'); c.width = sw * RES; c.height = W.h * RES; const g = c.getContext('2d');
  ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.clearRect(0, 0, sw, W.h);
  if (typeof TINT !== 'undefined') TINT.noBuild = true;
  try { cards[k].forEach(([sp, tier], i) => { const card = makeCard(sp, tier); try { drawTFCard(card, W.gap / 2 + i * (W.w + W.gap), 0, W.w, W.h, CARD_STILL, {}); } catch (e) { drawCardBack(W.gap / 2 + i * (W.w + W.gap), 0, W.w, W.h, now); } }); }
  finally { if (typeof TINT !== 'undefined') TINT.noBuild = false; }
  g.drawImage(cv, 0, 0, sw * RES, W.h * RES, 0, 0, sw * RES, W.h * RES); ctx.restore(); P.push(c);
  return P.length >= W.rows ? P : null;
}
// (called before the screen is clipped, so the rows can be drawn at the top left and copied; the frame then paints over them)
function casinoWallReady(now) { if (!CASINO_WALL && (CASINO_WALL_T ||= now) && now - CASINO_WALL_T > CASINO.wall.wait) CASINO_WALL = casinoWallBake(now); }
function drawCasinoFloor(now) {
  const W = CASINO.wall, S = PACHI.screen, sw = W.per * (W.w + W.gap);
  ctx.fillStyle = '#12061e'; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let k = 0; k < W.rows; k++) {
    const y = S.y + W.top - 30 + k * (W.h + W.rowGap), dir = k % 2 ? 1 : -1, off = ((now / W.ms[k]) % sw) * dir;
    for (let x = S.x - sw + (((off % sw) + sw) % sw); x < S.x + S.w; x += sw) {
      if (CASINO_WALL) ctx.drawImage(CASINO_WALL[k], x, y, sw, W.h);
      else for (let i = 0; i < W.per; i++) drawCardBack(x + W.gap / 2 + i * (W.w + W.gap), y, W.w, W.h, now);
    }
  }
  ctx.fillStyle = `rgba(20,6,40,${W.dim})`; ctx.fillRect(S.x, S.y, S.w, S.h);
  const v = ctx.createRadialGradient(VW / 2, 175, 110, VW / 2, 175, 390); v.addColorStop(0, 'rgba(10,2,20,0.1)'); v.addColorStop(1, 'rgba(8,2,14,0.8)'); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
}
function casinoPanel(x, y, w, h, label, now) {
  ctx.save(); ctx.shadowColor = 'rgba(255,190,70,0.5)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = 'rgba(10,4,16,0.9)'; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#c8861a'); g.addColorStop(1, '#fff0b8'); ctx.strokeStyle = g; ctx.lineWidth = 2; rrect(ctx, x + 1, y + 1, w - 2, h - 2, 6); ctx.stroke();
  const b = ctx.createLinearGradient(0, y + 5, 0, y + 20); b.addColorStop(0, '#e02040'); b.addColorStop(1, '#8a0c20'); ctx.fillStyle = b; rrect(ctx, x + 6, y + 5, w - 12, 15, 3); ctx.fill(); text(label, x + w / 2, y + 12.5, '#ffe9a8', 8.5);
}
function drawPaytable(now) {
  const T = CASINO.table, lit = Math.floor(now / 130) % RANKS.length; casinoPanel(T.x, T.y, T.w, T.h, 'PAYTABLE', now);
  RANKS.forEach((_, i) => {
    const t = RANKS.length - 1 - i, y = T.y + T.top + i * T.row, top = t === 9, col = t === 9 ? rankColor(9, now) : rankSolid(t);   // (the best at the top)
    if (i === lit || top) { ctx.fillStyle = top ? `rgba(255,210,63,${0.2 + 0.14 * Math.sin(now / 120)})` : 'rgba(255,255,255,0.08)'; ctx.fillRect(T.x + 6, y - 9, T.w - 12, 18); }
    text(RANKS[t], T.x + 12, y, col, 8.5, 'left'); textIn(T.w - 78, pachiTitle(t)[1], T.x + T.w / 2 - 1, y, top ? '#ffe08a' : '#a89878', 8); text(`${GACHA_RATES[t]}%`, T.x + T.w - 10, y, '#e8e2cf', 8, 'right');
  });
  text(`x10: one ${RANKS[GACHA_FLOOR.tier]}+ sure`, T.x + T.w / 2, T.y + T.h - 9, '#ffd27a', 6.5);   // (the x10 floor: gacha.js)
}
function drawRecord(pr, now) {
  const C = CASINO.record, cx = C.x + C.w / 2, best = pr.pullBest; casinoPanel(C.x, C.y, C.w, C.h, 'YOUR RECORD', now);
  text('BEST PULL', cx, C.y + 30, '#a89878', 8); text(best == null ? '— —' : RANKS[best], cx, C.y + 47, best == null ? '#6a6458' : rankColor(best, now), 16);
  text(best == null ? '' : `${pachiTitle(best)[1]} FEVER`, cx, C.y + 63, '#ffe9a8', 8); text(`Summons  ${pr.pulls || 0}`, cx, C.y + 82, '#e8e2cf', 8);
}
// the piles of cards either side of the buttons: edges in cream and gold, slightly untidy, with a card back on top
function casinoCardStacks(now) {
  const S = CASINO.stack;
  CASINO.stacks.forEach(([x, foot, n, lean], i) => {
    const top = foot - S.h / 2 - n * S.step;
    ctx.save(); ctx.translate(x, top); ctx.rotate(lean);
    for (let k = n; k >= 1; k--) { const dx = Math.sin(k * 2.7 + i) * 1.2; ctx.fillStyle = k % 3 === 0 ? '#c8a24a' : k % 2 ? '#f4ecd8' : '#b8ac98'; rrect(ctx, -S.w / 2 + dx, -S.h / 2 + k * S.step, S.w, S.h, 2.5); ctx.fill(); }
    drawCardBack(-S.w / 2, -S.h / 2, S.w, S.h, now);
    ctx.restore();
    const q = ((now / 1700) + i * 0.31) % 1; casinoFx(CASINO.fx.star8, CASINO.fx.white, x + S.w * 0.3, top - S.h * 0.3, 22 * Math.sin(q * Math.PI), q, 1);
  });
}
// the wheel lying on the floor in perspective: a shadow, a thick gold edge with bulbs, then the wheel itself foreshortened
function drawFloorWheel(cx, cy, R, ang, a, now) {
  const T = CASINO.circle.tilt, edge = R * 0.07;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + edge + 7, R + 14, (R + 14) * T, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0); g.addColorStop(0, '#5a2a08'); g.addColorStop(0.3, '#ffcf6a'); g.addColorStop(0.5, '#fff6c8'); g.addColorStop(0.7, '#d89a2a'); g.addColorStop(1, '#5a2a08');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + edge, R + 6, (R + 6) * T, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(cx - R - 6, cy, R * 2 + 12, edge);
  for (let i = 0; i < 28; i++) { const u = i / 27 * 2 - 1, on = (i + Math.floor(now / 70)) % 4 === 0, y = cy + edge * 0.5 + Math.sqrt(Math.max(0, 1 - u * u)) * (R + 6) * T; ctx.fillStyle = on ? '#fffbe0' : '#7a3a0c'; ctx.beginPath(); ctx.arc(cx + u * (R + 5), y, on ? 2.2 : 1.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, T); drawMagicCircle(0, 0, R, ang); ctx.restore();
  ctx.restore();
}
// light rising off the rim of the wheel
function casinoPillars(cx, cy, R, ang, now) {
  const C = CASINO, T = C.circle.tilt; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < C.pillars; i++) {
    const an = ang * 1.2 + i / C.pillars * Math.PI * 2, x = cx + Math.cos(an) * R * 0.9, y = cy + Math.sin(an) * R * 0.9 * T, h = C.pillarH * (0.7 + 0.3 * Math.sin(now / 240 + i)), w = 5 + 4 * (Math.sin(an) + 1), g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, 'rgba(200,140,255,0)'); g.addColorStop(1, i % 2 ? 'rgba(255,200,90,0.75)' : 'rgba(190,120,255,0.75)'); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
  }
  ctx.restore();
}
// the card of fate in the air (one card), turning slowly, with a beam under it and motes circling it
function drawFloatingDeck(cx, cy, floorY, now) {
  const C = CASINO, D = C.deck, F = C.fx, bob = Math.sin(now / 600) * 4, y = cy + bob, turn = Math.sin(now / 1500) * 0.45, sx = Math.cos(turn), T = C.circle.tilt;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, y, 0, floorY); g.addColorStop(0, 'rgba(255,220,130,0)'); g.addColorStop(1, 'rgba(255,210,110,0.2)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 34 * sx, y + 30); ctx.lineTo(cx + 34 * sx, y + 30); ctx.lineTo(cx + 52, floorY); ctx.lineTo(cx - 52, floorY); ctx.closePath(); ctx.fill();
  ctx.restore();
  casinoFx(F.ring, F.gold, cx, floorY, 150, 0, 0.55);   // its light on the wheel
  const orbit = back => { for (let i = 0; i < C.orbit; i++) { const an = now / 900 + i / C.orbit * Math.PI * 2, s = Math.sin(an); if ((s < 0) !== back) continue; const r = 62 + (i % 3) * 8, x = cx + Math.cos(an) * r, oy = y + s * r * T - 10 + (i % 4) * 9; if (i % 3) { ctx.fillStyle = i % 2 ? '#ffe08a' : '#ffffff'; ctx.fillRect(x - 1.2, oy - 1.2, 2.4 + s, 2.4 + s); } else casinoCoin(x, oy, 16 + s * 4, now + i * 60); } };
  orbit(true);
  ctx.save(); ctx.translate(cx, y); ctx.transform(sx, Math.sin(turn) * 0.1, 0, 1, 0, 0);
  drawCardBack(-D.w / 2, -D.h / 2, D.w, D.h, now, { glow: '#ffd23f', blur: 12 }); ctx.restore();
  orbit(false);
}
function drawCasinoShrine(game, m, now) {
  const C = CASINO, O = C.circle, pr = game.profile, coins = pr.coins || 0, wx = O.x, ang = m.ang || 0, L = cabLight(null, now);
  casinoWallReady(now); ctx.save(); clipScreen();
  drawCasinoFloor(now); drawFloorWheel(wx, O.y, O.r, ang, 1, now); casinoPillars(wx, O.y, O.r, ang, now);
  drawFloatingDeck(O.x, C.deck.y, O.y, now);
  drawPaytable(now); drawRecord(pr, now);
  ctx.restore();
  drawCabinetFrame(L, now); drawCabinetTray(L, now); drawLogoPlate('SUMMONING SHRINE', now);
  casinoCardStacks(now);
  summonTokens(coins, now, false);
  const left = nextCoinsIn(pr), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60; ledPlate(404, 310, 90, 22, coins, now, `+${COIN_PER_HOUR} in ${mm}:${String(ss).padStart(2, '0')}`);
  textIn(118, '1 ×10 · 2 ×100 · Esc leave', 449, 357, '#c8b8e8', 7);
}
// THE SUMMON TOKENS, in place of buttons: on the console stand a single face-down card on a gold stand (summon one) and a fan
// of ten (summon ten), each with a ribbon naming it. Point at one and it rises with a soft light round it; without the credits
// for it, it sits dim. GBTN still holds where they are clicked. busy: during the summon itself, both sit still.
const SUMMON_TOKEN = { ten: { n: 5, w: 36, h: 52, col: '#ffc21f', label: '×10', spread: 0.22 }, hund: { n: 7, w: 36, h: 52, col: '#5ab8ff', label: '×100', spread: 0.18 } };   // (more cards in the fan for the bigger summon)
function summonToken(B, T, on, hov, now) {
  const cx = B.x + B.w / 2, base = B.y + B.h - 14, lift = hov ? 5 + Math.sin(now / 200) : 0;
  ctx.save(); if (!on) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(cx, base + 3, B.w * 0.42, 6, 0, 0, Math.PI * 2); ctx.fill();   // the gold stand
  const sg = ctx.createLinearGradient(cx - B.w * 0.4, 0, cx + B.w * 0.4, 0); ['#6a3606', '#fff0b8', '#c8861a', '#fff6c8', '#6a3606'].forEach((c, i) => sg.addColorStop(i / 4, c)); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, base, B.w * 0.4, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a0a30'; ctx.beginPath(); ctx.ellipse(cx, base - 1, B.w * 0.33, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (hov && on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(cx, base - 24, 4, cx, base - 24, 46); G.addColorStop(0, hexA(T.col, 0.45)); G.addColorStop(1, hexA(T.col, 0)); ctx.fillStyle = G; ctx.fillRect(cx - 46, base - 70, 92, 92); ctx.restore(); }
  for (let i = 0; i < T.n; i++) {   // the card, or the fan
    const a = T.n > 1 ? (i - (T.n - 1) / 2) * T.spread : 0;
    ctx.save(); ctx.translate(cx, base - 2 - lift); ctx.rotate(a); drawCardBack(-T.w / 2, -T.h, T.w, T.h, now, hov && on && i === (T.n - 1) / 2 ? { glow: T.col, blur: 10 } : {}); ctx.restore();
  }
  const rw = B.w - 16, ry = base + 1;   // the ribbon (as wide as its own spot: three stand side by side)
  const rg = ctx.createLinearGradient(0, ry, 0, ry + 13); rg.addColorStop(0, T.col); rg.addColorStop(1, shadeOf(T.col)[2]); ctx.fillStyle = rg;
  ctx.beginPath(); ctx.moveTo(cx - rw / 2 - 6, ry); ctx.lineTo(cx + rw / 2 + 6, ry); ctx.lineTo(cx + rw / 2, ry + 6.5); ctx.lineTo(cx + rw / 2 + 6, ry + 13); ctx.lineTo(cx - rw / 2 - 6, ry + 13); ctx.lineTo(cx - rw / 2, ry + 6.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `8px ${FEVER.font}`; ctx.strokeStyle = '#10040c'; ctx.lineWidth = 2.5; const s = `${T.label} SUMMON`; ctx.strokeText(s, cx, ry + 7); ctx.fillStyle = '#ffffff'; ctx.fillText(s, cx, ry + 7); ctx.restore();
  ctx.restore();
}
function summonTokens(coins, now, busy) {
  const over = B => !busy && mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  for (const k of Object.keys(GBTN)) { const B = GBTN[k]; summonToken(B, SUMMON_TOKEN[k], busy || coins >= B.n, coins >= B.n && over(B), now); }
}
// behind the revealed cards: the casino on the big screen, with the wheel turning on the floor under them
function drawSummonStage(now) {
  const O = CASINO.circle; casinoWallReady(now); ctx.save(); clipScreen(); drawCasinoFloor(now); drawFloorWheel(O.x, 226, 190, now / 1500, 0.9, now);
  const S = PACHI.screen; ctx.fillStyle = 'rgba(8,4,14,0.3)'; ctx.fillRect(S.x, S.y, S.w, S.h); ctx.restore();
}

;
// ==== js/cabinet.js ====
'use strict';
// THE CABINET: the summon happens inside a premium pachinko machine that fills the view, a lacquered gold-rimmed console with lit
// glass dome buttons in front of a huge screen. Every part of the cabinet takes its light from the stage of the summon, so the
// frame is pre-rendered once per colour and cross-faded (cabLight).
// (2026-12-05, THE Z CARD FRAME, the user's pick after three rounds of mock-ups: "I want the Z card to be main focus, I WANT
// CARDS!" The frame is built from the game's own card back: the card's glowing Z emblem crowning the screen in a gold ring,
// tilted Z cards down both sides, a studded chrome
// rim trimmed in the card's gold with a gem in each gold corner, LED columns at the edges, and the violet crystal wall behind,
// calmer and darker toward the edges. Mock-ups, notes and the Gemini art it follows are in the side-session notes, summon-frame/.
// The old crystal frame (side gems, crown) is in _scrapped/cabinet.js.before_zcard_frame_2026-12-05.)
// (2026-12-05, later: the crown was first a big Z card with a fan of Z cards behind it. The user: "Make the fanning cards
// smaller ... eye sore with 2 of the same cards like that", then "remove the fanning cards", then "remove that card and replace
// it with the Shrine Z symbol". It is now the Z emblem cut from the card back. The card crown is in
// _scrapped/cabinet.js.before_z_sigil_crown_2026-12-05. Then "make the shrine symbol smaller": 46 across was cut to 26, about
// the height of the rim, the user's pick of four sizes.)
const CAB = {
  seed: 7, sweepMs: 9,
  themes: {
    violet: { hue: n => 272 + n * 42, sat: 88, light: 1, col: '#b48aff' },
    green: { hue: n => 165 + n * 34, sat: 95, light: 1.05, col: '#4affc0' },
    red: { hue: n => 350 + n * 14, sat: 95, light: 1, col: '#ff3048' },
    gold: { hue: n => 42 + n * 12, sat: 95, light: 1.1, col: '#ffd23f' },
    rainbow: { hue: (n, x, y) => (x * 0.7 + y * 0.9 + n * 30 + 360) % 360, sat: 100, light: 1.1, col: '#ffffff' },
    dark: { hue: n => 262 + n * 20, sat: 50, light: 0.26, col: '#3a2a5a' },
  },
  // the Z cards: side = [x, y, tilt] down the left (mirrored on the right); sigil = the crown: the card back's Z emblem
  // (a circle of the card back art, centre sx, sy, radius sr) drawn d across at (x, y) in a gold ring; ledX = the LED columns; wall = facet size, dimming, edge darkening
  cards: { w: 46, h: 69, side: [[30, 22, -0.34], [46, 94, 0.26], [31, 166, -0.22], [46, 238, 0.3]], sigil: { x: 320, y: 26, d: 26, sx: 120, sy: 165, sr: 56 } },
  ledX: 6, rim: 12, wall: { cell: 44, dim: 0.72, edge: 0.5 },
  tray: { top: 292, peak: 276 }, plate: { w: 236, y: 258, h: 28 },
  bake: {},
};
// the LED studs along the middle of the chrome rim (top and sides; the console hides the bottom)
CAB.studs = (() => { const S = PACHI.screen, p = [], d = 6.5; for (let x = S.x + 22; x < S.x + S.w - 14; x += 22) p.push([x, S.y - d]); for (let y = S.y + 22; y < S.y + S.h - 10; y += 22) { p.push([S.x - d, y]); p.push([S.x + S.w + d, y]); } return p; })();
// (LAG REPORT HF5FUT, 2026-12-03: each light is a ready-made picture, assets/cab/<name>.png, made by cabBakeDraw below with the
// same seed, so the same pixels; drawing one on the user's phone took 100-135 ms, a stall wherever it ran. Until its picture has
// loaded a light is drawn as before. After changing cabBakeDraw or CAB, make the pictures again: tools/test/cab_export.js)
const cabPic = name => 'assets/cab/' + name + '.png';
function cabBake(name) {
  const im = img(cabPic(name));
  if (im && im.complete && im.naturalWidth) return im;
  // (drawn while the picture loads, and kept only until it has; not kept before the card back has loaded, or the frame would
  // stay without its cards)
  if (CAB.bake[name]) return CAB.bake[name];
  const c = cabBakeDraw(name), cb = img(CARD_BACK); if (cb && cb.complete && cb.naturalWidth) CAB.bake[name] = c;
  return c;
}
const cabHsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${Math.max(0, Math.min(97, l))}%)`;
const cabChrome = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#ffffff', '#8a94a8', '#eef2f8', '#4a5468', '#dfe5ef', '#7a8498', '#ffffff'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabGold = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabRound = (g, d) => { const S = PACHI.screen; g.roundRect(S.x - d, S.y - d, S.w + 2 * d, S.h + 2 * d, Math.max(1, S.r + d)); };
const cabPoly = (g, P) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
// one Z card back, turned by a, with a coloured glow round it and optionally darkened
function cabCard(g, x, y, w, h, a, glow, blur, dark) {
  const im = img(CARD_BACK); g.save(); g.translate(x, y); g.rotate(a);
  if (glow) { g.shadowColor = glow; g.shadowBlur = blur; }
  if (im && im.complete && im.naturalWidth) g.drawImage(im, -w / 2, -h / 2, w, h); else { g.fillStyle = '#1a1440'; g.fillRect(-w / 2, -h / 2, w, h); }
  g.shadowBlur = 0; if (dark) { g.fillStyle = `rgba(6,2,16,${dark})`; g.fillRect(-w / 2, -h / 2, w, h); }
  g.restore();
}
function cabBakeDraw(name) {
  const T = CAB.themes[name], S = PACHI.screen, cx = VW / 2, E = CAB.cards, Wl = CAB.wall, c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  const g = c.getContext('2d'), r = rng(CAB.seed + 11), glow = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light); g.scale(2, 2);
  g.save(); g.beginPath(); g.rect(0, 0, VW, VH); cabRound(g, 0); g.clip('evenodd');
  g.fillStyle = '#08040e'; g.fillRect(0, 0, VW, VH);
  // the crystal wall: a jittered grid cut into triangles, each with its own light, brightest near the screen
  const C = Wl.cell, pts = [];
  for (let j = 0; j <= Math.ceil(VH / C) + 1; j++) { pts[j] = []; for (let i = 0; i <= Math.ceil(VW / C) + 1; i++) pts[j][i] = [i * C + (r() - 0.5) * C * 0.7, j * C + (r() - 0.5) * C * 0.7]; }
  const tri = (a, b, d) => {
    const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, n = r() * 2 - 1, dist = Math.max(Math.abs(x - VW / 2) - S.w / 2, Math.abs(y - (S.y + S.h / 2)) - S.h / 2), near = 1 - Math.min(1, Math.max(0, dist) / 70);
    const l = (18 + r() * r() * 66 + near * 14) * T.light * Wl.dim * (1 - Wl.edge * Math.min(1, Math.max(0, dist - 20) / 60));
    g.fillStyle = cabHsl(T.hue(n, x, y), T.sat, l); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; cabPoly(g, [a, b, d]); g.fill(); g.stroke();
  };
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < pts[j].length - 1; i++) { const a = pts[j][i], b = pts[j][i + 1], d = pts[j + 1][i], e = pts[j + 1][i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(b, e, d); } else { tri(a, b, e); tri(a, e, d); } }
  const vg = g.createRadialGradient(cx, 160, 220, cx, 160, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  // the LED columns' chrome channels, then the Z cards down both sides
  for (const x of [CAB.ledX, VW - CAB.ledX]) { g.fillStyle = '#0c0816'; g.fillRect(x - 4.5, 0, 9, 300); g.fillStyle = cabChrome(g, x - 5, 0, x + 5, 0); g.fillRect(x - 5, 0, 1, 300); g.fillRect(x + 4, 0, 1, 300); }
  for (const s of [1, -1]) for (const [x, y, a] of E.side) cabCard(g, s > 0 ? x : VW - x, y, E.w, E.h, s * a, glow, 16, 0);
  g.restore();
  // the chrome rim, bevelled, with a gold trim outside and a thin gold line round the screen
  const out = CAB.rim;
  g.fillStyle = 'rgba(0,0,0,0.8)'; g.beginPath(); cabRound(g, out + 2); cabRound(g, -1); g.fill('evenodd');
  g.fillStyle = cabChrome(g, S.x, S.y - out, S.x + S.w, S.y + S.h + out); g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  const sh = g.createLinearGradient(0, S.y - out, 0, S.y + S.h + out); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = sh; g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 0.8; g.beginPath(); cabRound(g, out - 0.6); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 1.2; g.beginPath(); cabRound(g, 0.2); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.6; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x - 14, 0, S.x + S.w + 14, 0); g.lineWidth = 2.2; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x, 0, S.x + S.w, 0); g.lineWidth = 0.9; g.beginPath(); cabRound(g, -0.2); g.stroke();
  for (const [x, y] of CAB.studs) { g.fillStyle = '#1a1024'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.6; g.stroke(); }
  // gold corner brackets with a gem, as on the card itself (blue and violet in turn)
  [[S.x - out, S.y - out, 1, 1, 210], [S.x + S.w + out, S.y - out, -1, 1, 280], [S.x - out, S.y + S.h + out, 1, -1, 280], [S.x + S.w + out, S.y + S.h + out, -1, -1, 210]].forEach(([x, y, sx, sy, hu]) => {
    const P = [[x, y], [x + sx * 26, y], [x + sx * 22, y + sy * 4], [x + sx * 4, y + sy * 4], [x + sx * 4, y + sy * 22], [x, y + sy * 26]];
    g.fillStyle = 'rgba(0,0,0,0.6)'; cabPoly(g, P.map(p => [p[0], p[1] + 1.5])); g.fill();
    g.fillStyle = cabGold(g, x, y, x + sx * 26, y + sy * 26); cabPoly(g, P); g.fill(); g.strokeStyle = '#4a2604'; g.lineWidth = 0.6; g.stroke();
    const gx = x + sx * 7.5, gy = y + sy * 7.5, gg = g.createRadialGradient(gx - 1, gy - 1, 0.5, gx, gy, 4.2); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.35, `hsl(${hu},100%,62%)`); gg.addColorStop(1, `hsl(${hu},100%,22%)`);
    g.fillStyle = cabGold(g, gx - 5, gy - 5, gx + 5, gy + 5); g.beginPath(); g.arc(gx, gy, 5.2, 0, 7); g.fill(); g.fillStyle = gg; g.beginPath(); g.arc(gx, gy, 4, 0, 7); g.fill();
  });
  // the crown: a halo, motes above it, then the Z emblem on a dark disc glowing in the stage colour, in a gold ring
  const hal = g.createRadialGradient(cx, 28, 4, cx, 28, 70); hal.addColorStop(0, cabHsl(T.hue(0, cx, 20), 100, 70 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.55)')); hal.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hal; g.fillRect(cx - 80, 0, 160, 100); g.restore();
  g.fillStyle = '#fff6c8'; for (let i = 0; i < 16; i++) { const an = -Math.PI * (0.08 + r() * 0.84), d = 40 + r() * 34, x = cx + Math.cos(an) * d * 1.25, y = 70 + Math.sin(an) * d; if (y < 30) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x, y, 0.6 + r() * 0.7, 0, 7); g.fill(); } } g.globalAlpha = 1;
  const Z = E.sigil, zr = Z.d / 2, cb = img(CARD_BACK);
  g.save(); g.shadowColor = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.9)'); g.shadowBlur = 16; g.fillStyle = '#0c0a2a'; g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.fill(); g.restore();
  if (cb && cb.complete && cb.naturalWidth) { g.save(); g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.clip(); g.drawImage(cb, Z.sx - Z.sr, Z.sy - Z.sr, 2 * Z.sr, 2 * Z.sr, Z.x - zr, Z.y - zr, Z.d, Z.d); g.restore(); }
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.4; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  g.strokeStyle = cabGold(g, Z.x - zr, Z.y - zr, Z.x + zr, Z.y + zr); g.lineWidth = 2; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  return c;
}
// which light the cabinet is in right now: { a, b, mix (how far from a to b), col }
function cabLight(m, now) {
  if (!m || !m.results) return { a: 'violet', b: 'gold', mix: 0.5 + 0.5 * Math.sin(now / 1800), col: '#c8a0ff' };
  const P = PACHI, k = m.pk, age = k.jacked ? m.t - k.jacked : -1;
  if (age >= 0) { if (age < P.blank) return { a: 'dark', b: 'dark', mix: 0, col: '#3a2a5a' }; return { a: 'rainbow', b: m.best >= P.bigFrom ? 'rainbow' : 'gold', mix: 0.5 + 0.5 * Math.sin(now / 200), col: `hsl(${(now / 3) % 360},100%,65%)` }; }
  if (m.t < P.start) return { a: 'dark', b: 'violet', mix: Math.min(1, m.t / P.start), col: '#b48aff' };
  if (m.reach && m.t > P.stops[2]) { const on = Math.floor(now / 110) % 2; return { a: 'green', b: 'red', mix: on * Math.min(1, (m.t - P.stops[2]) / 1600), col: on ? '#ff3048' : '#4affc0' }; }
  return { a: 'violet', b: 'green', mix: Math.min(1, Math.max(0, (m.t - P.start) / 900)), col: '#6ac8ff' };
}
function drawCabinetFrame(L, now) {
  const S = PACHI.screen, F = CASINO.fx, A = cabBake(L.a), cx = VW / 2, col = L.col.startsWith('#') ? L.col : '#ffffff'; ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(A, 0, 0, VW, VH); if (L.mix > 0 && L.b !== L.a) { ctx.globalAlpha = L.mix; ctx.drawImage(cabBake(L.b), 0, 0, VW, VH); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.roundRect(S.x - 5, S.y - 5, S.w + 10, S.h + 10, S.r + 4); ctx.clip('evenodd');
  ctx.globalCompositeOperation = 'lighter';
  const sx = ((now / CAB.sweepMs) % (VW + 400)) - 200, sw = ctx.createLinearGradient(sx - 90, 0, sx + 90, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  for (const x of [CAB.ledX, VW - CAB.ledX]) for (let i = 0; i < 22; i++) { const y = 10 + i * 12, on = (i + Math.floor(now / 70)) % 3 === 0; ctx.fillStyle = on ? L.col : 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 7; i++) { const q = ((now / 900) + i * 0.37) % 1, x = i % 2 ? 36 + (i % 3) * 12 : VW - 36 - (i % 3) * 12, y = 30 + (i * 97) % 240; casinoFx(F.star8, F.white, x, y, 36 * Math.sin(q * Math.PI), q * 2, 1); }
  // the rim's studs light one in five, chasing slowly round in the stage's colour, and the crown card breathes
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  CAB.studs.forEach(([x, y], i) => {
    const on = (i + Math.floor(now / 120)) % 5 === 0;
    if (on) { const G = ctx.createRadialGradient(x, y, 0, x, y, 5.5); G.addColorStop(0, hexA(col, 0.6)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); }
    ctx.fillStyle = on ? hexA('#ffffff', 0.8) : hexA(col, 0.22); ctx.beginPath(); ctx.arc(x, y, on ? 1.6 : 1.4, 0, 7); ctx.fill();
  });
  const k = 0.1 + 0.06 * Math.sin(now / 900), G = ctx.createRadialGradient(cx, 28, 2, cx, 28, 40); G.addColorStop(0, hexA(col, k)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - 40, 0, 80, 70);
  ctx.restore();
}
// the console in front of the screen: black-violet lacquer with crystal facets catching the light, a gold rim along its curved
// top, a strip of lights under the rim chasing in the machine's colour, and the screen's
// light spilling down over it
function cabTrayCurve(T, y0, join) { ctx[join ? 'lineTo' : 'moveTo'](0, T.top + 6 + y0); ctx.quadraticCurveTo(VW * 0.28, T.top + 2 + y0, VW * 0.4, T.peak + 8 + y0); ctx.quadraticCurveTo(VW / 2, T.peak - 8 + y0, VW * 0.6, T.peak + 8 + y0); ctx.quadraticCurveTo(VW * 0.72, T.top + 2 + y0, VW, T.top + 6 + y0); }
function cabTrayY(T, x) {   // the height of the rim at x (the curve sampled, close enough for lights)
  const u = x / VW, seg = (p0, p1, p2, t) => (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  if (u < 0.4) return seg(T.top + 6, T.top + 2, T.peak + 8, u / 0.4); if (u < 0.6) return seg(T.peak + 8, T.peak - 8, T.peak + 8, (u - 0.4) / 0.2); return seg(T.peak + 8, T.top + 2, T.top + 6, (u - 0.6) / 0.4);
}
function drawCabinetTray(L, now) {
  const T = CAB.tray, shape = () => { ctx.beginPath(); ctx.moveTo(0, VH); cabTrayCurve(T, 0, true); ctx.lineTo(VW, VH); ctx.closePath(); };
  ctx.save(); const g = ctx.createLinearGradient(0, T.peak, 0, VH); g.addColorStop(0, '#3a1c58'); g.addColorStop(0.25, '#1a0c2a'); g.addColorStop(1, '#06030a'); ctx.fillStyle = g; shape(); ctx.fill();
  shape(); ctx.clip();
  const r = rng(91); ctx.globalCompositeOperation = 'lighter';   // crystal facets in the lacquer
  for (let i = 0; i < 26; i++) { const x = r() * VW, y = T.peak + r() * (VH - T.peak), w = 18 + r() * 40, k = (Math.sin(now / 1400 + i) + 1) / 2; ctx.fillStyle = hexA(L.col.startsWith('#') ? L.col : '#c8a0ff', 0.03 + 0.05 * k); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + w * 0.3); ctx.lineTo(x + w * 0.4, y + w * 0.7); ctx.closePath(); ctx.fill(); }
  const lit = ctx.createLinearGradient(0, T.peak, 0, T.peak + 70); lit.addColorStop(0, L.col); lit.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.32; ctx.fillStyle = lit; ctx.fillRect(0, T.peak, VW, 72); ctx.globalAlpha = 1;
  const sx = ((now / 7) % (VW + 300)) - 150, sw = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.1)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, T.peak, VW, VH - T.peak);   // a gleam running along it
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  // the gold rim, then the lights under it
  const rim = ctx.createLinearGradient(0, 0, VW, 0); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((c, i) => rim.addColorStop(i / 6, c));
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 6; ctx.beginPath(); cabTrayCurve(T, 1); ctx.stroke();
  ctx.strokeStyle = rim; ctx.lineWidth = 3.5; ctx.beginPath(); cabTrayCurve(T, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); cabTrayCurve(T, -1); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 46; i++) {
    const x = 7 + i * (VW - 14) / 45, y = cabTrayY(T, x) + 7, on = (i + Math.floor(now / 80)) % 4 === 0, near = (i + Math.floor(now / 80)) % 4 === 1;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(x, y, 0, x, y, 7); G.addColorStop(0, L.col); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.7; ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.restore(); }
    ctx.fillStyle = on ? '#ffffff' : near ? L.col : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(x, y, on ? 1.8 : 1.3, 0, Math.PI * 2); ctx.fill();
  }
}
// a lit glass dome button. Returns nothing: GBTN decides the clicks
function cabDome(cx, cy, rx, ry, col, on, hov, now) {
  const F = CASINO.fx, press = hov ? 2 : 0;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 1.08, ry * 0.56, 0, 0, Math.PI * 2); ctx.fill();
  const ring = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); ['#6a3606', '#fff0b8', '#c8861a', '#fff6c8', '#6a3606'].forEach((c, i) => ring.addColorStop(i / 4, c)); ctx.fillStyle = ring; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.1, ry * 0.7, 0, 0, Math.PI * 2); ctx.fill();   // a gold socket
  ctx.fillStyle = '#0a0410'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.0, ry * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(cx, cy + ry * 0.4, 2, cx, cy + ry * 0.4, rx * 1.5); G.addColorStop(0, hexA(col.startsWith('#') ? col : '#ffffff', hov ? 0.5 : 0.3)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - rx * 1.5, cy - ry, rx * 3, ry * 3); ctx.restore(); }   // its light on the console
  ctx.translate(0, press);
  const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.45, 2, cx, cy, rx * 1.05); if (on) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, '#10061c'); } else { g.addColorStop(0, '#8a8698'); g.addColorStop(1, '#16121e'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  if (on) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.clip(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); casinoFx(F.twirl1, F.white, 0, 0, rx * 2.6, now / 300, hov ? 1 : 0.7); casinoFx(F.star9, F.gold, 0, 0, rx * 2.2 + 8 * Math.sin(now / 160), 0, 0.6); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx - rx * 0.12, cy - ry * 0.3, rx * 0.62, ry * 0.42, -0.2, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
}
function drawLogoPlate(str, now) {
  const P = CAB.plate, cx = VW / 2, y = P.y, w = P.w / 2, h = P.h, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.18, '#c8861a'); g.addColorStop(1, '#2a0a30');
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w + 16, y); ctx.lineTo(cx + w - 16, y); ctx.lineTo(cx + w, y + h / 2); ctx.lineTo(cx + w - 16, y + h); ctx.lineTo(cx - w + 16, y + h); ctx.lineTo(cx - w, y + h / 2); ctx.closePath(); ctx.fill(); ctx.restore();
  feverWord(str, cx, y + h / 2 - 1, 15, 9999, 0, true, now);
}
function ledPlate(x, y, w, h, value, now, sub) {
  const fx = x - 8, fy = y - 15, fw = w + 16, fh = h + (sub ? 34 : 22);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('CREDITS', x + w / 2, fy + 7.5, '#ffe08a', 7);
  ctx.fillStyle = '#16040a'; rrect(ctx, x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,90,0.5)'; ctx.lineWidth = 1; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `15px ${FEVER.font}`; ctx.fillStyle = 'rgba(255,50,60,0.12)'; ctx.fillText('8888', x + w / 2, y + h / 2); ctx.shadowColor = '#ff3a4a'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = '#ff4a5a'; ctx.fillText(String(value).padStart(4, '0'), x + w / 2, y + h / 2); ctx.restore();
  if (sub) text(sub, x + w / 2, y + h + 9, '#e8dcff', 7);
}
function clipScreen() { const S = PACHI.screen; ctx.beginPath(); ctx.roundRect(S.x, S.y, S.w, S.h, S.r); ctx.clip(); }

;
// ==== js/questmark.js ====
'use strict';
// QUEST MARKS: a speech bubble with a red "!" pops up over anyone or anything with something for you to do right now: taking
// on or moving a quest forward by talking to them. It is not shown while you are off doing the work, so a "!" always means
// "go here"; the main story's next goal has the same bubble with a gold star in it. Art: "Animated emote bubbles" by Romain Oltra (OpenGameArt, CC0), row 3 of the sheet, at assets/quest_mark.png.
const QMARK = { sheet: 'assets/quest_mark.png', star: 'assets/quest_star.png', size: 16, frames: 8, ms: 70, cycle: 3200, scale: 1, bob: 1.5, bobMs: 240, npcTop: 50, wellBank: '042', wellPlace: 'Windmill Hill' };
function questMarkNpc(game, a) {
  const pr = game.profile, w = game.world; if (!pr) return false;
  if (a.wanderer && !a.wanderer.done) return true;   // a traveller far from home
  const S = storyState(pr), C = storyChapter(pr), st = storyStep(pr);
  if (C && a.role === 'story' && a.storyTown === C.zone && st && st.id === 'town') return true;   // the chapter's closing Elder
  if (C && S.step === -1 && giverMatch(a, C)) return true;   // the next chapter's giver
  if (a.role === 'quest' && !(pr.quests && pr.quests.active.length)) return true;   // the Guild, when you carry no contract
  if (a.label === 'Washer Bree' && wellQ(pr).step === 1) return true;
  for (const Q of SIDE_QUESTS) {
    const q = sqOf(pr, Q.id), step = sqStep(pr, Q);
    if (!q && Q.giver === a.label && (pr.lv || 1) >= Q.lv) return true;
    if (q && step && step.type === 'talk' && step.who === a.label) return true;
  }
  if (a.role === 'collector' && curioReady(pr)) return true;
  if (favourMark(pr, a)) return true;   // today's small favour (folkday.js)
  if (a.role === 'tent' && w && w.door) { const S = tentState(pr, w.door.tentKey, w.door.tentRegion); return S.state === 0 || (S.state === 1 && S.have >= TENT.need); }
  if (a.role === 'tree' && w && w.door) { const T = treeState(pr, w.door.treeKey); if (T.state === 0 || (T.state === 1 && (T.kind === 'food' ? edibleCount(pr) >= T.need : T.have >= T.need))) return true; }
  return false;
}
function questMarkWell(game) { const pr = game.profile, w = game.world; if (!pr) return false; const n = wellQ(pr).step; return n === 0 || n === 3 || n === 5 || (n === 4 && !(w && w.actors.some(a => a.wellBoss && !a.dead))); }
const isQuestWell = o => o.bank === QMARK.wellBank && o.landmark === QMARK.wellPlace;
function drawQuestMark(x, y, now, star = false) {
  const M = QMARK, im = img(star ? M.star : M.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const fr = Math.min(M.frames - 1, Math.floor((now % M.cycle) / M.ms)), by = Math.round(y + Math.sin(now / M.bobMs) * M.bob), s = M.size * M.scale, sm = ctx.imageSmoothingEnabled;   // (it pops up afresh every few seconds)
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fr * M.size, 0, M.size, M.size, Math.round(x - s / 2), by - s / 2, s, s); ctx.imageSmoothingEnabled = sm;
}

;
// ==== js/home.js ====
'use strict';
// Home life in Hearthvale: your own house (choose its layout and colours), a farm beside it, a kitchen, hunger,
// a storage chest that catches spare loot, and relic pedestals that grant permanent buffs.
//
//   ITEMS     crops, seeds, food and meals (pr.items), shown in the bag beside the Zenonia 2 goods
//   HUNGER    drains while you hunt (not in town); hungry heroes hit softer; starving ones lose HP and strength
//             (worse the longer it lasts) and stop regaining MP
//   FARM      a 7 × 3 field (21 plots) right beside your home, and My Chest (the pantry) by the Farm Board: till the ground, plant seeds, water them from the lake, harvest; farming
//             earns Farm XP, and every Farm Level a point to spend on farming stats at the Farm Board
//   KITCHEN   turn crops and meat into meals: filling, worth more than their crops, and each gives its own buff
//             for several minutes (MEAL_FX)
//   STORAGE   duplicate cards and every piece of gear you are not wearing goes here; sell one or SELL ALL
//   RELICS    bosses drop relics; set them on the six pedestals in your home for permanent stat bonuses

// ---------------------------------------------------------------- icons (assets/home_icons.png, 32x32 each)
const HOME_BASE = 200000;   // icon ids at or above this come from the home sheet (see iconCentered)
D.icons.home = { img: 'assets/home_icons.png', frames: Array.from({ length: 67 }, (_, i) => [i * 32, 0, 32, 32]) };
const homeIcon = i => HOME_BASE + i;

// ---------------------------------------------------------------- items
const ITEMS = {
  wheat:   { name: 'Wheat',        icon: 0,  kind: 'crop', hunger: 6,  sell: 6,  desc: 'Golden grain. Bake it into bread, a tart or a burger bun.' },
  carrot:  { name: 'Carrot',       icon: 1,  kind: 'crop', hunger: 12, sell: 10, desc: 'Crunchy and sweet. For stew and salad.' },
  tomato:  { name: 'Tomato',       icon: 2,  kind: 'crop', hunger: 12, sell: 13, desc: 'Ripe and juicy. For stew, salad and burgers.' },
  pumpkin: { name: 'Pumpkin',      icon: 3,  kind: 'crop', hunger: 22, sell: 32, desc: 'A big one, and it sells well. Pie, anyone?' },
  berry:   { name: 'Strawberry',   icon: 4,  kind: 'crop', hunger: 10, sell: 12, desc: 'Sweet berries. For tarts, salad and pie.' },
  // newer crops, drawn with the game's own Zenonia 2 produce art (icon2)
  lettuce:   { name: 'Lettuce',      icon: 1,  icon2: 1028, kind: 'crop', hunger: 8,  sell: 9,  desc: 'Crisp and fresh, and quick to grow. A light snack that slowly heals.' },
  nectarine: { name: 'Nectarine',    icon: 4,  icon2: 1072, kind: 'crop', hunger: 14, sell: 24, desc: 'Sweet and sunny. A bite puts a spring in your step.' },
  moonflower: { name: 'Moonflower',   icon: 28, kind: 'rare', hunger: 0, sell: 800,  desc: 'Takes 3 days to bloom. Too rare to eat raw: cook it.' },
  dragonfruit: { name: 'Dragonfruit', icon: 29, kind: 'rare', hunger: 0, sell: 4000, desc: 'Takes a week to ripen. Too rare to eat raw: cook it.' },
  rope: { name: 'Rope', icon: 46, kind: 'rare', tool: true, use: 'use it at a well (Enter)', hunger: 0, price: 2500, sell: 500, desc: 'Long enough to reach the bottom of a well. Used up when it pulls something out.' },
  egg:  { name: 'Egg',  icon: 47, kind: 'crop', hunger: 10, sell: 25, desc: 'Laid this morning.' },
  milk: { name: 'Milk', icon: 48, kind: 'crop', hunger: 14, sell: 45, desc: 'Fresh from the cow.' },
  wool: { name: 'Wool', icon: 49, kind: 'rare', use: 'spin it into thread at the Workshop (Z), or sell it', hunger: 0, sell: 90, desc: 'Soft sheep\'s wool. Spin it into thread at the Workshop.' },
  truffle: { name: 'Truffle', icon: 50, kind: 'rare', use: 'use it at the Workshop (Z), or sell it', hunger: 0, sell: 220, desc: 'Your pig dug it up. Makes rare seeds and spices at the Workshop.' },
  // (2026-12-20, farm ideas 30 and 35) the Water Mill's flour, and the two Workshop pieces for the field (they work from your bag)
  flour: { name: 'Flour', icon: 0, kind: 'rare', use: 'bake it into bread at a kitchen', hunger: 0, sell: 25, desc: 'Ground by your Water Mill from three wheat. A kitchen bakes it into two loaves.' },
  scarecrow: { name: 'Scarecrow', icon: 0, icon2: 241, kind: 'rare', tool: true, use: 'it stands in Hearthvale\'s field while you own one', hunger: 0, sell: 200, desc: 'Keeps the birds off: every crop grows 10% faster.' },
  beebox: { name: 'Bee Box', icon: 0, icon2: 1032, kind: 'rare', tool: true, use: 'it stands by Hearthvale\'s field while you own one', hunger: 0, sell: 300, desc: 'Bees for the flowers: strawberries, nectarines and pumpkins may give one more, and a jar of honey each morning.' },
  feed: { name: 'Animal Feed', icon: 0, kind: 'rare', use: 'feed it to a farm animal (Enter)', hunger: 0, sell: 30, desc: 'A rich mix. An animal fed on it gives one extra.' },
  cheese: { name: 'Farmhouse Cheese', icon: 48, kind: 'food', hunger: 24, sell: 150, desc: 'Aged and sharp.' },
  // fish (icon2: the game's own Salmon and Smoked Salmon art from the second sheet)
  fish:        { name: 'Fresh Fish',   icon: 14, icon2: 1029, kind: 'crop', hunger: 8, sell: 40, desc: 'Caught this morning. Better cooked.' },
  prizefish:   { name: 'Prize Fish',   icon: 14, icon2: 1029, kind: 'rare', use: 'cook it at a campfire, or sell it', hunger: 0, sell: 300, desc: 'A rare catch. Too good to eat raw.' },
  grilledfish: { name: 'Grilled Fish', icon: 14, icon2: 921, kind: 'food', hunger: 28, sell: 70, desc: 'Crisp skin, a little salt.' },
  fishskewer:  { name: 'Fish Skewer',  icon: 11, icon2: 921, kind: 'food', hunger: 34, sell: 90, desc: 'Fish and tomato on a stick.' },
  smokedfish:  { name: 'Smoked Fish',  icon: 14, icon2: 921, kind: 'food', hunger: 40, sell: 160, desc: 'A day over the coals, and it keeps for a week.' },
  fishstew:    { name: 'Fish Stew',    icon: 14, icon2: 924, kind: 'food', hunger: 46, sell: 140, desc: 'Milky, peppery, and better the second day.' },
  fishpie:     { name: 'Fish Pie',     icon: 14, icon2: 924, kind: 'food', hunger: 50, sell: 170, desc: 'A proper crust on it, too.' },
  prizefillet: { name: 'Prize Fillet', icon: 14, icon2: 921, kind: 'food', hunger: 52, sell: 420, desc: 'Simple, because it does not need help.' },
  seafeast:    { name: 'Feast of the Deep', icon: 14, icon2: 924, kind: 'food', hunger: 70, sell: 560, desc: 'The kind of meal people row out for.' },
  skewer:     { name: 'Meat Skewer',          icon: 11, kind: 'food', hunger: 34, sell: 34, desc: 'Meat and tomato, turned over the coals.' },
  smokedmeat: { name: 'Smoked Meat',          icon: 14, kind: 'food', hunger: 38, sell: 40, desc: 'Slow and smoky.' },
  friedegg:   { name: 'Pan-Fried Eggs',       icon: 47, kind: 'food', hunger: 28, sell: 60, desc: 'Crisp at the edges.' },
  eggtoast:   { name: 'Egg on Toast',         icon: 10, kind: 'food', hunger: 34, sell: 55, desc: 'Simple and good.' },
  warmmilk:   { name: 'Warm Milk',            icon: 48, kind: 'food', hunger: 20, sell: 55, desc: 'Steaming in the cup.' },
  cheesetoast: { name: 'Melted Cheese Toast', icon: 25, kind: 'food', hunger: 42, sell: 190, desc: 'It stretches.' },
  trailstew:  { name: 'Trail Stew',           icon: 12, kind: 'food', hunger: 46, sell: 45, desc: 'One pot, whatever you had.' },
  pumpsoup:   { name: 'Pumpkin Soup',         icon: 39, kind: 'food', hunger: 44, sell: 95, desc: 'Sweet and thick.' },
  compote:    { name: 'Berry Compote',        icon: 36, kind: 'food', hunger: 30, sell: 70, desc: 'Stewed down in milk.' },
  truffletoast: { name: 'Truffle Toast',      icon: 50, kind: 'food', hunger: 32, sell: 260, desc: 'It smells like money.' },
  carrotcake: { name: 'Ash-Baked Carrot Cake', icon: 13, kind: 'food', hunger: 40, sell: 85, desc: 'Baked in the embers.' },
  moontea:    { name: 'Moonflower Tea',       icon: 32, kind: 'food', hunger: 16, sell: 900, desc: 'Pale and faintly glowing.' },
  grillnect:  { name: 'Grilled Nectarine',    icon: 4,  icon2: 1072, kind: 'food', hunger: 26, sell: 60, desc: 'Warm, soft and sticky-sweet.' },
  lettucewrap: { name: 'Lettuce Wrap',        icon: 11, icon2: 917,  kind: 'food', hunger: 32, sell: 40, desc: 'Grilled meat tucked in crisp leaves.' },
  firecarrot: { name: 'Fire-Roasted Carrots', icon: 1,  kind: 'food', hunger: 30, sell: 24, desc: 'Charred sweet over the campfire.' },
  chartomato: { name: 'Charred Tomatoes',     icon: 2,  kind: 'food', hunger: 28, sell: 30, desc: 'Blistered and smoky.' },
  toastberry: { name: 'Toasted Berries',      icon: 4,  kind: 'food', hunger: 26, sell: 28, desc: 'Warm, sticky and sweet.' },
  emberpump:  { name: 'Ember Pumpkin',        icon: 3,  kind: 'food', hunger: 40, sell: 45, desc: 'Baked whole in the coals.' },
  flatbread:  { name: 'Campfire Flatbread',   icon: 10, kind: 'food', hunger: 30, sell: 14, desc: 'Quick bread off a hot stone.' },
  seed_wheat:   { name: 'Wheat Seeds',   icon: 5, kind: 'seed', crop: 'wheat',   price: 10,  sell: 2, desc: 'Ripe in 5 min of wet soil · 3–5 wheat.' },
  seed_carrot:  { name: 'Carrot Seeds',  icon: 6, kind: 'seed', crop: 'carrot',  price: 14, sell: 3, desc: 'Ripe in 8 min of wet soil · 3–4 carrots.' },
  seed_tomato:  { name: 'Tomato Seeds',  icon: 7, kind: 'seed', crop: 'tomato',  price: 18, sell: 4, desc: 'Ripe in 12 min of wet soil · 3–4 tomatoes.' },
  seed_pumpkin: { name: 'Pumpkin Seeds', icon: 8, kind: 'seed', crop: 'pumpkin', price: 30, sell: 8, desc: 'Ripe in 20 min of wet soil · 2–3 pumpkins.' },
  seed_berry:   { name: 'Berry Seeds',   icon: 9, kind: 'seed', crop: 'berry',   price: 18, sell: 3, desc: 'Ripe in 10 min of wet soil · 3–5 strawberries.' },
  seed_lettuce:   { name: 'Lettuce Seeds',   icon: 6, kind: 'seed', crop: 'lettuce',   price: 14, sell: 2, desc: 'Ripe in 4 min of wet soil · 3–5 lettuces.' },
  seed_nectarine: { name: 'Nectarine Pits',  icon: 9, kind: 'seed', crop: 'nectarine', price: 24, sell: 6, desc: 'Ripe in 15 min of wet soil · 2–3 nectarines.' },
  seed_moonflower:  { name: 'Moonflower Seeds',  icon: 30, kind: 'seed', crop: 'moonflower',  price: 1500, sell: 300,  desc: '3 real days · water once a day · 2–3 moonflowers.' },
  seed_dragonfruit: { name: 'Dragonfruit Seeds', icon: 31, kind: 'seed', crop: 'dragonfruit', price: 5000, sell: 1000, desc: '7 real days · water once a day · 1–2 dragonfruit.' },
  bread:   { name: 'Bread',          icon: 10, kind: 'food', hunger: 35, price: 24, sell: 12, desc: 'Fresh from the oven.' },
  meat:    { name: 'Raw Meat',       icon: 14, kind: 'food', hunger: 8,  sell: 6,  desc: 'From the Wilds. Better cooked.' },
  roast:   { name: 'Roast Meat',     icon: 11, kind: 'meal', hunger: 45, sell: 30,  desc: 'Hearty.' },
  stew:    { name: 'Garden Stew',    icon: 12, kind: 'meal', hunger: 65, sell: 55,  desc: 'Warming.' },
  salad:   { name: 'Garden Salad',   icon: 24, kind: 'meal', hunger: 40, sell: 50,  desc: 'Light and fresh.' },
  tart:    { name: 'Berry Tart',     icon: 25, kind: 'meal', hunger: 40, sell: 60,  desc: 'Sweet!' },
  burger:  { name: "Hunter's Burger", icon: 26, kind: 'meal', hunger: 70, sell: 70, desc: 'Stacked high.' },
  pie:     { name: 'Pumpkin Pie',    icon: 13, kind: 'meal', hunger: 90, sell: 110, desc: 'A feast.' },
  leafsalad:   { name: 'Crisp Leaf Salad',   icon: 24, icon2: 920, kind: 'meal', hunger: 40, sell: 55, desc: 'Lettuce and tomato, nothing more.' },
  orchardbowl: { name: 'Orchard Fruit Bowl', icon: 25, icon2: 912, kind: 'meal', hunger: 45, sell: 80, desc: 'Nectarines and strawberries.' },
  moonbroth: { name: 'Moonlight Broth', icon: 32, kind: 'meal', hunger: 70, sell: 1800, desc: 'It glows faintly in the bowl.' },
  dragonfeast: { name: 'Dragon Feast', icon: 33, kind: 'meal', hunger: 100, sell: 8000, desc: 'Worth the week.' },
};
const itemIcon = id => ITEMS[id].icon2 != null ? ITEM2_BASE + ITEMS[id].icon2 : homeIcon(ITEMS[id].icon);
// Food buffs, for adventuring: everything you eat gives one, for `dur` ms of play. Two slots that stack: a cooked
// MEAL (pr.meal) and a SNACK (pr.snack: raw crops, meat, bread); eating replaces what is in that slot. Kept on the
// profile, so they last through town trips, map changes and saving.
//   atk / hp / mp: +% attack, max HP, max MP · armor: +DEF · crit: +crit % · speed ×move speed · spell ×spell damage
//   guard ×damage taken · regen HP %/s · mpr ×MP regen · exp ×EXP · slow ×hunger drain
const MEAL_FX = {
  // snacks: a few minutes, one good stat each
  wheat:   { slot: 'snack', name: 'Grain Snack',    dur: 240000, hp: 0.08 },
  carrot:  { slot: 'snack', name: 'Sharp Eyes',     dur: 240000, crit: 6 },
  tomato:  { slot: 'snack', name: 'Ripe Strength',  dur: 240000, atk: 0.1 },
  berry:   { slot: 'snack', name: 'Berry Pep',      dur: 240000, speed: 1.1, mpr: 1.3 },
  pumpkin: { slot: 'snack', name: 'Pumpkin Hide',   dur: 240000, hp: 0.12, armor: 3 },
  lettuce: { slot: 'snack', name: 'Garden Fresh',   dur: 240000, regen: 0.004 },
  nectarine: { slot: 'snack', name: 'Sunny Step',   dur: 240000, speed: 1.12 },
  meat:    { slot: 'snack', name: 'Raw Grit',       dur: 180000, atk: 0.08 },
  egg:     { slot: 'snack', name: 'Fresh Start',    dur: 300000, atk: 0.1, hp: 0.06 },
  cheese:  { slot: 'snack', name: 'Aged Strength',  dur: 480000, atk: 0.14, hp: 0.14 },
  milk:    { slot: 'snack', name: 'Strong Bones',   dur: 300000, hp: 0.1, armor: 4 },
  bread:   { slot: 'snack', name: 'Full Belly',     dur: 360000, hp: 0.1, slow: 0.6 },
  // campfire snacks: a little longer and a little stronger than the raw crops
  firecarrot: { slot: 'snack', name: 'Keen Eye',    dur: 420000, crit: 10 },
  grillnect:  { slot: 'snack', name: 'Sun-Warmed',  dur: 420000, speed: 1.18 },
  lettucewrap: { slot: 'snack', name: 'Light Hunter', dur: 420000, atk: 0.08, regen: 0.003 },
  chartomato: { slot: 'snack', name: 'Smoked Fury', dur: 420000, atk: 0.16 },
  toastberry: { slot: 'snack', name: 'Sugar Spark', dur: 420000, speed: 1.15, mpr: 1.6 },
  emberpump:  { slot: 'snack', name: 'Ember Hide',  dur: 480000, hp: 0.18, armor: 5 },
  flatbread:  { slot: 'snack', name: 'Trail Bread', dur: 480000, hp: 0.12, slow: 0.55 },
  fish:        { slot: 'snack', name: 'Raw Catch',    dur: 180000, mpr: 1.2 },
  grilledfish: { slot: 'snack', name: 'Light Step',   dur: 420000, speed: 1.12, crit: 3 },
  fishskewer:  { slot: 'snack', name: 'Hook and Line', dur: 420000, atk: 0.12, mpr: 1.4 },
  smokedfish:  { slot: 'snack', name: 'Long Smoke',   dur: 600000, atk: 0.15, mp: 0.15 },
  fishstew:    { slot: 'snack', name: 'Harbour Warmth', dur: 540000, hp: 0.16, regen: 0.005 },
  fishpie:     { slot: 'snack', name: 'Fisher\'s Luck', dur: 540000, crit: 8, exp: 1.1 },
  prizefillet: { slot: 'snack', name: 'Prize Catch',  dur: 600000, atk: 0.2, crit: 8 },
  seafeast:    { slot: 'snack', name: 'Fed by the Deep', dur: 720000, hp: 0.2, spell: 1.25 },
  skewer:     { slot: 'snack', name: 'Fired Up',     dur: 420000, atk: 0.14, crit: 5 },
  smokedmeat: { slot: 'snack', name: 'Smoked Grit',  dur: 600000, atk: 0.2 },
  friedegg:   { slot: 'snack', name: 'Good Morning', dur: 480000, atk: 0.12, hp: 0.1 },
  eggtoast:   { slot: 'snack', name: 'Steady Start', dur: 480000, hp: 0.14, slow: 0.7 },
  warmmilk:   { slot: 'snack', name: 'Calm Mind',    dur: 480000, mp: 0.2, mpr: 1.6 },
  cheesetoast: { slot: 'snack', name: 'Rich Reserve', dur: 540000, atk: 0.16, hp: 0.16, armor: 3 },
  trailstew:  { slot: 'snack', name: 'Road Mender',  dur: 480000, hp: 0.1, regen: 0.006 },
  pumpsoup:   { slot: 'snack', name: 'Warm Belly',   dur: 540000, hp: 0.2, armor: 4, slow: 0.7 },
  compote:    { slot: 'snack', name: 'Fruit Rush',   dur: 480000, speed: 1.2, mpr: 1.4 },
  truffletoast: { slot: 'snack', name: 'Lucky Nose', dur: 480000, crit: 12, exp: 1.15 },
  carrotcake: { slot: 'snack', name: 'Sweet Focus',  dur: 480000, crit: 8, spell: 1.15 },
  moontea:    { slot: 'snack', name: 'Moon Calm',    dur: 600000, spell: 1.3, mp: 0.25, mpr: 2 },
  // meals: long and strong
  roast:   { slot: 'meal', name: 'Hearty',          dur: 600000, atk: 0.3, hp: 0.15, regen: 0.005 },
  stew:    { slot: 'meal', name: 'Warm & Sturdy',   dur: 720000, hp: 0.4, armor: 8, guard: 0.8, regen: 0.01 },
  salad:   { slot: 'meal', name: 'Light & Quick',   dur: 720000, speed: 1.25, crit: 10, mpr: 2, slow: 0.75 },
  tart:    { slot: 'meal', name: 'Sugar Rush',      dur: 720000, spell: 1.4, mp: 0.3, mpr: 2.5 },
  burger:  { slot: 'meal', name: "Hunter's Feast",  dur: 720000, atk: 0.4, crit: 10, exp: 1.25 },
  pie:     { slot: 'meal', name: 'Grand Feast',     dur: 900000, atk: 0.3, hp: 0.3, armor: 6, crit: 10, exp: 1.4, regen: 0.0075, slow: 0.5 },
  leafsalad:   { slot: 'meal', name: 'Green Shield', dur: 720000, hp: 0.15, regen: 0.006, guard: 0.9 },
  orchardbowl: { slot: 'meal', name: 'Sunny Days',   dur: 720000, speed: 1.2, exp: 1.15, mpr: 1.5 },
  // the rare meals (Auto Feast leaves these for you to choose)
  moonbroth: { slot: 'meal', name: 'Moonlit',       dur: 1800000, rare: true, spell: 1.7, mp: 0.5, mpr: 3, regen: 0.01 },
  dragonfeast: { slot: 'meal', name: "Dragon's Might", dur: 1800000, rare: true, atk: 0.6, hp: 0.6, armor: 10, crit: 15, exp: 1.6, regen: 0.01, slow: 0.5 },
};
function mealText(F) {
  const pct = v => `+${Math.round(v * 100)}%`, mul = m => `${m >= 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`, out = [];
  if (F.atk) out.push(`${pct(F.atk)} ATK`);
  if (F.hp) out.push(`${pct(F.hp)} max HP`);
  if (F.mp) out.push(`${pct(F.mp)} max MP`);
  if (F.armor) out.push(`+${F.armor} DEF`);
  if (F.crit) out.push(`+${F.crit}% crit`);
  if (F.spell) out.push(`${mul(F.spell)} spell damage`);
  if (F.guard) out.push(`${mul(F.guard)} damage taken`);
  if (F.speed) out.push(`${mul(F.speed)} speed`);
  if (F.regen) out.push(`heal ${(F.regen * 100).toFixed(1).replace('.0', '')}% HP/s`);
  if (F.mpr) out.push(`×${F.mpr} MP regen`);
  if (F.exp) out.push(`${mul(F.exp)} EXP`);
  if (F.slow) out.push(`hunger drains ${F.slow === 0.5 ? 'half as fast' : `${Math.round((1 - F.slow) * 100)}% slower`}`);
  return out.join(' · ');
}
for (const id in MEAL_FX) { const I = ITEMS[id], F = MEAL_FX[id]; I.desc = `${I.desc} ${F.slot === 'meal' ? 'MEAL' : 'SNACK'} · ${F.name} for ${Math.round(F.dur / 60000)} min: ${mealText(F)}.`; }
// both slots merged into one effect (multipliers multiply, bonuses add); null when nothing is active
const FX_MUL = ['speed', 'spell', 'guard', 'mpr', 'exp', 'slow'];
function foodFx(pr) {
  const on = [pr.meal, pr.snack].filter(B => B && MEAL_FX[B.id] && B.ms > 0); if (!on.length) return null;
  const out = {};
  for (const B of on) for (const [k, v] of Object.entries(MEAL_FX[B.id])) {
    if (typeof v !== 'number' || k === 'dur') continue;
    out[k] = FX_MUL.includes(k) ? (out[k] || 1) * v : (out[k] || 0) + v;
  }
  return out;
}
// the stat part (ATK, HP, MP, DEF, crit) goes into profileStats, like relics
function mealStats(pr, st) {
  const F = foodFx(pr); if (!F) return;
  if (F.atk) st.atk = Math.round(st.atk * (1 + F.atk) * 10) / 10;
  if (F.hp) st.hp = Math.round(st.hp * (1 + F.hp));
  if (F.mp) st.mp = Math.round(st.mp * (1 + F.mp));
  if (F.armor) st.def = (st.def || 0) + F.armor;
  if (F.crit) st.crit = (st.crit || 0) + F.crit;
}
// the hero's active food buffs, refreshed every frame from the profile; when one runs out the stats are rebuilt
function mealTick(game, w, dt) {
  const pr = game.profile, p = w.player;
  for (const k of ['meal', 'snack']) {
    const B = pr[k]; if (!B) continue;
    if (!p.dead) B.ms -= dt;
    if (B.ms <= 0) { pr[k] = null; game.toast(`${MEAL_FX[B.id] ? MEAL_FX[B.id].name : 'Food buff'} wore off${k === 'meal' ? ' — cook another meal at home' : ''}`, '#c9c1a8'); game.refreshPlayer(); return; }
  }
  p.meal = foodFx(pr);
  p.mealMs = pr.meal ? pr.meal.ms : 0; p.snackMs = pr.snack ? pr.snack.ms : 0;
}
const addItem = (pr, id, n = 1) => { pr.items = pr.items || {}; pr.items[id] = (pr.items[id] || 0) + n; if (pr.items[id] <= 0) delete pr.items[id]; };
const itemCount = (pr, id) => (pr.items && pr.items[id]) || 0;
// the bag lists these with the goods: entries look like goods entries with it.home set
function homeGoodsEntries(pr) {
  return Object.keys(pr.items || {}).filter(id => ITEMS[id] && pr.items[id] > 0).map(id => ({ idx: 'h:' + id, n: pr.items[id], it: { name: ITEMS[id].name, tier: 0, sub: -1, cat: 9, lv: 0, home: id } }));
}
function useHomeItem(game, id) {
  const I = ITEMS[id], pr = game.profile, w = game.world, p = w && w.player;
  if (I.kind === 'seed') { game.toast(`${I.name}: plant them on a farm plot beside your home`, '#c8e8a0'); return false; }
  if (I.use) { game.toast(`${I.name}: ${I.use}`, '#c8e8a0'); return false; }
  if (I.kind === 'rare') { game.toast(`${I.name}: cook it in your kitchen, or sell it`, '#c8e8a0'); return false; }
  if (I.kind === 'crop' || I.kind === 'food' || I.kind === 'meal') {
    if ((pr.hunger ?? 80) >= 100 && !MEAL_FX[id]) { game.toast('You are full', '#c9c1a8'); return false; }   // anything with a buff can still be eaten
    pr.hunger = Math.min(100, (pr.hunger ?? 80) + I.hunger);
    const F = MEAL_FX[id];
    if (F) { pr[F.slot] = { id, ms: F.dur * heartyMul(pr) }; game.refreshPlayer(); }   // the new stats (max HP, ATK…) apply at once
    const pp = w && w.player;
    const frac = F && F.slot === 'meal' ? 0.3 : 0.1;
    if (pp && w) { const p = pp; heal(w, p, p.maxHp * frac); w.rings.push({ x: p.x, y: p.y, r: 22, t: 0, col: '#ffd27a' }); if (F) w.rings.push({ x: p.x, y: p.y, r: 34, t: -120, col: '#fff3b0' }); }
    // whatever you eat heals your hound by the same share of its HP (you share the snack)
    const dog = w && w.actors.find(a => a.pet && !a.heroPartner && !a.netOf && !a.dead), dogHurt = dog && dog.hp < dog.maxHp;
    if (dogHurt) { heal(w, dog, dog.maxHp * frac, true); floatText(w, dog.x, dog.y - 30, `+${Math.round(dog.maxHp * frac)} ♥`, '#ff9ab8', 7); w.rings.push({ x: dog.x, y: dog.y, r: 16, t: 0, col: '#ff9ab8' }); }
    game.toast((F ? `Ate ${I.name} — ${F.name} for ${Math.round(F.dur * heartyMul(pr) / 60000)} min: ${mealText(F)}` : `Ate ${I.name} — hunger ${Math.round(pr.hunger)}/100`) + (dogHurt ? ' · your hound feels better too' : ''), '#ffd27a');
    addItem(pr, id, -1); game.save();
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- hunger
// Drains one point every 10 s while you are out in the Wilds (black holes and rifts too) — a third as fast while you
// stand idle. Above 80 you are full
// (+5% damage); below 30 hungry (−15% damage); at 0 starving — no MP regeneration, and it gets worse the longer it
// lasts (STARVE): out of town you lose 10 HP every 3 s, and you deal 25% less damage; every 15 s more of starving
// adds 5 HP to each loss (up to 40) and 5% to the damage cut (up to 75%). Town is safe from the HP loss (the clock
// pauses there too), and starving wears you down until it kills you. Eating anything ends it.
// GENTLE HUNGER (2026-11-27, the user chose "slow and gentle"): full to empty in about 30 minutes of hunting (it took about 4),
// and starving only takes 10% off your damage: no HP loss, no getting worse (it cost 10-40 HP every 3 s and up to 75% damage)
const HUNGER = { drainMs: 18000, full: 80, hungry: 30, idleAfter: 3000, idleRate: 1 / 3, newLv: 6, newRate: 0.5 };   // idle: a third of the pace; a hero below Lv 6 (still learning the ropes) at half
const STARVE = { tickMs: 3000, hp: 0, hpUp: 0, hpMax: 0, cut: 0.1, cutUp: 0, cutMax: 0.1, stepMs: 15000 };
function hungerState(h) { return h <= 0 ? 'starving' : h < HUNGER.hungry ? 'hungry' : h >= HUNGER.full ? 'full' : 'ok'; }
const HUNGER_MUL = { hungry: 0.85, ok: 1, full: 1.05 };
const starveStage = pr => Math.floor((pr.starveMs || 0) / STARVE.stepMs);
const starveCut = pr => Math.min(STARVE.cutMax, STARVE.cut + STARVE.cutUp * starveStage(pr));   // share of damage lost
const starveHp = pr => Math.min(STARVE.hpMax, STARVE.hp + STARVE.hpUp * starveStage(pr));      // HP lost per tick
// Anything that restores health eases hunger too: potions, healing goods, the bed, the healer and inn. It fills
// HEAL_FEED points for a full heal (so a 30% potion gives +12). Returns the points gained, for the message.
const HEAL_FEED = 40;
function healFeeds(game, frac) {
  const pr = game.profile; if (!pr || !(frac > 0)) return 0;
  const before = pr.hunger ?? 80; pr.hunger = Math.min(100, before + Math.round(Math.min(1, frac) * HEAL_FEED));
  return Math.round(pr.hunger - before);
}
const fedNote = n => n > 0 ? ` · +${n} hunger` : '';
function hungerTick(game, w, dt) {
  const pr = game.profile, p = w.player; if (!pr || !p) return;
  if (pr.hunger == null) pr.hunger = 80;
  mealTick(game, w, dt);
  // (2026-12-19, tester) X or a tap beside a growing crop: dig it up
  digTick(game);
  ripeTick(game, dt);
  const out = w.cave || w.rift || (w.overworld && !inTown(p.x));
  // idle (not moving or fighting for 3 s): hunger drains at a third of the pace
  const moved = Math.abs(p.x - (p.hungerX ?? p.x)) + Math.abs(p.y - (p.hungerY ?? p.y)) > 0.3 || p.state !== 'free';
  p.hungerX = p.x; p.hungerY = p.y; p.idleT = moved ? 0 : (p.idleT || 0) + dt;
  const idle = p.idleT > HUNGER.idleAfter;
  if (out && !p.dead) {
    pr.hungerAcc = (pr.hungerAcc || 0) + dt * (idle ? HUNGER.idleRate : 1) * ((p.meal && p.meal.slow) || 1) * ((pr.lv || 1) < HUNGER.newLv ? HUNGER.newRate : 1);
    while (pr.hungerAcc >= HUNGER.drainMs) {
      pr.hungerAcc -= HUNGER.drainMs; pr.hunger = Math.max(0, pr.hunger - 1);
      if (pr.hunger === HUNGER.hungry - 1) game.toast('Your stomach growls… eat something (press B for MEAL TIME)', '#ffb07a');
      if (pr.hunger === 0) game.toast('Starving: your blows are a little weaker until you eat', '#ffb07a');
    }
  }
  const st = hungerState(pr.hunger);
  p.starving = st === 'starving';
  if (!p.starving) { pr.starveMs = 0; pr.starveAcc = 0; pr.starveWarned = false; p.hungerMul = HUNGER_MUL[st]; return; }
  p.hungerMul = 1 - starveCut(pr);
  if (!out || p.dead) return;
  const before = starveStage(pr);
  pr.starveMs = (pr.starveMs || 0) + dt; pr.starveAcc = (pr.starveAcc || 0) + dt;
  if (starveHp(pr) > 0 && starveStage(pr) > before) game.toast(`Starving worse — ${Math.round(starveCut(pr) * 100)}% weaker, −${starveHp(pr)} HP every 3 s`, '#ff6a5a');
  while (starveHp(pr) > 0 && pr.starveAcc >= STARVE.tickMs && !p.dead) {
    pr.starveAcc -= STARVE.tickMs;
    const n = starveHp(pr);
    p.hp = Math.max(0, p.hp - n);
    floatText(w, p.x, p.y - 40, '-' + n, '#ff6a5a', 9);
    w.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: '#ff5a3a' });
    if (p.hp <= p.maxHp * 0.2 && !pr.starveWarned) { pr.starveWarned = true; game.toast('Starving to death — eat something now!', '#ff6a5a'); }
  }
}

// ---------------------------------------------------------------- farm (six plots beside the home, in the village)
// A planted seed only grows while its soil is wet. Watering (Enter on a dry plot) uses one fill of your watering can
// and keeps the soil wet for a while; refill the can at the lake shore south of the farm. `grow` is how long a crop must spend
// growing, not wall-clock time: a plot left dry grows at a quarter of the pace. One watering lasts 12 minutes (more with
// Deep Soak), so you can water, go hunting, and come back to ripe crops. A plot is rough ground (null) until you till it
// ({ tilled: true }), then holds a crop: { tilled, crop, grown (ms), t (last tally), wet (until) }; a harvest leaves it
// rough again. The soil is the Cute Fantasy farmland autotile (assets/farm_tiles.png, tools/build_farm_tiles.py).
// RARE CROPS (`long`) take real days on the clock, so Green Thumb and a full field don't hurry them. One watering lasts
// a whole day (LONG_WET): skip a day and that day counts for a quarter, so it comes up late but never dies.
D.farmTiles = 'assets/farm_tiles.png';   // three 3x3 autotiles side by side: tilled, wet, rough
const CROPS = {
  wheat: { grow: 300000, yield: [3, 5], col: '#f2c84a' }, carrot: { grow: 480000, yield: [3, 4], col: '#f07a1a' },
  tomato: { grow: 720000, yield: [3, 4], col: '#e0281e' }, berry: { grow: 600000, yield: [3, 5], col: '#ff4a5a' },
  pumpkin: { grow: 1200000, yield: [2, 3], col: '#f08a20' },
  lettuce: { grow: 240000, yield: [3, 5], col: '#e8ffa8' }, nectarine: { grow: 900000, yield: [2, 3], col: '#ffa47a' },
  moonflower: { grow: 3 * 864e5, yield: [2, 3], col: '#bfe0ff', long: true, xp: 150 }, dragonfruit: { grow: 7 * 864e5, yield: [1, 2], col: '#ff3a8a', long: true, xp: 400 },
};
// (2026-12-20, farm idea 24) GOLDEN CROPS are kept: each crop has a Golden one (the crop's own picture), worth three times the
// price at the store, or a big meal (twice the hunger)
for (const k of Object.keys(CROPS)) if (!CROPS[k].long && ITEMS[k]) { const I = ITEMS[k];
  ITEMS['gold_' + k] = { name: 'Golden ' + I.name, icon: I.icon, icon2: I.icon2, kind: 'food', hunger: I.hunger * 2, sell: I.sell * 3, desc: 'A gold-star crop. Three times the price at the store, or a big meal.' }; }
// Farming stats: one point per Farm Level, spent at the Farm Board. Farm XP comes from planting, watering and harvests.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): the old list had three watering skills, two growth
// skills and two yield rolls. Now eight farming skills that each do something different, then the two HOME ones. The ids
// thumb / can / soak / harvest are kept (other files read sk.soak through wetMs, pet.js reads sk.autoEat); spout and saver
// were folded into can and harvest. cost(l) = Farm Points for the next level (default 1). Saves from before are refunded
// once (farmer(), FARM_SK_V).
const FARM_SKILLS = {
  thumb:   { name: 'Green Thumb',   icon: 43, max: 10, desc: l => `Crops grow ${l * 10}% faster` },
  can:     { name: 'Watering Can',  icon: 23, max: 9,  desc: l => `Holds ${4 + l} waterings · each waters ${1 + 2 * canReach(l)} plot${canReach(l) ? 's in a row' : ''}` },
  soak:    { name: 'Rain Charm',    icon: 35, max: 5,  desc: l => `Soil stays wet ${Math.round(wetMs(l) / 60000)} min${l >= 5 ? ' · a daily rain waters every plot' : ''}` },
  harvest: { name: 'Rich Harvest',  icon: 0,  max: 10, desc: l => `+1 crop ${l * 10}% · +2 crops ${l * 4}% · seeds back ${25 + l * 7}%` },
  seed:    { name: 'Auto Seed',     icon: 5,  max: 2,  cost: l => 2 + l, desc: l => !l ? 'Off' : l === 1 ? 'Replants a plot from your bag as you harvest it' : 'Replants plots you or Auto Harvest pick' },
  sprink:  { name: 'Auto Water',    icon: 36, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `Sprinklers every ${sprinkMin(l)} min water ${l >= 5 ? 'every dry plot' : `${sprinkPlots(l)} dry plots`}` },
  reap:    { name: 'Auto Harvest',  icon: 27, max: 3,  cost: l => 2 + l, desc: l => ['Off', 'Picks crops as you walk past · the sky farm from anywhere', 'Picks the whole field near it or home · sky farm anywhere', 'Also every ripe crop each morning · sky farm anywhere'][l] },
  gold:    { name: 'Golden Crops',  icon: 21, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `${l * 3}% a harvest has a Golden crop: 3x the price, or a big meal` },
  hound:   { name: 'Loyal Hound',   npc: '100', home: true, max: 1, desc: l => l ? 'Your dog fights at your side (N)' : 'Grandpa brings your dog back: it fights, casts a card' },
  autoEat: { name: 'Auto Feast',    icon: 11, home: true, max: 5, desc: l => !l ? 'Off' : `Eats below ${autoEatAt(l)} hunger${l >= 5 ? ', keeps SNACK + MEAL up' : l >= 3 ? ', keeps SNACK up' : ''}` },
  // (2026-12-24, the user: "for 20 level farm points a skill for a demensional Farm") its own card beside Hearthvale's field: js/dimfarm.js
  dim:     { name: 'Dimensional Farm', icon: 40, home: true, max: 1, cost: () => 20, desc: l => l ? 'A card by your field leads to a farm in the sky: 154 plots' : 'Not learned yet' },
};
// (2026-12-25, the user: "add the skill to farm Godly fisher auto fish for you but cost 100 of combined fish in inventory to unlock gain 5 to 10
// every 8min") GODLY FISHER: unlocked with fish and not Farm Points, any mix of FISHER.kinds (Prize Fish go last); then FISHER.n Fresh Fish
// into your bag every FISHER.every while you play, wherever you are
const FISHER = { cost: 100, every: 8 * 60000, n: [5, 10], kinds: ['fish', 'prizefish'] };
FARM_SKILLS.fisher = { name: 'Godly Fisher', item: 'fish', home: true, max: 1, fish: FISHER.cost, cost: () => 0, desc: l => l ? `${FISHER.n[0]} to ${FISHER.n[1]} Fresh Fish into your bag every ${FISHER.every / 60000} min` : 'Not unlocked yet' };
// (the same day, the user: "add more farm skills so we can use excess farm exp points") THE SECOND PAGE, `more`: what they do is in
// farmskills.js. Together 140 points, and Earth's Gift has no top level.
const FSK = { sprout: 0.08, giant: 0.02, giantX: 5, rare: 0.1, dream: 5, dreamGap: 3600000, herd: 0.12, forager: 0.15, market: 0.1, orders: 0.15, cook: 0.08, hearty: 0.1, power: 0.02, powerMs: 300000, gift: 0.005 };
{ const q = v => `${Math.round(v * 1000) / 10}%`, more = (name, item, cost, desc, x) => Object.assign({ name, item, more: true, max: 5, cost: () => cost, desc: l => l ? desc(l) : 'Not learned yet' }, x);
  Object.assign(FARM_SKILLS, {
    sprout:  more('Second Sprout', 'lettuce', 3, l => `${q(l * FSK.sprout)} of picked plants grow back without a seed`),
    giant:   more('Giant Crops', 'pumpkin', 3, l => `${q(l * FSK.giant)} of harvests are giant: ${FSK.giantX} times as many`),
    rare:    more('Rare Thumb', 'moonflower', 3, l => `Moonflower and Dragonfruit grow ${q(l * FSK.rare)} faster`),
    dream:   more('Sweet Dreams', 'warmmilk', 2, l => `Sleeping moves crops ${l * FSK.dream} min ahead (once an hour)`),
    herd:    more('Happy Herd', 'egg', 2, l => `${q(l * FSK.herd)} chance an animal gives one more`),
    forager: more('Forager', 'berry', 2, l => `${q(l * FSK.forager)} chance to find more at herbs and ore`),
    market:  more('Market Friend', 'gold_wheat', 2, l => `The Grocer pays ${q(l * FSK.market)} more for crops, eggs, milk, fish`),
    orders:  more('Trusted Farmer', 'wheat', 2, l => `Farm orders pay ${q(l * FSK.orders)} more gold and XP${l >= 5 ? ', +1 coin' : ''}`),
    cook:    more('Home Cook', 'skewer', 3, l => `${q(l * FSK.cook)} chance to cook a second dish for free`),
    hearty:  more('Hearty Meals', 'carrotcake', 3, l => `SNACK and MEAL buffs last ${q(l * FSK.hearty)} longer`),
    power:   more('Harvest Power', 'carrot', 3, l => `Harvesting gives +${q(l * FSK.power)} attack for ${FSK.powerMs / 60000} minutes`),
    gift:    more("Earth's Gift", 'dragonfruit', 5, l => `+${q(l * FSK.gift)} attack and health, for good`, { max: Infinity }),
  });
}
const heartyMul = pr => 1 + ((pr.farmer && pr.farmer.sk && pr.farmer.sk.hearty) || 0) * FSK.hearty;
function secondDish(game, R) {   // HOME COOK, at the stove and over the fire
  const pr = game.profile; if (Math.random() >= farmer(pr).sk.cook * FSK.cook) return;
  addItem(pr, R.out, R.n); game.toast(`Home Cook: a second ${ITEMS[R.out].name} for free!`, '#ffe9a8');
}
const fishHave = pr => FISHER.kinds.reduce((s, k) => s + itemCount(pr, k), 0);
function fishPay(pr) { let left = FISHER.cost; for (const k of FISHER.kinds) { const n = Math.min(left, itemCount(pr, k)); if (n) addItem(pr, k, -n); left -= n; } }
const farmSkCost = (k, l) => (FARM_SKILLS[k].cost ? FARM_SKILLS[k].cost(l) : 1);
// Watering Can: every third level the fill reaches one more plot each side (lv 3, 6, 9: 3, 5, 7 plots)
const canReach = l => Math.min(3, Math.floor((l || 0) / 3));
// Auto Water: minutes between sprinkles, and how many dry plots each one waters (level 5: all of them)
const sprinkMin = l => [0, 5, 4, 3, 3, 2][l] || 2;
const sprinkPlots = l => [0, 3, 5, 8, 12, 999][l] || 0;
const FARM_SK_V = 2;
const autoEatAt = l => 10 + l * 10;
// AUTO FEAST (Farm Board skill): once a second, out in the world, eat something when hunger runs low — the plain food
// that fills you best without going far past full (meals are saved for their buffs) — and from level 3 keep the SNACK
// buff running, from level 5 the MEAL buff too, with the best one you carry.
function autoEatTick(game, w, dt) {
  game.autoEatT = (game.autoEatT || 0) + dt; if (game.autoEatT < 1000) return; game.autoEatT = 0;
  const pr = game.profile, L = (pr.farmer && pr.farmer.sk && pr.farmer.sk.autoEat) || 0, p = w.player;
  if (!L || !p || p.dead || game.menu) return;
  const have = Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind) && !(MEAL_FX[id] && MEAL_FX[id].rare));
  const eat = id => { if (useHomeItem(game, id)) game.toast(`Auto Feast: ate ${ITEMS[id].name}`, '#b8ff8a'); };
  const hu = pr.hunger ?? 80;
  if (hu < autoEatAt(L)) {
    const plain = have.filter(id => !MEAL_FX[id] || MEAL_FX[id].slot === 'snack');
    const pickBest = plain.sort((a, b) => Math.abs(100 - hu - ITEMS[a].hunger) - Math.abs(100 - hu - ITEMS[b].hunger))[0];
    if (pickBest) { eat(pickBest); return; }
  }
  for (const [slot, need] of [['snack', 3], ['meal', 5]]) {
    if (L < need || (pr[slot] && pr[slot].ms > 0)) continue;
    const best = have.filter(id => MEAL_FX[id] && MEAL_FX[id].slot === slot).sort((a, b) => MEAL_FX[b].dur - MEAL_FX[a].dur || ITEMS[b].sell - ITEMS[a].sell)[0];
    if (best) { eat(best); return; }
  }
}
const wetMs = l => 720000 + (l || 0) * 120000, DRY_GROW = 0.25, LONG_WET = 864e5;
const farmXpNeed = lv => 20 + lv * 15;
function farmer(pr) {
  const F = pr.farmer = pr.farmer || { lv: 1, xp: 0, pts: 0, sk: {}, water: 4, skv: FARM_SK_V };
  F.sk = F.sk || {};
  if (!F.rowSeedV) { F.rowSeedV = 1; delete F.rowSeed; }   // (2026-12-30: rows' own seeds set by the old S key, mostly by accident, are cleared once: updatePlant)
  // (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): a save from before the new skill list gets every
  // point it spent on farming skills back (Loyal Hound and Auto Feast are unchanged and stay), and one message says so
  // (farmSkillTick). Growth so far is tallied at the old Green Thumb speed first.
  if (F.skv !== FARM_SK_V) {
    F.skv = FARM_SK_V;
    for (const P of pr.farm || []) if (P && P.crop && CROPS[P.crop] && P.t != null) settlePlot(P, pr);
    let back = 0;
    for (const k of ['thumb', 'soak', 'can', 'spout', 'harvest', 'saver']) { back += F.sk[k] || 0; F.sk[k] = 0; }
    delete F.sk.spout; delete F.sk.saver;
    if (back) { F.pts = (F.pts || 0) + back; F.renewed = 1; }
    F.water = Math.min(F.water ?? 4, 4);
  }
  for (const k in FARM_SKILLS) F.sk[k] = F.sk[k] || 0;
  return F;
}
const canCap = pr => 4 + farmer(pr).sk.can;
// a full field grows 30% faster on top of Green Thumb. (2026-12-21, outpost farms) each field counts on its own: 15 of
// Hearthvale's 21 plots growing, or 8 of an outpost's 10. The Scarecrow stands in Hearthvale's field, so only it gets the 10%.
const fullNeed = town => town == null ? 15 : town === DIM ? DIMF.full : 8;
// (2026-12-24: counted once per field every quarter second, not once per plot: the Dimensional Farm alone has 154 plots)
const FULL_MEMO = new WeakMap();
const fullField = (pr, town = null) => {
  const farm = pr.farm; if (!farm) return false;
  let M = FULL_MEMO.get(farm); const t = performance.now(); if (!M) FULL_MEMO.set(farm, M = {});
  const e = M[town]; if (e && t - e.t < 250) return e.v;
  const v = plotsOf(town).filter(i => farm[i] && farm[i].crop).length >= fullNeed(town); M[town] = { t, v }; return v;
};
const growMul = (pr, town = null) => (1 + farmer(pr).sk.thumb * 0.1) * (fullField(pr, town) ? 1.3 : 1) * ((town == null || town === DIM) && itemCount(pr, 'scarecrow') ? 1.1 : 1);   // (a Scarecrow: farm idea 35)
// (which plot a crop stands in, remembered and checked: looking through the whole farm for each plot was slow with the Dimensional Farm)
const PLOT_IX = new WeakMap();
const plotIndex = (pr, P) => { const farm = pr.farm || []; let i = PLOT_IX.get(P); if (i === undefined || farm[i] !== P) { i = farm.indexOf(P); if (P && typeof P === 'object') PLOT_IX.set(P, i); } return i; };
const plotTown = (pr, P) => { const c = farmPlots()[plotIndex(pr, P)]; return c ? c.town : null; };
// Reasons to farm, besides food and gold:
//  · FARMER'S BLESSING — every Farm Level past the first: +1% max HP and +0.5% ATK, for good
//  · GOLDEN HARVEST — about 1 harvest in 16 also turns up a monster card (rank grows with Farm Level)
//  · FARM ORDERS — the Farm Board always has an order up (deliver N of a crop) paying gold, coins and Farm XP
function farmStats(pr, st) {
  const lv = (pr.farmer && pr.farmer.lv || 1) - 1; if (lv <= 0) return;
  st.hp = Math.round(st.hp * (1 + lv * 0.01)); st.atk = Math.round(st.atk * (1 + lv * 0.005) * 10) / 10;
}
// (2026-12-20, farm idea 1, the user's pick "rich soil upgrade": Hearthvale has no free ground for a 4th row) RICH SOIL: at Farm
// Levels 15, 25 and 35 one more row of Hearthvale's field turns rich (top row first); every harvest there gives one more crop
const RICH = { at: [15, 25, 35], row: 7 };
const richRows = pr => RICH.at.filter(l => ((pr.farmer && pr.farmer.lv) || 1) >= l).length;
// (2026-12-21) an outpost's rows are bought at its board instead (farmyard.js RICHT)
const richPlot = (pr, i) => { const c = farmPlots()[i]; if (!c) return false; if (c.town == null) return i < RICH.row * richRows(pr); if (c.town === DIM) return c.row < richRows(pr); return plotsOf(c.town).indexOf(i) < RICHT.row * richTown(pr, c.town); };
const blessingText = lv => `Farmer's Blessing: +${lv - 1}% max HP, +${((lv - 1) * 0.5).toFixed(1).replace('.0', '')}% ATK`;
// (2026-12-20, farm idea 15) THREE ORDERS to choose from (F.orders; ←→ at the board picks one, F.oi), each a different crop.
// F.order is always the chosen one (other files read it). Three delivered on the same day: a bonus (ORDER3).
const ORDER3 = { coins: 3, gold: 300 };
function farmOrder(pr) {
  const F = farmer(pr);
  if (!F.orders) F.orders = F.order ? [F.order] : [];
  while (F.orders.length < 3) {
    const pool = Object.keys(CROPS).filter(k => !CROPS[k].long && !F.orders.some(o => o.crop === k));
    const crop = pick(pool), n = 4 + Math.min(10, Math.floor(F.lv / 2)) + randi(0, 2), I = ITEMS[crop];
    F.orders.push({ crop, n, gold: Math.round(n * I.sell * 2.5), coins: 1 + Math.floor(F.lv / 4), xp: 10 + n * 2 });
  }
  F.oi = Math.max(0, Math.min(F.orders.length - 1, F.oi || 0));
  return (F.order = F.orders[F.oi]);
}
const ordersToday = F => F.ordDay === dayNo() ? F.ordN || 0 : 0;
function deliverOrder(game) {
  const pr = game.profile, F = farmer(pr), O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0;
  if (have < O.n) { game.toast(`Order: ${O.n} × ${ITEMS[O.crop].name} — you have ${have}`, '#ff8a8a'); return; }
  addItem(pr, O.crop, -O.n); seasonGain(game, SEASON.pts.order); pr.gold = (pr.gold || 0) + O.gold; pr.coins = (pr.coins || 0) + O.coins;
  F.orders.splice(F.orders.indexOf(O), 1); F.order = null;
  game.toast(`Order delivered! +${O.gold} G · +${O.coins} coin${O.coins > 1 ? 's' : ''} · +${O.xp} Farm XP`, '#ffd23f');
  if (F.ordDay !== dayNo()) { F.ordDay = dayNo(); F.ordN = 0; }
  if (++F.ordN === 3) { pr.gold += ORDER3.gold; pr.coins += ORDER3.coins; game.toast(`Three orders today! Bonus +${ORDER3.gold} G · +${ORDER3.coins} coins`, '#ffd23f'); }
  farmOrder(pr);
  farmXp(game, O.xp); game.save();
}
function farmXp(game, n) {
  const F = farmer(game.profile); F.xp += n;
  // (2026-12-20, farm idea 12) a small "+N Farm XP" floats up over you, like the damage numbers; one a moment, summed
  { const w = game.world; if (w && ((w.overworld && !w.interior && !w.home) || w.dimFarm) && w.player && typeof floatText === 'function') {
    game.fxpPop = (game.fxpPop || 0) + n;
    if (!game.fxpPopT) game.fxpPopT = setTimeout(() => { const v = game.fxpPop; game.fxpPop = 0; game.fxpPopT = 0; if (v > 0 && game.world === w) floatText(w, w.player.x, w.player.y - 50, `+${v} Farm XP`, '#b8ff8a', 7); }, 120);
  } }
  let up = false;
  while (F.xp >= farmXpNeed(F.lv)) {
    F.xp -= farmXpNeed(F.lv); F.lv++; F.pts++; up = true;
    game.toast(`Farm Level ${F.lv}! +1 farming point · ${blessingText(F.lv)}`, '#b8ff8a');
    // (2026-12-20, farm idea 13) every 10th Farm Level the Blessing brings a gift too: gold, summon coins and fertilizer (the
    // farm titles at 20, 30 and 40 come from titles.js)
    if (RICH.at.includes(F.lv)) game.toast(`Rich soil! Row ${RICH.at.indexOf(F.lv) + 1} of Hearthvale's field gives one more crop every harvest`, '#d8a070');
    if (F.lv % 10 === 0) { const pr = game.profile, gg = F.lv * 100, cc = F.lv / 10 * 2; pr.gold = (pr.gold || 0) + gg; pr.coins = (pr.coins || 0) + cc;
      if (typeof MAT !== 'undefined' && typeof matGive === 'function') matGive(pr, MAT.fert, 5);
      game.toast(`Farmer's Blessing gift for Farm Level ${F.lv}: +${gg} G · +${cc} coins${typeof matGive === 'function' ? ' · +5 fertilizer' : ''}`, '#ffd23f'); }
  }
  if (up) game.refreshPlayer();   // the blessing's HP and ATK apply at once
  if (up && !F.sk.hound && typeof tipEvent === 'function') tipEvent(game, 'dog');   // how to get the dog
}
// every farm plot in the world: Hearthvale's first (saves keep their plot numbers), then each outpost town's
let FARM_PLOTS = null;
const farmPlots = () => FARM_PLOTS || (FARM_PLOTS = [
  ...VILLAGE.plots.map(([px, py]) => ({ x: TOWN_OX + (px + 1) * T, y: TOWN_OY + (py + 1) * T, town: null })),
  ...OUTPOSTS.flatMap(O => O.plots.map(c => ({ x: c.x, y: c.y, town: O.i }))),
  ...dimPlots()]);   // (the Dimensional Farm's come last, so saves keep their plot numbers; x and y are in its own land)
// THE DIMENSIONAL FARM (js/dimfarm.js) is a land of its own (w.dimFarm). Its plots carry town 'dim', and a plot is only ever near you, or
// drawn, in the land it lies in (the two lands' coordinates overlap)
const DIM = 'dim';
const DIMF = { ox: 9, oy: 7, land: 50, w: 68, h: 68, full: 60, colsA: 2, colsB: 28, per: 7, rows: [8, 11, 14, 17, 20, 23, 31, 34, 37, 40, 43] };
const dimPlots = () => DIMF.rows.flatMap((ry, row) => [DIMF.colsA, DIMF.colsB].flatMap(x0 => Array.from({ length: DIMF.per }, (_, k) => ({ x: (DIMF.ox + x0 + k * 3 + 1) * T, y: (DIMF.oy + ry + 1) * T, town: DIM, row }))));
const plotLand = w => !!w && (!!w.dimFarm || (!!w.overworld && !w.interior));
const plotHere = (w, c) => w.dimFarm ? c.town === DIM : !!w.overworld && !w.interior && c.town !== DIM;
const plotCentre = i => farmPlots()[i];
const plotLocked = (pr, i) => { const t = farmPlots()[i].town; return t === DIM ? !farmer(pr).sk.dim : t != null && !ownsTownHome(pr, t); };
// the wells of the outpost farms (Hearthvale's is VILLAGE.well)
const nearTownWell = w => w.overworld && !w.interior && OUTPOSTS.some(O => Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26);
const spotAt = ([bx, by]) => ({ x: TOWN_OX + bx * T + 8, y: TOWN_OY + by * T + 12 });
function farmOf(pr) {
  pr.farm = pr.farm || farmPlots().map(() => null);
  while (pr.farm.length < farmPlots().length) pr.farm.push(null);   // the farm grew (more plots, the outpost farms): older saves get them
  pr.farm.forEach((P, i) => { if (P && P.t0 != null) pr.farm[i] = { tilled: true, crop: P.crop, grown: Math.min(CROPS[P.crop].grow, Date.now() - P.t0), t: Date.now(), wet: 0 }; });   // older saves
  return pr.farm;
}
// growth so far, counting only the time the soil has been wet since the last tally
const plotMul = (P, pr) => (CROPS[P.crop].long ? 1 + farmer(pr).sk.rare * FSK.rare : growMul(pr, plotTown(pr, P))) * (P.fert ? CRAFT.fertGrow : 1) * (typeof fpGrow === 'function' ? fpGrow(pr, P) : 1);   // (fertilized soil grows faster: craft.js)
function plotGrown(P, pr, now = Date.now()) {
  const wet = Math.max(0, Math.min(now, P.wet) - P.t), dry = Math.max(0, now - Math.max(P.t, P.wet));
  return P.grown + (wet + dry * DRY_GROW) * plotMul(P, pr);
}
function settlePlot(P, pr) { const now = Date.now(); P.grown = plotGrown(P, pr, now); P.t = now; }
function plotProgress(P, pr) { return P ? Math.min(1, plotGrown(P, pr) / CROPS[P.crop].grow) : 0; }
const plotWet = P => Date.now() < P.wet;
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const timeLeft = ms => ms >= 864e5 ? `${Math.floor(ms / 864e5)}d ${Math.floor(ms % 864e5 / 36e5)}h` : ms >= 36e5 ? `${Math.floor(ms / 36e5)}h ${Math.floor(ms % 36e5 / 6e4)}m` : mmss(ms);
function nearPlot(w) {
  if (!w.overworld && !w.dimFarm) return -1;
  const p = w.player; let best = -1, bd = 26;
  farmPlots().forEach((c, i) => { if (Math.abs(c.x - p.x) > 40 || (c.town === DIM) !== !!w.dimFarm) return; const d = Math.hypot(p.x - c.x, p.y - c.y - 4); if (d < bd) { bd = d; best = i; } });
  return best;
}
const nearSpot = (w, spot) => { if (!w.overworld) return false; const c = spotAt(spot); return Math.hypot(w.player.x - c.x, w.player.y - c.y) < 26; };
function plotInteract(game, i) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world;
  if (plotLocked(pr, i) && c.town === DIM) { game.toast('Learn Dimensional Farm at the Farm Board first', '#ffd27a'); return; }
  if (plotLocked(pr, i)) { const O = OUTPOSTS[c.town]; game.toast(`This field belongs to the house for sale in ${O.name} (${fmtG(O.price)}) — buy it to farm here`, '#ffd27a'); return; }
  if (!plotOpen(pr, i)) { game.toast('This plot is locked. Unlock it at the Farm Board', '#ffd27a'); return; }
  if (!P) {   // till the rough ground: this plot and the rough plots next to it in the same row of the same field (one press per row)
    const row = [i];
    for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) { const cj = farmPlots()[j]; if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || farm[j] || plotLocked(pr, j) || !plotOpen(pr, j)) break; row.push(j); }
    for (const j of row) { farm[j] = { tilled: true }; const cj = farmPlots()[j]; for (let k = 0; k < 4; k++) w.rings.push({ x: cj.x + (k % 2 ? 9 : -9), y: cj.y + (k < 2 ? -6 : 8), r: 9, t: -k * 60, col: '#c88a5a' }); }
    farmXp(game, row.length); game.save();
    game.toast(row.length > 1 ? `Tilled ${row.length} plots — now plant some seeds (Enter, or R in the seed list for the whole row)` : 'Tilled the soil — now plant some seeds (Enter)', '#d8a070');
    return;
  }
  if (!P.crop) { game.openMenu(plantMenu(i)); return; }
  const k = plotProgress(P, pr), grow = CROPS[P.crop].grow;
  if (k >= 1) { harvestPlot(game, i); return; }
  const left = (grow - plotGrown(P, pr)) / plotMul(P, pr);
  if (plotWet(P)) { game.toast(`${ITEMS[P.crop].name} — ${timeLeft(left)} of growing left · soil wet for ${timeLeft(P.wet - Date.now())}`, '#c8e8a0'); return; }
  if (F.water <= 0) { game.toast('Your watering can is empty — refill it at the well by the Farm Board' + (c.town === DIM ? ', or the fountain' : ', or the lake shore'), '#9fd8ff'); return; }
  settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(F.sk.soak)); F.water--;
  // WATERING CAN (Farm Board skill): the same fill also waters up to canReach dry, growing plots on each side, in the same row
  // of the same field, stopping at a gap (rough ground, an empty, wet, ripe or locked plot)
  let more = 0;
  for (const dir of [-1, 1]) for (let s = 1; s <= canReach(F.sk.can); s++) {
    const j = i + dir * s, Q = farm[j], cj = farmPlots()[j];
    if (!Q || !Q.crop || !cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || plotLocked(pr, j) || !plotOpen(pr, j) || plotWet(Q) || plotProgress(Q, pr) >= 1) break;
    settlePlot(Q, pr); Q.wet = Date.now() + (CROPS[Q.crop].long ? LONG_WET : wetMs(F.sk.soak)); more++;
    w.rings.push({ x: cj.x, y: cj.y, r: 14, t: -60 * s, col: '#7ac8ff' });
  }
  farmXp(game, 1 + more); game.save();
  game.toast(`Watered the ${ITEMS[P.crop].name.toLowerCase()}${more ? ` and ${more} more` : ''} · can ${F.water}/${canCap(pr)}`, '#9fd8ff');
  w.rings.push({ x: c.x, y: c.y, r: 18, t: 0, col: '#7ac8ff' }, { x: c.x, y: c.y, r: 10, t: -100, col: '#ffffff' });
}
// HARVEST ONE PLOT (Enter on a ripe plot, the row harvest in farmrow.js, a friend's help in netfarm.js, and Auto Harvest with
// auto = true: no per-plot message or save, the caller sums them up). Returns how many crops went into the bag.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): Rich Harvest (extra crops and seeds back in
// one track), Golden Crops and Auto Seed are rolled here. The harvest message keeps its exact wording: farmrow.js reads it.
function harvestPlot(game, i, auto = false) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world, crop = P.crop, grow = CROPS[crop].grow;
  const onMap = plotLand(w) && plotHere(w, c) && !(auto && w.rings.length > 40), note = farmNote(game);
  const [a, b] = CROPS[crop].yield, sk = F.sk, r = Math.random();
  let n = a + Math.floor(Math.random() * (b - a + 1));
  const rich = r < sk.harvest * 0.04 ? 2 : r < sk.harvest * 0.14 ? 1 : 0; n += rich;
  // (2026-12-20, farm idea 20) Rich Harvest's bonus pops up over the plot ("+2!"), only when you pick it yourself
  if (rich && !auto && onMap && typeof floatText === 'function') floatText(w, c.x, c.y - 26, `+${rich}!`, '#8fffb0', 8);
  n += builtLv(pr, 'silo', c.town);
  if (P.fert) n++;
  if (richPlot(pr, i)) n++;
  // (2026-12-20, farm idea 32) the truck's bed carries a little more: with the pickup in your garage, 1 in 5 harvests you pick yourself +1
  if (!auto && pr.garage && pr.garage.owned && Object.values(pr.garage.owned).some(Boolean) && Math.random() < 0.2) n++;
  // (2026-12-20, farm idea 35) a Bee Box: the flowering crops may give one more
  if (['berry', 'nectarine', 'pumpkin'].includes(crop) && itemCount(pr, 'beebox') && Math.random() < 0.3) n++;
  // (2026-12-20, farm idea 10) a Moonflower picked at night, while it blooms, gives one more
  if (crop === 'moonflower' && typeof isNight === 'function' && isNight(pr)) n++;
  // a better hoe from the Workshop turns up more
  if (Math.random() < hoeBonus(pr)) n++;
  // the soil stays tilled: plant again straight away
  addItem(pr, crop, n); seasonHarvest(game, crop); farm[i] = { tilled: true };
  let extra = '';
  if (!CROPS[crop].long && Math.random() < 0.25 + sk.harvest * 0.07) { const sid = 'seed_' + crop, m = 1 + (Math.random() < 0.3); addItem(pr, sid, m); extra = ` + ${m} ${ITEMS[sid].name}`; }
  // GOLDEN CROPS: a gold-star crop, bought on the spot for three times its price (paid in gold, so no new item kind)
  const straw = built(pr, 'straw', c.town);   // (the Straw Guardian: farmplus.js)
  if ((sk.gold || straw) && Math.random() < sk.gold * 0.03 + (straw ? FPLUS.gold : 0) && ITEMS['gold_' + crop]) {
    addItem(pr, 'gold_' + crop, 1); note.goldN++; (note.goldK = note.goldK || {})[crop] = (note.goldK[crop] || 0) + 1;
    if (onMap) for (let k = 0; k < 2; k++) w.rings.push({ x: c.x, y: c.y, r: 12 + k * 8, t: -k * 80, col: '#ffd23f' });
  }
  // AUTO SEED: the same crop goes straight back in from a matching seed in your bag
  { const put = sk.seed >= (auto ? 2 : 1) && autoReplant(game, i, crop); if (put) note.seed[put] = (note.seed[put] || 0) + 1; }   // (the crop it put in: a row may have its own Auto Seed seed)
  if (!auto) {
    // (today's market crop sells for double: farmrow.js)
    const hot = typeof marketCrop === 'function' && marketCrop() === crop;
    game.toast(`Harvested ${n} × ${ITEMS[crop].name}${extra}! (${hot ? `worth ${n * ITEMS[crop].sell * MARKET.mul} G at the store today: in demand!` : `worth ${n * ITEMS[crop].sell} G, or cook it`})`, '#8fffb0');
  }
  // GOLDEN HARVEST: a monster card turns up in the soil
  if (Math.random() < 0.06 + sk.harvest * 0.005 + (straw ? FPLUS.cardSoil : 0)) {
    const zi = Math.min(ZONES.length - 1, Math.floor(F.lv / 5)), pool = ZONES[zi].mobs.filter(id => D.monsters[id]);
    // (2026-12-24, the user: "everytime I get back on im rewarded with 3 random cards": Auto Harvest gathers while you are away, and each
    // card it dug up flipped open on your screen. Its cards now wait quietly in the harvest basket by the Farm Board, BASKET_CARDS at most)
    const found = rwCard(pool, Math.min(9, 1 + Math.floor(F.lv / 3)));
    if (auto) { const Q = pr.basketCards = pr.basketCards || []; if (Q.length < BASKET_CARDS) Q.push(found); }
    else game.pickup({ kind: 'card', item: found });
    // (2026-12-20, farm bug check) Auto Harvest's cards are counted and told once (farmNoteFlush), not one message a card
    if (auto) note.cards = (note.cards || 0) + 1; else game.toast('GOLDEN HARVEST! A card was buried in the soil', '#ffd23f');
    if (onMap) for (let k = 0; k < 3; k++) w.rings.push({ x: c.x, y: c.y, r: 16 + k * 10, t: -k * 90, col: '#ffd23f' });
    // (2026-12-20, farm idea 14) a little card back rises out of the soil and fades (drawFarm)
    if (onMap) (w.farmCards = w.farmCards || []).push({ x: c.x, y: c.y, t0: performance.now() });
  }
  farmXp(game, CROPS[crop].xp || 3 + Math.round(grow / 60000) * 2);
  if (!auto) game.save();
  if (onMap) w.rings.push({ x: c.x, y: c.y, r: 20, t: 0, col: '#8fffb0' });
  return n;
}
// AUTO SEED's planting: plantRow's own plot and fertilizer, from a seed_<crop> in the bag. With KEEP 1 on (the Farm Board
// toggle) the last seed of a kind is never used.
// (2026-12-20, farm idea 21) each row can have its own Auto Seed seed (S in the seed list): that seed refills the row instead of
// the crop just picked, while you have some (else the same crop, as before). F.rowSeed = { 'town|y': seed id }
const rowKey = i => { const c = farmPlots()[i]; return `${c.town}|${Math.round(c.y)}`; };
const rowSeedOf = (pr, i) => { const s = (farmer(pr).rowSeed || {})[rowKey(i)]; return s && ITEMS[s] ? s : null; };
function autoReplant(game, i, crop) {
  const pr = game.profile, F = farmer(pr), pickd = rowSeedOf(pr, i), sid = pickd && itemCount(pr, pickd) > (F.keepSeed ? 1 : 0) ? pickd : 'seed_' + crop;
  crop = ITEMS[sid] ? ITEMS[sid].crop : crop;
  // (2026-12-19, tester: "auto seed can't be turned off") the Farm Board's AUTO ON/OFF switch (farmboard.js): off plants nothing
  if (F.autoSeedOff) return false;
  if (!ITEMS[sid] || ITEMS[sid].crop !== crop || plotLocked(pr, i) || !plotOpen(pr, i)) return false;
  if (itemCount(pr, sid) <= (F.keepSeed ? 1 : 0)) return false;
  addItem(pr, sid, -1);
  const fresh = farmOf(pr)[i] = { tilled: true, crop, grown: 0, t: Date.now(), wet: 0 };
  fertilize(pr, fresh); farmXp(game, 2);
  return crop;
}
// DIG UP A GROWING CROP (2026-12-19, tester: stuck replanting Emberroot, and a planted plot could never be cleared). Beside a
// planted plot that is not ripe yet a small "X  Dig up" bubble shows over its prompt; X, or a click or tap on the bubble, asks
// once (confirmask.js zAsk: "Dig up the Emberroot? The seed is lost") and YES takes the crop out, leaving the soil tilled and
// empty for other seeds. X is the log's key in the world (main.js), so the log gives way only while such a plot is beside you
// (the log pill and the phone's LOG button still open it), and before the log unlocks (unlocks.js takes X out) X still digs.
// The ask rides on a 'plant' menu with dig set (updatePlant).
const DIG = { pend: null, btn: null, hooked: false, h: 13 };
// the farm furniture whose Enter comes before a plot's (drawFarm uses the same test for its prompt)
const atFarmFurniture = w => w.dimFarm ? dimGodNear(w) || dimNearBoard(w) || dimNearWell(w) || dimNearCard(w) : nearBasket(w) || nearSpot(w, VILLAGE.board) || nearCamp(w, 'chest') || nearCamp(w, 'fire') || nearSpot(w, VILLAGE.well) || nearTownWell(w) || nearTownBoard(w);
// the plot beside you that can be dug up, or -1 (never a friend's farm in online co-op: a guest sees the host's fields)
function digSpot(game) {
  const w = game && game.world, pr = game && game.profile;
  if (!w || !pr || !plotLand(w) || w.home || (game.net && game.net.role === 'guest') || atFarmFurniture(w)) return -1;
  const i = nearPlot(w), P = i >= 0 ? farmOf(pr)[i] : null;
  return P && P.crop && CROPS[P.crop] && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) < 1 ? i : -1;
}
const digMenu = i => ({ type: 'plant', plot: i, dig: true, asked: false, cur: 0, scroll: 0 });
function digPlot(game, i) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], w = game.world;
  if (!P || !P.crop || plotProgress(P, pr) >= 1) return;
  const name = ITEMS[P.crop].name, sid = digSeedBack(pr, P); farm[i] = { tilled: true };
  if (sid) addItem(pr, sid, 1);
  game.save();
  game.toast(sid ? `Dug up the ${name} sprout · its seed went back in your bag` : `Dug up the ${name} · the plot is tilled and empty: plant something new (Enter)`, '#d8a070');
  const c = plotCentre(i); if (w && w.rings) for (let k = 0; k < 3; k++) w.rings.push({ x: c.x + (k - 1) * 8, y: c.y + 2, r: 8, t: -k * 70, col: '#c88a5a' });
}
// the confirm, asked once the carrier menu is open (zAsk keeps the menu it was opened over)
// (2026-12-20, farm idea 5) a crop that has only just sprouted (the first third of its growing) gives its seed back when dug up
const DIG_BACK = 1 / 3;
const digSeedBack = (pr, P) => { const sid = P && P.crop && 'seed_' + P.crop; return sid && ITEMS[sid] && plotProgress(P, pr) < DIG_BACK ? sid : null; };
function digAsk(game, m) {
  const pr = game.profile, P = farmOf(pr)[m.plot];
  if (!P || !P.crop || typeof zAsk !== 'function') { game.closeMenu(); return; }
  const name = ITEMS[P.crop].name, close = () => { if (game.menu === m) game.closeMenu(); }, back = digSeedBack(pr, P);
  zAsk({ title: 'DIG UP THIS CROP?', name: back ? `Dig up the ${name}? It's only a sprout: you get the seed back.` : `Dig up the ${name}? The seed is lost.`, nameCol: '#ffe9a8', lines: ['The plot stays tilled and empty, ready for other seeds.'],
    yes: 'DIG UP', no: 'KEEP IT', col: '#d8a070', onYes: () => { close(); digPlot(game, m.plot); }, onNo: close });
}
// once a frame in the world (hungerTick): a click or tap on the bubble opens the ask. The first time, X is hooked in: the world
// update (main.js, loaded after this file) is wrapped once, outermost, so X beside a growing plot opens the ask before the
// unlock gate or the log read it (the way pats.js hooks Enter at a resting campfire)
function digTick(game) {
  if (!DIG.hooked && typeof updateWorldScene === 'function') {
    DIG.hooked = true; const base = updateWorldScene;
    updateWorldScene = dt => {
      const g = window.GAME, i = g && !g.menu && g.scene === 'world' && hit('KeyX') ? digSpot(g) : -1;
      if (i < 0) return base(dt);
      pressed.delete('KeyX'); g.openMenu(digMenu(i));
    };
  }
  const B = DIG.btn; if (!B || game.menu || performance.now() - B.at > 250 || !clicked(B.x, B.y, B.w, B.h)) return;
  if (digSpot(game) !== B.i) return;
  mouse.click = false; game.openMenu(digMenu(B.i));
}
// the bubble, drawn after the whole world (the drawWorld wrapper below) so people and trees never cover it: X on a keycap and
// "Dig up" on the prompts' own cocoa pill; on a touch screen "Tap: dig up". Its place on screen is kept for the click.
function drawDigBubble() {
  const Q = DIG.pend; DIG.pend = null; if (!Q) { DIG.btn = null; return; }
  const touch = typeof TOUCH !== 'undefined' && TOUCH.on, word = touch ? 'Tap: dig up' : 'Dig up', KS = 7, AS = 7, kw = touch ? 0 : textW('X', KS) + 7, H = DIG.h;
  const W = (kw ? kw + 4 : 0) + textW(word, AS) + 12, x0 = Math.round(Q.x - W / 2), y0 = Math.round(Q.y - H / 2);
  ctx.save(); ctx.setTransform(Q.T);
  ctx.fillStyle = 'rgba(46,28,18,0.78)'; rrect(ctx, x0, y0, W, H, 6.5); ctx.fill();
  ctx.strokeStyle = 'rgba(216,160,112,0.7)'; ctx.lineWidth = 0.6; rrect(ctx, x0 + 0.3, y0 + 0.3, W - 0.6, H - 0.6, 6.5); ctx.stroke();
  if (kw) {
    const kx = x0 + 4, ky = y0 + 1.5, gr = ctx.createLinearGradient(0, ky, 0, ky + 10); gr.addColorStop(0, 'rgba(110,74,46,0.98)'); gr.addColorStop(1, 'rgba(56,36,22,0.98)');
    ctx.fillStyle = gr; rrect(ctx, kx, ky, kw, 10, 2.5); ctx.fill(); ctx.strokeStyle = 'rgba(232,190,100,0.85)'; ctx.lineWidth = 0.6; rrect(ctx, kx + 0.3, ky + 0.3, kw - 0.6, 9.4, 2.5); ctx.stroke();
    text('X', kx + kw / 2, y0 + H / 2 + 0.3, '#ffe9a8', KS);
  }
  text(word, x0 + (kw ? kw + 8 : 6), y0 + H / 2 + 0.3, '#ffd8b0', AS, 'left');
  ctx.restore();
  const T = Q.T, k = ctx.canvas.width / VW || 1;
  DIG.btn = { i: Q.i, x: (T.a * x0 + T.e) / k, y: (T.d * y0 + T.f) / k, w: W * T.a / k, h: H * T.d / k, at: performance.now() };
}
{ const dw = drawWorld; drawWorld = (...a) => { DIG.pend = null; try { return dw(...a); } finally { try { drawDigBubble(); } catch (e) { DIG.pend = null; DIG.btn = null; } } }; }
// what Auto Seed and Golden Crops did since the last second, told once (a whole row harvest gives one message, not one a plot)
const farmNote = game => game.farmNote || (game.farmNote = { seed: {}, gold: 0, goldN: 0 });
function farmNoteFlush(game) {
  const N = game.farmNote; if (!N) return; game.farmNote = null;
  const sn = Object.values(N.seed).reduce((t, v) => t + v, 0);
  if (sn) game.toast(`Replanted ${sn}: ${Object.entries(N.seed).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0');
  if (N.goldN) game.toast(`Golden Crops! ${Object.entries(N.goldK || {}).map(([k, v]) => `${v} × Golden ${ITEMS[k].name}`).join(', ')} into your bag`, '#ffd23f');
  if (N.cards) game.toast(`Golden Harvest: ${N.cards} card${N.cards > 1 ? 's wait' : ' waits'} in the basket by the Farm Board`, '#ffd23f');
}
// THE FARM SKILLS THAT WORK ON THEIR OWN, once a second wherever you are (from ripeTick):
//   RAIN CHARM at its top level: a light rain waters every growing plot once each game morning
//   AUTO WATER: every few minutes the sprinklers water the dry, growing plots
//   AUTO HARVEST: ripe crops go into your bag as you walk past (lv 1), from the whole field when you are at it or at home
//   (lv 2), and every ripe crop anywhere once each game morning (lv 3). The Dimensional Farm's are gathered from anywhere at every level,
//   once a minute, straight into your bag (2026-12-25, the user: "the auto picker is also connected to this world so no need to visit
//   everytime")
//   GODLY FISHER: a few fish every 8 minutes
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc")
function farmSkillTick(game) {
  const pr = game.profile, F = farmer(pr), sk = F.sk, w = game.world, now = Date.now(), day = pr.day || 0;
  if (F.renewed) { delete F.renewed; game.toast('Farm skills were renewed — your points are back', '#b8ff8a'); game.save(); }
  if (!pr.farm) { farmNoteFlush(game); return; }
  const open = i => !plotLocked(pr, i) && plotOpen(pr, i);
  const growing = (P, i) => P && P.crop && CROPS[P.crop] && open(i) && plotProgress(P, pr) < 1;
  const water = P => { settlePlot(P, pr); P.wet = Math.max(P.wet || 0, now + (CROPS[P.crop].long ? LONG_WET : wetMs(sk.soak))); };
  let saved = false;
  if (sk.soak >= FARM_SKILLS.soak.max && F.rainDay !== day && typeof dayPhase === 'function' && dayPhase(pr) < DAY.dusk) {
    F.rainDay = day; let n = 0;
    pr.farm.forEach((P, i) => { if (growing(P, i)) { water(P); n++; } });
    if (n) F.rainFx = Date.now();
    if (n) { game.toast(`Rain Charm: today's light rain watered ${n} plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }   // (2026-12-20: it falls the first time it can each day, not only in the morning)
  }
  if (sk.sprink) {
    if (!F.sprinkAt || F.sprinkAt > now + 6e5) F.sprinkAt = now + sprinkMin(sk.sprink) * 60000;
    if (now >= F.sprinkAt) {
      F.sprinkAt = now + sprinkMin(sk.sprink) * 60000; let n = 0; F.sprinkFx = now;
      pr.farm.forEach((P, i) => { if (n < sprinkPlots(sk.sprink) && growing(P, i) && !plotWet(P)) { water(P); n++; } });
      if (n) { game.toast(`The sprinklers watered ${n} dry plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }
    }
  }
  if (sk.reap) {
    const p = w && w.player, onMap = !!(plotLand(w) && p), home = !!(w && w.home), morning = sk.reap >= 3 && F.reapDay !== day;
    if (morning) F.reapDay = day;
    const pickIt = [];
    // (how far you are from a plot: another land's plots are out of reach, and in the Dimensional Farm the whole field is at hand from level 2)
    const far = c => !onMap || !plotHere(w, c) ? 1e9 : w.dimFarm && sk.reap >= 2 ? 0 : Math.hypot(p.x - c.x, p.y - c.y);
    const sky = now >= (game.skyReapAt || 0);
    pr.farm.forEach((P, i) => {
      if (!P || !P.crop || !CROPS[P.crop] || !open(i) || plotProgress(P, pr) < 1) return;
      const c = plotCentre(i), near = far(c) < (sk.reap >= 2 ? 260 : 40);
      if (near || morning || (sk.reap >= 2 && home) || (sky && c.town === DIM)) pickIt.push(i);
    });
    const inSky = i => plotCentre(i).town === DIM; if (pickIt.some(inSky)) game.skyReapAt = now + 60000;
    for (const [part, sky2] of [[pickIt.filter(i => !inSky(i)), false], [pickIt.filter(inSky), true]]) {
      if (!part.length) continue; const got = {};
      // (2026-12-20, farm idea 23) crops picked while you are away from that field (the morning gathering, or from home) go into
      // the basket by the Farm Board, not your bag: Enter at the basket takes them. Walking past still picks into the bag.
      // (2026-12-25, the user: "harvest basket is connected to all crops": the sky farm's too, while you are not in it)
      const away = sky2 ? !w || !w.dimFarm : !onMap || part.some(i => far(plotCentre(i)) > 260);
      for (const i of part) { const crop = pr.farm[i].crop, n = harvestPlot(game, i, true); got[crop] = (got[crop] || 0) + n; if (away) { addItem(pr, crop, -n); const B = pr.basket = pr.basket || {}; B[crop] = (B[crop] || 0) + n; } }
      game.toast(`Auto Harvest${sky2 && !w.dimFarm ? ' (sky farm)' : ''}: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')} ${away ? 'into the basket by the Farm Board' : 'into your bag'}`, '#8fffb0');
      saved = true;
    }
  }
  // (2026-12-20, farm ideas 29, 30, 35) EACH GAME MORNING: the Silo fills the troughs (hungry farmyard animals are fed from Animal
  // Feed or wheat in your bag), the Water Mill grinds wheat into flour (3 wheat each, up to 3, from My Chest first), and a
  // Bee Box gives a jar of honey
  if (F.choreDay !== day) {
    F.choreDay = day; const Y = typeof yardOf === 'function' ? yardOf(pr) : null;
    if (Y && w && w.animals) { let fed = 0;
      for (const A of w.animals) { if (!A.farm || !A.yardKey || A.mini || !built(pr, 'silo', A.town) || yardState(pr, A) !== 'hungry') continue; const food = ['feed', 'wheat'].find(id => itemCount(pr, id) > 0); if (!food) break; addItem(pr, food, -1); Y.fed[A.yardKey] = wellClock(pr); fed++; }
      if (fed) { game.toast(`The Silo filled the troughs: ${fed} animal${fed > 1 ? 's' : ''} fed`, '#ffe9a8'); saved = true; } }
    if (Y && yardTowns().some(t => built(pr, 'mill', t))) { let made = 0; const P = pr.pantry = pr.pantry || {};
      while (made < 3) { const inChest = (P.wheat || 0) >= 3; if (!inChest && itemCount(pr, 'wheat') < 3) break; if (inChest) { P.wheat -= 3; if (!P.wheat) delete P.wheat; } else addItem(pr, 'wheat', -3); made++; }
      if (made) { addItem(pr, 'flour', made); game.toast(`The Water Mill ground ${made * 3} wheat into ${made} Flour`, '#ffe9a8'); saved = true; } }
    if (itemCount(pr, 'beebox') && typeof matGive === 'function') { matGive(pr, 1032, 1); game.toast('Your bees made a jar of Natural Honey', '#ffd27a'); saved = true; }
    if (typeof fpMorning === 'function' && fpMorning(game)) saved = true;
  }
  // (2026-12-20, farm idea 25) YOUR DOG at the farm: now and then it digs up a seed while you are by the field
  if (sk.hound && typeof canHudShown === 'function' && canHudShown(game) && now >= (F.dogAt || 0)) {
    if (F.dogAt) { const sid = pick(['seed_wheat', 'seed_carrot', 'seed_tomato', 'seed_berry', 'seed_lettuce'].filter(s => ITEMS[s])); if (sid) { addItem(pr, sid, 1); game.toast(`Your dog dug up a ${ITEMS[sid].name}!`, '#ffe9a8'); saved = true; } }
    F.dogAt = now + randi(240, 420) * 1000;
  }
  if (sk.fisher) {
    if (!F.fishAt || F.fishAt > now + FISHER.every) F.fishAt = now + FISHER.every;
    if (now >= F.fishAt) { F.fishAt = now + FISHER.every; const n = randi(FISHER.n[0], FISHER.n[1]); addItem(pr, 'fish', n); game.toast(`Godly Fisher caught ${n} Fresh Fish`, '#9fd8ff'); saved = true; }
  }
  farmNoteFlush(game);
  if (saved) game.save();
}
// When a planted crop ripens (checked once a second, wherever you are), say so — a message and the CROPS READY tip.
function ripeTick(game, dt) {
  game.ripeT = (game.ripeT || 0) + dt; if (game.ripeT < 1000) return; game.ripeT = 0;
  const pr = game.profile;
  // the self-working farm skills and the renewed-skills message (2026-12-09)
  farmSkillTick(game);
  if (!pr.farm) return;
  millTick(pr);
  const fresh = [];
  pr.farm.forEach((P, i) => { if (P && P.crop && !P.told && plotProgress(P, pr) >= 1) { P.told = true; if (plotCentre(i).town === DIM && farmer(pr).sk.reap && !(game.world && game.world.dimFarm)) return; fresh.push(i); } });
  if (fresh.length) { ripeRowFx(game, fresh); game.save(); }
  ripeNews(game, fresh);
}
// (2026-12-26, the user: "crop ready shows up way to mich", BUILD IT) every plot told of itself as it ripened, and the big tip came back
// each time. Now plots are gathered for RIPE_NEWS.wait and told in one line, at most once in RIPE_NEWS.every; nothing while you are at
// your field, nor when Auto Harvest gathers it all each morning (level 3); the tip shows once ever.
const RIPE_NEWS = { wait: 20000, every: 600000, near: 320 };
function ripeNews(game, fresh) {
  const pr = game.profile, now = performance.now(); let Q = game.ripeQ; if (!Q || Q.pr !== pr) Q = game.ripeQ = { pr, L: new Set(), t: 0, at: -1e9 };
  if (farmer(pr).sk.reap >= 3) { Q.L.clear(); return; }
  for (const i of fresh) { if (!Q.L.size) Q.t = now; Q.L.add(i); }
  if (!Q.L.size) return;
  const w = game.world, p = w && w.player;
  if (w && p && (w.home || w.dimFarm || (plotLand(w) && farmPlots().some((c, i) => pr.farm[i] && pr.farm[i].crop && plotHere(w, c) && Math.hypot(p.x - c.x, p.y - c.y) < RIPE_NEWS.near)))) { Q.L.clear(); return; }
  if (now - Q.t < RIPE_NEWS.wait || now - Q.at < RIPE_NEWS.every) return;
  const names = [...new Set([...Q.L].map(i => pr.farm[i]).filter(P => P && P.crop && plotProgress(P, pr) >= 1).map(P => ITEMS[P.crop].name.toLowerCase()))].join(', '); Q.L.clear(); if (!names) return;
  Q.at = now;
  game.toast(`Ripe at the farm: ${names} — harvest with Enter on a plot`, '#8fffb0');   // (no 'is / are' to get wrong: 'your wheat are ripe')
  tipEvent(game, 'ripe');
}
// (2026-12-20, farm idea 2) A WHOLE ROW RIPE: when the last growing plot of a row ripens (every open plot of that row of that
// field is planted and ripe, at least 3 of them), a soft music-box chime (sfx.js ripeRow) and a gentle gold sparkle along the row
function ripeRowFx(game, fresh) {
  const pr = game.profile, farm = pr.farm, L = farmPlots(), w = game.world, done = new Set();
  for (const i of fresh) {
    const c = L[i], key = `${c.town}|${c.y}`; if (done.has(key)) continue; done.add(key);
    const row = L.map((q, j) => j).filter(j => L[j].town === c.town && Math.abs(L[j].y - c.y) <= 2 && !plotLocked(pr, j) && plotOpen(pr, j));
    if (row.length < 3 || !row.every(j => farm[j] && farm[j].crop && plotProgress(farm[j], pr) >= 1)) continue;
    if (typeof SFX !== 'undefined' && SFX.ripeRow) SFX.ripeRow();
    if (plotLand(w) && plotHere(w, c) && w.rings) row.forEach((j, k) => w.rings.push({ x: L[j].x, y: L[j].y, r: 11, t: -k * 70, col: '#ffe9a8' }));
  }
}
// the lake along the town's south edge: anywhere on its shore row, Enter fills the watering can
// someone townInteract would talk to (the same 30 px reach): the lake shore's watering can gives way to them (not your
// own partner or pet, who follow you everywhere)
const nearTalker = w => w.actors.some(a => a.role && a.role !== 'partner' && !a.away && !a.pet && Math.hypot(a.x - w.player.x, a.y - w.player.y) < 30);
function nearLake(w) {
  if (!w.overworld || !inTown(w.player.x)) return false;
  return w.player.y >= TOWN_OY + VILLAGE.shoreY * T + 4;   // (the grass shore above the low cliff, or out on the pier)
}
function lakeInteract(game) {
  const pr = game.profile, F = farmer(pr), cap = canCap(pr), p = game.world.player;
  if (F.water >= cap) { game.toast(`Watering can already full (${cap}/${cap})`, '#9fd8ff'); return; }
  F.water = cap; game.save();
  game.toast(`Filled the watering can · ${cap}/${cap}`, '#9fd8ff');
  game.world.rings.push({ x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 14, t: 0, col: '#7ac8ff' }, { x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 8, t: -90, col: '#ffffff' });
}
// growing crops: four plants per plot — sprout, leafy, flowering, then the crop itself shows and sparkles when ripe.
// Wet soil uses the darker soil tile; a dry plot with something growing shows a bobbing water drop.
function drawFarm(w, now) {
  const pr = window.GAME && GAME.profile; if (!pr || (!w.overworld && !w.dimFarm)) return;
  // (Enter opens the board / chest first)
  const farm = farmOf(pr), atFurniture = atFarmFurniture(w), near = atFurniture ? -1 : nearPlot(w), F = farmer(pr);
  if (!w.dimFarm) { { const b = spotAt(VILLAGE.board); drawFarmBoard(F, b.x, b.y); } for (const O of OUTPOSTS) { const b = townBoard(O); if (Math.abs(b.x - w.player.x) < 460) drawFarmBoard(F, b.x, b.y); } for (const S of campSpots()) if (Math.abs(S.fire.x - w.player.x) < 460) { drawPantryChest(S.chest); drawCampfire(S.fire, performance.now()); } }
  if (w.dimFarm) dimSoilDraw(w);
  farmPlots().forEach((c, i) => {
    // (only the field you can see, in the land you are in; the camera stops at a small land's edge, so there it is judged by the screen)
    if ((c.town === DIM) !== !!w.dimFarm) return;
    if (w.dimFarm && w.cam ? c.x < w.cam.x - 24 || c.x > w.cam.x + WVW + 24 || c.y < w.cam.y - 24 || c.y > w.cam.y + WVH + 40 : Math.abs(c.x - w.player.x) > 460 || Math.abs(c.y - w.player.y) > 300) return;
    const P = farm[i];
    if (!plotOpen(pr, i)) ctx.globalAlpha = 0.38;
    if (w.dimFarm) { dimPlotArt(c, i, P, pr, now, near); } else drawSoil(c.x - T, c.y - T, !P ? 2 : P.crop && plotWet(P) ? 1 : 0); ctx.globalAlpha = 1;
    if (P && P.crop && !w.dimFarm) {
      const k = plotProgress(P, pr), stage = k >= 1 ? 3 : Math.floor(k * 3), col = CROPS[P.crop].col, wet = plotWet(P);
      for (let j = 0; j < 4; j++) {
        const x = c.x - 8 + (j % 2) * 16, y = c.y - 4 + Math.floor(j / 2) * 14, sway = Math.sin(now / 600 + j) * 0.8;
        ctx.fillStyle = '#2a7a1a'; ctx.fillRect(Math.round(x), y - 2 - stage * 2, 1, 3 + stage * 2);
        ctx.fillStyle = '#4ab83a';
        if (stage >= 0) { ctx.fillRect(Math.round(x - 2 + sway), y - 3 - stage * 2, 2, 1); ctx.fillRect(Math.round(x + 1 + sway), y - 4 - stage * 2, 2, 1); }
        if (stage >= 1) { ctx.fillStyle = '#5ad04a'; ctx.fillRect(Math.round(x - 3 + sway), y - 5 - stage, 3, 2); ctx.fillRect(Math.round(x + 1 + sway), y - 6 - stage, 3, 2); }
        if (stage === 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 1 + sway), y - 9 - stage, 3, 3); }
      }
      // (2026-12-20, farm bug check: every ripe crop was the same 3 px dot) a ripe plot shows the crop itself, the game's own
      // item picture (the one in the bag), sitting in its leaves
      if (k >= 1 && ITEMS[P.crop]) { ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', itemIcon(P.crop), c.x, c.y + 1, 15); ctx.restore(); }
      if (k >= 1) gleam(c.x + 10, c.y - 16 + Math.sin(now / 300 + i) * 2, 3, '#fff6c8', 0.9);
      else if (!wet) waterDrop(c.x, c.y - 20 + Math.sin(now / 280 + i) * 1.5);
      // (2026-12-20, farm idea 10) RARE CROPS: two soft twinkles in the crop's own colour over the plot, and the time left
      // written small above it (no need to walk up). A ripe Moonflower at night blooms: brighter twinkles (one more when picked)
      if (CROPS[P.crop].long) {
        const night = P.crop === 'moonflower' && k >= 1 && typeof isNight === 'function' && isNight(pr);
        for (let q = 0; q < (night ? 4 : 2); q++) { const ph = now / 900 + q * 2.1 + i; gleam(c.x - 10 + ((q * 13) % 22), c.y - 10 - (q % 2) * 8, 2 + (night ? 1 : 0), col, 0.35 + 0.45 * Math.max(0, Math.sin(ph))); }
        if (k < 1 && near !== i) text(timeLeft((CROPS[P.crop].grow - plotGrown(P, pr)) / plotMul(P, pr)), c.x, c.y - 22, col, 7);
        else if (night && near !== i) text('Blooming: +1 tonight', c.x, c.y - 26, col, 7);
      }
    }
    if (near === i) {
      const label = plotLocked(pr, i) ? c.town === DIM ? 'Learn Dimensional Farm first' : `For sale with the house · ${fmtG(OUTPOSTS[c.town].price)}` : !plotOpen(pr, i) ? 'Locked · unlock at the Farm Board' : !P ? 'Enter: till the soil' : !P.crop ? 'Enter: plant' : plotProgress(P, pr) >= 1 ? 'Enter: harvest' : !plotWet(P) ? `Enter: water  (can ${F.water}/${canCap(pr)})`
        : `${ITEMS[P.crop].name} · ${timeLeft((CROPS[P.crop].grow - plotGrown(P, pr)) / plotMul(P, pr))}`;
      const ly = farmPromptY(w, c.x, c.y - 30); text(label + (P && richPlot(pr, i) && plotOpen(pr, i) ? ' · rich soil' : ''), c.x, ly, '#ffffff', 7);   // (farm idea 1)
      // (2026-12-20, farm idea 18) watering with a Watering Can skill: small blue corner marks on every plot this fill will reach
      if (P && P.crop && !plotWet(P) && plotProgress(P, pr) < 1 && F.water > 0 && canReach(F.sk.can)) canReachMarks(pr, farm, i, now);
      // (2026-12-19, tester) a growing crop can be dug up: its "X  Dig up" bubble goes above the prompt, drawn after the world
      if (!GAME.menu && digSpot(GAME) === i) DIG.pend = { i, x: c.x, y: ly - 15, T: ctx.getTransform() };
    }
  });
  if (w.dimFarm) dimFieldArt(w, pr, F, now); else {
    sprinklers(w, F, now);
    fieldHelpers(w, pr, now);
    { const b = basketSpot(); if (Math.abs(b.x - w.player.x) < 460) drawBasket(b, pr, w); }
    marketSign(w, now);
  }
  charmRain(w, F, now);
  if (w.farmCards && w.farmCards.length) {
    const t = performance.now(); w.farmCards = w.farmCards.filter(f => t - f.t0 < 1400);
    for (const f of w.farmCards) { const e = (t - f.t0) / 1400, up = Math.min(1, e * 2.2), a = e < 0.7 ? 1 : 1 - (e - 0.7) / 0.3, sq = Math.abs(Math.cos(e * Math.PI * 2));
      ctx.save(); ctx.globalAlpha = a; drawCardBack(Math.round(f.x - 5 * sq), Math.round(f.y - 6 - up * 20), Math.max(1, Math.round(10 * sq)), 14, t, { glow: '#ffd23f', blur: 4 }); ctx.restore(); }
  }
  if (w.dimFarm) return;
  if (nearLake(w) && nearPlot(w) < 0 && !nearTalker(w)) text(`Enter: fill watering can  (${F.water}/${canCap(pr)})`, w.player.x, w.player.y - 38, '#9fe8ff', 7);
  { const c = nearCamp(w, 'fire'); if (c) text('Enter: Campfire (snacks & meals)', c.x, farmPromptY(w, c.x, c.y - 42), '#ffc890', 7); }
  if (nearSpot(w, VILLAGE.well)) { const c = spotAt(VILLAGE.well); text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, c.x, farmPromptY(w, c.x, c.y - 40), '#9fd8ff', 7); }
  for (const O of OUTPOSTS) if (Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26) text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, O.well.x, farmPromptY(w, O.well.x, O.well.y - 40), '#9fd8ff', 7);
  { const c = nearCamp(w, 'chest'), n = pantryCount(pr); if (c) text(`Enter: My Chest${n ? `  (${n} stored)` : ''}`, c.x, farmPromptY(w, c.x, c.y - 30), '#ffe9a8', 7); }
  { const O = nearTownBoard(w), c = O ? townBoard(O) : nearSpot(w, VILLAGE.board) && !nearBasket(w) ? spotAt(VILLAGE.board) : null; if (c) text(`Enter: Farm Board${F.pts ? `  (${F.pts} point${F.pts > 1 ? 's' : ''} to spend!)` : ''}`, c.x, farmPromptY(w, c.x, c.y - 36), F.pts ? '#b8ff8a' : '#ffffff', 7); }
}
// (2026-12-20, farm idea 22) AUTO WATER'S SPRINKLERS stand in the gaps of Hearthvale's field, one more per level (up to 5), in the
// game's pixel style (a brass head on a little grey post); for 3 s after they run they spray (F.sprinkFx)
const SPRINKS = [[20, 27], [26, 27], [32, 27], [17, 30], [23, 30], [29, 30]];
function sprinklers(w, F, now, at = null) {   // (at: the Dimensional Farm's own spots, in its land)
  const n = F.sk.sprink || 0; if (!n || (w.interior && !at)) return;
  const spray = F.sprinkFx && Date.now() - F.sprinkFx < 3000;
  for (const [x, y] of (at || SPRINKS.map(([bx, by]) => [TOWN_OX + bx * T + 8, TOWN_OY + by * T + 10])).slice(0, at ? n * 6 : n)) {
    if (Math.abs(x - w.player.x) > 460) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 2, y + 1, 5, 1);
    ctx.fillStyle = '#6a6a7a'; ctx.fillRect(x, y - 6, 1, 7); ctx.fillStyle = '#9a9aaa'; ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillStyle = '#c89a3a'; ctx.fillRect(x - 1, y - 8, 3, 2); ctx.fillStyle = '#f0d070'; ctx.fillRect(x - 1, y - 8, 1, 1);
    if (spray) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + now / 300, r = 4 + ((now / 40 + k * 3) % 12); ctx.fillStyle = k % 3 ? '#9fd8ff' : '#e8f6ff'; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 8 + Math.sin(a) * r * 0.5 - (12 - r) * 0.3), 1, 1); }
  }
}
// (2026-12-20, farm idea 35) the Scarecrow and the Bee Box stand on the grass at the east end of Hearthvale's field while you own one
const HELPER_AT = { scarecrow: [35, 26], beebox: [35, 31] };
function fieldHelpers(w, pr, now) {
  if (w.interior) return;
  if (itemCount(pr, 'scarecrow')) { const x = TOWN_OX + HELPER_AT.scarecrow[0] * T + 8, y = TOWN_OY + HELPER_AT.scarecrow[1] * T + 12;
    if (Math.abs(x - w.player.x) < 460) { const sw = Math.round(Math.sin(now / 900)); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 3, y + 1, 7, 1);
      ctx.fillStyle = '#7a5230'; ctx.fillRect(x, y - 18, 1, 19); ctx.fillRect(x - 7, y - 13, 15, 1);
      ctx.fillStyle = '#5a7ac8'; ctx.fillRect(x - 3, y - 14, 7, 7); ctx.fillStyle = '#c84a3a'; ctx.fillRect(x - 3, y - 11, 7, 1);
      ctx.fillStyle = '#e8c85a'; ctx.fillRect(x - 8 + sw, y - 13, 2, 2); ctx.fillRect(x + 7 + sw, y - 13, 2, 2); ctx.fillRect(x - 2, y - 7, 1, 2); ctx.fillRect(x + 2, y - 7, 1, 2);
      ctx.fillStyle = '#f0d8a8'; ctx.fillRect(x - 2, y - 19, 5, 4); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, y - 18, 1, 1); ctx.fillRect(x + 1, y - 18, 1, 1);
      ctx.fillStyle = '#c89a3a'; ctx.fillRect(x - 4, y - 20, 9, 1); ctx.fillRect(x - 2, y - 22, 5, 2); } }
  if (itemCount(pr, 'beebox')) { const x = TOWN_OX + HELPER_AT.beebox[0] * T + 8, y = TOWN_OY + HELPER_AT.beebox[1] * T + 12;
    if (Math.abs(x - w.player.x) < 460) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 6, y + 1, 13, 1);
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(x - 5, y - 1, 2, 2); ctx.fillRect(x + 4, y - 1, 2, 2);
      ctx.fillStyle = '#f0e6d2'; ctx.fillRect(x - 6, y - 9, 13, 8); ctx.fillStyle = '#c8b898'; ctx.fillRect(x - 6, y - 5, 13, 1); ctx.fillStyle = '#d8a040'; ctx.fillRect(x - 7, y - 11, 15, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, y - 3, 3, 1);
      for (let k = 0; k < 3; k++) { const a = now / (500 + k * 90) + k * 2; ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(x + Math.cos(a) * (7 + k * 2)), Math.round(y - 12 + Math.sin(a * 1.7) * 4), 1, 1); } } }
}
// (2026-12-20, farm idea 23) THE HARVEST BASKET beside Hearthvale's Farm Board: Auto Harvest's crops from while you were away
const BASKET_AT = [14, 27];   // (the end of the grass gap between the field's first two rows, beside the Farm Board)
const basketSpot = () => spotAt(BASKET_AT);
const nearBasket = w => { if (!w.overworld || w.interior) return false; const b = basketSpot(); return Math.hypot(w.player.x - b.x, w.player.y - b.y) < 16; };
const BASKET_CARDS = 30, basketC = pr => (pr.basketCards || []).length;
const basketN = pr => Object.values(pr.basket || {}).reduce((s, n) => s + n, 0);
// (2026-12-25, the user: "harvest basket is connected to all crops") Enter at the basket also gathers every ripe crop of every field you
// own: Hearthvale, the outposts and the Dimensional Farm. Looked at again once a second for its prompt.
const basketRipeAll = pr => { const L = farmPlots(), out = []; if (pr.farm) L.forEach((c, i) => { const P = pr.farm[i]; if (P && P.crop && CROPS[P.crop] && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) >= 1) out.push(i); }); return out; };
const BASKET_RIPE = { at: 0, n: 0, pr: null };
const basketRipeN = pr => { const B = BASKET_RIPE, now = performance.now(); if (B.pr !== pr || now - B.at > 1000) { B.at = now; B.pr = pr; B.n = basketRipeAll(pr).length; } return B.n; };
function drawBasket(b, pr, w) {
  const x = Math.round(b.x), y = Math.round(b.y), n = basketN(pr), nc = basketC(pr), inside = [n ? `${n} crops` : '', nc ? `${nc} card${nc > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 7, y + 1, 14, 2);
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(x - 7, y - 7, 14, 8); ctx.fillStyle = '#a8703a'; for (let r = 0; r < 4; r++) ctx.fillRect(x - 7 + (r % 2), y - 7 + r * 2, 13, 1);
  ctx.fillStyle = '#5a3418'; ctx.fillRect(x - 7, y - 8, 14, 1); ctx.fillRect(x - 5, y - 13, 1, 5); ctx.fillRect(x + 4, y - 13, 1, 5); ctx.fillRect(x - 4, y - 14, 8, 1);
  if (n) { const ks = Object.keys(pr.basket).filter(k => pr.basket[k] > 0).slice(0, 3); ctx.save(); ctx.imageSmoothingEnabled = false; ks.forEach((k, j) => iconCentered('items', itemIcon(k), x - 4 + j * 4, y - 9, 9)); ctx.restore(); }
  if (nearBasket(w)) { const r = basketRipeN(pr), s = [inside, r ? `${r} ripe plot${r > 1 ? 's' : ''}` : ''].filter(Boolean).join(' + '); const t = s ? `Enter: gather everything (${s})` : 'The harvest basket: nothing ripe in any field', ty = farmPromptY(w, x, y - 24); if (!s) { const wv = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, x - wv / 2, ty - 6, wv, 12, 4); ctx.fill(); } text(t, x, ty, '#ffe9a8', 7); }
}
function basketTake(game) {
  const pr = game.profile, ripe = basketRipeAll(pr), got = {};
  for (const i of ripe) { const crop = pr.farm[i].crop; got[crop] = (got[crop] || 0) + harvestPlot(game, i, true); }
  if (ripe.length) { BASKET_RIPE.at = 0; farmNoteFlush(game); game.toast(`Gathered ${ripe.length} plot${ripe.length > 1 ? 's' : ''} from all your fields: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0'); game.save(); }
  const B = pr.basket || {}, n = basketN(pr), Q = pr.basketCards || []; if (!n && !Q.length) { if (!ripe.length) game.toast('Nothing in the basket, and nothing is ripe in any field yet', '#c9c1a8'); return; }
  for (const [k, v] of Object.entries(B)) if (v > 0 && ITEMS[k]) addItem(pr, k, v);
  if (Q.length) { pr.basketCards = []; for (const c of Q) { game.pickup({ kind: 'card', item: c }); } game.reveals.length = 0; game.toast(`Took ${Q.length} card${Q.length > 1 ? 's' : ''} from the basket: ${Q.slice(0, 3).map(cardName).join(', ')}${Q.length > 3 ? '…' : ''}`, '#ffd23f'); }
  if (n) game.toast(`Took the basket: ${Object.entries(B).filter(([, v]) => v > 0).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0'); pr.basket = {}; game.save();
}
// (2026-12-20, farm idea 18) the plots one watering reaches (the same walk as plotInteract): small blue pixel corners
function canReachMarks(pr, farm, i, now) {
  const c = plotCentre(i), F = farmer(pr), L = [i];
  for (const dir of [-1, 1]) for (let s = 1; s <= canReach(F.sk.can); s++) {
    const j = i + dir * s, Q = farm[j], cj = farmPlots()[j];
    if (!Q || !Q.crop || !cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || plotLocked(pr, j) || !plotOpen(pr, j) || plotWet(Q) || plotProgress(Q, pr) >= 1) break;
    L.push(j);
  }
  if (L.length < 2) return;
  ctx.save(); ctx.globalAlpha = 0.65 + 0.3 * Math.sin(now / 260); ctx.fillStyle = '#9fe8ff';
  for (const j of L) { const q = plotCentre(j), x0 = Math.round(q.x - T), y0 = Math.round(q.y - T), s = 2 * T - 1;
    for (const [dx, dy, sx, sy] of [[0, 0, 1, 1], [s, 0, -1, 1], [0, s, 1, -1], [s, s, -1, -1]]) { ctx.fillRect(x0 + dx + (sx < 0 ? -3 : 0), y0 + dy, 4, 1); ctx.fillRect(x0 + dx, y0 + dy + (sy < 0 ? -3 : 0), 1, 4); } }
  ctx.restore();
}
// (2026-12-20, farm idea 19) RAIN CHARM'S RAIN: for 25 s after it waters the field, light pixel rain falls on Hearthvale's field
// (thin streaks and tiny splashes in the game's water blue; nothing over the rest of the screen)
function charmRain(w, F, now) {
  if (!F.rainFx || (w.interior && !w.dimFarm)) return; const age = Date.now() - F.rainFx; if (age > 25000) return;
  const top = farmPlots().filter(c => w.dimFarm ? c.town === DIM : c.town == null), drops = w.dimFarm ? 480 : 60, x0 = Math.min(...top.map(c => c.x)) - T, x1 = Math.max(...top.map(c => c.x)) + T, y0 = Math.min(...top.map(c => c.y)) - 2 * T, y1 = Math.max(...top.map(c => c.y)) + T;
  if (w.player.x < x0 - 460 || w.player.x > x1 + 460) return;
  const fade = Math.min(1, age / 2000, (25000 - age) / 3000);
  ctx.save(); ctx.globalAlpha = 0.8 * fade;
  for (let k = 0; k < drops; k++) {
    const sx = x0 + ((k * 97) % (x1 - x0)); if (drops > 60 && w.cam && (sx < w.cam.x || sx > w.cam.x + WVW)) continue;
    const sp = 0.12 + (k % 5) * 0.015, yy = y0 + ((now * sp + k * 53) % (y1 - y0));
    ctx.fillStyle = '#e8f6ff'; ctx.fillRect(Math.round(sx), Math.round(yy), 1, 4);
    if (yy > y1 - 8) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(Math.round(sx) - 1, Math.round(y1 - 2), 3, 1); }
  }
  ctx.restore();
}
// (2026-12-20, farm idea 16) MARKET DAY at the Grocer: today's double-price crop, its picture and "×2 today", on a small dark
// plate over the Grocer's head in Hearthvale
function marketSign(w, now) {
  if (typeof marketCrop !== 'function' || w.interior) return;
  const a = w.actors.find(q => q.role === 'shop_item' && typeof inTown === 'function' && inTown(q.x)); if (!a || Math.abs(a.x - w.player.x) > 460 || Math.abs(a.y - w.player.y) > 300) return;
  const id = marketCrop(); if (!ITEMS[id]) return;
  const s = '×2 today', tw = textW(s, 7) + 22, x = Math.round(a.x - tw / 2), y = Math.round(a.y - (a.h || 28) - 34);
  ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, x, y, tw, 13, 3); ctx.fill(); ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, tw - 0.8, 12.2, 3); ctx.stroke();
  ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', itemIcon(id), x + 9, y + 6.5, 10); ctx.restore();
  text(s, x + 17, y + 6.8, '#ffd27a', 7, 'left');
}
// (2026-12-20, farm bug check: "Enter: till the soil" sat on the title badge over your head when you stood just below a plot)
// a farm prompt that would land on the hero's title (titles.js drawHeroTitle, drawn over everything) moves up above it
function farmPromptY(w, x, y) {
  const pr = window.GAME && GAME.profile, p = w.player;
  if (!pr || !pr.title || typeof TITLE_BY === 'undefined' || !TITLE_BY[pr.title] || !p || Math.abs(x - p.x) > 80) return y;
  const ty = p.y - (p.h || 28) * (p.scale || 1) - 24;
  return Math.abs(y - ty) < 12 ? ty - 12 : y;
}
// (2026-12-20, farm idea 3) the HUD's watering-can meter shows while you are out on the map within reach of one of your open plots
function canHudShown(game) {
  const w = game.world, pr = game.profile, p = w && w.player;
  if (game.scene !== 'world' || !p || !plotLand(w) || w.home || !pr.farm) return false;
  return farmPlots().some((c, i) => (c.town === DIM) === !!w.dimFarm && Math.abs(c.x - p.x) < 220 && Math.abs(c.y - p.y) < 160 && !plotLocked(pr, i) && plotOpen(pr, i));
}
// a 2x2-tile plot of soil: the four corner tiles of the chosen 3x3 farmland autotile
function drawSoil(x, y, v) {
  const im = img(D.farmTiles); if (!im || !im.complete || !im.naturalWidth) return;
  x = Math.round(x); y = Math.round(y);
  ctx.drawImage(soilArt(im, x, y, v), x, y);
}
// each plot is built once on its own canvas: the soil, then its edge bitten away for real, so the lawn around it shows
// through whatever colour it is (a painted fringe of grass never quite matched it and left a square outline)
const SOIL_ART = new Map();
function soilArt(im, x, y, v) {
  const key = `${x}|${y}|${v}`; let c = SOIL_ART.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [sx, sy, dx, dy] of [[0, 0, 0, 0], [32, 0, 16, 0], [0, 32, 0, 16], [32, 32, 16, 16]]) g.drawImage(im, v * 48 + sx, sy, 16, 16, dx, dy, 16, 16);
  g.translate(-x, -y); soilFringe(g, x, y, 32); SOIL_ART.set(key, c); return c;
}
// the grass eats into the soil's edge: ragged bites, rounded corners, a few blades poking over the rim and a damp band
// just inside, so a plot sits in the lawn instead of on top of it
const GRASS_DK = '#8fd860', SOIL_DAMP = 'rgba(150,80,40,0.35)';
function soilFringe(g, x, y, s) {
  const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) % 1000 / 1000; };
  g.fillStyle = SOIL_DAMP; g.fillRect(x + 2, y + 2, s - 4, 1); g.fillRect(x + 2, y + s - 3, s - 4, 1); g.fillRect(x + 2, y + 3, 1, s - 6); g.fillRect(x + s - 3, y + 3, 1, s - 6);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < s; i += 2) {   // ragged edges: 1–2 px bites along all four sides
    const a = 1 + Math.floor(h(x + i, y) * 2.2), b = 1 + Math.floor(h(x + i, y + s) * 2.2), c = 1 + Math.floor(h(x, y + i) * 2.2), d = 1 + Math.floor(h(x + s, y + i) * 2.2);
    g.fillRect(x + i, y, 2, a); g.fillRect(x + i, y + s - b, 2, b); g.fillRect(x, y + i, c, 2); g.fillRect(x + s - d, y + i, d, 2);
  }
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) {   // rounded corners
    g.fillRect(sx > 0 ? cx : cx - 4, sy > 0 ? cy : cy - 4, 4, 4);
    g.fillRect(sx > 0 ? cx + 4 : cx - 5, sy > 0 ? cy : cy - 2, 1, 2); g.fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy + 4 : cy - 5, 2, 1);
  }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = GRASS_DK;
  for (let i = 3; i < s - 3; i += 5) {   // blades of grass leaning over the rim
    if (h(x + i, y + 7) < 0.55) g.fillRect(x + i, y + 2, 1, 2);
    if (h(x + i, y + 9) < 0.55) g.fillRect(x + i, y + s - 4, 1, 2);
    if (h(x + 3, y + i) < 0.5) g.fillRect(x + 2, y + i, 2, 1);
    if (h(x + 5, y + i) < 0.5) g.fillRect(x + s - 4, y + i, 2, 1);
  }
}
function waterDrop(x, y) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#2a1c12'; ctx.fillRect(x - 3, y - 1, 7, 6); ctx.fillRect(x - 2, y - 3, 5, 9); ctx.fillRect(x - 1, y - 5, 3, 2);
  ctx.fillStyle = '#3a8ae8'; ctx.fillRect(x - 2, y - 1, 5, 5); ctx.fillRect(x - 1, y - 3, 3, 8); ctx.fillRect(x, y - 4, 1, 1);
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x - 1, y - 1, 1, 2);
}
// the Farm Board, built from the game's own wood: a panel cut from the plank fence (object 070) on two of its posts
// (286, one sprite: its two stakes are the legs), two notes pinned on, and a green leaf badge when there are points to spend
function drawFarmBoard(F, bx, by) {
  const X = Math.round(bx), Y = Math.round(by), im = img(D.objects.img);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 1, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (im && im.complete) {
    ctx.imageSmoothingEnabled = false;
    const post = objRec('286', 2); if (post) ctx.drawImage(im, post[0], post[1], post[2], post[3], X - Math.round(post[2] / 2), Y - post[3] + 2, post[2], post[3]);   // its two stakes are the legs
    const pl = objRec('070', 0); if (pl) { ctx.fillStyle = '#2a1408'; ctx.fillRect(X - 14, Y - 30, 28, 18); ctx.drawImage(im, pl[0] + 4, pl[1] + 3, 26, 16, X - 13, Y - 29, 26, 16); }
  }
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(X - 9, Y - 26, 7, 8); ctx.fillRect(X + 2, Y - 25, 7, 6);   // the notes
  ctx.fillStyle = '#7a7468'; for (let i = 0; i < 3; i++) { ctx.fillRect(X - 8, Y - 24 + i * 2, 5, 1); if (i < 2) ctx.fillRect(X + 3, Y - 23 + i * 2, 5, 1); }
  ctx.fillStyle = '#c83a3a'; ctx.fillRect(X - 6, Y - 27, 1, 1); ctx.fillRect(X + 5, Y - 26, 1, 1);   // pins
  if (F.pts) { ctx.fillStyle = '#2a1c12'; ctx.fillRect(X + 7, Y - 34, 7, 7); ctx.fillStyle = '#5ac84a'; ctx.fillRect(X + 8, Y - 28, 5, 5); ctx.fillStyle = '#c8f8a0'; ctx.fillRect(X + 9, Y - 27, 2, 2); }
}

// MY CHEST: the chest up and to the left of the Farm Board, where your food is stored
// (every town has one, and they all open the same chest; so has every town a campfire)
let CAMP_SPOTS = null;
const campSpots = () => CAMP_SPOTS || (CAMP_SPOTS = [{ chest: spotAt(VILLAGE.pantry), fire: spotAt(VILLAGE.campfire) }, ...OUTPOSTS.map(O => O.camp)]);
const nearCamp = (w, k) => { if (!w.overworld || w.interior) return null; const S = campSpots().find(q => Math.hypot(w.player.x - q[k].x, w.player.y - q[k].y) < 26); return S ? S[k] : null; };
function drawPantryChest({ x, y }) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.imageSmoothingEnabled = false; drawObjSprite(3, 0, x, y + 5);   // the game's own chest (object 003)
}

// ---------------------------------------------------------------- relics
const RELIC_TYPES = {
  atk:  { name: 'Ember Heart',   icon: 51, per: 0.55, fmt: v => `+${v} Attack` },
  def:  { name: 'Titan Shell',   icon: 52, per: 0.45, fmt: v => `+${v} Defence` },
  hp:   { name: 'Life Bloom',    icon: 53, per: 6,    fmt: v => `+${v} HP` },
  mp:   { name: 'Mana Prism',    icon: 54, per: 4,    fmt: v => `+${v} MP` },
  spd:  { name: 'Swift Feather', icon: 55, per: 0.45, fmt: v => `+${v} Speed` },
  crit: { name: "Hunter's Eye",  icon: 56, per: 0.3,  fmt: v => `+${v}% Crit` },
};
// (new pictures 2026-12-27, the user: "looks like it was made for a 1999 game"; tools/build_relic_icons.py; relics found before get them when the save opens)
function relicArt(pr) { for (const r of pr.relics || []) if (r && RELIC_TYPES[r.type]) r.icon = homeIcon(RELIC_TYPES[r.type].icon); }
const SIG_RELIC = { brutal: 'atk', last: 'atk', frenzy: 'atk', hide: 'def', thorns: 'def', barrier: 'def', unstop: 'def',
  regen: 'hp', vamp: 'hp', burst: 'hp', mana: 'mp', frost: 'mp', venom: 'crit', crit: 'crit', evade: 'spd', swift: 'spd' };
const RELIC_MINI_CHANCE = 0.12, PEDESTALS = 6;
function makeRelic(sp, tier, src) {
  const S = SPECIES[sp] || {}, type = SIG_RELIC[S.sig] || pick(Object.keys(RELIC_TYPES)), R = RELIC_TYPES[type];
  const mul = src === 'guardian' ? 2.2 : src === 'hole' ? 1.6 : 1;
  const val = Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10);
  return { uid: uid(), type, tier, val, src, name: `${(S.name || 'Ancient').split(' ').pop()}'s ${R.name}`, icon: homeIcon(R.icon) };
}
// bonus from the relics standing on the pedestals (profileStats adds these)
function relicStats(pr) {
  const out = {};
  for (const id of pr.pedestals || []) { const r = id && (pr.relics || []).find(x => x.uid === id); if (r) out[r.type] = Math.round(((out[r.type] || 0) + r.val) * 10) / 10; }
  return out;
}
function relicLine(r) { return `${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`; }

// ---------------------------------------------------------------- storage
const sellCard = c => Math.round(6 * Math.pow(c.tier + 1, 2) * (c.fusion ? 2 : 1));
const sellGear = g => Math.round(8 * Math.pow(g.tier + 1, 2) + gearScore(g) * 0.5);

// ================================================================ the home (an interior you can restyle)
// The house is built here (not a decoded interior): a cosy room with plank walls and windows, a rug, bookshelves, a
// bed, a table and chairs, plants and shields on the wall; the storage chest, the hearth (kitchen) and the wardrobe;
// and an arched door at the back into the RELIC HALL, a stone hall of its own where the six pedestals stand in a
// ring around a rune circle. The wardrobe's "layout" picks one of the house styles below (floor, walls, rug).
const HOME_STYLES = [
  { name: 'Oak Cottage',  floor: 24, wall: 37, rug: 21 },
  { name: 'Straw Lodge',  floor: 44, wall: 36, rug: 12 },
  { name: 'Stone Manor',  floor: 33, wall: 18, rug: 21 },
  { name: 'Tatami House', floor: 57, wall: 38, rug: 2 },
];
function buildHomeMap(S) {
  const W = 20, H = 15, M = blankMap(W, H, 100, S.floor);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wallTop = y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 9 || x === 10));
    if (wallTop) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, (y === 1 || y === 2) && (x === 4 || x === 15) ? 26 : S.wall, 1);   // the back wall, two windows
    else setTile(M, x, y, S.floor);
  }
  for (let y = 8; y <= 11; y++) for (let x = 7; x <= 12; x++) setTile(M, x, y, S.rug);   // the rug
  for (let y = 12; y <= 14; y++) for (const x of [9, 10]) setTile(M, x, y, S.rug);       // a runner to the door
  for (const x of [9, 10]) for (const y of [3, 4]) setSolid(M, x, y, 1);   // the stairwell down to the Relic Hall (drawn by homelife.js drawHallStairs)
  const put = (fi, tx, ty, w = 1, h = 1, dy = 0) => { placeObj(M, 100, fi, tx * WG_T + 8 * w, (ty + 1) * WG_T + dy); for (let y = ty - h + 1; y <= ty; y++) for (let x = tx; x < tx + w; x++) setSolid(M, x, y, 1); };
  put(46, 2, 3); put(48, 4, 3); put(47, 6, 3); put(49, 13, 3);   // bookshelves along the back wall
  put(51, 16, 4, 2, 2);                                         // the bed
  put(50, 18, 4);                                               // a little drawer by it
  put(53, 9, 9, 2, 1, -4);                                      // the table on the rug, chairs either side
  put(59, 7, 9); put(59, 12, 9);
  put(45, 1, 13); put(45, 18, 13); put(45, 1, 3);              // plants
  for (const [fi, tx] of [[8, 12], [9, 13], [0, 7]]) placeObj(M, 100, fi, tx * WG_T + 8, 2 * WG_T + 10);   // shields on the wall
  M.entry = [10 * WG_T, 13 * WG_T + 10];
  M.feats = [{ kind: 'chest', tx: 2, ty: 12 }, { kind: 'stove', tx: 3, ty: 7 }, { kind: 'wardrobe', tx: 16, ty: 9 }, { kind: 'hall', tx: 9, ty: 3, x2: true, flat: true }, { kind: 'bed', tx: 16.5, ty: 5, flat: true }, { kind: 'catalog', tx: 13, ty: 5 }, { kind: 'roomdoor', room: 'trophy', tx: 7.5, ty: 3, flat: true }, { kind: 'roomdoor', room: 'workshop', tx: 12, ty: 3, flat: true }, { kind: 'roomdoor', room: 'cellar', tx: 15, ty: 3, flat: true }];
  for (const f of M.feats) if (f.kind !== 'hall' && !f.flat) setSolid(M, f.tx, f.ty, 1);
  floodReach(M, 10, 12);
  return M;
}
function buildHallMap() {
  const W = 18, H = 14, M = blankMap(W, H, 100, 33);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 8 || x === 9))) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, 18, 1);
    else setTile(M, x, y, x === 1 || x === W - 2 || y === 3 || y === H - 2 ? 34 : 32);   // pale paving, a darker edge along the walls
  }
  for (let y = 9; y <= 13; y++) for (const x of [8, 9]) setTile(M, x, y, 21);   // a red runner from the stairs to the circle
  M.entry = [9 * WG_T, 12 * WG_T + 10];
  // 2026-11-20: the hall is Gemini's painted room (assets/relic_hall_bg.jpg, 18 x 14 tiles, drawn flat under everything as 'hallbg').
  // Its walls, pillars and braziers are made solid where they are painted; the pedestals stand on its six round floor spots
  // and the ritual circle lies on its painted rune circle. (The tile floor below is never seen.)
  M.feats = [{ kind: 'hallbg', tx: -0.5, ty: -0.75, flat: true }, { kind: 'sigil', tx: 8.5, ty: 6.6, flat: true }];
  // over it, the game's own art (the user: the painted "fire is static" and the "flags looks fake same with pillars"; they were painted out
  // by tools/clean_relic_hall.py): waving banners (home art 038, 10 frames), stone pillars (034:1), urns with flickering fire, candle flames
  const at = (x, y) => ({ tx: (x - 8) / 16, ty: (y - 12) / 16 });
  for (const x of [51, 120, 168, 238]) M.feats.push({ kind: 'art', key: '038', seq: [5, 6, 7, 6], ms: 450, flat: true, ...at(x, 62) });   // a gentle sway (all 10 frames at 140 ms moved too much)
  for (const [x, y] of [[28.5, 97], [28.5, 175], [259.5, 97], [259.5, 175]]) M.feats.push({ kind: 'art', key: '034:1', ...at(x, y) });
  for (const x of [114.5, 173.8]) M.feats.push({ kind: 'hallfire', ...at(x, 187) });
  for (const x of [84.4, 203]) M.feats.push({ kind: 'hallcandle', flat: true, ...at(x, 45) });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y <= 3 || x <= 1 || x >= W - 2 || (y >= H - 2 && !(x === 8 || x === 9))) setSolid(M, x, y, 1);
  for (const x of [2, 15]) for (const y of [4, 5, 6, 8, 9, 10, 11]) setSolid(M, x, y, 1);   // the four pillars
  for (const x of [7, 10]) setSolid(M, x, 11, 1); setSolid(M, 15, 7, 1);   // (a pocket the right-hand pedestal shuts off)                                             // the two braziers
  // the six floor spots (in game pixels), going round from the top right like before
  [[205, 86], [224, 120], [205, 154], [83, 154], [65, 120], [83, 86]].forEach(([x, y], i) => {
    M.feats.push({ kind: 'pedestal', i, tx: (x - 8) / 16, ty: (y + 4 - 12) / 16 }); setSolid(M, Math.floor(x / 16), Math.floor(y / 16), 1);
  });
  floodReach(M, 9, 11);
  return M;
}
HOME_STYLES.forEach((S, i) => { WG_MAPS['home_s' + i] = buildHomeMap(S); });
WG_MAPS.relic_hall = buildHallMap();
const HOME_LAYOUTS = HOME_STYLES.map((S, i) => 'home_s' + i);
const HOME_TINTS = [
  { name: 'Natural', col: null }, { name: 'Rose', col: '#ffb8c8' }, { name: 'Mint', col: '#b8ffd8' },
  { name: 'Sky', col: '#b8d8ff' }, { name: 'Lavender', col: '#d8c0ff' }, { name: 'Ember', col: '#ffc890' },
];
const homeOf = pr => { pr.home = pr.home || { layout: 0, tint: 0 }; return pr.home; };
function enterHome(game, door = null) {
  const pr = game.profile, H = homeOf(pr), outside = game.world, p = outside.player; if (H.layout >= HOME_LAYOUTS.length) H.layout = 0; const key = HOME_LAYOUTS[H.layout];
  const w = mapWorld(key), M = MAPS[key];
  w.interior = true; w.peaceful = true; w.home = true; w.name = `${(pr.look && pr.look.name) || 'Hero'}'s Home`;
  const tint = HOME_TINTS[H.tint || 0].col; if (tint) w.bg = tintCanvas(w.bg, tint);
  // move the hero (and familiars) in
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  w.door = door && door.town != null ? { x: door.x, y: door.y, place: door.place } : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY, place: 'Hearthvale' };
  placeHomeFeatures(w, M); placeDecor(w); homeCompany(game, w, party);   // (homelife.js)
  game.outside = outside; game.world = w;
  game.toast('Home: the book by the wall sells furniture and rooms, and the bed is yours to sleep in', '#ffe9a8');
  // (2026-11-29: today's attendance board, still to come outside, gets its labels ready in idle time: daily.js loginWarmSoon)
  if (typeof loginWarmSoon === 'function') loginWarmSoon(game);
}
// The Relic Hall: its own room, through the arched door at the back of the house (and back down its stairs)
function enterHall(game) {
  const home = game.world, p = home.player, M = MAPS.relic_hall, w = mapWorld('relic_hall');
  w.interior = true; w.peaceful = true; w.home = true; w.hall = true; w.name = 'Relic Hall';
  const party = home.actors.filter(a => a === p || (a.ally && a.owner === p));
  home.actors = home.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  placeHomeFeatures(w, M);
  game.hallFrom = home; game.world = w;
  game.toast('Relic Hall — set a relic on each pedestal for its permanent bonus', '#ffe9a8');
}
function leaveHall(game) {
  const w = game.world, home = game.hallFrom, p = w.player; if (!home) return;
  const door = (home.homeFeats || []).find(f => w.doorRoom ? f.kind === 'roomdoor' && f.room === w.doorRoom : f.kind === 'hall');
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) { a.x = (door ? door.x : home.entry.x) + (a === p ? 0 : rand(-14, 14)); a.y = (door ? door.y + (door.kind === 'hall' ? 32 : 20) : home.entry.y - 20) + (a === p ? 0 : 8); a.dir = 2; a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); home.actors.push(a); }
  home.player = p; game.world = home; game.hallFrom = null;
}
// Lay the home's own furniture onto open floor: the storage chest, the stove, the wardrobe (restyle the house) and
// a row of six relic pedestals. Each is a solid little object you walk up to and press Enter.
function placeHomeFeatures(w, M) {
  if (M.feats) {
    w.homeFeats = M.feats.filter(f => homeFeatShown(GAME.profile, f)).map(f => {
      const o = { ...f, x: f.tx * T + (f.x2 ? 16 : 8), y: f.ty * T + 12, draw: drawHomeFeature };
      o.bottom = o.y; o.ground = !!f.flat; o.box = null;   // the sigil lies flat under everyone   // the tiles under them are solid already; the sigil lies flat
      w.objects.push(o);
      return o;
    });
    return;
  }
  const open = (tx, ty) => tx >= 0 && ty >= 0 && tx < M.w && ty < M.h && M.reach[ty * M.w + tx];
  const roomy = (tx, ty) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(tx + dx, ty + dy)) return false; return true; };
  const [ex, ey] = M.entry, etx = Math.floor(ex / T), ety = Math.floor(ey / T);
  const taken = [];
  const free = (tx, ty, gap = 2) => roomy(tx, ty) && Math.hypot(tx - etx, ty - ety) > 4 && taken.every(([a, b]) => Math.abs(a - tx) >= gap || Math.abs(b - ty) >= gap);
  // pedestal row: the open row with the longest run of roomy tiles, upper half first
  let best = null;
  for (let ty = 2; ty < M.h - 2; ty++) {
    let run = [];
    for (let tx = 1; tx < M.w - 1; tx++) {
      if (free(tx, ty, 1)) { run.push(tx); if (run.length >= 11 && (!best || ty < best.ty || run.length > best.run.length + 4)) best = { ty, run: run.slice() }; }
      else run = [];
    }
    if (best && best.run.length >= 11) break;
  }
  const feats = [];
  if (best) { const s = best.run[0] + Math.floor((best.run.length - 11) / 2); for (let i = 0; i < PEDESTALS; i++) { const tx = s + i * 2; feats.push({ kind: 'pedestal', i, tx, ty: best.ty }); taken.push([tx, best.ty]); } }
  const spot = () => { for (let ty = 2; ty < M.h - 2; ty++) for (let tx = 1; tx < M.w - 1; tx++) if (free(tx, ty)) { taken.push([tx, ty]); return [tx, ty]; } return null; };
  for (const kind of ['chest', 'stove', 'wardrobe']) { const s = spot(); if (s) feats.push({ kind, tx: s[0], ty: s[1] }); }
  if (!best) for (let i = 0; i < PEDESTALS; i++) { const s = spot(); if (s) feats.push({ kind: 'pedestal', i, tx: s[0], ty: s[1] }); }
  w.homeFeats = feats.map(f => {
    const o = { ...f, x: f.tx * T + 8, y: f.ty * T + 12, draw: drawHomeFeature };
    o.bottom = o.y; o.box = { x: o.x - 6, y: o.y - 5, w: 12, h: 6 };
    w.objects.push(o);
    return o;
  });
}
const FEAT_LABEL = { chest: 'Storage', stove: 'Kitchen', wardrobe: 'Wardrobe · restyle', pedestal: 'Relic Pedestal', hall: 'Relic Hall' };
// one interior object's sprite, bottom-centre at (x, y)
function drawObjSprite(bank, fi, x, y) { const r = objRec(pad3(bank), fi); if (!r) return; const im = img(D.objects.img); ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] / 2), Math.round(y - r[3]), r[2], r[3]); }
// The game's own loose fire (object bank 216, frames 15-18), flickering, bottom-centre at (x, y) at scale k, with a soft warm glow
function hallFlame(x, y, k, now, seed = 0) {
  const r = objRec('216', 15 + Math.floor((now + seed * 137) / 95) % 4), im = img(D.objects.img); if (!r || !im || !im.complete) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const f = 0.8 + 0.2 * Math.sin(now / 130 + seed), g = ctx.createRadialGradient(x, y - 5 * k, 0, x, y - 5 * k, 16 * k + 6); g.addColorStop(0, `rgba(255,160,60,${0.32 * f})`); g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 16 * k - 6, y - 21 * k - 6, 32 * k + 12, 32 * k + 12); ctx.restore();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] * k / 2), Math.round(y - r[3] * k), r[2] * k, r[3] * k);
}
function drawHomeFeature(o, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return;
  if (drawHomeRoomFeat(o, pr, now)) return;   // (homelife.js)
  if (o.kind === 'hallcandle') { hallFlame(o.x, o.y, 0.6, now, o.tx); return; }   // a candle flame in a wall alcove of the Relic Hall
  if (o.kind === 'hallbg') { const im = img('assets/relic_hall_bg.jpg'); if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, 0, 0, 288, 225); ctx.imageSmoothingEnabled = false; } return; }   // the Relic Hall's painted room
  const x = o.x, y = o.y, im = img(D.icons.home.img);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (o.kind === 'sigil') {   // the rune circle in the middle of the Relic Hall, brighter for every relic set
    const n = (pr.pedestals || []).filter(Boolean).length, k = 0.35 + n / PEDESTALS * 0.65, reso = drawResoLines(o, pr, now), glow = cssRgba(reso || '#ffd678').slice(0, 3).join(',');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, `rgba(${glow},${0.35 * k})`); g.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${glow},${0.7 * k})`; ctx.lineWidth = 1.2;
    for (const r of [44, 36]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.rotate(now / 6000); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36) : ctx.moveTo(36, 0); } ctx.stroke();
    ctx.rotate(-now / 3000); ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30) : ctx.moveTo(30, 0); } ctx.stroke();
    ctx.restore(); { const P = GAME.world && GAME.world.player; if (P && nearRite(GAME.world, P)) text('Enter: The Ritual', x, y + 40, '#ffe9a8', 7); } return;
  }
  if (o.kind === 'hallfire') {   // the game's dark stone urn (home art 020:0) with the game's own flickering fire in it
    drawHomeArt('020:0', x, y + 4); hallFlame(x, y - 9, 1.5, now, o.tx); return;
  }
  if (o.kind === 'hall') {   // an arched doorway in the back wall, lit from within
    ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.moveTo(x - 11, y + 2); ctx.lineTo(x - 11, y - 18); ctx.arc(x, y - 18, 11, Math.PI, 0); ctx.lineTo(x + 11, y + 2); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, y - 28, 0, y); g.addColorStop(0, 'rgba(255,200,110,0.55)'); g.addColorStop(1, 'rgba(255,200,110,0.05)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, y + 2); ctx.lineTo(x - 12, y - 18); ctx.arc(x, y - 18, 12, Math.PI, 0); ctx.lineTo(x + 12, y + 2); ctx.stroke();
    ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(x, y - 31, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === 'pedestal') {   // the game's carved stone orb pedestal (home art 114:3). Empty, its orb sleeps grey; with a relic set
    // the orb lights up and the relic floats above it in a soft glow
    const r = (pr.pedestals || [])[o.i] && (pr.relics || []).find(z => z.uid === pr.pedestals[o.i]);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 40, 19, 46); ctx.clip(); if (!r) ctx.filter = 'saturate(0.4) brightness(0.85)'; drawHomeArt('114:3', x, y + 4); ctx.restore();   // (clipped: the art's hard black drop shadow is left off)
    if (r) {
      const bob = Math.sin(now / 500 + o.i) * 1.5, oy = y - 22;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, oy, 1, x, oy, 16); g.addColorStop(0, `rgba(170,220,255,${0.35 + 0.1 * Math.sin(now / 700 + o.i)})`); g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 16, oy - 16, 32, 32); ctx.restore();
      iconCentered('items', r.icon, x, y - 44 + bob, 13);
      text(RELIC_TYPES[r.type].fmt(r.val), x, y - 58 + bob, '#ffe9a8', 7);
    }
  } else {
    const ic = { chest: 27, stove: 12, wardrobe: 16 }[o.kind];   // chest: the big wooden chest
    if (o.kind === 'stove') {   // the hearth: the stone oven, a fire flickering inside
      drawObjSprite(100, 56, x, y + 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.6 + 0.4 * Math.sin(now / 90) * Math.sin(now / 37);
      const g = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 12); g.addColorStop(0, `rgba(255,150,50,${0.55 * f})`); g.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (o.kind === 'wardrobe') drawObjSprite(100, 52, x, y + 2);
    else if (im && im.complete) { ctx.imageSmoothingEnabled = false; { const z = o.kind === 'chest' ? 24 : 18; ctx.drawImage(im, ic * 32, 0, 32, 32, x - z / 2, y - (o.kind === 'stove' ? 22 : z - 2), z, z); } }
  }
  const p = GAME.world && GAME.world.player;
  if (p && Math.hypot(p.x - x, p.y - (o.kind === 'hall' ? y + 12 : y)) < 24 && FEAT_LABEL[o.kind]) text(`Enter: ${FEAT_LABEL[o.kind]}${o.kind === 'pedestal' ? ' ' + (o.i + 1) : ''}`, x, y - (o.kind === 'pedestal' ? 70 : 32), '#ffffff', 7);
}
// Enter in the village or at home
function homeInteract(game, w) {
  if (w.home) {
    const p = w.player; let f = null, bd = 24;
    for (const o of w.homeFeats || []) { if (o.kind === 'sigil') continue; const d = Math.hypot(p.x - o.x, p.y - (o.kind === 'hall' || o.kind === 'roomdoor' ? o.y + 12 : o.y)); if (d < bd && o.kind !== 'art') { bd = d; f = o; } }
    if (!f) { if (w.hall && nearRite(w, p)) { game.openMenu(riteMenu()); return true; } return false; }
    if (f.kind === 'hall') enterHall(game);
    else if (f.kind === 'chest') game.openMenu(storageMenu());
    else if (f.kind === 'stove') game.openMenu(kitchenMenu());
    else if (f.kind === 'wardrobe') game.openMenu(wardrobeMenu());
    else if (homeFeatAct(game, f)) return true;
    else game.openMenu(pedestalMenu(f.i));
    return true;
  }
  if (typeof nearWaystone === 'function' && nearWaystone(w)) { game.openMenu(travelMenu()); return true; }   // TRAVEL to a safe point
  if (nearBasket(w)) { basketTake(game); return true; }   // (2026-12-20, farm idea 23)
  if (nearSpot(w, VILLAGE.board)) { game.openMenu(farmMenu(null)); return true; }
  if (nearTownBoard(w)) { game.openMenu(farmMenu(nearTownBoard(w).i)); return true; }
  if (nearCamp(w, 'chest')) { game.openMenu(pantryMenu()); return true; }
  if (nearCamp(w, 'fire')) { game.openMenu(campfireMenu()); return true; }
  if (nearSpot(w, VILLAGE.well) || nearTownWell(w)) {   // a well fills the watering can, like the lake shore
    const F = farmer(game.profile); F.water = canCap(game.profile); game.save();
    game.toast(`Filled the watering can at the well · ${F.water}/${F.water}`, '#9fd8ff'); return true;
  }
  // a butcher's door (any town's): led animals are traded in at once; with none, the butcher's counter opens (butcher.js)
  if (nearButcher(w)) { if (animalLeads(w).length || typeof butcherMenu !== 'function') butcherUse(game, w); else game.openMenu(butcherMenu(w.butcher.town)); return true; }
  if (barnKeep(game, w) || yardTend(game, w)) return true;
  const i = nearPlot(w);
  if (i >= 0) { plotInteract(game, i); return true; }
  if (nearLake(w) && !nearTalker(w)) { lakeInteract(game); return true; }   // (someone to talk to right here, like the Lake Angler, comes first: townInteract)
  return false;
}
// teleport home (inventory button): straight back to the village and in through your front door
function teleportHome(game) {
  if (!game.profile || leadingBlocks(game)) return;
  game.closeMenu(); game.goTown('home', { keep: true }); enterHome(game, typeof homePointDoor === 'function' ? homePointDoor(game.profile) : null);   // (the home point: towns.js)
  const p = game.world.player; game.world.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#9fe8ff' }, { x: p.x, y: p.y, r: 18, t: -120, col: '#ffffff' });
  game.toast('Teleported home', '#9fe8ff');
}

// ================================================================ menus (one shared panel look)
// rows: { icon (item icon id) | card | gear, name, sub, right, col, dim }
// THE OPEN LOOK (2026-12-31, the user: "i want the menu more modern please to look at and not a jumble mess", "frame and all", then "build c" of
// _mockups/modern_menus/modern_menus.png). Every list menu: no frame, the game goes dark behind it (ui.js zOpen); a big title at the left, ONE line a row
// (picture, name, price), and the picked row large at the right with all of its words and one gold button that does what Enter does.
//   A row: { icon | card | gear | draw, name, sub or more: its words (only at the right), right: its price or state, coin, col, dim }.
//   spec.act: the gold button's word ('' for none); left out, it is taken from the key line ("Enter buy" gives BUY). Other buttons stand at PM.bx, PM.by.
// PMB: the smaller window the chest, the Soul Altar and the heart card's page are still laid out in.
const PM = { x: 28, y: 16, w: 572, h: 322, rowH: 30, rows: 7, lw: 344, top: 50, tabTop: 68, purse: 534, lx: 40, bx: 40, by: 320, sx: 402, sw: 190, tabs: [], act: '', of: null }, PMB = { x: 110, y: 40, w: 420, h: 290 };
const pmClose = { x: 572, y: 24, w: 20, h: 20 }, pmActB = { x: 410, y: 308, w: 174, h: 22 };
const pmRowY = (k, tabs) => PM.y + (tabs ? PM.tabTop : PM.top) + k * PM.rowH, pmRight = () => PM.lx + PM.lw - 10;   // (a row's top; where a row's right-hand word ends)
// row art for a panel that has no item icon: a building from the map art, or a character's own sprite, fitted to the row
const objRow = (bank, fi) => (x, y) => { const r = objRec(bank, fi), im = img(D.objects.img); if (!r || !im) return; const s = Math.min(1, 20 / r[2], 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const npcRow = id => (x, y) => { const B = D.npcs[id], e = B && B.anims.idle[2][0], r = e && B.frames[e[0]], im = B && img(B.imgs[0]); if (!r || !im) return; const s = Math.min(1, 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const HOUSE_ROW = objRow('013', 12);
function pmCut(s, w, size) { if (textW(s, size) <= w) return s; let t = String(s); while (t.length > 4 && textW(t + '…', size) > w) t = t.slice(0, -1); return t.replace(/[\s·,]+$/, '') + '…'; }
function pmArt(r, x, y, k, now) {   // (a row's picture, k times as large)
  if (r.card) { const q = 18 * k; monsterPreview(r.card.sp, x - q / 2, y - q / 2, q, q, r.card.tier, now, 'idle', 1.5 * k); return true; }
  if (r.draw) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); r.draw(0, 0); ctx.restore(); return true; }
  if (r.icon != null) { iconCentered('items', r.icon, x, y, 17 * k); return true; }
  return false;
}
// what the gold button says: spec.act, or the key line's word for Enter
const PM_ACT = { select: 'CHOOSE', confirm: 'CHOOSE', 'go or set': 'GO', 'enter the raid': 'ENTER', 'cook / make': 'MAKE' };
function pmActOf(spec) {
  if (spec.act != null) return spec.act; const q = /Enter:? ([a-z][a-z /]*)/.exec(spec.keys == null ? 'Enter select' : spec.keys), s = q ? q[1].trim() : '';
  return !s || /^(or|close|done|back|read)\b/.test(s) ? '' : PM_ACT[s] || (s.length > 14 ? s.split(' ')[0] : s).toUpperCase();
}
function pmGold(b, dim) {   // the one gold button
  const on = !dim && hovered(b.x, b.y, b.w, b.h), g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, dim ? '#5a4a34' : on ? '#ffeaa0' : '#ffd97a'); g.addColorStop(1, dim ? '#43352a' : '#cf8f2e');
  ctx.fillStyle = dim ? '#2a2018' : '#5a3510'; rrect(ctx, b.x, b.y + 2, b.w, b.h, 4); ctx.fill(); ctx.fillStyle = g; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill();
}
function pmBtn(b) {   // every other button: a thin line around its words
  ctx.fillStyle = hovered(b.x, b.y, b.w, b.h) ? 'rgba(255,214,120,0.16)' : 'rgba(255,230,170,0.06)'; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(217,178,90,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); ctx.stroke();
  textIn(b.w - 10, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, b.col || '#ffe9a8', 8.5);
}
// the picked row, large: its picture, its whole name, everything it says, and the button (or what it costs or counts)
function pmSide(r, act, now, at) {
  const c = PM.sx + PM.sw / 2, w = PM.sw - 8, B = pmActB; if (at) text(at, c, B.y + B.h + 11, '#b8a888', 7.5); if (!r) return;
  const pic = r.card || r.draw || r.icon != null, right = r.right ? String(r.right) : ''; let y = 60;
  ctx.save(); if (r.dim) ctx.globalAlpha = 0.8;
  if (pic) { const cy = y + 46, g = ctx.createRadialGradient(c, cy, 4, c, cy, 74); g.addColorStop(0, 'rgba(255,214,120,0.17)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(c - 76, cy - 76, 152, 152);
    ctx.save(); ctx.beginPath(); ctx.rect(PM.sx, y - 6, PM.sw, 104); ctx.clip(); pmArt(r, c, cy, 4.2, now); ctx.restore(); y += 108; } else y += 26;
  wrap(r.name || '', w, 13).slice(0, 3).forEach(l => { text(l, c, y, r.col || '#fff0c0', fitSize(l, w, 13, 8)); y += 16 + bigG() * 2; }); y += 5;
  if (act && /^(OPEN|ENTER|GO|CLAIM|SET|FIGHT|READ|COOK|START)$/.test(right)) act = right;   // (the row's own word)
  const word = String(r.more || r.sub || '').trim(), same = act && right.toUpperCase() === act, inB = act && /^(BUY|SELL|REPAIR)/.test(act) && right, tag = right && !same && !inB && !(act && r.dim), foot = B.y - (tag ? 24 : 6), room = foot - y;
  let sz = 9, L = [], lh = 12;
  if (word) for (; ; sz -= 0.5) { L = []; word.split(' · ').forEach(q => { if (q.trim()) L.push(...wrap(q.trim(), w, sz)); }); lh = sz + 3.4 + bigG() * 2; if (L.length * lh > room && sz <= 7.5) L = wrap(word, w, sz); if (L.length * lh <= room || sz <= 7) break; }
  if (L.length * lh > room) { L = L.slice(0, Math.max(1, Math.floor(room / lh))); L[L.length - 1] = pmCut(L[L.length - 1] + ' …', w, sz); }
  L.forEach(l => { text(l, c, y + 2, '#e8dcc0', sz); y += lh; });
  const coin = (x, cy, f) => { if (r.coin != null) iconCentered('items', r.coin, x - textW(right, f) - 9, cy, 14); };
  if (tag) { const f = fitSize(right, w - 20, 11, 7), ic = r.coin != null ? 9 : 0, ty = act ? B.y - 12 : B.y + 10; text(right, c + ic, ty, r.rightCol || '#ffd86a', f); if (ic) coin(c + ic + textW(right, f) / 2, ty, f); }
  ctx.restore();
  if (act) { pmGold(B, r.dim); const cy = B.y + B.h / 2 + 0.5;
    if (r.dim) textIn(B.w - 14, inB && /\d/.test(right) ? `${act}   ${right}` : /^[A-Za-z]/.test(right) && !/\d/.test(right) ? right : act, c, cy, '#d8ccb4', 10);
    else if (inB) { const f = 10.5, wa = textW(act, f), wr = textW(right, f), ic = r.coin != null ? 16 : 0, all = wa + 12 + ic + wr, x = c - all / 2; text(act, x, cy, '#fff8e0', f, 'left'); text(right, x + all, cy, '#fff8e0', f, 'right'); if (ic) coin(x + all, cy, f); }
    else textIn(B.w - 14, act, c, cy, '#fff8e0', 11); }
}
function panelMenu(m, spec, now) {
  const LX = PM.lx, rows = spec.rows, n = rows.length, act = pmActOf(spec), B = (spec.buttons || []).filter(b => b.x > -900), line = (spec.frame && spec.frame.top) || '#c9a85a';
  zOpen(); PM.of = m; PM.act = n ? act : '';
  const T = String(spec.title), gs = spec.gold != null ? `${fmtN(spec.gold)} G` : '', ts = fitSize(T, 400 - (gs ? 0 : 0), 19, 10); goldTitle(T, LX + 4 + textW(T, ts) / 2, PM.y + 18, ts, now);
  ctx.fillStyle = line; ctx.globalAlpha *= 0.8; ctx.fillRect(LX, PM.y + 34, PM.lw, 1); ctx.globalAlpha /= 0.8;
  text('✕', pmClose.x + 10, pmClose.y + 10.5, hovered(pmClose.x, pmClose.y, pmClose.w, pmClose.h) ? '#ffffff' : '#ffe9a8', 12);
  if (gs) { text(gs, PM.x + PM.purse, PM.y + 18, '#ffd86a', 10, 'right'); iconCentered('items', homeIcon(21), PM.x + PM.purse - 10 - textW(gs, 10), PM.y + 18, 14); }
  PM.tabs = [];
  if (spec.tabs) { let f = 10, gap = 22; const all = () => spec.tabs.reduce((s, t) => s + textW(t, f), 0) + gap * (spec.tabs.length - 1); while (all() > PM.lw - 8 && (f > 7.5 || gap > 9)) { if (gap > 9) gap -= 2; else f -= 0.5; }
    let x = LX + 4; const y = PM.y + 50; spec.tabs.forEach((t, i) => { const w = textW(t, f), on = i === m.tab, R = { x: x - gap / 2, y: y - 10, w: w + gap, h: 21 }; PM.tabs.push(R); text(t, x, y, on ? '#ffd86a' : hovered(R.x, R.y, R.w, R.h) ? '#ffffff' : '#c8b898', f, 'left'); if (on) { ctx.fillStyle = '#ffd86a'; ctx.fillRect(x, y + 8, w, 1.6); } x += w + gap; }); }
  const y0 = pmRowY(0, spec.tabs), top = clamp(m.scroll || 0, 0, Math.max(0, n - 1)), listH = PM.rows * PM.rowH;
  if (!n) { const L = wrap(spec.empty || 'Nothing here.', PM.lw - 30, 11); L.forEach((l, i) => text(l, LX + 12, y0 + 22 + i * 17, '#e0d4bc', 11, 'left')); }
  const TH = typeof TOUCH !== 'undefined' ? TOUCH : {}; TH.plain = true;   // (a row's words name no keys: 'A gift: …' got a key's outline on a phone, touch.js)
  try { for (let k = 0; k < PM.rows; k++) {
    const i = top + k, r = rows[i]; if (!r) break; const y = y0 + k * PM.rowH, sel = i === m.cur, h = PM.rowH - 3, iy = y + h / 2;
    if (sel) { const g = ctx.createLinearGradient(LX, 0, LX + PM.lw, 0); g.addColorStop(0, 'rgba(255,206,100,0.36)'); g.addColorStop(1, 'rgba(255,206,100,0.05)'); ctx.fillStyle = g; ctx.fillRect(LX, y, PM.lw, h); ctx.fillStyle = '#ffd86a'; ctx.fillRect(LX, y, 3, h); }
    else if (hovered(LX, y, PM.lw, h)) { ctx.fillStyle = 'rgba(255,214,120,0.08)'; ctx.fillRect(LX, y, PM.lw, h); }
    ctx.save(); if (r.dim) ctx.globalAlpha = 0.62;
    const art = pmArt(r, LX + 22, iy, 1.35, now), tx = LX + (art ? 42 : 13), rw = r.right ? Math.min(130, textW(r.right, 10)) + (r.coin != null ? 16 : 0) + 16 : 10, rm = PM.lw - (tx - LX) - rw, f = fitSize(r.name, rm, 10.5, 8.5);
    text(pmCut(r.name, rm, f), tx, iy + 0.5, r.col || (sel ? '#ffffff' : '#f4e8cc'), f, 'left');
    if (r.right) textIn(130, r.right, pmRight(), iy + 0.5, r.rightCol || '#ffd86a', 10, 'right'); if (r.right && r.coin != null) iconCentered('items', r.coin, pmRight() - 10 - Math.min(130, textW(r.right, 10)), iy, 13);   // (coin: what it is paid in)
    ctx.restore();
  }
  if (n) {
    if (n > PM.rows) { const sx = LX + PM.lw + 4, h = Math.max(14, listH * PM.rows / n), y = y0 + (listH - h) * Math.min(1, top / Math.max(1, n - PM.rows)); ctx.fillStyle = 'rgba(255,230,170,0.12)'; ctx.fillRect(sx, y0, 2, listH); ctx.fillStyle = '#d9b25a'; ctx.fillRect(sx, y, 2, h); }
    pmSide(rows[m.cur], act, now, n > PM.rows ? `${(m.cur || 0) + 1} of ${n}` : '');
  } } finally { TH.plain = false; }
  B.forEach(pmBtn);
  // what else there is to say: under the list, at the left
  if (spec.info) {
    const ya = y0 + Math.min(PM.rows, Math.max(n, 3)) * PM.rowH + 7, yb = B.length ? Math.min(...B.map(b => b.y)) - 3 : PM.y + PM.h + 2; let sz = 9, L, lh;
    for (; ; sz -= 0.5) { L = wrap(spec.info, PM.lw - 12, sz); lh = sz + 3.2 + bigG() * 2; if (L.length * lh <= yb - ya || sz <= 7) break; }
    L.slice(0, Math.max(1, Math.floor((yb - ya) / lh))).forEach((l, i) => text(l, LX + 6, ya + lh / 2 + i * lh, '#cfc0a0', sz, 'left'));
  }
  const keys = spec.keys == null ? '↑↓ choose · Enter select · Esc close' : spec.keys; if (!(TH.on && keys.includes(': '))) text(keys, VW / 2, PM.y + PM.h + 14, '#cfc0a0', 7.5);   // (a phone lifts such a line, touch.js: the ✕, a tap and its round buttons do the same)
}
// common list navigation (keys + mouse wheel-free scrolling + clicks). Returns { ok, clickedRow }
function panelNav(m, n, tabs) {
  const k = navInput();
  if (tabs) { if (k.l || hit('KeyQ')) { m.tab = (m.tab + tabs - 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; } if (k.r || hit('KeyE')) { m.tab = (m.tab + 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; }
    for (let i = 0; i < tabs; i++) if (PM.of === m && PM.tabs[i] && btnHit(PM.tabs[i])) { m.tab = i; m.cur = 0; m.scroll = 0; m.confirm = null; } }
  if (k.u) { m.cur = Math.max(0, m.cur - 1); m.confirm = null; }
  if (k.d) { m.cur = Math.min(Math.max(0, n - 1), m.cur + 1); m.confirm = null; }
  m.cur = clamp(m.cur, 0, Math.max(0, n - 1));
  m.scroll = clamp(m.scroll || 0, Math.max(0, m.cur - PM.rows + 1), m.cur);
  const y0 = pmRowY(0, tabs);
  let row = -1;
  for (let k2 = 0; k2 < PM.rows; k2++) if (clicked(PM.lx, y0 + k2 * PM.rowH, PM.lw, PM.rowH - 3)) row = m.scroll + k2;
  let ok = k.ok;
  if (row >= 0 && row < n) { if (row === m.cur) ok = true; m.cur = row; }
  if (PM.of === m && PM.act && n && btnHit(pmActB)) { mouse.click = false; ok = true; }   // (the gold button is Enter)
  const shut = clicked(pmClose.x, pmClose.y, pmClose.w, pmClose.h); if (shut) mouse.click = false;
  return { ok: ok && !shut, back: k.back || shut };
}
const btnHit = b => clicked(b.x, b.y, b.w, b.h);

// ---------------------------------------------------------------- storage chest
function storageMenu() { return { type: 'storage', tab: 0, cur: 0, scroll: 0, confirm: null }; }
const STORE_TABS = ['CARDS', 'GEAR'];
// J5: q filters by name (cardsearch.js findMatch: any part of the name, any case)
function storageRows(pr, tab, q) {
  const S = pr.storage || { cards: [], gear: [] };
  if (q && typeof findMatch === 'function') return storageRows(pr, tab).filter(r => findMatch(r.name, q));
  if (tab === 0) return S.cards.slice().sort((a, b) => b.tier - a.tier).map(c => ({ ref: c, card: c, name: `${cardName(c)}`, sub: `${rankLabel(c)} card${c.fusion ? ' · fusion' : ''}`, right: `${sellCard(c)} G`, col: rankColor(c.tier) }));
  return S.gear.slice().sort((a, b) => b.tier - a.tier || gearScore(b) - gearScore(a)).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `${SLOT_LABEL[g.slot]} · ${gearLines(g).slice(0, 2).join(' · ')}${isUpgrade(pr, g) ? ' · ▲ upgrade' : ''}`, right: `${sellGear(g)} G`, col: rankColor(g.tier) }));
}
const SB = { take: { x: -999, y: 0, w: 0, h: 0 }, sell: { x: PM.bx, y: PM.by, w: 90, h: 18, label: 'SELL (X)' }, all: { x: PM.bx + 98, y: PM.by, w: 130, h: 18, label: 'SELL ALL', col: '#ff9a7a' } };
function updateStorage(game, m) {
  const pr = game.profile; pr.storage = pr.storage || { cards: [], gear: [] };
  // J5: the FIND bar (cardsearch.js): a click or / starts it; while typing, the letters go to it, not to the keys below
  if (typeof findTyping === 'function') {
    if (findBarClick(m, m.findRect)) return;
    if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
    if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }
    findTyping(m);
  }
  // (2026-11-30: Storage holds 3,000 cards now) Page Up / Page Down move a whole page, Home / End to the first and last row
  { const n0 = storageRows(pr, m.tab, m.findQ).length;
    if (hit('PageDown')) m.cur = Math.min(Math.max(0, n0 - 1), (m.cur || 0) + PM.rows); if (hit('PageUp')) m.cur = Math.max(0, (m.cur || 0) - PM.rows);
    if (hit('Home')) m.cur = 0; if (hit('End')) m.cur = Math.max(0, n0 - 1); }
  const rows = storageRows(pr, m.tab, m.findQ), nav = panelNav(m, rows.length, 2), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const list = m.tab === 0 ? pr.storage.cards : pr.storage.gear;
  const remove = it => { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); };
  if ((nav.ok || btnHit(SB.take)) && r) {
    if (m.tab === 0) {
      if (pr.deck.length >= deckMax(pr)) { game.toast(`Deck is full (${deckMax(pr)}) — free a slot first`, '#ff8a8a'); return; }
      remove(r.ref); pr.cards.push(r.ref); pr.deck.push(r.ref.uid); game.toast(`${cardName(r.ref)} added to your deck`, '#8fffd0');
    } else {
      const g = r.ref;
      if (g.slot === 'weapon' && g.cls !== pr.cls) { game.toast('That weapon is for another class', '#ff8a8a'); return; }
      remove(g); pr.gear.push(g); pr.eq[g.slot] = g.uid; game.toast(`Equipped ${g.name}`, '#8fffd0');
    }
    game.save(); game.refreshPlayer();
  }
  const locked = it => ((m.tab === 0 ? pr.deckLock : pr.gearLock) || []).includes(it.uid);   // (locks: invextras.js; locked items are never sold)
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r && locked(r.ref)) { game.toast(`${r.name} is locked: take it out and press L in your inventory to unlock it`, '#ffd27a'); return; }
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r) {
    const v = m.tab === 0 ? sellCard(r.ref) : sellGear(r.ref);
    const sell = () => { if (!list.includes(r.ref)) return; remove(r.ref); pr.gold = (pr.gold || 0) + v; game.toast(`Sold ${r.name} for ${v} G`, '#ffd23f'); game.save(); };
    // J3: a stored card of rank A and up asks once, in a clear panel (confirmask.js); everything else sells at once, as before
    if (m.tab === 0 && typeof zAskRare === 'function' && zAskRare(r.ref)) zAsk({ title: 'SELL THIS CARD?', name: `${r.name} (rank ${RANKS[r.ref.tier]})`, lines: [`It is sold for ${v} G and leaves your Storage.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: sell });
    else sell();
  }
  if (btnHit(SB.all)) {
    if (!rows.length) return;
    const sold = rows.filter(x => !locked(x.ref)), v = sold.reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
    // (J5: with a search on, SELL ALL sells only the rows shown, so exactly those leave)
    const go = () => {
      const out = new Set(sold.map(x => x.ref));
      if (m.tab === 0) pr.storage.cards = pr.storage.cards.filter(c => !out.has(c)); else pr.storage.gear = pr.storage.gear.filter(g => !out.has(g));
      pr.gold = (pr.gold || 0) + v; m.confirm = null; m.cur = 0;
      game.toast(`Sold ${sold.length} ${STORE_TABS[m.tab].toLowerCase()} for ${v} G${sold.length < rows.length ? ` (${rows.length - sold.length} locked kept)` : ''}`, '#ffd23f'); game.save();
    };
    // J3: when cards of rank A and up are among them, one clear panel names them (confirmask.js) instead of the second click
    const rare = m.tab === 0 && typeof zAskRare === 'function' ? sold.filter(x => zAskRare(x.ref)) : [];
    if (rare.length) {
      const names = rare.slice(0, 2).map(x => `${x.name} (${RANKS[x.ref.tier]})`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
      m.confirm = null; zAsk({ title: 'SELL ALL OF THESE?', name: `${sold.length} card${sold.length > 1 ? 's' : ''} for ${v} G`, lines: [`Rank A and up among them: ${names}.`, 'This cannot be undone.'], yes: 'SELL ALL', no: 'KEEP', onYes: go });
      return;
    }
    if (m.confirm !== 'all') { m.confirm = 'all'; return; }
    go();
  }
}
function drawStorage(game, m, now) {
  const pr = game.profile, rows = storageRows(pr, m.tab, m.findQ), lk = (m.tab === 0 ? pr.deckLock : pr.gearLock) || [], total = rows.filter(x => !lk.includes(x.ref.uid)).reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
  const all = { ...SB.all, label: m.confirm === 'all' ? `CLICK AGAIN: +${total} G` : 'SELL ALL' };
  panelMenu(m, { title: 'STORAGE', gold: pr.gold || 0, tabs: STORE_TABS.map((t, i) => `${t} (${(i ? (pr.storage || {}).gear : (pr.storage || {}).cards || []).length || 0})`), rows,
    empty: m.findQ ? `No names here have "${m.findQ}" in them.` : m.tab === 0 ? `Cards past your bag's ${CARD_BAG_MAX} wait here (up to ${HOME_STORE_CAP}).` : 'Nothing stored here.',
    act: m.tab === 0 ? 'ADD TO DECK' : 'EQUIP', buttons: rows.length ? [SB.sell, all] : [],
    keys: m.findOn ? 'Type a name · Backspace: undo a letter · Enter: done · Esc: clear' : '←→ tab · ↑↓ choose · PgUp/PgDn page · Enter take · X sell one · / find · P auto-sell · Esc close' }, now);
  // J5: the FIND chip, right of the tabs (a bar once a search is on)
  if (typeof findBar === 'function') m.findRect = findBar(m, PM.lx + 196, PM.y + 41, PM.lw - 196, 16, now, { count: m.findQ || m.findOn ? rows.length : null, chipW: 34 });
}

// ---------------------------------------------------------------- relic pedestals
function pedestalMenu(i) { return { type: 'pedestal', ped: i, cur: 0, scroll: 0 }; }
function pedestalRows(pr, m) {
  const placed = new Set((pr.pedestals || []).filter(Boolean)), cur = (pr.pedestals || [])[m.ped];
  const rows = [];
  if (cur) rows.push({ remove: true, icon: homeIcon(22), name: 'Take the relic down', sub: 'it goes back to your collection', col: '#ff9a7a' });
  for (const r of (pr.relics || []).slice().sort((a, b) => b.val * (b.tier + 1) - a.val * (a.tier + 1)))
    rows.push({ ref: r, icon: r.icon, name: r.name, sub: relicLine(r) + (placed.has(r.uid) ? (r.uid === cur ? ' · on this pedestal' : ' · on another pedestal') : ''), col: rankColor(r.tier), dim: placed.has(r.uid) && r.uid !== cur });
  return rows;
}
function updatePedestal(game, m) {
  const pr = game.profile; pr.pedestals = pr.pedestals || Array(PEDESTALS).fill(null);
  const rows = pedestalRows(pr, m), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (hit('ArrowLeft', 'KeyA')) m.ped = (m.ped + PEDESTALS - 1) % PEDESTALS;
  if (hit('ArrowRight', 'KeyD')) m.ped = (m.ped + 1) % PEDESTALS;
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (r.remove) pr.pedestals[m.ped] = null;
  else { const j = pr.pedestals.indexOf(r.ref.uid); if (j >= 0) pr.pedestals[j] = null; pr.pedestals[m.ped] = r.ref.uid; game.toast(`${r.ref.name} set — ${RELIC_TYPES[r.ref.type].fmt(r.ref.val)} permanently`, '#ffd23f'); }
  game.save(); game.refreshPlayer();
}
function drawPedestal(game, m, now) {
  const pr = game.profile, bonus = relicStats(pr);
  const sum = Object.keys(bonus).map(k => RELIC_TYPES[k].fmt(bonus[k])).join(' · ') || 'no relics placed yet';
  panelMenu(m, { title: `RELIC PEDESTAL ${m.ped + 1} / ${PEDESTALS}`, rows: pedestalRows(pr, m), empty: 'No relics yet — every boss drops one (Guardians and black-hole bosses always).',
    info: `Permanent bonus: ${sum}`, keys: '←→ pedestal · ↑↓ choose · Enter place · Esc close' }, now);
}

// ---------------------------------------------------------------- kitchen
const RECIPES = [
  { out: 'bread', n: 1, need: { wheat: 3 } },
  { out: 'bread', n: 2, need: { flour: 1 } },   // (2026-12-20, farm idea 30: the Water Mill's flour)
  { out: 'roast', n: 1, need: { meat: 2 } },
  { out: 'stew', n: 1, need: { carrot: 1, tomato: 1, meat: 1 } },
  { out: 'salad', n: 1, need: { carrot: 1, tomato: 1, berry: 1 } },
  { out: 'tart', n: 1, need: { berry: 3, wheat: 1 } },
  { out: 'burger', n: 1, need: { meat: 1, wheat: 2, tomato: 1 } },
  { out: 'pie', n: 1, need: { pumpkin: 1, wheat: 2, berry: 1 } },
  { out: 'leafsalad', n: 1, need: { lettuce: 2, tomato: 1 } },
  { out: 'orchardbowl', n: 1, need: { nectarine: 2, berry: 2 } },
  { out: 'moonbroth', n: 1, need: { moonflower: 1, berry: 2, wheat: 1 } },
  { out: 'dragonfeast', n: 1, need: { dragonfruit: 1, pumpkin: 2, meat: 2 } },
];
function kitchenMenu() { return { type: 'kitchen', cur: 0, scroll: 0 }; }
// ---------------------------------------------------------------- the campfire by the farm
// Put farm food in, get campfire food out: each dish roasts crops into a snack with a stronger, longer buff.
const CAMPFIRE_RECIPES = [
  { out: 'firecarrot', n: 1, need: { carrot: 3 } },
  { out: 'chartomato', n: 1, need: { tomato: 2 } },
  { out: 'toastberry', n: 1, need: { berry: 3 } },
  { out: 'emberpump', n: 1, need: { pumpkin: 1 } },
  { out: 'flatbread', n: 1, need: { wheat: 2 } },
  { out: 'skewer', n: 1, need: { meat: 1, tomato: 1 } },
  { out: 'smokedmeat', n: 1, need: { meat: 3 } },
  { out: 'friedegg', n: 1, need: { egg: 2 } },
  { out: 'eggtoast', n: 1, need: { egg: 1, wheat: 1 } },
  { out: 'warmmilk', n: 1, need: { milk: 1 } },
  { out: 'cheesetoast', n: 1, need: { cheese: 1, wheat: 2 } },
  { out: 'trailstew', n: 1, need: { meat: 1, carrot: 1 } },
  { out: 'pumpsoup', n: 1, need: { pumpkin: 1, milk: 1 } },
  { out: 'compote', n: 1, need: { berry: 2, milk: 1 } },
  { out: 'grillnect', n: 1, need: { nectarine: 2 } },
  { out: 'lettucewrap', n: 1, need: { lettuce: 2, meat: 1 } },
  { out: 'truffletoast', n: 1, need: { truffle: 1, wheat: 1 } },
  { out: 'carrotcake', n: 1, need: { carrot: 2, egg: 1, wheat: 1 } },
  { out: 'moontea', n: 1, need: { moonflower: 1, milk: 1 } },
  { out: 'grilledfish', n: 1, need: { fish: 1 } },
  { out: 'fishskewer', n: 1, need: { fish: 1, tomato: 1 } },
  { out: 'smokedfish', n: 1, need: { fish: 3 } },
  { out: 'fishstew', n: 1, need: { fish: 2, milk: 1 } },
  { out: 'fishpie', n: 1, need: { fish: 1, wheat: 2, egg: 1 } },
  { out: 'prizefillet', n: 1, need: { prizefish: 1 } },
  { out: 'seafeast', n: 1, need: { prizefish: 1, pumpkin: 1, milk: 1 } },
];
// (2026-12-19, tester: "cooking outdoors") the campfire has two tabs: SNACKS (its own roasts, below) and MEALS (the kitchen's
// RECIPES, cooked with the kitchen's own step, cookMeal: the same ingredients, dish and chef's stars as the stove indoors).
// Q / E, ← / →, or a click or tap on a tab switches.
const CAMP_TABS = ['SNACKS', 'MEALS'];
function campfireMenu() { return { type: 'campfire', tab: 0, cur: 0, scroll: 0 }; }
const campList = m => m.tab ? RECIPES : CAMPFIRE_RECIPES;
// sparks fly up from the fire you are cooking at
function campSparks(game) {
  const w = game.world, c = (w && nearCamp(w, 'fire')) || spotAt(VILLAGE.campfire); if (w) for (let k = 0; k < 8; k++) w.particles.push({ x: c.x + rand(-4, 4), y: c.y - 6, vx: rand(-20, 20), vy: rand(-60, -30), t: 0, life: rand(400, 700), col: k % 2 ? '#ffd27a' : '#ff7a2a' });
}
function updateCampfire(game, m) {
  m.tab = m.tab || 0;
  const pr = game.profile, nav = panelNav(m, campList(m).length, CAMP_TABS.length), R = campList(m)[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !R) return;
  if (m.tab) { if (cookMeal(game, R, ' over the campfire')) campSparks(game); return; }
  if (!canCook(pr, R)) { game.toast('Not enough food for that', '#ff8a8a'); return; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); secondDish(game, R); game.save();
  game.toast(`Roasted ${ITEMS[R.out].name} over the fire!`, '#ffb060');
  campSparks(game);
}
function drawCampfireMenu(game, m, now) {
  const pr = game.profile, meals = !!m.tab;
  const rows = meals ? kitchenRows(pr) : CAMPFIRE_RECIPES.map(R => { const F = MEAL_FX[R.out], ok = canCook(pr, R);
    return { icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})${newDish(pr, R)}`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · ') + (F ? `  →  ${mealText(F)}` : ''),
      right: ok ? 'ROAST' : '—', rightCol: ok ? '#ffb060' : '#9a917c', dim: !ok }; });
  const R = campList(m)[m.cur], F = R && MEAL_FX[R.out];
  const info = meals ? kitchenInfo(R) : R ? `+${ITEMS[R.out].hunger} hunger · SNACK${F ? ` · ${F.name} for ${Math.round(F.dur / 60000)} min` : ''}` : '';
  panelMenu(m, { title: 'CAMPFIRE', tabs: CAMP_TABS, rows, info, keys: `Q/E or ←→ ${meals ? 'SNACKS' : 'MEALS'} · ↑↓ choose · Enter ${meals ? 'cook' : 'roast'} · Esc close` }, now);
}
// the campfire itself, built from the game's own pieces so it matches the world: two bound logs (object 012) crossed, the game's
// little flame (object 020 frames 15-18) flickering on them, sparks and smoke rising, a warm glow.
// (Object 020's frames 0-14 are a skull brazier, not a campfire; the hand-painted assets/campfire.png didn't match the game's
// style either. The user called out both, 2026-11-06.)
const CAMPFIRE_ART = { log: '012', logScale: 0.7, logTilt: 0.42, flameBank: '020', flames: [15, 16, 17, 18], flameScale: 1.5, ms: 120 };
function drawCampfire({ x, y }, now) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, 34); gl.addColorStop(0, `rgba(255,170,70,${0.45 + 0.1 * Math.sin(now / 90)})`); gl.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y - 4, 34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y) + 3, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // crossed logs, then the flame on top
  const A = CAMPFIRE_ART, Fr = D.objects.frames, im = img(D.objects.img), L = Fr[D.objects.banks[A.log].f[0]];
  const R = Fr[D.objects.banks[A.flameBank].f[A.flames[Math.floor(now / A.ms) % A.flames.length]]];
  ctx.imageSmoothingEnabled = false;
  if (L && R && im && im.complete && im.naturalWidth) {
    const s = A.logScale;
    for (const a of [A.logTilt, -A.logTilt]) { ctx.save(); ctx.translate(Math.round(x), Math.round(y) - 1); ctx.rotate(a); ctx.drawImage(im, L[0], L[1], L[2], L[3], -L[2] * s / 2, -L[3] * s / 2, L[2] * s, L[3] * s); ctx.restore(); }
    const fs = A.flameScale; ctx.drawImage(im, R[0], R[1], R[2], R[3], Math.round(x - R[2] * fs / 2), Math.round(y - 2 - R[3] * fs), R[2] * fs, R[3] * fs);
  }
  for (let i = 0; i < 6; i++) { const k = (now / 900 + i / 6) % 1; ctx.globalAlpha = 1 - k;   // sparks rising
    ctx.fillStyle = i % 2 ? '#ffd27a' : '#ff8a3a'; ctx.fillRect(Math.round(x + Math.sin(now / 300 + i * 2) * 4 * (1 + k)), Math.round(y - 18 - k * 18), 1, 1); }
  for (let i = 0; i < 3; i++) { const k = (now / 2400 + i / 3) % 1; ctx.globalAlpha = 0.25 * (1 - k);   // a thin smoke
    ctx.fillStyle = '#c8c0b8'; const sz = Math.round(2 + k * 4); ctx.fillRect(Math.round(x + Math.sin(now / 800 + i) * 3 + k * 5), Math.round(y - 22 - k * 22), sz, sz); }
  ctx.globalAlpha = 1;
}
const canCook = (pr, R) => Object.entries(R.need).every(([id, n]) => itemCount(pr, id) >= n);
// (2026-12-19, tester: "cooking outdoors") ONE COOKING STEP for the kitchen stove and the campfire's MEALS tab (above): the same
// ingredients in, the same dish out, the same chef's stars, wherever it is cooked. where: '' at the stove, ' over the campfire'.
function cookMeal(game, R, where = '') {
  const pr = game.profile; if (!R) return false;
  if (!canCook(pr, R)) { game.toast('Missing ingredients', '#ff8a8a'); return false; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); secondDish(game, R); const first = !(pr.cooked = pr.cooked || {})[R.out]; pr.cooked[R.out] = 1; game.save();
  if (first) game.toast(`New in your cookbook: ${ITEMS[R.out].name} (${cookedN(pr)}/${cookAll()} found)`, '#ffe9a8');
  game.toast(`Cooked ${ITEMS[R.out].name}${where}!${CLASSES[pr.cls].chef ? ' ★★★★★' : ''}`, '#ffd27a');
  return true;
}
// the meal list and its info line, shared by the kitchen and the campfire's MEALS tab
// (2026-12-20, farm idea 34) THE COOKBOOK: a dish you have never cooked shows "✦ new" in the lists; the info line counts how many you have found
const cookAll = () => new Set([...RECIPES, ...CAMPFIRE_RECIPES].map(R => R.out)).size;
const cookedN = pr => Object.keys(pr.cooked || {}).filter(k => [...RECIPES, ...CAMPFIRE_RECIPES].some(R => R.out === k)).length;
const newDish = (pr, R) => !(pr.cooked || {})[R.out] ? '  ✦ new' : '';
const kitchenRows = pr => RECIPES.map(R => ({ icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})${newDish(pr, R)}`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · '), right: canCook(pr, R) ? 'COOK' : '—', rightCol: canCook(pr, R) ? '#8fffb0' : '#7a7468', dim: !canCook(pr, R) }));
const kitchenInfo = R => R ? `+${ITEMS[R.out].hunger} hunger · ${ITEMS[R.out].desc}${window.GAME && GAME.profile ? ` · Cookbook ${cookedN(GAME.profile)}/${cookAll()}` : ''}` : '';
function updateKitchen(game, m) {
  const nav = panelNav(m, RECIPES.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (nav.ok) cookMeal(game, RECIPES[m.cur]);
}
function drawKitchen(game, m, now) {
  panelMenu(m, { title: 'KITCHEN', rows: kitchenRows(game.profile), info: kitchenInfo(RECIPES[m.cur]), keys: '↑↓ choose · Enter cook · Esc close' }, now);
}

// ---------------------------------------------------------------- MY CHEST (the food store by the farm)
// Your bag on the left, My Chest on the right: ←/→ picks a side, ↑/↓ an item, Enter (or a click on the chosen row)
// moves one to the other side, X the whole stack. STORE ALL / TAKE ALL move every bit of food across. Seeds stay in
// the bag. The chest is pr.pantry.
// (2026-12-19, tester: "My Chest only shows the first rows, the cursor goes past them"): each side scrolls on its own (m.scr):
// it follows the cursor, the mouse wheel (or a finger dragged on a phone) scrolls the side under the pointer, PgUp / PgDn move a
// page, and when a side holds more than CH.rows kinds its foot shows "x–y of N" between ▲ / ▼ arrows (a click or tap turns a
// page). Under the lists the chosen item shows its icon, NAME and counts above its description.
function pantryMenu() { return { type: 'pantry', tab: 0, cur: 0, scroll: 0, scr: [0, 0] }; }
const isFood = id => ITEMS[id] && ITEMS[id].kind !== 'seed';
const pantryCount = pr => Object.values(pr.pantry || {}).reduce((s, n) => s + n, 0);
const bagFoodCount = pr => Object.keys(pr.items || {}).filter(isFood).reduce((s, id) => s + pr.items[id], 0);
function pantryRows(pr, side) {
  const src = side === 0 ? pr.items || {} : pr.pantry || {};
  return Object.keys(ITEMS).filter(id => isFood(id) && src[id] > 0).map(id => ({ id, n: src[id] }));
}
const CH = { x: PMB.x + 12, y: PMB.y + 34, colW: 192, gap: 12, rowH: 19, rows: 8, foot: 14 };
const chCol = side => CH.x + side * (CH.colW + CH.gap);
// a side's whole box (header, rows, foot), its ▲ / ▼ page arrows, and the info strip under both
const chBox = side => ({ x: chCol(side), y: CH.y - 2, w: CH.colW, h: 16 + CH.rows * CH.rowH + CH.foot });
const chArrow = (side, dn) => ({ x: chCol(side) + (dn ? CH.colW - 26 : 6), y: CH.y + 15 + CH.rows * CH.rowH, w: 20, h: 11 });
const CH_INFO = { x: PMB.x + 12, y: CH.y + 18 + CH.rows * CH.rowH + CH.foot, w: PMB.w - 24, h: 38 };
const PB = { one: { x: PMB.x + 12, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'MOVE 1 (Enter)' }, stack: { x: PMB.x + 110, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'MOVE STACK (X)' },
  all: { x: PMB.x + 216, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'STORE ALL ⇢', col: '#8fffb0' }, take: { x: PMB.x + 314, y: PMB.y + PMB.h - 30, w: 94, h: 18, label: '⇠ TAKE ALL', col: '#9fd8ff' } };
function pantryMove(pr, id, n, toChest) {
  pr.pantry = pr.pantry || {};
  const from = toChest ? pr.items : pr.pantry, k = Math.min(n, from[id] || 0); if (!k) return 0;
  if (toChest) { addItem(pr, id, -k); pr.pantry[id] = (pr.pantry[id] || 0) + k; }
  else { pr.pantry[id] -= k; if (pr.pantry[id] <= 0) delete pr.pantry[id]; addItem(pr, id, k); }
  return k;
}
// a side's scroll set to `to` (kept in range); on the chosen side the cursor is pulled into what shows
function pantryScroll(m, side, n, to) {
  m.scr[side] = clamp(to, 0, Math.max(0, n - CH.rows));
  if (side === m.tab && n) m.cur = clamp(m.cur, m.scr[side], Math.min(n - 1, m.scr[side] + CH.rows - 1));
}
function updatePantry(game, m) {
  const pr = game.profile, k = navInput();
  m.scr = m.scr || [0, 0];
  // (wheel turns from before the chest opened don't count)
  if (!m.wheelOn) { m.wheelOn = true; mouse.wheel = 0; }
  if (k.back) { game.closeMenu(); return; }
  const len = side => pantryRows(pr, side).length;
  // ←/→ picks a side; the cursor lands on a row that shows there
  if (k.l || k.r) { m.tab = k.l ? 0 : 1; const n = len(m.tab); m.cur = n ? clamp(m.cur, m.scr[m.tab], Math.min(n - 1, m.scr[m.tab] + CH.rows - 1)) : 0; }
  let clickMove = false;
  for (const side of [0, 1]) {
    const n = len(side);
    for (let i = 0; i < CH.rows; i++) {
      const at = m.scr[side] + i;
      if (at < n && clicked(chCol(side), CH.y + 14 + i * CH.rowH, CH.colW, CH.rowH - 2)) { clickMove = m.tab === side && m.cur === at; m.tab = side; m.cur = at; }
    }
    if (n > CH.rows) for (const dn of [0, 1]) { const A = chArrow(side, dn); if (clicked(A.x, A.y, A.w, A.h)) pantryScroll(m, side, n, m.scr[side] + (dn ? CH.rows : -CH.rows)); }
  }
  // the wheel (and a finger dragged on a phone: touch.js) scrolls the side under the pointer, else the chosen side
  if (mouse.wheel) {
    let side = m.tab; for (const s of [0, 1]) { const B = chBox(s); if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) side = s; }
    pantryScroll(m, side, len(side), m.scr[side] + Math.sign(mouse.wheel)); mouse.wheel = 0;
  }
  let rows = pantryRows(pr, m.tab);
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(Math.max(0, rows.length - 1), m.cur + 1);
  if (hit('PageDown')) m.cur = Math.min(Math.max(0, rows.length - 1), m.cur + CH.rows); if (hit('PageUp')) m.cur = Math.max(0, m.cur - CH.rows);
  if (hit('Home')) m.cur = 0; if (hit('End')) m.cur = Math.max(0, rows.length - 1);
  m.cur = clamp(m.cur, 0, Math.max(0, rows.length - 1));
  // the chosen side follows its cursor
  m.scr[m.tab] = clamp(m.scr[m.tab], Math.max(0, m.cur - CH.rows + 1), m.cur);
  const r = rows[m.cur], toChest = m.tab === 0, stack = hit('KeyX') || btnHit(PB.stack);
  if (r && (k.ok || clickMove || btnHit(PB.one) || stack)) {
    const n = pantryMove(pr, r.id, stack ? Infinity : 1, toChest);
    game.toast(`${n} × ${ITEMS[r.id].name} → ${toChest ? 'My Chest' : 'your bag'}`, '#ffe9a8'); game.save();
    m.cur = Math.min(m.cur, Math.max(0, pantryRows(pr, m.tab).length - 1));
  }
  // (2026-12-20, farm idea 33) C: store only the raw crops (cooked meals and snacks stay in your bag to eat)
  if (hit('KeyC')) { let n = 0; for (const id of Object.keys(pr.items || {}).filter(id => ITEMS[id] && ITEMS[id].kind === 'crop')) n += pantryMove(pr, id, Infinity, true);
    game.toast(n ? `Stored ${n} crops in My Chest · your meals stay in the bag` : 'No crops in your bag', '#ffe9a8'); if (n) game.save(); }
  for (const [B, intoChest] of [[PB.all, true], [PB.take, false]]) if (btnHit(B)) {
    const src = intoChest ? pr.items || {} : pr.pantry || {}; let n = 0;
    for (const id of Object.keys(src).filter(isFood)) n += pantryMove(pr, id, Infinity, intoChest);
    game.toast(n ? `Moved ${n} food ${intoChest ? 'into My Chest' : 'into your bag'}` : intoChest ? 'No food in your bag' : 'My Chest is empty', '#ffe9a8'); if (n) game.save();
  }
  // (a list that shrank keeps its scroll in range)
  for (const side of [0, 1]) m.scr[side] = clamp(m.scr[side], 0, Math.max(0, len(side) - CH.rows));
}
function drawPantry(game, m, now) {
  const pr = game.profile, scr = m.scr || [0, 0];
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PMB.x, PMB.y, PMB.w, PMB.h);
  goldText('MY CHEST', VW / 2, PMB.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  for (const side of [0, 1]) {
    const x = chCol(side), rows = pantryRows(pr, side), on = m.tab === side, Bx = chBox(side), top = Math.min(scr[side] || 0, Math.max(0, rows.length - CH.rows));
    ctx.fillStyle = on ? 'rgba(255,215,120,0.12)' : 'rgba(0,0,0,0.25)'; rrect(ctx, Bx.x, Bx.y, Bx.w, Bx.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.8; rrect(ctx, Bx.x + 0.5, Bx.y + 0.5, Bx.w - 1, Bx.h - 1, 5); ctx.stroke();
    text(side ? `MY CHEST  (${pantryCount(pr)})` : `BAG  (${bagFoodCount(pr)})`, x + CH.colW / 2, CH.y + 6, on ? '#ffe9a8' : '#c9c1a8', 7.5);
    if (!rows.length) text(side ? 'Empty — store food here' : 'No food in your bag', x + CH.colW / 2, CH.y + 60, '#b8ae96', 7);
    rows.slice(top, top + CH.rows).forEach((r, k) => {
      const i = top + k, y = CH.y + 14 + k * CH.rowH, sel = on && i === m.cur;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.22)' : k % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.22)'; rrect(ctx, x + 3, y, CH.colW - 6, CH.rowH - 2, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, x + 3.5, y + 0.5, CH.colW - 7, CH.rowH - 3, 4); ctx.stroke(); }
      iconCentered('items', itemIcon(r.id), x + 14, y + CH.rowH / 2 - 1, 14);
      text(ITEMS[r.id].name, x + 25, y + CH.rowH / 2 - 0.5, '#f4ecd8', 7, 'left');
      text(`×${r.n}`, x + CH.colW - 10, y + CH.rowH / 2 - 0.5, '#ffd23f', 7, 'right');
      if (sel) text(side ? '⇠' : '⇢', side ? x - 6 : x + CH.colW + 6, y + CH.rowH / 2 - 0.5, `rgba(255,233,168,${0.6 + 0.4 * Math.sin(now / 200)})`, 9);
    });
    // the foot: "x–y of N" between the page arrows, when there is more than one page
    if (rows.length > CH.rows) {
      const fy = CH.y + 14 + CH.rows * CH.rowH + 6.5;
      text(`${top + 1}–${Math.min(rows.length, top + CH.rows)} of ${rows.length}`, x + CH.colW / 2, fy, '#e0d6bc', 7);
      for (const dn of [0, 1]) {
        const A = chArrow(side, dn), can = dn ? top + CH.rows < rows.length : top > 0, hov = mouse.x >= A.x && mouse.x < A.x + A.w && mouse.y >= A.y && mouse.y < A.y + A.h;
        ctx.fillStyle = can ? (hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)') : 'rgba(0,0,0,0.3)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill();
        ctx.strokeStyle = can ? '#c89a4a' : 'rgba(201,168,90,0.3)'; ctx.lineWidth = 0.7; rrect(ctx, A.x + 0.4, A.y + 0.4, A.w - 0.8, A.h - 0.8, 3); ctx.stroke();
        text(dn ? '▼' : '▲', A.x + A.w / 2, A.y + A.h / 2 + 0.3, can ? '#ffe9a8' : '#7a7060', 7);
      }
    }
  }
  // what the chosen item is: its icon, NAME and counts, then its description
  const r = pantryRows(pr, m.tab)[m.cur], I = CH_INFO;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, I.x, I.y, I.w, I.h, 5); ctx.fill();
  if (r) {
    const it = ITEMS[r.id], bag = itemCount(pr, r.id), chest = (pr.pantry || {})[r.id] || 0;
    iconCentered('items', itemIcon(r.id), I.x + 16, I.y + I.h / 2, 20);
    text(it.name.toUpperCase(), I.x + 32, I.y + 8, '#ffe9a8', 8.5, 'left');
    text(`Bag ×${bag} · My Chest ×${chest}${it.hunger ? ` · +${it.hunger} hunger` : ''}`, I.x + I.w - 8, I.y + 8 - bigG() * 1.4, '#ffd23f', 7, 'right');
    wrap(it.desc || '', I.w - 44, 7).slice(0, 2).forEach((ln, i) => text(ln, I.x + 32, I.y + 19 - bigG() + i * (10 + bigG() * 1.4), '#e0dae8', 7, 'left'));
  } else text(m.tab ? 'My Chest is empty' : 'No food in your bag', VW / 2, I.y + I.h / 2, '#b8ae96', 7);
  for (const B of [PB.one, PB.stack, PB.all, PB.take]) {
    const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 5); ctx.stroke();
    text(B.label, B.x + B.w / 2, B.y + B.h / 2 + 0.5, B.col || '#f4ecd8', 7);
  }
  text('←→ bag / chest · ↑↓ choose · Enter move one · X the stack · C store crops only · Esc close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7);
}

// ---------------------------------------------------------------- planting
function plantMenu(i) { return { type: 'plant', plot: i, cur: 0, scroll: 0 }; }
const seedIds = pr => Object.keys(ITEMS).filter(id => ITEMS[id].kind === 'seed' && itemCount(pr, id) > 0);
const ROWSEED_B = { x: PM.bx, y: PM.by, w: PM.lw, h: 18 };   // (the seed list's line for the row's own Auto Seed seed)
function updatePlant(game, m) {
  // (2026-12-19, tester) DIG UP: this menu only carries the YES / NO ask (confirmask.js); when it is answered the menu closes
  if (m.dig) {
    if (!m.asked) { m.asked = true; digAsk(game, m); return; }
    if (!(typeof zAskUpdate === 'function' && zAskUpdate(game)) && game.menu === m) game.closeMenu();
    return;
  }
  const pr = game.profile, list = seedIds(pr), nav = panelNav(m, list.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (hit('KeyR') && list[m.cur]) { plantRow(game, m.plot, list[m.cur]); return; }   // R: the whole row
  // (2026-12-30, a player: the whole row turned into the last seed. This was on S, which also moves DOWN the list, so walking the list with
  // W and S set the row's seed unseen. Now T, or a tap on its own line)
  if (list[m.cur] && farmer(pr).sk.seed && (hit('KeyT') || clicked(ROWSEED_B.x, ROWSEED_B.y, ROWSEED_B.w, ROWSEED_B.h))) { const Fm = farmer(pr), RS = Fm.rowSeed = Fm.rowSeed || {}, key = rowKey(m.plot), id = list[m.cur];
    if (RS[key] === id) { delete RS[key]; game.toast('Auto Seed for this row: the same crop goes back in', '#b8ff8a'); } else { RS[key] = id; game.toast(`Auto Seed for this row: ${ITEMS[id].name}`, '#b8ff8a'); }
    game.save(); return; }
  // (2026-12-20, farm bug check: fertilizer went into every planting with no say) G, or a tap on the line under the list, turns it
  // on or off; off keeps it in the bag (craft.js fertilize). Shown only while you have some, or while it is off.
  { const Fm = farmer(pr); if (fertShown(pr) && (hit('KeyG') || clicked(PM.lx, 156, PM.lw, PM.by - 160) && mouse.y > pmRowY(Math.min(PM.rows, Math.max(3, seedIds(pr).length))))) { Fm.fertOff = !Fm.fertOff; game.save(); game.toast(Fm.fertOff ? 'Fertilizer OFF: it stays in your bag' : 'Fertilizer ON: each planting uses one', '#b8ff8a'); return; } }
  if (!nav.ok || !list[m.cur]) return;
  const id = list[m.cur]; addItem(pr, id, -1);
  const fresh = farmOf(pr)[m.plot] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; game.closeMenu();
  if (fertilize(pr, fresh)) game.toast('Fertilizer worked into the soil: faster, and one more crop', '#b8ff8a');
  farmXp(game, 2); game.save();
  game.toast(`Planted ${ITEMS[ITEMS[id].crop].name} — now water it (Enter)`, '#8fffb0');
}
// PLANT THE ROW (R in the seed list): the chosen seed goes into this plot and every empty, tilled plot next to it in the same
// row of the same field, outwards both ways until a planted or rough plot, the row's end, or the seeds run out
function plantRow(game, i, id) {
  const pr = game.profile, farm = farmOf(pr), c = farmPlots()[i], plots = [i];
  for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) {
    const Q = farm[j], cj = farmPlots()[j];
    if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || !Q || !Q.tilled || Q.crop || plotLocked(pr, j) || !plotOpen(pr, j)) break;
    plots.push(j);
  }
  let n = 0, fert = 0;
  for (const j of plots) {
    if (itemCount(pr, id) <= 0) break;
    addItem(pr, id, -1); const fresh = farm[j] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; n++;
    if (fertilize(pr, fresh)) fert++;
    const cj = farmPlots()[j]; game.world.rings.push({ x: cj.x, y: cj.y, r: 12, t: -40 * n, col: '#8fffb0' });
  }
  if (game.menu && game.menu.type === 'plant') game.closeMenu();   // (only the seed list: a friend's planting must not shut the host's own menu)
  farmXp(game, 2 * n); game.save();
  game.toast(`Planted ${n} × ${ITEMS[ITEMS[id].crop].name}${fert ? ` (${fert} fertilized)` : ''} — now water ${n > 1 ? 'them' : 'it'} (Enter)`, '#8fffb0');
}
function drawPlant(game, m, now) {
  // (the dig-up ask draws itself over the world: confirmask.js)
  if (m.dig) return;
  const pr = game.profile;
  const fs = fertShown(pr), off = farmer(pr).fertOff, fn = typeof matHave === 'function' ? matHave(pr, MAT.fert) : 0;
  const rs = farmer(pr).sk.seed ? rowSeedOf(pr, m.plot) : null, at = seedIds(pr)[m.cur], nm = id => ITEMS[ITEMS[id].crop].name;
  const line = at && farmer(pr).sk.seed ? `Auto Seed for this row: ${rs ? nm(rs) : 'same crop again'} · T or tap: ${rs === at ? 'same crop again' : `always ${nm(at)}`}` : '';
  panelMenu(m, { title: `FARM PLOT ${m.plot + 1}${rs ? ` · AUTO SEED: ${ITEMS[ITEMS[rs].crop].name.toUpperCase()}` : ''}`, rows: seedIds(pr).map(id => ({ icon: itemIcon(id), name: ITEMS[id].name, sub: ITEMS[id].desc, right: `×${itemCount(pr, id)}` })),
    buttons: line ? [{ ...ROWSEED_B, label: line, col: rs ? '#b8ff8a' : '#ffe9a8' }] : [],
    info: fs ? `Fertilizer ${off ? 'OFF: it stays in your bag' : `ON: each planting uses one (${fn} left)`} · G or tap here to switch` : undefined,
    empty: 'No seeds — the Grocer in the village sells them.', keys: `↑↓ choose · Enter plant · R plant the row${farmer(pr).sk.seed ? ' · T row Auto Seed' : ''}${fs ? ' · G fertilizer' : ''} · Esc close` }, now);
}
const fertShown = pr => !!(farmer(pr).fertOff || (typeof matHave === 'function' && typeof MAT !== 'undefined' && matHave(pr, MAT.fert) > 0));

// ---------------------------------------------------------------- wardrobe: restyle the house
function wardrobeMenu() { return { type: 'wardrobe', cur: 0, scroll: 0 }; }
function wardrobeRows(pr) {
  const H = homeOf(pr);
  return [
    { k: 'layout', draw: HOUSE_ROW, name: `Style: ${(HOME_STYLES[H.layout] || HOME_STYLES[0]).name} (${(H.layout % HOME_LAYOUTS.length) + 1} of ${HOME_LAYOUTS.length})`, sub: '← → change the floor, walls and rug' },
    { k: 'tint', icon: ITEM2_BASE + 979, name: `Colours: ${HOME_TINTS[H.tint || 0].name}`, sub: '← → change the floor and wall colours' },
    { k: 'rest', icon: ITEM2_BASE + 1071, name: 'Rest in bed', sub: 'restore HP and MP and save the game' },
  ];
}
function updateWardrobe(game, m) {
  const pr = game.profile, H = homeOf(pr), rows = wardrobeRows(pr);
  const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0;
  const nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const restyle = () => { game.save(); const w = game.world; if (w && w.home) { const out = game.outside; game.world = out; game.outside = null; out.player = w.player; out.actors.push(...w.actors.filter(a => a === w.player || (a.ally && a.owner === w.player))); enterHome(game); game.menu = m; } };
  if (r.k === 'layout' && (lr || nav.ok)) { H.layout = (H.layout + (lr || 1) + HOME_LAYOUTS.length) % HOME_LAYOUTS.length; restyle(); }
  if (r.k === 'tint' && (lr || nav.ok)) { H.tint = ((H.tint || 0) + (lr || 1) + HOME_TINTS.length) % HOME_TINTS.length; restyle(); }
  if (r.k === 'rest' && nav.ok) { const p = game.world.player; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; const fed = healFeeds(game, 1); game.save(); game.toast(`Rested — HP and MP restored${fedNote(fed)}, game saved`, '#ffe9a8'); }
}
function drawWardrobe(game, m, now) { panelMenu(m, { title: 'WARDROBE', rows: wardrobeRows(game.profile), keys: '↑↓ choose · ←→ change · Enter select · Esc close' }, now); }

// ---------------------------------------------------------------- the Farm Board (farming stats)
// (the screen itself: farmboard.js)

;
// ==== js/cardstore.js ====
'use strict';
// THE CARD STORAGE SCREEN (2026-12-19, tester: "The card inventory feels too limiting with potentially over 1k cards... I want to
// move cards around my inventory and storage more fluidly and view a larger number of cards from storage on one screen, more
// similar to card collection."). The CARDS tab of the Storage chest (home.js storageMenu: type 'storage', tab 0; the chest at home
// and the co-op home chest) was a text list of 8 rows that could only take one card at a time, and only into a deck with room.
// It is now two grids side by side, BAG | STORAGE, in the collection's own card faces, the copies of a kind on one tile with a
// count (8 x 5 = 40 tiles a side).
//   Tab (or left / right past the edge) picks a side · arrows choose · Enter moves one copy across · Shift+Enter the whole stack
//   Space ticks a tile, T ticks every tile shown, M moves the ticked ones · X sells (twice; rank A and up asks in a panel)
//   O sorts (rank / name / newest) · / finds by name · G the GEAR tab (home.js, unchanged) · Esc closes
//   Mouse and touch: a click picks a tile, a second click on it moves one copy; the buttons do the rest; the wheel scrolls the
//   side under the pointer, and each side's bar can be dragged.
// Cards in use never leave the bag (the deck, the spell keys, the fusion, locked, socketed or held by anything else: bigsummon.js
// soulKeptUids); their tiles are marked. The bag holds CARD_BAG_MAX (core.js) and Storage HOME_STORE_CAP (main.js): a move stops
// at the limit and says so. Ki cards (ki.js isKi, the Dojo Master's gift) and level cards are never sold here.
// The inventory's CARDS tab sends a stack's spare copies here from anywhere (M, or "Send to Storage" on the card): cstSendStack.
const CST = {
  win: { x: 6, y: 3, w: 628, h: 338 },
  pan: [{ x: 16, y: 48, w: 300, h: 252 }, { x: 324, y: 48, w: 300, h: 252 }],
  cols: 8, rows: 5, cw: 35, ch: 46, tw: 31, th: 42, gx: 7, gy: 18,
  tabs: [{ x: 32, y: 10, w: 66, h: 14 }, { x: 102, y: 10, w: 58, h: 14 }],
  sort: { x: 18, y: 29, w: 92, h: 14 }, find: { x: 452, y: 29, w: 172, h: 14 },
  btnY: 316, btnH: 16, gap: 5,
  sorts: ['rank', 'name', 'newest first'],
  ok: '#8fffd0', warn: '#ffd27a', dim: '#c9c1a8',
  ver: 0, memo: new Map(), kept: null, keptPr: null, keptAt: 0, keptVer: -1,
};
const CST_WHY = { FUSION: 'your fusion card', SPELL: 'on a spell key', 'IN DECK': 'in your deck', LOCKED: 'locked', 'IN USE': 'in use' };
const cstState = m => m.cs || (m.cs = { side: 0, cur: [0, 0], scroll: [0, 0], tick: new Set(), tickSide: 0, q: '', pick: null, drag: -1, hov: null });
function cstStore(pr) { const S = pr.storage = pr.storage || { cards: [], gear: [] }; S.cards = S.cards || []; S.gear = S.gear || []; return S; }
const cstList = (pr, side) => (side ? cstStore(pr).cards : pr.cards);
const cstCap = side => (side ? HOME_STORE_CAP : CARD_BAG_MAX);
const cstSound = () => { try { if (typeof SFX !== 'undefined' && SFX.pin) SFX.pin(); } catch (e) {} };
// the stack key: the collection's own (inventory.js cardStacks), so a stack here is the same stack there
const cstKey = c => (c.fusion || c.hl ? c.uid : c.sp + ':' + c.tier + (c.aw ? ':a' + c.aw : '') + (c.eng ? ':e' + c.eng.id + c.eng.tier : '') + (c.skin || (c.skinOwn && c.skinOwn.length) ? ':s' + (c.skin || '') + (c.skinOwn || []).join('') : ''));
// the uids that must stay in the bag (worked out a few times a second, and again after every move)
function cstKept(pr) {
  const now = performance.now();
  if (!CST.kept || CST.keptPr !== pr || CST.keptVer !== CST.ver || now - CST.keptAt > 700) {
    const K = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set();
    for (const u of [...(pr.deck || []), ...(pr.spells || []), ...(pr.deckLock || []), pr.fusion]) if (u) K.add(u);
    CST.kept = K; CST.keptPr = pr; CST.keptVer = CST.ver; CST.keptAt = now;
  }
  return CST.kept;
}
function cstWhy(pr, c) {
  if (pr.fusion === c.uid) return 'FUSION';
  if ((pr.spells || []).includes(c.uid)) return 'SPELL';
  if ((pr.deck || []).includes(c.uid)) return 'IN DECK';
  if ((pr.deckLock || []).includes(c.uid)) return 'LOCKED';
  return 'IN USE';
}
// a side's stacks (q: the FIND words), sorted by pr.storeSort; st.free: the copies that may move (every copy in Storage)
function cstStacks(pr, side, q) {
  const list = cstList(pr, side), sort = (pr.storeSort | 0) % 3, K = side ? null : cstKept(pr);
  const id = side + '|' + (q || '') + '|' + sort, sig = [list, list.length, CST.ver, side ? 0 : CST.keptAt, (pr.deckLock || []).join('|')], old = CST.memo.get(id);
  if (old && old.pr === pr && old.sig.every((v, i) => v === sig[i])) return old.out;
  const map = new Map(), out = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; if (!c) continue;
    if (q && typeof findMatch === 'function' && !findMatch(cardName(c), q)) continue;
    const key = cstKey(c); let st = map.get(key);
    if (!st) { st = { key, cards: [], free: [], last: i }; map.set(key, st); out.push(st); }
    st.cards.push(c); st.last = i;
    if (!K || !K.has(c.uid)) st.free.push(c);
  }
  for (const st of out) { st.n = st.cards.length; st.c = (K && st.cards.find(c => K.has(c.uid))) || st.cards[0]; st.name = cardName(st.c); }
  const byRank = (a, b) => (b.c.fusion ? 1 : 0) - (a.c.fusion ? 1 : 0) || (b.c.tier | 0) - (a.c.tier | 0) || a.name.localeCompare(b.name);
  out.sort(sort === 1 ? (a, b) => a.name.localeCompare(b.name) || (b.c.tier | 0) - (a.c.tier | 0) : sort === 2 ? (a, b) => b.last - a.last : byRank);
  { const lk = pr.deckLock || []; if (lk.length) { const f = st => (st.cards.some(c => lk.includes(c.uid)) ? 0 : 1); out.sort((a, b) => f(a) - f(b)); } }   // (locked cards first)
  CST.memo.set(id, { pr, sig, out });
  if (CST.memo.size > 12) CST.memo.delete(CST.memo.keys().next().value);
  return out;
}
// why a card can't be sold here ('' when it can)
function cstNoSell(pr, c) {
  if (typeof isKi === 'function' && isKi(c)) return "The Dojo Master's gift can't be sold";
  if (c.hl) return 'A level card is sold for Souls from your inventory (X on the card)';
  if ((pr.deckLock || []).includes(c.uid)) return `${cardName(c)} is locked · L on the CARDS page of your inventory unlocks it`;
  return '';
}
// the ticked stacks (on S.tickSide, searched or not) and every copy in them that may move
function cstTicked(pr, S) {
  if (!S.tick.size) return { side: S.tickSide, stacks: [], cards: [] };
  const stacks = cstStacks(pr, S.tickSide, '').filter(st => S.tick.has(st.key));
  return { side: S.tickSide, stacks, cards: stacks.flatMap(st => st.free) };
}
// move these cards (all on `side`) across, as many as there is room for; returns how many went
function cstMove(game, side, cards) {
  const pr = game.profile, St = cstStore(pr);
  if (!cards.length) return 0;
  const room = side ? CARD_BAG_MAX - pr.cards.length : HOME_STORE_CAP - St.cards.length;
  if (room <= 0) {
    game.toast(side ? `Your bag is full (${pr.cards.length}/${CARD_BAG_MAX}) · store or sell some cards first` : `Storage is full (${St.cards.length}/${HOME_STORE_CAP}) · take some out or sell some first`, CST.warn);
    return 0;
  }
  const go = cards.slice(0, room), out = new Set(go);
  if (side) {
    St.cards = St.cards.filter(c => !out.has(c)); pr.cards.push(...go);
    // (cards coming back are not "new" in the collection)
    if (typeof invSee === 'function' && pr.invKnown) invSee(pr, go.map(c => c.uid));
  } else { pr.cards = pr.cards.filter(c => !out.has(c)); St.cards.push(...go); }
  CST.ver++;
  const one = new Set(go.map(c => cardName(c))).size === 1, what = go.length === 1 ? cardName(go[0]) : one ? `${go.length} × ${cardName(go[0])}` : `${go.length} cards`;
  const cnt = side ? `Bag ${pr.cards.length}/${CARD_BAG_MAX}` : `Storage ${St.cards.length}/${HOME_STORE_CAP}`;
  if (go.length < cards.length) game.toast(`${side ? 'Your bag' : 'Storage'} is full: moved ${go.length} of ${cards.length} · ${cnt}`, CST.warn);
  else game.toast(`${side ? 'Took out' : 'Stored'} ${what} · ${cnt}`, CST.ok);
  game.save(); cstSound();
  return go.length;
}
// the inventory's CARDS tab (inventory.js: M, or "Send to Storage" on the card): every copy of the stack that is not in use goes to
// Storage. It works anywhere: Storage already takes the cards a full bag can't hold, wherever they are found; taking them out
// stays at the home chest.
function cstSendStack(game, st) {
  const pr = game.profile; if (!pr || !st) return 0;
  CST.keptAt = 0;
  const K = cstKept(pr), bag = new Set(pr.cards), free = st.cards.filter(c => bag.has(c) && !K.has(c.uid));
  if (!free.length) { const c = st.cards[0]; game.toast(`${cardName(c)} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag`, CST.warn); return 0; }
  return cstMove(game, 0, free);
}
function cstSell(game, m, side, cards, key) {
  const pr = game.profile, St = cstStore(pr), S = cstState(m), v = cards.reduce((t, c) => t + sellCard(c), 0);
  const go = () => {
    const out = new Set(cards);
    if (side) St.cards = St.cards.filter(c => !out.has(c)); else pr.cards = pr.cards.filter(c => !out.has(c));
    pr.gold = (pr.gold || 0) + v; CST.ver++; m.confirm = null; S.tick.clear();
    game.toast(cards.length === 1 ? `Sold ${cardName(cards[0])} for ${v} G` : `Sold ${cards.length} cards for ${v} G`, '#ffd23f'); game.save();
  };
  const rare = typeof zAskRare === 'function' ? cards.filter(zAskRare) : [];
  if (cards.length > 1 && typeof zAsk === 'function') {
    const kinds = [...new Set(rare.map(c => `${cardName(c)} (${RANKS[c.tier]})`))], names = kinds.slice(0, 2).join(', ') + (kinds.length > 2 ? ` and ${kinds.length - 2} more` : '');
    zAsk({ title: 'SELL THESE CARDS?', name: `${cards.length} cards for ${v} G`, lines: [rare.length ? `Rank A and up among them: ${names}.` : `They leave your ${side ? 'Storage' : 'bag'}.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: go });
  } else if (rare.length && typeof zAsk === 'function') {
    const c = cards[0];
    zAsk({ title: 'SELL THIS CARD?', name: `${cardName(c)} (rank ${RANKS[c.tier]})`, lines: [`It is sold for ${v} G and leaves your ${side ? 'Storage' : 'bag'}.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: go });
  } else if (m.confirm === key) go();
  else { m.confirm = key; m.confirmV = v; game.toast(`Press X again to sell ${cardName(cards[0])} for ${v} G`, '#ffd23f'); }
}

// ---- layout
const cstCell = (side, i) => { const P = CST.pan[side]; return { x: P.x + CST.gx + (i % CST.cols) * CST.cw, y: P.y + CST.gy + Math.floor(i / CST.cols) * CST.ch }; };
const cstBar = side => { const P = CST.pan[side]; return { x: P.x + P.w - 10, y: P.y + CST.gy + 3, w: 5, h: CST.rows * CST.ch - 6 }; };
const cstMaxScroll = n => Math.max(0, Math.ceil(n / CST.cols) - CST.rows);
function cstScrollTo(S, side, n, s) {
  const C = CST.cols, R = CST.rows; s = clamp(s, 0, cstMaxScroll(n)); if (s === S.scroll[side]) return;
  S.cur[side] = clamp(S.cur[side] + (s - S.scroll[side]) * C, s * C, Math.max(0, Math.min(n - 1, (s + R) * C - 1))); S.scroll[side] = s;
}
function cstKeepVisible(S, side, n) {
  const C = CST.cols, R = CST.rows;
  S.cur[side] = clamp(S.cur[side], 0, Math.max(0, n - 1));
  const row = Math.floor(S.cur[side] / C);
  if (row < S.scroll[side]) S.scroll[side] = row;
  if (row >= S.scroll[side] + R) S.scroll[side] = row - R + 1;
  S.scroll[side] = clamp(S.scroll[side], 0, cstMaxScroll(n));
}
// the buttons along the foot (their labels follow the side you are on)
function cstButtons(pr, m, S, L) {
  const side = S.side, st = L[side][S.cur[side]], tk = cstTicked(pr, S), n = tk.cards.length, mine = tk.side === side && S.tick.size;
  const l = side ? '← ' : '', r = side ? '' : ' →', to = side ? 'TAKE' : 'STORE';
  const sellKey = m.confirm && String(m.confirm).startsWith('sell:') ? m.confirm : null;
  const B = [
    { id: 'one', w: 96, label: `${l}${to} ONE${r} (Enter)`, off: !st },
    { id: 'stack', w: 122, label: `${l}${to} STACK${r} (Shift+Enter)`, off: !st },
    { id: 'tick', w: 70, label: st && mine && S.tick.has(st.key) ? 'UNTICK (Space)' : 'TICK (Space)', off: !st },
    { id: 'all', w: 66, label: 'TICK ALL (T)', off: !L[side].length },
    { id: 'ticked', w: 112, label: n ? `${tk.side ? '← TAKE' : 'STORE'} ${n} TICKED${tk.side ? '' : ' →'} (M)` : 'MOVE TICKED (M)', off: !n, col: n ? CST.ok : null },
    { id: 'sell', w: 84, label: sellKey ? `AGAIN: +${m.confirmV || 0} G` : mine && n ? `SELL ${n} (X)` : 'SELL (X)', off: !st && !(mine && n), col: '#ff9a7a' },
  ];
  let x = VW / 2 - (B.reduce((t, b) => t + b.w, 0) + CST.gap * (B.length - 1)) / 2;
  for (const b of B) { b.x = Math.round(x); b.y = CST.btnY; b.h = CST.btnH; x += b.w + CST.gap; }
  return B;
}

// ---- input
function cstUpdate(game, m) {
  const pr = game.profile, S = cstState(m); cstStore(pr);
  // FIND (cardsearch.js), as the old list had it: a click or / starts it; while typing, the letters go to it
  if (typeof findTyping === 'function') {
    if (findBarClick(m, m.cstFind)) return;
    if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
    if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }
    findTyping(m);
  }
  if ((m.findQ || '') !== S.q) { S.q = m.findQ || ''; S.cur = [0, 0]; S.scroll = [0, 0]; S.pick = null; m.confirm = null; }
  if (!m.cstWheel) { m.cstWheel = true; mouse.wheel = 0; }
  const q = S.q, L = [cstStacks(pr, 0, q), cstStacks(pr, 1, q)], C = CST.cols, R = CST.rows;
  // the GEAR tab is the old list (home.js)
  const T = CST.tabs[1];
  if (clicked(T.x, T.y, T.w, T.h) || hit('KeyG', 'KeyE')) { m.tab = 1; m.cur = 0; m.scroll = 0; m.confirm = null; mouse.click = false; pressed.clear(); return; }
  const k = navInput(), shift = isDown('ShiftLeft', 'ShiftRight');
  if (k.back) { game.closeMenu(); return; }
  { const O = CST.sort; if (hit('KeyO') || clicked(O.x, O.y, O.w, O.h)) { pr.storeSort = ((pr.storeSort | 0) + 1) % 3; S.cur = [0, 0]; S.scroll = [0, 0]; S.pick = null; mouse.click = false; game.toast(`Cards sorted by ${CST.sorts[pr.storeSort]}`, CST.dim); return; } }
  // the wheel scrolls the side under the pointer; each side's bar can be dragged
  if (mouse.wheel) { for (const sd of [0, 1]) { const P = CST.pan[sd]; if (hovered(P.x, P.y, P.w, P.h)) cstScrollTo(S, sd, L[sd].length, S.scroll[sd] + mouse.wheel); } mouse.wheel = 0; }
  if (!mouse.down) S.drag = -1;
  else if (S.drag < 0) for (const sd of [0, 1]) { const B = cstBar(sd); if (cstMaxScroll(L[sd].length) > 0 && clicked(B.x - 4, B.y, B.w + 8, B.h)) S.drag = sd; }
  if (S.drag >= 0) { const B = cstBar(S.drag); cstScrollTo(S, S.drag, L[S.drag].length, Math.round((mouse.y - B.y) / B.h * cstMaxScroll(L[S.drag].length))); S.side = S.drag; mouse.click = false; return; }
  // keys: Tab or left / right past the edge change side; the arrows, Page Up / Down, Home / End move the cursor
  let moved = false;
  if (hit('Tab')) { S.side = 1 - S.side; moved = true; }
  else {
    const sd = S.side, n = L[sd].length; let cur = S.cur[sd];
    const jump = to => { const vr = Math.floor(cur / C) - S.scroll[sd], n2 = L[to].length; S.side = to; S.cur[to] = clamp((S.scroll[to] + Math.max(0, vr)) * C + (to ? 0 : C - 1), 0, Math.max(0, n2 - 1)); };
    if (k.r) { if (sd === 0 && (cur % C === C - 1 || cur >= n - 1)) jump(1); else cur = Math.min(n - 1, cur + 1); moved = true; }
    if (k.l) { if (sd === 1 && cur % C === 0) jump(0); else cur = Math.max(0, cur - 1); moved = true; }
    if (k.u) { cur = Math.max(0, cur - C); moved = true; }
    if (k.d) { cur = Math.min(Math.max(0, n - 1), cur + C); moved = true; }
    if (hit('PageDown')) { cur = Math.min(Math.max(0, n - 1), cur + C * R); moved = true; }
    if (hit('PageUp')) { cur = Math.max(0, cur - C * R); moved = true; }
    if (hit('Home')) { cur = 0; moved = true; }
    if (hit('End')) { cur = Math.max(0, n - 1); moved = true; }
    if (S.side === sd) S.cur[sd] = cur;
  }
  if (moved) { S.pick = null; m.confirm = null; }
  for (const sd of [0, 1]) cstKeepVisible(S, sd, L[sd].length);
  // a click picks a tile; a second click on the same tile moves one copy across
  let act = null;
  for (const sd of [0, 1]) for (let i = 0; i < C * R; i++) {
    const idx = S.scroll[sd] * C + i; if (idx >= L[sd].length) break;
    const p = cstCell(sd, i);
    if (clicked(p.x + 2, p.y + 3, CST.tw, CST.th)) {
      if (S.pick && S.pick.side === sd && S.pick.key === L[sd][idx].key && S.side === sd && S.cur[sd] === idx) act = 'one';
      else { S.side = sd; S.cur[sd] = idx; S.pick = { side: sd, key: L[sd][idx].key }; m.confirm = null; }
      mouse.click = false;
    }
  }
  for (const sd of [0, 1]) { const P = CST.pan[sd]; if (clicked(P.x, P.y, P.w, P.h)) { S.side = sd; mouse.click = false; } }
  for (const b of cstButtons(pr, m, S, L)) if (clicked(b.x, b.y, b.w, b.h)) { act = b.id; mouse.click = false; }
  if (!act) {
    if (k.ok) act = shift ? 'stack' : 'one';
    else if (hit('Space')) act = 'tick';
    else if (hit('KeyT')) act = 'all';
    else if (hit('KeyM')) act = 'ticked';
    else if (hit('KeyX', 'Delete')) act = 'sell';
  }
  if (!act) return;
  if (act !== 'sell') m.confirm = null;
  const side = S.side, st = L[side][S.cur[side]];
  const stuck = s => { const c = s.cards[0]; game.toast(s.n > 1 ? `Every copy of ${s.name} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag` : `${s.name} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag`, CST.warn); };
  if (act === 'one' || act === 'stack') {
    if (!st) return;
    if (!st.free.length) { stuck(st); return; }
    cstMove(game, side, act === 'one' ? [st.free[st.free.length - 1]] : st.free.slice());
    S.pick = null;
  } else if (act === 'tick') {
    if (!st) return;
    if (S.tickSide !== side) { S.tick.clear(); S.tickSide = side; }
    if (S.tick.has(st.key)) S.tick.delete(st.key); else if (st.free.length) S.tick.add(st.key); else stuck(st);
  } else if (act === 'all') {
    if (S.tickSide !== side) { S.tick.clear(); S.tickSide = side; }
    const can = L[side].filter(s => s.free.length);
    if (can.length && can.every(s => S.tick.has(s.key))) { for (const s of can) S.tick.delete(s.key); game.toast('Ticks cleared', CST.dim); }
    else { for (const s of can) S.tick.add(s.key); if (can.length) game.toast(`Ticked ${can.length} kind${can.length > 1 ? 's' : ''} · M moves them across`, CST.dim); }
  } else if (act === 'ticked') {
    const tk = cstTicked(pr, S);
    if (!S.tick.size) { game.toast('Tick tiles first (Space or TICK), then M moves them all across', CST.dim); return; }
    if (!tk.cards.length) { S.tick.clear(); return; }
    const went = cstMove(game, tk.side, tk.cards);
    if (went === tk.cards.length) S.tick.clear();
  } else if (act === 'sell') {
    const tk = S.tick.size && S.tickSide === side ? cstTicked(pr, S) : null;
    let cards = null, why = '';
    if (tk && tk.cards.length) { cards = tk.cards.filter(c => !cstNoSell(pr, c)); if (!cards.length) why = cstNoSell(pr, tk.cards[0]); }
    else if (st) {
      if (!st.free.length) { stuck(st); return; }
      const ok = st.free.filter(c => !cstNoSell(pr, c));
      if (ok.length) cards = [ok[ok.length - 1]]; else why = cstNoSell(pr, st.free[0]);
    }
    if (why) { m.confirm = null; game.toast(why, CST.warn); return; }
    if (cards && cards.length) cstSell(game, m, side, cards, `sell:${side}:${tk && tk.cards.length ? 'tick' : st.key}`);
  }
}

// ---- drawing
function cstTile(pr, side, st, x, y, now, sel, ticked) {
  const w = CST.tw, h = CST.th, c = st.c, stuck = !st.free.length;
  if (st.n > 1) for (let k = Math.min(2, st.n - 1); k >= 1; k--) { ctx.fillStyle = k === 2 ? 'rgba(60,40,20,0.45)' : 'rgba(60,40,20,0.7)'; rrect(ctx, x + 1 + k * 1.5, y + 1 - k * 1.5, w - 2, h, 3); ctx.fill(); }
  let badge = '', deck = false;
  if (!side) {
    const sp = (pr.spells || []).findIndex(u => u && st.cards.some(x2 => x2.uid === u));
    badge = st.cards.some(x2 => x2.uid === pr.fusion) ? 'G' : sp >= 0 ? 'QER'[sp] : '';
    deck = !badge && !stuck && st.cards.some(x2 => (pr.deck || []).includes(x2.uid));
  }
  drawCollectionTile(c, x, y, w, h, now, { sel, badge });
  // a copy of this stack is in your deck (the others can move): a small DECK tag on the portrait
  if (deck) {
    const tw = textW('DECK', 7) + 5, tx = x + w - tw - 2, ty = y + h - 22;
    ctx.fillStyle = 'rgba(10,8,6,0.88)'; rrect(ctx, tx, ty, tw, 9, 2.5); ctx.fill();
    ctx.strokeStyle = 'rgba(143,255,208,0.7)'; ctx.lineWidth = 0.7; rrect(ctx, tx + 0.35, ty + 0.35, tw - 0.7, 8.3, 2.5); ctx.stroke();
    text('DECK', tx + tw / 2, ty + 4.8, '#8fffd0', 7);
  }
  if (st.cards.some(x2 => (pr.deckLock || []).includes(x2.uid)) && typeof drawLockMark === 'function') drawLockMark(x + 1, y + 10);
  // every copy in use: a soft veil and a band naming why (it can't move)
  if (!side && stuck) {
    const why = cstWhy(pr, st.c);
    ctx.fillStyle = 'rgba(12,8,4,0.42)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
    ctx.fillStyle = 'rgba(14,9,5,0.92)'; ctx.fillRect(x + 1, y + h - 13, w - 2, 10);
    textIn(w - 3, why, x + w / 2, y + h - 7.6, why === 'LOCKED' ? '#ffd27a' : why === 'IN USE' ? '#e8dcc0' : '#8fffd0', fitSize(why, w - 3, 7, 6));
  }
  if (ticked) {
    ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 1.4; rrect(ctx, x - 1, y - 1, w + 2, h + 2, 4); ctx.stroke();
    ctx.fillStyle = '#123a2a'; rrect(ctx, x - 2, y - 1, 11, 11, 2.5); ctx.fill();
    ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 0.9; rrect(ctx, x - 1.5, y - 0.5, 10, 10, 2.5); ctx.stroke();
    text('✓', x + 3.5, y + 4.7, '#bfffe4', 8);
  }
  if (st.n > 1) {
    const s = `×${st.n}`, cw = textW(s, 7) + 6, cx = x + w / 2 - cw / 2, cy = y - 4;
    ctx.fillStyle = '#24180f'; rrect(ctx, cx, cy, cw, 9, 3); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.7; rrect(ctx, cx + 0.4, cy + 0.4, cw - 0.8, 8.2, 3); ctx.stroke();
    text(s, cx + cw / 2, cy + 4.7, '#ffe9a8', 7);
  }
}
function cstInfo(pr, side, st) {
  const c = st.c, parts = [`rank ${RANKS[c.tier | 0]}`, `×${st.n} in your ${side ? 'Storage' : 'bag'}`];
  if (!side && st.free.length < st.n) parts.push(st.free.length ? `${st.n - st.free.length} in use, ${st.free.length} can move` : `${CST_WHY[cstWhy(pr, c)]}, stays in your bag`);
  if (typeof isKi === 'function' && isKi(c)) parts.push("the Dojo Master's gift, never sold");
  else if (c.hl) parts.push('a level card');
  else parts.push(`${sellCard(c)} G each`);
  return parts.join(' · ');
}
function cstDraw(game, m, now) {
  const pr = game.profile, S = cstState(m), St = cstStore(pr), q = S.q, L = [cstStacks(pr, 0, q), cstStacks(pr, 1, q)], C = CST.cols, R = CST.rows, W = CST.win;
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zOpen(true);
  goldText('STORAGE', VW / 2, W.y + 15, 13, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  { const gs = `${pr.gold || 0} G`; text(gs, W.x + W.w - 16, W.y + 15, '#ffd23f', 8, 'right'); iconCentered('items', homeIcon(21), W.x + W.w - 22 - textW(gs, 8), W.y + 15, 11); }
  // the CARDS / GEAR tabs
  [`CARDS (${St.cards.length})`, `GEAR (${St.gear.length})`].forEach((t, i) => {
    const T = CST.tabs[i], on = i === 0, hov = !on && hovered(T.x, T.y, T.w, T.h);
    ctx.fillStyle = on ? 'rgba(255,215,120,0.25)' : hov ? 'rgba(90,60,30,0.6)' : 'rgba(0,0,0,0.35)'; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, T.x + 0.4, T.y + 0.4, T.w - 0.8, T.h - 0.8, 4); ctx.stroke();
    text(t, T.x + T.w / 2, T.y + T.h / 2 + 0.4, on ? '#ffe9a8' : '#c9c1a8', 7.5);
  });
  // SORT, the two counts, FIND
  { const O = CST.sort, hov = hovered(O.x, O.y, O.w, O.h);
    ctx.fillStyle = hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, O.x, O.y, O.w, O.h, 4); ctx.fill();
    ctx.strokeStyle = hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = 0.8; rrect(ctx, O.x + 0.5, O.y + 0.5, O.w - 1, O.h - 1, 4); ctx.stroke();
    text(`SORT · ${['RANK', 'NAME', 'NEWEST'][(pr.storeSort | 0) % 3]} (O)`, O.x + O.w / 2, O.y + O.h / 2 + 0.5, '#ffe9a8', 7); }
  { const a = `Bag ${pr.cards.length}/${CARD_BAG_MAX}`, b = `Storage ${St.cards.length}/${HOME_STORE_CAP}`, sep = '   ·   ', y = CST.sort.y + 7.5;
    const wa = textW(a, 8), ws = textW(sep, 8), wb = textW(b, 8), x0 = 281 - (wa + ws + wb) / 2;
    text(a, x0, y, pr.cards.length >= CARD_BAG_MAX ? '#ff9a7a' : '#f4ecd8', 8, 'left'); text(sep, x0 + wa, y, '#9a917c', 8, 'left');
    text(b, x0 + wa + ws, y, St.cards.length >= HOME_STORE_CAP ? '#ff9a7a' : '#f4ecd8', 8, 'left'); }
  if (typeof findBar === 'function') { const F = CST.find; m.cstFind = findBar(m, F.x, F.y, F.w, F.h, now, { count: m.findQ || m.findOn ? L[0].length + L[1].length : null, chipW: 40 }); }
  // the two sides
  S.hov = null;
  for (const sd of [0, 1]) {
    const P = CST.pan[sd], on = S.side === sd, list = L[sd], n = cstList(pr, sd).length, cap = cstCap(sd);
    ctx.fillStyle = on ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.24)'; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.45)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1, 5); ctx.stroke();
    const name = sd ? 'STORAGE' : 'BAG', nw = textW(name, 8.5);
    text(name, P.x + 9, P.y + 9.5, on ? '#ffe9a8' : '#c9c1a8', 8.5, 'left');
    text(`${n}/${cap}`, P.x + 15 + nw, P.y + 9.5, n >= cap ? '#ff9a7a' : '#e8dcc0', 7.5, 'left');
    const tk = S.tickSide === sd && S.tick.size ? cstTicked(pr, S) : null;
    text(tk ? `${tk.stacks.length} ticked · ${tk.cards.length} card${tk.cards.length === 1 ? '' : 's'}` : `${list.length} kind${list.length === 1 ? '' : 's'}${q ? ' found' : ''}`, P.x + P.w - 12, P.y + 9.5, tk ? CST.ok : '#bcae94', 7, 'right');
    for (let i = 0; i < C * R; i++) {
      const idx = S.scroll[sd] * C + i, p = cstCell(sd, i), x = p.x + 2, y = p.y + 3;
      if (idx >= list.length) { ctx.strokeStyle = 'rgba(201,168,90,0.14)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, CST.tw - 1, CST.th - 1, 3); ctx.stroke(); continue; }
      const st = list[idx], hov = hovered(x, y, CST.tw, CST.th);
      if (hov) S.hov = { side: sd, st };
      cstTile(pr, sd, st, x, y, now, (on && idx === S.cur[sd]) || hov, S.tickSide === sd && S.tick.has(st.key));
    }
    if (!list.length) {
      const msg = q ? `No names here have "${q}" in them` : sd ? 'Storage is empty' : 'No cards in your bag';
      text(msg, P.x + P.w / 2, P.y + 110, '#e8dcc0', 8);
      if (!q) text(sd ? 'Enter or M sends cards here from your bag' : 'Enter or M brings cards back from Storage', P.x + P.w / 2, P.y + 124, '#bcae94', 7);
    }
    const max = cstMaxScroll(list.length), B = cstBar(sd);
    if (max > 0) {
      const th = Math.max(16, B.h * R / (max + R)), ty = B.y + (B.h - th) * S.scroll[sd] / max, g = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0);
      g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#e0a832'); g.addColorStop(1, '#8a5a14');
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, B.x, B.y, B.w, B.h, 2.5); ctx.fill(); ctx.fillStyle = g; rrect(ctx, B.x, ty, B.w, th, 2.5); ctx.fill();
    }
  }
  // the line under the sides: the card pointed at (or the cursor's)
  { const H = S.hov || (L[S.side][S.cur[S.side]] ? { side: S.side, st: L[S.side][S.cur[S.side]] } : null), y = CST.btnY - 8;
    if (H) {
      const c = H.st.c, col = rankColor(c.tier | 0, CARD_STILL), nm = H.st.name, sz = 8;
      text(nm, 20, y, col[0] === '#' ? col : '#ffe9a8', sz, 'left');
      text('·  ' + cstInfo(pr, H.side, H.st), 26 + textW(nm, sz), y, '#e8e2cf', 7.5, 'left');
    } }
  // the buttons, in the panel style
  for (const b of cstButtons(pr, m, S, L)) {
    const hov = !b.off && hovered(b.x, b.y, b.w, b.h), armed = b.id === 'sell' && m.confirm && String(m.confirm).startsWith('sell:');
    ctx.save(); if (b.off) ctx.globalAlpha = 0.5;
    ctx.fillStyle = armed ? 'rgba(110,40,40,0.95)' : hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(b.y, b.h); ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 5); ctx.stroke();
    textIn(b.w - 6, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, b.col || '#ffe9a8', fitSize(b.label, b.w - 8, 7.5, 7));
    ctx.restore();
  }
  text(m.findOn ? 'Type a name · Backspace: undo a letter · Enter: done · Esc: clear'
    : 'Tab: other side · Enter: move one · Shift+Enter: stack · Space: tick · T: tick all · M: move ticked · X: sell · O: sort · /: find · G: gear · P: auto-sell · Esc: close',
  VW / 2, W.y + W.h + 9, m.confirm ? '#ffb8a0' : '#c9c1a8', 7);
}

// ---- the chest's CARDS tab runs this screen; its GEAR tab stays home.js's list
{
  const ub = updateStorage, db = drawStorage;
  updateStorage = (game, m, ...a) => (m && !m.tab && game.profile ? cstUpdate(game, m) : ub(game, m, ...a));
  drawStorage = (game, m, now, ...a) => (m && !m.tab && game.profile ? cstDraw(game, m, now) : db(game, m, now, ...a));
}

;
// ==== js/rainyday.js ====
'use strict';
// RAINY DAYS: about one real day in four (fixed by the date, so friends share the weather) it rains overnight in Hearthvale.
// The first time your farm is looked after that day (home.js ripeTick, once a second wherever you are), every crop that is
// planted and still growing is watered for you: the normal soak, or a full day for the rare crops. A soft message says how
// many plots the rain watered. Ripe crops and empty plots are left as they are.
const RAIN = { chance: 25, force: null };   // per cent of days (force: true / false for tests only)
function isRainDay(d = dayNo()) {   // a well-mixed hash of the day, so rainy days come in loose, natural runs
  if (RAIN.force != null) return RAIN.force;
  let x = Math.imul(d ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return ((x >>> 0) % 100) < RAIN.chance;
}
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { rainTick(game); return rt(game, dt); };
}
function rainTick(game) {
  const pr = game.profile, today = dayNo(); if (!pr || pr.rainDay === today) return;
  pr.rainDay = today; if (!isRainDay(today) || !pr.farm) return;
  const F = farmer(pr); let n = 0;
  pr.farm.forEach(P => {
    if (!P || !P.crop || plotProgress(P, pr) >= 1) return;
    settlePlot(P, pr); P.wet = Math.max(P.wet || 0, Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(F.sk.soak))); n++;
  });
  if (n) { game.toast(`It rained overnight: the rain watered ${n} plot${n > 1 ? 's' : ''} on your farm`, '#9fd8ff'); game.save(); }
}
// DRY SOIL: a crop on dry soil grows at a quarter of the pace (home.js DRY_GROW). When planted, still-growing crops on your
// farm dry out (their watering wore off), one soft message says so: once per dry spell, not again until they have been
// watered (or rained on) and dried out once more. Checked with the ripe check, once a second.
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { const r = rt(game, dt); dryTick(game); return r; };
}
function dryTick(game) {
  const pr = game.profile; if (!pr || !pr.farm) return;
  const dry = []; pr.farm.forEach((P, i) => { if (P && P.crop && P.wet > 0 && plotProgress(P, pr) < 1 && !plotWet(P)) dry.push(i); });   // (P.wet > 0: it was watered once; a fresh seed isn't 'dried')
  const was = pr.dryTold || [];
  const newly = dry.filter(i => !was.includes(i));
  pr.dryTold = dry;   // (a plot leaves the list when watered, so it can be told about again next time)
  if (!newly.length || game.dryAt && Date.now() - game.dryAt < 60000) return;   // (at most one message a minute)
  game.dryAt = Date.now();
  const names = [...new Set(newly.map(i => ITEMS[pr.farm[i].crop].name.toLowerCase()))].join(', ');
  game.toast(`The soil has dried around your ${names}: water ${newly.length > 1 ? 'them' : 'it'} to keep growing at full pace`, '#c8b48a');
}
// On a rainy day the little sky in the clock (daynight.js drawClock) shows it: a soft grey veil and a light drizzle, only
// inside its window, so the world itself stays clear and calm.
{
  const dc = drawClock;
  drawClock = (now) => {
    const r = dc(now); if (!GAME.profile || !isRainDay()) return r;
    // (2026-12-03: the sky now sits in the area banner, its two ends fading out: daynight.js CLOCK_SKY says where it is this
    // frame, the veil fades with it, and the drops keep to the part that is fully shown)
    const C = typeof CLOCK_SKY !== 'undefined' && CLOCK_SKY.w ? CLOCK_SKY : null; if (!C) return r;
    const f = typeof CLOCK_BN !== 'undefined' ? CLOCK_BN.fade : 0.18, x0 = C.x, y0 = C.y, H = C.h, W = Math.round(C.w * (1 - 2 * f)), xd = x0 + Math.round(C.w * f);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, C.w, H); ctx.clip();
    const vg = ctx.createLinearGradient(x0, 0, x0 + C.w, 0);
    vg.addColorStop(0, 'rgba(70,80,100,0)'); vg.addColorStop(f, 'rgba(70,80,100,0.28)'); vg.addColorStop(1 - f, 'rgba(70,80,100,0.28)'); vg.addColorStop(1, 'rgba(70,80,100,0)');
    ctx.fillStyle = vg; ctx.fillRect(x0, y0, C.w, H);
    ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 1;
    // drops falling at a slant, each on its own loop
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 37) % W), sp = 0.04 + (i % 3) * 0.008, yy = ((now * sp + i * 23) % (H + 8)) - 4, xx = xd + ((sx - now * sp * 0.35) % W + W) % W;
      ctx.beginPath(); ctx.moveTo(xx, y0 + yy); ctx.lineTo(xx - 1.5, y0 + yy + 4); ctx.stroke();
    }
    ctx.restore(); return r;
  };
}

;
// ==== js/shop.js ====
'use strict';
// Village merchants, paid in gold (monsters drop it; selling loot earns it).
//   Smith  (shop_gear) — a fresh set of gear every hour, one piece per slot at your level's rank (weapons for your
//                        class); buys the gear waiting in your storage.
//   Grocer (shop_item) — potions, bread and seeds; buys goods, crops and food from your bag.

function shopMenu(role) { return { type: 'shop', role, tab: 0, cur: 0, scroll: 0, confirm: null }; }
const SHOP_TABS = ['BUY', 'SELL'];
const potionIdx = sub => { const L = Z2_GOODS.filter(it => it.sub === sub && !/bread/i.test(it.name)).sort((a, b) => a.lv - b.lv); return L[0] && L[0].idx; };   // (one Zenonia 2 MP item is called Bread — skip it next to our own bread)
const POTION_PRICE = { 10: 30, 11: 45, 12: 30, 26: 40 };
const goodsSell = it => 3 + (it.tier || 0) * 5 + (GOODS_USE[it.sub] ? 6 : 0);

// the Smith's stock: seeded by the hour so it changes over time but not every visit
function smithStock(pr) {
  const hour = Math.floor(Date.now() / 3600000), R = seededRng(hour * 31 + (pr.cls + 1) * 977);
  const tier = clamp(Math.floor(((pr.lv || 1) - 1) / 7), 0, 6);
  const keep = Math.random; Math.random = R;   // makeGear rolls with Math.random: borrow the seeded one
  try { return GEAR_SLOTS.map(slot => { const g = makeGear(slot, clamp(tier + (R() < 0.25 ? 1 : 0), 0, 9), pr.cls); g.uid = 'shop' + hour + slot; return g; }); }
  finally { Math.random = keep; }
}
// THE OUTPOST MERCHANTS: the Weaponsmith (three weapons for your class, a rank apart) and the Armorer (helm, armour, boots,
// accessory, trinket). Their stock is seeded by the hour and the town, and never below the town's rank floor
// (the further west the town, the better the goods: Mossbrook E, Duskhollow D, Cloudhold B, Frostmere S).
const TOWN_FLOOR = [1, 2, 4, 6];
const townHere = game => { const O = game.world && game.world.player && outpostAt(game.world.player.x); return O ? O.i : 0; };
function townStock(pr, kind, ti) {
  const hour = Math.floor(Date.now() / 3600000), R = seededRng(hour * 53 + ti * 7919 + (pr.cls + 1) * 131 + (kind === 'weapon' ? 1 : 2));
  const base = Math.max(clamp(Math.floor(((pr.lv || 1) - 1) / 7), 0, 6), TOWN_FLOOR[ti] || 0);
  const slots = kind === 'weapon' ? ['weapon', 'weapon', 'weapon'] : ['head', 'body', 'boots', 'accessory', 'trinket'];
  const up = (i) => kind === 'weapon' ? i : i === slots.length - 1 ? 1 : R() < 0.3 ? 1 : 0;   // weapons: one each of three ranks
  const keep = Math.random; Math.random = R;
  try { return slots.map((slot, i) => { const g = makeGear(slot, clamp(base + up(i), 0, 9), pr.cls); g.uid = `tshop${ti}${kind}${hour}_${i}`; return g; }); }
  finally { Math.random = keep; }
}
const GEAR_SHOPS = { shop_gear: null, shop_weapon: 'weapon', shop_armor: 'armor' };
const gearPrice = g => Math.round(30 * Math.pow(g.tier + 1, 2) + gearScore(g) * 2);
function shopRows(game, m) {
  const pr = game.profile;
  if (m.role in GEAR_SHOPS && m.tab === 2) return repairRows(game);   // REPAIR (durability.js)
  if (m.role in GEAR_SHOPS) {
    const kind = GEAR_SHOPS[m.role], fits = g => !kind || (kind === 'weapon') === (g.slot === 'weapon');   // each buys its own kind
    if (m.tab === 0) {
      const bought = new Set(pr.shopBought || []);
      return (kind ? townStock(pr, kind, townHere(game)) : smithStock(pr)).filter(g => !bought.has(g.uid)).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `${SLOT_LABEL[g.slot]} · ${gearLines(g).slice(0, 2).join(' · ')}${isUpgrade(pr, g) ? ' · ▲ upgrade' : ''}`, right: `${gearPrice(g)} G`, col: rankColor(g.tier), rightCol: (pr.gold || 0) >= gearPrice(g) ? '#ffd23f' : '#8a6a4a' }));
    }
    const worn = new Set(Object.values(pr.eq || {})), bag = pr.gear.filter(g => !worn.has(g.uid) && fits(g)), S = [...bag, ...((pr.storage || {}).gear || []).filter(fits)].filter(g => !(pr.gearLock || []).includes(g.uid));   // (locked gear is never offered: invextras.js)
    return S.slice().sort((a, b) => b.tier - a.tier).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `from your ${bag.includes(g) ? 'bag' : 'storage'} · ${SLOT_LABEL[g.slot]}`, right: `+${sellGear(g)} G`, col: rankColor(g.tier) }));
  }
  if (m.tab === 0) {
    const out = [];
    for (const sub of [10, 12, 11, 26]) { const idx = potionIdx(sub); if (idx != null) out.push({ goods: idx, icon: ITEM2_BASE + idx, name: Z2_ITEM[idx].name, sub: GOODS_USE[sub].what, right: `${POTION_PRICE[sub]} G`, price: POTION_PRICE[sub] }); }
    for (const id of ['bread', 'rope', 'seed_wheat', 'seed_carrot', 'seed_tomato', 'seed_berry', 'seed_lettuce', 'seed_nectarine', 'seed_pumpkin', 'seed_moonflower', 'seed_dragonfruit', seasonWeek(pr).seed]) out.push({ item: id, icon: itemIcon(id), name: ITEMS[id].name, sub: ITEMS[id].desc, right: `${ITEMS[id].price} G`, price: ITEMS[id].price });
    for (const r of out) r.rightCol = (pr.gold || 0) >= r.price ? '#ffd23f' : '#8a6a4a';
    return out;
  }
  const out = [];
  for (const e of goodsList(pr)) {
    if (e.it.home) { const I = ITEMS[e.it.home]; if (I.sell) out.push({ item: e.it.home, icon: itemIcon(e.it.home), name: `${I.name}  ×${e.n}`, sub: I.desc, right: `+${I.sell} G`, value: I.sell }); }
    else out.push({ goods: e.idx, icon: ITEM2_BASE + e.idx, name: `${e.it.name}  ×${e.n}`, sub: goodsInfo(e.idx), right: `+${goodsSell(e.it)} G`, value: goodsSell(e.it) });
  }
  return out;
}
function updateShop(game, m) {
  const pr = game.profile, rows = shopRows(game, m), nav = panelNav(m, rows.length, m.role in GEAR_SHOPS ? 3 : 2), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (m.tab === 2) { repairPick(game, r); return; }
  if (m.tab === 0) {   // buy
    const price = r.ref ? gearPrice(r.ref) : r.price;
    if ((pr.gold || 0) < price) { game.toast(`Not enough gold (${price} G)`, '#ff8a8a'); return; }
    pr.gold -= price;
    if (r.ref) {
      const g = { ...r.ref, uid: uid() }; (pr.shopBought = pr.shopBought || []).push(r.ref.uid);
      pr.gear.push(g);
      const up = equipBest(pr).includes(g);
      game.toast(up ? `Bought and equipped ${g.name}` : `Bought ${g.name} — it's in your bag`, up ? '#8fffd0' : '#ffe9a8');
      game.refreshPlayer();
    } else if (r.goods != null) { pr.goods = pr.goods || {}; pr.goods[r.goods] = (pr.goods[r.goods] || 0) + 1; game.toast(`Bought ${r.name}`, '#ffe9a8'); }
    else { addItem(pr, r.item, 1); game.toast(`Bought ${ITEMS[r.item].name}`, '#ffe9a8'); }
  } else {             // sell
    if (r.ref) { const list = pr.gear.includes(r.ref) ? pr.gear : pr.storage.gear; list.splice(list.indexOf(r.ref), 1); pr.gold = (pr.gold || 0) + sellGear(r.ref); game.toast(`Sold ${r.ref.name} for ${sellGear(r.ref)} G`, '#ffd23f'); }
    else if (r.item) { addItem(pr, r.item, -1); pr.gold = (pr.gold || 0) + r.value; game.toast(`Sold ${ITEMS[r.item].name} for ${r.value} G`, '#ffd23f'); }
    else { if (--pr.goods[r.goods] <= 0) delete pr.goods[r.goods]; pr.gold = (pr.gold || 0) + r.value; game.toast(`Sold for ${r.value} G`, '#ffd23f'); }
  }
  game.save();
}
function drawShop(game, m, now) {
  const pr = game.profile, smith = m.role in GEAR_SHOPS, town = OUTPOSTS[townHere(game)];
  const title = { shop_gear: 'SMITHY · WEAPONS & ARMOUR', shop_weapon: `WEAPONSMITH · ${town ? town.name.toUpperCase() : ''}`, shop_armor: `ARMORER · ${town ? town.name.toUpperCase() : ''}` }[m.role] || 'GENERAL STORE';
  panelMenu(m, { title, act: ['BUY', 'SELL', 'REPAIR'][m.tab] || 'BUY', gold: pr.gold || 0, tabs: smith ? [...SHOP_TABS, 'REPAIR'] : SHOP_TABS, rows: shopRows(game, m),
    empty: m.tab === 0 ? 'Sold out — new stock arrives every hour.' : m.tab === 2 ? 'Everything you carry is in good repair.' : smith ? 'No gear in your storage to sell.' : 'Nothing in your bag to sell.',
    info: m.tab === 0 && smith ? (m.role === 'shop_gear' ? 'New stock every hour · ranks follow your level' : `New stock every hour · rank ${RANKS[TOWN_FLOOR[townHere(game)] || 0]} or better here`) : '', keys: smith ? '←→ buy / sell / repair · ↑↓ choose · Enter confirm · Esc close' : m.tab === 1 ? '←→ buy / sell · ↑↓ choose · Enter sell one · R sell the stack · Esc close' : '←→ buy / sell · ↑↓ choose · Enter confirm · Esc close' }, now);
}

;
// ==== js/season.js ====
'use strict';
// THE SEASON: 28 real days from the day you first see it, with one bar that nearly everything you do fills. Fights, daily
// contracts, attendance, the Black Hole Lord, harvests and farm orders all count, so a quiet day on the farm still moves
// it. Each tier holds a reward: the 5th an Old Bone (pet.js), the 30th a top-rank card. Kills and ordinary harvests are capped each day, so steady
// play across the month reaches tier 30 and one long session doesn't. Open it with P or the pill at the bottom left.
// Each of the four weeks has a theme (SEASON_WEEKS): one element hits harder, the Grocer sells that week's seed, and its
// meal prepares you for that week's Black Hole Lord.
// Any harvest can turn up a PRIZE CROP with a score out of 100, and your best one is judged at the HARVEST FESTIVAL when
// the season ends.
// pr.season = { no, start, pts, got, day, kills, farm, week, prize: { crop, score } }: got is the highest tier claimed.
const SEASON = {
  days: 28, tiers: 30, per: 200, capKills: 120, capFarm: 80,
  pts: { kill: 1, chest: 5, cave: 30, rift: 30, login: 20, contract: 25, order: 15, harvest: 3, moonflower: 60, dragonfruit: 150, lord: 150 },
  page: { x: 36, y: 50, w: 568, h: 282 }, frame: { x: 26, y: 42, w: 588, h: 298 }, tw: 54, th: 58, gap: 2,
  btn: { x: 504, y: 289, w: 92, h: 30 }, pill: { x: 6, y: VH - 76, w: 74, h: 16 },
};
const SEASON_WEEKS = [
  { name: 'Frost Week', el: 'ice', col: '#7fd6ff', crop: 'frostberry', seed: 'seed_frostberry', meal: 'froststew', lord: 'Frost Lord', mate: 'wheat' },
  { name: 'Ember Week', el: 'fire', col: '#ff7a2f', crop: 'emberroot', seed: 'seed_emberroot', meal: 'embercurry', lord: 'Ember Lord', mate: 'meat' },
  { name: 'Storm Week', el: 'lightning', col: '#c8a0ff', crop: 'stormcorn', seed: 'seed_stormcorn', meal: 'stormloaf', lord: 'Storm Lord', mate: 'wheat' },
  { name: 'Gale Week', el: 'wind', col: '#8fe8a0', crop: 'galeleaf', seed: 'seed_galeleaf', meal: 'galetart', lord: 'Gale Lord', mate: 'berry' },
];
const PRIZE = { chance: 0.08, rareChance: 0.35, rare: 30, roll: 60, farmLv: 0.5, grades: [[80, 'Golden', 50], [50, 'Giant', 25], [0, 'Big', 10]] };
const prizeGrade = score => PRIZE.grades.find(g => score >= g[0]);
const prizeName = P => `${prizeGrade(P.score)[1]} ${ITEMS[P.crop].name}`;
const SEASON_BONUS = { el: 1.5, lordHit: 2, lordGuard: 0.5 };
// a week's crop takes one real day, like the rare crops (home.js), and its meal is for you to choose, not Auto Feast
for (const [i, [cropName, seedName, mealName, fxName, fx]] of [
  ['Frostberry', 'Frostberry Seeds', 'Frostberry Stew', 'Frostbound', { hp: 0.3, guard: 0.7 }],
  ['Emberroot', 'Emberroot Seeds', 'Emberroot Curry', 'Kindled', { atk: 0.4, crit: 10 }],
  ['Stormcorn', 'Stormcorn Seeds', 'Stormcorn Loaf', 'Charged', { spell: 1.5, mpr: 2 }],
  ['Galeleaf', 'Galeleaf Seeds', 'Galeleaf Tart', 'Windswept', { speed: 1.3, crit: 15 }],
].entries()) {
  const W = SEASON_WEEKS[i], ic = 34 + i * 3;
  ITEMS[W.crop] = { name: cropName, icon: ic, kind: 'rare', hunger: 0, sell: 100, desc: `Only sold in ${W.name}. Too rare to eat raw: cook it.` };
  ITEMS[W.seed] = { name: seedName, icon: ic + 1, kind: 'seed', crop: W.crop, price: 300, sell: 60, desc: `1 real day · only sold in ${W.name} · 3–4 crops.` };
  ITEMS[W.meal] = { name: mealName, icon: ic + 2, kind: 'meal', hunger: 60, sell: 300, desc: `Eat it before facing the ${W.lord}.` };
  CROPS[W.crop] = { grow: 864e5, yield: [3, 4], col: W.col, long: true, xp: 50 };
  MEAL_FX[W.meal] = { slot: 'meal', name: fxName, dur: 1200000, rare: true, ...fx };
  RECIPES.push({ out: W.meal, n: 1, need: { [W.crop]: 2, [W.mate]: 2 } });
}
let seasonWk = null;   // this week's theme, set each frame (seasonTick)
const seasonWeekNo = S => Math.min(3, Math.floor((dayNo() - S.start) / 7));
const seasonWeek = pr => SEASON_WEEKS[seasonWeekNo(seasonState(pr))];
// the week's element hits harder for you, and with the week's meal in you, its Lord takes double and deals half
function seasonDamage(att, def, opts) {
  const W = seasonWk; if (!W || (window.GAME && GAME.scene === 'arena')) return 1;
  let k = att.kind === 'player' && opts.el === W.el ? SEASON_BONUS.el : 1;
  if (att.weeklyLord || def.weeklyLord) { const M = GAME.profile && GAME.profile.meal; if (M && M.id === W.meal && M.ms > 0) k *= def.weeklyLord ? SEASON_BONUS.lordHit : SEASON_BONUS.lordGuard; }
  return k;
}
function seasonState(pr) {
  const today = dayNo(); let S = pr.season;
  if (!S) S = pr.season = { no: 1, start: today, pts: 0, got: 0, day: today, kills: 0, farm: 0 };
  if (S.day !== today) { S.day = today; S.kills = 0; S.farm = 0; }
  return S;
}
const seasonTier = S => Math.min(SEASON.tiers, Math.floor(S.pts / SEASON.per));
const seasonDaysLeft = S => Math.max(0, SEASON.days - (dayNo() - S.start));
// tier 30 a top-rank card; every tenth a Dragonfruit seed and a card, every fifth a Moonflower seed and a card; otherwise
// coins and gold in turn
function seasonReward(pr, t) {
  const rank = ZONES[storyZone(pr)].ranks[1];
  if (t === SEASON.tiers) return { coins: 100, card: 9 };
  if (t % 10 === 0) return { item: 'seed_dragonfruit', card: Math.min(9, rank + 1) };
  if (t === 5 && !pr.drake) return { egg: true, card: rank };
  if (t % 5 === 0) return { item: 'seed_moonflower', card: rank };
  return t % 2 ? { gold: 500 + t * 100 } : { coins: 4 + Math.floor(t / 3) };
}
function seasonPay(game, t) {
  const pr = game.profile, R = seasonReward(pr, t);
  if (R.coins) pr.coins = (pr.coins || 0) + R.coins;
  if (R.gold) pr.gold = (pr.gold || 0) + R.gold;
  if (R.item) addItem(pr, R.item, 1);
  if (R.egg) giveDrakeEgg(game);
  if (R.card != null) game.pickup({ kind: 'card', item: rwCard(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id]), R.card) });
}
function seasonClaim(game) {
  const pr = game.profile, S = seasonState(pr), top = seasonTier(S), from = S.got; if (top <= from) return 0;
  for (let t = from + 1; t <= top; t++) seasonPay(game, t);
  S.got = top; game.save();
  return top - from;
}
// a finished season pays what was left unclaimed, then the next one starts
function seasonTick(game) {
  const pr = game.profile, S = seasonState(pr), wk = seasonWeekNo(S); seasonWk = SEASON_WEEKS[wk];
  if (S.week !== wk) { S.week = wk; game.toast(`${seasonWk.name}! ${ELEMENTS[seasonWk.el].name} hits ${Math.round((SEASON_BONUS.el - 1) * 100)}% harder · the Grocer has ${ITEMS[seasonWk.seed].name}`, seasonWk.col); }
  if (dayNo() - S.start < SEASON.days) return;
  const n = typeof seasonMail === 'function' ? seasonMail(game) : seasonClaim(game), fest = seasonFestival(game, S);
  pr.season = { no: S.no + 1, start: dayNo(), pts: 0, got: 0, day: dayNo(), kills: 0, farm: 0 };
  game.toast(`Season ${S.no} is over${n ? ` · ${n} rewards sent to your mailbox` : ''}${fest} · Season ${S.no + 1} begins!`, '#ffd23f'); game.save();
}
function seasonGain(game, n, cap) {
  const pr = game.profile; if (!pr) return;
  const S = seasonState(pr), was = seasonTier(S);
  if (cap) { const lim = SEASON[cap === 'kills' ? 'capKills' : 'capFarm']; n = Math.min(n, lim - S[cap]); if (n <= 0) return; S[cap] += n; }
  S.pts += n; const now = seasonTier(S);
  if (now > was) game.toast(`SEASON TIER ${now} reached! Claim it with P`, '#ffd25a');
}
// the same events the Guild's quests hear (quests.js questEvent)
function seasonEvent(game, type) {
  const P = SEASON.pts;
  if (type === 'kill') seasonGain(game, P.kill, 'kills'); else if (P[type] && type !== 'login') seasonGain(game, P[type]);
}
function seasonHarvest(game, crop) {
  const long = CROPS[crop].long, pr = game.profile;
  if (long) seasonGain(game, SEASON.pts[crop] || SEASON.pts.harvest); else seasonGain(game, SEASON.pts.harvest, 'farm');
  if (Math.random() >= (long ? PRIZE.rareChance : PRIZE.chance)) return;
  const S = seasonState(pr), score = Math.min(100, randi(1, PRIZE.roll) + (long ? PRIZE.rare : 0) + Math.floor(farmer(pr).lv * PRIZE.farmLv)), P = { crop, score }, best = !S.prize || score > S.prize.score;
  // (2026-12-20, farm bug check: a message came with every prize crop, even ones that changed nothing) only a new best is told
  if (best) { S.prize = P; game.toast(`PRIZE CROP! ${prizeName(P)}, scored ${score} · your best this season`, '#ffd25a'); }
}
// when the season ends, the best prize crop is judged: more coins for a better grade, and a card a rank up for Golden
function seasonFestival(game, S) {
  if (!S.prize) return ''; const pr = game.profile, [, name, coins] = prizeGrade(S.prize.score), top = name === 'Golden';
  pr.coins = (pr.coins || 0) + coins;
  if (top) game.pickup({ kind: 'card', item: rwCard(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id]), Math.min(9, ZONES[storyZone(pr)].ranks[1] + 1)) });
  return ` · Harvest Festival: ${prizeName(S.prize)} wins ${coins} coins${top ? ' and a card' : ''}`;
}
function seasonMenu() { return { type: 'season', t: 0 }; }
function updateSeason(game, m, dt) {
  m.t += dt; const B = SEASON.btn, S = seasonState(game.profile), can = seasonTier(S) > S.got;
  if (m.t > 150 && hit(...KEYS_BACK, 'KeyP')) { game.closeMenu(); return; }
  if (!(m.t > 150 && (hit(...KEYS_OK, 'Space') || clicked(B.x, B.y, B.w, B.h)))) return;
  if (!can) { game.closeMenu(); return; }
  seasonClaim(game); m.flash = 400;
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
function drawSeasonTile(pr, S, t, now) {
  const C = SEASON, i = t - 1, T = { x: C.page.x + 6 + (i % 10) * (C.tw + C.gap), y: C.page.y + 6 + Math.floor(i / 10) * (C.th + C.gap), w: C.tw, h: C.th };
  const top = seasonTier(S), R = seasonReward(pr, t), claimed = t <= S.got, ready = !claimed && t <= top, big = R.card != null, cx = T.x + T.w / 2;
  ctx.save(); if (ready) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = (5 + 3 * Math.sin(now / 200)) * RES; }
  const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, ready ? '#5a4a28' : big ? '#523622' : '#422c1c'); g.addColorStop(1, ready ? '#2a2214' : '#24180f');
  ctx.fillStyle = g; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill(); ctx.restore();
  ctx.strokeStyle = ready ? '#ffd860' : big ? goldFrameGrad(T.y, T.h) : '#6a5440'; ctx.lineWidth = ready ? 1.5 : 0.9; rrect(ctx, T.x + 0.5, T.y + 0.5, T.w - 1, T.h - 1, 4); ctx.stroke();
  petInk(`${t}`, T.x + 5, T.y + 7.5, ready ? '#ffe9a8' : '#c8d0e0', 7.5);
  const cy = T.y + 27;
  if (R.card != null) {   // a face-down card, with the seed beside it
    const x = cx - (R.item || R.egg ? 17 : 9), col = t === C.tiers ? rankColor(9, now) : rankSolid(R.card);
    ctx.fillStyle = '#302014'; rrect(ctx, x, cy - 13, 18, 26, 2.5); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, cy - 12.5, 17, 25, 2.5); ctx.stroke();
    text('?', x + 9, cy, rankSolid(R.card), 11);
    if (R.egg) drawDrakeEgg(cx + 12, cy, 0.7); else if (R.item) iconCentered('items', itemIcon(R.item), cx + 12, cy, 18);
    petInk(R.item || R.egg ? RANKS[R.card] : `${RANKS[R.card]} · ×${R.coins}`, cx, T.y + T.h - 7, rankSolid(R.card), 7, 'center');
  } else if (R.coins) { coinIcon(cx, cy, 16); petInk(`×${R.coins}`, cx, T.y + T.h - 7, '#ffd23f', 8, 'center'); }
  else { iconCentered('items', homeIcon(21), cx, cy, 16); petInk(`${R.gold} G`, cx, T.y + T.h - 7, '#f0e6d2', 7.5, 'center'); }
  if (claimed) { ctx.fillStyle = 'rgba(6,8,14,0.6)'; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill(); drawLoginStamp(T); }
}
function drawSeason(game, m, now) {
  const C = SEASON, pr = game.profile, S = seasonState(pr), top = seasonTier(S), B = C.btn, can = top > S.got, full = top >= C.tiers, k = full ? 1 : (S.pts % C.per) / C.per, days = seasonDaysLeft(S);
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`SEASON ${S.no}`, VW / 2, 22, 17, now);
  drawIronFrame(C.frame); drawSlatePage(C.page);
  for (let t = 1; t <= C.tiers; t++) drawSeasonTile(pr, S, t, now);
  const x = C.page.x + 8, by = B.y + 2, bw = 300, f = Math.max(0, bw - 2) * k;
  drawPix(pixText(`TIER ${top} OF ${C.tiers}`, fontPx(10), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, by + 4, 'left');
  petInk(`${days} day${days === 1 ? '' : 's'} left`, x + bw, by + 4, '#c8d0e0', 8, 'right');
  ctx.fillStyle = '#160f09'; rrect(ctx, x, by + 12, bw, 8, 3); ctx.fill();
  const g = ctx.createLinearGradient(0, by + 12, 0, by + 20); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#ffd25a'); g.addColorStop(1, '#a8681a');
  ctx.fillStyle = g; if (f > 0) { rrect(ctx, x + 1, by + 13, Math.max(4, f), 6, 2); ctx.fill(); }
  ctx.strokeStyle = '#7a6450'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, by + 12.5, bw - 1, 7, 3); ctx.stroke();
  const W = seasonWeek(pr), M = pr.meal, ready = M && M.id === W.meal && M.ms > 0, wy = C.page.y + 188;
  ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, C.page.x + 6, wy, C.page.w - 12, 42, 4); ctx.fill(); ctx.strokeStyle = W.col; ctx.lineWidth = 1; rrect(ctx, C.page.x + 6.5, wy + 0.5, C.page.w - 13, 41, 4); ctx.stroke();
  iconCentered('items', itemIcon(W.crop), C.page.x + 26, wy + 21, 26);
  drawPix(pixText(`WEEK ${seasonWeekNo(S) + 1} · ${W.name.toUpperCase()}`, fontPx(10), 700, ['#ffffff', W.col, W.col], '#14100c'), C.page.x + 44, wy + 10, 'left');
  petInk(`${ELEMENTS[W.el].name} skills hit ${Math.round((SEASON_BONUS.el - 1) * 100)}% harder · plant ${ITEMS[W.seed].name} from the Grocer`, C.page.x + 44, wy + 23, '#f0e6d2', 7.5, 'left', false);
  petInk(`${ITEMS[W.meal].name}: the ${W.lord} takes double damage and deals half${ready ? ' · ACTIVE' : ''}`, C.page.x + 44, wy + 33, ready ? '#8fffb0' : '#c8d0e0', 7.5, 'left', false);
  petInk(full ? 'Every tier reached!' : `${S.pts % C.per} / ${C.per} to the next tier`, x, by + 28, '#f0e6d2', 7.5, 'left', false);
  petInk(S.prize ? `Best crop: ${prizeName(S.prize)} · ${S.prize.score}` : 'No prize crop yet', x + bw, by + 28, S.prize ? '#ffd27a' : '#9aa4b8', 7.5, 'right', false);
  popupButton({ ...B, label: can ? `CLAIM ${top - S.got}` : 'CLOSE', primary: can, col: '#ffd860' }, now);
  if (m.flash > 0) { m.flash -= 16; ctx.fillStyle = `rgba(255,236,170,${Math.max(0, m.flash / 400) * 0.35})`; ctx.fillRect(0, 0, VW, VH); }
  text('Fights · contracts · attendance · harvests · farm orders · the Black Hole Lord all fill the bar', VW / 2, C.frame.y + C.frame.h + 10, '#ffe9d8', 7.5);
}
// the pill at the bottom left: your tier and a little bar, pulsing when a reward waits. Click it, or press P
function drawSeasonPill(game, now) {
  const C = SEASON, P = C.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu) return;
  const S = seasonState(pr), top = seasonTier(S), can = top > S.got, k = top >= C.tiers ? 1 : (S.pts % C.per) / C.per;
  ctx.save(); if (can) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = (4 + 3 * Math.sin(now / 200)) * RES; }   // (it glows while a tier waits)
  hudPill(P, '#e8be64', can ? 'P: CLAIM!' : `P: Tier ${top}`, can ? '#ffe9a8' : '#f0e6d2', P.y + 6); ctx.restore();   // (hud.js)
  // on a touch screen the left pills are not drawn (touch.js), so the bar would float alone across the joystick (2026-11-20)
  if (typeof TOUCH !== 'undefined' && TOUCH.on && P.x < 120 && game.scene === 'world') return;
  const bx = P.x + P.h - 1, bw = P.x + P.w - 5 - bx;   // (the progress line, beside the key badge)
  ctx.fillStyle = '#05030a'; ctx.fillRect(bx, P.y + 11.5, bw, 2); ctx.fillStyle = '#ffd25a'; ctx.fillRect(bx, P.y + 11.5, bw * k, 2);
}

;
// ==== js/tower.js ====
'use strict';
// THE ABYSS TOWER: an endless climb with a personal best. Each floor is a sealed copy of a zone: clear every monster and
// the next floor opens, harder than the last, with a breather of healing between. Every fifth floor is a boss and a
// checkpoint you can start from later. It runs on the Survival Rift's world (rifts.js), with w.rift.tower set. A floor pays
// the first time it is cleared; falling sends you home and keeps everything earned. Open it with U.
// pr.tower = { best }: the highest floor cleared.
// (2026-12-28, the user: "abyssal tower spawn the same enemies spice it up please, add random golden enemies"): who stands on a floor is
// planned in towermix.js: all 52 monsters, themed floors, Wardens that don't repeat, golden enemies, and the ground follows the land.
// (2026-12-24, the user: "the tower is lack luster not alot of enemies they look to be the same amount spawns each round"): it was 5
// monsters, one more every two floors, in one trickle. Now 10 on floor 1, growing to 24, in two or three waves from all sides, and the
// floors take turns (TOWER_KINDS): a horde, a swarm of small ones, casters, elites, an ambush all at once, a treasure floor. A boss
// floor's Warden brings guards, and more of them at half its health.
const TOWER_KINDS = {
  horde:   { name: 'HORDE', n: 1 },
  swarm:   { name: 'SWARM', n: 1.35, hp: 0.5, atk: 0.75, scale: 0.82, ms: 130 },
  casters: { name: 'CASTERS', n: 0.9, casters: true },
  ambush:  { name: 'AMBUSH', n: 1, ms: 40, waves: 2 },
  elites:  { name: 'ELITES', n: 0.6, elite: 0.35 },
  hoard:   { name: 'TREASURE HOARD', n: 0.8, gold: 5, elite: 0.1 },
};
const TOWER_TURNS = ['horde', 'swarm', 'casters', 'ambush', 'elites', 'swarm', 'horde', 'hoard'];
const towerKindKey = f => TOWER_TURNS[(f - 1 - Math.floor((f - 1) / TOWER.boss)) % TOWER_TURNS.length];
// (the kind behind the gate you walked through, Rf.kd: abyss.js; else the floors take turns)
const towerKind = f => { const Rf = window.GAME && GAME.world && GAME.world.rift; return (Rf && Rf.tower && Rf.floor === f && TOWER_KINDS[Rf.kd]) || TOWER_KINDS[towerKindKey(f)]; };
const TOWER = { base: 10, perFloors: 0.75, maxMon: 24, alive: 13, alivePhone: 10, clearG: 40, elite: { hp: 2.2, atk: 1.25, scale: 1.28 }, hpStep: 0.15, atkStep: 0.08, boss: 5, bossHp: 6, bossScale: 1.8, gap: 1800, heal: 0.3, spawnMs: 260, tint: '#4a2a90', col: '#c8a0ff', seasonPts: 5, pill: { x: 6, y: VH - 94, w: 74, h: 14 } };
const towerOf = pr => pr.tower || (pr.tower = { best: 0 });
// (2026-12-31: no going back down, but a hero who has Regressed since their best was made is weak again: the floor their dummy test finds is
// offered then, for shards; its PERMANENT stats were won already. rg: how many Regressions they had when the best was made)
const towerWeak = pr => { const T2 = towerOf(pr), n = (pr.regress && pr.regress.n) || 0; if (T2.rg == null) T2.rg = n; return n > T2.rg; };
const towerZone = f => Math.floor((f - 1) / 8) % ZONES.length;   // (past the last land the climb goes round again; the desert for ever before, 2026-12-28)
const towerRank = f => Math.min(9, Math.floor((f - 1) / 4));
const towerBoss = f => f % TOWER.boss === 0;
// (since 2026-12-28 the climb starts from the season's own best: abyssseason.js)
const towerTop = pr => (typeof abSeasonBest === 'function' ? abSeasonBest(pr) : towerOf(pr).best);
const towerCheckpoint = pr => Math.min(9996, Math.floor(towerTop(pr) / TOWER.boss) * TOWER.boss + 1);   // (floor 10,000 is the top: abyss.js AB.top)
function towerMenu() { return { type: 'tower', cur: 0, scroll: 0 }; }
function towerRows(pr) {
  const best = towerOf(pr).best, cp = towerCheckpoint(pr), rows = cp > 1 ? [] : [{ floor: 1, icon: ITEM2_BASE + 1026, name: 'Enter at Floor 1', sub: 'Choose your paths to the top · every fifth floor is a boss', right: 'GO', rightCol: '#8fffb0' }];   // (2026-12-31, the user: "you cant go back in the tower: example, made to 1000 floor and start back to 1 for more stat points etc i want to prevent that")
  if (cp > 1) rows.unshift({ floor: cp, icon: ITEM2_BASE + 1042, name: `Enter at Floor ${cp}`, sub: `Your checkpoint · your best is Floor ${towerTop(pr)}`, right: 'GO', rightCol: '#ffd27a' });
  if ((abOf(pr).merch || 0) > 0) rows.push({ merch: abOf(pr).merch, icon: goldIcon('jewel'), name: 'Visit the merchant floor', sub: `Gold level cards and the Goldspark set · ${abOf(pr).jw} Abyssal Jewel${abOf(pr).jw === 1 ? '' : 's'}`, right: 'GO', rightCol: '#e0c8ff' });
  if (typeof abBoardMenu === 'function') rows.push({ board: true, icon: ITEM2_BASE + 1032, name: `Season board · ${abSeasonName()}`, sub: `Your best this season: Floor ${towerTop(pr)} · of all time: Floor ${best}`, right: 'LOOK', rightCol: '#ffd27a' });
  rows.push({ notes: true, icon: ITEM2_BASE + 1026, name: 'Odo’s notes', sub: `The old hunter’s story so far · ${apNotes(pr).length} of ${Object.keys(AP_STORY).length} found`, right: 'READ', rightCol: '#ffd27a' });
  return rows;
}
function updateTowerMenu(game, m) {
  const rows = towerRows(game.profile), nav = panelNav(m, rows.length, 0);
  if (nav.back || hit('KeyU')) { game.closeMenu(); return; }
  if (nav.ok && rows[m.cur]) { const r = rows[m.cur]; if (r.board) { game.openMenu(abBoardMenu()); return; } if (r.notes) { game.openMenu({ type: 'abnotes', cur: Math.max(0, apNotes(game.profile).length - 1), scroll: Math.max(0, apNotes(game.profile).length - 6) }); return; } game.closeMenu(); if (r.merch) { enterTower(game, r.merch, true); abMerchant(game, game.world, true); } else enterTower(game, r.floor); }
}
function drawTowerMenu(game, m, now) {
  const best = towerTop(game.profile), A = abOf(game.profile);
  panelMenu(m, { info: `Abyssal Shards ${fmtN(A.sh)} of ${fmtN(AB.jewel)} · Abyssal Jewels ${A.jw}`, title: `ABYSS TOWER · BEST FLOOR ${best}`, rows: towerRows(game.profile), empty: '', keys: 'Arrows choose · Enter climb · Esc close' }, now);
}
function enterTower(game, floor, quiet) {   // (quiet: no floor is started, abyss.js abMerchant follows)
  const outside = game.world, p = outside.player, from = { x: p.x, y: p.y }, z = towerZone(floor), w = abWorld(floor);   // (one stone hall since 2026-12-28, abyss.js; each land's tinted field before)
  w.rift = { tower: true, floor, kills: 0, left: 0, spawnT: 400, gap: 0, zone: z, t: 1 };
  w.name = 'Abyss Tower';
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)), sx = AB.start.x, sy = AB.start.y;
  outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = from;
  w.onKill = m => { onMonsterKill(game, w, m); w.rift.kills++; };
  w.onPlayerDown = () => { game.toast(`The tower throws you out · you reached Floor ${w.rift.floor}`, '#c8a0ff'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w; AB.fade = performance.now();
  if (!quiet) towerFloor(game, w);
}
function towerFloor(game, w) {
  const Rf = w.rift, f = Rf.floor; Rf.spawnT = 500; Rf.gap = 0;
  // (the waves are set out on the first tick, after online co-op has added its share to Rf.left: netdungeon.js)
  Rf.total = null; Rf.wave = 0; Rf.waveLeft = 0; Rf.bossOut = false; Rf.bossN = 0; Rf.hurt = false; Rf.shF = 0; w.towerBossA = null;
  const bs = towerBoss(f) ? (Rf.bsPick || (Rf.bsPick = abWardens(game, w, f)[0])).length : 0;
  Rf.left = towerBoss(f) ? bs + Math.min(10, 4 + Math.floor(f / TOWER.boss)) : Math.max(4, Math.min(TOWER.maxMon, Math.round((TOWER.base + (f - 1) * TOWER.perFloors) * towerKind(f).n)));
  towerPlan(game, w);   // (towermix.js)
  game.toast(towerBoss(f) ? `FLOOR ${f} · ${bs > 1 ? bs + ' BOSSES' : 'BOSS'}` : `FLOOR ${f} · ${towerTitle(Rf)}`, TOWER.col);
}
function towerSpawn(w) {
  const p = w.player, Rf = w.rift, f = Rf.floor, P = w.tplan || towerPlan(window.GAME, w), M = w.map, room = apInRoom(w), boss = towerBoss(f) && !Rf.bossOut && !room, K = apKindNow(w, towerBoss(f) ? TOWER_KINDS.horde : towerKind(f)), slot = Rf.slot = (Rf.slot || 0) + 1;
  for (let k = 0; k < 40; k++) {
    // (round you in turn, from every side; a spot that is blocked is tried anywhere)
    const a = k < 6 ? slot * 2.4 + k * 0.3 : Math.random() * Math.PI * 2, d = rand(95, 170), at = apSpot(w, k), x = at ? at.x : p.x + Math.cos(a) * d, y = at ? at.y : p.y + Math.sin(a) * d * 0.7;   // (in the room you fight in: abysspath.js)
    if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const lead = !boss && !room && P.lead && !P.leadOut, gold = !boss && !lead && towerGolden(w), elite = lead || (!boss && !gold && K.elite && Math.random() < K.elite), bn = boss ? Rf.bossN || 0 : 0, sp = boss ? P.bosses[bn].sp : lead ? P.lead : pick(P.cast), m = makeMonster(sp, towerRank(f), x, y), hp = 1 + f * TOWER.hpStep;
    m.maxHp = m.hp = Math.round(m.maxHp * hp * (boss ? TOWER.bossHp : elite ? TOWER.elite.hp : K.hp || 1)); m.atk *= (1 + f * TOWER.atkStep) * (boss ? 1 : elite ? TOWER.elite.atk : K.atk || 1);
    if (!boss) m.scale = (m.scale || 1) * (elite ? TOWER.elite.scale : K.scale || 1);
    if (elite) Object.assign(m, { heavy: true, shiny: true, label: `${lead ? 'Captain' : 'Elite'} ${(SPECIES[sp] || {}).name || ''}`.trim() });
    if (lead) { P.leadOut = true; m.elite = null; m.eliteRoll = true; m.foeRole = null; }   // (it keeps its captain's name)
    if (gold) towerGild(w, m);
    m.home = { x, y }; m.dir = dirTo(p.x - x, p.y - y); m.aggro = true;
    if (boss) { const Q = P.bosses[bn]; m.maxHp = m.hp = Math.round(m.maxHp * Q.k[0] * Q.hp); m.atk *= Q.k[1] * Q.atk; }   // (a slighter one is made as strong as the land's strongest)
    if (boss) Object.assign(m, { boss: true, scale: TOWER.bossScale, heavy: true, label: P.bosses.length > 1 ? `Warden ${(SPECIES[sp] || {}).name || ''}`.trim() : `Warden of Floor ${f}`, shiny: true, abShare: P.bosses[bn].hp }), giveWildKit(m), abBossCards(m, P.bosses[bn].cards), Rf.bossN = bn + 1, Rf.bossOut = Rf.bossN >= P.bosses.length, w.towerBossA = m;   // (each Warden: abyss.js)
    if (elite) m.abEl = true;
    w.actors.push(m);
    for (let i = 0; i < 8; i++) w.particles.push({ x, y: y - 10, vx: rand(-40, 40), vy: rand(-60, -10), t: 0, life: 380, col: i % 2 ? TOWER.col : '#302014', size: 2, puff: true });
    return true;
  }
  return false;
}
// a floor's pay, the first time it is cleared
function towerCleared(game, w) {
  const pr = game.profile, T2 = towerOf(pr), f = w.rift.floor, p = w.player;
  for (const d of w.drops) if (d.kind === 'card' || d.kind === 'gear' || d.kind === 'goods') game.pickup(d);
  w.drops = [];
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * TOWER.heal); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * TOWER.heal);
  { const gg = Math.round(TOWER.clearG * (1 + f * 0.25) * (towerBoss(f) ? 3 : towerKind(f).gold || 1)); pr.gold = (pr.gold || 0) + gg; floatText(w, p.x, p.y - 46, `+${gg} G`, '#ffd23f', 9); }   // (gold for every floor cleared, five times as much on a treasure floor)
  const firstEver = f > T2.best;   // (a season's new best pays again: everyone climbs from floor 1, abyssseason.js)
  if (f > towerTop(pr)) {
    if (firstEver) T2.best = f; abSeasonUp(game, f); const coins = 1 + Math.floor(f / TOWER.boss); pr.coins = (pr.coins || 0) + coins; seasonGain(game, TOWER.seasonPts);
    if (towerBoss(f)) { const sh = AB.first * abMul(f); abGain(game, sh); w.rift.shAll = (w.rift.shAll || 0) + sh; game.toast(`FLOOR ${f} CLEARED · new best · +${coins} coins and ${fmtN(sh)} shards`, '#ffd23f'); }   // (a card till 2026-12-28: the Abyss gives shards)
    else game.toast(`Floor ${f} cleared · new best · +${coins} coin${coins > 1 ? 's' : ''}`, TOWER.col);
    game.save();
  }
  w.rings.push({ x: p.x, y: p.y, r: 40, t: 0, col: TOWER.col }, { x: p.x, y: p.y, r: 24, t: -120, col: '#ffffff' });
}
function updateTower(game, w, dt) {
  const Rf = w.rift;
  if (Rf.failed) return;
  abRain(w, dt);
  if (Rf.ph) { abPhase(game, w, dt); return; }
  if (apStep(game, w, dt)) return;   // (the walk between fights: abysspath.js)
  if (Rf.gap > 0) {
    Rf.gap -= dt;
    if (Rf.gap <= 0) abOpen(game, w);   // (the gates open: abyss.js)
    return;
  }
  const f = Rf.floor, B = towerBoss(f) && !apInRoom(w), K = apKindNow(w, towerKind(f)), alive = w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a)).length;   // (rdWait: a pack on the road that hasn't seen you, towerroad.js)
  if (Rf.total == null) { Rf.total = Rf.left; Rf.wave = 0; Rf.waveLeft = 0; Rf.waves = B ? 2 : K.waves || (f < 6 ? 2 : 3); }
  // the next wave: once two or fewer are left of the last one; a boss floor's second when the Warden is at half health
  const bosses = B ? w.actors.filter(a => a.kind === 'monster' && a.boss && !a.dead) : [], next = Rf.wave === 0 || (B ? Rf.bossOut && bosses.every(b => b.hp < b.maxHp * 0.5) : alive <= 2);
  if (Rf.left > 0 && Rf.waveLeft <= 0 && Rf.wave < Rf.waves && next) {
    Rf.wave++; Rf.waveLeft = Rf.wave >= Rf.waves ? Rf.left : Math.min(Rf.left, B ? 2 + ((Rf.bsPick || []).length || 1) : Math.ceil(Rf.total / Rf.waves)); Rf.slot = randi(0, 20); if (Rf.wave > 1) Rf.spawnT = 700;
    if (Rf.wave > 1) { floatText(w, w.player.x, w.player.y - 58, B ? 'MORE GUARDS!' : `WAVE ${Rf.wave} OF ${Rf.waves}`, TOWER.col, 11); w.rings.push({ x: w.player.x, y: w.player.y, r: 90, t: 0, col: TOWER.col }); }
  }
  const cap = (typeof TOUCH !== 'undefined' && TOUCH.on ? TOWER.alivePhone : TOWER.alive) + apSwarm(w);
  if (Rf.waveLeft > 0 && (Rf.spawnT -= dt) <= 0 && alive < cap) { Rf.spawnT = K.ms && !B ? K.ms : TOWER.spawnMs; if (towerSpawn(w)) { Rf.left--; Rf.waveLeft--; } return; }
  if (Rf.left <= 0 && !w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a))) { if (apWon(game, w)) return; towerCleared(game, w); Rf.gap = TOWER.gap; }
}
function drawTowerOverlay(w, now) {
  const Rf = w.rift, alive = Rf.left + w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a)).length, C = TOWER.col, ph = typeof TOUCH !== 'undefined' && TOUCH.on, H = ph ? 66 : 82;   // (narrower on a phone: its two menu buttons stand beside it)
  ctx.fillStyle = 'rgba(30,20,13,0.75)'; rrect(ctx, VW / 2 - H, 8, H * 2, 34, 8); ctx.fill();
  ctx.strokeStyle = C; ctx.lineWidth = 1; rrect(ctx, VW / 2 - H + 0.5, 8.5, H * 2 - 1, 33, 8); ctx.stroke();
  { const tt = Rf.m ? 'REST' : towerBoss(Rf.floor) ? 'BOSS' : towerTitle(Rf), full = 'ABYSS TOWER · ' + tt; text(textW(full, 7) < H * 2 - 8 ? full : tt, VW / 2, 16, '#e0d0ff', 7); }
  if (Rf.m) { text('MERCHANT FLOOR', VW / 2, 30, '#ffd23f', 11); return; }
  if (Rf.wave && Rf.waves > 1 && !(Rf.gap > 0) && !Rf.ph && !(Rf.pt && !Rf.pt.fight)) text(`${ph ? '' : 'wave '}${Rf.wave}/${Rf.waves}`, VW / 2 - H + 7, 35, '#d8c8ff', 7, 'left');
  // (the floor number shrinks a little when the count beside it needs the room: 42 zombies on a phone)
  const say = Rf.gap > 0 || Rf.ph ? 'cleared!' : Rf.pt && !Rf.pt.fight ? '' : `${alive} left`, fl = `FLOOR ${Rf.floor}`; let fz = 13; while (fz > 9 && say && textW(fl, fz) / 2 + 4 > H - 7 - textW(say, 7)) fz -= 0.5;
  text(fl, VW / 2, 29, towerBoss(Rf.floor) ? '#ffd25a' : '#ffffff', fz);
  text(say, VW / 2 + H - 7, 35, '#d8c8ff', 7, 'right');
}
function drawTowerPill(game, now) {
  const P = TOWER.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, TOWER.col, `U: Tower ${towerTop(pr)}`, '#e0d0ff');   // (hud.js)
}

;
// ==== js/collection.js ====
'use strict';
// CARD SETS: own one card of every monster from a zone, at any rank, and that zone's set is complete for good, with a
// lasting bonus to your stats. Cards in Storage count, and discarding one later takes nothing back. Open it with O.
// pr.sets = { zone: true }.
const SETS = {
  bonus: [{ name: 'Fields Set', hp: 0.05, text: '+5% max HP' }, { name: 'Grove Set', atk: 0.05, text: '+5% ATK' }, { name: 'Depths Set', crit: 5, text: '+5% crit' }, { name: 'Abyss Set', hp: 0.08, atk: 0.08, text: '+8% max HP and ATK' }],
  every: 120, pill: { x: 6, y: VH - 110, w: 74, h: 14 }, col: '#9fd8ff',
};
const setMobs = z => ZONES[z].mobs.filter(id => D.monsters[id]);
function setOwned(pr) { return new Set([...(pr.cards || []), ...((pr.storage || {}).cards || [])].map(c => c.sp)); }
const setsDone = pr => SETS.bonus.filter((_, z) => pr.sets && pr.sets[z]).length;
function collectionStats(pr, st) {
  SETS.bonus.forEach((B, z) => {
    if (!pr.sets || !pr.sets[z]) return;
    if (B.hp) st.hp = Math.round(st.hp * (1 + B.hp));
    if (B.atk) st.atk = Math.round(st.atk * (1 + B.atk) * 10) / 10;
    if (B.crit) st.crit = (st.crit || 0) + B.crit;
  });
}
// checked every couple of seconds (daily.js)
function collectionTick(game) {
  game.setT = (game.setT || 0) + 1; if (game.setT < SETS.every) return; game.setT = 0;
  const pr = game.profile, own = setOwned(pr); pr.sets = pr.sets || {};
  SETS.bonus.forEach((B, z) => {
    if (pr.sets[z] || !setMobs(z).every(id => own.has(id))) return;
    pr.sets[z] = true; game.refreshPlayer(); game.toast(`CARD SET COMPLETE: ${B.name} · ${B.text}, for good!`, '#ffd25a'); game.save();
  });
}
function setsMenu() { return { type: 'sets', cur: 0, scroll: 0 }; }
function setRows(pr) {
  const own = setOwned(pr);
  return SETS.bonus.map((B, z) => {
    const mobs = setMobs(z), miss = mobs.filter(id => !own.has(id)), done = pr.sets && pr.sets[z];
    return { icon: ITEM2_BASE + 1041, name: `${B.name} · ${B.text}`, sub: done ? `Complete · ${ZONES[z].name}` : `Missing: ${miss.slice(0, 4).map(id => SPECIES[id].name).join(', ')}${miss.length > 4 ? ` +${miss.length - 4} more` : ''}`, right: done ? 'DONE' : `${mobs.length - miss.length}/${mobs.length}`, rightCol: done ? '#8fffb0' : '#ffd27a' };
  });
}
function updateSets(game, m) { const nav = panelNav(m, SETS.bonus.length, 0); if (nav.back || nav.ok || hit('KeyO')) game.closeMenu(); }
function drawSets(game, m, now) {
  panelMenu(m, { title: `CARD SETS · ${setsDone(game.profile)} OF ${SETS.bonus.length}`, rows: setRows(game.profile), empty: '', keys: 'One card of every monster in a zone, at any rank · Esc close' }, now);
}
function drawSetsPill(game, now) {
  const P = SETS.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, SETS.col, `O: Sets ${setsDone(pr)}/${SETS.bonus.length}`, '#d8f0ff');   // (hud.js)
}

;
// ==== js/sites.js ====
'use strict';
// SITES: small scenes scattered through every area of the Wilds, so there is always something ahead to walk to. They are
// built from the game's own art and placed from the world seed, so the same hero finds them in the same spots. A site is
// one of three kinds: a CACHE holds a chest, a CAMP holds a pack of monsters and a leader with a chest once they fall, and
// a RUIN is only there to look at. A cache or camp comes back each real day (pr.sites[key] = the day it was done).
// Items are as in landmarks.js: [bank, frame, x, y], in tiles from the piece's top-left, at the sprite's bottom centre.
const SITES = {
  perArea: 3, tries: 6, chestAt: [5, 4], campR: 320, packs: [4, 6], leaderHp: 3, leaderScale: 1.25, respawnDist: 2600, seasonPts: 10, weights: { cache: 0.4, camp: 0.4 },
  pieces: [
    [{ name: 'Abandoned Camp', w: 10, h: 6, items: [[5, 0, 2.5, 4], [59, 0, 7.5, 5], [42, 0, 8, 2.5]] }, { name: 'Old Ruin', w: 10, h: 6, items: [[68, 2, 2, 3], [68, 1, 8, 3], [75, 0, 2, 6]] }, { name: 'Wayside Shrine', w: 10, h: 6, items: [[60, 0, 2, 5.5], [60, 0, 8, 5.5], [55, 11, 8, 2.5]] }],
    [{ name: 'Spirit Stones', w: 10, h: 6, items: [[201, 0, 2, 5.5], [201, 1, 5, 2.5], [201, 0, 8, 5.5]] }, { name: 'Forgotten Tomb', w: 10, h: 6, items: [[298, 0, 2, 3], [298, 0, 8, 3], [285, 0, 2, 6]] }, { name: 'Dead Hollow', w: 10, h: 6, items: [[248, 1, 2, 5], [60, 0, 8, 3.5], [60, 0, 8, 6]] }],
    [{ name: 'Slag Heap', w: 10, h: 6, items: [[293, 0, 2, 5.5], [293, 1, 8, 5.5], [272, 4, 5, 2.5]] }, { name: 'Bone Field', w: 10, h: 6, items: [[247, 4, 2, 3], [247, 5, 8, 3], [29, 0, 2, 6]] }, { name: 'Broken Hall', w: 10, h: 6, items: [[33, 2, 2, 3], [33, 6, 8, 3], [29, 1, 8, 6]] }],
    [{ name: 'Frost Shrine', w: 10, h: 6, items: [[264, 0, 2, 4], [264, 7, 5, 2], [264, 0, 8, 4]] }, { name: 'Snowed-in Hut', w: 10, h: 6, items: [[41, 1, 3, 3.5], [42, 1, 8, 5.5], [40, 1, 1, 6]] }, { name: 'Ice Ruin', w: 10, h: 6, items: [[265, 1, 5, 2.5], [264, 15, 2, 6], [264, 15, 8, 6]] }],
  ],
};
const SITE_PLAN = {};
// (2026-12-21, the user: "fix monster camp by safe point") travelling to a waystone dropped you beside a camp's pack (Pinewood Trail,
// Witchlight Glade). A camp is never pitched within SITES.stoneGap px of a waystone (safe points and the area 5 / area 10 stones):
// that day it is a quiet cache instead. The stones are worked out here before the sites go in, then forgotten, so their real places
// (worked out later, around the pieces) are not changed; the few tiles between the two are far inside the gap.
SITES.stoneGap = 560;
function siteStones(w) {
  const keep = [w.safePts, w.midStones], out = [];
  try { if (typeof safePoints === 'function') out.push(...safePoints(w).filter(Boolean)); if (typeof midStones === 'function') out.push(...midStones(w)); } catch (e) {}
  w.safePts = keep[0]; w.midStones = keep[1];
  return out;
}
const siteByStone = (stones, at, L) => { const x = (at[0] + L.w / 2) * T, y = (at[1] + L.h / 2) * T; return stones.some(S => Math.hypot(S.x - x, S.y - y) < SITES.stoneGap); };
const sitePieces = z => SITES.pieces[z] || (z === 4 ? SITES.pieces[2].slice(1) : null);
function planSites(w) {
  const r = seededRng(typeof wdSeed === 'function' ? wdSeed(0x517E) : (WORLD_SEED ^ 0x517E) >>> 0), out = [], stones = siteStones(w);   // (2026-12-20, wildsdaily.js: a new day's spots and kinds)
  REGIONS.forEach((R, ri) => {
    if (R.zone == null || R.zone < 0 || R.town || isGoddessTown(R)) return;
    // (the Sunscorch Desert has no pieces of its own: its rooms take the bone field and the broken hall)
    const taken = [], P = sitePieces(R.zone); if (!P) return;
    // (an area with rooms off its road, worldgen.js POCKETS: each camp, cache and ruin room gets its piece, in the middle of the room;
    // the room takes the piece's name for its banner, world.js pocketBanner)
    const M = regMap(R);
    if (M && M.pockets && M.pockets.length) {
      M.pockets.forEach((q, n) => {
        if (q.kind === 'den') return;
        const i = Math.floor(r() * P.length), L = P[i];
        const at = [R.ox + q.x0 + Math.floor((q.x1 - q.x0 + 1 - L.w) / 2), R.oy + q.y0 + Math.floor((q.y1 - q.y0 + 1 - L.h) / 2)];
        // (2026-12-20: a room's kind is picked again each day, camp, cache or ruin; its banner follows, world.js POCKET_SUB)
        if (q.kind0 === undefined) q.kind0 = q.kind;
        const kq = r(); q.kind = kq < SITES.weights.cache ? 'cache' : kq < SITES.weights.cache + SITES.weights.camp ? 'camp' : 'ruin';
        if (q.kind === 'camp' && siteByStone(stones, at, L)) q.kind = 'cache';   // (no camp beside a waystone)
        q.name = L.name; out.push({ key: `${ri}:${n}`, ri, i, at, kind: q.kind });
      });
      return;
    }
    for (let n = 0; n < SITES.perArea; n++) {
      const i = Math.floor(r() * P.length), L = P[i], q = r(); let kind = q < SITES.weights.cache ? 'cache' : q < SITES.weights.cache + SITES.weights.camp ? 'camp' : 'ruin';
      for (let t = 0; t < SITES.tries; t++) {
        const at = landmarkSpot(w, R, L, r); if (!at) break;
        const near = p => taken.some(a => Math.abs(a[0] - p[0]) < L.w + 2 && Math.abs(a[1] - p[1]) < L.h + 2); if (near(at.was || at)) continue;
        if (kind === 'camp' && siteByStone(stones, at, L)) kind = 'cache';   // (no camp beside a waystone)
        taken.push(at.was || at); out.push({ key: `${ri}:${n}`, ri, i, at, kind }); break;
      }
    }
  });
  return out;
}
function placeSites(w) {
  const pk = WORLD_SEED + ':' + (typeof wdDay === 'function' ? wdDay() : 0), plan = SITE_PLAN[pk] || (SITE_PLAN[pk] = typeof lmSearch === 'function' ? lmSearch(() => planSites(w)) : planSites(w)), pr = window.GAME && GAME.profile, today = dayNo(), done = (pr && pr.sites) || {};
  w.sites = [];
  // (2026-12-03, lag report HF5FUT: each of the ~130 pieces used to look through all ~36,000 objects of the Wilds for the ones making
  // way for it, ~150 ms in all on a PC. Now the ground of every piece is known first, each object is checked only against the pieces
  // near it (columns of SITE_BIN px), and the result is the same as placing the pieces one by one (landmarkPlace): an object that was
  // there before makes way if any piece covers it; one a piece put in makes way only for a piece placed after it; the rest keep
  // their order)
  const rects = plan.map(S => { const R = REGIONS[S.ri]; return lmRect(S.at[0], S.at[1], sitePieces(R.zone)[S.i]); });
  const bins = new Map();
  rects.forEach((r, k) => { for (let b = Math.floor(r[0] / SITE_BIN); b <= Math.floor(r[2] / SITE_BIN); b++) { if (!bins.has(b)) bins.set(b, []); bins.get(b).push(k); } });
  const goneFrom = (o, from) => { const ks = bins.get(Math.floor(o.x / SITE_BIN)); if (!ks) return false; for (const k of ks) if (k >= from && lmGone(o, rects[k])) return true; return false; };
  w.objects = w.objects.filter(o => !goneFrom(o, 0));
  const putBy = new Map();
  plan.forEach((S, k) => {
    const R = REGIONS[S.ri], L = sitePieces(R.zone)[S.i], [rx, ry] = S.at, cx = (rx + SITES.chestAt[0]) * T, cy = (ry + SITES.chestAt[1]) * T;
    const n0 = w.objects.length;
    landmarkAdd(w, R, rx, ry, L, R.zone, true);
    for (let i = n0; i < w.objects.length; i++) putBy.set(w.objects[i], k);
    if (done[S.key] === today || S.kind === 'ruin') return;
    if (S.kind === 'cache') siteChest(w, S.key, cx, cy, false);
    else w.sites.push({ key: S.key, R, x: cx, y: cy, up: false, name: L.name });
  });
  w.objects = w.objects.filter(o => !putBy.has(o) || !goneFrom(o, putBy.get(o) + 1));
  w._grid = null;
}
const SITE_BIN = 1024;
function siteChest(w, key, x, y, lit) {
  const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]); if (!o) return;
  Object.assign(o, { siteKey: key, campChest: lit }); w.objects.push(o); w._grid = null;
}
function siteDone(game, key) { const pr = game.profile; pr.sites = pr.sites || {}; pr.sites[key] = dayNo(); game.save(); }
// a chest of ours was opened (rifts.js chestOpened)
const siteChestOpened = (game, o) => { if (o.siteKey) siteDone(game, o.siteKey); };
function campSpawn(w, C) {
  const Z = ZONES[C.R.zone], pool = Z.mobs.filter(id => D.monsters[id]), sp = pool[(C.R.ox + C.R.oy * 3 + C.key.length) % pool.length], rank = areaRank(C.R), n = randi(SITES.packs[0], SITES.packs[1]);
  C.up = true;
  for (let i = 0; i <= n; i++) {
    const at = findOpen(w, C.x + rand(-44, 44), C.y + rand(-26, 26)), lead = i === n, m = makeMonster(lead ? pool[(C.key.length + 3) % pool.length] : sp, Math.min(9, rank + (lead ? 1 : 0)), at.x, at.y);
    Object.assign(m, { region: C.R.zone, area: 'site', camp: C.key, home: { x: at.x, y: at.y }, dir: randi(0, 3) });
    if (lead) { m.maxHp = m.hp = Math.round(m.maxHp * SITES.leaderHp); m.scale = (m.scale || 1) * SITES.leaderScale; m.heavy = true; m.label = 'Camp Leader'; }
    w.actors.push(m);
  }
}
// each world frame (daily.js): a camp wakes as you come near, and its chest appears when the last of it falls
function siteTick(game, w) {
  const p = w.player; if (!w.sites || !p || w.interior) return;
  for (const C of w.sites) {
    if (C.gone) continue;
    const d = Math.hypot(C.x - p.x, C.y - p.y);
    if (!C.up) { if (d < SITES.campR) campSpawn(w, C); continue; }
    if (w.actors.some(a => a.camp === C.key && !a.dead && !a.remove)) continue;
    if (d > SITES.respawnDist) { C.up = false; continue; }
    C.gone = true; siteChest(w, C.key, C.x, C.y, true); seasonGain(game, SITES.seasonPts);
    w.rings.push({ x: C.x, y: C.y, r: 40, t: 0, col: '#ffd25a' }, { x: C.x, y: C.y, r: 24, t: -120, col: '#ffffff' });
    game.toast(`${C.name} cleared! A chest is waiting`, '#ffd25a');
  }
}

;
// ==== js/animals.js ====
'use strict';
// ANIMALS: herds that graze and wander through the Wilds, and a few at the Hearthvale farm, so the land feels lived in.
// They trot out of your way, and nothing fights them until you lead one. Press Enter beside a wild one to lead it: it follows you, enemies hunt it for as long as you lead it, you can't teleport with it, and the
// butcher's cottage beside the farm turns the ones you bring into meat (cow 6, pig 4, sheep and llama 3, chicken 1). "LPC style farm animals" by Daniel Eddeland
// (daneeklu, OpenGameArt, CC-BY 3.0, assets/animals-LICENSE.txt). Each sheet is 4 × 4 cells, rows facing up, left, down, right.
const ANIMALS = {
  kinds: { chicken: { cell: 32, foot: [27, 29, 28, 29], spd: 26, scale: 0.5, space: 11 }, cow: { cell: 128, foot: [112, 89, 104, 89], spd: 16, scale: 0.7, space: 27 }, llama: { cell: 128, foot: [94, 92, 93, 92], spd: 22, scale: 0.55, space: 19 }, pig: { cell: 128, foot: [91, 84, 92, 84], spd: 20, scale: 0.6, space: 19 }, sheep: { cell: 128, foot: [89, 82, 89, 82], spd: 20, scale: 0.6, space: 19 } },
  zones: [['cow', 'sheep', 'pig', 'chicken'], ['sheep', 'pig', 'chicken'], ['llama'], ['sheep', 'llama']],
  farm: [['cow', 1], ['sheep', 2], ['pig', 1], ['chicken', 4]],
  // (herds and size: half as many wild animals since 2026-12-25, the user: too many in the Wilds; about 10 an area before, 5 now)
  herds: [1, 2], size: [3, 4], leash: 90, flee: 46, span: 1, drop: 3, every: 1000, walkMs: 170, eatMs: 260, row: [0, 3, 2, 1], lead: { max: 3, reach: 44, gap: 26, snap: 340, speed: 1.35, start: 10, stride: 3, turn: 1.4, aggro: 420, life: { cow: 0.8, pig: 0.5, sheep: 0.5, llama: 0.5, chicken: 0.25 } }, meat: { cow: 6, pig: 4, sheep: 3, llama: 3, chicken: 1 }, butcher: { src: 'assets/butcher.png', w: 46, h: 50, foot: 47, reach: 56, dx: 56, shakeMs: 500 }, part: 34, farmGap: 62, farmUp: 62, farmLeash: 34, plot: [30, 26],
};
const animalSrc = (k, a) => `assets/animals/${k}_${a}.png`;
function addAnimal(w, k, x, y, home, leash) { w.animals.push({ k, x, y, dir: randi(0, 3), act: 'eat', t: rand(0, 3000), left: rand(800, 3000), home: home || { x, y }, leash: leash || ANIMALS.leash }); }
function herdAt(w, R) {
  const kinds = ANIMALS.zones[R.zone]; if (!kinds) return;
  for (let h = 0, n = randi(ANIMALS.herds[0], ANIMALS.herds[1]); h < n; h++) for (let t = 0; t < 40; t++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T; if (!mapReach(w.map, x, y) || w.blocked(x, y)) continue;
    const k = pick(kinds), home = { x, y };
    for (let i = 0, m = randi(ANIMALS.size[0], ANIMALS.size[1]), gap = ANIMALS.kinds[k].space * 2.4; i < m; i++) { const at = findOpen(w, x + (i % 3 - 1) * gap + rand(-5, 5), y + (Math.floor(i / 3) - 0.5) * gap * 0.8 + rand(-4, 4)); addAnimal(w, k, at.x, at.y, home); }
    break;
  }
}
function animalsInit(w) {
  w.animals = []; w.herded = {}; w.animalT = 0;
  const plots = farmPlots().filter(c => c.town == null), cx = plots.reduce((s, c) => s + c.x, 0) / plots.length, top = Math.min(...plots.map(c => c.y)), kinds = ANIMALS.farm.flatMap(([k, n]) => Array(n).fill(k));
  kinds.forEach((k, i) => { const at = findOpen(w, cx + (i - (kinds.length - 1) / 2) * ANIMALS.farmGap, top - ANIMALS.farmUp + (i % 2) * 14); addAnimal(w, k, at.x, at.y, { x: at.x, y: at.y }, ANIMALS.farmLeash); const A = w.animals[w.animals.length - 1]; A.farm = true; A.yardKey = `f${i}`; });
  butchersOf(w);
}
// every town's butcher (2026-12-05): Hearthvale's cottage door (worldgen.js VILLAGE.butcher) and each outpost's (world.js OUTPOSTS[i].butcher).
// w.butcher is the one you stand at (nearButcher), Hearthvale's until then. Made once a world, the first time anyone asks (butcher.js
// asks as the world is built, to put each butcher at his door).
function butchersOf(w) {
  if (w.butchers) return w.butchers;
  const at = findOpen(w, TOWN_OX + VILLAGE.butcher[0] * T + 8, TOWN_OY + VILLAGE.butcher[1] * T + 8); w.butcher = { x: at.x, y: at.y, t: 0, town: null };
  w.butchers = [w.butcher];
  for (const O of OUTPOSTS) if (O.butcher) { const b = findOpen(w, O.butcher.x, O.butcher.y + 8); w.butchers.push({ x: b.x, y: b.y, t: 0, town: O.i }); }
  return w.butchers;
}
// farm plots are for crops: animals walk round them
const animalOnPlot = (x, y) => inTown(x) && farmPlots().some(c => c.town !== DIM && Math.abs(c.x - x) < ANIMALS.plot[0] && Math.abs(c.y - y) < ANIMALS.plot[1]);
// animals keep their distance: anyone too close steps aside and turns away
function animalSpace(w, A, dt) {
  const K = ANIMALS.kinds[A.k];
  for (const B of w.animals) {
    if (B === A) continue;
    const gap = K.space + ANIMALS.kinds[B.k].space, dx = A.x - B.x, dy = (A.y - B.y) * 1.3; if (Math.abs(dx) > gap || Math.abs(dy) > gap) continue;
    const d = Math.hypot(dx, dy) || 1; if (d >= gap) continue;
    const s = ANIMALS.part * dt / 1000, ux = dx ? dx / d : (A.home.x % 2 ? 1 : -1), uy = dy / d, nx = A.x + ux * s, ny = A.y + uy * s;
    if (!w.blocked(nx, ny) && mapReach(w.map, nx, ny) && !animalOnPlot(nx, ny)) { A.x = nx; A.y = ny; }
    if (A.act === 'walk') { A.dir = dirTo(dx, dy); }
  }
}
const animalLeads = w => (w.animals || []).filter(A => A.lead);
// a led animal stands in the fight through a hidden body on the hero's side: monsters hit that with their ordinary attacks, it
// keeps to the animal (animalBodyTick, from updateActor), and its HP is drawn on the animal. A share of the hero's own HP, so it lasts at any level.
function animalBody(w, A) {
  const p = w.player, old = A.body; if (old && !old.remove && !old.dead && w.actors.includes(old)) { old.owner = p; return old; }
  const b = makeMonster('002', 0, A.x, A.y), max = A.maxHp || Math.max(30, Math.round(p.maxHp * ANIMALS.lead.life[A.k]));
  Object.assign(b, { animalBody: A, ally: true, owner: p, team: p.team, slot: -1, def: 0, atk: 0, spell: null }); b.maxHp = max; b.hp = A.hp ?? max;
  A.maxHp = max; A.hp = b.hp; A.body = b; w.actors.push(b); return b;
}
function animalBodyTick(w, b) {
  const A = b.animalBody; b.x = A.x; b.y = A.y; b.z = b.vz = b.vx = b.vy = 0; b.state = 'free'; A.hp = Math.max(0, b.hp);
  if (b.hp <= 0 && !b.dead) kill(w, b);
}
function animalFree(A) { if (A.body) A.body.remove = true; A.body = null; A.hp = A.maxHp = null; }
function animalLost(w, A) {
  A.body = null; w.animals = w.animals.filter(q => q !== A); w.rings.push({ x: A.x, y: A.y, r: 24, t: 0, col: '#ff8a8a' });
  if (window.GAME) GAME.toast(`Your ${A.k} was killed!`, '#ff8a8a');
}
// the nearest led animal in a monster's reach: it goes for that before anything else
function animalPrey(w, m) {
  let best = null, bd = ANIMALS.lead.aggro; for (const b of w.prey || []) { if (b.dead) continue; const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
// no teleporting while you lead an animal: they have to be walked home
function leadingBlocks(game) {
  if (!(game.ledAnimals || []).length) return false;
  game.toast('You can\'t teleport while leading animals. Walk them, or let them go', '#ff8a8a'); return true;
}
// the butcher you stand beside, of all the towns' (w.butchers): it becomes w.butcher, so butcherUse and the prompt use that one
const nearButcher = w => {
  const p = w.player; if (!p) return false;
  for (const B of w.butchers || (w.butcher ? [w.butcher] : [])) if (Math.hypot(p.x - B.x, p.y - B.y) < ANIMALS.butcher.reach) { w.butcher = B; return true; }
  return false;
};
// Enter beside a wild animal: it follows you, or stops following
function animalLead(game, w) {
  const A = w.animalNear; if (!A) return false;
  if (A.lead) { A.lead = false; animalFree(A); A.home = { x: A.x, y: A.y }; game.toast(`The ${A.k} wanders off`, '#c9c1a8'); return true; }
  if (animalLeads(w).length >= ANIMALS.lead.max) { game.toast(`You can lead ${ANIMALS.lead.max} animals at a time`, '#ff8a8a'); return true; }
  A.lead = true; game.toast(`The ${A.k} follows you. Bring it to the butcher in any town`, '#ffd27a'); return true;
}
// the butcher (home.js homeInteract): everything you are leading becomes meat
function butcherUse(game, w) {
  const L = animalLeads(w), B = w.butcher; if (!L.length) { game.toast('Butcher: lead a wild animal here first (Enter beside one)', '#c9c1a8'); return; }
  let n = 0; for (const A of L) n += ANIMALS.meat[A.k];
  addItem(game.profile, 'meat', n); L.forEach(animalFree); w.animals = w.animals.filter(A => !A.lead); game.ledAnimals = []; B.t = ANIMALS.butcher.shakeMs;
  w.rings.push({ x: B.x, y: B.y, r: 26, t: 0, col: '#ffd27a' });
  craftButcher(game.profile, L.length); game.toast(`The butcher gives you ${n} Raw Meat, ${L.length} Thin Leather and ${L.length} Huge Bone`, '#ffd27a'); game.save();
}
function animalFollow(w, A, dt, i) {
  const L = ANIMALS.lead, K = ANIMALS.kinds[A.k], p = w.player, dx = p.x - A.x, dy = p.y - A.y, d = Math.hypot(dx, dy) || 1, stay = L.gap + K.space + i * L.gap;
  if (d > L.snap) { const at = findOpen(w, p.x - DV[p.dir][0] * stay, p.y - DV[p.dir][1] * stay); A.x = at.x; A.y = at.y; return; }
  if (d <= stay + 0.5) A.pacing = false; else if (d > stay + L.start) A.pacing = true;   // it stops close by and sets off again a little later, so it doesn't twitch
  if (!A.pacing) { A.act = 'idle'; return; }
  const v = Math.max(K.spd, speedOf(p) * L.speed), step = Math.min(v * dt / 1000, d - stay), nx = A.x + dx / d * step, ny = A.y + dy / d * step, goX = !w.blocked(nx, A.y), goY = !w.blocked(A.x, ny);
  A.act = 'walk'; A.t += dt * clamp(v / K.spd, 1, L.stride);   // its legs keep up with its speed, or it slides
  const ax = Math.abs(dx), ay = Math.abs(dy), sideways = A.dir === 1 || A.dir === 3; if ((ax > ay) === sideways || Math.max(ax, ay) > Math.min(ax, ay) * L.turn) A.dir = dirTo(dx, dy);   // (no flickering between facings on a diagonal)
  if (goX || !goY) A.x = nx; if (goY || !goX) A.y = ny;   // round what's in the way; if it's boxed in it pushes through
}
// what an animal runs from besides you: a monster on the hunt or swinging close by, or a hit landing near it in the last moment
const ANIMAL_FEAR = { mon: 80, fray: 100, frayMs: 1600 };
function animalDanger(w, A) {
  const now = performance.now(); let best = null, bd = 1e9;
  if (w.fray) { w.fray = w.fray.filter(f => now - f.t < ANIMAL_FEAR.frayMs); for (const f of w.fray) { const d = Math.hypot(f.x - A.x, f.y - A.y); if (d < ANIMAL_FEAR.fray && d < bd) { bd = d; best = f; } } }
  for (const m of w.actors) { if (m.kind !== 'monster' || m.dead || m.ally || !(m.chasing || m.state === 'attack')) continue; const d = Math.hypot(m.x - A.x, m.y - A.y); if (d < ANIMAL_FEAR.mon && d < bd) { bd = d; best = m; } }
  return best;
}
function animalStep(w, A, dt) {
  const K = ANIMALS.kinds[A.k], p = w.player, d = Math.hypot(A.x - p.x, A.y - p.y), danger = animalDanger(w, A), scared = (d < ANIMALS.flee && A !== w.animalNear) || !!danger;
  A.t += dt; A.left -= dt;
  if (danger) { if (!A.bolt) { A.bolt = true; A.t = 0; } A.act = 'walk'; A.left = 900; A.dir = dirTo(A.x - danger.x, A.y - danger.y); }   // monsters fighting or hunting close by: it bolts the other way
  else if (scared) { A.bolt = false; A.act = 'walk'; A.left = 500; const dx = A.x - p.x, dy = A.y - p.y; A.dir = dirTo(dx, dy); }
  else A.bolt = false;
  if (!danger && !scared && A.left <= 0) {
    A.act = A.act === 'walk' ? (Math.random() < 0.7 ? 'eat' : 'idle') : 'walk'; A.left = A.act === 'walk' ? rand(800, 2400) : rand(1500, 5000);
    if (A.act === 'walk') { const hx = A.home.x - A.x, hy = A.home.y - A.y; A.dir = Math.hypot(hx, hy) > A.leash ? dirTo(hx, hy) : randi(0, 3); }
  }
  animalSpace(w, A, dt);
  if (A.act !== 'walk') return;
  const [dx, dy] = DV[A.dir], s = K.spd * (danger ? 2.8 : scared ? 2.4 : 1) * dt / 1000, nx = A.x + dx * s, ny = A.y + dy * s;
  if (w.blocked(nx, ny) || !mapReach(w.map, nx, ny) || animalOnPlot(nx, ny)) { A.dir = (A.dir + 2) % 4; return; }
  A.x = nx; A.y = ny;
}
// each world frame (daily.js): herds appear around you and are dropped far behind
function animalsTick(game, w) {
  if (w.interior || !w.player) return;
  const now = performance.now(), dt = Math.min(50, now - (w.animalAt || now)); w.animalAt = now;
  if (!w.animals) animalsInit(w);
  const p = w.player;
  if ((w.animalT -= dt) <= 0) {
    w.animalT = ANIMALS.every; const here = regionIndexAt(p.x);
    for (let i = here - ANIMALS.span; i <= here + ANIMALS.span; i++) { const R = REGIONS[i]; if (R && R.zone >= 0 && !w.herded[i]) { w.herded[i] = true; herdAt(w, R); } }
    for (const i in w.herded) if (Math.abs(i - here) > ANIMALS.drop) { delete w.herded[i]; const R = REGIONS[i]; w.animals = w.animals.filter(A => A.lead || !(A.x >= R.ox * T && A.x < (R.ox + R.w) * T)); }
  }
  let near = null, nd = ANIMALS.lead.reach, led = 0; w.prey = [];
  for (const A of w.animals) {
    if (A.lead) { animalFollow(w, A, dt, led++); w.prey.push(animalBody(w, A)); }
    else if (Math.abs(A.x - p.x) < 420) animalStep(w, A, dt);
    const d = Math.hypot(A.x - p.x, A.y - p.y); if (!A.farm && d < nd) { nd = d; near = A; }
  }
  w.animalNear = near; game.ledAnimals = animalLeads(w).map(A => A.k); yardTick(game, w);
  for (const B of w.butchers || []) if (B.t > 0) B.t -= dt;
}
function drawAnimal(A) {
  const K = ANIMALS.kinds[A.k], moving = A.act === 'walk', im = img(animalSrc(A.k, moving ? 'walk' : 'eat')); if (!im || !im.complete || !im.naturalWidth) return;
  const c = K.cell, fr = A.act === 'idle' ? 0 : Math.floor(A.t / (moving ? ANIMALS.walkMs : ANIMALS.eatMs)) % 4, row = ANIMALS.row[A.dir], sm = ctx.imageSmoothingEnabled;
  const q = K.scale * (A.mini || 1), sz = c * q;   // (A.mini: a chick, farmyard.js, 2026-12-20)
  plOval(A.x, A.y, c === 32 ? 5 : 11 * q / 0.6, c === 32 ? 2 : 4 * q / 0.6, 'rgba(0,0,0,0.22)');
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fr * c, row * c, c, c, Math.round(A.x - sz / 2), Math.round(A.y - K.foot[row] * q), sz, sz); ctx.imageSmoothingEnabled = sm;
  if (A.lead && A.maxHp) { const bw = 22, bx = Math.round(A.x - bw / 2), by = Math.round(A.y - K.foot[row] * q) - 4, k = Math.max(0, A.hp / A.maxHp); ctx.fillStyle = '#000000'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4); ctx.fillStyle = '#3a1418'; ctx.fillRect(bx, by, bw, 2); ctx.fillStyle = k > 0.3 ? '#5ad08a' : '#ff5a4a'; ctx.fillRect(bx, by, bw * k, 2); }
}
// the butcher is a cottage on the map now (worldgen.js VILLAGE.butcher, butcherHouse in the other towns); only the prompt at its door is drawn here
function drawButcher(w, B, now) {
  if (!nearButcher(w) || w.butcher !== B) return;
  const n = animalLeads(w).length; text(n ? `Enter: trade in (${n} led)` : 'Enter: butcher', B.x, B.y - 14, '#ffe9a8', 7);
}
function drawAnimals(w, cam, vw, vh, items) {
  const now = performance.now();
  for (const B of w.butchers || []) if (B.x > cam.x - 60 && B.x < cam.x + vw + 60 && B.y > cam.y - 20 && B.y < cam.y + vh + 80) items.push({ y: B.y, draw: () => drawButcher(w, B, now) });
  for (const A of w.animals || []) {
    if (A.x < cam.x - 80 || A.x > cam.x + vw + 80 || A.y < cam.y - 40 || A.y > cam.y + vh + 100) continue;
    items.push({ y: A.y, draw: () => { drawAnimal(A); if (A.farm && window.GAME) drawYardMark(GAME.profile, A, A === w.yardNear); if (A === w.animalNear) text(A.lead ? 'Enter: let go' : 'Enter: lead', A.x, A.y - 34, '#ffe9a8', 7); } });
  }
}

;
// ==== js/nodes.js ====
'use strict';
// GATHERING: every area of the Wilds has a few herb patches and ore veins, in the same spots each visit, marked with a
// sparkle. Press Enter beside one: herbs give crops and now and then a rare seed, ore gives gold and now and then a coin.
// A spot is spent for the rest of the real day (pr.nodes[key] = the day it was gathered). The art is the game's own.
const NODES = {
  perArea: 5, reach: 30, seasonPts: 2, seedChance: 0.08, coinChance: 0.1, oreGold: [120, 90], herbN: [2, 3], crops: ['wheat', 'carrot', 'tomato', 'berry', 'lettuce', 'nectarine', 'pumpkin'], span: 1,
  art: [{ herb: [66, 0], ore: [2, 0] }, { herb: [43, 0], ore: [2, 0] }, { herb: [286, 2], ore: [293, 1] }, { herb: [45, 1], ore: [50, 1] }],
};
function nodesFor(w, ri) {
  const R = REGIONS[ri], r = seededRng(typeof wdSeed === 'function' ? wdSeed(ri * 7919 + 0x90DE) : (WORLD_SEED ^ (ri * 7919 + 0x90DE)) >>> 0), A = NODES.art[R.zone], out = [];
  for (let n = 0, t = 0; n < NODES.perArea && t < 300; t++) {
    const x = (R.ox + 2 + r() * (R.w - 4)) * T, y = (R.oy + 3 + r() * (R.h - 5)) * T, kind = n % 2 ? 'ore' : 'herb';
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y + 8) || inRiverAt(x, y)) continue;
    out.push({ key: `${ri}:${n}`, kind, zone: R.zone, x, y, art: A[kind] }); n++;
  }
  return out;
}
function nodesTick(game, w) {
  const p = w.player; if (w.interior || !p) return;
  w.nodeAreas = w.nodeAreas || {}; w.nodes = w.nodes || [];
  const here = regionIndexAt(p.x), day = dayNo(), done = game.profile.nodes || {};
  if (w.nodeHere !== here) {
    w.nodeHere = here;
    for (let i = here - NODES.span; i <= here + NODES.span; i++) if (REGIONS[i] && REGIONS[i].zone >= 0 && !w.nodeAreas[i]) { w.nodeAreas[i] = true; w.nodes.push(...nodesFor(w, i)); }
  }
  let near = null, nd = NODES.reach;
  for (const N of w.nodes) { if (done[N.key] === day) continue; const d = Math.hypot(N.x - p.x, N.y - p.y); if (d < nd) { nd = d; near = N; } }
  w.nodeNear = near;
}
function nodeGather(game, w) {
  const N = w.nodeNear; if (!N) return false;
  const pr = game.profile, p = w.player; pr.nodes = pr.nodes || {}; pr.nodes[N.key] = dayNo(); w.nodeNear = null;
  let msg;
  if (N.kind === 'herb') {
    const id = pick(NODES.crops), n = randi(NODES.herbN[0], NODES.herbN[1]); addItem(pr, id, n); msg = `+${n} ${ITEMS[id].name}${craftNode(pr, 'herb', N.zone)}`;
    if (Math.random() < NODES.seedChance) { addItem(pr, 'seed_moonflower', 1); msg += ' and a Moonflower Seed!'; }
  } else {
    const gold = NODES.oreGold[0] + N.zone * NODES.oreGold[1] + randi(0, 40); pr.gold = (pr.gold || 0) + gold; msg = `+${gold} G${craftNode(pr, 'ore', N.zone)}`;
    if (Math.random() < NODES.coinChance) { pr.coins = (pr.coins || 0) + 1; msg += ' and a coin!'; }
  }
  seasonGain(game, NODES.seasonPts);
  w.rings.push({ x: N.x, y: N.y, r: 18, t: 0, col: N.kind === 'herb' ? '#8fffb0' : '#ffd27a' });
  game.toast(`${N.kind === 'herb' ? 'Gathered' : 'Mined'} ${msg}`, N.kind === 'herb' ? '#8fffb0' : '#ffd27a'); game.save();
  return true;
}
function drawNode(N, near, now) {
  const r = objRec(pad3(N.art[0]), N.art[1]); if (!r) return;
  ctx.drawImage(img(D.objects.img), r[0], r[1], r[2], r[3], Math.round(N.x - r[2] / 2), Math.round(N.y - r[3] + 4), r[2], r[3]);
  gleam(N.x + 6, N.y - r[3] + 6 + Math.sin(now / 300 + N.x) * 2, 3, N.kind === 'herb' ? '#c8ffd8' : '#fff6c8', 0.9);
  if (near) text(N.kind === 'herb' ? 'Enter: gather' : 'Enter: mine', N.x, N.y - r[3] - 6, '#ffe9a8', 7);
}
function drawNodes(w, game, cam, vw, vh, items, now) {
  const done = (game.profile && game.profile.nodes) || {}, day = dayNo();
  for (const N of w.nodes || []) {
    if (done[N.key] === day || N.x < cam.x - 40 || N.x > cam.x + vw + 40 || N.y < cam.y - 20 || N.y > cam.y + vh + 60) continue;
    items.push({ y: N.y, draw: () => drawNode(N, N === w.nodeNear, now) });
  }
}

;
//# sourceMappingURL=zch_24.js.map
