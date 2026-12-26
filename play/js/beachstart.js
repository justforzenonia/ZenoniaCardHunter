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
