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
