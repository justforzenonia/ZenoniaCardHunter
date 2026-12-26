'use strict';
// THE FIRST HALF HOUR (2026-12-26, the user: "massive list to improve the game to retain people for minimum 30 min", then "build all").
// Measured that day over 30 days: of 107 new heroes 64% won a first fight and 17% played 10 minutes. The list's numbers are R1-R85
// (DESIGN.md "The 30 minute list"). This file: the played-time clock, the counts, the storm's power, the first summon, Tonight's Journey.

// ---- THE CLOCK: time really played. A minute with no key, tap or stick is a pause; menus count, the title and a hidden page do not.
// STAY.ms is since the page opened; pr.tonight.ms is today's (the day turns at midnight).
const STAY = { ms: 0, last: 0, at: performance.now(), idle: 60000 };
for (const ev of ['keydown', 'pointerdown', 'pointermove', 'touchmove']) addEventListener(ev, () => { STAY.at = performance.now(); }, { passive: true, capture: true });
const stayGuest = g => !!(g && g.net && g.net.role === 'guest');
const stayNew = pr => !!(pr && pr.firstDay && (pr.playMs || 0) < 3600000);
function stayPad() { try { for (const P of navigator.getGamepads ? navigator.getGamepads() : []) if (P && (P.buttons.some(b => b.pressed) || P.axes.some(a => Math.abs(a) > 0.4))) return true; } catch (e) {} return false; }
function stayTick() {
  const g = window.GAME, now = performance.now(), dt = Math.min(1500, now - (STAY.last || now)); STAY.last = now;
  if (!g || !g.profile || g.scene === 'title' || document.hidden) return;
  if (stayPad()) STAY.at = now;
  if (now - STAY.at > STAY.idle) return;
  STAY.ms += dt; jrnTick(g, dt);
}
setInterval(() => { try { stayTick(); } catch (e) { if (!stayTick.warned) { stayTick.warned = true; console.warn('stay', e); } } }, 500);

