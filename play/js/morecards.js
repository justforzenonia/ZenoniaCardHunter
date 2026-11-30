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
// (2026-11-30: was tintCanvas, which replaced caves.js tintCanvas(src, col) and froze the dark teleporter, rifts, raids, the tower and tinted homes)
function tintSheetCanvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// one step of the palette being coloured; returns [pixels worked, the canvas drawn into, the finished sheet or null]
function tintUnit(Pt, B, im) {
  const P = TINT.pad, W = Pt.W, H = Pt.H;
  let J = Pt.J;
  if (!J) { const [a, ga] = tintSheetCanvas(W, H); J = Pt.J = { a, ga, fi: 0, pi: 0, y: 0, src: null, dst: null, g: null }; }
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
  if (!J.dst) [J.dst, J.g] = tintSheetCanvas(W, H);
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
      const [a, ga] = tintSheetCanvas(Pt.W, Pt.H);
      B.frames.forEach((r, i) => { if (r) ga.drawImage(im, r[0], r[1], r[2], r[3], Pt.cells[i][0] + P, Pt.cells[i][1] + P, r[2], r[3]); });
      const [c1, g] = tintSheetCanvas(Pt.W, Pt.H); g.filter = f; g.drawImage(a, 0, 0); c = c1;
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
