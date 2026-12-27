(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_16.js'] = 1;
// ==== js/dmgfont.js ====
// FIRE NUMBERS (2026-12-25): damage in pixel numbers with the fire of the original Zenonia's CRASH! sprite, and on your
// critical hits the word DAMAGE (that sprite redrawn: _mockups/damage_sprites/make_damage.py). The user picked "1 Fire" from
// the mock-up; the original's burst was tried behind the word and taken out again the same day at the user's wish. MISS is the original's own "miss!" sprite.
//   world.js drawWorld calls dmgDraw(f, u) for each float; true = drawn here, false = drawn as text as before.
//   combat.js dealDamage calls dmgWord after a double critical hit (combat.js DCRIT). The word is a float ("~DAMAGE"), so co-op friends see it too (net.js).
// Every art pixel is a whole number of screen pixels. A number is put together once and kept (DMGF.keep).
const DMGF = {
  keep: 140, big: 1.4, large: 1.25, maxW: 92,   // (critical hits x1.4; TEXT SIZE Large x1.25; never wider than this many world pixels)
  // (2026-12-26, the user: "shouldnt critical be yellow and double damage by a critical hit be the damage": a critical is yellow and, since "i want 3 colors" the same day, only a double critical says DAMAGE,
  // one word a second at most, so a hero who lands many keeps the fight in view)
  room: 1000,
  pop: 90, popFrom: 1.75, popWhite: 150,   // (a number lands big, settles in `pop` ms and is white at first)
  calm: 10, packed: 16,   // (a crowd: over 10 numbers up, all are drawn at the plain size; over 16, the small ticks are left out)
  // (2026-12-26, the user: "damage word doesnt feel like i caused damage"): the word and its number drop onto the foe from `from` times their
  // size in `slam` ms, flash white for `flash` ms, give one small bounce of `hop` px, the fight holds for `hold` ms (not online), and a small foe is
  // pushed `push` times as far. They sit `over` px over its head, so its body and its health bar stay in view. MOTION reduced: they just appear.
  slam: 100, from: 2, flash: 110, hop: 3, bounce: 150, hold: 60, push: 2.2, over: 39,
  tally: 3000,   // (TOTAL DAMAGE: starts again this long after your last hit)
};
const DMG_GLYPH = {"0": ".#####.|#######|##...##|##...##|##...##|##...##|##...##|#######|.#####.",
  "1": "..###|.####|#####|..###|..###|..###|..###|..###|..###",
  "2": ".#####.|#######|##...##|....###|...###.|..###..|.###...|#######|#######",
  "3": ".#####.|#######|##...##|.....##|..####.|.....##|##...##|#######|.#####.",
  "4": "...####|..#####|.###.##|###..##|##...##|#######|#######|.....##|.....##",
  "5": "#######|#######|##.....|######.|#######|.....##|##...##|#######|.#####.",
  "6": "..####.|.#####.|###....|######.|#######|##...##|##...##|#######|.#####.",
  "7": "#######|#######|....###|....##.|...###.|...##..|..###..|..##...|..##...",
  "8": ".#####.|#######|##...##|##...##|.#####.|##...##|##...##|#######|.#####.",
  "9": ".#####.|#######|##...##|##...##|#######|.######|....###|.#####.|.####..",
  "!": "###|###|###|###|###|.#.|...|###|###",
  ",": "...|...|...|...|...|.##|.##|.##|##."};
// thin ones, for the small numbers (burn, poison, thorns)
const DMG_THIN = {"0": ".###.|##.##|##.##|##.##|##.##|##.##|##.##|##.##|.###.",
  "1": "..##.|.###.|####.|..##.|..##.|..##.|..##.|..##.|..##.",
  "2": ".###.|##.##|...##|...##|..##.|.##..|##...|##...|#####",
  "3": ".###.|##.##|...##|...##|..##.|...##|...##|##.##|.###.",
  "4": "...##|..###|.####|##.##|##.##|#####|...##|...##|...##",
  "5": "#####|##...|##...|####.|...##|...##|...##|##.##|.###.",
  "6": ".###.|##.##|##...|##...|####.|##.##|##.##|##.##|.###.",
  "7": "#####|...##|...##|..##.|..##.|.##..|.##..|.##..|.##..",
  "8": ".###.|##.##|##.##|##.##|.###.|##.##|##.##|##.##|.###.",
  "9": ".###.|##.##|##.##|##.##|.####|...##|...##|##.##|.###.",
  "!": "##|##|##|##|##|##|..|##|##"};
const DMG_ART = {}; for (const [k, src] of Object.entries({
  word: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAZCAYAAACB6CjhAAACe0lEQVR42tVYy23sMAwcL14RSgFpIGUssJfXge/ugDkmHbx7OnAzW4Ry3wL4DrEUiqLo9fqDxICQtRxJ5HBmaLjDsRc35jvnebdnQKcdE9UDAEAAohgaHKqfsQPc6qvbq8oyuSfxOwII/dfvz4/8rAPA8ll6rtZvHu+fDSndWUkCQJwS1fNz0kj/Gz9KELeUymklxe+iaujt5P85zEjV986lDaRyWkPxKJLTlNcJFMlfAgBg0DtfAl6nalt7SI8IPfDWm+cvAuL0SPI0BZCSCiIQGEllPV/Cd1LTfN5vbIMimTIYPhHaQGxvcBFg7r+HvI/C9QlgHgPzGPK8/Kvn5T2ceeu8mM6r49invaUgSAWago0KBDOx67lcfz0zX895fTQAtECFAl2eb7Xh1R5AgoKD1Pzfzy85jKGgK55fmnsNlmFez3ng+aVYP8zE9m60XHpAEjw3FlX2RrmyxfoblZW9UZ4jsY5vVDFF3kcnTs3Uewyy0JSkI81okwSNq6CZ6/XMpQeI+7yfmCMDTBkHWUUSXkU1WL6+reFpPlVGVrKVnAa1CbIGSexbgD7FQo0cWkbtOnw03LU6RFQ8OpWbo2qLvhokZm6CUBmlVTSnS7iaabU0TXftxljgxvf4UAZhAjg6srC6RSO/WjOtFiNbVWFySuMPJLyoBUsgKrklVjbapQGCrXsPhOho9YDvCZVRV8lPMXrdqmJA1EC00DM0GPep+CKJuB7ReHFqIpsAMDV0DN0XgUHKG+B70p2vumOwNX8c3RexYQ6EJUWqXD7RyjgAvwSExx1XbmrQH78EhHVGQ8bbHH7mtYsx501/ePKtDrHJV2E+6jv90dd/exq3/k+pxVUAAAAASUVORK5CYII=',
  miss: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAJCAYAAABT2S4KAAAAbUlEQVR42mNkoC/4j8ZnZKS35f+fQ22WhNJYXEU7FzxH874kAwMLNgl0Rdhcjk0PMXLogAVdEbJF/59DMKMkqgHIFqAbjE8OG2AiJfjQQwFdnBQ5GJuJ3PgkFCpEyjGyUCMxkRL/A5kLsNnFCACPZDFi0WPBtQAAAABJRU5ErkJggg==',
})) { const im = new Image(); im.onload = () => { DMG_ART[k] = im; }; im.src = src; }

const dmgMix = (c, k) => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return '#' + v.map(x => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k)).toString(16).padStart(2, '0')).join(''); };
const dmgRamp = (c, edge) => ({ bands: [-0.1, 0, 0.25, 0.5, 0.85].map(k => dmgMix(c, k)), edge });
// COLOUR SCHEME A, "silver hits, fire criticals" (picked by the user, 2026-12-25: _mockups/damage_sprites/colour_schemes.jpg)
const DMG_RED = dmgRamp('#ff3a3a', '#7b0000'), DMG_EMBER = dmgRamp('#ff6a1e', '#6a1c00');
const DMG_SILVER = { bands: ['#ffffff', '#ffffff', '#f0f2fa', '#d4d8e8', '#b4bad0', '#98a0bc'], edge: '#3a4058' }, DMG_ASC = { bands: ['#ffffff', '#ffffff', '#e8d8ff', '#ccb0ff', '#b48cff'], edge: '#3c1c8c' };
// the float's own colour says what kind of hit it was (combat.js): the key here -> how it is painted. Any other colour gets a ramp of itself.
const DMG_PAINT = {
  '#fff': DMG_SILVER,   // (a plain hit; a critical, '#ffd23f', is set below in the TOTAL DAMAGE gold)
  '#ff7a2f': DMG_EMBER, '#ff9a3c': DMG_EMBER, '#ff9a3a': DMG_EMBER,   // (fire, burn)
  '#7fd6ff': dmgRamp('#3cb4ff', '#0c2c6c'), '#fff36b': { bands: ['#ffff50', '#ffff50', '#ffff8c', '#ffffc0', '#ffffff'], edge: '#1c3c9c' },   // (ice, lightning)
  '#c69a5b': dmgRamp('#b87a3c', '#3c2008'), '#9df7c5': dmgRamp('#3ce6a8', '#0a4c38'), '#b06bff': dmgRamp('#a050ff', '#30106a'),   // (earth, wind, dark)
  '#8cff4e': dmgRamp('#78e020', '#224c04'), '#ffe9a8': { bands: ['#ffffff', '#fff4fa', '#ffdcee', '#ffc4e0', '#ffb0d4'], edge: '#8c3468' },   // (poison, holy)
  '#ff6102': { bands: ['#ffe35a', '#ffc23a', '#ff9420', '#ff6212', '#f03a10', '#c81e10'], edge: '#5a0a00' },   // (a double critical, x4: combat.js DCRIT.col; the fire of the word DAMAGE)
  '#ff8a8a': DMG_RED, '#ff5a6a': DMG_RED, '#fff0a0': DMG_ASC, '#ffffff': DMG_ASC,   // (hits on you; ascended)
};
const dmgPaint = col => DMG_PAINT[col] || (DMG_PAINT[col] = /^#[0-9a-f]{6}$/i.test(col) ? dmgRamp(col, dmgMix(col, -0.7)) : DMG_SILVER);
const DMG_KEPT = new Map();
function dmgPic(s, paint, thin) {
  const key = s + paint.bands[0] + paint.edge + (thin ? 't' : ''), had = DMG_KEPT.get(key); if (had) return had;
  let c = null; if (DMG_KEPT.size >= DMGF.keep) { const k = DMG_KEPT.keys().next().value; c = DMG_KEPT.get(k); DMG_KEPT.delete(k); }
  c = dmgMake(c || document.createElement('canvas'), s, paint, thin); DMG_KEPT.set(key, c); return c;
}
function dmgMake(c, s, paint, thin) {
  const F = thin ? DMG_THIN : DMG_GLYPH, G = [...s].map(c => (F[c] || F['0']).split('|')), h = G[0].length, W = G.reduce((n, g) => n + g[0].length + 1, 3), H = h + 4, m = new Uint8Array(W * H);
  let x0 = 2; for (const g of G) { g.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') m[(y + 2) * W + x0 + x] = 1; }); x0 += g[0].length + 1; }
  for (let ring = 2; ring < 4; ring++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (m[y * W + x]) continue; let hit = false;
    for (let b = -1; b < 2 && !hit; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && m[Y * W + X] && m[Y * W + X] < ring) { hit = true; break; } }
    if (hit) m[y * W + x] = ring;
  }
  c.width = W; c.height = H; const g = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = m[y * W + x]; if (!v) continue;
    let e = x + 1; while (e < W && m[y * W + e] === v) e++;
    g.fillStyle = v === 1 ? paint.bands[Math.min(paint.bands.length - 1, Math.floor((y - 2) / h * paint.bands.length))] : v === 2 ? paint.edge : '#000000'; g.fillRect(x, y, e - x, 1); x = e - 1;
  }
  return c;
}
// centred on x, y (world), each art pixel n screen pixels
function dmgPut(t, im, x, y, n) { ctx.drawImage(im, Math.round(t.a * x + t.e - im.width * n / 2), Math.round(t.d * y + t.f - im.height * n / 2), im.width * n, im.height * n); }
// the drop: how far along (0..1), the size to add in whole screen pixels per art pixel, the bounce, and the white flash's strength
function dmgSlam(f, u, still) {
  const now = performance.now(), e = still ? 1e9 : now - (f.born || (f.born = now)), k = Math.min(1, e / DMGF.slam), b = (e - DMGF.slam) / DMGF.bounce;
  return { in: 0.35 + 0.65 * k, add: Math.ceil(u * (DMGF.from - 1) * (1 - k * k)), up: b > 0 && b < 1 ? Math.sin(b * Math.PI) * DMGF.hop : 0, white: k < 1 ? 0 : Math.max(0, 1 - (e - DMGF.slam) / DMGF.flash) };
}
const DMG_WHITE = { bands: ['#ffffff'], edge: '#ffae18' };   // (a warm edge, so the digits stay readable in the flash)
let DMG_WORD_WHITE = null;
function dmgWordWhite() {
  const im = DMG_ART.word; if (DMG_WORD_WHITE || !im) return DMG_WORD_WHITE;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return (DMG_WORD_WHITE = c);
}
const dmgHop = t => (t < 260 ? Math.sin(t / 260 * Math.PI) * 6 : 0);
function dmgDraw(f, t, busy = 0) {   // (busy: how many numbers are up, world.js)
  const s = f.str; if (typeof s !== 'string') return false;
  const word = s === '~DAMAGE', miss = s === 'MISS' && DMG_ART.miss && !(typeof I18N !== 'undefined' && I18N.lang && I18N.lang !== 'en'), lost = !f.num && /^-\d+$/.test(s);
  if (!word && !miss && !lost && !(f.num && /^\d+!?$/.test(s))) return false;
  const u = Math.max(1, Math.round(t.a)), large = typeof SET !== 'undefined' && SET.textSize === 'large', still = typeof SET !== 'undefined' && SET.motion, y = f.y - (still || f.said || word ? 0 : dmgHop(f.t)) - Math.max(0, f.t - 260) * 0.02, x = f.x + (still ? 0 : (f.vx || 0) * f.t / 1000);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, (800 - f.t) / 250));
  if (word) {
    f.up = (f.up || 0) + ((f.lift || 0) - (f.up || 0)) * 0.3;   // (it climbs over numbers that stack up under it)
    if (DMG_ART.word) {
      const S = dmgSlam(f, u, still), n = u + S.add, al = ctx.globalAlpha;
      // (a tall foe near the top of the screen: the pair comes down together, clear of the clock and of a buff list that reaches the middle)
      const top = t.d * (y - 25 - f.up - S.up) + t.f - DMG_ART.word.height * u / 2, roof = 66 * cv.height / VH, low = Math.max(0, roof - top) / t.d; if (f.pair) f.pair.low = low;
      ctx.globalAlpha = al * S.in; dmgPut(t, DMG_ART.word, x, y - 25 - f.up - S.up + low, n);
      if (S.white > 0) { ctx.globalAlpha = al * S.white; dmgPut(t, dmgWordWhite(), x, y - 25 - f.up - S.up + low, n); }
    }
  } else if (miss) dmgPut(t, DMG_ART.miss, x, y, large ? Math.max(u, Math.round(t.a * DMGF.large)) : u);
  else {
    if (busy > DMGF.packed && f.size < 9 && f.num) { ctx.restore(); return true; }
    if (f.thin === undefined) f.thin = f.size < 9;   // (settled when it appears: merged hits grow f.size)
    const im = dmgPic(lost ? s.slice(1) : s, lost ? DMG_RED : dmgPaint(f.col), f.thin), k = large && busy <= DMGF.calm ? DMGF.large : 1; let n = Math.max(1, Math.round(t.a * k));
    const big = !f.thin && (s.endsWith('!') || f.size >= 13); if (big && (busy <= DMGF.calm || f.said)) n = Math.max(n + 1, Math.round(t.a * k * DMGF.big));
    const own = f.num && !f.said && !f.thin && !still && busy <= DMGF.calm && f.col !== '#ff8a8a' && f.col !== '#ff5a6a', e = own ? performance.now() - (f.born || (f.born = performance.now())) : 1e9;   // (not the hits you take)
    if (f.t < 60 && !still && !big && !own && busy <= DMGF.calm) n++;   // (a soft pop)
    while (n > 1 && im.width * n > DMGF.maxW * t.a) n--;
    if (f.said) {
      const S = dmgSlam(f, u, still), al = ctx.globalAlpha, Y = y - S.up + (f.low || 0);
      ctx.globalAlpha = al * S.in; dmgPut(t, im, x, Y, n + S.add); if (S.white > 0) { ctx.globalAlpha = al * S.white; dmgPut(t, dmgPic(s, DMG_WHITE, f.thin), x, Y, n); }
    } else {
      const k2 = Math.min(1, e / DMGF.pop), N = n + (k2 < 1 ? Math.ceil(n * (DMGF.popFrom - 1) * (1 - k2 * k2)) : 0), al = ctx.globalAlpha; dmgPut(t, im, x, y, N);
      if (e < DMGF.popWhite && !(typeof SET !== 'undefined' && SET.noFlash)) { ctx.globalAlpha = al * (1 - e / DMGF.popWhite); dmgPut(t, dmgPic(lost ? s.slice(1) : s, DMG_WHITE, f.thin), x, y, N); }
    }
  }
  ctx.restore(); return true;
}
// DAMAGE over the number just made (the last float), on a hero's double critical hits, one word a second at most
function dmgWord(world, att, def, dmg) {
  const h = critHero(att), F = world.floats, f = F[F.length - 1]; if (!h || def === h || !f || f.str !== dmg + '!' || (typeof SET !== 'undefined' && !SET.nums)) return false;
  const now = performance.now(); if (now - (world.dmgSaid || -1e9) < DMGF.room) return false;
  world.dmgSaid = now; f.x = f.x0; f.vx = 0; f.said = true; f.born = now;
  f.y = Math.min(f.y, def.y - (def.z || 0) - (def.h || 26) * (def.scale || 1) - DMGF.over);   // (over its name and health bar)
  if (!(window.GAME && GAME.net)) world.hitStop = Math.max(world.hitStop || 0, DMGF.hold / HIT_STOP);   // (HIT_STOP: a freeze lasts that share of its number, combat.js)
  F.splice(F.length - 1, 0, { x: f.x, y: f.y, x0: f.x, y0: f.y, str: '~DAMAGE', col: '#ff6100', size: 1, t: 0, num: false, vx: 0, born: now, pair: f });   // (before the number, so the number is on top)
  return true;
}
// a friend's game gets it as a float by name (net.js): it goes straight in, not to the reaction icons (elemreact.js)
{ const ft = floatText; floatText = (world, x, y, str, ...r) => {
  if (str === '~DAMAGE') { if (typeof SET === 'undefined' || SET.nums) world.floats.push({ x, y, x0: x, y0: y, str, col: '#ff6100', size: 1, t: 0, num: false, vx: 0 }); return; }
  const n = world.floats.length; ft(world, x, y, str, ...r); if (world.floats.length === n) return;
  const f = world.floats[world.floats.length - 1]; if (f.num) for (const o of world.floats) if (o.str === '~DAMAGE' && o.t < 600 && Math.abs(o.x0 - x) < 24 && Math.abs(o.y0 - f.y) < 90 && o.y - f.y > (o.lift || 0)) o.lift = o.y - f.y;
}; }

