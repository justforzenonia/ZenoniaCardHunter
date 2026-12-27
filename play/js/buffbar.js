'use strict';
// THE BUFF ROWS (2026-12-26, the user: icons "across the screen", "caps at 8, the 2nd row also 8 before cycling through different buffs",
// "remove the amount of buff numbers", the outline is the timer): every effect on you right now as an icon, two rows of 8 as wide as your
// health frame. A 2 px outline empties clockwise as the time runs out: red, gold for one with no clock (a shield), purple for a debuff.
// Row 1 stays still; debuffs always show, first in row 2; what doesn't fit takes turns in the rest of row 2, 3 s each. A new effect says its
// name for 2 s (the mouse over an icon does too); a click or tap opens the whole list, with what each one does and its time.
// get(a, pr) returns the milliseconds left (or Infinity for an effect without a clock, like a shield).
const BUFFS = [
  { key: 'layer',  name: 'Layer',          mark: '◆', col: '#c8a8ff', get: a => a.transcend > 0 ? a.transcend : 0 },
  { key: 'ki',     name: 'Ki Form',        mark: 'K', col: '#8fe8ff', get: a => a.chiOn && a.chiT > 0 ? a.chiT : 0 },
  { key: 'sharp',  name: 'Knife Sharpen',  mark: '⚔', col: '#fff36b', get: a => a.sharpT || 0 },
  { key: 'heat',   name: 'Turn Up the Heat', mark: '♨', col: '#ff8a3a', get: a => a.heatT || 0 },
  { key: 'smoke',  name: 'Smoke Break',    mark: '~', col: '#d8e8e0', get: a => a.smokeT || 0 },
  { key: 'fed',    name: 'Well Fed',       mark: '♥', col: '#ff9ab0', get: a => a.wellFed || 0 },
  { key: 'haste',  name: 'Spell Haste',    mark: '»', col: '#9affc8', get: a => a.spellHasteT || 0 },
  { key: 'iron',   name: 'Iron Will',      mark: '■', col: '#b8c8ff', get: a => a.ironT || 0 },
  { key: 'weeds',  name: 'Weed Whirl',     mark: '✿', col: '#8fe870', get: a => a.weedsT || 0 },
  { key: 'shield', name: 'Shield',         mark: '◎', col: '#9fd3ff', get: a => a.shield > 0 ? Infinity : 0, val: a => `${Math.round(a.shield)}` },
  { key: 'meal',   name: pr => (MEAL_FX[pr.meal.id] || {}).name || 'Meal', mark: '●', col: '#ffd27a', get: (a, pr) => pr && pr.meal && pr.meal.ms > 0 && MEAL_FX[pr.meal.id] ? pr.meal.ms : 0, max: pr => (MEAL_FX[pr.meal.id] || {}).dur },
  { key: 'snack',  name: pr => (MEAL_FX[pr.snack.id] || {}).name || 'Snack', mark: '•', col: '#ffd27a', get: (a, pr) => pr && pr.snack && pr.snack.ms > 0 && MEAL_FX[pr.snack.id] ? pr.snack.ms : 0, max: pr => (MEAL_FX[pr.snack.id] || {}).dur },
  { key: 'harvest', name: 'Harvest Power', mark: '♣', col: '#b8ff8a', get: (a, pr) => (pr && pr.harvPow) || 0, max: () => FSK.powerMs },   // (farmskills.js)
  // the bad ones
  { key: 'burn',   name: 'Burning',        mark: '▲', col: '#ff6a3a', bad: true, get: a => a.status && a.status.burn ? a.status.burn.t : 0 },
  { key: 'poison', name: 'Poisoned',       mark: '☠', col: '#b06aff', bad: true, get: a => a.status && a.status.poison ? a.status.poison.t : 0 },
  { key: 'freeze', name: 'Frozen',         mark: '❄', col: '#9fe8ff', bad: true, get: a => a.status && a.status.freeze > 0 ? a.status.freeze : 0 },
  { key: 'shock',  name: 'Shocked',        mark: 'ϟ', col: '#ffe94a', bad: true, get: a => a.status && a.status.shock > 0 ? a.status.shock : 0 },
  { key: 'crack',  name: 'Armour Cracked', mark: '✕', col: '#d8a060', bad: true, get: a => a.status && a.status.crack > 0 ? a.status.crack : 0 },
  { key: 'slow',   name: 'Slowed',         mark: '↓', col: '#7ab0ff', bad: true, get: a => a.status && a.status.slow > 0 ? a.status.slow : 0 },
  { key: 'exhaust', name: 'Exhausted',     mark: '!', col: '#ff8a8a', bad: true, get: a => a.exhausted > 0 ? a.exhausted : 0 },
  // (2026-12-01: a mimic's bite, mimic.js MCURSE; no clock: it lasts until a goddess or a healing card lifts it)
  { key: 'mcurse', name: "Mimic's Curse",  mark: '☾', col: '#c04aff', bad: true, get: (a, pr) => pr && pr.mimicCurse && window.GAME && GAME.world && a === GAME.world.player ? Infinity : 0 },
  { key: 'taunt',  name: 'Taunted',        mark: '✶', col: '#ff9a5a', bad: true, get: a => a.tauntT > 0 ? a.tauntT : 0 },
];
const BUFF_LIST = { x: 6, s: 16, p: 22, cap: 8, badCap: 6, row2: 22, hold: 3000, fade: 400, say: 2000, again: 180000, last: 3000, bad: '#c45cff', good: '#ff2e2e', still: '#ffd24a', sheet: 'assets/icons_SkillIcon.png' };
const BROW = { seq: {}, n: 0, seen: {}, said: {}, q: [], note: null, ready: false, known: {}, list: [], rect: null, at: 0, low: 0, open: false, px: 0, py: 0 };
// the icon of each one on the skill sheet (13 px cells); support and bond cards' boosts go by the stat they raise (SUPPORT, defs.js)
const BUFF_ICON = { layer: 0, ki: 1, sharp: 9, heat: 8, haste: 6, iron: 35, weeds: 4, shield: 14, fed: 32, smoke: 22 };
const BUFF_STAT = { brutal: [5, 'You deal more damage'], hide: [18, 'You take less damage'], swift: [23, 'You move faster'], frenzy: [33, 'You attack faster'], crit: [28, 'More yellow critical hits'], evade: [24, 'You dodge more hits'], regen: [19, 'Heals you a little every second'] };
const BUFF_LONG = new Set(['meal', 'snack', 'harvest', 'tea', 'rested']);
const BUFF_DOES = { layer: 'Your Layer form is on', ki: 'Your Ki form is on', sharp: 'Your blows cut deeper and crit more', heat: 'Faster, stronger, and your blows burn', smoke: 'Half of all hits miss you, and you heal',
  fed: 'More damage, less taken, and you heal', haste: 'You move faster', iron: 'Double defence', weeds: 'Faster while the weeds whirl', shield: 'Takes the hits before your health does',
  burn: 'You lose health while it burns', poison: 'You lose health slowly', freeze: 'You cannot move', shock: 'A short jolt', crack: 'You take 25% more damage', slow: 'You walk slower', exhaust: 'You take more damage after the Layer',
  mcurse: '25% less damage: pray or heal by card', taunt: 'Monsters come for you', soak: '15% slower; ice and lightning last longer', charm: 'You drift to the monster: dash to stop', blind: 'A quarter of your blows miss', weak: 'Your blows do 20% less', daze: 'A short stagger',
  silence: 'No spell cards; your blows still work', bleed: 'Stand still and it closes faster', frostbite: 'The fifth one freezes you', cursed: 'Healing does half', confuse: 'Your directions are swapped', doom: 'Beat its caster or heal to full', petrify: 'Press dash 5 times to break free', venom: 'Grows stronger: any heal cures it', pressure: 'No spell cards while it lasts' };
