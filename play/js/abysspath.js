'use strict';
// THE WALK UP THE ABYSS (2026-12-28, the user: "make tthe abyss maps like a story each level is a mini zone you walk or take the wrong direction you
// face a monster with x3 your stats … simple, path that branch out you have 2 path sometimes three but each one either has a buff, a strong enemie").
//   A FLOOR    start at the foot, choose a path, choose again, then the hall with the floor's guards, and the gate up. A Warden's floor has one fork.
//   A PATH     says what waits on it (AP_KIND). The moment you step in, iron bars shut the others; a fight's way out opens when it is won.
//   WRONG WAYS from floor 3, at the second fork of about half the floors: a path that looks kind and holds THE OTHER YOU, three times as strong.
//              The lamp beside it is out up to floor 20; and Odo's note (AP_MARKS) always tells the truth about it.
//   THE STORY  is Odo the lamplighter's: a note on every floor (AP_STORY), kept to read again in the tower's menu.
// Rf.pt = { row: [[{ k, as }…]…] foot first, pick: [], at: the fork you are at, fight: 'room'|'hall'|null, n: the floor's foes } goes to friends with the
// run (net.js); the map is built from w.netRecipe.abP on every screen alike, the hall's own picture at its top.
const AP = { ox: 3, hall: { x0: 6, x1: 33, y0: 8, y1: 22 }, W: 40, top: 29, low: 56, rh: 10, cols: { 2: { w: 14, x: [4, 22] }, 3: { w: 10, x: [3, 15, 27] } }, land: { x0: 3, x1: 36 },
  three: 0.4, wrong: 0.5, wrongFrom: 3, lampTill: 20, other: 3, room: 0.4, hallShare: 0.6, elites: 4, cache: 10, spring: 0.12, odds: { foes: 3, elite: 3, gold: 1, bless: 2, spring: 2, cache: 2 }, goldFrom: 10,
  hue: [null, '#2c8a78', '#a04a30', '#3a6cb8', '#a04488'], cv: null, key: '', maps: {} };
AB.sh.other = 100;
const AP_KIND = {
  foes:   ['FOES', 'a pack in the way', '#ffffff'],
  elite:  ['STRONG FOES', 'fewer, worth more shards', '#ffb08a'],
  gold:   ['A GOLDEN ENEMY', 'ten times as strong', '#ffd23f'],
  bless:  ['A BLESSING', 'choose one of two', '#ffe08a'],
  spring: ['HEALING SPRING', 'rest a while', '#8fffc0'],
  cache:  ['SHARDS', 'a chest, no guards', '#d8b8ff'],
};

