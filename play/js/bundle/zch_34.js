'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_34.js'] = 1;
// ==== js/beachstart.js ====
'use strict';
// WASHED ASHORE: the new hero's first quest on Driftwood Shore (2026-11-30, the user: "lets do a path of exile begging play through,
// start on a beach and progress through everthing that needs to be unlocked from this zone ... a sort of tutorial area/zone before
// the quest finishes with you going to your begginer house", then BUILD IT). The beach is beachmap.js; this file is its quest.
// The hero wakes on the sand at the west end beside the wreck of Grandpa's boat, with their partner, and walks east along the shore.
// Each step teaches one thing and is shown on the tracker with the green pointer, the way Grandpa's errand was:
//    1 walk east              moving (the stick on a phone)
//    2 break the crates       attacking
//    3 the Puddle Slimes      the first fight; the first kill always drops a card (firstday.js) and it has to be picked up
//    4 open the bag           the bag, where the new card is
//    5 the crabs, with a spell  Q / E / R (the skill buttons)
//    6 dash                   Shift / K
//    7 the Giant Puddle Slime   BLOCK opens here (unlocks.js), the first bigger foe
//    8 the goddess statue     Enter by it: a full heal and what the goddesses at the travel points give
//    9 cross into Hearthvale  show Grandpa the card at the front door (firstday.js grandpaVisit)
//   10 go inside your house   the end: FIRST STEPS' rewards (10 summon coins, SUMMON opens, the WELCOME TO ZENONIA card)
// Every step gives 50 G and a soft chime. Saved on pr.firstDay: step 'shore' with s (0-7), then 'home', 'house', 'done', and shore: true.
// A hero from before this (on Grandpa's old errand, step 'card') keeps the old errand. Everyone else walks through the beach on the
// way west: a few calm slimes and crabs on the sand, and the goddess statue heals anyone who stops by it.
const SHORE = {
  col: '#8fffb0', gold: 50, notes: [523, 659], reach: 40, pushMs: 5000,
  steps: [
    { id: 'walk', t: 'Walk east along the shore (arrow keys / WASD)', tt: 'Walk east along the shore (the stick)' },
    { id: 'crates', t: 'Break the washed-up crates (J or Space)', tt: 'Break the washed-up crates (ATTACK)' },
    { id: 'slimes', t: 'Defeat the Puddle Slimes', t2: 'Pick up the card they dropped' },
    { id: 'bag', t: 'Open your bag to see your card (Tab)', tt: 'Open your bag to see your card (BAG)' },
    { id: 'crabs', t: 'Beat the crabs with a spell (Q / E / R)', tt: 'Beat the crabs with a spell (a skill button)' },
    { id: 'dash', t: 'Dash along the sand (Shift or K)', tt: 'Dash along the sand (DASH)' },
    // (2026-11-30, the user: "can we add layer and fusion on that list": Layer here on the beach, Fusion at the fountain in town)
    { id: 'layer', t: 'Transcend (V), pick two spells (Q, E), then V again', tt: 'LAYER, tap two spell cards, then LAYER again' },
    { id: 'big', t: 'Defeat the Giant Puddle Slime (block with L)', tt: 'Defeat the Giant Puddle Slime (BLOCK)' },
    { id: 'shrine', t: 'Pray at the goddess statue (Enter)', tt: 'Pray at the goddess statue (TALK)' },
  ],
  // THE SHORT SHORE (2026-12-26, the 30 minute list R1, R9: a third of new heroes left before their first fight). The slimes are the first
  // thing on the sand, and four lessons are left; block, dash and Layer come later, when each opens. A hero who began on the old
  // shore (no F.v) finishes the old one.
  quick: [
    { id: 'slimes', t: 'The storm is in your blade: strike the slimes! (J or Space)', tt: 'The storm is in your blade: tap ATTACK!', t2: 'Pick up the card they dropped' },
    { id: 'crabs', t: 'Now use a card on the crabs (Q / E / R)', tt: 'Now tap a card button near the crabs' },
    { id: 'big', t: 'Defeat the Giant Puddle Slime', tt: 'Defeat the Giant Puddle Slime' },
    { id: 'shrine', t: 'Pray at the goddess statue (Enter)', tt: 'Pray at the goddess statue (TALK)' },
  ],
  swarm: [[21, 32], [22, 34], [23, 31], [24, 33.6], [22.6, 32.8], [25, 32], [21.4, 30.4], [24.2, 30.6]], skip: { x: VW - 104, y: 0, w: 96, h: 17 },
  calm: [['006', 28, 25], ['006', 33, 21], ['li_010', 45, 28], ['li_010', 50, 22], ['006', 30, 32]],   // (on the open sand, beachmap.js)
};
const bsSteps = F => (F && F.v === 2 ? SHORE.quick : SHORE.steps);
// how far along, in the old shore's numbers (what stands on the sand and where a hero comes back)
const bsPhase = F => { if (!F || F.v !== 2) return (F && F.s) || 0; const st = SHORE.quick[F.s || 0]; return st ? SHORE.steps.findIndex(q => q.id === st.id) : 9; };
const bsReg = () => (typeof REGIONS !== 'undefined' && REGIONS.find(r => r.key === 'beach')) || null;
// a beach tile (x, y) in world pixels (the middle of the tile)
const bsAt = (tx, ty) => { const R = bsReg(); return R ? { x: (R.ox + tx) * T + 8, y: (R.oy + ty) * T + 8 } : null; };
const bsF = pr => (pr && pr.firstDay) || null;
const bsOn = pr => { const F = bsF(pr); return !!F && F.step === 'shore'; };
const bsTouch = () => typeof TOUCH !== 'undefined' && TOUCH.on;
const bsStepText = (F, st) => {
  if (st.id === 'slimes' && F.slimesDown && !F.kill) return st.t2;
  return bsTouch() && st.tt ? st.tt : st.t;
};
const bsInBeach = x => { const R = bsReg(); return !!R && x >= R.ox * T && x < (R.ox + R.w) * T; };

