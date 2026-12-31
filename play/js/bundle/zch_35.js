'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_35.js'] = 1;
// ==== js/invmore.js ====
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

;
// ==== js/invmore2.js ====
'use strict';
// INVASIONS, MORE II (2026-12-07). The user picked 1, 2, 3, 5, 9, 11 and 15 off the second list ("but its an Ominus echo, make sure
// all mode is able to be seen in all devices", then "make 2 a glitching looking door", then BUILD IT). Unanswered, so defaults:
// an echo comes for 1 champion in 4, a Blood Moon is 1 night in 6, town guards are heroes of the game's own Paladin class, the
// titles are Gatekeeper and Worldwalker (Worldbreaker is already a milestone title), a Fallen Lord is 1 champion in 12 and leaves
// a piece of gear for sure.
//   1 LIVE COUNT     the INVADE screen (not the pact page since 2026-12-19): "3 worlds open · 2 hunters crossing now" (serve.py /net/invcount; real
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
  // (2026-12-19, tester: the pact page's "N worlds open · M hunters crossing now" read like an invitation to invade others,
  // when the page only asks whether others may invade YOU. The count stays on the INVADE screen and is gone from the pact page.)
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
    const P = randomProfile(E.cls, tier); P.lv = clamp(pr.lv || 1, 1, LV_TOP);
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
  invBoardPost = (game, then, fail) => {
    const r = base(game, then, fail);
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

;
// ==== js/endgaterows.js ====
'use strict';
// H2 (2026-11-27, BUILD IT): END-GAME ROWS WAIT FOR THEIR TIME. A new hero's hub and pause menu showed ASCENSION, HEART,
// RANKING, MARKET, ONLINE and TRAINING from Lv 1. Now each row is out of the menu until its unlock (unlocks.js UNLOCKS:
// ONLINE Lv 2, TRAINING Lv 3, MARKET Lv 10 (Lv 12 until 2026-11-28), RANKING Lv 15, ASCENSION at the level cap, HEART once the Goddess's Heart is
// yours), and an UNLOCKED card says when it opens. A hero who already qualified keeps every row (unlocksOf opens them quietly).
// How: the full lists are kept here; every frame, before anything reads them, PAUSE_OPTS, HUB_OPTS and HUB_GRID are trimmed in
// place to the open rows, and the chosen row is kept by its id. Loaded last (after every file that adds a row).
const ROW_GATE = { pause: { ascension: 'ascension', heart: 'heart' }, hub: { training: 'training' } };
// (2026-11-30, the user: "add online ranking to the Hub from the start": RANKING (the hub globe, K, and its pause row) is open from Lv 1)
// (2026-11-30, the user: "online market should be right there in the hub": the ONLINE MARKET row is always on the hub now)
// (ONLINE CO-OP stays open from a hero's first minute, an earlier decision of the user's: friends can play together at once)
const ROW_FULL = { pause: PAUSE_OPTS.slice(), hub: HUB_OPTS.slice(), grid: HUB_GRID.map(r => r.slice()) };
const rowOpen = (pr, id) => typeof unlocked !== 'function' || !pr || unlocked(pr, id);
const rowShown = (pr, gate, id) => !gate[id] || rowOpen(pr, gate[id]);
// trim a list in place to its open rows (only when something changed), keeping the menu's chosen row by id
function rowGateSync(list, full, gate, m, pr, home) {
  const want = full.filter(o => rowShown(pr, gate, o.id));
  if (want.length === list.length && want.every((o, i) => o === list[i])) return false;
  const cur = m && list[m.cur] ? list[m.cur].id : null;
  list.splice(0, list.length, ...want);
  if (m) { const i = list.findIndex(o => o.id === cur); m.cur = i >= 0 ? i : Math.max(0, list.findIndex(o => o.id === home)); }
  return true;
}
const pauseGateSync = (game, m) => rowGateSync(PAUSE_OPTS, ROW_FULL.pause, ROW_GATE.pause, m, game.profile, 'resume');
function hubGateSync(game, m) {
  const pr = game.profile;
  rowGateSync(HUB_OPTS, ROW_FULL.hub, ROW_GATE.hub, m, pr, 'adventure');
  // (each tier keeps its place: RANKED, ADVENTURE and DECK & GEAR never hide, so no tier is ever empty)
  ROW_FULL.grid.forEach((row, r) => { const want = row.filter(id => rowShown(pr, ROW_GATE.hub, id)); if (HUB_GRID[r] && want.join() !== HUB_GRID[r].join()) HUB_GRID[r].splice(0, HUB_GRID[r].length, ...want); });
}
// the pause menu
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    pauseGateSync(game, m);
    // (a hidden row's own handler asks for PAUSE_BTN(-1), a box just above the first row, and some answer a bare click there:
    // a click in that box opens nothing while any row is hidden)
    if (!m.view && mouse.click && PAUSE_OPTS.length < ROW_FULL.pause.length) { const B = PAUSE_BTN(-1); if (clicked(B.x, B.y, B.w, B.h)) mouse.click = false; }
    return up(game, m, dt);
  };
  const dp = drawPause;
  drawPause = (game, m, now) => { pauseGateSync(game, m); return dp(game, m, now); };
}
// the hub
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    hubGateSync(game, m);
    return uh(game, m, dt);
  };
  const dh = drawHub;
  drawHub = (game, m, now) => { hubGateSync(game, m); return dh(game, m, now); };
}
// G6 (2026-11-27): a level card needs at most a capped number of kills a level (hollowsoul.js HSOUL.need: 500 since LIST2 decision 5,
// 2026-11-28; was 2,000), so selling one pays for the
// kills it really took on that curve (levelsell.js still added up the old, uncapped steps)
if (typeof LSELL === 'object' && typeof hsoulTotal === 'function') LSELL.souls = (L, k) => Math.floor((hsoulTotal(L) + (k || 0)) / LSELL.per);

;
// ==== js/statsmemo.js ====
'use strict';
// STATS MEMO (2026-11-27, improvement list B12). profileStats(pr) (defs.js, then wrapped by deckplus, ascension, foodcards and heart)
// was worked out again by every menu panel that shows a number (inventory.js, charsheet.js, deckcircuit.js, pvp.js), several
// times a frame. Loaded after all of those, it keeps one answer per hero for the DRAWING part of a frame only: from the frame's
// clean start (frameReset, just before drawScene) until the frame's clocks run (playTick, after the menus are drawn). Each
// frame's drawing starts empty, and the game's updates (where gear, levels and cards change) always get a fresh answer,
// so a change shows on the very next drawing. A call with extra arguments is never memoised.
const PSMEMO = { on: false, map: new Map() };
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    if (!PSMEMO.on || !pr || typeof pr !== 'object' || rest.length) return base(pr, ...rest);
    let st = PSMEMO.map.get(pr);
    if (st === undefined) { st = base(pr); PSMEMO.map.set(pr, st); }
    return st;
  };
}
// a hero made from the stats keeps their passives and spell lists as its own, so making one never takes the shared answer
// (two made in one drawing would otherwise share those lists)
{
  const mk = makePlayerActor;
  makePlayerActor = (...a) => { const was = PSMEMO.on; PSMEMO.on = false; try { return mk(...a); } finally { PSMEMO.on = was; } };
}
// the drawing part of a frame: on at frameReset (main.js frame, before drawScene), off at playTick (after the menus) and at
// the start of every frame, so a frame that stopped on an error mid-drawing never carries its answers into the next update
{
  const fr = frameReset;
  frameReset = (...a) => { PSMEMO.map.clear(); PSMEMO.on = true; return fr(...a); };
  const pt = playTick;
  playTick = (...a) => { PSMEMO.on = false; PSMEMO.map.clear(); return pt(...a); };
  const fm = frame;
  frame = now => { PSMEMO.on = false; PSMEMO.map.clear(); return fm(now); };
}

;
// ==== js/cardsearch.js ====
'use strict';
// J5: FIND A CARD BY NAME (2026-11-27, the user: BUILD IT). The card collection (CARDS tab) and the home Storage chest get a small
// FIND chip. Click it, or press / : the letters you type then filter the list by name (any part of the name, upper or lower
// case), Backspace takes one back, Enter stops typing and keeps the filter (so the usual letter keys work again on the shorter
// list), Esc clears it. On a touch screen a tap on the chip opens the phone's own text box (window.prompt); leave it empty to
// clear. While you are not typing, every letter key does what it always did.
// m.findQ: the words; m.findOn: typing now. Storage uses the same helpers from home.js (storageRows / updateStorage / drawStorage).
const FIND = { max: 24, col: '#ffe9a8', dim: '#c9c1a8', keep: /^(Arrow(Up|Down|Left|Right)|Tab|PageUp|PageDown)$/ };
const findNorm = s => String(s || '').toLowerCase();
const findMatch = (name, q) => !q || findNorm(name).includes(findNorm(q));
const findTouch = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
// start a search: the phone's text box on touch, typing straight into the game otherwise
function findStart(m) {
  if (findTouch()) {
    let v = null; try { v = window.prompt('Find by name (leave empty to show everything):', m.findQ || ''); } catch (e) {}
    if (v != null) { m.findQ = String(v).trim().slice(0, FIND.max); m.cur = 0; m.scroll = 0; m.confirm = null; }
    m.findOn = false;
  } else m.findOn = true;
  pressed.clear(); typed.length = 0; mouse.click = false;
}
function findClear(m) { m.findQ = ''; m.findOn = false; m.cur = 0; m.scroll = 0; m.confirm = null; }
// while typing: letters, Backspace, Enter and Esc go to the search; every other key but the arrows, Tab and Page keys is held back
function findTyping(m) {
  if (!m.findOn) return false;
  let q = m.findQ || '';
  if (hit('Escape')) { findClear(m); pressed.clear(); typed.length = 0; return true; }
  if (hit('Enter', 'NumpadEnter')) m.findOn = false;
  else {
    if (hit('Backspace')) q = q.slice(0, -1);
    for (const ch of typed) if (ch.length === 1 && ch >= ' ' && q.length < FIND.max) q += ch;
    if (q !== (m.findQ || '')) { m.findQ = q; m.cur = 0; m.scroll = 0; m.confirm = null; }
  }
  for (const k of [...pressed]) if (!FIND.keep.test(k)) pressed.delete(k);
  typed.length = 0;
  return true;
}
// the chip (no search yet) or the bar (a search is on): returns the rect it drew in, for the clicks
function findBar(m, x, y, w, h, now, opt = {}) {
  const on = m.findOn, q = m.findQ || '', full = on || q;
  const W = full ? w : (opt.chipW || 40), X = full || opt.chipLeft ? x : x + w - W, hov = mouse.x >= X && mouse.x < X + W && mouse.y >= y && mouse.y < y + h;
  ctx.save();
  ctx.fillStyle = full ? '#140c06' : hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, X, y, W, h, 4); ctx.fill();
  ctx.strokeStyle = on ? '#ffd23f' : hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, X + 0.5, y + 0.5, W - 1, h - 1, 4); ctx.stroke();
  const cy = y + h / 2 + 0.5;
  if (!full) text(findTouch() ? 'FIND' : 'FIND /', X + W / 2, cy, FIND.col, 7);
  else {
    const caret = on && Math.floor(now / 450) % 2 ? '|' : '';
    const n = opt.count != null ? `${opt.count} found` : '';
    let s = `Find: ${q}${caret}`;
    while (s.length > 8 && textW(s, 7.5) > W - 64) s = s.slice(0, 6) + '…' + s.slice(8);
    text(s, X + 6, cy, on ? '#ffffff' : FIND.col, 7.5, 'left');
    if (n) text(n, X + W - 20, cy, FIND.dim, 7, 'right');
    text('×', X + W - 8, cy, '#ffb88a', 9);
  }
  ctx.restore();
  return { x: X, y, w: W, h, full };
}
// a click or tap on the bar: × clears, anywhere else starts (or goes back to) typing
function findBarClick(m, R) {
  if (!R || !clicked(R.x, R.y, R.w, R.h)) return false;
  if (R.full && mouse.x >= R.x + R.w - 16) { findClear(m); mouse.click = false; return true; }
  findStart(m); return true;
}
// ---- the CARDS tab
// (the chip sits left of the page title; the bar, once a search is on, covers the title row)
const FIND_CARDS = { x: PAGE_L.x + 3, y: 60, w: PAGE_L.w - 6, h: 17 };
let findCardsRect = null;
{
  // the filtered list (one memo: same list in, same words, same list out, so the popup's indexes stay in step)
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    const L = base(pr), M = window.GAME && GAME.menu;
    if (!(M && M.type === 'inv' && M.tab === 'cards' && M.findQ && GAME.profile === pr)) return L;
    if (memo && memo.L === L && memo.q === M.findQ) return memo.out;
    const out = L.filter(st => st.c && findMatch(cardName(st.c), M.findQ)); memo = { L, q: M.findQ, out }; return out;
  };
}
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => {
    if (typeof ZASK !== 'undefined' && ZASK.cur) return base(game, m, ...a);   // (a confirm panel is up: it answers first)
    if (m.tab === 'cards' && m.open == null && !m.picker && !m.circuit) {
      if (findCardsRect && findBarClick(m, findCardsRect)) return;
      if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
      if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }   // (Esc clears a search before it closes the book)
      findTyping(m);
    } else if (m.findOn) m.findOn = false;
    return base(game, m, ...a);
  };
  const dc = drawCardsPage;
  drawCardsPage = (game, m, now) => {
    const r = dc(game, m, now); if (!game.profile) return r;
    const F = FIND_CARDS, n = (m.findQ || m.findOn) ? cardStacks(game.profile).length : null;
    findCardsRect = findBar(m, F.x, F.y, F.w, F.h, now, { count: n, chipW: findTouch() ? 28 : 34, chipLeft: true });
    if (m.findQ && n === 0) text(`No card name has "${m.findQ}" in it`, PAGE_L.x + PAGE_L.w / 2, CARD_GRID.y + 60, '#e8dcc0', 8);
    return r;
  };
}

;
// ==== js/partnermemory.js ====
'use strict';
// J7 PARTNER MEMORY (batch 5, 2026-11-27). The rule stays: after Lv 10 a partner's fall is goodbye (heropartner.js partnerFall).
// What is new is what stays with you:
//  1. A KEEPSAKE: when a partner falls for good you keep "<Name>'s Ribbon" (a villager), "<Name>'s Charm" (a monster) or
//     "<Name>'s Badge" (a hero look). It lies in the bag (FOOD/goods page, the game's own Zenonia 2 necklace, feather and
//     amulet art) and gives a small permanent bonus for good: a villager +max HP, a monster +ATK, a hero +DEF. STATS > ALL STATS
//     shows the total on a Keepsakes row. The bonus lives in the memory, so it stays even if the bag item is thrown away.
//  2. A MEMORY CARD: the Hero Partner screen (G) gains a MEMORIES tab with one card per fallen friend: days together,
//     battles won, the level they reached, where they fell and what they faced, and the keepsake.
//  3. A LETTER: seven real days after the fall a gentle letter comes to the mailbox (mail.js sendMail, keyed so it comes once).
//     Then their RECORD page in G offers MEET THEM: the same picker as your first partner (charmake.js charPick) chooses who
//     walks with you next, at Lv 1 like the first.
// Saved: pr.partnerKeeps = [{ item, name, who, pid, stat, val, icon, lv, kills, days, fellAt, fellOn, foe, at }],
//        pr.partnerFriend = { at, key, sent } (the letter), pr.partnerPast = [fallen partner records], P.keepsake = the item id.
// Old saves whose partner has already fallen get the keepsake and the 7-day letter once, counted from the first load.
const PMEM = { wait: 7 * 864e5, col: '#ffd9a0', soft: '#ffe9c0',
  kinds: { n: { word: 'Ribbon', icon: 792, stat: 'hp' }, m: { word: 'Charm', icon: 824, stat: 'atk' }, h: { word: 'Badge', icon: 876, stat: 'def' } },
  meet: { x: PU_R.x + PU_R.w / 2 - 75, y: PU_R.y + 217 + 30, w: 150, h: 18 },
  card: { x: PU_R.x + 12, y: PU_R.y + 32, w: PU_R.w - 24, h: 228 } };
