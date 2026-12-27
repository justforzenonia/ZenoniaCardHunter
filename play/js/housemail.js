'use strict';
// A MAILBOX AT HOME (2026-11-27, the user chose "a mailbox at your house": mail lived only on the hub, so rewards sent there
// were missed). A little mailbox stands beside your Hearthvale house (see below for its look); Enter beside
// it opens the Mailbox (mail.js). And while unread mail waits, a small "✉ Mail" pill sits on the HUD under the quest tracker
// (click or tap it), out in the world too.
// (2026-11-27, the user: "on the left of the house and further up along side the wall", "doesnt blend with game", then
// picked option C, "the letter logo replaces the ! icon and chikens walk by it more when you got mail", "remove the red
// thing"): the mailbox is the game's own grey notice post (object frame 681) left of the house against the white wall, its
// "!" painted out and a little letter icon in its place: grey with no mail, the post's own blue while mail waits. No flag.
// While mail waits, a few chickens (the farm's own chicken sprites, animals.js drawAnimal) wander over and peck around it;
// once the mail is read they wander off again. They are only for looks (not led, not counted).
const HMAIL = { dx: -52, dy: -15, near: 30, pill: { x: VW - 84, y: 70, w: 78, h: 14 }, col: '#ffe9a8', frame: '681', hens: 3, roam: 26, walk: 15 };
function hmailSpot() {
  const L = typeof townDoors === 'function' ? townDoors() : null; if (!L) return null;
  const d = L.find(o => o.key === 'home' && o.town == null); return d ? { x: d.x + HMAIL.dx, y: d.y + HMAIL.dy } : null;
}
const hmailWaiting = game => typeof mailCount === 'function' && game.profile ? mailCount(game) : 0;
const hmailHere = w => !!(w && w.overworld && !w.interior && !w.rift && !w.cave);
// the post with the letter icon, made once from the object atlas (lit: the post's own blues; else greys)
const HMPOST = { on: null, off: null };
function hmailPost(lit) {
  const key = lit ? 'on' : 'off'; if (HMPOST[key]) return HMPOST[key];
  const O = D.objects, f = O && O.frames[HMAIL.frame], im = O && img(O.img); if (!f || !im || !im.complete || !im.naturalWidth) return null;
  const s = document.createElement('canvas'); s.width = f[2]; s.height = f[3]; const c = s.getContext('2d');
  c.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
  try { for (let y = 3; y <= 10; y++) { const px = c.getImageData(6, y, 1, 1).data; c.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; c.fillRect(7, y, 2, 1); } } catch (e) {}
  const K = lit ? '#04467a' : '#282824', L = lit ? '#6bcff7' : '#96968c', M = lit ? '#089ed6' : '#64645e';
  c.fillStyle = K; c.fillRect(4, 5, 8, 6); c.fillStyle = L; c.fillRect(5, 6, 6, 4); c.fillStyle = M;
  for (const [x, y] of [[5, 6], [6, 7], [7, 8], [8, 8], [9, 7], [10, 6]]) c.fillRect(x, y, 1, 1);
  HMPOST[key] = { c: s, ox: f[4], oy: f[5] }; return HMPOST[key];
}
// the visiting chickens: each walks to a spot near the post, pecks a while, picks another; with no mail they walk away and go
const HHENS = { list: [], last: 0 };
function hmailHens(S, mail, now) {
  const dt = Math.min(100, now - (HHENS.last || now)); HHENS.last = now; const L = HHENS.list, R = HMAIL.roam;
  const pick = () => ({ x: S.x - R + Math.random() * (R + 8), y: S.y + 4 + Math.random() * 14 });   // (west of the post, clear of the house wall)
  if (mail && L.length < HMAIL.hens && Math.random() < dt / 1500) {
    const g = pick();
    L.push({ k: 'chicken', x: S.x - 70, y: S.y + 10 + Math.random() * 10, act: 'walk', t: 0, dir: 3, goal: g, wait: 0 });
  }
  for (const A of L) {
    A.t += dt;
    if (!mail && !A.leave) { A.leave = true; A.goal = { x: S.x - 90, y: A.y + 6 }; A.act = 'walk'; }
    if (A.act === 'eat') { if ((A.wait -= dt) <= 0) { A.goal = pick(); A.act = 'walk'; } continue; }
    const vx = A.goal.x - A.x, vy = A.goal.y - A.y, d = Math.hypot(vx, vy), st = HMAIL.walk * dt / 1000;
    if (d <= st) { A.x = A.goal.x; A.y = A.goal.y; if (A.leave) { A.gone = true; continue; } A.act = 'eat'; A.t = 0; A.wait = 1800 + Math.random() * 3200; continue; }
    A.x += vx / d * st; A.y += vy / d * st; A.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : (vy > 0 ? 2 : 0);
  }
  HHENS.list = L.filter(A => !A.gone);
}
// the post and its chickens go into the world's depth-sorted list (beside the farm animals, world.js drawAnimals), so the
// hero walks in front of or behind them like anything else; the chickens move and the prompt is drawn in drawWorld
{
  const da = drawAnimals;
  drawAnimals = (w, cam, vw, vh, items) => {
    const r = da(w, cam, vw, vh, items), G = window.GAME;
    if (!G || !hmailHere(w) || G.world !== w || !items) return r;
    const S = hmailSpot(); if (!S || S.x < cam.x - 100 || S.x > cam.x + vw + 100 || S.y < cam.y - 40 || S.y > cam.y + vh + 60) return r;
    const post = hmailPost(hmailWaiting(G) > 0);
    if (post) items.push({ y: S.y, draw: () => { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(post.c, Math.round(S.x + post.ox), Math.round(S.y + post.oy)); ctx.imageSmoothingEnabled = sm; } });
    for (const A of HHENS.list) items.push({ y: A.y, draw: () => drawAnimal(A) });
    return r;
  };
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now), G = window.GAME; cam = (world && world.cam) || cam;
    if (!G || !hmailHere(world) || G.world !== world || !cam) return r;
    const S = hmailSpot(); if (!S) return r;
    const Z = world.zoom || ZOOM, sx = (S.x - cam.x) * Z, sy = (S.y - cam.y) * Z; if (sx < -140 || sx > VW + 140 || sy < -100 || sy > VH + 100) { HHENS.list.length = 0; return r; }
    const n = hmailWaiting(G);
    hmailHens(S, n > 0, typeof now === 'number' ? now : performance.now());
    const p = world.player;
    if (p && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && !G.menu) text(n ? `Enter: Mailbox (${n})` : 'Enter: Mailbox', sx, sy - 30 * Z, HMAIL.col, 7);
    return r;
  };
}
// Enter beside it opens the Mailbox
{
  const ti = townInteract;
  townInteract = (game, w) => {
    const S = hmailSpot(), p = w && w.player;
    if (S && p && hmailHere(w) && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && typeof mailMenu === 'function') { game.openMenu(mailMenu()); return true; }
    return ti(game, w);
  };
}
// the HUD pill while unread mail waits (taken before the world reads the click, so it doesn't also swing a sword)
function hmailPillShown(game) { return !!(game && game.scene === 'world' && !game.menu && game.world && hmailWaiting(game) > 0); }
{
  const base = drawTowerPill;
  drawTowerPill = (game, now) => {
    const r = base(game, now); if (!hmailPillShown(game)) return r;
    // (under the list on the right, which can reach further down since the Weekly line joined it; in co-op that list sits lower by itself)
    HMAIL.pill.y = typeof WCHIP === 'object' && isFinite(WCHIP.low) && !(typeof tfoldDy === 'function' && tfoldDy(game)) ? Math.max(70, WCHIP.low + 8) : 70;
    hudPill(HMAIL.pill, HMAIL.col, `✉ Mail (${hmailWaiting(game)})`, '#fff4d8');
    return r;
  };
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, P = HMAIL.pill;
    if (G && hmailPillShown(G) && clicked(P.x, P.y, P.w, P.h) && typeof mailMenu === 'function') { mouse.click = false; G.openMenu(mailMenu()); return; }
    return uw(dt);
  };
}
