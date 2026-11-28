'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_21.js'] = 1;
// ==== js/talkcircuit.js ====
'use strict';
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
  px: 12, lineH: 15, lineHBig: 17, top: 280, topCrowd: 276, bottom: 333, minPx: 9, nameSize: 9, nameSpace: 1.1, S: 2,
  ok: false, failed: false, broken: false, loads: 0,
  cream: '#f6f1e4', key: '#7ddcff', cyan: '#6fdcff', gold: '#d9b25e', name: '#e8f6ff',
  lines: new Map(), widths: new Map(), names: new Map(), box: null, boxKey: '', keyRe: null, keyBuilt: false,
  mc: document.createElement('canvas').getContext('2d'),
};
// fonts (registered under their own names, so they never clash with a font the page already has)
try {
  const faces = [new FontFace('ZCH Lato', 'url(assets/fonts/Lato-Regular.ttf)', { weight: '400' }), new FontFace('ZCH Orbitron', 'url(assets/fonts/Orbitron.ttf)', { weight: '400 900' })];
  Promise.all(faces.map(f => f.load())).then(list => {
    list.forEach(f => document.fonts.add(f));
    TCIRC.lines.clear(); TCIRC.widths.clear(); TCIRC.names.clear(); TCIRC.ok = true;
  }).catch(() => { TCIRC.failed = true; });
} catch (e) { TCIRC.failed = true; }
// the fonts in the credits, after the other OFL fonts
try {
  if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Lato/.test(r.name))) {
    const at = Math.max(0, CREDITS.findIndex(r => /^Dela Gothic/.test(r.name)) + 1) || 3;
    CREDITS.splice(at, 0, { name: 'Lato (the talk box words)', sub: 'tyPoland Lukasz Dziedzic · SIL Open Font License 1.1' }, { name: 'Orbitron (the talk box names)', sub: 'The Orbitron Project Authors · SIL Open Font License 1.1' });
  }
} catch (e) {}
// letters from scripts Lato has no shapes for (Armenian to Mongolian, the CJK blocks, kana, Hangul, full-width forms): such a
// line is drawn in the game's own font. Symbols (stars, hearts, arrows) stay in Lato's line, the browser finds their shapes.
const tcForeign = s => /[԰-᳿⺀-꓏ꥠ-퟿豈-﫿︰-﹏＀-￯]/.test(s);
const tcGameFont = () => (typeof FONT === 'string' ? FONT : 'Tahoma, Verdana, sans-serif');
// the words' font and size for one line (fallback: the game font a little smaller, as Fredoka runs bigger than Lato)
function tcLineFont(str, px) {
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
  c.width = Math.ceil((w + pad * 2) * S); c.height = h * S;
  const g = c.getContext('2d'); g.font = tcFontAt(F.css, S); g.textBaseline = 'middle';
  const runs = []; for (let i = 0; i < R.s.length;) { const k = R.mark[i] || 0; let j = i; while (j < R.s.length && (R.mark[j] || 0) === k) j++; runs.push([i, j, k]); i = j; }
  const y = h * S / 2;
  // a soft dark shadow under the letters, then the letters (key words with a faint cyan glow)
  g.fillStyle = 'rgba(2,6,20,0.85)';
  for (const [a, b] of runs) g.fillText(R.s.slice(a, b), (pad + cum[a]) * S + 0.6 * S, y + 0.8 * S);
  for (const [a, b, k] of runs) {
    g.save();
    if (k) { g.shadowColor = 'rgba(80,200,255,0.55)'; g.shadowBlur = 3 * S; }
    g.fillStyle = k ? TCIRC.key : TCIRC.cream; g.fillText(R.s.slice(a, b), (pad + cum[a]) * S, y);
    g.restore();
  }
  P = { c, cum, pad, h, w }; M.set(key, P); return P;
}
// the name on its tab: Orbitron, upper case, letters spaced out (the game font for a name Orbitron cannot spell)
function tcName(name) {
  const M = TCIRC.names, key = name + '|' + tcGameFont().length; let P = M.get(key); if (P) return P;
  if (M.size > 60) M.clear();
  const up = name.toUpperCase(), S = TCIRC.S, sz = TCIRC.nameSize;
  const orb = /^[\x20-\x5D\x5F-\x7E -ÿŒœŠšŸŽž–—‘’“”•…]*$/.test(up);
  const css = orb ? `600 ${sz * S}px "ZCH Orbitron", ${tcGameFont()}` : `700 ${(sz + 1) * S}px ${tcGameFont()}`, sp = orb ? TCIRC.nameSpace : 0.3;
  const g0 = TCIRC.mc; g0.font = css;
  const chars = [...up], adv = chars.map(ch => g0.measureText(ch).width / S);
  const w = adv.reduce((a, b) => a + b, 0) + sp * Math.max(0, chars.length - 1), pad = 3, h = 16, c = document.createElement('canvas');
  c.width = Math.ceil((w + pad * 2) * S); c.height = h * S;
  const g = c.getContext('2d'); g.font = css; g.textBaseline = 'middle';
  let x = pad;
  g.shadowColor = 'rgba(90,210,255,0.6)'; g.shadowBlur = 2.5 * S; g.fillStyle = TCIRC.name;
  chars.forEach((ch, i) => { g.fillText(ch, x * S, h * S / 2); x += adv[i] + sp; });
  P = { c, w, pad, h }; M.set(key, P); return P;
}
// the box itself (glass, hex grid, rims, traces, nodes), drawn once into a canvas
function tcBox(w, h) {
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
function tcDraw(game, m, now) {
  const px = typeof setTextPx === 'function' ? setTextPx(TCIRC.px) : TCIRC.px;
  const B = tcBox(544, 96); ctx.drawImage(B.c, 48 - B.M, 250 - B.M, 544 + B.M * 2, 96 + B.M * 2);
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
    if (cw > 0) ctx.drawImage(P.c, 0, 0, Math.min(P.c.width, Math.ceil(cw * TCIRC.S)), P.c.height, Math.round(x * 2) / 2, Math.round(y * 2) / 2, Math.min(P.c.width / TCIRC.S, Math.ceil(cw * TCIRC.S) / TCIRC.S), P.h);
    left -= R.s.length + 1;
  });
  if (dialogShown(m) >= (m.line || '').length) tcChevron(572, 332 + Math.sin(now / 150) * 1.5);
}
if (typeof drawDialog === 'function') {
  const base = drawDialog;
  drawDialog = function (game, m, now, ...rest) {
    if (!TCIRC.ok || TCIRC.failed || TCIRC.broken || !m || TCIRC.off) return base.call(this, game, m, now, ...rest);
    try { return tcDraw(game, m, now); } catch (e) {
      TCIRC.broken = true; try { console.warn('talkcircuit: drawn the old way from now on', e); } catch (er) {}
      return base.call(this, game, m, now, ...rest);
    }
  };
}

