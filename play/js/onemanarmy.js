'use strict';
// ONE MAN ARMY: THE CIRCUIT FIELD (2026-12-08, rebuilt). The user: "ok we are redoing one man army it doesnt feel right", "all of
// it", "magic circuit on the ground spreading and anything in that area gets hit its beams from all direction", then "make sure it
// blends with the game" / "the original was fine just want to blend with the terrain like its on top of the tile", "the fusion
// cards are circling the zone keeping the zone up", "make sure they dont stack when circling and each start from a point and are
// seprate from each other", BUILD IT. (The first version, the cut-in and the cards floating over the head with a swoop, a shot and a
// staff / sword / shield true form: _scrapped/onemanarmy_before_circuitfield_2026-12-08.js. Plan: the notes' OMA_REDO_PLAN.md.)
// Choices the user made:
//   * how it starts: as before, a chance as you transcend (10%, +5% for each level of the Layer skill 'army', 300 Layer XP a
//     level, 75% at 13); it needs a fusion card set and does not spend it
//   * thin magic circuits race out over the ground from the hero's feet and close in a ring with glowing nodes round its rim. The
//     field STAYS WHERE IT OPENED for the whole Layer, and it is drawn with the ground: the hero, the monsters and the trees stand
//     on it, and only the lances fly over them
//   * the fusion card's cards ride the rim and keep the field up: each rises out of its own point (two opposite, three a third of
//     the way round), and they all go round at one speed, so they stay apart and never stack
//   * every foe inside the field takes a volley of four lances from four sides of the rim, one after another; a volley comes every
//     1.5 s at first and quickens to every 0.6 s over 12 s. One blow per foe per volley (the lances' sum), so the sounds stay calm
//   * the last card of a three-card fusion still buffs attack (fire, lightning, wind, dark, poison) or defence (the rest), +5% and
//     +1% for every 2 s of fighting, up to +30%
//   * at level 13 the field is bigger and fires twice the lances (eight a foe)
const ARMY = { base: 0.10, per: 0.05, cap: 0.75, sc: 1.1,
  open: 800, ring: 0.6, rx: 130, ry: 62, rxBig: 170, ryBig: 80, nodes: 12, nodesBig: 16, lances: 4, lancesBig: 8,
  traces: 44, traceMin: 50, traceMax: 170, grow: 260,
  lanceK: 0.1, lanceMs: 160, lanceGap: 70, foeGap: 30, maxFoes: 8, out: 450,
  cardRise: 350, cardGap: 120, cardLift: 14, cardSpin: 0.6,
  buff0: 0.05, buffStep: 0.01, buffEveryMs: 2000, buffMax: 0.30, calm: 8000 };
// the volleys quicken the longer the field is out (the old cards' ramp, kept)
const ARMY_RAMP = { ms: 12000, every: [1500, 600] };
const ARMY_ATK_EL = new Set(['fire', 'lightning', 'wind', 'dark', 'poison']);
const armyChance = a => Math.min(ARMY.cap, ARMY.base + ARMY.per * lsk(a, 'army'));
const armyBig = a => lsk(a, 'army') >= LAYER_SKILLS.army.max;
const armyBuff = a => Math.min(ARMY.buffMax, ARMY.buff0 + ARMY.buffStep * Math.floor((a.fightMs || 0) / ARMY.buffEveryMs));
const armyLerp = (P, r) => P[0] + (P[1] - P[0]) * r;
const armyCol = c => (ELEMENTS[(cardSpell(c) || {}).el] || {}).col || '#ffd23f';

