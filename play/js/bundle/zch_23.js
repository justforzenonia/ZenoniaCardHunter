'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_23.js'] = 1;
// ==== js/pvp.js ====
'use strict';
// PvP is the heart of the game. The HUB is the main screen: Ranked Arena (climb ten leagues against CPU rivals),
// Versus (two players, one keyboard), Adventure (hunt cards and gear to get stronger), Deck & Gear, Summon.
// Everything outside the arena exists to raise your POWER for the next ranked match.

// ---------------------------------------------------------------- ranked ladder
const LEAGUES = ['Rookie', 'Bronze', 'Iron', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master', 'Grandmaster', 'Legend'];
const RP_PER_LEAGUE = 100;
const RIVAL_NAMES = ['Kael', 'Riven', 'Sora', 'Mira', 'Draven', 'Lyra', 'Toma', 'Vex', 'Ilya', 'Bram', 'Nyx', 'Oren', 'Zara', 'Caspian',
  'Fenna', 'Juno', 'Rook', 'Selene', 'Tarn', 'Wren', 'Aric', 'Brisa', 'Cato', 'Dahlia'];
const RIVAL_TITLES = ['the Swift', 'Ironhand', 'of the Ember', 'the Unbroken', 'Stormborn', 'the Card Thief', 'Nightblade', 'the Colossus',
  'Frostfang', 'the Gambler', 'Dawnbringer', 'the Wall'];
function pvpOf(pr) { return pr.pvp || (pr.pvp = { rp: 0, wins: 0, losses: 0, streak: 0, best: 0 }); }
const leagueOf = rp => Math.min(LEAGUES.length - 1, Math.floor(rp / RP_PER_LEAGUE));
// One number for how strong a build is: stats, spells and passives
function powerOf(pr) {
  const st = profileStats(pr);
  const spells = (st.spells || []).filter(Boolean).reduce((s, sp) => s + (sp.power || 0), 0);
  const passives = Object.keys(st.passives || {}).length;
  return Math.max(1, Math.round(st.atk * 8 + st.hp * 0.6 + st.mp * 0.3 + st.def * 10 + st.crit * 6 + (st.spd - 60) * 2 + spells * 0.8 + passives * 12 + (st.fusion ? 60 : 0)));
}
// a rival built for your league: same card ranks, levels and gear as that league's champions
function makeRival(pr) {
  // (X: this season's own rival, rankseason.js; null before the first season)
  const X = typeof rsPick === 'function' ? rsPick(pr) : null, L = leagueOf(pvpOf(pr).rp), cls = X ? X.cls : CLASS_PICKS()[randi(0, CLASS_PICKS().length - 1)];
  const p2 = randomProfile(cls, Math.min(9, L));
  p2.lv = clamp(1 + L * 6 + randi(-2, 2), 1, MAX_LV);
  const name = `${pick(RIVAL_NAMES)} ${pick(RIVAL_TITLES)}`;
  p2.look = { ...p2.look, name: name.split(' ')[0] };
  if (X) { rsDress(p2, X); return { p2, name: `${X.name} ${X.title}`, league: L, power: powerOf(p2), cast: X }; }
  return { p2, name, league: L, power: powerOf(p2) };
}
// CPU rivals fight better in higher leagues
const cpuSkillFor = L => 0.6 + L * 0.11;   // (steeper from 2026-11-20: to 1.6 at Legend; rankladder.js adds its habits)

// ---------------------------------------------------------------- shared visuals
function leagueEmblem(cx, cy, r, L, now) {
  const col = rankColor(L, now);
  const hex = rr => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const t = -Math.PI / 2 + i * Math.PI / 3; i ? ctx.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr) : ctx.moveTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } ctx.closePath(); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const h = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2); h.addColorStop(0, hexA(RANK_COL[L] === 'rainbow' ? '#ffffff' : RANK_COL[L], 0.4 + 0.15 * Math.sin(now / 300))); h.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = h; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = goldFrameGrad(cy - r, r * 2); hex(r); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#3a1e04'; ctx.lineWidth = 0.9; hex(r); ctx.stroke();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 1, cx, cy, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, '#100818');
  ctx.fillStyle = g; hex(r - 2.4); ctx.fill();
  goldText(RANKS[L], cx, cy + 0.5, r * 0.62, { spacing: 0, glow: 'rgba(255,220,120,0.6)' });
}
function rpBar(x, y, w, rp, now, shown) {
  const L = leagueOf(rp), into = L >= LEAGUES.length - 1 ? 1 : ((shown ?? rp) - L * RP_PER_LEAGUE) / RP_PER_LEAGUE;
  ctx.fillStyle = '#07080c'; rrect(ctx, x, y, w, 6, 3); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#a8661c'); g.addColorStop(1, '#ffe08a');
  ctx.fillStyle = g; rrect(ctx, x, y, Math.max(3, w * clamp(into, 0, 1)), 6, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 2, y + 1, Math.max(0, w * clamp(into, 0, 1) - 4), 1);
  ctx.strokeStyle = 'rgba(255,220,140,0.6)'; ctx.lineWidth = 0.7; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 5.2, 3); ctx.stroke();
}
// the arena, darkened, with light shafts — backdrop for the hub and menus
function arenaBackdrop(now, dim = 0.55) {
  const bg = ARENA_BG || (ARENA_BG = renderArenaBg());
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const s = Math.max(VW / ARENA_W, VH / ARENA_H) * 1.05, ox = (VW - ARENA_W * s) / 2 + Math.sin(now / 5000) * 6, oy = (VH - ARENA_H * s) / 2;
  ctx.drawImage(bg, ox, oy, ARENA_W * s, ARENA_H * s);
  ctx.restore();
  ctx.fillStyle = `rgba(6,4,14,${dim})`; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {   // light shafts swaying from above
    const x = VW * (0.15 + i * 0.18) + Math.sin(now / 2400 + i) * 30;
    const g = ctx.createLinearGradient(x, 0, x + 40, VH);
    g.addColorStop(0, 'rgba(255,220,150,0.14)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 10, 0); ctx.lineTo(x + 18, 0); ctx.lineTo(x + 90, VH); ctx.lineTo(x + 20, VH); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const v = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.65);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
}
// a hero standing on a turning rune circle
function heroPedestal(cls, look, wlook, cx, cy, scale, now, col, dir = 2, anim = 'idle') {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    ctx.strokeStyle = hexA(col, 0.55 - k * 0.2); ctx.lineWidth = 1.2; ctx.setLineDash(k ? [3, 4] : []); ctx.lineDashOffset = -now / (k ? 40 : 80);
    ctx.beginPath(); ctx.ellipse(cx, cy, 30 * scale / 3 + k * 9, 9 * scale / 3 + k * 3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 40 * scale / 3);
  g.addColorStop(0, hexA(col, 0.4)); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, 44 * scale / 3, 14 * scale / 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawPlayerPreview(cls, look, wlook, anim, dir, cx, cy, scale, now);
}

// ---------------------------------------------------------------- the HUB
const HUB_OPTS = [
  { id: 'ranked', title: 'RANKED ARENA', sub: 'Climb ten leagues · win coins, cards and gear', icon: '⚔', col: '#ffd23f' },
  { id: 'online', title: 'ONLINE CO-OP', sub: 'Up to four players · friends anywhere, or on your home network', icon: '⇄', col: '#8fd8ff' },
  { id: 'wander', title: 'WANDER', sub: "Visit a random hunter's world", icon: '❀', pic: 58, col: '#8fd8ff' },   // (visit.js)
  { id: 'training', title: 'TRAINING', sub: 'A dummy that never falls · test your combos and damage', icon: '◎', col: '#7fc0ff' },
  { id: 'adventure', title: 'ADVENTURE', sub: 'Start at home in Hearthvale · farm, cook, then set out to hunt', icon: '✦', col: '#8fffb0' },
  { id: 'deck', title: 'DECK & GEAR', sub: 'Cards, spells, equipment, stats and Layer element', icon: '❖', col: '#e0b0ff' },
  { id: 'summon', title: 'SUMMON', sub: 'Spend coins on new cards', icon: '✧', col: '#ffb0d8' },
  { id: 'quit', title: 'SAVE & EXIT', sub: 'Back to the title screen', icon: '◀', col: '#c9c1a8' },
];
// a hub tile title's width (gold lettering is drawn with 1 px between letters) and the largest size, down to 7, that fits avail
const HUB_SHORT = { ranked: 'Climb ten leagues', online: '4 hunters · 1 boss', wander: 'Visit a random world', training: 'Practice · the Dojo' };
function hubTitleW(s, size, gold) { return goldTextW(s, size); }
function hubTitleFit(s, size, avail, gold) { let fs = size; while (fs > 7 && hubTitleW(s, fs, gold) > avail) fs -= 0.5; return fs; }
// a tile title from its left edge x: shrunk to fit, and if it is still too wide at 7 (Large text, a long translation) squeezed
// sideways into the room, so it never leaves its frame. gold: the selected look (col is then its glow); else plain in col.
function hubTitle(s, x, y, size, avail, gold, col) {
  const fs = hubTitleFit(s, size, avail, gold), w = hubTitleW(s, fs, gold), k = w > avail ? avail / w : 1;
  ctx.save(); ctx.translate(x, y); if (k < 1) ctx.scale(k, 1);
  if (gold) goldText(s, w / 2, 0, fs, { spacing: 1, glow: col }); else headText(s, 0, 0, col, fs, 'left');
  ctx.restore();
}
function hubMenu() { return { type: 'hub', cur: HUB_OPTS.findIndex(o => o.id === 'adventure'), t: 0 }; }   // a stray Enter heads into the world, never into a fight
function hubChoose(game, id) {
  const pr = game.profile;
  if (id === 'ranked') game.openMenu(vsMenu(game));
  else if (id === 'online') game.openMenu(netMenu());   // (net.js)
  else if (id === 'wander') game.openMenu(wanderMenu());   // (visit.js)
  else if (id === 'training') { game.closeMenu(); game.goTraining(); }   // (training.js)
  else if (id === 'adventure') { game.closeMenu(); game.goAdventure(); }
  else if (id === 'deck') game.openMenu(inventoryMenu(game));
  else if (id === 'summon') game.openMenu(gachaMenu());
  else if (id === 'quit') { game.save(); game.saved = pr; game.backToTitle(); }
}
// THE HUB LAYOUT (from a Gemini wireframe, 2026-11-05): a PLAYER CARD on the left (league, RP, record, coins, the hero on a
// pedestal, POWER and TODAY) and the modes on the right in three tiers: ADVENTURE as one big primary tile, then RANKED / CO-OP /
// TRAINING as three tiles, then DECK & GEAR / SUMMON / SAVE & EXIT as a slimmer utility row. News lines (toasts) keep to a strip
// along the foot of the screen so they never cover the menu. Arrows move around the grid; Enter or a click chooses.
// (2026-12-04, the user: INVADE "take same amount of size as adventure but at the bottom": the tiers were made shorter so a
// fourth one, INVADE, as tall as ADVENTURE, fits under the bottom row (js/invasion.js INV_TILE); the news strip stays at 340)
const HUB_L = { card: { x: 16, y: 46, w: 172, h: 284 }, right: { x: 200, w: 424 }, prim: { y: 46, h: 74 }, sec: { y: 128, h: 74 }, util: { y: 210, h: 42 }, gap: 8, news: 350 };
const HUB_GRID = [['adventure'], ['ranked', 'online', 'wander', 'training'], ['deck', 'summon', 'quit']];
const HUB_BTN = i => {
  const id = HUB_OPTS[i].id, L = HUB_L, row = HUB_GRID.findIndex(r => r.includes(id)), col = HUB_GRID[row].indexOf(id), n = HUB_GRID[row].length;
  const band = [L.prim, L.sec, L.util][row], w = (L.right.w - L.gap * (n - 1)) / n;
  return { x: L.right.x + col * (w + L.gap), y: band.y, w, h: band.h, row, col };
};
const hubLocked = (pr, id) => typeof HUB_LOCK !== 'undefined' && HUB_LOCK[id] && typeof unlocked === 'function' && !unlocked(pr, HUB_LOCK[id]) ? UNLOCK_BY[HUB_LOCK[id]].lv : 0;
function updateHub(game, m, dt) {
  m.t += dt;
  const k = navInput(), idAt = (r, c) => HUB_OPTS.findIndex(o => o.id === HUB_GRID[r][c]);
  const B = HUB_BTN(m.cur);
  if (k.u || k.d) {   // up / down between tiers, keeping the column you were in (the big tile remembers it)
    const r = (B.row + (k.d ? 1 : HUB_GRID.length - 1)) % HUB_GRID.length;
    if (B.row > 0) m.col = B.col;
    m.cur = idAt(r, Math.min(HUB_GRID[r].length - 1, r === 0 ? 0 : (m.col ?? 1)));
  }
  if ((k.l || k.r) && HUB_GRID[B.row].length > 1) { const n = HUB_GRID[B.row].length, c = (B.col + (k.r ? 1 : n - 1)) % n; m.col = c; m.cur = idAt(B.row, c); }
  HUB_OPTS.forEach((o, i) => { const T = HUB_BTN(i); if (clicked(T.x, T.y, T.w, T.h)) { m.cur = i; k.ok = true; } });
  if (k.ok) hubChoose(game, HUB_OPTS[m.cur].id);
}
// a tile's line broken into rows that fit its width (at the dots first, then between words); the last row gets an ellipsis if cut
function hubWrap(str, size, maxW, rows) {
  const out = [];
  for (const part of (typeof tr === 'function' ? tr(String(str)) : String(str)).split(' · ')) {   // (LANGUAGE: translated whole, then cut)
    let line = ''; const sp = trSp();
    for (const w of trSplit(part)) { const t = line ? line + sp + w : w; if (textW(t, size) <= maxW || !line) line = t; else { out.push(line); line = w; } }
    if (line) out.push(line);
  }
  if (out.length > rows) { out.length = rows; let l = out[rows - 1]; while (l.length > 1 && textW(l + '…', size) > maxW) l = l.slice(0, -1); out[rows - 1] = l.trimEnd() + '…'; }
  return out;
}
// HUB DRESSING: the ornate gold corners of the HUD panel art round every tile and the player card (edges and corners only,
// so what is inside shows), a little picture in each tile, and a showcase glow behind the hero
function hubFrame(x, y, w, h, k = 0.5) {
  const im = img('assets/hud_panel_warm.png'); if (!im || !im.complete || !im.naturalWidth) return false;
  const N = im.naturalWidth, cw = 17, ch = 12, rt = 3, rh = 9, CW = Math.round(cw * k), CH = Math.round(ch * k), RT = Math.round(rt * k), RH = Math.max(2, Math.round(rh * k));
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, N / 3, rt, N / 3, rh, x + CW, y + RT, w - CW * 2, RH);                       // the top rim
  ctx.drawImage(im, N / 3, N - ch, N / 3, rh, x + CW, y + h - CH, w - CW * 2, RH);              // the bottom rim
  ctx.drawImage(im, 0, 0, cw, ch, x, y, CW, CH); ctx.drawImage(im, N - cw, 0, cw, ch, x + w - CW, y, CW, CH);               // the corner swirls
  ctx.drawImage(im, 0, N - ch, cw, ch, x, y + h - CH, CW, CH); ctx.drawImage(im, N - cw, N - ch, cw, ch, x + w - CW, y + h - CH, CW, CH);
  ctx.restore(); return true;
}
// ADVENTURE's window shows the real Hearthvale: the first time the hub is drawn, the town is built off to the side (the same
// way the title screen builds it), one frame of it is drawn and kept as a picture, and the world is let go
let HUB_SNAP = null, HUB_SNAP_TRIED = false;
// SMOOTHER START-UP (2026-11-29): building that town cost a whole makeOverworld (~1.2 s) in the hub's first frame. The title
// screen's own Hearthvale (the same town, built the same way at the same spot) is used instead when it is there: main.js's
// start-up makes the picture from it in idle time on the title (fromW), with its townsfolk, effects and ripples set aside for that
// one drawing and put back after, and what the screen showed drawn back over it, so the title never shows it. Without it (a hub
// reached some other way first) the town is built off to the side as before.
const HUB_SNAP_SET = ['projs', 'strikes', 'fx', 'summons', 'rings', 'sparks', 'floats', 'particles', 'drops', 'slashes', 'circles', 'bolts', 'ripples'];
function hubSnapshot(game, now, fromW) {
  if (HUB_SNAP || HUB_SNAP_TRIED) return HUB_SNAP; HUB_SNAP_TRIED = true;
  let put = null, back = null;
  try {
    let w;
    if (fromW) {
      w = fromW; const keep = {}, alpha = w.player.alpha;
      for (const k of [...HUB_SNAP_SET, 'actors', 'showTags', 'shake', 'flash', 'hitStop']) keep[k] = [k in w, w[k]];
      put = () => { for (const k in keep) { if (keep[k][0]) w[k] = keep[k][1]; else delete w[k]; } w.player.alpha = alpha; };
      for (const k of HUB_SNAP_SET) if (Array.isArray(w[k])) w[k] = []; else delete w[k];
      w.shake = 0; w.flash = null; w.hitStop = 0;
      back = document.createElement('canvas'); back.width = ctx.canvas.width; back.height = ctx.canvas.height; back.getContext('2d').drawImage(ctx.canvas, 0, 0);
    } else w = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
    w.player.alpha = 0; w.showTags = false; w.actors = w.actors.filter(a => a === w.player);   // (just the town: no townsfolk and their name tags)
    const cam = { x: Math.round(clamp(ALTAR_W.x - WVW / 2, w.bounds.x0, w.bounds.x1 - WVW)), y: Math.round(ALTAR_W.y - WVH / 2 - 127) };   // (aimed north of the fountain: the row of houses, the hall and the fountain in front)
    // (2026-12-22: and no name tags, worldTag: the Winter Market stall's showed when the title's hidden hero stood near it; the
    // picture is also the card shown on the way into the world, advcard.js)
    const wt = window.worldTag; window.worldTag = () => {};
    try { ctx.save(); drawWorld(w, cam, w.bg, now); ctx.restore(); } finally { window.worldTag = wt; }
    const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height; c.getContext('2d').drawImage(ctx.canvas, 0, 0);
    HUB_SNAP = c;
  } catch (e) { HUB_SNAP = null; }
  try { if (put) put(); } catch (e) {}
  if (back) { try { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; ctx.filter = 'none'; ctx.drawImage(back, 0, 0); ctx.restore(); } catch (e) {} }
  return HUB_SNAP;
}
// (the painted stand-in, if the town could not be drawn) Hearthvale at dusk, hills, pines, a lit cottage, the road west, drifting clouds and fireflies
function hubVista(x, y, w, h, now, dim) {
  ctx.save(); rrect(ctx, x, y, w, h, 6); ctx.clip();
  if (HUB_SNAP) {   // the real town, a window around the fountain square, with a few fireflies
    const R = HUB_SNAP.width / VW, sw = Math.min(VW, w * 2), sh = Math.min(VH, h * 2), sx = VW / 2 - sw / 2, sy = VH / 2 - sh / 2;   // (twice the area, halved: more of the town in view)
    ctx.imageSmoothingEnabled = false; ctx.drawImage(HUB_SNAP, sx * R, sy * R, sw * R, sh * R, x, y, w, h);
    const vg = ctx.createLinearGradient(0, y, 0, y + h); vg.addColorStop(0, 'rgba(255,220,170,0.10)'); vg.addColorStop(1, 'rgba(20,13,8,0.25)'); ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 6; i++) { const fx = x + w * (0.2 + ((i * 0.151 + now / 30000) % 0.75)), fy = y + h * (0.3 + 0.5 * ((i * 0.37) % 1)) + Math.sin(now / 1100 + i) * 4; if (Math.sin(now / 420 + i * 2.3) > 0.3) { ctx.fillStyle = 'rgba(255,250,200,0.9)'; ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1); ctx.fillStyle = 'rgba(255,250,200,0.25)'; ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); } }
    if (dim) { ctx.fillStyle = 'rgba(10,8,18,0.3)'; ctx.fillRect(x, y, w, h); }
    ctx.restore(); return;
  }
  const sky = ctx.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#24305e'); sky.addColorStop(0.55, '#a8607a'); sky.addColorStop(0.85, '#f0b070'); sky.addColorStop(1, '#f8d090');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 14; i++) { const sx = x + ((i * 53.3) % w), sy = y + 4 + ((i * 29.7) % (h * 0.35)), tw = 0.5 + 0.5 * Math.sin(now / 600 + i * 2.1); ctx.fillStyle = `rgba(255,250,230,${0.25 + 0.5 * tw})`; ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1); }   // first stars
  const sunX = x + w * 0.68, sunY = y + h * 0.62;
  const sg = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 40); sg.addColorStop(0, 'rgba(255,236,170,0.95)'); sg.addColorStop(0.25, 'rgba(255,200,120,0.5)'); sg.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = sg; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(sunX, sunY, 9, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) { const cx = x + ((now / (90 + i * 40) + i * 90) % (w + 60)) - 30, cy = y + 14 + i * 9; ctx.fillStyle = `rgba(255,220,220,${0.18 - i * 0.03})`; ctx.beginPath(); ctx.ellipse(cx, cy, 18 - i * 3, 3.5, 0, 0, Math.PI * 2); ctx.ellipse(cx + 9, cy - 2, 9, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  const hill = (base, amp, f, ph, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + h); for (let px = 0; px <= w; px += 3) ctx.lineTo(x + px, y + base + Math.sin(px / f + ph) * amp + Math.sin(px / (f * 0.37) + ph * 2) * amp * 0.3); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); };
  hill(h * 0.66, 5, 34, 1.2, '#5a4a78');
  hill(h * 0.74, 4, 26, 3.1, '#34506a');
  for (let i = 0; i < 9; i++) { const tx = x + 8 + i * (w / 9) + ((i * 37) % 11), ty = y + h * 0.78 + ((i * 13) % 5), th = 9 + (i * 7) % 6; ctx.fillStyle = '#402a1b'; ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx - 4, ty); ctx.lineTo(tx + 4, ty); ctx.closePath(); ctx.fill(); }   // pines
  hill(h * 0.86, 3, 40, 0.4, '#362417');
  // the cottage with a warm window
  const hx = x + w * 0.3, hy = y + h * 0.84; ctx.fillStyle = '#2a2030'; ctx.fillRect(hx - 7, hy - 8, 14, 8); ctx.beginPath(); ctx.moveTo(hx - 9, hy - 8); ctx.lineTo(hx, hy - 15); ctx.lineTo(hx + 9, hy - 8); ctx.closePath(); ctx.fill();
  const wl = 0.75 + 0.25 * Math.sin(now / 900); ctx.fillStyle = `rgba(255,210,120,${wl})`; ctx.fillRect(hx - 4, hy - 6, 3, 3); ctx.fillRect(hx + 2, hy - 6, 2, 3);
  // the road west, winding toward the sun
  ctx.strokeStyle = 'rgba(232,200,140,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w * 0.45, y + h); ctx.quadraticCurveTo(x + w * 0.62, y + h * 0.9, x + w * 0.66, y + h * 0.8); ctx.stroke();
  for (let i = 0; i < 7; i++) { const fx = x + w * (0.15 + ((i * 0.137 + now / 26000 * (i % 2 ? 1 : -1)) % 0.8 + 0.8) % 0.8), fy = y + h * (0.72 + 0.18 * Math.sin(now / 1300 + i * 1.7)), on = Math.sin(now / 380 + i * 2.3) > 0.2; if (on) { ctx.fillStyle = 'rgba(220,255,140,0.9)'; ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1); ctx.fillStyle = 'rgba(220,255,140,0.25)'; ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); } }   // fireflies
  if (dim) { ctx.fillStyle = 'rgba(10,8,18,0.35)'; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}
