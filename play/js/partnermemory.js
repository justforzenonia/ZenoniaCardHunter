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
