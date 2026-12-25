'use strict';
// THE BOOK IN MAGIC TECHNOLOGY (2026-11-27, the user: "let's update the colour scheme on the book; the design looks fake and stale;
// update it with magic technology circuit in mind"; BUILD IT to the canvas mock-up). The inventory book only:
//   FRAME   a dark violet-navy plate, a thin gold rim, a fine blue inner line; at each corner a piece of electronic runes (below).
//   PAGES   dark glass with a faint hex lattice; etched circuit traces run only in the pages' margins (never under the rows),
//           a few sparks travelling along them.
//   SPINE   a thin circuit bus (gold, blue, gold) with gold pads and one small pulse running down it.
//   TABS    violet glass with each tab's own colour stripe; the open tab has a gold rim and white text.
//   COLOURS every warm dark brown the book's pages paint (panels, plates, the page-turn flap, the Bag's brown pages) is turned
//           into the same violet-navy at the same lightness while the book is drawn (BT.on): fills, strokes and gradient stops.
//           Golds, bright text and the cards' own pictures are left alone.
const BT = { on: false, cache: new Map(), hue: 252, traces: {} };
// a warm dark brown -> violet-navy of the same lightness; anything else unchanged
function btMap(v) {
  if (typeof v !== 'string') return v;
  const hit = BT.cache.get(v); if (hit !== undefined) return hit;
  // B16 (2026-11-27): the cache is bounded (animated alphas make endless new colour strings): emptied when it grows large
  if (BT.cache.size > 1500) BT.cache.clear();
  let r, g, b, a = 1, m;
  if (/^#[0-9a-f]{6}$/i.test(v)) { const n = parseInt(v.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(v))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] != null ? +m[4] : 1; }
  else { BT.cache.set(v, v); return v; }
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
  let out = v;
  if (d > 0.02) {
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360;
    // (opaque: only the dark browns, so warm text colours stay; see-through washes: any warm tone, a cream highlight turning lavender)
    if (h >= 8 && h <= 52 && s > 0.12 && (l < 0.42 || a <= 0.65)) {
      const s2 = Math.min(0.42, s * 0.7 + 0.12), l2 = l < 0.42 ? Math.min(0.5, l * 1.08) : Math.min(0.78, l), c = (1 - Math.abs(2 * l2 - 1)) * s2, hh = BT.hue / 60, x = c * (1 - Math.abs(hh % 2 - 1)), m0 = l2 - c / 2;
      const [r1, g1, b1] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
      out = `rgba(${Math.round((r1 + m0) * 255)},${Math.round((g1 + m0) * 255)},${Math.round((b1 + m0) * 255)},${a})`;
    }
  }
  BT.cache.set(v, out); return out;
}
// the remap, on the screen's own context and on gradient stops, only while the book is drawn
{ const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle', 'strokeStyle']) { const d = Object.getOwnPropertyDescriptor(P, k);
    Object.defineProperty(ctx, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, BT.on ? btMap(v) : v); } }); }
  const add = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (o, c) { return add.call(this, o, BT.on ? btMap(c) : c); }; }
{ const base = drawInventory; drawInventory = (...a) => { BT.on = true; try { return base(...a); } finally { BT.on = false; } }; }
// ---- the chrome
// B16 (2026-11-27): the lattice never moves, so each page's is drawn once to its own canvas at the screen's resolution and
// stamped every frame (it was ~150 hex paths a page, every frame); made again only if the page, alpha or resolution changes
const BT_HEX = new Map();
function btHex(P, a) {
  const k = typeof RES === 'number' && RES > 0 ? RES : 1, col = BT.on ? btMap(`rgba(150,130,230,${a})`) : `rgba(150,130,230,${a})`, key = [P.x, P.y, P.w, P.h, a, k, col].join('|');
  let pic = BT_HEX.get(key);
  if (pic === undefined) {
    pic = null;
    try {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(P.w * k)); c.height = Math.max(1, Math.ceil(P.h * k));
      const g = c.getContext('2d'); g.setTransform(c.width / P.w, 0, 0, c.height / P.h, -P.x * c.width / P.w, -P.y * c.height / P.h);
      g.beginPath(); rrect(g, P.x, P.y, P.w, P.h, 5); g.clip();
      g.strokeStyle = col; g.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
      for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
        g.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } g.closePath(); g.stroke();
      }
      pic = c;
    } catch (e) { pic = null; }
    if (BT_HEX.size > 8) BT_HEX.clear();
    BT_HEX.set(key, pic);
  }
  if (pic) { ctx.drawImage(pic, P.x, P.y, P.w, P.h); return; }
  btHexDraw(P, a);
}
// (the lattice drawn straight to the screen: only if its canvas could not be made)
function btHexDraw(P, a) {
  ctx.save(); ctx.beginPath(); rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.clip();
  ctx.strokeStyle = `rgba(150,130,230,${a})`; ctx.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
  for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}
