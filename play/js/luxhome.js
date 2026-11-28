'use strict';
// LATE-GAME GOLD SINKS, ALL COSMETIC (G7, batch 5, 2026-11-27; the user said "begin"). Nothing here changes power: it is
// what a rich hero can spend gold on to make home theirs. All of it lives in the Home Catalogue (the book by the wall,
// homelife.js) and uses the game's own art, recoloured the Soul Frames way (soulframes.js: a CSS filter, baked once):
//   BUY       three furniture SETS of late pieces, 50,000 to 500,000 G (Moonlit, Rose Gold and Jade; Jade after the Frost
//             Guardian). Each is an existing piece in a new colour. Comfort is modest (Well Rested is capped anyway).
//   ROOMS     three more HOUSE STYLES (floor, walls and rug from the house's own tiles, in new pairings), bought once
//             (pr.home.styles), then picked at the wardrobe like the four free ones. Unbought ones are skipped there.
//   OUTFITS   partner outfits: a dye for your partner's clothes (pr.outfits owned, pr.partner.outfit worn), painted once
//             onto their sprite sheet the way the hero's Stylist colours are (style.js pixelPart / applyColor). Co-op
//             friends see the partner's usual colours (the outfit is not sent).
//   FESTIVAL  the festival stall: each season week (Frost, Ember, Storm, Gale) brings two decorations in that week's colour
//             that can only be bought that week. Bought pieces stay yours for good.
// Saved fields (all optional, old saves simply have none): pr.home.styles, pr.outfits, pr.partner.outfit.
const LUX = { cache: {}, col: '#ffd27a',
  f: {
    moon: 'sepia(0.6) hue-rotate(180deg) saturate(0.8) brightness(1.15)', rose: 'sepia(0.6) hue-rotate(300deg) saturate(1.3) brightness(1.05)',
    jade: 'sepia(0.7) hue-rotate(95deg) saturate(1.3)', frost: 'sepia(0.6) hue-rotate(170deg) saturate(0.6) brightness(1.25)',
    ember: 'sepia(0.7) hue-rotate(-20deg) saturate(1.8)', storm: 'sepia(0.6) hue-rotate(230deg) saturate(1.2)', gale: 'sepia(0.6) hue-rotate(70deg) saturate(1.1) brightness(1.1)',
  } };
