'use strict';
// ONE MAN ARMY (2026-12-07, the user: "lets make it a chance the cards will be above you and when that chance hits the animation of
// the fusion happens and the cards will be flaoting 1 attacks 2nd one shoots 3rd one buffs players attack or defense by how much time
// has passed", then "add higher chance in layer upgrade tree for all layers make it take 1000 to level 1 stat up can get up to 75%
// chance to trigger x4 Fusion 1 MAN ARMY", BUILD IT). Choices the user made: the chance is rolled as you transcend; the buff grows
// with the time spent in the fight; the third card's element picks attack or defence; a fusion card made of two cards gets the
// attack and shoot cards only.
//   * the chance: ARMY.base + ARMY.per for each level of the Layer skill 'army' (layers.js, 1000 Layer XP a level, up to 75%)
//   * it needs a fusion card set; it does not spend it (the x4 Fusion Blade and the Guardian Halo still work that Layer)
//   * the cards the fusion card was made from spiral up out of the hero, meet in a flash over their head, then float there in a row
//     until the Layer ends: card 1 swoops through the nearest foe, card 2 fires its spell's shot, card 3 lifts attack or defence
//   * the fight clock (a.fightMs) runs while you are hitting or being hit (ARMY.calm ms of quiet resets it), Layer or not
// MOVEMENT (then the user: "the movement of the cards look very stiff", BUILD IT): every card is a little body on a soft spring
// (armySpring: position and tilt, a touch under-damped so it overshoots and settles). It trails the hero and leans away from where
// they run; at rest it bobs, sways and tilts on its own rhythm and the row breathes. The attack card winds up, dashes in an arc
// with afterimages, flips through the foe and bounces home; the shooter kicks back with a glint; the buff card turns over now and
// then and hops when the buff grows. The entrance spirals up, quickening, into the flash, then the spring carries the cards out.
const ARMY = { base: 0.10, per: 0.05, cap: 0.75, meet: 760, range: 170,
  atkEvery: 2000, atkK: 0.35, shotEvery: 1500, shotFly: 300, shotK: 0.25,
  buff0: 0.05, buffStep: 0.01, buffEveryMs: 2000, buffMax: 0.30, calm: 8000, sc: 1.1, gap: 12, fan: 0.32 };
const ARMY_MOVE = { k: 110, damp: 0.62, rk: 150, rdamp: 0.68, bob: 3, sway: 1.6, tilt: 0.1, breathe: 0.06, lean: 0.0028, leanMax: 0.32,
  wind: 150, dash: 300, arc: 18, ghost: 170, glint: 220, turn: 760, turnEvery: [3800, 5600], hop: 110 };
// THE RAMP (then the user: "icrease attack rate and speed longer its out", BUILD IT): from the flash to ARMY_RAMP.ms later the
// attack and shoot cards go from the first number of each pair to the second: how often they strike, the wind-up, the dash, the
// shot's flight; their springs stiffen a little (snappier home), the rim brightens and the motes rise faster. Damage per hit is unchanged.
const ARMY_RAMP = { ms: 12000, atkEvery: [2000, 900], shotEvery: [1500, 600], wind: [150, 80], dash: [300, 170], shotFly: [300, 170], k: 0.5 };
const armyRamp = (a, now) => a.army && a.army.flashed ? Math.min(1, Math.max(0, (now - a.army.t0 - ARMY.meet) / ARMY_RAMP.ms)) : 0;
const armyLerp = (P, r) => P[0] + (P[1] - P[0]) * r;
// the third card's element: attack for the fierce ones, defence for the steady ones
const ARMY_ATK_EL = new Set(['fire', 'lightning', 'wind', 'dark', 'poison']);
const ARMY_MELEE = ['dash', 'pillar', 'quake', 'summon'], ARMY_MAGE = ['bolt', 'beam', 'rain', 'nova'];
const armyChance = a => Math.min(ARMY.cap, ARMY.base + ARMY.per * lsk(a, 'army'));
const armyBuff = a => Math.min(ARMY.buffMax, ARMY.buff0 + ARMY.buffStep * Math.floor((a.fightMs || 0) / ARMY.buffEveryMs));

