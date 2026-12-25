'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_15.js'] = 1;
// ==== js/elemreact.js ====
'use strict';
// ELEMENT REACTIONS: a hit whose element meets a status another element left on the foe (combat.js applyStatus) reacts.
// Kept small and calm, like the rest of the game's callouts: a short coloured word over the foe, no screen effects.
//   THAW       fire on a FROZEN foe: half again as much damage, and the ice is gone
//   STEAM      ice on a BURNING foe: the fire goes out in a hiss, and the foe is stunned a moment
//   OVERLOAD   lightning on a BURNING foe: a little blast of sparks catches the foes right beside it
//   WILDFIRE   wind on a BURNING foe: the flames spread to the foes around it
//   SHATTER    earth on a FROZEN foe: the ice breaks for 60% more damage
//   BLIGHT     fire on a POISONED foe: the rest of the poison lands at once, in one hit
//   MIASMA     wind on a POISONED foe (not burning): the poison drifts onto the foes around it
//   MAGMA      fire on a CRACKED foe (earth's armour crack): the cracks fill with fire, it burns 5 s at double heat
// Only blows from the heroes' side react (a player, their pets and summons), so a monster's spell can't chain your statuses.
// a soft music-box chime for your own reactions (cues.js cuePlay: pentatonic, nothing above 880 Hz, at most one every 0.4 s)
const REACT_CHIME = { THAW: [659], STEAM: [587], OVERLOAD: [784], WILDFIRE: [523], SHATTER: [440], BLIGHT: [392, 523], MIASMA: [523, 392], MAGMA: [392, 587] };
const EREACT = { thaw: 1.5, shatter: 1.6, steamStun: 450, overload: { r: 34, mul: 0.5 }, wildfire: { r: 44 }, miasma: { r: 44 }, magma: { t: 5000, dps: 0.24 } };
function elemReact(world, att, def, opts) {
  const s = def.status || {}, el = opts.el, col = (ELEMENTS[el] || {}).col || '#ffffff', at = (word) => {
    floatText(world, def.x, def.y - (def.h || 26) * (def.scale || 1) - 34, REACT_ICON_MARK + word, col, 7.5);   // (an icon, not a word, above the name plate: drawn by drawReactIcons)
    if (window.GAME && GAME.world === world && att.netGid && typeof netStatTo === 'function') { netStatTo(GAME, att.netGid, 'reactions'); netStatTo(GAME, att.netGid, 'react_' + word); }   // (a co-op friend's reaction counts on their save)
    if (window.GAME && GAME.world === world && att === world.player) { const pr = GAME.profile; pr.stats = pr.stats || {}; pr.stats.reactions = (pr.stats.reactions || 0) + 1; pr.stats['react_' + word] = (pr.stats['react_' + word] || 0) + 1; if (pr.stats['react_' + word] === 1 && REACT_CHIME[word]) { const K = Object.keys(REACT_CHIME), n = K.filter(k => pr.stats['react_' + k] > 0).length; GAME.toast(`New reaction: ${word[0] + word.slice(1).toLowerCase()} (${n}/${K.length})`, '#c8f0ff'); }   // (each kind too: the Element Sage title, combattitles.js)
    if (typeof tipEvent === 'function') tipEvent(GAME, 'reaction'); if (typeof cuePlay === 'function' && REACT_CHIME[word]) { const t = performance.now(), first = pr.stats['react_' + word] === 1; if (first || !(elemReact.chimeAt && t - elemReact.chimeAt < 3000)) { elemReact.chimeAt = t; cuePlay(REACT_CHIME[word]); } } }   // (at most one reaction chime every 3 s, so a busy fight stays calm; a first find always chimes)
  };
  if (el === 'fire' && s.freeze > 0) { s.freeze = 0; at('THAW'); return { ...opts, base: opts.base * EREACT.thaw }; }
  if (el === 'earth' && s.freeze > 0) { s.freeze = 0; at('SHATTER'); return { ...opts, base: opts.base * EREACT.shatter }; }
  if (el === 'fire' && s.poison && s.poison.t > 0) {
    const P = s.poison, rest = P.dps * P.t / 1000; s.poison = null; at('BLIGHT');
    world.timers.push({ t: 80, fn: () => { if (!def.dead && rest > 0) { def.invuln = 0; dealDamage(world, att, def, { base: rest, spell: true, pop: 40, push: 10, reacted: true }); } } });   // (def.invuln: the blight hit lands through the blink after the fire hit)
    return opts;
  }
  if (el === 'fire' && s.crack > 0) {   // MAGMA: set after the hit, so the hit's own fire status can't overwrite it (combat.js applyStatus)
    s.crack = 0; at('MAGMA'); const M = EREACT.magma, dps = opts.base * M.dps;
    world.timers.push({ t: 0, fn: () => { if (!def.dead) { def.status = def.status || {}; def.status.burn = { t: M.t, dps, cc: critTick(att) }; } } });
    return opts;
  }
  if (el === 'ice' && s.burn) { s.burn = null; at('STEAM'); world.timers.push({ t: 0, fn: () => { if (!def.dead) { def.state = 'hurt'; def.stun = Math.max(def.stun || 0, EREACT.steamStun); } } }); return opts; }
  if (el === 'lightning' && s.burn) {
    at('OVERLOAD'); const R = EREACT.overload;
    for (const o of enemiesOf(world, att)) if (o !== def && !o.dead && Math.hypot(o.x - def.x, o.y - def.y) < R.r) world.timers.push({ t: 60, fn: () => { if (!o.dead) dealDamage(world, att, o, { base: opts.base * R.mul, spell: true, el: 'lightning', pop: 60, push: 30, reacted: true }); } });
    world.rings.push({ x: def.x, y: def.y - 10, r: R.r, t: 0, col });
    return opts;
  }
  if (el === 'wind' && s.burn) {
    at('WILDFIRE'); const R = EREACT.wildfire;
    for (const o of enemiesOf(world, att)) if (o !== def && !o.dead && Math.hypot(o.x - def.x, o.y - def.y) < R.r) { o.status = o.status || {}; o.status.burn = { t: s.burn.t, dps: s.burn.dps, cc: critTick(att) }; }
    return opts;
  }
  if (el === 'wind' && s.poison && s.poison.t > 0) {   // MIASMA: the poison drifts to the foes around (a foe already worse off keeps its own)
    at('MIASMA'); const R = EREACT.miasma, P = s.poison;
    for (const o of enemiesOf(world, att)) if (o !== def && !o.dead && o.kind === 'monster' && Math.hypot(o.x - def.x, o.y - def.y) < R.r) { o.status = o.status || {}; const q = o.status.poison; if (!q || q.dps * q.t < P.dps * P.t) o.status.poison = { t: P.t, dps: P.dps, cc: critTick(att) }; }
    return opts;
  }
  return opts;
}
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (att && def && att !== def && opts && opts.el && !opts.reacted && !opts.reflected && def.status && !def.dead && (att.kind === 'player' || att.ally || att.pet) && def.kind === 'monster' && !def.ally)
      opts = elemReact(world, att, def, opts);
    return dd(world, att, def, opts);
  };
}
// The reaction shows as a small pixel ICON over the foe, not a word (the user: too much wording on screen). It still travels
// as a float (marked with REACT_ICON_MARK, so a co-op friend's game draws the same icon; world.js skips such floats as text).
//   THAW a drip · STEAM wisps · OVERLOAD a spark burst · WILDFIRE a flame · SHATTER shards · BLIGHT a burst bubble, as small pixel chips like the debuff chips
const REACT_ICON_MARK = '~', REACT_ICON = { ms: 900, rise: 6 };
// the reaction chips: drawn exactly like the debuff chips by a foe's health bar (world.js STATUS_CHIPS): a 7 px chip with a white
// pixel-rounded border, the reaction's colour inside and a dark 5x5 pixel mark
const REACT_CHIPS = {
  THAW:     ['#7fd6ff', ['..#..', '..#..', '.###.', '#####', '.###.']],   // a drip
  STEAM:    ['#e8eef8', ['.#..#', '#..#.', '.#..#', '#..#.', '.#..#']],   // two wisps rising
  OVERLOAD: ['#ffe94a', ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']],   // a spark burst
  WILDFIRE: ['#ff8a3a', ['..#..', '.##..', '.###.', '#####', '.###.']],   // a flame
  SHATTER:  ['#c8b49a', ['#...#', '.#.#.', '#.#.#', '.#.#.', '#...#']],   // broken shards
  BLIGHT:   ['#9ae05a', ['.#.#.', '#####', '.###.', '#####', '.#.#.']],   // a bursting bubble
  MIASMA:   ['#b0e080', ['.##..', '#..#.', '..##.', '.#..#', '..##.']],   // a drifting wisp
  MAGMA:    ['#ff7a3a', ['#.#.#', '.#.#.', '#####', '.#.#.', '#.#.#']],   // glowing cracks
};
{
  const ft = floatText;
  floatText = (world, x, y, str, col, size) => {
    if (typeof str === 'string' && str[0] === REACT_ICON_MARK) (world.reactIcons = world.reactIcons || []).push({ x, y, t0: performance.now(), kind: str.slice(1) });
    return ft(world, x, y, str, col, size);
  };
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { const r = tf(game, now); drawReactIcons(game, now); return r; };
}
function drawReactIcons(game, now) {
  const w = game.world, R = REACT_ICON; if (!w || !w.reactIcons || !w.reactIcons.length || !w.cam || (game.scene !== 'world' && game.scene !== 'arena')) return;   // (the arena too: the training dummy, trainreact.js)
  const Z = w.zoom || ZOOM;
  w.reactIcons = w.reactIcons.filter(I => now - I.t0 < R.ms);
  for (const I of w.reactIcons) {
    const C = REACT_CHIPS[I.kind]; if (!C) continue;
    const t = now - I.t0, k = t / R.ms, pop = t < 90 ? 1 + 0.4 * (t / 90) : t < 180 ? 1.4 - 0.4 * ((t - 90) / 90) : 1;   // (a little pop, then still)
    ctx.save(); ctx.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1; ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round((I.x - w.cam.x) * Z), Math.round((I.y - w.cam.y - R.rise * k) * Z)); ctx.scale(Z * pop, Z * pop);
    reactChip(C[0], C[1]);
    ctx.restore();
  }
}
function reactChip(col, g) {
  const cx = -4, cy = -4;
  ctx.fillStyle = PIXBAR.line; pxRound(cx, cy, 7, 7, 1); ctx.fillStyle = col; ctx.fillRect(cx + 1, cy + 1, 5, 5);
  ctx.fillStyle = mixCol(col, '#1a0a14', 0.7); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') ctx.fillRect(cx + 1 + c, cy + 1 + r, 1, 1);
}
// ONLINE CO-OP: a friend's reactions are run on the host, which sends each kind to their save as a stat (net.js 'stat',
// bumpStat). When one arrives for the first time on a friend's game, they get the same "New reaction" message.
{
  const bs = bumpStat;
  bumpStat = (key, n = 1) => {
    const r = bs(key, n), G = window.GAME, pr = G && G.profile;
    if (pr && G.net && G.net.role === 'guest' && typeof key === 'string' && key.startsWith('react_') && pr.stats[key] === n) {
      const word = key.slice(6), K = Object.keys(REACT_CHIME);
      if (REACT_CHIME[word]) G.toast(`New reaction: ${word[0] + word.slice(1).toLowerCase()} (${K.filter(k => pr.stats['react_' + k] > 0).length}/${K.length})`, '#c8f0ff');
    }
    return r;
  };
}
// A SMALL CHANCE BELOW S+: a card spell normally leaves its element's status only at tier S+ (defs.js cardSpell, t >= 6), which
// left reactions to Layer moves for most of the game. Now each cast of a lower-tier card from a hero (or their familiars) has
// STATUS_CHANCE.base + STATUS_CHANCE.per x tier (20% at F, 35% just below S+) to leave it, for the statuses the reactions use:
// burn, freeze, shock, crack and poison. Dark's drain and holy's healing stay S+ only (they heal you), and wind's gust too.
const STATUS_CHANCE = { base: 0.2, per: 0.03, els: ['fire', 'ice', 'lightning', 'earth', 'poison'] };
{
  const cs = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    if (sp && !sp.status && STATUS_CHANCE.els.includes(sp.el) && a && (a.kind === 'player' || a.ally || a.pet) && Math.random() < STATUS_CHANCE.base + STATUS_CHANCE.per * (sp.tier || 0))
      sp = { ...sp, status: true };
    return cs(world, a, sp, link, boost);
  };
}

