'use strict';
// K3 (batch 5, 2026-11-27): FISHING OUT IN THE WILDS. Two anglers sit in the zones themselves, each with a water of its own,
// eleven fish of its own and its own page in the Fish Book, fished in the same window as the towns' waters (townlife.js):
//   TWILIGHT GROVE   Night Angler Wren, on a shore of the grove's river woods: FIREFLY FISHING. The grove's fish only rise
//                    from dusk to dawn (the game's own clock, daynight.js); by day Wren says to come back at dusk.
//   SKYREACH ISLES   Cloud Angler Pell, at the foot of an island where the land ends in open sky: CLOUD FISHING, the line
//                    dropped off the cloud edge.
// Each spot is found once per world from the world seed (the same place every visit): open ground, no tree or rock over it, and
// water (or sky) right below. Enter beside the angler (the Wilds' talk key, as for the wells and travellers). The fish are cells
// of the fish sheet ('Critters of Yonder - Gone Fishing' by Ajiyuu) in new colours, as the oasis fish are (FISH_ART).
// Nothing new is saved: catches go into the Fish Book (pr.town.fish) like any other.
const ZFISH = { near: 34, tell: 120, spots: [
  { zone: 1, key: 'grove', npc: '110', name: 'Night Angler Wren', kind: 'water' },
  { zone: 2, key: 'clouds', npc: '113', name: 'Cloud Angler Pell', kind: 'sky' },
] };
// the two waters' fish ([name, rarity, gold]) and their art ([sheet row, cell, colour filter]); each rarity has at least one fish
{
  const add = (rows, art) => {
    const t = FISH.length;
    FISH.push(rows.map(([name, rar, gold], k) => ({ id: `${t}.${k}`, name, rar, gold })));
    art.forEach((A, k) => { FISH_ART[`${t}.${k}`] = A; });
    return t;
  };
  ZFISH.grove = add(
    [['Dusk Minnow', 0, 30], ['Mossback Chub', 0, 35], ['Firefly Dace', 0, 40], ['Lantern Loach', 1, 120], ['Owl-Eye Perch', 1, 140], ['Shadow Bream', 1, 160],
     ['Glowworm Eel', 2, 400], ['Moonscale Trout', 2, 450], ['Wisp Pike', 3, 1000], ['Starlit Koi', 3, 1200], ['The Grove Dreamer', 4, 3000]],
    [[1, 1, 'hue-rotate(30deg) saturate(1.2) brightness(0.95)'], [0, 0, 'hue-rotate(60deg) saturate(1.3)'], [1, 3, 'hue-rotate(-120deg) saturate(1.6) brightness(1.2)'],
     [0, 8, 'hue-rotate(40deg) saturate(1.8) brightness(1.5)'], [0, 1, 'hue-rotate(200deg) saturate(1.1)'], [1, 7, 'hue-rotate(220deg) saturate(0.8) brightness(0.8)'],
     [1, 8, 'hue-rotate(110deg) saturate(1.6) brightness(1.2)'], [0, 3, 'saturate(0.3) brightness(1.35)'], [1, 10, 'hue-rotate(180deg) saturate(1.4) brightness(1.25)'],
     [0, 10, 'hue-rotate(210deg) saturate(1.4) brightness(1.15)'], [1, 11, 'hue-rotate(60deg) saturate(1.5) brightness(1.2)']]);
  ZFISH.clouds = add(
    [['Cloud Minnow', 0, 45], ['Puff Gudgeon', 0, 50], ['Breeze Dace', 0, 55], ['Skylark Trout', 1, 160], ['Mist Herring', 1, 180], ['Lavender Carp', 1, 200],
     ['Gale Flounder', 2, 520], ['Sunwing Flyer', 2, 600], ['Rainbow Glider', 3, 1400], ['Storm Pike', 3, 1600], ['The Sky Whale', 4, 4500]],
    [[1, 0, 'saturate(0.25) brightness(1.5)'], [1, 1, 'saturate(0.5) brightness(1.4)'], [1, 3, 'hue-rotate(20deg) saturate(0.7) brightness(1.3)'],
     [0, 3, 'hue-rotate(180deg) saturate(1.1) brightness(1.25)'], [1, 4, 'saturate(0.4) brightness(1.45)'], [0, 5, 'hue-rotate(-70deg) saturate(0.9) brightness(1.15)'],
     [1, 2, 'saturate(0.3) brightness(1.6)'], [0, 11, 'sepia(0.5) saturate(2) hue-rotate(-5deg) brightness(1.3)'], [1, 9, 'hue-rotate(120deg) saturate(1.6) brightness(1.2)'],
     [1, 10, 'hue-rotate(200deg) saturate(0.8) brightness(1.1)'], [1, 7, 'hue-rotate(180deg) saturate(0.6) brightness(1.6)']]);
  // the scenes: a moonlit river under dark trees; open sky with cloud banks and a lavender stone pier
  FISH_LOOK[ZFISH.grove] = { sky: ['#1a1838', '#3a3670'], hill: '#262a48', tree: '#1c3436', tree2: '#264446', water: ['#3a5a8a', '#2e4a7a', '#243c68', '#1c3058', '#152548', '#0e1a38'], band: 'rgba(190,210,255,0.35)', pad: ['#2a5a3a', '#4a8a5a', '#163a24'], flower: ['#e8d8ff', '#fff0a0'], reed: ['#3a5a3a', '#4a6a40'], head: '#4a3a24', wood: ['#4a3420', '#33220f', '#6a4a2a'] };
  FISH_LOOK[ZFISH.clouds] = { sky: ['#8ccaf6', '#e4f4ff'], hill: '#ffffff', tree: '#e4ecff', tree2: '#cfdcf8', water: ['#f4f8ff', '#e2ecfc', '#cddcf6', '#b4c8ee', '#9cb4e4', '#86a0d8'], band: 'rgba(255,255,255,0.75)', pad: ['#ffffff', '#ffffff', '#c8d4f0'], flower: null, reed: ['#b0a0d0', '#d0c4ec'], head: '#8a7ab0', wood: ['#6a5a7a', '#4a3e5a', '#8a7a9a'] };
  FISH_FRAME[ZFISH.grove] = ['#e8f8b0', '#6a8ad8']; FISH_FRAME[ZFISH.clouds] = ['#ffffff', '#9ab8f0'];
  FISH_TITLE[ZFISH.grove] = 'FIREFLY FISHING'; FISH_TITLE[ZFISH.clouds] = 'CLOUD FISHING';
  // their Fish Book pages (townlife.js FISH_BOOK_TABS), in the zones' own colours
  FISH_BOOK_TABS[ZFISH.grove] = { name: 'Grove', frame: { top: '#e0d8ff', bot: '#6a6ac8', fill: '#161428' } };
  FISH_BOOK_TABS[ZFISH.clouds] = { name: 'Clouds', frame: { top: '#ffffff', bot: '#8ab0e8', fill: '#1c2238' } };
}
// the grove's fish bite from dusk to dawn
const zfBiting = () => nightNow() > 0;
function zfMenu(S) { const m = fishMenu(0); m.town = null; m.set = ZFISH[S.key]; m.zfish = S.key; return m; }

