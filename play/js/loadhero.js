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
// (2026-12-03, the user: "some character during loading move left right before throwing bomb, i want them in idle frame 1 hand
// up then throwing down bomb", then BUILD IT. The two gathering pictures were the cast at 250 and 500 ms, which for several classes
// are different frames, half turned, so the hero rocked left and right. Now the hero holds ONE front-facing hands-up frame of
// their cast while the ball gathers, then a bowed-forward frame for the throw. LH_POSE: [hands up, throw] frame numbers in each
// class's facing-down 'cast', picked by eye for every class; a class with no cast holds its idle frame. Pictures 0 and 1 are both
// the hands-up frame (older loading screens still swap between 0 and 1), picture 2 is the throw. The cast's own effect art (the
// ice sweep, wings of light) is left off.)
const LH = { key: 'zch_ls_hero', sig: null, at: 0, every: 5000 };
const LH_POSE = { 0: [4, 1], 1: [3, 1], 2: [3, 1], 3: [3, 1], 4: [3, 1], 5: [3, 1], 6: [11, 7], 7: [5, 9], 8: [5, 1], 9: [1, 10], 11: [3, 1], 12: [3, 0], 13: [1, 0], def: [3, 1] };
function lhPoses(pr) {
  const B = playerBanks(pr.cls || 0, pr.look || null, null), seq = B.anims.cast && B.anims.cast[2];
  const pair = LH_POSE[pr.cls || 0] || LH_POSE.def;
  if (!seq || seq.length <= Math.max(...pair)) return [['idle', 1], ['idle', 1], ['idle', 1]];
  const at = i => { let t = 0; for (let j = 0; j < i; j++) t += seq[j][1]; return t + seq[i][1] / 2; };
  return [['cast', at(pair[0])], ['cast', at(pair[0])], ['cast', at(pair[1])]];
}
// LIST2 item 10 (2026-11-28): one set of pictures per save slot (slot 1 keeps 'zch_ls_hero', slot 2 'zch_ls_hero_s2', core.js
// saveSlotTag), so playing slot 2 no longer puts its hero on slot 1's loading screen
LH.key = saveSlotTag(LH.key);
function lhCapture(pr) {
  // (NATIVE RESOLUTION 2026-11-28: the canvas may now be 3x and more; each hero is still drawn at most 2x, O px, as before, so
  // the saved pictures stay crisp and take no more room in the browser's storage than they did)
  const S = cv.width / VW, W = 80, D = Math.round(W * S), O = Math.min(D, W * 2), keep = ctx.getImageData(0, 0, D, D), out = [];
  const pb = playerBanks;
  playerBanks = (...a) => { const B = pb(...a); return B && B.fx ? { ...B, fx: null } : B; };   // (no cast effect art; put back below)
  try {
    for (const [anim, t] of lhPoses(pr)) {
      ctx.save(); ctx.setTransform(O / W, 0, 0, O / W, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, W); drawPlayerPreview(pr.cls || 0, pr.look || null, null, anim, 2, W / 2, 64, 2, t, true); ctx.restore();
      const c = document.createElement('canvas'); c.width = c.height = O; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, O, O, 0, 0, O, O);
      const px = g.getImageData(0, 0, O, O).data; let n = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 40) n++;
      if (n < 40) return null;   // (the hero's art isn't ready yet: try again later)
      out.push(c.toDataURL('image/png'));
    }
  } finally { playerBanks = pb; ctx.putImageData(keep, 0, 0); }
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
