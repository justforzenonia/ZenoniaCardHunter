'use strict';
// MIMICS: some treasure chests in the Wilds are monsters. A mimic chest looks almost like the real thing — but now
// and then its lid twitches and two red eyes glint in the gap, and a faint purple shadow lies under it. Hit or open
// it and it wakes: a chest with teeth that bounds after you. Each bite comes after a short, sharp wind-up
// (it shakes and gapes, red light in its mouth) and takes 30% OF YOUR MAX HP — block, parry or dash away. Beat it for
// the chest's treasure and more.

// (2026-12-01, the user: "Mimics attack really slow, should be fast": windup 600 -> 380 ms, rest 400 -> 180, waking 600 -> 300,
// hops 62 -> 110 px/s on a quicker 170 ms beat (was 260), and it starts its bite from further off (reach + 24, was + 14))
const MIMIC = { chance: 0.18, hp: 70, windup: 380, rest: 180, wake: 300, bite: 0.3, reach: 30, lunge: 96, hop: 110, beat: 170, sight: 240, scale: 1.6, near: 24 };

// a chest placed in the Wilds may be a mimic
function maybeMimic(o) { if (o && o.chest && Math.random() < MIMIC.chance) o.mimic = true; return o; }

// the tells on a sleeping mimic (drawn over the chest): a purple shadow; every few seconds a twitch and red eyes
function drawMimicTell(o, rec, now) {
  const x = Math.round(o.x + rec[4]), y = Math.round(o.y + rec[5]), k = (now + (o.x * 7) % 2600) % 2600;
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#5a1a6a';
  ctx.beginPath(); ctx.ellipse(o.x, o.bottom + 1, rec[2] * 0.6, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  if (k < 380) {   // the twitch: the lid lifts a pixel, eyes in the gap
    ctx.fillStyle = '#100810'; ctx.fillRect(x + 2, y + 6, rec[2] - 4, 2);
    ctx.fillStyle = '#ff3a3a'; ctx.fillRect(x + 4, y + 6, 2, 1); ctx.fillRect(x + rec[2] - 6, y + 6, 2, 1);
  }
}

// opened or struck: the chest becomes a monster
function wakeMimic(world, o) {
  o.remove = true; o.box = null;
  const R = o.mzone != null ? { zone: o.mzone } : regionAt(o.x), z = R && R.zone >= 0 ? R.zone : 0, Z = ZONES[z], tier = Math.min(9, Z.ranks[1]);
  const sp = Z.mobs.find(id => D.monsters[id]) || Object.keys(D.monsters)[0];   // (any monster's frames for the shared code; it draws itself)
  const m = baseActor('monster', 1, o.x, o.bottom - 2);
  Object.assign(m, {
    sp, tier, mimic: true, label: 'Mimic', plist: [], passives: {}, heavy: true, h: 22, pal: 0, scale: 1,
    maxHp: Math.round(MIMIC.hp * HP_MULT[tier] * MOB_BASE.hp), atk: 1, def: tier * 2, crit: 0, spd: MIMIC.hop, region: z,
    mm: { st: 'wake', t: MIMIC.wake }, ai: { mode: 'hunt', t: 0, tx: o.x, ty: o.bottom, cast: 1e9 }, spell: null, home: { x: o.x, y: o.bottom },
  });
  m.hp = m.maxHp;
  // (2026-12-20) a food cave's mimic (rockcaves.js RC_FOOD): mfast times as quick on its feet and with its bite, and that much
  // harder a bite; mfood: it drops food and seeds (rcFoodLoot)
  if (o.mfast) { m.mfast = o.mfast; m.mfood = !!o.mfood; m.spd = MIMIC.hop * o.mfast; m.mm.t = MIMIC.wake / o.mfast; }
  world.actors.push(m);
  world.shake = Math.max(world.shake, 4);
  world.rings.push({ x: o.x, y: o.bottom - 6, r: 26, t: 0, col: '#c04aff' }, { x: o.x, y: o.bottom - 6, r: 14, t: -100, col: '#ff3a3a' });
  floatText(world, o.x, o.bottom - 34, 'IT\'S A MIMIC!', '#ff6a8a', 11);
  if (typeof SFX !== 'undefined') SFX.hit({ big: true });
}

// quick hops toward you, a short wind-up, one lunging bite, a brief rest; repeat
function mimicAI(world, m, dt) {
  const p = world.player, S = m.mm; if (!p) return;
  const K = m.mfast || 1, WU = MIMIC.windup / K, HOP = MIMIC.hop * K, BEAT = MIMIC.beat / K, BITE = 220 / K;
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
  S.t -= dt; m.vx = m.vy = 0;
  if (Math.abs(dx) > 2) m.dir = dx > 0 ? 1 : 3;
  if (S.st === 'wake') { if (S.t <= 0) { S.st = 'chase'; S.t = 0; } return; }
  if (S.st === 'chase') {
    if (p.dead || d > MIMIC.sight) return;
    if (d < MIMIC.reach + MIMIC.near) { S.st = 'windup'; S.t = WU; m.windupT = WU; return; }
    const hop = (performance.now() / BEAT) % 1 < 0.5;   // it moves in hops
    if (hop) moveBy(world, m, dx / d * HOP * dt / 1000 * 2, dy / d * HOP * dt / 1000 * 2);
    return;
  }
  if (S.st === 'windup') {
    m.windupT = S.t;
    if (S.t <= 0) { S.st = 'bite'; S.t = BITE; S.dx = dx / (d || 1); S.dy = dy / (d || 1); S.hit = false; }
    return;
  }
  if (S.st === 'bite') {   // the lunge: it covers ground fast and snaps once
    moveBy(world, m, S.dx * MIMIC.lunge * dt / BITE, S.dy * MIMIC.lunge * dt / BITE);
    if (!S.hit && Math.hypot(p.x - m.x, p.y - m.y) < MIMIC.reach && !p.dead) {
      S.hit = true;
      dealDamage(world, m, p, { base: p.maxHp * MIMIC.bite * K, pctMax: MIMIC.bite * K, melee: true, push: 70, launch: 0, pop: 0 });
      world.shake = Math.max(world.shake, 5);
      if (p === world.player && !p.dead) mimicCurse(world, p);
    }
    if (S.t <= 0) { S.st = 'rest'; S.t = MIMIC.rest / K; }
    return;
  }
  if (S.st === 'rest' && S.t <= 0) { S.st = 'chase'; S.t = 0; }
}

// the awake mimic: the chest, bigger, its lid flapping as it hops; gaping with a red glow while it winds up;
// teeth and a tongue when it bites
function drawMimic(a, y, now) {
  const S = a.mm || {}, k = MIMIC.scale, K = a.mfast || 1, WU = MIMIC.windup / K;
  const fi = S.st === 'bite' ? 4 : S.st === 'windup' ? (S.t < WU * 0.5 ? 3 : 2) : S.st === 'wake' ? 1 : ((now / (MIMIC.beat / K)) % 1 < 0.5 ? 1 : 0);
  const rec = objRec('003', fi); if (!rec) return;
  const shake = S.st === 'windup' ? Math.sin(now / 25) * 1.2 : 0;
  const hopY = S.st === 'chase' && (now / 260) % 1 < 0.5 ? -Math.sin(((now / 260) % 0.5) * 2 * Math.PI) * 4 : 0;
  const w = rec[2] * k, h = rec[3] * k, x = a.x - w / 2 + shake, top = y - h + hopY;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(a.x, y, w * 0.45, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (a.flashT > 0) ctx.filter = 'brightness(2.2)';
  else if (S.st === 'windup') ctx.filter = `drop-shadow(0 0 ${2 + (1 - S.t / WU) * 4}px #ff2a2a)`;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img(D.objects.img), rec[0], rec[1], rec[2], rec[3], Math.round(x), Math.round(top), w, h);
  ctx.filter = 'none';
  // inside the mouth: red glow, eyes, teeth, a tongue on the bite
  if (fi >= 2) {
    const mx = x + 3 * k, my = top + (fi === 4 ? 4 : 6) * k, mw = w - 6 * k, mh = (fi === 4 ? 7 : 4) * k;
    ctx.fillStyle = S.st === 'windup' ? `rgba(255,40,40,${0.35 + 0.3 * Math.sin(now / 60)})` : 'rgba(120,10,20,0.6)'; ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) { ctx.fillRect(mx + 1 + i * mw / 4, my, 2, 2 + (fi === 4 ? 1 : 0)); ctx.fillRect(mx + 2 + i * mw / 4, my + mh - 2, 2, 2); }
    if (fi === 4) { ctx.fillStyle = '#e0406a'; ctx.fillRect(a.x - 3 + shake, my + mh - 3, 6, 4); }
  }
  ctx.fillStyle = '#ff3a3a';   // the eyes, always watching
  ctx.fillRect(Math.round(x + 4 * k), Math.round(top + 5 * k), 2, 2); ctx.fillRect(Math.round(x + w - 4 * k - 2), Math.round(top + 5 * k), 2, 2);
  ctx.restore();
  if (S.st === 'windup') text('!', a.x, top - 8 + Math.sin(now / 90) * 1.5, '#ff4a4a', 12);
}

