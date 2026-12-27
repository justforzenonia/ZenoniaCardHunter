'use strict';
// THE LEVEL CARDS' BIG CASTS (2026-11-27, the user: "the level cards feel lackluster in terms of spectacle vfx"; asked big or
// compact, "Big, they're special"; then "use the newly downloaded vfx"). Level cards are the one exception to the game's
// small-effects rule. On top of each card's own spell (hollowsoul.js, starmoon.js, thankyou.js, twilight.js), every cast of
// the card in your level slot now gets, from LV 1:
//   - a CUT-IN: a band slides across the screen with the card and its spell's name (about a second; it replaces the plain
//     spell-name line for that cast)
//   - its own look, four layered effects from PVFX Foundry (tools/build_level_fx.py -> assets/level_fx.png, lv_<theme>_*):
//     a power aura round you, a mark under the foe, a burst, a shockwave ring and a last flourish (feathers, stars, hearts...),
//     a little bigger each level
//   - a soft flash in the card's colour, a firm shake and a chime of its own
// (2026-12-27, the user: "remove the every skill name shows up on screen": the band is off, band: true brings it back)
const LCAST = { band: false, cut: 1100, slide: 180, fade: 220, near: 300, cut0: null,
  theme: {
    dark: { col: '#c9a8ff', light: '#3a1a5a', notes: [392, 466, 587] },
    holy: { col: '#ffe28a', light: '#fff4c8', notes: [523, 659, 784] },
    twilight: { col: '#ffb08a', light: '#5a2a4a', notes: [440, 554, 659] },
    star: { col: '#fff2a8', light: '#fffbe0', notes: [587, 740, 880] },
    moon: { col: '#9fd8ff', light: '#d8f0ff', notes: [494, 587, 740] },
    thanks: { col: '#ffb8d8', light: '#ffe8f2', notes: [523, 659, 784] },
  } };