// ---------------------------------------------------------------- what stands on the sand
function bsMonster(w, sp, tx, ty, tag, k = 0) {
  const R = bsReg(); if (!R || !D.monsters[sp] || !SPECIES[sp]) return null;
  const P = bsAt(tx, ty), m = makeMonster(sp, 0, P.x, P.y);
  let at = null;
  for (let r = 0; r <= 6 * T && !at; r += 8) for (let j = 0; j < 12 && !at; j++) {
    const a = j / 12 * Math.PI * 2 + k * 2.1, x = P.x + Math.cos(a) * (r + k * 14), y = P.y + Math.sin(a) * (r + k * 10) * 0.6;
    if (mapReach(w.map, x, y) && !w.blocked(x, y, m)) at = { x, y };
    if (!r) break;
  }
  if (!at) return null;
  Object.assign(m, { x: at.x, y: at.y, home: { x: at.x, y: at.y }, dir: 3, region: 0, area: R.key, bsTag: tag });
  m.ai.tx = at.x; m.ai.ty = at.y;
  w.actors.push(m);
  return m;
}
// on every build of the overworld: the steps still ahead get their crates and monsters back (a reload or a trip indoors builds a
// world without them); with the quest done (or never started) the beach has its few calm locals instead
function bsPlace(game, w) {
  if (!w || !w.overworld || !bsReg() || (game.net && game.net.role === 'guest')) return;
  if (w.actors.some(a => a.bsTag && !a.dead) || w.objects.some(o => o.bsCrate)) return;
  // (a hero still at 'start' is about to wake here: the world is built just before bsWake sets the step, so it counts as step 1)
  if (bsF(game.profile) && bsF(game.profile).step === 'start') bsF(game.profile).v = 2;
  const F = bsF(game.profile), s = bsOn(game.profile) || (F && F.step === 'start') ? bsPhase(F) : 99, quick = !!F && F.v === 2;
  if (s <= (quick ? 4 : 1)) for (const [tx, ty] of BEACH.crates) {
    const P = bsAt(tx, ty), o = makeMapObject([17, 0, Math.round(P.x), Math.round(P.y)]);
    if (o) { o.bsCrate = true; o.region = bsReg(); w.objects.push(o); }
  }
  if (s <= 2 && quick) SHORE.swarm.forEach(([tx, ty], k) => { const m = bsMonster(w, '006', tx, ty, 'slime', 0); if (m) m.ai.aggroT = 0; });
  else if (s <= 2) for (let k = 0; k < 3; k++) bsMonster(w, '006', BEACH.slimes[0], BEACH.slimes[1], 'slime', k);
  if (s <= 4) for (let k = 0; k < 3; k++) bsMonster(w, 'li_010', BEACH.crabs[0], BEACH.crabs[1], 'crab', k);
  // (a few slimes to try the layered skill on)
  if (s <= 6 && !quick) for (let k = 0; k < 3; k++) bsMonster(w, '006', BEACH.dash[0] + 3, BEACH.dash[1], 'prac', k);
  if (s <= 7) { const m = bsMonster(w, 'gi_006', BEACH.big[0], BEACH.big[1], 'big'); if (m) { m.maxHp = m.hp = Math.round(m.maxHp * (quick ? 1.2 : 2.5)); } }
  if (s > 7) SHORE.calm.forEach(([sp, tx, ty], k) => bsMonster(w, sp, tx, ty, 'calm', k));
}
{ const base = makeOverworld; makeOverworld = (game, spawn, ...r) => {
  const w = base(game, spawn, ...r);
  try { bsPlace(game, w); } catch (e) { console.warn('beachstart: placing', e); }
  // (world.js edgeForest stands pines on a map's side columns wherever its ground is solid: on the beach that is the shore's foam
  // pieces, so pines stood in the water. Its sides are open sand and water: no edge trees there)
  try { if (w && w.objects) w.objects = w.objects.filter(o => !(o.edgeTree && bsInBeach(o.x))); } catch (e) {}
  // (tidyworld.js tidyOverlaps leaves out a tree whose crown hangs past the map's top over the water: the beach's forest wall is
  // the top of the world there, as at every area's top, so its trees are put back as the map lays them)
  try { const R = bsReg(), M = R && WG_MAPS[R.map];
    if (M && w && w.objects && !w.objects.some(o => o.bsForest)) for (const [b, fi, x, y] of M.objB) {
      if (b !== 1 || y > 3 * WG_T) continue;
      const o = makeMapObject([b, wholeTree(b, fi), x + R.ox * T, y + R.oy * T]); if (o) { o.bsForest = true; o.box = null; w.objects.push(o); }
    } } catch (e) { console.warn('beachstart: forest', e); }
  return w;
}; }
const bsLive = (w, tag) => w.actors.filter(a => a.bsTag === tag && !a.dead && a.hp > 0);
const bsCratesLeft = w => w.objects.filter(o => o.bsCrate && o.breaking == null && !o.remove);

// ---------------------------------------------------------------- the start: waking on the sand
function bsMoveParty(w, P) {
  // (the nearest open ground: a resume spot may fall on a palm or an island's edge)
  const p = w.player, at = typeof findOpen === 'function' ? findOpen(w, P.x, P.y) : P; p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.dir = 0;
  for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-18, 18); a.y = p.y + rand(6, 14); }
  w.region = regionIndexAt(p.x); w.name = regionName(w.region);
}
function bsWake(game) {
  const pr = game.profile, F = bsF(pr), w = game.world; if (!w || !w.player) return;
  F.step = 'shore'; F.s = 0; F.v = 2; F.shore = true; F.at = Date.now();
  if (pr.fgoals && pr.fgoals.on && !pr.fgoals.fin) pr.fgoals = { on: false, shore: true };   // (a hero made just before the beach: no second list)
  bsMoveParty(w, bsAt(BEACH.wake[0], BEACH.wake[1]));
  bsPlace(game, w);
  F.x0 = w.player.x;
  const name = (pr.look && pr.look.name) || 'Hero', P = typeof partnerOf === 'function' && partnerOf(pr), pn = (P && P.name) || 'Your partner';
  const m = dialogMenu('Driftwood Shore', `${pn}: ${name}, wake up! The storm threw us on the beach, and slimes are coming. Your blade is still glowing. Use it!`, null);
  m.onDone = () => fdToast(game, `★ ${bsStepText(F, SHORE.quick[0])}`, SHORE.col);
  game.openMenu(m);
  game.save();
}
// a hero on the shore who comes back (CONTINUE, then the hub's ADVENTURE) is put back on the sand, at the step they reached
function bsResume(game) {
  game.goTown('home');
  const F = bsF(game.profile), s = bsPhase(F), spot = s <= 1 || (F.v === 2 && s <= 2) ? BEACH.wake : s <= 2 ? [BEACH.slimes[0] - 5, BEACH.slimes[1]] : s <= 4 ? [BEACH.crabs[0] - 6, BEACH.crabs[1]] : s <= 7 ? [BEACH.big[0] - 7, BEACH.big[1]] : [BEACH.shrine[0] - 3, BEACH.shrine[1] + 3];
  bsMoveParty(game.world, bsAt(spot[0], spot[1]));
  game.toast('Back on Driftwood Shore', '#ffe9a8');
}

