'use strict';
// AZURE SURGE (2026-12-26, the user: "it has a charge up"): Unknown's own skill card (the spiky-haired swordsman, class 'Unknown' in defs.js; he was called Aven at first, hence isAven).
// He plants his feet and charges from 0 to 100% (a bar and the number under his feet) with no aura; at 100% the aura breaks out
// (the user, 2026-12-26: "after 100% charge the aura is used"). His 'skill' move: first picture the charge, then the aura. For SURGE.hits he takes
// SURGE.guard of the damage and can't be knocked out of it. On the last picture, the blade driven into the ground, the burst
// strikes every foe within SURGE.r. STORED (2026-12-26, the user: "when he charges he stores the energy an release when charge button is
// presse again"): the first press charges to 100% and he keeps it (a.surgeHeld) while he walks and fights; the second press, free of MP,
// is the slam (one cast for chains, quests and combos), and only then does the cooldown start. Broken off early (another card, a fall), nothing is stored and the card is back
// in SURGE.lost ms. A new Unknown starts with the card on Q; one without it gets it when his stats are next made.
const SURGE = { sp: 'avsurge', mp: 24, cd: 11000, r: 78, guard: 0.5, mul: 3, lost: 1500 };
SPECIES[SURGE.sp] = { name: 'Azure Surge', hero: CLASSES.findIndex(C => C.name === 'Unknown'), own: 'Unknown', hush: true, sig: 'brutal', trait: 'Gathering Storm',
  spell: { n: 'Azure Surge', a: 'nova', el: 'lightning', fx: FX.LIGHTNING, icon: 31, sx: 'surge', mp: SURGE.mp, cd: SURGE.cd, always: true,
    d: 'Press to charge up and store the energy. Press again to release it: a burst hits every foe around you.', short: 'Azure Surge: press to charge and store it, press again to release.' } };
const isAven = a => !!(a && CLASSES[a.cls] && CLASSES[a.cls].name === 'Unknown');

{ const base = chefSkill; chefSkill = function (world, a, sp, pow, opts, tp) {
  if (sp.sx !== 'surge') return base.apply(this, arguments);
  const own = a.kind === 'player' && actorAnims(a).skill;   // (another hero with the card uses his own cast)
  let at = 260;
  if (own) {
    const go = a.surgeGo; a.surgeGo = false;
    const twice = !go && isAven(a) && a.surgeT > 60 && !(a.surgeC > 0) ? a.surgeT - 60 : 0;   // (a card that casts twice: a second burst with the first)
    a.state = 'cast'; setAnim(a, 'skill'); const seq = animSeq(a, 'skill'), L = animLen(a, 'skill'), C = seq[0][1] / animSpeed(a);
    a.castLen = L; at = isAven(a) ? L * (1 - seq[seq.length - 1][1] / seqDur(seq)) : L * 0.6;   // (as the last picture starts)
    if (twice) { a.t = at - twice; at = twice; }
    else if (go) { a.t = C; at -= C; }   // the second press: from full charge on (a cast that is no key press he does all in one go)
  }
  a.surgeT = at + 60; a.vx = a.vy = 0;
  world.timers.push({ t: at, fn: () => {
    if (a.dead || (own && a.anim !== 'skill')) return;   // (he dashed out of it, or fell)
    fightSfx(world, a, 'swing', true);
    for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - a.x, (o.y - a.y) * 1.2) < SURGE.r) dealDamage(world, a, o, opts({ base: pow * SURGE.mul, push: 120 }));
  } });
  return true;
}; }

// while he charges: half damage, and no flinch
{ const base = dealDamage; dealDamage = function (world, att, def, o) {
  if (!(def && def.surgeT > 0 && def.kind === 'player')) return base.apply(this, arguments);
  return base.call(this, world, att, def, Object.assign({}, o, { base: ((o && o.base) || 0) * SURGE.guard }));
}; }
{ const base = react; react = function (world, att, def) { if (def && def.surgeT > 0 && def.hp > 0 && def.kind === 'player') return; return base.apply(this, arguments); }; }
{ const base = updateActor; updateActor = function (world, a, dt) { if (a.surgeT > 0) a.surgeT -= dt; if (a.kind === 'player' && isAven(a)) surgeStore(world, a, dt); return base.apply(this, arguments); }; }