// each mode tile's picture, on its right-hand side
function hubArt(o, T, on, locked, now, pr) {
  const x = T.x, y = T.y + (on ? -2 : 0), w = T.w, h = T.h, a = locked ? 0.3 : on ? 1 : 0.75;
  ctx.save(); rrect(ctx, x, y, w, h, 6); ctx.clip(); ctx.globalAlpha = a;
  if (o.id === 'ranked') {   // the league you are climbing toward, big and slowly turning its light
    const P = pvpOf(pr), L = Math.min(LEAGUES.length - 1, leagueOf(P.rp) + 1), cx = x + w - 30, cy = y + h - 30;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34); g.addColorStop(0, hexA(o.col, 0.35)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    leagueEmblem(cx, cy, 17, L, now);
  } else if (o.id === 'online') {   // three heroes side by side
    const fr = [8, 7, 3, 4, 10].filter(c => c !== pr.cls && CLASSES[c]);   // (two friends who look nothing alike: Morpice, Ecne, the Mage…)
    [[-26, fr[0]], [0, pr.cls], [26, fr[1]]].forEach(([dx, c], i) => { try { drawPlayerPreview(c, c === pr.cls ? pr.look : null, null, 'idle', 2, x + w - 34 + dx * 0.8, y + h - 6, 1.15, now + i * 300); } catch (e) {} });
  } else if (o.id === 'wander') {   // a hunter's compass, as big as the league's badge (2026-12-27; it was the stone archway)
    const cx = x + w - 30, cy = y + h - 30, g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34); g.addColorStop(0, hexA(o.col, 0.3)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    iconCentered('items', homeIcon(57), cx, cy, 32);
  } else if (o.id === 'training') {   // the straw dummy, rocking gently
    const dk = w < 120 ? 1 : 1.5; ctx.save(); ctx.translate(x + w - (w < 120 ? 20 : 30), y + h - 8); ctx.scale(dk, dk); drawTrainingDummy({ x: 0, y: 0, label: '', wob: 120 + 100 * Math.sin(now / 700) }, now); ctx.restore();
  } else if (o.id === 'deck') {   // a fan of your best cards
    const top = (pr.cards || []).slice().sort((p, q) => (q.tier || 0) - (p.tier || 0)).slice(0, 3);
    top.forEach((c, i) => { ctx.save(); ctx.translate(x + w - 22 + (i - 1) * 7, y + h + 6); ctx.rotate((i - 1) * 0.22); try { drawCardFront(c, -9, -30, 18, 26, now, { small: true }); } catch (e) {} ctx.restore(); });   // (smaller and further right since the MARKET tile narrowed this row, 2026-11-19)
  } else if (o.id === 'summon') {   // the card floats in a bloom of light: two rings of rays turning opposite ways, a sheen sliding
    // across its face every couple of seconds, and little four-point sparkles twinkling around it
    const cx = x + w - 30, cy = y + h / 2 + 1 + Math.sin(now / 900) * 1.5, k = 0.5 + 0.5 * Math.sin(now / 700), CW = 22, CH = 32;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bl = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34); bl.addColorStop(0, `rgba(255,190,230,${0.45 + 0.2 * k})`); bl.addColorStop(0.45, 'rgba(200,140,255,0.16)'); bl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bl; ctx.fillRect(cx - 40, cy - 40, 80, 80);
    for (const [n, spd, len, col] of [[10, 1, 38, '255,200,235'], [7, -1.6, 30, '255,236,170']]) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(spd * now / 5000);
      for (let i = 0; i < n; i++) { ctx.rotate(Math.PI * 2 / n); const rg = ctx.createLinearGradient(0, 0, 0, -len); rg.addColorStop(0, `rgba(${col},${0.3 + 0.15 * k})`); rg.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.lineTo(-4, -len); ctx.lineTo(4, -len); ctx.lineTo(1.5, 0); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(now / 1400) * 0.06);
    try { drawCardBack(-CW / 2, -CH / 2, CW, CH, now, { glow: `rgba(255,170,230,${0.7 + 0.3 * k})`, blur: (6 + 5 * k) * RES }); } catch (e) {}
    const sk = (now % 2400) / 2400;   // the sheen: a bright diagonal band crossing the card
    if (sk < 0.4) { ctx.save(); ctx.beginPath(); ctx.rect(-CW / 2, -CH / 2, CW, CH); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const bx = -CW / 2 - 12 + (CW + 24) * (sk / 0.4); ctx.translate(bx, 0); ctx.rotate(0.45); const sg = ctx.createLinearGradient(-6, 0, 6, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.75)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(-6, -CH, 12, CH * 2); ctx.restore(); }
    ctx.restore();
    for (let i = 0; i < 5; i++) {   // sparkles
      const t = ((now / 1600) + i * 0.23) % 1, an = i * 1.37 + 0.6, rr = 17 + (i % 3) * 4, sx = cx + Math.cos(an) * rr, sy = cy + Math.sin(an) * rr * 0.9, sz = 3.2 * Math.sin(t * Math.PI);
      if (sz <= 0.3) continue;
      ctx.fillStyle = i % 2 ? '#ffe6a0' : '#ffd0f0'; ctx.beginPath();
      for (let j = 0; j < 8; j++) { const r2 = j % 2 ? sz * 0.25 : sz, a2 = j * Math.PI / 4; ctx.lineTo(sx + Math.cos(a2) * r2, sy + Math.sin(a2) * r2); }
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
// the space behind the hero on the player card: a magic circuit (2026-12-05, the user: "the circle below the player in the HUB
// needs to be removed, replace that background with a animated galaxy", then after the galaxy mock-ups "lets go with a magic
// circut" and "B, build it"; mock-ups tools/art/hub_circuit_mock.js). A standing magic circle behind the hero (two violet rune
// rings, twelve glyphs turning round between them, a hexagram turning the other way) with sixteen circuit traces running from its
// rim out to the card's edges, 45-degree bends and a pad at each end, and a spark running out along each one. Whole pixels, in the
// summon cabinet's violet, faded into the card at its edges. It was a lilac light with ten turning rays and rising motes.
const HUB_CIRC = { dim: 'rgba(150,100,255,0.3)', lit: '#b48aff', head: '#f0e4ff', ring: '#9a6aff', ringSoft: 'rgba(154,106,255,0.5)', glyph: '#c8a8ff', star: 'rgba(180,138,255,0.45)',
  r: [56, 53, 40, 38], glyphR: 46.5, traces: 16, spin: 12000 };
let HUB_CIRC_ART = null;
function hubCircuitArt(x0, y0, W, H, CX, CY) {
  const key = `${RES}|${x0}|${y0}|${W}|${H}`;
  if (HUB_CIRC_ART && HUB_CIRC_ART.key === key) return HUB_CIRC_ART;
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(W * RES); c.height = Math.round(H * RES); const g = c.getContext('2d'); g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES); g.imageSmoothingEnabled = false; return [c, g]; };
  const plot = (g, x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1);
  const ring = (g, r, c) => { g.fillStyle = c; const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; plot(g, CX + Math.cos(a) * r, CY + Math.sin(a) * r); } };
  // the traces (seeded, so the same every time)
  let seed = 29; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], T = [], n = HUB_CIRC.traces, r0 = HUB_CIRC.r[0] + 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.3, px = [];
    let x = Math.round(CX + Math.cos(a) * r0), y = Math.round(CY + Math.sin(a) * r0 * 0.9), d = Math.round(((a / (Math.PI * 2)) * 8 + 8)) % 8, steps = 0;
    while (steps < 400 && x > x0 + 3 && x < x0 + W - 3 && y > y0 + 6 && y < y0 + H - 6) {
      const len = 5 + Math.floor(rnd() * 14);
      for (let k = 0; k < len; k++) { x += DIRS[d][0]; y += DIRS[d][1]; px.push([x, y]); steps++; }
      const t = rnd(); if (t < 0.35) d = (d + 1) % 8; else if (t < 0.7) d = (d + 7) % 8;
      if (rnd() < 0.12 && px.length > 30) break;
    }
    T.push({ px, sp: 0.018 + rnd() * 0.02, off: rnd() * 1000 });
  }
  // what does not move: deep space, the traces and their pads, the rings
  const [bg, b] = mk();
  b.fillStyle = '#07050f'; b.fillRect(x0, y0, W, H);
  { const rg = b.createRadialGradient(CX, CY, 4, CX, CY, 100); rg.addColorStop(0, 'rgba(60,30,120,0.5)'); rg.addColorStop(1, 'rgba(8,6,20,0)'); b.fillStyle = rg; b.fillRect(x0, y0, W, H); }
  b.fillStyle = HUB_CIRC.dim; for (const t of T) for (const [x, y] of t.px) plot(b, x, y);
  for (const t of T) if (t.px.length) { const [ex, ey] = t.px[t.px.length - 1]; b.fillStyle = HUB_CIRC.lit; b.fillRect(ex - 1, ey - 1, 3, 3); b.fillStyle = '#06040e'; b.fillRect(ex, ey, 1, 1); }
  const [R1, R2, R3, R4] = HUB_CIRC.r; ring(b, R1, HUB_CIRC.ring); ring(b, R2, HUB_CIRC.ringSoft); ring(b, R3, HUB_CIRC.ring); ring(b, R4, 'rgba(154,106,255,0.4)');
  // the fade into the card at the edges (a mask)
  const [mask, m] = mk();
  const fy = m.createLinearGradient(0, y0, 0, y0 + H); fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.12, 'rgba(0,0,0,1)'); fy.addColorStop(0.85, 'rgba(0,0,0,1)'); fy.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = fy; m.fillRect(x0, y0, W, H);
  m.globalCompositeOperation = 'destination-in'; const fx = m.createLinearGradient(x0, 0, x0 + W, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.1, 'rgba(0,0,0,1)'); fx.addColorStop(0.9, 'rgba(0,0,0,1)'); fx.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = fx; m.fillRect(x0, y0, W, H);
  const [fr, f] = mk();
  return (HUB_CIRC_ART = { key, T, bg, mask, fr, f });
}
const HUB_GLYPHS = [[0, 1, 0, 1, 1, 1, 0, 1, 0], [1, 0, 1, 0, 1, 0, 1, 0, 1], [1, 1, 1, 0, 1, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0, 1, 1, 1], [0, 1, 1, 1, 0, 1, 1, 1, 0]];
function hubShowcase(cx, cy, col, now) {
  const C = HUB_L.card, x0 = C.x + 5, y0 = C.y + 68, W = C.w - 10, H = 142, CX = cx, CY = cy - 40;
  const A = hubCircuitArt(x0, y0, W, H, CX, CY), g = A.f, plot = (x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A.fr.width, A.fr.height); g.drawImage(A.bg, 0, 0); g.restore();
  // the sparks running out along the traces, a short trail behind each
  for (const t of A.T) { const L = t.px.length + 30, p = Math.floor((now * t.sp + t.off) % L);
    for (let k = 0; k < 9; k++) { const q = p - k; if (q < 0 || q >= t.px.length) continue; g.globalAlpha = 1 - k / 9; g.fillStyle = k ? HUB_CIRC.lit : HUB_CIRC.head; plot(t.px[q][0], t.px[q][1]); } }
  g.globalAlpha = 1;
  // the glyphs turning between the rings, the hexagram turning the other way
  const rot = now / HUB_CIRC.spin * Math.PI * 2, R4 = HUB_CIRC.r[3];
  for (let i = 0; i < 12; i++) { const a = rot + i / 12 * Math.PI * 2, x = Math.round(CX + Math.cos(a) * HUB_CIRC.glyphR), y = Math.round(CY + Math.sin(a) * HUB_CIRC.glyphR), q = HUB_GLYPHS[i % HUB_GLYPHS.length];
    g.fillStyle = i % 3 ? HUB_CIRC.glyph : HUB_CIRC.head; for (let k = 0; k < 9; k++) if (q[k]) g.fillRect(x - 1 + (k % 3), y - 1 + Math.floor(k / 3), 1, 1); }
  g.fillStyle = HUB_CIRC.star;
  for (let i = 0; i < 6; i++) { const a = -rot * 1.5 + i / 6 * Math.PI * 2, b = a + Math.PI * 2 / 3; for (let k = 0; k <= 32; k++) { const t = k / 32; plot(CX + (Math.cos(a) * (1 - t) + Math.cos(b) * t) * R4, CY + (Math.sin(a) * (1 - t) + Math.sin(b) * t) * R4); } }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(A.mask, 0, 0); g.restore();
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.fr, x0, y0, W, H); ctx.restore();
}
// one tile: dark glass with a thin frame; the chosen one lifts, glows in its mode's colour and carries a slow light sweep
function hubTile(o, T, on, locked, now, pr) {
  const big = T.row === 0, lift = on ? -2 : 0, x = T.x, y = T.y + lift;
  ctx.save();
  ctx.shadowColor = on ? hexA(o.col, 0.7) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 10 : 4) * RES; ctx.shadowOffsetY = on ? 0 : 1.5 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + T.h);
  g.addColorStop(0, on ? 'rgba(48,36,22,0.95)' : 'rgba(32,21,13,0.9)'); g.addColorStop(1, on ? 'rgba(24,16,10,0.92)' : 'rgba(9,7,16,0.88)');
  ctx.fillStyle = g; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.restore();
  if (big) {   // ADVENTURE looks out over Hearthvale at dusk, fading into the tile on its left
    const vx = x + T.w * 0.48, vw = T.w * 0.52 - 4;
    hubVista(vx, y + 4, vw, T.h - 8, now, !on);
    const fg = ctx.createLinearGradient(vx, 0, vx + 60, 0); fg.addColorStop(0, on ? 'rgba(48,36,22,1)' : 'rgba(32,21,13,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg; ctx.fillRect(vx, y + 4, 60, T.h - 8);
  } else hubArt(o, T, on, locked, now, pr);
  // a wash of the mode's colour from the left, stronger on the big tile
  const wg = ctx.createLinearGradient(x, 0, x + T.w * 0.7, 0); wg.addColorStop(0, hexA(o.col, locked ? 0.05 : on ? 0.22 : big ? 0.12 : 0.08)); wg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wg; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.strokeStyle = on ? hexA(o.col, 0.9) : locked ? 'rgba(150,140,120,0.3)' : 'rgba(200,170,110,0.35)'; ctx.lineWidth = on ? 1.2 : 0.7; rrect(ctx, x + 2.5, y + 2.5, T.w - 5, T.h - 5, 5); ctx.stroke();   // an inner line in the mode's colour
  ctx.save(); if (locked) ctx.globalAlpha = 0.55; if (!hubFrame(x - 3, y - 3, T.w + 6, T.h + 6, big ? 0.62 : 0.5)) { ctx.strokeStyle = goldFrameGrad(y, T.h); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, T.w - 1, T.h - 1, 6); ctx.stroke(); } ctx.restore();   // the ornate gold corners
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.10)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, T.w - 8, 7); }   // a glassy top bevel
  if (on) {   // the light sweep
    ctx.save(); rrect(ctx, x, y, T.w, T.h, 6); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const k = ((now / 1800) % 1.4) - 0.2, sx = x + k * T.w, sg = ctx.createLinearGradient(sx - 34, 0, sx + 34, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,240,200,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x, y, T.w, T.h); ctx.restore();
  }
  const ic = locked ? 'rgba(160,150,130,0.5)' : on ? o.col : hexA(o.col, 0.75), dim = locked ? '#8a826e' : null;
  const sub = o.id === 'summon' ? `${o.sub} · ${pr.coins || 0} coins` : o.sub;
  if (big) {   // ADVENTURE: a big icon in a ring, a large title, its line, and an Enter cue
    const cx = x + 44, cy = y + T.h / 2, pulse = on ? 0.5 + 0.5 * Math.sin(now / 520) : 0;
    ctx.strokeStyle = hexA(o.col, 0.35 + 0.35 * pulse); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hexA(o.col, 0.1 + 0.08 * pulse); ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
    text(o.icon, cx, cy + 1, ic, 30);
    if (on) goldText(o.title, x + 84 + goldTextW(o.title, 17) / 2, y + T.h / 2 - 14, 17, { spacing: 2, glow: hexA(o.col, 0.7) });
    else headText(o.title, x + 84, y + T.h / 2 - 14, '#f0e8d0', 17, 'left');
    hubWrap(sub, 7.5, T.w * 0.48 - 70, 3).forEach((s, i) => text(s, x + 84, y + T.h / 2 + 6 + i * 10, on ? '#f0ecff' : '#b8b0a0', 7.5, 'left', false));
    if (on) { const ew = textW('Enter ▶', 8) + 12; ctx.fillStyle = 'rgba(10,8,18,0.7)'; rrect(ctx, x + T.w - 14 - ew, y + T.h - 22, ew, 13, 6.5); ctx.fill(); ctx.strokeStyle = hexA(o.col, 0.7); ctx.lineWidth = 0.7; rrect(ctx, x + T.w - 13.6 - ew, y + T.h - 21.6, ew - 0.8, 12.2, 6); ctx.stroke(); text('Enter ▶', x + T.w - 14 - ew / 2, y + T.h - 15.4, o.col, 8); }
  } else if (T.row === 1) {   // a mode tile: icon, title, and its line broken at the dots
    if (o.pic) { ctx.save(); ctx.globalAlpha *= locked ? 0.4 : on ? 1 : 0.85; iconCentered('items', homeIcon(o.pic), x + 18, y + 18, 16); ctx.restore(); } else text(o.icon, x + 18, y + 18, ic, 15);
    // (2026-11-28, "not in frame": a title too wide for its tile, gold or plain, any text size or language, shrinks until it fits)
    if (on && !locked) hubTitle(o.title, x + 34, y + 18, 9.5, T.w - 34 - 8, true, hexA(o.col, 0.6));
    else hubTitle(o.title, x + 34, y + 18, 9, T.w - 34 - 8, false, dim || '#e8e2cf');
    // (a locked tile keeps three lines: its level plate sits on the fourth, 2026-11-30)
    hubWrap(T.w < 120 && HUB_SHORT[o.id] ? HUB_SHORT[o.id] : sub, 6.5, T.w < 120 ? T.w - 56 : T.w - 84, locked ? 3 : 4).forEach((s, i) => text(s, x + 12, y + Math.min(38, T.h - 42) + i * 9, dim || (on ? '#f0ecff' : '#a8a08c'), 6.5, 'left', false));
  } else {   // a utility tile: slimmer, icon and title with the line under
    text(o.icon, x + 16, y + T.h / 2, ic, 13);
    if (on && !locked) hubTitle(o.title, x + 30, y + T.h / 2 - 8, 8.5, T.w - 30 - 7, true, hexA(o.col, 0.6));
    else hubTitle(o.title, x + 30, y + T.h / 2 - 8, 8, T.w - 30 - 7, false, dim || (o.id === 'quit' ? '#b8b0a0' : '#e8e2cf'));
    hubWrap(o.id === 'summon' ? `${pr.coins || 0} coins` : sub, 6.3, T.w - (o.id === 'quit' || o.id === 'market' ? 40 : o.id === 'deck' ? 62 : 76), 2).forEach((s1, i) => text(s1, x + 30, y + T.h / 2 + 5 + i * 9, dim || (on ? '#f0ecff' : '#9a917c'), 6.3, 'left', false));
  }
  // (2026-11-30, the user: "just show what lvl they need to be": a locked mode shows its level big and bright on a dark plate across
  // the tile's foot, 'LOCKED · OPENS AT Lv N' (shorter on a narrow tile); a level already reached whose unlock waits its turn
  // (unlocks.js unlockTick) says OPENS SOON)
  if (locked) {
    const soon = (pr.lv || 1) >= locked, full = soon ? 'LOCKED · OPENS SOON' : `LOCKED · OPENS AT Lv ${locked}`, short = soon ? 'OPENS SOON' : `🔒 Lv ${locked}`;
    let s = full, sz = 8; while (sz > 7 && textW(s, sz) > T.w - 16) sz -= 0.25; if (textW(s, sz) > T.w - 16) { s = short; sz = 8; while (sz > 7 && textW(s, sz) > T.w - 16) sz -= 0.25; }
    const tw = Math.min(T.w - 8, textW(s, sz) + 14), ly = y + T.h - 17, lx = x + (T.w - tw) / 2;
    ctx.fillStyle = 'rgba(8,6,14,0.88)'; rrect(ctx, lx, ly, tw, 13, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.4, ly + 0.4, tw - 0.8, 12.2, 6); ctx.stroke();
    text(s, lx + tw / 2, ly + 6.8, '#ffe9a8', sz);
  }
}
function drawHub(game, m, now) {
  const pr = game.profile, P = pvpOf(pr), L = leagueOf(P.rp), st = profileStats(pr), C = HUB_L.card;
  hubSnapshot(game, now);   // (once: drawn here, then painted over by the arena)
  arenaBackdrop(now);
  goldText('ZENONIA', VW / 2, 18, 16, { glow: 'rgba(255,200,80,0.6)', spacing: 3 });
  text('C A R D   H U N T E R S', VW / 2, 33, '#e8e2ff', 7);
  // ---- the PLAYER CARD
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6 * RES; ctx.shadowOffsetY = 2 * RES;
  const cg = ctx.createLinearGradient(0, C.y, 0, C.y + C.h); cg.addColorStop(0, 'rgba(36,24,15,0.9)'); cg.addColorStop(1, 'rgba(8,6,16,0.92)');
  ctx.fillStyle = cg; rrect(ctx, C.x, C.y, C.w, C.h, 8); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(200,170,110,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, C.x + 2.5, C.y + 2.5, C.w - 5, C.h - 5, 7); ctx.stroke();
  if (!hubFrame(C.x - 4, C.y - 4, C.w + 8, C.h + 8, 0.62)) { ctx.strokeStyle = goldFrameGrad(C.y, C.h); ctx.lineWidth = 1; rrect(ctx, C.x + 0.5, C.y + 0.5, C.w - 1, C.h - 1, 8); ctx.stroke(); }
  const cx = C.x + C.w / 2, divider = y => { const dg = ctx.createLinearGradient(C.x + 10, 0, C.x + C.w - 10, 0); dg.addColorStop(0, 'rgba(232,190,100,0)'); dg.addColorStop(0.5, 'rgba(232,190,100,0.6)'); dg.addColorStop(1, 'rgba(232,190,100,0)'); ctx.fillStyle = dg; ctx.fillRect(C.x + 10, y, C.w - 20, 0.8); };
  // league, RP, record and coins
  leagueEmblem(C.x + 26, C.y + 26, 15, L, now);
  const lt = `${LEAGUES[L].toUpperCase()} LEAGUE`;
  goldText(lt, C.x + 48 + goldTextW(lt, 8.5) / 2, C.y + 19, 8.5, { spacing: 1 });
  text(L >= LEAGUES.length - 1 ? `${P.rp} RP · the top` : `${P.rp % RP_PER_LEAGUE} / ${RP_PER_LEAGUE} RP to ${LEAGUES[L + 1]}`, C.x + 48, C.y + 31, '#e8e2ff', 6, 'left');
  rpBar(C.x + 48, C.y + 37, C.w - 60, P.rp, now);
  text(`W ${P.wins} · L ${P.losses}${P.streak > 1 ? ` · ${P.streak} streak!` : ''}`, C.x + 12, C.y + 56, P.streak > 1 ? '#ffd23f' : '#c9c1a8', 6.5, 'left');
  coinIcon(C.x + C.w - 50, C.y + 56, 8); text(`${pr.coins || 0}`, C.x + C.w - 43, C.y + 56, '#ffd23f', 6.5, 'left');
  divider(C.y + 66);
  // the hero, big, before the magic circuit
  const col = RANK_COL[L] === 'rainbow' ? '#ffffff' : RANK_COL[L];
  hubShowcase(cx, C.y + 172, col, now);
  // (2026-11-30, the user: "Hub character should be static": the hero is drawn at a fixed moment, so nothing on them moves;
  // the magic circuit behind them still turns slowly)
  // (2026-12-05: no rune circle under them any more, the magic circuit behind them takes its place)
  drawPlayerPreview(pr.cls, pr.look, st.look, 'idle', 2, cx, C.y + 172, 4, 0);   // (idle only: the win pose's particles turned into blocky specks at this size)
  text(`${(pr.look && pr.look.name) || 'Hero'}`, cx, C.y + 193, '#ffffff', 10);
  text(`Lv ${pr.lv || 1} ${className(pr.cls)}`, cx, C.y + 204, '#bfe6ff', 7);
  divider(C.y + 212);
  // POWER
  ctx.fillStyle = 'rgba(8,6,16,0.75)'; rrect(ctx, C.x + 10, C.y + 218, C.w - 20, 22, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,120,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, C.x + 10.5, C.y + 218.5, C.w - 21, 21, 6); ctx.stroke();
  text('POWER', C.x + 22, C.y + 229.5, '#e8c878', 6.5, 'left');
  goldText(powerOf(pr).toLocaleString(), C.x + C.w - 22 - goldTextW(powerOf(pr).toLocaleString(), 12) / 2, C.y + 230, 12, { glow: 'rgba(255,200,80,0.6)', spacing: 1 });
  // (TODAY fills the card's foot: unlocks.js drawHubToday)
  // ---- the MODES
  HUB_OPTS.forEach((o, i) => hubTile(o, HUB_BTN(i), m.cur === i, hubLocked(pr, o.id), now, pr));
  // (the key hint sits under the player card: the INVADE tile fills the space under the bottom row, 2026-12-04)
  text('↑↓←→ choose · Enter / click', C.x + 4, C.y + C.h + 11, '#9a917c', 6.5, 'left');
}