// beaten: the treasure it was guarding, and then some
function mimicLoot(game, w, m) {
  if (m.mfood && typeof rcFoodLoot === 'function') return rcFoodLoot(game, w, m);   // a food cave's mimic (rockcaves.js)
  propDrop(w, m.x, m.y + 6, true);
  w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x + 10, y: m.y + 4 });
  const g = 40 + m.tier * 60; game.profile.gold = (game.profile.gold || 0) + g;
  floatText(w, m.x, m.y - 40, `+${g} G`, '#ffd23f', 10);
}

// MIMIC'S CURSE (2026-12-01, the user: a mimic "gives a debuff only a goddess can fix or a heal card of any kind but must heal").
// A bite curses you: you deal 25% less damage. It has no clock and outlasts a trip to the hub or a reload (pr.mimicCurse). It lifts
// only near a goddess (her sanctuary, a goddess's daily blessing, the shore shrine's prayer) or when a card you cast really heals
// you (HP below full before the cast, higher after).
const MCURSE = { dmg: 0.75, col: '#c04aff' };
const mcursePr = () => window.GAME && GAME.profile;
const mcursed = a => { const pr = mcursePr(); return !!(pr && pr.mimicCurse && a && GAME.world && a === GAME.world.player); };
function mimicCurse(world, p) {
  const pr = mcursePr(); if (!pr || pr.mimicCurse) return;
  pr.mimicCurse = true;
  floatText(world, p.x, p.y - 58, "MIMIC'S CURSE", MCURSE.col, 9);
  if (typeof GAME.toast === 'function') GAME.toast("Mimic's Curse: -25% damage until a goddess or a healing card lifts it", MCURSE.col);
}
function mimicCurseLift(world, p, why) {
  const pr = mcursePr(); if (!pr || !pr.mimicCurse) return;
  delete pr.mimicCurse;
  if (world && p) { floatText(world, p.x, p.y - 58, 'CURSE LIFTED', '#ffe9a8', 9); world.rings.push({ x: p.x, y: p.y - 10, r: 24, t: 0, col: '#ffe9a8' }); }
  if (typeof GAME.toast === 'function') GAME.toast("Mimic's Curse lifted" + (why ? ' · ' + why : ''), '#ffe9a8');
}
// its bite on your blows
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (opts && opts.base > 0 && att !== def && mcursed(att)) opts = Object.assign({}, opts, { base: opts.base * MCURSE.dmg });
    return dd.call(this, world, att, def, opts);
  };
}
// a card that really heals you lifts it (any card cast: a support card, a spell, a Layer or a Fusion)
let mcurseCasting = 0;
{
  const hl = heal;
  heal = function (world, a, amt, quiet) {
    const before = a && a.hp;
    const r = hl.call(this, world, a, amt, quiet);
    if (mcurseCasting && a && a.hp > before && before < a.maxHp && mcursed(a)) mimicCurseLift(world, a, 'healed by a card');
    return r;
  };
  for (const n of ['supportCast', 'castSpell', 'castLayered', 'castFusion']) {
    if (typeof window[n] !== 'function') continue;
    const f = window[n];
    window[n] = function (...A) { mcurseCasting++; try { return f.apply(this, A); } finally { mcurseCasting--; } };
  }
}
// near a goddess: her sanctuary, her daily blessing and the shore shrine (goddess.js, goddessvisit.js and beachstart.js load later,
// so this looks for them at the first frame)
{
  let hooked = false;
  const ua = updateActor;
  updateActor = function (world, a, dt, input) {
    if (!hooked) {
      hooked = true;
      if (typeof bsPray === 'function') { const bp = bsPray; bsPray = function (game) { const r = bp.apply(this, arguments); const w = game && game.world; mimicCurseLift(w, w && w.player, 'the goddess heard your prayer'); return r; }; }
    }
    // (2026-12-24, lag report 7AZR6D: only outdoors, where the goddesses are. A black hole's world has no map, so looking for them
    // there threw on every frame and the picture stood still for as long as the hero was cursed)
    if (a && a.kind === 'player' && world.overworld && mcursed(a) && !a.dead && typeof midStones === 'function' && typeof SANCT === 'object') {
      for (const S of midStones(world)) if (Math.abs(S.gx - a.x) <= SANCT.r && Math.hypot(S.gx - a.x, S.gy - a.y) <= SANCT.r) { mimicCurseLift(world, a, 'the goddess lifted it'); break; }
    }
    return ua.apply(this, arguments);
  };
}
