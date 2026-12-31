'use strict';
// THE THREE GOLD LEVEL CARDS (2026-12-28, the user: "the first ever gold level cards, focuses on hitting alot to enhance the Zspark, 3 new level
// card will be focused on enhancing damage or adding effects to spark"; ABYSS_PLAN.md C1 C2 C3). Sold by the goddess on the Abyss Tower's merchant
// floors for Abyssal Jewels. Each changes what a spark chain does while it sits in the level slot, and its cast (key 4) turns that up for some seconds.
//   gcuts THE THOUSAND CUTS: every spark adds cuts, every 5th hit lands a free one  cast: a second cut follows each hit, then the marks burst
//   gecho THE GOLDEN ECHO: after Z DAMAGE the cuts jump on, or back to a lone foe   cast: a bell's ring; a spark on one foe in it is on all of them
//   gendz THE ENDLESS Z: the Z fills again behind the first, three in all          cast: the chain can't end, three Zs light up and drop on the foe
// (2026-12-30, round two: the casts, their pictures, the small passives and the Layer and Ki twists are in goldcast.js, loaded after zspark.js)
// Also here: skMods, everything that makes a hero's sparks better (these cards, the Goldspark gear, the dog, the tower's blessings), for zspark.js.
const GOLDC = {
  order: ['gcuts', 'gecho', 'gendz'],
  gcuts: { z: 0, sp: 'gdcuts', name: 'The Thousand Cuts', short: 'Thousand Cuts', col: '#ff9a4a', el: 'fire', sig: 'frenzy', trait: 'Sharp Edge', what: 'more cuts for every spark, free cuts', ms: E => (E >= 5 ? 7000 : 5000), notes: [659, 784, 988] },
  gecho: { z: 1, sp: 'gdecho', name: 'The Golden Echo', short: 'Golden Echo', col: '#6ac8ff', el: 'holy', sig: 'crit', trait: 'Ripple', what: 'Z DAMAGE echoes on', ms: E => (E >= 5 ? 7000 : 6000), notes: [523, 784, 1047] },
  gendz: { z: 0.5, sp: 'gdendz', name: 'The Endless Z', short: 'Endless Z', col: '#c890ff', el: 'dark', sig: 'brutal', trait: 'No Last Page', what: 'the Z fills again and again', ms: E => (E >= 5 ? 7000 : 5000), notes: [440, 659, 880] },
  cd: 30000, mp: 30, ring: 125,   // (z: how much stronger Z DAMAGE is from level 1)
};
{
  const DESC = {
    gcuts: ['For 5 s a second cut follows every hit; then all the marks burst open', 'Thousand Cuts: a second cut follows every hit.'],
    gecho: ['A golden ring rings like a bell for 6 s: its waves strike, and a spark on one foe inside is on all of them', 'Golden Echo: a ring that shares your sparks with every foe in it.'],
    gendz: ['For 5 s your chain cannot end; your hits light three Zs, then they drop on the foe', 'Endless Z: your hits light three Zs that drop on the foe.'],
  };
  const copy = (F, to) => JSON.parse(JSON.stringify(F).split('_chain_').join(`_${to}_`));
  for (const th of GOLDC.order) {
    const C = GOLDC[th];
    SPECIES[C.sp] = { name: C.name, raid: true, hp: 400, dmg: 30, spd: 30, sig: C.sig, trait: C.trait, spell: { n: C.name, a: 'nova', el: C.el, fx: FX.HOLY, icon: 31, sx: C.sp, mp: GOLDC.mp, cd: GOLDC.cd, always: true, d: DESC[th][0], short: DESC[th][1] } };
    HS_NAMES[th] = C.name; HS_SHORT[th] = C.short; HS_SPECIES[th] = C.sp;
    HS_INK[th] = { top: '#fff6c8', mid: '#ffcf3a', line: '#2a1600' };
    HS_PANEL[th] = { edge: ['#140a00', '#fff0a0', '#ffcf3a', C.col, '#241400'], fill: '#1c1206' };
    HS_FOOT[th] = () => C.what;
    HS_FRAMES[th] = copy(HS_FRAMES.chain, th); HS_FRAMES[th].big.ink = '#fff4d0'; HS_FRAMES[th].big.soft = '#f0d890';
    for (const z of ['card', 'mini']) { const A = `assets/${z}_frame_chain_pixel.png`, B = `assets/${z}_frame_${th}_pixel.png`; if (HS_HOLE[A]) HS_HOLE[B] = HS_HOLE[A].slice(); if (HS_BAR[A]) HS_BAR[B] = HS_BAR[A].slice(); }
    if (typeof LCAST === 'object') LCAST.theme[th] = { col: '#ffd23f', light: '#fff4c8', notes: C.notes };
    if (typeof LCOMBO === 'object') LCOMBO.ki[th] = 25;
    if (typeof SALT === 'object') { SALT.order.push(th); SALT.short[th] = C.short; }
    if (typeof LVMAIL === 'object') LVMAIL.from[th] = 'The goddess of the Abyss';
  }
}
setTimeout(function gdArt() { let ok = true; for (const th of GOLDC.order) { const sp = GOLDC[th].sp; if (!D.monsters[sp]) { if (D.monsters['024']) D.monsters[sp] = D.monsters['024']; else ok = false; } } if (!ok) setTimeout(gdArt, 400); }, 0);
setTimeout(function gdLvb() { if (typeof LVB !== 'object') { setTimeout(gdLvb, 300); return; } for (const th of GOLDC.order) { LVB.dps[th] = 0.6; LVB.bonus[th] = ['Golden edge', { gcuts: 'always on: Z DAMAGE +2% for each level after 1', gecho: 'always on: Z DAMAGE x2, +2% for each level', gendz: 'always on: Z DAMAGE +50%, +2% for each level' }[th]]; const S = HS_POWER_SETS[th], B = LVB.bonus[th]; if (S && !S.some(r => r[1] === B[0])) S.unshift([1, B[0], B[1], null, 0]); } }, 0);
// (2026-12-30: the Soul Altar had no path for these three, so its page threw an error on every frame from the first one on)
if (typeof soulAltarPaths === 'function') { const base = soulAltarPaths; soulAltarPaths = pr => { const out = base(pr);
  for (const th of GOLDC.order) { const o = hsOwned(pr, th); out[th] = { open: true, how: 'Sold by the goddess on the merchant floors of the Abyss Tower, for Abyssal Jewels', steps: [[o, 'Buy it from her with Abyssal Jewels']], line: o ? 'yours' : 'waiting in the Abyss Tower', f: o ? 1 : 0 }; }
  return out; }; }
