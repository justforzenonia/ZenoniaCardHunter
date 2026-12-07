'use strict';
// AUTO-SELL (2026-12-03; the user: "add auto sell gear but have option up to what rarity same cards", then "begin").
// Gear and cards found as loot (dropped on the ground, or loot from a co-op friend) at or below the rank you pick are sold the
// moment you pick them up, for the same gold as selling them yourself (home.js sellGear / sellCard). One setting for gear and
// one for cards, per hero (pr.autoSell): OFF, or F up to SSS. SSS+ is never sold this way.
// Never sold: one-of-a-kind rewards (d.force), LEVEL cards, fusions, skill and arcana cards, a card of a kind you don't own yet
// (while that tick is on), set pieces (while that tick is on), socketed gear and any piece that would be an upgrade for you. Mail, quest rewards,
// summons, trades and market buys are not loot and are never sold. Cards and gear you already hold are never touched.
// Where: P or the gold "AUTO" chip (top right of the CHARACTER page) on the BAG and CARDS pages of the inventory, and P in Storage at home.
// What was sold: a quiet line in the log ("Auto-sold [C] Iron Helm · +136 G"), today's tally in the panel, and SEE SOLD (X)
// lists each one (kept until the day ends, newest first).
// CARDS PAY SOULS (2026-12-07, the user's list item 4, "what you think is best"): an auto-sold card is melted, not sold: it pays the
// Souls melting it at the Big Summon would (bigsummon.js SOUL.per by rank), so spares feed summon coins. Gear still sells for gold.
const AS = { ui: null, top: 8, keep: 150, B: { x: 100, y: 64, w: 440, h: 272 }, chip: { x: 528, y: 62, w: 58, h: 15 }, loot: 0 };
function asState(pr) {
  const S = pr.autoSell || (pr.autoSell = { gear: -1, card: -1, keepNew: true, keepSet: true });
  const d = dayNo();
  if (S.day !== d) { S.day = d; S.sold = []; S.ng = 0; S.nc = 0; S.gold = 0; S.souls = 0; }
  return S;
}
// a card of this kind is already yours (in the bag or in Storage at home)
const asOwnKind = (pr, sp) => (pr.cards || []).some(c => c && c.sp === sp) || ((pr.storage || {}).cards || []).some(c => c && c.sp === sp);
const asOwnCount = (pr, sp) => (pr.cards || []).filter(c => c && c.sp === sp).length + ((pr.storage || {}).cards || []).filter(c => c && c.sp === sp).length;
// would this pickup be sold? (d: the pickup; loot: it came from the ground or a co-op friend)
function asWouldSell(game, d) {
  const pr = game.profile; if (!pr || !d || d.force || !d.item) return false;
  const S = asState(pr), it = d.item, t = it.tier | 0;
  if (d.kind === 'gear') {
    if (S.gear < 0 || t > Math.min(S.gear, AS.top)) return false;
    if ((it.set && S.keepSet !== false) || it.sock || typeof isUpgrade !== 'function' || isUpgrade(pr, it)) return false;
    return typeof sellGear === 'function';
  }
  if (d.kind === 'card') {
    if (S.card < 0 || t > Math.min(S.card, AS.top)) return false;
    if (it.hl || it.fusion || !it.sp || !SPECIES[it.sp] || SPECIES[it.sp].chef || SPECIES[it.sp].arcana) return false;
    if (S.keepNew !== false && !asOwnKind(pr, it.sp)) return false;
    return typeof sellCard === 'function';
  }
  return false;
}
// the Souls a card melts into at the Big Summon (bigsummon.js SOUL.per, by rank)
const asSouls = it => (typeof SOUL !== 'undefined' && SOUL.per[Math.min(SOUL.per.length - 1, it.tier | 0)]) || 1;
function asSell(game, d) {
  const pr = game.profile, S = asState(pr), it = d.item, card = d.kind === 'card';
  const name = card ? `${cardName(it)} card` : it.name;
  const g = card ? asSouls(it) : sellGear(it), pay = card ? `+${g} Souls` : `+${g} G`;
  if (card) { pr.souls = (pr.souls || 0) + g; S.nc++; S.souls = (S.souls || 0) + g; }
  else { pr.gold = (pr.gold || 0) + g; S.ng++; S.gold += g; }
  S.sold.unshift({ k: card ? 'c' : 'g', n: name, t: it.tier | 0, g, s: card ? 1 : 0, at: Date.now(), i: card ? null : it.icon, sp: card ? it.sp : null, more: card ? asOwnCount(pr, it.sp) : 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Auto-${card ? 'melted' : 'sold'} [${RANKS[it.tier | 0]}] ${name} · ${pay}`, card ? '#7ad8b0' : '#e8d8a8');
  if (!card && it.icon != null) logIcon(game, it.icon);
  game.save();
}
// the pickup: loot is what lies on the ground (world.js) or comes from a co-op friend (net.js netRewards, netplay.js's roll)
{
  const pk = GAME.pickup;
  GAME.pickup = function (d, ...r) {
    try {
      const w = this.world, loot = AS.loot > 0 || !!(w && Array.isArray(w.drops) && w.drops.includes(d));
      if (loot && asWouldSell(this, d)) { asSell(this, d); return; }
    } catch (e) { console.warn('autosell', e); }
    return pk.call(this, d, ...r);
  };
}
if (typeof netRewards === 'function') { const base = netRewards; netRewards = (...a) => { AS.loot++; try { return base(...a); } finally { AS.loot--; } }; }
if (typeof netRollTick === 'function') { const base = netRollTick; netRollTick = (...a) => { AS.loot++; try { return base(...a); } finally { AS.loot--; } }; }

// ---------------------------------------------------------------- the panel
const asOpen = game => { AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0 }; };
const asRankX = t => AS.B.x + 96 + 34 + t * 26;
const asRowY = i => AS.B.y + 56 + i * 30;
const asTally = S => `Today: ${S.ng} gear +${S.gold.toLocaleString('en-US')} G · ${S.nc} cards +${(S.souls || 0).toLocaleString('en-US')} Souls`;
const asBtn = i => ({ x: VW / 2 - 104 + i * 110, y: AS.B.y + AS.B.h - 42, w: 98, h: 18 });
const asIn = (R, x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
const asSoldRows = (S, tab) => S.sold.filter(e => !tab || (tab === 1 ? e.k === 'g' : e.k === 'c')).map(e => {
  const d = new Date(e.at), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { icon: e.k === 'g' ? e.i : null, card: e.k === 'c' && e.sp ? { sp: e.sp, tier: e.t } : null, name: `[${RANKS[e.t]}] ${e.n}${e.k === 'c' && e.more ? `  (${e.more} kept)` : ''}`, col: rankColor(e.t, 0), right: `${hm}   +${e.g}${e.s ? ' Souls' : ' G'}` };
});
// true while the panel is up (the screen under it then gets no input)
function asUpdate(game) {
  const U = AS.ui; if (!U) return false;
  if (game.menu !== U.menu || !game.profile) { AS.ui = null; return false; }
  U.idle = 0;
  const pr = game.profile, S = asState(pr);
  const eat = () => { pressed.clear(); if (typeof typed !== 'undefined') typed.length = 0; mouse.click = false; };
  if (performance.now() - U.at < 150) { eat(); return true; }   // (the press or tap that opened it never answers it)
  if (U.sold) {
    const m = U.sold, rows = asSoldRows(S, m.tab), nav = panelNav(m, rows.length, 3);
    if (nav.back || hit('KeyX', 'KeyP')) U.sold = null;
    eat(); return true;
  }
  const k = navInput(), close = () => { AS.ui = null; game.save(); };
  let done = false;
  if (k.back || hit('KeyP')) done = true;
  else if (hit('KeyX')) U.sold = { tab: 0, cur: 0, scroll: 0 };
  else if (k.u) U.sel = U.sel >= 2 ? 1 : Math.max(0, U.sel - 1);
  else if (k.d) U.sel = U.sel < 2 ? U.sel + 1 : U.sel;
  else if ((k.l || k.r) && U.sel >= 2) U.sel = U.sel === 2 ? 3 : 2;
  else if ((k.l || k.r) && U.sel < 2) { const key = U.sel ? 'card' : 'gear'; S[key] = clamp((S[key] | 0) + (k.r ? 1 : -1), -1, AS.top); }
  else if (k.ok && U.sel === 2) S.keepNew = S.keepNew === false;
  else if (k.ok && U.sel === 3) S.keepSet = S.keepSet === false;
  else if (k.ok) done = true;
  else if (mouse.click) {
    const mx = mouse.x, my = mouse.y;
    for (let i = 0; i < 2; i++) {
      const y = asRowY(i);
      if (asIn({ x: AS.B.x + 96, y, w: 30, h: 18 }, mx, my)) { S[i ? 'card' : 'gear'] = -1; U.sel = i; }
      for (let t = 0; t <= AS.top; t++) if (asIn({ x: asRankX(t), y, w: 23, h: 18 }, mx, my)) { S[i ? 'card' : 'gear'] = t; U.sel = i; }
    }
    if (asIn({ x: AS.B.x + 20, y: AS.B.y + 116, w: 210, h: 20 }, mx, my)) { S.keepNew = S.keepNew === false; U.sel = 2; }
    else if (asIn({ x: AS.B.x + 270, y: AS.B.y + 116, w: 150, h: 20 }, mx, my)) { S.keepSet = S.keepSet === false; U.sel = 3; }
    else if (asIn(asBtn(0), mx, my)) done = true;
    else if (asIn(asBtn(1), mx, my)) U.sold = { tab: 0, cur: 0, scroll: 0 };
    else if (!asIn(AS.B, mx, my)) done = true;
  }
  eat();
  if (done) close();
  return true;
}
function asDraw(now) {
  const U = AS.ui, g = window.GAME; if (!U) return;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it closes)
  if (!g || g.menu !== U.menu || !g.profile || ++U.idle > 4) { AS.ui = null; return; }
  const pr = g.profile, S = asState(pr);
  if (U.sold) {
    const m = U.sold, rows = asSoldRows(S, m.tab);
    panelMenu(m, { title: 'AUTO-SOLD TODAY', tabs: [`ALL ${S.ng + S.nc}`, `GEAR ${S.ng}`, `CARDS ${S.nc}`], rows, empty: 'Nothing was auto-sold today.',
      info: asTally(S), keys: '←→ tab · ↑↓ scroll · Esc or X: back' }, now);
    return;
  }
  const B = AS.B;
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle('AUTO-SELL', VW / 2, B.y + 24, 13, now);
  petInk('Found loot at or below the rank you pick goes at once: gear for gold, cards melt into Souls.', VW / 2, B.y + 42, '#e8dcc0', 7.5, 'center');
  const row = (label, val, i) => {
    const y = asRowY(i), on = U.sel === i, x0 = B.x + 96, off = val < 0;
    petInk(label, B.x + 24, y + 9, on ? '#ffe9a8' : '#e8dcc0', 9, 'left');
    ctx.fillStyle = off ? '#5a4630' : '#24180f'; rrect(ctx, x0, y, 30, 18, 4); ctx.fill();
    ctx.strokeStyle = off ? '#ffd860' : 'rgba(200,170,110,0.35)'; ctx.lineWidth = 1; rrect(ctx, x0, y, 30, 18, 4); ctx.stroke();
    petInk('OFF', x0 + 15, y + 9.5, off ? '#ffe9a8' : '#a89880', 7.5, 'center');
    for (let t = 0; t <= AS.top; t++) {
      const x = asRankX(t), lit = t <= val, col = rankColor(t, 0);
      ctx.fillStyle = lit ? hexA(col, 0.32) : '#1c130c'; rrect(ctx, x, y, 23, 18, 4); ctx.fill();
      ctx.strokeStyle = t === val ? '#ffd860' : lit ? hexA(col, 0.8) : 'rgba(200,170,110,0.25)'; ctx.lineWidth = t === val ? 2 : 1; rrect(ctx, x, y, 23, 18, 4); ctx.stroke();
      petInk(RANKS[t], x + 11.5, y + 9.5, lit ? col : '#8a7a66', 7.5, 'center');
    }
    petInk(off ? 'keeps all' : `${i ? 'melts' : 'sells'} ${RANKS[0]}–${RANKS[val]}`, asRankX(AS.top + 1) + 2, y + 9.5, off ? '#a89880' : '#ffd27a', 7, 'left');
    if (on) { ctx.strokeStyle = 'rgba(255,216,96,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x + 16, y - 4, B.w - 32, 26, 5); ctx.stroke(); }
  };
  row('GEAR', S.gear, 0); row('CARDS', S.card, 1);
  const ty = B.y + 120;
  const tick = (x, on, sel, label) => {
    ctx.fillStyle = sel ? '#5a4630' : '#24180f'; rrect(ctx, x, ty, 12, 12, 3); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x, ty, 12, 12, 3); ctx.stroke();
    if (on) petInk('✓', x + 6, ty + 6.5, '#8fffd0', 8, 'center');
    petInk(label, x + 18, ty + 6.5, sel ? '#ffe9a8' : '#f0e6d2', 7.5, 'left');
  };
  tick(B.x + 24, S.keepNew !== false, U.sel === 2, "Keep a card kind I don't own yet");
  tick(B.x + 274, S.keepSet !== false, U.sel === 3, 'Keep set pieces');
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, B.x + 20, B.y + 140, B.w - 40, 58, 4); ctx.fill();
  petInk('NEVER SOLD', B.x + 28, B.y + 150, '#8fffd0', 7.5, 'left');
  ['• anything you already carry: worn, locked (L), in your deck or in Storage',
    '• LEVEL cards, fusions, skill cards, socketed gear, an upgrade for you, SSS+',
    '• one-of-a-kind rewards, quest rewards, summons, mail, trades, market buys'].forEach((s, i) => petInk(s, B.x + 28, B.y + 163 + i * 11, '#e8dcc0', 7, 'left'));
  petInk(`Today: ${asTally(S).slice(7)}`, B.x + 24, B.y + 212, '#ffd23f', 8, 'left');
  petInk('SEE SOLD lists each one', B.x + B.w - 24, B.y + 212, '#c9c1a8', 7, 'right');
  popupButton(Object.assign(asBtn(0), { label: 'DONE [Esc]', primary: true, col: '#ffd27a' }), now);
  popupButton(Object.assign(asBtn(1), { label: 'SEE SOLD [X]', col: '#c8d0de' }), now);
  petInk('↑↓ row · ←→ rank · Enter tick · P or Esc close', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
}
// the panel draws over every menu, under the toasts
{ const base = drawToasts; drawToasts = (dt, ...a) => { try { asDraw(performance.now()); } catch (e) { console.warn('autosell', e); AS.ui = null; } return base(dt, ...a); }; }

// ---------------------------------------------------------------- the way in: the chip on the BAG and CARDS pages, P there and in Storage
const asChipOn = m => m && m.type === 'inv' && m.open == null && !m.picker && !m.circuit && m.fillSlot == null && !m.placeCard && ((m.tab === 'bag' && m.slotFilter !== 'goods') || m.tab === 'cards');
// (top right of the CHARACTER page, beside its title: the same spot on both pages, clear of the left page's long titles)
const asChipRect = () => AS.chip;
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => {
    if (asUpdate(game)) return;
    if (asChipOn(m) && !m.findOn) {
      const R = asChipRect(m);
      if (hit('KeyP') || clicked(R.x, R.y, R.w, R.h)) { consume('KeyP'); m.confirm = null; asOpen(game); return; }
    }
    return base(game, m, ...a);
  };
  const draw = drawInventory;
  drawInventory = (game, m, now, ...a) => {
    const r = draw(game, m, now, ...a);
    if (asChipOn(m) && game.profile) {
      const S = asState(game.profile), v = m.tab === 'cards' ? S.card : S.gear, R = asChipRect(m), on = v >= 0;
      const hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
      ctx.save();
      ctx.fillStyle = hov ? '#5a4630' : '#3a2618'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
      ctx.strokeStyle = on ? '#ffd860' : 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.stroke();
      if (on) { petInk('AUTO ≤', R.x + 6, R.y + 8, '#ffe9a8', 7, 'left'); petInk(RANKS[v], R.x + R.w - 10, R.y + 8, rankColor(v, 0), 8, 'center'); }
      else petInk('AUTO: OFF', R.x + R.w / 2, R.y + 8, '#c9c1a8', 7, 'center');
      ctx.restore();
    }
    return r;
  };
}
if (typeof updateStorage === 'function') {
  const base = updateStorage;
  updateStorage = (game, m, ...a) => {
    if (asUpdate(game)) return;
    if (!m.findOn && hit('KeyP')) { consume('KeyP'); m.confirm = null; asOpen(game); return; }
    return base(game, m, ...a);
  };
}
