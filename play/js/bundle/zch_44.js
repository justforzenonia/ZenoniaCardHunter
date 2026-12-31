'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_44.js'] = 1;
// ==== js/pearl.js ====
'use strict';
// PEARL NAMES (2026-12-22, raid update item 10; the user picked "C · PEARL" from _mockups/raid_update/ru_10_regressed_names.jpg).
// A hero who has walked through the Regression gate (regression.js, pr.regress.n) wears a pearl name: white letters, a gold rule
// under them, and a small round seal with how many times they have regressed. It shows over that hero's head (only regressed
// heroes get a name there; friends online see it too), on the HUD plate (hud.js), on the ranking rows (rank.js; the server keeps
// the count as rg, tools/serve.py rank_rg) and in the online raid's party panel (onlineraid.js). Everyone else is unchanged.
const PEARL = { ink: '#fffaf0', rule: '#ffd23f', fade: 'rgba(255,210,90,0.5)', ring: '#ffffff', seal: 'rgba(12,8,5,0.92)' };
const pearlRg = pr => (pr && pr.regress && pr.regress.n) || 0;
const pearlSealR = (n, size) => Math.max(5, size * 0.62) + (n >= 10 ? 1.4 : 0);
// the room a pearl name takes: its letters, a gap, the seal
const pearlW = (s, size, n) => textW(s, size) + 3 + pearlSealR(n, size) * 2;
function pearlName(s, x, y, size, n, align = 'left') {
  const w = textW(s, size), r = pearlSealR(n, size), tot = w + 3 + r * 2, x0 = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  text(s, x0, y, PEARL.ink, size, 'left');
  const ry = Math.round(y + size * 0.6);
  ctx.fillStyle = PEARL.rule; ctx.fillRect(x0, ry, w, 1);
  ctx.fillStyle = PEARL.fade; ctx.fillRect(x0 - 3, ry, 3, 1); ctx.fillRect(x0 + w, ry, 2, 1);
  const sx = x0 + w + 3 + r;
  ctx.fillStyle = PEARL.seal; ctx.beginPath(); ctx.arc(sx, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PEARL.ring; ctx.lineWidth = 0.9; ctx.stroke();
  text(String(n), sx, y + 0.4, '#ffffff', 7);
  return tot;
}
// how many times the hero playing actor a has regressed: this player, or a friend online (the host's copy of a guest's save, or
// a guest's copy of the host's and the other guests')
function pearlOf(a) {
  const G = window.GAME; if (!G || !a || a.kind !== 'player') return { n: 0 };
  if (G.world && a === G.world.player) return { n: pearlRg(G.profile), name: (G.profile && G.profile.look && G.profile.look.name) || 'Hero' };
  const N = G.net; if (!N || !a.netWho) return { n: 0 };
  const pr = N.role === 'host' ? (N.guests && N.guests[a.netWho] || {}).prof : a.netWho === 'h' ? N.host : (N.peers || {})[a.netWho];
  return { n: pearlRg(pr), name: a.label || (typeof netName === 'function' ? netName(pr) : 'Friend') };
}
// over the head, on a soft pill (world.js drawActor), drawn late like the title so trees and furniture never cover it: where the
// title badge would be (24 px over the head, above the buff tiles), or just above the badge for a hero who wears a title
function pearlOverHead(a, y) {
  const G = window.GAME; if (!G || G.scene !== 'world' || a.dead || a.dying || a.hidden) return;
  if (typeof bigTitleUp === 'function' && bigTitleUp() && a === (G.world && G.world.player)) return; const P = pearlOf(a); if (!P.n) return;
  const me = G.world && a === G.world.player, titled = me && typeof TITLE_BY === 'object' && G.profile && TITLE_BY[G.profile.title];
  const draw = () => {
    const size = 8, w = pearlW(P.name, size, P.n), ty = Math.round(y - (a.h || 28) * (a.scale || 1) - (titled ? 41 : 24));
    ctx.fillStyle = 'rgba(46,28,18,0.55)'; rrect(ctx, a.x - w / 2 - 5, ty - 7, w + 10, 15, 5); ctx.fill();
    pearlName(P.name, a.x, ty, size, P.n, 'center');
  };
  const W = G.world; if (W) (W.lateDraw = W.lateDraw || []).push(draw); else draw();
}

;
// ==== js/layerart.js ====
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

;
// ==== js/msgfeed.js ====
'use strict';
// THE CORNER FEED (2026-12-09, the user: "words appearing on screen for everything is there a better option", then picked A
// "with ligned up icons"): out in the world, messages no longer show as lines across the top. They go to a small feed in the
// bottom-right corner (where the log's feed was, gamelog.js): at most two rows, each a little icon on a dark plate and one short
// line, every icon in one column, and a row fades after about two seconds. The same words again count up (x2) instead of adding
// a row. Inside a menu, messages still show at the top as before (they answer what you just did there); guidance toasts
// (calmpop.js calmPriorityToast: Grandpa's errand, First Steps) keep their place at the top; the hub keeps its news strip.
// SETTINGS > POP-UPS: Corner (the new default), Few, All. The full history is still the log (X).
const MSGF = { life: 2000, fade: 400, max: 2, w: 176, rowH: 11.5, size: 7, items: [],
  // the game's own item icons (the 'items' sheet), picked by the words; the first match wins
  icons: [
    [/soul/i, 83], [/\bcards?\b|summon/i, 155], [/\b(coins?|gold|sold|bought)\b|\+\d[\d,]* ?G\b/i, 81],
    [/harvest|crops?\b|plant|seeds?\b|water|farm|milk|eggs?\b|wool|ripe|tilled/i, 143], [/\b(pets?|hound|wolf|dog|drake|bone)\b/i, 140],
    [/\blevel\b|\bLv\b|\bexp\b|\bXP\b/i, 138], [/cave|grotto|hollow|door|\bkey\b|ruins/i, 151],
    [/defeat|boss|monster|elite|black hole|invad|fight|slain|hunt/i, 12], [/crystal|\bore\b|\bgems?\b|mined|gather/i, 86],
    [/\bheal|\bHP\b|revive|potion/i, 125], [/mail|letter|goddess/i, 133], [/quest|task|challenge|✔|done|found/i, 82]],
  icon0: 133 };
const msgfOn = () => (SET.popups || 'feed') === 'feed';
// (a save from before the corner feed had 'few', the old default: moved to the new default once; a later choice stays)
if (!SET.feedV) { SET.feedV = 1; if (!SET.popups || SET.popups === 'few') SET.popups = 'feed'; try { setSave(); } catch (e) {} }
{ const R = SET_ROWS.find(R => R.id === 'popups');
  if (R) { R.steps = ['feed', 'few', 'all']; R.label = v => (v === 'all' ? 'All' : v === 'few' ? 'Few  (top line)' : 'Small  (calm)'); } }
const msgfIcon = s => { for (const [re, i] of MSGF.icons) if (re.test(s)) return i; return MSGF.icon0; };
function msgfPush(str, col) {
  const s = String(str), now = performance.now(), L = MSGF.items, same = L.find(e => e.s === s && now - e.t < MSGF.life + MSGF.fade);
  // (one row for what you do at the farm: farmhush.js)
  const farm = typeof FHUSH === 'object' && FHUSH.hand.test(s), row = farm && !same && L.find(e => e.farm && now - e.t < MSGF.life + MSGF.fade);
  if (row) { Object.assign(row, { s, c: col || '#fff', i: msgfIcon(s), n: 1, t: Math.max(row.t, now - 200) }); return; }
  if (same) { same.n++; same.t = now; same.c = col || same.c; return; }
  L.push({ s, c: col === 'rainbow' ? '#ffd23f' : col || '#fff', i: msgfIcon(s), n: 1, t: now, y: null, x: 14, farm });
  // (a third row: the oldest goes at once, fading out over a short moment)
  while (L.length > MSGF.max) L.shift();
}
// the toasts: a new one, out in the world with no menu open, goes to the feed; the guidance ones stay up top
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME; if (!G || !G.toasts) return base(dt);
  const feed = msgfOn() && G.scene === 'world' && !G.menu;
  const prio = t => t.calmPrio === true || (t.calmPrio == null && typeof CALM_PRIO !== 'undefined' && CALM_PRIO.words.has(String(t.str)));
  for (const t of G.toasts) if (!t.fed) { t.fed = 1; if (feed && !prio(t)) { t.feed = 1; msgfPush(t.str, t.col); } }
  if (!G.toasts.some(t => t.feed)) return base(dt);
  // (the ones sent to the feed are not drawn up top: they age out quietly, the rest are drawn as before)
  const quiet = G.toasts.filter(t => t.feed); G.toasts = G.toasts.filter(t => !t.feed);
  try { base(dt); } finally { G.toasts = G.toasts.concat(quiet.filter(t => (t.t += dt || 0) < 3000)); }
}; }
// the feed itself, in the log feed's place (the log's own feed of passive lines is not drawn while the corner feed is on)
{ const base = drawLogFeed; drawLogFeed = (game, now) => {
  if (!msgfOn()) return base(game, now);
  const w = game.world; if (!game.profile || !w || game.menu || game.scene !== 'world') return;
  const t = performance.now(), L = MSGF.items = MSGF.items.filter(e => t - e.t < MSGF.life + MSGF.fade); if (!L.length) return;
  // (on a phone the corner is under ATTACK, LAYER and the spells: the feed sits left of the buttons, as the log's feed did)
  // (2026-12-27, the user: "takes up alof of the screen let's move it down a bit closer to skill tab but not to close to it": smaller, in
  // the middle, a little over the skill bar; over a boss's bar or a duel's panel while one is up)
  const high = t - (MSGF.up || -1e9) < 300 || (typeof invLive === 'function' && invLive(game)) || (game.omg && !game.omg.done), gB = high ? 250 : 288, x0 = VW / 2 - MSGF.w / 2, S = MSGF.size;
  L.forEach((e, i) => {
    const ty = gB - (L.length - 1 - i) * MSGF.rowH, age = t - e.t;
    e.y = e.y == null ? ty + 6 : e.y + (ty - e.y) * Math.min(1, 0.25);
    e.x = e.x * 0.75;
    const a = Math.max(0, Math.min(1, age / 150, (MSGF.life + MSGF.fade - age) / MSGF.fade)); if (a <= 0) return;
    const cnt = e.n > 1 ? `  ×${e.n}` : '', room = MSGF.w - 22 - textW(cnt, S);
    let s = e.s; if (textW(s, S) > room) { while (s.length > 4 && textW(s + '…', S) > room) s = s.slice(0, -1); s += '…'; }
    const str = s + cnt, tw = 20 + textW(str, S) + 6, x = x0 + e.x, y = e.y;
    ctx.save(); ctx.globalAlpha = a;
    // the plate: warm cocoa with a soft gold edge, like the message pills; the icon in its own little round well
    ctx.fillStyle = 'rgba(30,18,12,0.82)'; rrect(ctx, x, y - 5, tw, 10, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 0.6; rrect(ctx, x + 0.3, y - 4.7, tw - 0.6, 9.4, 4.7); ctx.stroke();
    ctx.fillStyle = '#0e0806'; ctx.beginPath(); ctx.arc(x + 7, y, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(224,166,58,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
    iconCentered('items', e.i, x + 7, y, 8);
    text(str, x + 15, y + 0.3, e.c, S, 'left');
    ctx.restore();
  });
}; }

;
// ==== js/lagfix_xf.js ====
'use strict';
// LAG REPORTS XFVKAU + GZ2VJY (2026-12-07, the user's phone and tablet, then BUILD IT). Loaded last, so these wrappers sit outside
// every other one. (The rest of this round is in place: zonemood.js flat grade, daynight.js / rockcaves.js veil at DARK_RES,
// main.js HUD TILES.)
//
// 1. RAINBOW LABELS IN STEPS. A rainbow colour (an hsl() whose hue turns with the time: SSS+ ranks, rainbow titles and their stars,
//    big combo counts) made a new label every time it was drawn, as no two frames had the same hue: the text drawn afresh, its
//    hard edge worked out pixel by pixel (core.js textHardEdge, a read of the label's pixels), ~180 labels a second on the HUD alone,
//    and the label store (PIX, 900 kept) churned, so ordinary labels were pushed out and made again too. The hue now moves in
//    LAGFIX.hueStep degree steps: each step's label is made once and kept. (At the fastest rainbow, now / 3, a step lasts 30 ms,
//    two frames: the colour still runs smoothly round.)
const LAGFIX = { hueStep: 10, made: 0 };
function hueStepCol(s) {
  if (typeof s !== 'string' || s.charCodeAt(0) !== 104 || s.charCodeAt(3) !== 40 || !s.startsWith('hsl(')) return s;
  return s.replace(/^hsl\(\s*(-?[\d.]+)/, (m, h) => 'hsl(' + ((((Math.round(+h / LAGFIX.hueStep) * LAGFIX.hueStep) % 360) + 360) % 360));
}
const hueStepShades = sh => {
  if (!Array.isArray(sh)) return sh;
  let any = false; for (const c of sh) if (typeof c === 'string' && c.charCodeAt(0) === 104) { any = true; break; }
  if (!any) return sh;
  const out = sh.map(hueStepCol); if (sh.k !== undefined) out.k = out.join('/'); return out;
};
{
  const base = text;
  text = function (str, x, y, col) {
    if (typeof col === 'string' && col.charCodeAt(0) === 104) { const a = Array.prototype.slice.call(arguments); a[3] = hueStepCol(col); return base.apply(this, a); }
    return base.apply(this, arguments);
  };
}
{ const base = shadeOf; shadeOf = col => base(hueStepCol(col)); }
{ const base = pixText; pixText = (str, px, weight, shades, outline) => base(str, px, weight, hueStepShades(shades), outline); }
// (goldText's colours, opt.cols, reach pixText as its shades: stepped there)
// 4a. LABEL WARM-UP without the rainbow. perfmemo.js notes the labels a page makes, to make them again at the next start; a rainbow
//     label was noted once per hue, so the list (400 kept) filled with colours of the same few words and the warm-up made hundreds
//     of labels nobody would draw again. Rainbow labels are no longer noted, and the old ones are taken off the list.
if (typeof PLABEL !== 'undefined' && typeof plabelNote === 'function') {
  const hasHsl = a => Array.isArray(a) && Array.isArray(a[3]) && a[3].some(c => typeof c === 'string' && c.indexOf('hsl(') >= 0);
  const n0 = PLABEL.list.length;
  PLABEL.list = PLABEL.list.filter(a => !hasHsl(a));
  if (PLABEL.list.length !== n0) {
    PLABEL.seen = new Set(PLABEL.list.map(a => JSON.stringify(a)));
    try { localStorage.setItem(PLABEL.key, JSON.stringify(PLABEL.list)); } catch (e) {}
  }
  const base = plabelNote;
  plabelNote = a => { if (!hasHsl(a)) base(a); };
}
// 4b. THE TILESETS' CPU COPIES AHEAD. A ground chunk painted on the CPU needs a CPU copy of each tileset it uses (world.js
//     tilesetSoft), made the first time from the graphics card's copy: a read that waits for everything the graphics card has to do,
//     on the phone the frame being shown too (the longest idle jobs in both reports, 60-150 ms, in the Wilds). They are now made in
//     idle time at the title screen and the hub, where a short wait shows nothing, for every tileset the Wilds and the water use.
//     (One by one, as PWARM jobs; one not loaded yet is tried again later.)
function lagfixWarmTilesets() {
  if (typeof REGIONS === 'undefined' || typeof tilesetImg !== 'function' || typeof tilesetSoft !== 'function' || typeof pwarmAdd !== 'function') return;
  const sets = new Set();
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) if (q && q.tileset !== undefined) sets.add(q.tileset);
  for (const t of sets) pwarmAdd('tsoft:' + t, () => {
    const c = tilesetImg(t); if (!(c instanceof HTMLCanvasElement)) return false;
    if (!TILESET_SOFT.has(c)) { tilesetSoft(c); LAGFIX.made++; }
    return true;
  });
  pwarmAdd('tsoft:water', () => {
    const W = typeof waterRef === 'function' ? waterRef() : null; if (!W || !W.tile) return false;
    if (W.tile instanceof HTMLCanvasElement && !TILESET_SOFT.has(W.tile)) { tilesetSoft(W.tile); LAGFIX.made++; }
    return true;
  });
}
// (once the title is up, as the label warm-up)
setTimeout(() => { try { lagfixWarmTilesets(); } catch (e) {} }, 4500);

;
// ==== js/lagfix_cd.js ====
'use strict';
// LAG REPORTS CDHWUX + WKBECS (2026-12-12, the user's phone and tablet, then BUILD IT). Loaded last, after lagfix_xf.js.
//
// CARD PICTURES. The small card frames (inventory.js drawMiniFrameArt: the fusion screen, the inventory, the deck board, the
//    picker) were drawn from scratch every frame: the frame on a blurred shadow, the portrait's light, the monster, five labels.
//    ~0.14 ms a card on this PC, 28 cards on the fusion page (the tablet: ~23 ms a frame, 23 fps). A card is a still picture
//    (CARD_STILL), so once a card has been drawn at the same size twice, it is drawn once into a picture of its own and that is
//    put down after. A different card, rank, skin, size, language or pick gives a new picture; a card whose art was still loading
//    is drawn again (CCACHE.again).

// ---------------------------------------------------------------- card pictures
const CCACHE = { on: true, map: new Map(), seen: new Map(), keys: new WeakMap(), max: 140, refreshMs: 400, hits: 0, made: 0 };
function ccacheCardKey(c) {
  const rt = performance.now(); let k = CCACHE.keys.get(c);
  if (!k || rt - k.t > CCACHE.refreshMs) { k = { s: JSON.stringify(c), t: rt }; CCACHE.keys.set(c, k); }
  return k.s;
}
{
  const base = drawMiniFrameArt;
  drawMiniFrameArt = function (c, x0, y0, w0, h0, now, opt = {}) {
    const direct = () => base.call(this, c, x0, y0, w0, h0, now, opt);
    if (!CCACHE.on || !c || !(w0 > 0 && h0 > 0)) return direct();
    const t = ctx.getTransform(), S = t.a;
    // (a card drawn turned, scaled in a pop or through a filter or a blend is drawn as before)
    if (t.b || t.c || Math.abs(S - t.d) > 1e-6 || Math.abs(S - RES) > 1e-3 || ctx.filter !== 'none' || ctx.globalCompositeOperation !== 'source-over' || ctx.shadowBlur) return direct();
    let key;
    try {
      const pv = typeof SKIN_PV !== 'undefined' && SKIN_PV && SKIN_PV.uid === c.uid ? SKIN_PV.id : '';
      key = `${ccacheCardKey(c)}|${JSON.stringify(opt)}|${(w0 * S).toFixed(1)}x${(h0 * S).toFixed(1)}|${S}|${pv}|${(window.SET && SET.lang) || ''}`;
    } catch (e) { return direct(); }
    const rt = performance.now();
    let E = CCACHE.map.get(key);
    if (!E) {
      // (a size seen once may be a card growing in an animation: drawn as before until it is seen again)
      const n = CCACHE.seen.get(key);
      if (!n || rt - n > 1500) { if (CCACHE.seen.size > 3000) CCACHE.seen.clear(); CCACHE.seen.set(key, rt); return direct(); }
    }
    if (!E || rt > E.again) {
      const pad = Math.ceil(10 * RES + 3), cw = Math.ceil(w0 * S) + 2 * pad, chh = Math.ceil(h0 * S) + 2 * pad;
      const cv = E ? E.c : document.createElement('canvas'); cv.width = cw; cv.height = chh;
      const g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, pad - x0 * S, pad - y0 * S);
      const keep = ctx, imgBase = img; let miss = false, r;
      img = src => { const i = imgBase(src); if (i instanceof HTMLImageElement && (!i.complete || !i.naturalWidth)) miss = true; return i; };
      ctx = g;
      try { r = base.call(this, c, x0, y0, w0, h0, now, opt); } catch (e) { r = false; } finally { ctx = keep; img = imgBase; }
      if (!r) { if (E) CCACHE.map.delete(key); return direct(); }
      const gen = E ? E.gen + 1 : 0;
      // (drawn again a little later, twice, in case a monster's sprite was still loading; at once while a picture is missing)
      E = { c: cv, pad, gen, again: miss ? rt + 250 : gen === 0 ? rt + 1200 : gen === 1 ? rt + 4000 : Infinity };
      CCACHE.made++;
    } else CCACHE.hits++;
    CCACHE.map.delete(key); CCACHE.map.set(key, E);
    while (CCACHE.map.size > CCACHE.max) CCACHE.map.delete(CCACHE.map.keys().next().value);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(E.c, Math.round(x0 * S + t.e) - E.pad, Math.round(y0 * S + t.f) - E.pad);
    ctx.restore();
    return true;
  };
}

;
// ==== js/hubtapguard.js ====
'use strict';
// THE HUB'S FIRST MOMENT TAKES NO TAPS (2026-12-22, the user: "CONTINUE goes to HUB always goes to HUB seems to be pressing more
// then once and that leads to also clicking invade"; BUILD IT). The title's CONTINUE button sits inside the hub's big INVADE tile
// (invasion.js INV_TILE), so a second tap, or a tap made again while a slow phone held the title, landed on INVADE the moment the
// hub came up. Now, for the hub's first HUBTAP.ms of shown time (m.t, which grows by at most 50 ms a frame, so a freeze cannot
// use it up), a tap or click on the hub does nothing. Keys still work. The same goes for a hub that comes back after Deck, Summon
// and the rest (main.js makes a fresh hubMenu then). Loaded last, so it wraps every other updateHub from outside.
const HUBTAP = { ms: 400 };
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (m && (m.t || 0) < HUBTAP.ms && mouse.click) mouse.click = false;
    return uh(game, m, dt);
  };
}

