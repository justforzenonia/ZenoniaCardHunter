'use strict';
// FEWER POP-UPS (2026-11-27, the user: "too much going on screen with pop-ups"; said BUILD IT to: one message at a time, small
// things to the log, no "+G" over every kill, calmer big cards and banners, and a POP-UPS setting). SETTINGS > POP-UPS:
//   FEW (the default)  only the newest message shows, a little shorter; small passive messages (pickups, +Souls / +coins / +gold,
//                      progress counts, level-card and Heart progress, bonus harvests, hunting heads-ups) go quietly to the
//                      journal's log instead of the screen; no "+12 G" floats over defeated monsters (the HUD's gold counts it);
//                      one big story card per sitting, and none while a fight is close (it waits, then the next ones are logged);
//                      an area's banner only the first time you find it (its name is always on the HUD), a zone's when you
//                      first arrive in it this sitting.
//   ALL                as before.
// Feedback for something you just did (a key press, a click, a menu) is never sent to the log.
const CALM = { life: 2200, few: () => ['few', 'feed'].includes(SET.popups || 'feed'),
  minor: [/^Found /, /^\+\d/, /^★ \+\d+ summon coin/, /^Soulkeeper:/, /^Harvest: one more/, /lights a new node/, /^Weekly challenges: \d/,
    /^Hollow Fragment \d/, /^Elite nearby/, /^New for your Monster Book/, /^★ Your target is near/, /\(upgrade\)$/, / equipped to [QER]$/,
    /Renown/, /^Caught /, /^The net also/, /^☆ Monster of the Day/, /^A treasure chest/, /prowls/, /^New mail/, /^Sent to Storage/] };
if (!['feed', 'few', 'all'].includes(SET.popups)) SET.popups = 'feed';   // ('feed': the corner feed, msgfeed.js, 2026-12-09)
{ const at = SET_ROWS.findIndex(R => R.id === 'tips');
  SET_ROWS.splice(at >= 0 ? at + 1 : SET_ROWS.length, 0, { id: 'popups', name: 'POP-UPS', steps: ['few', 'all'], label: v => (v === 'all' ? 'All' : 'Few  (calm)') }); }