;
// ==== js/elemweak.js ====
'use strict';
// ELEMENT WEAKNESS: every monster carries its species' element (defs.js SPECIES[sp].spell.el) and is weak to one other.
// A hero-side hit (a player, their pets and summons) of that element does +25%, and a small white-bordered chip with an up
// arrow pops over the foe, the same chip style as the reactions (elemreact.js; it rides the same float, so a co-op friend sees
// it too). At most one chip per foe every ELEM_WEAK.gap ms, so a fast combo doesn't stack them. The Monster Book's Element line
// shows the weakness, and a spell slot whose element a nearby foe is weak to wears the chip (reacthint.js). A foe RESISTS its
// own element: a hero-side hit of it does ELEM_WEAK.resist (-25%) with a grey down-arrow chip, and a slot whose element every
// nearby foe resists wears that chip.
const ELEM_WEAK = {
  mul: 1.25, resist: 0.75, gap: 700,
  of: { fire: 'ice', ice: 'fire', earth: 'wind', wind: 'lightning', lightning: 'earth', dark: 'holy', holy: 'dark', poison: 'fire' },
};
const foeElem = o => { const S = o && o.sp && SPECIES[o.sp]; return S && S.spell && S.spell.el || null; };
const weakTo = o => ELEM_WEAK.of[foeElem(o)] || null;
REACT_CHIPS.WEAK = ['#ffe08a', ['..#..', '.###.', '#####', '..#..', '..#..']];   // an up arrow
REACT_CHIPS.RESIST = ['#b8c0cc', ['..#..', '..#..', '#####', '.###.', '..#..']];   // a grey down arrow: it resists its own element
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (att && def && att !== def && opts && opts.el && !opts.reflected && !opts.weakHit && !def.dead && def.kind === 'monster' && !def.ally
      && (att.kind === 'player' || att.ally || att.pet) && opts.el === weakTo(def)) {
      opts = { ...opts, base: opts.base * ELEM_WEAK.mul, weakHit: true };
      const now = performance.now();
      if (!(def.weakChipT > now - ELEM_WEAK.gap)) { def.weakChipT = now; floatText(world, def.x + 9, def.y - (def.h || 26) * (def.scale || 1) - 34, REACT_ICON_MARK + 'WEAK', '#ffe08a', 7.5); if (window.GAME && GAME.world === world && att === world.player && typeof tipEvent === 'function') tipEvent(GAME, 'elemweak'); }
    }
    else if (att && def && att !== def && opts && opts.el && !opts.reflected && !opts.weakHit && !opts.resisted && !def.dead && def.kind === 'monster' && !def.ally
      && (att.kind === 'player' || att.ally || att.pet) && opts.el === foeElem(def)) {   // RESIST: its own element does less (ELEM_WEAK.resist)
      opts = { ...opts, base: opts.base * ELEM_WEAK.resist, resisted: true };
      const now = performance.now();
      if (!(def.weakChipT && now - def.weakChipT < ELEM_WEAK.gap)) { def.weakChipT = now; floatText(world, def.x + 9, def.y - (def.h || 26) * (def.scale || 1) - 34, REACT_ICON_MARK + 'RESIST', '#b8c0cc', 7.5); }
    }
    return dd(world, att, def, opts);
  };
}

;
// ==== js/flawless.js ====
'use strict';
// FLAWLESS: a fight you win without taking a hit pays a little extra. A fight starts with your first kill near foes and ends
// once no hostile monster is within FLAWLESS.r for FLAWLESS.quiet ms. If you defeated FLAWLESS.min or more in it and your HP
// never dropped, you get FLAWLESS.exp of those kills' EXP again, shown by a small gold star chip over your hero (the same
// pixel chip style as the reactions) and a small "+N EXP" float. Calm, no banner. With online co-op friends, the host tracks
// each hero on their own: a kill counts for every hero within FLAWLESS.share of it, and a friend's EXP and stat go to their save.
const FLAWLESS = { r: 160, quiet: 2000, min: 3, exp: 0.25, share: 220 };
const flawHeroes = w => [w.player, ...w.actors.filter(a => a.netGid && !a.remove)].filter(h => h && h.kind === 'player' && !h.dead);
REACT_CHIPS.FLAWLESS = ['#ffd23f', ['..#..', '.###.', '#####', '.###.', '#.#.#']];   // a star
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (w && m && !m.ally && game.world === w) {
      const H = flawHeroes(w), solo = H.length <= 1;   // (alone, every kill is yours, as before; with friends, the heroes near it)
      for (const h of H) if (solo || Math.hypot(h.x - m.x, h.y - m.y) < FLAWLESS.share) { const F = h.flawless = h.flawless || { n: 0, exp: 0, hit: false, quiet: 0 }; F.n++; F.exp += killExp(m.tier); F.quiet = 0; }
    }
    return r;
  };
  const gt = guardTick;
  guardTick = (world, a, dt) => {
    const r = gt(world, a, dt);
    if (a.kind === 'player' && (a === world.player || a.netGid) && a.flawless) {
      const F = a.flawless;
      const near = enemiesOf(world, a).some(o => o.kind === 'monster' && !o.ally && !o.calm && Math.hypot(o.x - a.x, o.y - a.y) < FLAWLESS.r);   // (calm foes don't keep a fight going)
      if (near) F.quiet = 0; else if ((F.quiet += dt) >= FLAWLESS.quiet) { flawlessEnd(world, a, F); a.flawless = null; }
    }
    return r;
  };
  // a hit that costs you HP spoils the fight (before its first kill too); hunger and the like do not count
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const hp = def && def.hp, r = dd(world, att, def, opts);
    if (def && world && def.kind === 'player' && (def === world.player || def.netGid) && def.hp < hp) { def.flawless = def.flawless || { n: 0, exp: 0, hit: false, quiet: 0 }; def.flawless.hit = true; }
    return r;
  };
}
function flawlessEnd(world, a, F) {
  const G = window.GAME; if (!G || G.world !== world || F.hit || F.n < FLAWLESS.min || a.dead) return;
  const exp = Math.max(1, Math.round(F.exp * FLAWLESS.exp));
  if (a === world.player) G.gainExp(exp), bumpStat('flawless');
  else if (a.netGid && typeof netShare === 'function') { netShare(G, 'exp', exp, a.netGid); if (typeof netStatTo === 'function') netStatTo(G, a.netGid, 'flawless'); }   // (a friend's, to their save)
  else return;
  floatText(world, a.x, a.y - 60, REACT_ICON_MARK + 'FLAWLESS', '#ffd23f', 7.5);
  floatText(world, a.x, a.y - 46, `+${exp} EXP`, '#ffe08a', 7);
  if (a !== world.player) return;   // (the tip and chime are for your own hero)
  if (typeof tipEvent === 'function') tipEvent(G, 'flawless');
  if (typeof cuePlay === 'function') cuePlay([523, 659, 784]);   // (a soft rising music-box phrase, cues.js)
}

;
// ==== js/breather.js ====
'use strict';
// BREATHER (resting between fights): a calm breather between fights. Once no hostile monster has been within BREATHER.r for BREATHER.after ms and nothing has hit
// you, your hero's HP slowly refills (BREATHER.pct of max HP a second), and a few tiny soft white motes drift up from them now and then.
// Only on a fed hero (hunger ok or full: home.js hungerMul >= 1), so meals still matter; never while dead or starving. Potions
// stay the way to heal in a fight. Your hero and, on the host, each online co-op friend's hero (their HP lives on the host).
const BREATHER = { r: 200, after: 4000, pct: 1.5, mote: 650 };
{
  const gt = guardTick;
  guardTick = (world, a, dt) => {
    const r = gt(world, a, dt);
    if (a.kind === 'player' && (a === world.player || a.netGid) && !a.dead) breatherTick(world, a, dt);
    return r;
  };
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const hp = def && def.hp, r = dd(world, att, def, opts);
    if (def && world && def.kind === 'player' && def.hp < hp) def.restT = 0;   // a hit: the breather starts over
    return r;
  };
}
function breatherTick(world, a, dt) {
  const near = enemiesOf(world, a).some(o => !o.dead && (o.kind === 'player' || (!o.ally && !o.calm && Math.hypot(o.x - a.x, o.y - a.y) < BREATHER.r)));   // (a calm foe, calmfoes.js, is no fight)   // (any hostile hero, as in a duel, means no rest at all)
  if (near) { a.restT = 0; return; }
  a.restT = (a.restT || 0) + dt;
  const fed = a.hungerMul == null || a.hungerMul >= 1;
  a.resting = a.restT >= BREATHER.after && fed && !a.starving && a.hp < a.maxHp;
  if (!a.resting) return;
  if (window.GAME && a === world.player && typeof tipEvent === 'function' && a.hp < a.maxHp * 0.9) tipEvent(GAME, 'breather');   // (shown once, the first time it really helps)
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * BREATHER.pct / 100 * dt / 1000);
  if ((a.restMote = (a.restMote || 0) + dt) >= BREATHER.mote) {
    a.restMote = 0;
    world.particles.push({ x: a.x + (Math.random() < 0.5 ? -1 : 1) * rand(10, 15), y: a.y - rand(2, 12), vx: rand(-3, 3), vy: rand(-16, -10), t: 0, life: 900, col: Math.random() < 0.5 ? '#ffffff' : '#fff2c0', size: 2.2 });
  }
}

;
// ==== js/foewindup.js ====
'use strict';
// A BREATH BEFORE THE SPELL: ordinary hostile monsters used to cast the instant they chose to (combat.js monsterCast; only
// bosses wound up). Now they stop for FOE_WINDUP.ms first, with a small white-bordered "!" pixel chip bobbing over them in the
// same style as the debuff and reaction chips, so there is time to step aside, block or hit them out of it. It reuses the
// boss wind-up: monsterAI holds them still and casts when it runs out, a stagger cancels it (combat.js), and the spell is a
// little easier to parry afterwards (parryEaseT). Familiars and bosses are unchanged.
const FOE_WINDUP = { ms: 500 };
REACT_CHIPS.WARN = ['#ffd23f', ['..#..', '..#..', '..#..', '.....', '..#..']];   // an "!"
{
  const mc = monsterCast;
  monsterCast = (world, m, sp) => {
    if (m.boss || m.ally || m.windup || world.dojo) return mc(world, m, sp);   // (a dojo master keeps its own pace)
    m.windup = { t: FOE_WINDUP.ms, sp, small: true };
  };
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { const r = tf(game, now); drawFoeWindups(game, now); return r; };
}
function drawFoeWindups(game, now) {
  const w = game.world; if (!w || !w.cam || game.scene !== 'world') return;
  const Z = w.zoom || ZOOM, C = REACT_CHIPS.WARN;
  for (const m of w.actors) {
    if (!m.windup || !m.windup.small || m.dead) continue;
    const k = 1 - m.windup.t / FOE_WINDUP.ms, pop = k < 0.2 ? 1 + 0.35 * (k / 0.2) : k < 0.4 ? 1.35 - 0.35 * ((k - 0.2) / 0.2) : 1;
    const top = m.y - (m.h || 26) * (m.scale || 1) - 32 + Math.sin(now / 90) * 0.8;   // (above the name plate, where the reaction chips show: lower, it sat on the health bar)
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.min(1, k * 5);
    ctx.translate(Math.round((m.x - w.cam.x) * Z), Math.round((top - w.cam.y) * Z)); ctx.scale(Z * pop, Z * pop);
    reactChip(C[0], C[1]);
    ctx.restore();
  }
}

;
// ==== js/statustimer.js ====
'use strict';
// STATUS TIMERS: each debuff chip by a foe's health bar (world.js drawStatusChips) gets a thin line under it that shrinks as
// the status wears off, so you can see a freeze or a burn about to end and time a reaction (elemreact.js) before it does.
// The full length is the longest time seen since the status began (a fresh hit refills it). A co-op friend's copy only has
// placeholder times (net.js), so it shows no line there. Settings > COMBAT HINTS off hides the lines.
const ST_TIMER = { col: '#ffffff', back: 'rgba(40,20,30,0.7)' };   // (a dark track so the white shows on grass and snow)
const stLeft = v => (typeof v === 'number' ? v : v && typeof v.t === 'number' ? v.t : null);
{
  const dsc = drawStatusChips;
  drawStatusChips = (a, x, top, H) => {
    const r = dsc(a, x, top, H), S = a.status;
    if (!S || (typeof SET !== 'undefined' && SET.hints === false)) return r;
    const M = a.stMax = a.stMax || {};
    let cx = x - 8;
    for (const [k] of STATUS_CHIPS) {
      if (!S[k]) { delete M[k]; continue; }
      const t = stLeft(S[k]);
      if (t != null && t > 0 && t < 1e6) {
        if (!(M[k] >= t)) M[k] = t;   // (a new or refreshed status sets the full length)
        const cy = top + Math.round((H - 7) / 2) + 8, w = Math.max(1, Math.round(7 * t / M[k]));
        ctx.fillStyle = ST_TIMER.back; ctx.fillRect(cx, cy, 7, 1);
        ctx.fillStyle = ST_TIMER.col; ctx.fillRect(cx, cy, w, 1);
      }
      cx -= 8;
    }
    return r;
  };
}

