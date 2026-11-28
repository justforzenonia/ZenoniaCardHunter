'use strict';
// SEE YOU TOMORROW (item 9 of the onboarding batch, 2026-11-28; BUILD IT): when a new hero (its first 7 days, by the First Steps
// record firstgoals.js keeps) ends a session, a short warm card says what tomorrow brings: tomorrow's letter from town (mail.js
// MAIL_FOLK, the same pick mailCalendar will make), its gift, the attendance board's next gift once SEASON & DAILY is open, and
// a new Today's three (daytoday.js). One card a day, and any key, click or tap closes it.
// Where: SAVE & EXIT (pause menu or hub) and SLEEP FOR THE NIGHT (both go through game.backToTitle): the card shows over the
// title. RETURN TO MAIN MENU from the pause menu: over the hub. Saved: pr.cbkDay (the day the card was last shown).
const CBK = { days: 7, box: { x: 140, y: 92, w: 360, h: 176 }, btn: { x: 260, y: 228, w: 120, h: 24 }, autoMs: 25000, inPause: false };
const cbkToday = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
// a new-ish hero who has not had today's card yet (veterans have no First Steps start time, so never)
function cbkDue(game, pr) {
  if (!pr || (game && game.net)) return false;
  const S = typeof fgoalRec === 'function' ? fgoalRec(pr) : pr.fgoals;
  if (!S || !S.at || Date.now() - S.at > CBK.days * 864e5) return false;
  return pr.cbkDay !== cbkToday();
}
const cbkItemName = id => (typeof ITEMS === 'object' && ITEMS[id] && ITEMS[id].name) || id;
// what tomorrow brings, in three or four short lines
function cbkLines(pr, game) {
  const t = Date.now() + 864e5, day = cbkToday() + 1, out = [];
  try {
    if (typeof MAIL_FOLK !== 'undefined' && MAIL_FOLK.length) {
      const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
      const gift = F.gold ? `${F.gold} G` : F.item ? `${F.n || 1} ${cbkItemName(F.item)}` : '';
      out.push([`✉ A letter from ${F.from}${gift ? `, with ${gift}` : ''}${sunday ? ' and 5 summon coins' : ''}`, '#fff4d8']);
    }
    if (typeof mailHoliday === 'function') { const H = mailHoliday(t); if (H && !(pr.mailKeys || {})[`hol-${H.id}-${new Date(t).getFullYear()}`]) out.push([`✦ ${H.title}, from everyone in Hearthvale`, '#ffd0e8']); }
  } catch (e) {}
  try {
    if (typeof unlocked === 'function' && unlocked(pr, 'season') && typeof loginGift === 'function') {
      const L = pr.login || {}, d = ((L.streak || 0) % (typeof LOGIN_DAYS === 'number' ? LOGIN_DAYS : 28)) + 1, G = loginGift(pr, d);
      out.push([`☀ Your daily gift, day ${d}: +${G.coins} summon coins · +${G.gold} G${G.card ? ' · a card' : ''}`, '#ffd27a']);
    }
  } catch (e) {}
  try {
    let n = 3;
    if (typeof TDY_LIST !== 'undefined' && typeof tdySafe === 'function') n = Math.min(3, TDY_LIST.filter(d => tdySafe(d.av, pr, game)).length);
    if (n > 0) out.push([`✿ ${n === 3 ? 'Three' : n === 2 ? 'Two' : 'One'} new ${n === 1 ? 'daily' : 'dailies'} on Today's three`, '#b8ff8a']);
  } catch (e) {}
  return out;
}
function cbkMenu(back, pr, game) {
  return { type: 'cbkcard', back: back || null, t: 0, name: (pr.look && pr.look.name) || 'Hunter', lines: cbkLines(pr, game) };
}
// ---------------------------------------------------------------- the ways out
// SAVE & EXIT and SLEEP FOR THE NIGHT: the day is marked (and saved) before the hero leaves, then the card goes over the title
{
  const bt = game.backToTitle;
  game.backToTitle = function (...a) {
    const pr = this.profile, due = !!pr && this.scene !== 'title' && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); this.save(); } catch (e) { card = null; } }
    const out = bt.apply(this, a);
    if (card && card.lines.length && this.scene === 'title' && this.menu && this.menu.type === 'title') { card.back = this.menu; this.menu = card; }
    return out;
  };
}
// RETURN TO MAIN MENU from the pause menu (other ways to the hub, like H in town, are not the end of a session)
{
  const up = updatePause;
  updatePause = (game, m, dt) => { CBK.inPause = true; try { return up(game, m, dt); } finally { CBK.inPause = false; } };
  const gh = game.goHub;
  game.goHub = function (...a) {
    const pr = this.profile, due = CBK.inPause && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); } catch (e) { card = null; } }   // (goHub saves right after: the day goes with it)
    const out = gh.apply(this, a);
    if (card && card.lines.length && this.scene === 'hub') { card.back = this.menu && this.menu.type === 'hub' ? this.menu : null; card.hub = true; this.menu = card; }
    return out;
  };
}
// ---------------------------------------------------------------- the card
function cbkClose(game, m) { game.menu = m.back || null; if (!game.menu && game.scene === 'hub' && typeof hubMenu === 'function') game.menu = hubMenu(); }
function updateCbkCard(game, m, dt) {
  m.t += dt; if (m.t < 350) return;
  const k = navInput();
  if (k.ok || k.back || hit('Space') || mouse.click || m.t > CBK.autoMs) { mouse.click = false; cbkClose(game, m); }
}
function drawCbkCard(game, m, now) {
  try { if (m.back && typeof MAIN_MENU_DRAW === 'object' && MAIN_MENU_DRAW[m.back.type]) MAIN_MENU_DRAW[m.back.type](game, m.back, now); } catch (e) {}
  const B = CBK.box, k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle(m.hub ? 'TOMORROW IN HEARTHVALE' : 'SEE YOU TOMORROW', VW / 2, B.y + 24, 13, now);
  text(m.hub ? `Come back tomorrow, ${m.name}. Waiting for you:` : `Rest well, ${m.name}. Tomorrow in Hearthvale:`, VW / 2, B.y + 42, '#e8d8b8', 7.5);
  m.lines.slice(0, 4).forEach(([s, c], i) => {
    let str = s; while (str.length > 8 && textW(str, 7.5) > B.w - 40) str = str.slice(0, -2) + '…';
    text(str, VW / 2, B.y + 60 + i * 15, c, 7.5);
  });
  for (let i = 0; i < 5; i++) {   // a few soft twinkles round the title
    const a = 0.35 + 0.35 * Math.sin(now / 400 + i * 1.9), sx = B.x + 40 + i * ((B.w - 80) / 4), sy = B.y + 16 + (i % 2) * 6;
    ctx.fillStyle = `rgba(255,236,170,${a})`; ctx.fillRect(sx - 0.6, sy - 2, 1.2, 4); ctx.fillRect(sx - 2, sy - 0.6, 4, 1.2);
  }
  popupButton({ ...CBK.btn, label: m.hub ? 'OK' : 'GOOD NIGHT', primary: true, col: '#ffe08a' }, now);
  text('Enter, Esc, click or tap: continue', VW / 2, B.y + B.h + 10, '#e8e2cf', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.cbkcard = (g, m2, d) => updateCbkCard(g, m2, d);
MAIN_MENU_DRAW.cbkcard = (g, m2, t) => drawCbkCard(g, m2, t);
