'use strict';
// DEBUFFS (2026-12-22, DEBUFFS_PLAN.md; the user: "every enemy NPC can give you debuffs at random ... give them a debuff some
// mild other life threatning", "being hit by the same debuff stacks the timer", icons: "B: GlitchedSpirit tiles").
//   ICONS     one sheet for every debuff (assets/ui/status_icons.png, tools/build_status_icons.py; GlitchedSpirit's animated
//             tiles, CC-BY 3.0, and tiles drawn to match). dbIcon() draws one; the list on the left (buffbar.js), the tile over
//             the hero's head (hud.js) and the chips by a monster's bar (world.js) all use it.
//   STACKING  the same debuff again adds its time to what is left, up to DBX.cap times one hit's length (burn and poison also
//             keep the stronger tick). Goes for the old ones too (combat.js applyStatus, wrapped here) and for monsters.
//   ON HIT    any monster's blow that lands on you has a small chance (DBX.chance; more from a strong one) to leave a debuff:
//             mostly the one its element gives, else a mild one; now and then (DBX.deadly) a life-threatening one, but only
//             from a strong monster (rank A and up, or an elite / mini-boss / alpha). Bosses keep their own. Never in the dojo,
//             a duel, or on the training dummy.
//   WAYS OUT  the cure potion and the full potion (inventory.js: they clear every status), resting, the Purge bond card, a
//             goddess's prayer; a dash shakes off Charmed, five dashes break Petrify.
// Every new debuff lives in a.status like the old ones (times in ms; a monster is kept as its id, never the object), so
// anything that clears a.status clears these too.
const DBX = {
  sheet: 'assets/ui/status_icons.png',
  cap: 3,                 // stacking: at most 3x one hit's length
  chance: 0.06,           // a normal monster's landed blow
  chanceStrong: 0.10,     // rank A and up, elites, mini-bosses, alphas
  deadly: 0.05,           // of the debuffs a strong monster leaves, this share is a life-threatening one
  serious: 0.3,           // of the rest (when the element gives none), this share is a serious one
  elemental: 0.7,         // how often the monster's element picks the debuff (when it has one)
  frame: 150, frameDrawn: 600,   // ms per frame: GlitchedSpirit's tiles, the two-frame drawn ones
};
// key: [sheet row, frames, drawn here (slower frames)]
const DB_ICON = { burn: [0, 8], poison: [1, 8], freeze: [2, 8], shock: [3, 8], exhaust: [4, 2, 1], slow: [5, 2, 1], crack: [6, 2, 1],
  taunt: [7, 2, 1], mcurse: [8, 2, 1], soak: [9, 6], charm: [10, 8], blind: [11, 2, 1], weak: [12, 2, 1], daze: [13, 5],
  silence: [14, 2, 1], bleed: [15, 2, 1], frostbite: [16, 2, 1], cursed: [17, 2, 1], confuse: [18, 2, 1], doom: [19, 2, 1],
  petrify: [20, 2, 1], venom: [21, 8], pressure: [22, 2, 1] };   // (pressure: Spiritual Pressure, martialgod.js, 2026-12-24)
