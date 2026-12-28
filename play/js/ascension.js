'use strict';
// ASCENSION (2026-11-26, end-game step 1; the user: "let's work on end game content ... let's start"). Past level 99 EXP keeps
// filling the bar: every expNeed(99) of it is an ASCENSION LEVEL, with no cap, and each one gives a point to spend on a small
// lasting bonus (ASC.bonus). Calm by design: nothing is lost, points wait, and they can be moved later (free reset, here).
// pr.asc = { lv, pts, b: { id: points } }. At level 99 pr.exp holds the progress to the next Ascension level, so the HUD's EXP
// line simply keeps filling. The screen opens from the pause menu (ASCENSION), and from a click on the HUD's level badge.
const ASC = { col: '#ffd86a',
  need: () => expNeed(MAX_LV),
  bonus: [   // per point: hp / mp / atk in % of the total, crit and def flat, spd flat
    { id: 'vigor', name: 'Vigor', per: 1, unit: '% max HP', apply: (st, n) => { st.hp = Math.round(st.hp * (1 + n / 100)); } },
    { id: 'might', name: 'Might', per: 1, unit: '% attack', apply: (st, n) => { st.atk = Math.round(st.atk * (1 + n / 100) * 10) / 10; } },
    { id: 'focus', name: 'Focus', per: 1, unit: '% max MP', apply: (st, n) => { st.mp = Math.round(st.mp * (1 + n / 100)); } },
    { id: 'aim', name: 'Keen Eye', per: 0.25, unit: '% critical', apply: (st, n) => { st.crit = (st.crit || 0) + n * 0.25; } },
    { id: 'guard', name: 'Iron Skin', per: 0.5, unit: ' defence', apply: (st, n) => { st.def = (st.def || 0) + n * 0.5; } },
    { id: 'spell', name: 'Arcana', per: 1, unit: '% spell power', apply: (st, n) => { st.spellAmp = (st.spellAmp || 0) + n; } },
  ] };