// (the sheet is warmed in the background a little after start, core.js preloadAll: no longer decoded at load)
// the theme of a cast: the Holy Goddess's spell says so; otherwise the card in your level slot
function lcTheme(a, sp) {
  if (sp && sp.hholy) return 'holy';
  const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null, th = c ? hsTheme(c) : 'dark';
  return LCAST.theme[th] ? th : 'dark';
}
function lcTarget(world, a) {
  let best = null, bd = LCAST.near;
  for (const o of enemiesOf(world, a)) { const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; best = o; } }
  if (best) return { x: best.x, y: best.y };
  const dir = [[0, -1], [1, 0], [0, 1], [-1, 0]][a.dir] || [1, 0];
  return { x: a.x + dir[0] * 60, y: a.y + dir[1] * 60 };
}
function lcSpectacle(world, a, sp) {
  const th = lcTheme(a, sp), T = LCAST.theme[th], L = sp.hlv || 1, s = 1 + Math.min(L, 20) * 0.02, tp = lcTarget(world, a);
  const fx = (part, x, y, k, d) => { const f = vfxAt(`lv_${th}_${part}`, x, y, k * s, { delay: d }); if (f) world.fx.push(f); };
  // (THE THANK YOU CARD IS QUIET, 2026-11-27, the user: "annoying seeing that pop up with the ding sound, let's incorporate the
  // thank you in the attack itself", then "make it look like it blends with the game well"): it casts every 4 s, so none of
  // this for it, no banner, chime, flash, shake or big layers (its own confetti, hearts and sparks already belong to the game);
  // its words pop out of the hit in the game's own floating text
  if (th === 'thanks') {
    world.timers.push({ t: 220, fn: () => floatText(world, tp.x, tp.y - 30, 'THANK YOU!', T.col, 11) });
    world.spellName = null; return;
  }
  fx('aura', a.x, a.y + 2, 1, 0);
  fx('mark', tp.x, tp.y + 4, 1, 60);
  fx('boom', tp.x, tp.y - 6, 1, 240);
  fx('ring', tp.x, tp.y + 2, 1, 380);
  fx('mist', tp.x, tp.y - 10, 1, 520); fx('mist', tp.x - 34, tp.y - 4, 0.7, 640); fx('mist', tp.x + 34, tp.y - 4, 0.7, 700);
  world.timers.push({ t: 260, fn: () => { world.flash = { t: 0, dur: 240, col: T.light }; world.shake = Math.max(world.shake || 0, 6); } });
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && typeof SFX !== 'undefined' && SFX.audio) {
    const A = SFX.audio(); if (A) T.notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.02 + i * 0.12, 0.05));
  }
  // the cut-in, and the plain spell-name line steps aside for it
  const pr = GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  LCAST.cut0 = { t0: performance.now(), th, c, name: (sp.name || 'Level card').toUpperCase(), L };
  world.spellName = null;
}
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const r = base(world, a, sp, ...rest);
    if (sp && sp.hlv && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) { try { lcSpectacle(world, a, sp); if (LCAST.mode) lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); } }
    return r;
  };
}
// ---- the cut-in band, drawn over the world (under the toasts)
function drawLevelCutIn(now) {
  const C = LCAST.cut0; if (!C || !LCAST.band) return;
  const t = now - C.t0; if (t > LCAST.cut) { LCAST.cut0 = null; return; }
  if (!window.GAME || GAME.scene !== 'world' || GAME.menu) return;
  const T = LCAST.theme[C.th], ease = q => 1 - Math.pow(1 - q, 3);
  const slide = ease(Math.min(1, t / LCAST.slide)), fade = t > LCAST.cut - LCAST.fade ? (LCAST.cut - t) / LCAST.fade : 1;
  const y = VH * 0.28, h = 54, x0 = -VW * (1 - slide);
  ctx.save(); ctx.globalAlpha = fade;
  // the band: dark, its edges in the card's colour, fading out to both sides
  const g = ctx.createLinearGradient(0, 0, VW, 0); g.addColorStop(0, 'rgba(8,4,16,0)'); g.addColorStop(0.12, 'rgba(8,4,16,0.82)'); g.addColorStop(0.75, 'rgba(8,4,16,0.82)'); g.addColorStop(1, 'rgba(8,4,16,0)');
  ctx.fillStyle = g; ctx.fillRect(x0, y - h / 2, VW, h);
  ctx.fillStyle = T.col; ctx.fillRect(x0 + VW * 0.08, y - h / 2, VW * 0.72, 1.4); ctx.fillRect(x0 + VW * 0.08, y + h / 2 - 1.4, VW * 0.72, 1.4);
  // a light streak running along it
  const sx = x0 + (t / LCAST.cut) * VW * 1.2 - 60, sg = ctx.createLinearGradient(sx, 0, sx + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.18)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx, y - h / 2 + 2, 120, h - 4);
  // the card, then the spell's name and level
  const cx = x0 + VW * 0.17;
  if (C.c) { ctx.save(); ctx.shadowColor = T.col; ctx.shadowBlur = 10 * RES; drawTFCard(C.c, cx - 22, y - 34, 44, 62, now, {}); ctx.restore(); }
  text(C.name, cx + 34, y - 7, T.col, 14, 'left');
  text(`LV ${C.L}${C.c ? ' · ' + cardName(C.c) : ''}`, cx + 36, y + 11, '#f4ecd8', 8, 'left');
  if (C.tag) { const tw2 = textW(C.tag, 8) + 12, tx = cx + 34 + textW(C.name, 14) + 10; ctx.fillStyle = 'rgba(10,6,20,0.9)'; rrect(ctx, tx, y - 13, tw2, 12, 3); ctx.fill(); ctx.strokeStyle = C.tagCol; ctx.lineWidth = 1; rrect(ctx, tx + 0.5, y - 12.5, tw2 - 1, 11, 3); ctx.stroke(); text(C.tag, tx + tw2 / 2, y - 6.6, C.tagCol, 8); }
  ctx.restore();
}
{
  const base = drawToasts;
  drawToasts = (dt, ...a) => { try { drawLevelCutIn(performance.now()); } catch (e) {} return base(dt, ...a); };
}

