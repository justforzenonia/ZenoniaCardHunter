'use strict';
// RANKED SEASONS (2026-12-28, the user: "add season ranking, add a list of season in the ranking, doing this so people can experience new
// ranked npc"; their choices: a month each, everyone back to 0 RP, a new cast every season, the top players and your own results in the list).
//   WHEN      season n is the n-th month from January 2027, UTC, the same for everybody. Before it: the pre-season (0), with the rivals as they were.
//             Not to be mixed up with the 28-day SEASON of the P key (season.js): this one is always called a ranked season.
//   RESET     rsSync, never during a match: the season that ends is written into pvp.past { no, rp, top, w, l, vs, champ }, RP goes to 0, a letter
//             says so. pvp.best (the Arena board, all time), wins and losses in all are kept. pvp.sn: the season your RP belongs to.
//   CAST      rsCast(n): twelve rivals and a champion, worked out from the season's number alone, so everyone meets the same ones and no update is
//             needed. Each has a name, a title, a class and a style: an element, or a way of fighting (RS_STYLES). pvp.js makeRival asks rsPick who
//             comes: all twelve in turn before anyone comes twice. smartrival.js fills their pile with their style and leans their picks to it (RS.lean).
//   CHAMPION  in the last league, until beaten once in the season, then now and then: tougher (RS.champ), and the first win pays RS.coins.
//   RANKING   the fifth group, Seasons: a board for each season (rs0, rs1 ...; tools/serve.py season_no), newest first, and C for its rivals.
const RS = { y: 2027, m: 0, lean: 0.14, champ: { hp: 1.15, atk: 1.08, again: 0.2 }, coins: 50, grace: 3 * 864e5, keep: 60 };
const rsStart = n => Date.UTC(RS.y, RS.m + n - 1, 1);
const rsNow = (at = Date.now()) => { const d = new Date(at); return Math.max(0, (d.getUTCFullYear() - RS.y) * 12 + d.getUTCMonth() - RS.m + 1); };
const rsDays = (n, at = Date.now()) => Math.max(1, Math.ceil((rsStart(n) - at) / 864e5));   // (days until season n begins)
const rsIn = n => (rsDays(n) === 1 ? 'tomorrow' : `in ${rsDays(n)} days`);
const rsMonth = n => new Date(rsStart(n)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const rsName = n => (n ? `Season ${n}` : 'Pre-season');
// (a season just over can still be shared for three days)
const rsShut = n => { const c = rsNow(); return n > c || (n < c && !(n === c - 1 && Date.now() - rsStart(c) < RS.grace)); };
const RS_NAMES = ['Alder', 'Brannoc', 'Calla', 'Corvin', 'Delphine', 'Doran', 'Edda', 'Elric', 'Esme', 'Farren', 'Finch', 'Garrick', 'Ginevra', 'Hale', 'Hester', 'Idris', 'Imara', 'Isolde', 'Jarek', 'Jessamy',
  'Kestrel', 'Koda', 'Leofric', 'Linnea', 'Lucan', 'Maren', 'Marlow', 'Mirelle', 'Morwen', 'Nadia', 'Nestor', 'Niamh', 'Odalys', 'Orla', 'Osric', 'Pell', 'Perrin', 'Petra', 'Quill', 'Quinn', 'Ravenna', 'Roland',
  'Rosalind', 'Rune', 'Sable', 'Saffron', 'Senna', 'Silas', 'Sorrel', 'Tamsin', 'Thane', 'Theron', 'Tilda', 'Ulric', 'Una', 'Valen', 'Vesper', 'Wilhelm', 'Willa', 'Xanthe', 'Yarrow', 'Ysolde', 'Zephyr', 'Zinnia', 'Zoran'];
const RS_STYLES = [
  { el: 'fire', name: 'Fire', titles: ['Emberhand', 'the Kiln', 'Cinderborn'], say: ['Stay close to the fire.', 'I burn slowly, then all at once.'] },
  { el: 'ice', name: 'Ice', titles: ['Frostweaver', 'the Still Lake', 'Winterborn'], say: ['No hurry. The cold does the work.', 'Mind your step.'] },
  { el: 'lightning', name: 'Lightning', titles: ['Skysplitter', 'the Quick Storm', 'Thunderheel'], say: ['Blink and you miss it.', 'Hear that? Too late.'] },
  { el: 'wind', name: 'Wind', titles: ['Galestep', 'the Drifter', 'Highwind'], say: ['Catch me first.', 'The wind picked my cards.'] },
  { el: 'earth', name: 'Earth', titles: ['Stoneroot', 'the Old Hill', 'Ironmarrow'], say: ['Hills do not move for you.', 'Slow is fine. Slow wins.'] },
  { el: 'holy', name: 'Holy', titles: ['Dawnkeeper', 'the Lantern', 'Brightvow'], say: ['A fair fight, and a kind one.', 'The light favours patience.'] },
  { el: 'dark', name: 'Dark', titles: ['Duskmantle', 'the Quiet Hour', 'Nightpetal'], say: ['The lights go out early here.', 'I like the quiet.'] },
  { el: 'poison', name: 'Poison', titles: ['Thornbrew', 'the Herbalist', 'Marshbloom'], say: ['One sip is enough.', 'It only stings for a while.'] },
  { sup: ['shield', 'guard'], name: 'Shields', col: '#9fc8ff', titles: ['the Bulwark', 'Gatewarden', 'Shieldsong'], say: ['Tire yourself out. I can wait.', 'Knock as loudly as you like.'] },
  { sup: ['power', 'fury'], name: 'Fury', col: '#ff9a7a', titles: ['the Hammer', 'Redhand', 'Bearheart'], say: ['One good swing is all I need.', 'I came to hit things.'] },
  { sup: ['dodge', 'speed'], name: 'Evasion', col: '#a8f0d8', titles: ['Quickfoot', 'the Fox', 'Feathertread'], say: ['Nearly had me there.', 'Try the other side.'] },
  { sup: ['crit', 'heal'], name: 'Precision', col: '#ffe08a', titles: ['Hawkeye', 'the Tailor', 'Needlepoint'], say: ['I only need the one opening.', 'Measure twice, strike once.'] },
];
const RS_CHAMP = ['the Crowned', 'the Undefeated', 'Lord of the Arena', 'the Last Name on the Board'];
const rsRnd = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rsMix = (L, r) => { const A = L.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
const RS_CASTS = new Map();
function rsCast(n) {
  if (!(n > 0)) return []; if (RS_CASTS.has(n)) return RS_CASTS.get(n);
  const r = rsRnd(n * 7919 + 13), of = L => L[Math.floor(r() * L.length)], turn = Math.floor((n - 1) / 5), N = rsMix(RS_NAMES, rsRnd(turn * 104729 + 7)).slice(((n - 1) % 5) * 13);   // (65 names, 13 a season: none comes back for five seasons)
  const cls = [0, 1, 2, 3, 4, 6, 7, 8, 9, 14].filter(i => CLASSES[i] && !CLASSES[i].hidden), C = [...rsMix(cls, r), ...rsMix(cls, r)], S = rsMix(RS_STYLES, r), hair = ['orig', 'white', 'green', 'black'], fit = ['orig', 'violet', 'teal', 'red', 'white'], L = [];
  for (let i = 0; i < 13; i++) {
    const champ = i === 12, st = champ ? of(RS_STYLES) : S[i];
    L.push({ i, sn: n, champ, name: N[i], title: champ ? of(RS_CHAMP) : of(st.titles), cls: C[i], style: st, col: st.col || ELEMENTS[st.el].col, say: champ ? 'You climbed all this way. Good. So did I.' : of(st.say), look: { name: N[i], hair: of(hair), outfit: of(fit) } });
  }
  RS_CASTS.set(n, L); return L;
}
// who comes next: every one of the twelve once, in a mixed order, before anyone comes again
function rsPick(pr) {
  const n = rsNow(); if (!n) return null; const P = pvpOf(pr), L = rsCast(n), V = P.sn === n && P.vs || {};
  if (leagueOf(P.rp) >= LEAGUES.length - 1 && (!(V[12] && V[12][0]) || Math.random() < RS.champ.again)) return L[12];
  if (!P.bag || P.bag.sn !== n || !P.bag.L.length) { const last = P.bag && P.bag.last, A = rsMix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], Math.random); if (A[0] === last) A.push(A.shift()); P.bag = { sn: n, L: A }; }
  const i = P.bag.L.shift(); P.bag.last = i; return L[i];
}
// their own species first in the pile, as many as they have up to eight; the ids of a style
const rsIds = X => (X && X.style.el ? SPECIES_IDS.filter(id => !SPECIES[id].own && SPECIES[id].spell && !SPECIES[id].spell.sup && cardSpell(makeCard(id, 0)).el === X.style.el) : []);
// the simple rivals under C rank (pvp.js makeRival): most of their cards become their element's, each at its own rank
function rsDress(p2, X) {
  const ids = rsMix(rsIds(X), Math.random); p2.cards.filter(c => !c.fusion).slice(0, 7).forEach((c, k) => { if (ids[k] && !SPECIES[c.sp].chef) { const u = c.uid; Object.assign(c, makeCard(ids[k], c.tier), { uid: u }); } });
  p2.look = { ...p2.look, ...X.look };
}
// a smart rival's lean to its style, added to how good a set looks to it (smartrival.js srPick)
const rsLean = (X, keys) => (X ? RS.lean * keys.filter(c => (X.style.el ? !srSup(c) && cardSpell(c).el === X.style.el : srSup(c) && X.style.sup.some(k => c.sp.startsWith('sup_' + k)))).length * (X.style.sup ? 2 : 1) : 0);

