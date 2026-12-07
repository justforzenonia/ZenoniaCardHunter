'use strict';
// INVASIONS, MORE II (2026-12-07). The user picked 1, 2, 3, 5, 9, 11 and 15 off the second list ("but its an Ominus echo, make sure
// all mode is able to be seen in all devices", then "make 2 a glitching looking door", then BUILD IT). Unanswered, so defaults:
// an echo comes for 1 champion in 4, a Blood Moon is 1 night in 6, town guards are heroes of the game's own Paladin class, the
// titles are Gatekeeper and Worldwalker (Worldbreaker is already a milestone title), a Fallen Lord is 1 champion in 12 and leaves
// a piece of gear for sure.
//   1 LIVE COUNT     the INVADE screen and the pact page: "3 worlds open · 2 hunters crossing now" (serve.py /net/invcount; real
//                    players only, never echoes or champions)
//   2 ECHOES         an ominous echo of a real shared hero (serve.py /invboard/echo: name, level, class and look) comes in place
//                    of a champion: grey and washed out, flickering, through a GLITCHING door (strips slip sideways, red and
//                    blue edges jitter, the doors skip between shut and open, soft static), on a cracked name card. Beaten, it
//                    breaks up into the same glitch. Counted as a champion (never on DEFENDERS).
//   3 BLOOD MOON     about 1 night in 6 (by the day's number): a red line under the clock, a light red tint over the night,
//                    champions twice as likely, hosts rest half as long after a hunt, and invasion seals doubled
//   5 DEFENCES       co-op friends in your world can hit the invader and the invader can't hurt them; in a town the host can
//                    ring the TOWN BELL (H or the button) once a hunt: two Town Guards chase the invader for 20 s
//   9 WARNING        3 s before a living invader's gate rises: a soft bell, the screen's edges dim, "Something stirs nearby…",
//                    and an open menu closes (champions already have their omen)
//   11 TITLES        while shared and in a top 10: Gatekeeper (DEFENDERS) / Worldwalker (INVADERS), gold at #1; lost when you
//                    drop out (pr.pact.boardPlace, asked every 10 minutes)
//   15 FALLEN LORDS  1 champion in 12: stronger, bigger, a gold-on-black card, a slow sweeping strike it shows you first (a gold
//                    arc on the ground for 1 s: step out of it or dash), a sure piece of gear and 5 more seals
const INVM2 = { echoOdds: 0.25, lordOdds: 1 / 12, moonOdds: 1 / 6, warn: 3000, bellFor: 20000, countEvery: 4000, placeEvery: 600000,
  lord: { hp: 1.3, atk: 1.15, scale: 1.15, every: 8000, wind: 1000, reach: 80, arc: 1.0, hit: 1.8, seals: 5 } };