// ---- ODO'S NOTES. A floor without one of its own shows none (every second floor past 50)
const AP_STORY = {
  1: 'My name is Odo. I light lamps. The tower wanted one man for one night. Two silver, bring your own ladder.',
  2: 'There are more floors than they said. I have asked for three silver.',
  3: 'If you are reading this, one rule. I light a lamp by every good way. If a lamp is out, I left it out.',
  4: 'The ladder does not fit on the stairs. I left it on floor 2. If you saw it, it is mine.',
  5: 'Something large lives on this floor. I lit its lamp very quickly.',
  6: 'I ate my bread on the step. It was still warm. It was warm yesterday too.',
  7: 'My wife packed two apples. I have eaten three.',
  8: 'Somebody has been up here before me. The lamps were already lit. Good work, too. Neat wicks.',
  9: 'I called up the stairs to thank him. He only said thank you back.',
  10: 'A big one again. Every fifth floor. You could set a clock by it, if you had a clock and no sense.',
  11: 'I found a ladder today. It has my name on it, and the rung I broke in March.',
  12: 'He draws on the wall beside my notes. It is all arrows. He holds the chalk like a spoon.',
  13: 'I followed the arrows a little. Every one of them points where I would not go.',
  14: 'I took a wrong turn here. Only the once, and only a few steps. I came straight back.',
  15: 'The big one let me pass. It looked at me like a man who has already paid.',
  16: 'I am fairly sure I came straight back.',
  17: 'There is a man on the stairs below me. He stops when I stop.',
  18: 'I went down to shake his hand. He has my coat on. It fits him better.',
  19: 'He is three times as strong as I am. I know because he carried the ladder up.',
  20: 'So that is what a wrong way does. It lets you go, and it keeps a copy.',
  21: 'He has started lighting lamps. All of them, good way or bad. So forget the lamps. Read what I write.',
  22: 'He still can’t write. If it is in words, it is from me.',
  23: 'We met at the spring. I asked what he wants. He held out his hand for my apple.',
  24: 'I gave it to him. He did not know what it was for. I had to show him.',
  25: 'The big one took one look at the two of us and sat down again. It will get up for you.',
  26: 'He follows me at ten steps. I said five is friendlier. He counted it out.',
  27: 'My wife would like him. He does not talk and he carries things.',
  28: 'There are others up here. A baker, two soldiers, a girl with a kite. Everyone who ever turned wrong.',
  29: 'The baker is kneading. There is no dough. I said it smelled good.',
  30: 'The big ones keep them in. I had thought they were keeping us out.',
  31: 'I have been up here one night. My beard disagrees.',
  32: 'I did the sum on the wall and got eleven years. I did it again and got twelve, so I stopped.',
  33: 'Two silver.',
  34: 'I would like to go down now. He is standing on the stairs. He shakes his head, very politely.',
  35: 'I told the big one I was expected at home. It looked at him, and he looked at the floor.',
  36: 'He took me to a window. You can see my street from it. Somebody lights the lamps there every evening.',
  37: 'He does it well. Neat wicks.',
  38: 'A man comes out of my door at six and goes back in at seven. My wife waves to him.',
  39: 'I asked the other one how long he has been behind me. He pointed at the wall, at my first note, and then above it.',
  40: 'I looked at my hands for a while on this floor. Then I lit the lamp.',
  41: 'If I came straight back, then who is that at my door?',
  42: 'The other one gave me half an apple. He had been saving it.',
  43: 'A goddess lives above floor 50. He drew her for me. He has been practising.',
  44: 'I have one question for her. I keep making it shorter.',
  45: 'The big one here looks tired. I know the look. It is the nights.',
  46: 'It was: which one of us is Odo? Now it is only: which?',
  47: 'Nine of them walk with us now. The baker brought a basket. We all thanked him for what was in it.',
  48: 'I wrote my wife a letter. Then I thought about who would be reading it to her.',
  49: 'If you meet the man who lights my street, tell him the wick on the corner lamp is short.',
  50: 'One more big one, then a bench, I am told. I would climb fifty floors for a bench. I have.',
  51: 'I asked her which. She said, you are the one who lights the lamps. I said that is no answer. She gave me a cushion.',
  53: 'She sells things for jewels. She let me look at a wick. It was a very good wick.',
  55: 'She says the tower only keeps people who stop at a fork and wonder about the other way.',
  57: 'I did wonder. It was a nice looking way. It smelled of bread.',
  59: 'The girl with the kite is called Pim. She turned wrong because her brother told her not to.',
  61: 'Pim asked if the girl at home still has a kite. I said I had seen it from the window. I had not.',
  63: 'The lamps are further apart up here. I have started carrying two.',
  65: 'The big one used to be his dog, the baker says. He threw it nothing. It brought it back.',
  67: 'The other one said his first word. It was lamp. I had to go and stand somewhere else for a bit.',
  69: 'His second word was left. It was left, too.',
  71: 'I have stopped writing the other one. He is Odo. I have been called worse.',
  73: 'That leaves me without a name. It is like the ladder. You notice how light you are on the stairs.',
  75: 'The big one asked who goes there. We all looked at each other.',
  77: 'Some of them went back down. They got as far as the window and stayed.',
  79: 'The soldiers play cards. They have no cards. One of them cheats.',
  81: 'Odo does the lamps on the left and I do the right. We are done by noon. There is no noon.',
  83: 'Pim asked what is at the top. A lamp, I said, probably. She asked who lights it.',
  85: 'The big one let her pat it.',
  87: 'Somebody new came up today. Good boots. They fight like they are late for something.',
  89: 'I would have said hello. I am told we are a lot to meet on a staircase.',
  91: 'You are quick, whoever you are. We can hear you two floors down. Mind the third step.',
  93: 'If you turned wrong on the way here, one of yours is with us now. It is doing fine. It has your walk.',
  95: 'I told the big one what you look like, so it would not be rude.',
  97: 'We can see the top from here. The lamp is out.',
  99: 'I am not sure it should be me who lights it. I have written that down, and I have the match in my hand.',
  100: 'It is lit. Go home by the good way. If my wife waves, wave.',
};
// (what he writes at the second fork: where the wrong way is, always true, or that there is none)
const AP_MARKS = {
  bad: ['Not the {d} one. I went and looked so you don’t have to.', 'The {d} way smells of fresh bread. Nobody bakes on that side.', 'Somebody who isn’t me has swept the {d} path. Leave it.', 'I count my steps. On the {d} way I counted somebody else’s.',
    'The {d} one looks the nicest. That is how it got me.', 'He came out of the {d} way this morning, whistling. I don’t whistle.', 'My chalk won’t write on the {d} wall. I would listen to the chalk.', 'I waved down the {d} way. I waved back.'],
  ok: { 2: ['Both ways are fine here. I checked.', 'Nothing wrong with either of these. I did look.', 'Left or right, please yourself. They are both good.'], 3: ['All three are fine. I checked twice.', 'Nothing wrong on this floor. Take the one you like.', 'Three good ways. I had to sit down.'] },
};
const apWhere = (i, n) => (i === 0 ? 'left' : i === n - 1 ? 'right' : 'middle');
function apNote(Rf) {
  const pt = Rf.pt; if (!pt || pt.fight || Rf.ph) return ''; const r = pt.at, L = pt.row[r];
  if (r === 0) return AP_STORY[Rf.floor] || ''; if (!L || pt.pick[r] != null) return '';
  const bad = L.findIndex(o => o.k === 'wrong'), S = bad >= 0 ? AP_MARKS.bad : AP_MARKS.ok[L.length]; return S[pt.s % S.length].replace('{d}', apWhere(bad, L.length));
}

