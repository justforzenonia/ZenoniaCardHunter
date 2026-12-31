'use strict';
// WORLD DAMAGE (2026-12-30, the user: "dragonball z battle of gods has a global counter i want one but for damage"; BUILD IT: A).
// After js/crowd.js. The server's side: tools/serve.py /crowd/sync (dmg in; wdmg, helpers and took back).
//   LIVE         /crowd/dmg, every few seconds (wdLive below)
//   THE NUMBER   every hunter's damage added up since the first day. It never starts again. Shown on the hub beside INVADE and on TOGETHER.
//   THE BAR      this week's, with the four gifts (crowd.js CR_GIFTS). It took the place of the weekly monster goal and goes on from it.
//                It does not count damage: a Lv 250 hero does 20,000 times a Lv 68 hero's and would fill it alone. It counts health taken:
//                a whole monster is 1, a boss 10, whatever anyone's level. At most WDG.minute a minute.
// What counts: hits, burns and helpers' blows on foes out in the world, caves, tower, rifts and raids. No dummies, no training, no arena, no duels.
// What is not sent yet is kept in the save (pr.crowd.w damage, .ek health), so an offline day is added at the next connection.
// pr.crowd: w, ek, wme (your damage this week), k (your health taken this week), wt (the last total seen), wv (the number last shown)
const WDG = { call: 1e12, need: 20, boss: 10, minute: 150, first: 1800, glide: 3600, live: 1.25e11, liveKills: 250, send: 6000, look: 3000, h: 13 };
const WDX = { left: new WeakMap(), mt: 0, mn: 0, pr: null, from: 0, to: 0, t0: 0, ms: 0, sent: false, pic: null, str: '', at: 0, g: { t: 0, n: 0 } };
const wdBoss = m => !!(m && (m.boss || m.miniBoss || m.eveBoss || m.wboss || m.guardian != null && m.guardian !== false));
// health taken from a foe: s, a share of one whole foe
function wdWork(g, m, s) {
  if (!(s > 0)) return; const C = crWk(g), now = performance.now(); if (now - WDX.mt > 60000 || now < WDX.mt) { WDX.mt = now; WDX.mn = 0; }
  const n = Math.min(s * (wdBoss(m) ? WDG.boss : 1), WDG.minute - WDX.mn); if (n > 0) { WDX.mn += n; C.k = (C.k || 0) + n; C.ek = (C.ek || 0) + n; }
}
function wdAdd(g, n) { if (!(n > 0) || !isFinite(n)) return; const C = crWk(g); n = Math.min(Math.round(n), WDG.call); C.w = Math.min(9e15, (C.w || 0) + n); C.wme = Math.min(9e15, (C.wme || 0) + n); }
// a blow landed (dmgfont.js dmgTally; def null: a burn's or poison's tick). Only this player's own: a co-op friend counts theirs on their side
function wdHit(h, def, n) {
  const g = window.GAME, w = g && g.world; if (!g || !g.profile || g.scene !== 'world' || !w || h !== w.player || stayGuest(g)) return;
  if (def ? def.dummy || def.ally || def.pet || def.netGid || def.coop2 : h.tallyDummy) return;
  if (!isFinite(n)) return; wdAdd(g, n); if (!def || def.kind !== 'monster' || !(def.maxHp > 0)) return;
  const L = WDX.left.has(def) ? WDX.left.get(def) : 1, s = Math.min(L, n / def.maxHp); if (s > 0) { WDX.left.set(def, L - s); wdWork(g, def, s); }
}
// a foe is down (crowd.js onMonsterKill): what no blow took from it (a curse, a black hole) is yours too, unless friends are here to have done it
function wdKill(g, m) { const L = WDX.left.has(m) ? WDX.left.get(m) : 1; WDX.left.set(m, 0); if (typeof netPartyGuests === 'function' && netPartyGuests()) return; wdWork(g, m, L); }
// a guest in a friend's world: their blows land on the host's side, so they are read off their own TOTAL DAMAGE, and a kill is a foe
{ const base = netKillHooks; netKillHooks = (game, w, K, ...a) => { const r = base(game, w, K, ...a); try { if (K && game.profile) wdWork(game, { miniBoss: K.mini, guardian: K.guardian }, 1); } catch (e) {} return r; }; }
setInterval(() => { try {
  const g = window.GAME, p = g && g.world && g.world.player, G = WDX.g; if (!p || !g.profile || g.scene !== 'world' || !stayGuest(g)) { G.t = G.n = 0; return; }
  const t = p.tally || 0, n = p.tallyN || 0; if (!(p.tallyT > 0)) { G.t = G.n = 0; return; }
  wdAdd(g, n < G.n || t < G.t ? t : t - G.t); G.t = t; G.n = n;
} catch (e) {} }, 400);
// the server has them (took): what was sent is no longer waiting. An older server knows no world damage: it stays with you
function wdSent(g, r, kills, dmg) {
  const C = crWk(g); if (r.took === false) return; C.ek = Math.max(0, (C.ek || 0) - kills); if (r.wdmg == null) return;
  C.w = Math.max(0, (C.w || 0) - dmg); C.wt = r.wdmg; if (dmg > 0 && !WDX.sent) { WDX.sent = true; if (g.save) g.save(); }   // (a waiting day is not sent twice)
}
// ---- LIVE (2026-12-31, the user: "make sure the world damage updates in real time"): a small call of its own, /crowd/dmg. In a fight what
// you did goes out every 6 s; with the hub or TOGETHER open the number is read every 3 s, and runs up to the new one without stopping.
// It stops while the page is hidden or nobody is at the game. The minute's sync still counts too (it takes a big offline day).
const WDL = { sent: -1e9, look: -1e9, wait: 0, fail: 0, asking: false };
const wdLooking = g => !!(g.menu && (g.menu.type === 'crowd' || g.scene === 'hub' && g.menu.type === 'hub'));
function wdLive(g) {
  if (!g || !g.profile || g.scene === 'title' || !invServer() || document.hidden || CRX.test || WDL.asking || CRX.busy) return;
  const now = performance.now(); const look = wdLooking(g); if (now < WDL.wait || now - STAY.at > (look ? 300000 : STAY.idle)) return;
  const pr = g.profile, C = crWk(g), was = CRX.d, send = now - WDL.sent >= WDG.send, kills = send ? Math.min(WDG.liveKills, Math.floor(C.ek || 0)) : 0, dmg = send ? Math.min(WDG.live, Math.floor(C.w || 0)) : 0;
  if (!(kills || dmg) && !(look && now - WDL.look >= WDG.look)) return;
  if (kills || dmg) { WDL.sent = now; CRX.busy = true; } WDL.look = now; WDL.asking = true;
  crPost('dmg', { kills, dmg }).then(r => {
    WDL.fail = 0; if (g.profile !== pr || r.wdmg == null || !(kills || dmg) && CRX.d !== was) return;   // (a sync came in between: its number is newer)
    if (kills || dmg) wdSent(g, r, kills, dmg); else C.wt = r.wdmg;
    const D = CRX.d; if (D) { D.wdmg = r.wdmg; if (D.wk === r.wk) { D.goal = r.goal; D.target = r.target; D.helpers = r.helpers; crGoalPay(g); } }
  }).catch(() => { WDL.fail++; WDL.wait = performance.now() + Math.min(300000, 15000 * 2 ** Math.min(5, WDL.fail - 1)); }).finally(() => { WDL.asking = false; if (kills || dmg) CRX.busy = false; });
}
setInterval(() => { try { wdLive(window.GAME); } catch (e) { if (!wdLive.warned) { wdLive.warned = true; console.warn('world damage live', e); } } }, 500);
const wdTotal = g => { const C = crPr(g.profile), t = CRX.d && CRX.d.wdmg != null ? CRX.d.wdmg : C.wt; return t == null ? null : t + Math.floor(C.w || 0); };