;
// ==== js/advcard.js ====
'use strict';
// THE WAY INTO THE WORLD (2026-12-22, lag report ERFDP8: pressing ADVENTURE builds the whole world, makeOverworld, in one go:
// 330-450 ms on this PC, the hub stood still for 0.6-0.7 s on the user's phone. The user picked mock-up A,
// _mockups/adventure_card_options.jpg). ADVENTURE from the hub now shows a card first: the hub's own picture of Hearthvale
// (pvp.js HUB_SNAP) fades in over ADVCARD.inMs, the place's name in gold on a dark band at the bottom, "The road out of the
// hub is opening..." under it. The world is built behind the whole card (the screen keeps showing it while the build runs),
// and the card then fades out over the first moments in the world (ADVCARD.outMs).
//   Words: HEARTHVALE, or the area you left off in (main.js goAdventure, pr.lastPos) with "Back where you left off...".
//   Not for: a first day or the beach start (firstday.js, beachstart.js: their own way in), an online room, a hub with no
//   picture yet, or ADVCARD.on = false; those go in at once, as before.
//   While the card fades in the hub takes no taps or keys. If something else takes the game out of the hub meanwhile (an
//   invasion crossing), the card goes and nothing is built.
// Loaded last (boot.js FILES), so it wraps every other goAdventure from outside.
const ADVCARD = { on: true, inMs: 220, outMs: 380, slice: 30, ahead: 500, most: 4000, s: null, go: false };
{
  const ga = GAME.goAdventure;
  GAME.goAdventure = function (...a) {
    const S = ADVCARD, pr = this.profile;
    let skip = ADVCARD.go || !S.on || !!S.s || this.scene !== 'hub' || !!this.net || typeof HUB_SNAP === 'undefined' || !HUB_SNAP || !pr;
    try { if (!skip && ((typeof fdIsFresh === 'function' && fdIsFresh(pr)) || (typeof bsOn === 'function' && bsOn(pr)))) skip = true; } catch (e) { skip = true; }
    if (skip) return ga.apply(this, a);
    S.s = { t: 0, a, self: this, phase: 'in', words: advCardWords(pr), call: ga };
  };
}
// the ground beside the view that is not painted yet (world.js bgIdleNext, from where you will stand)
function advCardAhead(w) {
  const bg = w.bg; if (!w.overworld || !bg || !bg.lazy || !bg.chunks) return null;
  const vw = VW / (w.zoom || ZOOM); return bgIdleNext(bg, { x: clamp(w.player.x - vw / 2, 0, Math.max(0, WILDS.w * T - vw)) }, vw);
}
// the name in gold and the line under it
function advCardWords(pr) {
  let place = 'HEARTHVALE', line = 'The road out of the hub is opening...';
  try {
    const L = spotLast(pr);
    if (L && isFinite(L.x) && isFinite(L.y) && typeof regionIndexAt === 'function' && typeof regionName === 'function') {
      const R = REGIONS[regionIndexAt(L.x)], nm = String(regionName(regionIndexAt(L.x)) || '').replace(/^.*· /, '').replace(/ \(.*$/, '');
      if (R && !R.town && nm) { place = nm.toUpperCase(); line = 'Back where you left off...'; }
    }
  } catch (e) {}
  return { place, line };
}
function advCardDraw(k, S) {
  if (!(k > 0) || typeof HUB_SNAP === 'undefined' || !HUB_SNAP) return;
  const W = VW, H = VH;
  resetView(); ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(HUB_SNAP, 0, 0, W, H);
  ctx.fillStyle = 'rgba(14,9,6,0.18)'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, H - 100, 0, H - 40); g.addColorStop(0, 'rgba(14,9,6,0)'); g.addColorStop(0.35, 'rgba(14,9,6,0.72)'); g.addColorStop(1, 'rgba(14,9,6,0.82)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const P = S.words.place; let sz = 26; while (sz > 14 && textW(P, sz) > W - 40) sz -= 2;
  text(P, W / 2, H - 58, '#ffd27a', sz);
  text(S.words.line, W / 2, H - 34, '#ffe9a8', 10);
  // (three small lights, the middle one lit, stepping along while the card fades in)
  const on = Math.floor(S.t / 120) % 3;
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i === on ? '#ffd27a' : 'rgba(255,233,168,0.35)'; ctx.fillRect(Math.round(W / 2 - 10 + i * 8), H - 22, 4, 4); }
  ctx.restore(); resetView();
}
{
  const fb = frameBody;
  frameBody = (now, dt) => {
    const S = ADVCARD.s;
    if (!S) return fb(now, dt);
    const g = S.self;
    if (S.phase === 'in') {
      if (g.scene !== 'hub') { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      fb(now, dt);
      S.t += Math.min(dt, 50);
      advCardDraw(S.t / ADVCARD.inMs, S);
      if (S.t >= ADVCARD.inMs) S.phase = 'build';
      return;
    }
    if (S.phase === 'build') {
      // (the whole card was shown last frame and stays on screen while the world is built)
      if (g.scene !== 'hub') { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      // (the hub's button closed its menu, but main.js frameBody made a fresh hub menu while the card faded in: closed again here,
      // or it stayed open over the world)
      if (g.menu && g.menu.type === 'hub') g.closeMenu();
      ADVCARD.go = true;
      try { S.call.apply(g, S.a); } catch (e) { ADVCARD.s = null; throw e; } finally { ADVCARD.go = false; }
      // (2026-12-27, lag report DKM6AZ, BUILD IT: the view was painted in this same frame, 0.4 s of the 0.5-1 s the card stood still, and the ground
      // beside it just after, while you walked: one stop of 0.7 s. Both are painted now behind the card, a slice a frame, its lights moving)
      if (typeof tfNext === 'function' && tfNext(g.world)) { S.phase = 'paint'; S.t0 = performance.now(); S.seen = 0; tfSlowStart(); advCardDraw(1, S); return; }
      S.phase = 'out'; S.t = 0;
      fb(now, dt);
      advCardDraw(1, S);
      return;
    }
    if (S.phase === 'paint') {
      const w = g.world, t = performance.now();
      if (g.scene !== 'world' || !w || !w.player) { ADVCARD.s = null; return fb(now, dt); }
      pressed.clear(); typed.length = 0; mouse.click = false;
      if (g.net && g.net.role === 'host') netHostTick(g, w, dt);
      let ch = null;
      while (performance.now() - t < ADVCARD.slice) {
        ch = tfNext(w); if (!ch) { S.seen = S.seen || performance.now(); ch = performance.now() - S.seen < (tfSlow() ? TFSLOW.ahead : ADVCARD.ahead) ? advCardAhead(w) : null; }
        if (!ch || !bgJobRun(w.bg, ch, Math.max(1, ADVCARD.slice - (performance.now() - t)))) break;
      }
      S.t += Math.min(dt, 50); S.long = Math.max(S.long || 0, performance.now() - t);
      if (!ch || performance.now() - S.t0 > ADVCARD.most + (tfSlow() ? TFSLOW.ahead : 0)) { S.phase = 'out'; S.t = 0; ADVCARD.last = { ahead: Math.round(S.seen ? performance.now() - S.seen : 0), ms: Math.round(performance.now() - S.t0), slice: Math.round(S.long) }; fb(now, dt); }
      advCardDraw(1, S);
      return;
    }
    fb(now, dt);
    S.t += Math.min(dt, 50);
    if (S.t >= ADVCARD.outMs || g.scene === 'hub' || g.scene === 'title') { ADVCARD.s = null; return; }
    advCardDraw(1 - S.t / ADVCARD.outMs, S);
  };
}

;
// ==== js/debuffs.js ====
'use strict';
// DEBUFFS (2026-12-22, DEBUFFS_PLAN.md; the user: "every enemy NPC can give you debuffs at random ... give them a debuff some
// mild other life threatning", "being hit by the same debuff stacks the timer", icons: "B: GlitchedSpirit tiles").
//   ICONS     one sheet for every debuff (assets/ui/status_icons.png, tools/build_status_icons.py; GlitchedSpirit's animated
//             tiles, CC-BY 3.0, and tiles drawn to match). dbIcon() draws one; the list on the left (buffbar.js), the tile over
//             the hero's head (hud.js) and the chips by a monster's bar (world.js) all use it.
//   STACKING  the same debuff again adds its time to what is left, up to DBX.cap times one hit's length (burn and poison also
//             keep the stronger tick). Goes for the old ones too (combat.js applyStatus, wrapped here) and for monsters.
//   ON HIT    any monster's blow that lands on you has a small chance (DBX.chance; more from a strong one) to leave a debuff:
//             mostly the one its element gives, else a mild one; now and then (DBX.deadly) a life-threatening one, but only
//             from a strong monster (rank A and up, or an elite / mini-boss / alpha). Bosses keep their own. Never in the dojo,
//             a duel, or on the training dummy.
//   WAYS OUT  the cure potion and the full potion (inventory.js: they clear every status), resting, the Purge bond card, a
//             goddess's prayer; a dash shakes off Charmed, five dashes break Petrify.
// Every new debuff lives in a.status like the old ones (times in ms; a monster is kept as its id, never the object), so
// anything that clears a.status clears these too.
const DBX = {
  sheet: 'assets/ui/status_icons.png',
  cap: 3,                 // stacking: at most 3x one hit's length
  chance: 0.06,           // a normal monster's landed blow
  chanceStrong: 0.10,     // rank A and up, elites, mini-bosses, alphas
  deadly: 0.05,           // of the debuffs a strong monster leaves, this share is a life-threatening one
  serious: 0.3,           // of the rest (when the element gives none), this share is a serious one
  elemental: 0.7,         // how often the monster's element picks the debuff (when it has one)
  frame: 150, frameDrawn: 600,   // ms per frame: GlitchedSpirit's tiles, the two-frame drawn ones
};
// key: [sheet row, frames, drawn here (slower frames)]
const DB_ICON = { burn: [0, 8], poison: [1, 8], freeze: [2, 8], shock: [3, 8], exhaust: [4, 2, 1], slow: [5, 2, 1], crack: [6, 2, 1],
  taunt: [7, 2, 1], mcurse: [8, 2, 1], soak: [9, 6], charm: [10, 8], blind: [11, 2, 1], weak: [12, 2, 1], daze: [13, 5],
  silence: [14, 2, 1], bleed: [15, 2, 1], frostbite: [16, 2, 1], cursed: [17, 2, 1], confuse: [18, 2, 1], doom: [19, 2, 1],
  petrify: [20, 2, 1], venom: [21, 8], pressure: [22, 2, 1] };   // (pressure: Spiritual Pressure, martialgod.js, 2026-12-24)
function dbIcon(key, x, y, s, now) {
  const R = DB_ICON[key], im = R && img(DBX.sheet);
  if (!R || !im || !im.naturalWidth) return false;
  const f = Math.floor((now || performance.now()) / (R[2] ? DBX.frameDrawn : DBX.frame)) % R[1];
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, f * 16, R[0] * 16, 16, 16, x, y, s, s); ctx.restore();
  return true;
}
// the new debuffs: name, colour (list bar, float), one hit's length (ms), tier
// (2026-12-22, the user: "double the base debuff timer": every ms below doubled, 3 s -> 6 s and so on)
const DEBUFFS = {
  soak:      { name: 'Soaked',      col: '#7aa8ff', ms: 6000, tier: 1 },
  charm:     { name: 'Charmed',     col: '#ff9ad0', ms: 3000, tier: 1 },
  blind:     { name: 'Blinded',     col: '#e8e0ff', ms: 6000, tier: 1 },
  weak:      { name: 'Weakened',    col: '#c8c0d0', ms: 8000, tier: 1 },
  daze:      { name: 'Dazed',       col: '#fff08a', ms: 1600, tier: 1, immune: 5000 },
  silence:   { name: 'Silenced',    col: '#ffffff', ms: 8000, tier: 2 },
  bleed:     { name: 'Bleeding',    col: '#ff5a6a', ms: 10000, tier: 2, stacks: 5, dps: 0.06 },
  frostbite: { name: 'Frostbite',   col: '#aee2ff', ms: 10000, tier: 2, stacks: 5, freeze: 1500 },
  cursed:    { name: 'Cursed',      col: '#ff6a8a', ms: 12000, tier: 2, heal: 0.5 },
  confuse:   { name: 'Confused',    col: '#ff9ad0', ms: 4000, tier: 2 },
  doom:      { name: 'Doom',        col: '#ff4a5a', ms: 20000, tier: 3, nostack: 1 },
  petrify:   { name: 'Petrify',     col: '#c0b8c8', ms: 8000, tier: 3, nostack: 1, stuck: 2000, taps: 5 },
  venom:     { name: 'Deep Venom',  col: '#ff7ad8', ms: 12000, tier: 3, nostack: 1, dps: 0.08 },
};
// the old ones' single-hit lengths (combat.js applyStatus) for the stacking cap
const DB_OLD = { burn: 3000, poison: 4000, freeze: 2000, shock: 500, crack: 4000, slow: 2500 };
// the old ones last twice as long on the hero too (the user, 2026-12-22); a monster's own statuses from your spells stay as they were
const DB_HERO_X = 2, DB_OLD_KEYS = Object.keys(DB_OLD);
const dbOnHero = a => { try { return !!a && a === GAME.world.player; } catch (e) { return false; } };
const dbLeft = v => (typeof v === 'number' ? v : v && typeof v.t === 'number' ? v.t : 0);
const dbHas = (a, k) => !!(a && a.status && dbLeft(a.status[k]) > 0);
// a status's time (number or {t}) grows by ms, up to cap x one hit
function dbStackTime(old, ms, one) { return Math.min(Math.max(one, ms) * DBX.cap, Math.max(0, dbLeft(old)) + ms); }
// the slow from bosses, cave hazards and traps: now it stacks too
function dbAddSlow(a, ms) { if (!a || !a.status) return; const m = dbOnHero(a) ? DB_HERO_X : 1; a.status.slow = dbStackTime(a.status.slow, ms * m, Math.max(ms, DB_OLD.slow) * m); }

// ---- putting one on
function applyDebuff(world, def, key, att) {
  const D = DEBUFFS[key], s = def && def.status; if (!D || !s || def.dead) return false;
  const now = performance.now();
  if (key === 'daze' && def._dazeImm > now) return false;
  const had = s[key], aid = att && att.id;
  if (key === 'bleed') s.bleed = { t: dbStackTime(had, D.ms, D.ms), n: Math.min(D.stacks, ((had && had.n) || 0) + 1), dps: Math.max((had && had.dps) || 0, ((att && att.atk) || 10) * D.dps) };
  else if (key === 'frostbite') {
    const n = ((had && had.n) || 0) + 1;
    if (n >= D.stacks) { delete s.frostbite; s.freeze = dbStackTime(s.freeze, D.freeze * (s.soak ? 2 : 1), DB_OLD.freeze); floatText(world, def.x, def.y - 50, 'FROZEN SOLID', '#bff0ff', 9); return true; }
    s.frostbite = { t: dbStackTime(had, D.ms, D.ms), n };
  }
  else if (key === 'charm') s.charm = { t: dbStackTime(had, D.ms, D.ms), src: aid };
  else if (key === 'doom') { if (had) return false; s.doom = { t: D.ms, src: aid }; }
  else if (key === 'petrify') { if (had) return false; s.petrify = { t: D.ms, taps: 0, stuck: 0 }; }
  else if (key === 'venom') { if (had) return false; s.venom = { t: D.ms, k: 0, dps: ((att && att.atk) || 10) * D.dps, acc: 0 }; }
  else s[key] = dbStackTime(had, D.ms, D.ms);
  if (key === 'daze') def._dazeImm = now + D.ms + D.immune;
  floatText(world, def.x, def.y - 50, D.name.toUpperCase(), D.col, D.tier >= 3 ? 10 : 8);
  if (D.tier >= 3 && world.player === def && window.GAME && typeof GAME.toast === 'function') {
    GAME.toast({ doom: 'Doom! Beat that monster or heal to full within 10 s', petrify: 'Turning to stone! Dash five times to break free',
      venom: 'Deep Venom! It grows stronger: drink a potion or heal' }[key], D.col);
  }
  return true;
}
// the old elements' statuses, through combat.js applyStatus (stacking, Soaked doubling freeze and shock)
function dbOldStatus(def, el, base) { applyStatus(def, el, base); }

// ---- which one a monster's blow leaves
const DB_ELEM = { fire: ['burn'], ice: ['frostbite', 'frostbite', 'freeze'], lightning: ['shock'], poison: ['poison'], earth: ['crack'],
  wind: ['daze', 'confuse'], dark: ['cursed', 'silence'], holy: ['blind'] };
const DB_MILD = ['soak', 'charm', 'blind', 'weak', 'daze', 'slow'], DB_SERIOUS = ['silence', 'bleed', 'frostbite', 'cursed', 'confuse'], DB_DEADLY = ['doom', 'petrify', 'venom'];
const dbStrong = m => (m.tier || 0) >= 4 || !!(m.eliteEvt || m.miniBoss || m.alphaKey || m.elite);
function dbMonsterEl(m) { try { const S = SPECIES[m.sp]; return S && S.spell ? S.spell.el : null; } catch (e) { return null; } }
function dbRollOnHit(world, att, def) {
  if (!att || att.kind !== 'monster' || att.ally || att.pet || att.boss || att.dummy || !def || def !== world.player) return;
  if (world.dojoRoom || def.dojoGuard || def.duelLive || def.dead || def.hp <= 0) return;
  const strong = dbStrong(att);
  if (Math.random() >= (strong ? DBX.chanceStrong : DBX.chance)) return;
  const pick = L => L[Math.floor(Math.random() * L.length)];
  if (strong && Math.random() < DBX.deadly) { applyDebuff(world, def, pick(DB_DEADLY), att); return; }
  const E = DB_ELEM[dbMonsterEl(att)];
  const k = E && Math.random() < DBX.elemental ? pick(E) : Math.random() < DBX.serious ? pick(DB_SERIOUS) : pick(DB_MILD);
  const base = att.atk || 10;
  if (k === 'burn') dbOldStatus(def, 'fire', base); else if (k === 'poison') dbOldStatus(def, 'poison', base);
  else if (k === 'freeze') dbOldStatus(def, 'ice', base); else if (k === 'shock') dbOldStatus(def, 'lightning', base);
  else if (k === 'crack') dbOldStatus(def, 'earth', base); else if (k === 'slow') dbAddSlow(def, DB_OLD.slow);
  else { applyDebuff(world, def, k, att); return; }
  const nm = { burn: 'BURNING', poison: 'POISONED', freeze: 'FROZEN', shock: 'SHOCKED', crack: 'ARMOUR CRACKED', slow: 'SLOWED' }[k];
  floatText(world, def.x, def.y - 50, nm, '#ffb0a0', 8);
}

// ---- stacking for the old statuses (combat.js applyStatus replaced them before)
{
  const as = applyStatus;
  const EL_KEY = { fire: 'burn', poison: 'poison', ice: 'freeze', lightning: 'shock', earth: 'crack' };
  applyStatus = function (def, el, base, att) {
    const s = def && def.status, k = EL_KEY[el]; if (!s || !k) return as.apply(this, arguments);
    // on the hero: twice as long (mAdd) and a cap of three doubled hits (m); inside a monster's blow the blow's own wrapper below
    // doubles what it added, so here only the cap grows
    const old = s[k], wet = !!s.soak, m = dbOnHero(def) ? DB_HERO_X : 1, mAdd = DBX._inHit ? 1 : m;
    const r = as.apply(this, arguments);
    if (!s[k]) return r;
    if (k === 'burn' || k === 'poison') {
      if (s[k] !== old) {
        s[k].t *= mAdd;
        if (old) { s[k].t = dbStackTime(old, s[k].t, DB_OLD[k] * m); s[k].dps = Math.max(s[k].dps || 0, old.dps || 0); s[k].acc = old.acc || 0; s[k].cc = Math.max(s[k].cc || 0, old.cc || 0); }
      }
    } else {
      const add = s[k] * mAdd * (wet && k !== 'crack' ? 2 : 1);   // Soaked: freeze and shock last twice as long
      s[k] = old ? dbStackTime(old, add, DB_OLD[k] * m) : add;
    }
    return r;
  };
}

// ---- their effects on a blow: Blinded misses, Weakened hits softer; and the roll for a new one after a monster's blow lands
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (att && att.status && def && att !== def && opts && !opts.reflected) {
      if (dbHas(att, 'blind') && !opts.spell && Math.random() < 0.25) { floatText(world, def.x, def.y - 34 - (def.z || 0), 'MISS', '#e8e0ff'); return true; }
      if (dbHas(att, 'weak')) opts = Object.assign({}, opts, { base: opts.base * 0.8 });
    }
    const hp0 = def ? def.hp : 0, guarded = def && def.state === 'block';
    // a monster's blow on the hero: whatever time it adds to an old status (its venom and frost passives, its chill twist, its spell)
    // is added twice (the user, 2026-12-22: "double the base debuff timer")
    const onHero = dbOnHero(def) && att && att.kind === 'monster' && !att.ally && !att.pet && def.status;
    const before = onHero ? DB_OLD_KEYS.map(k => dbLeft(def.status[k])) : null;
    let r; DBX._inHit = !!onHero;
    try { r = dd.call(this, world, att, def, opts); } finally { DBX._inHit = false; }
    if (onHero && def.status) DB_OLD_KEYS.forEach((k, i) => {
      const v = def.status[k], now = dbLeft(v); if (!(now > 0) || now === before[i]) return;
      // more time: add it again. Less time (a passive that sets a fresh 1.5 s over a longer one): that is a new hit, so it stacks
      const add = now > before[i] ? now - before[i] : now, base = now > before[i] ? now : before[i];
      const t = Math.max(base, Math.min(Math.max(DB_OLD[k], add) * DB_HERO_X * DBX.cap, base + add * (now > before[i] ? 1 : DB_HERO_X)));
      if (typeof v === 'number') def.status[k] = t; else if (v && typeof v.t === 'number') v.t = t;
    });
    if (def && def.hp < hp0 && !guarded && !(opts && opts.reflected)) dbRollOnHit(world, att, def);   // (a blocked blow leaves none)
    return r;
  };
}
// Cursed halves healing; any heal stops Deep Venom
{
  const hl = heal;
  heal = function (world, a, amt, quiet) {
    if (a && a.status) {
      if (dbHas(a, 'cursed')) amt *= DEBUFFS.cursed.heal;
      if (a.status.venom && amt >= 1) { delete a.status.venom; floatText(world, a.x, a.y - 58, 'VENOM CURED', '#b8ffb0', 8); }
    }
    return hl.call(this, world, a, amt, quiet);
  };
}
// Soaked and Petrify slow you
{
  const so = speedOf;
  speedOf = function (a) {
    let s = so.apply(this, arguments); const S = a && a.status; if (!S) return s;
    if (dbHas(a, 'soak')) s *= 0.85;
    if (S.petrify) s *= S.petrify.stuck > 0 ? 0 : 0.2 + 0.8 * Math.max(0, S.petrify.t) / DEBUFFS.petrify.ms;
    return s;
  };
}

