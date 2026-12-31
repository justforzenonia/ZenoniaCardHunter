'use strict';
// THE SOUL ALTAR (2026-11-26, level cards as end-game content, step 1; the user: "Yes, step 1"). A row on the Raid Herald's
// board opens it: every level card side by side, the ones you hold in their own frame, the others as a dark outline with how
// to get them and how close you are. ← → (or a click) picks a card; its full how-to is the line under the cards.
// Nothing here changes how a card is earned: it only shows the path (the later steps add fragments and the rest).
const SALT = { col: '#c9a8ff', month: 30 * 86400000, frag: { need: 30, cost: 15, col: '#b89cff' },
  order: ['dark', 'holy', 'thanks', 'twilight', 'star', 'moon'],
  short: { dark: 'Fallen', holy: 'Holy', thanks: 'Thank You!', twilight: 'Twilight', star: 'Star', moon: 'Moonwatch' } };
// (not drawn since 2026-12-30: no room; heart.js and puzzle.js still add to it) the short line under a small card (the full line is under the how-to, for the chosen card)
function saltShort(t, p, pr) {
  if (/yours|mailbox/.test(p.line)) return /yours/.test(p.line) ? 'yours' : 'in the mail';
  if (t === 'dark') return p.ready ? 'forge!' : p.open ? `${pr.hfrag || 0}/${SALT.frag.need}` : 'secret';
  if (t === 'holy') return p.line.replace('arrives in ', '');
  if (t === 'thanks') return (pr.story && pr.story.done) ? 'on its way' : 'story end';
  if (t === 'twilight') return p.line.replace(' steps', '');
  if (t === 'star') return lvPeak(pr) >= MAX_LV ? `Asc ${Math.min(10, (pr.asc && pr.asc.lv) || 0)}/10` : 'Lv ' + MAX_LV + '+';
  if (t === 'moon') return `${Math.min(8, pr.wrWeeks || 0)}/8 wks`;
  return p.line;
}
// the four paths: steps [done, label], a progress line, and a hint for a card whose path is still hidden
function soulAltarPaths(pr) {
  const own = t => typeof hsOwned === 'function' && hsOwned(pr, t), sec = pr.raidSecret || {}, clears = id => ((raidState(pr)[id] || {}).clears || 0);
  const out = {};
  { const open = !!sec.sage, n = clears('sage'), fr = pr.hfrag || 0, need = SALT.frag.need, ready = !own('dark') && fr >= need;
    out.dark = { open, how: `Velmoth, the Hollow Sage, sometimes leaves her behind; every clear without her leaves a Hollow Fragment, and ${need} forge her here`,
      hint: 'A secret raid holds her: own the Demon Lord’s card to find it',
      steps: [[open, 'Find the Hollow Sage'], [fr >= need || own('dark'), `Gather ${need} Hollow Fragments (${Math.min(fr, need)}/${need})`], [own('dark'), 'Forge her (or win her by luck)']],
      line: own('dark') ? 'yours' : open ? (ready ? 'ready to forge!' : `fragments ${fr} / ${need}`) : 'a name not yet on the board',
      f: own('dark') ? 1 : open ? Math.min(1, fr / need) : 0, ready }; }
  { const start = pr.hsStart, due = start ? saltHolyDue(start) : 0, total = start ? due - start : SALT.month, left = start ? Math.max(0, due - Date.now()) : total;
    const mailed = !!(pr.mailKeys || {}).holyGoddess, f = own('holy') || mailed ? 1 : 1 - left / total;
    out.holy = { open: true, how: 'By mail, one real month after your journey began: her card fills in as the days pass',
      steps: [[mailed || own('holy'), 'Her letter arrives'], [own('holy'), 'Take her from the mailbox']],
      line: own('holy') ? 'yours' : mailed ? 'waiting in your mailbox' : `arrives in ${saltLeft(left)}`, f, fill: !own('holy') }; }
  { const mailed = !!(pr.mailKeys || {})[typeof TY === 'object' && TY.key || 'thankyou'], end = !!(pr.story && pr.story.done);
    out.thanks = { open: true, how: 'Finish the story: once the Sun Sovereign falls, the Puddle Slime sends a letter of thanks',
      steps: [[end || mailed || own('thanks'), 'Fell the Sun Sovereign'], [mailed || own('thanks'), 'The letter arrives'], [own('thanks'), 'Take it from the mailbox']],
      line: own('thanks') ? 'yours' : mailed ? 'waiting in your mailbox' : end ? 'on its way' : 'after the story’s end', f: own('thanks') ? 1 : mailed ? 0.67 : end ? 0.33 : 0 }; }
  { const d = own('dark'), h = own('holy'), won = clears('goddess') > 0, n = (d ? 1 : 0) + (h ? 1 : 0) + (won ? 1 : 0);
    out.twilight = { open: d && h, how: 'Hold both goddesses, then beat the Twilight Goddess raid on this board',
      hint: 'Hold both goddess cards to call her',
      steps: [[d, 'Hold the Fallen Goddess'], [h, 'Hold the Holy Goddess'], [won, 'Beat the Twilight Goddess']],
      line: own('twilight') ? 'yours' : `${n} of 3 steps`, f: own('twilight') ? 1 : n / 3 }; }
  { const A = (pr.asc && pr.asc.lv) || 0, top = lvPeak(pr) >= MAX_LV, mailed = !!(pr.mailKeys || {}).starAscendant, o = own('star');
    out.star = { open: top || o, how: 'Climb to Ascension 10 (past the top level): a star comes down to you by letter',
      hint: `A path that starts past level ${MAX_LV}`,
      steps: [[top || o, `Reach level ${MAX_LV}`], [A >= 10 || mailed || o, `Ascension ${Math.min(A, 10)} / 10`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
      line: o ? 'yours' : mailed ? 'waiting in your mailbox' : top ? `Ascension ${A} / 10` : 'beyond the top level', f: o ? 1 : mailed ? 0.9 : top ? 0.1 + 0.8 * Math.min(1, A / 10) : 0 }; }
  { const n = pr.wrWeeks || 0, mailed = !!(pr.mailKeys || {}).moonWarden, o = own('moon');
    out.moon = { open: true, how: 'Clear the weekly raid challenge in 8 different weeks: the Warden writes to you',
      steps: [[n >= 8 || mailed || o, `Weeks cleared ${Math.min(n, 8)} / 8`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
      line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `weeks ${n} / 8`, f: o ? 1 : mailed ? 0.9 : 0.85 * Math.min(1, n / 8) }; }
  return out;
}
// the Holy Goddess's letter comes on the same day next month (hollowsoul.js hsHolyDue), and how long is left, in words
function saltHolyDue(start) { const d = new Date(start); d.setMonth(d.getMonth() + 1); return d.getTime(); }
function saltLeft(ms) {
  const h = Math.ceil(ms / 3600000), d = Math.ceil(ms / 86400000);
  return ms <= 0 ? 'a moment' : d >= 2 ? `${d} days` : h >= 2 ? `${h} hours` : `${Math.max(1, Math.ceil(ms / 60000))} min`;
}
// a card to draw: the one you hold, or a fresh one of that kind for the outline
function soulAltarCard(pr, t) {
  const all = [...(pr.cards || []), ...((pr.storage || {}).cards || [])], c = all.find(x => x && x.hl && hsTheme(x) === t);
  if (c) return { c, own: true };
  SALT.ghost = SALT.ghost || {}; return { c: SALT.ghost[t] || (SALT.ghost[t] = makeHollowCard(t)), own: false };
}
const soulAltarMenu = () => ({ type: 'soulaltar', cur: 0 });
// (2026-12-30: thirteen cards in one row left 25 px each and their names ran into each other: two rows now, each name with its own room)
const SALT_PER = () => Math.ceil(SALT.order.length / 2), SALT_PITCH = () => (PMB.w - 20) / SALT_PER();
const SALT_BOX = i => { const n = SALT.order.length, per = SALT_PER(), r = Math.floor(i / per), row = r ? n - per : per, p = SALT_PITCH(); return { x: VW / 2 + (i % per - (row - 1) / 2) * p - 17, y: PMB.y + 38 + r * 76, w: 34, h: 53 }; };
function updateSoulAltar(game, m) {
  const k = navInput();
  // I2 (batch 5): Esc goes back where the altar was opened from: the ∞ LEVEL tab (m.back), the shrine in town (m.shrine), or the Herald
  if (k.back) { game.closeMenu(); if (m.back) game.openMenu(m.back); else if (!m.shrine) game.openMenu(raidMenu()); return; }
  const N = SALT.order.length; if (k.l) m.cur = (m.cur + N - 1) % N; if (k.r) m.cur = (m.cur + 1) % N;
  if (k.u && m.cur >= SALT_PER()) m.cur -= SALT_PER(); else if (k.d && m.cur < SALT_PER()) m.cur = Math.min(N - 1, m.cur + SALT_PER());
  for (let i = 0; i < N; i++) { const B = SALT_BOX(i); if (clicked(B.x - 11, B.y - 2, B.w + 22, B.h + 21)) m.cur = i; }
  const pr = game.profile, F = SALT_FORGE;
  // I2 (batch 5, 2026-11-27): a card that is yours lives on the inventory's ∞ LEVEL tab: Enter (or its link) opens it there
  { const t = SALT.order[m.cur], L = SALT_LINK;
    if (hsOwned(pr, t) && typeof levelCardsMenu === 'function' && (k.ok || clicked(L.x, L.y, L.w, L.h))) { saltOpenLevel(game, m, t); return; } }
  if (SALT.order[m.cur] === 'dark' && soulAltarPaths(pr).dark.ready && (k.ok || clicked(F.x, F.y, F.w, F.h))) {
    pr.hfrag -= SALT.frag.need; game.pickup({ kind: 'card', item: makeHollowCard('dark'), force: true });
    game.toast('The fragments fold together into a card that has no rank: the FALLEN GODDESS', SALT.col); game.save();
  }
}
const SALT_FORGE = { x: VW / 2 - 60, y: PMB.y + 250, w: 120, h: 20 };
// I2: the link to the ∞ LEVEL tab, where a level card that is yours is shown (its numbers, slot, sale and the Heart's web)
const SALT_LINK = { x: VW / 2 - 80, y: PMB.y + 250, w: 160, h: 20 };
function saltOpenLevel(game, m, t) {
  const L = levelCardsMenu(), i = lvcRows(game.profile).findIndex(r => r.th === t && r.c); if (i >= 0) L.cur = i;
  L.zBack = { ...m }; HS_VIEW = null; game.closeMenu(); game.openMenu(L);
}
function drawSoulAltar(game, m, now) {
  const pr = game.profile, P = soulAltarPaths(pr);
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PMB.x, PMB.y, PMB.w, PMB.h);
  goldText('SOUL ALTAR', VW / 2, PMB.y + 16, 14, { spacing: 2, glow: 'rgba(200,170,255,0.5)' });
  const got = SALT.order.filter(t => hsOwned(pr, t)).length;
  text(`Level cards: ${got} / ${SALT.order.length}`, VW / 2, PMB.y + 29, '#d8c8ff', 7);
  SALT.order.forEach((t, i) => {
    const B = SALT_BOX(i), A = soulAltarCard(pr, t), p = P[t], sel = i === m.cur;
    if (sel) { ctx.fillStyle = 'rgba(200,170,255,0.14)'; { const p = SALT_PITCH(); rrect(ctx, B.x + 17 - p / 2, B.y - 3, p, B.h + 23, 4); } ctx.fill(); ctx.strokeStyle = SALT.col; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.save();
    if (!A.own) ctx.globalAlpha = p.open ? 0.5 : 0.28;
    drawHollowMini(A.c, B.x, B.y, B.w, B.h, A.own ? now : 0, { nums: false });
    ctx.restore();
    if (!A.own) {   // the dark outline: the whole card in shadow (no level or stats to read), its frame edge just showing
      const F = hsFrameMini(A.c); let cw = B.w, ch = cw * F.H / F.W; if (ch > B.h) { ch = B.h; cw = ch * F.W / F.H; }
      const cx = B.x + (B.w - cw) / 2, cy = B.y + (B.h - ch) / 2;
      if (p.fill) {   // the Holy Goddess fills in from the bottom as her month passes: bright below the line, shadow above
        const lit = clamp(p.f, 0, 1), ly = cy + ch * (1 - lit);
        ctx.save(); ctx.beginPath(); ctx.rect(cx, ly, cw, cy + ch - ly); ctx.clip(); ctx.globalAlpha = 0.5 + 0.5 * lit; drawHollowMini(A.c, B.x, B.y, B.w, B.h, now, { nums: false }); ctx.restore();
        if (lit < 1) { ctx.fillStyle = 'rgba(12,8,26,0.72)'; ctx.fillRect(cx + 1, cy + 1, cw - 2, Math.max(0, ly - cy - 1));
          const g = ctx.createLinearGradient(0, ly - 4, 0, ly + 4), a = 0.55 + 0.25 * Math.sin(now / 700);
          g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.5, `rgba(255,240,190,${a})`); g.addColorStop(1, 'rgba(255,240,190,0)');
          ctx.fillStyle = g; ctx.fillRect(cx + 2, ly - 4, cw - 4, 8); }
        ctx.strokeStyle = 'rgba(255,230,170,0.55)'; ctx.lineWidth = 1; rrect(ctx, cx + 1.5, cy + 1.5, cw - 3, ch - 3, 3); ctx.stroke();
        if (lit < 0.5) text('?', B.x + B.w / 2, B.y + B.h * 0.37, '#fff2c8', 16);
      } else {
        ctx.fillStyle = p.open ? 'rgba(12,8,26,0.72)' : 'rgba(6,4,14,0.86)'; rrect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 3); ctx.fill();
        ctx.strokeStyle = p.open ? 'rgba(200,170,255,0.55)' : 'rgba(150,130,190,0.35)'; ctx.lineWidth = 1; rrect(ctx, cx + 1.5, cy + 1.5, cw - 3, ch - 3, 3); ctx.stroke();
        text(p.open ? '?' : '🔒', B.x + B.w / 2, B.y + B.h * 0.37, p.open ? '#d8c8ff' : '#a898c8', p.open ? 16 : 11);
      }
    }
    const name = A.own || p.open ? SALT.short[t] : '? ? ?', ny = B.y + B.h + 8;
    textIn(SALT_PITCH() - 5, name, B.x + B.w / 2, ny, A.own ? '#fff2c8' : '#cfc2e8', 7);
    const bx = B.x, bw = B.w, by = ny + 6;   // the progress bar
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, by, bw, 4, 2); ctx.fill();
    ctx.fillStyle = A.own ? '#ffd860' : p.fill ? '#ffe9a8' : SALT.col; rrect(ctx, bx, by, Math.max(2, bw * clamp(p.f, 0, 1)), 4, 2); ctx.fill();
  });
  // the chosen card's path, under the cards
  const t = SALT.order[m.cur], p = P[t], own = hsOwned(pr, t), y = PMB.y + 222;
  const how = p.open || own ? p.how : p.hint, A0 = soulAltarCard(pr, t);
  goldText(own || p.open ? hsName(A0.c) : '? ? ?', VW / 2, y - 26, 10, { spacing: 1 });
  text(own ? 'Yours: its level, slot and numbers are on the ∞ LEVEL tab' : p.line, VW / 2, y - 13, own ? '#ffe9a8' : '#d8c8ff', 7);
  textIn(PMB.w - 28, how, VW / 2, y, '#f4ecd8', 7);
  if (p.open || own) {
    const parts = p.steps.map(([d, s]) => `${d ? '✓' : '○'} ${s}`), str = parts.join('   ');
    textIn(PMB.w - 28, str, VW / 2, y + 14, own ? '#ffe9a8' : '#d8c8ff', 7);
  }
  if (typeof lvMailState === 'function' && !(t === 'dark' && p.ready)) { const ms = lvMailState(pr, t); text(`✉ ${ms.line}`, VW / 2, y + 27, ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#9a8fb0', 7); }   // (the level-card letter checklist, lvmail.js)
  if (t === 'dark' && p.ready) { const F = SALT_FORGE, hov = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h, pulse = 0.5 + 0.5 * Math.sin(now / 400);
    ctx.fillStyle = hov ? 'rgba(90,60,140,0.95)' : 'rgba(46,30,80,0.92)'; rrect(ctx, F.x, F.y, F.w, F.h, 5); ctx.fill();
    ctx.strokeStyle = `rgba(214,190,255,${0.6 + 0.4 * pulse})`; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 5); ctx.stroke();
    text(`FORGE HER  (${SALT.frag.need} fragments)`, F.x + F.w / 2, F.y + F.h / 2 + 0.4, '#f0e6ff', 7.5); }
  if (own) { const L = SALT_LINK, hov = mouse.x >= L.x && mouse.x < L.x + L.w && mouse.y >= L.y && mouse.y < L.y + L.h;   // I2: the link
    ctx.fillStyle = hov ? 'rgba(90,60,140,0.95)' : 'rgba(46,30,80,0.92)'; rrect(ctx, L.x, L.y, L.w, L.h, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(214,190,255,0.8)'; ctx.lineWidth = 1; rrect(ctx, L.x + 0.5, L.y + 0.5, L.w - 1, L.h - 1, 5); ctx.stroke();
    text('Open on the ∞ LEVEL tab  (Enter)', L.x + L.w / 2, L.y + L.h / 2 + 0.4, '#f0e6ff', 7.5); }
  else if (!(t === 'dark' && p.ready)) text('Each level card is one of a kind: one of each per hunter', VW / 2, PMB.y + PMB.h - 18, '#e8e2cf', 7);
  const esc = m.back ? 'Esc: back to ∞ LEVEL' : m.shrine ? 'Esc: close' : 'Esc: back to the board';
  text(t === 'dark' && p.ready ? `←→ choose · Enter: forge · ${esc}` : own ? `←→ choose · Enter: open on ∞ LEVEL · ${esc}` : `←→ choose · ${esc}`, VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7);
}
// the Herald's board: the altar's row, after the shop
{ const base = raidRows; raidRows = game => {
  const rows = base(game), pr = game.profile, n = SALT.order.filter(t => hsOwned(pr, t)).length;
  const row = { name: `SOUL ALTAR · ${n} / ${SALT.order.length} level cards`, sub: 'every level card: how to win it, and how close you are', col: '#d8c8ff', right: 'OPEN', rightCol: SALT.col,
    draw: (x, y) => hsGoddess(false, x, y + 1, 9, 9, performance.now()), R: { id: '_altar', lv: 1, altar: true, name: 'Soul Altar' } };
  const at = rows.findIndex(r => r.R && r.R.shop); rows.splice(at >= 0 ? at + 1 : 0, 0, row); return rows;
}; }
{ const base = enterRaid; enterRaid = (game, R) => { if (R && R.altar) { game.openMenu(soulAltarMenu()); return; } return base(game, R); }; }

// HOLLOW FRAGMENTS (step 2, 2026-11-26): every Velmoth clear that does not leave the Fallen Goddess leaves one fragment; 30 forge
// her at the altar. The Raid Shop sells one a week. None come once she is yours (she is one of a kind).
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R), pr = game.profile;
  if (R && R.id === 'sage' && !hsOwned(pr, 'dark')) { pr.hfrag = (pr.hfrag || 0) + 1; const n = pr.hfrag, need = SALT.frag.need;
    game.toast(n >= need ? `Hollow Fragment ${n}/${need}: enough! Forge the Fallen Goddess at the Soul Altar` : `Hollow Fragment ${n}/${need} (the Soul Altar forges her at ${need})`, SALT.frag.col);
    if (w && w.player && typeof floatText === 'function') floatText(w, w.player.x, w.player.y - 50, `HOLLOW FRAGMENT ${Math.min(n, need)}/${need}`, SALT.frag.col, 10);
    game.save(); }
  return r;
}; }
// the Raid Shop: a Hollow Fragment, once a week, while the Hollow Sage is found and the Fallen Goddess is not yet yours
WR.shop.splice(1, 0, { id: 'hfrag', name: 'Hollow Fragment', d: `one of the ${SALT.frag.need} that forge the Fallen Goddess (one a week)`, cost: SALT.frag.cost });
{ const base = wrShopRows; wrShopRows = game => { const pr = game.profile, S = wrState(pr);
  return base(game).map(r => r.I && r.I.id === 'hfrag' ? { ...r, sub: hsOwned(pr, 'dark') ? 'the Fallen Goddess is yours: no more needed' : !(pr.raidSecret || {}).sage ? 'opens once you find the secret Hollow Sage' : `${r.sub} · you have ${pr.hfrag || 0}/${SALT.frag.need}${S.hfrag ? ' · bought this week' : ''}`, dim: hsOwned(pr, 'dark') } : r); }; }
{ const base = updateWrShop; updateWrShop = (game, m) => {
  const rows = wrShopRows(game), I = rows[m.cur] && rows[m.cur].I, pr = game.profile;
  if (I && I.id === 'hfrag') {
    const nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); game.openMenu(raidMenu()); return; }
    if (!nav.ok || (rows[m.cur] && rows[m.cur].I) !== I) return;
    const S = wrState(pr);
    if (hsOwned(pr, 'dark')) { game.toast('The Fallen Goddess is already yours: she is one of a kind', '#ff9a7a'); return; }
    if (!(pr.raidSecret || {}).sage) { game.toast('Find the secret Hollow Sage first', '#ff9a7a'); return; }
    if (S.hfrag) { game.toast('One Hollow Fragment a week: the next comes on Monday', '#ff9a7a'); return; }
    if ((pr.marks || 0) < I.cost) { game.toast(`${I.name} costs ${I.cost} Raid Marks: you have ${pr.marks || 0}`, '#ff9a7a'); return; }
    pr.marks -= I.cost; S.hfrag = true; pr.hfrag = (pr.hfrag || 0) + 1;
    game.toast(`Bought a Hollow Fragment (${pr.hfrag}/${SALT.frag.need}) · ${pr.marks} Raid Marks left`, SALT.frag.col); game.save(); return;
  }
  return base(game, m);
}; }

