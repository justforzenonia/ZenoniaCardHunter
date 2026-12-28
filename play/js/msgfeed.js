'use strict';
// THE CORNER FEED (2026-12-09, the user: "words appearing on screen for everything is there a better option", then picked A
// "with ligned up icons"): out in the world, messages no longer show as lines across the top. They go to a small feed in the
// bottom-right corner (where the log's feed was, gamelog.js): at most two rows, each a little icon on a dark plate and one short
// line, every icon in one column, and a row fades after about two seconds. The same words again count up (x2) instead of adding
// a row. Inside a menu, messages still show at the top as before (they answer what you just did there); guidance toasts
// (calmpop.js calmPriorityToast: Grandpa's errand, First Steps) keep their place at the top; the hub keeps its news strip.
// SETTINGS > POP-UPS: Corner (the new default), Few, All. The full history is still the log (X).
const MSGF = { life: 2000, fade: 400, max: 2, w: 176, rowH: 11.5, size: 7, items: [],
  // the game's own item icons (the 'items' sheet), picked by the words; the first match wins
  icons: [
    [/soul/i, 83], [/\bcards?\b|summon/i, 155], [/\b(coins?|gold|sold|bought)\b|\+\d[\d,]* ?G\b/i, 81],
    [/harvest|crops?\b|plant|seeds?\b|water|farm|milk|eggs?\b|wool|ripe|tilled/i, 143], [/\b(pets?|hound|wolf|dog|drake|bone)\b/i, 140],
    [/\blevel\b|\bLv\b|\bexp\b|\bXP\b/i, 138], [/cave|grotto|hollow|door|\bkey\b|ruins/i, 151],
    [/defeat|boss|monster|elite|black hole|invad|fight|slain|hunt/i, 12], [/crystal|\bore\b|\bgems?\b|mined|gather/i, 86],
    [/\bheal|\bHP\b|revive|potion/i, 125], [/mail|letter|goddess/i, 133], [/quest|task|challenge|✔|done|found/i, 82]],
  icon0: 133 };
const msgfOn = () => (SET.popups || 'feed') === 'feed';
// (a save from before the corner feed had 'few', the old default: moved to the new default once; a later choice stays)
if (!SET.feedV) { SET.feedV = 1; if (!SET.popups || SET.popups === 'few') SET.popups = 'feed'; try { setSave(); } catch (e) {} }
{ const R = SET_ROWS.find(R => R.id === 'popups');
  if (R) { R.steps = ['feed', 'few', 'all']; R.label = v => (v === 'all' ? 'All' : v === 'few' ? 'Few  (top line)' : 'Small  (calm)'); } }
const msgfIcon = s => { for (const [re, i] of MSGF.icons) if (re.test(s)) return i; return MSGF.icon0; };
function msgfPush(str, col) {
  const s = String(str), now = performance.now(), L = MSGF.items, same = L.find(e => e.s === s && now - e.t < MSGF.life + MSGF.fade);
  // (one row for what you do at the farm: farmhush.js)
  const farm = typeof FHUSH === 'object' && FHUSH.hand.test(s), row = farm && !same && L.find(e => e.farm && now - e.t < MSGF.life + MSGF.fade);
  if (row) { Object.assign(row, { s, c: col || '#fff', i: msgfIcon(s), n: 1, t: Math.max(row.t, now - 200) }); return; }
  if (same) { same.n++; same.t = now; same.c = col || same.c; return; }
  L.push({ s, c: col === 'rainbow' ? '#ffd23f' : col || '#fff', i: msgfIcon(s), n: 1, t: now, y: null, x: 14, farm });
  // (a third row: the oldest goes at once, fading out over a short moment)
  while (L.length > MSGF.max) L.shift();
}
// the toasts: a new one, out in the world with no menu open, goes to the feed; the guidance ones stay up top
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME; if (!G || !G.toasts) return base(dt);
  const feed = msgfOn() && G.scene === 'world' && !G.menu;
  const prio = t => t.calmPrio === true || (t.calmPrio == null && typeof CALM_PRIO !== 'undefined' && CALM_PRIO.words.has(String(t.str)));
  for (const t of G.toasts) if (!t.fed) { t.fed = 1; if (feed && !prio(t)) { t.feed = 1; msgfPush(t.str, t.col); } }
  if (!G.toasts.some(t => t.feed)) return base(dt);
  // (the ones sent to the feed are not drawn up top: they age out quietly, the rest are drawn as before)
  const quiet = G.toasts.filter(t => t.feed); G.toasts = G.toasts.filter(t => !t.feed);
  try { base(dt); } finally { G.toasts = G.toasts.concat(quiet.filter(t => (t.t += dt || 0) < 3000)); }
}; }
// the feed itself, in the log feed's place (the log's own feed of passive lines is not drawn while the corner feed is on)
{ const base = drawLogFeed; drawLogFeed = (game, now) => {
  if (!msgfOn()) return base(game, now);
  const w = game.world; if (!game.profile || !w || game.menu || game.scene !== 'world') return;
  const t = performance.now(), L = MSGF.items = MSGF.items.filter(e => t - e.t < MSGF.life + MSGF.fade); if (!L.length) return;
  // (on a phone the corner is under ATTACK, LAYER and the spells: the feed sits left of the buttons, as the log's feed did)
  // (2026-12-27, the user: "takes up alof of the screen let's move it down a bit closer to skill tab but not to close to it": smaller, in
  // the middle, a little over the skill bar; over a boss's bar or a duel's panel while one is up)
  const high = t - (MSGF.up || -1e9) < 300 || (typeof invLive === 'function' && invLive(game)) || (game.omg && !game.omg.done), gB = high ? 250 : 288, x0 = VW / 2 - MSGF.w / 2, S = MSGF.size;
  L.forEach((e, i) => {
    const ty = gB - (L.length - 1 - i) * MSGF.rowH, age = t - e.t;
    e.y = e.y == null ? ty + 6 : e.y + (ty - e.y) * Math.min(1, 0.25);
    e.x = e.x * 0.75;
    const a = Math.max(0, Math.min(1, age / 150, (MSGF.life + MSGF.fade - age) / MSGF.fade)); if (a <= 0) return;
    const cnt = e.n > 1 ? `  ×${e.n}` : '', room = MSGF.w - 22 - textW(cnt, S);
    let s = e.s; if (textW(s, S) > room) { while (s.length > 4 && textW(s + '…', S) > room) s = s.slice(0, -1); s += '…'; }
    const str = s + cnt, tw = 20 + textW(str, S) + 6, x = x0 + e.x, y = e.y;
    ctx.save(); ctx.globalAlpha = a;
    // the plate: warm cocoa with a soft gold edge, like the message pills; the icon in its own little round well
    ctx.fillStyle = 'rgba(30,18,12,0.82)'; rrect(ctx, x, y - 5, tw, 10, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 0.6; rrect(ctx, x + 0.3, y - 4.7, tw - 0.6, 9.4, 4.7); ctx.stroke();
    ctx.fillStyle = '#0e0806'; ctx.beginPath(); ctx.arc(x + 7, y, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(224,166,58,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
    iconCentered('items', e.i, x + 7, y, 8);
    text(str, x + 15, y + 0.3, e.c, S, 'left');
    ctx.restore();
  });
}; }
