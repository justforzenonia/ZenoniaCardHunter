'use strict';
// THE INVENTORY BOOK'S SCENERY (2026-11-27, the user: "remove that glow effect behind the inventory and make the background of the
// book a beautiful scenery depending on the map environment you are in"; they chose Gemini paintings, prompts in
// tools/art/invbg/PROMPTS.md, and no floating embers). Behind the book: a painting of the area you are in, still (no drift), with a soft dark wash so the book stands out. A painting is shown once its file is listed in INVBG.have (add its
// key there when its art is in assets/invbg/<key>.jpg, then run tools/build_pack.py); until then, the plain dark study.
// (2026-11-27: all nine came from the user's Gemini paintings; Verdant Fields has a night one, shown while it is night in game.)
const INVBG = { have: ['verdant', 'verdant_night', 'twilight', 'skyreach', 'frozen', 'desert', 'town', 'home', 'cave'], keys: ['verdant', 'twilight', 'skyreach', 'frozen', 'desert'], drift: 40000, wash: 0.22, last: 'town' };
function invSceneKey(game) {
  const w = game && game.world, p = w && w.player;
  if (!w || !p || game.scene !== 'world') return 'town';
  if (w.interior) return 'home';
  if (!w.overworld) return 'cave';   // (caves, the Ruins, a rift)
  const R = typeof regionAt === 'function' ? regionAt(p.x) : null;
  if (!R || R.zone < 0 || (typeof inTown === 'function' && inTown(p.x))) return 'town';
  const k = INVBG.keys[R.zone] || INVBG.last;
  return k === 'verdant' && typeof isNight === 'function' && isNight(game.profile) ? 'verdant_night' : k;
}
function invScenery(game, now) {
  const key = invSceneKey(game); INVBG.last = key;
  const im = INVBG.have.includes(key) && img(`assets/invbg/${key}.jpg`);
  if (!im || !im.complete || !im.naturalWidth) { ctx.fillStyle = '#120c08'; ctx.fillRect(0, 0, VW, VH); return; }
  const s = Math.max(VW / im.naturalWidth, VH / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  const dx = (VW - w) / 2, dy = (VH - h) / 2;   // (still, centred: the user, 2026-11-27, "I don't want swaying")
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, dx, dy, w, h); ctx.imageSmoothingEnabled = sm;
  ctx.fillStyle = `rgba(8,5,4,${INVBG.wash})`; ctx.fillRect(0, 0, VW, VH);
}
