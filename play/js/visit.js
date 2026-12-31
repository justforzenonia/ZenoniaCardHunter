'use strict';
// VISITING WORLDS (2026-12-26, the user: "i joined the raid room and sent me into a randoms person world, i want to turn that into a
// feature", then "build all": V1-V10 of VISIT_IDEAS.md). The server's side is in tools/serve.py (/net/vis*, /visit/*).
//   1 WANDER       a hub tile, a stone archway by Hearthvale's bridge and (10) one that opens now and then in the Wilds. It drops you
//                  into a random hunter's world as a friendly guest: online co-op (net.js), joined with ?visit=1.
//   2 OPEN MY WORLD  a switch on the WANDER screen, off until you turn it on. One visitor at a time; you can send them home or block them.
//   3 SAFETY       a visitor can't trade, duel, start runs, take drops, or farm (but may water a dry crop), and makes no monster
//                  harder. Words are the ready-made phrases and emotes. Their EXP from one kill is capped.
//   4 ECHOES       nobody on? Then a hunter's ECHO: a copy of their hero and home, sent while their world was open. Marked ECHO.
//   5 TOGETHER     one goal a visit: 20 monsters or a mini boss. Both are paid.
//   6 GIFTS        a flower, a meal or a note from a list, left for the host: it comes to them by letter.
//   7 VISITOR BOOK who came and what they left: a tab here, and a book on a little stand at home.
//   8 STAMPS       one for every different world; titles at 5, 20 and 50.
//   9 RAID TOGETHER  both go from the visit straight into one new raid room.
// WHO IS WHO: every game has a secret (localStorage zch_visit_key), sent only to the game server; others only see its hash, the id.
// pr.visit = { open, book: [], stamps: { id: {n, lv, c, k} }, rec: [ids], gd: { id: day }, got: [gift ids], ... }. Profiles are sent to other
// players, so the secret and the list of blocked hunters are kept outside them.
const VIS = {
  col: '#8fd8ff', key: 'Slash', cap: 0.05, book: 40, stamps: 400, wait: 240,
  goal: { need: 20, text: '20 foes or a mini boss', gold: 700, coins: 2, exp: 0.1, paidDay: 5 },
  hall: { x: -204, y: -34 },   // the archway on the sand, from Hearthvale's west gate
  wild: { every: 60000, chance: 0.3, ms: 180000, reach: 34 },
  btn: { x: 185, y: 42, w: 40, h: 13 },
  echo: { near: 46, lost: 380, see: 190, up: 6000, share: 20 * 3600e3 },
};
const VIS_NOTES = ['What a lovely home!', 'Thank you for the hunt!', 'Your farm looks wonderful.', 'Rest well tonight.', 'Good luck out there!', 'I will come by again.', 'Your hero looks amazing.', 'Stay warm, stay brave.'];
const VIS_MEALS = ['pumpsoup', 'fishstew', 'cheesetoast', 'carrotcake', 'bread'];
ITEMS.visflower = { name: "Visitor's Flower", icon: 17, kind: 'rare', hunger: 0, sell: 60, desc: 'Somebody walked through your world and left this for you.' };
const visPr = pr => { const V = pr.visit = pr.visit || {}; for (const k of ['book', 'rec', 'got']) if (!Array.isArray(V[k])) V[k] = []; for (const k of ['stamps', 'gd']) if (!V[k] || typeof V[k] !== 'object') V[k] = {}; return V; };
const visLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
const visSs = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; };
let visKeyMem = null;
function visKey() {
  if (visKeyMem) return visKeyMem; let k = visLs('zch_visit_key');
  if (!/^[a-z0-9]{32}$/.test(k || '')) { k = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); visLs('zch_visit_key', k); }
  return (visKeyMem = k);
}
const visBlk = () => { try { const L = JSON.parse(visLs('zch_visit_blk') || '[]'); return Array.isArray(L) ? L.filter(b => b && b.i) : []; } catch (e) { return []; } };
const visBlkSet = L => visLs('zch_visit_blk', JSON.stringify(L.slice(-60)));
const visBlkIds = () => visBlk().map(b => b.i);
const visPost = (path, body) => fetch(srvUrl('visit/' + path), { method: 'POST', body: JSON.stringify(Object.assign({ k: visKey() }, body)) }).then(r => (r.ok ? r.json() : r.json().catch(() => ({})).then(j => { throw Object.assign(new Error(j.err || 'no answer'), { code: r.status }); })));
const visName = game => netName(game.profile);
const visClass = c => (CLASSES[c] ? className(c) : 'Hunter');
const visClean = s => String(s || 'A hunter').slice(0, 24);
const visHosting = game => { const N = game.net; return N && N.role === 'host' && N.visit ? N.visit : null; };
const visMute = (game, fn) => { const t = game.toast; game.toast = () => {}; try { return fn(); } finally { game.toast = t; } };

// ---------------------------------------------------------------- THE ARCHWAY: the game's own carved stone gate (evilgate.js) with a calm blue whirl
let VIS_WHIRL = null;
function visArch(x, y, now, k = 1) {
  const A = evilDoorArt(); if (!A) return 0;
  const C = VIS_WHIRL = VIS_WHIRL || Object.assign(document.createElement('canvas'), { width: A.w, height: A.h }), at = Math.floor(now / 50);
  if (C.at !== at) {
    C.at = at; const q = C.getContext('2d'), cx = A.w / 2, cy = A.h * 0.62;
    q.globalCompositeOperation = 'source-over'; q.fillStyle = '#06283c'; q.fillRect(0, 0, A.w, A.h);
    for (let n = 0; n < 90; n++) { const t = n / 90, a = t * Math.PI * 5 - now / 900 + (n % 2) * Math.PI, rr = 2 + t * 22; q.fillStyle = n % 2 ? `rgba(150,235,255,${0.85 - t * 0.55})` : `rgba(80,190,170,${0.85 - t * 0.5})`; q.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 1.25), 2, 2); }
    q.fillStyle = '#f0ffff'; q.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
    q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0);
  }
  const w = Math.round(A.w * k), h = Math.round(A.h * k), X = Math.round(x - w / 2), Y = Math.round(y + 3 * k - h);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.frame, X, Y, w, h); ctx.drawImage(C, X, Y, w, h); ctx.restore(); return h;
}
function visArchWorld(w, x, y, now, near) {
  ctx.fillStyle = 'rgba(20,40,60,0.22)'; ctx.fillRect(x - 17, y, 34, 3); ctx.fillRect(x - 13, y + 3, 26, 1);
  const h = visArch(x, y, now);
  for (let i = 0; i < 4; i++) { const q = (now / 2600 + i / 4) % 1; ctx.save(); ctx.globalAlpha = Math.sin(q * Math.PI) * 0.8; ctx.fillStyle = i % 2 ? '#ffffff' : VIS.col; ctx.fillRect(Math.round(x + Math.sin(i * 2.3 + now / 1500) * 10), Math.round(y - 8 - q * 38), 1, 1); ctx.restore(); }
  (w.nightDraw = w.nightDraw || []).push(() => {
    text('Wander', x, y - h - 4, VIS.col, 8);
    if (near) { const s = 'Enter: visit a world', wd = textW(s, 7.5) + 12; ctx.fillStyle = 'rgba(14,9,20,0.84)'; rrect(ctx, x - wd / 2, y + 8, wd, 13, 4); ctx.fill(); text(s, x, y + 15, '#ffffff', 7.5); }
  });
}
const visHallAt = () => ({ x: TOWN_OX + VILLAGE.west[0] * T + VIS.hall.x, y: TOWN_OY + VILLAGE.west[1] * T + VIS.hall.y });
const visOut = game => { const w = game.world; return !!(w && game.scene === 'world' && w.overworld && !w.interior && !w.home && !w.cave && !w.rift && w.player && !w.player.dead); };
// the archway the hero stands at: { x, y } or null
function visNearArch(game) {
  if (!visOut(game) || (game.net && game.net.role === 'guest')) return null; const w = game.world, p = w.player, L = [visHallAt()];
  if (w.sw) for (const S of w.sw.L) if (S.kind === 'wander' && !S.gone) L.push(S);
  return L.find(q => Math.hypot(q.x - p.x, q.y - p.y) < VIS.wild.reach) || null;
}
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items), g = window.GAME, p = w && w.player;
    if (g && p && w.overworld && !w.interior && !w.home) {
      const near = !g.menu && visNearArch(g), L = [visHallAt()]; if (w.sw) for (const S of w.sw.L) if (S.kind === 'wander' && !S.gone) L.push(S);
      for (const q of L) if (Math.abs(q.x - p.x) < 440 && Math.abs(q.y - p.y) < 340) items.push({ y: q.y, draw: () => visArchWorld(w, q.x, q.y, now, !!near && near.x === q.x && near.y === q.y) });
    }
    return r;
  };
}
// ---- 10 A SURPRISE ARCHWAY in a side zone of the Wilds: once a game day at most, three minutes, a mark on the radar and nothing more
SW_INFO.wander = ['a gate to another world', VIS.col];
function visWildTick(game, dt) {
  const w = game.world, pr = game.profile; if (!visOut(game) || !swOn(game, w) || inTown(w.player.x) || (game.net && game.net.visit) || invLive(game) || game.omg) return;
  if ((game.visWildT = (game.visWildT ?? VIS.wild.every) - dt) > 0) return; game.visWildT = VIS.wild.every;
  const V = visPr(pr); if (V.wd === (pr.day || 0) || Math.random() > VIS.wild.chance) return;
  const S = swRoll(game, w, 'wander'); if (S && S.kind === 'wander') { S.wait = VIS.wild.ms; V.wd = pr.day || 0; }
}

