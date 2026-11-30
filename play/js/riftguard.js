'use strict';
// RIFT GUARD (2026-11-30, a player's report: "since the weekly reset every raid and the tower is a black screen"). It could not be
// made to happen here, so this is the safety net. A black screen is what drawScene leaves when it throws part-way through
// (main.js: it fills the screen dark first), and the game looks frozen though frame() keeps running. While you are in a raid,
// the tower, a rift or the Dark Court (w.rift), an error in the world's update or drawing is caught. After RGUARD.max frames in a
// row with an error, you are set back outside with a calm word, and the error is kept (localStorage zch_rifterr, the newest
// RGUARD.keep) so it can be read back and fixed. Anywhere else, errors go on exactly as before.
const RGUARD = { max: 3, keep: 5, bad: 0, key: 'zch_rifterr' };
function rguardNote(where, e) {
  const w = window.GAME && GAME.world, Rf = w && w.rift, pr = window.GAME && GAME.profile;
  const rec = { at: new Date().toISOString(), where, msg: String((e && e.message) || e), stack: String((e && e.stack) || '').split('\n').slice(0, 6).join(' | '),
    run: Rf ? (Rf.raid ? 'raid:' + Rf.raid + (Rf.weekly ? ':' + Rf.weekly : '') + (Rf.echo ? ':echo' : '') : Rf.tower ? 'tower:' + Rf.floor : Rf.evil ? 'court' : 'rift') : '-',
    lv: pr ? pr.lv : 0, build: window.ZCH_BUILD || 'dev', touch: typeof TOUCH !== 'undefined' && !!TOUCH.on };
  console.error('RIFT GUARD:', rec);
  try { const L = JSON.parse(localStorage.getItem(RGUARD.key) || '[]'); L.unshift(rec); localStorage.setItem(RGUARD.key, JSON.stringify(L.slice(0, RGUARD.keep))); } catch (e2) {}
}
// out of the run: the run's own way out first; if even that fails, straight back to the world outside, at your door
function rguardOut() {
  const game = window.GAME; RGUARD.bad = 0;
  try { exitRift(game); }
  catch (e) {
    rguardNote('exit', e);
    try { const out = game.outside, p = game.world.player; if (out && p) { if (!out.actors.includes(p)) out.actors.push(p); out.player = p; p.dead = false; p.state = 'free'; p.hp = Math.max(1, p.hp || 1); game.world = out; game.outside = null; sendHome(out, p); } } catch (e2) {}
  }
  try { game.menu = null; game.toast('Something went wrong in there, so you are back outside. Nothing you earned was lost.', '#ffe9a8'); game.toast('SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT sends what went wrong, so it can be fixed', '#c9c1a8'); } catch (e) {}
}
const rguardIn = () => !!(window.GAME && GAME.scene === 'world' && GAME.world && GAME.world.rift);
function rguardFail(where, e) {
  rguardNote(where, e);
  if (++RGUARD.bad >= RGUARD.max) rguardOut();
}
{
  const up = updateWorldScene;
  // (a frame counts as good only when both its update and its drawing ran without an error)
  updateWorldScene = dt => { RGUARD.upErr = false; if (!rguardIn()) return up(dt); try { return up(dt); } catch (e) { RGUARD.upErr = true; rguardFail('update', e); } };
  const dr = drawScene;
  drawScene = now => {
    if (!rguardIn()) { RGUARD.bad = 0; return dr(now); }
    try { const r = dr(now); if (!RGUARD.upErr) RGUARD.bad = 0; return r; } catch (e) { rguardFail('draw', e); }
  };
}