// ---- every frame: the clocks, the damage, and what they do to your controls
function dbTick(world, a, dt, input) {
  const s = a.status, now = performance.now();
  for (const k of ['soak', 'blind', 'weak', 'daze', 'silence', 'cursed', 'confuse']) if (s[k]) { s[k] -= dt; if (s[k] <= 0) delete s[k]; }
  const hurt = (d, col, st) => { if (st && typeof dmgTallyTick === 'function') dmgTallyTick(st, d);
    const floor = a.dojoGuard || a.duelLive ? 1 : 0; a.hp = Math.max(floor, a.hp - d);
    floatText(world, a.x, a.y - 30 - (a.z || 0), String(d), col, 8);
  };
  const moving = !!(input && (input.mx || input.my));
  if (s.bleed) {   // each drop bleeds; standing still lets it close twice as fast
    const B = s.bleed; B.t -= dt * (moving ? 1 : 2); B.acc = (B.acc || 0) + B.dps * B.n * dt / 1000;
    if (B.acc >= 1) { const d = Math.floor(B.acc); B.acc -= d; hurt(d, '#ff5a6a', B); }
    if (B.t <= 0) delete s.bleed;
  }
  if (s.frostbite) { s.frostbite.t -= dt; if (s.frostbite.t <= 0) delete s.frostbite; }
  if (s.charm) {   // drift toward the one who charmed you
    s.charm.t -= dt; const src = s.charm.src != null && world.actors.find(o => o.id === s.charm.src);
    if (s.charm.t <= 0 || !src || src.dead) delete s.charm;
    else { const dx = src.x - a.x, dy = src.y - a.y, d = Math.hypot(dx, dy); if (d > 18) moveBy(world, a, dx / d * 30 * dt / 1000, dy / d * 30 * dt / 1000); }
  }
  if (s.venom) {   // grows every second
    const V = s.venom; V.t -= dt; V.k += dt; V.acc += V.dps * (1 + V.k / 2000) * dt / 1000;   // (grows half as fast since its time doubled, so it hurts twice as much, not 3.5x)
    if (V.acc >= 1) { const d = Math.floor(V.acc); V.acc -= d; hurt(d, '#ff7ad8', V); }
    if (V.t <= 0) delete s.venom;
  }
  if (s.doom) {   // a countdown: at 0 you drop to 1 HP (never dead: a calm game); lifted if its monster falls or you heal to full
    const Dm = s.doom; Dm.t -= dt; const src = Dm.src != null && world.actors.find(o => o.id === Dm.src);
    if (!Dm.star && (!src || src.dead || src.dying || a.hp >= a.maxHp - 0.5)) { delete s.doom; floatText(world, a.x, a.y - 58, 'DOOM LIFTED', '#ffe9a8', 9); world.rings.push({ x: a.x, y: a.y - 10, r: 22, t: 0, col: '#ffe9a8' }); }
    else if (Dm.t <= 0) { delete s.doom; if (Dm.hit) a.hp = Math.max(1, a.hp - Math.round(Dm.hit)); else if (a.hp > 1) a.hp = 1; floatText(world, a.x, a.y - 58, 'DOOM', '#ff4a5a', 11); world.shake = Math.max(world.shake || 0, 2); }
  }
  if (s.petrify) {
    const Pt = s.petrify;
    if (Pt.stuck > 0) { Pt.stuck -= dt; if (Pt.stuck <= 0) { delete s.petrify; floatText(world, a.x, a.y - 50, 'FREE', '#e8e0ff', 8); } }
    else { Pt.t -= dt; if (Pt.t <= 0) { Pt.t = 0; Pt.stuck = DEBUFFS.petrify.stuck * (Pt.short || 1); floatText(world, a.x, a.y - 50, 'STONE', '#c0b8c8', 10); } }
  }
  if (!input) return input;
  // dash presses: shake off Charmed; five break Petrify
  const dashNow = !!input.dash, press = dashNow && !a._dbDash; a._dbDash = dashNow;
  if (press && s.charm) { delete s.charm; floatText(world, a.x, a.y - 50, 'SHOOK IT OFF', '#ffd0e8', 8); }
  if (press && s.petrify) { if (++s.petrify.taps >= DEBUFFS.petrify.taps) { delete s.petrify; floatText(world, a.x, a.y - 50, 'BROKE FREE', '#e8e0ff', 9); world.rings.push({ x: a.x, y: a.y - 10, r: 20, t: 0, col: '#e8e0ff' }); } }
  const dazed = dbHas(a, 'daze'), stone = s.petrify && s.petrify.stuck > 0;
  if (!dazed && !stone && !dbHas(a, 'silence') && !dbHas(a, 'confuse')) return input;
  const inp = Object.assign({}, input);
  if (dazed || stone) { inp.mx = 0; inp.my = 0; inp.atk = false; inp.dash = false; inp.spell = inp.spell ? inp.spell.map(() => false) : inp.spell; return inp; }
  if (dbHas(a, 'silence') && inp.spell && inp.spell.some(Boolean)) {
    inp.spell = inp.spell.map(() => false);
    if (!(a._silT > now)) { a._silT = now + 900; floatText(world, a.x, a.y - 50, 'SILENCED', '#ffffff', 8); }
  }
  if (dbHas(a, 'confuse')) { inp.mx = -(inp.mx || 0); inp.my = -(inp.my || 0); }
  return inp;
}
{
  const ua = updateActor;
  let hooked = false;
  updateActor = function (world, a, dt, input) {
    if (!hooked) {   // a goddess's prayer lifts every debuff too (after every file has run: bsPray lives in a later file)
      hooked = true;
      if (typeof bsPray === 'function') { const bp = bsPray; bsPray = function (game) { const r = bp.apply(this, arguments); const p = game && game.world && game.world.player; if (p) dbCureAll(p); return r; }; }
    }
    if (a && a.status && !a.dead && dt > 0) {
      const inp = dbTick(world, a, dt, input);
      if (inp !== input) return ua.call(this, world, a, dt, inp);
    }
    return ua.apply(this, arguments);
  };
}
// clears every debuff (the Purge bond card, a goddess)
function dbCureAll(a) {
  if (!a || !a.status) return;
  for (const k of Object.keys(DEBUFFS).concat(['burn', 'poison', 'freeze', 'shock', 'crack', 'slow'])) delete a.status[k];
}
if (typeof BOND_MAIN !== 'undefined') for (const B of BOND_MAIN) if (B.key === 'purge') {
  const run = B.run, when = B.when;
  B.run = function (w, a, p) { const r = run.apply(this, arguments); bondParty(w, a).forEach(dbCureAll); return r; };
  B.when = function (w, a) { return when.apply(this, arguments) || bondParty(w, a).some(q => q.status && Object.keys(DEBUFFS).some(k => q.status[k])); };
}

// ---- the list on the left (buffbar.js BUFFS): the new ones, after the old bad ones
if (typeof BUFFS !== 'undefined') {
  const at = BUFFS.findIndex(B => B.key === 'taunt');
  const rows = Object.keys(DEBUFFS).map(k => ({ key: k, name: DEBUFFS[k].name, mark: '!', col: DEBUFFS[k].col, bad: true,
    get: a => { const v = a.status && a.status[k]; if (!v) return 0; if (k === 'petrify' && v.stuck > 0) return v.stuck; return dbLeft(v); },
    val: k === 'bleed' || k === 'frostbite' ? a => { const v = a.status[k], t = dbLeft(v); return `${v.n}x ${(t / 1000).toFixed(t < 10000 ? 1 : 0)}s`; } : null }));
  for (const R of rows) if (!R.val) delete R.val;
  // the life-threatening ones go first of the bad ones, so the list never hides them under "+N more"; the rest after the old ones
  const deadly = rows.filter(R => DEBUFFS[R.key].tier >= 3), rest = rows.filter(R => DEBUFFS[R.key].tier < 3);
  BUFFS.splice(at < 0 ? BUFFS.length : at, 0, ...rest);
  const firstBad = BUFFS.findIndex(B => B.bad);
  BUFFS.splice(firstBad < 0 ? BUFFS.length : firstBad, 0, ...deadly);
}