;
// ==== js/laststretch.js ====
'use strict';
// LAST STRETCH: a foe on its last LAST_STRETCH.pct of HP gets a soft gold outline round its health bar that breathes slowly,
// so in a crowd you can see which one a single hit will finish. Calm: thin, see-through, no flash. Not on bosses or your
// familiars (a boss has its own big bar). It is drawn with the bar itself (world.js calls drawStatusChips just before the
// capsule, with the plate's fade and bounce already applied), and Settings > COMBAT HINTS off hides it.
const LAST_STRETCH = { pct: 0.2, period: 1400 };
{
  const dsc = drawStatusChips;
  drawStatusChips = (a, x, top, H) => {
    const r = dsc(a, x, top, H), B = a.plateBox;
    a.lastStretch = false;
    if (B && !a.boss && !a.ally && !a.dead && a.maxHp && a.hp / a.maxHp <= LAST_STRETCH.pct && !(typeof SET !== 'undefined' && SET.hints === false)) {
      a.lastStretch = true;   // (2026-11-08: the square gold box round the rounded white pill looked like a stray yellow box; the pill's own outline turns gold instead, world.js drawNameplate)
    }
    return r;
  };
}

;
// ==== js/lootsweep.js ====
'use strict';
// LOOT SWEEP: once a fight is over (your hero's breather timer, breather.js restT: no monster within 200 px and no hit, for
// LOOT_SWEEP.after ms), coins and items lying within LOOT_SWEEP.r drift to the nearest hero through the item magnet
// (world.js collectDrops: a pulled drop keeps coming), so you don't have to walk over every one. Potions are left where they
// are (taking one at full HP would waste it); the usual short magnet still takes them. Runs for your hero and, on the host,
// each online co-op friend's.
const LOOT_SWEEP = { after: 1200, r: 240 };
{
  const gt = guardTick;
  guardTick = (world, a, dt) => {
    const r = gt(world, a, dt);
    if (a.kind === 'player' && (a === world.player || a.netGid) && !a.dead && a.restT >= LOOT_SWEEP.after && world.drops && world.drops.length)
      for (const d of world.drops) if (!d.pulled && d.kind !== 'potion' && Math.hypot(d.x - a.x, d.y - a.y) < LOOT_SWEEP.r) d.pulled = true;
    return r;
  };
}