// ---------------------------------------------------------------- each step: where it points, when it is done
function bsGoal(game, w) {
  const F = bsF(game.profile), s = F.s || 0, p = w.player, near = L => { let b = null, bd = Infinity; for (const a of L) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; b = a; } } return b; };
  if (Array.isArray(w.drops) && !F.kill) { const c = near(w.drops.filter(d => d.kind === 'card' && !d.taken)); if (c) return { x: c.x, y: c.y }; }
  const id = bsSteps(F)[s] && bsSteps(F)[s].id;
  if (id === 'walk' || id === 'crates') { const c = near(bsCratesLeft(w)); if (c) return { x: c.x, y: c.bottom - 6 }; }
  if (id === 'slimes') { const m = near(bsLive(w, 'slime')); if (m) return m; }
  if (id === 'crabs') { const m = near(bsLive(w, 'crab')); if (m) return m; return bsAt(BEACH.crabs[0], BEACH.crabs[1]); }
  if (id === 'dash') return bsAt(BEACH.dash[0], BEACH.dash[1]);
  if (id === 'layer') { const m = near(bsLive(w, 'prac')); return m || bsAt(BEACH.dash[0] + 3, BEACH.dash[1]); }
  if (id === 'big') { const m = near(bsLive(w, 'big')); if (m) return m; }
  if (id === 'shrine') return bsAt(BEACH.shrine[0], BEACH.shrine[1] + 1);
  return null;
}
function bsDone(game, w, F) {
  const id = bsSteps(F)[F.s] && bsSteps(F)[F.s].id, p = w.player;
  if (id === 'walk') return p.x > F.x0 + 4 * T || bsCratesLeft(w).some(o => Math.hypot(o.x - p.x, o.bottom - p.y) < 70);
  if (id === 'crates') return !bsCratesLeft(w).length;
  // (the card Grandpa will name: the newest one in the bag once the first card is picked up)
  if (id === 'slimes') { F.slimesDown = !bsLive(w, 'slime').length; if (F.kill && !F.card) { const L = game.profile.cards || []; F.card = L.length ? L[L.length - 1].sp : null; } return F.slimesDown && !!F.kill; }
  if (id === 'bag') return !!F.bag;
  if (id === 'crabs') return !bsLive(w, 'crab').length && !!F.spell;
  if (id === 'dash') return p.state === 'dashing';
  if (id === 'layer') return !!F.layered;
  if (id === 'big') return !bsLive(w, 'big').length;
  if (id === 'shrine') return !!F.pray;
  return false;
}
function bsChime(notes) { try { if (typeof fgoalChime === 'function') fgoalChime(notes); } catch (e) {} }
function bsAdvance(game, w) {
  const pr = game.profile, F = bsF(pr), st = bsSteps(F)[F.s];
  pr.gold = (pr.gold || 0) + SHORE.gold; bsChime(SHORE.notes);
  F.s++; F.stepAt = Date.now();
  const next = bsSteps(F)[F.s];
  if (next && next.id === 'layer' && typeof unlock === 'function' && typeof unlocked === 'function' && !unlocked(pr, 'layer')) unlock(game, 'layer');
  if (next && next.id === 'big' && F.v !== 2 && typeof unlock === 'function' && typeof unlocked === 'function' && !unlocked(pr, 'block')) unlock(game, 'block');
  if (!next) {
    // the shore is done: the road home
    F.step = 'home';
    fdToast(game, `✔ ${bsStepText(F, st)} · +${SHORE.gold} G  ★ Now cross the bridge into Hearthvale: Grandpa waits by your front door`, SHORE.col);
  } else fdToast(game, `✔ ${bsStepText(F, st)} · +${SHORE.gold} G  ▸ ${bsStepText(F, next)}`, SHORE.col);
  game.save();
}
// the end: inside the house. FIRST STEPS' own rewards are given here (its list was never shown to a hero on the shore)
function bsFinish(game) {
  const pr = game.profile, F = bsF(pr); if (!F || F.step !== 'house') return;
  F.step = 'done'; F.doneAt = Date.now();
  if (typeof FGOAL === 'object' && typeof fgoalFinish === 'function') {
    pr.fgoals = { on: true, at: (pr.fgoals && pr.fgoals.at) || Date.now(), done: Object.fromEntries(FGOAL.steps.map(s => [s.id, Date.now()])), k0: 0, c0: 0, shore: true };
    fgoalFinish(game);
  }
  bsChime([392, 523, 659, 784]);
  fdToast(game, '★ Washed Ashore: home at last', '#ffd27a');
  game.save();
}

// ---------------------------------------------------------------- once a frame
function bsTick(game, dt) {
  const pr = game.profile, F = bsF(pr), w = game.world; if (!F || !w || !w.player || (game.net && game.net.role === 'guest')) return;
  if (F.step === 'house' && w.home && w.interior) { bsFinish(game); return; }
  // the fountain step (firstday.js sets it after Grandpa): done once a fusion has worked
  if (F.step === 'fuse') { const n = (pr.stats && pr.stats.fusions) || 0; if (F.fz0 == null) F.fz0 = n; if (n > F.fz0) { F.step = 'house'; bsChime(SHORE.notes); pr.gold = (pr.gold || 0) + SHORE.gold; fdToast(game, `✔ Your first fusion · +${SHORE.gold} G  ★ Now go inside your house`, SHORE.col); game.save(); } return; }
  if (F.step !== 'shore' || !w.overworld || w.interior || game.menu) return;
  const R = bsReg(), p = w.player; if (!R) return;
  // the shore is walked first: the way west (Verdant Fields) and into the village wait until it is done; your partner says so
  const x0 = R.ox * T + 10, x1 = (R.ox + R.w) * T - 10;
  if (p.x < x0 || p.x > x1) {
    p.x = p.x < x0 ? x0 + 6 : x1 - 6; p.vx = 0;
    if (!F.pushT || Date.now() - F.pushT > SHORE.pushMs) {
      F.pushT = Date.now(); const P = typeof partnerOf === 'function' && partnerOf(pr), pn = (P && P.name) || 'Your partner';
      game.toast(p.x < x0 + 20 ? `${pn}: Not that way! Hearthvale is east, along the beach.` : `${pn}: Home is right there, but let’s make the shore safe first.`, '#ffe9a8');
    }
  }
  // (while the Layer step runs, its cooldown never stands in the way of another try)
  if (bsSteps(F)[F.s] && bsSteps(F)[F.s].id === 'layer' && p.transcend <= 0) p.layerCd = 0;
  if (bsDone(game, w, F)) bsAdvance(game, w);
}
{ const uw = updateWorldScene; updateWorldScene = dt => { const G = window.GAME; try { if (G && G.profile && G.scene === 'world') bsTick(G, dt); } catch (e) { console.warn('beachstart', e); } return uw(dt); }; }
// the step's deeds that are heard rather than seen: a spell cast, the bag opened
{ const base = castSpell; castSpell = (world, a, ...rest) => {
  const r = base(world, a, ...rest), G = window.GAME;
  try { if (G && G.world === world && a === world.player && bsOn(G.profile)) G.profile.firstDay.spell = true; } catch (e) {}
  return r;
}; }
{ const base = updateInventory; updateInventory = (game, m, ...a) => { try { const F = bsF(game && game.profile); if (F && F.step === 'shore' && bsSteps(F)[F.s] && bsSteps(F)[F.s].id === 'bag') F.bag = true; } catch (e) {} return base(game, m, ...a); }; }