// ---- THE PLAN OF A FLOOR
function apFork(f, n, wrong) {
  const has = { ...AP.odds }; if (f < AP.goldFrom) delete has.gold; const out = [];
  while (out.length < n) { let r = Math.random() * Object.values(has).reduce((a, b) => a + b, 0), k = null; for (const q in has) { k = q; if ((r -= has[q]) < 0) break; } delete has[k]; out.push({ k }); }
  if (!out.some(o => ['foes', 'elite', 'gold'].includes(o.k))) out[randi(0, n - 1)] = { k: Math.random() < 0.5 ? 'foes' : 'elite' };   // (never a fork with no fight at all)
  if (wrong) { const left = ['bless', 'spring', 'cache'].filter(k => !out.some(o => o.k === k)); out[randi(0, n - 1)] = { k: 'wrong', as: pick(left) }; }
  return out;
}
function apPlan(f) {
  const n = () => (Math.random() < AP.three ? 3 : 2), boss = towerBoss(f), row = [apFork(f, n(), false)];
  if (!boss) row.push(apFork(f, f < AP.wrongFrom ? 2 : n(), f === AP.wrongFrom || (f > AP.wrongFrom && Math.random() < AP.wrong)));
  return { row, pick: [], at: 0, fight: null, n: null, s: randi(0, 997) };
}