// HOLY GODDESS COUNTDOWN (step 3, 2026-11-26): the altar's card above fills in as her month passes, and two quiet reminders come,
// once each: a week before her letter, and the last day (pr.hsNote = { w, d }).
function saltHolyNote(game) {
  const pr = game.profile; if (!pr || !pr.hsStart || hsOwned(pr, 'holy') || (pr.mailKeys || {}).holyGoddess) return;
  const left = saltHolyDue(pr.hsStart) - Date.now(), N = pr.hsNote = pr.hsNote || {};
  if (left <= 0) return;
  if (left <= 86400000 && !N.d) { N.d = N.w = true; game.toast(`The Holy Goddess is nearly here: her letter comes in ${saltLeft(left)} (Soul Altar)`, '#ffe9a8'); game.save(); }
  else if (left <= 7 * 86400000 && !N.w) { N.w = true; game.toast(`A week to go: the Holy Goddess's letter comes in ${saltLeft(left)} (Soul Altar)`, '#ffe9a8'); game.save(); }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); saltHolyNote(game); return r; }; }

// THE THANK YOU CARD AS THE ENDING'S REWARD (step 4, 2026-11-26): its letter waits until the story is over (pr.story.done, set when
// the Sun Sovereign's epilogue closes, chapters.js storyEnding). A letter already sent, or the card already held, stays as it is.
{ const base = thankYouTick; thankYouTick = game => { const pr = game.profile; if (!pr || !(pr.story && pr.story.done)) return; return base(game); }; }
TY_MAIL.text = 'You saw it through, hunter: the Sun Sovereign has fallen and the light is back in the sky. From all of us, thank you for playing. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.';