// ---- R83, R84: MORE COUNTS of how far new heroes get (funnel.js sends them: anonymous, and not when SHARE PLAY STATS is off)
{
  const min = n => (g, pr) => (pr.playMs || 0) >= n * 60000, at = ZFUN_STEPS.findIndex(s => s.k === 'min10');
  const past = i => (g, pr) => { const F = pr.firstDay; return !!F && F.v === 2 && (F.step === 'shore' ? (F.s || 0) > i : F.step !== 'start'); };
  ZFUN_STEPS.splice(at, 1, { k: 'min1', ok: min(1) }, { k: 'b_spell', ok: past(1) }, { k: 'b_big', ok: past(2) }, { k: 'b_town', ok: past(3) }, { k: 'min3', ok: min(3) },
    { k: 'homein', ok: (g, pr) => !!pr.firstDay && pr.firstDay.step === 'done' }, { k: 'sum1', ok: (g, pr) => (pr.pulls || 0) > 0 }, { k: 'min5', ok: min(5) }, { k: 'min10', ok: min(10) }, { k: 'min20', ok: min(20) }, { k: 'min30', ok: min(30) });
}
// one word to the counter, once per hero and word (the reason for stopping, and where a first visit ended)
function staySay(g, k, beacon) {
  const pr = g && g.profile, F = pr && pr.funnel; if (!F || !zfunOn() || !ZFUN.idRe.test(F.id || '') || (F.sent && F.sent[k])) return;
  const S = g.saved && g.saved.funnel; if (!S || S.id !== F.id) return;
  const b = String(window.ZCH_BUILD || 'dev').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 32) || 'dev', u = srvUrl(`stats/step?s=${k}&b=${encodeURIComponent(b)}&h=${F.id}`);
  (F.sent = F.sent || {})[k] = 1;
  try { if (beacon && navigator.sendBeacon) navigator.sendBeacon(u); else fetch(u, { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {}
}
// where the hero was when the page closed, in their first half hour (one of these seven words, nothing else)
function stayWhere(g) {
  const w = g.world, p = w && w.player, F = g.profile.firstDay;
  if (p && p.dead) return 'q_down'; if (F && F.step === 'shore') return 'q_beach'; if (g.menu) return 'q_menu';
  if (g.scene !== 'world' || !p) return 'q_hub'; if (w.home || w.interior) return 'q_house'; return inTown(p.x) ? 'q_town' : 'q_wild';
}
addEventListener('pagehide', () => { try { const g = window.GAME; if (g && g.profile && g.scene !== 'title' && stayNew(g.profile) && (g.profile.playMs || 0) < 1800000) staySay(g, stayWhere(g), true); } catch (e) {} });

// ---- R85: ONE QUESTION when a new hero saves and exits before half an hour, once ever, with SKIP first in line for the back key
const WHY = { box: { x: 150, y: 78, w: 340, h: 204 }, list: [['why_bed', 'Bedtime, I will be back'], ['why_busy', 'Something came up'], ['why_lost', 'I got lost or confused'], ['why_hard', 'It was too hard'], ['why_slow', 'It ran slowly'], ['why_bore', 'It got boring']] };
const whyBtn = i => ({ x: WHY.box.x + 16 + (i % 2) * 158, y: WHY.box.y + 58 + Math.floor(i / 2) * 32, w: 150, h: 25 }), WHY_SKIP = { x: 260, y: WHY.box.y + 162, w: 120, h: 22 };
{
  const bt = GAME.backToTitle;
  GAME.backToTitle = function (...a) {
    const pr = this.profile, ask = !!pr && this.scene !== 'title' && stayNew(pr) && !pr.whyAsked && !this.net && (pr.playMs || 0) > 30000 && (pr.playMs || 0) < 1800000 && (zfunOn() || STAY.test);
    if (ask) { pr.whyAsked = true; this.save(); }
    const out = bt.apply(this, a);
    if (ask && this.scene === 'title') this.menu = { type: 'whystop', t: 0, cur: 0, back: this.menu };
    return out;
  };
}
MAIN_MENU_UPDATE.whystop = (g, m, dt) => {
  m.t += dt; if (m.t < 350) return; const k = navInput(), n = WHY.list.length, done = i => { if (i != null) staySay(g, WHY.list[i][0]); mouse.click = false; g.menu = m.back; };
  if (k.back) return done(null); if (k.l || k.r) m.cur ^= 1; if (k.u) m.cur = (m.cur + n - 2) % n; if (k.d) m.cur = (m.cur + 2) % n;
  for (let i = 0; i < n; i++) { const B = whyBtn(i); if (clicked(B.x, B.y, B.w, B.h)) return done(i); }
  if (clicked(WHY_SKIP.x, WHY_SKIP.y, WHY_SKIP.w, WHY_SKIP.h)) return done(null); if (k.ok) done(m.cur);
};
MAIN_MENU_DRAW.whystop = (g, m, now) => {
  try { if (m.back && MAIN_MENU_DRAW[m.back.type]) MAIN_MENU_DRAW[m.back.type](g, m.back, now); } catch (e) {}
  const B = WHY.box; ctx.fillStyle = 'rgba(6,4,14,0.7)'; ctx.fillRect(0, 0, VW, VH); drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('WHAT MADE YOU STOP?', VW / 2, B.y + 25, 13, now); text('One tap helps make the game better. No name is sent.', VW / 2, B.y + 44, '#ffffff', 8);
  WHY.list.forEach(([, s], i) => popupButton({ ...whyBtn(i), label: s, on: i === m.cur, col: '#ffd27a' }, now)); popupButton({ ...WHY_SKIP, label: 'SKIP', col: '#c9c1a8' }, now);
};

// ---- R2: THE STORM'S POWER. A new hero wakes with the storm still in them: for the first fight (45 s at most) every blow lands like a
// legend's. It fades when the slimes are down; what is left is the hero's own strength, and a taste of what it can become.
const STORM = { ms: 45000, k: 14, col: '#9fe8ff' };
const stormOn = p => !!(p && p.stormT > 0);
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => {
  if (stormOn(att) && def && def.bsTag && opts && opts.base) { opts = { ...opts, base: opts.base * STORM.k }; att.tallyDummy = true; const out = base(world, att, def, opts, ...r); att.tallyDummy = true; return out; }   // (never a Combo record)
  return base(world, att, def, opts, ...r);
}; }
function stormTick(g, dt) {
  const w = g.world, p = w && w.player; if (!p) return; const F = g.profile.firstDay;
  if (F && F.v === 2 && F.step === 'shore' && !F.s && !F.stormed) { F.stormed = true; p.stormT = STORM.ms; }
  if (!stormOn(p)) return; p.stormT -= dt; p.stormFx = (p.stormFx || 0) - dt;
  if (p.stormFx <= 0) { p.stormFx = 620; w.rings.push({ x: p.x, y: p.y, r: 20, t: 0, col: STORM.col }); }
  if (F && (F.step !== 'shore' || F.s > 0)) p.stormT = 0;
  if (p.stormT <= 0) { p.stormT = 0; g.toast('The storm’s power fades. One day it will be your own.', STORM.col); }
}

// ---- R13: THE FREE x10 SUMMON OPENS BY ITSELF the moment the beach quest ends at home, and one of its cards is SS or better
const FIRST10 = { tier: 7, at: 6 };
{ const base = bsFinish; bsFinish = game => {
  const F = game.profile.firstDay, was = F && F.step === 'house', r = base(game);
  if (was && F.step === 'done' && F.v === 2 && F.random) F.askName = true;
  if (was && F.step === 'done' && F.v === 2 && !(game.profile.pulls > 0)) { if (game.profile.fgoals) game.profile.fgoals.welcome = false; F.gift10 = true; game.save(); }
  return r;
}; }
{ const base = summon; summon = function (game, m, n, ...a) {
  const F = game.profile && game.profile.firstDay, first = F && F.gift10 && n === 10 && (game.profile.coins || 0) >= n; if (!first) return base.call(this, game, m, n, ...a);
  const roll = gachaRoll; let k = 0; gachaRoll = () => { const c = roll(); if (++k === FIRST10.at && c.tier < FIRST10.tier) c.tier = FIRST10.tier; return c; };
  try { F.gift10 = false; return base.call(this, game, m, n, ...a); } finally { gachaRoll = roll; }
}; }
function first10Tick(g) {
  const F = g.profile.firstDay; if (!F || !F.gift10 || F.gift10Asked || g.menu || g.levelFx || g.goalCard || g.scene !== 'world') return;
  if ((g.profile.coins || 0) < 10) { F.gift10 = false; return; }
  F.gift10Asked = true; const m = dialogMenu('Grandpa', 'One more thing! Ten cards, for a hunter’s first night home. There is a very good one in there, I am sure of it.', null);
  m.onDone = () => { g.openMenu(gachaMenu()); }; g.openMenu(m);
}

// ---- R21: TONIGHT'S JOURNEY. Gifts for 5, 10, 15, 20 and 30 minutes of play today, the best one last. Nothing is lost by stopping: tomorrow
// is a new journey. Afterwards it says good night, it never asks for more. Saved: pr.tonight = { day, ms, got }.
const JRN = { rect: null, at: 0, open: false, notes: [523, 659, 784], w: 152, steps: [
  { m: 5, name: 'gold', give: (g, pr) => { const n = 200 + 40 * Math.min(100, pr.lv || 1); pr.gold = (pr.gold || 0) + n; return `+${n.toLocaleString()} G`; } },
  { m: 10, name: '3 summon coins', give: (g, pr) => { pr.coins = (pr.coins || 0) + 3; return '+3 summon coins'; } },
  { m: 15, name: 'Souls', give: (g, pr) => { pr.souls = (pr.souls || 0) + 60; return '+60 Souls'; } },
  { m: 20, name: '5 summon coins', give: (g, pr) => { pr.coins = (pr.coins || 0) + 5; return '+5 summon coins'; } },
  { m: 30, name: 'an S card or better', give: (g, pr) => { let c = gachaRoll(); const t = Math.random() < 0.15 ? 7 : 6; if (c.tier < t) c.tier = t; g.pickup({ kind: 'card', item: c, force: true }); return `${cardName(c)}, rank ${RANKS[c.tier]}`; } }] };
const jrnDay = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function jrnRec(pr) { const d = jrnDay(); if (!pr.tonight || pr.tonight.day !== d) pr.tonight = { day: d, ms: 0, got: 0 }; return pr.tonight; }
// (a brand-new hero's journey starts counting at once, but its line waits until the beach is behind them: R69)
const jrnReady = pr => !(pr.firstDay && pr.firstDay.shore && !['done', 'home', 'fuse', 'house'].includes(pr.firstDay.step));
function jrnTick(g, dt) {
  const pr = g.profile; if (stayGuest(g) && !(g.saved && g.saved === pr)) return; const J = jrnRec(pr); J.ms += dt;
  const S = JRN.steps[J.got]; if (!S || J.ms < S.m * 60000 || !jrnReady(pr) || g.menu || g.scene !== 'world' || g.levelFx || g.goalCard) return;
  J.got++; const got = S.give(g, pr), last = J.got >= JRN.steps.length, N = JRN.steps[J.got];
  try { fgoalChime(JRN.notes); } catch (e) {}
  if (last) g.goalCard = { at: performance.now(), head: 'TONIGHT’S JOURNEY', title: 'All five gifts are yours', show: 6500, calmExempt: true, lines: [got, 'Stay as long as you like. A new journey starts tomorrow.'] };
  else g.toast(`☾ ${S.m} minutes: ${got} · next at ${N.m}: ${N.name}`, '#ffe08a');
  g.save();
}
const jrnShown = g => !!(g && g.profile && g.scene === 'world' && !g.menu && !netShared(g) && jrnReady(g.profile) && jrnRec(g.profile).got < JRN.steps.length && !(g.world && g.world.arena));
// the first free line under everything the right-hand trackers show (the same sums as retention.js wk1Draw)
function stayTop(g) {
  let y = typeof storyTrackerH === 'function' && storyTrackerH(g) ? 24 + storyTrackerH(g) : 24; const now = performance.now();
  if (typeof WCHIP === 'object') { if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9); if (WCHIP.rect && now - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y + WCHIP.rect.h + 4); }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(g)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  for (const R of [FGOAL, WK1]) if (R.rect && now - R.at < 250) y = Math.max(y, R.rect.y + R.rect.h + 4);
  return y;
}
// (TOTAL DAMAGE, dmgfont.js, stands at the right from y 107 while a run of hits counts: these lines step aside for it)
const tallyUp = g => { const p = g.world && g.world.player; return !!(p && p.tallyT > 0 && p.tallyN >= 2 && SET.nums); };
function jrnDraw(g) {
  const J = jrnRec(g.profile), S = JRN.steps[J.got], a = J.got ? JRN.steps[J.got - 1].m : 0, k = clamp((J.ms / 60000 - a) / (S.m - a), 0, 1), left = Math.max(0, S.m * 60000 - J.ms), W = JRN.w, open = JRN.open, H = open ? 22 + JRN.steps.length * 11 : 20, x = VW - W - 6;
  const y = stayTop(g); if (tallyUp(g) && y + H > 105) return null;
  ctx.save(); ctx.fillStyle = 'rgba(20,14,30,0.82)'; rrect(ctx, x, y, W, H, 5); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,122,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  const mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60; text('☾ Next gift', x + 7, y + 8, '#ffe9a8', 7.5, 'left'); text(`${mm}:${String(ss).padStart(2, '0')}`, x + W - 7, y + 8, '#ffffff', 7.5, 'right');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x + 7, y + 14, W - 14, 3); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x + 7, y + 14, Math.round((W - 14) * k), 3);
  if (open) JRN.steps.forEach((s, i) => text(`${i < J.got ? '✔' : '·'} ${s.m} min: ${s.name}`, x + 8, y + 25 + i * 11, i < J.got ? '#b8e8c4' : i === J.got ? '#ffffff' : '#d8ceb8', fitSize(`· ${s.m} min: ${s.name}`, W - 16, 7.5, 7), 'left'));
  ctx.restore(); return { x, y, w: W, h: H };
}
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => { const r = base(game, now); try { if (jrnShown(game)) { JRN.rect = jrnDraw(game); JRN.at = performance.now(); } else JRN.rect = null; } catch (e) { JRN.rect = null; if (!jrnDraw.warned) { jrnDraw.warned = true; console.warn('journey line', e); } } return r; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world') {
    const R = JRN.rect; if (R && performance.now() - JRN.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; JRN.open = !JRN.open; }
    if (!stayGuest(g)) { stormTick(g, dt); if (!nameTick(g)) first10Tick(g); }
  } } catch (e) { if (!stormTick.warned) { stormTick.warned = true; console.warn('stay world', e); } }
  return uw(dt);
}; }

