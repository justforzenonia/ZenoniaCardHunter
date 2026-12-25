'use strict';
// LAYER ART (2026-12-22, raid update item 5; mockup _mockups/raid_update/ru_5_layer_art_slot.jpg). The user: "your old Layer looks
// as a new slot", then picked all four arts, bought for R tokens, with One Man Army staying the default. A slot at the foot of the
// LAYER tab: whatever art sits in it fires in place of One Man Army, on the same roll as the Layer bursts open (onemanarmy.js
// layerBurst / armyChance, a fusion card of two or more cards set) and for as long as the Layer lasts:
//   ONE MAN ARMY   the circuit field and dome (onemanarmy.js), as before
//   HALO LANCES    the Nov 18 look: the halo's three lights shoot a lance of light each with every hit you land
//                  (_scrapped/layerswords_beams.js)
//   SWORD CROWN    three swords fanned over your head; each blow you land sends them out through the foes and home
//                  (_scrapped/layerswords_overhead.js)
//   CARD PROTECTION  (id 'ground'; GROUND SWORDS until 2026-12-24, the user: "ground sword layer skill is called card protection float
//                  above head and attacks nearby enemies attack speed/rate increase every 3 attack, the cards that float are the
//                  equipped fusion cards if only 2 cards fused only 2 show up"): one card for each card in your fusion floats over your
//                  head and flies at foes that come near; every third attack makes them all faster, up to LA.rate.max
//   GREAT SWORD    the three swords spiral into the Big Sword over your head (layerswords.js bigSwordTick / drawBigSword,
//                  which nothing could start any more), its fuel the fusion card's power
// Each art's hits come from the fusion card's power raised by attack, the Big Sword's own measure (lartFP). Bought once for R
// (raidtrader.js pr.rtok), kept in pr.lart = { slot, own }. Online friends see the Layer but not its art, as with One Man Army.
const LART = [
  { id: 'oma', name: 'ONE MAN ARMY', d: 'The circuit field and dome you have now', price: 0 },
  { id: 'halo', name: 'HALO LANCES', d: 'A halo of three lights: every hit you land shoots three lances', price: 4 },
  { id: 'crown', name: 'SWORD CROWN', d: 'Three swords fanned over your head strike with each blow', price: 3 },
  { id: 'ground', name: 'CARD PROTECTION', d: 'Your fused cards float overhead and strike near foes, ever faster', price: 3 },
  { id: 'great', name: 'GREAT SWORD', d: 'Your three swords merge into one blade that burns fusion', price: 5 },
];
const LART_BY = Object.fromEntries(LART.map(x => [x.id, x]));
// (strengths measured against One Man Army on 8768, 2026-12-22: three foes, 4 s, a blow every 0.5 s, Lv 100: One Man Army 626,
// Halo Lances 986 at 0.045 (now 0.03, about 660), Sword Crown 613, Ground Swords 558, Great Sword 498 on one foe at 2.5x fuel
// and then gone, so its fuel is now 3.5x: some 1,200 over about 10 s)
const LA = { lance: 0.03, lanceCool: 380, crown: 0.06, ground: 0.07, groundR: 80, groundCool: 700, rate: { every: 3, step: 0.15, max: 2.5 }, most: 5, fly: 480, trail: 6, great: 3.5,
  circle: { rx: 24, ry: 9, spin: 1700, lift: 13, alpha: 0.75 } };
const lartOf = pr => { const L = pr.lart = pr.lart || {}; L.own = L.own || {}; L.own.oma = true; if (!LART_BY[L.slot] || !L.own[L.slot]) L.slot = 'oma'; return L; };
const lartSlot = pr => (pr ? lartOf(pr).slot : 'oma');
// the save behind a hero on the field: this player, or (hosting) a friend's
function lartProfile(a) {
  const G = window.GAME; if (!G || !a || a.kind !== 'player') return null;
  if (G.world && a === G.world.player) return G.profile;
  const N = G.net; return N && N.role === 'host' && a.netWho && N.guests && N.guests[a.netWho] ? N.guests[a.netWho].prof : null;
}
const lartFP = a => { try { return fusionPower(a.fusion) * (1 + (a.atk || 10) / 40); } catch (e) { return (a.atk || 10) * 4; } };
const lartFoes = (world, a, r) => enemiesOf(world, a).filter(o => !o.dead && !o.remove && dist(a, o) < r).sort((p, q) => dist(a, p) - dist(a, q));
const lartAim = o => ({ x: o.x, y: o.y - (o.h || 26) * (o.scale || 1) * 0.45 });

