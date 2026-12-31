'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_49.js'] = 1;
// ==== js/abysspath.js ====
'use strict';
// THE WALK UP THE ABYSS (2026-12-28, the user: "make tthe abyss maps like a story each level is a mini zone you walk or take the wrong direction you
// face a monster with x3 your stats … simple, path that branch out you have 2 path sometimes three but each one either has a buff, a strong enemie";
// then "i wanted a mini advemture and then we can just repeate it not walking ledt and right" and "i wanted no limit to the climb", BUILD IT).
// Since then a floor is a leg of the Hunter's Trail (abysstrail.js has the map), five floors one walk, and the walk begins again above the Warden.
//   A STOP     lies on each way of a fork (AP_KIND). Once you are there barricades shut the others; the way on opens when its fight is won.
//   WRONG WAYS a way that looks kind and holds THE OTHER YOU, three times as strong. It leads nowhere: beat it, go back, take another.
//              The fire beside it is out up to floor 20; and Odo's note (AP_MARKS) always tells the truth about it.
//   THE BRIDGE is out on every walk's third floor: find its planks, bring them.   A CHEST is hidden in one of three places on every walk.
//   THE STORY  is Odo's, a monster hunter who finds that what he hunts has his own face (the user, 2026-12-28: "light lamps sounds lme", then "Old monster hunter"): a note on every floor (AP_STORY, AP_LATE past 100), kept to read again in the tower's menu.
// Rf.pt = { leg, row: [the fork's [{ k, as }…]], pick: [taken], at: 1 once past it, fight: 'room'|'nook'|'hall'|null, tried, over, n: the floor's foes } and
// Rf.tr = { a: which walk, plank, got, mended, chest, open, old: what you chose behind you } go to friends with the run (net.js); the map comes from w.netRecipe.abP.
const AP = { chestLeg: [3, 3, 2], room: 0.4, hallShare: 0.8, elites: 4, cache: 10, hidden: 20, other: 3, spring: 0.12, wrong: [0, 0, 0.35, 0.75, 0], lampTill: 20, goldFrom: 10, odds: { foes: 3, elite: 3, gold: 1, bless: 2, spring: 2, cache: 2, zomb: 2.5 }, zombFrom: 6, zombN: 14, zombCap: 5, zombPay: 60, zombHp: 2, zombAtk: 1.25 };
AB.sh.other = 100;
const AP_KIND = {
  foes:   ['FOES', 'a pack in the way', '#ffffff'],
  elite:  ['STRONG FOES', 'fewer, worth more shards', '#ffb08a'],
  gold:   ['A GOLDEN ENEMY', 'ten times as strong', '#ffd23f'],
  bless:  ['A BLESSING', 'choose one of two', '#ffe08a'],
  spring: ['HEALING SPRING', 'rest a while', '#8fffc0'],
  cache:  ['SHARDS', 'a chest, no guards', '#d8b8ff'],
  zomb:   ['THE GRAVEYARD', 'three waves of zombies', '#b4ec8a'],
};

// (the graveyard says what it gives here: PERMANENT stats, once a floor; Odo's map from the merchant shows a wrong way for what it is)
const apSign = (o, Rf) => (o.k === 'wrong' && Rf.map ? ['THE WRONG WAY', 'Odo’s map says so', '#ff9a8a'] : o.k === 'zomb' ? [AP_KIND.zomb[0], zgNew(GAME.profile, Rf.floor) ? 'win PERMANENT stats' : 'shards only: no new stats', AP_KIND.zomb[2]] : AP_KIND[o.k === 'wrong' ? o.as : o.k]);

// ---- ODO'S NOTES. A floor without one of its own shows none (every second floor past 50)
const AP_STORY = {
  1: 'My name is Odo. I hunt monsters. One of them came up this tower, and eleven hunters went after it. I am the twelfth.',
  2: 'I have followed it for nine years. It has never once been in a hurry.',
  3: 'If you are hunting too, one rule. I light a fire by every way I trust. If the fire is out, I put it out.',
  4: 'Boot prints on the stairs. My size. I thought that was a nice coincidence.',
  5: 'A big one sits on every fifth floor. They are not what I came for. They are just in front of it.',
  6: 'I set a snare here. Something untied it and coiled the rope up for me. I coil rope like that.',
  7: 'My daughter Hild said to take two knives. I took one. Don’t tell her.',
  8: 'I found the first hunter’s camp. Bed made, kettle clean, sword on the wall. Nobody leaves their sword.',
  9: 'It sat here an hour ago. Back to the wall, eyes on both doors. That is where I would sit.',
  10: 'I fought the big one until supper. It limps on the left now, if that helps.',
  11: 'I found the second hunter’s sword, and the third’s. They were stacked like firewood.',
  12: 'Somebody has scratched the days into this wall, in fives. I do it in fives.',
  13: 'It knows my traps. It steps over the good one and pats the bad one.',
  14: 'I took a wrong way here. Only a few steps. I think there was a mirror at the end. I came straight back.',
  15: 'The big one let me by. It sniffed me twice first.',
  16: 'Tonight it was close enough to hear. It hums. I know the tune.',
  17: 'I saw it. It was across the gap, lighting a pipe. It has my coat on.',
  18: 'It has my face on, too.',
  19: 'We fought. It is three times as strong as I am. It fights just like me and it doesn’t get tired.',
  20: 'So that is what a wrong way does. It lets you go, and it keeps a copy.',
  21: 'It has started lighting my fires. All of them, good way or bad. So forget the fires. Read what I write.',
  22: 'It can’t write. I watched it try. If it is in words, it is from me.',
  23: 'That explains the eleven. They all came up here after a monster, and each of them met himself.',
  24: 'I asked it what it wants. It pointed down the stairs. I live down there.',
  25: 'The big one has eleven notches on its horn. It looked at me as if there was room.',
  26: 'I had this the wrong way round. It never ran from me. It has been looking for my house.',
  27: 'Hild opens the door to anyone with my face. I taught her better, but it is an honest face.',
  28: 'I have blocked the stairs with two beds and a cupboard.',
  29: 'It is sitting on the other side. It has brought a chair.',
  30: 'The big one leaned on my cupboard all night. I don’t think it knew it was helping.',
  31: 'We talked through the cupboard. It nods at the right places. I can hear it nodding.',
  32: 'It knows my wedding day. It remembers the rain better than I do.',
  33: 'We agreed to sleep in turns. I took the first watch. So did it.',
  34: 'It came through the cupboard tonight. I held the stairs with a frying pan.',
  35: 'The big one picked a side. It picked mine. I have never been so pleased to have something sit on me.',
  36: 'It got past. I was forty steps behind it, and then I was four hundred.',
  37: 'There is a window on this floor. You can see my door from it. The light is on.',
  38: 'It knocked. Hild opened. She looked at it for a long time.',
  39: 'She asked it one question. Then she shut the door on its foot.',
  40: 'It came back up with a black eye. It is three times as strong as I am. She is four foot eleven.',
  41: 'I asked what gave it away. It showed me its belt. It had brought two knives.',
  42: 'It won’t go down again. We had soup. I held the spoon in one hand and the pan in the other.',
  43: 'There is a goddess above floor 50. I want to ask her who makes these.',
  44: 'It wants to ask her something as well. It won’t show me what.',
  45: 'The big one here has seen the two of us now, and it has asked for a day off.',
  46: 'The other eleven found us. They came up all at once, very politely, with their swords back.',
  47: 'I said I was here to hunt the monster. All twelve of them put a hand up.',
  48: 'They never asked to be made. Something at the top does it. It has not once come down to look at them.',
  49: 'So I have a new job. Same tower, other monster. Thirteen of us and one frying pan.',
  50: 'One more big one and then a bench, I am told. My knees have voted for the bench.',
  51: 'I asked the goddess what is up there. She said, the first one who ever took a wrong way.',
  53: 'It never found the way back, she says. It has been making itself company ever since.',
  55: 'I said that was no way to treat people. Number six said it was all right, actually. He likes the stairs.',
  57: 'It can hear us. I hummed on the last floor and something above me got the tune wrong.',
  59: 'It sent one down tonight with everybody’s face at once. We each hit the part we knew.',
  61: 'Number four is gone. He went out like a match. We kept his hat.',
  63: 'My other one has stopped humming. I started the tune on the stairs, and it came in at the second line.',
  65: 'The big one here had number four’s glove. We asked for it back. It took all of us to ask.',
  67: 'A letter came up from Hild. I don’t know who carried it. It says: two knives.',
  69: 'She had packed the second one in with it.',
  71: 'I gave it to my other one. It has never owned anything before. It keeps checking that it’s there.',
  73: 'We take turns to walk in front. I stopped looking behind me about ten floors ago.',
  75: 'The big one was stuck in the door. We pushed it out and then we fought it.',
  77: 'Number nine asked what happens to them if we win. Nobody finished their soup.',
  79: 'I said I would think of something. I have been thinking for two floors.',
  81: 'Somebody is coming up behind us, fast. I put my good ear to the stairs. That will be you.',
  83: 'We went back to look at your last fight. Number two took notes.',
  85: 'The big ones have started talking about you. This one asked me if you were tall.',
  87: 'If you ever turned wrong, one of yours is with us now. It eats for three.',
  89: 'Yours says you never sit down. We gave it a chair and it walked round it.',
  91: 'I can see the top. Somebody is standing there. It lifted a hand and then looked at the hand.',
  93: 'Number nine wants to do the talking. We have never heard him talk.',
  95: 'The last big one was asleep. We went by in our socks. You wear boots, so good luck.',
  97: 'It has no face. It tried on every one of ours and handed them back.',
  99: 'Hild, if this goes badly, the good pan is yours. So is the other pan.',
  100: 'It asked me what I had come to hunt. I looked at it for a while and said, supper. It is having soup. Now it wants to meet you.',
};
// (past floor 100 the climb goes on: these come round again and again, the fifth of each five at a big one's, the third of each at the bridge)
const AP_LATE = [
  'There are more stairs. It built them while it waited for you. It says it was nervous.',
  'It has stopped making copies. It makes chairs now. One of them has seven legs.',
  'There are old monsters left up here. Nobody has told them it is over, so I am telling them.',
  'Hild is coming up to visit. She is bringing a list.',
  'The big one here won’t have soup. It wants what is in your boots.',
  'Number four is back. It had kept him in a drawer. He wants to know who has his hat.',
  'The bridge is down again. Number six took it apart to see how it worked.',
  'My other one hunts on the left and I hunt on the right. It is ahead by six.',
  'I met one of yours today. It beat me at cards, then at arm wrestling, and it said sorry both times.',
  'This big one ate the good pan. If you find a handle, that is mine.',
  'Hild came. She has met all thirteen of us. She says the other one has better manners.',
  'She took number nine hunting. He came back with a fish and one word. It was fish.',
  'I hid the planks so nothing could steal the bridge. Then I drew a map, and I hid that.',
  'I counted the wrong ways that are left. I stopped at a number I didn’t like.',
  'The big one is up and it has had its breakfast. You are late. I told it you would be.',
];
const AP_MARKS = {
  bad: ['Not the {d} one. I went and looked so you don’t have to.', 'The {d} way smells of my own pipe. I have not been down there.', 'There are boot prints down the {d} way. They are yours. Leave it.', 'I count my steps. On the {d} way I counted somebody else’s.',
    'The {d} one looks the nicest. That is how it got me.', 'It came out of the {d} way this morning, humming.', 'I threw a stone down the {d} way. Somebody threw it back.', 'I waved down the {d} way. I waved back.'],
  ok: { 2: ['Both ways are fine here. I checked.', 'Nothing wrong with either of these. I did look.', 'Left or right, please yourself. They are both good.'], 3: ['All three are fine. I checked twice.', 'Nothing wrong on this floor. Take the one you like.', 'Three good ways. I had to sit down.'] },
};
const apWhere = (i, n) => (i === 0 ? 'left' : i === n - 1 ? 'right' : 'middle');
const apStory = f => AP_STORY[f] || (f > 100 ? AP_LATE[(f - 101) % AP_LATE.length] : '');
function apNote(Rf) {   // at a fork that could have a wrong way he writes about the ways, else his story
  const pt = Rf.pt, tr = Rf.tr; if (!pt || !tr || pt.fight || pt.over || Rf.ph) return ''; const L = pt.row[0];
  if (pt.leg === 2 && !tr.mended) return tr.got ? '' : apStory(Rf.floor);
  if (!L || pt.leg === 0 || pt.pick[0] != null) return apStory(Rf.floor);
  const bad = L.findIndex(o => o.k === 'wrong'), S = bad >= 0 ? AP_MARKS.bad : AP_MARKS.ok[L.length]; return pt.tried ? '' : S[pt.s % S.length].replace('{d}', apWhere(bad, L.length));
}

// ---- THE PLAN OF A FLOOR: one leg of the trail (abysstrail.js). tr is what the whole walk of five floors shares
const apLeg = f => (f - 1) % 5, apWalk = f => Math.floor((f - 1) / 5);
function apFork(f, n, wrong) {
  const has = { ...AP.odds }; if (f < AP.goldFrom) delete has.gold; if (f < AP.zombFrom) delete has.zomb; const out = [];
  while (out.length < n) { let r = Math.random() * Object.values(has).reduce((a, b) => a + b, 0), k = null; for (const q in has) { k = q; if ((r -= has[q]) < 0) break; } delete has[k]; out.push({ k }); }
  if (!out.some(o => ['foes', 'elite', 'gold', 'zomb'].includes(o.k))) out[randi(0, n - 1)] = { k: Math.random() < 0.5 ? 'foes' : 'elite' };   // (never a fork with no fight at all)
  if (wrong) { const left = ['bless', 'spring', 'cache'].filter(k => !out.some(o => o.k === k)); out[randi(0, n - 1)] = { k: 'wrong', as: pick(left) }; }
  return out;
}
function apPlan(f) {
  const leg = apLeg(f), F = TRAIL.forks[leg], row = F ? [apFork(f, F.length, Math.random() < (f === 4 ? 1 : AP.wrong[leg]))] : [];
  return { leg, row, pick: [], at: 0, fight: null, n: null, s: randi(0, 997) };
}

// ---- THE WORLD: the trail's ground, the trees and stones that stand on it
function apDress(w, P) {
  trailUse(Math.floor(P.a / TRAIL_LANDS.length) % 2); const M = trailMap(), col = trLand(P.a).hue || '', leg = P.leg || 0; w.map = M; w.bounds = { x0: 0, y0: 0, x1: M.w * T, y1: M.h * T }; w._grid = null; w.abLook = 'p'; w.apKey = 'w' + P.a; w.apA = P.a; w.apCol = col;
  const at = (x, y, sort, get) => ({ x, y, bottom: sort, sortY: sort, apSet: true, draw: () => { const q = get(); if (q) ctx.drawImage(q.c, Math.round(x + q.ox), Math.round(y + q.oy)); } });
  w.objects = trStands(P.a).map(q => at(q[2], q[3], q[3], () => trTree(q[0], q[1], q[3] > TRAIL.yardY * T ? TRAIL.yardHue : col, q[4])));
  const wall = blockedFn(w); w.blocked = (x, y, a) => wall(x, y, a) || apBarred(w, x, y); w.tileSolid = (x, y) => mapSolidAt(M, x, y); w.apStart = { x: TRAIL.begin[leg][0] * T, y: TRAIL.begin[leg][1] * T };
  const key = w.apKey, paint = () => { if (w.abLook !== 'p' || w.apKey !== key) return; const c = trailPic(P.a); if (c) w.bg = c; else setTimeout(paint, 120); };
  { const c = document.createElement('canvas'); c.width = c.height = 1; w.bg = c; } paint();
}
{ const base = abDress; abDress = (w, i) => { w.apStart = null; w.apKey = ''; const r = base(w, i); w.bounds = { x0: 0, y0: 0, x1: w.map.w * T, y1: w.map.h * T }; return r; }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.r && T2.r.abP) apDress(w, T2.r.abP); return w; }; }
{ const base = towerFloor; towerFloor = (game, w) => {
  const Rf = w.rift, f = Rf.floor, leg = apLeg(f), a = apWalk(f), on = w.abLook === 'p' && Rf.tr && Rf.tr.a === a && leg > 0, old = Rf.pt, keep = on && Rf.sh === 1 ? Rf.sa : null;
  if (!on) { Rf.tr = { a, chest: randi(0, TRAIL.chests.length - 1), plank: randi(0, TRAIL.planks.length - 1), got: leg > 1, mended: leg > 1, open: false, old: [] };
    const P = { a, leg }; apDress(w, P); w.netRecipe = Object.assign({}, w.netRecipe, { abHall: abLook(f), abP: P }); if (game.net) game.net.wObj = null; }
  else if (old && old.row[0] && old.pick[0] != null) Rf.tr.old.push({ l: old.leg, i: old.pick[0], o: old.row[0][old.pick[0]] });   // (what you chose behind you stays there)
  Rf.pt = apPlan(f); Rf.other = null; if (!keep) { Rf.sh = 0; Rf.sa = null; Rf.offer = null; } if (!on) { abPlace(game, w); game.banner = { kind: 'area', title: trLand(a).name, sub: `Floors ${a * 5 + 1} to ${a * 5 + 5}`, t: 0, dur: 3200 }; }
  const A = abOf(game.profile); A.nt = Math.max(A.nt || 0, f); return base(game, w);
}; }
// a floor's end: on the trail the next one is simply further up; past the Warden stands the gate
{ const base = abOpen; abOpen = (game, w) => {
  const Rf = w.rift, pt = Rf.pt; if (!pt || w.abLook !== 'p') return base(game, w); Rf.gap = 0;
  if (pt.leg === 4) { Object.assign(Rf, { ph: 'doors', phT: 0, arm: false, doors: [{ x: TRAIL.gate.x * T, y: TRAIL.gate.y * T, to: Rf.floor % AB.every === 0 ? 'merch' : 'floor' }] }); SFX.open && SFX.open(); return; }
  Rf.floor++; Object.assign(Rf, { ph: null, doors: null, m: 0, kd: null, bsPick: null, shr: false, zone: towerZone(Rf.floor) }); SFX.open && SFX.open(); towerFloor(game, w);
}; }