// ---- LEVEL CARDS WITH LAYER AND KI (2026-11-27, the user: "should do something else when combined with a system, it's a unique
// card", then BUILD IT on the per-card combos). Being Layered no longer blocks a level card: cast while Layered it becomes a
// RESONANCE (fused with your Layer's element, with a twist only that card has); cast in Ki form it becomes a SOUL BURST (it
// spends some of your Ki gauge, LCOMBO.ki, for its own twist; without enough Ki it is a plain cast).
//   card          RESONANCE (Layer)                                       SOUL BURST (Ki)
//   Fallen        a black hole in your Layer's element pulls foes in 3 s,  a free echo of Hollow Eclipse a moment later
//                 and your Layer's beams strike
//   Holy          +5 s of Layer and a heal                                 6 s: you and your partner heal, and the Ki gauge stops draining
//   Twilight      foes near: half slowed, half take double damage (6 s)    8 s: every kill gives Souls
//   Star          stars rain on foes on screen, in your Layer's element    stars strike, each refilling a little Ki
//   Moon          every foe near is frozen still for 2 s                   a frost shield; when it breaks, Ki comes back
//   Thank You     your partner and pets share your Layer's strength (10 s) friends near you gain Ki; your partner is healed
const LCOMBO = { ki: { dark: 30, holy: 20, twilight: 25, star: 15, moon: 20, thanks: 20 }, holyLayer: 5000, souls: 15 };
// the level slot casts while Layered too (lvslot.js lvCast refused); the cast knows which form it came from
{
  const base = lvCast;
  lvCast = (game, w, a) => {
    const lay = a.transcend > 0, ki = !lay && a.chiT > 0, t = a.transcend;
    LCAST.mode = lay ? 'layer' : ki ? 'ki' : null; LCAST.layerAdd = 0;
    if (lay) a.transcend = 0;
    try { return base(game, w, a); }
    finally { if (lay) a.transcend = Math.max(a.transcend || 0, t) + LCAST.layerAdd; LCAST.mode = null; }
  };
}
function lcCombo(world, a, sp, mode) {
  const th = lcTheme(a, sp), now = performance.now(), el = a.layerEl || 'holy', base = sp.power * (typeof spellMult === 'function' ? spellMult(a, sp) : 1);
  const foes = r => enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < r);
  const fx = (k, x, y, sc, d) => { const f = vfxAt(k, x, y, sc, { delay: d || 0 }); if (f) world.fx.push(f); };
  const later = (t, fn) => world.timers.push({ t, fn: () => { if (GAME.world === world && !a.dead) fn(); } });
  const tag = (s2, col) => { if (LCAST.cut0) { LCAST.cut0.tag = s2; LCAST.cut0.tagCol = col; } floatText(world, a.x, a.y - 58, s2, col, 10); };
  const allies = () => world.actors.filter(o => !o.dead && o !== a && (o.heroPartner || (o.ally && o.owner === a)));
  if (mode === 'ki') {
    const cost = LCOMBO.ki[th] || 20; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; }
    a.chi -= cost;
  }
  if (mode === 'layer') tag('RESONANCE', LCAST.theme[th].col); else tag('SOUL BURST', '#ffe9a8');
  const tp = lcTarget(world, a);
  if (th === 'dark' && mode === 'layer') {   // a black hole in your Layer's element
    fx('lv_dark_mark', tp.x, tp.y, 1.4, 0);
    for (let i = 1; i <= 10; i++) later(i * 300, () => { for (const o of enemiesOf(world, a)) { const d = Math.hypot(o.x - tp.x, o.y - tp.y); if (o.dead || d > 150) continue; if (!o.heavy) { o.x += (tp.x - o.x) * 0.14; o.y += (tp.y - o.y) * 0.14; } if (i % 2 === 0) dealDamage(world, a, o, { base: base * 0.15, el, spell: true }); } });
    later(60, () => { if (typeof fireLayerBeams === 'function') fireLayerBeams(world, a); });
  } else if (th === 'dark') {   // a free echo of the whole spell
    later(700, () => { LCAST.echo = true; try { castSpell(world, a, { ...sp }, 0); } finally { LCAST.echo = false; } floatText(world, a.x, a.y - 58, 'ECHO', '#c9a8ff', 10); });
  } else if (th === 'holy' && mode === 'layer') {   // more Layer, and a heal
    LCAST.layerAdd = LCOMBO.holyLayer; heal(world, a, a.maxHp * 0.15); fx('lv_holy_mist', a.x, a.y - 10, 1, 0); floatText(world, a.x, a.y - 70, '+5 s LAYER', '#ffe28a', 9);
  } else if (th === 'holy') {   // healing, and the Ki gauge holds
    const c0 = a.chi;
    for (let i = 1; i <= 6; i++) later(i * 1000, () => { heal(world, a, a.maxHp * 0.04, true); for (const o of allies()) heal(world, o, o.maxHp * 0.04, true); if (a.chiT > 0 || a.chi > 0) a.chi = Math.max(a.chi || 0, c0); });
  } else if (th === 'twilight' && mode === 'layer') {   // day and dusk split the foes
    foes(240).forEach((o, i) => { if (i % 2) { o.lcMark = now + 6000; fx('lv_twilight_mist', o.x, o.y - 10, 0.5, 0); } else { o.status = o.status || {}; o.status.slow = Math.max(o.status.slow || 0, 6000); fx('lv_twilight_mark', o.x, o.y, 0.5, 0); } });
  } else if (th === 'twilight') {   // kills give Souls for a while
    LCAST.soulsUntil = now + 8000;
  } else if (th === 'star') {   // stars rain (Layer: in your Layer's element; Ki: each refills a little Ki)
    const n = mode === 'layer' ? 12 : 8;
    for (let i = 0; i < n; i++) later(120 + i * (mode === 'layer' ? 120 : 150), () => {
      const list = foes(300), o = list.length ? list[(Math.random() * list.length) | 0] : null, x = o ? o.x : a.x + (Math.random() - 0.5) * 240, y = o ? o.y : a.y + (Math.random() - 0.5) * 140;
      fx('lv_star_boom', x, y - 6, 0.6, 0);
      if (o) dealDamage(world, a, o, { base: base * 0.25, el: mode === 'layer' ? el : 'holy', spell: true });
      if (mode === 'ki' && typeof CHI !== 'undefined') a.chi = Math.min(CHI.max, (a.chi || 0) + 4);
    });
  } else if (th === 'moon' && mode === 'layer') {   // everything near stands frozen
    for (const o of foes(320)) { o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 2000); o.vx = o.vy = 0; o.status = o.status || {}; o.status.freeze = Math.max(o.status.freeze || 0, 2000); if (typeof setAnim === 'function') setAnim(o, 'hurt'); fx('lv_moon_boom', o.x, o.y - 6, 0.5, 0); }
  } else if (th === 'moon') {   // a frost shield that gives Ki back when it breaks
    a.shield = (a.shield || 0) + a.maxHp * 0.25; let left = 100;
    const watch = () => later(200, () => { if (!(a.shield > 0)) { if (typeof CHI !== 'undefined') a.chi = Math.min(CHI.max, (a.chi || 0) + 30); floatText(world, a.x, a.y - 58, '+30 Ki', '#9fd8ff', 9); fx('lv_moon_mist', a.x, a.y - 10, 0.8, 0); } else if (--left > 0) watch(); });
    watch();
  } else if (th === 'thanks' && mode === 'layer') {   // your partner and pets share your strength
    for (const o of allies()) { const k = 1.4; o.atk *= k; fx('lv_thanks_aura', o.x, o.y, 0.8, 0); later(10000, () => { o.atk /= k; }); }
  } else if (th === 'thanks') {   // friends near gain Ki; your partner is healed
    for (const o of world.actors) if (o !== a && o.kind === 'player' && !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < 220 && typeof CHI !== 'undefined') { o.chi = Math.min(CHI.max, (o.chi || 0) + 20); floatText(world, o.x, o.y - 50, '+20 Ki', '#ffb8d8', 9); }
    for (const o of allies()) heal(world, o, o.maxHp * 0.2);
  }
}
// Twilight's Resonance: marked foes take double damage from you; its Soul Burst: kills give Souls
{
  // (B13, 2026-11-27: an entry in the 'mastery' damage bonus table, combat.js dmgBonusAdd, run first in it. It used to wrap
  // dealDamage three wrappers further out, past goddesstown.js, foodcards.js and rankladder.js, none of which reads it: a x2
  // is exact in any order, so every number is the same, as the B13 test showed)
  dmgBonusAdd('mastery', (world, att, def, opts) => (def && def.lcMark > performance.now() && att && att.kind === 'player' && opts ? { ...opts, base: opts.base * 2 } : opts));
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (LCAST.soulsUntil > performance.now() && m && !m.ally && game.profile) { game.profile.souls = (game.profile.souls || 0) + LCOMBO.souls; if (w.player) floatText(w, m.x, m.y - 30, `+${LCOMBO.souls} Souls`, '#6affc0', 8); }
    return r;
  };
}