PMEM.prev = { x: PMEM.card.x + 4, y: PMEM.card.y + PMEM.card.h - 22, w: 40, h: 18 };
PMEM.next = { x: PMEM.card.x + PMEM.card.w - 44, y: PMEM.card.y + PMEM.card.h - 22, w: 40, h: 18 };
const PMEM_SEEN = new WeakSet();
const pmemKeeps = pr => (pr && Array.isArray(pr.partnerKeeps)) ? pr.partnerKeeps : [];
const pmemKind = id => PMEM.kinds[String(id || 'n')[0]] || PMEM.kinds.n;
const pmemValue = (stat, lv) => { const L = Math.max(1, Math.min(60, lv || 1)); return stat === 'hp' ? 20 + Math.floor(L / 2) : 2 + Math.floor(L / 20); };
const pmemStatText = K => K.stat === 'hp' ? `+${K.val} max HP` : K.stat === 'atk' ? `+${K.val} ATK` : `+${K.val} DEF`;
const pmemFriendReady = pr => !!(pr && pr.partnerFriend && pr.partnerFriend.sent);
const pmemArticle = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
// the bag shows the keepsake as a home item; the entry is made from the saved memory each time a save is loaded
function pmemItem(K) {
  if (typeof ITEMS === 'undefined' || !K || !K.item) return;
  if (!ITEMS[K.item]) ITEMS[K.item] = { name: K.name, icon: 28, icon2: K.icon, kind: 'keepsake', hunger: 0, sell: 0, use: `a keepsake of ${K.who}. It stays with you`,
    desc: `A keepsake of ${K.who}, who walked beside you for ${K.days} day${K.days === 1 ? '' : 's'}. ${pmemStatText(K)}, for good.` };
}
if (typeof FOOD_ORDER === 'object') FOOD_ORDER.keepsake = 3;   // (the bag's food page sorts keepsakes last)
function pmemEnsure(pr) { for (const K of pmemKeeps(pr)) pmemItem(K); }
// a partner leaves for good: their keepsake, their story, and the letter a week from now
function pmemGrant(game, P) {
  const pr = game && game.profile; if (!pr || !P || P.keepsake) return null;
  if (!Array.isArray(pr.partnerKeeps)) pr.partnerKeeps = [];
  const T = pmemKind(P.id), today = dayNo(), fellOn = P.fellOn || today;
  const K = { item: `ks_${P.id}_${P.since || 0}_${pr.partnerKeeps.length}`, name: `${P.name}'s ${T.word}`, who: P.name, pid: P.id, stat: T.stat, val: pmemValue(T.stat, P.lv), icon: T.icon,
    lv: P.lv || 1, kills: P.kills || 0, days: Math.max(1, fellOn - (P.since || fellOn) + 1), fellAt: P.fellAt || 'the wilds', fellOn, foe: P.foe || null, at: Date.now() };
  pr.partnerKeeps.push(K); P.keepsake = K.item; pmemItem(K);
  if (typeof addItem === 'function') addItem(pr, K.item, 1);
  pr.partnerFriend = { at: Date.now() + PMEM.wait, key: 'partner-friend-' + K.item, sent: false };
  return K;
}
// once per loaded save: the bag entries, and the one-time gift for a save whose partner fell before this update;
// every call: the week-later letter, when its day has come
function pmemTick(game) {
  const pr = game && game.profile; if (!pr || typeof pr !== 'object') return;
  if (!PMEM_SEEN.has(pr)) {
    PMEM_SEEN.add(pr); pmemEnsure(pr);
    const P = pr.partner;
    if (P && P.dead && !P.keepsake) { const K = pmemGrant(game, P); if (K) { game.toast(`${K.name} was found among your things: a keepsake of them (${pmemStatText(K)})`, PMEM.soft); game.save(); } }
  }
  const F = pr.partnerFriend;
  if (F && !F.sent && Date.now() >= F.at && typeof sendMail === 'function') {
    F.sent = true; const K = pmemKeeps(pr)[pmemKeeps(pr).length - 1], who = K ? K.who : 'your partner';
    sendMail(game, { key: F.key, from: 'Your friends in Hearthvale', title: 'Someone would like to meet you',
      text: `It has been a week since ${who} fell. We think of them too. Someone in town has heard about the two of you, and would like to walk beside you, if you will have them. Whenever you are ready, open your Partner page (G) and choose who walks with you next. There is no hurry. A warm cup for the evening is tucked in with this letter.`,
      gifts: { items: { warmmilk: 1 } } });
    game.save();
  }
}
// the bonus, for good (wanderers.js permStats runs inside profileStats)
{
  const base = permStats;
  permStats = (pr, st) => { base(pr, st); const L = pmemKeeps(pr); if (!L.length) return; pmemEnsure(pr); for (const K of L) if (K.stat && K.val) st[K.stat] = (st[K.stat] || 0) + K.val; };
}
// ALL STATS: a Keepsakes row under MOVEMENT while you keep one (charsheet.js)
{
  const base = csheetStats;
  csheetStats = pr => {
    const S = base(pr), L = pmemKeeps(pr), sum = { hp: 0, atk: 0, def: 0 };
    for (const K of L) sum[K.stat] = (sum[K.stat] || 0) + (K.val || 0);
    const parts = [sum.hp && `+${sum.hp} HP`, sum.atk && `+${sum.atk} ATK`, sum.def && `+${sum.def} DEF`].filter(Boolean);
    S.rows.keep = ['Keepsakes', parts.join(' ') || '0', PMEM.col, L.length ? `Kept from ${L.map(K => K.who).join(', ')}: in memory, for good` : 'Keepsakes of partners who have fallen'];
    const G = CSHEET_GROUPS[0].find(g => g[0] === 'MOVEMENT');
    if (G) { const has = G[1].includes('keep'); if (L.length && !has) G[1].push('keep'); else if (!L.length && has) G[1] = G[1].filter(id => id !== 'keep'); }
    return S;
  };
}
// who struck the partner last, so their story can say what they faced
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (def && def.heroPartner && att && att !== def && att.kind === 'monster' && !att.ally) { const n = att.label || (typeof SPECIES === 'object' && SPECIES[att.sp] && SPECIES[att.sp].name); if (n) def.pmemFoe = String(n); }
    return base(world, att, def, opts);
  };
}
// the letter shows on the Hub's mailbox as soon as its day comes (mail.js mailBox is read every Hub frame)
{
  const base = mailBox;
  mailBox = game => { pmemTick(game); return base(game); };
}
// choosing the new friend: the fallen partner's record is kept in pr.partnerPast first (charmake.js charChoose then makes the new one)
{
  const base = charChoose;
  charChoose = (game, m) => {
    const pr = game.profile, P = pr && pr.partner, B = m && m.back;
    if (m && m.field === 'partner' && B && B.existing && P && P.dead) { if (!Array.isArray(pr.partnerPast)) pr.partnerPast = []; pr.partnerPast.push(P); pr.partnerFriend = null; }
    return base(game, m);
  };
}
// ---------------------------------------------------------------- on their RECORD page (heropartner.js, the note box)
function pmemRecordNote(game, N, cx, now) {
  const pr = game.profile, F = pr.partnerFriend;
  if (pmemFriendReady(pr)) {
    petInk('Someone would like to meet you.', cx, N.y + 14, PMEM.soft, 9, 'center');
    popupButton({ ...PMEM.meet, label: 'MEET THEM [Enter]', primary: true, col: '#ffd27a' }, now); return;
  }
  petInk('They stood with you to the end.', cx, N.y + 18, PMEM.soft, 10, 'center');
  const left = F ? Math.max(1, Math.ceil((F.at - Date.now()) / 864e5)) : 0;
  petInk(F ? `A letter will come for you in ${left} day${left === 1 ? '' : 's'}. Take all the time you need.` : 'Their story is kept here.', cx, N.y + 36, '#e8e0d0', 8, 'center', false);
}
// ---------------------------------------------------------------- the MEMORIES tab
function pmemUpdate(game, m, k) {
  const n = pmemKeeps(game.profile).length; if (!n) return;
  m.mem = ((m.mem || 0) % n + n) % n;
  if (k.l || btnHit(PMEM.prev)) m.mem = (m.mem + n - 1) % n;
  if (k.r || btnHit(PMEM.next)) m.mem = (m.mem + 1) % n;
}
function pmemPortrait(id, cx, by, w, h) {
  const S = charSrc(id), q = S && charSeq(S, 'idle', 2), r = q && q.length && charRec(S, q[0][0]); if (!r) return;
  const s = Math.min(3, w / r[2], h / r[3]); ctx.save(); ctx.filter = 'sepia(0.55) brightness(0.95)'; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(S.image, r[0], r[1], r[2], r[3], cx - r[2] * s / 2, by - r[3] * s, r[2] * s, r[3] * s); ctx.restore();
}
function pmemStory(K) {
  const when = typeof mailDate === 'function' ? mailDate(K.fellOn * 864e5 + 432e5) : '';
  return `${K.who} walked beside you for ${K.days} day${K.days === 1 ? '' : 's'}. Together you won ${K.kills} battle${K.kills === 1 ? '' : 's'}, and they grew to Lv ${K.lv}. `
    + `They fell at ${K.fellAt}${K.foe ? `, facing ${pmemArticle(K.foe)}` : ''}${when ? `, on ${when}` : ''}. They are at rest now, and ${K.name} stays with you.`;
}
function pmemDraw(game, m, now) {
  const L = pmemKeeps(game.profile), C = PMEM.card, cx = C.x + C.w / 2; partnerHeading('MEMORIES', PU_R.y + 18, now);
  if (!L.length) { petInk('No memories yet.', cx, C.y + 90, '#e8e0d0', 9, 'center'); return; }
  const i = ((m.mem || 0) % L.length + L.length) % L.length, K = L[i];
  // the card: warm parchment-dark, a gold rim
  const g = ctx.createLinearGradient(0, C.y, 0, C.y + C.h); g.addColorStop(0, '#3e2c1a'); g.addColorStop(1, '#1f150d'); ctx.fillStyle = g; rrect(ctx, C.x, C.y, C.w, C.h, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(C.y, C.h); ctx.lineWidth = 1.2; rrect(ctx, C.x + 0.6, C.y + 0.6, C.w - 1.2, C.h - 1.2, 6); ctx.stroke();
  // their picture, softly sepia, in a small frame
  const F = { x: C.x + 10, y: C.y + 10, w: 76, h: 92 };
  ctx.fillStyle = 'rgba(14,9,5,0.75)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(F.y, F.h); ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
  ctx.save(); rrect(ctx, F.x + 1, F.y + 1, F.w - 2, F.h - 2, 4); ctx.clip(); pmemPortrait(K.pid, F.x + F.w / 2, F.y + F.h - 6, F.w - 10, F.h - 14); ctx.restore();
  const tx = F.x + F.w + 12, tw = C.x + C.w - 12 - tx;
  goldTitle(K.who.toUpperCase(), tx + tw / 2, C.y + 18, 11, now);
  petInk(`Lv ${K.lv} · ${K.days} day${K.days === 1 ? '' : 's'} together · ${K.kills} battle${K.kills === 1 ? '' : 's'} won`, tx + tw / 2, C.y + 36, PMEM.soft, 8, 'center');
  const lines = mailWrap(pmemStory(K), 8, tw, 6);
  lines.forEach((s, j) => petInk(s, tx, C.y + 54 + j * 12, '#f0e6d2', 8, 'left', false));
  // the keepsake
  const ky = C.y + 128; ctx.fillStyle = 'rgba(22,15,9,0.8)'; rrect(ctx, C.x + 10, ky, C.w - 20, 46, 5); ctx.fill(); ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 0.8; rrect(ctx, C.x + 10.5, ky + 0.5, C.w - 21, 45, 5); ctx.stroke();
  drawGearSlot({ tier: 0, icon: ITEM2_BASE + K.icon }, C.x + 18, ky + 7, 32, now, {});
  petInk(K.name, C.x + 60, ky + 15, PMEM.col, 9.5, 'left');
  petInk(`${pmemStatText(K)}, for good · in your bag as a keepsake`, C.x + 60, ky + 32, '#e8e0d0', 8, 'left', false);
  // more than one: turn the cards
  if (L.length > 1) {
    popupButton({ ...PMEM.prev, label: '◀' }, now); popupButton({ ...PMEM.next, label: '▶' }, now);
    petInk(`${i + 1} / ${L.length}  ·  ← → another memory`, cx, PMEM.prev.y + 9, '#e8e0d0', 7.5, 'center', false);
  } else petInk('Kept here always.', cx, PMEM.prev.y + 9, '#e8e0d0', 7.5, 'center', false);
}

;
// ==== js/saveslots.js ====
'use strict';
// J4 (2026-11-27): HERO SLOTS. Up to three heroes on one device (core.js SAVE_SLOT). The title shows the hero of the slot in use
// (CONTINUE plays them); a small HEROES button at the right (H, a click or a tap, or the arrows down to it with keys or a
// gamepad) opens the three slots with each hero's name, class, level and play time. Picking another slot reloads the page into
// it, as IMPORT SAVE does; an empty slot then opens on choosing a new hero. Slot 1 is the save every player already had.
// Each slot has its own backups, app copy and online backup code; the PC's disk copy (saves/slot_<port>.json) is slot 1's only.
const SLOTUI = { btn: { x: VW - 112 - 62, y: 312, w: 124, h: 16 }, box: { w: 400, rowH: 46 }, moving: false };
// what each slot holds: { n, name, cls, lv, ms } or { n, empty } or { n, bad } (a save that could not be read)
function slotRows(game) {
  const out = [];
  for (let n = 1; n <= SAVE_SLOT.n; n++) {
    let p = null, bad = false;
    if (n === SAVE_SLOT.now) p = game.saved;
    else { try { const raw = localStorage.getItem(saveSlotKey(n)); if (raw) { p = JSON.parse(raw); if (!p || !p.lv) { p = null; bad = true; } } } catch (e) { p = null; bad = true; } }
    if (!p) { out.push(bad ? { n, bad: true } : { n, empty: true }); continue; }
    let cn = 'Hero'; try { cn = className(p.cls); } catch (e) {}
    out.push({ n, name: (p.look && p.look.name) || 'Hero', cls: cn, lv: p.lv || 1, ms: p.playMs || 0 });
  }
  return out;
}
function slotsOpen(game, m) { m.slots = true; m.slotRows = slotRows(game); m.slotPick = SAVE_SLOT.now - 1; }
const slotBox = () => { const B = SLOTUI.box, h = 64 + SAVE_SLOT.n * B.rowH; return { x: VW / 2 - B.w / 2, y: VH / 2 - h / 2, w: B.w, h }; };
const slotRowRect = i => { const X = slotBox(); return { x: X.x + 16, y: X.y + 34 + i * SLOTUI.box.rowH, w: X.w - 32, h: SLOTUI.box.rowH - 6 }; };
// into slot n: the save in play is written first, then nothing writes until the page has reloaded into the new slot
function slotSwitch(game, n, fresh) {
  if (SLOTUI.moving) return;
  try { saveFlush(); } catch (e) {}
  let ok = false;
  try { localStorage.setItem(SAVE_SLOT.key, String(n)); ok = localStorage.getItem(SAVE_SLOT.key) === String(n); } catch (e) {}
  if (!ok) { game.toast('The browser would not switch slots', '#ff8a8a'); return; }
  try { sessionStorage.setItem('zch_slotgo', fresh ? 'new' : 'hero'); } catch (e) {}
  SLOTUI.moving = true;
  // (as sfUse does: the hero of this page must not be written over the next one while the page reloads)
  game.save = () => {}; game.heroMoving = true;
  setTimeout(() => location.reload(), 250);
}
function slotPickRow(game, m, i) {
  const R = m.slotRows[i]; if (!R) return;
  if (R.n === SAVE_SLOT.now) { m.slots = false; m.cur = game.saved ? 1 : 0; return; }
  if (R.bad) { game.toast(`Slot ${R.n}'s save could not be read: open it to let the backups put it right`, '#ffd27a'); }
  slotSwitch(game, R.n, !!R.empty);
}
{
  const ut = updateTitle;
  updateTitle = (game, m) => {
    if (m.slots) {
      const k = navInput(), n = m.slotRows.length;
      if (k.back) { m.slots = false; return; }
      if (k.u) m.slotPick = (m.slotPick + n - 1) % n;
      if (k.d) m.slotPick = (m.slotPick + 1) % n;
      for (let i = 0; i < n; i++) { const r = slotRowRect(i); if (clicked(r.x, r.y, r.w, r.h)) { if (m.slotPick === i) k.ok = true; m.slotPick = i; } }
      const X = slotBox(); if (mouse.click && !clicked(X.x, X.y, X.w, X.h)) { m.slots = false; return; }
      if (k.ok) slotPickRow(game, m, m.slotPick);
      return;
    }
    const B = SLOTUI.btn;
    if (!m.diary && !m.prev && !SLOTUI.moving && (hit('KeyH') || clicked(B.x, B.y, B.w, B.h))) { m.cur = 2; slotsOpen(game, m); return; }
    return ut(game, m);
  };
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    if (m.diary || m.prev) return;
    if (!m.slots) {
      const B = SLOTUI.btn, on = m.cur === 2, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
      ctx.save(); ctx.shadowColor = on ? '#ffd25a' : 'rgba(0,0,0,0.7)'; ctx.shadowBlur = (on ? 8 : 3) * RES;
      const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); g.addColorStop(0, on || hov ? '#5a3e1c' : '#3e2819'); g.addColorStop(1, '#140c10');
      ctx.fillStyle = g; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.restore();
      ctx.strokeStyle = on ? '#ffd860' : hov ? '#d8b070' : 'rgba(216,168,80,0.7)'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
      if (on) for (const dx of [-9, B.w + 9]) { ctx.fillStyle = '#ffd25a'; const ax = B.x + dx, ay = B.y + B.h / 2, s = dx < 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(ax, ay - 3); ctx.lineTo(ax + 5 * s, ay); ctx.lineTo(ax, ay + 3); ctx.fill(); }
      text(`H: HEROES · slot ${SAVE_SLOT.now} of ${SAVE_SLOT.n}`, B.x + B.w / 2, B.y + B.h / 2 + 0.4, on ? '#ffe9a8' : '#f0e4c8', 7.5);
      return;
    }
    // the three slots, in the game's iron frame
    ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(0, 0, VW, VH);
    const X = slotBox(); drawIronFrame(X);
    goldTitle('YOUR HEROES', VW / 2, X.y + 18, 12, now);
    m.slotRows.forEach((R, i) => {
      const r = slotRowRect(i), on = i === m.slotPick, cur = R.n === SAVE_SLOT.now;
      drawSlatePage(r, on ? '#5a3e24' : '#3d281a', on ? '#2e1e12' : '#251810');
      if (on) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, r.x + 0.6, r.y + 0.6, r.w - 1.2, r.h - 1.2, 4); ctx.stroke(); }
      text(`SLOT ${R.n}`, r.x + 12, r.y + 12, on ? '#ffe9a8' : '#e8be64', 8, 'left');
      if (cur) text('playing now', r.x + r.w - 12, r.y + 12, '#9fe8b4', 7.5, 'right');
      if (R.empty) { text('Empty', r.x + 12, r.y + 28, '#c8c0b0', 8, 'left'); text('NEW HERO', r.x + r.w - 12, r.y + 28, on ? '#ffe9a8' : '#e8d8b0', 8.5, 'right'); return; }
      if (R.bad) { text('This save could not be read', r.x + 12, r.y + 28, '#ffc46b', 8, 'left'); return; }
      text(`${R.name}`, r.x + 12, r.y + 28, '#fff4e0', 9, 'left');
      text(`${R.cls} · Lv ${R.lv} · ${typeof fmtPlay === 'function' ? fmtPlay(R.ms) : Math.round(R.ms / 60000) + ' min'} played`, r.x + r.w - 12, r.y + 28, '#e8e2cf', 7.5, 'right');
    });
    text('↑↓ choose · Enter: play this slot · Esc: back', VW / 2, X.y + X.h - 13, '#d8cfb8', 7.5);
  };
}

;
// ==== js/daytoday.js ====
'use strict';
// TODAY'S THREE (G11, batch 5, 2026-11-27; the user said "begin"): about 35 daily resets and the weekly loops read like a to-do
// list. Each real day this page picks THREE of the dailies the hero can do right now as "today's three", with a small bonus
// for finishing all three. Every other daily stays as it was (nothing removed, nothing made harder) and is listed under
// ALSO TODAY, folded away until you open it.
// Open it from: the "☀ Daily contracts" line on the HUD (a click or tap), the TODAY panel on the hub (a click or tap), and
// Journal in the pause menu (keyboard and gamepad).
// The page borrows the season menu's type ('season' with m.tdy), so main.js's menu tables need no new entry.
// Saved: pr.today3 = { day, ids, done: { id: true }, bonus } (made fresh each day; an old save simply has none yet).
const TDY = { col: '#ffe08a', frame: { x: 26, y: 42, w: 588, h: 298 }, page: { x: 36, y: 50, w: 568, h: 282 },
  card: { y: 62, w: 176, h: 112, gap: 8 }, fold: { x: 44, y: 214, w: 552, h: 18 }, close: { x: 504, y: 296, w: 92, h: 28 },
  bonusCoins: 3, bonusGold: 300, checkMs: 1000 };
const tdyToday = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
const tdyOpen = (pr, id) => typeof unlocked !== 'function' || unlocked(pr, id);
const tdyPartner = pr => { const P = typeof partnerOf === 'function' && partnerOf(pr); return P && !P.dead ? P : null; };
const tdyHome = pr => (typeof homeBits === 'function' ? homeBits(pr) : (pr.home || {}));
// every daily the page knows: av (can be done today), done, prog (a short count), how (where to go). Order is fixed: the
// day's pick is a seeded shuffle of the ones open at the first look of the day.
const TDY_LIST = [
  { id: 'contracts', icon: '☀', col: '#ffe08a', name: 'Guild contracts', how: 'Finish all three daily contracts (HUD, top right)',
    av: pr => tdyOpen(pr, 'season'), done: pr => !!(pr.daily && pr.daily.list && pr.daily.day === tdyToday() && pr.daily.list.every(c => c.done)),
    prog: pr => pr.daily && pr.daily.list ? `${pr.daily.list.filter(c => c.done).length}/${pr.daily.list.length}` : '' },
  { id: 'season', icon: '✦', col: '#ffd25a', name: 'Season points', how: 'Earn 60 Season points from fights today',
    av: pr => tdyOpen(pr, 'season') && typeof seasonState === 'function', done: pr => (seasonState(pr).kills || 0) >= 60,
    prog: pr => `${Math.min(60, seasonState(pr).kills || 0)}/60` },
  { id: 'farm', icon: '✿', col: '#b8ff8a', name: 'Farm order', how: 'Deliver the Farm Board’s order at home', ev: true,
    av: pr => typeof farmOrder === 'function' && ((pr.farm || []).some(P => P && P.crop) || ((pr.farmer && pr.farmer.lv) || 1) > 1) },
  { id: 'fish', icon: '~', col: '#8fd8ff', name: 'Gone fishing', how: 'Catch a fish (the lake by home, or a town’s water)', ev: true,
    av: pr => (pr.lv || 1) >= 3 && typeof catchFish === 'function' },
  { id: 'visitor', icon: '⌂', col: '#ffc9a8', name: 'House visitor', how: 'Visit a traveller resting in a town house',
    av: pr => (pr.lv || 1) >= 5 && typeof hvDone === 'function', done: pr => !!(pr.hvDone && pr.hvDone.day === tdyToday() && (pr.hvDone.keys || []).length) },
  { id: 'mail', icon: '✉', col: '#fff4d8', name: 'Read your mail', how: 'Open the mailbox beside your house and take what waits',
    av: (pr, game) => !!game && typeof mailCount === 'function' && mailCount(game) > 0, done: (pr, game) => !!game && typeof mailCount === 'function' && mailCount(game) === 0 },
  { id: 'pat', icon: '♥', col: '#ffb0c8', name: 'A pat for your partner', how: 'Click or tap your partner once today',
    av: pr => !!tdyPartner(pr), done: pr => pr.patDay === tdyToday() },
  { id: 'colour', icon: '◆', col: '#ffd0e8', name: 'Colour of the day', how: 'Wear today’s colour at the Stylist for a small gift',
    av: pr => (pr.lv || 1) >= 2 && typeof dayColourId === 'function', done: pr => pr.dayColour === tdyToday(),
    prog: () => { try { return STYLE_COLORS[dayColourId()].name; } catch (e) { return ''; } } },
  { id: 'errand', icon: '✧', col: '#ffd27a', name: 'A town errand', how: 'Carry something between neighbours in a town (Notice Board)',
    av: pr => (pr.lv || 1) >= 8 && typeof tlErrands === 'function',
    done: pr => { const S = pr.town && pr.town.errand; return !!(S && S.day === tdyToday() && (S.list || []).some(L => (L || []).some(e => e.state === 2))); } },
  { id: 'cellar', icon: '◉', col: '#e8c8a0', name: 'The Cellar', how: 'Take what has aged in your Cellar at home',
    av: pr => !!tdyHome(pr).rooms && !!tdyHome(pr).rooms.cellar, done: pr => tdyHome(pr).cellarDay === tdyToday() },
  { id: 'grandpa', icon: '☾', col: '#c8d8ff', name: 'Grandpa’s visit', how: 'Grandpa is at your table today: say hello',
    av: pr => !!pr.grandpa && tdyToday() % 2 === 0, done: pr => tdyHome(pr).gift === tdyToday() },
];
const tdyDef = id => TDY_LIST.find(d => d.id === id);
const tdySafe = (f, ...a) => { try { return f(...a); } catch (e) { return false; } };
// today's state: rolled at the first look of the day from what is open then
function tdyState(pr, game) {
  const today = tdyToday(); let S = pr.today3;
  if (!S || S.day !== today || !Array.isArray(S.ids)) {
    const open = TDY_LIST.filter(d => tdySafe(d.av, pr, game)).map(d => d.id), r = typeof rng === 'function' ? rng(today * 7349 + 11) : Math.random;
    for (let i = open.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [open[i], open[j]] = [open[j], open[i]]; }
    const keep = S && S.day === today && S.done ? S.done : {};
    S = pr.today3 = { day: today, ids: open.slice(0, 3), done: keep, bonus: false };
  }
  S.done = S.done || {};
  return S;
}
// a daily is done when its own record says so today, or when its event was heard today (ev: farm orders, fish)
function tdyIsDone(pr, game, d) {
  const S = tdyState(pr, game); if (S.done[d.id]) return true;
  if (d.done && tdySafe(d.done, pr, game)) { S.done[d.id] = true; return true; }
  return false;
}
const tdyMark = (game, id) => { const pr = game && game.profile; if (!pr) return; tdyState(pr, game).done[id] = true; };
const tdyCount = (pr, game) => { const S = tdyState(pr, game); return S.ids.filter(id => tdyDef(id) && tdyIsDone(pr, game, tdyDef(id))).length; };
const tdyBonusGold = pr => Math.round(TDY.bonusGold * ((typeof storyZone === 'function' ? storyZone(pr) : 0) + 1));
// the words added to the HUD's daily-contracts line (daily.js drawDailyTracker)
function tdyHudWord(game) {
  const pr = game && game.profile; if (!pr) return '';
  const S = tdyState(pr, game); if (!S.ids.length) return '';
  const n = tdyCount(pr, game); return n >= S.ids.length ? ' · Today ✔ ›' : ` · Today ${n}/${S.ids.length} ›`;
}
// once a second in the world: pay the bonus when the three are done
function tdyTick(game) {
  const pr = game.profile; if (!pr || !game.world) return;
  const now = performance.now(); if (now - (TDY.last || 0) < TDY.checkMs) return; TDY.last = now;
  const S = tdyState(pr, game); if (S.bonus || !S.ids.length) return;
  if (tdyCount(pr, game) < S.ids.length) return;
  S.bonus = true; const g = tdyBonusGold(pr);
  pr.coins = (pr.coins || 0) + TDY.bonusCoins; pr.gold = (pr.gold || 0) + g;
  game.toast(`✿ Today's three, all done: +${TDY.bonusCoins} summon coins · +${g} G. Rest well!`, TDY.col); game.save();
}
// events the page listens for
{ const base = deliverOrder; deliverOrder = game => { const pr = game.profile, F = pr && farmer(pr), was = F && F.order; const r = base(game); if (was && F.order !== was) tdyMark(game, 'farm'); return r; }; }
{ const base = catchFish; catchFish = (game, m, ...a) => { const r = base(game, m, ...a); tdyMark(game, 'fish'); return r; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const G = window.GAME; if (G && G.profile) tdySafe(tdyTick, G); return uw(dt); }; }