// (2026-12-26, the user: "the icons overlap debuff and stats", "i just need 1 chance card half damage buff overlapping"): support and bond
// cards' boosts (a.sup, Half damage among them: gamelog.js drew them over this list) and Well Rested (homelife.js) are rows of this one
// list now.
function buffExtraRows(a, pr) {
  const boost = (a.sup || []).filter(b => b.t > 0).sort((x, y) => x.t - y.t).map(b => ({ ms: b.t, B: { key: 'sup:' + b.id + b.k, k: b.k, half: typeof ONE !== 'undefined' && b.id === ONE.sp, name: `${b.label} ${b.stat || ''}`.trim(), mark: typeof ONE !== 'undefined' && b.id === ONE.sp ? '½' : '▲', col: b.col, boost: true, max: () => b.max } }));
  const w = window.GAME && GAME.scene === 'world' && GAME.world, R = w && a === w.player && !(typeof orArena === 'function' && orArena(GAME)) && pr && pr.rested;   // (not in the online raid's calm arena)
  const rest = R && R.ms > 0 ? [{ ms: R.ms, B: { key: 'rested', name: `Well Rested +${Math.round(R.pow * 100)}%`, mark: '☾', col: '#c8d8ff', max: () => HL.restMs, val: () => `${Math.ceil(R.ms / 60000)} min` } }] : [];
  if (w && a === w.player && typeof xcfList === 'function') for (const q of xcfList(pr)) rest.push({ ms: Infinity, B: { key: q.key, name: q.name, mark: '★', col: '#ffe27a', does: q.does } });   // (a full golden card: raidlevel.js)
  return { boost, rest };
}
const buffName = (B, pr) => (typeof B.name === 'function' ? B.name(pr) : B.name);
function buffDoes(B, pr) {
  if (B.does) return B.does;
  if (B.k && BUFF_STAT[B.k]) return B.half ? 'You take half damage' : BUFF_STAT[B.k][1];
  try {
    if (B.key === 'meal') return mealText(MEAL_FX[pr.meal.id]); if (B.key === 'snack') return mealText(MEAL_FX[pr.snack.id]); if (B.key === 'tea') return mealText(DOJO_TEAS[pr.tea.i]);
    if (B.key === 'rested') return 'More ATK and HP after a good sleep'; if (B.key === 'harvest') return `+${Math.round(fsSk(pr, 'power') * FSK.power * 100)}% from working the farm`;
  } catch (e) {}
  return BUFF_DOES[B.key] || '';
}
// everything on you now: { good, bad }, each { B, ms, k (part of its time left) }. The quick ones first, food and rest after them, and in the
// order they came, so an icon never jumps about as the times change
function buffRows(a, pr) {
  const R = BROW, good = [], bad = [], X = buffExtraRows(a, pr), live = {};
  const put = (B, ms) => { live[B.key] = 1; if (R.seq[B.key] == null) R.seq[B.key] = R.n++; if (ms !== Infinity) R.seen[B.key] = Math.max((B.max && B.max(pr)) || 0, R.seen[B.key] || 0, ms); (B.bad ? bad : good).push({ B, ms, k: ms === Infinity ? 1 : Math.min(1, ms / R.seen[B.key]) }); };
  for (const B of BUFFS) { let ms = 0; try { ms = B.get(a, pr) || 0; } catch (e) { ms = 0; } if (ms > 0) put(B, ms); }
  for (const q of X.boost.concat(X.rest)) put(q.B, q.ms);
  for (const k in R.seq) if (!live[k]) { delete R.seq[k]; delete R.seen[k]; }
  good.sort((p, q) => BUFF_LONG.has(p.B.key) - BUFF_LONG.has(q.B.key) || R.seq[p.B.key] - R.seq[q.B.key]);
  return { good, bad };
}
// one icon. A debuff has its own tile (debuffs.js), food its own picture, tea and sleep are drawn here; the rest come from the skill sheet
const BUFF_MOON = ['00011100', '00110000', '01110000', '01110000', '01110000', '01111001', '00111111', '00011110'], BUFF_CUP = ['01001000', '00100100', '00000000', '11111100', '11111111', '11111101', '11111111', '01111000'], BUFF_CROSS = ['00011000', '00011000', '00011000', '11111111', '11111111', '00011000', '00011000', '00011000'];
function buffIcon(B, x, y, s, now, pr) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = B.key === 'rested' ? '#1c2450' : BUFF_LONG.has(B.key) ? '#4a3320' : '#120a16'; ctx.fillRect(x, y, s, s);
  const bits = (M, col) => { const u = s / 12; ctx.fillStyle = col; M.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] === '1') ctx.fillRect(x + (2 + i) * u, y + (2 + j) * u, u + 0.05, u + 0.05); }); };
  const mark = () => text(B.mark, x + s / 2, y + s / 2 + 0.5, B.col, 9);
  try {
    if (B.bad) { if (!(typeof dbIcon === 'function' && dbIcon(B.key, x, y, s, now))) mark(); }
    else if (B.key === 'fullxp' || B.key === 'fullzc') drawXpCard(x + s / 2, y + s / 2, s, now, B.key === 'fullzc');
    else if (B.key === 'rested') bits(BUFF_MOON, '#e8ecff'); else if (B.key === 'tea') bits(BUFF_CUP, '#d8f0b0'); else if (B.k === 'regen') bits(BUFF_CROSS, '#7af08a');
    else if (BUFF_LONG.has(B.key)) iconCentered('items', itemIcon(B.key === 'meal' ? pr.meal.id : B.key === 'snack' ? pr.snack.id : 'wheat'), x + s / 2, y + s / 2, s * 0.92);
    else { const im = img(BUFF_LIST.sheet), i = B.half ? 31 : B.k && BUFF_STAT[B.k] ? BUFF_STAT[B.k][0] : BUFF_ICON[B.key] != null ? BUFF_ICON[B.key] : 2; if (im && im.naturalWidth) ctx.drawImage(im, i * 13, 0, 12, 12, x, y, s, s); else mark(); }
  } catch (e) { mark(); }
  ctx.restore();
}
// its outline: k of it left, emptying clockwise from the top middle; dark where the time is gone
function buffEdge(x, y, s, k, col) {
  const S = s + 2, X = x - 1, Y = y - 1; let left = S * 4 * k, cx = X + S / 2, cy = Y;
  ctx.save(); ctx.strokeStyle = '#1a0a10'; ctx.lineWidth = 3; ctx.strokeRect(X, Y, S, S); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  if (k >= 1) ctx.strokeRect(X, Y, S, S);
  else { // (the part that is left: from the hand, round to the top middle again)
    const E = [[-1, 0, S / 2], [0, 1, S], [1, 0, S], [0, -1, S], [-1, 0, S / 2]]; ctx.beginPath(); ctx.moveTo(cx, cy);
    for (const [dx, dy, l] of E) { const d = Math.min(l, left); if (d <= 0) break; cx += dx * d; cy += dy * d; ctx.lineTo(cx, cy); left -= d; } ctx.stroke(); }
  ctx.restore();
}
const buffCol = q => (q.B.bad ? BUFF_LIST.bad : q.ms === Infinity ? BUFF_LIST.still : BUFF_LIST.good);
const buffTime = (q, a) => (q.B.key === 'shield' ? q.B.val(a) : q.ms === Infinity ? 'stays' : q.ms >= 60000 ? `${Math.ceil(q.ms / 60000)} min` : `${Math.ceil(q.ms / 1000)} s`);
// where the rows stand: under the health frame; with a partner's card there (heropartner.js), right beside it. They step below the
// phone's item slot (beltmove.js) if it was put there
function buffPlace(y0) {
  const L = BUFF_LIST, card = y0 > 80, at = { x: L.x + 4, y: 75 };
  if (card) at.x = Math.max(at.x, HERO_P.hud.x + HERO_P.hud.w + 7);
  if (window.GAME && GAME.scene === 'world' && typeof TOUCH !== 'undefined' && TOUCH.on && !SET.beltHide && BELT.x < at.x + L.cap * L.p && BELT.x + 4 * BELT.s + 3 * BELT.gap + 10 > at.x && BELT.y - 8 < at.y + 38 && BELT.y + BELT.s + 24 > at.y) { at.x = Math.max(at.x, 86); at.y = BELT.y + BELT.s + 26; }
  return at;
}
function drawBuffList(a, pr, y0, now) {
  const R = BROW, L = BUFF_LIST, t = performance.now(); if (!R.ready && typeof DBX !== 'undefined') img(DBX.sheet), img(L.sheet);   // (ready before the first one is needed)
  if (!a) { R.rect = null; return; }
  const { good, bad } = buffRows(a, pr), all = bad.concat(good); R.list = all;
  // a new one says its name (each at most once in 3 minutes: cards bring some back all the time)
  for (const q of all) { const n = buffName(q.B, pr); if (R.ready && q.k > 0.9 && !R.known[q.B.key] && !(t - R.said[n] < L.again)) { R.said[n] = t; R.q.push(q.B.key); if (R.q.length > 3) R.q.shift(); } }
  R.known = {}; for (const q of all) R.known[q.B.key] = 1; R.ready = true;
  if (!all.length) { R.rect = null; R.note = null; R.q.length = 0; return; }
  const P = buffPlace(y0), cell = [];
  const one = (q, x, y, al = 1) => { const soon = q.ms < L.last ? 0.7 + 0.3 * Math.sin(now / 200) : 1; ctx.save(); ctx.globalAlpha *= al * soon; buffIcon(q.B, x, y, L.s, now, pr); buffEdge(x, y, L.s, q.k, buffCol(q)); ctx.restore(); cell.push({ x, y, q }); };
  good.slice(0, L.cap).forEach((q, i) => one(q, P.x + i * L.p, P.y));
  const y2 = P.y + (good.length ? L.row2 : 0), firm = bad.slice(0, L.badCap), n = firm.length;
  if (n) { ctx.fillStyle = 'rgba(58,14,84,0.8)'; rrect(ctx, P.x - 4, y2 - 2.5, n * L.p + 2, L.s + 5, 3); ctx.fill(); firm.forEach((q, i) => one(q, P.x + i * L.p, y2)); }
  const rest = bad.slice(L.badCap).concat(good.slice(L.cap)), room = L.cap - n;
  if (rest.length) { const pages = Math.ceil(rest.length / room), pg = Math.floor(t / L.hold) % pages, u = t % L.hold, al = pages < 2 ? 1 : Math.min(1, u / L.fade, (L.hold - u) / L.fade); rest.slice(pg * room, pg * room + room).forEach((q, i) => one(q, P.x + (n + i) * L.p, y2, al)); }
  const two = good.length && (n || rest.length); R.low = (two ? y2 : P.y) + L.s + 3; R.rect = { x: P.x - 4, y: P.y - 4, w: Math.max(...cell.map(c => c.x)) - P.x + L.p + 4, h: R.low - P.y + 5 }; R.at = t;
  // the name: the one under the mouse, or a new one
  if (R.note && (t - R.note.t > (R.q.length ? 1200 : L.say) || !R.known[R.note.key])) R.note = null; if (!R.note && R.q.length) R.note = { key: R.q.shift(), t };
  const hov = !(typeof TOUCH !== 'undefined' && TOUCH.on) && cell.find(c => mouse.x >= c.x - 2 && mouse.x < c.x + L.s + 3 && mouse.y >= c.y - 2 && mouse.y < c.y + L.s + 3), tell = hov ? hov.q : R.note && all.find(q => q.B.key === R.note.key);
  if (tell && !R.open) { const s = buffName(tell.B, pr) + (hov ? ` · ${buffTime(tell, a)}` : ''), x = P.x + Math.min(L.cap, Math.max(1, good.length || n)) * L.p + 1, w = textW(s, 7.5) + 10; ctx.save(); if (!hov) ctx.globalAlpha *= Math.min(1, (t - R.note.t) / 200 + 0.2); ctx.fillStyle = tell.B.bad ? 'rgba(48,14,66,0.92)' : 'rgba(20,14,24,0.9)'; rrect(ctx, x, P.y + 1, w, 14, 3); ctx.fill(); text(s, x + 5, P.y + 8.5, tell.B.bad ? '#f0d0ff' : '#fff4d8', 7.5, 'left'); ctx.restore(); }
}
// ---- the whole list (a click or tap on the icons): drawn over the HUD each frame; the next click, a step or a menu closes it
function drawBuffPage(g, now) {
  const R = BROW, p = g.world.player, pr = g.profile, { good, bad } = buffRows(p, pr), all = bad.concat(good), H1 = 19, max = 11; if (!all.length) { R.open = false; return; }
  const cols = all.length > max ? 2 : 1, show = all.slice(0, max * 2), rows = Math.min(max, show.length), W = 226, x = BUFF_LIST.x + 2, y = 66, w = W * cols + 6, h = rows * H1 + 24;
  ctx.fillStyle = 'rgba(20,14,24,0.96)'; rrect(ctx, x, y, w, h, 5); ctx.fill(); ctx.strokeStyle = '#d8a848'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  text('ON YOU NOW', x + w / 2, y + 10, '#ffe9a8', 8.5);
  show.forEach((q, i) => { const X = x + 8 + Math.floor(i / max) * W, Y = y + 20 + (i % max) * H1, t = buffTime(q, p), d = buffDoes(q.B, pr), tw = textW(t, 7.5), room = W - 34 - tw; buffIcon(q.B, X, Y, 14, now, pr); buffEdge(X, Y, 14, q.k, buffCol(q));
    let n = buffName(q.B, pr), e = d; while (n.length > 4 && textW(n, 7.5) > room) n = n.slice(0, -2) + '…'; while (e.length > 4 && textW(e, 7, false) > W - 34) e = e.slice(0, -2) + '…';
    text(n, X + 20, Y + (d ? 3 : 7), q.B.bad ? '#e8b8ff' : '#ffffff', 7.5, 'left'); if (d) text(e, X + 20, Y + 11.5, '#d8ceb8', 7, 'left', false); text(t, X + W - 14, Y + 3, '#ffe08a', 7.5, 'right'); });
}
// a tip's window (tips.js) opens under the icons, not over them
const buffTipDy = () => (BROW.rect && performance.now() - BROW.at < 400 ? Math.max(0, BROW.low + 3 - 78) : 0);
// (its click and its drawing are hooked on in trackfold.js, which loads last)