// ---- the roll: the art in the slot answers instead of One Man Army
{
  const base = armyStart;
  armyStart = (world, a) => {
    const pr = lartProfile(a), id = pr ? lartSlot(pr) : 'oma';
    if (id === 'oma') return base(world, a);
    const parts = fusionParts(a.fusion).slice(0, id === 'ground' ? LA.most : 3); if (parts.length < 2) return;
    lartStart(world, a, id, parts);
  };
}
function lartStart(world, a, id, parts) {
  const now = performance.now(), L = layerPal(a), A = LART_BY[id], cols = parts.map(c => (ELEMENTS[(cardSpell(c) || {}).el] || {}).col || '#ffd23f');
  a.lart = { id, t0: now, fp: lartFP(a), lances: [], n: 0, cards: id === 'ground' ? parts : null, swords: id === 'crown' || id === 'ground' ? (id === 'ground' ? parts : [0, 1, 2]).map((_, i) => ({ i, mode: 'rest', u: 0, trail: [], cool: 0, intro: now + i * 90 })) : null, cool: [0, 0, 0] };
  if (id === 'great') {   // the Big Sword, as C once made it: the fusion card's power is its fuel (it does not spend the card)
    const fuel = a.lart.fp * LA.great;
    a.fsword = { fuel, max: fuel, t0: now, mode: 'rest', wait: BIGSWORD.fuse + 200, trail: [], name: (a.fusion && a.fusion.name) || 'Fusion' };
    world.rings.push({ x: a.x, y: a.y - 40, r: 22, t: -BIGSWORD.fuse, col: L.mote }, { x: a.x, y: a.y, r: 34, t: -BIGSWORD.fuse - 80, col: L.bloom });
  }
  world.spellName = { str: A.name, word: A.name, tag: `FUSION ×${parts.length + 1} · LAYER ART`, col: '#ffd23f', cols, t: 1800, life: 1800, team: a.team, big: true, cannon: 0, layerA: true };
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
}