const ascOf = pr => { const A = pr.asc = pr.asc || { lv: 0, pts: 0, b: {} }; A.b = A.b || {}; return A; };
// the bonuses, on top of everything else (defs.js profileStats)
{ const base = profileStats; profileStats = pr => { const st = base(pr); if (pr && pr.asc) for (const B of ASC.bonus) { const n = (pr.asc.b || {})[B.id] || 0; if (n) B.apply(st, n); } return st; }; }
// (2026-12-27: past level 101 each new level gives an Ascension point too, so climbing on to 150, 200 and 250 costs nobody theirs)
function ascLevels(game, ups) {
  const pr = game.profile, n = Math.min(ups, (pr.lv || 1) - MAX_LV); if (!(n > 0)) return; const A = ascOf(pr); A.lv += n; A.pts += n;
  game.toast(`+${n} Ascension point${n > 1 ? 's' : ''} (pause menu: ASCENSION)`, ASC.col);
}
// EXP past the limit
function ascGain(game, n) {
  const pr = game.profile, A = ascOf(pr), need = ASC.need(); pr.exp = (pr.exp || 0) + n; let ups = 0;
  while (pr.exp >= need) { pr.exp -= need; A.lv++; A.pts++; ups++; }
  if (!ups) return;
  const p = game.world && game.world.player;
  game.toast(`ASCENSION ${A.lv}! +${ups} point${ups > 1 ? 's' : ''} to spend (pause menu: ASCENSION)`, ASC.col);
  if (p && game.world) { const w = game.world; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 120, col: k ? '#fff6c8' : ASC.col }); floatText(w, p.x, p.y - 56, `ASCENSION ${A.lv}`, ASC.col, 12); if (typeof vfxAt === 'function') { const f = vfxAt('xf_stars', p.x, p.y - 16, 1); if (f) w.fx.push(f); } }
  game.save();
}
{ let wrapped = false; (function wait() {
  const g = window.GAME; if (!g || !g.gainExp) { setTimeout(wait, 200); return; } if (wrapped) return; wrapped = true;
  const ge = g.gainExp.bind(g);
  g.gainExp = (n, ...a) => {
    const pr = g.profile; if (!pr || (pr.lv || 1) < lvCap(pr)) return ge(n, ...a);
    const meal = g.world && g.world.player && g.world.player.meal; if (meal && meal.exp) n = Math.round(n * meal.exp);
    if (typeof partnerExp === 'function') partnerExp(g, n);
    ascGain(g, n);
  };
})(); }
// ---- the screen
function ascMenu() { return { type: 'asc', cur: 0, scroll: 0 }; }
function ascRows(game) {
  const A = ascOf(game.profile);
  const rows = ASC.bonus.map(B => { const n = A.b[B.id] || 0; return { name: `${B.name}  ·  ${n} point${n === 1 ? '' : 's'}`, sub: `+${B.per}${B.unit} a point  ·  now +${+(n * B.per).toFixed(2)}${B.unit}`, right: A.pts ? '+1' : '', rightCol: ASC.col, col: '#f4ecd8', B }; });
  const spent = Object.values(A.b).reduce((s, v) => s + v, 0);
  rows.push({ name: 'Take all points back', sub: spent ? `free: ${spent} point${spent > 1 ? 's' : ''} come back to spend again` : 'nothing spent yet', right: spent ? 'RESET' : '', rightCol: '#ffb88a', col: '#e8d2a0', reset: true });
  return rows;
}
function updateAscMenu(game, m) {
  const rows = ascRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const r = rows[m.cur], pr = game.profile, A = ascOf(pr); if (!r) return;
  if (r.reset) { const s = Object.values(A.b).reduce((a, v) => a + v, 0); if (!s) return; A.pts += s; A.b = {}; game.toast(`${s} Ascension point${s > 1 ? 's' : ''} back to spend`, '#ffe9a8'); }
  else { if (!A.pts) { game.toast(!A.lv && lvPeak(pr) < MAX_LV ? `Ascension opens at level ${MAX_LV}` : 'No points yet: the next Ascension level brings one', '#c9c1a8'); return; } A.pts--; A.b[r.B.id] = (A.b[r.B.id] || 0) + 1; game.toast(`${r.B.name} +${r.B.per}${r.B.unit}`, ASC.col); }
  if (game.refreshPlayer) game.refreshPlayer(); game.save();
}
function drawAscMenu(game, m, now) {
  const pr = game.profile, A = ascOf(pr), pct = (pr.lv || 1) >= lvCap(pr) ? Math.floor((pr.exp || 0) / ASC.need() * 100) : 0;
  panelMenu(m, { title: 'ASCENSION', rows: ascRows(game),
    info: !A.lv && lvPeak(pr) < MAX_LV ? `Opens at level ${MAX_LV}: then every bar of EXP is an Ascension level and a point` : (pr.lv || 1) < lvCap(pr) ? `Ascension ${A.lv}  ·  ${A.pts} point${A.pts === 1 ? '' : 's'} to spend  ·  a point for every level past ${MAX_LV}` : `Ascension ${A.lv}  ·  ${A.pts} point${A.pts === 1 ? '' : 's'} to spend  ·  next level ${pct}%`,
    keys: '↑↓ choose · Enter: spend a point · Esc: close' }, now);
}
// the pause menu: ASCENSION, under the journal
// (batch 5, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx, like heart.js and rank.js; the
// old findIndex could return -1, which put the row in the wrong place and pressed a box above the list; a hidden row is never pressed)
{ pauseRowAdd({ id: 'ascension', title: 'ASCENSION', sub: `Past level ${MAX_LV}: lasting bonuses for every bar of EXP`, col: ASC.col }, { after: 'journal' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('ascension');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(ascMenu()); return; } } }
    return up(game, m, dt);
  }; }
// the HUD: "A n" beside the level once you ascend, and the badge glows while a point waits