// margin traces: along the page's edges, inside a band of BT_BAND px, each with a short right-angled jog
const BT_BAND = 9;
function btTraces(P, seed) {
  const k = P.x + ':' + P.y + ':' + seed; if (BT.traces[k]) return BT.traces[k];
  const r = seededRng(seed), out = [], b = BT_BAND - 3;
  for (let n = 0; n < 8; n++) {
    const side = n % 4, len = 30 + r() * 60, jog = 2 + r() * (b - 3);
    if (side === 0) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + 3; out.push([[x, y], [x + jog, y + 6], [x + jog, y + len], [x, y + len + 6]]); }
    else if (side === 1) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + P.w - 3; out.push([[x, y], [x - jog, y + 6], [x - jog, y + len], [x, y + len + 6]]); }
    else if (side === 2) { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + P.h - 3; out.push([[x, y], [x + 6, y - jog], [x + len, y - jog], [x + len + 6, y]]); }
    else { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + 3; out.push([[x, y], [x + 6, y + jog], [x + len, y + jog], [x + len + 6, y]]); }
  }
  return (BT.traces[k] = out.map(pts => pts.map(([x, y]) => [Math.round(x) + 0.5, Math.round(y) + 0.5])));
}
// (LAG REPORT 5ZJ98E, 2026-12-04: the book's body with its wide soft shadow (16 px blur over the whole book) was blurred afresh every
// frame, the heaviest single drawing of the inventory for the graphics card; on the phone the inventory stalled up to 2.9 s. It never
// changes, so it is kept as one picture (hudbake.js hlBake) and stamped; the corners, which shimmer, are still drawn live)
function btFrameBody(B) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 16 * RES; ctx.shadowOffsetY = 6 * RES;
  const fg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); fg.addColorStop(0, '#221c38'); fg.addColorStop(1, '#0d0a18');
  ctx.fillStyle = fg; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); rim.addColorStop(0, '#f6dc96'); rim.addColorStop(0.5, '#9a7230'); rim.addColorStop(1, '#e2be72');
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6; rrect(ctx, B.x + 0.8, B.y + 0.8, B.w - 1.6, B.h - 1.6, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,215,255,0.28)'; ctx.lineWidth = 0.6; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 6); ctx.stroke();
}
function btFrame(B) {
  if (!(typeof hlBake === 'function' && hlBake('btFrame', 'btf|' + B.x + ',' + B.y + ',' + B.w + ',' + B.h, B.x, B.y, B.w, B.h, 34, () => btFrameBody(B)))) btFrameBody(B);
  const now = performance.now();
  btCorner(B.x + 3, B.y + 3, 1, 1, now, 0); btCorner(B.x + B.w - 3, B.y + 3, -1, 1, now, 2); btCorner(B.x + 3, B.y + B.h - 3, 1, -1, now, 4); btCorner(B.x + B.w - 3, B.y + B.h - 3, -1, -1, now, 6);
}
function btPage(P, seed, now) {
  const pg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); pg.addColorStop(0, '#1a1530'); pg.addColorStop(1, '#0c0a1a');
  ctx.fillStyle = pg; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
  btHex(P, 0.05);
  btTraces(P, seed).forEach((pts, i) => {
    ctx.strokeStyle = 'rgba(140,120,230,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(175,155,255,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(190,170,255,0.55)'; for (const [x, y] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    if (i % 3 === 0) { const [x, y] = heartAlong(pts, ((now / 4200) + i * 0.27) % 1); ctx.fillStyle = 'rgba(225,215,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill(); }
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1.2; rrect(ctx, P.x + 0.6, P.y + 0.6, P.w - 1.2, P.h - 1.2, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, P.x + 2, P.y + 2, P.w - 4, P.h - 4, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(P.x + 6, P.y + 2.5); ctx.lineTo(P.x + P.w - 6, P.y + 2.5); ctx.stroke();
}
function btSpine(now) {
  const x = 320, y0 = PAGE_L.y + 4, y1 = PAGE_L.y + PAGE_L.h - 4;
  const sg = ctx.createLinearGradient(316, 0, 324, 0); sg.addColorStop(0, '#0a0814'); sg.addColorStop(0.5, '#2a2244'); sg.addColorStop(1, '#0a0814');
  ctx.fillStyle = sg; ctx.fillRect(316.5, y0 - 2, 7, y1 - y0 + 4);
  for (const dx of [-2, 0, 2]) { ctx.strokeStyle = dx ? 'rgba(232,190,100,0.45)' : 'rgba(140,215,255,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + dx + 0.5, y0); ctx.lineTo(x + dx + 0.5, y1); ctx.stroke(); }
  for (let y = y0 + 12; y < y1; y += 36) { ctx.fillStyle = '#ecd08a'; ctx.fillRect(x - 2, y - 1.5, 4, 3); }
  const f = (now / 3600) % 1, py = y0 + (y1 - y0) * f;
  for (let j = 0; j < 8; j++) { ctx.fillStyle = j ? `rgba(140,215,255,${0.5 * (1 - j / 8)})` : 'rgba(255,255,255,0.95)'; ctx.fillRect(x - 0.5, py - j * 2.2, 1.6, 1.6); }
}
function btTab(t, on, tx, ty, tw) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, tx + 1, ty + 2, tw, 24, 4); ctx.fill();
  const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#3e3466' : '#262040'); tg.addColorStop(1, on ? '#1c1736' : '#120f22');
  ctx.fillStyle = tg; rrect(ctx, tx, ty, tw, 24, 4); ctx.fill();
  if (t.col) { ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.4); ctx.fillRect(tx + 4, ty + 2.5, tw - 8, on ? 2.2 : 1.4); }
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.45)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, tx + 0.5, ty + 0.5, tw - 1, 23, 4); ctx.stroke();
}
// the book's chrome, redrawn (this replaces invextras.js's brown Bag look too: every tab, the Bag included, is the same book now)
drawBookChrome = function (m, now) {
  // (2026-12-25: the still scenery, its wash and its dark edge were five full screens of painting every frame; kept as one picture)
  const back = () => {
    ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, VW, VH);
    if (typeof invScenery === 'function') invScenery(window.GAME, now);
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,4,14,0.65)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  };
  if (!hlBake('invback', 'invback|' + (typeof invSceneKey === 'function' ? invSceneKey(window.GAME) + INVBG.wash : ''), 0, 0, VW, VH, 0, back)) back();
  goldTitle('INVENTORY', VW / 2, 18, 17, now);
  INV_TABS.forEach(t => {
    const on = m.tab === t.id, ty = BOOK.y - (on ? 19 : 15), tw = INV_TAB.w;
    btTab(t, on, t.x, ty, tw);
    if (invTabOpen(GAME.profile, t.id)) text(t.label, t.x + tw / 2, ty + 11, on ? '#ffffff' : '#e0dcf4', 8);
    else { ctx.fillStyle = 'rgba(8,6,14,0.7)'; rrect(ctx, t.x, ty, tw, 24, 4); ctx.fill(); text(`🔒 Lv ${invTabLv(t.id)}`, t.x + tw / 2, ty + 11, '#c8c0e0', 7.5); }
  });
  { const B = HOME_BTN, hov = hovered(B.x, B.y, B.w, B.h), ty = BOOK.y - (hov ? 19 : 15);
    btTab({ col: '#ffd27a' }, hov, B.x, ty, B.w); text('⌂ HOME [T]', B.x + B.w / 2, ty + 11, '#ffffff', 7.5); }
  btFrame(BOOK); btPage(PAGE_L, 11, now); btPage(PAGE_R, 23, now); btSpine(now);
  for (const [s, x] of [['L', 50], ['R', 590]]) { ctx.fillStyle = 'rgba(20,16,36,0.9)'; rrect(ctx, x - 6, BOOK.y - 12.5, 12, 13, 3); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 0.8; rrect(ctx, x - 5.5, BOOK.y - 12, 11, 12, 3); ctx.stroke(); text(s, x, BOOK.y - 6, '#ffffff', 8.5); }
};

