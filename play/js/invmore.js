'use strict';
// INVASIONS, MORE (2026-12-07, the user picked 1, 2, 4, 10 and 14 off the improvement list, then BUILD IT). Item 1, the line on
// the server (first come, first served both ways), is tools/serve.py /net/invfind and invasion.js invFind / INV_SEEK. Here:
//   2 LEVEL SCALING: in a hunt between two living hunters far apart in level, the higher one's blows land softer and the lower
//     one's harder (a mild edge stays with the higher level). A Fallen Champion mirrors you already, so it is never scaled.
//   4 THE ESCAPE: once the invader has dealt INVM.gateAt of the host's max HP, the Gate of the Gods opens again where they came
//     in. Standing in it INVM.stand ms without being hit, the invader escapes and wins ("disrupt them and leave"). The most
//     damage after 5 minutes still decides it otherwise. An arrow shows both of you the way to it.
//   10 CROSS BACK: whoever invaded your world, the INVADE screen offers CROSS BACK into theirs for INVM.backFor (10 minutes),
//     past the line, while their world is open.
//   14 CHAMPION STYLES: each Fallen Champion is a Brute, a Duelist, a Hexer or a Stalker, on top of mirroring your strength:
//     its own stats, its own way of fighting, and its own shade of the approved ember look.
// (2026-12-07, the user picked "damage or time, whichever first": the gate also opens after lateAt of the hunt when the invader
// has dealt at least lateMin of the host's max HP; never for an invader who has done nothing)
const INVM = { cardFor: 90000, gateAt: 0.25, lateAt: 180000, lateMin: 0.1, stand: 3000, gateR: 18, rise: 1000, backFor: 600000, gap: 4, k: 0.9, pad: 10 };

// ---------------------------------------------------------------- 2 level scaling (host's game: the hunt is played there)
// how much harder (>1) or softer (<1) a blow from `side` lands: the levels' ratio, (low + pad) / (high + pad), to the power k
function invmScale(D, side) {
  if (!D || D.champ) return 1;
  const h = D.hlv || 1, i = D.ilv || 1; if (Math.abs(h - i) < INVM.gap) return 1;
  const r = (Math.min(h, i) + INVM.pad) / (Math.max(h, i) + INVM.pad), higher = side === 'h' ? h > i : i > h;
  return Math.pow(r, higher ? INVM.k : -INVM.k);
}
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    try {
      const G = window.GAME, D = G && invLive(G);
      if (D && !D.champ && D.phase === 'fight' && att && def && opts && opts.base && !(G.net && G.net.role === 'guest')) {
        const W = D.world || G.world, p = W && W.player, a = invFoeActor(G, D), root = x => (x && x.owner) || x, A = root(att), B = root(def);
        const side = A === p && B === a ? 'h' : A === a && B === p ? 'i' : null;
        if (side) { const k = invmScale(D, side); if (k !== 1) opts = Object.assign({}, opts, { base: opts.base * k }); }
      }
    } catch (e) {}
    return dd(world, att, def, opts);
  };
}

