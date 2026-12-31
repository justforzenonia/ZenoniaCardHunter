'use strict';
// WORLD DAMAGE (2026-12-30, the user: "dragonball z battle of gods has a global counter i want one but for damage"; BUILD IT: A).
// After js/crowd.js. The server's side: tools/serve.py /crowd/sync (dmg in; wdmg, helpers and took back).
//   THE NUMBER   every hunter's damage added up since the first day. It never starts again. Shown on the hub under INVADE and on TOGETHER.
//   THE BAR      this week's, with the four gifts (crowd.js CR_GIFTS). It took the place of the weekly monster goal and goes on from it.
//                It does not count damage: a Lv 250 hero does 20,000 times a Lv 68 hero's and would fill it alone. It counts health taken:
//                a whole monster is 1, a boss 10, whatever anyone's level. At most WDG.minute a minute.
// What counts: hits, burns and helpers' blows on foes out in the world, caves, tower, rifts and raids. No dummies, no training, no arena, no duels.
// What is not sent yet is kept in the save (pr.crowd.w damage, .ek health), so an offline day is added at the next connection.
// pr.crowd: w, ek, wme (your damage this week), k (your health taken this week), wt (the last total seen), wv (the number last shown)
const WDG = { call: 1e12, need: 20, boss: 10, minute: 150, first: 1800, glide: 52000, y: 342, h: 13 };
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
const wdTotal = g => { const C = crPr(g.profile), t = CRX.d && CRX.d.wdmg != null ? CRX.d.wdmg : C.wt; return t == null ? null : t + Math.floor(C.w || 0); };

// ---- THE HUB'S STRIP, under INVADE
const wdNews = g => { const t = g.toasts && g.toasts[0]; return t ? clamp(Math.min((TOAST_LOOK.life - t.t) / 400, t.t / 200), 0, 1) : 0; };   // (how much of a message shows)
const wdBox = () => ({ x: HUB_L.right.x, y: WDG.y, w: HUB_L.right.w, h: WDG.h });
// the number runs up from where you last saw it, then climbs with each minute's news
function wdShown(g, now) {
  const C = crPr(g.profile), T = wdTotal(g); if (T == null) return null; const still = typeof SET !== 'undefined' && SET.motion;
  if (WDX.pr !== g.profile) { WDX.pr = g.profile; WDX.from = WDX.to = Math.min(T, C.wv || 0); WDX.t0 = now; WDX.ms = 0; }
  const k = WDX.ms > 0 ? clamp((now - WDX.t0) / WDX.ms, 0, 1) : 1, v = WDX.from + (WDX.to - WDX.from) * (WDX.ms === WDG.first ? 1 - (1 - k) ** 3 : k);
  if (T !== WDX.to) { const quick = WDX.ms === 0 || now - WDX.seen > 2000; WDX.from = Math.min(v, T); WDX.to = T; WDX.t0 = now; WDX.ms = still ? 1 : quick ? WDG.first : WDG.glide; }
  WDX.seen = now; C.wv = Math.round(v); return Math.round(v);
}
function drawWorldDmg(g, m, now) {
  const { x, y, w, h } = wdBox(), c = y + h / 2, hov = !!m.wdOn || (mouse.x >= x && mouse.x < x + w && mouse.y >= y - 4 && mouse.y < VH), D = CRX.d, n = wdShown(g, now);
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, hov ? 'rgba(74,48,24,0.96)' : 'rgba(36,24,15,0.94)'); bg.addColorStop(1, hov ? 'rgba(30,18,14,0.96)' : 'rgba(8,6,16,0.95)');
  ctx.fillStyle = bg; rrect(ctx, x, y, w, h, 4); ctx.fill(); hubFrame(x - 4, y - 4, w + 8, h + 8, 0.4);
  // (the hub's own messages are read here too, main.js drawToasts: the strip's words fade out while one shows)
  const news = Math.min(1, wdNews(g) * 2); if (news >= 0.98) return; ctx.save(); ctx.globalAlpha *= 1 - news;
  const tw = goldTextW('WORLD DAMAGE', 7.5); goldText('WORLD DAMAGE', x + 12 + tw / 2, c, 7.5, {});
  let R = x + w - 10; const on = invServer();
  if (D && on) {
    const k = Math.min(1, D.goal / D.target), pw = textW('100%', 7.5), bw = 80, bx = R - pw - 7 - bw;
    text(`${Math.floor(k * 100)}%`, R, c, '#ffe08a', 7.5, 'right');
    ctx.fillStyle = '#0c0705'; ctx.fillRect(bx, c - 2.5, bw, 5); ctx.fillStyle = '#f0b81e'; ctx.fillRect(bx + 1, c - 1.5, (bw - 2) * k, 3); ctx.fillStyle = '#ffe98a'; ctx.fillRect(bx + 1, c - 1.5, (bw - 2) * k, 1);
    ctx.strokeStyle = 'rgba(232,190,100,0.8)'; ctx.lineWidth = 0.7; ctx.strokeRect(bx, c - 2.5, bw, 5);
    for (const q of [0.25, 0.5, 0.75]) { ctx.fillStyle = q <= k ? '#6a4300' : '#c9a45a'; ctx.fillRect(bx + bw * q - 0.4, c - 1.5, 0.8, 3); }
    text('This week', bx - 6, c, '#f0e2c2', 7, 'right'); R = bx - 6 - textW('This week', 7);
  } else { const s = on ? 'Looking for the others…' : 'Go online to add yours'; text(s, R, c, '#f0e2c2', 7, 'right'); R -= textW(s, 7); }
  if (n != null) {
    const s = n.toLocaleString('en-US'); if (!WDX.pic || s !== WDX.str && (now - WDX.at > 45 || now < WDX.at)) { WDX.pic = dmgMake(WDX.pic || document.createElement('canvas'), s, DMG_TOTAL, false); WDX.str = s; WDX.at = now; }
    const t = ctx.getTransform(), L = x + 12 + tw, room = R - L - 8; let z = Math.max(1, Math.round(t.a * 0.9)); while (z > 1 && WDX.pic.width * z / t.a > room) z--;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; dmgPut(t, WDX.pic, (L + R) / 2, c, z); ctx.restore();
  }
  ctx.restore();
}
{ const dh = drawHub; drawHub = (game, m, now) => { const c = m.cur; if (m.wdOn) m.cur = -1; let r; try { r = dh(game, m, now); } finally { m.cur = c; } try { if (game.profile) drawWorldDmg(game, m, now); } catch (e) { if (!drawWorldDmg.warned) { drawWorldDmg.warned = true; console.warn('world damage', e); } } return r; }; }
{ const uh = updateHub; updateHub = (game, m, dt) => {
  if (!game.profile || game.invSeek && game.invSeek.go) return uh(game, m, dt);
  const B = wdBox(), open = () => { mouse.click = false; m.wdOn = false; game.openMenu(crowdMenu()); };
  if ((m.t || 0) >= HUBTAP.ms && clicked(B.x, B.y - 4, B.w, VH - B.y + 4)) { open(); return; }
  if (m.wdOn) {
    if (hit('ArrowUp', 'KeyW')) { m.wdOn = false; m.invOn = true; return; }
    if (hit('Enter', 'Space', 'KeyJ')) { open(); return; }
    if (hit('ArrowDown', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD')) return;
    if (mouse.click) m.wdOn = false;
  } else if (m.invOn && hit('ArrowDown', 'KeyS')) { m.invOn = false; m.wdOn = true; return; }
  return uh(game, m, dt);
}; }
