'use strict';
// FIRST STEPS (item 7 of the onboarding batch, 2026-11-28; the user: "if 1000 people play i want atleast 20 to be players", then
// BUILD IT). A NEW hero gets a small calm checklist on the HUD, under the right-hand trackers, for its first ten minutes or so:
// win a fight, get a card, cast a spell, the first goal, a dash, the bag. Every step ticks on its own with a soft music-box chime
// and a few gold; all six give 10 summon coins, open SUMMON and say "Welcome to Zenonia" on the game's own story card.
// It never blocks play: nothing is asked, the list folds to a pill with a click or tap on it, and it goes once done (or at Lv 10).
// Saved: pr.fgoals = { on, at, done: { id: time }, fin, fold, k0, c0 }. A hero made from now on gets it at creation (the
// newProfile wrapper below); an older save is looked at once: only a hero that has truly not begun (Lv 1, no EXP, no kills,
// under five minutes played) gets it; everyone else is { on: false }, so a veteran never sees it.
// firstday.js may set FGOAL.goalDone = pr => bool (and FGOAL.goalText) for its first goal; until then the step is the story's
// first goal (the first step of Chapter I done: the Verdant Fields safe point).
const FGOAL = { w: 152, row: 9, gold: 50, coins: 10, retireLv: 10, flashMs: 1400, peekMs: 5000, notes: [523, 659], finNotes: [392, 523, 659, 784, 880],
  rect: null, at: 0, peek: 0, goalDone: null, goalText: null,
  steps: [
    { id: 'win', t: 'Win a fight' },
    { id: 'card', t: 'Get a new card' },
    { id: 'spell', t: 'Cast a spell (Q / E / R)', tt: 'Cast a spell (a skill button)' },
    { id: 'goal', t: "Bring Grandpa a slime's card" },
    { id: 'dash', t: 'Dash (Shift or K)', tt: 'Dash (the DASH button)' },
    { id: 'bag', t: 'Open your bag (Tab)', tt: 'Open your bag (BAG)' },
  ] };
