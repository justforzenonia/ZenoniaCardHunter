'use strict';
// LEVEL CARDS COME BY MAIL (2026-11-27, the user: "add a check people get their level card delivered to mail"; chose all three):
//   1. EVERY LEVEL CARD BY LETTER: one won any way (Velmoth's drop, the forge, the Twilight Goddess, the goddess store, a gift)
//      arrives as a letter in the mailbox instead of straight into your cards; you take it out there. (game.pickup of a level card
//      becomes a letter, except while a letter is being claimed.) Each is noted in pr.lvEarned[theme] = { at, by, claimed }.
//   2. A SAFETY CHECK: now and then (with the mailbox's own check) every level card you have earned but do not hold, with no
//      letter for it waiting, is sent again ("a letter that went astray"). Earned means: noted in pr.lvEarned, or its rule is met
//      (the Holy Goddess's month, the story's end for Thank You, Ascension 10, 8 weekly weeks, the Heart bought, the Twilight
//      Goddess beaten).
//   3. A CHECKLIST: lvMailState(pr, theme) says where each card's letter is (not earned / waiting in the mailbox / received on a
//      date); the Soul Altar shows it under each card's path.
const LVMAIL = { claiming: false, every: 5000, last: 0,
  from: { dark: 'Velmoth, the Hollow Sage', holy: 'The golden stair', thanks: 'The Puddle Slime', twilight: 'The Twilight Goddess', star: 'A falling star', moon: 'The Moonwatch Warden', heart: 'The goddess' },
  text: theme => `A level card for you, hunter: the ${HS_NAMES[theme] || 'level card'}. It has no rank and grows with every kill, for ever. There is only one, and it is yours. Take it out of this letter.` };
const lvEarned = pr => pr.lvEarned = pr.lvEarned || {};
const lvLetterFor = (pr, theme) => (pr.mail || []).find(M => !M.claimed && ((M.gifts && M.gifts.cards) || []).some(c => c && c.hl === theme));
function lvSend(game, theme, by, again) {
  const pr = game.profile; if (!pr || hsOwned(pr, theme) || lvLetterFor(pr, theme)) return;
  const E = lvEarned(pr); E[theme] = E[theme] || { at: Date.now(), by }; E[theme].sent = Date.now();
  sendMail(game, { title: again ? `${HS_NAMES[theme]}: a letter that went astray` : `A level card: ${HS_NAMES[theme]}`, from: LVMAIL.from[theme] || '', text: LVMAIL.text(theme), gifts: { cards: [{ hl: theme }] } });
}
// 1. a level card picked up becomes a letter
(function lvWrap() {
  const g = window.GAME; if (!g || !g.pickup) { setTimeout(lvWrap, 200); return; }
  const base = g.pickup;
  g.pickup = function (d, ...a) {
    if (d && d.kind === 'card' && d.item && d.item.hl && !LVMAIL.claiming && this.profile) { lvSend(this, hsTheme(d.item), 'won'); return; }
    return base.call(this, d, ...a);
  };
})();
{ const base = mailClaim; mailClaim = (game, M, ...a) => {
  const lv = ((M && M.gifts && M.gifts.cards) || []).filter(c => c && c.hl).map(c => c.hl);
  LVMAIL.claiming = true; let r; try { r = base(game, M, ...a); } finally { LVMAIL.claiming = false; }
  const pr = game.profile;
  if (r && pr) for (const t of lv) { const E = lvEarned(pr); E[t] = E[t] || { at: M.at || Date.now(), by: 'mail' }; E[t].claimed = Date.now();
    if (t === 'heart' && typeof heartCard === 'function' && !heartCard(pr)) { const c = pr.cards.find(x => x.hl && hsTheme(x) === 'heart'); if (c) pr.heartSlot = c.uid; } }
  return r;
}; }
// 2. the safety check: earned but not held, and no letter waiting: send it again
const LV_RULES = {
  holy: pr => !!(pr.mailKeys || {}).holyGoddess,
  thanks: pr => !!(pr.story && pr.story.done) && !!(pr.mailKeys || {})[typeof TY === 'object' ? TY.key : 'thanksCard'],
  star: pr => ((pr.asc && pr.asc.lv) || 0) >= 10,
  moon: pr => (pr.wrWeeks || 0) >= 8,
  heart: pr => !!pr.heartBought,
  twilight: pr => typeof raidState === 'function' && ((raidState(pr).goddess || {}).clears || 0) > 0,
};
function lvCheck(game) {
  const pr = game.profile, now = Date.now(); if (!pr || typeof sendMail !== 'function' || now - LVMAIL.last < LVMAIL.every) return; LVMAIL.last = now;
  for (const t of Object.keys(HS_NAMES)) {
    const earned = !!lvEarned(pr)[t] || (LV_RULES[t] && LV_RULES[t](pr));
    if (earned && !hsOwned(pr, t) && !lvLetterFor(pr, t)) lvSend(game, t, 'rule', true);
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); lvCheck(game); return r; }; }
// 3. where a card's letter is, for the checklist
function lvMailState(pr, t) {
  const E = lvEarned(pr)[t], own = hsOwned(pr, t), L = lvLetterFor(pr, t);
  if (L) return { k: 'waiting', line: 'Its letter is waiting in your mailbox' };
  if (own) { const at = E && (E.claimed || E.at); return { k: 'got', line: at ? `Received ${new Date(at).toLocaleDateString()}` : 'Received' }; }
  return { k: 'none', line: 'Its letter comes when you earn it' };
}
// the goddess store's Heart and the forge now send letters too (they called pickup or pushed the card)
if (typeof HEART === 'object') HEART.byMail = true;