// ---- WHAT IS SHUT. Barricades stand across: the ways you did not take, the way out of a stop till its fight is won, a wrong way's far end for good,
// and the stairs at a leg's end till its guards are down. The river stands open to nobody until the bridge is mended.
const apStairs = s => ({ x0: s[0] - TRAIL_BIG.stairs, x1: s[0] + TRAIL_BIG.stairs - 1, y: s[1] + 1 });
function apShuts(w) {
  const Rf = w.rift, pt = Rf && Rf.pt, tr = Rf && Rf.tr; if (!pt || !tr) return []; const key = [pt.leg, pt.at, pt.pick[0], pt.fight, pt.over ? 1 : 0, pt.tried || '', tr.mended ? 1 : 0].join(); if (w.apSh && w.apSh.key === key) return w.apSh.L;
  const L = [], F = TRAIL.forks[pt.leg], s = TRAIL.steps[pt.leg], B = TRAIL.bridge, got = pt.pick[0]; L.key = key;
  if (F) F.forEach((q, i) => { if (got != null && got !== i) L.push(trShut(...q.lo)); if (!(got === i && pt.at > 0)) L.push(trShut(...q.hi)); });
  if (s && !pt.over) L.push(apStairs(s)); if (pt.leg === 4 && pt.fight) L.push(apStairs(TRAIL.steps[3]));
  if (!tr.mended) for (let y = B.y - 1; y < B.y + B.h; y++) L.push({ x0: B.x - 1, x1: B.x + B.w, y, water: true });
  const S = new Set(); for (const q of L) for (let x = q.x0; x <= q.x1; x++) S.add(q.y * TRAIL.W + x); w.apSh = { key, L, S }; return L;
}
function apBarred(w, x, y) { if (w.abLook !== 'p' || !w.rift || !w.rift.pt) return false; const now = performance.now(); if (!w.apSh || now - (w.apShAt || 0) > 50) { apShuts(w); w.apShAt = now; } if (!w.apSh) return false; const S = w.apSh.S, ty = Math.floor(y / T) * TRAIL.W; return S.has(ty + Math.floor((x - 4) / T)) || S.has(ty + Math.floor((x + 4) / T)); }
const apStop = (l, i) => TRAIL.forks[l][i], apIn = (o, x, y, k = 1) => ((x / T - o.x) / (o.rx * k)) ** 2 + ((y / T - o.y) / (o.ry * k)) ** 2 < 1;
// a stop's own thing (statue, spring, chest) stands beside the road, on its outer side
const apThing = (l, i, k) => { const q = apStop(l, i); if (k === 'spring') return apPond(l, i); return { x: (q.x + (q.x < TRAIL.W * 0.36 ? -3.6 : q.x > TRAIL.W * 0.71 ? 3.4 : -3.2)) * T, y: (q.y + 0.4) * T }; };
// (a spring is wider: the spot of its stop with open ground all round, clear of the pines in front, and as little road under it as can be)
function apPond(l, i) {
  const key = [TRAIL.side, l, i].join(), H = apPond.kept || (apPond.kept = {}); if (H[key]) return H[key]; const M = trailMap(), q = apStop(l, i); let best = null;
  for (let y = Math.floor(q.y - q.ry - 1); y <= q.y + q.ry + 1; y++) for (let x = Math.floor(q.x - q.rx - 1); x <= q.x + q.rx + 1; x++) { let shut = 0, road = 0; for (let j = -1; j <= 3; j++) for (let k = -3; k <= 3; k++) { const v = M.kind[(y + j) * M.w + x + k], out = Math.abs(k) === 3; if (out && (j < 0 || j > 1)) continue; if (v !== 1 && v !== 2) shut += out ? 0.4 : 1; else if (v === 2 && j < 2) road++; } const s = shut * 6 + road + Math.hypot(x - q.x, y - q.y) * 0.3; if (!best || s < best.s) best = { s, shut, x: x * T + 8, y: y * T + 8 }; }
  return (H[key] = best);
}
// where this fight is: the stop you chose, the nook with the planks, or the leg's glade
function apArea(w) { const Rf = w.rift, pt = Rf && Rf.pt; if (!pt || !pt.fight) return null; if (pt.fight === 'hall') return TRAIL.glades[pt.leg]; if (pt.fight === 'yard') return TRAIL.yard; if (pt.fight === 'nook') { const p = TRAIL.planks[Rf.tr.plank]; return { x: p[0], y: p[1], ...TRAIL.nook }; } return apStop(pt.leg, pt.pick[0]); }
const apInRoom = w => { const pt = w && w.rift && w.rift.pt; return !!pt && (pt.fight === 'room' || pt.fight === 'nook' || pt.fight === 'yard'); };
const apKindNow = (w, K) => { const pt = w && w.rift && w.rift.pt; if (pt && pt.fight === 'yard') return Object.assign({}, TOWER_KINDS.horde, { elite: 0, waves: 3, ms: 110 }); return pt && pt.fight === 'room' && pt.do === 'elite' ? Object.assign({}, TOWER_KINDS.horde, { elite: 1, waves: 1 }) : apInRoom(w) ? Object.assign({}, K, { waves: 1 }) : K; };
// a spot for the next foe: on this ground, not on top of you
function apSpot(w, k) { const A = apArea(w); if (!A) return null; const p = w.player; let at = null; for (let j = 0; j < 14; j++) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.86; at = { x: (A.x + Math.cos(a) * A.rx * d) * T, y: (A.y + Math.sin(a) * A.ry * d) * T }; if (!w.blocked(at.x, at.y) && (k > 25 || Math.hypot(at.x - p.x, at.y - p.y) > 58)) return at; } return at; }

// NOBODY IS THROWN INTO THE WOOD (2026-12-28): someone knocked into the air passes over everything (world.js blockedFn), and could land among the trees,
// in the tent or past a barricade with no way out. On the trail closed ground stops them in the air as well: they slide along it
const AP_OK = new WeakMap();   // (who: { w, x, y } where they last stood on open ground; not on the actor, which friends are sent)
function apKeep(w) {
  for (const a of w.actors) { if (a.dead || a.dying || a.remove) continue; const G = AP_OK.get(a);
    if (!w.blocked(a.x, a.y)) { if (G && G.w === w) { G.x = a.x; G.y = a.y; } else AP_OK.set(a, { w, x: a.x, y: a.y }); continue; }
    if (!G || G.w !== w) { const q = findOpen(w, a.x, a.y); a.x = q.x; a.y = q.y; continue; }
    if (!w.blocked(a.x, G.y)) { a.y = G.y; a.vy = 0; G.x = a.x; } else if (!w.blocked(G.x, a.y)) { a.x = G.x; a.vx = 0; G.y = a.y; } else { a.x = G.x; a.y = G.y; a.vx = a.vy = 0; } }
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); if (w.abLook === 'p') apKeep(w); return r; }; }

// ---- THE GRAVEYARD (2026-12-28, the user: "i qant some areas that take you to a mass swarm of powerful zombies that spawn for 3 waves"): a way whose
// gate takes everyone to the glade below the map; three waves, then back to where you stood. The zombie is the game's own, Zenonia 1's char/028, the
// Twilight Grove's Guardian (the user: "one of the zone guardian is a zombie"), over the Desert Mummy's strength and blows. The name says which colour,
// so a friend's game draws the same
const ZOMB = { 'Pale Zombie': 0, 'Rotten Zombie': 1, 'Grave Zombie': 2, 'Zombie Brute': 1, 'Golden Zombie': 1 };
function zombDress(a) { const k = ZOMB[a.label], B = D.monsters['028']; if (k == null || !B) return false; if (a.bank !== B) { a.bank = B; a.h = B.h; } a.pal = k; return true; }
function apWarp(game, w, x, y) {
  for (const a of w.actors) if (!a.dead && a.team === w.player.team) { let X = x, Y = y; if (a !== w.player) for (let j = 0; j < 10; j++) { const u = x + rand(-26, 26), v = y + rand(-8, 14); if (!w.blocked(u, v)) { X = u; Y = v; break; } } a.x = X; a.y = Y; a.vx = a.vy = 0; if (a.netGid && game.net) { const G = game.net.guests && game.net.guests[a.netGid]; if (G) { G.prj = (G.prj || 0) + 1; G.pAt = 0; } } }
  w.player.steps = null; AB.fade = performance.now(); SFX.warp && SFX.warp();
}
{ const base = towerSpawn; towerSpawn = w => {
  const Rf = w.rift, pt = Rf && Rf.pt; if (!pt || pt.fight !== 'yard' || !w.tplan) return base(w); const P = w.tplan, cast = P.cast, n = w.actors.length; P.cast = ['234']; let ok; try { ok = base(w); } finally { P.cast = cast; }
  const m = ok && w.actors[n]; if (m && m.golden) { m.label = 'Golden Zombie'; zombDress(m); }
  else if (m) { const big = Math.random() < 0.14; m.label = big ? 'Zombie Brute' : pick(['Pale Zombie', 'Rotten Zombie', 'Rotten Zombie', 'Grave Zombie']); m.maxHp = m.hp = Math.round(m.maxHp * AP.zombHp * (big ? 2 : 1)); m.atk *= AP.zombAtk; m.elite = null; m.eliteRoll = true; m.foeRole = null; m.passives = {}; m.shiny = false; if (big) { m.heavy = true; m.scale = (m.scale || 1) * 1.3; } zombDress(m); } return ok;
}; }
// WHAT IT GIVES FOR GOOD (the user: "i want the randomness to go up to 100 on this mode, all stats obtained are permanent make sure its mostly 1 - 3
// increase on a random stat if heart of the goddess is unlocked it can also give random 1- 3 for that tree"): one roll for a graveyard cleared, kept
// in pr.zg beside the points you spend (defs.js attrAll) and the Heart's own nodes (heart.js heartGift). Each friend there rolls for themself
const ZGIFT = { odds: [[0.92, 1, 3], [0.06, 4, 10], [0.016, 11, 30], [0.0035, 31, 99], [0.0005, 100, 100]], heart: 1 / 3 };
function zombRoll() { let r = Math.random(); for (const [p, a, b] of ZGIFT.odds) { if ((r -= p) < 0) return randi(a, b); } return randi(1, 3); }
// (2026-12-31, the user: no going back for more: a floor gives its PERMANENT stats once. floor: the one it was won on; pr.zg.top the last that gave)
const zgTop = pr => Math.max((towerOf(pr).best) || 0, (pr.zg && pr.zg.top) || 0), zgNew = (pr, f) => f > zgTop(pr);
function zombGift(game, floor) {
  const pr = game.profile, Z = pr.zg || (pr.zg = {}), f = floor || (game.world && game.world.rift && game.world.rift.floor) || 0; if (f && !zgNew(pr, f)) { game.toast('You have been past this floor before: only shards here, no more stats', '#c9c1a8'); return 0; } if (f) Z.top = f;
  const p = game.world && game.world.player, K = ATTR_K, full = { foc: attrAll(pr, 'foc') * K.foc >= FOCUS_CAP, dex: attrAll(pr, 'dex') * K.dex >= CRIT_CAP };   // (never a stat that is already full)
  const A = pick(ATTRS.filter(q => !full[q.id])), n = zombRoll(); Z[A.id] = (Z[A.id] || 0) + n; const say = [[`${A.full.toUpperCase()} +${n}`, n >= 11 ? '#ffd23f' : '#b4ec8a', n >= 11 ? 16 : 12]];
  game.toast(`PERMANENT: +${n} ${A.full}, yours forever${n >= 31 ? '. That almost never happens' : ''}`, n >= 11 ? '#ffd23f' : '#b4ec8a');
  if (heartCard(pr) && Math.random() < ZGIFT.heart) { const i = randi(0, HEART.branches.length - 1), k = randi(1, 3), B = HEART.branches[i]; Z.h = Z.h || HEART.branches.map(() => 0); Z.h[i] = (Z.h[i] || 0) + k; say.push([`${B.name.toUpperCase()} +${k}`, HEART.col, 11]); game.toast(`PERMANENT: the Goddess’s Heart +${k} node${k > 1 ? 's' : ''} on ${B.name}`, HEART.col); }
  say.push(['PERMANENT', '#ffffff', 9]); if (p && game.refreshPlayer) game.refreshPlayer();
  // (shown once the way back has faded in; the name first: a +number over the hero is hidden as healing, dmgfont.js dmgHush)
  if (p) setTimeout(() => { const w = game.world, q = w && w.player; if (!q || game.profile !== pr) return; say.forEach(([t, c, z], i) => floatText(w, q.x, q.y - 60 - i * 16, t, c, z)); w.rings.push({ x: q.x, y: q.y, r: 34, t: 0, col: say[0][1] }); abChime(); }, 1000);
  game.save(); return n;
}
{ const base = netDungeonPaid; netDungeonPaid = (game, v) => { if (v && v.kind === 'zgift') { zombGift(game, v.f); return; } return base(game, v); }; }
const apSwarm = w => { const pt = w.rift && w.rift.pt; return pt && pt.fight === 'yard' ? AP.zombCap : 0; };
// a zombie climbs up out of the ground, then the game draws it like any other monster
{ const base = drawActor; drawActor = (a, now, ...r) => {
  if (!a || a.kind !== 'monster' || !a.label || !zombDress(a)) return base(a, now, ...r);
  if (a.zAt == null) a.zAt = now; const up = (now - a.zAt) / 520; if (up >= 1 || a.dead) return base(a, now, ...r);
  ctx.save(); ctx.beginPath(); ctx.rect(a.x - 60, a.y - 110, 120, 113); ctx.clip(); ctx.translate(0, Math.round((1 - up) * 34 * (a.scale || 1))); try { base(a, now, ...r); } finally { ctx.restore(); }
}; }