// the roll, as the Layer bursts open
{
  const lb = layerBurst;
  layerBurst = (world, a, ...r) => {
    const out = lb(world, a, ...r);
    try { if (a && !a.dead && a.kind === 'player' && a.transcend > 0 && a.fusion && Math.random() < armyChance(a)) armyStart(world, a); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
function armyStart(world, a) {
  const parts = fusionParts(a.fusion).slice(0, 3); if (parts.length < 2) return;
  // WHO DOES WHAT, AND WHERE (2026-12-08, the user: "the attack melee fusion card in the middle and mage on the left", BUILD IT):
  // a melee card (its spell a dash, pillar, quake or summon) is the attack card and stands in the middle; a mage card (bolt, beam,
  // rain or nova) is the shooter, on the left; the last card buffs, on the right. With no card of a kind, the next one in line.
  const arch = c => (cardSpell(c) || {}).arch, left = parts.slice();
  const take = kinds => { const j = left.findIndex(c => kinds.includes(arch(c))); return left.splice(j >= 0 ? j : 0, 1)[0]; };
  const atk = take(ARMY_MELEE), shot = take(ARMY_MAGE), buff = left[0];
  const order = buff ? [[shot, 'shot'], [atk, 'atk'], [buff, 'buff']] : [[shot, 'shot'], [atk, 'atk']];
  const now = performance.now(), cy = a.y - (a.z || 0) - 14;
  a.army = { t0: now, shots: [], step: -1, cards: order.map(([card, role], i) => ({ card, role, sp: cardSpell(card), i, wait: 600 + i * 300, mode: 'intro',
    x: a.x, y: cy, vx: 0, vy: 0, rot: 0, vr: 0, spin: 1, ghosts: [], turnAt: now + ARMY.meet + 2400 + i * 900 })) };
  const n = parts.length + 1, P = layerPal(a);
  // THE CUT-IN (then the user: "the fusion transion is with the trigering of one man army", picked "The big x4 finisher", BUILD IT):
  // on your own screen the LAYERED x4 finisher plays first (layerfinisher.js, its words changed), and the cards come out as it fades
  if (typeof layerFinisherStart === 'function' && window.GAME && GAME.world === world && a === world.player) {
    const foe = nearestEnemy(world, a, 230);
    layerFinisherStart(world, a, parts.map(c => ({ el: cardSpell(c).el })), foe, { kanji: '一騎当千', tag: 'ONE MAN ARMY', stamp: `FUSION ×${n}` });
    if (world.finisher) { a.army.t0 = now + LF.end - 250; for (const c of a.army.cards) c.turnAt += LF.end; return; }
  }
  world.spellName = { str: `×${n} FUSION — ONE MAN ARMY`, col: '#ffd23f', t: 2200, team: a.team, big: true };
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
  world.rings.push({ x: a.x, y: cy, r: 14, t: 0, col: P.mote });
}
// where a card rests (then the user: "to high up needs to be behind the halo", "the cards a bit to big"): fanned out behind the
// Layer's halo over the head, the middle card standing up behind it and the side ones lower and leaning out, drawn behind the
// hero (transcendAura's back pass) so the head and the halo stay in front. Each card bobs, sways and tilts on its own rhythm,
// and the fan slowly breathes in and out.
function armyHome(a, i, n, now) {
  const M = ARMY_MOVE, off = i - (n - 1) / 2, ph = i * 2.1, br = 1 + M.breathe * Math.sin(now / 1700), sw = now / (1300 + i * 170) + ph;
  const hy = a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) + 3, cy = hy - 7 + Math.abs(off) * 4;
  return { x: a.x + off * ARMY.gap * br + Math.sin(sw) * M.sway * 0.6, y: cy + Math.sin(now / (820 + i * 130) + ph * 1.3) * M.bob * 0.7, rot: off * ARMY.fan + Math.sin(sw + 0.8) * M.tilt * 0.7 };
}
// one step of the spring, toward (tx, ty) and the tilt trot; s in seconds
function armySpring(c, tx, ty, trot, s, km = 1) {
  const M = ARMY_MOVE, k = M.k * km, d = 2 * Math.sqrt(k) * M.damp, rd = 2 * Math.sqrt(M.rk) * M.rdamp;
  c.vx += (k * (tx - c.x) - d * c.vx) * s; c.vy += (k * (ty - c.y) - d * c.vy) * s; c.x += c.vx * s; c.y += c.vy * s;
  c.vr += (M.rk * (trot - c.rot) - rd * c.vr) * s; c.rot += c.vr * s;
}
// set a card's place by hand (the entrance, the dash), keeping its speed so the spring takes over smoothly afterwards
function armyPlace(c, x, y, rot, s) {
  if (s > 0) { c.vx = (x - c.x) / s; c.vy = (y - c.y) / s; c.vr = (rot - c.rot) / s; }
  c.x = x; c.y = y; c.rot = rot;
}
const armyClamp = (v, m) => Math.max(-m, Math.min(m, v));
function armyEnd(a) { a.army = null; a.armyAtk = 0; a.armyDef = 0; }
// every frame for every player (wrapped round layerSwordsTick, which combat.js calls each frame)
{
  const lt = layerSwordsTick;
  layerSwordsTick = (world, a, dt, ...r) => {
    const out = lt(world, a, dt, ...r);
    try {
      if (a.kind === 'player') {
        const now = performance.now();
        if (a.fightLast && now - a.fightLast < ARMY.calm) a.fightMs = (a.fightMs || 0) + dt; else a.fightMs = 0;
        if (a.army) { if (!(a.transcend > 0) || a.dead || world !== (a.armyWorld || (a.armyWorld = world))) { armyEnd(a); a.armyWorld = null; } else armyTick(world, a, dt, now); }
      }
    } catch (e) { console.warn('one man army', e); armyEnd(a); }
    return out;
  };
}
function armyTick(world, a, dt, now) {
  if (now < a.army.t0) return;   // (the cut-in is still playing)
  const A = a.army, n = A.cards.length, M = ARMY_MOVE, e = now - A.t0, s = Math.min(dt, 50) / 1000;
  const meetY = armyHome(a, 1, 3, now).y - 14, ramp = armyRamp(a, now), km = 1 + ARMY_RAMP.k * ramp;
  if (!A.flashed && e >= ARMY.meet) {   // the fusion: a flash where the cards meet, and the spring throws them out to their places
    A.flashed = true; const P = layerPal(a);
    world.rings.push({ x: a.x, y: meetY, r: 10, t: 0, col: '#ffffff' }, { x: a.x, y: meetY, r: 18, t: -90, col: P.mote });
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; world.particles.push({ x: a.x, y: meetY, vx: Math.cos(an) * 90, vy: Math.sin(an) * 60, t: 0, life: 380, col: i % 2 ? '#ffffff' : '#ffd23f', size: 1.4, drag: 0.9 }); }
    for (const c of A.cards) { c.mode = 'rest'; c.spin = 1; c.vx = (c.i - 1) * 120; c.vy = -40; c.vr = (c.i - 1) * 3; }
  }
  for (const c of A.cards) {
    c.ghosts = c.ghosts.filter(g => now - g.t < M.ghost); c.ramp = c.role === 'buff' ? 0 : ramp;
    if (c.mode === 'intro') {   // spiralling up out of the hero, quickening as they close in on the meeting point
      const u = Math.min(1, e / ARMY.meet), q = Math.pow(u, 1.6), th = c.i * Math.PI * 2 / n + q * 7, r = 16 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.8), y0 = a.y - (a.z || 0) - 14;
      armyPlace(c, a.x + Math.cos(th) * r, y0 + (meetY - y0) * (1 - Math.pow(1 - u, 2)) + Math.sin(th) * r * 0.35, Math.sin(th) * 0.25, s);
      c.spin = 0.62 + 0.38 * Math.cos(th * 1.5);
      continue;
    }
    // (the slots are always left, middle, right: with two cards the right one stays empty)
    const home = armyHome(a, c.i, 3, now);
    if (c.mode === 'wind') {   // the attack card draws back and up, tilting away, before it goes
      c.t += dt; const f = c.foe;
      if (!f || f.dead) { c.mode = 'rest'; c.wait = 300; }
      else if (c.t >= armyLerp(ARMY_RAMP.wind, ramp)) { c.mode = 'dash'; c.t = 0; c.sx = c.x; c.sy = c.y; c.r0 = c.rot; }
      else { armySpring(c, home.x - c.dir * 7, home.y - 7, -c.dir * 0.35, s, km * 1.3); continue; }
    }
    if (c.mode === 'dash') {   // an arc through the foe, quickening, flipping once on the way, leaving afterimages
      c.t += dt; const f = c.foe;
      if (!f || f.dead) { c.mode = 'rest'; c.wait = 400; }
      else {
        const u = Math.min(1, c.t / armyLerp(ARMY_RAMP.dash, ramp)), v = u * u * (1.6 - 0.6 * u), tx = f.x, ty = f.y - 14, mx = (c.sx + tx) / 2, my = Math.min(c.sy, ty) - M.arc;
        const x = (1 - v) * (1 - v) * c.sx + 2 * (1 - v) * v * mx + v * v * tx, y = (1 - v) * (1 - v) * c.sy + 2 * (1 - v) * v * my + v * v * ty;
        c.ghosts.push({ x: c.x, y: c.y, rot: c.rot, t: now });
        armyPlace(c, x, y, c.r0 * (1 - v) + c.dir * Math.PI * 2 * v * v, s);
        if (u >= 1) {   // the hit: a bounce back up and away, the flip still turning out, the spring brings it home
          armyHit(world, a, f, c, ARMY.atkK);
          c.mode = 'rest'; c.wait = armyLerp(ARMY_RAMP.atkEvery, ramp); c.foe = null;
          c.rot -= c.dir * Math.PI * 2; c.vx = -c.dir * 140; c.vy = -150; c.vr = c.dir * 9;
        }
        continue;
      }
    }
    // resting: on the spring toward home, leaning away from where it is being pulled
    let trot = home.rot + armyClamp(-c.vx * M.lean, M.leanMax);
    if (c.role === 'buff') {   // now and then it turns over, showing its back for a moment
      const p = (now - c.turnAt) / M.turn;
      if (p >= 1) c.turnAt = now + M.turnEvery[0] + Math.random() * (M.turnEvery[1] - M.turnEvery[0]);
      c.spin = p > 0 && p < 1 ? Math.cos(p * Math.PI * 2) : 1;
    }
    armySpring(c, home.x, home.y, trot, s, c.role === 'buff' ? 1 : km);
    if (c.role === 'buff') continue;
    c.wait -= dt; if (c.wait > 0) continue;
    const foe = nearestEnemy(world, a, ARMY.range);
    if (!foe) { c.wait = 250; continue; }
    const dir = Math.sign(foe.x - c.x) || 1;
    if (c.role === 'atk') Object.assign(c, { mode: 'wind', foe, t: 0, dir });
    else {   // the shooter: a kick back and up, tilting away, with a glint at its tip
      A.shots.push({ x0: c.x + dir * 3, y0: c.y - 8, foe, t: 0, el: c.sp.el, c, fly: armyLerp(ARMY_RAMP.shotFly, ramp) });
      c.wait = armyLerp(ARMY_RAMP.shotEvery, ramp); c.glint = now; c.vx -= dir * 45; c.vy -= 90; c.vr -= dir * 5;
    }
  }
  A.shots = A.shots.filter(S => {
    S.t += dt; if (S.t < S.fly) return true;
    if (S.foe && !S.foe.dead) armyHit(world, a, S.foe, S.c, ARMY.shotK);
    return false;
  });
  // card 3: the buff, set every frame from the fight clock; a hop, a glow and a small word each time it grows a step
  const B = A.cards.find(c => c.role === 'buff');
  if (B && A.flashed) {
    const v = armyBuff(a), atk = ARMY_ATK_EL.has(B.sp.el); a.armyAtk = atk ? v : 0; a.armyDef = atk ? 0 : v;
    const step = Math.round(v * 100);
    if (step !== A.step) {
      if (A.step >= 0) { B.vy -= M.hop; B.vr += (Math.random() < 0.5 ? -1 : 1) * 2.5; }
      A.step = step; B.pulse = now; floatText(world, B.x, B.y - 12, `+${step}% ${atk ? 'ATK' : 'DEF'}`, atk ? '#ffb070' : '#9fe0ff', 7);
    }
  }
}
function armyHit(world, a, foe, c, k) {
  const sp = c.sp, el = sp.el || layerPal(a).dmg;
  dealDamage(world, a, foe, { base: (sp.power || 10) * (1 + (a.atk || 10) / 40) * k, el, spell: true, status: true, pop: 150, push: 30, capMax: LAYER.capChain });
  const f = vfxAt(EX(el, 'impact_small'), foe.x, foe.y - 10, 0.5); if (f) world.fx.push(f);
}
// the fight clock: any blow between a hero and a foe keeps it running
{
  const dd = dealDamage;
  dealDamage = (world, att, def, ...r) => {
    const now = performance.now();
    if (att && def && att !== def) { if (att.kind === 'player' && def.kind !== 'player') att.fightLast = now; if (def.kind === 'player' && att.kind !== 'player') def.fightLast = now; }
    return dd(world, att, def, ...r);
  };
}
// the resting cards are drawn behind the hero (transcendAura's back pass, world.js); the flying card, its afterimages, the shots
// and the glints with the Layer's swords (lateDraw), over everything
{
  const ta = transcendAura;
  transcendAura = (a, y, behind, ...r) => {
    if (behind) try { if (a.army && a.transcend > 0) drawArmy(a, performance.now(), 'back'); } catch (e) { console.warn('one man army', e); }
    return ta(a, y, behind, ...r);
  };
  const dl = drawLayerSwords;
  drawLayerSwords = (a, now, ...r) => {
    const out = dl(a, now, ...r);
    try { if (a.army && a.transcend > 0) drawArmy(a, now, 'front'); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
function armyBlit(c, x, y, rot, al, spin, now) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(ARMY.sc, ARMY.sc);
  lcardBlit(c.card, 0, 0, rot, al, spin, now);
  ctx.restore();
}
// THE GLOW (the user: "the glow needs work"): no soft round blob any more, a pixel rim round the card in its element's colour (one
// bright line hugging the frame, a fainter one outside it), breathing slowly, brighter as the buff card grows; and two or three
// pixel motes drifting up off it
function armyRim(c, now, k) {
  const col = (ELEMENTS[c.sp.el] || {}).col || '#ffffff', w = LCARD.w, h = LCARD.h, sx = Math.max(0.2, Math.abs(c.spin));
  const pul = c.pulse ? Math.max(0, 1 - (now - c.pulse) / 500) : 0, br = 0.5 + 0.18 * Math.sin(now / 420 + c.i * 1.7) + 0.4 * pul + 0.35 * (c.ramp || 0);
  ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.scale(ARMY.sc, ARMY.sc); ctx.rotate(c.rot); ctx.scale(sx, 1);
  ctx.globalAlpha = k * br * 0.45; ctx.fillStyle = col;
  ctx.fillRect(-w / 2 - 2, -h / 2 - 1, w + 4, 1); ctx.fillRect(-w / 2 - 2, h / 2, w + 4, 1); ctx.fillRect(-w / 2 - 2, -h / 2, 1, h); ctx.fillRect(w / 2 + 1, -h / 2, 1, h);
  ctx.globalAlpha = k * Math.min(1, br); ctx.fillStyle = col;
  ctx.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, 1); ctx.fillRect(-w / 2 - 1, h / 2, w + 2, 1); ctx.fillRect(-w / 2 - 1, -h / 2, 1, h); ctx.fillRect(w / 2, -h / 2, 1, h);
  ctx.restore();
  for (let m = 0; m < 3; m++) {   // the motes: each rises from the card's top edge, drifts a little and fades, then starts again
    const T = 1400 - 650 * (c.ramp || 0), u = ((now + c.i * 470 + m * T / 3) % T) / T, mx = Math.round(c.x + (m - 1) * 5 + Math.sin(u * 6 + m) * 1.5), my = Math.round(c.y - h * ARMY.sc / 2 - u * 9);
    ctx.globalAlpha = k * (1 - u) * 0.85; ctx.fillStyle = m === 1 ? '#ffffff' : col; ctx.fillRect(mx, my, 1, 1);
  }
  ctx.globalAlpha = 1;
}
function drawArmy(a, now, pass) {
  const A = a.army, M = ARMY_MOVE, flying = c => c.mode === 'dash';
  if (now < A.t0) return;
  if (pass === 'back') {   // the resting cards, behind the hero and the halo
    const al = Math.min(1, (now - A.t0) / 160);
    for (const c of A.cards) if (!flying(c)) { if (c.mode !== 'intro') armyRim(c, now, al); armyBlit(c, c.x, c.y, c.rot, al, c.spin, now); }
    return;
  }
  for (const S of A.shots) {   // a shot: a bright mote with a short tail in its element's colour
    const u = Math.min(1, S.t / S.fly), f = S.foe, tx = f.x, ty = f.y - 12, col = (ELEMENTS[S.el] || {}).col || '#ffffff';
    for (let j = 3; j >= 0; j--) { const v = Math.max(0, u - j * 0.06), x = S.x0 + (tx - S.x0) * v, y = S.y0 + (ty - S.y0) * v - Math.sin(v * Math.PI) * 10; ctx.fillStyle = j ? col : '#ffffff'; ctx.globalAlpha = j ? 0.35 + 0.15 * (3 - j) : 1; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, j ? 2 : 3, j ? 2 : 3); }
    ctx.globalAlpha = 1;
  }
  for (const c of A.cards) {
    for (const g of c.ghosts) { const k = 1 - (now - g.t) / M.ghost; if (k > 0) armyBlit(c, g.x, g.y, g.rot, 0.28 * k, 1, now); }   // (the dash's afterimages)
    if (flying(c)) { armyRim(c, now, 1); armyBlit(c, c.x, c.y, c.rot, 1, c.spin, now); }
    if (c.glint) {   // the shooter's glint: a little four-point star of pixels at its tip, fading
      const k = 1 - (now - c.glint) / M.glint, col = (ELEMENTS[c.sp.el] || {}).col || '#ffffff';
      if (k > 0) { const gx = Math.round(c.x + Math.sin(c.rot) * 10), gy = Math.round(c.y - Math.cos(c.rot) * 10), L = 1 + Math.round(2 * k); ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - L, gy, L * 2 + 1, 1); ctx.fillRect(gx, gy - L, 1, L * 2 + 1); ctx.fillStyle = col; ctx.fillRect(gx, gy, 1, 1); ctx.globalAlpha = 1; }
    }
  }
}
// the buff icon over the head sits where the middle card now stands: while the cards are up it moves to the right of the fan
{
  const dh = drawHeadIcons;
  drawHeadIcons = (a, y, now, ...r) => (a && a.army && a.transcend > 0 ? dh({ ...a, x: a.x + 26 }, y + 4, now, ...r) : dh(a, y, now, ...r));
}
