'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_21.js'] = 1;
// ==== js/morecards.js ====
'use strict';
// MORE CARDS, their looks (the cards themselves are in defs.js: HERO_CARDS, NPC_CARDS2, VARIANT; 2026-11-18).
//   HERO cards show the class's own hero (drawPlayerPreview, the class's default look) on the card.
//   ELITE variants wear a gold rim round their monster; GIANT variants are recoloured (each its own hue, fixed per monster) and, when
//   one fights for you, 1.35 times the size.
const MORECARDS = { eliteRim: 'sepia(0.35) saturate(1.3) brightness(1.1) drop-shadow(2px 0 0 #ffd23f) drop-shadow(-2px 0 0 #ffd23f) drop-shadow(0 2px 0 #ffd23f) drop-shadow(0 -2px 0 #ffd23f) drop-shadow(0 0 4px rgba(255,200,60,0.95))', giantScale: 1.35 };
const giantFilter = id => { const b = String(SPECIES[id] && SPECIES[id].base || id), h = 90 + (([...b].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0) % 180); return `hue-rotate(${h}deg) saturate(1.25) contrast(1.05)`; };
// the other kinds (2026-11-18): the element kinds tint the monster into their element's colour, keeping its shading
const vtint = (h, b = 1.05) => `sepia(0.75) saturate(2.2) hue-rotate(${h - 38}deg) brightness(${b})`;
const VARIANT_LOOK = {
  frost: vtint(200, 1.12), ember: vtint(12), venom: vtint(95), storm: vtint(55, 1.15), gale: vtint(150, 1.08),
  shadow: 'brightness(0.5) saturate(0.5) contrast(1.2) drop-shadow(0 0 3px rgba(150,80,255,0.9))',
  // (retuned 2026-11-19 so each kind still reads on the rank palettes: Radiant pale gold-white, Stone cool grey, Ancient bronze, Little pastel)
  radiant: 'grayscale(0.6) sepia(0.6) saturate(1.4) brightness(1.45) drop-shadow(0 0 3px rgba(255,240,170,0.95))',
  stone: 'grayscale(1) contrast(1.25) brightness(0.92)',
  ancient: 'sepia(1) saturate(1.6) hue-rotate(-12deg) brightness(0.82) contrast(1.2)',
  little: 'saturate(0.7) brightness(1.3) contrast(0.9)',
  crystal: 'saturate(0.35) brightness(1.35) hue-rotate(180deg) drop-shadow(0 0 2px rgba(180,240,255,0.95))',
};
const VARIANT_SCALE = { giant: 1.35, little: 0.75 };
const variantFilter = sp => { const S = typeof sp === 'string' && SPECIES[sp]; return !S || !S.variant ? null : S.variant === 'elite' ? MORECARDS.eliteRim : S.variant === 'giant' ? giantFilter(sp) : VARIANT_LOOK[S.variant] || null; };
// TINTED SHEETS (2026-11-19): a canvas filter on every draw is slow (the glows most of all, and on a phone), and a variant may be on
// screen many times over, or 56 times in the Monster Book. So each variant's frames are coloured once, each in its own padded cell
// (the gold rim and the glows can't bleed into a neighbour's frame), into one sheet per palette; the variant's bank is then a copy of
// its monster's with those sheets (registered in IMGS under 'tint:<id>:<pal>') and the frames moved to their new cells.
// PHONE LAG FIX (2026-11-28): a variant spawning in the Wilds had all its sheets coloured on the spot the first time it was drawn,
// each frame through the filter on its own (40-80 filter passes per palette, three palettes), a hitch as it came into view. Now
// the frames are laid out plain and the filter runs once over each whole sheet (the padding keeps each glow in its own cell, so it
// comes out the same), and a variant spawned in the Wilds (out of sight) has its sheets coloured one palette at a time in idle
// time (tintStep, queued by spawnMonster below and run by perfmemo.js PWARM); until they are ready it is drawn through the filter.
// COLOURING IN SMALL STEPS (2026-11-28, DESIGN.md "Colouring in small steps"): one palette in one idle job took 16-22 ms on the
// user's phone. Now an idle job (tintStep with a deadline) does one small step and hands it to the graphics card without waiting
// (perfmemo.js pwarmGpu, no read-back): the frames laid out a few at a time, then the filter run in bands of rows (TINT.stepPx
// pixels a step). A filter with glows is run as its parts one after another (the colour part, each drop-shadow), which gives the
// same pixels as the one filter; the colour part and the sharp drop-shadows go in bands (a sharp shadow's band reads a few rows
// more and is clipped to its rows), a blurred drop-shadow is one whole pass (cut in bands its blur comes out a little different).
// Checked pixel for pixel against the one-pass sheets. Without a deadline (tintedBank, the Monster Book) it is all done at once.
const TINT = { pad: 6, banks: {}, part: {}, stepPx: 32768, stepMs: 2, dl: { timeRemaining: () => 4 } };
// the filter's passes: colour functions together, each drop-shadow / blur on its own; ov: 0 colour only (bands), n a sharp
// shadow reaching n rows (bands reading n rows more, clipped), -1 one whole pass
function tintPasses(f) {
  const r = [], re = /(drop-shadow\((?:[^()]|\([^()]*\))*\)|blur\((?:[^()]|\([^()]*\))*\)|url\((?:[^()]|\([^()]*\))*\))/g;
  let last = 0, m;
  while ((m = re.exec(f))) { const pre = f.slice(last, m.index).trim(); if (pre) r.push(pre); r.push(m[0]); last = re.lastIndex; }
  const post = f.slice(last).trim(); if (post) r.push(post);
  return r.map(p => {
    if (!/^(drop-shadow|blur|url)\(/.test(p)) return { f: p, ov: 0 };
    const d = /^drop-shadow\(\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?(?:\s+([\d.]+)(?:px)?)?\s+[#a-z]/i.exec(p);
    if (d && !(+d[3] > 0)) return { f: p, ov: Math.ceil(Math.max(Math.abs(+d[1]), Math.abs(+d[2]))) + 2 };
    return { f: p, ov: -1 };
  });
}
function tintCanvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// one step of the palette being coloured; returns [pixels worked, the canvas drawn into, the finished sheet or null]
function tintUnit(Pt, B, im) {
  const P = TINT.pad, W = Pt.W, H = Pt.H;
  let J = Pt.J;
  if (!J) { const [a, ga] = tintCanvas(W, H); J = Pt.J = { a, ga, fi: 0, pi: 0, y: 0, src: null, dst: null, g: null }; }
  // the plain frames in their padded cells, a few at a time
  if (J.fi < B.frames.length) {
    let px = 0;
    while (J.fi < B.frames.length && px < TINT.stepPx) {
      const i = J.fi++, r = B.frames[i]; if (!r) continue;
      J.ga.drawImage(im, r[0], r[1], r[2], r[3], Pt.cells[i][0] + P, Pt.cells[i][1] + P, r[2], r[3]); px += r[2] * r[3] + 64;
    }
    if (J.fi >= B.frames.length) J.src = J.a;
    return [px, J.a, null];
  }
  // then the filter's passes, each in bands of rows (or whole)
  const p = Pt.ps[J.pi];
  if (!J.dst) [J.dst, J.g] = tintCanvas(W, H);
  const g = J.g;
  let px;
  if (p.ov < 0) { g.filter = p.f; g.drawImage(J.src, 0, 0); g.filter = 'none'; J.y = H; px = W * H; }
  else {
    const y0 = J.y, y1 = Math.min(H, y0 + Math.max(8, Math.floor(TINT.stepPx / W)));
    if (!p.ov) { g.filter = p.f; g.drawImage(J.src, 0, y0, W, y1 - y0, 0, y0, W, y1 - y0); g.filter = 'none'; px = W * (y1 - y0); }
    else {
      const s0 = Math.max(0, y0 - p.ov), s1 = Math.min(H, y1 + p.ov);
      g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip(); g.filter = p.f; g.drawImage(J.src, 0, s0, W, s1 - s0, 0, s0, W, s1 - s0); g.restore();
      px = W * (s1 - s0);
    }
    J.y = y1;
  }
  const c = J.dst;
  if (J.y >= H) { J.src = c; J.dst = J.g = null; J.y = 0; J.pi++; }
  if (J.pi < Pt.ps.length) return [px, c, null];
  Pt.J = null;
  return [px, c, c];
}
// tintStep(sp): all of it now (true when done, false while its art is loading). tintStep(sp, deadline): one idle job's worth
// (TINT.stepPx pixels, at most TINT.stepMs or the idle time left); 0 when there is more to do
function tintStep(sp, dl) {
  if (TINT.banks[sp]) return true;
  const f = variantFilter(sp), B = D.monsters[sp]; if (!f || !B || !B.frames) return true;
  // (not loaded yet: next time)
  const ims = (B.imgs || [B.img]).map(src => img(src)); if (ims.some(im => !im || !im.complete || !im.naturalWidth)) return false;
  let Pt = TINT.part[sp];
  if (!Pt) {
    const P = TINT.pad, cells = [], frames = [];
    let x = 0, y = 0, rowH = 0, W = 0; const MAXW = 1024;
    B.frames.forEach((r, i) => {
      if (!r) { frames.push(r); cells.push(null); return; }
      const w = r[2] + P * 2, h = r[3] + P * 2;
      if (x + w > MAXW) { x = 0; y += rowH; rowH = 0; }
      cells.push([x, y]); frames.push([x, y, w, h, r[4] - P, r[5] - P]); x += w; rowH = Math.max(rowH, h); W = Math.max(W, x);
    });
    Pt = TINT.part[sp] = { cells, frames, W: Math.max(1, W), H: Math.max(1, y + rowH), keys: [], ps: tintPasses(f), J: null };
  }
  const t0 = performance.now(), P = TINT.pad;
  const lim = dl ? Math.min(TINT.stepMs, dl.timeRemaining ? dl.timeRemaining() - 0.5 : TINT.stepMs) : Infinity;
  let px = 0;
  while (Pt.keys.length < ims.length) {
    const k = Pt.keys.length, im = ims[k];
    let c;
    if (!dl && !Pt.J) {
      // all at once (nothing begun on this palette): the plain frames, then the whole sheet through the filter in one pass
      const [a, ga] = tintCanvas(Pt.W, Pt.H);
      B.frames.forEach((r, i) => { if (r) ga.drawImage(im, r[0], r[1], r[2], r[3], Pt.cells[i][0] + P, Pt.cells[i][1] + P, r[2], r[3]); });
      const [c1, g] = tintCanvas(Pt.W, Pt.H); g.filter = f; g.drawImage(a, 0, 0); c = c1;
    } else {
      const u = tintUnit(Pt, B, im); px += u[0]; c = u[2];
      // (the step goes to the graphics card now, without a wait; with no WebGL, a finished sheet is read once as before)
      if (dl && !(typeof pwarmGpu === 'function' && pwarmGpu(u[1])) && c && typeof pwarmFlush === 'function') pwarmFlush(c);
    }
    if (c) { const key = `tint:${sp}:${k}`; IMGS[key] = c; Pt.keys.push(key); }
    if (dl && (px >= TINT.stepPx || performance.now() - t0 >= lim)) break;
  }
  if (Pt.keys.length < ims.length) return 0;
  TINT.banks[sp] = { ...B, imgs: Pt.keys, frames: Pt.frames }; delete TINT.part[sp];
  return true;
}
function tintedBank(sp) {
  if (TINT.banks[sp]) return TINT.banks[sp];
  for (let n = 0; n < 8; n++) if (tintStep(sp)) break;
  return TINT.banks[sp] || null;
}
// queued for idle time (perfmemo.js pwarmAdd); without it, built at once as before
function tintSoon(sp) {
  if (TINT.banks[sp] || !variantFilter(sp)) return;
  if (typeof pwarmAdd !== 'function') { tintedBank(sp); return; }
  // (one small step per idle job, painted there and then by tintStep, not in the frame that first shows it; 'step': more to do,
  // so PWARM keeps this job first and the monster is finished before the next one is begun)
  pwarmAdd('tint:' + sp, dl => { const r = tintStep(sp, dl || TINT.dl); return r === 0 ? 'step' : r; });
}
{
  const mp = monsterPreview;
  monsterPreview = (sp, x, y, maxW, maxH, tier = 0, now = 0, anim = 'idle', maxScale = 1.5) => {
    const S = typeof sp === 'string' && SPECIES[sp];
    if (S && S.hero != null && typeof drawPlayerPreview === 'function') {   // a hero card: the hero, standing, facing you
      const s = Math.min(maxScale * 1.6, maxH / 34, maxW / 24);
      try { ctx.save(); drawPlayerPreview(S.hero, null, null, 'idle', 2, x + maxW / 2, y + maxH / 2 + 20 * s, s, now, true); } catch (e) {} finally { ctx.restore(); }
      return;
    }
    const f = variantFilter(sp); if (!f) return mp(sp, x, y, maxW, maxH, tier, now, anim, maxScale);
    // (the coloured sheet: no filter per draw. TINT.noBuild: a one-off picture, casino.js casinoWallBake, takes the filter instead)
    const TB = TINT.noBuild ? TINT.banks[sp] : tintedBank(sp); if (TB) return mp(TB, x, y, maxW, maxH, tier, now, anim, maxScale);
    // (until it is ready: the filter, with the caller's own going last, so the book's dark silhouette of a monster not met yet stays dark)
    const prev = ctx.filter && ctx.filter !== 'none' ? ' ' + ctx.filter : '';
    ctx.save(); ctx.filter = f + prev; try { return mp(sp, x, y, maxW, maxH, tier, now, anim, maxScale); } finally { ctx.restore(); }
  };
  // a variant fighting for you (a deck companion or a summon): the giant is bigger
  const mm = makeMonster;
  makeMonster = (sp, ...rest) => { const m = mm(sp, ...rest); const S = SPECIES[sp], k = S && VARIANT_SCALE[S.variant]; if (m && k) { m.scale = (m.scale || 1) * k; m.h = Math.round((m.h || 28) * k); } return m; };
  // and drawn in its colours in the world
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const f = a && a.kind === 'monster' && variantFilter(a.sp); if (!f) return da(a, now, opts);
    // (world.js draws a.bank when set: the coloured sheet. In the world it is coloured in idle time: tintSoon above)
    if (!a.bank) { const TB = TINT.banks[a.sp]; if (TB) a.bank = TB; else tintSoon(a.sp); }
    if (a.bank) return da(a, now, opts);
    ctx.save(); ctx.filter = f; try { return da(a, now, opts); } finally { ctx.restore(); }
  };
}
// which card a foe drops: an elite foe its Elite card, an Alpha (a side area's giant) its Giant card
const variantCardOf = (sp, kind) => { const id = (kind === 'elite' ? 'el_' : 'gi_') + sp; return SPECIES[id] ? id : sp; };
// the Monster Book: beating an elite foe fills its Elite page as well, and beating a side area's Alpha its Giant page
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    try { if (m && !m.ally && typeof mbookKill === 'function') { if (m.elite && SPECIES['el_' + m.sp]) mbookKill(game, 'el_' + m.sp, mbookPlace(w, m.x)); if (m.alphaKey && SPECIES['gi_' + m.sp]) mbookKill(game, 'gi_' + m.sp, mbookPlace(w, m.x)); } } catch (e) {}
    return r;
  };
}
// VARIANTS IN THE WILDS: a few of a zone's spawns (MORESPAWN.chance) come as one of that zone's kinds, in its colours, with its own name
// and skill, and drop that kind's card (its m.sp is the variant's id). Not bosses or elites; the Elite and Giant come from elites/Alphas.
const MORESPAWN = { chance: 0.08, offZone: 0.2, kinds: [['gale', 'little', 'venom'], ['shadow', 'venom', 'ancient'], ['storm', 'gale', 'radiant'], ['frost', 'crystal', 'ancient'], ['ember', 'stone', 'radiant']] };
function makeVariantFoe(m, kind) {
  const vid = VARIANT[kind] && VARIANT[kind].pfx + m.sp; if (!vid || !SPECIES[vid]) return false;
  const v = makeMonster(vid, m.tier, m.x, m.y);
  for (const k of ['sp', 'plist', 'passives', 'maxHp', 'hp', 'atk', 'spd', 'spell', 'scale', 'h']) m[k] = v[k];
  return true;
}
{
  const sm = spawnMonster;
  // (a fifth of the Wilds' variants are any kind at all, so every variant can be met somewhere)
  spawnMonster = (w, zi, initial, Rforce) => {
    const m = sm(w, zi, initial, Rforce);
    try { if (m && !m.boss && !m.elite && !SPECIES[m.sp].variant && Math.random() < MORESPAWN.chance) { const K = Math.random() < MORESPAWN.offZone ? MORE_KINDS : MORESPAWN.kinds[zi] || MORESPAWN.kinds[0]; makeVariantFoe(m, K[Math.floor(Math.random() * K.length)]); } } catch (e) {}
    // (it spawns out of sight: its coloured sheets are made in idle time before it is seen)
    try { if (m && SPECIES[m.sp] && SPECIES[m.sp].variant) tintSoon(m.sp); } catch (e) {}
    return m;
  };
}
// (2026-11-18) only 292 of the 676 variants could be met: a monster took only the kinds of the zones it lives in. Now a fifth of the
// Wilds' variants are any kind (above), and a summoned monster card is a variant one time in eight (any of the eleven Wilds kinds;
// Elite and Giant stay with elites and Alphas). The Monster Book files each variant where it is most often met: a zone where it
// lives that has its kind, else its monster's own zone.
const MORE_KINDS = Object.keys(VARIANT).filter(k => k !== 'elite' && k !== 'giant');
const MORESUMMON = { chance: 0.125 };
{
  const gr = gachaRoll;
  gachaRoll = (...a) => {
    const c = gr(...a);
    try { if (c && !c.fusion && SPECIES[c.sp] && !SPECIES[c.sp].variant && Math.random() < MORESUMMON.chance) { const k = MORE_KINDS[Math.floor(Math.random() * MORE_KINDS.length)], vid = VARIANT[k].pfx + c.sp; if (SPECIES[vid]) c.sp = vid; } } catch (e) {}
    return c;
  };
}
// THE MONSTER BOOK AND VARIANTS (2026-11-19): variants are NOT in MBOOK_ZONE, which also feeds the zone-complete prize, the weekly hunts
// and the Monster of the Day (a hunt for five Frost moles would be cruel). They have their own home (MBOOK_VZONE), their own VARIANTS
// tab, stay out of OFF ROAD, and their page says where they turn up.
const MBOOK_VZONE = {}, MBOOK_VNATIVE = {};
if (typeof MBOOK_ZONE !== 'undefined') {
  const lives = {}; ZONES.forEach((Z, z) => [...(Z.mobs || []), ...(Z.mobs2 || [])].forEach(sp => { (lives[sp] = lives[sp] || []).push(z); }));
  for (const vid of VARIANT_IDS) {
    const S = SPECIES[vid], home = (lives[S.base] || []).find(z => (MORESPAWN.kinds[z] || []).includes(S.variant));
    const z = home != null ? home : MBOOK_ZONE[S.base]; if (z != null) MBOOK_VZONE[vid] = z; MBOOK_VNATIVE[vid] = home != null;
    delete MBOOK_ZONE[vid];
  }
  const off = MBOOK_FILTERS.find(F => F.name === 'OFF ROAD'); if (off) { const ok = off.ok; off.ok = (sp, ...r) => !(SPECIES[sp] && SPECIES[sp].variant) && ok(sp, ...r); }
  const at = MBOOK_FILTERS.findIndex(F => F.name === 'MISSING');
  MBOOK_FILTERS.splice(at < 0 ? MBOOK_FILTERS.length : at, 0, { name: 'VARIANTS', ok: sp => !!(SPECIES[sp] && SPECIES[sp].variant) });
  const mw = mbookWhere;
  mbookWhere = (sp, px, pw, y, at2) => {
    const S = SPECIES[sp]; if (!S || !S.variant) return mw(sp, px, pw, y, at2);
    const z = MBOOK_VZONE[sp], zn = z != null ? ZONES[z].name : 'the Wilds';
    const where = S.variant === 'elite' ? `Elite foes · ${zn}` : S.variant === 'giant' ? `The Alpha of the Heights or Depths · ${zn}` : MBOOK_VNATIVE[sp] ? `Mostly ${zn} · now and then anywhere · summons` : `Now and then in ${zn} · summons`;
    text('Turns up', px + 12, y, '#9a917c', 7, 'left');
    text(where, px + pw / 2, y + 12, '#9fe8a8', 7, 'center');
    if (at2) { text('First beaten at', px + 12, y + 30, '#9a917c', 7, 'left'); text(at2, px + pw / 2, y + 42, '#e8e2cf', 6, 'center'); }
  };
}

;
// ==== js/market.js ====
'use strict';
// THE MARKET (2026-11-19, the user: "let's add a menu where people can sell/trade cards and gears"; they chose a shared market board).
// A MARKET tile on the hub opens it. Three tabs:
//   CARDS / GEAR  every card / gear listing on this game server (tools/serve.py /market/*): buy one with Enter twice (or two clicks).
//             A listing of your own shows YOURS. SORT (the button or F, on every tab): newest, price low / high, best rank, name.
//   SELL      your spare cards and gear (not in your deck, spells, fusion, loadouts or locked, not worn or held by your partner):
//             ← → set a price (it starts at twice the item's worth), Enter twice lists it; S twice QUICK SELLS it to the game
//             for its worth, no buyer needed.
//   MY STALL  your listings (Enter twice takes one back). Gold from sales, and listings a week old, are collected each time
//             you open the market.
// The item leaves your save when you list it and comes back if the server says no. Each item gets a fresh id with its new owner.
// Every player is known to the server by pr.mid (made once) and their hero's name.
const MKT = { F: { x: 34, y: 26, w: 572, h: 300 }, rows: 6, rowH: 36, tabs: ['CARDS', 'GEAR', 'SELL', 'MY STALL'],
  // (2026-11-19, the user: "have a sorting in market and separate card and gear tab in market": BROWSE and its F filter became CARDS and
  // GEAR tabs; SORT, the button or F, orders any list)
  sorts: ['NEWEST', 'PRICE: LOW', 'PRICE: HIGH', 'BEST RANK', 'NAME A-Z'], confirm: 3500, maxPrice: 9999999 };
