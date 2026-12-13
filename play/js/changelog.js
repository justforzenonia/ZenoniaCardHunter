'use strict';
// WHAT'S NEW (2026-12-12, a player: "it would be good to add a changelog, since you seem to be removing, tweaking and adding a bunch
// of features frequently"; the user picked mock-ups D, E and F, then BUILD IT).
//   THE LIST    assets/changelog.json, the one source the game and the website share:
//                 { next: { approved, items }, released: [{ date: 'YYYY-MM-DD', build, items: [{ kind, text }] }] }
//               kind is new / changed / fixed / removed; text is one plain line for players. Newest first. 'next' gathers the
//               lines for the update being built (each BUILD IT adds its line); tools/build_release.py turns it into the newest
//               released entry in the build's own copy (and stops if it is empty or not approved), tools/deploy_github.py moves it
//               into 'released' here once the push is up, and tools/build_site.py shows the same list on the website.
//   THE PAGE    WHAT'S NEW (menu type 'news'): the updates down the left (newest first, a dot on each not read yet), the chosen
//               one's changes on the right, each with its tag. Opened from the hub (NEWS, key N), the pause menu, or from the
//               toast after an update. Opening it marks every update read (localStorage NEWS.seen, per device).
//   ON THE HUB  a small scroll with gold rods beside RANKING, its count the updates not read yet.
// (On this PC's test server the list still holds 'next': it shows first, as "Not out yet", so the wording can be checked in game.)
const NEWS = { url: 'assets/changelog.json', seen: 'zch_news_seen', list: null, busy: false, told: false,
  hub: { x: VW - 147, y: 22, r: 12, hit: { x: VW - 171, y: 4, w: 48, h: 44 } },
  kinds: { new: ['NEW', '#1c4a2a', '#9affb4'], changed: ['CHANGED', '#1c3460', '#a6d8ff'], fixed: ['FIXED', '#54400e', '#ffdc80'], removed: ['REMOVED', '#561c1c', '#ffaca0'] },
  P: { x: 96, y: 34, w: 448, h: 296 } };
