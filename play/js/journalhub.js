'use strict';
// I4 (batch 5, 2026-11-27): ONE JOURNAL. The record pages (log, diary and this session, the story journal, the Monster Book, the
// Fish Book, titles, card sets, curios, relics) overlapped, each behind its own key. They are now the tabs of one Journal:
// OVERVIEW (the pause menu's Journal list: unlocks, album, caves, guide, explainers) · LOG · DIARY · STORY · MONSTERS · FISH ·
// TITLES · SETS · CURIOS · RELICS. Each tab is the SAME screen as before, opened with a Journal tab bar along the top.
// Every old key and button (X log, Y titles, O sets, - the Monster Book, B at a fishing spot, the Curio Collector, the Relic Hall's
// circle, the story tracker, J on the map) still opens its screen, now with the bar, at its tab. Q / E (LB / RB) or a click/tap on
// the bar turns the tabs; a screen's own tabs move with [ / ] or PgUp / PgDn (LT / RT). Esc goes back where you came from: the
// game, or the Journal's OVERVIEW when you came in through the pause menu.
// Nothing new is saved: the tags live on the open menu only (m.jnl: its tab, m.jnlRet: 'pause' when entered from the pause menu).
const JNL_TABS = [
  { id: 'overview', label: 'OVERVIEW', col: '#ffe9a8' },
  { id: 'log', label: 'LOG', col: '#d8f0a8', lock: 'log' },
  { id: 'diary', label: 'DIARY', col: '#ffd0e8' },
  { id: 'story', label: 'STORY', col: '#ffd27a' },
  { id: 'monsters', label: 'MONSTERS', col: '#c8a8ff' },
  { id: 'fish', label: 'FISH', col: '#9fd8ff' },
  { id: 'titles', label: 'TITLES', col: '#e8be64', lock: 'log' },
  { id: 'sets', label: 'SETS', col: '#d8f0ff', lock: 'sets' },
  { id: 'curios', label: 'CURIOS', col: '#ffd8a0' },
  { id: 'relics', label: 'RELICS', col: '#ffb88a' },
];
// menu type -> its tab (glog also hosts this file's own pages: m.jpage = 'diary' | 'relics' | 'lock')
const JNL_TYPE = { glog: 'log', journal: 'story', mbook: 'monsters', tlbook: 'fish', titles: 'titles', sets: 'sets', curio: 'curios', ritual: 'relics' };
const JNL_BAR = { x: 8, y: 1, h: 13, gap: 2 };
const jnlTabRect = i => { const n = JNL_TABS.length, w = (VW - JNL_BAR.x * 2 - JNL_BAR.gap * (n - 1)) / n; return { x: JNL_BAR.x + i * (w + JNL_BAR.gap), y: JNL_BAR.y, w, h: JNL_BAR.h }; };
const jnlIdx = id => JNL_TABS.findIndex(t => t.id === id);
const jnlLocked = (game, T) => !!(T && T.lock && typeof unlocked === 'function' && !unlocked(game.profile, T.lock));
// the Journal only exists out in the world, with a hero
const jnlHere = game => game.scene === 'world' && !!game.profile && !!game.world;
// every old way in tags its screen with its tab
{
  const om = game.openMenu;
  game.openMenu = function (m, ...a) {
    try { if (m && !m.jnl && JNL_TYPE[m.type] && jnlHere(this)) m.jnl = JNL_TYPE[m.type]; } catch (e) {}
    return om.call(this, m, ...a);
  };
}
// a tab's screen, made fresh
function jnlMake(game, id) {
  const T = JNL_TABS[jnlIdx(id)], host = page => ({ type: 'glog', tab: 0, cur: 0, scroll: 0, t: 0, jpage: page });
  if (jnlLocked(game, T)) return { ...host('lock'), jlock: T.lock };
  if (id === 'log') return logMenu();
  if (id === 'diary') { const m = host('diary'); if (typeof diaryStart === 'function') diaryStart(m); return m; }
  if (id === 'story') return journalMenu(game);
  if (id === 'monsters') return monsterBookMenu();
  if (id === 'fish') return fishBook(null);
  if (id === 'titles') return titlesMenu();
  if (id === 'sets') return setsMenu();
  // (from the Journal the curios are the record only: they are handed in to the collector in person, curios.js)
  if (id === 'curios') return { ...curioMenu(), jnlView: true };
  if (id === 'relics') { const w = game.world, p = w && w.player; return w && w.hall && p && typeof nearRite === 'function' && nearRite(w, p) ? riteMenu() : host('relics'); }
  return null;
}
// the OVERVIEW tab: the pause menu, on its Journal list
function jnlOverview(ret) {
  const pm = pauseMenu(), i = pauseRowIdx('journal');
  pm.view = 'journal'; pm.t = 0; pm.jcur = 0; pm.jnl = 'overview'; pm.jnlRet = ret; pm.jnlKeyed = ret !== 'pause';
  if (i >= 0) pm.cur = i;
  return pm;
}
function jnlGo(game, from, id) {
  const ret = from.type === 'pause' ? (from.jnlKeyed ? from.jnlRet : 'pause') : from.jnlRet;
  const nm = id === 'overview' ? jnlOverview(ret) : jnlMake(game, id); if (!nm) return;
  nm.jnl = id; nm.jnlRet = ret;
  game.closeMenu(); game.openMenu(nm);
}
// (a screen in the middle of something keeps the keys: the Ritual forging, a card held up in the Monster Book, a page of the overview)
const jnlCanSwitch = m => !(m.type === 'ritual' && m.st !== 'pick') && !(m.type === 'mbook' && m.card) && !(m.type === 'pause' && m.view !== 'journal');
function jnlSwitchInput(game, m) {
  if (!jnlCanSwitch(m)) return false;
  const n = JNL_TABS.length, i = Math.max(0, jnlIdx(m.jnl)); let to = null;
  if (hit('KeyQ')) to = (i + n - 1) % n; else if (hit('KeyE')) to = (i + 1) % n;
  JNL_TABS.forEach((t, j) => { const B = jnlTabRect(j); if (clicked(B.x, B.y, B.w, B.h)) to = j; });
  consume('KeyQ', 'KeyE');
  if (to == null) return false;
  mouse.click = false;
  if (to !== i) jnlGo(game, m, JNL_TABS[to].id);
  return true;
}
// a screen's own tabs: [ / ] and PgUp / PgDn press its Q / E
function jnlInnerKeys() {
  if (hit('BracketLeft', 'PageUp')) pressed.add('KeyQ');
  if (hit('BracketRight', 'PageDown')) pressed.add('KeyE');
}
// after a screen closes itself: entered from the pause menu, Esc comes back to the Journal's OVERVIEW
function jnlAfter(game, m) {
  if (!game.menu && m.jnlRet === 'pause' && jnlHere(game)) game.openMenu(jnlOverview('pause'));
}
function drawJnlBar(game, m) {
  const cur = jnlIdx(m.jnl);
  ctx.fillStyle = 'rgba(12,8,6,0.94)'; ctx.fillRect(0, 0, VW, JNL_BAR.y + JNL_BAR.h + 1);
  ctx.fillStyle = 'rgba(201,168,90,0.55)'; ctx.fillRect(0, JNL_BAR.y + JNL_BAR.h + 1, VW, 0.8);
  JNL_TABS.forEach((T, i) => {
    const B = jnlTabRect(i), on = i === cur, lock = jnlLocked(game, T), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = on ? 'rgba(90,58,30,0.98)' : hov ? 'rgba(58,38,22,0.95)' : 'rgba(34,22,14,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? T.col : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.7; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(T.label, B.x + B.w / 2, B.y + B.h / 2 + 0.4, on ? T.col : lock ? '#a89c88' : '#e8e2cf', 7);
  });
}
// ---- this file's own pages (hosted on the log's menu type, which main.js already knows)
function jnlRelicRows(pr) {
  const on = new Set((pr.pedestals || []).filter(Boolean));
  return (pr.relics || []).slice().sort((a, b) => (on.has(b.uid) - on.has(a.uid)) || b.tier - a.tier)
    .map(r => ({ icon: r.icon, name: r.name, sub: `${relicLine(r)}${on.has(r.uid) ? ' · on a pedestal' : ''}`, col: rankColor(r.tier), right: on.has(r.uid) ? '◆' : '', rightCol: '#ffd27a' }));
}
function updateJnlPage(game, m, dt) {
  m.t = (m.t || 0) + dt;
  if (m.jpage === 'diary') {
    const pr = game.profile, D = pr.diary || [], back = hit(...KEYS_BACK);
    diaryNav(m, D.length);
    // (this session so far, as the title's recap will say it; counted once a second)
    if (!m.recapAt || m.t - m.recapAt > 1000) { m.recapAt = m.t || 1; const R0 = game.recap0; let R = null; try { R = R0 && R0.pr === pr && typeof recapBuild === 'function' ? recapBuild(R0) : null; } catch (e) {} m.recap = R; }
    if (back) game.closeMenu();
    return;
  }
  const n = m.jpage === 'relics' ? jnlRelicRows(game.profile).length : 0, nav = panelNav(m, n, 0);
  if (nav.back) game.closeMenu();
}
function drawJnlPage(game, m, now) {
  const pr = game.profile;
  if (m.jpage === 'diary') {
    const R = m.recap, head = R ? `Tonight so far: ${R.time} · ${R.parts.slice(0, 4).join(' · ')}` : 'Tonight so far: a quiet start';
    diaryDraw(game, m, pr.diary || [], pr, now, { y: 24, head, keys: '↑↓ read back · ←→ a page at a time · Q / E: Journal tabs · Esc: close' });
    return;
  }
  if (m.jpage === 'lock') {
    const U = typeof UNLOCK_BY === 'object' && UNLOCK_BY[m.jlock], lv = U && isFinite(U.lv) ? U.lv : null;
    panelMenu(m, { title: JNL_TABS[jnlIdx(m.jnl)] ? JNL_TABS[jnlIdx(m.jnl)].label : 'JOURNAL', rows: [], empty: lv ? `This page opens at level ${lv}` : 'This page opens later on your journey', info: U ? U.how : '', keys: 'Q / E: Journal tabs · Esc close' }, now);
    return;
  }
  const R = typeof resonanceOf === 'function' ? resonanceOf(pr) : [], rows = jnlRelicRows(pr);
  panelMenu(m, { title: `RELICS  ${rows.length}`, rows, empty: 'No relics yet: Guardians, mini bosses and black holes drop them',
    info: R.length ? R.slice(0, 3).map(x => `${x.name}: ${resoText(x)}`).join(' · ') : 'Matching relics on the Relic Hall pedestals at home wake a resonance',
    keys: '↑↓ look · the Relic Hall at home holds the pedestals and the Ritual · Esc close' }, now);
}
// ---- the wrappers: each tagged screen reads the bar first, then runs exactly as before; the bar is drawn on top
for (const [u, d] of [['updateLog', 'drawLog'], ['updateJournal', 'drawJournal'], ['updateMonsterBook', 'drawMonsterBook'], ['updateFishBook', 'drawFishBook'], ['updateTitlesMenu', 'drawTitlesMenu'], ['updateSets', 'drawSets'], ['updateCurio', 'drawCurio'], ['updateRitual', 'drawRitual']]) {
  const bu = window[u], bd = window[d]; if (typeof bu !== 'function' || typeof bd !== 'function') continue;
  window[u] = function (game, m, ...a) {
    if (!m || !m.jnl) return bu.call(this, game, m, ...a);
    if (!jnlHere(game)) { m.jnl = null; return bu.call(this, game, m, ...a); }
    if (jnlSwitchInput(game, m)) return;
    jnlInnerKeys();
    const r = m.jpage ? updateJnlPage(game, m, a[0] || 0) : bu.call(this, game, m, ...a);
    jnlAfter(game, m);
    return r;
  };
  window[d] = function (game, m, ...a) {
    const r = m && m.jpage ? drawJnlPage(game, m, a[0]) : bd.call(this, game, m, ...a);
    if (m && m.jnl && jnlHere(game) && jnlCanSwitch(m)) drawJnlBar(game, m);
    return r;
  };
}
// OVERVIEW: the pause menu's Journal list gets the bar too; reached by a key (not the pause menu), Esc leaves the Journal
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'journal' && jnlHere(game)) {
      m.jnl = 'overview';
      if (jnlSwitchInput(game, m)) return;
      if (m.jnlKeyed && hit(...KEYS_BACK) && (m.t || 0) > 120) { consume(...KEYS_BACK); game.closeMenu(); return; }
    }
    return up(game, m, dt);
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    const r = dp(game, m, now);
    if (m.view === 'journal' && jnlHere(game)) { m.jnl = 'overview'; drawJnlBar(game, m); }
    return r;
  };
}
// a controller: in a Journal screen LT / RT press [ / ] (the screen's own tabs); in play they stay block and the third spell
if (typeof PAD_BTN === 'object') for (const [b, key] of [[6, 'BracketLeft'], [7, 'BracketRight']]) {
  const base = PAD_BTN[b];
  PAD_BTN[b] = () => (!padPlay() && window.GAME && GAME.menu && GAME.menu.jnl ? key : base());
}
