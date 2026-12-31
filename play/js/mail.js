'use strict';
// THE MAILBOX (2026-11-26): letters on the Hub, the way mobile games keep one. The card back's ringed Z floats in the Hub's top right
// corner (the same seal the shrines use, safepoints.js) and glows softly while a letter waits, with a small count beside it. Click it,
// tap it or press M: the mail screen lists every letter (title, date, what it carries), the letter's words sit under the list, and
// CLAIM (Enter, or click the chosen letter again) / CLAIM ALL (C) pay out. Claimed letters stay readable, greyed with a tick.
// pr.mail = [{ id, title, text, at, gifts, read, claimed }] (newest first), pr.mailKeys = { key: 1 } for one-off letters.
// gifts = { gold, coins, items: { itemId: n }, cards: [{ sp?, tier } or { hl: 'holy' }], gear: [gearObject] } (a card with no sp is a monster from your story zone,
// made when claimed; hl: a level card, hollowsoul.js, never a second one)
// Any system can send one: sendMail(game, { title, text, gifts, key }) (key: sent only once per save).
// Routed through it: the season's unclaimed rewards when a season ends (season.js seasonTick → seasonMail).
const MAIL = { max: 40, seal: { x: VW - 28, y: 22, r: 12 }, hit: { x: VW - 46, y: 4, w: 42, h: 44 }, textY: PM.y + PM.h - 26 };
MAIL.btns = { claim: { x: PM.x + 18, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'OPEN (Enter)' }, all: { x: PM.x + PM.w - 128, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'CLAIM ALL (C)' } };
const MAIL_WELCOME = { key: 'welcome', from: 'The Guild of Hearthvale', title: 'Welcome, Hunter!', text: 'Welcome to Hearthvale. Here is a little something to start your journey: some gold, summon coins, bread for the road and a card. Rest well, and good hunting.',
  gifts: { gold: 1000, coins: 10, items: { bread: 3 }, cards: [{ tier: 2 }] } };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mailDate = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${d.getDate()}`; };
const mailHasGifts = M => { const g = M.gifts || {}; return !!(g.gold || g.coins || g.souls || Object.keys(g.items || {}).length || (g.cards || []).length || (g.gear || []).length); };
const mailWaiting = M => !M.read || (mailHasGifts(M) && !M.claimed);
function mailBox(game) {
  const pr = game.profile; if (!pr) return [];
  if (!Array.isArray(pr.mail)) pr.mail = [];
  if (!(pr.mailKeys || {}).welcome) sendMail(game, MAIL_WELCOME, true);
  if (pr.mailDay !== dayNo() && typeof mailCalendar === 'function') mailCalendar(game);
  return pr.mail;
}
const mailCount = game => game.profile ? mailBox(game).filter(mailWaiting).length : 0;
function sendMail(game, spec, quiet) {
  const pr = game.profile; if (!pr) return null;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : []; pr.mailKeys = pr.mailKeys || {};
  if (spec.key) { if (pr.mailKeys[spec.key]) return null; pr.mailKeys[spec.key] = 1; }
  const M = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: spec.title || 'A letter', from: spec.from || '', text: spec.text || '', at: Date.now(), gifts: spec.gifts || {}, read: false, claimed: false };
  pr.mail.unshift(M);
  // the oldest finished letter goes first; a letter still holding gifts is never deleted (2026-11-27: a full box used to drop the
  // oldest unclaimed letter, and a keyed one, season rewards or holiday gifts, was then lost for good): the box may grow past MAIL.max
  while (pr.mail.length > MAIL.max) { const i = pr.mail.map(mailWaiting).lastIndexOf(false); if (i < 0) break; pr.mail.splice(i, 1); }
  if (!quiet) game.toast(`New mail: ${M.title}`, '#ffe9a8');
  game.save(); return M;
}
function mailGiftLine(M) {
  const g = M.gifts || {}, out = [];
  if (g.gold) out.push(`${g.gold} G`); if (g.coins) out.push(`${g.coins} coins`); if (g.souls) out.push(`${g.souls} Souls`);
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) out.push(`${n} ${ITEMS[id].name}`);
  for (const c of g.cards || []) out.push(c.hl ? (typeof HS_NAMES === 'object' && HS_NAMES[c.hl] ? HS_NAMES[c.hl] : 'a level card') : `${RANKS[c.tier] || ''} card`);
  for (const G of g.gear || []) out.push(G.name || 'gear');
  return out.join(' · ');
}
function mailClaim(game, M, quiet) {
  if (!M || M.claimed || !mailHasGifts(M)) return false;
  const pr = game.profile, g = M.gifts;
  if (g.gold) pr.gold = (pr.gold || 0) + g.gold;
  if (g.coins) pr.coins = (pr.coins || 0) + g.coins;
  if (g.souls) pr.souls = (pr.souls || 0) + g.souls;
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) addItem(pr, id, n);
  for (const c of g.cards || []) {
    if (c.hl) { if (typeof makeHollowCard === 'function' && !hsOwned(pr, c.hl)) game.pickup({ kind: 'card', item: makeHollowCard(c.hl), force: true }); continue; }   // (a level card, hollowsoul.js: one per player)
    game.pickup({ kind: 'card', item: c.sp ? makeCard(c.sp, c.tier || 0) : rwCard(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id]), c.tier || 0) });
  }
  for (const G of g.gear || []) game.pickup({ kind: 'gear', item: G });
  M.claimed = M.read = true;
  if (!quiet) game.toast(`Claimed: ${mailGiftLine(M)}`, '#ffd27a');
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  game.save(); return true;
}
// the card back's ringed Z, cut out round (as the shrines do it: safepoints.js SHRINE_SEAL); lit glows softly in gold
function mailSeal(x, y, r, lit, now) {
  const im = img(CARD_BACK); if (!im || !im.complete || !im.naturalWidth) return;
  const W0 = im.naturalWidth, H0 = im.naturalHeight, sr = W0 * SHRINE_SEAL.k, sx = W0 * 0.5 - sr, sy = H0 * SHRINE_SEAL.cy - sr;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if (lit) { ctx.shadowColor = 'rgba(255,214,120,0.85)'; ctx.shadowBlur = (4 + 1.5 * Math.sin(now / 600)) * RES; ctx.fillStyle = 'rgba(255,214,120,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  if (!lit) ctx.filter = 'grayscale(0.6) brightness(0.75)';
  ctx.drawImage(im, sx, sy, sr * 2, sr * 2, x - r, y - r, r * 2, r * 2); ctx.restore();
  ctx.strokeStyle = lit ? 'rgba(255,236,190,0.9)' : 'rgba(170,160,140,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r - 0.4, 0, Math.PI * 2); ctx.stroke();
}
// ---- on the Hub: the floating seal, its count, and M / a click or tap to open
function drawHubMail(game, now) {
  const S = MAIL.seal, n = mailCount(game), bob = Math.sin(now / 700) * 1.5, y = S.y + bob;
  const hov = mouse.x >= MAIL.hit.x && mouse.x < MAIL.hit.x + MAIL.hit.w && mouse.y >= MAIL.hit.y && mouse.y < MAIL.hit.y + MAIL.hit.h;
  mailSeal(S.x, y, S.r + (hov ? 1 : 0), n > 0, now);
  if (n > 0) {   // the count: a small gold-ringed pill at the seal's top right
    const s = String(Math.min(99, n)), w = Math.max(11, textW(s, 7) + 6), bx = S.x + S.r - 4, by = y - S.r - 1;
    ctx.fillStyle = '#b8323a'; rrect(ctx, bx, by, w, 11, 5.5); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, 10.2, 5); ctx.stroke();
    text(s, bx + w / 2, by + 5.8, '#ffffff', 7);
  }
  hubTag('MAIL (M)', S.x, S.y + S.r + 8.8, n > 0 ? '#ffe9a8' : '#ffffff', 54);
}
// the name under a hub icon (NEWS, RANKING, MAIL) on its dark pill. A long translation is squeezed into its own room, so the three never touch
// (2026-12-30: CLASSEMENT ran into COURRIER).
function hubTag(str, x, y, col, room) {
  const lw = textW(str, 7.5) + 8, k = Math.min(1, room / lw); ctx.save(); ctx.translate(x, y); if (k < 1) ctx.scale(k, 1);
  ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, -lw / 2, -5.8, lw, 11, 4); ctx.fill(); text(str, 0, 0, col, 7.5); ctx.restore();
}
{
  const dh = drawHub;
  drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubMail(game, now); };
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (game.profile && (hit('KeyM') || clicked(MAIL.hit.x, MAIL.hit.y, MAIL.hit.w, MAIL.hit.h))) { game.openMenu(mailMenu()); return; }
    uh(game, m, dt);
  };
}
// ---- the mail screen (the shared panel look: home.js panelMenu)
function mailMenu() { return { type: 'mail', cur: 0, scroll: 0 }; }
function mailRows(game) {
  return mailBox(game).map(M => { const gifts = mailHasGifts(M), done = gifts ? M.claimed : M.read, gl = mailGiftLine(M);
    return { M, draw: (x, y) => mailSeal(x, y, 8, !done, performance.now()), name: M.title, sub: mailWrap(`${mailDate(M.at)}${gl ? ` · ${gl}` : ''}`, 6, PM.w - 130, 1)[0],
      right: gifts ? (M.claimed ? '✔ CLAIMED' : 'CLAIM') : M.read ? '✔ READ' : 'NEW', rightCol: done ? '#9a917c' : '#ffd23f', col: done ? '#bcae94' : '#f4ecd8', dim: done }; });
}
function updateMail(game, m) {
  if (m.open) { updateLetter(game, m); return; }
  const rows = mailRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (r && !r.M.read) { r.M.read = true; game.save(); }   // looking at a letter reads it
  if (hit('KeyC') || btnHit(MAIL.btns.all)) {
    const got = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed);
    if (!got.length) { game.toast('Nothing left to claim', '#c9c1a8'); return; }
    m.open = letterOpen(game, got, true); return;
  }
  if ((nav.ok || btnHit(MAIL.btns.claim)) && r) m.open = letterOpen(game, [r.M]);
}
// the chosen letter's words, wrapped to two lines under the list
function mailWrap(str, size, maxW, rows) {
  const out = [''];
  for (const wd of String(str).split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + wd : wd; if (textW(t, size) <= maxW) out[out.length - 1] = t; else out.push(wd); }
  if (out.length > rows) { out.length = rows; out[rows - 1] = out[rows - 1].replace(/\s*\S*$/, '') + '…'; }
  return out;
}
function drawMail(game, m, now) {
  const rows = mailRows(game), r = rows[m.cur], left = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed).length;
  const B = MAIL.btns, canClaim = r && mailHasGifts(r.M) && !r.M.claimed;
  panelMenu(m, { title: 'MAILBOX', rows, gold: game.profile.gold || 0, empty: 'No letters yet.',
    buttons: [{ ...B.claim, col: r ? '#ffe9a8' : '#8a8270' }, { ...B.all, col: left ? '#ffe9a8' : '#8a8270' }],
    keys: '↑↓ choose · Enter open the letter · C claim all · Esc close' }, now);
  // (a long list shows a page count at the bottom right, so the words then keep clear of it in three narrower lines)
  const paged = rows.length > PM.rows, wrapW = paged ? PM.w - 130 : PM.w - 44, gap = (paged ? 8.5 : 10) + bigG() * 1.4;
  if (r) mailWrap(r.M.text || '', 7, wrapW, paged && bigG() < 0.5 ? 3 : 2).forEach((ln, i) => text(ln, VW / 2, MAIL.textY - (paged ? 1 : 0) + i * gap, '#e8e2cf', 7));
  text(left ? `${left} to claim` : 'All claimed', VW / 2, B.claim.y + B.claim.h / 2 + 0.4, left ? '#ffd23f' : '#9a917c', 7);
  if (m.open) drawLetter(game, m, now);
}
// ---- the season's leftovers (season.js seasonTick): every tier reached but not claimed, in one letter
function seasonMail(game) {
  const pr = game.profile, S = seasonState(pr), top = seasonTier(S), from = S.got; if (top <= from) return 0;
  const g = { gold: 0, coins: 0, items: {}, cards: [] };
  for (let t = from + 1; t <= top; t++) {
    const R = seasonReward(pr, t);
    if (R.coins) g.coins += R.coins; if (R.gold) g.gold += R.gold;
    if (R.item) g.items[R.item] = (g.items[R.item] || 0) + 1;
    if (R.egg) giveDrakeEgg(game);   // (the drake egg hatches a pet: it comes straight away, as before)
    if (R.card != null) g.cards.push({ tier: R.card });
  }
  S.got = top;
  sendMail(game, { from: 'The Hunters\' Guild', title: `Season ${S.no} rewards`, text: `Season ${S.no} has ended. These are the season rewards you reached but had not claimed yet. Well done, hunter.`, gifts: g });
  return top - from;
}
// ---- letters that come on their own (2026-11-26): one a day from someone in town, a welcome-back letter after days away,
// and holiday letters. pr.mailDay = the last real day (daily.js dayNo) the calendar was checked; holiday keys are hol-<id>-<year>.
// The daily letter is small on purpose (the attendance board, daily.js, is the real daily gift); Sunday's carries 5 summon coins.
const MAIL_FOLK = [
  { from: 'Farmer Tilda', text: 'The wheat came in early this year. I baked too much, so here is a loaf for you. Eat it warm.', item: 'bread', n: 2 },
  { from: 'Little Pip', text: 'I found this by the windmill and I think it is yours. If it is not yours, it is yours now!', item: 'berry', n: 4 },
  { from: 'Washer Bree', text: 'Your cloak came back from the Fields smelling of moss again. I washed it. You owe me nothing, but take these eggs.', item: 'egg', n: 3 },
  { from: 'Old Corvin', text: 'Caught one too many today. A hunter should eat well. Grill it slow, with a little salt.', item: 'fish', n: 2 },
  { from: 'Lamplighter Ves', text: 'Every lamp on your road was lit tonight. Walk safe. Here is something warm for the cold part of the night.', item: 'warmmilk', n: 1 },
  { from: 'Sable the Bard', text: 'I wrote a verse about you. It is not finished, because you are not finished. Here is a tart for the road.', item: 'tart', n: 1 },
  { from: 'Herbalist Oona', text: 'The spirit trees were humming your name this morning. I took it as a sign to send you supper.', item: 'stew', n: 1 },
  { from: 'Grandfather Rook', text: 'A good card player never plays hungry. Sit down at the Lantern Table some evening, and bring this.', item: 'cheesetoast', n: 1 },
  { from: 'Foundrywoman Hale', text: 'The engines are humming nicely tonight. I had a little extra coin from the week, so it is yours.', gold: 300 },
  { from: 'Auntie Ragna', text: 'Eat. You look like the wind has had you for a week. There is more where this came from.', item: 'pumpsoup', n: 1 },
  { from: 'Tam Two-Mittens', text: 'I still have not found my mitten. I did find these seeds. Plant them somewhere nice.', item: 'seed_pumpkin', n: 3 },
  { from: 'Young Bram', text: 'I held the hammer today and did not flinch once! I made you a skewer to celebrate. Well, the Master made it.', item: 'skewer', n: 2 },
];
const MAIL_AWAY = { days: 3, coinsPerDay: 3, coinsMax: 15, goldPerDay: 300, goldMax: 2000 };
// holidays: a window of days around each, so a player who misses the day itself still gets the letter (m: month 1-12)
const MAIL_HOLIDAYS = [
  { id: 'halloween', from: [10, 25], to: [11, 1], title: 'A Hollow-Night letter', text: 'The lanterns are carved and the Unseen keep their distance tonight. The town left you pumpkin treats and a little luck for the dark.',
    gifts: { coins: 10, items: { pie: 2, pumpsoup: 2, seed_pumpkin: 5 }, cards: [{ tier: 3 }] } },
  { id: 'christmas', from: [12, 18], to: [12, 31], title: 'A Winter Hearth letter', text: 'Snow on the roofs and every hearth lit. The whole town wishes you a warm winter. Come home and rest a while, hunter.',
    gifts: { gold: 3000, coins: 20, items: { warmmilk: 3, cheesetoast: 2, carrotcake: 2 }, cards: [{ tier: 4 }] } },
  { id: 'newyear', from: [1, 1], to: [1, 7], title: 'A New Year letter', text: 'A new year, and a new road. May it be kind to you. Here is a little something to begin it with.',
    gifts: { gold: 2000, coins: 15, items: { seed_moonflower: 1 } } },
];
function mailHoliday(t) {
  const d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  return MAIL_HOLIDAYS.find(H => md >= H.from[0] * 100 + H.from[1] && md <= H.to[0] * 100 + H.to[1]);
}
function mailCalendar(game, t = Date.now()) {
  const pr = game.profile, day = dayNo(t); if (!pr || pr.mailDay === day) return;
  pr.mailDay = day;
  const H = mailHoliday(t);
  if (H) sendMail(game, { key: `hol-${H.id}-${new Date(t).getFullYear()}`, from: 'Everyone in Hearthvale', title: H.title, text: H.text, gifts: H.gifts });
  const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
  const g = { gold: F.gold || 0, items: F.item ? { [F.item]: F.n || 1 } : {} }; if (sunday) g.coins = 5;
  sendMail(game, { from: F.from, title: `${sunday ? 'Sunday letter' : 'A letter'} from ${F.from}`, text: F.text + (sunday ? ' (It is Sunday, so the town put in a few summon coins too.)' : ''), gifts: g });
}
// after days away (sessionrecap.js welcomeTick marks the return): a letter with gifts that grow with the days, up to a cap
// I9 (2026-11-27): the WELCOME BACK card already greets you (it alone says your next goal and rested EXP), so this letter is
// the town's parcel: no second "Welcome back!" and no "New mail" toast; the card gets one line pointing to the mail instead.
function mailWelcomeBack(game, away) {
  const days = Math.floor(away / 864e5); if (days < MAIL_AWAY.days) return null;
  return sendMail(game, { from: 'Everyone in Hearthvale', title: 'A few things saved for you', text: `${days} days is a long while. The town kept a few things aside for you while you were gone. Take your time getting back into it.`,
    gifts: { coins: Math.min(MAIL_AWAY.coinsMax, days * MAIL_AWAY.coinsPerDay), gold: Math.min(MAIL_AWAY.goldMax, days * MAIL_AWAY.goldPerDay), items: { bread: 2 } } }, true);
}
{
  const wt = welcomeTick;
  welcomeTick = game => {
    const pr = game.profile, fresh = pr && game.welcomeRead !== pr, last = pr && pr.lastPlayed;
    wt(game);
    if (fresh && game.welcomeRead === pr && last && (pr.lv || 1) >= 2) {
      const M = mailWelcomeBack(game, Date.now() - last), C = game.goalCard;
      // I9: the one welcome (the card) points to the parcel; if the card is not up, a quiet toast says it instead
      const line = 'Gifts from the town wait in your mailbox at home';
      if (M && C && C.welcome && Array.isArray(C.lines)) C.lines.push(line);
      else if (M) game.toast(line, '#ffe9a8');
    }
  };
}
// ---- opening a letter (2026-11-26): so a gift feels like a gift. The letter opens on its own card, "Dear <your name>," and
// signed by who sent it; the gifts come out one by one, each with a soft music-box note (cues.js cueNote, CHIMES setting);
// THANK YOU takes them, a few gold motes drift up and the sender answers in a line. CLAIM ALL opens one card for every
// waiting letter, signed by all of them, with THANK EVERYONE. Esc puts the letter back without taking anything.
const LETTER = { x: VW / 2 - 155, y: 46, w: 310, h: 268, step: 300, notes: [523, 587, 659, 784, 880] };
LETTER.btn = { x: VW / 2 - 78, y: LETTER.y + LETTER.h - 34, w: 156, h: 20 };
const LETTER_REPLIES = ['Oh, you are welcome, dear. Come by some time.', 'It was nothing! Eat well, hunter.', 'That is what neighbours are for.',
  'Glad it found you. Stay safe out there.', 'Your thanks made my whole day.', 'Bah, no need. ...But I am glad you liked it.'];
const mailFrom = M => M.from || ((/ from (.+)$/.exec(M.title) || [])[1]) || 'Your friends in Hearthvale';
function letterGifts(list) {
  const g = { gold: 0, coins: 0, souls: 0, items: {}, cards: [], gear: [] };
  for (const M of list) {
    const x = M.gifts || {}; g.gold += x.gold || 0; g.coins += x.coins || 0; g.souls += x.souls || 0;
    for (const [id, n] of Object.entries(x.items || {})) g.items[id] = (g.items[id] || 0) + n;
    g.cards.push(...(x.cards || [])); g.gear.push(...(x.gear || []));
  }
  const out = [];
  if (g.gold) out.push({ k: 'gold', n: g.gold });
  if (g.coins) out.push({ k: 'coins', n: g.coins });
  if (g.souls) out.push({ k: 'souls', n: g.souls });
  for (const [id, n] of Object.entries(g.items)) if (ITEMS[id]) out.push({ k: 'item', id, n });
  for (const c of g.cards) out.push({ k: 'card', c });
  for (const G of g.gear) out.push({ k: 'gear', G });
  return { list: out, line: mailGiftLine({ gifts: g }) };
}
function letterOpen(game, list, all) {
  list.forEach(M => { M.read = true; }); game.save();
  const G = letterGifts(list.filter(M => mailHasGifts(M) && !M.claimed)), got = !G.list.length && list.some(M => mailHasGifts(M) && M.claimed);
  return { list, all: !!all, gifts: got ? letterGifts(list) : G, at: performance.now(), done: !G.list.length, got, thanked: null, chimed: 0, motes: [] };
}
const letterShown = (L, now) => L.done ? L.gifts.list.length : Math.min(L.gifts.list.length, 1 + Math.floor((now - L.at) / LETTER.step));
function letterNote(f, peak = 0.04) {
  if ((typeof SET !== 'undefined' && SET.chimes === false) || typeof cueNote !== 'function' || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) cueNote(A, f, A.ac.currentTime + 0.01, peak);
}
function updateLetter(game, m) {
  const L = m.open, now = performance.now(), n = L.gifts.list.length, k = navInput();
  const onBtn = btnHit(LETTER.btn), tap = onBtn || clicked(LETTER.x, LETTER.y, LETTER.w, LETTER.h);
  if (k.back) { m.open = null; return; }
  // (while the gifts come out, a press shows the rest at once)
  if (!L.done && letterShown(L, now) < n) { if (k.ok || tap) L.at = now - LETTER.step * n; return; }
  if (!(k.ok || onBtn)) return;
  if (L.done || L.thanked) { m.open = null; return; }
  L.list.filter(M => mailHasGifts(M) && !M.claimed).forEach(M => mailClaim(game, M, true));
  L.thanked = { at: now, reply: L.all ? 'Your thanks go out to everyone. The whole town smiles back.' : pick(LETTER_REPLIES) };
  [659, 784, 880].forEach((f, i) => setTimeout(() => letterNote(f, 0.045), i * 180));
  for (let i = 0; i < n; i++) {
    const c = letterCell(L, i);
    for (let j = 0; j < 4; j++) L.motes.push({ x: c.x + (Math.random() - 0.5) * 14, y: c.y - 2, v: 10 + Math.random() * 10, d: Math.random() * 300 });
  }}
// where gift i sits: up to 8 a row, centred
function letterCell(L, i) {
  const n = L.gifts.list.length, per = 8, row = Math.floor(i / per), inRow = Math.min(per, n - row * per), cw = 32;
  return { x: VW / 2 - (inRow - 1) * cw / 2 + (i % per) * cw, y: (L.gy || LETTER.y + 168) + row * 30 };
}
function letterHeart(x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); ctx.fill();
}
function drawLetterGift(G, x, y) {
  if (G.k === 'gold') iconCentered('items', homeIcon(21), x, y, 16);
  else if (G.k === 'coins') coinIcon(x, y, 15);
  else if (G.k === 'souls') mailSoulIcon(x, y, 6);
  else if (G.k === 'item') iconCentered('items', itemIcon(G.id), x, y, 16);
  else { const im = img(CARD_BACK); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x - 6.5, y - 9, 13, 18); }
  const lab = G.k === 'gold' ? `${G.n} G` : G.k === 'souls' ? `${G.n}` : G.k === 'card' ? (G.c.hl ? 'Level' : (RANKS[G.c.tier || 0] || '')) : G.k === 'gear' ? 'Gear' : `×${G.n}`;
  text(lab, x, y + 13, G.k === 'souls' ? '#6affc0' : G.k === 'gold' || G.k === 'coins' ? '#ffd23f' : '#f4ecd8', 7);
}
function drawLetter(game, m, now) {
  const L = m.open, X = LETTER, pr = game.profile, M0 = L.list[0];
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !L.done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(L.all ? 'Your letters' : M0.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = L.all ? `Letters from ${[...new Set(L.list.map(mailFrom))].join(', ')} are waiting for you, each with a little something inside.` : (M0.text || '');
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  if (!L.all) { text(`— ${mailFrom(M0)}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right'); y += 6; }
  // the gifts, coming out one by one (just under the words; L.gy is where their row sits, letterCell)
  const n = L.gifts.list.length, shown = letterShown(L, now), rowsN = Math.ceil(n / 8);
  L.gy = y + 34;
  if (n) {
    text(L.got ? 'Received with thanks' : L.all ? 'Inside the letters' : 'Inside the letter', VW / 2, y + 14, '#bcae94', 7);
    if (shown >= n) mailWrap(L.gifts.line, 7, X.w - 40, 2).forEach((ln, i) => text(ln, VW / 2, L.gy + rowsN * 30 - 2 + i * 10, '#cfc4a8', 7));
    while (!L.done && L.chimed < shown) { letterNote(X.notes[Math.min(L.chimed, X.notes.length - 1)], 0.035); L.chimed++; }
    for (let i = 0; i < shown; i++) {
      const c = letterCell(L, i), age = L.done ? 1 : Math.min(1, (now - L.at - i * X.step) / 240), s = 0.7 + 0.3 * age;
      ctx.save(); ctx.globalAlpha = (L.got ? 0.6 : 1) * Math.max(0.2, age);
      ctx.translate(c.x, c.y); ctx.scale(s, s); ctx.translate(-c.x, -c.y); drawLetterGift(L.gifts.list[i], c.x, c.y - 2 * (1 - age)); ctx.restore();
    }
  } else text('No gifts in this one, only kind words.', VW / 2, y + 16, '#bcae94', 7);
  // the thank-you: gold motes drift up, and the sender answers
  if (L.thanked) {
    const t = now - L.thanked.at;
    for (const p of L.motes) {
      const a = (t - p.d) / 1100; if (a <= 0 || a >= 1) continue;
      ctx.fillStyle = `rgba(255,226,150,${(1 - a) * 0.85})`; ctx.beginPath(); ctx.arc(p.x, p.y - a * p.v * 1.6, 1.1 + (1 - a) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    const a = Math.min(1, t / 400), ry = X.y + X.h - 50;
    const rl = mailWrap(L.all ? L.thanked.reply : `${mailFrom(M0)}: "${L.thanked.reply}"`, 7, X.w - 50, 1)[0], rw = textW(rl, 7);
    ctx.save(); ctx.globalAlpha = a;
    letterHeart(VW / 2 - rw / 2 - 2, ry - 0.5, 3.4 * (0.8 + 0.2 * a), '#ff9db4');
    text(rl, VW / 2 + 5, ry, '#ffe9a8', 7);
    ctx.restore();
  }
  const B = X.btn, ready = L.done || shown >= n, thank = ready && !L.thanked && !L.done;
  const label = L.done || L.thanked ? 'CLOSE (Enter)' : !ready ? '...' : L.all ? 'THANK EVERYONE (Enter)' : 'THANK YOU (Enter)';
  const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
  ctx.strokeStyle = thank ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
  if (thank) letterHeart(VW / 2 - textW(label, 7) / 2 - 4, B.y + B.h / 2, 3, '#ff9db4');
  text(label, VW / 2 + (thank ? 5 : 0), B.y + B.h / 2 + 0.4, '#ffe9a8', 7);
  text(L.done || L.thanked ? 'Esc: close' : 'Esc: put it back for later', VW / 2, X.y + X.h - 7, '#9a917c', 7);
}
// a Soul, as the summon machine's counter shows them: a small green flame-drop with a soft glow
function mailSoulIcon(x, y, r) {
  ctx.save(); ctx.shadowColor = '#3affb0'; ctx.shadowBlur = 5 * RES;
  const g = ctx.createRadialGradient(x, y + r * 0.3, 0, x, y + r * 0.3, r * 1.2); g.addColorStop(0, '#eafff4'); g.addColorStop(0.45, '#6affc0'); g.addColorStop(1, '#1a8a5a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r * 1.3);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 0.2, x + r, y + r * 0.4, x, y + r); ctx.bezierCurveTo(x - r, y + r * 0.4, x - r * 0.9, y - r * 0.2, x, y - r * 1.3); ctx.fill();
  ctx.restore();
}

// CLICK OUTSIDE TO CLOSE (2026-11-27, the user: "clicking outside the frame closes the mail menu", then BUILD IT): a click
// outside the Mailbox's frame closes it, as Esc does; with a letter open, a click outside the letter does what Esc does there
// (before thanking it is put back with its gifts still in it, so nothing is claimed by accident)
{
  const base = updateMail;
  updateMail = (game, m) => {
    if (mouse.click) { const F = m.open ? LETTER : PM; if (!clicked(F.x, F.y, F.w, F.h)) { mouse.click = false; pressed.add('Escape'); } }
    return base(game, m);
  };
}