// ---------------------------------------------------------------- THE WANDER SCREEN: tabs WANDER, VISITOR BOOK, STAMPS
function wanderMenu(tab = 0) { return { type: 'wander', tab, cur: 0, scroll: 0, t: 0 }; }
const VIS_CLOSE = { x: PM.x + PM.w - 92, y: PM.y + PM.h - 26, w: 78, h: 17, label: 'CLOSE  [Esc]' };
const visIcon = (n, dy = 0) => (x, y) => iconCentered('items', homeIcon(n), x, y + dy, 17);
// (2026-12-31, the user: "i hate these icons": the pictures of the WANDER, TOGETHER and VISIT pages, tools/build_together_icons.py)
const VIC = { planet: visIcon(66), boss: visIcon(15), hunter: visIcon(16), sword: visIcon(19), cup: visIcon(59), gifts: visIcon(60), glass: visIcon(61), open: visIcon(62), shut: visIcon(63), face: visIcon(64), block: visIcon(65), go: visIcon(57), map: visIcon(58), flower: visIcon(17), meal: visIcon(12), note: (x, y) => crLetter(x, y, 1.5) };
const visAgo = at => { const m = (Date.now() - at) / 60000; return m < 60 ? 'just now' : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 2880 ? 'yesterday' : `${Math.floor(m / 1440)} days ago`; };
const VIS_TITLES = [['vis5', 'Wanderer', 0, 5, ['swift']], ['vis20', 'World Walker', 2, 20, ['swift', 'regen']], ['vis50', 'Friend of Many Worlds', 3, 50, ['swift', 'regen', 'mana', 'evade']]];
const visStamps = pr => Object.keys((pr.visit && pr.visit.stamps) || {}).length;
for (const [id, name, tier, need, pas] of VIS_TITLES) { const t = { id, name, tier, how: `Visit ${need} different hunters' worlds (WANDER)`, prog: pr => [visStamps(pr), need] }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }
const visGiftWord = b => (b.i === 'flower' ? 'left a flower' : b.i === 'meal' ? 'left a warm meal' : b.i === 'note' ? `"${VIS_NOTES[b.k] || VIS_NOTES[0]}"` : 'came by');
function wanderRows(game, m) {
  const pr = game.profile, V = visPr(pr);
  if (m.tab === 1) return V.book.map(b => ({ name: `${visClean(b.n)} · Lv ${b.lv}`, sub: `${visClass(b.c || 0)} · ${visGiftWord(b)}`, right: visAgo(b.at), rightCol: '#c9c1a8', draw: VIC[b.i === 'flower' || b.i === 'meal' || b.i === 'note' ? b.i : 'hunter'] }));
  if (m.tab === 2) return Object.values(V.stamps).sort((a, b) => b.at - a.at).map(s => ({ name: `${visClean(s.n)}'s world`, sub: `Lv ${s.lv} ${visClass(s.c || 0)}${s.k > 1 ? ` · ${s.k} visits` : ''}`, right: visAgo(s.at), rightCol: '#c9c1a8', draw: VIC.go }));
  const n = m.count, B = visBlk();
  return [
    { id: 'go', name: 'VISIT A WORLD', col: '#c8f0ff', sub: n == null ? 'A random hunter near your level' : n ? `${n} world${n === 1 ? '' : 's'} open right now` : 'Nobody is open right now: you will meet an echo, a copy of a real hunter', draw: (x, y) => visArch(x, y + 9, performance.now(), 0.36) },
    { id: 'open', name: 'OPEN MY WORLD', sub: V.open ? 'Hunters may drop in, one at a time. Your echo greets them while you are away' : 'Off: nobody can visit you', right: V.open ? 'ON' : 'OFF', rightCol: V.open ? '#8fffb0' : '#c9c1a8', draw: V.open ? VIC.open : VIC.shut },
    { id: 'crowd', name: 'TOGETHER', col: '#ffe9a8', sub: 'World damage, the weekly league, the world boss, friends and notes', draw: VIC.hunter },   // (crowd.js)
    ...B.map(b => ({ id: 'unblk', b, name: `Blocked: ${visClean(b.n)}`, sub: 'They cannot visit you. Enter: unblock', draw: VIC.block, dim: true })),
  ];
}
MAIN_MENU_UPDATE.wander = (game, m, dt) => {
  m.t += dt; const rows = wanderRows(game, m), N = panelNav(m, rows.length, 3);
  if (!m.asked && invServer()) { m.asked = true; netApi('viscount').then(r => { m.count = r.open; }).catch(() => {}); visMail(game); }
  if (N.back || btnHit(VIS_CLOSE)) { game.closeMenu(); return; }
  if (!N.ok || m.tab || m.t < 250) return; const r = rows[m.cur]; if (!r) return;
  if (r.id === 'go') visFind(game);
  else if (r.id === 'open') visSwitch(game);
  else if (r.id === 'crowd') game.openMenu(crowdMenu());
  else if (r.id === 'unblk') { visBlkSet(visBlk().filter(b => b.i !== r.b.i)); game.toast(`${visClean(r.b.n)} may visit again`, VIS.col); visChanged(game); }
};
MAIN_MENU_DRAW.wander = (game, m, now) => {
  const s = visStamps(game.profile), next = VIS_TITLES.find(t => s < t[3]);
  panelMenu(m, { title: 'WANDER', tabs: ['WANDER', 'VISITORS', 'STAMPS'], rows: wanderRows(game, m), buttons: [VIS_CLOSE],
    empty: m.tab === 1 ? 'No visitors yet. Open your world and somebody may drop in.' : 'No stamps yet. Every new world you visit gives one.',
    info: m.tab === 2 ? (next ? `${s} world${s === 1 ? '' : 's'} · ${next[1]} at ${next[3]}` : `${s} worlds · every title earned`) : '' }, now);
};
function visSwitch(game) {
  const V = visPr(game.profile);
  if (V.open) { V.open = false; game.save(); visShut(game); game.toast('Your world is closed to visitors', '#c9c1a8'); visEchoOff(game); return; }
  if (!invServer()) { game.toast('No game server here: visits need to be online', '#ffb07a'); return; }
  zAsk({ title: 'OPEN YOUR WORLD?', name: 'Other hunters may drop in, one at a time', nameCol: VIS.col, col: VIS.col, yes: 'OPEN', no: 'NOT NOW',
    lines: ['They see your hero name, your hero and your home.', 'They cannot take, break or hurt anything, or type to you.', 'While you are away they meet your echo, a saved copy.', 'You can send them home, block them, or close again.'],
    onYes: () => { V.open = true; game.save(); game.toast('Your world is open to visitors', VIS.col); visEchoShare(game, true); } });
}
function visChanged(game) { const N = game.net; if (N) N.visSaid = null; const V = visPr(game.profile); if (V.open) visEchoShare(game, true); }

