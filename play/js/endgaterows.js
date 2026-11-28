'use strict';
// H2 (2026-11-27, BUILD IT): END-GAME ROWS WAIT FOR THEIR TIME. A new hero's hub and pause menu showed ASCENSION, HEART,
// RANKING, MARKET, ONLINE and TRAINING from Lv 1. Now each row is out of the menu until its unlock (unlocks.js UNLOCKS:
// ONLINE Lv 2, TRAINING Lv 3, MARKET Lv 10 (Lv 12 until 2026-11-28), RANKING Lv 15, ASCENSION at the level cap, HEART once the Goddess's Heart is
// yours), and an UNLOCKED card says when it opens. A hero who already qualified keeps every row (unlocksOf opens them quietly).
// How: the full lists are kept here; every frame, before anything reads them, PAUSE_OPTS, HUB_OPTS and HUB_GRID are trimmed in
// place to the open rows, and the chosen row is kept by its id. Loaded last (after every file that adds a row).
const ROW_GATE = { pause: { ascension: 'ascension', heart: 'heart', rank: 'rank' }, hub: { training: 'training', market: 'market' } };
// (ONLINE CO-OP stays open from a hero's first minute, an earlier decision of the user's: friends can play together at once)
const ROW_FULL = { pause: PAUSE_OPTS.slice(), hub: HUB_OPTS.slice(), grid: HUB_GRID.map(r => r.slice()) };
const rowOpen = (pr, id) => typeof unlocked !== 'function' || !pr || unlocked(pr, id);
const rowShown = (pr, gate, id) => !gate[id] || rowOpen(pr, gate[id]);
// trim a list in place to its open rows (only when something changed), keeping the menu's chosen row by id
function rowGateSync(list, full, gate, m, pr, home) {
  const want = full.filter(o => rowShown(pr, gate, o.id));
  if (want.length === list.length && want.every((o, i) => o === list[i])) return false;
  const cur = m && list[m.cur] ? list[m.cur].id : null;
  list.splice(0, list.length, ...want);
  if (m) { const i = list.findIndex(o => o.id === cur); m.cur = i >= 0 ? i : Math.max(0, list.findIndex(o => o.id === home)); }
  return true;
}
const pauseGateSync = (game, m) => rowGateSync(PAUSE_OPTS, ROW_FULL.pause, ROW_GATE.pause, m, game.profile, 'resume');
function hubGateSync(game, m) {
  const pr = game.profile;
  rowGateSync(HUB_OPTS, ROW_FULL.hub, ROW_GATE.hub, m, pr, 'adventure');
  // (each tier keeps its place: RANKED, ADVENTURE and DECK & GEAR never hide, so no tier is ever empty)
  ROW_FULL.grid.forEach((row, r) => { const want = row.filter(id => rowShown(pr, ROW_GATE.hub, id)); if (HUB_GRID[r] && want.join() !== HUB_GRID[r].join()) HUB_GRID[r].splice(0, HUB_GRID[r].length, ...want); });
}
// the pause menu
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    pauseGateSync(game, m);
    // (a hidden row's own handler asks for PAUSE_BTN(-1), a box just above the first row, and some answer a bare click there:
    // a click in that box opens nothing while any row is hidden)
    if (!m.view && mouse.click && PAUSE_OPTS.length < ROW_FULL.pause.length) { const B = PAUSE_BTN(-1); if (clicked(B.x, B.y, B.w, B.h)) mouse.click = false; }
    return up(game, m, dt);
  };
  const dp = drawPause;
  drawPause = (game, m, now) => { pauseGateSync(game, m); return dp(game, m, now); };
}
// the hub (and RANKING's globe in its corner, with its K key, waits with the RANKING row)
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    hubGateSync(game, m);
    if (game.profile && !rowOpen(game.profile, 'rank') && typeof RANK_HUB !== 'undefined') {
      pressed.delete('KeyK');
      const H = RANK_HUB.hit; if (mouse.y < HUB_L.prim.y && clicked(H.x, H.y, H.w, H.h)) mouse.click = false;
    }
    return uh(game, m, dt);
  };
  const dh = drawHub;
  drawHub = (game, m, now) => { hubGateSync(game, m); return dh(game, m, now); };
  if (typeof drawHubRank === 'function') { const dr = drawHubRank; drawHubRank = now => (window.GAME && GAME.profile && !rowOpen(GAME.profile, 'rank') ? undefined : dr(now)); }
}
// G6 (2026-11-27): a level card needs at most a capped number of kills a level (hollowsoul.js HSOUL.need: 500 since LIST2 decision 5,
// 2026-11-28; was 2,000), so selling one pays for the
// kills it really took on that curve (levelsell.js still added up the old, uncapped steps)
if (typeof LSELL === 'object' && typeof hsoulTotal === 'function') LSELL.souls = (L, k) => Math.floor((hsoulTotal(L) + (k || 0)) / LSELL.per);