;
// ==== js/rally.js ====
'use strict';
// RALLY: a gentle safety net for a calm game. The first time a hit drops your hero from above RALLY.at to below it, they
// steady themselves: RALLY.invuln ms of no damage and RALLY.heal of max HP back, a small green-and-white chip over them, and
// a soft two-note music-box chime. Then it rests for RALLY.cd ms. It never saves you from a hit that defeats you outright,
// and it stays out of duels (a hostile hero in the world). Your hero and, on the host, each online co-op friend's.
const RALLY = { at: 0.15, invuln: 1200, heal: 0.1, cd: 90000 };
REACT_CHIPS.RALLY = ['#8fffb0', ['..#..', '..#..', '#####', '..#..', '..#..']];   // a small plus
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const was = def && def.kind === 'player' ? def.hp : null, r = dd(world, att, def, opts);
    if (was != null && world && (def === world.player || def.netGid) && !def.dead && !def.dying && def.hp > 0) {
      const lim = def.maxHp * RALLY.at, now = performance.now();
      if (was >= lim && def.hp < lim && !(def.rallyAt && now - def.rallyAt < RALLY.cd) && !enemiesOf(world, def).some(o => o.kind === 'player' && !o.dead))
        rally(world, def, now);
    }
    return r;
  };
}
function rally(world, a, now) {
  a.rallyAt = now; a.invuln = Math.max(a.invuln || 0, RALLY.invuln);
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * RALLY.heal);
  floatText(world, a.x, a.y - 60, REACT_ICON_MARK + 'RALLY', '#8fffb0', 7.5);
  for (let i = 0; i < 6; i++) world.particles.push({ x: a.x + (i % 2 ? -1 : 1) * rand(8, 14), y: a.y - rand(2, 14), vx: rand(-3, 3), vy: rand(-22, -14), t: 0, life: 700, col: i % 2 ? '#ffffff' : '#8fffb0', size: 2 });
  const G = window.GAME;
  if (G && a === world.player) { bumpStat('rallies'); if (typeof cuePlay === 'function') cuePlay([440, 587]); if (typeof tipEvent === 'function') tipEvent(G, 'rally'); }
  else if (G && a.netGid && typeof netStatTo === 'function') netStatTo(G, a.netGid, 'rallies');
}
// ONLINE CO-OP: the host runs a friend's Rally and Flawless, so the friend only receives the float (net.js netApply). When it
// lands on their own hero, their game plays the same soft chime and shows the first-time tip.
const NET_FLOAT_CHIME = { RALLY: [[440, 587], 'rally'], FLAWLESS: [[523, 659, 784], 'flawless'] };
function netFloatChime(game, w, f) {
  if (!f || typeof f.s !== 'string' || !f.s.startsWith(REACT_ICON_MARK)) return;
  const C = NET_FLOAT_CHIME[f.s.slice(REACT_ICON_MARK.length)], p = w && w.player; if (!C || !p) return;
  if (Math.abs(f.x - p.x) > 30 || Math.abs(f.y - (p.y - 60)) > 30) return;   // (someone else's: no chime)
  const k = f.s, now = performance.now(), A = game.netChimeAt = game.netChimeAt || {};
  if (A[k] && now - A[k] < 1500) return; A[k] = now;   // (the same float can come in two snapshots: one chime)
  if (typeof cuePlay === 'function') cuePlay(C[0]);
  if (typeof tipEvent === 'function') tipEvent(game, C[1]);
}
// While a rally keeps a hero safe, a soft green ring sits at their feet and fades as the safety runs out (calm: thin, no
// flash). Drawn for every hero in view whose rally this game ran (yours; on the host also each friend's).
{
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { const r = tf(game, now); drawRallyRings(game, now); return r; };
}
function drawRallyRings(game, now) {
  const w = game.world; if (!w || !w.cam || (game.scene !== 'world' && game.scene !== 'arena')) return;
  const Z = w.zoom || ZOOM;
  for (const a of w.actors) {
    if (a.kind !== 'player' || a.dead || !a.rallyAt) continue;
    const t = now - a.rallyAt; if (t < 0 || t > RALLY.invuln) continue;
    const k = 1 - t / RALLY.invuln, x = (a.x - w.cam.x) * Z, y = (a.y - w.cam.y) * Z, r = (11 + 2 * Math.sin(now / 160)) * Z;
    ctx.save(); ctx.globalAlpha = 0.25 + 0.45 * k; ctx.strokeStyle = '#8fffb0'; ctx.lineWidth = Math.max(1, Z * 0.7);
    ctx.beginPath(); ctx.ellipse(x, y - Z, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

;
// ==== js/foeturns.js ====
'use strict';
// TAKING TURNS: a crowd no longer all swings at once. For each hero (yours and, on the host, each co-op friend's), only the
// FOE_TURNS.max nearest ordinary hostile monsters within FOE_TURNS.r may fight them up close; the others wait in a loose ring
// at about FOE_TURNS.ring px, facing the hero and slowly circling it, and step in when a place frees up (one is defeated, or
// the hero moves). They still cast their spells while they wait (with the spell warning, foewindup.js). Bosses and mini
// bosses always fight and don't take a place; dojo masters, familiars and the training dummy are left alone.
const FOE_TURNS = { max: 3, r: 70, ring: 58, every: 150 };
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (m.ally || m.boss || m.miniBoss || m.dummy || m.riding || m.windup || world.dojo || world.peaceful || foeTurnsRanged(m)) return ai(world, m, dt);
    foeTurnsAssign(world);
    const h = m.turnWait;
    if (!h || h.dead || (m.spell && m.ai && m.ai.cast <= 0)) return ai(world, m, dt);   // (a ready spell still goes off)
    const A = m.ai; A.t -= dt; A.cast -= dt;
    const dx = m.x - h.x, dy = m.y - h.y, d = Math.hypot(dx, dy) || 1;
    m.dir = dirTo(-dx, -dy);
    if (d < FOE_TURNS.ring - 6) { const sp = speedOf(m) * 0.6 * dt / 1000; moveBy(world, m, dx / d * sp, dy / d * sp); setAnim(m, 'walk', true); }
    else if (d > FOE_TURNS.ring + 14) { const sp = speedOf(m) * 0.6 * dt / 1000; moveBy(world, m, -dx / d * sp, -dy / d * sp); setAnim(m, 'walk', true); }
    else {   // in the ring: drift slowly round the hero, each its own way, now and then turning back (a crowd that waits, not statues)
      if (!m.turnSide || (m.turnFlip = (m.turnFlip || rand(2500, 5000)) - dt) <= 0) { m.turnSide = m.turnSide ? -m.turnSide : (Math.random() < 0.5 ? -1 : 1); m.turnFlip = rand(2500, 5000); }
      const sp = speedOf(m) * 0.25 * dt / 1000, x0 = m.x, y0 = m.y; moveBy(world, m, -dy / d * sp * m.turnSide, dx / d * sp * m.turnSide * 0.45);   // (squashed like the ground ellipse)
      if (m.x === x0 && m.y === y0) { m.turnSide = -m.turnSide; setAnim(m, 'idle', true); } else setAnim(m, 'walk', true);   // (blocked: stand, and try the other way next)
      m.dir = dirTo(-dx, -dy);   // (still facing the hero)
    }
  };
}
const foeTurnsRanged = m => m.foeRole === 'archer' || m.foeRole === 'shaman';   // (they fight from range: no place needed)
function foeTurnsAssign(world) {
  const now = performance.now(); if (world.turnsAt && now - world.turnsAt < FOE_TURNS.every) return;
  world.turnsAt = now;
  const heroes = world.actors.filter(a => a.kind === 'player' && !a.dead && (a === world.player || a.netGid));
  const foes = world.actors.filter(a => a.kind === 'monster' && !a.dead && !a.ally && !a.boss && !a.miniBoss && !a.dummy && !foeTurnsRanged(a) && !a.calm);   // (a calm foe, calmfoes.js, won't fight, so it takes no place)
  for (const m of world.actors) if (m.kind === 'monster') m.turnWait = null;   // (calm and ranged ones too, so none keeps an old place)
  const taken = new Set();
  for (const h of heroes) {
    // places are sticky: a foe already fighting this hero (or mid-swing) keeps its place while it stays close, so a place
    // never changes hands in the middle of an attack; the rest go by distance
    const D = m => Math.hypot(m.x - h.x, m.y - h.y), keep = m => m.turnHero === h || m.state === 'attack';
    const near = foes.filter(m => !taken.has(m) && D(m) < FOE_TURNS.r).sort((a, b) => (keep(b) - keep(a)) || D(a) - D(b));
    near.forEach((m, i) => { taken.add(m); if (i >= FOE_TURNS.max) { m.turnWait = h; m.turnHero = null; } else { m.turnWait = false; m.turnHero = h; } });   // (false: fighting this hero, so another hero can't make it wait)
  }
  for (const m of foes) if (!taken.has(m)) m.turnHero = null;
}

;
// ==== js/calmfoes.js ====
'use strict';
// CALM FIELDS: monsters far below a hero leave them alone. When every hero within CALM_FOES.near of an ordinary monster is at
// least level 4 x its tier + CALM_FOES.gap (well past its zone: zone ranks span about 3 tiers, journey.js GUARDIAN_LV steps
// 12 levels), it keeps wandering instead of picking a fight, so walking back through an early zone is quiet. Hit it (any HP
// lost) and it fights as usual. Now and then a calm one near a hero shows a small soft note (♪), so you can tell. Elites, alphas, bosses, mini bosses, familiars and dojo masters are never calm.
const CALM_FOES = { gap: 16, near: 220, hum: 110, every: [4000, 7000] };   // (hum: a calm monster this close to a hero now and then shows a small soft note)
function calmLv(a) {   // a hero's level: yours from your save, a co-op friend's from the profile they joined with (net.js guests), else a.lv
  const G = window.GAME; if (!G) return a.lv || 1;
  if (G.world && a === G.world.player) return (G.profile && G.profile.lv) || 1;
  const F = a.netGid && G.net && G.net.guests && G.net.guests[a.netGid];
  return (F && F.prof && F.prof.lv) || a.lv || 1;
}
{
  const ai = monsterAI;
  // (2026-12-24, the user: "when hitting a box and takes you to another instance and it says survive ... enemies just walk away and never
  // chase the player": a high-level hero was left alone there too. Calm is for walking the open fields, never a rift, the tower, a raid
  // or a black hole, nor for monsters sent at you)
  monsterAI = (world, m, dt) => {
    if (m.ally || m.boss || m.miniBoss || m.elite || m.alphaKey || m.guardian != null || m.dummy || m.aggro || m.hunter || m.evil || world.rift || world.cave || world.dojo || world.peaceful || (typeof SET !== 'undefined' && SET.calm === false)) { m.calm = false; return ai(world, m, dt); }   // (Settings > CALM FIELDS off)
    if (m.provoked || (m.maxHp && m.hp < m.maxHp)) { m.provoked = true; return ai(world, m, dt); }
    const now = performance.now(), C = world.calmHeroes;   // (the heroes, found once a frame and shared by every monster's check)
    const all = C && now - C.at < 8 ? C.list : (world.calmHeroes = { at: now, list: world.actors.filter(a => a.kind === 'player' && !a.dead) }).list;
    const heroes = all.filter(a => !a.dead && Math.hypot(a.x - m.x, a.y - m.y) < CALM_FOES.near);
    const calm = heroes.length > 0 && heroes.every(h => calmLv(h) >= 4 * (m.tier || 0) + CALM_FOES.gap);
    m.calm = calm;
    if (!calm) return ai(world, m, dt);
    if (heroes.some(h => Math.hypot(h.x - m.x, h.y - m.y) < CALM_FOES.hum) && (m.humT = (m.humT == null ? rand(500, 2500) : m.humT) - dt) <= 0) {
      m.humT = rand(...CALM_FOES.every); floatText(world, m.x + rand(-6, 6), m.y - (m.h || 26) * (m.scale || 1) - 24, '♪', '#d8f0c8', 7);   // (just above the name plate: at -6 it sat on the health bar, at -36 it drifted far up)   // (a quiet sign it means no harm)
    }
    const was = world.peaceful; world.peaceful = true;   // (its thinking sees a peaceful world: it wanders, as in town)
    try { return ai(world, m, dt); } finally { world.peaceful = was; }
  };
}

;
// ==== js/combattitles.js ====
'use strict';
// COMBAT TITLES: the newer combat moves count toward titles too (titles.js TITLE_LIST, worn passives in TITLE_PASSIVES).
//   Payback Artist  UNCOMMON  land 150 Paybacks (riposte.js pr.stats.ripostes)
//   Elementalist    RARE      set off 300 element reactions (elemreact.js pr.stats.reactions)
//   Chain Master    RARE      end a combo of 40 hits or more, the ZENONIA!! grade (combopay.js pr.stats.comboBest)
//   Element Sage    RARE      set off every kind of element reaction at least once (elemreact.js pr.stats.react_KIND)
//   Chain Weaver    RARE      finish 100 card chains (cardchain.js pr.stats.chainFinish)
//   Unscathed       UNCOMMON  win 50 Flawless fights: 3 or more foes without losing HP to a hit (flawless.js pr.stats.flawless)
const COMBAT_TITLES = [
  ['payback',      'Payback Artist', 1, 'Land 150 Paybacks',                 pr => [titleStat(pr, 'ripostes'), 150],  ['crit', 'evade']],
  ['elementalist', 'Elementalist',   2, 'Set off 300 element reactions',     pr => [titleStat(pr, 'reactions'), 300], ['mana', 'burst', 'crit']],
  ['chainmaster',  'Chain Master',   2, 'Land a combo of 40 hits or more',   pr => [Math.min(40, titleStat(pr, 'comboBest')), 40], ['frenzy', 'swift', 'brutal']],
  ['elemsage',     'Element Sage',   2, 'Set off every element reaction',    pr => { const K = Object.keys(REACT_CHIME); return [K.filter(k => titleStat(pr, 'react_' + k) > 0).length, K.length]; }, ['mana', 'burst']],
  ['chainweaver',  'Chain Weaver',   2, 'Finish 100 card chains',            pr => [titleStat(pr, 'chainFinish'), 100], ['mana', 'swift']],
  ['unscathed',    'Unscathed',      1, 'Win 50 Flawless fights',            pr => [titleStat(pr, 'flawless'), 50],    ['evade', 'swift']],
];
for (const [id, name, tier, how, prog, pass] of COMBAT_TITLES) {
  if (TITLE_BY[id]) { console.warn('combattitles: title id taken', id); continue; }   // (an id clash would hide the title silently)
  const t = { id, name, tier, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pass;
}
// COMBAT RECORDS: one quiet line at the foot of the STATS page (inventory.js drawStatsPage) with the counts the combat
// titles track: the best combo, Paybacks, element reactions and perfect parries, and under them Flawless fights,
// Rallies, perfect dodges and guard breaks.
{
  const dsp = drawStatsPage;
  drawStatsPage = (game, m, now) => {
    const r = dsp(game, m, now), pr = game.profile;
    const rec = [['COMBO', titleStat(pr, 'comboBest')], ['PAYBACK', titleStat(pr, 'ripostes')], ['REACT', titleStat(pr, 'reactions')], ['PARRY', titleStat(pr, 'parries')]];
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(PAGE_L.x + 16, 284, PAGE_L.w - 32, 0.6);   // (a thin rule over the records)
    ink('COMBAT RECORDS', PAGE_L.x + 16, 292, '#b8ae96', 7);
    const COL = [0, 54, 132, 188, 238];   // (four columns, PAYBACK given the most room; the last ends at the rule's end)
    const rec2 = [['RALLY', titleStat(pr, 'rallies')], ['FLAWLESS', titleStat(pr, 'flawless')], ['DODGE', titleStat(pr, 'perfectDodges')], ['BREAK', titleStat(pr, 'guardBreaks')]];   // (a second row: Rallies, Flawless fights in the wide column, perfect dodges, guard breaks)
    [rec, rec2].forEach((row, r) => row.forEach(([k, v], i) => {
      const x = PAGE_L.x + 16 + COL[i], y = 304 + r * 12, s = v >= 10000 ? Math.floor(v / 1000) + 'k' : v.toLocaleString();
      ink(k, x, y, INK_SOFT, 7); ink(s, PAGE_L.x + 16 + COL[i + 1] - 6, y, INK, 7, 'right');
    }));
    return r;
  };
}

;
// ==== js/foeelite.js ====
'use strict';
// ELITES: now and then a monster in the Wilds is an elite, a little bigger, with twice the health and one trait that changes
// how you fight it. Its name says which ("Swift Mukaka"), and it pays more: double EXP, extra gold and always its own CARD, a rank
// above the monster's (through the game's rare-card gate, defs.js rareGate). A co-op friend sees
// the name and size too (net.js sends label and scale with every monster).
//   SWIFT     half again as fast: it closes in quickly, so time your dashes
//   VAMPIRIC  heals itself by a third of the damage it deals: don't trade blows with it, block or dodge
//   ARMORED   takes 30% less damage, until its guard is broken (foeguard.js)
//   VOLATILE  bursts a moment after it dies: a ring flares where it fell; step out of it
const FELITE = { chance: 0.06, minTier: 1, hp: 2, scale: 1.15, swift: 1.5, vamp: 0.33, armor: 0.7,
  volatile: { wait: 750, r: 42, mul: 1.5 }, exp: 1, gold: 4, cardUp: 1,
  traits: { swift: { name: 'Swift', col: '#9fe8ff' }, vampiric: { name: 'Vampiric', col: '#ff6a8a' }, armored: { name: 'Armored', col: '#c8d0e0' }, volatile: { name: 'Volatile', col: '#ffa040' } } };
// ELITE WEEKEND: on real Saturdays and Sundays (the player's own clock) elites turn up 2.5 times as often, said once a day
const FELITE_WKND = { mul: 2.5, col: '#ffb84a' };
const feliteWeekend = () => { const d = new Date().getDay(); return d === 0 || d === 6; };
const feliteChance = () => FELITE.chance * (feliteWeekend() ? FELITE_WKND.mul : 1);
function foeEliteRoll(world, m) {
  if (m.eliteRoll !== undefined) return m.elite;
  m.eliteRoll = true;
  const ok = m.kind === 'monster' && !m.boss && !m.ally && !m.pet && !m.dummy && !m.hunter && !m.animalBody && !m.netOf && (m.tier || 0) >= FELITE.minTier && !world.dojoRoom && !world.peaceful;
  if (!ok || Math.random() >= feliteChance()) return (m.elite = null);
  const keys = Object.keys(FELITE.traits), t = keys[Math.floor(Math.random() * keys.length)];
  m.elite = t; m.maxHp = Math.round(m.maxHp * FELITE.hp); m.hp = m.maxHp; m.scale = (m.scale || 1) * FELITE.scale;
  m.label = `${FELITE.traits[t].name} ${(SPECIES[m.sp] || {}).name || 'monster'}`;
  return t;
}
// the roll happens the first time it thinks (combat.js monsterAI)
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => { foeEliteRoll(world, m); return ai(world, m, dt); };
}
// SWIFT (combat.js speedOf)
{
  const so = speedOf;
  speedOf = a => so(a) * (a.elite === 'swift' ? FELITE.swift : 1);
}
// ARMORED soaks, VAMPIRIC drinks (combat.js dealDamage)
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (def && def.elite === 'armored' && !(def.fgBroken > 0) && opts && opts.base) opts = { ...opts, base: opts.base * FELITE.armor };
    const hp0 = def ? def.hp : 0, r = dd(world, att, def, opts);
    if (att && att.elite === 'vampiric' && !att.dead && def && def.hp < hp0) {
      const heal = Math.round((hp0 - def.hp) * FELITE.vamp); att.hp = Math.min(att.maxHp, att.hp + heal);
      if (heal > 0) floatText(world, att.x, att.y - (att.h || 26) * (att.scale || 1) - 6, `+${heal}`, FELITE.traits.vampiric.col, 7);
    }
    return r;
  };
}
// the reward, and VOLATILE's last burst (world.js onMonsterKill)
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m); if (!m || !m.elite) return r;
    game.gainExp(killExp(m.tier) * FELITE.exp); gainGold(game, w, m, FELITE.gold);
    floatText(w, m.x, m.y - 40, 'ELITE!', FELITE.traits[m.elite].col, 9);
    if (typeof dailyEvent === 'function') dailyEvent(game, 'bounty');   // the daily bounty contract (daily.js)
    bumpStat('eliteKills');   // (the Elite Hunter titles below; a co-op friend counts it in net.js netKill)
    w.drops.push({ kind: 'card', item: makeCard(typeof variantCardOf === 'function' ? variantCardOf(m.sp, 'elite') : m.sp, rareGate(Math.min(9, (m.tier || 0) + FELITE.cardUp))), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4), elite: true });   // its card, always
    if (m.elite === 'volatile') {
      const V = FELITE.volatile, x = m.x, y = m.y, base = m.atk * V.mul;
      w.rings.push({ x, y, r: V.r, t: 0, col: '#ff6a3a' }, { x, y, r: V.r * 0.5, t: -200, col: '#ffd08a' }); floatText(w, x, y - 20, '!!', '#ff6a3a', 12);
      w.timers.push({ t: V.wait, fn: () => {
        if (game.world !== w) return;
        strike(w, m, x, y, V.r, 0, { base, spell: true, el: 'fire', pop: 120, push: 120 });
        w.rings.push({ x, y, r: V.r, t: 0, col: '#ffa040' }); w.shake = Math.max(w.shake || 0, 3);
        for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; w.particles.push({ x, y: y - 8, vx: Math.cos(an) * 140, vy: Math.sin(an) * 90, t: 0, life: 420, col: i % 2 ? '#ffa040' : '#ffe08a', size: 2, drag: 0.9 }); }
        if (typeof SFX !== 'undefined') SFX.crush();
      } });
    }
    return r;
  };
}
// ELITE HUNTER and ELITE SLAYER: titles for elites brought down (titles.js), each kill counted for every hero in the party
const FELITE_TITLES = [
  { id: 'elitehunter', name: 'Elite Hunter', tier: 1, how: 'Defeat 10 elite monsters', need: 10, pas: ['crit', 'swift'] },
  { id: 'eliteslayer', name: 'Elite Slayer', tier: 3, how: 'Defeat 100 elite monsters', need: 100, pas: ['brutal', 'crit', 'unstop'] },
];
for (const T of FELITE_TITLES) { const t = { id: T.id, name: T.name, tier: T.tier, how: T.how, prog: pr => [titleStat(pr, 'eliteKills'), T.need] }; TITLE_LIST.push(t); TITLE_BY[T.id] = t; TITLE_PASSIVES[T.id] = T.pas; }
// SEEING ELITES: a ring in its trait's colour under every elite, a toast the first time one comes near ("Elite nearby: Swift
// Mukaka"), and, while one within reach is off the screen, a small arrow at the edge in its colour with how far it is. A co-op
// friend's copy of a monster carries no .elite, only its name, so the name's first word is read too.
const FELITE_SEE = { near: 260, reach: 640 };
function eliteTrait(a) {
  if (!a || a.kind !== 'monster' || a.dead || a.ally) return null;
  if (a.elite) return a.elite;
  const w = a.label && a.label.split(' ')[0]; for (const k in FELITE.traits) if (FELITE.traits[k].name === w) return k;
  return null;
}
{
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const t = eliteTrait(a);
    if (t && !a.away && !a.riding) {
      const col = FELITE.traits[t].col, s = a.scale || 1, pulse = 0.55 + 0.25 * Math.sin(now / 180);
      ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 1, 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = pulse * 0.25; ctx.fillStyle = col; ctx.fill(); ctx.restore();
    }
    return da(a, now, opts);
  };
}
const FELITE_SEEN = new Set();   // (by a stable key, not the object: a co-op friend's copies of monsters are rebuilt now and then)
const actorKey = a => (a.netId != null ? 'n' + a.netId : 'i' + a.id);
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    const G = window.GAME, p = world && world.player; if (!G || G.world !== world || !p || !world.overworld || !world.cam || G.menu) return r;
    if (feliteWeekend() && G.profile && G.profile.eliteWkd !== dayNo() && typeof regionAt === 'function' && (regionAt(p.x) || {}).zone >= 0) {
      G.profile.eliteWkd = dayNo(); G.toast('ELITE WEEKEND! Elites roam far more often today: hunt them for cards and the Bounty', FELITE_WKND.col);
    }
    let best = null, bd = FELITE_SEE.reach;
    for (const a of world.actors) {
      const t = eliteTrait(a); if (!t) continue;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d < FELITE_SEE.near && !FELITE_SEEN.has(actorKey(a))) { FELITE_SEEN.add(actorKey(a)); G.toast(`Elite nearby: ${a.label || FELITE.traits[t].name}`, FELITE.traits[t].col); }
      const Z = world.zoom || ZOOM, sx = (a.x - world.cam.x) * Z, sy = (a.y - world.cam.y) * Z;
      if (sx > 20 && sx < VW - 20 && sy > 30 && sy < VH - 60) continue;   // (on screen: its ring is enough)
      if (d < bd) { bd = d; best = { a, t, sx, sy }; }
    }
    if (best) {
      resetView();
      const col = FELITE.traits[best.t].col, cx = VW / 2, cy = VH / 2, an = Math.atan2(best.sy - cy, best.sx - cx), m = 62;   // (m: well inside the story's gold arrow, so the two never sit on each other)
      const k = Math.min((VW / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (VH / 2 - 56) / Math.abs(Math.sin(an) || 1e-6));
      const ax = cx + Math.cos(an) * k, ay = Math.max(m + 30, Math.min(VH - 70, cy + Math.sin(an) * k));
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now / 160);
      ctx.fillStyle = col; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      text(`ELITE ${Math.round(bd / T)}`, ax - Math.cos(an) * 16, ay - Math.sin(an) * 12, col, 6);
    }
    return r;
  };
}

