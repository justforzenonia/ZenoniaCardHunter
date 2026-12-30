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
// GIVE CARDS (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess"): GIVE CARDS (G) in the panel, and the OFFERING
// tab at any goddess shrine, open a CARD PICK list: tick many cards at once and give them to the goddess for the same Souls.
// (the code is at the end of this file: asGive*)
// BAG ASK (2026-12-12, the user: "the inventpry autosell doesnt work its not selling things in inventory", then BUILD IT 1, 2, 4): closing the
// panel offers to sell what already matches in the bag (asClose); the SELL BAG button shows that count and lights up; a new or never-set
// hero starts with the setting last chosen on this device (asLastGet / asLastPut).
const AS = { ui: null, top: 8, keep: 150, B: { x: 100, y: 64, w: 440, h: 272 }, chip: { x: 528, y: 62, w: 58, h: 15 }, loot: 0 };
// LAST SETTING (2026-12-12, the user's list item 4): the ranks and ticks you last chose (on any hero) are kept on this device;
// a new hero, or one whose auto-sell was never set (both OFF and never changed), starts with them instead of OFF.
const AS_LAST_KEY = 'zenAutoSellLast';
function asLastGet() {
  try { const o = JSON.parse(localStorage.getItem(AS_LAST_KEY) || 'null'); return o && typeof o.gear === 'number' && typeof o.card === 'number' ? o : null; } catch (e) { return null; }
}
function asLastPut(S) {
  try { localStorage.setItem(AS_LAST_KEY, JSON.stringify({ gear: S.gear, card: S.card, keepNew: S.keepNew !== false, keepSet: S.keepSet !== false })); } catch (e) {}
}
function asState(pr) {
  const S = pr.autoSell || (pr.autoSell = { gear: -1, card: -1, keepNew: true, keepSet: true });
  if (!S.mine && S.gear < 0 && S.card < 0) {
    const L = asLastGet();
    if (L && (L.gear >= 0 || L.card >= 0)) { S.gear = clamp(L.gear | 0, -1, AS.top); S.card = clamp(L.card | 0, -1, AS.top); S.keepNew = L.keepNew !== false; S.keepSet = L.keepSet !== false; S.mine = 1; }
  }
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
const asSig = S => [S.gear, S.card, S.keepNew !== false, S.keepSet !== false].join();
const asOpen = game => { AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0, was: game.profile ? asSig(asState(game.profile)) : '' }; };
// what SELL BAG would sell now, worked out again at most every 0.4 s and at once when a rank or tick changes (asBagPlan reads the whole save)
function asBagNow(pr, U) {
  const now = performance.now(), sig = asSig(asState(pr));
  if (!U.plan || U.plan.sig !== sig || now - U.plan.t > 400) { const P = asBagPlan(pr, true); U.plan = { sig, t: now, n: P.gear.length + P.nc }; }
  return U.plan.n;
}
const asRankX = t => AS.B.x + 96 + 34 + t * 26;
const asRowY = i => AS.B.y + 56 + i * 30;
const asTally = S => `Today: ${S.ng} gear +${S.gold.toLocaleString('en-US')} G · ${S.nc} cards +${(S.souls || 0).toLocaleString('en-US')} Souls`;
// (three buttons: DONE, SEE SOLD, GIVE CARDS 2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess")
// (four since 2026-12-10: SELL BAG [B], the user: "auto sell also includes inventory")
const asBtn = i => ({ x: VW / 2 - 210 + i * 106, y: AS.B.y + AS.B.h - 42, w: 98, h: 18 });
const asAllBtn = i => ({ x: AS.B.x + 20 + (i ? 203 : 0), y: AS.B.y + 203, w: 197, h: 18 });   // 0 SELL ALL GEAR (2026-12-24), 1 SELL ALL CARDS (2026-12-30)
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
  // the CARD PICK list (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess")
  if (U.give) { asGiveUpdate(game, U); eat(); return true; }
  const k = navInput(), close = () => asClose(game, U);
  let done = false;
  if (k.back || hit('KeyP')) done = true;
  else if (hit('KeyX')) U.sold = { tab: 0, cur: 0, scroll: 0 };
  else if (hit('KeyG')) asGiveOpen(game, 'auto');
  else if (hit('KeyB')) asBagSell(game, U);
  else if (hit('KeyR')) asSellAllGear(game, U);
  else if (hit('KeyC')) asSellAllCards(game, U);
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
    else if (asIn(asBtn(2), mx, my)) asGiveOpen(game, 'auto');
    else if (asIn(asBtn(3), mx, my)) asBagSell(game, U);
    else if (asIn(asAllBtn(0), mx, my)) asSellAllGear(game, U);
    else if (asIn(asAllBtn(1), mx, my)) asSellAllCards(game, U);
    else if (!asIn(AS.B, mx, my)) done = true;
  }
  eat();
  if (done) close();
  return true;
}
// closing the panel (2026-12-12, the user: "the inventpry autosell doesnt work its not selling things in inventory", then BUILD IT 1, 2, 4):
// a changed setting is remembered for new heroes (asLastPut), and when the ranks match things already in the bag, one confirm offers to sell
// them too. KEEP is remembered for that exact setting and count, so closing again asks nothing until something changes.
function asClose(game, U) {
  AS.ui = null;
  const pr = game.profile; if (!pr) return;
  const S = asState(pr), sig = asSig(S);
  if (sig !== U.was) { S.mine = 1; asLastPut(S); }
  game.save();
  if (S.gear < 0 && S.card < 0) return;
  const P = asBagPlan(pr), n = P.gear.length + P.nc, key = `${sig}:${n}`;
  if (!n || S.keptAsk === key) return;
  asBagSell(game, null, false, () => { S.keptAsk = key; game.save(); });
}
// a tick box and its label (x, y: the box's top left)
function asTick(x, y, on, sel, label) {
  ctx.fillStyle = sel ? '#5a4630' : '#24180f'; rrect(ctx, x, y, 12, 12, 3); ctx.fill();
  ctx.strokeStyle = sel ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x, y, 12, 12, 3); ctx.stroke();
  if (on) petInk('✓', x + 6, y + 6.5, '#8fffd0', 8, 'center');
  if (label) petInk(label, x + 18, y + 6.5, sel ? '#ffe9a8' : '#f0e6d2', 7.5, 'left');
}
function asDraw(now) {
  const U = AS.ui, g = window.GAME; if (!U) return;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it closes)
  // (while the confirm panel, confirmask.js, is up over this screen, the screen's update is skipped: that is not silence)
  const asking = typeof ZASK !== 'undefined' && ZASK.cur && ZASK.cur.menu === U.menu;
  if (!g || g.menu !== U.menu || !g.profile || (!asking && ++U.idle > 4)) { AS.ui = null; return; }
  const pr = g.profile, S = asState(pr);
  if (U.give) { asGiveDraw(g, U, now); asZAskOnTop(now); return; }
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
  const tick = (x, on, sel, label) => asTick(x, ty, on, sel, label);
  tick(B.x + 24, S.keepNew !== false, U.sel === 2, "Keep a card kind I don't own yet");
  tick(B.x + 274, S.keepSet !== false, U.sel === 3, 'Keep set pieces');
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, B.x + 20, B.y + 140, B.w - 40, 58, 4); ctx.fill();
  petInk('FOUND LOOT: NEVER SOLD', B.x + 28, B.y + 150, '#8fffd0', 7.5, 'left');
  ['• what you wear, what you locked, cards in your deck',
    '• LEVEL cards, fused cards, socketed gear, your best upgrade',
    '• one-of-a-kind and quest rewards, summons, mail, trades, market buys'].forEach((s, i) => petInk(s, B.x + 28, B.y + 163 + i * 11, '#e8dcc0', fitSize(s, B.w - 60, 7.5, 7), 'left'));
  { const s = asTally(S); petInk(s, B.x + B.w - 28, B.y + 150, '#ffd23f', fitSize(s, 290, 8, 7), 'right'); }
  popupButton(Object.assign(asAllBtn(0), { label: 'SELL ALL GEAR [R]', col: '#ffb88a' }), now);
  popupButton(Object.assign(asAllBtn(1), { label: 'SELL ALL CARDS [C]', col: '#ffb88a' }), now);
  popupButton(Object.assign(asBtn(0), { label: 'DONE [Esc]', primary: true, col: '#ffd27a' }), now);
  popupButton(Object.assign(asBtn(1), { label: 'SEE SOLD [X]', col: '#c8d0de' }), now);
  popupButton(Object.assign(asBtn(2), { label: 'SELL CARDS [G]', col: '#ffc8e8' }), now);
  // (the count of what SELL BAG would sell right now, lit gold while there is any, 2026-12-12)
  const nb = asBagNow(pr, U);
  popupButton(Object.assign(asBtn(3), { label: nb ? `SELL BAG ${nb > 999 ? '999+' : nb} [B]` : 'SELL BAG [B]', col: '#ffe9a8', on: nb > 0 }), now);
  petInk('↑↓ row · ←→ rank · Enter tick · P or Esc close', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
  // (SELL BAG's confirm, 2026-12-10, over this panel)
  asZAskOnTop(now);
}
// ---------------------------------------------------------------- GIVE CARDS TO THE GODDESS
// CARD PICK (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess"; paid in Souls, the user agreed).
// Opened by GIVE CARDS (G) in the AUTO-SELL panel, or from the OFFERING tab of her screen at any goddess shrine. One row per stack
// of the same card at the same rank; tick many, say how many of each, give them all at once. She pays what melting them pays
// (asSouls: bigsummon.js SOUL.per by rank). Never offered: LEVEL cards, fusions and fused cards, skill and arcana cards, legends,
// awakened, engraved or reskinned cards, SSS+, and any card the save points at outside the card lists (deck, spell keys, loadouts,
// locks, the fusion: bigsummon.js soulKeptUids). ALL SPARES ticks every copy but your best of each kind, as MELT SPARES does.
// Giving asks once (confirmask.js zAsk) when rank S or better is among them; the gifts join today's list in SEE SOLD.
const ASG = { y0: 76, rowH: 19, rows: 7, rare: 6, fy: 48 };
function asGivable(c, kept) {
  if (!c || !c.uid || !c.sp || c.hl || c.fusion || c.fused || c.legend || c.aw || c.eng || c.skin || (c.skinOwn && c.skinOwn.length)) return false;
  const sp = SPECIES[c.sp];
  if (!sp || sp.chef || sp.ki) return false;   // (2026-12-27, the user: "the ones that have duplicates are still in bag": skill cards and SSS+ can go too; your best copy stays)
  return !kept.has(c.uid);
}
// your best copy of each kind: the highest rank; between two alike, the one in use or locked
function asBest(all, kept) {
  const best = {}, v = c => (c.tier | 0) * 2 + (kept.has(c.uid) ? 1 : 0); for (const c of all) if (c && c.sp && (!best[c.sp] || v(c) > v(best[c.sp]))) best[c.sp] = c;
  return best;
}
function asGiveStacks(pr) {
  const kept = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set([...(pr.deck || []), ...(pr.spells || []), ...(pr.deckLock || []), pr.fusion]);
  const all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])].filter(Boolean);
  // (the best copy of each kind, counting the cards in use too: ALL SPARES never gives it)
  const best = asBest(all, kept), map = new Map();
  for (const c of all) {
    if (!asGivable(c, kept)) continue;
    const key = c.sp + ':' + (c.tier | 0);
    let st = map.get(key);
    if (!st) map.set(key, st = { key, sp: c.sp, tier: c.tier | 0, name: cardName(c), cards: [], per: asSouls(c) });
    st.cards.push(c);
  }
  const out = [...map.values()];
  for (const st of out) { st.best = best[st.sp]; st.n = st.cards.length; st.own = asOwnCount(pr, st.sp); st.spare = st.n - (st.cards.includes(best[st.sp]) ? 1 : 0); }
  return out.sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name));
}
// the rows shown (the rank filter applied); the stacks are worked out again at most every 0.4 s, and at once after a gift
function asGiveRows(pr, V) {
  const now = performance.now();
  if (!V.list || now - V.lt > 400) { V.list = asGiveStacks(pr); V.lt = now; }
  return V.f < 0 ? V.list : V.list.filter(st => st.tier <= V.f);
}
const asGiveCount = (V, st) => Math.min(st.n, V.pick[st.key] | 0);
function asGiveTotals(V, rows) {
  let n = 0, souls = 0;
  for (const st of rows) { const k = asGiveCount(V, st); n += k; souls += k * st.per; }
  return { n, souls };
}
// from: 'auto' (the AUTO-SELL panel: Esc goes back to it) or 'goddess' (her OFFERING tab: Esc closes the list)
function asGiveOpen(game, from) {
  const V = { from, sel: 0, scroll: 0, f: -1, pick: {}, list: null, lt: 0, at: performance.now() };
  if (from === 'goddess' || !AS.ui) AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0 };
  AS.ui.give = V; AS.ui.at = performance.now(); mouse.wheel = 0;
}
const asGiveRowY = k => AS.B.y + ASG.y0 + k * ASG.rowH;
const asGiveRankX = t => AS.B.x + 98 + t * 26;
const asGiveMinus = y => ({ x: AS.B.x + 16 + 238, y: y + 1, w: 16, h: ASG.rowH - 4 });
const asGivePlus = y => ({ x: AS.B.x + 16 + 284, y: y + 1, w: 16, h: ASG.rowH - 4 });
function asGiveBtn(i) {
  const y = AS.B.y + AS.B.h - 42, x = AS.B.x + 16;
  // (0 ALL SPARES, 1 CLEAR, 2 SELL, 3 BACK, 4 SELECT ALL: the user, 2026-12-09, "add a select all"; drawn first in the row)
  return [{ x: x + 76, y, w: 78, h: 18 }, { x: x + 158, y, w: 50, h: 18 }, { x: x + 212, y, w: 140, h: 18 }, { x: x + 356, y, w: 52, h: 18 }, { x, y, w: 72, h: 18 }][i];
}
function asGiveToggle(V, st) { V.pick[st.key] = asGiveCount(V, st) > 0 ? 0 : st.spare > 0 ? st.spare : st.n; }
function asGiveSpares(game, V, rows) {
  V.pick = {}; let n = 0;
  for (const st of rows) if (st.spare > 0) { V.pick[st.key] = st.spare; n += st.spare; }
  if (!n) game.toast('No spares here: each kind is down to your best copy', '#c9c1a8');
}
// SELECT ALL: every copy of every card the list shows (the rank pills still filter it); your best copies too, so SELL asks first
function asGiveAll(game, V, rows) {
  V.pick = {}; for (const st of rows) V.pick[st.key] = st.n;
  if (!rows.length) game.toast('No cards here to sell', '#c9c1a8');
}
function asGiveFilter(V, f) {
  V.f = f; V.sel = 0; V.scroll = 0;
  // (a stack the filter hides is no longer picked, so GIVE never takes a card you cannot see)
  if (f >= 0) for (const k in V.pick) if ((parseInt(k.split(':')[1], 10) | 0) > f) delete V.pick[k];
}
function asGiveUpdate(game, U) {
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), n = rows.length, k = navInput();
  if (performance.now() - V.at < 150) { mouse.wheel = 0; return; }
  let moved = false;
  const step = (st, d) => { V.pick[st.key] = clamp(asGiveCount(V, st) + d, 0, st.n); };
  if (k.back) { if (V.from === 'goddess') { AS.ui = null; game.save(); } else U.give = null; mouse.wheel = 0; return; }
  if (hit('KeyG')) asGive(game, U);
  else if (hit('KeyQ')) asGiveSpares(game, V, rows);
  else if (hit('KeyX')) asGiveAll(game, V, rows);
  else if (hit('KeyC')) V.pick = {};
  else if (hit('KeyR')) asGiveFilter(V, V.f >= AS.top ? -1 : V.f + 1);
  else if (k.u && n) { V.sel = Math.max(0, V.sel - 1); moved = true; }
  else if (k.d && n) { V.sel = Math.min(n - 1, V.sel + 1); moved = true; }
  else if (n && (k.l || hit('Minus', 'NumpadSubtract'))) step(rows[V.sel], -1);
  else if (n && (k.r || hit('Equal', 'NumpadAdd'))) step(rows[V.sel], 1);
  else if (k.ok && n) asGiveToggle(V, rows[V.sel]);
  else if (mouse.click) {
    const mx = mouse.x, my = mouse.y, B = AS.B;
    if (asIn({ x: B.x + 62, y: B.y + ASG.fy, w: 30, h: 16 }, mx, my)) asGiveFilter(V, -1);
    for (let t = 0; t <= AS.top; t++) if (asIn({ x: asGiveRankX(t), y: B.y + ASG.fy, w: 23, h: 16 }, mx, my)) asGiveFilter(V, t);
    for (let j = 0; j < ASG.rows; j++) {
      const i = V.scroll + j, st = rows[i], y = asGiveRowY(j); if (!st) break;
      if (!asIn({ x: B.x + 16, y, w: B.w - 32, h: ASG.rowH - 2 }, mx, my)) continue;
      V.sel = i;
      if (asIn(asGiveMinus(y), mx, my)) step(st, -1);
      else if (asIn(asGivePlus(y), mx, my)) step(st, 1);
      else asGiveToggle(V, st);
    }
    if (asIn(asGiveBtn(4), mx, my)) asGiveAll(game, V, rows);
    else if (asIn(asGiveBtn(0), mx, my)) asGiveSpares(game, V, rows);
    else if (asIn(asGiveBtn(1), mx, my)) V.pick = {};
    else if (asIn(asGiveBtn(2), mx, my)) asGive(game, U);
    else if (asIn(asGiveBtn(3), mx, my)) { if (V.from === 'goddess') { AS.ui = null; game.save(); } else U.give = null; return; }
  }
  // the wheel, or a finger dragged on a phone (touch.js turns the drag into wheel steps), scrolls the list
  const top = Math.max(0, n - ASG.rows);
  if (mouse.wheel) { V.scroll = clamp(V.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; V.sel = clamp(V.sel, V.scroll, V.scroll + ASG.rows - 1); }
  V.sel = clamp(V.sel, 0, Math.max(0, n - 1));
  if (moved) V.scroll = clamp(V.scroll, Math.max(0, V.sel - ASG.rows + 1), V.sel);
  V.scroll = clamp(V.scroll, 0, top);
}
// give the picked cards (sure: the confirm panel was answered YES)
function asGive(game, U, sure) {
  if (sure && (AS.ui !== U || !U.give)) return;
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), take = [];
  for (const st of rows) { const k = asGiveCount(V, st); if (k > 0) take.push([st, k]); }
  const { n, souls } = asGiveTotals(V, rows);
  if (!n) { game.toast('Tick the cards to sell first: Enter, or tap a row', '#c9c1a8'); return; }
  const rare = take.filter(([st]) => st.tier >= ASG.rare), last = take.filter(([st, k]) => k > st.spare);
  if ((rare.length || last.length) && !sure && typeof zAsk === 'function') {
    const names = rare.slice(0, 2).map(([st, k]) => `${st.name} (${RANKS[st.tier]})${k > 1 ? ` ×${k}` : ''}`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
    const lines = []; if (rare.length) lines.push(`Rank S and up among them: ${names}.`);
    if (last.length) lines.push(`That includes your best copy of ${last.length} kind${last.length > 1 ? 's' : ''}.`);
    lines.push('Sold cards do not come back.');
    zAsk({ title: 'SELL THESE CARDS?', name: `${n} card${n > 1 ? 's' : ''} to the goddess for ${souls.toLocaleString('en-US')} Souls`, nameCol: '#7ad8b0',
      lines, yes: 'SELL', no: 'KEEP', col: '#7ad8b0', onYes: () => asGive(game, U, true) });
    return;
  }
  const gone = new Set(), S = asState(pr), at = Date.now();
  for (const [st, k] of take) st.cards.slice(0, k).forEach(c => gone.add(c.uid));
  pr.cards = (pr.cards || []).filter(c => !c || !gone.has(c.uid));
  if (pr.storage && pr.storage.cards) pr.storage.cards = pr.storage.cards.filter(c => !c || !gone.has(c.uid));
  pr.souls = (pr.souls || 0) + souls; S.nc += n; S.souls = (S.souls || 0) + souls;
  for (const [st, k] of take) S.sold.unshift({ k: 'c', n: `${st.name} card${k > 1 ? ` ×${k}` : ''} · to the goddess`, t: st.tier, g: k * st.per, s: 1, at, i: null, sp: st.sp, more: asOwnCount(pr, st.sp) });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  V.pick = {}; V.list = null;
  const w = game.world, p = w && w.player; if (p && w.rings) w.rings.push({ x: p.x, y: p.y - 8, r: 22, t: 0, col: '#ffc8e8' });
  [784, 988, 1175].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  if (typeof logAdd === 'function') logAdd(game, `Sold to the goddess: ${n} card${n > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`, '#7ad8b0');
  game.toast(`The goddess accepts ${n} card${n > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`, '#ffc8e8');
  game.save();
}
// a line cut with an ellipsis to fit maxW at size px
function asFit(str, maxW, size) { let L = String(str); while (L.length > 3 && textW(L, size) > maxW) L = L.slice(0, -2) + '…'; return L; }
function asGiveDraw(game, U, now) {
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), B = AS.B, n = rows.length, T = asGiveTotals(V, rows);
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  // Seraphine in the top right corner, in a soft glow
  const gx = B.x + B.w - 30, gy = B.y + 66;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(gx, gy - 18, 2, gx, gy - 18, 26); gl.addColorStop(0, `rgba(255,224,190,${0.26 + 0.05 * Math.sin(now / 700)})`); gl.addColorStop(1, 'rgba(255,200,232,0)');
  ctx.fillStyle = gl; ctx.fillRect(gx - 28, gy - 46, 56, 56); ctx.restore();
  ctx.imageSmoothingEnabled = false;
  if (typeof drawGoddessSprite === 'function') drawGoddessSprite(8, gx, gy + Math.sin(now / 800) * 1, 1, now);
  goldTitle('SELL TO THE GODDESS', VW / 2, B.y + 24, 13, now);
  petInk('Tick the cards to sell: she pays the Souls each one would melt into.', VW / 2, B.y + 39, '#e8dcc0', 7.5, 'center');
  // the rank filter
  const fy = B.y + ASG.fy, all = V.f < 0;
  petInk('RANKS', B.x + 24, fy + 8.5, '#e8dcc0', 8, 'left');
  ctx.fillStyle = all ? '#5a4630' : '#24180f'; rrect(ctx, B.x + 62, fy, 30, 16, 4); ctx.fill();
  ctx.strokeStyle = all ? '#ffd860' : 'rgba(200,170,110,0.35)'; ctx.lineWidth = 1; rrect(ctx, B.x + 62, fy, 30, 16, 4); ctx.stroke();
  petInk('ALL', B.x + 77, fy + 8.5, all ? '#ffe9a8' : '#c9c1a8', 7.5, 'center');
  for (let t = 0; t <= AS.top; t++) {
    const x = asGiveRankX(t), lit = all || t <= V.f, col = rankColor(t, 0);
    ctx.fillStyle = lit ? hexA(col, 0.32) : '#1c130c'; rrect(ctx, x, fy, 23, 16, 4); ctx.fill();
    ctx.strokeStyle = t === V.f ? '#ffd860' : lit ? hexA(col, 0.8) : 'rgba(200,170,110,0.25)'; ctx.lineWidth = t === V.f ? 2 : 1; rrect(ctx, x, fy, 23, 16, 4); ctx.stroke();
    petInk(RANKS[t], x + 11.5, fy + 8.5, lit ? col : '#8a7a66', 7.5, 'center');
  }
  petInk(all ? 'every rank' : `${RANKS[0]}–${RANKS[V.f]} only`, asGiveRankX(AS.top + 1) + 2, fy + 8.5, '#ffd27a', 7, 'left');
  // the column heads and the rows
  const x0 = B.x + 16, hy = B.y + ASG.y0 - 6;
  [['CARD', x0 + 46, 'left'], ['RANK', x0 + 180, 'center'], ['OWN', x0 + 212, 'left'], ['SELL', x0 + 269, 'center'], ['EACH', x0 + 306, 'left'], ['SOULS', x0 + 400, 'right']].forEach(([s, x, a]) => petInk(s, x, hy, '#c9b89a', 7, a));
  if (!n) petInk(all ? 'No cards to sell: each one is in use, locked, or one of a kind.' : 'No cards to sell at these ranks.', VW / 2, asGiveRowY(3), '#c9c1a8', 8, 'center');
  for (let j = 0; j < ASG.rows; j++) {
    const i = V.scroll + j, st = rows[i]; if (!st) break;
    const y = asGiveRowY(j), h = ASG.rowH - 2, cy = y + h / 2, sel = i === V.sel, k = asGiveCount(V, st), col = rankColor(st.tier, 0);
    ctx.fillStyle = k > 0 ? 'rgba(122,216,176,0.12)' : j % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.24)'; rrect(ctx, x0, y, B.w - 32, h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = 'rgba(255,216,96,0.75)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, y + 0.5, B.w - 33, h - 1, 4); ctx.stroke(); }
    asTick(x0 + 6, cy - 6, k > 0, sel, '');
    monsterPreview(st.sp, x0 + 22, y, 18, h, st.tier, now);
    petInk(asFit(st.name, 124, 8), x0 + 46, cy + 0.5, sel ? '#ffe9a8' : '#f4ecd8', 8, 'left');
    petInk(RANKS[st.tier], x0 + 180, cy + 0.5, col, 8, 'center');
    petInk(`×${st.own}`, x0 + 212, cy + 0.5, '#e8dcc0', 7.5, 'left');
    for (const [R, s] of [[asGiveMinus(y), '−'], [asGivePlus(y), '+']]) {
      const hov = asIn(R, mouse.x, mouse.y);
      ctx.fillStyle = hov ? '#5a4630' : '#24180f'; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.stroke();
      petInk(s, R.x + R.w / 2, R.y + R.h / 2 + 0.5, '#ffe9a8', 8, 'center');
    }
    petInk(`${k}/${st.n}`, x0 + 269, cy + 0.5, k > 0 ? '#8fffd0' : '#c9c1a8', 7.5, 'center');
    petInk(`+${st.per}`, x0 + 306, cy + 0.5, '#9ff0d0', 7.5, 'left');
    petInk(k > 0 ? `+${(k * st.per).toLocaleString('en-US')}` : '—', x0 + 400, cy + 0.5, k > 0 ? '#ffd27a' : '#8a7a66', 8, 'right');
  }
  // a thin scroll bar when the list is longer than the window
  if (n > ASG.rows) {
    const ty = asGiveRowY(0), th = ASG.rows * ASG.rowH - 2, bh = Math.max(12, th * ASG.rows / n), by = ty + (th - bh) * V.scroll / Math.max(1, n - ASG.rows);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(B.x + B.w - 14, ty, 3, th);
    ctx.fillStyle = '#c9a85a'; ctx.fillRect(B.x + B.w - 14, by, 3, bh);
  }
  const iy = B.y + B.h - 56;
  petInk(`Your Souls: ${(pr.souls || 0).toLocaleString('en-US')}`, B.x + 24, iy, '#9ff0d0', 7.5, 'left');
  if (n > ASG.rows) petInk(`${V.scroll + 1}–${Math.min(n, V.scroll + ASG.rows)} of ${n} · wheel or drag to scroll`, B.x + B.w - 24, iy, '#c9c1a8', 7, 'right');
  else if (n) petInk(`${n} kind${n > 1 ? 's' : ''} you could sell`, B.x + B.w - 24, iy, '#c9c1a8', 7, 'right');
  popupButton(Object.assign(asGiveBtn(4), { label: 'SELECT ALL [X]', col: '#ffe9a8' }), now);
  popupButton(Object.assign(asGiveBtn(0), { label: 'ALL SPARES [Q]', col: '#8fffd0' }), now);
  popupButton(Object.assign(asGiveBtn(1), { label: 'CLEAR [C]', col: '#c8d0de' }), now);
  popupButton(Object.assign(asGiveBtn(2), { label: `SELL ${T.n} · +${T.souls.toLocaleString('en-US')} Souls`, primary: T.n > 0, col: '#ffc8e8' }), now);
  popupButton(Object.assign(asGiveBtn(3), { label: 'BACK [Esc]', col: '#c8d0de' }), now);
  petInk('↑↓ card · ←→ or −/+ how many · Enter tick · X all · R rank · G sell · Esc back', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
}
// the confirm panel (confirmask.js) draws under this panel in the toast layer: draw it once more on top (its idle count kept)
function asZAskOnTop(now) {
  if (typeof ZASK === 'undefined' || !ZASK.cur || typeof drawZAsk !== 'function') return;
  drawZAsk(now); if (ZASK.cur) ZASK.cur.idle--;
}
// HER OFFERING TAB: at every goddess shrine, a tab after HER HEART (heart.js) that opens the same CARD PICK list
const AS_OFFER = GD.tabs.push('SELL') - 1;
const asOfferBtn = () => ({ x: gdX0() + gdW() / 2 - 80, y: GD.y + GD.h - 66, w: 160, h: 22 });
{
  const base = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    // (the confirm panel and the list come first: while either is up, her screen gets no input)
    if (typeof zAskUpdate === 'function' && zAskUpdate(game)) return;
    if (asUpdate(game)) return;
    const tab = m.tab || 0;
    // (HER HEART's own E / right goes back to the first tab: from it, E now steps on to this one)
    if (tab === AS_OFFER - 1 && (hit('KeyE', 'Tab', 'ArrowRight', 'KeyD'))) { m.tab = AS_OFFER; m.cur = 0; return; }
    if (tab !== AS_OFFER) return base(game, m, ...a);
    if (typeof goddessStone === 'function' && !goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput();
    if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
    if (hit('KeyQ') || k.l) { m.tab = AS_OFFER - 1; m.cur = 0; return; }
    for (let i = 0; i < GD.tabs.length; i++) { const T = gdTab(i); if (clicked(T.x, T.y, T.w, T.h)) { m.tab = i; m.cur = 0; return; } }
    const B = asOfferBtn();
    if (k.ok || hit('KeyG') || clicked(B.x, B.y, B.w, B.h)) asGiveOpen(game, 'goddess');
  };
}
{
  const base = drawGoddess;
  drawGoddess = (game, m, now) => {
    if ((m.tab || 0) !== AS_OFFER) return base(game, m, now);
    // (the store's key hints have three tabs: this one gets its own, as HER HEART does)
    { const t0 = text; text = (s, ...a) => t0(s === undefined ? 'Q / E tabs · Enter choose cards · Esc leave' : s, ...a); try { base(game, m, now); } finally { text = t0; } }
    const pr = game.profile; if (!pr || (typeof goddessStone === 'function' && !goddessStone(game, m))) return;
    const x0 = gdX0(), W = gdW(), y0 = GD.y + 46;
    ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);
    text('SELL CARDS', x0 + 6, y0 + 10, '#ffd8ec', 10.5, 'left');
    const per = typeof SOUL !== 'undefined' ? SOUL.per : [1, 2, 4, 8, 15, 30];
    wrap(`Sell her the cards you can spare. She pays each one for the Souls it would melt into: F ${per[0]}, E ${per[1]}, D ${per[2]}, C ${per[3]}, B ${per[4]}, A ${per[5]}, S ${per[6] || '—'} and up. Tick as many as you like; your best copy of each kind can stay with you.`, W - 16, 7.5)
      .slice(0, 6).forEach((l, i) => text(l, x0 + 6, y0 + 28 + i * 11, '#e8dccb', 7.5, 'left'));
    text('Never sold here: LEVEL cards, fusions,', x0 + 6, y0 + 102, '#c9b89a', 7, 'left');
    text('and cards in your deck, on a spell key or locked.', x0 + 6, y0 + 112, '#c9b89a', 7, 'left');
    // what you could give now (worked out once a second: it reads the whole save)
    const O = m.asOffer && now - m.asOffer.t < 1000 ? m.asOffer : (m.asOffer = (() => { const L = asGiveStacks(pr); return { t: now, n: L.reduce((s, st) => s + st.spare, 0), v: L.reduce((s, st) => s + st.spare * st.per, 0) }; })());
    const py = y0 + 126;
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; rrect(ctx, x0, py, W, 34, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,232,0.45)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, py + 0.5, W - 1, 33, 6); ctx.stroke();
    text(O.n ? `Spares you could sell: ${O.n} card${O.n > 1 ? 's' : ''} · +${O.v.toLocaleString('en-US')} Souls` : 'No spares right now: each kind is down to your best copy', x0 + W / 2, py + 11, O.n ? '#ffd8ec' : '#c9c1a8', 8);
    text(`Your Souls: ${(pr.souls || 0).toLocaleString('en-US')}`, x0 + W / 2, py + 24, '#9ff0d0', 8);
    popupButton(Object.assign(asOfferBtn(), { label: 'CHOOSE CARDS [Enter]', primary: true, col: '#ffc8e8' }), now);
    ctx.restore();
  };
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