// ---- WALKING
const apHeroes = w => w.actors.filter(a => a.kind === 'player' && a.team === w.player.team && !a.dead);
function apPull(game, w, hero, A) {   // (friends, dogs and summons come along with whoever gets there first)
  for (const a of w.actors) if (a !== hero && !a.dead && a.team === w.player.team && !apIn(A, a.x, a.y, 1.15)) {
    let x = hero.x, y = hero.y; for (let j = 0; j < 8; j++) { const X = hero.x + rand(-20, 20), Y = hero.y + rand(-6, 10); if (!w.blocked(X, Y)) { x = X; y = Y; break; } }
    a.x = x; a.y = y; a.vx = a.vy = 0; if (a.netGid && game.net) { const G = game.net.guests && game.net.guests[a.netGid]; if (G) { G.prj = (G.prj || 0) + 1; G.pAt = 0; } } }
}
function apFight(w, where, n, what) { const Rf = w.rift, pt = Rf.pt; pt.fight = where; pt.do = what || ''; Rf.left = Math.max(0, Math.round(n)); Rf.total = null; Rf.wave = 0; Rf.waveLeft = 0; Rf.spawnT = 350; }
const apOpenSound = () => { try { SFX.open && SFX.open(); } catch (e) {} };
function apTake(game, w, i, hero) {
  const Rf = w.rift, pt = Rf.pt, q = apStop(pt.leg, i), o = pt.row[0][i], cx = q.x * T, cy = q.y * T, more = 1 + 0.5 * netDunHere(game).length; pt.pick[0] = i; apPull(game, w, hero, q); apOpenSound();
  if (o.k === 'foes') apFight(w, 'room', Math.max(4, pt.n * AP.room), 'foes');
  else if (o.k === 'elite') apFight(w, 'room', AP.elites * more, 'elite');
  else if (o.k === 'gold') { apFight(w, 'room', 3 * more, 'foes'); const m = makeMonster(pick(w.tplan.cast), towerRank(Rf.floor), cx, cy - 20), k = 1 + Rf.floor * TOWER.hpStep; m.maxHp = m.hp = Math.round(m.maxHp * k); m.atk *= 1 + Rf.floor * TOWER.atkStep; towerGild(w, m); m.home = { x: cx, y: cy - 20 }; m.aggro = true; w.actors.push(m); }
  else if (o.k === 'zomb') { apWarp(game, w, TRAIL.yard.x * T, (TRAIL.yard.y + 1) * T); apFight(w, 'yard', AP.zombN * 3 * more, 'zomb'); Rf.spawnT = 1100; game.toast(zgNew(game.profile, Rf.floor) ? 'THE GRAVEYARD · three waves, then a PERMANENT stat for you' : 'THE GRAVEYARD · three waves, for shards', '#b4ec8a'); }
  else if (o.k === 'wrong') { apFight(w, 'room', 0, 'wrong'); apOther(game, w, cx, cy - 20); }
  else { if (o.k === 'bless') { Rf.sh = 1; Rf.sa = apThing(pt.leg, i); Rf.offer = null; } pt.at = 1; apRowDone(w); }
}
const apRowDone = w => { const pt = w.rift.pt; pt.fight = null; pt.do = ''; w.rift.left = 0; w.rift.waveLeft = 0; };
// THE OTHER YOU: your hero in shadow, with three times your health, attack and defence (never less health than a Warden of this floor) and your cards
function apOther(game, w, x, y) {   // (rgHp: a regression's doubled foes leave it alone, it is three times you already)
  const p = w.player, pr = game.profile, Rf = w.rift, f = Rf.floor, sp = pick(w.tplan.cast), m = makeMonster(sp, towerRank(f), x, y), warden = Math.max(...w.tplan.cast.map(id => SPECIES[id].hp)) * (1 + f * TOWER.hpStep) * TOWER.bossHp;
  const name = `The Other ${(typeof rkName === 'function' && rkName(pr)) || 'You'}`; m.elite = null; m.eliteRoll = true; m.foeRole = null; m.passives = {};
  m.maxHp = m.hp = Math.round(Math.max(p.maxHp * AP.other, warden)); m.atk = p.atk * AP.other; m.def = (p.def || 0) * AP.other; Object.assign(m, { rgHp: 1, boss: true, other: true, heavy: true, shiny: false, scale: TOWER.bossScale, label: name, h: 30, home: { x, y }, dir: 2, aggro: true });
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
  const Rf = w.rift, pt = Rf.pt, tr = Rf.tr; if (!pt || !tr) return false; if (pt.n == null) { pt.n = Rf.left; Rf.left = 0; } Rf.t = (Rf.t || 0) + dt; apRooms(game, w, dt); if (pt.fight || Rf.gap > 0) return false; if (pt.over) return true;
  const H = apHeroes(w), L = pt.row[0], B = TRAIL.bridge;
  if (pt.leg === 2 && !tr.mended) {   // the bridge: its planks, a few foes round them, and back
    const P = TRAIL.planks[tr.plank], h = !tr.got && H.find(a => Math.hypot(a.x - P[0] * T, (a.y - P[1] * T) * 1.3) < 26); if (h) { tr.got = true; apChimeUp(w, P[0] * T, P[1] * T, 'THE PLANKS', '#ffd9a0'); apFight(w, 'nook', 4 * (1 + 0.5 * netDunHere(game).length), 'foes'); return true; }
    if (tr.got && H.some(a => Math.abs(a.x - (B.x + B.w / 2) * T) < 60 && Math.abs(a.y - (B.y + B.h + 0.8) * T) < 26)) { tr.mended = true; tr.mendT = 0; apChimeUp(w, (B.x + B.w / 2) * T, (B.y + B.h) * T, 'THE BRIDGE IS MENDED', '#ffe9c0'); apOpenSound(); game.save(); }
    return true;
  }
  if (L && pt.at === 0) { if (pt.pick[0] == null) for (const h of H) { const i = L.findIndex((o, j) => j !== pt.tried && apIn(apStop(pt.leg, j), h.x, h.y, 0.92)); if (i >= 0) { apTake(game, w, i, h); break; } } return true; }
  const G = TRAIL.glades[pt.leg], h = H.find(a => apIn(G, a.x, a.y, 0.8)); if (h) { apPull(game, w, h, G); apFight(w, 'hall', towerBoss(Rf.floor) ? pt.n : Math.max(4, pt.n * AP.hallShare - (pt.met || 0) * RD.share), 'hall'); apOpenSound(); }
  return true;
}
function apChimeUp(w, x, y, s, col) { floatText(w, x, y - 30, s, col, 9); w.rings.push({ x, y, r: 26, t: 0, col }); abChime(); }
// a fight is won: a stop opens its way on, the glade ends the floor (true: it was not the glade)
function apWon(game, w) {
  const pt = w.rift.pt; if (!pt || !apInRoom(w)) { if (pt) { pt.fight = null; pt.over = true; } return false; } const nook = pt.fight === 'nook', yard = pt.fight === 'yard', wrong = pt.do === 'wrong';
  if (wrong) { pt.tried = pt.pick[0]; pt.pick[0] = null; pt.au = null; game.toast('It is gone. This way leads nowhere: go back and take another', '#c8a0ff'); } else if (!nook) pt.at = 1;   // (a wrong way has no way on)
  if (yard) { const q = apStop(pt.leg, pt.pick[0]); apWarp(game, w, q.x * T, q.y * T); apShards(game, w, AP.zombPay, q.x * T, q.y * T); zombGift(game); for (const G of netDunHere(game)) G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'zgift', f: w.rift.floor } }); }
  apRowDone(w); apOpenSound(); game.save(); return true;
}
function apShards(game, w, n, x, y) { n = Math.round(n * abMul(w.rift.floor) * (abHas(w, 'twin') ? 2 : 1)); const Rf = w.rift; abGain(game, n); Rf.shF = (Rf.shF || 0) + n; Rf.shAll = (Rf.shAll || 0) + n; for (const G of netDunHere(game)) G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'absh', n } }); abFly(w, { x, y }, 7); floatText(w, x, y - 34, `+${n} SHARDS`, '#e0c8ff', 9); abChime(); }
// everything you have chosen on this walk: [{ l, i, o }]
const apChosen = Rf => { const pt = Rf.pt, L = (Rf.tr && Rf.tr.old) || []; return pt.row[0] && pt.pick[0] != null ? [...L, { l: pt.leg, i: pt.pick[0], o: pt.row[0][pt.pick[0]] }] : L; };
// what the kind stops do while you stand by them, and the hidden chest
function apRooms(game, w, dt) {
  const Rf = w.rift, tr = Rf.tr, H = apHeroes(w); if (tr.mended && tr.mendT != null && tr.mendT < 900) tr.mendT += dt;
  for (const { l, i, o } of apChosen(Rf)) { const q = apThing(l, i, o.k);
    if (o.k === 'spring') for (const h of H) if (Math.hypot(h.x - q.x, (h.y - q.y) * 1.6) < 66) { h.hp = Math.min(h.maxHp, h.hp + h.maxHp * AP.spring * dt / 1000); if (h.maxMp) h.mp = Math.min(h.maxMp, h.mp + h.maxMp * AP.spring * dt / 1000); }
    if (o.k === 'cache' && !o.done && H.some(h => Math.hypot(h.x - q.x, h.y - q.y) < 34)) { o.done = 1; apShards(game, w, AP.cache, q.x, q.y); }
  }
  if (!tr.open) { const c = TRAIL.chests[tr.chest]; if (H.some(h => Math.hypot(h.x - c[0] * T, h.y - c[1] * T) < 26)) { tr.open = true; apShards(game, w, AP.hidden, c[0] * T, c[1] * T); game.toast('A hidden chest. Odo must have missed it', '#ffd27a'); } }
  if (Rf.sh && Rf.sa) for (const p of H) { const dx = p.x - Rf.sa.x, dy = (p.y - Rf.sa.y + 3) * 1.7, d = Math.hypot(dx, dy); if (d < 20) { const k = 20 / (d || 1), X = Rf.sa.x + (d ? dx : 0) * k, Y = Rf.sa.y - 3 + (d ? dy : 1) * k / 1.7; if (!w.blocked(X, Y)) { p.x = X; p.y = Y; } } }
  if (Rf.sh === 1 && Rf.sa && typeof AUTO === 'object' && AUTO.on && !game.menu && Math.hypot(w.player.x - Rf.sa.x, w.player.y - Rf.sa.y) < AB.reach) abBless(game, w, pick(Rf.offer || abOffer(w)));
}
// ---- AUTO walks it too: a blessing, shards or a spring when there is one, else a fight; it reads Odo's note four times in five
function apAutoPick(w) {
  const pt = w.rift.pt, L = pt.row[0]; if (pt.au != null) return pt.au; const hurt = w.player.hp < w.player.maxHp * 0.6, wise = w.rift.map || Math.random() < 0.8;   // (2026-12-31, the user: "auto doesnt get chest in tower": a way with a chest is its first choice, unless it is hurt and there is a spring)
  const v = (o, i) => { if (i === pt.tried) return -99; const k = o.k === 'wrong' ? (wise ? 'no' : o.as) : o.k; return ({ no: -9, spring: hurt ? 9 : 1, bless: 5, cache: 8, elite: hurt ? 0 : 3, foes: 2, gold: hurt ? -1 : 2.5, zomb: hurt ? -1 : 2.6 })[k] + Math.random() * 2; };
  return (pt.au = L.map((o, i) => [v(o, i), i]).sort((a, b) => b[0] - a[0])[0][1]);
}
{ const base = autoRoam; autoRoam = (w, p, dt) => {
  const Rf = w.rift, pt = Rf && Rf.pt, tr = Rf && Rf.tr; if (!pt || !tr || Rf.ph || pt.fight || (pt.over && pt.leg === 4) || w.abLook !== 'p') return base(w, p, dt); if (pt.over) { const q = TRAIL.begin[pt.leg + 1]; return rdWalk(w, p, { x: q[0] * T, y: q[1] * T }, AUTO.R); } const B = TRAIL.bridge, L = pt.row[0], at = (x, y) => ({ x: x * T, y: y * T }); let G;
  if (pt.leg === 2 && !tr.mended) G = tr.got ? at(B.x + B.w / 2, B.y + B.h + 0.7) : at(...TRAIL.planks[tr.plank]);
  // (the hidden chest is by the glade it has just won: it goes there before it climbs on)
  if (!G && !tr.open && pt.leg === AP.chestLeg[tr.chest] + 1 && pt.pick[0] == null) { const c = TRAIL.chests[tr.chest], S = AP.auto || (AP.auto = {}); if (S.tr !== tr) { S.tr = tr; S.t = 0; } if ((S.t += dt) < 25000) G = at(...c); }
  if (!G && L && pt.pick[0] != null) { const o = L[pt.pick[0]], c = apThing(pt.leg, pt.pick[0], o.k); if ((o.k === 'cache' && !o.done) || (o.k === 'bless' && Rf.sh === 1)) G = { x: c.x, y: c.y + 20 }; else if (o.k === 'spring' && p.hp < p.maxHp * 0.95) { G = { x: c.x + (c.x < TRAIL.W * T * 0.71 ? 34 : -34), y: c.y }; if (Math.hypot(p.x - c.x, (p.y - c.y) * 1.6) < 50) return null; } }
  if (!G) { const q = L && pt.at === 0 ? apStop(pt.leg, apAutoPick(w)) : TRAIL.glades[pt.leg]; G = at(q.x, q.y); }
  return rdWalk(w, p, G, AUTO.R);   // (the whole road, however it winds: towerroad.js)
}; }

// ---- WHAT YOU SEE: barricades, a fire by each way, what stands at the stops, the bridge, Odo's camp and each path's sign
function apLamp(x, y, lit, now) {
  const r = objRec('020', lit ? 1 + Math.floor(now / 160) % 3 : 0) || objRec('020', 0); if (!r) return; swShade(x, y - 1, 8, 3);
  const cut = lit ? 0 : Math.round(r[3] * 0.52); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(img(D.objects.img), r[0], r[1] + cut, r[2], r[3] - cut, Math.round(x - r[2] / 2), Math.round(y - r[3] + cut), r[2], r[3] - cut); ctx.restore();
}
function apBars(q, col) {   // (the game's own spiked barricade, as many as the way is wide)
  const P = trObj('294', 0, col); if (!P) return; const x0 = q.x0 * T, W = (q.x1 - q.x0 + 1) * T, n = Math.max(1, Math.round(W / (P.w - 6))), y = (q.y + 1) * T - P.h; for (let i = 0; i < n; i++) ctx.drawImage(P.c, Math.round(x0 + W * (i + 0.5) / n - P.w / 2), y);
}
// the bridge: the game's own plank bridge turned to run north; two stubs until it is mended
function apBridge(col, k) {
  const B = TRAIL.bridge, r = objRec('070', 0), P = trObj('070', 0, col); if (!P || !r) return; const key = 'br' + col; let c = TRAIL.pine[key]; const len = (B.h + 1) * T;
  if (!c) { const m = P.h >> 1, wide = Math.max(P.h, B.w * T); c = document.createElement('canvas'); c.width = wide; c.height = len; const g = c.getContext('2d'); g.translate(0, len); g.rotate(-Math.PI / 2); g.imageSmoothingEnabled = false;
    for (let x = 0; x < len; x += P.w - 8) { for (let y = m; y < wide - m; y += 8) g.drawImage(P.c, 0, m - 4, P.w, 8, x, y, P.w, 8); g.drawImage(P.c, 0, 0, P.w, m, x, 0, P.w, m); g.drawImage(P.c, 0, m, P.w, P.h - m, x, wide - (P.h - m), P.w, P.h - m); } TRAIL.pine[key] = c; }
  const x = Math.round((B.x + B.w / 2) * T - c.width / 2), y = B.y * T - 8, put = (a, b) => { if (b > a) ctx.drawImage(c, 0, a, c.width, b - a, x, y + a, c.width, b - a); }; if (k >= 1) { put(0, len); return; } const e = 20; put(0, e); put(len - e - Math.floor((len - e * 2) * k / 8) * 8, len);
}
const AP_ODO = 'z105';
// THE RED GATE (2026-12-28, the user: "foesnt this game have cool looking red doors cant we use that and edit it how we want"; the invaders' door was
// "not the red door i had in mind", then "BUILD IT: B"): the game's own carved gate (object 244, the Teleporter's, evilgate.js) in deep red. A slow
// ember whirl turns in its doorway while it still leads somewhere; once used, and behind you in the graveyard, the doorway is dark
const APRD = { ramp: ['#2a080c', '#5c0e14', '#92181c', '#c62c26', '#ec6040', '#ffb478', '#ffe8be'], whirl: ['#1a0406', '#c83020', '#ff8a4a', '#ffe0b0'], c: null };
function apRedArt() {
  if (APRD.c) return APRD.c; const A = evilDoorArt(); if (!A) return null; const make = () => { const c = document.createElement('canvas'); c.width = A.w; c.height = A.h; return c; }, c = make(), g = c.getContext('2d'); g.drawImage(A.frame, 0, 0);
  const I = g.getImageData(0, 0, A.w, A.h), d = I.data, to = APRD.ramp.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { const L = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255; if (L >= 0.08) [d[k], d[k + 1], d[k + 2]] = to[Math.min(6, Math.floor(L * 7.6))]; }
  g.putImageData(I, 0, 0); return (APRD.c = { frame: c, mask: A.mask, whirl: make(), w: A.w, h: A.h });
}
function apRedDoor(x, y, live, now) {
  const A = apRedArt(); if (!A) { swObj('016', 1, x, y, 1, 1); return; } const X = Math.round(x - A.w / 2), Y = Math.round(y - A.h); swShade(x, y - 1, 26, 6); ctx.drawImage(A.frame, X, Y); if (!live) return;
  const q = A.whirl.getContext('2d'), cx = A.w / 2, cy = A.h * 0.62, C = APRD.whirl; q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = C[0]; q.fillRect(0, 0, A.w, A.h);
  for (let n = 0; n < 90; n++) { const t = n / 90, a = t * Math.PI * 5 - now / 900 + (n % 2) * Math.PI, r = 2 + t * 22; q.globalAlpha = 0.85 - t * 0.55; q.fillStyle = C[n % 2 ? 2 : 1]; q.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), 1, 1); }
  q.globalAlpha = 1; q.fillStyle = C[3]; q.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2); q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0); ctx.drawImage(A.whirl, X, Y);
}
function apItems(w, now, items) {
  const Rf = w.rift, pt = Rf.pt, tr = Rf.tr; if (!pt || !tr || w.abLook !== 'p') return; const p = w.player, col = w.apCol, near = (x, y, r = 420) => Math.abs(x - p.x) < r + 60 && Math.abs(y - p.y) < r, F = TRAIL.forks[pt.leg], B = TRAIL.bridge, bx = (B.x + B.w / 2) * T;
  for (const q of apShuts(w)) if (!q.water && near(q.x0 * T, q.y * T)) items.push({ y: (q.y + 1) * T - 3, draw: () => apBars(q, col) });
  const thing = (k, x, y, done, gone) => { if (!near(x, y)) return;
    if (k === 'bless' && !gone) items.push({ y, draw: () => { swShade(x, y - 2, 17, 6); swObj('039', 0, x, y, 0.62, 1); } });
    if (k === 'spring') items.push({ y: y - 40, draw: () => drawSpringPond({ x, y, t: 1e6, dur: 1e9 }, now) });
    if (k === 'zomb') items.push({ y, draw: () => { apRedDoor(x, y, !done, now); swObj('285', 0, x - 33, y + 2, 1, 1); } });
    if (k === 'cache') items.push({ y, draw: () => { swShade(x, y - 1, 11, 4); swObj('003', done ? 1 : 0, x, y, 1.4, 1); } }); };
  if (pt.fight === 'yard') { const x = TRAIL.yard.x * T, y = (TRAIL.yard.y - 4.4) * T; items.push({ y, draw: () => apRedDoor(x, y, false, now) }); }   // (the gate you came in by, dark behind you until the last wave is down)
  for (const { l, i, o } of apChosen(Rf)) { const q = apThing(l, i, o.k); thing(o.k, q.x, q.y, o.done || o.k === 'zomb', Rf.sa && Rf.sh && Math.hypot(Rf.sa.x - q.x, Rf.sa.y - q.y) < 2); }
  if (F && pt.pick[0] == null && !pt.fight) F.forEach((q, i) => { const o = pt.row[0][i], S = trShut(...q.lo), cx = (S.x0 + S.x1 + 1) / 2 * T, cy = (S.y + 1) * T, lit = !(o.k === 'wrong' && Rf.floor <= AP.lampTill), t = apThing(pt.leg, i, o.k === 'wrong' ? o.as : o.k); if (i === pt.tried || !near(cx, cy)) return;
    thing(o.k === 'wrong' ? o.as : o.k, t.x, t.y); const lx = q.x > TRAIL.W * 0.6 ? S.x0 * T + 10 : S.x1 * T + 6; items.push({ y: cy, draw: () => apLamp(lx, cy, lit, now) }); if (lit) swGlow(w, lx, cy - 8, 50, '#ffb860', 0.2);
    const K = apSign(o, Rf); if (!(pt.leg === 2 && !tr.mended)) items.push({ y: cy + 200, draw: () => { const C = w.cam || { x: cx - WVW / 2 }, X = clamp(cx, C.x + 66, C.x + WVW - 66); worldTagLate(w, [[(X > cx ? '‹ ' : '') + K[0] + (X < cx ? ' ›' : ''), K[2], 8.5], [K[1], '#e8e0f8', 7]], X, cy - 34); } }); });   // (a way beyond the screen's edge keeps its sign at the edge, so every choice can be read from the fork)
  if (near(bx, B.y * T)) { const k = tr.mended ? (tr.mendT == null ? 1 : Math.min(1, tr.mendT / 900)) : 0; items.push({ y: -1e6, draw: () => apBridge(col, k) });
    if (pt.leg === 2 && !tr.mended && !pt.fight) items.push({ y: 1e6, draw: () => worldTagLate(w, tr.got ? [['LAY THE PLANKS HERE', '#ffd9a0', 8.5]] : [['THE BRIDGE IS OUT', '#ffffff', 8.5], ['its planks are somewhere near', '#ffd9a0', 7]], bx, (B.y + B.h) * T - 12) }); }
  if (!tr.got && pt.leg <= 2) { const q = TRAIL.planks[tr.plank], x = q[0] * T, y = q[1] * T; if (near(x, y)) { items.push({ y, draw: () => { swShade(x, y - 1, 12, 4); swObj('046', 11, x, y, 1, 1); if (pt.leg === 2) apTwinkle(x, y - 8, now); } }); } }
  { const c = TRAIL.chests[tr.chest], x = c[0] * T, y = c[1] * T; if (near(x, y)) items.push({ y, draw: () => { swShade(x, y - 1, 11, 4); swObj('003', tr.open ? 1 : 0, x, y, 1.2, 1); if (!tr.open) apTwinkle(x, y - 12, now); } }); }
  { const f = trailMap().props.find(q => q[5] === 'fire'), x = f[2] * T, y = f[3] * T; if (near(x, y)) { items.push({ y, draw: () => apLamp(x, y, true, now) }); swGlow(w, x, y - 6, 70, '#ffb050', 0.26);
    const ox = x + 26, oy = y - 12, N = D.npcs[AP_ODO]; if (N) items.push({ y: oy, draw: () => { swShade(ox, oy, 10, 4); const L = N.anims.idle[2] || N.anims.idle[0]; drawBankFrameF(N, L[Math.floor(now / 300) % L.length], ox, oy, { pal: 0 }); if (pt.leg === 0 && pt.pick[0] == null) worldTagLate(w, [['Odo', '#ffcf80', 8]], ox, oy - 44); } }); } }
}
function apTwinkle(x, y, now) { const k = (now % 1800) / 1800; if (k > 0.35) return; const s = Math.sin(k / 0.35 * Math.PI) * 4; ctx.save(); ctx.globalAlpha = Math.min(1, s / 2.5); ctx.fillStyle = '#fff6d0'; const r = Math.round(s); x = Math.round(x + 6); y = Math.round(y - 4); ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1); ctx.restore(); }
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items); if (abIn(w)) try { apItems(w, now, items); } catch (e) { if (!AP.warned) { AP.warned = true; AB.err = String(e && e.stack || e); console.warn('abyss path', e); } } return r; }; }
// Odo's note, a dark slip low on the screen while you walk (under the hero, clear of the paths' signs)
{ const base = abOverlay; abOverlay = (w, now) => {
  base(w, now); const Rf = w.rift, s = Rf && w.abLook === 'p' && !w.player.dead && !(window.GAME && GAME.menu) ? apNote(Rf) : ''; const N = AP.note || (AP.note = {}); if (N.s !== s) { N.s = s; N.at = performance.now(); N.L = s ? wrap(s, 268, 8.5) : []; } if (!s) return;
  const a = Math.min(1, (performance.now() - N.at) / 500), h = 15 + N.L.length * 11, y = 277 - h, W = Math.max(90, ...N.L.map(q => textW(q, 8.5))) + 22; ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,14,30,0.9)'; rrect(ctx, VW / 2 - W / 2, y, W, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,208,120,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - W / 2 + 0.4, y + 0.4, W - 0.8, h - 0.8, 4); ctx.stroke();
  text('Odo’s note', VW / 2, y + 7, '#ffcf80', 7); N.L.forEach((q, i) => text(q, VW / 2, y + 18 + i * 11, '#fff6e4', 8.5)); ctx.restore();
}; }