// ---- every frame of the Layer (layerswords.js layerSwordsTick, which the game already runs for the hero)
{
  const base = layerSwordsTick;
  layerSwordsTick = (world, a, dt) => {
    const r = base(world, a, dt);
    try { if (a.lart) lartTick(world, a, dt); } catch (e) { console.warn('layer art', e); a.lart = null; }
    return r;
  };
}
// CARD PROTECTION's speed: a step up for every third attack
const lartRate = A => Math.min(LA.rate.max, 1 + LA.rate.step * Math.floor((A.n || 0) / LA.rate.every));
function lartTick(world, a, dt) {
  const A = a.lart;
  if (!(a.transcend > 0) || a.dead) { if (A.id === 'great') a.fsword = null; a.lart = null; return; }
  const now = performance.now(), L = layerPal(a);
  A.cool = A.cool.map(c => Math.max(0, c - dt));
  // lances in flight: they land after their flight and deal their share
  A.lances = A.lances.filter(B => { B.t += dt; if (!B.hit && B.t >= B.delay + LBEAM.fly) { B.hit = true; if (!B.foe.dead) dealDamage(world, a, B.foe, { base: A.fp * LA.lance, el: L.dmg, spell: true, plain: true, pop: 90 }); } return B.t < B.delay + LBEAM.fly + LBEAM.fade; });
  if (!A.swords) return;
  for (const s of A.swords) {
    s.cool = Math.max(0, s.cool - dt);
    if (s.mode !== 'fly') continue;
    s.u += dt / LA.fly * (A.id === 'ground' ? Math.sqrt(lartRate(A)) : 1);
    if (!s.hit && s.u >= 0.45) { s.hit = true; if (s.foe && !s.foe.dead) dealDamage(world, a, s.foe, { base: A.fp * (A.id === 'ground' ? LA.ground * 3 / A.swords.length : LA.crown), el: L.dmg, spell: true, plain: true, pop: 90 }); }
    const q = lartSwordPos(a, s, now); s.trail.unshift(q); s.trail.length = Math.min(s.trail.length, LA.trail);
    if (s.u >= 1) Object.assign(s, { mode: 'rest', trail: [], foe: null, cool: A.id === 'ground' ? LA.groundCool / lartRate(A) : 0 });
  }
  if (A.id === 'ground') {   // a foe that comes near is met by a resting card, one at a time
    if (A.swords.some(s => s.mode === 'fly' && s.u < 0.3)) return;
    const foes = lartFoes(world, a, LA.groundR); if (!foes.length) return;
    const s = A.swords.find(s => s.mode === 'rest' && !s.cool && !(s.intro > now - 380)); if (!s) return;
    const was = lartRate(A); A.n++; lartLaunch(a, s, foes[s.i % foes.length], now);
    if (lartRate(A) > was) { world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: '#ffd23f' }); if (A.n % 9 === 0) floatText(world, a.x, a.y - 74, `CARDS ×${lartRate(A).toFixed(1)}`, '#ffe9a8', 8); }
  }
}
// a blow landed (combat.js calls fireLayerBeams once for each basic attack while LAYERED)
{
  const base = fireLayerBeams;
  fireLayerBeams = (world, a) => {
    const r = base(world, a), A = a.lart; if (!A) return r;
    try {
      const now = performance.now();
      if (A.id === 'halo') {
        const foes = lartFoes(world, a, LBEAM.range).slice(0, 3); if (!foes.length) return r;
        for (let i = 0, k = 0; i < 3; i++) { if (A.cool[i] > 0) continue; A.cool[i] = LA.lanceCool; const h = haloPoint(a, i, now); A.lances.push({ i, t: 0, delay: k * 55, x0: h.x, y0: h.y, foe: foes[k % foes.length], hit: false }); k++; }
      } else if (A.id === 'crown') {
        const foes = lartFoes(world, a, LSWORD.range).slice(0, 3); if (!foes.length) return r;
        A.swords.forEach((s, k) => { if (s.mode === 'fly') return; lartLaunch(a, s, foes[k % foes.length], now); s.u = -k * 0.12; });
      }
    } catch (e) { console.warn('layer art', e); }
    return r;
  };
}
// where a sword waits: fanned over the head (the crown), or the fused cards side by side above it (Card Protection)
// (a hero with a title wears its plate over the head: the cards float above it, not behind it)
const lartTitleLift = a => { const G = window.GAME, pr = G && G.world && a === G.world.player && G.profile; return pr && pr.title && typeof TITLE_BY !== 'undefined' && TITLE_BY[pr.title] ? 19 : 0; };
// (2026-12-24, the user: "make card protection bit bigger": 12 x 17 -> 17 x 24, further apart and a little higher. gap: between two cards)
const LCP = { w: 17, h: 24, gap: 19, lift: 28, glow: 12 };
// one of its cards, drawn at that size (not blown up, so the art stays sharp)
function lartCard(c, x, y, rot, alpha, now) { const w = LCARD.w, h = LCARD.h; LCARD.w = LCP.w; LCARD.h = LCP.h; try { lcardBlit(c, x, y, rot, alpha, 1, now); } finally { LCARD.w = w; LCARD.h = h; } }
function lartRest(a, i, now, id) {
  if (id === 'ground') { const n = (a.lart && a.lart.swords || a.lartN || [0, 0, 0]).length, q = i - (n - 1) / 2; return { x: a.x + q * LCP.gap, y: a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) - LCP.lift - lartTitleLift(a) + Math.abs(q) * 2.5 + Math.sin(now / 380 + i * 1.7) * 1.6, rot: q * 0.12 }; }
  // the crown: fanned round the back of the head, pointing out, drawn behind the hero (lartDrawBehind) so the head, the Layer's
  // buff tile and a title badge stay on top and readable
  const th = (i - 1) * 0.55, cy = a.y - (a.z || 0) - (a.h || 28) * (a.scale || 1) * 0.72;
  return { x: a.x + Math.sin(th) * 15, y: cy - Math.cos(th) * 15 + Math.sin(now / 380 + i * 2) * 1.2, rot: th + Math.PI };   // (blades out, hilts to the head)
}
function lartLaunch(a, s, foe, now) { const r = lartRest(a, s.i, now, a.lart.id); Object.assign(s, { mode: 'fly', foe, u: 0, sx: r.x, sy: r.y, side: s.i % 2 ? 1 : -1, hit: false, trail: [] }); }
// a flying sword's place on its loop: out through the foe and a little past, round and home (layerswords.js lswordPos)
function lartSwordPos(a, s, now) {
  const r = lartRest(a, s.i, now, a.lart.id); if (s.u < 0) return { x: r.x, y: r.y };
  const o = s.foe, t = o ? lartAim(o) : r, dx = t.x - s.sx, dy = t.y - s.sy, len = Math.hypot(dx, dy) || 1, ax = dx / len, ay = dy / len, L = (len + 14) / 2, W = Math.max(10, L * 0.45) * s.side;
  const th = s.u * Math.PI * 2, cx = s.sx + ax * L, cy = s.sy + ay * L, home = Math.max(0, s.u - 0.8) / 0.2;
  const x = cx - ax * L * Math.cos(th) - ay * W * Math.sin(th), y = cy - ay * L * Math.cos(th) + ax * W * Math.sin(th);
  return { x: x + (r.x - s.sx) * home, y: y + (r.y - s.sy) * home };
}

