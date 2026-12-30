'use strict';
// ONE QUESTION FOR THE RANKINGS (2026-12-30, the user: "possible to do it without pressing share, just updates"; "build it ask once and it
// should be on by default"). A hero is on the online rankings or not, one answer for every board (journey, power, collection, hunters, the
// ranked seasons and the Abyss seasons):
//   pr.rankOn    true: every record goes up by itself (rank.js rankAutoNeed, abyssseason.js abSeasonUp, invasion.js invBoardPost)
//                false: nothing is sent, and the hero's rows were taken off   ·   not there: not asked yet, nothing is sent
//   ASKED ONCE   in the world at a quiet moment, once the hero has a record to show. YES is already chosen; the box only closes on an answer.
//                The answer is kept for this device too (SET.rankAns), so the next new hero takes it over without being asked.
//   BEFORE THIS  a hero who had pressed SHARE anywhere is on, unasked, and every record is sent once more (the boards were cleared that day).
//                One who had pressed "stop sharing" on the hunter boards is asked instead.
//   THE SWITCH   the button of the ranking screen, of the Abyss season board and of the invasion records. Off takes a second press, because a
//                finished season's row can't come back; the server drops the rows of every board (tools/serve.py /rank/off).
const RKJ = { quietMs: 4000, near: 220, guard: 450, quiet: 0, last: 0, box: { x: 130, y: 100, w: 380, h: 148 }, busy: false, wait: 0, armed: 5000 };
const rankOn = pr => !!(pr && pr.rankOn === true);
function rankSettle(pr) {   // heroes from before the question, and new heroes on a device that has answered it
  if (!pr || typeof pr.rankOn === 'boolean') return;
  const K = pr.pact || {}, T2 = pr.tower || {}, had = Object.keys(pr.rankShared || {}).length || K.share || Object.keys(T2.sh || {}).length;
  if (had) { if (K.share === false) return; rankSay(pr, true); } else if (typeof SET.rankAns === 'boolean') rankSay(pr, SET.rankAns);
}
function rankSay(pr, on) {
  pr.rankOn = on; pr.rankShared = {}; if (!on) pr.rankPlace = {}; invPr(pr).share = on;
  if (pr.tower && pr.tower.sh) delete pr.tower.sh[pr.tower.sn];   // (this season's floor goes up again; a finished season keeps its mark, its prizes may be on the way)
  if (on) delete pr.rankOff; else { pr.rankOff = 1; AB.shareAt = 0; if (pr.tower) { delete pr.tower.sh; delete pr.tower.due; } }
  Object.assign(RANK_AUTO, { hero: pr, tried: {}, sent: {}, why: {}, at: 0 }); AB.upAt = 0; RKJ.wait = 0;
}
// a press on a switch -> the words to show; off needs a second press
function rankSwitch(game, m) {
  const pr = game.profile, now = performance.now();
  if (!rankOn(pr)) { rankSay(pr, true); SET.rankAns = true; setSave(); game.save(); m.offAt = 0; return 'You are on the rankings · new records go up by themselves'; }
  if (!m.offAt || now - m.offAt > RKJ.armed) { m.offAt = now; return 'Leave every board? · Press again to leave'; }
  if (now - m.offAt < 400) return 'Leave every board? · Press again to leave';
  m.offAt = 0; rankSay(pr, false); SET.rankAns = false; setSave(); game.save(); rankOffTick(game); return 'Off the rankings · nothing is sent';
}
const rankSwitchLabel = pr => rankOn(pr) ? 'ON RANKINGS: YES' : pr && pr.rankOn === false ? 'ON RANKINGS: NO' : 'JOIN RANKINGS';
// the words beside a record that is not on its board (yet)
const rankSoon = (pr, b) => !rankOn(pr) ? 'Not on the rankings' : RANK_AUTO.why[b] || (RANK_AUTO.tried[b] && RANK_AUTO.tried[b] === rankAutoKey(pr, b) ? 'Not in the top 300' : 'Goes up by itself soon');
// the rows come off: asked again until the server has done it
function rankOffTick(game) {
  const pr = game.profile; if (!pr || !pr.rankOff || rankOn(pr) || RKJ.busy || Date.now() < RKJ.wait) return;
  const ids = [...new Set([rankRid(), rankLifeRid(pr), ...(pr.rankWas || [])])].filter(r => RANK_ID.test(r)).slice(0, 8); RKJ.busy = true; RKJ.wait = Date.now() + 60000;
  rankCall('rank/off', { ids }).then(r => { if (!r || !r.ok) return; if (rankOn(pr)) { rankSay(pr, true); return; } delete pr.rankOff; if (game.profile === pr) game.save(); }).catch(() => {}).finally(() => { RKJ.busy = false; });
}
// (something sent just as the switch went off: the rows are taken off once more)
const rankLate = pr => { if (pr && pr.rankOn === false) { pr.rankOff = 1; RKJ.wait = 0; } };
setInterval(() => { try { const g = window.GAME; if (!g || !g.profile || g.scene === 'title') return; rankSettle(g.profile); rankOffTick(g); } catch (e) {} }, 3000);