function dbIcon(key, x, y, s, now) {
  const R = DB_ICON[key], im = R && img(DBX.sheet);
  if (!R || !im || !im.naturalWidth) return false;
  const f = Math.floor((now || performance.now()) / (R[2] ? DBX.frameDrawn : DBX.frame)) % R[1];
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, f * 16, R[0] * 16, 16, 16, x, y, s, s); ctx.restore();
  return true;
}
// the new debuffs: name, colour (list bar, float), one hit's length (ms), tier
// (2026-12-22, the user: "double the base debuff timer": every ms below doubled, 3 s -> 6 s and so on)
const DEBUFFS = {
  soak:      { name: 'Soaked',      col: '#7aa8ff', ms: 6000, tier: 1 },
  charm:     { name: 'Charmed',     col: '#ff9ad0', ms: 3000, tier: 1 },
  blind:     { name: 'Blinded',     col: '#e8e0ff', ms: 6000, tier: 1 },
  weak:      { name: 'Weakened',    col: '#c8c0d0', ms: 8000, tier: 1 },
  daze:      { name: 'Dazed',       col: '#fff08a', ms: 1600, tier: 1, immune: 5000 },
  silence:   { name: 'Silenced',    col: '#ffffff', ms: 8000, tier: 2 },
  bleed:     { name: 'Bleeding',    col: '#ff5a6a', ms: 10000, tier: 2, stacks: 5, dps: 0.06 },
  frostbite: { name: 'Frostbite',   col: '#aee2ff', ms: 10000, tier: 2, stacks: 5, freeze: 1500 },
  cursed:    { name: 'Cursed',      col: '#ff6a8a', ms: 12000, tier: 2, heal: 0.5 },
  confuse:   { name: 'Confused',    col: '#ff9ad0', ms: 4000, tier: 2 },
  doom:      { name: 'Doom',        col: '#ff4a5a', ms: 20000, tier: 3, nostack: 1 },
  petrify:   { name: 'Petrify',     col: '#c0b8c8', ms: 8000, tier: 3, nostack: 1, stuck: 2000, taps: 5 },
  venom:     { name: 'Deep Venom',  col: '#ff7ad8', ms: 12000, tier: 3, nostack: 1, dps: 0.08 },
};
// the old ones' single-hit lengths (combat.js applyStatus) for the stacking cap
const DB_OLD = { burn: 3000, poison: 4000, freeze: 2000, shock: 500, crack: 4000, slow: 2500 };
// the old ones last twice as long on the hero too (the user, 2026-12-22); a monster's own statuses from your spells stay as they were
const DB_HERO_X = 2, DB_OLD_KEYS = Object.keys(DB_OLD);
const dbOnHero = a => { try { return !!a && a === GAME.world.player; } catch (e) { return false; } };
const dbLeft = v => (typeof v === 'number' ? v : v && typeof v.t === 'number' ? v.t : 0);
const dbHas = (a, k) => !!(a && a.status && dbLeft(a.status[k]) > 0);
// a status's time (number or {t}) grows by ms, up to cap x one hit
function dbStackTime(old, ms, one) { return Math.min(Math.max(one, ms) * DBX.cap, Math.max(0, dbLeft(old)) + ms); }
// the slow from bosses, cave hazards and traps: now it stacks too
function dbAddSlow(a, ms) { if (!a || !a.status) return; const m = dbOnHero(a) ? DB_HERO_X : 1; a.status.slow = dbStackTime(a.status.slow, ms * m, Math.max(ms, DB_OLD.slow) * m); }

// ---- putting one on
function applyDebuff(world, def, key, att) {
  const D = DEBUFFS[key], s = def && def.status; if (!D || !s || def.dead) return false;
  const now = performance.now();
  if (key === 'daze' && def._dazeImm > now) return false;
  const had = s[key], aid = att && att.id;
  if (key === 'bleed') s.bleed = { t: dbStackTime(had, D.ms, D.ms), n: Math.min(D.stacks, ((had && had.n) || 0) + 1), dps: Math.max((had && had.dps) || 0, ((att && att.atk) || 10) * D.dps) };
  else if (key === 'frostbite') {
    const n = ((had && had.n) || 0) + 1;
    if (n >= D.stacks) { delete s.frostbite; s.freeze = dbStackTime(s.freeze, D.freeze * (s.soak ? 2 : 1), DB_OLD.freeze); floatText(world, def.x, def.y - 50, 'FROZEN SOLID', '#bff0ff', 9); return true; }
    s.frostbite = { t: dbStackTime(had, D.ms, D.ms), n };
  }
  else if (key === 'charm') s.charm = { t: dbStackTime(had, D.ms, D.ms), src: aid };
  else if (key === 'doom') { if (had) return false; s.doom = { t: D.ms, src: aid }; }
  else if (key === 'petrify') { if (had) return false; s.petrify = { t: D.ms, taps: 0, stuck: 0 }; }
  else if (key === 'venom') { if (had) return false; s.venom = { t: D.ms, k: 0, dps: ((att && att.atk) || 10) * D.dps, acc: 0 }; }
  else s[key] = dbStackTime(had, D.ms, D.ms);
  if (key === 'daze') def._dazeImm = now + D.ms + D.immune;
  floatText(world, def.x, def.y - 50, D.name.toUpperCase(), D.col, D.tier >= 3 ? 10 : 8);
  if (D.tier >= 3 && world.player === def && window.GAME && typeof GAME.toast === 'function') {
    GAME.toast({ doom: 'Doom! Beat that monster or heal to full within 10 s', petrify: 'Turning to stone! Dash five times to break free',
      venom: 'Deep Venom! It grows stronger: drink a potion or heal' }[key], D.col);
  }
  return true;
}
// the old elements' statuses, through combat.js applyStatus (stacking, Soaked doubling freeze and shock)
function dbOldStatus(def, el, base) { applyStatus(def, el, base); }