// ---------------------------------------------------------------- VS intro (ranked)
// (a choice of NPC or person was tried on 2026-11-20 and taken out the same day at the user's word: ranked is against NPC rivals)
function vsMenu(game) { return { type: 'vs', t: 0, rival: makeRival(game.profile) }; }
const VS_LEN = 3000;
function updateVs(game, m, dt) {
  const before = m.t; m.t += dt;
  if (before < 700 && m.t >= 700 && typeof SFX !== 'undefined') SFX.smite();
  if (before < 2350 && m.t >= 2350 && typeof SFX !== 'undefined') SFX.kill();
  if (hit('Escape')) { game.closeMenu(); return; }
  if (m.t >= VS_LEN || (m.t > 900 && hit('Enter', 'Space', 'KeyJ'))) {
    const R = m.rival;
    game.closeMenu();
    game.goArena(R.p2, true);
    game.arena.ranked = R; game.arena.cpuSkill = cpuSkillFor(R.league);
  }
}
function drawVs(game, m, now) {
  const pr = game.profile, R = m.rival, t = m.t, P = pvpOf(pr);
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const shake = t > 700 && t < 1000 ? (Math.random() - 0.5) * 8 * (1 - (t - 700) / 300) : 0;
  ctx.save(); ctx.translate(shake, shake * 0.5);
  // split background: red vs blue, divided by a slanted line of lightning
  const cut = k => VW / 2 + 40 - k * 80;
  ctx.fillStyle = '#1a0408'; ctx.fillRect(-10, -10, VW + 20, VH + 20);
  const gl = ctx.createLinearGradient(0, 0, VW / 2, 0); gl.addColorStop(0, '#5a0a14'); gl.addColorStop(1, '#c0283a');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(cut(0), -10); ctx.lineTo(cut(1), VH + 10); ctx.lineTo(-10, VH + 10); ctx.fill();
  const gr = ctx.createLinearGradient(VW / 2, 0, VW, 0); gr.addColorStop(0, '#1a4ac0'); gr.addColorStop(1, '#081a5a');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cut(0), -10); ctx.lineTo(VW + 10, -10); ctx.lineTo(VW + 10, VH + 10); ctx.lineTo(cut(1), VH + 10); ctx.fill();
  // speed lines streaming toward the centre
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, y = (i * 53) % VH, k = ((now / 400) + i * 0.17) % 1;
    const x = side < 0 ? -60 + k * (VW / 2) : VW + 60 - k * (VW / 2);
    ctx.globalAlpha = 0.25 * Math.sin(k * Math.PI); ctx.fillStyle = side < 0 ? '#ffb0a0' : '#b0d0ff';
    ctx.fillRect(x, y, 70 * side, 1.5);
  }
  ctx.restore();
  // heroes slide in from the sides
  const kL = ease(t / 600), kR = ease((t - 150) / 600);
  const leftX = -120 + kL * 280, rightX = VW + 120 - kR * 280;
  heroPedestal(pr.cls, pr.look, profileStats(pr).look, leftX, 240, 4, now, '#ff8a7a', 1, t > 2350 ? 'atk1' : 'idle');
  heroPedestal(R.p2.cls, R.p2.look, profileStats(R.p2).look, rightX, 240, 4, now, '#7fc0ff', 3, t > 2350 ? 'atk1' : 'idle');
  // name plates
  const plate = (x, align, name, sub, L, pw, col) => {
    ctx.save(); ctx.globalAlpha = clamp((t - 400) / 300, 0, 1);
    goldText(name.toUpperCase(), x, 280, 12, { spacing: 1, glow: hexA(col, 0.7) });
    text(sub, x, 294, '#ffffff', 7);
    text(`${LEAGUES[L]} League · POWER ${pw.toLocaleString()}`, x, 306, col, 7);
    ctx.restore();
  };
  plate(leftX, 'center', (pr.look && pr.look.name) || 'Hero', `Lv ${pr.lv || 1} ${className(pr.cls)}`, leagueOf(P.rp), powerOf(pr), '#ffb0a0');
  plate(rightX, 'center', R.name, `Lv ${R.p2.lv} ${className(R.p2.cls)}`, R.league, R.power, '#b0d0ff');
  // the clash: lightning down the divide and a punching VS
  if (t > 650) {
    const a = clamp(1 - (t - 650) / 1800, 0.25, 1);
    strokeLightning(cut(0), -10, cut(1), VH + 10, Math.floor(t / 90), 2.4, a, null, 4, LAYER_ELS.lightning);
    if (t < 900) { ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - 650) / 250)})`; ctx.fillRect(0, 0, VW, VH); }
    const pop = 1 + 1.4 * Math.max(0, 1 - (t - 650) / 220);
    goldText('VS', VW / 2, 150, 44 * pop, { glow: 'rgba(255,220,120,0.9)', spacing: 2 });
  }
  goldText('RANKED MATCH', VW / 2, 34, 13, { spacing: 3, glow: 'rgba(255,200,80,0.5)' });
  text(typeof rsNow === 'function' ? `${rsName(rsNow())} · Best of 3 rounds` : 'Best of 3 rounds', VW / 2, 50, '#e8e2ff', 7);
  if (t > 2350) {
    const k = clamp((t - 2350) / 200, 0, 1);
    ctx.save(); ctx.globalAlpha = k;
    goldText('FIGHT!', VW / 2, 200, 30 * (1.6 - 0.6 * k), { glow: 'rgba(255,90,60,0.9)', spacing: 3, cols: ['#ffffff', '#ffd860', '#ff5a1a', '#ffe8a0'] });
    ctx.restore();
  }
  ctx.restore();
  if (t > 900) text('Enter: skip', VW - 10, VH - 8, 'rgba(255,255,255,0.5)', 6, 'right');
}

// ---------------------------------------------------------------- match results (ranked)
function finishRanked(game, won) {
  const pr = game.profile, P = pvpOf(pr), A = game.arena, R = A.ranked;
  if (A.resolved) return; A.resolved = true;
  const from = P.rp, L0 = leagueOf(from), rewards = [];
  if (won) {
    P.wins++; P.streak++;
    const gain = 25 + Math.min(15, (P.streak - 1) * 3) + (R.power > powerOf(pr) ? 5 : 0);
    P.rp += gain;
    const coins = 2 + Math.floor(R.league / 2);
    pr.coins = (pr.coins || 0) + coins; rewards.push(`◆ +${coins} summon coins`);
    if (Math.random() < 0.45) {
      const mobs = SPECIES_IDS.filter(id => D.monsters[id]);
      const c = rwCard(mobs, Math.min(9, R.league + (Math.random() < 0.2 ? 1 : 0)));
      game.pickup({ kind: 'card', item: c }); rewards.push(`🂠 ${rankStr(c)} ${SPECIES[c.sp].name} card`);
    }
    if (Math.random() < 0.3) {
      const g = makeGear(pick(GEAR_SLOTS), Math.min(9, R.league), pr.cls);
      game.pickup({ kind: 'gear', item: g }); rewards.push(`⚔ ${RANKS[g.tier]} ${g.name}`);
    }
    game.gainExp(killExp(Math.min(9, R.league)) * 5); rewards.push('★ battle EXP');
  } else {
    P.losses++; P.streak = 0;
    P.rp = Math.max(0, P.rp - 15);
    pr.coins = (pr.coins || 0) + 1; rewards.push('◆ +1 summon coin (for your courage)');
  }
  P.best = Math.max(P.best, P.rp);
  game.toasts = [];
  game.save();
  game.openMenu({ type: 'pvpres', t: 0, won, from, to: P.rp, L0, L1: leagueOf(P.rp), rewards, rival: R });
}
function updatePvpRes(game, m, dt) {
  m.t += dt;
  if (m.t < 600) return;
  if (hit('Enter', 'Space', 'KeyJ') || clicked(VW / 2 - 150, 300, 140, 24)) { game.goHub(); game.openMenu(vsMenu(game)); }
  else if (hit('Escape') || clicked(VW / 2 + 10, 300, 140, 24)) game.goHub();
}
function drawPvpRes(game, m, now) {
  const t = m.t;
  ctx.fillStyle = 'rgba(4,2,10,0.62)'; ctx.fillRect(0, 0, VW, VH);
  // rays behind the title
  if (m.won) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(VW / 2, 82); ctx.rotate(now / 3000);
    for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); const g = ctx.createLinearGradient(0, 0, 180, 0); g.addColorStop(0, 'rgba(255,215,120,0.3)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(180, -16); ctx.lineTo(180, 16); ctx.lineTo(0, 6); ctx.fill(); }
    ctx.restore();
  }
  const pop = 1 + 0.8 * Math.max(0, 1 - t / 220);
  if (m.won) goldText('VICTORY', VW / 2, 82, 34 * pop, { glow: 'rgba(255,200,80,0.9)', spacing: 4 });
  else goldText('DEFEAT', VW / 2, 82, 34 * pop, { spacing: 4, cols: ['#e8e0e0', '#b08080', '#5a2a2a', '#c8a0a0'], glow: 'rgba(120,20,20,0.8)' });
  text(`vs ${m.rival.name} · ${LEAGUES[m.rival.league]} League`, VW / 2, 110, '#e8e2ff', 8);
  // RP counter animating from old to new
  const k = clamp((t - 500) / 1200, 0, 1), shown = Math.round(m.from + (m.to - m.from) * (1 - Math.pow(1 - k, 3)));
  const Ls = leagueOf(shown);
  leagueEmblem(VW / 2 - 104, 150, 20, Ls, now);
  goldText(`${LEAGUES[Ls].toUpperCase()} LEAGUE`, VW / 2 + 10, 140, 11, { spacing: 1 });
  rpBar(VW / 2 - 76, 152, 170, shown, now, shown);
  const d = m.to - m.from;
  text(`${shown} RP`, VW / 2 - 76, 167, '#e8e2ff', 7.5, 'left');
  text(`${d >= 0 ? '+' : ''}${d} RP`, VW / 2 + 94, 167, d >= 0 ? '#8fffb0' : '#ff8a8a', 9, 'right');
  if (m.L1 > m.L0 && k >= 1) {   // promotion burst
    const p2 = 1 + 0.5 * Math.max(0, 1 - (t - 1700) / 250);
    goldText(`PROMOTED TO ${LEAGUES[m.L1].toUpperCase()}!`, VW / 2, 192, 14 * p2, { glow: 'rgba(255,220,120,0.9)', spacing: 2 });
  } else if (m.L1 < m.L0 && k >= 1) text(`Dropped to ${LEAGUES[m.L1]} League`, VW / 2, 192, '#ff8a8a', 9);
  // rewards
  m.rewards.forEach((r, i) => {
    ctx.save(); ctx.globalAlpha = clamp((t - 900 - i * 200) / 250, 0, 1);
    const coin = r.startsWith('◆ '), s = coin ? r.slice(2) : r, y = 218 + i * 14;   // coin rewards get the coin icon instead of the ◆
    text(s, VW / 2 + (coin ? 6 : 0), y, '#ffe9a8', 8.5);
    if (coin) coinIcon(VW / 2 + 6 - textW(s, 8.5) / 2 - 8, y, 11);
    ctx.restore();
  });
  // buttons
  if (t > 600) {
    [['NEXT MATCH (Enter)', VW / 2 - 150, '#ffd23f'], ['HUB (Esc)', VW / 2 + 10, '#c9c1a8']].forEach(([s, x, c]) => {
      panel(x, 300, 140, 24, c, 'rgba(30,20,13,0.92)'); text(s, x + 70, 312, c, 8.5);
    });
  }
}

// ---------------------------------------------------------------- adventure: pick a zone
const ZONE_COLS = ['#4ab85a', '#8a5ad8', '#e8602a', '#7ad8ff'];
function zonesMenu() {
  return { type: 'zones', cur: 0, t: 0, rec: ZONES.map(Z => powerOf(randomProfile(0, Z.ranks[0]))) };
}
const ZONE_CARD = i => { const n = ZONES.length, step = Math.min(152, (VW - 32) / n); return { x: (VW - step * n) / 2 + 6 + i * step, y: 70, w: step - 12, h: 220 }; };   // (the cards share the width, however many zones)
function updateZones(game, m, dt) {
  m.t += dt;
  const k = navInput(), n = ZONES.length;
  if (k.l) m.cur = (m.cur + n - 1) % n;
  if (k.r) m.cur = (m.cur + 1) % n;
  for (let i = 0; i < n; i++) { const C = ZONE_CARD(i); if (clicked(C.x, C.y, C.w, C.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (k.back) { game.closeMenu(); return; }
  if (k.ok) { game.closeMenu(); game.goAdventure(); }
}
function drawZones(game, m, now) {
  arenaBackdrop(now, 0.7);
  goldText('ADVENTURE', VW / 2, 26, 18, { spacing: 3, glow: 'rgba(255,200,80,0.6)' });
  text('Every zone is open. Hunt cards, gear and goods, then bring your power back to the Arena.', VW / 2, 46, '#e8e2ff', 7.5);
  const my = powerOf(game.profile);
  ZONES.forEach((Z, i) => {
    const C = ZONE_CARD(i), on = m.cur === i, col = ZONE_COLS[i % ZONE_COLS.length], lift = on ? -6 : 0;
    ctx.save(); ctx.shadowColor = on ? hexA(col, 0.9) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 12 : 4) * RES;
    const g = ctx.createLinearGradient(0, C.y, 0, C.y + C.h); g.addColorStop(0, hexA(col, on ? 0.55 : 0.3)); g.addColorStop(0.5, 'rgba(24,16,10,0.95)'); g.addColorStop(1, 'rgba(6,4,12,0.98)');
    ctx.fillStyle = g; rrect(ctx, C.x, C.y + lift, C.w, C.h, 8); ctx.fill(); ctx.restore();
    ctx.strokeStyle = on ? goldFrameGrad(C.y, C.h) : hexA(col, 0.5); ctx.lineWidth = on ? 1.5 : 1; rrect(ctx, C.x + 0.5, C.y + lift + 0.5, C.w - 1, C.h - 1, 8); ctx.stroke();
    // a monster of the zone, big
    const sp = (Z.cardMob && D.monsters[Z.cardMob] && Z.cardMob) || Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];   // (a zone may name its own: the desert's Sun Guardian)
    if (sp) { ctx.save(); ctx.beginPath(); rrect(ctx, C.x + 6, C.y + lift + 30, C.w - 12, 80, 6); ctx.clip(); monsterPreview(sp, C.x + 20, C.y + lift + 34, C.w - 40, 76, Z.ranks[1], now); ctx.restore(); }
    goldText(Z.name.toUpperCase(), C.x + C.w / 2, C.y + lift + 16, 9.5, { spacing: 1, room: C.w - 8, glow: hexA(col, 0.6) });
    text(`Ranks ${RANKS[Z.ranks[0]]} – ${RANKS[Z.ranks[1]]}`, C.x + C.w / 2, C.y + lift + 124, rankColor(Z.ranks[1], now), 8);
    const rp = m.rec[i], ok = my >= rp * 0.8;
    textIn(C.w - 8, `Recommended power ${rp.toLocaleString()}`, C.x + C.w / 2, C.y + lift + 140, ok ? '#8fffb0' : '#ff8a8a', 6.8);
    wrap(ZONE_TAG[i] || Z.desc, C.w - 16, 6.8).slice(0, 3).forEach((ln, j) => text(ln, C.x + C.w / 2, C.y + lift + 160 + j * 10, '#c9c1a8', 6.8, 'center', false));
    textIn(C.w - 8, `${zoneRegions(i).length} areas · ${typeof DESERT !== 'undefined' && i === DESERT.zone ? 'the Sun Temple' : 'Guardian boss'}`, C.x + C.w / 2, C.y + lift + C.h - 28, '#e8c878', 6.8);
    if (on) text('▶ ENTER', C.x + C.w / 2, C.y + lift + C.h - 12, '#ffd23f', 8.5);
  });
  text(`Your power: ${my.toLocaleString()}   ·   ←→ choose · Enter: go · Esc: back · in the Wilds press H to return to the Hub`, VW / 2, VH - 14, '#c9c1a8', 7);
}

// ---------------------------------------------------------------- adventure: the pause menu (Esc, or the ☰ Menu button)
const PAUSE_OPTS = [
  { id: 'resume', title: 'RESUME', sub: 'Back to the hunt', col: '#8fffb0' },
  { id: 'inv', title: 'INVENTORY', sub: 'Cards, gear, stats and Layer', col: '#e0b0ff' },
  { id: 'hub', title: 'RETURN TO MAIN MENU', sub: 'Back to the Arena hub (progress is saved)', col: '#ffd23f' },
  { id: 'quit', title: 'SAVE & EXIT', sub: 'Back to the title screen', col: '#c9c1a8' },
];
// (H8, 2026-11-27: the rows also reach down to just above the footer, so ten rows are 21 px tall and their 7 px lines fit)
// (2026-12-22, raid update item 6, the user's pick B: "pause screen words packed too tightly". One column of single-line rows
// on the left, the chosen row's description in a box on the right with THIS WEEK under it; the footer sits clear of a phone's
// touch key chips. PAUSE_BTN(-1) is still a box just above the first row, as other files expect.)
const PAUSE_L = { top: 56, foot: 36, w: 220, gap: 3, box: { w: 176, h: 58 } };
const PAUSE_BTN = i => { const L = PAUSE_L, g = Math.min(26, (VH - L.foot - L.top) / Math.max(1, PAUSE_OPTS.length)); return { x: Math.round(VW / 2 - L.w / 2 - 70), y: L.top + i * g, w: L.w, h: Math.min(22, g - L.gap) }; };   // (closer together, and starting higher, as other files add options, so the list always fits above the footer)
const MENU_CORNER = { x: VW - 72, y: VH - 20, w: 66, h: 15 };
function pauseMenu() { return { type: 'pause', cur: 0, t: 0, confirm: null }; }
function updatePause(game, m, dt) {
  m.t += dt;
  const k = navInput(), n = PAUSE_OPTS.length, w = game.world, inside = w && (w.cave || w.rift);
  if (k.u) { m.cur = (m.cur + n - 1) % n; m.confirm = null; }
  if (k.d) { m.cur = (m.cur + 1) % n; m.confirm = null; }
  for (let i = 0; i < n; i++) { const B = PAUSE_BTN(i); if (clicked(B.x, B.y, B.w, B.h)) { if (m.cur === i) k.ok = true; else m.confirm = null; m.cur = i; } }
  if (k.back && m.t > 120) { game.closeMenu(); return; }
  if (!k.ok) return;
  const id = PAUSE_OPTS[m.cur].id;
  // leaving from inside a black hole or rift forfeits it: ask once
  if (inside && ['hub', 'quit'].includes(id) && m.confirm !== id) { m.confirm = id; return; }
  if (id === 'resume') game.closeMenu();
  else if (id === 'inv') game.openMenu(inventoryMenu(game));
  else if (id === 'hub') { if (leadingBlocks(game)) return; game.closeMenu(); game.goHub(); }
  else if (id === 'quit') { const pr = game.profile; game.save(); game.saved = pr; game.backToTitle(); }
}
const PAUSE_ICONS = { resume: '▶', inv: '❖', hub: '⌂', quit: '◀', settings: '⚙', guide: '✎', unlocks: '✧', album: '▣' };
function drawPause(game, m, now) {
  ctx.fillStyle = 'rgba(14,8,4,0.86)'; ctx.fillRect(0, 0, VW, VH);
  goldText('PAUSED', VW / 2, 24, 20, { spacing: 4, glow: 'rgba(255,200,80,0.6)' });
  const w = game.world, pr = game.profile;
  text(`${w && w.name ? w.name : 'Adventure'}${pr ? `  ·  Played today ${fmtShort(playTodayMs(pr))}  ·  in all ${fmtPlay(pr.playMs || 0)}` : ''}`, VW / 2, 44, '#f0e6d0', 7.5);   // (played: journey.js)
  PAUSE_OPTS.forEach((o, i) => {
    const B = PAUSE_BTN(i), sel = i === m.cur, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h, y = B.y;
    // (dressed like the hub's tiles: dark glass, a wash of the row's colour, a glassy bevel, and an icon)
    ctx.save(); ctx.shadowColor = sel || hov ? hexA(o.col, 0.7) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (sel || hov ? 8 : 3) * RES;
    const g = ctx.createLinearGradient(0, y, 0, y + B.h); g.addColorStop(0, sel ? 'rgba(70,46,24,0.97)' : 'rgba(38,25,16,0.93)'); g.addColorStop(1, sel ? 'rgba(34,22,12,0.95)' : 'rgba(18,11,7,0.92)');
    ctx.fillStyle = g; rrect(ctx, B.x, y, B.w, B.h, 4); ctx.fill(); ctx.restore();
    const wg = ctx.createLinearGradient(B.x, 0, B.x + B.w * 0.6, 0); wg.addColorStop(0, hexA(o.col, sel ? 0.24 : 0.07)); wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg; rrect(ctx, B.x, y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = sel ? hexA(o.col, 0.95) : hov ? 'rgba(255,215,120,0.6)' : 'rgba(200,170,110,0.3)'; ctx.lineWidth = sel ? 1.2 : 0.7; rrect(ctx, B.x + 0.5, y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    { const bv = ctx.createLinearGradient(0, y + 2, 0, y + 7); bv.addColorStop(0, 'rgba(255,255,255,0.08)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(B.x + 3, y + 2, B.w - 6, 5); }
    if (sel) {   // a slow light sweep across the chosen row
      ctx.save(); rrect(ctx, B.x, y, B.w, B.h, 4); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const k = ((now / 1800) % 1.4) - 0.2, sx = B.x + k * B.w, sg = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,240,200,0.13)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(B.x, y, B.w, B.h); ctx.restore();
    }
    const warn = m.confirm === o.id, cy = y + B.h / 2, ts = B.h < 16 ? 8 : 9;
    text(PAUSE_ICONS[o.id] || '✦', B.x + 13, cy, sel ? o.col : hexA(o.col, 0.75), 10);
    if (warn) headText('PRESS AGAIN TO LEAVE', B.x + 28, cy, '#ff9a8a', ts, 'left');
    else if (sel) goldText(o.title, B.x + 28 + goldTextW(o.title, ts) / 2, cy, ts, { spacing: 1, glow: hexA(o.col, 0.6) });
    else headText(o.title, B.x + 28, cy, '#f4ecd8', ts, 'left');
  });
  // the chosen row, said in full in the box on the right; THIS WEEK under it
  const o = PAUSE_OPTS[m.cur], B0 = PAUSE_BTN(0), bx = B0.x + B0.w + 14, by = B0.y, BX = PAUSE_L.box;
  if (o) {
    const warn = m.confirm === o.id, col = warn ? '#ff9a8a' : o.col;
    ctx.fillStyle = 'rgba(30,20,13,0.94)'; rrect(ctx, bx, by, BX.w, BX.h, 6); ctx.fill();
    ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 0.9; rrect(ctx, bx + 0.5, by + 0.5, BX.w - 1, BX.h - 1, 6); ctx.stroke();
    text(warn ? 'PRESS AGAIN TO LEAVE' : o.title, bx + 10, by + 13, col, 9, 'left');
    const sub = warn ? (w && w.cave ? 'The black hole and its boss will be lost.' : 'The rift will be lost.') : o.sub;
    wrap(sub, BX.w - 20, 7.5).slice(0, 3).forEach((ln, i) => text(ln, bx + 10, by + 29 + i * 11, '#f0e6d2', 7.5, 'left'));
  }
  if (pr && typeof drawWeekStrip === 'function') drawWeekStrip(pr, bx + (BX.w - 150) / 2, by + BX.h + 10);   // (journey.js)
  text('↑↓ choose · Enter select · Esc resume', VW / 2, VH - 24, '#c9c1a8', 7);
}
// the little ☰ Menu button in the corner of the adventure screen
function drawMenuCorner(now) {
  const B = MENU_CORNER, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  // (in the keycap style of the hint strip: a soft pill, ☰ Menu, and a gold-edged Esc keycap; brighter under the mouse)
  ctx.fillStyle = hov ? 'rgba(62,41,26,0.9)' : 'rgba(22,15,9,0.55)'; rrect(ctx, B.x, B.y, B.w, B.h, B.h / 2); ctx.fill();
  if (hov) { ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, B.h / 2); ctx.stroke(); }
  text('☰ Menu', B.x + 6, B.y + B.h / 2 + 0.4, hov ? '#ffd23f' : '#e8e2cf', 6.5, 'left');
  const kw = textW('Esc', 6) + 7, kx = B.x + B.w - kw - 3, ky = B.y + B.h / 2 - 5, g = ctx.createLinearGradient(0, ky, 0, ky + 10);
  g.addColorStop(0, 'rgba(70,56,96,0.98)'); g.addColorStop(1, 'rgba(44,29,18,0.98)'); ctx.fillStyle = g; rrect(ctx, kx, ky, kw, 10, 2.5); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.85)'; ctx.lineWidth = 0.6; rrect(ctx, kx + 0.3, ky + 0.3, kw - 0.6, 9.4, 2.5); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(kx + 1.5, ky + 1, kw - 3, 0.7);
  text('Esc', kx + kw / 2, ky + 5.3, '#ffe9a8', 6);
}

;
// ==== js/training.js ====
'use strict';
// TRAINING (in place of the old two-player Versus): you in the coliseum against a straw training dummy that cannot be
// beaten. Its health refills the moment a blow lands, it never moves or fights back, and it rocks when it is struck.
// A board in the corner keeps score: total damage, the biggest hit, the last hit and damage per second over the last
// five seconds. Esc goes back to the hub.
const TRAIN = { window: 5000, hp: 999999, lv: 1 };
// DRILLS (Y, or a click on the board, picks one): the dummy can also practise the newer fights with you.
//   SHIELD  it keeps a shield up toward you (foeguard.js): flank it, or wear the guard down to a GUARD BROKEN; the board counts breaks
//   CHARGE  every few seconds it charges you down a red lane (foecharge.js): dash into it as it lands for a PERFECT DODGE (guard.js);
//           its blow is a feather's, and the board counts your perfect dodges
//   PARRY   every couple of seconds it throws a slow bolt at you, a "!" first: hold block to deflect it, or block just as it lands
//           for a PERFECT PARRY that sends it back at the dummy; the board counts your parries
const DRILLS = [{ id: 'free', name: 'FREE HITS' }, { id: 'shield', name: 'SHIELD' }, { id: 'charge', name: 'CHARGE' }, { id: 'parry', name: 'PARRY' }];
const DRILL = { boltEvery: 2200, boltWarn: 450, boltSpeed: 120, turn: 700, chargeEvery: 2600, wind: 650, dash: 300, over: 30, back: 260 };
function makeTrainingArena(game) {
  const w = makeArena(game, game.profile, game.profile, false);
  const old = w.p2; w.actors = w.actors.filter(a => a !== old && a.owner !== old);
  const at = ARENA_START[1], d = makeMonster('016', 0, at.x, at.y);
  Object.assign(d, { dummy: true, lv: TRAIN.lv, label: `Training Dummy Lv ${TRAIN.lv}`, heavy: true, scale: 1, home: { x: at.x, y: at.y }, dir: 3, drawSelf: drawTrainingDummy, h: 34 });
  d.maxHp = d.hp = TRAIN.hp; d.atk = 0; d.def = 0;
  d.passives = {}; d.plist = []; d.shield = 0;   // (no passives: the monster it is built from has BARRIER, a 60,000 shield off its huge HP that soaked every blow and kept the board at 0)
  w.actors.push(d); w.p2 = d; w.cpu = false;
  w.train = { total: 0, best: 0, last: 0, hits: [], t0: 0, drill: 0, breaks: 0, dodges: 0, chargeT: DRILL.chargeEvery };
  return w;
}
// a blow on the dummy: counted, and its health is full again (combat.js dealDamage)
function dummyHit(world, def, dmg) {
  def.hp = def.maxHp; def.wob = 420;
  const T0 = world.train; if (!T0) return;
  const now = performance.now(); T0.total += dmg; T0.last = dmg; T0.best = Math.max(T0.best, dmg); T0.hits.push([now, dmg]);
}
// each frame: the dummy stays planted on its spot and comes straight back up
function trainingTick(w, dt) {
  const d = w.p2; if (!d || !d.dummy) return;
  const T0 = w.train, p = w.player;
  if (T0 && (hit('KeyY') || T0.pick)) { T0.pick = false; T0.drill = (T0.drill + 1) % DRILLS.length; d.fgUp = 0; d.fgBroken = 0; d.fcCharge = null; d.fcBack = false; T0.chargeT = DRILL.chargeEvery; T0.boltT = DRILL.boltEvery; T0.parry0 = titleStat(GAME.profile, 'parries'); }
  const drill = T0 ? DRILLS[T0.drill].id : 'free';
  if (drill === 'charge' && drillCharge(w, d, p, dt)) { d.hp = d.maxHp; d.wob = Math.max(0, (d.wob || 0) - dt); return; }   // (off its spot while it charges)
  d.x = d.home.x; d.y = d.home.y; d.z = 0; d.vx = d.vy = 0; d.hp = d.maxHp; d.dead = false;
  if (d.state !== 'free') { d.state = 'free'; d.stun = 0; }
  d.wob = Math.max(0, (d.wob || 0) - dt);
  if (drill === 'parry') {   // a slow bolt at you every couple of seconds; your parries are counted from your own parry stat
    const was = T0.boltT; T0.boltT = (T0.boltT ?? DRILL.boltEvery) - dt;
    if (was > DRILL.boltWarn && T0.boltT <= DRILL.boltWarn) floatText(w, d.x, d.y - 56, '!', '#9fd8ff', 12);
    if (T0.boltT <= 0) {
      T0.boltT = DRILL.boltEvery; const a = Math.atan2(p.y - d.y, p.x - d.x);
      w.projs.push({ owner: d, team: d.team, x: d.x + Math.cos(a) * 12, y: d.y, z: 14, vx: Math.cos(a) * DRILL.boltSpeed, vy: Math.sin(a) * DRILL.boltSpeed,
        life: 2600, r: 8, opts: { base: 1, spell: true, el: 'lightning', push: 20 }, hit: new Set(), sp: null, el: 'lightning', t: 0, pierce: false, orb: true });
    }
    T0.parries = titleStat(GAME.profile, 'parries') - (T0.parry0 || 0);
  }
  if (drill === 'shield') {   // the shield faces you; once broken it is back up after a moment, whole
    if ((d.fgTurnT = (d.fgTurnT || 0) - dt) <= 0) { d.fgTurnT = DRILL.turn; d.dir = dirTo(p.x - d.x, p.y - d.y); }   // (it turns to you only now and then: a quick dash round it finds the open side)
    if (d.fgBroken > 0) { if (!d.fgCounted) { d.fgCounted = true; T0.breaks++; } d.fgBroken -= dt; }   // (broken: counted once, back up when it wears off)
    else { d.fgCounted = false; if (!(d.fgUp > 0)) d.fgSt = FOEGUARD.st; d.fgUp = 1000; }
  }
}
// the CHARGE drill: wind up behind a lane, lunge through where you stood, then walk back to its spot. True = it is off its spot.
function drillCharge(w, d, p, dt) {
  const C = d.fcCharge, T0 = w.train;
  if (d.fcBack) {   // walking home
    const dx = d.home.x - d.x, dy = d.home.y - d.y, n = Math.hypot(dx, dy);
    if (n < 3) { d.fcBack = false; return false; }
    const s = Math.min(n, DRILL.back * dt / 1000); d.x += dx / n * s; d.y += dy / n * s; return true;
  }
  if (C) {
    C.t -= dt;
    if (C.wind) { d.dir = dirTo(C.dx, C.dy); if (C.t <= 0) { C.wind = false; C.t = DRILL.dash; } return false; }
    const step = C.len / DRILL.dash * dt; d.x += C.dx * step; d.y += C.dy * step;
    if (!C.hit && !p.dead && Math.hypot(p.x - d.x, (p.y - d.y) * 1.4) < FCHARGE.w + 6) {
      C.hit = true; const pd = p.pdodge;
      dealDamage(w, d, p, { base: 1, melee: true, push: 150, pop: 120, charge: true });
      if (p.pdodge && !pd) T0.dodges++;
    }
    if (C.t <= 0) { d.fcCharge = null; d.fcBack = true; T0.chargeT = DRILL.chargeEvery; }
    return true;
  }
  if ((T0.chargeT -= dt) > 0) return false;
  const dx = p.x - d.home.x, dy = p.y - d.home.y, n = Math.hypot(dx, dy) || 1;
  d.fcCharge = { wind: true, t: DRILL.wind, dx: dx / n, dy: dy / n, len: n + DRILL.over };
  floatText(w, d.x, d.y - 54, '!', '#ff6a4a', 12);
  return false;
}
// a pixel straw dummy: a post in the sand, a crossbar for arms, a straw-wrapped body tied with rope, a stitched sack head,
// and a red target on its chest; it rocks back when struck
function drawTrainingDummy(a, now) {
  const k = (a.wob || 0) / 420, rock = Math.sin(now / 45) * k * 0.22;
  ctx.save(); ctx.translate(Math.round(a.x), Math.round(a.y)); ctx.rotate(rock); ctx.imageSmoothingEnabled = false;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  R(-2, -14, 4, 14, '#6a4224'); R(-2, -14, 1, 14, '#8a5a32');                         // the post
  R(-14, -27, 28, 3, '#6a4224'); R(-14, -27, 28, 1, '#8a5a32');                       // the crossbar
  R(-16, -28, 4, 6, '#d8b060'); R(12, -28, 4, 6, '#d8b060');                           // straw tufts at its hands
  R(-8, -32, 16, 20, '#c89848'); R(-8, -32, 2, 20, '#e0b860'); R(6, -32, 2, 20, '#a07830');   // the straw body
  for (const y of [-29, -23, -17]) R(-8, y, 16, 1, '#a07830');
  R(-8, -20, 16, 2, '#7a4a20');                                                        // rope round the middle
  R(-4, -28, 8, 8, '#f4ecd8'); R(-3, -27, 6, 6, '#d83a3a'); R(-2, -26, 4, 4, '#f4ecd8'); R(-1, -25, 2, 2, '#d83a3a');   // the target
  R(-6, -42, 12, 10, '#d8c8a0'); R(-6, -42, 12, 2, '#e8dcc0'); R(5, -41, 1, 9, '#b0a080');   // the sack head
  R(-3, -38, 2, 2, '#3a2410'); R(2, -38, 2, 2, '#3a2410'); R(-3, -35, 7, 1, '#3a2410');      // stitched face
  R(-7, -32, 14, 2, '#7a4a20');                                                        // tied at the neck
  ctx.restore();
  text(a.label, Math.round(a.x), Math.round(a.y) - 50, '#ffe9a8', 6.5);
  if (a.fgUp > 0 && typeof drawFoeGuard === 'function') drawFoeGuard(a, a.y - 8, now);   // the SHIELD drill's shield   // its name and level over its head
}
// the score board, in place of the second fighter's HUD
function drawTrainingPanel(w, now) {
  const T0 = w.train; if (!T0) return;
  T0.hits = T0.hits.filter(h => now - h[0] < TRAIN.window);
  const dps = T0.hits.length ? T0.hits.reduce((s, h) => s + h[1], 0) / (TRAIN.window / 1000) : 0;
  const x = VW - 172, y = 8, W = 164, H = 88, drill = DRILLS[T0.drill || 0];
  if (clicked(x, y, W, H)) T0.pick = true;
  ctx.fillStyle = 'rgba(10,6,18,0.82)'; rrect(ctx, x, y, W, H, 6); ctx.fill(); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText(`TRAINING DUMMY · LV ${TRAIN.lv}`, x + W / 2, y + 10, 8.5, { spacing: 1 });
  const row = (lab, val, yy, col) => { text(lab, x + 10, yy, '#a8a0b8', 7, 'left'); text(val, x + W - 10, yy, col, 8, 'right'); };
  row('Damage per second', String(Math.round(dps)), y + 24, '#ffd23f');
  row('Last hit', String(T0.last), y + 35, '#ffffff');
  row('Biggest hit', String(T0.best), y + 46, '#ff9a7a');
  row('Total', String(T0.total), y + 57, '#8fffd0');
  row(`Drill: ${drill.name}`, drill.id === 'shield' ? `${T0.breaks} breaks` : drill.id === 'charge' ? `${T0.dodges} perfect` : drill.id === 'parry' ? `${T0.parries || 0} parries` : drill.id === 'react' ? `${T0.reacts || 0} reactions` : drill.id === 'chains' ? `${T0.chainsDone || 0} finishes` : '—', y + 70, '#9fd8ff');
  text('Y or click: next drill', x + W / 2, y + 81, 'rgba(255,233,168,0.6)', 6);
  trainHint(x + W / 2, y + H + 9, GAME.tryBack ? 'Esc: back to where you were' : 'I: bag and cards · Esc: back to the hub');   // (tryBack: trying an Arcana from the book, arcanabook.js)
}

// ---------------------------------------------------------------- PRACTICE (2026-12-05)
// The user: "a normal practice mode ... hitting the dummy to see how cards work". The Training Hall's first tab starts the
// plain dummy with T0.practice = 'free' (MP full and no cooldowns, every frame) or 'real' (MP and cooldowns as in a fight).
// The board shows what each card did: every cast is logged (TPRAC.cast), and every blow on the dummy is credited to the card
// it came from. A spell's blow goes to the latest cast of the same element in the last few seconds, else the latest cast; a
// plain blow goes to Attacks, and a parried bolt sent back to Reflected. The level card casts here too
// (lvslot.js, levelcast.js). Y clears the board; Esc goes back to the hall.
// (lv: true while the level slot's own castSpell runs)
const TPRAC = { recent: 4000, rows: 4, cur: null, lv: false };
const tpOn = w => !!(w && w.train && w.train.practice);
function tpReset(T0) { Object.assign(T0, { total: 0, best: 0, last: 0, hits: [], cards: {}, casts: [], lastCard: null }); }
// a cast to remember: its name, slot key and element (the level slot logs its own, from lvslot.js lvCast, as some level cards
// fire their own code instead of castSpell)
function tpLog(world, sp, key) {
  const T0 = world && world.train; if (!T0 || !T0.practice || !sp) return;
  const name = sp.name || 'Spell', cards = T0.cards = T0.cards || {};
  const C = cards[name] = cards[name] || { name, key, el: sp.el, casts: 0, dmg: 0, n: 0 };
  if (key) C.key = key; C.casts++;
  (T0.casts = T0.casts || []).push({ name, el: sp.el, t: performance.now(), lv: key === '4' }); if (T0.casts.length > 12) T0.casts.shift();
}
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const T0 = world && world.train;
    if (T0 && T0.practice && a === world.player && sp && !sp.echoed && !TPRAC.lv) {
      // (the level card's own castSpell is already logged by its slot)
      const lc = typeof lvCard === 'function' && lvCard(GAME.profile), lvName = lc && typeof cardSpell === 'function' ? cardSpell(lc).name : null;
      if (!(lvName && sp.name === lvName)) tpLog(world, sp, a.castSlot != null ? ['Q', 'E', 'R'][a.castSlot] || '' : '');
    }
    return base(world, a, sp, ...rest);
  };
}
// free practice: the MP a cast needs is there at the moment of casting (MP is held to its bar each frame, and some cards,
// the goddesses' eclipses among them, cost more than a young hero's whole bar)
function tpTopUp(world, a, sp) { if (world && world.train && world.train.practice === 'free' && a === world.player && sp) a.mp = Math.max(a.mp, sp.mp || 0); }
{
  const base = trySpells;
  trySpells = (world, a, input, ...rest) => {
    if (world && world.train && world.train.practice === 'free' && input && input.spell) for (let i = 0; i < 3; i++) if (input.spell[i]) tpTopUp(world, a, a.spells && a.spells[i]);
    return base(world, a, input, ...rest);
  };
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts, ...rest) => {
    if (!(def && def.dummy && tpOn(world))) return base(world, att, def, opts, ...rest);
    const was = TPRAC.cur; TPRAC.cur = { att, opts: opts || {} };
    try { return base(world, att, def, opts, ...rest); } finally { TPRAC.cur = was; }
  };
}
// which card a blow on the dummy came from
function tpCredit(world, dmg) {
  const T0 = world.train, H = TPRAC.cur, o = (H && H.opts) || {}, now = performance.now(), cards = T0.cards = T0.cards || {};
  let name;
  if (o.reflected) name = 'Reflected';
  else {
    // a spell's blow: the latest cast of its element, else the latest cast; a blow that is not a plain melee one, just after a
    // level card's cast, is that card's own effect (its stars, gates, slam)
    const R = (T0.casts || []).filter(c => now - c.t < TPRAC.recent), lv = [...R].reverse().find(c => c.lv);
    if (o.spell) { const pick = [...R].reverse().find(c => c.el === o.el) || R[R.length - 1]; name = pick ? pick.name : 'Other spells'; }
    else if (!o.melee && lv) name = lv.name;
    else name = 'Attacks';
  }
  const C = cards[name] = cards[name] || { name, key: '', el: o.el, casts: 0, dmg: 0, n: 0 };
  C.dmg += dmg; C.n++;
  if (name !== 'Attacks' && name !== 'Reflected') T0.lastCard = { name, el: C.el, dmg, t: now };
}
{
  const base = dummyHit;
  dummyHit = (world, def, dmg) => { base(world, def, dmg); if (tpOn(world)) tpCredit(world, dmg); };
}
{
  const base = trainingTick;
  trainingTick = (w, dt) => {
    const T0 = w.train;
    if (!T0 || !T0.practice) return base(w, dt);
    // Y clears the board here (the drills stay on the DUMMY tab)
    if (hit('KeyY') || T0.pick) { consume('KeyY'); T0.pick = false; tpReset(T0); }
    T0.drill = 0;
    if (T0.practice === 'free') {
      // MP full, and never short of the dearest card's cost (a young hero's cards can cost more than their whole MP bar)
      const p = w.player;
      if (p) {
        const lc = typeof lvCard === 'function' && lvCard(GAME.profile), costs = [...(p.spells || []), lc && cardSpell(lc)].filter(Boolean).map(sp => sp.mp || 0);
        p.mp = Math.max(p.maxMp, ...costs); if (p.cds) for (let i = 0; i < p.cds.length; i++) p.cds[i] = 0;
      }
      if (typeof LV === 'object') LV.readyAt = 0;
    }
    return base(w, dt);
  };
}
{
  const base = drawTrainingPanel;
  drawTrainingPanel = (w, now) => {
    const T0 = w.train; if (!T0 || !T0.practice) return base(w, now);
    T0.hits = T0.hits.filter(h => now - h[0] < TRAIN.window);
    const dps = T0.hits.length ? T0.hits.reduce((s, h) => s + h[1], 0) / (TRAIN.window / 1000) : 0;
    const list = Object.values(T0.cards || {}).filter(c => c.dmg > 0 || c.casts > 0).sort((a, b) => b.dmg - a.dmg).slice(0, TPRAC.rows);
    const x = VW - 172, y = 8, W = 164, H = 76 + Math.max(1, list.length) * 10;
    if (clicked(x, y, W, H)) T0.pick = true;
    ctx.fillStyle = 'rgba(10,6,18,0.82)'; rrect(ctx, x, y, W, H, 6); ctx.fill(); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText(T0.practice === 'free' ? 'PRACTICE · FREE MP' : 'PRACTICE · REAL RULES', x + W / 2, y + 10, 8.5, { spacing: 1 });
    const fmt = n => Math.round(n).toLocaleString('en-US');
    const row = (lab, val, yy, col, lc) => { text(lab, x + 10, yy, lc || '#a8a0b8', 7, 'left'); text(val, x + W - 10, yy, col, 7.5, 'right'); };
    row('Damage per second', fmt(dps), y + 24, '#ffd23f');
    row('Total', fmt(T0.total), y + 35, '#8fffd0');
    const L = T0.lastCard;
    text('LAST CARD', x + 10, y + 48, '#9fd8ff', 7, 'left');
    text(L ? `${L.name} · ${L.el || ''} · ${fmt(L.dmg)}`.replace(' ·  ·', ' ·') : 'none yet', x + W - 10, y + 48, L ? ((ELEMENTS[L.el] || {}).col || '#ffffff') : 'rgba(255,255,255,0.55)', 7, 'right');
    text('BY CARD', x + 10, y + 60, '#9fd8ff', 7, 'left');
    if (!list.length) text('nothing yet', x + W - 10, y + 71, 'rgba(255,255,255,0.55)', 7, 'right');
    list.forEach((c, i) => {
      const lab = c.key ? `${c.key}  ${c.name}` : c.name, val = c.name === 'Attacks' || c.name === 'Reflected' ? `${c.n} hits · ${fmt(c.dmg)}` : `${c.casts} cast${c.casts === 1 ? '' : 's'} · ${fmt(c.dmg)}`;
      row(lab.length > 22 ? lab.slice(0, 21) + '…' : lab, val, y + 71 + i * 10, '#ffe9a8', '#e8e0f0');
    });
    text('Y or click: clear the board', x + W / 2, y + H - 5, 'rgba(255,233,168,0.6)', 6);
    trainHint(x + W / 2, y + H + 9, GAME.tryBack ? 'Esc: back to where you were' : 'I: bag and cards · Esc: Training Hall');
  };
}
// the keys, on a dark plate under the board (2026-12-28; along the bottom edge before, where the card bar and the crowd hid them). A phone has buttons
function trainHint(x, y, s) {
  if (typeof TOUCH !== 'undefined' && TOUCH.on) return; const w = Math.max(160, textW(s, 7) + 12);
  ctx.fillStyle = 'rgba(30,20,13,0.78)'; rrect(ctx, x - w / 2, y - 6, w, 13, 4); ctx.fill(); text(s, x, y + 0.5, '#f4ead0', 7);
}

;
// ==== js/trainreact.js ====
'use strict';
// THE REACTIONS DRILL at the training dummy (training.js; Y or a click picks the next drill): the dummy wears one status at a
// time, frozen, burning, poisoned, then cracked, changing every TRAIN_REACT.every ms with a small word over it, so you can practise the
// element reactions (elemreact.js) on it: fire or earth on frozen (Thaw, Shatter), ice or wind on burning (Steam, Wildfire),
// fire or wind on poisoned (Blight, Miasma), fire on cracked (Magma). The panel counts the reactions you set off in it (from your own reactions stat).
const TRAIN_REACT = { every: 4000, cycle: [['freeze', 'FROZEN · fire, earth', '#9fe8ff'], ['burn', 'BURNING · ice, lightning, wind', '#ff9a5a'], ['poison', 'POISONED · fire, wind', '#a8e070'], ['crack', 'CRACKED · fire', '#d8a060']] };   // (each word names the elements that react with it)
DRILLS.push({ id: 'react', name: 'REACTIONS' });
{
  const tt = trainingTick;
  trainingTick = (w, dt) => {
    const r = tt(w, dt), d = w.p2, T0 = w.train;
    if (!d || !d.dummy || !T0) return r;
    if (DRILLS[T0.drill].id !== 'react') { if (T0.reactOn) { T0.reactOn = false; d.status = {}; } return r; }
    if (!T0.reactOn) { T0.reactOn = true; T0.react0 = titleStat(GAME.profile, 'reactions'); T0.reactT = 0; T0.reactI = -1; }
    if ((T0.reactT -= dt) <= 0) {   // the next status
      T0.reactT = TRAIN_REACT.every; T0.reactI = (T0.reactI + 1) % TRAIN_REACT.cycle.length;
      const [k, word, col] = TRAIN_REACT.cycle[T0.reactI]; d.status = {};
      d.status[k] = k === 'freeze' || k === 'crack' ? TRAIN_REACT.every : { t: TRAIN_REACT.every, dps: 0 };
      floatText(w, d.x, d.y - 68, word, col, 8);   // (above its name plate)
    }
    T0.reacts = titleStat(GAME.profile, 'reactions') - (T0.react0 || 0);
    return r;
  };
}
// The arena (training and duels) draws its own HUD and never reaches drawTitleFx, where the reaction chips are drawn in the
// world (elemreact.js); so they are drawn here, once a frame, after the left-hand HUD.
{
  const dh = drawHUD;
  drawHUD = (a, side, now, label) => { const r = dh(a, side, now, label); if (side === 0 && window.GAME && GAME.scene === 'arena') { if (typeof drawReactIcons === 'function') drawReactIcons(GAME, now); if (GAME.arena && GAME.arena.training && typeof drawAimMark === 'function') drawAimMark(GAME, now); } return r; };   // (and the aim mark at the dummy, aimmark.js)
}
// THE CHAINS DRILL: the dummy just stands there while you practise card chains (cardchain.js); the panel counts the chain
// finishes you land in it (from your own chainFinish stat).
DRILLS.push({ id: 'chains', name: 'CHAINS' });
{
  const tt = trainingTick;
  trainingTick = (w, dt) => {
    const r = tt(w, dt), T0 = w.train; if (!T0) return r;
    if (DRILLS[T0.drill].id !== 'chains') { T0.chainOn = false; return r; }
    if (!T0.chainOn) { T0.chainOn = true; T0.chain0 = titleStat(GAME.profile, 'chainFinish'); }
    T0.chainsDone = titleStat(GAME.profile, 'chainFinish') - (T0.chain0 || 0);
    return r;
  };
}

;
// ==== js/buffbar.js ====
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

;
// ==== js/dev.js ====
'use strict';
// DEVELOPER PRIVILEGES — only for OmegaKingX (the Brawler hero). A ⚙ DEV button sits beside the ☰ Menu button
// (or press ` ), opening a panel: teleport to any area (towns, safe points, every road area and its Heights / Depths),
// and toggles and gifts: god mode, double speed, no hunger, heal, gold, coins, levels, the clock, clearing monsters,
// cards, unlocking every waystone, the next season day, auto hatch, an auto-filling Season bar. The toggles live on the profile (pr.dev) so they carry over a save; the hooks are
// devTick (each world frame), speedOf (combat.js) and dealDamage (combat.js).
// THIS PC ONLY (2026-11-27, the user chose it): the name alone used to open the panel anywhere, the website and the phone app
// included. Now it opens only when the game is served from this computer or the home network (localhost, 127.x, 10.x,
// 192.168.x, 172.16-31.x), never in the Android app or on the website.
const DEV_HOST = (() => {
  try {
    if (window.Capacitor && (typeof Capacitor.isNativePlatform !== 'function' || Capacitor.isNativePlatform())) return false;
    const h = location.hostname; return h === 'localhost' || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  } catch (e) { return false; }
})();
const isDev = pr => !!(DEV_HOST && pr && CLASSES[pr.cls] && CLASSES[pr.cls].name === 'OmegaKingX');
// a hero that has ever had the dev panel (its flags live on pr.dev) is kept off the online ranking and market
const devHero = pr => !!(pr && (pr.dev || (CLASSES[pr.cls] && CLASSES[pr.cls].name === 'OmegaKingX')));
// NEXT REAL DAY: the game's real-time clock runs ahead of the computer's by pr.dev.clockMs, read from the profile so it holds
// from the first frame. Everything on the real calendar follows: attendance, the season, crops, daily contracts, coins.
const realClock = Date.now.bind(Date);
Date.now = () => realClock() + ((DEV_HOST && window.GAME && GAME.profile && GAME.profile.dev && GAME.profile.dev.clockMs) || 0);
const DEV_BTN = { x: VW - 62 - 52, y: VH - 20, w: 48, h: 15 };
const DEV = { acts: { x: 360, y: 62, w: 232, h: 240 }, panel: { x: 30, y: 26, w: 580, h: 310 }, list: { x: 42, y: 62, w: 300, h: 256, row: 14 }, gold: 10000, coins: 50, killR: 320, tierFill: 4, holdWait: 260, holdStep: 45 };
const devFlags = pr => (pr.dev = pr.dev || { god: false, speed: false, food: false });
const devOn = (F, k) => k === 'nocd' ? F.nocd !== false : !!F[k];   // (no cooldowns starts switched on)