// ---- THE QUESTION
const rankHas = pr => RANK.lines.some(l => (pr.finish || {})[l]) || Object.values(RK_BOARDS).some(K => { try { return K.inv ? false : !!(K.mine && K.mine(pr) && !(K.shut && K.shut())); } catch (e) { return false; } }) || !!(pr.pact && (pr.pact.wins || pr.pact.defLive));
function rankAskDue(game) {
  const pr = game.profile; rankSettle(pr); if (!pr || typeof pr.rankOn === 'boolean' || navigator.webdriver || !invServer()) return false;
  if (pr.firstDay && pr.firstDay.step !== 'done') return false; if (typeof zfunNoteDue === 'function' && zfunNoteDue(game)) return false;
  return rankHas(pr);
}
function rankAskQuiet(game) {   // (your dog and other friends are monsters to the game too: they don't count)
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || game.menu || game.banner || game.tip || (game.toasts || []).length || netShared(game) || !p || p.dead || p.driving) return false;
  return !w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.abs(a.x - p.x) < RKJ.near && Math.abs(a.y - p.y) < RKJ.near);
}
function rankAskShow(game = window.GAME) { if (game) game.openMenu({ type: 'rankask', t: 0, sel: 0 }); }
if (typeof dailyTick === 'function') { const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r);
  try {
    const now = performance.now(), dt = Math.min(100, now - (RKJ.last || now)); RKJ.last = now;
    if (typeof game.profile.rankOn !== 'boolean' && rankAskQuiet(game) && (RKJ.quiet > 0 || rankAskDue(game))) { RKJ.quiet += dt; if (RKJ.quiet >= RKJ.quietMs) { RKJ.quiet = 0; if (rankAskDue(game)) rankAskShow(game); } } else RKJ.quiet = 0;
  } catch (e) {}
  return out;
}; }
const rankAskBtn = i => { const B = RKJ.box; return { x: VW / 2 - 116 + i * 122, y: B.y + B.h - 38, w: 110, h: 24, label: i ? 'NO' : 'YES' }; };
function rankAskPick(game, i) {
  const pr = game.profile, on = i === 0; rankSay(pr, on); if (!on) delete pr.rankOff;   // (never sent anything: there is nothing to take off)
  SET.rankAns = on; setSave(); game.closeMenu(); game.save();
  game.toast(on ? 'Your hero is on the rankings (Pause > RANKING)' : 'Your hero stays off the rankings (Pause > RANKING to join)', '#9fd8ff');
}
MAIN_MENU_UPDATE.rankask = (game, m, dt) => {
  m.t += dt; if (m.t < RKJ.guard) { m.mx = mouse.x; m.my = mouse.y; return; }   // (a mouse that happens to rest on NO doesn't choose it)
  const k = navInput(), L = [rankAskBtn(0), rankAskBtn(1)];
  for (const [i, b] of L.entries()) { if (mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h && (mouse.x !== m.mx || mouse.y !== m.my)) m.sel = i; if (clicked(b.x, b.y, b.w, b.h)) { mouse.click = false; return rankAskPick(game, i); } }
  m.mx = mouse.x; m.my = mouse.y;
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel; else if (k.ok || hit('Space')) rankAskPick(game, m.sel);
};
MAIN_MENU_DRAW.rankask = (game, m, now) => {
  const B = RKJ.box, cx = VW / 2;
  ctx.save(); ctx.globalAlpha = Math.min(1, m.t / 300); ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('ONLINE RANKINGS', cx, B.y + 25, 12, now);
  text('Show your hero on the rankings?', cx, B.y + 48, '#fff4d8', 10);
  text('Other players see your hero’s name, look, level and records.', cx, B.y + 66, '#fff4d8', 8);
  text('New records go up by themselves.', cx, B.y + 79, '#fff4d8', 8);
  text('You can change it any time: Pause > RANKING', cx, B.y + 95, '#f0e4c8', 7.5);
  for (let i = 0; i < 2; i++) popupButton({ ...rankAskBtn(i), primary: m.sel === i, col: i ? '#c8d0de' : '#ffe08a' }, now);
  ctx.restore();
};
