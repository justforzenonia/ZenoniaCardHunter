'use strict';
// JOURNAL in the pause menu: UNLOCKS (unlocks.js), ALBUM (photo.js) and GUIDE (sessionrecap.js) were three options of their own,
// and with eight the buttons grew cramped. They now sit in one JOURNAL list. Each still opens its own screen exactly as before
// (by m.view), and closing that screen comes back to the Journal; Esc there goes back to the pause menu.
const JOURNAL = [
  { id: 'unlocks', title: 'UNLOCKS', sub: "What's open, and what comes next", col: '#ffe08a' },
  { id: 'album', title: 'ALBUM', sub: 'Your photos (F2 takes one)', col: '#ffd0e8' },
  { id: 'guide', title: 'GUIDE', sub: 'Every system explained, in a new tab', col: '#b8e0a0' },
];
// A9 (2026-11-27): pause rows are placed and found BY ID, with guards, not by findIndex's -1 (splice(-1) put a row before the
// last one, PAUSE_BTN(-1) is a box above the list). pauseRowIdx(id): its place, or -1 when absent or hidden (endgaterows.js).
// pauseRowAdd(row, where): where is one place or a list tried in order ({ after: id }, { before: id }, { at: index });
// when none is found it goes before the last row, as before. A row whose id is already there is not added twice.
const pauseRowIdx = id => PAUSE_OPTS.findIndex(o => o && o.id === id);
function pauseRowAdd(row, where) {
  if (!row || pauseRowIdx(row.id) >= 0) return pauseRowIdx(row && row.id);
  let i = -1;
  for (const W of [].concat(where || [])) {
    if (!W) continue;
    if (W.after != null) { const a = pauseRowIdx(W.after); if (a >= 0) { i = a + 1; break; } }
    else if (W.before != null) { const b = pauseRowIdx(W.before); if (b >= 0) { i = b; break; } }
    else if (typeof W.at === 'number' && W.at >= 0) { i = W.at; break; }
  }
  if (i < 0) i = Math.max(0, PAUSE_OPTS.length - 1);
  i = Math.min(i, PAUSE_OPTS.length);
  PAUSE_OPTS.splice(i, 0, row); return i;
}
{
  const at = pauseRowIdx('unlocks');
  for (const id of ['unlocks', 'album', 'guide']) { const i = pauseRowIdx(id); if (i >= 0) PAUSE_OPTS.splice(i, 1); }
  pauseRowAdd({ id: 'journal', title: 'JOURNAL', sub: 'Log, diary, story, monsters, fish, titles, sets and more', col: '#ffe9a8' }, [{ at }, { before: 'hub' }]);
}
// I4 (batch 5, 2026-11-27): this list is now the Journal's first tab, OVERVIEW (journalhub.js draws the tab bar over it).
// Rows are 30 px apart and scroll past JNL_ROWS, so more rows fit (jnlAddRow below).
const JNL_ROWS = 9, JNL_TOP = 54;
const journalBtn = i => ({ x: VW / 2 - 172, y: JNL_TOP + i * 30, w: 344, h: 26 });
// jnlAddRow(row): another file adds an OVERVIEW row (an explainer, a record page). row = { id, title, sub, col, open(game, m) }:
// open runs when the row is picked (it may set m.view to its own page, or open a menu). The row goes before GUIDE, which stays
// last; an id already there is not added twice. Returns the row's place.
function jnlAddRow(row) {
  if (!row || !row.id || JOURNAL.some(o => o.id === row.id)) return JOURNAL.findIndex(o => row && o.id === row.id);
  const r = { col: '#e8e2cf', sub: '', ...row, title: row.title || String(row.id).toUpperCase() }, g = JOURNAL.findIndex(o => o.id === 'guide');
  const i = g >= 0 ? g : JOURNAL.length; JOURNAL.splice(i, 0, r); return i;
}
function journalOpen(game, m, id) {
  const row = JOURNAL.find(o => o.id === id);
  if (row && typeof row.open === 'function') { m.t = 0; row.open(game, m); return; }
  m.fromJournal = true; m.t = 0;
  if (id === 'unlocks') m.view = 'unlocks';
  else if (id === 'album') {
    m.view = 'album'; m.pick = 0; m.big = false; m.album = null;
    fetch('photo/list').then(r => (r.ok ? r.json() : [])).then(l => { m.album = Array.isArray(l) ? l : []; if (!m.album.length) m.pick = -1; }).catch(() => { m.album = []; m.pick = -1; });
  } else if (id === 'guide') { m.fromJournal = false; try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); }
}
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'journal') {
      m.t += dt; const k = navInput(), n = JOURNAL.length; m.jcur = Math.min(m.jcur || 0, n - 1);
      if (k.u) m.jcur = (m.jcur + n - 1) % n; if (k.d) m.jcur = (m.jcur + 1) % n;
      m.jtop = clamp(m.jtop || 0, Math.max(0, m.jcur - JNL_ROWS + 1), m.jcur);
      for (let v = 0; v < Math.min(n, JNL_ROWS); v++) { const i = m.jtop + v, B = journalBtn(v); if (i < n && clicked(B.x, B.y, B.w, B.h)) { if (m.jcur === i) k.ok = true; m.jcur = i; } }
      if (k.back && m.t > 120) { m.view = null; m.t = 0; return; }
      if (k.ok && m.t > 120) journalOpen(game, m, JOURNAL[m.jcur].id);
      return;
    }
    const was = m.view, r = (() => {
      // (JOURNAL picked in the pause menu)
      if (!m.view) {
        const i = pauseRowIdx('journal');
        if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if (m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h))) { m.view = 'journal'; m.t = 0; return true; } }
      }
      return up(game, m, dt);
    })();
    if (r !== true && m.fromJournal && (was === 'unlocks' || was === 'album') && !m.view && game.menu === m) { m.view = 'journal'; m.t = 0; m.fromJournal = false; }   // (closing a Journal screen comes back here)
    return r === true ? undefined : r;
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    dp(game, m, now);
    if (m.view !== 'journal') return;
    const n = JOURNAL.length, vis = Math.min(n, JNL_ROWS), top = m.jtop || 0, W = 372, x = VW / 2 - W / 2, y = 24, H = JNL_TOP - y + vis * 30 + 18;
    ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
    zPage(x, y, W, H);
    goldTitle('JOURNAL', VW / 2, y + 14, 16, now);
    for (let v = 0; v < vis; v++) {
      const i = top + v, o = JOURNAL[i]; if (!o) break;
      const B = journalBtn(v), sel = i === (m.jcur || 0);
      // (the open look, home.js panelMenu: one line a row; the picked row says what it holds)
      if (sel) { const g = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0); g.addColorStop(0, 'rgba(255,206,100,0.36)'); g.addColorStop(1, 'rgba(255,206,100,0.05)'); ctx.fillStyle = g; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = '#ffd86a'; ctx.fillRect(B.x, B.y, 3, B.h); }
      else if (hovered(B.x, B.y, B.w, B.h)) { ctx.fillStyle = 'rgba(255,214,120,0.08)'; ctx.fillRect(B.x, B.y, B.w, B.h); }
      text(o.title, B.x + 14, B.y + (sel ? 9 : B.h / 2 + 0.5), sel ? '#ffffff' : '#f0e4c8', 10.5, 'left');
      if (sel) text(pmCut(o.sub, B.w - 24, 7.5), B.x + 14, B.y + 20, '#ecdcb8', 7.5, 'left');
    }
    if (n > vis) text(`${top + 1}–${top + vis} of ${n}`, x + W - 12, y + 15, '#b8ae96', 7, 'right');
    text('↑↓ choose · Enter: open · Q / E: Journal tabs · Esc: back', VW / 2, y + H - 8, '#b8ae96', 7);
  };
}
// NEW IN ZENONIA: a returning hero (more than 10 minutes played) gets one card, once, about what arrived since: photos and the
// album, the bed, the diary, the Journal. A brand-new hero skips it (they meet each thing as they go). Bump NEWS_V for the next set.
const NEWS_V = 1, NEWS_CARD = { head: 'NEW IN ZENONIA', title: 'Things to try tonight', show: 12000, lines: [
  'F2 takes a photo of the world · Esc ▸ JOURNAL ▸ ALBUM shows them',
  'Sleep in your bed at home to end the night: rested EXP grows faster',
  'On the title, D opens your diary of past sessions',
] };
function newsTick(game) {
  const pr = game.profile, w = game.world;
  if (!pr || (pr.newsSeen || 0) >= NEWS_V || !w || game.menu || game.goalCard || game.unlockCard || game.levelFx || game.welcomeRead !== pr) return;
  if (game.net && game.net.role === 'guest') return;
  if ((pr.playMs || 0) < 600000) { pr.newsSeen = NEWS_V; return; }   // (a new hero: nothing is "new" yet)
  if (!w.overworld || w.interior) return;   // (out in the open, where the card has room)
  pr.newsSeen = NEWS_V; game.goalCard = { at: performance.now(), ...NEWS_CARD, lines: NEWS_CARD.lines.slice() }; game.save();
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { if (window.GAME) try { newsTick(GAME); } catch (e) {} return uw(dt); };
}