// ---- which one a monster's blow leaves
const DB_ELEM = { fire: ['burn'], ice: ['frostbite', 'frostbite', 'freeze'], lightning: ['shock'], poison: ['poison'], earth: ['crack'],
  wind: ['daze', 'confuse'], dark: ['cursed', 'silence'], holy: ['blind'] };
const DB_MILD = ['soak', 'charm', 'blind', 'weak', 'daze', 'slow'], DB_SERIOUS = ['silence', 'bleed', 'frostbite', 'cursed', 'confuse'], DB_DEADLY = ['doom', 'petrify', 'venom'];
const dbStrong = m => (m.tier || 0) >= 4 || !!(m.eliteEvt || m.miniBoss || m.alphaKey || m.elite);
function dbMonsterEl(m) { try { const S = SPECIES[m.sp]; return S && S.spell ? S.spell.el : null; } catch (e) { return null; } }
function dbRollOnHit(world, att, def) {
  if (!att || att.kind !== 'monster' || att.ally || att.pet || att.boss || att.dummy || !def || def !== world.player) return;
  if (world.dojoRoom || def.dojoGuard || def.duelLive || def.dead || def.hp <= 0) return;
  const strong = dbStrong(att);
  if (Math.random() >= (strong ? DBX.chanceStrong : DBX.chance)) return;
  const pick = L => L[Math.floor(Math.random() * L.length)];
  if (strong && Math.random() < DBX.deadly) { applyDebuff(world, def, pick(DB_DEADLY), att); return; }
  const E = DB_ELEM[dbMonsterEl(att)];
  const k = E && Math.random() < DBX.elemental ? pick(E) : Math.random() < DBX.serious ? pick(DB_SERIOUS) : pick(DB_MILD);
  const base = att.atk || 10;
  if (k === 'burn') dbOldStatus(def, 'fire', base); else if (k === 'poison') dbOldStatus(def, 'poison', base);
  else if (k === 'freeze') dbOldStatus(def, 'ice', base); else if (k === 'shock') dbOldStatus(def, 'lightning', base);
  else if (k === 'crack') dbOldStatus(def, 'earth', base); else if (k === 'slow') dbAddSlow(def, DB_OLD.slow);
  else { applyDebuff(world, def, k, att); return; }
  const nm = { burn: 'BURNING', poison: 'POISONED', freeze: 'FROZEN', shock: 'SHOCKED', crack: 'ARMOUR CRACKED', slow: 'SLOWED' }[k];
  floatText(world, def.x, def.y - 50, nm, '#ffb0a0', 8);
}

