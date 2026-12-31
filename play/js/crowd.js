'use strict';
// OTHER HUNTERS (2026-12-26, the 30 minute list, part 5: "build the other ones"). After js/visit.js. The server's side: tools/serve.py /crowd/*.
//   R61 GHOSTS      now and then another hunter's ghost walks by where they hunted; come close and you wave at each other
//   R62 JOIN        somebody's world is open right now: one tap and you are there (visit.js visFind)
//   R63 NOTES       ready-made words left on the ground for whoever comes next, with a thank-you back
//   R64 EVERYONE    one goal a week for all hunters together, four gifts on the way (2026-12-30: the WORLD DAMAGE bar, js/worlddmg.js)
//   R65 WORLD BOSS  the first quarter of every hour, one boss with one health bar for everybody who fights it, each in their own world
//   R66 LEAGUE      twenty hunters, one week. Points have a daily end, so nobody has to stay up for them
//   R67 GIFTS       a summon coin a day for a hunter you have met
//   R68 GUIDES      an old hand walks a new hero's first hunt with them, and hears of it when they reach Lv 10
// SHARING IS A CHOICE (pr.crowd.on: asked once, a switch on the TOGETHER screen). Off: you see the others, they never see you.
// Everything a hunter shares: hero name, class, level, looks, and the area they hunt in. No typed words anywhere.
// pr.crowd = { on, wk, p, day, dn, k, got, tier, last, met: {id: {n, lv, c, at}}, sent: {d, ids}, guide, guided, guideOn, bossDay, bossN }
const CRW = { every: 60000, first: 9000, col: '#a8d8ff', dayMax: 1000, killMin: 10, boss: { ms: 900000, m: 150, burst: 0.05, rate: 0.035, minLv: 3, day: 6, say: 7000 }, ghost: { min: 45000, max: 90000, ms: 17000, near: 30, pace: 0.036 }, notes: 3,
  tiers: ['Wood', 'Bronze', 'Silver', 'Gold', 'Moon', 'Star'], do: { hunt: 'hunted here', boss: 'met a boss here', farm: 'worked the fields here', fish: 'fished here', town: 'walked here', summon: 'summoned cards', cave: 'came out of a cave here', rest: 'rested here' } };
// (the numbers of these words are what is stored: only ever add at the end, 64 at most)
const CR_NOTES = ['Good hunting ahead.', 'Rest here a while.', 'What a lovely spot.', 'Watch your step here.', 'Strong foes nearby. Be ready.', 'You are doing well.', 'Eat something first.', 'Try fire here.', 'Try ice here.', 'Dodge, then strike.', 'Treasure is close, I think.', 'Do not give up!', 'I fell here once. Now I do not.', 'Look at the sky tonight.',
  'Bring your dog.', 'Good luck with your summons.', 'My farm is better than this.', 'Turn back at night.', 'I found a good card here.', 'Hello from another world.', 'You are not alone out here.', 'The view is best at dusk.', 'Take your time.', 'One more fight, then bed.', 'Thank you for reading this.'];
const CRX = { d: null, t: CRW.first, busy: false, off: 0, kills: 0, kb: 0, pb: 0, bt: 0, area: '', notes: [], nAt: 0, ghost: null, gT: 26000, waved: new Set(), B: null, seen: null, thanked: new Set(), test: false };
const crPr = pr => { const C = pr.crowd = pr.crowd && typeof pr.crowd === 'object' ? pr.crowd : {}; if (!C.met || typeof C.met !== 'object') C.met = {}; return C; };
const crShare = pr => !!(pr && pr.crowd && pr.crowd.on === true);
const crPost = (what, body) => fetch(srvUrl('crowd/' + what), { method: 'POST', body: JSON.stringify(Object.assign({ k: visKey() }, body)) }).then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) throw Object.assign(new Error(j.err || 'no answer'), { code: r.status }); return j; }));
const crMe = pr => ({ on: crShare(pr), ...(crShare(pr) ? { name: netName(pr), cls: pr.cls || 0, lv: pr.lv || 1, look: pr.look || {} } : {}) });
const crNow = () => Date.now() + CRX.off, crWeek = () => Math.floor((crNow() / 864e5 + 3) / 7), crNum = n => Math.round(n || 0).toLocaleString();
const crwCan = g => !!(g && g.profile && g.scene !== 'title' && invServer() && !stayGuest(g) && !(g.net && g.net.oraid));
// an area's name for the server: the same place in every hunter's world, whatever its seed
const crArea = (g, R = null) => { const w = g.world; if (!w || !w.overworld || w.interior || w.home || w.cave || w.rift || !w.player) return ''; R = R || regionAt(w.player.x); return R ? `${R.town ? 't' + R.town : String(R.map || R.key).replace(/[^A-Za-z0-9_@-]/g, '-').slice(0, 20)}` : ''; };
const crDoing = g => { const w = g.world, t = performance.now(); return g.scene !== 'world' || !w ? 'rest' : CRX.B && CRX.B.m ? 'boss' : w.cave || w.rockCave ? 'cave' : w.overworld && inTown(w.player.x) ? 'town' : t - (CRX.farmAt || -1e9) < 120000 ? 'farm' : t - (CRX.killAt || -1e9) < 90000 ? 'hunt' : 'rest'; };