// id, name, filter, art (n: frames), gold, comfort; set: its set's name; fest: the season week it is sold in (0-3)
const LUX_DECOR = [
  { id: 'lux_mlamp', name: 'Moonlit Lamp', fx: 'moon', art: '034:0', gold: 50000, set: 'Moonlit' },
  { id: 'lux_mpillar', name: 'Moonlit Pillar', fx: 'moon', art: '034:1', gold: 60000, set: 'Moonlit' },
  { id: 'lux_mbanner', name: 'Moonlit Banner', fx: 'moon', art: '038', n: 10, ms: 130, gold: 90000, set: 'Moonlit' },
  { id: 'lux_mseat', name: 'Moonlit Seat', fx: 'moon', art: '039:0', gold: 140000, set: 'Moonlit' },
  { id: 'lux_mfount', name: 'Moonlit Fountain', fx: 'moon', art: '032:2', gold: 220000, set: 'Moonlit' },
  { id: 'lux_rorb', name: 'Rose Gold Orb', fx: 'rose', art: '035:1', gold: 75000, set: 'Rose Gold' },
  { id: 'lux_rthrone', name: 'Rose Gold Throne', fx: 'rose', art: '039:1', gold: 160000, set: 'Rose Gold' },
  { id: 'lux_rstatue', name: 'Rose Gold Statue', fx: 'rose', art: '037:0', gold: 200000, set: 'Rose Gold' },
  { id: 'lux_rpool', name: 'Rose Gold Pool', fx: 'rose', art: '032:1', gold: 260000, set: 'Rose Gold', flat: true, s: 0.7 },
  { id: 'lux_jbench', name: 'Jade Bench', fx: 'jade', art: '034:4', gold: 100000, set: 'Jade', late: true },
  { id: 'lux_jstatue', name: 'Jade Statue', fx: 'jade', art: '037:0', gold: 300000, set: 'Jade', late: true },
  { id: 'lux_jdemon', name: 'Jade Demon Head', fx: 'jade', art: '061', n: 2, ms: 500, gold: 500000, set: 'Jade', late: true },
  { id: 'lux_flamp', name: 'Frost Lantern', fx: 'frost', art: '034:0', gold: 60000, fest: 0 },
  { id: 'lux_ffount', name: 'Frost Fountain', fx: 'frost', art: '032:2', gold: 120000, fest: 0 },
  { id: 'lux_ecaul', name: 'Ember Cauldron', fx: 'ember', art: '020', n: 4, ms: 180, gold: 60000, fest: 1 },
  { id: 'lux_ebanner', name: 'Ember Banner', fx: 'ember', art: '038', n: 10, ms: 130, gold: 120000, fest: 1 },
  { id: 'lux_sorb', name: 'Storm Orb', fx: 'storm', art: '035:1', gold: 60000, fest: 2 },
  { id: 'lux_spillar', name: 'Storm Pillar', fx: 'storm', art: '034:1', gold: 120000, fest: 2 },
  { id: 'lux_gfan', name: 'Gale Fan', fx: 'gale', art: '071', n: 4, ms: 110, gold: 60000, fest: 3 },
  { id: 'lux_gbush', name: 'Gale Bush', fx: 'gale', art: '034:6', gold: 120000, fest: 3 },
];
// into the catalogue: a "lux:<filter>:<art>" key, with frame aliases so every existing drawing path finds the frame
for (const L of LUX_DECOR) {
  const key = `lux:${L.fx}:${L.art}`;
  if (L.n) for (let i = 0; i < L.n; i++) HA.frames[`${key}:${i}`] = HA.frames[`${L.art}:${i}`]; else HA.frames[key] = HA.frames[L.art];
  const d = { id: L.id, name: L.name, art: key, n: L.n, ms: L.ms, gold: L.gold, comfort: 6, flat: L.flat, s: L.s, lux: L };
  if (L.late) d.need = needZone(3, 'Frost');
  if (!decorOf(L.id)) HOME_DECOR.push(d);
}
// a frame in a lux colour: baked once into its own little canvas, then drawn like the plain one
function luxFrame(key) {
  if (LUX.cache[key]) return LUX.cache[key];
  const i = key.indexOf(':', 4), fid = key.slice(4, i), real = key.slice(i + 1), r = HA.frames[real], im = img(HA.img);
  if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d');
  g.filter = LUX.f[fid] || 'none'; g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  return (LUX.cache[key] = { c, r });
}
{
  const base = drawHomeArt;
  drawHomeArt = (key, x, y, s = 1, ground = false) => {
    if (typeof key !== 'string' || key.slice(0, 4) !== 'lux:') return base(key, x, y, s, ground);
    const F = luxFrame(key); if (!F) return; const r = F.r;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(F.c, Math.round(x + r[4] * s), Math.round(y + (ground ? -r[3] / 2 * s : r[5] * s)), r[2] * s, r[3] * s);
  };
}
// the catalogue row's little picture, in its colour
const luxRowDraw = d => (x, y) => { const F = luxFrame(d.n ? `${d.art}:0` : d.art); if (!F) return; const r = F.r, s = Math.min(1, 20 / r[2], 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(F.c, x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };

// ---------------------------------------------------------------- house styles (ROOMS tab, then the wardrobe)
const LUX_STYLES = [
  { id: 'moonstone', name: 'Moonstone Hall', floor: 33, wall: 38, rug: 2, gold: 50000 },
  { id: 'harvest', name: 'Harvest Loft', floor: 44, wall: 37, rug: 21, gold: 80000 },
  { id: 'teahouse', name: 'Lantern Teahouse', floor: 57, wall: 18, rug: 12, gold: 120000 },
];
for (const S of LUX_STYLES) {
  if (HOME_STYLES.some(x => x.lux === S.id)) continue;
  const i = HOME_STYLES.length, H = { name: S.name, floor: S.floor, wall: S.wall, rug: S.rug, lux: S.id, gold: S.gold };
  HOME_STYLES.push(H); WG_MAPS['home_s' + i] = buildHomeMap(H); HOME_LAYOUTS.push('home_s' + i);
}
const luxStyleOwned = (pr, i) => { const S = HOME_STYLES[i]; return !!S && (!S.lux || !!(homeBits(pr).styles || {})[S.lux]); };
{
  const base = updateWardrobe;
  updateWardrobe = (game, m, ...a) => {
    const pr = game.profile, H = homeOf(pr), rows = wardrobeRows(pr), r = rows[m.cur], N = HOME_LAYOUTS.length;
    const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0, ok = hit(...KEYS_OK);
    if (r && r.k === 'layout' && (lr || ok)) {   // (the wardrobe steps by one: start it one short of the next style you own)
      const step = lr || 1; let t = H.layout || 0;
      for (let k = 0; k < N; k++) { t = (t + step + N) % N; if (luxStyleOwned(pr, t)) break; }
      H.layout = (t - step + N) % N;
    }
    return base(game, m, ...a);
  };
  const wr = wardrobeRows;
  wardrobeRows = pr => wr(pr).map(r => {
    if (r.k !== 'layout') return r;
    const H = homeOf(pr), own = HOME_STYLES.map((S, i) => i).filter(i => luxStyleOwned(pr, i)), at = own.indexOf(H.layout || 0);
    return { ...r, name: `Style: ${(HOME_STYLES[H.layout] || HOME_STYLES[0]).name} (${at + 1} of ${own.length})`, sub: own.length > 4 ? r.sub : `${r.sub} · more in the Home Catalogue` };
  });
}

// ---------------------------------------------------------------- partner outfits (OUTFITS tab)
const LUX_OUTFITS = [
  { id: 'moonlit', name: 'Moonlit Coat', swatch: '#d8e8ff', h: 212, s: 0.35, l: 1.25, gold: 80000 },
  { id: 'rose', name: 'Rose Silk', swatch: '#ff9ac8', h: 335, s: 0.85, l: 1.1, gold: 120000 },
  { id: 'jade', name: 'Jade Robe', swatch: '#5ae0a8', h: 155, s: 0.8, l: 0.95, gold: 160000 },
  { id: 'velvet', name: 'Midnight Velvet', swatch: '#6a5ab0', h: 255, s: 0.6, l: 0.62, gold: 220000 },
  { id: 'festgold', name: 'Festival Gold', swatch: '#ffc83c', h: 44, s: 1.0, l: 1.08, gold: 320000 },
];
const luxOutfit = id => LUX_OUTFITS.find(o => o.id === id) || null;
// the clothes (style.js pixelPart 'outfit') take the dye; skin and the blond hair stay. Painted once per sheet and outfit.
const LUX_DYED = new WeakMap();
function luxDye(src, O) {
  if (!src) return src; let M = LUX_DYED.get(src); if (!M) { M = {}; LUX_DYED.set(src, M); } if (M[O.id]) return M[O.id];
  try {
    const c = document.createElement('canvas'); c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height; if (!c.width || !c.height) return src;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0); const D2 = g.getImageData(0, 0, c.width, c.height), px = D2.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (pixelPart(h, s, l) !== 'outfit') continue; const rgb = applyColor(h, s, l, O); if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
    }
    g.putImageData(D2, 0, 0); return (M[O.id] = c);
  } catch (e) { return src; }
}
{
  const base = partnerBank;
  partnerBank = (...a) => {
    const b = base(...a);
    try {
      const G = window.GAME, P = G && G.profile && partnerOf(G.profile), O = P && P.outfit && luxOutfit(P.outfit);
      if (O && a.length >= 2 && a[0] === P.id && (a[1] === P.paint || (G.menu && G.menu.type === 'pstyle'))) b.canvas = luxDye(b.canvas, O);
    } catch (e) {}
    return b;
  };
}