// ---------------------------------------------------------------- the page
function tdyMenu(back) { return { type: 'season', tdy: true, t: 0, cur: 0, fold: true, back: back || null }; }
function tdyOpenPage(game) { const back = game.menu || null; if (back) game.closeMenu(); game.openMenu(tdyMenu(back && back.type !== 'hub' ? back : null)); }
const tdyCardBox = i => { const C = TDY.card, x0 = TDY.page.x + (TDY.page.w - (3 * C.w + 2 * C.gap)) / 2; return { x: x0 + i * (C.w + C.gap), y: C.y, w: C.w, h: C.h }; };
const tdyOthers = (pr, game) => { const S = tdyState(pr, game); return TDY_LIST.filter(d => !S.ids.includes(d.id) && tdySafe(d.av, pr, game)); };
function tdyUpdate(game, m, dt) {
  m.t += dt; const k = navInput(), F = TDY.fold, B = TDY.close;
  const close = () => { game.closeMenu(); if (m.back) game.openMenu(m.back); };
  if (m.t < 150) return;
  if (k.back || hit('KeyP')) { close(); return; }
  if (k.u || k.d || k.l || k.r) m.cur = m.cur ? 0 : 1;
  if (clicked(F.x, F.y, F.w, F.h)) { m.fold = !m.fold; m.cur = 0; return; }
  if (clicked(B.x, B.y, B.w, B.h)) { close(); return; }
  if (k.ok || hit('Space')) { if (m.cur === 0) m.fold = !m.fold; else close(); }
}
function tdyDrawCard(pr, game, id, i, now) {
  const d = tdyDef(id), T = tdyCardBox(i); if (!d) return;
  const done = tdyIsDone(pr, game, d), cx = T.x + T.w / 2;
  const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, done ? '#2e3a26' : '#4a3a22'); g.addColorStop(1, '#22160e');
  ctx.fillStyle = g; rrect(ctx, T.x, T.y, T.w, T.h, 5); ctx.fill();
  ctx.strokeStyle = done ? '#8fffb0' : goldFrameGrad(T.y, T.h); ctx.lineWidth = 1.2; rrect(ctx, T.x + 0.5, T.y + 0.5, T.w - 1, T.h - 1, 5); ctx.stroke();
  text(d.icon, cx, T.y + 20, d.col, 16);
  drawPix(pixText(d.name.toUpperCase(), fontPx(9), 700, ['#ffffff', d.col, d.col], '#14100c'), cx, T.y + 42, 'center');
  const words = d.how.split(' '); let line = '', ys = T.y + 58; const out = [];
  for (const w of words) { const t2 = line ? line + ' ' + w : w; if (textW(t2, 7) > T.w - 16 && line) { out.push(line); line = w; } else line = t2; }
  if (line) out.push(line);
  out.slice(0, 3).forEach((s, j) => text(s, cx, ys + j * (10 + bigG() * 1.4), '#f0e6d2', 7));
  const p = d.prog ? tdySafe(d.prog, pr, game) : '';
  text(done ? '✔ Done today' : p ? `Today: ${p}` : 'Not yet today', cx, T.y + T.h - 10, done ? '#8fffb0' : '#ffe9a8', 7.5);
  if (done) drawLoginStamp({ x: T.x + T.w - 38, y: T.y + 4, w: 34, h: 34 });
}
function tdyDraw(game, m, now) {
  const pr = game.profile, S = tdyState(pr, game), n = tdyCount(pr, game), F = TDY.fold, B = TDY.close;
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle("TODAY'S THREE", VW / 2, 22, 17, now);
  drawIronFrame(TDY.frame); drawSlatePage(TDY.page);
  if (!S.ids.length) text('Nothing to pick today yet: the dailies open as you play', VW / 2, 110, '#e8e2cf', 8);
  S.ids.forEach((id, i) => tdyDrawCard(pr, game, id, i, now));
  const by = TDY.card.y + TDY.card.h + 14, g = tdyBonusGold(pr);
  const bText = S.bonus ? `✔ All three done: +${TDY.bonusCoins} summon coins and +${g} G were yours` : `Finish all three: +${TDY.bonusCoins} summon coins and +${g} G  ·  ${n}/${S.ids.length || 3}`;
  text(bText, VW / 2, by, S.bonus ? '#8fffb0' : '#ffd23f', 8);
  text('Everything else stays open: do as much or as little as you like', VW / 2, by + 12, '#c8d0e0', 7);
  // ALSO TODAY: folded away; Enter (or a click) opens it
  const rest = tdyOthers(pr, game), hov = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h, sel = m.cur === 0;
  ctx.fillStyle = hov || sel ? 'rgba(90,64,40,0.9)' : 'rgba(46,30,18,0.85)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill();
  ctx.strokeStyle = sel ? '#ffd860' : '#6a5440'; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
  text(`${m.fold ? '▸' : '▾'} ALSO TODAY (${rest.length}, optional)`, F.x + 10, F.y + F.h / 2 + 0.5, '#ffe9a8', 8, 'left');
  text(m.fold ? 'Enter: open' : 'Enter: fold', F.x + F.w - 10, F.y + F.h / 2 + 0.5, '#c8d0e0', 7, 'right');
  if (!m.fold) {
    const extra = [];
    if (tdyOpen(pr, 'season')) extra.push({ icon: '☀', col: '#ffd27a', name: 'Daily gift', done: !!(pr.login && pr.login.last === tdyToday()), p: 'step outside' });
    const all = [...rest.map(d => ({ icon: d.icon, col: d.col, name: d.name, done: tdyIsDone(pr, game, d), p: d.prog ? tdySafe(d.prog, pr, game) : '' })), ...extra];
    if (!all.length) text('Nothing else today', VW / 2, F.y + F.h + 14, '#9aa4b8', 7);
    all.slice(0, 10).forEach((e, i) => {
      const x = F.x + 10 + (i % 2) * (F.w / 2), y = F.y + F.h + 12 + Math.floor(i / 2) * 11;
      text(`${e.done ? '✔' : e.icon} ${e.name}${e.p && !e.done ? ` · ${e.p}` : ''}`, x, y, e.done ? '#8fffb0' : '#f0e6d2', 7, 'left');
    });
  }
  popupButton({ ...B, label: 'CLOSE', primary: m.cur === 1, col: TDY.col }, now);
  text('Enter: open or fold · arrows: choose · Esc / P: close · a new three tomorrow', VW / 2, TDY.frame.y + TDY.frame.h + 10, '#ffe9d8', 7.5);
}
{
  const us = updateSeason; updateSeason = (game, m, dt) => (m && m.tdy ? tdyUpdate(game, m, dt) : us(game, m, dt));
  const ds = drawSeason; drawSeason = (game, m, now) => (m && m.tdy ? tdyDraw(game, m, now) : ds(game, m, now));
}
// ---------------------------------------------------------------- the ways in
// 1. the HUD's daily-contracts line (daily.js keeps where it was drawn in DAILY.hud); the trackers move down in co-op (main.js)
function tdyHudRect(game) {
  const H = typeof DAILY === 'object' && DAILY.hud; if (!H || performance.now() - H.at > 250) return null;
  let dy = 0; try { dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) {}
  return { x: VW - 8 - H.w - 4, y: H.y + dy - 7, w: H.w + 8, h: 14 };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = G && G.scene === 'world' && !G.menu && G.profile && tdyHudRect(G);
    if (R && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; tdyOpenPage(G); return; }
    return uw(dt);
  };
}
// 2. the hub's TODAY panel (unlocks.js drawHubToday): a line for today's three, and a click on the panel opens the page
if (typeof HUB_TODAY_EXTRA === 'function') {
  const base = HUB_TODAY_EXTRA;
  HUB_TODAY_EXTRA = pr => { const rows = base(pr), G = window.GAME; try { const S = tdyState(pr, G); if (S.ids.length) rows.unshift([`✿ Today's three ${tdyCount(pr, G)}/${S.ids.length} (tap)`, TDY.col]); } catch (e) {} return rows; };
}
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (game.profile && typeof HUB_L === 'object') { const C = HUB_L.card; if (clicked(C.x, C.y + 242, C.w, 42)) { mouse.click = false; tdyOpenPage(game); return; } }
    return uh(game, m, dt);
  };
}
// 3. the pause menu's Journal (keyboard and gamepad)
if (typeof JOURNAL === 'object' && Array.isArray(JOURNAL) && !JOURNAL.some(o => o.id === 'today3')) {
  JOURNAL.unshift({ id: 'today3', title: "TODAY'S THREE", sub: "Three dailies picked for today, and what else is open", col: TDY.col });
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id === 'today3') { tdyOpenPage(game); return; } return jo(game, m, id); };
}

;
// ==== js/waitchip.js ====
'use strict';
// THE CALENDAR WAITS ON THE HUD (G10, batch 5, 2026-11-27; the user said "begin"): two level cards come only with real time,
// the Holy Goddess (her letter, a calendar month after the journey began) and the Moonwatch Warden (the weekly raid challenge
// cleared in 8 different weeks). Until now only the Soul Altar showed how far along they were. While such a wait is running,
// a small calm chip sits under the right-hand trackers ("✧ Holy Goddess · 12 days", "☾ Moonwatch 3/8 weeks"); a click or tap
// opens the Soul Altar on that card, and Esc there comes straight back to the world.
// It waits for SEASON & DAILY (Lv 6) like the daily contracts, so a brand-new hero's screen stays clear. Nothing is saved.
const WCHIP = { col: '#c9a8ff', h: 13, gapBelow: 5, rect: null, at: 0 };
function wchipLines(pr) {
  if (!pr || typeof soulAltarPaths !== 'function' || (typeof unlocked === 'function' && !unlocked(pr, 'season'))) return [];
  const own = t => typeof hsOwned === 'function' && hsOwned(pr, t), mk = pr.mailKeys || {}, out = [];
  if (pr.hsStart && !own('holy') && !mk.holyGoddess && typeof saltHolyDue === 'function') {
    const left = saltHolyDue(pr.hsStart) - Date.now();
    if (left > 0) out.push({ t: 'holy', s: `✧ Holy Goddess · ${saltLeft(left)}` });
  }
  const n = pr.wrWeeks || 0;
  if (n > 0 && n < 8 && !own('moon') && !mk.moonWarden) out.push({ t: 'moon', s: `☾ Moonwatch ${n}/8 weeks` });
  return out;
}
const wchipShown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.world.rift && game.world.rift.tower));   // (not over the Abyss Tower's signs)
// the band's lowest line: drawQuestTrackerLines writes through text() (gathered by drawQuestTracker), so the y of each line is seen here
{
  const base = drawQuestTrackerLines;
  drawQuestTrackerLines = (game, now) => {
    const t0 = text; let low = -Infinity;
    text = (...a) => { if (a[2] != null && a[0]) low = Math.max(low, a[2]); return t0(...a); };
    try { return base(game, now); } finally { text = t0; WCHIP.low = low; }
  };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    WCHIP.low = -Infinity; const r = base(game, now);
    try {
      const L = wchipShown(game) ? wchipLines(game.profile) : []; if (!L.length) { WCHIP.rect = null; return r; }
      const label = L.map(e => e.s).join('  ·  '), w = Math.ceil(textW(label, 7)) + 14;
      let y = Math.max(26, (isFinite(WCHIP.low) ? WCHIP.low : 20) + 8 + WCHIP.gapBelow);
      if (typeof hmailPillShown === 'function' && hmailPillShown(game) && y < HMAIL.pill.y + 16) y = HMAIL.pill.y + 16;   // (clear of the ✉ Mail pill, housemail.js)
      const P = { x: VW - 6 - w, y, w, h: WCHIP.h };
      hudPill(P, WCHIP.col, label, '#efe4ff');
      // (in co-op main.js draws the trackers moved down; the same offset, for the click box)
      let dy = 0; try { dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) {}
      WCHIP.rect = { x: P.x, y: P.y + dy, w: P.w, h: P.h, t: L[0].t }; WCHIP.at = performance.now();
    } catch (e) { WCHIP.rect = null; }
    return r;
  };
}
// the click: the Soul Altar on that card; Esc there goes back to the world (not to the Raid board)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, R = WCHIP.rect;
    if (R && wchipShown(G) && performance.now() - WCHIP.at < 250 && clicked(R.x, R.y, R.w, R.h) && typeof soulAltarMenu === 'function') {
      mouse.click = false; const m = soulAltarMenu(), i = SALT.order.indexOf(R.t); if (i >= 0) m.cur = i; m.wchip = true; G.openMenu(m); return;
    }
    return uw(dt);
  };
  const us = updateSoulAltar;
  updateSoulAltar = (game, m, ...a) => {
    if (m && m.wchip) { const k = navInput(); if (k.back) { game.closeMenu(); return; } }
    return us(game, m, ...a);
  };
}

;
// ==== js/luxhome.js ====
'use strict';
// LATE-GAME GOLD SINKS, ALL COSMETIC (G7, batch 5, 2026-11-27; the user said "begin"). Nothing here changes power: it is
// what a rich hero can spend gold on to make home theirs. All of it lives in the Home Catalogue (the book by the wall,
// homelife.js) and uses the game's own art, recoloured the Soul Frames way (soulframes.js: a CSS filter, baked once):
//   BUY       three furniture SETS of late pieces, 50,000 to 500,000 G (Moonlit, Rose Gold and Jade; Jade after the Frost
//             Guardian). Each is an existing piece in a new colour. Comfort is modest (Well Rested is capped anyway).
//   ROOMS     three more HOUSE STYLES (floor, walls and rug from the house's own tiles, in new pairings), bought once
//             (pr.home.styles), then picked at the wardrobe like the four free ones. Unbought ones are skipped there.
//   OUTFITS   partner outfits: a dye for your partner's clothes (pr.outfits owned, pr.partner.outfit worn), painted once
//             onto their sprite sheet the way the hero's Stylist colours are (style.js pixelPart / applyColor). Co-op
//             friends see the partner's usual colours (the outfit is not sent).
//   FESTIVAL  the festival stall: each season week (Frost, Ember, Storm, Gale) brings two decorations in that week's colour
//             that can only be bought that week. Bought pieces stay yours for good.
// Saved fields (all optional, old saves simply have none): pr.home.styles, pr.outfits, pr.partner.outfit.
const LUX = { cache: {}, col: '#ffd27a',
  f: {
    moon: 'sepia(0.6) hue-rotate(180deg) saturate(0.8) brightness(1.15)', rose: 'sepia(0.6) hue-rotate(300deg) saturate(1.3) brightness(1.05)',
    jade: 'sepia(0.7) hue-rotate(95deg) saturate(1.3)', frost: 'sepia(0.6) hue-rotate(170deg) saturate(0.6) brightness(1.25)',
    ember: 'sepia(0.7) hue-rotate(-20deg) saturate(1.8)', storm: 'sepia(0.6) hue-rotate(230deg) saturate(1.2)', gale: 'sepia(0.6) hue-rotate(70deg) saturate(1.1) brightness(1.1)',
  } };