// ---- this week's own numbers: points for the league, kills for everyone's goal
function crWk(g) { const C = crPr(g.profile), wk = crWeek(); if (C.wk !== wk) { if (C.wk && C.p >= 50) C.last = { wk: C.wk, p: C.p }; C.wk = wk; C.p = 0; C.k = 0; C.ek = 0; C.wme = 0; C.got = 0; } return C; }
function crPoints(g, n) { const C = crWk(g), d = jrnDay(); if (C.day !== d) { C.day = d; C.dn = 0; } n = Math.min(n, CRW.dayMax - C.dn); if (n > 0) { C.dn += n; C.p += n; } }
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (m && !m.ally && !m.pet && !m.dummy && !stayGuest(game)) {
  const now = performance.now(), C = crWk(game); if (now - CRX.bt > 60000) { CRX.bt = now; CRX.pb = 0; } CRX.killAt = now;
  wdKill(game, m); if (m.wboss) crBossPaid(game, m); else if (m.boss || m.miniBoss || m.eveBoss) crPoints(game, 15); else if (CRX.pb < CRW.killMin) { CRX.pb++; crPoints(game, 1); }
} } catch (e) { console.warn('crowd kill', e); } return out; }; }
// (goals, the hunt chest and farm work are read off the save once a second)
function crWatch(g) {
  const pr = g.profile, J = pr.tonight || {}, s = { pr, g3: pr.goals3 || 0, ch: (J.chest && J.chest.got) || 0, f: farmMark(pr) }, o = CRX.seen; CRX.seen = s; if (!o || o.pr !== pr) return;
  if (s.g3 > o.g3) crPoints(g, 20); if (s.ch > o.ch) crPoints(g, 30); if (s.f > o.f) { CRX.farmAt = performance.now(); crPoints(g, 2); }
}

// ---- the call a minute
function crSync(g) {
  const pr = g.profile, C = crWk(g), kills = Math.min(2000, Math.floor(C.ek || 0)), dmg = Math.min(WDG.call, Math.floor(C.w || 0)); CRX.busy = true;
  crPost('sync', { ...crMe(pr), area: crArea(g) || undefined, do: crDoing(g), kills, dmg, pts: C.p || 0, tier: C.tier || 0, blk: visBlkIds() }).then(r => {
    CRX.busy = false; if (g.profile !== pr) return; wdSent(g, r, kills, dmg); CRX.d = r; CRX.off = Math.abs(r.t - Date.now()) > 20000 ? r.t - Date.now() : 0; CRX.fail = 0;
    crGoalPay(g); crLove(g, r.love); crLast(g); visPr(pr).was = 1;
  }).catch(() => { CRX.busy = false; CRX.fail = (CRX.fail || 0) + 1; CRX.t = CRW.every * Math.min(5, CRX.fail); });
}
// ---- R64: the four gifts, for anyone with 20 of the kills
const CR_GIFTS = [['gold', (g, pr) => { const n = 500 + 40 * Math.min(100, pr.lv || 1); pr.gold = (pr.gold || 0) + n; return `+${crNum(n)} G`; }], ['4 summon coins', (g, pr) => { pr.coins = (pr.coins || 0) + 4; return '+4 summon coins'; }], ['80 Souls', (g, pr) => { pr.souls = (pr.souls || 0) + 80; return '+80 Souls'; }],
  ['an S card or better', g => { const c = gachaRoll(); c.tier = Math.max(6, c.tier); g.pickup({ kind: 'card', item: c, force: true }); return `${cardName(c)}, rank ${RANKS[c.tier]}`; }]];
function crGoalPay(g) {
  const D = CRX.d, C = crWk(g); if (!D || D.wk !== C.wk || (C.k || 0) < WDG.need) return; const n = Math.min(4, Math.floor(4 * D.goal / D.target)), L = [];
  while ((C.got || 0) < n) { L.push(CR_GIFTS[C.got || 0][1](g, g.profile)); C.got = (C.got || 0) + 1; } if (!L.length) return;
  g.toast(`World damage: this week’s bar is ${n * 25}% full · ${L.join(' · ')}`, '#ffe08a'); try { fgoalChime(JRN.notes); } catch (e) {} g.save();
}
function crLove(g, L) { if (!L || !(L.w || L.t)) return; const n = (L.w || 0) + (L.t || 0), gold = Math.min(20, n) * 50; g.profile.gold = (g.profile.gold || 0) + gold; g.toast(`♥ ${[L.t ? `${L.t} thanked your note` : '', L.w ? `${L.w} waved at your ghost` : ''].filter(Boolean).join(' · ')} · +${crNum(gold)} G`, HRT.col); g.save(); }
// ---- R66: how last week ended comes by letter
function crLast(g) {
  const pr = g.profile, C = crPr(pr), L = C.last; if (!L || CRX.lastAsk === L.wk) return; if (L.wk < crWeek() - 3) { C.last = null; return; } CRX.lastAsk = L.wk;
  crPost('last', { wk: L.wk }).then(r => {
    if (g.profile !== pr || !C.last) return; C.last = null; const n = r.place, up = n <= 5 && r.p >= 200 && (C.tier || 0) < CRW.tiers.length - 1, was = CRW.tiers[C.tier || 0]; if (up) C.tier = (C.tier || 0) + 1;
    sendMail(g, { key: `league${L.wk}`, title: `${was} League: place ${n} of ${r.of}`, from: 'The Guild of Hearthvale', text: `The week is over. You came in at place ${n} of ${r.of} with ${crNum(r.p)} points.${up ? ` You move up to the ${CRW.tiers[C.tier]} League.` : ''} Thank you for hunting with us.`, gifts: n === 1 ? { coins: 15, cards: [{ tier: 7 }] } : n <= 3 ? { coins: 10, cards: [{ tier: 6 }] } : n <= 10 ? { coins: 6, gold: 1500 } : { coins: 3, gold: 500 } }); g.save();
  }).catch(e => { if (e.code === 404) C.last = null; else CRX.lastAsk = 0; });
}