// ---------------------------------------------------------------- the goddess statue
const bsShrinePos = () => bsAt(BEACH.shrine[0], BEACH.shrine[1] + 1);
function bsNearShrine(w) {
  const p = w && w.player, P = bsShrinePos(); if (!p || !P || !w.overworld || w.interior || w.cave || w.rift) return false;
  return Math.hypot(P.x - p.x, P.y + 6 - p.y) < SHORE.reach;
}
function bsPray(game) {
  const pr = game.profile, F = bsF(pr), w = game.world, p = w.player;
  p.hp = p.maxHp; p.mp = p.maxMp;
  w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffe08a' }, { x: p.x, y: p.y, r: 18, t: -140, col: '#ffffff' });
  if (F && F.step === 'shore' && bsSteps(F)[F.s] && bsSteps(F)[F.s].id === 'shrine') {
    const m = dialogMenu('The Goddess', 'A warm light settles over you, and every scrape from the shore is gone.', null);
    m.pages = ['Statues like this one stand at the travel points out in the Wilds, and a goddess waits beside each one.',
      'Visit us often: we heal you, keep a free blessing for you every day, sell a weapon of our own, and our cards are yours to find.',
      'Now go home, little hunter. Your grandfather is waiting.'];
    m.onDone = () => { F.pray = true; };
    game.openMenu(m);
    return;
  }
  game.toast('The goddess’s light: fully healed', '#ffe08a');
}
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const G = window.GAME;
  try { if (G && G.scene === 'world' && !G.menu && G.world && bsNearShrine(G.world) && hit('Enter')) { consume('Enter'); bsPray(G); return; } } catch (e) {}
  return uw(dt);
}; }
// its name over it, and the Enter prompt at its foot
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => {
  const r = base(w, now, items), p = w && w.player, P = bsShrinePos();
  if (p && P && w.overworld && !w.interior && Math.hypot(P.x - p.x, P.y - p.y) < 110) items.push({ y: P.y + 40, draw: () => {
    worldTag([['Goddess Statue', '#ffe08a', 7.5]], P.x, P.y - 112);
    if (bsNearShrine(w) && !(window.GAME && GAME.menu)) text(bsTouch() ? 'TALK: pray' : 'Enter: pray', P.x, P.y + 10, '#ffe9a8', 7.5);
  } });
  return r;
}; }

// ---------------------------------------------------------------- the beach's colours (beachmap.js)
// The map's picture is painted from the shared tiles_1, whose sand is the towns' pale cream. On Driftwood Shore the sand's own pixels
// below the grass strip are warmed to a sunlit tone (a pixel is sand when its red is at least its green and its blue well below:
// never grass, never water; 2026-11-30: the sand's pale green-cream specks too, which the first rule missed). Nothing else is drawn: the earlier drawn shoreline corners, the water fade and the grass blend were
// taken out (2026-11-30, the user: "must blend in with game"), so every edge is the game's own tiles.
const BEACH_TINT = { g: 0.93, b: 0.78 };
function beachColour(c, map) {
  if (!c || !map || !map.beach || map.warmFrom == null || !c.getContext) return c;
  const g = c.getContext('2d'); if (!g) return c;
  const k = c.width / (map.w * WG_T), y0 = Math.round(map.warmFrom * WG_T * k); if (y0 >= c.height) return c;
  const id = g.getImageData(0, y0, c.width, c.height - y0), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2]; if (r > 150 && b < r - 25 && gg - r < 10) { d[i + 1] = Math.round(gg * BEACH_TINT.g); d[i + 2] = Math.round(b * BEACH_TINT.b); } }
  g.putImageData(id, 0, y0);
  return c;
}
{ const base = renderMapBgSteps; renderMapBgSteps = function* (map, ...r) { const c = yield* base.call(this, map, ...r); try { beachColour(c, map); } catch (e) { console.warn('beach colour', e); } return c; }; }

// ---------------------------------------------------------------- the Layer step: a layered skill fired by the hero (combat.js castLayered;
// other files wrap it too, so the step watches its result rather than its quest event)
{ const base = castLayered; castLayered = (world, a, ...r) => {
  const out = base(world, a, ...r), G = window.GAME;
  try { const F = bsF(G && G.profile); if (out && G && G.world === world && a === world.player && F && F.step === 'shore' && bsSteps(F)[F.s] && bsSteps(F)[F.s].id === 'layer') F.layered = true; } catch (e) {}
  return out;
}; }
// ---------------------------------------------------------------- the Fusion step: at the fountain the merge is protected, and free
// (a protected merge that fails keeps the cards: the hero just tries again; its protection fee is given back while the step runs)
{ const base = mergeMenu; mergeMenu = (...a) => { const m = base(...a); try { const F = bsF(window.GAME && GAME.profile); if (F && F.step === 'fuse') m.protect = true; } catch (e) {} return m; }; }
{ const base = updateFusion; updateFusion = (game, m, ...a) => {
  const F = bsF(game && game.profile), g0 = game && game.profile ? game.profile.gold || 0 : 0, r = base(game, m, ...a);
  try { if (F && F.step === 'fuse' && (game.profile.gold || 0) < g0) game.profile.gold = g0; } catch (e) {}
  return r;
}; }
// ---------------------------------------------------------------- no teleporting home until the shore is done (the pause menu's GO HOME,
// the bag's HOME tab): the partner says so, as at the beach's ends (2026-11-30: a hero teleported home mid-tutorial was then snapped
// back onto the beach's edge by bsTick)
{ const base = teleportHome; teleportHome = (game, ...r) => {
  if (game && bsOn(game.profile)) {
    const P = typeof partnerOf === 'function' && partnerOf(game.profile), pn = (P && P.name) || 'Your partner';
    game.closeMenu(); game.toast(`${pn}: Let’s finish the shore first, then we’ll head home.`, '#ffe9a8'); return;
  }
  return base(game, ...r);
}; }