// every place you can jump to, Hearthvale first
function devPlaces() {
  const out = [{ label: 'Hearthvale (home)', col: '#ffd27a', dest: { home: true } }];
  OUTPOSTS.forEach((O, i) => O && out.push({ label: `${O.name} (town)`, col: '#ffd27a', dest: { town: i } }));
  ZONES.forEach((Z, z) => out.push({ label: `${Z.name} · safe point`, col: SAFE_COLS[z % 6], dest: { z } }));
  for (let i = REGIONS.length - 1; i >= 0; i--) {
    const r = REGIONS[i]; if (r.zone < 0) continue;
    const col = SAFE_COLS[r.zone % 6];
    out.push({ label: regionName(i), col, dest: { x: (r.ox + r.w / 2) * T, y: (r.oy + r.h / 2) * T } });
    for (const u of r.subs || []) out.push({ label: `   ↳ ${u.below ? 'Depths' : 'Heights'}`, full: `${regionName(i)} · ${u.below ? 'Depths' : 'Heights'}`, col: u.below ? '#ff8a8a' : '#9fe8ff', dest: { x: (u.ox + u.w / 2) * T, y: (u.oy + u.h / 2) * T } });
  }
  return out;
}
// a walkable, reachable spot near (x, y)
function devOpenSpot(w, x, y) {
  for (let r = 0; r < 600; r += 8) for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (mapReach(w.map, px, py) && !w.blocked(px, py)) return { x: px, y: py };
    if (r === 0) break;
  }
  return findOpen(w, x, y);
}
function devTeleport(game, P) {
  const d = P.dest;
  if (d.home) { travelTo(game, null); return; }
  if (d.town != null || d.z != null) { travelTo(game, d); return; }
  game.goTown('home');
  const w = game.world, p = w.player, at = devOpenSpot(w, d.x, d.y);
  p.x = at.x; p.y = at.y; p.vx = p.vy = 0;
  for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-20, 20); a.y = p.y + 10; }
  w.region = regionIndexAt(p.x); w.name = regionName(w.region);
  w.rings.push({ x: p.x, y: p.y, r: 34, t: 0, col: '#ffd23f' }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
  game.toast(`DEV · teleported to ${P.full || P.label.trim()}`, '#ffd23f');
}
// each world frame: the toggles take effect on the hero
function devTick(game, w) {
  const pr = game.profile, p = w.player; if (!p) return;
  if (!isDev(pr)) { p.devGod = false; p.devSpeed = 0; return; }
  const F = devFlags(pr);
  p.devGod = F.god; p.devSpeed = F.speed ? 2 : 0;
  if (F.god) { p.hp = Math.max(p.hp, 1); p.mp = p.maxMp; }
  if (F.food) pr.hunger = 100;
  if (F.ki && pr.chi) { p.chi = CHI.max; if (p.chiT > 0) p.chiT = CHI.max / kiDrain(pr.chi); }   // the Ki gauge never falls
  if (F.tier && seasonTier(seasonState(pr)) < SEASON.tiers) seasonGain(game, DEV.tierFill);   // the Season bar climbs by itself
  if (F.hatch) {   // no bone yet: one is handed over if need be, and its dog comes straight away
    if (!pr.drake) giveDrakeEgg(game);
    if (!drakeHatched(pr.drake)) { pr.drake.grown = DRAKE.stages[1].need; game.toast('A dog comes for the bone! A Pup joins you', '#ffd25a'); respawnDog(game, 'drake'); game.save(); }
  }
  if (F.nocd !== false) {   // no cooldowns (on unless switched off): skills, dash, Layer and anything else on a timer, and no exhaustion after a Layer
    if (p.cds) p.cds.fill(0);
    for (const k in p) if (k.endsWith('Cd') && p[k] > 0) p[k] = 0;
    p.exhausted = 0;
  }
}
// the panel's actions (right column), two per row
const DEV_ACTS = [
  { id: 'god', label: 'GOD MODE', toggle: 'god', d: 'take no damage, endless MP' },
  { id: 'speed', label: 'SPEED ×2', toggle: 'speed', d: 'move twice as fast' },
  { id: 'food', label: 'NO HUNGER', toggle: 'food', d: 'hunger stays full' },
  { id: 'nocd', label: 'NO COOLDOWNS', toggle: 'nocd', d: 'every skill, dash and Layer is ready at once' },
  { id: 'heal', label: 'HEAL ALL', d: 'full HP and MP' },
  { id: 'gold', label: '+10,000 G', d: 'gold' },
  { id: 'coins', label: '+50 COINS', d: 'summon coins' },
  { id: 'lv1', label: 'LEVEL +1', d: 'one level up' },
  { id: 'lv10', label: 'LEVEL +10', d: 'ten levels up' },
  { id: 'time', label: '+3 HOURS', d: 'move the clock on' },
  { id: 'kill', label: 'CLEAR AREA', d: 'defeat every monster nearby' },
  { id: 'card', label: 'RANDOM CARD', d: 'a card of a random rank' },
  { id: 'sss', label: 'SSS+ CARD', d: 'a top-rank card' },
  { id: 'stones', label: 'ALL WAYSTONES', d: 'unlock every safe point and town stone' },
  { id: 'hole', label: 'BLACK HOLE', d: 'open a black hole beside you (each press: a rank higher)' },
  { id: 'nextday', label: 'NEXT REAL DAY', d: 'move the real calendar on 24 hours: attendance, season, crops and dailies' },
  { id: 'ki', label: 'UNLIMITED KI', toggle: 'ki', d: 'the Ki gauge stays full and Ki form never ends' },
  { id: 'spring', label: 'HEALING POND', d: 'a healing spring beside you, for 45 seconds' },
  { id: 'season', label: 'NEXT SEASON DAY', d: 'the season alone moves on a day: days left, its week, its daily caps. Opens the Season' },
  { id: 'hatch', label: 'AUTO DOG', toggle: 'hatch', d: 'an Old Bone if you have none, and its dog comes at once' },
  { id: 'tier', label: 'AUTO FILL TIER', toggle: 'tier', d: 'the Season bar fills by itself, about a tier a second, up to tier 30' },
  { id: 'petform', label: 'DOG TRANSFORM', d: 'unlock the dog Transformation now (its Layer count filled, the skill learned, ready to change)' },
  { id: 'plv1', label: 'PARTNER LV +1', d: 'your partner goes up a level, with its Bond Card' },
  { id: 'plv10', label: 'PARTNER LV +10', d: 'your partner goes up ten levels, with their Bond Cards' },
  { id: 'gate', label: 'TELEPORTER', d: 'a dark teleporter beside you, with an evil NPC behind it' },
  { id: 'evilwin', label: 'EVIL NPC WIN', d: 'in the Dark Court: beat the evil NPC and their familiar at once' },
  { id: 'lvcards', label: 'ALL LEVEL CARDS', d: 'every level card (the goddesses, Thank You, Star Ascendant, Moonwatch Warden) into your cards; one goes in the level slot (key 5)' },
  { id: 'close', label: 'CLOSE', d: '` or Esc' },
];
// the POWERS buttons scroll in their own window (2026-11-26, the user: "give the dev menu a scroller, it's going outside the
// frame"): DEV.acts is the window, the menu keeps its scroll in m.aScroll (rows), the wheel over it scrolls, a bar beside it drags
const devActRect = (i, m) => ({ x: 360 + (i % 2) * 120, y: DEV.acts.y + (Math.floor(i / 2) - ((m && m.aScroll) || 0)) * 20, w: 112, h: 19 });
const devActRows = () => Math.ceil(DEV_ACTS.length / 2), devActView = () => Math.floor(DEV.acts.h / 20);
const devActVis = (R) => R.y >= DEV.acts.y - 1 && R.y + R.h <= DEV.acts.y + DEV.acts.h + 1;
function devActBar(m) { const A = DEV.acts, n = devActRows(), v = devActView(), h = Math.max(16, A.h * v / n); return { x: A.x + A.w + 2, y: A.y + (A.h - h) * ((m.aScroll || 0) / Math.max(1, n - v)), w: 3, h }; }
function devAct(game, id) {
  const pr = game.profile, w = game.world, p = w && w.player, F = devFlags(pr);
  const A = DEV_ACTS.find(a => a.id === id);
  if (A.toggle) { F[A.toggle] = devOn(F, A.toggle) ? false : true; game.toast(`DEV · ${A.label} ${F[A.toggle] ? 'ON' : 'OFF'}`, F[A.toggle] ? '#8fffd0' : '#c9c1a8'); game.save(); return; }
  if (id === 'close') { game.closeMenu(); return; }
  if (id === 'spring') { if (!w || !w.overworld || w.interior) { game.toast('DEV · springs well up only outdoors', '#ff8a8a'); return; } devSpring(game, w); game.toast('DEV · a healing spring wells up beside you', '#9fd8ff'); game.closeMenu(); return; }
  if (id === 'nextday') { F.clockMs = (F.clockMs || 0) + 864e5; game.toast(`DEV · next real day · ${Math.round(F.clockMs / 864e5)} ahead of your clock`, '#ffd23f'); game.save(); game.closeMenu(); return; }
  if (id === 'season') {   // the season alone moves on: its days left, its week, its daily caps. The real calendar stays put (that's NEXT REAL DAY)
    const S = seasonState(pr); S.start--; S.kills = S.farm = 0; seasonTick(game); const N = pr.season;
    game.toast(`DEV · season ${N.no}, day ${dayNo() - N.start + 1} of ${SEASON.days}`, '#ffd23f'); game.save(); game.closeMenu(); game.openMenu(seasonMenu()); return;
  }
  if (id === 'heal' && p) { p.hp = p.maxHp; p.mp = p.maxMp; pr.hunger = 100; }
  if (id === 'gold') pr.gold = (pr.gold || 0) + DEV.gold;
  if (id === 'coins') pr.coins = (pr.coins || 0) + DEV.coins;
  if (id === 'lv1' || id === 'lv10') for (let k = 0; k < (id === 'lv1' ? 1 : 10) && pr.lv < lvCap(pr); k++) game.gainExp(Math.max(1, expNeed(pr.lv) - (pr.exp || 0)));
  if (id === 'plv1' || id === 'plv10') { const Q = partnerOf(pr); if (!Q || Q.dead) { game.toast('DEV · no living partner', '#ff8a8a'); return; } for (let k = 0; k < (id === 'plv1' ? 1 : 10) && Q.lv < 99; k++) partnerExp(game, Math.max(1, expNeed(Q.lv) - Q.xp)); game.toast(`DEV · ${Q.name} is now Lv ${Q.lv}`, '#ffd23f'); game.save(); return; }
  if (id === 'gate') { if (!w || !w.overworld || w.interior) { game.toast('DEV · teleporters open only outdoors', '#ff8a8a'); return; } const at = devOpenSpot(w, p.x + 50, p.y); evilGateAt(w, at.x, at.y); game.toast('DEV · a dark teleporter opens beside you', '#c88aff'); game.closeMenu(); return; }
  if (id === 'evilwin') { if (!w || !w.rift || !w.rift.evil) { game.toast('DEV · only in the Dark Court', '#ff8a8a'); return; } for (const m of w.actors) if (m.evil && !m.dead) { m.invuln = 0; dealDamage(w, p, m, { base: 1e8, spell: true }); } game.closeMenu(); return; }
  if (id === 'petform') {   // (pet.js: the skill unlocks after PET_FORM.uses Layers with the dog beside you)
    const ks = petsOf(pr); if (!ks.length) { game.toast('DEV · no dog yet (AUTO DOG brings one)', '#ff8a8a'); return; }
    for (const k of ks) { const P = petOf(pr, k); P.layerUses = Math.max(P.layerUses || 0, PET_FORM.uses); P.sk.transform = 1; P.formCd = 0; }
  }
  if (id === 'time') pr.clock = ((pr.clock || 0) + DAY.len / 8) % DAY.len;
  if (id === 'kill' && w && p) { let n = 0; for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.dead && Math.hypot(m.x - p.x, m.y - p.y) < DEV.killR) { m.invuln = 0; dealDamage(w, p, m, { base: 1e7, spell: true }); n++; } game.toast(`DEV · cleared ${n} monster${n === 1 ? '' : 's'}`, '#ffd23f'); game.save(); return; }
  if ((id === 'card' || id === 'sss') && pr.cards.length < CARD_BAG_MAX) { const c = makeCard(pick(SPECIES_IDS), id === 'sss' ? 9 : Math.floor(Math.random() * 10)); pr.cards.push(c); game.toast(`DEV · ${cardName(c)} (${rankStr(c)})`, '#ffd23f'); game.save(); return; }
  if (id === 'lvcards') {   // every kind of level card (hollowsoul.js HS_NAMES), one each, put in the deck (a full deck: its last ordinary cards give way)
    if (typeof makeHollowCard !== 'function') return;
    const kinds = Object.keys(HS_NAMES), all = [...pr.cards, ...((pr.storage || {}).cards || [])], got = [];
    for (const k of kinds) {
      let c = all.find(x => x && x.hl && hsTheme(x) === k);
      if (!c) { c = makeHollowCard(k); pr.cards.push(c); got.push(HS_NAMES[k]); }
      else if (!pr.cards.includes(c)) { pr.storage.cards = pr.storage.cards.filter(x => x !== c); pr.cards.push(c); }
      // (2026-11-26: the deck holds one level card, in the level slot, lvslot.js: the Fallen Goddess goes there if none is)
    }
    if (typeof lvEquip === 'function' && !lvCard(pr)) { const f = pr.cards.find(x => x.hl && hsTheme(x) === 'dark'); if (f) lvEquip(game, f.uid); }
    if (game.refreshPlayer) game.refreshPlayer();
    game.toast(`DEV · level cards in your cards (one in the level slot, 5)${got.length ? ` · new: ${got.join(', ')}` : ''}`, '#ffd23f'); game.save(); return;
  }
  if (id === 'hole') {   // a black hole of this zone beside you; each press opens it a grade higher, wrapping round
    if (!w || !w.overworld || w.interior) { game.toast('DEV · black holes open only in the Wilds', '#ff8a8a'); return; }
    if (!w.caves) initCaves(w);
    const R = REGIONS[regionIndexAt(p.x)], zi = R && R.zone >= 0 ? R.zone : 0, c = w.caves[zi], top = 9 - ZONES[zi].ranks[0];
    F.holeGrade = ((F.holeGrade ?? -1) + 1) % (top + 1);
    const at = devOpenSpot(w, p.x + 80, p.y);
    Object.assign(c, { open: true, x: at.x, y: at.y, t: CAVE.life, grade: F.holeGrade, eaten: 0, fed: 0, announced: true, guarded: false });
    game.toast(`DEV · a rank ${RANKS[caveRank(c)]} black hole opens beside you`, '#c88aff'); game.closeMenu(); return;
  }
  if (id === 'stones') { pr.safePts = pr.safePts || {}; pr.townStones = pr.townStones || {}; ZONES.forEach((Z, z) => { pr.safePts[z] = true; }); OUTPOSTS.forEach((O, i) => { if (O) pr.townStones[i] = true; }); }
  game.toast(`DEV · ${A.label}`, '#ffd23f'); game.save();
}

function devMenu() { return { type: 'dev', cur: 0, scroll: 0, places: devPlaces() }; }
// the scrollbar's thumb
function devBar(m, rows) { const L = DEV.list, n = m.places.length, h = Math.max(16, L.h * rows / n); return { x: L.x + L.w + 1, y: L.y + (L.h - h) * (m.scroll / Math.max(1, n - rows)), w: 3, h }; }
function updateDev(game, m, dt = 16) {
  const L = DEV.list, rows = Math.floor(L.h / L.row), n = m.places.length, B = devBar(m, rows);
  if (hit('Escape', 'Backquote')) { game.closeMenu(); return; }
  // the arrow keys step, and held they run on down the list; the view follows the selection only when it moves
  const dir = isDown('ArrowDown', 'KeyS') ? 1 : isDown('ArrowUp', 'KeyW') ? -1 : 0; let step = hit('ArrowDown', 'KeyS') ? 1 : hit('ArrowUp', 'KeyW') ? -1 : 0;
  if (step || !dir) { m.holdT = 0; } else { m.holdT = (m.holdT || 0) + dt; if (m.holdT >= DEV.holdWait + DEV.holdStep) { m.holdT -= DEV.holdStep; step = dir; } }
  if (step) { m.cur = Math.max(0, Math.min(n - 1, m.cur + step)); if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + rows) m.scroll = m.cur - rows + 1; }
  if (mouse.wheel) { if (mouse.x < L.x + L.w + 10) m.scroll += Math.sign(mouse.wheel) * 3; else if (mouse.x >= DEV.acts.x - 4) m.aScroll = (m.aScroll || 0) + Math.sign(mouse.wheel); mouse.wheel = 0; }
  { const AB = devActBar(m), An = devActRows(), Av = devActView();   // (the POWERS scrollbar)
    if (!mouse.down) m.aDrag = false; else if (An > Av && clicked(AB.x - 2, DEV.acts.y, AB.w + 6, DEV.acts.h)) m.aDrag = true;
    if (m.aDrag) m.aScroll = Math.round((mouse.y - DEV.acts.y - AB.h / 2) / (DEV.acts.h - AB.h) * (An - Av));
    m.aScroll = Math.max(0, Math.min(m.aScroll || 0, An - Av)); }
  if (!mouse.down) m.barDrag = false; else if (n > rows && clicked(B.x - 1, L.y, B.w + 6, L.h)) m.barDrag = true;   // hold the scrollbar and drag
  if (m.barDrag) m.scroll = Math.round((mouse.y - L.y - B.h / 2) / (L.h - B.h) * (n - rows));
  m.scroll = Math.max(0, Math.min(m.scroll, n - rows));
  if (hit('Enter')) { devTeleport(game, m.places[m.cur]); game.closeMenu(); return; }
  for (let i = 0; i < rows; i++) {
    const k = m.scroll + i; if (k >= n) break;
    if (clicked(L.x, L.y + i * L.row, L.w, L.row)) { m.cur = k; devTeleport(game, m.places[k]); game.closeMenu(); return; }
  }
  DEV_ACTS.forEach((A, i) => { const R = devActRect(i, m); if (devActVis(R) && clicked(R.x, R.y, R.w, R.h)) devAct(game, A.id); });
}
function drawDev(game, m, now) {
  const pr = game.profile, F = devFlags(pr), P = DEV.panel, L = DEV.list, rows = Math.floor(L.h / L.row);
  ctx.fillStyle = 'rgba(4,6,12,0.7)'; ctx.fillRect(0, 0, VW, VH);
  shrinePlate(P.x, P.y, P.w, P.h);
  goldTitle('⚙ DEVELOPER', VW / 2, P.y + 13, 12, now);
  text('OmegaKingX', P.x + P.w - 14, P.y + 13, '#ffd23f', 7, 'right');
  // teleport list
  text('TELEPORT', L.x, L.y - 10, '#ffe9a8', 8, 'left'); text(`${m.places.length} places · click or ↑↓ Enter`, L.x + L.w, L.y - 10, '#8a94a8', 6, 'right');
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, L.x - 4, L.y - 2, L.w + 8, L.h + 4, 4); ctx.fill();
  const here = game.world && game.world.name;
  for (let i = 0; i < rows; i++) {
    const k = m.scroll + i, Pl = m.places[k]; if (!Pl) break;
    const y = L.y + i * L.row, hov = hovered(L.x, y, L.w, L.row), sel = k === m.cur;
    if (sel || hov) { ctx.fillStyle = sel ? 'rgba(255,216,96,0.18)' : 'rgba(255,255,255,0.06)'; rrect(ctx, L.x - 2, y, L.w + 4, L.row - 1, 3); ctx.fill(); }
    ctx.fillStyle = Pl.col; ctx.fillRect(L.x + 2, y + 4, 3, L.row - 8);
    text(Pl.label, L.x + 10, y + L.row / 2, sel ? '#ffffff' : '#c8d0de', 7, 'left');
    if (here && Pl.label === here) text('● here', L.x + L.w - 4, y + L.row / 2, '#8fffd0', 6, 'right');
  }
  if (m.places.length > rows) {   // the scrollbar
    const B = devBar(m, rows);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(L.x + L.w + 1, L.y, 3, L.h); ctx.fillStyle = m.barDrag ? '#ffd860' : '#8a94a8'; ctx.fillRect(B.x, B.y, B.w, B.h);
  }
  // powers
  text('POWERS', 360, L.y - 10, '#ffe9a8', 8, 'left');
  let tip = null;
  ctx.save(); ctx.beginPath(); ctx.rect(DEV.acts.x - 6, DEV.acts.y - 3, DEV.acts.w + 4, DEV.acts.h + 6); ctx.clip();   // (the POWERS window)
  DEV_ACTS.forEach((A, i) => {
    const R = devActRect(i, m); if (!devActVis(R)) return; const hov = hovered(R.x, R.y, R.w, R.h), on = A.toggle && devOn(F, A.toggle);
    ctx.save(); ctx.shadowColor = on ? '#8fffd0' : hov ? '#ffd860' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on || hov ? 6 : 3) * RES; ctx.shadowOffsetY = hov ? 0 : 1.5 * RES;
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
    if (on) { g.addColorStop(0, '#4ad8a0'); g.addColorStop(1, '#14664a'); } else { g.addColorStop(0, hov ? '#5a6a8a' : '#4a5670'); g.addColorStop(0.5, '#442d1d'); g.addColorStop(1, '#22160e'); }
    ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill(); ctx.restore();
    ctx.strokeStyle = on ? '#c8ffe8' : hov ? '#ffd860' : '#8a94a8'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(R.x + 5, R.y + 1.6, R.w - 10, 0.8);
    text(A.label, R.x + R.w / 2, R.y + (A.toggle ? 7.5 : R.h / 2 + 0.4), '#ffffff', 7.5);
    if (A.toggle) text(on ? 'ON' : 'OFF', R.x + R.w / 2, R.y + 15.5, on ? '#e8fff4' : '#8a94a8', 6);
    if (hov) tip = A.d;
  });
  ctx.restore();
  if (devActRows() > devActView()) { const B = devActBar(m); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(B.x, DEV.acts.y, 3, DEV.acts.h); ctx.fillStyle = m.aDrag ? '#ffd860' : '#8a94a8'; ctx.fillRect(B.x, B.y, B.w, B.h); }
  text(tip || `Lv ${pr.lv} · ${pr.gold || 0} G · ${pr.coins || 0} coins · ${pr.cards.length} cards`, 480, P.y + P.h - 12, tip ? '#ffe9a8' : '#8a94a8', 6.6);
  text('` or Esc: close', P.x + 14, P.y + P.h - 12, '#8a94a8', 6.6, 'left');
}
// the ⚙ DEV button beside ☰ Menu, and a strip of the powers that are on
function drawDevButton(game, now) {
  const pr = game.profile; if (!isDev(pr)) return;
  const B = DEV_BTN, hov = hovered(B.x, B.y, B.w, B.h), F = devFlags(pr);
  panel(B.x, B.y, B.w, B.h, hov ? '#ffd23f' : 'rgba(255,210,63,0.7)', hov ? 'rgba(62,46,10,0.95)' : 'rgba(30,22,6,0.85)');
  text('⚙ DEV  `', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#ffd23f', 6.5);
  const on = [F.god && 'GOD', F.speed && '×2', F.food && 'FED', F.ki && 'KI', F.hatch && 'DOG', F.tier && 'TIER'].filter(Boolean);
  if (on.length) text(on.join(' · '), B.x + B.w / 2, B.y - 6, '#8fffd0', 6);
}


;
// ==== js/storybeats.js ====
'use strict';
// STORY BEATS: the steps that make each chapter its own (chapters.js puts them in its CHAPTERS), and the STORY JOURNAL.
//   MEET     someone waits out in the zone (a villager sprite with a gold "!"): walk up, press Enter, hear them out
//   VISIT    light a set of shrines or lanterns spread through the zone (drawn as waystones, lit as you touch them)
//   AMBUSH   a pack of the zone's toughest kind holds a spot; come near and they attack; put them all down
//   GOAL     anything already tracked elsewhere (a Trial cleared, a raid boss beaten) — the post-ending chapters
//   RETURN   go back to the chapter's giver and tell them
// Progress lives in pr.story.f (flags and counts by step id); a zone already cleared counts every beat in it as done.
const BEAT = { meetR: 34, touchR: 26, spawnR: 600, ambushR: 260, ambushSpread: 34 };

// a spot in zone z for a beat: in the area a fraction f of the way out from the town, open, reachable, the same every time
function storySpot(w, z, f, key) {
  w._sspots = w._sspots || {}; if (w._sspots[key]) return w._sspots[key];
  const L = zoneAreas(z); if (!L.length) return null;
  const R = L[Math.min(L.length - 1, Math.max(0, Math.round(f * (L.length - 1))))], r = rng(hashStr('story:' + key));
  let at = null;
  for (let i = 0; i < 400 && !at; i++) {
    const x = (R.ox + 4 + r() * Math.max(2, R.w - 8)) * T, y = (R.oy + 4 + r() * Math.max(2, R.h - 8)) * T;
    if (mapReach(w.map, x, y) && !w.blocked(x, y) && !mapSolidAt(w.map, x, y - 12) && !mapSolidAt(w.map, x + 14, y) && !mapSolidAt(w.map, x - 14, y)) at = { x, y };
  }
  return (w._sspots[key] = at || findOpen(w, (R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T));
}
const beatF = S => S.f || (S.f = {});
const zoneDone = (pr, z) => z != null && !!(pr.cleared && pr.cleared[z]);

// ---- the step makers (used in chapters.js)
function meetStep(z, id, text, npc, who, f, lines, reward, toast) {
  return { id, kind: 'meet', text, z, f, npc, who, lines, reward, toast, done: (pr, S) => beatF(S)[id] === true || zoneDone(pr, z), target: w => storySpot(w, z, f, id) };
}
function visitStep(z, id, text, title, col, fs, reward, toast, each) {
  return { id, kind: 'visit', text, z, fs, title, col, reward, toast, each,
    prog: (pr, S) => [(beatF(S)[id] || []).length, fs.length], done: (pr, S) => (beatF(S)[id] || []).length >= fs.length || zoneDone(pr, z),
    target: w => { const got = beatF(storyState(GAME.profile))[id] || [], p = w.player; let best = null; fs.forEach((f, i) => { if (got.includes(i)) return; const s = storySpot(w, z, f, `${id}:${i}`); if (s && (!best || Math.hypot(s.x - p.x, s.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y))) best = s; }); return best; } };
}
function ambushStep(z, id, text, n, label, f, reward, toast) {
  return { id, kind: 'ambush', text, z, n, label, f, reward, toast,
    prog: (pr, S) => [Math.min(n, beatF(S)[id] || 0), n], done: (pr, S) => (beatF(S)[id] || 0) >= n || zoneDone(pr, z), target: w => storySpot(w, z, f, id) };
}
function goalStep(id, text, done, reward, toast, prog) { return { id, kind: 'goal', text, done, reward, toast, prog }; }
function returnStep(text, reward) { return { id: 'return', kind: 'return', text, done: (pr, S) => !!S.talked, target: () => giverSpot(storyChapter(GAME.profile)), reward }; }

// ---- each world frame (from storyTick): bring out the people and the ambushers, and light what you touch
function storyBeatTick(game, w, C, st) {
  const pr = game.profile, S = storyState(pr), p = w.player, F = beatF(S);
  if (st.kind === 'meet' && !w.actors.some(a => a.storyNpc === st.id && !a.remove)) {
    const at = st.target(w); if (at && Math.hypot(at.x - p.x, at.y - p.y) < BEAT.spawnR && D.npcs[st.npc]) {
      const a = baseActor('npc', 2, at.x, at.y);
      Object.assign(a, { npc: st.npc, label: st.who, h: 26, home: { x: at.x, y: at.y }, ai: { t: 0, still: true }, storyNpc: st.id, marker: '#ffd23f' });
      w.actors.push(a);
    }
  }
  if (st.kind === 'ambush') {
    const at = st.target(w), alive = w.actors.filter(a => a.storyFoe === st.id && !a.dead).length, left = st.n - (F[st.id] || 0) - alive;
    if (at && left > 0 && Math.hypot(at.x - p.x, at.y - p.y) < BEAT.ambushR) {
      const Z = ZONES[st.z], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].dmg - SPECIES[a].dmg);
      for (let i = 0; i < left; i++) {
        const q = findOpen(w, at.x + Math.cos(i * 2.4) * BEAT.ambushSpread, at.y + Math.sin(i * 2.4) * BEAT.ambushSpread * 0.6), m = makeMonster(sp[i % Math.min(3, sp.length)], Z.ranks[1], q.x, q.y);
        Object.assign(m, { storyFoe: st.id, label: st.label, home: { x: q.x, y: q.y } }); w.actors.push(m);
      }
      if (!w._ambushSeen || w._ambushSeen !== st.id) { w._ambushSeen = st.id; w.shake = Math.max(w.shake || 0, 5); game.toast(`⚔ ${st.label}s! Put them all down`, '#ff9a7a'); }
    }
  }
  if (st.kind === 'visit') {
    const got = F[st.id] || (F[st.id] = []);
    st.fs.forEach((f, i) => {
      if (got.includes(i)) return; const s = storySpot(w, st.z, f, `${st.id}:${i}`); if (!s || Math.hypot(s.x - p.x, s.y - p.y) > BEAT.touchR) return;
      got.push(i); w.rings.push({ x: s.x, y: s.y, r: 36, t: 0, col: st.col }); game.toast(`${st.title} ${got.length}/${st.fs.length}${st.each ? ` — ${st.each[i] || ''}` : ''}`, st.col); game.save();
    });
  }
}
// a kill: an ambusher down counts toward its step
function storyBeatKill(game, w, m) { if (!m.storyFoe) return; const F = beatF(storyState(game.profile)); F[m.storyFoe] = (F[m.storyFoe] || 0) + 1; }
// Enter beside the one you were sent to find
function storyNpcInteract(game, w) {
  const p = w.player; let a = null, bd = BEAT.meetR;
  for (const q of w.actors) if (q.storyNpc && !q.remove) { const d = dist(q, p); if (d < bd) { bd = d; a = q; } }
  if (!a) return false;
  const pr = game.profile, S = storyState(pr), C = storyChapter(pr), st = C && C.steps.find(s => s.id === a.storyNpc);
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  if (!st || beatF(S)[st.id] === true) { game.openDialog(a.label, 'Go on, hunter. I will find my own way home now.', null); return true; }
  const m = dialogMenu(st.who, st.lines[0], null); m.pages = st.lines.slice(1);
  m.onDone = () => { beatF(S)[st.id] = true; a.marker = null; storyTick(game, w); };
  game.openMenu(m); return true;
}
// in the world, depth-sorted: the shrines of a VISIT step (lit once touched), and a prompt beside the one to MEET
function drawStoryBeats(w, now, items) {
  if (!w.overworld || w.interior || !window.GAME || !GAME.profile) return;
  const pr = GAME.profile, S = storyState(pr), C = storyChapter(pr), st = storyStep(pr), p = w.player; if (!C || !st) return;
  if (st.kind === 'visit') {
    const got = beatF(S)[st.id] || [];
    st.fs.forEach((f, i) => { const s = storySpot(w, st.z, f, `${st.id}:${i}`); if (!s || Math.abs(s.x - p.x) > 420 || Math.abs(s.y - p.y) > 300) return; const lit = got.includes(i); items.push({ y: s.y, draw: () => drawWaystone(s.x, s.y, st.col, lit, now, st.title, lit ? 'lit' : 'touch it') }); });
  }
  if (st.kind === 'meet') for (const a of w.actors) if (a.storyNpc === st.id && Math.hypot(a.x - p.x, a.y - p.y) < BEAT.meetR) items.push({ y: a.y + 1, draw: () => text('Enter: Talk', a.x, a.y + 12, '#ffe9a8', 7) });
}
// older saves: a chapter's steps may have moved, so the step is found again by its id (pr.story.sid)
function storyResync(S) {
  const C = CHAPTERS[S.ch];
  if (S.step === -2 && C) { S.step = -1; S.talked = false; return; }   // the story went on past the old ending
  if (!C || S.step < 0 || !S.sid) return;
  if (!C.steps[S.step] || C.steps[S.step].id !== S.sid) { const i = C.steps.findIndex(s => s.id === S.sid); if (i >= 0) S.step = i; }
}

