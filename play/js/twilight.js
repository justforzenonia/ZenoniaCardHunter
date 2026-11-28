'use strict';
// END GAME, STEP 3 (2026-11-26): THE TWILIGHT GODDESS, the last secret raid. She appears on the Raid Herald's board once you hold
// BOTH goddess level cards (the Fallen and the Holy Goddess, hollowsoul.js). She is the goddess merchants' winged lady (Seraphine,
// goddess.js) as a raid boss: she fights first FALLEN (the dark recolour, hsEvilBank), and at half health turns to her LIGHT
// (Hikari's own white and gold) with a flash, healing a little and quickening. Beating her the first time gives the third level
// card, the TWILIGHT GODDESS (both forms at once: her spell is Hollow Eclipse, then Radiant Eclipse), and the Mythic title
// Twilight's Keeper; later clears pay like any raid.
const TW = { sp: 'gdss', id: 'goddess', col: '#ffc8f0', phase2: 0.5, heal: 0.2, haste: 1.6 };
// her raid: lv 99, tougher than the Hollow Sage; secret 'both' (see raidSecretOpen below)
RAIDS.push({ id: TW.id, sp: TW.sp, name: 'The Twilight Goddess', lv: 99, el: 'holy', tint: '#2a1a30', col: TW.col, h: 40, scale: 2.4, hp: 130, atk: 0.14, secret: 'both' });
SPECIES[TW.sp] = { name: 'The Twilight Goddess', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'last', trait: 'Twilight',
  spell: { n: 'Twilight Fall', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, mp: 45, cd: 14000, always: true, d: 'Light and dark fall together on your foe', short: 'Twilight Fall: light and dark fall together.' } };