// id, name, filter, art (n: frames), gold, comfort; set: its set's name; fest: the season week it is sold in (0-3)
const LUX_DECOR = [
  { id: 'lux_mlamp', name: 'Moonlit Lamp', fx: 'moon', art: '034:0', gold: 50000, set: 'Moonlit' },
  { id: 'lux_mpillar', name: 'Moonlit Pillar', fx: 'moon', art: '034:1', gold: 60000, set: 'Moonlit' },
  { id: 'lux_mbanner', name: 'Moonlit Banner', fx: 'moon', art: '038', n: 10, ms: 130, gold: 90000, set: 'Moonlit' },
  { id: 'lux_mseat', name: 'Moonlit Seat', fx: 'moon', art: '039:0', gold: 140000, set: 'Moonlit' },
  { id: 'lux_mfount', name: 'Moonlit Fountain', fx: 'moon', art: '032:2', gold: 220000, set: 'Moonlit' },
  { id: 'lux_rorb', name: 'Rose Gold Orb', fx: 'rose', art: '035:1', gold: 75000, set: 'Rose Gold' },
  { id: 'lux_rthrone', name: 'Rose Gold Throne', fx: 'rose', art: '039:1', gold: 160000, set: 'Rose Gold' },
  { id: 'lux_rstatue', name: 'Rose Gold Statue', fx: 'rose', art: '037:0', gold: 200000, set: 'Rose Gold' },
  { id: 'lux_rpool', name: 'Rose Gold Pool', fx: 'rose', art: '032:1', gold: 260000, set: 'Rose Gold', flat: true, s: 0.7 },
  { id: 'lux_jbench', name: 'Jade Bench', fx: 'jade', art: '034:4', gold: 100000, set: 'Jade', late: true },
  { id: 'lux_jstatue', name: 'Jade Statue', fx: 'jade', art: '037:0', gold: 300000, set: 'Jade', late: true },
  { id: 'lux_jdemon', name: 'Jade Demon Head', fx: 'jade', art: '061', n: 2, ms: 500, gold: 500000, set: 'Jade', late: true },
  { id: 'lux_flamp', name: 'Frost Lantern', fx: 'frost', art: '034:0', gold: 60000, fest: 0 },
  { id: 'lux_ffount', name: 'Frost Fountain', fx: 'frost', art: '032:2', gold: 120000, fest: 0 },
  { id: 'lux_ecaul', name: 'Ember Cauldron', fx: 'ember', art: '020', n: 4, ms: 180, gold: 60000, fest: 1 },
  { id: 'lux_ebanner', name: 'Ember Banner', fx: 'ember', art: '038', n: 10, ms: 130, gold: 120000, fest: 1 },
  { id: 'lux_sorb', name: 'Storm Orb', fx: 'storm', art: '035:1', gold: 60000, fest: 2 },
  { id: 'lux_spillar', name: 'Storm Pillar', fx: 'storm', art: '034:1', gold: 120000, fest: 2 },
  { id: 'lux_gfan', name: 'Gale Fan', fx: 'gale', art: '071', n: 4, ms: 110, gold: 60000, fest: 3 },
  { id: 'lux_gbush', name: 'Gale Bush', fx: 'gale', art: '034:6', gold: 120000, fest: 3 },
];
// into the catalogue: a "lux:<filter>:<art>" key, with frame aliases so every existing drawing path finds the frame
for (const L of LUX_DECOR) {
  const key = `lux:${L.fx}:${L.art}`;
  if (L.n) for (let i = 0; i < L.n; i++) HA.frames[`${key}:${i}`] = HA.frames[`${L.art}:${i}`]; else HA.frames[key] = HA.frames[L.art];
  const d = { id: L.id, name: L.name, art: key, n: L.n, ms: L.ms, gold: L.gold, comfort: 6, flat: L.flat, s: L.s, lux: L };
  if (L.late) d.need = needZone(3, 'Frost');
  if (!decorOf(L.id)) HOME_DECOR.push(d);
}
// a frame in a lux colour: baked once into its own little canvas, then drawn like the plain one
function luxFrame(key) {
  if (LUX.cache[key]) return LUX.cache[key];
  const i = key.indexOf(':', 4), fid = key.slice(4, i), real = key.slice(i + 1), r = HA.frames[real], im = img(HA.img);
  if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d');
  g.filter = LUX.f[fid] || 'none'; g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  return (LUX.cache[key] = { c, r });
}
{
  const base = drawHomeArt;
  drawHomeArt = (key, x, y, s = 1, ground = false) => {
    if (typeof key !== 'string' || key.slice(0, 4) !== 'lux:') return base(key, x, y, s, ground);
    const F = luxFrame(key); if (!F) return; const r = F.r;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(F.c, Math.round(x + r[4] * s), Math.round(y + (ground ? -r[3] / 2 * s : r[5] * s)), r[2] * s, r[3] * s);
  };
}
// the catalogue row's little picture, in its colour
const luxRowDraw = d => (x, y) => { const F = luxFrame(d.n ? `${d.art}:0` : d.art); if (!F) return; const r = F.r, s = Math.min(1, 20 / r[2], 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(F.c, x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };

// ---------------------------------------------------------------- house styles (ROOMS tab, then the wardrobe)
const LUX_STYLES = [
  { id: 'moonstone', name: 'Moonstone Hall', floor: 33, wall: 38, rug: 2, gold: 50000 },
  { id: 'harvest', name: 'Harvest Loft', floor: 44, wall: 37, rug: 21, gold: 80000 },
  { id: 'teahouse', name: 'Lantern Teahouse', floor: 57, wall: 18, rug: 12, gold: 120000 },
];
for (const S of LUX_STYLES) {
  if (HOME_STYLES.some(x => x.lux === S.id)) continue;
  const i = HOME_STYLES.length, H = { name: S.name, floor: S.floor, wall: S.wall, rug: S.rug, lux: S.id, gold: S.gold };
  HOME_STYLES.push(H); WG_MAPS['home_s' + i] = buildHomeMap(H); HOME_LAYOUTS.push('home_s' + i);
}
const luxStyleOwned = (pr, i) => { const S = HOME_STYLES[i]; return !!S && (!S.lux || !!(homeBits(pr).styles || {})[S.lux]); };
{
  const base = updateWardrobe;
  updateWardrobe = (game, m, ...a) => {
    const pr = game.profile, H = homeOf(pr), rows = wardrobeRows(pr), r = rows[m.cur], N = HOME_LAYOUTS.length;
    const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0, ok = hit(...KEYS_OK);
    if (r && r.k === 'layout' && (lr || ok)) {   // (the wardrobe steps by one: start it one short of the next style you own)
      const step = lr || 1; let t = H.layout || 0;
      for (let k = 0; k < N; k++) { t = (t + step + N) % N; if (luxStyleOwned(pr, t)) break; }
      H.layout = (t - step + N) % N;
    }
    return base(game, m, ...a);
  };
  const wr = wardrobeRows;
  wardrobeRows = pr => wr(pr).map(r => {
    if (r.k !== 'layout') return r;
    const H = homeOf(pr), own = HOME_STYLES.map((S, i) => i).filter(i => luxStyleOwned(pr, i)), at = own.indexOf(H.layout || 0);
    return { ...r, name: `Style: ${(HOME_STYLES[H.layout] || HOME_STYLES[0]).name} (${at + 1} of ${own.length})`, sub: own.length > 4 ? r.sub : `${r.sub} · more in the Home Catalogue` };
  });
}

// ---------------------------------------------------------------- partner outfits (OUTFITS tab)
const LUX_OUTFITS = [
  { id: 'moonlit', name: 'Moonlit Coat', swatch: '#d8e8ff', h: 212, s: 0.35, l: 1.25, gold: 80000 },
  { id: 'rose', name: 'Rose Silk', swatch: '#ff9ac8', h: 335, s: 0.85, l: 1.1, gold: 120000 },
  { id: 'jade', name: 'Jade Robe', swatch: '#5ae0a8', h: 155, s: 0.8, l: 0.95, gold: 160000 },
  { id: 'velvet', name: 'Midnight Velvet', swatch: '#6a5ab0', h: 255, s: 0.6, l: 0.62, gold: 220000 },
  { id: 'festgold', name: 'Festival Gold', swatch: '#ffc83c', h: 44, s: 1.0, l: 1.08, gold: 320000 },
];
const luxOutfit = id => LUX_OUTFITS.find(o => o.id === id) || null;
// the clothes (style.js pixelPart 'outfit') take the dye; skin and the blond hair stay. Painted once per sheet and outfit.
const LUX_DYED = new WeakMap();
function luxDye(src, O) {
  if (!src) return src; let M = LUX_DYED.get(src); if (!M) { M = {}; LUX_DYED.set(src, M); } if (M[O.id]) return M[O.id];
  try {
    const c = document.createElement('canvas'); c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height; if (!c.width || !c.height) return src;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0); const D2 = g.getImageData(0, 0, c.width, c.height), px = D2.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (pixelPart(h, s, l) !== 'outfit') continue; const rgb = applyColor(h, s, l, O); if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
    }
    g.putImageData(D2, 0, 0); return (M[O.id] = c);
  } catch (e) { return src; }
}
{
  const base = partnerBank;
  partnerBank = (...a) => {
    const b = base(...a);
    try {
      const G = window.GAME, P = G && G.profile && partnerOf(G.profile), O = P && P.outfit && luxOutfit(P.outfit);
      if (O && a.length >= 2 && a[0] === P.id && (a[1] === P.paint || (G.menu && G.menu.type === 'pstyle'))) b.canvas = luxDye(b.canvas, O);
    } catch (e) {}
    return b;
  };
}