const surgeSlot = a => (a.spells || []).findIndex(s => s && s.sx === 'surge');
function surgeStore(world, a, dt) {
  const G = window.GAME, mine = G && G.world === world && world.player === a, i = surgeSlot(a);
  if (mine && !a.surgeSeen) { a.surgeSeen = true; if (G.surgeKeep && G.surgeKeep === G.profile) a.surgeHeld = true; }   // (through a door, he still has it)
  if (a.surgeC > 0) {
    if (a.anim !== 'skill' || a.dead) { a.surgeC = a.surgeT = 0; if (i >= 0) a.cds[i] = Math.min(a.cds[i], SURGE.lost); }
    else if ((a.surgeC -= dt) <= 0) {   // full: he keeps it
      a.surgeC = a.surgeT = 0; a.surgeHeld = true; a.state = 'free'; setAnim(a, 'idle', true); if (i >= 0) a.cds[i] = 0;
      world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#8fd0ff' }); fightSfx(world, a, 'steady');
    }
  }
  if (a.surgeHeld && (a.dead || i < 0)) a.surgeHeld = false;
  if (mine) G.surgeKeep = a.surgeHeld ? G.profile : null;
}
// the first press charges, the second releases
function surgeCharge(world, a, sp, i) {
  a.mp -= sp.mp; a.cds[i] = sp.cd; a.state = 'cast'; a.hitLanded = false; a.vx = a.vy = 0; setAnim(a, 'skill');
  a.surgeC = a.surgeC0 = a.surgeT = animSeq(a, 'skill')[0][1] / animSpeed(a); a.castLen = a.surgeC + 60; fightSfx(world, a, 'cast', false);
}
{ const base = trySpells; trySpells = function (world, a, input, fromCombo) {
  const i = a.kind === 'player' && isAven(a) && !(a.transcend > 0) && input && input.spell ? surgeSlot(a) : -1, S0 = a.spells && a.spells[i];
  if (i < 0 || !input.spell[i] || a.cds[i] > 0 || (!a.surgeHeld && (a.mp < S0.mp || (fromCombo && !a.hitLanded)))) return base.apply(this, arguments);
  if (!a.surgeHeld) { if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0); surgeCharge(world, a, S0, i); return true; }
  if (typeof AUTO !== 'undefined' && AUTO.on && AUTO.cast === 900 && !enemiesOf(world, a).some(o => !o.dead && Math.hypot(o.x - a.x, (o.y - a.y) * 1.2) < SURGE.r * 0.8)) { AUTO.cast = 150; return false; }   // (AUTO waits until a foe is in reach)
  const sp = a.spells[i], link = fromCombo || (a.combo > 0 && a.comboT > 0) ? Math.min(10, a.combo) : 0;
  a.surgeHeld = false; a.surgeGo = true; a.cds[i] = sp.cd * (1 - (a.cdr || 0) / 100); a.castSlot = i; castSpell(world, a, sp, link); a.castSlot = null; a.surgeGo = false;
  return true;
}; }
{ const base = keepFightState; keepFightState = function (old, fresh) { const r = base.apply(this, arguments); for (const k of ['surgeC', 'surgeC0', 'surgeT', 'surgeHeld', 'surgeSeen']) if (old[k] !== undefined) fresh[k] = old[k]; return r; }; }
if (typeof NET_ME !== 'undefined') NET_ME.push('surgeC', 'surgeC0', 'surgeHeld');   // (a friend's own meter: net.js)

function surgeGive(pr) {
  if (!pr || (pr.cards || []).some(c => c.sp === SURGE.sp)) return;
  const c = makeCard(SURGE.sp, 1); pr.cards.push(c); (pr.deck = pr.deck || []).push(c.uid);
  pr.spells = pr.spells || [null, null, null]; pr.spells[0] = c.uid;
}
{ const base = newProfile; newProfile = function (cls) { const pr = base.apply(this, arguments); if (isAven({ cls })) surgeGive(pr); return pr; }; }
{ const base = profileStats; profileStats = function (pr) { if (pr && pr.cards && isAven(pr)) surgeGive(pr); return base.apply(this, arguments); }; }