;
// ==== js/cards.js ====
'use strict';
// Card faces: rank-coloured frame, name plate, art window, rank footer and a rank shield badge. The card back is the user's artwork (assets/card_back.png, built by tools/build_card_back.py).

const RANK_STYLE = [
  { title: 'WEAK',      frame: ['#8a7d70', '#5a4e44'], edge: '#3a302a', tag: '#6e6258', tagText: '#e8dcc8', art: ['#4a3e34', '#2a221c'], banner: '#9a8a78', bannerText: '#2a201a', fx: 'rust' },
  { title: 'NOVICE',    frame: ['#c88a58', '#7a4a2a'], edge: '#4a2a16', tag: '#b06a3a', tagText: '#ffe0c0', art: ['#4a3020', '#24160c'], banner: '#d08a5a', bannerText: '#3a1a0a', fx: 'stone' },
  { title: 'COMMON',    frame: ['#c8ccd4', '#6a707c'], edge: '#3a3e48', tag: '#9aa0ac', tagText: '#1a1c22', art: ['#3a3e46', '#1e2026'], banner: '#b8bcc6', bannerText: '#1a1c22', fx: 'steel' },
  { title: 'UNCOMMON',  frame: ['#7ad08a', '#2a6a3a'], edge: '#163a20', tag: '#4aa05a', tagText: '#e8ffe8', art: ['#2a4a30', '#122016'], banner: '#8ad49a', bannerText: '#0e2a14', fx: 'rivets' },
  { title: 'RARE',      frame: ['#6ab0ff', '#1e4ab0'], edge: '#0e2260', tag: '#3a7ae0', tagText: '#e8f4ff', art: ['#1a2a5a', '#0a1028'], banner: '#5a90e8', bannerText: '#08163a', fx: 'sapphire' },
  { title: 'LEGENDARY', frame: ['#ffe080', '#c88a1a'], edge: '#6a3a08', tag: '#ffc83a', tagText: '#5a1a00', art: ['#6a1a14', '#2a0806'], banner: '#ffcf5a', bannerText: '#5a1a00', fx: 'fire' },
  { title: 'MYTHIC',    frame: ['#9a6ad8', '#3a1e6a'], edge: '#1a0a36', tag: '#6a3ab0', tagText: '#f0e0ff', art: ['#2a1a50', '#0e0820'], banner: '#7a4ac8', bannerText: '#f0e0ff', fx: 'stars' },
  { title: 'ASCENDED',  frame: ['#f0e0ff', '#9a6ad8'], edge: '#4a2a7a', tag: '#d0b0ff', tagText: '#3a1a6a', art: ['#4a2a7a', '#1a0e36'], banner: '#c8a8f8', bannerText: '#2a0e5a', fx: 'feathers' },
  { title: 'DIVINE',    frame: ['#ffd45a', '#5a2a9a'], edge: '#2a0e4a', tag: '#3a1a6a', tagText: '#ffd45a', art: ['#2a1450', '#0a0418'], banner: '#4a2280', bannerText: '#ffd45a', fx: 'cosmic' },
  { title: 'APEX MYTHIC', frame: null, edge: '#1a1030', tag: '#ffffff', tagText: null, art: ['#2a1a50', '#0a0620'], banner: null, bannerText: '#ffffff', fx: 'prism' },
];