// ---------------------------------------------------------------- the catalogue's new tabs and rows
DECOR_TABS.push('OUTFITS', 'FESTIVAL');
const LUX_TAB = { outfits: DECOR_TABS.indexOf('OUTFITS'), fest: DECOR_TABS.indexOf('FESTIVAL') };
const luxWeek = pr => { try { return seasonWeekNo(seasonState(pr)); } catch (e) { return 0; } };
const luxSwatch = col => (x, y) => { ctx.fillStyle = col; rrect(ctx, x - 7, y - 7, 14, 14, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - 6.5, y - 6.5, 13, 13, 3); ctx.stroke(); };
function luxRows(pr, m) {
  const H = homeBits(pr), gold = pr.gold || 0;
  if (m.tab === LUX_TAB.outfits) {
    const P = partnerOf(pr), on = P && !P.dead ? P.outfit || null : null, own = pr.outfits || {};
    return [{ outfit: null, draw: luxSwatch('#7a6450'), name: 'Their own clothes', sub: P && !P.dead ? `${P.name} as they came · colours still at the Stylist` : 'No partner with you just now', right: on ? 'WEAR' : 'WORN', rightCol: on ? '#8fffb0' : '#ffd23f' },
      ...LUX_OUTFITS.map(O => ({ outfit: O.id, draw: luxSwatch(O.swatch), name: O.name, sub: own[O.id] ? 'Yours: Enter to wear it' : 'A dye for your partner’s clothes (looks only)', right: own[O.id] ? (on === O.id ? 'WORN' : 'WEAR') : fmtG(O.gold), rightCol: own[O.id] ? (on === O.id ? '#ffd23f' : '#8fffb0') : gold >= O.gold ? '#ffd23f' : '#ff8a8a' }))];
  }
  const wk = luxWeek(pr), W = (typeof SEASON_WEEKS === 'object' && SEASON_WEEKS[wk]) || { name: 'This week', col: '#ffe9a8' };
  return [{ info: true, icon: homeIcon(22), name: `The festival stall · ${W.name}`, sub: 'New wares each season week; what you buy stays yours', col: W.col },
    ...HOME_DECOR.filter(d => d.lux && d.lux.fest === wk).map(d => ({ d, draw: luxRowDraw(d), name: d.name, sub: `${W.name} only · Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: fmtG(d.gold), rightCol: gold >= d.gold ? '#ffd23f' : '#ff8a8a' }))];
}
{
  const base = decorRows;
  decorRows = (pr, m) => {
    if (m.tab === LUX_TAB.outfits || m.tab === LUX_TAB.fest) return luxRows(pr, m);
    let rows = base(pr, m);
    if (m.tab === 0) rows = rows.filter(r => !(r.d && r.d.lux && r.d.lux.fest != null)).map(r => r.d && r.d.lux ? { ...r, draw: luxRowDraw(r.d), sub: `${r.d.lux.set} set · ${r.sub}` } : r);
    else if (m.tab === 1) rows = rows.map(r => r.d && r.d.lux ? { ...r, draw: luxRowDraw(r.d) } : r);
    else if (m.tab === 2) {
      const own = homeBits(pr).styles || {};
      rows = [...rows, ...HOME_STYLES.filter(S => S.lux).map(S => ({ style: S.lux, icon: ITEM2_BASE + 979, name: `House style: ${S.name}`, sub: own[S.lux] ? 'Yours: pick it at the wardrobe' : 'New floor, walls and rug for the house (looks only)', right: own[S.lux] ? 'OWNED' : fmtG(S.gold), rightCol: own[S.lux] ? '#ffd23f' : (pr.gold || 0) >= S.gold ? '#8fffb0' : '#ff8a8a' }))];
    }
    return rows;
  };
}
function luxAct(game, m, r) {
  const pr = game.profile, H = homeBits(pr);
  if (r.info) return;
  if (r.style) {
    H.styles = H.styles || {}; if (H.styles[r.style]) { game.toast('Already yours: pick it at the wardrobe', '#c9c1a8'); return; }
    const S = HOME_STYLES.find(x => x.lux === r.style); if ((pr.gold || 0) < S.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= S.gold; H.styles[r.style] = true; game.toast(`${S.name} is yours: pick it at the wardrobe`, LUX.col); game.save(); return;
  }
  if (r.d) {
    if ((pr.gold || 0) < r.d.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= r.d.gold; H.stock[r.d.id] = (H.stock[r.d.id] || 0) + 1; game.toast(`Bought ${r.d.name}: open PLACE to set it down`, '#ffd27a'); game.save(); return;
  }
  if (m.tab !== LUX_TAB.outfits) return;
  const P = partnerOf(pr), own = pr.outfits = pr.outfits || {};
  if (r.outfit && !own[r.outfit]) {
    const O = luxOutfit(r.outfit); if ((pr.gold || 0) < O.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
    pr.gold -= O.gold; own[O.id] = true; game.toast(`${O.name} bought`, LUX.col);
  }
  if (!P || P.dead) { game.toast('No partner with you to wear it (it waits for them)', '#c9c1a8'); game.save(); return; }
  P.outfit = r.outfit || null; game.save();
  if (typeof partnerRefit === 'function' && game.world && game.world.actors.some(a => a.heroPartner)) partnerRefit(game);
  game.toast(r.outfit ? `${P.name} wears the ${luxOutfit(r.outfit).name}` : `${P.name} is back in their own clothes`, HERO_P.col);
}
{
  const base = updateDecor;
  updateDecor = (game, m, ...a) => {
    const pr = game.profile, rows = decorRows(pr, m), r = rows[m.cur];
    // (on ROOMS, a step and Enter in one frame could land base's Enter on a style row it does not know: that Enter waits)
    if (m.tab === 2) { const k = navInput(); if ((k.u || k.d) && k.ok) consume(...KEYS_OK); }
    if (m.tab !== LUX_TAB.outfits && m.tab !== LUX_TAB.fest && !(m.tab === 2 && r && r.style)) return base(game, m, ...a);
    const nav = panelNav(m, rows.length, DECOR_TABS.length); if (nav.back) { game.closeMenu(); return; }
    const r2 = decorRows(pr, m)[m.cur]; if (!nav.ok || !r2) return;
    luxAct(game, m, r2);
  };
}

;
// ==== js/wildfish.js ====
'use strict';
// K3 (batch 5, 2026-11-27): FISHING OUT IN THE WILDS. Two anglers sit in the zones themselves, each with a water of its own,
// eleven fish of its own and its own page in the Fish Book, fished in the same window as the towns' waters (townlife.js):
//   TWILIGHT GROVE   Night Angler Wren, on a shore of the grove's river woods: FIREFLY FISHING. The grove's fish only rise
//                    from dusk to dawn (the game's own clock, daynight.js); by day Wren says to come back at dusk.
//   SKYREACH ISLES   Cloud Angler Pell, at the foot of an island where the land ends in open sky: CLOUD FISHING, the line
//                    dropped off the cloud edge.
// Each spot is found once per world from the world seed (the same place every visit): open ground, no tree or rock over it, and
// water (or sky) right below. Enter beside the angler (the Wilds' talk key, as for the wells and travellers). The fish are cells
// of the fish sheet ('Critters of Yonder - Gone Fishing' by Ajiyuu) in new colours, as the oasis fish are (FISH_ART).
// Nothing new is saved: catches go into the Fish Book (pr.town.fish) like any other.
const ZFISH = { near: 34, tell: 120, spots: [
  { zone: 1, key: 'grove', npc: '110', name: 'Night Angler Wren', kind: 'water' },
  { zone: 2, key: 'clouds', npc: '113', name: 'Cloud Angler Pell', kind: 'sky' },
] };
// the two waters' fish ([name, rarity, gold]) and their art ([sheet row, cell, colour filter]); each rarity has at least one fish
{
  const add = (rows, art) => {
    const t = FISH.length;
    FISH.push(rows.map(([name, rar, gold], k) => ({ id: `${t}.${k}`, name, rar, gold })));
    art.forEach((A, k) => { FISH_ART[`${t}.${k}`] = A; });
    return t;
  };
  ZFISH.grove = add(
    [['Dusk Minnow', 0, 30], ['Mossback Chub', 0, 35], ['Firefly Dace', 0, 40], ['Lantern Loach', 1, 120], ['Owl-Eye Perch', 1, 140], ['Shadow Bream', 1, 160],
     ['Glowworm Eel', 2, 400], ['Moonscale Trout', 2, 450], ['Wisp Pike', 3, 1000], ['Starlit Koi', 3, 1200], ['The Grove Dreamer', 4, 3000]],
    [[1, 1, 'hue-rotate(30deg) saturate(1.2) brightness(0.95)'], [0, 0, 'hue-rotate(60deg) saturate(1.3)'], [1, 3, 'hue-rotate(-120deg) saturate(1.6) brightness(1.2)'],
     [0, 8, 'hue-rotate(40deg) saturate(1.8) brightness(1.5)'], [0, 1, 'hue-rotate(200deg) saturate(1.1)'], [1, 7, 'hue-rotate(220deg) saturate(0.8) brightness(0.8)'],
     [1, 8, 'hue-rotate(110deg) saturate(1.6) brightness(1.2)'], [0, 3, 'saturate(0.3) brightness(1.35)'], [1, 10, 'hue-rotate(180deg) saturate(1.4) brightness(1.25)'],
     [0, 10, 'hue-rotate(210deg) saturate(1.4) brightness(1.15)'], [1, 11, 'hue-rotate(60deg) saturate(1.5) brightness(1.2)']]);
  ZFISH.clouds = add(
    [['Cloud Minnow', 0, 45], ['Puff Gudgeon', 0, 50], ['Breeze Dace', 0, 55], ['Skylark Trout', 1, 160], ['Mist Herring', 1, 180], ['Lavender Carp', 1, 200],
     ['Gale Flounder', 2, 520], ['Sunwing Flyer', 2, 600], ['Rainbow Glider', 3, 1400], ['Storm Pike', 3, 1600], ['The Sky Whale', 4, 4500]],
    [[1, 0, 'saturate(0.25) brightness(1.5)'], [1, 1, 'saturate(0.5) brightness(1.4)'], [1, 3, 'hue-rotate(20deg) saturate(0.7) brightness(1.3)'],
     [0, 3, 'hue-rotate(180deg) saturate(1.1) brightness(1.25)'], [1, 4, 'saturate(0.4) brightness(1.45)'], [0, 5, 'hue-rotate(-70deg) saturate(0.9) brightness(1.15)'],
     [1, 2, 'saturate(0.3) brightness(1.6)'], [0, 11, 'sepia(0.5) saturate(2) hue-rotate(-5deg) brightness(1.3)'], [1, 9, 'hue-rotate(120deg) saturate(1.6) brightness(1.2)'],
     [1, 10, 'hue-rotate(200deg) saturate(0.8) brightness(1.1)'], [1, 7, 'hue-rotate(180deg) saturate(0.6) brightness(1.6)']]);
  // the scenes: a moonlit river under dark trees; open sky with cloud banks and a lavender stone pier
  FISH_LOOK[ZFISH.grove] = { sky: ['#1a1838', '#3a3670'], hill: '#262a48', tree: '#1c3436', tree2: '#264446', water: ['#3a5a8a', '#2e4a7a', '#243c68', '#1c3058', '#152548', '#0e1a38'], band: 'rgba(190,210,255,0.35)', pad: ['#2a5a3a', '#4a8a5a', '#163a24'], flower: ['#e8d8ff', '#fff0a0'], reed: ['#3a5a3a', '#4a6a40'], head: '#4a3a24', wood: ['#4a3420', '#33220f', '#6a4a2a'] };
  FISH_LOOK[ZFISH.clouds] = { sky: ['#8ccaf6', '#e4f4ff'], hill: '#ffffff', tree: '#e4ecff', tree2: '#cfdcf8', water: ['#f4f8ff', '#e2ecfc', '#cddcf6', '#b4c8ee', '#9cb4e4', '#86a0d8'], band: 'rgba(255,255,255,0.75)', pad: ['#ffffff', '#ffffff', '#c8d4f0'], flower: null, reed: ['#b0a0d0', '#d0c4ec'], head: '#8a7ab0', wood: ['#6a5a7a', '#4a3e5a', '#8a7a9a'] };
  FISH_FRAME[ZFISH.grove] = ['#e8f8b0', '#6a8ad8']; FISH_FRAME[ZFISH.clouds] = ['#ffffff', '#9ab8f0'];
  FISH_TITLE[ZFISH.grove] = 'FIREFLY FISHING'; FISH_TITLE[ZFISH.clouds] = 'CLOUD FISHING';
  // their Fish Book pages (townlife.js FISH_BOOK_TABS), in the zones' own colours
  FISH_BOOK_TABS[ZFISH.grove] = { name: 'Grove', frame: { top: '#e0d8ff', bot: '#6a6ac8', fill: '#161428' } };
  FISH_BOOK_TABS[ZFISH.clouds] = { name: 'Clouds', frame: { top: '#ffffff', bot: '#8ab0e8', fill: '#1c2238' } };
}
// the grove's fish bite from dusk to dawn
const zfBiting = () => nightNow() > 0;
function zfMenu(S) { const m = fishMenu(0); m.town = null; m.set = ZFISH[S.key]; m.zfish = S.key; return m; }

// ---- finding each spot (once per world, from the world seed)
const zfOpen = (w, x, y) => mapReach(w.map, x, y) && !w.blocked(x, y) && !w.blocked(x - 10, y) && !w.blocked(x + 10, y) && !w.blocked(x, y - 8);
// nothing drawn over the spot or just behind it: no tree, rock or well
function zfClear(w, x, y) {
  for (const o of w.objects) {
    if (o.remove || Math.abs(o.x - x) > 200) continue;
    const r = objRec(o.bank, o.fi); if (!r) continue;
    const ox = o.x + r[4], oy = o.y + r[5];
    if (ox < x + 20 && ox + r[2] > x - 20 && oy < y + 12 && oy + r[3] > y - 36) return false;
  }
  return true;
}
// a sky cell of an island map (worldgen.js skyify lays open sky as tile 1)
function zfSky(R, tx, ty) {
  const M = MAPS[R.map]; if (!M || R.tileset !== ISLES.ts) return false;
  const lx = tx - R.ox, ly = ty - R.oy; if (lx < 0 || ly < 0 || lx >= M.w || ly >= M.h) return false;
  return ((M.ground[ly * M.w + lx] & 0xff) - 1) === 1;
}
function zfSpotIn(w, R, S, r) {
  const cells = []; for (let ty = R.oy + 3; ty < R.oy + R.h - 3; ty++) for (let tx = R.ox + 3; tx < R.ox + R.w - 3; tx++) cells.push([tx, ty]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
  const P = (tx, ty) => [tx * T + 8, ty * T + 8], wet = (tx, ty) => !mapReach(w.map, ...P(tx, ty)) && waterAtPx(...P(tx, ty));
  for (const [tx, ty] of cells) {
    const [x, y] = P(tx, ty);
    if (S.kind === 'sky') {
      // the foot of an island: open ground here and either side, the rim below, then open sky
      if (mapReach(w.map, x, y + 16) || mapReach(w.map, x - 16, y + 16) || mapReach(w.map, x + 16, y + 16)) continue;
      if (!(zfSky(R, tx, ty + 2) || zfSky(R, tx, ty + 3)) || !(zfSky(R, tx - 1, ty + 2) || zfSky(R, tx - 1, ty + 3)) || !(zfSky(R, tx + 1, ty + 2) || zfSky(R, tx + 1, ty + 3))) continue;
      if (!zfOpen(w, x, y) || !zfOpen(w, x - 16, y) || !zfOpen(w, x + 16, y) || inTown(x) || !zfClear(w, x, y)) continue;
      return { x, y, dir: 2, R };
    }
    // a shore: water below (two deep, three wide), or to one side
    let dir = -1;
    if (wet(tx, ty + 1) && wet(tx, ty + 2) && wet(tx - 1, ty + 1) && wet(tx + 1, ty + 1)) dir = 2;
    else if (wet(tx + 1, ty) && wet(tx + 2, ty) && wet(tx + 1, ty - 1) && wet(tx + 1, ty + 1)) dir = 1;
    else if (wet(tx - 1, ty) && wet(tx - 2, ty) && wet(tx - 1, ty - 1) && wet(tx - 1, ty + 1)) dir = 3;
    if (dir < 0 || !zfOpen(w, x, y) || inTown(x) || !zfClear(w, x, y)) continue;
    if (dir === 2 ? !(zfOpen(w, x - 16, y) || zfOpen(w, x + 16, y)) : !(zfOpen(w, x, y - 16) || zfOpen(w, x, y + 16))) continue;
    return { x, y, dir, R };
  }
  return null;
}
function zfFind(w, S) {
  const r = rng(hashStr(`zfish${S.key}${WORLD_SEED}`)), regs = zoneRegions(S.zone).filter(R => !R.subOf);
  const order = regs.map(R => ({ R, k: r() })).sort((a, b) => a.k - b.k).map(q => q.R);
  for (const R of order) { const at = zfSpotIn(w, R, S, r); if (at) return at; }
  return null;
}
function zfPlace(w) {
  if (w.zfPut || !w.overworld || w.interior || w.cave || w.rift || !w.map || !w.map.reach) return; w.zfPut = true;
  for (const S of ZFISH.spots) {
    if (!D.npcs[S.npc]) continue;
    let at = null; try { at = zfFind(w, S); } catch (e) { console.warn('wildfish: no spot', e); }
    if (!at) continue;
    const a = baseActor('npc', 2, at.x, at.y);
    Object.assign(a, { npc: S.npc, label: S.name, h: 26, home: { x: at.x, y: at.y }, dir: at.dir, ai: { t: 0, still: true }, zfish: S.key });
    w.actors.push(a);
  }
}
// (placed after the wild wells go down, so a well never lands on an angler: wellquest.js wellsPlace)
{ const base = wellTick; wellTick = (game, w) => { const r = base(game, w); zfPlace(w); return r; }; }
const zfNear = (w, d0 = ZFISH.near) => { const p = w.player; let best = null, bd = d0; for (const a of w.actors) if (a.zfish && !a.remove) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } } return best; };

// ---- Enter beside an angler (main.js asks wellLuck in the Wilds)
function zfTalk(game, w) {
  if (!w.overworld || w.interior) return false;
  const a = zfNear(w); if (!a) return false;
  const S = ZFISH.spots.find(q => q.key === a.zfish); if (!S || ZFISH[S.key] == null) return false;
  if (S.key === 'grove' && !zfBiting()) { game.openDialog(a.label, 'Nothing bites in the grove by daylight. Come back at dusk, when the fireflies come out. The fish rise to look at them.', null); return true; }
  game.openDialog(a.label, S.key === 'grove' ? 'Sit, sit. Mind the fireflies, they like the float. The fish here only wake after dark, and they are curious.' : 'Drop the line over the edge, all the way down into the cloud. Things swim in there. Do not ask me how.', null);
  game.menu.onDone = () => game.openMenu(zfMenu(S));
  return true;
}
{ const base = wellLuck; wellLuck = (game, w) => zfTalk(game, w) || base(game, w); }

// ---- the grove's fish wait for the dark
{
  const base = updateFish;
  updateFish = (game, m, dt) => { if (m.zfish === 'grove' && m.st === 'wait' && !zfBiting()) m.t = 0; return base(game, m, dt); };
}
// the fishing window: fireflies over the grove's water (and a word when dawn comes while you sit)
{
  const base = drawFish;
  drawFish = (game, m, now) => {
    base(game, m, now);
    if (m.zfish !== 'grove') return;
    const W = 400, x0 = VW / 2 - W / 2, wx = x0 + 18, wy = VH / 2 - 125 + 40, ww = W - 36 - (m.st === 'reel' ? 58 : 0), wh = 128;
    ctx.save(); ctx.beginPath(); rrect(ctx, wx, wy, ww, wh, 6); ctx.clip();
    if (m.st !== 'done') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const t = now / 1000, blink = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7); if (blink < 0.3) continue;
        const x = wx + ((((i * 53 + Math.sin(t * 0.4 + i) * 30 + t * 6 * (i % 2 ? 1 : -1)) % ww) + ww) % ww), y = wy + 18 + ((i * 37) % 70) + Math.sin(t * 0.7 + i * 2) * 8;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, `rgba(220,255,140,${0.45 * blink})`); g.addColorStop(1, 'rgba(220,255,140,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.fillStyle = `rgba(248,255,190,${blink})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    ctx.restore();
    if (!zfBiting() && m.st === 'wait') { ctx.fillStyle = 'rgba(14,10,24,0.85)'; rrect(ctx, VW / 2 - 120, wy + 6, 240, 16, 5); ctx.fill(); text('Dawn is here: the grove fish have gone deep', VW / 2, wy + 14, '#ffe9a8', 7); }
  };
}

// ---- in the world: the angler's name and Enter prompt, a first word as you come near, and fireflies round Wren at night
{
  const base = drawJourney;
  drawJourney = (w, now) => {
    base(w, now);
    if (!w.overworld || w.interior || !w.player) return;
    const p = w.player, night = nightNow();
    for (const a of w.actors) {
      if (!a.zfish || a.remove) continue;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (a.zfish === 'grove' && night > 0.2 && d < 500) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) {
          const t = now / 1000, blink = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1); if (blink < 0.35) continue;
          const x = a.x + Math.sin(t * 0.5 + i * 1.9) * 26, y = a.y - 14 + Math.cos(t * 0.6 + i * 1.3) * 14;
          ctx.fillStyle = `rgba(220,255,140,${0.25 * blink * night})`; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
          ctx.fillStyle = `rgba(250,255,200,${blink * night})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
        ctx.restore();
      }
      if (d < 90) text(a.label, a.x, a.y - 50, '#ffe9a8', 7);
      if (d < ZFISH.near) text('Enter: fish', a.x, a.y - 41, '#ffffff', 7);
      const told = w.zfTold = w.zfTold || {};
      if (d < ZFISH.tell && !told[a.zfish] && window.GAME) { told[a.zfish] = true; GAME.toast(`${a.label} is fishing here. Press Enter beside them to fish`, '#9fd8ff'); }
    }
  };
}

;
// ==== js/desertguard.js ====
'use strict';
// K2 (batch 5, 2026-11-27): THE SUN WARDEN, the Sunscorch Desert's Guardian. The desert came with no Guardian (desert.js: its
// road to the Sun Temple and Frostmere stays open), so this one blocks nothing: it sleeps inside its own SEAL, a pair of the
// seal stones every zone has (journey.js drawSealStone) standing on open sand in the desert's far area before the temple.
//   THE SIDE QUEST  "The Sun Seal" (sidequests.js format, level 52): Old Caravaneer Bastu in Mirage Springs tells of the
//                   Warden, you see its scorch marks at the Twin Buttes, calm the desert's beasts, and he hands you the
//                   SUN SEAL KEY (pr.sdg.key). Until then the stones stay shut and the Warden never stirs.
//   THE FIGHT       with the key, walk up to the stones and the Warden rises: the desert's own Sun Guardian (monster 241)
//                   dyed a deeper sun orange, fought as the other Guardians are (8x health, 1.6x attack, scale 1.8, warded
//                   below Lv 52, the zone's Guardian kit, bosses.js). It sinks back into the sand if you walk far away.
//   THE PRIZE       its own card (a Sun Guardian card at the zone's top rank +1, like every Guardian's), a Guardian relic,
//                   and the first time a piece of gear, 3 coins and the zone marked cleared (pr.cleared[4], pr.milestones[4]):
//                   the stones break as the others do. It rises again 3 minutes after each fall, as the other Guardians do.
// pr.sdg = { key, wins } (absent in older saves: no key, no wins).
const SDG = { zone: 4, sp: '241', lv: 52, near: 380, gone: 2600, tell: 170, respawn: 180000, col: '#ffb040', name: 'The Sun Warden',
  dye: 'sepia(0.35) saturate(1.7) hue-rotate(-24deg) brightness(1.02)', hpK: 8, atkK: 1.6, scale: 1.8, quest: 'sunwarden', giver: 'Old Caravaneer Bastu' };
const sdgOf = pr => (pr && pr.sdg) || {};
const sdgBeaten = pr => !!(pr && pr.cleared && pr.cleared[SDG.zone]);
// the Hall of Echoes' entry for it, shaped like echohall.js echoGuardian (for the Hall's helper to add to echoBeaten)
const sdgEcho = pr => sdgBeaten(pr) ? [{ id: '_g' + SDG.zone, kind: 'guardian', zi: SDG.zone, name: SDG.name, col: SDG.col, sp: SDG.sp, scale: SDG.scale, hp: 40, atk: 0.08 }] : [];

// its look: the Sun Guardian's sheets dyed once into canvases (kept in IMGS like twilight.js's goddess)
function sdgBank() {
  if (SDG.bank) return SDG.bank;
  const B = D.monsters[SDG.sp]; if (!B) return null;
  const ims = (B.imgs || [B.img]).map(s => img(s)); if (ims.some(im => !im || !im.complete || !im.naturalWidth)) return null;
  const keys = ims.map((im, i) => {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.filter = SDG.dye; g.drawImage(im, 0, 0);
    IMGS[`sdg:${i}`] = c; return `sdg:${i}`;
  });
  return (SDG.bank = Object.assign({}, B, { imgs: keys, img: keys[0] }));
}

// ---- the lair: open sand near the middle of the desert's last area before the Sun Temple, away from towns and set pieces
const sdgRoom = (w, x, y) => !inTown(x) && [[0, 0], [-40, 0], [40, 0], [0, -24], [0, 20], [-52, 10], [52, 10], [-24, -16], [24, -16]].every(([dx, dy]) => mapReach(w.map, x + dx, y + dy) && !w.blocked(x + dx, y + dy))
  && !(w.landmarks || []).some(l => Math.hypot(l.x - x, l.y - y) < 150);
function sdgLair(w) {
  if (w.sdgLair !== undefined) return w.sdgLair;
  const L = zoneAreas(SDG.zone).filter(R => R.map !== 'z3m'), order = [L[L.length - 1], L[L.length - 2]].filter(Boolean);
  let at = null;
  for (const R of order) {
    const cx = (R.ox + R.w / 2) * T, cy = (R.oy + R.h / 2) * T, maxR = Math.max(R.w, R.h) * T / 2;
    for (let rad = 0; rad < maxR && !at; rad += 12) for (let k = 0; k < 24 && !at; k++) {
      const a = k / 24 * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rad), y = Math.round(cy + Math.sin(a) * rad * 0.6);
      if (x > R.ox * T + 64 && x < (R.ox + R.w) * T - 64 && y > R.oy * T + 64 && y < (R.oy + R.h) * T - 48 && sdgRoom(w, x, y)) at = { x, y, R };
      if (rad === 0) break;
    }
    if (at) break;
  }
  return (w.sdgLair = at);
}

// ---- each world frame (journey.js updateJourney): the Warden wakes, keeps to its lair, or sinks back
function sdgTick(game, w, dt) {
  const pr = game.profile, p = w.player;
  if (!pr || !p || !w.overworld || w.interior || w.cave || w.rift || !w.guardians || (game.net && game.net.role === 'guest')) return;
  const L = sdgLair(w); if (!L) return;
  const d = Math.hypot(p.x - L.x, p.y - L.y), m = w.sdgM;
  if (m && !m.dead && !m.remove) {
    if (d > SDG.gone) { m.remove = true; w.sdgM = null; return; }   // far away: it sinks back into the sand
    m.ward = (pr.lv || 1) < SDG.lv; m.wardWhy = `reach Lv ${SDG.lv}`; if (m.wardT > 0) m.wardT -= dt;
    if (inTown(m.x)) { m.x = m.home.x; m.y = m.home.y; m.hazards = []; }
    if (!m.bank) { const B = sdgBank(); if (B) m.bank = B; }
    return;
  }
  if (m && (m.dead || m.remove)) w.sdgM = null;
  if (d > SDG.tell + 80) w.sdgTold = false;
  if (d < SDG.tell && !w.sdgTold && !game.menu) {
    w.sdgTold = true;
    if (!sdgOf(pr).key && !sdgBeaten(pr)) game.toast(`Violet runes hum in two old stones. ${SDG.giver} in Mirage Springs may know what they hold`, '#d8b8ff');
  }
  if ((w.sdgT || 0) > 0) { w.sdgT -= dt; return; }
  if (!(sdgOf(pr).key || sdgBeaten(pr)) || d > SDG.near) return;
  const at = findOpen(w, L.x, L.y), g = makeMonster(SDG.sp, 9, at.x, at.y);
  Object.assign(g, { boss: true, sdGuard: true, heavy: true, scale: SDG.scale, region: SDG.zone, label: SDG.name, home: { x: at.x, y: at.y }, dir: 2 });
  g.maxHp = g.hp = Math.round(g.maxHp * SDG.hpK); g.atk *= SDG.atkK;
  giveKit(g, GUARDIAN_KITS[SDG.zone] || 'molten');
  const B = sdgBank(); if (B) g.bank = B;
  w.actors.push(g); w.sdgM = g;
  w.rings.push({ x: at.x, y: at.y, r: 44, t: 0, col: SDG.col });
  if (!sdgBeaten(pr)) { w.shake = Math.max(w.shake || 0, 4); game.toast('The seal stones flare, and the SUN WARDEN rises out of the sand', SDG.col); }
}
{ const base = updateJourney; updateJourney = (game, w, dt) => { base(game, w, dt); try { sdgTick(game, w, dt); } catch (e) { console.warn('desertguard', e); } }; }

// ---- its fall (journey.js journeyKill: every kill passes through it)
function sdgKill(game, w, m) {
  const pr = game.profile, first = !sdgBeaten(pr), tier = Math.min(9, ZONES[SDG.zone].ranks[1] + 1), S = pr.sdg = pr.sdg || {};
  S.wins = (S.wins || 0) + 1; w.sdgM = null; w.sdgT = SDG.respawn;
  game.pickup({ kind: 'card', item: makeCard(SDG.sp, tier), force: first });
  game.pickup({ kind: 'relic', item: makeRelic(m.sp, tier, 'guardian') });
  if (first) {
    (pr.cleared = pr.cleared || {})[SDG.zone] = true;
    (pr.milestones = pr.milestones || {})[SDG.zone] = { ms: pr.playMs || 0, lv: pr.lv || 1 };
    game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), tier, pr.cls) });
    pr.coins = (pr.coins || 0) + 3; game.gainExp(killExp(tier) * 15);
    game.toast('GUARDIAN DEFEATED: the Sun Seal breaks, and the Sun Warden sleeps in peace', '#ffd23f');
    w.flash = { t: 0, dur: 700, col: '#ffe9a8' };
  } else { game.gainExp(killExp(tier) * 5); game.toast('The Sun Warden defeated again', '#ffe9a8'); }
  game.save();
}
{ const base = journeyKill; journeyKill = (game, w, m) => { if (m && m.sdGuard) { sdgKill(game, w, m); return; } return base(game, w, m); }; }

// ---- the seal stones round the lair (drawn with the other seals, journey.js drawJourney)
{
  const base = drawJourney;
  drawJourney = (w, now) => {
    base(w, now);
    const L = w.sdgLair, pr = window.GAME && GAME.profile, p = w.player;
    if (!L || !pr || !p || !w.overworld || w.interior) return;
    const cam = w.cam || { x: 0, y: 0 }; if (L.x < cam.x - 120 || L.x > cam.x + VW / ZOOM + 120) return;
    const broken = sdgBeaten(pr), pulse = 0.5 + 0.5 * Math.sin(now / 500);
    drawSealStone(Math.round(L.x - 52), Math.round(L.y + 10), 0, broken, pulse, now);
    drawSealStone(Math.round(L.x + 52), Math.round(L.y + 10), 1, broken, pulse, now + 780);
    if (broken || Math.hypot(p.x - L.x, p.y - L.y) > 220 || (w.sdgM && !w.sdgM.dead)) return;
    text('THE SUN SEAL', L.x, L.y - 66, '#ffd27a', 7.5);
    text(sdgOf(pr).key ? 'it stirs as you come near' : `${SDG.giver} in Mirage Springs knows of it`, L.x, L.y - 56, '#e8d8ff', 7);
  };
}

// ---- THE SUN SEAL, the side quest that hands over the key
if (typeof SIDE_QUESTS !== 'undefined' && !SIDE_QUESTS.some(q => q.id === SDG.quest)) SIDE_QUESTS.push(
  { id: SDG.quest, name: 'The Sun Seal', lv: SDG.lv, zone: SDG.zone, town: 4, giver: SDG.giver, steps: [
    { type: 'talk', who: SDG.giver, say: ['Forty crossings, and on every one I passed two old stones out on the far sands. Rune stones, the violet kind.', 'Something sleeps between them. The caravans call it the Sun Warden. It used to guard the road. Now it only dreams, and it dreams of fire.', 'Go and look at the Twin Buttes first. That is where it walked, in the old days. You will see what I mean.'], hint: `Talk to ${SDG.giver} in Mirage Springs` },
    { type: 'visit', lm: 'The Twin Buttes', say: ['Black scorch marks run up both buttes, higher than any campfire could reach.', 'The sand between them has turned to glass in places. The creatures here circle it and will not cross.'], hint: 'Go to the Twin Buttes in the Sunscorch Desert' },
    { type: 'hunt', zone: SDG.zone, n: 20, say: 'The beasts of the sands have caught the Warden\'s restlessness. Calm the road a little.', hint: 'Calm the Sunscorch Desert\'s beasts' },
    { type: 'talk', who: SDG.giver, say: ['Glass, you say. Then it is the Warden, and it is waking on its own.', 'Better it wakes for you than for the next caravan. My grandmother carried this, and hers before her: the Sun Seal Key.', 'Walk up to the stones with it and the seal will open. Be ready when it does.'], hint: `Tell ${SDG.giver}` },
  ], reward(game) {
    const pr = game.profile; (pr.sdg = pr.sdg || {}).key = true;
    let where = ''; try { const L = game.world && game.world.overworld && sdgLair(game.world); if (L) where = ` (the seal stones in ${areaName(L.R)})`; } catch (e) { where = ''; }
    return `the SUN SEAL KEY${where}`;
  } });
// the tracker line once the key is yours, until the Warden falls
{
  const base = sqTracker;
  sqTracker = (game, y) => {
    y = base(game, y); const pr = game.profile;
    if (!pr || !sdgOf(pr).key || sdgBeaten(pr)) return y;
    const L = game.world && game.world.sdgLair;
    text('◆ The Sun Warden', VW - 8, y, '#8fd8ff', 7.5, 'right'); text(`Break the Sun Seal${L ? ` in ${areaName(L.R)}` : ' in the far desert'} (Lv ${SDG.lv})`, VW - 8, y + 10, '#fff4d8', 7, 'right');
    return y + 22;
  };
}

;
// ==== js/zscreens.js ====
'use strict';
// BATCH 5 SCREENS (2026-11-27): the WALLET (I1), two STATUS WINDOW explainers (I5, I6) and the TRAINING HALL (I7), plus the
// way back from the ∞ LEVEL tab to where it was opened (I2: zBack).
//
// THE SCREEN HOST: main.js lists every menu type by name, and this file may not add to that list. Each screen here is a menu of
// type 'lvcards' (the Level Cards page's old type, which only ever redirected) carrying zx: the screen's id in ZSCR. While a
// menu has zx, updateLevelCards / drawLevelCards run that screen instead. m.back is the menu to go back to on Esc (or none).
const ZSCR = {};
function zscrMenu(id, back, extra) { return Object.assign({ type: 'lvcards', zx: id, back: back || null, cur: 0, scroll: 0, t0: performance.now() }, extra || {}); }
function zscrClose(game, m) { game.closeMenu(); if (m.back) game.openMenu(m.back); }
{
  const u = updateLevelCards;
  updateLevelCards = (game, m, ...a) => (m && m.type === 'lvcards' && m.zx && ZSCR[m.zx] ? ZSCR[m.zx].update(game, m) : u(game, m, ...a));
  const d = drawLevelCards;
  drawLevelCards = (game, m, now, ...a) => (m && m.type === 'lvcards' && m.zx && ZSCR[m.zx] ? ZSCR[m.zx].draw(game, m, now) : d(game, m, now, ...a));
}
// a small round marker with a glyph, for a currency the game has no icon picture for
function zscrGem(x, y, col, glyph) {
  ctx.fillStyle = 'rgba(10,6,4,0.75)'; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
  text(glyph, x, y + 0.5, col, 7.5);
}
// a small square key button ('?', a word), in the book's own plate look
function zscrKey(B, label, col = '#ffe9a8') {
  const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hov ? 'rgba(90,60,30,0.95)' : 'rgba(40,26,14,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(B.y, B.h); ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text(label, B.x + B.w / 2, B.y + B.h / 2 + 0.4, col, label.length > 2 ? 7 : 9);
}

// ================================================================ I1: THE WALLET
// Every currency in one place, each with its icon, the amount, what it is for and where it is spent. Nothing is merged:
// Renown is one row per town, Layer EXP one row per element. Opened from STATS (the WALLET button, or M) and from the coin,
// gold and Souls chips on the HUD. Read only: it reads the profile and never writes to it (no defaults are filled in).
const ZW = { col: '#ffe08a', btn: { x: PAGE_L.x + PAGE_L.w - 16 - 84, y: 285, w: 84, h: 13 }, chips: ['rgba(232,190,100,0.6)', 'rgba(255,210,80,0.6)', 'rgba(90,224,168,0.6)'] };
function zwRows(pr) {
  const n = v => Math.floor(v || 0).toLocaleString(), rows = [];
  const add = (name, amt, col, icon, sub, where) => rows.push({ name, amt, col, icon, sub, where });
  add('Gold', `${n(pr.gold)} G`, '#ffe9a8', (x, y) => iconCentered('items', homeIcon(21), x, y, 14), 'Everyday money: monsters, sales, quests and bounties', 'Spent at the shops: gear, food, seeds, rope, repairs, homes and rent');
  add('Summon Coins', n(pr.coins), '#ffd23f', (x, y) => coinIcon(x, y, 13), 'One coin, one summon of a new card', 'Spent at the Card Hall in Hearthvale, or SUMMON on the hub');
  add('Souls', n(pr.souls), '#bff8dc', (x, y) => drawSoulWisp(x - 5, y - 5), 'Melted spare cards, and the Hall of Echoes', 'Spent on Awakening, Engraving, Soul Frames, the Hall of Echoes and the Goddess\'s Heart');
  add('Raid Marks', n(pr.marks), '#ff9a7a', (x, y) => zscrGem(x, y, '#ff9a7a', '✠'), 'From raids, the weekly raid challenge and the Hall of Echoes', 'Spent in the Raid Shop on the Raid Herald\'s board');
  add('Sun Sigils', n((pr.trial || {}).sigils), '#ffd27a', (x, y) => zscrGem(x, y, '#ffd27a', '☀'), 'From every Trial kill (most for each tier\'s first)', 'Spent at the Sigil Exchange (M, then T) on things found nowhere else');
  add('Hollow Fragments', `${n(pr.hfrag)} / ${typeof SALT === 'object' ? SALT.frag.need : 30}`, '#b89cff', (x, y) => zscrGem(x, y, '#b89cff', '◆'), 'Left by the Hollow Sage when she does not drop', 'Forge the Fallen Goddess at the Soul Altar (the shrine by the fountain)');
  add('Mileage', n(pr.miles), '#d8b8ff', (x, y) => zscrGem(x, y, '#d8b8ff', 'M'), 'One mile for every card you summon', `Traded at the summon console: ${typeof MILE === 'object' ? MILE.s : 300} for an S card, ${typeof MILE === 'object' ? MILE.ss : 600} for an SS`);
  { const S = pr.season; add('Season Points', n(S && S.pts), '#9fd8ff', (x, y) => zscrGem(x, y, '#9fd8ff', '❀'), `This season's points${S ? ` · season ${S.no}` : ''}: kills, chests, caves, harvests`, 'Every 200 open a tier of prizes on the Season board (P)'); }
  if (typeof OUTPOST_TOWNS !== 'undefined') OUTPOST_TOWNS.forEach((O, i) => {
    const v = ((pr.town || {}).renown || {})[i] || 0, L = typeof TL_RENOWN !== 'undefined' ? TL_RENOWN.filter(q => v >= q).length : 0;
    add(`Renown · ${O.name}`, `${n(v)} · Lv ${L}`, '#ffd27a', (x, y) => zscrGem(x, y, '#ffd27a', '★'), `${O.name}'s regard: favours, errands, fishing and duels there`, 'Never spent: each Renown level pays gold and coins, and titles wait at level 5');
  });
  add('Dojo Seals', n(pr.dojoSeals), '#c8e8a0', (x, y) => zscrGem(x, y, '#c8e8a0', '☯'), 'From the Dojo masters\' daily lessons', 'Spent at a beaten master\'s board (Enter in their dojo)');
  { const F = pr.farmer; add('Farm XP', F ? `${n(F.xp)} · Lv ${F.lv || 1}` : '0', '#8fffb0', (x, y) => zscrGem(x, y, '#8fffb0', '✿'), 'Planting, watering, harvests and the animals', 'Never spent: each Farm Level gives a point for the Farm Board'); }
  if (typeof LAYER_CHOICES !== 'undefined') for (const el of LAYER_CHOICES) {
    const L = LAYER_ELS[el]; if (!L) continue; const M = (pr.layerM || {})[el] || { xp: 0 };
    add(`Layer EXP · ${L.name}`, n(M.xp), L.mote || '#9fe8ff', (x, y) => { if (typeof drawElementIcon === 'function') drawElementIcon(el, x, y, 15, 0); else zscrGem(x, y, L.mote || '#9fe8ff', '◇'); },
      'Kills made while transcended in this Layer', 'Spent on this Layer\'s skills on Tab ▸ LAYER (the right page)');
  }
  { const K = pr.chi; add('Ki XP', K ? `${n(K.xp)} · Lv ${K.lv || 1}` : 'not learned', '#9fe8ff', (x, y) => zscrGem(x, y, '#9fe8ff', '◉'), K ? 'Every Ki release trains it, up to level 5' : 'The Last Grandmaster teaches Ki', 'Past level 5, mastery points go on Tab ▸ KI'); }
  { const P = pr.partner; add(P ? `Bond · ${P.name}` : 'Bond', P ? `Lv ${P.lv || 1} · ${n(P.xp)} / ${n(expNeed(P.lv || 1))}` : 'no partner', '#ffb0c8',
    (x, y) => { let ok = false; if (P) try { const B = partnerBank(P.id, P.paint); if (B) { monsterPreview(B, x - 9, y - 10, 18, 20); ok = true; } } catch (e) {} if (!ok) zscrGem(x, y, '#ffb0c8', '♥'); },
    'Your partner levels on the EXP you earn (and a daily pat)', 'Never spent: every partner level brings a new Bond Card (N)'); }
  return rows;
}
const ZW_SUBW = PM.w - 28 - 44 - 90;
function zwFit(s, w, size) { if (textW(s, size) <= w) return s; let t = s; while (t.length > 4 && textW(t + '…', size) > w) t = t.slice(0, -1); return t + '…'; }
ZSCR.wallet = {
  update(game, m) {
    const rows = zwRows(game.profile), nav = panelNav(m, rows.length, 0);
    if (nav.back || hit('KeyM')) { consume('KeyM'); zscrClose(game, m); }
  },
  draw(game, m, now) {
    const rows = zwRows(game.profile), top = m.scroll || 0, y0 = PM.y + 34;
    ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
    zWindow(PM.x, PM.y, PM.w, PM.h);
    goldText('WALLET', VW / 2, PM.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
    for (let k = 0; k < PM.rows; k++) {
      const i = top + k, r = rows[i]; if (!r) break;
      const y = y0 + k * PM.rowH, sel = i === m.cur, iy = y + (PM.rowH - 3) / 2;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.18)' : k % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.22)'; rrect(ctx, PM.x + 14, y, PM.w - 28, PM.rowH - 3, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, PM.x + 14.5, y + 0.5, PM.w - 29, PM.rowH - 4, 4); ctx.stroke(); }
      try { r.icon(PM.x + 28, iy); } catch (e) {}
      text(r.name, PM.x + 44, iy - 4, r.col, 8, 'left');
      text(zwFit(r.sub, ZW_SUBW, 7), PM.x + 44, iy + 6, '#d8ccb4', 7, 'left');
      text(r.amt, PM.x + PM.w - 22, iy, r.col, 8, 'right');
    }
    if (rows.length > PM.rows) text(`${top + 1}–${Math.min(rows.length, top + PM.rows)} of ${rows.length}`, PM.x + PM.w - 18, PM.y + 16, '#b8ae96', 7, 'right');
    const R = rows[m.cur]; if (R) text(zwFit(R.where, PM.w - 30, 7), VW / 2, PM.y + PM.h - 18, '#ffe9a8', 7);
    text(`↑↓ choose · Esc${m.back ? ' / M' : ''}: ${m.back ? 'back' : 'close'}`, VW / 2, PM.y + PM.h + 10, '#b8ae96', 7);
  },
};
// the HUD's coin, gold and Souls chips open it (a click or a tap while walking about)
{
  const base = hudChip;
  hudChip = (x, y, w, border, ...a) => {
    const r = base(x, y, w, border, ...a), G = window.GAME;
    if (G && G.scene === 'world' && !G.menu && mouse.click && ZW.chips.includes(border) && clicked(x, y, w, 12)) { mouse.click = false; G.openMenu(zscrMenu('wallet', null)); }
    return r;
  };
}

// ================================================================ I5 + I6: TWO EXPLAINERS, in the tips' STATUS WINDOW
// (tips.js: the cocoa panel in its gold frame with the winged crown). ← → turn the pages; Esc closes. Each item is a gold
// keyword and its line. Reached from the Journal (two rows), the LAYER tab's ? button (or H) and the card screen's ? (or H).
const ZX = {
  layer: { title: 'LAYER AND KI IN ONE MINUTE', pages: [
    { head: 'THE LAYER', items: [
      ['V', 'transcends when the Layer is ready (LAYER on a phone): +40% attack, defence, speed and MP regen for 15 s, +3 s for each Endurance level.'],
      ['SWORDS', 'three little swords of your element hover behind you and chip the nearest foe now and then.'],
      ['LAYER EXP', 'each element earns its own, only from kills made while transcended in it. Spend it on Tab ▸ LAYER: Power, Awakening Burst, Element Strike, Ascended Blows and more.'],
      ['AFTERWARDS', 'you are exhausted for a while and take double damage, then the Layer rests (30 s; Recovery shortens both).'] ] },
    { head: 'FUSION IN THE LAYER', items: [
      ['Q / E / R', 'while transcended they pick spells instead of casting (they light up on the HUD); V again fires them all at once as one LAYERED skill, 1.8x as strong, and more for each extra card.'],
      ['HOLD V', 'with nothing picked, raises the GUARDIAN HALO from your fusion card: a ring that takes the next hit whole and answers with a lance of light, until its fuel is spent.'],
      ['CARD ×4 LAYER', 'pick Q, E and R and the fusion card joins by itself: V fires all four, in a storm of slashes: the rarer the cards, the more hits, 30 with all SSS+.'],
      ['ONCE A LAYER', 'either way the fusion card works once per Layer. Make one by merging 2 or 3 cards at the Fusion Fountain.'],
      ['ONE MAN ARMY', 'a chance as you transcend (10%, up to 75% on Tab ▸ LAYER): a circuit field spreads over the ground where you stand, the cards of your fusion card circle its rim, and lances strike every foe inside from all sides. A third card lifts attack or defence.'] ] },
    { head: 'KI', items: [
      ['LEARN IT', 'the Last Grandmaster (the fifth dojo) teaches Ki. Its gauge, the cup on the Layer button, fills as you land blows (faster with a perfect parry) and slowly drains.'],
      ['RELEASE', 'pick KI on Tab ▸ KI and it takes the Layer button: with about a third of the gauge, release it all: a shockwave, then KI FORM.'],
      ['KI FORM', 'harder hits while the gauge lasts, a Spirit Cannon shot with every basic attack, and a Ki Bomb that charges twice as fast.'],
      ['KI SURGE', 'in Ki form, keep holding a full Ki Bomb and it sinks into you: every stat doubles until the gauge runs dry.'],
      ['TRAINING', 'each release trains Ki, up to level 5; then mastery points go on the KI tab (Inner Power, Deep Well, Quick Gathering, Bomb Heart).'] ] },
  ] },
  card: { title: 'WHAT MAKES A CARD STRONG', pages: [
    { head: 'THE CARD ITSELF', items: [
      ['RANK', 'F up to SSS+: a higher rank means a stronger spell and stronger passives.'],
      ['STARS', 'Awaken a card with Souls (A on its card screen): up to ★5, each star +8% to its spell and passives.'],
      ['ENGRAVING', 'draw a passive out of a spare copy, then set it in a card\'s engraving slot for Souls: one extra passive.'],
      ['FRAMES', 'Soul Frames change a card\'s look only, never its power.'],
      ['FUSION', 'merge 2 or 3 cards: x1.5 or x2.2 of their power together. It powers the Guardian Halo and the Card ×4 Layer.'] ] },
    { head: 'HOW YOU PLAY IT', items: [
      ['SETS', 'one card of every monster from a zone completes its set for good: a lasting stat bonus (O).'],
      ['CHAINS', 'cards cast close together chain: the 2nd hits harder, a 3rd finishes for a big hit and MP back.'],
      ['REACTIONS', 'a spell meeting another element\'s status (frozen, burning, poisoned, cracked) reacts: Thaw, Steam, Overload, Shatter and more.'],
      ['DRAW PILE', 'K on the deck page: your spells rotate through the whole deck as you cast, +10% power.'],
      ['LOADOUTS', 'three saved decks, each with its Q / E / R and fusion card: switch builds in one click.'] ] },
    { head: 'SPECIAL CARDS AND HELP', items: [
      ['ARCANA', 'skill cards with moves no monster card has (a gold dot), from summons, hoards and rich chests.'],
      ['BOND', 'Bond Cards belong to your partner: up to six cast on their own, and merging ranks them up.'],
      ['FOOD', 'food cards and meals give buffs; a starving hero hits weaker.'],
      ['KI', 'Ki cards never fuse: feed them other cards at the Fusion Fountain to raise their rank.'],
      ['RAID CARDS', 'each raid boss\'s card carries its own signature skill, at SSS or SSS+.'],
      ['LEVEL CARDS', 'no rank: a level that grows from kills for ever, one of each per hunter (Tab ▸ ∞ LEVEL).'] ] },
  ] },
};
const ZX_WIN = { w: 440, img: 1082 / 720 };
// the window's place, and the body's lines for one page (a keyword, then its words wrapped beside it), cut to fit
function zxBox() { const W = ZX_WIN.w, H = Math.round(W / ZX_WIN.img), s = W / 1082; return { x: Math.round((VW - W) / 2), y: 18, W, H, s, bx: Math.round((VW - W) / 2 + 100 * s), bw: Math.round(880 * s) }; }
function zxLines(P, B) {
  const out = [];
  for (const [k, s] of P.items) {
    const kw = textW(k, 7.5) + 6, L = wrap(s, B.bw - 10 - kw, 7);
    L.forEach((ln, i) => out.push({ k: i ? null : k, kw, ln }));
    out.push(null);
  }
  if (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
ZSCR.explain = {
  update(game, m) {
    const X = ZX[m.page] || ZX.layer, n = X.pages.length, k = navInput(), B = zxBox();
    if (k.l || hit('KeyQ', 'PageUp')) m.cur = (m.cur + n - 1) % n;
    if (k.r || hit('KeyE', 'PageDown', 'Space')) m.cur = (m.cur + 1) % n;
    if (clicked(B.x, B.y + 40, B.W / 2, B.H - 40)) m.cur = (m.cur + n - 1) % n; else if (clicked(B.x + B.W / 2, B.y + 40, B.W / 2, B.H - 40)) m.cur = (m.cur + 1) % n;
    if (k.back || hit('KeyH') || (k.ok && m.cur === n - 1)) { consume('KeyH'); zscrClose(game, m); return; }
    if (k.ok) m.cur = Math.min(n - 1, m.cur + 1);
  },
  draw(game, m, now) {
    const X = ZX[m.page] || ZX.layer, P = X.pages[m.cur] || X.pages[0], B = zxBox(), s = B.s, im = img('assets/ui_status_warm.png');
    ctx.fillStyle = 'rgba(10,6,4,0.62)'; ctx.fillRect(0, 0, VW, VH);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6 * RES; ctx.shadowOffsetY = 2 * RES;
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, B.x, B.y, B.W, B.H); else zWindow(B.x, B.y + 40, B.W, B.H - 40);
    ctx.restore();
    const cy = B.y + 222 * s;
    text('STATUS WINDOW', B.bx + 2, cy - 6, '#f0d8a8', 7, 'left');
    text(`${m.cur + 1}/${X.pages.length}`, B.bx + B.bw - 2, cy - 6, '#f0d8a8', 7, 'right');
    text('?', B.bx + 6, cy + 10, '#ffd23f', 11);
    text(X.title, B.bx + 15, cy + 10, '#ffd23f', 8.5, 'left');
    text(P.head, B.bx + B.bw - 2, cy + 10, '#ffffff', 8, 'right');
    ctx.fillStyle = 'rgba(255,210,63,0.6)'; ctx.fillRect(B.bx, cy + 19, B.bw, 1);
    // (a full page drops its blank spacer lines before anything is cut)
    const L0 = zxLines(P, B), lh = 9, room = Math.floor((B.y + 668 * s - (cy + 28)) / lh), L = L0.length > room ? L0.filter(Boolean) : L0, shown = L.slice(0, room);
    shown.forEach((l, i) => {
      if (!l) return; const y = cy + 29 + i * lh;
      if (l.k) text(l.k, B.bx + 4, y, '#ffd27a', 7.5, 'left');
      text(l.ln, B.bx + 4 + l.kw, y, '#f6eedc', 7, 'left', false);
    });
    text('← → or a click: turn the page · Enter: next · Esc: close', VW / 2, Math.min(VH - 8, B.y + B.H + 8), '#d8ccb4', 7);
  },
};
const zxOpen = (game, page, back) => { game.closeMenu(); game.openMenu(zscrMenu('explain', back, { page })); };
// the Journal's two rows (journal.js jnlAddRow: OVERVIEW, before GUIDE); closing comes back to the Journal
if (typeof jnlAddRow === 'function') {
  jnlAddRow({ id: 'zx_layer', title: 'LAYER AND KI', sub: 'Layer, swords, Guardian Halo, Card ×4 Layer, Ki and Surge in one minute', col: '#9fe8ff', open: (game, m) => zxOpen(game, 'layer', m) });
  jnlAddRow({ id: 'zx_card', title: 'WHAT MAKES A CARD STRONG', sub: 'Rank, stars, engraving, sets, chains, reactions and more, one line each', col: '#ffd27a', open: (game, m) => zxOpen(game, 'card', m) });
}

// ================================================================ the inventory book: WALLET on STATS, ? on LAYER and the card screen,
// and Esc back to where the book was opened from (I2: m.zBack, set by the Soul Altar and the pause menu's HEART row)
const ZINV = { layerQ: { x: PAGE_L.x + PAGE_L.w - 30, y: 62, w: 16, h: 15 }, cardQ: { x: POP.bx + POP.bw + 6, y: POP.y + 44, w: 16, h: 16 } };
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => {
    if (m && !m.picker && !m.circuit) {
      if (m.open != null && !m.details) {
        const Q = ZINV.cardQ; if (clicked(Q.x, Q.y, Q.w, Q.h) || hit('KeyH')) { consume('KeyH'); mouse.click = false; zxOpen(game, 'card', m); return; }
      } else if (m.open == null) {
        if (m.tab === 'layer') { const Q = ZINV.layerQ; if (clicked(Q.x, Q.y, Q.w, Q.h) || hit('KeyH')) { consume('KeyH'); mouse.click = false; zxOpen(game, 'layer', m); return; } }
        if (m.tab === 'stats') { const W = ZW.btn; if (clicked(W.x, W.y, W.w, W.h) || hit('KeyM')) { consume('KeyM'); mouse.click = false; game.closeMenu(); game.openMenu(zscrMenu('wallet', m)); return; } }
        if (m.zBack && !m.findOn && !m.findQ && m.fillSlot == null && !m.placeCard && hit('Escape', 'KeyI')) { consume('Escape', 'KeyI'); const B = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(B); return; }
      }
    }
    return base(game, m, ...a);
  };
  const dr = drawInventory;
  drawInventory = (game, m, now, ...a) => {
    const r = dr(game, m, now, ...a);
    if (!m || m.picker || m.circuit) return r;
    if (m.open != null && !m.details) zscrKey(ZINV.cardQ, '?');
    else if (m.open == null && m.tab === 'layer') zscrKey(ZINV.layerQ, '?');
    else if (m.open == null && m.tab === 'stats') zscrKey(ZW.btn, 'WALLET  (M)', ZW.col);
    return r;
  };
}

// ================================================================ I7: THE TRAINING HALL
// The hub's TRAINING row opens one hall with four tabs, each a front door to a mode: PRACTICE (2026-12-05, the user: "a normal
// practice mode" to see how cards work: your own deck on the dummy, with free MP or real rules, training.js TPRAC), DUMMY (the
// training dummy and its drills, training.js), DOJO (walk into Hearthvale's Dojo, or read the Dojo Road, dojo.js / dojolesson.js)
// and REACTIONS (the dummy's reactions drill, trainreact.js). PRACTICE is first and opens by default. Esc goes back to the hub.
const ZH = { tabs: ['PRACTICE', 'DUMMY', 'DOJO', 'REACTIONS'], col: '#7fc0ff', pcol: '#8fffd0',
  drills: { free: 'A dummy that never falls: total damage, best hit and damage per second', shield: 'It keeps a shield up toward you: flank it or break its guard', charge: 'It charges down a red lane: dash into it as it lands for a PERFECT DODGE', parry: 'It throws slow bolts: block, or block just as one lands to PARRY it back', chains: 'Practise card chains: the board counts your chain finishes' } };
function zhRows(game, m) {
  const pr = game.profile;
  if (m.tab === 0) return [
    { k: 'practice', mode: 'free', name: 'PRACTICE', sub: 'Your own deck on a dummy that never falls · free MP, no cooldowns, nothing used up', right: 'START', rightCol: ZH.pcol, col: '#e8fff4' },
    { k: 'practice', mode: 'real', name: 'PRACTICE · REAL RULES', sub: 'The same, but MP and cooldowns work as in a real fight', right: 'START', rightCol: ZH.pcol, col: '#e8fff4' }];
  if (m.tab === 1) return DRILLS.filter(D2 => D2.id !== 'react').map(D2 => ({ k: 'drill', id: D2.id, name: D2.id === 'free' ? 'TRAINING DUMMY' : `${D2.name} DRILL`, sub: ZH.drills[D2.id] || 'Another of the dummy\'s drills (Y changes drill in the hall)', right: 'START', rightCol: ZH.col, col: '#e8f4ff' }));
  if (m.tab === 2) {
    const B = typeof dojoBeltOf === 'function' ? dojoBeltOf(pr) : null;
    return [
      { k: 'dojo', name: 'ENTER THE HEARTHVALE DOJO', sub: pr.dojoWon ? 'Spar with the Dojo Master again, or take today\'s lesson' : 'Beat the Dojo Master and he teaches you the Spirit Cannon', right: 'GO', rightCol: '#c8e8a0', col: '#e8f4d8' },
      { k: 'road', name: 'THE DOJO ROAD', sub: B ? `Every master on the road · your belt: ${B.name} · Dojo Seals: ${pr.dojoSeals || 0}` : 'Every master on the road west, and the belts they give', right: 'OPEN', rightCol: '#c8e8a0', col: '#e8f4d8' },
    ];
  }
  const C = typeof TRAIN_REACT === 'object' ? TRAIN_REACT.cycle : [];
  return [{ k: 'drill', id: 'react', name: 'REACTIONS DRILL', sub: `The dummy wears one status at a time, changing every ${typeof TRAIN_REACT === 'object' ? TRAIN_REACT.every / 1000 : 4} s: set off reactions on it`, right: 'START', rightCol: '#ffd27a', col: '#fff0d0' },
    ...C.map(([, word, col]) => ({ k: 'drill', id: 'react', name: word.split(' · ')[0], sub: `What reacts with it: ${word.split(' · ')[1] || ''}`, right: '', col }))];
}
function zhStart(game, id) {
  game.closeMenu(); game.goTraining();
  const w = game.world, T0 = w && w.train, i = typeof DRILLS !== 'undefined' ? DRILLS.findIndex(D2 => D2.id === id) : -1;
  if (T0 && i > 0) { T0.drill = i - 1; T0.pick = true; }   // (the drill's own switch-over runs: training.js trainingTick)
}
// PRACTICE: the plain dummy (the FREE HITS drill) with the practice board; mode 'free' or 'real' (training.js TPRAC)
function zhPractice(game, mode) {
  game.closeMenu(); game.goTraining();
  const T0 = game.world && game.world.train; if (T0) { T0.practice = mode; T0.fromHall = true; }
}
// THE BAG AND CARDS IN PRACTICE (2026-12-05, the user: "able to enter bag/cards in training"): Tab or I opens the inventory
// over the dummy, and closing it rebuilds the hero from the deck so a changed card is on its key at once (refreshPlayer skips
// the arena, so practice rebuilds here: the same steps, minus the dog, who stays home)
// (2026-12-28, the user: "able to use back pack in training mode so we can swap our cards around": in every drill too, and with BAG on a phone,
// touch.js. Not while trying an Arcana from the book: nothing is saved there)
const zhBagOn = () => zhPracticeOn() || !!(game.scene === 'arena' && game.world && game.world.train && !game.tryBack);
const zhPracticeOn = () => !!(game.scene === 'arena' && game.world && game.world.train && game.world.train.practice);
{
  const base = updateArenaScene;
  updateArenaScene = dt => {
    if (zhBagOn() && !game.menu && hit('Tab', 'KeyI')) { game.openMenu(inventoryMenu(game)); return; }
    return base(dt);
  };
  const rp = game.refreshPlayer;
  game.refreshPlayer = function (...a) {
    if (!zhBagOn() || !this.profile) return rp.apply(this, a);
    const w = this.world, old = w.player, fresh = makePlayerActor(this.profile, 0, old.x, old.y);
    keepFightState(old, fresh);
    for (const b of fresh.sup || []) fresh.passives[b.k] = (fresh.passives[b.k] || 0) + b.v;
    if (fresh.kiSurge) kiSurgeStat(fresh, 2);
    fresh.hp = Math.max(1, Math.round(fresh.maxHp * old.hp / old.maxHp)); fresh.mp = Math.min(fresh.maxMp, old.mp);
    Object.assign(fresh, { dir: old.dir, marker: old.marker, pvp: old.pvp });
    w.actors[w.actors.indexOf(old)] = fresh; w.player = fresh;
    w.actors = w.actors.filter(x => !(x.ally && x.owner === old && !x.pet));
    spawnFamiliars(w, fresh);
  };
}
// free practice tops up MP for the level card at the moment it casts too (training.js tpTopUp)
{
  const base = lvCast;
  lvCast = (g, w, a) => { const c = lvCard(g.profile); if (c) tpTopUp(w, a, cardSpell(c)); return base(g, w, a); };
}
// Esc from practice goes back to the hall's PRACTICE tab (the hub first, so the world behind the hall is the hub's)
{
  const gh = game.goHub;
  game.goHub = function (...a) {
    const T0 = this.arena && this.arena.training && this.world && this.world.train, back = T0 && T0.fromHall && !this.tryBack;
    const r = gh.apply(this, a);
    if (back) this.openMenu(zscrMenu('hall', this.menu, { tab: 0 }));
    return r;
  };
}
function zhDojo(game) {
  const door = typeof townDoors === 'function' ? townDoors().find(d => d.role === 'dojo' && !d.dojoI) : null;
  game.closeMenu(); game.goTown('hall');
  const p = game.world && game.world.player; if (!door || !p) return;
  p.x = door.x; p.y = door.y + 18; p.dir = 0; enterHouse(game, door);
}
ZSCR.hall = {
  update(game, m) {
    m.tab = m.tab || 0; const rows = zhRows(game, m), nav = panelNav(m, rows.length, ZH.tabs.length);
    if (nav.back) { zscrClose(game, m); return; }
    if (!nav.ok) return; const r = rows[m.cur]; if (!r) return;
    if (r.k === 'practice') zhPractice(game, r.mode);
    else if (r.k === 'drill') zhStart(game, r.id);
    else if (r.k === 'dojo') zhDojo(game);
    else if (r.k === 'road' && typeof dojoRoadMenu === 'function') { game.closeMenu(); game.openMenu(Object.assign(dojoRoadMenu(), { zBack: m })); }
  },
  draw(game, m, now) {
    m.tab = m.tab || 0;
    panelMenu(m, { title: 'TRAINING HALL', tabs: ZH.tabs, rows: zhRows(game, m), info: [`Your level card works here too, if one is in its slot · Y in practice clears the board · Esc comes back here`, 'Y in the hall changes the drill · Esc there comes back to the hub', 'The Dojo is on Hearthvale\'s north street, between the General Store and the Card Hall', 'Fire on frozen, ice on burning, fire on poisoned: watch the word over the dummy'][m.tab],
      keys: '↑↓ choose · Q / E or ← →: tabs · Enter: go · Esc: back to the hub' }, now);
  },
};
// the Dojo Road opened from the hall comes back to it
{ const base = updateDojoRoad; updateDojoRoad = (game, m, ...a) => { const B = m.zBack; if (B) { const k = navInput(); if (k.back || k.ok) { game.closeMenu(); game.openMenu(B); return; } } return base(game, m, ...a); }; }
// the hub's TRAINING row opens the hall
{
  const base = hubChoose;
  hubChoose = (game, id, ...a) => (id === 'training' ? game.openMenu(zscrMenu('hall', game.menu, { tab: 0 })) : base(game, id, ...a));
  const T = HUB_OPTS.find(o => o.id === 'training'); if (T) T.sub = 'Practice, the dummy, the Dojo and the reactions drill';
}

;
// ==== js/ztownspots.js ====
'use strict';
// I3 (batch 5, 2026-11-27): THE SOUL ALTAR AND THE HALL OF ECHOES IN HEARTHVALE. The Raid Herald's board held raids, the weekly
// challenge, its shop, the Soul Altar and the Hall of Echoes. The Altar and the Hall now also have places of their own on the
// plaza by the fountain (worldgen.js VILLAGE.soulAltar / echoHall: the soul-wisp shrine 305:0 between two soul-flame braziers (was the golden box 100:55) south-west of the fountain, near the
// Herald, and the golden guardian statue 253:0 south-east of it). Walk up to one and Enter opens it; Esc closes it again. The
// Herald's rows for both stay as they were, so nobody loses the way in.
const ZTS = { reach: 24, tag: 90,
  spots: [
    { id: 'altar', at: () => VILLAGE.soulAltar, label: 'Soul Altar', col: '#d8c8ff', tagY: 40 },
    { id: 'hall', at: () => VILLAGE.echoHall, label: 'Hall of Echoes', col: '#9fe8ff', tagY: 100 },
  ] };
// a spot's place in the world: the middle of the ground just in front of its base
const ztsPos = S => { const A = S.at(); return { x: A[0] * T + TOWN_OX, y: (A[1] + 1) * T + 4 + TOWN_OY }; };
function ztsNear(w) {
  const p = w && w.player; if (!p || !w.overworld || w.interior || w.cave || w.rift || !VILLAGE.soulAltar) return null;
  let best = null, bd = ZTS.reach;
  for (const S of ZTS.spots) { const P = ztsPos(S), d = Math.hypot(P.x - p.x, P.y - p.y); if (d < bd) { bd = d; best = S; } }
  return best ? { S: best, d: bd } : null;
}
function ztsOpen(game, S) {
  if (S.id === 'altar' && typeof soulAltarMenu === 'function') { game.openMenu({ ...soulAltarMenu(), shrine: true }); return true; }
  if (S.id === 'hall' && typeof echoMenu === 'function') {
    const b = echoBeaten(game.profile).length;
    if (b < ECHO.min) { game.toast(echoWait(b), '#ffe9a8'); return true; }
    game.openMenu({ ...echoMenu(), shrine: true }); return true;
  }
  return false;
}
// Enter beside one opens it, unless a person with something to say stands nearer
{
  const base = townInteract;
  townInteract = (game, w) => {
    const N = ztsNear(w);
    if (N) {
      const p = w.player; let nearer = false;
      for (const a of w.actors) if (a.role && !a.away && dist(a, p) < N.d) { nearer = true; break; }
      if (!nearer && ztsOpen(game, N.S)) return true;
    }
    return base(game, w);
  };
}
// the names over them when you come close, and the Enter prompt at their foot (drawn among the world, in its own space)
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    const p = w && w.player; if (!p || !w.overworld || w.interior || !VILLAGE.soulAltar) return r;
    const N = ztsNear(w);
    for (const S of ZTS.spots) {
      const P = ztsPos(S); if (Math.hypot(P.x - p.x, P.y - p.y) > ZTS.tag) continue;
      items.push({ y: P.y + 40, draw: () => {
        worldTag([[S.label, S.col, 7.5]], P.x, P.y - S.tagY);
        if (N && N.S === S && !(window.GAME && GAME.menu)) text(`Enter: ${S.label}`, P.x, P.y + 10, '#ffe9a8', 7);
      } });
    }
    return r;
  };
}

;
// ==== js/journalhub.js ====
'use strict';
// I4 (batch 5, 2026-11-27): ONE JOURNAL. The record pages (log, diary and this session, the story journal, the Monster Book, the
// Fish Book, titles, card sets, curios, relics) overlapped, each behind its own key. They are now the tabs of one Journal:
// OVERVIEW (the pause menu's Journal list: unlocks, album, caves, guide, explainers) · LOG · DIARY · STORY · MONSTERS · FISH ·
// TITLES · SETS · CURIOS · RELICS. Each tab is the SAME screen as before, opened with a Journal tab bar along the top.
// Every old key and button (X log, Y titles, O sets, - the Monster Book, B at a fishing spot, the Curio Collector, the Relic Hall's
// circle, the story tracker, J on the map) still opens its screen, now with the bar, at its tab. Q / E (LB / RB) or a click/tap on
// the bar turns the tabs; a screen's own tabs move with [ / ] or PgUp / PgDn (LT / RT). Esc goes back where you came from: the
// game, or the Journal's OVERVIEW when you came in through the pause menu.
// Nothing new is saved: the tags live on the open menu only (m.jnl: its tab, m.jnlRet: 'pause' when entered from the pause menu).
const JNL_TABS = [
  { id: 'overview', label: 'OVERVIEW', col: '#ffe9a8' },
  { id: 'log', label: 'LOG', col: '#d8f0a8', lock: 'log' },
  { id: 'diary', label: 'DIARY', col: '#ffd0e8' },
  { id: 'story', label: 'STORY', col: '#ffd27a' },
  { id: 'monsters', label: 'MONSTERS', col: '#c8a8ff' },
  { id: 'fish', label: 'FISH', col: '#9fd8ff' },
  { id: 'titles', label: 'TITLES', col: '#e8be64', lock: 'log' },
  { id: 'sets', label: 'SETS', col: '#d8f0ff', lock: 'sets' },
  { id: 'curios', label: 'CURIOS', col: '#ffd8a0' },
  { id: 'relics', label: 'RELICS', col: '#ffb88a' },
];
// menu type -> its tab (glog also hosts this file's own pages: m.jpage = 'diary' | 'relics' | 'lock')
const JNL_TYPE = { glog: 'log', journal: 'story', mbook: 'monsters', tlbook: 'fish', titles: 'titles', sets: 'sets', curio: 'curios', ritual: 'relics' };
const JNL_BAR = { x: 8, y: 1, h: 13, gap: 2 };
const jnlTabRect = i => { const n = JNL_TABS.length, w = (VW - JNL_BAR.x * 2 - JNL_BAR.gap * (n - 1)) / n; return { x: JNL_BAR.x + i * (w + JNL_BAR.gap), y: JNL_BAR.y, w, h: JNL_BAR.h }; };
const jnlIdx = id => JNL_TABS.findIndex(t => t.id === id);
const jnlLocked = (game, T) => !!(T && T.lock && typeof unlocked === 'function' && !unlocked(game.profile, T.lock));
// the Journal only exists out in the world, with a hero
const jnlHere = game => game.scene === 'world' && !!game.profile && !!game.world;
// every old way in tags its screen with its tab
{
  const om = game.openMenu;
  game.openMenu = function (m, ...a) {
    try { if (m && !m.jnl && JNL_TYPE[m.type] && jnlHere(this)) m.jnl = JNL_TYPE[m.type]; } catch (e) {}
    return om.call(this, m, ...a);
  };
}
// a tab's screen, made fresh
function jnlMake(game, id) {
  const T = JNL_TABS[jnlIdx(id)], host = page => ({ type: 'glog', tab: 0, cur: 0, scroll: 0, t: 0, jpage: page });
  if (jnlLocked(game, T)) return { ...host('lock'), jlock: T.lock };
  if (id === 'log') return logMenu();
  if (id === 'diary') { const m = host('diary'); if (typeof diaryStart === 'function') diaryStart(m); return m; }
  if (id === 'story') return journalMenu(game);
  if (id === 'monsters') return monsterBookMenu();
  if (id === 'fish') return fishBook(null);
  if (id === 'titles') return titlesMenu();
  if (id === 'sets') return setsMenu();
  // (from the Journal the curios are the record only: they are handed in to the collector in person, curios.js)
  if (id === 'curios') return { ...curioMenu(), jnlView: true };
  if (id === 'relics') { const w = game.world, p = w && w.player; return w && w.hall && p && typeof nearRite === 'function' && nearRite(w, p) ? riteMenu() : host('relics'); }
  return null;
}
// the OVERVIEW tab: the pause menu, on its Journal list
function jnlOverview(ret) {
  const pm = pauseMenu(), i = pauseRowIdx('journal');
  pm.view = 'journal'; pm.t = 0; pm.jcur = 0; pm.jnl = 'overview'; pm.jnlRet = ret; pm.jnlKeyed = ret !== 'pause';
  if (i >= 0) pm.cur = i;
  return pm;
}
function jnlGo(game, from, id) {
  const ret = from.type === 'pause' ? (from.jnlKeyed ? from.jnlRet : 'pause') : from.jnlRet;
  const nm = id === 'overview' ? jnlOverview(ret) : jnlMake(game, id); if (!nm) return;
  nm.jnl = id; nm.jnlRet = ret;
  game.closeMenu(); game.openMenu(nm);
}
// (a screen in the middle of something keeps the keys: the Ritual forging, a card held up in the Monster Book, a page of the overview)
const jnlCanSwitch = m => !(m.type === 'ritual' && m.st !== 'pick') && !(m.type === 'mbook' && m.card) && !(m.type === 'pause' && m.view !== 'journal');
function jnlSwitchInput(game, m) {
  if (!jnlCanSwitch(m)) return false;
  const n = JNL_TABS.length, i = Math.max(0, jnlIdx(m.jnl)); let to = null;
  if (hit('KeyQ')) to = (i + n - 1) % n; else if (hit('KeyE')) to = (i + 1) % n;
  JNL_TABS.forEach((t, j) => { const B = jnlTabRect(j); if (clicked(B.x, B.y, B.w, B.h)) to = j; });
  consume('KeyQ', 'KeyE');
  if (to == null) return false;
  mouse.click = false;
  if (to !== i) jnlGo(game, m, JNL_TABS[to].id);
  return true;
}
// a screen's own tabs: [ / ] and PgUp / PgDn press its Q / E
function jnlInnerKeys() {
  if (hit('BracketLeft', 'PageUp')) pressed.add('KeyQ');
  if (hit('BracketRight', 'PageDown')) pressed.add('KeyE');
}
// after a screen closes itself: entered from the pause menu, Esc comes back to the Journal's OVERVIEW
function jnlAfter(game, m) {
  if (!game.menu && m.jnlRet === 'pause' && jnlHere(game)) game.openMenu(jnlOverview('pause'));
}
function drawJnlBar(game, m) {
  const cur = jnlIdx(m.jnl);
  ctx.fillStyle = 'rgba(12,8,6,0.94)'; ctx.fillRect(0, 0, VW, JNL_BAR.y + JNL_BAR.h + 1);
  ctx.fillStyle = 'rgba(201,168,90,0.55)'; ctx.fillRect(0, JNL_BAR.y + JNL_BAR.h + 1, VW, 0.8);
  JNL_TABS.forEach((T, i) => {
    const B = jnlTabRect(i), on = i === cur, lock = jnlLocked(game, T), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = on ? 'rgba(90,58,30,0.98)' : hov ? 'rgba(58,38,22,0.95)' : 'rgba(34,22,14,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? T.col : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.7; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(T.label, B.x + B.w / 2, B.y + B.h / 2 + 0.4, on ? T.col : lock ? '#a89c88' : '#e8e2cf', 7);
  });
}
// ---- this file's own pages (hosted on the log's menu type, which main.js already knows)
function jnlRelicRows(pr) {
  const on = new Set((pr.pedestals || []).filter(Boolean));
  return (pr.relics || []).slice().sort((a, b) => (on.has(b.uid) - on.has(a.uid)) || b.tier - a.tier)
    .map(r => ({ icon: r.icon, name: r.name, sub: `${relicLine(r)}${on.has(r.uid) ? ' · on a pedestal' : ''}`, col: rankColor(r.tier), right: on.has(r.uid) ? '◆' : '', rightCol: '#ffd27a' }));
}
function updateJnlPage(game, m, dt) {
  m.t = (m.t || 0) + dt;
  if (m.jpage === 'diary') {
    const pr = game.profile, D = pr.diary || [], back = hit(...KEYS_BACK);
    diaryNav(m, D.length);
    // (this session so far, as the title's recap will say it; counted once a second)
    if (!m.recapAt || m.t - m.recapAt > 1000) { m.recapAt = m.t || 1; const R0 = game.recap0; let R = null; try { R = R0 && R0.pr === pr && typeof recapBuild === 'function' ? recapBuild(R0) : null; } catch (e) {} m.recap = R; }
    if (back) game.closeMenu();
    return;
  }
  const n = m.jpage === 'relics' ? jnlRelicRows(game.profile).length : 0, nav = panelNav(m, n, 0);
  if (nav.back) game.closeMenu();
}
function drawJnlPage(game, m, now) {
  const pr = game.profile;
  if (m.jpage === 'diary') {
    const R = m.recap, head = R ? `Tonight so far: ${R.time} · ${R.parts.slice(0, 4).join(' · ')}` : 'Tonight so far: a quiet start';
    diaryDraw(game, m, pr.diary || [], pr, now, { y: 24, head, keys: '↑↓ read back · ←→ a page at a time · Q / E: Journal tabs · Esc: close' });
    return;
  }
  if (m.jpage === 'lock') {
    const U = typeof UNLOCK_BY === 'object' && UNLOCK_BY[m.jlock], lv = U && isFinite(U.lv) ? U.lv : null;
    panelMenu(m, { title: JNL_TABS[jnlIdx(m.jnl)] ? JNL_TABS[jnlIdx(m.jnl)].label : 'JOURNAL', rows: [], empty: lv ? `This page opens at level ${lv}` : 'This page opens later on your journey', info: U ? U.how : '', keys: 'Q / E: Journal tabs · Esc close' }, now);
    return;
  }
  const R = typeof resonanceOf === 'function' ? resonanceOf(pr) : [], rows = jnlRelicRows(pr);
  panelMenu(m, { title: `RELICS  ${rows.length}`, rows, empty: 'No relics yet: Guardians, mini bosses and black holes drop them',
    info: R.length ? R.slice(0, 3).map(x => `${x.name}: ${resoText(x)}`).join(' · ') : 'Matching relics on the Relic Hall pedestals at home wake a resonance',
    keys: '↑↓ look · the Relic Hall at home holds the pedestals and the Ritual · Esc close' }, now);
}
// ---- the wrappers: each tagged screen reads the bar first, then runs exactly as before; the bar is drawn on top
for (const [u, d] of [['updateLog', 'drawLog'], ['updateJournal', 'drawJournal'], ['updateMonsterBook', 'drawMonsterBook'], ['updateFishBook', 'drawFishBook'], ['updateTitlesMenu', 'drawTitlesMenu'], ['updateSets', 'drawSets'], ['updateCurio', 'drawCurio'], ['updateRitual', 'drawRitual']]) {
  const bu = window[u], bd = window[d]; if (typeof bu !== 'function' || typeof bd !== 'function') continue;
  window[u] = function (game, m, ...a) {
    if (!m || !m.jnl) return bu.call(this, game, m, ...a);
    if (!jnlHere(game)) { m.jnl = null; return bu.call(this, game, m, ...a); }
    if (jnlSwitchInput(game, m)) return;
    jnlInnerKeys();
    const r = m.jpage ? updateJnlPage(game, m, a[0] || 0) : bu.call(this, game, m, ...a);
    jnlAfter(game, m);
    return r;
  };
  window[d] = function (game, m, ...a) {
    const r = m && m.jpage ? drawJnlPage(game, m, a[0]) : bd.call(this, game, m, ...a);
    if (m && m.jnl && jnlHere(game) && jnlCanSwitch(m)) drawJnlBar(game, m);
    return r;
  };
}
// OVERVIEW: the pause menu's Journal list gets the bar too; reached by a key (not the pause menu), Esc leaves the Journal
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'journal' && jnlHere(game)) {
      m.jnl = 'overview';
      if (jnlSwitchInput(game, m)) return;
      if (m.jnlKeyed && hit(...KEYS_BACK) && (m.t || 0) > 120) { consume(...KEYS_BACK); game.closeMenu(); return; }
    }
    return up(game, m, dt);
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    const r = dp(game, m, now);
    if (m.view === 'journal' && jnlHere(game)) { m.jnl = 'overview'; drawJnlBar(game, m); }
    return r;
  };
}
// a controller: in a Journal screen LT / RT press [ / ] (the screen's own tabs); in play they stay block and the third spell
if (typeof PAD_BTN === 'object') for (const [b, key] of [[6, 'BracketLeft'], [7, 'BracketRight']]) {
  const base = PAD_BTN[b];
  PAD_BTN[b] = () => (!padPlay() && window.GAME && GAME.menu && GAME.menu.jnl ? key : base());
}