// ---- R61: a ghost. A figure only: nothing can hit it, and it hits nothing
function crHero(G) {
  const c = CLASSES[G.c] ? G.c : 0, P = randomProfile(c, clamp(Math.floor((G.l || 1) / 12), 0, 8)); P.lv = clamp(G.l | 0 || 1, 1, LV_TOP); P.look = Object.assign({}, P.look, G.k && typeof G.k === 'object' ? G.k : {}, { name: visClean(G.n) });
  const a = makePlayerActor(P, 0, 0, 0); a.alpha = 0; a.crGhost = true; setAnim(a, 'walk', true); return a;
}
const crAgo = at => { const m = (crNow() / 1000 - at) / 60; return m < 4 ? 'just now' : m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function crGhostGo(g, G) {
  const w = g.world, p = w.player, s = Math.random() < 0.5 ? -1 : 1, y = rand(-26, 34); let a; try { a = crHero(G); } catch (e) { return null; }
  const A = findOpen(w, p.x - s * 150, p.y + y), B = findOpen(w, p.x + s * 170, p.y + y * 0.5); if (!A || !B || Math.hypot(A.x - B.x, A.y - B.y) < 140) return null;
  a.x = A.x; a.y = A.y; a.dir = B.x > A.x ? 1 : 3; return (CRX.ghost = { G, a, w, to: B, t: 0, stop: 0 });
}
function crGhostTick(g, dt) {
  const w = g.world, p = w.player, X = CRX.ghost;
  if (!X) {
    if (!CRX.d || !w.overworld || w.interior || p.dead || p.driving || g.omg || g.invChamp || w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && a.chasing) || (CRX.gT -= dt) > 0) return; CRX.gT = rand(CRW.ghost.min, CRW.ghost.max);
    const L = (CRX.d.ghosts || []).filter(q => !CRX.shown || !CRX.shown.includes(q.id)), G = L.find(q => q.here) || L[0]; if (!G) { CRX.shown = []; return; } CRX.shown = (CRX.shown || []).concat(G.id).slice(-5); crGhostGo(g, G); return;
  }
  if (X.w !== w || X.t > CRW.ghost.ms) { CRX.ghost = null; return; } const a = X.a, d = Math.hypot(X.to.x - a.x, X.to.y - a.y); X.t += dt; a.t += dt;
  const near = Math.hypot(p.x - a.x, p.y - a.y) < CRW.ghost.near; if (near && !X.said) { X.said = true; X.stop = 2600; a.dir = Math.abs(p.x - a.x) > Math.abs(p.y - a.y) ? (p.x > a.x ? 1 : 3) : p.y > a.y ? 2 : 0; setAnim(a, 'idle', true); crWave(g, X.G); }
  if (X.stop > 0) { X.stop -= dt; if (X.stop <= 0) { a.dir = X.to.x > a.x ? 1 : 3; setAnim(a, 'walk', true); } }
  else if (d > 4) { const k = Math.min(1, CRW.ghost.pace * dt / d); a.x += (X.to.x - a.x) * k; a.y += (X.to.y - a.y) * k; } else X.t = Math.max(X.t, CRW.ghost.ms - 900);
  const want = w.blocked(a.x, a.y) ? 0.18 : 0.6; a.alpha = Math.min(want, X.t / 1200 * want, Math.max(0, (CRW.ghost.ms - X.t) / 900) * want);
}
function crWave(g, G) {
  const pr = g.profile, C = crPr(pr); floatText(g.world, g.world.player.x, g.world.player.y - 44, '♥', HRT.col, 11); g.toast(`${visClean(G.n)} waves back at you`, CRW.col); C.met[G.id] = { n: visClean(G.n), lv: G.l, c: G.c, at: Date.now() }; const k = Object.keys(C.met); if (k.length > 40) delete C.met[k.sort((a, b) => C.met[a].at - C.met[b].at)[0]];
  if (!CRX.waved.has(G.id)) { CRX.waved.add(G.id); crPost('thank', { kind: 'ghost', id: G.id }).catch(() => {}); }
}
function crGhostDraw(X, now) {
  const a = X.a; if (!(a.alpha > 0.01)) return; drawActor(a, now);
  ctx.save(); for (let i = 0; i < 5; i++) { const q = (now / 1700 + i / 5) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * a.alpha; ctx.fillStyle = i % 2 ? '#ffffff' : CRW.col; ctx.fillRect(Math.round(a.x + Math.sin(i * 2.1 + now / 900) * 9), Math.round(a.y - 2 - q * 30), 1, 1); } ctx.restore();
  if (a.alpha > 0.15 && X.G) { const s = X.G.here ? `${CRW.do[X.G.d] || CRW.do.rest}, ${crAgo(X.G.at)}` : `passing through, ${crAgo(X.G.at)}`, x = a.x, y = a.y - 54; (X.w.lateDraw = X.w.lateDraw || []).push(() => worldTag([[`${visClean(X.G.n)} · Lv ${X.G.l}`, '#d8f0ff', 8], [s, '#ffffff', 7.5]], x, y)); }
}