const invmRnd = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- 1 the live count
function invmCount(game) {
  if (!game || !invServer()) return null;
  const C = game.invCount, now = performance.now();
  if ((!C || now - C.at > INVM2.countEvery) && !game.invCountBusy) {
    game.invCountBusy = true;
    fetch(srvUrl('net/invcount')).then(r => r.json()).then(j => { if (j && j.open != null) game.invCount = { open: j.open, crossing: j.crossing || 0, at: performance.now() }; })
      .catch(() => {}).finally(() => { game.invCountBusy = false; if (game.invCount) game.invCount.at = performance.now(); else game.invCount = { at: performance.now() }; });
  }
  return C && C.open != null ? C : null;
}
const invmCountLine = C => `${C.open} world${C.open === 1 ? '' : 's'} open  ·  ${C.crossing} hunter${C.crossing === 1 ? '' : 's'} crossing now`;
{
  const dr = drawInvFind;
  drawInvFind = (game, m, now) => {
    const r = dr(game, m, now);
    try { if (!m.rec) { const C = invmCount(game); if (C) text(invmCountLine(C), VW / 2, 80, '#ffb8a8', 7.5); } } catch (e) {}
    return r;
  };
  const dp = drawInvPact;
  drawInvPact = (game, m, now) => {
    const r = dp(game, m, now);
    // (in the pact page's empty line between its words and the goal; it fades in with the panel, never over the gate's opening)
    try { if (!m.rec && typeof INVP === 'object' && INVP.panel) { const C = invmCount(game), P = INVP.panel; const k = Math.max(0, Math.min(1, ((m.t || 0) - INVP.panelIn) / 600)); if (C && k > 0) { ctx.save(); ctx.globalAlpha = k; text(invmCountLine(C), P.x + P.w / 2, P.y + 69, '#ffb8a8', 7.5); ctx.restore(); } } } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 3 the Blood Moon
function invmMoon(game) {
  const pr = game && game.profile; if (!pr || !game.inv || (pr.lv || 1) < INV.minLv) return false;
  return nightK(pr) > 0.3 && invmRnd((pr.day || 0) + 0.37) < INVM2.moonOdds;
}
// (the line under the clock: daynight.js drawClock asks for it)
function invmMoonLine(game) { return invmMoon(game) ? '☾ Blood Moon  ·  invaders stir  ·  seals ×2' : ''; }
{
  const base = invChampFrame;
  invChampFrame = (game, dt) => {
    // (the toast once as it rises; while it's up a champion is twice as likely)
    try {
      const on = invmMoon(game);
      if (on && !game.invMoonSaid && !invLive(game)) { game.invMoonSaid = true; game.toast('A Blood Moon rises.', '#ff6a5a'); invSound('seal'); }
      if (!on) game.invMoonSaid = false;
      if (on) { const c = INV.champ.chance; INV.champ.chance = Math.min(1, c * 2); try { return base(game, dt); } finally { INV.champ.chance = c; } }
    } catch (e) {}
    return base(game, dt);
  };
}
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME;
    try {
      if (G && G.world === w && invmMoon(G)) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(110,6,14,${(0.1 * nightK(G.profile)).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
      }
      // (9: the warning's dimmed edges, the host's screen only)
      const D = G && G.world === w && invLive(G), W9 = D && !D.champ && D.warnT > 0 && D.warnT < INVM2.warn && G.net && G.net.role === 'host';
      if (W9) {
        const k = Math.sin(Math.PI * D.warnT / INVM2.warn) * 0.7, W = cv.width, H = cv.height, g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.6);
        g.addColorStop(0, 'rgba(8,2,6,0)'); g.addColorStop(1, `rgba(8,2,6,${k.toFixed(3)})`);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
    } catch (e) {}
    return r;
  };
}
// seals doubled, and (15) a Fallen Lord's spoils; each said on the spoils panel's last line
{
  const base = invPay;
  invPay = (game, pr, survived, champ) => {
    const D = invLive(game), lord = !!(D && D.lord && survived), moon = invmMoon(game);
    if (lord) game.invGearRoll = 0;
    const r = base(game, pr, survived, champ);
    try {
      const S = game.invSpoils, P = invPr(pr); if (!S) return r;
      const notes = [];
      if (lord) { P.seals = (P.seals || 0) + INVM2.lord.seals; S.seals += INVM2.lord.seals; P.lords = (P.lords || 0) + 1; notes.push(`Fallen Lord +${INVM2.lord.seals} seals`); }
      if (moon) { P.seals = (P.seals || 0) + S.seals; S.seals *= 2; notes.push("Blood Moon seals ×2"); }
      if (notes.length) S.note = notes.join('  ·  ');
    } catch (e) { console.warn('invmore2 pay', e); }
    return r;
  };
}
{
  const base = invEnd;
  invEnd = (game, winner, why) => {
    const D = invLive(game), r = base(game, winner, why);
    try {
      if (D && invmMoon(game) && game.inv && game.inv.coolUntil) game.inv.coolUntil = performance.now() + INV.cool / 2;
      // (the records tell a Lord and an echo apart: invLog has just written the newest line)
      const L = D && D.champ && winner === 'h' && game.profile.pact && game.profile.pact.log;
      if (L && L[0]) { if (D.lord) L[0].lord = true; if (D.echo) L[0].echo = true; }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 2 the echoes and 15 the Fallen Lords (both come as champions)
// (an echo is asked for as the omen begins: its 5 s give the server time to answer; with no answer it's a champion as before)
{
  const base = invOmenStart;
  invOmenStart = game => {
    const r = base(game);
    try {
      game.invEchoNext = null;
      if (invServer() && Math.random() < INVM2.echoOdds) {
        fetch(srvUrl('invboard/echo?lv=' + (game.profile.lv || 1) + '&rid=' + encodeURIComponent(invRid()))).then(x => x.ok ? x.json() : null).then(E => {
          const n = E && Number(E.cls);
          if (E && E.name && CLASS_PICKS().includes(n)) game.invEchoNext = { name: String(E.name).slice(0, 24), lv: E.lv || 1, cls: n, look: E.look && typeof E.look === 'object' ? E.look : {} };
        }).catch(() => {});
      }
    } catch (e) {}
    return r;
  };
}
{
  const base = invChampProfile;
  invChampProfile = pr => {
    const G = window.GAME, Q = G && G.invmPending, E = Q && Q.echo;
    if (!E) { const r = base(pr); if (Q && Q.lord) r.name = 'Lord ' + r.name; return r; }
    // (the champion's own build, with the shared hero's class, look and name)
    const deck = new Set(pr.deck || []), tiers = (pr.cards || []).filter(c => deck.has(c.uid)).map(c => c.tier || 0);
    const tier = clamp(tiers.length ? Math.max(...tiers) : Math.floor((pr.lv || 1) / 10), 0, 9);
    const P = randomProfile(E.cls, tier); P.lv = clamp(pr.lv || 1, 1, MAX_LV);
    const total = (P.lv - 1) * POINTS_PER_LV; P.attr = {}; let left = total;
    ATTRS.forEach((A, i) => { const n = i === ATTRS.length - 1 ? left : Math.floor(total / ATTRS.length); P.attr[A.id] = n; left -= n; });
    P.look = Object.assign({}, P.look, E.look, { name: E.name });
    return { P, name: `Echo of ${E.name}` };
  };
}
{
  const nb = invNews;
  invNews = (game, s) => {
    const Q = game && game.invmPending;
    if (Q && typeof s === 'string' && s.startsWith('The God of War sends a Fallen Champion')) {
      if (Q.echo) s = `Something answers from another world… an echo of ${Q.echo.name} (Lv ${Q.echo.lv})`;
      else if (Q.lord) s = s.replace('a Fallen Champion', 'a FALLEN LORD');
    }
    return nb(game, s);
  };
}
{
  const base = invChampStart;
  invChampStart = game => {
    const E = game.invEchoNext; game.invEchoNext = null;
    game.invmPending = E ? { echo: E } : Math.random() < INVM2.lordOdds ? { lord: true } : null;
    const Q = game.invmPending; let ok;
    try { ok = base(game); } finally { game.invmPending = null; }
    try {
      const D = ok && game.invChamp, a = D && invFoeActor(game, D);
      if (a && Q && Q.echo) { D.echo = true; D.echoOf = Q.echo.name; D.echoLv = Q.echo.lv; a.invEcho = true; }
      if (a && Q && Q.lord) {
        const L = INVM2.lord; D.lord = true; a.invLord = true;
        a.maxHp = a.hp = Math.max(1, Math.round(a.maxHp * L.hp)); a.atk = Math.max(1, Math.round(a.atk * L.atk)); a.scale = (a.scale || 1) * L.scale;
        D.skill = Math.min(2, (D.skill || 1) + 0.1); D.pow = Math.round(a.maxHp / Math.max(1, game.world.player.maxHp) * 100) / 100;
      }
    } catch (e) { console.warn('echo or lord', e); }
    return ok;
  };
}
// the echo's look: grey, washed out, cold-edged; red and blue copies for the glitch
const INVM_ECHO_F = 'grayscale(0.85) brightness(0.55) contrast(1.35) drop-shadow(0 0 1px #4a6aff)';
const INVM_TINT = { r: 'grayscale(1) sepia(1) hue-rotate(-50deg) saturate(6) brightness(0.8)', b: 'grayscale(1) sepia(1) hue-rotate(175deg) saturate(6) brightness(0.8)' };
{
  const af = actorFilter;
  actorFilter = a => a && a._gTint ? INVM_TINT[a._gTint] : a && a.invEcho ? INVM_ECHO_F : af(a);
}
// (a glitch moment: about a third of each 90 ms beat, more as it breaks apart at the end)
const invmGlitchOn = (now, seed, rate) => invmRnd(Math.floor(now / 90) + seed * 0.123) < rate;
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    if (!a || !a.invEcho) return base(a, now, opts);
    const G = window.GAME, D = G && invLive(G), over = D && D.phase === 'over', rate = over ? 0.8 : 0.3;
    if (!invmGlitchOn(now, (a.invChampId || 1) % 997, rate)) return base(a, now, opts);
    const W = G && G.world, L = W && W.lateDraw, n = L ? L.length : 0, sh = (invmRnd(now * 0.01 + 3) < 0.5 ? -1 : 1) * (1 + Math.floor(invmRnd(now * 0.01 + 7) * 3));
    for (const [t, dx] of [['r', -sh], ['b', sh]]) {
      ctx.save(); ctx.globalAlpha *= 0.4; ctx.translate(dx, 0); a._gTint = t;
      try { base(a, now, opts); } catch (e) {} finally { a._gTint = null; ctx.restore(); }
      if (L && W.lateDraw === L) L.length = n;
    }
    ctx.save(); ctx.translate(invmRnd(now * 0.02) < 0.5 ? sh : 0, 0);
    try { return base(a, now, opts); } finally { ctx.restore(); }
  };
}
// the glitching door: the same Gate of the Gods with its light gone grey, strips slipping, red and blue edges, skipping open and shut
{
  const bc = invgClock;
  invgClock = D => {
    const t = bc(D);
    if (t == null || !D || !D.echo || D.phase !== 'fall') return t;
    const T = INVG.tl;
    if (t >= T.chain[0] && t < T.open[1] + 200 && invmGlitchOn(performance.now(), 5, 0.3)) return Math.max(0, t - 700);
    return t;
  };
  const back = invgDrawBack;
  invgDrawBack = (D, now) => {
    if (!D || !D.echo) return back(D, now);
    ctx.save(); ctx.filter = 'grayscale(1) brightness(0.7) contrast(1.25)';
    try { return back(D, now); } finally { ctx.restore(); }
  };
  const front = invgDrawFront;
  invgDrawFront = (D, a, now) => {
    if (!D || !D.echo) return front(D, a, now);
    ctx.save(); ctx.filter = 'grayscale(1) brightness(0.7) contrast(1.25)';
    try { front(D, a, now); } finally { ctx.restore(); }
    try { invmGlitchDoor(D, now); } catch (e) {}
  };
}
function invmGlitchDoor(D, now) {
  const t = invgClock(D); if (t == null) return;
  const st = invgState(t); if (st.rise <= 0.02) return;
  const on = invmGlitchOn(now, 9, 0.35); if (!on) return;
  const M = ctx.getTransform(), { bx, by } = invgDoorAt(D), x0 = M.a * bx + M.e, y0 = M.d * by + M.f, w = INVG_DW * M.a, h = (INVG_DH + INVG.foot) * M.d;
  const cx0 = Math.max(0, Math.floor(x0)), cw = Math.min(cv.width, Math.ceil(x0 + w)) - cx0; if (cw <= 2) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none';
  const b = Math.floor(now / 90);
  for (let i = 0; i < 3; i++) {
    const yy = Math.floor(y0 + invmRnd(b + i * 3.1) * h), hh = Math.max(1, Math.round((2 + invmRnd(b + i * 5.7) * 5) * M.d)), sh = Math.round((invmRnd(b + i * 7.3) < 0.5 ? -1 : 1) * (2 + invmRnd(b + i * 9.9) * 5) * M.a);
    if (yy < 0 || yy + hh > cv.height) continue;
    ctx.drawImage(cv, cx0, yy, cw, hh, cx0 + sh, yy, cw, hh);
  }
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ff2a3a'; ctx.fillRect(Math.round(x0 - 2 * M.a), Math.round(y0), Math.max(1, Math.round(M.a)), Math.round(h));
  ctx.fillStyle = '#3a6aff'; ctx.fillRect(Math.round(x0 + w + M.a), Math.round(y0), Math.max(1, Math.round(M.a)), Math.round(h));
  ctx.restore();
  if (now - (D._staticAt || 0) > 300) { D._staticAt = now; invmStatic(); }
}
// soft static: a few short ticks of noise, quiet, through the effects bus
function invmStatic() {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, len = Math.floor(ac.sampleRate * 0.06), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (i % 400 < 160 ? 1 : 0.15);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
    g.gain.value = 0.025; s.buffer = buf; s.connect(f); f.connect(g); g.connect(A.fx); s.start();
  } catch (e) {}
}
// the cards: the echo's cracked and cold, the Lord's gold on black
{
  const base = invgCard;
  invgCard = (game, D, k) => {
    if (!D || !(D.echo || D.lord)) return base(game, D, k);
    const bw = Math.min(VW * 0.62, 300), bh = 40, y0 = Math.round(VH * 0.27), x0 = Math.round(-bw + (VW / 2 - bw / 2 + bw) * k), now = performance.now();
    ctx.save();
    ctx.fillStyle = D.echo ? 'rgba(8,8,16,0.93)' : 'rgba(6,4,2,0.95)'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + bw, y0); ctx.lineTo(x0 + bw - 14, y0 + bh); ctx.lineTo(x0, y0 + bh); ctx.fill();
    if (D.echo) {
      ctx.fillStyle = '#3a4a9a'; ctx.fillRect(x0, y0 - 2, bw - 1, 2); ctx.fillStyle = '#8a1a26'; ctx.fillRect(x0 + 2, y0 + bh, bw - 17, 2);
      text("AN ECHO  ·  torn from a real hunter's world", x0 + 12, y0 + 10, '#a8b4e0', 8, 'left');
      const nm = `ECHO OF ${(D.echoOf || '').toUpperCase()}`, g = invmGlitchOn(now, 2, 0.35) ? 2 : 1;
      ctx.globalAlpha = 0.55; text(nm, x0 + 12 - g, y0 + 27, '#ff3a4a', 15, 'left'); text(nm, x0 + 12 + g, y0 + 27, '#4a7aff', 15, 'left'); ctx.globalAlpha = 1;
      text(nm, x0 + 12, y0 + 27, '#eef0ff', 15, 'left');
      // (the crack across it: a jagged dark line)
      ctx.fillStyle = '#05050a'; let cy = y0 + 6;
      for (let x = x0 + bw * 0.55; x < x0 + bw * 0.55 + 46; x += 2) { cy += invmRnd(x) < 0.5 ? 2 : -1; cy = Math.max(y0 + 2, Math.min(y0 + bh - 3, cy)); ctx.fillRect(Math.round(x), Math.round(cy), 2, 1); }
    } else {
      ctx.fillStyle = '#c8a040'; ctx.fillRect(x0, y0 - 2, bw - 1, 2); ctx.fillRect(x0, y0 + bh, bw - 15, 2);
      text('FALLEN LORD  ·  sent by the God of War', x0 + 12, y0 + 10, '#ffd76a', 8, 'left');
      goldText(D.name || '', x0 + 12 + goldTextW(D.name || '', 15) / 2, y0 + 27, 15, { glow: 'rgba(255,200,80,0.5)' });
    }
    ctx.restore();
  };
}
// (on a Blood Moon its line under the clock pushes the news down a row: every name card moves down with it, so they never overlap)
{
  const base = invgCard;
  invgCard = (game, D, k) => {
    if (!invmMoonLine(game)) return base(game, D, k);
    ctx.save(); ctx.translate(0, 14);
    try { return base(game, D, k); } finally { ctx.restore(); }
  };
}
// the Lord's sweep: every 8 s close by, it stops and a gold arc spreads on the ground for 1 s, then cuts through it
{
  const base = invCpuInput;
  invCpuInput = (w, a, dt) => {
    if (a && a.invGuard) return invmGuardInput(w, a, dt);
    const inp = base(w, a, dt);
    if (!a || !a.invLord) return inp;
    const G = window.GAME, D = G && G.invChamp, p = w.player, L = INVM2.lord;
    if (!D || D.phase !== 'fight' || a.invDone || !p || p.dead) { a.lordWind = 0; return inp; }
    const d = Math.hypot(p.x - a.x, p.y - a.y);
    if (a.lordWind > 0) {
      a.lordWind -= dt;
      if (a.lordWind <= 0) {
        a.lordWind = 0; a.lordT = 0;
        const ang = Math.atan2(p.y - a.y, p.x - a.x), diff = Math.abs(Math.atan2(Math.sin(ang - a.lordDir), Math.cos(ang - a.lordDir)));
        if (d < L.reach && diff < L.arc && p.state !== 'dashing') dealDamage(w, a, p, { base: Math.max(1, Math.round(a.atk * L.hit)) });
        (w.rings = w.rings || []).push({ x: a.x + Math.cos(a.lordDir) * 34, y: a.y + Math.sin(a.lordDir) * 22, r: 26, t: 0, col: '#ffd76a' });
        w.shake = Math.max(w.shake || 0, 2);
        invSound('land');
      }
      return { mx: 0, my: 0, atk: false, spell: [false, false, false], fusion: false, dash: false };
    }
    a.lordT = (a.lordT || 0) + dt;
    if (a.lordT > L.every && d < L.reach + 30) { a.lordWind = L.wind; a.lordDir = Math.atan2(p.y - a.y, p.x - a.x); return { mx: 0, my: 0, atk: false, spell: [false, false, false], fusion: false, dash: false }; }
    return inp;
  };
}
function invmDrawLord(a, now) {
  // (an ember ring at its feet, gold, always)
  for (let t = 0; t < Math.PI * 2; t += 0.2) {
    if (invmRnd(t * 10 + Math.floor(now / 200)) < 0.35) continue;
    ctx.fillStyle = Math.sin(t * 3 + now / 300) > 0 ? '#ffd76a' : '#c86a1a';
    ctx.fillRect(Math.round(a.x + Math.cos(t) * 20), Math.round(a.y + Math.sin(t) * 7), 1, 1);
  }
  if (!(a.lordWind > 0)) return;
  // (the sweep it's about to make: dots spreading over the arc as the second runs out)
  const L = INVM2.lord, k = 1 - a.lordWind / L.wind;
  for (let r = 16; r <= 16 + (L.reach - 16) * k; r += 6) for (let t = -L.arc; t <= L.arc; t += 0.12) {
    const ang = a.lordDir + t; ctx.fillStyle = (r / 6 + t * 5) % 2 < 1 ? '#ffd76a' : '#b0301a';
    ctx.fillRect(Math.round(a.x + Math.cos(ang) * r), Math.round(a.y + Math.sin(ang) * r * 0.6), 1, 1);
  }
  // (the edge of its reach, a 2 px gold rim from the start, so it can be read on a phone too)
  ctx.fillStyle = '#ffd76a';
  for (let t = -L.arc; t <= L.arc; t += 0.05) {
    const ang = a.lordDir + t;
    ctx.fillRect(Math.round(a.x + Math.cos(ang) * L.reach) - 1, Math.round(a.y + Math.sin(ang) * L.reach * 0.6) - 1, 2, 2);
  }
}
// (at night the veil dims the ground: the Lord's ring and its warning are drawn again over it, as the escape gate is in invmore.js)
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME;
    try {
      const D = G && G.world === w && invLive(G), a = D && D.lord && D.phase === 'fight' && invFoeActor(G, D), nk = a && !a.invDone ? nightK(G.profile) : 0;
      if (nk > 0.01) {
        const Z = w.zoom || ZOOM;
        ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); ctx.globalAlpha = Math.min(1, nk * 1.1);
        try { invmDrawLord(a, now); } finally { ctx.restore(); }
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 5 the host's defences
// (co-op friends and the guards are on the host's side: the invader's blows can't hurt them)
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    try {
      const A = att && (att.owner || att);
      if (A && A.invader && def && (def.invGuard || (def.netGid && !def.invader))) { const G = window.GAME; if (G && invLive(G)) return false; }
    } catch (e) {}
    return dd(world, att, def, opts);
  };
}
const INVM_BELL = () => ({ x: Math.round(VW / 2 - 110 - 6 - 96), y: VH - 101, w: 96, h: 18 });
function invmBellOk(game) {
  const D = invLive(game), w = game.world, p = w && w.player;
  if (!D || D.phase !== 'fight' || D.bell || !p || p.dead || game.menu || game.scene !== 'world') return false;
  if (!D.champ && !(game.net && game.net.role === 'host')) return false;
  return w.overworld && !w.interior && typeof inTown === 'function' && inTown(p.x);
}
function invmBellTick(game, dt) {
  const D = invLive(game);
  if (D && invmBellOk(game)) {
    const B = INVM_BELL();
    if (hit('KeyH') || clicked(B.x, B.y, B.w, B.h)) { consume('KeyH'); mouse.click = false; invmRingBell(game, D); }
  }
  // (the guards leave when the hunt is over or their 20 s are up: they fade and go)
  const w = game.world; if (!w || !w.actors) return;
  for (const g of w.actors) if (g.invGuard) {
    const done = !D || D.phase !== 'fight' || performance.now() > g.guardUntil;
    if (done) { g.alpha = Math.max(0, (g.alpha ?? 1) - dt / 800); if (g.alpha <= 0) g.remove = true; }
  }
}
function invmRingBell(game, D) {
  const w = game.world, p = w.player; D.bell = true;
  const R = REGIONS[regionIndexAt(p.x)], Z = R && ZONES[Math.max(0, R.zone)], tier = clamp(Z ? Z.ranks[1] : Math.floor((game.profile.lv || 1) / 10), 0, 9);
  for (const s of [-1, 1]) {
    try {
      const q = findOpen(w, p.x + s * 34, p.y + 8), P = randomProfile(1, tier); P.look = Object.assign({}, P.look, { name: 'Town Guard' }); P.lv = game.profile.lv || 1;
      const g = makePlayerActor(P, p.team, q.x, q.y);
      Object.assign(g, { invGuard: true, invCpu: true, label: 'Town Guard', guardUntil: performance.now() + INVM2.bellFor, invuln: 1e9, alpha: 0.2 });
      // (they chase and harry: a third of the host's own strength, so the hunt stays the host's)
      g.atk = Math.max(1, Math.round((p.atk || 10) * 0.33));
      w.actors.push(g);
    } catch (e) { console.warn('town guard', e); }
  }
  invmBellSound();
  invNews(game, 'The town bell rings: the guards are coming!');
}
function invmGuardInput(w, g, dt) {
  g.alpha = Math.min(1, (g.alpha ?? 1) + dt / 500);
  const G = window.GAME, D = G && invLive(G), f = D && D.phase === 'fight' ? invFoeActor(G, D) : null;
  if (!f || f.dead || performance.now() > g.guardUntil) return NO_INPUT;
  const dx = f.x - g.x, dy = f.y - g.y, d = Math.hypot(dx, dy) || 1;
  return { mx: d > 20 ? dx / d : 0, my: d > 20 ? dy / d : 0, atk: d < 28, spell: [false, false, false], fusion: false, dash: false };
}
function invmBellSound() {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime;
    for (const [f, at] of [[660, 0], [880, 0.02], [660, 0.9], [880, 0.92]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(0.05, t0 + at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 1.4);
      o.connect(g); g.connect(A.fx); o.start(t0 + at); o.stop(t0 + at + 1.5);
    }
  } catch (e) {}
}
function invmBellDraw(game, now) {
  if (!invmBellOk(game)) return;
  const B = INVM_BELL(), hot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  const touch = typeof TOUCH === 'object' && TOUCH.on;
  ctx.fillStyle = hot ? '#5a3a0a' : 'rgba(30,18,4,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = Math.sin(now / 400) > 0 ? '#ffd76a' : '#b8902a'; ctx.lineWidth = 0.9; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text(touch ? 'RING THE BELL' : 'RING THE BELL (H)', B.x + B.w / 2, B.y + 9, '#ffe9a8', 7.5);
}