// the roll, as the Layer bursts open
{
  const lb = layerBurst;
  layerBurst = (world, a, ...r) => {
    const out = lb(world, a, ...r);
    try { if (a && !a.dead && a.kind === 'player' && a.transcend > 0 && a.fusion && Math.random() < armyChance(a)) armyStart(world, a); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
function armyStart(world, a) {
  const parts = fusionParts(a.fusion).slice(0, 3); if (parts.length < 2) return;
  const now = performance.now(), big = armyBig(a), n = parts.length, cols = parts.map(armyCol);
  const rx = big ? ARMY.rxBig : ARMY.rx, ry = big ? ARMY.ryBig : ARMY.ry, N = big ? ARMY.nodesBig : ARMY.nodes;
  // each card's own starting point on the rim: two face each other, three stand a third of the way round from each other
  const start = parts.map((c, i) => -Math.PI / 2 + i * Math.PI * 2 / n);
  const r = rng(Math.floor(Math.random() * 1e9));
  a.army = { t0: now, x: Math.round(a.x), y: Math.round(a.y + 2), rx, ry, big, cols, step: -1, next: now + ARMY.open + 200, lances: [], hits: [],
    traces: lfStarTraces(r, 0, 0, ARMY.traces, ARMY.traceMin, ARMY.traceMax * rx / ARMY.rx, cols.concat([LF.violet])),
    nodes: Array.from({ length: N }, (_, i) => { const an = i / N * Math.PI * 2 + 0.13; return { x: Math.cos(an) * rx, y: Math.sin(an) * ry, col: cols[i % n] }; }),
    cards: parts.map((card, i) => ({ card, sp: cardSpell(card), i, a0: start[i], col: cols[i] })),
    buff: n >= 3 ? parts[2] : null };
  a.armyGone = null;
  world.spellName = { str: 'ONE MAN ARMY', word: 'ONE MAN ARMY', tag: `FUSION ×${n + 1} · ${big ? 'GRAND ' : ''}CIRCUIT FIELD`, col: '#ffd23f', cols,
    t: 1800, life: 1800, team: a.team, big: true, cannon: 0, layerA: true };
  if (typeof SFX !== 'undefined' && SFX.cast) SFX.cast();
}
function armyEnd(a) {
  if (a.army) a.armyGone = { A: a.army, t: performance.now() };   // (the field fades out, armyDrawGround)
  a.army = null; a.armyAtk = 0; a.armyDef = 0;
}
const armyIn = (A, o) => ((o.x - A.x) / A.rx) ** 2 + ((o.y - A.y) / A.ry) ** 2 < 1;
const armyRampOf = (A, now) => Math.min(1, Math.max(0, (now - A.t0 - ARMY.open) / ARMY_RAMP.ms));
// every frame for every player (wrapped round layerSwordsTick, which combat.js calls each frame)
{
  const lt = layerSwordsTick;
  layerSwordsTick = (world, a, dt, ...r) => {
    const out = lt(world, a, dt, ...r);
    try {
      if (a.kind === 'player') {
        const now = performance.now();
        if (a.fightLast && now - a.fightLast < ARMY.calm) a.fightMs = (a.fightMs || 0) + dt; else a.fightMs = 0;
        if (a.army) { if (!(a.transcend > 0) || a.dead || world !== (a.armyWorld || (a.armyWorld = world))) { armyEnd(a); a.armyWorld = null; } else armyTick(world, a, now); }
      }
    } catch (e) { console.warn('one man army', e); armyEnd(a); }
    return out;
  };
}
function armyTick(world, a, now) {
  const A = a.army;
  // a volley: every foe inside (the nearest first, at most ARMY.maxFoes) takes lances from evenly spread nodes, one after another
  if (now >= A.next) {
    A.next = now + armyLerp(ARMY_RAMP.every, armyRampOf(A, now));
    const N = A.nodes.length, L = A.big ? ARMY.lancesBig : ARMY.lances, step = N / L;
    const foes = enemiesOf(world, a).filter(o => armyIn(A, o)).sort((p, q) => dist(p, A) - dist(q, A)).slice(0, ARMY.maxFoes);
    foes.forEach((f, fi) => {
      let last = 0;
      for (let k = 0; k < L; k++) { const ni = (Math.round(k * step) + fi * 2) % N, at = now + k * ARMY.lanceGap + fi * ARMY.foeGap; last = at + ARMY.lanceMs; A.lances.push({ ni, f, at }); }
      A.hits.push({ f, at: last, n: L });
    });
  }
  A.hits = A.hits.filter(H => {
    if (now < H.at) return true;
    if (H.f && !H.f.dead) armyHit(world, a, H.f, H.n);
    return false;
  });
  A.lances = A.lances.filter(l => now < l.at + ARMY.lanceMs * 1.6);
  // the last card's buff, set every frame from the fight clock; a small word each time it grows a step
  if (A.buff && now - A.t0 > ARMY.open) {
    const el = (cardSpell(A.buff) || {}).el, v = armyBuff(a), atk = ARMY_ATK_EL.has(el); a.armyAtk = atk ? v : 0; a.armyDef = atk ? 0 : v;
    const step = Math.round(v * 100);
    if (step !== A.step) { A.step = step; const p = armyCardPos(A, A.cards[2], now); floatText(world, p.x, p.y - 26, `+${step}% ${atk ? 'ATK' : 'DEF'}`, atk ? '#ffb070' : '#9fe0ff', 7); }
  }
}
// one blow a volley: the lances' share each, from the cards' spells, in the first card's element
function armyHit(world, a, foe, n) {
  const A = a.army || {}, cards = A.cards || [], pw = cards.length ? cards.reduce((s, c) => s + ((c.sp && c.sp.power) || 10), 0) / cards.length : 10;
  const el = (cards[0] && cards[0].sp && cards[0].sp.el) || layerPal(a).dmg;
  dealDamage(world, a, foe, { base: pw * (1 + (a.atk || 10) / 40) * ARMY.lanceK * n, el, spell: true, status: true, pop: 120, push: 12, capMax: LAYER.capChain });
  const f = vfxAt(EX(el, 'impact_small'), foe.x, foe.y - 10, 0.45); if (f) world.fx.push(f);
}
// the fight clock: any blow between a hero and a foe keeps it running
{
  const dd = dealDamage;
  dealDamage = (world, att, def, ...r) => {
    const now = performance.now();
    if (att && def && att !== def) { if (att.kind === 'player' && def.kind !== 'player') att.fightLast = now; if (def.kind === 'player' && att.kind !== 'player') def.fightLast = now; }
    return dd(world, att, def, ...r);
  };
}
// where a card stands on the rim: rising out of its own point (one after another), then all going round at one speed
function armyCardPos(A, c, now) {
  const e = now - A.t0, rise = Math.min(1, Math.max(0, (e - ARMY.open * 0.7 - c.i * ARMY.cardGap) / ARMY.cardRise));
  const an = c.a0 + Math.max(0, e - ARMY.open - 200) / 1000 * ARMY.cardSpin, x = A.x + Math.cos(an) * A.rx, y = A.y + Math.sin(an) * A.ry;
  const lift = ARMY.cardLift * (1 - Math.pow(1 - rise, 2)), bob = rise >= 1 ? Math.sin(now / 500 + c.i * 2.1) * 1.2 : 0;
  return { x, y, an, rise, lift, bob, front: Math.sin(an) > 0 };
}

// ---- drawing. THE GROUND PASS goes with the terrain (wrapped round drawJourney, which drawWorld calls just before the objects and
// people), so everyone stands on the field; the near cards and the lances go in world.lateDraw, over everyone
function armyDrawGround(a, now) {
  let A = a.army, fade = 1;
  if (!A && a.armyGone) { A = a.armyGone.A; fade = 1 - (now - a.armyGone.t) / ARMY.out; if (fade <= 0) { a.armyGone = null; return; } }
  if (!A) return;
  const e = now - A.t0, grow = Math.min(1, e / ARMY.open), L = grow * ARMY.grow * A.rx / ARMY.rx, cx = A.x, cy = A.y, sc = Math.min(1, grow * 1.15), z = LFZ.z;
  LFZ.z = 1;
  try {
    ctx.save(); ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.ellipse(cx, cy, A.rx * sc, A.ry * sc, 0, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.14 * grow * fade; ctx.fillStyle = '#2a1050'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.translate(cx, cy); ctx.scale(1, 0.5);   // (the circuits lie flat on the ground)
    for (const T of A.traces) lfDrawTrace(T, 0, 0, L - T.d * 0.3, fade, now);
    ctx.restore();
    if (grow > ARMY.ring) {   // the rim: a fine ring in violet and a fainter one in the first card's colour
      const k = (grow - ARMY.ring) / (1 - ARMY.ring) * fade;
      ctx.save(); ctx.lineWidth = 0.7; ctx.globalAlpha = k; ctx.strokeStyle = LF.violet; ctx.beginPath(); ctx.ellipse(cx, cy, A.rx, A.ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = A.cols[0]; ctx.beginPath(); ctx.ellipse(cx, cy, A.rx + 3, A.ry + 1.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (grow >= 1) for (const N of A.nodes) { lfPad(cx + N.x, cy + N.y, '#ffffff', fade); lfPad(cx + N.x, cy + N.y - 1, N.col, 0.9 * fade); }
  } finally { LFZ.z = z; }
  for (const c of A.cards) { const P = armyCardPos(A, c, now); if (!P.front) armyDrawCard(A, c, P, now, fade * 0.85); }   // the far cards, behind everyone
  const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => armyDrawLate(A, performance.now(), fade));
}
function armyDrawCard(A, c, P, now, al) {
  if (P.rise <= 0) return;
  if (P.rise < 1) {   // its starting point: a small ring opening where it comes up
    ctx.save(); ctx.globalAlpha = (1 - P.rise) * al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(P.x), Math.round(P.y), 4 + 8 * P.rise, 2 + 4 * P.rise, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  const y = P.y - P.lift + P.bob;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * P.rise * al; ctx.fillStyle = c.col;   // the thread of light holding the ring up
  ctx.fillRect(Math.round(P.x), Math.round(y + 10), 1, Math.max(1, Math.round(P.lift - 10))); ctx.restore();
  ctx.save(); ctx.translate(Math.round(P.x), Math.round(y)); ctx.scale(ARMY.sc, ARMY.sc);
  lcardBlit(c.card, 0, 0, Math.cos(P.an) * 0.18, P.rise * al, 1, now); ctx.restore();
}
function armyDrawLate(A, now, fade) {
  for (const c of A.cards) { const P = armyCardPos(A, c, now); if (P.front) armyDrawCard(A, c, P, now, fade); }   // the near cards, in front
  for (const l of A.lances) {   // a short bright lance running in from its node along a faint guide line, a small ring where it lands
    const u = (now - l.at) / ARMY.lanceMs; if (u < 0 || !l.f) continue;
    const N = A.nodes[l.ni], x = A.x + N.x, y = A.y + N.y, fx = l.f.x, fy = l.f.y - 10;
    const head = Math.min(1, u), tail = Math.max(0, u - 0.35), al = (u > 1 ? Math.max(0, 1 - (u - 1) / 0.6) : 1) * fade;
    const hx = x + (fx - x) * head, hy = y + (fy - y) * head, tx = x + (fx - x) * tail, ty = y + (fy - y) * tail;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.25 * al; ctx.strokeStyle = N.col; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.globalAlpha = 0.5 * al; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.globalAlpha = al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); ctx.restore();
    lfPad(x, y, '#ffffff', al);
    if (u >= 1 && u < 1.4) { const q = (u - 1) / 0.4; ctx.save(); ctx.globalAlpha = (1 - q) * fade; ctx.strokeStyle = N.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(fx, fy, 3 + 7 * q, 1.5 + 3.5 * q, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  }
}
{
  const dj = drawJourney;
  drawJourney = (world, now, ...r) => {
    const out = dj(world, now, ...r);
    try { for (const a of world.actors) if (a.kind === 'player' && (a.army || a.armyGone)) armyDrawGround(a, now); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
