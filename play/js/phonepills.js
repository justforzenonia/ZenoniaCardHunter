'use strict';
// NO SIDE PILLS ON PHONES (2026-11-30, the user: "remove the letters on the side, the one that says partner etc remove all of them
// from phone version already has something els better on top"). On a phone the side pills (G: Partner, X: Log, Z: Workshop,
// O: Sets, U: Tower, P: Tier/CLAIM!) are not drawn: the phone's own buttons along the top reach the same screens. Their tap areas
// go too (moved off screen while touch is on, put back when it is off), so no invisible button catches a tap. Keyboards and the
// desktop keep them as they were.
const PPILLS = { saved: new Map() };
const ppPhone = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
const ppRects = () => [typeof HERO_P === 'object' && HERO_P.pill, typeof GLOG === 'object' && GLOG.pill, typeof CRAFT === 'object' && CRAFT.pill,
  typeof SETS === 'object' && SETS.pill, typeof TOWER === 'object' && TOWER.pill, typeof SEASON === 'object' && SEASON.pill].filter(Boolean);
function ppSync() {
  const phone = ppPhone();
  for (const P of ppRects()) {
    if (phone && !PPILLS.saved.has(P)) { PPILLS.saved.set(P, P.x); P.x = -9999; }
    else if (!phone && PPILLS.saved.has(P)) { P.x = PPILLS.saved.get(P); PPILLS.saved.delete(P); }
  }
}
for (const nm of ['drawPartnerPill', 'drawLogPill', 'drawCraftPill', 'drawSetsPill', 'drawTowerPill', 'drawSeasonPill']) {
  try {
    const base = window[nm]; if (typeof base !== 'function') continue;
    const wrapped = function (...a) { ppSync(); if (ppPhone()) return; return base.apply(this, a); };
    if (nm === 'drawPartnerPill') drawPartnerPill = wrapped; else if (nm === 'drawLogPill') drawLogPill = wrapped; else if (nm === 'drawCraftPill') drawCraftPill = wrapped;
    else if (nm === 'drawSetsPill') drawSetsPill = wrapped; else if (nm === 'drawTowerPill') drawTowerPill = wrapped; else drawSeasonPill = wrapped;
  } catch (e) {}
}
{ const uw = updateWorldScene; updateWorldScene = dt => { try { ppSync(); } catch (e) {} return uw(dt); }; }
