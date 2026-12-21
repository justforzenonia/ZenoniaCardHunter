'use strict';
// A NEW DAY IN THE WILDS (2026-12-20, the user: "lets add more randomness in the wilds", chose all four of: daily area moods,
// daily monster mix, moving sites and herbs, small random finds; the map layout itself stays the same for each hero).
// The land is built once per save (worldgen.js WORLD_SEED). What stands on it now changes with each real (local) day, worked out
// from the seed and the date, so the same hero sees the same Wilds all day and a new mix the next:
//   MOODS     each area's mood (Elite Grounds, Swarming, Treasure Trove, Quiet Glade or plain: worldgen.js AREA_VARIANTS, with
//             their own weights) is picked again; goddess havens, towns and the Sun Temple stay plain, as before
//   MONSTERS  each area's favourite species (world.js spawnMonster) changes, and some areas get VISITORS for the day: a species
//             from the zone next door that makes up a little of what turns up there (at the area's own strength)
//   SITES     caches, camps and ruins (sites.js planSites) and herb and ore spots (nodes.js nodesFor) take a new day's stream:
//             new spots and new kinds each day (wdSeed below)
// Loaded right after world.js (it needs REGIONS and runs before the world is made). The small random finds: wildfinds.js.
// Online co-op: a guest plays in the host's world with the host's seed, so on the same date both see the same moods.
const WDAILY = { visitChance: 0.35, visitShare: 0.12 };
const wdDay = (t = Date.now()) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };   // (local days since 1970, as daily.js dayNo)
// a stream's seed for today: the world seed, the day and the caller's own tag
const wdSeed = tag => (WORLD_SEED ^ Math.imul(wdDay() + 1, 0x9E3779B1) ^ Math.imul(tag >>> 0 || 1, 0x85EBCA6B)) >>> 0;
const wdMoody = R => R && R.zone != null && R.zone >= 0 && !R.town && R.map !== 'z3m' && !(typeof isGoddessTown === 'function' && isGoddessTown(R));
let WD_STATE = null;
// roll today's moods, favourites and visitors (once a day; again when the date changes)
function wdRoll() {
  const day = wdDay(); if (WD_STATE && WD_STATE.day === day) return WD_STATE;
  const S = WD_STATE = { day, info: new Map() }, tot = AREA_VARIANTS.reduce((t, a) => t + a.w, 0);
  REGIONS.forEach((R, ri) => {
    if (R.variant0 === undefined) R.variant0 = R.variant;
    if (!wdMoody(R)) return;
    const r = seededRng(wdSeed(0x40D0 + ri * 131));
    let v = AREA_VARIANTS[0], k = r() * tot; for (const a of AREA_VARIANTS) { k -= a.w; if (k <= 0) { v = a; break; } }
    R.variant = v.id;
    const I = { shift: Math.floor(r() * 64), vis: null };
    if (r() < WDAILY.visitChance) {
      const near = [R.zone - 1, R.zone + 1].filter(z => ZONES[z]), z = near[Math.floor(r() * near.length)];
      const pool = z == null ? [] : [...ZONES[z].mobs, ...(ZONES[z].mobs2 || [])].filter(id => D.monsters[id]);
      if (pool.length) I.vis = { sp: pool[Math.floor(r() * pool.length)], zone: z };
    }
    S.info.set(R, I);
  });
  return S;
}
const wdInfo = R => (WD_STATE || wdRoll()).info.get(R) || null;
const wdFavShift = R => { const I = wdInfo(R); return I ? I.shift : 0; };
const wdVisitor = R => { const I = wdInfo(R); return I && I.vis; };
try { wdRoll(); } catch (e) { console.warn('wildsdaily', e); }
// each time the world is made (a new game day may have begun since the last time)
{ const base = makeOverworld; makeOverworld = function (...a) { try { wdRoll(); } catch (e) { console.warn('wildsdaily', e); } return base.apply(this, a); }; }