// ---------------------------------------------------------------- 1 LOOKING FOR A WORLD
function visWhyNot(game) {
  if (game.net && game.net.role === 'guest') return 'You are already visiting';
  if (typeof coopOn === 'function' && coopOn(game)) return 'Not while two play on one screen';
  if (invLive(game) || game.omg || game.riv) return 'Finish the fight first';
  if (game.net && Object.keys(game.net.guests || {}).length) return 'You have company in your own world';
  if (!invServer()) return 'No game server here: visits need to be online';
  return '';
}
function visFind(game) {
  const why = visWhyNot(game); if (why) { game.toast(why, '#ffb07a'); return; }
  if (game.visEcho) visEchoEnd(game, true);
  const m = { type: 'visfind', t: 0, msg: 'Looking for a world…' }, V = visPr(game.profile), lv = game.profile.lv || 1; game.openMenu(m);
  const on = () => game.menu === m && !m.done;
  netApi('visfind?pv=' + NET_PROTO.v + '&pmin=' + NET_PROTO.min, { k: visKey(), lv, blk: visBlkIds(), not: V.rec })
    .then(r => { if (!on()) return; m.done = true; m.msg = `${visClean(r.name)}'s world is open…`; setTimeout(() => { if (game.menu === m) visGo(game, r); }, 700); })
    .catch(e => {
      if (!on()) return;
      if (e !== 404) { m.msg = 'The game server did not answer. Try again in a moment'; m.done = true; return; }
      m.msg = 'Nobody is open right now · listening for an echo…';
      visPost('meet', { lv, not: V.rec.concat(visBlkIds()) }).catch(() => fetch(srvUrl('invboard/echo?lv=' + lv + '&rid=' + encodeURIComponent(invRid()))).then(x => (x.ok ? x.json() : null)).then(E => {
        if (!E || !E.name || !CLASS_PICKS().includes(Number(E.cls))) throw 0;
        return { id: '', plain: true, p: { cls: Number(E.cls), lv: clamp(E.lv | 0 || 1, 1, LV_TOP), look: Object.assign({}, E.look && typeof E.look === 'object' ? E.look : {}, { name: visClean(E.name) }) } };
      })).then(E => { if (!on()) return; m.done = true; m.msg = `An echo answers: ${visClean(E.p.look.name)}, Lv ${E.p.lv}`; setTimeout(() => { if (game.menu === m) visEchoGo(game, E); }, 900); })
        .catch(() => { if (on()) { m.done = true; m.msg = 'No worlds and no echoes yet. Open yours, and be the first!'; } });
    });
}
MAIN_MENU_UPDATE.visfind = (game, m, dt) => { m.t += dt; if (hit('Escape', 'Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) game.closeMenu(); };
function visPanel(title, msg, sub, now, cancel, dark = 0.86) {
  ctx.fillStyle = `rgba(6,8,14,${dark})`; ctx.fillRect(0, 0, VW, VH); const B = { x: VW / 2 - 150, y: 120, w: 300, h: 126 };
  ctx.fillStyle = 'rgba(40,26,17,0.96)'; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.strokeStyle = hexA(VIS.col, 0.8); ctx.lineWidth = 1.2; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
  goldText(title, VW / 2, B.y + 20, 13, { spacing: 1 }); wrap(msg, B.w - 30, 8).slice(0, 2).forEach((s, i) => text(s, VW / 2, B.y + 44 + i * 10, '#e8e2cf', 8));
  for (let i = 0; i < 4; i++) { ctx.fillStyle = Math.floor(now / 260) % 4 === i ? VIS.col : 'rgba(200,190,170,0.3)'; ctx.fillRect(VW / 2 - 21 + i * 12, B.y + 68, 6, 6); }
  text(sub, VW / 2, B.y + 87, '#c9c1a8', 7); if (cancel) popupButton({ x: VW / 2 - 50, y: 222, w: 100, h: 18, label: cancel }, now);
}
MAIN_MENU_DRAW.visfind = (game, m, now) => visPanel('WANDER', m.msg, 'You visit as a friendly guest. Leave whenever you like', now, 'CANCEL  [Esc]');
function visRec(pr, id) { if (!id) return; const V = visPr(pr); V.rec = V.rec.filter(i => i !== id).concat(id).slice(-6); }
function visStamp(game, s) {
  if (!s.id) return; const V = visPr(game.profile), O = V.stamps[s.id], first = !O;
  V.stamps[s.id] = { n: s.name, lv: s.lv, c: s.cls || 0, at: Date.now(), k: ((O && O.k) || 0) + 1 };
  const ids = Object.keys(V.stamps); if (ids.length > VIS.stamps) delete V.stamps[ids.sort((a, b) => V.stamps[a].at - V.stamps[b].at)[0]];
  if (first) { const n = ids.length; setTimeout(() => game.toast(`World stamp ${n}: ${s.name}'s world`, VIS.col), 2500); }
  game.save();
}
function visGo(game, r) {
  const pr = game.profile, w = game.world, from = game.scene === 'world' ? 'world' : 'hub';
  if (from === 'world') spotKeep(game);
  visRec(pr, r.id); visShut(game); if (game.inv) invShut(game); game.save(); if (typeof saveFlush === 'function') saveFlush();
  visSs('zch_vis_used', null); visSs('zch_visit', JSON.stringify({ name: visClean(r.name), id: r.id, lv: r.lv, from })); visSs('zch_cross', JSON.stringify({ v: 1, d: 'in', name: visClean(r.name), lv: r.lv, at: Date.now() }));
  location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&visit=1`);
}

// ---------------------------------------------------------------- THE VISITOR'S SIDE
// (net.js netGuestBoot) true: go in. A crossing is used once, so a reload brings you home instead of back in
function visBoot(game, room) {
  let V = null; try { V = JSON.parse(visSs('zch_visit') || 'null'); } catch (e) {}
  if (!V || visSs('zch_vis_used') === room) { location.replace(zchHref('index.html')); return false; }
  visSs('zch_vis_used', room); game.visGuest = { name: visClean(V.name), id: String(V.id || ''), lv: V.lv || 1, at: performance.now() }; return true;
}
function visHome(game, why) {
  if (game.visLeaving) return; game.visLeaving = true; const N = game.net;
  if (N && N.gid) { if (!N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); saveGame(netMine(game)); if (typeof saveFlush === 'function') saveFlush(); N.lost = 1; }
  visSs('zch_cross', JSON.stringify({ v: 1, d: 'home', why: why || '', at: Date.now() })); visSs('zch_vis_why', why || '');
  location.replace(zchHref('index.html?visback=1'));
}
function visBackBoot(g) {
  if (g.visBackDone || netParams().get('visback') !== '1') return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!g.world || g.scene !== 'title') return true;
  g.visBackDone = true; try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}
  if (!g.saved) return false;
  let V = {}; try { V = JSON.parse(visSs('zch_visit') || '{}') || {}; } catch (e) {}
  const why = visSs('zch_vis_why'); visSs('zch_vis_why', null); visSs('zch_visit', null);
  g.profile = g.saved; g.closeMenu(); if (V.from === 'world') g.goAdventure(); else g.goHub(); if (why) g.toast(why, VIS.col);
  return true;
}
{ const ut = MAIN_MENU_UPDATE.title; MAIN_MENU_UPDATE.title = (g, m2, d) => { if (visBackBoot(g)) return; ut(g, m2, d); }; }
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, m) => {
    const G = game.visGuest, r = base(game, N, m), s = N.snap; if (!G || !r || !s || game.visLeaving) return r;   // (m may be a small picture, only the changes: N.snap is the whole of it, netpack.js)
    if (s.host && s.host.look) s.host.look.name = G.name;   // (the name as the server passed it: no rude ones)
    if (s.host) { G.cls = s.host.cls; G.lv = s.host.lv || G.lv; }
    const X = s.vs; if (!X || X.id !== N.gid) return r; N.visit = { ...G, done: X.done };
    if (!G.stamped && G.cls != null) { G.stamped = true; bumpStat('visits'); visStamp(game, { id: G.id, name: G.name, lv: G.lv, cls: G.cls }); }
    if (X.bye) { visHome(game, `${G.name} said goodnight`); return r; }
    if (X.raid && !G.raid) {
      G.raid = true; game.visLeaving = true; saveGame(netMine(game)); if (typeof saveFlush === 'function') saveFlush(); visSs('zch_or_try', null); N.lost = 1;
      location.href = zchHref(`index.html?join=${X.raid.room}&seed=${X.raid.seed}&raid=1`); return r;
    }
    if (X.ask && X.ask !== G.asked && !game.menu) { G.asked = X.ask; zAsk({ title: 'RAID TOGETHER?', name: `${G.name} asks you along`, nameCol: VIS.col, col: VIS.col, yes: "LET'S GO", no: 'NOT NOW', lines: ['You both go to one raid room. From there, home.'], onYes: () => netPlaySend(game, { t: 'vis', k: 'raidyes' }), onNo: () => netPlaySend(game, { t: 'vis', k: 'raidno' }) }); }
    return r;
  };
}
// the raid room, or the world visited, isn't on the screen yet: a calm waiting screen instead of a stranger's town (the user, 2026-12-26)
function visWaiting(game) {
  const N = game.net, w = game.world, q = !N && game.netJoining && game.scene === 'title' && netParams(); if (q) return q.get('raid') === '1' ? 'raid' : q.get('visit') === '1' ? 'visit' : '';   // (still joining: the title never shows in between)
  if (!N || N.role !== 'guest' || game.scene !== 'world' || !w) return '';
  if (game.visLeaving) return 'visit';
  if (game.oraidGuest) return orIn(game) && w.player ? ((N.visSeen = true), '') : N.visSeen ? '' : 'raid';
  if (!game.visGuest) return '';
  if (N.visSeen) return ''; if (N.applied && w.player && w.actors.includes(w.player) && !N.away) { N.visSeen = true; return ''; } return 'visit';
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const N = game.net, G = game.visGuest; if (game.visLeaving) return;
    const W = visWaiting(game);
    if (W) {
      if (hit('Escape', 'Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) { if (G) visHome(game, ''); else { N.lost = 1; netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.replace(zchHref('index.html')); } return; }
      pressed.clear(); mouse.click = false; N.visWaitT = (N.visWaitT || 0) + dt;
      // (pictures come, but of the host's own world and not a raid room: that room isn't one any more, so another is looked for)
      N.visWrong = W === 'raid' && N.snap && !N.lost ? (N.visWrong || 0) + dt : 0;
      if (N.visWrong > 5000) { N.visWrong = -1e9; if (orAnew(game)) return; game.toast('That raid room has closed · try ONLINE RAID again', '#ffb07a'); N.lost = 1; return; }
      if (G && N.visWaitT > 25000) { visHome(game, `${G.name} could not be reached`); return; }
      return base(game, dt);
    }
    if (G) {
      if (N.lost > 1200) { visHome(game, `${G.name}'s world has closed for now`); return; }
      if (!N.lost && performance.now() - N.heard > 30000) { visHome(game, `Lost touch with ${G.name}'s world`); return; }
      const wheel = (game.netChat && game.netChat.open) || (game.netEmote && game.netEmote.open);
      if (!wheel && (hit('Escape') || visBtnHit(game))) { pressed.clear(); mouse.click = false; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(visMenu('guest')); return; }
    }
    return base(game, dt);
  };
}
{ const base = netGuestRoomGone; netGuestRoomGone = (game, N, code) => { if (game.visGuest && code !== 410) { visHome(game, `${game.visGuest.name}'s world has closed for now`); return; } return base(game, N, code); }; }
{ const base = netGuestBoot; netGuestBoot = game => { const r = base(game); if (game.visGuest && !game.visBt) { game.visBt = true; game.backToTitle = () => visHome(game, ''); } return r; }; }
// EXP from one kill is capped for a visitor, so a new hero in a strong hunter's world doesn't leap ahead (the goal's pay is not)
let visPaying = false;
{ const base = netGainExp; netGainExp = (game, n) => base(game, game.visGuest && !visPaying ? Math.min(n, Math.ceil(expNeed(game.profile.lv || 1) * VIS.cap)) : n); }

// ---------------------------------------------------------------- 2 and 3 THE HOST'S SIDE
function visBusy(game) {
  const w = game.world; return game.scene !== 'world' || !w || !w.player || !!w.visHome || !!w.arena || !!w.rift || !(w.home || (w.overworld && !w.interior)) || !!invLive(game) || !!game.omg || !!game.riv || !!game.visRaiding
    || (typeof coopOn === 'function' && coopOn(game)) || Object.keys(game.net.guests).length > 0 || (typeof fdActive === 'function' && !!game.profile.firstDay && fdActive(game.profile));
}
function visOpenRoom(game) {
  game.visOpening = true; game.visTry = performance.now() + 30000; netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: game.profile }).then(r => {
    game.visOpening = false;
    if (game.net || game.scene !== 'world' || !visPr(game.profile).open) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, visMine: true };
    addEventListener('pagehide', () => { if (game.net && game.net.room === r.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + r.room))); });
    if (game.inv && game.inv.offline) { game.inv.offline = false; invAnnounce(game); }   // (the pact was waiting for the server too: it shares this room)
  }).catch(() => { game.visOpening = false; });
}
function visHostTick(game) {
  const pr = game.profile; if (!pr || !pr.visit) return; const V = pr.visit, N = game.net, now = performance.now();
  if (N && N.role === 'guest') return;
  if (!V.open) { if (N && N.visOn) visShut(game); return; }
  if (!invServer()) return;
  if (!N) {
    if (game.scene !== 'world' || !game.world || game.visOpening || now < (game.visTry || 0) || (typeof coopOn === 'function' && coopOn(game))) { if (game.scene !== 'world') game.visIn = 0; return; }
    game.visIn = game.visIn || now;   // (the pact opens its own room first, and this one shares it)
    if (now - game.visIn > (invPr(pr).mode === 'on' && !(game.inv && game.inv.offline) ? 9000 : 2500)) visOpenRoom(game);
    return;
  }
  if (N.role !== 'host' || N.oraid || N.taken) return;
  if (!N.visMine && !(game.inv && game.inv.mine)) { if (N.visOn) { N.visOn = false; N.visSaid = null; netApi('visclose?room=' + N.room, {}).catch(() => {}); } return; }   // (a room opened for friends: theirs alone)
  const open = !visBusy(game), said = `${open}|${N.room}|${pr.lv}|${visBlkIds().length}`;
  if (said === N.visSaid && now - (N.visAt || 0) < 45000) return; N.visSaid = said; N.visAt = now; N.visOn = true;
  netApi('visopen?room=' + N.room, { k: visKey(), open, only: false, lv: pr.lv || 1, name: visName(game), seed: WORLD_SEED, blk: visBlkIds() }).catch(() => { N.visSaid = null; });
}
// the trip is over, or the switch went off: visitors go home and the room closes, unless the pact or friends are using it
function visShut(game) {
  const N = game.net; if (!N || N.role !== 'host' || !(N.visMine || N.visOn)) return;
  if (N.visit) visKick(game, N.visit.gid);
  if (N.visOn) { N.visOn = false; N.visSaid = null; netApi('visclose?room=' + N.room, {}).catch(() => {}); }
  if (!N.visMine) return;
  if (game.inv) { game.inv.mine = true; N.visMine = false; return; }   // (the pact keeps it, and closes it with itself)
  if (Object.keys(N.guests).length) return;
  netApi('leave?room=' + N.room, {}).catch(() => {}); game.net = null;
}
function visKick(game, gid) {
  const N = game.net; if (!N || !N.guests[gid]) return;
  netApi(`leave?who=guest&gid=${gid}&room=${N.room}`, {}).catch(() => {}); netGuestGone(game, gid);
}
// (told first, so their screen says goodnight and takes them home itself)
function visSendHome(game, block) {
  const N = game.net, X = visHosting(game); if (!X || N.visBye) return; N.visBye = true;
  if (block) { visBlkSet(visBlk().filter(b => b.i !== X.id).concat({ i: X.id, n: X.name })); visChanged(game); }
  game.toast(block ? `${X.name} is blocked and on the way home` : `${X.name} is on the way home`, VIS.col);
  setTimeout(() => { if (game.net === N) visKick(game, X.gid); }, 1500);
}
const visIs = (game, pid) => { const N = game.net, G = N && N.guests && N.guests[pid]; return !!(G && G.vis); };
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const id = prof && prof.visitor; if (!id) return base(game, gid, prof);
    const N = game.net, V = visPr(game.profile), old = Object.values(N.guests).find(G => G.vis === id && G.gid !== gid); if (old) visMute(game, () => netGuestGone(game, old.gid));
    delete prof.visitor;
    if (!V.open || visBlkIds().includes(id) || Object.keys(N.guests).some(g => g !== gid) || invLive(game)) { netApi(`leave?who=guest&gid=${gid}&room=${N.room}`, {}).catch(() => {}); return; }
    const name = visClean(netName(prof)), g = VIS.goal, back = N.visLast && N.visLast.id === id && performance.now() - N.visLast.at < 90000 ? N.visLast : null;
    N.visit = back ? { ...back, gid } : { gid, id, name, lv: prof.lv || 1, cls: prof.cls || 0 };   // (a dropped line that comes back is the same visit)
    N.visBye = N.visAsk = N.visRaid = null;
    N.pq = N.visit.done ? [] : (back && back.pq) || [{ id: (N.pqSeq = (N.pqSeq || 0) + 1), kind: 'kill', need: g.need, have: 0, text: g.text }];
    visMute(game, () => base(game, gid, prof)); const G = N.guests[gid]; if (!G) { N.visit = null; return; } G.vis = id; visTag(game, gid);
    if (back) return;
    game.toast(`${name} (Lv ${prof.lv || 1}) dropped in to visit`, VIS.col); try { fgoalChime([392, 523, 659]); } catch (e) {}
    visBook(game, { id, n: name, lv: prof.lv || 1, c: prof.cls || 0 });
  };
}
function visTag(game, gid) { const w = game.world, a = w && netGuestActor(w, gid), X = visHosting(game); if (a && X) { a.label = X.name; a.marker = VIS.col; } }
{ const base = netSpawnGuest; netSpawnGuest = (game, w, G) => { const a = base(game, w, G); if (a && G.vis) visTag(game, G.gid); return a; }; }
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const N = game.net, G = N.guests[gid]; if (!G || !G.vis) return base(game, gid); const X = N.visit;
    visMute(game, () => base(game, gid)); if (X && X.gid === gid) { N.visLast = { ...X, pq: N.pq, at: performance.now() }; N.visit = null; N.pq = []; N.visBye = N.visAsk = null; }
    if (X && !game.visRaiding) game.toast(`${X.name} went home`, VIS.col); if (game.menu && game.menu.type === 'vismenu' && game.menu.who === 'host') game.closeMenu(); game.save();
  };
}
{ const base = netRemember; netRemember = (game, prof) => { if (game.visGuest || (game.net && game.net.visit) || (prof && prof.visitor)) return; return base(game, prof); }; }
{ const base = netSnapshot; netSnapshot = (game, w) => { const S = base(game, w), N = game.net, X = N && N.visit; if (X) S.vs = { id: X.gid, bye: N.visBye || undefined, ask: N.visAsk || undefined, raid: N.visRaid || undefined, done: X.done || undefined }; return S; }; }
// what a visitor asks of the host's game, beyond their keys: watering, fishing, words and the visit's own messages. Nothing else
{ const base = netTradeMsg; netTradeMsg = (game, from, m) => (visHosting(game) ? undefined : base(game, from, m)); }
{ const base = netDuelMsg; netDuelMsg = (game, from, m) => (visHosting(game) ? undefined : base(game, from, m)); }
{ const base = netPlayMsg; netPlayMsg = (game, from, m) => { if (m && m.t === 'vis') { if (visIs(game, from)) visMsg(game, from, m); return; } if (visHosting(game) && (!m || m.t !== 'fish')) return; return base(game, from, m); }; }
{
  const base = netFarmHelp;
  netFarmHelp = (game, gid) => {
    if (!visIs(game, gid)) return base(game, gid);
    const w = game.world, a = netGuestActor(w, gid), me = w.player; if (!a || !w.overworld || w.interior) return; let i = -1; w.player = a; try { i = nearPlot(w); } finally { w.player = me; }
    const pr = game.profile, P = i >= 0 && farmOf(pr)[i]; if (P && P.crop && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) < 1 && !plotWet(P)) base(game, gid);
  };
}
{ const base = netRollScan; netRollScan = (game, w) => (game.net && game.net.visit ? undefined : base(game, w)); }
{ const base = netTradeKey; netTradeKey = (game, w) => { if (game.visGuest || visHosting(game)) { game.toast('No trades or duels on a visit. A visitor can leave a gift', '#c9c1a8'); return true; } return base(game, w); }; }
{ const base = netHomeInvite; netHomeInvite = (game, w) => (game.visGuest ? false : base(game, w)); }
{ const base = netPlaySend; netPlaySend = (game, m) => { if (game.visGuest && m && m.t !== 'vis' && m.t !== 'fish') { game.toast(`Only ${game.visGuest.name} can start that here`, '#c9c1a8'); return; } return base(game, m); }; }
// the host's menus don't stop the visitor: the world goes on (and nothing can hurt the host while they read)
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    const r = base(game, w, dt);
    try { const N = game.net; if (game.menu && N && N.visit && game.scene === 'world' && w === game.world && !invLive(game)) { const I = netGuestInputs(game, w, false, dt); if (w.player) w.player.invuln = Math.max(w.player.invuln || 0, 400); stepWorld(w, dt, a => (a.netGid ? (I && I[a.netGid]) || NO_INPUT : NO_INPUT)); } } catch (e) { console.warn('visit under a menu', e); }
    return r;
  };
}