// ---------------------------------------------------------------- SELL BAG
// (2026-12-10, the user: "auto sell also includes inventory", then chose a button): SELL BAG (B) in the AUTO-SELL panel sells what
// is ALREADY in your bag by the same rules as a pickup: gear at or below the gear rank (never what you or your partner wear, a locked
// piece, a set piece while KEEP SETS is ticked, a socketed piece or an upgrade), and the spare cards at or below the card rank (your
// best copy of each kind, cards in use, locked cards, LEVEL cards and fusions stay; cards in Storage at home are not touched).
// One confirm says what goes and what it pays; each sale is listed in SEE SOLD and the log.
// (2026-12-27, the user: "the ones that have duplicates are still in bag even after I press sell in bag") the SELL BAG button (all) sells every
// spare copy of a card, whatever its rank; the offer when the panel closes keeps to the card rank
function asBagPlan(pr, all) {
  const S = asState(pr), gl = pr.gearLock || [], worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean));
  const gear = S.gear < 0 ? [] : (pr.gear || []).filter(g => g && (g.tier | 0) <= Math.min(S.gear, AS.top) && !worn.has(g.uid) && !gl.includes(g.uid)
    && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)) && !(g.set && S.keepSet !== false) && !g.sock);
  // (2026-12-24, the user: "Unable to sell all gears in bag": with a slot empty every piece for it counted as an upgrade and none was
  // ever sold. Only the best spare upgrade of each slot stays now)
  const bestUp = {};
  if (typeof isUpgrade === 'function') for (const g of pr.gear || []) if (g && !worn.has(g.uid) && isUpgrade(pr, g) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)) && (!bestUp[g.slot] || gearScore(g) > gearScore(bestUp[g.slot]))) bestUp[g.slot] = g;
  const upKeep = new Set(Object.values(bestUp)), upN = gear.filter(g => upKeep.has(g)).length;
  for (let i = gear.length - 1; i >= 0; i--) if (upKeep.has(gear[i])) gear.splice(i, 1);
  const bag = new Set((pr.cards || []).filter(Boolean).map(c => c.uid)), cards = [];
  if (all || S.card >= 0) for (const st of asGiveStacks(pr)) {
    if ((!all && st.tier > Math.min(S.card, AS.top)) || st.spare <= 0) continue;
    const sell = st.cards.filter(c => bag.has(c.uid) && c !== st.best);
    if (sell.length) cards.push({ st, sell });
  }
  const gold = gear.reduce((t, g) => t + sellGear(g), 0), nc = cards.reduce((t, x) => t + x.sell.length, 0), souls = cards.reduce((t, x) => t + x.sell.length * x.st.per, 0);
  // (2026-12-13, the user's 2a: the spare cards at or below the card rank that stay only because they sit in your spell deck or on a
  // spell key, counted so the confirm can say so; your best copy of each kind is not counted, it stays anyway)
  let inDeck = 0;
  if (all || S.card >= 0) {
    const use = new Set([...(pr.deck || []), ...(pr.spells || [])]), none = new Set(), best = asBest([...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])], use);
    for (const c of pr.cards || []) if (c && use.has(c.uid) && best[c.sp] !== c && (all || (c.tier | 0) <= Math.min(S.card, AS.top)) && asGivable(c, none)) inDeck++;
  }
  return { S, gear, cards, gold, nc, souls, inDeck, upN };
}
// SELL ALL GEAR (2026-12-24): every piece in the bag, any rank, sets and socketed ones too. Only what you wear, what your partner
// holds and what you locked (L) stays. One confirm says how many go, the best rank among them and the gold.
function asAllGear(pr) {
  const gl = pr.gearLock || [], worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean));
  return (pr.gear || []).filter(g => g && !worn.has(g.uid) && !gl.includes(g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)));
}
function asSellAllGear(game, U, sure) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, L = asAllGear(pr), S = asState(pr), gold = L.reduce((t, g) => t + sellGear(g), 0), kept = (pr.gear || []).filter(Boolean).length - L.length;
  if (!L.length) { game.toast('No spare gear in your bag: the rest is worn, locked or held by your partner', '#c9c1a8'); return; }
  const what = `${L.length} gear · +${gold.toLocaleString('en-US')} G`;
  if (!sure) {
    const top = Math.max(...L.map(g => g.tier | 0)), nSet = L.filter(g => g.set).length, nSock = L.filter(g => g.sock).length, X = [nSet ? `${nSet} set piece${nSet > 1 ? 's' : ''}` : '', nSock ? `${nSock} socketed` : ''].filter(Boolean).join(', ');
    zAsk({ title: 'SELL ALL SPARE GEAR?', name: what, nameCol: '#ffe9a8', lines: [`Every rank, up to ${RANKS[top]}${X ? `, with ${X}` : ''}.`, `Kept: ${kept} worn, locked (L) or held by your partner.`, 'Sold things do not come back.'],
      yes: 'SELL ALL', no: 'KEEP', col: '#ffd27a', onYes: () => asSellAllGear(game, U, true) });
    return;
  }
  const at = Date.now(), gone = new Set(L);
  for (const g of L) S.sold.unshift({ k: 'g', n: g.name, t: g.tier | 0, g: sellGear(g), s: 0, at, i: g.icon, sp: null, more: 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.gear = pr.gear.filter(g => !gone.has(g)); pr.gold = (pr.gold || 0) + gold; S.ng += L.length; S.gold += gold;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8'); game.toast(`Sold from your bag: ${what}`, '#ffe9a8'); game.save();
}
// SELL ALL CARDS (2026-12-30, the user: "cards in bag still not being sold", then BUILD IT): SELL BAG keeps your best copy of each kind, everything in
// your deck and every fused card, and new cards go into the deck by themselves, so a full bag could have nothing to sell. This one takes them all,
// any rank, into Souls (a fused card pays double, as its gold price does). What stays: the cards on Q, E and R and in the fusion slot, also those of
// your saved loadouts, whatever you locked, cards your pet or anything else in the save holds (soulKeptUids), LEVEL cards, the Dojo Master's gift,
// chef cards, and the ones you worked on (awakened, engraved, reskinned). One confirm first.
const asOwnMade = c => !!(c.hl || c.fused || c.legend || c.aw || c.eng || c.skin || (c.skinOwn && c.skinOwn.length) || (Array.isArray(c.fusion) && c.fusion.some(asOwnMade)));
function asAllCards(pr) {
  const kept = soulKeptUids({ ...pr, deck: [], loadouts: (pr.loadouts || []).map(L => L && { ...L, deck: [] }) });
  return (pr.cards || []).filter(c => c && c.uid && !kept.has(c.uid) && !asOwnMade(c) && !(typeof isKi === 'function' && isKi(c)) && (c.fusion || (SPECIES[c.sp] && !SPECIES[c.sp].chef && !SPECIES[c.sp].ki)));
}
const asAllPay = c => asSouls(c) * (c.fusion ? 2 : 1);
function asSellAllCards(game, U, sure) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, L = asAllCards(pr), S = asState(pr), souls = L.reduce((t, c) => t + asAllPay(c), 0), kept = (pr.cards || []).filter(Boolean).length - L.length;
  if (!L.length) { game.toast('No cards to sell: the rest are on Q, E, R, locked, LEVEL cards or special', '#c9c1a8'); return; }
  const what = `${L.length} card${L.length > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`;
  if (!sure) {
    const top = Math.max(...L.map(c => c.tier | 0)), deck = new Set(pr.deck || []), nd = L.filter(c => deck.has(c.uid)).length, nf = L.filter(c => c.fusion).length, X = [nd ? `${nd} from your deck` : '', nf ? `${nf} fused` : ''].filter(Boolean).join(', ');
    zAsk({ title: 'SELL ALL CARDS?', name: what, nameCol: '#ffe9a8', lines: [`Every rank up to ${RANKS[top]}, your only copies too${X ? ` (${X})` : ''}.`, `Kept: ${kept} on Q, E, R (saved loadouts too), locked, LEVEL or special.`, 'Sold things do not come back.'],
      yes: 'SELL ALL', no: 'KEEP', col: '#ffd27a', onYes: () => asSellAllCards(game, U, true) });
    return;
  }
  const at = Date.now(), gone = new Set(L.map(c => c.uid)), by = new Map();
  for (const c of L) { const k = (c.fusion ? c.uid : c.sp) + ':' + (c.tier | 0), r = by.get(k) || { c, n: 0 }; r.n++; by.set(k, r); }
  for (const { c, n } of by.values()) S.sold.unshift({ k: 'c', n: `${cardName(c)} card${n > 1 ? ` ×${n}` : ''}`, t: c.tier | 0, g: n * asAllPay(c), s: 1, at, i: null, sp: c.sp, more: 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.cards = pr.cards.filter(c => !c || !gone.has(c.uid)); pr.deck = (pr.deck || []).filter(u => !gone.has(u));
  pr.souls = (pr.souls || 0) + souls; S.nc += L.length; S.souls = (S.souls || 0) + souls;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8'); game.toast(`Sold from your bag: ${what}`, '#ffe9a8'); game.save();
}
// U: the open panel (null: asked as the panel closed, asClose); onKeep: what KEEP does on that closing confirm
function asBagSell(game, U, sure, onKeep) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, P = asBagPlan(pr, !!U), S = P.S;
  if (!P.gear.length && !P.nc) { game.toast(P.inDeck ? `No spares: ${P.inDeck} cop${P.inDeck > 1 ? 'ies are' : 'y is'} in your deck. SELL ALL CARDS takes ${P.inDeck > 1 ? 'them' : 'it'} too` : (U && asAllCards(pr).length) ? 'No spare cards: only single ones are left. SELL ALL CARDS takes them too' : S.gear < 0 ? 'No spare cards to sell. For gear, pick a rank first' : 'Nothing to sell: no spare cards, and no gear at that rank', '#c9c1a8'); return; }
  const what = [P.gear.length ? `${P.gear.length} gear · +${P.gold.toLocaleString('en-US')} G` : '', P.nc ? `${P.nc} card${P.nc > 1 ? 's' : ''} · +${P.souls.toLocaleString('en-US')} Souls` : ''].filter(Boolean).join('  and  ');
  if (!sure && typeof zAsk === 'function') {
    zAsk({ title: U ? 'SELL FROM YOUR BAG?' : 'ALSO SELL FROM YOUR BAG?', name: what, nameCol: '#ffe9a8', onNo: onKeep,
      lines: [`Gear ${S.gear < 0 ? 'off' : `up to rank ${RANKS[Math.min(S.gear, AS.top)]}`}, ${U ? `every spare card${P.nc ? `, up to rank ${RANKS[Math.max(...P.cards.map(x => x.st.tier))]}` : ''}` : S.card < 0 ? 'cards off' : `cards up to rank ${RANKS[Math.min(S.card, AS.top)]}`} (your best copy of each stays).`,
        P.inDeck ? `Kept: worn, locked, set, socketed, best upgrades; ${P.inDeck} card${P.inDeck > 1 ? 's' : ''} in deck.` : 'Kept: worn, locked, set, socketed, and the best upgrade for a slot.', 'Sold things do not come back.'],
      yes: 'SELL', no: 'KEEP', col: '#ffd27a', onYes: () => asBagSell(game, U, true) });
    return;
  }
  const at = Date.now(), goneG = new Set(P.gear), goneC = new Set();
  for (const g of P.gear) S.sold.unshift({ k: 'g', n: g.name, t: g.tier | 0, g: sellGear(g), s: 0, at, i: g.icon, sp: null, more: 0 });
  for (const x of P.cards) { x.sell.forEach(c => goneC.add(c.uid)); S.sold.unshift({ k: 'c', n: `${x.st.name} card${x.sell.length > 1 ? ` ×${x.sell.length}` : ''}`, t: x.st.tier, g: x.sell.length * x.st.per, s: 1, at, i: null, sp: x.st.sp, more: asOwnCount(pr, x.st.sp) - x.sell.length }); }
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.gear = (pr.gear || []).filter(g => !goneG.has(g));
  pr.cards = (pr.cards || []).filter(c => !c || !goneC.has(c.uid));
  if (pr.deck) pr.deck = pr.deck.filter(u => !goneC.has(u));
  pr.gold = (pr.gold || 0) + P.gold; pr.souls = (pr.souls || 0) + P.souls;
  S.ng += P.gear.length; S.gold += P.gold; S.nc += P.nc; S.souls = (S.souls || 0) + P.souls;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8');
  game.toast(`Sold from your bag: ${what}`, '#ffe9a8');
  game.save();
}