// ---- stacking for the old statuses (combat.js applyStatus replaced them before)
{
  const as = applyStatus;
  const EL_KEY = { fire: 'burn', poison: 'poison', ice: 'freeze', lightning: 'shock', earth: 'crack' };
  applyStatus = function (def, el, base, att) {
    const s = def && def.status, k = EL_KEY[el]; if (!s || !k) return as.apply(this, arguments);
    // on the hero: twice as long (mAdd) and a cap of three doubled hits (m); inside a monster's blow the blow's own wrapper below
    // doubles what it added, so here only the cap grows
    const old = s[k], wet = !!s.soak, m = dbOnHero(def) ? DB_HERO_X : 1, mAdd = DBX._inHit ? 1 : m;
    const r = as.apply(this, arguments);
    if (!s[k]) return r;
    if (k === 'burn' || k === 'poison') {
      if (s[k] !== old) {
        s[k].t *= mAdd;
        if (old) { s[k].t = dbStackTime(old, s[k].t, DB_OLD[k] * m); s[k].dps = Math.max(s[k].dps || 0, old.dps || 0); s[k].acc = old.acc || 0; s[k].cc = Math.max(s[k].cc || 0, old.cc || 0); }
      }
    } else {
      const add = s[k] * mAdd * (wet && k !== 'crack' ? 2 : 1);   // Soaked: freeze and shock last twice as long
      s[k] = old ? dbStackTime(old, add, DB_OLD[k] * m) : add;
    }
    return r;
  };
}

// ---- their effects on a blow: Blinded misses, Weakened hits softer; and the roll for a new one after a monster's blow lands
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (att && att.status && def && att !== def && opts && !opts.reflected) {
      if (dbHas(att, 'blind') && !opts.spell && Math.random() < 0.25) { floatText(world, def.x, def.y - 34 - (def.z || 0), 'MISS', '#e8e0ff'); return true; }
      if (dbHas(att, 'weak')) opts = Object.assign({}, opts, { base: opts.base * 0.8 });
    }
    const hp0 = def ? def.hp : 0, guarded = def && def.state === 'block';
    // a monster's blow on the hero: whatever time it adds to an old status (its venom and frost passives, its chill twist, its spell)
    // is added twice (the user, 2026-12-22: "double the base debuff timer")
    const onHero = dbOnHero(def) && att && att.kind === 'monster' && !att.ally && !att.pet && def.status;
    const before = onHero ? DB_OLD_KEYS.map(k => dbLeft(def.status[k])) : null;
    let r; DBX._inHit = !!onHero;
    try { r = dd.call(this, world, att, def, opts); } finally { DBX._inHit = false; }
    if (onHero && def.status) DB_OLD_KEYS.forEach((k, i) => {
      const v = def.status[k], now = dbLeft(v); if (!(now > 0) || now === before[i]) return;
      // more time: add it again. Less time (a passive that sets a fresh 1.5 s over a longer one): that is a new hit, so it stacks
      const add = now > before[i] ? now - before[i] : now, base = now > before[i] ? now : before[i];
      const t = Math.max(base, Math.min(Math.max(DB_OLD[k], add) * DB_HERO_X * DBX.cap, base + add * (now > before[i] ? 1 : DB_HERO_X)));
      if (typeof v === 'number') def.status[k] = t; else if (v && typeof v.t === 'number') v.t = t;
    });
    if (def && def.hp < hp0 && !guarded && !(opts && opts.reflected)) dbRollOnHit(world, att, def);   // (a blocked blow leaves none)
    return r;
  };
}
// Cursed halves healing; any heal stops Deep Venom
{
  const hl = heal;
  heal = function (world, a, amt, quiet) {
    if (a && a.status) {
      if (dbHas(a, 'cursed')) amt *= DEBUFFS.cursed.heal;
      if (a.status.venom && amt >= 1) { delete a.status.venom; floatText(world, a.x, a.y - 58, 'VENOM CURED', '#b8ffb0', 8); }
    }
    return hl.call(this, world, a, amt, quiet);
  };
}
// Soaked and Petrify slow you
{
  const so = speedOf;
  speedOf = function (a) {
    let s = so.apply(this, arguments); const S = a && a.status; if (!S) return s;
    if (dbHas(a, 'soak')) s *= 0.85;
    if (S.petrify) s *= S.petrify.stuck > 0 ? 0 : 0.2 + 0.8 * Math.max(0, S.petrify.t) / DEBUFFS.petrify.ms;
    return s;
  };
}