// ---------------------------------------------------------------- 5 TOGETHER: the visit's one goal
function visPaid(game, S) {
  const pr = game.profile, V = visPr(pr), d = dayNo(); if (!V.pd || V.pd.d !== d) V.pd = { d, n: 0 }; V.pd.n++;
  const coins = V.pd.n <= VIS.goal.paidDay ? S.coins : 0, exp = Math.round(expNeed(pr.lv || 1) * S.exp); pr.gold = (pr.gold || 0) + S.gold; pr.coins = (pr.coins || 0) + coins;
  visPaying = true; try { if (game.net && game.net.role === 'guest') netGainExp(game, exp); else game.gainExp(exp); } finally { visPaying = false; }
  game.toast(`DONE TOGETHER! +${S.gold} G${coins ? ` · +${coins} coins` : ''} · +${exp} EXP`, '#8fffd0'); logAdd(game, 'You finished a goal together', '#8fffd0'); try { fgoalChime([523, 659, 784]); } catch (e) {} game.save();
}
{ const base = netPqPaid; netPqPaid = (game, S) => (S && S.vis ? visPaid(game, S) : base(game, S)); }
{
  const base = netPqEvent;
  netPqEvent = (game, kind, info = {}) => {
    const X = visHosting(game); if (!X) return base(game, kind, info); const N = game.net, q = (N.pq || [])[0]; if (kind !== 'kill' || !q || X.done || !netGuestActor(game.world, X.gid)) return;
    q.have = info.mini ? q.need : q.have + 1; if (q.have < q.need) return;
    X.done = true; N.pq = []; const S = { vis: 1, gold: VIS.goal.gold, coins: VIS.goal.coins, exp: VIS.goal.exp }; visPaid(game, S); const G = N.guests[X.gid]; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyQuest', v: S });
  };
}