// ---- THE MAP: rooms in tiles, foot of the floor at the bottom
const apRow = (cnt, r) => { const top = r === cnt.length - 1, C = AP.cols[cnt[r]], y0 = top ? AP.top : AP.low; return { L: { x0: AP.land.x0, x1: AP.land.x1, y0: y0 + 16, y1: y0 + 20 + (r === 0 ? 1 : 0) }, rooms: C.x.map(x => ({ x0: x, x1: x + C.w - 1, y0, y1: y0 + AP.rh - 1, c: x + C.w / 2 })) }; };
const apCnt = pt => pt.row.map(q => q.length);
const apRows = pt => { const cnt = apCnt(pt); return cnt.map((n, r) => apRow(cnt, r)); };
function apMap(cnt) {
  const key = cnt.join(); if (AP.maps[key]) return AP.maps[key]; const W = AP.W, R = cnt.map((n, r) => apRow(cnt, r)), h = R[0].L.y1 + 11,   // (room below, so you start in the middle of the screen, clear of the note and the skill bar)
     solid = new Uint8Array(W * h).fill(1), cut = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) solid[y * W + x] = 0; };
  const H = AP.hall; cut(H.x0, H.y0, H.x1, H.y1);
  R.forEach((Q, r) => { cut(Q.L.x0, Q.L.y0, Q.L.x1, Q.L.y1); for (const q of Q.rooms) { cut(q.x0, q.y0, q.x1, q.y1); const up = r === R.length - 1 ? H.y1 : R[r + 1].L.y1; cut(q.c - 2, up + 1, q.c + 1, q.y0 - 1); cut(q.c - 2, q.y1 + 1, q.c + 1, Q.L.y0 - 1); } });
  const M0 = evilCourtMap(); return (AP.maps[key] = Object.assign({}, M0, { w: W, h, solid, reach: solid.map(v => (v ? 0 : 1)), ground: new Uint8Array(W * h), overlay: null, objB: [], objA: [] }));
}
// the picture: the hall as it is, and below it rooms laid out of the hall's own stones (floor, wall pieces, edges, carpet), in its chapter's colour
function apPic(src, cnt, P) {
  const key = [P.i, P.hue, P.s, cnt].join('|'); if (AP.key === key) return AP.cv;
  const M = apMap(cnt), S = T, c = document.createElement('canvas'); c.width = M.w * S; c.height = M.h * S; const g = c.getContext('2d'), R = cnt.map((n, r) => apRow(cnt, r)); let sd = P.s * 7919 + 13; const rnd = n => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >> 8) % n; };
  g.imageSmoothingEnabled = false; g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, AP.ox * S, 0);
  const cp = (sx, sy, w, h, x, y) => g.drawImage(src, sx, sy, w, h, x, y, w, h);
  const floor = (x, y, w, h) => { for (let yy = 0; yy < h; yy += 48) for (let xx = 0; xx < w; xx += 32) { const ww = Math.min(32, w - xx), hh = Math.min(48, h - yy); cp(112 + 32 * rnd(10), 192, ww, hh, x + xx, y + yy); } };
  // pieces of the back wall, 72 px tall: pillar, window, banners
  const PC = { P: [[112, 16], [160, 16], [224, 16], [304, 16], [368, 16], [416, 16]], W: [[128, 32], [384, 32]], B: [[48, 64], [432, 64]], b: [[176, 48], [320, 48]] };
  const RUN = { 48: 'WP', '48r': 'PW', 80: 'BP', '80r': 'PB', 96: 'PBP', 128: 'PbbP', 224: 'PBPWPBP' };
  const wall = (x, y, w, right) => { let at = x; for (const k of RUN[(right && RUN[w + 'r']) ? w + 'r' : w] || '') { const q = PC[k][rnd(PC[k].length)]; cp(q[0], 64, q[1], 72, at, y - 72); at += q[1]; } };
  const area = (q, ways, downs) => {
    const x = q.x0 * S, y = q.y0 * S, w = (q.x1 - q.x0 + 1) * S, h = (q.y1 - q.y0 + 1) * S; floor(x, y, w, h);
    let at = x; for (const W2 of [...ways.map(v => (v - 2) * S), x + w]) { if (W2 > at) wall(at, y, W2 - at, at !== x && W2 === x + w); at = W2 + 64; }
    for (let yy = -64; yy < h; yy += 32) { const hh = Math.min(32, h - yy), sy = 176 + 32 * rnd(4); cp(40, sy, 8, hh, x - 8, y + yy); cp(496, sy, 8, hh, x + w, y + yy); }
    for (let xx = -8; xx < w + 8; xx += 32) cp(80 + 32 * rnd(8), 368, Math.min(32, w + 8 - xx), 10, x + xx, y + h);
    if (P.carpet !== 0 && h > 100) cp(176 + 16 * rnd(4), 240 + 16 * rnd(2), 96, 64, x + w / 2 - 48, y + h / 2 - 32);
    for (const v of downs) void v;
  };
  const way = (cx, yTop, yBot) => { const x = (cx - 2) * S; floor(x, yTop, 64, yBot - yTop); for (let yy = yTop + 10; yy < yBot - 72; yy += 16) { cp(40, 192, 8, Math.min(16, yBot - 72 - yy), x - 8, yy); cp(496, 192, 8, Math.min(16, yBot - 72 - yy), x + 64, yy); } g.fillStyle = 'rgba(8,4,18,0.28)'; g.fillRect(x, yBot - 72, 64, 72); };
  R.forEach((Q, r) => { area(Q.L, Q.rooms.map(q => q.c), []); for (const q of Q.rooms) area(q, [q.c], [q.c]); });
  R.forEach((Q, r) => { for (const q of Q.rooms) { way(q.c, (q.y1 + 1) * S, Q.L.y0 * S); way(q.c, ((r === R.length - 1 ? AP.hall.y1 : R[r + 1].L.y1) + 1) * S, q.y0 * S); } });
  if (AP.hue[P.hue]) { g.globalCompositeOperation = 'color'; g.globalAlpha = 0.3; g.fillStyle = AP.hue[P.hue]; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  AP.key = key; AP.cv = c; return c;
}
const apSrc = i => { const im = img(AB_HALL.src(i)); return im && im.complete && im.naturalWidth ? im : null; };
function apDress(w, i, P) {
  const M = apMap(P.cnt), R0 = apRow(P.cnt, 0); w.map = M; w.bounds = { x0: 0, y0: 0, x1: M.w * T, y1: M.h * T }; w.objects = []; w._grid = null; w.abLook = 'p'; w.apKey = [i, P.hue, P.s].join(); const key = w.apKey, wall = blockedFn(w);
  w.blocked = (x, y, a) => wall(x, y, a) || apBarred(w, x, y); w.tileSolid = (x, y) => mapSolidAt(M, x, y); w.apStart = { x: AP.W * T / 2, y: R0.L.y1 * T - 4 };
  const src = apSrc(i); if (src) { w.bg = apPic(src, P.cnt, P); return; }
  const c = document.createElement('canvas'); c.width = M.w * T; c.height = M.h * T; const g = c.getContext('2d'); g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#343044'; for (let k = 0; k < M.solid.length; k++) if (!M.solid[k]) g.fillRect((k % M.w) * T, Math.floor(k / M.w) * T, T, T); w.bg = c;
  img(AB_HALL.src(i)).addEventListener('load', () => { const s = apSrc(i); if (s && w.apKey === key && w.abLook === 'p') w.bg = apPic(s, P.cnt, P); }, { once: true });
}
{ const base = abDress; abDress = (w, i) => { w.apStart = null; w.apKey = ''; const r = base(w, i); w.bounds = { x0: 0, y0: 0, x1: w.map.w * T, y1: w.map.h * T }; return r; }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.r && T2.r.abP) apDress(w, T2.r.abHall, T2.r.abP); return w; }; }
{ const base = towerFloor; towerFloor = (game, w) => {
  const Rf = w.rift, i = abLook(Rf.floor), pt = Rf.pt = apPlan(Rf.floor), P = { cnt: apCnt(pt), i, hue: Math.floor((Rf.floor - 1) / 10) % AP.hue.length, s: pt.s }; Rf.sh = 0; Rf.sa = null; Rf.other = null; Rf.offer = null;
  apDress(w, i, P); w.netRecipe = Object.assign({}, w.netRecipe, { abHall: i, abP: P }); if (game.net) game.net.wObj = null; abPlace(game, w);
  const A = abOf(game.profile); A.nt = Math.max(A.nt || 0, Rf.floor); return base(game, w);
}; }