// TOTAL DAMAGE (2026-12-25, the user: "counter on the side adds up all the damage you did in a spam of 3 seconds, after 3 seconds
// counter resets"): every hit you or your helpers land adds up at the right side, above the HITS; it starts again DMGF.tally ms
// after the last hit. Burn and poison you left add to it without keeping it going. Kept on the hero (tally, tallyN, tallyT), so
// in co-op the host counts for each friend and sends it with their own numbers (net.js NET_ME). DAMAGE NUMBERS off hides it.
const DMG_OWNER = new WeakMap();   // (a burn or poison -> the hero who left it; not kept on it, it is sent to friends as it is)
const dmgOwn = (st, att) => { const h = st && critHero(att); if (h) DMG_OWNER.set(st, h); return st; };
function dmgTally(att, def, n) {
  const h = critHero(att); if (!h || h === def || !(n > 0)) return;
  if (!(h.tallyT > 0)) { h.tally = 0; h.tallyN = 0; h.tallyDummy = false; } if (def.dummy) h.tallyDummy = true; h.tally += Math.round(n); h.tallyN++; h.tallyT = DMGF.tally;
}
function dmgTallyTick(st, n) { let h = DMG_OWNER.get(st); const p = window.GAME && GAME.world && GAME.world.player; if (h && !h.netGid && p && h !== p && h.team === p.team && !h.coop2) h = p; if (h && h.tallyT > 0) h.tally += n; }
// (the same pixel lettering in its own gold, not the fire: the user picked it from six colours, 2026-12-25)
Object.assign(DMG_THIN, {"T": "######|######|..##..|..##..|..##..|..##..|..##..|..##..|..##..",
  "O": ".####.|######|##..##|##..##|##..##|##..##|##..##|######|.####.",
  "A": ".####.|######|##..##|##..##|######|######|##..##|##..##|##..##",
  "L": "##...|##...|##...|##...|##...|##...|##...|#####|#####",
  "D": "#####.|######|##..##|##..##|##..##|##..##|##..##|######|#####.",
  "M": "##...##|###.###|#######|#######|##.#.##|##...##|##...##|##...##|##...##",
  "G": ".#####|######|##....|##....|##.###|##.###|##..##|######|.#####",
  "E": "######|######|##....|#####.|#####.|##....|##....|######|######",
  " ": "..|..|..|..|..|..|..|..|.."});