// the charge under his feet: 0 to 100% (over his head it fell on the title; drawn late, so nothing covers it)
{ const base = drawActor; drawActor = function (a, now, ...r) {
  const out = base.call(this, a, now, ...r);
  if (a && (a.surgeHeld || a.surgeC > 0 || (a.anim === 'skill' && a.surgeT > 0)) && isAven(a) && !a.dead) { const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => surgeBar(a)); }
  return out;
}; }
// (a glossy pill like a foe's health bar: world.js drawNameplate; blue, and white-gold rimmed when full)
function surgeBar(a) {
  const k = a.surgeC > 0 ? Math.min(0.99, 1 - a.surgeC / a.surgeC0) : 1, W = 40, H = PIXBAR.h, x = Math.round(a.x - W / 2), y = Math.round(a.y) + 6, ix = x + 2, iy = y + 2, iw = W - 4, ih = H - 4, fw = Math.round(iw * k);
  ctx.fillStyle = 'rgba(20,8,16,0.35)'; pxRound(x + 1, y + 1, W, H, 2);
  ctx.fillStyle = k < 1 ? PIXBAR.line : '#ffe9a0'; pxRound(x, y, W, H, 2);
  ctx.fillStyle = '#16203c'; pxRound(ix, iy, iw, ih, 1);
  if (fw > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, fw, ih); ctx.clip();
    ctx.fillStyle = k < 1 ? '#2f9bf0' : '#7fd0ff'; pxRound(ix, iy, Math.max(fw, 3), ih, 1); ctx.fillStyle = '#1866bc'; ctx.fillRect(ix + 1, iy + ih - 1, Math.max(0, fw - 2), 1); ctx.restore();
    if (fw > 4) { ctx.fillStyle = '#b8e6ff'; ctx.fillRect(ix + 2, iy + 1, fw - 4, 1); ctx.fillStyle = '#7cc8ff'; ctx.fillRect(ix + 2, iy + 2, Math.max(0, fw - 6), 1); } if (fw > 3) { ctx.fillStyle = '#ffffff'; ctx.fillRect(ix + 1, iy + 1, 1, 1); }
  }
  text(Math.round(k * 100) + '%', a.x, y + 18, k < 1 ? '#ffffff' : '#ffe9a0', 9);
}

// HIS AURA (the user's own picture and pick, 2026-12-27: "BUILD IT: 5 ground"), only on release and all behind him: while he carries the charge
// it shows in the bar alone. A circle of light on the ground with soft beams rising (assets/surge_light.png, tools/build_surge_light.py): it opens
// as the sword goes up (frames 1-3), stands full at the slam (4), and dies away before the move ends (5-6); one frame melts into the next.
const SURGE_LIGHT = { sheet: 'assets/surge_light.png', w: 170, h: 160, foot: 128, s: 0.6, fade: 190 };
function surgeAura(a) {
  if (a.surgeC > 0) return;
  const S = animSeq(a, 'skill'), t = a.t * animSpeed(a) - S[0][1], rise = S[1][1], u = t - rise; if (t < 0) return;
  const L = SURGE_LIGHT, im = img(L.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const end = seqDur(S) - S[0][1] - rise, out = end - L.fade, al = u < 0 ? Math.min(1, t / 50) : Math.min(1, (end - u) / 60); if (al <= 0) return;
  const q = u < 0 ? 2 * t / rise : u < 60 ? 2 + u / 60 : u < out ? 3 : Math.min(5, 3 + (u - out) / 85), i = Math.floor(q), f = q - i;
  const s = L.s * (u >= 60 && u < out ? 1 + 0.03 * Math.sin((u - 60) / (out - 60) * Math.PI) : 1), x = a.x - L.w * s / 2, y = a.y - (a.z || 0) - L.foot * s;
  ctx.save(); ctx.imageSmoothingEnabled = true; const g0 = ctx.globalAlpha;
  for (const [j, m] of [[i, 1 - f], [i + 1, f]]) if (m > 0 && j < 6) { ctx.globalAlpha = g0 * al * m; ctx.drawImage(im, j * L.w, 0, L.w, L.h, x, y, L.w * s, L.h * s); }
  ctx.restore();
}
{ const base = drawActor; drawActor = function (a, now, ...r) {
  if (a && a.kind === 'player' && isAven(a) && !a.dead) { if (!SURGE_LIGHT.asked) SURGE_LIGHT.asked = !!img(SURGE_LIGHT.sheet); if (a.anim === 'skill') surgeAura(a); }   // (the light is fetched when he, or a friend's, is first seen)
  return base.call(this, a, now, ...r);
}; }