// ---- every frame: the clocks, the damage, and what they do to your controls
function dbTick(world, a, dt, input) {
  const s = a.status, now = performance.now();
  for (const k of ['soak', 'blind', 'weak', 'daze', 'silence', 'cursed', 'confuse']) if (s[k]) { s[k] -= dt; if (s[k] <= 0) delete s[k]; }
  const hurt = (d, col, st) => { if (st && typeof dmgTallyTick === 'function') dmgTallyTick(st, d);
    const floor = a.dojoGuard || a.duelLive ? 1 : 0; a.hp = Math.max(floor, a.hp - d);
    floatText(world, a.x, a.y - 30 - (a.z || 0), String(d), col, 8);
  };
  const moving = !!(input && (input.mx || input.my));
  if (s.bleed) {   // each drop bleeds; standing still lets it close twice as fast
    const B = s.bleed; B.t -= dt * (moving ? 1 : 2); B.acc = (B.acc || 0) + B.dps * B.n * dt / 1000;
    if (B.acc >= 1) { const d = Math.floor(B.acc); B.acc -= d; hurt(d, '#ff5a6a', B); }
    if (B.t <= 0) delete s.bleed;
  }
  if (s.frostbite) { s.frostbite.t -= dt; if (s.frostbite.t <= 0) delete s.frostbite; }
  if (s.charm) {   // drift toward the one who charmed you
    s.charm.t -= dt; const src = s.charm.src != null && world.actors.find(o => o.id === s.charm.src);
    if (s.charm.t <= 0 || !src || src.dead) delete s.charm;
    else { const dx = src.x - a.x, dy = src.y - a.y, d = Math.hypot(dx, dy); if (d > 18) moveBy(world, a, dx / d * 30 * dt / 1000, dy / d * 30 * dt / 1000); }
  }
  if (s.venom) {   // grows every second
    const V = s.venom; V.t -= dt; V.k += dt; V.acc += V.dps * (1 + V.k / 2000) * dt / 1000;   // (grows half as fast since its time doubled, so it hurts twice as much, not 3.5x)
    if (V.acc >= 1) { const d = Math.floor(V.acc); V.acc -= d; hurt(d, '#ff7ad8', V); }
    if (V.t <= 0) delete s.venom;
  }
  if (s.doom) {   // a countdown: at 0 you drop to 1 HP (never dead: a calm game); lifted if its monster falls or you heal to full
    const Dm = s.doom; Dm.t -= dt; const src = Dm.src != null && world.actors.find(o => o.id === Dm.src);
    if (!Dm.star && (!src || src.dead || src.dying || a.hp >= a.maxHp - 0.5)) { delete s.doom; floatText(world, a.x, a.y - 58, 'DOOM LIFTED', '#ffe9a8', 9); world.rings.push({ x: a.x, y: a.y - 10, r: 22, t: 0, col: '#ffe9a8' }); }
    else if (Dm.t <= 0) { delete s.doom; if (Dm.hit) a.hp = Math.max(1, a.hp - Math.round(Dm.hit)); else if (a.hp > 1) a.hp = 1; floatText(world, a.x, a.y - 58, 'DOOM', '#ff4a5a', 11); world.shake = Math.max(world.shake || 0, 2); }
  }
  if (s.petrify) {
    const Pt = s.petrify;
    if (Pt.stuck > 0) { Pt.stuck -= dt; if (Pt.stuck <= 0) { delete s.petrify; floatText(world, a.x, a.y - 50, 'FREE', '#e8e0ff', 8); } }
    else { Pt.t -= dt; if (Pt.t <= 0) { Pt.t = 0; Pt.stuck = DEBUFFS.petrify.stuck * (Pt.short || 1); floatText(world, a.x, a.y - 50, 'STONE', '#c0b8c8', 10); } }
  }
  if (!input) return input;
  // dash presses: shake off Charmed; five break Petrify
  const dashNow = !!input.dash, press = dashNow && !a._dbDash; a._dbDash = dashNow;
  if (press && s.charm) { delete s.charm; floatText(world, a.x, a.y - 50, 'SHOOK IT OFF', '#ffd0e8', 8); }
  if (press && s.petrify) { if (++s.petrify.taps >= DEBUFFS.petrify.taps) { delete s.petrify; floatText(world, a.x, a.y - 50, 'BROKE FREE', '#e8e0ff', 9); world.rings.push({ x: a.x, y: a.y - 10, r: 20, t: 0, col: '#e8e0ff' }); } }
  const dazed = dbHas(a, 'daze'), stone = s.petrify && s.petrify.stuck > 0;
  if (!dazed && !stone && !dbHas(a, 'silence') && !dbHas(a, 'confuse')) return input;
  const inp = Object.assign({}, input);
  if (dazed || stone) { inp.mx = 0; inp.my = 0; inp.atk = false; inp.dash = false; inp.spell = inp.spell ? inp.spell.map(() => false) : inp.spell; return inp; }
  if (dbHas(a, 'silence') && inp.spell && inp.spell.some(Boolean)) {
    inp.spell = inp.spell.map(() => false);
    if (!(a._silT > now)) { a._silT = now + 900; floatText(world, a.x, a.y - 50, 'SILENCED', '#ffffff', 8); }
  }
  if (dbHas(a, 'confuse')) { inp.mx = -(inp.mx || 0); inp.my = -(inp.my || 0); }
  return inp;
}
{
  const ua = updateActor;
  let hooked = false;
  updateActor = function (world, a, dt, input) {
    if (!hooked) {   // a goddess's prayer lifts every debuff too (after every file has run: bsPray lives in a later file)
      hooked = true;
      if (typeof bsPray === 'function') { const bp = bsPray; bsPray = function (game) { const r = bp.apply(this, arguments); const p = game && game.world && game.world.player; if (p) dbCureAll(p); return r; }; }
    }
    if (a && a.status && !a.dead && dt > 0) {
      const inp = dbTick(world, a, dt, input);
      if (inp !== input) return ua.call(this, world, a, dt, inp);
    }
    return ua.apply(this, arguments);
  };
}
// clears every debuff (the Purge bond card, a goddess)
function dbCureAll(a) {
  if (!a || !a.status) return;
  for (const k of Object.keys(DEBUFFS).concat(['burn', 'poison', 'freeze', 'shock', 'crack', 'slow'])) delete a.status[k];
}
if (typeof BOND_MAIN !== 'undefined') for (const B of BOND_MAIN) if (B.key === 'purge') {
  const run = B.run, when = B.when;
  B.run = function (w, a, p) { const r = run.apply(this, arguments); bondParty(w, a).forEach(dbCureAll); return r; };
  B.when = function (w, a) { return when.apply(this, arguments) || bondParty(w, a).some(q => q.status && Object.keys(DEBUFFS).some(k => q.status[k])); };
}