const mktId = pr => pr.mid || (pr.mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
const mktName = pr => ((pr.look && pr.look.name) || 'Hero').slice(0, 24);
// what an item is worth to the game (a quick sale), and a round number near a price
// (2026-11-20, the user: "market items seem low when being sold": a quick sale paid about a seventh of what the same thing costs
// in a shop (cards 20 x (rank+1)^2 against the goddess towns' 150 x; gear 8 x against the smith's 30 x). It now pays HALF the
// shop price (MKT_WORTH.k), and a new listing's price starts at twice that, so at about the shop price.)
const MKT_WORTH = { card: 150, k: 0.5 };
const cardWorth = c => Math.round(MKT_WORTH.card * Math.pow((c.tier || 0) + 1, 2) * MKT_WORTH.k * (c.fusion ? 2 : 1));
const mktWorth = (kind, it) => kind === 'card' ? cardWorth(it) : (typeof gearPrice === 'function' ? Math.round(gearPrice(it) * MKT_WORTH.k) : typeof sellGear === 'function' ? sellGear(it) : 10);
const mktRound = v => { const e = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.max(1, Math.round(v / e) * e); };
// the cards and gear you can sell: nothing in use
function mktSellables(pr) {
  const kept = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set([...(pr.deck || []), ...(pr.spells || []), pr.fusion]);
  const cards = (pr.cards || []).filter(c => !kept.has(c.uid)).map(c => ({ kind: 'card', it: c }));
  const worn = new Set(GEAR_SLOTS.map(s => pr.eq && pr.eq[s]).filter(Boolean));
  const gear = (pr.gear || []).filter(g => !worn.has(g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid))).map(g => ({ kind: 'gear', it: g }));
  return [...cards, ...gear].sort((a, b) => (b.it.tier || 0) - (a.it.tier || 0));
}
function mktTake(pr, kind, it) {   // the item leaves your save
  if (kind === 'card') { pr.cards = (pr.cards || []).filter(c => c !== it); pr.deck = (pr.deck || []).filter(u => u !== it.uid); }
  else pr.gear = (pr.gear || []).filter(g => g !== it);
}
function mktGive(pr, kind, it) {   // an item joins your save, with a fresh id (in storage when the bag is full)
  const k = JSON.parse(JSON.stringify(it)); k.uid = uid(); pr.storage = pr.storage || { cards: [], gear: [] };
  if (kind === 'card') { if ((pr.cards || []).length >= 200) pr.storage.cards.push(k); else pr.cards.push(k); }
  else { if ((pr.gear || []).length >= 80) pr.storage.gear.push(k); else pr.gear.push(k); }
  return k;
}
const mktItemName = (kind, it) => kind === 'card' ? (typeof cardName === 'function' ? cardName(it) : 'Card') : it.name || 'Gear';
const mktSub = (kind, it) => kind === 'card' ? `Card · rank ${RANKS[it.tier || 0]}${it.fusion ? ' · fusion' : ''}` : `${SLOT_LABEL[it.slot] || 'Gear'} · rank ${RANKS[it.tier || 0]}`;
// talking to the server
async function mktCall(path, body) {
  const r = await fetch(typeof srvUrl === 'function' ? srvUrl(path) : path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 400) throw new Error('http ' + r.status);
  return r.json();
}
function mktRefresh(game, m) {
  m.loading = true;
  mktCall('/market/list?mid=' + encodeURIComponent(mktId(game.profile))).then(d => { m.list = d.listings || []; m.err = null; m.loading = false; }).catch(() => { m.err = (typeof srvNeeded === 'function' && srvNeeded() && !(typeof srvBase === 'function' ? srvBase() : SET && SET.server)) ? 'Set the GAME SERVER first: Esc > SETTINGS > GAME SERVER, and type the address of the PC running the game.' : (typeof srvBase === 'function' && /^https:/.test(srvBase()) ? `The game server at ${srvHost()} is not answering: try again in a minute` : `The game server${SET && SET.server ? ' at ' + SET.server : ''} is not answering: is it running, and are you on the same network (or Tailscale)?`); m.loading = false; });
}
function mktCollect(game, m) {   // gold from sales and listings sent back, waiting since your last visit
  const pr = game.profile;
  mktCall('/market/collect', { mid: mktId(pr) }).then(d => {
    if (!d) return;
    if (d.gold) pr.gold = (pr.gold || 0) + d.gold;
    for (const b of d.back || []) mktGive(pr, b.kind, b.item);
    for (const s of d.sold || []) game.toast(`MARKET: ${s.buyer} bought your ${(SPECIES[s.name] && SPECIES[s.name].name) || s.name} for ${fmtG(s.price)}`, '#ffd27a');   // (a card's listing knows its card id, not its name)
    if ((d.back || []).length) game.toast(`MARKET: ${d.back.length} listing${d.back.length > 1 ? 's' : ''} a week old came back to you`, '#c9c1a8');
    if (d.gold || (d.back || []).length) game.save();
  }).catch(() => {});
}
function marketMenu(game) {
  const m = { type: 'market', tab: 0, cur: 0, scroll: 0, f: 0, list: null, err: null, ask: 0, askKey: null, price: null, priceFor: null };
  mktRefresh(game, m); mktCollect(game, m); return m;
}
// a press that must come twice: the first arms it (a toast says what will happen), the second within MKT.confirm does it
function mktConfirm(game, m, key, msg, col) {
  const now = performance.now();
  if (m.askKey === key && now - m.ask < MKT.confirm) { m.askKey = null; return true; }
  m.askKey = key; m.ask = now; game.toast(msg, col || '#ffe9a8'); return false;
}
// the rows each tab shows
function mktRows(game, m) {
  const pr = game.profile, me = mktId(pr);
  let rows; mktSort.idx = new Map((m.list || []).map((L, i) => [L.id, i]));
  if (m.tab <= 1) rows = (m.list || []).filter(L => L.kind === (m.tab === 0 ? 'card' : 'gear')).map(L => ({ L, kind: L.kind, it: L.item, mine: L.mine || L.seller === me }));
  else if (m.tab === 2) rows = mktSellables(pr);
  else rows = (m.list || []).filter(L => L.mine || L.seller === me).map(L => ({ L, kind: L.kind, it: L.item, mine: true }));
  return mktSort(rows, m.sort || 0);
}
// SORT: a listing's price (in SELL, what the item is worth), its rank, its name, or newest first (a listing's time; in SELL the bag's order)
function mktSort(rows, how) {
  const price = r => r.L ? r.L.price : mktWorth(r.kind, r.it), name = r => String(mktItemName(r.kind, r.it)).toLowerCase(), rank = r => r.it.tier || 0;
  const pos = r => (r.L && mktSort.idx ? mktSort.idx.get(r.L.id) : 0) || 0;   // (the server's own order breaks ties within a second: it adds new ones last)
  const by = [(a, b) => (b.L ? b.L.at : 0) - (a.L ? a.L.at : 0) || pos(b) - pos(a), (a, b) => price(a) - price(b), (a, b) => price(b) - price(a), (a, b) => rank(b) - rank(a) || price(a) - price(b), (a, b) => name(a).localeCompare(name(b))][how];
  return how === 0 && !rows.some(r => r.L) ? rows : rows.slice().sort(by);
}
const mktRow = i => ({ x: MKT.F.x + 14, y: MKT.F.y + 46 + i * MKT.rowH, w: MKT.F.w - 28, h: MKT.rowH - 4 });
const mktTab = i => ({ x: MKT.F.x + 14 + i * 100, y: MKT.F.y + 14, w: 96, h: 20 });
const mktSortBtn = () => ({ x: MKT.F.x + 416, y: MKT.F.y + 15, w: 88, h: 18 });
const mktBtn = (i, n = 2) => { const w = 150, gap = 10, x0 = MKT.F.x + MKT.F.w - 14 - n * w - (n - 1) * gap; return { x: x0 + i * (w + gap), y: MKT.F.y + MKT.F.h - 34, w, h: 22 }; };
function mktBuy(game, m, r) {
  const pr = game.profile;
  if (r.mine) { game.toast('That listing is yours: take it back in MY STALL', '#c9c1a8'); return; }
  if ((pr.gold || 0) < r.L.price) { game.toast(`Not enough gold (${fmtG(r.L.price)})`, '#ff8a8a'); return; }
  if (!mktConfirm(game, m, 'buy' + r.L.id, `Buy ${mktItemName(r.kind, r.it)} for ${fmtG(r.L.price)}? Press again`, '#ffd27a')) return;
  m.busy = true;
  mktCall('/market/buy', { mid: mktId(pr), bname: mktName(pr), id: r.L.id }).then(d => {
    m.busy = false;
    if (!d || d.err) { game.toast(d && d.err === 'gone' ? 'Someone else bought it first' : `Could not buy it${d && d.err ? ': ' + d.err : ''}`, '#ff8a8a'); mktRefresh(game, m); return; }
    pr.gold = Math.max(0, (pr.gold || 0) - d.price); mktGive(pr, d.kind, d.item); game.save(); if (game.refreshPlayer) game.refreshPlayer();
    game.toast(`Bought ${mktItemName(d.kind, d.item)} for ${fmtG(d.price)}`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; game.toast('The market server did not answer', '#ff8a8a'); });
}
function mktList(game, m, r) {
  const pr = game.profile, price = m.price;
  if (!mktConfirm(game, m, 'list' + r.it.uid + ':' + price, `List ${mktItemName(r.kind, r.it)} for ${fmtG(price)}? Press again`, '#ffd27a')) return;
  mktTake(pr, r.kind, r.it); game.save(); m.busy = true;
  mktCall('/market/post', { mid: mktId(pr), sname: mktName(pr), kind: r.kind, item: r.it, price }).then(d => {
    m.busy = false;
    if (!d || d.err) { (r.kind === 'card' ? pr.cards : pr.gear).push(r.it); game.save(); game.toast(`Not listed${d && d.err ? ': ' + d.err : ''}`, '#ff8a8a'); return; }
    game.toast(`Listed ${mktItemName(r.kind, r.it)} for ${fmtG(price)} · anyone on this server can buy it`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; (r.kind === 'card' ? pr.cards : pr.gear).push(r.it); game.save(); game.toast('The market server did not answer · nothing was listed', '#ff8a8a'); });
}
function mktQuickSell(game, m, r) {
  const pr = game.profile, v = mktWorth(r.kind, r.it);
  const sell = () => { mktTake(pr, r.kind, r.it); pr.gold = (pr.gold || 0) + v; game.save(); game.toast(`Sold ${mktItemName(r.kind, r.it)} for ${fmtG(v)}`, '#ffd23f'); };
  // J3: a card of rank A and up asks once, in a clear panel (confirmask.js); everything else keeps the press-twice
  if (r.kind === 'card' && typeof zAskRare === 'function' && zAskRare(r.it)) {
    m.askKey = null;
    zAsk({ title: 'QUICK SELL THIS CARD?', name: `${mktItemName(r.kind, r.it)} (rank ${RANKS[r.it.tier]})`, lines: [`The game pays ${fmtG(v)} for it.`, 'A quick sale cannot be undone.'], yes: 'SELL', no: 'KEEP',
      onYes: () => { if ((pr.cards || []).includes(r.it)) sell(); } });
    return;
  }
  if (!mktConfirm(game, m, 'quick' + r.it.uid, `Sell ${mktItemName(r.kind, r.it)} to the game for ${fmtG(v)}? Press again`, '#ffe9a8')) return;
  sell();
}
function mktCancel(game, m, r) {
  const pr = game.profile;
  if (!mktConfirm(game, m, 'back' + r.L.id, `Take ${mktItemName(r.kind, r.it)} off the market? Press again`, '#ffe9a8')) return;
  m.busy = true;
  mktCall('/market/cancel', { mid: mktId(pr), id: r.L.id }).then(d => {
    m.busy = false;
    if (!d || d.err) { game.toast(d && d.err === 'gone' ? 'Too late: it has just been sold' : 'Could not take it back', '#ff8a8a'); mktRefresh(game, m); mktCollect(game, m); return; }
    mktGive(pr, d.kind, d.item); game.save(); game.toast(`${mktItemName(d.kind, d.item)} is back in your bag`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; game.toast('The market server did not answer', '#ff8a8a'); });
}
function updateMarket(game, m, dt) {
  const k = navInput(), rows = mktRows(game, m), n = rows.length;
  if (k.back) { game.closeMenu(); return; }
  const nt = MKT.tabs.length;
  if (hit('KeyE', 'Tab')) { m.tab = (m.tab + 1) % nt; m.cur = 0; m.scroll = 0; }
  else if (hit('KeyQ')) { m.tab = (m.tab + nt - 1) % nt; m.cur = 0; m.scroll = 0; }
  MKT.tabs.forEach((_, i) => { const B = mktTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; m.scroll = 0; } });
  { const B = mktSortBtn(); if (hit('KeyF') || clicked(B.x, B.y, B.w, B.h)) { m.sort = ((m.sort || 0) + 1) % MKT.sorts.length; m.cur = 0; m.scroll = 0; } }
  if (hit('KeyR') && !m.loading) mktRefresh(game, m);
  if (n) {
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
    m.cur = Math.min(m.cur, n - 1);
    if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + MKT.rows) m.scroll = m.cur - MKT.rows + 1;
    for (let i = 0; i < MKT.rows; i++) { const B = mktRow(i), idx = m.scroll + i; if (idx < n && clicked(B.x, B.y, B.w, B.h)) { if (m.cur === idx) k.ok = true; m.cur = idx; } }
  }
  const r = rows[m.cur];
  if (m.tab === 2 && r) {   // the price of the picked item
    const key = r.it.uid; if (m.priceFor !== key) { m.priceFor = key; m.price = mktRound(mktWorth(r.kind, r.it) * 2); }
    const step = mktRound(Math.max(10, m.price * 0.1));
    if (k.l) m.price = Math.max(1, m.price - step); if (k.r) m.price = Math.min(MKT.maxPrice, m.price + step);
    const B0 = mktBtn(0), B1 = mktBtn(1);
    if (clicked(B0.x, B0.y, B0.w, B0.h)) mktQuickSell(game, m, r); else if (clicked(B1.x, B1.y, B1.w, B1.h)) k.ok = true;
    if (hit('KeyS') && !m.busy) mktQuickSell(game, m, r);
  }
  if (k.ok && r && !m.busy) { if (m.tab <= 1) mktBuy(game, m, r); else if (m.tab === 2) mktList(game, m, r); else mktCancel(game, m, r); }
}
function mktThumb(kind, it, x, y, now) {
  if (kind === 'card') { try { drawCardFront(it, x + 4, y + 1, 22, 30, now, { small: true }); } catch (e) {} }
  else { ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(ctx, x + 2, y + 2, 28, 28, 4); ctx.fill(); iconCentered('items', it.icon, x + 16, y + 16, 24); }
}
function drawMarket(game, m, now) {
  const pr = game.profile, F = MKT.F, rows = mktRows(game, m);
  ctx.fillStyle = 'rgba(8,5,3,0.72)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = typeof WIN_FILL !== 'undefined' ? WIN_FILL : '#22160f'; rrect(ctx, F.x, F.y, F.w, F.h, 8); ctx.fill();
  ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1.2; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 8); ctx.stroke();
  MKT.tabs.forEach((t, i) => { const B = mktTab(i), on = m.tab === i; ctx.fillStyle = on ? '#b8740f' : 'rgba(60,40,24,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#ffe08a' : '#7a5a34'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke(); text(t, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#ffe9a8', 8.5); });
  text(`${fmtG(pr.gold || 0)}`, F.x + F.w - 16, F.y + 24, '#ffd23f', 9, 'right');
  { const B = mktSortBtn(), on = !!(m.sort || 0); ctx.fillStyle = on ? 'rgba(184,116,15,0.55)' : 'rgba(60,40,24,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 9); ctx.fill(); ctx.strokeStyle = on ? '#ffe08a' : '#7a5a34'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 9); ctx.stroke();
    text(`SORT: ${MKT.sorts[m.sort || 0]}`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe9a8', 7); }
  // the list
  if (m.err && m.tab !== 2) wrap(m.err, F.w - 80, 8).forEach((l, i) => text(l, F.x + F.w / 2, F.y + 120 + i * 13, '#ff9a8a', 8));
  else if (m.loading && !m.list && m.tab !== 2) text('Opening the market…', F.x + F.w / 2, F.y + 130, '#c9b89a', 8);
  else if (!rows.length) text(m.tab <= 1 ? `No ${m.tab === 0 ? 'cards' : 'gear'} for sale yet · list something in SELL` : m.tab === 2 ? 'Nothing spare to sell: cards in use and worn gear stay with you' : 'You have nothing listed', F.x + F.w / 2, F.y + 130, '#c9b89a', 8);
  for (let i = 0; i < MKT.rows; i++) {
    const idx = m.scroll + i, r = rows[idx]; if (!r) break;
    const B = mktRow(i), sel = m.cur === idx, it = r.it;
    ctx.fillStyle = sel ? 'rgba(255,216,96,0.14)' : 'rgba(255,255,255,0.05)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke(); }
    mktThumb(r.kind, it, B.x, B.y, now);
    text(mktItemName(r.kind, it), B.x + 40, B.y + 11, typeof rankColor === 'function' ? rankColor(it.tier || 0, now) : '#ffffff', 9, 'left');
    text(mktSub(r.kind, it) + (r.L && m.tab <= 1 ? ` · from ${r.L.sname}` : ''), B.x + 40, B.y + 24, '#c9b89a', 7.5, 'left');
    if (m.tab <= 1) text(r.mine ? 'YOURS' : fmtG(r.L.price), B.x + B.w - 10, B.y + B.h / 2 + 0.5, r.mine ? '#8fffd0' : (pr.gold || 0) >= r.L.price ? '#ffd23f' : '#8a6a4a', 9, 'right');
    else if (m.tab === 2) text(`worth ${fmtG(mktWorth(r.kind, it))}`, B.x + B.w - 10, B.y + B.h / 2 + 0.5, '#c9b89a', 8, 'right');
    else text(`listed · ${fmtG(r.L.price)}`, B.x + B.w - 10, B.y + B.h / 2 + 0.5, '#ffd23f', 8.5, 'right');
  }
  if (rows.length > MKT.rows) text(`${m.scroll + 1}–${Math.min(rows.length, m.scroll + MKT.rows)} of ${rows.length}`, F.x + 20, F.y + F.h - 22, '#9a917c', 7, 'left');
  // the SELL tab's price bar and buttons
  const r = rows[m.cur];
  if (m.tab === 2 && r && m.price != null) {
    text(`Price  < ${fmtG(m.price)} >`, F.x + 130, F.y + F.h - 22, '#ffe9a8', 9, 'left');
    const B0 = mktBtn(0), B1 = mktBtn(1);
    popupButton(Object.assign({}, B0, { label: `QUICK SELL ${fmtG(mktWorth(r.kind, r.it))}` }), now);
    popupButton(Object.assign({}, B1, { label: 'LIST ON MARKET', primary: true }), now);
  }
  const buyHelp = 'Q / E tabs · up / down choose · Enter buy (twice) · F sort · R refresh · Esc leave';   // (words, not arrow glyphs: those draw blank)
  const help = [buyHelp, buyHelp, 'Q / E tabs · up / down choose · left / right price · Enter list (twice) · S quick sell (twice) · F sort · Esc leave', 'Q / E tabs · up / down choose · Enter take back (twice) · F sort · Esc leave'][m.tab];
  text(help, VW / 2, F.y + F.h + 14, '#c9b89a', 7);
  if (typeof goldTitle === 'function') goldTitle('MARKET', F.x + F.w / 2, F.y - 8, 12, now);
}
// the hub tile
{
  const at = HUB_OPTS.findIndex(o => o.id === 'quit');
  HUB_OPTS.splice(at < 0 ? HUB_OPTS.length : at, 0, { id: 'market', title: 'ONLINE MARKET', sub: 'Trade cards and gear with players', icon: '⇋', col: '#ffd27a' });
  const row = HUB_GRID.find(r => r.includes('quit')); if (row && !row.includes('market')) row.splice(row.indexOf('quit'), 0, 'market');
  const hc = hubChoose;
  hubChoose = (game, id) => id === 'market' ? game.openMenu(marketMenu(game)) : hc(game, id);
}

;
// ==== js/marketcheck.js ====
'use strict';
// A SAFER MARKET (2026-11-20; the user said "next": item 4 of "what the game is missing"). The public market board trusted
// whatever item a player's game posted, so an edited game could list impossible gear (stats in the thousands) or a malformed
// item that breaks the buyer's save. The server now refuses anything that is not plainly shaped (tools/serve.py market_item_ok),
// and here each player's own game checks every listing with the game's real rules before showing it: a card must be a real
// species (or a fusion of real cards) at a real rank; gear must be a real slot and rank, with known stats no stronger than
// MKT_CHECK.room times the best the game rolls for that slot and rank (room for quality, forge, honing, legend and unique
// pieces: about 7x at the very most), and real passives and sets. Anything else is simply not listed, so it can't be bought.
const MKT_CHECK = { room: 10, plus: 10, depth: 6, json: 12000 };   // (plus: every boost rounds UP, so a stat of 1 gains about 1 a step: room for ten steps before multiplying)
// the best a fresh piece rolls for a stat at a rank (makeGear in defs.js: the slot's own stats, else the rolled ones), x1.15
function mktStatTop(slot, tier, k) {
  const t = tier, main = { weapon: { atk: 4 + 5 * t }, head: { hp: 8 + 9 * t, def: 1 + 0.72 * t }, body: { hp: 15 + 16 * t, def: 1 + 1.2 * t },
    boots: { def: 1 + 0.5 * t, spd: 2 + 1.2 * t }, accessory: { crit: 2 + 1.6 * t, mp: 5 + 5 * t }, trinket: { atk: 1 + 1.8 * t, mp: 4 + 4 * t } }[slot] || {};
  const roll = (GEAR_ROLLS.pool.find(a => a.k === k) || { v: () => 0 }).v(t);
  return Math.max(main[k] || 0, roll) * 1.15;
}
// plain data only: no functions, no odd keys, finite numbers, short strings, not too deep or too big
function mktPlain(v, d = 0) {
  if (d > MKT_CHECK.depth) return false;
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= 80;
  if (Array.isArray(v)) return v.length <= 12 && v.every(x => mktPlain(x, d + 1));
  if (typeof v !== 'object') return false;
  const K = Object.keys(v); if (K.length > 40) return false;
  return K.every(k => k.length <= 40 && k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && mktPlain(v[k], d + 1));
}
const mktRank = t => Number.isInteger(t) && t >= 0 && t < RANKS.length;
function mktCardOk(c, d = 0) {
  if (!c || typeof c !== 'object' || !mktRank(c.tier)) return false;
  if (c.fusion) return d < 3 && Array.isArray(c.fusion) && c.fusion.length >= 2 && c.fusion.length <= 4 && typeof c.name === 'string' && c.fusion.every(x => mktCardOk(x, d + 1));
  return typeof c.sp === 'string' && Object.prototype.hasOwnProperty.call(SPECIES, c.sp);
}
function mktGearOk(g) {
  if (!g || !GEAR_SLOTS.includes(g.slot) || !mktRank(g.tier) || !g.stats || typeof g.stats !== 'object') return false;
  const known = new Set(['atk', 'hp', 'def', 'crit', 'mp', 'spd', ...GEAR_ROLLS.pool.map(a => a.k)]);
  for (const k in g.stats) {
    const v = g.stats[k];
    if (!known.has(k) || typeof v !== 'number' || v < 0 || v > (mktStatTop(g.slot, g.tier, k) + MKT_CHECK.plus) * MKT_CHECK.room) return false;
  }
  if (g.bonus != null && !(Array.isArray(g.bonus) && g.bonus.length <= 4 && g.bonus.every(b => b && PASSIVE_IDS.includes(b.id) && mktRank(b.tier) && typeof b.mul === 'number' && b.mul > 0 && b.mul <= 3))) return false;
  if (g.q != null && !(Number.isInteger(g.q) && g.q >= 0 && g.q < GEAR_QUALITY.length)) return false;
  if (g.set != null && !Object.prototype.hasOwnProperty.call(GEAR_SETS, g.set)) return false;
  if (g.plus != null && !(Number.isInteger(g.plus) && g.plus >= 0 && g.plus <= (typeof FORGE !== 'undefined' ? FORGE.max : 5))) return false;
  if (g.cls != null && !CLASSES[g.cls]) return false;
  return true;
}
function mktItemOk(kind, it) {
  let s; try { s = JSON.stringify(it); } catch (e) { return false; }
  if (!s || s.length > MKT_CHECK.json || !mktPlain(it)) return false;
  return kind === 'card' ? mktCardOk(it) : kind === 'gear' ? mktGearOk(it) : false;
}
// the CARDS and GEAR tabs list only what passes (your own listings always show, so you can take them back)
{ const rows = mktRows; mktRows = (game, m) => rows(game, m).filter(r => !r.L || r.mine || mktItemOk(r.kind, r.it)); }
// and buying checks again, so nothing odd can reach your save
{ const buy = mktBuy; mktBuy = (game, m, r) => { if (!r.mine && !mktItemOk(r.kind, r.it)) { game.toast("That listing can't be bought: it is not a real item", '#ff8a8a'); return; } return buy(game, m, r); }; }

;
// ==== js/cavepath.js ====
'use strict';
// CAVE PATHS (2026-11-19, the user: "cave doesnt seem to work very well"). Zenonia 1's own cave floors (origcaves.js) came with
// their puzzle pieces: stone blocks, rock barriers (bank 19) and old chests standing in narrow halls. The builder checked the way
// through on the tiles only, so on about one floor in four those pieces sealed the stairs or the keeper's chest away from the way
// in (Pebble Den's first floor among them), and monsters were set down in rock or in pockets nobody could reach.
// Now, each time a cave floor (or the Ruins) is entered, the floor is walked from where you stand (8 px steps, the game's own
// w.blocked). For each of the stairs, the chest, the gathering spots and the archway that cannot be reached, the cheapest way to
// it is found (a step through a piece costs CPATH.cost, rock cannot be crossed) and only the pieces on that way are lifted
// (1 to 4 on the 29 floors of 117 that needed it). Then any monster in rock or out of reach is moved to open floor away from
// the way in (the keeper to the nearest open floor). Pieces not in the way, and the cave's own chest, stay as they are.
const CPATH = { step: 8, rounds: 8, near: 14, mobGap: 9 * 16, cost: 40 };   // (cost: a step through a piece, against 1 over open floor)
function cpathWalk(w, sx, sy) {
  const S = CPATH.step, b = w.bounds, seen = new Set(), q = [[Math.round(sx / S), Math.round(sy / S)]];
  seen.add(q[0][0] + ',' + q[0][1]);
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny, px = nx * S, py = ny * S;
      if (seen.has(k) || px < b.x0 + 4 || py < b.y0 + 8 || px > b.x1 - 4 || py > b.y1 - 2 || w.blocked(px, py)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
// can the hero get within r px of (x, y)?
function cpathCan(seen, x, y, r = CPATH.near) {
  const S = CPATH.step;
  for (let dx = -r; dx <= r; dx += 4) for (let dy = -r; dy <= r; dy += 4) if (seen.has(Math.round((x + dx) / S) + ',' + Math.round((y + dy) / S))) return true;
  return false;
}
function cpathFix(game, w) {
  const M = w.door && MAPS[w.door.key], p = w.player; if (!M || !p) return;
  const W = M.w, S = CPATH.step;
  const goals = [];
  if (M.rcStairs) goals.push(M.rcStairs); if (M.rcChest) goals.push(M.rcChest); if (M.rcArch) goals.push(M.rcArch);
  for (const N of M.rcNodes || []) goals.push({ x: N.x, y: N.y, r: 18 });
  for (const o of w.objects) if (o.rcChest) goals.push({ x: o.x, y: o.bottom + 6, r: 18 });
  let seen = cpathWalk(w, p.x, p.y), lifted = 0;
  const keep = o => o.rcChest || (M.rcChest && o.chest && Math.abs(o.x - M.rcChest.x) < 40 && Math.abs(o.bottom - M.rcChest.y) < 40);
  for (let round = 0; round < CPATH.rounds; round++) {
    const miss = goals.filter(g => !cpathCan(seen, g.x, g.y, g.r || CPATH.near)); if (!miss.length) break;
    // the cheapest way to each missing goal, where a step through a piece costs CPATH.cost and rock cannot be crossed;
    // only the pieces on those ways are lifted (so the rest of the floor keeps its look)
    const b = w.bounds, gx0 = Math.ceil((b.x0 + 4) / S), gy0 = Math.ceil((b.y0 + 8) / S), GW = Math.floor((b.x1 - 4) / S) - gx0 + 1, GH = Math.floor((b.y1 - 2) / S) - gy0 + 1;
    const idx = (x, y) => (y - gy0) * GW + (x - gx0), wallAt = (px, py) => mapSolidAt(M, px - 4, py) || mapSolidAt(M, px + 4, py);
    const dist = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1);
    const s0 = idx(Math.round(p.x / S), Math.round(p.y / S)); dist[s0] = 0; const heap = [[0, s0]];
    const pushH = e => { heap.push(e); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
    const popH = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
    while (heap.length) {
      const [d, i] = popH(); if (d > dist[i]) continue; const x = i % GW + gx0, y = (i / GW | 0) + gy0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < gx0 || ny < gy0 || nx >= gx0 + GW || ny >= gy0 + GH) continue;
        const px = nx * S, py = ny * S; if (wallAt(px, py)) continue;
        const j = idx(nx, ny), nd = d + (w.blocked(px, py) ? CPATH.cost : 1); if (nd < dist[j]) { dist[j] = nd; from[j] = i; pushH([nd, j]); }
      }
    }
    const lift = new Set();
    for (const g of miss) {
      let bestI = -1, bd = 1e9; const r = g.r || CPATH.near;
      for (let dx = -r; dx <= r; dx += 4) for (let dy = -r; dy <= r; dy += 4) { const cx = Math.round((g.x + dx) / S), cy = Math.round((g.y + dy) / S); if (cx < gx0 || cy < gy0 || cx >= gx0 + GW || cy >= gy0 + GH) continue; const j = idx(cx, cy); if (dist[j] < bd) { bd = dist[j]; bestI = j; } }
      for (let i = bestI; i >= 0 && i !== s0; i = from[i]) {
        const px = (i % GW + gx0) * S, py = ((i / GW | 0) + gy0) * S; if (!w.blocked(px, py)) continue;
        for (const o of w.objects) { const bx = o.box; if (bx && !keep(o) && px > bx.x - 3 && px < bx.x + bx.w + 3 && py > bx.y && py < bx.y + bx.h + 2) lift.add(o); }
      }
    }
    if (!lift.size) break;
    w.objects = w.objects.filter(o => !lift.has(o)); lifted += lift.size;
    seen = cpathWalk(w, p.x, p.y);
  }
  // monsters (and the keeper) in rock or out of reach: onto open floor away from the way in
  const cells = [...seen].map(k => k.split(',').map(n => +n * S)).filter(([x, y]) => Math.hypot(x - p.x, y - p.y) > CPATH.mobGap && !w.blocked(x - 4, y) && !w.blocked(x + 4, y));
  let moved = 0;
  for (const m of w.actors) {
    if (!(m.rcMob || m.rcKeeper)) continue;
    if (!w.blocked(m.x, m.y) && cpathCan(seen, m.x, m.y, 4)) continue;
    let best = null, bd = 1e9;
    if (m.rcKeeper) { for (const c of cells) { const d = Math.hypot(c[0] - m.x, c[1] - m.y); if (d < bd) { bd = d; best = c; } } }
    else if (cells.length) best = cells[Math.floor(Math.random() * cells.length)];
    if (!best) continue;
    m.x = best[0]; m.y = best[1]; m.home = { x: m.x, y: m.y }; moved++;
  }
  w.cpath = { lifted, moved };
}
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    if (door && (door.role === 'rockcave' || door.role === 'rcruins') && w && w.interior) { try { cpathFix(game, w); } catch (e) { console.warn('cavepath', e); } }
    return r;
  };
}

;
// ==== js/foodcards.js ====
'use strict';
// FOOD CARDS (2026-11-19, the user: "create new cards using food icon that can only be obtained from goddess for 1000 of that
// cards food, example carrot card 1000 they all give a decent buf that range from 5 seconds to 15").
// One card per farm food, drawn with that food's own icon. The goddess sells each on her FOOD CARDS tab for FOODC.price of
// that food from your bag (1000 carrots for the Carrot Card), once per hero (pr.foodCards). Cast like any card from the action
// bar, it gives YOU one short buff (5 to 15 s); a new food buff replaces the one before. A small icon and bar over the hero show
// what is up and how long is left.
// CAMPFIRE CARDS (the same day, the user: "do the same for food that can only be created from cooked fire but it cost 100"): one
// card for every dish cooked at the campfire (home.js CAMPFIRE_RECIPES), FOODC.firePrice of that dish each; their buffs are a
// little stronger, and often two at once, since the dishes take more to make.
// BUTCHER CARDS (the same day, the user: "and same for butchered card" / "cost 1,500 for 1 card, and sort them in there own tabs"):
// one card for each thing the butcher gives (animals.js butcherUse: Raw Meat, and craft.js's Thin Leather and Huge Bone),
// FOODC.butcherPrice of it each. The goddess's FOOD CARDS tab now has its own three tabs: FARM, CAMPFIRE, BUTCHER.
const FOODC = { price: 1000, firePrice: 100, butcherPrice: 1500, tier: 6, cd: 24000, mp: 12, rows: 5, rowH: 40 };
// id: [food, name, element, sig, buff label, secs, effect]
//   dmg: hits deal more · guard: blows hurt less · crit: + crit chance · speed: faster · heal: HP a second · mp: MP a second
//   cdr: cooldowns run faster · shield: a shield of max HP · steal: HP back from the damage you deal
const FOOD_CARDS = {
  fc_wheat:     ['wheat',     'Wheat Card',      'earth',     'barrier', 'Golden Grain',  10, { guard: 0.25 }],
  fc_carrot:    ['carrot',    'Carrot Card',     'wind',      'crit',    'Sharp Eyes',    10, { crit: 40 }],
  fc_tomato:    ['tomato',    'Tomato Card',     'fire',      'brutal',  'Ripe Fury',      8, { dmg: 0.35 }],
  fc_pumpkin:   ['pumpkin',   'Pumpkin Card',    'earth',     'barrier', 'Pumpkin Shell', 15, { shield: 0.3 }],
  fc_berry:     ['berry',     'Strawberry Card', 'wind',      'swift',   'Sweet Rush',    12, { speed: 0.35 }],
  fc_lettuce:   ['lettuce',   'Lettuce Card',    'poison',    'regen',   'Fresh Leaf',    15, { heal: 0.03 }],
  fc_nectarine: ['nectarine', 'Nectarine Card',  'lightning', 'mana',    'Sunny Spring',  10, { cdr: 1 }],
  fc_egg:       ['egg',       'Egg Card',        'holy',      'brutal',  'Yolk Burst',     5, { dmg: 0.8 }],
  fc_milk:      ['milk',      'Milk Card',       'holy',      'mana',    'Calcium Guard', 12, { mp: 0.04, guard: 0.15 }],
  fc_fish:      ['fish',      'Fish Card',       'ice',       'vamp',    'Fresh Catch',   10, { steal: 0.15 }],
  // the campfire's dishes
  fc_firecarrot:   ['firecarrot',   'Fire-Roasted Carrot Card', 'fire',      'crit',    'Keen Eye',       10, { crit: 50 }],
  fc_chartomato:   ['chartomato',   'Charred Tomato Card',      'fire',      'brutal',  'Charred Fury',    8, { dmg: 0.45 }],
  fc_toastberry:   ['toastberry',   'Toasted Berry Card',       'wind',      'swift',   'Toasted Rush',   12, { speed: 0.4 }],
  fc_emberpump:    ['emberpump',    'Ember Pumpkin Card',       'fire',      'barrier', 'Ember Shell',    15, { shield: 0.4 }],
  fc_flatbread:    ['flatbread',    'Flatbread Card',           'earth',     'barrier', 'Hearth Bread',   12, { guard: 0.3 }],
  fc_skewer:       ['skewer',       'Meat Skewer Card',         'fire',      'brutal',  'Skewer Strike',   8, { dmg: 0.3, crit: 20 }],
  fc_smokedmeat:   ['smokedmeat',   'Smoked Meat Card',         'dark',      'hide',    'Smoked Hide',    12, { guard: 0.35 }],
  fc_friedegg:     ['friedegg',     'Fried Egg Card',           'fire',      'burst',   'Sizzle',          5, { dmg: 1.0 }],
  fc_eggtoast:     ['eggtoast',     'Egg on Toast Card',        'holy',      'regen',   'Morning Toast',  10, { heal: 0.03, guard: 0.1 }],
  fc_warmmilk:     ['warmmilk',     'Warm Milk Card',           'holy',      'mana',    'Warm Calm',      12, { mp: 0.05 }],
  fc_cheesetoast:  ['cheesetoast',  'Cheese Toast Card',        'earth',     'barrier', 'Gooey Guard',    12, { shield: 0.3, guard: 0.15 }],
  fc_trailstew:    ['trailstew',    'Trail Stew Card',          'earth',     'swift',   'Trail Legs',     15, { speed: 0.3, heal: 0.015 }],
  fc_pumpsoup:     ['pumpsoup',     'Pumpkin Soup Card',        'holy',      'regen',   'Hearty Soup',    15, { heal: 0.04 }],
  fc_compote:      ['compote',      'Berry Compote Card',       'wind',      'mana',    'Sweet Focus',    10, { cdr: 1, mp: 0.03 }],
  fc_grillnect:    ['grillnect',    'Grilled Nectarine Card',   'lightning', 'mana',    'Sun Grill',      10, { cdr: 1.5 }],
  fc_lettucewrap:  ['lettucewrap',  'Lettuce Wrap Card',        'poison',    'regen',   'Green Wrap',     12, { heal: 0.025, speed: 0.2 }],
  fc_truffletoast: ['truffletoast', 'Truffle Toast Card',       'dark',      'vamp',    'Rich Bite',      10, { dmg: 0.4, steal: 0.1 }],
  fc_carrotcake:   ['carrotcake',   'Carrot Cake Card',         'wind',      'crit',    'Sweet Insight',  10, { crit: 30, cdr: 0.5 }],
  fc_moontea:      ['moontea',      'Moonflower Tea Card',      'dark',      'mana',    'Moonlit Mind',   15, { mp: 0.06, cdr: 0.5 }],
  fc_grilledfish:  ['grilledfish',  'Grilled Fish Card',        'ice',       'vamp',    'Crisp Catch',    10, { steal: 0.2 }],
  fc_fishskewer:   ['fishskewer',   'Fish Skewer Card',         'ice',       'brutal',  'Sea Strike',      8, { dmg: 0.35, steal: 0.1 }],
  fc_smokedfish:   ['smokedfish',   'Smoked Fish Card',         'ice',       'hide',    'Brine Hide',     12, { guard: 0.3, heal: 0.02 }],
  fc_fishstew:     ['fishstew',     'Fish Stew Card',           'ice',       'regen',   'Warm Tide',      15, { heal: 0.03, mp: 0.03 }],
  fc_fishpie:      ['fishpie',      'Fish Pie Card',            'earth',     'barrier', 'Proper Crust',   12, { shield: 0.35 }],
  fc_prizefillet:  ['prizefillet',  'Prize Fillet Card',        'ice',       'crit',    'Prize Form',     10, { dmg: 0.5, crit: 30 }],
  fc_seafeast:     ['seafeast',     'Feast of the Deep Card',   'ice',       'unstop',  'Deep Feast',     15, { dmg: 0.3, guard: 0.3, heal: 0.02 }],
  // the butcher's (a material is its number in the goods list, craft.js MAT)
  fc_meat:         ['meat',         'Raw Meat Card',            'fire',      'brutal',  "Butcher's Grit", 10, { dmg: 0.5, speed: 0.15 }],
  fc_leather:      [MAT.thinL,      'Thin Leather Card',        'earth',     'barrier', 'Tanned Hide',    15, { guard: 0.35, shield: 0.2 }],
  fc_bone:         [MAT.bone,       'Huge Bone Card',           'dark',      'brutal',  'Bone Breaker',    8, { dmg: 0.6, crit: 25 }],
};
const FIRE_FOODS = new Set(typeof CAMPFIRE_RECIPES !== 'undefined' ? CAMPFIRE_RECIPES.map(R => R.out) : []);
const BUTCHER_GOODS = new Set(['meat', MAT.thinL, MAT.bone]);
const foodGroup = id => { const f = FOOD_CARDS[id][0]; return BUTCHER_GOODS.has(f) ? 2 : FIRE_FOODS.has(f) ? 1 : 0; };   // 0 farm, 1 campfire, 2 butcher
const FOOD_GROUPS = [{ name: 'FARM', price: FOODC.price }, { name: 'CAMPFIRE', price: FOODC.firePrice }, { name: 'BUTCHER', price: FOODC.butcherPrice }];
const foodPrice = id => FOOD_GROUPS[foodGroup(id)].price;
// a card's food: its icon, its name, how many you have (a crop or dish in pr.items, or a material in pr.goods)
const fcIcon = f => matIcon(f), fcName = f => matName(f), fcHave = (pr, f) => matHave(pr, f);
const foodBuffText = (E, secs) => [E.dmg && `+${Math.round(E.dmg * 100)}% damage`, E.guard && `-${Math.round(E.guard * 100)}% damage taken`, E.crit && `+${E.crit}% critical`,
  E.speed && `+${Math.round(E.speed * 100)}% speed`, E.heal && `heal ${Math.round(E.heal * 100)}% HP a second`, E.mp && `${Math.round(E.mp * 100)}% MP a second`,
  E.cdr && (E.cdr === 1 ? 'cooldowns run twice as fast' : `cooldowns run ${1 + E.cdr}x as fast`), E.shield && `a ${Math.round(E.shield * 100)}% HP shield`, E.steal && `${Math.round(E.steal * 100)}% of damage dealt back as HP`].filter(Boolean).join(', ') + ` for ${secs}s`;
const FX_OF = { earth: FX.ROCKS, wind: FX.WIND, fire: FX.FLAME, poison: FX.STORM, lightning: FX.LIGHTNING, holy: FX.HOLY, ice: FX.ICE, dark: FX.VORTEX };
for (const [id, [food, name, el, sig, buff, secs, E]] of Object.entries(FOOD_CARDS)) {
  if (typeof food === 'number' ? !(Z2_ITEM[food]) : !ITEMS[food]) continue;
  SPECIES[id] = { name, food, sig, trait: buff, spell: { n: buff, a: 'nova', el, fx: FX_OF[el] || FX.HOLY, icon: 31, sx: 'food', cd: FOODC.cd, mp: FOODC.mp, d: cap(foodBuffText(E, secs)) } };
}
const FOOD_CARD_IDS = Object.keys(FOOD_CARDS).filter(id => SPECIES[id]);
const fcList = g => FOOD_CARD_IDS.filter(id => foodGroup(id) === g);
// the card's portrait: its food, big
{
  const mp = monsterPreview;
  monsterPreview = (sp, x, y, maxW, maxH, ...rest) => {
    const S = typeof sp === 'string' && SPECIES[sp]; if (!S || !S.food) return mp(sp, x, y, maxW, maxH, ...rest);
    ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', fcIcon(S.food), x + maxW / 2, y + maxH / 2, Math.min(maxW, maxH) * 0.78); ctx.restore();
  };
}
// casting: the buff on whoever cast it
{
  const cs = castSpell;
  castSpell = (world, a, sp, link, boost = 1) => {
    if (!sp || sp.sx !== 'food') return cs(world, a, sp, link, boost);
    foodBuffOn(world, a, sp.sp);
  };
}
function foodBuffOn(world, a, id) {
  const R = FOOD_CARDS[id]; if (!R) return; const [food, , el, , buff, secs, E] = R;
  if (a.foodBuff) foodBuffOff(a);
  a.foodBuff = { id, t: secs * 1000, max: secs * 1000, E, shield: 0 };
  if (E.shield) { const s = Math.round((a.maxHp || 100) * E.shield); a.foodBuff.shield = s; a.foodBuff.shield0 = a.shield || 0; a.shield = (a.shield || 0) + s; }
  const col = (ELEMENTS[el] || {}).col || '#ffd27a';
  world.spellName = { str: buff, col, t: 1000, team: a.team };
  world.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col });
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 10, y: a.y + Math.sin(an) * 4, vx: 0, vy: rand(-45, -20), t: 0, life: 500, col: i % 2 ? col : '#fff4d8', size: 2 }); }
  floatText(world, a.x, a.y - 46, `${buff}!`, col, 9);
}
function foodBuffOff(a) {
  const B = a.foodBuff; if (!B) return;
  if (B.shield) a.shield = Math.min(a.shield || 0, B.shield0 || 0);   // (what is left of the shield goes)
  a.foodBuff = null;
}
{
  const ua = updateActor;
  updateActor = (world, a, dt, input) => {
    const r = ua(world, a, dt, input), B = a.foodBuff;
    if (B) {
      const E = B.E, s = dt / 1000;
      if (E.heal && !a.dead) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * E.heal * s);
      if (E.mp && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * E.mp * s);
      if (E.cdr && a.cds) for (let i = 0; i < a.cds.length; i++) if (a.cds[i] > 0) a.cds[i] = Math.max(0, a.cds[i] - dt * E.cdr);
      B.t -= dt; if (B.t <= 0 || a.dead) foodBuffOff(a);
    }
    return r;
  };
  const so = speedOf;
  speedOf = a => a.foodBuff && a.foodBuff.E.speed ? so(a) * (1 + a.foodBuff.E.speed) : so(a);
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    let o = opts; const A = att && att.foodBuff && att.foodBuff.E, G = def && def.foodBuff && def.foodBuff.E;
    if (o && o.base && (A && (A.dmg || A.crit) || G && G.guard)) {
      o = Object.assign({}, o);
      if (A && A.dmg) o.base *= 1 + A.dmg;
      if (A && A.crit) o.critBonus = (o.critBonus || 0) + A.crit;
      if (G && G.guard) o.base *= 1 - G.guard;
    }
    const hp0 = def && def.hp, r = dd(world, att, def, o);
    if (A && A.steal && r && def && hp0 > def.hp && !att.dead) att.hp = Math.min(att.maxHp, att.hp + (hp0 - def.hp) * A.steal);
    return r;
  };
  // over the hero: the food's icon and a slim bar of the time left
  const da = drawActor;
  drawActor = (a, now, opts = {}) => {
    const r = da(a, now, opts), B = a.foodBuff; if (!B || a.away || a.dead) return r;
    const S = SPECIES[B.id], top = 50, x = Math.round(a.x), y = Math.round(a.y - top - (a.z || 0)), left = Math.max(0, B.t / B.max), col = (ELEMENTS[S.spell.el] || {}).col || '#ffd27a';
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = B.t < 2000 && Math.floor(now / 200) % 2 ? 0.55 : 1;
    ctx.fillStyle = 'rgba(20,14,18,0.7)'; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
    iconCentered('items', fcIcon(S.food), x, y, 11);
    ctx.fillStyle = 'rgba(20,14,18,0.75)'; ctx.fillRect(x - 9, y + 8, 18, 3); ctx.fillStyle = col; ctx.fillRect(x - 8, y + 9, Math.round(16 * left), 1);
    ctx.restore(); return r;
  };
}
// THE GODDESS'S FOOD CARDS TAB (goddess.js calls these): three small tabs of its own (FARM, CAMPFIRE, BUTCHER: 1 / 2 / 3 or a
// click), then that kind's cards in two columns, FOODC.rows rows at a time, each its food, its buff, and how much of the food
// you have of what it costs. Up / down step through them one by one (left / right are her tabs), the wheel scrolls, a click
// picks and a second click buys.
const fcSub = g => { const W = gdW() - 8, w = (W - 8) / 3; return { x: gdX0() + g * (w + 4), y: GD.y + 44, w, h: 15 }; };
const fcRow = v => { const x0 = gdX0(), W = gdW() - 8, cw = (W - 8) / 2; return { x: x0 + (v % 2) * (cw + 8), y: GD.y + 64 + Math.floor(v / 2) * FOODC.rowH, w: cw, h: FOODC.rowH - 3 }; };
const fcRowsMax = L => Math.max(0, Math.ceil(L.length / 2) - FOODC.rows);
function updateFoodCardsTab(game, m, k) {
  m.fg = m.fg || 0;
  const pick = g => { if (g !== m.fg) { m.fg = g; m.fc = 0; m.fcTop = 0; } };
  ['Digit1', 'Digit2', 'Digit3'].forEach((key, g) => { if (hit(key)) pick(g); });
  FOOD_GROUPS.forEach((_, g) => { const B = fcSub(g); if (clicked(B.x, B.y, B.w, B.h)) pick(g); });
  const L = fcList(m.fg), n = L.length; if (!n) return; m.fc = Math.min(m.fc || 0, n - 1); m.fcTop = m.fcTop || 0;
  if (k.u) m.fc = (m.fc + n - 1) % n; if (k.d) m.fc = (m.fc + 1) % n;
  if (k.u || k.d) { const row = Math.floor(m.fc / 2); if (row < m.fcTop) m.fcTop = row; if (row >= m.fcTop + FOODC.rows) m.fcTop = row - FOODC.rows + 1; }
  if (mouse.wheel) { m.fcTop = clamp(m.fcTop + Math.sign(mouse.wheel), 0, fcRowsMax(L)); mouse.wheel = 0; }
  for (let v = 0; v < FOODC.rows * 2; v++) { const i = m.fcTop * 2 + v, B = fcRow(v); if (i < n && clicked(B.x, B.y, B.w, B.h)) { if (m.fc === i) k.ok = true; m.fc = i; } }
  if (k.ok) goddessBuyFoodCard(game, L[m.fc]);
}
function goddessBuyFoodCard(game, id) {
  const pr = game.profile, S = SPECIES[id], food = S.food, have = fcHave(pr, food), price = foodPrice(id); pr.foodCards = pr.foodCards || {};
  if (pr.foodCards[id]) { game.toast(`The ${S.name} is already yours`, '#c9c1a8'); return; }
  if (have < price) { game.toast(`She asks ${price.toLocaleString()} × ${fcName(food)} for it (you have ${have.toLocaleString()})`, '#ff8a8a'); return; }
  matGive(pr, food, -price); pr.foodCards[id] = 1;
  const c = makeCard(id, FOODC.tier); pr.cards = pr.cards || [];
  if (pr.cards.length < 200) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; (pr.storage.cards = pr.storage.cards || []).push(c); }
  game.toast(`The goddess turns ${price.toLocaleString()} × ${fcName(food)} into the ${S.name}. Put it on your action bar`, '#ffc8e8'); game.save();
}
function drawFoodCardsTab(game, m, now) {
  const pr = game.profile, own = pr.foodCards || {}, fg = m.fg || 0, L = fcList(fg), top = m.fcTop || 0;
  // its own tabs: the kind, its price, how many of them are yours
  FOOD_GROUPS.forEach((G, g) => {
    const B = fcSub(g), on = g === fg, L2 = fcList(g), got = L2.filter(id => own[id]).length;
    ctx.fillStyle = on ? 'rgba(255,216,96,0.22)' : 'rgba(255,255,255,0.05)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd860' : 'rgba(201,168,90,0.4)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    text(`${g + 1} ${G.name} · ${got}/${L2.length}`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#e6d6b0', 7.5);
  });
  L.slice(top * 2, (top + FOODC.rows) * 2).forEach((id, v) => {
    const i = top * 2 + v, B = fcRow(v), S = SPECIES[id], R = FOOD_CARDS[id], food = S.food, have = fcHave(pr, food), price = foodPrice(id), got = !!own[id], can = !got && have >= price, sel = (m.fc || 0) === i;
    const col = (ELEMENTS[S.spell.el] || {}).col || '#ffd27a', cy = B.y + B.h / 2;
    ctx.fillStyle = sel ? 'rgba(255,216,96,0.14)' : 'rgba(255,255,255,0.06)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = sel ? 1.3 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(20,12,8,0.75)'; ctx.beginPath(); ctx.arc(B.x + 19, cy, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', fcIcon(food), B.x + 19, cy, 20); ctx.restore();
    { const nm = textW(S.name, 8.5) > B.w - 46 ? S.name.replace(/ Card$/, '') : S.name; text(nm, B.x + 38, B.y + 8.5, got ? '#8a7a62' : '#ffffff', 8.5, 'left'); }
    text(`${R[4]} · ${R[5]}s`, B.x + 38, B.y + 19, col, 7.5, 'left');
    if (got) text('YOURS', B.x + B.w - 8, B.y + 29, '#8fffd0', 7.5, 'right');
    else { let s2 = `${Math.min(have, 99999).toLocaleString()} / ${price.toLocaleString()} ${fcName(food)}`; while (textW(s2, 7) > B.w - 44 && s2.length > 8) s2 = s2.slice(0, -2) + '…'; text(s2, B.x + 38, B.y + 29.5, can ? '#ffe27a' : '#c9b89a', 7, 'left'); }
  });
  // the scroll bar (only when this kind has more than fits)
  if (fcRowsMax(L)) { const x = gdX0() + gdW() - 4, y = GD.y + 64, h = FOODC.rows * FOODC.rowH - 3, rows = Math.ceil(L.length / 2), bh = Math.max(14, h * FOODC.rows / rows), by = y + (h - bh) * (top / fcRowsMax(L));
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rrect(ctx, x, y, 4, h, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,216,96,0.75)'; rrect(ctx, x, by, 4, bh, 2); ctx.fill(); }
  // the picked card's buff in full
  const id = L[Math.min(L.length - 1, m.fc || 0)]; if (!id) return; const R = FOOD_CARDS[id];
  const l = wrap(`${foodPrice(id).toLocaleString()} ${fcName(R[0])} · ` + cap(foodBuffText(R[6], R[5])), gdW() - 20, 8);
  l.slice(0, 2).forEach((s2, i) => text(s2, gdX0(), GD.y + GD.h - 34 + i * 11, '#f4ead8', 8, 'left'));
}
// A menu closing rebuilds the hero (main.js refreshPlayer -> keepFightState): a food buff carries over, with the shield it added
// (this lived in mech.js, scrapped 2026-11-20)
{
  const kf = keepFightState;
  keepFightState = (old, fresh) => {
    kf(old, fresh);
    if (old.foodBuff) { fresh.foodBuff = old.foodBuff; if ((old.shield || 0) > (fresh.shield || 0)) fresh.shield = old.shield; }
  };
}
// THE AEGIS IS GONE (2026-11-20, the user: "remove the gundam and card from goddess and game just scrap it"; the code is in
// _scrapped/aegis/). A save that still holds ARK-01 Aegis cards loses them (from the bag, storage, deck, action bar, loadouts and
// fusion), and a hero who bought one from a goddess gets the 1,000,000 Souls back, once.
function aegisScrap(pr, any = false) {
  if (!pr) return pr;
  // (with any: also a card of any kind that no longer exists, so a scrapped card can never stop a save from loading; only once
  // every script has loaded, since later ones still add kinds)
  const gone = new Set(); const drop = L => (L || []).filter(c => { if (c && c.sp && !c.fusion && (c.sp === 'aegis' || (any && !SPECIES[c.sp]))) { gone.add(c.uid); return false; } return true; });
  pr.cards = drop(pr.cards); if (pr.storage) pr.storage.cards = drop(pr.storage.cards);
  if (gone.size) {
    if (pr.deck) pr.deck = pr.deck.filter(u => !gone.has(u));
    if (pr.spells) pr.spells = pr.spells.map(u => gone.has(u) ? null : u);
    if (pr.fusion && gone.has(pr.fusion)) pr.fusion = null;
    for (const L of Object.values(pr.loadouts || {})) if (L && typeof L === 'object') for (const k of Object.keys(L)) { const v = L[k]; if (Array.isArray(v)) L[k] = v.map(u => gone.has(u) ? null : u).filter((u, i, a) => k === 'spells' || u != null); else if (gone.has(v)) L[k] = null; }
  }
  if (pr.aegisBought) { pr.souls = (pr.souls || 0) + 1000000; delete pr.aegisBought; }
  pr.aegisScrapped = 1; return pr;   // (it runs on every load: cheap, and it also catches any other card whose kind was removed)
}
{
  const mp = migrateProfile;
  migrateProfile = (pr, ...rest) => aegisScrap(mp(pr, ...rest) || pr);
}
// main.js reads the save while the scripts are still loading (GAME.saved = safeLoad()), before this file wraps migrateProfile, so
// the save already read is cleaned here too (found 2026-11-20: an Aegis card left in the deck stopped the world from building)
if (window.GAME) { if (GAME.saved) aegisScrap(GAME.saved); if (GAME.profile) aegisScrap(GAME.profile); }
// the first time a save's stats are worked out (every script is loaded by then): any card of a kind that no longer exists goes
{
  const ps = profileStats, checked = new WeakSet();
  profileStats = (pr, ...rest) => { if (pr && !checked.has(pr)) { checked.add(pr); try { aegisScrap(pr, true); } catch (e) { console.warn('card check', e); } } return ps(pr, ...rest); };
}

;
// ==== js/cavetreasure.js ====
'use strict';
// CAVE TREASURE (2026-11-20, the user: "the cave seems to have nothing really in it"; chose: treasure). Each rock-cave floor
// (rockcaves.js rcSpawn; not the Ruins, which have their own two chests) now holds a few wooden CRATES and one or two small
// CACHES (a treasure chest) out in its rooms: open floor with room round it (never in a tunnel, so nothing can block the way),
// away from the way in, the stairs and each other. Their spots come from the cave's seed, so they are the same every visit.
// Each crate and cache is filled once per in-game day (rockcaves.js rcToday / rcMark); one already taken today is not there.
// LOOT comes from the cave's own land: crates drop as the Wilds' crates do (a card, gear, goods or a potion), and a cache holds
// gold, two goods and often a card. (Crates in caves used to roll the loot of the overworld under the same x, which in a
// cave meant the first region, a town: a potion every time. caveDrop fixes that for every crate in a cave.)
const CTREAS = { crates: [3, 5], caches: [1, 2], gap: 4 * 16, entry: 7 * 16, deep: 4 * 16, cacheGold: [140, 110] };
const ctreasCave = w => w && (w.rockCave || w.rcRuins);
const ctreasZone = w => { const C = ctreasCave(w), c = C && (C.cave || C); return c && c.zone != null ? c.zone : 0; };
// a crate or cache's loot, from the cave's land (props.js propDrop, with the cave's zone instead of the region under x)
function caveDrop(world, x, y, rich) {
  const Z = ZONES[ctreasZone(world)], game = window.GAME, mobs = Z.mobs.filter(id => D.monsters[id]);
  const card = () => makeCard(pick(mobs), rareGate(Math.min(9, rollRank(Z) + (rich ? 1 : 0))));
  if (rich) {
    world.drops.push({ kind: 'card', item: card(), x: x - 8, y });
    world.drops.push({ kind: 'goods', item: makeGoods(Math.min(9, Z.ranks[1])), x: x + 8, y });
    return;
  }
  const roll = Math.random();
  if (roll < 0.3) world.drops.push({ kind: 'card', item: card(), x, y });
  else if (roll < 0.5) world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(rollRank(Z)), game.profile.cls), x, y });
  else if (roll < 0.8) world.drops.push({ kind: 'goods', item: makeGoods(rollRank(Z)), x, y });
  else world.drops.push({ kind: 'potion', item: { tier: 0 }, x, y });
}
{
  const pd = propDrop;
  propDrop = (world, x, y, rich) => ctreasCave(world) ? caveDrop(world, x, y, rich) : pd(world, x, y, rich);
}
// lay a floor's crates and caches
function ctreasLay(game, w, door) {
  if (door.role === 'rcruins' || !door.rcCave) return;
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], pr = game.profile; if (!M || !M.reach) return;
  const key = `${C.key}_f${f}`, R = seededRng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, WORLD_SEED ^ 0xc4e7));
  const open = (tx, ty) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= M.w || y >= M.h) return false; const i = y * M.w + x; if (M.solid[i] || !M.reach[i]) return false; } return true; };
  const deep = M.deep ? { x: M.deep[0], y: M.deep[1] } : null, taken = w.objects.filter(o => o.chest || o.breakable || o.rcNode || o.node).map(o => ({ x: o.x, y: o.bottom }));
  const cells = [];
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * T + 8, y = ty * T + 12;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < CTREAS.entry || (deep && Math.hypot(x - deep.x, y - deep.y) < CTREAS.deep)) continue;
    cells.push({ x, y });
  }
  const placed = [];
  const put = (bank, k) => {
    for (let tries = 0; tries < 40 && cells.length; tries++) {
      const c = cells[Math.floor(R() * cells.length)];
      if (placed.concat(taken).some(q => Math.hypot(q.x - c.x, q.y - c.y) < CTREAS.gap)) continue;
      if (w.blocked(c.x, c.y)) continue;
      placed.push(c); const id = `${key}_${bank === 3 ? 'c' : 'r'}${k}`; if (rcToday(pr, id)) return;   // (the spot stays used, so the others keep theirs)
      const rec = objRec(String(bank).padStart(3, '0'), 0); if (!rec) return;
      const o = makeMapObject([bank, 0, Math.round(c.x - rec[4] - rec[2] / 2), Math.round(c.y + 4 - rec[5] - rec[3]), 1]); if (!o) return;
      o.ctreas = id; if (bank === 3) o.caveCache = true; w.objects.push(o); return;
    }
  };
  const nCr = CTREAS.crates[0] + Math.floor(R() * (CTREAS.crates[1] - CTREAS.crates[0] + 1)), nCa = CTREAS.caches[0] + Math.floor(R() * (CTREAS.caches[1] - CTREAS.caches[0] + 1));
  for (let k = 0; k < nCa; k++) put(3, k);
  for (let k = 0; k < nCr; k++) put(17, k);
  w._grid = null;
}
{
  const rs = rcSpawn;
  rcSpawn = (game, w, door) => { const r = rs(game, w, door); try { ctreasLay(game, w, door); } catch (e) { console.warn('cave treasure', e); } return r; };
  const bc = breakCrate;   // a cave crate, once broken, stays gone until tomorrow
  breakCrate = (world, o) => { if (o.ctreas && window.GAME && GAME.profile) { rcMark(GAME.profile, o.ctreas); GAME.save(); } return bc(world, o); };
  const oc = openChest;   // a cache: gold, two goods and often a card, from the cave's land
  openChest = (world, o) => {
    if (!o.caveCache || o.opened) return oc(world, o);
    const game = window.GAME, pr = game.profile, z = ctreasZone(world), Z = ZONES[z], x = o.x, y = o.bottom + 6;
    o.opened = true; o.openT = 0; world.rings.push({ x, y: o.bottom - 6, r: 18, t: 0, col: '#ffd23f' });
    const g = CTREAS.cacheGold[0] + z * CTREAS.cacheGold[1]; pr.gold = (pr.gold || 0) + g; floatText(world, x, o.bottom - 36, `+${g} G`, '#ffd23f', 10);
    world.drops.push({ kind: 'goods', item: makeGoods(rollRank(Z)), x: x - 10, y }, { kind: 'goods', item: makeGoods(rollRank(Z)), x: x + 10, y });
    if (Math.random() < 0.6) world.drops.push({ kind: 'card', item: makeCard(pick(Z.mobs.filter(id => D.monsters[id])), rareGate(rollRank(Z))), x, y: y + 8 });
    rcMark(pr, o.ctreas); if (typeof questEvent === 'function') questEvent(game, 'chest'); game.save();
    game.toast('A miner\'s cache: gold and a few finds (it fills again tomorrow)', '#ffd27a');
  };
}
// loot in a cave is picked up as in the Wilds (world.js collectDrops: it flies to you and is taken). Inside, nothing collected
// drops at all, so crate, cache and monster loot just floated where it fell (2026-11-20, the user: "items just float in cave").
{
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { if (ctreasCave(w) && w.drops && w.drops.length) collectDrops(game, w, dt); return ui(game, w, dt, inp); };
}