const DMG_TOTAL = { bands: ['#fff6c8', '#ffe98a', '#ffd83f', '#ffd83f', '#f0b81e', '#d89a10'], edge: '#5c3c00' }; DMG_PAINT['#ffd23f'] = DMG_TOTAL;
const DMG_SIDE = { x: 14, y: 132, shown: 0, at: 0, str: '', pic: null };
function drawDmgTally(a, now) {
  const S = DMG_SIDE; if (!(a.tallyT > 0) || !(a.tallyN >= 2) || (typeof SET !== 'undefined' && !SET.nums)) { S.shown = 0; S.str = ''; return; }
  // the number runs up to the new total, a new picture at most every 40 ms
  if (now - S.at > 40 || now < S.at) { S.at = now; const d = a.tally - S.shown; S.shown = d < 0 || (typeof SET !== 'undefined' && SET.motion) ? a.tally : Math.min(a.tally, S.shown + Math.max(1, Math.ceil(d * 0.35))); }
  const s = S.shown.toLocaleString('en-US'); if (s !== S.str || !S.pic) { S.pic = dmgMake(S.pic || document.createElement('canvas'), s, DMG_TOTAL, false); S.str = s; }
  const t = ctx.getTransform(), n = Math.max(1, Math.round(t.a)), x = VW - S.x, w = S.pic.width * n / t.a;
  ctx.save(); ctx.globalAlpha *= Math.min(1, a.tallyT / 350);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; const N = dmgPic('TOTAL DAMAGE', DMG_TOTAL, true); dmgPut(t, N, x - N.width * n / t.a / 2 + 1, S.y - 14, n); dmgPut(t, S.pic, x - w / 2 + 1, S.y, n); ctx.restore();
  const L = 40, k = Math.min(1, a.tallyT / DMGF.tally);
  ctx.fillStyle = 'rgba(40,20,30,0.6)'; ctx.fillRect(x - L, S.y + 9, L, 1.5); ctx.fillStyle = '#ffd83f'; ctx.fillRect(x - L * k, S.y + 9, L * k, 1.5);
  ctx.restore();
}