;
// ==== js/stardebuffs.js ====
'use strict';
// THE STAR LEAVES EVERY DEBUFF, AND NO HIT IS WASTED (2026-12-27, the user: "level card star acendent seems weak", then "build all 4
// and its attack also gives every debuff with a 95% chance for the to land").
//   lcHitFoe / lcSpread   shared by the Star, the Moonwatch and the Portrait (starmoon.js, puzzle.js): a hit lands where its foe IS when
//             it lands, not where it stood at the cast; hits beyond the number of foes go round again (before, five beams on one foe
//             were one hit and four misses, though lvbalance.js counts all five into the card's power).
//   starDebuffs           each falling star leaves the 6 old statuses and the 13 of debuffs.js, STARDB.chance for each one, once a
//             cast a foe. Burn and poison tick from a share of the WHOLE cast, so a new level never makes them weaker.
//   ON MONSTERS           debuffs.js was written for the hero: Dazed, Silenced and Confused only changed the controls. Here a dazed (or
//             stone) monster stands, a silenced one casts nothing, a confused one walks the wrong way.
//   THE BIG ONES          (bosses, mini bosses, Guardians, Alphas, elites, other hunters) are held a third as long, and Doom is a blow
//             worth one whole cast instead of a drop to 1 HP, or every boss would fall to a countdown.
// Never on your own hero: an invader's Star does its damage only.
const STARDB = { chance: 0.95, tick: 0.4, big: 1 / 3, doom: 1, old: ['fire', 'poison', 'ice', 'lightning', 'earth'], hold: ['freeze', 'shock', 'slow', 'soak', 'charm', 'daze', 'silence', 'confuse'] };
// (the 13 of debuffs.js, read before martialgod.js adds Spiritual Pressure: that one is OmegaKingX's own, and only wears off a hero)
STARDB.keys = Object.keys(DEBUFFS);
const dbBig = a => !!(a && (a.kind === 'player' || a.boss || a.miniBoss || a.oraidBoss || a.alphaKey || a.eliteEvt || a.elite || a.guardian != null || a.dummy));
// a hit on one foe, where it stands as it lands; a foe already down hands it to the nearest one still up
function lcHitFoe(world, a, o, d, r, opts, fx, reach = 220) {
  world.timers.push({ t: d, fn: () => {
    if (a.dead) return; let q = o;
    if (!q || q.dead || q.dying) { q = null; let bd = reach; for (const e of enemiesOf(world, a)) { const k = Math.hypot(e.x - a.x, e.y - a.y); if (!e.dead && !e.dying && k < bd) { bd = k; q = e; } } }
    if (!q) return; if (fx) fx(q); strike(world, a, q.x, q.y, r, 0, opts);
  } });
}
// n hits shared out over the foes, one after another, going round again
function lcSpread(foes, n, fn) { if (foes.length) for (let i = 0; i < n; i++) fn(foes[i % foes.length], i); }
function starDebuffs(world, att, def, whole) {
  const s = def.status = def.status || {}, big = dbBig(def), now = performance.now(), F = world.floats.length, X = world.fx.length, had = {}, dn0 = s.doom; let n = 0;
  for (const k of STARDB.hold) had[k] = dbLeft(s[k]);
  const roll = () => Math.random() < STARDB.chance;
  for (const el of STARDB.old) if (roll()) { applyStatus(def, el, whole * STARDB.tick, att); n++; }
  if (roll()) { dbAddSlow(def, DB_OLD.slow); n++; }
  for (const k of STARDB.keys) if (roll()) { if (applyDebuff(world, def, k, att) || dbHas(def, k)) n++; }
  for (const k of ['bleed', 'venom']) if (s[k]) dmgOwn(s[k], att);
  if (s.doom && dn0 !== s.doom) s.doom.star = true;   // (it runs to its end: a foe whose armour took the blow is still at full health, which would lift it at once)
  if (big) {
    for (const k of STARDB.hold) { const v = s[k]; if (!v) continue; const t = Math.max(had[k], ((DEBUFFS[k] || {}).ms || DB_OLD[k]) * STARDB.big); if (typeof v === 'number') s[k] = Math.min(v, t); else v.t = Math.min(v.t, t); }
    if (s.petrify) s.petrify.short = STARDB.big; if (s.doom && !s.doom.hit) s.doom.hit = whole * STARDB.doom;
  }
  // (one line and the star's own light instead of up to nineteen words and five bursts over one foe)
  world.floats.length = Math.min(world.floats.length, F); world.fx.length = Math.min(world.fx.length, X);
  if (n && !(def._sdbSay > now)) { def._sdbSay = now + 900; floatText(world, def.x, def.y - 50, `${n} DEBUFFS`, '#bfe4ff', 8); }
  return n;
}
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const S = opts && opts.starDb; if (!S) return dd.apply(this, arguments);
    const guard = def && def.state === 'block', r = dd.apply(this, arguments);
    // (a foe that sidesteps the blow still gets them, or the 95% would be less; a raised guard keeps them off)
    if (r !== false && !guard && def && !def.dead && def.hp > 0 && !dbOnHero(def) && !S.seen.has(def)) { S.seen.add(def); starDebuffs(world, att, def, S.whole); }
    return r;
  };
}
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const s = m.status; if (!s || m.ally || !(s.daze || s.silence || s.confuse || s.petrify)) return ai(world, m, dt);
    if (dbHas(m, 'daze') || (s.petrify && s.petrify.stuck > 0)) { if (m.windup && !dbBig(m)) m.windup = null; m.vx = m.vy = 0; if (m.state === 'free') setAnim(m, 'idle', true); return; }
    const x = m.x, y = m.y, sp = m.spell, hush = dbHas(m, 'silence') && sp; if (hush) m.spell = null;
    try { ai(world, m, dt); } finally { if (hush && m.spell === null) m.spell = sp; }
    if (dbHas(m, 'confuse') && m.state === 'free') { const dx = m.x - x, dy = m.y - y; if ((dx || dy) && Math.hypot(dx, dy) < 12) { m.x = x; m.y = y; moveBy(world, m, -dx, -dy); m.dir = dirTo(-dx, -dy); } }
  };
}
// BY A FOE'S BAR: up to four statuses keep their chips and time lines (world.js, statustimer.js). With more, or any of the newer
// ones, four icons take turns with the rest, and a number says how many more there are: a short row, whatever the Star leaves.
{
  const base = drawStatusChips, SHOW = 4;
  drawStatusChips = (a, x, top, H) => {
    const S = a.status; if (!S) return base(a, x, top, H);
    const L = STATUS_CHIPS.map(c => c[0]).concat(Object.keys(DEBUFFS)).filter(k => S[k]);
    if (L.length <= SHOW && !L.some(k => DEBUFFS[k])) return base(a, x, top, H);
    const now = performance.now(), page = L.length > SHOW ? Math.floor(now / 1100) * SHOW : 0, n = Math.min(SHOW, L.length), cy = top + Math.round((H - 7) / 2);
    for (let i = 0; i < n; i++) dbIcon(L[(page + i) % L.length], x - 8 - i * 8 - 1.25, cy - 1.5, 10, now);
    if (L.length > n) text(`+${L.length - n}`, x - 2 - n * 8, top + H / 2, '#ffffff', 7, 'right');
  };
}

;
// ==== js/orscream.js ====
'use strict';
// THE BEHEMOTH'S SCREAM (2026-12-23, the user: "if raid boss scream a shockwave hits you blocking/silence your player unable to use
// skills or layer for 10second if hit does it at 50% low Hp does also below 25% so it does the AOE shoxk wave 2 times"; BUILD IT).
//   WHEN     once at half and once at a quarter of the boss's health. One great blow past both marks: the second waits until the
//            first one's silence is over. A fight carried on by a new host starts past the marks its health is already under.
//   WARNING  ORSC.warn ms: the boss stands still and rears up, a pixel ring closes on it, then the wave runs out over the floor.
//   HIT      each hunter on their own as the wave passes their feet: silenced ORSC.hush ms flat. A dash (or anything else that
//            can't be hurt just then) goes through it, also one up to ORSC.dashEase ms before; a perfect parry turns it; a plain guard does not. No damage.
//   HUSHED   a.hushT: no Q / E / R, level card or fusion, no Layer (nor Ki, which sits in its place). A Layer already on runs on.
//            It is the Silenced debuff (debuffs.js, status.silence) with the Layer added: a cure potion ends both.
// The host's game decides; the wave is one entry of world.fx, which every friend's screen gets (net.js NET_VIS), and a friend's
// own hushT comes with the rest of their hero's numbers (NET_ME).
const ORSC = { marks: [0.5, 0.25], warn: 1500, speed: 300, hush: 10000, parryEase: 450, dashEase: 700, flat: 1.4, rear: 0.1, col: '#5ae8d8', heard: null, slots: false };
NET_ME.push('hushT');
const hushed = a => !!a && a.hushT > 0;
const orscFloor = () => ({ x0: OR_LOOK.floor.x0 * T, x1: (OR_LOOK.floor.x1 + 1) * T, y0: OR_LOOK.floor.y0 * T, y1: (OR_LOOK.floor.y1 + 1) * T });
const orscDist = (S, x, y) => Math.hypot(x - S.x, (y - S.y) * ORSC.flat);
function orscSay(world, a) { const now = performance.now(); if (a._silT > now) return; a._silT = now + 900; floatText(world, a.x, a.y - 50, 'SILENCED', '#ffffff', 8); }
function orscLift(w) { for (const a of w.actors) if (a.hushT > 0) { a.hushT = 0; if (a.status) delete a.status.silence; } }

// ---- the boss (host): when it screams, and the wave
function orscStart(w, b) {
  const F = orscFloor(), S = { orscream: true, id: Math.round(performance.now()), x: Math.round(b.x), y: Math.round(b.y), t: 0, warn: ORSC.warn };
  const far = Math.max(...[[F.x0, F.y0], [F.x1, F.y0], [F.x0, F.y1], [F.x1, F.y1]].map(q => orscDist(S, q[0], q[1])));
  S.dur = S.warn + far / ORSC.speed * 1000 + 200;
  w.fx.push(S); b.orScr++; b.scream = { S, r: 0, base: b.scale, done: new Set() }; b.scrWait = S.warn + 1000 + ORSC.hush; b.vx = b.vy = 0;
  floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'SCREAM!', ORSC.col, 12);
  if (window.GAME && GAME.world === w) orSay(GAME, 'The Behemoth draws breath · dash through its scream');
}
function orscHit(w, a, ms = ORSC.hush) {   // (ms: the tower's Wardens silence for less, towerroad.js)
  if (a.dead || a.hp <= 0 || a.devGod) return;
  // (a dash just before it counts: one away from the boss outruns the wave, which would catch the hunter as the dash ends)
  const dashed = a.dashCd > 0 && (a.dashCdMax || DASH.cd) - a.dashCd < ORSC.dashEase;
  if (a.state === 'dashing' || dashed || a.invuln > 0) { floatText(w, a.x, a.y - 44, 'DODGED', '#9fe8ff', 9); return; }
  if (a.state === 'block' && a.blockT < guardPerfect(a) + ORSC.parryEase) {
    a.blockFlash = 160; floatText(w, a.x, a.y - 44, 'PARRY!', '#ffe08a', 11); w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: '#ffe08a' });
    if (typeof SFX !== 'undefined') SFX.parry(); return;
  }
  if (typeof tmBell === 'function' && tmBell(w, a)) return;   // (a Quiet Bell takes it: towermarket.js)
  a.hushT = ms; a.status.silence = Math.max(a.status.silence || 0, ms); a._silT = performance.now() + 900;
  floatText(w, a.x, a.y - 50, `SILENCED · ${ms / 1000} s`, '#ffffff', 9);
}
function orscTick(w, b, dt) {
  const f = b.hp / Math.max(1, b.maxHp);
  if (b.orScr == null) { b.orScr = ORSC.marks.filter(k => f <= k).length; b.scrWait = 0; }
  while ((b.orOwe || 0) < ORSC.marks.length && f <= ORSC.marks[b.orOwe || 0]) b.orOwe = (b.orOwe || 0) + 1;   // (marks passed: it heals a little, a mark once passed stays owed)
  const X = b.scream;
  if (X) {
    const S = X.S; S.t = X.t = (X.t || 0) + dt;
    if (S.t < S.warn) { const k = S.t / S.warn; b.scale = X.base * (1 + ORSC.rear * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2)); return; }
    if (!X.out) { X.out = true; b.scale = X.base; w.shake = Math.max(w.shake || 0, 3); }
    // (2026-12-23: a friend is met by the wave where their own screen shows it, a moment behind: netfeel.js nfBack)
    const r = (S.t - S.warn) / 1000 * ORSC.speed;
    for (const h of orHeroes(window.GAME, w)) if (!X.done.has(h.pid) && orscDist(S, h.a.x, h.a.y) <= r - (h.G && typeof nfBack === 'function' ? nfBack(h.G) / 1000 * ORSC.speed : 0)) { X.done.add(h.pid); orscHit(w, h.a); }
    X.r = r; if (S.t >= S.dur) b.scream = null;
    return;
  }
  if (b.scrWait > 0) b.scrWait -= dt;
  if (b.orScr < (b.orOwe || 0) && !(b.scrWait > 0) && b.state === 'free' && !b.windup && !b.dash && !(b.fadeT > 0) && !orReeling(b)) orscStart(w, b);
}
const orscWarning = b => !!(b.scream && b.scream.S.t < b.scream.S.warn);
{
  const base = monsterAI;
  monsterAI = function (world, m, dt) {
    if (orscWarning(m)) { m.vx = m.vy = 0; setAnim(m, 'idle', true); return; }   // (rooted while it draws breath)
    return base.apply(this, arguments);
  };
  const kit = bossKitTick;
  bossKitTick = function (w, a, dt) { if (orscWarning(a) && a.kitT) for (const k in a.kitT) a.kitT[k] = Math.max(a.kitT[k], 900); return kit.apply(this, arguments); };   // (no new hazards over the warning)
}
{ const won = orWon; orWon = function (game, w) { orscLift(w); return won.apply(this, arguments); }; }
{ const lost = orLost; orLost = function (game, w) { orscLift(w); return lost.apply(this, arguments); }; }

// ---- the hushed hunter's controls
{
  const ua = updateActor;
  updateActor = function (world, a, dt, input) {
    if (a.oraidBoss && !a.dead && !a.dying && a.hp > 0.5) orscTick(world, a, dt);
    if (a.hushT > 0) {
      if (!(a.status && a.status.silence > 0) || a.dead) a.hushT = 0;   // (cured)
      else {
        a.hushT = Math.max(0, a.hushT - dt);
        if (input && (input.layer || input.fusion || a.layerReq)) orscSay(world, a);
        a.layerReq = false; a.selReq = null; a.haloHoldAt = 0;
        if (input && (input.layer || input.layerHeld || input.fusion)) input = Object.assign({}, input, { layer: false, layerHeld: false, fusion: false });
        return ua.call(this, world, a, dt, input);
      }
    }
    return ua.apply(this, arguments);
  };
  const lv = lvCast;
  lvCast = function (game, w, a) { if (hushed(a)) { orscSay(w, a); return; } return lv.apply(this, arguments); };
}

// ---- the screen: the wave on the floor, the greyed slots
// a ring of 2 px blocks, only where the floor is (the crypt's walls stay clean)
function orscRing(S, r, col, al, F, gap) {
  if (r < 4) return; const n = Math.ceil(Math.PI * 2 * r / (gap || 2.2)); let px = -1, py = -1;
  ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, x = Math.round((S.x + Math.cos(t) * r) / 2) * 2, y = Math.round((S.y + Math.sin(t) * r / ORSC.flat) / 2) * 2;
    if ((x === px && y === py) || x < F.x0 || x > F.x1 - 2 || y < F.y0 || y > F.y1 - 2) continue; px = x; py = y; ctx.rect(x, y, 2, 2);
  }
  ctx.fill();
}
function orscDraw(S) {
  const F = S.f || orscFloor(); ctx.save();
  if (S.t < S.warn) {
    const k = S.t / S.warn, r = 30 + (1 - k) * 62;
    orscRing(S, r + 2, '#0a1a22', 0.7, F); orscRing(S, r, ORSC.col, 0.55 + 0.4 * k, F);
    orscRing(S, 30, '#ffffff', 0.25 + 0.5 * k, F, 7);
  } else {
    const r = (S.t - S.warn) / 1000 * ORSC.speed;
    orscRing(S, r + 3, '#0a1a22', 0.75, F); orscRing(S, r + 1, '#ffffff', 0.95, F); orscRing(S, r - 1, ORSC.col, 0.95, F); orscRing(S, r - 3, ORSC.col, 0.8, F);
    orscRing(S, r - 9, ORSC.col, 0.4, F, 4.4); orscRing(S, r - 16, ORSC.col, 0.22, F, 7);
  }
  ctx.restore();
}
function orscHear(S) {   // (each screen plays its own: a low breath in, then a short soft roar)
  const part = S.t < S.warn ? 'in' : 'out', key = S.id + part; if (ORSC.heard === key) return; ORSC.heard = key;
  if (typeof rgSound === 'function') rgSound(part === 'in' ? 'rise' : 'roar');
}
{
  const base = drawBossFx;
  drawBossFx = function (w, now) { base.apply(this, arguments); for (const f of w.fx || []) if (f && f.orscream && f.t < f.dur) { orscDraw(f); orscHear(f); } };
  const fx = drawFx;
  drawFx = function (f) { if (f && f.orscream) return; return fx.apply(this, arguments); };
}
// the slots: dark, the Silenced icon on them, and the seconds left on LAYER (skillSlot draws o.hush, hud.js; so the phone's
// buttons, which draw their slot themselves, get it too: touch.js)
{
  const base = drawSpellBar;
  drawSpellBar = function (a) { ORSC.slots = hushed(a); try { return base.apply(this, arguments); } finally { ORSC.slots = false; } };
  const lb = drawLayerButton;
  drawLayerButton = function (a, cx, cy, key, now) { const r = lb.apply(this, arguments); if (hushed(a)) ORSC.after = { cx, cy, s: Math.ceil(a.hushT / 1000), now }; return r; };
  // (after the Ki cup, which is drawn over the crest)
  const ki = drawKiOnLayer;
  drawKiOnLayer = function (game, a, cx, cy, now) { const r = ki.apply(this, arguments); orscCrest(); return r; };
}
function orscCrest() {
  const C = ORSC.after; if (!C) return; ORSC.after = null; const R = 15;
  ctx.save(); ctx.fillStyle = 'rgba(8,8,18,0.74)'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; ctx.lineTo(C.cx + Math.cos(t) * R, C.cy + Math.sin(t) * R); } ctx.fill(); ctx.restore();
  dbIcon('silence', C.cx - 6, C.cy - 11, 12, C.now); text(String(C.s), C.cx, C.cy + 7, '#ffffff', 8);
}
// the phone's own LAYER button
if (typeof TOUCH !== 'undefined') {
  let el = null, last = '';
  const f = () => {
    const G = window.GAME, a = G && G.world && G.world.player, s = hushed(a) ? String(Math.ceil(a.hushT / 1000)) : ''; if (s === last) return;
    el = el || document.querySelector('.b[data-id="layer"]'); if (!el) return;
    last = s; el.textContent = s ? s + ' s' : 'LAYER'; el.style.filter = s ? 'grayscale(1) brightness(0.8)' : '';
  };
  const ef = endFrameInput; endFrameInput = (...a) => { if (TOUCH.on) try { f(); } catch (e) {} return ef(...a); };
}
// the list on the left: a friend's screen has only hushT (their statuses stay with the host)
{ const B = typeof BUFFS !== 'undefined' && BUFFS.find(q => q.key === 'silence'); if (B) { const g = B.get; B.get = a => g(a) || a.hushT || 0; } }

;
// ==== js/martialgod.js ====
'use strict';
// THE MARTIAL GOD: OMEGAKINGX (2026-12-24, the user: "add a random event happens every day, player gets invaded by an invader called
// Martial God: OmegaKingX ... hes ment to make people want to get stronger"). Built into the game, nothing online: about 2 minutes into
// every day of the game (omgClock; a game day is 12 minutes) he comes for a hero of any level (his numbers are theirs), wherever they are: the wilds, a town, at home, a
// cave, a raid. (FIX_LIST_2026-12-24.md item 17)
//   ARRIVAL   a short warning, then he falls out of the sky, and nothing can hurt him until he is done gathering:
//   PRESSURE  three waves of SPIRITUAL PRESSURE: silenced for 30 s (no spells, level card, fusion or Layer), five zones wide.
//             A raised guard as it passes halves it. A cure potion lifts it, as any debuff.
//   POWER     he takes on his Layer Ki, then gathers a Ki Bomb and draws it into himself (his aura turns blue). Then his
//             invincibility ends and he speaks.
//   THE FIGHT the Assassin's body, your own numbers exactly (profileStats, as he lands), three cards: Ki Bomb, Spirit Cannon, one at
//             random. Nobody dies of it: a duel to 1 HP (duelLive, as an invasion), and losing costs nothing.
//   LEAVING   he follows through doors. The hub or the title lets him go, and he comes back a few minutes later (OMG.again).
//   REWARD    100 summon coins and 10 R coins; his card the first time, now and then after. The 10th win (the 4th until 2026-12-25) gives the CROWN SEAL, a
//             key item (bag, KEY page): ON keeps him away, OFF lets him come.
// ONLINE (2026-12-24, the user: "he appears whether its online or offline"): one of him per game, run by the host. He comes for the
// host, or for a friend if the host's Crown Seal is on. Everybody sees him and his panel (S.omg in the pictures, omgView), may fight
// him, and has their own rewards and seal. Whoever's seal is on is left alone, unless they strike him.
// Rival invasions stay as they were: they only wait while he is here.
const OMG = { sp: 'omgk', cls: 2, name: 'Martial God: OmegaKingX', short: 'OmegaKingX', col: '#ffd23f', dark: '#b8862a',
  dayAt: 0.25, again: 3 * 60000, omen: 4000, fall: 2600, fallZ: 100, time: 300000, end: 7500, follow: 900,
  waves: [600, 2300, 4000], silence: 30000, zones: 5, waveSpd: 330, layerAt: 6000, bombAt: 9200, bombMs: 2600, absorb: 1200, again2: 500,
  coins: 100, rtok: 10, keyWins: 10, cardAgain: 0.25, blow: 0.24, kiPower: -0.2 };
