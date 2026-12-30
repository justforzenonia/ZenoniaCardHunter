'use strict';
// THE ABYSS'S SEASONS (2026-12-28, the user: "abyss will now have seasons give me some ideas for the person get get number 1 spot"; ABYSS_PLAN.md
// S1 S2 S3; "the gear is best for the season"). The months of the ranked seasons (rankseason.js rsNow): everybody starts at floor 1 again; the best
// of all time, shards, Jewels, cards and gear stay.
//   pr.tower = { best, sn: the season sb belongs to, sb: its best floor, sh: { n: floor shared }, past: [{ n, b }], due: [seasons whose prizes are still to come] }
//   THE BOARD    'ab0' (before Season 1), 'ab1' … on the score server (tools/serve.py). Sharing is your choice; after the first time in a season
//                a new best goes up by itself. The first one's look and cards are kept with their row.
//   NUMBER ONE   their hero is the Warden of floor 100 for everybody next season (AB_CH), their golden statue stands on every merchant floor, and
//                they are Sovereign of the Abyss. The first ten: a silver title and 2 Jewels; the first hundred: 1 Jewel (three days after the end).
//   GOLDSPARK    a piece bought this season is the strongest there is; each season's are AB.renew stronger, and the Goldsmith renews an old one.
AB.renew = 0.05; AB.pay = { ten: 2, hundred: 1 }; AB.hero = 100;
const abSeasonName = () => rsName(rsNow());
function abSeasonBest(pr) {
  const T2 = towerOf(pr), cur = rsNow();
  if (T2.sn == null) { T2.sn = 0; T2.sb = T2.best || 0; }   // (what was climbed before the seasons belongs to the pre-season)
  if (T2.sn === cur || (typeof window !== 'undefined' && window.GAME && GAME.profile === pr && abIn(GAME.world))) return T2.sb || 0;   // (a climb is finished in the season it began in)
  T2.past = (T2.past || []).filter(q => q.n !== T2.sn);
  if (T2.sn > cur) { const q = T2.past.find(o => o.n === cur); T2.sn = cur; T2.sb = q ? q.b : 0; return T2.sb; }   // (the device's clock was ahead)
  if (T2.sb > 0) { T2.past.push({ n: T2.sn, b: T2.sb }); if ((T2.sh || {})[T2.sn]) T2.due = [...(T2.due || []), T2.sn]; }
  T2.past = T2.past.slice(-60); T2.roll = T2.sn; T2.sn = cur; T2.sb = 0; return 0;
}
// a floor cleared: the season's best, and it goes up by itself for a hero on the rankings (rankjoin.js)
function abSeasonUp(game, f) { const pr = game.profile, T2 = towerOf(pr); if (f <= abSeasonBest(pr)) return; T2.sb = f; if (rankOn(pr)) AB.shareAt = performance.now() + 4000; }
function abSeasonLook() { abChampLoad(rsNow() - 1); }

// ---- THE FIRST OF A SEASON: { name, cls, look, cards, n }, kept on the device so an offline climb meets them too
const AB_CH = { q: {} };
function abChampOf(n) {
  if (n < 0) return null; const Q = AB_CH.q[n]; if (Q) return Q.c || null;
  let c = null; try { c = JSON.parse(localStorage.getItem('zch_abch') || '{}')[n] || null; } catch (e) {} AB_CH.q[n] = { c: abChampOk(c), at: 0 }; return AB_CH.q[n].c;
}
function abChampOk(e) {
  if (!e || typeof e.name !== 'string' || !(e.n > 0)) return null; const cls = typeof e.cls === 'number' ? e.cls : CLASSES.findIndex(C => C && C.name === e.cls); if (!CLASSES[cls]) return null;
  return { name: e.name.slice(0, 20), cls, n: e.n, look: e.k && typeof e.k === 'object' ? e.k : {}, k: e.k, cards: Array.isArray(e.cards) ? e.cards : [] };
}
function abChampLoad(n) {
  if (n < 0) return; abChampOf(n); const Q = AB_CH.q[n], now = performance.now(); if (Q.busy || (Q.at && now - Q.at < 600000)) return; Q.busy = true; Q.at = now;
  rankCall(`rank/score?board=ab${n}`).then(r => { const c = abChampOk(r && r.top && r.top[0]); if (!c) return; Q.c = c; try { const S = JSON.parse(localStorage.getItem('zch_abch') || '{}'); S[n] = c; for (const k of Object.keys(S)) if (+k < n - 2) delete S[k]; localStorage.setItem('zch_abch', JSON.stringify(S)); } catch (e) {} }).catch(() => {}).finally(() => { Q.busy = false; });
}
// (the season before this one that had somebody)
const abLastChamp = () => { const n = rsNow() - 1; return n >= 0 ? abChampOf(n) : null; };