// ---- drawing: over the hero (with the Layer's own swords and halo, drawn late), and the crown behind them
{
  const base = drawLayerSwords;
  drawLayerSwords = (a, now) => { const r = base(a, now); try { if (a.lart) lartDraw(a, now); } catch (e) { console.warn('layer art', e); } return r; };
}
{
  const base = transcendAura;
  transcendAura = (a, y, behind) => {
    if (behind && a.lart && a.lart.id === 'crown' && a.transcend > 0 && !a.dead) try { lartDrawCrown(a, performance.now()); } catch (e) {}
    return base(a, y, behind);
  };
}
function lartDraw(a, now) {
  const A = a.lart, P = layerPal(a);
  if (A.id === 'halo') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {   // the three lights on the halo, dimmed while they recharge
      const h = haloPoint(a, i, now), ready = 1 - A.cool[i] / LA.lanceCool, al = (0.3 + 0.7 * ready) * (0.75 + 0.25 * Math.sin(now / 200 + i * 2));
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 4); g.addColorStop(0, `rgba(255,255,255,${0.9 * al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(h.x - 4, h.y - 4, 8, 8);
      if (ready >= 1) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(h.x - 0.5), Math.round(h.y - 0.5), 1, 1); }
    }
    for (const B of A.lances) {   // a lance of light streaks from its light to the foe, then fades with a small flash where it struck
      const e = B.t - B.delay; if (e < 0) continue; const t = lartAim(B.foe), k = Math.min(1, e / LBEAM.fly), f = e > LBEAM.fly ? 1 - (e - LBEAM.fly) / LBEAM.fade : 1;
      const hx = B.x0 + (t.x - B.x0) * k, hy = B.y0 + (t.y - B.y0) * k;
      for (const [w, col] of [[4, `rgba(${P.glow},${0.3 * f})`], [2, `rgba(${P.glow},${0.8 * f})`], [1, `rgba(255,255,255,${0.95 * f})`]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(B.x0, B.y0); ctx.lineTo(hx, hy); ctx.stroke(); }
      if (e >= LBEAM.fly) { const r = 3 + 7 * (1 - f), g = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, r); g.addColorStop(0, `rgba(255,255,255,${0.75 * f})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(t.x - r, t.y - r, r * 2, r * 2); }
    }
    ctx.restore(); return;
  }
  if (!A.swords) return;
  const im = lswordArt(a.layerEl || 'holy');
  for (const s of A.swords) {
    const k = s.intro ? Math.max(0, Math.min(1, (now - s.intro) / 380)) : 1;
    if (s.mode === 'fly' && s.u >= 0) {
      const q = lartSwordPos(a, s, now), nx = lartSwordPos(a, { ...s, u: Math.min(1, s.u + 0.03) }, now), rot = Math.atan2(nx.y - q.y, nx.x - q.x) + Math.PI / 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 1; i < s.trail.length; i++) { ctx.strokeStyle = `rgba(${P.glow},${0.4 * (1 - i / s.trail.length)})`; ctx.lineWidth = 2.5 * (1 - i / s.trail.length) + 0.5; ctx.beginPath(); ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y); ctx.lineTo(s.trail[i].x, s.trail[i].y); ctx.stroke(); }
      ctx.restore();
      if (A.cards) lartCard(A.cards[s.i], q.x, q.y, now / 90 + s.i, 1, now); else swordBlit(im, q.x, q.y, rot, 1, 0.8, Math.cos(now / 60 + s.i));
    } else if (A.id !== 'crown') {   // (the crown's resting swords are drawn behind the hero: lartDrawCrown)
      const r = lartRest(a, s.i, now, A.id), from = { x: a.x, y: a.y - 30 }, gr = A.cards ? LCP.glow : 8, p = { x: from.x + (r.x - from.x) * k, y: from.y + (r.y - from.y) * k };
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr); g.addColorStop(0, `rgba(${P.glow},${0.3 * k * (s.cool ? 0.5 : 1)})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(p.x - gr, p.y - gr, gr * 2, gr * 2); ctx.restore();
      if (A.cards) lartCard(A.cards[s.i], p.x, p.y, r.rot, k * Math.min(1, a.transcend / 400) * (s.cool ? 0.75 : 1), now); else swordBlit(im, p.x, p.y, r.rot, k * (s.cool ? 0.6 : 1), 0.8, 1);
    }
  }
}

function lartDrawCrown(a, now) {
  const A = a.lart, P = layerPal(a), im = lswordArt(a.layerEl || 'holy');
  for (const s of A.swords || []) {
    if (s.mode === 'fly' && s.u >= 0) continue;
    const k = s.intro ? Math.max(0, Math.min(1, (now - s.intro) / 380)) : 1, r = lartRest(a, s.i, now, 'crown'), from = { x: a.x, y: a.y - 20 }, p = { x: from.x + (r.x - from.x) * k, y: from.y + (r.y - from.y) * k };
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8); g.addColorStop(0, `rgba(${P.glow},${0.3 * k})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(p.x - 8, p.y - 8, 16, 16); ctx.restore();
    swordBlit(im, p.x, p.y, r.rot, k, 0.8, 1);
  }
}

