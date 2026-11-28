'use strict';
// K7 (batch 6, 2026-11-27) BEDTIME STORY: the first time each real day your hero lies down in their own bed (either choice of
// bedtime.js, NAP or SLEEP FOR THE NIGHT), the room goes dark and Grandpa tells a short tale of that day in a little storybook:
// where you went, the monsters you sent home, the Guardians, levels, cards found, fish caught, gold and photos. The words appear
// letter by letter with a soft music-box note for each line (cues.js cueNote), then the sleep goes on as before.
// Enter or a tap shows the whole page at once, then closes it; Esc closes it any time. Later sleeps that day just sleep.
// What the day held: pr.bedTale (new, optional; an old save without it simply starts one) keeps the day's start counts, the
// places seen today (a light check every few seconds) and the last day a tale was told. Sessions earlier today that ended
// before pr.bedTale was started come from the diary (diary.js pr.diary, read only). Co-op rooms keep the plain sleep.
const BTALE = { cps: 30, typeAt: 900, fadeIn: 600, fadeOut: 650, wait: 30000, places: 6, vol: 0.045,
  B: { x: 96, y: 34, w: 448, h: 292 }, size: 8.5, col: '#ffe9c8', notes: [392, 440, 523, 587, 659, 784] };
const btaleDayNo = (t = Date.now()) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
const btaleHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function btaleCounts(pr) {
  const st = pr.stats || {}, F = (pr.town && pr.town.fish) || {};
  let fish = 0; for (const k in F) fish += (F[k] && F[k].n) || 0;
  return { kills: st.kills || 0, cards: (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length, gold: pr.gold || 0,
    lv: pr.lv || 1, guardians: Object.keys(pr.cleared || {}).length, photos: st.photos || 0, fish };
}
// what the diary says of sessions today that ended before `before` (the recap's own words, sessionrecap.js recapBuild)
function btaleDiary(pr, before) {
  const o = { kills: 0, cards: 0, gold: 0, lv: 0, guardians: 0, photos: 0, fish: 0 }, today = btaleDayNo();
  for (const e of Array.isArray(pr.diary) ? pr.diary : []) {
    if (!e || !e.at || e.at >= before || btaleDayNo(e.at) !== today) continue;
    for (const p of e.parts || []) {
      let r;
      if ((r = /^(\d+) monsters/.exec(p))) o.kills += +r[1];
      else if ((r = /^\+(\d+) level/.exec(p))) o.lv += +r[1];
      else if ((r = /^(\d+) new card/.exec(p))) o.cards += +r[1];
      else if ((r = /^\+(\d+) G$/.exec(p))) o.gold += +r[1];
      else if (/^a Guardian/.test(p)) o.guardians += 1;
      else if ((r = /^(\d+) Guardians/.exec(p))) o.guardians += +r[1];
      else if ((r = /^(\d+) photo/.exec(p))) o.photos += +r[1];
    }
  }
  return o;
}
// today's page of pr.bedTale, started fresh on a new day (the day a tale was last told is kept)
function btaleToday(pr) {
  const day = btaleDayNo(); let T = pr.bedTale;
  if (!T || typeof T !== 'object' || T.day !== day || !T.s0) {
    const now = Date.now();
    T = pr.bedTale = { day, at: now, s0: btaleCounts(pr), pre: btaleDiary(pr, now), places: [], told: (T && typeof T === 'object' && T.told) || 0 };
  }
  if (!Array.isArray(T.places)) T.places = [];
  return T;
}
// a place's short name: "Twilight Grove · Mossy Path (2/5)" is told as "Twilight Grove"
function btalePlace(w) {
  if (!w || !w.name || w.home || w.hall || w.interior || w.doorRoom) return '';
  return String(w.name).replace(/\s*\([^)]*\)\s*$/, '').split(' · ')[0].trim();
}
setInterval(() => {
  try {
    const G = window.GAME, pr = G && G.profile, w = G && G.world;
    if (!pr || G.scene !== 'world' || !w || (G.net && G.net.role === 'guest')) return;
    const T = btaleToday(pr), p = btalePlace(w);
    if (p && !T.places.includes(p)) { T.places.push(p); if (T.places.length > BTALE.places) T.places.shift(); }
  } catch (e) {}
}, 4000);
// ---- the tale
const btaleThe = p => (/^(the|a|an) /i.test(p) || (!/\s/.test(p) && !/^(Dojo)$/i.test(p)) ? p : 'the ' + p);
function btaleLines(game) {
  const pr = game.profile, T = btaleToday(pr), a = T.s0, b = btaleCounts(pr), q = T.pre || {};
  const d = k => Math.max(0, (b[k] - a[k]) + (q[k] || 0));
  const name = (pr.look && pr.look.name) || 'our hero';
  let cls = 'hunter'; try { cls = className(pr.cls) || cls; } catch (e) {}
  const R = rng(btaleHash(`${T.day}|${name}|${cls}`)), pick = L => L[Math.floor(R() * L.length)];
  const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const P = T.places.map(btaleThe), out = [];
  const ev = [];
  const g = d('guardians'), lv = d('lv'), k = d('kills'), f = d('fish'), c = d('cards'), gold = d('gold'), ph = d('photos');
  if (g) ev.push(g === 1 ? pick(['A great Guardian rose up, tall as a tower, and the hero beat it all the same.', 'Then came a Guardian, old and grumbling, and it was beaten fair and square.', 'Deep in the wild a Guardian stood guard. Not any more.'])
    : pick([`${g} great Guardians rose up that day, and one by one they bowed.`, `Not one, but ${g} Guardians were beaten. Grandpa still can't believe it.`]));
  if (lv) ev.push(pick([`By evening the hero felt stronger: Level ${b.lv} now!`, `Something in the hero grew a little bigger, all the way to Level ${b.lv}.`, `The road taught them well, and they reached Level ${b.lv}.`]));
  if (k) ev.push(k < 6 ? (k === 1 ? 'A single grumpy monster got in the way, and was sent off home.' : pick([`A few grumpy monsters got in the way, and were sent off home.`, `${k} monsters tried to be fierce. It did not go well for them.`]))
    : pick([`${k} monsters stood in the way. Not one of them stood for long.`, `The hero's blade sang ${k} times, and the monsters ran off to bed.`, `${k} monsters learned that day to keep out of the hero's path.`]));
  if (f) ev.push(pick([`By the water, ${f} fish took the bait and came home in the basket.`, `They sat a while with a fishing line, and ${f} fish said hello.`, `The river was kind: ${f} fish, shining like coins.`]));
  if (c) ev.push(pick([`Along the way they found ${s(c, 'new card')}, tucked away like little treasures.`, `${c === 1 ? 'A new card' : `${c} new cards`} found their way into the hero's deck.`, `In the grass and the dark corners, ${s(c, 'card')} waited to be found.`]));
  if (gold) ev.push(pick([`Their purse grew heavier by ${gold} gold, jingling all the way.`, `${gold} gold coins clinked in the hero's pocket.`]));
  if (ph) ev.push(pick([`They stopped ${ph === 1 ? 'once' : `${ph} times`} to keep a picture of the view.`, `And they kept ${s(ph, 'picture')}, so the day would not be forgotten.`]));
  if (!ev.length && !P.length) {
    out.push(pick([`Once, there was a ${cls} named ${name}.`, `Once upon a time lived ${name}, a ${cls} with a good heart.`]));
    out.push(pick(['Today the hero stayed close to home, and the kettle sang.', 'Today nothing much happened at all. The clouds went by, slowly.', 'Today was a quiet one. The hero rested, and the world waited.']));
    out.push(pick(['Some days are for resting, and those are good days too.', 'Even the bravest heroes need a day like this.']));
    out.push(pick(['Sleep well, little hunter. Tomorrow is another story.', 'Close your eyes now. Grandpa will keep the fire going.']));
    return out;
  }
  out.push(pick([`Once, a brave ${cls} named ${name} set out from home.`, `Once upon a time, ${name} the ${cls} laced up their boots.`, `There was once a ${cls} called ${name}, and this is their day.`]));
  if (P.length === 1) out.push(pick([`They walked into ${P[0]}, one careful step at a time.`, `The path carried them to ${P[0]}, and they went bravely on.`, `Their road led into ${P[0]}, and the wind came along too.`]));
  else if (P.length) {
    const last = P[P.length - 1], mid = P.slice(Math.max(0, P.length - 3), -1);
    out.push(pick([`From ${mid.join(', ')} they wandered all the way to ${last}.`, `They walked through ${mid.join(' and ')}, and on to ${last}.`]));
  }
  if (!ev.length) out.push(pick(['Nothing much happened there, and that was just fine.', 'They looked about, and listened, and that was enough.']));
  out.push(...ev.slice(0, 4));
  out.push(pick([`And now ${name} is home, warm in bed, and the fire is low.`, 'And so the hero came home, and the stars came out to watch.', 'Then the hero came home, tired and happy, as heroes should.']));
  out.push(pick(['Sleep well, little hunter. Tomorrow is another story.', 'Close your eyes now. Grandpa will keep the fire going.', 'Goodnight. The monsters are sleeping too.']));
  return out.slice(0, 8);
}
// ---- its page: rows (wrapped lines) with the line each belongs to
function btaleStart(game, m) {
  const pr = game.profile, T = btaleToday(pr); T.told = T.day;
  const lines = btaleLines(game), B = BTALE.B, maxW = B.w - 64, rows = [];
  lines.forEach((L, li) => { let W; try { W = wrapLines(L, maxW, BTALE.size, true); } catch (e) { W = [L]; } (W.length ? W : [L]).forEach(r => rows.push({ s: r, li })); });
  let n = 0; for (const r of rows) { r.c0 = n; n += r.s.length + 6; }
  m.tale = { t: 0, rows, total: n, shown: 0, line: -1, out: 0, full: 0 };
}
function btaleNote(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.17, BTALE.vol));
  } catch (e) {}
}
function btaleUpdate(game, m, dt) {
  const S = m.tale; S.t += dt;
  if (S.out) { S.out += dt; if (S.out >= BTALE.fadeOut) { S.over = true; m.t = 500; } return; }
  const ty = S.t - BTALE.typeAt;
  if (ty > 0 && S.shown < S.total) S.shown = Math.min(S.total, S.shown + dt * BTALE.cps / 1000);
  const cur = S.rows.filter(r => r.c0 <= S.shown).pop();
  if (ty > 0 && cur && cur.li !== S.line) { S.line = cur.li; btaleNote(cur.li === 0 ? [392, 523, 659] : [BTALE.notes[(cur.li * 2) % BTALE.notes.length]]); }
  if (S.shown >= S.total && !S.full) S.full = S.t;
  if (S.t < 350) return;
  const k = navInput(), tap = !!mouse.click;
  if (k.back) { S.out = 1; return; }
  if (k.ok || tap) { if (S.shown < S.total) { S.shown = S.total; S.full = S.t; } else S.out = 1; return; }
  if (S.full && S.t - S.full > BTALE.wait) S.out = 1;
}
function btaleGrandpa() {
  if (BTALE.gp !== undefined) return BTALE.gp;
  try { const id = typeof GRANDPA !== 'undefined' ? GRANDPA.npc : '107'; if (!D.npcs[id]) return (BTALE.gp = null); const a = baseActor('npc', 2, 0, 0); Object.assign(a, { npc: id, h: 26 }); BTALE.gp = a; } catch (e) { BTALE.gp = null; }
  return BTALE.gp;
}
function btaleDraw(game, m, now) {
  const S = m.tale, B = BTALE.B;
  ctx.fillStyle = `rgba(4,4,14,${Math.min(1, S.t / BTALE.fadeIn)})`; ctx.fillRect(0, 0, VW, VH);
  let a = Math.max(0, Math.min(1, (S.t - 250) / 550)); if (S.out) a *= Math.max(0, 1 - S.out / BTALE.fadeOut); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  // a few faint stars round the book
  for (let i = 0; i < 14; i++) { const x = (btaleHash('sx' + i) % VW), y = (btaleHash('sy' + i) % VH); if (x > B.x - 6 && x < B.x + B.w + 6 && y > B.y - 6 && y < B.y + B.h + 6) continue; ctx.globalAlpha = a * (0.35 + 0.3 * Math.sin(now / 900 + i * 1.7)); ctx.fillStyle = '#e8dcff'; ctx.fillRect(x, y, 1.5, 1.5); }
  ctx.globalAlpha = a;
  panel(B.x, B.y, B.w, B.h, '#c9a85a', 'rgba(30,20,13,0.97)');
  ctx.strokeStyle = 'rgba(224,184,96,0.45)'; ctx.lineWidth = 1; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 4); ctx.stroke();
  drawSlatePage({ x: B.x + 10, y: B.y + 40, w: B.w - 20, h: B.h - 64 });
  const gp = btaleGrandpa(); if (gp && typeof drawDialogPortrait === 'function') { try { drawDialogPortrait(gp, B.x + 12, B.y + 6, 30, now); } catch (e) {} }
  goldTitle('GRANDPA’S BEDTIME STORY', B.x + B.w / 2, B.y + 21, 11, now);
  const top = B.y + 58, room = B.h - 94, rh = Math.min(22, room / Math.max(1, S.rows.length - 1)), x0 = B.x + 32;
  S.rows.forEach((r, i) => {
    const n = Math.floor(S.shown - r.c0); if (n <= 0) return;
    const y = top + i * rh;
    if (n >= r.s.length) { text(r.s, x0, y, BTALE.col, BTALE.size, 'left'); return; }
    const w = textW(r.s.slice(0, n), BTALE.size);
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 2, y - 12, w + 2, 24); ctx.clip(); text(r.s, x0, y, BTALE.col, BTALE.size, 'left'); ctx.restore();
  });
  const hint = S.shown < S.total ? 'Enter / tap: show it all · Esc: sleep now' : 'Enter / tap: goodnight';
  text(hint, B.x + B.w / 2, B.y + B.h - 12, '#d8ccb0', 7);
  ctx.restore();
}
// ---- into the bed (outermost wrap, after homelife.js and bedtime.js)
{
  const us = updateSleep;
  updateSleep = (game, m, dt) => {
    if (m.tale && !m.tale.over) { btaleUpdate(game, m, dt); return; }
    const out = us(game, m, dt);
    if (!m.taleSeen && !m.ask && game.menu === m) {
      m.taleSeen = true;
      try {
        const pr = game.profile;
        if (pr && !game.net && game.world && game.world.home && !m.done && m.t < 200 && btaleToday(pr).told !== btaleDayNo()) { btaleStart(game, m); m.t = 0; }
      } catch (e) { console.warn('bedstory', e); m.tale = null; }
    }
    return out;
  };
  const ds = drawSleep;
  drawSleep = (game, m, now) => { if (m.tale && !m.tale.over) { try { btaleDraw(game, m, now); } catch (e) { m.tale.over = true; m.t = 500; } return; } return ds(game, m, now); };
}
