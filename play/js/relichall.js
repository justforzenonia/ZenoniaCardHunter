'use strict';
// THE RELIC HALL'S TWO RITES. RESONANCE: relics of one type on the pedestals power each other: 2, 4 and 6 of a type each give a stronger passive, and six
// different types give Harmony. Pedestals that match are joined to the circle by lines of light, and the circle takes their colour.
// THE RITUAL: stand on the circle and offer three spare relics (none on a pedestal). They fuse into one relic a rank above their average, of the type most of them were.
const RESO = { steps: [[2, 1], [4, 3], [6, 5]],
  types: { atk: { name: 'Ember Resonance', id: 'brutal', col: '#ff7a3a' }, def: { name: 'Titan Resonance', id: 'hide', col: '#b8c8ff' }, hp: { name: 'Bloom Resonance', id: 'regen', col: '#7aea8a' }, mp: { name: 'Prism Resonance', id: 'mana', col: '#6ac8ff' }, spd: { name: 'Feather Resonance', id: 'swift', col: '#8fffd0' }, crit: { name: 'Eye Resonance', id: 'crit', col: '#ffd23f' } },
  harmony: { name: 'Harmony', id: 'barrier', col: '#ffffff', tier: 3 } };
const RITE = { need: 3, mul: { guardian: 2.2, hole: 1.6 }, forge: 1700, reveal: 700, r: 34, col: '#ffd27a' };
const relicOn = pr => (pr.pedestals || []).map(id => id && (pr.relics || []).find(x => x.uid === id)).filter(Boolean);
function resonanceOf(pr) {
  const n = {}, on = relicOn(pr); for (const r of on) n[r.type] = (n[r.type] || 0) + 1;
  const out = [];
  for (const t in n) { const step = RESO.steps.filter(s => n[t] >= s[0]).pop(); if (step) out.push({ type: t, n: n[t], tier: step[1], ...RESO.types[t] }); }
  if (Object.keys(n).length >= PEDESTALS) out.push({ type: 'all', n: PEDESTALS, tier: RESO.harmony.tier, ...RESO.harmony });
  return out.sort((a, b) => b.n - a.n);
}
const relicPassives = pr => resonanceOf(pr).map(R => ({ id: R.id, tier: R.tier, mul: 1, trait: null }));
const resoText = R => `${PASSIVES[R.id].name} ${PASSIVES[R.id].fmt(passiveValue(R.id, R.tier))}`;
// what three relics become
function riteResult(list) {
  const n = {}; for (const r of list) n[r.type] = (n[r.type] || 0) + 1;
  const type = Object.keys(n).sort((a, b) => n[b] - n[a])[0], tier = Math.min(9, Math.floor(list.reduce((s, r) => s + r.tier, 0) / list.length) + 1), mul = Math.max(1, ...list.map(r => RITE.mul[r.src] || 1)), R = RELIC_TYPES[type];
  return { type, tier, val: Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10), src: mul > 1.6 ? 'guardian' : mul > 1 ? 'hole' : 'rite', name: `Forged ${R.name}`, icon: homeIcon(R.icon) };
}
const riteSpare = pr => { const on = new Set((pr.pedestals || []).filter(Boolean)); return (pr.relics || []).filter(r => !on.has(r.uid)).sort((a, b) => a.tier - b.tier); };
// (2026-12-22, raid update item 11: the Ritual made easy, from the mockup the user picked. Numbered steps; the circle with three
// sockets (tap a socket to take its relic back); the spare relics as a grid of big icons with their rank (one tap puts a relic in
// a socket); the relic under the pointer said in full; the result shown before you begin; a big BEGIN button that asks once more.
// The Journal's tab bar no longer sits over it and Q / E no longer leave it: the screen keeps no Journal tag at all.)
const RITE_L = { x: 40, y: 26, w: 560, h: 310, cols: 6, rows: 3, cw: 42, ch: 43, gap: 4 };
const riteCell = i => { const L = RITE_L; return { x: L.x + 262 + (i % L.cols) * (L.cw + L.gap), y: L.y + 67 + Math.floor(i / L.cols) * (L.ch + L.gap), w: L.cw, h: L.ch }; };   // (i counts from the top row shown)
const riteSock = i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; return { x: RITE_L.x + 130 + Math.cos(a) * 62, y: RITE_L.y + 134 + Math.sin(a) * 62, r: 17 }; };
const RITE_BEGIN = { x: RITE_L.x + 300, y: RITE_L.y + 258, w: 196, h: 24 };
const RITE_ARROW = { x: RITE_L.x + 539, up: RITE_L.y + 67, dn: RITE_L.y + 184, w: 14, h: 20 };
const riteAskBox = () => { const w = 270, h = 116, y = Math.round(VH / 2 - h / 2); return { x: VW / 2 - w / 2, y, w, h, yes: { x: VW / 2 - 104, y: y + 74, w: 100, h: 20 }, no: { x: VW / 2 + 4, y: y + 74, w: 100, h: 20 } }; };
const inBox = (B, x, y) => x >= B.x && x < B.x + B.w && y >= B.y && y < B.y + B.h;
function riteMenu() {
  const m = { type: 'ritual', cur: 0, scroll: 0, sel: [null, null, null], t: 0, st: 'pick', ask: false, say: null };
  Object.defineProperty(m, 'jnl', { get: () => null, set() {}, enumerable: false });   // (never a Journal screen: no tab bar, Q / E stay put)
  return m;
}
const riteChosen = (pr, m) => m.sel.map(u => u && (pr.relics || []).find(r => r.uid === u)).map(r => r || null);
function riteSay(m, s, col) { m.say = { s, col: col || '#ffe9a8', t: performance.now() }; }
function riteToggle(m, r) {
  const i = m.sel.indexOf(r.uid);
  if (i >= 0) { m.sel[i] = null; m.say = null; return; }
  const free = m.sel.indexOf(null);
  if (free < 0) { riteSay(m, 'All three sockets are full · tap a socket to take one back'); return; }
  m.sel[free] = r.uid; m.say = null;
}
function riteBegin(game, m) {
  const pr = game.profile, list = riteChosen(pr, m).filter(Boolean); if (list.length < RITE.need) return;
  const made = { uid: uid(), ...riteResult(list) }, ids = list.map(r => r.uid);
  m.gone = list; pr.relics = pr.relics.filter(x => !ids.includes(x.uid)); pr.relics.push(made); m.got = made; m.st = 'forge'; m.t = 0;
  game.toast(`The Ritual made ${made.name}: ${RELIC_TYPES[made.type].fmt(made.val)}`, RITE.col); game.save();
}
function updateRitual(game, m, dt) {
  const pr = game.profile;
  if (!Array.isArray(m.sel) || m.sel.length !== RITE.need) m.sel = [null, null, null];
  if (m.st === 'forge') { m.t += dt; if (m.t >= RITE.forge) { m.st = 'done'; m.t = 0; } return; }
  if (m.st === 'done') { m.t += dt; if (m.t > 300 && (hit('Enter', 'Space', 'Escape') || mouse.click)) { mouse.click = false; m.st = 'pick'; m.sel = [null, null, null]; m.cur = 0; m.scroll = 0; m.got = null; m.t = 0; } return; }
  m.t += dt;
  const L = RITE_L, spare = riteSpare(pr), n = spare.length, k = navInput(), full = !m.sel.includes(null);
  m.sel = m.sel.map(u => u && spare.some(r => r.uid === u) ? u : null);
  if (m.ask) {   // BEGIN asked once more: Enter / YES uses the three, Esc / NOT YET goes back to choosing
    const A = riteAskBox();
    if (k.back || clicked(A.no.x, A.no.y, A.no.w, A.no.h)) { m.ask = false; mouse.click = false; return; }
    if (k.ok || clicked(A.yes.x, A.yes.y, A.yes.w, A.yes.h)) { m.ask = false; mouse.click = false; riteBegin(game, m); }
    return;
  }
  if (k.back && m.t > 150) { game.closeMenu(); return; }
  const begin = () => { if (full) m.ask = true; else riteSay(m, `Put ${m.sel.filter(u => !u).length} more relic${m.sel.filter(u => !u).length === 1 ? '' : 's'} in the circle first`); };
  if (!n) m.cur = -1;
  // the keys walk the grid; down from its last row reaches BEGIN, up from BEGIN comes back
  if (m.cur < 0) { if (k.u && n) m.cur = Math.min(n - 1, (m.scroll + L.rows - 1) * L.cols); }
  else {
    if (k.l) m.cur = Math.max(0, m.cur - 1);
    if (k.r) m.cur = Math.min(n - 1, m.cur + 1);
    if (k.u && m.cur >= L.cols) m.cur -= L.cols;
    if (k.d) { if (m.cur + L.cols < n) m.cur += L.cols; else if (Math.floor(m.cur / L.cols) < Math.floor((n - 1) / L.cols)) m.cur = n - 1; else m.cur = -1; }
  }
  m.cur = Math.min(m.cur, n - 1);
  const maxS = Math.max(0, Math.ceil(n / L.cols) - L.rows);
  if (m.cur >= 0) { const row = Math.floor(m.cur / L.cols); m.scroll = Math.max(row - L.rows + 1, Math.min(m.scroll, row)); }
  m.scroll = Math.max(0, Math.min(maxS, m.scroll || 0));
  if (k.ok) { if (m.cur < 0) begin(); else if (spare[m.cur]) riteToggle(m, spare[m.cur]); }
  if (!mouse.click) return;
  // a tap: a relic goes in (or comes out), a socket gives its relic back, the arrows turn the grid, BEGIN asks
  for (let i = 0; i < L.cols * L.rows; i++) { const j = m.scroll * L.cols + i, B = riteCell(i); if (j < n && inBox(B, mouse.x, mouse.y)) { m.cur = j; riteToggle(m, spare[j]); mouse.click = false; return; } }
  for (let i = 0; i < RITE.need; i++) { const S = riteSock(i); if (m.sel[i] && Math.hypot(mouse.x - S.x, mouse.y - S.y) <= S.r + 3) { m.sel[i] = null; m.say = null; mouse.click = false; return; } }
  const A = RITE_ARROW;
  if (maxS && clicked(A.x, A.up, A.w, A.h)) { m.scroll = Math.max(0, m.scroll - 1); m.cur = Math.min(m.cur, n - 1) >= 0 ? m.scroll * L.cols : m.cur; mouse.click = false; return; }
  if (maxS && clicked(A.x, A.dn, A.w, A.h)) { m.scroll = Math.min(maxS, m.scroll + 1); m.cur = m.cur >= 0 ? Math.min(n - 1, m.scroll * L.cols) : m.cur; mouse.click = false; return; }
  if (clicked(RITE_BEGIN.x, RITE_BEGIN.y, RITE_BEGIN.w, RITE_BEGIN.h)) { m.cur = -1; begin(); mouse.click = false; }
}
function riteBox(x, y, w, h, col) {
  ctx.fillStyle = 'rgba(30,20,13,0.94)'; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = hexA(col || '#e8be64', 0.75); ctx.lineWidth = 0.9; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
}
const RITE_SRC = { guardian: ' · from a Guardian', hole: ' · from a black hole', rite: ' · forged' };
// the hall's own carved circle (assets/relic_hall_bg.jpg), seen from above and tinted warm, made once a size (2026-12-27; thin lines before)
const RITE_STONE = {};
function riteStone(cx, cy, r) {
  let c = RITE_STONE[r];
  if (!c) {
    const im = img('assets/relic_hall_bg.jpg'); if (!(im && im.complete && im.naturalWidth)) return false;
    const n = r * 4; c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d');
    q.beginPath(); q.arc(n / 2, n / 2, n / 2, 0, Math.PI * 2); q.clip(); q.drawImage(im, 183, 172, 210, 130, 0, 0, n, n);
    q.globalCompositeOperation = 'multiply'; q.fillStyle = '#a07038'; q.fillRect(0, 0, n, n); RITE_STONE[r] = c;
  }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(c, cx - r, cy - r, r * 2, r * 2); ctx.restore(); return true;
}
function drawRitePick(game, m, now) {
  const pr = game.profile, L = RITE_L, spare = riteSpare(pr), n = spare.length, chosen = riteChosen(pr, m), got = chosen.filter(Boolean), full = got.length === RITE.need;
  ctx.fillStyle = 'rgba(14,8,4,0.8)'; ctx.fillRect(0, 0, VW, VH); zWindow(L.x, L.y, L.w, L.h);
  goldText('THE RITUAL', VW / 2, L.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  // the three steps: done ones get a tick, the one you are on is lit
  { const S = [['1', 'pick three relics', got.length < RITE.need ? 'on' : 'done'], ['2', 'see what they become', full ? 'on' : 'off'], ['3', 'begin', full ? 'on' : 'off']];
    const ws = S.map(([, s]) => 15 + textW(s, 7.5)), tot = ws.reduce((a, b) => a + b, 0) + 18 * (S.length - 1); let x = VW / 2 - tot / 2; const y = L.y + 33;
    S.forEach(([nb, s, st], i) => {
      const col = st === 'on' ? '#ffe9a8' : st === 'done' ? '#8fffb0' : '#d8cfb8';
      ctx.fillStyle = st === 'on' ? '#5a3a1a' : st === 'done' ? '#1f4628' : 'rgba(40,28,18,0.95)'; ctx.beginPath(); ctx.arc(x + 5, y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = st === 'on' ? '#ffd27a' : st === 'done' ? '#8fffb0' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x + 5, y, 6, 0, Math.PI * 2); ctx.stroke();
      text(st === 'done' ? '✓' : nb, x + 5, y + 0.4, col, 7);
      text(s, x + 15, y, col, 7.5, 'left'); x += ws[i];
      if (i < S.length - 1) { text('·', x + 9, y, '#c9b48a', 7.5); x += 18; }
    });
  }
  // the circle and its three sockets
  const cx = L.x + 130, cy = L.y + 134;
  if (!riteStone(cx, cy, 80)) {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = hexA(RITE.col, full ? 0.9 : 0.7); ctx.lineWidth = 1.3;
  for (const r of [78, 64]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.rotate(now / 6000); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64) : ctx.moveTo(64, 0); } ctx.stroke(); ctx.restore(); }
  if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60); g.addColorStop(0, hexA(RITE.col, 0.12 + 0.05 * Math.sin(now / 700))); g.addColorStop(1, hexA(RITE.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < RITE.need; i++) {
    const S = riteSock(i), r = chosen[i], hov = r && Math.hypot(mouse.x - S.x, mouse.y - S.y) <= S.r + 3;
    ctx.fillStyle = 'rgba(20,12,6,0.96)'; ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.strokeStyle = hov ? '#ff9a8a' : r ? rankColor(r.tier, now) : 'rgba(201,168,90,0.75)'; ctx.lineWidth = r ? 1.5 : 1.1; if (!r) ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    if (r) { iconCentered('items', r.icon, S.x, S.y - 1, 22); text(RANKS[r.tier], S.x, S.y + 11, rankColor(r.tier, now), 7); text('✕', S.x + 13, S.y - 13, '#ff9a8a', 7.5); }
    else text(String(i + 1), S.x, S.y, '#d8cfb8', 9);
  }
  text(`${got.length} / ${RITE.need} chosen`, cx, cy - 5, '#fff4e0', 8.5);
  text(got.length ? 'tap a socket to take it back' : 'tap a relic to put it in', cx, cy + 8, '#e0d6bf', 7);
  // the result, before you begin
  { const x = L.x + 30, y = L.y + 224, w = 200, h = 50; riteBox(x, y, w, h, full ? RITE.col : null);
    if (full) {
      const res = riteResult(got);
      text('THE THREE BECOME', x + w / 2, y + 10, '#ffe9a8', 7);
      text(res.name, x + w / 2, y + 23, rankColor(res.tier, now), 9);
      text(`${RELIC_TYPES[res.type].fmt(res.val)}  ·  rank ${RANKS[res.tier]}`, x + w / 2, y + 37, '#fff4e0', 8);
    } else {
      const left = RITE.need - got.length, cnt = {}; for (const r of got) cnt[r.type] = (cnt[r.type] || 0) + 1;
      text(`ADD ${left} MORE TO SEE THE RESULT`, x + w / 2, y + 11, '#ffe9a8', 7.5);
      let so = got.length ? 'so far: ' + Object.keys(cnt).map(t => `${RELIC_TYPES[t].name} ×${cnt[t]}`).join(' · ') : 'three relics fuse into one';
      if (textW(so, 7) > w - 14) so = `so far: ${got.length} relic${got.length === 1 ? '' : 's'}`;
      text(so, x + w / 2, y + 25, '#e8e2cf', 7);
      const low = Math.min(9, Math.floor(got.reduce((s, r) => s + r.tier, 0) / RITE.need) + 1);
      text(got.length ? `becomes rank ${RANKS[low]} or better` : 'a rank above their average', x + w / 2, y + 38, '#e8e2cf', 7);
    }
  }
  // the spare relics: a grid of big icons with their rank
  text('YOUR SPARE RELICS', L.x + 398, L.y + 49, '#ffe9a8', 8);
  text('(relics on pedestals are kept safe)', L.x + 398, L.y + 59, '#d8cfb8', 7);
  const per = L.cols * L.rows, maxS = Math.max(0, Math.ceil(n / L.cols) - L.rows);
  let hovI = -1;
  for (let i = 0; i < per; i++) {
    const j = (m.scroll || 0) * L.cols + i, r = spare[j]; if (!r) break;
    const B = riteCell(i), on = m.sel.includes(r.uid), cur = j === m.cur, hov = inBox(B, mouse.x, mouse.y); if (hov) hovI = j;
    ctx.fillStyle = on ? 'rgba(255,215,120,0.2)' : hov ? 'rgba(255,215,120,0.1)' : 'rgba(0,0,0,0.32)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = cur ? '#ffd23f' : on ? rankColor(r.tier, now) : hov ? 'rgba(255,215,120,0.7)' : 'rgba(201,168,90,0.42)'; ctx.lineWidth = cur ? 1.6 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    iconCentered('items', r.icon, B.x + B.w / 2, B.y + 17, 22); text(RANKS[r.tier], B.x + B.w / 2, B.y + 36, rankColor(r.tier, now), 8);
    if (on) text('✓', B.x + B.w - 7, B.y + 7, '#8fffb0', 8);
  }
  if (!n) { text('No spare relics', L.x + 398, L.y + 120, '#fff4e0', 8.5); text('Guardians, mini bosses and black holes drop them', L.x + 398, L.y + 134, '#d8cfb8', 7); }
  if (maxS) {   // more relics than fit: the grid turns a row at a time
    const A = RITE_ARROW, s = m.scroll || 0;
    for (const [y, ch, can] of [[A.up, '▲', s > 0], [A.dn, '▼', s < maxS]]) {
      ctx.fillStyle = can ? 'rgba(70,50,30,0.9)' : 'rgba(30,20,12,0.6)'; rrect(ctx, A.x, y, A.w, A.h, 3); ctx.fill();
      text(ch, A.x + A.w / 2, y + A.h / 2, can ? '#ffe9a8' : '#8a7a62', 7.5);
    }
    text(`${s + 1}-${Math.min(s + L.rows, Math.ceil(n / L.cols))}`, A.x + A.w / 2, A.up + 58, '#d8cfb8', 7);
    text(`/${Math.ceil(n / L.cols)}`, A.x + A.w / 2, A.up + 68, '#d8cfb8', 7);
  }
  // the relic under the pointer (or the cursor), said in full
  { const x = L.x + 262, y = L.y + 212, w = 272, h = 37, h0 = spare[hovI >= 0 ? hovI : m.cur];
    riteBox(x, y, w, h);
    if (h0) {
      const on = m.sel.includes(h0.uid);
      text(h0.name, x + 10, y + 12, rankColor(h0.tier, now), 8.5, 'left');
      if (on) text('in the circle ✓', x + w - 10, y + 12, '#8fffb0', 7, 'right');
      text(`${relicLine(h0)}${RITE_SRC[h0.src] || ''}`, x + 10, y + 27, '#f0e6d2', 7.5, 'left');
    } else {
      text('BEGIN THE RITUAL', x + 10, y + 12, '#ffe9a8', 8.5, 'left');
      text('The three relics are used up and fuse into one', x + 10, y + 27, '#f0e6d2', 7.5, 'left');
    }
  }
  // BEGIN
  { const B = RITE_BEGIN, left = m.sel.filter(u => !u).length;
    popupButton({ ...B, label: full ? 'BEGIN THE RITUAL' : `BEGIN THE RITUAL  (needs ${left} more)`, col: full ? '#ffd27a' : '#9aa4b8', primary: full }, now);
    if (m.cur < 0) { ctx.strokeStyle = 'rgba(255,233,168,0.95)'; ctx.lineWidth = 1; rrect(ctx, B.x - 2.5, B.y - 2.5, B.w + 5, B.h + 5, 5); ctx.stroke(); }
  }
  // a short word (a full circle, BEGIN too early) in place of the key line for a moment
  const sy = L.y + L.h - 13, say = m.say && performance.now() - m.say.t < 2600 ? m.say : null;
  if (say) { const w = textW(say.s, 7.5) + 20; ctx.fillStyle = 'rgba(40,26,14,0.96)'; rrect(ctx, VW / 2 - w / 2, sy - 7, w, 14, 7); ctx.fill(); ctx.strokeStyle = hexA(say.col, 0.7); ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - w / 2 + 0.4, sy - 6.6, w - 0.8, 13.2, 7); ctx.stroke(); text(say.s, VW / 2, sy, say.col, 7.5); }
  else text('tap or Enter: put a relic in · tap a socket to take it back · ↓ to BEGIN · Esc close', VW / 2, sy, '#d8cfb8', 7);
  // BEGIN asks once more
  if (m.ask) {
    const A = riteAskBox(), res = full && riteResult(got);
    ctx.fillStyle = 'rgba(6,4,10,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(30,20,13,0.98)'; rrect(ctx, A.x, A.y, A.w, A.h, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 6); ctx.stroke();
    goldText('BEGIN THE RITUAL?', VW / 2, A.y + 14, 11, { spacing: 1 });
    text('These three are used up for good:', VW / 2, A.y + 29, '#fff4e0', 7.5);
    got.forEach((r, i) => { const x = VW / 2 + (i - 1) * 34; iconCentered('items', r.icon, x, A.y + 45, 18); text(RANKS[r.tier], x + 12, A.y + 51, rankColor(r.tier, now), 7); });
    if (res) text(`They become ${res.name} · ${RELIC_TYPES[res.type].fmt(res.val)} · rank ${RANKS[res.tier]}`, VW / 2, A.y + 64, rankColor(res.tier, now), 7.5);
    popupButton({ ...A.yes, label: 'YES, BEGIN', col: '#ffd27a', primary: true }, now);
    popupButton({ ...A.no, label: 'NOT YET', col: '#9aa4b8' }, now);
    text('Enter: begin · Esc: not yet', VW / 2, A.y + A.h - 10, '#d8cfb8', 7);
  }
}
function drawRitual(game, m, now) {
  const cx = VW / 2, cy = VH / 2 - 10;
  if (m.st === 'pick') { drawRitePick(game, m, now); return; }
  ctx.fillStyle = 'rgba(4,3,10,0.9)'; ctx.fillRect(0, 0, VW, VH);
  const k = m.st === 'forge' ? m.t / RITE.forge : 1, spin = now / 500;
  ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120 + k * 60); g.addColorStop(0, hexA(RITE.col, 0.25 + k * 0.5)); g.addColorStop(1, hexA(RITE.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); if (!riteStone(cx, cy, 102)) { ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = hexA(RITE.col, 0.8); ctx.lineWidth = 1.4; for (const r of [100, 84]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.rotate(spin / 3); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 84) : ctx.moveTo(84, 0); } ctx.stroke(); ctx.restore(); }
  if (m.st === 'forge') {
    (m.gone || []).forEach((r, i) => { const a = i / RITE.need * Math.PI * 2 + spin * (1 + k * 3), d = 84 * (1 - k * k); iconCentered('items', r.icon, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 20 * (1 - k * 0.5)); });
    if (k > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(k - 0.85) / 0.15})`; ctx.fillRect(0, 0, VW, VH); }
    goldTitle('THE CIRCLE TAKES THEM', cx, 40, 13, now); return;
  }
  const r = m.got, a = Math.min(1, m.t / RITE.reveal); ctx.save(); ctx.globalAlpha = a; iconCentered('items', r.icon, cx, cy + Math.sin(now / 400) * 3, 44 + (1 - a) * 30); ctx.restore();
  goldTitle(r.name.toUpperCase(), cx, cy + 66, 13, now); text(`${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`, cx, cy + 84, rankColor(r.tier, now), 9); petInk('Enter: continue', cx, cy + 104, '#9aa4b8', 8, 'center', false);
}
// the hall: lines of light from matching pedestals to the circle, and the circle in their colour
function drawResoLines(o, pr, now) {
  const w = GAME.world, R = resonanceOf(pr); if (!w || !w.homeFeats || !R.length) return null;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of w.homeFeats) {
    if (f.kind !== 'pedestal') continue; const id = (pr.pedestals || [])[f.i], r = id && pr.relics.find(x => x.uid === id), res = r && R.find(q => q.type === r.type || q.type === 'all'); if (!res) continue;
    const x0 = f.x, y0 = f.y - 2, k = (now / 1300 + f.i * 0.17) % 1; ctx.strokeStyle = hexA(res.col, 0.34 + 0.16 * Math.sin(now / 300 + f.i)); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(o.x, o.y); ctx.stroke();
    ctx.fillStyle = hexA(res.col, 0.95); ctx.fillRect(x0 + (o.x - x0) * k - 1.5, y0 + (o.y - y0) * k - 1.5, 3, 3);
  }
  ctx.restore(); return R[0].col;
}
const nearRite = (w, p) => { const o = (w.homeFeats || []).find(f => f.kind === 'sigil'); return o && Math.hypot(p.x - o.x, (p.y - o.y) * 1.4) < RITE.r ? o : null; };
function drawRelicHud(game, now) {
  const w = game.world, pr = game.profile; if (!w || !w.hall || w.doorRoom || game.menu) return;
  const X = VW - 150, Y = 96, W = 144, bonus = relicStats(pr), stats = Object.keys(bonus), R = resonanceOf(pr), H = 36 + stats.length * 11 + (R.length ? 13 + R.length * 21 : 22);
  ctx.fillStyle = 'rgba(28,18,12,0.9)'; rrect(ctx, X, Y, W, H, 5); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Y, H); ctx.lineWidth = 1; rrect(ctx, X + 0.5, Y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  goldTitle('THE HALL GIVES', X + W / 2, Y + 11, 9, now); let y = Y + 26;
  if (!stats.length) { petInk('Set a relic on a pedestal', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); y += 11; }
  for (const k of stats) { petInk(RELIC_TYPES[k].fmt(bonus[k]), X + 9, y, '#f0e6d2', 8, 'left'); y += 11; }
  y += 2; ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(X + 8, y - 3, W - 16, 1); y += 6;
  if (!R.length) { petInk('Match 2 relics of a type', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); petInk('for Resonance', X + W / 2, y + 10, '#9aa4b8', 7.5, 'center', false); }
  for (const r of R) { petInk(`${r.name}${r.type === 'all' ? '' : ` ${r.n}/${PEDESTALS}`}`, X + 9, y, r.col, 7.5, 'left'); petInk(resoText(r).slice(0, 32), X + 9, y + 10, '#d8d8e0', 7, 'left', false); y += 21; }
}