// ---- the slot on the LAYER tab: a button at the foot of the element list (↓ from the last element reaches it)
const LART_BTN = () => ({ x: PAGE_L.x + 34, y: 305, w: PAGE_L.w - 68, h: 16 });
{
  const base = updateLayerTab;
  updateLayerTab = (game, m) => {
    const n = LAYER_ROWS.length, B = LART_BTN();
    if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; m.cur = n; m.col = 0; game.openMenu(lartMenu(m)); return; }
    if (!m.col) {
      if (m.cur === n) {   // on the button: the keys are its own
        const k = navInput();
        if (k.u) m.cur = n - 1; else if (k.d) m.cur = 0; else if (k.ok) { consume(...KEYS_OK); game.openMenu(lartMenu(m)); }
        return;
      }
      if (m.cur === n - 1 && hit('ArrowDown', 'KeyS')) { consume('ArrowDown', 'KeyS'); m.cur = n; return; }
      if (m.cur === 0 && hit('ArrowUp', 'KeyW')) { consume('ArrowUp', 'KeyW'); m.cur = n; return; }
    }
    return base(game, m);
  };
  const dl = drawLayerPage;
  drawLayerPage = (game, m, now) => {
    const n = LAYER_ROWS.length, cur = m.cur; if (cur === n) m.cur = -1;   // (no element row lit while the button is chosen)
    try { dl(game, m, now); } finally { m.cur = cur; }
    const B = LART_BTN(), A = LART_BY[lartSlot(game.profile)];
    popupButton({ ...B, label: `LAYER ART · ${A.name}`, col: '#ffd27a', primary: cur === n }, now);
  };
  // (while the button is chosen the page beside it keeps showing the equipped layer's mastery)
  const ds = drawLayerSkillsPage;
  drawLayerSkillsPage = (game, m, now) => {
    const cur = m.cur; if (cur === LAYER_ROWS.length) m.cur = Math.max(0, LAYER_CHOICES.indexOf(game.profile.layerChoice));
    try { ds(game, m, now); } finally { m.cur = cur; }
  };
}