;
// ==== js/funnel.js ====
'use strict';
// FIRST STEPS (2026-11-28; the user: "if 1000 people play i want atleast 20 to be players", BUILD IT). So the user can see
// where new heroes stop, each hero tells the public game server once when it first reaches each step (ZFUN_STEPS):
// started, entered the world, won a first fight, got a first card, played 10 minutes, came back another day, came back after
// 7 days. One tiny POST /stats/step?s=<step>&b=<build>&h=<hero id> per step (tools/serve.py counts them; /stats/funnel shows
// the table). The hero id is random, made fresh when the hero is created (pr.funnel.id): not the device id, the name, the
// save or anything about the player. Sent steps are remembered in pr.funnel.sent, so each goes once.
//   Only from the website's game and the app talking to an https game server (like js/playcount.js), so play on the PC's own
//   server never counts; never from an automated browser (tools/smoke_test.js); never for heroes made before this file (they
//   have no pr.funnel and send nothing); and not when SETTINGS > ONLINE > SHARE PLAY STATS is Off (on by default).
const ZFUN = { tick: 3000, tries: 3, wait: 120000, idRe: /^[A-Za-z0-9]{16,40}$/, run: 0, busy: false, until: 0, fails: {} };
// the step keys match tools/serve.py FUNNEL_STEPS; each test is asked of the hero in play (F: its pr.funnel)
const ZFUN_STEPS = [
  { k: 'start', ok: () => true },
  { k: 'world', ok: g => g.scene === 'world' },
  { k: 'fight', ok: (g, pr) => !!(pr.stats && pr.stats.kills > 0) },
  { k: 'card',  ok: (g, pr, F) => zfunNewCard(pr, F) },
  { k: 'min10', ok: (g, pr) => (pr.playMs || 0) >= 600000 },
  // (a later session: the day this page was opened, not a clock that ticked past midnight while playing)
  { k: 'day2',  ok: (g, pr, F) => typeof F.d0 === 'number' && ZFUN.run > F.d0 },
  { k: 'day7',  ok: (g, pr, F) => typeof F.d0 === 'number' && ZFUN.run - F.d0 >= 7 },
];
const zfunDay = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
ZFUN.run = zfunDay();
const zfunId = () => { const r = new Uint32Array(4); crypto.getRandomValues(r); return Array.from(r, n => n.toString(36).padStart(7, '0')).join('').slice(0, 24); };
// a card the hero did not start with, in the bag or in storage (fusing makes one too)
function zfunNewCard(pr, F) {
  const had = new Set(F.c0 || []), all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])];
  return all.some(c => c && c.uid != null && !had.has(c.uid));
}
// a new hero gets its funnel record at creation: the random id, the day it was made and its starting cards. LIST2 item 6: at real
// hero creation (firstday.js fdNewHero, called by ui.js customDone), no longer in newProfile, so throwaway profiles (CPU and P2
// opponents, the title's stand-in) get no id
function zfunStart(pr) {
  try { if (pr && !pr.funnel) pr.funnel = { id: zfunId(), d0: zfunDay(), c0: (pr.cards || []).map(c => c && c.uid).filter(u => u != null), sent: {} }; } catch (e) {}
  return pr;
}
if (typeof fdNewHero === 'function') { const base = fdNewHero; fdNewHero = pr => { const r = base(pr); zfunStart(pr); return r; }; }
// SETTINGS > ONLINE: SHARE PLAY STATS (on unless turned off; pressing it toggles and says in one line what it shares)
if (typeof SET.funnel !== 'boolean') SET.funnel = true;
SET_ROWS.push({ id: 'funnel', name: 'SHARE PLAY STATS', steps: null, label: () => (SET.funnel ? 'On  (anonymous)' : 'Off'), act: () => {
  SET.funnel = !SET.funnel; SET.funnelNote = 1; setSave();
  if (window.GAME) GAME.toast(SET.funnel ? 'Thank you! Only how far new heroes get is counted: no name, no save, nothing about you' : 'Play stats off: nothing is sent', '#9fd8ff');
} });
{ const G = SET_GROUPS.find(g => g.name === 'ONLINE'); if (G) { const i = G.ids.indexOf('server'); G.ids.splice(i < 0 ? G.ids.length : i + 1, 0, 'funnel'); } }
const zfunOn = () => !!(SET.funnel && !navigator.webdriver && window.ZCH_STATIC && typeof srvBase === 'function' && /^https:/i.test(srvBase()));
function zfunTick() {
  const g = window.GAME; if (ZFUN.busy || Date.now() < ZFUN.until || !g || !g.profile || g.scene === 'title' || !zfunOn()) return;
  const pr = g.profile, F = pr.funnel;
  if (!F || typeof F !== 'object' || !ZFUN.idRe.test(F.id || '')) return;
  // (only a hero that is saved on this device: not a co-op guest's stand-in made for one visit)
  const S = g.saved && g.saved.funnel; if (!S || S.id !== F.id) return;
  if (!F.sent || typeof F.sent !== 'object') F.sent = {};
  const st = ZFUN_STEPS.find(s => !F.sent[s.k] && (ZFUN.fails[s.k] || 0) < ZFUN.tries && (() => { try { return s.ok(g, pr, F); } catch (e) { return false; } })());
  if (!st) return;
  const b = String(window.ZCH_BUILD || 'dev').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 32) || 'dev';
  ZFUN.busy = true;
  fetch(srvUrl(`stats/step?s=${st.k}&b=${encodeURIComponent(b)}&h=${F.id}`), { method: 'POST', keepalive: true })
    .then(r => {
      if (!r.ok) throw new Error(r.status);
      // (marked on the hero in play and on the saved one; the next save keeps it, and the server ignores a repeat anyway)
      F.sent[st.k] = 1; if (S !== F) { S.sent = S.sent && typeof S.sent === 'object' ? S.sent : {}; S.sent[st.k] = 1; }
    })
    .catch(() => { ZFUN.fails[st.k] = (ZFUN.fails[st.k] || 0) + 1; ZFUN.until = Date.now() + ZFUN.wait; })
    .then(() => { ZFUN.busy = false; });
}
setInterval(() => { try { zfunTick(); } catch (e) { ZFUN.busy = false; } }, ZFUN.tick);
// Batch 5 item 9: A ONE-TIME NOTE ABOUT PLAY STATS. The setting stays on by default, but a brand-new hero (one with a
// pr.funnel record) is told once, calmly, what is counted: after Grandpa's errand (firstday.js) is done, at a quiet moment
// (in the world, no menu, banner or tip up, no monster near, for a few seconds). [OK] keeps it on, [TURN OFF] turns it off.
// Remembered in the settings (SET.funnelNote), not the save, so it is never shown again on this device. Only shown where the
// stats could really be sent (zfunOn: the website's game or the app); window.zfunNoteShow() opens it anywhere for a look.
// Keys: left / right, A / D or Tab move · Enter / Space pick · Esc = OK · a click or tap on a button. A gamepad works through
// its menu keys (A = Enter, B = Escape, the d-pad = arrows).
const ZFUN_NOTE = { quietMs: 4000, near: 220, guard: 450, quiet: 0, last: 0, box: { x: 130, y: 104, w: 380, h: 140 } };
function zfunNoteBtn(i) { const B = ZFUN_NOTE.box; return { x: VW / 2 - 108 + i * 116, y: B.y + B.h - 34, w: 100, h: 20, label: i ? 'TURN OFF' : 'OK' }; }
function zfunNoteQuiet(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || game.menu || game.banner || game.tip || game.net || !p || p.dead || p.driving) return false;
  return !w.actors.some(a => a.kind === 'monster' && !a.dead && Math.abs(a.x - p.x) < ZFUN_NOTE.near && Math.abs(a.y - p.y) < ZFUN_NOTE.near);
}
function zfunNoteDue(game) {
  const pr = game.profile;
  if (SET.funnelNote || !SET.funnel || navigator.webdriver || !pr || !pr.funnel || !zfunOn()) return false;
  return !pr.firstDay || pr.firstDay.step === 'done';
}
function zfunNoteShow(game = window.GAME) {
  if (!game) return;
  SET.funnelNote = 1; setSave();
  game.openMenu({ type: 'zfunnote', t: 0, sel: 0 });
}
window.zfunNoteShow = zfunNoteShow;
if (typeof dailyTick === 'function') { const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r);
  try {
    const now = performance.now(), dt = Math.min(100, now - (ZFUN_NOTE.last || now)); ZFUN_NOTE.last = now;
    if (!SET.funnelNote && zfunNoteDue(game) && zfunNoteQuiet(game)) { ZFUN_NOTE.quiet += dt; if (ZFUN_NOTE.quiet >= ZFUN_NOTE.quietMs) zfunNoteShow(game); }
    else ZFUN_NOTE.quiet = 0;
  } catch (e) {}
  return out;
}; }
function zfunNotePick(game, i) {
  game.closeMenu();
  if (i === 1) { SET.funnel = false; setSave(); game.toast('Play stats off: nothing is sent. (SETTINGS > ONLINE to change it)', '#9fd8ff'); }
}
function updateZfunNote(game, m, dt) {
  m.t += dt; if (m.t < ZFUN_NOTE.guard) return;
  const k = navInput(), A = zfunNoteBtn(0), B = zfunNoteBtn(1);
  const over = b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
  if (over(A)) m.sel = 0; else if (over(B)) m.sel = 1;
  if (clicked(A.x, A.y, A.w, A.h)) { mouse.click = false; return zfunNotePick(game, 0); }
  if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; return zfunNotePick(game, 1); }
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel;
  else if (k.ok || hit('Space')) zfunNotePick(game, m.sel);
  else if (k.back) zfunNotePick(game, 0);
}
function drawZfunNote(game, m, now) {
  const B = ZFUN_NOTE.box, k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('A SMALL NOTE', VW / 2, B.y + 24, 12, now);
  text('This game counts, with no name or anything about you,', VW / 2, B.y + 46, '#fff4d8', 8);
  text('how far new heroes get, to make the start friendlier.', VW / 2, B.y + 59, '#fff4d8', 8);
  text('You can change it any time: SETTINGS > ONLINE > SHARE PLAY STATS', VW / 2, B.y + 78, '#e8dcc0', 7);
  for (let i = 0; i < 2; i++) popupButton({ ...zfunNoteBtn(i), primary: m.sel === i, col: i ? '#c8d0de' : '#ffe08a' }, now);
  text('Enter / click: choose  ·  Esc: OK', VW / 2, B.y + B.h + 10, '#e8e2cf', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.zfunnote = (g, m2, d) => updateZfunNote(g, m2, d);
MAIN_MENU_DRAW.zfunnote = (g, m2, t) => drawZfunNote(g, m2, t);

;
// ==== js/calmstart.js ====
'use strict';
// ONE THING AT A TIME (2026-11-28, the user: "Yes, fix then publish"). On a new hero's first fight the STATUS WINDOW tip, the
// big place banner (VERDANT FIELDS, with its Chapter I line, journey.js game.banner) and the rest landed on screen at once.
// Now a new tip waits while a place or chapter banner is showing, and for a short breath after it fades; a tip already on
// screen is left alone, and nothing is lost: tips stay in their queue (tips.js tipQ) and come a moment later.
const TIPHOLD = { after: 1500 };
{
  const base = drawTip;
  drawTip = (game, now, dt) => {
    const B = game && game.banner;
    if (B) TIPHOLD.until = performance.now() + TIPHOLD.after;
    // (no tip is up yet, and a banner is up or has just faded: hold the next tip back)
    if (game && !game.tip && (B || performance.now() < (TIPHOLD.until || 0))) return;
    return base(game, now, dt);
  };
}

;
// ==== js/touchwords.js ====
'use strict';
// TOUCH WORDS (LIST2 items 13 and 12, 2026-11-28, the user: "build it"). On a phone the tips, the UNLOCKED card, the title's
// rotating tips and the TRY AGAIN / welcome-back cards said "Hold L", "Press V", "Press Z (or the pill on the left)", "X opens
// the log", "Shift dashes", "Press 5-8": keys a phone does not have. While touch is on (touch.js TOUCH.on) those phrases are
// said with the phone's own buttons (touch.js: ATTACK, DASH, BLOCK, LAYER, FUSE, TALK, POTION, BAG, MAP, MEALS, MORE and its
// PARTNER, PETS, LOG, TITLES, WORKSHOP, SETS, TOWER, SEASON, BOOK and HUB, and ☰ for the pause menu). Keys named inside a menu
// ("Tab ▸ STATS ▸ Auto spend (V)") stay: those menus' hint lines are tappable keys on a phone.
// Item 12: Large text on a phone is about 1.3x (settings.js), so the busiest boxes are kept inside: a line too wide for its card
// shrinks a little (never under ~9 px) and is then cut with an ellipsis; the UNLOCKED card's line wraps onto two; the tip's lines
// and the FIRST STEPS rows get a little more room; the trackers' lines are cut short past TWORDS.trackW.
// Nothing here is saved. A mouse and keyboard see everything exactly as before.
const TWORDS = { memo: new Map(), minK: 0.86, unlockW: 284, goalW: 304, titleW: VW - 24, trackW: 300, tipRow: 10, fgRow: 11, fgW: 176, fg0: null,
  rules: [
    [/Press Z \(or the pill on the left\)/g, 'Tap MORE ▸ WORKSHOP'],
    [/\bDash \(Shift\)/g, 'DASH'],
    [/\(Shift or K\)/g, '(the DASH button)'],
    [/\bShift dashes you\b/g, 'DASH gets you'],
    [/\bShift dashes\b/g, 'DASH gets you'],
    [/\bShift\b/g, 'DASH'],
    [/Press 5, 6, 7 or 8 to use a potion from your item belt/g, 'Tap POTION, or a socket of your item belt, to drink a potion'],
    [/\bkeys 5-8 drink one\b/g, 'POTION or the item belt drinks one'],
    [/\bPress 5-8\b/g, 'Tap the item belt'],
    [/\bpress 5-8\b/g, 'tap the item belt'],
    [/\b(keys )?5-8\b/g, 'the item belt'],
    [/\bHold L to block\b/g, 'Hold BLOCK to guard'],
    [/\bHold L\b/g, 'Hold BLOCK'],
    [/\bhold L\b/g, 'hold BLOCK'],
    [/\bthe L button\b/g, 'the BLOCK button'],
    [/\bPress V\b/g, 'Tap LAYER'],
    [/\bpress V\b/g, 'tap LAYER'],
    [/\bV releases it\b/g, 'LAYER releases it'],
    [/\(Q\/E\/R\/C\)/g, '(the spell buttons and FUSE)'],
    [/\bQ ?\/ ?E ?\/ ?R\b/g, 'the spell buttons'],
    [/\bwith C in battle\b/g, 'with FUSE in battle'],
    [/\bPress Enter\b/g, 'Tap TALK'],
    [/\bpress Enter\b/g, 'tap TALK'],
    [/\bEnter beside\b/g, 'TALK beside'],
    [/\bPress M\b/g, 'Tap MAP'],
    [/\(press B\)/g, '(MEALS)'],
    [/\bPress B\b/g, 'Tap MEALS'],
    [/\bpress B\b/g, 'tap MEALS'],
    [/\(N ▸ FOOD\)/g, '(MORE ▸ PETS ▸ FOOD)'],
    [/\bPress N\b/g, 'Tap MORE ▸ PETS'],
    [/\bPress P\b/g, 'Tap MORE ▸ SEASON'],
    [/\bP opens\b/g, 'MORE ▸ SEASON opens'],
    [/\bPress X\b/g, 'Tap MORE ▸ LOG'],
    [/\bX opens\b/g, 'MORE ▸ LOG opens'],
    [/\bPress Z\b/g, 'Tap MORE ▸ WORKSHOP'],
    [/\bPress O\b/g, 'Tap MORE ▸ SETS'],
    [/\bPress U\b/g, 'Tap MORE ▸ TOWER'],
    [/\bPress Y\b/g, 'Tap MORE ▸ TITLES'],
    [/\bY opens your titles\b/g, 'MORE ▸ TITLES opens your titles'],
    [/\(H\)/g, '(MORE ▸ HUB)'],
    [/Monster Book \(-\)/g, 'Monster Book (MORE ▸ BOOK)'],
    [/Press 0 to turn the music and sound on or off\./g, '☰ ▸ SETTINGS ▸ SOUND sets the music and sound.'],
    [/\bEsc ▸/g, '☰ ▸'],
    [/\bEsc now shows\b/g, '☰ now shows'],
    [/\bOpen Tab\b/g, 'Open BAG'],
    [/\bTab ▸ BAG ▸/g, 'BAG ▸'],
    [/\bTab ▸/g, 'BAG ▸'],
    [/\(Tab\)/g, '(BAG)'],
    [/\bHold its key\b/g, 'Hold its button'],
    [/\bHold the skill key\b/g, 'Hold the spell button'],
    [/\bPress attack\b/g, 'Tap ATTACK'],
    [/\bpress attack\b/g, 'tap ATTACK'],
    [/\bclick or tap\b/g, 'tap'],
    [/\bClick\b/g, 'Tap'],
    [/\bclick\b/g, 'tap'],
  ] };
const twOn = () => typeof TOUCH !== 'undefined' && TOUCH.on;
const twLarge = () => twOn() && typeof SET !== 'undefined' && SET.textSize === 'large';
// a string in touch wording (kept, as the same few lines are drawn every frame)
function twTouch(str) {
  if (typeof str !== 'string' || !str) return str;
  const M = TWORDS.memo; let out = M.get(str); if (out !== undefined) return out;
  out = str; for (const [re, to] of TWORDS.rules) out = out.replace(re, to);
  if (M.size > 600) M.clear();
  M.set(str, out); return out;
}
// a string cut with an ellipsis until it is no wider than maxW (k: the scale it will be drawn at)
function twTrim(str, size, bold, maxW, k = 1) {
  let s = String(str); while (s.length > 4 && textW(s, size, bold) * k > maxW) s = s.slice(0, -2) + '…';
  return s;
}
// text() through t1, kept within maxW: drawn a little smaller first (TWORDS.minK at most), then cut
function twFit(t1, self, str, x, y, col, size = 10, align = 'center', bold = true, maxW = VW) {
  const s0 = String(str), w = textW(s0, size, bold);
  if (w <= maxW) return t1.call(self, s0, x, y, col, size, align, bold);
  const k = Math.max(TWORDS.minK, maxW / w), s = twTrim(s0, size, bold, maxW, k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  try { return t1.call(self, s, 0, 0, col, size, align, bold); } finally { ctx.restore(); }
}
// runs draw() with text() swapped for fn(t1, ...its arguments), and always puts it back
function twWithText(fn, draw) {
  const t1 = text;
  text = function (...a) { return fn(t1, this, ...a); };
  try { return draw(); } finally { text = t1; }
}
// ---------------------------------------------------------------- the tip window (tips.js drawTip)
// its message is reworded for the time it draws (TIPS itself is put back at once); on Large text its lines sit 10 px apart (9:
// the letters touched) and the tip's title is kept inside the window
if (typeof drawTip === 'function') {
  const base = drawTip;
  drawTip = (game, now, dt) => {
    if (!twOn() || !game || typeof TIPS === 'undefined') return base(game, now, dt);
    const id = game.tip ? game.tip.id : (game.tipQ || [])[0], T0 = id && TIPS[id];
    if (!T0) return base(game, now, dt);
    TIPS[id] = [T0[0], twTouch(T0[1])];
    const large = twLarge(), titleW = 178 * 886 / 1082 - 35;
    let n = 0, y0 = 0;
    try {
      return twWithText((t1, self, str, x, y, col, size, align, bold) => {
        if (large && size === 6.5 && bold === false) { if (!n) y0 = y; y = y0 + n * TWORDS.tipRow; n++; }
        if (size === 9 && align === 'left') return twFit(t1, self, str, x, y, col, size, align, bold, titleW);
        return t1.call(self, str, x, y, col, size, align, bold);
      }, () => base(game, now, dt));
    } finally { TIPS[id] = T0; }
  };
}
// ---------------------------------------------------------------- the UNLOCKED card (unlocks.js drawUnlockCard)
// its how-to line in touch wording, on one line or wrapped onto two inside the card (it was one line, which Large text pushed
// past the card's edges)
if (typeof drawUnlockCard === 'function') {
  const base = drawUnlockCard;
  drawUnlockCard = (game, now, ...r) => {
    const C = game && game.unlockCard, U = C && typeof UNLOCK_BY !== 'undefined' && UNLOCK_BY[C.id];
    if (!twOn() || !U || !U.how) return base(game, now, ...r);
    const how = U.how;
    return twWithText((t1, self, str, x, y, col, size = 10, align = 'center', bold = true) => {
      if (str !== how) return t1.call(self, str, x, y, col, size, align, bold);
      const s = twTouch(how), W = TWORDS.unlockW;
      if (textW(s, size, bold) <= W) return t1.call(self, s, x, y, col, size, align, bold);
      let L = wrap(s, W - 8, size);
      if (L.length > 2) L = wrap(s, (W - 8) / TWORDS.minK, size);
      if (L.length > 2) L = [L[0], L.slice(1).join(' ')];
      twFit(t1, self, L[0], x, y - 5.5, col, size, align, bold, W);
      if (L[1]) twFit(t1, self, L[1], x, y + 5.5, col, size, align, bold, W);
    }, () => base(game, now, ...r));
  };
}
// ---------------------------------------------------------------- the story cards (unlocks.js drawGoalCard)
// TRY AGAIN's tips and the welcome-back lines (sessionrecap.js), the FIRST STEPS welcome (firstgoals.js): touch wording, and each
// line kept inside the 320 px card
if (typeof drawGoalCard === 'function') {
  const base = drawGoalCard;
  drawGoalCard = (game, now, ...r) => {
    if (!twOn() || !game || !game.goalCard) return base(game, now, ...r);
    return twWithText((t1, self, str, x, y, col, size, align, bold) => twFit(t1, self, twTouch(str), x, y, col, size, align, bold, TWORDS.goalW), () => base(game, now, ...r));
  };
}
// ---------------------------------------------------------------- the title (sessionrecap.js: its rotating tips and THIS SESSION)
if (typeof drawTitle === 'function') {
  const base = drawTitle;
  drawTitle = (game, m, now, ...r) => {
    if (!twOn()) return base(game, m, now, ...r);
    const y0 = typeof RECAP !== 'undefined' ? RECAP.y - 2 : VH, y1 = y0 + 30;
    return twWithText((t1, self, str, x, y, col, size, align, bold) => {
      const s = typeof str === 'string' ? str : String(str);
      if (s.startsWith('Tip: ') || (y >= y0 && y <= y1)) return twFit(t1, self, twTouch(s), x, y, col, size, align, bold, TWORDS.titleW);
      return t1.call(self, str, x, y, col, size, align, bold);
    }, () => base(game, m, now, ...r));
  };
}
// ---------------------------------------------------------------- the spell bar's LAYER line (hud.js drawSpellBar)
// while transcended it said "press V" and "Q / E / R / C or click": on a phone, tap LAYER and tap the cards on the bar
if (typeof drawSpellBar === 'function') {
  const base = drawSpellBar;
  drawSpellBar = function (...a) {
    if (!twOn()) return base.apply(this, a);
    return twWithText((t1, self, str, ...r) => {
      let s = str;
      if (typeof s === 'string') {
        if (s.startsWith('Pick cards to layer:')) s = 'Pick cards to layer: tap them on the bar';
        else if (/^LAYER ×\d+ ready — press /.test(s)) s = s.replace(/— press .*$/, '— tap LAYER');
      }
      return t1.call(self, s, ...r);
    }, () => base.apply(this, a));
  };
}
// ---------------------------------------------------------------- the trackers (chapters.js, quests.js, daily.js)
// on Large text a very long goal line is cut short (an ellipsis) so it never runs under the phone's ☰ button. The side list's
// lines are cut while it gathers them (drawQuestTracker sizes its band to what it gathered), the story tracker's as it draws.
if (typeof drawStoryTracker === 'function' && typeof drawQuestTrackerLines === 'function') {
  const trim = (t1, self, str, x, y, col, size = 10, align = 'center', bold = true) =>
    t1.call(self, typeof str === 'string' && align === 'right' ? twTrim(str, size, bold, TWORDS.trackW) : str, x, y, col, size, align, bold);
  const bs = drawStoryTracker;
  drawStoryTracker = (game, w, now, ...r) => (twLarge() ? twWithText(trim, () => bs(game, w, now, ...r)) : bs(game, w, now, ...r));
  const bq = drawQuestTrackerLines;
  drawQuestTrackerLines = (game, now, ...r) => (twLarge() ? twWithText(trim, () => bq(game, now, ...r)) : bq(game, now, ...r));
}
// ---------------------------------------------------------------- FIRST STEPS (firstgoals.js)
// on Large text on a phone its rows are 11 px apart (9: the 10 px letters overlapped) and the panel a little wider; set back
// to firstgoals.js's own values otherwise
if (typeof FGOAL === 'object' && typeof drawQuestTracker === 'function') {
  TWORDS.fg0 = { row: FGOAL.row, w: FGOAL.w };
  const base = drawQuestTracker;
  drawQuestTracker = (game, now, ...r) => {
    const big = twLarge(), F = TWORDS.fg0;
    FGOAL.row = big ? Math.max(F.row, TWORDS.fgRow) : F.row; FGOAL.w = big ? Math.max(F.w, TWORDS.fgW) : F.w;
    return base(game, now, ...r);
  };
}

;
// ==== js/phonefit.js ====
'use strict';
// PHONE FIT (LIST2 items 15 and 16, 2026-11-28, the user: "build it"). Touch only (touch.js TOUCH.on).
// 15 BIGGER TAP TARGETS: the first-day screens' small buttons (firstday.js: the name box and its dice, 22 px; START, 26 px; the
//    look button and the partner picker's CHOOSE / See all, 22 px) and the folded FIRST STEPS pill (firstgoals.js, 13 px) are
//    targets at least PFIT.need game px tall and wide for a finger, through touch.js's near-miss slack (CLK.grow). They look the same.
// 16 FAST ON A SLOW PHONE: a phone starts at SHARP (2x) rendering. On a touch device with little memory or few cores
//    (navigator.deviceMemory <= 4 or hardwareConcurrency <= 4), or whose frames take over PFIT.slowMs (the median over the first
//    PFIT.sampleMs of play), a calm card offers once to switch PERFORMANCE to FAST, which applies the next time the game loads.
//    The answer is kept (settings.js SET.fastAsked) and nothing changes without a yes; choosing PERFORMANCE in SETTINGS counts too.
const PFIT = { need: 34, slowMs: 40, sampleMs: 20000, waitMs: 20000, firstDayMs: 90000, gaps: [], playMs: 0, last: 0, slow: null, low: null, at: 0 };
// ---------------------------------------------------------------- 15: the small first-day buttons
if (typeof CLK === 'object' && Array.isArray(CLK.grow)) {
  const same = (b, R) => !!R && b.x === R.x && b.y === R.y && b.w === R.w && b.h === R.h;
  CLK.grow.push(b => {
    if (typeof FDQ !== 'undefined' && (same(b, FDQ.name) || same(b, FDQ.dice) || same(b, FDQ.start) || same(b, FDQ.look))) return PFIT.need;
    if (typeof FDP !== 'undefined' && (same(b, FDP.see) || same(b, FDP.pick))) return PFIT.need;
    if (typeof FGOAL !== 'undefined' && FGOAL.rect && FGOAL.rect.h < PFIT.need && same(b, FGOAL.rect)) return PFIT.need;
    if (PFIT.btns && PFIT.btns.some(B => same(b, B))) return PFIT.need;
    return 0;
  });
}
// ---------------------------------------------------------------- 16: a slow phone is offered FAST once
const pfitLowEnd = () => {
  if (PFIT.low == null) { const n = navigator, m = n.deviceMemory, c = n.hardwareConcurrency; PFIT.low = (m > 0 && m <= 4) || (c > 0 && c <= 4); }
  return PFIT.low;
};
const pfitWanted = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && !SET.fastAsked && typeof RES !== 'undefined' && RES !== 1;
// frame times: the gap between drawn frames while you play in the world (no menu, page in view), the first PFIT.sampleMs of it
{
  const base = endFrameInput;
  endFrameInput = (...a) => {
    try {
      const G = window.GAME, t = performance.now(), d = t - (PFIT.last || t); PFIT.last = t;
      if (pfitWanted() && G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 250) {
        PFIT.playMs += d;
        if (PFIT.slow == null) {
          PFIT.gaps.push(d);
          if (PFIT.playMs >= PFIT.sampleMs) { const s = PFIT.gaps.slice().sort((x, y) => x - y); PFIT.slow = s[Math.floor(s.length / 2)] > PFIT.slowMs; PFIT.gaps = []; }
        }
        pfitMaybeAsk(G);
      }
    } catch (e) {}
    return base(...a);
  };
}
// a calm moment: alone in the world, nothing else on screen, no monster close, past the first steps of a new hero
function pfitCalm(G) {
  const w = G.world, p = w && w.player, pr = G.profile; if (!p || p.dead || !pr || G.net) return false;
  if (G.goalCard || G.unlockCard || G.levelFx || G.banner || G.holeBanner || G.tip) return false;
  if (typeof fdActive === 'function' && fdActive(pr) && PFIT.playMs < PFIT.firstDayMs) return false;
  return !(w.actors || []).some(o => o.kind === 'monster' && !o.dead && !o.ally && Math.hypot(o.x - p.x, o.y - p.y) < 170);
}
function pfitMaybeAsk(G) {
  if (PFIT.playMs < PFIT.waitMs || !(pfitLowEnd() || PFIT.slow)) return;
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (!pfitCalm(G)) return;
  G.openMenu({ type: 'pfast', t: 0, sel: 0 });
}
// the card: the game's own popup look (inventory.js drawIronFrame, drawSlatePage, goldTitle, popupButton)
const pfitBox = () => { const w = 380, h = 136; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2) - 10, w, h }; };
function pfitBtns(m) {
  const B = pfitBox(), touch = typeof TOUCH !== 'undefined' && TOUCH.on, h = touch ? 26 : 20, w = 150, y = B.y + B.h - h - 14;
  const out = [{ x: VW / 2 - w - 6, y, w, h, label: 'SWITCH TO FAST', primary: m.sel === 0, col: '#8fffd0' }, { x: VW / 2 + 6, y, w, h, label: 'KEEP SHARP', primary: m.sel === 1, col: '#c8d0de' }];
  PFIT.btns = out; return out;
}
function pfitAnswer(game, m, yes) {
  SET.fastAsked = yes ? 'yes' : 'no';
  if (yes) SET.fast = true;
  if (typeof setSave === 'function') setSave();
  game.menu = null;
  game.toast(yes ? 'FAST is on: it starts the next time the game loads (☰ ▸ SETTINGS ▸ DISPLAY ▸ PERFORMANCE)' : 'Kept SHARP · you can change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ PERFORMANCE', yes ? '#8fffd0' : '#c9c1a8');
}
function updatePfitCard(game, m, dt) {
  m.t += dt; if (m.t < 350) { mouse.click = false; return; }
  const k = navInput(), [Y, N] = pfitBtns(m);
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel;
  if (mouse.x >= Y.x && mouse.x < Y.x + Y.w && mouse.y >= Y.y && mouse.y < Y.y + Y.h) m.sel = 0;
  else if (mouse.x >= N.x && mouse.x < N.x + N.w && mouse.y >= N.y && mouse.y < N.y + N.h) m.sel = 1;
  if (clicked(Y.x, Y.y, Y.w, Y.h)) { mouse.click = false; return pfitAnswer(game, m, true); }
  if (clicked(N.x, N.y, N.w, N.h)) { mouse.click = false; return pfitAnswer(game, m, false); }
  if (k.ok) return pfitAnswer(game, m, m.sel === 0);
  if (k.back) return pfitAnswer(game, m, false);
}
function drawPfitCard(game, m, now) {
  const B = pfitBox(), k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.5)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('SMOOTHER PLAY?', VW / 2, B.y + 24, 12, now);
  // (two short paragraphs, wrapped to the card: Large text on a phone takes two lines each, four at most)
  const lines = [];
  for (const [s, c] of [['This phone may run more smoothly in FAST mode. The picture is a little softer.', '#f0e6d2'],
    ['It starts the next time the game loads. Change it any time: ☰ ▸ SETTINGS ▸ PERFORMANCE', '#b8d8f8']]) for (const L of wrap(s, B.w - 48, 7.5).slice(0, 2)) lines.push([L, c]);
  lines.forEach(([s, c], i) => { let L = s; while (L.length > 8 && textW(L, 7.5) > B.w - 28) L = L.slice(0, -2) + '…'; text(L, VW / 2, B.y + 42 + i * 12, c, 7.5); });
  for (const b of pfitBtns(m)) popupButton(b, now);
  ctx.restore();
}
if (typeof MAIN_MENU_UPDATE === 'object' && typeof MAIN_MENU_DRAW === 'object') {
  MAIN_MENU_UPDATE.pfast = (g, m2, d) => updatePfitCard(g, m2, d);
  MAIN_MENU_DRAW.pfast = (g, m2, t) => drawPfitCard(g, m2, t);
}

