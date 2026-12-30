'use strict';
// THE RANKING BOARD (2026-11-27, the user: "add a ranking board: how many days it took to reach the end game"; chose both kinds,
// "if they want to upload the win days with their name they can", and all three finish lines). Pause menu > RANKING.
//   FINISH LINES  story (the Sun Sovereign falls: pr.story.done), lv100 (level MAX_LV), ch6 (Chapter VII, the last chapter:
//                 G8, 2026-11-27, every chapter done, Chapter VI and the Homecoming epilogue both; the id stays 'ch6' so saved
//                 results, this device's list and the server's board, which knows the lines story / lv100 / ch6, still read). Each is written once in pr.finish[line] = { at, days, playMs, est } when first reached:
//                 days = calendar days from the hero's first day (pr.born) to that day, counting both; playMs = play time then.
//   FIRST DAY     pr.born, set when a hero is new; an older hero gets its earliest known play day (pr.playDays, the Holy
//                 Goddess's month start) and is marked est ("about"). A line already reached before this was added is also
//                 marked est: the day is the day it was first seen, so the count is an upper bound.
//   THIS DEVICE   every finish of every hero played here, kept apart from the save (localStorage zch_rank) so it survives a new
//                 game; fastest first.
//   ONLINE        through the game server (tools/serve.py /rank/): a hero who is on the rankings (pr.rankOn, asked once: rankjoin.js), with
//                 the hero's name; one row a hero, the best kept. Nothing is sent before the player says yes.
// (G8: the third line is the last chapter, Chapter VII · Homecoming, with Chapter VI done too; its id stays 'ch6')
const RANK = { lines: ['story', 'lv100', 'ch6'], names: { story: 'The Sun Sovereign', lv100: `Level ${MAX_LV}`, ch6: 'Chapter VII' },
  sub: { story: 'the story’s end', lv100: 'the level cap', ch6: 'every chapter, the Homecoming too' }, col: '#ffd27a', key: 'zch_rank', ridKey: 'zch_rank_id' };