;
// ==== js/rankladder.js ====
'use strict';
// THE RANKED LADDER, HARDER AS YOU CLIMB (2026-11-20, the user: "all npc progressively get stronger/harder/smarter as you rank up;
// last rank gives a card and gear only obtainable when reaching max rank").
//   STRONGER  a rival's level, cards and gear follow your league AND your points inside it (pvp.js makeRival made a Rookie
//             rival a Lv 1 with cards up to two ranks low and no stat points): level 4 + 10 per league (+ up to 9 more as you near
//             the next league), its stat points all spent (shares by class: hitters ATK, casters INT, everyone some VIT), every
//             card at least the league's rank, its three strongest spells on its keys, and from Platinum on its gear a rank up.
//   SMARTER   the arena CPU (world.js cpuInput) reads its league: it thinks faster and hits, guards and dodges more (cpuSkillFor
//             now climbs to 1.6), and three habits come in as you rise: from Iron it circles you instead of walking straight in,
//             from Gold it strikes back the moment its guard takes a blow, from Diamond it sidesteps your spells and dashes
//             through the gap after your swing.
//   LEGEND    the first time you reach the last league (Legend), two things nobody else can have: the LEGEND CARD (your league's
//             top card, SSS+, named "Legend's ..." with a quarter more power) and the LEGEND weapon for your class (SSS+, stats
//             a third higher). Once per save (pvp.legendGift); shown in the match results and in a toast.
const RLAD = { lv0: 4, lvPer: 10, lvIn: 9, gearUp: 5, legendCard: 1.25, legendGear: 1.33 };
{
  const mr = makeRival;
  makeRival = pr => {
    const R = mr(pr), L = R.league, p2 = R.p2, inL = (pvpOf(pr).rp % RP_PER_LEAGUE) / RP_PER_LEAGUE;
    p2.lv = clamp(RLAD.lv0 + L * RLAD.lvPer + Math.round(inL * RLAD.lvIn) + randi(0, 1), 1, MAX_LV);
    // its stat points, all spent, in its class's shares
    const C = CLASSES[p2.cls] || {}, caster = !!C.focus, total = (p2.lv - 1) * POINTS_PER_LV;
    const share = caster ? { int: 0.45, vit: 0.25, dex: 0.15, agi: 0.15 } : { str: 0.45, vit: 0.25, dex: 0.15, agi: 0.15 };
    p2.attr = {}; let left = total; const ids = ATTRS.map(A => A.id);
    for (const id of ids) { const n = Math.floor(total * (share[id] || 0)); p2.attr[id] = n; left -= n; }
    p2.attr[ids.includes('vit') ? 'vit' : ids[0]] += left;
    // every card at least the league's rank; its three strongest on its keys
    for (const c of p2.cards) if (!c.fusion) c.tier = Math.max(c.tier, Math.min(9, L));
    const best = p2.cards.filter(c => !c.fusion).sort((a, b) => cardSpell(b).power - cardSpell(a).power).slice(0, 3);
    p2.spells = best.map(c => c.uid);
    if (L >= RLAD.gearUp) for (const slot of GEAR_SLOTS) { const g = makeGear(slot, Math.min(9, L + 1), p2.cls), i = p2.gear.findIndex(q => q.uid === p2.eq[slot]); if (i >= 0) { g.uid = p2.gear[i].uid; p2.gear[i] = g; } }
    R.power = powerOf(p2);
    return R;
  };
}
{
  const ci = cpuInput;
  cpuInput = (w, me, foe, dt) => {
    const inp = ci(w, me, foe, dt), A = window.GAME && GAME.arena, L = A && A.ranked ? A.ranked.league : -1;
    if (L < 2 || !foe) return inp;
    const ai = me.cpu, dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy);
    // Iron+: circle in rather than walk straight at you
    if (!inp.dash && !inp.block && d > 40 && d < 120) { ai.orbit = ai.orbit || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < 0.004) ai.orbit = -ai.orbit;
      const k = Math.min(1, (L - 1) * 0.12); inp.mx = Math.sign(dx + (-dy / (d || 1)) * ai.orbit * 60 * k) || inp.mx; inp.my = Math.sign(dy + (dx / (d || 1)) * ai.orbit * 60 * k) || inp.my; }
    // Gold+: strike back the moment its guard takes a blow
    if (L >= 4 && me.guardHitT != null && performance.now() - me.guardHitT < 250 && d < 40) { inp.block = false; inp.atk = true; }
    // Diamond+: sidestep spells, and dash through the gap after your swing
    if (L >= 6) {
      if (foe.state === 'cast' && d < 160 && Math.random() < 0.08 + (L - 6) * 0.03) { inp.dash = true; inp.mx = Math.abs(dy) > Math.abs(dx) ? (Math.random() < 0.5 ? -1 : 1) : 0; inp.my = inp.mx ? 0 : (Math.random() < 0.5 ? -1 : 1); }
      if (ai.lastFoe === 'attack' && foe.state !== 'attack' && d < 60 && Math.random() < 0.35) { inp.dash = true; inp.mx = Math.sign(dx); inp.my = Math.sign(dy); inp.atk = true; }
    }
    ai.lastFoe = foe.state;
    return inp;
  };
}
// a guard taking a blow (for the counter above): combat.js applies blocked hits through dealDamage
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) { const r = dd(world, att, def, opts); if (def && def.state === 'block' && def.cpu) def.guardHitT = performance.now(); return r; };
}
// THE LEGEND GIFTS
{
  const cn = cardName;
  cardName = c => c && c.legend && c.name ? c.name : cn(c);
  const cs = cardSpell;
  cardSpell = c => { const s = cs(c); return c && c.legend && s ? { ...s, power: Math.round(s.power * RLAD.legendCard) } : s; };
  const fr = finishRanked;
  finishRanked = (game, won) => {
    const pr = game.profile, P = pvpOf(pr), done = game.arena && game.arena.resolved;
    fr(game, won);
    if (done || !won || P.legendGift || leagueOf(P.rp) < LEAGUES.length - 1) return;
    P.legendGift = true;
    const mobs = SPECIES_IDS.filter(id => D.monsters[id] && SPECIES[id]), sp = mobs.sort((a, b) => (SPECIES[b].hp || 0) - (SPECIES[a].hp || 0))[0];
    const c = makeCard(sp, 9); c.legend = true; c.name = `Legend's ${SPECIES[sp].name}`;
    const g = makeGear('weapon', 9, pr.cls); g.legend = true; g.name = `Legend's ${CLASSES[pr.cls].weapon}`;
    for (const k in g.stats) g.stats[k] = Math.round(g.stats[k] * RLAD.legendGear);
    game.pickup({ kind: 'card', item: c, force: true }); game.pickup({ kind: 'gear', item: g, force: true }); game.save();   // (force: a one-of-a-kind reward goes straight in, even into a full collection)
    const m = game.menu; if (m && m.type === 'pvpres') m.rewards.unshift(`👑 LEGEND CARD: ${c.name} (SSS+)`, `👑 LEGEND GEAR: ${g.name} (SSS+)`);
    game.toast('LEGEND! The Legend card and weapon are yours: nobody else can earn them', '#ffd23f');
  };
}