// ---- ODO'S NOTES, to read again (the tower's menu)
const apNotes = pr => { const top = Math.max(abOf(pr).nt || 0, towerOf(pr).best || 0); return Object.keys(AP_STORY).map(Number).filter(f => f <= top); };
MAIN_MENU_UPDATE.abnotes = (game, m) => { const L = apNotes(game.profile), nav = panelNav(m, L.length, 0); if (nav.back) game.openMenu(towerMenu()); };
MAIN_MENU_DRAW.abnotes = (game, m, now) => { const L = apNotes(game.profile), f = L[m.cur]; panelMenu(m, { title: 'ODO’S NOTES', rows: L.map(n => ({ icon: ITEM2_BASE + 1026, name: `Floor ${n}`, more: AP_STORY[n], sub: AP_STORY[n].length > 74 ? AP_STORY[n].slice(0, 71).replace(/\s\S*$/, '') + '…' : AP_STORY[n], right: '', col: '#ffe0a8' })), empty: 'You have found none yet', keys: '↑↓ read · Esc back' }, now); };

;
// ==== js/towerfit.js ====
'use strict';
// THE TOWER FINDS YOUR FLOOR (2026-12-28, the user: "the tower can check your stats to see where your are best placed", "floor wise", "weak floor your
// strong floor 100 super strong floor 1000 these are example", "it will tell you after yiu hit a training dummy as hard as you can withing 10 seconds").
// "Find my floor" on the tower's page opens a hall with a training dummy. The clock starts with your first hit; ten seconds later the tower says which
// floor fits, and you may start there at once, past your checkpoint too. Everything that hurts the dummy counts: blows, cards, the Layer, a partner, a pet.
//   A floor fits when your damage clears it in FIT.clear seconds and your health and defence last that long (FIT.in: the monsters' blows a second that
//   get through). The floors' own numbers are used (tower.js, towermix.js), so a change there moves the answer by itself.
// Always the first floor of a walk (1, 6, 11 ...), the highest whose five floors all fit. pr.tower.fit = { dps }: the last test, kept with the save.
// The most damage in ten seconds is a ranking of its own, with the three cards held (rank.js 'dummy': pr.fitBest, pr.fitCards).
// Tested against real floors: tools/test/tower_fit.js.
// (keep: how much of the dummy's damage a real fight gives: foes block, scatter, heal, and some are elites; measured at 0.35 to 0.5 with AUTO)
const FIT = { ms: 10000, clear: 75, boss: 75, in: 1.2, keep: 0.4, at: { x: 272, y: 236 }, panel: 74, touch: 64 };
const fitFoes = {};   // (a land's monsters at one rank: their middle health and attack, and the strongest's; the same for many floors)
function fitFloor(f) {
  const L = tmixWindow(f), t = towerRank(f), key = t + '|' + L[0] + '|' + L.length; let F = fitFoes[key];
  if (!F) { const S = L.map(id => SPECIES[id]), hp = HP_MULT[t] * MOB_BASE.hp * (100 + t * 1.5 * MOB_BASE.def * 4) / 100, atk = DMG_MULT[t] * MOB_BASE.atk, m = k => S.reduce((s, q) => s + q[k], 0) / S.length;
    F = fitFoes[key] = { hp: m('hp') * hp, atk: m('dmg') * atk, topHp: Math.max(...S.map(q => q.hp)) * hp, topAtk: Math.max(...S.map(q => q.dmg)) * atk }; }
  const h = 1 + f * TOWER.hpStep, k = 1 + f * TOWER.atkStep, n = Math.min(TOWER.maxMon, TOWER.base + (f - 1) * TOWER.perFloors);
  return towerBoss(f) ? { hp: F.topHp * h * TOWER.bossHp, atk: F.topAtk * k } : { hp: F.hp * h * n, atk: F.atk * k };
}
const fitBody = a => a.maxHp / (1 - hideOf(a.passives) / 100) * (100 + (a.def || 0) * 4) / 100;   // (health as a monster's blow finds it)
function fitOk(dps, body, f) { const F = fitFloor(f), t = F.hp / (dps * FIT.keep); return t <= (towerBoss(f) ? FIT.boss : FIT.clear) && F.atk * FIT.in * t <= body; }
function towerFit(dps, a) {
  if (!(dps > 0) || !a) return 1; const body = fitBody(a), ok = i => { for (let f = i * TOWER.boss + 1; f <= (i + 1) * TOWER.boss; f++) if (!fitOk(dps, body, f)) return false; return true; };
  let lo = 0, hi = Math.floor((AB.top - 5) / TOWER.boss); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ok(m)) lo = m; else hi = m - 1; }   // (floors only get harder, so halving finds it)
  return lo * TOWER.boss + 1;
}
// ---- the hall with the dummy: the merchant floor's golden hall, the way home on the left
function fitEnter(game) {
  enterTower(game, 1, true); fitStart(game, game.world);
}
function fitStart(game, w) {
  const Rf = w.rift, p = w.player; w.actors = w.actors.filter(a => !a.dummy);
  Object.assign(Rf, { ph: 'test', phT: 0, sh: 0, m: 0, pt: null, arm: false, gap: 0, left: 0, waveLeft: 0, doors: [{ x: 130, to: 'home' }], fit: { t: 0, sum: 0, on: false, done: 0 } });
  w.peaceful = false; abRelook(game, w, abLook(1, true)); abPlace(game, w); p.mp = p.maxMp; p.hp = p.maxHp;
  const d = makeMonster('016', 0, FIT.at.x, FIT.at.y);
  Object.assign(d, { dummy: true, lv: 1, label: 'Training Dummy', heavy: true, scale: 1, home: { x: FIT.at.x, y: FIT.at.y }, dir: 3, drawSelf: drawTrainingDummy, h: 34, atk: 0, def: 0, passives: {}, plist: [], shield: 0, spell: null });
  d.maxHp = d.hp = Math.max(2000, Math.round(p.atk * 60));   // (about a monster's of your own strength, so what takes a share of a foe's health counts as it would in a fight)
  w.actors.push(d); Rf.dm = d; game.toast('Hit the dummy as hard as you can for 10 seconds', '#ffe9a8');
}
function fitTick(game, w, dt) {
  const Rf = w.rift, F = Rf.fit, d = Rf.dm, p = w.player, lost = d.maxHp - d.hp; if (lost > 0) fitCount(Rf, lost);   // (a burn or a poison's tick)
  Object.assign(d, { x: d.home.x, y: d.home.y, z: 0, vx: 0, vy: 0, vz: 0, hp: d.maxHp, dead: false, dying: false, remove: false, alpha: 1, stun: 0, state: 'free', wob: Math.max(0, (d.wob || 0) - dt) }); if (!w.actors.includes(d)) w.actors.push(d);
  if (!F.on || F.done) return; F.t += dt; if (F.t < FIT.ms || p.dead) return;
  F.done = 1; const dps = F.sum / (FIT.ms / 1000), f = towerFit(dps, p); const pr = game.profile, best = F.sum > (pr.fitBest || 0); towerOf(pr).fit = { dps: Math.round(dps) }; if (best) { pr.fitBest = Math.round(F.sum); pr.fitCards = rkCardsNow(pr); } game.save(); SFX.open && SFX.open(); game.openMenu({ type: 'towerfit', cur: 0, scroll: 0, f, go: towerWeak(pr) ? f : Math.max(f, towerCheckpoint(pr)), dps, sum: F.sum, best });
}
function fitCount(Rf, n) { const F = Rf.fit; if (!F || F.done || !(n > 0)) return; F.on = true; F.sum += n; }
{ const base = dummyHit; dummyHit = (w, def, dmg) => { const Rf = w && w.rift; if (Rf && Rf.ph === 'test') { fitCount(Rf, dmg); if (Rf.dm) Rf.dm.hp = Rf.dm.maxHp; } return base(w, def, dmg); }; }
{ const base = abPhase; abPhase = (game, w, dt) => { if (w.rift.ph === 'test' && w.rift.dm) fitTick(game, w, dt); return base(game, w, dt); }; }
function fitGo(game, f) {   // from the hall straight to the floor
  const w = game.world, Rf = w.rift; w.actors = w.actors.filter(a => !a.dummy); Rf.dm = Rf.fit = null; Rf.floor = f - 1; abNextFloor(game, w, { to: 'floor' });
}
// ---- the answer
function fitBoard(game, from) { const r = rankMenu(), g = RK_GROUPS.findIndex(G => G.boards.includes('dummy')); r.g = g; r.sub[g] = RK_GROUPS[g].boards.indexOf('dummy'); game.openMenu(r); FIT.back = from ? [r, from] : null; }
// (leaving the ranking comes back to the answer)
{ const base = updateRank; updateRank = (game, m) => { const r = base(game, m); if (FIT.back && FIT.back[0] === m && !game.menu) { game.openMenu(FIT.back[1]); FIT.back = null; } return r; }; }
// THE PAGE (2026-12-30, the user, of the old one: "first work on this menu also"; they picked 1 of the mock-ups): in the tower page's look
// (towermenu.js), a picture of your floor's land, the damage, the cards you used, one big way up and three small buttons.
const FTP = { x: 90, y: 30, w: 460, h: 288 }, FTB = [{ x: 108, y: 243, w: 424, h: 30 }, ...[0, 1, 2].map(i => ({ x: 108 + i * (412 / 3 + 6), y: 279, w: 412 / 3, h: 25 }))];
MAIN_MENU_UPDATE.towerfit = (game, m) => {
  const now = performance.now(), k = navInput(), on = FTB.findIndex(tmuIn); if (!m.t0) { m.t0 = now; m.last = now + 400; }
  if (k.u) m.cur = 0; else if (k.d) m.cur = m.cur || 1; else if (m.cur && k.l) m.cur = Math.max(1, m.cur - 1); else if (m.cur && k.r) m.cur = Math.min(3, m.cur + 1); if (on >= 0) { m.cur = on; mouse.click = false; }
  // (you are still hitting when the time is up: a press counts only after half a second without one)
  if (!k.ok && !k.back && on < 0) return; const calm = now - m.last > 500; m.last = Math.max(m.last, now); if (!calm) { m.cur = 0; return; }
  const q = k.back ? 3 : m.cur; if (q === 2) { fitBoard(game, m); return; } game.closeMenu(); if (q === 0) fitGo(game, m.go || m.f); else if (q === 1) fitStart(game, game.world); else exitRift(game);
};
MAIN_MENU_DRAW.towerfit = (game, m, now) => {
  const pr = game.profile, { x, y, w, h } = FTP, rx = x + 230, rw = w - 248, c = rx + rw / 2, f = `FLOOR ${fmtN(m.f)}`, d = fmtN(Math.round(m.sum));
  if (!m.cards) { const by = new Map((pr.cards || []).map(q => [q.uid, q])); m.cards = (pr.spells || []).slice(0, 3).map(u => by.get(u)).filter(Boolean); }   // (as they were when the time was up)
  ctx.save(); zOpen(true); goldTitle('YOUR FLOOR', x + w / 2, y + 17, 18, now);
  tmuLand(m.f, x + 18, y + 36, 200, 170, 152, 0); ctx.fillStyle = 'rgba(20,12,7,0.88)'; ctx.fillRect(x + 18, y + 172, 200, 34); goldTitle(f, x + 118, y + 189, 16, now); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1; ctx.strokeRect(x + 18.5, y + 36.5, 199, 169);
  tmuBox({ x: rx, y: y + 36, w: rw, h: 78 }); text('Damage in 10 seconds', c, y + 49, '#e8dcc0', 8.5); goldTitle(d, c, y + 70, d.length > 13 ? 14 : 20, now); text(`${fmtN(Math.round(m.dps))} a second`, c, y + 89, '#e0d4bc', 8);
  if (m.best) text('★ New best!', c, y + 103, '#8fffb0', 9); else text(`Your best: ${fmtN(pr.fitBest || 0)}`, c, y + 103, '#e0d4bc', 8);
  tmuBox({ x: rx, y: y + 120, w: rw, h: 86 }); text(m.cards.length ? 'Cards you used' : 'You used no cards', c, y + 131, '#e8dcc0', 8.5); { const n = m.cards.length, x0 = c - (n * 51 - 9) / 2; m.cards.forEach((q, i) => drawMiniFrameArt(q, x0 + i * 51, y + 138, 42, 64, now, {})); }
  { const b = FTB[0], on = !m.cur; ctx.fillStyle = '#7a4a14'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = on || hovered(b.x, b.y, b.w, b.h) ? '#b8701f' : '#8a5218'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); ctx.fillStyle = on ? '#d99a3a' : '#a8702a'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); goldTitle(`CLIMB FROM FLOOR ${fmtN(m.go || m.f)}`, b.x + b.w / 2, b.y + b.h / 2 + 0.5, 14, now); }
  ['Try again', 'Dummy ranking', 'Leave'].forEach((s, i) => { const b = FTB[i + 1]; tmuBox(b, m.cur === i + 1, true); text(s, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffe9a8', 9.5); });
  tmuKeys('Arrows choose · Enter pick · Esc leave'); ctx.restore();
};
// ---- the clock, in place of the floor's box
{ const base = drawTowerOverlay; drawTowerOverlay = (w, now) => {
  const Rf = w.rift, F = Rf.ph === 'test' && Rf.fit; if (!F) return base(w, now); const H = typeof TOUCH !== 'undefined' && TOUCH.on ? FIT.touch : FIT.panel, x = VW / 2, k = Math.max(0, 1 - F.t / FIT.ms);
  ctx.fillStyle = 'rgba(30,20,13,0.82)'; rrect(ctx, x - H, 8, H * 2, 46, 8); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x - H + 0.5, 8.5, H * 2 - 1, 45, 8); ctx.stroke();
  text(F.on ? 'KEEP HITTING!' : 'HIT THE DUMMY!', x, 16, '#ffe9c0', 7.5); text(`${((FIT.ms - Math.min(FIT.ms, F.t)) / 1000).toFixed(1)} s`, x, 29, '#ffffff', 13);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - H + 10, 38, H * 2 - 20, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - H + 10, 38, Math.round((H * 2 - 20) * k), 3); text(`${fmtN(Math.round(F.sum))} damage`, x, 47.5, '#ffd23f', 7.5);
}; }
// ---- the tower's page: the test, and the floor it found
{ const base = towerRows; towerRows = pr => {
  const rows = base(pr), g = window.GAME, a = g && g.world && g.world.player, L = towerOf(pr).fit; if (!a) return rows;
  const test = { test: true, icon: ITEM2_BASE + 1032, name: 'Find my floor', sub: 'Hit a dummy for 10 seconds and see where you fit', right: 'TEST', rightCol: '#ffd23f' };
  if (!L) return [test, ...rows]; const f = towerFit(L.dps, a); if (f < towerCheckpoint(pr) && !towerWeak(pr)) return [test, ...rows]; const had = rows.findIndex(r => r.floor === f), row = had >= 0 ? rows.splice(had, 1)[0] : { floor: f, icon: ITEM2_BASE + 1042 };
  Object.assign(row, { name: `Best for you: Floor ${fmtN(f)}`, sub: `From your last dummy test · ${fmtN(L.dps)} damage a second`, right: 'GO', rightCol: '#ffd23f' }); return [row, test, ...rows];
}; }
{ const base = updateTowerMenu; updateTowerMenu = (game, m) => {
  const was = enterTower; let go = false; enterTower = (g, f, q) => { if (f == null) { go = true; return; } return was(g, f, q); };   // (the test's row has no floor)
  try { base(game, m); } finally { enterTower = was; } if (go) fitEnter(game);
}; }