// ---- BARS. Below a room they fall once a path of its fork is taken; above it they lift only for the path you took, when it is done
const apLoShut = (pt, r) => pt.pick[r] != null, apHiShut = (pt, r, i) => !(pt.pick[r] === i && pt.at > r) || (r === pt.row.length - 1 && pt.fight === 'hall');
function apBarred(w, x, y) {
  const pt = w.rift && w.rift.pt; if (!pt || w.abLook !== 'p') return false; const ty = Math.floor(y / T), tx = x / T;
  return apRows(pt).some((Q, r) => (ty === Q.rooms[0].y1 + 2 && apLoShut(pt, r) && Q.rooms.some(q => tx > q.c - 2.6 && tx < q.c + 2.6)) || (ty === Q.rooms[0].y0 - 1 && Q.rooms.some((q, i) => tx > q.c - 2.6 && tx < q.c + 2.6 && apHiShut(pt, r, i))));
}
const apPx = q => ({ x0: q.x0 * T, y0: q.y0 * T, x1: (q.x1 + 1) * T, y1: (q.y1 + 1) * T });
// where this fight is: the room you chose, or the hall
function apArea(w) { const pt = w.rift && w.rift.pt; if (!pt || !pt.fight) return null; if (pt.fight === 'hall') return apPx(AP.hall); const r = pt.at; return apPx(apRows(pt)[r].rooms[pt.pick[r]]); }
const apInRoom = w => { const pt = w && w.rift && w.rift.pt; return !!pt && pt.fight === 'room'; };
const apKindNow = (w, K) => { const pt = w && w.rift && w.rift.pt; return pt && pt.fight === 'room' && pt.do === 'elite' ? Object.assign({}, TOWER_KINDS.horde, { elite: 1, waves: 1 }) : pt && pt.fight === 'room' ? Object.assign({}, K, { waves: 1 }) : K; };
// a spot for the next foe: in this room, not on top of you
function apSpot(w, k) { const A = apArea(w); if (!A) return null; const p = w.player; for (let j = 0; j < 12; j++) { const x = rand(A.x0 + 14, A.x1 - 14), y = rand(A.y0 + 22, A.y1 - 8); if (k > 25 || Math.hypot(x - p.x, y - p.y) > 58) return { x, y }; } return { x: (A.x0 + A.x1) / 2, y: A.y0 + 26 }; }