// ---- finding each spot (once per world, from the world seed)
const zfOpen = (w, x, y) => mapReach(w.map, x, y) && !w.blocked(x, y) && !w.blocked(x - 10, y) && !w.blocked(x + 10, y) && !w.blocked(x, y - 8);
// nothing drawn over the spot or just behind it: no tree, rock or well
function zfClear(w, x, y) {
  for (const o of w.objects) {
    if (o.remove || Math.abs(o.x - x) > 200) continue;
    const r = objRec(o.bank, o.fi); if (!r) continue;
    const ox = o.x + r[4], oy = o.y + r[5];
    if (ox < x + 20 && ox + r[2] > x - 20 && oy < y + 12 && oy + r[3] > y - 36) return false;
  }
  return true;
}
// a sky cell of an island map (worldgen.js skyify lays open sky as tile 1)
function zfSky(R, tx, ty) {
  const M = MAPS[R.map]; if (!M || R.tileset !== ISLES.ts) return false;
  const lx = tx - R.ox, ly = ty - R.oy; if (lx < 0 || ly < 0 || lx >= M.w || ly >= M.h) return false;
  return ((M.ground[ly * M.w + lx] & 0xff) - 1) === 1;
}
function zfSpotIn(w, R, S, r) {
  const cells = []; for (let ty = R.oy + 3; ty < R.oy + R.h - 3; ty++) for (let tx = R.ox + 3; tx < R.ox + R.w - 3; tx++) cells.push([tx, ty]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
  const P = (tx, ty) => [tx * T + 8, ty * T + 8], wet = (tx, ty) => !mapReach(w.map, ...P(tx, ty)) && waterAtPx(...P(tx, ty));
  for (const [tx, ty] of cells) {
    const [x, y] = P(tx, ty);
    if (S.kind === 'sky') {
      // the foot of an island: open ground here and either side, the rim below, then open sky
      if (mapReach(w.map, x, y + 16) || mapReach(w.map, x - 16, y + 16) || mapReach(w.map, x + 16, y + 16)) continue;
      if (!(zfSky(R, tx, ty + 2) || zfSky(R, tx, ty + 3)) || !(zfSky(R, tx - 1, ty + 2) || zfSky(R, tx - 1, ty + 3)) || !(zfSky(R, tx + 1, ty + 2) || zfSky(R, tx + 1, ty + 3))) continue;
      if (!zfOpen(w, x, y) || !zfOpen(w, x - 16, y) || !zfOpen(w, x + 16, y) || inTown(x) || !zfClear(w, x, y)) continue;
      return { x, y, dir: 2, R };
    }
    // a shore: water below (two deep, three wide), or to one side
    let dir = -1;
    if (wet(tx, ty + 1) && wet(tx, ty + 2) && wet(tx - 1, ty + 1) && wet(tx + 1, ty + 1)) dir = 2;
    else if (wet(tx + 1, ty) && wet(tx + 2, ty) && wet(tx + 1, ty - 1) && wet(tx + 1, ty + 1)) dir = 1;
    else if (wet(tx - 1, ty) && wet(tx - 2, ty) && wet(tx - 1, ty - 1) && wet(tx - 1, ty + 1)) dir = 3;
    if (dir < 0 || !zfOpen(w, x, y) || inTown(x) || !zfClear(w, x, y)) continue;
    if (dir === 2 ? !(zfOpen(w, x - 16, y) || zfOpen(w, x + 16, y)) : !(zfOpen(w, x, y - 16) || zfOpen(w, x, y + 16))) continue;
    return { x, y, dir, R };
  }
  return null;
}
function zfFind(w, S) {
  const r = rng(hashStr(`zfish${S.key}${WORLD_SEED}`)), regs = zoneRegions(S.zone).filter(R => !R.subOf);
  const order = regs.map(R => ({ R, k: r() })).sort((a, b) => a.k - b.k).map(q => q.R);
  for (const R of order) { const at = zfSpotIn(w, R, S, r); if (at) return at; }
  return null;
}
function zfPlace(w) {
  if (w.zfPut || !w.overworld || w.interior || w.cave || w.rift || !w.map || !w.map.reach) return; w.zfPut = true;
  for (const S of ZFISH.spots) {
    if (!D.npcs[S.npc]) continue;
    let at = null; try { at = zfFind(w, S); } catch (e) { console.warn('wildfish: no spot', e); }
    if (!at) continue;
    const a = baseActor('npc', 2, at.x, at.y);
    Object.assign(a, { npc: S.npc, label: S.name, h: 26, home: { x: at.x, y: at.y }, dir: at.dir, ai: { t: 0, still: true }, zfish: S.key });
    w.actors.push(a);
  }
}
// (placed after the wild wells go down, so a well never lands on an angler: wellquest.js wellsPlace)
{ const base = wellTick; wellTick = (game, w) => { const r = base(game, w); zfPlace(w); return r; }; }
const zfNear = (w, d0 = ZFISH.near) => { const p = w.player; let best = null, bd = d0; for (const a of w.actors) if (a.zfish && !a.remove) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } } return best; };