;
// ==== js/winterhearth.js ====
'use strict';
// K4 WINTER HEARTH (batch 6, 2026-11-27, the user: "BUILD IT"). From 18 to 31 December (real calendar: the same window as the
// Winter Hearth letter, mail.js MAIL_HOLIDAYS 'christmas', read from there) Hearthvale dresses for winter:
//   SNOW      a light, calm snowfall: town air's own Frostmere snowflakes (townair.js TAIR_LOOK[3]) over Hearthvale instead of
//             its petals, a little slower. Still only a dozen flakes on screen.
//   GARLANDS  a thin pine garland along the front eave of every house in town (bank 013), sagging a little between nails,
//             with red berries and small gold bows (at night the bows glow softly). Anchors set by hand per house picture.
//   LANTERNS  the Homecoming's string of paper lanterns (homecoming.js hcGarland), smaller, over the Dojo lane where it meets
//             the plaza: its two posts stand in the pair of round hedges either side of the lane (tiles 22 and 26, row 12).
//   MARKET    a small market stall (the Harvest Stall art, home_art 040:1) on the plaza's open sand south-east of the fountain
//             (tiles 25.7-27.6, rows 22-23: clear of the spawn point, the benches, the road, the lanes and every door), with a
//             vendor behind it. Enter beside it opens WINTER MARKET: warm treats and three winter decorations (only sold here,
//             in the house catalogue they show as locked with where to find them).
// Nothing is saved but what you buy (pr.items, pr.home.stock: the existing fields). Test: window.__whForce = true / false.
// Lantern Night (lanternnight.js) shares the stall: when both are on, the stall sells both lists.
const WHX = {
  look: { cols: ['#ffffff', '#e8f2ff', '#f4f8ff'], size: 2, fall: 9, sway: 12, glow: false },
  // the stall: its centre, the line its base stands on (village tiles), and its blocked foot
  stall: { tx: 26.6, ty: 23.94, art: '040:1', reach: 30, tag: 58 },
  arch: { tx: 24.4, ty: 12.9, half: 32 },
  vendor: '117',
  treats: [['warmmilk', 70], ['carrotcake', 110], ['pie', 150], ['cheesetoast', 240]],
  decor: [
    { id: 'wh_lantern', name: 'Hearth Lantern', fx: 'ember', art: '034:0', gold: 2500, comfort: 3 },
    { id: 'wh_shrub', name: 'Snowy Shrub', fx: 'frost', art: '034:6', gold: 2000, comfort: 2 },
    { id: 'wh_mat', name: 'Frosted Mat', fx: 'frost', art: '006:5', gold: 1500, comfort: 2, flat: true },
  ],
  // the garland's nails along each house picture's front eave (bank 013 frame -> frame-local pixels, left to right)
  eaves: {
    1: [[6, 49], [26, 42], [48, 37], [70, 42], [90, 49]], 2: [[2, 45], [13, 38], [24, 32], [35, 38], [46, 45]], 3: [[2, 45], [13, 38], [24, 32], [35, 38], [46, 45]],
    4: [[3, 45], [13, 38], [24, 33], [35, 38], [46, 45]], 5: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]], 7: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]],
    8: [[4, 32], [14, 35], [24, 36], [34, 35], [44, 32]], 9: [[19, 41], [29, 44], [38, 45], [47, 44], [57, 41]], 10: [[17, 34], [27, 37], [37, 38], [47, 37], [57, 34]],
    12: [[28, 38], [37, 35], [46, 34], [55, 35], [64, 38]], 13: [[6, 50], [21, 40], [36, 32], [51, 40], [66, 50]], 14: [[22, 33], [32, 37], [41, 38], [50, 37], [60, 33]],
  },
};
// the winter decorations: into the house catalogue (locked there: only the market sells them), tinted the luxhome way when it is loaded
for (const d of WHX.decor) {
  if (decorOf(d.id)) continue;
  let art = d.art;
  if (typeof LUX === 'object' && typeof HA === 'object' && HA.frames[d.art]) { art = `lux:${d.fx}:${d.art}`; HA.frames[art] = HA.frames[d.art]; }
  HOME_DECOR.push({ id: d.id, name: d.name, art, gold: d.gold, comfort: d.comfort, flat: d.flat, need: [() => false, 'Sold at the Winter Market in Hearthvale (18-31 Dec)'] });
}
// is it Winter Hearth? (the letter's own window; checked at most once a second)
function whxOn() {
  if (typeof window.__whForce === 'boolean') return window.__whForce;
  const t = Date.now(); if (whxOn.at && t - whxOn.at < 1000) return whxOn.v;
  const H = typeof MAIL_HOLIDAYS === 'object' && MAIL_HOLIDAYS.find(h => h.id === 'christmas'), from = H ? H.from : [12, 18], to = H ? H.to : [12, 31];
  const d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  whxOn.at = t; whxOn.v = md >= from[0] * 100 + from[1] && md <= to[0] * 100 + to[1];
  return whxOn.v;
}
// out in Hearthvale itself (the east end of the overworld), not in a house, cave or rift
const whxInTown = w => !!(w && w.overworld && !w.interior && !w.cave && !w.rift && w.player && w.player.x >= TOWN_OX - 4);
// the stall is out when Winter Hearth or Lantern Night is on (lanternnight.js lnxOn)
const whxLantern = () => typeof lnxOn === 'function' && lnxOn();
const whxStallOn = () => whxOn() || whxLantern();
const whxStallPos = () => ({ x: WHX.stall.tx * T + TOWN_OX, y: WHX.stall.ty * T + TOWN_OY });
// 1. SNOW: Frostmere's flakes over Hearthvale while it lasts
{
  const base = drawTownAir;
  drawTownAir = (world, cam, now) => {
    if (!cam || !whxOn() || tairTown(cam.x + WVW / 2) !== 'hv') return base(world, cam, now);
    const keep = TAIR_LOOK.hv; TAIR_LOOK.hv = WHX.look;
    try { return base(world, cam, now); } finally { TAIR_LOOK.hv = keep; }
  };
}
// 2. GARLANDS: Hearthvale's houses, found once per object list
function whxHouses(w) {
  const OB = w.objects || [];
  if (w._whxSrc !== OB || w._whxN !== OB.length) { w._whxSrc = OB; w._whxN = OB.length; w._whxH = OB.filter(o => o.bank === '013' && WHX.eaves[o.fi] && o.x >= TOWN_OX - 4); }
  return w._whxH;
}
function whxGarland(o, now, night) {
  const rec = objRec('013', o.fi), A = WHX.eaves[o.fi]; if (!rec || !A) return;
  const ox = Math.round(o.x + rec[4]), oy = Math.round(o.y + rec[5]), sag = 1.5;
  ctx.save(); ctx.globalAlpha = 1;
  for (let k = 0; k < A.length - 1; k++) {
    const [ax, ay] = A[k], [bx, by] = A[k + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = Math.round(ox + ax + (bx - ax) * u), y = Math.round(oy + ay + (by - ay) * u + sag * Math.sin(Math.PI * u));
      ctx.fillStyle = '#2e5e34'; ctx.fillRect(x, y, 1, 1);
      ctx.fillStyle = i % 2 ? '#5a9a4a' : '#2e5e34'; ctx.fillRect(x, y - 1, 1, 1);
    }
    // a cluster of red berries where it hangs lowest
    const mx = Math.round(ox + (ax + bx) / 2), my = Math.round(oy + (ay + by) / 2 + sag);
    ctx.fillStyle = '#d8453a'; ctx.fillRect(mx, my + 1, 2, 2); ctx.fillStyle = '#96281f'; ctx.fillRect(mx, my + 2, 1, 1); ctx.fillStyle = '#ffb0a0'; ctx.fillRect(mx + 1, my + 1, 1, 1);
  }
  // small gold bows on the nails between; a soft warm glow on them at night
  for (let k = 1; k < A.length - 1; k++) {
    const x = ox + A[k][0], y = oy + A[k][1];
    if (night > 0.2) { ctx.globalAlpha = 0.25 * night * (0.8 + 0.2 * Math.sin(now / 900 + k + o.x)); ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x + 0.5, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillStyle = '#e8a83a'; ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
}
// 3. the Homecoming lanterns over the Dojo lane, smaller, their posts in the two round hedges
function whxArch(now) {
  if (typeof hcGarland !== 'function') return;
  const x = WHX.arch.tx * T + TOWN_OX, y = WHX.arch.ty * T + TOWN_OY, s = WHX.arch.half / 60;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y - 82 * s)); ctx.scale(s, s); hcGarland(now); ctx.restore();
}
// 4. THE STALL: the Harvest Stall art with its vendor behind it
function whxVendorNpc() { const L = whxLantern() && typeof LNX === 'object' ? LNX.vendor : WHX.vendor; return D.npcs[L] ? L : Object.keys(D.npcs)[0]; }
function whxDrawVendor(x, y) {
  const B = D.npcs[whxVendorNpc()], e = B && B.anims && B.anims.idle && B.anims.idle[2] && B.anims.idle[2][0]; if (!e) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(B, e, Math.round(x), Math.round(y)); ctx.restore();
}
function whxDrawStall(now) {
  const P = whxStallPos(), sx = P.x, by = P.y;
  drawHomeArt(WHX.stall.art, sx, by - 10);
  // a short string of lanterns along the stall's top: warm for winter, the season week's colour on Lantern Night
  const col = whxLantern() && typeof lnxWeek === 'function' ? lnxWeek().col : '#ffcf7a';
  ctx.save(); ctx.strokeStyle = 'rgba(60,40,24,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sx - 14, by - 29); ctx.quadraticCurveTo(sx, by - 24, sx + 14, by - 29); ctx.stroke();
  for (const [dx, dy] of [[-7, -27.5], [0, -26.5], [7, -27.5]]) { ctx.fillStyle = col; rrect(ctx, sx + dx - 1.5, by + dy, 3, 4, 1); ctx.fill(); ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(sx + dx - 0.5, by + dy + 2.5, 1, 1); }
  ctx.restore();
}
function whxStallNear(w) {
  if (!whxStallOn() || !whxInTown(w)) return null;
  const P = whxStallPos(), p = w.player, d = Math.hypot(P.x - p.x, P.y + 4 - p.y);
  return d < WHX.stall.reach ? d : null;
}
// the stall's foot is solid (only while it is out): the lower half of its picture
function whxBlock(w) {
  if (w._whxBlk || !w.overworld || !w.blocked) return; w._whxBlk = true;
  const base = w.blocked;
  w.blocked = (x, y, a) => { if (whxStallOn()) { const P = whxStallPos(); if (x > P.x - 14 && x < P.x + 14 && y > P.y - 14 && y < P.y + 1) return true; } return base(x, y, a); };
}
// everything in the world's depth order (sideareas.js drawSideShrines hands out the list)
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    if (!w || !w.overworld || w.interior || !w.player || !w.cam) return r;
    const winter = whxOn(), lantern = whxLantern(); if (!winter && !lantern) return r;
    const cam = w.cam, Z = w.zoom || ZOOM, vw = VW / Z, vh = VH / Z, seen = (x, y, m) => x > cam.x - m && x < cam.x + vw + m && y > cam.y - m && y < cam.y + vh + m * 2;
    if (cam.x + vw < TOWN_OX - 40) return r;   // (nowhere near Hearthvale)
    const night = typeof nightK === 'function' ? nightK(GAME.profile) : 0;
    if (winter) for (const o of whxHouses(w)) if (seen(o.x, o.y, 100)) items.push({ y: (o.sortY ?? o.bottom ?? o.y) + 0.01, draw: () => whxGarland(o, now, night) });
    const ax = WHX.arch.tx * T + TOWN_OX, ay = WHX.arch.ty * T + TOWN_OY;
    if (seen(ax, ay, 80)) items.push({ y: ay, draw: () => whxArch(now) });
    const P = whxStallPos();
    if (seen(P.x, P.y, 60)) {
      whxBlock(w);
      items.push({ y: P.y - 23, draw: () => whxDrawVendor(P.x, P.y - 22) });
      items.push({ y: P.y, draw: () => whxDrawStall(now) });
      const near = whxStallNear(w), title = whxMarketName();
      if (Math.hypot(P.x - w.player.x, P.y - w.player.y) < 90) items.push({ y: P.y + 40, draw: () => {
        worldTag([[title, lantern ? lnxWeek().col : '#ffe0b0', 7.5]], P.x, P.y - WHX.stall.tag);
        if (near != null && !(window.GAME && GAME.menu)) text(`Enter: ${title}`, P.x, P.y + 10, '#ffe9a8', 7);
      } });
    }
    return r;
  };
}
const whxMarketName = () => whxLantern() ? (whxOn() ? 'Lantern Night Market' : 'Lantern Night Stall') : 'Winter Market';
// Enter beside the stall opens it, unless a person with something to say stands nearer
{
  const base = townInteract;
  townInteract = (game, w) => {
    const d = whxStallNear(w);
    if (d != null) {
      const p = w.player; let nearer = false;
      for (const a of w.actors) if (a.role && !a.away && dist(a, p) < d) { nearer = true; break; }
      if (!nearer) { game.openMenu(whxMenu()); return true; }
    }
    return base(game, w);
  };
}
// THE MENU: the shared shop panel (home.js panelMenu / panelNav), buy only
function whxMenu() { return { type: 'whstall', cur: 0, scroll: 0 }; }
function whxRows(game) {
  const pr = game.profile, H = homeBits(pr), out = [], gold = pr.gold || 0;
  const food = (id, price, sub) => { if (ITEMS[id] && !out.some(r => r.item === id)) out.push({ item: id, icon: itemIcon(id), name: ITEMS[id].name, sub: sub || ITEMS[id].desc, right: fmtG(price), price, rightCol: gold >= price ? '#ffd23f' : '#8a6a4a' }); };
  if (whxLantern() && typeof lnxRows === 'function') for (const [id, price, sub] of lnxRows(pr)) food(id, price, sub);
  if (whxOn()) {
    for (const [id, price] of WHX.treats) food(id, price);
    for (const d0 of WHX.decor) {
      const d = decorOf(d0.id); if (!d) continue;
      const draw = typeof luxRowDraw === 'function' && d.art.slice(0, 4) === 'lux:' ? luxRowDraw(d) : decorRow(d);
      out.push({ decor: d, draw, name: d.name, sub: `Decoration · Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: fmtG(d0.gold), price: d0.gold, rightCol: gold >= d0.gold ? '#ffd23f' : '#8a6a4a' });
    }
  }
  return out;
}
function updateWhStall(game, m) {
  if (!whxStallOn()) { game.closeMenu(); return; }
  const pr = game.profile, rows = whxRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${fmtG(r.price)})`, '#ff8a8a'); return; }
  pr.gold -= r.price;
  if (r.decor) { const H = homeBits(pr); H.stock[r.decor.id] = (H.stock[r.decor.id] || 0) + 1; game.toast(`Bought the ${r.decor.name}: place it at home (Decorate > PLACE)`, '#ffd27a'); }
  else { addItem(pr, r.item, 1); game.toast(`Bought ${ITEMS[r.item].name}`, '#ffe9a8'); }
  game.save();
}
function drawWhStall(game, m, now) {
  const lantern = whxLantern(), W = lantern && typeof lnxWeek === 'function' ? lnxWeek() : null;
  panelMenu(m, { title: whxMarketName().toUpperCase(), gold: game.profile.gold || 0, rows: whxRows(game), empty: 'The stall is packing up for tonight.',
    info: lantern ? `Lantern Night · ${W ? W.name : ''} treats` : 'Winter Hearth · 18-31 December', keys: '↑↓ choose · Enter buy · Esc close' }, now);
}
MAIN_MENU_UPDATE.whstall = (g, m2, d) => updateWhStall(g, m2, d);
MAIN_MENU_DRAW.whstall = (g, m2, t) => drawWhStall(g, m2, t);

;
//# sourceMappingURL=zch_35.js.map
