'use strict';
// THE GUARDIANS EXPLAIN THEMSELVES (2026-12-25, the user: "when new players play the game they are confused why they can't kill the
// boss"; "just the guardians"; BUILD IT). A zone's Guardian takes no damage until the hero has its level AND its Seal Key
// (journey.js updateJourney), and the line that said so was hidden behind its own name. Now, while it is warded:
//   a sign over it lists both needs with a tick or a cross, its bars are grey with a lock, a hit says NO DAMAGE (combat.js),
//   it stands still and attacks nobody, partners leave it alone (combat.js nearestEnemy), and the first hit on each one opens a
//   short talk box that says what to do next (pr.gwTold). a.wardNeed = [zone, the hero's level, has the key] is set here each
//   frame and sent to co-op friends (net.js gw): the host's own level and key count there.
const GWS = { near: 380, col: '#d8b8ff', ok: '#8fffb0', no: '#ff9a8a', w: 74, wait: 500 };
const gwLocked = a => !!(a && a.guardian != null && a.ward);
const gwName = a => (KITS[a.kit] || {}).name || a.label || 'The Guardian';
const gwChapter = zi => CHAPTERS.findIndex(C => C.zone === zi);
// where to go for its key: the Keeper only comes out once the chapter has reached that step
function gwKeyHow(pr, zi) {
  const ci = gwChapter(zi), C = CHAPTERS[ci]; if (!C) return '';
  const S = storyState(pr), A = keeperArea(zi), deep = A ? areaName(A.R) : 'the road', keeper = `The Key Keeper holds it, in the Depths below ${deep}.`;
  if (S.ch < ci) return `${keeper} First finish ${CHAPTERS[S.ch].title}.`;
  if (S.step < 0) return `${keeper} To begin, talk to the ${C.giver.name}${C.giver.town == null ? ' in Hearthvale' : ''}.`;
  const st = C.steps[S.step];
  if (st && st.id !== 'key' && C.steps.findIndex(q => q.id === 'key') > S.step) return `${keeper} Your next step on the way: ${stepText(st, C)}.`;
  return `${keeper} Go down there and beat it.`;
}
function gwExplain(game, zi, m) {
  const pr = game.profile, need = GUARDIAN_LV[zi], C = CHAPTERS[gwChapter(zi)], lvOk = (pr.lv || 1) >= need, keyOk = storyKeyOk(pr, zi), L = [];
  if (!lvOk) L.push(`Reach level ${need}. You are level ${pr.lv || 1}: defeat monsters and finish quests to grow.`);
  if (!keyOk && C) L.push(`Find the ${C.key}. ${gwKeyHow(pr, zi)}`);
  if (!L.length) return;
  const all = [`A seal protects ${gwName(m)}, so nothing can hurt it yet. You need ${L.length > 1 ? 'two things' : 'one more thing'} first.`, ...L];
  const D = dialogMenu(`${gwName(m)} · Guardian`, all[0], null); D.pages = all.slice(1); game.openMenu(D);
}
// a hit on a warded Guardian (combat.js): the word over it, and the talk box the first time
function gwHit(world, att, def) {
  floatText(world, def.x + 30, def.y - 2, 'NO DAMAGE', '#e8d8ff', 9);
  const G = window.GAME, pr = G && G.profile; if (!pr || G.world !== world || att !== world.player || (pr.gwTold && pr.gwTold[def.guardian])) return;
  (pr.gwTold = pr.gwTold || {})[def.guardian] = 1; G.gwAsk = { m: def, t: GWS.wait };
}
{
  const base = updateJourney;
  updateJourney = (game, w, dt) => {
    const r = base(game, w, dt), pr = game.profile;
    for (const G of w.guardians || []) { const m = G.m; if (m) m.wardNeed = gwLocked(m) && !m.dead ? [G.zi, pr.lv || 1, storyKeyOk(pr, G.zi) ? 1 : 0] : null; }
    const Q = game.gwAsk;
    if (Q && (Q.t -= dt) <= 0) { game.gwAsk = null; if (gwLocked(Q.m) && !Q.m.dead) {
      // (a menu would stop the game for a friend too: in co-op the same words come as messages)
      if (netGuestList(game).length) { const C = CHAPTERS[gwChapter(Q.m.guardian)]; game.toast(`${gwName(Q.m)} can't be hurt yet: reach level ${GUARDIAN_LV[Q.m.guardian]}${C ? ` and find the ${C.key}` : ''}`, GWS.col); }
      else if (!game.menu) gwExplain(game, Q.m.guardian, Q.m); else game.gwAsk = { m: Q.m, t: GWS.wait };
    } }
    return r;
  };
}
// calm until it can be fought
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => { if (!gwLocked(m)) return ai(world, m, dt); m.windup = null; m.chasing = false; m.vx = m.vy = 0; if (m.state === 'free') setAnim(m, 'idle', true); };
  // (the GUARD CRUSHER runs on its own clock in updateActor, guard.js: it must not wind up either)
  const gc = guardCrushTick;
  guardCrushTick = (world, a, dt) => { if (!gwLocked(a)) return gc(world, a, dt); a.crushWind = 0; a.crushT = null; };
  const kt = bossKitTick;
  bossKitTick = (world, a, dt) => { if (!gwLocked(a)) return kt(world, a, dt); a.hazards = []; if (a.fadeT > 0 || a.alpha < 1) { a.fadeT = 0; a.alpha = 1; } };
}
// ---- the sign (over the night's tint and every name near it)
function gwMark(x, y, ok) {   // a small pixel tick or cross
  ctx.fillStyle = ok ? GWS.ok : GWS.no;
  for (const [dx, dy] of ok ? [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]] : [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]]) ctx.fillRect(x + dx, y + dy, 1.4, 1.4);
}
function gwLock(x, y) {   // a grey padlock, 7 x 8
  ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x + 1, y, 5, 1); ctx.fillRect(x + 1, y, 1, 4); ctx.fillRect(x + 5, y, 1, 4); ctx.fillRect(x, y + 3, 7, 5);
  ctx.fillStyle = '#4a4656'; ctx.fillRect(x + 3, y + 5, 1, 2);
}
function gwSign(a) {
  const G = window.GAME, w = G && G.world, p = w && w.player; if (!p || Math.hypot(p.x - a.x, p.y - a.y) > GWS.near) return;
  const [zi, lv, key] = a.wardNeed, need = GUARDIAN_LV[zi], C = CHAPTERS[gwChapter(zi)], who = G.net && G.net.role === 'guest' ? 'the host is' : 'you are';
  const rows = [[lv >= need, lv >= need ? `Level ${need}` : `Level ${need} · ${who} ${lv}`]]; if (C) rows.push([!!key, `${C.key}${key ? '' : ' · not found'}`]);
  const title = `GUARDIAN · ${gwName(a)}`, W = Math.ceil(Math.max(textW(title, 7.5), ...rows.map(r => textW(r[1], 7) + 12)) + 16), H = 30 + rows.length * 11;
  let y = Math.round(a.y - (a.h || 26) * (a.scale || 1) + 4 - H); if (w.cam) y = Math.max(y, Math.round(w.cam.y + 83 / (w.zoom || ZOOM)));
  let x = Math.round(a.x - W / 2);
  // (your buff icons stand under the health bar: the sign steps below them, 2026-12-27)
  { const z = w.zoom || ZOOM, R = typeof BROW !== 'undefined' && BROW.rect; if (w.cam && R && (x - w.cam.x) * z < R.x + R.w && (x + W - w.cam.x) * z > R.x) y = Math.max(y, Math.round(w.cam.y + (R.y + R.h + 2) / z));
    if (w.cam && typeof RADAR !== 'undefined' && SET.radar !== false) { const q = RADAR.at(), r = RADAR.r + 3, X = (x - w.cam.x) * z, Y = (y - w.cam.y) * z; if (X < q.x + r && X + W * z > q.x - r && Y < q.y + r && Y + H * z > q.y - r) x = Math.round(w.cam.x + (q.x + r) / z); } }   // (and beside the round map)
  const mx = x + W / 2;
  ctx.save(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(18,12,30,0.92)'; rrect(ctx, x, y, W, H, 4); ctx.fill(); ctx.strokeStyle = 'rgba(200,160,255,0.85)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 4); ctx.stroke();
  text(title, mx, y + 8.5, '#ffd24a', 7.5);
  // its health, grey and locked
  const bw = GWS.w, bx = Math.round(mx - bw / 2 + 5), by = y + 16; ctx.fillStyle = PIXBAR.line; pxRound(bx, by, bw - 10, 8, 2); ctx.fillStyle = '#8c8a98'; pxRound(bx + 2, by + 2, bw - 14, 4, 1); ctx.fillStyle = '#b4b2c0'; ctx.fillRect(bx + 4, by + 2, bw - 18, 1);
  gwLock(bx - 10, by);
  rows.forEach(([ok, s], i) => { const ry = y + 31.5 + i * 11; gwMark(x + 8, ry - 3, ok); text(s, x + 19, ry, ok ? GWS.ok : '#ffffff', 7, 'left'); });
  ctx.restore();
}
{
  const base = drawNameplate;
  drawNameplate = function (a, y, now) {
    if (!gwLocked(a) || !a.wardNeed) return base.apply(this, arguments);
    a.plateBox = null; const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => gwSign(a));
  };
}
