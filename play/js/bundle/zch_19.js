(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_19.js'] = 1;
// ==== js/dmgfont.js ====
// FIRE NUMBERS (2026-12-25): damage in pixel numbers with the fire of the original Zenonia's CRASH! sprite, and on your
// critical hits the word DAMAGE (that sprite redrawn: _mockups/damage_sprites/make_damage.py). The user picked "1 Fire" from
// the mock-up; the original's burst was tried behind the word and taken out again the same day at the user's wish. MISS is the original's own "miss!" sprite.
//   world.js drawWorld calls dmgDraw(f, u) for each float; true = drawn here, false = drawn as text as before.
//   combat.js dealDamage calls dmgWord after a double critical hit (combat.js DCRIT). The word is a float ("~DAMAGE"), so co-op friends see it too (net.js).
// Every art pixel is a whole number of screen pixels. A number is put together once and kept (DMGF.keep).
const DMGF = {
  keep: 140, maxW: 92, maxBig: 100,   // (never wider than this many world pixels)
  // (2026-12-27, the user: "slow down the numbers showing its a little to fast": life 1500, fallMs 80, dipMs 110, the step up about 47, the fade 250, rows 4 before; in a fast combo the rows decide how long a number stays)
  // (2026-12-28, the user: "remove damage we will use it for something else, max 3 numbers show dropping down overlapping old one": say false = the word
  // DAMAGE is off, its picture and code stay; rows 3 (was 5); a new number drops in front of the old ones, which peek out over it by row / rowMid px, 12 / 14 before)
  say: false,
  life: 2000, fade: 350, step: 70, rows: 3, row: 6, rowMid: 7, word: 53, said: 30, near: 22,   // (how long a number stays, ms; at most this many over one foe; px each takes; with DAMAGE; DAMAGE over its number; one spot)
  // (2026-12-26, the user: "shouldnt critical be yellow and double damage by a critical hit be the damage": a critical is yellow and, since "i want 3 colors" the same day, only a double critical says DAMAGE,
  // one word a second at most, so a hero who lands many keeps the fight in view)
  room: 1000,
  packed: 20,   // (a crowd: over 20 numbers up, the small ticks are left out)
  // (DAMAGE and its number sit `over` px over the foe's head; the fight holds for `hold` ms, not online, and a small foe is pushed `push` times as far)
  hold: 60, push: 2.2, over: 42,
  // (THE DROP, below: falls this far, this fast, sinks this deep for this long; a critical that many times as much, DAMAGE `slam` times)
  fall: 15, fallMs: 130, dip: 2.4, dipMs: 170, heavy: 1.4, slam: 2,
  tally: 2000,   // (TOTAL DAMAGE: starts again this long after your last hit; 3000 until 2026-12-28, the user: "lets go with 2 second is when chain ends")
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
// YELLOW (2026-12-27, the user: "yellow slightly bigger then silver"): the same digits one art pixel wider and two taller, so the pixels stay as crisp
// and as big as the silver ones. Two rows are doubled where the strokes run straight.
const DMG_MID = {}; for (const [k, src] of Object.entries(DMG_GLYPH)) {
  const twice = { 0: [4, 4], 3: [5, 2], 4: [3, 3], 6: [5, 2], 8: [2, 6], 9: [2, 7], '!': [2, 2] }[k] || [5, 5];
  DMG_MID[k] = src.split('|').flatMap((w, y) => { const v = w.length === 7 ? w.slice(0, 4) + w.slice(3) : w; return [v, ...twice.filter(q => q === y).map(() => v)]; }).join('|');
}
const dmgMid = f => f.num && f.col === '#ffd23f' && !(f.size < 9);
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
function dmgPic(s, paint, thin, mid) {
  const key = s + paint.bands[0] + paint.edge + (thin ? 't' : mid ? 'm' : ''), had = DMG_KEPT.get(key); if (had) return had;
  let c = null; if (DMG_KEPT.size >= DMGF.keep) { const k = DMG_KEPT.keys().next().value; c = DMG_KEPT.get(k); DMG_KEPT.delete(k); }
  c = dmgMake(c || document.createElement('canvas'), s, paint, thin, mid); DMG_KEPT.set(key, c); return c;
}
function dmgMake(c, s, paint, thin, mid) {
  const F = thin ? DMG_THIN : mid ? (mid === true ? DMG_MID : mid) : DMG_GLYPH, G = [...s].map(c => (F[c] || F['0']).split('|')), h = G[0].length, W = G.reduce((n, g) => n + g[0].length + 1, 3), H = h + 4, m = new Uint8Array(W * H);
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
// PLAIN NUMBERS (2026-12-27, the user: "make number same size as the abyss tower number font size", "its those popping font that make it look big",
// "the number pop with a white effect its to fast to even know the number", "should only show up above and only above enemies heads"): every
// number is one plain size, stands still over the foe with a slow rise, no pop, no white flash, and stays DMGF.life ms. A new one takes the
// place over the head and the older ones step up (dmgStack), at most DMGF.rows at a time. (Since the same evening it drops in: dmgFall.)
// THE DROP (2026-12-27, the user: "the damage numbers dont feel like im doing damage", then "BUILD IT: A Drop" from
// _mockups/damage_feel2/damage_numbers.html): a new number falls onto its place, sinks a little and is still after 0.3 s. Same size, no
// flash. It runs on the real clock, so it lands while the fight holds still for the blow. Not for the small ticks (burn, poison), nor with MOTION reduced.
function dmgFall(f, own) {
  if (!DMG_FLOAT(f) || f.thin || (typeof SET !== 'undefined' && SET.motion)) return 0;
  const now = performance.now(), e = now - (own.born = own.born || now), k = own.said || own.str === '~DAMAGE' ? DMGF.slam : /!$/.test(own.str) ? DMGF.heavy : 1;
  if (e < DMGF.fallMs) return -DMGF.fall * k * (1 - (e / DMGF.fallMs) ** 2);
  return e < DMGF.fallMs + DMGF.dipMs ? DMGF.dip * k * Math.sin((e - DMGF.fallMs) / DMGF.dipMs * Math.PI) : 0;
}
const DMG_FLOAT = f => f.num || f.str === '~DAMAGE';
const floatLife = (f, words = 800) => DMG_FLOAT(f) ? DMGF.life : words;
const dmgTall = f => f.said ? DMGF.word : dmgMid(f) ? DMGF.rowMid : DMGF.row;
function dmgStack(world, f) {
  const L = world.floats.filter(o => o !== f && o.num && Math.abs(o.x0 - f.x0) < DMGF.near && Math.abs(o.y0 - f.y0) < 60 && !o.gone).reverse().sort((a, b) => a.t - b.t);   // (the newest first; reverse: hits of the same moment too)
  let top = f.y - dmgTall(f);
  L.forEach((o, i) => { const y = Math.min(o.y - (o.lift || 0), top); o.lift = o.y - y; top = y - dmgTall(o); if (i >= (typeof zsRows === 'function' ? zsRows(f) : DMGF.rows) - 1) o.gone = true; });   // (gone at once: never more than that many up)
}
function dmgDraw(f, t, busy = 0) {   // (busy: how many numbers are up, world.js)
  const s = f.str; if (typeof s !== 'string') return false;
  const word = s === '~DAMAGE', miss = s === 'MISS' && DMG_ART.miss && !(typeof I18N !== 'undefined' && I18N.lang && I18N.lang !== 'en'), lost = !f.num && /^-\d+$/.test(s);
  if (!f.num && !word && !miss && !lost) { const say = dmgSay(f); return say ? dmgSayDraw(f, say, t) : false; }   // (PARRY!, +10 G: the fight words, below)
  if (!word && !miss && !lost && !/^\d+!?$/.test(s)) return false;
  if ((f.num || word) && typeof zsCovers === 'function' && zsCovers(f)) return true;
  const onZ = typeof zsOnZ === 'function' && zsOnZ(f); if (onZ && (word || (f.num && f.lift > 4))) return true;   // (under a filling Z only the newest hit shows, zspark.js)
  if (f.gone || (word && !DMGF.say)) return true;
  if (f.mine || (busy > DMGF.packed && f.size < 9 && f.num)) return true;
  let n = Math.max(1, Math.round(t.a)); const own = word && f.pair ? f.pair : f; if (!word || !f.pair) { const q = performance.now(); own.up = (own.up || 0) + ((own.lift || 0) - (own.up || 0)) * (1 - Math.exp(-(q - (own.upAt || q - 16)) / DMGF.step)); own.upAt = q; }   // (by the clock: the same at 30 and 60 frames)
 
  const x = own.x0, life = floatLife(f), y = own.y - (own.up || 0) - Math.max(0, own.t - 260) * 0.006 - (word ? DMGF.said : 0);
  const im = word ? DMG_ART.word : miss ? DMG_ART.miss : dmgPic(lost ? s.slice(1) : s, lost ? DMG_RED : dmgPaint(f.col), f.thin === undefined ? (f.thin = f.size < 9) : f.thin, dmgMid(f)); if (!im) return true;
  const big = word || f.said; if (big) n++;   // (2026-12-27, the user: "make damage pop out a bit more then the rest": DAMAGE and its number are one size bigger)
  while (n > 1 && im.width * n > (big ? DMGF.maxBig : DMGF.maxW) * t.a) n--;
  // (a tall foe near the top of the screen: its newest number stays under the clock, older ones above that are not drawn)
  let Y = y; if (word || f.num) { const roof = (66 * ctx.canvas.height / VH - t.f + im.height * n / 2) / t.d + (f.said ? DMGF.said : 0); if (Y < roof) { if (own.lift > 4) return true; Y = roof; } }
  const fall = onZ ? 0 : dmgFall(f, own); if ((f.num || word) && typeof zsTaken === 'function' && zsTaken(x, Y + fall, im.width * n / t.a, im.height * n / t.d)) return true;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, (life - f.t) / DMGF.fade));
  dmgPut(t, im, x, Y + fall, n); ctx.restore(); return true;
}
// DAMAGE over the number just made (the last float), on a hero's double critical hits, one word a second at most
function dmgWord(world, att, def, dmg) {
  if (!DMGF.say) return false;
  const h = critHero(att), F = world.floats, f = F[F.length - 1]; if (!h || def === h || !f || f.str !== dmg + '!' || (typeof SET !== 'undefined' && !SET.nums)) return false;
  const now = performance.now(); if (now - (world.dmgSaid || -1e9) < DMGF.room) return false;
  world.dmgSaid = now; f.said = true;
  f.y = Math.min(f.y, def.y - (def.z || 0) - (def.h || 26) * (def.scale || 1) - DMGF.over);   // (over its name and health bar)
  if (!(window.GAME && GAME.net)) world.hitStop = Math.max(world.hitStop || 0, DMGF.hold / HIT_STOP);   // (HIT_STOP: a freeze lasts that share of its number, combat.js)
  F.splice(F.length - 1, 0, { x: f.x, y: f.y, x0: f.x, y0: f.y, str: '~DAMAGE', col: '#ff6100', size: 1, t: 0, num: false, vx: 0, pair: f });   // (before the number, so the number is on top)
  dmgStack(world, f);
  return true;
}
// ONLY OVER ENEMIES (2026-12-27, the user): no number over your own hero, your helpers or a friend (hits taken, heals, shields, gains: the
// bars show them), and no skill or combo names. 1: not at all, 2: only for the friend you duel online (they need to see it), 0: show it.
const DMG_NAMES = /^(COMBO LINK|LAYERED ×|PAIR ·|ECHO:|RESONANCE$|SOUL BURST$|MISSING PIECES$)/;
function dmgHush(w, x, y, str) {
  if (typeof str !== 'string') return 0; if (DMG_NAMES.test(str)) return 1;
  const p = w && w.player, G = window.GAME; if (!p || !w.actors || !/^[+\-−]?\s?\d/.test(str) || /Farm/.test(str) || (w.p2 && !(G && G.arena && G.arena.cpu))) return 0;
  for (const a of w.actors) if (a.x === x && Math.abs(a.y - y) < 110 && (a === p || (a.team === p.team && !a.duelLive))) return a === p && p.duelLive && G && G.net ? 2 : 1;
  return p.duelLive && G && G.net && Math.abs(p.x - x) <= 12 && y < p.y && p.y - y < 80 ? 1 : 0;   // (a friend's screen gets the spot in whole pixels)
}
// a friend's game gets DAMAGE as a float by name (net.js): it goes straight in, not to the reaction icons (elemreact.js); its number comes right after it
{ const ft = floatText; floatText = (world, x, y, str, ...r) => {
  if (str === '~DAMAGE') { if (typeof SET === 'undefined' || SET.nums) world.floats.push({ x, y, x0: x, y0: y, str, col: '#ff6100', size: 1, t: 0, num: false, vx: 0 }); return; }
  const hush = dmgHush(world, x, y, str); if (hush === 1) return;
  const n = world.floats.length; ft(world, x, y, str, ...r); if (world.floats.length === n) return;
  const f = world.floats[world.floats.length - 1]; if (hush) f.mine = true; if (!f.num) return;
  const W = world.floats[world.floats.length - 2]; if (W && W.str === '~DAMAGE' && !W.pair && W.t < 60 && Math.abs(W.x0 - x) <= 5 && Math.abs(W.y0 - y) <= 1) { W.pair = f; f.said = true; }
  dmgStack(world, f);
}; }

// TOTAL DAMAGE (2026-12-25, the user: "counter on the side adds up all the damage you did in a spam of 3 seconds, after 3 seconds
// counter resets"): every hit you or your helpers land adds up at the right side, above the HITS; it starts again DMGF.tally ms
// after the last hit. Burn and poison you left add to it without keeping it going. Kept on the hero (tally, tallyN, tallyT), so
// in co-op the host counts for each friend and sends it with their own numbers (net.js NET_ME). DAMAGE NUMBERS off hides it.
const DMG_OWNER = new WeakMap();   // (a burn or poison -> the hero who left it; not kept on it, it is sent to friends as it is)
const dmgOwn = (st, att) => { const h = st && critHero(att); if (h) DMG_OWNER.set(st, h); return st; };
function dmgTally(att, def, n) {
  const h = critHero(att); if (!h || h === def || !(n > 0)) return;
  if (!(h.tallyT > 0)) { h.tally = 0; h.tallyN = 0; h.tallyDummy = false; } if (def.dummy) h.tallyDummy = true; h.tally += Math.round(n); h.tallyN++; h.tallyT = DMGF.tally; if (typeof wdHit === 'function') wdHit(h, def, n);   // (WORLD DAMAGE: worlddmg.js)
}
function dmgTallyTick(st, n) { let h = DMG_OWNER.get(st); const p = window.GAME && GAME.world && GAME.world.player; if (h && !h.netGid && p && h !== p && h.team === p.team && !h.coop2) h = p; if (h && h.tallyT > 0) h.tally += n; if (h && typeof wdHit === 'function') wdHit(h, null, n); }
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
const DMG_SIDE = { x: 14, y: 132, shown: 0, at: 0, str: '', pic: null, home: 132, max: 214, lowAt: 0, dx: 0, w: 84, btnAt: 0, seen: 0 };
// Its place is y 132. A quest list that reaches lower pushes it down to just under the list (stay.js stayTop), so nothing covers it;
// it goes back up once the list has been short for 0.4 s. With friends the lists start lower and leave its place free.
// On a phone, a pushed-down counter also steps left past the touch buttons, wherever they have been dragged to (looked at twice a second).
function dmgSideX(now) {
  const S = DMG_SIDE; if (S.y === S.home || typeof TOUCH === 'undefined' || !TOUCH.on) { S.dx = 0; S.btnAt = 0; return; }
  if (S.btnAt && now - S.btnAt < 500 && now >= S.btnAt && S.btnY === S.y) return; S.btnAt = now; S.btnY = S.y;
  const c = cv.getBoundingClientRect(), kx = VW / c.width, ky = VH / c.height, B = [];
  for (const b of document.querySelectorAll('#tc .b')) { const q = b.getBoundingClientRect(); if (q.width) B.push([(q.left - c.left) * kx, (q.top - c.top) * ky, (q.right - c.left) * kx, (q.bottom - c.top) * ky]); }
  const free = d => { const x1 = VW - S.x - d + 2, x0 = x1 - S.w - 2; return !B.some(q => q[0] < x1 && q[2] > x0 && q[1] < S.y + 12 + (S.rows ? 14 : 0) && q[3] > S.y - 20); };
  S.dx = 0; for (let d = 0; d <= 170; d += 3) if (free(d)) { S.dx = d; break; }
}
function dmgSideY(now) {
  const S = DMG_SIDE, g = window.GAME; let y = S.home;
  try { if (g && g.scene === 'world' && !tfoldOn() && !tfoldDy(g)) y = Math.min(S.max, Math.max(S.home, Math.ceil(stayTop(g) + 21))); } catch (e) { y = S.home; }
  if (y >= S.y) { S.y = y; S.lowAt = now; } else if (now - S.lowAt > 400 || now < S.lowAt) { S.y = y; S.lowAt = now; }
}
// (a goal arrow at the right edge steps to just under the counter while it shows: chapters.js drawGoalPointer)
const dmgSideClear = (x, y) => { const S = DMG_SIDE; return x > VW - S.x - S.dx - S.w - 10 && x < VW - S.x - S.dx + 24 && S.seen && performance.now() - S.seen < 120 && y > S.y - 27 && y < S.y + 22 + (S.rows || 0) * 12 ? S.y + 22 + (S.rows || 0) * 12 : y; };   // (rows: the Z SPARK counts under it)
function drawDmgTally(a, now) {
  const S = DMG_SIDE; if (!(a.tallyT > 0) || !(a.tallyN >= 2) || (typeof SET !== 'undefined' && !SET.nums)) { S.shown = 0; S.str = ''; return; }
  dmgSideY(now); dmgSideX(now); S.seen = performance.now();
  // the number runs up to the new total, a new picture at most every 40 ms
  if (now - S.at > 40 || now < S.at) { S.at = now; const d = a.tally - S.shown; S.shown = d < 0 || (typeof SET !== 'undefined' && SET.motion) ? a.tally : Math.min(a.tally, S.shown + Math.max(1, Math.ceil(d * 0.35))); }
  const s = S.shown.toLocaleString('en-US'); if (s !== S.str || !S.pic) { S.pic = dmgMake(S.pic || document.createElement('canvas'), s, DMG_TOTAL, false); S.str = s; }
  const t = ctx.getTransform(), n = Math.max(1, Math.round(t.a)), x = VW - S.x - S.dx, w = S.pic.width * n / t.a;
  ctx.save(); ctx.globalAlpha *= Math.min(1, a.tallyT / 350);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; const N = dmgPic('TOTAL DAMAGE', DMG_TOTAL, true); S.w = Math.max(N.width * n / t.a, w); dmgPut(t, N, x - N.width * n / t.a / 2 + 1, S.y - 14, n); dmgPut(t, S.pic, x - w / 2 + 1, S.y, n); if (typeof zsSide === 'function') S.w = Math.max(S.w, zsSide(a, t, x, S.y + 19, n, now)); ctx.restore();
  const L = 40, zl = typeof zsLeft === 'function' ? zsLeft(a) : null, k = Math.min(1, zl === null ? a.tallyT / DMGF.tally : zl);   // (while a Z SPARK chain runs: what is left of it)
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

// THE FIGHT WORDS (2026-12-30, the user: "make evey font thats like te payback into the same font as the numbers"): every short word and gain over
// a head (PAYBACK!, PARRY!, BROKEN!, SLOWED, +10 G) in the numbers' own pixels, in the colour it always had. A sentence ("Not enough MP") stays in the
// round font, which reads better in small letters; so does a word in a language with letters this font does not have.
Object.assign(DMG_THIN, { '¡': '##|##|..|##|##|##|##|##|##', "B": '#####.|######|##..##|##..##|#####.|##..##|##..##|######|#####.', "F": '######|######|##....|##....|#####.|#####.|##....|##....|##....', "H": '##..##|##..##|##..##|######|######|##..##|##..##|##..##|##..##', "J": '....##|....##|....##|....##|....##|....##|##..##|######|.####.', "Q": '.####.|######|##..##|##..##|##..##|##..##|##.###|######|.###.#', "V": '##..##|##..##|##..##|##..##|##..##|##..##|.####.|.####.|..##..', "X": '##..##|##..##|.####.|.####.|..##..|.####.|.####.|##..##|##..##', "'": '##|##|##|..|..|..|..|..|..', ".": '..|..|..|..|..|..|..|##|##', ":": '..|..|##|##|..|##|##|..|..', "·": '..|..|..|##|##|##|..|..|..', "-": '....|....|....|####|####|....|....|....|....', "?": '.####.|######|##..##|...##.|..##..|..##..|......|..##..|..##..', "/": '...##|...##|..##.|..##.|.###.|.##..|.##..|##...|##...', "♥": '.......|.##.##.|#######|#######|#######|.#####.|..###..|...#...|.......' });
const DSAY = { max: 24, wide: 130, gap: 14, paint: { '#ffffff': DMG_SILVER, '#fff': DMG_SILVER, '#aaa': DMG_SILVER } };   // (letters at most; world px at most; one above the other by at least this. As big as the numbers: smaller was hard to read on a phone)
function dmgSay(f) {
  if (f.sayOf === f.str) return f.say; f.sayOf = f.str; f.say = null; let s = f.str; if (s[0] === '~' || s === 'PAYBACK!') return null;
  if (typeof tr === 'function') s = tr(s);
  s = ptClean(s).replace(/\u2665\uFE0F?/g, '♥');
  if (s.length > DSAY.max || !(/^[+-]\s?\d/.test(s) || (/^[^\s]+!$/.test(s) && s.length > 2) || !/[a-wyz]/.test(s))) return null;
  s = s.toUpperCase().replace(/X(?=\d)/g, 'x'); if (!/[A-Z0-9♥]/.test(s)) return null;
  if (!ptCan(s)) return null;
  return f.say = s;
}
function dmgSayDraw(f, s, t) {
  const im = ptPic(s, DSAY.paint[f.col] || dmgPaint(f.col)); let n = Math.max(1, Math.round(t.a)); while (n > 1 && im.width * n > DSAY.wide * t.a) n--;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, (800 - f.t) / 200));
  dmgPut(t, im, f.x, f.y - f.t * 0.035, n); ctx.restore(); return true;
}

