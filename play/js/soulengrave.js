'use strict';
// SOUL ENGRAVING (2026-11-26, end game with Souls, step 2; the user: "Yes, step 2"). A good passive stuck on a weak card can move
// to your favourite. On the card screen, ENGRAVE… opens the engraving page for that card:
//   DRAW OUT   uses up one spare copy of the card (not in your deck, on a key, in a loadout, locked or the fusion) and keeps its
//              passive, at that copy's rank, as an ENGRAVING on your shelf (pr.engr, up to ENG.shelf). It is free: the card is the price.
//   SET        puts an engraving from the shelf into this card's ENGRAVING SLOT, for ENG.cost(rank) Souls. The card then carries
//              it as an extra passive (awakening stars make it stronger too). One slot per card: setting a new one puts the old
//              one back on the shelf.
//   TAKE OFF   puts this card's engraving back on the shelf, free.
// Every action asks twice (the first press says what will happen); J3 (2026-11-27): for a card of rank A and up it asks once
// in the confirm panel instead (confirmask.js zAsk: the card's name and what will happen). c.eng = { id, tier, trait }; pr.engr = [{ id, tier, trait, uid }].
// Not for level cards or fusions. An engraved card stands apart in your cards and is never a spare to melt.
const ENG = { shelf: 20, col: '#c8a0ff', ask: 4000, rows: 5, cost: t => 100 + 60 * (t || 0) };
const engOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const engShelf = pr => (pr.engr = Array.isArray(pr.engr) ? pr.engr : []);
const engName = E => `${E.trait || PASSIVES[E.id].name} · ${RANKS[E.tier] || ''}`;
const engFull = E => `${PASSIVES[E.id].name}: ${PASSIVES[E.id].fmt(passiveValue(E.id, E.tier))}`;

// ---- the numbers: the engraving is one more passive on the card
{
  const base = cardPassives;
  cardPassives = c => {
    const P = base(c); if (!c || !c.eng || c.fusion || !PASSIVES[c.eng.id]) return P;
    // (2026-12-19) eng: true marks it, so the cards that bring their own passive list (invcards, regression, puzzle) can keep it
    return P.concat([{ id: c.eng.id, tier: c.eng.tier, mul: typeof awMul === 'function' ? awMul(c) : 1, trait: `Engraved ${c.eng.trait || PASSIVES[c.eng.id].name}`, eng: true }]);
  };
}
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.eng); }
// WHAT IT CHANGES (2026-12-19, tester: "soul engraving: nothing happens"): the hero's total of that passive before and after, from
// the game's own sum (profileStats: deck and fusion only, the caps, regeneration and mana only from SSS+, the awakening stars),
// so the page and the toast can say "Critical 4% → 7%", or calmly why it adds nothing yet.
// (statsmemo.js keeps one answer per hero while a frame is drawn: it is switched off for this, so the try-on is really worked out)
function engTotal(pr, id) {
  const M = typeof PSMEMO === 'object' ? PSMEMO : null, was = M && M.on; if (M) M.on = false;
  try { return (profileStats(pr).passives || {})[id] || 0; } finally { if (M) M.on = was; }
}
const engVal = (id, v) => id === 'mana' ? `${(MANA_FONT_MP * v / 100).toFixed(2)} MP/s` : id === 'regen' ? `${v.toFixed(2)}%/s` : `${Math.round(v)}%`;
// E: the engraving to set into c's slot, or null for taking the slot's own one off
function engDiff(pr, c, E) {
  const keep = c.eng, X = E || keep, id = X && X.id, P = id && PASSIVES[id]; if (!P) return null;
  let a = 0, b = 0;
  try { a = engTotal(pr, id); if (E) c.eng = { id: E.id, tier: E.tier, trait: E.trait }; else delete c.eng; b = engTotal(pr, id); }
  finally { if (keep) c.eng = keep; else delete c.eng; }
  const inDeck = (pr.deck || []).includes(c.uid) || pr.fusion === c.uid, same = Math.abs(b - a) < 1e-6;
  const why = !same ? '' : (id === 'regen' || id === 'mana') && (X.tier || 0) < REGEN_TIER ? `${P.name} counts only from SSS+`
    : !inDeck ? 'Counts only while in your deck' : a >= P.cap - 1e-6 ? `${P.name} is already at its cap` : 'Adds nothing right now';
  return { id, a, b, why, s: why || `${P.name} ${engVal(id, a)} → ${engVal(id, b)}${E && b >= P.cap - 1e-6 ? ' (cap)' : ''}` };
}
// the engraving's own strength on this card, awakening stars included (×1.16 at ★2): the longest wording that fits the width w
function engOn(E, c, w) {
  const k = c && c.aw && typeof awMul === 'function' ? awMul(c) : 1, P = PASSIVES[E.id], v = passiveValue(E.id, E.tier) * k, st = k > 1 ? ` ★${c.aw}` : '', mul = k > 1 ? ` ×${k.toFixed(2)}` : '';
  const opts = [`${P.name}: ${P.fmt(v)}${st}${mul}`, `${P.name}: ${P.fmt(v)}${st}`, `${P.name} ${engVal(E.id, v)}${st}${mul}`, `${P.name} ${engVal(E.id, v)}${st}`];
  return opts.find(s => ctw(s, 7) <= w) || opts[3];
}

