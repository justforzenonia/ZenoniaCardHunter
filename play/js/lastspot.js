'use strict';
// WHERE YOU GOT OFF (2026-12-27, the user: "some reason we still get sent back home when entering adventure and not where we last got off"). The spot was
// only kept when you left by the hub button, was used up by the first ADVENTURE, and leaving from inside a cave, the tower or a dungeon threw it away; closing
// the app kept nothing. Now it is written down every LSPOT.every ms while you walk (a tiny note of its own in the browser, so no big save is needed) and
// stays until you walk somewhere else. Inside a cave or a building it is the way in. Read by main.js goHub / goAdventure and advcard.js.
const LSPOT = { every: 2000, t: 0, key: 'zch_spot' };
function spotNow(g) {
  const w = g && g.world, pr = g && g.profile; if (!w || !pr || !w.player || (g.net && g.net.role === 'guest') || (pr.firstDay && pr.firstDay.step !== 'done')) return null;
  const ok = q => (q && isFinite(q.x) && isFinite(q.y) ? { x: Math.round(q.x), y: Math.round(q.y) } : null);
  if (w.overworld && !w.interior) return ok(w.player);
  if (!g.outside || !g.outside.overworld) return null;
  return w.door ? ok({ x: w.door.x, y: w.door.y + 16 }) : ok(w.from);
}
function spotKeep(g) {
  const at = spotNow(g), pr = g && g.profile; if (!at) return; const L = pr.lastPos;
  if (L && Math.abs(L.x - at.x) + Math.abs(L.y - at.y) < 6) return;
  pr.lastPos = { ...at, at: Date.now() }; try { localStorage.setItem(LSPOT.key, JSON.stringify({ h: rankHeroId(pr), ...pr.lastPos })); } catch (e) {}
}
// the newer of the save's spot and the note's (a note of another hero does not count)
function spotLast(pr) {
  if (!pr) return null; let L = pr.lastPos || null;
  try { const N = JSON.parse(localStorage.getItem(LSPOT.key) || 'null'); if (N && N.h === rankHeroId(pr) && isFinite(N.x) && isFinite(N.y) && (!L || (N.at || 0) > (L.at || 0))) L = pr.lastPos = { x: N.x, y: N.y, at: N.at }; } catch (e) {}
  return L;
}
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const r = uw(dt), g = window.GAME;
  if (g && g.scene === 'world' && (LSPOT.t += dt) >= LSPOT.every) { LSPOT.t = 0; try { spotKeep(g); } catch (e) { LSPOT.t = -60000; console.warn('lastspot', e); } }
  return r;
}; }