// ---- Enter beside an angler (main.js asks wellLuck in the Wilds)
function zfTalk(game, w) {
  if (!w.overworld || w.interior) return false;
  const a = zfNear(w); if (!a) return false;
  const S = ZFISH.spots.find(q => q.key === a.zfish); if (!S || ZFISH[S.key] == null) return false;
  if (S.key === 'grove' && !zfBiting()) { game.openDialog(a.label, 'Nothing bites in the grove by daylight. Come back at dusk, when the fireflies come out. The fish rise to look at them.', null); return true; }
  game.openDialog(a.label, S.key === 'grove' ? 'Sit, sit. Mind the fireflies, they like the float. The fish here only wake after dark, and they are curious.' : 'Drop the line over the edge, all the way down into the cloud. Things swim in there. Do not ask me how.', null);
  game.menu.onDone = () => game.openMenu(zfMenu(S));
  return true;
}
{ const base = wellLuck; wellLuck = (game, w) => zfTalk(game, w) || base(game, w); }

// ---- the grove's fish wait for the dark
{
  const base = updateFish;
  updateFish = (game, m, dt) => { if (m.zfish === 'grove' && m.st === 'wait' && !zfBiting()) m.t = 0; return base(game, m, dt); };
}
// the fishing window: fireflies over the grove's water (and a word when dawn comes while you sit)
{
  const base = drawFish;
  drawFish = (game, m, now) => {
    base(game, m, now);
    if (m.zfish !== 'grove') return;
    const W = 400, x0 = VW / 2 - W / 2, wx = x0 + 18, wy = VH / 2 - 125 + 40, ww = W - 36 - (m.st === 'reel' ? 58 : 0), wh = 128;
    ctx.save(); ctx.beginPath(); rrect(ctx, wx, wy, ww, wh, 6); ctx.clip();
    if (m.st !== 'done') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const t = now / 1000, blink = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7); if (blink < 0.3) continue;
        const x = wx + ((((i * 53 + Math.sin(t * 0.4 + i) * 30 + t * 6 * (i % 2 ? 1 : -1)) % ww) + ww) % ww), y = wy + 18 + ((i * 37) % 70) + Math.sin(t * 0.7 + i * 2) * 8;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, `rgba(220,255,140,${0.45 * blink})`); g.addColorStop(1, 'rgba(220,255,140,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.fillStyle = `rgba(248,255,190,${blink})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    ctx.restore();
    if (!zfBiting() && m.st === 'wait') { ctx.fillStyle = 'rgba(14,10,24,0.85)'; rrect(ctx, VW / 2 - 120, wy + 6, 240, 16, 5); ctx.fill(); text('Dawn is here: the grove fish have gone deep', VW / 2, wy + 14, '#ffe9a8', 7); }
  };
}