// ---------- the season's own count, and its end
const rsPast = (pr, n) => ((pr.pvp && pr.pvp.past) || []).find(q => q.no === n) || null;
// your season n: { top, rp, w, l, vs } or null
function rsMine(pr, n) {
  const P = pr.pvp; if (!P) return null; if ((P.sn || 0) !== n) return rsPast(pr, n);
  return n ? { no: n, rp: P.rp, top: Math.max(P.sb || 0, P.rp || 0), w: P.sw || 0, l: P.sl || 0, vs: P.vs || {} } : { no: 0, rp: P.rp, top: Math.max(P.best || 0, P.rp || 0), w: P.wins || 0, l: P.losses || 0, vs: {} };
}
const rsBeaten = M => Object.keys((M && M.vs) || {}).filter(i => +i < 12 && M.vs[i][0] > 0).length, rsCrown = M => !!(M && M.vs && M.vs[12] && M.vs[12][0] > 0);
function rsSync(game) {
  const pr = game && game.profile, P = pr && pr.pvp; if (!P) return; const cur = rsNow(), was = P.sn, played = (P.wins || 0) + (P.losses || 0) > 0;
  if (P.sn == null) P.sn = cur && !played && !P.rp ? cur : 0;
  // (the device's clock was ahead and is right again: the season that was closed too early goes on where it was)
  if (P.sn > cur) {
    const q = rsPast(pr, cur); if (pr.mailKeys) for (let n = cur + 1; n <= P.sn; n++) delete pr.mailKeys['rs-' + n];
    P.past = (P.past || []).filter(o => o.no < cur); P.sn = cur; if (q) Object.assign(P, { rp: q.rp, sb: q.top, sw: q.w, sl: q.l, vs: q.vs });
  }
  if (P.sn === cur) {
    if (cur) P.sb = Math.max(P.sb || 0, P.rp || 0);
    else if (played && typeof sendMail === 'function' && rsDays(1) <= 14 && sendMail(game, { key: 'rs-soon', title: 'Ranked Season 1', from: 'The Arena Master', text: `The first ranked season begins on ${new Date(rsStart(1)).toLocaleString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}. Every hunter starts it at 0 RP, and twelve new rivals and a champion wait for you. Your best RP stays on the Arena board.` })) game.save();
    if (was == null) game.save(); return;
  }
  if (game.scene === 'arena' || (game.menu && (game.menu.type === 'vs' || game.menu.type === 'pvpres'))) return;   // (a match is finished in the season it began in)
  const M = rsMine(pr, P.sn), told = M.w + M.l > 0 || M.top > 0;
  if (told) P.past = [...(P.past || []).filter(q => q.no !== P.sn), { ...M, vs: { ...M.vs } }].slice(-RS.keep);
  Object.assign(P, { sn: cur, rp: 0, streak: 0, sb: 0, sw: 0, sl: 0, vs: {}, bag: null });
  if (played) {
    const L = LEAGUES[leagueOf(M.rp)];
    if (typeof sendMail === 'function') sendMail(game, { key: 'rs-' + cur, title: `Ranked ${rsName(cur)}`, from: 'The Arena Master', text: `${rsName(cur)} has begun: ${rsMonth(cur)}. ${told ? `You ended the ${M.no ? 'last season' : 'pre-season'} in ${L} League with ${M.rp} RP. ` : ''}Everyone starts again at 0 RP, with twelve new rivals and a new champion. Your results are kept in the RANKING, under Seasons.` });
    game.toast(`Ranked ${rsName(cur)} has begun: new rivals wait in the arena`, '#ffd27a');
  }
  game.save();
}
setInterval(() => { try { const g = window.GAME; if (g && g.profile && (g.scene === 'hub' || g.scene === 'world')) rsSync(g); rsHub(g); } catch (e) {} }, 1000);
{ const vm = vsMenu; vsMenu = game => { try { pvpOf(game.profile); rsSync(game); } catch (e) { console.warn('ranked season', e); } return vm(game); }; }
// a ranked match counts for the season, and against that rival
{ const fr = finishRanked; finishRanked = (game, won) => {
  const A = game.arena, done = A && A.resolved, R = A && A.ranked, X = R && R.cast; fr(game, won); if (done || !A || !A.resolved) return;
  const pr = game.profile, P = pvpOf(pr); if (won) P.sw = (P.sw || 0) + 1; else P.sl = (P.sl || 0) + 1; P.sb = Math.max(P.sb || 0, P.rp);
  if (X && X.sn === P.sn) {
    const V = P.vs || (P.vs = {}), q = V[X.i] || (V[X.i] = [0, 0]), first = X.champ && won && !q[0]; q[won ? 0 : 1]++;
    if (first) { pr.coins = (pr.coins || 0) + RS.coins; const m = game.menu; if (m && m.type === 'pvpres') m.rewards.unshift(`♛ Season champion beaten: +${RS.coins} summon coins`); }
  }
  game.save();
}; }
{ const ma = makeArena; makeArena = (game, a, b, cpu) => { const w = ma(game, a, b, cpu), X = game.arena && game.arena.ranked && game.arena.ranked.cast; if (X && X.champ && w.p2) { const p = w.p2; p.maxHp = p.hp = Math.round(p.maxHp * RS.champ.hp); p.atk = Math.round(p.atk * RS.champ.atk * 10) / 10; } return w; }; }
// ---------- on the hub's RANKED ARENA tile, and the VS screen
function rsHub(game) { const o = HUB_OPTS.find(q => q.id === 'ranked'); if (!o) return; const n = rsNow(); o.sub = n ? `Season ${n}: ${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left · win coins, cards and gear` : `Season 1 ${rsIn(1)} · win coins, cards and gear`; HUB_SHORT.ranked = n ? `Season ${n} · ${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left` : `Season 1 ${rsIn(1)}`; }
{ const dv = drawVs; drawVs = (game, m, now) => {
  dv(game, m, now); const X = m.rival && m.rival.cast, k = clamp((m.t - 800) / 300, 0, 1); if (!X || k <= 0) return;
  const V = ((game.profile.pvp || {}).vs || {})[X.i], x = VW - 160, s = V ? `You ${V[0]} : ${V[1]} ${X.name}` : 'You have not met before';
  ctx.save(); ctx.globalAlpha = k; const q = `“${X.say}”`; ctx.fillStyle = 'rgba(6,10,30,0.72)'; const w = Math.max(textW(q, 8), textW(s, 7.5) + 60) + 18; rrect(ctx, x - w / 2, 315, w, 30, 5); ctx.fill();
  text(q, x, 323.5, '#ffffff', 8); text(`${X.champ ? '♛ Champion' : X.style.name} · ${s}`, x, 336.5, X.champ ? '#ffd27a' : X.col, 7.5); ctx.restore();
}; }

