'use strict';
// TODAY'S THREE (G11, batch 5, 2026-11-27; the user said "begin"): about 35 daily resets and the weekly loops read like a to-do
// list. Each real day this page picks THREE of the dailies the hero can do right now as "today's three", with a small bonus
// for finishing all three. Every other daily stays as it was (nothing removed, nothing made harder) and is listed under
// ALSO TODAY, folded away until you open it.
// Open it from: the "☀ Daily contracts" line on the HUD (a click or tap), the TODAY panel on the hub (a click or tap), and
// Journal in the pause menu (keyboard and gamepad).
// The page borrows the season menu's type ('season' with m.tdy), so main.js's menu tables need no new entry.
// Saved: pr.today3 = { day, ids, done: { id: true }, bonus } (made fresh each day; an old save simply has none yet).
const TDY = { col: '#ffe08a', frame: { x: 26, y: 42, w: 588, h: 298 }, page: { x: 36, y: 50, w: 568, h: 282 },
  card: { y: 62, w: 176, h: 112, gap: 8 }, fold: { x: 44, y: 214, w: 552, h: 18 }, close: { x: 504, y: 296, w: 92, h: 28 },
  bonusCoins: 3, bonusGold: 300, checkMs: 1000 };
const tdyToday = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
const tdyOpen = (pr, id) => typeof unlocked !== 'function' || unlocked(pr, id);
const tdyPartner = pr => { const P = typeof partnerOf === 'function' && partnerOf(pr); return P && !P.dead ? P : null; };
const tdyHome = pr => (typeof homeBits === 'function' ? homeBits(pr) : (pr.home || {}));
// every daily the page knows: av (can be done today), done, prog (a short count), how (where to go). Order is fixed: the
// day's pick is a seeded shuffle of the ones open at the first look of the day.
const TDY_LIST = [
  { id: 'contracts', icon: '☀', col: '#ffe08a', name: 'Guild contracts', how: 'Finish all three daily contracts (HUD, top right)',
    av: pr => tdyOpen(pr, 'season'), done: pr => !!(pr.daily && pr.daily.list && pr.daily.day === tdyToday() && pr.daily.list.every(c => c.done)),
    prog: pr => pr.daily && pr.daily.list ? `${pr.daily.list.filter(c => c.done).length}/${pr.daily.list.length}` : '' },
  { id: 'season', icon: '✦', col: '#ffd25a', name: 'Season points', how: 'Earn 60 Season points from fights today',
    av: pr => tdyOpen(pr, 'season') && typeof seasonState === 'function', done: pr => (seasonState(pr).kills || 0) >= 60,
    prog: pr => `${Math.min(60, seasonState(pr).kills || 0)}/60` },
  { id: 'farm', icon: '✿', col: '#b8ff8a', name: 'Farm order', how: 'Deliver the Farm Board’s order at home', ev: true,
    av: pr => typeof farmOrder === 'function' && ((pr.farm || []).some(P => P && P.crop) || ((pr.farmer && pr.farmer.lv) || 1) > 1) },
  { id: 'fish', icon: '~', col: '#8fd8ff', name: 'Gone fishing', how: 'Catch a fish (the lake by home, or a town’s water)', ev: true,
    av: pr => (pr.lv || 1) >= 3 && typeof catchFish === 'function' },
  { id: 'visitor', icon: '⌂', col: '#ffc9a8', name: 'House visitor', how: 'Visit a traveller resting in a town house',
    av: pr => (pr.lv || 1) >= 5 && typeof hvDone === 'function', done: pr => !!(pr.hvDone && pr.hvDone.day === tdyToday() && (pr.hvDone.keys || []).length) },
  { id: 'mail', icon: '✉', col: '#fff4d8', name: 'Read your mail', how: 'Open the mailbox beside your house and take what waits',
    av: (pr, game) => !!game && typeof mailCount === 'function' && mailCount(game) > 0, done: (pr, game) => !!game && typeof mailCount === 'function' && mailCount(game) === 0 },
  { id: 'pat', icon: '♥', col: '#ffb0c8', name: 'A pat for your partner', how: 'Click or tap your partner once today',
    av: pr => !!tdyPartner(pr), done: pr => pr.patDay === tdyToday() },
  { id: 'colour', icon: '◆', col: '#ffd0e8', name: 'Colour of the day', how: 'Wear today’s colour at the Stylist for a small gift',
    av: pr => (pr.lv || 1) >= 2 && typeof dayColourId === 'function', done: pr => pr.dayColour === tdyToday(),
    prog: () => { try { return STYLE_COLORS[dayColourId()].name; } catch (e) { return ''; } } },
  { id: 'errand', icon: '✧', col: '#ffd27a', name: 'A town errand', how: 'Carry something between neighbours in a town (Notice Board)',
    av: pr => (pr.lv || 1) >= 8 && typeof tlErrands === 'function',
    done: pr => { const S = pr.town && pr.town.errand; return !!(S && S.day === tdyToday() && (S.list || []).some(L => (L || []).some(e => e.state === 2))); } },
  { id: 'cellar', icon: '◉', col: '#e8c8a0', name: 'The Cellar', how: 'Take what has aged in your Cellar at home',
    av: pr => !!tdyHome(pr).rooms && !!tdyHome(pr).rooms.cellar, done: pr => tdyHome(pr).cellarDay === tdyToday() },
  { id: 'grandpa', icon: '☾', col: '#c8d8ff', name: 'Grandpa’s visit', how: 'Grandpa is at your table today: say hello',
    av: pr => !!pr.grandpa && tdyToday() % 2 === 0, done: pr => tdyHome(pr).gift === tdyToday() },
];
const tdyDef = id => TDY_LIST.find(d => d.id === id);
const tdySafe = (f, ...a) => { try { return f(...a); } catch (e) { return false; } };
// today's state: rolled at the first look of the day from what is open then
function tdyState(pr, game) {
  const today = tdyToday(); let S = pr.today3;
  if (!S || S.day !== today || !Array.isArray(S.ids)) {
    const open = TDY_LIST.filter(d => tdySafe(d.av, pr, game)).map(d => d.id), r = typeof rng === 'function' ? rng(today * 7349 + 11) : Math.random;
    for (let i = open.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [open[i], open[j]] = [open[j], open[i]]; }
    const keep = S && S.day === today && S.done ? S.done : {};
    S = pr.today3 = { day: today, ids: open.slice(0, 3), done: keep, bonus: false };
  }
  S.done = S.done || {};
  return S;
}
// a daily is done when its own record says so today, or when its event was heard today (ev: farm orders, fish)
function tdyIsDone(pr, game, d) {
  const S = tdyState(pr, game); if (S.done[d.id]) return true;
  if (d.done && tdySafe(d.done, pr, game)) { S.done[d.id] = true; return true; }
  return false;
}
const tdyMark = (game, id) => { const pr = game && game.profile; if (!pr) return; tdyState(pr, game).done[id] = true; };
const tdyCount = (pr, game) => { const S = tdyState(pr, game); return S.ids.filter(id => tdyDef(id) && tdyIsDone(pr, game, tdyDef(id))).length; };
const tdyBonusGold = pr => Math.round(TDY.bonusGold * ((typeof storyZone === 'function' ? storyZone(pr) : 0) + 1));
// the words added to the HUD's daily-contracts line (daily.js drawDailyTracker)
function tdyHudWord(game) {
  const pr = game && game.profile; if (!pr) return '';
  const S = tdyState(pr, game); if (!S.ids.length) return '';
  const n = tdyCount(pr, game); return n >= S.ids.length ? ' · Today ✔ ›' : ` · Today ${n}/${S.ids.length} ›`;
}
// once a second in the world: pay the bonus when the three are done
function tdyTick(game) {
  const pr = game.profile; if (!pr || !game.world) return;
  const now = performance.now(); if (now - (TDY.last || 0) < TDY.checkMs) return; TDY.last = now;
  const S = tdyState(pr, game); if (S.bonus || !S.ids.length) return;
  if (tdyCount(pr, game) < S.ids.length) return;
  S.bonus = true; const g = tdyBonusGold(pr);
  pr.coins = (pr.coins || 0) + TDY.bonusCoins; pr.gold = (pr.gold || 0) + g;
  game.toast(`✿ Today's three, all done: +${TDY.bonusCoins} summon coins · +${g} G. Rest well!`, TDY.col); game.save();
}
// events the page listens for
{ const base = deliverOrder; deliverOrder = game => { const pr = game.profile, F = pr && farmer(pr), was = F && F.order; const r = base(game); if (was && F.order !== was) tdyMark(game, 'farm'); return r; }; }
{ const base = catchFish; catchFish = (game, m, ...a) => { const r = base(game, m, ...a); tdyMark(game, 'fish'); return r; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const G = window.GAME; if (G && G.profile) tdySafe(tdyTick, G); return uw(dt); }; }