// ---------------------------------------------------------------- 4 the escape gate (host decides; the snapshot carries D.gate)
const INVM_GATE = new WeakMap();   // (per hunt: the invader's HP last frame, to tell a hit)
{
  const base = invTick;
  invTick = (game, w, dt, D) => {
    const r = base(game, w, dt, D);
    try {
      if (!D || D.champ || D.phase !== 'fight') return r;
      const W = D.world || w, p = W && W.player, a = invFoeActor(game, D); if (!p || !a) return r;
      // (2) said once, as the hunt begins
      if (!D.scaleSaid) { D.scaleSaid = true; const hi = Math.max(D.hlv || 1, D.ilv || 1), lo = Math.min(D.hlv || 1, D.ilv || 1); if (invmScale(D, 'h') !== 1) invNews(game, `Levels evened for the hunt: Lv ${hi} hits softer, Lv ${lo} hits harder`); }
      if (D.pause) return r;
      const hp = p.maxHp || 1, dealt = D.dmg ? D.dmg.i : 0, late = INV.time - D.t >= INVM.lateAt && dealt >= INVM.lateMin * hp;
      if (!D.gate && D.land && (dealt >= INVM.gateAt * hp || late)) {
        D.gate = { x: D.land.x, y: D.land.y, t: D.t, k: 0 };
        invNews(game, dealt >= INVM.gateAt * hp ? `The gate has opened again: ${D.name} can escape through it!` : `Time grows short: the gate opens for ${D.name} to escape!`);
        invSound('seal');
      }
      const Gt = D.gate; if (!Gt) return r;
      const st = INVM_GATE.get(D) || { hp: a.hp, held: 0 }; INVM_GATE.set(D, st);
      const open = D.t <= Gt.t - INVM.rise, inside = Math.hypot(a.x - Gt.x, a.y - Gt.y) <= INVM.gateR;
      if (a.hp < st.hp || !inside || !open || a.dead) st.held = 0; else st.held += dt;
      st.hp = a.hp; Gt.k = Math.round(Math.min(1, st.held / INVM.stand) * 100) / 100;
      if (st.held >= INVM.stand) invEnd(game, D.b, 'escaped through the gate');
    } catch (e) { console.warn('invmore gate', e); }
    return r;
  };
}
// the gate in the world: the carved door risen and open on the dark, a ring at its foot filling while the invader stands in it
function invmDrawGate(game, D, now) {
  const Gt = D.gate, A = typeof invgArt === 'function' && invgArt(); if (!Gt || !A || D.phase !== 'fight') return;
  const rise = Math.max(0, Math.min(1, (Gt.t - D.t) / INVM.rise)), bx = Math.round(Gt.x - INVG_DW / 2), by = Math.round(Gt.y - INVG.foot - INVG_DH), g = ctx, R = INVG.red;
  g.save(); g.imageSmoothingEnabled = false;
  const dg = A.dg; dg.clearRect(0, 0, INVG_DW, INVG_DH);
  for (const [x, y] of A.hole) {
    const d = Math.hypot((x - INVG_MIDX + 0.5) / 20, (y - 50) / 30), lv = Math.floor((1 - d) * 7 * (0.85 + 0.15 * Math.sin(now / 420)));
    dg.fillStyle = lv > 0 && BY4[y & 3][x & 3] < lv ? (lv > 4 ? '#46060e' : '#22040a') : R.blk; dg.fillRect(x, y, 1, 1);
  }
  dg.drawImage(A.door[9].c, 0, 0);
  const show = Math.round(INVG_DH * rise);
  g.fillStyle = 'rgba(10,4,12,0.32)'; g.fillRect(bx - 2, by + INVG_DH - 3, INVG_DW + 4, 5);
  if (show > 0) g.drawImage(A.dc, 0, 0, INVG_DW, show, bx, by + INVG_DH - show, INVG_DW, show);
  // the ring on the ground before it: dim, then filling red round while the invader holds their place in it
  const k = Gt.k || 0, rx = INVM.gateR, ry = Math.round(INVM.gateR * 0.4);
  for (let t = 0; t < Math.PI * 2; t += 0.12) {
    const lit = t / (Math.PI * 2) < k;
    g.fillStyle = lit ? (Math.sin(now / 120) > 0 ? '#ff8a64' : '#d8302a') : 'rgba(168,28,34,0.55)';
    g.fillRect(Math.round(Gt.x + Math.cos(t - Math.PI / 2) * rx), Math.round(Gt.y + Math.sin(t - Math.PI / 2) * ry), lit ? 2 : 1, 1);
  }
  g.restore();
  // (the invader in the doorway is drawn again over the door)
  const a = invArrivalActor(game, D), W = game.world, L = W && W.lateDraw, n = L ? L.length : 0;
  if (a && !a.remove && !a.dead && Math.hypot(a.x - Gt.x, a.y - Gt.y) < 40) { try { drawActor(a, now); } catch (e) {} if (L && W.lateDraw === L) L.length = n; }
}
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const r = base(game, now);
    try { const D = invLive(game); if (D && D.gate) invmDrawGate(game, D, now); } catch (e) {}
    return r;
  };
}
// (at night the veil dims everything under it: the gate, its ring and the invader in it are drawn again over it, as the arrival is)
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME;
    try {
      const D = G && G.world === w && invLive(G), nk = D && D.gate && D.phase === 'fight' && typeof nightK === 'function' ? nightK(G.profile) : 0;
      if (nk > 0.01) {
        const Z = w.zoom || ZOOM;
        ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); ctx.globalAlpha = Math.min(1, nk * 1.1);
        try { invmDrawGate(G, D, now); } finally { ctx.restore(); }
      }
    } catch (e) {}
    return r;
  };
}
// the way to the gate, at the screen's edge (in the gate's red, apart from the quest arrow's gold)
function invmGateArrow(game, D, now) {
  const w = game.world, p = w && w.player, Gt = D.gate; if (!p || !Gt || D.phase !== 'fight') return;
  if (D.world && w !== D.world) return;
  const me = game.net && game.net.role === 'host' ? 'h' : 'i';
  const z = w.zoom || ZOOM, dx = (Gt.x - p.x) * z, dy = (Gt.y - 20 - p.y) * z, far = Math.abs(dx) >= VW / 2 - 16 || Math.abs(dy) >= VH / 2 - 16;
  const s = `${me === 'i' ? 'Your way out' : 'Their way out'} · ${Math.round(Math.hypot(Gt.x - p.x, Gt.y - p.y) / T)} m${Gt.k > 0 ? ` · ${Math.round(Gt.k * 100)}%` : ''}`;
  resetView(); ctx.save();
  if (far) {
    const k = Math.min((VW / 2 - 26) / Math.max(1, Math.abs(dx)), (VH / 2 - 60) / Math.max(1, Math.abs(dy))), x = VW / 2 + dx * k, y = VH / 2 + dy * k, ang = Math.atan2(dy, dx);
    ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang);
    ctx.fillStyle = '#1a0406'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -9); ctx.lineTo(-3, 0); ctx.lineTo(-7, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.sin(now / 300) > 0 ? '#ff8a64' : '#d8302a'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0); resetView();
    const tw = textW(s, 7.5) + 10, lx = Math.round(Math.max(tw / 2 + 4, Math.min(VW - tw / 2 - 4, x - Math.cos(ang) * 34))), ly = Math.round(Math.max(10, Math.min(VH - 10, y - Math.sin(ang) * 18 + 14)));
    ctx.fillStyle = 'rgba(14,3,5,0.85)'; rrect(ctx, lx - tw / 2, ly - 6, tw, 12, 3); ctx.fill();
    text(s, lx, ly, '#ffc0b0', 7.5);
  } else {
    const sx = VW / 2 + dx, sy = VH / 2 + dy - 58, tw = textW(s, 7.5) + 10;
    ctx.fillStyle = 'rgba(14,3,5,0.85)'; rrect(ctx, Math.round(sx - tw / 2), Math.round(sy - 6), tw, 12, 3); ctx.fill();
    text(s, Math.round(sx), Math.round(sy), '#ffc0b0', 7.5);
  }
  ctx.restore();
}
{
  const base = drawCannonWords;
  drawCannonWords = (w, now, ...rest) => {
    const r = base(w, now, ...rest), G = window.GAME;
    try { const D = G && G.scene === 'world' && !G.menu && invLive(G); if (D && D.gate && !D.champ) invmGateArrow(G, D, now); } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 10 cross back (host's game keeps who came; INVADE offers it)
{
  const base = invEnd;
  invEnd = (game, winner, why) => {
    const D = invLive(game), N = game.net, G = D && !D.champ && N && N.guests && N.guests[D.b];
    const cid = G && G.prof && G.prof.pact && G.prof.pact.cid;
    const r = base(game, winner, why);
    try {
      if (cid && game.profile) {
        invPr(game.profile).back = { cid, name: D.name, lv: D.ilv, until: Date.now() + INVM.backFor };
        game.invBack = { until: performance.now() + INVM.cardFor, open: false, ask: 1500, busy: false };
        game.save();
      }
    } catch (e) {}
    return r;
  };
}
// (seconds as m:ss, for the 2 minutes two hunters are kept apart after a cross back)
const invmWaitText = sec => { const n = Math.max(1, Math.ceil(sec)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
function invmBack(game) {
  const B = game && game.profile && game.profile.pact && game.profile.pact.back;
  return B && B.cid && Date.now() < B.until ? B : null;
}
function invmCrossBack(game, m) {
  const B = invmBack(game); if (!B || m.backBusy) return;
  m.backBusy = true;
  invFind(game, B.cid).then(r => {
    m.backBusy = false; if (game.menu !== m) return;
    m.state = 'found'; m.found = r; m.t = 0; invSound('arrive');
  }).catch(e => {
    m.backBusy = false;
    game.toast(e && e.wait ? `You just met ${B.name}: you can cross back again in ${invmWaitText(e.wait)}` : e === 'gone' ? `${B.name}'s world is closed now (their pact is not open)` : `${B.name} is not out in their world right now. Try again in a moment`, '#ffb07a');
  });
}
{
  const bb = invFindBtns;
  invFindBtns = m => {
    const L = bb(m), G = window.GAME; if (m.state === 'found' || m.state === 'look' || !invmBack(G)) return L;
    // (CROSS BACK goes first in the row; the row is laid out again, centred)
    const ids = ['back2', ...L.map(B => B.id)], names = Object.fromEntries(L.map(B => [B.id, B.name])), gap = 6; names.back2 = 'CROSS BACK';
    const wd = id => Math.max(50, Math.ceil(textW(names[id], 7.5)) + 16), tot = ids.reduce((s, id) => s + wd(id), 0) + gap * (ids.length - 1);
    let x = Math.round(VW / 2 - tot / 2); const y = L.length ? L[0].y : Math.round(VH / 2 + 62);
    return ids.map(id => { const w = wd(id), B = { id, name: names[id], x, y, w, h: 18 }; x += w + gap; return B; });
  };
  const up = updateInvFind;
  updateInvFind = (game, m, dt) => {
    if (!m.rec && m.state !== 'found' && invmBack(game)) {
      for (const B of invFindBtns(m)) if (B.id === 'back2' && clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invmCrossBack(game, m); return; }
      if (hit('KeyB')) { invmCrossBack(game, m); return; }
    }
    return up(game, m, dt);
  };
  const dr = drawInvFind;
  drawInvFind = (game, m, now) => {
    const r = dr(game, m, now), B = invmBack(game);
    if (B && !m.rec && m.state !== 'found') {
      const min = Math.max(1, Math.ceil((B.until - Date.now()) / 60000));
      text(`CROSS BACK (B): into ${B.name}'s world (Lv ${B.lv}), who invaded you · ${min} min left`, VW / 2, VH / 2 + 104, '#ffb0a0', 7);
    }
    return r;
  };
}

// THE CROSS BACK CARD (2026-12-07, the user: "do both"): when the hunt ends a small card comes up over the results, CROSS BACK,
// dim and "waiting for their world…" while the invader goes home (it asks every 2 s, only looking, holding nothing), lit as
// soon as their world is open. It stays INVM.cardFor (90 s) or until crossed; the INVADE screen keeps CROSS BACK the full 10 min.
// (over the results: just above the spoils panel, measured as invDrawSpoils lays it out, and under the God of War's strip
// (VH - 188 to VH - 156); when a tall panel would meet his strip, above the strip instead)
const INVM_CARD = game => {
  const D = invLive(game), w = 214; let h = 22, y = VH - 78 - h;
  if (D && D.phase === 'over') {
    const S = game.invSpoils && performance.now() - game.invSpoils.at < INV.end + 3000 ? game.invSpoils : null;
    const n = S ? [S.first && S.won, S.gear, S.mile, S.note].filter(Boolean).length : 0, top = VH - 78 - ((S ? 40 : 26) + n * 10);
    h = 18; y = top - 3 - h;
    if (y < VH - 154 && game.invGodLine) y = VH - 188 - 3 - h;
  }
  return { x: Math.round(VW / 2 - w / 2), y: Math.round(y), w, h };
};
function invmCardOn(game) {
  const C = game && game.invBack, B = invmBack(game);
  if (!C || !B || performance.now() > C.until || game.scene !== 'world' || game.menu) return null;
  const D = invLive(game); if (D && D.phase !== 'over') return null;
  return C;
}
function invmCardTick(game, dt) {
  const C = invmCardOn(game), B = invmBack(game); if (!C) return;
  if ((C.ask -= dt) <= 0 && !C.busy) {
    C.ask = 2000; C.busy = true;
    invFind(game, B.cid, true).then(() => { C.open = true; C.wait = 0; }, e => { C.open = false; C.wait = e && e.wait ? performance.now() + e.wait * 1000 : 0; }).finally(() => { C.busy = false; });
  }
  const R = INVM_CARD(game), tap = clicked(R.x, R.y, R.w, R.h);
  if (tap) mouse.click = false;
  if (!(tap || (C.open && hit('KeyB')))) return;
  if (C.open) consume('KeyB');
  if (!C.open) { game.toast(C.wait > performance.now() ? `You just met ${B.name}: you can cross back again in ${invmWaitText((C.wait - performance.now()) / 1000)}` : `${B.name} is still on their way home. The card lights up when their world opens`, '#ffb07a'); return; }
  if (C.going) return;
  C.going = true;
  invFind(game, B.cid).then(r => {
    game.invBack = null; invSound('arrive');
    game.toast(`Crossing back into ${B.name}'s world…`, '#ffb0a0');
    setTimeout(() => invCross(game, r), 900);
  }, () => { C.going = false; C.open = false; game.toast(`${B.name}'s world closed again. The card lights up when it opens`, '#ffb07a'); });
}
function invmCardDraw(game, now) {
  const C = invmCardOn(game), B = invmBack(game); if (!C) return;
  const R = INVM_CARD(game), hot = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h, lit = C.open;
  const left = Math.max(0, (C.until - performance.now()) / INVM.cardFor);
  ctx.fillStyle = lit ? (hot ? '#5a0c12' : '#3a070c') : '#140508'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
  ctx.strokeStyle = lit ? (Math.sin(now / 300) > 0 ? '#ff6a4a' : '#d8302a') : '#5a1a1e'; ctx.lineWidth = lit ? 1 : 0.8; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke();
  // (a thin bar along its foot runs down over the 90 s it stays)
  ctx.fillStyle = 'rgba(255,74,58,0.45)'; ctx.fillRect(R.x + 4, R.y + R.h - 3, Math.round((R.w - 8) * left), 1);
  const touch = typeof TOUCH === 'object' && TOUCH.on;
  const wt = !lit && C.wait > performance.now() ? invmWaitText((C.wait - performance.now()) / 1000) : '';
  text(lit ? `CROSS BACK${touch ? '' : ' (B)'} · ${B.name}'s world is open` : wt ? `CROSS BACK · you just met · again in ${wt}` : `CROSS BACK · waiting for ${B.name}'s world…`, R.x + R.w / 2, R.y + Math.round(R.h / 2) - 1, lit ? '#ffffff' : '#c9a8a0', 7.5);
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { try { invmCardTick(window.GAME, dt); } catch (e) { console.warn('cross back card', e); } return uw(dt); };
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => { const r = base(game, now); try { invmCardDraw(game, now); } catch (e) {} return r; };
}

// ---------------------------------------------------------------- 14 the champions' styles
// (stats: times the mirrored ones; skill: times the computer player's sharpness; hue/bright/rim: its shade of the ember look)
const INVM_STYLES = {
  brute: { tag: 'BRUTE', line: 'hits hard and slow', st: { atk: 1.25, def: 1.15, spd: 0.85, maxHp: 1.1 }, skill: 0.9, hue: -45, bright: 0.8, rim: '#ff2a1a' },
  duelist: { tag: 'DUELIST', line: 'dashes in and parries', st: { spd: 1.1, crit: 1.2, atk: 0.95 }, skill: 1.3, hue: -18, bright: 0.9, rim: '#ff6a1a' },
  hexer: { tag: 'HEXER', line: 'keeps away and casts', st: { spellAmp: 1.35, atk: 0.85, def: 0.9 }, skill: 1, hue: -75, bright: 0.85, rim: '#ff2a6a' },
  stalker: { tag: 'STALKER', line: 'fades from sight and strikes', st: { spd: 1.12, crit: 1.25, maxHp: 0.9 }, skill: 1.1, hue: -38, bright: 0.6, rim: '#8a1020' },
};
const INVM_FILTER = {};
for (const [k, S] of Object.entries(INVM_STYLES)) INVM_FILTER[k] = `sepia(1) hue-rotate(${S.hue}deg) saturate(3.2) brightness(${S.bright}) contrast(1.2) drop-shadow(0 0 2px ${S.rim})`;
{
  const base = invChampStart;
  invChampStart = game => {
    const ok = base(game); if (!ok) return ok;
    try {
      const D = game.invChamp, a = D && invFoeActor(game, D); if (!a) return ok;
      const keys = Object.keys(INVM_STYLES), key = keys[Math.floor(Math.random() * keys.length)], S = INVM_STYLES[key];
      D.style = key; a.invStyle = key; D.skill = (D.skill || 1) * S.skill;
      for (const [s, f] of Object.entries(S.st)) {
        if (s === 'maxHp') { if (typeof a.maxHp === 'number') a.maxHp = a.hp = Math.max(1, Math.round(a.maxHp * f)); }
        else if (typeof a[s] === 'number' && isFinite(a[s])) a[s] = s === 'atk' || s === 'def' ? Math.max(1, Math.round(a[s] * f)) : a[s] * f;
      }
      invNews(game, `${D.name} is a ${S.tag[0] + S.tag.slice(1).toLowerCase()}: it ${S.line}`);
    } catch (e) { console.warn('champion style', e); }
    return ok;
  };
}
{
  const af = actorFilter;
  actorFilter = a => a && a.invChampId && a.invStyle && INVM_FILTER[a.invStyle] ? INVM_FILTER[a.invStyle] : af(a);
}
// how each one fights: the base computer player, nudged
{
  const base = invCpuInput;
  invCpuInput = (w, a, dt) => {
    const inp = base(w, a, dt), p = w.player, G = window.GAME, D = G && G.invChamp;
    if (!a.invStyle || !p || !D || D.phase !== 'fight' || a.invDone || inp === NO_INPUT) { if (a.invStyle === 'stalker' && !a.invDone && a.alpha != null && a.alpha < 1) a.alpha = 1; return inp; }
    const d = Math.hypot(p.x - a.x, p.y - a.y), out = Object.assign({}, inp);
    if (a.invStyle === 'brute') out.dash = false;
    else if (a.invStyle === 'duelist') { if (d < 140 && d > 40 && Math.random() < 0.012) out.dash = true; }
    else if (a.invStyle === 'hexer') {
      if (d < 70) { const l = d || 1; out.mx = (a.x - p.x) / l; out.my = (a.y - p.y) / l; out.atk = false; }
      if (d < 220 && Math.random() < 0.025) out.spell = [true, false, false];
    } else if (a.invStyle === 'stalker') {
      // (every 9 s it fades almost out of sight for 2.5 s, then comes back at you)
      a.invHideT = ((a.invHideT || 0) + dt) % 9000;
      const hid = a.invHideT > 6500;
      a.alpha = hid ? 0.15 : Math.min(1, (a.alpha ?? 1) + dt / 300);
      if (hid) { out.atk = false; out.spell = [false, false, false]; const l = d || 1; if (d > 30) { out.mx = (p.x - a.x) / l; out.my = (p.y - a.y) / l; } }
    }
    return out;
  };
}