;
// ==== js/towermenu.js ====
'use strict';
// THE TOWER'S PAGE (2026-12-30, the user: "Tower needs its own icon, tower menu needs a way better menu so easy to navigate"; the tower's picture is
// theirs). Later that day: "tower menu doesnt blend with the game , mock ups", and they picked C: the game's own brown window with the gold pixel
// corners (ui.js zWindow), gold pixel letters, and each start as a card with a picture of the land that floor is in (mock-ups:
// _scrapped/2026-12-30_tower_look_mocks). The tower stands on the left; a press on a start picks it, a press on the picked one climbs; four tiles below
// (the dummy test, the merchant, the season board, Odo's notes).
//   What each does is unchanged: tower.js towerRows still lists it, towerfit.js still adds the test and the floor it found.
//   Pictures: assets/ui/tower_menu.png and hud_tower.png, made by _scrapped/2026-12-30_tower_menu/make_tower_art.py from the user's own picture;
//   tower_lands.png: the camp of each land of abysstrail.js TRAIL_LANDS, top to bottom, as the game draws it (408x170 of floors 1, 6, 11 … 26).
//   The window ends at x 600: a phone's round BACK and OK buttons begin just after it.
const TMU = { x: 28, y: 16, w: 572, h: 322, pic: 'assets/ui/tower_menu.png', lands: 'assets/ui/tower_lands.png', icon: 'assets/ui/hud_tower.png', box: { x: 42, y: 54, w: 120, h: 268 }, close: { x: 572, y: 27, w: 20, h: 18 },
  rx: 172, rw: 416, sy: 54, sh: 178, ty: 240, th: 39, icons: { fit: 12, board: 120, notes: 133 }, land: { w: 408, h: 170 } };
