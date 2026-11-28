'use strict';
// K2 (batch 5, 2026-11-27): THE SUN WARDEN, the Sunscorch Desert's Guardian. The desert came with no Guardian (desert.js: its
// road to the Sun Temple and Frostmere stays open), so this one blocks nothing: it sleeps inside its own SEAL, a pair of the
// seal stones every zone has (journey.js drawSealStone) standing on open sand in the desert's far area before the temple.
//   THE SIDE QUEST  "The Sun Seal" (sidequests.js format, level 52): Old Caravaneer Bastu in Mirage Springs tells of the
//                   Warden, you see its scorch marks at the Twin Buttes, calm the desert's beasts, and he hands you the
//                   SUN SEAL KEY (pr.sdg.key). Until then the stones stay shut and the Warden never stirs.
//   THE FIGHT       with the key, walk up to the stones and the Warden rises: the desert's own Sun Guardian (monster 241)
//                   dyed a deeper sun orange, fought as the other Guardians are (8x health, 1.6x attack, scale 1.8, warded
//                   below Lv 52, the zone's Guardian kit, bosses.js). It sinks back into the sand if you walk far away.
//   THE PRIZE       its own card (a Sun Guardian card at the zone's top rank +1, like every Guardian's), a Guardian relic,
//                   and the first time a piece of gear, 3 coins and the zone marked cleared (pr.cleared[4], pr.milestones[4]):
//                   the stones break as the others do. It rises again 3 minutes after each fall, as the other Guardians do.
// pr.sdg = { key, wins } (absent in older saves: no key, no wins).
const SDG = { zone: 4, sp: '241', lv: 52, near: 380, gone: 2600, tell: 170, respawn: 180000, col: '#ffb040', name: 'The Sun Warden',
  dye: 'sepia(0.35) saturate(1.7) hue-rotate(-24deg) brightness(1.02)', hpK: 8, atkK: 1.6, scale: 1.8, quest: 'sunwarden', giver: 'Old Caravaneer Bastu' };
const sdgOf = pr => (pr && pr.sdg) || {};
const sdgBeaten = pr => !!(pr && pr.cleared && pr.cleared[SDG.zone]);
// the Hall of Echoes' entry for it, shaped like echohall.js echoGuardian (for the Hall's helper to add to echoBeaten)
const sdgEcho = pr => sdgBeaten(pr) ? [{ id: '_g' + SDG.zone, kind: 'guardian', zi: SDG.zone, name: SDG.name, col: SDG.col, sp: SDG.sp, scale: SDG.scale, hp: 40, atk: 0.08 }] : [];

// its look: the Sun Guardian's sheets dyed once into canvases (kept in IMGS like twilight.js's goddess)
function sdgBank() {
  if (SDG.bank) return SDG.bank;
  const B = D.monsters[SDG.sp]; if (!B) return null;
  const ims = (B.imgs || [B.img]).map(s => img(s)); if (ims.some(im => !im || !im.complete || !im.naturalWidth)) return null;
  const keys = ims.map((im, i) => {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.filter = SDG.dye; g.drawImage(im, 0, 0);
    IMGS[`sdg:${i}`] = c; return `sdg:${i}`;
  });
  return (SDG.bank = Object.assign({}, B, { imgs: keys, img: keys[0] }));
}

// ---- the lair: open sand near the middle of the desert's last area before the Sun Temple, away from towns and set pieces
const sdgRoom = (w, x, y) => !inTown(x) && [[0, 0], [-40, 0], [40, 0], [0, -24], [0, 20], [-52, 10], [52, 10], [-24, -16], [24, -16]].every(([dx, dy]) => mapReach(w.map, x + dx, y + dy) && !w.blocked(x + dx, y + dy))
  && !(w.landmarks || []).some(l => Math.hypot(l.x - x, l.y - y) < 150);
function sdgLair(w) {
  if (w.sdgLair !== undefined) return w.sdgLair;
  const L = zoneAreas(SDG.zone).filter(R => R.map !== 'z3m'), order = [L[L.length - 1], L[L.length - 2]].filter(Boolean);
  let at = null;
  for (const R of order) {
    const cx = (R.ox + R.w / 2) * T, cy = (R.oy + R.h / 2) * T, maxR = Math.max(R.w, R.h) * T / 2;
    for (let rad = 0; rad < maxR && !at; rad += 12) for (let k = 0; k < 24 && !at; k++) {
      const a = k / 24 * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rad), y = Math.round(cy + Math.sin(a) * rad * 0.6);
      if (x > R.ox * T + 64 && x < (R.ox + R.w) * T - 64 && y > R.oy * T + 64 && y < (R.oy + R.h) * T - 48 && sdgRoom(w, x, y)) at = { x, y, R };
      if (rad === 0) break;
    }
    if (at) break;
  }
  return (w.sdgLair = at);
}

