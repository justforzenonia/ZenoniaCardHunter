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