;
// ==== js/housevisitors.js ====
'use strict';
// HOUSE VISITORS (2026-11-20, the user: "some houses in town cant be entered add a random npc that gives random quest or permanent
// stat gold etc in those houses"). A town house whose people are all out today used to be locked ("Nobody home"). Now a visitor
// rests there: a traveller off the road (one of the Wilds' wanderers' faces), a different one each day. Walk in and talk once a
// day per house for one random gift:
//   BLESSING   a permanent stat (ATK, max HP, DEF or crit), as the travellers in the Wilds give, bigger in the later towns   35%
//   GOLD       a purse of gold, bigger in the later towns                                                                      30%
//   GEAR       a piece of gear of the town's zone's top rank                                                                  15%
//   COINS      a few summon coins                                                                                             10%
//   QUEST      a black hole quest (wanderers.js), when you carry fewer than three                                             10%
// Talk again the same day and they only chat. Tomorrow someone new may be staying.
const HV = { bless: 0.35, gold: 0.65, gear: 0.8, coins: 0.9, gold0: 220, goldPer: 180, coins0: 2, sym: '✦',
  lines: {
    hello: ['Oh! The family let me rest here while they are out. Here, take this for your trouble.', 'A hunter! Perfect. I have something for you.',
      'I am only passing through, but I can spare something for a friendly face.', 'Sit, sit. Travellers should help each other. This is for you.'],
    bless: 'Close your eyes a moment… there. A little of my strength, yours for good.',
    gold: 'Take this purse. Gold is heavy on the road, and you will use it better than me.',
    gear: 'I carried this all the way from the Wilds. It suits you more than me.',
    coins: 'A few coins for the summoning altar. Good luck with your draws!',
    quest: 'Will you do something for me? Out there, {q}. I will make it worth your while.',
    done: ['Safe travels, hunter. Come by tomorrow, someone else may be staying.', 'Thank you for the company!', 'I will rest a little longer before the road.'],
  } };
const hvDay = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 86400000));
const hvHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// the visitor for a house today: the same face all day, chosen from the travellers' faces
// (never someone the town or the story already has: a visiting "Gate Warden" muddled the chapter's Gate Warden in Hearthvale)
let HV_TAKEN = null;
function hvTaken() {
  if (HV_TAKEN) return HV_TAKEN; HV_TAKEN = new Set(['Traveller']);
  try { for (const n of TOWN_CROWD) if (n.label) HV_TAKEN.add(n.label); } catch (e) {}
  try { for (const L of FOLK.outposts) for (const F of L) if (F[1]) HV_TAKEN.add(F[1]); } catch (e) {}
  try { for (const a of (GAME.world || {}).actors || []) if (a.label && a.kind === 'npc') HV_TAKEN.add(a.label); } catch (e) {}
  return HV_TAKEN;
}
function hvVisitor(x, y) {
  const ids = WANDER_NPCS.filter(i => D.npcs[i] && !hvTaken().has(wanderName(i)) && !/warden|elder/i.test(wanderName(i))); if (!ids.length) return null;
  const id = ids[hvHash(`${hvDay()}|${Math.round(x)}|${Math.round(y)}`) % ids.length];
  return { npc: id, label: wanderName(id) };
}
// houses with nobody home get a visitor instead of a locked door
{ const fd = folkDoors;
  folkDoors = function (people, spots, town) {
    return fd.call(this, people, spots, town).map(d => {
      if (!d.empty) return d;
      const V = hvVisitor(d.x, d.y); if (!V) return d;
      return { x: d.x, y: d.y, key: d.key, role: 'visitor', folkTown: town, npc: V.npc, label: V.label, line: '', visitorKey: `${Math.round(d.x)}|${Math.round(d.y)}`, place: `${V.label} (visiting)`, sym: HV.sym };
    });
  };
}
// in the house: the visitor stands where the owner would, with a gold "!" while today's gift is waiting
{ const eh = enterHouse;
  enterHouse = function (game, door) {
    const r = eh.call(this, game, door);
    if (door && door.role === 'visitor') { const k = game.world.actors.find(a => a.role === 'visitor'); if (k) { k.visitorKey = door.visitorKey; k.zoneT = door.folkTown; if (!hvDone(game.profile, door.visitorKey)) k.marker = '#ffd23f'; } }
    return r;
  };
}
function hvDone(pr, key) { const H = pr.hvDone; return !!(H && H.day === hvDay() && H.keys.includes(key)); }
function hvMark(pr, key) { if (!pr.hvDone || pr.hvDone.day !== hvDay()) pr.hvDone = { day: hvDay(), keys: [] }; pr.hvDone.keys.push(key); }
function visitorTalk(game, w, a) {
  const pr = game.profile, p = w.player, z = Math.max(0, Math.min(ZONES.length - 1, a.zoneT != null ? a.zoneT : 0));
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  if (hvDone(pr, a.visitorKey)) { game.openDialog(a.label, pick(HV.lines.done), null); return true; }
  hvMark(pr, a.visitorKey); a.marker = null;
  pr.holeQuests = pr.holeQuests || [];
  let roll = Math.random(); if (roll >= HV.coins && pr.holeQuests.length >= HOLE_QUEST_MAX) roll = HV.bless + 0.01;   // (quests full: gold instead)
  const hello = pick(HV.lines.hello) + ' ';
  if (roll < HV.bless) {
    const B = pick(BLESSINGS), v = B.amt(z); pr.perm = pr.perm || {}; pr.perm[B.k] = (pr.perm[B.k] || 0) + v; game.refreshPlayer();
    w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffd23f' });
    game.openDialog(a.label, hello + HV.lines.bless, null); game.toast(`Blessing: ${B.fmt(v)} — permanent!`, '#ffd23f');
  } else if (roll < HV.gold) {
    const g = Math.round((HV.gold0 + HV.goldPer * z) * (0.8 + Math.random() * 0.5)); pr.gold = (pr.gold || 0) + g;
    game.openDialog(a.label, hello + HV.lines.gold, null); game.toast(`+${g} G from ${a.label}`, '#ffd27a');
  } else if (roll < HV.gear) {
    const g = makeGear(pick(GEAR_SLOTS), Math.min(9, ZONES[z].ranks[1]), pr.cls); w.drops.push({ kind: 'gear', item: g, x: p.x, y: p.y + 8 });
    game.openDialog(a.label, hello + HV.lines.gear, null); game.toast(`${a.label} gave you ${g.name} [${RANKS[g.tier]}]`, rankColor(g.tier));
  } else if (roll < HV.coins) {
    const c = HV.coins0 + z; pr.coins = (pr.coins || 0) + c;
    game.openDialog(a.label, hello + HV.lines.coins, null); game.toast(`+${c} summon coins from ${a.label}`, '#ffd27a');
  } else {
    const q = makeHoleQuest(z, a.label); pr.holeQuests.push(q);
    game.openDialog(a.label, hello + HV.lines.quest.replace('{q}', q.line.charAt(0).toLowerCase() + q.line.slice(1)), null);
    game.toast(`BLACK HOLE QUEST: ${q.line} · reward ${q.gold} G, ${q.coins} coin${q.coins > 1 ? 's' : ''} and a card`, '#c890ff');
  }
  if (typeof logAdd === 'function') logAdd(game, `${a.label} (visiting) shared a gift`, '#ffd27a');
  game.save(); return true;
}
{ const ti = townInteract;
  townInteract = function (game, w) {
    if (w && w.interior) { const p = w.player; const a = w.actors.find(q => q.role === 'visitor' && dist(q, p) < 30); if (a) return visitorTalk(game, w, a); }
    return ti.apply(this, arguments);
  };
}

;
// ==== js/mail.js ====
'use strict';
// THE MAILBOX (2026-11-26): letters on the Hub, the way mobile games keep one. The card back's ringed Z floats in the Hub's top right
// corner (the same seal the shrines use, safepoints.js) and glows softly while a letter waits, with a small count beside it. Click it,
// tap it or press M: the mail screen lists every letter (title, date, what it carries), the letter's words sit under the list, and
// CLAIM (Enter, or click the chosen letter again) / CLAIM ALL (C) pay out. Claimed letters stay readable, greyed with a tick.
// pr.mail = [{ id, title, text, at, gifts, read, claimed }] (newest first), pr.mailKeys = { key: 1 } for one-off letters.
// gifts = { gold, coins, items: { itemId: n }, cards: [{ sp?, tier } or { hl: 'holy' }], gear: [gearObject] } (a card with no sp is a monster from your story zone,
// made when claimed; hl: a level card, hollowsoul.js, never a second one)
// Any system can send one: sendMail(game, { title, text, gifts, key }) (key: sent only once per save).
// Routed through it: the season's unclaimed rewards when a season ends (season.js seasonTick → seasonMail).
const MAIL = { max: 40, seal: { x: VW - 28, y: 22, r: 12 }, hit: { x: VW - 46, y: 4, w: 42, h: 44 }, textY: PM.y + PM.h - 26 };
MAIL.btns = { claim: { x: PM.x + 18, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'OPEN (Enter)' }, all: { x: PM.x + PM.w - 128, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'CLAIM ALL (C)' } };
const MAIL_WELCOME = { key: 'welcome', from: 'The Guild of Hearthvale', title: 'Welcome, Hunter!', text: 'Welcome to Hearthvale. Here is a little something to start your journey: some gold, summon coins, bread for the road and a card. Rest well, and good hunting.',
  gifts: { gold: 1000, coins: 10, items: { bread: 3 }, cards: [{ tier: 2 }] } };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mailDate = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${d.getDate()}`; };
const mailHasGifts = M => { const g = M.gifts || {}; return !!(g.gold || g.coins || g.souls || Object.keys(g.items || {}).length || (g.cards || []).length || (g.gear || []).length); };
const mailWaiting = M => !M.read || (mailHasGifts(M) && !M.claimed);
function mailBox(game) {
  const pr = game.profile; if (!pr) return [];
  if (!Array.isArray(pr.mail)) pr.mail = [];
  if (!(pr.mailKeys || {}).welcome) sendMail(game, MAIL_WELCOME, true);
  if (pr.mailDay !== dayNo() && typeof mailCalendar === 'function') mailCalendar(game);
  return pr.mail;
}
const mailCount = game => game.profile ? mailBox(game).filter(mailWaiting).length : 0;
function sendMail(game, spec, quiet) {
  const pr = game.profile; if (!pr) return null;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : []; pr.mailKeys = pr.mailKeys || {};
  if (spec.key) { if (pr.mailKeys[spec.key]) return null; pr.mailKeys[spec.key] = 1; }
  const M = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: spec.title || 'A letter', from: spec.from || '', text: spec.text || '', at: Date.now(), gifts: spec.gifts || {}, read: false, claimed: false };
  pr.mail.unshift(M);
  // the oldest finished letter goes first; a letter still holding gifts is never deleted (2026-11-27: a full box used to drop the
  // oldest unclaimed letter, and a keyed one, season rewards or holiday gifts, was then lost for good): the box may grow past MAIL.max
  while (pr.mail.length > MAIL.max) { const i = pr.mail.map(mailWaiting).lastIndexOf(false); if (i < 0) break; pr.mail.splice(i, 1); }
  if (!quiet) game.toast(`New mail: ${M.title}`, '#ffe9a8');
  game.save(); return M;
}
function mailGiftLine(M) {
  const g = M.gifts || {}, out = [];
  if (g.gold) out.push(`${g.gold} G`); if (g.coins) out.push(`${g.coins} coins`); if (g.souls) out.push(`${g.souls} Souls`);
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) out.push(`${n} ${ITEMS[id].name}`);
  for (const c of g.cards || []) out.push(c.hl ? (typeof HS_NAMES === 'object' && HS_NAMES[c.hl] ? HS_NAMES[c.hl] : 'a level card') : `${RANKS[c.tier] || ''} card`);
  for (const G of g.gear || []) out.push(G.name || 'gear');
  return out.join(' · ');
}
function mailClaim(game, M, quiet) {
  if (!M || M.claimed || !mailHasGifts(M)) return false;
  const pr = game.profile, g = M.gifts;
  if (g.gold) pr.gold = (pr.gold || 0) + g.gold;
  if (g.coins) pr.coins = (pr.coins || 0) + g.coins;
  if (g.souls) pr.souls = (pr.souls || 0) + g.souls;
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) addItem(pr, id, n);
  for (const c of g.cards || []) {
    if (c.hl) { if (typeof makeHollowCard === 'function' && !hsOwned(pr, c.hl)) game.pickup({ kind: 'card', item: makeHollowCard(c.hl), force: true }); continue; }   // (a level card, hollowsoul.js: one per player)
    const sp = c.sp || pick(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id])); if (sp) game.pickup({ kind: 'card', item: makeCard(sp, c.tier || 0) });
  }
  for (const G of g.gear || []) game.pickup({ kind: 'gear', item: G });
  M.claimed = M.read = true;
  if (!quiet) game.toast(`Claimed: ${mailGiftLine(M)}`, '#ffd27a');
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  game.save(); return true;
}
// the card back's ringed Z, cut out round (as the shrines do it: safepoints.js SHRINE_SEAL); lit glows softly in gold
function mailSeal(x, y, r, lit, now) {
  const im = img(CARD_BACK); if (!im || !im.complete || !im.naturalWidth) return;
  const W0 = im.naturalWidth, H0 = im.naturalHeight, sr = W0 * SHRINE_SEAL.k, sx = W0 * 0.5 - sr, sy = H0 * SHRINE_SEAL.cy - sr;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if (lit) { ctx.shadowColor = 'rgba(255,214,120,0.85)'; ctx.shadowBlur = (4 + 1.5 * Math.sin(now / 600)) * RES; ctx.fillStyle = 'rgba(255,214,120,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  if (!lit) ctx.filter = 'grayscale(0.6) brightness(0.75)';
  ctx.drawImage(im, sx, sy, sr * 2, sr * 2, x - r, y - r, r * 2, r * 2); ctx.restore();
  ctx.strokeStyle = lit ? 'rgba(255,236,190,0.9)' : 'rgba(170,160,140,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r - 0.4, 0, Math.PI * 2); ctx.stroke();
}
// ---- on the Hub: the floating seal, its count, and M / a click or tap to open
function drawHubMail(game, now) {
  const S = MAIL.seal, n = mailCount(game), bob = Math.sin(now / 700) * 1.5, y = S.y + bob;
  const hov = mouse.x >= MAIL.hit.x && mouse.x < MAIL.hit.x + MAIL.hit.w && mouse.y >= MAIL.hit.y && mouse.y < MAIL.hit.y + MAIL.hit.h;
  mailSeal(S.x, y, S.r + (hov ? 1 : 0), n > 0, now);
  if (n > 0) {   // the count: a small gold-ringed pill at the seal's top right
    const s = String(Math.min(99, n)), w = Math.max(11, textW(s, 7) + 6), bx = S.x + S.r - 4, by = y - S.r - 1;
    ctx.fillStyle = '#b8323a'; rrect(ctx, bx, by, w, 11, 5.5); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, 10.2, 5); ctx.stroke();
    text(s, bx + w / 2, by + 5.8, '#ffffff', 7);
  }
  ctx.fillStyle = 'rgba(8,6,16,0.7)'; rrect(ctx, S.x - 17, S.y + S.r + 3, 34, 10, 4); ctx.fill();
  text('MAIL (M)', S.x, S.y + S.r + 8.3, n > 0 ? '#ffe9a8' : '#c9c1a8', 7);
}
{
  const dh = drawHub;
  drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubMail(game, now); };
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (game.profile && (hit('KeyM') || clicked(MAIL.hit.x, MAIL.hit.y, MAIL.hit.w, MAIL.hit.h))) { game.openMenu(mailMenu()); return; }
    uh(game, m, dt);
  };
}
// ---- the mail screen (the shared panel look: home.js panelMenu)
function mailMenu() { return { type: 'mail', cur: 0, scroll: 0 }; }
function mailRows(game) {
  return mailBox(game).map(M => { const gifts = mailHasGifts(M), done = gifts ? M.claimed : M.read, gl = mailGiftLine(M);
    return { M, draw: (x, y) => mailSeal(x, y, 8, !done, performance.now()), name: M.title, sub: mailWrap(`${mailDate(M.at)}${gl ? ` · ${gl}` : ''}`, 6, PM.w - 130, 1)[0],
      right: gifts ? (M.claimed ? '✔ CLAIMED' : 'CLAIM') : M.read ? '✔ READ' : 'NEW', rightCol: done ? '#9a917c' : '#ffd23f', col: done ? '#bcae94' : '#f4ecd8', dim: done }; });
}
function updateMail(game, m) {
  if (m.open) { updateLetter(game, m); return; }
  const rows = mailRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (r && !r.M.read) { r.M.read = true; game.save(); }   // looking at a letter reads it
  if (hit('KeyC') || btnHit(MAIL.btns.all)) {
    const got = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed);
    if (!got.length) { game.toast('Nothing left to claim', '#c9c1a8'); return; }
    m.open = letterOpen(game, got, true); return;
  }
  if ((nav.ok || btnHit(MAIL.btns.claim)) && r) m.open = letterOpen(game, [r.M]);
}
// the chosen letter's words, wrapped to two lines under the list
function mailWrap(str, size, maxW, rows) {
  const out = [''];
  for (const wd of String(str).split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + wd : wd; if (textW(t, size) <= maxW) out[out.length - 1] = t; else out.push(wd); }
  if (out.length > rows) { out.length = rows; out[rows - 1] = out[rows - 1].replace(/\s*\S*$/, '') + '…'; }
  return out;
}
function drawMail(game, m, now) {
  const rows = mailRows(game), r = rows[m.cur], left = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed).length;
  const B = MAIL.btns, canClaim = r && mailHasGifts(r.M) && !r.M.claimed;
  panelMenu(m, { title: 'MAILBOX', rows, gold: game.profile.gold || 0, empty: 'No letters yet.',
    buttons: [{ ...B.claim, col: r ? '#ffe9a8' : '#8a8270' }, { ...B.all, col: left ? '#ffe9a8' : '#8a8270' }],
    keys: '↑↓ choose · Enter open the letter · C claim all · Esc close' }, now);
  // (a long list shows a page count at the bottom right, so the words then keep clear of it in three narrower lines)
  const paged = rows.length > PM.rows, wrapW = paged ? PM.w - 130 : PM.w - 44, gap = paged ? 8.5 : 10;
  if (r) mailWrap(r.M.text || '', 7, wrapW, paged ? 3 : 2).forEach((ln, i) => text(ln, VW / 2, MAIL.textY - (paged ? 1 : 0) + i * gap, '#e8e2cf', 7));
  text(left ? `${left} to claim` : 'All claimed', VW / 2, B.claim.y + B.claim.h / 2 + 0.4, left ? '#ffd23f' : '#9a917c', 7);
  if (m.open) drawLetter(game, m, now);
}
// ---- the season's leftovers (season.js seasonTick): every tier reached but not claimed, in one letter
function seasonMail(game) {
  const pr = game.profile, S = seasonState(pr), top = seasonTier(S), from = S.got; if (top <= from) return 0;
  const g = { gold: 0, coins: 0, items: {}, cards: [] };
  for (let t = from + 1; t <= top; t++) {
    const R = seasonReward(pr, t);
    if (R.coins) g.coins += R.coins; if (R.gold) g.gold += R.gold;
    if (R.item) g.items[R.item] = (g.items[R.item] || 0) + 1;
    if (R.egg) giveDrakeEgg(game);   // (the drake egg hatches a pet: it comes straight away, as before)
    if (R.card != null) g.cards.push({ tier: R.card });
  }
  S.got = top;
  sendMail(game, { from: 'The Hunters\' Guild', title: `Season ${S.no} rewards`, text: `Season ${S.no} has ended. These are the season rewards you reached but had not claimed yet. Well done, hunter.`, gifts: g });
  return top - from;
}
// ---- letters that come on their own (2026-11-26): one a day from someone in town, a welcome-back letter after days away,
// and holiday letters. pr.mailDay = the last real day (daily.js dayNo) the calendar was checked; holiday keys are hol-<id>-<year>.
// The daily letter is small on purpose (the attendance board, daily.js, is the real daily gift); Sunday's carries 5 summon coins.
const MAIL_FOLK = [
  { from: 'Farmer Tilda', text: 'The wheat came in early this year. I baked too much, so here is a loaf for you. Eat it warm.', item: 'bread', n: 2 },
  { from: 'Little Pip', text: 'I found this by the windmill and I think it is yours. If it is not yours, it is yours now!', item: 'berry', n: 4 },
  { from: 'Washer Bree', text: 'Your cloak came back from the Fields smelling of moss again. I washed it. You owe me nothing, but take these eggs.', item: 'egg', n: 3 },
  { from: 'Old Corvin', text: 'Caught one too many today. A hunter should eat well. Grill it slow, with a little salt.', item: 'fish', n: 2 },
  { from: 'Lamplighter Ves', text: 'Every lamp on your road was lit tonight. Walk safe. Here is something warm for the cold part of the night.', item: 'warmmilk', n: 1 },
  { from: 'Sable the Bard', text: 'I wrote a verse about you. It is not finished, because you are not finished. Here is a tart for the road.', item: 'tart', n: 1 },
  { from: 'Herbalist Oona', text: 'The spirit trees were humming your name this morning. I took it as a sign to send you supper.', item: 'stew', n: 1 },
  { from: 'Grandfather Rook', text: 'A good card player never plays hungry. Sit down at the Lantern Table some evening, and bring this.', item: 'cheesetoast', n: 1 },
  { from: 'Foundrywoman Hale', text: 'The engines are humming nicely tonight. I had a little extra coin from the week, so it is yours.', gold: 300 },
  { from: 'Auntie Ragna', text: 'Eat. You look like the wind has had you for a week. There is more where this came from.', item: 'pumpsoup', n: 1 },
  { from: 'Tam Two-Mittens', text: 'I still have not found my mitten. I did find these seeds. Plant them somewhere nice.', item: 'seed_pumpkin', n: 3 },
  { from: 'Young Bram', text: 'I held the hammer today and did not flinch once! I made you a skewer to celebrate. Well, the Master made it.', item: 'skewer', n: 2 },
];
const MAIL_AWAY = { days: 3, coinsPerDay: 3, coinsMax: 15, goldPerDay: 300, goldMax: 2000 };
// holidays: a window of days around each, so a player who misses the day itself still gets the letter (m: month 1-12)
const MAIL_HOLIDAYS = [
  { id: 'halloween', from: [10, 25], to: [11, 1], title: 'A Hollow-Night letter', text: 'The lanterns are carved and the Unseen keep their distance tonight. The town left you pumpkin treats and a little luck for the dark.',
    gifts: { coins: 10, items: { pie: 2, pumpsoup: 2, seed_pumpkin: 5 }, cards: [{ tier: 3 }] } },
  { id: 'christmas', from: [12, 18], to: [12, 31], title: 'A Winter Hearth letter', text: 'Snow on the roofs and every hearth lit. The whole town wishes you a warm winter. Come home and rest a while, hunter.',
    gifts: { gold: 3000, coins: 20, items: { warmmilk: 3, cheesetoast: 2, carrotcake: 2 }, cards: [{ tier: 4 }] } },
  { id: 'newyear', from: [1, 1], to: [1, 7], title: 'A New Year letter', text: 'A new year, and a new road. May it be kind to you. Here is a little something to begin it with.',
    gifts: { gold: 2000, coins: 15, items: { seed_moonflower: 1 } } },
];
function mailHoliday(t) {
  const d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  return MAIL_HOLIDAYS.find(H => md >= H.from[0] * 100 + H.from[1] && md <= H.to[0] * 100 + H.to[1]);
}
function mailCalendar(game, t = Date.now()) {
  const pr = game.profile, day = dayNo(t); if (!pr || pr.mailDay === day) return;
  pr.mailDay = day;
  const H = mailHoliday(t);
  if (H) sendMail(game, { key: `hol-${H.id}-${new Date(t).getFullYear()}`, from: 'Everyone in Hearthvale', title: H.title, text: H.text, gifts: H.gifts });
  const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
  const g = { gold: F.gold || 0, items: F.item ? { [F.item]: F.n || 1 } : {} }; if (sunday) g.coins = 5;
  sendMail(game, { from: F.from, title: `${sunday ? 'Sunday letter' : 'A letter'} from ${F.from}`, text: F.text + (sunday ? ' (It is Sunday, so the town put in a few summon coins too.)' : ''), gifts: g });
}
// after days away (sessionrecap.js welcomeTick marks the return): a letter with gifts that grow with the days, up to a cap
// I9 (2026-11-27): the WELCOME BACK card already greets you (it alone says your next goal and rested EXP), so this letter is
// the town's parcel: no second "Welcome back!" and no "New mail" toast; the card gets one line pointing to the mail instead.
function mailWelcomeBack(game, away) {
  const days = Math.floor(away / 864e5); if (days < MAIL_AWAY.days) return null;
  return sendMail(game, { from: 'Everyone in Hearthvale', title: 'A few things saved for you', text: `${days} days is a long while. The town kept a few things aside for you while you were gone. Take your time getting back into it.`,
    gifts: { coins: Math.min(MAIL_AWAY.coinsMax, days * MAIL_AWAY.coinsPerDay), gold: Math.min(MAIL_AWAY.goldMax, days * MAIL_AWAY.goldPerDay), items: { bread: 2 } } }, true);
}
{
  const wt = welcomeTick;
  welcomeTick = game => {
    const pr = game.profile, fresh = pr && game.welcomeRead !== pr, last = pr && pr.lastPlayed;
    wt(game);
    if (fresh && game.welcomeRead === pr && last && (pr.lv || 1) >= 2) {
      const M = mailWelcomeBack(game, Date.now() - last), C = game.goalCard;
      // I9: the one welcome (the card) points to the parcel; if the card is not up, a quiet toast says it instead
      const line = 'Gifts from the town wait in your mailbox at home';
      if (M && C && C.welcome && Array.isArray(C.lines)) C.lines.push(line);
      else if (M) game.toast(line, '#ffe9a8');
    }
  };
}
// ---- opening a letter (2026-11-26): so a gift feels like a gift. The letter opens on its own card, "Dear <your name>," and
// signed by who sent it; the gifts come out one by one, each with a soft music-box note (cues.js cueNote, CHIMES setting);
// THANK YOU takes them, a few gold motes drift up and the sender answers in a line. CLAIM ALL opens one card for every
// waiting letter, signed by all of them, with THANK EVERYONE. Esc puts the letter back without taking anything.
const LETTER = { x: VW / 2 - 155, y: 46, w: 310, h: 268, step: 300, notes: [523, 587, 659, 784, 880] };
LETTER.btn = { x: VW / 2 - 78, y: LETTER.y + LETTER.h - 34, w: 156, h: 20 };
const LETTER_REPLIES = ['Oh, you are welcome, dear. Come by some time.', 'It was nothing! Eat well, hunter.', 'That is what neighbours are for.',
  'Glad it found you. Stay safe out there.', 'Your thanks made my whole day.', 'Bah, no need. ...But I am glad you liked it.'];
const mailFrom = M => M.from || ((/ from (.+)$/.exec(M.title) || [])[1]) || 'Your friends in Hearthvale';
function letterGifts(list) {
  const g = { gold: 0, coins: 0, souls: 0, items: {}, cards: [], gear: [] };
  for (const M of list) {
    const x = M.gifts || {}; g.gold += x.gold || 0; g.coins += x.coins || 0; g.souls += x.souls || 0;
    for (const [id, n] of Object.entries(x.items || {})) g.items[id] = (g.items[id] || 0) + n;
    g.cards.push(...(x.cards || [])); g.gear.push(...(x.gear || []));
  }
  const out = [];
  if (g.gold) out.push({ k: 'gold', n: g.gold });
  if (g.coins) out.push({ k: 'coins', n: g.coins });
  if (g.souls) out.push({ k: 'souls', n: g.souls });
  for (const [id, n] of Object.entries(g.items)) if (ITEMS[id]) out.push({ k: 'item', id, n });
  for (const c of g.cards) out.push({ k: 'card', c });
  for (const G of g.gear) out.push({ k: 'gear', G });
  return { list: out, line: mailGiftLine({ gifts: g }) };
}
function letterOpen(game, list, all) {
  list.forEach(M => { M.read = true; }); game.save();
  const G = letterGifts(list.filter(M => mailHasGifts(M) && !M.claimed)), got = !G.list.length && list.some(M => mailHasGifts(M) && M.claimed);
  return { list, all: !!all, gifts: got ? letterGifts(list) : G, at: performance.now(), done: !G.list.length, got, thanked: null, chimed: 0, motes: [] };
}
const letterShown = (L, now) => L.done ? L.gifts.list.length : Math.min(L.gifts.list.length, 1 + Math.floor((now - L.at) / LETTER.step));
function letterNote(f, peak = 0.04) {
  if ((typeof SET !== 'undefined' && SET.chimes === false) || typeof cueNote !== 'function' || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) cueNote(A, f, A.ac.currentTime + 0.01, peak);
}
function updateLetter(game, m) {
  const L = m.open, now = performance.now(), n = L.gifts.list.length, k = navInput();
  const onBtn = btnHit(LETTER.btn), tap = onBtn || clicked(LETTER.x, LETTER.y, LETTER.w, LETTER.h);
  if (k.back) { m.open = null; return; }
  // (while the gifts come out, a press shows the rest at once)
  if (!L.done && letterShown(L, now) < n) { if (k.ok || tap) L.at = now - LETTER.step * n; return; }
  if (!(k.ok || onBtn)) return;
  if (L.done || L.thanked) { m.open = null; return; }
  L.list.filter(M => mailHasGifts(M) && !M.claimed).forEach(M => mailClaim(game, M, true));
  L.thanked = { at: now, reply: L.all ? 'Your thanks go out to everyone. The whole town smiles back.' : pick(LETTER_REPLIES) };
  [659, 784, 880].forEach((f, i) => setTimeout(() => letterNote(f, 0.045), i * 180));
  for (let i = 0; i < n; i++) {
    const c = letterCell(L, i);
    for (let j = 0; j < 4; j++) L.motes.push({ x: c.x + (Math.random() - 0.5) * 14, y: c.y - 2, v: 10 + Math.random() * 10, d: Math.random() * 300 });
  }}
// where gift i sits: up to 8 a row, centred
function letterCell(L, i) {
  const n = L.gifts.list.length, per = 8, row = Math.floor(i / per), inRow = Math.min(per, n - row * per), cw = 32;
  return { x: VW / 2 - (inRow - 1) * cw / 2 + (i % per) * cw, y: (L.gy || LETTER.y + 168) + row * 30 };
}
function letterHeart(x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); ctx.fill();
}
function drawLetterGift(G, x, y) {
  if (G.k === 'gold') iconCentered('items', homeIcon(21), x, y, 16);
  else if (G.k === 'coins') coinIcon(x, y, 15);
  else if (G.k === 'souls') mailSoulIcon(x, y, 6);
  else if (G.k === 'item') iconCentered('items', itemIcon(G.id), x, y, 16);
  else { const im = img(CARD_BACK); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x - 6.5, y - 9, 13, 18); }
  const lab = G.k === 'gold' ? `${G.n} G` : G.k === 'souls' ? `${G.n}` : G.k === 'card' ? (G.c.hl ? 'Level' : (RANKS[G.c.tier || 0] || '')) : G.k === 'gear' ? 'Gear' : `×${G.n}`;
  text(lab, x, y + 13, G.k === 'souls' ? '#6affc0' : G.k === 'gold' || G.k === 'coins' ? '#ffd23f' : '#f4ecd8', 7);
}
function drawLetter(game, m, now) {
  const L = m.open, X = LETTER, pr = game.profile, M0 = L.list[0];
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !L.done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(L.all ? 'Your letters' : M0.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = L.all ? `Letters from ${[...new Set(L.list.map(mailFrom))].join(', ')} are waiting for you, each with a little something inside.` : (M0.text || '');
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  if (!L.all) { text(`— ${mailFrom(M0)}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right'); y += 6; }
  // the gifts, coming out one by one (just under the words; L.gy is where their row sits, letterCell)
  const n = L.gifts.list.length, shown = letterShown(L, now), rowsN = Math.ceil(n / 8);
  L.gy = y + 34;
  if (n) {
    text(L.got ? 'Received with thanks' : L.all ? 'Inside the letters' : 'Inside the letter', VW / 2, y + 14, '#bcae94', 7);
    if (shown >= n) mailWrap(L.gifts.line, 7, X.w - 40, 2).forEach((ln, i) => text(ln, VW / 2, L.gy + rowsN * 30 - 2 + i * 10, '#cfc4a8', 7));
    while (!L.done && L.chimed < shown) { letterNote(X.notes[Math.min(L.chimed, X.notes.length - 1)], 0.035); L.chimed++; }
    for (let i = 0; i < shown; i++) {
      const c = letterCell(L, i), age = L.done ? 1 : Math.min(1, (now - L.at - i * X.step) / 240), s = 0.7 + 0.3 * age;
      ctx.save(); ctx.globalAlpha = (L.got ? 0.6 : 1) * Math.max(0.2, age);
      ctx.translate(c.x, c.y); ctx.scale(s, s); ctx.translate(-c.x, -c.y); drawLetterGift(L.gifts.list[i], c.x, c.y - 2 * (1 - age)); ctx.restore();
    }
  } else text('No gifts in this one, only kind words.', VW / 2, y + 16, '#bcae94', 7);
  // the thank-you: gold motes drift up, and the sender answers
  if (L.thanked) {
    const t = now - L.thanked.at;
    for (const p of L.motes) {
      const a = (t - p.d) / 1100; if (a <= 0 || a >= 1) continue;
      ctx.fillStyle = `rgba(255,226,150,${(1 - a) * 0.85})`; ctx.beginPath(); ctx.arc(p.x, p.y - a * p.v * 1.6, 1.1 + (1 - a) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    const a = Math.min(1, t / 400), ry = X.y + X.h - 50;
    const rl = mailWrap(L.all ? L.thanked.reply : `${mailFrom(M0)}: "${L.thanked.reply}"`, 7, X.w - 50, 1)[0], rw = textW(rl, 7);
    ctx.save(); ctx.globalAlpha = a;
    letterHeart(VW / 2 - rw / 2 - 2, ry - 0.5, 3.4 * (0.8 + 0.2 * a), '#ff9db4');
    text(rl, VW / 2 + 5, ry, '#ffe9a8', 7);
    ctx.restore();
  }
  const B = X.btn, ready = L.done || shown >= n, thank = ready && !L.thanked && !L.done;
  const label = L.done || L.thanked ? 'CLOSE (Enter)' : !ready ? '...' : L.all ? 'THANK EVERYONE (Enter)' : 'THANK YOU (Enter)';
  const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
  ctx.strokeStyle = thank ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
  if (thank) letterHeart(VW / 2 - textW(label, 7) / 2 - 4, B.y + B.h / 2, 3, '#ff9db4');
  text(label, VW / 2 + (thank ? 5 : 0), B.y + B.h / 2 + 0.4, '#ffe9a8', 7);
  text(L.done || L.thanked ? 'Esc: close' : 'Esc: put it back for later', VW / 2, X.y + X.h - 7, '#9a917c', 7);
}
// a Soul, as the summon machine's counter shows them: a small green flame-drop with a soft glow
function mailSoulIcon(x, y, r) {
  ctx.save(); ctx.shadowColor = '#3affb0'; ctx.shadowBlur = 5 * RES;
  const g = ctx.createRadialGradient(x, y + r * 0.3, 0, x, y + r * 0.3, r * 1.2); g.addColorStop(0, '#eafff4'); g.addColorStop(0.45, '#6affc0'); g.addColorStop(1, '#1a8a5a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r * 1.3);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 0.2, x + r, y + r * 0.4, x, y + r); ctx.bezierCurveTo(x - r, y + r * 0.4, x - r * 0.9, y - r * 0.2, x, y - r * 1.3); ctx.fill();
  ctx.restore();
}

// CLICK OUTSIDE TO CLOSE (2026-11-27, the user: "clicking outside the frame closes the mail menu", then BUILD IT): a click
// outside the Mailbox's frame closes it, as Esc does; with a letter open, a click outside the letter does what Esc does there
// (before thanking it is put back with its gifts still in it, so nothing is claimed by accident)
{
  const base = updateMail;
  updateMail = (game, m) => {
    if (mouse.click) { const F = m.open ? LETTER : PM; if (!clicked(F.x, F.y, F.w, F.h)) { mouse.click = false; pressed.add('Escape'); } }
    return base(game, m);
  };
}

;
// ==== js/thankyoukind.js ====
'use strict';
// THE KIND CARD (2026-11-26, the user: "do all 4"): the Thank You card (thankyou.js) keeps its silly, strong spell, and becomes the
// card that looks after you:
//   GRATITUDE      every letter you say THANK YOU to (mail.js) gives the card TYK.grat growth, like kills do, wherever the card is.
//   FAN MAIL       from level TYK.fanLv the little slime writes to you itself, once a real day (mail.js mailCalendar), badly spelled,
//                  with a gift that grows with its level.
//   NOT YET!       with the card in your deck or spells, a blow that would knock you out leaves you on your feet at TYK.saveHp of
//                  your HP instead: the slime bows in the way, hearts float up. Once every TYK.saveCd of real time; never in the
//                  arena or a duel. pr.tySaveAt = when it last saved you.
//   THANKS, FRIEND THANK YOU! also heals a co-op friend near you (the same share it heals you) and thanks them in words over their head.
const TYK = { grat: 10, fanLv: 8, saveHp: 0.15, saveCd: 10 * 60000, saveInv: 2000, friendR: 160 };
const tyCard = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.hl && hsTheme(c) === 'thanks');
const tyLive = pr => { const c = (pr.cards || []).find(c2 => c2 && c2.hl && hsTheme(c2) === 'thanks'); return c && [...(pr.deck || []), ...(pr.spells || [])].includes(c.uid) ? c : null; };

// ---- GRATITUDE: thanking a letter grows the card
function tyGratitude(game, n) {
  const pr = game.profile, c = pr && tyCard(pr); if (!c || !(n > 0)) return 0;
  const H = c.hl, add = TYK.grat * n; H.lv = H.lv || 1; H.k = (H.k || 0) + add;
  while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, game.world, c); }
  game.save(); return add;
}
{
  const ul = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, was = L && L.thanked;
    ul(game, m);
    if (L && !was && L.thanked) {
      L.grat = tyGratitude(game, L.list.filter(mailHasGifts).length);
      if (!L.all && L.list[0].from === 'the little slime') L.thanked.reply = pick(TY_SLIME_REPLY);
    }
  };
  const dl = drawLetter;
  drawLetter = (game, m, now) => {
    dl(game, m, now);
    const L = m.open; if (!L || !L.grat || !L.thanked) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, (now - L.thanked.at - 500) / 400); if (ctx.globalAlpha > 0) text(`Your Thank You card grew a little (+${L.grat})`, VW / 2, LETTER.y + LETTER.h - 40, '#ffb8e0', 7); ctx.restore();
  };
}