;
// ==== js/firstwow.js ====
'use strict';
// THE FIRST TIMES (item 8 of the onboarding batch, 2026-11-28; BUILD IT): a hero's first summon and first level-up each get one
// special moment, once, bigger than the usual (like a level card's cast, but still calm): a soft golden light from above,
// sparkles drifting down, a banner, and a music-box arpeggio. After that, the usual moments as before.
// Once per hero: the first level-up is the one from Lv 1 (an older hero is long past it); the first summon is the first one the
// hero ever makes (pr.pulls was 0). Saved: pr.fwLv, pr.fwSummon (true once seen).
const FWOW = { lvMs: 4800, sumMs: 5200, notes: [392, 523, 659, 784, 880], vol: 0.055, n: 44 };
function fwowChime() {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    FWOW.notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.05 + i * 0.15, FWOW.vol * (i === FWOW.notes.length - 1 ? 1 : 0.85)));
  } catch (e) {}
}
// the shared moment: light from above, sparkles drifting down, a banner with a line under it (t: ms since it began)
// stay: the banner stays up after the light and sparkles have faded (the summon's cards are still on show)
function fwowDraw(t, D, head, sub, by, stay) {
  if (t < 0 || (t > D && !stay)) return;
  const k = Math.max(0, Math.min(1, t / 400, (D - t) / 700)), kb = stay ? Math.min(1, t / 400) : k, calm = typeof SET !== 'undefined' && SET.motion;
  if (k > 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, 0, VH * 0.75); g.addColorStop(0, `rgba(255,226,150,${0.2 * k})`); g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g; ctx.fillRect(VW / 2 - 170, 0, 340, VH * 0.75);
  for (let i = 0; i < FWOW.n; i++) {   // (seeded, so each sparkle keeps its own path; under REDUCED MOTION they only twinkle in place)
    const sx = ((i * 0.6180339) % 1) * VW, sp = 14 + (i % 7) * 4, sy = calm ? ((i * 0.41) % 1) * VH * 0.8 : ((i * 37 + t * sp / 1000) % (VH + 20)) - 10;
    const tw = 0.5 + 0.5 * Math.sin(t / 260 + i * 1.7), a = k * tw * 0.9, s = 1 + (i % 3) * 0.7;
    ctx.fillStyle = i % 4 ? `rgba(255,232,160,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(sx - s / 2, sy - s * 1.6, s, s * 3.2); ctx.fillRect(sx - s * 1.6, sy - s / 2, s * 3.2, s);
  }
  ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = kb;
  const W = 270, H = 30, x = VW / 2 - W / 2, y = by - (1 - Math.min(1, t / 400)) * 8;
  ctx.fillStyle = 'rgba(30,18,8,0.88)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText(head, VW / 2, y + 10, 10, { spacing: 1, glow: 'rgba(255,200,80,0.55)' });
  text(sub, VW / 2, y + 22, '#fff4d8', 7);
  ctx.restore();
}
// ---------------------------------------------------------------- the first level-up
{
  const base = drawLevelUp;
  drawLevelUp = (game, w, cam, now) => {
    const L = game.levelFx, pr = game.profile;
    if (L && pr && !pr.fwLv && !L.fwSeen) {
      L.fwSeen = true; pr.fwLv = true;
      if (Math.max(1, (L.lv || 2) - (L.ups || 1)) <= 1) { game.fwLvl = { at: now }; fwowChime(); }
    }
    base(game, w, cam, now);
    const F = game.fwLvl; if (!F) return;
    const t = now - F.at; if (t > FWOW.lvMs || game.scene === 'title') { game.fwLvl = null; return; }
    fwowDraw(t, FWOW.lvMs, '✦ YOUR FIRST LEVEL ✦', 'Every level makes you stronger, and opens something new', 22);
  };
}
// ---------------------------------------------------------------- the first summon
{
  const base = summon;
  summon = function (game, m, n) {
    const pr = game.profile, first = pr && !pr.fwSummon && !(pr.pulls > 0) && (pr.coins || 0) >= n;
    if (first) pr.fwSummon = true;   // (set before the summon saves, so its own save keeps it)
    const r = base(game, m, n);
    if (first && m.results) { m.fwFirst = true; m.fwRang = false; }
    return r;
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now);
    if (!m || !m.fwFirst || !m.results || m.allView || m.mileView) return r;
    const rt = m.flips && m.t >= m.intro ? m.rt : m.t - (m.intro || 0); if (rt < 0) return r;
    if (!m.fwRang) { m.fwRang = true; fwowChime(); }
    // (the banner stays up while the cards are shown; the light and sparkles fade after a while. A skip jumps m.t far ahead,
    // so they are simply over then. Over a big summon's rank count, the banner sits just below it.)
    fwowDraw(rt, FWOW.sumMs, '✦ YOUR FIRST SUMMON ✦', 'Every card you pull is yours to keep', m.tally ? 34 : 4, true);
    return r;
  };
}

;
// ==== js/comeback.js ====
'use strict';
// SEE YOU TOMORROW (item 9 of the onboarding batch, 2026-11-28; BUILD IT): when a new hero (its first 7 days, by the First Steps
// record firstgoals.js keeps) ends a session, a short warm card says what tomorrow brings: tomorrow's letter from town (mail.js
// MAIL_FOLK, the same pick mailCalendar will make), its gift, the attendance board's next gift once SEASON & DAILY is open, and
// a new Today's three (daytoday.js). One card a day, and any key, click or tap closes it.
// Where: SAVE & EXIT (pause menu or hub) and SLEEP FOR THE NIGHT (both go through game.backToTitle): the card shows over the
// title. RETURN TO MAIN MENU from the pause menu: over the hub. Saved: pr.cbkDay (the day the card was last shown).
const CBK = { days: 7, box: { x: 140, y: 92, w: 360, h: 176 }, btn: { x: 260, y: 228, w: 120, h: 24 }, autoMs: 25000, inPause: false };
const cbkToday = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
// a new-ish hero who has not had today's card yet (veterans have no First Steps start time, so never)
function cbkDue(game, pr) {
  if (!pr || (game && game.net)) return false;
  const S = typeof fgoalRec === 'function' ? fgoalRec(pr) : pr.fgoals;
  if (!S || !S.at || Date.now() - S.at > CBK.days * 864e5) return false;
  return pr.cbkDay !== cbkToday();
}
const cbkItemName = id => (typeof ITEMS === 'object' && ITEMS[id] && ITEMS[id].name) || id;
// what tomorrow brings, in three or four short lines
function cbkLines(pr, game) {
  const t = Date.now() + 864e5, day = cbkToday() + 1, out = [];
  try {
    if (typeof MAIL_FOLK !== 'undefined' && MAIL_FOLK.length) {
      const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
      const gift = F.gold ? `${F.gold} G` : F.item ? `${F.n || 1} ${cbkItemName(F.item)}` : '';
      out.push([`✉ A letter from ${F.from}${gift ? `, with ${gift}` : ''}${sunday ? ' and 5 summon coins' : ''}`, '#fff4d8']);
    }
    if (typeof mailHoliday === 'function') { const H = mailHoliday(t); if (H && !(pr.mailKeys || {})[`hol-${H.id}-${new Date(t).getFullYear()}`]) out.push([`✦ ${H.title}, from everyone in Hearthvale`, '#ffd0e8']); }
  } catch (e) {}
  try {
    if (typeof unlocked === 'function' && unlocked(pr, 'season') && typeof loginGift === 'function') {
      const L = pr.login || {}, d = ((L.streak || 0) % (typeof LOGIN_DAYS === 'number' ? LOGIN_DAYS : 28)) + 1, G = loginGift(pr, d);
      out.push([`☀ Your daily gift, day ${d}: +${G.coins} summon coins · +${G.gold} G${G.card ? ' · a card' : ''}`, '#ffd27a']);
    }
  } catch (e) {}
  try {
    let n = 3;
    if (typeof TDY_LIST !== 'undefined' && typeof tdySafe === 'function') n = Math.min(3, TDY_LIST.filter(d => tdySafe(d.av, pr, game)).length);
    if (n > 0) out.push([`✿ ${n === 3 ? 'Three' : n === 2 ? 'Two' : 'One'} new ${n === 1 ? 'daily' : 'dailies'} on Today's three`, '#b8ff8a']);
  } catch (e) {}
  return out;
}
function cbkMenu(back, pr, game) {
  return { type: 'cbkcard', back: back || null, t: 0, name: (pr.look && pr.look.name) || 'Hunter', lines: cbkLines(pr, game) };
}
// ---------------------------------------------------------------- the ways out
// SAVE & EXIT and SLEEP FOR THE NIGHT: the day is marked (and saved) before the hero leaves, then the card goes over the title
{
  const bt = game.backToTitle;
  game.backToTitle = function (...a) {
    const pr = this.profile, due = !!pr && this.scene !== 'title' && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); this.save(); } catch (e) { card = null; } }
    const out = bt.apply(this, a);
    if (card && card.lines.length && this.scene === 'title' && this.menu && this.menu.type === 'title') { card.back = this.menu; this.menu = card; }
    return out;
  };
}
// RETURN TO MAIN MENU from the pause menu (other ways to the hub, like H in town, are not the end of a session)
{
  const up = updatePause;
  updatePause = (game, m, dt) => { CBK.inPause = true; try { return up(game, m, dt); } finally { CBK.inPause = false; } };
  const gh = game.goHub;
  game.goHub = function (...a) {
    const pr = this.profile, due = CBK.inPause && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); } catch (e) { card = null; } }   // (goHub saves right after: the day goes with it)
    const out = gh.apply(this, a);
    if (card && card.lines.length && this.scene === 'hub') { card.back = this.menu && this.menu.type === 'hub' ? this.menu : null; card.hub = true; this.menu = card; }
    return out;
  };
}
// ---------------------------------------------------------------- the card
function cbkClose(game, m) { game.menu = m.back || null; if (!game.menu && game.scene === 'hub' && typeof hubMenu === 'function') game.menu = hubMenu(); }
function updateCbkCard(game, m, dt) {
  m.t += dt; if (m.t < 350) return;
  const k = navInput();
  if (k.ok || k.back || hit('Space') || mouse.click || m.t > CBK.autoMs) { mouse.click = false; cbkClose(game, m); }
}
function drawCbkCard(game, m, now) {
  try { if (m.back && typeof MAIN_MENU_DRAW === 'object' && MAIN_MENU_DRAW[m.back.type]) MAIN_MENU_DRAW[m.back.type](game, m.back, now); } catch (e) {}
  const B = CBK.box, k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle(m.hub ? 'TOMORROW IN HEARTHVALE' : 'SEE YOU TOMORROW', VW / 2, B.y + 24, 13, now);
  text(m.hub ? `Come back tomorrow, ${m.name}. Waiting for you:` : `Rest well, ${m.name}. Tomorrow in Hearthvale:`, VW / 2, B.y + 42, '#e8d8b8', 7.5);
  m.lines.slice(0, 4).forEach(([s, c], i) => {
    let str = s; while (str.length > 8 && textW(str, 7.5) > B.w - 40) str = str.slice(0, -2) + '…';
    text(str, VW / 2, B.y + 60 + i * 15, c, 7.5);
  });
  for (let i = 0; i < 5; i++) {   // a few soft twinkles round the title
    const a = 0.35 + 0.35 * Math.sin(now / 400 + i * 1.9), sx = B.x + 40 + i * ((B.w - 80) / 4), sy = B.y + 16 + (i % 2) * 6;
    ctx.fillStyle = `rgba(255,236,170,${a})`; ctx.fillRect(sx - 0.6, sy - 2, 1.2, 4); ctx.fillRect(sx - 2, sy - 0.6, 4, 1.2);
  }
  popupButton({ ...CBK.btn, label: m.hub ? 'OK' : 'GOOD NIGHT', primary: true, col: '#ffe08a' }, now);
  text('Enter, Esc, click or tap: continue', VW / 2, B.y + B.h + 10, '#e8e2cf', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.cbkcard = (g, m2, d) => updateCbkCard(g, m2, d);
MAIN_MENU_DRAW.cbkcard = (g, m2, t) => drawCbkCard(g, m2, t);

;
// ==== js/retention.js ====
'use strict';
// COMING BACK (2026-11-28; the user: "we need to work on the game retention rate", then "Plan R1-R6, BUILD IT").
// Already in the game before this file, and left as they were: R1 the "See you tomorrow" card for new heroes (comeback.js), R2 the
// 28-day attendance board (daily.js: a missed day costs nothing), R3 crops that grow on the real clock and the welcome-back card
// listing what is ripe (home.js, sessionrecap.js). This file adds the rest:
//   R4 A FIRST WEEK: seven small goals, one more each day you play (your days, not the calendar's: a missed day loses nothing).
//      A small pill on the HUD under the right-hand trackers (hidden while First Steps is showing); a click or tap opens the
//      list. Each goal pays 250 G and 2 summon coins; all seven add 25 coins and the Echo Frost card back.
//      Saved: pr.wk1 = { on, days, last, done: { n: time }, base: { n: number }, fin, open }.
//   R5 COMING UP on the title: a small panel at the top left names what is ahead for this hero (Lantern Night, Winter Hearth,
//      the week's Black Hole Lord, tomorrow's attendance gift).
//   R6 MISSED YOU: back after 3 days or more, the rested pool can hold two levels instead of one, and the welcome card says so.
const WK1 = { gold: 250, coins: 2, finCoins: 25, maxLv: 20, w: 170, row: 9, notes: [523, 659], finNotes: [392, 523, 659, 784, 1047],
  rect: null, at: 0,
  goals: [
    { t: 'Defeat 15 monsters', v: pr => (pr.stats && pr.stats.kills) || 0, need: 15 },
    { t: 'Summon at the crystal machine', v: pr => pr.pulls || 0, need: 1 },
    { t: 'Touch a new safe point', v: pr => Object.keys(pr.safePts || {}).length, need: 1 },
    { t: 'Collect 5 new cards', v: pr => (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length, need: 5 },
    { t: 'Gain a level', v: pr => pr.lv || 1, need: 1 },
    { t: 'Defeat 40 monsters', v: pr => (pr.stats && pr.stats.kills) || 0, need: 40 },
    { t: 'Come back on a 7th day', v: pr => (pr.wk1 && pr.wk1.days) || 0, need: 0 },
  ] };
const wk1Day = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
// the hero's record: made on first look; a hero past Lv 20 is not shown it
function wk1Rec(pr) {
  if (!pr) return null;
  if (!pr.wk1 || typeof pr.wk1 !== 'object') pr.wk1 = (pr.lv || 1) <= WK1.maxLv ? { on: true, days: 0, last: null, done: {}, base: {} } : { on: false };
  return pr.wk1;
}
// (the mailbox session, same day: start it only once FIRST STEPS is over: finished, retired at Lv 10, or never given to this hero)
// (2026-11-30: and never while the beach quest runs, beachstart.js)
const wk1Ready = pr => { const F = pr.fgoals; return !(pr.firstDay && pr.firstDay.shore && pr.firstDay.step !== 'done') && (!F || typeof F !== 'object' || F.on === false || !!F.fin || (pr.lv || 1) >= 10); };
const wk1Live = pr => { const S = wk1Rec(pr); return !!(S && S.on && !S.fin && wk1Ready(pr)); };
// the goal now open: the first not done, if today is far enough into your week for it (null: wait for tomorrow)
function wk1Cur(S) {
  for (let i = 0; i < WK1.goals.length; i++) if (!S.done[i]) return i < S.days ? i : null;
  return null;
}
function wk1Have(pr, S, i) {
  const G = WK1.goals[i];
  if (i === 6) return { have: Math.min(1, S.days >= 7 ? 1 : 0), need: 1 };
  if (S.base[i] == null) S.base[i] = G.v(pr);
  return { have: Math.max(0, Math.min(G.need, G.v(pr) - S.base[i])), need: G.need };
}
function wk1Chime(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.05));
  } catch (e) {}
}
function wk1Tick(game) {
  const pr = game.profile, w = game.world;
  if (!pr || !w || game.scene !== 'world' || (game.net && game.net.role === 'guest') || !wk1Live(pr)) return;
  const S = pr.wk1, today = wk1Day();
  if (S.last !== today) { S.last = today; S.days = (S.days || 0) + 1; }
  const i = wk1Cur(S); if (i == null) return;
  const H = wk1Have(pr, S, i); if (H.have < H.need) return;
  S.done[i] = Date.now(); pr.gold = (pr.gold || 0) + WK1.gold; pr.coins = (pr.coins || 0) + WK1.coins;
  if (WK1.goals.every((_, k) => S.done[k])) {
    S.fin = Date.now(); pr.coins += WK1.finCoins;
    const own = pr.backOwn || []; if (!own.includes('frost')) pr.backOwn = [...own, 'frost'];
    wk1Chime(WK1.finNotes);
    game.goalCard = { at: performance.now(), head: 'A WEEK IN ZENONIA', title: 'Your first week, all seven days',
      lines: [`+${WK1.finCoins} summon coins · the Echo Frost card back (Soul Frames)`, 'Thank you for coming back, hero'] };
  } else {
    wk1Chime(WK1.notes);
    game.toast(`✦ First week, day ${i + 1} done: +${WK1.gold} G, +${WK1.coins} summon coins`, '#ffe08a');
  }
  game.save();
}
// ---------------------------------------------------------------- the pill and the list (under the trackers, like First Steps)
const wk1Shown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.net && game.net.role === 'guest')
  && wk1Live(game.profile) && !(typeof fgoalShown === 'function' && fgoalShown(game)));
