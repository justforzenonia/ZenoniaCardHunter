'use strict';
// STATS MEMO (2026-11-27, improvement list B12). profileStats(pr) (defs.js, then wrapped by deckplus, ascension, foodcards and heart)
// was worked out again by every menu panel that shows a number (inventory.js, charsheet.js, deckcircuit.js, pvp.js), several
// times a frame. Loaded after all of those, it keeps one answer per hero for the DRAWING part of a frame only: from the frame's
// clean start (frameReset, just before drawScene) until the frame's clocks run (playTick, after the menus are drawn). Each
// frame's drawing starts empty, and the game's updates (where gear, levels and cards change) always get a fresh answer,
// so a change shows on the very next drawing. A call with extra arguments is never memoised.
const PSMEMO = { on: false, map: new Map() };
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    if (!PSMEMO.on || !pr || typeof pr !== 'object' || rest.length) return base(pr, ...rest);
    let st = PSMEMO.map.get(pr);
    if (st === undefined) { st = base(pr); PSMEMO.map.set(pr, st); }
    return st;
  };
}
// a hero made from the stats keeps their passives and spell lists as its own, so making one never takes the shared answer
// (two made in one drawing would otherwise share those lists)
{
  const mk = makePlayerActor;
  makePlayerActor = (...a) => { const was = PSMEMO.on; PSMEMO.on = false; try { return mk(...a); } finally { PSMEMO.on = was; } };
}
// the drawing part of a frame: on at frameReset (main.js frame, before drawScene), off at playTick (after the menus) and at
// the start of every frame, so a frame that stopped on an error mid-drawing never carries its answers into the next update
{
  const fr = frameReset;
  frameReset = (...a) => { PSMEMO.map.clear(); PSMEMO.on = true; return fr(...a); };
  const pt = playTick;
  playTick = (...a) => { PSMEMO.on = false; PSMEMO.map.clear(); return pt(...a); };
  const fm = frame;
  frame = now => { PSMEMO.on = false; PSMEMO.map.clear(); return fm(now); };
}