// ---- FAN MAIL: once a day from level 8, the slime's own letter
const TY_FAN = [
  'dear frend. i lernd to rite!! thank yu for being my frend. here is a presant. i did not eat it. (much)',
  'hi its me the slime. i bowd to a tree today by mistake. it did not bow bak. yu are better than a tree. love, slime',
  'dear hunter, i am rly proud of yu. i saved yu a snak. it is a bit squishy becaus i am a slime. sorry',
  'THANK YU!!! (i dont know for what. just in genral.) see yu tomorow!!',
  'i coundted all yur kills today. i lost count at 7. thats a lot. here is a gift for the rest of them',
];
const TY_SLIME_REPLY = ['*happy wobble*', 'yu said thank yu to ME?? *wobbles a lot*', '*bows so low it falls over*', 'no thank YU!!'];
const TY_FAN_FOOD =['tart', 'warmmilk', 'carrotcake', 'compote', 'cheesetoast', 'pumpsoup'];
function tyFanMail(game, t) {
  const pr = game.profile, c = pr && tyCard(pr), L = c ? c.hl.lv || 1 : 0; if (L < TYK.fanLv) return null;
  const day = dayNo(t), food = TY_FAN_FOOD[((day % TY_FAN_FOOD.length) + TY_FAN_FOOD.length) % TY_FAN_FOOD.length];
  return sendMail(game, { from: 'the little slime', title: 'Fan mail from the little slime', text: TY_FAN[((day % TY_FAN.length) + TY_FAN.length) % TY_FAN.length],
    gifts: { gold: 100 * L, coins: Math.min(10, Math.floor(L / 4)), items: { [food]: 1 + Math.floor(L / 10) } } });
}
{
  const mc = mailCalendar;
  mailCalendar = (game, t = Date.now()) => { const pr = game.profile, fresh = pr && pr.mailDay !== dayNo(t); mc(game, t); if (fresh) tyFanMail(game, t); };
}

// ---- NOT YET!: the slime catches a knock-out blow
function tySave(world, a) {
  const game = window.GAME, pr = game && game.profile;
  if (!pr || a !== world.player || a.coop2 || a.netGid || world.arena || a.duelLive || !tyLive(pr)) return false;
  if (pr.tySaveAt && Date.now() - pr.tySaveAt < TYK.saveCd) return false;
  pr.tySaveAt = Date.now();
  a.dying = false; a.dead = false; a.hp = Math.max(1, Math.round(a.maxHp * TYK.saveHp)); a.z = 0; a.vz = 0; a.vx = a.vy = 0;
  a.state = 'down'; a.downT = 700; setAnim(a, 'down', true); a.invuln = Math.max(a.invuln || 0, TYK.saveInv);
  const fx = (k, x, y, s, d) => { const f = typeof vfxAt === 'function' && vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  fx('xf_heart', a.x, a.y - 36, 0.9, 0); fx('xf_heart', a.x - 14, a.y - 26, 0.6, 160); fx('xf_heart', a.x + 14, a.y - 26, 0.6, 300);
  world.rings.push({ x: a.x, y: a.y, r: 34, t: 0, col: '#ffb8e0' });
  floatText(world, a.x, a.y - 52, 'not yet!', '#ffb8e0', 9);
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 880].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.045)); }
  game.toast('The little slime bowed in the way: back on your feet! (again in 10 minutes)', '#ffb8e0');
  game.save(); return true;
}
{
  const k0 = kill;
  kill = (world, a) => { if (a && a.kind === 'player' && tySave(world, a)) return; return k0(world, a); };
}

// ---- THANKS, FRIEND: the spell heals a co-op friend near you too
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const r = base(world, a, sp, link, boost);
    if (sp && sp.sx === 'thanks' && a && a.kind === 'player') {
      const foes = new Set(enemiesOf(world, a)), share = TY.heal + (sp.hlv || 1) * 0.005;
      for (const o of world.actors) {
        if (o === a || o.kind !== 'player' || o.dead || o.dying || foes.has(o) || dist(o, a) > TYK.friendR) continue;
        world.timers.push({ t: 350, fn: () => { if (!o.dead) { heal(world, o, Math.round(o.maxHp * share)); floatText(world, o.x, o.y - 44, 'thank you, friend!', '#ffb8e0', 8); const f = vfxAt('xf_heart', o.x, o.y - 30, 0.7, {}); if (f) world.fx.push(f); } } });
      }
    }
    return r;
  };
}

;
// ==== js/soulawaken.js ====
'use strict';
// SOUL AWAKENING (2026-11-26, end game with Souls, step 1; the user: "Yes, start step 1"). Souls (bigsummon.js: melted spare
// cards) now have a lasting use: AWAKEN any card, even SSS+, up to five stars. Each star makes that card AW.per stronger: its
// spell's power and every passive it carries. ★5 gives the card a soft glow. The cost grows with the star and the rank:
// AW.cost(tier, star) Souls, so every card you hunt keeps feeding your favourites.
// c.aw = stars (0-5). Not for level cards (they grow by kills, hollowsoul.js) or fusions (they carry their parts).
// The card screen (inventory.js card popup) gets AWAKEN beside Details and Fuse (or press A): the first press says the star and
// the price, a second press within 4 s awakens. An awakened copy stands apart in your cards (its own stack) and is never a spare
// to melt.
const AW = { max: 5, per: 0.08, col: '#6affc0', gold: '#ffe08a', ask: 4000, cost: (t, n) => Math.round((50 + 25 * (t || 0)) * n * n) };
const awOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const awMul = c => 1 + AW.per * ((c && c.aw) || 0);

// ---- the numbers: a stronger spell and stronger passives
{
  const base = cardPassives;
  cardPassives = c => { const P = base(c); return c && c.aw && !c.fusion ? P.map(p => ({ ...p, mul: (p.mul || 1) * awMul(c) })) : P; };
  const bs = cardSpell;
  cardSpell = c => { const s = bs(c); if (s && c && c.aw && s.power) s.power = Math.max(1, Math.round(s.power * awMul(c))); return s; };
}
// an awakened copy is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.aw); }

// ---- the stars on the card: a little row of them along the bottom; ★5 adds a soft, still glow round the card
function awStars(c, x, y, w, h) {
  const n = c.aw || 0; if (!n) return;
  const s = Math.max(2.4, Math.min(5, w / 22)), gap = s * 2.3, cx = x + w / 2, cy = y + h - s * 2.2, rw = gap * n + s;
  if (n >= AW.max) { ctx.save(); ctx.shadowColor = 'rgba(255,232,150,0.9)'; ctx.shadowBlur = 7 * RES; ctx.strokeStyle = 'rgba(255,232,150,0.75)'; ctx.lineWidth = 1.2; rrect(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, Math.max(2, w / 24)); ctx.stroke(); ctx.restore(); }
  // (a small card's bottom holds its numbers: there a "★n" badge sits in the top-left corner instead)
  if (w < 70) { const col = n >= AW.max ? AW.gold : AW.col, bw = textW(String(n), 7) + 13; ctx.fillStyle = 'rgba(10,6,16,0.85)'; rrect(ctx, x + 1.5, y + 1.5, bw, 10, 4); ctx.fill(); awStar(x + 7, y + 6.5, 3.2, col); text(String(n), x + 11.5, y + 7, col, 7, 'left'); return; }
  ctx.fillStyle = 'rgba(10,6,16,0.78)'; rrect(ctx, cx - rw / 2, cy - s * 1.15, rw, s * 2.3, s * 1.1); ctx.fill();
  for (let i = 0; i < n; i++) awStar(cx - (n - 1) * gap / 2 + i * gap, cy, s, n >= AW.max ? AW.gold : AW.col);
}
function awStar(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
{
  const df = drawCardFront;
  drawCardFront = (c, x0, y0, w0, h0, now, opt = {}) => { df(c, x0, y0, w0, h0, now, opt); if (c && c.aw && w0 >= 70 && !opt.small) awStars(c, x0, y0, w0, h0); };
  // (small cards go through drawTFCard, also called on its own by the card grid and the deck)
  const tf = drawTFCard;
  drawTFCard = (c, x, y, w, h, now, opt = {}) => { tf(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
  const dt = drawCardTile;
  drawCardTile = (c, x, y, w, h, now, opt = {}) => { dt(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
}

// ---- the card screen: AWAKEN beside Details and Fuse
function awButton(pr, c, m) {
  const n = (c.aw || 0) + 1, armed = m.awAsk && m.awAsk.uid === c.uid && performance.now() - m.awAsk.at < AW.ask;
  return { label: (c.aw || 0) >= AW.max ? '★5 MAX' : armed ? `${AW.cost(c.tier, n)}✦?` : 'Awaken', act: 'awaken', col: AW.col, primary: armed, hint: 'A' };
}
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!awOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'); if (!d || !f) return B;
    const W = f.x + f.w - d.x, w3 = (W - 8) / 3;
    d.w = w3; f.x = d.x + w3 + 4; f.w = w3;
    B.push({ ...awButton(pr, c, m), x: f.x + w3 + 4, y: d.y, w: w3, h: d.h });
    return B;
  };
}
function awAwaken(game, m, c) {
  const pr = game.profile, n = (c.aw || 0) + 1, cost = AW.cost(c.tier, n), now = performance.now();
  if ((c.aw || 0) >= AW.max) { game.toast(`${cardName(c)} is fully awakened (★5)`, AW.gold); return; }
  // J3: rank A and up (with the Souls in hand) asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if ((pr.souls || 0) >= cost && typeof zAskRare === 'function' && zAskRare(c) && !(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = null;
    zAsk({ title: 'AWAKEN THIS CARD?', name: `${cardName(c)} to ★${n}`, nameCol: AW.gold, lines: [`It costs ${cost} Souls (you have ${pr.souls || 0}).`, 'Souls spent on it do not come back.'], yes: 'AWAKEN', no: 'NOT NOW', col: AW.col,
      onYes: () => { m.awAsk = { uid: c.uid, at: performance.now() }; awAwaken(game, m, c); } });
    return;
  }
  if (!(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = { uid: c.uid, at: now };
    game.toast((pr.souls || 0) >= cost ? `Awaken ${cardName(c)} to ★${n} for ${cost} Souls (you have ${pr.souls || 0})? Press again` : `★${n} costs ${cost} Souls (you have ${pr.souls || 0}): melt spares at the summon machine`, (pr.souls || 0) >= cost ? AW.col : '#ff8a8a');
    return;
  }
  m.awAsk = null;
  if ((pr.souls || 0) < cost) { game.toast(`★${n} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  pr.souls -= cost; c.aw = n;
  if (game.refreshPlayer) game.refreshPlayer();
  m.open = cardStacks(pr).findIndex(st => st.cards.includes(c)); m.awFx = now;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) (n >= AW.max ? [523, 659, 784, 880] : [659, 784]).forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.045)); }
  game.toast(n >= AW.max ? `${cardName(c)} is fully awakened: ★5, +${Math.round(AW.per * n * 100)}% power` : `${cardName(c)} awakened to ★${n}: +${Math.round(AW.per * n * 100)}% power`, n >= AW.max ? AW.gold : AW.col);
  game.save();
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (awOk(c) && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'awaken');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyA'))) { awAwaken(game, m, c); return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!awOk(c)) return;
    if (!m.details) { const n = c.aw || 0; text(n >= AW.max ? '★★★★★ fully awakened' : `★${n}/${AW.max} · next star ${AW.cost(c.tier, n + 1)} Souls`, POP.bx + POP.bw / 2, POP.y + 40, n ? AW.gold : '#9fd8c0', 7); }
    const t = m.awFx ? now - m.awFx : 1e9; if (t > 1000) return;
    const k = t / 1000, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = (c.aw || 0) >= AW.max ? AW.gold : AW.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 20 + k * 70, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + k; awStar(cx + Math.cos(a) * (14 + k * 60), cy + Math.sin(a) * (14 + k * 60) - k * 10, 2.4, AW.gold); }
    ctx.restore();
  };
}

;
// ==== js/soulengrave.js ====
'use strict';
// SOUL ENGRAVING (2026-11-26, end game with Souls, step 2; the user: "Yes, step 2"). A good passive stuck on a weak card can move
// to your favourite. On the card screen, ENGRAVE… opens the engraving page for that card:
//   DRAW OUT   uses up one spare copy of the card (not in your deck, on a key, in a loadout, locked or the fusion) and keeps its
//              passive, at that copy's rank, as an ENGRAVING on your shelf (pr.engr, up to ENG.shelf). It is free: the card is the price.
//   SET        puts an engraving from the shelf into this card's ENGRAVING SLOT, for ENG.cost(rank) Souls. The card then carries
//              it as an extra passive (awakening stars make it stronger too). One slot per card: setting a new one puts the old
//              one back on the shelf.
//   TAKE OFF   puts this card's engraving back on the shelf, free.
// Every action asks twice (the first press says what will happen); J3 (2026-11-27): for a card of rank A and up it asks once
// in the confirm panel instead (confirmask.js zAsk: the card's name and what will happen). c.eng = { id, tier, trait }; pr.engr = [{ id, tier, trait, uid }].
// Not for level cards or fusions. An engraved card stands apart in your cards and is never a spare to melt.
const ENG = { shelf: 20, col: '#c8a0ff', ask: 4000, rows: 5, cost: t => 100 + 60 * (t || 0) };
const engOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const engShelf = pr => (pr.engr = Array.isArray(pr.engr) ? pr.engr : []);
const engName = E => `${E.trait || PASSIVES[E.id].name} · ${RANKS[E.tier] || ''}`;
const engFull = E => `${PASSIVES[E.id].name}: ${PASSIVES[E.id].fmt(passiveValue(E.id, E.tier))}`;

// ---- the numbers: the engraving is one more passive on the card
{
  const base = cardPassives;
  cardPassives = c => {
    const P = base(c); if (!c || !c.eng || c.fusion || !PASSIVES[c.eng.id]) return P;
    return P.concat([{ id: c.eng.id, tier: c.eng.tier, mul: typeof awMul === 'function' ? awMul(c) : 1, trait: `Engraved ${c.eng.trait || PASSIVES[c.eng.id].name}` }]);
  };
}
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.eng); }

// ---- the card screen: the CARD rows become Details | Fuse and Awaken | Engrave (the panel grows a row to fit)
POP.ph += 22;
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!engOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'), a = B.find(b => b.act === 'awaken'); if (!d || !f) return B;
    const W = (a || f).x + (a || f).w - d.x, hw = (W - 4) / 2, y0 = d.y;
    for (const b of B) if (b.y > y0 + 1) b.y += 22;
    d.w = hw; f.x = d.x + hw + 4; f.w = hw;
    const row2 = y0 + 22;
    if (a) { a.x = d.x; a.y = row2; a.w = hw; }
    B.push({ label: c.eng ? 'Engraved…' : 'Engrave…', act: 'engrave', col: ENG.col, x: a ? d.x + hw + 4 : d.x, y: row2, w: a ? hw : W, h: d.h, hint: 'V' });
    return B;
  };
}

// ---- the engraving page (in place of the action panel)
function engSource(pr, st) {
  const kept = soulKeptUids(pr);
  return st.cards.find(x => !inUse(pr, x) && !kept.has(x.uid) && !x.eng);
}
function engRows(pr, c, st) {
  const sp = SPECIES[c.sp], src = engSource(pr, st), sig = sp.sigs ? sp.sigs[0] : [sp.sig, sp.trait];
  return [
    { k: 'slot', E: c.eng || null },
    { k: 'draw', E: { id: sig[0], tier: (src || c).tier, trait: sig[1] }, src },
    ...engShelf(pr).map((E, i) => ({ k: 'set', E, i })),
  ];
}
function engAct(game, m, c, st, R) {
  const pr = game.profile, now = performance.now(), sure = m.engr.ask && m.engr.ask.row === m.engr.cur && now - m.engr.ask.at < ENG.ask;
  const ask = (msg, col) => { m.engr.ask = { row: m.engr.cur, at: now }; game.toast(msg, col || ENG.col); };
  const done = () => { m.engr.ask = null; if (game.refreshPlayer) game.refreshPlayer(); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  // J3: for a card of rank A and up (the one the action changes or uses up) the confirm panel asks once; below A, press twice
  const rare = x => typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(x);
  const panel = (x, title, lines, yes, go, col) => { m.engr.ask = null; zAsk({ title, name: `${cardName(x)} (rank ${RANKS[x.tier]})`, nameCol: RANK_COL[x.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[x.tier], lines, yes, no: 'NOT NOW', col: col || ENG.col, onYes: go }); };
  if (R.k === 'slot') {
    if (!R.E) { game.toast('The slot is empty: choose an engraving from your shelf below', '#c9c1a8'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf})`, '#ff8a8a'); return; }
    const go = () => { engShelf(pr).push({ ...R.E, uid: uid() }); delete c.eng; chime([784, 659]); game.toast(`${engName(R.E)} is back on your shelf`, ENG.col); done(); };
    if (rare(c)) return panel(c, 'TAKE OFF THE ENGRAVING?', [`${engName(R.E)} goes back on your shelf.`, 'The card keeps no extra passive until you set one.'], 'TAKE OFF', go);
    if (!sure) return ask(`Take ${engName(R.E)} off ${cardName(c)} and put it back on the shelf? Press again`);
    go(); return;
  }
  if (R.k === 'draw') {
    if (!R.src) { game.toast('No spare copy to draw from: every copy is in your deck, on a key, in a loadout, locked or engraved', '#ff8a8a'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf}): set or let go of one first`, '#ff8a8a'); return; }
    const go = () => {
      pr.cards = pr.cards.filter(x => x !== R.src); pr.deck = pr.deck.filter(u => u !== R.src.uid);
      engShelf(pr).push({ id: R.E.id, tier: R.E.tier, trait: R.E.trait, uid: uid() });
      m.engr.fx = now; chime([523, 659, 784]); game.toast(`${engName(R.E)} is now an engraving on your shelf`, ENG.col);
      if (!pr.cards.includes(c)) { m.open = null; m.engr = null; game.save(); return; }
      done();
    };
    if (rare(R.src)) return panel(R.src, 'DRAW OUT ITS PASSIVE?', [`A spare copy${R.src.aw ? ` (★${R.src.aw})` : ''} becomes ${engName(R.E)} on your shelf.`, 'That copy is used up and does not come back.'], 'DRAW OUT', go, '#ffb88a');
    if (!sure) return ask(`Draw out ${engName(R.E)} from a spare ${cardName(c)}${R.src.aw ? ` (★${R.src.aw})` : ''}? That copy is used up. Press again`, '#ffb88a');
    go(); return;
  }
  const cost = ENG.cost(R.E.tier);
  if ((pr.souls || 0) < cost) { game.toast(`Setting ${engName(R.E)} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  const go = () => {
    pr.souls -= cost; engShelf(pr).splice(R.i, 1);
    if (c.eng) engShelf(pr).push({ ...c.eng, uid: uid() });
    c.eng = { id: R.E.id, tier: R.E.tier, trait: R.E.trait };
    m.engr.cur = 0; m.engr.fx = now; chime([659, 784, 880]); game.toast(`${cardName(c)} now carries ${engName(R.E)}`, ENG.col); done();
  };
  if (rare(c)) return panel(c, 'SET THIS ENGRAVING?', [`${engName(R.E)} goes into its slot for ${cost} Souls (you have ${pr.souls || 0}).`, c.eng ? `${engName(c.eng)} goes back on your shelf. Souls spent do not come back.` : 'Souls spent on it do not come back.'], 'SET', go);
  if (!sure) return ask(`Set ${engName(R.E)} into ${cardName(c)} for ${cost} Souls${c.eng ? ` (${engName(c.eng)} goes back on the shelf)` : ''}? Press again`);
  go();
}
const ENGP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const engRowY = i => { const P = ENGP(); return i === 0 ? P.y + 40 : i === 1 ? P.y + 76 : P.y + 120 + (i - 2) * 17; };
function updateEngrave(game, m, c, st) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, k = navInput(), P = ENGP();
  if (k.back || hit('KeyV')) { m.engr = null; return; }
  if (k.u) E.cur = Math.max(0, E.cur - 1); if (k.d) E.cur = Math.min(rows.length - 1, E.cur + 1);
  E.cur = clamp(E.cur, 0, rows.length - 1); E.scroll = clamp(E.scroll || 0, Math.max(0, E.cur - 2 - ENG.rows + 1), Math.max(0, E.cur - 2));
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) {
    const vis = i < 2 || (i - 2 >= E.scroll && i - 2 < E.scroll + ENG.rows); if (!vis) continue;
    const y = engRowY(i < 2 ? i : 2 + (i - 2 - E.scroll));
    if (clicked(P.x + 8, y - 7, P.w - 16, 15)) { if (E.cur === i) ok = true; E.cur = i; }
  }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.engr = null; return; }
  if (ok) engAct(game, m, c, st, rows[E.cur]);
}
function drawEngrave(game, m, c, st, now) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, P = ENGP();
  popupPanel(P.x, P.y, P.w, P.h, ENG.col, now);
  text('SOUL ENGRAVING', P.x + P.w / 2, P.y + 15, '#e8d8ff', 8);
  const head = (s, y) => text(s, P.x + 12, y, '#9aa4b8', 7, 'left');
  const row = (i, y, left, right, col, rcol) => {
    const sel = E.cur === i;
    ctx.fillStyle = sel ? 'rgba(200,160,255,0.22)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = ENG.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    text(left, P.x + 12, y + 0.4, col || '#f0e8d4', 7, 'left'); if (right) text(right, P.x + P.w - 12, y + 0.4, rcol || ENG.col, 7, 'right');
  };
  head('This card\'s engraving slot', P.y + 30);
  const S = rows[0].E; row(0, engRowY(0), S ? engName(S) : '(empty)', S ? 'TAKE OFF' : '', S ? '#f0e8d4' : '#8a8270');
  head('Draw out its passive', P.y + 66);
  const D = rows[1]; row(1, engRowY(1), engName(D.E), D.src ? 'DRAW OUT' : 'NO SPARE', D.src ? '#f0e8d4' : '#8a8270', D.src ? '#ffb88a' : '#8a8270');
  text(D.src ? 'uses up one spare copy' : 'every copy is in use', P.x + 12, P.y + 88, '#bcae94', 7, 'left');
  head(`Your shelf (${engShelf(pr).length}/${ENG.shelf}) · set for Souls`, P.y + 106);
  const shelf = rows.slice(2);
  if (!shelf.length) text('Draw out a passive to start', P.x + P.w / 2, engRowY(2), '#8a8270', 7);
  shelf.slice(E.scroll || 0, (E.scroll || 0) + ENG.rows).forEach((R, j) => { const i = 2 + (E.scroll || 0) + j; row(i, engRowY(2 + j), engName(R.E), `${ENG.cost(R.E.tier)}✦`, '#f0e8d4', (pr.souls || 0) >= ENG.cost(R.E.tier) ? '#6affc0' : '#ff8a8a'); });
  const cur = rows[E.cur]; if (cur && cur.E) text(engFull(cur.E), P.x + P.w / 2, P.y + P.h - 24, '#e8be64', 7);
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = E.fx ? now - E.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = ENG.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c = st && st.c;
    if (m.engr && engOk(c)) { if (hit('Escape')) { m.engr = null; return; } updateEngrave(game, m, c, st); return; }
    m.engr = null;
    if (engOk(c) && !m.details) {
      const b = cardPopupButtons(pr, c, m).find(x => x.act === 'engrave');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyV'))) { m.engr = { cur: c.eng ? 0 : 1, scroll: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    if (!m.engr || !engOk(c)) return dp(game, m, c, now);
    const st = cardStacks(game.profile)[m.open]; if (!st) return dp(game, m, c, now);
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true });
    drawEngrave(game, m, c, st, now);
  };
}