// THE BIG TITLES (2026-12-30, the user: "also all the font like twiligt groove"): the gold headings (zone names, menu titles, VICTORY, LEVEL UP!, a
// black hole's name) in the same letters. pixTitle gives a finished label shaped like pixText's (core.js), so drawPix draws it. It gives null, and the
// round font is used, for small letters (a player's name), Japanese and Vietnamese, and sizes under 7.
for (const [k, v] of Object.entries({ '(': '.##|###|##.|##.|##.|##.|##.|###|.##', ')': '##.|###|.##|.##|.##|.##|.##|###|##.', '&': '.###..|##.##.|##.##.|.###..|.###..|##.###|##..##|######|.###.#', '"': '##.##|##.##|##.##|.....|.....|.....|.....|.....|.....', ',': '...|...|...|...|...|...|.##|.##|##.', '¿': '..##..|..##..|......|..##..|..##..|.##...|##..##|######|.####.' })) if (!DMG_THIN[k]) DMG_THIN[k] = v;
// accented letters: the plain letter with three rows over it for the accent and two under it for the cedilla
const PT_MARK = { '\u0300': ['##..', '.##.'], '\u0301': ['..##', '.##.'], '\u0302': ['.##.', '#..#'], '\u0303': ['.#.#', '#.#.'], '\u0308': ['#..#', '#..#'], '\u0327': ['..##', '.##.'] };
const PT_TALL = {}, PT_SAY = new Map(), PT_PIC = new Map();
function ptGlyph(c) {   // the letter on 14 rows, or null when this font can't write it
  if (c in PT_TALL) return PT_TALL[c]; const [b, m, more] = [...c.normalize('NFD')], g = DMG_THIN[b], M = m && PT_MARK[m]; if (!g || more || (m && !M)) return (PT_TALL[c] = null);
  const R = g.split('|'), w = R[0].length, e = '.'.repeat(w), low = m === '\u0327', put = r => { const l = Math.max(0, (w - 4) >> 1); return w < 4 ? (r + e).slice(r.startsWith('..') ? 1 : 0).slice(0, w) : '.'.repeat(l) + r + '.'.repeat(w - 4 - l); };
  return (PT_TALL[c] = [...(M && !low ? [...M.map(put), e] : [e, e, e]), ...R, ...(low ? M.map(put) : [e, e])].join('|'));
}
const ptLang = () => !(typeof I18N !== 'undefined' && (I18N.lang === 'ja' || I18N.lang === 'vi'));
const ptPlain = s => [...s].every(c => c in DMG_THIN);
function ptCan(s) { return ptLang() && [...s].every(c => c in DMG_THIN || ptGlyph(c)); }
function ptPic(s, paint) { if (ptPlain(s)) return dmgPic(s, paint, true, false); for (const c of s) ptGlyph(c); return dmgPic(s, paint, false, PT_TALL); }   // (every letter of the word on the tall grid)
const ptClean = s => s.normalize('NFC').trim().replace(/×/g, 'x').replace(/[−—–]/g, '-').replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/…/g, '...').replace(/Œ/g, 'OE').replace(/ß/g, 'SS').replace(/\s+/g, ' ');
function ptSay(str) {
  const k = (typeof I18N !== 'undefined' ? I18N.lang + (I18N.dict ? 1 : 0) : '') + '|' + str, had = PT_SAY.get(k); if (had !== undefined) return had; if (PT_SAY.size > 600) PT_SAY.clear();
  let s = ptClean(typeof tr === 'function' ? tr(str) : str); if (!s || /\p{Ll}/u.test(s.replace(/x(?=\s?\d)/g, '')) || !ptCan(s)) s = null; PT_SAY.set(k, s); return s;
}
// how big: whole screen pixels per art pixel, the capitals as tall as the round font's were, never much wider than its words
function ptFit(str, size) {
  if (!lettersPixel()) return null;   // (LETTERS: Bubbly in the settings: big titles in the round font too)
  str = String(str); const s = size >= 7 ? ptSay(str) : null; if (!s) return null;
  const px = typeof setTextPx === 'function' ? setTextPx(fontPx(size)) : fontPx(size), W = [...s].reduce((n, c) => n + DMG_THIN[ptPlain(c) ? c : c.normalize('NFD')[0]].indexOf('|') + 1, -1), room = textW(str, size) * 1.15 * TEXT_RES;
  let n = Math.max(1, Math.round(px * 0.72 * TEXT_RES / 9)); while (n > 1 && W * n > room) n--; return { s, n, w: W * n / TEXT_RES };
}
const ptHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function ptPaint(cols, edge) {
  const [a, b, c] = cols.map(x => cssRgba(x).slice(0, 3)), mid = (p, q) => p.map((v, i) => (v + q[i]) / 2); return { bands: [a, mid(a, b), b, b, mid(b, c), c].map(ptHex), edge };
}
function pixTitle(str, size, cols, edge) {
  const F = ptFit(str, size); if (!F) return null; const key = F.s + '|' + F.n + '|' + (cols.k || cols.join('/')) + edge, had = PT_PIC.get(key); if (had) return had;
  if (PT_PIC.size > 160) PT_PIC.clear();
  const im = ptPic(F.s, ptPaint(cols, edge)), c = document.createElement('canvas'), n = F.n; c.width = im.width * n; c.height = im.height * n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, c.width, c.height);
  const P = { c, w: F.w, pad: 2 * n / TEXT_RES, h: c.height / TEXT_RES, n, im }; PT_PIC.set(key, P); return P;
}
// a heading in any one colour (the plain look beside a chosen gold one)
function headText(str, x, y, col, size, align = 'center') { const P = pixTitle(str, size, shadeOf(col), '#1c1008'); if (P) drawPix(P, x, y, align); else text(str, x, y, col, size, align); }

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
};
const hitStill = () => typeof SET !== 'undefined' && !!SET.motion;
const hitSmall = a => a.kind === 'monster' && !a.boss && !a.miniBoss && !a.heavy && !a.ally && !a.pet;
// where a hit's number starts: always over the head and the bar (2026-12-27; a tall foe's too: dmgfont.js keeps it on the screen)
function hitNumY(def) {
  const h = (def.h || 26) * (def.scale || 1);
  return def.y - (def.z || 0) - h - (def.boss ? 43 : 33);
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
//# sourceMappingURL=zch_19.js.map