// (each level's gift, by the old wake levels 1, 3, 5, 7, 10: lvbalance.js moves them to levels 1 to 5)
// (one line on the card's back holds about 46 letters)
HS_LADDERS.gcuts = [[1, 'More and more'], [3, 'Sharper'], [5, 'Longer hands'], [7, 'Quick blade'], [10, 'A thousand']];
HS_POWER_SETS.gcuts = [
  [1, 'More and more', 'every spark +5 cuts; every 5th hit a free cut', null, 0], [1, 'Key 4', '5 s: a second cut on each hit, then a burst', null, 0],
  [3, 'Sharper', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Longer hands', 'its cast lasts 7 s', null, 0], [7, 'Quick blade', '8 cuts a spark, a free cut every 4th hit', null, 0], [10, 'A thousand', 'up to three times as many cuts', null, 0]];
HS_LADDERS.gecho = [[1, 'Echo'], [3, 'Clear tone'], [5, 'Long ring'], [7, 'Five voices'], [10, 'Loud echo']];
HS_POWER_SETS.gecho = [
  [1, 'Echo', 'jumps to 3 foes at 40%; alone, it comes back', null, 0], [1, 'Key 4', '6 s: a ring that strikes and shares sparks', null, 0],
  [3, 'Clear tone', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Long ring', 'the ring stays 7 s', null, 0], [7, 'Five voices', 'the cuts jump to 5 foes', null, 0], [10, 'Loud echo', 'the echo hits at 60% strength', null, 0]];
HS_LADDERS.gendz = [[1, 'Again'], [3, 'Deep ink'], [5, 'Unbroken'], [7, 'Second wind'], [10, 'No last page']];
HS_POWER_SETS.gendz = [
  [1, 'Again', '3 fast Zs, 50% more each; all full: they hit', null, 0], [1, 'Key 4', '5 s: hits light three Zs, then they drop', null, 0],
  [3, 'Deep ink', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Unbroken', 'its cast lasts 7 s', null, 0], [7, 'Second wind', 'each new Z heals 3% of your HP', null, 0], [10, 'No last page', 'each Z is 70% more, the drops hit harder', null, 0]];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (!s || !c || !c.hl) return s; const C = GOLDC[hsTheme(c)]; if (C && C.sp === c.sp) { s.name = C.name; s.el = C.el; s.cd = GOLDC.cd; } return s; }; }
{ const base = cardPassives; cardPassives = c => {
  const th = c && GOLDC.order.find(t => GOLDC[t].sp === c.sp), set = th && GKP[th];
  return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
}; }

// ---- the casts. What is running is kept per hero (yours apart from the hero object, which is made again whenever your stats change)
const GDK = {}, gdKey = h => (window.GAME && GAME.world && h === GAME.world.player ? GDK : h);
const gdOn = (h, th) => { const G = h && gdKey(h).goldK; return !!G && G.th === th && G.t < G.dur && !G.over && (!G.mine || G.w === GAME.world); };   // (it ends with the place it was cast in)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const th = sp && GOLDC.order.find(t => GOLDC[t].sp === sp.sx); if (!th) return base(world, a, sp, link, boost);
    gkCast(world, a, th, sp.hlv || 1); a.castLen = 420;   // (goldcast.js)
    world.spellName = { str: GOLDC[th].name.toUpperCase(), col: '#ffd23f', t: 2000, team: a.team, big: true };
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
// ---- EVERYTHING THAT MAKES A HERO'S SPARKS BETTER, added up (zspark.js SK0 tells what each part is)
function skMods(world, h) {
  const pr = h.skp || (window.GAME && GAME.world && h === GAME.world.player ? GAME.profile : null), S = Object.assign({}, SK0); if (!pr) return S;
  let dmg = 1;
  const c = typeof lvCard === 'function' ? lvCard(pr) : null, th = c && hsTheme(c);
  if (GOLDC[th] && GOLDC.order.includes(th)) {
    const L = c.hl.lv || 1, E = typeof lvEff === 'function' ? lvEff(L) : L; dmg += GOLDC[th].z + 0.02 * (L - 1) + (E >= 3 ? 0.1 : 0);
    if (th === 'gcuts') { S.extra = E >= 7 ? 8 : 5; S.most = E >= 10 ? 3 : 2; S.nth = E >= 7 ? 4 : 5; S.nthK = 0.4; }
    else if (th === 'gecho') { S.echo = E >= 7 ? 5 : 3; S.echoK = E >= 10 ? 0.6 : 0.4; }
    else { S.zs = 3; S.fast = true; S.more = E >= 10 ? 0.7 : 0.5; S.refill = E >= 7 ? 0.03 : 0; }
  }
  const W = gsWorn(pr);
  if (W.n) {
    if (W.weapon) dmg += 0.25; if (W.head) S.end += 500; if (W.body) S.shield += 0.08; if (W.boots) S.run = 0.015; if (W.accessory) S.crit += 12; if (W.trinket) S.full -= 1;
    if (W.n >= 2) S.cuts += 0.1; if (W.n >= 4) S.burn = 0.15; if (W.n >= 6) { S.foes += 4; S.cap *= 4 / 3; }
  }
  if (typeof petSpark === 'function') dmg += petSpark(pr, S);   // (the dog's Spark tree: pet.js)
  const B = world && world.rift && world.rift.tower && world.rift.bl;   // (the tower's blessings: abyss.js)
  if (B) { if (abHas(world, 'quick')) S.full -= 2; if (abHas(world, 'sharp')) dmg += 0.3; }
  S.full = Math.max(5, S.full); S.dmg = dmg; return S;
}
// a new spark
function skSpark(world, h, C, def, S) {
  if (S.extra && C.win < 0) C.extra = Math.min(Math.round(ZSP.cuts[0] * S.cuts * (S.most - 1)), C.extra + S.extra);   // (from the first spark on; zspark.js zsMore goes on from the full Z)
  if (S.fast && C.win >= 0 && C.zs < S.zs) C.over = Math.min(S.full - 1, C.over + 1);   // (the next Zs fill twice as fast)
  if (S.fast && C.win >= 0 && C.zs >= S.zs && !gdOn(h, 'gendz')) C.left = 0;   // (all of them full: they strike at once and the chain starts again)
  if (S.run) { h.skRun = Math.min(10, (h.skRun || 0) + 1) ; h.skRunK = S.run; h.skRunT = 1800; }
  if (gdOn(h, 'gecho')) for (const o of enemiesOf(world, h)) {   // (the ring: what one foe in it takes, they all do)
    if (o === def || !zsLive(o) || o.animalBody || o.ward || o.devGod || Math.hypot(o.x - h.x, (o.y - h.y) / 0.62) > gkRing(h)) continue;
    let F = C.foes.get(o); if (!F) C.foes.set(o, F = { q: [], sum: 0, hits: 0, sp: false, at: -1e9 }); if (!F.sp) { F.sp = true; world.rings.push({ x: o.x, y: o.y, r: 12, t: 0, col: '#ffd23f' }); }
  }
  if (S.howl && C.win < 0) {   // ABYSSAL HOWL (the dog, Lv 250): once a fight the Z is full at once
    const K = gdKey(h), now = performance.now(), d = now >= (K.howlAt || 0) && world.actors.find(a => a.pet && !a.dead && a.owner && (a.owner === h || critHero(a) === h) && a.petLv >= 250);
    if (d) { K.howlAt = now + 60000; C.n[C.last] = S.full; zsFull(world, h, C, C.last); world.rings.push({ x: d.x, y: d.y, r: 60, t: 0, col: '#c890ff' }, { x: d.x, y: d.y, r: 36, t: -120, col: '#ffd23f' }); floatText(world, d.x, d.y - 26, 'AWOOO!', '#ffd23f', 9); }
  }
}
// the Z is full
function skFull(world, h, C, S) { if (S.shield > 0 && !h.dead) { const n = Math.round(h.maxHp * S.shield); h.shield = Math.max(h.shield || 0, n); if (typeof abNote === 'function') abNote('shield'); } }

// ---- THE CARDS' WINDOWS: the game's own Z in gold over a dark ground, in the card's own colour, alive on the big card and still on the small one
function gdScene(th, X, Y, a, W, H, now, still) {
  const C = GOLDC[th], key = th + W + 'x' + H; let bg = (gdScene.bg = gdScene.bg || {})[key];
  if (!bg) {   // four dark bands, dotted into one another, with a glow of the card's colour in the middle
    bg = gdScene.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d'), band = ['#0e0804', '#1a0f06', '#271708', '#36200a'], halo = [0.24, 0.4, 0.58].map(k => zsMix('#1a0f06', C.col, k)), hr = Math.min(W, H) * 0.7;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b; for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2) / 1.3, y - H / 2) / hr, t = BY4[y & 3][x & 3] / 16; let col = null; if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.5; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
      g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  const A = zsArt(1), put = (cv0, x, y, w, h, al = 1) => { ctx.globalAlpha = al; ctx.drawImage(cv0, Math.round(X + x * a), Math.round(Y + y * a), Math.round(w * a), Math.round(h * a)); };
  ctx.save(); ctx.imageSmoothingEnabled = false; put(bg, 0, 0, W, H);
  const k = Math.max(1, Math.floor(H / 34)), S = ZS_W * k, cx = W / 2, cy = H / 2, z = (x, y, q, fill, al) => { const s = ZS_W * q; put(A.empty, x - s / 2, y - s / 2, s, s, al); if (fill > 0) { const top = fill >= 1 ? 0 : ZS_PAD + Math.round((1 - fill) * ZS_S); ctx.globalAlpha = al; ctx.drawImage(A.full, 0, top, ZS_W, ZS_W - top, Math.round(X + (x - s / 2) * a), Math.round(Y + (y - s / 2 + top * q) * a), Math.round(s * a), Math.round((ZS_W - top) * q * a)); } };
  const cut = (i, u) => { const P = zsCut(A, 1, i % ZS_WAYS, Math.min(ZS_RUN - 1, Math.floor(u * ZS_RUN)), i % 4 === 0), q = k / 2, x = cx + (zsRnd(i * 3.3) - 0.5) * W * 0.62, y = cy + (zsRnd(i * 7.1 + 2) - 0.5) * H * 0.5; put(P.c, x + P.x * q, y + P.y * q, P.c.width * q, P.c.height * q); };
  if (th === 'gcuts') {
    z(cx, cy, k, 1, 1);
    if (still) for (const [i, u] of [[4, 0.45], [9, 0.4], [14, 0.5], [19, 0.35], [23, 0.45]]) cut(i, u);
    else for (let j = 0; j < 6; j++) { const q = now / 420 + j / 6; cut(Math.floor(q) * 6 + j, q % 1); }
  } else if (th === 'gecho') {
    const u = still ? 0.55 : now % 3200 / 3200, sm = Math.max(1, k - 1), at = [[-0.33, 0.06], [0.33, 0.06], [0, -0.32]];
    for (let r = 0; r < 3; r++) { const v = u * 1.6 - r * 0.16; if (v <= 0 || v >= 1) continue; const R = v * W * 0.55; ctx.globalAlpha = 1 - v; for (let i = 0; i < 90; i++) { const an = i / 90 * Math.PI * 2; ctx.fillStyle = i % 3 ? '#ffd23f' : C.col; const px = X + (cx + Math.cos(an) * R) * a, py = Y + (cy + H * 0.12 + Math.sin(an) * R * 0.6) * a; ctx.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(a)), Math.max(1, Math.round(a))); } }
    at.forEach(([dx, dy], i) => { const v = clamp((u - 0.3 - i * 0.08) / 0.12, 0, 1) * clamp((1 - u) / 0.12, 0, 1); if (v > 0) z(cx + dx * W, cy + dy * H + H * 0.1, sm * (W < 60 ? 0.75 : 1), 1, v * 0.85); });
    z(cx, cy + H * 0.12, k, 1, 1);
  } else {
    const u = still ? 2.6 : now % 5200 / 1400, n = Math.min(3, Math.floor(u)), f = u - Math.floor(u), o = Math.round(W * 0.15);
    for (let i = 2; i >= 0; i--) z(cx - o + i * o, cy + (1 - i) * H * 0.13, k, i < n ? 1 : i === n ? f : 0, 1);
  }
  ctx.restore();
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c); if (!GOLDC.order.includes(th)) return base(F, P, cx, cy, rx, ry, k, now, c); if (!F.win) return;
    const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win, X = x + w0 * k, Y = y + h0 * k;
    ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
    try { gdScene(th, X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('gdScene', e); }
    ctx.restore();
  };
}
