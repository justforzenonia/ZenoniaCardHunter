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
//   * THE DOME (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): a see-through pixel lattice dome
//     stands on the field (back half with the ground, front half in lateDraw), rising from the rim as the field opens and sinking
//     on armyEnd; it glows brighter as the ramp climbs. The lances became beams: from the dome's apex and lattice joints straight
//     down onto each foe, a white core with an edge in a card's colour, a small flash where it starts and a small ring where it
//     lands, 120 ms each. The volleys keep quickening for the whole cast (ARMY_RAMP below), and the beams a foe grow 4 -> 6
//   * the last card of a three-card fusion still buffs attack (fire, lightning, wind, dark, poison) or defence (the rest), +5% and
//     +1% for every 2 s of fighting, up to +30%
//   * at level 13 the field is bigger and fires twice the lances (eight a foe; 8 -> 10 beams as the ramp climbs, 2026-12-09)
// (2026-12-09, the user: "make One man army cirlce/dome wider area and make the skill from 75% to 100%": the field 1.5x as wide
// (130x62 -> 195x93, the grand one 170x80 -> 255x120, with more nodes, traces and lattice joints to match; the dome a little lower,
// 0.8 -> 0.6 of its width, so the grand dome's top stays on screen), and the chance about +6.9% a level: 10% at the start, 100% at 13)
const ARMY = { base: 0.10, per: 0.9 / 13, cap: 1, sc: 1.1,
  open: 800, ring: 0.6, rx: 195, ry: 93, rxBig: 255, ryBig: 120, nodes: 16, nodesBig: 22, lances: 4, lancesBig: 8,
  traces: 66, traceMin: 75, traceMax: 255, grow: 390,
  lanceK: 0.1, lanceMs: 160, lanceGap: 70, foeGap: 30, maxFoes: 8, out: 450,
  cardRise: 350, cardGap: 120, cardLift: 14, cardSpin: 0.6,
  buff0: 0.05, buffStep: 0.01, buffEveryMs: 2000, buffMax: 0.30, calm: 8000,
  domeH: 0.6, domeRings: 4, domeM: 22, domeMBig: 28, domeAt: 560, domeRise: 400, domeA: [0.18, 0.35],
  beamMs: 120, beamFlash: 60, beamRing: 110, beamsUp: 2, beams: 1, beamSpread: 150, domeTraceA: 1.5, domePulseMs: 1400 };