// ---- THE STORY JOURNAL (click the chapter at the top right, or J on the journey map): every chapter, where it stands,
// and its steps ticked off
function journalMenu(game) { const S = storyState(game.profile); return { type: 'journal', cur: Math.min(CHAPTERS.length - 1, Math.max(0, S.ch)), t: 0 }; }
const JN = { x: 40, y: 30, w: 560, h: 300, listW: 170 };
const chapterRow = i => ({ x: JN.x + 12, y: JN.y + 40 + i * 30, w: JN.listW - 12, h: 26 });
function journalStatus(pr, i) { const S = storyState(pr); return i < S.ch || S.step === -2 && i <= S.ch ? 'done' : i === S.ch ? (S.step >= 0 ? 'now' : 'next') : 'locked'; }
function updateJournal(game, m, dt) {
  m.t += dt; const k = navInput();
  if (k.back || hit('Escape') || (m.t > 200 && hit('KeyJ'))) { game.closeMenu(); return; }
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(CHAPTERS.length - 1, m.cur + 1);
  CHAPTERS.forEach((_, i) => { const R = chapterRow(i); if (clicked(R.x, R.y, R.w, R.h)) m.cur = i; });
}
function drawJournal(game, m, now) {
  const pr = game.profile, S = storyState(pr);
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(JN.x, JN.y, JN.w, JN.h);
  goldText('STORY JOURNAL', VW / 2, JN.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  CHAPTERS.forEach((C, i) => {
    const R = chapterRow(i), st = journalStatus(pr, i), sel = i === m.cur, lock = st === 'locked';
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.2)' : 'rgba(0,0,0,0.25)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke(); }
    const [num, name] = C.title.split(' · ');
    text(num, R.x + 8, R.y + 8 - bigG(), lock ? '#6a6478' : '#ffe9a8', 7, 'left'); text(lock ? '? ? ?' : name, R.x + 8, R.y + 18 + bigG() * 0.6, lock ? '#5a5468' : '#f4ecd8', 7.5, 'left');
    text(st === 'done' ? '✔' : st === 'now' ? '▶' : st === 'next' ? '!' : '🔒', R.x + R.w - 10, R.y + 13, st === 'done' ? '#8fffd0' : st === 'locked' ? '#6a6478' : '#ffd23f', 9, 'right');
  });
  // the chosen chapter
  const C = CHAPTERS[m.cur], st = journalStatus(pr, m.cur), X = JN.x + JN.listW + 14, W = JN.w - JN.listW - 28;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, X - 4, JN.y + 36, W + 8, JN.h - 52, 6); ctx.fill();
  if (st === 'locked') { text('Finish the chapters before it to read this one.', X + W / 2, JN.y + 150, '#9a917c', 8); return; }
  text(C.title, X + 4, JN.y + 48, '#ffd23f', 9, 'left');
  text(`Given by the ${C.giver.name}`, X + 4, JN.y + 60, '#a8a0b8', 6.5, 'left');
  // 2026-12-20 (the user: the journal's lines overlapped on a phone): every line is measured at the size it is drawn (textW
  // grows with Large text; 7.3 draws the same 8 px letters as the old 6.6 but wrapLines measures it truly), rows sit further
  // apart when the letters are taller, a step is cut with "…" before its reward instead of running into it, and the step you
  // are on gets a second row: its reward (and, for a guided step, where to go: chapters.js storyGuide)
  const k = typeof setTextPx === 'function' ? setTextPx(fontPx(7)) / fontPx(7) : 1, ROW = Math.max(13, 11.5 * k), IL = Math.max(9, 8.5 * k);
  const cut = (s, size, maxW) => { if (textW(s, size) <= maxW) return s; while (s.length > 3 && textW(s + '…', size) > maxW) s = s.slice(0, -1); return s.replace(/[\s,.;:·-]+$/, '') + '…'; };
  let y = JN.y + 72;
  const intro = wrapLines(C.intro[0], W - 16, 7.3, true);
  intro.slice(0, 3).forEach((ln, i) => { text(i === 2 && intro.length > 3 ? cut(ln + '…', 7.3, W - 16) : ln, X + 4, y, '#d8d0c0', 7.3, 'left'); y += IL; });
  y += 6;
  const cur = st === 'now' ? S.step : st === 'done' ? C.steps.length : -1;
  if (st === 'next') { text(cut(`▶ Talk to the ${C.giver.name}${C.giver.town == null ? ' in Hearthvale' : ''} to begin`, 7.5, W - 8), X + 4, y, '#ffd23f', 7.5, 'left'); y += ROW + 1; }
  C.steps.forEach((s, i) => {
    if (y > JN.y + JN.h - 34) return;
    const done = i < cur, now2 = i === cur, col = done ? '#8fffd0' : now2 ? '#ffffff' : '#a8a2b8';
    const G = now2 && typeof storyGuide === 'function' ? storyGuide(pr, s, game.world && game.world.overworld ? game.world : null, C) : null;
    let line = G ? G.line : stepText(s, C); if (now2 && !G && s.prog) { const [a, b] = s.prog(pr, S); line += `  ${a}/${b}`; } else if (now2 && !G && s.need) line += `  ${Math.min(S.n, s.need)}/${s.need}`;
    // (a step's "Trial 2 of 2: …" is not a key hint: on touch a menu line "label: text" whose label holds a key, here the digits,
    // gets tap-key rings (touch.js); a no-break space after the colon keeps the look and skips that)
    line = line.replace(/: /g, ':\u00a0');
    const R = s.reward || {}, bits = [R.exp && `${R.exp} EXP`, R.gold && `${R.gold} G`, R.coins && `${R.coins} coins`, R.card != null && `${RANKS[R.card]} card`].filter(Boolean).join(' · ');
    text(done ? '✔' : now2 ? '▶' : '·', X + 8, y, col, 7.5);
    if (now2) {
      // the step you are on: its whole line, then its reward (and where to go) on a row of its own
      text(cut(line, 7.3, W - 20), X + 18, y, col, 7.3, 'left'); y += ROW - 2;
      if (G) { text(cut(G.hint, 7, W - 20), X + 18, y, G.hintCol || '#ffe9a8', 7, 'left'); y += ROW - 2; }
      if (bits) { text(cut(`Reward: ${bits}`, 6, W - 20), X + 18, y, '#d8b880', 6, 'left'); y += ROW - 2; }
      y += 3; return;
    }
    const bw = bits ? textW(bits, 6) + 10 : 0;
    text(cut(line, 7.3, W - 20 - bw), X + 18, y, col, 7.3, 'left');
    if (bits) text(bits, X + W, y, done ? '#7aaa90' : '#b8a080', 6, 'right');
    y += ROW;
  });
  if (st === 'done') text(m.cur === 3 ? 'The Sun Sovereign has fallen.' : 'Chapter complete.', X + W / 2, Math.min(y + 6, JN.y + JN.h - 40), '#8fffd0', 8);
  text('↑↓ choose · Esc: close', VW / 2, JN.y + JN.h - 10, '#9a917c', 6.5);
}

