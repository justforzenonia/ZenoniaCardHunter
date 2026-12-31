'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_21.js'] = 1;
// ==== js/hud.js ====
'use strict';
// RPG HUD: a unit frame (portrait, slanted HP/MP bars, EXP line, status icons) and a centred action bar
// (Q/E/R skill slots, the LAYER emblem, the fusion card and dash).

function goldFrameGrad(y, h, g0 = ctx) {   // (g0: another context to make it for, B5's baked LAYER seal)
  const g = g0.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#fff0b0'); g.addColorStop(0.35, '#e0a63a'); g.addColorStop(0.65, '#a8661c'); g.addColorStop(1, '#ffd77a');
  return g;
}
// C9 (2026-11-27): silverGrad() removed here, it was never called.
// Zenonia 2's round action key as a button base (lit version while active)
function bevelBox(x, y, w, h, r = 3, fill = '#1a1220') {
  ctx.fillStyle = goldFrameGrad(y, h); rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = '#4a2a0a'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, h - 0.8, r); ctx.stroke();
  ctx.fillStyle = fill; rrect(ctx, x + 1.6, y + 1.6, w - 3.2, h - 3.2, Math.max(1, r - 1)); ctx.fill();
}
// Bar with gloss, segment ticks, trailing "damage" bar and value text
// C9 (2026-11-27): fancyBar() removed here, it was never called.

// Portrait: the hero's own sprite, framed in a gold medallion, with a level badge