const holo = (now, k = 0) => `hsl(${(now / 5 + k * 40) % 360},100%,68%)`;
function holoGrad(x, y, w, h, now) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${(now / 5 + i * 60) % 360},95%,${i % 2 ? 72 : 60}%)`);
  return g;
}
function cardRR(x, y, w, h, r) { rrect(ctx, x, y, w, h, r); }

// Shared sparkle (4-point gleam)
function gleam(x, y, s, col, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.22, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.22, y); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y + s * 0.22); ctx.lineTo(x + s, y); ctx.lineTo(x, y - s * 0.22); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- front
// A clean, static card face: a metal frame in the rank colour, a name plate, the monster standing in an
// element-lit window, the rank title with rank pips, and a shield badge with the rank letter.
// Nothing on the face moves; rarity reads from colour, badge, pips and (A and up) a steady glow.
const PRISM = ['#ff6a6a', '#ffb84a', '#fff06a', '#6aff8a', '#5ac8ff', '#8a6aff', '#ff6ad8'];
const rankSolid = t => RANK_COL[t] === 'rainbow' ? '#e8e0ff' : RANK_COL[t];
// C9 (2026-11-27): prismGrad() removed here, it was never called.
function shade(hex, k) {   // k > 0 lightens toward white, k < 0 darkens
  const n = parseInt(hex.slice(1), 16), f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

const EL_GLYPH = { fire: '✹', ice: '❄', lightning: '⚡', earth: '◆', wind: '≋', dark: '☾', poison: '☣', holy: '✚' };
const CARD_ASPECT = 0.72;
function cardFit(x, y, w, h) {   // the card keeps its proportions inside the given box
  let cw = w, ch = w / CARD_ASPECT;
  if (ch > h) { ch = h; cw = h * CARD_ASPECT; }
  return { x: x + (w - cw) / 2, y: y + (h - ch) / 2, w: cw, h: ch };
}
// text shrunk to fit a width (never below `min`)
// card display fonts: the game's own bundled Fredoka first (assets/fonts, loaded by core.js), so a phone draws the same letters as
// the PC; Impact and Bahnschrift are Windows-only, and Android fell back to a plain font (2026-11-27, improvement list E4)
const CARD_NUM = '"Fredoka", Impact, "Arial Narrow Bold", sans-serif';
const CARD_TITLE = '"Fredoka", Bahnschrift, "Segoe UI", sans-serif';
// READABLE CARD TEXT (2026-11-27, improvement list E4): card words shrank to fit down to ~3 px. Now text the card asks for at 5.5 px
// or more (a card at popup size) is drawn at 7 px at least, and a fit never shrinks it below 7; a word too long even then ends in '…'.
// Tiny thumbnails (asked below 5.5 px) keep their old sizes.
const CARD_MIN_PX = 7, CARD_LIFT_FROM = 5.5;
const cardLift = s => (s >= CARD_LIFT_FROM ? Math.max(CARD_MIN_PX, s) : s);
// cut a string with '…' until measure(str) fits maxW
function cardEllip(str, maxW, measure) {
  str = String(str); if (measure(str) <= maxW) return str;
  let s = str; while (s.length > 1 && measure(s + '…') > maxW) s = s.slice(0, -1).trimEnd();
  return s + '…';
}
// fit for the ct() helper: the size to draw (lifted, never below 7 when lifted) and the string, cut with '…' if it still overflows
function cardFitCt(str, maxW, size, bold = true) {
  const L = cardLift(size), f = fitSize(str, maxW, L, Math.min(L, CARD_MIN_PX));
  return { s: f, str: ctw(str, f, bold) > maxW ? cardEllip(str, maxW, q => ctw(q, f, bold)) : str };
}
function fitText(str, cx, cy, maxW, size, col, min = 3.6, weight = 800, align = 'center', stroke = true, family = FONT) {
  // card text may go smaller than the UI font's 8 px floor (the canvas is drawn at 2x, so 4 px stays crisp)
  const px = v => v * 1.1;
  // (2026-11-27, improvement list E4) lifted to 7 px on normal-size cards; the fit stops at 7, then words get '…' (numbers may still shrink)
  let s = cardLift(size); const floor = Math.max(min, Math.min(s, CARD_MIN_PX));
  str = String(str);
  ctx.font = `${weight} ${px(s)}px ${family}`;
  while (s > floor && ctx.measureText(str).width > maxW) { s -= 0.25; ctx.font = `${weight} ${px(s)}px ${family}`; }
  if (ctx.measureText(str).width > maxW) {
    if (family === CARD_NUM || /^[\d\s.,+%×⚔💧\-]*$/.test(str)) { while (s > min && ctx.measureText(str).width > maxW) { s -= 0.25; ctx.font = `${weight} ${px(s)}px ${family}`; } }
    else str = cardEllip(str, maxW, q => ctx.measureText(q).width);
  }
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.8, px(s) / 4.5); ctx.strokeStyle = 'rgba(6,4,12,0.9)'; ctx.strokeText(str, cx, cy); }
  ctx.fillStyle = col; ctx.fillText(str, cx, cy);
}
function cardElement(c) {
  if (c.fusion) { const sp = fusionSpells(c)[0]; return sp ? sp.el : 'holy'; }
  return cardSpell(c).el;
}
// Card face after the Digimon TCG look: FULL-ART and colour-themed by the card's element.
//   • the monster fills the card, huge and outlined in white, over a burst of light, speed lines and bold energy
//     slashes in the element's colour that run right out to the edges
//   • top-left: a round emblem with the rank letter, and under it a gold MP medallion on a side tab
//   • top-right: the POWER in gold Impact numerals on an angled stat plate; top-centre: a type pill
//   • a translucent effect band with dark pill labels for the passives, a bold name bar in the element colour
//     (rank block on the left, card number and rarity on the right), and a light spell panel at the foot
//   • rank shows in the emblem, the stars, the frame (silver → gold → violet → prism) and, from A up, a foil sheen
// Smaller cards keep the full art, emblem, power and name bar and drop the text panels.
// The name's metal climbs with the rank: stone F, copper E, silver D, emerald C, sapphire B, gold A, amethyst S,
// pearl-crystal SS, divine gold on violet SSS, and a living prism for SSS+. [top, middle, bottom, outline, depth]
const NAME_METAL = [
  ['#f0f0f0', '#b4b4b4', '#707070', '#262626', '#121212'],
  ['#ffe2c8', '#e0905c', '#8a4620', '#3a1606', '#200a02'],
  ['#ffffff', '#ccd4e0', '#7a8496', '#20242e', '#0e1016'],
  ['#ecffec', '#5ede70', '#1a7a2c', '#0a2a10', '#041406'],
  ['#ecf6ff', '#52a2ff', '#1a3cae', '#08143c', '#040a20'],
  ['#fffbe2', '#ffd446', '#c47a0e', '#4a2000', '#2a1000'],
  ['#faeaff', '#bc7cff', '#5a28b4', '#1e0a42', '#100422'],
  ['#ffffff', '#e4d6ff', '#9c7ede', '#3a2a6c', '#1e1440'],
  ['#ffffff', '#ffe474', '#e0a01c', '#3a0e6c', '#220648'],
  null,
];
function cardNameText(str, cx, cy, maxW, size, t, now) {
  ctx.save();
  // (NATIVE RESOLUTION 2026-11-28: RES_LOOK, the 2x this spacing was tuned at, so titles look the same at any RES)
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * (size < 6 ? 0.02 : 0.06) * RES_LOOK}px`;
  let fs = size;
  const set = () => { ctx.font = `700 ${fs * 1.1}px ${CARD_TITLE}`; };
  // (2026-11-27, improvement list E4) the name stops shrinking at 7 px (or its asked size, if smaller); a longer name ends in '…'
  const floor = Math.min(fs, CARD_MIN_PX);
  set(); while (fs > floor && ctx.measureText(str).width > maxW) { fs -= 0.2; set(); }
  str = cardEllip(str, maxW, q => ctx.measureText(q).width);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillText(str, cx + fs * 0.06, cy + fs * 0.12);   // soft drop
  ctx.lineWidth = Math.max(1, fs * 0.26); ctx.strokeStyle = '#04030a'; ctx.strokeText(str, cx, cy);
  const NM = NAME_METAL[t], half = ctx.measureText(str).width / 2;
  let g;
  if (!NM) { g = ctx.createLinearGradient(cx - half, 0, cx + half, 0); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${(now / 6 + i * 55) % 360},100%,${i % 2 ? 80 : 70}%)`); }
  else { g = ctx.createLinearGradient(0, cy - fs * 0.5, 0, cy + fs * 0.5); g.addColorStop(0, NM[0]); g.addColorStop(0.55, NM[1]); g.addColorStop(1, shade(NM[1].length === 7 ? NM[1] : '#ffffff', -0.12)); }
  ctx.fillStyle = g; ctx.fillText(str, cx, cy);
  ctx.restore();
}
const EL_THEME = {   // card colour per element: [main, light, dark]
  fire: ['#ff6a2a', '#ffd0a0', '#7a1a04'], ice: ['#4ab8ff', '#d8f2ff', '#0a3a7a'], lightning: ['#ffd21a', '#fff6b0', '#7a5a00'],
  earth: ['#c8843a', '#f4dcb0', '#5a2e0a'], wind: ['#3ad88a', '#d0ffe4', '#0a5a30'], dark: ['#9a5ae8', '#e8d0ff', '#2a0a5a'],
  poison: ['#7ad83a', '#e4ffc8', '#2a5a0a'], holy: ['#ffe28a', '#fffbe8', '#8a6a1a'],
};
// THE TRADING-CARD FRAMES (assets/card_frame_*.png, cut from the user's artwork; laid out like a TCG monster card):
// one frame per rarity — worn iron (F–D), steel (C–B), gold and crimson (A–S), obsidian and gold (SS–SSS+). Every
// slot is measured in the frame's own 230 × 347 pixels; the card's monster, name, element, rank, spell, passives and
// stats are laid into them. Used for the larger cards (the info popup, the summon reveal, fusion); small icons keep
// the compact card.
const CARD_FRAMES = [
  { src: 'assets/card_frame_common.png', ink: '#2a2014', soft: '#3e2f1c', line: 'rgba(60,40,20,0.35)' },
  { src: 'assets/card_frame_rare.png',   ink: '#eef2f8', soft: '#b8c4d4', line: 'rgba(220,230,245,0.25)' },
  { src: 'assets/card_frame_epic.png',   ink: '#fff2d8', soft: '#e8d0a0', line: 'rgba(255,230,180,0.25)' },
  { src: 'assets/card_frame_legend.png', ink: '#f4ecff', soft: '#c8b8e8', line: 'rgba(220,200,255,0.25)' },
];
// (2026-12-19, the user: "the wording top isnt centered and the element circle isnt either") measured from each frame's pixels:
// nameMid/nameW, the name plate's open middle between its corner flourishes (plate x 18-178, flourishes end at 36 and start at 161);
// sock, each frame's element socket [centre x, centre y, radius] in CARD_FRAMES order (iron, steel, gold, obsidian)
const CF = { W: 230, H: 347, name: [26, 17, 178, 39], nameMid: 99, nameW: 124, rankY: 47, rankLab: [134.5, 30], rankVal: [171, 32], orb: [199, 29, 15],
  sock: [[199.3, 29.8, 15.2], [200, 29.1, 14.2], [200.2, 29.3, 13.7], [199.6, 29.2, 14]], rank: [124, 44, 210, 52], art: [57, 65, 173, 179], type: [24, 194, 208, 206], fx: [24, 213, 206, 296], fx2: [24, 296, 140, 326], pow: [146, 300, 177, 312], mp: [180, 300, 211, 312], cd: [146, 315, 211, 327] };
// small card text: the game's text never draws below 8 px, so smaller sizes are drawn at 8 and scaled down
// (ct draws, ctw measures — both true to the size asked for)
const ctw = (str, size, bold = true) => size >= 7.3 ? textW(str, size, bold) : textW(str, 8, bold) * size / 8;
function ct(str, x, y, col, size, align = 'center', bold = true) {
  if (size >= 7.3) return text(str, x, y, col, size, align, bold);
  const s = size / 8; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); text(str, 0, 0, col, 8, align, bold); ctx.restore();
}
// dark words on the common frame's tan box: no outline, which would clog them
function cardInk(str, x, y, col, size) {
  if (size >= 7.3) { drawPix(pixText(String(str), fontPx(size), 700, [col, col, col], null), x, y, 'left'); return; }
  const s = size / 8; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawPix(pixText(String(str), fontPx(8), 700, [col, col, col], null), 0, 0, 'left'); ctx.restore();
}
const fitSize = (str, maxW, size, min = 2.8) => { let f = size; while (f > min && ctw(str, f) > maxW) f -= 0.2; return f; };   // the largest size that fits
const cardFrameOf = t => CARD_FRAMES[t >= 7 ? 3 : t >= 5 ? 2 : t >= 3 ? 1 : 0];
function wrapLines(str, maxW, size, bold = false) {   // split text into lines that fit maxW (measured in the weight it will be drawn in)
  const words = trSplit(str), sp = trSp(), out = []; let line = '';
  for (const wd of words) { const tryL = line ? line + sp + wd : wd; if (ctw(tryL, size, bold) > maxW && line) { out.push(line); line = wd; } else line = tryL; }
  if (line) out.push(line); return out;
}
const CARD_STILL = 900;
function drawCardFrameArt(c, x0, y0, w0, h0, now, opt) {
  const F = cardFrameOf(c.tier), im = img(F.src); if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * CF.H / CF.W; if (h > h0) { h = h0; w = h0 * CF.W / CF.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / CF.W, B = r => [x + r[0] * k, y + r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k];
  const t = c.tier, el = cardElement(c), E = EL_THEME[el] || EL_THEME.holy, sp = c.fusion ? null : cardSpell(c), pow = c.fusion ? fusionPower(c) : spellPow(sp);
  const detail = w >= 100, col = rankColor(t, now), solid = col[0] === '#' ? col : rankSolid(t);
  ctx.save();
  if (opt.dim) ctx.globalAlpha = 0.45;
  // the frame, glowing in its rank's colour from A up (and white when picked)
  ctx.save(); ctx.shadowColor = opt.sel ? 'rgba(255,255,255,0.9)' : t >= 5 ? (t === 9 ? holo(now) : solid) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (opt.sel ? 8 : t >= 5 ? 5 + (t - 5) * 1.5 : 3) * RES; ctx.shadowOffsetY = opt.sel || t >= 5 ? 0 : 1.5 * RES;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h); ctx.restore();
  // the art window: the element's light behind the monster
  { const [ax, ay, aw, ah] = B(CF.art);
    ctx.save(); ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
    const bg = ctx.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.05, ax + aw / 2, ay + ah / 2, aw * 0.75); bg.addColorStop(0, E[1]); bg.addColorStop(0.45, E[0]); bg.addColorStop(1, E[2]);
    ctx.globalAlpha = (opt.dim ? 0.45 : 1) * 0.9; ctx.fillStyle = bg; ctx.fillRect(ax, ay, aw, ah); ctx.globalAlpha = opt.dim ? 0.45 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(ax + aw / 2, ay + ah * 0.86, aw * 0.3, ah * 0.06, 0, 0, Math.PI * 2); ctx.fill();   // the ground it stands on
    if (c.fusion) { const parts = c.fusion.slice(0, 3); parts.forEach((q, i) => monsterPreview(cardIconSpecies(q), ax + i * aw / parts.length, ay + ah * 0.08, aw / parts.length, ah * 0.84, q.tier, now, 'idle', 3)); }
    else monsterPreview(c.sp, ax + aw * 0.06, ay + ah * 0.05, aw * 0.88, ah * 0.86, t, now, 'idle', 3);
    if (t === 9) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.fillStyle = holo(now); ctx.fillRect(ax, ay, aw, ah); }   // SSS+: a holographic sheen
    ctx.restore(); }
  // the name, in the card-title lettering, on its bar (opt.bare: none of the card's words, for a card too small to read them)
  if (!opt.bare) { const [, ny, , nh] = B(CF.name), mid = x + CF.nameMid * k, room = CF.nameW * k; cardNameText(cardName(c), mid, ny + nh / 2, room, Math.max(4.5, 15 * k), t, now); }   // centred on the card (in line with the art), clear of the orb
  // the element orb (none on a bare card, the user: "remove the element from top right of card")
  // (2026-12-19, the user: "the element circle color looks like an eye sore... the color doesnt blend with the game/card"; picked
  // mock-up 2, "the outer rim of the coin dont add that", then "can see a film around the element... remove that film") nothing is
  // painted over the frame's own socket: only the element's symbol, in the element's colour with its soft glow, centred on the socket
  // measured for this frame.
  if (!opt.bare) { const fi = Math.max(0, CARD_FRAMES.indexOf(F)), S = CF.sock[fi], ox = x + S[0] * k, oy = y + S[1] * k;
    ctx.save(); ctx.shadowColor = E[0]; ctx.shadowBlur = 3 * k * RES; ct(c.fusion ? '✦' : EL_GLYPH[el] || '•', ox, oy + 0.4, E[1], Math.max(4, 13 * k)); ctx.restore(); }
  // the rank strip: the rank in its colour, set right
  // (opt.noRank: no rank, for the cards flying from the fusion circle, layerswords.js)
  // (2026-12-19, the user: "card rank is ontop of the circle", then "there is 2 colum 1 should say rank and on the left should be the
  // cards rank", then "left says rank right says the cards rank") the rank plate has two cells split by a divider tick at frame x 151:
  // the left cell (dark inside x 118-151, y 44-50) says RANK (or LEVEL), the right cell (x 153-189, up to where the socket ring cuts in)
  // holds the card's rank (SSS+, or a level card's level). Each is centred in its cell; measured on all four frames.
  if (!opt.noRank && !opt.bare) { const [, ry, , rh] = B(CF.rank), lab = c && c.hl ? 'LEVEL' : 'RANK', val = c && c.hl ? String(c.hl.lv || 1) : RANKS[t];
    const cy = y + CF.rankY * k, fs = Math.min(rh * 0.78, 6.2 * k);
    const V = cardFitCt(val, CF.rankVal[1] * k, fs); ct(V.str, x + CF.rankVal[0] * k, cy, col, V.s);
    const L = cardFitCt(lab, CF.rankLab[1] * k, fs); ct(L.str, x + CF.rankLab[0] * k, cy, F.ink === '#2a2014' ? '#f0e8d8' : F.ink, L.s); }
  // the type line: [ element ] and the spell's name
  if (!opt.bare) { const [tx, ty, tw, th] = B(CF.type), base = Math.max(3.4, 7.6 * k);
    let line = c.fusion ? `[ FUSION · ${c.fusion.length} cards ]` : `[ ${ELEMENTS[sp.el].name} / ${sp.sup ? sp.sup.label : ARCH[sp.arch].name} ]  ${sp.name}`;
    // (the "too long" test at the smallest size the line may now take: 7 px on a popup-size card, improvement list E4)
    if (sp && ctw(line, Math.min(cardLift(base), CARD_MIN_PX)) > tw - 8 * k) line = `[ ${ELEMENTS[sp.el].name} ] ${sp.name}`;   // too long even small: drop the spell's kind
    // (2026-11-27, improvement list E4) at least 7 px on a popup-size card; a line too long then ends in '…'
    const F7 = cardFitCt(line, tw - 8 * k, base); ct(F7.str, tx + 4 * k, ty + th / 2 + 0.3, F.ink === '#2a2014' ? '#f0e8d8' : F.ink, F7.s, 'left'); }
  // the effect box: the spell, then each passive, wrapped to fit (only on the larger cards)
  if (detail && !opt.bare) {
    // a card with many passives shows them short (the effect alone, in the bright ink) in bigger type; Details has the rest
    const pvs = cardPassives(c), many = pvs.length >= 3, short = sp && (sp.sup ? `${sp.name}: ${sp.desc}.` : SPECIES[c.sp].spell.short);
    const [fx, fy, fw] = B(CF.fx), [, , f2w] = B(CF.fx2), sz = cardLift(Math.max(many ? 5.6 : 4, 9 * k)), lh = sz * 1.25, tan = F.ink === '#2a2014'; let ly = fy + 4 * k + sz / 2;
    const bottom = y + CF.fx2[3] * k - sz / 2, put = (str, colr, indent = 0) => {
      for (const L of wrapLines(str, (ly > y + CF.fx[3] * k ? f2w : fw) - 10 * k - indent, sz, tan)) { if (ly > bottom) return; if (tan) cardInk(L, fx + 4 * k + indent, ly, colr, sz); else ct(L, fx + 4 * k + indent, ly, colr, sz, 'left', false); ly += lh; }   // (the tan box's ink is bold: measured bold, or lines ran off the box)
    };
    if (sp) { put(short || `${sp.name}: ${sp.formText || `${cap(ARCH[sp.arch].desc)}.`}${sp.desc ? ' ' + sp.desc + '.' : ''}`, F.ink); ly += lh * 0.25; }
    ctx.fillStyle = F.line; ctx.fillRect(fx + 4 * k, ly - lh * 0.6, fw - 8 * k, Math.max(0.6, k * 0.8));
    for (const pv of pvs) { const fxt = PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)); put(many ? `◆ ${fxt}` : `◆ ${passiveName(pv)} — ${fxt}`, many ? F.ink : F.soft, 0); }
  }
  // the stat plate: power, MP, and the cooldown
  // (2026-11-27, improvement list E4) the stats reach 7 px on a popup-size card, fitted to their boxes
  if (!opt.bare) { const st = (r, str, colr) => { const [sx, sy, sw, sh] = B(r), F7 = cardFitCt(String(str), sw - 1, Math.max(3.6, 8 * k)); ct(F7.str, sx + sw / 2, sy + sh / 2 + 0.3, colr, F7.s); };
    st(CF.pow, sp && sp.stat ? pow : `⚔${pow}`, '#ffe2b0'); st(CF.mp, c.fusion ? 'FUSE' : `💧${sp.mp}`, '#c8ecff'); if (sp) st(CF.cd, `CD ${(sp.cd / 1000).toFixed(1)}s`, '#e0e0e8'); }
  if (opt.badge) { const gx = x + w - 10 * k, gy = y + 10 * k; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(gx, gy, Math.max(4, 8 * k), 0, Math.PI * 2); ctx.fill(); ct(opt.badge, gx, gy + 0.3, '#2a1404', Math.max(4, 8 * k)); }
  ctx.restore();
  return true;
}
function drawCardFront(c, x0, y0, w0, h0, now, opt = {}) {
  now = CARD_STILL;   // every card is a still image: glow, sheen, sprite and rainbow rank held at one moment
  if (w0 < 70 || opt.small) { drawTFCard(c, x0, y0, w0, h0, now, opt); return; }   // every small card, on every screen, wears the mini frame
  if (drawCardFrameArt(c, x0, y0, w0, h0, now, opt)) { if (c.sun) drawSunRim(x0, y0, w0, h0, CF.H / CF.W); return; }   // the trading-card frame on the larger cards
  const t = c.tier, S = RANK_STYLE[t], { x, y, w, h } = cardFit(x0, y0, w0, h0);
  const u = w / 100, small = w < 70, tiny = w < 46, detail = !!opt.detail && h > 150;
  const el = cardElement(c), E = EL_THEME[el] || EL_THEME.holy, [ec, el2, ed] = E, prism = t === 9;
  const R = Math.max(2, 4.5 * u), sp = c.fusion ? null : cardSpell(c), pow = c.fusion ? fusionPower(c) : spellPow(sp);
  ctx.save();
  // ---- outer glow / shadow
  ctx.save();
  ctx.shadowColor = opt.sel ? 'rgba(255,255,255,0.95)' : t >= 5 ? (prism ? holo(now) : rankSolid(t)) : 'rgba(10,4,0,0.65)';
  ctx.shadowBlur = (opt.sel ? 8 : t >= 5 ? 5 + (t - 5) * 1.6 : 3) * RES; ctx.shadowOffsetY = (opt.sel || t >= 5 ? 0 : 1.5) * RES;
  ctx.fillStyle = ed; cardRR(x, y, w, h, R); ctx.fill();
  ctx.restore();
  ctx.save(); cardRR(x, y, w, h, R); ctx.clip();
  // ---- full-art background: element light burst, speed lines, energy slashes
  const cx = x + w * 0.52, cy = y + h * 0.36;
  const bg = ctx.createRadialGradient(cx, cy, 1, cx, cy, h * 0.8);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.12, el2); bg.addColorStop(0.45, ec); bg.addColorStop(1, ed);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.translate(cx, cy);
  for (let i = 0; i < 28; i++) {   // speed lines radiating from the burst
    const a = i * Math.PI * 2 / 28 + (i % 3) * 0.04, len = h * (0.9 + (i % 4) * 0.1), wd = (i % 2 ? 0.012 : 0.025) * len;
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.18)' : hexA(el2, 0.35);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * w * 0.12, Math.sin(a) * w * 0.12);
    ctx.lineTo(Math.cos(a - wd / len) * len, Math.sin(a - wd / len) * len); ctx.lineTo(Math.cos(a + wd / len) * len, Math.sin(a + wd / len) * len); ctx.fill();
  }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';   // bold diagonal energy slashes
  for (const [px, py, len, th, a] of [[0.15, 0.55, 1.1, 0.07, -0.55], [0.7, 0.2, 0.9, 0.045, -0.55], [0.85, 0.6, 0.8, 0.03, -0.55]]) {
    ctx.save(); ctx.translate(x + px * w, y + py * h); ctx.rotate(a);
    const sg = ctx.createLinearGradient(-len * w / 2, 0, len * w / 2, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-len * w / 2, 0); ctx.lineTo(len * w / 2, -th * w); ctx.lineTo(len * w / 2, th * w * 0.2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // ---- the monster, huge, outlined in white with a drop shadow
  const mTop = y + h * (small ? 0.1 : 0.11), mH = h * (small ? 0.5 : detail ? 0.4 : 0.5);
  ctx.save();
  ctx.filter = `drop-shadow(0 0 ${Math.max(0.6, 1 * u)}px #ffffff) drop-shadow(0 0 ${Math.max(0.4, 0.6 * u)}px #ffffff) drop-shadow(${1.4 * u}px ${2 * u}px ${1.5 * u}px rgba(0,0,0,0.55))`;
  if (c.fusion) {
    const parts = c.fusion.slice(0, 3);
    parts.forEach((p, i) => monsterPreview(cardIconSpecies(p), x + w * 0.04 + i * w * 0.92 / parts.length, mTop + mH * 0.08, w * 0.92 / parts.length, mH * 0.9, p.tier, 0, 'idle', 8));
  } else monsterPreview(c.sp, x + w * 0.06, mTop, w * 0.88, mH, t, 0, 'idle', 8);
  ctx.restore();
  // foil + sparkles for high ranks
  if (t >= 5) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createLinearGradient(x, y, x + w, y + h);
    fg.addColorStop(0.2, 'rgba(255,255,255,0)'); fg.addColorStop(0.38, prism ? 'rgba(255,140,255,0.2)' : 'rgba(255,255,255,0.14)');
    fg.addColorStop(0.46, 'rgba(140,230,255,0.2)'); fg.addColorStop(0.54, 'rgba(255,240,150,0.16)'); fg.addColorStop(0.7, 'rgba(255,255,255,0)');
    ctx.fillStyle = fg; ctx.fillRect(x, y, w, h); ctx.restore();
  }
  if (t >= 7) { const r = rng(t * 31 + (c.sp ? parseInt(c.sp, 10) || 7 : 7)); for (let i = 0; i < 8; i++) gleam(x + r() * w, y + r() * h * 0.6, Math.max(1, (1.4 + r() * 2.2) * u), '#ffffff', 0.9); }
  // ---- top-left: rank emblem + MP medallion on a side tab
  const er = Math.max(4, 10 * u), ex = x + er + 2.2 * u, ey = y + er + 2.2 * u;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, er + 1.2 * u, 0, Math.PI * 2); ctx.fill();
  const rg = ctx.createLinearGradient(0, ey - er, 0, ey + er); rg.addColorStop(0, el2); rg.addColorStop(1, ec);
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0e1a3a'; ctx.beginPath(); ctx.arc(ex, ey, er * 0.74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = prism ? holo(now) : '#ffd860'; ctx.lineWidth = Math.max(0.6, 1 * u); ctx.beginPath(); ctx.arc(ex, ey, er * 0.74, 0, Math.PI * 2); ctx.stroke();
  fitText(rankStr(c, t), ex, ey + 0.6, er * 1.3, Math.max(4.4, er * 1.05), prism ? holo(now) : '#ffd860', 3, 400, 'center', true, CARD_NUM);
  if (sp && !tiny) {
    const mx = x + 9 * u, my = ey + er + 10 * u, mr = Math.max(3.4, 7 * u);
    ctx.fillStyle = 'rgba(14,26,58,0.88)'; ctx.beginPath(); ctx.moveTo(x, my - mr - 1.5 * u); ctx.lineTo(mx + mr * 0.4, my - mr - 1.5 * u); ctx.arc(mx, my, mr + 1.5 * u, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x, my + mr + 1.5 * u); ctx.closePath(); ctx.fill();
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, 0.3, mx, my, mr);
    mg.addColorStop(0, '#fff6c8'); mg.addColorStop(0.5, '#ffd23f'); mg.addColorStop(1, '#a8661c');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.5, 0.7 * u); ctx.stroke();
    fitText(String(sp.mp), mx, my + 0.6, mr * 1.6, Math.max(4, mr * 1.25), '#2a1400', 3, 400, 'center', false, CARD_NUM);
    if (!small) fitText('MP', mx, my + mr + 3.6 * u, 10 * u, 4.6 * u, '#ffffff', 3, 700, 'center', true, CARD_TITLE);
  }
  // ---- top-right: POWER on an angled stat plate (gold Impact numerals, label running down its right edge)
  {
    const pTxt = String(pow), py0 = y + 2.6 * u, ph = tiny ? 13 * u : 17 * u, pr = x + w - 2.6 * u;
    const pw = Math.max(16 * u, (pTxt.length * (tiny ? 9 : 8.6) + (small ? 6 : 13)) * u), pl = pr - pw;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(pl + 4 * u, py0); ctx.lineTo(pr, py0); ctx.lineTo(pr, py0 + ph); ctx.lineTo(pl, py0 + ph); ctx.closePath();
    const plg = ctx.createLinearGradient(0, py0, 0, py0 + ph); plg.addColorStop(0, 'rgba(26,30,58,0.95)'); plg.addColorStop(1, 'rgba(8,10,24,0.95)');
    ctx.fillStyle = plg; ctx.fill();
    ctx.strokeStyle = '#ffd860'; ctx.lineWidth = Math.max(0.5, 0.7 * u); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(pl + 4 * u, py0 + 0.8 * u, pw - 4 * u, Math.max(0.5, 0.6 * u));
    const labW = 0, ncx = pl + 2 * u + (pw - labW - 2 * u) / 2, ncy = py0 + ph / 2 + 0.6;
    const ps = ph * 0.86;
    ctx.font = `400 ${ps * 1.1}px ${CARD_NUM}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fs = ps; while (fs > 3 && ctx.measureText(pTxt).width > pw - labW - 5 * u) { fs -= 0.25; ctx.font = `400 ${fs * 1.1}px ${CARD_NUM}`; }
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, fs * 0.22); ctx.strokeStyle = '#1a0c00'; ctx.strokeText(pTxt, ncx, ncy);
    const ng = ctx.createLinearGradient(0, ncy - fs * 0.55, 0, ncy + fs * 0.55);
    ng.addColorStop(0, '#fff7c8'); ng.addColorStop(0.42, '#ffd23f'); ng.addColorStop(0.58, '#e8920e'); ng.addColorStop(1, '#ffe48a');
    ctx.fillStyle = ng; ctx.fillText(pTxt, ncx, ncy);
    if (!small) {   // a "POWER" tab under the plate
      ctx.fillStyle = 'rgba(8,10,24,0.95)'; cardRR(pr - 22 * u, py0 + ph - 0.5, 22 * u, 6.6 * u, 2 * u); ctx.fill();
      fitText('POWER', pr - 11 * u, py0 + ph + 3 * u, 20 * u, 4.8 * u, '#ffd860', 3, 700, 'center', false, CARD_TITLE);
    }
    ctx.restore();
  }
  if (!small) {   // type pill
    const tl = c.fusion ? 'FUSION' : `${EL_GLYPH[el] || ''} ${ELEMENTS[el].name.toUpperCase()}`;
    ctx.fillStyle = ed; cardRR(x + w * 0.25, y + 3 * u, w * 0.3, 8 * u, 4 * u); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.5, 0.7 * u); cardRR(x + w * 0.25, y + 3 * u, w * 0.3, 8 * u, 4 * u); ctx.stroke();
    fitText(tl, x + w * 0.4, y + 7.1 * u, w * 0.26, 5.4 * u, '#ffffff', 3, 700, 'center', false, CARD_TITLE);
  }
  // ---- effect band (passives) over the art
  let yy = y + h * (detail ? 0.52 : 0.62);
  const nameY = y + h * 0.715;
  if (!small) {
    const bandH = nameY - yy - 1.5 * u;
    ctx.fillStyle = 'rgba(10,14,40,0.72)'; ctx.fillRect(x, yy, w, bandH);
    ctx.fillStyle = hexA(el2, 0.5); ctx.fillRect(x, yy, w, Math.max(0.5, 0.6 * u));
    const pv = cardPassives(c).slice(0, detail ? (c.fusion ? 5 : 3) : c.fusion ? 2 : 1);   // (a fusion card lists all of its merged passives in detail)
    let ly = yy + 4.5 * u;
    for (const p of pv) {
      const nm = passiveName(p), pw2 = Math.min(w * 0.42, (nm.length * 3.1 + 6) * u);
      ctx.fillStyle = '#1e3a8a'; cardRR(x + 3 * u, ly - 3.2 * u, pw2, 6.4 * u, 3.2 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(0.4, 0.5 * u); cardRR(x + 3 * u, ly - 3.2 * u, pw2, 6.4 * u, 3.2 * u); ctx.stroke();
      fitText(nm, x + 3 * u + pw2 / 2, ly + 0.3, pw2 - 3 * u, 4.9 * u, '#ffffff', 3, 700, 'center', false, CARD_TITLE);
      fitText(PASSIVES[p.id].fmt(passiveValue(p.id, p.tier) * (p.mul || 1)), x + 5 * u + pw2, ly + 0.2, w - pw2 - 9 * u, 4.8 * u, '#ffffff', 3, 700, 'left');
      ly += 8 * u;
    }
  }
  // ---- name bar: a dark band edged in the element colour, the name in clean bold capitals whose colour climbs
  // with the rank (prism for SSS+). Small cards wrap a two-word name onto two lines so it stays readable.
  const nameStr = cardName(c).toUpperCase(), words = nameStr.split(' ');
  const footH = small ? Math.max(6, 9 * u) : 0;
  const nLines = small && words.length > 1 && w < 60 ? 2 : 1;
  const nfs = small ? Math.max(4.6, 7.5 * u) : Math.max(5, 8.4 * u);
  const nh = small ? nfs * 1.15 * nLines + 3 : Math.max(8, 12 * u);
  const nY = small ? y + h - footH - nh : nameY;
  const nb = ctx.createLinearGradient(0, nY, 0, nY + nh); nb.addColorStop(0, '#221c3a'); nb.addColorStop(1, '#08060f');
  ctx.fillStyle = nb; ctx.fillRect(x, nY, w, nh);
  const ng2 = ctx.createRadialGradient(x + w / 2, nY + nh / 2, 1, x + w / 2, nY + nh / 2, w * 0.5);
  ng2.addColorStop(0, hexA(ec, 0.35)); ng2.addColorStop(1, hexA(ec, 0));
  ctx.fillStyle = ng2; ctx.fillRect(x, nY, w, nh);
  ctx.fillStyle = ec; ctx.fillRect(x, nY, w, Math.max(0.6, 0.9 * u)); ctx.fillRect(x, nY + nh - Math.max(0.6, 0.9 * u), w, Math.max(0.6, 0.9 * u));
  const lines = nLines === 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [nameStr];
  lines.forEach((ln, i) => cardNameText(ln, x + w / 2, nY + nh / 2 + (i - (lines.length - 1) / 2) * nfs * 1.12 + 0.3, w - (small ? 3 : 8 * u), nfs, t, now));
  // ---- spell panel at the foot
  const sy = nY + nh;
  if (!small) {
    const sg = ctx.createLinearGradient(0, sy, 0, y + h); sg.addColorStop(0, '#fbf8ff'); sg.addColorStop(1, shade(el2, -0.04));
    ctx.fillStyle = sg; ctx.fillRect(x, sy, w, y + h - sy);
    const lab = c.fusion ? 'FUSION' : 'SPELL';
    ctx.fillStyle = ed; cardRR(x + 3 * u, sy + 2.6 * u, 17 * u, 7 * u, 3.5 * u); ctx.fill();
    fitText(lab, x + 11.5 * u, sy + 6.2 * u, 15 * u, 5 * u, '#ffffff', 3, 700, 'center', false, CARD_TITLE);
    fitText(c.fusion ? `${c.fusion.length}-monster fusion` : sp.name, x + 23 * u, sy + 6.3 * u, w - 27 * u, 7.4 * u, ed, 3.5, 700, 'left', false, CARD_TITLE);
    const ink = '#1c1a2c';
    if (c.fusion) {
      fitText(`Power ${pow} · every monster attacks in turn`, x + 4 * u, sy + 14 * u, w - 8 * u, 5.2 * u, ink, 3.4, 700, 'left', false, CARD_TITLE);
      fitText('then a finishing blast', x + 4 * u, sy + 20.5 * u, w - 8 * u, 5.2 * u, ink, 3.4, 700, 'left', false, CARD_TITLE);
    } else {
      const E2 = ELEMENTS[sp.el];
      fitText(`${ARCH[sp.arch].name} · ${E2.name} · ${(sp.cd / 1000).toFixed(1)}s cooldown`, x + 4 * u, sy + 14 * u, w - 8 * u, 5.2 * u, ink, 3.4, 700, 'left', false, CARD_TITLE);
      if (detail) fitText(sp.desc || cap(E2.desc), x + 4 * u, sy + 20.5 * u, w - 8 * u, 5 * u, shade(ed, 0.1), 3, 600, 'left', false, CARD_TITLE);
    }
  } else {   // small cards: power and MP at the foot
    ctx.fillStyle = '#08060f'; ctx.fillRect(x, sy, w, y + h - sy);
    const fy = sy + (y + h - sy) / 2 + 0.3, fs = Math.max(4.2, 6.4 * u);
    if (sp) {
      fitText(`${pow}`, x + w * 0.3, fy, w * 0.5, fs, '#ffd23f', 3.4, 400, 'center', false, CARD_NUM);
      fitText(`${sp.mp} MP`, x + w * 0.74, fy, w * 0.44, fs * 0.9, '#9fd8ff', 3.4, 700, 'center', false, CARD_TITLE);
    } else fitText(`${pow}`, x + w / 2, fy, w - 4, fs, '#ffd23f', 3.4, 400, 'center', false, CARD_NUM);
  }
  ctx.restore();   // end clip
  // ---- frame: rank metal edge with a white inner line (prism for SSS+)
  let fm;
  if (prism) fm = holoGrad(x, y, w, h, now);
  else { fm = ctx.createLinearGradient(x, y, x + w, y + h); fm.addColorStop(0, shade(S.frame[0], 0.5)); fm.addColorStop(0.5, S.frame[0]); fm.addColorStop(1, S.frame[1]); }
  ctx.strokeStyle = fm; ctx.lineWidth = Math.max(1.2, 2.6 * u); cardRR(x + 1.2 * u, y + 1.2 * u, w - 2.4 * u, h - 2.4 * u, R); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(0.4, 0.5 * u); cardRR(x + 2.8 * u, y + 2.8 * u, w - 5.6 * u, h - 5.6 * u, R * 0.7); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = Math.max(0.5, 0.6 * u); cardRR(x + 0.3, y + 0.3, w - 0.6, h - 0.6, R); ctx.stroke();
  // ---- badges and states
  if (opt.badge) {
    const qx = x + w - 6 * u - 2, qy = nameY - 6 * u - 2, qr = Math.max(3.6, 6 * u);
    ctx.fillStyle = '#120a1e'; ctx.beginPath(); ctx.arc(qx, qy, qr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.8; ctx.stroke();
    fitText(opt.badge, qx, qy + 0.3, qr * 1.6, Math.max(4, qr * 1.1), '#ffd23f', 3.4);
  }
  if (opt.sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; cardRR(x - 1, y - 1, w + 2, h + 2, R + 1); ctx.stroke(); }
  if (opt.dim) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; cardRR(x, y, w, h, R); ctx.fill(); }
  ctx.restore();
}

// ---------------------------------------------------------------- back
const CARD_BACK = D.cardBack = 'assets/card_back.png';   // in D so it is preloaded with the other art
function drawCardBack(x, y, w, h, now, opt = {}) {
  const im = img(CARD_BACK);
  ctx.save();
  if (opt.glow) { ctx.shadowColor = opt.glow; ctx.shadowBlur = opt.blur || 8; }
  ctx.imageSmoothingEnabled = true;
  if (im && im.complete) ctx.drawImage(im, x, y, w, h);
  else { ctx.fillStyle = '#1a1440'; cardRR(x, y, w, h, 3); ctx.fill(); }
  ctx.restore();
}

// A card that flips from its back to its face: k = 0 (back) .. 1 (face)
function drawCardFlip(c, cx, cy, w, h, k, now, detail = true) {
  now = CARD_STILL;   // every card is a still image: glow, sheen, sprite and rainbow rank held at one moment
  const sx = Math.abs(Math.cos(k * Math.PI));
  ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(0.02, sx), 1);
  if (k < 0.5) drawCardBack(-w / 2, -h / 2, w, h, now, { glow: rankColor(c.tier, now) });
  else drawCardFront(c, -w / 2, -h / 2, w, h, now, { sel: true, detail });
  ctx.restore();
}

// ---------------------------------------------------------------- info box (passive + spell)
// C9 (2026-11-27): cardInfoBox() removed here, it was never called.

;
//# sourceMappingURL=zch_15.js.map