// ---- R63: notes on the ground
function crNotesGet(g, a) {
  const w = g.world, R = regionAt(w.player.x); CRX.area = a; CRX.nAt = performance.now(); CRX.notes = [];
  crPost('notes', { area: a, blk: visBlkIds() }).then(r => {
    if (CRX.area !== a || g.world !== w) return; const L = [];
    for (const N of r.list || []) { if (L.length >= CRW.notes || !CR_NOTES[N.t]) continue; const s = findOpen(w, (R.ox + N.x * R.w) * T, (R.oy + N.y * R.h) * T); if (!s || w.blocked(s.x, s.y) || Math.hypot(s.x - w.entry?.x, s.y - w.entry?.y) < 30 || L.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 40) || w.actors.some(q => q.role && Math.hypot(q.x - s.x, q.y - s.y) < 34)) continue; L.push({ ...N, n: visClean(N.n), x: s.x, y: s.y }); }
    CRX.notes = L; CRX.nw = w;
  }).catch(() => {});
}
const crNoteNear = g => { const w = g.world, p = w && w.player; return p && CRX.nw === w ? CRX.notes.find(N => Math.hypot(N.x - p.x, N.y - p.y) < 24) : null; };
// (the letter of the mailbox at home, js/housemail.js, in cream: z is the size of its pixels)
const crLetter = (x, y, z = 1) => { x = Math.round(x - 5 * z); y = Math.round(y - 4 * z); const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a * z, y + b * z, w * z, h * z); }; R('#4a2e1a', 0, 0, 11, 8); R('#fff3cf', 1, 1, 9, 6); for (const [a, b] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 4], [7, 3], [8, 2], [9, 1]]) R('#c79a55', a, b, 1, 1); R('#d8534a', 5, 4, 1, 2); };
function crNoteDraw(N, near, now) {
  const x = Math.round(N.x), y = Math.round(N.y), b = Math.floor(now / 500 + x) % 2; ctx.fillStyle = 'rgba(20,14,30,0.35)'; ctx.fillRect(x - 6, y, 12, 2); swGlow(window.GAME.world, x, y - 5, 17, '#ffe9a8', 0.45 + 0.12 * Math.sin(now / 700)); crLetter(x, y - 5 - b); ctx.fillStyle = '#ffffff'; if (Math.floor(now / 300 + y) % 5 === 0) ctx.fillRect(x + 5, y - 11, 1, 1);
  if (near) (near.lateDraw = near.lateDraw || []).push(() => worldTag([[`“${CR_NOTES[N.t]}”`, '#fff6dc', 9], [`${N.me ? 'Your own note' : N.n}${N.th ? ` · ♥ ${N.th}` : ''}`, '#ffe9a8', 7.5], ...(N.me || CRX.thanked.has(N.u) ? [] : [[TOUCH.on ? 'TALK: say thanks' : 'Enter: say thanks', '#ffffff', 7.5]])], x, y - 44));
}
function crThank(g, N) { if (N.me || CRX.thanked.has(N.u)) return false; CRX.thanked.add(N.u); N.th = (N.th || 0) + 1; floatText(g.world, N.x, N.y - 18, '♥', HRT.col, 11); g.toast(`${N.n} will hear of your thanks`, HRT.col); crPost('thank', { kind: 'note', id: N.u }).catch(() => {}); return true; }
function crNoteLeave(g, t) {
  const w = g.world, p = w && w.player, a = crArea(g); if (!crShare(g.profile)) { crAsk(g, true); return; }
  if (!a || !p) { g.toast('A note needs open ground: a town or the Wilds', '#ffb07a'); return; } const R = regionAt(p.x); g.closeMenu();
  crPost('note', { ...crMe(g.profile), area: a, fx: (p.x / T - R.ox) / R.w, fy: (p.y / T - R.oy) / R.h, t }).then(r => { CRX.notes = CRX.notes.filter(N => !N.me); const s = findOpen(w, p.x + 14, p.y + 4); CRX.nw = w; CRX.notes.push({ u: r.u, n: netName(g.profile), x: s.x, y: s.y, t, th: 0, me: true }); g.toast('Your note lies here for whoever comes next', CRW.col); }).catch(e => g.toast(e.code === 429 ? 'That is enough notes for now' : 'The note could not be left. Try again in a moment', '#ffb07a'));
}

