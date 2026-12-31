'use strict';
// (2026-11-28: its draw and box functions are tkcDraw / tkcBox: as tcDraw / tcBox they replaced titlecircle.js's own, and the
// title screen drew an empty talk box)
// THE MAGIC-CIRCUIT TALK BOX (2026-11-28; the user picked option 4 of _mockups/talk_font_options_2.jpg and said BUILD IT).
// The talk box (ui.js drawDialog) is drawn as navy glass with a faint hex grid, a gold rim and a cyan inner line, cyan circuit
// traces and small diamond nodes at its corners, like the Inventory and the title. The name sits on a slanted tab in Orbitron
// (9 px, upper case, spaced out); the portrait has cyan corner brackets; the words are Lato Regular 12 px in cream, with key
// words (places, items, a key, a card, a safe point) in cyan, and a glowing cyan chevron bobs when the line is done.
// Everything else is the original's: the same box place and size, the letters still type out one by one (ui.js dialogShown),
// the lines are laid out whole first so words never jump, the portrait only when the speaker is there, TEXT SIZE Large makes
// the words bigger, and a translation is drawn as before (a line in a script Lato lacks, such as Japanese, uses the game font).
// Optional markup: {c}word{/} in a line colours that word cyan too (the braces are not drawn).
// Fonts: assets/fonts/Lato-Regular.ttf and Orbitron.ttf (SIL Open Font License, the licences beside them). Until both have
// loaded, or if they fail, or if anything here throws, the original drawDialog draws the box.
const TCIRC = {
  px: 12, lineH: 15, lineHBig: 17, top: 280, topCrowd: 276, bottom: 333, minPx: 9, nameSize: 9, nameSpace: 1.1, S: RES,   // (S: the screen's own pixels per game pixel, NATIVE RESOLUTION 2026-11-28; it was a fixed 2)
  ok: false, failed: false, broken: false, loads: 0,
  cream: '#f6f1e4', key: '#7ddcff', cyan: '#6fdcff', gold: '#d9b25e', name: '#e8f6ff',
  // TEXT STYLED LIKE PIXEL ART (2026-11-30): the words' extra stroke (game px; 0 since the thinner edge), their hard edge and
  // its shadow
  bold: 0, edge: 'rgba(2,6,20,0.92)', edgeShadow: 'rgba(0,0,0,0.6)',
  lines: new Map(), widths: new Map(), names: new Map(), box: null, boxKey: '', keyRe: null, keyBuilt: false,
  mc: document.createElement('canvas').getContext('2d'),
};
// fonts (registered under their own names, so they never clash with a font the page already has)
try {
  const faces = [new FontFace('ZCH Lato', 'url(assets/fonts/Lato-Regular.ttf)', { weight: '400' })];   // (2026-12-30: the names are in the game's own letters now, so Orbitron is not loaded; Lato stands behind the Vietnamese font)
  Promise.all(faces.map(f => f.load())).then(list => {
    list.forEach(f => document.fonts.add(f));
    TCIRC.lines.clear(); TCIRC.widths.clear(); TCIRC.names.clear(); TCIRC.ok = true;
  }).catch(() => { TCIRC.failed = true; });
} catch (e) { TCIRC.failed = true; }
// the fonts in the credits, after the other OFL fonts
try {
  if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Lato/.test(r.name))) {
    const at = Math.max(0, CREDITS.findIndex(r => /^Dela Gothic/.test(r.name)) + 1) || 3;
    CREDITS.splice(at, 0, { name: 'Lato (behind the font for Vietnamese)', sub: 'tyPoland Lukasz Dziedzic · SIL Open Font License 1.1' });
  }
} catch (e) {}
// letters from scripts Lato has no shapes for (Armenian to Mongolian, the CJK blocks, kana, Hangul, full-width forms): such a
// line is drawn in the game's own font. Symbols (stars, hearts, arrows) stay in Lato's line, the browser finds their shapes.
const tcForeign = s => /[԰-᳿⺀-꓏ꥠ-퟿豈-﫿︰-﹏＀-￯]/.test(s);
const tcGameFont = () => (typeof FONT === 'string' ? FONT : 'Tahoma, Verdana, sans-serif');
// the words' font and size for one line (fallback: the game font a little smaller, as Fredoka runs bigger than Lato)
function tcLineFont(str, px) {
  if (FONT_PIXEL) return { css: `400 ${px * 11 / 12}px ${tcGameFont()}`, k: 'g' };   // (2026-12-30: the game's own letters, like every other word)
  return tcForeign(str) ? { css: `400 ${px * 11 / 12}px ${tcGameFont()}`, k: 'g' } : { css: `400 ${px}px "ZCH Lato", ${tcGameFont()}`, k: 'l' };
}
function tcFontAt(css, S) { return css.replace(/([\d.]+)px/, (_, n) => `${+n * S}px`); }
function tcMeasure(str, px) {
  const F = tcLineFont(str, px), key = F.k + px + '|' + tcGameFont().length + '|' + str, M = TCIRC.widths;
  let w = M.get(key); if (w !== undefined) return w;
  if (M.size > 4000) M.clear();
  TCIRC.mc.font = tcFontAt(F.css, TCIRC.S); w = TCIRC.mc.measureText(str).width / TCIRC.S; M.set(key, w); return w;
}
// KEY WORDS: zone and town names, the village's shops, item names, and a key, a card or a safe point
function tcKeyRe() {
  if (TCIRC.keyBuilt) return TCIRC.keyRe;
  TCIRC.keyBuilt = true;
  const set = new Set(['Hearthvale', 'safe point', 'safe points', 'Safe point', 'Safe points', 'key', 'keys', 'Key', 'Keys', 'card', 'cards', 'Card', 'Cards']);
  const add = n => { if (typeof n === 'string' && n.trim().length >= 4) set.add(n.trim()); };
  try { if (typeof ZONES !== 'undefined') ZONES.forEach(Z => add(Z.name)); } catch (e) {}
  try { if (typeof OUTPOST_TOWNS !== 'undefined') OUTPOST_TOWNS.forEach(T => add(T.name)); } catch (e) {}
  try { if (typeof VILLAGE !== 'undefined' && VILLAGE.shops) VILLAGE.shops.forEach(s => add(s.place)); } catch (e) {}
  try { if (typeof ITEMS !== 'undefined') for (const k in ITEMS) add(ITEMS[k] && ITEMS[k].name); } catch (e) {}
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const list = [...set].sort((a, b) => b.length - a.length).map(esc);
  try { TCIRC.keyRe = new RegExp(`(^|[^A-Za-z0-9'À-ɏ])(${list.join('|')})(?![A-Za-z0-9À-ɏ])`, 'g'); } catch (e) { TCIRC.keyRe = null; }
  return TCIRC.keyRe;
}
// a talk line made ready to draw: the translated words without markup, which letters are key words, and the wrapped rows
// (each row a slice of the words, so its colours are known); kept on the menu until the line or the layout changes
function tcLayout(m, pic, px0) {
  const src = typeof tr === 'function' ? tr(String(m.line || '')) : String(m.line || '');
  const key = `${src}|${pic}|${px0}|${tcGameFont().length}|${TCIRC.ok}`;
  if (m._tcL && m._tcL.key === key) return m._tcL;
  // (a line so long its rows would not fit is set a little smaller, half a pixel at a time, never under TCIRC.minPx)
  let px = px0, rows, step, top;
  for (;;) {
    rows = tcWrap(src, pic, px); top = rows.length > 4 ? TCIRC.topCrowd : TCIRC.top;
    step = px > TCIRC.px ? TCIRC.lineHBig : TCIRC.lineH;
    if (rows.length > 1) step = Math.min(step, (TCIRC.bottom - top) / (rows.length - 1));
    if (step >= px * 1.08 || px <= TCIRC.minPx) break;
    px -= 0.5;
  }
  return (m._tcL = { key, rows, px, step, top });
}
function tcWrap(src, pic, px) {
  // {c}word{/} markup out, its letters marked
  let plain = '', mark = [];
  const parts = src.split(/(\{c\}|\{\/\})/); let on = false;
  for (const p of parts) { if (p === '{c}') { on = true; continue; } if (p === '{/}') { on = false; continue; } for (let i = 0; i < p.length; i++) mark.push(on ? 1 : 0); plain += p; }
  const re = tcKeyRe();
  if (re) { re.lastIndex = 0; let r; while ((r = re.exec(plain))) { const a = r.index + r[1].length; for (let i = a; i < a + r[2].length; i++) mark[i] = 1; if (re.lastIndex === r.index) re.lastIndex++; } }
  // wrap as core.js wrap does (Japanese breaks between characters, a run of Latin held together), measured in the line's font
  const cjk = typeof trNoSpaces === 'function' && trNoSpaces(), sep = cjk ? '' : ' ', maxW = 500 - pic;
  const words = cjk ? (plain.match(/[A-Za-z0-9{}%+.'\-]+|[\s\S]/g) || []) : plain.split(' ');
  const rows = []; let line = '', start = 0, pos = 0;
  for (const w of words) {
    const t = line ? line + sep + w : w;
    if (line && tcMeasure(t, px) > maxW) { rows.push({ s: line, a: start }); line = w; start = pos; } else { if (!line) start = pos; line = t; }
    pos += w.length + sep.length;
  }
  if (line) rows.push({ s: line, a: start });
  rows.forEach(R => { R.mark = mark.slice(R.a, R.a + R.s.length); });
  return rows;
}
// one row drawn once into its own canvas (with where each letter ends, for the typing), then reused every frame
function tcRow(R, px) {
  const F = tcLineFont(R.s, px), key = `${F.k}${px}|${tcGameFont().length}|${R.mark.join('')}|${R.s}`, M = TCIRC.lines;
  let P = M.get(key); if (P) return P;
  if (M.size > 120) { let n = 40; for (const k of M.keys()) { M.delete(k); if (--n <= 0) break; } }
  const S = TCIRC.S, g0 = TCIRC.mc; g0.font = tcFontAt(F.css, S);
  const cum = [0]; for (let i = 1; i <= R.s.length; i++) cum.push(g0.measureText(R.s.slice(0, i)).width / S);
  const w = cum[cum.length - 1], pad = 3, h = Math.ceil(px * 1.8), c = document.createElement('canvas');
  c.width = Math.ceil((w + pad * 2) * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d', { willReadFrequently: true }); g.font = tcFontAt(F.css, S); g.textBaseline = 'middle'; g.lineJoin = 'round';
  const runs = []; for (let i = 0; i < R.s.length;) { const k = R.mark[i] || 0; let j = i; while (j < R.s.length && (R.mark[j] || 0) === k) j++; runs.push([i, j, k]); i = j; }
  const y = h * S / 2;
  // TEXT STYLED LIKE PIXEL ART (2026-11-30): the letters (key words cyan) in flat colours, then core.js textHardEdge's hard
  // navy edge (one screen pixel thick since the thinner-edge change) with a shadow one game pixel down (it was a soft shadow
  // and a glow). TCIRC.bold > 0 would thicken the letters (0 now: normal weight).
  const bold = TCIRC.bold > 0; if (bold) g.lineWidth = TCIRC.bold * S;
  for (const [a, b, k] of runs) {
    g.fillStyle = g.strokeStyle = k ? TCIRC.key : TCIRC.cream;
    if (bold) g.strokeText(R.s.slice(a, b), (pad + cum[a]) * S, y);
    g.fillText(R.s.slice(a, b), (pad + cum[a]) * S, y);
  }
  textHardEdge(g, c.width, c.height, S, TCIRC.edge, TCIRC.edgeShadow);
  P = { c, cum, pad, h, w }; M.set(key, P); return P;
}
// the name on its tab: Orbitron, upper case, letters spaced out (the game font for a name Orbitron cannot spell)
function tcName(name) {
  const M = TCIRC.names, key = name + '|' + tcGameFont().length; let P = M.get(key); if (P) return P;
  if (M.size > 60) M.clear();
  const up = name.toUpperCase(), S = TCIRC.S, sz = TCIRC.nameSize;
  const orb = !FONT_PIXEL && /^[\x20-\x5D\x5F-\x7E -ÿŒœŠšŸŽž–—‘’“”•…]*$/.test(up);
  const css = orb ? `600 ${sz * S}px "ZCH Orbitron", ${tcGameFont()}` : `700 ${(sz + 1) * S}px ${tcGameFont()}`, sp = orb ? TCIRC.nameSpace : 0.3;
  const g0 = TCIRC.mc; g0.font = css;
  const chars = [...up], adv = chars.map(ch => g0.measureText(ch).width / S);
  const w = adv.reduce((a, b) => a + b, 0) + sp * Math.max(0, chars.length - 1), pad = 3, h = 16, c = document.createElement('canvas');
  c.width = Math.ceil((w + pad * 2) * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d', { willReadFrequently: true }); g.font = css; g.textBaseline = 'middle';
  let x = pad;
  // (TEXT STYLED LIKE PIXEL ART: flat letters with the hard navy edge and shadow, no glow)
  g.fillStyle = TCIRC.name;
  chars.forEach((ch, i) => { g.fillText(ch, x * S, h * S / 2); x += adv[i] + sp; });
  textHardEdge(g, c.width, c.height, S, TCIRC.edge, TCIRC.edgeShadow);
  P = { c, w, pad, h }; M.set(key, P); return P;
}
// the box itself (glass, hex grid, rims, traces, nodes), drawn once into a canvas
function tkcBox(w, h) {
  const key = w + 'x' + h; if (TCIRC.box && TCIRC.boxKey === key) return TCIRC.box;
  const S = TCIRC.S, M = 10, c = document.createElement('canvas'); c.width = (w + M * 2) * S; c.height = (h + M * 2) * S;
  const g = c.getContext('2d'); g.scale(S, S); g.translate(M, M);
  const cut = 5, shape = (o) => { g.beginPath(); g.moveTo(cut + o, o); g.lineTo(w - cut - o, o); g.lineTo(w - o, cut + o); g.lineTo(w - o, h - cut - o); g.lineTo(w - cut - o, h - o); g.lineTo(cut + o, h - o); g.lineTo(o, h - cut - o); g.lineTo(o, cut + o); g.closePath(); };
  // shadow and glass
  g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8 * S; g.shadowOffsetY = 2 * S;
  const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, 'rgba(22,34,78,0.96)'); G.addColorStop(0.55, 'rgba(13,21,54,0.96)'); G.addColorStop(1, 'rgba(8,13,36,0.97)');
  g.fillStyle = G; shape(0); g.fill(); g.restore();
  // the faint hex grid, brighter toward the top right
  g.save(); shape(2); g.clip();
  const r = 6.5, dx = r * 1.5, dy = r * Math.sqrt(3);
  for (let i = -1; i * dx < w + r; i++) for (let j = -1; j * dy < h + r; j++) {
    const cx = i * dx, cy = j * dy + (i & 1 ? dy / 2 : 0), a = 0.035 + 0.05 * Math.max(0, Math.min(1, (cx / w) * 0.7 + (1 - cy / h) * 0.3));
    g.strokeStyle = `rgba(110,170,255,${a.toFixed(3)})`; g.lineWidth = 0.5; g.beginPath();
    for (let k = 0; k < 6; k++) { const t = Math.PI / 3 * k, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.stroke();
  }
  // a glassy sheen along the top
  const sh = g.createLinearGradient(0, 0, 0, h * 0.45); sh.addColorStop(0, 'rgba(160,210,255,0.10)'); sh.addColorStop(1, 'rgba(160,210,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, w, h * 0.45);
  g.restore();
  // gold rim and the cyan inner line
  g.strokeStyle = TCIRC.gold; g.lineWidth = 1.3; shape(0.65); g.stroke();
  g.strokeStyle = 'rgba(255,230,170,0.25)'; g.lineWidth = 0.5; shape(1.6); g.stroke();
  g.strokeStyle = 'rgba(110,220,255,0.55)'; g.lineWidth = 0.7; shape(3.4); g.stroke();
  // circuit traces with little nodes at their ends
  g.save(); g.strokeStyle = 'rgba(110,220,255,0.6)'; g.fillStyle = 'rgba(140,230,255,0.9)'; g.lineWidth = 0.7;
  g.shadowColor = 'rgba(80,200,255,0.6)'; g.shadowBlur = 2 * S;
  const trace = (pts, endDot) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); const [x0, y0] = pts[0]; g.beginPath(); g.arc(x0, y0, 1.1, 0, Math.PI * 2); g.fill(); if (endDot) { const [x1, y1] = pts[pts.length - 1]; g.fillRect(x1 - 1, y1 - 1, 2, 2); } };
  trace([[w - 190, 7.5], [w - 70, 7.5], [w - 63, 12.5], [w - 18, 12.5]], true);
  trace([[w - 7.5, 22], [w - 7.5, h - 34], [w - 13, h - 28]], true);
  trace([[118, h - 5.2], [250, h - 5.2], [256, h - 9.5], [292, h - 9.5]], true);
  trace([[7.5, h - 26], [7.5, 30]], false);
  g.restore();
  // diamond nodes on the four corners
  const node = (x, y) => {
    g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
    g.fillStyle = '#0c1430'; g.strokeStyle = TCIRC.gold; g.lineWidth = 0.9; g.fillRect(-2.6, -2.6, 5.2, 5.2); g.strokeRect(-2.6, -2.6, 5.2, 5.2);
    g.shadowColor = 'rgba(90,220,255,0.9)'; g.shadowBlur = 3 * S; g.fillStyle = '#9ff0ff'; g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  node(2.5, 2.5); node(w - 2.5, 2.5); node(2.5, h - 2.5); node(w - 2.5, h - 2.5);
  TCIRC.box = { c, M }; TCIRC.boxKey = key; return TCIRC.box;
}
// the slanted name tab
function tcTab(x, y, w, h) {
  const k = 5;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - k, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  const G = ctx.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, '#1d2d66'); G.addColorStop(1, '#0d1638');
  ctx.fillStyle = G; ctx.fill();
  ctx.strokeStyle = TCIRC.gold; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + k + 2, y + 2.2); ctx.lineTo(x + w - 3, y + 2.2); ctx.strokeStyle = 'rgba(110,220,255,0.45)'; ctx.lineWidth = 0.5; ctx.stroke();
  // a small cyan square before the name
  ctx.shadowColor = 'rgba(90,220,255,0.9)'; ctx.shadowBlur = 3 * (typeof RES === 'number' ? RES : 2);
  ctx.fillStyle = '#8fecff'; ctx.fillRect(x + 8, y + h / 2 - 1.25, 2.5, 2.5);
  ctx.restore();
}
// the portrait: the speaker as in ui.js drawDialogPortrait (facing you, idling), in a navy window with cyan corner brackets
function tcPortrait(a, x, y, s, now) {
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#1b2b62'); g.addColorStop(1, '#0a1130');
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  const rg = ctx.createRadialGradient(x + s / 2, y + s * 0.55, 2, x + s / 2, y + s * 0.55, s * 0.6); rg.addColorStop(0, 'rgba(140,210,255,0.26)'); rg.addColorStop(1, 'rgba(140,210,255,0)');
  ctx.fillStyle = rg; ctx.fillRect(x, y, s, s);
  ctx.beginPath(); ctx.rect(x + 1, y + 1, s - 2, s - 2); ctx.clip();
  try {
    const f = Object.assign(Object.create(Object.getPrototypeOf(a)), a, { dir: 2, anim: 'idle' }), seq = animSeq(f, 'idle'), e = seqFrame(seq, now, true, 1);
    const k = 2.2; ctx.translate(Math.round(x + s / 2), Math.round(y + s - 6)); ctx.scale(k, k); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    drawBankFrame(D.npcs[a.npc], e, 0, 0);
  } catch (err) {}
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(110,210,255,0.4)'; ctx.lineWidth = 0.6; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  ctx.strokeStyle = '#7fe4ff'; ctx.lineWidth = 1.3; ctx.shadowColor = 'rgba(80,210,255,0.8)'; ctx.shadowBlur = 3 * (typeof RES === 'number' ? RES : 2);
  const L = 9, o = -1.5, br = (cx, cy, sx, sy) => { ctx.beginPath(); ctx.moveTo(cx, cy + sy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * L, cy); ctx.stroke(); };
  br(x + o, y + o, 1, 1); br(x + s - o, y + o, -1, 1); br(x + o, y + s - o, 1, -1); br(x + s - o, y + s - o, -1, -1);
  ctx.restore();
}
// the "next" chevron, glowing, bobbing as the old arrow did
function tcChevron(x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(110,220,255,0.35)'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 15, y); ctx.stroke();
  ctx.shadowColor = 'rgba(80,210,255,0.95)'; ctx.shadowBlur = 5 * (typeof RES === 'number' ? RES : 2);
  ctx.strokeStyle = '#9ff0ff'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4.5, y - 2.2); ctx.lineTo(x, y + 2.3); ctx.lineTo(x + 4.5, y - 2.2); ctx.stroke();
  ctx.restore();
}
// the whole box, laid out exactly as ui.js drawDialog: box 48,250 544x96, name tab at 62, portrait 72 px at 62,264, the words
// from 70 (+ the portrait) and y 280 in rows, wrapped to 500 (- the portrait), the arrow at 572,332
function tkcDraw(game, m, now) {
  const px = typeof setTextPx === 'function' ? setTextPx(TCIRC.px) : TCIRC.px;
  const B = tkcBox(544, 96); ctx.drawImage(B.c, 48 - B.M, 250 - B.M, 544 + B.M * 2, 96 + B.M * 2);
  const nm = typeof tr === 'function' ? tr(String(m.name == null ? '' : m.name)) : String(m.name == null ? '' : m.name);
  const N = tcName(nm), tw = Math.max(90, N.w + 30);
  tcTab(62, 237, tw, 14);
  ctx.drawImage(N.c, 75 - N.pad, 244.5 - N.h / 2, N.c.width / TCIRC.S, N.c.height / TCIRC.S);
  const pic = m.who && !m.who.away ? 72 : 0;
  if (pic) tcPortrait(m.who, 62, 264, pic, now);
  const L = tcLayout(m, pic, px), rows = L.rows;
  let left = dialogShown(m);
  rows.forEach((R, i) => {
    if (left <= 0) return;
    const P = tcRow(R, L.px), n = Math.min(R.s.length, left), cw = P.pad + P.cum[n];
    const x = 70 + pic - P.pad, y = L.top + i * L.step - P.h / 2;
    if (cw > 0) ctx.drawImage(P.c, 0, 0, Math.min(P.c.width, Math.ceil(cw * TCIRC.S)), P.c.height, resSnap(x), resSnap(y), Math.min(P.c.width / TCIRC.S, Math.ceil(cw * TCIRC.S) / TCIRC.S), P.c.height / TCIRC.S);   // (NATIVE RESOLUTION: on whole screen pixels, 1:1)
    left -= R.s.length + 1;
  });
  if (dialogShown(m) >= (m.line || '').length) tcChevron(572, 332 + Math.sin(now / 150) * 1.5);
}
if (typeof drawDialog === 'function') {
  const base = drawDialog;
  drawDialog = function (game, m, now, ...rest) {
    if (!TCIRC.ok || TCIRC.failed || TCIRC.broken || !m || TCIRC.off) return base.call(this, game, m, now, ...rest);
    try { return tkcDraw(game, m, now); } catch (e) {
      TCIRC.broken = true; try { console.warn('talkcircuit: drawn the old way from now on', e); } catch (er) {}
      return base.call(this, game, m, now, ...rest);
    }
  };
}