// THE CORNERS: ELECTRONIC RUNES (same day, the user: "the corner of the book looks flat, it's just lines", then "electronic runes";
// BUILD IT to the mock-up). A dark metal corner piece with a gold rim fills the frame's border at each corner; along each arm four
// small runes drawn as circuit traces (angular strokes, a pad at each end), dim blue, one lit at a time in turn with a speck of
// light running through it; a cut crystal in a gold ring at the joint.
const btGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.35, '#e0b860'); g.addColorStop(0.7, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function btGem(x, y, r, c0, c1) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x, y - r + 1.2); ctx.lineTo(x + r + 1, y + 1.2); ctx.lineTo(x, y + r + 1.2); ctx.lineTo(x - r + 1, y + 1.2); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.strokeStyle = c1; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke();
}
const BT_RUNES = (() => { const r = seededRng(4711), out = [];
  for (let n = 0; n < 8; n++) { const strokes = [], k = 2 + Math.floor(r() * 2);
    let x = Math.floor(r() * 3) * 2, y = 0; const pts = [[x, y]];
    for (let s = 0; s < 3 + k; s++) { const d = Math.floor(r() * 4); if (d === 0) y = Math.min(8, y + 2 + Math.floor(r() * 2) * 2); else if (d === 1) x = x >= 3 ? x - 2 : x + 2; else if (d === 2) { x = x >= 3 ? x - 2 : x + 2; y = Math.min(8, y + 2); } else y = Math.min(8, y + 4); pts.push([x, y]); }
    strokes.push(pts);
    const bx = Math.floor(r() * 3) * 2, by = 2 + Math.floor(r() * 3) * 2; strokes.push([[bx, by], [bx === 4 ? 2 : bx + 2, by]]);
    out.push(strokes); }
  return out; })();