// ---- R65: the hour's boss. Everyone has their own copy; what counts is the share of it each has beaten (f, 0 to 1 of one hero's boss)
const CR_BOSS = ['Emberjaw', 'The Drowned Bell', 'Grandmother Thorn', 'Hollow Antler', 'The Quiet Giant', 'Saltwing', 'Mother of Moss', 'The Ninth Lantern'];
const crHour = () => Math.floor(crNow() / 3600000), crBossLeft = () => CRW.boss.ms - crNow() % 3600000;
function crBoss() { const h = crHour(); const g = window.GAME, pr = g && g.profile; if (!CRX.B || CRX.B.h !== h || CRX.B.pr !== pr) { const S = (pr && pr.crowd && pr.crowd.boss) || {}, o = S.h === h; CRX.B = { h, pr, f: o ? S.f || 0 : 0, need: 1, others: 0, n: 0, who: [], m: null, over: !!(o && S.over), pool: CRW.boss.burst, at: 0, hs: [] }; } return CRX.B; }
// (your part of this hour's boss is kept with the save: a reload neither loses it nor pays twice)
const crBossKeep = B => { if (B.pr) crPr(B.pr).boss = { h: B.h, f: +B.f.toFixed(4), over: B.over }; };
const crBossOpen = g => !!CRX.d && crBossLeft() > 0 && !crBoss().over && (g.profile.lv || 1) >= CRW.boss.minLv && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done');
const crBossSp = h => { const L = []; for (const Z of ZONES) for (const s of Z.mobs.concat(Z.mobs2 || [])) if (D.monsters[s] && !L.includes(s) && D.monsters[s].h > 34) L.push(s); L.sort(); return L[(h * 7) % L.length]; };
// (it falls when everybody's blows add up to its health, or when you have beaten a whole boss's worth yourself: nobody is left waiting for hunters who went home)
const crBossShare = B => clamp(Math.min(1 - (B.others + B.f) / B.need, 1 - B.f), 0, 1);
function crBossGo(g) {
  const w = g.world, p = w.player, B = crBoss(); if (B.m || !tripOut(g) || !w.overworld || w.interior || p.dead) { if (!B.m) g.toast('The world boss waits out in the Wilds', '#ffd27a'); return; }
  const s = eventSpot(w, 90, 170) || findOpen(w, p.x + 120, p.y), { R, rank } = zoneMobs(w, regionAt(p.x)), m = makeMonster(crBossSp(B.h), rank, s.x, s.y); if (inTown(s.x)) return;
  Object.assign(m, { region: R.zone, area: R.key, home: { ...s }, heavy: true, aggro: true, eve: true, scale: 2.1, label: CR_BOSS[B.h % CR_BOSS.length], wboss: { tag: '' }, def: 0, atk: m.atk * 0.6 });
  m.maxHp = Math.max(200, Math.round(p.atk * CRW.boss.m)); m.hp = Math.max(1, m.maxHp * crBossShare(B)); B.m = m; B.w = w; B.at = 0; B.last = performance.now(); w.actors.push(m); w.rings.push({ x: m.x, y: m.y, r: 44, t: 0, col: '#ffd27a' }, { x: m.x, y: m.y, r: 28, t: -140, col: '#ffffff' });
  g.banner = { kind: 'event', title: `✦ ${m.label} ✦`, sub: 'One boss for every hunter. Your blows add up', t: 0, dur: 3200 }; try { fgoalChime([392, 330, 262]); } catch (e) {}
}
// (a blow never fells it by itself: it takes from your share, at a pace no build can jump past, and the share is the health bar)
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => {
  const B = CRX.B; if (!def || !def.wboss || def.dead || !B || B.m !== def || B.fell) return base(world, att, def, opts, ...r);
  const BIG = 1e14; def.hp = BIG; let out; try { out = base(world, att, def, opts, ...r); } finally { const f = Math.min((BIG - def.hp) / def.maxHp, B.pool, 0.05); if (f > 0) { B.f = Math.min(1, B.f + f); B.pool -= f; } def.hp = Math.max(1, def.maxHp * crBossShare(B)); } return out;
}; }
function crBossEnd(g) { const B = CRX.B, m = B.m; if (!m || m.dead) return; B.fell = true; m.hp = 0; m.invuln = 0; if (m.state === 'air') { m.state = 'free'; m.z = 0; } }   // (combat.js fells whatever stands at 0)
function crBossPaid(g, m) {
  const B = CRX.B, pr = g.profile, C = crPr(pr), w = g.world, d = jrnDay(); if (!B || B.over) return; B.over = true; B.m = null; B.hs = []; crBossTell(g); if (C.bossDay !== d) { C.bossDay = d; C.bossN = 0; } if (B.f < 0.05) { g.toast('The world boss has fallen', '#ffd27a'); return; } C.bossN++; if (C.bossN > CRW.boss.day) { g.toast('The world boss has fallen · today’s gifts are all yours already', '#ffd27a'); return; }
  const c = gachaRoll(), first = C.bossN === 1; c.tier = Math.max(c.tier, first ? 6 : 4); w.drops.push({ kind: 'card', item: c, x: m.x, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + 4; pr.gold = (pr.gold || 0) + 800; crPoints(g, 40);
  g.toast(`${m.label} falls! ${B.n > 1 ? `${B.n} hunters did it together · ` : ''}+4 summon coins · +800 G · a rank ${RANKS[c.tier]} card`, '#ffd27a'); try { fgoalChime([523, 659, 784]); } catch (e) {} g.save();
}
function crBossTell(g) {
  const B = CRX.B, sent = B.f; B.at = performance.now(); crBossKeep(B);
  crPost('boss', { ...crMe(g.profile), f: sent }).then(r => {
    if (CRX.B !== B) return; if (r.n) B.n = r.n; if (r.late) { if (r.down && B.m) { B.others = B.need; } else B.alone = true; return; } B.need = r.need; B.others = Math.max(0, (1 - r.left) * r.need - sent); B.down = r.down;
    if (B.over || !B.m) return; const w = B.w, L = (r.who || []).slice(0, 3); while (B.hs.length > L.length) B.hs.pop();
    L.forEach((q, i) => { if (B.hs[i] && B.hs[i].n === q.n) return; try { const a = crHero({ n: q.n, c: q.c, k: q.k, l: 30 }); a.alpha = 0.55; setAnim(a, 'attack', true); B.hs[i] = { n: q.n, a, w }; } catch (e) {} });
  }).catch(() => {});
}
function crBossTick(g, dt) {
  const B = CRX.B, w = g.world, p = w.player; if (!B || !B.m) return; const m = B.m; B.pool = Math.min(CRW.boss.burst, B.pool + CRW.boss.rate * dt / 1000);
  if (m.dead || m.remove) { B.m = null; B.hs = []; return; }
  if (B.fell) return;
  if (B.w !== w || !w.actors.includes(m) || Math.hypot(m.x - p.x, m.y - p.y) > 720) { if (B.w) B.w.actors = B.w.actors.filter(q => q !== m); B.m = null; B.hs = []; return; }
  // (poison and burning take health directly: counted the same way)
  const want = m.maxHp * crBossShare(B); if (m.hp < want - 1) { const f = Math.min((want - m.hp) / m.maxHp, B.pool); B.f = Math.min(1, B.f + f); B.pool -= f; } m.hp = Math.max(1, m.maxHp * crBossShare(B));
  if (crBossLeft() <= -60000) { w.actors = w.actors.filter(q => q !== m); w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: '#ffd27a' }); B.m = null; B.hs = []; B.over = true; g.toast(`${m.label} goes back to sleep. It returns with the next hour`, '#ffd27a'); return; }
  if (performance.now() - B.at > 8000) crBossTell(g); if (crBossShare(B) <= 0.001) { crBossEnd(g); return; }
  m.wboss.tag = B.n > 1 ? `${B.n} hunters` : 'World boss';
  B.hs.forEach((H, i) => { const a = H.a, s = i % 2 ? 1 : -1, x = m.x + s * (34 + i * 7), y = m.y + 8 - i * 9; a.x += (x - a.x) * Math.min(1, dt / 300); a.y += (y - a.y) * Math.min(1, dt / 300); if (!H.on) { H.on = true; a.x = x; a.y = y; } a.dir = s > 0 ? 3 : 1; a.t += dt; });
}

