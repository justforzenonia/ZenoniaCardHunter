'use strict';
// SITES: small scenes scattered through every area of the Wilds, so there is always something ahead to walk to. They are
// built from the game's own art and placed from the world seed, so the same hero finds them in the same spots. A site is
// one of three kinds: a CACHE holds a chest, a CAMP holds a pack of monsters and a leader with a chest once they fall, and
// a RUIN is only there to look at. A cache or camp comes back each real day (pr.sites[key] = the day it was done).
// Items are as in landmarks.js: [bank, frame, x, y], in tiles from the piece's top-left, at the sprite's bottom centre.
const SITES = {
  perArea: 3, tries: 6, chestAt: [5, 4], campR: 320, packs: [4, 6], leaderHp: 3, leaderScale: 1.25, respawnDist: 2600, seasonPts: 10, weights: { cache: 0.4, camp: 0.4 },
  pieces: [
    [{ name: 'Abandoned Camp', w: 10, h: 6, items: [[5, 0, 2.5, 4], [59, 0, 7.5, 5], [42, 0, 8, 2.5]] }, { name: 'Old Ruin', w: 10, h: 6, items: [[68, 2, 2, 3], [68, 1, 8, 3], [75, 0, 2, 6]] }, { name: 'Wayside Shrine', w: 10, h: 6, items: [[60, 0, 2, 5.5], [60, 0, 8, 5.5], [55, 11, 8, 2.5]] }],
    [{ name: 'Spirit Stones', w: 10, h: 6, items: [[201, 0, 2, 5.5], [201, 1, 5, 2.5], [201, 0, 8, 5.5]] }, { name: 'Forgotten Tomb', w: 10, h: 6, items: [[298, 0, 2, 3], [298, 0, 8, 3], [285, 0, 2, 6]] }, { name: 'Dead Hollow', w: 10, h: 6, items: [[248, 1, 2, 5], [60, 0, 8, 3.5], [60, 0, 8, 6]] }],
    [{ name: 'Slag Heap', w: 10, h: 6, items: [[293, 0, 2, 5.5], [293, 1, 8, 5.5], [272, 4, 5, 2.5]] }, { name: 'Bone Field', w: 10, h: 6, items: [[247, 4, 2, 3], [247, 5, 8, 3], [29, 0, 2, 6]] }, { name: 'Broken Hall', w: 10, h: 6, items: [[33, 2, 2, 3], [33, 6, 8, 3], [29, 1, 8, 6]] }],
    [{ name: 'Frost Shrine', w: 10, h: 6, items: [[264, 0, 2, 4], [264, 7, 5, 2], [264, 0, 8, 4]] }, { name: 'Snowed-in Hut', w: 10, h: 6, items: [[41, 1, 3, 3.5], [42, 1, 8, 5.5], [40, 1, 1, 6]] }, { name: 'Ice Ruin', w: 10, h: 6, items: [[265, 1, 5, 2.5], [264, 15, 2, 6], [264, 15, 8, 6]] }],
  ],
};
const SITE_PLAN = {};
// (2026-12-21, the user: "fix monster camp by safe point") travelling to a waystone dropped you beside a camp's pack (Pinewood Trail,
// Witchlight Glade). A camp is never pitched within SITES.stoneGap px of a waystone (safe points and the area 5 / area 10 stones):
// that day it is a quiet cache instead. The stones are worked out here before the sites go in, then forgotten, so their real places
// (worked out later, around the pieces) are not changed; the few tiles between the two are far inside the gap.
SITES.stoneGap = 560;
function siteStones(w) {
  const keep = [w.safePts, w.midStones], out = [];
  try { if (typeof safePoints === 'function') out.push(...safePoints(w).filter(Boolean)); if (typeof midStones === 'function') out.push(...midStones(w)); } catch (e) {}
  w.safePts = keep[0]; w.midStones = keep[1];
  return out;
}
const siteByStone = (stones, at, L) => { const x = (at[0] + L.w / 2) * T, y = (at[1] + L.h / 2) * T; return stones.some(S => Math.hypot(S.x - x, S.y - y) < SITES.stoneGap); };
const sitePieces = z => SITES.pieces[z] || (z === 4 ? SITES.pieces[2].slice(1) : null);
function planSites(w) {
  const r = seededRng(typeof wdSeed === 'function' ? wdSeed(0x517E) : (WORLD_SEED ^ 0x517E) >>> 0), out = [], stones = siteStones(w);   // (2026-12-20, wildsdaily.js: a new day's spots and kinds)
  REGIONS.forEach((R, ri) => {
    if (R.zone == null || R.zone < 0 || R.town || isGoddessTown(R)) return;
    // (the Sunscorch Desert has no pieces of its own: its rooms take the bone field and the broken hall)
    const taken = [], P = sitePieces(R.zone); if (!P) return;
    // (an area with rooms off its road, worldgen.js POCKETS: each camp, cache and ruin room gets its piece, in the middle of the room;
    // the room takes the piece's name for its banner, world.js pocketBanner)
    const M = regMap(R);
    if (M && M.pockets && M.pockets.length) {
      M.pockets.forEach((q, n) => {
        if (q.kind === 'den') return;
        const i = Math.floor(r() * P.length), L = P[i];
        const at = [R.ox + q.x0 + Math.floor((q.x1 - q.x0 + 1 - L.w) / 2), R.oy + q.y0 + Math.floor((q.y1 - q.y0 + 1 - L.h) / 2)];
        // (2026-12-20: a room's kind is picked again each day, camp, cache or ruin; its banner follows, world.js POCKET_SUB)
        if (q.kind0 === undefined) q.kind0 = q.kind;
        const kq = r(); q.kind = kq < SITES.weights.cache ? 'cache' : kq < SITES.weights.cache + SITES.weights.camp ? 'camp' : 'ruin';
        if (q.kind === 'camp' && siteByStone(stones, at, L)) q.kind = 'cache';   // (no camp beside a waystone)
        q.name = L.name; out.push({ key: `${ri}:${n}`, ri, i, at, kind: q.kind });
      });
      return;
    }
    for (let n = 0; n < SITES.perArea; n++) {
      const i = Math.floor(r() * P.length), L = P[i], q = r(); let kind = q < SITES.weights.cache ? 'cache' : q < SITES.weights.cache + SITES.weights.camp ? 'camp' : 'ruin';
      for (let t = 0; t < SITES.tries; t++) {
        const at = landmarkSpot(w, R, L, r); if (!at) break;
        const near = p => taken.some(a => Math.abs(a[0] - p[0]) < L.w + 2 && Math.abs(a[1] - p[1]) < L.h + 2); if (near(at.was || at)) continue;
        if (kind === 'camp' && siteByStone(stones, at, L)) kind = 'cache';   // (no camp beside a waystone)
        taken.push(at.was || at); out.push({ key: `${ri}:${n}`, ri, i, at, kind }); break;
      }
    }
  });
  return out;
}
function placeSites(w) {
  const pk = WORLD_SEED + ':' + (typeof wdDay === 'function' ? wdDay() : 0), plan = SITE_PLAN[pk] || (SITE_PLAN[pk] = typeof lmSearch === 'function' ? lmSearch(() => planSites(w)) : planSites(w)), pr = window.GAME && GAME.profile, today = dayNo(), done = (pr && pr.sites) || {};
  w.sites = [];
  // (2026-12-03, lag report HF5FUT: each of the ~130 pieces used to look through all ~36,000 objects of the Wilds for the ones making
  // way for it, ~150 ms in all on a PC. Now the ground of every piece is known first, each object is checked only against the pieces
  // near it (columns of SITE_BIN px), and the result is the same as placing the pieces one by one (landmarkPlace): an object that was
  // there before makes way if any piece covers it; one a piece put in makes way only for a piece placed after it; the rest keep
  // their order)
  const rects = plan.map(S => { const R = REGIONS[S.ri]; return lmRect(S.at[0], S.at[1], sitePieces(R.zone)[S.i]); });
  const bins = new Map();
  rects.forEach((r, k) => { for (let b = Math.floor(r[0] / SITE_BIN); b <= Math.floor(r[2] / SITE_BIN); b++) { if (!bins.has(b)) bins.set(b, []); bins.get(b).push(k); } });
  const goneFrom = (o, from) => { const ks = bins.get(Math.floor(o.x / SITE_BIN)); if (!ks) return false; for (const k of ks) if (k >= from && lmGone(o, rects[k])) return true; return false; };
  w.objects = w.objects.filter(o => !goneFrom(o, 0));
  const putBy = new Map();
  plan.forEach((S, k) => {
    const R = REGIONS[S.ri], L = sitePieces(R.zone)[S.i], [rx, ry] = S.at, cx = (rx + SITES.chestAt[0]) * T, cy = (ry + SITES.chestAt[1]) * T;
    const n0 = w.objects.length;
    landmarkAdd(w, R, rx, ry, L, R.zone, true);
    for (let i = n0; i < w.objects.length; i++) putBy.set(w.objects[i], k);
    if (done[S.key] === today || S.kind === 'ruin') return;
    if (S.kind === 'cache') siteChest(w, S.key, cx, cy, false);
    else w.sites.push({ key: S.key, R, x: cx, y: cy, up: false, name: L.name });
  });
  w.objects = w.objects.filter(o => !putBy.has(o) || !goneFrom(o, putBy.get(o) + 1));
  w._grid = null;
}
const SITE_BIN = 1024;
function siteChest(w, key, x, y, lit) {
  const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]); if (!o) return;
  Object.assign(o, { siteKey: key, campChest: lit }); w.objects.push(o); w._grid = null;
}
function siteDone(game, key) { const pr = game.profile; pr.sites = pr.sites || {}; pr.sites[key] = dayNo(); game.save(); }
// a chest of ours was opened (rifts.js chestOpened)
const siteChestOpened = (game, o) => { if (o.siteKey) siteDone(game, o.siteKey); };
function campSpawn(w, C) {
  const Z = ZONES[C.R.zone], pool = Z.mobs.filter(id => D.monsters[id]), sp = pool[(C.R.ox + C.R.oy * 3 + C.key.length) % pool.length], rank = areaRank(C.R), n = randi(SITES.packs[0], SITES.packs[1]);
  C.up = true;
  for (let i = 0; i <= n; i++) {
    const at = findOpen(w, C.x + rand(-44, 44), C.y + rand(-26, 26)), lead = i === n, m = makeMonster(lead ? pool[(C.key.length + 3) % pool.length] : sp, Math.min(9, rank + (lead ? 1 : 0)), at.x, at.y);
    Object.assign(m, { region: C.R.zone, area: 'site', camp: C.key, home: { x: at.x, y: at.y }, dir: randi(0, 3) });
    if (lead) { m.maxHp = m.hp = Math.round(m.maxHp * SITES.leaderHp); m.scale = (m.scale || 1) * SITES.leaderScale; m.heavy = true; m.label = 'Camp Leader'; }
    w.actors.push(m);
  }
}
// each world frame (daily.js): a camp wakes as you come near, and its chest appears when the last of it falls
function siteTick(game, w) {
  const p = w.player; if (!w.sites || !p || w.interior) return;
  for (const C of w.sites) {
    if (C.gone) continue;
    const d = Math.hypot(C.x - p.x, C.y - p.y);
    if (!C.up) { if (d < SITES.campR) campSpawn(w, C); continue; }
    if (w.actors.some(a => a.camp === C.key && !a.dead && !a.remove)) continue;
    if (d > SITES.respawnDist) { C.up = false; continue; }
    C.gone = true; siteChest(w, C.key, C.x, C.y, true); seasonGain(game, SITES.seasonPts);
    w.rings.push({ x: C.x, y: C.y, r: 40, t: 0, col: '#ffd25a' }, { x: C.x, y: C.y, r: 24, t: -120, col: '#ffffff' });
    game.toast(`${C.name} cleared! A chest is waiting`, '#ffd25a');
  }
}