// THE WARDEN OF FLOOR 100 is last season's first: their hero, their cards
{ const base = abWardens; abWardens = (game, w, f) => { const L = base(game, w, f); return f === AB.hero && abLastChamp() ? L.map(q => [q[0]]) : L; }; }
{ const base = towerFloor; towerFloor = (game, w) => { abChampLoad(rsNow() - 1); const c = w.rift.floor === AB.hero && abLastChamp(); w.rift.hero = c ? { name: c.name, cls: c.cls, look: c.look } : null; const r = base(game, w); if (c && w.tplan && w.tplan.bosses) { const L = c.cards.flatMap(q => (Array.isArray(q.f) ? q.f : [q])).filter(q => q && Object.prototype.hasOwnProperty.call(SPECIES, q.s) && SPECIES[q.s].spell).slice(0, 3); if (L.length) w.tplan.bosses[0].cards = L.map(q => ({ sp: q.s, tier: clamp(q.t | 0, 0, 9) })); game.toast(`${c.name}, first of the last season, waits for you`, '#ffd23f'); } return r; }; }
{ const base = abBossCards; abBossCards = (m, cards) => { base(m, cards); const H = window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.hero; if (H) { m.label = H.name; m.h = 30; } }; }
{ const base = drawActor; drawActor = (a, now, ...r) => {
  const H = a && a.kind === 'monster' && window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.hero; if (!H || a.label !== H.name || (!a.boss && !(a.scale > 1.5))) return base(a, now, ...r);
  const k = a.dead ? Math.max(0, 1 - (a.t || 0) / 700) : a.alpha == null ? 1 : a.alpha, an = a.dead ? 'idle' : ({ move: 'walk', run: 'walk' })[a.anim] || a.anim || 'idle';
  swShade(a.x, a.y, 15, 5.5, 0.28 * k); ctx.save(); ctx.globalAlpha *= k; if (a.flash > 0 || a.hurtT > 0) ctx.filter = 'brightness(1.7)'; drawPlayerPreview(H.cls, H.look, null, an, a.dir || 0, a.x, a.y - (a.z || 0), 1.45, now); ctx.restore();
}; }

// ---- THE GOLDEN STATUE: last season's first on the goddess statue's own pedestal
let AB_STAT = null;
function abStatuePic(c) {
  const key = c.name + c.cls + JSON.stringify(c.look), im = img(D.objects.img), r = objRec('039', 0); if (AB_STAT && AB_STAT.key === key) return AB_STAT.cv; if (!im || !im.naturalWidth || !r) return null;
  const S = 3, W = 98, H = 105, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const own = ctx, t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
  try { ctx = t.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.scale(S, S); drawPlayerPreview(c.cls, c.look, null, 'idle', 2, W / 2, 80, 1.7, 0, true); } catch (e) { return null; } finally { ctx = own; }
  // the hero as cast gold: their light and dark, mapped onto the statue's own gold ramp
  const g2 = t.getContext('2d'), id = g2.getImageData(0, 0, t.width, t.height), d = id.data, R = [[58, 36, 28], [128, 84, 52], [196, 144, 80], [240, 200, 120], [255, 240, 176]]; let any = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 100) { d[i + 3] = 0; continue; } any++; d[i + 3] = 255; const q = Math.min(3.999, Math.pow((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, 0.75) * 4.2), a = R[q | 0], b = R[(q | 0) + 1], u = Math.round((q % 1) * 3) / 3; for (let k = 0; k < 3; k++) d[i + k] = a[k] + (b[k] - a[k]) * u; }
  if (any < 200) return null; g2.putImageData(id, 0, 0);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, r[0] + 22, r[1] + 74, 54, 31, 22 * S, 74 * S, 54 * S, 31 * S); g.drawImage(t, 0, 0); AB_STAT = { key, cv }; return cv;
}
function abStatue(w, Q, now, say) {
  const c = abLastChamp(), cv = c && abStatuePic(c); if (!cv) return false;
  swShade(Q.x, Q.y - 3, 24, 8); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, Q.x - 49 * 0.85, Q.y - 100 * 0.85, 98 * 0.85, 105 * 0.85); ctx.restore();
  worldTagLate(w, [[c.name, '#ffd23f', 9], [`Sovereign of the Abyss · Floor ${c.n}`, '#ffe9c0', 7], ...say], Q.x, Q.y - 84); return true;
}

