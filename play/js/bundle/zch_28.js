'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_28.js'] = 1;
// ==== js/unlocks.js ====
'use strict';
// UNLOCKS: so a new hero isn't met by every system at once (FIRST_SESSION.md), the game's side systems open one at a time as
// the hero grows. Until something opens it is fully out of the way: its HUD pill or button is hidden, its keys do nothing, its
// tips wait, and its hub option is dimmed with the level it needs. When it opens, an UNLOCKED card says what it is and how to use it.
// The whole order lives in UNLOCKS below. A save from before this (a hero above Lv 3 with no unlock record) starts with everything.
const UNLOCKS = [
  { id: 'block',    lv: 3,  name: 'BLOCK',            how: 'Hold L to guard: it soaks blows from every side and deflects spells.', keys: [], tips: ['block', 'parry', 'gbreak'] },
  { id: 'workshop', lv: 4,  name: 'WORKSHOP',         how: 'Press Z (or the pill on the left) to craft gear from your materials.', keys: ['KeyZ'], tips: ['workshop'] },
  { id: 'log',      lv: 5,  name: 'LOG & TITLES',     how: 'X opens the game log; Y opens your titles, each with its own passives.', keys: ['KeyX', 'KeyY'], tips: ['gamelog'] },
  { id: 'summon',   lv: 6,  name: 'SUMMON',           how: 'Spend coins on new cards: the Card Oracle in the Card Hall, Hearthvale.', keys: [], tips: ['summon'] },
  { id: 'season',   lv: 6,  name: 'SEASON & DAILY',   how: 'P opens the season track; daily contracts (top right) and a gift reward each day you play.', keys: ['KeyP'], tips: ['season', 'claim', 'contracts'] },
  { id: 'layer',    lv: 8,  name: 'LAYER',            how: 'Press V to transcend: +40% power for a while, and layer your cards into one big spell.', keys: [], tips: ['layer', 'ki', 'kiready'] },
  { id: 'ranked',   lv: 10, name: 'RANKED ARENA',     how: 'The hub (H) now offers the Ranked Arena: climb ten leagues for coins, cards and gear.', keys: [], tips: [] },   // (online co-op is open from the start: friends can play together from their first minute)
  { id: 'tower',    lv: 15, name: 'ABYSS TOWER',      how: 'Press U to climb the Abyss Tower, floor by floor.', keys: ['KeyU'], tips: ['tower'] },
  { id: 'sets',     lv: 15, name: 'CARD SETS',        how: 'Press O to see card sets: collect a set for a lasting bonus.', keys: ['KeyO'], tips: ['sets'] },
  // H2 (2026-11-27): the end-game rows of the hub and the pause menu wait for their time too (endgaterows.js hides them).
  // late: an older record gets these by what the hero has already reached (unlocksOf), never all at once.
  // when: opens by a deed, not a level (need: the words the UNLOCKS list shows meanwhile)
  // (online co-op is not gated: it stays open from a hero's first minute)
  { id: 'training', lv: 3,  name: 'TRAINING',         how: 'The hub (H) now has TRAINING: a dummy that never falls, to try your combos on.', keys: [], tips: [], late: true },
  // (2026-11-30: the ONLINE MARKET is no longer an unlock: the user wants it on the hub from the start; endgaterows.js)
  // (2026-11-30: RANKING is no longer an unlock either: the user wants the online ranking on the hub from the start; endgaterows.js)
  { id: 'ascension', lv: MAX_LV, name: 'ASCENSION',   how: 'Esc now shows ASCENSION: every bar of EXP past the cap is a point for a lasting bonus.', keys: [], tips: [], late: true },
  { id: 'heart',    lv: Infinity, name: 'HEART',      how: "Esc now shows HEART: the Goddess's Heart and its gentle passive web.", keys: [], tips: [], late: true,
    need: "Opens when the Goddess's Heart is yours", when: pr => !!(pr[HEART_KEY] || (typeof hsOwned === 'function' && hsOwned(pr, 'heart'))) },
];
// (heart.js loads later: its HEART.key, written out here)
const HEART_KEY = 'heartBought';
const UNLOCK_BY = Object.fromEntries(UNLOCKS.map(u => [u.id, u]));
const UNLOCK_TIP = Object.fromEntries(UNLOCKS.flatMap(u => u.tips.map(t => [t, u.id])));
const UNLOCK_FX = { show: 4200, slide: 300 };
// the hero's unlock record (made on first look; an older hero above Lv 3 gets everything at once)
function unlocksOf(pr) {
  if (!pr) return null;
  if (!pr.unlocks) pr.unlocks = (pr.lv || 1) > 3 ? Object.fromEntries(UNLOCKS.filter(u => !u.late).map(u => [u.id, true])) : {};
  if (pr.unlocks.online && !pr.unlocks.ranked) pr.unlocks.ranked = true;   // (an older record: RANKED & ONLINE was one unlock)
  // H2: once per hero, the end-game rows it already qualifies for open quietly, so nobody loses a menu they had
  if ((pr.unlockMig || 0) < 2) { pr.unlockMig = 2; for (const u of UNLOCKS) if (u.late && !pr.unlocks[u.id] && unlockDue(pr, u)) pr.unlocks[u.id] = true; }
  return pr.unlocks;
}
const unlocked = (pr, id) => { const U = unlocksOf(pr); return !U || !UNLOCK_BY[id] || !!U[id]; };
const unlockedHere = id => unlocked(window.GAME && GAME.profile, id);
function unlock(game, id) {
  const U = unlocksOf(game.profile); if (!U || U[id]) return;
  U[id] = true; (game.unlockQ = game.unlockQ || []).push(id); game.profile.unlockWait = unlockGap(game.profile);
  // LIST2 item 8: the level this one opened at (a new hero's first hour: one unlock card per level-up)
  game.profile.unlockLvAt = game.profile.lv || 1; game.profile.unlockSame = 0;
  if (typeof logAdd === 'function') logAdd(game, `Unlocked: ${UNLOCK_BY[id].name}`, '#ffe08a');
  game.save();
}
// once a second in the world: the next system whose time has come opens, ONE at a time with 2.5 minutes of play between them.
// Early levels come fast (a new area's discovery bonus alone is Lv 3 within the first few areas), and several cards in a row
// were too much at once; the wait is kept on the hero, so a reload doesn't reset it. (BLOCK for a crowd still opens at once.)
const UNLOCK_GAP = 150000;
// LIST2 item 8: in a new hero's first hour (firstday.js pr.firstDay, under 60 minutes played) the gap is 5 minutes, and a second
// unlock at the same level waits for the next level-up (or another 5 minutes, so nothing stalls)
const UNLOCK_FIRST = { gap: 300000, ms: 3600000 };
const unlockFirstHour = pr => !!(pr && pr.firstDay && (pr.playMs || 0) < UNLOCK_FIRST.ms);
const unlockGap = pr => (unlockFirstHour(pr) ? UNLOCK_FIRST.gap : UNLOCK_GAP);
// the how-to line; on touch the hub is MORE ▸ HUB (LIST2 item 7)
function unlockHow(U) {
  const s = (U && U.how) || '';
  if (typeof TOUCH === 'undefined' || !TOUCH.on) return s;
  return s.replace(/The hub \(H\)/g, 'The hub (MORE ▸ HUB)').replace(/ \(K on the hub\)/g, '');
}
// has this system's time come? (its level, or its deed: the first Guardian down, a second day played, the Heart bought)
const unlockDue = (pr, u) => u.when ? u.when(pr) : (pr.lv || 1) >= u.lv || (u.id === 'summon' && pr.cleared && Object.keys(pr.cleared).length) || (u.id === 'season' && (pr.day || 0) >= 2);
function unlockTick(game) {
  const pr = game.profile; if (!pr) return;
  pr.unlockWait = Math.max(0, (pr.unlockWait || 0) - 1000); if (pr.unlockWait > 0) return;
  if (unlockFirstHour(pr) && pr.unlockLvAt === (pr.lv || 1) && (pr.unlockSame = (pr.unlockSame || 0) + 1000) < UNLOCK_FIRST.gap) return;
  const next = [...UNLOCKS].sort((a, b) => a.lv - b.lv).find(u => !unlocked(pr, u.id) && unlockDue(pr, u));
  if (next) unlock(game, next.id);
}
// BLOCK also opens the first time a crowd gets at you: three blows inside four seconds
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const r = dd(world, att, def, opts), G = window.GAME;
    if (r && G && G.world === world && def === world.player && att && att.kind === 'monster' && !unlocked(G.profile, 'block')) {
      const now = performance.now(); def.crowdHits = (def.crowdHits || []).filter(t => now - t < 4000); def.crowdHits.push(now);
      if (def.crowdHits.length >= 3) unlock(G, 'block');
    }
    return r;
  };
}
// ---------------------------------------------------------------- the gates
// keys: a locked system's keys are taken out before the world screen reads them; its pill can't be clicked either
const UNLOCK_PILLS = () => [['season', SEASON.pill], ['tower', TOWER.pill], ['sets', SETS.pill], ['workshop', CRAFT.pill], ['log', GLOG.pill]];
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    if (G && G.profile && !G.menu) {
      for (const u of UNLOCKS) if (!unlocked(G.profile, u.id)) for (const k of u.keys) pressed.delete(k);
      if (mouse.click) for (const [id, R] of UNLOCK_PILLS()) if (R && !unlocked(G.profile, id) && mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h) mouse.click = false;
    }
    if (G && G.profile && (G.unlockScan = (G.unlockScan || 0) - dt) <= 0) { G.unlockScan = 1000; unlockTick(G); }
    return uw(dt);
  };
}
// the fight keys: no guard before BLOCK, no transcending before LAYER (main.js readPad, for your own hero and a co-op guest's)
{
  const rp = readPad;
  readPad = map => {
    const pad = rp(map), G = window.GAME;
    if (map === SOLO && G && G.profile && G.scene === 'world') { if (!unlocked(G.profile, 'block')) pad.block = false; if (!unlocked(G.profile, 'layer')) pad.layer = false; }
    return pad;
  };
}
// HUD pieces: drawn only once their system is open
for (const [fn, id] of [['drawSeasonPill', 'season'], ['drawTowerPill', 'tower'], ['drawSetsPill', 'sets'], ['drawCraftPill', 'workshop'], ['drawLogPill', 'log'], ['drawLogFeed', 'log']]) {
  const f = window[fn]; if (typeof f !== 'function') continue;
  window[fn] = (...a) => (unlockedHere(id) ? f(...a) : undefined);
}
for (const [fn, id] of [['drawBlockButton', 'block'], ['drawLayerButton', 'layer']]) {
  const f = window[fn]; if (typeof f !== 'function') continue;
  window[fn] = (a, ...r) => (window.GAME && GAME.scene === 'world' && a === (GAME.world && GAME.world.player) && !unlockedHere(id) ? undefined : f(a, ...r));
}
// tips about a locked system wait until it opens (the watchers ask again every second, so they come in their time)
{
  const te = tipEvent;
  tipEvent = (game, id) => (UNLOCK_TIP[id] && !unlocked(game.profile, UNLOCK_TIP[id]) ? undefined : te(game, id));
}
// the daily attendance board waits for SEASON
{
  const lt = loginTick;
  loginTick = (game, w) => (unlocked(game.profile, 'season') ? lt(game, w) : undefined);
}
// the hub: Summon and Ranked are dimmed with the level they open at, and choosing one only says so
const HUB_LOCK = { summon: 'summon', ranked: 'ranked' };
{
  const hc = hubChoose;
  hubChoose = (game, id) => {
    const u = HUB_LOCK[id]; if (u && !unlocked(game.profile, u)) { game.toast(`${UNLOCK_BY[u].name} opens at Lv ${UNLOCK_BY[u].lv}${u === 'summon' ? ' (or when the first Guardian falls)' : ''}`, '#c9c1a8'); return; }
    return hc(game, id);
  };
  const dh = drawHub;
  drawHub = (game, m, now) => {
    if (!game.profile) return;   // (a frame of the hub before a hero is loaded: drawHub reads the hero's league)
    dh(game, m, now);   // (locked tiles draw their own LOCKED tag: pvp.js hubTile)
    drawHubToday(game);
  };
}
// ---------------------------------------------------------------- the UNLOCKED card (after the title sweep, titles.js)
{
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { tf(game, now); drawUnlockCard(game, now); };
}
function drawUnlockCard(game, now) {
  if (!game.unlockCard && game.unlockQ && game.unlockQ.length && !game.levelFx && !game.banner && !game.holeBanner && !game.goalCard) { game.unlockCard = { id: game.unlockQ.shift(), at: now }; if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); }   // (its own soft rising chime as it slides in: sfx.js)   // (after a level-up or an area banner, never over one)
  const C = game.unlockCard; if (!C) return;
  if (game.levelFx || game.banner || game.holeBanner || game.goalCard) { C.at = now - (C.shown || 0); return; }   // (a level-up or banner came along: the card waits, hidden, and picks up where it was)
  const t = now - C.at, U = UNLOCK_BY[C.id]; C.shown = t; if (t > UNLOCK_FX.show || !U) { game.unlockCard = null; return; }
  const how = unlockHow(U), k = Math.min(1, t / UNLOCK_FX.slide, (UNLOCK_FX.show - t) / UNLOCK_FX.slide), W = Math.min(VW - 16, Math.max(300, Math.ceil(textW(how, 7)) + 20)), H = 44, x = VW / 2 - W / 2, y = 96 - (1 - k) * 20;
  ctx.save(); ctx.globalAlpha = Math.max(0, k);
  ctx.fillStyle = 'rgba(16,10,24,0.92)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText(`UNLOCKED · ${U.name}`, VW / 2, y + 12, 9, { spacing: 1 });
  text(how, VW / 2, y + 30, '#e8e2cf', 7);
  ctx.restore();
}
// ---------------------------------------------------------------- what's ahead
// the next system still to open (the lowest level first), or null when everything is open
function nextUnlock(pr) { return UNLOCKS.filter(u => !unlocked(pr, u.id) && !u.when).sort((a, b) => a.lv - b.lv)[0] || null; }   // (H2: a deed-unlock like HEART is never "next at Lv")
// the level-up screen (journey.js) names it under the gains: something to look forward to
{
  const dl = drawLevelUp;
  drawLevelUp = (game, w, cam, now) => {
    dl(game, w, cam, now);
    const L = game.levelFx, N = L && nextUnlock(game.profile); if (!L || !N || L.t < 1300) return;
    const k = Math.min(1, (L.t - 1300) / 300, (3800 - L.t) / 300);
    ctx.save(); ctx.globalAlpha = Math.max(0, k);
    text(N.lv <= (game.profile.lv || 1) ? `Opening soon: ${N.name}` : `Next unlock: ${N.name} at Lv ${N.lv}`, VW / 2, 188, '#ffe08a', 7.5);
    ctx.restore();
  };
}
// the pause menu gets UNLOCKS: everything open so far, and what's ahead with the level it needs
PAUSE_OPTS.splice(PAUSE_OPTS.findIndex(o => o.id === 'hub'), 0, { id: 'unlocks', title: 'UNLOCKS', sub: "What's open, and what comes next", col: '#ffe08a' });
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'unlocks') { m.t += dt; const k = navInput(); if ((k.back || k.ok || mouse.click) && m.t > 120) { m.view = null; m.t = 0; } return; }   // (Enter, Esc or a click closes the list)
    const i = PAUSE_OPTS.findIndex(o => o.id === 'unlocks'), B = PAUSE_BTN(i), k = navInput();
    const open = m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h));
    up(game, m, dt);
    if (open && game.menu === m) { m.view = 'unlocks'; m.t = 0; }
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    dp(game, m, now);
    if (m.view !== 'unlocks') return;
    // (H2: fifteen systems now, so the rows close up to fit the screen: 24 px each down to 20)
    const pr = game.profile, RH = Math.min(24, Math.floor((VH - 60) / UNLOCKS.length)), W = 380, H = 40 + UNLOCKS.length * RH, x = VW / 2 - W / 2, y = VH / 2 - H / 2;
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(16,10,24,0.96)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('UNLOCKS', VW / 2, y + 14, 11, { spacing: 2 });
    [...UNLOCKS].sort((a, b) => a.lv - b.lv).forEach((u, i) => {
      const on = unlocked(pr, u.id), ry = y + 34 + i * RH;
      text(on ? '✔' : '🔒', x + 16, ry, on ? '#8fffb0' : '#8a8270', 8);
      text(u.name, x + 30, ry - 4, on ? '#ffe08a' : '#a8a0b8', 7.5, 'left');
      textIn(W - 40, on ? unlockHow(u) : u.need || `Opens at Lv ${u.lv}`, x + 30, ry + 6, on ? '#d8d0e4' : '#b8ae96', 7, 'left');
    });
    text('Enter, Esc or click: back', VW / 2, y + H - 8, '#b8ae96', 7);
  };
}
// a co-op guest's own keys (net.js netGuestFrame reads them, not updateWorldScene): the same gate, by the guest's own unlocks
{
  const gf = netGuestFrame;
  netGuestFrame = (game, dt) => {
    if (game.profile && !game.menu) for (const u of UNLOCKS) if (!unlocked(game.profile, u.id)) for (const k of u.keys) pressed.delete(k);
    if (game.profile && (game.unlockScan = (game.unlockScan || 0) - dt) <= 0) { game.unlockScan = 1000; unlockTick(game); }   // (a guest levels up in a friend's world too)
    return gf(game, dt);
  };
}
// ---------------------------------------------------------------- YOUR JOURNEY: the first goal, said once
// The first time a new hero (Lv 5 or under) steps out into Hearthvale, a card names the chapter and what to do first, the same
// words as the story tracker, and points at the gold arrow. Unlock cards wait until it has gone.
const GOAL_FX = { show: 7500, slide: 350 };
function goalCardTick(game) {
  const pr = game.profile, w = game.world; if (!pr || pr.goalShown || !w || !w.overworld || w.interior || game.menu) return;
  // LIST2 item 2: during Grandpa's errand (firstday.js) the errand is the only goal; the card comes once he sends you on
  if (pr.firstDay && pr.firstDay.step !== 'done') return;
  if (pr.firstDay && game.goalCard) return;
  if (((pr.lv || 1) > 5 && !pr.firstDay) || typeof storyChapter !== 'function') { pr.goalShown = true; return; }
  const C = storyChapter(pr); if (!C) { pr.goalShown = true; return; }
  const st = storyStep(pr), line = !st ? (C.giver.town != null ? `Talk to the ${C.giver.name}` : `Talk to the ${C.giver.name} in Hearthvale`) : stepText(st, C);
  // (calmExempt: an onboarding card always shows, calmpop.js)
  pr.goalShown = true; game.goalCard = { at: performance.now(), title: C.title, line, calmExempt: true }; game.save();
}
function drawGoalCard(game, now) {
  const C = game.goalCard; if (!C) return false;
  if (!C.rang && typeof SFX !== 'undefined') { C.rang = true; if (C.head === 'TRY AGAIN') { if (SFX.retry) SFX.retry(); } else if (SFX.notice) SFX.notice(); }   // (soft music-box notes, settling home for TRY AGAIN, two rising otherwise: sfx.js)
  const t = now - C.at, show = C.show || GOAL_FX.show; if (t > show || game.scene !== 'world') { game.goalCard = null; return false; }
  const k = Math.max(0, Math.min(1, t / GOAL_FX.slide, (show - t) / GOAL_FX.slide)), nx = Math.max(0, ((C.lines && C.lines.length) || 0) - 2), W = 320, H = 62 + nx * 11, x = VW / 2 - W / 2, top = Math.max(92, typeof hudTopOn === 'function' && hudTopOn() ? Math.round(HUD_TOP.cardSet ? HUD_TOP.cardBase : HUD_TOP.y) + 3 : 0), y = top - (1 - k) * 20;   // (a third line makes the card a little taller)
  // (2026-12-03: the card takes its place in the rows under the clock's banner, daynight.js HUD_TOP, and the message pills go under it)
  // (2026-12-07, the user: the screen "spazzes" with the WELCOME BACK card up: the clock that resets HUD_TOP is drawn only some
  // frames, so the card read its own foot back and slid 80 px down a frame, then snapped up. It now starts from the row above it.)
  if (typeof hudTopOn === 'function' && hudTopOn()) { if (!HUD_TOP.cardSet) HUD_TOP.cardBase = HUD_TOP.y; HUD_TOP.cardSet = true; HUD_TOP.y = top + H + 4; }
  ctx.save(); ctx.globalAlpha = k;
  // (dressed like the hub: dark glass with a warm glow at its head, gold corner swirls, a glassy bevel, and a divider with
  // little diamonds under the heading)
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6 * RES; ctx.shadowOffsetY = 2 * RES;
  const bg = ctx.createLinearGradient(0, y, 0, y + H); bg.addColorStop(0, 'rgba(44,29,18,0.95)'); bg.addColorStop(1, 'rgba(10,7,18,0.95)');
  ctx.fillStyle = bg; rrect(ctx, x, y, W, H, 6); ctx.fill(); ctx.restore();
  const hg = ctx.createRadialGradient(VW / 2, y + 10, 4, VW / 2, y + 10, W * 0.45); hg.addColorStop(0, 'rgba(255,210,120,0.16)'); hg.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = hg; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(200,170,110,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, x + 2.5, y + 2.5, W - 5, H - 5, 5); ctx.stroke();
  if (typeof hubFrame !== 'function' || !hubFrame(x - 3, y - 3, W + 6, H + 6, 0.5)) { ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke(); }
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.08)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, W - 8, 7); }
  { const dy = y + 19, dg = ctx.createLinearGradient(VW / 2 - 70, 0, VW / 2 + 70, 0); dg.addColorStop(0, 'rgba(232,190,100,0)'); dg.addColorStop(0.5, 'rgba(232,190,100,0.7)'); dg.addColorStop(1, 'rgba(232,190,100,0)'); ctx.fillStyle = dg; ctx.fillRect(VW / 2 - 70, dy, 140, 0.7);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(VW / 2 + s * (goldTextW(C.head || 'YOUR JOURNEY', 9) / 2 + 10), y + 12); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#e8be64'; ctx.fillRect(-1.6, -1.6, 3.2, 3.2); ctx.restore(); } }
  goldText(C.head || 'YOUR JOURNEY', VW / 2, y + 12, 9, { spacing: 2 });   // (C.head and C.lines: the WELCOME BACK card uses this too, sessionrecap.js)
  text(C.title, VW / 2, y + 26, '#ffe08a', 8);
  const L = C.lines || [`First: ${C.line} · follow the gold arrow`, 'Esc ▸ JOURNAL ▸ UNLOCKS shows what opens as you grow'];
  text(L[0], VW / 2, y + 39, '#ffffff', 7); if (L[1]) text(L[1], VW / 2, y + 51, '#d0c8dc', 7); for (let i = 2; i < L.length; i++) text(L[i], VW / 2, y + 62 + (i - 2) * 11, '#b0e0ff', 7);   // (each line past two makes the card 11 px taller)
  ctx.restore(); return true;
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { if (window.GAME) goalCardTick(GAME); return uw(dt); };
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { drawGoalCard(game, now); return tf(game, now); };   // (an unlock card waits while it shows: drawUnlockCard)
}
// ---------------------------------------------------------------- the end of a new hero's grace, said once
// Until the first Guardian falls (and below Lv 10) a fall only knocks your partner out (heropartner.js PARTNER_GRACE). The first
// time that grace is over in the world, the log and a toast say that from now on a fallen partner is goodbye.
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, pr = G && G.profile;
    // LIST2 decision 2 (gentle, 2026-11-28): said when the partner's grace really ends (heropartner.js partnerGraceOn: the first
    // Guardian beaten and Lv 10+). pr.pgraceOver is the new once-flag; a hero told under the old Lv 10 rule (pr.graceOver) who had
    // already beaten the Guardian then is not told again.
    if (pr && pr.graceOver && !pr.pgraceOver && typeof partnerGraceOn === 'function' && partnerGraceOn(pr)) pr.graceOver = false;   // (told under the old rule, but the grace is on again: tell them when it ends)
    if (pr && !pr.pgraceOver && typeof partnerGraceOn === 'function' && !partnerGraceOn(pr) && !G.levelFx) {
      const knew = !!pr.graceOver; pr.pgraceOver = pr.graceOver = true; if (knew) return uw(dt);
      const msg = 'The first Guardian has fallen: your partner’s grace is over, and a fall from now on is goodbye. (A fall only wears your gear down; a Smith mends it.)';
      G.toast(msg, '#ffd0a0'); if (typeof logAdd === 'function') logAdd(G, msg, '#ffd0a0'); G.save();
    }
    return uw(dt);
  };
}
// TODAY on the hub, under your hero's power: what waits for you right now (the daily gift and contracts once SEASON & DAILY is
// open, summon coins, rested EXP), so a returning player sees it at a glance
function drawHubToday(game) {
  const pr = game.profile; if (!pr) return;
  const rows = [], daily = unlocked(pr, 'season');
  if (daily) rows.push(pr.login && pr.login.last === dayNo() ? ['✔ Daily gift claimed', '#8fffb0'] : ['☀ Daily gift waiting: step outside', '#ffd27a']);
  if (daily && pr.daily && pr.daily.list) { const d = pr.daily.list.filter(c => c.done).length; rows.push([`Contracts ${d}/${pr.daily.list.length}${d === pr.daily.list.length ? ' ✔' : ''}`, d === pr.daily.list.length ? '#8fffb0' : '#e8e2cf']); }
  if (pr.coins) rows.push([`${pr.coins} summon coins${unlocked(pr, 'summon') ? '' : ' (Summon opens at Lv ' + UNLOCK_BY.summon.lv + ')'}`, '#ffd23f']);
  if (pr.restedExp > 0) rows.push([`Rested EXP: ${pr.restedExp} (double from monsters)`, '#9fd8ff']);
  if (typeof HUB_TODAY_EXTRA === 'function') rows.push(...HUB_TODAY_EXTRA(pr));   // (more lines from other systems: book.js, pats.js)
  if (!rows.length) return;
  const C = HUB_L.card, x = C.x + 12, y = C.y + 250 - bigG() * 3.5; text('TODAY', x, y, '#e8be64', 7, 'left');   // (the foot of the hub's player card, pvp.js)
  const pages = Math.ceil(rows.length / 3), pg = pages > 1 ? Math.floor(performance.now() / 4000) % pages : 0;   // (more than three: three at a time, turning every 4 s)
  if (pages > 1) text(`${pg + 1}/${pages}`, C.x + C.w - 12, y, '#b8ae96', 7, 'right');
  rows.slice(pg * 3, pg * 3 + 3).forEach(([s, c], i) => text(s.length > 30 ? s.slice(0, 29) + '…' : s, x, y + 10 + i * (9 + bigG() * 1.6), c, 7, 'left'));   // (7 px: smaller was hard to read)
}
// an area or chapter banner waits while a story card (goal, welcome, TRY AGAIN, wind-down) is up, then plays in full: drawn
// together, the banner's big title sat right behind the card and neither could be read. (Its clock only runs while drawn.)
{
  const db = drawBanner;
  drawBanner = (game, now, dt) => (game.goalCard ? undefined : db(game, now, dt));
}
// the tip window (tips.js) waits the same way: it slid in at the left over the card's edge. While a story card is up a tip neither
// starts nor counts down; it carries on once the card has gone.
{
  const dtp = drawTip;
  drawTip = (game, now, dt) => (game.goalCard ? undefined : dtp(game, now, dt));
}