const NEWS_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const newsDate = E => { if (E.next) return 'Not out yet'; const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(E.date || ''); return m ? `${+m[3]} ${NEWS_MON[+m[2] - 1]} ${m[1]}` : (E.date || ''); };
const newsDateShort = E => E.next ? 'Next' : newsDate(E).replace(/ \d{4}$/, '');
function newsLoad() {
  if (NEWS.list || NEWS.busy) return; NEWS.busy = true;
  fetch(`${NEWS.url}?v=${encodeURIComponent(window.ZCH_BUILD || String(Date.now()))}`).then(r => r.json()).then(d => {
    const L = (Array.isArray(d.released) ? d.released : []).filter(E => E && Array.isArray(E.items) && E.items.length);
    if (d.next && Array.isArray(d.next.items) && d.next.items.length) L.unshift({ next: true, items: d.next.items });
    NEWS.list = L;
  }).catch(() => { NEWS.list = []; }).finally(() => { NEWS.busy = false; });
}
const newsSeen = () => { try { return localStorage.getItem(NEWS.seen) || ''; } catch (e) { return ''; } };
const newsReleased = () => (NEWS.list || []).filter(E => !E.next);
// the updates not read yet: those above the last one read (a device that never opened the page counts only the newest)
function newsUnread() {
  const L = newsReleased(); if (!L.length) return 0;
  const s = newsSeen(); if (!s) return 1;
  const i = L.findIndex(E => E.build === s); return i < 0 ? Math.min(9, L.length) : i;
}
function newsMarkRead() { const L = newsReleased(); if (L.length) try { localStorage.setItem(NEWS.seen, L[0].build || L[0].date || '1'); } catch (e) {} }
function newsMenu() { newsLoad(); const m = { type: 'news', cur: 0, iscroll: 0, unread: newsUnread() }; newsMarkRead(); return m; }
// the page's parts
const newsListRect = () => { const P = NEWS.P; return { x: P.x + 16, y: P.y + 36, w: 92, rowH: 22, rows: 9 }; };
const newsBtns = () => { const P = NEWS.P, y = P.y + P.h - 30; return { guide: { x: P.x + 16, y, w: 110, h: 18, label: 'GUIDE (G)' }, ok: { x: P.x + P.w - 126, y, w: 110, h: 18, label: 'OK (Enter)' } }; };
const newsItemsRect = () => { const P = NEWS.P; return { x: P.x + 120, y: P.y + 36, w: P.w - 136, h: P.h - 76 }; };
// one change, laid out: its tag, then its words wrapped to the room beside the tag (7.5 px; a long line takes two or three rows)
function newsItemLines(it, w) { return mailWrap(String(it.text || ''), 7.5, w - 58, 3); }
function newsItemRows(E, w) { return (E ? E.items : []).map(it => ({ it, lines: newsItemLines(it, w) })); }
function newsOpenGuide(game) { try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); }
function updateNews(game, m) {
  if (!NEWS.list) newsLoad();
  const L = NEWS.list || [], k = navInput(), B = newsBtns(), LR = newsListRect();
  if (k.back || k.ok || btnHit(B.ok)) { game.closeMenu(); return; }
  if (hit('KeyG') || btnHit(B.guide)) { newsOpenGuide(game); return; }
  const to = i => { i = clamp(i, 0, Math.max(0, L.length - 1)); if (i !== m.cur) { m.cur = i; m.iscroll = 0; } };
  if (k.u) to(m.cur - 1); if (k.d) to(m.cur + 1);
  const top = clamp(m.cur - LR.rows + 1, 0, Math.max(0, L.length - LR.rows));
  for (let r = 0; r < LR.rows; r++) if (clicked(LR.x, LR.y + r * LR.rowH, LR.w, LR.rowH - 3)) to(top + r);
  // a long update scrolls its changes with ←→ (or Q / E)
  const IR = newsItemsRect(), rows = newsItemRows(L[m.cur], IR.w), n = rows.length;
  if (k.r || hit('KeyE')) m.iscroll = Math.min(Math.max(0, n - 1), m.iscroll + 1);
  if (k.l || hit('KeyQ')) m.iscroll = Math.max(0, m.iscroll - 1);
}
function drawNewsTag(kind, x, cy) {
  const K = NEWS.kinds[kind] || NEWS.kinds.changed, w = textW(K[0], 7) + 10;
  ctx.fillStyle = K[1]; rrect(ctx, x, cy - 6, w, 12, 3); ctx.fill();
  ctx.strokeStyle = K[2]; ctx.lineWidth = 0.7; rrect(ctx, x + 0.4, cy - 5.6, w - 0.8, 11.2, 3); ctx.stroke();
  text(K[0], x + w / 2, cy + 0.5, K[2], 7);
}
function drawNews(game, m, now) {
  const P = NEWS.P, L = NEWS.list, LR = newsListRect(), IR = newsItemsRect(), B = newsBtns();
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(P.x, P.y, P.w, P.h);
  goldText('WHAT’S NEW', VW / 2, P.y + 17, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  if (!L) { text('Opening the list…', VW / 2, P.y + 120, '#f4ecd8', 8); return; }
  if (!L.length) { text('No updates listed yet.', VW / 2, P.y + 120, '#f4ecd8', 8); }
  // the updates, newest first
  const top = clamp(m.cur - LR.rows + 1, 0, Math.max(0, L.length - LR.rows));
  for (let r = 0; r < LR.rows && top + r < L.length; r++) {
    const i = top + r, E = L[i], y = LR.y + r * LR.rowH, on = i === m.cur, unread = !E.next && i - (L[0].next ? 1 : 0) < m.unread;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.9)' : 'rgba(0,0,0,0.3)'; rrect(ctx, LR.x, y, LR.w, LR.rowH - 3, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.45)'; ctx.lineWidth = on ? 0.9 : 0.6; rrect(ctx, LR.x + 0.5, y + 0.5, LR.w - 1, LR.rowH - 4, 4); ctx.stroke();
    const first = i === (L[0].next ? 1 : 0) && !E.next;
    text(newsDateShort(E), LR.x + 8, y + (first || E.next ? 6.5 : 9.5), on ? '#ffe9a8' : '#f4ecd8', 8, 'left');
    if (first) text('Newest', LR.x + 8, y + 14.5, on ? '#ffe2a0' : '#e8dcc0', 7, 'left');
    else if (E.next) text('test copy only', LR.x + 8, y + 14.5, '#e8dcc0', 7, 'left');
    if (unread) { ctx.fillStyle = '#ff7a64'; ctx.beginPath(); ctx.arc(LR.x + LR.w - 8, y + 6, 2.6, 0, 7); ctx.fill(); }
  }
  if (L.length > LR.rows) text(`${top + 1}–${Math.min(L.length, top + LR.rows)} of ${L.length}`, LR.x + LR.w / 2, LR.y + LR.rows * LR.rowH + 2, '#e8dcc0', 7);
  // the chosen update's changes
  const E = L[m.cur];
  if (E) {
    text(E.next ? 'Coming in the next update' : `${newsDate(E)}`, IR.x, IR.y + 5, '#ffd27a', 8, 'left');
    const rows = newsItemRows(E, IR.w); let y = IR.y + 20, shown = 0;
    for (let i = m.iscroll; i < rows.length; i++) {
      const R = rows[i], h = R.lines.length * 10 + 6; if (y + h > IR.y + IR.h - 4) break;
      drawNewsTag(R.it.kind, IR.x, y + 5);
      R.lines.forEach((ln, j) => text(ln, IR.x + 58, y + 5.5 + j * 10, '#fff6e4', 7.5, 'left'));
      y += h; shown++;
    }
    if (m.iscroll > 0 || m.iscroll + shown < rows.length) text(`${m.iscroll > 0 ? '◀ ' : ''}${m.iscroll + 1}–${m.iscroll + shown} of ${rows.length}${m.iscroll + shown < rows.length ? ' ▶' : ''}`, IR.x + IR.w, IR.y + IR.h - 2, '#e8dcc0', 7, 'right');
  }
  for (const b of [B.guide, B.ok]) {
    const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(b.y, b.h); ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 5); ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, '#ffe9a8', 7.5);
  }
  text('Newest first · the same list as on the website', VW / 2, B.ok.y + 9.4, '#f0e6d0', 7);
  text('↑↓ update · ←→ more changes · G guide · Enter / Esc close', VW / 2, P.y + P.h + 10, '#e8dcc0', 7);
}
MAIN_MENU_UPDATE.news = (g, m2) => updateNews(g, m2);
MAIN_MENU_DRAW.news = (g, m2, t) => drawNews(g, m2, t);
// ---- the hub: a small scroll with gold rods, its count, NEWS (N) under it
function newsScroll(x, y, hov, now) {
  const s = hov ? 1.08 : 1, w = 14 * s, h = 16 * s, bob = Math.sin(now / 800) * 0.8; y += bob;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + h / 2 + 5, 11, 2.5, 0, 0, 7); ctx.fill();
  // the parchment, a little lighter at the middle, its lines of writing
  const pg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); pg.addColorStop(0, '#cdb487'); pg.addColorStop(0.5, '#f6e8c4'); pg.addColorStop(1, '#c8ab78');
  ctx.fillStyle = pg; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = 'rgba(110,76,36,0.8)'; ctx.lineWidth = 0.7; ctx.strokeRect(x - w / 2 + 0.35, y - h / 2, w - 0.7, h);
  ctx.fillStyle = 'rgba(96,66,30,0.75)'; for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 + 3, y - h / 2 + 3.5 + i * 3.2, (i === 3 ? 0.55 : 1) * (w - 6), 1);
  // the two rods, gold, with round knobs
  for (const ry of [y - h / 2, y + h / 2]) {
    ctx.fillStyle = rkGold(x - w / 2 - 3, ry - 2, x + w / 2 + 3, ry + 2); rrect(ctx, x - w / 2 - 2, ry - 2, w + 4, 4, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,44,10,0.85)'; ctx.lineWidth = 0.6; rrect(ctx, x - w / 2 - 2, ry - 2, w + 4, 4, 2); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; for (const kx of [x - w / 2 - 3.2, x + w / 2 + 3.2]) { ctx.beginPath(); ctx.arc(kx, ry, 1.6, 0, 7); ctx.fill(); }
  }
}
function drawHubNews(game, now) {
  if (!NEWS.list) newsLoad();
  const S = NEWS.hub, H = S.hit, n = newsUnread(), hov = mouse.x >= H.x && mouse.x < H.x + H.w && mouse.y >= H.y && mouse.y < H.y + H.h;
  // NEWS ICON (2026-12-13, the user's painted scroll on a crystal stand, tools/art/newsicon): drawn like the RANKING icon beside
  // it, 31 px across and 33 when hovered, on the same line; the drawn scroll stands in until the picture loads
  const im = img('assets/news_icon.png'), IS = hov ? 33 : 31;
  if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, S.x - IS / 2, S.y - 1 - IS / 2, IS, IS); ctx.restore(); }
  else newsScroll(S.x, S.y - 1, hov, now);
  if (n > 0) {   // the count, as the mail seal shows it
    const s = String(n), w = Math.max(11, textW(s, 7) + 6), bx = S.x + 6, by = S.y - S.r - 1;
    ctx.fillStyle = '#b8323a'; rrect(ctx, bx, by, w, 11, 5.5); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, 10.2, 5); ctx.stroke();
    text(s, bx + w / 2, by + 5.8, '#ffffff', 7);
  }
  // (the label's backing fits its words, so NEWS, RANKING and MAIL never run into each other: 2026-12-13)
  { const lw = textW('NEWS (N)', 7.5) + 8; ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, S.x - lw / 2, S.y + S.r + 3, lw, 11, 4); ctx.fill(); }
  text('NEWS (N)', S.x, S.y + S.r + 8.8, n > 0 ? '#ffe9a8' : '#ffffff', 7.5);
}
{ const dh = drawHub; drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubNews(game, now); };
  const uh = updateHub; updateHub = (game, m, dt) => {
    const H = NEWS.hub.hit;
    if (game.profile && (hit('KeyN') || clicked(H.x, H.y, H.w, H.h))) { game.openMenu(newsMenu()); return; }
    // (once per new update, a calm note on the hub: what's new is waiting)
    if (game.profile && !NEWS.told && NEWS.list) { NEWS.told = true; const n = newsUnread(); if (n && newsSeen()) game.toast(`What’s new: ${n} update${n > 1 ? 's' : ''} to read · press N or tap NEWS`, '#ffe9a8'); }
    uh(game, m, dt);
  }; }
// ---- the pause menu: WHAT'S NEW, under RANKING
{ const row = { id: 'news', title: 'WHAT’S NEW', sub: 'Every change to the game, newest first', col: '#ffe9a8' };
  pauseRowAdd(row, { after: 'rank' });
  // (endgaterows.js keeps the full list, loaded before this file: the row goes in there too, or the next trim drops it)
  if (typeof ROW_FULL === 'object' && !ROW_FULL.pause.some(o => o.id === 'news')) { const i = ROW_FULL.pause.findIndex(o => o.id === 'rank'); ROW_FULL.pause.splice(i >= 0 ? i + 1 : ROW_FULL.pause.length - 1, 0, row); }
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('news');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(newsMenu()); return; } } }
    return up(game, m, dt);
  }; }
newsLoad();