const omgOf = pr => { const O = pr.omg = pr.omg || {}; O.wins = O.wins || 0; return O; };
const omgLive = game => (game && game.omg) || null;
// (2026-12-26, the user: "omegakingx did not spwan at all in the day i played": the 10th win used to switch the seal ON by itself, and he
// never came again. It starts OFF now, and every seal that was on is switched off once: O.own marks that the switch is the player's)
const omgSealed = pr => {
  const O = pr && pr.omg; if (!O || !O.key) return false;
  if (!O.own) { O.own = 1; if (O.on) { O.on = false; const G = window.GAME; if (G && G.profile === pr && G.toast) G.toast('Crown Seal OFF: OmegaKingX visits again', OMG.col); } }
  return !!O.on;
};

// ---- his card: the Assassin's art, his Spiritual Pressure
SPECIES[OMG.sp] = { name: OMG.short, hero: OMG.cls, raid: true, hp: 400, dmg: 30, spd: 30, sig: 'brutal', trait: 'Countless Lives',
  spell: { n: 'Spiritual Pressure', a: 'nova', el: 'dark', fx: FX.VORTEX, icon: 31, sx: 'pressure', always: true, mp: 40, cd: 16000,
    d: 'Three waves of pressure roll out from you: each hits every foe near, and slows and weakens them', short: 'Three waves of pressure that hit, slow and weaken.' } };
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    if (!sp || sp.sx !== 'pressure') return base(world, a, sp, link, boost);
    const b = sp.power * spellMult(a, sp, link || 0, boost || 1); a.castLen = 520; a.invuln = Math.max(a.invuln || 0, 420);
    world.spellName = { str: 'SPIRITUAL PRESSURE', col: OMG.col, t: 1500, team: a.team, big: true };
    [0, 1, 2].forEach(i => { const R = 80 + i * 35, d = 80 + i * 330;
      world.timers.push({ t: d, fn: () => { if (a.dead) return; omgRing(world, a.x, a.y, R + 20); world.shake = Math.max(world.shake || 0, 1.5);
        for (const o of enemiesOf(world, a)) if (Math.hypot(o.x - a.x, o.y - a.y) < R && o.status) { o.status.slow = Math.max(o.status.slow || 0, 2500); if (o.kind === 'monster') o.status.weak = Math.max(o.status.weak || 0, 5000); } } });
      strike(world, a, a.x, a.y, R, d, { base: b * 0.45, el: 'dark', spell: true, pop: 130, push: 60 }); });
    return undefined;
  };
}

// ---- Spiritual Pressure on a hunter: Silenced and hushed (orscream.js) for 30 s, under a name and icon of its own
DEBUFFS.pressure = { name: 'Spiritual Pressure', col: OMG.col, ms: OMG.silence, tier: 3, nostack: 1 };
if (typeof BUFFS !== 'undefined') {
  const L = BUFFS.find(B => B.key === 'silence'), at = BUFFS.findIndex(B => B.bad);
  if (L) { const g = L.get; L.get = a => (a.status && a.status.pressure > 0 ? 0 : g(a)); }   // (one row, not two)
  BUFFS.splice(at < 0 ? BUFFS.length : at, 0, { key: 'pressure', name: DEBUFFS.pressure.name, mark: '!', col: OMG.col, bad: true, get: a => (a.status && a.status.pressure > 0 ? a.status.pressure : 0) });
}
function omgPress(w, h) {
  if (!h || h.dead || !h.status) return;
  const guard = h.state === 'block', ms = guard ? OMG.silence / 2 : OMG.silence;
  h.status.pressure = Math.max(h.status.pressure || 0, ms); h.status.silence = Math.max(h.status.silence || 0, ms); h.hushT = Math.max(h.hushT || 0, ms);
  h._silT = performance.now() + 900;
  floatText(w, h.x, h.y - 50, guard ? 'GUARDED · 15 s' : 'SPIRITUAL PRESSURE', OMG.col, 9);
}
{
  const ua = updateActor;
  updateActor = function (world, a, dt) {
    const s = a && a.status; if (s && s.pressure > 0) { s.pressure -= dt; if (!(s.silence > 0) || s.pressure <= 0) delete s.pressure; else if (!(a.hushT > 0)) a.hushT = s.pressure; }   // (cured, or run out; a hero rebuilt by a level or new gear stays hushed)
    return ua.apply(this, arguments);
  };
}

// ---- when he comes: every day, OMG.dayAt into it (2 minutes after morning)
// who he comes for: 'h' (the host, or you alone), else the highest friend whose seal is not on; null: nobody here wants him
const omgRaidOk = w => w.oraid.ph === 'fight' || w.oraid.ph === 'wait';   // (not in the moments after a raid is won or lost)
function omgWho(game) {
  if (!omgSealed(game.profile)) return 'h';
  const L = netGuestList(game).filter(G => G.prof && !omgSealed(G.prof)).sort((a, b) => (b.prof.lv || 1) - (a.prof.lv || 1)); return L.length ? L[0].gid : null;
}
const omgActor = (game, w, who) => (!w ? null : !who || who === 'h' ? w.player : netGuestActor(w, who) || null);
const omgProfOf = (game, who) => (!who || who === 'h' ? game.profile : ((game.net && game.net.guests && game.net.guests[who]) || {}).prof || null);
const omgId = a => a.netGid || 'h';
// (2026-12-25, the user: "omega king should show up every day regardless of what you are doing once a day": an unfinished first day, low
// health, driving, standing still, a raid's waiting room and a cleared rift no longer hold him back. He waits only while a menu or a
// question is open, the hero is down, another invader is here or on the way, a dojo bout runs, or you are in a friend's game)
function omgCan(game) {
  const w = game.world, pr = game.profile, who = pr && w && game.scene === 'world' ? omgWho(game) : null, p = who && omgActor(game, w, who);
  if (!p || game.menu || p.dead || p.state === 'dead' || p.state === 'down' || game.omg) return false;
  if ((game.net && (game.net.role === 'guest' || game.net.duel)) || invLive(game) || game.invOmen || w.arena || w.dojo || w.train) return false;
  if (w.oraid && !omgRaidOk(w)) return false;
  if (w.rift && w.rift.failed) return false;
  if (p.duelLive) { p.duelLive = false; p.duelId = null; }   // (no duel is on: a mark left behind by one that ended badly)
  return !(typeof ZASK !== 'undefined' && ZASK.cur);
}
// (2026-12-24, the user: he never showed up, "suppose to show up at the end of the day every day", then "every night". It was once a
// real day, after 6 to 40 minutes of play that a menu, standing still and midnight all held back.) Which night of the game it is: one
// more at every nightfall, also one slept through
// (2026-12-26: by day now, not at nightfall, so a short evening of play meets him too. A new hero's very first day keeps nightfall)
const omgNight = pr => Math.floor((pr.day || 0) + (pr.clock != null ? pr.clock / DAY.len : DAY.start) - (pr.day ? OMG.dayAt : DAY.night));
function omgClock(game, dt) {
  const pr = game.profile, w = game.world, p = w && w.player; if (!pr || !p || game.scene !== 'world') return;
  const O = omgOf(pr), n = omgNight(pr);
  // (the old once-a-day clock's fields)
  if ('play' in O || 'done' in O) for (const k of ['day', 'play', 'due', 'done']) delete O[k];
  if (O.night == null || n < O.night) O.night = n;
  if (n > O.night) { O.night = n; O.wait = true; O.hold = 0; }
  const who = omgWho(game), h = who && omgActor(game, w, who); if (!who) O.wait = false;
  // (held back when his hour comes: he keeps waiting, and comes as soon as he can)
  if (!O.wait || !h || game.menu) return;
  if (O.hold > 0) { O.hold -= dt; return; }
  if (omgCan(game)) omgStart(game);
}
// ---- his body: the Assassin with your numbers
function omgProfile(pr) {
  const deck = new Set(pr.deck || []), T0 = (pr.cards || []).filter(c => deck.has(c.uid)).map(c => c.tier || 0), tier = clamp(T0.length ? Math.max(...T0) : 0, 0, 9);
  const P = randomProfile(OMG.cls, tier); P.lv = pr.lv || 1; P.look = Object.assign({}, P.look, { name: OMG.short });
  const cs = ['kibomb', 'spiritcannon', 'onechance'].map(sp => makeCard(sp, tier));
  P.cards.push(...cs); P.deck = cs.map(c => c.uid); P.spells = cs.map(c => c.uid);
  return P;
}
function omgMirror(a, pr, h) {
  // (a friend lifted to the host's level, netsidekick.js, is met as they stand)
  const st = h && h.sideLv ? Object.assign({}, h, { hp: h.maxHp, mp: h.maxMp }) : profileStats(pr);
  Object.assign(a, { maxHp: st.hp, hp: st.hp, maxMp: st.mp, mp: st.mp, atk: st.atk, def: st.def, crit: st.crit, spd: st.spd, spellAmp: st.spellAmp || 0, cdr: cdrOf(st.cdr), passives: Object.assign({}, st.passives), lv: pr.lv || 1 });
}
function omgStart(game) {
  if (!omgCan(game)) return false;
  const w = game.world;
  game.omg = { id: 'omg' + Date.now(), phase: 'omen', t: 0, world: w, cards: null, who: omgWho(game), hit: {} }; Object.defineProperty(game.omg, 'world', { enumerable: false, writable: true });
  if (typeof invSound === 'function') invSound('drone');
  omgNews(game, 'The air grows heavy. Someone is coming for you'); return true;
}
const omgBody = O => (O && O.world ? O.world.actors.find(a => a.omg === O.id && !a.remove) || null : null);
// an open spot a few steps from the hero
function omgSpot(w, p, r) {
  for (let i = 0; i < 14; i++) { const an = i * 2.4, k = i < 9 ? r : r * 0.6, x = p.x + Math.cos(an) * k, y = p.y + Math.sin(an) * k * 0.7; if (!w.blocked(x, y)) { const q = findOpen(w, x, y); if (Math.hypot(q.x - p.x, q.y - p.y) > 26) return q; } }
  return findOpen(w, p.x + 30, p.y);
}
function omgArrive(game, O) {
  const w = game.world, p = omgActor(game, w, O.who), pr = omgProfOf(game, O.who); if (!p || !pr) { omgGone(game); return; }
  // (at the wheel: you step out, and the car stays where it is)
  if (p.driving) { if (p === w.player) { game.vehOn = null; game.vehPark = { w, x: p.x, y: p.y, dir: p.vDir ?? 2 }; } p.driving = null; p.vx = p.vy = 0; }
  const at = omgSpot(w, p, 74), P = omgProfile(pr), a = makePlayerActor(P, 1, at.x, at.y);
  O.prof = { cls: OMG.cls, lv: P.lv, look: P.look, gear: P.gear, eq: P.eq };   // (what a friend's screen draws him from)
  omgMirror(a, pr, p); O.cards = P.cards.slice(-3).map(c => cardName(c)); O.lv = p.sideLv || pr.lv || 1;
  Object.assign(a, { omg: O.id, coop2: true, pvp: 1, marker: OMG.col, label: OMG.name, z: OMG.fallZ, vz: 0, invuln: 1e9, dir: 2, layerCd: 1e9, chiLv: 1, kiPower: OMG.kiPower, driving: null });
  O.world = w; O.phase = 'fall'; O.t = 0; O.land = { x: at.x, y: at.y }; w.actors.push(a);
  if (typeof invSound === 'function') invSound('arrive');
  omgNews(game, `${OMG.name} has found you`); omgSay(O, 'So this is where you were. Show me how far you have come.');
}
function omgNews(game, s) { if (game.net && typeof netDuelNews === 'function') netDuelNews(game, s); else game.toast(s, OMG.col); }
function omgSay(O, s) { O.say = { s, t: 0, n: (O.sayN = (O.sayN || 0) + 1) }; }
// the hunters he can reach: you, and in online play the friends in the same world
const omgHeroes = w => w.actors.filter(a => a.kind === 'player' && a.team === 0 && !a.dead && !a.heroPartner);
const omgZoneW = () => { try { const R = REGIONS.filter(r => r.x1 > r.x0); return R.length ? R.reduce((s, r) => s + r.x1 - r.x0, 0) / R.length : 1600; } catch (e) { return 1600; } };
// (a duel to 1 HP for whoever he came for; the friends may fight beside them in a town too, each under a number of their own, so they
// never count as each other's foes. Not in a raid or a rift: its boss must still be able to beat them)
function omgFlags(O, a, p) {
  for (const x of [a, p]) if (x) { x.duelId = O.id; x.duelLive = true; }
  const w = O.world; if (w && !w.rift) for (const h of omgHeroes(w)) if (h !== p) { const on = !omgSpared(h); if (on) { h.duelId = O.id + ':' + omgId(h); h.duelLive = true; } }
}
// a hunter whose own seal is on, and who has not struck him: he leaves them alone
function omgSpared(h) { const G = window.GAME, O = G && G.omg; if (!O || !h || h.kind !== 'player') return false; const id = omgId(h); return id !== O.who && !O.hit[id] && omgSealed(omgProfOf(G, id)); }
function omgTick(game, dt) {
  const O = game.omg; if (!O) return;
  const w = game.world, p = omgActor(game, w, O.who); dt = Math.min(dt, 60);
  if (O.say && !game.menu) O.say.t += dt;
  if (game.scene !== 'world' || !w || !w.player) { omgGone(game); return; }
  // (a friend he came for is out of sight for a moment, between two places, or has left)
  if (!p && O.phase !== 'over') { if ((O.lost = (O.lost || 0) + dt) > 4000) omgGone(game); return; }
  O.lost = 0;
  if (O.phase === 'omen') { if (game.menu) return; if (!(p.state !== 'dead') || p.dead) { omgGone(game); return; } if ((O.t += dt) >= OMG.omen) { if (w.oraid && !omgRaidOk(w)) omgGone(game); else omgArrive(game, O); } return; }
  let a = omgBody(O);
  if (O.phase === 'over') { O.t += dt; if (a) { a.alpha = Math.max(0, 1 - O.t / 2600); a.vx = a.vy = 0; } if (O.t > OMG.end) omgClear(game); return; }
  if (!a) { omgGone(game); return; }
  // (the visit's clock: from his first fight, or the first door, and on through every power-up, so doors can't stretch it)
  if (O.clock != null && !game.menu) O.clock += dt;
  // (through a door, down a hole, into a raid's court: he comes after you)
  if (O.world !== w) {
    if (w.oraid && !omgRaidOk(w)) { omgGone(game); return; }
    p.duelLive = false; if ((O.gap = (O.gap || 0) + dt) < OMG.follow) return; O.gap = 0;
    const q = omgSpot(w, p, 60); O.world.actors = O.world.actors.filter(x => x !== a); Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, steps: null, cannonCharge: null }); if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
    omgAgain(O, a);
    O.flow = null; O.land = { x: q.x, y: q.y }; w.actors.push(a); O.world = w; w.rings.push({ x: q.x, y: q.y, r: 24, t: 0, col: OMG.col });
  }
  if (game.menu) return;
  O.t += dt;
  if (O.phase === 'fall') {
    const k = Math.min(1, O.t / OMG.fall), e = 1 - Math.pow(1 - k, 2); a.z = Math.round(OMG.fallZ * (1 - e)); a.vz = 0; a.x = O.land.x; a.y = O.land.y; a.vx = a.vy = 0;
    if (k >= 1) { a.z = 0; O.phase = 'rite'; O.t = 0; O.wave = 0; w.shake = Math.max(w.shake || 0, 2); w.rings.push({ x: a.x, y: a.y, r: 40, t: 0, col: OMG.col }); if (typeof invSound === 'function') invSound('land'); omgNews(game, 'Nothing can hurt him yet. Raise your guard against the waves'); }
    return;
  }
  // (powering up again after a door: the duel stands, so an old burn or a monster still can't kill you, and he still waits for the clock)
  if (O.back) { omgFlags(O, a, p); if (O.clock > OMG.time) { omgOver(game, 'time'); return; } if (p.hp <= 1) { omgOver(game, 'lost'); return; } }
  if (O.phase === 'rite') { omgRite(game, w, O, a, p, dt); return; }
  omgFlags(O, a, p); a.chiT = 1e9;
  if (O.clock > OMG.time) { omgOver(game, 'time'); return; }
  if (a.hp <= 1) omgOver(game, 'won'); else if (p.hp <= 1) omgOver(game, 'lost');
}
// he came through a door after you (2026-12-24, the user: "when omegakingx came out the door it didn't do the sequence KI layer, Ki bomb
// absorb, then he goes off to kill"): Layer Ki, the Ki Bomb and its absorbing once more, and only then he fights. The three waves are for
// his arrival alone; if a door cut them short, the ones left come first
function omgAgain(O, a) {
  if (O.phase !== 'fight' && O.phase !== 'rite') return;
  if (O.clock == null) O.clock = 0;
  O.back = O.phase === 'fight' || !!O.back; O.phase = 'rite'; O.ki = 0; O.absorbed = false; O.t = O.wave < 3 ? O.t : OMG.layerAt - OMG.again2;
  Object.assign(a, { chiT: 0, kiSurge: false, cannonCharge: null, state: 'free', stun: 0, z: 0, vz: 0, invuln: 1e9 });
}
// the gathering, in his own time: the three waves, his Layer Ki, the Ki Bomb drawn in
function omgRite(game, w, O, a, p, dt) {
  a.invuln = 1e9; a.vx = a.vy = 0; if (a.state === 'free' || a.state === 'cast') { a.state = 'cast'; a.castLen = 400; if (a.anim !== 'charge' && a.anim !== 'cast') setAnim(a, actorAnims(a).charge ? 'charge' : 'cast', true); }
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  while (O.wave < 3 && O.t >= OMG.waves[O.wave]) { O.wave++; O.rings = O.rings || []; O.rings.push({ x: a.x, y: a.y, t: 0, done: new Set() }); omgRing(w, a.x, a.y, 460); w.shake = Math.max(w.shake || 0, 2.5); if (typeof rgSound === 'function') rgSound('roar'); }
  for (const R of O.rings || []) { R.t += dt; const r = Math.min(R.t / 1000 * OMG.waveSpd, OMG.zones * omgZoneW()); for (const h of omgHeroes(w)) if (!R.done.has(h) && Math.hypot(h.x - R.x, h.y - R.y) <= r) { R.done.add(h); if (!omgSpared(h)) omgPress(w, h); } }
  if (O.t >= OMG.layerAt && !O.ki) { O.ki = 1; omgSay(O, 'Layer: Ki.'); w.fx.push({ kigather: true, owner: a, t: 0, dur: KI_TRANS.gather }); }
  if (O.ki === 1 && O.t >= OMG.layerAt + KI_TRANS.gather) {
    O.ki = 2; a.chi = CHI.max; a.chiT = a.chiMax = 1e9; a.chiAt = performance.now(); w.fx.push({ kiburst: true, owner: a, t: 0, dur: KI_TRANS.burst });
    w.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#ffe08a' }, { x: a.x, y: a.y, r: 100, t: -100, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 4); floatText(w, a.x, a.y - 50, 'KI RELEASE', '#ffd23f', 11);
  }
  // (the Ki Bomb over his head: kibomb.js draws it from a.cannonCharge; the clock is this one, so it can never be thrown)
  const b = O.t - OMG.bombAt;
  if (b >= 0 && !O.absorbed) {
    if (!O.bombFx) { O.bombFx = { kibomb: true, owner: a, t: 0, dur: 1e9 }; w.fx.push(O.bombFx); omgSay(O, 'And this one is not for you.'); }
    a.cannonCharge = { t: Math.min(KIB.max, b / OMG.bombMs * KIB.max), over: Math.max(0, b - OMG.bombMs), dir: a.dir, fx: O.bombFx, show: true }; kiBombGather(w, a, a.cannonCharge);
    if (b >= OMG.bombMs + OMG.absorb) {
      O.absorbed = true; a.cannonCharge = null; O.bombFx.dur = 0; O.bombFx = null; a.kiSurge = true; a.kiSurgeAt = performance.now();   // (the blue aura; his numbers stay yours)
      w.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#9fe8ff' }, { x: a.x, y: a.y, r: 110, t: -100, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 4); floatText(w, a.x, a.y - 50, 'KI BOMB ABSORBED', '#9fe8ff', 11);
      if (!O.told) omgSay(O, 'I have regressed so many times I lost count. Will this be the day I fall?');
      if (!O.told) omgNews(game, `${OMG.short}: "I have regressed so many times I lost count. Will this be the day I fall?"`);
      O.told = 1; O.back = false; if (O.clock == null) O.clock = 0;
      O.phase = 'fight'; O.t = 0; a.invuln = 500; a.state = 'free'; setAnim(a, 'idle', true); omgFlags(O, a, p);
    }
  }
}
// ---- the end
function omgFree(O) { for (const W of [O.world, window.GAME && GAME.world]) for (const h of (W && W.actors) || []) if (h.kind === 'player' && !h.omg && String(h.duelId || '').startsWith(O.id)) Object.assign(h, { duelLive: false, duelId: null }); }
// what a win pays, on the winner's own save (the host's, or a friend's: net.js netRewards). Gives the words for the panel
function omgPaid(game) {
  const pr = game.profile, S = omgOf(pr), got = [`+${OMG.coins} summon coins`, `+${OMG.rtok} R coins`];
  S.wins++; pr.coins = (pr.coins || 0) + OMG.coins; pr.rtok = (pr.rtok || 0) + OMG.rtok;
  if (S.wins === 1 || Math.random() < OMG.cardAgain) { const own = S.wins === 1, c = own ? makeCard(OMG.sp, 9) : rwCard(null, 9); game.pickup({ kind: 'card', item: c, force: true }); got.push(own ? 'his card' : `${cardName(c)} (${RANKS[9]})`); }
  if (S.wins >= OMG.keyWins && !S.key) { S.key = true; S.on = false; S.own = 1; got.push('the Crown Seal'); game.toast('New key item: the Crown Seal (bag, KEY page)', OMG.col); }
  if (typeof logAdd === 'function') logAdd(game, `${OMG.name} defeated (${S.wins})`, OMG.col);
  if (game.net && game.net.role === 'guest') { game.net.omgGot = got; game.net.profDirty = true; }
  return got;
}
function omgOver(game, how) {
  const O = game.omg, w = game.world, a = omgBody(O), pr = game.profile, S = omgOf(pr); if (!O || O.phase === 'over') return;
  const p = omgActor(game, w, O.who);
  if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
  O.phase = 'over'; O.t = 0; O.how = how; S.wait = false; omgFree(O);
  for (const x of [p, a]) if (x) Object.assign(x, { hp: x.maxHp, mp: x.maxMp, dead: false, dying: false, state: 'free', invuln: Math.max(x.invuln || 0, 2500) });
  for (const k of ['pressure', 'silence', 'poison', 'burn']) for (const h of omgHeroes(w)) if (h.status) delete h.status[k];
  if (a) Object.assign(a, { invuln: 1e9, duelLive: false, chiT: 0, kiSurge: false, cannonCharge: null });
  if (how === 'won') {
    // (each hunter who fought him, on their own save)
    const mine = O.who === 'h' || O.hit.h, first = O.who === 'h' ? pr : omgProfOf(game, O.who) || pr, wins = omgWinsOf(first) + 1;
    if (mine) O.got = omgPaid(game);
    for (const G of netGuestList(game)) if (G.gid === O.who || O.hit[G.gid]) netShare(game, 'omg', 1, G.gid);
    omgSay(O, wins >= OMG.keyWins ? 'Ten times. Keep my seal. Use it if you ever want peace.' : 'So this is how it feels. Until next time.');
    omgNews(game, `${OMG.short} has fallen!`);
  } else omgSay(O, how === 'time' ? 'Enough for tonight. You last longer than most.' : 'Not yet. Get stronger. I will be back.');
  game.save();
}
const omgWinsOf = pr => (pr && pr.omg && pr.omg.wins) || 0;
// he lets you go: the hub, the title, a raid that ended. He tries again a few minutes later
function omgGone(game) { const O = game.omg; if (!O) return; const S = game.profile && omgOf(game.profile); if (S && O.phase !== 'over') { S.wait = true; S.hold = OMG.again; } omgClear(game); }
function omgClear(game) { const O = game.omg; if (!O) return; omgFree(O); for (const W of [O.world, game.world, game.outside]) if (W && W.actors) { W.actors = W.actors.filter(a => a.omg !== O.id); for (const h of omgHeroes(W)) if (h.status && h.status.pressure) { delete h.status.pressure; delete h.status.silence; } } if (O.bombFx) O.bombFx.dur = 0; game.omg = null; }