// ---------------------------------------------------------------- 6 and 7 GIFTS AND THE BOOK
function visBook(game, b) {   // a new line, or the gift added to today's line of the same hunter
  const V = visPr(game.profile), O = b.id && V.book.find(q => q.id === b.id && Date.now() - q.at < 12 * 3600e3 && !q.i);
  if (O) Object.assign(O, b, { at: O.at }); else V.book.unshift({ at: Date.now(), ...b }); V.book.length = Math.min(V.book.length, VIS.book); game.save();
}
function visGiftIn(game, g) {   // g: { id, name, lv, cls, i, n, at }
  const V = visPr(game.profile), d = dayNo(), name = visClean(g.name), item = g.i === 'flower' ? 'visflower' : g.i === 'meal' ? VIS_MEALS[g.n % VIS_MEALS.length] : '';
  for (const k in V.gd) if (V.gd[k] !== d) delete V.gd[k];
  const twice = V.gd[g.id] === d; V.gd[g.id] = d; const gives = item && ITEMS[item] && !twice;   // (one flower or meal a day from the same hunter)
  const note = VIS_NOTES[g.n] || VIS_NOTES[0];
  visBook(game, { id: g.id, n: name, lv: g.lv, c: g.cls, i: g.i, k: g.n, ...(g.at ? { at: g.at } : {}) });
  if (g.i === 'note') sendMail(game, { title: `A note from ${name}`, from: `${name}, Lv ${g.lv}`, text: `"${note}"\n\n${name} visited your world and left this in your visitor book.` });
  else if (gives) sendMail(game, { title: g.i === 'flower' ? `A flower from ${name}` : `A meal from ${name}`, from: `${name}, Lv ${g.lv}`, text: g.i === 'flower' ? `${name} walked through your world and left a flower at your door.` : `${name} visited while the kettle was on, and left ${ITEMS[item].name} on your table.`, gifts: { items: { [item]: 1 } } });
}
// what waited on the server while you were away
function visMail(game) {
  const V = game.profile && game.profile.visit; if (!V || !(V.open || V.was) || !invServer() || (game.net && game.net.role === 'guest') || performance.now() < (game.visMailAt || 0)) return; game.visMailAt = performance.now() + 600000;
  const pr = game.profile;
  visPost('mail', {}).then(r => {
    if (game.profile !== pr || !Array.isArray(r.list) || !r.list.length) return; const L = r.list.slice(0, 20);
    for (const g of L) { if (!g || V.got.includes(g.u)) continue; V.got.push(g.u); visGiftIn(game, { id: g.by, name: g.name, lv: g.lv, cls: g.cls, i: g.i, n: g.n, at: g.at }); } V.got = V.got.slice(-60); game.save();
    visPost('ack', { n: L.length }).catch(() => {});
  }).catch(() => {});
}
function visGive(game, m, i, n) {
  const X = game.visGuest || (game.visEcho && game.visEcho.vis); if (!X || X.gave) return; const pr = game.profile;
  const said = () => { X.gave = true; game.toast(i === 'flower' ? `You left a flower for ${X.name}` : i === 'meal' ? `You left a warm meal for ${X.name}` : `You wrote in ${X.name}'s book`, '#ffc8e0'); try { fgoalChime([659, 784]); } catch (e) {} };
  game.closeMenu();
  if (game.visGuest) { netPlaySend(game, { t: 'vis', k: 'gift', i, n }); said(); return; }
  if (!X.id) { said(); return; }
  visPost('gift', { to: X.id, name: visName(game), lv: pr.lv || 1, cls: pr.cls || 0, i, n }).then(said).catch(e => game.toast(e.code === 429 || e.code === 404 ? (e.message === 'none' ? 'Their echo has faded: the gift could not be left' : e.message) : 'The gift could not be sent. Try again in a moment', '#ffb07a'));
}
function visMsg(game, from, m) {   // (host) a visitor's own messages
  const N = game.net, X = N.visit; if (!X || X.gid !== from) return;
  if (m.k === 'gift') {
    if (X.gave || !['flower', 'meal', 'note'].includes(m.i)) return; X.gave = true; const n = clamp(m.n | 0, 0, 63);
    visGiftIn(game, { id: X.id, name: X.name, lv: X.lv, cls: X.cls, i: m.i, n }); game.toast(m.i === 'note' ? `${X.name} wrote: ${VIS_NOTES[n] || VIS_NOTES[0]}` : `${X.name} left you a ${m.i === 'flower' ? 'flower' : 'warm meal'} · in your mail`, '#ffc8e0');
  } else if (m.k === 'raid') {
    if (N.visRaid || performance.now() < (X.askT || 0)) return; X.askT = performance.now() + 20000; X.wantRaid = true;
  } else if (m.k === 'raidyes') { if (N.visAsk) { N.visAsk = null; visRaidGo(game); } }
  else if (m.k === 'raidno') { if (N.visAsk) { N.visAsk = null; game.toast(`${X.name}: maybe later`, '#c9c1a8'); } }
}
// the book on its stand at home: the game's own nightstand with an open book on it, against the back wall where there is room
function visBookPlace(w, pr) {
  const M = w.map; if (!M || !w.home || w.hall) return; const V = pr.visit; if (!V || !(V.open || (V.book || []).length)) return;
  const free = (x, y) => x > 0 && y > 0 && x < M.w - 1 && y < M.h - 1 && !!M.reach[y * M.w + x] && !w.blocked(x * T + 8, y * T + 10), away = (x, y) => (w.homeFeats || []).every(f => Math.hypot(f.x - x * T - 8, f.y - y * T - 12) > 30) && w.objects.every(o => !o.decor || !o.d || Math.hypot(o.x - x * T - 8, o.y - y * T - 14) > 16) && w.actors.every(a => Math.hypot(a.x - x * T - 8, a.y - y * T - 12) > 26) && Math.hypot(w.entry.x - x * T - 8, w.entry.y - y * T) > 44;
  // (against a side wall on open floor, a step below the wall's own furniture: a tile higher it stood hidden behind the bookshelves)
  let best = null; for (let y = 6; y < M.h - 3 && !best; y++) for (const [x, d] of [[M.w - 2, -1], [1, 1]]) if (free(x, y) && free(x, y - 1) && free(x, y + 1) && free(x + d, y) && free(x + d, y + 1) && away(x, y)) { best = { x, y }; break; }
  if (!best) return; const x = best.x * T + 8, y = best.y * T + 13;
  const o = { x, y, bottom: y, box: { x: x - 7, y: y - 7, w: 14, h: 7 }, draw: (q, now) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 8, y - 1, 16, 2); drawObjSprite('100', 50, x, y);
    const r = objRec('100', 50), by = y - (r ? r[3] : 30) - 1; ctx.fillStyle = '#5a2c18'; ctx.fillRect(x - 6, by, 12, 6); ctx.fillStyle = '#fff6dc'; ctx.fillRect(x - 5, by, 5, 5); ctx.fillRect(x, by, 5, 5); ctx.fillStyle = '#d8c49a'; ctx.fillRect(x - 1, by, 1, 5); ctx.fillStyle = '#a08a6a'; for (const [dx, dy] of [[-4, 1], [-4, 3], [1, 1], [1, 3]]) ctx.fillRect(x + dx, by + dy, 3, 1);
    const g = window.GAME, p = g && g.world && g.world.player; if (p && !g.menu && Math.hypot(p.x - x, p.y - y) < 26) (g.world.nightDraw = g.world.nightDraw || []).push(() => text('Enter: visitor book', x, by - 7, '#ffffff', 7.5));
  } };
  w.objects.push(o); w._grid = null; w.visBook = o;
}
{ const base = enterHome; enterHome = (game, door = null) => { const r = base(game, door); try { if (game.world && game.world.home && !game.visBuilding) visBookPlace(game.world, game.profile); } catch (e) { console.warn('visitor book', e); } return r; }; }