;
// ==== js/echohall.js ====
'use strict';
// THE HALL OF ECHOES (2026-11-26, end game with Souls, step 3; the user: "Yes, step 3"). A row on the Raid Herald's board. Pay
// ECHO.cost Souls and the raid bosses you have beaten come back as ECHOES, pale and a little weaker (ECHO.hp of a raid's health),
// one after another in the raid arena: a short breather between them (ECHO.breath, healing ECHO.heal of your HP), your health
// carried over. Choose how many (2 to ECHO.max, no more than you have beaten) and any of the weekly challenge's TWISTS
// (weeklyraid.js WR.twists): each twist on raises every reward by ECHO.twistK. Every echo felled pays Souls and a Raid Mark at
// once; felling them all pays a bonus. Falling ends the run and keeps what it already paid (no card or gear drops: echoes leave
// only their pay). pr.echo = { n, tw: [ids], runs, best: { score, n, tw, ms } }, score = echoes felled x reward multiplier.
const ECHO = { col: '#9fe8ff', cost: 300, max: 8, hp: 0.6, breath: 3500, heal: 0.3, twistK: 0.25, souls: 150, bonus: 100, marks: 1, alpha: 0.82 };
const echoOf = pr => { const E = pr.echo = pr.echo || {}; E.n = E.n || 3; E.tw = E.tw || []; E.runs = E.runs || 0; return E; };
// GUARDIANS AND UMBRA AS ECHOES (2026-11-27, the user: "next"): besides the raid bosses, each zone's Guardian you have
// felled (pr.cleared[z]) and Umbra, your Shadow, once the story is won (storyState(pr).shadowWon), leave echoes too. Each
// echo is an entry shaped like a raid (name, col, sp, hp, atk, scale) with a kind: 'raid' (R: its raid), 'guardian' (zi: its
// zone, its own Guardian kit) or 'umbra' (your Shadow, shadowself.js, fighting as a hero does).
function echoGuardian(z) {
  const mobs = ZONES[z].mobs.filter(id => D.monsters[id]), sp = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  return { id: '_g' + z, kind: 'guardian', zi: z, name: `Guardian of ${ZONE_FIELD[z]}`, col: '#ffd24a', sp, scale: 1.8, hp: 40, atk: 0.08 };
}
const echoBeaten = pr => [
  ...RAIDS.filter(R => ((raidState(pr)[R.id] || {}).clears || 0) > 0).map(R => ({ ...R, kind: 'raid', R })),
  ...[0, 1, 2, 3].filter(z => (pr.cleared || {})[z] && ZONES[z]).map(echoGuardian),
  // (K2, 2026-11-27: the desert's Sun Warden, desertguard.js, once beaten)
  ...(typeof sdgEcho === 'function' ? sdgEcho(pr) : []),
  ...(typeof storyState === 'function' && typeof spawnShadow === 'function' && storyState(pr).shadowWon ? [{ id: '_umbra', kind: 'umbra', name: 'Umbra, your Shadow', col: SHADOW.col }] : []),
];
const echoMul = tw => 1 + ECHO.twistK * tw.length;
// A8 (2026-11-27): a run is always 2 to ECHO.max echoes, as the guide says (one echo was possible); the Hall opens after two
ECHO.min = 2;
const echoCount = (E, beaten) => Math.max(ECHO.min, Math.min(E.n, beaten, ECHO.max));
const echoWait = beaten => beaten ? 'One echo waits here. The Hall opens after two: fell one more raid boss or Guardian' : 'Fell a raid boss or a Guardian and its echo waits here. The Hall opens after two';
// A8: a fair shuffle (Fisher-Yates); a sort with a random compare favoured some orders
function echoShuffle(L) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }

// ---- the Herald's board: a row for the Hall (after the weekly challenge and the shop)
{
  const base = raidRows;
  raidRows = game => {
    const rows = base(game), pr = game.profile, E = echoOf(pr), b = echoBeaten(pr).length, n = b >= ECHO.min;
    // A8: open from two beaten foes
    const row = { name: `HALL OF ECHOES · ${pr.souls || 0} Souls`, col: ECHO.col, right: n ? 'OPEN' : '🔒', rightCol: n ? ECHO.col : '#9a90a8',
      sub: n ? `face the echoes of the bosses you have beaten, one after another${E.best ? ` · best ${E.best.n} echoes ×${echoMul(E.best.tw).toFixed(2)}` : ''}` : echoWait(b),
      R: { id: '_echo', lv: 1, hall: true, name: 'Hall of Echoes' } };
    const i = rows.findIndex(r => r.R && r.R.shop); rows.splice(i >= 0 ? i + 1 : 0, 0, row); return rows;
  };
  const er = enterRaid;
  enterRaid = (game, R) => {
    if (R && R.hall) { const b = echoBeaten(game.profile).length; if (b < ECHO.min) { game.toast(echoWait(b), '#ffe9a8'); game.openMenu(raidMenu()); return; } game.openMenu(echoMenu()); return; }
    return er(game, R);
  };
}

// ---- the Hall's page: begin, how many, and the twists
function echoMenu() { return { type: 'echo', cur: 0, scroll: 0 }; }
function echoRows(game) {
  const pr = game.profile, E = echoOf(pr), beaten = echoBeaten(pr).length, n = echoCount(E, beaten), mul = echoMul(E.tw);
  const each = Math.round(ECHO.souls * mul), all = Math.round(ECHO.bonus * n * mul);
  return [
    { k: 'go', name: `BEGIN · ${n} echo${n > 1 ? 'es' : ''}`, sub: `${ECHO.cost} Souls to enter · ${each} Souls and ${echoMarks(E.tw)} Raid Mark${echoMarks(E.tw) > 1 ? 's' : ''} for each echo · all ${n}: +${all} Souls, +${n} Marks`, right: `${ECHO.cost}✦`, rightCol: (pr.souls || 0) >= ECHO.cost ? '#6affc0' : '#ff8a8a', col: ECHO.col },
    { k: 'n', name: `How many: ◀ ${n} ▶`, sub: `${beaten} echo${beaten > 1 ? 'es' : ''} wait: raid bosses, Guardians, your Shadow (${ECHO.min} to ${Math.max(ECHO.min, Math.min(ECHO.max, beaten))})`, right: '← →', rightCol: '#c9c1a8' },
    ...WR.twists.map(T => { const on = E.tw.includes(T.id); return { k: 'tw', T, name: `${on ? '✔ ' : ''}Twist: ${T.name}`, sub: `${T.d} · +${Math.round(ECHO.twistK * 100)}% rewards`, right: on ? 'ON' : 'OFF', rightCol: on ? '#ffd23f' : '#7a7080', col: on ? '#ffe9a8' : '#cfc4a8' }; }),
  ];
}
const echoMarks = tw => ECHO.marks + (tw.length >= 2 ? 1 : 0) + (tw.length >= 4 ? 1 : 0);
function updateEchoHall(game, m) {
  const pr = game.profile, E = echoOf(pr), rows = echoRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur], beaten = echoBeaten(pr).length;
  // I3 (batch 5, 2026-11-27): opened at the Hall's statue in Hearthvale (m.shrine), Esc just closes; from the Herald, back to the board
  if (nav.back) { game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  // A8: fewer than two echoes: the page waits
  if (beaten < ECHO.min) { game.toast(echoWait(beaten), '#ffe9a8'); game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  const top = Math.min(ECHO.max, beaten);
  if (r && r.k === 'n') { if (hit('ArrowLeft', 'KeyA')) E.n = Math.max(ECHO.min, Math.min(E.n, top) - 1); if (hit('ArrowRight', 'KeyD')) E.n = Math.min(top, Math.max(ECHO.min, E.n) + 1); }
  if (!nav.ok || !r) return;
  if (r.k === 'n') { E.n = E.n >= top ? ECHO.min : Math.max(ECHO.min, E.n) + 1; return; }
  if (r.k === 'tw') { E.tw = E.tw.includes(r.T.id) ? E.tw.filter(x => x !== r.T.id) : [...E.tw, r.T.id]; game.save(); return; }
  if ((pr.souls || 0) < ECHO.cost) { game.toast(`The Hall asks ${ECHO.cost} Souls to wake the echoes (you have ${pr.souls || 0}): melt spares at the summon machine`, '#ff8a8a'); return; }
  pr.souls -= ECHO.cost; E.runs++; game.save();
  game.closeMenu(); echoStart(game, echoCount(E, beaten), [...E.tw]);
}
function drawEchoHall(game, m, now) {
  const E = echoOf(game.profile), B = E.best;
  panelMenu(m, { title: 'HALL OF ECHOES', rows: echoRows(game), gold: null,
    info: B ? `Best: ${B.n} echoes ×${echoMul(B.tw).toFixed(2)} (score ${B.score.toFixed(1)}) in ${wrTime(B.ms)} · ${E.runs} runs` : `The bosses you have beaten left echoes here. ${E.runs} runs so far.`,
    keys: `↑↓ choose · Enter: begin / toggle · ← → how many · Esc: ${m.shrine ? 'close' : 'back'}` }, now);
}

// ---- the run: the first echo comes through enterRaid, the rest walk into the same arena
function echoStart(game, n, tw) {
  const order = echoShuffle(echoBeaten(game.profile)).slice(0, n), first = order[0];
  enterRaid(game, first.R || RAIDS[0]);
  const w = game.world; if (!w || !w.rift || !w.raidBoss) return;
  // (the arena's own "RAID: ..." greeting is not this run's)
  const notRaid = t => !/^RAID: /.test(String(Array.isArray(t) ? t[0] : t && t.str));
  game.toasts = game.toasts.filter(notRaid); if (game.toastWait) game.toastWait = game.toastWait.filter(notRaid);
  w.rift.echo = { order, i: 0, tw, souls: 0, marks: 0, start: performance.now(), nextT: null };
  if (first.kind === 'raid') echoDress(game, w, first);
  else { const b = w.raidBoss; w.actors = w.actors.filter(a => a !== b); w.raidBoss = null; echoSpawn(game, w, true); }
  w.name = 'Hall of Echoes';
  game.toast(`HALL OF ECHOES: ${n} echo${n > 1 ? 'es' : ''}${tw.length ? ` · ${tw.map(id => WR.twists.find(T => T.id === id).name).join(', ')}` : ''}`, ECHO.col);
}
// an echo: pale, weaker, its twists on, and it leaves no drops
function echoDress(game, w, R) {
  const m = w.raidBoss, Ec = w.rift.echo;
  m.maxHp = m.hp = Math.round(m.maxHp * ECHO.hp); m.alpha = ECHO.alpha; m.label = `Echo of ${R.name}`; m.echo = true;
  w.rift.t = RAID.enrage; w.rift.addT = RAID.adds;
  for (const id of Ec.tw) { const T = WR.twists.find(t => t.id === id); if (T) T.apply(w, m); }
  w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: ECHO.col });
}
function echoSpawn(game, w, quiet) {
  const Ec = w.rift.echo, E = Ec.order[Ec.i], p = w.player, [sx] = ARENA2.p1, [ex, ey] = ARENA2.p2, x = (sx + ex) / 2 * T + 8, y = (ey - 4) * T + 8;
  let m = null;
  // (your Shadow keeps its own kit, but gets a raid boss's health: a hero's health alone is gone in seconds)
  if (E.kind === 'umbra') { m = spawnShadow(game, w, x, y); if (!m) return; m.home = { x: m.x, y: m.y }; m.maxHp = m.hp = Math.max(m.maxHp, raidBossHp(p, { hp: 45 })); }
  else {
    m = makeMonster(E.sp, 9, x, y);
    Object.assign(m, { boss: true, heavy: true, aggro: true, label: E.name, h: E.h, scale: E.scale, home: { x: m.x, y: m.y },
      maxHp: raidBossHp(p, E), atk: p.maxHp * E.atk * RAID.hit, def: RAID.def, spd: 46, spell: cardSpell({ sp: E.sp, tier: 9 }) });
    if (E.R) m.raid = E.id;
    m.hp = m.maxHp; m.ai.cast = 6000; giveKit(m, E.kind === 'guardian' ? GUARDIAN_KITS[E.zi] : 'sovereign'); m.kitHaste = RAID.haste;
    w.actors.push(m);
  }
  w.raidBoss = m; if (E.R) w.rift.raid = E.id; w.rift.done = false; w.rift.fightStart = performance.now();
  echoDress(game, w, E); w.flash = { t: 0, dur: 700, col: E.col || ECHO.col }; w.shake = 4;
  if (!quiet) game.toast(`Echo ${Ec.i + 1} of ${Ec.order.length}: ${E.name}`, ECHO.col);
}
// a Guardian's or Umbra's echo: the raid's clock and claws, without the raid's own banner and haul
function echoTickOwn(game, w, dt, E, m) {
  const Rf = w.rift;
  if (Rf.t > 0) { Rf.t -= dt; if (Rf.t <= 0) { m.atk *= 3; m.kitHaste = RAID.haste * 1.6; w.flash = { t: 0, dur: 700, col: '#ff2a2a' }; w.shake = 6; game.toast(`${E.name} ENRAGES: triple damage!`, '#ff5a5a'); } }
  if (E.kind !== 'guardian' || (Rf.addT -= dt) > 0) return;
  Rf.addT = RAID.adds; const p = w.player, mobs = ZONES[E.zi].mobs.filter(id => D.monsters[id]);
  for (let n = 0; n < RAID.nAdds; n++) {
    const an = Math.random() * Math.PI * 2, s2 = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(pick(mobs), 8, s2.x, s2.y);
    Object.assign(a, { aggro: true, raidAdd: true, home: { x: s2.x, y: s2.y }, maxHp: Math.round(p.maxHp * RAID.addHp), atk: p.maxHp * 0.04 });
    a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s2.x, y: s2.y, r: 18, t: -n * 80, col: E.col });
  }
  game.toast(`The ${ZONE_FIELD[E.zi]}'s creatures answer their Guardian`, E.col);
}
// an echo felled: its pay at once, then the next one or the end of the run
function echoFelled(game, w) {
  const pr = game.profile, Ec = w.rift.echo, mul = echoMul(Ec.tw), souls = Math.round(ECHO.souls * mul), marks = echoMarks(Ec.tw);
  w.drops = []; for (const a of w.actors) if (a.raidAdd && !a.dead) a.remove = true;
  pr.souls = (pr.souls || 0) + souls; pr.marks = (pr.marks || 0) + marks; Ec.souls += souls; Ec.marks += marks; Ec.i++;
  if (Ec.i < Ec.order.length) {
    game.toast(`Echo felled: +${souls} Souls, +${marks} Raid Mark${marks > 1 ? 's' : ''}. Catch your breath…`, ECHO.col);
    Ec.nextT = ECHO.breath; const p = w.player; if (p && !p.dead) heal(w, p, p.maxHp * ECHO.heal);
  } else {
    const bs = Math.round(ECHO.bonus * Ec.order.length * mul), bm = Ec.order.length;
    pr.souls += bs; pr.marks += bm; Ec.souls += bs; Ec.marks += bm;
    game.toast(`EVERY ECHO FALLS: +${bs} Souls and +${bm} Raid Marks. This run: ${Ec.souls} Souls, ${Ec.marks} Marks`, '#ffd23f');
    echoRecord(game, w, Ec.order.length); w.leaveT = 4500; w.flash = { t: 0, dur: 1200, col: '#ffffff' };
  }
  game.save();
}
function echoRecord(game, w, felled) {
  const E = echoOf(game.profile), Ec = w.rift.echo, score = felled * echoMul(Ec.tw), ms = performance.now() - Ec.start;
  if (felled && (!E.best || score > E.best.score || (score === E.best.score && ms < E.best.ms))) { E.best = { score, n: felled, tw: [...Ec.tw], ms }; game.toast(`A new best in the Hall: ${felled} echoes ×${echoMul(Ec.tw).toFixed(2)}`, ECHO.col); }
}
{
  const base = raidTick;
  raidTick = (game, w, dt) => {
    const Rf = w.rift, Ec = Rf && Rf.echo; if (!Ec) return base(game, w, dt);
    if (Rf.failed || Ec.over) return;
    if (Ec.nextT != null) { Ec.nextT -= dt; if (Ec.nextT <= 0) { Ec.nextT = null; echoSpawn(game, w); } return; }
    if (Ec.tw.includes('swarm') && Rf.addT > 12000) Rf.addT = 12000;
    const m = w.raidBoss;
    if (!m || m.dead) { Rf.done = true; echoFelled(game, w); if (Ec.i >= Ec.order.length) Ec.over = true; return; }
    const E = Ec.order[Ec.i]; if (E && E.kind !== 'raid') { echoTickOwn(game, w, dt, E, m); return; }
    const had = Rf.done; base(game, w, dt); if (!had && Rf.done) { Rf.done = false; }
  };
  // falling ends the run: keep what it paid, and record how far it went
  const rr = raidReward;
  raidReward = (game, w, R) => (w.rift && w.rift.echo ? undefined : rr(game, w, R));
  const ov = drawRaidOverlay;
  drawRaidOverlay = (w, now) => {
    const Ec = w.rift && w.rift.echo; if (!Ec) return ov(w, now);
    // (an echo run's own banner: the echo's name, the enrage clock, in the Hall's pale blue)
    const Rf = w.rift, R = Ec.order[Math.min(Ec.i, Ec.order.length - 1)], secs = Math.max(0, Rf.t / 1000), rage = Rf.t <= 0 && !Rf.done && Ec.nextT == null && !Ec.over;
    ctx.save(); ctx.fillStyle = 'rgba(8,14,24,0.8)'; rrect(ctx, VW / 2 - 90, 8, 180, 34, 8); ctx.fill();
    ctx.strokeStyle = rage ? '#ff3a3a' : ECHO.col; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 89.5, 8.5, 179, 33, 8); ctx.stroke(); ctx.restore();
    text(`ECHO · ${R.name.toUpperCase()}`, VW / 2, 16, ECHO.col, 7);
    text(Ec.over && Ec.i >= Ec.order.length ? 'ALL ECHOES FELLED' : Ec.nextT != null ? 'FELLED' : rage ? 'ENRAGED' : `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, VW / 2, 31, rage ? '#ff6a6a' : '#ffffff', Ec.over ? 10 : 13);
    ctx.fillStyle = 'rgba(8,14,20,0.8)'; rrect(ctx, VW / 2 - 90, 44, 180, 12, 4); ctx.fill();
    text(Ec.nextT != null ? `Next echo in ${Math.ceil(Ec.nextT / 1000)}…` : `ECHO ${Math.min(Ec.i + 1, Ec.order.length)} / ${Ec.order.length} · ${Ec.souls} Souls · ${Ec.marks} Marks`, VW / 2, 50.4, ECHO.col, 7);
  };
}
{
  const base = enterRaid;
  enterRaid = (game, R) => {
    base(game, R);
    const w = game.world; if (!w || !w.rift || !w.rift.raid) return;
    const pd = w.onPlayerDown;
    w.onPlayerDown = (...a) => { const Ec = w.rift.echo; if (Ec && !Ec.over) { Ec.over = true; echoRecord(game, w, Ec.i); game.toast(`The echoes fade. You felled ${Ec.i} of ${Ec.order.length}: ${Ec.souls} Souls and ${Ec.marks} Raid Marks kept`, ECHO.col); game.save(); } return pd(...a); };
  };
}

;
// ==== js/booksouls.js ====
'use strict';
// MONSTER BOOK SOULS (2026-11-26, end game with Souls; the user: "next"). The Monster Book (book.js) now pays Souls too, so every new
// monster you meet feeds Soul Awakening, Engraving and the Hall of Echoes:
//   each new page          +BKS.page Souls
//   every BKS.every pages  +BKS.bonus(n) Souls more (on top of the book's own coins and gold)
//   a whole zone's pages   +BKS.zone Souls (on top of the book's zone prize)
// Pages filled before this came in are paid once, by letter (mail.js; the gift carries Souls): BKS.key in pr.mailKeys.
const BKS = { page: 5, every: 10, bonus: n => 5 * n, zone: 500, key: 'bookSouls', col: '#6affc0' };
const bksOwed = (pages, zones) => pages * BKS.page + Array.from({ length: Math.floor(pages / BKS.every) }, (_, i) => BKS.bonus((i + 1) * BKS.every)).reduce((a, b) => a + b, 0) + zones * BKS.zone;
{
  const base = mbookKill;
  mbookKill = (game, sp, where) => {
    const pr = game.profile, first = pr && sp && SPECIES[sp] && !(pr.book || {})[sp], z0 = pr ? Object.keys(pr.bookZones || {}).length : 0;
    const r = base(game, sp, where); if (!first || !pr.book || !pr.book[sp]) return r;
    const n = Object.keys(pr.book).length, z1 = Object.keys(pr.bookZones || {}).length;
    let add = BKS.page; if (n % BKS.every === 0) add += BKS.bonus(n); if (z1 > z0) add += BKS.zone * (z1 - z0);
    pr.souls = (pr.souls || 0) + add;
    if (add > BKS.page) game.toast(`Monster Book: +${add} Souls (${pr.souls})`, BKS.col);
    return r;
  };
}
// the back pay: a letter once, for the pages already in the book
function bksBackPay(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[BKS.key]) return;
  const pages = Object.keys(pr.book || {}).length, zones = Object.keys(pr.bookZones || {}).length, souls = bksOwed(pages, zones);
  if (!pages) { pr.mailKeys = pr.mailKeys || {}; pr.mailKeys[BKS.key] = 1; return; }
  sendMail(game, { key: BKS.key, from: 'the Monster Book', title: 'Your Monster Book pays in Souls now', gifts: { souls },
    text: `Every monster you meet is worth a little more now: ${BKS.page} Souls for each new page, more every ${BKS.every} pages and ${BKS.zone} for a whole zone. You have ${pages} pages already, so here are the Souls they would have paid.` });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); bksBackPay(game); return r; }; }

;
// ==== js/levelsell.js ====
'use strict';
// SELL A LEVEL CARD FOR SOULS (2026-11-26, the user: "these cards are 1 of a kind i want to give it the ability to grow
// infinitely on sell for souls of accumulated lvls worth"; they chose "reborn at LV 1"). A level card (hollowsoul.js, c.hl:
// the Goddesses, the Thank You card, Star, Moon, Twilight) still levels for ever. Now it can also be SOLD for Souls worth
// every kill it has gathered: LSELL.souls(L, k). It is not lost, because each one is one of a kind: it is REBORN at LV 1 in
// the same slot, keeping its stars, engraving and kind, and counts its rebirths (c.hl.reborn). Then it grows again.
// The card screen's Discard button becomes "Sell for N Souls" (or press X), and a second press within 4 s sells it. X on the
// card grid does the same.
const LSELL = { per: 5, minLv: 2, ask: 4000, col: '#6affc0' };
// every kill it took to reach level L (100 for LV 2, 200 more for LV 3 ..., capped at 500 a level: hollowsoul.js HSOUL.need) plus the
// kills toward the next, one Soul per LSELL.per (LIST2 decision 5, 2026-11-28: the same capped curve endgaterows.js uses)
const lsKills = (L, k) => (typeof hsoulTotal === 'function' ? hsoulTotal(L) : 50 * L * (L - 1)) + (k || 0);
LSELL.souls = (L, k) => Math.floor(lsKills(L, k) / LSELL.per);
const lsWorth = c => c && c.hl ? LSELL.souls(c.hl.lv || 1, c.hl.k) : 0;
const lsArmed = (m, c) => !!(m.lsAsk && m.lsAsk.uid === c.uid && performance.now() - m.lsAsk.at < LSELL.ask);
function lsSell(game, m, c) {
  const pr = game.profile, H = c.hl, L = H.lv || 1, n = lsWorth(c);
  if (L < LSELL.minLv) { game.toast(`${cardName(c)} must reach LV ${LSELL.minLv} before it can be sold for Souls`, '#c9c1a8'); return; }
  // J3: rank A and up asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if (!lsArmed(m, c) && typeof zAskRare === 'function' && zAskRare(c)) {
    zAsk({ title: 'SELL FOR SOULS?', name: `${cardName(c)} · LV ${L}`, nameCol: LSELL.col, lines: [`You get ${n} Souls. It is reborn at LV 1 and grows again.`, 'Its levels do not come back.'], yes: 'SELL', no: 'KEEP', col: LSELL.col,
      onYes: () => { m.lsAsk = { uid: c.uid, at: performance.now() }; lsSell(game, m, c); } });
    return;
  }
  if (!lsArmed(m, c)) { m.lsAsk = { uid: c.uid, at: performance.now() }; game.toast(`Sell ${cardName(c)} for ${n} Souls? It is reborn at LV 1 and grows again. Press again`, LSELL.col); return; }
  m.lsAsk = null;
  pr.souls = (pr.souls || 0) + n;
  H.reborn = (H.reborn || 0) + 1; H.soldSouls = (H.soldSouls || 0) + n; H.best = Math.max(H.best || 0, L);
  H.lv = 1; H.k = 0; c.tier = hsoulTier(1);
  if (game.refreshPlayer) game.refreshPlayer();
  m.lsFx = performance.now(); m.lsFxN = n;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 523, 659, 784].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.13, 0.04)); }
  game.toast(`${cardName(c)} is reborn at LV 1: +${n} Souls (${pr.souls}). Rebirth ${H.reborn}`, LSELL.col);
  game.save();
}
// ---- the card screen: Discard becomes Sell
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
    const d = B.find(b => b.act === 'discard'); if (!d) return B;
    const n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
    Object.assign(d, { label: !ok ? `Sell (from LV ${LSELL.minLv})` : armed ? `Again: +${n} Souls` : `Sell for ${n} Souls`, act: 'lssell', col: LSELL.col, danger: false, armed, primary: armed, hint: 'X' });
    return B;
  };
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (c && c.hl && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lssell');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyX', 'Delete'))) { lsSell(game, m, c); m.confirm = null; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!c || !c.hl) return;
    if (!m.details) {
      // (two lines in the empty space over the first heading)
      const H = c.hl, B = cardPopupButtons(game.profile, c, m), b = B.find(x => x.act === 'lssell'), hd = B.find(x => x.head);
      if (b && hd) {
        const s2 = H.reborn ? `Reborn ${H.reborn}x · best LV ${H.best} · ${H.soldSouls} Souls so far` : 'One of a kind: it is never lost';
        text('Sell: Souls for every kill, reborn at LV 1', POP.bx + POP.bw / 2, hd.y - 26, LSELL.col, 7);
        text(s2, POP.bx + POP.bw / 2, hd.y - 15, '#d8f4e8', 7);
      }
    }
    const t = m.lsFx ? now - m.lsFx : 1e9; if (t > 1400) return;
    // a soft ring folds in and a few green Souls rise from the card
    const k = t / 1400, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 90 * (1 - k) + 10, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; if (typeof mailSoulIcon === 'function') mailSoulIcon(cx + Math.cos(a) * 26, cy + Math.sin(a) * 14 - k * 40, 4); }
    text(`+${m.lsFxN} Souls`, cx, cy - 30 - k * 20, LSELL.col, 9);
    ctx.restore();
  };
}
// ---- the card grid: X on a level card asks to sell it too (never the old gold sale, which threw the card away)
{
  const base = updateCardsTab;
  updateCardsTab = (game, m) => {
    const st = cardStacks(game.profile)[m.cur], c = st && st.c;
    if (c && c.hl && m.touched && m.fillSlot == null && hit('KeyX', 'Delete')) { pressed.delete('KeyX'); pressed.delete('Delete'); lsSell(game, m, c); m.confirm = null; }
    return base(game, m);
  };
}
// ---- the card's info line and the back of the card say so
{
  const base = hsoulInfo;
  hsoulInfo = c => `${base(c)} Sell it for Souls (${lsWorth(c)} now, worth every kill it gathered) and it is reborn at LV 1 to grow again${c.hl.reborn ? `; reborn ${c.hl.reborn} time${c.hl.reborn > 1 ? 's' : ''} so far, best LV ${c.hl.best}` : ''}.`;
}

;
// ==== js/soulframes.js ====
'use strict';
// SOUL FRAMES (2026-11-27, end game with Souls; the user picked from a mock-up: Soul Jade, Echo Frost and Engraved Violet,
// bought PER CARD). The approved card frames, recoloured (no new art): a card's frame (big and mini) can wear a colour bought
// for that card with Souls. A card keeps every colour bought for it (c.skinOwn) and wears one (c.skin); switching between
// owned colours or back to the normal look is free. The CARD BACK is not tied to one card (summons, the shrine, letters), so
// its colour is one choice for the whole game, bought once each in the same shop: pr.backOwn, pr.backSkin.
// The card screen gets FRAME (or K) beside Awaken and Engrave. The page previews the colour on the card as you move.
// Not for level cards (their pixel frames are their own). A card with a bought colour stands apart in your cards and is never
// a spare to melt.
const SKIN = { back: 1500, ask: 4000, col: '#6affc0', list: [
  { id: 'jade', name: 'Soul Jade', col: '#6affc0', cost: 800, f: 'sepia(0.7) hue-rotate(95deg) saturate(1.3)', b: 'hue-rotate(-75deg) saturate(1.1)' },
  { id: 'frost', name: 'Echo Frost', col: '#9fe8ff', cost: 800, f: 'sepia(0.7) hue-rotate(160deg) saturate(0.7) brightness(1.2)', b: 'saturate(0.45) brightness(1.3)' },
  { id: 'violet', name: 'Engraved Violet', col: '#c8a0ff', cost: 1200, f: 'sepia(0.7) hue-rotate(230deg) saturate(1.2)', b: 'hue-rotate(45deg) saturate(1.1)' },
] };
const skinOf = id => SKIN.list.find(s => s.id === id) || null;
const skinOk = c => !!(c && !c.hl && !c.fusion && SPECIES[c.sp]);

// ---- drawing: the frame images (and only them) take the colour's filter while that card is drawn
let SKIN_F = null, SKIN_PV = null;
const SKIN_IMGS = new Set();
function skinImgs() {
  if (!SKIN_IMGS.size) for (const n of ['common', 'rare', 'epic', 'legend']) { SKIN_IMGS.add(img(`assets/card_frame_${n}.png`)); SKIN_IMGS.add(img(`assets/mini_frame_${n}.png`)); }
  return SKIN_IMGS;
}
// (on the prototype: an own drawImage set on ctx was put back by something else)
{
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
  P.drawImage = function (im, ...a) {
    if (SKIN_F && skinImgs().has(im)) { this.save(); this.filter = SKIN_F; const r = di.call(this, im, ...a); this.restore(); return r; }
    return di.call(this, im, ...a);
  };
}
function withSkin(c, fn) {
  const pv = SKIN_PV && c && SKIN_PV.uid === c.uid ? SKIN_PV : null, s = pv ? skinOf(pv.id) : c && skinOk(c) ? skinOf(c.skin) : null, prev = SKIN_F;
  SKIN_F = s ? s.f : null;
  try { return fn(); } finally { SKIN_F = prev; }
}
{ const b = drawCardFrameArt; drawCardFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
{ const b = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
// the card back: the game-wide colour (or the one being previewed)
{
  const b = drawCardBack;
  drawCardBack = (...a) => {
    const pr = window.GAME && GAME.profile, id = SKIN_PV && SKIN_PV.back !== undefined ? SKIN_PV.back : pr && pr.backSkin, s = skinOf(id);
    if (!s) return b(...a);
    ctx.save(); ctx.filter = s.b; const r = b(...a); ctx.restore(); return r;
  };
}
// a card with a bought colour is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.skin && !(c.skinOwn && c.skinOwn.length)); }

// ---- the card screen: Awaken | Engrave | Frame
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!skinOk(c) || m.details) return B;
    const a = B.find(b => b.act === 'awaken'), e = B.find(b => b.act === 'engrave'); if (!a || !e) return B;
    const W = e.x + e.w - a.x, w3 = (W - 8) / 3;
    a.w = w3; e.x = a.x + w3 + 4; e.w = w3; e.label = e.label.replace('…', '');
    B.push({ label: 'Frame', act: 'skin', col: (skinOf(c.skin) || SKIN).col, x: e.x + w3 + 4, y: a.y, w: w3, h: a.h, hint: 'K' });
    return B;
  };
}
// the card the colour goes on: the copy you use (deck, key, fusion), else the first
const skinTarget = (pr, st) => st.cards.find(x => inUse(pr, x)) || st.c;
function skinRows(pr, c) {
  const own = c.skinOwn || [], bown = pr.backOwn || [];
  return [
    { k: 'frame', id: null, name: 'Normal frame', right: !c.skin ? 'WEARING' : 'FREE', on: !c.skin },
    ...SKIN.list.map(s => ({ k: 'frame', id: s.id, s, name: s.name, right: c.skin === s.id ? 'WEARING' : own.includes(s.id) ? 'WEAR' : `${s.cost}✦`, on: c.skin === s.id, own: own.includes(s.id) })),
    { k: 'back', id: null, name: 'Normal back', right: !pr.backSkin ? 'ON' : 'FREE', on: !pr.backSkin },
    ...SKIN.list.map(s => ({ k: 'back', id: s.id, s, name: `${s.name} back`, right: pr.backSkin === s.id ? 'ON' : bown.includes(s.id) ? 'WEAR' : `${SKIN.back}✦`, on: pr.backSkin === s.id, own: bown.includes(s.id) })),
  ];
}
function skinAct(game, m, c, R) {
  const pr = game.profile, now = performance.now(), sure = m.skin.ask && m.skin.ask.row === m.skin.cur && now - m.skin.ask.at < SKIN.ask;
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  const done = msg => { m.skin.ask = null; m.skin.fx = now; chime([659, 784]); game.toast(msg, (R.s || SKIN).col); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  // J3 (2026-11-27): on the page of a card of rank A and up, a purchase asks once in the confirm panel (confirmask.js zAsk);
  // below A, press twice as before. Switching between owned colours stays free and instant.
  const rare = typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(c);
  const panel = (title, lines, go) => { m.skin.ask = null; zAsk({ title, name: `${cardName(c)} (rank ${RANKS[c.tier]})`, nameCol: RANK_COL[c.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[c.tier], lines, yes: 'BUY', no: 'NOT NOW', col: R.s.col, onYes: go }); };
  if (R.on) { game.toast(R.k === 'back' ? 'Your card backs already wear this' : `${cardName(c)} already wears this`, '#c9c1a8'); return; }
  if (R.k === 'frame') {
    if (!R.id) { delete c.skin; return done(`${cardName(c)} wears its normal frame (its colours stay bought)`); }
    if (R.own) { c.skin = R.id; return done(`${cardName(c)} now wears ${R.s.name}`); }
    if ((pr.souls || 0) < R.s.cost) { game.toast(`${R.s.name} costs ${R.s.cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
    const go = () => { pr.souls -= R.s.cost; c.skinOwn = [...(c.skinOwn || []), R.id]; c.skin = R.id; chime([523, 659, 784]); done(`${cardName(c)} now wears ${R.s.name}`); };
    if (rare) return panel('BUY THIS FRAME?', [`${R.s.name} for this card, ${R.s.cost} Souls (you have ${pr.souls || 0}).`, 'It stays bought for this card. Souls spent do not come back.'], go);
    if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy ${R.s.name} for ${cardName(c)} for ${R.s.cost} Souls? Press again`, R.s.col); return; }
    return go();
  }
  if (!R.id) { delete pr.backSkin; return done('Your card backs are back to normal'); }
  if (R.own) { pr.backSkin = R.id; return done(`Every card back now wears ${R.s.name}`); }
  if ((pr.souls || 0) < SKIN.back) { game.toast(`A ${R.s.name} back costs ${SKIN.back} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  const go = () => { pr.souls -= SKIN.back; pr.backOwn = [...(pr.backOwn || []), R.id]; pr.backSkin = R.id; chime([523, 659, 784]); done(`Every card back now wears ${R.s.name}`); };
  if (rare) return panel('BUY THIS CARD BACK?', [`The ${R.s.name} back for every card, ${SKIN.back} Souls (you have ${pr.souls || 0}).`, 'It stays bought. Souls spent do not come back.'], go);
  if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy the ${R.s.name} card back for ${SKIN.back} Souls? Every card back wears it. Press again`, R.s.col); return; }
  go();
}
const SKP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const skinRowY = i => SKP().y + 40 + i * 17 + (i >= 4 ? 22 : 0);
function updateSkin(game, m, c) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, k = navInput(), P = SKP();
  if (k.back || hit('KeyK')) { m.skin = null; return; }
  if (k.u) S.cur = Math.max(0, S.cur - 1); if (k.d) S.cur = Math.min(rows.length - 1, S.cur + 1);
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) if (clicked(P.x + 8, skinRowY(i) - 7, P.w - 16, 15)) { if (S.cur === i) ok = true; S.cur = i; }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.skin = null; return; }
  if (ok) skinAct(game, m, c, rows[S.cur]);
}
function drawSkin(game, m, c, now) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, P = SKP();
  popupPanel(P.x, P.y, P.w, P.h, SKIN.col, now);
  text('SOUL FRAMES', P.x + P.w / 2, P.y + 15, '#d8fff0', 8);
  text(`${cardName(c)}'s frame`, P.x + 12, P.y + 30, '#9aa4b8', 7, 'left');
  text('Card back (every card)', P.x + 12, skinRowY(4) - 14, '#9aa4b8', 7, 'left');
  rows.forEach((R, i) => {
    const y = skinRowY(i), sel = S.cur === i;
    ctx.fillStyle = sel ? 'rgba(106,255,192,0.18)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = SKIN.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    if (R.s) { ctx.fillStyle = R.s.col; ctx.beginPath(); ctx.arc(P.x + 15, y + 0.4, 2.6, 0, Math.PI * 2); ctx.fill(); }
    text(R.name, P.x + (R.s ? 21 : 12), y + 0.4, '#f0e8d4', 7, 'left');
    const buy = /✦$/.test(R.right), cost = R.k === 'back' ? SKIN.back : R.s && R.s.cost;
    text(R.right, P.x + P.w - 12, y + 0.4, R.on ? '#ffd23f' : buy ? ((pr.souls || 0) >= cost ? '#6affc0' : '#ff8a8a') : '#d8d0c0', 7, 'right');
  });
  text('Bought colours stay: switching is free', P.x + P.w / 2, P.y + P.h - 24, '#bcae94', 7);
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = S.fx ? now - S.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = SKIN.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c0 = st && st.c, c = st && skinOk(c0) ? skinTarget(pr, st) : null;
    if (m.skin && c) { if (hit('Escape')) { m.skin = null; return; } updateSkin(game, m, c); return; }
    m.skin = null;
    if (c && !m.details && !m.engr) {
      const b = cardPopupButtons(pr, c0, m).find(x => x.act === 'skin');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyK'))) { m.skin = { cur: Math.max(0, skinRows(pr, c).findIndex(R => R.on && R.k === 'frame')), fx: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c0, now) => {
    const pr = game.profile, st = m.skin && cardStacks(pr)[m.open];
    if (!m.skin || !st || !skinOk(c0)) return dp(game, m, c0, now);
    const c = skinTarget(pr, st), R = skinRows(pr, c)[m.skin.cur];
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    // the preview: the frame row's colour on the card, or the back row's colour on a card back
    if (R && R.k === 'back') { SKIN_PV = { back: R.id }; const bw = POP.W * 0.8, bh = bw * 1.45; drawCardBack(POP.x + (POP.W - bw) / 2, POP.y + (POP.H - bh) / 2, bw, bh, now, { glow: SKIN.col, blur: 8 }); }
    else { SKIN_PV = R ? { uid: c.uid, id: R.id } : null; drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true }); }
    SKIN_PV = null;
    drawSkin(game, m, c, now);
  };
}

