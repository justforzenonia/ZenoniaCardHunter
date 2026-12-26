'use strict';
// THE LEVEL SLOT (2026-11-26, the user: "an extra slot just for level cards, only 1 equipped, and in the deck only 1"; chose
// key 5, now 0, and "level slot only"). A level card (hollowsoul.js, c.hl) never goes in Q/E/R: it has its own slot, cast with 4 (or
// a tap on its button left of the spell bar). At most ONE level card is in the deck, and that one IS the equipped one: putting
// another in (Add to Deck, a spell key, the dev button) swaps it for the one there (lvNormalize keeps the newcomer).
// pr.lvSlot = its uid. Its cooldown is kept by time (LV.readyAt), so a fresh hero actor (refreshPlayer) keeps it.
// (2026-11-27, the user: the slot and the item belt were "overlapping": both used 5, and the Thank You card's slime looked like a
// potion. Now its own key, 0, and the slot shows a small level-card block: the card's colours, an ∞ and its level.)
// (later the same day: 0 was also the sound's mute key, sfx.js, so the level card moved to 4; fusion select keeps C)
const LV = { key: 'Digit4', key2: 'Numpad4', label: '4', readyAt: 0, col: '#c9a8ff', gap: 8 };
const lvCard = pr => pr && pr.lvSlot && (pr.cards || []).find(c => c.uid === pr.lvSlot && c.hl) || null;
const lvIsLevel = (pr, u) => { const c = (pr.cards || []).find(x => x.uid === u); return !!(c && c.hl); };
// one level card in the deck (the newest wins), none in Q/E/R, and the slot is the one in the deck
function lvNormalize(pr) {
  if (!pr || !pr.deck) return;
  const inDeck = pr.deck.filter(u => lvIsLevel(pr, u));
  if (inDeck.length > 1) { const keep = inDeck.find(u => u !== pr.lvSlot) || inDeck[inDeck.length - 1]; pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u) || u === keep); }
  if (pr.spells) {
    const inSpells = pr.spells.filter(u => u && lvIsLevel(pr, u));
    if (inSpells.length) {   // a level card in Q/E/R (an older save, or a key pressed in the deck screen): it moves to its own slot
      pr.spells = pr.spells.map(u => u && lvIsLevel(pr, u) ? null : u);
      const u = inSpells[0];
      if (!pr.deck.includes(u)) { pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x)); pr.deck.push(u); }
      else pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x) || x === u);
    }
  }
  pr.lvSlot = pr.deck.find(u => lvIsLevel(pr, u)) || null;
}
// equip a level card: it takes the deck's level place (or an ordinary card's last place if the deck is full)
function lvEquip(game, uid) {
  const pr = game.profile; if (!lvIsLevel(pr, uid)) return false;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u));
  if (pr.deck.length >= deckMax(pr)) { const out = [...pr.deck].reverse().find(u => !pr.spells.includes(u)); if (!out) { game.toast('Deck is full — remove a card from the deck first', '#ff8a8a'); return false; } pr.deck = pr.deck.filter(u => u !== out); }
  pr.deck.push(uid); pr.lvSlot = uid; pr.spells = pr.spells.map(u => u === uid ? null : u);
  const c = pr.cards.find(x => x.uid === uid); game.toast(`${cardName(c)} → level slot (${LV.label})`, LV.col);
  if (game.refreshPlayer) game.refreshPlayer(); game.save(); return true;
}
// a level card sent to Q/E/R goes to the level slot instead
{ const base = equipSpell; equipSpell = (game, uid, slot) => lvIsLevel(game.profile, uid) ? lvEquip(game, uid) : base(game, uid, slot); }
// every save and every hero rebuild keeps the rules
{ const G = () => window.GAME; let wrapped = false;
  const wrap = () => { const g = G(); if (!g || wrapped) return; wrapped = true;
    const sv = g.save.bind(g); g.save = (...a) => { lvNormalize(g.profile); return sv(...a); };
    const rp = g.refreshPlayer.bind(g); g.refreshPlayer = (...a) => { lvNormalize(g.profile); return rp(...a); }; };
  (function wait() { if (G() && G().save && G().refreshPlayer) wrap(); else setTimeout(wait, 200); })(); }