;
// ==== js/layerscene.js ====
'use strict';
// THE MASTERS FEEL IT: the very first time you transcend (pr.layerSeen), the game cuts away like an anime. The camera pans
// across the five Dojo Masters, one after another in their own towns, speed lines streaming past; then they are all on
// screen at once in slashed panels, eyes snapping open, and they say it together: "That energy…" — "…will we finally
// know defeat?" A white flash, and you are back in the fight with the Layer burning. Enter / click skips it.
const LSCENE = { pan: 3400, cut: 1700, say2: 2200, out: 450, sprite: 5, close: 8, closeY: 196, eyeY: 104, font: '"ZCH Pixel", "Dela Gothic One", Impact, sans-serif' };
const LSCENE_LINES = ['THAT ENERGY…', '…WILL WE FINALLY KNOW DEFEAT?'];
function layerScene(game) { game.profile.layerSeen = true; game.save(); game.openMenu({ type: 'layerscene', t: 0 }); }
function updateLayerScene(game, m, dt) {
  m.t += dt; const end = LSCENE.pan + LSCENE.cut + LSCENE.say2 + LSCENE.out;
  if (m.t > end || (m.t > 400 && (hit('Enter', 'Space', 'Escape', 'KeyJ') || mouse.click))) game.closeMenu();
}
// a master's sprite, big and pixel-sharp, facing you (or a placeholder shadow)
function lsMaster(D2, x, y, scale, now) {
  const bank = D.npcs[D2.npc]; if (!bank) return;
  const e = seqFrame(bank.anims.idle[2] || bank.anims.idle[0], now, true); ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(bank, e, x, y, { scale }); ctx.restore();
}
// streaks of speed, in a colour, running sideways (dir 1) or bursting out from a point (cx, cy given)
function lsSpeedLines(now, col, cx, cy, n = 60) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = rng(Math.floor(now / 50));
  for (let i = 0; i < n; i++) {
    if (cx == null) { const y = r() * VH, x = ((r() * VW * 2 - (now * 2.4)) % (VW * 1.4)) + VW * 0.2, l = 60 + r() * 160; ctx.fillStyle = hexA(col, 0.1 + r() * 0.25); ctx.fillRect(VW - x, y, l, r() < 0.2 ? 2 : 1); }
    else { const a = r() * Math.PI * 2, r0 = 90 + r() * 120, l = 80 + r() * 200; ctx.strokeStyle = hexA(col, 0.12 + r() * 0.3); ctx.lineWidth = 0.6 + r() * 1.6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); ctx.stroke(); }
  }
  ctx.restore();
}
// bold anime lettering: thick dark outline, a red echo behind, a shake that settles
function lsWords(str, x, y, size, k, now) {
  const sh = (1 - k) * 6, jx = Math.sin(now / 23) * sh, jy = Math.cos(now / 29) * sh, s = 1 + (1 - k) * 0.6;
  ctx.save(); ctx.translate(x + jx, y + jy); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${size}px ${LSCENE.font}`; ctx.lineJoin = 'round'; ctx.globalAlpha = Math.min(1, k * 3);
  ctx.fillStyle = 'rgba(255,40,40,0.55)'; ctx.fillText(str, 4, 3);
  ctx.strokeStyle = '#0a0004'; ctx.lineWidth = size * 0.28; ctx.strokeText(str, 0, 0);
  const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#ffe9c8'); g.addColorStop(1, '#ffb070'); ctx.fillStyle = g; ctx.fillText(str, 0, 0);
  ctx.restore();
}
// the five masters of the old road only (the Sand Sage, DOJOS[5], comes after the Grandmaster and is not part of it);
// a drawing error closes the scene instead of freezing the screen on it
function drawLayerScene(game, m, now) {
  try { lsDraw(game, m, now); } catch (e) { console.warn('layer scene', e); if (game.menu === m) game.closeMenu(); }
}
function lsDraw(game, m, now) {
  const MS = DOJOS.slice(0, 5), t = m.t, L = LSCENE, P = MS.length;
  ctx.fillStyle = '#05020a'; ctx.fillRect(0, 0, VW, VH);
  if (t < L.pan) {   // THE PAN: one long strip of five dojos, the camera gliding along it
    const k = t / L.pan, ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, panelW = 300, strip = panelW * P, camX = ease * (strip - VW);
    MS.forEach((D2, i) => {
      const x0 = i * panelW - camX; if (x0 > VW || x0 + panelW < 0) return;
      ctx.save(); ctx.beginPath(); ctx.moveTo(x0 + 26, 0); ctx.lineTo(x0 + panelW + 26, 0); ctx.lineTo(x0 + panelW - 26, VH); ctx.lineTo(x0 - 26, VH); ctx.closePath(); ctx.clip();   // a slanted panel
      const hue = [8, 120, 270, 30, 200][i % 5], g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, `hsl(${hue},55%,14%)`); g.addColorStop(1, `hsl(${hue},70%,4%)`); ctx.fillStyle = g; ctx.fillRect(x0 - 30, 0, panelW + 60, VH);
      const cx = x0 + panelW / 2, rim = ctx.createRadialGradient(cx, VH * 0.62, 10, cx, VH * 0.62, 150); rim.addColorStop(0, `hsla(${hue},90%,60%,0.45)`); rim.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rim; ctx.fillRect(x0 - 30, 0, panelW + 60, VH);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(cx, VH * 0.82, 60, 10, 0, 0, Math.PI * 2); ctx.fill();
      lsMaster(D2, cx, VH * 0.82, L.sprite, now);
      ctx.restore();
      ctx.save(); ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + 26, 0); ctx.lineTo(x0 - 26, VH); ctx.stroke(); ctx.restore();   // the panel's black edge
      text(D2.label.toUpperCase(), x0 + panelW / 2, 30, '#ffe9a8', 10); text(`${D2.town} Dojo`, x0 + panelW / 2, 44, '#a89a88', 7);
    });
    lsSpeedLines(now, '#ffffff', null, null, 50);
    const look = Math.max(0, (k - 0.6) / 0.4); if (look > 0) { ctx.fillStyle = `rgba(255,255,255,${0.18 * Math.sin(look * Math.PI)})`; ctx.fillRect(0, 0, VW, VH); }
    text('— somewhere, five masters look up at once —', VW / 2, VH - 14, '#c9b89a', 7.5);
  } else {   // THE CUT-IN: all five at once in slashed panels, eyes snapping open, the words
    const t2 = t - L.pan, sw = VW / P;
    lsSpeedLines(now, '#ff4040', VW / 2, VH / 2, 70);
    MS.forEach((D2, i) => {
      const x0 = i * sw, slide = Math.min(1, Math.max(0, (t2 - i * 70) / 220)), off = (1 - slide) * (i % 2 ? -VH : VH);
      ctx.save(); ctx.translate(0, off); ctx.beginPath(); ctx.moveTo(x0 + 18, 0); ctx.lineTo(x0 + sw + 18, 0); ctx.lineTo(x0 + sw - 18, VH); ctx.lineTo(x0 - 18, VH); ctx.closePath(); ctx.clip();
      const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#2a0408'); g.addColorStop(1, '#080206'); ctx.fillStyle = g; ctx.fillRect(x0 - 20, 0, sw + 40, VH);
      lsMaster(D2, x0 + sw / 2, L.closeY, L.close, now);   // a close-up: head and shoulders fill the panel, above the words
      const eye = Math.min(1, Math.max(0, (t2 - 300 - i * 50) / 120));   // the eyes snap open: a white line across the panel
      if (eye > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${0.9 * eye * (1 - Math.max(0, (t2 - 900) / 600))})`; ctx.fillRect(x0 - 20, L.eyeY, sw + 40, 3); ctx.restore(); }
      ctx.restore();
      ctx.save(); ctx.translate(0, off); ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0 + 18, 0); ctx.lineTo(x0 - 18, VH); ctx.stroke(); ctx.restore();
    });
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, VH * 0.62, VW, 70);
    const say1 = Math.min(1, Math.max(0, (t2 - 450) / 300)), at2 = L.cut, say2 = Math.min(1, Math.max(0, (t2 - at2) / 300));
    if (t2 < at2) lsWords(LSCENE_LINES[0], VW / 2, VH * 0.62 + 35, 34, say1, now);
    else { lsWords(LSCENE_LINES[1], VW / 2, VH * 0.62 + 35, 26, say2, now); }
    text('ALL FIVE DOJO MASTERS', VW / 2, VH * 0.62 + 8, '#ff9a8a', 6.5);
    const fade = (t2 - L.cut - L.say2) / L.out; if (fade > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fade)})`; ctx.fillRect(0, 0, VW, VH); }
  }
  const bars = Math.min(1, t / 250) * 26; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, bars); ctx.fillRect(0, VH - bars, VW, bars);   // letterbox
  text('Enter: skip', VW - 30, VH - 8, 'rgba(255,255,255,0.4)', 6);
}

;
// ==== js/chapters.js ====
'use strict';
// THE MAIN QUEST: one chapter per zone, handed out by a quest giver, each a few steps that send you through the
// zone's places (its safe point, its monsters, a Depths, its Guardian) and on to the next town beyond the seal.
// pr.story = { ch, step, n (a step's counter), key (the chapter's seal key), talked, mini, won } — ch is the chapter
// index, step -1 before it is handed out, -2 once the story is over. The Guardian of a chapter's zone stays warded
// until you hold that chapter's seal key (journey.js). Rewards come as each step completes.
//
//   I   The Road West      Gate Warden (Hearthvale)   → Verdant Fields  → Mossbrook
//   II  The Dimming Woods  Elder of Mossbrook         → Twilight Grove  → Duskhollow   (+ a mini boss of the grove)
//   III The Burning Road   Elder of Duskhollow        → Skyreach Isles    → Cloudhold   (+ arm yourself in Duskhollow)
//   IV  The End of the World  Elder of Cloudhold     → Frozen Abyss    → the Sunscorch Desert (Mirage Springs halfway) →
//       the Sun Temple at its end → Frostmere, then back to the Sun Temple to
//       face the SUN SOVEREIGN, the thing that sealed the lands — and the ending.

const STORY_KEEPER = { hp: 6, atk: 1.3, scale: 1.5 };
// LIST2 decision 4 (gentle, 2026-11-28): the Sovereign's ward lifts at Lv 54 (was 60); its strength is unchanged
const STORY_FINAL = { hp: 18, atk: 1.8, scale: 2.4, lv: 54, name: 'The Sun Sovereign' };
const ROMAN4 = ['I', 'II', 'III', 'IV'];
const ZONE_FIELD = ['the Fields', 'the Grove', 'the Depths', 'the Abyss'];
// the steps every chapter shares, for its zone (k scales the rewards); `extra` steps go after the hunt
function chapterSteps(z, hunt, k, extra = [], early = []) {
  const Z = ZONES[z].name;
  return [
    { id: 'safe', text: `Touch the ${Z} safe point`, done: pr => !!(pr.safePts && pr.safePts[z]),
      target: w => safePoints(w)[z], reward: { exp: 120 * k, gold: 150 * k }, toast: `${Z} is yours to return to.` },
    ...early,
    { id: 'hunt', text: `Defeat monsters in the ${Z}`, need: hunt, done: (pr, S) => S.n >= hunt || !!(pr.cleared && pr.cleared[z]),
      reward: { exp: 350 * k, gold: 250 * k }, toast: 'The land grows quieter. Now, the Depths.' },
    ...extra,
    { id: 'key', text: 'Seal Key: beat the Keeper below {depths}', done: (pr, S) => !!S.key || !!(pr.cleared && pr.cleared[z]),
      target: w => keeperSpot(w, z), reward: { exp: 500 * k, gold: 300 * k, card: Math.min(9, ZONES[z].ranks[1]) }, toast: 'The seal key hums in your hand.' },
    { id: 'guardian', text: `Defeat the Guardian of ${ZONE_FIELD[z]} (Lv ${GUARDIAN_LV[z]})`, done: pr => !!(pr.cleared && pr.cleared[z]),
      target: w => w.guardians && w.guardians[z] && (w.guardians[z].m || w.guardians[z].at), reward: {} },
    { id: 'town', text: `Speak to the Elder of ${OUTPOST_TOWNS[z].name}`, done: (pr, S) => !!S.talked,
      target: () => elderSpot(z), reward: { gold: 600 * k, coins: 5, gear: Math.min(9, ZONES[z].ranks[0] + 2) } },
  ];
}
const CHAPTERS = [
  {
    zone: 0, title: 'Chapter I · The Road West', key: 'Verdant Seal Key',
    giver: { role: 'gate', name: 'Gate Warden' },
    intro: [
      'Off west, are you? Then hear this first, hunter. Every land out there ends in a SEAL across its last bridge.',
      'A Guardian stands before each one. Strike it before you are ready and its ward turns your blade like a wall.',
      'The seal of the Verdant Fields answers to a key, and the beast that keeps it hides below the road, in the Depths.',
      'Learn the Fields first. Find the safe point, thin the monsters, then go down and take that key. Mossbrook waits beyond the seal.',
    ],
    steps: chapterSteps(0, 25, 1, [
      ambushStep(0, 'ambush0', 'Break the ambush on the old road', 5, 'Road Raider', 0.55, { exp: 300, gold: 250 }, 'The road is clear. Pell was right about the Depths.'),
    ], [
      meetStep(0, 'scout', 'Find Scout Pell, lost in the Fields', '110', 'Scout Pell', 0.35, [
        'Hunter? Thank the light. I have been hiding in this grass for two days.',
        'The beasts are not just wild here. Something drives them — out of the Depths, below the road.',
        'There is a pack waiting further along, where the old road bends. They jumped me there. Watch yourself.',
        'And the key the Warden told you of? I saw the thing that keeps it. Big. Bigger than anything in these fields.',
      ], { exp: 150, gold: 120 }, 'Pell heads home. The Fields feel less empty.'),
    ]),
    elder: [
      'The seal is broken? Then the old stories were true — and you are the one they spoke of.',
      'Welcome to Mossbrook, hunter. The house up the road is for sale, the well is sweet, and the merchants are honest.',
      'But the woods beyond us have gone dark. Whatever sealed the lands is waking in Twilight Grove.',
    ],
    outro: 'CHAPTER I COMPLETE — the road to Twilight Grove lies open.',
  },
  {
    zone: 1, title: 'Chapter II · The Dimming Woods', key: 'Twilight Seal Key',
    giver: { town: 0, name: 'Elder of Mossbrook' },
    intro: [
      'The seals were not made to keep monsters in, hunter. They were made to keep something OUT of the lands behind them.',
      'Now they wake one by one, and the light goes out of Twilight Grove a little more each night.',
      'Something rules the grove — a beast grown fat on the dark. Bring it down, and its Guardian will feel it.',
      'Then take the Twilight key from the Depths and break the second seal. Duskhollow keeps its lanterns lit for you.',
    ],
    steps: chapterSteps(1, 30, 3, [
      visitStep(1, 'lanterns', 'Light the three spirit lanterns of the Grove', 'SPIRIT LANTERN', '#9ab0ff', [0.2, 0.55, 0.9], { exp: 700, gold: 400 }, 'The lanterns burn blue. Something in the grove is angry now.',
        ['a cold wind answers', 'the trees lean away from the light', 'far off, something howls']),
      { id: 'mini', text: 'Bring down a mini boss of Twilight Grove', done: (pr, S) => !!S.mini || !!(pr.cleared && pr.cleared[1]),
        reward: { exp: 900, gold: 500 }, toast: 'The grove shudders. Its Guardian has felt that.' },
    ]),
    elder: [
      'Lanterns! Light the lanterns — the hunter has come through the Grove!',
      'You broke two seals, child. Do you feel it? The air is warmer, and the ground… hums.',
      'The old texts say the seals ring a temple at the end of the world. Past the isles in the sky, past the ice, past the burning sands. Something sleeps there.',
    ],
    outro: 'CHAPTER II COMPLETE — the Skyreach Isles rise ahead.',
  },
  {
    zone: 2, title: 'Chapter III · The Road in the Clouds', key: 'Sky Seal Key',
    giver: { town: 1, name: 'Elder of Duskhollow' },
    intro: [
      'Do not walk into the Skyreach Isles in what you are wearing. The wind will strip it off you — and you with it.',
      'Our smith and armorer forge for the road ahead. Spend your gold here, hunter; there is nothing to spend it on in the ash.',
      'Then go: thin the beasts of the isles, take the Sky key from its Keeper, and break the third seal. Cloudhold stands beyond.',
    ],
    steps: chapterSteps(2, 35, 7, [
      meetStep(2, 'skipper', 'Find the stranded Skyskipper Odo', '118', 'Skyskipper Odo', 0.45, [
        'Careful on that edge! Oh — a hunter. Do not mind the wreck. That was my skiff.',
        'Raiders. The isles are crawling with them since the seals started breaking. They took my cargo and my nerve.',
        'They nest on the far rocks. Clear them out and the winds will carry travellers again.',
      ], { exp: 600, gold: 400 }, 'Odo starts patching the skiff.'),
      ambushStep(2, 'raiders', 'Drive the sky raiders off the far rocks', 6, 'Sky Raider', 0.8, { exp: 1200, gold: 800 }, 'The raiders scatter into the clouds.'),
      { id: 'arm', text: 'Arm yourself: buy from Duskhollow\'s Weaponsmith or Armorer', done: pr => (pr.shopBought || []).some(u => String(u).startsWith('tshop1')) || !!(pr.cleared && pr.cleared[2]),
        target: () => { const O = OUTPOSTS[1], S2 = outpostLayout(1).shops.find(s => s.role === 'shop_weapon'); return O && S2 && { x: O.x0 + S2.bx * T + 8, y: O.R.oy * T + S2.by * T + 14 }; },
        reward: { exp: 400, gold: 300 }, toast: 'Forged for the fire. It will have to be enough.' },
    ]),
    elder: [
      'Cloudhold has not seen a traveller from the east in a hundred years. Sit. Drink. You are shaking.',
      'Three seals broken… and the fourth is the last. Beyond it lies the Frozen Abyss — and past the ice, at the far end of the sands, the Sun Temple.',
      'The thing in the temple made the seals. It did not make them to protect us. It made them so no one would come.',
    ],
    outro: 'CHAPTER III COMPLETE — the Frozen Abyss waits.',
  },
  {
    zone: 3, title: 'Chapter IV · The End of the World', key: 'Frozen Seal Key',
    giver: { town: 2, name: 'Elder of Cloudhold' },
    intro: [
      'This is the last of it, hunter. The Frozen Abyss. Nothing lives there that did not choose to.',
      'Arm yourself in our forge — Cloudhold steel is the only thing that holds its edge in that cold.',
      'Take the final key and break the last seal. Past it the ice gives way to sand: the Sunscorch Desert. Rest at Mirage Springs, halfway across, where the water is sweet.',
      'The Sun Temple stands at the far end of the sands, and Frostmere just beyond it — the last hearth at the end of the world.',
      'They will tell you what waits in the temple. I cannot bring myself to say it.',
    ],
    steps: [
      ...chapterSteps(3, 40, 14, [
        visitStep(3, 'shrines', 'Thaw the three frozen shrines of the Abyss', 'FROZEN SHRINE', '#a8e8ff', [0.15, 0.5, 0.85], { exp: 2500, gold: 1500 }, 'The ice groans. The way to the temple is warm again.',
          ['the ice weeps', 'a voice under the ice says your name', 'the third flame lights the way']),
        meetStep(3, 'pilgrim', 'Find the Frozen Pilgrim', '121', 'The Frozen Pilgrim', 0.7, [
          'You lit the shrines. I felt it. I have waited in this cold for forty years for someone to do that.',
          'I was a priest of the Sun Temple, once. We fed it light, and it promised to keep the dark out. It lied.',
          'It does not keep the dark out, hunter. It IS the dark — wearing the sun like a mask.',
          'When you face it, it will burn hottest when it is close to death. Do not stop. Not for anything.',
        ], { exp: 2000, gold: 1200, coins: 3 }, 'The Pilgrim finally closes their eyes and rests.'),
        { id: 'arm', text: 'Arm yourself: buy from Cloudhold\'s Weaponsmith or Armorer', done: pr => (pr.shopBought || []).some(u => String(u).startsWith('tshop2')) || !!(pr.cleared && pr.cleared[3]),
          target: () => { const O = OUTPOSTS[2], S2 = outpostLayout(2).shops.find(s => s.role === 'shop_weapon'); return O && S2 && { x: O.x0 + S2.bx * T + 8, y: O.R.oy * T + S2.by * T + 14 }; },
          reward: { exp: 900, gold: 700 }, toast: 'Cloudhold steel. Cold-forged, cold-proof.' },
      ]),
      { id: 'final', text: `Face the Sun Sovereign in the Sun Temple (Lv ${STORY_FINAL.lv})`, done: (pr, S) => !!S.won,
        target: w => finalSpot(w), reward: { exp: 20000, gold: 20000, coins: 30, card: 9 } },
    ],
    elder: [
      'You… came through the ice. Then it is true. The seals are gone, and nothing stands between us and the temple now.',
      'Listen. The Sun Temple behind you was never a temple. It is a cage — and the Sun Sovereign built it around ITSELF, to sleep.',
      'Every seal you broke was a bar of that cage. It is awake now, hunter. It knows your name.',
      'Go back to the temple and end it — before it ends the world it has been dreaming of eating.',
    ],
    outro: null,   // the story goes on: the final battle
  },
];
// AFTER THE END: two more chapters, given by the Raid Herald, that walk you through the Trials and the raids
CHAPTERS.push({
  zone: null, title: 'Chapter V · Ashes of the Sun', key: null, quiet: true,
  giver: { role: 'raid', name: 'Raid Herald' },
  intro: [
    'You felled the Sun Sovereign, and the shadow that wore your face. Every bard in Hearthvale is singing it. They have the ending wrong.',
    'When it died, its fire did not go out. It went INTO things — the Guardians first, and then into older beasts that slept beyond the Wilds.',
    'Prove you can hold back the Guardians reborn: clear a full Trial of the Sun. Then come to me, and I will open the first two sealed arenas.',
  ],
  guided: true,
  steps: [
    Object.assign(goalStep('trial1', 'Clear Trial 1: all four Guardians, then the Sovereign', pr => trialsOpen(pr) && trialState(pr).tier >= 2, { exp: 30000, gold: 20000, coins: 10 }, 'The Herald has heard. The arenas wait.',
      pr => [trialsOpen(pr) ? Math.min(5, trialCount(trialState(pr)) + (trialState(pr).tier >= 2 ? 1 : 0)) : 0, 5]), { trialN: 1 }),
    Object.assign(goalStep('wyvern', 'Raid: bring down the Skyrender Wyvern (Lv 60)', pr => ((raidState(pr).wyvern || {}).clears || 0) > 0, { exp: 40000, gold: 25000, coins: 10 }, 'The sky is quiet over Hearthvale tonight.'), { raid: 'wyvern' }),
    Object.assign(goalStep('claw', 'Raid: bring down the Umbral Grasp (Lv 65)', pr => ((raidState(pr).claw || {}).clears || 0) > 0, { exp: 50000, gold: 30000, coins: 12 }, 'The shadows lie still.'), { raid: 'claw' }),
    returnStep('Tell the Raid Herald', { gold: 30000, coins: 15, card: 9 }),
  ],
  elder: [
    'Two of them, gone. I did not think I would live to see it.',
    'But the Sovereign\'s fire runs deepest in three more. The Wyrm under the earth, the Seraph that fell from the sky… and the Maw.',
    'The Maw is the last of it, hunter. Everything that thing ever swallowed is still inside it.',
  ],
  outro: 'CHAPTER V COMPLETE — three arenas remain.',
});
CHAPTERS.push({
  zone: null, title: 'Chapter VI · The Last Light', key: null, quiet: true, guided: true,
  giver: { role: 'raid', name: 'Raid Herald' },
  intro: [
    'The last three are beyond anything you have faced. The Wyrm, the Seraph, the Maw.',
    'And the Guardians grow with every Trial you clear. Climb to the third Trial, and bring the last three down.',
    'Do that, and the Sovereign\'s fire is out of this world for good.',
  ],
  steps: [
    Object.assign(goalStep('wyrm', 'Raid: bring down Terra Wyrm Gorvath (Lv 70)', pr => ((raidState(pr).wyrm || {}).clears || 0) > 0, { exp: 60000, gold: 35000, coins: 12 }, 'The ground settles.'), { raid: 'wyrm' }),
    Object.assign(goalStep('seraph', 'Raid: bring down the Fallen Seraph (Lv 80)', pr => ((raidState(pr).seraph || {}).clears || 0) > 0, { exp: 80000, gold: 40000, coins: 15 }, 'A feather of light drifts down and fades.'), { raid: 'seraph' }),
    Object.assign(goalStep('trial3', 'Reach the third Trial of the Sun', pr => trialsOpen(pr) && trialState(pr).tier >= 3, { exp: 60000, gold: 30000, coins: 10 }, 'The Guardians bow, for now.',
      pr => [trialsOpen(pr) ? Math.min(3, trialState(pr).tier) : 0, 3]), { trialN: 2 }),
    Object.assign(goalStep('maw', 'Raid: bring down Oblivion, the Horned Maw (Lv 90)', pr => ((raidState(pr).maw || {}).clears || 0) > 0, { exp: 120000, gold: 60000, coins: 20 }, 'Everything the Maw swallowed comes pouring back out — as light.'), { raid: 'maw' }),
    returnStep('Tell the Raid Herald', { gold: 100000, coins: 40, card: 9 }),
  ],
  elder: [
    'It is over. Truly over. The last of the Sovereign\'s fire went out when the Maw fell. I felt it in my bones.',
    'Hearthvale will tell this one right, I promise you. Every word.',
    'The raids stay open, hunter — the old beasts still come back to their arenas to be beaten. But the world is safe. Because of you.',
  ],
  outro: 'CHAPTER VI COMPLETE — the last light of the Sun is yours. The story is told.',
});
const ENDING = [
  'Your shadow falls to its knees, and for a moment it looks at you the way you look at yourself in still water. Then it is gone.',
  'The light the Sun Sovereign swallowed pours back into the sky.',
  'Across the lands, the black holes close one by one. The ground stops trembling. Somewhere far to the east, Grandpa looks up from his porch and laughs.',
  'Mossbrook lights its lanterns. Duskhollow sees its first dawn in a century. Cloudhold\'s forges ring. Mirage Springs\' pond sings at night again. Frostmere\'s ice begins, very slowly, to melt.',
  'And you, hunter — you who walked from Hearthvale to the end of the world — you are a legend now.',
  'THE END. Thank you for playing Zenonia Card Hunters. (The Wilds are still out there, and they still bite.)',
];
// a step's line, with {depths} naming the area whose Depths hide the Key Keeper
const stepText = (st, C) => st.text.replace('{depths}', () => { const A = keeperArea(C && C.zone != null ? C.zone : 0); return A ? areaName(A.R) : 'the road'; });
const STORY_SYNCED = new WeakSet();   // (each loaded story is checked once against the chapters as they are now: storyResync)
const storyState = pr => { const S = pr.story = pr.story || { ch: 0, step: -1, n: 0, key: false, talked: false }; if (!STORY_SYNCED.has(S)) { STORY_SYNCED.add(S); storyResync(S); } return S; };
const storyChapter = pr => CHAPTERS[storyState(pr).ch] || null;
const storyStep = pr => { const S = storyState(pr), C = storyChapter(pr); return C && S.step >= 0 ? C.steps[S.step] || null : null; };
const giverMatch = (a, C) => C.giver.town != null ? a.role === 'story' && a.storyTown === C.giver.town : a.role === C.giver.role;
// a chapter's Guardian stays warded until its key is in hand (zones without a chapter need no key)
function storyKeyOk(pr, zi) {
  if (!pr || (pr.cleared && pr.cleared[zi])) return true;
  const ci = CHAPTERS.findIndex(C => C.zone === zi); if (ci < 0) return true;
  const S = storyState(pr); return S.ch > ci || S.step === -2 || (S.ch === ci && !!S.key);
}

// where a zone's Key Keeper waits: the Depths of its first area (nearest the town behind you) that has one
function keeperArea(z = 0) {
  for (const R of zoneAreas(z)) { const u = (R.subs || []).find(u => u.below); if (u) return { R, u }; }
  return null;
}
function keeperSpot(w, z = 0) { const A = keeperArea(z); return A ? sideSpot(w, A.R, A.u, true) : null; }
function elderSpot(i) {
  const O = OUTPOSTS[i]; if (!O) return null;
  const L = outpostLayout(i); return { x: O.x0 + L.square[0] * T, y: O.R.oy * T + (L.elderRow ?? 16) * T };   // (an original-map town has its own row: worldgen.js ORIG_TOWNS)
}
// the Sun Temple's heart, where the Sun Sovereign rises
function finalSpot(w) {
  const R = REGIONS.find(r => r.map === 'z3m'); if (!R) return null;
  return w._finalAt || (w._finalAt = findOpen(w, (R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T));
}

// the quest givers: the chapter's giver hands it out, the next town's Elder closes it (and, in turn, gives the next)
function storyTalk(game, w, a) {
  const pr = game.profile, S = storyState(pr), C = storyChapter(pr);
  const idle = () => { game.openDialog(a.label, S.won ? 'You did it, hunter. Rest now — the world is yours to wander.' : 'Rest well, hunter. The lands beyond still need you.', null); return true; };
  if (!C) return a.role === 'story' ? idle() : false;
  const st = storyStep(pr);
  // the next town's Elder, closing the chapter
  if (a.role === 'story' && a.storyTown === C.zone && st && st.id === 'town') {
    const m = dialogMenu(a.label, C.elder[0], null); m.pages = C.elder.slice(1);
    m.onDone = () => {
      S.talked = true; storyTick(game, w);
      const N = storyChapter(pr);   // the same Elder hands out the next chapter straight away
      if (N && S.step === -1 && giverMatch(a, N)) storyTalk(game, w, a);
    };
    game.openMenu(m); return true;
  }
  if (giverMatch(a, C) && st && st.id === 'return') {
    const m = dialogMenu(C.giver.name, C.elder[0], null); m.pages = C.elder.slice(1);
    m.onDone = () => { S.talked = true; storyTick(game, w); const N = storyChapter(pr); if (N && S.step === -1 && giverMatch(a, N)) storyTalk(game, w, a); };
    game.openMenu(m); return true;
  }
  if (giverMatch(a, C) && S.step === -1) {
    const m = dialogMenu(C.giver.name, C.intro[0], null); m.pages = C.intro.slice(1);
    m.onDone = () => { S.step = 0; S.n = 0; game.toast(`★ ${C.title} — ${stepText(C.steps[0], C)}`, '#ffd23f'); game.save(); };
    game.openMenu(m); return true;
  }
  // (the Raid Herald opens the raids as usual, with a word on what the chapter waits for)
  if (giverMatch(a, C) && st && C.quiet) { const G = storyGuide(pr, st, w, C); if (G && G.talk) game.toast(G.talk, '#ffe9a8'); return false; }
  if (giverMatch(a, C) && st) {
    game.openDialog(C.giver.name, `${C.title}: ${stepText(st, C)}. Go on, hunter — the west will not wait.`, null); return true;
  }
  if (a.role === 'story') { game.openDialog(a.label, 'This town has waited a long time for someone to break the seals.', null); return true; }
  return false;
}

// each world frame: finish steps as their goals are met, and bring out the Keeper or the Sovereign when you come near
function storyTick(game, w) {
  const pr = game.profile; if (!pr || !w.overworld) return;
  const S = storyState(pr), C = storyChapter(pr), st = storyStep(pr); if (!C || !st) return;
  if (S.sid !== st.id) S.sid = st.id;
  if (st.kind) storyBeatTick(game, w, C, st);   // meet, visit, ambush (storybeats.js)
  if (st.id === 'key' && !S.key && !(pr.cleared && pr.cleared[C.zone])) spawnKeeper(game, w, C.zone);
  if (st.id === 'final' && !S.won) { spawnFinal(game, w); const F = w.actors.find(a => a.storyFinal && !a.dead); if (F) { F.ward = (pr.lv || 1) < STORY_FINAL.lv; F.wardWhy = `reach Lv ${STORY_FINAL.lv}`; if (F.wardT > 0) F.wardT -= 16; } }   // warded until you are ready
  if (!st.done(pr, S)) return;
  const R = st.reward || {};
  if (R.exp) game.gainExp(R.exp);
  if (R.gold) pr.gold = (pr.gold || 0) + R.gold;
  if (R.coins) pr.coins = (pr.coins || 0) + R.coins;
  if (R.card != null) game.pickup({ kind: 'card', item: rwCard(ZONES[C.zone != null ? C.zone : 3].mobs.filter(id => D.monsters[id]), R.card) });   // (the chapters after the end draw from the Abyss)
  if (R.gear != null) game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), R.gear, pr.cls) });
  const bits = [R.exp && `${R.exp} EXP`, R.gold && `${R.gold} G`, R.coins && `${R.coins} coins`].filter(Boolean).join(' · ');
  S.step++; S.n = 0; S.sid = C.steps[S.step] && C.steps[S.step].id;
  const next = C.steps[S.step];
  game.toast(`✔ ${stepText(st, C)}${bits ? ` — ${bits}` : ''}`, '#8fffd0');
  if (st.toast) game.toast(st.toast, '#ffe9a8');
  if (next) game.toast(`★ ${stepText(next, C)}`, '#ffd23f');
  else {
    if (C.outro) game.toast(C.outro, '#ffd23f');
    w.flash = { t: 0, dur: 700, col: '#ffe9a8' };
    S.ch++; S.step = CHAPTERS[S.ch] ? -1 : -2; S.key = false; S.talked = false; S.mini = false; S.sid = null;
  }
  game.save();
}
// the Key Keeper: a heavy brute of the zone's toughest kind, one rank above its Depths, alone in the dark
function spawnKeeper(game, w, z) {
  if (w.actors.some(a => a.storyKeeper && !a.dead)) return;
  const A = keeperArea(z), at = keeperSpot(w, z); if (!A || !at) return;
  const p = w.player; if (p.x < A.u.ox * T - 200 || p.x > (A.u.ox + A.u.w) * T + 200) return;   // only near its Depths
  const Z = ZONES[z], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  const m = makeMonster(sp, Math.min(9, Z.ranks[1] + 1), at.x, at.y);
  Object.assign(m, { boss: true, storyKeeper: true, scale: STORY_KEEPER.scale, heavy: true, label: 'Key Keeper' });
  m.maxHp = m.hp = Math.round(m.maxHp * STORY_KEEPER.hp); m.atk *= STORY_KEEPER.atk; giveWildKit(m);
  m.home = { x: at.x, y: at.y };
  w.actors.push(m);
}
// THE SUN SOVEREIGN: the thing that sealed the lands, risen in the Sun Temple's heart — the last boss
function spawnFinal(game, w) {
  if (w.actors.some(a => a.storyFinal && !a.dead)) return;
  const at = finalSpot(w); if (!at) return;
  const p = w.player; if (Math.abs(p.x - at.x) > 700) return;   // only when you come to the temple
  const Z = ZONES[3], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  const m = makeMonster(sp, 9, at.x, at.y);
  Object.assign(m, { boss: true, storyFinal: true, scale: STORY_FINAL.scale, heavy: true, label: STORY_FINAL.name, shiny: true });
  m.maxHp = m.hp = Math.round(m.maxHp * STORY_FINAL.hp); m.atk *= STORY_FINAL.atk;
  m.home = { x: at.x, y: at.y }; giveKit(m, 'sovereign'); m.label = STORY_FINAL.name;   // three phases (bosses.js)
  w.actors.push(m);
  if (!w._finalSeen) { w._finalSeen = true; w.shake = Math.max(w.shake || 0, 8); w.flash = { t: 0, dur: 900, col: '#ffe9a8' }; game.toast('THE SUN SOVEREIGN AWAKENS', '#ffd23f'); }
}
// kills: the hunt counts monsters in the chapter's zone; a Keeper drops the key; a mini boss of the zone counts for
// Chapter II; the Sun Sovereign ends the story
function storyKill(game, w, m) {
  storyBeatKill(game, w, m);
  const pr = game.profile, S = storyState(pr), C = storyChapter(pr), st = storyStep(pr); if (!C || !st) return;
  if (m.storyKeeper) { S.key = true; w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: '#ffd23f' }); return; }
  if (m.storyFinal) { S.won = true; storyEnding(game, w); return; }
  if (C.zone == null) return;
  if (m.miniBoss && REGIONS[regionIndexAt(m.x)].zone === C.zone) S.mini = true;
  if (st.id === 'hunt' && !m.ally && REGIONS[regionIndexAt(m.x)].zone === C.zone) S.n++;
}
function storyEnding(game, w) {
  const pr = game.profile;
  w.flash = { t: 0, dur: 1800, col: '#ffffff' }; w.shake = Math.max(w.shake || 0, 10);
  storyTick(game, w);   // the final step's rewards
  const m = dialogMenu('Epilogue', ENDING[0], null);
  m.pages = [...ENDING.slice(1), `Your journey took ${fmtPlay(pr.playMs || 0)}, and you finished at level ${pr.lv}.`];
  m.onDone = () => { pr.story.done = true; game.toast('★ THE END — thank you for playing ★', '#ffd23f'); game.toast('☀ The Guardians stir again — the TRIALS OF THE SUN have begun. Press M, then T.', '#ffd23f'); game.save(); };
  game.openMenu(m);
}

// THE TRACKER: the chapter and its step at the top right (over the guild's quests), with a pointer toward the goal:
// a bobbing marker over it when it is on screen, an arrow at the screen's edge when it is not
// LIST2 item 2: while Grandpa's errand runs (firstday.js) it is the only goal: no story line, no gold pointer
const storyErrand = pr => !!(pr && pr.firstDay && pr.firstDay.step !== 'done');
// THE STEP GUIDE (2026-12-20, the user: "Chapter V needs an upgraded tracker, no clear indication on what to do"). A step
// marked trialN (the Trial to clear: 1 in Chapter V, 2 in VI, whose goal is to reach the third) or raid (a raid boss to beat) gets: a sharper goal line, a third line saying where to go
// (or the level a raid waits for), five little marks for a Trial (its four Guardians, then the Sun), and a target for the
// gold arrow and the journey map. w is optional: without it the nearest Guardian cannot be chosen (the first one left is named).
const GUIDE_TRIAL_Z = [0, 1, 2, 3];
function storyGuide(pr, st, w, C) {
  if (!pr || !st) return null;
  if (st.trialN && typeof trialsOpen === 'function' && trialsOpen(pr)) {
    const S = trialState(pr), left = GUIDE_TRIAL_Z.filter(z => !S.done[z]), pips = GUIDE_TRIAL_Z.map(z => !!S.done[z]);
    if (!left.length) {
      return { line: `Trial ${S.tier}${st.trialN > 1 ? ` of ${st.trialN}` : ''}: face the Sun Sovereign`, hint: `▸ Sun Temple, far end of the ${ZONES[4] ? ZONES[4].name : 'desert'}`, pips, sun: true,
        target: w ? finalSpot(w) : null, talk: 'Raid Herald: all four have fallen. Now the Sun Temple, hunter.' };
    }
    // the nearest Guardian still standing (where it stands now, or its post at the seal bridge)
    let z = left[0], at = null;
    if (w && w.guardians && w.player) {
      let bd = Infinity;
      for (const G of w.guardians) {
        if (!left.includes(G.zi)) continue;
        const s = G.m && !G.m.dead ? G.m : G.at; if (!s) continue;
        const d = Math.hypot(s.x - w.player.x, s.y - w.player.y); if (d < bd) { bd = d; z = G.zi; at = { x: s.x, y: s.y }; }
      }
    }
    return { line: `Trial ${S.tier}${st.trialN > 1 ? ` of ${st.trialN}` : ''}: beat the ${ZONES[z].name} Guardian`, hint: `▸ seal bridge, west end of ${ZONES[z].name}`, pips, sun: false,
      target: at, talk: `Raid Herald: the Guardians wait at the seal bridges, hunter. Trial ${S.tier}: ${4 - left.length} of 4 down.` };
  }
  if (st.raid && typeof raidOf === 'function') {
    const R = raidOf(st.raid); if (!R) return null;
    const lv = pr.lv || 1, name = /^The /.test(R.name) ? 'the ' + R.name.slice(4) : R.name, low = lv < R.lv;
    return { line: stepText(st, C).replace(/\s*\(Lv \d+\)$/, ''),
      hint: low ? `▸ opens at Lv ${R.lv} (you are Lv ${lv})` : '▸ talk to the Raid Herald in Hearthvale', hintCol: low ? '#ffb070' : null,
      target: !low && C ? giverSpot(C) : null,
      talk: low ? `Raid Herald: ${name} will not answer you before Lv ${R.lv}.` : `Raid Herald: ${name} waits on my board, hunter.` };
  }
  return null;
}
// the tracker's rows: a little further apart when Large text makes the letters taller (settings.js setTextPx), so they never touch
function storyTrackRows(game) {
  const pr = game.profile; if (!pr || storyErrand(pr)) return null;
  const st = storyStep(pr); if (!st && !(storyState(pr).step === -1 && storyChapter(pr))) return null;
  const C = storyChapter(pr), G = st ? storyGuide(pr, st, null, C) : null;
  const k = typeof setTextPx === 'function' ? setTextPx(fontPx(7)) / fontPx(7) : 1, P = 9.5 * k;
  const y1 = 22, y2 = y1 + P, y3 = G ? y2 + P : y2, yj = y3 + P * 0.95, bot = yj + Math.max(5, P * 0.62);
  return { P, y1, y2, y3: G ? y3 : null, yj, bot };
}
function storyTrackerH(game) { const L = storyTrackRows(game); return L ? Math.round(L.bot) - 20 : 0; }
function giverSpot(C) {
  if (C.giver.town != null) return elderSpot(C.giver.town);
  const n = TOWN_NPCS.find(q => q.role === C.giver.role); return n && { x: n.x + TOWN_OX, y: n.y + TOWN_OY };
}
function drawStoryTracker(game, w, now) {
  const pr = game.profile; if (!pr || !w || !w.overworld) return;
  if (storyErrand(pr)) { w.storyGoal = null; return; }
  const S = storyState(pr), C = storyChapter(pr); if (!C) return;
  const st = storyStep(pr), L = storyTrackRows(game); if (!L) return;
  const G = st ? storyGuide(pr, st, w, C) : null;
  const line = G ? G.line : !st ? (C.giver.town != null ? `Talk to the ${C.giver.name}` : `Talk to the ${C.giver.name} in Hearthvale`) : st.prog ? `${stepText(st, C)} ${st.prog(pr, S).join('/')}` : st.need ? `${stepText(st, C)} ${Math.min(S.n, st.need)}/${st.need}` : stepText(st, C);
  // a Trial's marks sit right of its line: one per Guardian, then the Sun
  const PIP = 9, pw = G && G.pips ? PIP * 5 + 4 : 0;
  { const n = Math.min(S.step + 1, C.steps.length), t1 = `★ ${C.title}${S.step >= 0 ? (C.guided ? ` · step ${n} of ${C.steps.length}` : ` · ${n}/${C.steps.length}`) : ''}`;
    const bw = Math.max(textW(t1, 8), textW(line, 7) + pw, G ? textW(G.hint, 7) : 0) + 34, bx = VW - bw, bh = L.bot - 14;   // (a soft dark backing, fading out to the left, so it reads over bright grass)
    const bg = ctx.createLinearGradient(bx, 0, VW, 0); bg.addColorStop(0, 'rgba(46,28,18,0)'); bg.addColorStop(0.35, 'rgba(46,28,18,0.5)'); bg.addColorStop(1, 'rgba(46,28,18,0.62)');
    ctx.fillStyle = bg; ctx.fillRect(bx, 14, bw, bh);
    const gl = ctx.createLinearGradient(bx + bw * 0.3, 0, VW, 0); gl.addColorStop(0, 'rgba(232,190,100,0)'); gl.addColorStop(1, 'rgba(232,190,100,0.7)');
    ctx.fillStyle = gl; ctx.fillRect(bx + bw * 0.3, 14, bw * 0.7, 0.7); ctx.fillRect(bx + bw * 0.3, 14 + bh - 0.7, bw * 0.7, 0.7);
    text(t1, VW - 8, L.y1, '#ffd23f', 8, 'right'); }   // (the chapter, and which step of it you are on)
  text(line, VW - 8 - pw, L.y2, '#ffffff', 7, 'right');
  if (pw) {
    // square marks: mint once a Guardian is down, dark with a gold rim while it stands; the Sun a gold diamond, lit when all four are down
    const x0 = Math.round(VW - 8 - PIP * 5) + 1, y0 = Math.round(L.y2 - 3.5);
    G.pips.forEach((d, i) => {
      const x = x0 + i * PIP;
      ctx.fillStyle = d ? '#063a2a' : 'rgba(255,233,168,0.85)'; ctx.fillRect(x, y0, 7, 7);
      ctx.fillStyle = d ? '#8fffd0' : '#4a3424'; ctx.fillRect(x + 1, y0 + 1, 5, 5);
    });
    const sx = x0 + 4 * PIP + 3.5, sy = y0 + 3.5;
    ctx.fillStyle = G.sun ? '#ffd23f' : '#6a5a30'; ctx.strokeStyle = '#3a2404'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx, sy - 4.5); ctx.lineTo(sx + 4.5, sy); ctx.lineTo(sx, sy + 4.5); ctx.lineTo(sx - 4.5, sy); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (G) text(G.hint, VW - 8, L.y3, G.hintCol || '#ffe9a8', 7, 'right');
  text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'tap: journal' : 'click: journal', VW - 8, L.yj, 'rgba(255,233,168,0.85)', 6, 'right');
  const tgt = !st ? giverSpot(C) : G ? G.target : st.target ? st.target(w) : null;
  w.storyGoal = tgt; if (!tgt || !w.cam) return;
  drawGoalPointer(w, tgt, now, '#ffd23f', '#3a2404');
}
// a pointer toward a spot in the world: a bobbing quest bubble over it when it is on screen, an arrow at the screen's edge
// (in its colour, with the distance in tiles) when it is not
function drawGoalPointer(w, tgt, now, col, edge, star = true, slot = 0) {
  const Z = w.zoom || ZOOM, sx = (tgt.x - w.cam.x) * Z, sy = (tgt.y - w.cam.y) * Z, m = 24;
  const on = sx > m && sx < VW - m && sy > m + 20 && sy < VH - 60;
  ctx.save();
  if (on) { ctx.translate(sx, sy - QMARK.npcTop * Z); ctx.scale(Z, Z); drawQuestMark(0, 0, now, star); }
  else {
    const cx = VW / 2, cy = VH / 2, a = Math.atan2(sy - cy, sx - cx);
    const k = Math.min((VW / 2 - m - slot * 18) / Math.abs(Math.cos(a) || 1e-6), (VH / 2 - 50 - slot * 14) / Math.abs(Math.sin(a) || 1e-6));
    const ax = cx + Math.cos(a) * k, ay0 = Math.max(m + 26, Math.min(VH - 64, cy + Math.sin(a) * k)), ay = typeof dmgSideClear === 'function' ? dmgSideClear(ax, ay0) : ay0;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 200);
    ctx.fillStyle = col; ctx.strokeStyle = edge; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-2, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    const d = Math.round(Math.hypot(tgt.x - w.player.x, tgt.y - w.player.y) / T);
    text(`${d}`, ax - Math.cos(a) * 14, ay - Math.sin(a) * 12, col, 6.5);
  }
  ctx.restore();
}
// BACK TO THE GIVER: once a quest is done, a teal pointer leads to whoever is owed the news (the nearest of them): the Guild
// Master for a finished contract, a side quest's giver for its last word, a camp or a tree whose favour is done
function returnGoals(game, w) {
  const pr = game.profile, out = [], act = f => w.actors.find(f);
  if (pr.quests && pr.quests.active.some(q => q.done)) { const a = act(q => q.role === 'quest'); if (a) out.push({ x: a.x, y: a.y }); }
  if (typeof SIDE_QUESTS !== 'undefined') for (const Q of SIDE_QUESTS) {
    const S = pr.sq && pr.sq[Q.id], st = S && sqStep(pr, Q); if (!st || st.type !== 'talk' || S.step === 0) continue;
    const a = act(q => q.label === st.who); if (a) out.push({ x: a.x, y: a.y }); else { const e = elderSpot(Q.town); if (e) out.push(e); }
  }
  if (typeof zoneDoors === 'function') for (const d of zoneDoors(w)) {
    const S = d.tree ? pr.trees && pr.trees[d.key] : pr.tents && pr.tents[d.key]; if (!S || S.state !== 1 || S.day !== dayNo()) continue;
    if (d.tree ? S.kind !== 'food' && S.have >= S.need : S.have >= TENT.need) out.push({ x: d.x, y: d.y });
  }
  return out;
}
function drawReturnPointer(game, w, now) {
  const pr = game.profile; if (!pr || !w || !w.overworld || !w.cam) return;
  const p = w.player, L = returnGoals(game, w); if (!L.length) return;
  const tgt = L.reduce((b, g) => Math.hypot(g.x - p.x, g.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? g : b);
  if (w.storyGoal && Math.hypot(w.storyGoal.x - tgt.x, w.storyGoal.y - tgt.y) < 40) return;   // (the story's pointer already shows that spot)
  drawGoalPointer(w, tgt, now, '#7affd8', '#063a2a', false, 1);
}


;
// ==== js/daily.js ====
'use strict';
// THE DAILY & WEEKLY LOOP — what spreads the journey over a real week. All three run on the real calendar (the
// player's own clock), not the in-game day:
//   DAILY CONTRACTS  three Guild contracts a day, rolled for the zone your story has reached, tracked as you play and
//                    paid out the moment they are done (about half a level each), with a bonus for all three.
//   BLACK HOLE LORD  once a real week a Lord tears out of a black hole somewhere near you in the Wilds — a huge boss
//                    of your zone's top rank — with a guaranteed card a rank above, a heap of gold and coins.
//   ATTENDANCE       a 28-day board the first time you enter the world each day: claim the next day's gift (each
//                    seventh day: a rare card). A missed day costs nothing, and after day 28 it starts over.
// pr.daily = { day, list: [{ kind, need, have, done }], bonus }, pr.weekly = { week, done, spawned },
// pr.login = { last, streak }.

const dayNo = (t = Date.now()) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };   // local days since 1970
const weekNo = (t = Date.now()) => Math.floor((dayNo(t) + 3) / 7);   // weeks starting on Monday
const DAILY = { n: 3, expShare: 0.5 };
const LOGIN_GIFTS = [
  { coins: 2, gold: 150 }, { coins: 3, gold: 250 }, { coins: 4, gold: 350 }, { coins: 5, gold: 500 },
  { coins: 6, gold: 700 }, { coins: 8, gold: 900 }, { coins: 15, gold: 2000, card: true },
];
// the zone your story has reached (the chapter you are on, or the furthest one past)
const storyZone = pr => { const S = pr.story || {}; return Math.max(0, Math.min(3, S.step === -2 ? 3 : (S.ch || 0))); };

// ---------------------------------------------------------------- daily contracts
const CONTRACTS = {
  hunt:  z => ({ need: 40, text: `Defeat 40 monsters in the ${ZONES[z].name}` }),
  elite: z => ({ need: 12, tier: Math.max(0, ZONES[z].ranks[1] - 1), text: `Defeat 12 monsters of rank ${RANKS[Math.max(0, ZONES[z].ranks[1] - 1)]} or higher` }),
  mini:  z => ({ need: 1, text: `Bring down a mini boss in the ${ZONES[z].name}` }),
  cave:  () => ({ need: 1, text: 'Defeat the boss inside a black hole' }),
  chest: () => ({ need: 3, text: 'Open 3 treasure chests in the Wilds' }),
  bounty: () => ({ need: 1, text: 'Bounty: defeat an elite monster (Swift, Vampiric, Armored or Volatile)' }),
  newpage: () => ({ need: 2, text: 'Fill 2 new Monster Book pages (look for the NEW tag)' }),   // (book.js mbookKill)   // (foeelite.js; a co-op friend's through net.js netKill)
};
function dailyState(pr) {
  const today = dayNo();
  if (!pr.daily || pr.daily.day !== today) {
    const z = storyZone(pr), r = rng(today * 977 + 13), kinds = Object.keys(CONTRACTS).sort(() => r() - 0.5).slice(0, DAILY.n);
    pr.daily = { day: today, zone: z, bonus: false, list: kinds.map(k => Object.assign({ kind: k, have: 0, done: false }, CONTRACTS[k](z))) };
  }
  return pr.daily;
}
const contractReward = (pr, z) => ({ exp: Math.round(expNeed(pr.lv || 1) * DAILY.expShare), gold: Math.round(180 * Math.pow(z + 1, 1.6)), coins: 2 });
// progress, from the same events the Guild's quests hear (quests.js questEvent)
function dailyEvent(game, type, info = {}) {
  const pr = game.profile; if (!pr) return;
  const D2 = dailyState(pr);
  for (const c of D2.list) {
    if (c.done) continue;
    let inc = 0;
    if (type === 'kill') {
      if (c.kind === 'hunt' && info.zone === D2.zone) inc = 1;
      if (c.kind === 'elite' && info.tier >= c.tier) inc = 1;
      if (c.kind === 'mini' && info.mini && info.zone === D2.zone) inc = 1;
    } else if (type === c.kind) inc = 1;
    if (!inc) continue;
    c.have = Math.min(c.need, c.have + inc);
    if (c.have >= c.need) payContract(game, c, D2);
  }
}
function payContract(game, c, D2) {
  const pr = game.profile, R = contractReward(pr, D2.zone);
  c.done = true; seasonGain(game, SEASON.pts.contract);
  game.gainExp(R.exp); pr.gold = (pr.gold || 0) + R.gold; pr.coins = (pr.coins || 0) + R.coins;
  game.toast(`☀ Daily contract done: ${c.text} — ${R.exp} EXP · ${R.gold} G · ${R.coins} coins`, '#ffe08a');
  if (!D2.bonus && D2.list.every(x => x.done)) {   // all three: a card of the zone's top rank
    D2.bonus = true; pr.coins += 5;
    game.pickup({ kind: 'card', item: rwCard(ZONES[D2.zone].mobs.filter(id => D.monsters[id]), ZONES[D2.zone].ranks[1]) });
    game.toast('☀ ALL DAILY CONTRACTS DONE — +5 coins and a card! New contracts tomorrow.', '#ffd23f');
  }
  game.save();
}

// ---------------------------------------------------------------- the weekly Black Hole Lord
const WEEKLY_LORD_LV = 5;   // the weekly Lord only comes for heroes of this level or higher
function weeklyState(pr) { const wk = weekNo(); if (!pr.weekly || pr.weekly.week !== wk) pr.weekly = { week: wk, done: false }; return pr.weekly; }
function weeklyTick(game, w) {
  const pr = game.profile, W = weeklyState(pr), p = w.player;
  if (W.done || w.interior || w.cave || !p || inTown(p.x) || w.actors.some(a => a.weeklyLord && !a.dead)) return;
  if ((pr.lv || 1) < WEEKLY_LORD_LV) return;   // (2026-11-20, the user chose "from Level 5": it came for brand-new Lv 1 heroes 20 s into their first walk in the Wilds)
  const R = REGIONS[regionIndexAt(p.x)]; if (!R || R.zone < 0) return;
  if ((w.lordWait = (w.lordWait || 0) + 16) < 20000) return;   // twenty seconds into the Wilds, it comes
  const z = R.zone, Z = ZONES[z], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  const fwd = p.dir === 3 ? -LORD_WAIT.at : LORD_WAIT.at, side = [fwd, -fwd].map(dx => findOpen(w, p.x + dx, p.y)).find(q => !inTown(q.x) && (REGIONS[regionIndexAt(q.x)] || {}).zone === z);   // ahead of you, else behind: never in a town or the next zone
  if (!side) return; const at = side;
  lordWaitWrap();
  const m = makeMonster(sp, Z.ranks[1], at.x, at.y);
  Object.assign(m, { boss: true, weeklyLord: true, lordWaiting: true, lordZone: z, scale: 2.2, heavy: true, label: seasonWeek(pr).lord, shiny: true, home: { x: at.x, y: at.y } });
  m.maxHp = m.hp = Math.round(m.maxHp * 12); m.atk *= 1.5; giveWildKit(m);
  w.actors.push(m);
  w.rings.push({ x: at.x, y: at.y, r: 44, t: 0, col: '#c890ff' });   // (a soft sign where it stands: no shake, no flash)
  game.toast(`◉ The ${seasonWeek(pr).lord} waits nearby. Walk up to it when you're ready: it won't come to you.`, '#c890ff');
}
// THE LORD WAITS (2026-11-20; the user chose "Calmer Lord"): until this week's Lord is beaten it came for you 20 s into every
// trip to the Wilds, with a shake and a flash. Now it appears a little way off (LORD_WAIT.at) and stands still, thinking
// nothing, until you walk up to it (LORD_WAIT.wake) or hit it; then it rises (a small shake) and fights as before.
const LORD_WAIT = { at: 260, wake: 70 };
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (!m.weeklyLord || !m.lordWaiting) return ai(world, m, dt);
    const near = world.actors.some(a => a.kind === 'player' && !a.dead && Math.hypot(a.x - m.x, a.y - m.y) < LORD_WAIT.wake);
    if (near || (m.maxHp && m.hp < m.maxHp)) {
      m.lordWaiting = false; world.shake = Math.max(world.shake || 0, 3);
      world.rings.push({ x: m.x, y: m.y, r: 56, t: 0, col: '#c890ff' });
      if (window.GAME && GAME.world === world) GAME.toast(`◉ The ${m.label || 'Lord'} rises!`, '#c890ff');
      return ai(world, m, dt);
    }
    m.vx = 0; m.vy = 0;   // (it waits where it stands)
  };
}
// its boss abilities (bosses.js bossKitTick: rings, bolts, hazards) run outside monsterAI, so they wait too. bosses.js loads
// AFTER this file, so the wrap is made when the first Lord appears (lordWaitWrap, from weeklyTick), never at load.
function lordWaitWrap() {
  if (LORD_WAIT.wrapped || typeof bossKitTick !== 'function') return;
  const kt = bossKitTick; LORD_WAIT.wrapped = true;
  bossKitTick = (world, a, dt) => (a.weeklyLord && a.lordWaiting ? undefined : kt(world, a, dt));
}
function lordKill(game, w, m) {
  const pr = game.profile, W = weeklyState(pr), z = m.lordZone || 0, Z = ZONES[z];
  W.done = true; seasonGain(game, SEASON.pts.lord);
  const tier = Math.min(9, Z.ranks[1] + 1), gold = Math.round(3000 * Math.pow(z + 1, 1.4));
  game.pickup({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), tier) });
  game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), tier, pr.cls) });
  pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + 15; game.gainExp(Math.round(expNeed(pr.lv || 1) * 1.5));
  w.flash = { t: 0, dur: 900, col: '#ffe9a8' };
  game.toast(`◉ BLACK HOLE LORD DEFEATED — a rank ${RANKS[tier]} card and gear, ${gold} G, 15 coins. It returns next week.`, '#ffd23f');
  game.save();
}

// ---------------------------------------------------------------- the attendance board
// pr.login.streak is the last day claimed. Each week of the board pays more than the last, and day 28 is a card a rank up.
const LOGIN_DAYS = 28, LOGIN_WEEK = [1, 1.25, 1.5, 2];
const LB = { x: 26, y: 42, w: 588, h: 298, page: { x: 36, y: 50, w: 568, h: 282 }, tw: 78, th: 54, gapX: 3, gapY: 3, stampMs: 240, btn: { x: 504, y: 289, w: 92, h: 30 } };
const lbTile = day => { const i = day - 1; return { x: LB.page.x + 2 + (i % 7) * (LB.tw + LB.gapX), y: LB.page.y + 2 + Math.floor(i / 7) * (LB.th + LB.gapY), w: LB.tw, h: LB.th }; };
function loginGift(pr, day) {
  const G = LOGIN_GIFTS[(day - 1) % 7], k = LOGIN_WEEK[Math.floor((day - 1) / 7)], top = day === LOGIN_DAYS;
  return { coins: Math.round(G.coins * k), gold: Math.round(G.gold * k), card: G.card, tier: Math.min(9, ZONES[storyZone(pr)].ranks[1] + (top ? 1 : 0)), top };
}
function loginTick(game, w) {
  const pr = game.profile; pr.login = pr.login || { last: null, streak: 0 };
  if (pr.login.last === dayNo() || game.menu || !w.player) return;
  game.openMenu({ type: 'login', day: (pr.login.streak || 0) % LOGIN_DAYS + 1, t: 0, stamp: null, got: '', sparks: [] });
}
function loginClaim(game, m) {
  const pr = game.profile, G = loginGift(pr, m.day), z = storyZone(pr), T = lbTile(m.day);
  pr.login = { last: dayNo(), streak: m.day }; seasonGain(game, SEASON.pts.login);
  pr.coins = (pr.coins || 0) + G.coins; pr.gold = (pr.gold || 0) + G.gold;
  const c = G.card ? rwCard(ZONES[z].mobs.filter(id => D.monsters[id]), G.tier) : null;
  if (c) game.pickup({ kind: 'card', item: c });
  m.got = `+${G.coins} coins · +${G.gold} G${c ? ` · ${rankStr(c)} ${cardName(c)}` : ''}`; m.stamp = 0;
  for (let i = 0; i < 26; i++) { const an = Math.random() * Math.PI * 2, sp = rand(30, 130); m.sparks.push({ x: T.x + T.w / 2, y: T.y + T.h / 2, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t: 0, life: rand(300, 650), col: i % 3 ? '#ffd25a' : '#ffffff' }); }
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
  game.save();
}
function updateLoginBoard(game, m, dt) {
  m.t += dt;
  for (const s of m.sparks) { s.t += dt; s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; }
  m.sparks = m.sparks.filter(s => s.t < s.life);
  const B = LB.btn, T = lbTile(m.day), press = hit(...KEYS_OK, 'Space') || clicked(B.x, B.y, B.w, B.h);
  if (m.stamp == null) { if (m.t > 200 && (press || clicked(T.x, T.y, T.w, T.h))) loginClaim(game, m); return; }
  m.stamp += dt;
  if (m.stamp > 400 && (press || hit(...KEYS_BACK))) game.closeMenu();
}
// a claimed day: the tile goes dark under a red stamp with a gold tick
function drawLoginStamp(T, k = 1) {
  const cx = T.x + T.w / 2, cy = T.y + T.h / 2 + 1, s = 1 + (1 - k) * 1.6;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.4); ctx.translate(cx, cy); ctx.rotate(-0.22); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(120,16,24,0.82)'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.4); text('✓', cx, cy, '#ffe9a8', 14 * s); ctx.restore();
}
function drawLoginTile(pr, m, day, now) {
  const T = lbTile(day), G = loginGift(pr, day), today = day === m.day, claimed = day < m.day || (today && m.stamp != null), big = G.card, open = today && !claimed;
  ctx.save(); if (open) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = (5 + 3 * Math.sin(now / 200)) * RES; }
  const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, open ? '#5a4a28' : big ? '#523622' : '#422c1c'); g.addColorStop(1, open ? '#2a2214' : '#24180f');
  ctx.fillStyle = g; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill(); ctx.restore();
  ctx.strokeStyle = open ? '#ffd860' : big ? goldFrameGrad(T.y, T.h) : '#4a5468'; ctx.lineWidth = open ? 1.5 : 0.9; rrect(ctx, T.x + 0.5, T.y + 0.5, T.w - 1, T.h - 1, 4); ctx.stroke();
  petInk(`DAY ${day}`, T.x + 6, T.y + 8, open ? '#ffe9a8' : '#c8d0e0', 7.5);
  coinIcon(T.x + 11, T.y + 26, 12); petInk(`×${G.coins}`, T.x + 19, T.y + 26.5, '#ffd23f', 8);
  petInk(`${G.gold} G`, T.x + 6, T.y + 43, '#f0e6d2', 7.5);
  if (big) {   // the card waiting on this day: face down, in its rank's colour
    const x = T.x + T.w - 25, y = T.y + 9, col = G.top ? rankColor(G.tier, now) : rankColor(G.tier, 0), solid = rankSolid(G.tier);
    ctx.fillStyle = '#302014'; rrect(ctx, x, y, 19, 26, 2.5); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, 18, 25, 2.5); ctx.stroke();
    text('?', x + 9.5, y + 12.5, solid, 11); petInk(RANKS[G.tier], x + 9.5, y + 33, solid, 7, 'center');
  }
  if (claimed) {
    ctx.fillStyle = 'rgba(6,8,14,0.6)'; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill();
    drawLoginStamp(T, today ? Math.min(1, m.stamp / LB.stampMs) : 1);
  }
}
function drawLoginBoard(game, m, now) {
  const pr = game.profile, G = loginGift(pr, m.day), B = LB.btn, done = m.stamp != null;
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('DAILY ATTENDANCE', VW / 2, 22, 17, now);
  drawIronFrame(LB); drawSlatePage(LB.page);
  for (let d = 1; d <= LOGIN_DAYS; d++) drawLoginTile(pr, m, d, now);
  const x = LB.page.x + 8, y = B.y + 8;
  drawPix(pixText(done ? `DAY ${m.day} CLAIMED` : `TODAY: DAY ${m.day} OF ${LOGIN_DAYS}`, fontPx(10), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, y, 'left');
  petInk(done ? m.got : `+${G.coins} coins · +${G.gold} G${G.card ? ` · a rank ${RANKS[G.tier]} card` : ''}`, x, y + 14, done ? '#8fffb0' : '#f0e6d2', 8, 'left', false);
  popupButton({ ...B, label: done ? 'CLOSE' : 'CLAIM', primary: !done, col: '#ffd860' }, now);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of m.sparks) { ctx.globalAlpha = 1 - s.t / s.life; ctx.fillStyle = s.col; ctx.fillRect(s.x, s.y, 1.6, 1.6); }
  ctx.restore();
  text(done ? 'Enter: close · Come back tomorrow for the next day' : 'Enter / click: claim · A missed day costs nothing', VW / 2, LB.y + LB.h + 10, '#ffe9d8', 7.5);
}

// SMOOTHER START-UP (2026-11-29): the board's first frame made every one of its ~90 labels, frames and plates at once (a 290 ms
// stall on the user's phone as it opened). When today's board is still to come, it is drawn once, unseen, in idle time a moment
// after the home or the hub opens (home.js enterHome, main.js goHub), so its labels are ready when it opens. Unseen: what the screen
// showed is drawn straight back over it, between two frames. Once a day, and nothing about the hero or the board is changed.
const LOGIN_WARM = { day: null, wait: 1200 };
function loginWarmSoon(game) {
  const pr = game && game.profile, L = pr && pr.login; if (!pr || (L && L.last === dayNo()) || LOGIN_WARM.day === dayNo()) return;
  LOGIN_WARM.day = dayNo();
  const go = () => {
    const pr2 = game.profile, L2 = pr2 && pr2.login; if (!pr2 || (L2 && L2.last === dayNo()) || (game.menu && game.menu.type === 'login')) return;
    const m = { type: 'login', day: ((L2 && L2.streak) || 0) % LOGIN_DAYS + 1, t: 0, stamp: null, got: '', sparks: [] };
    let back = null;
    try {
      back = document.createElement('canvas'); back.width = ctx.canvas.width; back.height = ctx.canvas.height; back.getContext('2d').drawImage(ctx.canvas, 0, 0);
      ctx.save(); resetView(); drawLoginBoard(game, m, performance.now());
    } catch (e) {}
    try { ctx.restore(); } catch (e) {}
    if (back) { try { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; ctx.filter = 'none'; ctx.drawImage(back, 0, 0); ctx.restore(); } catch (e) {} }
  };
  setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 3000 }); else go(); }, LOGIN_WARM.wait);
}
// each world frame (main.js): the gift, then the Lord
function dailyTick(game, w) {
  const pr = game.profile; if (!pr || !w.overworld) return;
  dailyState(pr); seasonTick(game); collectionTick(game); siteTick(game, w); animalsTick(game, w); nodesTick(game, w); totemTick(w); loginTick(game, w); weeklyTick(game, w);
}
// the tracker: the daily contracts under the main quest (quests.js drawQuestTracker)
function drawDailyTracker(game, y) {
  const pr = game.profile; if (!pr || !pr.daily) return y;
  y = tentTracker(game, treeTracker(game, sqTracker(game, wellTracker(game, y))));
  if (trialsOpen(pr)) { const S = trialState(pr), n = trialCount(S); text(`☀ Trial ${S.tier}: ${n < 4 ? `${n}/4 Guardians` : 'the Sovereign awaits'}`, VW - 8, y, '#ffd23f', 7.5, 'right'); y += 11; }
  if (typeof unlocked === 'function' && !unlocked(pr, 'season')) return y;   // (the daily contracts wait for the SEASON & DAILY unlock: a new hero's first goal stands alone; they still count meanwhile)
  const D2 = pr.daily, left = D2.list.filter(c => !c.done), done = D2.list.length - left.length;
  // G11 (batch 5): the header names today's three (daytoday.js) and is a button: a click or tap opens that page
  const t3 = typeof tdyHudWord === 'function' ? tdyHudWord(game) : '';
  DAILY.hud = { y, at: performance.now(), w: textW(`☀ Daily contracts ${done}/${D2.list.length}${t3} ✔`, 7.5) };
  if (!left.length) { text(`☀ Daily contracts ${done}/${D2.list.length} ✔${t3}`, VW - 8, y, '#ffe08a', 7, 'right'); return y + 12; }
  text(`☀ Daily contracts ${done}/${D2.list.length}${t3}`, VW - 8, y, '#ffe08a', 7.5, 'right');
  text(`${left[0].text} ${left[0].have}/${left[0].need}`, VW - 8, y + 10, '#fff4d8', 6.6, 'right');
  return y + 22;
}

;
// ==== js/bosses.js ====
'use strict';
// THE BOSS KITS: every Guardian fights its own way, and the Sun Sovereign uses them all. A kit runs alongside the
// boss's normal AI (it still walks, swings and casts): on its own timers it lays HAZARDS on the ground, each shown
// first as a telegraph (a warning you can step out of) and then striking. Kits (a.kit):
//   rootcaller  Verdant Guardian   roots burst up under you and around you; it calls in saplings; faster below half HP
//   unseen      Twilight Guardian  it fades into the dark (only its eyes show), then dashes at you down a lit line
//   molten      Ember Guardian     pools of lava where you stand; below half HP a ring of fire bursts out of it —
//                                  step through the gap
//   glacier     Frost Guardian     a freezing nova round it (slows), lines of ice spikes; at 66% and 33% HP an
//                                  ICE SHIELD it must lose first (fire and heavy blows break it twice as fast)
//   sovereign   the Sun Sovereign  three phases (66%, 33%) drawing on all four, plus sun-flare beams
// Hazards (a.hazards): circle · line · pool · ring; drawn by drawBossFx (in drawJourney, on the ground), hurting the
// hero through dealDamage (so block and parry still count).

const KITS = {
  rootcaller: { name: 'Rootcaller', col: '#7ad84a', phases: [0.5] },
  unseen:     { name: 'The Unseen', col: '#b080ff', phases: [] },
  molten:     { name: 'The Molten King', col: '#ff6a2a', phases: [0.5] },
  glacier:    { name: 'The Glacier Warden', col: '#8fd8ff', phases: [0.66, 0.33] },
  sovereign:  { name: 'The Sun Sovereign', col: '#ffd23f', phases: [0.66, 0.33] },
  // the other bosses (mini bosses, Alphas, Lords, Wardens, Well Lurkers, the black holes' bosses): one of six ways of fighting, the same for each species
  stomper:    { name: 'Stomper', col: '#e0b060', phases: [0.5] },
  brood:      { name: 'Broodmother', col: '#a8e060', phases: [] },
  charger:    { name: 'Charger', col: '#ff8a7a', phases: [0.5] },
  bombard:    { name: 'Bombardier', col: '#ffb84a', phases: [] },
  plague:     { name: 'Plaguebearer', col: '#9ae04a', phases: [] },
  splitter:   { name: 'Splitter', col: '#d8a0ff', phases: [0.5] },
};
const GUARDIAN_KITS = ['rootcaller', 'unseen', 'molten', 'glacier'], WILD_KITS = ['stomper', 'brood', 'charger', 'bombard', 'plague', 'splitter'], WILD_NEAR = 200;
function giveKit(m, kit) {
  m.kit = kit; m.hazards = []; m.kitT = { a: 2500, b: 6000, c: 9000, d: 4000, e: 7000 }; m.kitPhase = 0;
  m.label = KITS[kit].name;
}
function giveWildKit(m) { const L = m.label; giveKit(m, WILD_KITS[Math.abs(hashStr(`kit${m.sp}`)) % WILD_KITS.length]); m.label = L; m.wildKit = true; }
const hpFrac = a => a.hp / Math.max(1, a.maxHp);
// lay a hazard
function hazard(a, h) {
  if (a.kitHaste > 1) { const warn = Math.max(450, h.warn / a.kitHaste); h.life -= h.warn - warn; h.warn = warn; }   // a Trial's telegraphs are shorter (trials.js)
  a.hazards.push(Object.assign({ t: 0, hit: false }, h));
}
function bossKitTick(w, a, dt) {
  if (a.dead) { a.hazards = []; return; }
  const p = w.player; if (!p) return;
  const near = Math.hypot(p.x - a.x, p.y - a.y) < (a.wildKit ? WILD_NEAR : 360) && !(w.overworld && inTown(p.x));   // (towns are safe: a Guardian by the gate leaves you be)
  for (const k in a.kitT) a.kitT[k] -= dt * (a.kitHaste || 1);
  // the phases: a shout, a flash, a moment untouchable — and for the Frost Guardian, a fresh ice shield
  const K = KITS[a.kit], f = hpFrac(a);
  while (a.kitPhase < K.phases.length && f < K.phases[a.kitPhase]) {
    a.kitPhase++; a.invuln = Math.max(a.invuln || 0, 900);
    w.flash = { t: 0, dur: 500, col: K.col }; w.shake = Math.max(w.shake || 0, 6);
    floatText(w, a.x, a.y - (a.h || 26) * (a.scale || 1) - 16, a.kit === 'sovereign' ? `PHASE ${a.kitPhase + 1}` : 'ENRAGED!', K.col, 12);
    if (a.kit === 'splitter') splitOff(w, a);
    if (a.kit === 'glacier' || (a.kit === 'sovereign' && a.kitPhase === 2)) { a.iceShield = Math.round(a.maxHp * 0.12); a.iceShieldMax = a.iceShield; floatText(w, a.x, a.y - 30, 'ICE SHIELD', '#bff0ff', 10); }
  }
  if (near) {
    const kit = a.kit === 'sovereign' ? ['rootflare', 'pooldash', 'novaring'][a.kitPhase] : a.kit;
    KIT_MOVES[kit](w, a, p, f);
    if (a.trial && TRIAL_EXTRA[a.kit] && a.kitT.e <= 0) { a.kitT.e = 7500; TRIAL_EXTRA[a.kit](w, a, p); }
  }
  // the unseen: fading, then the dash
  if (a.fadeT > 0) { a.fadeT -= dt; a.alpha = Math.max(0.1, (a.alpha || 1) - dt / 300); if (a.fadeT <= 0) aimDash(w, a, p); }
  else if (a.alpha < 1 && !a.dead) a.alpha = Math.min(1, a.alpha + dt / 250);
  updateHazards(w, a, p, dt);
}
// ---------------------------------------------------------------- each kit's moves (called while the hero is near)
const KIT_MOVES = {
  rootcaller(w, a, p, f) {
    if (a.kitT.a <= 0) { a.kitT.a = f < 0.5 ? 3200 : 5000; rootBurst(w, a, p); }
    if (a.kitT.b <= 0) { a.kitT.b = 12000; callSaplings(w, a); }
  },
  unseen(w, a, p) {
    if (a.kitT.a <= 0 && !(a.fadeT > 0)) { a.kitT.a = 6500; a.fadeT = 1600; floatText(w, a.x, a.y - 40, '…', '#b080ff', 12); }
  },
  molten(w, a, p, f) {
    if (a.kitT.a <= 0) { a.kitT.a = 4000; hazard(a, { type: 'pool', x: p.x, y: p.y, r: 24, warn: 700, life: 6000, k: 0.22, burn: true, col: '#ff6a2a' }); }
    if (f < 0.5 && a.kitT.c <= 0) { a.kitT.c = 14000; fireRing(w, a); }
  },
  glacier(w, a, p) {
    if (a.kitT.a <= 0) { a.kitT.a = 7000; hazard(a, { type: 'circle', x: a.x, y: a.y, r: 105, warn: 1100, life: 1400, k: 0.85, slow: 2600, col: '#8fd8ff', follow: true }); floatText(w, a.x, a.y - 44, 'FREEZE!', '#bff0ff', 10); }
    if (a.kitT.b <= 0) { a.kitT.b = 9000; iceSpikes(a, p); }
  },
  stomper(w, a, p, f) {
    if (a.kitT.a <= 0) { a.kitT.a = 5200; hazard(a, { type: 'circle', x: a.x, y: a.y, r: 72, warn: 1000, life: 1300, k: 0.9, launch: true, col: '#e0b060', follow: true }); floatText(w, a.x, a.y - 44, 'STOMP!', '#e0b060', 10); }
    if (f < 0.5 && a.kitT.c <= 0) { a.kitT.c = 12000; hazard(a, { type: 'ring', x: a.x, y: a.y, r0: 24, r1: 200, warn: 900, life: 2800, k: 0.9, gap: Math.random() * Math.PI * 2, gapW: 1, col: '#e0b060' }); }
  },
  brood(w, a) { if (a.kitT.b <= 0) { a.kitT.b = 11000; callAdds(w, a, a.sp, 'SWARM!', '#a8e060'); } },
  charger(w, a, p, f) {
    if (a.kitT.a > 0) return;
    // (2026-12-25, "BUILD IT: every 10 s": was every 5 s, three in a row below half HP)
    a.chain = a.chain > 0 ? a.chain - 1 : f < 0.5 ? 1 : 0; a.kitT.a = a.chain > 0 ? 1500 : 10000; aimDash(w, a, p, '#ff8a7a', 0.8);
  },
  bombard(w, a, p) {
    if (a.kitT.a > 0) return; a.kitT.a = 6000; floatText(w, a.x, a.y - 44, 'INCOMING!', '#ffb84a', 10);
    for (let i = 0; i < 5; i++) { const an = Math.random() * Math.PI * 2, d = i ? rand(24, 80) : 0; hazard(a, { type: 'circle', x: p.x + Math.cos(an) * d, y: p.y + Math.sin(an) * d * 0.6, r: 17, warn: 800 + i * 160, life: 1100 + i * 160, k: 0.6, col: '#ffb84a' }); }
  },
  plague(w, a, p) {
    const pool = (x, y) => hazard(a, { type: 'pool', x, y, r: 22, warn: 500, life: 6500, k: 0.12, poison: true, pal: ['#e8ffa0', '#8ad83a', 'rgba(30,70,10,0.6)'], col: '#9ae04a' });
    if (a.kitT.a <= 0) { a.kitT.a = 3400; pool(a.x, a.y); }
    if (a.kitT.b <= 0) { a.kitT.b = 7500; pool(p.x, p.y); }
  },
  splitter(w, a, p) {
    if (a.kitT.a > 0) return; a.kitT.a = 6000; const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
    hazard(a, { type: 'line', x: a.x, y: a.y, x2: a.x + dx / d * 170, y2: a.y + dy / d * 170, w: 26, warn: 800, life: 1100, k: 0.75, col: '#d8a0ff' });
  },
  // the Sun Sovereign's three phases
  rootflare(w, a, p) { if (a.kitT.a <= 0) { a.kitT.a = 4500; rootBurst(w, a, p); } if (a.kitT.d <= 0) { a.kitT.d = 5200; sunFlare(a, 3); } },
  pooldash(w, a, p) {
    if (a.kitT.a <= 0) { a.kitT.a = 3800; hazard(a, { type: 'pool', x: p.x, y: p.y, r: 26, warn: 700, life: 5500, k: 0.24, burn: true, col: '#ff8a2a' }); }
    if (a.kitT.b <= 0 && !(a.fadeT > 0)) { a.kitT.b = 7000; a.fadeT = 1300; }
    if (a.kitT.d <= 0) { a.kitT.d = 4600; sunFlare(a, 4); }
  },
  novaring(w, a, p) {
    if (a.kitT.a <= 0) { a.kitT.a = 6500; hazard(a, { type: 'circle', x: a.x, y: a.y, r: 110, warn: 1000, life: 1300, k: 0.9, slow: 2200, col: '#ffe08a', follow: true }); }
    if (a.kitT.c <= 0) { a.kitT.c = 11000; fireRing(w, a); }
    if (a.kitT.d <= 0) { a.kitT.d = 3200; sunFlare(a, 5); }
  },
};
// in the Trials each Guardian also borrows a move from another
const TRIAL_EXTRA = {
  rootcaller(w, a, p) { hazard(a, { type: 'pool', x: p.x, y: p.y, r: 24, warn: 700, life: 5000, k: 0.22, burn: true, col: '#ff6a2a' }); },
  unseen(w, a, p) { iceSpikes(a, p); },
  molten(w, a, p) { rootBurst(w, a, p); },
  glacier(w, a) { if (!(a.fadeT > 0)) a.fadeT = 1200; },
};
function rootBurst(w, a, p) {   // under you, and a few around you
  hazard(a, { type: 'circle', x: p.x, y: p.y, r: 22, warn: 900, life: 1200, k: 1.0, launch: true, col: '#7ad84a', roots: true });
  for (let i = 0; i < 3; i++) { const an = Math.random() * Math.PI * 2, d = rand(40, 80); hazard(a, { type: 'circle', x: p.x + Math.cos(an) * d, y: p.y + Math.sin(an) * d * 0.6, r: 20, warn: 900 + i * 120, life: 1200 + i * 120, k: 0.8, launch: true, col: '#7ad84a', roots: true }); }
}
function callAdds(w, a, sp, shout, col) {   // never more than four at a time
  const room = Math.min(3, 4 - w.actors.filter(m => m.kitAdd === a.id && !m.dead).length); if (room <= 0) return;
  for (let i = 0; i < room; i++) { const at = findOpen(w, a.x + rand(-60, 60), a.y + rand(-40, 40)), m = makeMonster(sp, Math.max(0, (a.tier || 3) - 2), at.x, at.y); m.kitAdd = a.id; m.home = { x: at.x, y: at.y }; m.aggro = true; w.actors.push(m); w.rings.push({ x: at.x, y: at.y, r: 18, t: 0, col }); }
  floatText(w, a.x, a.y - 44, shout, col, 10);
}
function splitOff(w, a) {   // half way down, two smaller ones tear away and it keeps fighting
  for (const s of [-1, 1]) { const at = findOpen(w, a.x + s * 44, a.y + 10), m = makeMonster(a.sp, a.tier, at.x, at.y); m.kitAdd = a.id; m.maxHp = m.hp = Math.round(a.maxHp * 0.15); m.atk = a.atk * 0.5; m.scale = (a.scale || 1) * 0.7; m.home = { x: at.x, y: at.y }; m.aggro = true; w.actors.push(m); w.rings.push({ x: at.x, y: at.y, r: 24, t: 0, col: '#d8a0ff' }); }
}
function callSaplings(w, a) {
  const room = Math.min(3, 4 - w.actors.filter(m => m.kitAdd === a.id && !m.dead).length); if (room <= 0) return;   // never more than four
  const Z = ZONES[0], sp = Z.mobs.filter(id => D.monsters[id])[0];
  for (let i = 0; i < room; i++) {
    const at = findOpen(w, a.x + rand(-60, 60), a.y + rand(-40, 40)), m = makeMonster(sp, Math.max(0, (a.tier || 3) - 2), at.x, at.y);
    m.kitAdd = a.id; m.home = { x: at.x, y: at.y }; w.actors.push(m); w.rings.push({ x: at.x, y: at.y, r: 18, t: 0, col: '#7ad84a' });
  }
  floatText(w, a.x, a.y - 44, 'RISE!', '#7ad84a', 10);
}
// how far a dash really gets: it stops at the first wall, seal or town edge on its line
function dashEnd(w, a, h) {
  const L = Math.hypot(h.x2 - h.x, h.y2 - h.y), n = Math.ceil(L / 8); let x = h.x, y = h.y;
  for (let i = 1; i <= n; i++) { const nx = h.x + (h.x2 - h.x) * i / n, ny = h.y + (h.y2 - h.y) * i / n; if (w.blocked(nx, ny, a)) break; x = nx; y = ny; }
  return { x, y };
}
function aimDash(w, a, p, col = '#b080ff', k = 1.25) {   // the line from the hidden boss through you; it charges down it when the warning ends
  const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1, L = Math.min(260, d + 70);
  hazard(a, { type: 'line', x: a.x, y: a.y, x2: a.x + dx / d * L, y2: a.y + dy / d * L, w: 22, warn: 650, life: 900, k, col, dash: true });
}
function fireRing(w, a) {   // a ring bursting out of the boss, with one gap to step through
  hazard(a, { type: 'ring', x: a.x, y: a.y, r0: 24, r1: 240, warn: 1000, life: 3000, k: 1.2, burn: true, gap: Math.random() * Math.PI * 2, gapW: 0.9, col: '#ff5a1a' });
  floatText(w, a.x, a.y - 44, 'ERUPTION!', '#ff8a4a', 11);
}
function iceSpikes(a, p) {   // two lines of spikes across your path
  for (const off of [-30, 30]) {
    const horiz = Math.random() < 0.5;
    hazard(a, horiz ? { type: 'line', x: p.x - 140, y: p.y + off, x2: p.x + 140, y2: p.y + off, w: 16, warn: 900, life: 1300, k: 0.7, slow: 2000, col: '#bff0ff', spikes: true }
      : { type: 'line', x: p.x + off, y: p.y - 100, x2: p.x + off, y2: p.y + 100, w: 16, warn: 900, life: 1300, k: 0.7, slow: 2000, col: '#bff0ff', spikes: true });
  }
}
function sunFlare(a, n) {   // beams of sunlight from the Sovereign, evenly spread, turning a little each time
  a.flareA = (a.flareA || 0) + 0.5;
  for (let i = 0; i < n; i++) { const an = a.flareA + i / n * Math.PI * 2; hazard(a, { type: 'line', x: a.x, y: a.y, x2: a.x + Math.cos(an) * 280, y2: a.y + Math.sin(an) * 280 * 0.7, w: 18, warn: 950, life: 1300, k: 1.0, burn: true, col: '#ffd23f' }); }
}
// ---------------------------------------------------------------- hazards: strike, linger, expand
const segDist = (px, py, h) => { const vx = h.x2 - h.x, vy = h.y2 - h.y, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((px - h.x) * vx + (py - h.y) * vy) / L2)); return Math.hypot(px - (h.x + vx * t), py - (h.y + vy * t)); };
function hurtHero(w, a, p, h) {
  if (p.dead) return;
  dealDamage(w, a, p, { base: (a.atk || 10) * h.k, spell: true, el: h.burn ? 'fire' : h.slow ? 'ice' : 'earth', launch: h.launch ? 160 : 0 });
  if (h.slow) p.status.slow = Math.max(p.status.slow || 0, h.slow);
  if (h.burn && typeof applyStatus === 'function') applyStatus(p, 'fire', (a.atk || 10) * 0.3);
  if (h.poison) applyStatus(p, 'poison', (a.atk || 10) * 0.25);
}
function updateHazards(w, a, p, dt) {
  for (const h of a.hazards) {
    h.t += dt;
    if (h.follow && h.t < h.warn) { h.x = a.x; h.y = a.y; }
    const live = h.t >= h.warn;
    if (h.type === 'circle' && live && !h.hit) {
      h.hit = true; if (Math.hypot(p.x - h.x, (p.y - h.y) * 1.4) < h.r) hurtHero(w, a, p, h);
      for (let i = 0; i < 10; i++) { const an = Math.random() * Math.PI * 2; w.particles.push({ x: h.x + Math.cos(an) * h.r * 0.5, y: h.y + Math.sin(an) * h.r * 0.3, vx: Math.cos(an) * 60, vy: -80 - Math.random() * 60, t: 0, life: 450, col: h.col, size: 2.5, drag: 0.9 }); }
    }
    if (h.type === 'line' && live && !h.hit) {
      h.hit = true; if (segDist(p.x, p.y, h) < h.w / 2 + 6) hurtHero(w, a, p, h);
      if (h.dash) { const end = dashEnd(w, a, h); a.x = end.x; a.y = end.y; a.alpha = 1; w.shake = Math.max(w.shake || 0, 4); }
    }
    if (h.type === 'pool' && live) { h.tick = (h.tick || 0) - dt; if (h.tick <= 0 && Math.hypot(p.x - h.x, (p.y - h.y) * 1.5) < h.r) { h.tick = 500; hurtHero(w, a, p, h); } }
    if (h.type === 'ring' && live && !h.hit) {
      const q = (h.t - h.warn) / (h.life - h.warn), rr = h.r0 + (h.r1 - h.r0) * q, dd = Math.hypot(p.x - h.x, (p.y - h.y) * 1.6);
      let ang = Math.atan2((p.y - h.y) * 1.6, p.x - h.x) - h.gap; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(dd - rr) < 9 && Math.abs(ang) > h.gapW / 2) { h.hit = true; hurtHero(w, a, p, h); }
    }
  }
  a.hazards = a.hazards.filter(h => h.t < h.life);
}
// ---------------------------------------------------------------- drawing (on the ground, before the actors)
function drawBossFx(w, now) {
  for (const a of w.actors) {
    if (!a.hazards || !a.hazards.length) continue;
    for (const h of a.hazards) {
      const warn = h.t < h.warn, k = Math.min(1, h.t / h.warn), pulse = 0.6 + 0.4 * Math.sin(now / 70);
      ctx.save();
      if (h.type === 'circle') {
        if (warn) {   // the telegraph: a ring closing on its fill
          // (a dark edge under each ring, so a pale warning still reads on bright grass)
          const ring = r => { ctx.beginPath(); ctx.ellipse(h.x, h.y, r, r / 1.4, 0, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(8,16,48,0.8)'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = hexA(h.col, 0.8 + 0.2 * pulse); ctx.lineWidth = 1.6; ctx.stroke(); };
          ctx.globalAlpha = 0.16 + 0.26 * k; ctx.fillStyle = mixCol(h.col, '#0a1040', 0.6); ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r / 1.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          ctx.fillStyle = hexA(h.col, 0.14 + 0.22 * k); ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * k, h.r * k / 1.4, 0, 0, Math.PI * 2); ctx.fill();
          ring(h.r); ring(Math.max(1, h.r * k));
        } else {      // the strike
          const q = (h.t - h.warn) / (h.life - h.warn); ctx.globalAlpha = 1 - q;
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(h.col, 0.5); ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * (1 + q * 0.3), h.r / 1.4 * (1 + q * 0.3), 0, 0, Math.PI * 2); ctx.fill();
          if (h.roots) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#4a3a1a'; for (let i = 0; i < 5; i++) { const rx = h.x - h.r * 0.6 + i * h.r * 0.3, ht = 14 * (1 - q) * (0.6 + (i % 2) * 0.5); ctx.beginPath(); ctx.moveTo(rx - 2.5, h.y); ctx.lineTo(rx, h.y - ht); ctx.lineTo(rx + 2.5, h.y); ctx.fill(); } }
        }
      } else if (h.type === 'line') {
        const an = Math.atan2(h.y2 - h.y, h.x2 - h.x), L = Math.hypot(h.x2 - h.x, h.y2 - h.y);
        ctx.translate(h.x, h.y); ctx.rotate(an);
        if (warn) { ctx.fillStyle = hexA(h.col, 0.1 + 0.2 * k); ctx.fillRect(0, -h.w / 2, L, h.w); ctx.strokeStyle = hexA(h.col, 0.55 + 0.35 * pulse); ctx.lineWidth = 1; ctx.strokeRect(0, -h.w / 2, L * k, h.w); }
        else {
          const q = (h.t - h.warn) / (h.life - h.warn); ctx.globalAlpha = 1 - q; ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createLinearGradient(0, -h.w / 2, 0, h.w / 2); g.addColorStop(0, hexA(h.col, 0)); g.addColorStop(0.5, hexA(h.col, 0.85)); g.addColorStop(1, hexA(h.col, 0));
          ctx.fillStyle = g; ctx.fillRect(0, -h.w / 2, L, h.w);
          if (h.spikes) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#dff6ff'; for (let s = 6; s < L; s += 12) { ctx.beginPath(); ctx.moveTo(s - 3, 4); ctx.lineTo(s, -8 * (1 - q)); ctx.lineTo(s + 3, 4); ctx.fill(); } }
        }
      } else if (h.type === 'pool') {
        const fade = Math.min(1, (h.life - h.t) / 600);
        if (warn) { ctx.strokeStyle = hexA(h.col, 0.7); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r / 1.5, 0, 0, Math.PI * 2); ctx.stroke(); }
        else {
          ctx.globalAlpha = fade; const g = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r); const P = h.pal || ['#ffe08a', '#ff6a1a', 'rgba(120,20,0,0.6)']; g.addColorStop(0, P[0]); g.addColorStop(0.4, P[1]); g.addColorStop(1, P[2]);
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r / 1.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,240,180,0.8)'; for (let i = 0; i < 3; i++) { const q = ((now / 700) + i / 3) % 1; ctx.globalAlpha = fade * (1 - q); ctx.beginPath(); ctx.arc(h.x - 8 + i * 8, h.y - q * 4, 1.5 + q * 2, 0, Math.PI * 2); ctx.fill(); }   // bubbling
        }
      } else if (h.type === 'ring') {
        const gs = h.gap - h.gapW / 2, ge = h.gap + h.gapW / 2;
        const arc = (r, lw, col) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(h.x, h.y, r, r / 1.6, 0, ge, gs + Math.PI * 2); ctx.stroke(); };
        if (warn) { ctx.setLineDash([4, 4]); arc(h.r1 * 0.5, 1, hexA(h.col, 0.5 + 0.3 * pulse)); ctx.setLineDash([]); ctx.fillStyle = hexA('#8fffd0', 0.8); const gx = h.x + Math.cos(h.gap) * h.r1 * 0.5, gy = h.y + Math.sin(h.gap) * h.r1 * 0.5 / 1.6; ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill(); }   // the safe gap, marked green
        else { const q = (h.t - h.warn) / (h.life - h.warn), rr = h.r0 + (h.r1 - h.r0) * q; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - q * 0.6; arc(rr, 9, hexA(h.col, 0.55)); arc(rr, 3, hexA('#ffe08a', 0.9)); }
      }
      ctx.restore();
    }
    // the unseen: only its eyes show while it is faded; the frost shield as a ring of ice
    if (a.fadeT > 0 && !a.dead) { const ey = a.y - (a.h || 26) * (a.scale || 1) * 0.75; ctx.fillStyle = '#ff3a3a'; ctx.fillRect(a.x - 5, ey, 3, 2); ctx.fillRect(a.x + 2, ey, 3, 2); }
    // (no oval round an ice shield since 2026-12-28: it is the small bar under its health, world.js drawNameplate)
  }
}
// ---------------------------------------------------------------- the boss bar (top centre, when you are near one)
function drawBossBar(game, w, now) {
  const p = w && w.player; if (!p || (w.overworld && inTown(p.x))) return;
  let b = null, bd = 420;
  for (const a of w.actors) if ((a.kit || a.dojoMaster || a.wboss) && !a.dead) { const d = Math.hypot(a.x - p.x, a.y - p.y) * (a.wboss ? 0.1 : 1); if (d < (a.wildKit ? Math.min(bd, WILD_NEAR + 20) : bd)) { bd = d; b = a; } }
  if (!b) return; if (typeof MSGF === 'object') MSGF.up = performance.now();
  // built from the hero's own HUD art so it stays pixel: the navy panel with its gold scrollwork, the HP bar and its frame, and the boss's face in a HUD slot
  const K = KITS[b.kit] || { col: '#ffd27a', phases: [], name: b.label }, W = 300, H = 36, x = VW / 2 - W / 2, y = VH - 94, f = hpFrac(b), lock = b.ward && b.guardian != null, col = lock ? '#9a98a6' : b.ward ? '#c8a8ff' : K.col, low = f < 0.25, rage = b.kitPhase > 0;
  const name = (b.trial ? `Trial ${b.trial} · ` : '') + (b.wildKit || b.dojoMaster || b.sqBoss || b.raid || b.wboss ? b.label || SPECIES[b.sp].name : K.name), tag = b.wboss ? b.wboss.tag || 'World boss' : lock ? 'No damage yet' : b.ward && b.wardWhy ? `WARDED: ${b.wardWhy}` : rage ? 'ENRAGED' : b.wildKit ? K.name : '';
  ctx.save(); hudNine('assets/hud_panel_warm.png', x, y, W, H, 0.5);
  if (low) { ctx.fillStyle = `rgba(220,30,30,${0.14 + 0.1 * Math.sin(now / 160)})`; ctx.fillRect(x + 6, y + 5, W - 12, H - 10); }
  // the face
  const S = 24, fx = x + 7, fy = y + 6; hudNine('assets/hud_slot_warm.png', fx - 3, fy - 3, S + 6, S + 6, 0.3); ctx.fillStyle = mixCol('#0a0610', col, 0.3); ctx.fillRect(fx, fy, S, S);
  ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, S, S); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (b.charId) partnerPortrait({ id: b.charId }, fx + S / 2, fy + S + 1, S, S, false, 0); else if (b.sp && D.monsters[b.sp]) monsterPreview(b.sp, fx, fy, S, S, b.tier || 0, 0); else text('☠', fx + S / 2, fy + S / 2, col, 14);
  ctx.restore(); if (b.tier != null) text(RANKS[b.tier], fx + S - 1, fy + S - 3, rankColor(b.tier, now), 6.5, 'right');
  // the name, what kind of fight it is, and the bar under them
  const tx = fx + S + 7, bw = x + W - 9 - tx; text(name.toUpperCase(), tx + 2, y + 10, '#fff4e0', 7.5, 'left'); if (tag) text(tag.toUpperCase(), tx + bw - 2, y + 10.2, rage && !b.ward ? '#ff8a6a' : lock ? '#f0e8ff' : col, lock ? 7 : 5.5, 'right');
  b.barG = b.barG == null ? f : Math.max(f, b.barG - 0.0045);
  capsuleBar(tx + 3, y + 18, bw - 6, 9, f, hpGhost(b, 'ghBoss', f, now), [mixCol(col, '#ffffff', 0.45), col, mixCol(col, '#000000', 0.6)], now, false);
  if (b.iceShield > 0) { ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.fillRect(tx + 3, y + 18, (bw - 6) * f * (b.iceShield / b.iceShieldMax), 1.6); }
  hudBar('assets/hud_bar_a_warm.png', tx, y + 16, bw);
  ctx.fillStyle = '#fff4c0'; for (const ph of K.phases) ctx.fillRect(Math.round(tx + 3 + (bw - 6) * ph), y + 17, 1, 11);   // the phase marks
  if (lock) gwLock(tx + bw / 2 - 3.5, y + 18.5); else text(`${Math.ceil(f * 100)}%`, tx + bw - 8, y + 22.6, low ? '#ffb0a0' : '#ffffff', 6.5, 'right');
  ctx.restore();
}

;
// ==== js/shadowself.js ====
'use strict';
// THE TRUE VILLAIN IS YOU (2026-11-19, the user: "the true villain is you but a shadow version of yourself, with the exact same
// abilities and skills the hero has, but maxed out"). When the Sun Sovereign falls in the Sun Temple, its shell cracks and your
// SHADOW steps out of the light, UMBRA, with a name of its own (the user did not want it wearing the hero's name): your class, your look, your deck and skill cards, your equipped gear, all of it maxed:
//   - level MAX_LV, with every stat point spent in the same shares as yours (evenly if you have spent none)
//   - every card at the top rank (SSS+), every piece of equipped gear remade at the top tier
//   - HP x SHADOW.hp, so it lasts like a last boss
// It fights as a hero does (combos, dashes, guards, your three cards and your Layer), driven by the arena's computer player
// (world.js cpuInput). Beat it and the story ends; the epilogue says so. It is the last step of Chapter IV, so the chapter's
// tracker reads "Defeat your Shadow" once it has risen. Saved as pr.story.shadowRisen (the Sovereign is not fought again).
const SHADOW = { name: 'Umbra', title: 'your Shadow', hp: 3, tier: 9, gearTier: 9, filter: 'brightness(0.32) saturate(0.35) hue-rotate(230deg) contrast(1.25) drop-shadow(0 0 2px #8a3aff) drop-shadow(0 0 4px rgba(120,40,255,0.6))', col: '#b07aff', near: 700 };
const SHADOW_RISE = [
  'The Sovereign\'s shell cracks open… and someone steps out of the light.',
  'It has your face. Your stance. Your cards, held the way you hold them.',
  '"Did you think the seals were holding IT? They were holding ME."',
  '"Every Guardian you broke, every card you drew, every step from Hearthvale. I learned it all, and I learned it better."',
  '"I am everything you could ever be. Call me Umbra. Let us see which of us is real."',
];
// your shadow's profile: a copy of yours, maxed out
function shadowProfile(pr) {
  const S = JSON.parse(JSON.stringify(pr));
  S.lv = Math.max(MAX_LV, pr.lv || 1);
  const total = (S.lv - 1) * POINTS_PER_LV, spent = ATTRS.reduce((s, A) => s + attrOf(pr, A.id), 0);
  S.attr = {}; let left = total;
  ATTRS.forEach((A, i) => { const n = i === ATTRS.length - 1 ? left : Math.floor(total * (spent ? attrOf(pr, A.id) / spent : 1 / ATTRS.length)); S.attr[A.id] = n; left -= n; });
  S.cards = (S.cards || []).map(c => ({ ...c, tier: SHADOW.tier }));
  for (const slot of GEAR_SLOTS) {
    const g = (S.gear || []).find(q => q.uid === (S.eq || {})[slot]); if (!g) continue;
    let G2 = null; try { G2 = makeGear(slot, SHADOW.gearTier, S.cls); } catch (e) {}
    if (G2) { G2.uid = g.uid; if (g.look != null) G2.look = g.look; G2.dur = null; S.gear[S.gear.indexOf(g)] = G2; }
  }
  return S;
}
function spawnShadow(game, w, x, y) {
  if (w.actors.some(a => a.shadowSelf && !a.dead)) return;
  const pr = game.profile, at = findOpen(w, x, y), a = makePlayerActor(shadowProfile(pr), 1, at.x, at.y);
  a.maxHp = a.hp = Math.round(a.maxHp * SHADOW.hp); a.mp = a.maxMp;
  Object.assign(a, { shadowSelf: true, label: SHADOW.name, marker: SHADOW.col, dir: dirTo(w.player.x - at.x, w.player.y - at.y) });
  w.actors.push(a);
  if (typeof spawnFamiliars === 'function') try { spawnFamiliars(w, a); } catch (e) {}
  return a;
}
// the Sovereign falls: its shell cracks, the shadow rises (instead of the ending)
{
  const sk = storyKill;
  storyKill = (game, w, m) => {
    const pr = game.profile, S = pr && storyState(pr);
    if (m && m.storyFinal && S && !S.won) {
      S.shadowRisen = true; game.save();
      w.flash = { t: 0, dur: 1200, col: '#2a0a4a' }; w.shake = Math.max(w.shake || 0, 6);
      const x = m.x, y = m.y, d = dialogMenu('???', SHADOW_RISE[0], null); d.pages = SHADOW_RISE.slice(1);
      d.onDone = () => { spawnShadow(game, game.world, x, y); game.toast(`${SHADOW.name.toUpperCase()}, YOUR SHADOW, RISES`, SHADOW.col); };
      game.openMenu(d); return;
    }
    return sk(game, w, m);
  };
}
// once risen, the temple holds your shadow, not the Sovereign; the tracker says so
{
  const sf = spawnFinal;
  spawnFinal = (game, w) => {
    const S = storyState(game.profile); if (!S.shadowRisen) return sf(game, w);
    const at = finalSpot(w); if (!at || w.actors.some(a => a.shadowSelf && !a.dead) || game.menu) return;
    if (Math.abs(w.player.x - at.x) > SHADOW.near) return;
    spawnShadow(game, w, at.x, at.y);
    if (!w._shadowSeen) { w._shadowSeen = true; game.toast(`${SHADOW.name}, your shadow, is waiting in the Sun Temple`, SHADOW.col); }
  };
  const st0 = storyTick;
  storyTick = (game, w) => {
    const pr = game.profile, S = pr && storyState(pr), F = CHAPTERS[3] && CHAPTERS[3].steps.find(s => s.id === 'final');
    if (F) { F._t0 = F._t0 || F.text; F.text = S && S.shadowRisen ? `Defeat ${SHADOW.name}, your Shadow, in the Sun Temple` : F._t0; }
    return st0(game, w);
  };
}
// it falls: the story ends
{
  const k0 = kill;
  kill = (world, a) => {
    if (!a.shadowSelf) return k0(world, a);
    a.dead = true; a.state = 'dead'; setAnim(a, 'down', true); a.leaveT = 1600;
    world.rings.push({ x: a.x, y: a.y, r: 30, t: 0, col: SHADOW.col });
    for (const f of world.actors) if (f.owner === a) f.remove = true;   // (its familiars go with it)
    const game = window.GAME; if (!game || !game.profile) return;
    const S = storyState(game.profile); if (S.won) return;
    S.won = true; S.shadowWon = true; game.save();
    storyEnding(game, world);
  };
  const lf = landlordFade;   // (its body fades, as the landlord does)
  landlordFade = (w, dt) => { for (const a of w.actors) if (a.shadowSelf && a.leaveT != null) { a.leaveT -= dt; a.alpha = Math.max(0, Math.min(1, a.leaveT / 1000)); if (a.leaveT <= 0) a.remove = true; } return lf(w, dt); };
}
// it looks like you, cast in shadow
{
  const af = actorFilter;
  actorFilter = a => a.shadowSelf ? SHADOW.filter : af(a);
}
// UMBRA LAG FIX (2026-12-01, lag report 3JHGGV: "it lagged every time I fought it"). SHADOW.filter has two drop-shadows. The
// hero's sprite frames go through drawFiltered's cache, but the Layer aura, the Ki aura, the sigil, the guard and the other
// drawn pieces were drawn live through that filter every frame: 30 ms to 2 s a frame on a PC once Umbra transcended
// (3 ms without). Now those pieces are drawn with no filter, in a shadow-violet palette of their own (LAYER_ELS.umbra), so
// they still look cast in shadow.
LAYER_ELS.umbra = Object.assign({}, LAYER_ELS.holy, { name: 'Umbral', halo: '#12001f', body: '#5a1aa8', bloom: '#8a3aff', inner: '#d8b8ff', mote: '#b07aff', edge: '#7a2aff', glow: '138,58,255' });
let umbraDrawing = null;
function umbraUnfiltered(fn, auraCol) {
  return function (...A) {
    const a = umbraDrawing;
    if (!a || ctx.filter !== SHADOW.filter) return fn.apply(this, A);
    const el = a.layerEl;
    ctx.save(); ctx.filter = 'none'; a.layerEl = 'umbra';
    if (auraCol) A[2] = '#8a3aff';
    try { return fn.apply(this, A); } finally { a.layerEl = el; ctx.restore(); }
  };
}
{
  let wrapped = false;
  const da = drawActor;
  drawActor = function (a, ...rest) {
    if (!a || !a.shadowSelf) return da.call(this, a, ...rest);
    if (!wrapped) {
      wrapped = true;
      // (wrapped at the first draw, after every script has loaded and added its own wrappers)
      for (const n of ['transcendAura', 'kiAura', 'drawLayerSigil', 'drawGuardianHalo', 'shineMotes', 'drawGuard', 'drawGuardBar', 'drawCounterCue', 'drawFists', 'drawFocus'])
        if (typeof window[n] === 'function') window[n] = umbraUnfiltered(window[n]);
      if (typeof drawAura === 'function') drawAura = umbraUnfiltered(drawAura, true);
    }
    umbraDrawing = a;
    try { return da.call(this, a, ...rest); } finally { umbraDrawing = null; }
  };
}
// its bar at the foot of the screen, as a boss's
{
  const db = drawBossBar;
  drawBossBar = (game, w, now) => {
    const p = w && w.player, a = p && w.actors.find(q => q.shadowSelf && !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < 420);
    if (!a) return db(game, w, now); if (typeof MSGF === 'object') MSGF.up = performance.now();
    const W = 300, H = 30, x = VW / 2 - W / 2, y = VH - 90, f = Math.max(0, a.hp / a.maxHp);
    ctx.save(); hudNine('assets/hud_panel_warm.png', x, y, W, H, 0.5);
    text(`${SHADOW.name.toUpperCase()} · ${SHADOW.title.toUpperCase()}`, VW / 2, y + 9, '#e8d0ff', 8);
    ctx.fillStyle = 'rgba(10,6,20,0.9)'; ctx.fillRect(x + 14, y + 16, W - 28, 7);
    const g = ctx.createLinearGradient(x, 0, x + W, 0); g.addColorStop(0, '#5a1aa8'); g.addColorStop(1, '#c08aff'); ctx.fillStyle = g; ctx.fillRect(x + 14, y + 16, Math.round((W - 28) * f), 7);
    ctx.restore();
  };
}

;
//# sourceMappingURL=zch_23.js.map