function wk1Draw(game, now) {
  const pr = game.profile, S = pr.wk1, n = WK1.goals.filter((_, k) => S.done[k]).length, i = wk1Cur(S);
  let y = typeof storyTrackerH === 'function' && storyTrackerH(game) ? 24 + storyTrackerH(game) : 24;
  if (typeof WCHIP === 'object') {
    if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9);
    if (WCHIP.rect && performance.now() - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y + WCHIP.rect.h + 4);
  }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(game)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  if (!S.open) {
    let label;
    if (i == null) label = `☀ First week ${n}/7 · next goal tomorrow`;
    else { const H = wk1Have(pr, S, i); label = `☀ Day ${i + 1}: ${WK1.goals[i].t}${H.need > 1 ? ` ${H.have}/${H.need}` : ''}`; }
    const w = Math.ceil(textW(label, 7)) + 16, P = { x: VW - 6 - w, y, w, h: 13 };
    hudPill(P, '#ffe08a', label, '#fff4d8');
    return P;
  }
  const W = WK1.w, x = VW - 6 - W, H = 15 + 7 * WK1.row + 4;
  ctx.save();
  const bg = ctx.createLinearGradient(x, 0, x + W, 0); bg.addColorStop(0, 'rgba(46,28,18,0.6)'); bg.addColorStop(1, 'rgba(30,18,12,0.86)');
  ctx.fillStyle = bg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  text(`☀ FIRST WEEK ${n}/7`, x + 7, y + 7.5, '#ffe08a', 7.5, 'left');
  text('▾ fold', x + W - 6, y + 7.5, '#d8cbb0', 7, 'right');
  WK1.goals.forEach((G, k) => {
    const ry = y + 17 + k * WK1.row, d = S.done[k], open = k === i, locked = !d && k >= S.days;
    let s = `Day ${k + 1}: ${locked ? (k === S.days ? 'opens on your next day' : 'opens on a later day') : G.t}`;
    if (open && G.need > 1) { const Hv = wk1Have(pr, S, k); s += ` ${Hv.have}/${Hv.need}`; }
    while (s.length > 6 && textW(s, 7) > W - 26) s = s.slice(0, -2) + '…';
    text(d ? '✔' : open ? '○' : '·', x + 10, ry, d ? '#8fffb0' : '#ffe9a8', 7);
    text(s, x + 18, ry, d ? '#b8e8c4' : open ? '#ffffff' : '#c9bfa8', 7, 'left');
  });
  ctx.restore();
  return { x, y, w: W, h: H };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    const r = base(game, now);
    try { if (wk1Shown(game)) { WK1.rect = wk1Draw(game, now); WK1.at = performance.now(); } else WK1.rect = null; } catch (e) { WK1.rect = null; }
    return r;
  };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      if (G && G.profile) wk1Tick(G);
      const R = WK1.rect;
      if (R && wk1Shown(G) && performance.now() - WK1.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; G.profile.wk1.open = !G.profile.wk1.open; G.save(); }
    } catch (e) {}
    return uw(dt);
  };
}