// the card screen: a level card shows LEVEL SLOT (4) where the Q / E / R buttons would be
{ const base = cardPopupButtons; cardPopupButtons = (pr, c, m) => {
  const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
  const qer = B.filter(b => /^spell\d$/.test(b.act || '')); if (!qer.length) return B;
  const dh = B.find(b => b.head === 'DECK'), x = qer[0].x, y = qer[0].y, w = qer[qer.length - 1].x + qer[qer.length - 1].w - x, on = pr.lvSlot === c.uid;
  const head = B.find(b => b.head === 'SPELL SLOT'); if (head) head.head = 'LEVEL SLOT';   // (a level card goes in the deck by going in this slot, so its own DECK buttons go)
  return B.filter(b => !qer.includes(b) && b.act !== 'pickslot' && b.act !== 'deck' && b.head !== 'DECK' && b.act !== 'undeck').concat([{ label: on ? `Take out of the level slot` : `Equip to level slot (${LV.label})`, act: on ? 'lvoff' : 'lvslot', on, col: on ? '#ffb88a' : LV.col, x, y, w, h: 22, primary: !on }]);
}; }
{ const base = updateCardPopup; updateCardPopup = (game, m) => {
  const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl && !m.details) {
    const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lvslot' || x.act === 'lvoff'), pr = game.profile;
    if (b && (clicked(b.x, b.y, b.w, b.h) || hit(LV.key, 'Enter'))) {
      if (b.act === 'lvslot') lvEquip(game, c.uid);
      else { pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save(); }
      return;
    }
  }
  return base(game, m);
}; }
// CASTING with 5 (or a tap on the slot)
let lvTap = false;
function lvCast(game, w, a) {
  const pr = game.profile, c = lvCard(pr); if (!c) { floatText(w, a.x, a.y - 44, 'No level card in the level slot', '#aaa', 8); return; }
  const sp = cardSpell(c), now = performance.now();
  if (a.transcend > 0 || a.dead || a.state === 'down' || a.state === 'hurt') return;
  if (now < LV.readyAt) { LV.poke = now; return; }
  if (a.mp < sp.mp) { floatText(w, a.x, a.y - 44, 'Not enough MP', '#7fb6ff', 8); a.mpShort = { at: now, need: sp.mp }; return; }
  a.mp -= sp.mp; LV.readyAt = now + sp.cd * (1 - (a.cdr || 0) / 100); LV.castAt = now; LV.cdMax = sp.cd * (1 - (a.cdr || 0) / 100);
  // (the Training Hall's practice board logs the cast: training.js)
  if (typeof tpLog === 'function') tpLog(w, sp, '4');
  if (typeof TPRAC === 'object') TPRAC.lv = true;
  try { castSpell(w, a, sp, a.combo > 0 && a.comboT > 0 ? Math.min(10, a.combo) : 0); } finally { if (typeof TPRAC === 'object') TPRAC.lv = false; }
  lvSkillPose(a);
}
// THE HERO'S SPECIAL MOVE (2026-12-08, the user: "i dont think all the characters are using theyre full sprite attack
// animation"; BUILD IT): every hero sheet has a special move of its own (the 'skill' animation: the Paladin's charging leap,
// Lu's great slash, Daza's leap, Ecne's bazooka, a power burst for the others) that nothing played. A level card's big cast
// now plays it, whole, sped up to fit at most LV_POSE.max ms; the hero can't be hurt while it plays (it holds them in place).
// (heroes on a sheet of their own — Chef Daddy, OmegaKingX, the Archer, the Iron Sentinel — have no such frames: they keep the cast)
const LV_POSE = { max: 1100 };
function lvSkillPose(a) {
  const C = a && CLASSES[a.cls];
  if (!C || a.cannonCharge || a.kind !== 'player' || a.state !== 'cast' || a.dash || C.sheet || (C.bodySheet && !C.ownSkill) || C.mon) return;
  const A = actorAnims(a); if (!A.skill || !A.skill.some(s => s && s.length)) return;
  setAnim(a, 'skill'); const ms = castFit(a, 'skill', 0, LV_POSE.max);
  a.castLen = Math.max(a.castLen || 0, ms); fitAnim(a, 'skill', ms); a.invuln = Math.max(a.invuln || 0, a.castLen);
}
// where the level slot works: out in the world, and in the Training Hall's PRACTICE (2026-12-05, the user: "make sure level
// cards is also able to be used in training if unlocked"); duels and the other drills keep it resting (levelcast.js)
const lvSlotScene = (g, w) => !!g && (g.scene === 'world' || (g.scene === 'arena' && !!(w && w.train && w.train.practice)));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor), g = window.GAME;
  if (g && (LV.normT = (LV.normT || 0) - dt) <= 0) { LV.normT = 500; lvNormalize(g.profile); }   // (the rules hold even between saves)
  if (g && lvSlotScene(g, w) && !g.menu && w === g.world && w.player && (hit(LV.key, LV.key2) || lvTap)) lvCast(g, w, w.player);
  lvTap = false; return r;
}; }
// THE HUD: the level slot left of the spell bar, with its key under it; a tap on it casts
{ const base = drawSpellBar; drawSpellBar = (a, keysLbl, cx, y, now) => {
  base(a, keysLbl, cx, y, now);
  const g = window.GAME; if (!g || !lvSlotScene(g, g.world) || a !== (g.world && g.world.player)) return;
  const pr = g.profile, c = lvCard(pr), s = SLOT, gap = 5, side = 30 + 3 * s + 2 * gap, x = Math.min(cx - side - 10 - s - 8 - LV.gap, VW / 2 - 154 - s - 8), sy = y;   // (left of the ITEMS bring-back button, beltmove.js DESK_BTN at VW/2 - 154, so they never overlap)
  // (2026-12-09, the user: "make pet and number 4 lign up": the pet button, pet.js drawPetButton, sits just left of this slot)
  LV.hud = { x, y: sy, s, t: performance.now() };
  const sp = c && cardSpell(c), t = performance.now(), left = Math.max(0, LV.readyAt - t);
  const mp0 = monsterPreview; if (c) monsterPreview = (spId, bx, by, bw, bh, ...rest) => (spId === c.sp ? lvBlock(c, x, sy, s) : mp0(spId, bx, by, bw, bh, ...rest));   // (the card's block in place of its creature)
  try { skillSlot(x, sy, s, c, sp && sp.el, now, { cd: left > 0 && LV.cdMax ? left / LV.cdMax : 0, cdText: left > 0 ? (left / 1000).toFixed(1) : '', noMp: sp && a.mp < sp.mp,
    mp: sp ? sp.mp : null, key: LV.label, popT: LV.castAt, pokeT: LV.poke }); } finally { monsterPreview = mp0; }
  // (the goddess portrait that was drawn here for the goddess cards is replaced by the block for every level card)
  ctx.strokeStyle = LV.col; ctx.lineWidth = 1; rrect(ctx, x - 1.5, sy - 1.5, s + 3, s + 3, 4); ctx.stroke();   // (a violet ring: the level slot)
  if (!c) text('LEVEL', x + s / 2, sy + s / 2, 'rgba(200,170,255,0.5)', 5.5);
  if (clicked(x, sy, s, s)) lvTap = true;
}; }
// the level-card block: the card's own colours (hsInk), an ∞ on top and its level under it
function lvBlock(c, x, y, s) {
  const ink = typeof hsInk === 'function' ? hsInk(c) : { top: '#fff', mid: LV.col, line: '#1a0a2a' };
  ctx.save(); rrect(ctx, x + 1, y + 1, s - 2, s - 2, 3); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, hexA(ink.mid, 0.55)); g.addColorStop(1, ink.line);
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = hexA(ink.top, 0.5); ctx.lineWidth = 0.8; rrect(ctx, x + 3, y + 3, s - 6, s - 6, 2); ctx.stroke();
  if (typeof hsInfinity === 'function') hsInfinity(x + s / 2, y + s * 0.36, s * 0.22, Math.max(1, s * 0.07), ink.top);
  const L = `LV ${(c.hl && c.hl.lv) || 1}`; text(L, x + s / 2, y + s * 0.7, '#ffffff', fitSize(L, s - 6, 7, 5));
  ctx.restore();
}