// ---- R67: a coin for a friend. Friends are hunters you met: worlds visited, visitors, ghosts waved at
function crFriends(pr) {
  const V = visPr(pr), C = crPr(pr), B = visBlkIds(), M = {}; for (const [id, s] of Object.entries(C.met)) M[id] = { id, n: s.n, lv: s.lv, c: s.c, at: s.at }; for (const b of V.book) if (b.id) M[b.id] = { id: b.id, n: b.n, lv: b.lv, c: b.c, at: b.at }; for (const [id, s] of Object.entries(V.stamps)) M[id] = { id, n: s.n, lv: s.lv, c: s.c, at: s.at };
  return Object.values(M).filter(q => /^[0-9a-f]{16}$/.test(q.id) && !B.includes(q.id)).sort((a, b) => b.at - a.at).slice(0, 40);
}
const crSent = pr => { const C = crPr(pr), d = jrnDay(); if (!C.sent || C.sent.d !== d) C.sent = { d, ids: [] }; return C.sent.ids; };
function crGift(g, F) {
  const pr = g.profile, S = crSent(pr); if (S.includes(F.id)) return; if (S.length >= 5) { g.toast('Five gifts a day. Tomorrow again', '#c9c1a8'); return; } if (!crShare(pr)) { crAsk(g, true); return; }
  S.push(F.id); crPost('gift', { to: F.id, name: netName(pr), lv: pr.lv || 1, cls: pr.cls || 0 }).then(() => { g.toast(`A summon coin is on its way to ${visClean(F.n)}`, HRT.col); g.save(); }).catch(e => { if (e.code !== 429) S.splice(S.indexOf(F.id), 1); g.toast(e.code === 429 ? e.message : 'The gift could not be sent. Try again in a moment', '#ffb07a'); });
}
{ const base = visGiftIn; visGiftIn = (game, G) => {
  if (!G || (G.i !== 'coin' && G.i !== 'guide')) return base(game, G); if (visBlkIds().includes(G.id)) return; const n = visClean(G.name);
  if (G.i === 'coin') { crPr(game.profile).met[G.id] = { n, lv: G.lv, c: G.cls, at: Date.now() }; sendMail(game, { title: `A coin from ${n}`, from: `${n}, Lv ${G.lv}`, text: `${n} thought of you today and sent a summon coin. You can send one back: WANDER, then TOGETHER, then FRIENDS.`, gifts: { coins: 1 } }); }
  else { const C = crPr(game.profile); C.taught = (C.taught || 0) + 1; sendMail(game, { title: `${n} has grown up`, from: 'The Guild of Hearthvale', text: `${n} took their first steps beside your echo, and reached level ${G.lv} today. That is ${C.taught} young hunter${C.taught > 1 ? 's' : ''} you have guided. Thank you.`, gifts: { coins: 10, gold: 1000 } }); }
}; }

// ---- R68: guides
const GDE = { lv: 30, grown: 10, col: '#ffe08a', say: ['Stay close. We do this one together.', 'Blow, blow, step back. There is no hurry.', 'Your cards are on Q, E and R. Use them often!', 'When you are tired, go home. It will all still be here.'] };
const guideWant = g => { const pr = g.profile, C = crPr(pr); return !!(pr.firstDay && pr.firstDay.step === 'done' && !C.guide && (pr.lv || 1) < GDE.grown && (pr.playMs || 0) < 3600000 && tripOn(g) && !g.visEcho && !eveShared(g)); };
function guideFind(g) { if (CRX.gAsk) return; CRX.gAsk = true; crPost('guide', { find: 1 }).then(E => { if (E && E.p && CLASSES[E.p.cls]) CRX.guide = E; }).catch(() => { setTimeout(() => { CRX.gAsk = false; }, 240000); }); }   // (nobody guides yet: asked again in a few minutes)
function guideGo(g) {
  const E = CRX.guide, pr = g.profile; let P; try { P = visEchoHero(E); } catch (e) { CRX.guide = null; return; } const vis = { id: E.id, name: netName(P), lv: P.lv, cls: P.cls, gave: false }; CRX.guide = null; crPr(pr).guide = E.id;
  g.visEcho = { P, vis, w0: null, in: false, hunt: true, have: 0, D: {}, cast: 0, a: null, w: null, guide: true, sayT: 1800, sayI: 0 }; g.toast(`${vis.name} walks with you: ${VIS.goal.need} monsters, then they rest`, GDE.col); g.save();
}
{ const base = visEchoActor; visEchoActor = (E, ...r) => { const a = base(E, ...r); if (E.guide) { a.label = `GUIDE · ${E.vis.name}`; a.marker = GDE.col; } return a; }; }
function guideTick(g, dt) {
  const E = g.visEcho, pr = g.profile, C = crPr(pr); if (E && E.guide && E.a && !E.done && (E.sayT -= dt) <= 0 && E.sayI < GDE.say.length) { E.sayT = 22000; let s = GDE.say[E.sayI++]; if (TOUCH.on) s = s.replace('are on Q, E and R', 'are the three round buttons'); E.a.say = { s, t: 5200 }; }
  if (C.guide && !C.guided && (pr.lv || 1) >= GDE.grown && !CRX.gDone) { CRX.gDone = true; crPost('guide', { done: C.guide, name: netName(pr), lv: pr.lv }).then(() => { C.guided = true; g.save(); }).catch(() => { CRX.gDone = false; CRX.gWait = performance.now() + 120000; }); }
}
function guideSwitch(g) {
  const pr = g.profile, C = crPr(pr); if (C.guideOn) { C.guideOn = 0; g.save(); crPost('guide', { off: 1 }).catch(() => {}); g.toast('You no longer guide new hunters', '#c9c1a8'); return; }
  if ((pr.lv || 1) < GDE.lv) { g.toast(`Guides are Lv ${GDE.lv} or more`, '#ffb07a'); return; }
  zAsk({ title: 'BE A GUIDE?', name: 'Your echo walks with new hunters', nameCol: GDE.col, col: GDE.col, yes: 'YES', no: 'NOT NOW', lines: ['A copy of your hero helps them for one hunt.', 'They see your hero: name, class, level, look and gear.', 'You get a letter and 10 coins when one reaches Lv 10.'], onYes: () => guideSend(g, true) });
}
function guideSend(g, say) { const pr = g.profile, C = crPr(pr); crPost('guide', { p: visTrim(pr) }).then(() => { C.guideOn = Date.now(); g.save(); if (say) g.toast('Thank you. New hunters will meet your echo', GDE.col); }).catch(() => { if (say) g.toast('That did not work. Try again in a moment', '#ffb07a'); }); }