// ---- THE HUB'S TILE, beside INVADE (2026-12-31, the user: "world damage bar is small and other notifications overlap it", then "lets go with B".
// It was a thin strip under INVADE that the hub's messages were read in. They have a line of their own at the foot now: main.js drawToasts)
const wdBox = () => { const T = INV_TILE(); return { x: T.x + T.w + HUB_L.gap, y: T.y, w: T.w, h: T.h }; };
// the number runs up from where you last saw it, then keeps climbing with the live news
function wdShown(g, now) {
  const C = crPr(g.profile), T = wdTotal(g); if (T == null) return null; const still = typeof SET !== 'undefined' && SET.motion;
  if (WDX.pr !== g.profile) { WDX.pr = g.profile; WDX.from = WDX.to = Math.min(T, C.wv || 0); WDX.t0 = now; WDX.ms = 0; }
  const k = WDX.ms > 0 ? clamp((now - WDX.t0) / WDX.ms, 0, 1) : 1, v = WDX.from + (WDX.to - WDX.from) * (WDX.ms === WDG.first ? 1 - (1 - k) ** 3 : k);
  if (T !== WDX.to) { const quick = WDX.ms === 0 || now - WDX.seen > 2000; WDX.from = Math.min(v, T); WDX.to = T; WDX.t0 = now; WDX.ms = still ? 1 : quick ? WDG.first : WDG.glide; }
  WDX.seen = now; C.wv = Math.round(v); return Math.round(v);
}
function drawWorldDmg(g, m, now) {
  const B = wdBox(), on = !!m.wdOn, { x, w, h } = B, y = B.y + (on ? -2 : 0), col = '#ffd83f', D = CRX.d, n = wdShown(g, now), net = invServer();
  // (the glass, the gold wash, the inner line, the frame and the bevel are INVADE's, invasion.js drawInvTile)
  ctx.save(); ctx.shadowColor = on ? hexA(col, 0.6) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 10 : 4) * RES; ctx.shadowOffsetY = on ? 0 : 1.5 * RES;
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, on ? 'rgba(66,46,18,0.97)' : 'rgba(42,29,16,0.95)'); bg.addColorStop(1, 'rgba(12,8,14,0.94)');
  ctx.fillStyle = bg; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = on ? hexA(col, 0.9) : 'rgba(190,140,50,0.5)'; ctx.lineWidth = on ? 1.2 : 0.7; rrect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 5); ctx.stroke();
  hubFrame(x - 3, y - 3, w + 6, h + 6, 0.62);
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.10)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, w - 8, 7); }
  iconCentered('items', homeIcon(66), x + 27, y + 26, 36); goldText('WORLD DAMAGE', x + 51 + goldTextW('WORLD DAMAGE', 12) / 2, y + 16, 12, {});
  if (n != null) {
    const s = n.toLocaleString('en-US'); if (!WDX.pic || s !== WDX.str && (now - WDX.at > 45 || now < WDX.at)) { WDX.pic = dmgMake(WDX.pic || document.createElement('canvas'), s, DMG_TOTAL, false); WDX.str = s; WDX.at = now; }
    // (as big as fits, in whole screen pixels: a longer number is drawn a step smaller)
    const t = ctx.getTransform(), room = w - 51 - 9; let z = Math.max(1, Math.round(t.a * 1.55)); while (z > 1 && WDX.pic.width * z / t.a > room) z--;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; dmgPut(t, WDX.pic, x + 50 + WDX.pic.width * z / t.a / 2, y + 36, z); ctx.restore();
  }
  const by = y + 58;
  if (D && net) {
    // (a phone's BACK button lies over the tile's corner: the bar stops before it)
    const k = Math.min(1, D.goal / D.target), pw = textW('100%', 8), end = x + w - (typeof TOUCH !== 'undefined' && TOUCH.on ? 26 : 11), bx = x + 13 + textW('This week', 7.5) + 7, bw = end - pw - 6 - bx;
    text('This week', x + 13, by, '#f0e2c2', 7.5, 'left'); text(`${Math.floor(k * 100)}%`, end, by, '#ffe08a', 8, 'right');
    ctx.fillStyle = '#0c0705'; ctx.fillRect(bx, by - 4, bw, 8); ctx.fillStyle = '#f0b81e'; ctx.fillRect(bx + 1, by - 3, (bw - 2) * k, 6); ctx.fillStyle = '#ffe98a'; ctx.fillRect(bx + 1, by - 3, (bw - 2) * k, 1.5);
    ctx.strokeStyle = 'rgba(232,190,100,0.9)'; ctx.lineWidth = 0.8; ctx.strokeRect(bx, by - 4, bw, 8);
    for (const q of [0.25, 0.5, 0.75]) { ctx.fillStyle = q <= k ? '#6a4300' : '#c9a45a'; ctx.fillRect(bx + bw * q - 0.4, by - 3, 0.8, 6); }
  } else text(net ? 'Looking for the others…' : 'Go online to add yours', x + 13, by, '#f0e2c2', 7.5, 'left');
}
{ const dh = drawHub; drawHub = (game, m, now) => { const c = m.cur; if (m.wdOn) m.cur = -1; let r; try { r = dh(game, m, now); } finally { m.cur = c; } try { if (game.profile) drawWorldDmg(game, m, now); } catch (e) { if (!drawWorldDmg.warned) { drawWorldDmg.warned = true; console.warn('world damage', e); } } return r; }; }
{ const uh = updateHub; updateHub = (game, m, dt) => {
  if (!game.profile || game.invSeek && game.invSeek.go) return uh(game, m, dt);
  const B = wdBox(), open = () => { mouse.click = false; m.wdOn = false; game.openMenu(crowdMenu()); };
  if ((m.t || 0) >= HUBTAP.ms && clicked(B.x, B.y, B.w, B.h)) { open(); return; }
  if (m.wdOn) {
    if (hit('ArrowUp', 'KeyW')) { m.wdOn = false; return; }
    if (hit('ArrowLeft', 'KeyA')) { m.wdOn = false; m.invOn = true; return; }
    if (hit('Enter', 'Space', 'KeyJ')) { open(); return; }
    if (hit('ArrowDown', 'KeyS', 'ArrowRight', 'KeyD')) return;
    if (mouse.click) m.wdOn = false;
  } else if (m.invOn) { if (hit('ArrowRight', 'KeyD')) { m.invOn = false; m.wdOn = true; return; } }
  // (down from the bottom row goes to the tile under you)
  else if (m.cur >= 0 && HUB_OPTS[m.cur] && HUB_BTN(m.cur).row === HUB_GRID.length - 1 && HUB_BTN(m.cur).x + HUB_BTN(m.cur).w / 2 > B.x && hit('ArrowDown', 'KeyS')) { m.wdOn = true; return; }
  return uh(game, m, dt);
}; }
