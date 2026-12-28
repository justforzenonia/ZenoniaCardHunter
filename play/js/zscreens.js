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