// ---------------------------------------------------------------- the page
function tdyMenu(back) { return { type: 'season', tdy: true, t: 0, cur: 0, fold: true, back: back || null }; }
function tdyOpenPage(game) { const back = game.menu || null; if (back) game.closeMenu(); game.openMenu(tdyMenu(back && back.type !== 'hub' ? back : null)); }
const tdyCardBox = i => { const C = TDY.card, x0 = TDY.page.x + (TDY.page.w - (3 * C.w + 2 * C.gap)) / 2; return { x: x0 + i * (C.w + C.gap), y: C.y, w: C.w, h: C.h }; };
const tdyOthers = (pr, game) => { const S = tdyState(pr, game); return TDY_LIST.filter(d => !S.ids.includes(d.id) && tdySafe(d.av, pr, game)); };
function tdyUpdate(game, m, dt) {
  m.t += dt; const k = navInput(), F = TDY.fold, B = TDY.close;
  const close = () => { game.closeMenu(); if (m.back) game.openMenu(m.back); };
  if (m.t < 150) return;
  if (k.back || hit('KeyP')) { close(); return; }
  if (k.u || k.d || k.l || k.r) m.cur = m.cur ? 0 : 1;
  if (clicked(F.x, F.y, F.w, F.h)) { m.fold = !m.fold; m.cur = 0; return; }
  if (clicked(B.x, B.y, B.w, B.h)) { close(); return; }
  if (k.ok || hit('Space')) { if (m.cur === 0) m.fold = !m.fold; else close(); }
}
function tdyDrawCard(pr, game, id, i, now) {
  const d = tdyDef(id), T = tdyCardBox(i); if (!d) return;
  const done = tdyIsDone(pr, game, d), cx = T.x + T.w / 2;
  const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, done ? '#2e3a26' : '#4a3a22'); g.addColorStop(1, '#22160e');
  ctx.fillStyle = g; rrect(ctx, T.x, T.y, T.w, T.h, 5); ctx.fill();
  ctx.strokeStyle = done ? '#8fffb0' : goldFrameGrad(T.y, T.h); ctx.lineWidth = 1.2; rrect(ctx, T.x + 0.5, T.y + 0.5, T.w - 1, T.h - 1, 5); ctx.stroke();
  text(d.icon, cx, T.y + 20, d.col, 16);
  drawPix(pixText(d.name.toUpperCase(), fontPx(9), 700, ['#ffffff', d.col, d.col], '#14100c'), cx, T.y + 42, 'center');
  const words = d.how.split(' '); let line = '', ys = T.y + 58; const out = [];
  for (const w of words) { const t2 = line ? line + ' ' + w : w; if (textW(t2, 7) > T.w - 16 && line) { out.push(line); line = w; } else line = t2; }
  if (line) out.push(line);
  out.slice(0, 3).forEach((s, j) => text(s, cx, ys + j * (10 + bigG() * 1.4), '#f0e6d2', 7));
  const p = d.prog ? tdySafe(d.prog, pr, game) : '';
  text(done ? '✔ Done today' : p ? `Today: ${p}` : 'Not yet today', cx, T.y + T.h - 10, done ? '#8fffb0' : '#ffe9a8', 7.5);
  if (done) drawLoginStamp({ x: T.x + T.w - 38, y: T.y + 4, w: 34, h: 34 });
}
function tdyDraw(game, m, now) {
  const pr = game.profile, S = tdyState(pr, game), n = tdyCount(pr, game), F = TDY.fold, B = TDY.close;
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle("TODAY'S THREE", VW / 2, 22, 17, now);
  drawIronFrame(TDY.frame); drawSlatePage(TDY.page);
  if (!S.ids.length) text('Nothing to pick today yet: the dailies open as you play', VW / 2, 110, '#e8e2cf', 8);
  S.ids.forEach((id, i) => tdyDrawCard(pr, game, id, i, now));
  const by = TDY.card.y + TDY.card.h + 14, g = tdyBonusGold(pr);
  const bText = S.bonus ? `✔ All three done: +${TDY.bonusCoins} summon coins and +${g} G were yours` : `Finish all three: +${TDY.bonusCoins} summon coins and +${g} G  ·  ${n}/${S.ids.length || 3}`;
  text(bText, VW / 2, by, S.bonus ? '#8fffb0' : '#ffd23f', 8);
  text('Everything else stays open: do as much or as little as you like', VW / 2, by + 12, '#c8d0e0', 7);
  // ALSO TODAY: folded away; Enter (or a click) opens it
  const rest = tdyOthers(pr, game), hov = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h, sel = m.cur === 0;
  ctx.fillStyle = hov || sel ? 'rgba(90,64,40,0.9)' : 'rgba(46,30,18,0.85)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill();
  ctx.strokeStyle = sel ? '#ffd860' : '#6a5440'; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
  text(`${m.fold ? '▸' : '▾'} ALSO TODAY (${rest.length}, optional)`, F.x + 10, F.y + F.h / 2 + 0.5, '#ffe9a8', 8, 'left');
  text(m.fold ? 'Enter: open' : 'Enter: fold', F.x + F.w - 10, F.y + F.h / 2 + 0.5, '#c8d0e0', 7, 'right');
  if (!m.fold) {
    const extra = [];
    if (tdyOpen(pr, 'season')) extra.push({ icon: '☀', col: '#ffd27a', name: 'Daily gift', done: !!(pr.login && pr.login.last === tdyToday()), p: 'step outside' });
    const all = [...rest.map(d => ({ icon: d.icon, col: d.col, name: d.name, done: tdyIsDone(pr, game, d), p: d.prog ? tdySafe(d.prog, pr, game) : '' })), ...extra];
    if (!all.length) text('Nothing else today', VW / 2, F.y + F.h + 14, '#9aa4b8', 7);
    all.slice(0, 10).forEach((e, i) => {
      const x = F.x + 10 + (i % 2) * (F.w / 2), y = F.y + F.h + 12 + Math.floor(i / 2) * 11;
      text(`${e.done ? '✔' : e.icon} ${e.name}${e.p && !e.done ? ` · ${e.p}` : ''}`, x, y, e.done ? '#8fffb0' : '#f0e6d2', 7, 'left');
    });
  }
  popupButton({ ...B, label: 'CLOSE', primary: m.cur === 1, col: TDY.col }, now);
  text('Enter: open or fold · arrows: choose · Esc / P: close · a new three tomorrow', VW / 2, TDY.frame.y + TDY.frame.h + 10, '#ffe9d8', 7.5);
}
{
  const us = updateSeason; updateSeason = (game, m, dt) => (m && m.tdy ? tdyUpdate(game, m, dt) : us(game, m, dt));
  const ds = drawSeason; drawSeason = (game, m, now) => (m && m.tdy ? tdyDraw(game, m, now) : ds(game, m, now));
}
// ---------------------------------------------------------------- the ways in
// 1. the HUD's daily-contracts line (daily.js keeps where it was drawn in DAILY.hud); the trackers move down in co-op (main.js)
function tdyHudRect(game) {
  const H = typeof DAILY === 'object' && DAILY.hud; if (!H || performance.now() - H.at > 250) return null;
  let dy = 0; try { dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) {}
  return { x: VW - 8 - H.w - 4, y: H.y + dy - 7, w: H.w + 8, h: 14 };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = G && G.scene === 'world' && !G.menu && G.profile && tdyHudRect(G);
    if (R && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; tdyOpenPage(G); return; }
    return uw(dt);
  };
}
// 2. the hub's TODAY panel (unlocks.js drawHubToday): a line for today's three, and a click on the panel opens the page
if (typeof HUB_TODAY_EXTRA === 'function') {
  const base = HUB_TODAY_EXTRA;
  HUB_TODAY_EXTRA = pr => { const rows = base(pr), G = window.GAME; try { const S = tdyState(pr, G); if (S.ids.length) rows.unshift([`✿ Today's three ${tdyCount(pr, G)}/${S.ids.length} (tap)`, TDY.col]); } catch (e) {} return rows; };
}
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (game.profile && typeof HUB_L === 'object') { const C = HUB_L.card; if (clicked(C.x, C.y + 242, C.w, 42)) { mouse.click = false; tdyOpenPage(game); return; } }
    return uh(game, m, dt);
  };
}
// 3. the pause menu's Journal (keyboard and gamepad)
if (typeof JOURNAL === 'object' && Array.isArray(JOURNAL) && !JOURNAL.some(o => o.id === 'today3')) {
  JOURNAL.unshift({ id: 'today3', title: "TODAY'S THREE", sub: "Three dailies picked for today, and what else is open", col: TDY.col });
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id === 'today3') { tdyOpenPage(game); return; } return jo(game, m, id); };
}