// ---- WALKING
const apHeroes = w => w.actors.filter(a => a.kind === 'player' && a.team === w.player.team && !a.dead);
function apPull(game, w, hero, A) {   // (friends, dogs and summons come in with whoever steps in first, before the bars fall)
  for (const a of w.actors) if (a !== hero && !a.dead && a.team === w.player.team && !(a.x > A.x0 && a.x < A.x1 && a.y > A.y0 && a.y < A.y1)) {
    a.x = clamp(hero.x + rand(-20, 20), A.x0 + 10, A.x1 - 10); a.y = clamp(hero.y + rand(0, 8), A.y0 + 10, A.y1 - 4); a.vx = a.vy = 0; if (a.netGid && game.net) { const G = game.net.guests && game.net.guests[a.netGid]; if (G) { G.prj = (G.prj || 0) + 1; G.pAt = 0; } } }
}
function apFight(w, where, n, what) { const Rf = w.rift, pt = Rf.pt; pt.fight = where; pt.do = what || ''; Rf.left = Math.max(0, Math.round(n)); Rf.total = null; Rf.wave = 0; Rf.waveLeft = 0; Rf.spawnT = 350; }
function apTake(game, w, r, i, hero) {
  const Rf = w.rift, pt = Rf.pt, q = apRows(pt)[r].rooms[i], A = apPx(q), o = pt.row[r][i], cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, more = 1 + 0.5 * netDunHere(game).length; pt.pick[r] = i; apPull(game, w, hero, A); try { SFX.open && SFX.open(); } catch (e) {}
  if (o.k === 'foes') apFight(w, 'room', Math.max(4, pt.n * AP.room), 'foes');
  else if (o.k === 'elite') apFight(w, 'room', AP.elites * more, 'elite');
  else if (o.k === 'gold') { apFight(w, 'room', 3 * more, 'foes'); const m = makeMonster(pick(w.tplan.cast), towerRank(Rf.floor), cx, cy - 20), k = 1 + Rf.floor * TOWER.hpStep; m.maxHp = m.hp = Math.round(m.maxHp * k); m.atk *= 1 + Rf.floor * TOWER.atkStep; towerGild(w, m); m.home = { x: cx, y: cy - 20 }; m.aggro = true; w.actors.push(m); }
  else if (o.k === 'wrong') { apFight(w, 'room', 0, 'wrong'); apOther(game, w, cx, cy - 26); }
  else { if (o.k === 'bless') { Rf.sh = 1; Rf.sa = { x: cx, y: cy }; Rf.offer = null; } pt.at = r + 1; apRowDone(w); }
}
const apRowDone = w => { const pt = w.rift.pt; pt.fight = null; pt.do = ''; w.rift.left = 0; w.rift.waveLeft = 0; };
// THE OTHER YOU: your hero in shadow, with three times your health, attack and defence (never less health than a Warden of this floor) and your cards
function apOther(game, w, x, y) {
  const p = w.player, pr = game.profile, Rf = w.rift, f = Rf.floor, sp = pick(w.tplan.cast), m = makeMonster(sp, towerRank(f), x, y), warden = Math.max(...w.tplan.cast.map(id => SPECIES[id].hp)) * (1 + f * TOWER.hpStep) * TOWER.bossHp;
  const name = `The Other ${(typeof rkName === 'function' && rkName(pr)) || 'You'}`; m.elite = null; m.eliteRoll = true; m.foeRole = null; m.passives = {};
  m.maxHp = m.hp = Math.round(Math.max(p.maxHp * AP.other, warden)); m.atk = p.atk * AP.other; m.def = (p.def || 0) * AP.other; Object.assign(m, { boss: true, other: true, heavy: true, shiny: false, scale: TOWER.bossScale, label: name, h: 30, home: { x, y }, dir: 2, aggro: true });
  let L = []; try { L = rkCardsNow(pr).flatMap(q => (Array.isArray(q.f) ? q.f : [q])).filter(q => q && SPECIES[q.s] && SPECIES[q.s].spell).slice(0, 2).map(q => ({ sp: q.s, tier: clamp(q.t | 0, 0, 9) })); } catch (e) {} abBossCards(m, L); m.label = name; if (m.ai) m.ai.cast = rand(3000, 4500);
  const look = Object.assign({}, pr.look || {}); delete look.name; delete look.title; Rf.other = { name, cls: pr.cls, look }; w.actors.push(m); w.rings.push({ x, y, r: 34, t: 0, col: '#8a6ad8' }); game.toast('The wrong way. It looks like you, and it is three times as strong', '#c8a0ff');
}
{ const base = drawActor; drawActor = (a, now, ...r) => {
  const H = a && a.kind === 'monster' && window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.other; if (!H || a.label !== H.name) return base(a, now, ...r);
  const k = a.dead ? Math.max(0, 1 - (a.t || 0) / 700) : a.alpha == null ? 1 : a.alpha, an = a.dead ? 'idle' : ({ move: 'walk', run: 'walk' })[a.anim] || a.anim || 'idle';
  swShade(a.x, a.y, 15, 5.5, 0.34 * k); ctx.save(); ctx.globalAlpha *= k; ctx.filter = a.flash > 0 || a.hurtT > 0 ? 'brightness(1.5)' : 'saturate(0.35) brightness(0.5) hue-rotate(-10deg) drop-shadow(0 0 2px #a07af0)'; drawPlayerPreview(H.cls, H.look, null, an, a.dir || 0, a.x, a.y - (a.z || 0), 1.45, now); ctx.restore();
}; }
// one tick of the walk; false: a fight is on, and tower.js runs it
function apStep(game, w, dt) {
  const Rf = w.rift, pt = Rf.pt; if (!pt) return false; if (pt.n == null) { pt.n = Rf.left; Rf.left = 0; } Rf.t = (Rf.t || 0) + dt; apRooms(game, w, dt); if (pt.fight || Rf.gap > 0) return false; if (pt.over) return true;
  const R = apRows(pt), H = apHeroes(w);
  if (pt.at >= R.length) { const h = H.find(a => a.y < AP.hall.y1 * T); if (h) { const A = apPx(AP.hall), B = towerBoss(Rf.floor); apPull(game, w, h, A); apFight(w, 'hall', B ? pt.n : Math.max(4, pt.n * AP.hallShare), 'hall'); try { SFX.open && SFX.open(); } catch (e) {} } return true; }
  if (pt.pick[pt.at] == null) for (const h of H) { const i = R[pt.at].rooms.findIndex(q => h.x > q.x0 * T && h.x < (q.x1 + 1) * T && h.y > q.y0 * T && h.y < q.y1 * T); if (i >= 0) { apTake(game, w, pt.at, i, h); break; } }
  return true;
}
// a fight is won: a room opens its way out, the hall ends the floor (true: it was a room)
function apWon(game, w) { const pt = w.rift.pt; if (!pt || pt.fight !== 'room') { if (pt) { pt.fight = null; pt.over = true; } return false; } pt.at++; apRowDone(w); try { SFX.open && SFX.open(); } catch (e) {} game.save(); return true; }
// what the kind rooms do while you stand in them
function apRooms(game, w, dt) {
  const Rf = w.rift, pt = Rf.pt, R = apRows(pt);
  pt.row.forEach((L, r) => { const i = pt.pick[r]; if (i == null) return; const o = L[i], q = R[r].rooms[i], cx = q.c * T, cy = (q.y0 + q.y1 + 1) / 2 * T;
    if (o.k === 'spring' && !o.done) for (const h of apHeroes(w)) if (Math.hypot(h.x - cx, (h.y - cy) * 1.6) < 62) { h.hp = Math.min(h.maxHp, h.hp + h.maxHp * AP.spring * dt / 1000); if (h.maxMp) h.mp = Math.min(h.maxMp, h.mp + h.maxMp * AP.spring * dt / 1000); }
    if (o.k === 'cache' && !o.done && apHeroes(w).some(h => Math.hypot(h.x - cx, h.y - cy) < 34)) { o.done = 1; const n = AP.cache * abMul(Rf.floor) * (abHas(w, 'twin') ? 2 : 1); abGain(game, n); Rf.shF = (Rf.shF || 0) + n; Rf.shAll = (Rf.shAll || 0) + n; for (const G of netDunHere(game)) G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'absh', n } }); abFly(w, { x: cx, y: cy }, 7); floatText(w, cx, cy - 34, `+${n} SHARDS`, '#e0c8ff', 9); abChime(); }
  });
  if (Rf.sh && Rf.sa) for (const p of apHeroes(w)) { const dx = p.x - Rf.sa.x, dy = (p.y - Rf.sa.y + 3) * 1.7, d = Math.hypot(dx, dy); if (d < 20) { const k = 20 / (d || 1); p.x = Rf.sa.x + (d ? dx : 0) * k; p.y = Rf.sa.y - 3 + (d ? dy : 1) * k / 1.7; } }
  if (Rf.sh === 1 && Rf.sa && typeof AUTO === 'object' && AUTO.on && !game.menu && Math.hypot(w.player.x - Rf.sa.x, w.player.y - Rf.sa.y) < AB.reach) abBless(game, w, pick(Rf.offer || abOffer(w)));
}
// ---- AUTO walks it too: a blessing, shards or a spring when there is one, else a fight; it reads Odo's note four times in five
function apAutoPick(w, r) {
  const pt = w.rift.pt, L = pt.row[r]; pt.au = pt.au || []; if (pt.au[r] != null) return pt.au[r]; const hurt = w.player.hp < w.player.maxHp * 0.6, wise = Math.random() < 0.8;
  const v = o => { const k = o.k === 'wrong' ? (wise ? 'no' : o.as) : o.k; return ({ no: -9, spring: hurt ? 9 : 1, bless: 5, cache: 4, elite: hurt ? 0 : 3, foes: 2, gold: hurt ? -1 : 2.5 })[k] + Math.random() * 2; };
  return (pt.au[r] = L.map((o, i) => [v(o), i]).sort((a, b) => b[0] - a[0])[0][1]);
}
{ const base = autoRoam; autoRoam = (w, p, dt) => {
  const Rf = w.rift, pt = Rf && Rf.pt; if (!pt || Rf.ph || pt.fight || pt.over || w.abLook !== 'p') return base(w, p, dt); const R = apRows(pt), r = pt.at; let G;
  if (r > 0) { const o = pt.row[r - 1][pt.pick[r - 1]], q = R[r - 1].rooms[pt.pick[r - 1]], c = { x: q.c * T, y: (q.y0 + q.y1 + 1) / 2 * T }; if ((o.k === 'cache' && !o.done) || (o.k === 'bless' && Rf.sh === 1)) G = { x: c.x, y: c.y + 26 }; else if (o.k === 'spring' && p.hp < p.maxHp * 0.95) { if (Math.hypot(p.x - c.x, p.y - c.y) < 40) return null; G = c; } }
  if (!G) { const q = r < R.length ? R[r].rooms[apAutoPick(w, r)] : null; G = q ? { x: q.c * T, y: (q.y1 - 2) * T } : { x: AP.W * T / 2, y: (AP.hall.y1 - 3) * T }; }
  return invPathDir(w, p, G, AUTO.R.D);
}; }

