'use strict';
// TIMED EVENTS (2026-11-30, the user approved the list: "BUILD IT"). The same for every player, worked out from the local date
// alone (no server, works offline; online co-op plays in the host's game, so the host's events count there).
//   WEEKEND   one each weekend, Friday 6 pm to Sunday midnight (local time), in turn by the week:
//             x2 Drops Weekend, Summon Festival, Boss Rush, Black Hole Surge (GEV_WEEKEND, from the Friday of 2 Jan 2026)
//   DAILY     one or two a day, picked from the date (GEV_DAILY); the same event never runs two days in a row. Golden Hour
//             is one real hour between 6 pm and 10 pm, picked from the date; the others run from midnight to midnight.
// Every event changes the game by wrapping the function that does the thing (nothing else is edited), with the numbers in
// GEV_NUM. While one is on, a calm toast says so (on entering the world, or when it starts) and one short line sits under the
// clock (drawZoneEventHud). window.GEV is read by the title's event banner (eventbanner.js evbGevEvents).
// Nothing new is saved except pr.gevDerby (the day of the last Fishing Derby prize).

const GEV_NUM = {
  drops: 2, festival: 1, bossSpawn: 2, bossGold: 1.5, holes: 2, holeCards: 1,
  exp: 2, gold: 2, golden: [18, 22], shiny: 3, shinyBase: 0.05, fishRare: 2, derbyGold: 2000, derbyFrom: 2,
  crop: 2, eliteGear: 1, eliteSoulsMin: 3, runner: 4, protect: 0, chestRolls: 1, migrate: 1 / 6,
  twoChance: 0.4
};
const GEV_WEEKEND = ['drops2', 'festival', 'bossrush', 'holes'];
const GEV_DAILY = ['exp2', 'golden', 'shiny', 'derby', 'harvest', 'elite', 'runner', 'fusion', 'chest', 'migrate'];
// local calendar days: Date.UTC of the local date, so a day number is the same in every time zone
const gevDay = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const gevDayStart = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); };
const GEV_EPOCH = Math.round(Date.UTC(2026, 0, 1) / 864e5), GEV_FRI0 = GEV_EPOCH + 1;
function gevRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
// the daily picks, one day after the other from 1 Jan 2026 (each day leaves out the day before's), kept as they are worked out
const GEV_DAYS = new Map();
function gevPick(n, prev) {
  const r = gevRng(Math.imul(n, 2654435761) ^ 0x5eed), want = r() < GEV_NUM.twoChance ? 2 : 1;
  const pool = GEV_DAILY.filter(id => !prev.includes(id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { ids: pool.slice(0, want), hour: GEV_NUM.golden[0] + Math.floor(r() * (GEV_NUM.golden[1] - GEV_NUM.golden[0])) };
}
function gevDaily(n) {
  if (GEV_DAYS.has(n)) return GEV_DAYS.get(n);
  if (n <= GEV_EPOCH) { const p = gevPick(n, []); GEV_DAYS.set(n, p); return p; }
  let k = n - 1; while (k > GEV_EPOCH && !GEV_DAYS.has(k)) k--;
  if (!GEV_DAYS.has(k)) GEV_DAYS.set(k, gevPick(k, []));
  for (let d = k + 1; d <= n; d++) GEV_DAYS.set(d, gevPick(d, GEV_DAYS.get(d - 1).ids));
  return GEV_DAYS.get(n);
}
// the weekend whose Friday is day f: which event, and its window (Friday 6 pm to Monday 00:00)
const gevWeekendId = f => GEV_WEEKEND[(((Math.floor((f - GEV_FRI0) / 7)) % 4) + 4) % 4];
function gevWeekendOf(t) {
  const n = gevDay(t), dow = new Date(t).getDay(), back = (dow + 2) % 7;
  if (back <= 2) { const f = n - back, start = gevDayStart(f) + 18 * 36e5, end = gevDayStart(f + 3); if (t >= start && t < end) return { f, start, end, on: true }; }
  const f = n + ((5 - dow + 7) % 7);
  return { f, start: gevDayStart(f) + 18 * 36e5, end: gevDayStart(f + 3), on: false };
}
// ---------------------------------------------------------------- what each event is, in words and numbers
const gevPct = x => `${Math.round(x * 1000) / 10}%`;
const gevG = n => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} G`;
const gevHour = ms => { const d = new Date(ms), h = d.getHours(); return h === 0 && d.getMinutes() === 0 ? 'midnight' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; };
function gevB4() {
  const R = GACHA_RATES, top = R.slice(GACHA_FLOOR.tier).reduce((s, x) => s + x, 0), p = t => R[t] / top;
  return `Bonus card: B ${gevPct(p(4))} · A ${gevPct(p(5))} · S ${gevPct(p(6))} · SS or better ${gevPct(1 - p(4) - p(5) - p(6))}`;
}
const GEV_INFO = {
  drops2: { name: '×2 Drops Weekend', col: '#ffd23f', hud: 'Drops ×2', line: 'Cards and gear drop twice as often', toast: '×2 Drops Weekend: cards & gear ×2 until Sunday midnight',
    does: () => ['Every monster you beat rolls a second time for its card and its gear, at the usual chance.', 'It stacks with night (loot ×1.6) and the Monster of the Day (its card ×4 this weekend).'],
    get: () => { const nd = DROP_MUL; return [`Card from a rank F monster: ${gevPct(CARD_DROP(0) * nd)} → ${gevPct(CARD_DROP(0) * nd * 2)}`, `Card from a rank C monster: ${gevPct(CARD_DROP(3) * nd)} → ${gevPct(CARD_DROP(3) * nd * 2)}`, `Gear from a monster: ${gevPct(GEAR_DROP * nd)} → ${gevPct(GEAR_DROP * nd * 2)}`]; } },
  festival: { name: 'Summon Festival', col: '#ff9ad8', hud: 'Summon Festival', line: 'Every ×10 summon: one extra B+ card', toast: 'Summon Festival: a bonus B+ card in every ×10 until Sunday midnight',
    does: () => ['Every ×10 summon (and every ten cards of a ×100) gives one extra card of rank B or better.', 'It comes on top of the usual B-or-better card in every ten.'],
    get: () => ['×10 summon: 11 cards, at least 2 of rank B or better', gevB4()] },
  bossrush: { name: 'Boss Rush', col: '#ffb84a', hud: 'Boss Rush', line: 'Mini bosses and Guardians return twice as fast', toast: 'Boss Rush: bosses return twice as fast until Sunday midnight',
    does: () => ['A beaten mini boss or Guardian comes back in half the usual time.', 'Mini bosses and Guardians drop 50% more gold.'],
    get: () => [`Mini boss back in: ${MINI_RESPAWN[0] / 1000}-${MINI_RESPAWN[1] / 1000} s → ${MINI_RESPAWN[0] / 2000}-${MINI_RESPAWN[1] / 2000} s`, `Guardian back in: ${GUARDIAN_RESPAWN / 60000} min → ${GUARDIAN_RESPAWN / 120000} min`, 'Their gold: +50%'] },
  holes: { name: 'Black Hole Surge', col: '#c890ff', hud: 'Black holes ×2', line: 'Black holes open twice as often', toast: 'Black Hole Surge: black holes ×2 until Sunday midnight',
    does: () => ['A closed black hole counts down to opening twice as fast (four times as fast at night).', 'Every black hole boss drops one extra card, a rank above the hole.'],
    get: () => [`Time between black holes: ${CAVE.gapMin / 1000}-${CAVE.gapMax / 1000} s → ${CAVE.gapMin / 2000}-${CAVE.gapMax / 2000} s`, 'Black hole hoard: +1 card'] },
  exp2: { name: 'Double EXP Day', col: '#8fffd0', hud: 'EXP ×2', line: 'Monsters give twice the EXP', toast: 'Double EXP Day: monster EXP ×2 until midnight',
    does: () => ['Every monster you beat gives twice the EXP (mini bosses, elites and giants too).', 'It stacks with rested EXP.'],
    get: () => [`Rank F monster: ${killExp(0)} → ${killExp(0) * 2} EXP`, `Rank C monster: ${killExp(3)} → ${killExp(3) * 2} EXP`] },
  golden: { name: 'Golden Hour', col: '#ffd23f', hud: 'Gold ×2', line: null, toast: null,
    does: () => ['For one hour this evening (picked from the date), gold is doubled.', 'Gold from monsters, chests, gold heaps, miners\' caches and black hole bosses; it stacks with night (×1.3).'],
    get: () => ['Gold: ×2 for one hour'] },
  shiny: { name: 'Shiny Surge', col: '#ffe98a', hud: 'Shiny ×3', line: 'Shiny monsters three times as often', toast: 'Shiny Surge: shiny monsters ×3 until midnight',
    does: () => ['Shiny monsters (gold, sturdier, always drop their card, triple gold) turn up three times as often.'],
    get: () => [`Shiny chance: ${gevPct(GEV_NUM.shinyBase)} → ${gevPct(GEV_NUM.shinyBase * GEV_NUM.shiny)} of monsters`] },
  derby: { name: 'Fishing Derby', col: '#6ac8ff', hud: 'Fishing Derby', line: 'Rare fish bite twice as often', toast: 'Fishing Derby: rare fish ×2 until midnight',
    does: () => ['Rare, Epic and Legendary fish bite twice as often at every fishing spot.', 'Your first catch of the day that is Rare or better wins the angler\'s Derby prize.'],
    get: () => { const C = FISH_RAR.chance, all = C.reduce((s, x) => s + x, 0), hi = C.slice(2).reduce((s, x) => s + x, 0) / all; return [`Rare or better: ${gevPct(hi)} → ${gevPct(Math.min(0.9, hi * GEV_NUM.fishRare))} of bites`, `Derby prize (once a day): a rank B-or-better card and ${gevG(GEV_NUM.derbyGold)}`]; } },
  harvest: { name: 'Harvest Moon', col: '#ffcf7a', hud: 'Crops ×2', line: 'Crops grow twice as fast', toast: 'Harvest Moon: crops grow ×2 until midnight',
    does: () => ['Crops on every farm grow twice as fast all day, on wet soil and dry.'],
    get: () => ['Crop growth: ×2 (with fertilizer and rain too)'] },
  elite: { name: 'Elite Hunt', col: '#ff8a6a', hud: 'Elite Hunt', line: 'Elites drop Souls and gear', toast: 'Elite Hunt: elites drop Souls & gear until midnight',
    does: () => ['Every elite you beat (Swift, Vampiric, Armored or Volatile) also drops Souls and always a piece of gear.'],
    get: () => [`Souls: rank E ${gevSouls(1)} · C ${gevSouls(3)} · B ${gevSouls(4)} · A ${gevSouls(5)} · S ${gevSouls(6)}`, 'Gear: one piece, always'] },
  runner: { name: 'Treasure Runner Rush', col: '#ffd23f', hud: 'Runner Rush', line: 'Treasure Runners four times as often', toast: 'Treasure Runner Rush: runners ×4 until midnight',
    does: () => ['Of the Wilds\' zone events, the Treasure Runner comes four times as often.'],
    get: () => { const all = EVENT_KINDS.reduce((s, k) => s + k[0], 0), K = EVENT_KINDS.find(k => k[1] === 'runner'), w = K ? K[0] : 1; return [`Treasure Runner: ${gevPct(w / all)} → ${gevPct(w * GEV_NUM.runner / (all + w * (GEV_NUM.runner - 1)))} of zone events`]; } },
  fusion: { name: 'Fusion Fair', col: '#9fd8ff', hud: 'Fusion Fair', line: 'Merge protection is free', toast: 'Fusion Fair: free merge protection until midnight',
    does: () => ['Protecting a merge at the Fusion Fountain costs no gold today: if it fails, your cards are kept.'],
    get: () => [`Protection: ${GEV_PROT[0]}-${gevG(GEV_PROT[GEV_PROT.length - 1])} → free`] },
  chest: { name: 'Lucky Chest Day', col: '#ffd27a', hud: 'Lucky chests', line: 'Every Wilds chest holds one more find', toast: 'Lucky Chest Day: chests +1 find until midnight',
    does: () => ['Every chest you open in the Wilds holds one more find: a card, gear, goods or a potion.'],
    get: () => ['Each chest: a card, gear and goods, and one more (card 35%, gear 20%, goods 20%, potion 25%)'] },
  migrate: { name: 'Monster Migration', col: '#b8e07a', hud: 'Migration', line: 'Monsters wander in from next door', toast: 'Monster Migration: visitors from next door until midnight',
    does: () => ['About 1 in 6 monsters in each zone has wandered in from a neighbouring zone, as strong as this zone\'s own.', 'They drop their own cards, so far-off cards can be found closer to home.'],
    get: () => ['Migrants: about 1 in 6 of the Wilds\' monsters'] },
};
const gevSouls = t => Math.max(GEV_NUM.eliteSoulsMin, SOUL.per[Math.min(9, t)]);
const GEV_PROT = PROTECT_COST.slice();
function gevEvent(id, kind, start, end, t) {
  const I = GEV_INFO[id], golden = id === 'golden';
  const line = golden ? `Gold ×2 from ${gevHour(start)} to ${gevHour(end)}` : I.line, toast = golden ? `Golden Hour: gold ×2 until ${gevHour(end)}` : I.toast;
  return { id, kind, title: I.name.toUpperCase(), name: I.name, line, hud: I.hud, toast: `✦ ${toast}`, start, end, on: start <= t && t < end, does: I.does(), get: I.get(), col: I.col };
}
// ---------------------------------------------------------------- the API (window.GEV)
const GEV_MEMO = { at: -1, on: null };
function gevOnSet(t) {
  const s = Math.floor(t / 1000); if (GEV_MEMO.at === s) return GEV_MEMO.on;
  const on = new Set(), W = gevWeekendOf(t);
  if (W.on) on.add(gevWeekendId(W.f));
  const n = gevDay(t), D = gevDaily(n);
  for (const id of D.ids) {
    if (id !== 'golden') { on.add(id); continue; }
    const a = gevDayStart(n) + D.hour * 36e5; if (t >= a && t < a + 36e5) on.add(id);
  }
  GEV_MEMO.at = s; GEV_MEMO.on = on;
  return on;
}
const GEV = window.GEV = {
  now: () => Date.now(),
  // events on now, the next weekend event when none is on, and a Golden Hour still to come today
  list(t = GEV.now()) {
    const out = [], W = gevWeekendOf(t);
    out.push(gevEvent(gevWeekendId(W.f), 'weekend', W.start, W.end, t));
    const n = gevDay(t), D = gevDaily(n), a = gevDayStart(n), b = gevDayStart(n + 1);
    for (const id of D.ids) {
      if (id === 'golden') { const s = a + D.hour * 36e5; if (t < s + 36e5) out.push(gevEvent(id, 'daily', s, s + 36e5, t)); }
      else out.push(gevEvent(id, 'daily', a, b, t));
    }
    return out;
  },
  active(id, t = GEV.now()) { return gevOnSet(t).has(id); },
  mul(name, t = GEV.now()) {
    const on = gevOnSet(t), N = GEV_NUM;
    switch (name) {
      case 'drop': return on.has('drops2') ? N.drops : 1;
      case 'summonBonus': return on.has('festival') ? N.festival : 0;
      case 'bossSpawn': return on.has('bossrush') ? N.bossSpawn : 1;
      case 'bossGold': return on.has('bossrush') ? N.bossGold : 1;
      case 'holes': return on.has('holes') ? N.holes : 1;
      case 'holeCards': return on.has('holes') ? N.holeCards : 0;
      case 'exp': return on.has('exp2') ? N.exp : 1;
      case 'gold': return on.has('golden') ? N.gold : 1;
      case 'shiny': return on.has('shiny') ? N.shiny : 1;
      case 'fishRare': return on.has('derby') ? N.fishRare : 1;
      case 'crop': return on.has('harvest') ? N.crop : 1;
      case 'eliteSouls': return on.has('elite') ? 1 : 0;
      case 'runner': return on.has('runner') ? N.runner : 1;
      case 'fusionCost': case 'protectCost': return on.has('fusion') ? N.protect : 1;
      case 'chestRolls': return on.has('chest') ? N.chestRolls : 0;
      case 'migrate': return on.has('migrate') ? N.migrate : 0;
      default: return 1;
    }
  },
  // for checks: the weekend event of the weekend with this Friday, and a day's daily picks
  weekendOf: t => { const W = gevWeekendOf(t); return { id: gevWeekendId(W.f), start: W.start, end: W.end, on: W.on }; },
  dayOf: t => { const n = gevDay(t), D = gevDaily(n); return { ids: D.ids.slice(), goldenHour: D.ids.includes('golden') ? D.hour : null }; },
};
// ---------------------------------------------------------------- the hooks
const GEV_K = { kill: 0 };
const gevWildKill = (game, w, m) => !!(m && m.kind === 'monster' && !m.ally && !m.dummy && game && game.scene === 'world' && w && !w.dojoRoom && !w.peaceful);
// x2 DROPS (world.js onMonsterKill's card and gear rolls, rolled once more at the same chance; the Monster of the Day's card
// twice more, so its x2 stays a x2 on top) and ELITE HUNT (foeelite.js elites: Souls and a piece of gear)
function gevKill(game, w, m) {
  if (!gevWildKill(game, w, m)) return;
  const pr = game.profile;
  const k = GEV.mul('drop');
  if (k > 1) {
    const nd = nightMul(NIGHT.drops) * (isBossKill(m) ? 1 : DROP_MUL) * (typeof netPartyLoot === 'function' ? netPartyLoot() : 1);
    const motd = typeof mbookFeatured === 'function' && m.sp === mbookFeatured(pr) ? 2 : 1;
    if (!m.mimic) for (let i = 0; i < (k - 1) * motd; i++) if (Math.random() < CARD_DROP(m.tier || 0) * nd) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
    for (let i = 0; i < k - 1; i++) if (Math.random() < GEAR_DROP * nd) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier || 0), pr.cls), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) });
  }
  if (m.elite && GEV.mul('eliteSouls')) {
    const s = gevSouls(m.tier || 0);
    pr.souls = (pr.souls || 0) + s; floatText(w, m.x, m.y - 52, `+${s} Souls`, '#7ad8b0', 7);
    for (let i = 0; i < GEV_NUM.eliteGear; i++) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier || 0), pr.cls), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4), elite: true });
  }
}
{
  const base = onMonsterKill;
  onMonsterKill = (game, w, m, ...a) => {
    GEV_K.kill++; let r;
    try { r = base(game, w, m, ...a); } finally { GEV_K.kill--; }
    try { gevKill(game, w, m); } catch (e) { console.warn('gameevents kill', e); }
    return r;
  };
}
// DOUBLE EXP: EXP given while a monster kill is being paid out (its own EXP, a mini boss's, an elite's, a giant's) is doubled
// before rested EXP (sessionrecap.js) adds its share on top
{
  const ge = game.gainExp;
  game.gainExp = function (n, ...a) { if (GEV_K.kill > 0 && n > 0) n = Math.round(n * GEV.mul('exp')); return ge.call(this, n, ...a); };
}
// GOLDEN HOUR (all monster gold) and BOSS RUSH (+50% from mini bosses and Guardians): world.js gainGold
{
  const base = gainGold;
  gainGold = (game, w, m, mul = 1) => base(game, w, m, mul * GEV.mul('gold') * (m && (m.miniBoss || m.guardian != null) ? GEV.mul('bossGold') : 1));
}
// GOLDEN HOUR on gold heaps (props.js takeHoard) and on chests that pay gold (a cave's miner's cache, cavetreasure.js), and
// LUCKY CHEST DAY: a chest opened in the Wilds rolls props.js propDrop once more (a card, gear, goods or a potion)
{
  const pay = (pr, g0) => { const k = GEV.mul('gold'), d = (pr.gold || 0) - g0; if (k > 1 && d > 0) pr.gold += Math.round(d * (k - 1)); };
  const th = takeHoard;
  takeHoard = (world, o) => { const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, r = th(world, o); if (pr) pay(pr, g0); return r; };
  const oc = openChest;
  openChest = (world, o) => {
    const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, was = !!(o && o.opened), r = oc(world, o);
    if (pr && o && !was && o.opened) {
      pay(pr, g0);
      const R = world.overworld && !world.interior && typeof regionAt === 'function' ? regionAt(o.x) : null, n = GEV.mul('chestRolls');
      if (n > 0 && R && R.zone >= 0 && !o.mimic) { for (let i = 0; i < n; i++) propDrop(world, o.x, o.bottom + 14, false); world.rings.push({ x: o.x, y: o.bottom - 6, r: 30, t: -120, col: GEV_INFO.chest.col }); }
    }
    return r;
  };
}
// SHINY SURGE: events.js rollVariant makes 1 in 20 shiny; first a chance that brings the total to 3 in 20
{
  const base = rollVariant;
  rollVariant = m => {
    const k = GEV.mul('shiny'), s = GEV_NUM.shinyBase;
    if (k > 1 && m && !m.shiny && Math.random() < (s * k - s) / (1 - s)) { m.shiny = true; m.maxHp = m.hp = Math.round(m.maxHp * 1.5); return; }
    return base(m);
  };
}
// TREASURE RUNNER RUSH: the runner's weight in events.js EVENT_KINDS, only while the next zone event is picked
{
  const base = updateZoneEvents;
  updateZoneEvents = (game, w, dt) => {
    const K = EVENT_KINDS.find(k => k[1] === 'runner'), k = GEV.mul('runner');
    if (!K || k === 1) return base(game, w, dt);
    const w0 = K[0]; K[0] = w0 * k;
    try { return base(game, w, dt); } finally { K[0] = w0; }
  };
}
// BLACK HOLE SURGE: a closed hole's countdown runs twice as fast (caves.js updateCaves; night's x2 still applies), and the boss's
// hoard (caves.js blackHoleLoot) holds one more card, a rank above the hole
{
  const base = updateCaves;
  updateCaves = (game, w, dt) => {
    const k = GEV.mul('holes');
    if (k > 1 && w && w.caves) for (const c of w.caves) if (!c.open && c.t > 0) c.t -= dt * nightMul(NIGHT.holes) * (k - 1);
    return base(game, w, dt);
  };
  const bl = blackHoleLoot;
  blackHoleLoot = (game, w, m, rank) => {
    const r = bl(game, w, m, rank), n = GEV.mul('holeCards');
    if (n > 0 && w && m && ZONES[w.zone]) { const mobs = ZONES[w.zone].mobs.filter(id => D.monsters[id]); for (let i = 0; i < n; i++) w.drops.push({ kind: 'card', item: rwCard(mobs, Math.min(9, rank + 1)), x: m.x + rand(-10, 10), y: m.y + 18 }); }
    return r;
  };
}
// BOSS RUSH: a beaten mini boss's (world.js updateMiniBosses, w.miniT) and Guardian's (journey.js updateJourney, G.t) wait runs
// twice as fast
{
  const um = updateMiniBosses;
  updateMiniBosses = (w, dt) => {
    const k = GEV.mul('bossSpawn');
    if (k > 1 && w && w.miniT) for (const key in w.miniT) w.miniT[key] -= dt * (k - 1);
    return um(w, dt);
  };
  const uj = updateJourney;
  updateJourney = (game, w, dt) => {
    const k = GEV.mul('bossSpawn');
    if (k > 1 && w && w.guardians) for (const G of w.guardians) if (G.at && G.t > 0 && (!G.m || G.m.remove || G.m.dead)) G.t = Math.max(0.001, G.t - dt * (k - 1));
    return uj(game, w, dt);
  };
}
// a card of rank B or better, at the summon's own odds above B (as gacha.js does for the B-or-better promise)
function gevRareCard() {
  let c = gachaRoll(); for (let k = 0; k < 5000 && c.tier < GACHA_FLOOR.tier; k++) c = gachaRoll();
  if (c.tier < GACHA_FLOOR.tier) c.tier = GACHA_FLOOR.tier;
  return c;
}
// SUMMON FESTIVAL: after a summon that went through (coins spent), one more B-or-better card for every ten
{
  const base = summon;
  summon = function (game, m, n, ...a) {
    const pr = game.profile, c0 = pr ? pr.coins || 0 : 0, r = base.call(this, game, m, n, ...a), k = GEV.mul('summonBonus');
    if (!pr || !m || !m.results || (pr.coins || 0) >= c0 || k <= 0 || n < GACHA_FLOOR.n) return r;
    const add = [];
    for (let i = 0; i < Math.floor(n / GACHA_FLOOR.n) * k; i++) {
      const c = gevRareCard(); add.push(c);
      if (pr.cards.length < CARD_BAG_MAX) { pr.cards.push(c); if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid); m.toBag = (m.toBag || 0) + 1; }
      else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards = pr.storage.cards || []; pr.storage.cards.push(c); m.toStore = (m.toStore || 0) + 1; }
    }
    if (!add.length) return r;
    if (m.all) {
      m.all.push(...add); m.all.sort((x, y) => y.tier - x.tier || String(cardName(x)).localeCompare(String(cardName(y))));
      if (m.tally) for (const c of add) m.tally[c.tier]++;
      m.results = m.all.slice(0, 10);
    } else m.results.push(...add);
    m.gevBonus = add.length;
    const best = Math.max(...m.results.map(c => c.tier));
    if (best !== m.best) { m.best = best; m.t = 0; if (typeof pachinkoStart === 'function') pachinkoStart(m); }
    pr.pulls = (pr.pulls || 0) + add.length; pr.pullBest = Math.max(pr.pullBest == null ? -1 : pr.pullBest, m.best);
    game.toast(add.length > 1 ? `Summon Festival: +${add.length} bonus cards of rank B or better` : `Summon Festival: a bonus rank ${RANKS[add[0].tier]} card`, GEV_INFO.festival.col);
    game.save();
    return r;
  };
}
// a x10 summon with its bonus card shows eleven cards: the reveal (gacha.js REVEAL, also read by playtestfix.js for clicks)
// lays them out six to a row then, so they stay in two rows above the console
{
  const cols = REVEAL.cols;
  Object.defineProperty(REVEAL, 'cols', { configurable: true, get: () => { const m = window.GAME && GAME.menu; return m && m.type === 'gacha' && m.results && m.results.length > 10 && m.results.length <= 12 ? 6 : cols; } });
}
// FISHING DERBY: Rare, Epic and Legendary fish (townlife.js rollFish) bite twice as often (the commoner ones share what is
// left in their usual proportions), and the day's first Rare-or-better catch wins the angler's prize (catchFish; every
// fishing spot has its angler beside it: the town ponds, Hearthvale's lake, the grove and the cloud edge)
{
  const base = rollFish;
  rollFish = set => {
    const k = GEV.mul('fishRare'); if (k === 1) return base(set);
    const C = FISH_RAR.chance, all = C.reduce((s, x) => s + x, 0), hi = C.slice(GEV_NUM.derbyFrom).reduce((s, x) => s + x, 0), want = Math.min(0.9 * all, hi * k);
    const W = C.map((c, i) => c * (i >= GEV_NUM.derbyFrom ? want / hi : (all - want) / (all - hi)));
    let roll = Math.random() * all, rar = 0; for (const c of W) { if (roll < c) break; roll -= c; rar++; }
    rar = Math.min(rar, 4); const L = FISH[set].filter(f => f.rar === rar);
    return L.length ? pick(L) : base(set);
  };
  const cf = catchFish;
  catchFish = (game, m, ...a) => {
    const r = cf(game, m, ...a);
    try {
      const pr = game.profile, f = m && m.fish, today = gevDay(GEV.now());
      if (pr && f && m.st === 'done' && GEV.active('derby') && f.rar >= GEV_NUM.derbyFrom && !FISH_JUNK[f.id] && pr.gevDerby !== today) {
        pr.gevDerby = today; const c = gevRareCard();
        pr.gold = (pr.gold || 0) + GEV_NUM.derbyGold; game.pickup({ kind: 'card', item: c });
        game.toast(`Fishing Derby: the angler admires your ${f.name} (${m.size} cm). Prize: ${gevG(GEV_NUM.derbyGold)} and a rank ${RANKS[c.tier]} card`, GEV_INFO.derby.col);
        game.save();
      }
    } catch (e) { console.warn('gameevents derby', e); }
    return r;
  };
}
// HARVEST MOON: home.js plotGrown, the growth so far: the part of it that fell on a Harvest Moon day counts twice
{
  const base = plotGrown;
  plotGrown = (P, pr, now = Date.now()) => {
    const g = base(P, pr, now);
    if (!P || !P.crop || P.t == null || !(now > P.t)) return g;
    let extra = 0;
    for (let d = gevDay(P.t), last = gevDay(now), i = 0; d <= last && i < 400; d++, i++) {
      if (!gevDaily(d).ids.includes('harvest')) continue;
      const a = Math.max(P.t, gevDayStart(d)), b = Math.min(now, gevDayStart(d + 1));
      if (b > a) extra += base(P, pr, b) - base(P, pr, a);
    }
    return g + extra * (GEV_NUM.crop - 1);
  };
}
// FUSION FAIR: protection costs nothing (inventory.js PROTECT_COST is read where the merge is paid, drawn and asked about;
// it is set from GEV_PROT each time the fusion window updates, and once a second)
function gevProtSync() { const free = GEV.mul('protectCost') === 0; for (let i = 0; i < GEV_PROT.length; i++) PROTECT_COST[i] = free ? 0 : GEV_PROT[i]; }
{
  const base = updateFusion;
  // (while it is free, the window's own "−0 G" and "0 G per attempt" toasts say "free today" instead)
  const say = s => String(s).replace(' (−0 G)', ' (free today)').replace('Protection on: 0 G per attempt', 'Protection on: free today');
  updateFusion = (game, m, ...a) => {
    gevProtSync(); if (PROTECT_COST[0] !== 0) return base(game, m, ...a);
    const t0 = game.toast; game.toast = (s, ...b) => t0.call(game, say(s), ...b);
    try { return base(game, m, ...a); } finally { game.toast = t0; }
  };
  const mm = mergeMenu;
  mergeMenu = (...a) => { gevProtSync(); return mm(...a); };
  setInterval(() => { try { gevProtSync(); } catch (e) {} }, 1000);
}
// MONSTER MIGRATION: about 1 in 6 of the Wilds' routine spawns (world.js spawnMonster) is a monster of a neighbouring zone, made at
// this area's rank (and keeping this area's elite-area and shiny or giant changes); it drops its own card (m.sp)
function gevMigrate(m) {
  const zi = m.region, Z = ZONES[zi]; if (!Z) return;
  const near = [zi - 1, zi + 1].filter(z => ZONES[z] && (ZONES[z].mobs || []).length);
  if (!near.length) return;
  const N = ZONES[pick(near)], pool = N.mobs.concat(N.mobs2 || []).filter(id => D.monsters[id] && SPECIES[id] && id !== m.sp);
  if (!pool.length) return;
  const sp = pick(pool), b = makeMonster(m.sp, m.tier, m.x, m.y), n = makeMonster(sp, m.tier, m.x, m.y);
  const kh = m.maxHp / b.maxHp, ka = m.atk / b.atk, ks = (m.scale || 1) / (b.scale || 1);
  Object.assign(m, { sp, plist: n.plist, passives: n.passives, maxHp: Math.round(n.maxHp * kh), atk: n.atk * ka, spd: n.spd, h: n.h, heavy: m.heavy || n.heavy, pal: n.pal, scale: (n.scale || 1) * ks, spell: n.spell, migrant: true });
  m.hp = m.maxHp;
}
{
  const base = spawnMonster;
  spawnMonster = (w, zi, initial, Rforce) => {
    // (morecards.js has already made some spawns variants, which stay as they are: the others' chance is raised to make up for them)
    const m = base(w, zi, initial, Rforce), k = GEV.mul('migrate') / (1 - (typeof MORESPAWN === 'object' ? MORESPAWN.chance || 0 : 0));
    try { if (k > 0 && m && !m.boss && !m.miniBoss && !m.elite && SPECIES[m.sp] && !SPECIES[m.sp].variant && Math.random() < k) gevMigrate(m); } catch (e) { console.warn('gameevents migrate', e); }
    return m;
  };
}
// ---------------------------------------------------------------- in play: a toast and one line under the clock
const GEV_SEEN = new Set(), GEV_HUD = { at: 0, list: [] };
function gevHud(game, now) {
  const w = game.world, pr = game.profile; if (!w || !pr || w.interior || game.scene !== 'world') return;
  if (now - GEV_HUD.at > 1000 || now < GEV_HUD.at) { GEV_HUD.at = now; GEV_HUD.list = GEV.list().filter(e => e.on); }
  const L = GEV_HUD.list; if (!L.length) return;
  if (!game.menu) for (const e of L) { const key = `${e.id}@${e.start}`; if (!GEV_SEEN.has(key)) { GEV_SEEN.add(key); game.toast(e.toast, e.col); } }
  const T = s => (typeof tr === 'function' ? tr(s) : s);
  const line = `✦ ${L.map(e => T(e.hud)).join(' · ')}`, size = 7, wd = Math.round(textW(line, size) + 16);
  // (2026-12-03: placed in the row under the clock's banner, daynight.js HUD_TOP, after the zone event's strip)
  if (typeof hudTopOn === 'function' && hudTopOn()) { for (const e of L) hudTopPlate(`✦ ${T(e.hud)}`, '#fff2c8', e.col || '#8a5210'); return; }
  const y = (isNight(pr) ? 82 : 70) + (w.event ? 14 : 0), x = Math.round(VW / 2 - wd / 2);
  ctx.save();
  ctx.fillStyle = 'rgba(12,8,24,0.86)'; rrect(ctx, x, y - 6.5, wd, 13, 5); ctx.fill();
  ctx.strokeStyle = L[0].col; ctx.globalAlpha = 0.75; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y - 6.1, wd - 0.8, 12.2, 5); ctx.stroke();
  ctx.restore();
  text(line, VW / 2, y, '#fff2c8', size);
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => { const r = base(game, now); try { gevHud(game, now); } catch (e) { if (!gevHud.warned) { gevHud.warned = true; console.warn('gameevents hud', e); } } return r; };
  // back at the title: the next trip into the world says again what is on
  setInterval(() => { const g = window.GAME; if (g && g.scene === 'title') GEV_SEEN.clear(); }, 1000);
}