// ---------------------------------------------------------------- R5: coming up, on the title
const CUP = { x: 8, y: 10, w: 168 };
function cupLines(pr, t = Date.now()) {
  const out = [], d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  try {
    if (md >= 1218 && md <= 1231) out.push(['❄ Winter Hearth is on, until 31 Dec', '#bfe6ff']);
    else if (md >= 1201 && md < 1218) out.push([`❄ Winter Hearth in ${1218 - md} day${1218 - md === 1 ? '' : 's'} (18 Dec)`, '#bfe6ff']);
    if (typeof lnxWon === 'function' && lnxWon(pr) && typeof lnxTime === 'function') {
      if (lnxTime(t)) out.push(['🏮 Lantern Night is on tonight', '#ffd9a0']);
      else { const n = (6 - d.getDay() + 7) % 7; out.push([n ? `🏮 Lantern Night ${n === 1 ? 'tomorrow' : `in ${n} days`}, 6 pm` : '🏮 Lantern Night tonight, 6 pm', '#ffd9a0']); }
    }
    if (pr.weekly && typeof weekNo === 'function' && pr.weekly.week === weekNo(t) && pr.weekly.done) out.push(['◉ Black Hole Lord beaten: back next week', '#c9bfa8']);
    else if ((pr.lv || 1) >= 5) out.push(["◉ This week's Black Hole Lord awaits", '#d8c8ff']);
    if (typeof loginGift === 'function' && typeof LOGIN_DAYS === 'number' && pr.login && typeof dayNo === 'function') {
      const claimed = pr.login.last === dayNo(t), day = (pr.login.streak || 0) % LOGIN_DAYS + 1, Gf = loginGift(pr, day);
      out.push([`✦ ${claimed ? 'Tomorrow' : 'Today'}: attendance day ${day}${Gf.card ? ', a card' : `, ${Gf.coins} coins`}`, '#fff4d8']);
    }
  } catch (e) {}
  return out.slice(0, 4);
}
{
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    try {
      const pr = game.saved; if (!pr || m.prev || game.menu !== m || (typeof EVB === 'object' && EVB.on)) return;
      const L = cupLines(pr); if (!L.length) return;
      const H = 14 + L.length * 10, { x, y, w } = CUP;
      ctx.save();
      ctx.fillStyle = 'rgba(14,10,24,0.72)'; rrect(ctx, x, y, w, H, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(160,190,255,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, H - 1, 5); ctx.stroke();
      text('COMING UP', x + 7, y + 7, '#9fd8ff', 7, 'left');
      L.forEach(([s, c], i) => { let t = s; while (t.length > 6 && textW(t, 7) > w - 12) t = t.slice(0, -2) + '…'; text(t, x + 7, y + 17 + i * 10, c, 7, 'left'); });
      ctx.restore();
    } catch (e) {}
  };
}

// ---------------------------------------------------------------- R6: missed you (3 days or more away)
const MISSED = { away: 3 * 864e5, cap: 2 };
{
  const base = welcomeTick;
  welcomeTick = game => {
    const pr = game && game.profile, fresh = pr && game.welcomeRead !== pr, away = fresh && pr.lastPlayed ? Date.now() - pr.lastPlayed : 0;
    const r = base(game);
    try {
      if (fresh && away >= MISSED.away && (pr.lv || 1) >= 2 && typeof expNeed === 'function') {
        const need = expNeed(pr.lv || 1), more = Math.round(Math.min(need * MISSED.cap, need * WELCOME.restPerHour * away / 3600000));
        if (more > (pr.restedExp || 0)) pr.restedExp = more;
        const C = game.goalCard;
        if (C && C.welcome && C.lines) { C.lines = C.lines.filter(s => !/^Rested:/.test(s)); C.lines.push(`Missed you! Rested: double EXP for the next ${pr.restedExp} EXP`); }
      }
    } catch (e) {}
    return r;
  };
}

;
//# sourceMappingURL=zch_34.js.map