// ---- the card screen: the CARD rows become Details | Fuse and Awaken | Engrave (the panel grows a row to fit)
POP.ph += 22;
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!engOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'), a = B.find(b => b.act === 'awaken'); if (!d || !f) return B;
    const W = (a || f).x + (a || f).w - d.x, hw = (W - 4) / 2, y0 = d.y;
    for (const b of B) if (b.y > y0 + 1) b.y += 22;
    d.w = hw; f.x = d.x + hw + 4; f.w = hw;
    const row2 = y0 + 22;
    if (a) { a.x = d.x; a.y = row2; a.w = hw; }
    B.push({ label: c.eng ? 'Engraved…' : 'Engrave…', act: 'engrave', col: ENG.col, x: a ? d.x + hw + 4 : d.x, y: row2, w: a ? hw : W, h: d.h, hint: 'V' });
    return B;
  };
}

// ---- the engraving page (in place of the action panel)
function engSource(pr, st) {
  const kept = soulKeptUids(pr);
  return st.cards.find(x => !inUse(pr, x) && !kept.has(x.uid) && !x.eng);
}
function engRows(pr, c, st) {
  const sp = SPECIES[c.sp], src = engSource(pr, st), sig = sp.sigs ? sp.sigs[0] : [sp.sig, sp.trait];
  return [
    { k: 'slot', E: c.eng || null },
    { k: 'draw', E: { id: sig[0], tier: (src || c).tier, trait: sig[1] }, src },
    ...engShelf(pr).map((E, i) => ({ k: 'set', E, i })),
  ];
}
function engAct(game, m, c, st, R) {
  const pr = game.profile, now = performance.now(), sure = m.engr.ask && m.engr.ask.row === m.engr.cur && now - m.engr.ask.at < ENG.ask;
  const ask = (msg, col) => { m.engr.ask = { row: m.engr.cur, at: now }; game.toast(msg, col || ENG.col); };
  const done = () => { m.engr.ask = null; if (game.refreshPlayer) game.refreshPlayer(); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  // J3: for a card of rank A and up (the one the action changes or uses up) the confirm panel asks once; below A, press twice
  const rare = x => typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(x);
  const panel = (x, title, lines, yes, go, col) => { m.engr.ask = null; zAsk({ title, name: `${cardName(x)} (rank ${RANKS[x.tier]})`, nameCol: RANK_COL[x.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[x.tier], lines, yes, no: 'NOT NOW', col: col || ENG.col, onYes: go }); };
  if (R.k === 'slot') {
    if (!R.E) { game.toast('The slot is empty: choose an engraving from your shelf below', '#c9c1a8'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf})`, '#ff8a8a'); return; }
    const d = engDiff(pr, c, null);
    const go = () => { engShelf(pr).push({ ...R.E, uid: uid() }); delete c.eng; chime([784, 659]); game.toast(`${engName(R.E)} is back on your shelf${d && !d.why ? `: ${d.s}` : ''}`, ENG.col); done(); };
    if (rare(c)) return panel(c, 'TAKE OFF THE ENGRAVING?', [`${engName(R.E)} goes back on your shelf.`, d && !d.why ? d.s : 'The card keeps no extra passive until you set one.'], 'TAKE OFF', go);
    if (!sure) return ask(`Take ${engName(R.E)} off ${cardName(c)} and put it back on the shelf? Press again`);
    go(); return;
  }
  if (R.k === 'draw') {
    if (!R.src) { game.toast('No spare copy to draw from: every copy is in your deck, on a key, in a loadout, locked or engraved', '#ff8a8a'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf}): set or let go of one first`, '#ff8a8a'); return; }
    const go = () => {
      pr.cards = pr.cards.filter(x => x !== R.src); pr.deck = pr.deck.filter(u => u !== R.src.uid);
      engShelf(pr).push({ id: R.E.id, tier: R.E.tier, trait: R.E.trait, uid: uid() });
      m.engr.fx = now; chime([523, 659, 784]); game.toast(`${engName(R.E)} is now an engraving on your shelf`, ENG.col);
      if (!pr.cards.includes(c)) { m.open = null; m.engr = null; game.save(); return; }
      done();
    };
    if (rare(R.src)) return panel(R.src, 'DRAW OUT ITS PASSIVE?', [`A spare copy${R.src.aw ? ` (★${R.src.aw})` : ''} becomes ${engName(R.E)} on your shelf.`, 'That copy is used up and does not come back.'], 'DRAW OUT', go, '#ffb88a');
    if (!sure) return ask(`Draw out ${engName(R.E)} from a spare ${cardName(c)}${R.src.aw ? ` (★${R.src.aw})` : ''}? That copy is used up. Press again`, '#ffb88a');
    go(); return;
  }
  const cost = ENG.cost(R.E.tier);
  if ((pr.souls || 0) < cost) { game.toast(`Setting ${engName(R.E)} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  // (2026-12-19) the toast after SET says what changed: "Critical 4% → 7%", or why it adds nothing yet
  const d = engDiff(pr, c, R.E);
  const go = () => {
    pr.souls -= cost; engShelf(pr).splice(R.i, 1);
    if (c.eng) engShelf(pr).push({ ...c.eng, uid: uid() });
    c.eng = { id: R.E.id, tier: R.E.tier, trait: R.E.trait };
    m.engr.cur = 0; m.engr.fx = now; chime([659, 784, 880]); game.toast(`${cardName(c)} now carries ${engName(R.E)}${d ? (d.why ? `. ${d.why}` : `: ${d.s}`) : ''}`, d && d.why ? '#ffc27a' : ENG.col); done();
  };
  if (rare(c)) return panel(c, 'SET THIS ENGRAVING?', [`${engName(R.E)} goes into its slot for ${cost} Souls (you have ${pr.souls || 0}).`, ...(d ? [d.s] : []), c.eng ? `${engName(c.eng)} goes back on your shelf. Souls spent do not come back.` : 'Souls spent on it do not come back.'], 'SET', go);
  if (!sure) return ask(`Set ${engName(R.E)} into ${cardName(c)} for ${cost} Souls${c.eng ? ` (${engName(c.eng)} goes back on the shelf)` : ''}? Press again`);
  go();
}
const ENGP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const engRowY = i => { const P = ENGP(); return i === 0 ? P.y + 40 : i === 1 ? P.y + 76 : P.y + 120 + (i - 2) * 17; };
function updateEngrave(game, m, c, st) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, k = navInput(), P = ENGP();
  if (k.back || hit('KeyV')) { m.engr = null; return; }
  if (k.u) E.cur = Math.max(0, E.cur - 1); if (k.d) E.cur = Math.min(rows.length - 1, E.cur + 1);
  E.cur = clamp(E.cur, 0, rows.length - 1); E.scroll = clamp(E.scroll || 0, Math.max(0, E.cur - 2 - ENG.rows + 1), Math.max(0, E.cur - 2));
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) {
    const vis = i < 2 || (i - 2 >= E.scroll && i - 2 < E.scroll + ENG.rows); if (!vis) continue;
    const y = engRowY(i < 2 ? i : 2 + (i - 2 - E.scroll));
    if (clicked(P.x + 8, y - 7, P.w - 16, 15)) { if (E.cur === i) ok = true; E.cur = i; }
  }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.engr = null; return; }
  if (ok) engAct(game, m, c, st, rows[E.cur]);
}
function drawEngrave(game, m, c, st, now) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, P = ENGP();
  popupPanel(P.x, P.y, P.w, P.h, ENG.col, now);
  text('SOUL ENGRAVING', P.x + P.w / 2, P.y + 15, '#e8d8ff', 8);
  const head = (s, y) => text(s, P.x + 12, y, '#9aa4b8', 7, 'left');
  const row = (i, y, left, right, col, rcol) => {
    const sel = E.cur === i;
    ctx.fillStyle = sel ? 'rgba(200,160,255,0.22)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = ENG.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    text(left, P.x + 12, y + 0.4, col || '#f0e8d4', 7, 'left'); if (right) text(right, P.x + P.w - 12, y + 0.4, rcol || ENG.col, 7, 'right');
  };
  head('This card\'s engraving slot', P.y + 30);
  const S = rows[0].E; row(0, engRowY(0), S ? engName(S) : '(empty)', S ? 'TAKE OFF' : '', S ? '#f0e8d4' : '#8a8270');
  head('Draw out its passive', P.y + 66);
  const D = rows[1]; row(1, engRowY(1), engName(D.E), D.src ? 'DRAW OUT' : 'NO SPARE', D.src ? '#f0e8d4' : '#8a8270', D.src ? '#ffb88a' : '#8a8270');
  text(D.src ? 'uses up one spare copy' : 'every copy is in use', P.x + 12, P.y + 88, '#bcae94', 7, 'left');
  head(`Your shelf (${engShelf(pr).length}/${ENG.shelf}) · set for Souls`, P.y + 106);
  const shelf = rows.slice(2);
  if (!shelf.length) text('Draw out a passive to start', P.x + P.w / 2, engRowY(2), '#8a8270', 7);
  shelf.slice(E.scroll || 0, (E.scroll || 0) + ENG.rows).forEach((R, j) => { const i = 2 + (E.scroll || 0) + j; row(i, engRowY(2 + j), engName(R.E), `${ENG.cost(R.E.tier)}✦`, '#f0e8d4', (pr.souls || 0) >= ENG.cost(R.E.tier) ? '#6affc0' : '#ff8a8a'); });
  // (2026-12-19) under the shelf: what the chosen engraving is on this card (awakening stars included), and for the slot or a shelf
  // row what it does to your total, before → after, or calmly why it adds nothing (worked out once a second, not every frame)
  const cur = rows[E.cur];
  if (cur && cur.E) {
    const key = `${E.cur}|${rows.length}|${c.eng ? c.eng.id + c.eng.tier : ''}|${c.aw || 0}|${(pr.deck || []).join()}|${pr.fusion || ''}`;
    if (cur.k === 'draw') E.pv = null;
    else if (!E.pv || E.pv.key !== key || now - E.pv.at > 1000) E.pv = { key, at: now, d: engDiff(pr, c, cur.k === 'set' ? cur.E : null) };
    const w = P.w - 14, d = E.pv && E.pv.d, top = engOn(cur.E, cur.k === 'draw' ? null : c, w);
    text(top, P.x + P.w / 2, P.y + P.h - (d ? 36 : 24), '#e8be64', fitSize(top, w, 7, 7));
    if (d) text(d.s, P.x + P.w / 2, P.y + P.h - 24, d.why ? '#ffc27a' : '#6affc0', fitSize(d.s, w, 7.5, 7));
  }
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = E.fx ? now - E.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = ENG.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c = st && st.c;
    if (m.engr && engOk(c)) { if (hit('Escape')) { m.engr = null; return; } updateEngrave(game, m, c, st); return; }
    m.engr = null;
    if (engOk(c) && !m.details) {
      const b = cardPopupButtons(pr, c, m).find(x => x.act === 'engrave');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyV'))) { m.engr = { cur: c.eng ? 0 : 1, scroll: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    if (!m.engr || !engOk(c)) return dp(game, m, c, now);
    const st = cardStacks(game.profile)[m.open]; if (!st) return dp(game, m, c, now);
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true });
    drawEngrave(game, m, c, st, now);
  };
}