// ---------------------------------------------------------------- 9 the quiet warning (a living invader's gate, the host)
{
  const base = invTick;
  invTick = (game, w, dt, D) => {
    const f0 = D && D.fallT, living = D && !D.champ && D.phase === 'fall' && game.net && game.net.role === 'host';
    const r = base(game, w, dt, D);
    try {
      if (living && D.phase === 'fall' && D.fallT > f0 && (D.warnT || 0) < INVM2.warn) {
        if (!D.warnT) {
          if (game.menu && game.closeMenu) game.closeMenu();
          invmBellSound();
          game.toast('Something stirs nearby…', '#d8b8c8');
        }
        D.warnT = (D.warnT || 0) + dt; D.fallT = f0;
        const a = invFoeActor(game, D); if (a) { a.z = INV.fallZ; a.invArrive = INV.fall; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; }
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- after a cross back (2026-12-07, the user: "after 1 cross back
// same players dont macth for another 2min"): the host tells the server each living hunt's end; when that hunt came through
// CROSS BACK the server keeps the two apart for 2 minutes (tools/serve.py /net/invpair)
{
  const base = invEnd;
  invEnd = (game, winner, why) => {
    let a = '', b = '';
    try {
      const D = invLive(game), N = game.net, G = D && !D.champ && D.phase !== 'over' && N && N.guests && N.guests[D.b];
      b = (G && G.prof && G.prof.pact && G.prof.pact.cid) || ''; a = b ? invCid(game.profile) : '';
    } catch (e) {}
    const r = base(game, winner, why);
    if (a && b && invServer()) fetch(srvUrl(`net/invpair?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`)).catch(() => {});
    return r;
  };
}

// ---------------------------------------------------------------- 11 the board titles
function invmPlacesTick(game, dt) {
  const pr = game.profile, P = pr && pr.pact; if (!P) return;
  const B = P.boardPlace;
  if (P.share && invServer() && !game.invPlaceBusy && (!B || Date.now() - (B.at || 0) > INVM2.placeEvery)) {
    game.invPlaceBusy = true;
    const q = by => invBoardCall(`invboard/list?by=${by}&rid=${encodeURIComponent(invRid())}`).then(r => r.place || 0).catch(() => null);
    Promise.all([q('def'), q('inv')]).then(([d, i]) => { if (d != null && i != null) P.boardPlace = { def: d, inv: i, at: Date.now() }; else if (P.boardPlace) P.boardPlace.at = Date.now() - INVM2.placeEvery + 60000; })
      .finally(() => { game.invPlaceBusy = false; });
  }
  if (!P.share && B) P.boardPlace = null;
  // (out of the top 10, or no longer shared: the title goes)
  game.invTitleT = (game.invTitleT || 0) + dt; if (game.invTitleT < 2000) return; game.invTitleT = 0;
  if (!pr.titles) return;
  for (const T of INVM_TITLES) if (pr.titles[T.id] && !T.has(pr)) {
    delete pr.titles[T.id];
    if (pr.title === T.id) { pr.title = null; if (game.refreshPlayer) game.refreshPlayer(); }
    game.toast(`You left the top 10: the title ${T.name} is gone for now`, '#c9a8a0');
  }
}
const invmPlace = (pr, k) => { const B = pr && pr.pact && pr.pact.boardPlace; return B && B[k] ? B[k] : 0; };
const INVM_TITLES = [
  { id: 'gatekeeper', name: 'Gatekeeper', tier: 3, how: 'Be in the top 10 of the DEFENDERS board (shared)', has: pr => { const n = invmPlace(pr, 'def'); return n >= 1 && n <= 10; }, ps: ['hide', 'barrier', 'evade', 'last'] },
  { id: 'gatekeeper1', name: 'First Gatekeeper', tier: 4, how: 'Be #1 on the DEFENDERS board (shared)', has: pr => invmPlace(pr, 'def') === 1, ps: ['hide', 'barrier', 'evade', 'last', 'thorns'] },
  { id: 'worldwalker', name: 'Worldwalker', tier: 3, how: 'Be in the top 10 of the INVADERS board (shared)', has: pr => { const n = invmPlace(pr, 'inv'); return n >= 1 && n <= 10; }, ps: ['brutal', 'crit', 'swift', 'vamp'] },
  { id: 'worldwalker1', name: 'First Worldwalker', tier: 4, how: 'Be #1 on the INVADERS board (shared)', has: pr => invmPlace(pr, 'inv') === 1, ps: ['brutal', 'crit', 'swift', 'vamp', 'frenzy'] },
];
for (const T of INVM_TITLES) if (!TITLE_BY[T.id]) {
  const t = { id: T.id, name: T.name, tier: T.tier, how: T.how, prog: pr => [T.has(pr) ? 1 : 0, 1] };
  TITLE_LIST.push(t); TITLE_BY[T.id] = t; TITLE_PASSIVES[T.id] = T.ps;
}
// (after a post the places are asked again soon)
{
  const base = invBoardPost;
  invBoardPost = (game, then) => {
    const r = base(game, then);
    try { const P = invPr(game.profile); if (P.boardPlace) P.boardPlace.at = Date.now() - INVM2.placeEvery + 5000; } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- the hooks: each frame in the world, the drawings
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try { if (G && G.scene === 'world') { invmBellTick(G, dt); invmPlacesTick(G, dt); } } catch (e) { console.warn('invmore2', e); }
    return uw(dt);
  };
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => { const r = base(game, now); try { if (game && game.scene === 'world') invmBellDraw(game, now); } catch (e) {} return r; };
}
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const r = base(game, now);
    try { const D = invLive(game), a = D && D.lord && invFoeActor(game, D); if (a && !a.remove && D.phase === 'fight') invmDrawLord(a, now); } catch (e) {}
    return r;
  };
}