;
// ==== js/levelcards.js ====
'use strict';
// THE LEVEL CARDS TAB (2026-11-27). Level cards (hollowsoul.js, c.hl) are not in the CARDS grid: they have their own page of
// the inventory book, the ∞ LEVEL tab beside CARDS. THE SHOWCASE STAGE (the user: "the layout of the menu looks sad and flat";
// of three mock-ups they first took B, the circle of light, then "let's go with option A"): both pages become one dark stage.
// The chosen card stands big in the middle on a pedestal under a spotlight, with slow rays behind it; every other level card
// there is lies in a hand along the bottom (found ones as cards with their level, the rest as card backs with ?). Its level
// medallion and numbers run down the left, its buttons down the right: the level slot (Enter), sell for Souls (X twice:
// levelsell.js), turn the card (B or a tap on it), and the Goddess's Heart button. Arrows step through the cards; a tap on a
// card in the hand brings it up.
// heart.js hooks these by name: lvcRows, lvcButtons (act 'on'/'off'), updateLevelCards, drawLevelCards, levelCardsMenu.
// A9 (2026-11-27): its own words on this page come through the named word slot LVC_WORDS (lvcWord, below), not by matching
// the drawn strings: change a line here freely.
const LVC = { col: '#c9a8ff', S: { x: PAGE_L.x, y: PAGE_L.y, w: PAGE_R.x + PAGE_R.w - PAGE_L.x, h: PAGE_L.h }, sw: 38, sh: 54, spread: 200 };
LVC.cx = LVC.S.x + LVC.S.w / 2;
// A9: the word slot. LVC_WORDS.hook(key, c, d) may return a changed copy of d ({ s, col, ... }) for card c, or nothing to keep
// it. Keys: 'handLv' (a hand card's LV label), 'slotVal' (the SLOT plate's value; d.slot: in the level slot), 'grows' (the
// line under the plates), 'hint' (the bottom key line: d.enter, what Enter does), 'power' (the POWER plate: d.icon, d.label, d.val). heart.js fills it.
const LVC_WORDS = { hook: null };
function lvcWord(key, c, d) {
  if (typeof LVC_WORDS.hook !== 'function') return d;
  try { const r = LVC_WORDS.hook(key, c, d); return r ? Object.assign({}, d, r) : d; } catch (e) { return d; }
}
const lvcHint = enter => `←→↑↓: choose · Enter: ${enter} · X×2: sell for Souls · B: turn the card   ·   Tab / [ ]: page   ·   Esc: close`;
LVC.card = { x: LVC.cx - 50, y: LVC.S.y + 24, w: 100, h: 150 };   // the chosen card, centre stage
LVC.cy = LVC.card.y + LVC.card.h / 2;
LVC.handY = LVC.S.y + 200;                                          // the top of the hand along the bottom
LVC.back = { x: LVC.cx - 80, y: LVC.S.y + 6, w: 160, h: 242 };   // turned over, bigger, over the stage
LVC.left = { x: LVC.S.x + 14, w: 150 }; LVC.right = { x: LVC.S.x + LVC.S.w - 164, w: 150 };
// (LVC.P was the old full-screen page's frame; kept only so code that still reads LVC.P.y does not break. Use lvcLabelY.)
LVC.P = { x: 0, y: -10000, w: 0, h: 0 };
// THE GODDESS'S HEART BUTTON (the user: "still don't see a menu to take you to the Goddess's Heart"): under the buttons once
// you own the Heart (heart.js)
function lvcHeartBtn(pr) {
  if (typeof heartMenu !== 'function' || typeof HEART === 'undefined') return null;
  const c = lvcOwned(pr).find(x => hsTheme(x) === 'heart'); if (!c) return null;
  return { c, x: LVC.right.x, y: LVC.S.y + 136, w: LVC.right.w, h: 18 };
}
const lvcBackShown = c => !!(c && HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
const lvcOwned = pr => (pr.cards || []).filter(c => c && c.hl);
function lvcRows(pr) {
  const own = lvcOwned(pr), seen = new Set();
  const rows = Object.keys(HS_NAMES).map(th => { const c = own.find(x => hsTheme(x) === th); if (c) seen.add(c); return { th, c }; });
  for (const c of own) if (!seen.has(c)) rows.push({ th: hsTheme(c), c });
  return rows;
}
// a card's place in the hand along the bottom (the cards other than the chosen one, in order, in a gentle smile), and where
// its `LV n` line sits; the chosen card's own cell is the big card
function lvcCell(i) {
  const pr = window.GAME && GAME.profile, n = pr ? lvcRows(pr).length : 7, M = window.GAME && GAME.menu, cur = M && M.tab === 'level' ? (M.cur || 0) : -1;
  if (i === cur) { const K = LVC.card; return { ...K, px: K.x + K.w / 2, py: K.y + K.h / 2 }; }
  const others = n - (cur >= 0 ? 1 : 0), k = cur >= 0 && i > cur ? i - 1 : i, t = others > 1 ? k / (others - 1) * 2 - 1 : 0;
  const x = LVC.cx + t * LVC.spread, y = LVC.handY + t * t * 6;
  return { x: x - LVC.sw / 2, y, w: LVC.sw, h: LVC.sh, px: x, py: y + LVC.sh / 2 };
}
const lvcLabelY = i => lvcCell(i).y + LVC.sh + 6 + 0.4;
// the page, opened on the first card you have (heart.js sets .cur after)
function levelCardsMenu() { const pr = window.GAME && GAME.profile, rows = pr ? lvcRows(pr) : [], I = inventoryMenu(); I.tab = 'level'; I.cur = Math.max(0, rows.findIndex(r => r.c)); I.touched = true; return I; }
// the buttons down the right of the stage: the level slot, sell, turn the card
function lvcButtons(pr, c, m) {
  const x = LVC.right.x, w = LVC.right.w, y0 = LVC.S.y + 56, B = [];
  if (!c) return B;
  const on = pr.lvSlot === c.uid, n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
  B.push({ label: on ? 'Take out of slot' : 'Equip to slot', act: on ? 'off' : 'on', col: on ? '#ffb88a' : LV.col, primary: !on, hint: 'Enter', x, y: y0, w, h: 18 });
  B.push({ label: !ok ? `Sell (from LV ${LSELL.minLv})` : armed ? `Again: +${n} Souls` : `Sell: ${n} Souls`, act: 'sell', col: LSELL.col, armed, primary: armed, hint: 'X', x, y: y0 + 25, w, h: 18 });
  B.push({ label: HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back ? 'Turn it back' : 'Turn the card', act: 'flip', col: '#ffe9a8', hint: 'B', x, y: y0 + 50, w, h: 18 });
  return B;
}
// I2 (batch 5, 2026-11-27): the Soul Altar's path to a level card (altar.js soulAltarPaths), shown here for a card not yet
// yours, and a button to the Altar itself (its forge and every card's letter) that comes back here on Esc
function lvcPath(pr, th) {
  if (typeof soulAltarPaths !== 'function') return null;
  try { return soulAltarPaths(pr)[th] || null; } catch (e) { return null; }
}
function lvcAltarBtn(R) {
  if (typeof soulAltarMenu !== 'function' || typeof SALT !== 'object' || !SALT.order.includes(R.th)) return null;
  return { label: 'Soul Altar: its path', act: 'altar', col: '#d8c8ff', primary: true, hint: 'Enter', x: LVC.right.x, y: LVC.S.y + 56, w: LVC.right.w, h: 18 };
}
function lvcOpenAltar(game, m, th) {
  const A = soulAltarMenu(); A.cur = Math.max(0, SALT.order.indexOf(th));
  const L = levelCardsMenu(); L.cur = m.cur; L.backTab = m.backTab; L.zBack = m.zBack; A.back = L;
  HS_VIEW = null; game.closeMenu(); game.openMenu(A);
}
function lvcFlip(c) {
  const back = !(HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
  HS_VIEW = { uid: c.uid, back, t: performance.now() }; if (typeof SFX !== 'undefined' && SFX.click) SFX.click();
}
// input on the tab (the book's own keys, Tab / Esc / the tabs, are handled before this by updateInventory)
function updateLevelCards(game, m) {
  if (m.type === 'lvcards') { const L = levelCardsMenu(); L.cur = m.cur || L.cur; game.closeMenu(); game.openMenu(L); return; }   // (an older way in: the full-screen page is gone)
  const pr = game.profile, rows = lvcRows(pr), n = rows.length, k = navInput(), n0 = m.cur;
  m.cur = clamp(m.cur || 0, 0, n - 1);
  if (k.l || k.u) m.cur = (m.cur + n - 1) % n; if (k.r || k.d) m.cur = (m.cur + 1) % n;
  // the Goddess's Heart button: straight to her screen (set in her slot first, as heart.js does)
  const HB = lvcHeartBtn(pr);
  if (HB && !lvcBackShown(rows[m.cur] && rows[m.cur].c) && clicked(HB.x, HB.y, HB.w, HB.h)) {
    if (pr.heartSlot !== HB.c.uid) heartSet(game, HB.c);
    const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
  }
  if (!lvcBackShown(rows[m.cur] && rows[m.cur].c)) { let pick = -1; rows.forEach((r, i) => { if (i === m.cur) return; const C = lvcCell(i); if (clicked(C.x - 3, C.y - 3, C.w + 6, C.h + 14)) pick = i; }); if (pick >= 0) m.cur = pick; }
  if (m.cur !== n0) { m.lsAsk = null; HS_VIEW = null; return; }
  const c = rows[m.cur] && rows[m.cur].c;
  if (!c) { const AB = rows[m.cur] && lvcAltarBtn(rows[m.cur]); if (AB && (k.ok || clicked(AB.x, AB.y, AB.w, AB.h))) lvcOpenAltar(game, m, rows[m.cur].th); return; }   // I2
  let act = null;
  // (turned over, the card fills the middle of the stage: a tap on it turns it back, and the buttons are hidden)
  if (lvcBackShown(c)) { const KB = LVC.back; if (clicked(KB.x, KB.y, KB.w, KB.h)) act = 'flip'; }
  else { for (const b of lvcButtons(pr, c, m)) if (clicked(b.x, b.y, b.w, b.h)) act = b.act; const K = LVC.card; if (!act && clicked(K.x, K.y, K.w, K.h)) act = 'flip'; }
  if (!act) { if (k.ok) act = pr.lvSlot === c.uid ? 'off' : 'on'; else if (hit('KeyX', 'Delete')) act = 'sell'; else if (hit('KeyB')) act = 'flip'; }
  if (act !== 'sell' && act) m.lsAsk = null;
  if (act === 'on') lvEquip(game, c.uid);
  else if (act === 'off') { pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save(); }
  else if (act === 'sell') lsSell(game, m, c);
  else if (act === 'flip') lvcFlip(c);
}
// DEPTH (2026-11-27, the user: "the menu seems flat"; built from the mock-up they asked for): the numbers sit in a framed,
// sunken panel with small headings, the big card stands on a little wooden stand with a soft glow behind it, and each card of
// the collection sits in its own sunken slot. Still, nothing moves.
function lvcInset(x, y, w, h, r = 5) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(10,6,4,0.62)'); g.addColorStop(1, 'rgba(30,20,12,0.45)');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.16)'; ctx.beginPath(); ctx.moveTo(x + r, y + h - 0.5); ctx.lineTo(x + w - r, y + h - 0.5); ctx.stroke();
}
// MAGIC-TECHNOLOGY LOOK (2026-11-27, the user: "menu seems flat still"; plan approved with BUILD IT through the home pedestal
// session, in the Goddess's Heart screen's style): an etched circuit with a few sparks and a faint rune-hex lattice behind
// the collection, cards in lit sockets glowing in their own frame colour (the chosen one lifts, with HUD corner brackets),
// the big card on a glowing pedestal with slow faint light rays, the level on a medallion, the other numbers on engraved
// plates with icons, and raised metal buttons. Calm and dim; the cards themselves stay still.
const LVC_INK = {};
// a card's glow colour: read once from its frame picture (heart.js hsFrameInk), else its palette (hsInk)
function lvcInk(c) {
  const th = hsTheme(c); if (LVC_INK[th]) return LVC_INK[th];
  let k = null; try { k = typeof hsFrameInk === 'function' ? hsFrameInk(hsFrameMini(c)) : null; } catch (e) {}
  if (k && k.mid) return (LVC_INK[th] = k.mid);
  return hsInk(c).mid;
}
// the circuit behind the collection: hair-thin right-angled traces with pads, made once from a fixed seed
let LVC_TRACES = null;
function lvcTraces() {
  if (LVC_TRACES) return LVC_TRACES;
  const r = seededRng(4242), P = PAGE_R, out = [];
  for (let n = 0; n < 9; n++) {
    let x = P.x + 8 + r() * (P.w - 16), y = P.y + 30 + r() * (P.h - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(P.x + 6, Math.min(P.x + P.w - 6, x + (r() - 0.5) * 140)); else y = Math.max(P.y + 26, Math.min(P.y + P.h - 6, y + (r() - 0.5) * 110)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    out.push(pts);
  }
  return (LVC_TRACES = out);
}
// C9 (2026-11-27): lvcBackdrop() removed here, it was never called.
// HUD corner brackets round a box
function lvcBrackets(x, y, w, h, col, n = 6) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + dx * n, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * n); }
  ctx.stroke();
}
// a raised metal button: the book's button with a drop under it and a bevel over it
// THE THIN-LINE LOOK (the user: "the UI on left and right doesn't match the magic technology look"; from the mock-up they
// approved): dark see-through panels with a thin violet outline and HUD corner brackets, no wood, no gold, no glow
const LVC_V = '#c9a8ff', LVC_VL = '#e6d8ff', LVC_VD = '#b8a8d8';
function lvcFrame(x, y, w, h, bright) {
  ctx.fillStyle = 'rgba(10,6,20,0.72)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = hexA(LVC_V, bright ? 0.95 : 0.45); ctx.lineWidth = bright ? 1 : 0.7; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  lvcBrackets(x - 1.5, y - 1.5, w + 3, h + 3, hexA(LVC_V, 0.95), 5);
}
// a button: the frame (brighter when it is the main one or under the mouse), its colour as a thin line along the bottom, the
// label centred, and its key on a small tag over the top-right corner
function lvcButton(b, now) {
  const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h, main = b.primary || hov;
  lvcFrame(b.x, b.y, b.w, b.h, main);
  ctx.fillStyle = b.armed ? '#ff8a8a' : (b.col || LVC_V); ctx.fillRect(b.x + 6, b.y + b.h - 2.5, b.w - 12, 1);
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, main ? '#ffffff' : LVC_VL, typeof fitSize === 'function' ? fitSize(b.label, b.w - 10, 7.5) : 7.5);
  if (b.hint) {
    const kw = textW(b.hint, 6.5) + 6, kx = b.x + b.w - kw - 2, ky = b.y - 5;
    ctx.fillStyle = 'rgba(10,6,20,0.95)'; ctx.fillRect(kx, ky, kw, 9); ctx.strokeStyle = hexA(LVC_V, 0.8); ctx.lineWidth = 0.6; ctx.strokeRect(kx + 0.3, ky + 0.3, kw - 0.6, 8.4);
    text(b.hint, kx + kw / 2, ky + 4.7, LVC_VL, 6.5);
  }
}
// an engraved plate: a recessed strip with a bevel, an icon and a value
function lvcPlate(x, y, w, h, icon, label, val, col) {
  lvcFrame(x, y, w, h, false);
  const b = h - 8, bx = x + 4, by = y + 4, dim = col === '#9a917c';
  ctx.strokeStyle = hexA(LVC_V, 0.7); ctx.lineWidth = 0.7; ctx.strokeRect(bx + 0.5, by + 0.5, b - 1, b - 1);
  lvcIcon(icon, bx + b / 2, by + b / 2, dim ? LVC_VD : col);
  const tx = bx + b + (x + w - (bx + b)) / 2, tw = x + w - (bx + b) - 6;
  text(label, tx, y + 7, LVC_VD, typeof fitSize === 'function' ? fitSize(label, tw, 6) : 6);
  text(val, tx, y + h - 7, dim ? '#cfc4e4' : col, typeof fitSize === 'function' ? fitSize(val, tw, 7) : 7);
}
// the plates' icons, drawn as shapes so they sit exactly in the middle of their box (font glyphs sat a little off)
function lvcIcon(k, x, y, col) {
  if (typeof k === 'function') return k(x, y);
  k = { '⚔': 'kills', '✦': 'power', '◆': 'slot' }[k] || k;   // (the old glyphs, as heart.js still passes them, get the drawn shapes too)
  ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  if (k === 'kills') {   // two crossed swords
    for (const s2 of [1, -1]) { ctx.beginPath(); ctx.moveTo(x - 4 * s2, y - 4); ctx.lineTo(x + 4 * s2, y + 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 2 * s2, y + 4.5); ctx.lineTo(x + 4.5 * s2, y + 2); ctx.stroke(); }
  } else if (k === 'power') {   // a four-point star
    ctx.beginPath(); for (let a = 0; a < 8; a++) { const r = a % 2 ? 1.6 : 5, an = -Math.PI / 2 + a * Math.PI / 4; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
  } else if (k === 'slot') {   // a diamond
    ctx.beginPath(); ctx.moveTo(x, y - 4.5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4.5); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  } else text(String(k), x, y + 0.4, col, 8);
  ctx.restore();
}
// the stage: one dark field over both pages, a faint rune-hex lattice, slow faint rays behind the middle
function lvcStage(now) {
  const S = LVC.S, g = ctx.createRadialGradient(LVC.cx, LVC.cy, 20, LVC.cx, LVC.cy, S.w * 0.62); g.addColorStop(0, '#1e1430'); g.addColorStop(1, '#07040c');
  ctx.fillStyle = g; rrect(ctx, S.x, S.y, S.w, S.h, 6); ctx.fill();
  ctx.strokeStyle = hexA(LVC.col, 0.35); ctx.lineWidth = 1; rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 6); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(S.x + 2, S.y + 2, S.w - 4, S.h - 4); ctx.clip();
  // B16 (2026-11-27): the still lattice is drawn once to its own canvas and stamped; each cell's outline is a ready-made path, and
  // only the cells in the moving bright ring are stroked each frame (it was ~300 hexes built and stroked twice every frame)
  const L = lvcLattice(), wave = now / 70;
  if (L.pic) ctx.drawImage(L.pic, S.x, S.y, S.w, S.h);
  else { ctx.strokeStyle = hexA(LVC.col, 0.07); ctx.lineWidth = 0.6; for (const c of L.cells) ctx.stroke(c.path); }
  ctx.lineWidth = 0.9;
  for (const c of L.cells) {
    const ph = ((c.d - wave) % 110 + 110) % 110, band = Math.max(0, 1 - Math.abs(ph - 55) / 30);
    if (band > 0) { ctx.strokeStyle = `hsla(${c.hue},90%,72%,${0.08 + band * 0.4})`; ctx.stroke(c.path); }
  }
  ctx.restore();
}
// B16: the stage's hex cells (centre distance, hue, outline path) and the faint lattice drawn once at the screen's resolution;
// made again only if the stage, the resolution or the (book-tinted) lattice colour changes
let LVC_LATTICE = null;
function lvcLattice() {
  const S = LVC.S, k = typeof RES === 'number' && RES > 0 ? RES : 1, base = hexA(LVC.col, 0.07);
  const col = typeof BT !== 'undefined' && BT.on && typeof btMap === 'function' ? btMap(base) : base;
  const key = [S.x, S.y, S.w, S.h, LVC.cx, LVC.cy, k, col].join('|');
  if (LVC_LATTICE && LVC_LATTICE.key === key) return LVC_LATTICE;
  const R = 11, hw = R * Math.sqrt(3), cells = [];
  let pic = null, g = null;
  try { pic = document.createElement('canvas'); pic.width = Math.max(1, Math.ceil(S.w * k)); pic.height = Math.max(1, Math.ceil(S.h * k)); g = pic.getContext('2d'); } catch (e) { pic = null; }
  if (g) { g.setTransform(pic.width / S.w, 0, 0, pic.height / S.h, -S.x * pic.width / S.w, -S.y * pic.height / S.h); g.strokeStyle = col; g.lineWidth = 0.6; } else pic = null;
  for (let row = 0, y = S.y; y < S.y + S.h + R; row++, y += R * 1.5) for (let x = S.x + (row % 2 ? hw / 2 : 0); x < S.x + S.w + hw; x += hw) {
    const d = Math.hypot(x - LVC.cx, y - LVC.cy), path = new Path2D();
    for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; path[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); }
    path.closePath();
    if (g) g.stroke(path);
    cells.push({ d, hue: (190 + d * 0.4) % 360, path });
  }
  return (LVC_LATTICE = { key, pic, cells });
}
function lvcMedal(x, y, L, ink) {
  const R = 21;
  ctx.fillStyle = 'rgba(10,6,20,0.85)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(LVC_V, 0.95); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(LVC_V, 0.45); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, R - 4, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r2 = i % 6 ? R - 1.6 : R - 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke(); }
  text('LEVEL', x, y - 6.5, LVC_VD, 5.5); text(String(L), x, y + 4, '#ffffff', L >= 100 ? 9 : L >= 10 ? 11 : 12);
}
// the whole tab
function drawLevelCards(game, m, now) {
  const pr = game.profile, rows = lvcRows(pr), R = rows[m.cur], c = R && R.c, found = rows.filter(r => r.c).length, S = LVC.S, ink = c ? lvcInk(c) : LVC.col;
  lvcStage(now);
  if (c && lvcBackShown(c)) {
    // turned over: its powers, big enough to read, in the middle of the stage
    const KB = LVC.back; drawCardFront(c, KB.x, KB.y, KB.w, KB.h, now, { detail: true });
    text('Tap the card or press B to turn it back', LVC.cx, S.y + S.h - 8, '#d8c8f0', 7);
    { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
    return;
  }
  // I2 (batch 5, 2026-11-27): a card not yet yours shows the Soul Altar's path to it here (lvcPath), so this tab is the one home
  const P0 = !c && R ? lvcPath(pr, R.th) : null;
  goldTitle(c ? (HS_NAMES[R.th] || cardName(c)) : P0 && P0.open && R ? (HS_NAMES[R.th] || 'Not found yet') : 'Not found yet', LVC.cx, S.y + 12, 12, now);
  // the chosen card, big, on its pedestal
  const K = LVC.card;
  if (c) {
    // (drawn at the size its words were laid out for, then shrunk as one picture: words never go below their readable
    // size, so drawn small they spilled out of the frame; the user: "words are out the frame")
    { const FW = 124, FH = 186; ctx.save(); ctx.translate(K.x, K.y); ctx.scale(K.w / FW, (K.h - 6) / FH); drawCardFront(c, 0, 0, FW, FH, now, { detail: true }); ctx.restore(); }
  } else { lvcInset(K.x + 8, K.y + 8, K.w - 16, K.h - 16, 6); text('? ? ?', LVC.cx, K.y + K.h / 2, '#8a8270', 12); }
  // the hand: every other level card along the bottom
  rows.forEach((r, i) => {
    if (i === m.cur) return;
    const C = lvcCell(i), slot = r.c && pr.lvSlot === r.c.uid;
    if (r.c) {
      drawTFCard(r.c, C.x, C.y, C.w, C.h, now, {});
      { const W = lvcWord('handLv', r.c, { s: `LV ${r.c.hl.lv || 1}`, col: slot ? '#ffd23f' : LVC.col }); text(W.s, C.x + C.w / 2, lvcLabelY(i), W.col, 6.5); }
      if (slot) { ctx.fillStyle = 'rgba(10,6,16,0.9)'; rrect(ctx, C.px - 15, C.y - 9, 30, 8, 3); ctx.fill(); text('IN SLOT', C.px, C.y - 5, '#ffd23f', 5.5); }
    } else { lvcInset(C.x, C.y, C.w, C.h, 4); text('?', C.px, C.y + C.h / 2, '#6a6458', 10); }
  });
  // left: the level medallion and the numbers
  const L0 = LVC.left;
  if (c) {
    const H = c.hl, L = H.lv || 1, slot = pr.lvSlot === c.uid;
    lvcMedal(L0.x + L0.w / 2, S.y + 50, L, ink);
    lvcPlate(L0.x, S.y + 76, L0.w, 24, 'kills', `KILLS TO LV ${L + 1}`, `${H.k || 0} / ${HSOUL.need(L)}`, '#f0e8d4');
    { const bx = L0.x + 28, bw = L0.w - 34, bar = Math.min(1, (H.k || 0) / HSOUL.need(L)); ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, S.y + 98, bw, 2, 1); ctx.fill(); ctx.fillStyle = LVC_V; rrect(ctx, bx, S.y + 98, Math.max(2, bw * bar), 2, 1); ctx.fill(); }
    { const W = lvcWord('power', c, { icon: 'power', label: 'POWER', val: `x${hsoulPow(L).toFixed(2)}`, col: '#d8c8f0' }); lvcPlate(L0.x, S.y + 104, L0.w, 24, W.icon, W.label, W.val, W.col); }
    { const W = lvcWord('slotVal', c, { s: slot ? 'IN THE LEVEL SLOT' : 'not equipped', col: slot ? '#ffd23f' : '#9a917c', slot }); lvcPlate(L0.x, S.y + 132, L0.w, 24, 'slot', 'SLOT', W.s, W.col); }
    lvcPlate(L0.x, S.y + 160, L0.w, 24, (x, y) => hsInfinity(x, y, 3.4, 0.9, '#7fe8ff'), H.reborn ? `REBORN · ${H.soldSouls} SOULS` : 'REBORN', H.reborn ? `${H.reborn}x · best LV ${H.best}` : 'not yet', H.reborn ? '#6affc0' : '#9a917c');
    { const W = lvcWord('grows', c, { s: 'Grows from kills while it is in the level slot', col: '#d8f4e8' }); text(W.s, LVC.cx, S.y + 189, W.col, 7); }
  } else if (P0) {
    // I2: how to win it, how close you are, its steps and its letter (from the Soul Altar, altar.js soulAltarPaths / lvmail.js)
    const cx0 = L0.x + L0.w / 2, how = P0.open ? P0.how : (P0.hint || 'A path not yet found'), lines = wrap(how, L0.w - 6, 7).slice(0, 4);
    lines.forEach((ln, i) => text(ln, cx0, S.y + 34 + i * 10, '#e8dcc8', 7));
    let y = S.y + 38 + lines.length * 10;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, L0.x + 10, y, L0.w - 20, 4, 2); ctx.fill();
    ctx.fillStyle = P0.ready ? '#ffd860' : LVC.col; rrect(ctx, L0.x + 10, y, Math.max(2, (L0.w - 20) * clamp(P0.f || 0, 0, 1)), 4, 2); ctx.fill();
    y += 12; text(P0.line, cx0, y, '#d8c8f0', fitSize(P0.line, L0.w, 7, 7)); y += 12;
    if (P0.open && P0.steps) for (const [d, s] of P0.steps.slice(0, 4)) { const str = `${d ? '✓' : '○'} ${s}`; text(str, L0.x + 4, y, d ? '#9ff0d0' : '#cfc2e8', 7, 'left'); y += 10; }
    if (typeof lvMailState === 'function' && R) { const ms = lvMailState(pr, R.th); text(`✉ ${ms.line}`, cx0, Math.max(y + 4, S.y + 178), ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#b8aed0', fitSize(`✉ ${ms.line}`, L0.w + 10, 7, 7)); }
  } else {
    text('Keep hunting:', L0.x + L0.w / 2, S.y + 70, '#bcae94', 7); text('this level card', L0.x + L0.w / 2, S.y + 82, '#bcae94', 7); text('is not yours yet', L0.x + L0.w / 2, S.y + 94, '#bcae94', 7);
  }
  // right: how many are found, the buttons, the Goddess's Heart
  const R0 = LVC.right;
  text(`${found} of ${rows.length} found`, R0.x + R0.w / 2, S.y + 38, '#d8c8f0', 7);
  if (c) for (const b of lvcButtons(pr, c, m)) lvcButton(b, now);
  { const AB = !c && R ? lvcAltarBtn(R) : null; if (AB) lvcButton(AB, now); }   // I2: the Soul Altar, for a card not yet yours
  { const HB = lvcHeartBtn(pr); if (HB) lvcButton({ label: "♥ Goddess's Heart", col: HEART.col, primary: true, x: HB.x, y: HB.y, w: HB.w, h: HB.h }, now); }
  text('They grow without end', R0.x + R0.w / 2, S.y + 168, LVC_VD, 7); text('sell one: reborn at LV 1', R0.x + R0.w / 2, S.y + 179, LVC_VD, 7);
  // the Souls burst after a sale (levelsell.js keeps it on m)
  const t = m.lsFx ? now - m.lsFx : 1e9;
  if (c && t < 1400) { const q = t / 1400; ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(LVC.cx, LVC.cy, 70 * (1 - q) + 10, 0, Math.PI * 2); ctx.stroke(); text(`+${m.lsFxN} Souls`, LVC.cx, LVC.cy - 30 - q * 20, LSELL.col, 10); ctx.restore(); }
  // the hint line of the book (drawInventory has none for this tab; A9: heart.js changes its words through lvcWord 'hint')
  { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
}

// ---- the tab in the book: ∞ LEVEL, right after CARDS (nine tabs now, a little narrower, HOME still last)
{
  INV_TABS.splice(INV_TABS.findIndex(t => t.id === 'cards') + 1, 0, { id: 'level', label: '∞ LEVEL', col: LVC.col });
  INV_TAB.w = 55; INV_TABS.forEach((t, i) => { t.x = INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap); });
  HOME_BTN.x = INV_TAB.x0 + INV_TABS.length * (INV_TAB.w + INV_TAB.gap); HOME_BTN.w = INV_TAB.w;
  // a click on the stage belongs to the tab: it is held while the book checks its equipment slots (which sit there on other
  // tabs), then given back to this tab, so heart.js's own clicked() checks on these buttons still work
  const ui = updateInventory;
  updateInventory = (game, m, ...a) => {
    LVC.rc = null;
    if (m && m.tab === 'level' && m.open == null && clicked(LVC.S.x, LVC.S.y, LVC.S.w, LVC.S.h)) { LVC.rc = true; mouse.click = false; }
    return ui(game, m, ...a);
  };
  const ub = updateBagTab;
  updateBagTab = (game, m, ...a) => { if (m.tab !== 'level') return ub(game, m, ...a); if (LVC.rc) { mouse.click = true; LVC.rc = null; } return updateLevelCards(game, m); };
  const db = drawBagPage;
  drawBagPage = (game, m, now, ...a) => m.tab === 'level' ? drawLevelCards(game, m, now) : db(game, m, now, ...a);
  const de = drawEquipPage;
  drawEquipPage = (game, m, ...a) => m.tab === 'level' ? undefined : de(game, m, ...a);
  // (drawInventory's own hint line knows no 'level' tab: it would read "undefined", so it is left out)
  const di = drawInventory;
  drawInventory = (game, m, ...a) => {
    if (!m || m.tab !== 'level') return di(game, m, ...a);
    const t0 = text; text = (s, ...b) => typeof s === 'string' && s.startsWith('undefined   ·') ? undefined : t0(s, ...b);
    try { return di(game, m, ...a); } finally { text = t0; }
  };
}

// ---- the CARDS grid and the DECK page (its card strip, the spell picker and the Magic Circuit's list) no longer hold level
// cards (2026-11-27, the user: "i shouldnt be able to equip level cards here"); the card popup reads the same list
{
  const base = cardStacks;
  cardStacks = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'inv' && (M.tab === 'cards' || M.tab === 'deck') ? L.filter(st => !(st.c && st.c.hl)) : L; };
}