// ---------------------------------------------------------------- 4 ECHOES
// your own: the hero as drawn and fought with, and the home. Sent while OPEN MY WORLD is on, about once a day and when it changes
function visTrim(pr) {
  const keep = new Set([...Object.values(pr.eq || {}), ...(Array.isArray(pr.deck) ? pr.deck : []), ...Object.values(pr.spells || {})].filter(v => typeof v === 'string' || typeof v === 'number'));
  const clean = (v, d = 0) => (v == null || typeof v === 'boolean' ? v : typeof v === 'number' ? (Number.isFinite(v) && Math.abs(v) < 1e12 ? Math.round(v * 1000) / 1000 : 0) : typeof v === 'string' ? (v.length <= 80 ? v : undefined) : d > 5 || typeof v !== 'object' ? undefined : Array.isArray(v) ? v.slice(0, 110).map(q => { const r = clean(q, d + 1); return r === undefined ? null : r; }) : Object.fromEntries(Object.entries(v).slice(0, 110).filter(([k]) => k.length <= 40 && !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, q]) => [k, clean(q, d + 1)]).filter(e => e[1] !== undefined)));
  const o = {}; for (const k of ['cls', 'look', 'lv', 'eq', 'deck', 'spells', 'attr', 'layerChoice', 'home', 'pedestals', 'title']) if (pr[k] !== undefined) o[k] = pr[k];
  o.cards = (pr.cards || []).filter(c => keep.has(c.uid)).slice(0, 40); o.gear = (pr.gear || []).filter(g => keep.has(g.uid)).slice(0, 20); o.relics = (pr.relics || []).filter(r => (pr.pedestals || []).includes(r.uid));
  const c = clean(o); if (JSON.stringify(c).length > 26000) { c.cards = []; delete c.deck; delete c.spells; } if (JSON.stringify(c).length > 26000 && c.home) { delete c.home.decor; delete c.home.stock; } return c;
}
function visEchoShare(game, now) {
  const pr = game.profile, V = visPr(pr), gone = Date.now() - (V.echoAt || 0); if (!V.open || !invServer() || (game.net && game.net.role === 'guest')) return; if (!now && (gone < VIS.echo.share || performance.now() < (game.visShareAt || 0))) return; game.visShareAt = performance.now() + 600000;
  V.was = 1; visPost('echo', { p: visTrim(pr), blk: visBlkIds() }).then(() => { V.echoAt = Date.now(); game.save(); }).catch(() => {});
}
function visEchoOff(game) { visPr(game.profile).echoAt = 0; visPost('echo', { off: 1 }).catch(() => game.toast('Your echo could not be taken down yet. Turn the switch on and off again later', '#ffb07a')); }
// another hunter's: a whole hero built from what was sent
function visEchoHero(E) {
  const q = E.p, cls = CLASSES[q.cls] ? q.cls : 0, lv = clamp(q.lv | 0 || 1, 1, LV_TOP);
  const build = P => { P.lv = lv; P.look = Object.assign({}, P.look, q.look, { name: visClean(q.look && q.look.name) }); if (q.title) { P.title = q.title; P.titles = { [q.title]: 1 }; } return P; };
  const full = () => { const P = newProfile(cls); for (const k of VIS_COPY) if (q[k] !== undefined && q[k] !== null) P[k] = JSON.parse(JSON.stringify(q[k])); P.cards = (P.cards || []).filter(c => c && SPECIES[c.sp]); P.gear = (P.gear || []).filter(g => g && g.stats); P.relics = Array.isArray(P.relics) ? P.relics.filter(Boolean) : []; build(P); if (!P.cards.length) throw 0; makePlayerActor(P, 1, 0, 0); return P; };
  let P; try { P = full(); } catch (e) { P = build(randomProfile(cls, clamp(Math.floor(lv / 12), 0, 8))); if (q.home && typeof q.home === 'object') P.home = JSON.parse(JSON.stringify(q.home)); }
  return P;
}
const VIS_COPY = ['cards', 'gear', 'eq', 'deck', 'spells', 'attr', 'layerChoice', 'home', 'relics', 'pedestals'];
function visEchoActor(E, team, x, y) { const a = makePlayerActor(E.P, team, x, y); Object.assign(a, { coop2: true, pvp: 1, visEcho: true, marker: VIS.col, label: `ECHO · ${E.vis.name}`, driving: null, layerCd: 1e9 }); return a; }
function visEchoGo(game, E) {
  let P; try { P = visEchoHero(E); } catch (e) { console.warn('echo', e); game.closeMenu(); game.toast('That echo faded before you reached it', '#ffb07a'); return; }
  const mine = game.profile, name = netName(P); game.closeMenu(); visShut(game);
  const at = visOut(game) ? { x: game.world.player.x, y: game.world.player.y } : null; if (!at) { game.goTown('home'); if (game.world.interior && game.outside) exitHouse(game); }
  const vis = { id: E.id || '', name, lv: P.lv, cls: P.cls, gave: false }; game.visBuilding = true;
  visMute(game, () => { game.profile = P; try { enterHome(game, null); } catch (e) { console.warn('echo home', e); } finally { game.profile = mine; game.visBuilding = false; } });
  const w = game.world; if (!w.home) { game.toast('That echo faded before you reached it', '#ffb07a'); return; }
  if (at) w.door = { x: at.x, y: at.y - 16, place: '' };   // (you step back out where the archway stood)
  w.visHome = P; w.name = `${name}'s Home`;
  for (const o of w.objects) if (typeof o.draw === 'function') { const d = o.draw; o.draw = (...a) => { const me = game.profile; game.profile = P; try { return d(...a); } finally { game.profile = me; } }; }
  const p = w.player, V = game.visEcho = { P, vis, w0: w, plain: !!E.plain, in: true, hunt: false, have: 0, D: {}, cast: 0 }, s = findOpen(w, w.map.w * T / 2 + 26, w.map.h * T / 2 + 18); V.a = visEchoActor(V, p.team, s.x, s.y); V.a.dir = 2; V.w = w; w.actors.push(V.a);
  visRec(mine, vis.id); bumpStat('visits'); visStamp(game, vis);
  game.banner = { kind: 'event', title: `${name.toUpperCase()}'S WORLD`, sub: E.plain ? 'An echo · a copy of a real hunter. The home is a guess' : 'An echo · a copy of a real hunter and their home', t: 0, dur: 3600 };
  setTimeout(() => { if (game.visEcho === V) game.toast(`Walk up to ${name} and press Enter`, VIS.col); }, 3800);
}
function visEchoEnd(game, quiet) {
  const E = game.visEcho; if (!E) return; game.visEcho = null; for (const W of [E.w, game.world, game.outside]) if (W && W.actors) { if (E.a && W.actors.includes(E.a)) W.rings.push({ x: E.a.x, y: E.a.y, r: 18, t: 0, col: VIS.col }); W.actors = W.actors.filter(a => a !== E.a); }
  if (!quiet) game.toast(E.done ? `${E.vis.name}'s echo fades, smiling` : `You left ${E.vis.name}'s world`, VIS.col);
}
// (world.js drawActor) the name over an echo, a visitor, or the hunter you visit, in place of the small arrow
function visOver(a, y) {
  const g = window.GAME; if (!g || g.scene !== 'world' || !g.world) return false;
  let n = ''; if (a.visEcho) n = a.label; else if (g.visGuest && a.netWho === 'h') n = g.visGuest.name; else if (a.netGid && !g.visGuest) { const V = visHosting(g); if (V && V.gid === a.netGid) n = V.name; }
  if (!n) return false; const W = g.world, x = a.x; (W.lateDraw = W.lateDraw || []).push(() => worldTag([[n, a.visEcho ? '#bfe6ff' : '#ffe9a8', 8]], x, y - 48)); return true;
}
function visEchoTick(game, dt) {
  const E = game.visEcho; if (!E) return; const w = game.world, p = w && w.player; if (game.scene !== 'world' || !p) { visEchoEnd(game, true); return; }
  if (w === E.w0) return;
  if (E.in) { E.in = false; if (!E.hunt) { visEchoEnd(game); return; } }
  if (E.done && (E.done += dt) > 5000) { visEchoEnd(game); return; }
  const ok = w.overworld && !w.interior && !w.home && !invLive(game) && !game.omg && !game.riv; let a = E.a && !E.a.remove && w.actors.includes(E.a) ? E.a : null;
  if (!ok) { if (a) w.actors = w.actors.filter(q => q !== a); return; }
  if (!a) {
    if (p.dead) return; const s = findOpen(w, p.x + 24, p.y + 6); a = E.a = visEchoActor(E, p.team, s.x, s.y); E.w = w;
    a.atk = Math.min(a.atk, p.atk * 0.6); a.spellAmp = Math.min(a.spellAmp || 0, -40); a.maxHp = clamp(a.maxHp, Math.round(p.maxHp * 0.7), Math.round(p.maxHp * 1.5)); a.hp = a.maxHp;   // (company, not a carry)
    w.actors.push(a); w.rings.push({ x: a.x, y: a.y, r: 18, t: 0, col: VIS.col }); return;
  }
  if (a.dead) { if ((E.downT = (E.downT || 0) + dt) > VIS.echo.up) { E.downT = 0; w.actors = w.actors.filter(q => q !== a); } return; } E.downT = 0;
  if (Math.hypot(a.x - p.x, a.y - p.y) > VIS.echo.lost) { const s = findOpen(w, p.x - 22, p.y + 6); a.x = s.x; a.y = s.y; a.vx = a.vy = 0; w.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col: VIS.col }); }
}
// how an echo moves: beside you, and at the nearest monster when one is close (the hunting helper's way, hunt.js)
function visEchoInput(w, a, E, dt) {
  const p = w.player; if (a.dead || w.hitStop > 0 || p.dead) return NO_INPUT; E.cast -= dt;
  let foe = E.done ? null : autoFoe(w, a); if (foe && (Math.hypot(foe.x - p.x, foe.y - p.y) > VIS.echo.see || Math.hypot(foe.x - a.x, foe.y - a.y) > VIS.echo.see)) foe = null;
  const t = foe || p, dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy), S = (CLASSES[E.P.cls] || {}).style, far = !foe ? VIS.echo.near : S === 'mage' || S === 'bow' ? 95 : 26, out = { ...NO_INPUT, spell: [false, false, false] };
  if (d > far || (foe && Math.abs(dy) > (far > 50 ? 40 : 16))) { const q = d > 40 ? invPathDir(w, a, t, E.D) : { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }; out.mx = q.x; out.my = q.y; }
  if (foe && d < far + 8) { a.dir = dirTo(dx, dy); out.atk = Math.floor(performance.now() / 110) % 2 === 0; }
  if (foe && d < 120 && E.cast <= 0) for (let i = 0; i < 3; i++) { const s = a.spells[i]; if (s && !(a.cds[i] > 0) && a.mp >= s.mp) { out.spell = [i === 0, i === 1, i === 2]; a.dir = dirTo(dx, dy); E.cast = 2600; break; } }
  return out;
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const g = window.GAME, E = g && g.visEcho; if (!E || !E.a || E.w !== w || w === E.w0) return base(w, dt, inputFor); return base(w, dt, a => (a === E.a ? visEchoInput(w, a, E, dt) : inputFor(a))); }; }
{
  const base = onMonsterKill;
  onMonsterKill = function (g, w, m, ...r) {
    const out = base.call(this, g, w, m, ...r), E = g && g.visEcho;
    try { if (E && E.hunt && !E.done && m && !m.ally && !m.dummy && E.w === w) { E.have = m.miniBoss ? VIS.goal.need : E.have + 1; if (E.have >= VIS.goal.need) { E.done = 1; visPaid(g, { gold: VIS.goal.gold, coins: VIS.goal.coins, exp: VIS.goal.exp }); E.a.say = { s: 'That was a good hunt.', t: 3500 }; } } } catch (e) { console.warn('echo goal', e); }
    return out;
  };
}
{
  const base = homeInteract;
  homeInteract = (game, w) => {
    if (!w.visHome) return base(game, w); const E = game.visEcho, p = w.player;
    if (E && E.a && Math.hypot(E.a.x - p.x, E.a.y - p.y) < 34) { game.openMenu(visMenu('echo')); return true; }
    if ((w.homeFeats || []).some(o => Math.hypot(p.x - o.x, p.y - o.y) < 24)) game.toast(`That belongs to ${netName(w.visHome)}`, '#c9c1a8');
    return true;
  };
}

