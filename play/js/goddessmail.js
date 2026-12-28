'use strict';
// THE GODDESS'S UPDATE LETTER (2026-12-07, the user: "able to ding people while in adventure to update game in a form of a goddess
// mail she falls down and tells you to update game etc"; when: "both", every new version and a ding sent by hand; the words:
// "Always the same line"; then BUILD IT).
// While you are out on an adventure the game reads the website's version.json (tools/build_site.py) every few minutes. When a
// newer game is out ('build', or for the phone app a newer 'apk_build'), or a new ding was sent (python tools/build_site.py
// --ding renews 'ding'), Seraphine comes down in a soft beam beside the hero with a music-box chime, says her one line, leaves a
// letter and rises away. The letter opens with UPDATE (saves and reloads: the web game and the phone app's live copy load the
// newest build; the app's title card then offers a newer APK) and LATER (puts it back: it stays in the Mailbox, where UPDATE
// still works). She never comes mid-hunt (an invasion), near a boss, in a menu or a level-up card, and only once for each
// version or ding (localStorage GDM.seen). Saved on the letter: M.upd = { build, apk } (what it asks you to update to).
const GDM = { seen: 'zch_gd_seen', first: 5000, visitAfter: 40000, every: 300000, gi: 8, line: 'A new version has come, hunter. Update to keep your path clear.',
  title: 'A new version', from: 'Seraphine', text: 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. ' +
  'If now is not the moment, LATER puts this letter back in your Mailbox.', down: 1600, talk: 4600, up: 1300, safeFor: 2500, test: null };