// ---- THE LEVEL CARD TAKES NO DECK PLACE (2026-11-27, the user chose "free the place"). The equipped level card still sits in
// pr.deck (its kills, passives and kind cards all look there: hollowsoul.js, thankyoukind.js, heart.js, lvslot.js), but:
//   - it is always kept LAST in pr.deck (lvNormalize, below),
//   - the deck holds one more card while it is there (A9: DECK_GROW.bonus, deckplus.js, gives the +1),
//   - the Magic Circuit never sees it: while the circuit updates or draws, pr.deck is the deck without it, and it goes back
//     on the end afterwards (a save in between puts it back first, so the save is whole).
const LVD = { off: 0, force: 0, hidden: null };
const lvdIn = pr => !!(pr && pr.deck && pr.deck.some(u => lvIsLevel(pr, u)));
// A9: the explicit bonus hook in place of a getter on DECK_GROW.base (it reads the playing hero, as the getter did)
DECK_GROW.bonus = () => { const pr = window.GAME && GAME.profile; return !LVD.off && (LVD.force || lvdIn(pr)) ? 1 : 0; };
function lvdLast(pr) {
  if (!pr || !pr.deck) return;
  const lv = pr.deck.filter(u => lvIsLevel(pr, u)); if (!lv.length || pr.deck[pr.deck.length - 1] === lv[lv.length - 1] && lv.length === 1) return;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u)).concat(lv);
}
{
  const base = lvNormalize;
  lvNormalize = pr => {
    if (pr && LVD.hidden && pr.deck && !pr.deck.includes(LVD.hidden)) pr.deck.push(LVD.hidden);
    const r = base(pr); lvdLast(pr); return r;
  };
  // equipping one makes room for itself: the deck may hold one more while it does
  const eq = lvEquip;
  lvEquip = (...a) => { LVD.force++; try { return eq(...a); } finally { LVD.force--; } };
}
function lvdHide(pr, fn) {
  const u = pr && pr.deck && pr.deck.find(x => lvIsLevel(pr, x)); if (!u || LVD.hidden) return fn();
  pr.deck = pr.deck.filter(x => x !== u); LVD.hidden = u; LVD.off++;
  try { return fn(); } finally {
    LVD.off--; LVD.hidden = null;
    const d = (pr.deck || []).filter(x => x !== u); if (!pr.lvSlot || pr.lvSlot === u) { d.push(u); pr.lvSlot = u; } pr.deck = d;
  }
}
{
  const uc = updateCircuit;
  updateCircuit = (game, m, ...a) => lvdHide(game.profile, () => uc(game, m, ...a));
  const dc = drawCircuit;
  drawCircuit = (game, m, ...a) => lvdHide(game.profile, () => dc(game, m, ...a));
}

// ---- the Fusion Altar's card grid leaves level cards out too (2026-11-27, the user: "level card shouldn't be in this menu";
// they could never be fused or fed, a pick only said so)
{
  const base = sortedCards;
  sortedCards = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'fusion' ? L.filter(c => !(c && c.hl)) : L; };
}

;
// ==== js/levelcast.js ====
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
const LCAST = { cut: 1100, slide: 180, fade: 220, near: 300, cut0: null,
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
  const C = LCAST.cut0; if (!C) return;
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
// K11: in the arena (duels and training) the level slot does not cast (lvslot.js only casts in the world scene): say so
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const g = window.GAME;
    try { if (g && g.scene === 'arena' && !g.menu && w === g.world && w.player && hit(LV.key, LV.key2) && lvCard(g.profile)) lcWhy('level cards rest during arena fights'); } catch (e) {}
    return base(w, dt, inputFor);
  };
}

;
// ==== js/bossreach.js ====
'use strict';
// A SWORD ALWAYS REACHES A BIG BOSS (2026-11-27, the user: "can't hit bear", the week's Ember Lord at a cliff edge; then BUILD
// IT). Plateaus (plateaus.js platApart) stop a blade between a fighter up on a plateau and one below its cliff, judged by the
// point each stands on. A big boss (scale 1.5 or more: the season Lords, raid bosses, Guardians) is drawn so large that its body
// covers the edge while its standing point is on the other level, so every swing was thrown away. For a big boss the cliff rule
// is lifted: if your blow reaches its body, it lands. Ordinary monsters keep the rule.
{
  const base = platApart;
  const big = o => !!(o && o.boss && (o.scale || 1) >= 1.5);
  platApart = (a, b) => (big(a) || big(b) ? false : base(a, b));
}

;
// ==== js/housemail.js ====
'use strict';
// A MAILBOX AT HOME (2026-11-27, the user chose "a mailbox at your house": mail lived only on the hub, so rewards sent there
// were missed). A little mailbox stands beside your Hearthvale house (see below for its look); Enter beside
// it opens the Mailbox (mail.js). And while unread mail waits, a small "✉ Mail" pill sits on the HUD under the quest tracker
// (click or tap it), out in the world too.
// (2026-11-27, the user: "on the left of the house and further up along side the wall", "doesnt blend with game", then
// picked option C, "the letter logo replaces the ! icon and chikens walk by it more when you got mail", "remove the red
// thing"): the mailbox is the game's own grey notice post (object frame 681) left of the house against the white wall, its
// "!" painted out and a little letter icon in its place: grey with no mail, the post's own blue while mail waits. No flag.
// While mail waits, a few chickens (the farm's own chicken sprites, animals.js drawAnimal) wander over and peck around it;
// once the mail is read they wander off again. They are only for looks (not led, not counted).
const HMAIL = { dx: -52, dy: -15, near: 30, pill: { x: VW - 84, y: 70, w: 78, h: 14 }, col: '#ffe9a8', frame: '681', hens: 3, roam: 26, walk: 15 };
function hmailSpot() {
  const L = typeof townDoors === 'function' ? townDoors() : null; if (!L) return null;
  const d = L.find(o => o.key === 'home' && o.town == null); return d ? { x: d.x + HMAIL.dx, y: d.y + HMAIL.dy } : null;
}
const hmailWaiting = game => typeof mailCount === 'function' && game.profile ? mailCount(game) : 0;
const hmailHere = w => !!(w && w.overworld && !w.interior && !w.rift && !w.cave);
// the post with the letter icon, made once from the object atlas (lit: the post's own blues; else greys)
const HMPOST = { on: null, off: null };
function hmailPost(lit) {
  const key = lit ? 'on' : 'off'; if (HMPOST[key]) return HMPOST[key];
  const O = D.objects, f = O && O.frames[HMAIL.frame], im = O && img(O.img); if (!f || !im || !im.complete || !im.naturalWidth) return null;
  const s = document.createElement('canvas'); s.width = f[2]; s.height = f[3]; const c = s.getContext('2d');
  c.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
  try { for (let y = 3; y <= 10; y++) { const px = c.getImageData(6, y, 1, 1).data; c.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; c.fillRect(7, y, 2, 1); } } catch (e) {}
  const K = lit ? '#04467a' : '#282824', L = lit ? '#6bcff7' : '#96968c', M = lit ? '#089ed6' : '#64645e';
  c.fillStyle = K; c.fillRect(4, 5, 8, 6); c.fillStyle = L; c.fillRect(5, 6, 6, 4); c.fillStyle = M;
  for (const [x, y] of [[5, 6], [6, 7], [7, 8], [8, 8], [9, 7], [10, 6]]) c.fillRect(x, y, 1, 1);
  HMPOST[key] = { c: s, ox: f[4], oy: f[5] }; return HMPOST[key];
}
// the visiting chickens: each walks to a spot near the post, pecks a while, picks another; with no mail they walk away and go
const HHENS = { list: [], last: 0 };
function hmailHens(S, mail, now) {
  const dt = Math.min(100, now - (HHENS.last || now)); HHENS.last = now; const L = HHENS.list, R = HMAIL.roam;
  const pick = () => ({ x: S.x - R + Math.random() * (R + 8), y: S.y + 4 + Math.random() * 14 });   // (west of the post, clear of the house wall)
  if (mail && L.length < HMAIL.hens && Math.random() < dt / 1500) {
    const g = pick();
    L.push({ k: 'chicken', x: S.x - 70, y: S.y + 10 + Math.random() * 10, act: 'walk', t: 0, dir: 3, goal: g, wait: 0 });
  }
  for (const A of L) {
    A.t += dt;
    if (!mail && !A.leave) { A.leave = true; A.goal = { x: S.x - 90, y: A.y + 6 }; A.act = 'walk'; }
    if (A.act === 'eat') { if ((A.wait -= dt) <= 0) { A.goal = pick(); A.act = 'walk'; } continue; }
    const vx = A.goal.x - A.x, vy = A.goal.y - A.y, d = Math.hypot(vx, vy), st = HMAIL.walk * dt / 1000;
    if (d <= st) { A.x = A.goal.x; A.y = A.goal.y; if (A.leave) { A.gone = true; continue; } A.act = 'eat'; A.t = 0; A.wait = 1800 + Math.random() * 3200; continue; }
    A.x += vx / d * st; A.y += vy / d * st; A.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : (vy > 0 ? 2 : 0);
  }
  HHENS.list = L.filter(A => !A.gone);
}
// the post and its chickens go into the world's depth-sorted list (beside the farm animals, world.js drawAnimals), so the
// hero walks in front of or behind them like anything else; the chickens move and the prompt is drawn in drawWorld
{
  const da = drawAnimals;
  drawAnimals = (w, cam, vw, vh, items) => {
    const r = da(w, cam, vw, vh, items), G = window.GAME;
    if (!G || !hmailHere(w) || G.world !== w || !items) return r;
    const S = hmailSpot(); if (!S || S.x < cam.x - 100 || S.x > cam.x + vw + 100 || S.y < cam.y - 40 || S.y > cam.y + vh + 60) return r;
    const post = hmailPost(hmailWaiting(G) > 0);
    if (post) items.push({ y: S.y, draw: () => { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(post.c, Math.round(S.x + post.ox), Math.round(S.y + post.oy)); ctx.imageSmoothingEnabled = sm; } });
    for (const A of HHENS.list) items.push({ y: A.y, draw: () => drawAnimal(A) });
    return r;
  };
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now), G = window.GAME; cam = (world && world.cam) || cam;
    if (!G || !hmailHere(world) || G.world !== world || !cam) return r;
    const S = hmailSpot(); if (!S) return r;
    const Z = world.zoom || ZOOM, sx = (S.x - cam.x) * Z, sy = (S.y - cam.y) * Z; if (sx < -140 || sx > VW + 140 || sy < -100 || sy > VH + 100) { HHENS.list.length = 0; return r; }
    const n = hmailWaiting(G);
    hmailHens(S, n > 0, typeof now === 'number' ? now : performance.now());
    const p = world.player;
    if (p && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && !G.menu) text(n ? `Enter: Mailbox (${n})` : 'Enter: Mailbox', sx, sy - 30 * Z, HMAIL.col, 7);
    return r;
  };
}
// Enter beside it opens the Mailbox
{
  const ti = townInteract;
  townInteract = (game, w) => {
    const S = hmailSpot(), p = w && w.player;
    if (S && p && hmailHere(w) && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && typeof mailMenu === 'function') { game.openMenu(mailMenu()); return true; }
    return ti(game, w);
  };
}
// the HUD pill while unread mail waits (taken before the world reads the click, so it doesn't also swing a sword)
function hmailPillShown(game) { return !!(game && game.scene === 'world' && !game.menu && game.world && hmailWaiting(game) > 0); }
{
  const base = drawTowerPill;
  drawTowerPill = (game, now) => {
    const r = base(game, now); if (!hmailPillShown(game)) return r;
    hudPill(HMAIL.pill, HMAIL.col, `✉ Mail (${hmailWaiting(game)})`, '#fff4d8');
    return r;
  };
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, P = HMAIL.pill;
    if (G && hmailPillShown(G) && clicked(P.x, P.y, P.w, P.h) && typeof mailMenu === 'function') { mouse.click = false; G.openMenu(mailMenu()); return; }
    return uw(dt);
  };
}

;
// ==== js/appbridge.js ====
'use strict';
// THE ANDROID APP'S BRIDGE (2026-11-27, from the improvement list, F1-F3). Only acts inside the Capacitor app; on the website
// and on the PC nothing here changes anything.
//   F1  the phone's BACK button acts as Esc (BACK in menus, the pause menu in play); on the title screen a second press within
//       2 s quits. Needs the @capacitor/app plugin in android_app (until it is added, Android's default runs: the app closes).
//   F2  EXPORT SAVE in the app: with @capacitor/filesystem + @capacitor/share the save file is written and the share sheet
//       opens; without them the save is copied to the clipboard instead (an <a download> does nothing in the app).
//   F3  the game saves when the app goes to the background (appStateChange; also visibilitychange as before).
const APPB = (() => { try { return window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform(); } catch (e) { return false; } })();
// The app's pages aren't bundled, so Capacitor.Plugins stays empty: a plugin is reached through the native bridge itself
// (nativePromise / nativeCallback), when the APK carries it (its name is in Capacitor.PluginHeaders).
const appPlugin = n => {
  if (!APPB || !window.Capacitor) return null;
  if (Capacitor.Plugins && Capacitor.Plugins[n]) return Capacitor.Plugins[n];
  const H = Capacitor.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === n) || typeof Capacitor.nativePromise !== 'function') return null;
  return new Proxy({}, { get: (o, m) => m === 'then' ? undefined
    : m === 'addListener' ? (ev, cb) => Capacitor.nativeCallback(n, 'addListener', { eventName: ev }, cb)
    : opts => Capacitor.nativePromise(n, m, opts || {}) });
};
if (APPB) {
  const App = appPlugin('App');
  if (App && App.addListener) {
    let quitAt = 0;
    App.addListener('backButton', () => {
      // (F6: with the guide open, BACK closes it first)
      if (GUIDEV.el) { appGuideClose(); return; }
      const G = window.GAME; if (!G) return;
      if (G.scene === 'title' && !G.menu) {
        const t = performance.now(); if (t - quitAt < 2000 && App.exitApp) { App.exitApp(); return; }
        quitAt = t; if (G.toast) G.toast('Press back again to quit', '#c9c1a8'); return;
      }
      pressed.add('Escape'); keys.add('Escape'); setTimeout(() => keys.delete('Escape'), 60);
    });
    App.addListener('appStateChange', st => {
      if (!st || st.isActive) return;
      if (window.GAME && GAME.profile && GAME.save) { try { GAME.save(); } catch (e) {} }
      // (F5: the queued save lands now, and the app's own copy with it)
      try { saveFlush(); } catch (e) {}
      try { saveMirrorQueue(true); } catch (e) {}
    });
  }
  // F2: EXPORT SAVE
  if (typeof sfExport === 'function') {
    const base = sfExport;
    sfExport = async () => {
      const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
      if (GAME.profile) GAME.save();
      const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      // (D5: the same compact save file as on the PC, savefile.js sfFileText)
      const file = `zenonia_${name}_lv${pr.lv}_${stamp}.json`, body = sfFileText(pr);
      const FS = appPlugin('Filesystem'), SH = appPlugin('Share');
      if (FS && SH) {
        try {
          const r = await FS.writeFile({ path: file, data: body, directory: 'CACHE', encoding: 'utf8' });
          await SH.share({ title: 'Zenonia save', text: 'My Zenonia hero', url: r.uri, dialogTitle: 'Keep your save somewhere safe' });
          GAME.toast(`Saved ${file}`, '#8fffb0'); return;
        } catch (e) { console.warn('app export', e); }
      }
      try { await navigator.clipboard.writeText(body); GAME.toast('Your save is copied: paste it into a note or a message to keep it safe', '#8fffb0'); }
      catch (e) { GAME.toast('This phone would not copy the save', '#ff8a8a'); }
    };
  }
}
// F5 (2026-11-27): THE APP'S OWN COPY OF THE SAVE. In the app the save is also written to the app's private storage with the
// Filesystem plugin (Directory DATA: zenonia_save.json, and every 10 minutes zenonia_save_prev.json too), which Android's own
// backup covers and the WebView's storage being cleared does not touch. At most every SAVEMIRROR.gap ms, and at once when the app
// goes to the background. At start-up, when the browser storage has no save, main.js appFileRestore brings it back.
// Fed only by real saves: it wraps saveGame, so a co-op guest's or a test's stubbed save (GAME.save, window.saveGame) never
// reaches it, and nothing is written while another hero is being put in place (sfUse, GET HERO). Inert outside the app.
// J4: each hero slot has its own pair of files (main.js APP_SAVE: zenonia_save.json for slot 1, zenonia_save_s2.json for slot 2...).
const SAVEMIRROR = { gap: 30000, last: 0, timer: null, json: null, busy: false, prevAt: 0, prevGap: 600000, fs: APPB ? appPlugin('Filesystem') : null };
const saveMirrorBlocked = () => { const G = window.GAME; return !G || !!G.heroMoving || (typeof heroMovedAway === 'function' && heroMovedAway()); };
function saveMirrorWrite() {
  SAVEMIRROR.timer = null;
  const json = SAVEMIRROR.json; if (!json || !SAVEMIRROR.fs || SAVEMIRROR.busy) return Promise.resolve(false);
  SAVEMIRROR.json = null;
  if (saveMirrorBlocked()) return Promise.resolve(false);
  SAVEMIRROR.busy = true; SAVEMIRROR.last = Date.now();
  const t = Date.now(), prev = t - SAVEMIRROR.prevAt > SAVEMIRROR.prevGap, opt = path => ({ path, data: json, directory: 'DATA', encoding: 'utf8' });
  return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.file))
    .then(() => { SAVEMIRROR.okAt = Date.now(); if (prev) { SAVEMIRROR.prevAt = t; return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.prev)); } })
    // (a failed write is tried again later, unless a newer save is already waiting)
    .then(() => true, e => { console.warn('App save copy failed', e); if (!SAVEMIRROR.json) SAVEMIRROR.json = json; return false; })
    .then(ok => { SAVEMIRROR.busy = false; if (SAVEMIRROR.json) saveMirrorQueue(document.hidden); return ok; });
}
function saveMirrorQueue(now) {
  if (!SAVEMIRROR.fs || !SAVEMIRROR.json) return;
  if (now) { clearTimeout(SAVEMIRROR.timer); SAVEMIRROR.timer = null; saveMirrorWrite(); return; }
  if (SAVEMIRROR.timer || SAVEMIRROR.busy) return;
  SAVEMIRROR.timer = setTimeout(saveMirrorWrite, Math.max(0, SAVEMIRROR.gap - (Date.now() - SAVEMIRROR.last)));
}
if (SAVEMIRROR.fs) {
  const sg = saveGame;
  saveGame = s => {
    const ok = sg(s);
    // (the text core.js has just written, reused; also when the browser storage was full, when this copy matters most)
    try { if (typeof sfOk !== 'function' || sfOk(s)) { SAVEMIRROR.json = SAVEQ.obj === s && SAVEQ.json ? SAVEQ.json : saveJson(s); saveMirrorQueue(document.hidden); } } catch (e) {}
    return ok;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveMirrorQueue(true); });
}
// F6 (2026-11-27): THE SCREEN SLEEPS IN IDLE MENUS. The app kept the screen on all the time (MainActivity FLAG_KEEP_SCREEN_ON).
// Now it stays on only in play (the world or the arena with no menu open), in the few screens that play by themselves (a Layer
// scene, a summon, the credits) and while online with a friend; on the title, the hub and in menus the phone's own screen
// timeout applies again. Through the app's own ZenAwake plugin (MainActivity.java); an older APK without it keeps the screen on.
const AWAKE = { on: null, plug: APPB ? appPlugin('ZenAwake') : null, menus: new Set(['layerscene', 'gacha', 'credits']) };
if (AWAKE.plug) setInterval(() => {
  const G = window.GAME;
  const want = !!G && !document.hidden && !GUIDEV.el && (!!G.net || (!G.menu && (G.scene === 'world' || G.scene === 'arena')) || (!!G.menu && AWAKE.menus.has(G.menu.type)));
  if (want === AWAKE.on) return;
  AWAKE.on = want;
  try { Promise.resolve(AWAKE.plug.keep({ on: want })).catch(() => { AWAKE.on = null; }); } catch (e) { AWAKE.on = null; }
}, 1000);
// F6: THE GUIDE IN THE APP. The guide (the website's play/guide/, not copied into the APK) opened in "a new tab", which
// the app does not have. In the app it now opens over the game in a frame, with a CLOSE button (the phone's BACK closes it too).
const GUIDEV = { el: null, at: 0 };
function appGuideOpen(url) {
  if (GUIDEV.el) return;
  // (the guide is not inside the APK, to keep it small: the website's copy, play/guide/, is opened in the frame)
  if (window.ZCH_SITE) url = String(window.ZCH_SITE).replace(/\/?$/, '/') + 'play/' + String(url).replace(/^\.\//, '');
  if (navigator.onLine === false && window.GAME && GAME.toast) { GAME.toast('The guide needs the internet', '#c9c1a8'); return; }
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0c0f16;';
  const fr = document.createElement('iframe'); fr.src = url; fr.title = 'Guide';
  fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#0c0f16;';
  const x = document.createElement('button'); x.textContent = 'CLOSE';
  x.style.cssText = 'position:absolute;z-index:1;right:max(10px, env(safe-area-inset-right));top:max(8px, env(safe-area-inset-top));font:700 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;' +
    'padding:8px 14px;border-radius:10px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.92);color:#ffe9a8;';
  x.addEventListener('click', e => { e.stopPropagation(); appGuideClose(); });
  // (a tap on the guide is not a tap on the game)
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart']) box.addEventListener(ev, e => e.stopPropagation());
  box.append(fr, x); document.body.appendChild(box); GUIDEV.el = box;
  try { if (typeof TOUCH !== 'undefined' && TOUCH.releaseAll) TOUCH.releaseAll(); } catch (e) {}
}
function appGuideClose() { if (GUIDEV.el) { GUIDEV.el.remove(); GUIDEV.el = null; } }
if (APPB) {
  const wo = window.open;
  window.open = function (url) {
    if (typeof url === 'string' && /^(\.\/)?guide\//.test(url)) { GUIDEV.at = performance.now(); appGuideOpen(url); return null; }
    return wo.apply(window, arguments);
  };
  // (the menus then say 'The guide opened in a new tab': not in the app)
  if (window.GAME && typeof GAME.toast === 'function') {
    const t0 = GAME.toast;
    GAME.toast = function (str) { if (str === 'The guide opened in a new tab' && performance.now() - GUIDEV.at < 1000) return; return t0.apply(this, arguments); };
  }
}
;
//# sourceMappingURL=zch_21.js.map
