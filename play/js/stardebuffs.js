'use strict';
// THE STAR LEAVES EVERY DEBUFF, AND NO HIT IS WASTED (2026-12-27, the user: "level card star acendent seems weak", then "build all 4
// and its attack also gives every debuff with a 95% chance for the to land").
//   lcHitFoe / lcSpread   shared by the Star, the Moonwatch and the Portrait (starmoon.js, puzzle.js): a hit lands where its foe IS when
//             it lands, not where it stood at the cast; hits beyond the number of foes go round again (before, five beams on one foe
//             were one hit and four misses, though lvbalance.js counts all five into the card's power).
//   starDebuffs           each falling star leaves the 6 old statuses and the 13 of debuffs.js, STARDB.chance for each one, once a
//             cast a foe. Burn and poison tick from a share of the WHOLE cast, so a new level never makes them weaker.
//   ON MONSTERS           debuffs.js was written for the hero: Dazed, Silenced and Confused only changed the controls. Here a dazed (or
//             stone) monster stands, a silenced one casts nothing, a confused one walks the wrong way.
//   THE BIG ONES          (bosses, mini bosses, Guardians, Alphas, elites, other hunters) are held a third as long, and Doom is a blow
//             worth one whole cast instead of a drop to 1 HP, or every boss would fall to a countdown.
// Never on your own hero: an invader's Star does its damage only.
const STARDB = { chance: 0.95, tick: 0.4, big: 1 / 3, doom: 1, old: ['fire', 'poison', 'ice', 'lightning', 'earth'], hold: ['freeze', 'shock', 'slow', 'soak', 'charm', 'daze', 'silence', 'confuse'] };
// (the 13 of debuffs.js, read before martialgod.js adds Spiritual Pressure: that one is OmegaKingX's own, and only wears off a hero)
STARDB.keys = Object.keys(DEBUFFS);
const dbBig = a => !!(a && (a.kind === 'player' || a.boss || a.miniBoss || a.oraidBoss || a.alphaKey || a.eliteEvt || a.elite || a.guardian != null || a.dummy));
// a hit on one foe, where it stands as it lands; a foe already down hands it to the nearest one still up
function lcHitFoe(world, a, o, d, r, opts, fx, reach = 220) {
  world.timers.push({ t: d, fn: () => {
    if (a.dead) return; let q = o;
    if (!q || q.dead || q.dying) { q = null; let bd = reach; for (const e of enemiesOf(world, a)) { const k = Math.hypot(e.x - a.x, e.y - a.y); if (!e.dead && !e.dying && k < bd) { bd = k; q = e; } } }
    if (!q) return; if (fx) fx(q); strike(world, a, q.x, q.y, r, 0, opts);
  } });
}
// n hits shared out over the foes, one after another, going round again
function lcSpread(foes, n, fn) { if (foes.length) for (let i = 0; i < n; i++) fn(foes[i % foes.length], i); }
function starDebuffs(world, att, def, whole) {
  const s = def.status = def.status || {}, big = dbBig(def), now = performance.now(), F = world.floats.length, X = world.fx.length, had = {}, dn0 = s.doom; let n = 0;
  for (const k of STARDB.hold) had[k] = dbLeft(s[k]);
  const roll = () => Math.random() < STARDB.chance;
  for (const el of STARDB.old) if (roll()) { applyStatus(def, el, whole * STARDB.tick, att); n++; }
  if (roll()) { dbAddSlow(def, DB_OLD.slow); n++; }
  for (const k of STARDB.keys) if (roll()) { if (applyDebuff(world, def, k, att) || dbHas(def, k)) n++; }
  for (const k of ['bleed', 'venom']) if (s[k]) dmgOwn(s[k], att);
  if (s.doom && dn0 !== s.doom) s.doom.star = true;   // (it runs to its end: a foe whose armour took the blow is still at full health, which would lift it at once)
  if (big) {
    for (const k of STARDB.hold) { const v = s[k]; if (!v) continue; const t = Math.max(had[k], ((DEBUFFS[k] || {}).ms || DB_OLD[k]) * STARDB.big); if (typeof v === 'number') s[k] = Math.min(v, t); else v.t = Math.min(v.t, t); }
    if (s.petrify) s.petrify.short = STARDB.big; if (s.doom && !s.doom.hit) s.doom.hit = whole * STARDB.doom;
  }
  // (one line and the star's own light instead of up to nineteen words and five bursts over one foe)
  world.floats.length = Math.min(world.floats.length, F); world.fx.length = Math.min(world.fx.length, X);
  if (n && !(def._sdbSay > now)) { def._sdbSay = now + 900; floatText(world, def.x, def.y - 50, `${n} DEBUFFS`, '#bfe4ff', 8); }
  return n;
}
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const S = opts && opts.starDb; if (!S) return dd.apply(this, arguments);
    const guard = def && def.state === 'block', r = dd.apply(this, arguments);
    // (a foe that sidesteps the blow still gets them, or the 95% would be less; a raised guard keeps them off)
    if (r !== false && !guard && def && !def.dead && def.hp > 0 && !dbOnHero(def) && !S.seen.has(def)) { S.seen.add(def); starDebuffs(world, att, def, S.whole); }
    return r;
  };
}
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const s = m.status; if (!s || m.ally || !(s.daze || s.silence || s.confuse || s.petrify)) return ai(world, m, dt);
    if (dbHas(m, 'daze') || (s.petrify && s.petrify.stuck > 0)) { if (m.windup && !dbBig(m)) m.windup = null; m.vx = m.vy = 0; if (m.state === 'free') setAnim(m, 'idle', true); return; }
    const x = m.x, y = m.y, sp = m.spell, hush = dbHas(m, 'silence') && sp; if (hush) m.spell = null;
    try { ai(world, m, dt); } finally { if (hush && m.spell === null) m.spell = sp; }
    if (dbHas(m, 'confuse') && m.state === 'free') { const dx = m.x - x, dy = m.y - y; if ((dx || dy) && Math.hypot(dx, dy) < 12) { m.x = x; m.y = y; moveBy(world, m, -dx, -dy); m.dir = dirTo(-dx, -dy); } }
  };
}
// BY A FOE'S BAR: up to four statuses keep their chips and time lines (world.js, statustimer.js). With more, or any of the newer
// ones, four icons take turns with the rest, and a number says how many more there are: a short row, whatever the Star leaves.
{
  const base = drawStatusChips, SHOW = 4;
  drawStatusChips = (a, x, top, H) => {
    const S = a.status; if (!S) return base(a, x, top, H);
    const L = STATUS_CHIPS.map(c => c[0]).concat(Object.keys(DEBUFFS)).filter(k => S[k]);
    if (L.length <= SHOW && !L.some(k => DEBUFFS[k])) return base(a, x, top, H);
    const now = performance.now(), page = L.length > SHOW ? Math.floor(now / 1100) * SHOW : 0, n = Math.min(SHOW, L.length), cy = top + Math.round((H - 7) / 2);
    for (let i = 0; i < n; i++) dbIcon(L[(page + i) % L.length], x - 8 - i * 8 - 1.25, cy - 1.5, 10, now);
    if (L.length > n) text(`+${L.length - n}`, x - 2 - n * 8, top + H / 2, '#ffffff', 7, 'right');
  };
}
