'use strict';
// THE FIRST DAY (onboarding, 2026-11-28, the user: "if 1000 people play i want atleast 20 to be players"; BUILD IT). A new player
// used to go title > class > a 9-row colour editor > A WARNING > a wall of 500 partners > a second loading screen > the hub
// lobby > inside the house > out to find a monster. Now:
//   5. NAME AND START   after the class, one short step: a name (filled in, editable, a die for another) and START, with
//                       "Customize look" opening the full editor (ui.js customMenu). The look stays the class's own.
//   4. STARTER PARTNERS six good starters in big cards, one line each; "See all" (or Tab) opens the full list (charmake.js).
//   1. NO SECOND LOAD   a hero made in a slot with no hero yet takes the world already built for the title (its seed is
//                       WORLD_SEED, so the next load builds the very same world) and starts at once (ui.js customDone).
//                       Replacing a saved hero still reloads once, as before, for a new world: main.js then starts them here.
//   2. NO LOBBY         a new hero goes straight into the world; the hub is unchanged for everyone else.
//   6. OUTDOORS         just outside the front door in Hearthvale in the morning (a new hero's clock starts at DAY.start),
//                       Grandpa beside the door, and a few Puddle Slimes past the west bridge. The very first kill always
//                       drops a card (once per hero).
//   3. GRANDPA          instead of the warning: Grandpa's warm send-off in the talk box and a first goal, "Grandpa's errand":
//                       bring him a card from a slime on the road west. It is the quest tracker's first line, with a green
//                       pointer (to the slimes, then back to him). Talk to him with the card: a small gift, and he sends you
//                       on to the Gate Warden (Chapter I).
// Kept on the hero as pr.firstDay = { step: 'start' | 'card' | 'home' | 'done', kill: 1 once the first kill's card is
// settled, at }. Only new heroes get it, so every older save simply has none and nothing here touches them.
const FIRSTDAY = {
  col: '#8fffb0', edge: '#103a20', gold: 100, cardTier: 5, slimes: 3, nameMax: 12,
  // the errand pointer's own ring at the screen's edge (chapters.js drawGoalPointer: 0 the story, 1 the return arrow and Homecoming)
  slot: 2,
  // the starters, best first (only those the partner list really offers are shown, charmake.js charList): four townsfolk and two
  // monsters with their own fighting art. Every partner grows the same way; the lines are who they are.
  starters: [
    ['n121', 'Squire Rowan', 'A steady shield and a brave heart. Never leaves your side.'],
    ['n112', 'Ranger Faye', 'Quick and keen-eyed. Usually the first one into a fight.'],
    ['n114', 'Priestess Sera', 'Calm and kind, and very hard to rattle.'],
    ['n115', 'Monk Bao', 'Iron stance, gentle smile. Takes a hit and keeps going.'],
    ['n126', 'Veteran Kord', 'Old scars, old tricks. He has walked every road.'],
    ['n131', 'Golden Paladin', 'A long march behind him, and he never seems to tire.'],
    ['nz067', 'Hunter Hask', 'Patient and sure. Hardly ever misses.'],
    ['nz068', 'Strongman Brok', 'Carries twelve barrels for fun. Carries friends too.'],
  ],
  monsters: [
    ['m007', 'Axe Lupine', 'A wolf with an axe and a big, loyal heart.'],
    ['m202', 'Royal Soldier', 'Drilled, polite and always ready.'],
    ['m027', 'Royal Guard', 'Heavy armour, steady feet.'],
    ['m030', 'Shadow Squire', 'Quiet as a shadow, fierce in a fight.'],
    ['m019', 'Orc Raider', 'Gruff, loud, and fiercely loyal once won over.'],
  ],
  rule: 'They walk beside you and grow with you.',   // (LIST2 decision 2 said more; 2026-12-26 R78: shorter, and the long line ran under BACK on a phone)
};
const fdState = pr => (pr && pr.firstDay) || null;
const fdIsFresh = pr => { const F = fdState(pr); return !!F && F.step === 'start'; };
// (2026-11-30: also 'shore' and 'house', the beach quest's steps, beachstart.js)
// (and 'fuse', the fountain step after Grandpa, 2026-11-30)
const fdActive = pr => { const F = fdState(pr); return !!F && (F.step === 'card' || F.step === 'home' || F.step === 'shore' || F.step === 'fuse' || F.step === 'house'); };
// a brand-new hero (ui.js customDone): the first day starts with their first step into the world
// (LIST2 item 6: the FIRST STEPS list is made here too, at real hero creation, not in newProfile; funnel.js adds its record)
// (2026-11-30: a hero who will wake on Driftwood Shore gets no FIRST STEPS list: the beach quest teaches the same things one at a time
// and gives its rewards at the end, beachstart.js bsFinish)
function fdNewHero(pr) { if (pr) { pr.firstDay = { step: 'start', at: Date.now() }; if (typeof bsReg === 'function' && typeof BEACH === 'object') pr.fgoals = { on: false, shore: true }; else if (typeof fgoalStart === 'function') fgoalStart(pr); } return pr; }
// LIST2 item 4: the errand's guidance lives its full life on screen (calmpop.js), the next message waits
const fdToast = (game, str, col) => (typeof calmPriorityToast === 'function' ? calmPriorityToast(game, str, col) : game.toast(str, col));
const fdGuest = game => !!(game && game.net && game.net.role === 'guest');
// item 1: can this hero start in the world already built? Only when no hero of this slot owns WORLD_SEED (a slot with no hero
// built its title world from the spare seed, zch_world_seed, worldgen.js readWorldSeed), and never for a co-op guest's page.
function fdCanStartHere(game) {
  try { if (/[?&](seed|join)=/.test(location.search)) return false; } catch (e) { return false; }
  if (game.net || typeof WORLD_SEED === 'undefined' || typeof makeOverworld !== 'function') return false;
  return !(game.saved && game.saved.worldSeed === WORLD_SEED);
}