img(TMU.pic); img(TMU.icon); img(TMU.lands);
function tmuItems(pr) {
  const rows = towerRows(pr), cp = towerCheckpoint(pr), L = towerOf(pr).fit, S = [], A = abOf(pr);
  for (const r of rows) if (r.floor) { const best = /^Best for you/.test(r.name), at = r.floor === 1 ? 'start' : r.floor === cp ? 'check' : 'fit';
    S.push({ floor: r.floor, k: at, head: at === 'check' ? 'Checkpoint' : at === 'fit' ? 'Best for you' : 'From the start', sub: best && at !== 'fit' ? 'the best for you' : at === 'check' ? 'just under your best' : at === 'fit' ? 'from your dummy test' : 'the whole climb' }); }
  const O = { check: 0, fit: 1, start: 2 }; S.sort((a, b) => O[a.k] - O[b.k]);
  const N = apNotes(pr).length, T = [
    { k: 'fit', name: 'Find my floor', sub: L ? `${fmtN(L.dps)} damage a second` : '10 second test', ic: TMU.icons.fit, on: rows.some(r => r.test) },
    { k: 'merch', name: 'Merchant', sub: A.merch ? `${fmtN(A.jw)} Jewel${A.jw === 1 ? '' : 's'} to spend` : `Opens at Floor ${AB.every}`, ic: goldIcon('jewel'), on: A.merch > 0 },
    { k: 'board', name: 'Season board', sub: `You: Floor ${fmtN(towerTop(pr))}`, ic: TMU.icons.board, on: typeof abBoardMenu === 'function' },
    { k: 'notes', name: 'Odo’s notes', sub: `${N} of ${Object.keys(AP_STORY).length} found`, ic: TMU.icons.notes, on: true },
    // (2026-12-31, the user: "we need a way to let people know All stats gained from tower is permanent")
    { k: 'won', name: 'PERMANENT stats', sub: tmWon(pr).length ? 'Yours forever: ' + tmWonLine(pr) : 'Win them in the tower: yours forever', ic: ITEM2_BASE + 933, on: true }];
  return { S, T };
}
const tmuStart = (i, n) => { const g = 4, w = (TMU.rw - g * (n - 1)) / n; return { x: TMU.rx + i * (w + g), y: TMU.sy, w, h: TMU.sh }; };
const tmuTile = i => ({ x: TMU.rx + (i % 3) * 140, y: TMU.ty + (i > 2 ? 42 : 0), w: i === 4 ? 276 : 136, h: TMU.th });   // (three above; the notes and what is yours forever below)
// THE LOOK, for this page and the dummy test's answer (towerfit.js)
const tmuIn = b => clicked(b.x, b.y, b.w, b.h), tmuPhone = () => typeof TOUCH !== 'undefined' && TOUCH.on;
function tmuBox(b, on, line) {   // (a list row of the game's windows)
  ctx.fillStyle = on ? 'rgba(255,215,120,0.18)' : line !== undefined && hovered(b.x, b.y, b.w, b.h) ? 'rgba(255,215,120,0.09)' : 'rgba(255,230,170,0.07)'; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill();
  if (on || line) { ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.8; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); ctx.stroke(); }
}
function tmuLand(f, x, y, w, h, sx, sy) {   // (a piece of the picture of floor f's land, one pixel to one pixel)
  const im = img(TMU.lands), L = TMU.land; if (!im || !im.complete || !im.naturalWidth) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx, sy + (Math.floor((f - 1) / 5) % TRAIL_LANDS.length) * L.h, w, h, x, y, w, h);
}
function tmuKeys(s) { if (!tmuPhone()) text(s, VW / 2, 350, '#e8dcc0', 7.5); }
updateTowerMenu = (game, m) => {
  const pr = game.profile, { S, T } = tmuItems(pr), k = navInput(), on = tmuIn, n = S.length; m.pick = clamp(m.pick || 0, 0, n - 1);
  const go = i => { mouse.click = false; const t = T[i]; if (!t.on) { game.toast(t.k === 'merch' ? `The merchants wait on Floor ${AB.every}: climb there once and this opens` : 'Not here', '#e0c8ff'); return; }
    if (t.k === 'board') { game.openMenu(abBoardMenu()); return; } if (t.k === 'won') { game.openMenu({ type: 'abwon', cur: 0, scroll: 0 }); return; } if (t.k === 'notes') { const q = apNotes(pr).length; game.openMenu({ type: 'abnotes', cur: Math.max(0, q - 1), scroll: Math.max(0, q - 6) }); return; }
    const f = abOf(pr).merch; game.closeMenu(); if (t.k === 'fit') fitEnter(game); else { enterTower(game, f, true); abMerchant(game, game.world, true); } };
  const climb = () => { const f = S[m.pick].floor; mouse.click = false; game.closeMenu(); enterTower(game, f); };
  if (k.back || hit('KeyU') || on(TMU.close)) { mouse.click = false; game.closeMenu(); return; }
  if (m.foc == null) {   // (on the starts)
    if (k.l) m.pick = Math.max(0, m.pick - 1); else if (k.r) m.pick = Math.min(n - 1, m.pick + 1); else if (k.d) m.foc = 0; else if (k.ok) { climb(); return; }
  } else if (k.l) m.foc = Math.max(m.foc > 2 ? 3 : 0, m.foc - 1); else if (k.r) m.foc = Math.min(m.foc > 2 ? 4 : 2, m.foc + 1); else if (k.d) m.foc = m.foc > 2 ? m.foc : m.foc ? 4 : 3; else if (k.u) m.foc = m.foc > 2 ? m.foc - 3 : null; else if (k.ok) { go(m.foc); return; }
  for (let i = 0; i < n; i++) if (on(tmuStart(i, n))) { mouse.click = false; const same = m.foc == null && m.pick === i; m.foc = null; m.pick = i; if (same) climb(); return; }   // (the picked one: climb)
  for (let i = 0; i < T.length; i++) if (on(tmuTile(i))) { m.foc = i; go(i); return; }
};
drawTowerMenu = (game, m, now) => {
  const pr = game.profile, { S, T } = tmuItems(pr), A = abOf(pr), n = S.length, pk = clamp(m.pick || 0, 0, n - 1), top = towerTop(pr);
  ctx.save(); zOpen(); goldTitle('ABYSS TOWER', 46 + textW('ABYSS TOWER', 19) / 2, 34, 19, now);
  { const s = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`, j = fmtN(A.jw), jx = 562 - textW(j, 9), sx = jx - 24 - textW(s, 8);   // (the purse, right against the ✕)
    iconCentered('items', goldIcon('shard'), sx - 9, 34, 13); text(s, sx, 34.5, '#ffe9a8', 8, 'left'); iconCentered('items', goldIcon('jewel'), jx - 9, 34, 13); text(j, jx, 34.5, '#ffe9a8', 9, 'left'); }
  text('✕', TMU.close.x + 10, TMU.close.y + 7.5, '#ffe9a8', 12);
  const B = TMU.box, im = img(TMU.pic); if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, B.x + 7, B.y + 10, 106, 240); }
  { const s = top > 0 ? `Best: Floor ${fmtN(top)}` : 'Your climb'; text(s, B.x + B.w / 2, B.y + 259, '#ffd23f', fitSize(s, B.w - 10, 8, 7)); }
  // the starts
  S.forEach((s, i) => { const b = tmuStart(i, n), on = i === pk, c = b.x + b.w / 2, pw = b.w - 8, f = `FLOOR ${fmtN(s.floor)}`;
    ctx.fillStyle = on ? '#4a3018' : hovered(b.x, b.y, b.w, b.h) ? '#2e1d11' : '#1a100a'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.save(); if (!on) ctx.globalAlpha *= 0.8; tmuLand(s.floor, b.x + 4, b.y + 4, pw, 118, Math.min(50, TMU.land.w - pw), 10); ctx.restore();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = on ? 1.6 : 0.9; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    text(f, c, b.y + 136, on ? '#ffe9a8' : '#f4ecd8', fitSize(f, b.w - 12, 12, 8)); text(s.head, c, b.y + 151, on ? '#ffd23f' : '#e8dcc0', 8.5); if (on) goldTitle('▶ CLIMB', c, b.y + 166, 10, now); else text(s.sub, c, b.y + 165.5, '#e0d4bc', 7.5); });
  T.forEach((t, i) => { const b = tmuTile(i); tmuBox(b, m.foc === i, false); ctx.save(); if (!t.on) ctx.globalAlpha *= 0.5; iconCentered('items', t.ic, b.x + 20, b.y + 19.5, 22); ctx.restore(); textIn(b.w - 40, t.name, b.x + 36, b.y + 13.5, t.on ? '#ffe9a8' : '#c8bca0', 9.5, 'left'); textIn(b.w - 46, t.sub, b.x + 36, b.y + 27, t.on ? t.k === 'won' ? '#b4ec8a' : '#e0d4bc' : '#c8bca0', 8, 'left'); });
  tmuKeys(m.foc == null ? 'Arrows choose · Enter climb · Esc close' : 'Arrows choose · Enter pick · Esc close'); ctx.restore();
};
// the way in on a computer: the tower's own little picture on its pill (a phone has it on a button: touch.js)
{ const base = drawTowerPill; drawTowerPill = (game, now) => {
  const P = TOWER.pill, w = game.world; base(game, now); if (!game.profile || !w || game.menu || w.rift || w.cave || P.x < 0) return; if (typeof unlockedHere === 'function' && !unlockedHere('tower')) return;
  const im = img(TMU.icon); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.globalAlpha *= P.x < SIDE_FADE.x ? sideFadeAlpha() : 1; ctx.imageSmoothingEnabled = RES < 2; ctx.drawImage(im, P.x + P.w + 1, P.y - 1, im.naturalWidth / 2, im.naturalHeight / 2); ctx.restore();
}; }

;
// ==== js/towerroad.js ====
'use strict';
// THE ROAD UP THE TOWER (2026-12-31, the user: "make the path longer with enemies spawing along the path not in 1 spawn pool, add randomness in tower
// sometimes a boss might have the silence wave debuff"; BUILD IT, both lists). The walk itself is longer in abysstrail.js (TRAIL_BIG.far).
//   PACKS    three or four foes stand along the road, one pack about every RD.every tiles of it, on every way of a fork. They wait where they are until
//            you come near, and are only made then. The glade at the end holds that many fewer (abysspath.js apStep, pt.met).
//   WARDENS  from floor 10 about one in three has a surprise, from floor 20 one in four the silence wave; one each, never two:
//            hush    at half health it draws breath and a wave runs out: hit, you can't use cards or the Layer for 6 s. A dash or a parry gets
//                    you through (orscream.js, the raid boss's own wave), a Quiet Bell from the merchant takes it for you (towermarket.js)
//            call    at 60% three helpers come     ward  at half a stone shield of 15% of its health     toxic  below 70% it leaves poison on the ground
// The host's game decides all of it; friends see the foes, the wave and the pools as they see any other.
const RD = { every: 17, most: 3, near: 340, clear: 9, n: [3, 4], share: 0.7,
  warden: { from: 10, odds: 0.35, hushFrom: 20, hush: 0.25, ms: 6000, warn: 1500, reach: 270, call: 3, ward: 0.15, pool: 6000 } };
// a pack foe that has not noticed anyone (it doesn't count for a fight: tower.js)
const rdWait = a => !!a.rd && a.rdUp !== 1;
// the way from one spot to another over open ground, as cells of the map; what is shut now stays shut
function rdRoute(w, fx, fy, tx, ty) {
  const M = w.map, W = M.w, H = M.h, S = Math.floor(fy) * W + Math.floor(fx), G = Math.floor(ty) * W + Math.floor(tx), from = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H); let h = 0, t = 0; from[S] = S; q[t++] = S;
  const shut = apShuts(w), no = new Set(); for (const b of shut) for (let x = b.x0; x <= b.x1; x++) no.add(b.y * W + x);
  while (h < t && from[G] < 0) { const c = q[h++]; for (const d of [1, -1, W, -W]) { const n = c + d; if (n < 0 || n >= W * H || from[n] >= 0 || M.solid[n] || !M.kind[n] || no.has(n)) continue; from[n] = c; q[t++] = n; } }
  if (from[G] < 0) return []; const out = []; for (let c = G; c !== S; c = from[c]) out.push(c); return out.reverse();
}
// AUTO's walk along it: a point a few steps ahead on the whole route, worked out again now and then (invPathDir alone looks only 24 tiles past the
// straight line, and the longer road bends further than that)
function rdWalk(w, p, G, R) {
  const now = performance.now(), W = w.map.w, gx = Math.floor(G.x / T), gy = Math.floor(G.y / T); let Q = R.road;
  if (!Q || Q.w !== w || Q.gx !== gx || Q.gy !== gy || now - Q.at > 1500) Q = R.road = { w, gx, gy, at: now, L: rdRoute(w, p.x / T, p.y / T, G.x / T, G.y / T) };
  let k = -1, bd = 1e9; Q.L.forEach((c, i) => { const d = Math.hypot(c % W + 0.5 - p.x / T, Math.floor(c / W) + 0.5 - p.y / T); if (d <= bd) { bd = d; k = i; } });
  const i = k + 5; if (k < 0 || i >= Q.L.length) return invPathDir(w, p, G, R.D); const c = Q.L[i]; return invPathDir(w, p, { x: (c % W + 0.5) * T, y: (Math.floor(c / W) + 0.5) * T }, R.D);
}
// where packs stand on a way: on the worn road, clear of you, of the stops and of the glades
function rdPlace(w, path, way, had) {
  const M = w.map, W = M.w, p = w.player, pt = w.rift.pt, A = [...TRAIL.glades, ...(TRAIL.forks[pt.leg] || [])], out = [];
  const ok = path.map(c => [c % W, Math.floor(c / W)]).filter(([x, y]) => Math.hypot(x - p.x / T, y - p.y / T) > RD.clear && !A.some(o => ((x - o.x) / (o.rx + 1)) ** 2 + ((y - o.y) / (o.ry + 2)) ** 2 < 1) && ![5, 6].includes(M.kind[y * W + x]));
  if (ok.length < 3) return out; const n = clamp(Math.round(ok.length / RD.every), 1, RD.most);
  for (let i = 0; i < n; i++) {
    let [x, y] = ok[Math.floor((i + 0.5) / n * ok.length)], best = 1e9, at = [x, y];
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { if (M.kind[(y + b) * W + x + a] !== 2) continue; const side = [1, -1, W, -W].filter(d => M.kind[(y + b) * W + x + a + d] === 2).length, s = Math.hypot(a, b) + (4 - side) * 2; if (s < best) { best = s; at = [x + a, y + b]; } }
    if (![...had, ...out].some(q => Math.hypot(q.x - at[0], q.y - at[1]) < 11)) out.push({ x: at[0] + 0.5, y: at[1] + 0.5, way });
  }
  return out;
}
// one tower foe of this floor, in no fight's plan
function rdFoe(w, x, y) {
  const Rf = w.rift, f = Rf.floor, P = w.tplan || towerPlan(GAME, w), m = makeMonster(pick(P.cast), towerRank(f), x, y); m.maxHp = m.hp = Math.round(m.maxHp * (1 + f * TOWER.hpStep)); m.atk *= 1 + f * TOWER.atkStep; m.home = { x, y }; m.dir = randi(0, 3);
  const lure = typeof tmLure === 'function' && tmLure(w); if (lure || towerGolden(w)) towerGild(w, m); w.actors.push(m); return m;
}
function rdPack(w, q) {
  const n = Math.round(randi(...RD.n) * (1 + 0.5 * netDunHere(GAME).length)), pt = w.rift.pt; let made = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) { const a = i / n * 6.283 + Math.random(), d = 12 + Math.random() * (16 + k * 2), x = q.x * T + Math.cos(a) * d, y = q.y * T + Math.sin(a) * d * 0.8; if (w.blocked(x, y) || !mapReach(w.map, x, y)) continue; const m = rdFoe(w, x, y); m.rd = 1; m.rdWay = q.way; m.rdUp = 0; made++; break; }
  pt.met = (pt.met || 0) + made;
}
const rdGone = (w, why) => { w.actors = w.actors.filter(a => !(a.rd && !a.dead && why(a))); };
function rdTick(game, w) {
  const Rf = w.rift, pt = Rf && Rf.pt, tr = Rf && Rf.tr; if (!pt || !tr || pt.n == null || w.abLook !== 'p') return; const p = w.player, H = apHeroes(w), G = TRAIL.glades[pt.leg], L = pt.row[0], at = [p.x / T, p.y / T];
  if (w.rdPt !== pt) { w.rdPt = pt; w.rdL = []; w.rdA = w.rdB = false; w.rdPick = null; rdGone(w, a => rdWait(a)); }
  if (!w.rdA && !pt.over && !pt.fight && (pt.leg !== 2 || tr.mended)) {   // (past the bridge, once it stands)
    w.rdA = true; if (L && pt.at === 0) L.forEach((o, i) => { const q = apStop(pt.leg, i); w.rdL.push(...rdPlace(w, rdRoute(w, ...at, q.x, q.y), i, w.rdL)); }); else if (!L) w.rdL.push(...rdPlace(w, rdRoute(w, ...at, G.x, G.y), -1, w.rdL));
  }
  if (L && !w.rdB && pt.at > 0 && !pt.fight && !pt.over) { w.rdB = true; w.rdL = rdPlace(w, rdRoute(w, ...at, G.x, G.y), -1, []); }
  // the way is chosen: nobody waits on the others, and who followed you from there gives up
  if (L && pt.pick[0] != null && w.rdPick !== pt.pick[0]) { w.rdPick = pt.pick[0]; w.rdL = w.rdL.filter(q => q.way < 0); rdGone(w, a => a.rdWay !== w.rdPick || Math.hypot(a.x - p.x, a.y - p.y) > 220); } if (pt.pick[0] == null) w.rdPick = null;
  if (w.rdL.length) w.rdL = w.rdL.filter(q => { if (!H.some(h => Math.hypot(h.x - q.x * T, h.y - q.y * T) < RD.near)) return true; rdPack(w, q); return false; });
  if (pt.fight === 'hall' && !w.rdHall) { w.rdHall = true; w.rdL = []; rdGone(w, a => rdWait(a) || !H.some(h => Math.hypot(a.x - h.x, a.y - h.y) < 260)); } if (!pt.fight) w.rdHall = false;
  if (pt.fight === 'yard') rdGone(w, a => !H.some(h => Math.hypot(a.x - h.x, a.y - h.y) < 420));
  for (const a of w.actors) if (a.rd && !a.dead) a.rdUp = (a.chasing || a.hp < a.maxHp) && H.some(h => Math.hypot(h.x - a.x, h.y - a.y) < 420) ? 1 : 0;
}

// ---- THE WARDENS' SURPRISES
const RD_SAY = { hush: ['It can silence you: dash through its scream', '#5ae8d8'], call: ['It has friends nearby', '#ffb08a'], ward: ['Its skin is turning to stone', '#b8c8ff'], toxic: ['Mind the ground: it drips poison', '#9ae04a'] };
function rdWarden(f) { const W = RD.warden; if (f >= W.hushFrom && Math.random() < W.hush) return 'hush'; return f >= W.from && Math.random() < W.odds ? pick(['call', 'ward', 'toxic']) : ''; }
{ const base = towerSpawn; towerSpawn = w => {
  const n = w.actors.length, r = base(w), m = r && w.actors[n]; if (!m || !m.boss || m.other || !w.rift) return r; if (w.rift.wtF === w.rift.floor) return r; w.rift.wtF = w.rift.floor; m.wt = w.wtNext || rdWarden(w.rift.floor); w.wtNext = null;
  if (m.wt) w.timers.push({ t: 1500, fn: () => { if (!m.dead) GAME.toast(`${m.label}: ${RD_SAY[m.wt][0].toLowerCase()}`, RD_SAY[m.wt][1]); } }); return r;
}; }
function rdScream(w, b) {
  const W = RD.warden, R = W.reach, S = { orscream: true, tw: 1, id: Math.round(performance.now()), x: Math.round(b.x), y: Math.round(b.y), t: 0, warn: W.warn, dur: W.warn + R / ORSC.speed * 1000 + 100, f: { x0: b.x - R, x1: b.x + R, y0: b.y - R, y1: b.y + R } };
  w.fx.push(S); b.scream = { S, t: 0, base: b.scale, done: new Set() }; b.vx = b.vy = 0; floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'SCREAM!', ORSC.col, 12); GAME.toast('The Warden draws breath · dash through its scream', ORSC.col);
}
function rdScreamTick(game, w, b, dt) {
  const X = b.scream, S = X.S; S.t = X.t += dt; if (S.t < S.warn) { b.scale = X.base * (1 + ORSC.rear * Math.sin(Math.min(1, S.t / S.warn * 1.25) * Math.PI / 2)); return; }
  if (!X.out) { X.out = true; b.scale = X.base; w.shake = Math.max(w.shake || 0, 2); } const r = (S.t - S.warn) / 1000 * ORSC.speed;
  for (const h of apHeroes(w)) { const G = h.netGid && game.net && game.net.guests && game.net.guests[h.netGid]; if (!X.done.has(h) && orscDist(S, h.x, h.y) <= r - (G && typeof nfBack === 'function' ? nfBack(G) / 1000 * ORSC.speed : 0)) { X.done.add(h); orscHit(w, h, RD.warden.ms); } }
  if (S.t >= S.dur) b.scream = null;
}
function rdWardens(game, w, dt) {
  for (const b of w.actors) {
    if (!b.wt || b.dead || b.dying) continue; const W = RD.warden, k = b.hp / Math.max(1, b.maxHp); if (b.scream) { rdScreamTick(game, w, b, dt); continue; }
    if (b.wt === 'hush' && !b.wtDone && k < 0.5 && b.state === 'free' && !b.windup && !b.dash) { b.wtDone = true; rdScream(w, b); }
    if (b.wt === 'call' && !b.wtDone && k < 0.6) { b.wtDone = true; floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'TO ME!', '#ffb08a', 11); for (let i = 0; i < W.call; i++) { const q = findOpen(w, b.x + (i - 1) * 34, b.y + 26), m = rdFoe(w, q.x, q.y); m.aggro = true; w.rings.push({ x: q.x, y: q.y, r: 16, t: 0, col: '#ffb08a' }); } }
    if (b.wt === 'ward' && !b.wtDone && k < 0.5) { b.wtDone = true; b.shield = Math.max(b.shield || 0, Math.round(b.maxHp * W.ward)); floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'STONE SKIN', '#b8c8ff', 11); w.rings.push({ x: b.x, y: b.y, r: 34, t: 0, col: '#b8c8ff' }); }
    if (b.wt === 'toxic' && k < 0.7 && (b.wtT = (b.wtT || 0) - dt) <= 0 && b.hazards) { b.wtT = W.pool; const p = w.player; for (const [x, y] of [[p.x, p.y], [b.x, b.y]]) hazard(b, { type: 'pool', x, y, r: 22, warn: 700, life: 6500, k: 0.1, poison: true, pal: ['#e8ffa0', '#8ad83a', 'rgba(30,70,10,0.6)'], col: '#9ae04a' }); }
  }
}
{ const base = updateTower; updateTower = (game, w, dt) => { if (w.rift && !w.rift.failed && !w.rift.ph) try { rdTick(game, w); rdWardens(game, w, dt); } catch (e) { if (!RD.warned) { RD.warned = true; RD.err = String(e && e.stack || e); console.warn('tower road', e); } } return base(game, w, dt); }; }

;
// ==== js/towermarket.js ====
'use strict';
// ODO'S PACK, AND THE GRAND MARKET (2026-12-31, the user: "the merchants in the tower need more things to sell give me ideas", then of the list "5,6,7,8,9"
// and "Both": those and the picks beside them). A third seller on every merchant floor (50, 100, 150 …), beside the goddess and the Goldsmith:
//   for shards   a blessing you choose · a Graveyard Key · Odo's Map · a Quiet Bell · a Golden Lure · a Mystery Box · a Dog Treat
//   for Jewels   a Stat Tonic (three for every market you have reached) · Level Card Food
//   on every 100th floor, the GRAND MARKET: a Heart Petal (one for every Grand Market reached) · Goldspark Polish · Odo's hat and coat
// Too few loose shards for a price: a Jewel is broken for the rest, and what is over stays yours (tmPay).
// Kept in pr.abyss: hold { key, bell, lure, map (floors left) }, tn (tonics bought), hp (petals bought). A polished gold piece: g.gp (0 to 5).
// What the key, the map and the lure do belongs to whoever leads the climb; a friend's own wait for their own climb. The bell guards its owner anywhere.
const TMK = { grand: 100, near: 50, at: { x: 446, y: 326 }, col: '#ffcf80', tonics: 3, food: 1000, map: 10, polish: 5, polishZ: 0.02, polishK: 0.03,
  box: [[0.44, 'shards'], [0.18, 'coins'], [0.2, 'seeds'], [0.15, 'thing'], [0.03, 'jewel']], seeds: ['seed_tomato', 'seed_pumpkin', 'seed_berry', 'seed_nectarine'] };
AB.npc.odo = { x: TMK.at.x, y: TMK.at.y, name: 'Odo', col: TMK.col };
const TMG = {   // [name, words, shards or Jewels, price, icon]
  bless:  { n: 'A Blessing You Choose', d: 'Any of the twelve, for 10 floors only', sh: 500, ic: ITEM2_BASE + 991 },
  key:    { n: 'Graveyard Key', d: 'Your next fork past your best has a graveyard for sure', sh: 800, ic: ITEM2_BASE + 1042, one: 'key' },
  map:    { n: 'Odo’s Map', d: 'Shows the wrong ways for 10 floors', sh: 400, ic: ITEM2_BASE + 1041, one: 'map' },
  bell:   { n: 'Quiet Bell', d: 'Takes the next silence wave for you', sh: 300, ic: ITEM2_BASE + 1086, one: 'bell' },
  lure:   { n: 'Golden Lure', d: 'The next foe on your road is a golden one', sh: 600, ic: ITEM2_BASE + 961, one: 'lure' },
  box:    { n: 'Mystery Box', d: 'Shards, coins, seeds, a thing of mine, or a Jewel', sh: 500, ic: ITEM2_BASE + 1053 },
  treat:  { n: 'Dog Treat', d: 'A level’s worth of EXP for each partner beside you', sh: 300, ic: ITEM2_BASE + 1035 },
  tonic:  { n: 'Stat Tonic', d: 'PERMANENT: +1 to a stat you choose', jw: 1, ic: ITEM2_BASE + 933 },
  food:   { n: 'Level Card Food', d: '1,000 kills for a level card you choose', jw: 1, ic: ITEM2_BASE + 1058 },
  petal:  { n: 'Heart Petal', d: 'PERMANENT: +1 node of the Goddess’s Heart, on a line you choose', jw: 2, ic: ITEM2_BASE + 1069, grand: true },
  polish: { n: 'Goldspark Polish', d: 'A gold piece a little stronger for good, five times at most', jw: 1, ic: ITEM2_BASE + 1083, grand: true },
  odo:    { n: 'Odo’s Hat and Coat', d: 'Only for looks: a hat, and his coat’s colour at the Stylist', jw: 3, ic: ITEM2_BASE + 317, grand: true },
};
const TM_ORDER = ['tonic', 'food', 'bless', 'key', 'map', 'bell', 'lure', 'box', 'treat'], TM_GRAND = ['petal', 'polish', 'odo'];
const tmHold = pr => { const A = abOf(pr); return A.hold || (A.hold = {}); };
const tmFar = (pr, w) => Math.max(abOf(pr).merch || 0, (w && w.rift && w.rift.m && w.rift.floor) || 0);   // (the furthest merchant floor you stood on)
const tmIsGrand = w => { const Rf = w && w.rift; return !!(Rf && Rf.m && (Rf.floor % TMK.grand === 0 || (Rf.visit && Rf.floor >= TMK.grand))); };   // (from the tower's page every market you reached is open)
const tmLeft = { tonic: (pr, w) => TMK.tonics * Math.floor(tmFar(pr, w) / AB.every) - (abOf(pr).tn || 0), petal: (pr, w) => Math.floor(tmFar(pr, w) / TMK.grand) - (abOf(pr).hp || 0) };
const tmPets = pr => petsOf(pr).filter(k => { const P = petOf(pr, k); return P && !P.dead && P.lv < PET_TOP; });
const tmLvCards = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].filter(c => c && c.hl && (c.hl.lv || 1) < HSOUL.max);
const tmGold = pr => [...(pr.gear || []), ...((pr.storage || {}).gear || [])].filter(g => g && g.gs);
const tmGuest = () => !!(GAME.net && GAME.net.role === 'guest');
// why a thing can't be bought just now ('' : it can)
function tmNo(pr, w, k) {
  if (TMG[k].one && tmHold(pr)[TMG[k].one] > 0) return k === 'map' ? `${tmHold(pr).map} floors left` : 'You carry one';
  if (k === 'bless' && tmGuest()) return 'The leader picks';
  if (k === 'tonic' && tmLeft.tonic(pr, w) <= 0) return 'Sold out';
  if (k === 'petal') { if (!heartCard(pr)) return 'Needs her Heart'; if (tmLeft.petal(pr, w) <= 0) return 'Sold out'; }
  if (k === 'treat' && !tmPets(pr).length) return petsOf(pr).length ? 'Full grown' : 'No partner';
  if (k === 'food' && !tmLvCards(pr).length) return 'No level card';
  if (k === 'polish') { const L = tmGold(pr); if (!L.length) return 'No gold piece'; if (!L.some(g => (g.gp || 0) < TMK.polish)) return 'All polished'; }
  if (k === 'odo' && hatgHas(pr, 'hat:odo')) return 'YOURS';
  return '';
}
function tmRows(pr, w) {
  const A = abOf(pr); return [...(tmIsGrand(w) ? TM_GRAND : []), ...TM_ORDER].map(k => { const G = TMG[k], no = tmNo(pr, w, k), can = tmCan(A, G), n = tmLeft[k] && !no ? tmLeft[k](pr, w) : 0;
    return { k, icon: G.ic, name: n ? `${G.n} · ${n} left` : G.n, sub: G.d, no, cost: G, right: no || String(G.jw || G.sh), rightCol: no ? '#c9c1a8' : can ? '#ffffff' : '#ff9a8a', col: G.grand ? '#ffd23f' : '#ffe9c0', dim: !!no }; });
}
const tmCan = (A, G) => (G.jw ? A.jw >= G.jw : A.sh + A.jw * AB.jewel >= G.sh);
function tmPay(pr, G) {
  const A = abOf(pr); if (!tmCan(A, G)) return false; if (G.jw) { A.jw -= G.jw; return true; }
  if (A.sh < G.sh) { A.jw--; A.sh += AB.jewel; } A.sh -= G.sh; return true;
}
const tmPrice = G => (G.jw ? `${G.jw} Abyssal Jewel${G.jw > 1 ? 's' : ''}` : `${G.sh} shards`);
function tmAsk(game, k, name, line, then) {
  const pr = game.profile, A = abOf(pr), G = TMG[k]; if (!tmCan(A, G)) { game.toast(`${G.n} costs ${tmPrice(G)} · you have ${G.jw ? A.jw : fmtN(A.sh)}`, '#d8b8ff'); return; }
  zAsk({ title: G.grand ? 'THE GRAND MARKET' : 'ODO’S PACK', name, nameCol: '#ffd23f', lines: [line, `Pay ${tmPrice(G)}?${!G.jw && A.sh < G.sh ? ' It breaks a Jewel.' : ''} You have ${G.jw ? A.jw : fmtN(A.sh)}.`], yes: 'BUY', no: 'NOT NOW', col: '#ffd23f', onYes: () => {
    if (tmNo(pr, game.world, k) || !tmPay(pr, G)) return; then(); abChime(); if (game.net) game.net.profDirty = true; if (game.refreshPlayer) game.refreshPlayer(); game.save(); } });
}
// the things with a choice to make: { title, rows: [{ name, sub, right, icon | draw, go }] }
function tmPick(game, k) {
  const pr = game.profile, w = game.world, K = ATTR_K;
  if (k === 'bless') return { title: 'WHICH BLESSING?', rows: Object.keys(BLESS).map(b => ({ name: BLESS[b].n, sub: BLESS[b].d, col: BLESS[b].col, right: abHas(w, b) ? 'You have it' : '', draw: (x, y) => puSocket(x, y, 9, BLESS[b].ic, BLESS[b].col, true, false), go: () => tmAsk(game, k, BLESS[b].n, `${BLESS[b].d}, for ${AB.floors} floors only`, () => { const sh = w.rift.sh; abBless(game, w, b); w.rift.sh = sh; }) })) };
  if (k === 'tonic') { const full = { foc: attrAll(pr, 'foc') * K.foc >= FOCUS_CAP, dex: attrAll(pr, 'dex') * K.dex >= CRIT_CAP };
    return { title: 'WHICH STAT?', rows: ATTRS.map(A => ({ name: A.full, sub: A.desc + ' per point', col: A.col, right: full[A.id] ? 'FULL' : `+${attrGift(pr, A.id)} won`, no: full[A.id], draw: (x, y) => tmGem(x, y, A), go: () => tmAsk(game, k, `${A.full} +1`, 'PERMANENT: no reset or Regression takes it', () => { const Z = pr.zg || (pr.zg = {}); Z[A.id] = (Z[A.id] || 0) + 1; const Q = abOf(pr); Q.tn = (Q.tn || 0) + 1; game.toast(`PERMANENT: +1 ${A.full}, yours forever`, '#b4ec8a'); }) })) }; }
  if (k === 'petal') return { title: 'WHICH LINE OF HER HEART?', rows: HEART.branches.map((B, i) => ({ name: B.name, sub: `+${B.per}${B.unit} for each node`, col: HEART.col, right: `+${heartGift(pr, i)} won`, draw: (x, y) => puSocket(x, y, 9, '♥', HEART.col, true, false), go: () => tmAsk(game, k, `${B.name} +1 node`, 'PERMANENT: it stays lit whatever happens', () => { const Z = pr.zg || (pr.zg = {}); Z.h = Z.h || HEART.branches.map(() => 0); Z.h[i] = (Z.h[i] || 0) + 1; const Q = abOf(pr); Q.hp = (Q.hp || 0) + 1; game.toast(`PERMANENT: the Goddess’s Heart +1 node on ${B.name}`, HEART.col); }) })) };
  if (k === 'food') return { title: 'WHICH LEVEL CARD?', rows: tmLvCards(pr).map(c => ({ card: c, name: cardName(c), sub: `LV ${c.hl.lv || 1} · ${fmtN(c.hl.k || 0)} / ${fmtN(HSOUL.need(c.hl.lv || 1))} kills`, right: '', col: '#ffe9c0', go: () => tmAsk(game, k, cardName(c), `${fmtN(TMK.food)} kills at once`, () => tmFeed(game, c, TMK.food)) })) };
  if (k === 'polish') return { title: 'WHICH GOLD PIECE?', rows: tmGold(pr).map(g => ({ icon: g.icon, name: g.name, sub: `Stats and Z DAMAGE a little higher · polished ${g.gp || 0} of ${TMK.polish}`, right: (g.gp || 0) >= TMK.polish ? 'DONE' : '', no: (g.gp || 0) >= TMK.polish, col: '#ffe08a', go: () => tmAsk(game, k, g.name, `Its stats +${TMK.polishK * 100}%, Z DAMAGE +${TMK.polishZ * 100}%`, () => { tmShine(g, 1); game.toast(`${g.name} shines a little brighter (${g.gp} of ${TMK.polish})`, '#ffd23f'); }) })) };
  return null;
}
function tmGem(x, y, A) { ctx.fillStyle = A.col; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 0.8; ctx.stroke(); text(A.name, x, y + 0.4, '#ffffff', 6.5); }
function tmFeed(game, c, n) {
  const H = c.hl, l0 = H.lv = H.lv || 1; H.k = (H.k || 0) + n; let up = false; while (H.k >= HSOUL.need(H.lv) && H.lv < HSOUL.max) { H.k -= HSOUL.need(H.lv); H.lv++; up = true; } if (up) { c.tier = hsoulTier(H.lv); const t = game.toast; game.toast = () => {}; try { hsoulLevelUp(game, game.world, c); } finally { game.toast = t; } }
  game.toast(up ? `${cardName(c)}: LV ${l0} → LV ${H.lv}` : `${cardName(c)}: ${fmtN(H.k)} / ${fmtN(HSOUL.need(H.lv))} kills`, '#c9a8ff');
}
// POLISH: g.gp steps, kept when the Goldsmith renews the piece for a new season
function tmShine(g, n) { const a = g.gp || 0, b = Math.min(TMK.polish, a + n), k = (1 + b * TMK.polishK) / (1 + a * TMK.polishK); for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k); g.gp = b; }
{ const base = gsRenew; gsRenew = (game, g) => { const n = g.gp || 0; g.gp = 0; const r = base(game, g); if (n) { tmShine(g, n); if (game.refreshPlayer) game.refreshPlayer(); } return r; }; }
{ const base = skMods; skMods = (world, h) => { const S = base(world, h), pr = h.skp || (window.GAME && GAME.world && h === GAME.world.player ? GAME.profile : null); if (pr && pr.eq) { let n = 0; for (const s of GEAR_SLOTS) { const g = (pr.gear || []).find(x => x.uid === pr.eq[s]); if (g && g.gp && !(typeof gearBroken === 'function' && gearBroken(g))) n += g.gp; } S.dmg += n * TMK.polishZ; } return S; }; }
{ const base = gearLines; gearLines = g => (g && g.gp ? [`Polished ${g.gp} of ${TMK.polish}: Z DAMAGE +${Math.round(g.gp * TMK.polishZ * 100)}%`, ...base(g)] : base(g)); }

// ---- buying at once
function tmBox(game) {
  const pr = game.profile; let r = Math.random(), k = 'shards'; for (const [p, q] of TMK.box) { k = q; if ((r -= p) < 0) break; } let say = '';
  if (k === 'shards') { const n = randi(35, 90) * 10; abGain(game, n); say = `${n} shards`; } else if (k === 'coins') { const n = randi(3, 6); pr.coins = (pr.coins || 0) + n; say = `${n} summon coins`; }
  else if (k === 'seeds') { const s = pick(TMK.seeds), n = randi(6, 12); addItem(pr, s, n); say = `${n} ${ITEMS[s].name}`; } else if (k === 'jewel') { abOf(pr).jw++; say = 'an ABYSSAL JEWEL!'; }
  else { const H = tmHold(pr), t = pick(['bell', 'map', 'lure', 'key'].filter(q => !(H[q] > 0))) || 'bell'; H[t] = t === 'map' ? TMK.map : 1; say = TMG[t].n; }
  game.toast(`The box holds: ${say}`, k === 'jewel' ? '#ffd23f' : '#ffe9a8'); logAdd(game, `Mystery Box: ${say}`, '#ffe9a8');
}
function tmBuy(game, r) {
  const pr = game.profile, k = r.k, G = TMG[k]; if (r.no) { game.toast(`${G.n}: ${r.no}`, '#c9c1a8'); return; }
  if (['bless', 'tonic', 'petal', 'food', 'polish'].includes(k)) { if (!tmCan(abOf(pr), G)) { tmAsk(game, k); return; } game.openMenu({ type: 'abpick', k, cur: 0, scroll: 0 }); return; }
  tmAsk(game, k, G.n, G.d, () => {
    if (G.one) { tmHold(pr)[G.one] = k === 'map' ? TMK.map : 1; if (k === 'map' && !tmGuest()) game.world.rift.map = 1; game.toast(`${G.n}: ${G.d.toLowerCase().replace('odo', 'Odo')}`, TMK.col); }
    else if (k === 'box') tmBox(game);
    else if (k === 'treat') { for (const q of tmPets(pr)) { const P = petOf(pr, q), d = petActor(game.world, q); if (d) petLearn(game, game.world, q, P, d, petXpNeed(P.lv)); else P.xp += petXpNeed(P.lv); } game.toast('Gone in one bite', '#ffd27a'); }
    else if (k === 'odo') { hatgGrant(pr, 'hat:odo'); if (pr.look) pr.look.hat = 'odo'; tmCoat(pr); game.toast('You wear Odo’s hat. His coat’s colour is at the Stylist now', TMK.col); }
  });
}
MAIN_MENU_UPDATE.abgoods = (game, m) => { const w = game.world; if (!abIn(w)) { game.closeMenu(); return; } const rows = tmRows(game.profile, w), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (nav.ok && rows[m.cur]) tmBuy(game, rows[m.cur]); };
MAIN_MENU_UPDATE.abpick = (game, m) => { const w = game.world, P = abIn(w) && !tmNo(game.profile, w, m.k) && tmPick(game, m.k); if (!P) { game.openMenu({ type: 'abgoods', cur: 0, scroll: 0 }); return; } const nav = panelNav(m, P.rows.length, 0), r = P.rows[m.cur]; if (nav.back) { const L = tmRows(game.profile, w), i = L.findIndex(q => q.k === m.k); game.openMenu({ type: 'abgoods', cur: Math.max(0, i), scroll: 0 }); return; } if (nav.ok && r && !r.no) r.go(); };
function tmPurse(pr) {   // (as the goddess and the Goldsmith show it: abyss.js)
  abPurse(abOf(pr));
}
MAIN_MENU_DRAW.abgoods = (game, m, now) => {
  const pr = game.profile, w = game.world, rows = tmRows(pr, w), L = tmHeldSay(pr);
  for (const R of rows) if (!R.no) R.coin = goldIcon(R.cost.jw ? 'jewel' : 'shard');
  panelMenu(m, { title: tmIsGrand(w) ? 'THE GRAND MARKET' : 'ODO’S PACK', rows, empty: '', info: L ? `You carry: ${L}` : 'Blessings last 10 floors only. What says PERMANENT is yours forever.', keys: '↑↓ choose · Enter buy · Esc close' }, now); tmPurse(pr);
};
MAIN_MENU_DRAW.abpick = (game, m, now) => { const P = tmPick(game, m.k); if (!P) return; panelMenu(m, { title: P.title, rows: P.rows, empty: '', info: `${TMG[m.k].n} · ${tmPrice(TMG[m.k])}`, keys: '↑↓ choose · Enter pick · Esc back' }, now); tmPurse(game.profile); };
const tmHeldSay = pr => { const H = tmHold(pr); return [H.key > 0 && 'a Graveyard Key', H.map > 0 && `Odo’s Map (${H.map} floors)`, H.bell > 0 && 'a Quiet Bell', H.lure > 0 && 'a Golden Lure'].filter(Boolean).join(' · '); };

// ---- WHAT THEY DO
// the bell: before a silence lands (orscream.js orscHit), in the tower
function tmBell(w, a) {
  if (!abIn(w) || !a) return false; const ring = () => { floatText(w, a.x, a.y - 44, 'QUIET BELL', '#ffe9a8', 10); w.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#ffe9a8' }); abChime(); return true; };
  if (a === w.player) { const H = tmHold(GAME.profile); if (!(H.bell > 0)) return false; H.bell = 0; GAME.save(); return ring(); }
  const G = a.netGid && GAME.net && GAME.net.guests && GAME.net.guests[a.netGid], H = G && G.prof && G.prof.abyss && G.prof.abyss.hold; if (!H || !(H.bell > 0)) return false; H.bell = 0; G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'tmbell' } }); return ring();
}
{ const base = netDungeonPaid; netDungeonPaid = (game, v) => { if (v && v.kind === 'tmbell') { tmHold(game.profile).bell = 0; game.net.profDirty = true; game.save(); return; } return base(game, v); }; }
// the lure: the next foe made on the road (towerroad.js rdFoe)
function tmLure(w) { const H = tmHold(GAME.profile); if (!(H.lure > 0) || w.actors.some(a => a.golden && !a.dead)) return false; H.lure = 0; GAME.save(); return true; }
// the key: a graveyard at the next fork that still gives stats
{ const base = apFork; apFork = (f, n, wrong) => {
  const out = base(f, n, wrong), pr = window.GAME && GAME.profile, H = pr && tmHold(pr); if (!H || !(H.key > 0) || f < AP.zombFrom || !zgNew(pr, f) || out.some(o => o.k === 'zomb')) return out;
  const L = out.map((o, i) => i).filter(i => out[i].k !== 'wrong'); out[pick(L)] = { k: 'zomb' }; H.key = 0; return out;
}; }
// the map: its floors are counted as they are cleared
{ const base = towerFloor; towerFloor = (game, w) => { w.rift.map = tmHold(game.profile).map > 0 ? 1 : 0; return base(game, w); }; }
{ const base = towerCleared; towerCleared = (game, w) => { const pr = game.profile; towerWeak(pr); const r = base(game, w), H = tmHold(pr); if (w.rift.floor >= towerTop(pr)) towerOf(pr).rg = (pr.regress && pr.regress.n) || 0; if (H.map > 0) { H.map--; if (!H.map) game.toast('Odo’s Map has run out', '#c9c1a8'); } return r; }; }

// ---- ODO ON THE MERCHANT FLOOR
{ const base = abNearBy; abNearBy = w => { const Rf = w && w.rift, p = w && w.player; if (Rf && Rf.tower && Rf.m && p && !p.dead && Math.hypot(TMK.at.x - p.x, (TMK.at.y - p.y) * 1.2) < TMK.near) return 'odo'; return base(w); }; }
{ const base = abItems; abItems = (w, now, items) => {
  const r = base(w, now, items), Rf = w.rift; if (!Rf.m) return r; const { x, y } = TMK.at, touch = typeof TOUCH !== 'undefined' && TOUCH.on, big = tmIsGrand(w);
  items.push({ y, draw: () => { const N = D.npcs[AP_ODO]; if (!N) return; swShade(x + 20, y - 3, 9, 3.4); swObj('003', 0, x + 20, y - 2, 1.1, 1); swShade(x, y, 10, 4); const L = N.anims.idle[2] || N.anims.idle[0]; drawBankFrameF(N, L[Math.floor(now / 300) % L.length], x, y, { pal: 0 }); worldTagLate(w, [['Odo', TMK.col, 8], ...(abNearBy(w) === 'odo' ? [[`${touch ? 'TALK' : 'Enter'}: ${big ? 'the Grand Market' : 'his pack'}`, '#ffffff', 7.5]] : [])], x, y - 44); } }); return r;
}; }
{ const base = abMerchant; abMerchant = (game, w, visit) => {
  const pr = game.profile, r = base(game, w, visit), Rf = w.rift; Rf.visit = visit ? 1 : 0;
  // (a visit's way on is your checkpoint, never a lower floor: no going back)
  const d = Rf.doors.find(q => q.to === 'floor'); if (visit && d) d.f = towerCheckpoint(pr); if (tmIsGrand(w)) game.toast('THE GRAND MARKET · Odo has his best things out', '#ffd23f'); return r;
}; }
{ const base = abThrough; abThrough = (game, w, d) => { if (d.f) w.rift.floor = d.f - 1; return base(game, w, d); }; }
{ const base = abDoorTag; abDoorTag = d => {
  if (d.to === 'merch') return GAME.world.rift.floor % TMK.grand === 0 ? [['THE GRAND MARKET', '#ffd23f', 8.5], ['rest and shop', '#ffe9c0', 7]] : base(d);
  return d.f ? [['CLIMB ON', '#ffffff', 8.5], [`floor ${fmtN(d.f)}`, '#e0d0ff', 7]] : base(d);
}; }
{ const base = drawTowerOverlay; drawTowerOverlay = (w, now) => { const t0 = text, big = tmIsGrand(w); if (!big) return base(w, now); text = (s, ...a) => t0(s === 'MERCHANT FLOOR' ? 'GRAND MARKET' : s, ...a); try { return base(w, now); } finally { text = t0; } }; }

// ---- ODO'S HAT AND COAT (looks only): the hat with the others (hatgifts.js), the coat a colour at the Stylist for whoever bought it
HATG.hats.odo = { name: 'Odo’s Hat', from: 'the Grand Market', sink: 4, pal: { k: '#24140a', B: '#8a5a30', b: '#a87848', d: '#6a4020', P: '#7a4a9a', p: '#5a3078' },
  px: ['....kkkkkk.....', '...kbbBBBBk....', '..kbBBBBBBdk...', '..kBBBBBBBdk...', '..kPPPPPPPpk...', 'kkkPPPPPPPpkkk.', 'kbbBBBBBBBBBddk', '.kkdddddddddkk.', '...kkkkkkkkk...'] };
if (!HATG_IDS.includes('odo')) HATG_IDS.push('odo');
STYLE_COLORS.odo = { name: 'Odo’s Coat', swatch: '#8a6a9a', h: 285, s: 0.32, l: 0.95, hidden: true };
function tmCoat(pr) { const own = !!pr && hatgHas(pr, 'hat:odo'), i = STYLE_IDS.indexOf('odo'); if (own && i < 0) STYLE_IDS.push('odo'); else if (!own && i >= 0) STYLE_IDS.splice(i, 1); }
{ const base = collectionTick; collectionTick = game => { if (game.profile) { tmCoat(game.profile); towerWeak(game.profile); } return base(game); }; }

// ---- PERMANENT, FOR EVERYONE TO SEE (the user: "we need a way to let people know All stats gained from tower is permanent"): all of it in one list
const tmWon = pr => { const Z = (pr && pr.zg) || {}, L = ATTRS.filter(A => Z[A.id] > 0).map(A => ({ name: A.full, n: Z[A.id], col: A.col, A })); (Z.h || []).forEach((n, i) => { if (n > 0) L.push({ name: `Heart: ${HEART.branches[i].name}`, n, col: HEART.col }); }); return L; };
const tmWonLine = pr => { const L = tmWon(pr), h = L.filter(q => !q.A).reduce((n, q) => n + q.n, 0); return [...L.filter(q => q.A).map(q => `+${fmtN(q.n)} ${q.A.name}`), ...(h ? [`+${fmtN(h)} Heart`] : [])].join(' · '); };
MAIN_MENU_UPDATE.abwon = (game, m) => { const L = tmWon(game.profile), nav = panelNav(m, L.length, 0); if (nav.back || (nav.ok && !L.length)) game.openMenu(towerMenu()); };
MAIN_MENU_DRAW.abwon = (game, m, now) => { const L = tmWon(game.profile); panelMenu(m, { title: 'YOURS FOREVER', rows: L.map(q => ({ name: q.name, sub: 'PERMANENT · no reset, season or Regression takes it', right: `+${fmtN(q.n)}`, col: '#ffe9c0', rightCol: '#8fffb0', draw: (x, y) => (q.A ? tmGem(x, y, q.A) : puSocket(x, y, 9, '♥', HEART.col, true, false)) })), empty: 'Win the graveyard’s three waves in the tower: its stats are PERMANENT', info: 'Each floor gives its stats once. Climb higher for more.', keys: '↑↓ look · Esc back' }, now); };

;
// ==== js/rankjoin.js ====
'use strict';
// ONE QUESTION FOR THE RANKINGS (2026-12-30, the user: "possible to do it without pressing share, just updates"; "build it ask once and it
// should be on by default"). A hero is on the online rankings or not, one answer for every board (journey, power, collection, hunters, the
// ranked seasons and the Abyss seasons):
//   pr.rankOn    true: every record goes up by itself (rank.js rankAutoNeed, abyssseason.js abSeasonUp, invasion.js invBoardPost)
//                false: nothing is sent, and the hero's rows were taken off   ·   not there: not asked yet, nothing is sent
//   ASKED ONCE   in the world at a quiet moment, once the hero has a record to show. YES is already chosen; the box only closes on an answer.
//                The answer is kept for this device too (SET.rankAns), so the next new hero takes it over without being asked.
//   BEFORE THIS  a hero who had pressed SHARE anywhere is on, unasked, and every record is sent once more (the boards were cleared that day).
//                One who had pressed "stop sharing" on the hunter boards is asked instead.
//   THE SWITCH   the button of the ranking screen, of the Abyss season board and of the invasion records. Off takes a second press, because a
//                finished season's row can't come back; the server drops the rows of every board (tools/serve.py /rank/off).
const RKJ = { quietMs: 4000, near: 220, guard: 450, quiet: 0, last: 0, box: { x: 130, y: 100, w: 380, h: 148 }, busy: false, wait: 0, armed: 5000 };
const rankOn = pr => !!(pr && pr.rankOn === true);
function rankSettle(pr) {   // heroes from before the question, and new heroes on a device that has answered it
  if (!pr || typeof pr.rankOn === 'boolean') return;
  const K = pr.pact || {}, T2 = pr.tower || {}, had = Object.keys(pr.rankShared || {}).length || K.share || Object.keys(T2.sh || {}).length;
  if (had) { if (K.share === false) return; rankSay(pr, true); } else if (typeof SET.rankAns === 'boolean') rankSay(pr, SET.rankAns);
}
function rankSay(pr, on) {
  pr.rankOn = on; pr.rankShared = {}; if (!on) pr.rankPlace = {}; invPr(pr).share = on;
  if (pr.tower && pr.tower.sh) delete pr.tower.sh[pr.tower.sn];   // (this season's floor goes up again; a finished season keeps its mark, its prizes may be on the way)
  if (on) delete pr.rankOff; else { pr.rankOff = 1; AB.shareAt = 0; if (pr.tower) { delete pr.tower.sh; delete pr.tower.due; } }
  Object.assign(RANK_AUTO, { hero: pr, tried: {}, sent: {}, why: {}, at: 0 }); AB.upAt = 0; RKJ.wait = 0;
}
// a press on a switch -> the words to show; off needs a second press
function rankSwitch(game, m) {
  const pr = game.profile, now = performance.now();
  if (!rankOn(pr)) { rankSay(pr, true); SET.rankAns = true; setSave(); game.save(); m.offAt = 0; return 'You are on the rankings · new records go up by themselves'; }
  if (!m.offAt || now - m.offAt > RKJ.armed) { m.offAt = now; return 'Leave every board? · Press again to leave'; }
  if (now - m.offAt < 400) return 'Leave every board? · Press again to leave';
  m.offAt = 0; rankSay(pr, false); SET.rankAns = false; setSave(); game.save(); rankOffTick(game); return 'Off the rankings · nothing is sent';
}
const rankSwitchLabel = pr => rankOn(pr) ? 'ON RANKINGS: YES' : pr && pr.rankOn === false ? 'ON RANKINGS: NO' : 'JOIN RANKINGS';
// the words beside a record that is not on its board (yet)
const rankSoon = (pr, b) => !rankOn(pr) ? 'Not on the rankings' : RANK_AUTO.why[b] || (RANK_AUTO.tried[b] && RANK_AUTO.tried[b] === rankAutoKey(pr, b) ? 'Not in the top 300' : 'Goes up by itself soon');
// the rows come off: asked again until the server has done it
function rankOffTick(game) {
  const pr = game.profile; if (!pr || !pr.rankOff || rankOn(pr) || RKJ.busy || Date.now() < RKJ.wait) return;
  const ids = [...new Set([rankRid(), rankLifeRid(pr), ...(pr.rankWas || [])])].filter(r => RANK_ID.test(r)).slice(0, 8); RKJ.busy = true; RKJ.wait = Date.now() + 60000;
  rankCall('rank/off', { ids }).then(r => { if (!r || !r.ok) return; if (rankOn(pr)) { rankSay(pr, true); return; } delete pr.rankOff; if (game.profile === pr) game.save(); }).catch(() => {}).finally(() => { RKJ.busy = false; });
}
// (something sent just as the switch went off: the rows are taken off once more)
const rankLate = pr => { if (pr && pr.rankOn === false) { pr.rankOff = 1; RKJ.wait = 0; } };
setInterval(() => { try { const g = window.GAME; if (!g || !g.profile || g.scene === 'title') return; rankSettle(g.profile); rankOffTick(g); } catch (e) {} }, 3000);

// ---- THE QUESTION
const rankHas = pr => RANK.lines.some(l => (pr.finish || {})[l]) || Object.values(RK_BOARDS).some(K => { try { return K.inv ? false : !!(K.mine && K.mine(pr) && !(K.shut && K.shut())); } catch (e) { return false; } }) || !!(pr.pact && (pr.pact.wins || pr.pact.defLive));
function rankAskDue(game) {
  const pr = game.profile; rankSettle(pr); if (!pr || typeof pr.rankOn === 'boolean' || navigator.webdriver || !invServer()) return false;
  if (pr.firstDay && pr.firstDay.step !== 'done') return false; if (typeof zfunNoteDue === 'function' && zfunNoteDue(game)) return false;
  return rankHas(pr);
}
function rankAskQuiet(game) {   // (your dog and other friends are monsters to the game too: they don't count)
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || game.menu || game.banner || game.tip || (game.toasts || []).length || netShared(game) || !p || p.dead || p.driving) return false;
  return !w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.abs(a.x - p.x) < RKJ.near && Math.abs(a.y - p.y) < RKJ.near);
}
function rankAskShow(game = window.GAME) { if (game) game.openMenu({ type: 'rankask', t: 0, sel: 0 }); }
if (typeof dailyTick === 'function') { const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r);
  try {
    const now = performance.now(), dt = Math.min(100, now - (RKJ.last || now)); RKJ.last = now;
    if (typeof game.profile.rankOn !== 'boolean' && rankAskQuiet(game) && (RKJ.quiet > 0 || rankAskDue(game))) { RKJ.quiet += dt; if (RKJ.quiet >= RKJ.quietMs) { RKJ.quiet = 0; if (rankAskDue(game)) rankAskShow(game); } } else RKJ.quiet = 0;
  } catch (e) {}
  return out;
}; }
const rankAskBtn = i => { const B = RKJ.box; return { x: VW / 2 - 116 + i * 122, y: B.y + B.h - 38, w: 110, h: 24, label: i ? 'NO' : 'YES' }; };
function rankAskPick(game, i) {
  const pr = game.profile, on = i === 0; rankSay(pr, on); if (!on) delete pr.rankOff;   // (never sent anything: there is nothing to take off)
  SET.rankAns = on; setSave(); game.closeMenu(); game.save();
  game.toast(on ? 'Your hero is on the rankings (Pause > RANKING)' : 'Your hero stays off the rankings (Pause > RANKING to join)', '#9fd8ff');
}
MAIN_MENU_UPDATE.rankask = (game, m, dt) => {
  m.t += dt; if (m.t < RKJ.guard) { m.mx = mouse.x; m.my = mouse.y; return; }   // (a mouse that happens to rest on NO doesn't choose it)
  const k = navInput(), L = [rankAskBtn(0), rankAskBtn(1)];
  for (const [i, b] of L.entries()) { if (mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h && (mouse.x !== m.mx || mouse.y !== m.my)) m.sel = i; if (clicked(b.x, b.y, b.w, b.h)) { mouse.click = false; return rankAskPick(game, i); } }
  m.mx = mouse.x; m.my = mouse.y;
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel; else if (k.ok || hit('Space')) rankAskPick(game, m.sel);
};
MAIN_MENU_DRAW.rankask = (game, m, now) => {
  const B = RKJ.box, cx = VW / 2;
  ctx.save(); ctx.globalAlpha = Math.min(1, m.t / 300); ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('ONLINE RANKINGS', cx, B.y + 25, 12, now);
  text('Show your hero on the rankings?', cx, B.y + 48, '#fff4d8', 10);
  text('Other players see your hero’s name, look, level and records.', cx, B.y + 66, '#fff4d8', 8);
  text('New records go up by themselves.', cx, B.y + 79, '#fff4d8', 8);
  text('You can change it any time: Pause > RANKING', cx, B.y + 95, '#f0e4c8', 7.5);
  for (let i = 0; i < 2; i++) popupButton({ ...rankAskBtn(i), primary: m.sel === i, col: i ? '#c8d0de' : '#ffe08a' }, now);
  ctx.restore();
};

;
// ==== js/pixfont.js ====
'use strict';
// THE TITLE SCREEN KEEPS ITS OWN LETTERS (2026-12-30, the user: "make all words except the title screen the same font as the damage"):
// every word in the game is in the pixel font (core.js FONT, tools/build_pixel_font.py); while the title itself is being drawn the
// round font is put back, so it looks as it always did. A window opened over it has the game's letters. Vietnamese has its own font
// (langpick.js) and is left alone. This file comes after everything that wraps drawTitle.
{
  const base = drawTitle;
  drawTitle = function (...a) {
    if (!FONT_PIXEL || FONT !== FONT_PIXEL + FONT_ROUND) return base.apply(this, a);
    const f = FONT; FONT = FONT_ROUND;
    try { return base.apply(this, a); } finally { FONT = f; }
  };
}
// THE KEY LINE UNDER A PAGE (2026-12-30, the user: "make sure no words overlap and easy to read"): it stood right on the world, its signs and
// tags showing between its words, and at the Large size a long one ran off both sides. It now has a dark pill of its own; one too wide is
// squeezed a little, and past that it goes onto two lines. (On a phone a line too wide is made of key chips instead: touch.js.)
{
  const t1 = text;
  text = function (str, x, y, col, size = 10, align = 'center', bold) {
    if (!(y >= 338 && size <= 8 && align === 'center' && x === VW / 2 && typeof str === 'string' && str.length > 14 && window.GAME && GAME.menu && GAME.menu.type !== 'title')) return t1.apply(this, arguments);
    const room = VW - 24, w = textW(str, size, bold), px = typeof setTextPx === 'function' ? setTextPx(size) : size;
    if (w > room && typeof TOUCH !== 'undefined' && TOUCH.on && str.indexOf(': ') > 0) return t1.apply(this, arguments);
    const pill = (W, y0, y1) => { ctx.fillStyle = 'rgba(16,10,8,0.74)'; rrect(ctx, x - W / 2 - 7, y0 - px / 2 - 2.5, W + 14, y1 - y0 + px + 5, 6); ctx.fill(); };
    if (w <= room) { pill(w, y, y); return t1.apply(this, arguments); }
    if (w <= room * 1.12) { pill(room, y, y); return textIn(room, str, x, y, col, size, align, bold); }
    const S = (typeof tr === 'function' ? tr(str) : str).split(/\s*·\s*/); let k = 1, best = 1e9;
    for (let i = 1; i < S.length; i++) { const v = Math.max(textW(S.slice(0, i).join(' · '), size, bold), textW(S.slice(i).join(' · '), size, bold)); if (v < best) { best = v; k = i; } }
    const L = [S.slice(0, k).join(' · '), S.slice(k).join(' · ')], LH = px * 1.25, y1 = Math.min(y + LH / 2, VH - px / 2 - 3), y0 = y1 - LH;
    pill(Math.min(room, best), y0, y1); L.forEach((s, i) => { if (s) textIn.call(this, room, s, x + 0.001, i ? y1 : y0, col, size, align, bold); });
  };
}
// (the saved choice of LETTERS, in case the font had loaded before the settings were read)
lettersSet();

;
// ==== js/softworld.js ====
'use strict';
// A SOFTER WORLD WHILE THE GAME CRAWLS (2026-12-28, lag report MV974L; the user: "add 3 for good mesure"). When a device stays under about 12 frames a
// second even at the lightest effects, the world alone (ground, trees, people, spells) is drawn on a canvas of half the width and height, a quarter of
// the pixels, and stretched over the screen. The bars, buttons, menus and all HUD text are drawn after it at full sharpness, and SHARPNESS itself
// (RES, core.js) never changes. Once it has run well for a while the full picture comes back; if the crawl returns soon, the next try waits longer.
// Part of AUTO EFFECTS (quality.js): with that off, nothing happens here. Loaded last: it wraps every other drawWorld.
const SOFTW = { on: false, k: 0.5, g: null, slow: 83, good: 50, need: 2500, few: 8, calmMs: 8000, hold0: 15000, hold: 15000, max: 240000, since: 0, freed: -1e9, gaps: [], ms: 0, calm: 0, last: 0, n: 0, test: null };
const softOn = () => (SOFTW.test != null ? SOFTW.test : SOFTW.on);
function softStop(now) { const S = SOFTW; S.on = false; S.freed = now; S.gaps.length = 0; S.ms = S.calm = 0; }
// one played frame (menus, loading and a hidden page do not count)
function softFrame(now) {
  const S = SOFTW, G = window.GAME, gap = now - S.last; S.last = now;
  if (!SET.autoFx) { if (S.on) softStop(now); S.hold = S.hold0; S.freed = -1e9; return; }
  if (!G || G.menu || document.hidden || !G.world || G.scene !== 'world' || (typeof TFAST !== 'undefined' && TFAST.s) || (typeof ADVCARD !== 'undefined' && ADVCARD.s) || !(gap > 0 && gap < 3000)) { S.gaps.length = 0; S.ms = 0; return; }
  if (S.on) {
    S.calm = gap < S.good ? S.calm + gap : Math.max(0, S.calm - gap * 4);
    if (now - S.since > S.hold && S.calm > S.calmMs) softStop(now);
    return;
  }
  if (now - S.freed > S.hold * 2 + 60000) S.hold = S.hold0;
  if (QL.lv < 3) { S.gaps.length = 0; S.ms = 0; return; }
  S.gaps.push(gap); S.ms += gap; if (S.ms < S.need || S.gaps.length < S.few) return;
  // (the middle gap, so one long stop does not count as a crawl)
  const mid = S.gaps.sort((a, b) => a - b)[S.gaps.length >> 1]; S.gaps.length = 0; S.ms = 0;
  if (mid > S.slow) { if (now - S.freed < 60000) S.hold = Math.min(S.max, S.hold * 2); S.on = true; S.since = now; S.calm = 0; S.n++; }
}
{ const ef = endFrameInput; endFrameInput = (...a) => { softFrame(performance.now()); return ef(...a); }; }
{
  // (drawing code that sets the plain view back while the world is drawn small gets the small view)
  const rv = resetView;
  resetView = () => { if (SOFTW.g && ctx === SOFTW.g) { const k = SOFTW.g.canvas.width / VW; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; } else rv(); };
  const dw = drawWorld;
  drawWorld = (...a) => {
    if (!softOn() || ctx.canvas !== cv || !GAME || GAME.scene !== 'world') return dw(...a);
    const own = ctx, W = Math.round(cv.width * SOFTW.k), H = Math.round(cv.height * SOFTW.k); let g = SOFTW.g;
    if (!g) { g = SOFTW.g = document.createElement('canvas').getContext('2d', { alpha: false }); }
    if (g.canvas.width !== W || g.canvas.height !== H) { g.canvas.width = W; g.canvas.height = H; }
    let r; ctx = g; g.save();
    try { resetView(); g.fillStyle = '#160f09'; g.fillRect(0, 0, VW, VH); r = dw(...a); } finally { g.restore(); ctx = own; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(g.canvas, 0, 0, cv.width, cv.height); ctx.restore(); return r;
  };
}
// (a photo is always taken at full sharpness)
if (typeof photoTake === 'function') { const pt = photoTake; photoTake = (...a) => { const t = SOFTW.test; SOFTW.test = false; try { return pt(...a); } finally { SOFTW.test = t; } }; }

;
//# sourceMappingURL=zch_49.js.map