// ---- the one question, and the switch
function crAsk(g, again) {
  const C = crPr(g.profile); C.asked = true;
  zAsk({ stay: true, title: 'MEET OTHER HUNTERS?', name: again ? 'This needs SHOW ME TO OTHERS' : 'Your hero can join the others', nameCol: CRW.col, col: CRW.col, yes: 'YES', no: 'NOT NOW', lines: ['Your ghost walks in their worlds, and you join the weekly league.', 'They see your hero: name, class, level, look and which area.', 'Change it any time: WANDER, then TOGETHER.'],
    onYes: () => { C.on = true; g.save(); CRX.t = 0; g.toast('The others can see you now', CRW.col); }, onNo: () => { C.on = C.on === true; g.save(); } });
}
// ---- THE TOGETHER SCREEN
function crowdMenu(tab = 0) { return { type: 'crowd', tab, cur: 0, scroll: 0, t: 0 }; }
const crEnds = () => { const ms = (7 - ((crNow() / 864e5 + 3) % 7)) * 864e5, h = Math.floor(ms / 3600000); return h >= 24 ? `${Math.floor(h / 24)} day${h >= 48 ? 's' : ''}` : `${Math.max(1, h)} h`; }, crClock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
function crowdRows(g, m) {
  const pr = g.profile, C = crWk(g), D = CRX.d;
  if (m.tab === 1) return ((D && D.league && D.league.rows) || []).map((q, i) => ({ name: `${i + 1}. ${visClean(q.n)}`, col: q.me ? '#ffe08a' : i < 3 ? '#fff6dc' : undefined, sub: `Lv ${q.l} ${visClass(q.c)}${q.me ? ' · you' : ''}`, right: crNum(q.me ? Math.max(q.p, C.p || 0) : q.p), draw: i < 3 ? VIC.cup : VIC.hunter }));
  if (m.tab === 2) { const S = crSent(pr); return crFriends(pr).map(F => ({ id: 'gift', F, name: `${visClean(F.n)} · Lv ${F.lv}`, sub: `${visClass(F.c || 0)} · ${S.includes(F.id) ? 'your coin is on its way' : 'send a summon coin, it costs you nothing'}`, right: S.includes(F.id) ? 'SENT' : 'SEND', rightCol: S.includes(F.id) ? '#8fffb0' : '#ffd23f', dim: S.includes(F.id), draw: VIC.hunter })); }
  if (m.tab === 3) return CR_NOTES.map((s, t) => ({ id: 'note', t, name: `“${s}”`, draw: (x, y) => crLetter(x, y, 1.5) }));
  const n = D ? D.open || 0 : 0, left = crBossLeft(), k = D ? Math.min(1, D.goal / D.target) : 0, nx = CR_GIFTS[C.got || 0], B = crBoss();
  return [{ id: 'wdmg', name: 'WORLD DAMAGE', col: '#ffe08a', sub: D && D.wdmg != null ? `Everyone’s damage · yours this week ${crNum(C.wme)}` : 'Looking for the others…', right: D && D.wdmg != null ? crNum(wdShown(g, performance.now())) : '', rightCol: '#ffd83f', draw: VIC.planet },
    { id: 'goal', name: 'THIS WEEK’S BAR', col: '#ffe08a', sub: D ? `${D.helpers ? `${D.helpers} hunter${D.helpers > 1 ? 's' : ''} · ` : ''}${(C.k || 0) < WDG.need ? `defeat ${WDG.need - Math.floor(C.k || 0)} more monsters for the gifts` : nx ? `next gift at ${((C.got || 0) + 1) * 25}%: ${nx[0]}` : 'all four gifts are yours'} · ends in ${crEnds()}` : 'Looking for the others…', right: `${Math.floor(k * 100)}%`, draw: VIC.gifts },
    { id: 'boss', name: 'WORLD BOSS', sub: B.over ? 'You were there this hour. Rest a while' : left > 0 ? `${CR_BOSS[B.h % CR_BOSS.length]} is awake, out in the Wilds` : 'The first 15 minutes of every hour, out in the Wilds', right: left > 0 && !B.over ? crClock(left) : `in ${Math.ceil((3600000 - crNow() % 3600000) / 60000)} min`, draw: VIC.boss },
    { id: 'join', name: 'JOIN A HUNTER', col: '#c8f0ff', sub: n ? `${n} world${n > 1 ? 's' : ''} open right now · one tap and you are there` : 'Nobody is open right now: you will meet an echo', draw: VIC.go },
    { id: 'share', name: 'SHOW ME TO OTHERS', sub: C.on ? 'They see your ghost, your notes and your place in the league' : 'Off: you see them, they never see you', right: C.on ? 'ON' : 'OFF', rightCol: C.on ? '#8fffb0' : '#c9c1a8', draw: VIC.glass },
    { id: 'guide', name: 'BE A GUIDE', sub: C.guideOn ? `Your echo helps new hunters${C.taught ? ` · ${C.taught} grown up` : ''}` : (pr.lv || 1) < GDE.lv ? `From Lv ${GDE.lv}: your echo helps new hunters` : 'Your echo walks a new hunter’s first hunt with them', right: C.guideOn ? 'ON' : 'OFF', rightCol: C.guideOn ? '#8fffb0' : '#c9c1a8', dim: (pr.lv || 1) < GDE.lv && !C.guideOn, draw: VIC.map }];
}
MAIN_MENU_UPDATE.crowd = (g, m, dt) => {
  m.t += dt; if (!m.asked && crwCan(g) && !CRX.busy && CRX.t < CRW.every - 15000) { m.asked = true; CRX.t = 0; } const rows = crowdRows(g, m), N = panelNav(m, rows.length, 4), pr = g.profile, C = crPr(pr); if (N.back || btnHit(VIS_CLOSE)) { g.closeMenu(); return; }
  if (!N.ok || m.t < 250) return; const r = rows[m.cur]; if (!r || r.dim) return;
  if (r.id === 'boss') { if (crBossOpen(g) && g.scene === 'world') { g.closeMenu(); crBossGo(g); } } else if (r.id === 'join') visFind(g); else if (r.id === 'guide') guideSwitch(g); else if (r.id === 'gift') crGift(g, r.F); else if (r.id === 'note') crNoteLeave(g, r.t);
  else if (r.id === 'share') { if (C.on) { C.on = false; g.save(); CRX.t = 0; g.toast('You are private again', '#c9c1a8'); } else crAsk(g); }
};
MAIN_MENU_DRAW.crowd = (g, m, now) => {
  const D = CRX.d, C = crWk(g), on = crShare(g.profile), lg = D && D.league, t = CRW.tiers[lg ? lg.t : C.tier || 0];
  panelMenu(m, { title: 'TOGETHER', tabs: ['TODAY', 'LEAGUE', 'FRIENDS', 'NOTES'], rows: crowdRows(g, m), buttons: [VIS_CLOSE], empty: !invServer() ? 'This needs the game online.' : m.tab === 2 ? 'Nobody yet. Wave at a ghost or visit a world.' : on ? 'Defeat a few monsters and your league opens in a minute.' : 'Turn on SHOW ME TO OTHERS to join the league.',
    info: m.tab === 1 ? `${t} League · top 5 move up · ends in ${crEnds()}` : m.tab === 2 ? `${5 - crSent(g.profile).length} of 5 gifts left today` : m.tab === 3 ? 'Pick one: it is left where you stand' : '' }, now);
};