// ---------------------------------------------------------------- unit frame (top corner)
// slanted bar: dark inset trough, fill gradient, damage trail, glossy top, value text
function slantPath(x, y, w, h, k) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - k, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
function slantBar(x, y, w, h, v, trail, cols, str, flip) {
  const TA = trail && trail.a != null ? trail.a : 1; if (trail && trail.v != null) trail = trail.v;   // (trail may be an hpGhost)
  const k = h * 0.7;
  ctx.save();
  if (flip) { ctx.translate(x * 2 + w, 0); ctx.scale(-1, 1); }
  slantPath(x - 1.2, y - 1.2, w + 2.4, h + 2.4, k); ctx.fillStyle = '#05030a'; ctx.fill();
  slantPath(x - 1.2, y - 1.2, w + 2.4, h + 2.4, k); ctx.strokeStyle = 'rgba(224,170,80,0.85)'; ctx.lineWidth = 0.7; ctx.stroke();
  slantPath(x, y, w, h, k); ctx.clip();
  const tg = ctx.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, '#0c0810'); tg.addColorStop(1, '#22182a');
  ctx.fillStyle = tg; ctx.fillRect(x, y, w, h);
  const vv = Math.max(0, Math.min(1, v));
  if (trail > vv && TA > 0) { ctx.fillStyle = `rgba(${HP_GHOST.col},${0.9 * TA})`; ctx.fillRect(x, y, w * Math.min(1, trail), h); }   // the yellow chunk a hit leaves
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, cols[0]); g.addColorStop(0.45, cols[1]); g.addColorStop(1, cols[2]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w * vv, h);
  ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(x, y, w * vv, h * 0.34);
  if (vv > 0 && vv < 1) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x + w * vv - 1, y, 1, h); }   // bright leading edge
  ctx.restore();
  if (str) text(str, flip ? x + 6 : x + w - 6, y + h / 2 + 0.4, '#ffffff', Math.max(5.5, h - 1.6), flip ? 'left' : 'right');
}
// small square status icon with a timer underneath
// ---- buffs and debuffs float over the hero's head (world.js calls drawHeadIcons), not in the HUD: a small row of
// glowing tiles, buffs edged in their colour, debuffs in red, each with the seconds it has left underneath
function heroBuffIcons(a) {
  const out = [], P = window.GAME && GAME.profile, sec = ms => ms / 1000, st = a.status || {};
  if (a.transcend > 0) out.push([layerPal(a).icon, layerPal(a).mote, sec(a.transcend)]);
  if (a.buffAtk > 0) out.push(['⚔', '#8fffd0', sec(a.buffAtk)]);
  if (a.armyAtk > 0 || a.armyDef > 0) out.push([a.armyAtk > 0 ? '⚔' : '🛡', a.armyAtk > 0 ? '#ffb070' : '#9fe0ff', sec(a.transcend || 0)]);   // One Man Army's buff card
  if (a.heatT > 0) out.push(['🔥', '#ff8a3a', sec(a.heatT)]);
  if (a.sharpT > 0) out.push(['✦', '#fff36b', sec(a.sharpT)]);
  if (a.smokeT > 0) out.push(['☁', '#d8e8e0', sec(a.smokeT)]);
  if (a.spellHasteT > 0) out.push(['»', '#9fd8ff', sec(a.spellHasteT)]);
  if (a.wellFed > 0) out.push(['★', '#ffd23f', sec(a.wellFed)]);
  if (P && a === (GAME.world && GAME.world.player)) {
    if (P.meal && a.mealMs > 0) out.push([itemIcon(P.meal.id), '#ffcf7a', sec(a.mealMs)]);
    if (P.snack && a.snackMs > 0) out.push([itemIcon(P.snack.id), '#c8f0a0', sec(a.snackMs)]);
  }
  // debuffs
  const bad = (g, t, key) => out.push([g, '#ff6a5a', t, true, key]);   // (key: its icon tile, debuffs.js dbIcon)
  if (a.exhausted > 0) bad('☠', sec(a.exhausted), 'exhaust');
  if (st.burn) bad('♨', typeof st.burn === 'number' ? sec(st.burn) : st.burn.t > 0 && st.burn.t < 1e6 ? sec(st.burn.t) : null, 'burn');   // (burn is { t, dps }: it now shows its seconds like poison)
  if (st.poison) bad('☣', st.poison.t > 0 && st.poison.t < 1e6 ? sec(st.poison.t) : null, 'poison');
  if (st.freeze) bad('❄', typeof st.freeze === 'number' ? sec(st.freeze) : null, 'freeze');
  if (st.slow) bad('↓', typeof st.slow === 'number' ? sec(st.slow) : null, 'slow');
  if (st.shock) bad('ϟ', typeof st.shock === 'number' ? sec(st.shock) : null, 'shock');
  if (st.crack) bad('✕', typeof st.crack === 'number' ? sec(st.crack) : null, 'crack');
  // the debuffs from debuffs.js (2026-12-22): Doom first, so its countdown is the one you see
  if (typeof DEBUFFS !== 'undefined') for (const k of Object.keys(DEBUFFS)) { const v = st[k]; if (!v) continue; const t = typeof v === 'number' ? v : k === 'petrify' && v.stuck > 0 ? v.stuck : v.t; if (t > 0) (k === 'doom' ? out.unshift.bind(out) : out.push.bind(out))(['!', '#ff6a5a', sec(t), true, k]); }
  return out;
}
// one tile at a time: it cycles to the next buff / debuff every HEAD_CYCLE ms (with a quick fade between), and
// small dots under it show how many there are and which one is up
const HEAD_CYCLE = 1500;
// (2026-12-26) where the tile goes: over the head as always, but where a monster's name, bar or status chips are right there, above your title,
// else beside you. It holds a place for `hold` ms at least, so it doesn't flicker between them.
const HEAD_ICON = { hold: 700, reach: 110 };
function headIconSpot(a, w, base, now) {
  const W = window.GAME && GAME.world, boxes = []; if (!W || !W.actors || W.player !== a) return { x: 0, y: 0 };
  for (const m of W.actors) {
    const B = m.plateBox; if (!B || m === a || m.dead || m.kind !== 'monster' || Math.abs(m.x - a.x) > HEAD_ICON.reach || Math.abs(m.y - a.y) > HEAD_ICON.reach) continue;
    const N = m.plateName, chips = m.status ? STATUS_CHIPS.filter(c => m.status[c[0]]).length * 8 : 0;
    boxes.push([B.x - chips - 2, B.top - 1, B.x + B.w + 2, B.top + B.h + 1]); if (N) boxes.push([N.x - 2, N.y - 4, N.x + N.w + 2, N.y + 4]);
  }
  const tall = a.chance && a.chance.left > 0 ? 24 : 0, spots = [[0, 0], [0, -26 - tall], [-w / 2 - 14, 22], [w / 2 + 14, 22]];
  const free = s => { const x0 = a.x - 8 + s[0], y0 = base - 3 + s[1], x1 = a.x - 8 + w + s[0], y1 = y0 + 14; return !boxes.some(b => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]); };
  if (a._hiSpot == null || !(now - a._hiAt < HEAD_ICON.hold)) { const i = Math.max(0, spots.findIndex(free)); if (i !== a._hiSpot) { a._hiSpot = i; a._hiAt = now; } }
  return { x: spots[a._hiSpot][0], y: spots[a._hiSpot][1] };
}
function drawHeadIcons(a, y, now) {
  const icons = heroBuffIcons(a); if (!icons.length) return;
  const n = icons.length, k = Math.floor(now / HEAD_CYCLE) % n, ph = (now % HEAD_CYCLE) / HEAD_CYCLE;
  const doom = icons[0] && icons[0][4] === 'doom';   // (Doom's countdown stays up, it doesn't take turns)
  const [g, col, secs, debuff, key] = icons[doom ? 0 : k], S = 9, base = y - (a.h || 28) * (a.scale || 1) - 13, at = headIconSpot(a, secs != null ? 26 : 16, base, now), x = Math.round(a.x - S / 2 + at.x), y0 = Math.round(base + at.y);
  const fade = n > 1 ? Math.min(1, ph / 0.12, (1 - ph) / 0.12) : 1, low = secs != null && secs < 3, blink = low && Math.sin(now / 90) < 0;
  // a debuff: its icon tile (debuffs.js dbIcon, the GlitchedSpirit set, 2026-12-22); anything else: the glowing square and mark
  if (debuff && key && typeof dbIcon === 'function' && typeof DBX !== 'undefined' && img(DBX.sheet).naturalWidth) {
    ctx.save(); ctx.globalAlpha = (doom ? 1 : fade) * (blink ? 0.45 : 1);
    dbIcon(key, x - 2.5, y0 - 3, 14, now);
    if (secs != null) text(String(Math.ceil(secs)), x + S + 2, y0 + S / 2 + 0.3, key === 'doom' ? '#ff8a8a' : '#ffffff', key === 'doom' ? 6 : 4, 'left');
    ctx.restore();
  } else {
    ctx.save(); ctx.globalAlpha = fade * (blink ? 0.45 : 1);
    ctx.shadowColor = col; ctx.shadowBlur = 2.5 * RES;
    ctx.fillStyle = debuff ? '#2a0a0e' : '#120a1a'; rrect(ctx, x, y0, S, S, 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = 0.7; rrect(ctx, x + 0.35, y0 + 0.35, S - 0.7, S - 0.7, 2); ctx.stroke();
    if (typeof g === 'number') iconCentered('items', g, x + S / 2, y0 + S / 2, S - 1);
    else text(g, x + S / 2, y0 + S / 2 + 0.3, debuff ? '#ffb0a0' : col, 6);
    if (secs != null) text(String(Math.ceil(secs)), x + S + 1, y0 + S / 2 + 0.3, '#ffffff', 4, 'left');
    ctx.restore();
  }
  if (n > 1) for (let i = 0; i < n; i++) {   // which one of how many
    ctx.fillStyle = i === k ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.fillRect(Math.round(x + S / 2 - (n * 3 - 1) / 2 + i * 3), y0 + S + 1.5, 2, 1);
  }
}
// C9 (2026-11-27): statusIcon() removed here, it was never called.

// Unit frame: no portrait. A gold hex level emblem, then an angled dark plate with gold trim carrying the name,
// a long slanted HP bar (damage trail), MP bar and EXP line; status icons and coins hang underneath.
function levelEmblem(cx, cy, lv, now, hpLow) {
  const R = 13, hex = r => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; i ? ctx.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r) : ctx.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } ctx.closePath(); };
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4 * RES; ctx.shadowOffsetY = 1.5 * RES;
  ctx.fillStyle = goldFrameGrad(cy - R, R * 2); hex(R); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#3a1e04'; ctx.lineWidth = 0.9; hex(R); ctx.stroke();
  const g = ctx.createRadialGradient(cx - 3, cy - 4, 1, cx, cy, R);
  g.addColorStop(0, hpLow ? '#7a1a1a' : '#3a2a6a'); g.addColorStop(1, '#0e0820');
  ctx.fillStyle = g; hex(R - 2.4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.45)'; ctx.lineWidth = 0.6; hex(R - 3.6); ctx.stroke();
  text('LV', cx, cy - 5, '#e8c878', 5);
  text(String(lv || 1), cx, cy + 2.5, '#ffffff', 10);
  if (hpLow) { ctx.save(); ctx.globalAlpha = 0.4 + 0.3 * Math.sin(now / 120); ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 1.6; hex(R + 1.5); ctx.stroke(); ctx.restore(); }
}
// ---------------------------------------------------------------- unit frame helpers
D.uiImgs = ['assets/ui_hud2.png', 'assets/ui_pad2.png', 'assets/ui_actionkey.png', 'assets/ui_actionkey_on.png', 'assets/ui_skillbtn.png', 'assets/ui_status.png', 'assets/ui_status_warm.png', 'assets/ui_crown.png', 'assets/chef_icons.png', 'assets/chef_body.png', 'assets/chef_pan.png'];
const imgReady = src => { const i = img(src); return i && i.complete && i.naturalWidth ? i : null; };
function quickPotion(pr) {
  if (!pr || typeof goodsList !== 'function') return null;
  return goodsList(pr).find(e => GOODS_USE[e.it.sub] && (GOODS_USE[e.it.sub].hp || GOODS_USE[e.it.sub].mp)) || null;
}
// Unit frame (top corner): the hero's portrait in a gold medallion with the level badge, beside a dark glass plate
// edged in gold that carries the name, a long capsule HP bar (damage trail, shield line), the MP bar and an EXP
// line along its foot. Coins, unspent stat points and status icons sit in one row of chips (items have their own belt)
// beneath it. Side 1 (the arena's right player) is the mirror image. In the Wilds the area name is a ribbon at
// the top centre instead of being squeezed into the frame.
const UF = { px: 8, py: 7, pw: 172, ph: 44 };
function capsuleBar(x, y, w, h, v, trail, cols, now, flip, heal) {
  const TA = trail && trail.a != null ? trail.a : 1; if (trail && trail.v != null) trail = trail.v;   // (trail may be an hpGhost)
  v = Math.max(0, Math.min(1, v)); trail = Math.max(v, Math.min(1, trail || 0));
  const r = h / 2, fx = (k, ww) => flip ? x + w - k - ww : x + k;
  // HUD LAYER (2026-11-29): while no hit trail or heal shine shows (and not the low-HP throb), the bar under its light sweep
  // (rim, trough, fill, gloss) and over it (ticks, leading edge, outline) are kept as two pictures per value (hudbake.js
  // hlBake); the sweep is drawn fresh between them, inside the same rounded clip.
  if (typeof hlBake === 'function' && !(trail > v && TA > 0) && !(heal && heal.glow > 0 && v > heal.from) && !/^hsl/.test(cols[0])) {
    const id = x + ',' + y, kb = w + 'x' + h + '|' + (flip ? 1 : 0);
    const under = () => {
      ctx.save();
      ctx.fillStyle = '#04030a'; rrect(ctx, x - 1, y - 1, w + 2, h + 2, r + 1); ctx.fill();
      rrect(ctx, x, y, w, h, r); ctx.clip();
      const tg = ctx.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, '#120c08'); tg.addColorStop(1, '#302014');
      ctx.fillStyle = tg; ctx.fillRect(x, y, w, h);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]);
      ctx.fillStyle = g; ctx.fillRect(fx(0, w * v), y, w * v, h);
      ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.fillRect(fx(0, w * v), y + 0.6, w * v, Math.max(0.8, h * 0.28));
      ctx.restore();
    };
    const over = () => {
      ctx.save(); rrect(ctx, x, y, w, h, r); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let k = 1; k < 10; k++) ctx.fillRect(x + w * k / 10, y + h * 0.55, 0.6, h * 0.45);
      if (v > 0 && v < 1) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(fx(w * v - 1, 1), y, 1, h); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(232,196,120,0.55)'; ctx.lineWidth = 0.6; rrect(ctx, x - 0.6, y - 0.6, w + 1.2, h + 1.2, r + 0.6); ctx.stroke();
    };
    if (!hlBake('cbu|' + id, kb + '|' + v + '|' + cols.join(','), x - 1, y - 1, w + 2, h + 2, 2, under)) under();
    if (v > 0) {
      ctx.save(); rrect(ctx, x, y, w, h, r); ctx.clip();
      const k = ((now / 2600) % 1) * (w + 40) - 20, sx = flip ? x + w - k : x + k;
      const sg = ctx.createLinearGradient(sx - 12, 0, sx + 12, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save(); ctx.beginPath(); ctx.rect(fx(0, w * v), y, w * v, h); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(sx - 12, y, 24, h); ctx.restore();
      ctx.restore();
    }
    if (!hlBake('cbo|' + id, kb + '|' + (v > 0 && v < 1 ? v : v > 0 ? 1 : 0), x - 1, y - 1, w + 2, h + 2, 2, over)) over();
    return;
  }
  ctx.save();
  ctx.fillStyle = '#04030a'; rrect(ctx, x - 1, y - 1, w + 2, h + 2, r + 1); ctx.fill();
  rrect(ctx, x, y, w, h, r); ctx.clip();
  const tg = ctx.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, '#120c08'); tg.addColorStop(1, '#302014');
  ctx.fillStyle = tg; ctx.fillRect(x, y, w, h);
  if (trail > v && TA > 0) { ctx.fillStyle = `rgba(${HP_GHOST.col},${0.92 * TA})`; ctx.fillRect(fx(w * v, w * (trail - v)), y, w * (trail - v), h); }   // the yellow chunk a hit leaves
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]);
  ctx.fillStyle = g; ctx.fillRect(fx(0, w * v), y, w * v, h);
  ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.fillRect(fx(0, w * v), y + 0.6, w * v, Math.max(0.8, h * 0.28));   // gloss
  if (heal && heal.glow > 0 && v > heal.from) {   // a heal: the stretch just regained brightens, and a mint shine sweeps across it
    const hw = w * (v - heal.from), hx = w * heal.from, sw = Math.min(10, hw), p = hx + (hw - sw) * Math.min(1, (1 - heal.glow) / 0.6);
    ctx.fillStyle = `rgba(255,255,255,${0.3 * heal.glow})`; ctx.fillRect(fx(hx, hw), y, hw, h);
    const sg = ctx.createLinearGradient(fx(p, 0), 0, fx(p + sw, 0), 0); sg.addColorStop(0, 'rgba(190,255,215,0)'); sg.addColorStop(0.7, `rgba(190,255,215,${0.9 * heal.glow})`); sg.addColorStop(1, `rgba(255,255,255,${heal.glow})`);
    ctx.fillStyle = sg; ctx.fillRect(fx(p, sw), y, sw, h);
  }
  if (v > 0) {   // a light sweep running along the fill
    const k = ((now / 2600) % 1) * (w + 40) - 20, sx = flip ? x + w - k : x + k;
    const sg = ctx.createLinearGradient(sx - 12, 0, sx + 12, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.beginPath(); ctx.rect(fx(0, w * v), y, w * v, h); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(sx - 12, y, 24, h); ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  for (let k = 1; k < 10; k++) ctx.fillRect(x + w * k / 10, y + h * 0.55, 0.6, h * 0.45);   // 10% ticks
  if (v > 0 && v < 1) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(fx(w * v - 1, 1), y, 1, h); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,196,120,0.55)'; ctx.lineWidth = 0.6; rrect(ctx, x - 0.6, y - 0.6, w + 1.2, h + 1.2, r + 0.6); ctx.stroke();
}
// a small rounded chip under the frame; returns its width
// (HL_CHIP.quiet: the chips row was stamped from its kept picture; hudChip is still called for each chip, drawing nothing, so
// what wraps it, zscreens.js's click to open the wallet, works as before)
const HL_CHIP = { quiet: false };
function hudChip(x, y, w, border, fill = 'rgba(56,36,22,0.92)') {   // (warm cocoa, 2026-11-06: it was navy)
  if (HL_CHIP.quiet) return w;
  ctx.fillStyle = fill; rrect(ctx, x, y, w, 12, 6); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 0.7; rrect(ctx, x + 0.35, y + 0.35, w - 0.7, 11.3, 6); ctx.stroke();
  return w;
}
// the area name as a ribbon at the top centre (adventure only)
function drawAreaRibbon(name, now) {
  if (!name) return;
  const w = Math.min(260, textW(name, 7.5) + 34), x = VW / 2 - w / 2, y = 4;
  // PHONE COSTS (2026-11-28): the shadowed plate is baked once per width (hbStamp, hudbake.js)
  const plate = c => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 3 * RES; c.shadowOffsetY = 1 * RES;
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(26,17,11,0)'); g.addColorStop(0.15, 'rgba(26,17,11,0.88)'); g.addColorStop(0.85, 'rgba(26,17,11,0.88)'); g.addColorStop(1, 'rgba(26,17,11,0)');
    c.fillStyle = g; c.fillRect(x, y, w, 14); c.restore();
  };
  if (!(typeof hbStamp === 'function' && hbStamp('aribbon|' + RES, x, y, w, 14, Math.ceil(3 * RES * 1.5 + RES) + 2, plate))) plate(ctx);
  const lg = ctx.createLinearGradient(x, 0, x + w, 0);
  lg.addColorStop(0, 'rgba(232,190,100,0)'); lg.addColorStop(0.5, 'rgba(232,190,100,0.9)'); lg.addColorStop(1, 'rgba(232,190,100,0)');
  ctx.fillStyle = lg; ctx.fillRect(x, y, w, 0.8); ctx.fillRect(x, y + 13.2, w, 0.8);
  for (const s of [-1, 1]) { const dx = VW / 2 + s * (w / 2 - 14); ctx.fillStyle = '#e8be64'; ctx.save(); ctx.translate(dx, y + 7); ctx.rotate(Math.PI / 4); ctx.fillRect(-1.6, -1.6, 3.2, 3.2); ctx.restore(); }
  text(name, VW / 2, y + 7.4, '#f4ecd8', 7.5);
}
// EXP FILLS UP: the hero's EXP line slides up to its new length over a moment, and the part just earned glints white
// before turning gold (a level up just snaps: it has its own fanfare). Kept outside the profile so it is never saved.
const EXPFX = { k: null, lv: 0, from: 0, at: 0, t: 0 };
function expFx(pr, k, now) {
  const E = EXPFX, dt = Math.min(80, now - (E.t || now)); E.t = now;
  if (E.k == null || pr.lv !== E.lv || k < E.k - 0.0005) { E.k = k; E.lv = pr.lv; E.from = k; E.to = k; E.at = 0; return { k, from: k, glint: 0 }; }
  if (k > E.to + 0.0005) { if (!(now - E.at < 500)) E.from = E.k; E.at = now; E.to = k; }   // (new EXP since the last look)
  E.k += (k - E.k) * Math.min(1, dt / 120); if (k - E.k < 0.002) E.k = k;
  return { k: E.k, from: E.from, glint: E.at ? Math.max(0, 1 - (now - E.at) / 500) : 0 };
}
// GOLD COUNTS UP: after a gain the gold chip counts up to the new total over about 0.4 s and glows warm white for a moment;
// spending (or a new hero) just snaps. Kept outside the profile so nothing is saved.
const GOLDFX = { v: null, at: 0, t: 0 }, COINFX = { v: null, at: 0, t: 0 }, EATFX = { v: null, at: 0, t: 0 };   // (coins count up the same way)
function goldFx(gold, now, G = GOLDFX) {
  const dt = Math.min(80, now - (G.t || now)); G.t = now;
  if (G.v == null || gold < G.v) { G.v = gold; G.to = gold; return { v: Math.floor(gold), glow: 0 }; }   // (a drop snaps, and the next gain glows from there)
  if (gold > G.to) G.at = now; G.to = gold;
  if (G.v < gold) G.v = Math.min(gold, G.v + Math.max(1, (gold - G.v) * Math.min(1, dt / 90)));
  return { v: Math.floor(G.v), glow: G.at ? Math.max(0, 1 - (now - G.at) / 600) : 0 };
}
// B5: the low-HP vignette's gradient, kept per screen size
const HUD_VIG = { g: null, w: 0, h: 0 };
function drawHUD(a, side, now, label) {
  const flip = side === 1, X = (x, w = 0) => flip ? VW - x - w : x, al = flip ? 'right' : 'left';
  a.hpTrail = a.hpTrail == null ? a.hp : Math.max(a.hp, a.hpTrail - a.maxHp * 0.0045);
  const hpLow = a.hp / a.maxHp < 0.3;
  if (hpLow && side === 0) {   // low HP: the screen edges throb red
    const k = 0.5 + 0.5 * Math.sin(now / 160);
    // B5: one gradient per screen size, its outer stop at full strength; the throb is globalAlpha (the same colours: the
    // gradient's alpha runs 0 -> 1 and is scaled by the same amount the old stop carried)
    if (!HUD_VIG.g || HUD_VIG.w !== VW || HUD_VIG.h !== VH) {
      const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VW * 0.62);
      vg.addColorStop(0, 'rgba(160,0,0,0)'); vg.addColorStop(1, 'rgba(170,0,0,1)'); HUD_VIG.g = vg; HUD_VIG.w = VW; HUD_VIG.h = VH;
    }
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (0.25 + 0.2 * k); ctx.fillStyle = HUD_VIG.g; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = ga;
  }
  const world = window.GAME && GAME.profile && GAME.scene === 'world' && side === 0;
  const pr = world ? GAME.profile : null;
  // ---- the plate: Mana Soul's navy panel with its gold scrollwork (a red wash when HP is low)
  const { px, py, pw, ph } = UF;
  const nx = X(px + 8), name = `Lv ${a.lv || 1}${world && pr && pr.asc && pr.asc.lv ? ` ✦${pr.asc.lv}` : ''}  ` + (world ? ((pr.look && pr.look.name) || 'Hero') + (pr.look && pr.look.title ? ' ' + pr.look.title : '') : label), cls = world ? className(pr.cls) : '';
  const belt = world && typeof dojoBeltOf === 'function' ? dojoBeltOf(pr) : null;   // your dojo belt (dojolesson.js), after the class
  // (raid update item 10: a regressed hero's name in pearl, pearl.js: the level as before, then the name with its rule and seal)
  const rgN = world && !flip && typeof pearlRg === 'function' ? pearlRg(pr) : 0, pre = `Lv ${a.lv || 1}${world && pr && pr.asc && pr.asc.lv ? ` ✦${pr.asc.lv}` : ''}  `;
  const nameW = () => rgN ? textW(pre, 7.5) + pearlW(name.slice(pre.length), 7.5, rgN) : textW(name, 7.5);
  // HUD LAYER (2026-11-29): the plate and its name line are kept as one picture per name, class and belt (hudbake.js hlBake);
  // live while HP is low (the red wash throbs)
  const plate = () => {
  hudNine('assets/hud_panel_warm.png', X(px - 4, pw + 8), py - 5, pw + 8, ph + 8, 0.5);
  if (hpLow) { ctx.fillStyle = `rgba(220,30,30,${0.1 + 0.08 * Math.sin(now / 160)})`; ctx.fillRect(X(px + 2, pw - 4), py, pw - 4, ph - 3); }
  // ---- name line: the hero's name, then the class in gold
  ctx.save(); ctx.beginPath(); ctx.rect(X(px + 6, pw - 12), py + 1, pw - 12, rgN ? 12.5 : 11); ctx.clip();
  if (rgN) { text(pre, nx, py + 7, '#fff4e0', 7.5, 'left'); pearlName(name.slice(pre.length), nx + textW(pre, 7.5), py + 7, 7.5, rgN, 'left'); }
  else text(name, nx, py + 7, '#fff4e0', 7.5, al);
  if (cls) text(cls.toUpperCase(), nx + (flip ? -1 : 1) * (nameW() + 6), py + 7.3, '#e8be64', 5.5, al);
  if (belt && cls) { const off = nameW() + 6 + textW(cls.toUpperCase(), 5.5) + 5; drawBeltChip(belt, flip ? nx - off - 12 : nx + off, py + 7, 0.8); }
  ctx.restore();
  };
  if (hpLow || !(typeof hlBake === 'function' && hlBake('uf|' + side, 'uf|' + side + '|' + name + '|' + rgN + '|' + cls + '|' + (belt ? belt.col + '/' + belt.edge : ''), X(px - 4, pw + 8), py - 5, pw + 8, ph + 8, 3, plate))) plate();
  // ---- bars
  const bx = px + 12, bw = pw - 24;
  const hpCols = hpLow ? [`hsl(0,100%,${70 + 10 * Math.sin(now / 120)}%)`, '#e8201a', '#6a0808'] : ['#ff9a7a', '#e2362a', '#7a1010'];
  if (a.hudHpSeen != null && a.hp - a.hudHpSeen >= a.maxHp * 0.02) { if (!(now - (a.healAt || 0) < 600)) a.healFrom = a.hudHpSeen / a.maxHp; a.healAt = now; }   // (a real heal, not a regen tick)
  a.hudHpSeen = a.hp;
  capsuleBar(X(bx + 3, bw - 6), py + 13, bw - 6, 9, a.hp / a.maxHp, hpGhost(a, 'ghHud', Math.max(0, a.hp / a.maxHp), now), hpCols, now, flip, a.healAt ? { from: a.healFrom, glow: Math.max(0, 1 - (now - a.healAt) / 600) } : null);
  if (a.shield > 0) { const sw = (bw - 6) * Math.min(1, a.shield / a.maxHp); ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.fillRect(X(bx + 3, sw), py + 13, sw, 1.6); }
  // (HUD layer: the bar's gold frame and its numbers kept as one picture per value shown, hudbake.js hlBake)
  const hpTop = () => {
  hudBar('assets/hud_bar_a_warm.png', X(bx, bw), py + 11, bw);
  text(`${Math.ceil(a.hp)} / ${a.maxHp}`, X(bx + bw - 8), py + 17.6, '#ffffff', 6.5, flip ? 'left' : 'right');
  text('HP', X(bx + 7), py + 17.6, 'rgba(255,230,220,0.85)', 5.5, al);
  };
  if (!(typeof hlBake === 'function' && hlBake('hpf|' + side, 'hpf|' + Math.ceil(a.hp) + '/' + a.maxHp, X(bx, bw), py + 9, bw, 18, 4, hpTop))) hpTop();
  const mw = bw * 0.72;
  capsuleBar(X(bx + 5, mw - 10), py + 31, mw - 10, 6, a.mp / a.maxMp, 0, ['#a8e4ff', '#2a7ef0', '#0e2a7a'], now, flip);
  const mpShort = a.mpShort && now - a.mpShort.at < 700;
  // (HUD layer: as the HP bar's, while no NOT ENOUGH MP blink is showing between the frame and the numbers)
  const mpTop = () => {
  hudBar('assets/hud_bar_b_warm.png', X(bx, mw), py + 28, mw);
  text(`${Math.floor(a.mp)} / ${a.maxMp}`, X(bx + mw - 8), py + 34, '#e8f4ff', 5, flip ? 'left' : 'right');
  text('MP', X(bx + 8), py + 34, 'rgba(220,236,255,0.85)', 4.5, al);
  };
  if (mpShort || !(typeof hlBake === 'function' && hlBake('mpf|' + side, 'mpf|' + Math.floor(a.mp) + '/' + a.maxMp, X(bx, mw), py + 26, mw, 14, 4, mpTop))) {
  hudBar('assets/hud_bar_b_warm.png', X(bx, mw), py + 28, mw);
  if (mpShort) {   // NOT ENOUGH MP: the bar blinks blue-white and a white tick marks what the spell needs
    const k = (now - a.mpShort.at) / 700, on = Math.floor(k * 6) % 2 === 0, mx = bx + 5, mwi = mw - 10, nx = mx + mwi * Math.min(1, a.mpShort.need / a.maxMp);
    if (on) { ctx.save(); ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 1; rrect(ctx, X(mx - 1, mwi + 2), py + 30, mwi + 2, 8, 4); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = `rgba(255,255,255,${0.95 * (1 - k * k)})`; ctx.fillRect(X(nx - 0.5, 1), py + 29.5, 1, 9);
  }
  text(`${Math.floor(a.mp)} / ${a.maxMp}`, X(bx + mw - 8), py + 34, '#e8f4ff', 5, flip ? 'left' : 'right');
  text('MP', X(bx + 8), py + 34, 'rgba(220,236,255,0.85)', 4.5, al);
  }
  // EXP: a thin gold line along the plate's foot
  const ew = pw - 22, ex = px + 11, k = pr ? Math.min(1, (pr.exp || 0) / expBarNeed(pr)) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(X(ex, ew), py + ph - 4.5, ew, 2);
  if (pr) {
    const eg = ctx.createLinearGradient(X(ex), 0, X(ex + ew), 0); eg.addColorStop(0, '#a8661c'); eg.addColorStop(1, '#ffe08a');
    const fx = flip ? { k, glint: 0 } : expFx(pr, k, now);
    ctx.fillStyle = eg; ctx.fillRect(X(ex, ew * fx.k), py + ph - 4.5, ew * fx.k, 2);
    if (fx.glint > 0) { ctx.fillStyle = `rgba(255,255,255,${0.9 * fx.glint})`; ctx.fillRect(X(ex + ew * fx.from, ew * (fx.k - fx.from)), py + ph - 5, ew * Math.max(0, fx.k - fx.from), 3); }   // (the newly earned part glints)
    if (pr.restedExp > 0) { const r = Math.min(1 - k, pr.restedExp / expBarNeed(pr)); ctx.fillStyle = 'rgba(120,190,255,0.75)'; ctx.fillRect(X(ex + ew * k, ew * r), py + ph - 4.5, ew * r, 2); }   // rested EXP: how far the double-EXP pool reaches (sessionrecap.js)
    text(`EXP ${Math.floor(k * 100)}%`, X(px + pw - 12), py + 34, '#e8c878', 5.5, flip ? 'left' : 'right');
  }
  // ---- chips under the frame: coins, stat points, quick potion, status effects
  let cx = px + 4; const cy = py + ph + 5, chip = (w, border) => { const x = X(cx, w); hudChip(x, cy, w, border); cx += w + 4; return x; };
  // (2026-12-22: none in the online raid's arena, the calm fight screen: onlineraid.js orArena)
  if (pr && !(typeof orArena === 'function' && orArena(GAME))) {
    // HUD LAYER (2026-11-29): the coin, gold, Souls and hunger chips are kept as one picture per shown value (hudbake.js hlBake);
    // live while a value counts up or glows, the bread hops, or you are starving (the edge throbs). The values are worked
    // out first (the count-ups step once a frame as before), then the row is drawn or stamped.
    const cs = String(pr.coins || 0), gs = String(pr.gold || 0), ss = String(pr.souls || 0), hu = pr.hunger ?? 80, hs = hungerState(hu);
    const cf = flip ? { v: pr.coins || 0, glow: 0 } : goldFx(pr.coins || 0, now, COINFX);
    const gf = flip ? { v: pr.gold || 0, glow: 0 } : goldFx(pr.gold || 0, now);
    const ef = flip ? { v: hu, glow: 0 } : goldFx(hu, now, EATFX), eatHop = ef.glow > 0.5 ? Math.sin((1 - ef.glow) * 2 * Math.PI) * 1.5 : 0;   // EATING: the bar fills up smoothly with a white shine and the bread hops
    const wc = textW(cs, 7) + 20, wg = textW(gs, 7) + 24, ws = textW(ss, 7) + 20, cx0 = cx;
    let x, xg, xs, xh;
    const chips = (icons = true) => {
    cx = cx0;
    x = chip(wc, 'rgba(232,190,100,0.6)');
    if (icons) coinIcon(x + 7, cy + 6, 9);
    text(String(cf.v), x + 13, cy + 6.3 - cf.glow * 1.2, cf.glow > 0 ? mixCol('#ffd23f', '#ffffff', cf.glow * 0.8) : '#ffd23f', 7, 'left');
    xg = chip(wg, 'rgba(255,210,80,0.6)');
    if (icons) iconCentered('items', homeIcon(21), xg + 8, cy + 6, 9);
    text(gf.v + ' G', xg + 14, cy + 6.3 - gf.glow * 1.2, gf.glow > 0 ? mixCol('#ffe9a8', '#ffffff', gf.glow * 0.8) : '#ffe9a8', 7, 'left');   // (it counts up and hops a touch on a gain)
    // SOULS (2026-11-20, the user: "soul currency isnt showing up"): melted spare cards (bigsummon.js), shown beside the gold: a small violet flame
    xs = chip(ws, 'rgba(90,224,168,0.6)');
    drawSoulWisp(xs + 3, cy + 1);   // (a crisp pixel wisp in the summon console's soul green: the soft violet flame looked bad, 2026-11-20)
    text(ss, xs + 13, cy + 6.3, '#bff8dc', 7, 'left');
    xh = chip(52, hs === 'starving' ? `rgba(255,80,60,${0.6 + 0.35 * Math.sin(now / 150)})` : hs === 'hungry' ? 'rgba(255,150,80,0.75)' : 'rgba(200,190,170,0.5)');
    if (icons) iconCentered('items', homeIcon(11), xh + 8, cy + 6 - eatHop, 9);
    ctx.fillStyle = '#05030a'; rrect(ctx, xh + 15, cy + 4, 32, 4, 2); ctx.fill();
    ctx.fillStyle = hs === 'starving' || hs === 'hungry' ? '#ff7a4a' : hs === 'full' ? '#8fffb0' : '#ffd27a'; rrect(ctx, xh + 15, cy + 4, Math.max(2, 32 * Math.min(hu, EATFX.v ?? hu) / 100), 4, 2); ctx.fill();
    if (ef.glow > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * ef.glow})`; rrect(ctx, xh + 15, cy + 4, Math.max(2, 32 * Math.min(hu, EATFX.v ?? hu) / 100), 4, 2); ctx.fill(); }
    if (hs === 'starving') text(`−${Math.round(starveCut(pr) * 100)}% DMG`, xh + 31, cy + 6.3, '#ff9a8a', 5.5);   // how weak starving has made you
    };
    const still = !flip && !(cf.glow > 0) && !(gf.glow > 0) && !(ef.glow > 0) && hs !== 'starving';
    if (still && typeof hlBake === 'function' && hlBake('ufc|' + side, 'ufc|' + cs + '|' + gs + '|' + ss + '|' + cf.v + '|' + gf.v + '|' + hu + '|' + (EATFX.v ?? hu) + '|' + hs, px + 4, cy, wc + wg + ws + 52 + 12, 12, 3, () => chips(false))) {
      // (stamped from the kept picture: the chips' places are worked out here, and hudChip is called for each one without
      // drawing, so what wraps it, the wallet click, still runs)
      if (x === undefined) {
        cx = cx0; HL_CHIP.quiet = true;
        try { x = chip(wc, 'rgba(232,190,100,0.6)'); xg = chip(wg, 'rgba(255,210,80,0.6)'); xs = chip(ws, 'rgba(90,224,168,0.6)'); xh = chip(52, hs === 'hungry' ? 'rgba(255,150,80,0.75)' : 'rgba(200,190,170,0.5)'); }
        finally { HL_CHIP.quiet = false; }
      }
      // (the three little icons are scaled pictures: drawn fresh over the kept row, where they would have been. Nothing else
      // in the row lies over them, so drawing them after the numbers comes out the same)
      coinIcon(x + 7, cy + 6, 9); iconCentered('items', homeIcon(21), xg + 8, cy + 6, 9); iconCentered('items', homeIcon(11), xh + 8, cy + 6 - eatHop, 9);
    } else chips();
    if (a.kind === 'player' && GAME.scene === 'world' && !GAME.menu && clicked(xh, cy, 52, 12)) GAME.openMenu(diningMenu());   // click the hunger bar: MEAL TIME
    // (2026-12-20, farm idea 3) THE WATERING CAN: beside the hunger bar while you are at a farm (near any of your open plots)
    if (a.kind === 'player' && typeof canHudShown === 'function' && canHudShown(GAME)) {
      const F = farmer(pr), cap = canCap(pr), xw = chip(52, F.water ? 'rgba(120,200,255,0.6)' : `rgba(255,150,80,${0.6 + 0.25 * Math.sin(now / 300)})`);
      iconCentered('items', homeIcon(23), xw + 8, cy + 6, 9);
      ctx.fillStyle = '#05030a'; rrect(ctx, xw + 15, cy + 4, 32, 4, 2); ctx.fill();
      if (F.water) { ctx.fillStyle = '#58b8e8'; rrect(ctx, xw + 15, cy + 4, Math.max(2, 32 * F.water / cap), 4, 2); ctx.fill(); }
      for (let k = 1; k < cap; k++) { ctx.fillStyle = 'rgba(5,3,10,0.7)'; ctx.fillRect(Math.round(xw + 15 + 32 * k / cap), cy + 4, 0.6, 4); }
    }
    const sp = statPoints(pr);
    if (sp > 0) {
      const s = `+${sp} STAT`, cw = textW(s, 6) + 12, x2 = chip(cw, `rgba(255,160,70,${0.6 + 0.3 * Math.sin(now / 250)})`);
      text(s, x2 + 6, cy + 6.3, '#ffd0a0', 6, 'left');
      if (a.kind === 'player' && GAME.scene === 'world' && !GAME.menu && clicked(x2, cy, cw, 12)) { GAME.openMenu(inventoryMenu(GAME)); GAME.menu.tab = 'stats'; }   // click it: straight to STATS to spend them
    }
  }
  // (2026-12-03: out in the world the area's name is written on the clock's banner, daynight.js drawClock, so this ribbon is
  // drawn only where that clock isn't)
  if (world && GAME.world && !GAME.world.interior && typeof drawClock !== 'function') drawAreaRibbon(label, now);
  // (2026-12-27, the user: numbers "only above enemies heads": the HITS counter is no longer drawn, it still counts. Later that day:
  // "bring back the total damage back to the side": TOTAL DAMAGE is drawn again, at the right)
  if (side === 0 && typeof drawDmgTally === 'function') drawDmgTally(a, now);
}
// Big combo counter (right side): punches in on every hit, warms from white to gold to red to rainbow,
// with a rating word as the chain grows.
function drawComboCounter(a, now) {
  if ((a.combo || 0) > (a.lastCombo || 0)) a.comboPopT = now;
  a.lastCombo = a.combo;
  if (!(a.combo >= 2) || !(a.comboT > 0)) return;
  const n = a.combo, pop = 1 + 0.8 * Math.max(0, 1 - (now - (a.comboPopT || 0)) / 140);
  const col = n >= 40 ? `hsl(${(now / 3) % 360},100%,65%)` : n >= 20 ? '#ff4a3a' : n >= 10 ? '#ff9a2a' : n >= 5 ? '#ffd23f' : '#ffffff';
  const word = n >= 40 ? 'ZENONIA!!' : n >= 20 ? 'AWESOME!' : n >= 10 ? 'GREAT!' : n >= 5 ? 'GOOD' : '';
  const x = VW - 16, y = 222;
  ctx.save(); ctx.globalAlpha = Math.min(1, a.comboT / 300);
  ctx.translate(x, y); ctx.rotate(-0.06);
  text(String(n), 0, 0, col, 24 * pop, 'right');
  text('HITS', 0, 16, '#ffffff', 9, 'right');
  if (word) text(word, 0, 28, col, 8 * (1 + 0.3 * (pop - 1)), 'right');
  ctx.restore();
}
// C9 (2026-11-27): drawHUDClassic() removed here, it was never called.

// ---------------------------------------------------------------- action bar (bottom, centred on cx)
// [Q][E][R]  ⟨LAYER⟩  [C fusion][dash]. While transcended, picked cards lift and glow; LAYER shows UNLEASH ×n.
const SLOT = 26;
function skillSlot(x, y, s, card, el, now, o = {}) {
  if (typeof ORSC !== 'undefined' && ORSC.slots && card) o.hush = 1;   // (hushed by the raid boss's scream: orscream.js)
  const t = card ? card.tier : 0, rc = card ? (t === 9 ? `hsl(${(now / 8) % 360},100%,68%)` : RANK_COL[t]) : '#5a4a3a';
  // Zenonia 2 silver skill button as the bezel (pops when the spell fires)
  const pop = o.popT ? 1 + 0.18 * clamp(1 - (now - o.popT) / 180, 0, 1) : 1;
  const ec = el ? ELEMENTS[el].col : '#ffd23f';
  // HUD LAYER (2026-11-29): under the card (the frame, the well, the element's glow) and over it (the rank ring, the sheen) are
  // kept as two pictures (hudbake.js hlBake) per element, rank and picked state; the card's creature is drawn fresh between
  // them (a scaled sprite: kept as a picture it could land a pixel differently). All live while it pops or for a rainbow (tier
  // 9) card. The overlays below are drawn fresh as before.
  const slotUnder = () => {
  ctx.save();
  ctx.shadowColor = o.picked ? '#ffffff' : 'rgba(0,0,0,0.7)'; ctx.shadowBlur = (o.picked ? 8 : 3) * RES; ctx.shadowOffsetY = o.picked ? 0 : 1.5 * RES;
  if (!hudNine('assets/hud_slot_warm.png', x - 3, y - 3, s + 6, s + 6, 0.3)) { ctx.fillStyle = '#0a0610'; rrect(ctx, x - 1.5, y - 1.5, s + 3, s + 3, 4); ctx.fill(); }
  ctx.restore();
  // element-lit well
  hudWell(x, y, s);   // (2026-11-27, the user: the slots' backgrounds "don't fit the aesthetic of the HUD": one warm well for every slot)
  if (card) { const eg = ctx.createRadialGradient(x + s / 2, y + s * 0.85, 1, x + s / 2, y + s * 0.85, s * 0.55); eg.addColorStop(0, hexA(ec, 0.28)); eg.addColorStop(1, hexA(ec, 0));   // (the element: a faint glow under the card and a thin line along the bottom)
    ctx.fillStyle = eg; rrect(ctx, x, y, s, s, 3); ctx.fill(); ctx.fillStyle = hexA(ec, 0.85); ctx.fillRect(x + 3, y + s - 2.2, s - 6, 1.2); }
  };
  const slotCard = () => {
  if (card) {
    ctx.save(); rrect(ctx, x + 1, y + 1, s - 2, s - 2, 3); ctx.clip();
    if (card.fusion) card.fusion.slice(0, 2).forEach((p, i) => monsterPreview(cardIconSpecies(p), x + i * s / 2 - 1, y + 2, s / 2 + 2, s - 4, p.tier, 0));
    else monsterPreview(card.sp, x + 2, y + 2, s - 4, s - 4, t, 0);
    ctx.restore();
  }
  };
  const slotOver = () => {
  // frame: rank-coloured inner ring and a glassy top sheen
  ctx.strokeStyle = card ? rc : 'rgba(200,200,220,0.25)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, 3); ctx.stroke();
  const gl = ctx.createLinearGradient(0, y, 0, y + s * 0.5);
  gl.addColorStop(0, 'rgba(255,255,255,0.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; rrect(ctx, x + 1, y + 1, s - 2, s * 0.45, 3); ctx.fill();
  };
  if (pop > 1 || t === 9 || typeof hlBake !== 'function') {
    if (pop > 1) { ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.scale(pop, pop); ctx.translate(-x - s / 2, -y - s / 2); }
    slotUnder(); slotCard(); slotOver();
    if (pop > 1) ctx.restore();
  } else {
    if (!hlBake('ssu|' + x + ',' + y, s + '|' + ec + '|' + (card ? 1 : 0) + '|' + (o.picked ? 1 : 0), x - 3, y - 3, s + 6, s + 6, 14, slotUnder)) slotUnder();
    slotCard();
    if (!hlBake('sso|' + x + ',' + y, s + '|' + (card ? rc : '-'), x, y, s, s, 2, slotOver)) slotOver();
  }
  // cooldown / no-MP / picked overlays
  if (o.cd > 0) {
    ctx.save(); rrect(ctx, x, y, s, s, 3); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.66)';
    ctx.beginPath(); ctx.moveTo(x + s / 2, y + s / 2); ctx.arc(x + s / 2, y + s / 2, s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.cd); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (o.cdText) text(o.cdText, x + s / 2, y + s / 2, '#ffffff', 8);
  } else if (o.noMp) { ctx.fillStyle = 'rgba(20,40,150,0.55)'; rrect(ctx, x, y, s, s, 3); ctx.fill(); }
  if (o.picked) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; rrect(ctx, x - 1, y - 1, s + 2, s + 2, 4); ctx.stroke();
    const pgl = ctx.createRadialGradient(x + s / 2, y + s / 2, 2, x + s / 2, y + s / 2, s);
    pgl.addColorStop(0, hexA(ec, 0.5)); pgl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pgl; ctx.fillRect(x - s / 2, y - s / 2, s * 2, s * 2);
    ctx.restore();
    text('✓', x + s - 4, y + 4.5, '#ffffff', 7);
  } else if (o.selectable) {
    ctx.strokeStyle = 'rgba(200,235,255,0.55)'; ctx.setLineDash([2, 2]); ctx.lineWidth = 0.8; rrect(ctx, x - 2, y - 2, s + 4, s + 4, 4); ctx.stroke(); ctx.setLineDash([]);
  }
  if (o.hush) { ctx.fillStyle = 'rgba(8,8,18,0.7)'; rrect(ctx, x, y, s, s, 3); ctx.fill(); dbIcon('silence', x + s / 2 - 7, y + s / 2 - 7, 14, now); }
  if (o.mp != null) text(String(o.mp), x + s - 2.5, y + s - 4, '#9ad8ff', 6, 'right');
  if (o.key) keyGem(o.key, x + s / 2 - Math.max(9, textW(o.key, 6) + 4) / 2 + 1, y + s + 4);
}
function drawSpellBar(a, keysLbl, cx, y, now) {
  const s = SLOT, gap = 5, tr = a.transcend > 0, sel = a.layerSel || [];
  // three slots either side of the LAYER emblem: [Q][E][R] ⟨LAYER⟩ [fusion][dash][block]
  const side = 30 + 3 * s + 2 * gap, W = side * 2, x0 = cx - W / 2, top = y - 8;
  // the tray: one Mana Soul panel under the whole bar, with the LAYER emblem (unchanged) set into its middle
  hudNine('assets/hud_panel_warm.png', x0 - 10, top + 1, W + 20, s + 18, 0.42);
  // a spell that just fired makes its button pop
  a.cdPrev = a.cdPrev || [0, 0, 0]; a.castPop = a.castPop || [0, 0, 0];
  a.readyAt = a.readyAt || [0, 0, 0];
  for (let i = 0; i < 3; i++) { if ((a.cds[i] || 0) > a.cdPrev[i] + 30) a.castPop[i] = now; if (a.cdPrev[i] > 0 && !(a.cds[i] > 0)) a.readyAt[i] = now; a.cdPrev[i] = a.cds[i] || 0; }   // (and one that just came off cooldown rings: readyT)
  const sy = top + 8;
  // spells
  for (let i = 0; i < 3; i++) {
    const sp = a.spells[i], sx = x0 + i * (s + gap), picked = tr && sel[i];
    const card = sp ? { sp: sp.sp, tier: sp.tier } : null;
    skillSlot(sx, sy - (picked ? 5 : 0), s, card, sp && sp.el, now, {
      cd: sp && a.cds[i] > 0 ? a.cds[i] / sp.cd : 0, cdText: sp && a.cds[i] > 0 ? (a.cds[i] / 1000 / (rankedOn(GAME.world) ? RANKED_RULES.cdRate : 1)).toFixed(1) : '',
      noMp: sp && !tr && a.mp < sp.mp, mp: sp ? sp.mp : null, key: keysLbl[i], picked, selectable: tr && sp && !(a.cds[i] > 0), popT: a.castPop[i], pokeT: a.cdPoke && a.cdPoke[i], readyT: a.readyAt[i] });
    if (clicked(sx, sy, s, s) && tr) (a.selReq = a.selReq || [])[i] = true;
  }
  // LAYER emblem in the middle
  drawLayerButton(a, cx, sy + s / 2 - 2, keysLbl[5] || 'V', now);
  if (window.GAME && GAME.scene === 'world' && a === (GAME.world && GAME.world.player)) drawKiOnLayer(GAME, a, cx, sy + s / 2 - 2, now);
  // fusion card (slot 4) and dash
  const fx = cx + 30, fusionOk = a.fusion && !a.fusionUsed;
  skillSlot(fx, sy - (tr && sel[3] ? 5 : 0), s, a.fusion || null, a.fusion ? fusionSpells(a.fusion)[0].el : null, now,
    { key: '', picked: tr && sel[3], selectable: false, cd: a.fusion && a.fusionUsed && tr ? 1 : 0 });
  if (clicked(fx, sy, s, s) && tr) (a.selReq = a.selReq || [])[3] = true;
  if (!a.fusion) text('FUSION', fx + s / 2, sy + s / 2, 'rgba(200,170,120,0.45)', 5.5);
  const dx = fx + s + gap + s / 2, dy = sy + s / 2, cd = (a.dashCd || 0) / 1000;
  actionSlot(dx - s / 2, sy, s, a.state === 'dashing' ? '#3ab0e0' : '#123a58');
  { const G = window.GAME, pr = G && G.world && a === G.world.player && G.profile, bt = pr && (pr.gear || []).find(q => q.uid === (pr.eq || {}).boots);   // (2026-11-27, the user: dash shows your equipped boots; none on: the blue boots)
    ctx.save(); ctx.globalAlpha = cd > 0 ? 0.45 : 1; iconCentered('items', bt && bt.icon != null ? bt.icon : HUD_ICON.dash, dx, dy, s - 6); ctx.restore(); }
  if (a.counterT > 0) { ctx.strokeStyle = heroLayer(a).bloom; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 70); ctx.lineWidth = 1.6; rrect(ctx, dx - s / 2, sy, s, s, 3); ctx.stroke(); ctx.globalAlpha = 1; }   // a perfect dodge: the dash is back, and the counter is open (guard.js)
  if (cd > 0) { ctx.save(); rrect(ctx, dx - s / 2, sy, s, s, 3); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,0.66)'; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.arc(dx, dy, s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, cd * 1000 / (a.dashCdMax || DASH.cd))); ctx.closePath(); ctx.fill(); ctx.restore(); if (cd > 1) text(String(Math.ceil(cd)), dx, dy + 0.5, '#ffffff', 9); }
  keyGem(keysLbl[4] || 'Dash', dx - Math.max(9, textW(keysLbl[4] || 'Dash', 6) + 4) / 2 + 1, sy + s + 4);
  drawBlockButton(a, dx + s + gap, dy, keysLbl[6] || 'L', now);
  if (tr) {
    const n = sel.filter(Boolean).length;
    text(n ? `LAYER ×${n} ready — press ${keysLbl[5] || 'V'}` : fusionOk && !a.ghalo ? (typeof TOUCH !== 'undefined' && TOUCH.on ? 'Tap spells to pick · hold LAYER: Guardian Halo' : `Pick cards: ${keysLbl.slice(0, 3).join(' / ')} · hold ${keysLbl[5] || 'V'}: Guardian Halo`) : `Pick cards to layer: ${keysLbl.slice(0, 3).join(' / ')} or click`, cx, top - 16, n ? '#ffffff' : '#bfe6ff', 7);
  }
}
// BLOCK: a shield gem. Hold its key, or hold the mouse on it, to guard; it lights up while guarding and flashes
// gold during the perfect-block (parry) window.
// a square slot for an action (dash, block), the same frame as the spell slots
const HUD_ICON = { dash: ITEM2_BASE + 630, block: ITEM2_BASE + 696, items: ITEM2_BASE + 1053 };   // (from the game's item art, picked by the user 2026-11-27)
// THE WARM WELL every HUD slot sits in: dark cocoa, a soft gold inner rim, a glassy sheen at the top (matches the tray and the
// LAYER crest). An action slot's state (dashing, guarding, broken) lights its rim instead of filling it.
function hudWell(x, y, s) {
  const well = () => {
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#3e2818'); g.addColorStop(1, '#160d07');
  ctx.fillStyle = g; rrect(ctx, x, y, s, s, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,96,0.45)'; ctx.lineWidth = 0.7; rrect(ctx, x + 1.2, y + 1.2, s - 2.4, s - 2.4, 2.5); ctx.stroke();
  const gl = ctx.createLinearGradient(0, y, 0, y + s * 0.5); gl.addColorStop(0, 'rgba(255,236,200,0.14)'); gl.addColorStop(1, 'rgba(255,236,200,0)'); ctx.fillStyle = gl; rrect(ctx, x + 1, y + 1, s - 2, s * 0.45, 3); ctx.fill();
  };
  // (HUD layer: kept as one picture per size, hudbake.js hlBake)
  if (!(typeof hlBake === 'function' && hlBake('hw|' + x + ',' + y, 'hw|' + s, x, y, s, s, 2, well))) well();
}
const ACTION_IDLE = ['#123a58', '#1a2a48'];
function actionSlot(x, y, s, col) {
  hudNine('assets/hud_slot_warm.png', x - 3, y - 3, s + 6, s + 6, 0.3); hudWell(x, y, s);
  if (col && !ACTION_IDLE.includes(col)) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 6 * RES; ctx.strokeStyle = col; ctx.lineWidth = 1.4; rrect(ctx, x + 0.7, y + 0.7, s - 1.4, s - 1.4, 3); ctx.stroke(); ctx.restore(); }
}
function drawBlockButton(a, cx, cy, key, now) {
  const s = SLOT, R = s / 2, on = a.state === 'block', perfect = on && a.blockT < guardPerfect(a), hit = Math.max(0, a.blockFlash || 0) / 160;
  a.blockHeld = !!(mouse.down && Math.abs(mouse.x - cx) < R + 2 && Math.abs(mouse.y - cy) < R + 2);
  if (on) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 3, cx, cy, R * 1.9);
    g.addColorStop(0, perfect ? 'rgba(255,225,140,0.7)' : `rgba(140,210,255,${0.45 + 0.4 * hit})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - R * 2, cy - R * 2, R * 4, R * 4); ctx.restore();
  }
  actionSlot(cx - R, cy - R, s, a.gBroken ? '#4a1a1a' : on ? '#2a6ab0' : '#1a2a48');
  { const k = a.gstPct != null ? a.gstPct / 100 : 1, HL = heroLayer(a), h = Math.round((s - 2) * k);   // GUARD STAMINA: the slot fills from the bottom in your Layer's colour (guard.js)
    const bw = Math.round((s - 6) * k); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(cx - R + 3, cy + R - 3.5, s - 6, 2); ctx.fillStyle = a.gBroken ? '#ff6a4a' : HL.bloom; ctx.fillRect(cx - R + 3, cy + R - 3.5, bw, 2); ctx.restore(); }   // (a thin bar along the bottom now, not a filled slot)
  if (perfect) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1.8; rrect(ctx, cx - R, cy - R, s, s, 3); ctx.stroke(); }
  // the shield: the game's own silver shield (2026-11-27, the user picked it; there is no shield gear slot)
  ctx.save(); ctx.globalAlpha = a.gBroken ? 0.6 : 1; iconCentered('items', HUD_ICON.block, cx, cy + 0.5, s - 6); ctx.restore();
  if (a.gBroken) {   // broken: a crack across the shield until it is back to 40%
    ctx.strokeStyle = '#ff8a6a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 2, cy - 8); ctx.lineTo(cx + 1, cy - 3); ctx.lineTo(cx - 2, cy + 1); ctx.lineTo(cx + 2, cy + 7); ctx.stroke();
  }
  const B = GUARDX.burst, ready = lsk(a, 'sburst') > 0 && !(a.burstCd > 0) && (a.gst == null || a.gst >= B.cost);
  if (ready && on && a.blockT >= B.hold) { const pl = 0.55 + 0.45 * Math.sin(now / 110); ctx.strokeStyle = `rgba(255,216,96,${pl})`; ctx.lineWidth = 2; rrect(ctx, cx - R - 2, cy - R - 2, s + 4, s + 4, 4); ctx.stroke(); }   // SHIELD BURST is ready: let go
  else if (lsk(a, 'sburst') > 0 && a.burstCd > 0) { const f = a.burstCd / B.cd; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(cx - R, cy - R, s, Math.round(s * f)); }   // (its cooldown, draining away)
  keyGem(key, cx - Math.max(9, textW(key, 6) + 4) / 2 + 1, cy + R + 4);
}
// LAYER emblem: a royal seal. Turning sunburst rays behind, a jewelled gold octagon holding a sapphire crystal with
// the lightning crest, the winged crown from the status window on top, and a crimson ribbon carrying the title
// in gilded serif capitals. Cooling down it dims to tarnished gold with the seconds left; ready it shines;
// ascended the crystal turns white-hot with the time left as a ring; with cards picked the ribbon reads UNLEASH.
function goldText(str, x, y, size, opt = {}) {   // gold pixel lettering (see pixText); opt.room: squeezed to that width at most
  if (opt.room) { const w = goldTextW(str, size), k = opt.room / w; if (k < 1) { ctx.save(); ctx.translate(x, y); ctx.scale(k, 1); goldText(str, 0, 0, size, { ...opt, room: 0 }); ctx.restore(); return; } }
  const c = opt.cols || ['#fffbe0', '#ffd860', '#c07a18', '#ffe8a0'];
  const P = pixTitle(str, size, [c[0], c[1], c[2]], opt.edge || '#4a2404') || pixText(String(str), fontPx(size), 700, [c[0], c[1], c[2]], opt.edge || '#2a1004');   // (the damage numbers' letters: dmgfont.js)
  // PHONE COSTS (2026-11-28): a glowing label (a blurred shadow every frame) is baked once with its glow (hbStamp, hudbake.js),
  // at the place and size drawPix would use
  if (opt.glow && typeof hbStamp === 'function') {
    const dx = x - P.w / 2, x0 = resSnap(dx - P.pad), y0 = resSnap(y - P.h / 2), w = P.c.width / TEXT_RES, h = P.c.height / TEXT_RES;   // (NATIVE RESOLUTION: on a whole screen pixel, as drawPix)
    const sm = ctx.imageSmoothingEnabled, q = ctx.imageSmoothingQuality, glow = opt.glow;
    if (!P.gid) P.gid = ++GOLDTEXT_ID;
    const draw = g => { g.imageSmoothingEnabled = sm; g.imageSmoothingQuality = q; g.shadowColor = glow; g.shadowBlur = 5 * RES; g.drawImage(P.c, x0, y0, w, h); };
    if (hbStamp('gtext|' + P.gid + '|' + glow + '|' + sm + q + '|' + RES, x0, y0, w, h, Math.ceil(5 * RES * 1.5) + 2, draw)) return;
  }
  ctx.save(); if (opt.glow) { ctx.shadowColor = opt.glow; ctx.shadowBlur = 5 * RES; }
  drawPix(P, x, y, 'center');
  ctx.restore();
}
let GOLDTEXT_ID = 0;
function goldTextW(str, size) { const F = ptFit(str, size); return F ? F.w : textW(str, size, true); }
// the LAYER crest's six circuit traces (start on the hub, run diagonally, then straight), worked out once
const HUD_TRACES = [[-1, -1, 0], [1, -1, 1], [1, 1, 0], [-1, 1, 1], [0, -1, 0], [0, 1, 1]].map(([sx, sy, turn]) => {
  const a0 = [sx * 2.4, sy * 2.4], d = sx ? 2.8 : 0;
  const mid = sx ? [a0[0] + sx * d, a0[1] + sy * d] : [0, sy * 4.6];
  const end = sx ? (turn ? [mid[0], sy * 8] : [sx * 8, mid[1]]) : [sy > 0 ? 3.5 : -3.5, sy * 7.6];
  return [sx ? a0 : [0, sy * 2.6], mid, end];
});
function drawLayerButton(a, cx, cy, key, now) {
  const R = 16, cd = Math.max(0, a.layerCd || 0) / (a.layerCdMax || LAYER.cd), ready = cd <= 0, active = a.transcend > 0, lit = ready || active;
  const n = active ? (a.layerSel || []).filter(Boolean).length : 0;
  const oct = r => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; i ? ctx.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r) : ctx.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } ctx.closePath(); };
  // (2026-11-27, the user: "the fake-looking glow around the Layer icon looks bad": the big halo and the spinning sunburst rays that
  // were drawn here are gone; ready shows on the crest itself: bright gold, a slow shimmer, the studs lighting in turn)
  // gold octagon seal with an engraved inner ring and gem studs
  // B5: the seal (its shadowed gold, the rings and the eight studs) is baked once per lit / dim state (hbStamp, hudbake.js); the
  // stud that lights in turn is drawn over it after (the studs never overlap, so the order between them doesn't matter)
  const octG = (g, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; i ? g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r) : g.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } g.closePath(); };
  const seal = g => {
    const gold = lit ? goldFrameGrad(cy - R, R * 2, g) : (() => { const gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, '#b8a888'); gr.addColorStop(0.5, '#6a5a40'); gr.addColorStop(1, '#a89878'); return gr; })();
    g.save(); g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 4 * RES; g.shadowOffsetY = 1.5 * RES;
    g.fillStyle = gold; octG(g, R); g.fill(); g.restore();
    g.strokeStyle = '#3a1e04'; g.lineWidth = 0.9; octG(g, R); g.stroke();
    g.strokeStyle = 'rgba(255,250,220,0.75)'; g.lineWidth = 0.6; octG(g, R - 1.4); g.stroke();
    g.strokeStyle = 'rgba(60,30,4,0.6)'; g.lineWidth = 0.6; octG(g, R - 3.4); g.stroke();
    for (let i = 0; i < 8; i++) {   // studs at the corners: alternating ruby and sapphire
      const t = Math.PI / 8 + i * Math.PI / 4, sx = cx + Math.cos(t) * (R - 2.3), sy = cy + Math.sin(t) * (R - 2.3);
      const sg = g.createRadialGradient(sx - 0.4, sy - 0.4, 0.1, sx, sy, 1.3);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.4, lit ? (i % 2 ? '#ff3a5a' : '#4aa0ff') : '#8a8090'); sg.addColorStop(1, '#1a0a20');
      g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 1.3, 0, Math.PI * 2); g.fill();
    }
  };
  if (!(typeof hbStamp === 'function' && hbStamp('lseal|' + (lit ? 1 : 0) + '|' + RES, cx - R, cy - R, R * 2, R * 2, Math.ceil(4 * RES * 1.5 + 1.5 * RES) + 3, seal))) seal(ctx);
  if (ready && !active) {   // (ready: the studs light one after another)
    const turn = Math.floor(now / 450) % 8, t = Math.PI / 8 + turn * Math.PI / 4, sx = cx + Math.cos(t) * (R - 2.3), sy = cy + Math.sin(t) * (R - 2.3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  if (ready && !active) {   // ready: a soft shimmer runs across the gold once every few seconds
    const k = (now % 4200) / 900; if (k < 1) { ctx.save(); oct(R); ctx.clip(); const sx = cx - R + k * R * 2.4, sg2 = ctx.createLinearGradient(sx - 6, cy - R, sx + 6, cy + R);
      sg2.addColorStop(0, 'rgba(255,250,220,0)'); sg2.addColorStop(0.5, 'rgba(255,250,220,0.45)'); sg2.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = sg2; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); ctx.restore(); }
  }
  if (active) {   // active: a thin steady glow round the rim in the Layer's colour, nothing spinning
    const col = (typeof heroLayer === 'function' && heroLayer(a).bloom) || '#9fd8ff';
    const rim = g => { g.save(); g.shadowColor = col; g.shadowBlur = 5 * RES; g.strokeStyle = col; g.lineWidth = 1.2; octG(g, R + 0.6); g.stroke(); g.restore(); };
    // (baked once per colour: hbStamp, hudbake.js)
    if (!(typeof hbStamp === 'function' && hbStamp('lrim|' + col + '|' + RES, cx - R - 1.2, cy - R - 1.2, R * 2 + 2.4, R * 2 + 2.4, Math.ceil(5 * RES * 1.5) + 3, rim))) rim(ctx);
  }
  // the crystal: a faceted sapphire (white-hot while ascended)
  const cr = R - 4.6;
  // B5: the crystal and its facets are baked once per state (hbStamp, hudbake.js); the sweeping glint is drawn fresh over them
  const crystal = g => {
    const crg = g.createRadialGradient(cx - 3, cy - 4, 0.5, cx, cy, cr * 1.2);
    if (active) { crg.addColorStop(0, '#ffffff'); crg.addColorStop(0.5, '#d8f0ff'); crg.addColorStop(1, '#5aa0ff'); }
    else if (ready) { crg.addColorStop(0, '#e8f6ff'); crg.addColorStop(0.35, '#4a8cff'); crg.addColorStop(1, '#0a1a5a'); }
    else { crg.addColorStop(0, '#6a6a80'); crg.addColorStop(1, '#14141e'); }
    g.fillStyle = crg; octG(g, cr); g.fill();
    g.save(); octG(g, cr); g.clip();
    g.strokeStyle = lit ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'; g.lineWidth = 0.5;   // facets
    for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(t) * cr, cy + Math.sin(t) * cr); g.stroke(); }
    g.restore();
  };
  if (!(typeof hbStamp === 'function' && hbStamp('lcrys|' + (active ? 2 : ready ? 1 : 0), cx - cr, cy - cr, cr * 2, cr * 2, 3, crystal))) crystal(ctx);
  ctx.save(); oct(cr); ctx.clip();
  if (lit) {   // a glint sweeping across the crystal
    const k = ((now / 1800) % 1.6) - 0.3, gx = cx - cr + k * cr * 2;
    const gg = ctx.createLinearGradient(gx - 4, cy - cr, gx + 4, cy + cr);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  }
  ctx.restore();
  // magic circuit crest (as on the deck page): a hub ring, traces leaving it with a 45° bend, node studs at
  // the ends and mana pulses running outward
  // the circuit glows in the layer's element: the one active, or (while ready) the one your cards would give
  const Lp = LAYER_ELS[active ? a.layerEl || 'lightning' : layerElementOf(a)];
  const core = lit ? (active ? Lp.body : Lp.inner) : '#9a9aaa', glow = lit ? Lp.bloom : null;
  const traces = HUD_TRACES;
  // PHONE COSTS (2026-11-28): the crest's traces, hub and studs (14 blurred-shadow draws every frame) are baked once per colour
  // (hbStamp, hudbake.js), clip and glow included, at the same sub-pixel place; only the running pulses are drawn fresh
  const crest = g => {
    g.save(); octG(g, cr - 0.5); g.clip(); g.translate(cx, cy);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (glow) { g.shadowColor = glow; g.shadowBlur = 3 * RES; }
    g.strokeStyle = core; g.lineWidth = 0.9;
    for (const P of traces) { g.beginPath(); P.forEach(([u, v], k) => k ? g.lineTo(u, v) : g.moveTo(u, v)); g.stroke(); }
    // hub ring
    g.beginPath(); g.arc(0, 0, 2.4, 0, Math.PI * 2); g.stroke();
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
    // node studs
    for (const P of traces) { const [u, v] = P[2]; g.beginPath(); g.arc(u, v, 1.1, 0, Math.PI * 2); g.fill(); }
    g.restore();
  };
  if (!(typeof hbStamp === 'function' && hbStamp('lcrest|' + core + '|' + glow + '|' + RES, cx - cr, cy - cr, cr * 2, cr * 2, 2, crest))) crest(ctx);
  ctx.save(); oct(cr - 0.5); ctx.clip(); ctx.translate(cx, cy);
  if (lit) {
    ctx.globalCompositeOperation = 'lighter';
    traces.forEach((P, i) => {
      const k = (now / (active ? 450 : 900) + i / traces.length) % 1, [px, py] = polyAt(P, k);
      const g = ctx.createRadialGradient(px, py, 0, px, py, 2.2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(px - 2.2, py - 2.2, 4.4, 4.4);
    });
  }
  ctx.restore();
  // cooling down: a dark sweep and the seconds left
  if (!lit) {
    ctx.save(); oct(cr); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R * 1.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cd); ctx.closePath(); ctx.fill();
    ctx.restore();
    goldText(String(Math.ceil(a.layerCd / 1000)), cx, cy + 0.5, 10, { cols: ['#ffffff', '#e8e8f0', '#a8a8b8', '#ffffff'], spacing: 0 });
  }
  if (active) {   // time left as a white ring around the seal
    ctx.save(); ctx.shadowColor = Lp.mote; ctx.shadowBlur = 4 * RES;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, R + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (a.transcend / (a.transcendMax || LAYER.dur))); ctx.stroke(); ctx.restore();
  }
  // winged crown on top
  const crown = imgReady('assets/ui_crown.png');
  if (crown) {
    const cw = 54, ch = cw * crown.height / crown.width, bob = lit ? Math.sin(now / 600) * 0.8 : 0;
    ctx.save(); ctx.imageSmoothingEnabled = true; if (!lit) ctx.filter = 'grayscale(0.7) brightness(0.75)';
    ctx.drawImage(crown, cx - cw / 2, cy - R - ch + 6 + bob, cw, ch); ctx.restore();
  }
  // crimson ribbon with the title
  const kiNow = window.GAME && GAME.scene === 'world' && a === (GAME.world && GAME.world.player) && kiPicked(GAME.profile);
  const lbl = kiNow ? 'KI' : active ? (n ? `UNLEASH ×${n}` : `${Lp.name.toUpperCase()} LAYER`) : 'LAYER';
  const tw = Math.max(36, goldTextW(lbl, n ? 6 : 6.5) + 12), ry = cy + R + 5.5;
  const ribbon = (x0, x1, y, h, notch) => { ctx.beginPath(); ctx.moveTo(x0 - notch, y - h / 2); ctx.lineTo(x1 + notch, y - h / 2); ctx.lineTo(x1, y); ctx.lineTo(x1 + notch, y + h / 2); ctx.lineTo(x0 - notch, y + h / 2); ctx.lineTo(x0, y); ctx.closePath(); };
  ctx.fillStyle = lit ? '#5a0a1a' : '#3a2a30'; ribbon(cx - tw / 2 - 4, cx + tw / 2 + 4, ry + 1.5, 7, 3); ctx.fill();   // tails
  const rbg = ctx.createLinearGradient(0, ry - 4.5, 0, ry + 4.5);
  rbg.addColorStop(0, lit ? (active ? Lp.body : '#d8304a') : '#6a5a60'); rbg.addColorStop(1, lit ? (active ? Lp.halo : '#7a0a20') : '#3a2e34');
  ctx.fillStyle = rbg; ctx.beginPath(); ctx.moveTo(cx - tw / 2, ry - 4.5); ctx.quadraticCurveTo(cx, ry - 6.5, cx + tw / 2, ry - 4.5); ctx.lineTo(cx + tw / 2, ry + 4.5); ctx.quadraticCurveTo(cx, ry + 2.5, cx - tw / 2, ry + 4.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = lit ? '#ffd860' : '#9a8a70'; ctx.lineWidth = 0.7; ctx.stroke();
  goldText(lbl, cx, ry - 0.6, n ? 6 : 6.5, lit ? { glow: active ? `rgba(${Lp.glow},0.9)` : 'rgba(255,200,80,0.6)' } : { cols: ['#e8e0d0', '#b8a888', '#7a6a50', '#c8b898'] });
  keyGem(key, cx + R - 4, cy - R + 4);
  if (clicked(cx - R, cy - R, R * 2, R * 2)) a.layerReq = true;
}
// ---- the ITEM BELT, right of the skill bar: up to four usable goods (potions, elixirs, cures) from your bag, each in
// its own socket with its count and key (5–8; P drinks the first healing one). One use every ITEM_CD ms, shown as a
// dark sweep over the sockets. Hover a socket for what it does; click it to use it.
const BELT = { x: VW - 106, y: VH - 68, s: 20, gap: 3 }, ITEM_CD = 900, BELT_KEYS = ['5', '6', '7', '8'];
const beltItems = pr => typeof goodsListZ2 === 'function' ? goodsListZ2(pr).filter(e => GOODS_USE[e.it.sub] && !GOODS_USE[e.it.sub].box).slice(0, 4) : [];
const beltSlot = i => ({ x: BELT.x + 5 + i * (BELT.s + BELT.gap), y: BELT.y + 9, w: BELT.s, h: BELT.s });
function useBeltEntry(game, e) {
  if (!e) return false;
  if (performance.now() < (game.itemCd || 0)) return false;
  game.itemCd = performance.now() + ITEM_CD; game.beltPop = { sub: e.it.sub, at: performance.now() }; useGoods(game, e);   // (its socket pops: drawItemBelt)
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 16, t: 0, col: '#8fffd0' });
  return true;
}
function beltInput(game) {
  const pr = game.profile, items = beltItems(pr);
  BELT_KEYS.forEach((k, i) => { if (hit('Digit' + k, 'Numpad' + k)) { if (items[i]) useBeltEntry(game, items[i]); else game.toast(`Item slot ${k} is empty — potions drop from monsters and chests`, '#c9c1a8'); } });
  if (hit('KeyP')) { const q = quickPotion(pr); if (q) useBeltEntry(game, q); else game.toast('No potions — monsters and chests drop them', '#c9c1a8'); }
  items.forEach((e, i) => { const S = beltSlot(i); if (clicked(S.x, S.y, S.w, S.h)) useBeltEntry(game, e); });
}
function drawItemBelt(game, now) {
  const pr = game.profile; if (!pr) return;
  const items = beltItems(pr), W = 4 * BELT.s + 3 * BELT.gap + 10, H = BELT.s + 22, x = BELT.x, y = BELT.y;
  const cdK = Math.max(0, ((game.itemCd || 0) - performance.now()) / ITEM_CD);
  // the plate: dark glass in a gold rim, with a little ITEMS tab on top
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4 * RES; ctx.shadowOffsetY = 1.5 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, 'rgba(46,30,19,0.92)'); g.addColorStop(1, 'rgba(10,7,18,0.94)');
  ctx.restore();
  const plate = () => {
  hudNine('assets/hud_panel_warm.png', x - 2, y + 2, W + 4, H - 1, 0.42);
  ctx.fillStyle = '#3a2618'; rrect(ctx, x + W / 2 - 18, y, 36, 9, 3); ctx.fill(); ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.7; rrect(ctx, x + W / 2 - 17.6, y + 0.4, 35.2, 8.2, 3); ctx.stroke();
  text('ITEMS', x + W / 2, y + 4.6, '#ffe9a8', 5.6);
  };
  // (HUD layer, 2026-11-29: the plate and its ITEMS tab kept as one picture, hudbake.js hlBake)
  if (!(typeof hlBake === 'function' && hlBake('belt|' + x + ',' + y, 'belt|' + W + 'x' + H, x - 2, y, W + 4, H + 1, 3, plate))) plate();
  let tip = null;
  const p = game.world && game.world.player, low = p && !p.dead && p.hp < p.maxHp * 0.3 ? items.findIndex(e => GOODS_USE[e.it.sub].hp) : -1;   // LOW HP: the first healing potion's socket glows to say "here"
  for (let i = 0; i < 4; i++) {
    const bp = game.beltPop && items[i] && items[i].it.sub === game.beltPop.sub ? (now - game.beltPop.at) / 240 : 1, pop = bp >= 0 && bp < 1 ? 1 + 0.22 * Math.sin(bp * Math.PI) : 1;   // USED: its socket pops
    if (pop > 1) { const S0 = beltSlot(i); ctx.save(); ctx.translate(S0.x + S0.w / 2, S0.y + S0.h / 2); ctx.scale(pop, pop); ctx.translate(-S0.x - S0.w / 2, -S0.y - S0.h / 2); }
    if (i === low) { const S0 = beltSlot(i), pl = 0.5 + 0.5 * Math.sin(now / 260); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(110,255,160,${0.12 + 0.18 * pl})`; rrect(ctx, S0.x - 2, S0.y - 2, S0.w + 4, S0.h + 4, 5); ctx.fill(); ctx.restore(); }
    drawBeltSocket(i);
    if (pop > 1) ctx.restore();
    if (i === low) { const S0 = beltSlot(i), pl = 0.5 + 0.5 * Math.sin(now / 260); ctx.strokeStyle = `rgba(140,255,180,${0.5 + 0.5 * pl})`; ctx.lineWidth = 1.2; rrect(ctx, S0.x - 0.4, S0.y - 0.4, S0.w + 0.8, S0.h + 0.8, 4.4); ctx.stroke(); }
  }
  function drawBeltSocket(i) {
    const S = beltSlot(i), e = items[i], cx = S.x + S.w / 2, cy = S.y + S.h / 2, hov = mouse.x >= S.x && mouse.x < S.x + S.w && mouse.y >= S.y && mouse.y < S.y + S.h;
    const sock = () => {
    const sg = ctx.createRadialGradient(cx, cy - 3, 1, cx, cy, S.w * 0.7); sg.addColorStop(0, e ? '#3a2c4a' : '#1c1626'); sg.addColorStop(1, '#0a0710');
    ctx.fillStyle = sg; rrect(ctx, S.x, S.y, S.w, S.h, 4); ctx.fill();
    ctx.strokeStyle = hov && e ? '#ffd23f' : e ? 'rgba(224,166,58,0.85)' : 'rgba(150,130,100,0.35)'; ctx.lineWidth = hov && e ? 1.2 : 0.8; rrect(ctx, S.x + 0.4, S.y + 0.4, S.w - 0.8, S.h - 0.8, 4); ctx.stroke();
    };
    // (HUD layer: the socket kept as one picture per filled / empty and hover, hudbake.js hlBake; live while it pops)
    if (!(typeof hlBake === 'function' && hlBake('bsock|' + i, 'bs|' + S.x + ',' + S.y + '|' + S.w + '|' + (e ? 1 : 0) + (hov && e ? 1 : 0), S.x, S.y, S.w, S.h, 2, sock))) sock();
    if (e) {
      iconCentered('items', ITEM2_BASE + e.idx, cx, cy, BELT.s * 0.75);
      text(String(e.n), S.x + S.w - 2, S.y + S.h - 3, '#ffffff', 5.6, 'right');
      if (hov) tip = e;
    }
    if (cdK > 0 && e) {   // the cooldown sweep
      ctx.save(); ctx.beginPath(); rrect(ctx, S.x, S.y, S.w, S.h, 4); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, S.w, -Math.PI / 2, -Math.PI / 2 + cdK * Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    if (!(typeof TOUCH !== 'undefined' && TOUCH.on)) keyGem(BELT_KEYS[i], cx - 4, S.y + S.h + 4.5);   // (no number keys on a phone)
  }
  if (!items.length) text('no potions', x + W / 2, BELT.y + 9 + BELT.s / 2, 'rgba(200,190,170,0.6)', 5.6);
  if (tip) {   // what the hovered item does
    const s = `${tip.it.name} · ${GOODS_USE[tip.it.sub].what}`, tw = textW(s, 6) + 10, tx = Math.min(VW - tw - 4, x + W / 2 - tw / 2);
    ctx.fillStyle = 'rgba(10,7,18,0.92)'; rrect(ctx, tx, y - 13, tw, 11, 4); ctx.fill(); ctx.strokeStyle = 'rgba(224,166,58,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, tx + 0.4, y - 12.6, tw - 0.8, 10.2, 4); ctx.stroke();
    text(s, tx + tw / 2, y - 7.3, '#ffe9c8', 6);
  }
}
function keyGem(label, x, y) {
  const w = Math.max(9, textW(label, 6) + 4);
  const gem = () => {
  ctx.fillStyle = '#302014'; rrect(ctx, x - 1, y - 4, w, 8, 2); ctx.fill();
  ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.6; rrect(ctx, x - 0.7, y - 3.7, w - 0.6, 7.4, 2); ctx.stroke();
  text(label, x - 1 + w / 2, y + 0.2, '#ffe9c8', 6);
  };
  // (HUD layer: kept as one picture per label, hudbake.js hlBake)
  if (!(typeof hlBake === 'function' && hlBake('kg|' + x + ',' + y, 'kg|' + label, x - 1, y - 4, w, 8, 4, gem))) gem();
}

// THE SPIRIT CANNON'S WORDS: while it charges, the words live at the top of the screen and everything about them climbs.
// Each stage slams in, the letters spread and tremble harder, the colour heats from ice to gold to white, a light swells
// behind them, sparks start to fly, and the multiplier under them counts up as you hold.
function cannonLetters(str, size, col, gap, shake, now) {
  const cols = shadeOf(col), ch = [...str], wd = ch.map(c => textW(c, size)), tw = wd.reduce((a, b) => a + b, 0) + gap * (ch.length - 1); let cx = -tw / 2;
  ch.forEach((c, i) => { if (c !== ' ') drawPix(pixText(c, fontPx(size), 700, cols, 'rgba(16,10,6,0.95)'), cx + wd[i] / 2 + Math.sin(now / 37 + i * 2.1) * shake, Math.cos(now / 29 + i * 1.3) * shake, 'center'); cx += wd[i] + gap; });
  return tw;
}
// a dark ribbon behind the words, fading out at both ends, so they read on any ground
function cannonBand(x, y, hw, a) {
  const G = ctx.createLinearGradient(x - hw, 0, x + hw, 0); G.addColorStop(0, 'rgba(8,6,16,0)'); G.addColorStop(0.18, `rgba(8,6,16,${a})`); G.addColorStop(0.82, `rgba(8,6,16,${a})`); G.addColorStop(1, 'rgba(8,6,16,0)');
  ctx.fillStyle = G; ctx.fillRect(x - hw, y - 11, hw * 2, 50);
}
function cannonGlow(x, y, rx, col, a) {
  const [r, g, b] = cssRgba(col), G = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
  G.addColorStop(0, `rgba(${r},${g},${b},${a})`); G.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.22); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// THE LAST STAGE, drawn like an anime's finishing move: speed lines rush in from the screen's edges, the name is cut in
// huge kanji behind the words in crimson, and the words themselves lean forward with a red ghost behind them.
function animeLines(now, a) {
  const cx = VW / 2, cy = VH / 2, R = Math.hypot(cx, cy) + 20, r = rng(Math.floor(now / 45));
  ctx.save(); ctx.fillStyle = `rgba(255,255,255,${a})`;
  for (let i = 0; i < 46; i++) {
    const an = r() * Math.PI * 2, wd = 0.006 + r() * 0.016, inner = 150 + r() * 90;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * inner, cy + Math.sin(an) * inner * 0.62); ctx.lineTo(cx + Math.cos(an - wd) * R, cy + Math.sin(an - wd) * R); ctx.lineTo(cx + Math.cos(an + wd) * R, cy + Math.sin(an + wd) * R); ctx.fill();
  }
  ctx.restore();
}
function animeTitle(kanji, str, x, y, col, slam, shake, now, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.transform(1, 0, -0.2, 1, 0, 0);   // leaning into the blow
  const sc = 1 + 0.9 * slam; ctx.scale(sc, sc);
  const jx = Math.sin(now / 31) * shake, jy = Math.cos(now / 23) * shake;
  drawPix(pixText(kanji, fontPx(34), 700, shadeOf('#d81030'), '#ffffff'), jx, jy - 12, 'center');   // the kanji, above the words
  ctx.translate(0, 14);
  ctx.save(); ctx.globalAlpha = alpha * 0.8; ctx.translate(2.5, 1.5); cannonLetters(str, 11, '#ff2a3a', 1.4, shake * 0.5, now + 90); ctx.restore();   // a red ghost
  cannonLetters(str, 11, col, 1.4, shake * 0.5, now); ctx.restore();
}
function drawCannonWords(w, now) {
  const c = w && w.player && w.player.cannonCharge; if (!c) return;
  const four = c.bomb || c.K, W = c.K ? c.K.words : c.bomb ? KIB.words : CANNON_WORDS, max = c.K ? c.K.max : c.bomb ? KIB.max : CANNON.max, k = Math.min(1, c.t / max), st = c.over ? KIB.absorbWord : W.filter(s => c.t >= s.at).pop(), since = (c.over || 0) + c.t - st.at, slam = Math.max(0, 1 - since / 170), x = VW / 2, y = four ? 256 : 84;   // (the Ki Bomb's sphere fills the top of the screen)
  const last = c.over || st === W[W.length - 1];
  if (last && !c.K) animeLines(now, 0.5);
  cannonBand(x, y, 150 + 40 * k, 0.72);
  cannonGlow(x, y, 90 + 170 * k, st.col, (0.14 + 0.26 * k) * (0.8 + 0.2 * Math.sin(now / 55)));
  if (last) animeTitle(c.over ? '吸収' : c.K ? c.K.kanji : c.bomb ? '最大' : '限界突破', st.s, x, y + 2, '#ffffff', slam, 1.3, now);
  else { ctx.save(); ctx.translate(x, y); const sc = (0.95 + 0.3 * k) * (1 + 0.75 * slam); ctx.scale(sc, sc); cannonLetters(st.s, 9, slam > 0.5 ? '#ffffff' : st.col, 0.5 + 1.2 * k, k * k * 0.9, now); ctx.restore(); }
  if (k > 0.33) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = st.col; ctx.lineWidth = 0.8;   // sparks off the words
    for (let i = 0; i < Math.round(k * 7); i++) { const sx = x + rand(-110, 110) * k - 0, sy = y + rand(-11, 11); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + rand(-7, 7), sy + rand(-6, 6)); ctx.stroke(); } ctx.restore(); }
  const bw = 120, bx = x - bw / 2, by = y + (last ? 28 : 13);   // the gauge and the multiplier counting up
  ctx.fillStyle = 'rgba(8,6,16,0.8)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5); ctx.fillStyle = st.col; ctx.fillRect(bx, by, bw * k, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (const at of four ? W.slice(1).map(s => s.at / max) : [1 / 3, 2 / 3]) ctx.fillRect(bx + bw * at, by - 1, 1, 5);
  ctx.save(); ctx.translate(x, by + 12); const m = 1 + 0.25 * k + 0.3 * Math.max(0, 1 - (c.t % 500) / 90) * k; ctx.scale(m, m); cannonLetters(four ? `CHARGE ${W.filter(s => c.t >= s.at).length}/4` : `×${cannonMul(c.t).toFixed(1)}`, 9, st.col, 0.3, k * 0.8, now); ctx.restore();
}
// and the moment it fires: the shout slams down and shudders, harder the longer you held
function drawCannonShout(s, now) {
  const age = s.life - s.t, x = VW / 2, y = 84, slam = Math.max(0, 1 - age / 150), fade = Math.min(1, s.t / 300), pw = s.cannon;
  if (pw >= 0.95) {
    if (age < 800) animeLines(now, 0.6 * (1 - age / 800));
    cannonBand(x, y, 200, 0.72 * fade); cannonGlow(x, y, 280, '#ff5a3a', 0.45 * Math.max(0.25, 1 - age / 900) * fade);
    animeTitle(s.kanji || '霊砲', s.str, x, y + 2, s.col, slam, 1.6 * Math.max(0, 1 - age / 700), now, fade); return;
  }
  cannonBand(x, y, 190, 0.72 * fade);
  cannonGlow(x, y, 120 + 160 * pw, s.col, (0.2 + 0.3 * pw) * Math.max(0.25, 1 - age / 900) * fade);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); const sc = (1 + 0.15 * pw) * (1 + (0.6 + pw) * slam); ctx.scale(sc, sc);
  cannonLetters(s.str, 9.5, s.col, 0.5 + 0.6 * pw, (0.2 + 1 * pw) * Math.max(0, 1 - age / 700), now); ctx.restore();
}
// THE LAYERED SKILL'S WORDS (2026-12-07, the user: "the same way you did Ki bomb word font and affect i want for layer and a Cool
// one for the x4"). ×1 to ×3 are drawn like the Ki Bomb's shout: a dark band, a glow behind it for each picked card in its
// element's colour, the pixel letters slamming in and trembling (bigger, wider and harder with each card), and the cards' names
// under them. ×4, every card and the fusion card, has its own finisher: speed lines, 四層 ("four layers") cut in gold above
// the words, and the words in white with four glowing ghosts of them, one in each card's colour, circling in from apart until they
// settle behind the white; the names under them in gold. (combat.js castLayered sets world.spellName.layered)
// LOOK A (2026-12-08, the user: "redesign the font used for layer its bad", then picked look A from three mock-ups, "make sure its
// using the card names in the attack no need for an = name"). The round font set as one string ran letters together (DIVINE read
// DMNE) and per-letter spacing left uneven holes (LA YER ED), so the words are now laid out letter by letter at an even gap. Every
// Layer title: a dark band, a soft glow in each card's colour, the big words between two gold rules with a gem at each end, and a
// small line under them. Transforming: the element's name (DIVINE) over LAYER SKILL · TRANSCENDENCE. Layering: the cards' own
// names, each in its element's colour, joined by +, over LAYERED ×n; too long for one line, they go on two.
const LTITLE = { y: 84, size: 20, nameSize: 15, minSize: 10, gap: 0.11, maxW: 300, rule: '#e0a63a', ruleLite: 'rgba(255,233,200,0.5)', gemEdge: '#3a2408', tagCol: '#ffe9c8', slamMs: 150, fadeMs: 300 };
const LTITLE_EDGE = 'rgba(16,10,6,0.95)';
// one line of coloured runs [{ t, col }], centred on 0; returns its width (draw false: measure only)
function ltRun(runs, size, gap, shake, now, draw = true) {
  const chars = []; for (const r of runs) for (const c of [...r.t]) chars.push({ c, col: r.col, w: textW(c, size) });
  const tw = chars.reduce((s, q) => s + q.w, 0) + gap * Math.max(0, chars.length - 1);
  if (draw) { let cx = -tw / 2; chars.forEach((q, i) => { if (q.c !== ' ') drawPix(pixText(q.c, fontPx(size), 700, shadeOf(q.col), LTITLE_EDGE), cx + q.w / 2 + Math.sin(now / 37 + i * 2.1) * shake, Math.cos(now / 29 + i * 1.3) * shake, 'center'); cx += q.w + gap; }); }
  return tw;
}
function ltGem(dx, dy, r, fill) {   // a small pixel diamond: a dark edge round the card's colour
  dx = Math.round(dx); dy = Math.round(dy);
  for (let j = -r; j <= r; j++) { const hw = r - Math.abs(j); ctx.fillStyle = LTITLE.gemEdge; ctx.fillRect(dx - hw - 1, dy + j, hw * 2 + 3, 1); }
  for (let j = -r + 1; j <= r - 1; j++) { const hw = r - 1 - Math.abs(j); ctx.fillStyle = fill; ctx.fillRect(dx - hw, dy + j, hw * 2 + 1, 1); }
}
function drawLayerTitle(s, now) {
  const T = LTITLE, age = s.life - s.t, x = VW / 2, y = T.y, slam = Math.max(0, 1 - age / T.slamMs), fade = Math.min(1, s.t / T.fadeMs), calm = Math.max(0.3, 1 - age / 900);
  const cols = s.cols && s.cols.length ? s.cols : [s.col];
  // the big words: the element's name, or the cards' names; long ones shrink, then go on two lines
  let lines;
  if (s.names && s.names.length) {
    const runsOf = (list, off = 0) => list.flatMap((nm, i) => [...(i ? [{ t: ' + ', col: '#ffffff' }] : []), { t: nm.toUpperCase(), col: cols[off + i] || s.col }]);
    let size = T.nameSize; const one = runsOf(s.names);
    while (size > T.minSize && ltRun(one, size, size * T.gap, 0, now, false) > T.maxW) size -= 0.5;
    if (ltRun(one, size, size * T.gap, 0, now, false) <= T.maxW) lines = [{ runs: one, size }];
    else { const h = Math.ceil(s.names.length / 2), a = runsOf(s.names.slice(0, h)), b = runsOf(s.names.slice(h), h); size = T.nameSize - 2;
      while (size > T.minSize && Math.max(ltRun(a, size, size * T.gap, 0, now, false), ltRun(b, size, size * T.gap, 0, now, false)) > T.maxW) size -= 0.5;
      lines = [{ runs: a, size }, { runs: b, size }]; }
  } else lines = [{ runs: [{ t: s.word || s.str, col: s.col }], size: T.size }];
  const lh = lines.map(L => L.size + 3), H = lh.reduce((p, q) => p + q, 0), W = Math.max(...lines.map(L => ltRun(L.runs, L.size, L.size * T.gap, 0, now, false)));
  const top = y - 10, bot = top + H + 14, hw = Math.min(T.maxW / 2 + 16, W / 2 + 16);
  cannonBand(x, y + (H - 20) / 2, Math.max(170, hw + 40), 0.78 * fade);
  cols.forEach((c, i) => cannonGlow(x + (i - (cols.length - 1) / 2) * 70, y + 4, 150, c, 0.26 * calm * fade));
  ctx.save(); ctx.globalAlpha = fade;
  // the gold rules and their gems (the first card's colour on the left, the last's on the right)
  for (const ry of [top - 3, bot - 1]) {
    ctx.fillStyle = T.rule; ctx.fillRect(Math.round(x - hw), ry, Math.round(hw * 2), 1);
    ctx.fillStyle = T.ruleLite; ctx.fillRect(Math.round(x - hw + 6), ry + 1, Math.round(hw * 2 - 12), 1);
    ltGem(x - hw - 3, ry, 3, cols[0]); ltGem(x + hw + 3, ry, 3, cols[cols.length - 1]);
  }
  // the words slam in a touch larger and settle, trembling only as they land
  let ly = top + 4;
  lines.forEach((L, i) => {
    ly += lh[i] / 2; ctx.save(); ctx.translate(x, ly); const sc = 1 + 0.35 * slam; ctx.scale(sc, sc);
    ltRun(L.runs, L.size, L.size * T.gap, 0.8 * slam, now); ctx.restore(); ly += lh[i] / 2;
  });
  ctx.save(); ctx.translate(x, bot - 6); ltRun([{ t: s.tag || '', col: T.tagCol }], 7.5, 0.9, 0, now); ctx.restore();
  ctx.restore();
}
{ const base = drawCannonShout; drawCannonShout = (s, now) => s && (s.layered || s.layerA) ? drawLayerTitle(s, now) : base(s, now); }
// STILL COOLING DOWN: pressing a spell whose card is on cooldown gives that card a quick side-to-side shake (a quarter-second);
// READY AGAIN: the moment its cooldown ends, the card brightens and sends out a soft white ring
{
  const base = skillSlot;
  skillSlot = (x, y, s, card, el, now, o = {}) => {
    const k = o.pokeT ? (now - o.pokeT) / 260 : 1, rk = o.readyT ? (now - o.readyT) / 420 : 1;
    const shake = k >= 0 && k < 1;
    if (shake) { ctx.save(); ctx.translate(Math.round(Math.sin(k * Math.PI * 5) * 2 * (1 - k) * 2) / 2, 0); }
    const r = base(x, y, s, card, el, now, o);
    if (rk >= 0 && rk < 1 && card) {   // READY AGAIN: a spell that just came off cooldown brightens and sends out a soft white ring
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - rk)})`; rrect(ctx, x, y, s, s, 3); ctx.fill();
      const e = 1 + rk * 4; ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - rk)})`; ctx.lineWidth = 1.2; rrect(ctx, x - e, y - e, s + e * 2, s + e * 2, 3 + e); ctx.stroke();
      ctx.restore();
    }
    if (shake) ctx.restore();
    return r;
  };
}
// SIDE PILLS (G: Partner, X: Log, Z: Workshop, O: Sets, U: Tower, P: Tier): dark glass with a wash of the pill's colour, a
// glassy top line, its key in a little coloured badge and the name beside it; brighter under the mouse
// the Soul icon: a 9 x 10 pixel wisp (a round glowing head, a curling tail), drawn cell by cell so it stays crisp
const SOUL_PIX = ['...ooo...', '..oLLLo..', '.oLWWLLo.', '.oLWLLLo.', '.oLLLLGo.', '..oLLGo..', '...oGGo..', '....oGo..', '...oGo...', '...oo....'];
const SOUL_COL = { o: '#0a3a24', L: '#5ae0a8', W: '#ffffff', G: '#2a9a6a' };
function drawSoulWisp(x, y) { ctx.save(); SOUL_PIX.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = SOUL_COL[row[i]]; if (!c) continue; ctx.fillStyle = c; ctx.fillRect(x + i, y + j, 1, 1); } }); ctx.restore(); }
// SIDE PILLS FADE IN A FIGHT (2026-12-01, the user: the left buttons "block the view"; they picked "fade in fights"). While you
// move, attack, cast, dash, block or have a monster close by, the pills on the left fade to SIDE_FADE.low; standing still for
// SIDE_FADE.idle ms, or the pointer over them, brings them back. Their keys and taps work the whole time.
const SIDE_FADE = { low: 0.22, idle: 900, near: 170, ease: 160, x: 160, a: 1, busyAt: -1e9, f: -1, t: 0 };
function sideFadeAlpha() {
  const now = performance.now(), fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(now / 16);
  if (SIDE_FADE.f === fr) return SIDE_FADE.a;
  const dt = Math.min(100, now - (SIDE_FADE.t || now)); SIDE_FADE.f = fr; SIDE_FADE.t = now;
  const G = window.GAME, w = G && G.world, p = w && w.player;
  let busy = false;
  if (G && G.scene === 'world' && !G.menu && p && !p.dead) {
    busy = Math.hypot(p.vx || 0, p.vy || 0) > 4 || ['attack', 'cast', 'dashing', 'block', 'hurt', 'air'].includes(p.state) || p.transcend > 0;
    if (!busy && !w.peaceful) for (const a of w.actors) if (a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.abs(a.x - p.x) < SIDE_FADE.near && Math.hypot(a.x - p.x, a.y - p.y) < SIDE_FADE.near) { busy = true; break; }
  }
  if (busy) SIDE_FADE.busyAt = now;
  const over = !(typeof TOUCH !== 'undefined' && TOUCH.on) && mouse.x >= 0 && mouse.x < SIDE_FADE.x && mouse.y > 40;
  const want = over || now - SIDE_FADE.busyAt > SIDE_FADE.idle ? 1 : SIDE_FADE.low;
  SIDE_FADE.a += (want - SIDE_FADE.a) * Math.min(1, dt / SIDE_FADE.ease);
  if (Math.abs(want - SIDE_FADE.a) < 0.01) SIDE_FADE.a = want;
  return SIDE_FADE.a;
}
function hudPill(P, col, label, tc = '#f0ecff', ty = P.y + P.h / 2 + 0.4) {
  const fa = P.x < SIDE_FADE.x ? sideFadeAlpha() : 1;   // (only the left column: the mail pill and the others on the right stay)
  if (fa < 0.995) { ctx.save(); ctx.globalAlpha *= fa; if (typeof HUDL !== 'undefined') HUDL.alphaOk = true; try { hudPill1(P, col, label, tc, ty); } finally { if (typeof HUDL !== 'undefined') HUDL.alphaOk = false; ctx.restore(); } return; }
  hudPill1(P, col, label, tc, ty);
}
function hudPill1(P, col, label, tc, ty) {
  const hov = mouse.x >= P.x && mouse.x < P.x + P.w && mouse.y >= P.y && mouse.y < P.y + P.h;
  // HUD LAYER (2026-11-29): the whole pill, its words too, kept as one picture per size, colour, words and hover (hlBake)
  const pill = () => hudPill0(P, col, label, tc, ty, hov);
  if (!(typeof hlBake === 'function' && hlBake('hp|' + P.x + ',' + P.y, 'hp|' + P.w + 'x' + P.h + '|' + col + '|' + label + '|' + tc + '|' + (ty - P.y) + '|' + (hov ? 1 : 0), P.x, P.y, P.w, P.h, 8, pill))) pill();
}
function hudPill0(P, col, label, tc, ty, hov) {
  const r = Math.min(5, P.h / 2);
  const m = /^(\w+): (.*)$/.exec(label);
  const b = P.h - 5, bx = P.x + 3, by = P.y + 2.5;
  // B5: the pill and its key cap (no text) are baked once per size, colour and hover (hbStamp, hudbake.js) and stamped after
  const body = g => {
    const gr = g.createLinearGradient(0, P.y, 0, P.y + P.h); gr.addColorStop(0, hov ? 'rgba(84,56,36,0.94)' : 'rgba(62,40,24,0.9)'); gr.addColorStop(1, 'rgba(26,15,9,0.92)');   // (warm cocoa, like the message pills)
    g.fillStyle = gr; rrect(g, P.x, P.y, P.w, P.h, r); g.fill();
    const wg = g.createLinearGradient(P.x, 0, P.x + P.w, 0); wg.addColorStop(0, hexA(col, hov ? 0.3 : 0.18)); wg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = wg; rrect(g, P.x, P.y, P.w, P.h, r); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(P.x + r, P.y + 1, P.w - r * 2, 0.8);
    g.strokeStyle = hexA(col, hov ? 1 : 0.75); g.lineWidth = 0.9; rrect(g, P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1, r); g.stroke();
    if (!m) return;
    // the key: a dark cap ringed in the pill's colour, its letter bright (dark letters on the coloured cap were hard to read)
    g.fillStyle = 'rgba(12,7,18,0.95)'; rrect(g, bx, by, b, b, 2.5); g.fill(); g.strokeStyle = col; g.lineWidth = 1; rrect(g, bx + 0.5, by + 0.5, b - 1, b - 1, 2.5); g.stroke();
  };
  if (typeof hbStamp === 'function' && hbStamp('pill|' + col + '|' + (hov ? 1 : 0) + '|' + (m ? 1 : 0), P.x, P.y, P.w, P.h, 3, body)) {
    // (the styles the drawing used to leave set, for whatever draws next)
    if (m) { ctx.fillStyle = 'rgba(12,7,18,0.95)'; ctx.strokeStyle = col; ctx.lineWidth = 1; } else { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.strokeStyle = hexA(col, hov ? 1 : 0.75); ctx.lineWidth = 0.9; }
  } else body(ctx);
  if (!m) { text(label, P.x + P.w / 2, ty, tc, 7); return; }
  text(m[1], bx + b / 2, by + b / 2 + 0.4, '#ffffff', 6.5);
  text(m[2], bx + b + 3 + (P.x + P.w - bx - b - 3) / 2 - 1, ty, tc, 7);
}
// NAME TAGS IN THE WORLD (townsfolk, waystones): a soft dark pill behind the words so they read over grass, paths and water.
// lines: [[text, colour, size], ...] stacked downward from y (the first line's middle), one pill behind them all
// NO PILE-UPS (2026-11-20, the user: "make sure nothing overlaps"): townsfolk standing close had their names drawn over each other
// (Duskhollow's square). Each frame remembers the tags already drawn; a tag that would cover one moves up, clear of it.
// BOUNCING NAME TAGS (2026-12-13): the list is now emptied as each drawn frame starts (main.js frame). Clearing it only on its
// own screen-refresh timer let a second frame drawn before that clear (online tests drive extra frames) see every tag's old copy,
// so each tag jumped up for a frame and fell back. The timer below stays only as a safety net for drawing done outside frame().
const WTAG = { rects: [], tries: 4 };
(function wtagFrame() { WTAG.rects.length = 0; requestAnimationFrame(wtagFrame); })();
function worldTag(lines, x, y) {
  let w = 0, h = 0; for (const [s, , z] of lines) { w = Math.max(w, textW(s, z)); h += z + 2; }
  for (let k = 0; k < WTAG.tries; k++) {
    const t0 = y - lines[0][2] / 2 - 2.5, hit = WTAG.rects.find(r => x - w / 2 - 5 < r.x + r.w && x + w / 2 + 5 > r.x && t0 < r.y + r.h && t0 + h + 3 > r.y);
    if (!hit) break; y -= t0 + h + 3 - hit.y + 1;
  }
  // (2026-12-30, "make sure no words overlap": a sign that would slide under the clock's banner waits just below it, or rests if that is too far)
  { const W = window.GAME && GAME.scene === 'world' && GAME.world;
    if (W && W.cam && typeof hudTopOn === 'function' && hudTopOn() && HUD_TOP.foot) {
      const z = W.zoom || ZOOM, sx = (x - W.cam.x) * z, t0 = y - lines[0][2] / 2 - 2.5, sy = (t0 - W.cam.y) * z, half = (w / 2 + 5) * z;
      if (sy < HUD_TOP.foot && sx + half > VW / 2 - HUD_TOP.half && sx - half < VW / 2 + HUD_TOP.half) { const d = (HUD_TOP.foot - sy) / z; if (d > 30) return; y += d; }
    } }
  WTAG.rects.push({ x: x - w / 2 - 5, y: y - lines[0][2] / 2 - 2.5, w: w + 10, h: h + 3 });
  const top = y - lines[0][2] / 2 - 2.5; ctx.fillStyle = 'rgba(46,28,18,0.48)'; rrect(ctx, x - w / 2 - 5, top, w + 10, h + 3, Math.min(5, (h + 3) / 2)); ctx.fill();
  let ty = y; for (const [s, c, z] of lines) { text(s, x, ty, c, z); ty += z + 2; }
}
// THE HINT STRIP at the foot of the screen: 'Tab: inventory · Enter: talk' drawn as little gold-edged keycaps with their action
// beside them, all on one soft pill
function keyHints(str, y, col = '#e8e2cf') {
  if (typeof tr === 'function') str = tr(String(str));   // (LANGUAGE: the whole hint is translated, then cut into keycaps)
  const segs = str.split(' · ').map(s => { const m = /^([^:]{1,12}): (.*)$/.exec(s); return m ? { k: m[1], a: m[2] } : { k: null, a: s }; });
  const KS = 6.3, AS = 7.2, kw = k => textW(k, KS) + 7, sw = s => (s.k ? kw(s.k) + 3 : 0) + textW(s.a, AS), gap = 11;
  const W = segs.reduce((t, s) => t + sw(s), 0) + gap * (segs.length - 1) + 16, x0 = VW / 2 - W / 2, H = 14;
  ctx.fillStyle = 'rgba(46,28,18,0.58)'; rrect(ctx, x0, y - H / 2, W, H, 7); ctx.fill();   // (warm cocoa, like the message pills)
  let x = x0 + 8;
  segs.forEach((s, i) => {
    if (s.k) {
      const w = kw(s.k), ky = y - 5;
      // B5: the keycap is baked once per width (hbStamp, hudbake.js)
      const cap = g => {
        const gr = g.createLinearGradient(0, ky, 0, ky + 10); gr.addColorStop(0, 'rgba(104,70,44,0.98)'); gr.addColorStop(1, 'rgba(54,34,20,0.98)');   // (a warm wooden keycap)
        g.fillStyle = gr; rrect(g, x, ky, w, 10, 2.5); g.fill();
        g.strokeStyle = 'rgba(232,190,100,0.75)'; g.lineWidth = 0.6; rrect(g, x + 0.3, ky + 0.3, w - 0.6, 9.4, 2.5); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1.5, ky + 1, w - 3, 0.7);
      };
      if (typeof hbStamp === 'function' && hbStamp('hcap', x, ky, w, 10, 2, cap)) { ctx.strokeStyle = 'rgba(232,190,100,0.75)'; ctx.lineWidth = 0.6; ctx.fillStyle = 'rgba(255,255,255,0.18)'; }
      else cap(ctx);
      text(s.k, x + w / 2, y + 0.3, '#ffe9a8', KS); if (typeof tapHint === 'function' && !(window.GAME && GAME.menu)) tapHint(s.k, x, ky, w, 10); x += w + 3;
    }
    text(s.a, x, y + 0.3, col, AS, 'left'); x += textW(s.a, AS);
    if (i < segs.length - 1) { ctx.fillStyle = 'rgba(232,190,100,0.5)'; ctx.fillRect(Math.round(x + gap / 2 - 0.5), Math.round(y - 0.5), 1.2, 1.2); x += gap; }
  });
}
// PROMPTS IN THE WORLD ('Enter: Campfire', '▲ Enter' at a door, 'Enter: Travel'…): every small centred prompt that starts with
// Enter, drawn while walking about (no menu open), becomes a little bubble: a gold-edged Enter keycap and what it does, on a
// soft pill that bobs gently. Text everywhere else is untouched.
{
  const t0 = text;
  function promptBubble(str, x, y, col, size) {
    const rest = str.replace(/^▲ ?/, '').replace(/^Enter:? ?/, ''), KS = 6, AS = Math.min(7, size), kw = textW('Enter', KS) + 7, aw = rest ? textW(rest, AS) + 4 : 0;
    const W = kw + aw + 8, H = 13, bob = Math.sin(performance.now() / 380) * 0.8, x0 = Math.round(x - W / 2), yy = y + bob;
    const c = typeof col === 'string' && col[0] === '#' ? col : '#ffffff';
    ctx.fillStyle = 'rgba(46,28,18,0.62)'; rrect(ctx, x0, yy - H / 2, W, H, 6.5); ctx.fill();   // (warm cocoa)
    const kx = x0 + 4, ky = yy - 5;
    // B5: the Enter keycap is baked once per width (hbStamp, hudbake.js)
    const cap = g => {
      const gr = g.createLinearGradient(0, ky, 0, ky + 10); gr.addColorStop(0, 'rgba(110,74,46,0.98)'); gr.addColorStop(1, 'rgba(56,36,22,0.98)');
      g.fillStyle = gr; rrect(g, kx, ky, kw, 10, 2.5); g.fill();
      g.strokeStyle = 'rgba(232,190,100,0.85)'; g.lineWidth = 0.6; rrect(g, kx + 0.3, ky + 0.3, kw - 0.6, 9.4, 2.5); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(kx + 1.5, ky + 1, kw - 3, 0.7);
    };
    if (typeof hbStamp === 'function' && hbStamp('ecap', kx, ky, kw, 10, 2, cap)) { ctx.strokeStyle = 'rgba(232,190,100,0.85)'; ctx.lineWidth = 0.6; ctx.fillStyle = 'rgba(255,255,255,0.2)'; }
    else cap(ctx);
    t0('Enter', kx + kw / 2, yy + 0.3, '#ffe9a8', KS);
    if (rest) t0(rest, kx + kw + 4, yy + 0.3, c, AS, 'left');
    if (/^▲/.test(str)) { ctx.fillStyle = 'rgba(255,233,168,0.9)'; ctx.beginPath(); ctx.moveTo(x, yy - H / 2 - 4); ctx.lineTo(x - 3, yy - H / 2 - 1); ctx.lineTo(x + 3, yy - H / 2 - 1); ctx.closePath(); ctx.fill(); }   // (a door: a little arrow up)
  }
  // drawn last: while the world draws, prompts wait in PQ with their place on screen, and go on top once everything else
  // (people, trees, night) is down, so nothing can cover them (an NPC used to hide 'fill watering can')
  let PQ = null;
  text = function (str, x, y, col, size = 10, align = 'center', bold) {
    // (B7: the first letter is checked before the pattern: only 'E' or '▲' can start a prompt)
    if (size <= 7.5 && align === 'center' && typeof str === 'string' && (str.charCodeAt(0) === 69 || str.charCodeAt(0) === 0x25B2) && /^(▲ ?)?Enter(:|$)/.test(str) && window.GAME && GAME.scene === 'world' && !GAME.menu) {
      if (PQ) { PQ.push([str, x, y, col, size, ctx.getTransform(), ctx.globalAlpha]); return; }
      return promptBubble(str, x, y, col, size);
    }
    return t0.apply(this, arguments);
  };
  const dw = drawWorld;
  drawWorld = (...a) => {
    const outer = PQ; PQ = [];
    try { return dw(...a); } finally {
      const q = PQ; PQ = outer;
      for (const [str, x, y, col, size, T, al] of q) { ctx.save(); ctx.setTransform(T); ctx.globalAlpha = al; try { promptBubble(str, x, y, col, size); } catch (e) {} ctx.restore(); }
    }
  };
}

;
// ==== js/combotimer.js ====
'use strict';
// COMBO TIMER: a thin line under the HITS of the combo counter (hud.js drawComboCounter) that shrinks as the chain's window
// (a.comboT, refilled by every hit) runs out, so you can see how long you have to land the next hit and keep a chain (and its
// PAYBACK pay, combopay.js) going. Gold, with a dark track; it fades with the counter. Settings > COMBAT HINTS off hides it.
{
  const dc = drawComboCounter;
  drawComboCounter = (a, now) => {
    const r = dc(a, now);
    if (!(a.combo >= 2) || !(a.comboT > 0) || (typeof SET !== 'undefined' && SET.hints === false)) { a.comboTMax = 0; return r; }
    if (!(a.comboTMax >= a.comboT)) a.comboTMax = a.comboT;   // (a hit refills the window: the full length follows it)
    if (a.comboPopT === now) a.comboTMax = a.comboT;
    const W = 34, k = Math.max(0, Math.min(1, a.comboT / a.comboTMax));
    ctx.save(); ctx.globalAlpha = Math.min(1, a.comboT / 300);
    ctx.translate(VW - 16, 222); ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(40,20,30,0.6)'; ctx.fillRect(-W, 21, W, 1.5);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-W * k, 21, W * k, 1.5);
    ctx.restore();
    return r;
  };
}

;
// ==== js/cardchain.js ====
'use strict';
// CARD CHAINS: cast your cards in a rhythm. A card cast from a spell slot (Q / E / R) within CHAIN.window ms of the last one
// chains with it (melee hits keep the window open, so attack, card, attack, card flows):
//   - the first card's element status is made sure on every foe it hit (burn, freeze, shock, crack or poison), so the next
//     card can set off a reaction with it (elemreact.js): fire then ice is a sure Steam, ice then earth a sure Shatter
//   - RESONANCE: a card of the same element as the one before gets CHAIN.resonance more on top (one-element decks chain too)
//   - the 2nd card does CHAIN.second more; a 3rd FINISHES the chain: CHAIN.finish more and CHAIN.refund of its MP back,
//     then a new chain can start
// Feedback stays calm: while the window is open a small gold link chip sits on your other ready spell slots (Settings >
// COMBAT HINTS off hides it), a small "CHAIN ×2" float shows over you, and a soft chime plays (at most one every 3 s, but a
// finish always chimes). Heroes only: yours and, on the host, each co-op friend's.
const CHAIN = { window: 2500, second: 1.25, finish: 1.5, refund: 0.3, resonance: 1.15, hitWin: 1500, statusEls: ['fire', 'ice', 'lightning', 'earth', 'poison'] };
REACT_CHIPS.CHAIN = ['#ffd23f', ['.##..', '#..#.', '.##.#', '..#..', '.#.##']];   // a little chain link
{
  const cs = castSpell;
  castSpell = (world, a, sp, link, boost = 1) => {
    if (!a || a.kind !== 'player' || a.castSlot == null || !sp || sp.sup) return cs(world, a, sp, link, boost);
    const now = performance.now(), C = a.cardChain;
    const n = C && now - C.at <= CHAIN.window && C.n < 3 ? C.n + 1 : 1;
    if (n >= 2) chainSure(world, C.last, a);   // the card before: its status lands for sure on what it hit
    const same = n >= 2 && C.last && C.last.el === sp.el;   // RESONANCE: the same element again rings truer (for one-element decks)
    const mul = (n === 3 ? CHAIN.finish : n === 2 ? CHAIN.second : 1) * (same ? CHAIN.resonance : 1);
    a.cardChain = { n: n === 3 ? 0 : n, at: now, slot: a.castSlot, last: { el: sp.el, base: sp.power, foes: new Set(), t0: now } };
    a.chainN = a.cardChain.n; a.chainSlot = a.castSlot; a.chainLeft = a.cardChain.n ? CHAIN.window : 0;   // (plain values a co-op friend's game gets: net.js NET_ME)
    if (n >= 2) chainShow(world, a, n, same);
    if (n === 3 && sp.mp) a.mp = Math.min(a.maxMp, (a.mp || 0) + sp.mp * CHAIN.refund);
    return cs(world, a, sp, link, boost * mul);
  };
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const r = dd(world, att, def, opts);
    if (att && att.kind === 'player' && att.cardChain && def && def !== att && opts) {
      const L = att.cardChain.last, now = performance.now();
      if (opts.spell && L && opts.el === L.el && now - L.t0 < CHAIN.hitWin && !def.dead) L.foes.add(def);   // (who the last card hit)
      else if (!opts.spell && att.cardChain.n) { att.cardChain.at = now; att.chainLeft = CHAIN.window; }   // (a melee hit keeps the chain going)
    }
    return r;
  };
}
// each frame: the time left on a hero's chain (guard.js guardTick runs for every hero on this game)
{
  const gt = guardTick;
  guardTick = (world, a, dt) => { const r = gt(world, a, dt); if (a.kind === 'player' && a.cardChain) { a.chainLeft = a.cardChain.n ? Math.max(0, CHAIN.window - (performance.now() - a.cardChain.at)) : 0; a.chainN = a.chainLeft > 0 ? a.cardChain.n : 0; } return r; };
}
// the status of the card before, made sure on each foe it hit (unless the foe already carries it)
function chainSure(world, L, by) {
  if (!L || !CHAIN.statusEls.includes(L.el)) return;
  for (const f of L.foes) {
    if (f.dead) continue; f.status = f.status || {};
    const key = { fire: 'burn', ice: 'freeze', lightning: 'shock', earth: 'crack', poison: 'poison' }[L.el], v = f.status[key];
    if (!(v && (typeof v === 'number' ? v > 0 : v.t > 0))) applyStatus(f, L.el, L.base, by);
  }
}
function chainShow(world, a, n, same) {
  floatText(world, a.x, a.y - 52, (n === 3 ? 'CHAIN FINISH!' : 'CHAIN ×2') + (same ? ' · RESONANCE' : ''), n === 3 ? '#ffd23f' : '#ffe9a8', 7);
  const G = window.GAME;
  if (G && a === world.player) {
    const pr = G.profile; pr.stats = pr.stats || {}; pr.stats.chains = (pr.stats.chains || 0) + (n === 2 ? 1 : 0); if (n === 3) pr.stats.chainFinish = (pr.stats.chainFinish || 0) + 1;
    const t = performance.now();
    if (typeof cuePlay === 'function' && (n === 3 || !(chainShow.at && t - chainShow.at < 3000))) { chainShow.at = t; cuePlay(n === 3 ? [523, 659, 784] : [523, 659]); }
    if (typeof tipEvent === 'function') tipEvent(G, 'chain');
  } else if (G && a.netGid && typeof netStatTo === 'function') netStatTo(G, a.netGid, n === 3 ? 'chainFinish' : 'chains');
}
// the link chip on your other ready spell slots while the chain window is open (top-right corner; reacthint.js uses the left)
{
  const dsb = drawSpellBar;
  drawSpellBar = (a, keysLbl, cx, y, now) => {
    const r = dsb(a, keysLbl, cx, y, now), G = window.GAME, w = G && G.world;
    if (!w || a !== w.player || !a.chainN || !a.spells || (typeof SET !== 'undefined' && SET.hints === false)) return r;
    const left = a.chainLeft || 0; if (left <= 0) return r;   // (plain values, so a co-op friend's own slots show it too)
    const s = SLOT, gap = 5, W = (30 + 3 * s + 2 * gap) * 2, x0 = cx - W / 2;
    for (let i = 0; i < 3; i++) {
      if (i === a.chainSlot || !a.spells[i] || (a.cds[i] || 0) > 0) continue;
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.min(1, left / 400);
      ctx.translate(Math.round(x0 + i * (s + gap) + s - 9), Math.round(y + 1 + Math.sin(now / 200 + i) * 0.8)); ctx.scale(1.3, 1.3);
      reactChip(REACT_CHIPS.CHAIN[0], REACT_CHIPS.CHAIN[1]); ctx.restore();
    }
    return r;
  };
}

;
// ==== js/ecnegun.js ====
'use strict';
// ECNE'S GUN (Zenonia 2): Ecne's basic attacks fire her own shells from her Zenonia 2 effect sheet
// (assets/z2pc001_fx.png, D.classes[4].fx) instead of the mage's arcane orbs and lightning:
//   - 1st and 2nd attack: a red shell with its smoke trail, turned along its flight, bursting in her small fireball on a hit
//   - 3rd attack: a rocket that blows up in her fireball on the first foe it meets (or at the end of its flight),
//     hurting and launching foes around it, as the old finisher did
// Her attack frames already carry her own muzzle flashes (that layer is drawn with her body). Damage matches the old shots.
const ECNE_GUN = { speed: 300, rocket: 240, life: 650, boom: 30, aim: 170 };
const isEcneGun = a => !!(a && a.kind === 'player' && CLASSES[a.cls] && CLASSES[a.cls].gun);
// her effect frames, re-anchored to their centres so they draw where a shell or blast is
const ECNE_FX = (() => {
  const S = D.classes[4] && D.classes[4].fx; if (!S) return null;
  const c = i => { const f = S.frames[i]; return f ? [f[0], f[1], f[2], f[3], -Math.round(f[2] / 2), -Math.round(f[3] / 2)] : null; };
  // 0, 1: the shell flying right (two frames of its trail); 2: the fireball; 3, 4: small flames
  // (her smoke clouds carry a flame jet drawn one way only, so the blasts keep to the fireball)
  return { img: S.img, frames: [c(119), c(111), c(110), c(99), c(100)] };
})();
function ecnePop(world, x, y, big) {
  if (!ECNE_FX) return;
  const seq = big ? [[2, 90, 0, 0], [2, 90, 0, 0], [3, 70, 0, 0], [4, 70, 0, 0]] : [[2, 60, 0, 0], [3, 60, 0, 0], [4, 60, 0, 0]];
  world.fx.push({ bank: ECNE_FX, seq, x, y: y - 12, t: 0, scale: big ? 0.95 : 0.6, dur: seqDur(seq) });
}
{
  const ms = mageShot;
  mageShot = (world, a, M) => {
    if (!isEcneGun(a) || !ECNE_FX) return ms(world, a, M);
    if (a.hitIds.has('shot')) return;
    a.hitIds.add('shot');
    const rocket = a.anim === 'atk3', base = a.atk * M.mul * 1.05;
    fightSfx(world, a, 'shot', rocket);
    const tgt = nearestEnemy(world, a, ECNE_GUN.aim);
    let ang = Math.atan2(DV[a.dir][1], DV[a.dir][0]);
    if (tgt && dist(a, tgt) < ECNE_GUN.aim) {
      const ta = Math.atan2(tgt.y - a.y, tgt.x - a.x);
      if (Math.abs(((ta - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.9) ang = ta;   // soft aim toward foes in front
    }
    const v = rocket ? ECNE_GUN.rocket : ECNE_GUN.speed;
    // (arrow: true keeps the plain-shot path in the projectile update: no element sparks or blue burst)
    world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(ang) * 12, y: a.y, z: 14, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
      life: ECNE_GUN.life, r: rocket ? 10 : 8, opts: { base: rocket ? base * 0.4 : base, pop: M.pop, push: rocket ? 10 : 22, ecneShot: rocket ? 'rocket' : 'shell' },
      hit: new Set(), sp: null, el: null, t: 0, pierce: false, arrow: true, ecne: rocket ? 'rocket' : 'shell', boomBase: base * 0.85 });
  };
}
// the rocket's blast: her fireball and smoke, a ring, and a strike around it that launches
function ecneBoom(world, p) {
  if (p.boomed) return; p.boomed = true; p.life = 0;
  ecnePop(world, p.x, p.y, true);
  ring(world, p.x, p.y, ECNE_GUN.boom, 'fire');
  strike(world, p.owner, p.x, p.y, ECNE_GUN.boom, 0, { base: p.boomBase, launch: 235, pop: 165, push: 30 });
}
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const r = dd(world, att, def, opts);
    if (opts && opts.ecneShot && def) {
      if (opts.ecneShot === 'shell') ecnePop(world, def.x, def.y, false);
      else { const p = world.projs.find(q => q.opts === opts); if (p) { p.x = def.x; p.y = def.y; ecneBoom(world, p); } }
    }
    return r;
  };
}
// a rocket that meets no one blows up at the end of its flight (checked each frame for its owner)
{
  const gt = guardTick;
  guardTick = (world, a, dt) => {
    const r = gt(world, a, dt);
    if (a.kind === 'player' && world.projs) for (const p of world.projs) if (p.owner === a && p.ecne === 'rocket' && !p.boomed && p.life <= dt + 1) ecneBoom(world, p);
    return r;
  };
}
// drawing: the shell turned along its flight, its two trail frames flickering
{
  const dp = drawProj;
  drawProj = p => {
    if (!p.ecne || !ECNE_FX) return dp(p);
    const k = Math.floor(p.t / 70) % 2, rec = ECNE_FX.frames[k], im = img(ECNE_FX.img); if (!rec || !im) return;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(p.x), Math.round(p.y - p.z)); ctx.rotate(Math.atan2(p.vy, p.vx));
    const s = p.ecne === 'rocket' ? 1 : 0.75; ctx.scale(s, s);
    drawRec(im, rec, 0, 0, false, 1); ctx.restore();
  };
}

;
// ==== js/reacthint.js ====
'use strict';
// REACTION HINT: when a foe near you is burning, frozen or poisoned, each ready spell whose element would react with it shows that
// reaction's tiny chip (elemreact.js REACT_CHIPS) in its slot's top-right corner, gently bobbing. It quietly teaches
// THAW / STEAM / OVERLOAD / WILDFIRE without any words. Only the hero's own bar, only foes within REACT_HINT.r.
const REACT_HINT = { r: 120 };
function reactKindFor(el, s) {
  if (!s) return null;
  if (el === 'fire' && s.freeze > 0) return 'THAW';
  if (el === 'earth' && s.freeze > 0) return 'SHATTER';
  if (el === 'fire' && s.poison && s.poison.t > 0) return 'BLIGHT';
  if (el === 'fire' && s.crack > 0) return 'MAGMA';
  if (el === 'wind' && !s.burn && s.poison && s.poison.t > 0) return 'MIASMA';
  if (!s.burn) return null;
  return el === 'ice' ? 'STEAM' : el === 'lightning' ? 'OVERLOAD' : el === 'wind' ? 'WILDFIRE' : null;
}
function reactHintFoes(world, a) {
  return enemiesOf(world, a).filter(o => o.kind === 'monster' && !o.ally && o.status && (o.status.burn || o.status.freeze > 0 || o.status.crack > 0 || (o.status.poison && o.status.poison.t > 0)) && Math.hypot(o.x - a.x, o.y - a.y) < REACT_HINT.r);
}
{
  const dsb = drawSpellBar;
  drawSpellBar = (a, keysLbl, cx, y, now) => {
    const r = dsb(a, keysLbl, cx, y, now);
    const G = window.GAME, w = G && G.world;
    if (!w || a !== w.player || (G.scene !== 'world' && !(G.scene === 'arena' && G.arena && G.arena.training)) || !a.spells || (typeof SET !== 'undefined' && SET.hints === false)) return r;   // (Settings > COMBAT HINTS)
    const s = SLOT, gap = 5, W = (30 + 3 * s + 2 * gap) * 2, x0 = cx - W / 2, sy = y;
    // a nearby foe weak to the spell's element (elemweak.js): the up-arrow chip in the slot's top-left corner
    const near = typeof weakTo === 'function' ? enemiesOf(w, a).filter(o => o.kind === 'monster' && !o.ally && Math.hypot(o.x - a.x, o.y - a.y) < REACT_HINT.r) : [];
    for (let i = 0; i < 3 && near.length; i++) {
      const sp = a.spells[i]; if (!sp || !sp.el || (a.cds[i] || 0) > 0 || !near.some(o => weakTo(o) === sp.el)) continue;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x0 + i * (s + gap) + 2), Math.round(sy + 1 + Math.sin(now / 260 + i + 1.5) * 0.8)); ctx.scale(1.3, 1.3);
      reactChip(REACT_CHIPS.WEAK[0], REACT_CHIPS.WEAK[1]);
      ctx.restore();
    }
    for (let i = 0; i < 3 && near.length && typeof foeElem === 'function'; i++) {   // every nearby foe resists the spell's element: the grey down arrow
      const sp = a.spells[i]; if (!sp || !sp.el || (a.cds[i] || 0) > 0 || near.some(o => weakTo(o) === sp.el) || !near.every(o => foeElem(o) === sp.el)) continue;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x0 + i * (s + gap) + 2), Math.round(sy + 1)); ctx.scale(1.3, 1.3);
      reactChip(REACT_CHIPS.RESIST[0], REACT_CHIPS.RESIST[1]);
      ctx.restore();
    }
    const foes = reactHintFoes(w, a); if (!foes.length) return r;
    for (let i = 0; i < 3; i++) {
      const sp = a.spells[i]; if (!sp || !sp.el || (a.cds[i] || 0) > 0) continue;
      let kind = null; for (const o of foes) if ((kind = reactKindFor(sp.el, o.status))) break;
      const C = kind && REACT_CHIPS[kind]; if (!C) continue;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(x0 + i * (s + gap) + s - 2), Math.round(sy + 1 + Math.sin(now / 260 + i) * 0.8)); ctx.scale(1.3, 1.3);
      reactChip(C[0], C[1]);
      ctx.restore();
    }
    return r;
  };
}
// TOUCH: on a phone the spell buttons are page elements at the right (touch.js), away from the canvas bar, so each one wears
// a small badge for the same hints: ▲ a nearby foe is weak to it, ▼ every nearby foe resists it, ✦ it sets off a reaction.
// (2026-12-03, the user: the ∞ card-chain badge was removed on phones; the chain itself and its float and chime stay.)
// Updated a few times a second; Settings > COMBAT HINTS off clears them.
function touchSpellBadges(game) {
  if (typeof TOUCH === 'undefined' || !TOUCH.on) return;
  const now = performance.now(); if (touchSpellBadges.at && now - touchSpellBadges.at < 200) return; touchSpellBadges.at = now;
  const w = game.world, a = w && w.player, off = !a || (game.scene !== 'world' && !(game.scene === 'arena' && game.arena && game.arena.training)) || !a.spells || (typeof SET !== 'undefined' && SET.hints === false);
  const near = off || typeof weakTo !== 'function' ? [] : enemiesOf(w, a).filter(o => o.kind === 'monster' && !o.ally && Math.hypot(o.x - a.x, o.y - a.y) < REACT_HINT.r);
  const foes = off ? [] : reactHintFoes(w, a);
  for (let i = 0; i < 3; i++) {
    const b = document.querySelector(`[data-id="s${i}"]`); if (!b) continue;
    const sp = !off && a.spells[i], ready = sp && sp.el && !((a.cds[i] || 0) > 0);
    let g = '', col = '';
    if (ready && foes.some(o => reactKindFor(sp.el, o.status))) { g = '✦'; col = '#9fe8ff'; }
    else if (ready && near.some(o => weakTo(o) === sp.el)) { g = '▲'; col = '#ffe08a'; }
    else if (ready && near.length && near.every(o => foeElem(o) === sp.el)) { g = '▼'; col = '#b8c0cc'; }
    let t = b.querySelector('.hintBadge');
    if (!g) { if (t) t.remove(); continue; }
    if (!t) { t = document.createElement('span'); t.className = 'hintBadge'; Object.assign(t.style, { position: 'absolute', top: '-4px', left: '-4px', font: '700 12px "ZCH Pixel", "Fredoka", sans-serif', lineHeight: '16px', width: '16px', height: '16px', textAlign: 'center', borderRadius: '4px', background: 'rgba(30,20,13,0.85)', border: '1px solid #fff', pointerEvents: 'none' }); if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.appendChild(t); }
    t.textContent = g; t.style.color = col;
  }
}
{ const tf = drawTitleFx; drawTitleFx = (game, now) => { const r = tf(game, now); touchSpellBadges(game); return r; }; }

;
// ==== js/aimmark.js ====
'use strict';
// AIM MARK: spells turn to face the nearest foe within 170 px (combat.js castSpell, nearestEnemy). That foe now wears four
// tiny white pixel corners round its feet, so you can see who your next spell will hit. It shows only while one of your
// spells is ready, fades in and out, and slides to a new foe instead of jumping. Only on your own hero, never in menus.
// 2026-12-28, the user: "dont show the lock on": on false = never drawn; spells and swings still find their foe by themselves.
const AIM_MARK = { on: false, r: 170, w: 18, h: 9, fade: 160, alpha: 0.85 };
{
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { const r = tf(game, now); drawAimMark(game, now); return r; };
}
function drawAimMark(game, now) {
  const w = game.world, p = w && w.player, M = AIM_MARK; if (!M.on) return;
  if (!p || (game.scene !== 'world' && !(game.scene === 'arena' && game.arena && game.arena.training)) || !w.cam || (typeof SET !== 'undefined' && SET.hints === false)) return;   // (Settings > COMBAT HINTS)
  const ready = !game.menu && !p.dead && (p.spells || []).some((sp, i) => sp && !((p.cds || [])[i] > 0));
  const t = ready ? nearestEnemy(w, p, M.r) : null;
  const S = w.aimMark = w.aimMark || { a: 0, x: 0, y: 0, last: now };
  const dt = Math.min(100, now - S.last); S.last = now;
  if (t && !t.dead) { if (S.a <= 0) { S.x = t.x; S.y = t.y; } S.x += (t.x - S.x) * Math.min(1, dt / 70); S.y += (t.y - S.y) * Math.min(1, dt / 70); S.a = Math.min(1, S.a + dt / M.fade); S.sc = t.scale || 1; }
  else S.a = Math.max(0, S.a - dt / M.fade);
  if (S.a <= 0) return;
  const Z = w.zoom || ZOOM, b = Math.sin(now / 300) * 0.6, hw = Math.round(M.w * (S.sc || 1) + b), hh = Math.round(M.h * (S.sc || 1) + b * 0.5);
  ctx.save(); ctx.globalAlpha = S.a * M.alpha; ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round((S.x - w.cam.x) * Z), Math.round((S.y - w.cam.y) * Z)); ctx.scale(Z, Z);
  ctx.fillStyle = '#ffffff';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // each corner: a 4 px L
    const x = sx * hw, y = sy * hh;
    ctx.fillRect(sx < 0 ? x : x - 3, y, 4, 1);
    ctx.fillRect(x, sy < 0 ? y : y - 3, 1, 4);
  }
  ctx.restore();
}

;
// ==== js/gacha.js ====
'use strict';
// Card gacha at the town's Summoning Shrine. Summon coins: 10 to start, +1 every real hour (even while away, but at most a day's
// 24 are stored), and a 3% drop from every monster. 1 coin = 1 summon; ×10 summons cost 10 coins.
// (2026-11-26, the user: "accumulation of summon coins seems too fast". Was +10 an hour with no cap and a 5% drop: about 270 a
// day. Now about 50.)

// (2026-11-13: Korean-gacha odds, the user's pick. Was 30, 22, 17, 12, 8, 5.5, 3, 1.5, 0.7, 0.3: an S or better came 1 in 18.)
const GACHA_RATES = [38, 25, 16, 10, 6, 3, 1.3, 0.5, 0.15, 0.05];   // F … SSS+ (percent): S or better about 1 in 50, SSS+ 1 in 2000
const COIN_HOUR = 3600000, COIN_DROP = 0.03, COIN_PER_HOUR = 1, COIN_HOURS_MAX = 24;
// every x10 summon holds at least one card of rank B or better: about 1 in 8 would otherwise be all F to C, a flat first summon.
// The last card is rolled again, at the same odds, until it reaches B (so the higher ranks keep their usual share).
const GACHA_FLOOR = { n: 10, tier: 4 };

function gachaRoll() {
  let r = Math.random() * 100, t = 0;
  while (t < 9 && r >= GACHA_RATES[t]) { r -= GACHA_RATES[t]; t++; }
  const roll = Math.random();
  return makeCard(roll < 0.2 ? pick(ARCANA_CARDS) : roll < 0.32 ? pick(NPC_CARD_IDS) : roll < 0.47 ? pick(SUPPORT_CARDS) : pick(SPECIES_IDS), t);   // 1 in 5 summons is an Arcana spell card, about 1 in 8 a villager, 3 in 20 a heal or buff
}
// hourly coins, granted for every full hour since the last grant (also while the game was closed)
function grantCoins(game) {
  const pr = game.profile;
  if (!pr) return;
  if (pr.coins == null) { pr.coins = 10; pr.coinT = Date.now(); game.save(); return; }
  const passed = Math.floor((Date.now() - (pr.coinT || Date.now())) / COIN_HOUR);
  if (passed > 0) {
    const hours = Math.min(COIN_HOURS_MAX, passed), n = COIN_PER_HOUR * hours;
    pr.coins += n; pr.coinT += passed * COIN_HOUR;   // (hours past the cap are let go, so the clock does not run ahead)
    game.toast(`+${n} summon coin${n > 1 ? 's' : ''}!`, '#ffd23f'); game.save();
  }
}
const nextCoinsIn = pr => Math.max(0, COIN_HOUR - (Date.now() - (pr.coinT || Date.now())));
function pickCoin(game) {
  game.profile.coins = (game.profile.coins || 0) + 1;
  game.toast('A Summon Coin! (+1)', '#ffd23f'); game.save();
}

// ---------------------------------------------------------------- the summoning screen
function gachaMenu() { return { type: 'gacha', results: null, t: 0, cur: 0 }; }
// the summon tokens on the console (casino.js). (2026-11-18, the user: "remove 1 card summon and only 10/100/1000": the x1 token is gone,
// x10 and x100 stand side by side between the Souls panel and the credits; x1000 came and went the same day, "1000 might be too much")
const GBTN = { ten: { x: 150, y: 280, w: 100, h: 76, n: 10 }, hund: { x: 268, y: 280, w: 100, h: 76, n: 100 } };
function summon(game, m, n) {
  const pr = game.profile;
  if ((pr.coins || 0) < n) { game.toast(`Not enough coins (${pr.coins || 0}/${n})`, '#ff8a8a'); return; }
  pr.coins -= n;
  m.results = [];
  const rolls = Array.from({ length: n }, gachaRoll);
  if (n >= GACHA_FLOOR.n && !rolls.some(c => c.tier >= GACHA_FLOOR.tier)) { let c = rolls[n - 1]; for (let k = 0; k < 200 && c.tier < GACHA_FLOOR.tier; k++) c = gachaRoll(); rolls[n - 1] = c; }
  for (const c of rolls) {
    if (pr.cards.length < CARD_BAG_MAX) { pr.cards.push(c); if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid); }
    else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }   // (never lost: it waits in Storage at home)
    m.results.push(c);
  }
  m.t = 0; m.best = Math.max(...m.results.map(c => c.tier)); pachinkoStart(m);
  pr.pulls = (pr.pulls || 0) + n; pr.pullBest = Math.max(pr.pullBest == null ? -1 : pr.pullBest, m.best);   // (the casino shrine's YOUR RECORD)
  game.save();
}
function updateGacha(game, m, dt) {
  m.t += dt;
  if (m.results) {
    pachinkoTick(m, dt);
    const done = m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500;
    if ((hit('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF') || mouse.click) && m.t > 300) {
      if (!done) m.t = 99999; else m.results = null;   // first press skips the reveal, second returns
    }
    return;
  }
  const over = B => mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  m.ang = ((m.ang || 0) + dt * (Object.values(GBTN).some(over) ? 0.0026 : 0.0004)) % (Math.PI * 2);   // the wheel spins up under your finger
  if (hit('Escape')) { game.closeMenu(); return; }
  const B = GBTN;   // 1, Enter, E, 0: x10 · 2: x100 (no single-card summon, no x1000)
  if (hit('Digit1', 'Digit0', 'KeyE', 'Enter') || clicked(B.ten.x, B.ten.y, B.ten.w, B.ten.h)) summon(game, m, 10);
  else if (hit('Digit2') || clicked(B.hund.x, B.hund.y, B.hund.w, B.hund.h)) summon(game, m, 100);
}
function drawGacha(game, m, now) {
  const pr = game.profile;
  if (m.results) {   // the pachinko machine, then the cards (pachinko.js)
    if (m.t < m.intro) { ctx.save(); pachinkoCamera(m, now); drawPachinko(game, m, now); ctx.restore(); return; }
    const L = cabLight(m, now); ctx.fillStyle = '#08040e'; ctx.fillRect(0, 0, VW, VH);
    drawSummonStage(now); drawCabinetFrame(L, now); drawCabinetTray(L, now); ledPlate(420, 312, 86, 24, pr.coins || 0, now); summonTokens(pr.coins || 0, now, true);
    const T0 = m.t; m.t -= m.intro;   // the reveal runs on its own clock after the jackpot
    drawSummonReveal(m, now);
    m.t = T0; return;
  }
  drawCasinoShrine(game, m, now);   // (casino.js)
}
// THE REVEAL: the cards burst out of the middle of the screen towards you and land in the air over the wheel, each with a
// shadow on the floor, then flip one by one. Every flip flashes; A and up throw a ring of light and keep a turning glow, and
// the best card stands in a pillar of light. Ten cards use the art-first mini card; a single card is the full card.
const REVEAL = { small: { w: 68, h: 95, gapX: 16, gapY: 16, y: 38 }, big: { w: 112, h: 172, y: 56 }, cols: 5, fly: 420, stagger: 45, flipAt: 800, flipEach: 180, flipMs: 300, from: 0.15, glowFrom: 5 };
const revealEase = t => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
function drawSummonReveal(m, now) {
  const V = REVEAL, F = CASINO.fx, R = m.results, n = R.length, S = n > 1 ? V.small : V.big, cols = n > 1 ? V.cols : 1, W = S.w, H = S.h, gapX = S.gapX || 0, gapY = S.gapY || 0;
  const gx0 = VW / 2 - (cols * (W + gapX) - gapX) / 2, gy0 = S.y, age = m.t;
  if (age < 240) { ctx.fillStyle = `rgba(255,255,255,${1 - age / 240})`; ctx.fillRect(0, 0, VW, VH); }
  R.forEach((c, i) => {
    const tx = gx0 + (i % cols) * (W + gapX) + W / 2, ty = gy0 + Math.floor(i / cols) * (H + gapY) + H / 2, fly = Math.min(1, Math.max(0, (age - i * V.stagger) / V.fly)), e = revealEase(fly), sc = V.from + (1 - V.from) * e;
    const flip = m.flips ? spFlip(m, i) : Math.min(1, Math.max(0, (age - V.flipAt - i * V.flipEach) / V.flipMs)), done = flip >= 1, col = rankColor(c.tier, now), bob = fly >= 1 ? Math.sin(now / 520 + i * 1.3) * 2.2 : 0, best = c.tier === m.best && m.best >= V.glowFrom;
    if (fly <= 0) return;
    const x = VW / 2 + (tx - VW / 2) * e, y = 170 + (ty - 170) * e + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + H * 0.56 * sc + 6 - bob, W * 0.42 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();   // its shadow below it
    if (flip > 0 && c.tier >= V.glowFrom) {   // the glow that stays, turning behind the card
      const t = c.tier >= 8 ? F.white : c.tier >= 6 ? F.gold : F.violet; casinoFx(F.light, t, x, y, H * 2.1, now / 900, Math.min(1, flip * 1.5) * 0.9); casinoFx(F.star9, t, x, y, H * 1.9 + 8 * Math.sin(now / 150 + i), -now / 1400, Math.min(1, flip * 1.5) * 0.7);
    }
    if (best && flip > 0) {   // the pillar
      const pg = ctx.createLinearGradient(x - W, 0, x + W, 0); pg.addColorStop(0, 'rgba(0,0,0,0)'); pg.addColorStop(0.5, 'rgba(255,240,190,0.75)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, flip * 2) * (0.75 + 0.25 * Math.sin(now / 130)); ctx.fillStyle = pg; ctx.fillRect(x - W, 0, W * 2, VH); ctx.restore();
    }
    if (flip > 0.25 && flip < 1) {   // the flash of the flip, a ring of light flying out
      const fk = (flip - 0.25) / 0.75, big = c.tier >= V.glowFrom;
      casinoFx(F.ring, c.tier >= 6 ? F.gold : F.violet, x, y, W * (1.2 + fk * (big ? 3.6 : 1.8)), 0, 1 - fk);
      if (big) for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2 + i, d = W * (0.5 + fk * 1.3); casinoFx(F.star8, F.white, x + Math.cos(an) * d, y + Math.sin(an) * d * 0.8, 26 * (1 - fk), an, 1); }
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    if (flip <= 0) drawCardBack(x - W / 2, y - H / 2, W, H, now); else drawCardFlip(c, x, y, W, H, flip, now, n === 1);
    ctx.restore();
    
  });
  const end = V.flipAt + n * V.flipEach + 500, ready = age > end;
  if (ready || !m.flips) text(ready ? 'Click / Enter to continue' : 'Click to skip', 96, VH - 16, `rgba(255,255,255,${0.5 + 0.4 * Math.sin(now / 250)})`, 8);
}
// a steel plate like the inventory's: dark slate, a bevelled rim
function shrinePlate(x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8 * RES; ctx.shadowOffsetY = 3 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(42,51,70,0.94)'); g.addColorStop(1, 'rgba(18,22,32,0.94)');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(x, y, x + w, y + h); rim.addColorStop(0, '#e0e6f0'); rim.addColorStop(0.45, '#7a8498'); rim.addColorStop(1, '#262c3a');
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6; rrect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.8; rrect(ctx, x + 3, y + 3, w - 6, h - 6, 4); ctx.stroke();
}

;
// ==== js/quests.js ====
'use strict';
// Quests. The Quest Master by the fountain keeps a bounty board of 4 offers; take up to 3 at once. Progress is
// tracked as you play (a tracker sits on the right of the screen, like the original game's quest list) and
// finished quests are handed in at the Quest Master for EXP, summon coins and a card or piece of gear.

const QUESTS = { board: 4, active: 3 };

function questState(pr) {
  if (!pr.quests) pr.quests = { board: [], active: [], done: 0 };
  while (pr.quests.board.length < QUESTS.board) pr.quests.board.push(makeQuest(pr));
  return pr.quests;
}
function makeQuest(pr) {
  const maxZ = Math.min(ZONES.length - 1, Math.floor(((pr.lv || 1) - 1) / 5));
  const z = randi(0, maxZ), Z = ZONES[z], mobs = Z.mobs.filter(id => D.monsters[id]);
  const kind = pick(['kill', 'kill', 'zone', 'rank', 'cards', 'chest', 'cave', 'rift', 'layer', 'combo']);
  let q, n, mult;
  switch (kind) {
    case 'kill': { const sp = pick(mobs); n = randi(5, 10); mult = n * 1.6;
      q = { type: 'kill', sp, title: `Hunt: ${SPECIES[sp].name}`, desc: `Defeat ${n} ${SPECIES[sp].name} in ${Z.name}.`, line: `Defeat ${SPECIES[sp].name}` }; break; }
    case 'zone': n = randi(12, 24); mult = n * 1.2;
      q = { type: 'zone', title: `Clear ${Z.name}`, desc: `Defeat ${n} monsters anywhere in ${Z.name}.`, line: `Monsters in ${Z.name}` }; break;
    case 'rank': { const tier = Z.ranks[1]; n = randi(3, 6); mult = n * 3;
      q = { type: 'rank', tier, title: 'Elite Bounty', desc: `Defeat ${n} monsters of rank ${RANKS[tier]} or higher.`, line: `Rank ${RANKS[tier]}+ monsters` }; break; }
    case 'cards': n = randi(3, 6); mult = 18;
      q = { type: 'cards', title: 'Card Collector', desc: `Pick up ${n} monster cards.`, line: 'Cards picked up' }; break;
    case 'chest': n = randi(1, 2); mult = 28;
      q = { type: 'chest', title: 'Treasure Hunter', desc: `Open ${n} treasure chest${n > 1 ? 's' : ''} in the Wilds (look for the gold beam).`, line: 'Chests opened' }; break;
    case 'cave': n = 1; mult = 60;
      q = { type: 'cave', title: 'Rift Diver', desc: 'Defeat the boss inside a black hole.', line: 'Black hole boss defeated' }; break;
    case 'rift': n = 1; mult = 60;
      q = { type: 'rift', title: 'Survivor', desc: 'Survive a Survival Rift (a trapped treasure chest).', line: 'Rift survived' }; break;
    case 'layer': n = randi(2, 4); mult = 24;
      q = { type: 'layer', title: 'Layer Adept', desc: `Fire ${n} LAYERED skills (transcend, pick cards, LAYER again).`, line: 'LAYERED skills' }; break;
    default: n = randi(12, 24); mult = 22;
      q = { type: 'combo', title: 'Juggler', desc: `Land a ${n}-hit combo.`, line: 'Best combo' }; break;
  }
  const hard = ['cave', 'rift', 'rank'].includes(kind);
  return Object.assign(q, {
    id: Math.random().toString(36).slice(2, 9), zone: z, need: n, have: 0, done: false,
    reward: { exp: Math.round(killExp(Z.ranks[1]) * mult), coins: hard ? 3 : 1, item: Math.random() < 0.5 ? 'card' : 'gear', tier: Math.min(9, Z.ranks[1] + (hard ? 1 : 0)) },
  });
}
const rewardText = r => `${r.exp} EXP · ${r.coins} coin${r.coins > 1 ? 's' : ''} · ${RANKS[r.tier]} ${r.item}`;

// progress events from the game
function questEvent(game, type, info = {}) {
  if (!game || game.scene !== 'world' || !game.profile) return;
  dailyEvent(game, type, info);   // the daily contracts hear the same events (daily.js)
  seasonEvent(game, type);   // and so does the season bar (season.js)
  wellEvent(game, type, info);    // and so does the well quest (wellquest.js)
  sqEvent(game, type, info);      // and the side quests (sidequests.js)
  treeEvent(game, type, info);    // and the tree folk's favours
  tentEvent(game, type);          // and the camps'
  const Q = questState(game.profile);
  for (const q of Q.active) {
    if (q.done) continue;
    let inc = 0;
    if (type === 'kill') {
      if (q.type === 'kill' && info.sp === q.sp) inc = 1;
      else if (q.type === 'zone' && info.zone === q.zone) inc = 1;
      else if (q.type === 'rank' && info.tier >= q.tier) inc = 1;
    } else if (type === 'combo' && q.type === 'combo') { q.have = Math.max(q.have, info.n || 0); }
    else if (type === q.type) inc = 1;
    q.have = Math.min(q.need, q.have + inc);
    if (q.have >= q.need) {
      q.done = true;
      game.toast(`Quest complete: ${q.title}! Hand it in at the Quest Master`, '#6ae0ff');
      game.save();
    }
  }
}
function claimQuest(game, q) {
  const pr = game.profile, Q = questState(pr), Z = ZONES[q.zone];
  Q.active = Q.active.filter(x => x !== q); Q.done++;
  pr.coins = (pr.coins || 0) + q.reward.coins;
  if (q.reward.item === 'card') game.pickup({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), q.reward.tier) });
  else game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), q.reward.tier, pr.cls) });
  game.gainExp(q.reward.exp);
  game.toast(`Reward: ${rewardText(q.reward)}`, '#ffd23f');
  game.save();
}

// ---------------------------------------------------------------- the quest board screen
function questMenu() { return { type: 'quest', t: 0 }; }
const QB = { x: 40, y: 34, w: 560, h: 300 };
const qOffer = i => ({ x: QB.x + 16, y: QB.y + 44 + i * 58, w: 262, h: 52 });
const qActive = i => ({ x: QB.x + 290, y: QB.y + 44 + i * 74, w: 254, h: 68 });
const qBtn = (R, k = 0) => ({ x: R.x + R.w - 64 - k * 66, y: R.y + R.h - 18, w: 58, h: 14 });
const QUEST_REROLL_FOOD = 5;   // refreshing the board costs food
const QREROLL = { x: QB.x + 16, y: QB.y + QB.h - 26, w: 120, h: 16 };
function updateQuestMenu(game, m, dt) {
  m.t += dt;
  const pr = game.profile, Q = questState(pr);
  if (hit('Escape') || (m.t > 200 && hit('KeyJ'))) { game.closeMenu(); return; }
  Q.board.forEach((q, i) => {
    if (!clicked(...Object.values(qBtn(qOffer(i))))) return;
    if (Q.active.length >= QUESTS.active) { game.toast(`You can carry ${QUESTS.active} quests at a time`, '#ff8a8a'); return; }
    Q.active.push(q); Q.board[i] = makeQuest(pr); game.toast(`Quest accepted: ${q.title}`, '#6ae0ff'); game.save();
  });
  Q.active.slice().forEach((q, i) => {
    const R = qActive(i);
    if (q.done && clicked(...Object.values(qBtn(R)))) claimQuest(game, q);
    else if (!q.done && clicked(...Object.values(qBtn(R)))) { Q.active = Q.active.filter(x => x !== q); game.toast('Quest abandoned', '#c9c1a8'); game.save(); }
  });
  if (clicked(QREROLL.x, QREROLL.y, QREROLL.w, QREROLL.h)) {   // new bounties cost food (the cheapest first)
    if (!payFood(pr, QUEST_REROLL_FOOD)) { game.toast(`New bounties cost ${QUEST_REROLL_FOOD} food — you carry ${edibleCount(pr)}`, '#ff8a8a'); return; }
    Q.board = Q.board.map(() => makeQuest(pr)); game.save(); game.toast(`New bounties posted (−${QUEST_REROLL_FOOD} food)`, '#ffe9a8');
  }
}
function qButton(B, label, col, now) {
  const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
  g.addColorStop(0, hov ? '#a8742a' : '#8a5a1c'); g.addColorStop(1, hov ? '#5a3410' : '#3e240c');   // (a deep gold, so its bright label reads)
  ctx.fillStyle = g; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = hov ? '#fff0b0' : '#e8be64'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 4); ctx.stroke();
  text(label, B.x + B.w / 2, B.y + B.h / 2 + 0.4, col || '#fff4d0', 7);
}
function drawQuestMenu(game, m, now) {
  const pr = game.profile, Q = questState(pr);
  ctx.fillStyle = 'rgba(6,4,12,0.78)'; ctx.fillRect(0, 0, VW, VH);
  // the board: a wooden frame around parchment (its ink is the dark parchment ink, inkRaw: the slate lift made it pale on pale)
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 4 * RES;
  const wd = ctx.createLinearGradient(0, QB.y, 0, QB.y + QB.h); wd.addColorStop(0, '#7a4a22'); wd.addColorStop(1, '#4a2a12');
  ctx.fillStyle = wd; rrect(ctx, QB.x - 8, QB.y - 8, QB.w + 16, QB.h + 16, 8); ctx.fill(); ctx.restore();
  ctx.fillStyle = PARCH; rrect(ctx, QB.x, QB.y, QB.w, QB.h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,30,0.5)'; ctx.lineWidth = 1; rrect(ctx, QB.x + 4, QB.y + 4, QB.w - 8, QB.h - 8, 3); ctx.stroke();
  goldTitle('QUEST MASTER', VW / 2, QB.y + 2, 13, now);
  inkRaw('BOUNTY BOARD', QB.x + 16, QB.y + 30, INK, 9);
  inkRaw(`YOUR QUESTS  ${Q.active.length}/${QUESTS.active}`, QB.x + 290, QB.y + 30, INK, 9);
  inkRaw(`${Q.done} completed`, QB.x + QB.w - 16, QB.y + 30, INK_SOFT, 7, 'right', false);
  // offers: pinned notes
  Q.board.forEach((q, i) => {
    const R = qOffer(i);
    ctx.fillStyle = 'rgba(255,248,225,0.85)'; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,30,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 3); ctx.stroke();
    ctx.fillStyle = '#b8301a'; ctx.beginPath(); ctx.arc(R.x + R.w / 2, R.y + 3, 2.6, 0, Math.PI * 2); ctx.fill();   // pin
    inkRaw(q.title, R.x + 8, R.y + 10, '#1a5a8a', 8.5);
    inkRaw(ZONES[q.zone].name, R.x + R.w - 8, R.y + 10, INK_SOFT, 6.5, 'right', false);
    inkWrap(q.desc, R.x + 8, R.y + 21, R.w - 16, 6.8, INK, 8.5, { max: 2, w2: R.w - 76, raw: true });
    inkRaw(rewardText(q.reward), R.x + 8, R.y + R.h - 10, '#8a5a14', 6.5, 'left', false);
    qButton(qBtn(R), 'Accept', null, now);
  });
  // active quests with progress
  for (let i = 0; i < QUESTS.active; i++) {
    const R = qActive(i), q = Q.active[i];
    ctx.fillStyle = q ? (q.done ? 'rgba(200,240,190,0.7)' : 'rgba(255,248,225,0.75)') : 'rgba(160,120,70,0.15)';
    rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill();
    if (!q) { inkRaw('— free slot: accept a bounty —', R.x + R.w / 2, R.y + R.h / 2, 'rgba(90,60,30,0.8)', 7.5, 'center', false); continue; }
    inkRaw(q.title, R.x + 8, R.y + 10, q.done ? '#2a7a2a' : '#1a5a8a', 8.5);
    // (the bar moves down a little when a second line of Large text needs the room)
    const dy = inkWrap(q.desc, R.x + 8, R.y + 21, R.w - 16, 6.6, INK, 8.2, { max: 2, raw: true });
    const k = q.have / q.need, by = Math.max(R.y + 38, Math.round(dy - 2));
    ctx.fillStyle = 'rgba(60,40,20,0.35)'; rrect(ctx, R.x + 8, by, R.w - 16, 7, 3); ctx.fill();
    ctx.fillStyle = q.done ? '#3cc84a' : '#3a8aff'; rrect(ctx, R.x + 8, by, (R.w - 16) * k, 7, 3); ctx.fill();
    text(`${q.have} / ${q.need}`, R.x + R.w / 2, by + 3.8, '#ffffff', 6);
    inkRaw(rewardText(q.reward), R.x + 8, R.y + R.h - 10, '#8a5a14', 6.5, 'left', false);
    qButton(qBtn(R), q.done ? 'Claim!' : 'Abandon', q.done ? '#a8ff9a' : '#ffb0a0', now);
  }
  qButton(QREROLL, `↻ New bounties · ${QUEST_REROLL_FOOD} food`, null, now);
  text('Click Accept / Claim · Esc: close', VW / 2, QB.y + QB.h + 18, '#c9c1a8', 7.5);
}

// tracker on the right side of the screen (like the original's quest list)
// THE SIDE LIST'S BAND: the daily contracts, side quests and travellers' quests under the story tracker sit on the same soft
// dark band (chapters.js): the lines are gathered first, the band is sized to them, then they are written over it
function drawQuestTracker(game, now) {
  const calls = [], t0 = text;
  text = (...a) => { calls.push(a); };
  try { drawQuestTrackerLines(game, now); } finally { text = t0; }
  const rows = calls.filter(a => a[0] && a[2] != null); if (!rows.length) return;
  let top = Infinity, bot = -Infinity, wid = 0;
  for (const [str, , y, , size = 10] of rows) { top = Math.min(top, y - size * 0.7); bot = Math.max(bot, y + size * 0.6); wid = Math.max(wid, textW(String(str), size)); }
  const bw = wid + 34, bx = VW - bw, y0 = Math.max(top - 3, typeof storyTrackerH === 'function' && storyTrackerH(game) ? 20 + storyTrackerH(game) : 0), h = bot + 3 - y0;   // (it starts where the story tracker's band ends, so the two join without a darker overlap)
  const bg = ctx.createLinearGradient(bx, 0, VW, 0); bg.addColorStop(0, 'rgba(46,28,18,0)'); bg.addColorStop(0.35, 'rgba(46,28,18,0.45)'); bg.addColorStop(1, 'rgba(46,28,18,0.58)');
  ctx.fillStyle = bg; ctx.fillRect(bx, y0, bw, h);
  const gl = ctx.createLinearGradient(bx + bw * 0.3, 0, VW, 0); gl.addColorStop(0, 'rgba(232,190,100,0)'); gl.addColorStop(1, 'rgba(232,190,100,0.5)');
  ctx.fillStyle = gl; ctx.fillRect(bx + bw * 0.3, y0 + h - 0.7, bw * 0.7, 0.7);
  for (const a of calls) t0(...a);
}
function drawQuestTrackerLines(game, now) {
  const pr = game.profile; if (!pr) return;
  let y = drawDailyTracker(game, 22 + storyTrackerH(game) + 2);   // (under the main quest, chapters.js; then the daily contracts, daily.js)
  for (const q of pr.quests ? pr.quests.active : []) {
    text(q.title, VW - 8, y, q.done ? '#ffd23f' : '#6ae0ff', 8, 'right');
    text(q.done ? '✔ Return to the Quest Master' : `${q.line} ${q.have}/${q.need}`, VW - 8, y + 10, q.done ? '#ffe9a8' : '#ffffff', 7, 'right');
    y += 24;
  }
  for (const q of pr.holeQuests || []) {   // the travellers' black hole quests
    text('◉ ' + q.title, VW - 8, y, '#c890ff', 8, 'right');
    text(q.line, VW - 8, y + 10, '#e8dcff', 7, 'right');
    y += 24;
  }
  huntLine(game, y);
}
// WHAT YOU HUNT, the list's last line (2026-12-26, the user: "remove the weekly from the left and add it to the right so when you collapse the
// menu it also collapses with it"): your hunt target and where it lives (book.js), or else the next monster of this week's list and how far along
function huntLine(game, y) {
  const w = game.world, pr = game.profile; if (!w || !w.overworld || w.home || w.interior || typeof mbookWeek !== 'function') return;
  if (pr.hunt && SPECIES[pr.hunt]) { const z = typeof MBOOK_ZONE !== 'undefined' ? MBOOK_ZONE[pr.hunt] : null; text(`★ ${SPECIES[pr.hunt].name} · ${z != null ? ZONES[z].name : 'off the road'}`, VW - 8, y, '#ffe070', 7, 'right'); return; }
  if (typeof eveBare === 'function' && eveBare(game)) return;
  const W = mbookWeek(pr), e = W && W.list.find(q => q.have < MBOOK_WEEK.need); if (e) text(`Weekly: ${SPECIES[e.sp].name} ${e.have}/${MBOOK_WEEK.need}`, VW - 8, y, '#a8ffb4', 7, 'right');
}

;
//# sourceMappingURL=zch_21.js.map