// ---- WHAT YOU SEE: the bars, a lamp by each way, what stands in the rooms, and each path's sign
function apLamp(x, y, lit, now) {
  const r = objRec('020', lit ? Math.floor(now / 160) % 3 : 0) || objRec('020', 0); if (!r) return; swShade(x, y - 1, 8, 3);
  const cut = lit ? 0 : Math.round(r[3] * 0.52); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(img(D.objects.img), r[0], r[1] + cut, r[2], r[3] - cut, Math.round(x - r[2] / 2), Math.round(y - r[3] + cut), r[2], r[3] - cut); ctx.restore();
}
function apBars(cx, y) {   // (iron bars across a way, in whole pixels, in the hall's dark stone colours)
  const x0 = cx * T - 32, h = 34; for (let i = 0; i < 8; i++) { const x = x0 + 3 + i * 8; ctx.fillStyle = '#0c0a14'; ctx.fillRect(x - 1, y - h - 1, 5, h + 1); ctx.fillStyle = '#4a4660'; ctx.fillRect(x, y - h, 3, h); ctx.fillStyle = '#8e88ac'; ctx.fillRect(x, y - h, 1, h - 1); ctx.fillStyle = '#0c0a14'; ctx.fillRect(x, y - h - 3, 3, 3); ctx.fillStyle = '#8e88ac'; ctx.fillRect(x + 1, y - h - 2, 1, 2); }
  for (const yy of [y - h + 6, y - 9]) { ctx.fillStyle = '#0c0a14'; ctx.fillRect(x0, yy - 1, 64, 5); ctx.fillStyle = '#5a5674'; ctx.fillRect(x0, yy, 64, 3); ctx.fillStyle = '#9a94b8'; ctx.fillRect(x0, yy, 64, 1); }
}
function apItems(w, now, items) {
  const Rf = w.rift, pt = Rf.pt; if (!pt || w.abLook !== 'p') return; const R = apRows(pt), p = w.player;
  R.forEach((Q, r) => Q.rooms.forEach((q, i) => {
    const o = pt.row[r][i], took = pt.pick[r] === i, look = o.k === 'wrong' ? (pt.pick[r] === i ? '' : o.as) : o.k, cx = q.c * T, cy = (q.y0 + q.y1 + 1) / 2 * T, yL = (q.y1 + 3) * T - 2, yH = q.y0 * T - 1, lit = !(o.k === 'wrong' && Rf.floor <= AP.lampTill), ly = Q.L.y0 * T + 12;
    if (Math.abs(cy - p.y) > 420) return;
    if (apLoShut(pt, r)) items.push({ y: yL, draw: () => apBars(q.c, yL) }); if (apHiShut(pt, r, i)) items.push({ y: yH, draw: () => apBars(q.c, yH) });
    items.push({ y: ly, draw: () => apLamp(cx + 42, ly, lit, now) }); if (lit) swGlow(w, cx + 42, ly - 20, 46, '#ffb860', 0.16);
    if (look === 'bless' && !(took && Rf.sh)) items.push({ y: cy, draw: () => { swShade(cx, cy - 2, 17, 6); swObj('039', 0, cx, cy, 0.62, 1); } });
    if (look === 'spring') items.push({ y: cy - 40, draw: () => drawSpringPond({ x: cx, y: cy, t: 1e6, dur: 1e9 }, now) });
    if (look === 'cache') items.push({ y: cy, draw: () => { swShade(cx, cy - 1, 11, 4); swObj('003', o.done ? 1 : 0, cx, cy, 1.4, 1); } });
    if (r === pt.at && pt.pick[r] == null && !pt.fight) { const K = AP_KIND[o.k === 'wrong' ? o.as : o.k]; items.push({ y: Q.L.y0 * T, draw: () => worldTagLate(w, [[K[0], K[2], 8.5], [K[1], '#e8e0f8', 7]], cx, Q.L.y0 * T - 22) }); }
  }));
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items); if (abIn(w)) try { apItems(w, now, items); } catch (e) { if (!AP.warned) { AP.warned = true; AB.err = String(e && e.stack || e); console.warn('abyss path', e); } } return r; }; }
// Odo's note, a dark slip low on the screen while you walk (under the hero, clear of the paths' signs)
{ const base = abOverlay; abOverlay = (w, now) => {
  base(w, now); const Rf = w.rift, s = Rf && w.abLook === 'p' && !w.player.dead ? apNote(Rf) : ''; const N = AP.note || (AP.note = {}); if (N.s !== s) { N.s = s; N.at = performance.now(); N.L = s ? wrap(s, 268, 8.5) : []; } if (!s) return;
  const a = Math.min(1, (performance.now() - N.at) / 500), h = 15 + N.L.length * 11, y = 277 - h, W = Math.max(90, ...N.L.map(q => textW(q, 8.5))) + 22; ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,14,30,0.9)'; rrect(ctx, VW / 2 - W / 2, y, W, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,208,120,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - W / 2 + 0.4, y + 0.4, W - 0.8, h - 0.8, 4); ctx.stroke();
  text('Odo’s note', VW / 2, y + 7, '#ffcf80', 7); N.L.forEach((q, i) => text(q, VW / 2, y + 18 + i * 11, '#fff6e4', 8.5)); ctx.restore();
}; }

// ---- ODO'S NOTES, to read again (the tower's menu)
const apNotes = pr => { const top = Math.max(abOf(pr).nt || 0, towerOf(pr).best || 0); return Object.keys(AP_STORY).map(Number).filter(f => f <= top); };
MAIN_MENU_UPDATE.abnotes = (game, m) => { const L = apNotes(game.profile), nav = panelNav(m, L.length, 0); if (nav.back) game.openMenu(towerMenu()); };
MAIN_MENU_DRAW.abnotes = (game, m, now) => { const L = apNotes(game.profile), f = L[m.cur]; panelMenu(m, { title: 'ODO’S NOTES', rows: L.map(n => ({ icon: ITEM2_BASE + 1026, name: `Floor ${n}`, sub: AP_STORY[n].length > 74 ? AP_STORY[n].slice(0, 71).replace(/\s\S*$/, '') + '…' : AP_STORY[n], right: '', col: '#ffe0a8' })), empty: 'You have found none yet', info: f ? AP_STORY[f] : '', keys: '↑↓ read · Esc back' }, now); };