// ---------------------------------------------------------------- the catalogue's new tabs and rows
DECOR_TABS.push('OUTFITS', 'FESTIVAL');
const LUX_TAB = { outfits: DECOR_TABS.indexOf('OUTFITS'), fest: DECOR_TABS.indexOf('FESTIVAL') };
const luxWeek = pr => { try { return seasonWeekNo(seasonState(pr)); } catch (e) { return 0; } };
const luxSwatch = col => (x, y) => { ctx.fillStyle = col; rrect(ctx, x - 7, y - 7, 14, 14, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - 6.5, y - 6.5, 13, 13, 3); ctx.stroke(); };
function luxRows(pr, m) {
  const H = homeBits(pr), gold = pr.gold || 0;
  if (m.tab === LUX_TAB.outfits) {
    const P = partnerOf(pr), on = P && !P.dead ? P.outfit || null : null, own = pr.outfits || {};
    return [{ outfit: null, draw: luxSwatch('#7a6450'), name: 'Their own clothes', sub: P && !P.dead ? `${P.name} as they came · colours still at the Stylist` : 'No partner with you just now', right: on ? 'WEAR' : 'WORN', rightCol: on ? '#8fffb0' : '#ffd23f' },
      ...LUX_OUTFITS.map(O => ({ outfit: O.id, draw: luxSwatch(O.swatch), name: O.name, sub: own[O.id] ? 'Yours: Enter to wear it' : 'A dye for your partner’s clothes (looks only)', right: own[O.id] ? (on === O.id ? 'WORN' : 'WEAR') : fmtG(O.gold), rightCol: own[O.id] ? (on === O.id ? '#ffd23f' : '#8fffb0') : gold >= O.gold ? '#ffd23f' : '#ff8a8a' }))];
  }
  const wk = luxWeek(pr), W = (typeof SEASON_WEEKS === 'object' && SEASON_WEEKS[wk]) || { name: 'This week', col: '#ffe9a8' };
  return [{ info: true, icon: homeIcon(22), name: `The festival stall · ${W.name}`, sub: 'New wares each season week; what you buy stays yours', col: W.col },
    ...HOME_DECOR.filter(d => d.lux && d.lux.fest === wk).map(d => ({ d, draw: luxRowDraw(d), name: d.name, sub: `${W.name} only · Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: fmtG(d.gold), rightCol: gold >= d.gold ? '#ffd23f' : '#ff8a8a' }))];
}
{
  const base = decorRows;
  decorRows = (pr, m) => {
    if (m.tab === LUX_TAB.outfits || m.tab === LUX_TAB.fest) return luxRows(pr, m);
    let rows = base(pr, m);
    if (m.tab === 0) rows = rows.filter(r => !(r.d && r.d.lux && r.d.lux.fest != null)).map(r => r.d && r.d.lux ? { ...r, draw: luxRowDraw(r.d), sub: `${r.d.lux.set} set · ${r.sub}` } : r);
    else if (m.tab === 1) rows = rows.map(r => r.d && r.d.lux ? { ...r, draw: luxRowDraw(r.d) } : r);
    else if (m.tab === 2) {
      const own = homeBits(pr).styles || {};
      rows = [...rows, ...HOME_STYLES.filter(S => S.lux).map(S => ({ style: S.lux, icon: ITEM2_BASE + 979, name: `House style: ${S.name}`, sub: own[S.lux] ? 'Yours: pick it at the wardrobe' : 'New floor, walls and rug for the house (looks only)', right: own[S.lux] ? 'OWNED' : fmtG(S.gold), rightCol: own[S.lux] ? '#ffd23f' : (pr.gold || 0) >= S.gold ? '#8fffb0' : '#ff8a8a' }))];
    }
    return rows;
  };
}
function luxAct(game, m, r) {
  const pr = game.profile, H = homeBits(pr);
  if (r.info) return;
  if (r.style) {
    H.styles = H.styles || {}; if (H.styles[r.style]) { game.toast('Already yours: pick it at the wardrobe', '#c9c1a8'); return; }
    const S = HOME_STYLES.find(x => x.lux === r.style); if ((pr.gold || 0) < S.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= S.gold; H.styles[r.style] = true; game.toast(`${S.name} is yours: pick it at the wardrobe`, LUX.col); game.save(); return;
  }
  if (r.d) {
    if ((pr.gold || 0) < r.d.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= r.d.gold; H.stock[r.d.id] = (H.stock[r.d.id] || 0) + 1; game.toast(`Bought ${r.d.name}: open PLACE to set it down`, '#ffd27a'); game.save(); return;
  }
  if (m.tab !== LUX_TAB.outfits) return;
  const P = partnerOf(pr), own = pr.outfits = pr.outfits || {};
  if (r.outfit && !own[r.outfit]) {
    const O = luxOutfit(r.outfit); if ((pr.gold || 0) < O.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= O.gold; own[O.id] = true; game.toast(`${O.name} bought`, LUX.col);
  }
  if (!P || P.dead) { game.toast('No partner with you to wear it (it waits for them)', '#c9c1a8'); game.save(); return; }
  P.outfit = r.outfit || null; game.save();
  if (typeof partnerRefit === 'function' && game.world && game.world.actors.some(a => a.heroPartner)) partnerRefit(game);
  game.toast(r.outfit ? `${P.name} wears the ${luxOutfit(r.outfit).name}` : `${P.name} is back in their own clothes`, HERO_P.col);
}
{
  const base = updateDecor;
  updateDecor = (game, m, ...a) => {
    const pr = game.profile, rows = decorRows(pr, m), r = rows[m.cur];
    // (on ROOMS, a step and Enter in one frame could land base's Enter on a style row it does not know: that Enter waits)
    if (m.tab === 2) { const k = navInput(); if ((k.u || k.d) && k.ok) consume(...KEYS_OK); }
    if (m.tab !== LUX_TAB.outfits && m.tab !== LUX_TAB.fest && !(m.tab === 2 && r && r.style)) return base(game, m, ...a);
    const nav = panelNav(m, rows.length, DECOR_TABS.length); if (nav.back) { game.closeMenu(); return; }
    const r2 = decorRows(pr, m)[m.cur]; if (!nav.ok || !r2) return;
    luxAct(game, m, r2);
  };
}