// ---- THE TITLES
for (const [id, name, tier, how, prog, pas] of [
  ['absov', 'Sovereign of the Abyss', 4, 'End a season of the Abyss Tower in first place', pr => [(abOf(pr).first || []).length, 1], ['brutal', 'crit', 'vamp', 'hide', 'frenzy']],
  ['abten', 'Knight of the Abyss', 2, 'End a season of the Abyss Tower among the first ten', pr => [(abOf(pr).ten || []).length, 1], ['brutal', 'hide', 'crit']],
]) { const t = { id, name, tier, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }
{ const base = titlePassiveList; if (typeof base !== 'function') console.warn('abyss titles'); }

// ---- SHARING, the roll of the season, and its prizes
function abShare(game, m) {
  const pr = game.profile, T2 = towerOf(pr), n = T2.sn, f = abSeasonBest(pr); if (AB.sharing) return; if (!(f > 0)) { if (m) m.msg = 'Clear a floor this season to join'; return; }
  if (!rankOn(pr)) return; AB.sharing = true; AB.upAt = performance.now() + 600000; const look = Object.assign({}, pr.look || {}); delete look.name; delete look.title;
  rankCall('rank/score', { rid: rankRid(), board: 'ab' + n, name: rkName(pr), cls: rkCls(pr), lv: pr.lv || 1, n: f, playMs: Math.round(pr.playMs || 0), rg: rkRg(pr), look, cards: rkCardsNow(pr) }).then(r => {
    if (!rankOn(pr)) return rankLate(pr); if (r.err) { if (m) m.msg = r.err === 'bad board' ? 'The season board opens with the next server update' : r.err; return; } (T2.sh = T2.sh || {})[n] = f; T2.place = r.place || 0; game.save(); if (m) m.B = {};
  }).catch(() => { if (m) m.msg = 'Could not reach the game server'; }).finally(() => { AB.sharing = false; });
}
function abPrizes(game) {
  const pr = game.profile, T2 = towerOf(pr), n = (T2.due || []).find(q => rsShut(q)); if (n == null || AB.paying || performance.now() < (AB.payAt || 0)) return; AB.paying = true; AB.payAt = performance.now() + 120000;
  rankCall(`rank/score?board=ab${n}&rid=${encodeURIComponent(rankRid())}`).then(r => {
    if (!r || r.err || game.profile !== pr || !(T2.due || []).includes(n)) return; T2.due = T2.due.filter(q => q !== n); const p = r.place || 0, A = abOf(pr), jw = p > 0 && p <= 10 ? AB.pay.ten : p > 0 && p <= 100 ? AB.pay.hundred : 0;
    if (p === 1) A.first = [...(A.first || []), n]; if (p > 0 && p <= 10) A.ten = [...(A.ten || []), n]; A.jw += jw;
    if (jw) sendMail(game, { key: 'ab-' + n, title: `The Abyss: ${rankOrd(p)} place`, from: AB.npc.goddess.name, text: `${rsName(n)} of the Abyss Tower is over, and you ended it in ${rankOrd(p)} place. ${jw} Abyssal Jewel${jw > 1 ? 's are' : ' is'} in your purse already.${p === 1 ? ' You are Sovereign of the Abyss: your golden statue stands on every merchant floor, and your hero guards floor 100 for the whole of the next season.' : p <= 10 ? ' The title Knight of the Abyss is yours.' : ''}` });
    game.save();
  }).catch(() => {}).finally(() => { AB.paying = false; });
}
setInterval(() => { try {
  const g = window.GAME, pr = g && g.profile; if (!pr || g.scene !== 'world') return; abSeasonBest(pr); const T2 = towerOf(pr);
  if (T2.roll != null) { const was = T2.roll, q = (T2.past || []).find(o => o.n === was); delete T2.roll; if (q) { sendMail(g, { key: 'abs-' + T2.sn, title: `The Abyss: ${rsName(T2.sn)}`, from: AB.npc.goddess.name, text: `${rsName(T2.sn)} of the Abyss Tower has begun, and everyone climbs from floor 1 again. You reached floor ${q.b} last time${q.b >= AB.every ? ', and its badge is yours' : ''}. Your shards, Jewels, cards and gear are all still with you, and the Goldsmith can make old Goldspark pieces this season's best.` }); } g.save(); }
  if (AB.shareAt && performance.now() > AB.shareAt) { AB.shareAt = 0; abShare(g); } else if (rankOn(pr) && !AB.shareAt && T2.sb > 0 && (T2.sh || {})[T2.sn] !== T2.sb && !netShared(g) && performance.now() > (AB.upAt || 0)) abShare(g, g.menu && g.menu.type === 'abboard' ? g.menu : null); if ((T2.due || []).length) abPrizes(g);
} catch (e) {} }, 2000);

// ---- THE SEASON BOARD: the first one's statue on the left, the list on the right; ←→ another season
// (2026-12-30: in the tower page's brown and gold look, towermenu.js, and at its very place on the screen: its window, tmuBox, tmuKeys)
function abBoardMenu() { return { type: 'abboard', n: rsNow(), scroll: 0, B: {}, msg: '', back: window.GAME && GAME.menu }; }
const ABB = { x: 28, y: 16, w: 572, h: 322, lx: 206, ly: 78, rw: 382, row: 21, rows: 9, first: { x: 42, y: 54, w: 154, h: 268 } };
const abbBtn = k => ({ share: { x: 474, y: 292, w: 114, h: 28 }, prev: { x: 206, y: 53, w: 28, h: 20 }, next: { x: 392, y: 53, w: 28, h: 20 }, x: { x: 572, y: 27, w: 20, h: 18 } })[k];
function abBoardGet(m) {
  const n = m.n; if (m.B[n]) return m.B[n]; const B = m.B[n] = { state: 'load', top: [] };
  rankCall(`rank/score?board=ab${n}&rid=${encodeURIComponent(rankRid())}`).then(r => { if (r.err) Object.assign(B, { state: 'err', msg: r.err === 'bad board' ? 'The season board opens with the next server update' : r.err }); else { Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0, ch: abChampOk((r.top || [])[0]) }); } }).catch(() => Object.assign(B, { state: 'err', msg: 'The game server can’t be reached' })); return B;
}
MAIN_MENU_UPDATE.abboard = (game, m) => {
  const k = navInput(), B = abBoardGet(m), on = q => { const b = abbBtn(q); return clicked(b.x, b.y, b.w, b.h); };
  if (k.back || on('x')) { mouse.click = false; if (m.back && m.back.type === 'tower') game.openMenu(towerMenu()); else game.menu = null; return; }
  const go = d => { const n = clamp(m.n + d, 0, rsNow()); if (n !== m.n) { m.n = n; m.scroll = 0; m.msg = ''; } mouse.click = false; }; if (k.l || on('prev')) go(-1); if (k.r || on('next')) go(1);
  const most = Math.max(0, B.top.length - ABB.rows); if (k.u) m.scroll--; if (k.d) m.scroll++; if (typeof mouse.wheel === 'number' && mouse.wheel) m.scroll += Math.sign(mouse.wheel);
  if (mouse.click && clicked(ABB.lx, ABB.ly, ABB.rw, ABB.row * ABB.rows)) { m.scroll += mouse.y > ABB.ly + ABB.row * ABB.rows / 2 ? 3 : -3; mouse.click = false; } m.scroll = clamp(m.scroll, 0, most);
  if (m.n === rsNow() && (k.ok || on('share'))) { mouse.click = false; const was = rankOn(game.profile); m.msg = rankSwitch(game, m); if (rankOn(game.profile) !== was) m.B = {}; }
};
MAIN_MENU_DRAW.abboard = (game, m, now) => {
  const pr = game.profile, T2 = towerOf(pr), cur = rsNow(), B = abBoardGet(m), touch = tmuPhone(), { x, y, w, h, lx, ly, rw, row, first: P } = ABB, cream = '#e8dcc0', soft = '#e0d4bc', rx = lx + rw;
  const btn = (q, s, a = 1, size = 9) => { const b = abbBtn(q); ctx.save(); ctx.globalAlpha *= a; tmuBox(b, false, true); text(s, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffe9a8', size); ctx.restore(); };
  ctx.save(); ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH); zWindow(x, y, w, h); goldTitle('SEASONS OF THE ABYSS', x + w / 2, 36, 14, now); btn('x', '✕');
  // the first
  tmuBox(P); const c = B.ch, mid = P.x + P.w / 2; text(m.n === cur ? 'First so far' : 'Sovereign of the Abyss', mid, P.y + 14, '#ffe9a8', 9);
  if (c) { const cv = abStatuePic(c); if (cv) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, mid - 63, P.y + 20, 127, 136); ctx.restore(); } text(c.name, mid, P.y + 170, '#ffd23f', fitSize(c.name, P.w - 14, 11, 7.5)); { const s = `${CLASSES[c.cls].name} · Floor ${fmtN(c.n)}`; text(s, mid, P.y + 185, '#f4ecd8', fitSize(s, P.w - 14, 8.5, 7)); } }
  else text('No one yet', mid, P.y + 92, cream, 9);
  ctx.fillStyle = 'rgba(201,168,90,0.4)'; ctx.fillRect(P.x + 14, P.y + 199, P.w - 28, 1);
  [['1st: golden statue, their hero', 1], ['guards floor 100, gold title', 1], ['2nd to 10th: title, 2 Jewels'], ['11th to 100th: 1 Jewel']].forEach(([s, g], i) => text(s, mid, P.y + 213 + i * 13, g ? '#ffe9a8' : soft, fitSize(s, P.w - 10, 8, 7)));
  // the seasons and the list
  btn('prev', '◀', m.n > 0 ? 1 : 0.35); btn('next', '▶', m.n < cur ? 1 : 0.35); { const s = rsName(m.n) + (m.n ? ` · ${rsMonth(m.n)}` : ''); text(s, 313, 63.5, '#ffe9a8', fitSize(s, 150, 10, 7.5)); }
  { const d = rsDays(cur + 1), s = m.n === cur ? (cur ? `${d} ${d === 1 ? 'day' : 'days'} left` : `Season 1 begins ${rsIn(1)}`) : rsShut(m.n) ? 'Over' : 'Over · prizes soon'; text(s, rx, 63.5, cream, fitSize(s, 160, 8.5, 7), 'right'); }
  if (B.state !== 'ok') text(B.state === 'load' ? 'Loading…' : B.msg, lx + rw / 2, ly + 80, cream, 9); else if (!B.top.length) text(m.n === cur ? 'No one is here yet: be the first' : 'No one was here in this season', lx + rw / 2, ly + 80, cream, 9);
  B.top.slice(m.scroll, m.scroll + ABB.rows).forEach((e, i) => {
    const k = m.scroll + i, ry = ly + i * row, me = B.place === k + 1, md = RG.med[k], cy = ry + 10; tmuBox({ x: lx, y: ry, w: rw, h: row - 2 }, me);
    text(`${k + 1}`, lx + 16, cy, md ? md[2] : soft, md ? 10 : 8.5); rkNameDraw(e, me, lx + 34, cy, 150, 9); text(`${e.cls || ''} · Lv ${e.lv}`, lx + 196, cy, soft, 8, 'left'); text(`Floor ${fmtN(e.n)}`, rx - 8, cy, md ? md[2] : '#f4ecd8', 9, 'right');
  });
  if (B.top.length > ABB.rows) text(`${m.scroll + 1}–${Math.min(B.top.length, m.scroll + ABB.rows)} of ${fmtN(B.n || B.top.length)}${touch ? ' · tap the list to scroll' : ''}`, rx, 276, soft, 7.5, 'right');
  // yours
  const best = m.n === T2.sn ? abSeasonBest(pr) : ((T2.past || []).find(q => q.n === m.n) || {}).b || 0, badges = (T2.past || []).filter(q => q.b >= AB.every).map(q => (q.n ? 'S' + q.n : 'PRE')), lw = m.n === cur ? 260 : rw;
  { const s = best ? `You: Floor ${fmtN(best)}${B.place ? ` · ${rankOrd(B.place)} place` : m.n === cur ? (rankOn(pr) ? ' · goes up by itself soon' : ' · not on the rankings') : ''}` : 'You have not climbed in this season'; text(s, lx + 2, 299, '#f4ecd8', fitSize(s, lw, 10, 7.5), 'left'); }
  { const s = m.msg || (badges.length ? `Badges: ${badges.slice(-8).map(b => '◆' + b).join(' ')}` : `Pass floor ${AB.every} in a season for its badge`); text(s, lx + 2, 313, m.msg ? '#ffe9a8' : soft, fitSize(s, lw, 8, 7), 'left'); }
  if (m.n === cur) btn('share', pr.rankOn == null ? 'Join rankings' : `On rankings: ${rankOn(pr) ? 'yes' : 'no'}`, 1, 9.5);
  tmuKeys(`← → season${B.top.length > ABB.rows ? ' · ↑↓ scroll' : ''}${m.n === cur ? ' · Enter on / off' : ''} · Esc back`); ctx.restore();
};