// ---------------------------------------------------------------- 9 RAID TOGETHER
function visRaidGo(game) {
  const N = game.net, X = visHosting(game); if (!X || N.visRaid || game.visRaiding) return; game.visRaiding = true; game.toast('Opening a raid room for the two of you…', VIS.col);
  netApi('host', { seed: WORLD_SEED, profile: game.profile }).then(r => {
    if (game.net !== N || !N.visit) { netApi('leave?room=' + r.room, {}).catch(() => {}); game.visRaiding = false; return; }
    N.visRaid = { room: r.room, seed: WORLD_SEED };   // (in every picture for a moment, so the visitor surely has it)
    setTimeout(() => {
      if (game.net !== N) { game.visRaiding = false; return; }
      netApi('leave?room=' + N.room, {}).catch(() => {}); for (const W of [game.world, game.outside]) if (W && W.actors) W.actors = W.actors.filter(a => !a.netGid);
      if (game.inv) { invKeep(game); game.inv = null; }
      game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
      addEventListener('pagehide', () => { const M = game.net; if (M && M.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + M.room))); });
      orState(game.profile).last = null; game.closeMenu(); game.goTown('home'); orEnterRoom(game); if (game.world.oraid) game.world.oraid.mergeT = 40000; game.visRaiding = false;   // (not merged into another room before the friend is here)
    }, 1600);
  }).catch(() => { game.visRaiding = false; game.toast('The raid room could not be opened. Try again in a moment', '#ffb07a'); });
}
function visRaidAsk(game) {
  if (game.visGuest) { netPlaySend(game, { t: 'vis', k: 'raid' }); game.toast(`You asked ${game.visGuest.name} to raid together`, VIS.col); return; }
  const N = game.net, X = visHosting(game); if (!X || N.visAsk) return; N.visAsk = Date.now() % 1e9; game.toast(`You asked ${X.name} to raid together`, VIS.col); setTimeout(() => { if (N.visAsk) { N.visAsk = null; if (game.net === N) game.toast('No answer about the raid', '#c9c1a8'); } }, 25000);
}