function btRune(i, x, y, lit, f) {
  const R = BT_RUNES[i % BT_RUNES.length], k = 0.95;
  ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
  for (const pts of R) {
    ctx.strokeStyle = lit ? 'rgba(170,235,255,0.95)' : 'rgba(110,170,220,0.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); pts.forEach(([a, b], j) => ctx[j ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); ctx.stroke();
    ctx.fillStyle = lit ? '#e8f8ff' : 'rgba(150,200,240,0.6)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x + a * k - 0.8, y + b * k - 0.8, 1.6, 1.6);
  }
  if (lit) { const pts = R[0], seg = pts.length - 1, t = f * seg, j = Math.min(seg - 1, Math.floor(t)), u = t - j;
    const px = x + (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u) * k, py = y + (pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u) * k;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 1, 0, 7); ctx.fill(); }
}
function btCorner(x, y, sx, sy, now, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  const L = 62, T = 12, P = [[-2, -2], [L, -2], [L, T - 5], [L - 5, T], [T + 6, T], [T, T + 6], [T, L - 5], [T - 5, L], [-2, L]];
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a + 1.5, b + 2)); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, L, L); g.addColorStop(0, '#2e2850'); g.addColorStop(1, '#100c20');
  ctx.fillStyle = g; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = btGold(0, 0, L, L); ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,220,0.5)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1, L - 2); ctx.lineTo(-1, -1); ctx.lineTo(L - 2, -1); ctx.stroke();
  // the runes along each arm, lit one at a time
  const slots = [[16, 1.5], [27, 1.5], [38, 1.5], [49, 1.5], [1.5, 16], [1.5, 27], [1.5, 38], [1.5, 49]], cyc = now / 650, on = Math.floor(cyc) % slots.length, f = cyc % 1;
  ctx.save(); ctx.scale(sx, sy);   // (runes stay upright: undo the mirroring)
  slots.forEach(([a, b], i) => btRune(i + seed, a * sx - (sx < 0 ? 5 : 0), b * sy - (sy < 0 ? 8 : 0), i === on, f));
  ctx.restore();
  ctx.restore();
  // the node at the joint: a small cut crystal in a gold ring
  const cx = x + sx * 5, cy = y + sy * 5;
  ctx.fillStyle = '#0c0a18'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = btGold(cx - 6, cy - 6, cx + 6, cy + 6); ctx.lineWidth = 1.4; ctx.stroke();
  btGem(cx, cy, 3.6, '#9ee4ff', '#1a4a8a');
}