// THE RAMP (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): the volleys keep
// quickening the whole time the field is out, never flat. t = ms since the field opened, r = 1 - exp(-t / tau) (0 -> 1):
//   gap(t)  = gapMin + (gap0 - gapMin) * exp(-t / tau) = 250 + 1250 * exp(-t / 20 s)   (1.5 s, ~0.98 s at 10 s, ~0.71 s at 20 s,
//             ~0.53 s at 30 s, ~0.42 s at 40 s, -> 0.25 s)
//   damage a volley is scaled by k(t) = (gap(t) / gap0) * (1 + (dps - 1) * r), so damage per second = k / gap is
//   (1 + 1.5 * r) / gap0: it starts as before (k = 1 at t = 0) and rises smoothly to at most 2.5x at the fastest rate.
//   The beams a foe rise with r too (+ARMY.beamsUp), but the damage counts only the base beams (ARMY.lances / lancesBig).
const ARMY_RAMP = { tau: 20000, gap0: 1500, gapMin: 250, dps: 2.5 };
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
    buff: n >= 3 ? parts[2] : null, dome: armyDomeMake(big), beams: [] };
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
// the ramp r (0 -> 1, never flat), the volley gap and the damage scale: see ARMY_RAMP (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on")
const armyRampOf = (A, now) => 1 - Math.exp(-Math.max(0, now - A.t0 - ARMY.open) / ARMY_RAMP.tau);
const armyGapOf = r => ARMY_RAMP.gapMin + (ARMY_RAMP.gap0 - ARMY_RAMP.gapMin) * (1 - r);
const armyDmgK = r => armyGapOf(r) / ARMY_RAMP.gap0 * (1 + (ARMY_RAMP.dps - 1) * r);
// the dome's lattice (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on"): rings of joints from the rim
// (ring 0) up to the apex, every other ring turned half a step so the links make a hex-like net. Joints are kept as angles (th
// round the field, ph up from the rim) and placed each frame by armyDomePts, so the dome can rise and sink
function armyDomeMake(big) {
  const R = ARMY.domeRings, M0 = big ? ARMY.domeMBig : ARMY.domeM, J = [], rings = [], E = [];
  for (let j = 0; j < R; j++) {
    const ph = j * Math.PI / 2 / R, m = Math.max(4, Math.round(M0 * Math.cos(ph))), ring = [];
    for (let i = 0; i < m; i++) { ring.push(J.length); J.push({ th: (i + (j % 2) * 0.5) / m * Math.PI * 2 + 0.13, ph, j }); }
    rings.push(ring);
  }
  const apex = J.length; J.push({ th: Math.PI / 2, ph: Math.PI / 2, j: R });
  const angD = (p, q) => { const d = Math.abs(p - q) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
  const up = J.map(() => []);
  const link = (p, q) => E.push({ p, q, front: Math.sin(J[p].th) + Math.sin(J[q].th) > 0 || q === apex });
  for (let j = 0; j < R; j++) {
    const ring = rings[j];
    // the ring's own links (not on the rim, which the field already draws)
    if (j > 0) ring.forEach((p, i) => link(p, ring[(i + 1) % ring.length]));
    if (j === R - 1) { ring.forEach(p => { link(p, apex); up[p].push(apex); }); continue; }
    // up to the two nearest joints of the ring above
    for (const p of ring) rings[j + 1].map(q => [angD(J[p].th, J[q].th), q]).sort((u, v) => u[0] - v[0]).slice(0, 2).forEach(u => { link(p, u[1]); up[p].push(u[1]); });
  }
  // the magic circle flowing up the dome (2026-12-09, the user: "same magic circle is flowing through the dome and beams can be seen from inside dome because the beams are firing from every direction inside that dome"): circuit
  // traces from every other rim joint climb the lattice to the apex (turning left or right at each ring), each with a pulse of
  // light running up it, so the dome reads as the ground's circle carried on upward
  const traces = rings[0].filter((p, i) => i % 2 === 0).map((p0, ti) => {
    const path = [p0]; let cur = p0, k = ti;
    while (cur !== apex && up[cur].length) { cur = up[cur][k % up[cur].length]; k = k * 7 + 3; path.push(cur); }
    return { path, ph: (ti * 0.37) % 1 };
  });
  return { J, E, apex, rings, traces };
}
// how far the dome stands: rising over ARMY.domeRise as the field opens, sinking with the fade after armyEnd
const armyDomeS = (A, now, fade) => { const u = Math.min(1, Math.max(0, (now - A.t0 - ARMY.domeAt) / ARMY.domeRise)); return (1 - (1 - u) * (1 - u)) * fade; };
function armyDomePts(A, s) {
  const H = ARMY.domeH * A.rx * s;
  return A.dome.J.map(P => ({ x: A.x + Math.cos(P.th) * Math.cos(P.ph) * A.rx, y: A.y + Math.sin(P.th) * Math.cos(P.ph) * A.ry - Math.sin(P.ph) * H, front: Math.sin(P.th) > 0 || P.j === ARMY.domeRings }));
}
// a 1 px pixel line, added to the current path as squares (no smoothing over the pixel art)
function armyPxLine(x0, y0, x1, y1, ox, oy) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) ctx.rect(Math.round(x0 + (x1 - x0) * i / n) + (ox || 0), Math.round(y0 + (y1 - y0) * i / n) + (oy || 0), 1, 1);
}
// one half of the dome: thin violet links and light points at the joints, faint, brighter as the ramp climbs
function armyDrawDome(A, now, fade, front) {
  const D = A.dome; if (!D) return;
  const s = armyDomeS(A, now, fade); if (s <= 0.02) return;
  const r = armyRampOf(A, now), al = armyLerp(ARMY.domeA, r) * Math.min(1, s * 1.4), P = armyDomePts(A, s);
  ctx.save();
  ctx.globalAlpha = al; ctx.fillStyle = LF.violet; ctx.beginPath();
  for (const e of D.E) if (e.front === front) armyPxLine(P[e.p].x, P[e.p].y, P[e.q].x, P[e.q].y);
  ctx.fill();
  // the circuit traces over the lattice, a little brighter, alternating violet and the cards' colours, and their pulses
  if (D.traces) D.traces.forEach((T, ti) => {
    const col = ti % 2 ? A.cols[(ti >> 1) % A.cols.length] : LF.violet, n = T.path.length - 1;
    ctx.globalAlpha = Math.min(1, al * ARMY.domeTraceA); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = P[T.path[i]], q = P[T.path[i + 1]];
      if ((D.J[T.path[i + 1]].j === ARMY.domeRings ? true : p.front || q.front) === front) armyPxLine(p.x, p.y, q.x, q.y);
    }
    ctx.fill();
    const u = ((now / ARMY.domePulseMs + T.ph) % 1) * n, si = Math.min(n - 1, Math.floor(u)), f = u - si;
    const p = P[T.path[si]], q = P[T.path[si + 1]], seg = D.J[T.path[si + 1]].j === ARMY.domeRings || p.front || q.front;
    if (seg === front) {
      const x = Math.round(p.x + (q.x - p.x) * f), y = Math.round(p.y + (q.y - p.y) * f);
      ctx.globalAlpha = Math.min(1, al * 2.6); ctx.fillStyle = col; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      ctx.globalAlpha = Math.min(1, al * 3.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
    }
  });
  ctx.fillStyle = '#ffffff';
  P.forEach((p, i) => {
    if (p.front !== front || D.J[i].j === 0) return;
    ctx.globalAlpha = Math.min(1, al + 0.2 + 0.12 * Math.sin(now / 320 + i * 1.7));
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  });
  ctx.restore();
}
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
  // a volley: every foe inside (the nearest first, at most ARMY.maxFoes) takes beams from the dome's apex and joints, one after
  // another, spread over at most 90% of the gap so the volleys never pile up as they quicken (2026-12-09)
  if (now >= A.next) {
    const r = armyRampOf(A, now), gap = armyGapOf(r), k = armyDmgK(r);
    A.next = now + gap;
    // (2026-12-09, the user, after trying 3 beams +1 a second: "that was a bad idea i can see it causing problems lets make it shoot 5
    // beams from random directions": every foe takes ARMY.beams (5) at the same moment, each from a random joint of the dome; the
    // damage still follows the ramp above and counts the base beams, L0)
    const L0 = A.big ? ARMY.lancesBig : ARMY.lances, L = ARMY.beams, D = A.dome, RN = ARMY.domeRings;
    const angD = (p, q) => { const d = Math.abs(p - q) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
    // (2026-12-10, the user: "one man army shoot 1 beam at a time": one beam a foe each volley, from a random spot on the dome,
    // and the foes' beams one after another across 90% of the gap, at most ARMY.beamSpread ms apart, so they never fire together)
    const bGap = 0, nF = Math.max(1, Math.min(ARMY.maxFoes, enemiesOf(world, a).filter(o => armyIn(A, o)).length)), fGap = Math.min(ARMY.beamSpread, gap * 0.9 / nF);
    const foes = enemiesOf(world, a).filter(o => armyIn(A, o)).sort((p, q) => dist(p, A) - dist(q, A)).slice(0, ARMY.maxFoes);
    foes.forEach((f, fi) => {
      let last = 0;
      // beams from every direction (2026-12-09, the user: "same magic circle is flowing through the dome and beams can be seen from inside dome because the beams are firing from every direction inside that dome"): each from a
      // joint spread evenly round the dome (with a random turn per foe), on a different ring each time (low side joints, the
      // upper rings, now and then the apex), so they cross inside the dome
      const turn = Math.random() * Math.PI * 2, ring0 = Math.floor(Math.random() * RN);
      for (let b = 0; b < L; b++) {
        const th = turn + Math.random() * Math.PI * 2, rj = 1 + Math.floor(Math.random() * RN);
        const ji = rj >= RN ? D.apex : D.rings[rj].reduce((m, q) => angD(D.J[q].th, th) < angD(D.J[m].th, th) ? q : m, D.rings[rj][0]);
        const at = now + b * bGap + fi * fGap, back = ji !== D.apex && Math.sin(D.J[ji].th) <= 0;
        last = at; A.beams.push({ ji, f, at, back, col: A.cols[b % A.cols.length] });
      }
      A.hits.push({ f, at: last + 30, n: L0, k });
    });
  }
  A.hits = A.hits.filter(H => {
    if (now < H.at) return true;
    if (H.f && !H.f.dead) armyHit(world, a, H.f, H.n, H.k);
    return false;
  });
  A.beams = A.beams.filter(l => now < l.at + ARMY.beamMs + ARMY.beamRing);
  // the last card's buff, set every frame from the fight clock; a small word each time it grows a step
  if (A.buff && now - A.t0 > ARMY.open) {
    const el = (cardSpell(A.buff) || {}).el, v = armyBuff(a), atk = ARMY_ATK_EL.has(el); a.armyAtk = atk ? v : 0; a.armyDef = atk ? 0 : v;
    const step = Math.round(v * 100);
    if (step !== A.step) { A.step = step; const p = armyCardPos(A, A.cards[2], now); floatText(world, p.x, p.y - 26, `+${step}% ${atk ? 'ATK' : 'DEF'}`, atk ? '#ffb070' : '#9fe0ff', 7); }
  }
}
// one blow a volley: the base beams' share each, from the cards' spells, in the first card's element; k is the ramp's damage
// scale (armyDmgK: damage per second rises to at most 2.5x as the volleys quicken, 2026-12-09)
function armyHit(world, a, foe, n, k) {
  const A = a.army || {}, cards = A.cards || [], pw = cards.length ? cards.reduce((s, c) => s + ((c.sp && c.sp.power) || 10), 0) / cards.length : 10;
  const el = (cards[0] && cards[0].sp && cards[0].sp.el) || layerPal(a).dmg;
  dealDamage(world, a, foe, { base: pw * (1 + (a.atk || 10) / 40) * ARMY.lanceK * n * (k || 1), el, spell: true, status: true, pop: 120, push: 12, capMax: LAYER.capChain });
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
    // the back half of the dome, behind everyone (2026-12-09, the user: "one man army has a dome beams fire rate increases time goes on")
    armyDrawDome(A, now, fade, false);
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
  // the beams from the back of the dome, then the front half of the dome over them, then the beams from the front, so the
  // beams read as inside the dome (2026-12-09)
  armyDrawBeams(A, now, fade, true);
  armyDrawDome(A, now, fade, true);
  armyDrawBeams(A, now, fade, false);
  // the near cards, in front
  for (const c of A.cards) { const P = armyCardPos(A, c, now); if (P.front) armyDrawCard(A, c, P, now, fade); }
}
// the beams (2026-12-09, they replace the lances): from a dome joint straight down onto the foe, a crisp white core (2 px at
// first, then 1) with a 1 px edge in a card's colour each side, a small plus of light where it starts and a small pixel ring
// where it lands; ARMY.beamMs each. No shake, no flash over the screen
function armyDrawBeams(A, now, fade, back) {
  if (!A.beams || !A.beams.length || !A.dome) return;
  const P = armyDomePts(A, armyDomeS(A, now, 1));
  ctx.save();
  for (const b of A.beams) {
    const u = now - b.at; if (u < 0 || !b.f || !!b.back !== back) continue;
    const S = P[b.ji], x0 = Math.round(S.x), y0 = Math.round(S.y), x1 = Math.round(b.f.x), y1 = Math.round(b.f.y - 2);
    if (u < ARMY.beamMs) {
      const al = Math.min(1, (ARMY.beamMs - u) / 40) * fade, wide = u < 50, vert = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
      const ox = vert ? 1 : 0, oy = vert ? 0 : 1, cw = wide ? 2 : 1;
      ctx.globalAlpha = 0.85 * al; ctx.fillStyle = b.col; ctx.beginPath();
      armyPxLine(x0, y0, x1, y1, -ox, -oy); armyPxLine(x0, y0, x1, y1, ox * cw, oy * cw); ctx.fill();
      ctx.globalAlpha = al; ctx.fillStyle = '#ffffff'; ctx.beginPath();
      armyPxLine(x0, y0, x1, y1, 0, 0); if (wide) armyPxLine(x0, y0, x1, y1, ox, oy); ctx.fill();
      if (u < ARMY.beamFlash) {
        const q = 1 - u / ARMY.beamFlash; ctx.globalAlpha = q * fade; ctx.fillStyle = '#ffffff';
        ctx.fillRect(x0 - 1, y0, 3, 1); ctx.fillRect(x0, y0 - 1, 1, 3);
        ctx.globalAlpha = 0.7 * q * fade; ctx.fillStyle = b.col;
        ctx.fillRect(x0 - 2, y0, 1, 1); ctx.fillRect(x0 + 2, y0, 1, 1); ctx.fillRect(x0, y0 - 2, 1, 1); ctx.fillRect(x0, y0 + 2, 1, 1);
      }
    }
    const rt = ARMY.beamMs + ARMY.beamRing;
    if (u < rt) {
      const q = u / rt, rx = 2 + 6 * q, ry = 1 + 3 * q;
      ctx.globalAlpha = (1 - q) * 0.9 * fade; ctx.fillStyle = b.col; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2; ctx.rect(Math.round(x1 + Math.cos(an) * rx), Math.round(b.f.y + Math.sin(an) * ry), 1, 1); }
      ctx.fill();
    }
  }
  ctx.restore();
}
{
  const dj = drawJourney;
  drawJourney = (world, now, ...r) => {
    const out = dj(world, now, ...r);
    try { for (const a of world.actors) if (a.kind === 'player' && (a.army || a.armyGone)) armyDrawGround(a, now); } catch (e) { console.warn('one man army', e); }
    return out;
  };
}