// ---- his moves: his own brain (omegabrain.js), a path round walls from afar (invasion.js)
function omgInput(w, a, dt) {
  const G = window.GAME, O = G && G.omg, p = O && omgActor(G, w, O.who); if (!O || a.omg !== O.id || O.phase !== 'fight' || !p || p.dead || O.world !== w) return NO_INPUT;
  const d = Math.hypot(p.x - a.x, p.y - a.y), moved = Math.hypot(a.x - (a.omgX ?? a.x), a.y - (a.omgY ?? a.y)), still = moved < 0.05 * dt / 16 && a.state === 'free'; a.omgX = a.x; a.omgY = a.y;
  a.omgStuck = d > 60 && still ? (a.omgStuck || 0) + dt : 0; a.omgFar = d > 340 ? (a.omgFar || 0) + dt : 0;
  if (a.omgStuck > 2200 || a.omgFar > 4000) { const q = omgSpot(w, p, 80); w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: OMG.col }, { x: q.x, y: q.y, r: 22, t: 0, col: OMG.col }); Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, omgStuck: 0, omgFar: 0 }); return NO_INPUT; }
  // (far off or behind a wall: the path round, invasion.js; else he fights, omegabrain.js)
  const B = O.brain, far = d > 175 || a.omgStuck > 500 || (B && !omkClear(w, a, p, B));
  if (far && (a.state === 'free' || !B)) { if (B) B.t += dt; const q = invPathDir(w, a, p, O); return { mx: q.x, my: q.y, atk: false, spell: [false, false, false], fusion: false, dash: d > 200 && Math.random() < 0.004 }; }
  return omgThink(w, a, p, O, dt);
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  // (in the freeze of a hard blow keys are only looked at, not used: he doesn't think then)
  const still = w.hitStop > 0, r = base(w, dt, a => (a && a.omg ? (still ? NO_INPUT : omgInput(w, a, dt)) : inputFor(a))), G = window.GAME;
  if (G && w === G.world) try { if (!(G.net && G.net.role === 'guest')) { if (G.omg) omgTick(G, dt); else omgClock(G, dt); } } catch (e) { console.warn('martial god', e); omgClear(G); }
  return r;
}; }
// (down to 1 HP: his own tick decides it, a moment later)
{ const base = netDuelDown; netDuelDown = def => { const G = window.GAME, O = G && G.omg; if (O && def && String(def.duelId || '').startsWith(O.id)) return; return base(def); }; }
// one blow of his, a Ki Bomb too, never takes more than OMG.blow of your health
{ const base = dealDamage; dealDamage = (world, att, def, opts) => {
  // (who has struck him, a card's helper for its owner: they have their share of the win, and he may strike back)
  if (def && def.omg && att && !att.omg) {
    const h0 = def.hp, r = base(world, att, def, opts), G = window.GAME, O = G && G.omg, by = att.kind === 'player' ? att : att.owner && att.owner.kind === 'player' ? att.owner : att.ally ? world.player : null;
    if (O && O.id === def.omg && by && !by.heroPartner && def.hp < h0) O.hit[omgId(by)] = 1; return r;
  }
  if (!att || !att.omg || !def || def.kind !== 'player') return base(world, att, def, opts);
  if (omgSpared(def)) return false;
  const h0 = def.hp, r = base(world, att, def, opts), most = Math.round(def.maxHp * OMG.blow); if (h0 - def.hp > most) def.hp = Math.max(1, h0 - most); return r;
}; }
// the hub and the title let him go
for (const k of ['goHub', 'goTraining', 'goArena', 'backToTitle']) { const base = GAME[k]; if (typeof base === 'function') GAME[k] = function (...a) { if (this.omg) omgGone(this); return base.apply(this, a); }; }

// ---- the key item (raidtrader.js KEY page)
{ const base = rtrKeyList; rtrKeyList = pr => {
  const L = base(pr), O = pr.omg; if (!O || !O.key) return L; omgSealed(pr);
  L.push({ id: 'crownseal', name: 'Crown Seal', col: OMG.col, gem: '♛', line: `${O.on ? 'ON · he stays away' : 'OFF · he may come'} · Enter: switch`, desc: `${OMG.short}'s own seal. ON keeps him from your world. Rival invaders can still come.`,
    use: game => { O.on = !O.on; game.toast(O.on ? 'Crown Seal ON: he stays away' : 'Crown Seal OFF: he comes once a day', OMG.col); game.save(); } });
  return L;
}; }