// ---------- the RANKING's fifth group: a board for each season
function rsBoard(n) {
  const id = 'rs' + n; if (RK_BOARDS[id]) return id;
  RK_BOARDS[id] = { chip: rsName(n), rs: n, fmt: v => `${v} RP`, shut: () => rsShut(n), mine: pr => { const M = rsMine(pr, n); return M ? M.top : 0; },
    get sub() { const c = rsNow(); return n > c ? `Ranked ${rsName(n)} · begins ${rsIn(n)}` : !n ? `Before the first ranked season${n === c ? ` · Season 1 begins ${rsIn(1)}` : ''}` : `Ranked ${rsName(n)} · ${rsMonth(n)} · ${n === c ? `${rsDays(n + 1)} ${rsDays(n + 1) === 1 ? 'day' : 'days'} left` : 'over'}`; },
    get need() { return n > rsNow() ? `Begins ${rsIn(n)}: everyone at 0 RP` : rsShut(n) ? 'You did not play this season' : 'Win a Ranked Arena match to join'; },
    get none() { return n > rsNow() ? `${rsName(n)} begins ${rsIn(n)}` : rsShut(n) ? 'No one shared in this season' : 'No one has shared yet: be the first'; },
    info: pr => { const M = rsMine(pr, n); return !M || !(M.w + M.l) ? '' : `${M.w} won · ${M.l} lost${n ? ` · ${rsBeaten(M)}/12${rsCrown(M) ? ' ♛' : ' rivals'}` : ''}`; } };
  return id;
}
const RS_GROUP = { name: 'Seasons', boards: [], few: 5 }; RK_GROUPS.push(RS_GROUP); RG.pills = [0, 1, 2, 3, 4].map(i => ({ x: 300 + i * 64.5, y: 22, w: 60, h: 16 }));
function rsBoards() { const c = rsNow(), top = Math.max(c, 1); if (RS_GROUP.top !== top) { RS_GROUP.top = top; RS_GROUP.boards = Array.from({ length: top + 1 }, (_, i) => rsBoard(top - i)); } }
rsBoards(); { const rm = rankMenu; rankMenu = () => { rsBoards(); return rm(); }; }
// ---------- C (or the button under the globe): the season's rivals
const RSW = { x: VW / 2 - 284, y: 22, w: 568, h: 312, btn: { x: 95, y: 325, w: 110, h: 18 } };
const rsOf = m => { const K = RK_BOARDS[rankBoard(m)]; return K && K.rs > 0 ? K.rs : 0; }, rsX = () => ({ x: RSW.x + RSW.w - 30, y: RSW.y + 7, w: 22, h: 20 });
{ const ur = updateRank; updateRank = (game, m) => {
  if (m.cast) { const k = navInput(), X = rsX(); if (k.back || k.ok || hit('KeyC') || clicked(X.x, X.y, X.w, X.h) || (mouse.click && !clicked(RSW.x, RSW.y, RSW.w, RSW.h))) { m.cast = 0; mouse.click = false; } return; }
  const n = rsOf(m), B = RSW.btn; if (n && (hit('KeyC') || clicked(B.x, B.y, B.w, B.h))) { m.cast = n; mouse.click = false; return; }
  ur(game, m);
}; }
{ const dr = drawRank; drawRank = (game, m, now) => {
  dr(game, m, now); const n = rsOf(m), B = RSW.btn; if (!n) return;
  rgPlate(B.x, B.y, B.w, B.h, '#ffd27a', '#3a3258', '#1a1530'); text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'SEASON RIVALS' : 'SEASON RIVALS (C)', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe8a0', 8);
  if (m.cast) rsDrawCast(game, m.cast, now);
}; }
function rsDrawCast(game, n, now) {
  const L = rsCast(n), M = rsMine(game.profile, n), V = (M && M.vs) || {}, { x, y, w, h } = RSW;
  ctx.fillStyle = 'rgba(4,3,10,0.82)'; ctx.fillRect(0, 0, VW, VH); rgPlate(x, y, w, h, '#ffd27a', '#2e2648', '#120f22');
  text(`THE RIVALS OF ${rsName(n).toUpperCase()}`, x + 16, y + 17, '#ffd27a', 12, 'left');
  const sub = n > rsNow() ? `${rsMonth(n)} · they arrive ${rsIn(n)}` : `${rsMonth(n)} · ${rsBeaten(M)} of 12 beaten`; text(sub, x + 26 + textW(`THE RIVALS OF ${rsName(n).toUpperCase()}`, 12), y + 17.5, '#f0ecff', 8, 'left');
  const cell = (X, cx, cy, cw, ch, z) => {
    const q = V[X.i], beat = q && q[0] > 0, col = X.champ ? '#ffd27a' : X.col; rgPlate(cx, cy, cw, ch, beat ? '#ffd27a' : hexA(col, 0.6), '#2a2244', '#15112a');
    ctx.save(); rrect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 5); ctx.clip(); try { drawPlayerPreview(X.cls, X.look, null, 'idle', 2, X.champ ? cx + cw / 2 : cx + 21, X.champ ? cy + 142 : cy + ch - 8, z, 0); } catch (e) {} ctx.restore();
    // (the name and title take the box's whole width; the class, style and score sit beside the hero)
    const tx = X.champ ? cx + cw / 2 : cx + 42, al = X.champ ? 'center' : 'left', room = X.champ ? cw - 12 : cw - 46, T0 = X.champ ? cy + 162 : cy + 12, hx = X.champ ? tx : cx + 8, wide = X.champ ? room : cw - 14;
    text(X.name, hx, T0, '#ffffff', fitSize(X.name, wide, X.champ ? 12 : 9.5, 7.5), al); text(X.title, hx, T0 + (X.champ ? 14 : 12), '#e8e4f8', fitSize(X.title, wide, 8, 7), al);
    const cn = className(X.cls), cz = fitSize(cn, room, 7.5, 7); text(cn, X.champ ? tx : Math.min(tx, cx + cw - 5 - textW(cn, cz)), T0 + (X.champ ? 28 : 30), '#cfc8ea', cz, al); text(X.style.name, tx, T0 + (X.champ ? 41 : 44), X.col, fitSize(X.style.name, room, 8, 7), al);
    const s = q ? `${q[0]} : ${q[1]}` : n > rsNow() ? '' : 'not met'; text(s, tx, T0 + (X.champ ? 56 : 58), q ? (beat ? '#ffd27a' : '#ffffff') : '#b8b0d8', X.champ ? 9 : 8, al);
  };
  const cx = x + 12, cy = y + 34, cw = 118, ch = 268; cell(L[12], cx, cy, cw, ch, 3); text('♛ CHAMPION', cx + cw / 2, cy + 14, '#ffd27a', 9);
  if (M || n <= rsNow()) text(rsCrown(M) ? 'Beaten this season' : 'Waits in the last league', cx + cw / 2, cy + ch - 12, '#f0ecff', fitSize('Waits in the last league', cw - 10, 7.5, 7));
  for (let i = 0; i < 12; i++) cell(L[i], x + 138 + (i % 4) * 105, y + 34 + Math.floor(i / 4) * 90, 101, 86, 1.6);
  const X = rsX(); rgPlate(X.x, X.y, X.w, X.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text('✕', X.x + X.w / 2, X.y + X.h / 2 + 0.5, '#ffffff', 9);
}