// ---- the list on the left (buffbar.js BUFFS): the new ones, after the old bad ones
if (typeof BUFFS !== 'undefined') {
  const at = BUFFS.findIndex(B => B.key === 'taunt');
  const rows = Object.keys(DEBUFFS).map(k => ({ key: k, name: DEBUFFS[k].name, mark: '!', col: DEBUFFS[k].col, bad: true,
    get: a => { const v = a.status && a.status[k]; if (!v) return 0; if (k === 'petrify' && v.stuck > 0) return v.stuck; return dbLeft(v); },
    val: k === 'bleed' || k === 'frostbite' ? a => { const v = a.status[k], t = dbLeft(v); return `${v.n}x ${(t / 1000).toFixed(t < 10000 ? 1 : 0)}s`; } : null }));
  for (const R of rows) if (!R.val) delete R.val;
  // the life-threatening ones go first of the bad ones, so the list never hides them under "+N more"; the rest after the old ones
  const deadly = rows.filter(R => DEBUFFS[R.key].tier >= 3), rest = rows.filter(R => DEBUFFS[R.key].tier < 3);
  BUFFS.splice(at < 0 ? BUFFS.length : at, 0, ...rest);
  const firstBad = BUFFS.findIndex(B => B.bad);
  BUFFS.splice(firstBad < 0 ? BUFFS.length : firstBad, 0, ...deadly);
}