const fgoalCards = pr => (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length;
// the hero's record (made on first look; an older save only gets the list if it has truly not begun)
function fgoalRec(pr) {
  if (!pr) return null;
  if (!pr.fgoals || typeof pr.fgoals !== 'object') {
    const fresh = (pr.lv || 1) <= 1 && !pr.exp && !(pr.stats && pr.stats.kills) && (pr.playMs || 0) < 5 * 60000;
    pr.fgoals = fresh ? { on: true, at: Date.now(), done: {} } : { on: false };
  }
  const S = pr.fgoals;
  if (S.on) {
    S.done = S.done && typeof S.done === 'object' ? S.done : {};
    if (S.k0 == null) S.k0 = (pr.stats && pr.stats.kills) || 0;
    if (S.c0 == null) S.c0 = fgoalCards(pr);
  }
  return S;
}
// item 7: a hero made from now on starts with the list. LIST2 item 6: made at real hero creation (firstday.js fdNewHero, from
// ui.js customDone), no longer in newProfile, so throwaway profiles (CPU and P2 opponents, the title's stand-in) get none
function fgoalStart(pr) { if (pr && !pr.fgoals) pr.fgoals = { on: true, at: Date.now(), done: {}, k0: (pr.stats && pr.stats.kills) || 0, c0: fgoalCards(pr) }; return pr; }
const fgoalLive = pr => { const S = fgoalRec(pr); return !!(S && S.on && !S.fin); };
const fgoalTouch = () => typeof TOUCH !== 'undefined' && TOUCH.on;
// LIST2 item 6: firstday.js's goal is only for a hero with its record (pr.firstDay); any other hero's goal is the story's first step
const fgoalErrand = pr => typeof FGOAL.goalDone === 'function' && !!(pr && pr.firstDay);
function fgoalLabel(st) {
  if (st.id === 'goal') return fgoalErrand(window.GAME && GAME.profile) ? FGOAL.goalText || st.t : 'Follow the gold arrow: your first goal';
  return fgoalTouch() && st.tt ? st.tt : st.t;
}
// the first goal: firstday.js's own check when it gives one; otherwise the first chapter step done
function fgoalGoalMet(pr) {
  if (fgoalErrand(pr)) { try { return !!FGOAL.goalDone(pr); } catch (e) { return false; } }
  const S = pr.story || {};
  return (S.ch || 0) > 0 || (S.step || 0) > 0 || S.step === -2;
}
function fgoalChime(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.05));
  } catch (e) {}
}
// a step is done: a soft chime, a few gold, and the list peeks open for a moment if it was folded
function fgoalMark(game, id) {
  const pr = game && game.profile; if (!pr || !fgoalLive(pr)) return;
  const S = pr.fgoals; if (S.done[id]) return;
  const st = FGOAL.steps.find(s => s.id === id); if (!st) return;
  S.done[id] = Date.now(); pr.gold = (pr.gold || 0) + FGOAL.gold; FGOAL.peek = performance.now() + FGOAL.peekMs;
  const n = FGOAL.steps.filter(s => S.done[s.id]).length;
  fgoalChime(FGOAL.notes);
  game.toast(`✔ First steps ${n}/${FGOAL.steps.length}: ${fgoalLabel(st)} · +${FGOAL.gold} G`, '#a8ffc8');
  if (n >= FGOAL.steps.length) fgoalFinish(game);
  game.save();
}
// all six: 10 summon coins (a free x10 summon), SUMMON opens, and the welcome card
function fgoalFinish(game) {
  const pr = game.profile, S = pr.fgoals; if (S.fin) return;
  S.fin = Date.now(); pr.coins = (pr.coins || 0) + FGOAL.coins;
  if (typeof unlocked === 'function' && typeof unlock === 'function' && !unlocked(pr, 'summon')) unlock(game, 'summon');
  S.welcome = true;
}
// the welcome card waits for any other story card, then shows on the game's own card (unlocks.js drawGoalCard)
function fgoalWelcomeTick(game) {
  const pr = game.profile, S = pr && pr.fgoals; if (!S || !S.welcome || game.goalCard || game.menu || game.levelFx || game.scene !== 'world') return;
  S.welcome = false;
  const name = (pr.look && pr.look.name) || 'hunter';
  // (LIST2 item 3: calmExempt, so the one-card-per-sitting rule never swallows it, calmpop.js; item 7: the Card Hall, where a
  // new hero can really summon)
  game.goalCard = { at: performance.now(), head: 'WELCOME TO ZENONIA', title: `Your first steps are done, ${name}`, show: 8000, calmExempt: true,
    lines: [`+${FGOAL.coins} summon coins: a free x10 summon at the Card Hall in Hearthvale`, 'The road west is yours. Take it at your own pace.'] };
  fgoalChime(FGOAL.finNotes);
  const w = game.world, p = w && w.player;
  if (p && w.rings) w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffe08a' }, { x: p.x, y: p.y, r: 18, t: -140, col: '#ffffff' });
  game.save();
}
// once a frame in the world: the steps that are seen rather than heard (kills, cards, a dash, the goal), and the retirement
function fgoalTick(game) {
  const pr = game.profile; if (!pr || (game.net && game.net.role === 'guest')) return;
  const S = fgoalRec(pr); if (!S || !S.on) return;
  if (S.fin) { fgoalWelcomeTick(game); return; }
  if ((pr.lv || 1) >= FGOAL.retireLv) { S.fin = Date.now(); S.retired = true; return; }   // (a hero this far along no longer needs it: it goes quietly)
  const w = game.world, p = w && w.player;
  if (!S.done.win && ((pr.stats && pr.stats.kills) || 0) > S.k0) fgoalMark(game, 'win');
  if (!S.done.card && fgoalCards(pr) > S.c0) fgoalMark(game, 'card');
  if (!S.done.dash && p && p.state === 'dashing') fgoalMark(game, 'dash');
  if (!S.done.goal && fgoalGoalMet(pr)) fgoalMark(game, 'goal');
}
// the events: a spell from your own hero, and the bag opened
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const r = base(world, a, sp, ...rest), G = window.GAME;
    try { if (G && G.world === world && a && a === world.player && a.kind === 'player' && G.profile && fgoalLive(G.profile)) fgoalMark(G, 'spell'); } catch (e) {}
    return r;
  };
}
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => { try { if (game && game.profile && fgoalLive(game.profile) && !(game.profile.fgoals.done || {}).bag) fgoalMark(game, 'bag'); } catch (e) {} return base(game, m, ...a); };
}
// ---------------------------------------------------------------- on the HUD
const fgoalShown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.net && game.net.role === 'guest') && fgoalLive(game.profile));
const fgoalCoopDy = game => { try { return coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) { return 0; } };
function fgoalDraw(game, now) {
  const pr = game.profile, S = pr.fgoals, n = FGOAL.steps.filter(s => S.done[s.id]).length, N = FGOAL.steps.length;
  // the top: under the story tracker, the side list (waitchip.js gathers its lowest line), the calendar chip and the Mail pill
  let y = typeof storyTrackerH === 'function' && storyTrackerH(game) ? 24 + storyTrackerH(game) : 24;
  if (typeof WCHIP === 'object') {
    if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9);
    if (WCHIP.rect && performance.now() - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y - fgoalCoopDy(game) + WCHIP.rect.h + 4);
  }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(game)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  const open = !S.fold || now < FGOAL.peek, W = FGOAL.w, x = VW - 6 - W;
  if (!open) {
    const label = `✦ First steps ${n}/${N}`, w = Math.ceil(textW(label, 7)) + 16, P = { x: VW - 6 - w, y, w, h: 13 };
    hudPill(P, '#ffe08a', label, '#fff4d8');
    return P;
  }
  const H = 15 + N * FGOAL.row + 4;
  ctx.save();
  const bg = ctx.createLinearGradient(x, 0, x + W, 0); bg.addColorStop(0, 'rgba(46,28,18,0.55)'); bg.addColorStop(1, 'rgba(30,18,12,0.82)');
  ctx.fillStyle = bg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  text(`✦ FIRST STEPS ${n}/${N}`, x + 7, y + 7.5, '#ffe08a', 7.5, 'left');
  text('▾ fold', x + W - 6, y + 7.5, '#d8cbb0', 7, 'right');
  FGOAL.steps.forEach((st, i) => {
    const ry = y + 17 + i * FGOAL.row, d = S.done[st.id], age = d ? Date.now() - d : Infinity;
    if (age < FGOAL.flashMs) { ctx.fillStyle = `rgba(168,255,200,${0.22 * (1 - age / FGOAL.flashMs)})`; ctx.fillRect(x + 3, ry - 4.5, W - 6, 9); }   // (a soft glow fades from a row just ticked)
    text(d ? '✔' : '○', x + 10, ry, d ? '#8fffb0' : '#ffe9a8', 7);
    let s = fgoalLabel(st); while (s.length > 6 && textW(s, 7) > W - 26) s = s.slice(0, -2) + '…';
    text(s, x + 18, ry, d ? '#b8e8c4' : '#ffffff', 7, 'left');
  });
  ctx.restore();
  return { x, y, w: W, h: H };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    const r = base(game, now);
    try { if (fgoalShown(game)) { const R = fgoalDraw(game, now); FGOAL.rect = { x: R.x, y: R.y + fgoalCoopDy(game), w: R.w, h: R.h }; FGOAL.at = performance.now(); } else FGOAL.rect = null; }
    catch (e) { FGOAL.rect = null; }
    return r;
  };
}
// a click or tap on the list folds or unfolds it (taken before the world reads the click, so it doesn't also swing a sword)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      if (G && G.profile) fgoalTick(G);
      const R = FGOAL.rect;
      if (R && fgoalShown(G) && performance.now() - FGOAL.at < 250 && clicked(R.x, R.y, R.w, R.h)) {
        mouse.click = false; const S = G.profile.fgoals; S.fold = !(S.fold && performance.now() >= FGOAL.peek); FGOAL.peek = 0; G.save();
      }
    } catch (e) {}
    return uw(dt);
  };
}