// ---- drawing: the waves, the beam he falls in, his words and the fight's panel
// THE RINGS AS KEPT PICTURES (2026-12-28, lag report THF4B6; BUILD IT): each ring was some 2,500 little squares drawn anew every frame, and a
// deck of fused cards has up to 11 rings out at once: at that phone's size 4 of them took a frame from 10 to 22 ms on a PC. A ring of each
// width (every OMGW.step game pixels as it grows) is now drawn once, one picture pixel for each 2 x 2 square, kept, and just laid down.
const OMGW_LINES = [[3, '#1a0f04', 0.6, 2.2], [1, '#fff4d0', 0.9, 2.2], [-1, OMG.col, 0.9, 2.2], [-3, OMG.dark, 0.8, 2.2], [-9, OMG.col, 0.35, 5], [-16, OMG.dark, 0.25, 8]];
const OMGW = { on: true, step: 4, max: 5e6, px: 0, map: new Map(), n: { make: 0, use: 0 } };
function omgWavePic(r) {
  const M = OMGW.map; let c = M.get(r); if (c) { M.delete(r); M.set(r, c); return c; }
  const hw = Math.ceil((r + 4) / 2) + 1, hh = Math.ceil((r + 4) * 0.36) + 1; c = document.createElement('canvas'); c.width = hw * 2 + 1; c.height = hh * 2 + 1; const g = c.getContext('2d');
  for (const [dr, col, k, gap] of OMGW_LINES) {
    const q = r + dr; if (q < 4) continue; const n = Math.ceil(Math.PI * 2 * q / gap); let px = null, py = null; g.globalAlpha = k; g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, x = hw + Math.round(Math.cos(t) * q / 2), y = hh + Math.round(Math.sin(t) * q * 0.36); if (x === px && y === py) continue; px = x; py = y; g.rect(x, y, 1, 1); }
    g.fill();
  }
  c.ox = hw; c.oy = hh; OMGW.n.make++; OMGW.px += c.width * c.height; M.set(r, c);
  while (OMGW.px > OMGW.max && M.size > 1) { const k0 = M.keys().next().value, o = M.get(k0); OMGW.px -= o.width * o.height; M.delete(k0); }
  return c;
}
function omgWaveStamp(f, r, al) {
  const c = omgWavePic(Math.max(4, Math.round(r / OMGW.step) * OMGW.step)), sm = ctx.imageSmoothingEnabled, ga = ctx.globalAlpha; OMGW.n.use++;
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = al;
  ctx.drawImage(c, (Math.round(f.x / 2) - c.ox) * 2, (Math.round(f.y / 2) - c.oy) * 2, c.width * 2, c.height * 2);
  ctx.globalAlpha = ga; ctx.imageSmoothingEnabled = sm; return true;
}
function omgRing(w, x, y, R) { w.fx.push({ omgwave: true, x, y, R, t: 0, dur: Math.round(R / OMG.waveSpd * 1000) }); }
{
  const base = drawFx;
  drawFx = function (f) {
    if (!f || !f.omgwave) return base.apply(this, arguments); if (f.t < 0) return;
    const r = f.t / 1000 * OMG.waveSpd, al = Math.min(1, (1 - f.t / f.dur) * 2.2); if (r < 4 || al <= 0) return;
    if (OMGW.on && omgWaveStamp(f, r, al)) return;
    ctx.save();
    for (const [dr, col, k, gap] of OMGW_LINES) {
      const q = r + dr; if (q < 4) continue; const n = Math.ceil(Math.PI * 2 * q / gap); let px = null, py = null; ctx.globalAlpha = al * k; ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, x = Math.round((f.x + Math.cos(t) * q) / 2) * 2, y = Math.round((f.y + Math.sin(t) * q * 0.72) / 2) * 2; if (x === px && y === py) continue; px = x; py = y; ctx.rect(x, y, 2, 2); }
      ctx.fill();
    }
    ctx.restore();
  };
}
// what the panel shows: the same on the host's screen and on a friend's
function omgView(game) {
  const O = game.omg;
  if (O) { const a = omgBody(O); return { phase: O.phase, how: O.how, say: O.say, lv: O.lv, got: O.got, k: a ? clamp(a.hp / Math.max(1, a.maxHp), 0, 1) : 1, left: Math.max(0, OMG.time - (O.clock || 0)) }; }
  const N = game.net, V = N && N.role === 'guest' && !N.lost ? N.omg : null; if (!V) return null;
  const now = performance.now();
  return { phase: V.ph, how: V.how, say: V.say ? { s: V.say[1], t: now - N.omgSayAt } : null, lv: V.lv, got: N.omgGot, k: V.k / 1000, left: Math.max(0, V.l * 1000 - (V.ph === 'fight' ? now - N.omgAt : 0)) };
}
function omgPanel(game, now) {
  const O = omgView(game); if (!O) return; resetView(); const x = VW / 2, W = 262, W0 = game.world, me = W0.player, boss = !!W0.rift || W0.actors.some(a => a.boss && !a.dead && me && Math.hypot(a.x - me.x, a.y - me.y) < 420), room = !!W0.interior || boss;   // (indoors the panel goes to the top: a small room is fought in where it stands; so it does with a boss about, whose own bar is down there)
  // his words, a strip as the God of War's is
  if (O.say && O.say.t < 5200) {
    const t = O.say.t, a = Math.min(1, t / 300, (5200 - t) / 500), y = boss ? 102 : room ? 72 : VH - 136, wd = Math.min(VW - 40, Math.max(200, textW(O.say.s, 8) + 28)); ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(16,10,4,0.92)'; rrect(ctx, x - wd / 2, y - 12, wd, 32, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, x - wd / 2 + 0.5, y - 11.5, wd - 1, 31, 4); ctx.stroke();
    text(OMG.name.toUpperCase(), x, y - 2, OMG.col, 7.5); text(O.say.s, x, y + 11, '#fff4d8', 8); ctx.restore();
  }
  if (O.phase === 'omen') return;
  const y = boss ? 50 : room ? 20 : VH - 92, h = 38, p = game.world.player; if (!p) return;
  ctx.fillStyle = 'rgba(16,10,4,0.86)'; rrect(ctx, x - W / 2, y - 9, W, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - W / 2 + 0.4, y - 8.6, W - 0.8, h - 0.8, 4); ctx.stroke();
  if (O.phase === 'over') { text(O.how === 'won' ? (O.got ? 'YOU BEAT THE MARTIAL GOD' : 'THE MARTIAL GOD HAS FALLEN') : O.how === 'time' ? 'HE LEAVES, UNDEFEATED' : 'HE WAS STRONGER TONIGHT', x, y + 1, O.how === 'won' ? OMG.col : '#ffb0a0', 9.5); text(O.how === 'won' ? (O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win') : 'Nothing lost. He comes again tomorrow night', x, y + 17, '#fff4d8', 7.5); return; }
  text(OMG.name, x - W / 2 + 8, y - 1, OMG.col, 7.5, 'left'); text(`Lv ${O.lv} · ??? regressions`, x + W / 2 - 8, y - 1, '#f0e0b8', 7, 'right');
  const k = O.k, safe = O.phase !== 'fight';
  ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - W / 2 + 8, y + 7, W - 16, 5); ctx.fillStyle = safe ? '#9a9a9a' : '#e8a83a'; ctx.fillRect(x - W / 2 + 8, y + 7, Math.round((W - 16) * k), 5);
  if (safe) text(O.phase === 'fall' ? 'HE IS COMING' : 'INVINCIBLE · he is gathering power', x, y + 21, Math.sin(now / 300) > 0 ? '#ffffff' : '#ffe9a8', 7.5);
  else { const s = Math.max(0, Math.ceil(O.left / 1000)); text(`You ${Math.round(100 * p.hp / Math.max(1, p.maxHp))}%  ·  him ${Math.round(100 * k)}%  ·  ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, x, y + 21, '#fff4d8', 7.5); }
}
{ const base = drawCannonWords; drawCannonWords = (w, now, ...r) => { const q = base(w, now, ...r); try { const G = window.GAME; if (G && G.scene === 'world' && !G.menu && omgView(G)) omgPanel(G, now); } catch (e) {} return q; }; }

// ---- ONLINE: what each picture tells a friend of him (net.js netSnapshot): how it stands, and now and then who he is
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w), O = game.omg; if (!S || S.away || !O) return S;
    try {
      const a = omgBody(O), c = a && a.cannonCharge, pr = {};
      for (const h of omgHeroes(w)) if (h.netGid && h.status && h.status.pressure > 0) pr[h.netGid] = Math.ceil(h.status.pressure / 1000);
      S.omg = { id: O.id, ph: O.phase, how: O.how, lv: O.lv, k: a ? Math.round(1000 * clamp(a.hp / Math.max(1, a.maxHp), 0, 1)) : 1000, l: O.phase === 'fight' ? Math.ceil((OMG.time - (O.clock || 0)) / 1000) : 0,
        say: O.say ? [O.say.n, O.say.s] : undefined, i: a ? netIdOf(a) : 0, ki: a && a.chiT > 0 ? (a.kiSurge ? 2 : 1) : 0, b: c ? [Math.round(c.t), Math.round(c.over || 0)] : undefined, pr: Object.keys(pr).length ? pr : undefined };
      // (his looks are told once with the small pictures, which only carry what changed; else every two seconds)
      if (O.prof && (NPV.on || !(performance.now() - (O.toldAt || -1e9) < 2000))) { S.omgb = O.prof; O.toldAt = performance.now(); }
    } catch (e) { console.warn('martial god', e); }
    return S;
  };
}
// (a friend: his body, made from what the host told; the rest of a picture goes on as before)
{
  const base = netMake;
  netMake = (game, s, S) => {
    const N = game.net, V = S && S.omg; if (!V || !V.i || s.i !== V.i || s.k !== 'player') return base(game, s, S);
    const B = S.omgb || N.omgB; if (!B) return null;
    try { const a = makePlayerActor(Object.assign(newProfile(OMG.cls), JSON.parse(JSON.stringify(B))), 1, s.x, s.y); Object.assign(a, { netId: s.i, omg: V.id, marker: OMG.col, label: OMG.name }); return a; } catch (e) { console.warn('martial god', e); return null; }
  };
}
{
  const base = netApply;
  netApply = (game, w, S, dt) => {
    const N = game.net, V = S && !S.away ? S.omg : null, fresh = S !== N.applied;
    if (fresh) {
      if (S.omgb) N.omgB = S.omgb;
      if (V && (!N.omg || N.omg.id !== V.id)) N.omgGot = null;
      if (V && V.say && (!N.omg || N.omg.id !== V.id || !N.omg.say || N.omg.say[0] !== V.say[0])) N.omgSayAt = performance.now();
      if (V && (!N.omg || N.omg.l !== V.l || N.omg.ph !== V.ph)) N.omgAt = performance.now();
      N.omg = V || null;
    }
    const r = base(game, w, S, dt); if (!V) return r;
    const W = game.world, a = W && W.actors.find(x => x.omg === V.id), now = performance.now();
    if (a) {
      if (V.ki) { if (!(a.chiT > 0)) a.chiAt = now; a.chi = CHI.max; a.chiT = a.chiMax = 1e9; if (V.ki > 1 && !a.kiSurge) { a.kiSurge = true; a.kiSurgeAt = now; } } else { a.chiT = 0; a.kiSurge = false; }
      a.cannonCharge = V.b ? { t: V.b[0], over: V.b[1], dir: a.dir, show: true, fx: { dur: 1e9 } } : null;
    }
    const me = W && W.player, ms = V.pr && V.pr[N.gid] ? V.pr[N.gid] * 1000 : 0;
    if (me) { me.status = me.status || {}; if (ms) { me.status.pressure = me.status.silence = ms; me.hushT = ms; me.omgHush = 1; } else if (me.omgHush) { me.omgHush = 0; me.hushT = 0; delete me.status.pressure; delete me.status.silence; } }
    return r;
  };
}

;
// ==== js/omegabrain.js ====
'use strict';
// HOW OMEGAKINGX FIGHTS (2026-12-24, the user: "any ways to improve the AI of OmegaKingX", then "BUILD IT: all 8"). His numbers stay the
// hunter's own and one blow still takes no more than OMG.blow (martialgod.js): he is harder because he plays better.
//   1 CARDS     each at the range and moment it suits, never on a roll of the dice (omkCard)
//   2 PUNISH    a missed swing, the end of a combo or of a cast is answered
//   3 DEFENCE   he sees a blow, a shot or a spell coming and answers after a human delay: each threat is judged once, so some get through
//   4 FEET      he circles, steps in and out, and keeps to open ground
//   5 COMBOS    two or three swings, a card if they landed, then away again
//   6 HABITS    a hunter who guards is waited out, one who dashes away is cut off, a card used again and again is expected
//   7 SERIOUS   below half health he presses harder; near the end one last push, with a warning before it and a tired moment after it
//   8 SKILL     by level alone (OMK.lv0 to OMK.lv1), not by arena rank
// Every pair below is [at skill 0, at skill 1]. Times are game milliseconds, so a slow phone meets the same opponent.
const OMK = { lv0: 1, lv1: 60, react: [380, 170], jitter: 90, see: [0.3, 0.78], escape: [0.25, 0.65], juggle: [1500, 800], stand: [0.45, 0.8], punish: [0.35, 0.85],
  rest: [1100, 420], cardGap: [2500, 1100], beamGap: [4600, 2200], reach: 36, ring: [62, 96], parryRest: 9000,
  half: 0.5, last: 0.2, warn: 1500, push: 9000, tired: 3800 };
const omkMix = (R, s) => R[0] + (R[1] - R[0]) * s;
const omkSkill = lv => clamp(((lv || 1) - OMK.lv0) / (OMK.lv1 - OMK.lv0), 0, 1);
function omkNew(O) {
  return { t: 0, s: omkSkill(O.lv), side: Math.random() < 0.5 ? 1 : -1, plan: 'circle', until: 900, act: null, cardAt: 1200, beamAt: 2500, stepAt: 0, mx: 0, my: 0, swings: 0, want: 0,
    seen: new WeakMap(), heroes: new WeakMap(), hab: { guard: 0, away: 0, casts: 0, by: {} }, was: 'free', stage: 0, parryAt: -1e9, clear: true, clearAt: 0 };
}
// a judgement made once: he notices it or not, and if so when he can answer
const omkJudge = (B, more) => (Math.random() < omkMix(OMK.see, B.s) + (more || 0) ? B.t + omkMix(OMK.react, B.s) * (more ? 0.75 : 1) + rand(0, OMK.jitter) : Infinity);
// eight ways to walk, kept a moment so he doesn't tremble
function omkGo(w, a, B, x, y) {
  if (B.t < B.stepAt) return; B.stepAt = B.t + 110; const n = Math.hypot(x, y);
  if (n < 0.01) { B.mx = B.my = 0; return; }
  const q = v => (Math.abs(v) > 0.38 ? Math.sign(v) : 0), open = (u, v) => !w.blocked(a.x + u * 14, a.y + v * 14, a);
  let u = q(x / n), v = q(y / n);
  if (!open(u, v)) { B.side = -B.side; if (u && open(u, 0)) v = 0; else if (v && open(0, v)) u = 0; else { u = -u; v = -v; } }
  B.mx = u; B.my = v;
}
// is there open ground between them? (else he takes the path round, martialgod.js)
function omkClear(w, a, p, B) {
  if (B.t < B.clearAt) return B.clear; B.clearAt = B.t + 200;
  const dx = p.x - a.x, dy = p.y - a.y, n = Math.ceil(Math.hypot(dx, dy) / 10); B.clear = true;
  for (let i = 1; i < n; i++) if (w.blocked(a.x + dx * i / n, a.y + dy * i / n)) { B.clear = false; break; }
  return B.clear;
}
// ---- 1. the card for this moment, or -1
function omkCard(a, p, B, d, busy) {
  const dx = Math.abs(p.x - a.x), dy = Math.abs(p.y - a.y), lane = Math.min(dx, dy) < 15, hit = !(p.invuln > 200) && p.state !== 'down' && p.state !== 'dashing' && p.state !== 'block';
  let best = -1, top = 0;
  a.spells.forEach((sp, i) => {
    if (!sp || a.cds[i] > 0 || a.mp < sp.mp) return;
    let v = 0;
    if (sp.sx === 'cannon') v = lane && hit && d > 58 && d < 190 ? (busy ? 5 : d > 90 ? 3 : 0) : 0;
    else if (sp.sx === 'kibomb') v = hit && d < 220 ? (busy && d > 50 ? 6 : d > 125 ? 4 : 0) : 0;
    else if (sp.sx === 'onechance') v = a.chance && a.chance.left > 0 ? 0 : d > 54 || busy ? 5 : 0;   // (his gold cards, whenever none are up)
    else if (sp.sup) v = sp.sup.now === 'hp' ? (a.hp < a.maxHp * 0.55 && d > 70 ? 4 : 0) : d > 80 ? 2 : 0;
    else if (hit) switch (sp.arch) {
      case 'nova': v = d < 44 ? 4 : 0; break;
      case 'bolt': v = d > 48 && d < 180 ? 2.5 : 0; break;
      case 'dash': v = lane && d > 44 && d < 105 ? 3.5 : 0; break;
      case 'beam': v = lane && d < 125 ? 3 : 0; break;
      case 'quake': v = lane && d < 95 ? 3 : 0; break;
      default: v = d < 150 ? (busy ? 4 : 2.5) : 0;
    }
    if (v && busy) v += 1; if (v > top) { top = v; best = i; }
  });
  return best;
}
// a held charge (Spirit Cannon, Ki Bomb): longer while the hunter is far or busy, let go when they step out of the line or come close
function omkCharge(a, p, B, d, busy) {
  const c = a.cannonCharge; if (!c || c.show) return;
  if (!c.want) c.want = c.bomb ? (d > 140 ? 2050 : 1050) : busy ? 1250 : rand(480, 900);
  const off = c.dir % 2 ? Math.abs(p.y - a.y) : Math.abs(p.x - a.x);
  c.cpuT = (c.bomb ? d < 60 : d < 46 || off > 20) ? 1 : c.want;
}
// ---- 6. what this hunter likes to do, and 2. when they are open
function omkWatch(a, p, B, d) {
  const H = B.hab, st = p.state, was = B.was; B.was = st;
  if (st === was) return;
  if (st === 'block') H.guard = Math.min(6, H.guard + 1);
  if (st === 'attack') H.guard = Math.max(0, H.guard - 0.5);
  if (st === 'dashing' && p.dashing) {
    const away = (p.x - a.x) * p.dashing.dx + (p.y - a.y) * p.dashing.dy > 0; H.away = clamp(H.away + (away ? 1 : -0.5), 0, 6);
    if (away && H.away >= 2 && d < 130 && Math.random() < omkMix(OMK.punish, B.s)) B.act = { k: 'cut', at: B.t + 90, end: B.t + 420, x: p.x + p.dashing.dx * 72, y: p.y + p.dashing.dy * 72 };
  }
  if (st === 'cast') { const i = p.castSlot != null ? p.castSlot : 'x'; H.casts++; H.by[i] = (H.by[i] || 0) + 1; H.lastCast = i; }
  if ((was === 'attack' || was === 'cast') && st === 'free' && d < 125 && a.state !== 'hurt' && Math.random() < omkMix(OMK.punish, B.s)) B.act = { k: 'punish', at: B.t + omkMix(OMK.react, B.s) * 0.45, end: B.t + 900 };
}
const omkExpects = B => { const H = B.hab, n = H.by[H.lastCast] || 0; return n >= 3 && n > H.casts * 0.5 ? 0.15 : 0; };
// ---- 3. what is coming at him: { k: 'blow' | 'spell', in: ms until it lands, x, y: the way out }
function omkThreat(w, a, B) {
  let T = null; const now = B.t, ex = omkExpects(B), take = (key, map, more, th) => { let at = map.get(key); if (at === undefined) map.set(key, at = omkJudge(B, more)); if (now >= at && (!T || th.in < T.in)) T = th; };
  const foe = o => o && (o.team !== a.team || duelFoes(o, a));
  for (const s of w.strikes || []) {
    if (s.done || !foe(s.owner) || !(s.delay > 0) || s.delay > 700) continue;
    const r = s.rect, inside = r ? a.x > r.x - 8 && a.x < r.x + r.w + 8 && a.y > r.y - 6 && a.y < r.y + r.h + 22 : Math.hypot(a.x - s.x, (a.y - s.y) * 1.3) < s.r + 8; if (!inside) continue;
    const wide = r && r.w > r.h, ox = r ? (wide ? 0 : a.x - (r.x + r.w / 2) || B.side) : a.x - s.x || B.side, oy = r ? (wide ? a.y - (r.y + r.h / 2) || B.side : 0) : a.y - s.y;
    take(s, B.seen, ex, { k: 'spell', in: s.delay, x: ox, y: oy, far: r ? 30 : s.r });
  }
  for (const q of w.projs || []) {
    if (!(q.life > 0) || !(foe(q.owner) || (q.team != null && q.team !== a.team))) continue;
    const v = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / v, uy = q.vy / v, rx = a.x - q.x, ry = a.y - q.y, along = rx * ux + ry * uy, side = ry * ux - rx * uy; if (along < 0 || Math.abs(side) > (q.r || 12) + 10 || along / v > 0.7) continue;
    const g = Math.sign(side) || B.side; take(q, B.seen, ex, { k: 'spell', in: along / v * 1000, x: -uy * g, y: ux * g, far: 26 });
  }
  for (const h of omgHeroes(w)) {
    let R = B.heroes.get(h); if (!R) B.heroes.set(h, R = { anim: '', n: new Map() });
    const c = h.cannonCharge, near = Math.hypot(h.x - a.x, (h.y - a.y) * 1.3);
    // (a held Spirit Cannon points at him: out of its line before it goes off)
    if (c && !c.show && !c.bomb) { const [cx, cy] = DV[c.dir], fx = a.x - h.x, fy = a.y - h.y, off = Math.abs(fx * cy - fy * cx); if (fx * cx + fy * cy > 0 && off < 24) take(c, B.seen, ex, { k: 'line', in: 400, x: cy ? Math.sign(fx) || B.side : 0, y: cx ? Math.sign(fy) || B.side : 0, far: 30 }); }
    if (h.state !== 'attack') { R.anim = ''; continue; }
    if (R.anim !== h.anim) { R.anim = h.anim; R.key = {}; }
    if (near < 48) take(R.key, B.seen, 0, { k: 'blow', in: 120, x: a.x - h.x, y: a.y - h.y, far: 40 });
  }
  return T;
}
// ================================================================ one frame of him: the keys he presses
function omgThink(w, a, p, O, dt) {
  const B = O.brain && O.brain.id === a.id ? O.brain : (O.brain = Object.assign(omkNew(O), { id: a.id })); B.t += dt;
  const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1, dm = Math.hypot(dx, dy * 1.4), s = B.s, t = B.t, inp = { mx: 0, my: 0, atk: false, block: false, dash: false, spell: [false, false, false], fusion: false };
  const busy = p.state === 'cast' || !!p.cannonCharge || (p.state === 'hurt' && p.stun > 500), frac = a.hp / Math.max(1, a.maxHp), face = () => { a.dir = dirTo(dx, dy); };
  omkWatch(a, p, B, d); omkCharge(a, p, B, d, busy);
  // (a perfect parry of his turns the blow back and stuns: not twice in a short while)
  if (a.state === 'block' && p.state === 'hurt' && p.stun > 900 && t - B.parryAt > 1500) B.parryAt = t;
  if (a.state === 'block' && t - B.parryAt < OMK.parryRest && a.blockT < GUARD.perfect) a.blockT = GUARD.perfect;

  // ---- 7. serious, then the last push: a warning he stands still for, and a tired moment after it
  if (B.stage === 0 && frac < OMK.half) { B.stage = 1; omgSay(O, 'Good. Then I can stop holding back.'); w.rings.push({ x: a.x, y: a.y, r: 50, t: 0, col: '#9fe8ff' }); }
  if (B.stage === 1 && frac < OMK.last && (a.state === 'free' || a.state === 'block')) { B.stage = 2; B.stageT = t; a.state = 'free'; omgSay(O, 'Everything I have left. Stand your ground!'); floatText(w, a.x, a.y - 52, 'LAST PUSH', '#ffb84a', 11); w.shake = Math.max(w.shake || 0, 2); }
  if (B.stage === 2) {
    if (t - B.stageT < OMK.warn) { if ((B.ringAt || 0) < t) { B.ringAt = t + 450; w.rings.push({ x: a.x, y: a.y, r: 44, t: 0, col: '#ffb84a' }); } inp.block = !a.gBroken; return inp; }   // (behind his guard: it can be worn down)
    B.stage = 3; B.stageT = t;
  }
  if (B.stage === 3 && t - B.stageT > OMK.push) { B.stage = 4; B.stageT = t; B.act = null; omgSay(O, 'Hah... still standing.'); }
  const push = B.stage === 3, tired = B.stage === 4 && t - B.stageT < OMK.tired, hurry = push ? 0.35 : tired ? 2.5 : B.stage ? 0.7 : 1;

  // ---- knocked about: a dash out of it, judged once for each time
  if (a.state === 'hurt' || a.state === 'air' || a.state === 'down') {
    if (!B.knock) B.knock = { from: t, at: Math.random() < omkMix(OMK.escape, s) ? t + omkMix(OMK.react, s) + rand(0, 200) : Infinity };
    // (kept up in the air for long: he gets out whatever it takes, if his dash is ready)
    if (t >= B.knock.at || t - B.knock.from > omkMix(OMK.juggle, s)) { inp.dash = true; inp.mx = -Math.sign(dx) || B.side; inp.my = B.side; } B.act = null; B.swings = 0; return inp;
  }
  if (B.knock && a.state === 'free' && t - B.knock.from > 250) B.knock = null;

  // ---- 3. an answer to what is coming
  const T = tired ? null : omkThreat(w, a, B);
  if (T && a.state !== 'cast') {
    const n = Math.hypot(T.x, T.y) || 1;
    if (T.k === 'line' || (T.in > 330 && T.far < 60)) { inp.mx = Math.abs(T.x / n) > 0.38 ? Math.sign(T.x) : 0; inp.my = Math.abs(T.y / n) > 0.38 ? Math.sign(T.y) : 0; if (!inp.mx && !inp.my) inp.my = B.side; if (T.k === 'line' && d < 90 && !(a.dashCd > 0)) inp.dash = true; return inp; }
    if (T.k === 'spell' && T.in < 230 && !(a.dashCd > 0)) { inp.dash = true; inp.mx = Math.sign(Math.round(T.x / n)) || 0; inp.my = Math.sign(Math.round(T.y / n)) || 0; if (!inp.mx && !inp.my) inp.mx = B.side; return inp; }
    if (!a.gBroken && (a.gst == null || a.gst > 25)) B.guardTo = Math.max(B.guardTo || 0, t + (T.k === 'blow' ? rand(320, 560) : T.in + 120));
  }
  if (t < (B.guardTo || 0) && !a.gBroken) { inp.block = true; inp.mx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0; inp.my = inp.mx ? 0 : Math.sign(dy); if (a.state === 'block' && d < 40 && a.blockT > 220 && a.gst > 45 && p.state !== 'block' && !(B.bashAt > t)) { B.bashAt = t + 2600; inp.atk = Math.random() < 0.3 + 0.4 * s; } return inp; }

  // ---- 5. in the middle of his own combo: the next swing, or a card if it landed, then away
  if (a.state === 'attack') {
    if (B.anim !== a.anim) { B.anim = a.anim; B.swings++; }
    if (a.hitLanded && B.swings >= 2 && t > B.cardAt - 700) { const i = omkCard(a, p, B, d, true); if (i >= 0 && a.spells[i].sx !== 'kibomb' && Math.random() < 0.5) { inp.spell[i] = true; B.cardAt = t + omkMix(OMK.cardGap, s) * hurry; } }
    const air = typeof omcPress === 'function' ? omcPress(a, B, dm) : null;   // (The Unbroken Chain: the string goes on in the air, omegachain.js)
    inp.atk = air != null ? air : B.swings < B.want && dm < 52; if (air) inp.spell = [false, false, false]; inp.mx = Math.sign(Math.round(dx / d)); inp.my = Math.sign(Math.round(dy / d));
    B.plan = 'away'; B.until = t + rand(380, 800) * (push ? 0.3 : 1); B.act = null; return inp;
  }
  B.anim = null; if (a.state !== 'free') return inp;
  const swing = n => { B.swings = 0; B.want = n > 1 && typeof omcPress === 'function' && Math.random() < OMC.open ? 3 : n; inp.atk = true; face(); };

  // ---- 2 and 6. an opening, or the way a dash is going
  if (B.act && t > B.act.end) B.act = null;
  if (B.act && t >= B.act.at && !tired) {
    const A = B.act;
    if (A.k === 'cut') { if (!(a.dashCd > 0)) { inp.dash = true; inp.mx = Math.sign(Math.round((A.x - a.x) / 30)); inp.my = Math.sign(Math.round((A.y - a.y) / 30)); if (!inp.mx && !inp.my) inp.mx = Math.sign(dx); B.act = { k: 'punish', at: t + 180, end: t + 800 }; return inp; } B.act = null; }
    else if (dm < OMK.reach && !(p.invuln > 150)) { swing(3); B.act = null; return inp; }
    else if (d > 60 && d < 105 && !(a.dashCd > 0) && !A.dashed && Math.random() < 0.05 + 0.1 * s) { A.dashed = 1; inp.dash = true; inp.mx = Math.sign(Math.round(dx / d)); inp.my = Math.sign(Math.round(dy / d)); return inp; }
    else { omkGo(w, a, B, dx, dy); inp.mx = B.mx; inp.my = B.my; return inp; }
  }
  // (somebody right on top of him: he stands and answers, not only steps away)
  if (!tired && dm < OMK.reach && p.state !== 'block' && p.state !== 'down' && !(p.invuln > 150) && t > (B.standAt || 0)) { B.standAt = t + 280; if (Math.random() < omkMix(OMK.stand, s) + (push ? 0.2 : 0)) { swing(Math.random() < 0.35 + 0.45 * s ? 3 : 2); return inp; } }
  // ---- 1. a card, when one fits
  if (!tired && t > B.cardAt) { const i = omkCard(a, p, B, d, busy); if (i >= 0) { face(); inp.spell[i] = true; B.cardAt = t + omkMix(OMK.cardGap, s) * hurry * rand(0.8, 1.3); B.plan = 'circle'; B.until = t + 700; return inp; } B.cardAt = t + 90; }
  // (in Ki form a swing is also a short beam: one now and then from afar, when they stand in line)
  if (!tired && t > B.beamAt && d > 64 && d < 165 && Math.min(Math.abs(dx), Math.abs(dy)) < 11 && p.state !== 'block' && !(p.invuln > 0)) { B.beamAt = t + omkMix(OMK.beamGap, s) * hurry * rand(0.8, 1.4); swing(1); return inp; }

  // ---- 4. his feet
  const guards = p.state === 'block';
  if (t > B.until) {
    const r = Math.random();
    if (B.plan === 'in' || B.plan === 'away') { B.plan = 'circle'; B.until = t + omkMix(OMK.rest, s) * hurry * rand(0.7, 1.4); B.ring = rand(OMK.ring[0], OMK.ring[1]); if (r < 0.45) B.side = -B.side; }
    else if (tired || (guards && B.hab.guard >= 2)) { B.until = t + 300; }
    else if (r < 0.2 && !push) { B.plan = 'feint'; B.until = t + rand(260, 420); }
    else { B.plan = 'in'; B.until = t + 1500; }
    if (B.plan === 'circle' && t > (B.feintAt || 0) && r > 0.9) B.feintAt = t + 1500;
  }
  if (B.plan === 'in') {
    // (into a raised guard he doesn't swing: he steps back and waits for it to come down or wear out)
    if (guards && !push && d < 60) { B.plan = 'away'; B.until = t + 400; }
    else if (dm < OMK.reach && !(p.invuln > 150) && p.state !== 'down') { swing(Math.random() < 0.3 + 0.5 * s ? 3 : 2); return inp; }
    else omkGo(w, a, B, dx, dy);
  } else if (B.plan === 'feint') { omkGo(w, a, B, d > 48 ? dx : -dx, d > 48 ? dy : -dy); if (d < 48) { B.plan = 'away'; B.until = t + 450; } }
  else if (B.plan === 'away') omkGo(w, a, B, -dx + -dy * B.side * 0.6, -dy + dx * B.side * 0.6);
  else { const R = (B.ring || 78) + (tired ? 30 : 0), k = clamp((d - R) / 26, -1, 1); omkGo(w, a, B, dx / d * k + -dy / d * B.side * 0.9, dy / d * k + dx / d * B.side * 0.9); }
  inp.mx = B.mx; inp.my = B.my; return inp;
}

;
// ==== js/orshield.js ====
'use strict';
// THE BEHEMOTH'S SHIELD, AND ITS SECOND HALF (2026-12-23, the user: "boss health takes up alot of the screen and should also add his
// shiled below health and make it regen his shild when below 50% x2 the effect of base debuff"; then "BUILD IT: debuffs x2").
//   SHIELD       every fight starts with one (it used to be luck: a random Barrier passive, now taken off it), ORSH.size of its
//                health. It takes hits first (combat.js a.shield). It shows under the health on the raid's bar (onlineraid.js orHud).
//   BELOW HALF   from the first time its health is at half: a broken shield grows back in ORSH.back ms, filling dimly on the bar,
//                then stands again whole. And the debuffs its blows leave are doubled: burn and poison hurt twice as much, the
//                timed ones (freeze, shock, crack, slow) last twice as long. The scream's silence stays 10 s.
// A fight carried on by a new host starts with the shield down.
const ORSH = { size: 0.015, back: 25000, x: 2, col: '#bff4ff' };
const orHalf = b => !!b && (b.orOwe || 0) >= 1;   // (orscream.js: the marks passed; it stays so though the boss heals a little)
function orshTick(w, b, dt) {
  if (!b.orSh) {
    if (b.passives) delete b.passives.barrier;
    b.orSh = { max: Math.max(1, Math.round(b.maxHp * ORSH.size)), grow: 0, up: b.hp >= b.maxHp };
    b.shield = b.orSh.up ? b.orSh.max : 0;
  }
  const H = b.orSh, y = b.y - (b.h || 26) * (b.scale || 1) - 8;
  if (H.up) { if (!(b.shield > 0)) { H.up = false; H.grow = 0; b.shield = 0; floatText(w, b.x, y, 'SHIELD BROKEN', ORSH.col, 9); } return; }
  if (b.shield > 0) { H.up = true; return; }   // (a shield from somewhere else)
  if (!orHalf(b)) return;
  H.grow += dt;
  if (H.grow >= ORSH.back) { H.up = true; H.grow = 0; b.shield = H.max; floatText(w, b.x, y, 'SHIELD UP', ORSH.col, 9); w.rings.push({ x: b.x, y: b.y, r: 34, t: 0, col: ORSH.col }); }
}
// what the bar shows, on every screen: [shield, its most, how far it has grown back 0-1, below half]
const orshView = b => (b && b.orSh ? [Math.max(0, Math.round(b.shield || 0)), Math.max(b.orSh.max, Math.round(b.shield || 0)), b.orSh.up ? 0 : Math.round(b.orSh.grow / ORSH.back * 100) / 100, orHalf(b) ? 1 : 0] : null);
{
  const ua = updateActor;
  updateActor = function (world, a, dt) { if (a.oraidBoss && !a.dead && !a.dying && a.hp > 0.5) orshTick(world, a, dt); return ua.apply(this, arguments); };
}
// its blows below half: whatever they add to a debuff, they add twice (outside debuffs.js's own doubling and stacking)
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const on = att && att.oraidBoss && orHalf(att) && def && def.kind === 'player' && def.status && !(opts && opts.reflected);
    if (!on) return dd.apply(this, arguments);
    const was = DB_OLD_KEYS.map(k => { const v = def.status[k]; return { v, t: dbLeft(v), dps: v && v.dps, x2: v && v.orX2 }; });
    const r = dd.apply(this, arguments);
    if (def.status) DB_OLD_KEYS.forEach((k, i) => {
      const v = def.status[k], W = was[i], t = dbLeft(v); if (!(t > 0) || (v === W.v && t === W.t)) return;
      if (v && typeof v === 'object') { if (!(W.x2 && v.dps === W.dps)) v.dps = (v.dps || 0) * ORSH.x; v.orX2 = 1; return; }   // (the stronger tick already doubled: not again)
      const add = t > W.t ? t - W.t : t, one = DB_OLD[k] * (dbOnHero(def) ? DB_HERO_X : 1);
      def.status[k] = Math.min(Math.max(one, add) * ORSH.x * DBX.cap, t + add * (ORSH.x - 1));
    });
    return r;
  };
}

;
// ==== js/netcare.js ====
'use strict';
// THE CONNECTION'S OWN NOTES (2026-12-23, ONLINE_STABILITY_LIST.md, the user: "just played with someone its in the lag report when i
// played with him and the stability was still bad"; BUILD IT: first batch). Items 1 and 17.
//   NOTES   while online, every 5 s one row: the ping (middle and worst), the longest wait between two pictures, how many came and
//           went and how big, how many were skipped as the upload was full. Beside them what happened and when: a line lost or dead,
//           how long until it was back, the phone's network changing, the host gone, a room taken over. They ride in every lag report
//           (rep.net; tools/lag_fetch.py prints them), kept over the reloads that joining and taking over a room do. The last day only,
//           with the room's code (so both players' reports can be laid side by side) and nobody's name.
//   PHONE   the phone says when its network changes or comes back: the line is asked at once, or opened again at once, instead of
//           waiting to find out.
const NETC = { every: 5000, maxRows: 240, maxEv: 160, keep: 864e5, store: 'zch_net', rows: [], ev: [], acc: null, at: 0, room: '', dirty: false, saveAt: 0, type: '' };
try { const S = JSON.parse(localStorage.getItem(NETC.store) || 'null'); if (S && Date.now() - S.at < NETC.keep) { NETC.rows = (S.rows || []).filter(r => Date.now() - r[0] < NETC.keep); NETC.ev = (S.ev || []).filter(e => Date.now() - e[0] < NETC.keep); } } catch (e) {}
function netCareNote(kind, more) {
  NETC.ev.push([Date.now(), String(kind).slice(0, 40), more == null ? '' : String(more).slice(0, 60)]); if (NETC.ev.length > NETC.maxEv) NETC.ev.shift();
  NETC.dirty = true;
}
const netCareNew = () => ({ rtt: [], got: 0, gotB: 0, gap: 0, last: 0, sent: 0, sentB: 0, skip: 0 });
function netCareStat(k, v) {
  const A = NETC.acc = NETC.acc || netCareNew();
  if (k === 'rtt') A.rtt.push(v);
  else if (k === 'skip') A.skip++;
  else if (k === 'sent') { A.sent++; A.sentB += v || 0; }
  else if (k === 'got') { const now = performance.now(); if (A.last) A.gap = Math.max(A.gap, now - A.last); A.last = now; A.got++; A.gotB += v || 0; }
}
setInterval(() => {
  const G = window.GAME, N = G && G.net, now = performance.now();
  if (!N) { if (NETC.room) { netCareNote('left the room'); NETC.room = ''; } NETC.acc = null; NETC.at = now; if (NETC.dirty) netCareSave(); return; }
  if (N.room !== NETC.room) { NETC.room = N.room; netCareNote(N.role === 'host' ? 'hosting' : 'joined', N.room); }
  if (now - NETC.at < NETC.every) return;
  const A = NETC.acc || netCareNew(), held = NETC.at ? now - NETC.at : 0; NETC.at = now;
  // (a picture that has not come yet counts as a wait too)
  if (N.role === 'guest' && A.last) A.gap = Math.max(A.gap, now - A.last);
  const R = A.rtt.sort((a, b) => a - b), n = N.role === 'host' ? 1 + Object.keys(N.guests || {}).length : N.or ? N.or.n || 0 : 0;
  // [time, host 1 / friend 0, players, ping, worst ping, longest wait for a picture, pictures in, KB in, pictures out, KB out, skipped, on the line 1 / requests 0]
  NETC.rows.push([Date.now(), N.role === 'host' ? 1 : 0, n, R.length ? Math.round(R[R.length >> 1]) : -1, R.length ? Math.round(R[R.length - 1]) : -1, Math.round(A.gap), A.got, +(A.gotB / 1024).toFixed(1), A.sent, +(A.sentB / 1024).toFixed(1), A.skip, N.wsUp ? 1 : 0]);
  if (NETC.rows.length > NETC.maxRows) NETC.rows.shift();
  if (held > 9000) netCareNote('the game stood still', `${Math.round(held / 1000)} s`);
  NETC.acc = Object.assign(netCareNew(), { last: A.last }); NETC.dirty = true;
  if (now - NETC.saveAt > 30000) netCareSave();
}, 1000);
function netCareSave() { NETC.dirty = false; NETC.saveAt = performance.now(); try { localStorage.setItem(NETC.store, JSON.stringify({ at: Date.now(), rows: NETC.rows, ev: NETC.ev })); } catch (e) {} }
addEventListener('pagehide', () => { if (NETC.dirty) netCareSave(); });
document.addEventListener('visibilitychange', () => {
  if (window.GAME && GAME.net) netCareNote(document.hidden ? 'the game was hidden' : 'the game is back');
  if (document.hidden && NETC.dirty) netCareSave();
});
// (lagreport.js: what the connection did, in every report; a report can be sent for it alone, with LAG REPORT never turned on)
const netCareAny = () => NETC.rows.length > 0;
function netCareReport() {
  if (!NETC.rows.length && !NETC.ev.length) return null;
  const c = navigator.connection || {};
  return { now: Date.now(), type: NETC.type || c.type || '', eff: c.effectiveType || '', rtt: c.rtt || 0, down: c.downlink || 0, rows: NETC.rows.slice(), ev: NETC.ev.slice() };
}
// ---- THE PHONE'S NETWORK CHANGED (item 17)
function netCareShift(type, back) {
  const was = NETC.type; NETC.type = type || was;
  if (!back && was === NETC.type) return;
  const N = window.GAME && GAME.net; if (!N) return;
  netCareNote(back ? 'the internet is back' : 'the network changed', back ? type || '' : `${was || '?'} to ${NETC.type}`);
  if (type === 'none') return;
  N.shakyTill = performance.now() + 4000; N.wsFails = 0; N.wsRetryAt = 0;
  if (N.line) { N.line.pings.length = 0; netPing(N); }
}
addEventListener('online', () => netCareShift(NETC.type === 'none' ? '' : NETC.type, true));
addEventListener('offline', () => { if (window.GAME && GAME.net) netCareNote('the internet is gone'); });
try { const c = navigator.connection; if (c && c.addEventListener) { NETC.type = c.type || ''; c.addEventListener('change', () => { if (c.type) netCareShift(c.type); }); } } catch (e) {}
// (the Android app hears it from the phone itself: ZenNetPlugin.java. While online it also keeps the Wi-Fi from napping between
// messages, Android's own low-delay mode for games, item 75)
{
  const plug = typeof appPlugin === 'function' ? appPlugin('ZenNet') : null; let on = null;
  if (plug) {
    try { plug.addListener('net', e => { if (e && e.type) netCareShift(e.type); }); } catch (e) {}
    setInterval(() => {
      const want = !!(window.GAME && GAME.net) && !document.hidden; if (want === on) return; on = want;
      try { Promise.resolve(plug.fast({ on: want })).then(r => { if (want) netCareNote('fast Wi-Fi', r && r.mode); }, () => {}); } catch (e) {}
    }, 1000);
  }
}

;
//# sourceMappingURL=zch_44.js.map
