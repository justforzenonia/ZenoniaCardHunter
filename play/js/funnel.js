'use strict';
// FIRST STEPS (2026-11-28; the user: "if 1000 people play i want atleast 20 to be players", BUILD IT). So the user can see
// where new heroes stop, each hero tells the public game server once when it first reaches each step (ZFUN_STEPS):
// started, entered the world, won a first fight, got a first card, played 10 minutes, came back another day, came back after
// 7 days. One tiny POST /stats/step?s=<step>&b=<build>&h=<hero id> per step (tools/serve.py counts them; /stats/funnel shows
// the table). The hero id is random, made fresh when the hero is created (pr.funnel.id): not the device id, the name, the
// save or anything about the player. Sent steps are remembered in pr.funnel.sent, so each goes once.
//   Only from the website's game and the app talking to an https game server (like js/playcount.js), so play on the PC's own
//   server never counts; never from an automated browser (tools/smoke_test.js); never for heroes made before this file (they
//   have no pr.funnel and send nothing); and not when SETTINGS > ONLINE > SHARE PLAY STATS is Off (on by default).
const ZFUN = { tick: 3000, tries: 3, wait: 120000, idRe: /^[A-Za-z0-9]{16,40}$/, run: 0, busy: false, until: 0, fails: {} };
// the step keys match tools/serve.py FUNNEL_STEPS; each test is asked of the hero in play (F: its pr.funnel)
const ZFUN_STEPS = [
  { k: 'start', ok: () => true },
  { k: 'world', ok: g => g.scene === 'world' },
  { k: 'fight', ok: (g, pr) => !!(pr.stats && pr.stats.kills > 0) },
  { k: 'card',  ok: (g, pr, F) => zfunNewCard(pr, F) },
  { k: 'min10', ok: (g, pr) => (pr.playMs || 0) >= 600000 },
  // (a later session: the day this page was opened, not a clock that ticked past midnight while playing)
  { k: 'day2',  ok: (g, pr, F) => typeof F.d0 === 'number' && ZFUN.run > F.d0 },
  { k: 'day7',  ok: (g, pr, F) => typeof F.d0 === 'number' && ZFUN.run - F.d0 >= 7 },
];
const zfunDay = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
ZFUN.run = zfunDay();
const zfunId = () => { const r = new Uint32Array(4); crypto.getRandomValues(r); return Array.from(r, n => n.toString(36).padStart(7, '0')).join('').slice(0, 24); };
// a card the hero did not start with, in the bag or in storage (fusing makes one too)
function zfunNewCard(pr, F) {
  const had = new Set(F.c0 || []), all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])];
  return all.some(c => c && c.uid != null && !had.has(c.uid));
}
// a new hero gets its funnel record at creation: the random id, the day it was made and its starting cards. LIST2 item 6: at real
// hero creation (firstday.js fdNewHero, called by ui.js customDone), no longer in newProfile, so throwaway profiles (CPU and P2
// opponents, the title's stand-in) get no id
function zfunStart(pr) {
  try { if (pr && !pr.funnel) pr.funnel = { id: zfunId(), d0: zfunDay(), c0: (pr.cards || []).map(c => c && c.uid).filter(u => u != null), sent: {} }; } catch (e) {}
  return pr;
}
if (typeof fdNewHero === 'function') { const base = fdNewHero; fdNewHero = pr => { const r = base(pr); zfunStart(pr); return r; }; }
// SETTINGS > ONLINE: SHARE PLAY STATS (on unless turned off; pressing it toggles and says in one line what it shares)
if (typeof SET.funnel !== 'boolean') SET.funnel = true;
SET_ROWS.push({ id: 'funnel', name: 'SHARE PLAY STATS', steps: null, label: () => (SET.funnel ? 'On  (anonymous)' : 'Off'), act: () => {
  SET.funnel = !SET.funnel; SET.funnelNote = 1; setSave();
  if (window.GAME) GAME.toast(SET.funnel ? 'Thank you! Only how far new heroes get is counted: no name, no save, nothing about you' : 'Play stats off: nothing is sent', '#9fd8ff');
} });
{ const G = SET_GROUPS.find(g => g.name === 'ONLINE'); if (G) { const i = G.ids.indexOf('server'); G.ids.splice(i < 0 ? G.ids.length : i + 1, 0, 'funnel'); } }
const zfunOn = () => !!(SET.funnel && !navigator.webdriver && window.ZCH_STATIC && typeof srvBase === 'function' && /^https:/i.test(srvBase()));
function zfunTick() {
  const g = window.GAME; if (ZFUN.busy || Date.now() < ZFUN.until || !g || !g.profile || g.scene === 'title' || !zfunOn()) return;
  const pr = g.profile, F = pr.funnel;
  if (!F || typeof F !== 'object' || !ZFUN.idRe.test(F.id || '')) return;
  // (only a hero that is saved on this device: not a co-op guest's stand-in made for one visit)
  const S = g.saved && g.saved.funnel; if (!S || S.id !== F.id) return;
  if (!F.sent || typeof F.sent !== 'object') F.sent = {};
  const st = ZFUN_STEPS.find(s => !F.sent[s.k] && (ZFUN.fails[s.k] || 0) < ZFUN.tries && (() => { try { return s.ok(g, pr, F); } catch (e) { return false; } })());
  if (!st) return;
  const b = String(window.ZCH_BUILD || 'dev').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 32) || 'dev';
  ZFUN.busy = true;
  fetch(srvUrl(`stats/step?s=${st.k}&b=${encodeURIComponent(b)}&h=${F.id}`), { method: 'POST', keepalive: true })
    .then(r => {
      if (!r.ok) throw new Error(r.status);
      // (marked on the hero in play and on the saved one; the next save keeps it, and the server ignores a repeat anyway)
      F.sent[st.k] = 1; if (S !== F) { S.sent = S.sent && typeof S.sent === 'object' ? S.sent : {}; S.sent[st.k] = 1; }
    })
    .catch(() => { ZFUN.fails[st.k] = (ZFUN.fails[st.k] || 0) + 1; ZFUN.until = Date.now() + ZFUN.wait; })
    .then(() => { ZFUN.busy = false; });
}
setInterval(() => { try { zfunTick(); } catch (e) { ZFUN.busy = false; } }, ZFUN.tick);
// Batch 5 item 9: A ONE-TIME NOTE ABOUT PLAY STATS. The setting stays on by default, but a brand-new hero (one with a
// pr.funnel record) is told once, calmly, what is counted: after Grandpa's errand (firstday.js) is done, at a quiet moment
// (in the world, no menu, banner or tip up, no monster near, for a few seconds). [OK] keeps it on, [TURN OFF] turns it off.
// Remembered in the settings (SET.funnelNote), not the save, so it is never shown again on this device. Only shown where the
// stats could really be sent (zfunOn: the website's game or the app); window.zfunNoteShow() opens it anywhere for a look.
// Keys: left / right, A / D or Tab move · Enter / Space pick · Esc = OK · a click or tap on a button. A gamepad works through
// its menu keys (A = Enter, B = Escape, the d-pad = arrows).
const ZFUN_NOTE = { quietMs: 4000, near: 220, guard: 450, quiet: 0, last: 0, box: { x: 130, y: 104, w: 380, h: 140 } };
function zfunNoteBtn(i) { const B = ZFUN_NOTE.box; return { x: VW / 2 - 108 + i * 116, y: B.y + B.h - 34, w: 100, h: 20, label: i ? 'TURN OFF' : 'OK' }; }
function zfunNoteQuiet(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || game.menu || game.banner || game.tip || game.net || !p || p.dead || p.driving) return false;
  return !w.actors.some(a => a.kind === 'monster' && !a.dead && Math.abs(a.x - p.x) < ZFUN_NOTE.near && Math.abs(a.y - p.y) < ZFUN_NOTE.near);
}
function zfunNoteDue(game) {
  const pr = game.profile;
  if (SET.funnelNote || !SET.funnel || navigator.webdriver || !pr || !pr.funnel || !zfunOn()) return false;
  return !pr.firstDay || pr.firstDay.step === 'done';
}
function zfunNoteShow(game = window.GAME) {
  if (!game) return;
  SET.funnelNote = 1; setSave();
  game.openMenu({ type: 'zfunnote', t: 0, sel: 0 });
}
window.zfunNoteShow = zfunNoteShow;
if (typeof dailyTick === 'function') { const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r);
  try {
    const now = performance.now(), dt = Math.min(100, now - (ZFUN_NOTE.last || now)); ZFUN_NOTE.last = now;
    if (!SET.funnelNote && zfunNoteDue(game) && zfunNoteQuiet(game)) { ZFUN_NOTE.quiet += dt; if (ZFUN_NOTE.quiet >= ZFUN_NOTE.quietMs) zfunNoteShow(game); }
    else ZFUN_NOTE.quiet = 0;
  } catch (e) {}
  return out;
}; }
function zfunNotePick(game, i) {
  game.closeMenu();
  if (i === 1) { SET.funnel = false; setSave(); game.toast('Play stats off: nothing is sent. (SETTINGS > ONLINE to change it)', '#9fd8ff'); }
}
function updateZfunNote(game, m, dt) {
  m.t += dt; if (m.t < ZFUN_NOTE.guard) return;
  const k = navInput(), A = zfunNoteBtn(0), B = zfunNoteBtn(1);
  const over = b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
  if (over(A)) m.sel = 0; else if (over(B)) m.sel = 1;
  if (clicked(A.x, A.y, A.w, A.h)) { mouse.click = false; return zfunNotePick(game, 0); }
  if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; return zfunNotePick(game, 1); }
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel;
  else if (k.ok || hit('Space')) zfunNotePick(game, m.sel);
  else if (k.back) zfunNotePick(game, 0);
}
function drawZfunNote(game, m, now) {
  const B = ZFUN_NOTE.box, k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('A SMALL NOTE', VW / 2, B.y + 24, 12, now);
  text('This game counts, with no name or anything about you,', VW / 2, B.y + 46, '#fff4d8', 8);
  text('how far new heroes get, to make the start friendlier.', VW / 2, B.y + 59, '#fff4d8', 8);
  text('You can change it any time: SETTINGS > ONLINE > SHARE PLAY STATS', VW / 2, B.y + 78, '#e8dcc0', 7);
  for (let i = 0; i < 2; i++) popupButton({ ...zfunNoteBtn(i), primary: m.sel === i, col: i ? '#c8d0de' : '#ffe08a' }, now);
  text('Enter / click: choose  ·  Esc: OK', VW / 2, B.y + B.h + 10, '#e8e2cf', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.zfunnote = (g, m2, d) => updateZfunNote(g, m2, d);
MAIN_MENU_DRAW.zfunnote = (g, m2, t) => drawZfunNote(g, m2, t);