// her picture: a monster bank built from the goddess sprite (two palettes: fallen, then light), once both are ready
function twBank() {
  if (D.monsters[TW.sp]) return D.monsters[TW.sp];
  if (typeof GODDESS_ART === 'undefined' || typeof goddessBank !== 'function') return null;   // (goddess.js loads after this file)
  const L = goddessBank(8), F = hsEvilBank(); if (!L || !F) return null;
  IMGS['twilight:fallen'] = F.canvas; IMGS['twilight:light'] = L.canvas;
  const idle = L.anims.idle, walk = L.anims.walk || idle, anims = { idle, walk, attack: walk, hurt: idle, die: idle };
  const h = Math.max(...L.frames.filter(Boolean).map(r => r[3]));
  return (D.monsters[TW.sp] = { imgs: ['twilight:fallen', 'twilight:light'], frames: L.frames, anims, h });
}
setTimeout(function wait() { if (!twBank()) setTimeout(wait, 400); }, 400);
// the board: she opens once both goddess cards are yours (cards or Storage), and stays open
{ const base = raidSecretOpen; raidSecretOpen = (game, R) => {
  if (R.secret !== 'both') return base(game, R);
  const pr = game.profile, got = pr.raidSecret = pr.raidSecret || {}; if (got[R.id]) return true;
  if (typeof hsOwned !== 'function' || !hsOwned(pr, 'dark') || !hsOwned(pr, 'holy')) return false;
  got[R.id] = true; game.toast('A last name glows on the Herald\'s board: The Twilight Goddess', TW.col); game.save(); return true;
}; }
// entering: not before her picture is ready (a moment after the game loads)
{ const base = enterRaid; enterRaid = (game, R) => { if (R && R.id === TW.id && !twBank()) { game.toast('The Twilight Goddess is not ready yet: try again in a moment', TW.col); return; } const r = base(game, R); if (R && R.id === TW.id && game.world && game.world.raidBoss) game.world.raidBoss.pal = 0; return r; }; }   // (she starts fallen)
// the fight: fallen first, then her light at half health
{ const base = raidTick; raidTick = (game, w, dt) => {
  const Rf = w.rift, m = w.raidBoss;
  if (Rf && Rf.raid === TW.id && m && !m.dead && !Rf.twLight && m.hp <= m.maxHp * TW.phase2) {
    Rf.twLight = true; m.pal = 1; m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * TW.heal)); m.kitHaste = (m.kitHaste || 1) * TW.haste / RAID.haste;
    w.flash = { t: 0, dur: 900, col: '#fff6e0' }; w.shake = Math.max(w.shake || 0, 6);
    if (typeof vfxAt === 'function') for (const [k, s] of [['hh_implode', 1.4], ['xf_stars', 1.2]]) { const f = vfxAt(k, m.x, m.y - 20, s); if (f) w.fx.push(f); }
    floatText(w, m.x, m.y - 70, 'SHE REMEMBERS THE LIGHT', '#ffffff', 12);
    game.toast('The Twilight Goddess remembers the light: her wings turn white, and she quickens', TW.col);
  }
  return base(game, w, dt);
}; }
// the reward: the first clear gives the Twilight Goddess level card (once ever) instead of a plain card of her, and the title
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R); if (R.id !== TW.id) return r;
  const pr = game.profile; pr.cards = pr.cards.filter(c => c.hl || c.sp !== TW.sp);   // (her plain card from the usual haul: the level card stands in)
  if (!hsOwned(pr, 'twilight')) { game.pickup({ kind: 'card', item: makeHollowCard('twilight'), force: true }); game.toast('Where she stood, a card of both lights: the TWILIGHT GODDESS, a level card', TW.col); }
  game.save(); return r;
}; }
// THE TWILIGHT GODDESS level card: both forms; her spell casts Hollow Eclipse and then, a breath later, Radiant Eclipse
HS_NAMES.twilight = 'Twilight Goddess'; HS_SHORT.twilight = 'Twilight';
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl && c.hl.theme === 'twilight') { s.name = 'Twilight Eclipse'; s.twilight = true; s.mp = Math.round(s.mp * 1.3); } return s; }; }
{ const base = hollowSoulCast; hollowSoulCast = (world, a, sp, b, opts, tp) => {
  if (!sp.twilight) return base(world, a, sp, b, opts, tp);
  base(world, a, { ...sp, hholy: false }, b * 0.7, opts, tp);
  world.timers.push({ t: 900, fn: () => { if (!a.dead) base(world, a, { ...sp, hholy: true }, b * 0.7, opts, tp); } });
  world.spellName = { str: `TWILIGHT ECLIPSE · LV ${sp.hlv || 1}`, col: TW.col, t: 2400, team: a.team, big: true };
  return true;
}; }
// its portrait: the fallen goddess on the left half, the light one on the right
{ const base = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (!c || hsTheme(c) !== 'twilight') return base(F, P, cx, cy, rx, ry, k, now, c);
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, '#120a22'); g.addColorStop(0.5, '#3a2a5a'); g.addColorStop(1, '#5a5070');
  ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  for (const [holy, x0] of [[false, cx - rx], [true, cx]]) { ctx.save(); ctx.beginPath(); ctx.rect(x0, cy - ry, rx, ry * 2); ctx.clip(); hsGoddess(holy, cx, cy, rx, ry, now); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,240,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy - ry); ctx.lineTo(cx, cy + ry); ctx.stroke();
  ctx.restore();
}; }
// the HUD's level slot draws the plain goddess for a 'dark' or 'holy' card; the twilight one shows the fallen side (lvslot.js
// checks hsTheme === 'holy'), which is fine for a small slot
// THE TITLE: Twilight's Keeper (MYTHIC), for beating her
{ const t = { id: 'twilightkeeper', name: 'Twilight\'s Keeper', tier: 5, how: 'Beat the Twilight Goddess', prog: pr => [((raidState(pr)[TW.id] || {}).clears || 0) > 0 ? 1 : 0, 1] };
  TITLE_LIST.push(t); TITLE_BY[t.id] = t; TITLE_PASSIVES[t.id] = ['brutal', 'crit', 'hide', 'vamp', 'last', 'regen']; }