// ---- R10: SKIP THE SHORE, for a player who knows how. A small button under the trackers, asked once; the shore's gold is paid in full
const skipBtn = () => ({ x: VW - 116, y: stayTop(window.GAME) + 2, w: 108, h: 20 });
const skipShown = g => { const F = g && g.profile && g.profile.firstDay; return !!(F && F.v === 2 && F.step === 'shore' && g.scene === 'world' && !g.menu && g.world.overworld && !g.world.interior); };
function skipShore(g) {
  const pr = g.profile, F = pr.firstDay, w = g.world, left = SHORE.quick.length - (F.s || 0); if (F.step !== 'shore') return;
  if (!F.kill) { const c = makeCard('006', FIRSTDAY.cardTier); g.pickup({ kind: 'card', item: c, force: true }); F.kill = 1; F.card = c.sp; }
  if (!F.card) { const L = pr.cards || []; F.card = L.length ? L[L.length - 1].sp : '006'; }
  pr.gold = (pr.gold || 0) + left * SHORE.gold; F.step = 'home'; F.skipped = true; w.player.stormT = 0;
  bsMoveParty(w, { x: HOME_DOOR.x + TOWN_OX + 30, y: HOME_DOOR.y + TOWN_OY + 40 }); fdToast(g, '★ Grandpa is waiting by your front door', SHORE.col); g.save();
}
// ---- R6: THE ATTACK BUTTON GLOWS until the first blow lands (a phone's button breathes gold; on a keyboard the key stands by the hero)
{ const st = document.createElement('style'); st.textContent = '@keyframes stayGlow{0%,100%{box-shadow:0 0 0 2px rgba(255,210,90,.35)}50%{box-shadow:0 0 0 7px rgba(255,210,90,.75),0 0 26px rgba(255,210,90,.8)}}#tc .b.stayglow{animation:stayGlow 1.1s ease-in-out infinite}'; document.head.appendChild(st); }
const glowWant = g => { const F = g && g.profile && g.profile.firstDay; if (!F || F.v !== 2 || F.step !== 'shore' || g.menu || g.scene !== 'world') return null; return !F.s && !F.kill && !F.slimesDown ? 'atk' : F.s === 1 && !F.spell ? 's0' : null; };
function glowTick(g) { const id = glowWant(g); if (glowTick.id === id) return; glowTick.id = id; for (const b of document.querySelectorAll('#tc .b')) b.classList.toggle('stayglow', b.dataset.id === id); }
setInterval(() => { try { glowTick(window.GAME); } catch (e) {} }, 300);
// ---- R7: THE PARTNER LEADS A PLAYER WHO STANDS STILL: after 7 s without a step they walk on ahead toward the green arrow and say so
const LEAD = { ms: 7000, ahead: 58, say: ['This way!', 'Come on, over here!', 'I’ll show you!'] };
function leadGoal(g) {
  const w = g.world, p = w && w.player, F = g.profile.firstDay; if (!p || !F || !fdActive(g.profile) || netShared(g) || g.menu || !w.overworld || w.interior) return null;
  if (LEAD.x == null || Math.hypot(p.x - LEAD.x, p.y - LEAD.y) > 5) { LEAD.x = p.x; LEAD.y = p.y; LEAD.at = performance.now(); LEAD.said = false; return null; }
  if (performance.now() - LEAD.at < LEAD.ms) return null; const t = fdGoal(g, w); if (!t) return null; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < 40) return null;
  const k = Math.min(LEAD.ahead, d - 20) / d; return { x: p.x + (t.x - p.x) * k, y: p.y + (t.y - p.y) * k };
}
{ const base = followSpot; followSpot = (o, m) => {
  const r = base(o, m), g = window.GAME;
  try { if (m && m.heroPartner && g && g.world && o === g.world.player) { const t = leadGoal(g); if (t) { if (!LEAD.said) { LEAD.said = true; floatText(g.world, m.x, m.y - 44, LEAD.say[Math.floor(Math.random() * 3)], '#ffe9a8', 9); } return t; } } } catch (e) {}
  return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  if (skipShown(g)) { const B = skipBtn(); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; zAsk({ stay: true, title: 'SKIP THE BEACH?', name: 'Go straight to Hearthvale', lines: ['You keep the first card and all the gold.'], yes: 'SKIP', no: 'STAY', onYes: () => skipShore(g) }); return; } }
  return uw(dt);
}; }
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => {
  const r = base(game, now);
  try {
    if (skipShown(game)) popupButton({ ...skipBtn(), label: 'SKIP THE BEACH', col: '#c9c1a8' }, now);
    const id = glowWant(game), w = game.world, p = w && w.player;
    if (id && p && w.cam && !TOUCH.on) { const Z = w.zoom || ZOOM, x = (p.x - w.cam.x) * Z, y = (p.y - w.cam.y) * Z - 74 - 3 * Math.abs(Math.sin(now / 260)), s = id === 'atk' ? 'J  or  SPACE' : 'Q', W = textW(s, 11) + 16; ctx.fillStyle = 'rgba(12,9,20,0.88)'; rrect(ctx, x - W / 2, y - 10, W, 20, 5); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.2; rrect(ctx, x - W / 2, y - 10, W, 20, 5); ctx.stroke(); text(s, x, y + 0.5, '#ffffff', 11); }
  } catch (e) {}
  return r;
}; }
// ---- R3: PLAY BEFORE NAMING. Class, partner, and the game begins (NAME & LOOK is a button beside the partners). Grandpa asks the name
// once the hero is home, unless it was chosen already
function nameLater(g) { const pr = g.profile, m = customMenu(pr.cls, pr); return Object.assign(m, { fdQuick: true, fdCur: TOUCH.on ? 1 : 0, t: 0, later: true, edit: false }); }
function nameTick(g) {
  const F = g.profile.firstDay; if (!F || !F.askName || F.step !== 'done' || g.menu || g.levelFx || g.goalCard || g.scene !== 'world' || netShared(g)) return false;
  F.askName = false; const m = dialogMenu('Grandpa', 'The postman was here. He wants to know what name to paint on your mailbox.', null); m.onDone = () => { g.openMenu(nameLater(g)); }; g.openMenu(m); return true;
}