// LIST2 item 10 (2026-11-28): each save slot shares on the online board under its own id (slot 1 keeps 'zch_rank_id', slot 2
// uses 'zch_rank_id_s2', core.js saveSlotTag), so a slot 2 hero no longer replaces slot 1's line. The device list (zch_rank) stays shared.
RANK.ridKey = saveSlotTag(RANK.ridKey);
const rankDayMs = d => d * 864e5 + new Date(d * 864e5).getTimezoneOffset() * 60000;   // (local midnight of day number d, as dayNo counts)
function rankBorn(pr) {
  if (pr.born) return pr.born;
  const P = pr.playDays || {}, days = Object.keys(P).filter(k => /^\d+$/.test(k)).map(Number), cands = [];
  if (days.length) cands.push(rankDayMs(Math.min(...days)));
  if (P._pruned) cands.push(rankDayMs(+P._pruned - 7));
  if (pr.hsStart) cands.push(pr.hsStart);
  const fresh = (pr.playMs || 0) < 10 * 60000 && (pr.lv || 1) <= 2;
  pr.born = fresh || !cands.length ? Date.now() : Math.min(...cands); pr.bornEst = !fresh;
  return pr.born;
}
const rankDays = (pr, at) => Math.max(1, dayNo(at) - dayNo(rankBorn(pr)) + 1);
const rankHeroId = pr => pr.heroId || (pr.heroId = 'h' + Math.round(rankBorn(pr)).toString(36) + (pr.cls || ''));   // (from the hero's first day, so it stays the same even before the save is written)
function rankReached(pr, line) {
  if (line === 'story') return !!(pr.story && pr.story.done);
  if (line === 'lv100') return lvPeak(pr) >= MAX_LV;   // (regression.js: a hero who went back to level 1 reached it)
  // G8: the last story chapter (the last in CHAPTERS, Chapter VI) is complete and so is Chapter VII · Homecoming (homecoming.js)
  if (line === 'ch6') {
    if (typeof CHAPTERS === 'undefined' || !CHAPTERS.length || !pr.story) return false;
    const i = CHAPTERS.length - 1, last = pr.story.ch > i || pr.story.step === -2;
    return last && !!(pr.homecoming && pr.homecoming.step === 'done');
  }
  return false;
}
const rankLocal = () => { try { return JSON.parse(localStorage.getItem(RANK.key) || '[]'); } catch (e) { return []; } };
function rankKeep(pr, line, F) {
  const L = rankLocal().filter(e => !(e.hero === rankHeroId(pr) && e.line === line));
  L.push({ hero: rankHeroId(pr), name: (pr.look && pr.look.name) || 'Hero', cls: (CLASSES[pr.cls] || {}).name || '', line, days: F.days, playMs: F.playMs, at: F.at, est: !!F.est });
  try { localStorage.setItem(RANK.key, JSON.stringify(L.slice(-200))); } catch (e) {}
}
// each second: write a finish line the first time it is reached
function rankTick(game) {
  const pr = game.profile; if (!pr || game.scene !== 'world') return;
  rankBorn(pr); const F = pr.finish = pr.finish || {}, first = !pr.finishSeen; pr.finishSeen = true; let changed = false;
  for (const line of RANK.lines) {
    if (F[line] || !rankReached(pr, line)) continue;
    const at = Date.now(); F[line] = { at, days: rankDays(pr, at), playMs: Math.round(pr.playMs || 0), est: !!pr.bornEst || first };
    rankKeep(pr, line, F[line]); changed = true;
    if (!first) game.toast(`${RANK.names[line]} reached in ${F[line].days} day${F[line].days === 1 ? '' : 's'}! See it on the RANKING board (pause menu)`, RANK.col);
  }
  if (changed) game.save();
}
setInterval(() => { try { if (window.GAME) rankTick(GAME); } catch (e) {} }, 1000);
// the online board
const rankNewRid = () => 'r' + Math.random().toString(36).slice(2) + Date.now().toString(36);
const rankDevRid = () => { try { let r = localStorage.getItem(RANK.ridKey); if (!r) { r = rankNewRid(); localStorage.setItem(RANK.ridKey, r); } return r; } catch (e) { return null; } };
// (2026-12-19, tester: "I pressed it twice and it doesn't update my score, it adds a new entry... add a unique id for a save")
// The id now lives in the save itself (pr.rankId), so a hero keeps one row on every board (the invasion boards too, invRid) on any
// device, slot or after the browser's storage is cleared. A hero who already shared keeps the id this device used for them, so their
// rows stay theirs; a hero who never shared gets a fresh id of their own (no longer the slot's, which a new hero in that slot used to take over).
// ONE ID FOR LIFE (2026-12-30, a player: "My account often disconnects it's record from the rankings", BUILD IT): a copy of a save from
// before the id was made got a new one in every fresh browser (an incognito window, a new phone), and so a second row. The id is now
// worked out from pr.hsStart, the exact moment the save was first seen, which never changes: every copy of a hero gets the same id.
// Rows under an older id (kept in pr.rankId until then, or in pr.rankWas) are handed over by the server first: rankMove.
const RANK_ID = /^[A-Za-z0-9_-]{8,40}$/;
function rankLifeRid(pr) {
  pr.hsStart = pr.hsStart || Date.now(); const s = 'zch-hero-' + pr.hsStart;
  const h = seed => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  return 'k' + h(11) + h(29);
}
const rankRid = () => {
  const pr = typeof GAME === 'object' && GAME && GAME.profile;
  if (!pr) return rankDevRid() || rankNewRid();
  if (RANK_ID.test(pr.rankId || '')) return pr.rankId;
  // (a hero who shared before the id lived in the save: this device's old id is theirs, and its rows move over)
  let dev = null; try { dev = localStorage.getItem(RANK.ridKey); } catch (e) {}
  if (dev && RANK_ID.test(dev) && (Object.keys(pr.rankShared || {}).length || (pr.pact && pr.pact.share))) pr.rankWas = [dev];
  pr.rankId = rankLifeRid(pr);
  try { if (GAME.save) GAME.save(); } catch (e) {}
  return pr.rankId;
};
// an older id's rows go to the id for life, on every board at once. Until the server has done it the older id stays in use, so nothing
// is ever shared into a second row; a server that can't do it yet, or can't be reached, is asked again after a while.
const RANK_MV = { busy: null, wait: 0 };
function rankMove(pr) {
  if (!pr) return Promise.resolve(); if (RANK_MV.busy) return RANK_MV.busy;
  const now = rankRid(), life = rankLifeRid(pr), was = [...new Set([...(pr.rankWas || []), now])].filter(r => r !== life && RANK_ID.test(r)).slice(0, 6);
  if (GAME.profile !== pr || !was.length || Date.now() < RANK_MV.wait) return Promise.resolve();
  return RANK_MV.busy = rankCall('rank/move', { rid: life, was }).then(r => {
    if (!r || !r.ok) { RANK_MV.wait = Date.now() + 600000; return; }
    pr.rankId = life; delete pr.rankWas; if (GAME.profile === pr) GAME.save();
  }).catch(() => { RANK_MV.wait = Date.now() + 60000; }).finally(() => { RANK_MV.busy = null; });
}
async function rankCall(path, body) {
  const r = await fetch(typeof srvUrl === 'function' ? srvUrl(path) : path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 400) throw new Error('http ' + r.status); return r.json();
}
// THE SCREEN (2026-11-27, the user: "the menu for ranking looks flat"; "it's online and use the magic circuit effect"; "add a globe
// being projected"; BUILD IT to the mock-up). Online first: a globe of light projected from a crystal on a stone-and-gold
// dais at the left (it turns slowly; a pin for each hunter who shared, the top three in gold, silver and bronze), circuit
// lines (deckcircuit.js dcVein) from its edge to the top three, raised plates with medals for the list on the right, the
// three finish lines as pills at the top, and YOUR HERO in a sunken panel at the bottom with the SHARE button. If the game
// server can't be reached, the list shows the heroes played on this device instead. Text follows the readable-text rule:
// 7.5 px or more, near-white, on dark backings over the background.
// THE INVASION BOARDS (2026-12-07, the user: "add the invasion ranking into global ranking also"): two more pills after the three
// finish lines, DEFENDERS and INVADERS, the same top 10s as the invasion RECORDS (invasion.js INV_BOARDS, tools/serve.py
// /invboard/list?by=def|inv). SHARE here is the invasion's own one choice (pr.pact.share, invBoardPost); taking a hero off the
// boards stays in the invasion RECORDS. RG.inv[m.line - 3] is the board while m.line >= 3.
// FOUR GROUPS (2026-12-12, a player: "the first 3 leaderboard categories have quite a bit of overlap", asking for Ascension, card
// collection, Tower and PvP, and that new ones shouldn't "overload the leaderboard screen"; the user picked mock-up B, BUILD IT).
// Four group pills at the top, JOURNEY · POWER · COLLECTION · HUNTERS, and under a group with more than one board a small row of
// chips for its boards, so a new board joins a group's row and the top never grows:
//   JOURNEY     the three finish lines as one board (tools/serve.py /rank/journey): each hero's days to the Sun Sovereign, level
//               100 and Chapter VII as three stamps, ranked by how many are reached, then the days to the last of them. One SHARE
//               sends all the lines reached (the saved results and the old per-line boards still read).
//   POWER       Ascension (pr.asc.lv), Tower (pr.tower.best), Arena (pr.pvp best RP, against CPU rivals): /rank/score
//   COLLECTION  the Monster Book (book.js pr.book pages out of every species): /rank/score board=book
//               and Farming (2026-12-25, the user: "add farming level to ranking"): the Farm Level, pr.farmer.lv, board=farm
//   HUNTERS     Invaders and Defenders, the invasion boards as before (invasion.js INV_BOARDS, /invboard/)
// A score board's SHARE sends your number as it is now; SHARE AGAIN sends a newer one. ←→ (or Q / E) change the group, Tab the board.
const RK_GROUPS = [{ name: 'Journey', boards: ['journey'] }, { name: 'Power', boards: ['asc', 'tower', 'arena', 'combo', 'dummy', 'rdmg', 'rtime4'] }, { name: 'Collection', boards: ['book', 'farm'] }, { name: 'Hunters', boards: ['inv', 'def'] }];
const rkBookTot = () => typeof mbookList === 'function' ? mbookList().length : 0;
const rkBookPages = pr => typeof mbookList === 'function' && pr && pr.book ? mbookList().filter(sp => pr.book[sp]).length : 0;
// THE THREE CARDS OF A DAMAGE RECORD (2026-12-25, the user: "for any damage in ranking can see the 3 cards they used to do that damage"):
// the cards in Q, E and R, written down when a Combo or Raid Damage record is set (pr.comboCards, pr.oraid.dmgCards), shared with the number
// and shown small on its row; a tap on the row (or C) shows them big. As { s: species, t: rank, u: 1 if Sunforged, f: a merged card's parts }.
// A record from before this has none. (2026-12-26, the user pressed SHARE and no cards came: such a record is shared with the cards held
// at that moment, marked cn and called 'cards now' on the board, until the record is beaten: rkCardsSend.)
function rkCardsSend(pr, K) {
  if (!K.cards) return {}; const own = K.cards(pr); if (rkCardsOf({ cards: own }).length) return { cards: own };
  const L = rkCardsNow(pr); return rkCardsOf({ cards: L }).length ? { cards: L, cn: 1 } : {};
}
function rkCardsNow(pr) {
  const by = new Map((pr.cards || []).map(c => [c.uid, c])), one = c => ({ s: c.sp, t: c.tier || 0, ...(c.sun ? { u: 1 } : {}) }), flat = c => c.fusion ? c.fusion.flatMap(flat) : [c];
  return (pr.spells || []).slice(0, 3).map(u => by.get(u)).filter(Boolean).map(c => c.fusion ? { s: cardIconSpecies(c), t: c.tier || 0, f: flat(c).slice(0, 6).map(one) } : one(c));
}
// back into cards to draw (one this game does not know, from a newer game, is left out); kept on the row
function rkCardsOf(e) {
  if (!e) return []; if (e._cards) return e._cards; const ok = q => q && typeof q.s === 'string' && Object.prototype.hasOwnProperty.call(SPECIES, q.s) && !!(SPECIES[q.s].spell && ARCH[SPECIES[q.s].spell.a] && (SPECIES[q.s].sig || SPECIES[q.s].sigs)), tier = q => clamp(Math.round(+q.t || 0), 0, 9), one = (q, i) => ({ uid: 'rk' + i + q.s, sp: q.s, tier: tier(q), ...(q.u ? { sun: true } : {}) });
  const L = (Array.isArray(e.cards) ? e.cards : []).slice(0, 3).map((q, i) => { if (!ok(q)) return null; if (!Array.isArray(q.f)) return one(q, i); const P = q.f.filter(ok).map(one); return P.length > 1 ? { ...fuseCards(P), uid: 'rkf' + i, tier: tier(q) } : one(q, i); }).filter(Boolean);
  Object.defineProperty(e, '_cards', { value: L, enumerable: false }); return L;
}
const RK_BOARDS = {
  journey: { chip: 'Journey', sub: 'Days to the story’s end, level 100 and Chapter VII' },
  asc: { chip: 'Ascension', sub: `Ascension levels earned past level ${MAX_LV}`, mine: pr => (pr.asc && pr.asc.lv) || 0, fmt: n => `Ascension ${n}`, need: `Earn an Ascension level past level ${MAX_LV} to join` },
  tower: { chip: 'Tower', sub: 'The highest Abyss Tower floor cleared', mine: pr => (pr.tower && pr.tower.best) || 0, fmt: n => `Floor ${n}`, need: 'Clear a floor of the Abyss Tower to join' },
  arena: { chip: 'Arena', sub: 'The best Ranked Arena points, against CPU rivals', mine: pr => pr.pvp ? Math.max(pr.pvp.best || 0, pr.pvp.rp || 0) : 0, fmt: n => `${n} RP`, need: 'Win a Ranked Arena match to join' },
  // (2026-12-25: the TOTAL DAMAGE counter's best, dmgfont.js comboBestTick)
  combo: { chip: 'Combo', sub: 'The most damage in one combo, up to a 3 second rest', mine: pr => pr.comboBest || 0, cards: pr => pr.comboCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Land a few hits in a row to join' },
  // (2026-12-28, the user: "add training dummy to its own ranking": the tower's ten second test, towerfit.js fitTick)
  dummy: { chip: 'Dummy', sub: 'The most damage to the dummy in 10 seconds', mine: pr => pr.fitBest || 0, cards: pr => pr.fitCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Take the tower’s 10 second dummy test to join' },
  // (2026-12-22, raid update item 9: the online raid's two boards; rtime ranks the lowest time first, tools/serve.py SCORE_LOW)
  rdmg: { chip: 'Raid Damage', sub: 'The most damage dealt in one online raid fight', mine: pr => (pr.oraid && pr.oraid.dmg) || 0, cards: pr => pr.oraid && pr.oraid.dmgCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Fight the Ashen Behemoth in an online raid to join' },
  // (rtime4, 2026-12-23: the boss has four times the health, so its clear times are a board of their own; the old one is kept, unshown)
  rtime4: { low: true, chip: 'Fastest Raid', sub: 'The fastest online raid clear', mine: pr => (pr.oraid && typeof orState === 'function' && orState(pr).best) || 0, fmt: n => typeof orFmt === 'function' ? orFmt(n) : `${Math.round(n / 1000)} s`, need: 'Clear an online raid to join' },
  book: { chip: 'Monster Book', sub: 'Monster Book pages: every species defeated', mine: pr => rkBookPages(pr), tot: rkBookTot, fmt: (n, t) => t ? `${n} / ${t}` : `${n} pages`, need: 'Defeat a monster to fill your first page' },
  farm: { chip: 'Farming', sub: 'The highest Farm Level', mine: pr => pr.farmer && pr.farmer.lv > 1 ? pr.farmer.lv : 0, fmt: n => `Farm Lv ${n}`, need: 'Reach Farm Level 2 to join' },
  inv: { chip: 'Invaders', sub: 'The most successful invasions of other worlds', inv: true },
  def: { chip: 'Defenders', sub: 'The most living invaders defeated in their own world', inv: true },
};
const RK_STAMP = { story: 'Sun', lv100: `Lv${MAX_LV}`, ch6: 'VII' };
const RG = { holo: 0.65, sphere: 0.766, tone: null, gx: 150, gy: 132, R: 60, pt: 248, lx: 300, lw: 318, ly: 48, lyChips: 60, lb: 288, land: null, crystal: 0,
  pills: [0, 1, 2, 3].map(i => ({ x: 300 + i * 81, y: 22, w: 75, h: 16 })), chipY: 41, chipH: 13,
  share: { x: 506, y: 306, w: 100, h: 20 },
  med: [['#ffe08a', '#9a6a10', '#ffd27a'], ['#f0f2fa', '#6a6e80', '#d8dcf0'], ['#f0b888', '#7a4220', '#e0a878']] };
let rankMenu = () => ({ type: 'rank', g: 0, sub: {}, scroll: 0, J: null, S: {}, inv: {}, busy: false, msg: '' });
const rankBoard = m => { const G = RK_GROUPS[m.g] || RK_GROUPS[0]; return G.boards[Math.min(G.boards.length - 1, m.sub[m.g] || 0)]; };
const rankInvBy = m => { const b = rankBoard(m); return RK_BOARDS[b].inv ? b : null; };
const rankListTop = m => RK_GROUPS[m.g].boards.length > 1 ? RG.lyChips : RG.ly;
// (the journey's list stops a little higher: its stamps' key sits under it, beside the scroll count)
const rankListBot = m => rankBoard(m) === 'journey' ? RG.lb - 5 : RG.lb;
// the chips under the group pills, right-aligned under them
function rankChips(m) {
  const G0 = RK_GROUPS[m.g]; if (G0.boards.length < 2) return [];
  // (few: the seasons, rankseason.js, a window of that many chips around the one shown)
  const f0 = G0.few && G0.boards.length > G0.few ? clamp((m.sub[m.g] || 0) - (G0.few >> 1), 0, G0.boards.length - G0.few) : 0, G = G0.few ? { boards: G0.boards.slice(f0, f0 + G0.few) } : G0;
  // (a row too wide for the list's width sits closer together, so it never covers the words under the title)
  const tw = G.boards.map(b => textW(RK_BOARDS[b].chip, 7.5)), N = tw.length, room = RG.lw - tw.reduce((a, b) => a + b, 0), wide = room >= N * 14 + (N - 1) * 4, gap = wide ? 4 : 3, ws = tw.map(w => w + (wide ? 14 : Math.max(5, (room - (N - 1) * 3) / N))); let x = RG.lx + RG.lw - ws.reduce((a, b) => a + b, 0) - gap * (ws.length - 1);
  return G.boards.map((b, i) => { const r = { b, i: i + f0, x, y: RG.chipY, w: ws[i], h: RG.chipH }; x += ws[i] + gap; return r; });
}
const rankFmtTime = ms => { const h = Math.floor((ms || 0) / 3600000), m = Math.floor((ms || 0) / 60000) % 60; return h ? `${h}h ${m}m` : `${m}m`; };
const rankOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const rkName = pr => (pr.look && pr.look.name) || 'Hero';
const rkCls = pr => (CLASSES[pr.cls] || {}).name || '';
const rkRg = pr => (pr.regress && pr.regress.n) || undefined;   // (raid update item 10: a regressed hero's name shows in pearl on the boards)
// a row's name: plain white, or in pearl for a hero who has regressed (pearl.js), then (you); shrunk to fit its room
function rkNameDraw(e, me, x, y, room, big) {
  let nm = e.name || 'Hero'; const you = me ? '  (you)' : '', pearl = e.rg && typeof pearlName === 'function';
  // (a name too long for its room even at the smallest size ends in …)
  { const wide = s => (pearl ? pearlW(s, 7.5, e.rg) : textW(s, 7.5)) + (you ? textW(you, 7.5) : 0) > room; if (wide(nm)) { while (nm.length > 3 && wide(nm + '…')) nm = nm.slice(0, -1); nm = nm.trimEnd() + '…'; } }
  if (!pearl) { const s = nm + you; text(s, x, y, '#ffffff', fitSize(s, room, big, 7.5), 'left'); return; }
  let z = big; while (z > 7.5 && pearlW(nm, z, e.rg) + (you ? textW(you, z) : 0) > room) z -= 0.25;
  const w = pearlName(nm, x, y, z, e.rg, 'left'); if (you) text(you, x + w, y, '#ffffff', z, 'left');
}
// a journey's order: most lines reached, then the days to the last of them, then play time (the server's rank_journey)
const rkJourneyKey = e => { const d = RANK.lines.filter(l => e[l]).map(l => e[l].days); return [-d.length, d.length ? Math.max(...d) : 0, e.playMs || 0]; };
const rkCmp = (a, b) => { const A = rkJourneyKey(a), B = rkJourneyKey(b); return A[0] - B[0] || A[1] - B[1] || A[2] - B[2]; };
// this device's heroes, as journeys (when the game server can't be reached)
function rankLocalJourneys() {
  const H = {};
  for (const e of rankLocal()) { const j = H[e.hero] = H[e.hero] || { hero: e.hero, name: e.name, cls: e.cls, playMs: 0 }; j[e.line] = { days: e.days, est: !!e.est }; j.playMs = Math.max(j.playMs, e.playMs || 0); }
  return Object.values(H).sort(rkCmp);
}
// the rows to show
function rankData(game, m) {
  const b = rankBoard(m);
  if (RK_BOARDS[b].inv) { const B = m.inv[b]; if (!B || B.state === 'load') return null;
    return { rows: B.top || [], n: B.n || 0, online: true, inv: b, place: B.place || 0, err: B.state === 'ok' ? '' : B.msg || 'The board could not be reached' }; }
  const B = b === 'journey' ? m.J : m.S[b]; if (!B || B.state === 'load') return null;
  if (b === 'journey' && B.state !== 'ok') { const rows = rankLocalJourneys(); return { rows, n: rows.length, online: false, place: 0, err: '' }; }
  return { rows: B.top || [], n: B.n || 0, online: true, tall: !!RK_BOARDS[b].cards, place: B.place || 0, err: B.state === 'ok' ? '' : B.msg || 'The board could not be reached' };
}
function rankIsMe(game, m, e, D, i) {
  const pr = game.profile;
  if (D.inv) return !!(D.place && D.place === i + 1 && invPr(pr).share);
  if (!D.online) return e.hero === rankHeroId(pr);
  return !!D.place && D.place === i + 1;
}
function rankLoad(m, b) {
  const into = B => { if (b === 'journey') m.J = B; else m.S[b] = B; }, B = { state: 'load', top: [] }; into(B);
  const path = () => b === 'journey' ? `rank/journey?rid=${encodeURIComponent(rankRid())}` : `rank/score?board=${b}&rid=${encodeURIComponent(rankRid())}`;
  const pr = GAME.profile, get = () => rankCall(path());
  // (on the rankings: a newer record, or a row that isn't there, goes up by itself first)
  rankMove(pr).then(get).then(r => (r.err || !rankAutoNeed(pr, b, !r.place) ? r : rankPost(GAME, pr, b).then(get, () => r))).then(r => { if (r.err) Object.assign(B, { state: 'err', msg: r.err === 'bad board' ? 'This board opens with the next server update' : r.err }); else Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0 }); })
    .catch(() => Object.assign(B, { state: 'err', msg: 'The game server can’t be reached' }));
}
// what hero pr has to share on board b: [path, body], or the words saying why not
function rankBody(pr, b) {
  if (b === 'journey') {
    const F = pr.finish || {}, lines = {}; for (const l of RANK.lines) if (F[l]) lines[l] = { days: F[l].days, playMs: F[l].playMs, est: !!F[l].est };
    if (!Object.keys(lines).length) return 'Reach the Sun Sovereign, level 100 or Chapter VII first';
    return ['rank/journey', { rid: rankRid(), name: rkName(pr), cls: rkCls(pr), lines, rg: rkRg(pr) }];
  } else {
    const K = RK_BOARDS[b], n = K.mine(pr); if (!n) return K.need; if (K.shut && K.shut()) return 'This season is over';
    return ['rank/score', { rid: rankRid(), board: b, name: rkName(pr), cls: rkCls(pr), lv: pr.lv || 1, n, tot: K.tot ? K.tot() : undefined, playMs: Math.round(pr.playMs || 0), rg: rkRg(pr), ...rkCardsSend(pr, K) }];
  }
}
// sends it (after any older id's rows have moved over) and notes in the save what was sent; rejects when the server can't be reached
function rankPost(game, pr, b) {
  return rankMove(pr).then(() => {
    if (!rankOn(pr)) return { err: 'Not on the rankings' };
    const body = game.profile === pr ? rankBody(pr, b) : 'Another hero is playing'; if (typeof body === 'string') return { err: body };
    RANK_AUTO.at = Date.now(); const key = rankAutoKey(pr, b);
    RANK_AUTO.sent[b] = Date.now();
    return rankCall(...body).then(r => { const wait = r.err && /^(Slow down|That is a lot|The board is waking)/.test(r.err); if (r.err ? r.err === 'bad board' : !(r.skipped || []).length) RANK_AUTO.tried[b] = key; RANK_AUTO.why[b] = r.err && !wait && r.err !== 'bad board' ? (r.err === 'bad entry' ? 'The server could not read this result' : r.err) : ''; if (!rankOn(pr)) { rankLate(pr); return { err: 'Not on the rankings' }; } if (r.err) return r; const left = r.left = Array.isArray(r.skipped) ? r.skipped : [];   // (journey results it left out: the good ones went up)
    pr.rankShared = pr.rankShared || {}; pr.rankPlace = pr.rankPlace || {};
    if (b === 'journey') { for (const l of Object.keys(body[1].lines)) if (!left.includes(l)) pr.rankShared[l] = true; } else pr.rankShared[b] = body[1].n;
    pr.rankPlace[b] = r.place; if (game.profile === pr) game.save(); return r; });
  });
}
// THE BOARDS KEEP UP BY THEMSELVES (2026-12-30): for a hero on the rankings (pr.rankOn, rankjoin.js) every record goes up without a press: when
// you open that board, and while you play: about a minute after it is made, one board at a time (first: ms between boards that have nothing of
// yours yet; every: between the others), and the same board at most every ten minutes (again), for a record that keeps growing.
// (netShared, not game.net: the pact keeps an empty room open by default, and that is no company)
const RANK_AUTO = { every: 60000, first: 10000, again: 600000, at: 0, tried: {}, sent: {}, why: {}, hero: null };
const rkInvKey = pr => { const P = invPr(pr); return P.defLive || P.wins ? `${P.defLive || 0}/${P.wins || 0}` : ''; };   // (the two hunter boards go up together, as 'inv')
const rankAutoKey = (pr, b) => pr.rankId + ':' + (RK_BOARDS[b].inv ? rkInvKey(pr) : b === 'journey' ? RANK.lines.filter(l => (pr.finish || {})[l]).join() : RK_BOARDS[b].mine(pr));
// is there something to send? gone: the board has no row of this hero's. A number the server took is sent once only; one it turned down
// (too little play time yet, a crowded minute) is tried again later (again)
function rankAutoNeed(pr, b, gone) {
  const K = RK_BOARDS[b]; if (!pr || !K || !rankOn(pr) || netShared(GAME) || GAME.profile !== pr) return false;
  if (RANK_AUTO.hero !== pr) { Object.assign(RANK_AUTO, { hero: pr, tried: {}, sent: {}, why: {} }); }
  if (K.inv) { const s = rkInvKey(pr); return b === 'inv' && !!s && invServer() && RANK_AUTO.tried[b] !== rankAutoKey(pr, b) && (gone || (pr.rankShared || {}).inv !== s); }
  if (b !== 'journey' && !K.mine(pr)) return false;
  if ((K.shut && K.shut()) || RANK_AUTO.tried[b] === rankAutoKey(pr, b)) return false; if (gone) return true;
  const S = pr.rankShared || {}; if (b === 'journey') return RANK.lines.some(l => (pr.finish || {})[l] && !S[l]);
  const n = K.mine(pr); return !!n && (typeof S[b] !== 'number' || (K.low ? n < S[b] : n > S[b]));
}
setInterval(() => { try {
  const g = window.GAME, pr = g && g.profile; if (!pr || netShared(g) || document.hidden || g.scene === 'title') return;
  if (!rankOn(pr)) return; const now = Date.now(), A = RANK_AUTO;
  if (!A.at) { A.at = now - A.every + 15000; return; }   // (the first look a quarter of a minute into play)
  if (now - A.at < A.first || RANK_MV.busy) return;
  const S = pr.rankShared || {}, L = RK_GROUPS.flatMap(G => G.boards).filter(q => rankAutoNeed(pr, q) && now - (A.sent[q] || 0) > A.again), b = L.find(q => !rankShared(pr, q)) || L[0];
  if (b && (!rankShared(pr, b) || now - A.at >= A.every)) { if (RK_BOARDS[b].inv) rankInvPost(g).catch(() => {}); else rankPost(g, pr, b).catch(() => {}); }
  else if (now - A.at >= A.every) { A.at = now; rankMove(pr); }
} catch (e) {} }, 5000);
// both hunter boards in one post
function rankInvPost(game) {
  const pr = game.profile; return rankMove(pr).then(() => new Promise((ok, no) => {
    if (game.profile !== pr || !rankOn(pr)) return ok(); const s = rkInvKey(pr), key = rankAutoKey(pr, 'inv'), A = RANK_AUTO; A.at = A.sent.inv = Date.now(); invPr(pr).share = true;
    invBoardPost(game, () => { A.tried.inv = key; A.why.inv = ''; if (!rankOn(pr)) rankLate(pr); else (pr.rankShared = pr.rankShared || {}).inv = s; if (game.profile === pr) game.save(); ok(); }, e => { if (/kinder/.test(e)) A.why.inv = e; if (!rankOn(pr)) rankLate(pr); no(new Error(e)); });
  }));
}
// the screen's button: on or off the rankings, for every board (rankjoin.js rankSwitch)
function rankPress(game, m) {
  const was = rankOn(game.profile); m.msg = rankSwitch(game, m);
  if (rankOn(game.profile) !== was) { m.S = {}; m.J = null; m.inv = {}; }
}
// has this hero shared on board b (for the journey: any of its lines)?
const rankShared = (pr, b) => { const S = pr.rankShared || {}; return b === 'journey' ? RANK.lines.some(l => S[l]) : !!S[b]; };
function rankInvLoad(m, by) {
  if (typeof invServer !== 'function' || !invServer()) { m.inv[by] = { state: 'off', top: [], msg: 'The hunter boards need a game server' }; return; }
  const B = m.inv[by] = { state: 'load', top: [] };
  invBoardCall(`invboard/list?by=${by}&rid=${encodeURIComponent(invRid())}`).then(r => r.place || !rankAutoNeed(GAME.profile, 'inv', true) ? r : rankInvPost(GAME).then(() => invBoardCall(`invboard/list?by=${by}&rid=${encodeURIComponent(invRid())}`)).catch(() => r)).then(r => { if (m.inv[by] === B) Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0 }); })
    .catch(e => { if (m.inv[by] === B) Object.assign(B, { state: 'err', msg: String(e.message || e) }); });
}
// (2026-12-07, the user: "Yes, fix it": on a phone the touch BACK button, touch.js, stood over SHARE's right end. With touch on,
// SHARE narrows a little and slides left to clear BACK and OK, measured from the buttons themselves twice a second; the line beside it shrinks to fit.)
function rgShareRect() {
  const B = RG.share; if (typeof TOUCH === 'undefined' || !TOUCH.on) return B;
  const now = performance.now(); if (RG.shareR && now - RG.shareAt < 500) return RG.shareR;
  RG.shareAt = now; let x = B.x, w = B.w;
  try {
    const c = document.querySelector('canvas').getBoundingClientRect(), k = c.width / VW;
    for (const e of document.querySelectorAll('#tc .b')) {
      const t = e.textContent.trim(); if (t !== 'BACK' && t !== 'OK') continue;
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      const L = (r.left - c.left) / k, T = (r.top - c.top) / k, Bo = (r.bottom - c.top) / k;
      if (T < B.y + B.h + 2 && Bo > B.y - 2 && L < x + w + 4) { w = 84; x = Math.min(x, L - 6 - w); }
    }
  } catch (e) {}
  return (RG.shareR = { ...B, x: Math.max(RG.lx + 150, x), w });
}
// a line beside SHARE that fits its room at 7 px at the least (touch uses large text): first the part before a " · ", then
// "to join the board" becomes "to join", then cut with … (rgLine draws it)
function rgFitText(s, room) {
  if (textW(s, 7) <= room) return s;
  if (s.includes(' · ')) { const a = s.split(' · ')[0]; if (textW(a, 7) <= room) return a; s = a; }
  if (s.endsWith(' the board') && textW(s.slice(0, -10), 7) <= room) return s.slice(0, -10);
  while (s.length > 4 && textW(s + '…', 7) > room) s = s.slice(0, -1);
  return s + '…';
}
function rgLine(s, x, y, room) { const t = rgFitText(s, room); text(t, x, y, '#ffffff', fitSize(t, room, 8, 7), 'left'); }
// the rows' places on screen: the top three taller (every row on a damage board, for its cards), then as many as fit, from the scroll
function rankLayout(D, scroll, ly = RG.ly, lb = RG.lb) {
  const out = []; let y = ly;
  for (let i = scroll; D && i < D.rows.length; i++) { const h = i < 3 || D.tall ? 30 : 23; if (y + h > lb) break; out.push({ i, y, h }); y += h + 5; }
  return out;
}
// the window with a row's three cards: a tap on the row or C opens it; ←→ go to the next hunter who has some; anything else closes it
const RKC = { x: VW / 2 - 232, y: 46, w: 464, h: 262, cw: 112, ch: 168, cy: 88 };
const rkcArrow = d => ({ x: d < 0 ? RKC.x + 8 : RKC.x + RKC.w - 32, y: RKC.y + 112, w: 24, h: 34 });
const rkcClose = () => ({ x: RKC.x + RKC.w - 30, y: RKC.y + 7, w: 22, h: 20 });
function rkcStep(D, i, d) { for (let k = i + d; k >= 0 && k < D.rows.length; k += d) if (rkCardsOf(D.rows[k]).length) return k; return -1; }
// the row it shows: a place on the board, or 'me' for this hero's own record (the YOUR HERO panel), shared or not
function rkcRow(game, m, D) { if (m.show !== 'me') return D && D.rows[m.show]; const pr = game.profile, K = RK_BOARDS[rankBoard(m)]; return K.cards ? { name: rkName(pr), rg: rkRg(pr), n: K.mine(pr), ...rkCardsSend(pr, K) } : null; }
function updateRankCards(game, m, D, k) {
  const e = rkcRow(game, m, D); if (!e) { m.show = null; return; }
  if (m.show !== 'me') for (const d of [-1, 1]) { const A = rkcArrow(d); if ((d < 0 ? k.l || k.u : k.r || k.d) || clicked(A.x, A.y, A.w, A.h)) { const n = rkcStep(D, m.show, d); if (n >= 0) m.show = n; return; } }
  const X = rkcClose(); if (k.back || k.ok || hit('KeyC') || clicked(X.x, X.y, X.w, X.h) || (clicked(0, 0, VW, VH) && !clicked(RKC.x, RKC.y, RKC.w, RKC.h))) m.show = null;
}
function drawRankCards(game, m, D, now) {
  const e = rkcRow(game, m, D), own = m.show === 'me'; if (!e) return; const K = RK_BOARDS[rankBoard(m)], L = rkCardsOf(e), { x, y, w, h, cw, ch, cy } = RKC, cx = x + w / 2, gap = 14, x0 = cx - (L.length * cw + (L.length - 1) * gap) / 2;
  ctx.fillStyle = 'rgba(4,3,10,0.78)'; ctx.fillRect(0, 0, VW, VH); rgPlate(x, y, w, h, '#ffd27a', '#2e2648', '#120f22');
  const s = `${own ? 'Your record' : rankOrd(m.show + 1)} · ${K.fmt(e.n || 0)}${e.cn ? ` · cards ${own ? 'you hold now' : 'held when shared'}, not at the record` : ''}`; rkNameDraw(e, own || rankIsMe(game, m, e, D, m.show), x + 16, y + 15, w - 60, 11); text(s, x + 16, y + 30, '#ffd27a', fitSize(s, w - 60, 9.5, 7.5), 'left');
  L.forEach((c, i) => { const X = x0 + i * (cw + gap); drawCardFront(c, X, cy, cw, ch, now, { detail: true }); const N = cardName(c); text(N, X + cw / 2, cy + ch + 11, '#ffffff', fitSize(N, cw + gap - 4, 9, 7)); text(`Rank ${RANKS[c.tier]}`, X + cw / 2, cy + ch + 23, '#ffe8a0', 8); });
  if (!own) for (const d of [-1, 1]) if (rkcStep(D, m.show, d) >= 0) { const A = rkcArrow(d); rgPlate(A.x, A.y, A.w, A.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text(d < 0 ? '◀' : '▶', A.x + A.w / 2, A.y + A.h / 2 + 0.5, '#ffffff', 10); }
  const X = rkcClose(); rgPlate(X.x, X.y, X.w, X.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text('✕', X.x + X.w / 2, X.y + X.h / 2 + 0.5, '#ffffff', 9);
}
function updateRank(game, m) {
  const k = navInput(); if (m.show != null) { updateRankCards(game, m, rankData(game, m), k); return; } if (k.back) { game.closeMenu(); return; }
  const to = (g, s) => { s = s || 0; if (g !== m.g || s !== (m.sub[g] || 0)) { m.g = g; m.sub[g] = s; m.scroll = 0; m.msg = ''; m.show = null; } };
  const NG = RK_GROUPS.length, cur = m.sub[m.g] || 0;
  if (k.l || hit('KeyQ')) to((m.g + NG - 1) % NG, m.sub[(m.g + NG - 1) % NG]);
  if (k.r || hit('KeyE')) to((m.g + 1) % NG, m.sub[(m.g + 1) % NG]);
  // (Tab walks every board: the next one in the group, then on to the next group)
  if (hit('Tab')) { if (cur + 1 < RK_GROUPS[m.g].boards.length) to(m.g, cur + 1); else to((m.g + 1) % NG, 0); }
  RG.pills.forEach((P, i) => { if (clicked(P.x, P.y, P.w, P.h)) to(i, m.sub[i]); });
  for (const C of rankChips(m)) if (clicked(C.x, C.y, C.w, C.h)) to(m.g, C.i);
  const b = rankBoard(m);
  if (RK_BOARDS[b].inv) { if (!m.inv[b]) rankInvLoad(m, b); }
  else if (!(b === 'journey' ? m.J : m.S[b])) rankLoad(m, b);
  const D = rankData(game, m), n = D ? D.rows.length : 0, fit = rankLayout(D, m.scroll, rankListTop(m), rankListBot(m)).length;
  if (k.u) m.scroll = Math.max(0, m.scroll - 1); if (k.d && m.scroll + fit < n) m.scroll++;
  if (RK_BOARDS[b].cards && D) {
    const L = rankLayout(D, m.scroll, rankListTop(m), rankListBot(m)), q = L.find(({ i, y, h }) => rkCardsOf(D.rows[i]).length && (clicked(RG.lx, y, RG.lw, h) || hit('KeyC'))); if (q) { m.show = q.i; return; }
  }
  const B = rgShareRect(); if (RK_BOARDS[b].cards && clicked(RG.lx, 296, B.x - 6 - RG.lx, 40) && RK_BOARDS[b].mine(game.profile) && rkCardsOf(rkCardsSend(game.profile, RK_BOARDS[b])).length) { m.show = 'me'; return; } if (clicked(B.x, B.y, B.w, B.h) || k.ok) rankPress(game, m);
}
// ---- drawing
function rgBack(now) {
  const g = ctx.createRadialGradient(VW * 0.25, VH * 0.42, 10, VW * 0.5, VH * 0.5, VW * 0.8);
  g.addColorStop(0, '#221c40'); g.addColorStop(0.55, '#0f0c20'); g.addColorStop(1, '#05040a'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.strokeStyle = 'rgba(150,130,230,0.055)'; ctx.lineWidth = 0.6; const R = 12, hw = R * Math.sqrt(3);
  for (let row = 0, y = 0; y < VH + R; row++, y += R * 1.5) for (let x = (row % 2 ? hw / 2 : 0); x < VW + hw; x += hw) {
    ctx.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  const r = seededRng(909);
  for (let n = 0; n < 7; n++) {
    let x = 20 + r() * (VW - 40), y = 20 + r() * (VH - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(18, Math.min(VW - 18, x + (r() - 0.5) * 160)); else y = Math.max(18, Math.min(VH - 18, y + (r() - 0.5) * 120)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    ctx.strokeStyle = 'rgba(140,120,230,0.13)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,150,255,0.28)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(170,150,255,0.45)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(a - 1.5, b - 1.5, 3, 3);
    if (n % 2 === 0) { const [a, b] = heartAlong(pts, ((now / 6000) + n * 0.31) % 1); ctx.fillStyle = 'rgba(230,220,255,0.8)'; ctx.beginPath(); ctx.arc(a, b, 1.1, 0, 7); ctx.fill(); }
  }
  const x = 10, y = 10, w = VW - 20, h = VH - 20;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3; rrect(ctx, x, y, w, h, 8); ctx.stroke();
  const fg = ctx.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, '#f0d28a'); fg.addColorStop(0.5, '#a07a30'); fg.addColorStop(1, '#e0bc70');
  ctx.strokeStyle = fg; ctx.lineWidth = 1.4; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,210,138,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, x + 4, y + 4, w - 8, h - 8, 6); ctx.stroke();
  ctx.fillStyle = '#e8c878';
  for (const [cx, cy, sx, sy] of [[x + 6, y + 6, 1, 1], [x + w - 6, y + 6, -1, 1], [x + 6, y + h - 6, 1, -1], [x + w - 6, y + h - 6, -1, -1]]) { ctx.fillRect(cx, cy, 14 * sx, 1.5 * sy); ctx.fillRect(cx, cy, 1.5 * sx, 14 * sy); }
}
function rgGlobe(cx, cy, R, now, nPins) {
  const rot = now / 11000, tilt = 0.38;
  const P = (lat, lon) => { const l = lon + rot, x = Math.cos(lat) * Math.sin(l), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(l); return [cx + x * R, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R, y * Math.sin(tilt) + z * Math.cos(tilt)]; };
  const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  sg.addColorStop(0, 'rgba(150,215,255,0.42)'); sg.addColorStop(0.65, 'rgba(50,110,200,0.22)'); sg.addColorStop(1, 'rgba(30,60,150,0.4)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  const seg = (a, b) => { ctx.strokeStyle = `rgba(150,220,255,${(a[2] + b[2]) / 2 > 0 ? 0.42 : 0.08})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  ctx.lineWidth = 0.6;
  for (let m = 0; m < 12; m++) { let pv = null; for (let k = 0; k <= 24; k++) { const p = P(-Math.PI / 2 + k * Math.PI / 24, m * Math.PI / 6); if (pv) seg(pv, p); pv = p; } }
  for (const lat of [-1.05, -0.52, 0, 0.52, 1.05]) { let pv = null; for (let k = 0; k <= 48; k++) { const p = P(lat, k * Math.PI / 24); if (pv) seg(pv, p); pv = p; } }
  if (!RG.land) { const r = seededRng(77), L = []; for (const [la, lo, s] of [[0.55, 0.3, 1], [0.25, 1.5, 0.8], [-0.45, 2.3, 1.1], [0.75, 3.5, 0.9], [-0.2, 4.5, 1.2], [0.35, 5.4, 0.7]]) for (let i = 0; i < 90 * s; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.45 * s; L.push([la + Math.sin(a) * d * 0.75, lo + Math.cos(a) * d]); } RG.land = L; }
  for (const [la, lo] of RG.land) { const p = P(la, lo); if (p[2] < 0) continue; ctx.fillStyle = `rgba(190,238,255,${0.2 + 0.5 * p[2]})`; ctx.fillRect(p[0] - 0.9, p[1] - 0.9, 1.8, 1.8); }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(8,16,40,0.2)';
  const sc = (now / 60) % 3; for (let y = cy - R + sc; y < cy + R; y += 3) ctx.fillRect(cx - R, y, 2 * R, 0.7); ctx.restore();
  const hg = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.55);
  hg.addColorStop(0, 'rgba(255,255,255,0.3)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(170,228,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,228,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, R + 5, -0.9, 0.9); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-now / 14000); ctx.strokeStyle = 'rgba(170,228,255,0.35)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R + 9), Math.sin(a) * (R + 9)); ctx.lineTo(Math.cos(a) * (R + (i % 3 ? 11 : 14)), Math.sin(a) * (R + (i % 3 ? 11 : 14))); ctx.stroke(); }
  ctx.restore();
  const r = seededRng(31);   // (a pin for each hunter who shared, up to 24; where they sit is decoration only)
  for (let i = 0; i < Math.min(24, nPins); i++) { const la = (r() - 0.5) * 2.2, lo = r() * 6.28, p = P(la, lo); if (p[2] < 0.05) continue; const c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    ctx.globalAlpha = 0.4 + 0.6 * p[2]; ctx.strokeStyle = c; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 7); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1] - 8, i < 3 ? 2.4 : 1.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}
// the painted base toned to the scene: a little darker and less saturated, a cool blue light from the globe on its top half
function rgToned(im) {
  if (RG.tone) return RG.tone;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = 'brightness(0.82) saturate(0.8)'; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, 'rgba(120,190,255,0.32)'); lg.addColorStop(0.45, 'rgba(90,120,220,0.12)'); lg.addColorStop(1, 'rgba(20,10,40,0.35)');
  g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  return (RG.tone = c);
}
// the user's own painting of the globe: since the same day a tiny round planet ("make the globe like a real globe with mini trees";
// a little world with a cottage, trees, a pond and a car; the game's Z seal set on the cottage's roof, "2" of four). Earlier:
// (same day: "the globe part looks less like the in-game graphics"; painted from a prompt,
// like the base and the hub icon). A painting can't turn, so it stays still and is kept alive calmly: one faint scanline band
// drifting down through it, and a pin for each hunter who shared (up to 24, the top three gold, silver, bronze) blinking
// softly in turn. Until the picture loads, the drawn turning globe (rgGlobe).
// the planet painting turned into a hologram (made once per strength): its colours pulled toward pale blue, a cool light from
// above and a deeper blue below, and fine dark scanlines; shared with the loading screen's look
function rgHolo(im, k) {
  const key = 'h' + k; if (RG[key]) return RG[key];
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = `saturate(${1 - 0.65 * k}) brightness(${1 + 0.12 * k})`; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(120,200,255,${0.42 * k})`; g.fillRect(0, 0, c.width, c.height);
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, `rgba(220,245,255,${0.18 * k})`); lg.addColorStop(1, `rgba(40,90,200,${0.25 * k})`); g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = `rgba(10,20,50,${0.28 * k})`; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1.5);
  return (RG[key] = c);
}
function rgGlobeArt(cx, cy, R, now, nPins) {
  const im = img('assets/rank_globe.png'); if (!(im && im.complete && im.naturalWidth)) return rgGlobe(cx, cy, R, now, nPins);
  const w = 2 * R / RG.sphere, h = w * im.naturalHeight / im.naturalWidth;   // (the picture is wider than its sphere: the trees stand out round it)
  // (part of the projection, same day: "doesn't blend with the whole projection"; BUILD IT to "Medium": colours pulled toward the
  // beam's pale blue, a little see-through, fine scanlines, a faint rim of light and a soft glow where the beam meets it)
  const k = RG.holo, flick = 1 - 0.04 * k * (Math.sin(now / 90) * Math.sin(now / 37) > 0.6 ? 1 : 0);
  ctx.save(); ctx.globalAlpha = (1 - 0.22 * k) * flick; ctx.imageSmoothingEnabled = true; ctx.drawImage(rgHolo(im, k), cx - w / 2, cy - h / 2, w, h); ctx.restore();
  ctx.save(); ctx.strokeStyle = `rgba(170,228,255,${0.55 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R + 0.5, 0, 7); ctx.stroke();
  const gl = ctx.createRadialGradient(cx, cy + R, 2, cx, cy + R, R * 0.8); gl.addColorStop(0, `rgba(150,220,255,${0.3 * k})`); gl.addColorStop(1, 'rgba(150,220,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  const by = cy - R + ((now / 5200) % 1) * 2 * R, sg = ctx.createLinearGradient(0, by - 10, 0, by + 10);
  sg.addColorStop(0, 'rgba(190,235,255,0)'); sg.addColorStop(0.5, `rgba(190,235,255,${0.1 + 0.12 * k})`); sg.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - R, by - 10, 2 * R, 20);
  ctx.restore();
  const r = seededRng(31), on = Math.floor(now / 900);
  for (let i = 0; i < Math.min(24, nPins); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.78, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.9), c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    const lit = on % Math.max(1, Math.min(24, nPins)) === i;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 6, 3, 7);
    ctx.fillStyle = c; ctx.fillRect(x, y - 6, 1, 6); ctx.fillRect(x - 1.5, y - 9, 3.5, 3.5);
    if (lit) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 0.5, y - 8.5, 1.5, 1.5); }
  }
}
// the lines from the globe to the top three, in the pixel style (same day, the user: "the lines connecting to the names don't
// blend in well"; BUILD IT to the mock-up): 1 px lines in the globe's pale blue with a dark drop shadow, square pads at the
// bends, a small gold socket on the globe's rim, the last stretch and its pad in the medal colour, a 2 px spark stepping along
function rgPixVein(pts, col, now, i) {
  const P = pts.map(([x, y]) => [Math.round(x), Math.round(y)]), n = P.length;
  // the line: 1 px, the globe's pale blue; the last stretch in the medal colour
  for (let j = 0; j + 1 < n; j++) {
    const [ax, ay] = P[j], [bx, by] = P[j + 1], last = j === n - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay + 1, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax + 1, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
    ctx.fillStyle = last ? col : 'rgba(150,215,250,0.75)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
  }
  // square pads at the bends, the medal colour at the plate end
  for (let j = 1; j < n; j++) { const [x, y] = P[j], end = j === n - 1; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 1, 4, 4); ctx.fillStyle = end ? col : '#9fd8f8'; ctx.fillRect(x - 1, y - 1, 3, 3); if (!end) { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x, y, 1, 1); } }
  // the socket on the globe's rim: a small gold-ringed square
  { const [x, y] = P[0]; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 3, y - 2, 7, 6); ctx.fillStyle = '#c9963a'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#1a1630'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#bfe8ff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  // a 2 px spark stepping along, one pixel at a time
  const seg = P.slice(1).map((q, j) => Math.abs(q[0] - P[j][0]) + Math.abs(q[1] - P[j][1])), tot = seg.reduce((a, b) => a + b, 0);
  let d = Math.floor(((now / 2400 + i * 0.29) % 1) * tot), j = 0; while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
  const [ax, ay] = P[j], [bx, by] = P[j + 1], sx = ax + Math.sign(bx - ax) * Math.min(d, Math.abs(bx - ax)), sy = ay + Math.sign(by - ay) * Math.min(d, Math.abs(by - ay));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 0.5, sy - 0.5, 2, 2);
}
function rgBeam(cx, top, bot, R) {
  // (the beam is wider at the top, the user: "a bit more wide"; and it no longer ends in a flat edge above the crystal, "the
  // projection cone cuts off at the bottom": it tapers down into the crystal's tip, brightest there, with a soft glow on the tip)
  const tip = bot + 14, g = ctx.createLinearGradient(0, tip, 0, top); g.addColorStop(0, 'rgba(150,220,255,0.5)'); g.addColorStop(0.2, 'rgba(130,210,255,0.32)'); g.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 3, tip); ctx.lineTo(cx - R - 12, top); ctx.lineTo(cx + R + 12, top); ctx.lineTo(cx + 3, tip); ctx.closePath(); ctx.fill();
  const gl = ctx.createRadialGradient(cx, bot + 6, 0, cx, bot + 6, 16); gl.addColorStop(0, 'rgba(200,240,255,0.45)'); gl.addColorStop(1, 'rgba(200,240,255,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, bot + 6, 16, 0, 7); ctx.fill(); ctx.restore();
}
// a short upright cylinder, shaded like metal or stone: top at y, height h
function rgCyl(cx, y, rx, ry, h, dark, mid, lite, trim) {
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, dark); g.addColorStop(0.28, lite); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx, y); ctx.lineTo(cx - rx, y + h); ctx.ellipse(cx, y + h, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, y); ctx.closePath(); ctx.fill();
  const t = ctx.createLinearGradient(0, y - ry, 0, y + ry); t.addColorStop(0, lite); t.addColorStop(1, dark);
  ctx.fillStyle = t; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.fill();
  if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, y + h, rx, ry, 0, 0, Math.PI); ctx.stroke(); }
}
// the projector: a stone step, an engraved drum with runes, a turning rune ring, three gold claws holding a floating crystal
function rgPedestal(cx, ty, now) {
  const gold = ctx.createLinearGradient(cx - 60, 0, cx + 60, 0); gold.addColorStop(0, '#6a4a12'); gold.addColorStop(0.3, '#ffe7a0'); gold.addColorStop(0.6, '#c9963a'); gold.addColorStop(1, '#5a3a0a');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(cx, ty + 44, 70, 11, 0, 0, 7); ctx.fill();
  rgCyl(cx, ty + 30, 60, 11, 9, '#15131c', '#3a3644', '#5e5a6a', gold);
  rgCyl(cx, ty + 12, 40, 8, 18, '#0f0d16', '#2c2838', '#4a4560', gold);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 40, ty + 12, 80, 26); ctx.clip();
  for (let i = -3; i <= 3; i++) { const x = cx + Math.sin(i * 0.42) * 40, k = Math.cos(i * 0.42);
    ctx.strokeStyle = `rgba(240,210,138,${0.25 * k})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, ty + 15 + 2 * k); ctx.lineTo(x, ty + 30 + 6 * k); ctx.stroke();
    if (i < 3) { const x2 = cx + Math.sin((i + 0.5) * 0.42) * 40, k2 = Math.cos((i + 0.5) * 0.42); ctx.fillStyle = `rgba(140,215,255,${0.35 + 0.35 * k2 * (0.6 + 0.4 * Math.sin(now / 900 + i))})`; ctx.fillRect(x2 - 1.2, ty + 21 + 5 * k2, 2.4, 2.4); } }
  ctx.restore();
  ctx.fillStyle = '#07060c'; ctx.beginPath(); ctx.ellipse(cx, ty + 12, 30, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx, ty + 12); ctx.scale(1, 6 / 30); ctx.rotate(now / 8000); ctx.strokeStyle = 'rgba(140,215,255,0.6)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(180,235,255,0.8)'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(Math.cos(a) * 18 - 2, Math.sin(a) * 18 - 2, 4, 4); } ctx.restore();
  const cy = ty - 12 + Math.sin(now / 1400) * 1.2;
  for (const s of [-1, 0, 1]) {
    const bx = cx + s * 25, by = ty + 12 + (s ? 3 : 6), tx = cx + s * 12, tyy = cy + 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx + s * 27, cy + 12, tx, tyy); ctx.stroke();
    ctx.strokeStyle = gold; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,245,210,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1.45, 1.45);
  const P = [[0, -11], [7, -3], [5, 7], [0, 10], [-5, 7], [-7, -3]];
  const cg = ctx.createLinearGradient(-7, -11, 7, 10); cg.addColorStop(0, '#e8f8ff'); cg.addColorStop(0.45, '#6cc4f0'); cg.addColorStop(1, '#1a4a8a');
  ctx.fillStyle = cg; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,70,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 10); ctx.moveTo(-7, -3); ctx.lineTo(7, -3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(-1, -9); ctx.lineTo(-5.5, -3.5); ctx.lineTo(-2, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  RG.crystal = cy - 15;
}
function rgPlate(x, y, w, h, rim, a, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 2, y + 3, w, h, 5); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x + 5, y + 1.6); ctx.lineTo(x + w - 5, y + 1.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x + 5, y + h - 1.2); ctx.lineTo(x + w - 5, y + h - 1.2); ctx.stroke();
}
function rgMedal(x, y, r, M, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, r, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 0, x, y, r); g.addColorStop(0, M[0]); g.addColorStop(1, M[1]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = M[1]; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, r - 2.2, 0, 7); ctx.stroke();
  ctx.fillStyle = M[1]; ctx.beginPath(); ctx.arc(x, y, r - 3.2, 0, 7); ctx.fill(); text(String(n), x, y + 0.6, '#ffffff', 8.5);
}
function rgSocket(x, y, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(150,130,230,0.6)'; ctx.lineWidth = 0.8; ctx.stroke(); text(String(n), x, y + 0.5, '#ffffff', n > 99 ? 7.5 : 8);
}
function rgPill(P, label, on) {
  const { x, y, w, h } = P;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 1, y + 2, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (on) { g.addColorStop(0, '#a07020'); g.addColorStop(1, '#5a3a0a'); } else { g.addColorStop(0, '#3a3258'); g.addColorStop(1, '#1a1530'); }
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : '#f0ecff', fitSize(label, w - 10, 8, 7.5));
}
const rgBacking = (cx, y, w, h = 15) => { ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, cx - w / 2, y, w, h, 5); ctx.fill(); };
// a chip under the group pills: the board's name, the chosen one lit gold
function rgChip(C, on) {
  const { x, y, w, h } = C;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 1, y + 1.5, w, h, 3); ctx.fill();
  ctx.fillStyle = on ? '#463878' : 'rgba(22,18,40,0.95)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.5)'; ctx.lineWidth = on ? 1 : 0.7; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke();
  text(RK_BOARDS[C.b].chip, x + w / 2, y + h / 2 + 0.5, on ? '#ffe8a0' : '#f0ecff', 7.5);
}
// a journey's three stamps, right-aligned at x1: the days to each finish line, gold when reached, a dash when not yet
function rgStamps(e, x1, cy) {
  let x = x1;
  for (const l of [...RANK.lines].reverse()) {
    const F = e[l], s = F ? `${RK_STAMP[l]} ${F.est ? '≤' : ''}${F.days}d` : `${RK_STAMP[l]} –`, w = textW(s, 7.5) + 8;
    ctx.fillStyle = F ? 'rgba(70,52,18,0.95)' : 'rgba(20,16,36,0.95)'; rrect(ctx, x - w, cy - 6, w, 12, 3); ctx.fill();
    ctx.strokeStyle = F ? '#ffd27a' : 'rgba(150,140,190,0.55)'; ctx.lineWidth = 0.7; rrect(ctx, x - w + 0.5, cy - 5.5, w - 1, 11, 3); ctx.stroke();
    text(s, x - w / 2, cy + 0.5, F ? '#ffe6a8' : '#d8d2ec', 7.5); x -= w + 3;
  }
  return x;
}
function drawRank(game, m, now) {
  const pr = game.profile, b = rankBoard(m), K = RK_BOARDS[b], D = rankData(game, m), { gx, gy, R, pt, lx, lw } = RG;
  const by = K.inv ? b : null, IB = by && typeof INV_BOARDS !== 'undefined' ? INV_BOARDS[by] : null, SB = rgShareRect(), ly = rankListTop(m);
  rgBack(now);
  headText(D && !D.online ? 'THIS DEVICE' : 'ONLINE RANKING', gx, 31, '#ffd27a', 15);
  const sub = D && !D.online ? 'The game server can’t be reached: heroes played here' : K.sub;
  // (moved left when a long row of boards comes near it: seven in Power since the Dummy)
  { const q = rankChips(m)[0], w = textW(sub, 7.5); text(sub, q ? Math.max(18 + w / 2, Math.min(gx, q.x - 6 - w / 2)) : gx, 46, '#f0ecff', 7.5); }
  // (the painted base, blended in, same day: "doesn't blend well"; BUILD IT to the mock-up: toned to the scene and lit blue from
  // the globe (rgToned), a shadow and a pool of the beam's light on the floor under it, a soft light spilling over its top)
  { const im = img('assets/rank_pedestal.png');
    if (im && im.complete && im.naturalWidth) { const w = 100, h = w * im.naturalHeight / im.naturalWidth, top = pt + 52 - h;
      const sh = ctx.createRadialGradient(gx, pt + 50, 4, gx, pt + 50, 70); sh.addColorStop(0, 'rgba(0,0,0,0.65)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.22); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(gx, pt + 50, 70, 0, 7); ctx.fill(); ctx.restore();
      const pool = ctx.createRadialGradient(gx, pt + 50, 2, gx, pt + 50, 64); pool.addColorStop(0, 'rgba(120,205,255,0.16)'); pool.addColorStop(1, 'rgba(120,205,255,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.25); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(gx, pt + 50, 64, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(rgToned(im), gx - w / 2, top, w, h); ctx.restore(); RG.crystal = top + 2;
      const sp = ctx.createRadialGradient(gx, top + 16, 1, gx, top + 16, 34); sp.addColorStop(0, 'rgba(150,220,255,0.22)'); sp.addColorStop(1, 'rgba(150,220,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(gx, top + 16); ctx.scale(1, 0.32); ctx.translate(-gx, -(top + 16)); ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(gx, top + 16, 34, 0, 7); ctx.fill(); ctx.restore(); }
    else rgPedestal(gx, pt, now); }
  rgBeam(gx, gy - R * 0.25, RG.crystal || pt, R); rgGlobeArt(gx, gy, R, now, D ? D.n : 0);
  const cnt = !D ? 'Asking the game server…' : D.err ? 'Board not reached' : D.online ? `${D.n} hunter${D.n === 1 ? '' : 's'} on this board` : `${D.n} hero${D.n === 1 ? '' : 'es'} on this device`;
  rgBacking(gx, pt + 58, Math.max(124, textW(cnt, 8) + 20)); text(cnt, gx, pt + 66, '#ffffff', 8);
  RG.pills.forEach((P, i) => rgPill(P, RK_GROUPS[i].name, i === m.g));
  for (const C of rankChips(m)) rgChip(C, C.b === b);
  // the list
  const L = rankLayout(D, m.scroll, ly, rankListBot(m));
  if (!D || !D.rows.length) {
    const s = !D ? 'Asking the game server…' : D.err ? (D.err === 'bad board' ? 'This board is not open yet' : D.err) : K.none ? K.none : D.online ? 'No one is here yet: be the first' : 'No hero here has reached a finish line yet';
    rgBacking(lx + lw / 2, ly + 100, textW(s, 8) + 24, 18); text(s, lx + lw / 2, ly + 109, '#ffffff', 8);
  }
  // (a damage board: room for three small cards, in one column left of the numbers)
  const cb = K.cards && D ? { v: Math.max(0, ...L.map(({ i }) => textW(K.fmt(D.rows[i].n || 0), i < 3 ? 11 : 9))) } : null; if (cb) { cb.v = Math.min(cb.v, 112); cb.r = lx + lw - 12 - cb.v - 7; }
  for (const { i, y, h } of L) {
    const e = D.rows[i], top = i < 3, me = rankIsMe(game, m, e, D, i), M = RG.med[i];
    if (top) { const sy = gy - 22 + i * 22, sx = gx + Math.sqrt(Math.max(0, R * R - (sy - gy) ** 2)) + 2;
      rgPixVein([[sx, sy], [262 + i * 8, sy], [262 + i * 8, y + h / 2], [lx, y + h / 2]], M[2], now, i); }
    rgPlate(lx, y, lw, h, me ? '#ffd27a' : top ? hexA(M[2], 0.8) : 'rgba(150,130,230,0.45)', top ? '#2e2648' : '#221c38', top ? '#15112a' : '#120f22');
    if (top) rgMedal(lx + 16, y + h / 2, 10, M, i + 1); else rgSocket(lx + 16, y + h / 2, i + 1);
    const nm = `${e.name || 'Hero'}${me ? '  (you)' : ''}`;
    if (b === 'journey') {
      // the three stamps on the right; the name and class fit the room left of them
      const sx = rgStamps(e, lx + lw - 8, y + h / 2 + 0.5), room = sx - 6 - (lx + 34);
      rkNameDraw(e, me, lx + 34, y + (top ? 10.5 : h / 2 + 0.5), top ? room : Math.min(76, room), top ? 9 : 8.5);
      if (top) { const s2 = `${e.cls ? e.cls + ' · ' : ''}${rankFmtTime(e.playMs)} played`; text(s2, lx + 34, y + 22, '#e8e4f8', fitSize(s2, room, 7.5, 7), 'left'); }
      else if (e.cls && sx - 6 - (lx + 116) > 24) text(e.cls, lx + 116, y + h / 2 + 0.5, '#e8e4f8', fitSize(e.cls, sx - 6 - (lx + 116), 7.5, 7), 'left');
      continue;
    }
    const val = by ? `${e.n || 0} ${IB ? IB.unit : ''}` : K.fmt(e.n || 0, e.tot);
    const cs = cb ? rkCardsOf(e) : [], two = top || !!cb, cw = 19, ch = 27, cl = cb ? cb.r - 3 * 21 : 0;
    cs.forEach((c, j) => drawCardFront(c, cl + j * 21 + (21 - cw) / 2, y + (h - ch) / 2, cw, ch, now, { small: true, label: false }));
    rkNameDraw(e, me, lx + 34, y + (two ? 10.5 : h / 2 + 0.5), cs.length ? Math.min(200, cl - lx - 38) : cb ? cb.r - lx - 38 : top ? 200 : 76, top ? 9 : 8.5);
    const lvs = by || !e.cls ? '' : ` · ${e.cls}`;
    if (two) { const s3 = cs.length && e.cn ? `Lv ${e.lv || 1} · cards now` : `Level ${e.lv || 1}${lvs}`, r3 = cs.length ? cl - lx - 38 : cb ? cb.r - lx - 38 : 200, s4 = textW(s3, 7) > r3 ? `Level ${e.lv || 1}` : s3; text(s4, lx + 34, y + 22, '#e8e4f8', fitSize(s4, r3, 7.5, 7), 'left'); }
    else text(`Lv ${e.lv || 1}`, lx + 116, y + h / 2 + 0.5, '#e8e4f8', 7.5, 'left');
    text(val, lx + lw - 12, y + h / 2 + 0.5, top ? M[2] : '#ffd27a', cb ? fitSize(val, cb.v + 1, top ? 11 : 9, 7) : top ? 11 : 9, 'right');
  }
  if (b === 'journey' && D && D.rows.length) { const s = `${RK_STAMP.story} = the Sun Sovereign · ${RK_STAMP.ch6} = Chapter VII`; rgBacking(lx + textW(s, 7.5) / 2 + 4, RG.lb - 2, textW(s, 7.5) + 12, 10); text(s, lx + 4 + textW(s, 7.5) / 2, RG.lb + 3, '#f0ecff', 7.5); }
  if (D && (m.scroll > 0 || (L.length && L[L.length - 1].i < D.rows.length - 1))) text(`${m.scroll > 0 ? '▲ ' : ''}${L.length ? L[0].i + 1 : 0}–${L.length ? L[L.length - 1].i + 1 : 0} of ${D.rows.length}${L.length && L[L.length - 1].i < D.rows.length - 1 ? ' ▼' : ''}`, lx + lw, RG.lb + 3, '#f0ecff', 7.5, 'right');
  // your hero
  const py = 296; lvcInset(lx, py, lw, 40, 6);
  ctx.strokeStyle = 'rgba(232,190,100,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.5, py + 0.5, lw - 1, 39, 6); ctx.stroke();
  text('YOUR HERO', lx + 12, py + 11, '#f0ecff', 7.5, 'left');
  // (a tap here shows your own record's cards, shared or not)
  if (K.cards && K.mine(pr)) { const Q = rkCardsSend(pr, K), n = rkCardsOf(Q).length, x = lx + 18 + textW('YOUR HERO', 7.5); rgLine(n && !Q.cn ? (typeof TOUCH !== 'undefined' && TOUCH.on ? 'tap to see the cards' : 'click to see the cards') : n ? 'sends your cards now' : 'beat this to save its cards', x, py + 11, SB.x - 8 - x); }
  if (K.info) { const s = K.info(pr), x = lx + 18 + textW('YOUR HERO', 7.5); if (s) rgLine(s, x, py + 11, SB.x - 8 - x); }
  const placeLine = () => D && D.place ? `${rankOrd(D.place)} on this board` : rankSoon(pr, by ? 'inv' : b);
  let big = '', s2 = '';
  if (by) {
    const P = invPr(pr), n = IB ? IB.mine(P) : 0; big = `${n} ${IB ? IB.unit : ''}`;
    s2 = m.msg || (!n ? (by === 'def' ? 'Defeat one to join' : 'Win one to join') : placeLine());
  } else if (b === 'journey') {
    const F = pr.finish || {}, got = RANK.lines.filter(l => F[l]);
    if (got.length) { const last = got.reduce((a, l) => F[l].days >= F[a].days ? l : a), f = F[last];
      big = `${f.est ? '≤ ' : ''}${f.days} day${f.days === 1 ? '' : 's'}`;
      s2 = m.msg || `${placeLine()} · to ${RANK.names[last].replace(/^The /, 'the ')} · ${got.length} of 3 reached`; }
    else s2 = m.msg || 'Reach the Sun Sovereign, level 100 or Chapter VII to join';
  } else {
    const n = K.mine(pr);
    if (n) { big = K.fmt(n, K.tot ? K.tot() : 0); s2 = m.msg || (D && D.place || !(K.shut && K.shut()) ? placeLine() : 'Not on this board'); }
    else s2 = m.msg || K.need;
  }
  // (an answer too long to sit beside the number takes the panel's two lines to itself, so none of it is cut off)
  const own = m.msg && s2 === m.msg && textW(s2, 7) > SB.x - 26 - lx - (big ? textW(big, 10) : -6);
  if (own) {
    const room = SB.x - 20 - lx, W = s2.split(' '); let a = ''; while (W.length && textW(a + ' ' + W[0], 7.5) <= room) a = a ? a + ' ' + W.shift() : W.shift();
    if (a.endsWith(' ·')) a = a.slice(0, -2);
    rgLine(a, lx + 12, py + (W.length ? 22.5 : 26), room); if (W.length) rgLine(W.join(' '), lx + 12, py + 32.5, room);
  } else
  if (big) { let bz = fitSize(big, 150, 14, 10); while (bz > 10 && textW(s2, 7) > SB.x - 26 - lx - textW(big, bz)) bz -= 0.5; text(big, lx + 12, py + 27, '#ffd27a', bz, 'left'); const bw = Math.min(150, textW(big, bz)); rgLine(s2, lx + 18 + bw, py + 28, SB.x - 8 - lx - 18 - bw); }
  else rgLine(s2, lx + 12, py + 27, SB.x - 8 - lx - 12);
  const can = typeof invServer !== 'function' || invServer(), on = rankOn(pr);
  rgPlate(SB.x, SB.y, SB.w, SB.h, can && (on || pr.rankOn == null) ? '#ffd27a' : 'rgba(170,160,140,0.8)', can && (on || pr.rankOn == null) ? '#6a4a18' : '#3a3630', can && (on || pr.rankOn == null) ? '#3a2408' : '#201e1a');
  const shl = rankSwitchLabel(pr);
  text(shl, SB.x + SB.w / 2, SB.y + SB.h / 2 + 0.5, can ? '#ffffff' : '#c8c0b0', fitSize(shl, SB.w - 8, 8, 7));
  const seen = K.cards && D && D.rows.some(e => rkCardsOf(e).length), keys = typeof TOUCH !== 'undefined' && TOUCH.on && seen ? 'Tap a hunter to see the 3 cards' : `←→ group · Tab: board · ↑↓ scroll${seen ? ' · C or click: their 3 cards' : ''} · Enter: on / off · Esc: close`;
  rgBacking(VW / 2, VH - 14, textW(keys, 7.5) + 20, 13); text(keys, VW / 2, VH - 7.5, '#ffffff', 7.5);
  if (m.show != null) drawRankCards(game, m, D, now);
}
// the pause menu: RANKING, under JOURNAL
// (A9, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx; a hidden row is never pressed)
{ pauseRowAdd({ id: 'rank', title: 'RANKING', sub: 'The online boards: journey, power, collection, hunters', col: RANK.col }, { after: 'journal' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('rank');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(rankMenu()); return; } } }
    return up(game, m, dt);
  }; }
// ON THE HUB (2026-11-27, the user: "ranking is also in the HUB menu"; BUILD IT to a globe button beside the mail seal):
// a small still globe of light, RANKING (K) under it; K, a click or a tap opens the ranking, Esc comes back to the hub.
// (2026-12-13: moved 11 px left so the three hub labels, NEWS, RANKING and MAIL, sit apart with even gaps)
const RANK_HUB = { x: VW - 87, y: 22, r: 12, hit: { x: VW - 115, y: 4, w: 56, h: 44 } };
// (the icon, same day: the user said the first one, a flat blue ball, "looks ugly"; they picked A of three mock-ups: the ranking
// screen in small, a globe of light projected from a crystal on a tiny gold-rimmed dais. They then painted it from a prompt:
// assets/rank_icon.png, its black background keyed out (source in tools/art/rankicon). rkHubIcon is the drawn stand-in.)
const rkGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#e0b860'); g.addColorStop(0.75, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function rkHubIcon(x, y, now) {
  const R = 9, gy = y - 4, rot = now / 6000;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 3, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#1c1628'); g.addColorStop(0.3, '#6e5e88'); g.addColorStop(1, '#120e1c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 12, y + 9); ctx.lineTo(x - 12, y + 13); ctx.ellipse(x, y + 13, 12, 3, 0, Math.PI, 0, true); ctx.lineTo(x + 12, y + 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rkGold(x - 12, 0, x + 12, 0); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + 9, 12, 3, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#9ee4ff'; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + 2.4, y + 7.5); ctx.lineTo(x, y + 10); ctx.lineTo(x - 2.4, y + 7.5); ctx.closePath(); ctx.fill();
  const bg = ctx.createLinearGradient(0, y + 5, 0, gy); bg.addColorStop(0, 'rgba(120,205,255,0.35)'); bg.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - 1.5, y + 5); ctx.lineTo(x - R, gy); ctx.lineTo(x + R, gy); ctx.lineTo(x + 1.5, y + 5); ctx.closePath(); ctx.fill();
  const sg = ctx.createRadialGradient(x - 3, gy - 3, 1, x, gy, R); sg.addColorStop(0, 'rgba(190,235,255,0.75)'); sg.addColorStop(1, 'rgba(40,90,180,0.55)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(220,245,255,0.7)'; ctx.lineWidth = 0.5;
  for (let m = 0; m < 4; m++) { const k = Math.cos(rot + m * Math.PI / 4); ctx.beginPath(); ctx.ellipse(x, gy, Math.abs(k) * R, R, 0, 0, 7); ctx.stroke(); }
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, gy + k * R, Math.sqrt(1 - k * k) * R, 1.2, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,235,255,0.95)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x + 3, gy - 4, 1.4, 0, 7); ctx.fill();
}
function drawHubRank(now) {
  const { x, y, r, hit: H } = RANK_HUB, hov = mouse.x >= H.x && mouse.x < H.x + H.w && mouse.y >= H.y && mouse.y < H.y + H.h;
  const im = img('assets/rank_icon.png'), S = hov ? 33 : 31;   // (the user's own painting, from their Gemini prompt; until it loads, the drawn one)
  if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x - S / 2, y - 1 - S / 2, S, S); ctx.restore(); }
  else { ctx.save(); ctx.translate(x, y - 3); if (hov) ctx.scale(1.08, 1.08); rkHubIcon(0, 0, now); ctx.restore(); }
  hubTag('RANKING (K)', x, y + r + 8.8, '#ffffff', 58);   // (mail.js)
}
{ const dh = drawHub; drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubRank(now); };
  const uh = updateHub; updateHub = (game, m, dt) => {
    const H = RANK_HUB.hit;
    if (game.profile && (hit('KeyK') || clicked(H.x, H.y, H.w, H.h))) { game.openMenu(rankMenu()); return; }
    uh(game, m, dt);
  }; }
