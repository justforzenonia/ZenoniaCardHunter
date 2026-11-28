'use strict';
// I3 (batch 5, 2026-11-27): THE SOUL ALTAR AND THE HALL OF ECHOES IN HEARTHVALE. The Raid Herald's board held raids, the weekly
// challenge, its shop, the Soul Altar and the Hall of Echoes. The Altar and the Hall now also have places of their own on the
// plaza by the fountain (worldgen.js VILLAGE.soulAltar / echoHall: the soul-wisp shrine 305:0 between two soul-flame braziers (was the golden box 100:55) south-west of the fountain, near the
// Herald, and the golden guardian statue 253:0 south-east of it). Walk up to one and Enter opens it; Esc closes it again. The
// Herald's rows for both stay as they were, so nobody loses the way in.
const ZTS = { reach: 24, tag: 90,
  spots: [
    { id: 'altar', at: () => VILLAGE.soulAltar, label: 'Soul Altar', col: '#d8c8ff', tagY: 40 },
    { id: 'hall', at: () => VILLAGE.echoHall, label: 'Hall of Echoes', col: '#9fe8ff', tagY: 100 },
  ] };
// a spot's place in the world: the middle of the ground just in front of its base
const ztsPos = S => { const A = S.at(); return { x: A[0] * T + TOWN_OX, y: (A[1] + 1) * T + 4 + TOWN_OY }; };
function ztsNear(w) {
  const p = w && w.player; if (!p || !w.overworld || w.interior || w.cave || w.rift || !VILLAGE.soulAltar) return null;
  let best = null, bd = ZTS.reach;
  for (const S of ZTS.spots) { const P = ztsPos(S), d = Math.hypot(P.x - p.x, P.y - p.y); if (d < bd) { bd = d; best = S; } }
  return best ? { S: best, d: bd } : null;
}
function ztsOpen(game, S) {
  if (S.id === 'altar' && typeof soulAltarMenu === 'function') { game.openMenu({ ...soulAltarMenu(), shrine: true }); return true; }
  if (S.id === 'hall' && typeof echoMenu === 'function') {
    const b = echoBeaten(game.profile).length;
    if (b < ECHO.min) { game.toast(echoWait(b), '#ffe9a8'); return true; }
    game.openMenu({ ...echoMenu(), shrine: true }); return true;
  }
  return false;
}
// Enter beside one opens it, unless a person with something to say stands nearer
{
  const base = townInteract;
  townInteract = (game, w) => {
    const N = ztsNear(w);
    if (N) {
      const p = w.player; let nearer = false;
      for (const a of w.actors) if (a.role && !a.away && dist(a, p) < N.d) { nearer = true; break; }
      if (!nearer && ztsOpen(game, N.S)) return true;
    }
    return base(game, w);
  };
}
// the names over them when you come close, and the Enter prompt at their foot (drawn among the world, in its own space)
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    const p = w && w.player; if (!p || !w.overworld || w.interior || !VILLAGE.soulAltar) return r;
    const N = ztsNear(w);
    for (const S of ZTS.spots) {
      const P = ztsPos(S); if (Math.hypot(P.x - p.x, P.y - p.y) > ZTS.tag) continue;
      items.push({ y: P.y + 40, draw: () => {
        worldTag([[S.label, S.col, 7.5]], P.x, P.y - S.tagY);
        if (N && N.S === S && !(window.GAME && GAME.menu)) text(`Enter: ${S.label}`, P.x, P.y + 10, '#ffe9a8', 7);
      } });
    }
    return r;
  };
}