// ---------------------------------------------------------------- 5. the name step (a 'custom' menu with m.fdQuick)
function fdQuickMenu(game, cls) {
  const m = customMenu(cls, null), C = CLASSES[cls];
  if (!C.chef) m.name = randomHeroName('Hero');
  // (on a phone the name box only takes focus when tapped, so the keyboard does not cover the screen at once)
  return Object.assign(m, { fdQuick: true, fdFrom: true, fdCur: typeof TOUCH !== 'undefined' && TOUCH.on ? 1 : 0, t: 0 });
}
const FDQ = { name: { x: 352, y: 128, w: 196, h: 22 }, dice: { x: 552, y: 128, w: 22, h: 22 }, start: { x: 352, y: 170, w: 222, h: 26 }, look: { x: 352, y: 206, w: 222, h: 22 }, hero: { x: 178, y: 236 } };
function fdQuickUpdate(game, m, dt) {
  m.dirT += dt; m.t = (m.t || 0) + dt;
  const onName = m.fdCur === 0, up = hit('ArrowUp'), down = hit('ArrowDown') || hit('Tab'), go = () => { m.fdCur = 1; if (m.later) m.edit = true; customDone(game, m); };   // (later: the name asked at home, stay.js)
  if (!onName && typed.some(ch => /^[\w \-']$/.test(ch))) m.fdCur = 0;   // (start typing anywhere: the letters go into the name)
  if (m.fdCur === 0) {
    for (const ch of typed) if (/^[\w \-']$/.test(ch) && m.name.length < FIRSTDAY.nameMax) m.name += ch;
    if (hit('Backspace')) m.name = m.name.slice(0, -1);
    if (hit('ArrowLeft') || hit('ArrowRight')) m.name = randomHeroName(m.name);   // (a gamepad can't type: ←→ rolls a name)
  } else {
    if (hit('KeyW')) m.fdCur = Math.max(0, m.fdCur - 1);
    if (hit('KeyS')) m.fdCur = Math.min(2, m.fdCur + 1);
  }
  if (up) m.fdCur = Math.max(0, m.fdCur - 1);
  if (down) m.fdCur = (m.fdCur + 1) % 3;
  m.row = m.fdCur === 0 ? 0 : customRows(m).length - 1;   // (phonetype.js offers the keyboard while the row is the name)
  if (clicked(FDQ.dice.x, FDQ.dice.y, FDQ.dice.w, FDQ.dice.h)) { m.fdCur = 0; m.name = randomHeroName(m.name); }
  else if (clicked(FDQ.name.x, FDQ.name.y, FDQ.name.w, FDQ.name.h)) m.fdCur = 0;
  const openLook = () => { m.fdQuick = false; m.row = 0; if (m.later) m.edit = true; };
  if (clicked(FDQ.look.x, FDQ.look.y, FDQ.look.w, FDQ.look.h)) { openLook(); return; }
  if (clicked(FDQ.start.x, FDQ.start.y, FDQ.start.w, FDQ.start.h)) { go(); return; }
  if (hit('Escape')) { if (m.later) { go(); return; } game.menu = { type: 'class', cur: m.cls, sure: true }; return; }
  // (on the name, J and F are letters: only Enter starts)
  if (hit('Enter', 'NumpadEnter') || (!onName && hit('KeyJ', 'KeyF', 'Space'))) { consume('Enter'); if (m.fdCur === 2) openLook(); else go(); }
}
function fdQuickDraw(game, m, now) {
  const vg = ctx.createRadialGradient(VW * 0.3, VH * 0.55, 30, VW / 2, VH / 2, VW * 0.75);
  vg.addColorStop(0, 'rgba(48,32,20,0.8)'); vg.addColorStop(1, 'rgba(4,2,12,0.96)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  goldTitle('NAME YOUR HERO', VW / 2, 26, 15, now);
  const C = CLASSES[m.cls], H = FDQ.hero, look = lookOf(m);
  // the hero on a soft lit stone, turning through their facings
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pg = ctx.createRadialGradient(H.x, H.y, 2, H.x, H.y, 64); pg.addColorStop(0, 'rgba(255,214,120,0.45)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(H.x, H.y, 64, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#382518'; ctx.beginPath(); ctx.ellipse(H.x, H.y + 3, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6488'; ctx.beginPath(); ctx.ellipse(H.x, H.y, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(H.x, H.y, 40, 9, 0, 0, Math.PI * 2); ctx.stroke();
  const dir = [2, 1, 0, 3][Math.floor(now / 1500) % 4];
  drawPlayerPreview(m.cls, look, customWlook(game, m), 'idle', dir, H.x, H.y, 4.2, now, true);
  text(m.name || ' ', H.x, 270, '#ffffff', 12);
  text(className(m.cls), H.x, 286, '#e8be64', 8.5);
  if (C.title) text(C.title, H.x, 299, '#8fd0ff', 7.5);
  // the name, START and the look
  text('Name', FDQ.name.x, FDQ.name.y - 10, m.fdCur === 0 ? '#ffd23f' : '#e8e2cf', 9, 'left');
  panel(FDQ.name.x, FDQ.name.y, FDQ.name.w, FDQ.name.h, m.fdCur === 0 ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
  text(m.name + (m.fdCur === 0 && Math.floor(now / 450) % 2 ? '|' : ''), FDQ.name.x + 8, FDQ.name.y + 11, '#ffffff', 10, 'left');
  panel(FDQ.dice.x, FDQ.dice.y, FDQ.dice.w, FDQ.dice.h, '#8a6ad0', 'rgba(50,33,21,0.92)'); text('🎲', FDQ.dice.x + 11, FDQ.dice.y + 11, '#d8c8ff', 9);
  const S = FDQ.start, L = FDQ.look;
  if (m.fdCur === 1) { ctx.fillStyle = 'rgba(255,210,63,0.12)'; rrect(ctx, S.x - 4, S.y - 3, S.w + 8, S.h + 6, 6); ctx.fill(); }
  if (m.fdCur === 2) { ctx.fillStyle = 'rgba(255,210,63,0.12)'; rrect(ctx, L.x - 4, L.y - 3, L.w + 8, L.h + 6, 6); ctx.fill(); }
  popupButton({ ...S, label: m.later ? 'THAT’S MY NAME  ▸' : 'START  ▸', primary: true, col: '#ffd27a' }, now);
  popupButton({ ...L, label: 'Customize look', on: m.fdCur === 2, col: '#8fd0ff' }, now);
  text('Your look can change any time at the Stylist in town.', S.x + S.w / 2, L.y + L.h + 14, '#c9c1a8', 7.5);
  text(m.fdCur === 0 ? 'Type a name · ←→ or 🎲: another name · Enter: start · ↓: more · Esc: back' : '↑↓ choose · Enter: pick · type to rename · Esc: back', VW / 2, 346, '#b8ae96', 7.5);
}

// ---------------------------------------------------------------- 4. the starter partners
const FDP = { w: 178, h: 104, gap: 10, y0: 52, see: { x: VW / 2 + 76, y: 282, w: 142, h: 22 }, name: { x: VW / 2 - 71, y: 282, w: 142, h: 22 }, pick: { x: VW / 2 - 218, y: 282, w: 142, h: 22 } };
const fdpCell = i => { const x0 = (VW - (FDP.w * 3 + FDP.gap * 2)) / 2; return { x: x0 + (i % 3) * (FDP.w + FDP.gap), y: FDP.y0 + Math.floor(i / 3) * (FDP.h + FDP.gap), w: FDP.w, h: FDP.h }; };
let FD_STARTERS = null;
function fdStarters() {
  if (FD_STARTERS && FD_STARTERS.length) return FD_STARTERS;
  const has = (tab, id) => { try { return charList(tab).some(c => c.id === id); } catch (e) { return false; } };
  const folk = FIRSTDAY.starters.filter(s => has('n', s[0])), mons = FIRSTDAY.monsters.filter(s => has('m', s[0]));
  const out = [...folk.slice(0, 4), ...mons.slice(0, 2)];
  for (const s of [...folk.slice(4), ...mons.slice(2)]) if (out.length < 6) out.push(s);
  // (should the lists ever change: any townsfolk with their own fighting art fill the rest)
  if (out.length < 6) { try { for (const c of charList('n')) { if (out.length >= 6) break; const S = charSrc(c.id); if (S && charOwn(S, 'atk1') && !out.some(o => o[0] === c.id)) out.push([c.id, c.name, 'Ready to walk the road with you.']); } } catch (e) {} }
  return (FD_STARTERS = out.map(([id, name, line]) => ({ id, name: (typeof charName === 'function' && charName(id)) || name, line })));
}
function fdStarterMenu(back) { return { type: 'fdpartner', back, cur: 0 }; }
function fdSeeAll(game, m) { const cp = charPick(m.back, 'partner'); cp.fdBack = m; game.menu = cp; }
function updateFdPartner(game, m) {
  const L = fdStarters(); if (!L.length) { fdSeeAll(game, m); return; }
  const k = navInput(), n = L.length; m.cur = Math.min(m.cur, n - 1);
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u || k.d) m.cur = (m.cur + 3) % (n > 3 ? 6 : n) % n;
  for (let i = 0; i < n; i++) { const R = fdpCell(i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (hit('Tab') || btnHit(FDP.see)) { consume('Tab'); fdSeeAll(game, m); return; }
  if (btnHit(FDP.name) || hit('KeyN')) { m.back.random = false; m.back.fromPartner = true; game.menu = m.back; return; }
  if (btnHit(FDP.pick)) k.ok = true;
  if (k.back) { game.menu = m.back.random ? { type: 'class', cur: m.back.cls, sure: true } : m.back; return; }
  if (k.ok) { const B = m.back; B.partner = L[m.cur].id; customDone(game, B); }
}
function drawFdPartner(game, m, now) {
  ctx.fillStyle = 'rgba(6,6,14,0.93)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('CHOOSE YOUR PARTNER', VW / 2, 22, 14, now);
  text('Someone to walk the road with you. Here are six good friends to start with.', VW / 2, 39, '#e8e2cf', 8);
  const L = fdStarters();
  ctx.imageSmoothingEnabled = false;
  L.forEach((P, i) => {
    const R = fdpCell(i), on = i === m.cur, S = charSrc(P.id);
    panel(R.x, R.y, R.w, R.h, on ? '#ffd23f' : '#5a4630', on ? 'rgba(70,52,22,0.95)' : 'rgba(30,20,13,0.94)');
    ctx.fillStyle = on ? 'rgba(255,214,120,0.14)' : 'rgba(0,0,0,0.25)'; rrect(ctx, R.x + 5, R.y + 5, 58, R.h - 10, 4); ctx.fill();
    (on ? drawCharWalking : drawCharThumb)(P.id, R.x + 34, R.y + R.h - 12, 52, 78, 2, now);
    text(P.name, R.x + 70, R.y + 16, on ? '#ffd23f' : '#ffffff', 9, 'left');
    text(`${P.id[0] === 'm' ? 'Monster' : 'Townsfolk'}${S && charOwn(S, 'atk1') ? ' · own attacks' : ''}`, R.x + 70, R.y + 29, '#9fd8ff', 7, 'left');
    wrap(P.line, R.w - 78, 7.5).slice(0, 4).forEach((ln, j) => text(ln, R.x + 70, R.y + 46 + j * 11, '#e8e2cf', 7.5, 'left', false));
  });
  popupButton({ ...FDP.pick, label: 'CHOOSE  [Enter]', primary: true, col: '#ffd27a' }, now);
  popupButton({ ...FDP.see, label: 'See all  [Tab]', col: '#8fd0ff' }, now); popupButton({ ...FDP.name, label: 'Name & look  [N]', col: '#8fd0ff' }, now);
  let sz = 7.5; while (sz > 7 && textW(FIRSTDAY.rule, sz) > VW - 24) sz -= 0.25;
  text(FIRSTDAY.rule, VW / 2, 322, '#ffe0a8', sz);
  text('Arrows or click: choose · Enter or click again: pick · Tab: see everyone · Esc: back', VW / 2, 338, '#c9c1a8', 7);
}
MAIN_MENU_UPDATE.fdpartner = (g, m2, d) => updateFdPartner(g, m2, d);
MAIN_MENU_DRAW.fdpartner = (g, m2, t) => drawFdPartner(g, m2, t);

// ---------------------------------------------------------------- 6. the first step outside
function fdWestSpot() {
  const ti = REGIONS.indexOf(TOWN_REG), B = ti > 0 && WILDS.bridges ? WILDS.bridges[ti - 1] : null;
  if (B) return { x: (B.x0 - 2) * T, y: (B.y + (B.h || 2) / 2) * T, R: REGIONS[ti - 1] };
  return { x: TOWN_OX - 3 * T, y: TOWN_OY + 18 * T, R: REGIONS[Math.max(0, ti - 1)] };
}
function fdSlimeSp() {
  for (const sp of ['006', '203']) if (D.monsters[sp] && SPECIES[sp]) return sp;
  const L = ZONES[0].mobs.filter(id => D.monsters[id] && SPECIES[id]);
  return L.sort((a, b) => SPECIES[a].hp - SPECIES[b].hp)[0] || null;
}
// a few of the weakest monsters just past the west bridge, so the first fight comes within the first half minute
function fdPlaceSlimes(w) {
  const sp = fdSlimeSp(), W0 = fdWestSpot(); if (!sp || !w || !w.map || w.actors.some(a => a.fdSlime && !a.dead)) return 0;
  let n = 0;
  for (let k = 0; k < FIRSTDAY.slimes; k++) {
    const m = makeMonster(sp, 0, W0.x, W0.y);
    let at = null;
    for (let r = 0; r <= 10 * T && !at; r += T) for (let j = 0; j < 12 && !at; j++) {
      const a = j / 12 * Math.PI * 2 + k, x = W0.x - (k * 1.8 + 2) * T + Math.cos(a) * r, y = W0.y + (k - 1) * 1.3 * T + Math.sin(a) * r * 0.6;
      if (x < TOWN_OX - 8 && mapReach(w.map, x, y) && !w.blocked(x, y, m) && !mapSolidAt(w.map, x, y - 12)) at = { x, y };
      if (!r) break;
    }
    if (!at) continue;
    Object.assign(m, { x: at.x, y: at.y, home: { x: at.x, y: at.y }, dir: 1, region: W0.R ? W0.R.zone : 0, area: W0.R ? W0.R.key : undefined, fdSlime: true });
    m.ai.tx = at.x; m.ai.ty = at.y;
    w.actors.push(m); n++;
  }
  return n;
}
// Grandpa by the front door while the errand runs (on every build of the overworld)
function fdPlaceGrandpa(game, w) {
  const pr = game && game.profile; if (!w || !w.overworld || !(fdIsFresh(pr) || fdActive(pr)) || !D.npcs[GRANDPA.npc] || w.actors.some(a => a.fdGrandpa)) return;
  const at = findOpen(w, HOME_DOOR.x + TOWN_OX + 22, HOME_DOOR.y + TOWN_OY + 14), a = baseActor('npc', 2, at.x, at.y);
  Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, dir: 3, fdGrandpa: true, home: { x: at.x, y: at.y }, ai: { t: 0, still: true } });
  w.actors.push(a);
}
// (LIST2 item 5: and while the card is still to find, the slimes too: a reload or a trip indoors builds a world without them)
{ const base = makeOverworld; makeOverworld = (game, spawn, ...r) => {
  const w = base(game, spawn, ...r);
  try { fdPlaceGrandpa(game, w); } catch (e) { console.warn('firstday: grandpa', e); }
  try { const F = fdState(game && game.profile); if (F && F.step === 'card' && w && w.overworld && !fdGuest(game)) fdPlaceSlimes(w); } catch (e) { console.warn('firstday: slimes', e); }
  return w;
}; }
// the new hero's first step into the world: outside the front door, Grandpa's send-off, the errand
function fdStartHere(game, o = {}) {
  const pr = game.profile, F = fdState(pr) || fdNewHero(pr).firstDay;
  // (the first save lands now, as the reload used to make sure of; a test page's stubbed save writes nothing)
  try { saveFlush(); } catch (e) {}
  // a hero who took the spare seed owns it now: the next empty slot gets a world of its own (worldgen.js readWorldSeed)
  if (o.fresh && game.saved === pr && pr.worldSeed === WORLD_SEED) { try { localStorage.setItem('zch_world_seed', String(1 + Math.floor(Math.random() * 2147483646))); } catch (e) {} }
  game.goTown('home');
  // (2026-11-30: the new hero wakes on Driftwood Shore instead, beachstart.js; the outdoor start below is kept for a world with no beach)
  if (typeof bsWake === 'function' && bsReg()) { bsWake(game); if (o.secret) game.toast('A hidden hero answers: OmegaKingX!', '#ffd23f'); return; }
  const w = game.world; F.step = 'card'; F.at = Date.now();
  try { fdPlaceGrandpa(game, w); fdPlaceSlimes(w); } catch (e) { console.warn('firstday: placing', e); }
  if (w && w.player) w.player.dir = 3;   // (facing west, down the road)
  const name = (pr.look && pr.look.name) || 'Hero', P = typeof partnerOf === 'function' && partnerOf(pr);
  const m = dialogMenu('Grandpa', `Morning, ${name}. Look at you, all packed and ready. The kettle is still warm if you want it.`, null);
  m.pages = [P ? `${P.name} will walk with you. Out there, nobody should go alone.` : 'Out there, nobody should go alone. Stay close to your friends.',
    'Here is a little job to start you off: bring me back a card from a slime on the road west. Follow the green arrow, and come home safe.'];
  m.onDone = () => fdToast(game, '★ Grandpa’s errand: a card from a slime on the road west', FIRSTDAY.col);
  game.openMenu(m);
  game.save();
  if (o.secret) game.toast('A hidden hero answers: OmegaKingX!', '#ffd23f');
}
// a fresh hero reaching the world any other way (CONTINUE, then the hub's adventure) still starts outdoors with Grandpa
{ const ga = GAME.goAdventure; GAME.goAdventure = function (...a) { if (fdIsFresh(this.profile) && !this.net) return fdStartHere(this, {}); if (typeof bsOn === 'function' && bsOn(this.profile) && !this.net) return bsResume(this); return ga.apply(this, a); }; }
// the very first kill always drops a card (once per hero). LIST2 item 5: F.kill is set only once a card from the world has been
// picked up, so a reload or a trip indoors with the card still on the ground (gone with that world) keeps the promise; while one
// lies on the ground no other is added, and it stays there (keep) until picked up
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) {
  const n0 = w && w.drops ? w.drops.length : 0, out = base.call(this, game, w, m, ...r), F = fdState(game && game.profile);
  if (F && !F.kill && F.step !== 'done' && w && w.drops && m && !m.ally && SPECIES[m.sp] && !fdGuest(game)) {
    const fresh = w.drops.slice(n0).filter(d => d.kind === 'card');
    for (const d of fresh) { d.keep = true; d.noRoll = true; if (F.v === 2 && d.item && !d.item.fusion) d.item.tier = Math.max(d.item.tier || 0, FIRSTDAY.cardTier); }
    if (!fresh.length && !w.drops.some(d => d.kind === 'card' && !d.taken)) w.drops.push({ kind: 'card', item: makeCard(m.sp, F.v === 2 ? FIRSTDAY.cardTier : dropRank(m.tier || 0)), x: m.x, y: m.y, keep: true, noRoll: true });
  }
  return out;
}; }
// a card picked up: take it home to Grandpa. LIST2 item 5: only a card from the ground of the world (not mail, a gift, a quest's
// reward) that really landed in the bag (a level card becomes a letter instead, lvmail.js; a full bag sends it to Storage)
{ const pk = GAME.pickup; GAME.pickup = function (d, ...r) {
  const w = this.world, fromWorld = !!(d && d.kind === 'card' && w && Array.isArray(w.drops) && w.drops.includes(d));
  const out = pk.call(this, d, ...r), F = fdState(this.profile);
  const landed = fromWorld && !!(d.item && this.profile && Array.isArray(this.profile.cards) && this.profile.cards.includes(d.item));
  if (F && landed && F.step !== 'done' && !F.kill) { F.kill = 1; this.save(); }
  if (F && F.step === 'card' && landed) { F.step = 'home'; F.card = d.item && d.item.sp; fdToast(this, '★ Your first card! Take it home to Grandpa, by your front door', FIRSTDAY.col); this.save(); }
  return out;
}; }
// talking to Grandpa while the errand runs
{ const base = grandpaVisit; grandpaVisit = (game, ...r) => {
  const pr = game.profile, F = fdState(pr); if (!F || !(F.step === 'card' || F.step === 'home' || F.step === 'start' || F.step === 'shore' || F.step === 'fuse' || F.step === 'house')) return base(game, ...r);
  if (F.step === 'fuse') { game.openDialog('Grandpa', 'The Fusion Fountain is there in the plaza. Two cards go in, one stronger card comes out.', null); return; }
  if (F.step === 'house') { game.openDialog('Grandpa', 'Go on in and get warm. The kettle is on, and your bed is made.', null); return; }
  if (F.step === 'shore') { game.openDialog('Grandpa', 'There you are! I saw the boat go down. Come home once the shore is safe.', null); return; }
  if (F.step !== 'home') { game.openDialog('Grandpa', 'The slimes wait past the bridge, on the road west. Stay close to your partner.', null); return; }
  const c = (pr.cards || []).find(q => q.sp === F.card), cn = c && typeof cardName === 'function' ? cardName(c) : 'a card';
  const m = dialogMenu('Grandpa', F.shore ? `You’re home! I have not sat down since the squall took your boat. And what is this, ${cn}? Your very first card!` : `Well now, ${cn}! Your very first card. I knew you had it in you.`, null);
  // LIST2 item 1: the old bridge talk (story.js) no longer comes for a new hero, so its useful parts are said here, gently: the
  // rent is a later worry (with the 300 G it gave toward it), and the dog he keeps until the farm can feed it (pet.js). A hero who
  // already heard it at the bridge (pr.grandpa) is not told twice. pr.grandpa then starts the rent as before (rent.js).
  const told = !!pr.grandpa, gold = FIRSTDAY.gold + (told ? 0 : GRANDPA.gold);
  m.pages = ['Keep it in your deck: cards are a hunter’s best friends, after the ones who walk beside you.',
    ...(told ? [] : ['One thing for later: after your first chapter, the landlord will ask for the rent. You will manage it, and here is a little to put by.',
      'Your pup stays with me for now. Grow some crops, reach Farm Level 2 and take LOYAL HOUND at the Farm Board: then I bring it to you.']),
    ...(F.shore ? ['See the Fusion Fountain in the plaza? Two cards become one stronger card there. I caught a slime this morning: take its card, and fuse the two.'] : []),
    'The Gate Warden by the west road has real work for a hunter. Go and see him when you are ready. And here, for the road.'];
  // (a hero from the shore has one step left: going inside, beachstart.js bsFinish)
  // (a new hero has only their first card and their three spell cards: Grandpa adds a second card of the same monster, so the
  // fountain step fuses the two and no spell is lost)
  m.onDone = () => { if (F.step !== 'home') return; F.step = F.shore ? 'fuse' : 'done'; F.fz0 = (pr.stats && pr.stats.fusions) || 0;
    if (F.shore && typeof makeCard === 'function') { const g = makeCard(F.card || '006', F.v === 2 ? FIRSTDAY.cardTier : 0); pr.cards.push(g); if (Array.isArray(pr.deck) && !pr.deck.includes(g.uid)) pr.deck.push(g.uid); F.gift = g.uid; } pr.grandpa = pr.grandpa || true; pr.gold = (pr.gold || 0) + gold; fdToast(game, F.shore ? `★ Grandpa gave you ${gold} G and a slime card · now fuse your two slime cards at the fountain` : `★ Grandpa’s errand done · he slipped you ${gold} G`, '#ffd27a'); game.save(); };
  game.openMenu(m);
}; }
// 3. the tracker: the errand is the first line under the story's
{ const base = drawDailyTracker; drawDailyTracker = (game, y, ...r) => {
  const pr = game && game.profile, F = fdState(pr);
  if (fdActive(pr) && game.scene === 'world' && !fdGuest(game)) {
    // (the beach quest, beachstart.js: its title, how far along, and the step)
    const sh = F.shore || F.step === 'shore', n = F.step === 'shore' ? (F.s || 0) + 1 : F.step === 'home' ? bsSteps(F).length + 1 : F.step === 'fuse' ? bsSteps(F).length + 2 : bsSteps(F).length + 3, N = bsSteps(F).length + 3;
    text(sh ? `★ Washed Ashore ${n}/${N}` : '★ Grandpa’s errand', VW - 8, y, '#ffd23f', 8, 'right');
    text(F.step === 'shore' ? bsStepText(F, bsSteps(F)[F.s || 0]) : F.step === 'house' ? 'Go inside your house' : F.step === 'fuse' ? 'Fuse your two slime cards at the Fusion Fountain (plaza)' : F.step === 'card' ? 'Bring Grandpa a card from a slime (road west)' : sh ? 'Cross into Hearthvale: show Grandpa your card' : 'Show Grandpa your card (by your door)', VW - 8, y + 10, '#ffffff', 7.5, 'right');
    y += 24;
  }
  return base(game, y, ...r);
}; }
// and its green pointer: to the nearest of the slimes (or the west bridge), then back to Grandpa
function fdGoal(game, w) {
  const pr = game.profile, F = fdState(pr); if (!fdActive(pr) || fdGuest(game) || !w || !w.overworld || w.interior || !w.player) return null;
  const p = w.player;
  // (LIST2 item 5: a card lying on the ground comes first)
  if (F.step === 'card' && Array.isArray(w.drops)) { let c = null, cd = Infinity; for (const d of w.drops) if (d.kind === 'card' && !d.taken) { const k = Math.hypot(d.x - p.x, d.y - p.y); if (k < cd) { cd = k; c = d; } } if (c) return { x: c.x, y: c.y }; }
  if (F.step === 'shore') return typeof bsGoal === 'function' ? bsGoal(game, w) : null;
  if (F.step === 'house') return { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY + 4 };
  if (F.step === 'fuse') return { x: ALTAR_W.x, y: ALTAR_W.y + 18 };
  if (F.step === 'home') { const g = w.actors.find(a => a.fdGrandpa && !a.away); return g ? { x: g.x, y: g.y } : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY }; }
  let best = null, bd = Infinity;
  for (const a of w.actors) if (a.fdSlime && !a.dead) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } }
  if (best) return { x: best.x, y: best.y };
  const W0 = fdWestSpot(); return p.x > W0.x + 3 * T ? { x: W0.x, y: W0.y } : null;   // (past the bridge, with no slime left: any monster will do, no arrow)
}
{ const base = drawStoryTracker; drawStoryTracker = (game, w, now, ...r) => {
  const out = base(game, w, now, ...r);
  try { const g = fdGoal(game, w); if (g && w.cam) drawGoalPointer(w, g, now, FIRSTDAY.col, FIRSTDAY.edge, true, FIRSTDAY.slot); } catch (e) {}
  return out;
}; }
// the FIRST STEPS checklist (firstgoals.js, loaded before this file): its step 4 is Grandpa's errand
if (typeof FGOAL !== 'undefined' && FGOAL) {
  FGOAL.goalDone = pr => { const F = fdState(pr); return !!F && F.step === 'done'; };
  FGOAL.goalText = 'Bring Grandpa a slime’s card';
}