// ---- the one line in the world: whatever matters most right now
TRIP.more.push(g => {
  if (!crwCan(g) || !CRX.d) return null; const w = g.world, B = CRX.B; if (B && B.m) return { s: `${B.m.label} ${Math.ceil(crBossShare(B) * 100)}%${B.n > 1 ? ` · ${B.n} hunters` : ''}`, col: '#ffd27a', p: 2 };
  if (CRX.guide && guideWant(g)) return { s: `Hunt with a guide: ${visClean(CRX.guide.p.look && CRX.guide.p.look.name)}, Lv ${CRX.guide.p.lv}`, col: GDE.col, p: 2, tap: () => guideGo(g) };
  if (crBossOpen(g) && !eveShared(g)) return tripOut(g) && w.overworld && !w.interior ? { s: `World boss ${crClock(crBossLeft())} · tap to fight`, col: '#ffd27a', p: 1, tap: () => crBossGo(g) } : { s: `World boss in the Wilds ${crClock(crBossLeft())}`, col: '#ffd27a', tap: () => g.openMenu(crowdMenu()) };
  if (CRX.d.open > 0 && !visWhyNot(g)) return { s: `${CRX.d.open} hunter${CRX.d.open > 1 ? 's' : ''} open · tap to join`, col: CRW.col, p: 1, tap: () => visFind(g) };
  const L = CRX.d.league, i = L ? L.rows.findIndex(q => q.me) : -1; if (i >= 0 && L.rows.length > 1) return { s: `${CRW.tiers[L.t]} League: place ${i + 1} of ${L.rows.length}`, col: CRW.col, p: -1, tap: () => g.openMenu(crowdMenu(1)) };
  return { s: `World damage: week ${Math.min(100, Math.floor(100 * CRX.d.goal / CRX.d.target))}%`, col: '#ffe08a', p: -1, tap: () => g.openMenu(crowdMenu()) };
});
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => {
  const r = base(w, now, items), g = window.GAME; if (!g || g.world !== w || !w.player) return r; const X = CRX.ghost, B = CRX.B, p = w.player;
  if (X && X.w === w) items.push({ y: X.a.y, draw: () => crGhostDraw(X, now) }); if (B && B.m && B.w === w) for (const H of B.hs) if (H.on) items.push({ y: H.a.y, draw: () => { crGhostDraw(H, now); const x = H.a.x, y = H.a.y - 46; (w.lateDraw = w.lateDraw || []).push(() => worldTag([[visClean(H.n), '#d8f0ff', 7.5]], x, y)); } });
  if (CRX.nw === w && w.overworld && !w.interior) for (const N of CRX.notes) if (Math.abs(N.x - p.x) < 440 && Math.abs(N.y - p.y) < 340) items.push({ y: N.y + 12, draw: () => crNoteDraw(N, !g.menu && Math.hypot(N.x - p.x, N.y - p.y) < 24 ? w : null, now) }); return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME; try { const w = g && g.world; if (w && w.player && g.profile && !g.menu && !stayGuest(g) && crwCan(g)) {
    if (hit('Enter')) { const N = crNoteNear(g); if (N && crThank(g, N)) { pressed.delete('Enter'); return; } }
    crGhostTick(g, dt); crBossTick(g, dt); guideTick(g, dt);
  } } catch (e) { if (!crSync.warned) { crSync.warned = true; console.warn('crowd', e); } } return uw(dt);
}; }
function crSecond(g) {
  if (!crwCan(g)) return; crWatch(g); const awake = performance.now() - STAY.at < STAY.idle && !document.hidden; if (awake && (CRX.t -= 1000) <= 0 && !CRX.busy) { CRX.t = CRW.every; crSync(g); } if (g.scene !== 'world' || !g.world || !g.world.player || stayGuest(g) || !CRX.d) return;
  const C = crPr(g.profile), a = crArea(g); if (a && !eveShared(g) && jrnReady(g.profile) && (a !== CRX.area || CRX.nw !== g.world && performance.now() - CRX.nAt > 5000 || performance.now() - CRX.nAt > 600000)) crNotesGet(g, a); if (guideWant(g)) guideFind(g); if (CRX.gWait && performance.now() > CRX.gWait) { CRX.gWait = 0; CRX.gDone = false; }
  if (C.on === undefined && !C.asked && (g.profile.playMs || 0) > 480000 && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done') && eveCalm(g) && !g.world.actors.some(q => q.kind === 'monster' && !q.ally && !q.dead && q.chasing)) crAsk(g);
  if (C.guideOn && Date.now() - C.guideOn > 7 * 864e5 && !CRX.gSent) { CRX.gSent = true; guideSend(g); }
  if (crBossOpen(g) && CRX.told !== crHour() && tripOut(g) && !g.banner && !eveShared(g) && crBossLeft() > 60000) { CRX.told = crHour(); g.toast(`${CR_BOSS[crHour() % CR_BOSS.length]} is awake! Tap World boss at the right`, '#ffd27a'); }
}
setInterval(() => { try { crSecond(window.GAME); } catch (e) { if (!crSecond.warned) { crSecond.warned = true; console.warn('crowd second', e); } } }, 1000);
