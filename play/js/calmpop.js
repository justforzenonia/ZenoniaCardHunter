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
const CALM = { life: 2200, few: () => (SET.popups || 'few') === 'few',
  minor: [/^Found /, /^\+\d/, /^★ \+\d+ summon coin/, /^Soulkeeper:/, /^Harvest: one more/, /lights a new node/, /^Weekly challenges: \d/,
    /^Hollow Fragment \d/, /^Elite nearby/, /^New for your Monster Book/, /^★ Your target is near/, /\(upgrade\)$/, / equipped to [QER]$/,
    /Renown/, /^Caught /, /^The net also/, /^☆ Monster of the Day/, /^A treasure chest/, /prowls/, /^New mail/, /^Sent to Storage/] };
if (!['few', 'all'].includes(SET.popups)) SET.popups = 'few';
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
// 2. one message at a time: the older ones fade out early, and every message is a little shorter
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME;
  if (G && G.toasts && CALM.few()) { TOAST_LOOK.life = CALM.life; const n = G.toasts.length; G.toasts.forEach((t, i) => { if (i < n - 1 && t.t < CALM.life - 300) t.t = CALM.life - 300; }); }
  else TOAST_LOOK.life = 2600;
  return base(dt);
}; }
// 3. no "+12 G" over every defeated monster
{ const base = floatText; floatText = (world, x, y, str, ...a) => (CALM.few() && /^\+\d[\d,]* G$/.test(String(str)) ? undefined : base(world, x, y, str, ...a)); }
// 4. big story cards: one per sitting, never while a fight is close (it waits); later ones go to the log
const calmFight = g => { const w = g.world, p = w && w.player; return !!(p && w.actors && w.actors.some(o => o !== p && !o.dead && o.team !== p.team && o.kind !== 'npc' && Math.hypot(o.x - p.x, o.y - p.y) < 170)); };
{ let shown = 0, held = null;
  const base = drawGoalCard; drawGoalCard = (game, now, ...a) => {
    if (!CALM.few()) return base(game, now, ...a);
    const C = game.goalCard;
    if (C && !C.calmSeen) {
      if (shown >= 1) { if (typeof logAdd === 'function') logAdd(game, [C.head, C.title, C.line].filter(Boolean).join(' · '), '#ffe9a8'); game.goalCard = null; return false; }
      if (calmFight(game)) { held = C; game.goalCard = null; return false; }
      C.calmSeen = true; C.at = now; shown++;
    }
    if (!game.goalCard && held && !calmFight(game)) { game.goalCard = held; held = null; game.goalCard.calmSeen = true; game.goalCard.at = now; shown++; }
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