// ---- the LAYER ART list (its own screen; Esc goes back to the LAYER tab)
const LART_W = { x: 40, y: 30, w: 560, h: 300 };
const lartRow = i => ({ x: LART_W.x + 166, y: LART_W.y + 58 + i * 34, w: 360, h: 30 });
function lartMenu(back) { const pr = GAME.profile, i = LART.findIndex(x => x.id === lartSlot(pr)); return { type: 'lart', cur: Math.max(0, i), back, t: 0, confirm: null, say: null }; }
function lartSay(m, s, col) { m.say = { s, col: col || '#ffe9a8', t: performance.now() }; }
function updateLartMenu(game, m, dt) {
  m.t += dt; const pr = game.profile, L = lartOf(pr), k = navInput(), n = LART.length;
  if (k.back && m.t > 120) { consume(...KEYS_BACK); game.openMenu(m.back || inventoryMenu()); return; }
  if (k.u) { m.cur = (m.cur + n - 1) % n; m.confirm = null; }
  if (k.d) { m.cur = (m.cur + 1) % n; m.confirm = null; }
  let ok = k.ok;
  for (let i = 0; i < n; i++) { const R = lartRow(i); if (clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; if (m.cur === i) ok = true; else { m.cur = i; m.confirm = null; ok = true; } } }
  if (!ok) return;
  const A = LART[m.cur];
  if (L.own[A.id]) { if (L.slot !== A.id) { L.slot = A.id; game.save(); lartSay(m, `${A.name} is in the slot`, '#8fffb0'); } else lartSay(m, `${A.name} is already in the slot`); m.confirm = null; return; }
  const have = pr.rtok || 0;
  if (have < A.price) { lartSay(m, `${A.name} costs ${A.price} R · you have ${have} R (clear online raids for more)`, '#ff9a8a'); m.confirm = null; return; }
  if (m.confirm !== A.id) { m.confirm = A.id; lartSay(m, `Press again to buy ${A.name} for ${A.price} R`); return; }
  pr.rtok = have - A.price; L.own[A.id] = true; L.slot = A.id; m.confirm = null; game.save();
  lartSay(m, `${A.name} is yours and in the slot · ${pr.rtok} R left`, '#8fffb0');
}
// the slot's picture: the hero with the chosen art, drawn by the art's own pieces at 2x
function lartPreview(game, id, S, now) {
  const pr = game.profile, w = game.world, base = w && w.player;
  // (Card Protection: your fusion's cards, or with none ready three from your deck; hero and cards drawn small enough to fit the slot whole)
  const F = id === 'ground' ? fusionParts(base && base.fusion).slice(0, LA.most) : [], cs = F.length > 1 ? F : id === 'ground' ? (pr.deck || []).map(u => pr.cards.find(c => c.uid === u)).filter(c => c && !c.hl).slice(0, 3) : [];
  const Z = id === 'ground' ? Math.min(1.4, (S.w - 6) / (cs.length * LCP.gap + 4)) : 2;
  ctx.save(); rrect(ctx, S.x, S.y, S.w, S.h, 6); ctx.clip(); ctx.translate(S.x + S.w / 2 - (id === 'great' ? 18 : 0), S.y + (id === 'ground' ? 106 : 96)); ctx.scale(Z, Z);   // (the Great Sword rests by the right shoulder: the hero steps left to fit it)
  const a = Object.assign({}, base || {}, { x: 0, y: 0, z: 0, h: 28, scale: 1, transcend: 1, layerEl: (base && base.layerEl) || pr.layerChoice || 'holy', kind: 'player' });
  if (id === 'oma') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, 1, 26, 10, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2 + now / 2400; ctx.fillStyle = i % 2 ? '#ffd27a' : '#b884ff'; ctx.fillRect(Math.round(Math.cos(an) * 26) - 0.5, Math.round(1 + Math.sin(an) * 10) - 0.5, 1.4, 1.4); } ctx.restore(); }
  if (id === 'crown') for (let i = 0; i < 3; i++) { const r = lartRest(a, i, now, id); swordBlit(lswordArt(a.layerEl), r.x, r.y, r.rot, 1, 0.8, 1); }   // (behind the hero, as in the field)
  try { drawPlayerPreview(pr.cls, pr.look, null, 'idle', 2, 0, 0, 1, now); } catch (e) {}
  try { drawLayerHalo(a, now); } catch (e) {}
  const im = lswordArt(a.layerEl);
  if (id === 'halo') { const P = layerPal(a); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const h = haloPoint(a, i, now), e = (now + i * 160) % 1100, k = Math.min(1, e / 140), f = e > 140 ? Math.max(0, 1 - (e - 140) / 300) : 1, tx = 19 + (i - 1) * 2, ty = -8 + (i - 1) * 7, hx = h.x + (tx - h.x) * k, hy = h.y + (ty - h.y) * k;
      for (const [lw, col] of [[2, `rgba(${P.glow},${0.5 * f})`], [0.8, `rgba(255,255,255,${0.95 * f})`]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(hx, hy); ctx.stroke(); }
      if (k >= 1 && f > 0) { const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 4); g.addColorStop(0, `rgba(255,255,255,${0.8 * f})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(tx - 4, ty - 4, 8, 8); } }
    ctx.restore(); }
  if (id === 'ground') { a.lart = null; a.lartN = cs; cs.forEach((c, i) => { const r = lartRest(a, i, now, id); lartCard(c, r.x, r.y, r.rot, 1, now); }); }
  if (id === 'great') { const r = bigRest(a, now); swordBlit(im, r.x, r.y, 0, 1, BIGSWORD.scale, Math.cos(now / 900)); }
  ctx.restore();
}
function drawLartMenu(game, m, now) {
  const pr = game.profile, L = lartOf(pr), B = LART_W;
  ctx.fillStyle = 'rgba(14,8,4,0.75)'; ctx.fillRect(0, 0, VW, VH); drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('LAYER ART', VW / 2, B.y + 22, 13, now);
  text('The art in this slot fires when your Layer would trigger One Man Army', VW / 2, B.y + 38, '#f0e6d2', 7.5);
  // the slot, with the chosen row's art in it
  const S = { x: B.x + 34, y: B.y + 58, w: 110, h: 150 }, A = LART[m.cur];
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, S.x, S.y, S.w, S.h, 6); ctx.fill();
  ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 6); ctx.stroke(); ctx.restore();
  lartPreview(game, A.id, S, now);
  text(A.name, S.x + S.w / 2, S.y + S.h - 28, '#ffe9a8', 8.5);
  text(L.slot === A.id ? 'in the slot' : L.own[A.id] ? 'yours · Enter: use' : `${A.price} R`, S.x + S.w / 2, S.y + S.h - 15, L.slot === A.id ? '#8fffb0' : '#f0e6d2', 7.5);
  // the arts
  LART.forEach((x, i) => {
    const R = lartRow(i), sel = i === m.cur, inSlot = L.slot === x.id, own = !!L.own[x.id], hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.18)' : hov ? 'rgba(255,215,120,0.1)' : i % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.26)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke(); }
    text(x.name, R.x + 10, R.y + 10, inSlot ? '#ffe9a8' : '#f4ecd8', 8.5, 'left');
    text(x.d, R.x + 10, R.y + 22, '#e0d6bf', 7, 'left');
    const rs = inSlot ? 'in slot' : own ? 'owned' : m.confirm === x.id ? 'buy?' : `${x.price} R`, rc = inSlot ? '#ffd23f' : own ? '#8fffb0' : m.confirm === x.id ? '#ffd27a' : '#ffe9a8';
    text(rs, R.x + R.w - 10, R.y + 15, rc, 8, 'right');
    if (!own && typeof drawRTok === 'function') drawRTok(R.x + R.w - 22 - textW(rs, 8), R.y + 15, 10);
  });
  text(`You have ${pr.rtok || 0} R  ·  R tokens come from online raid clears`, B.x + 166 + 180, B.y + 58 + LART.length * 34 + 6, '#ffe9a8', 7.5);
  const sy = B.y + B.h - 34, say = m.say && performance.now() - m.say.t < 2600 ? m.say : null;
  if (say) { const w = textW(say.s, 7.5) + 20; ctx.fillStyle = 'rgba(40,26,14,0.96)'; rrect(ctx, VW / 2 - w / 2, sy - 7, w, 14, 7); ctx.fill(); ctx.strokeStyle = hexA(say.col, 0.7); ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - w / 2 + 0.4, sy - 6.6, w - 0.8, 13.2, 7); ctx.stroke(); text(say.s, VW / 2, sy, say.col, 7.5); }
  else text('One art fits the slot · arts you own can be swapped in any time, free', VW / 2, sy, '#d8cfb8', 7.5);
  text('↑↓ choose · Enter: put in the slot (or buy) · Esc: back', VW / 2, B.y + B.h - 18, '#d8cfb8', 7);
}
MAIN_MENU_UPDATE.lart = (g, m2, d) => updateLartMenu(g, m2, d);
MAIN_MENU_DRAW.lart = (g, m2, t) => drawLartMenu(g, m2, t);
