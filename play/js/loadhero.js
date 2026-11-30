'use strict';
// THE LOADING SCREEN'S HERO (2026-11-27, with the energy-ball loading screen, js/loadscreen.js). The loading screen runs before the
// game's own code and art, so it can't draw the hero itself: while you play, three small pictures of your hero are kept in the
// browser (localStorage zch_ls_hero): arms raised in two poses (the 'cast' animation, facing down, at 250 and 500 ms) and the
// throw (the first strike, 'atk1', at 360 ms, with no slash effect). They're made again whenever the class or the look changes.
// A new player, or a browser without them, gets the default hero in assets/loadhero/0-2.png.
// The pictures are drawn in the screen's top-left corner at the very start of a frame and the corner is put straight back, so
// nothing shows.
// (2026-11-30, the user: "when ki bomb is thrown only 1 character throws it other characters just turn side ways", then BUILD IT:
// the throw was each class's first strike at 360 ms, which for most classes is a half-turned swing, some with their own slash art.
// It is now the forward 'cast' pose for every class; the loading screen's bow and lunge make it the throw)
const LH = { key: 'zch_ls_hero', sig: null, at: 0, every: 5000, poses: [['cast', 250], ['cast', 500], ['cast', 900]] };
// LIST2 item 10 (2026-11-28): one set of pictures per save slot (slot 1 keeps 'zch_ls_hero', slot 2 'zch_ls_hero_s2', core.js
// saveSlotTag), so playing slot 2 no longer puts its hero on slot 1's loading screen
LH.key = saveSlotTag(LH.key);
function lhCapture(pr) {
  // (NATIVE RESOLUTION 2026-11-28: the canvas may now be 3x and more; each hero is still drawn at most 2x, O px, as before, so
  // the saved pictures stay crisp and take no more room in the browser's storage than they did)
  const S = cv.width / VW, W = 80, D = Math.round(W * S), O = Math.min(D, W * 2), keep = ctx.getImageData(0, 0, D, D), out = [];
  try {
    for (const [anim, t] of LH.poses) {
      ctx.save(); ctx.setTransform(O / W, 0, 0, O / W, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, W); drawPlayerPreview(pr.cls || 0, pr.look || null, null, anim, 2, W / 2, 64, 2, t, true); ctx.restore();
      const c = document.createElement('canvas'); c.width = c.height = O; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, O, O, 0, 0, O, O);
      const px = g.getImageData(0, 0, O, O).data; let n = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 40) n++;
      if (n < 40) return null;   // (the hero's art isn't ready yet: try again later)
      out.push(c.toDataURL('image/png'));
    }
  } finally { ctx.putImageData(keep, 0, 0); }
  return out;
}
function lhMaybe(now) {
  if (now - LH.at < LH.every) return; LH.at = now;
  const G = window.GAME, pr = G && (G.profile || G.saved); if (!pr) return;
  const sig = JSON.stringify([pr.cls || 0, pr.look || null]); if (sig === LH.sig) return;
  const pics = lhCapture(pr); if (!pics) return;
  try { localStorage.setItem(LH.key, JSON.stringify(pics)); } catch (e) {}
  LH.sig = sig;
}
{ const base = frame; frame = now => { try { lhMaybe(now); } catch (e) {} return base(now); }; }