// ---- each world frame (journey.js updateJourney): the Warden wakes, keeps to its lair, or sinks back
function sdgTick(game, w, dt) {
  const pr = game.profile, p = w.player;
  if (!pr || !p || !w.overworld || w.interior || w.cave || w.rift || !w.guardians || (game.net && game.net.role === 'guest')) return;
  const L = sdgLair(w); if (!L) return;
  const d = Math.hypot(p.x - L.x, p.y - L.y), m = w.sdgM;
  if (m && !m.dead && !m.remove) {
    if (d > SDG.gone) { m.remove = true; w.sdgM = null; return; }   // far away: it sinks back into the sand
    m.ward = (pr.lv || 1) < SDG.lv; m.wardWhy = `reach Lv ${SDG.lv}`; if (m.wardT > 0) m.wardT -= dt;
    if (inTown(m.x)) { m.x = m.home.x; m.y = m.home.y; m.hazards = []; }
    if (!m.bank) { const B = sdgBank(); if (B) m.bank = B; }
    return;
  }
  if (m && (m.dead || m.remove)) w.sdgM = null;
  if (d > SDG.tell + 80) w.sdgTold = false;
  if (d < SDG.tell && !w.sdgTold && !game.menu) {
    w.sdgTold = true;
    if (!sdgOf(pr).key && !sdgBeaten(pr)) game.toast(`Violet runes hum in two old stones. ${SDG.giver} in Mirage Springs may know what they hold`, '#d8b8ff');
  }
  if ((w.sdgT || 0) > 0) { w.sdgT -= dt; return; }
  if (!(sdgOf(pr).key || sdgBeaten(pr)) || d > SDG.near) return;
  const at = findOpen(w, L.x, L.y), g = makeMonster(SDG.sp, 9, at.x, at.y);
  Object.assign(g, { boss: true, sdGuard: true, heavy: true, scale: SDG.scale, region: SDG.zone, label: SDG.name, home: { x: at.x, y: at.y }, dir: 2 });
  g.maxHp = g.hp = Math.round(g.maxHp * SDG.hpK); g.atk *= SDG.atkK;
  giveKit(g, GUARDIAN_KITS[SDG.zone] || 'molten');
  const B = sdgBank(); if (B) g.bank = B;
  w.actors.push(g); w.sdgM = g;
  w.rings.push({ x: at.x, y: at.y, r: 44, t: 0, col: SDG.col });
  if (!sdgBeaten(pr)) { w.shake = Math.max(w.shake || 0, 4); game.toast('The seal stones flare, and the SUN WARDEN rises out of the sand', SDG.col); }
}
{ const base = updateJourney; updateJourney = (game, w, dt) => { base(game, w, dt); try { sdgTick(game, w, dt); } catch (e) { console.warn('desertguard', e); } }; }

// ---- its fall (journey.js journeyKill: every kill passes through it)
function sdgKill(game, w, m) {
  const pr = game.profile, first = !sdgBeaten(pr), tier = Math.min(9, ZONES[SDG.zone].ranks[1] + 1), S = pr.sdg = pr.sdg || {};
  S.wins = (S.wins || 0) + 1; w.sdgM = null; w.sdgT = SDG.respawn;
  game.pickup({ kind: 'card', item: makeCard(SDG.sp, tier), force: first });
  game.pickup({ kind: 'relic', item: makeRelic(m.sp, tier, 'guardian') });
  if (first) {
    (pr.cleared = pr.cleared || {})[SDG.zone] = true;
    (pr.milestones = pr.milestones || {})[SDG.zone] = { ms: pr.playMs || 0, lv: pr.lv || 1 };
    game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), tier, pr.cls) });
    pr.coins = (pr.coins || 0) + 3; game.gainExp(killExp(tier) * 15);
    game.toast('GUARDIAN DEFEATED: the Sun Seal breaks, and the Sun Warden sleeps in peace', '#ffd23f');
    w.flash = { t: 0, dur: 700, col: '#ffe9a8' };
  } else { game.gainExp(killExp(tier) * 5); game.toast('The Sun Warden defeated again', '#ffe9a8'); }
  game.save();
}
{ const base = journeyKill; journeyKill = (game, w, m) => { if (m && m.sdGuard) { sdgKill(game, w, m); return; } return base(game, w, m); }; }