;
// ==== js/confirmask.js ====
'use strict';
// J3: ONE CLEAR CONFIRM STEP FOR RARE CARDS (2026-11-27, the user: BUILD IT). Selling, melting and awakening a card used
// "press twice in 4 s" only. For a card of rank A and up (RARE.from, defs.js) that step is now a small panel in the game's
// own popup style: the card's name, what will happen, and YES / NO. Enter or Y: yes · Esc, Backspace or N: no · left / right
// or Tab: move between them · a click or tap on a button · a click outside: no. A gamepad works through its menu keys
// (A = Enter, B = Escape, the d-pad = arrows). Below rank A the old press-twice stays.
// Used by inventory.js (sell / discard), soulawaken.js (awaken), levelsell.js (level-card sale), bigsummon.js (melt) and
// market.js (quick sell); J3 the rest (2026-11-27): soulengrave.js (engraving), soulframes.js (Soul Frames) and the fusion altar
// (its wrapper at the end of this file). While the panel is up, the menu under it gets no input (the wrappers at the end of this file).
const ZASK = { cur: null, w: 340, h: 124, guard: 150 };
const zAskRare = c => !!(c && typeof RARE !== 'undefined' && (c.tier || 0) >= RARE.from);
// o: { title, name, lines: [up to three short lines], yes, no, col, onYes, onNo }
function zAsk(o) {
  const g = window.GAME; if (!g) return;
  ZASK.cur = Object.assign({ title: 'ARE YOU SURE?', name: '', lines: [], yes: 'YES', no: 'NO', col: '#ffd27a' }, o, { sel: 0, at: performance.now(), menu: g.menu, idle: 0 });
}
function zAskBox() { const w = ZASK.w, h = ZASK.h; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2), w, h }; }
function zAskBtn(i) {
  const A = ZASK.cur, B = zAskBox(), on = A && A.sel === i;
  return { x: VW / 2 - 104 + i * 110, y: B.y + B.h - 30, w: 98, h: 18, label: i ? `${A ? A.no : 'NO'} [Esc]` : `${A ? A.yes : 'YES'} [Enter]`, primary: on, col: i ? '#c8d0de' : (A && A.col) || '#ffd27a' };
}
// true while the panel is up (the caller then skips its own menu's update)
function zAskUpdate(game) {
  const A = ZASK.cur; if (!A) return false;
  if (game.menu !== A.menu) { ZASK.cur = null; return false; }   // (the screen changed under it: nothing happens)
  A.idle = 0;
  const eat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
  if (performance.now() - A.at < ZASK.guard) { eat(); return true; }   // (the press or tap that opened it never answers it)
  const Y = zAskBtn(0), N = zAskBtn(1), B = zAskBox();
  let pick = null;
  if (clicked(Y.x, Y.y, Y.w, Y.h)) pick = 0;
  else if (clicked(N.x, N.y, N.w, N.h)) pick = 1;
  else if (hit('Escape', 'Backspace', 'KeyN')) pick = 1;
  else if (hit('KeyY')) pick = 0;
  else if (hit('Enter', 'NumpadEnter', 'Space')) pick = A.sel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) A.sel = 1 - A.sel;
  else if (mouse.click && !clicked(B.x, B.y, B.w, B.h)) pick = 1;
  // (the pointer over a button picks it, so Enter after a hover does what the eye sees)
  if (mouse.x >= Y.x && mouse.x < Y.x + Y.w && mouse.y >= Y.y && mouse.y < Y.y + Y.h) A.sel = 0;
  else if (mouse.x >= N.x && mouse.x < N.x + N.w && mouse.y >= N.y && mouse.y < N.y + N.h) A.sel = 1;
  eat();
  if (pick != null) {
    ZASK.cur = null;
    const fn = pick === 0 ? A.onYes : A.onNo;
    try { if (fn) fn(); } catch (e) { console.warn('confirmask', e); }
  }
  return true;
}
function drawZAsk(now) {
  const A = ZASK.cur; if (!A) return;
  const g = window.GAME;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it quietly closes, doing nothing)
  if (!g || g.menu !== A.menu || ++A.idle > 4) { ZASK.cur = null; return; }
  const B = zAskBox();
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle(A.title, VW / 2, B.y + 24, 12, now);
  let y = B.y + 42;
  // (each line shrinks to fit, never under 7 px, and is cut with an ellipsis if it is still too long)
  const fit = (str, big) => { const mw = B.w - 30; let L = String(str), sz = typeof fitSize === 'function' ? fitSize(L, mw, big, 7) : big; while (L.length > 4 && textW(L, sz) > mw) L = L.slice(0, -2) + '…'; return [L, sz]; };
  if (A.name) { const [L, sz] = fit(A.name, 9); petInk(L, VW / 2, y, A.nameCol || '#ffe9a8', sz, 'center'); y += 14; }
  for (const S of (A.lines || []).slice(0, 3)) { const [L, sz] = fit(S, 8); petInk(L, VW / 2, y, '#f0e6d2', sz, 'center'); y += 11; }
  popupButton(zAskBtn(0), now); popupButton(zAskBtn(1), now);
  ctx.restore();
}
// the panel draws over every menu, under the toasts
{ const base = drawToasts; drawToasts = (dt, ...a) => { try { drawZAsk(performance.now()); } catch (e) { ZASK.cur = null; } return base(dt, ...a); }; }
// the screens that can open it: while it is up their own update is skipped (this file loads last, so these wrap outermost)
{ const base = updateInventory; updateInventory = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateGacha; updateGacha = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateMarket; updateMarket = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateStorage; updateStorage = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3, the rest (2026-11-27): engraving (soulengrave.js) and Soul Frames (soulframes.js) open it from the card popup, inside the
// inventory (wrapped above; the popup is wrapped too in case another screen ever opens it); the fusion altar has its own screen
if (typeof updateCardPopup === 'function') { const base = updateCardPopup; updateCardPopup = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3: FUSION. A merge with a card of rank A and up among those going in asks once here: the first press arms the altar as
// before (m.confirm), then this panel says what is made, the odds and what a failure costs. YES merges at once (the altar's own
// merge step runs, given one G press); NO disarms it. A Ki enhance, and merges of lower cards, keep the altar's press twice.
if (typeof updateFusion === 'function') { const base = updateFusion; updateFusion = (game, m, ...a) => {
  if (zAskUpdate(game)) return undefined;
  const was = m.confirm, r = base(game, m, ...a);
  if (was || m.confirm !== true || game.menu !== m) return r;
  const pr = game.profile, cards = (m.sel || []).map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
  if (cards.length < 2 || (typeof kiPlan === 'function' && kiPlan(cards)) || !cards.some(zAskRare)) return r;
  const fz = fuseCards(cards), fail = Math.round(mergeFail(fz.tier) * 100), cost = PROTECT_COST[fz.tier];
  const go = () => {
    // (the altar's own merge step, exactly as a second press would run it)
    m.confirm = true; pressed.add('KeyG');
    try { base(game, m, 0); } finally { pressed.delete('KeyG'); }
  };
  zAsk({ title: 'MERGE THESE CARDS?', name: cards.map(c => `${cardName(c)} (${RANKS[c.tier]})`).join(' + '), nameCol: '#ffe9a8',
    lines: [`They become ${fz.name}, rank ${RANKS[fz.tier]}. The cards that go in are used up.`,
      m.protect ? `${fail}% chance it fails: your protection (${cost} G) keeps the cards safe.` : `${fail}% chance it fails, and then the cards break. T: protection.`],
    yes: 'MERGE', no: 'NOT NOW', col: '#9fd8ff', onYes: go, onNo: () => { m.confirm = false; } });
  return r;
}; }

;
//# sourceMappingURL=zch_21.js.map