// 1. small things to the log (passive ones only: not raised by a key, a click or an open menu)
let calmInputAt = -1e9;
addEventListener('keydown', () => { calmInputAt = performance.now(); }, true);
addEventListener('pointerdown', () => { calmInputAt = performance.now(); }, true);
(function calmWrap() {
  const g = window.GAME; if (!g || !g.toast) { setTimeout(calmWrap, 200); return; }
  const t0 = g.toast;
  g.toast = function (str, col) {
    const s = String(str), ev = window.event, mine = (ev && /^(key|pointer|mouse|click|touch)/.test(ev.type)) || this.menu || performance.now() - calmInputAt < 400;
    if (CALM.few() && !mine && CALM.minor.some(re => re.test(s))) { if (typeof logAdd === 'function') logAdd(this, s, col); return; }
    return t0.call(this, str, col);
  };
})();
// LIST2 item 4: a GUIDANCE toast (calmPriorityToast: Grandpa's errand, firstday.js) lives its full life and a little longer
// (CALM_PRIO.slow), is never cut short by a newer one, and the next message waits until it has gone; a First Steps tick
// waits CALM_PRIO.after more after it. Marked by its words (game.toast takes only words and a colour; several wrappers pass it on).
const CALM_PRIO = { words: new Map(), slow: 0.45, after: 1500, end: -1e9 };
function calmPriorityToast(game, str, col) {
  if (!game || !game.toast) return;
  CALM_PRIO.words.set(String(str), performance.now());
  for (const [k, at] of CALM_PRIO.words) if (performance.now() - at > 60000) CALM_PRIO.words.delete(k);
  game.toast(str, col);
}
// 2. one message at a time: the older ones fade out early, and every message is a little shorter
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME, now = performance.now();
  if (G && G.toasts) {
    let up = false;
    for (const t of G.toasts) {
      if (t.calmPrio == null) { t.calmPrio = CALM_PRIO.words.has(String(t.str)); if (t.calmPrio) CALM_PRIO.words.delete(String(t.str)); }
      if (t.calmPrio) { up = true; t.t -= (dt || 0) * CALM_PRIO.slow; }
    }
    if (up) { CALM_PRIO.end = now; G.toastNext = Math.max(G.toastNext || 0, now + 120); G.newsNext = Math.max(G.newsNext || 0, now + 120); }
    const W = G.toastWait;
    if (!up && W && W.length && /^✔ First steps/.test(String(W[0][0])) && now - CALM_PRIO.end < CALM_PRIO.after) { G.toastNext = Math.max(G.toastNext || 0, CALM_PRIO.end + CALM_PRIO.after); G.newsNext = Math.max(G.newsNext || 0, CALM_PRIO.end + CALM_PRIO.after); }
  }
  if (G && G.toasts && CALM.few()) { TOAST_LOOK.life = CALM.life; const n = G.toasts.length; G.toasts.forEach((t, i) => { if (i < n - 1 && !t.calmPrio && t.t < CALM.life - 300) t.t = CALM.life - 300; }); }
  else TOAST_LOOK.life = 2600;
  return base(dt);
}; }
// 3. no "+12 G" over every defeated monster
{ const base = floatText; floatText = (world, x, y, str, ...a) => (CALM.few() && /^\+\d[\d,]* G$/.test(String(str)) ? undefined : base(world, x, y, str, ...a)); }
// 4. big story cards: one per sitting, never while a fight is close (it waits); later ones go to the log
const calmFight = g => { const w = g.world, p = w && w.player; return !!(p && w.actors && w.actors.some(o => o !== p && !o.dead && o.team !== p.team && o.kind !== 'npc' && Math.hypot(o.x - p.x, o.y - p.y) < 170)); };
// LIST2 item 3: an onboarding card (card.calmExempt: the FIRST STEPS welcome, firstgoals.js; YOUR JOURNEY, unlocks.js) always
// shows: it still waits out a close fight, but never goes to the log, and it is never pushed out of the waiting spot
{ let shown = 0, held = [];
  const calmLog = (game, C) => { if (typeof logAdd === 'function') logAdd(game, [C.head, C.title, C.line].filter(Boolean).join(' · '), '#ffe9a8'); };
  const base = drawGoalCard; drawGoalCard = (game, now, ...a) => {
    if (!CALM.few()) return base(game, now, ...a);
    const C = game.goalCard;
    if (C && !C.calmSeen) {
      const ex = !!C.calmExempt;
      if (!ex && shown >= 1) { calmLog(game, C); game.goalCard = null; return false; }
      if (calmFight(game) || held.length) {
        // (waiting: an onboarding card joins the line; another card takes the place of a waiting one that is not onboarding)
        if (ex) held.push(C);
        else { const i = held.findIndex(H => !H.calmExempt); if (i >= 0) { calmLog(game, held[i]); held[i] = C; } else if (!held.length) held.push(C); else calmLog(game, C); }
        game.goalCard = null; return false;
      }
      C.calmSeen = true; C.at = now; shown++;
    }
    if (!game.goalCard && held.length && !calmFight(game)) { const H = held.shift(); if (H.calmExempt || shown < 1) { game.goalCard = H; H.calmSeen = true; H.at = now; shown++; } else calmLog(game, H); }
    return base(game, now, ...a);
  }; }
// 5. banners: an area's only when you first find it; a zone's on your first arrival there this sitting
{ const zones = new Set();
  const base = journeyEnter; journeyEnter = (game, w, R, prevR, ...a) => {
    const r = base(game, w, R, prevR, ...a), B = game.banner; if (!CALM.few() || !B) return r;
    if (B.kind === 'chapter') { if (zones.has(R.zone)) game.banner = null; else zones.add(R.zone); }
    else if (B.kind === 'area' && !B.discovered) game.banner = null;
    return r;
  }; }