;
// ==== js/settings.js ====
'use strict';
// SETTINGS (Esc ▸ SETTINGS): a few comforts, kept per browser (localStorage 'zch_settings'; the game plays fine without it).
//   LANGUAGE      English (the default), Auto (the device's language) or Español, Português, Français, Deutsch, Filipino,
//                 日本語: every drawn word is translated from a built-in dictionary (i18n.js), at once
//   VOLUME        everything you hear (sfx.js master; 0 still mutes it all)
//   MUSIC         how loud the music is beside the sound effects (bgm.js)
//   SCREEN SHAKE  full, half or off (drawWorld shakes by world.shake)
//   DAMAGE NUMBERS  the numbers that pop off every hit (floatText), on or off; words like PARRY! still show
//   TIPS          the tip windows (tips.js), on or off
//   NIGHT LIGHT   a warmer, dimmer screen for playing late (a CSS filter on the canvas), off, low or high
//   CHIMES        the soft music-box chimes under the hunting alerts and combat moments (reactions, Payback, Flawless,
//                 Rally: all through cues.js cuePlay), on or off
//   HUNT ALERTS   All, or Quiet: no "elite nearby", "new for your Monster Book" or "target is near" messages (cues.js)
//   RADAR         the little round map of what is near (radar.js), on or off
//   COMBAT HINTS  the aim corners under your spell's target (aimmark.js) and the reaction / weak point chips on your spell
//                 slots (reacthint.js) the timer lines under foe debuff chips (statustimer.js)
//                 the last-stretch outline (laststretch.js) and the combo timer line (combotimer.js), on or off; the reaction chips over foes and the spell warning ! always show
//   CALM FIELDS   monsters far below your level leave you alone unless hit (calmfoes.js), on or off
//   PERFORMANCE   SHARP (draws at the screen's own pixels, up to ~2.6 MP) or FAST (up to ~1 MP, with fewer filters and shadows,
//                 for slower phones; core.js RES_FIT, NATIVE RESOLUTION 2026-11-28); it applies on the next load
//   SEND / GET HERO  move a hero to another device with a short code (below)
//   TOUCH BUTTONS small, normal or large touch controls (touch.js), at once
//   VIBRATION     on phones and tablets that can (touch.js): a buzz when you are hit, parry or perfect-dodge
//   CONTROLS      the fight keys can be changed: attack, dash, block, Layer and the three spells (main.js SOLO)
//   GAME SERVER   (2026-11-19, the user chose "Phone app + friends") the computer whose game server keeps the MARKET board and
//                 passes heroes between devices: blank = the one this game came from. The phone app (and a friend far away, over
//                 Tailscale) types the PC's address here, e.g. 10.0.0.142 or 100.x.y.z; the port defaults to 8766. srvUrl() builds the links.
// E14 + J2 COMFORT (2026-11-27, the user said BUILD IT):
//   EFFECTS VOLUME  the sound effects alone (sfx.js's effects bus); the music keeps its own MUSIC row
//   TEXT SIZE     Normal or Large: Large draws small and middle game text (up to 12 px) about 1.2x, never more than 2 px bigger
//   BRIGHT HINTS  the dim grey hint lines (#9a917c and its cousins) drawn in a lighter grey; on by default on touch screens
//   REDUCED MOTION  no screen shake (your SCREEN SHAKE choice is kept for when it is off), damage numbers and the combo
//                 counter appear without the punch-in pop and hop
//   NO FLASHES    no colour washes over the screen, no white flash on a hit monster or its health bar
// I8 (2026-11-27): the rows are grouped into SOUND, DISPLAY, CONTROLS, COMFORT, SAVE and ONLINE tabs (SET_GROUPS below)
const SET_ROWS = [
  { id: 'lang',  name: 'LANGUAGE',       steps: LANGS.map(L => L[0]), label: v => langLabel(v) },   // (i18n.js: English is the default; Auto follows the device)
  { id: 'cozy',  name: 'COZY MODE',      steps: null, label: () => (SET.cozyPrev ? 'On  (press to undo)' : 'Off  (press for calm)'), act: () => setCozy() },
  { id: 'vol',   name: 'VOLUME',         steps: [0, 0.25, 0.5, 0.75, 1], label: v => `${Math.round(v * 100)}%` },
  { id: 'music', name: 'MUSIC',          steps: [0, 0.25, 0.5, 0.75, 1], label: v => `${Math.round(v * 100)}%` },
  // J2: the sound effects' own volume
  { id: 'fxVol', name: 'EFFECTS VOLUME', steps: [0, 0.25, 0.5, 0.75, 1], label: v => `${Math.round(v * 100)}%` },
  // J2: with REDUCED MOTION on, the shake is off whatever this says (the choice is kept)
  { id: 'shake', name: 'SCREEN SHAKE',   steps: [0, 0.5, 1], label: v => (SET.motion ? 'Off  (reduced motion)' : v === 0 ? 'Off' : v === 1 ? 'Full' : 'Half') },
  // E14 + J2 COMFORT rows
  { id: 'textSize', name: 'TEXT SIZE',   steps: ['normal', 'large'], label: v => (v === 'large' ? 'Large' : 'Normal') },
  { id: 'bright', name: 'BRIGHT HINTS',  steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'motion', name: 'REDUCED MOTION', steps: [false, true], label: v => (v ? 'On  (no shake or pops)' : 'Off') },
  { id: 'noFlash', name: 'NO FLASHES',   steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'nums',  name: 'DAMAGE NUMBERS', steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'tips',  name: 'TIPS',           steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'night', name: 'NIGHT LIGHT',    steps: [0, 1, 2], label: v => ['Off', 'Low', 'High'][v] },
  { id: 'chimes', name: 'CHIMES',        steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'alerts', name: 'HUNT ALERTS',   steps: [false, true], label: v => (v ? 'All' : 'Quiet') },
  { id: 'radar', name: 'RADAR',          steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'hints', name: 'COMBAT HINTS',   steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'calm',  name: 'CALM FIELDS',    steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'fast',  name: 'PERFORMANCE',    steps: [false, true], label: v => (v ? 'Fast' : 'Sharp') },
  { id: 'fps',   name: 'FRAME RATE',     steps: [60, 30], label: v => (v === 30 ? '30  (cooler, saves battery)' : typeof QL !== 'undefined' && QL.steady ? '60  (30 for now: runs evenly)' : '60  (smoothest)') },
  { id: 'tsize', name: 'TOUCH BUTTONS',  steps: [0.8, 1, 1.25], label: v => (v < 1 ? 'Small' : v > 1 ? 'Large' : 'Normal') },
  { id: 'vibe',  name: 'VIBRATION',      steps: [false, true], label: v => (v ? 'On' : 'Off') },
  { id: 'keys',  name: 'CONTROLS',       steps: null, label: () => 'Change keys' },
  { id: 'send',  name: 'SEND HERO',      steps: null, label: () => (SET_SHARE.code && Date.now() < SET_SHARE.until ? `Code: ${SET_SHARE.code}` : 'Get a code'), act: () => setSendHero() },
  { id: 'get',   name: 'GET HERO',       steps: null, label: () => 'Enter a code', act: () => setGetHero() },
  { id: 'server', name: 'GAME SERVER',   steps: null, label: () => (SET.server ? SET.server.replace(/^https:\/\//, '') : window.ZCH_SERVER ? `${srvHost()}  (press to change)` : (srvNeeded() ? 'Not set  (press to set)' : 'This one  (press to change)')), act: () => setServer() },
];
// (LIST2 item 12: a phone or tablet: a coarse pointer, or touch.js already woke)
function setCoarse() { try { return matchMedia('(pointer: coarse)').matches || (typeof TOUCH !== 'undefined' && TOUCH.on); } catch (e) { return false; } }
const SET = (() => {
  const def = { lang: 'en', vol: 1, music: 1, shake: 1, nums: true, tips: true, vibe: true, fast: false, radar: true, hints: true, calm: true, tsize: 1, night: 0, chimes: true, alerts: true, keys: {},
    // J2 / E14 defaults: effects at full, normal text, calm motion and flashes off (as before); bright hints on for touch screens
    fxVol: 1, textSize: 'normal', motion: false, noFlash: false, bright: (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })(),
    // (FRAME RATE: phones started at 30 until 2026-11-28, which halves the work and the heat; on a fast 120 Hz phone 30 felt like
    // lag in every step, so every device starts at 60 now, the user said BUILD IT; 30 stays in the row for battery)
    fps: 60 };
  // LIST2 item 12 (2026-11-28): a touch screen starts at Large text. A saved 'normal' counts as a choice only once the player has
  // changed TEXT SIZE themselves (textSizeSet, set below in the settings page); before that it was only the old default, saved along
  let out = def;
  try { out = Object.assign(def, JSON.parse(localStorage.getItem('zch_settings') || '{}')); } catch (e) { out = def; }
  if (setCoarse() && !out.textSizeSet && out.textSize !== 'large') out.textSize = 'large';
  // (2026-11-28, once: a 30 saved along from the old phone default becomes 60; a FRAME RATE the player chose, fpsSet, is kept)
  if (!out.fpsMig) { if (out.fps === 30 && !out.fpsSet) out.fps = 60; out.fpsMig = 1; }
  return out;
})();
const setSave = () => { try { localStorage.setItem('zch_settings', JSON.stringify(SET)); } catch (e) {} };
// the game server's address for a path ('market/list', 'save/share'…): SET.server if one is set, else the server this page came from
const srvNeeded = () => !/^https?:$/.test(location.protocol) || ['localhost', ''].includes(location.hostname) && !location.port;   // (the phone app: its pages come from inside the app)
// THE PUBLIC GAME SERVER (2026-11-19, the user's website): tools/build_release.py --server URL puts the website's address in
// window.ZCH_SERVER, so the website, a copy on another host and the phone app all meet there for co-op, the market and hero
// codes. A GAME SERVER set in SETTINGS still wins. A home PC's address (an IP) is plain http on port 8766; a name is https.
// WHERE THE SERVER IS (2026-12-23, ONLINE_STABILITY_LIST.md item 61): the website's server.json names the game server (tools/
// deploy_github.py), so it can move to a nearer place without a new app. Read at each start and kept for the next one; taken at once
// unless a room is open. Only https, only in the published game; no answer: the last known one, else the one built in.
// (off, item 109: parts of the online play turned off for everyone from outside, tools/net_switch.py; asked again every 10 minutes)
const ZSRV = { url: '', store: 'zch_srv', off: [], ok: u => typeof u === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(u) };
if (window.ZCH_SERVER) {
  try { const u = localStorage.getItem(ZSRV.store); if (ZSRV.ok(u)) ZSRV.url = u; } catch (e) {}
  try { const L = JSON.parse(localStorage.getItem('zch_net_off') || '[]'); if (Array.isArray(L)) ZSRV.off = L; } catch (e) {}
  const ask = () => fetch(String(window.ZCH_SITE).replace(/\/?$/, '/') + 'server.json?t=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
    if (j) { ZSRV.off = Array.isArray(j.off) ? j.off.map(String).slice(0, 20) : []; try { localStorage.setItem('zch_net_off', JSON.stringify(ZSRV.off)); } catch (e) {} }
    const u = j && String(j.server || '').replace(/\/+$/, ''); if (!ZSRV.ok(u)) return;
    try { localStorage.setItem(ZSRV.store, u); } catch (e) {}
    if (!(window.GAME && GAME.net)) ZSRV.url = u;
  }).catch(() => {});
  if (window.ZCH_SITE) { ask(); setInterval(() => { if (!document.hidden) ask(); }, 600000); }
}
const netSw = name => !ZSRV.off.includes(name);
const srvBase = () => { const s = SET.server || ZSRV.url || window.ZCH_SERVER || ''; return !s ? '' : /^https?:\/\//i.test(s) ? s.replace(/\/+$/, '') : `http://${s}`; };
const srvHost = () => srvBase().replace(/^https?:\/\//i, '');
function srvUrl(path) { path = String(path).replace(/^\//, ''); const b = srvBase(); return b ? `${b}/${path}` : path; }
function setServer() {
  const G = GAME, was = SET.server || '';
  let v = prompt('The game server address: a website like zenonia.duckdns.org, or a home PC like 10.0.0.142 — or leave empty for the usual one:', was);
  if (v == null) return;
  v = v.trim().replace(/\/+$/, '');
  const bare = v.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  // (https: typed so, or a website name with no port; an IP, localhost or name:port is a home PC on plain http)
  const named = /^https:\/\//i.test(v) || /[a-z]/i.test(bare) && !/:\d+$/.test(bare) && !/^localhost$/i.test(bare);
  v = v.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (v && !named && !/:\d+$/.test(v)) v += ':8766';
  if (v && !/^[A-Za-z0-9.\-]+(:\d{2,5})?$/.test(v)) return G.toast('That address does not look right (like zenonia.duckdns.org or 10.0.0.142)', '#ff8a8a');
  if (v && named) v = 'https://' + v;
  SET.server = v; setSave();
  if (!v) return G.toast(window.ZCH_SERVER ? `Using the usual server, ${srvHost()}` : 'Using this game\'s own server', '#9fd8ff');
  fetch(srvUrl('market/list')).then(r => r.json()).then(d => G.toast(`Connected to ${srvHost()} · ${(d.listings || []).length} on its market board`, '#8fffd0'))
    .catch(() => G.toast(named ? `Saved, but ${srvHost()} did not answer: check the address, or try again in a minute` : `Saved, but ${v} did not answer: is the game server running there, and are you on the same network (or Tailscale)?`, '#ffb070'));
}
// CONTROLS: each fight action's first key can be changed (its other default keys stay, unless the new key takes one). A key
// that already moves you or opens a screen can't be taken. The HUD's key labels (SOLO.labels) follow.
const SET_KEYS = [
  { id: 'atk',   name: 'ATTACK',  get: () => SOLO.atk,      lbl: null },
  { id: 'dash',  name: 'DASH',    get: () => SOLO.dash,     lbl: 4 },
  { id: 'block', name: 'BLOCK',   get: () => SOLO.block,    lbl: 6 },
  { id: 'layer', name: 'LAYER',   get: () => SOLO.layer,    lbl: 5 },
  { id: 's1',    name: 'SPELL 1', get: () => SOLO.spell[0], lbl: 0 },
  { id: 's2',    name: 'SPELL 2', get: () => SOLO.spell[1], lbl: 1 },
  { id: 's3',    name: 'SPELL 3', get: () => SOLO.spell[2], lbl: 2 },
];
const SET_KEY_DEF = Object.fromEntries(SET_KEYS.map(K => [K.id, [...K.get()]])), SET_LBL_DEF = [...SOLO.labels];
const SET_RESERVED = new Set(['Escape', 'Minus', 'Digit9', 'Tab', 'Enter', 'KeyI', 'KeyM', 'KeyB', 'KeyY', 'KeyP', 'KeyX', 'KeyZ', 'KeyO', 'KeyU', 'KeyN', 'KeyH', 'KeyG', 'KeyT', 'Digit0', 'Digit5', 'Digit6', 'Digit7', 'Digit8',
  'Backquote', 'Comma', 'Period', 'Semicolon', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  // A5 (2026-11-27): the level slot (4, lvslot.js), fusion (C), the co-op join key (=, coop.js), the photo key (F2) and the
  // second couch player's fusion, block and layer keys (backslash and the brackets, coop.js) were missing: a spell bound there fired two things
  'Digit4', 'Numpad4', 'KeyC', 'Equal', 'F2', 'Backslash', 'BracketLeft', 'BracketRight']);
const keyName = c => c.replace(/^Key/, '').replace(/^Digit/, '').replace(/(Left|Right)$/, '').replace(/^Arrow/, '') || c;
function setApplyKeys() {
  for (const K of SET_KEYS) { const a = K.get(); a.length = 0; a.push(...SET_KEY_DEF[K.id]); }
  SOLO.labels.length = 0; SOLO.labels.push(...SET_LBL_DEF);
  for (const K of SET_KEYS) {
    // (A5: a key saved before it was reserved is set aside, and the action keeps its usual key)
    const code = SET.keys[K.id]; if (!code || SET_RESERVED.has(code)) continue;
    for (const O of SET_KEYS) { const a = O.get(); for (let i = a.length - 1; i >= 0; i--) if (a[i] === code) a.splice(i, 1); }   // (taken from any other action)
    const a = K.get(); a.unshift(code); if (K.lbl != null) SOLO.labels[K.lbl] = keyName(code);
  }
}
setApplyKeys();
// NIGHT LIGHT: warmer and dimmer, on the whole picture at once
const SET_NIGHT = ['', 'sepia(0.25) brightness(0.88) saturate(0.9)', 'sepia(0.45) brightness(0.72) saturate(0.8)'];
function setApplyNight() { cv.style.filter = SET_NIGHT[SET.night || 0] || ''; }
setApplyNight();
// waiting for the new key: caught before the game sees it, so pressing it does not also attack or cast
let setWaitKey = null;
addEventListener('keydown', e => {
  if (!setWaitKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const id = setWaitKey, code = e.code; setWaitKey = null;
  if (code === 'Escape') return;
  if (SET_RESERVED.has(code)) { if (window.GAME) GAME.toast(`${keyName(code)} already has its own job (moving, a screen, the level slot or fusion): try another key`, '#ffb07a'); return; }
  for (const k in SET.keys) if (SET.keys[k] === code) delete SET.keys[k];   // (one key, one action)
  SET.keys[id] = code; setSave(); setApplyKeys();
}, true);
// MOVING A HERO to another device (tools/serve.py /save/share). Each device keeps its own save, so to carry a hero from the
// computer to a phone (or back): SEND HERO on the old one shows a 5-letter code for 30 minutes; GET HERO on the new one asks
// for it and, once you confirm, puts that hero on this device. The hero it replaces is archived on this device first
// (POST /save?keep=1), so it can still be brought back from the title (savearchive.js).
const SET_SHARE = { code: null, until: 0 };
function setSendHero() {
  const G = GAME, pr = G.profile;
  if (!pr) return G.toast('Start or continue a hero first', '#ff8a8a');
  if (G.net && G.net.role === 'guest') return G.toast("A friend's game can't send a hero: leave the room first", '#ff8a8a');
  G.save();
  fetch(srvUrl('save/share'), { method: 'POST', body: JSON.stringify(pr) }).then(r => r.json()).then(j => {
    SET_SHARE.code = j.code; SET_SHARE.until = Date.now() + 30 * 60000;
    G.toast(`Hero code: ${j.code} · on the other device: Esc ▸ SETTINGS ▸ GET HERO (30 min)`, '#9fd8ff');
  }).catch(() => G.toast('Could not reach the game server', '#ff8a8a'));
}
function setGetHero() {
  const G = GAME, pr = G.profile;
  if (G.net && G.net.role === 'guest') return G.toast("A friend's game can't take a hero: leave the room first", '#ff8a8a');
  const code = (prompt('Enter the hero code from the other device (5 letters):') || '').trim().toUpperCase(); if (!code) return;
  fetch(srvUrl('save/share?peek=1&c=' + encodeURIComponent(code))).then(r => (r.ok ? r.json() : null)).then(p => {   // (a look first: the code is used only once you say yes)
    if (!p || !p.lv || !Array.isArray(p.gear)) return G.toast('That code is not valid (or more than 30 minutes old)', '#ff8a8a');
    const name = h => `${(h.look && h.look.name) || 'Hero'}, Lv ${h.lv}`;
    if (pr && !confirm(`Bring ${name(p)} to this device?\n${name(pr)} will be put in the archive here (title ▸ previous heroes).`)) return G.toast('Kept your hero here (the code still works)', '#c9c1a8');
    G.save = () => {};   // (nothing may write the old hero back now)
    fetch(srvUrl('save/share?c=' + encodeURIComponent(code))).catch(() => {})   // (now it is used up)
      .then(() => fetch('save?keep=1', { method: 'POST', body: JSON.stringify(p) })).catch(() => {}).then(() => {
      saveGame(p); try { sessionStorage.setItem('zch_moved', name(p)); } catch (e) {}
      location.reload();
    });
  }).catch(() => G.toast('Could not reach the game server', '#ff8a8a'));
}
try { const n = sessionStorage.getItem('zch_moved'); if (n) { sessionStorage.removeItem('zch_moved'); setTimeout(() => window.GAME && GAME.toast(`${n} is now on this device: Continue to play`, '#9fd8ff'), 1500); } } catch (e) {}
// sound: the master volume follows VOLUME (unless muted with 0), the music its share
const SET_BASE = { master: 0.5, music: BGM.vol };
function setApplySound() {
  const A = SFX.audio(); BGM.vol = SET_BASE.music * SET.music * (window.MUSIC_DUCK || 1);   // (MUSIC_DUCK: softer music by the rest campfire, pats.js)
  // (J2: A.main is the true master since the effects got their own bus, A.fx, set by EFFECTS VOLUME)
  const M = A && (A.main || A.master);
  if (M && M.gain.value > 0) M.gain.value = SET_BASE.master * Math.max(0.001, SET.vol);
  if (A && A.fx && A.main) A.fx.gain.value = Math.max(0, Math.min(1, SET.fxVol ?? 1));
  if (A && BGM.now) BGM.now.g.gain.setTargetAtTime(Math.max(0.0001, BGM.vol), A.ac.currentTime, window.MUSIC_DUCK_TC || 0.1);
}
setInterval(setApplySound, 1000);   // (the audio only starts after the first key press, and 0 sets the master back to its old level)
// screen shake (world.js drawWorld), never more than SHAKE_CAP game pixels (2026-11-06: some moments asked for 8-12)
const SHAKE_CAP = 3;
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    // (J2 REDUCED MOTION: no shake at all, SET.shake itself untouched)
    const s = world.shake; if (s) world.shake = Math.min(SHAKE_CAP, s * (SET.motion ? 0 : SET.shake));   // (cozy: even the biggest moment only nudges the screen)
    // J2 NO FLASHES: the screen wash (world.flash) and a hit actor's white flash (flashT) are held back while the world draws
    const fl = SET.noFlash ? world.flash : null, flashed = [];
    if (fl) world.flash = null;
    if (SET.noFlash && world.actors) for (const a of world.actors) if (a.flashT > 0) { flashed.push(a, a.flashT); a.flashT = 0; }
    // J2 REDUCED MOTION: damage numbers skip their pop-in and hop (drawn as if already settled) and do not drift aside
    const calm = [];
    if (SET.motion && world.floats) for (const f of world.floats) if (f.num) { calm.push(f, f.t, f.vx); if (f.t < 260) f.t = 260; f.vx = 0; }
    try { return dw(world, cam, bg, now); } finally {
      if (s) world.shake = s;
      if (fl && !world.flash) world.flash = fl;
      for (let i = 0; i < flashed.length; i += 2) flashed[i].flashT = flashed[i + 1];
      for (let i = 0; i < calm.length; i += 3) { calm[i].t = calm[i + 1]; calm[i].vx = calm[i + 2]; }
    }
  };
}
// J2 NO FLASHES: a monster's health bar does not flash white when hit (world.js: 0 makes its flash amount NaN or below 0, so it never draws)
function setApplyFlash() { if (typeof PIXBAR !== 'undefined') PIXBAR.flash = SET.noFlash ? 0 : 150; }
setApplyFlash();
// J2 REDUCED MOTION: the combo counter counts up without its punch-in pop (the combo timer line still refills on each hit)
if (typeof drawComboCounter === 'function') { const base = drawComboCounter; drawComboCounter = (a, now, ...r) => {
  if (SET.motion && a && (a.combo || 0) > (a.lastCombo || 0)) { a.lastCombo = a.combo; a.comboPopT = now - 1000; a.comboTMax = a.comboT; }
  return base(a, now, ...r);
}; }
// E14 + J2 TEXT SIZE: every label goes through pixText (text, goldText, the HUD's letters), so Large is applied there: text up
// to 12 px grows about 1.2x, never more than 2 px, and bigger titles stay as they are. textW (and so wrap) measures the same way.
// LIST2 item 12 (2026-11-28): on a touch screen (touch.js TOUCH.on) Large grows text about 1.3x, never more than 2.5 px, and
// never under 9 px for ordinary labels (8 px and up: text() never asks for less), so the 7-7.5 px HUD reads on a phone
const SET_TOUCHTXT = { k: 1.3, add: 2.5, min: 9 };
const setTextPx = px => {
  if (SET.textSize !== 'large' || px > 12) return px;
  if (typeof TOUCH !== 'undefined' && TOUCH.on) { const T = SET_TOUCHTXT, v = Math.min(px * T.k, px + T.add); return px >= 8 ? Math.max(T.min, v) : v; }
  return Math.min(px * 1.2, px + 2);
};
{ const base = pixText; pixText = (str, px, ...r) => base(str, setTextPx(px), ...r); }
{ const base = textW; textW = (str, size = 10, bold = true) => {
  const w = base(str, size, bold); if (SET.textSize !== 'large') return w;
  const px = fontPx(size); return w * setTextPx(px) / px;
}; }
// E14 + J2 BRIGHT HINTS: a dim grey (low colour, middling brightness, like #9a917c) is lifted toward white before the
// letters are shaded; very dark greys (locked or unavailable things) are lifted less, so they still look set apart
const SET_BRIGHT = new Map();
function setBrightCol(col) {
  if (typeof col !== 'string' || col.length !== 7 || col[0] !== '#') return col;
  let out = SET_BRIGHT.get(col); if (out) return out;
  const c = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)), mx = Math.max(...c), mn = Math.min(...c), L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  out = col;
  if (!c.some(isNaN) && mx - mn < 48 && L >= 85 && L < 190) {
    const target = L < 125 ? L + 50 : Math.min(218, Math.max(L + 35, 200)), k = (target - L) / (255 - L);
    out = '#' + c.map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  }
  if (SET_BRIGHT.size > 500) SET_BRIGHT.clear();
  SET_BRIGHT.set(col, out); return out;
}
{ const base = shadeOf; shadeOf = col => base(SET.bright && typeof col === 'string' ? setBrightCol(col.toLowerCase()) : col); }
// damage numbers: plain numbers (and +heals) are left out; words still pop
{
  const ft = floatText;
  floatText = (world, x, y, str, ...r) => (!SET.nums && /^[+-]?\d+!?$/.test(String(str)) ? undefined : ft(world, x, y, str, ...r));
}
// tips
{
  const te = tipEvent;
  tipEvent = (game, id) => (SET.tips ? te(game, id) : undefined);
}
// the pause menu (pvp.js) gets SETTINGS, under UNLOCKS
PAUSE_OPTS.splice(PAUSE_OPTS.findIndex(o => o.id === 'hub'), 0, { id: 'settings', title: 'SETTINGS', sub: 'Sound, display, controls, comfort, save, online', col: '#9fd8ff' });
// I8 SETTINGS TABS (2026-11-27): the ~30 rows sit in six tabs. Each tab lists its rows by id, in this order; a row another file
// adds later that no tab names joins DISPLAY, so nothing is ever lost. Q / E (LB / RB on a pad) or a click or tap on a tab
// changes tab; up and down move inside the tab; the rows themselves work exactly as before.
const SET_GROUPS = [
  { name: 'SOUND',    ids: ['vol', 'music', 'musicStyle', 'fxVol', 'chimes'] },
  { name: 'DISPLAY',  ids: ['lang', 'night', 'nums', 'popups', 'tips', 'radar', 'hints', 'fast', 'fps'] },
  { name: 'CONTROLS', ids: ['keys', 'tsize', 'vibe'] },
  { name: 'COMFORT',  ids: ['cozy', 'textSize', 'bright', 'motion', 'noFlash', 'shake', 'alerts', 'calm'] },
  { name: 'SAVE',     ids: ['export', 'import', 'backup', 'cloud'] },
  { name: 'ONLINE',   ids: ['server', 'send', 'get', 'feedback', 'credits'] },
];
const SET_UI = { tab: 0, n: -1, rows: null };   // (tab: the last tab looked at, kept while the game runs)
// the rows of each tab (worked out again only when SET_ROWS changes length)
function setTabRows() {
  if (SET_UI.rows && SET_UI.n === SET_ROWS.length) return SET_UI.rows;
  const byId = new Map(SET_ROWS.map(R => [R.id, R])), named = new Set();
  const rows = SET_GROUPS.map(G => G.ids.filter(id => byId.has(id)).map(id => (named.add(id), byId.get(id))));
  for (const R of SET_ROWS) if (!named.has(R.id)) rows[1].push(R);
  SET_UI.rows = rows; SET_UI.n = SET_ROWS.length; return rows;
}
{
  // (2026-11-20) the list SCROLLS: rows were squeezed to fit the screen (10 px each at 27 rows, about to overlap), now every row
  // keeps SET_LIST.rh and the list shows as many as fit, moving to keep the chosen one in view (a row of space above and below)
  // (I8: the panel is as tall as the longest tab, so it does not jump in size between tabs; the tabs sit under the title)
  const SET_LIST = { rh: 16, W: 380, top: 52, tabY: 31, tabH: 14 };
  const setLayout = m => {
    const tabs = setTabRows(), rows = tabs[m.tab || 0] || [], longest = Math.max(1, ...tabs.map(r => r.length));
    const n = rows.length, cap = Math.floor((VH - 24 - SET_LIST.top - 22) / SET_LIST.rh), vis = Math.min(Math.max(n, 1), cap), row = m.row || 0;
    let top = Math.max(0, Math.min(m.top || 0, n - vis));
    if (row < top + 1) top = Math.max(0, row - 1); if (row > top + vis - 2) top = Math.max(0, Math.min(n - vis, row - vis + 2));
    m.top = top;
    const W = SET_LIST.W, H = SET_LIST.top + Math.min(longest, cap) * SET_LIST.rh + 22, x = VW / 2 - W / 2, y = VH / 2 - H / 2;
    const tw = (W - 20) / SET_GROUPS.length;
    return { RH: SET_LIST.rh, rows, n, vis, top, W, H, x, y, tw, tabY: y + SET_LIST.tabY, tabH: SET_LIST.tabH,
      tabX: i => x + 10 + i * tw, rowY: i => y + SET_LIST.top + 8 + (i - top) * SET_LIST.rh };
  };
  const setTab = (m, d) => { const n = SET_GROUPS.length; m.tab = ((m.tab || 0) + d + n) % n; SET_UI.tab = m.tab; m.row = 0; m.top = 0; };
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'keys') {
      m.t += dt; if (setWaitKey) return;
      const k = navInput(), n = SET_KEYS.length + 1; m.krow = m.krow || 0;
      if (k.u) m.krow = (m.krow + n - 1) % n; if (k.d) m.krow = (m.krow + 1) % n;
      if (k.ok && m.t > 150) { if (m.krow === SET_KEYS.length) { SET.keys = {}; setSave(); setApplyKeys(); } else setWaitKey = SET_KEYS[m.krow].id; }
      if (k.back && m.t > 120) { m.view = 'settings'; m.t = 0; }
      return;
    }
    if (m.view === 'settings') {
      m.t += dt; const k = navInput(); m.tab = m.tab || 0; m.row = m.row || 0;
      // I8: Q / E (a pad's LB / RB) or PageUp / PageDown: the tab before or after
      if (hit('KeyQ', 'PageUp')) setTab(m, -1); else if (hit('KeyE', 'PageDown')) setTab(m, 1);
      { const L0 = setLayout(m);   // (I8: a click or tap on a tab opens it)
        for (let i = 0; i < SET_GROUPS.length; i++) if (i !== m.tab && clicked(L0.tabX(i), L0.tabY - L0.tabH / 2, L0.tw, L0.tabH)) { setTab(m, i - m.tab); m.t = Math.max(m.t, 121); } }
      const rows = setTabRows()[m.tab] || [], n = rows.length;
      if (!n) { if (k.back && m.t > 120) { m.view = null; m.t = 0; } return; }
      if (m.row >= n) m.row = n - 1;
      if (k.u) m.row = (m.row + n - 1) % n; if (k.d) m.row = (m.row + 1) % n;
      { const L = setLayout(m);   // (a click or tap: picks a row, and on the chosen row acts like Enter)
        for (let i = L.top; i < Math.min(n, L.top + L.vis); i++) if (clicked(L.x + 10, L.rowY(i) - L.RH / 2, L.W - 20, L.RH)) { if (i === m.row) k.ok = true; else { m.row = i; m.t = Math.max(m.t, 121); } } }
      const R = rows[m.row];
      if (!R.steps) { if ((k.ok || k.r) && m.t > 120) { if (R.act) { m.t = 0; R.act(); } else { m.view = 'keys'; m.t = 0; m.krow = 0; } } else if (k.back && m.t > 120) { m.view = null; m.t = 0; } return; }
      const i = R.steps.indexOf(SET[R.id]);
      const step = k.l ? -1 : k.r || k.ok ? 1 : 0;
      if (step) {
        SET[R.id] = R.steps[(Math.max(0, i) + step + R.steps.length) % R.steps.length];
        // (LIST2 item 12: from now on this TEXT SIZE is the player's own choice, kept on a touch screen too)
        if (R.id === 'textSize') SET.textSizeSet = true;
        // (and this FRAME RATE: the 2026-11-28 move to 60 never changes it)
        if (R.id === 'fps') SET.fpsSet = true;
        // (LIST2 item 16: PERFORMANCE chosen here: the phone's one-time Fast offer, phonefit.js, is never needed)
        if (R.id === 'fast' && !SET.fastAsked) SET.fastAsked = 'settings';
        setSave(); setApplySound();
        if (R.id === 'lang') langSet(SET.lang);
        // (J2: EFFECTS VOLUME plays a sample too, so you hear the new level)
        if (R.id === 'vol' || R.id === 'music' || R.id === 'fxVol') guardSound && guardSound('steady');
        if (R.id === 'tsize' && typeof TOUCH !== 'undefined' && TOUCH.refit) TOUCH.refit();
        if (R.id === 'night') setApplyNight();
        if (R.id === 'noFlash') setApplyFlash();
        // (NATIVE RESOLUTION 2026-11-28: RES_FIT.fast says the game loaded on FAST; RES is no longer 1 there)
        if (R.id === 'fast') GAME.toast(SET.fast === (typeof RES_FIT !== 'undefined' ? RES_FIT.fast : RES === 1) ? 'Back as it is now' : `${SET.fast ? 'FAST' : 'SHARP'} applies the next time the game loads (save, then reload the page)`, '#9fd8ff');
      }
      if (k.back && m.t > 120) { m.view = null; m.t = 0; }
      return;
    }
    const i = PAUSE_OPTS.findIndex(o => o.id === 'settings'), B = PAUSE_BTN(i), k = navInput();
    const open = m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h));
    up(game, m, dt);
    if (open && game.menu === m) { m.view = 'settings'; m.t = 0; m.tab = SET_UI.tab; m.row = 0; m.top = 0; }
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    dp(game, m, now);
    if (m.view === 'keys') return drawSetKeys(m);
    if (m.view !== 'settings') return;
    const L = setLayout(m), { RH, W, H, x, y, rows } = L;
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();   // (solid: the menu under it does not show through)
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('SETTINGS', VW / 2, y + 14, 11, { spacing: 2 });
    // I8: the tab strip
    SET_GROUPS.forEach((G, i) => {
      const tx = L.tabX(i), on = i === (m.tab || 0);
      ctx.fillStyle = on ? 'rgba(159,216,255,0.2)' : 'rgba(255,255,255,0.05)'; rrect(ctx, tx + 1, L.tabY - L.tabH / 2, L.tw - 2, L.tabH, 4); ctx.fill();
      if (on) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(tx + 4, L.tabY + L.tabH / 2 - 1.5, L.tw - 8, 1.5); }
      text(G.name, tx + L.tw / 2, L.tabY, on ? '#ffffff' : '#c8c0d8', 7.5);
    });
    if (L.top > 0) text(`▲ ${L.top} more`, x + W / 2, y + SET_LIST.top - 4, '#9fd8ff', 7);
    if (L.top + L.vis < L.n) text(`▼ ${L.n - L.top - L.vis} more`, x + W / 2, y + H - 18, '#9fd8ff', 7);
    rows.forEach((R, i) => {
      if (i < L.top || i >= L.top + L.vis) return;
      const ry = L.rowY(i), sel = i === (m.row || 0);
      if (sel) { ctx.fillStyle = 'rgba(159,216,255,0.12)'; rrect(ctx, x + 10, ry - RH / 2 + 1, W - 20, RH - 2, 4); ctx.fill(); }
      text(R.name, x + 22, ry, sel ? '#9fd8ff' : '#e8e2cf', 8, 'left');
      text(R.steps ? `◀  ${R.label(SET[R.id])}  ▶` : `${R.label()}  ▶`, x + W - 22, ry, sel ? '#ffffff' : '#b8b0c8', 8, 'right');
    });
    text('Q/E: tab · ↑↓ choose · ←→ change · click or tap · Esc back', VW / 2, y + H - 7, '#b8b0a0', 7);
  };
}
// the CONTROLS page
function drawSetKeys(m) {
  const W = 340, H = 64 + (SET_KEYS.length + 1) * 22, x = VW / 2 - W / 2, y = VH / 2 - H / 2;
  ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText('CONTROLS', VW / 2, y + 14, 11, { spacing: 2 });
  [...SET_KEYS, { id: 'reset', name: 'RESET TO DEFAULTS' }].forEach((K, i) => {
    const ry = y + 36 + i * 22, sel = i === (m.krow || 0), wait = setWaitKey === K.id;
    if (sel) { ctx.fillStyle = 'rgba(159,216,255,0.12)'; rrect(ctx, x + 10, ry - 9, W - 20, 18, 4); ctx.fill(); }
    text(K.name, x + 22, ry, sel ? '#9fd8ff' : '#e8e2cf', 8, 'left');
    if (K.get) text(wait ? 'Press a key…' : K.get().map(keyName).join(' / '), x + W - 22, ry, wait ? '#ffe08a' : sel ? '#ffffff' : '#b8b0c8', 8, 'right');
  });
  text(setWaitKey ? 'Press the new key · Esc cancels' : '↑↓ choose · Enter change · Esc back', VW / 2, y + H - 10, '#b8b0a0', 7);   // (E14: brighter and 7 px, it was a dim 6.5)
}
// AUTO-PAUSE: switching apps, locking a phone or changing browser tab mid-fight. When the page is hidden the game saves (a
// phone may close a background page without warning) and, playing alone in the world, opens the pause menu so you come back
// to a stopped game. In co-op it only saves: pausing the host would stop everyone. Held keys and touch buttons let go.
// (2026-12-28, the user: "game doesnt pause when im on another application"): the page is only "hidden" when nothing of it shows. With
// another window in front, a split screen or a floating app it still shows, so losing the focus counts as leaving too.
function awayPause() {
  keys.clear(); mouse.down = false;
  const G = window.GAME; if (!G || !G.profile || G.scene === 'title') return;
  const coop = G.net && (G.net.role === 'guest' || (G.net.role === 'host' && typeof netGuestList === 'function' && netGuestList(G).length));
  if (!(G.net && G.net.role === 'guest')) { try { G.save(); } catch (e) {} }
  if (!coop && G.scene === 'world' && !G.menu) { const pm = pauseMenu(); pm.t = 500; G.openMenu(pm); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) awayPause(); });
addEventListener('blur', awayPause);
// COZY MODE (the top row): one press for a calm, bedtime game: no screen shake, quiet hunt alerts, a low night light and the
// music a touch softer. Your own settings are kept, and a second press puts every one of them back as it was.
const SET_COZY = { shake: 0, alerts: false, night: 1, music: 0.5, chimes: true, calm: true };   // (calm: CALM FIELDS on, calmfoes.js)
function setCozy() {
  if (SET.cozyPrev) { Object.assign(SET, SET.cozyPrev); SET.cozyPrev = null; GAME.toast('Cozy mode off: your settings are back', '#c9c1a8'); }
  else { const prev = {}; for (const k in SET_COZY) prev[k] = SET[k]; SET.cozyPrev = prev; Object.assign(SET, SET_COZY); GAME.toast('Cozy mode on: no shake, quiet alerts, a warm screen, softer music and calm fields', '#ffb0c8'); }
  setSave(); setApplySound(); setApplyNight();
}

;
//# sourceMappingURL=zch_28.js.map