// ---------------------------------------------------------------- THE VISIT MENU (the VISIT button, / or Esc for a visitor)
function visMenu(who, page = '') { return { type: 'vismenu', who, page, cur: 0, scroll: 0, t: 0 }; }
const visWho = (game, m) => (m.who === 'guest' ? game.visGuest : m.who === 'host' ? visHosting(game) : game.visEcho && game.visEcho.vis);
function visRows(game, m) {
  const X = visWho(game, m) || {}, E = game.visEcho;
  if (m.page === 'say') return [...NCHAT.map((s, i) => ({ id: 'chat', i, name: s, draw: VIC.note })), ...NEMOTE.list.map((s, i) => ({ id: 'chat', i: NEMOTE.base + i, name: s, col: '#c8f0ff', sub: 'Emote', draw: VIC.face }))];
  if (m.page === 'gift') return [{ id: 'gift', i: 'flower', n: 0, name: 'A flower', sub: 'Left at their door', draw: VIC.flower }, { id: 'gift', i: 'meal', n: Math.floor(Date.now() / 1000) % VIS_MEALS.length, name: 'A warm meal', sub: 'Left on their table', draw: VIC.meal }, ...VIS_NOTES.map((s, n) => ({ id: 'gift', i: 'note', n, name: `"${s}"`, sub: 'A note in their visitor book', draw: VIC.note }))];
  const gift = { id: 'pgift', name: 'LEAVE A GIFT', sub: X.gave ? 'You left one already' : 'A flower, a meal or a note. It costs you nothing', dim: !!X.gave, draw: VIC.gifts }, say = { id: 'psay', name: 'SAY SOMETHING', sub: 'Ready-made words and emotes', draw: VIC.note }, raid = { id: 'raid', name: 'RAID TOGETHER', sub: 'You both go to one raid room', draw: VIC.boss };
  if (m.who === 'guest') return [gift, say, raid, { id: 'home', name: 'GO HOME', sub: 'Back to your own world', draw: VIC.go }];
  if (m.who === 'host') return [say, raid, { id: 'bye', name: 'SEND HOME', sub: `${X.name || 'Your visitor'} goes home, and may come again`, draw: VIC.go }, { id: 'block', name: 'BLOCK', col: '#ffb0a0', sub: 'Sent home, and never matched with you again', draw: VIC.block }, { id: 'close', name: 'CLOSE MY WORLD', sub: 'Your visitor goes home and nobody else drops in', draw: VIC.shut }];
  return [gift, { id: 'hunt', name: E && E.hunt ? 'HUNTING TOGETHER' : 'HUNT TOGETHER', dim: !!(E && E.done), sub: E && E.done ? 'You did it already' : 'They come along to your Wilds: 20 monsters or a mini boss', draw: VIC.sword }, { id: 'home', name: 'GO HOME', sub: 'Back to your own world', draw: VIC.go }];
}
MAIN_MENU_UPDATE.vismenu = (game, m, dt) => {
  m.t += dt; const X = visWho(game, m); if (!X) { game.closeMenu(); return; } const rows = visRows(game, m), N = panelNav(m, rows.length), E = game.visEcho;
  if (N.back || btnHit(VIS_CLOSE)) { if (m.page) { m.page = ''; m.cur = m.scroll = 0; } else game.closeMenu(); return; }
  if (!N.ok || m.t < 250) return; const r = rows[m.cur]; if (!r || r.dim) return;
  if (r.id === 'psay' || r.id === 'pgift') { m.page = r.id.slice(1); m.cur = m.scroll = 0; m.t = 0; }
  else if (r.id === 'chat') { game.closeMenu(); netChatSay(game, r.i); }
  else if (r.id === 'gift') visGive(game, m, r.i, r.n);
  else if (r.id === 'raid') { game.closeMenu(); visRaidAsk(game); }
  else if (r.id === 'home') { game.closeMenu(); if (m.who === 'guest') visHome(game, `You visited ${X.name}`); else { const w = game.world; if (E) E.hunt = false; if (w.visHome) exitHouse(game); if (game.visEcho) visEchoEnd(game); } }
  else if (r.id === 'bye' || r.id === 'close') { game.closeMenu(); visSendHome(game); if (r.id === 'close') { visPr(game.profile).open = false; game.save(); visEchoOff(game); } }
  else if (r.id === 'block') zAsk({ title: 'BLOCK THIS HUNTER?', name: X.name, lines: ['They go home now and are never matched with you.', 'You can undo it on the WANDER screen.'], yes: 'BLOCK', no: 'CANCEL', col: '#ffb0a0', onYes: () => { game.closeMenu(); visSendHome(game, true); } });
  else if (r.id === 'hunt' && E) { E.hunt = true; game.closeMenu(); if (game.world.visHome) exitHouse(game); game.toast(`${X.name} comes along · defeat ${VIS.goal.need} monsters or a mini boss`, '#8fffd0'); }
};
MAIN_MENU_DRAW.vismenu = (game, m, now) => { const X = visWho(game, m) || {}; panelMenu(m, { title: m.page === 'say' ? 'SAY SOMETHING' : m.page === 'gift' ? 'LEAVE A GIFT' : m.who === 'host' ? 'YOUR VISITOR' : m.who === 'echo' ? 'AN ECHO' : 'VISITING', rows: visRows(game, m), info: `${X.name || ''} · Lv ${X.lv || 1} ${visClass(X.cls || 0)}`, buttons: [VIS_CLOSE] }, now); };

// ---------------------------------------------------------------- the button, the goal line, the waiting screen, and each frame
const visBtnWho = game => (game.scene !== 'world' || !game.world || game.menu ? '' : game.visGuest && game.net ? 'guest' : visHosting(game) ? 'host' : game.visEcho && !game.visEcho.done ? 'echo' : game.net && game.net.visOn && !game.world.rift ? 'open' : '');
function visBtnHit(game) { const B = VIS.btn; return !!visBtnWho(game) && (hit(VIS.key) || clicked(B.x, B.y, B.w, B.h)); }
{
  const base = updateWorldScene;
  updateWorldScene = dt => {
    const game = window.GAME, w = game.world, p = w && w.player;
    if (p && !p.dead && !game.menu) {
      if (visBtnHit(game)) { const k = visBtnWho(game); pressed.clear(); mouse.click = false; game.openMenu(k === 'open' ? wanderMenu() : visMenu(k)); return; }
      if (hit('Enter')) {
        if (visNearArch(game)) { pressed.delete('Enter'); game.openMenu(wanderMenu()); return; }
        const B = w.visBook; if (B && Math.hypot(B.x - p.x, B.y - p.y) < 26) { pressed.delete('Enter'); game.openMenu(wanderMenu(1)); return; }
      }
      const X = visHosting(game); if (X && X.wantRaid) { X.wantRaid = false; zAsk({ title: 'RAID TOGETHER?', name: `${X.name} asks you along`, nameCol: VIS.col, col: VIS.col, yes: "LET'S GO", no: 'NOT NOW', lines: ['You both leave for one raid room.'], onYes: () => visRaidGo(game), onNo: () => netChatSay(game, 2) }); }
    }
    return base(dt);
  };
}
{
  const base = playTick;
  playTick = (game, dt) => {
    base(game, dt); if (!game.profile || game.scene === 'title') return;
    try { visEchoTick(game, dt); visWildTick(game, dt); if ((game.visT = (game.visT || 0) - dt) <= 0) { game.visT = 1000; visHostTick(game); visEchoShare(game); visMail(game); } } catch (e) { if (!game.visErr) { game.visErr = 1; console.warn('visit', e); } }
  };
}
for (const k of ['goHub', 'goTraining', 'goArena', 'backToTitle']) { const base = GAME[k]; if (typeof base === 'function') GAME[k] = function (...a) { try { if (this.visEcho) visEchoEnd(this, true); if (this.net && this.net.role === 'host' && !invLive(this)) visShut(this); } catch (e) { console.warn('visit', e); } return base.apply(this, a); }; }
{ const base = orFindMenu; orFindMenu = (...a) => { const g = window.GAME; try { if (g && g.net && g.net.role === 'host') visShut(g); } catch (e) {} return base(...a); }; }
{
  const base = drawToasts;
  drawToasts = dt => {
    const game = window.GAME, now = performance.now(), W = game && visWaiting(game), k = game && visBtnWho(game);
    if (k) {
      const B = VIS.btn, hot = k !== 'open'; rgPlate(B.x, B.y, B.w, B.h, hot ? VIS.col : 'rgba(143,216,255,0.5)', hot ? '#1c4a66' : '#1c2c38', hot ? '#0e2838' : '#101a22'); text(hot ? 'VISIT' : 'OPEN', B.x + B.w / 2, B.y + B.h / 2 + 0.5, hot ? '#ffffff' : '#b8e4ff', 7);
      const E = game.visEcho; if (k === 'echo' && E.hunt) { const s = `TOGETHER · ${VIS.goal.text}  ${Math.min(E.have, VIS.goal.need)}/${VIS.goal.need}`, w = textW(s, 7.5) + 16; rgPlate(VW / 2 - w / 2, 66, w, 14, VIS.col, '#1c3a4c', '#0c1a24'); text(s, VW / 2, 73.5, '#ffffff', 7.5); }
    }
    if (W) visPanel(W === 'raid' ? 'ONLINE RAID' : 'WANDER', game.visLeaving ? 'Going home…' : W === 'raid' ? 'Joining the raid room…' : game.visGuest ? `Stepping into ${game.visGuest.name}'s world…` : 'Stepping into another world…', W === 'raid' ? 'The raid room opens in a moment' : 'You visit as a friendly guest. Leave whenever you like', now, game.net && !game.visLeaving ? 'CANCEL  [Esc]' : '', 1);
    return base(dt);
  };
}