GDM.btns = { up: { x: VW / 2 - 132, y: 0, w: 124, h: 20 }, later: { x: VW / 2 + 8, y: 0, w: 124, h: 20 } };
const gdmNative = () => typeof appIsNative === 'function' && appIsNative();
// is the version.json answer newer than the game running here?
function gdmOutdated(info) {
  if (!info || typeof appBuildNewer !== 'function') return false;
  const own = window.ZCH_BUILD || '';
  if (info.build && appBuildNewer(info.build, own)) return true;
  return gdmNative() && !!info.apk_build && appBuildNewer(info.apk_build, window.ZCH_APK_BUILD || own);
}
const gdmKey = info => `${info.build || ''}|${info.apk_build || ''}|${info.ding || ''}`;
function gdmSeen() { try { return localStorage.getItem(GDM.seen) || ''; } catch (e) { return ''; } }
// should she come for this answer? Only to a game that is out of date, once for each version; a new ding (its stamp is part of
// the key) sends her once more to everyone still out of date. A game already on the newest version never sees her.
const gdmDue = info => !!info && gdmOutdated(info) && gdmSeen() !== gdmKey(info);
async function gdmFetch() {
  if (GDM.test) return GDM.test;   // (testing on a local server: no website to ask)
  if (!window.ZCH_SITE || !window.ZCH_BUILD) return null;
  try { return await (await fetch(`${window.ZCH_SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); } catch (e) { return null; }
}
// a calm moment on an adventure: no menu, no hunt, no boss close by, no level-up card, the hero up and about
function gdmCalm(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || !w || !p || game.menu || game.levelFx || game.holeBanner || p.dead || p.hp <= 0) return false;
  if (typeof invLive === 'function' && invLive(game)) return false;
  if (game.net && game.net.duel) return false;
  if (w.interior) return false;
  return !w.actors.some(a => a.boss && !a.dead && !a.ally && Math.hypot(a.x - p.x, a.y - p.y) < 320);
}
const GDS = { next: 0, busy: false, info: null, calm: 0, vis: null, out: null, t0: 0 };
// ---------------------------------------------------------------- asking the website, waiting for a calm moment
function gdmTick(game, dt) {
  const now = performance.now();
  if (game.scene !== 'world') { GDS.calm = 0; return; }
  if (!GDS.next) { GDS.next = now + GDM.first; GDS.t0 = now; }
  if (!GDS.busy && now >= GDS.next) {
    GDS.busy = true; GDS.next = now + GDM.every;
    gdmFetch().then(info => { GDS.busy = false; if (info) { GDS.out = gdmOutdated(info) ? info : null; if (!GDS.out) GDS.info = null; } if (gdmDue(info)) GDS.info = info; }).catch(() => { GDS.busy = false; });
  }
  if (GDS.vis) { gdmVisitTick(game, dt, now); return; }
  if (!GDS.info) return;
  const tw = game.world, inTownNow = !!(GDS.out && tw && tw.isTown && tw.player && !tw.interior && tw.isTown(tw.player.x));
  GDS.calm = gdmCalm(game) && !inTownNow ? GDS.calm + dt : 0;
  if (GDS.calm >= GDM.safeFor && now - GDS.t0 >= GDM.visitAfter) gdmBegin(game, GDS.info, now);
}
function gdmBegin(game, info, now) {
  const p = game.world.player, w = game.world;
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  // she lands beside the hero, on the side with more room
  const side = p.x + 28 < w.bounds.x1 - 20 ? 1 : -1;
  GDS.vis = { at: now, info, x: p.x + side * 26, y: p.y, letter: null, sent: false, motes: [] };
  GDS.info = null; GDS.calm = 0;
  [784, 988, 1175].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.035), i * 220));
}
function gdmVisitTick(game, dt, now) {
  const V = GDS.vis, t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk;
  if (t >= T2 && !V.sent) {
    V.sent = true;
    const M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text });
    if (M) { M.upd = { build: V.info.build || '', apk: V.info.apk_build || '' }; gdmNewsOn(M, V.info); game.save(); V.letter = M; }
    [880, 784].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  }
  if (t >= T2 + GDM.up) {
    GDS.vis = null;
    // the letter opens if all is still calm; if not, it waits in the Mailbox
    if (V.letter && gdmCalm(game) && typeof mailMenu === 'function') { const m = mailMenu(); m.open = letterOpen(game, [V.letter]); m.gdm = true; game.openMenu(m); }
  }
}
// ---------------------------------------------------------------- drawing her
function gdmDraw(game, now) {
  const V = GDS.vis, w = game.world; if (!V || !w || game.scene !== 'world') return;
  const t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk, T3 = T2 + GDM.up;
  const cam = cameraFor(w, w.player), Z = w.zoom || ZOOM;
  const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  // height above the ground: falling softly in, floating, then rising away
  const fall = 1 - ease(t / T1), rise = t > T2 ? Math.pow(Math.min(1, (t - T2) / GDM.up), 2) : 0;
  const hy = 150 * fall + 160 * rise + 3 + Math.sin(now / 420) * 1.5;
  const beam = t < T1 ? Math.min(1, t / 300) : t < T2 ? 1 - 0.4 * Math.min(1, (t - T1) / 600) : 0.6 * (1 - Math.min(1, (t - T2) / GDM.up));
  const fade = t > T2 ? 1 - Math.min(1, (t - T2) / GDM.up) : Math.min(1, t / 250);
  ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  try {
    // a narrow soft beam where she comes down
    if (beam > 0.01) {
      const g = ctx.createLinearGradient(0, V.y - 170, 0, V.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.7, `rgba(255,240,190,${0.22 * beam})`); g.addColorStop(1, `rgba(255,246,214,${0.34 * beam})`);
      ctx.fillStyle = g; ctx.fillRect(V.x - 9, V.y - 170, 18, 174);
      ctx.fillStyle = `rgba(255,240,190,${0.25 * beam})`; ctx.beginPath(); ctx.ellipse(V.x, V.y + 1, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // a few drifting motes
    if (V.motes.length < 10 && t < T2 && Math.random() < 0.15) V.motes.push({ x: V.x + (Math.random() - 0.5) * 16, y: V.y - Math.random() * 30, at: now });
    V.motes = V.motes.filter(m => now - m.at < 1400);
    for (const m of V.motes) { const a = (now - m.at) / 1400; ctx.fillStyle = `rgba(255,236,170,${0.8 * (1 - a)})`; ctx.fillRect(Math.round(m.x), Math.round(m.y - a * 14), 1, 1); }
    ctx.globalAlpha = fade; ctx.imageSmoothingEnabled = false;
    drawGoddessSprite(GDM.gi, V.x, V.y - hy, 1, now, V.x < w.player.x ? 3 : 1);
  } finally { ctx.restore(); }
  // her line, in a dark box over her head (screen space, readable)
  if (t > T1 - 200 && t < T2 + 200) {
    const a = Math.min(1, (t - T1 + 200) / 300) * (t > T2 ? Math.max(0, 1 - (t - T2) / 200) : 1);
    const sx = (V.x - cam.x) * Z, sy = (V.y - hy - cam.y) * Z - 34;
    const lines = mailWrap(GDM.line, 7.5, 200, 3), lw = Math.max(...lines.map(l => textW(l, 7.5))) + 16, lh = lines.length * 10 + 16;
    const bx = Math.max(6, Math.min(VW - lw - 6, sx - lw / 2)), by = Math.max(6, sy - lh);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,14,10,0.9)'; rrect(ctx, bx, by, lw, lh, 5); ctx.fill();
    ctx.strokeStyle = '#d8b060'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, lw - 1, lh - 1, 5); ctx.stroke();
    text('Seraphine', bx + 8, by + 7, '#e8be64', 7, 'left');
    lines.forEach((l, i) => text(l, bx + 8, by + 18 + i * 10, '#fff4d8', 7.5, 'left'));
    ctx.restore();
  }
}
// ---------------------------------------------------------------- her letter: UPDATE and LATER
const gdmDone = M => !!(M && M.upd && window.ZCH_BUILD && !appBuildNewer(M.upd.build, window.ZCH_BUILD) && !(gdmNative() && M.upd.apk && appBuildNewer(M.upd.apk, window.ZCH_APK_BUILD || window.ZCH_BUILD)));
function gdmUpdateNow(game) {
  try { localStorage.removeItem('zch_update_later'); } catch (e) {}
  try { game.save(); } catch (e) {}
  game.toast('Updating…', '#ffe9a8');
  setTimeout(() => location.reload(), 500);
}
// (her letter is shorter than a gift letter: no gifts to show, so no empty middle)
const GDL = { x: VW / 2 - 155, y: 86, w: 310, h: 188 };
// WHAT THE UPDATE BRINGS (2026-12-12, the user picked mock-up E with the changelog, js/changelog.js; BUILD IT): the website's
// version.json carries the newest update's changes ('news': { build, items, total }, tools/build_site.py). The letter keeps them
// (M.news) and, while the update is still to come, lists them under her words with their tags, page by page
// (gdmPages). The letter is taller then (GDL_NEWS).
const GDL_NEWS = { x: VW / 2 - 170, y: 40, w: 340, h: 270 }, GDM_NEWS_TEXT = 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. Here is what it brings:';
function gdmNewsOn(M, info) {
  const N = info && info.news;
  if (N && Array.isArray(N.items) && N.items.length && (!N.build || N.build === info.build || N.build === info.apk_build))
    M.news = { items: N.items.slice(0, 40).map(it => ({ kind: String(it.kind || 'changed'), text: String(it.text || '').slice(0, 400) })), total: Math.max(N.items.length, N.total | 0) };
}
// EVERY LINE (2026-12-27, the user: "fix the missing"): the website sent only six lines and the letter listed four, "+ 3 more in WHAT'S
// NEW". Every line is sent now and the letter has pages, as many whole changes on each as fit: the arrows, Left / Right or a tap turn them.
const GDP = { h: 104, w: GDL_NEWS.w - 100, rows: 4, y: GDL_NEWS.y + 210 };
function gdmPages(M) {
  if (M.news.pages && M.news.pages.n === M.news.items.length) return M.news.pages.L;
  const L = []; let left = 0;
  for (const it of M.news.items) { const ls = mailWrap(it.text, 7.5, GDP.w, GDP.rows), h = ls.length * 10 + 5; if (!L.length || h > left) { L.push([]); left = GDP.h; } L[L.length - 1].push({ kind: it.kind, ls }); left -= h; }
  // (not saved with the letter)
  Object.defineProperty(M.news, 'pages', { value: { n: M.news.items.length, L }, enumerable: false, configurable: true, writable: true });
  return L;
}
const gdmArrow = d => ({ x: d < 0 ? GDL_NEWS.x + 20 : GDL_NEWS.x + GDL_NEWS.w - 54, y: GDP.y, w: 34, h: 20 });
function gdmTurn(L, M, d) { const n = gdmPages(M).length, q = clamp((L.gdPage || 0) + d, 0, n - 1); if (q !== (L.gdPage || 0)) { L.gdPage = q; letterNote(784, 0.02); } }
const gdmBox = M => M && M.news && !gdmDone(M) ? GDL_NEWS : GDL;
function gdmLetterBtns(M) { const X = gdmBox(M), y = X.y + X.h - 34; GDM.btns.up.y = y; GDM.btns.later.y = y; return GDM.btns; }
{
  const base = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return base(game, m);
    const k = navInput(), B = gdmLetterBtns(M0), done = gdmDone(M0), X = gdmBox(M0);
    const close = () => { m.open = null; if (m.gdm) game.closeMenu(); };
    if (k.back || (mouse.click && !clicked(X.x, X.y, X.w, X.h))) { mouse.click = false; close(); return; }
    if (X === GDL_NEWS && gdmPages(M0).length > 1) for (const d of [-1, 1]) if ((d < 0 ? k.l : k.r) || btnHit(gdmArrow(d))) { gdmTurn(L, M0, d); return; }
    if (done) { if (k.ok || btnHit(B.later) || btnHit(B.up)) close(); return; }
    if (k.ok || btnHit(B.up)) { gdmUpdateNow(game); close(); return; }
    if (btnHit(B.later)) close();
  };
  const baseDraw = drawLetter;
  drawLetter = (game, m, now) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return baseDraw(game, m, now);
    gdmDrawLetter(game, M0, now, L.gdPage || 0);
  };
}
function gdmDrawLetter(game, M, now, page = 0) {
  const X = gdmBox(M), pr = game.profile, done = gdmDone(M), B = gdmLetterBtns(M), news = X === GDL_NEWS;
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(M.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = done ? 'You have the newest version already. Thank you for keeping your path clear, hunter.' : news ? GDM_NEWS_TEXT : M.text;
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  const PG = news ? gdmPages(M) : [];
  if (news) {   // the changes of this page, each with its tag
    y += 4;
    for (const it of PG[page] || []) {
      if (typeof drawNewsTag === 'function') drawNewsTag(it.kind, lx, y + 1);
      it.ls.forEach((ln, i) => text(ln, lx + 60, y + 1.5 + i * 10, '#fff6e4', 7.5, 'left')); y += it.ls.length * 10 + 5;
    }
    // (a letter from before the pages holds only its first lines)
    const more = page === PG.length - 1 ? M.news.total - M.news.items.length : 0;
    if (more > 0) { text(`+ ${more} more in WHAT’S NEW (N on the hub)`, lx + 60, y + 1, '#ffd27a', 7.5, 'left'); y += 13; }
  }
  text(`— ${M.from}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right');
  // her picture, small, in a soft glow
  const py = X.y + X.h - 44, gl = ctx.createRadialGradient(VW / 2, py - 14, 2, VW / 2, py - 14, 30);
  gl.addColorStop(0, 'rgba(255,236,170,0.35)'); gl.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = gl; ctx.fillRect(VW / 2 - 30, py - 46, 60, 60);
  ctx.save(); ctx.imageSmoothingEnabled = false; drawGoddessSprite(GDM.gi, VW / 2, py + Math.sin(now / 500), 1, now); ctx.restore();
  const btn = (R, label, lit) => {
    const hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
    ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
    ctx.strokeStyle = lit ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
    text(label, R.x + R.w / 2, R.y + R.h / 2 + 0.4, '#ffe9a8', 7);
  };
  if (PG.length > 1) {
    for (const d of [-1, 1]) if (d < 0 ? page > 0 : page < PG.length - 1) btn(gdmArrow(d), d < 0 ? '◀' : '▶', true);
    text(`Page ${page + 1} of ${PG.length}`, X.x + 60, GDP.y + 10.4, '#ffd27a', 7.5, 'left');
  }
  if (done) btn({ x: VW / 2 - 62, y: B.up.y, w: 124, h: 20 }, 'CLOSE (Enter)', true);
  else { btn(B.up, 'UPDATE (Enter)', true); btn(B.later, 'LATER', false); }
  text(done ? 'Esc: close' : 'Esc: later (the letter stays in your Mailbox)', VW / 2, X.y + X.h - 8, '#9a917c', 7);
}
// ---------------------------------------------------------------- SHE WAITS IN EVERY TOWN
// (2026-12-08, the user: "make sure goddess for update appears in all towns until update happens", then BUILD IT)
// While the website has a newer game than this one (GDS.out, renewed at every check), Seraphine stands beside the waystone of
// Hearthvale and of each outpost town, floating in a soft beam. Enter (or a tap on her) opens her UPDATE / LATER letter. Once the
// game is up to date the next check clears GDS.out and she is gone.
const gdmTownOn = w => !!(GDS.out && !GDS.vis && w && w.overworld && !w.interior && w.player && typeof homeStones === 'function');
function gdmTownSpots(w) {
  if (w.gdmSpots) return w.gdmSpots;
  // (beside each waystone, clear of its name tag; Hearthvale's well stands close by on the right, so she waits a little further out)
  return (w.gdmSpots = homeStones(w).map(H => { const o = findOpen(w, H.x + (H.town == null ? 74 : 48), H.y + 4); return { x: Math.round(o.x), y: Math.round(o.y) }; }));
}
const gdmTownNear = w => gdmTownOn(w) ? gdmTownSpots(w).find(S => Math.hypot(w.player.x - S.x, w.player.y - S.y) < 22) || null : null;
function gdmTownTalk(game) {
  const pr = game.profile, info = GDS.out; if (!pr || !info) return;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : [];
  let M = pr.mail.find(L => L.upd && L.upd.build === (info.build || '') && L.upd.apk === (info.apk_build || ''));
  if (!M) { M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text }, true); if (!M) return; M.upd = { build: info.build || '', apk: info.apk_build || '' }; gdmNewsOn(M, info); game.save(); }
  else if (!M.news || (info.news && Array.isArray(info.news.items) && M.news.items.length < info.news.items.length)) gdmNewsOn(M, info);   // (an earlier letter with only its first lines)
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  GDS.info = null;
  [784, 988].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  const m = mailMenu(); m.open = letterOpen(game, [M]); m.gdm = true; game.openMenu(m);
}
function gdmTownDraw(w, now, items) {
  const p = w.player;
  for (const S of gdmTownSpots(w)) {
    if (Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 320) continue;
    items.push({ y: S.y, draw: () => {
      const g = ctx.createLinearGradient(0, S.y - 120, 0, S.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.75, 'rgba(255,240,190,0.13)'); g.addColorStop(1, 'rgba(255,246,214,0.22)');
      ctx.fillStyle = g; ctx.fillRect(S.x - 8, S.y - 120, 16, 124);
      ctx.fillStyle = 'rgba(255,240,190,0.2)'; ctx.beginPath(); ctx.ellipse(S.x, S.y + 1, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const k = Math.floor(now / 260) % 5, my = (now / 40) % 30;
      ctx.fillStyle = 'rgba(255,236,170,0.7)'; ctx.fillRect(S.x - 5 + k * 2, Math.round(S.y - 6 - my), 1, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      drawGoddessSprite(GDM.gi, S.x, S.y - 4 + Math.sin(now / 600) * 1.5, 1, now, p.x < S.x ? 3 : 1);
      ctx.restore();
      if (typeof worldTag === 'function') worldTag([['Seraphine', '#ffffff', 7.5], [GDM.title, '#ffe9a8', 7]], S.x, S.y - 40);
      if (Math.hypot(p.x - S.x, p.y - S.y) < 22) text('Enter: talk to her', S.x, S.y + 12, '#ffe9a8', 7);
    } });
  }
}
// ---------------------------------------------------------------- hooks
{
  const base = updateWorldScene;
  updateWorldScene = (dt, ...rest) => { const r = base(dt, ...rest); try { if (window.GAME) gdmTick(window.GAME, dt); } catch (e) {} return r; };
  // (an online co-op guest runs netGuestFrame instead: she visits them too)
  if (typeof netGuestFrame === 'function') { const baseG = netGuestFrame; netGuestFrame = (game, dt, ...rest) => { const r = baseG(game, dt, ...rest); try { gdmTick(game, dt); } catch (e) {} return r; }; }
  const baseDraw = drawScene;
  drawScene = (now, ...rest) => { const r = baseDraw(now, ...rest); try { if (window.GAME && GDS.vis) gdmDraw(window.GAME, now); } catch (e) {} return r; };
  // (her town spots: drawn with the waystones, and Enter by her before any other town talk)
  const baseSafe = drawSafePoints;
  drawSafePoints = (w, now, items) => { const r = baseSafe(w, now, items); try { if (gdmTownOn(w)) gdmTownDraw(w, now, items); } catch (e) {} return r; };
  const baseHome = homeInteract;
  homeInteract = (game, w) => { if (gdmTownNear(w)) { gdmTownTalk(game); return true; } return baseHome(game, w); };
}
// a test hook: gdmTest() sends her down at the next calm moment, as a new version would (on any server)
function gdmTest(info) { GDM.test = info || { build: 'test-29991231235959', ding: '' }; try { localStorage.removeItem(GDM.seen); } catch (e) {} GDS.next = 1; GDS.info = null; GDS.out = null; }