// ---- K11: "Can't use now: <reason>" (2026-11-27, BUILD IT). Whenever the level slot is pressed and the cast does not happen,
// a short calm toast says why, at most once every LCAST_WHY.gap ms. The checks mirror lvslot.js lvCast (same order); the rules
// themselves are unchanged. This wrapper sits outside the Layer/Ki one above, so it sees the hero as the player left them.
const LCAST_WHY = { gap: 1500, at: -1e9, col: '#ffe0b0' };
function lcWhy(reason) {
  const now = performance.now(); if (now - LCAST_WHY.at < LCAST_WHY.gap) return;
  LCAST_WHY.at = now; const g = window.GAME; if (!g) return;
  // (straight onto the toast list, as GAME.toast does, but kept out of the game log: it says what didn't happen)
  if (Array.isArray(g.toasts)) { g.toasts.push({ str: `Can't use now: ${reason}`, col: LCAST_WHY.col, t: 0 }); if (g.toasts.length > 5) g.toasts.shift(); }
  else if (g.toast) g.toast(`Can't use now: ${reason}`, LCAST_WHY.col);
}
function lcBlockReason(game, a) {
  const pr = game && game.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  if (!c) return 'no level card in the level slot (4)';
  if (!a || a.dead || a.state === 'dead') return 'you are knocked out';
  if (a.state === 'down') return 'you are getting back up';
  if (a.state === 'hurt') return 'you are catching your breath';
  const sp = cardSpell(c), now = performance.now();
  if (now < LV.readyAt) return `still recharging (${((LV.readyAt - now) / 1000).toFixed(1)} s)`;
  if (sp && a.mp < sp.mp) return `needs ${sp.mp} MP (you have ${Math.floor(a.mp || 0)})`;
  return null;
}
{
  const base = lvCast;
  lvCast = (game, w, a) => {
    let why = null; try { why = lcBlockReason(game, a); } catch (e) {}
    if (why) lcWhy(why);
    return base(game, w, a);
  };
}
// K11: in the arena (duels and the training drills) the level slot does not cast (lvslot.js lvSlotScene): say so. PRACTICE in the
// Training Hall is the exception: the level card casts there (2026-12-05)
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const g = window.GAME;
    try { if (g && g.scene === 'arena' && !(w.train && w.train.practice) && !g.menu && w === g.world && w.player && hit(LV.key, LV.key2) && lvCard(g.profile)) lcWhy('level cards rest during arena fights'); } catch (e) {}
    return base(w, dt, inputFor);
  };
}