// ---- the seal stones round the lair (drawn with the other seals, journey.js drawJourney)
{
  const base = drawJourney;
  drawJourney = (w, now) => {
    base(w, now);
    const L = w.sdgLair, pr = window.GAME && GAME.profile, p = w.player;
    if (!L || !pr || !p || !w.overworld || w.interior) return;
    const cam = w.cam || { x: 0, y: 0 }; if (L.x < cam.x - 120 || L.x > cam.x + VW / ZOOM + 120) return;
    const broken = sdgBeaten(pr), pulse = 0.5 + 0.5 * Math.sin(now / 500);
    drawSealStone(Math.round(L.x - 52), Math.round(L.y + 10), 0, broken, pulse, now);
    drawSealStone(Math.round(L.x + 52), Math.round(L.y + 10), 1, broken, pulse, now + 780);
    if (broken || Math.hypot(p.x - L.x, p.y - L.y) > 220 || (w.sdgM && !w.sdgM.dead)) return;
    text('THE SUN SEAL', L.x, L.y - 66, '#ffd27a', 7.5);
    text(sdgOf(pr).key ? 'it stirs as you come near' : `${SDG.giver} in Mirage Springs knows of it`, L.x, L.y - 56, '#e8d8ff', 7);
  };
}

// ---- THE SUN SEAL, the side quest that hands over the key
if (typeof SIDE_QUESTS !== 'undefined' && !SIDE_QUESTS.some(q => q.id === SDG.quest)) SIDE_QUESTS.push(
  { id: SDG.quest, name: 'The Sun Seal', lv: SDG.lv, zone: SDG.zone, town: 4, giver: SDG.giver, steps: [
    { type: 'talk', who: SDG.giver, say: ['Forty crossings, and on every one I passed two old stones out on the far sands. Rune stones, the violet kind.', 'Something sleeps between them. The caravans call it the Sun Warden. It used to guard the road. Now it only dreams, and it dreams of fire.', 'Go and look at the Twin Buttes first. That is where it walked, in the old days. You will see what I mean.'], hint: `Talk to ${SDG.giver} in Mirage Springs` },
    { type: 'visit', lm: 'The Twin Buttes', say: ['Black scorch marks run up both buttes, higher than any campfire could reach.', 'The sand between them has turned to glass in places. The creatures here circle it and will not cross.'], hint: 'Go to the Twin Buttes in the Sunscorch Desert' },
    { type: 'hunt', zone: SDG.zone, n: 20, say: 'The beasts of the sands have caught the Warden\'s restlessness. Calm the road a little.', hint: 'Calm the Sunscorch Desert\'s beasts' },
    { type: 'talk', who: SDG.giver, say: ['Glass, you say. Then it is the Warden, and it is waking on its own.', 'Better it wakes for you than for the next caravan. My grandmother carried this, and hers before her: the Sun Seal Key.', 'Walk up to the stones with it and the seal will open. Be ready when it does.'], hint: `Tell ${SDG.giver}` },
  ], reward(game) {
    const pr = game.profile; (pr.sdg = pr.sdg || {}).key = true;
    let where = ''; try { const L = game.world && game.world.overworld && sdgLair(game.world); if (L) where = ` (the seal stones in ${areaName(L.R)})`; } catch (e) { where = ''; }
    return `the SUN SEAL KEY${where}`;
  } });
// the tracker line once the key is yours, until the Warden falls
{
  const base = sqTracker;
  sqTracker = (game, y) => {
    y = base(game, y); const pr = game.profile;
    if (!pr || !sdgOf(pr).key || sdgBeaten(pr)) return y;
    const L = game.world && game.world.sdgLair;
    text('◆ The Sun Warden', VW - 8, y, '#8fd8ff', 7.5, 'right'); text(`Break the Sun Seal${L ? ` in ${areaName(L.R)}` : ' in the far desert'} (Lv ${SDG.lv})`, VW - 8, y + 10, '#fff4d8', 7, 'right');
    return y + 22;
  };
}