// BEST COMBO (2026-12-25, the user: "add highest damage in 1 combo before rest in rankings"): the highest TOTAL DAMAGE this hero
// reached before 3 seconds without a hit, kept as pr.comboBest for the ranking's Power group (rank.js 'combo', tools/serve.py). Looked at
// twice a second, which can't miss it: the total stays for 3 s after the last hit, and a friend's own total comes from the host.
// A run that touched the training dummy doesn't count (it can't fall, so it would never end).
function comboBestTick() {
  const g = window.GAME, w = g && g.world, a = w && w.player, pr = g && g.profile; if (!a || !pr || !(a.tallyN >= 2)) return;
  if (a.tallyT > 0) { if (!a.tallyDummy && a.tally > (pr.comboBest || 0)) { pr.comboBest = Math.round(a.tally); pr.comboCards = rkCardsNow(pr); g.comboNew = pr; } }
  else if (g.comboNew === pr) { g.comboNew = null; if (g.save) g.save(); }
}
setInterval(() => { try { comboBestTick(); } catch (e) {} }, 500);

;
// ==== js/hitfeel.js ====
// A HIT YOU FEEL (2026-12-26, the user picked all of it from _mockups/damage_feel/damage_mockup.html, "BUILD IT, all"):
//   1 the number pops in over the foe's head (dmgfont.js), 2 the foe jolts back, squashes and kicks up dust, 3 a crisp cut across it
//   (effects.js drawSlash), 4 the health it lost breaks off its bar and drops away (world.js drawNameplate), 5 the finishing blow sends it
//   flying, with a puff where it lands, 6 a soft low thump under the hit sound (sfx.js). Critical hits are yellow; a double critical is fire-coloured and says DAMAGE (combat.js DCRIT).
// The jolt is only drawn: the foe itself stays where the fight needs it, so combos reach as before. MOTION reduced: no jolt, no falling health.
const HITF = {
  jolt: 4, heavy: 2, back: 200,     // (px away from the blow; a boss or heavy foe; ms until it is back)
  squash: 0.16, squashMs: 150,
  dust: 4, dustGap: 140, busy: 160, // (puffs a hit; ms between them for one foe; none with this many sparks about)
  fly: 105, flyZ: 185, puff: 9,     // (a small foe's last flight: speed along the ground, speed up; puffs where it lands)
  hold: 130, fall: 430, bits: 4,    // (the health that breaks off: white for hold ms, then it falls for fall ms; at most this many pieces a bar)
  headTall: 62,                     // (a foe taller than this keeps its numbers on its body: over its head they could leave the screen)
};
const hitStill = () => typeof SET !== 'undefined' && !!SET.motion;
const hitSmall = a => a.kind === 'monster' && !a.boss && !a.miniBoss && !a.heavy && !a.ally && !a.pet;
// where a hit's number starts: over the head and the bar of a foe that isn't tall, else the middle of its body as before
function hitNumY(def) {
  const h = (def.h || 26) * (def.scale || 1);
  return def.kind === 'monster' && !def.ally && !def.pet && !def.dummy && h <= HITF.headTall ? def.y - (def.z || 0) - h - (def.boss ? 43 : 33) : def.y - h * 0.55 - (def.z || 0);
}
function hitJolt(def, dx, dy) { const n = Math.hypot(dx, dy) || 1; def.jolt = { t0: performance.now(), x: dx / n, y: dy / n }; }
// called once for every blow that lands (combat.js dealDamage), after the foe has reacted
function hitFeel(world, att, def, opts) {
  if (def.kind !== 'monster' || def.ally || def.pet || def.dummy || !critHero(att)) return;
  const dx = def.x - att.x || 1, dy = def.y - att.y, now = performance.now(); hitJolt(def, dx, dy);
  if (def.hp <= 0) { if (hitSmall(def) && def.state === 'air') { const n = Math.hypot(dx, dy) || 1; def.vx = dx / n * HITF.fly; def.vy = dy / n * HITF.fly * 0.7; def.vz = Math.max(def.vz, HITF.flyZ); def.flung = true; } return; }
  if (opts.echo || def.z > 2 || now - (def.dustAt || -1e9) < HITF.dustGap || world.particles.length > HITF.busy) return;
  def.dustAt = now; const side = dx > 0 ? 1 : -1;
  for (let i = 0; i < HITF.dust; i++) world.particles.push({ x: def.x + rand(-6, 6), y: def.y + rand(-1, 1), vx: side * rand(4, 26), vy: rand(-14, -4), t: 0, life: rand(260, 420), col: '#d8c8a8', size: rand(1.4, 2.4), puff: true });
}
// the puff where a flung foe lands (combat.js kill)
function hitLand(world, a) {
  if (!a.flung || world.particles.length > HITF.busy) return; a.flung = false;
  for (let i = 0; i < HITF.puff; i++) { const an = i / HITF.puff * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 4, y: a.y - 4 + Math.sin(an) * 2, vx: Math.cos(an) * 38, vy: Math.sin(an) * 18 - 8, t: 0, life: rand(320, 480), col: '#efe4cc', size: rand(1.8, 2.8), puff: true }); }
}
// drawing: the jolt and the squash, on top of the shudder (world.js drawActor)
function hitJoltDraw(a, now) {
  const J = a.jolt, e = now - J.t0; if (e >= HITF.back || hitStill()) { a.jolt = null; return; }
  const k = e < 40 ? e / 40 : 1 - (e - 40) / (HITF.back - 40), d = (hitSmall(a) ? HITF.jolt : HITF.heavy) * k * k; ctx.translate(J.x * d, J.y * d * 0.6);
  if (e < HITF.squashMs && hitSmall(a)) { const q = Math.sin(e / HITF.squashMs * Math.PI) * (1 - e / HITF.squashMs * 0.5) * HITF.squash; ctx.translate(a.x, a.y); ctx.scale(1 - q, 1 + q * 0.7); ctx.translate(-a.x, -a.y); }
}
// the health a blow took: a piece of the bar from `lo` to `hi` (0..1). Blows close together widen the piece that hasn't fallen yet
function hitBit(a, lo, hi, now) {
  const L = a.hpBits = a.hpBits || [], B = L[L.length - 1];
  if (B && now - B.t0 < HITF.hold) { B.lo = Math.min(B.lo, lo); return; }
  L.push({ lo, hi, t0: now }); if (L.length > HITF.bits) L.shift();
}
function hitBitsDraw(a, x, y, w, h, now) {
  const L = a.hpBits; if (!L || !L.length) return;
  const still = hitStill(), al = ctx.globalAlpha;
  for (const b of L) {
    const x0 = Math.round(w * b.lo), n = Math.round(w * b.hi) - x0, t = now - b.t0 - HITF.hold; if (n < 1) continue;
    if (t >= HITF.fall) continue;
    ctx.globalAlpha = al * (t > 0 ? 1 - t / HITF.fall : 1); ctx.fillStyle = t < 50 ? '#ffffff' : PIXBAR.trail;
    ctx.fillRect(x + x0, y + (t > 0 && !still ? Math.round(t * t * 0.00009) : 0), n, h);
  }
  ctx.globalAlpha = al; a.hpBits = L.filter(b => now - b.t0 < HITF.hold + HITF.fall);
}

;
//# sourceMappingURL=zch_16.js.map