// ---- in the world: the angler's name and Enter prompt, a first word as you come near, and fireflies round Wren at night
{
  const base = drawJourney;
  drawJourney = (w, now) => {
    base(w, now);
    if (!w.overworld || w.interior || !w.player) return;
    const p = w.player, night = nightNow();
    for (const a of w.actors) {
      if (!a.zfish || a.remove) continue;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (a.zfish === 'grove' && night > 0.2 && d < 500) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) {
          const t = now / 1000, blink = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1); if (blink < 0.35) continue;
          const x = a.x + Math.sin(t * 0.5 + i * 1.9) * 26, y = a.y - 14 + Math.cos(t * 0.6 + i * 1.3) * 14;
          ctx.fillStyle = `rgba(220,255,140,${0.25 * blink * night})`; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
          ctx.fillStyle = `rgba(250,255,200,${blink * night})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
        ctx.restore();
      }
      if (d < 90) text(a.label, a.x, a.y - 50, '#ffe9a8', 7);
      if (d < ZFISH.near) text('Enter: fish', a.x, a.y - 41, '#ffffff', 7);
      const told = w.zfTold = w.zfTold || {};
      if (d < ZFISH.tell && !told[a.zfish] && window.GAME) { told[a.zfish] = true; GAME.toast(`${a.label} is fishing here. Press Enter beside them to fish`, '#9fd8ff'); }
    }
  };
}
