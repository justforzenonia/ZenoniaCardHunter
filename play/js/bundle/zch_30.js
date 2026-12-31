'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_30.js'] = 1;
// ==== js/radar.js ====
'use strict';
// RADAR (Settings ▸ RADAR, on by default): a small round map of what is around you in the Wilds, out to about 420 px.
//   you        a white arrow in the middle, facing the way you face
//   monsters   red dots (bosses bigger and orange); elites in their trait's colour; one not yet in your Monster Book has a
//              purple ring (book.js)
//   your hunt target (Monster Book ▸ Enter)   a gold star
//   on this week's hunt list (not yet done)   a soft green ring; the next one is named in the list on the right
//   chests     gold squares          your partner and pets   green          co-op friends   blue
//   plateaus   pale blocks with a bright notch at their stairs (plateaus.js)
//   camps      a little tent, gold while its folk have a job for you today, dim once it is done (tentfolk.js)
//   cave mouths  a little sandy arch with a dark doorway, dim once today's cave chest is taken (rockcaves.js)
// It sits on the left between the partner panel and the pills; with touch controls on (touch.js) it moves to the top, beside
// the clock, out of the way of the touch buttons. Off the road (homes, black holes, the arena) it hides.
const RADAR = { range: 420, r: 32, at: () => ({ x: 46, y: 148 }) };   // (phone too, since 2026-11-20: on the right it sat under the trackers and its label under TALK; the left pills it once dodged are hidden on a phone)   // (phone: under the trackers on the right, 2026-11-08; at 432,44 it covered their text)
// a cliff with its corners cut (cliffshapes.js): its outline as a path, along the back from left to right and back along its foot
function radarCliff(P, x0, y0, u) {
  ctx.beginPath(); for (let c = 0; c < P.w; c++) { ctx.lineTo(x0 + c * u, y0 + P.top[c] * u); ctx.lineTo(x0 + (c + 1) * u, y0 + P.top[c] * u); }
  for (let c = P.w - 1; c >= 0; c--) { ctx.lineTo(x0 + (c + 1) * u, y0 + P.foot[c] * u); ctx.lineTo(x0 + c * u, y0 + P.foot[c] * u); }
  ctx.closePath(); ctx.fill();
}
function drawRadar(world, now) {
  const G = window.GAME, p = world && world.player; if (!G || G.world !== world || !p || !world.overworld || world.home || G.menu || G.scene !== 'world') return;
  if (typeof SET !== 'undefined' && SET.radar === false) return;
  const { x: cx, y: cy } = RADAR.at(), R = RADAR.r, k = R / RADAR.range, pr = G.profile || {};
  const dot = (wx, wy) => { const dx = (wx - p.x) * k, dy = (wy - p.y) * k, d = Math.hypot(dx, dy); if (d > R - 3) return null; return { x: cx + dx, y: cy + dy }; };
  resetView(); ctx.save();
  ctx.fillStyle = 'rgba(8,10,20,0.62)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,216,96,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(cx, cy, R / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 1, 0, Math.PI * 2); ctx.clip();
  if (typeof PLAT !== 'undefined') for (const P of PLAT.list) {   // plateaus: a pale raised block with a bright notch where its stairs are (plateaus.js)
    const x0 = cx + (P.x * T - p.x) * k, y0 = cy + (P.y * T - p.y) * k, w = P.w * T * k, h = P.h * T * k;
    if (x0 > cx + R || x0 + w < cx - R || y0 > cy + R || y0 + h < cy - R) continue;
    ctx.fillStyle = 'rgba(214,200,160,0.28)'; if (P.cells) radarCliff(P, x0, y0, T * k); else ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(232,200,140,0.7)'; ctx.lineWidth = 0.7; if (P.cells) ctx.stroke(); else ctx.strokeRect(x0 + 0.35, y0 + 0.35, w - 0.7, h - 0.7);
    ctx.fillStyle = '#fff4d0'; ctx.fillRect(cx + (P.sx * T - p.x) * k, y0 + h - 1, 2 * T * k, 1.6);   // (its stairs)
  }
  if (typeof zoneDoors === 'function') for (const d of zoneDoors(world)) {   // camps (tentfolk.js): a little tent, warm gold while today's job is open, dim once it is done
    if (!d.camp) continue; const q = dot(d.x, d.y - 8); if (!q) continue;
    const S = pr.tents && pr.tents[d.key], done = S && S.day === dayNo() && S.state === 2;
    ctx.fillStyle = '#0a1420'; ctx.beginPath(); ctx.moveTo(q.x, q.y - 4); ctx.lineTo(q.x + 4.2, q.y + 2.6); ctx.lineTo(q.x - 4.2, q.y + 2.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = done ? 'rgba(210,200,170,0.5)' : '#ffd27a'; ctx.beginPath(); ctx.moveTo(q.x, q.y - 3); ctx.lineTo(q.x + 3.2, q.y + 2); ctx.lineTo(q.x - 3.2, q.y + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2410'; ctx.fillRect(q.x - 0.6, q.y, 1.2, 2);   // (its door)
  }
  // (HUD layer, 2026-11-29: the chests come from world.js objProps, its short list of chests and crates in world.objects order,
  // the list drawWorld itself uses; walking all ~37,000 objects here cost ~1 ms a frame. The same dots in the same order.)
  for (const o of (typeof objProps === 'function' ? objProps(world) : world.objects) || []) if (o.chest && !o.opened) { const q = dot(o.x, o.bottom != null ? o.bottom : o.y); if (q) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); } }
  for (const C of world._rcCaves || []) {   // cave mouths (rockcaves.js): a little arch, dim once today's chest is taken
    if (!(pr.rcFound && pr.rcFound[C.key])) continue;   // (a hidden cave, not found yet, stays off the radar)
    const q = dot(C.x, C.y); if (!q) continue; const done = typeof rcToday === 'function' && rcToday(pr, C.key);
    // (2026-11-08: like the caves' own arch: pale stone over a purple swirl; dimmed once today's chest is taken)
    ctx.fillStyle = done ? 'rgba(160,156,150,0.6)' : '#ece4d8'; ctx.beginPath(); ctx.moveTo(q.x - 3.2, q.y + 2); ctx.lineTo(q.x - 3.2, q.y - 1); ctx.arc(q.x, q.y - 1, 3.2, Math.PI, 0); ctx.lineTo(q.x + 3.2, q.y + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = done ? 'rgba(80,60,100,0.7)' : '#8a3cc8'; ctx.beginPath(); ctx.arc(q.x, q.y + 0.2, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  const stars = [], W = typeof mbookWeek === 'function' ? mbookWeek(pr) : null, wkTodo = W ? W.list.filter(e => e.have < MBOOK_WEEK.need) : [], wkLeft = new Set(wkTodo.map(e => e.sp)), wkNext = wkTodo[0];   // (the weekly hunt: book.js)
  for (const a of world.actors) {
    if (a === p || a.dead || a.away || a.riding || a.remove) continue;
    const q = dot(a.x, a.y); if (!q) continue;
    if (a.kind === 'player') { ctx.fillStyle = '#6ac8ff'; ctx.beginPath(); ctx.arc(q.x, q.y, 2, 0, Math.PI * 2); ctx.fill(); continue; }
    if (a.kind !== 'monster') continue;
    if (a.ally) { ctx.fillStyle = a.owner === p || a.heroPartner ? '#7aea8a' : '#5ad0b8'; ctx.fillRect(q.x - 1, q.y - 1, 2.2, 2.2); continue; }
    if (a.animalBody || a.dummy) continue;
    const t = typeof eliteTrait === 'function' ? eliteTrait(a) : null, big = a.boss ? 2.6 : t ? 2 : 1.4;
    plOval(q.x, q.y, big, big, a.boss ? '#ff9a3a' : t ? FELITE.traits[t].col : '#ff5a5a');
    if (pr.hunt && a.sp === pr.hunt) { stars.push(q); continue; }   // (your hunt target: a gold star, drawn last, on top: book.js)
    if (a.sp && SPECIES[a.sp] && !(pr.book && pr.book[a.sp])) plOval(q.x, q.y, big + 1.4, big + 1.4, '#c8a8ff', 0.8);
    else if (wkLeft.has(a.sp)) plOval(q.x, q.y, big + 1.4, big + 1.4, '#9fe8a8', 0.8);   // (on this week's hunt list, not yet done: book.js)
  }
  for (const q of stars) { ctx.fillStyle = '#ffd860'; ctx.strokeStyle = '#3a2404'; ctx.lineWidth = 0.8; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r2 = i % 2 ? 1.6 : 4, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(q.x + Math.cos(an) * r2, q.y + Math.sin(an) * r2); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  // you: an arrow the way you face
  const an = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][p.dir] ?? -Math.PI / 2;   // (combat.js dirTo: 0 up, 1 right, 2 down, 3 left)
  // (what you hunt and the next monster of the weekly list were written under here; since 2026-12-26 they are a line of the list on the right: quests.js)
  if (pr.wishUntil > Date.now()) {   // a wish on a shooting star is running (pats.js): a little ☆ and the minutes left, on the rim
    const left = Math.ceil((pr.wishUntil - Date.now()) / 60000), wx = cx + R * 0.72, wy = cy - R * 0.72;
    ctx.fillStyle = 'rgba(20,16,36,0.85)'; ctx.beginPath(); ctx.arc(wx, wy, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 0.8; ctx.stroke();
    text(`☆${left}`, wx, wy + 0.5, '#fff0b0', 5);
  }
  ctx.translate(cx, cy); ctx.rotate(an); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-3, -3); ctx.lineTo(-1.5, 0); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill();
  ctx.restore();
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); drawRadar(world, now); return r; };
}

;
// ==== js/beltmove.js ====
'use strict';
// MOVE OR HIDE THE ITEM BELT (2026-11-20, the user: "able to move item slot around the screen and even remove it but a button on the
// left of the QER skill to open it back up"). The item belt (hud.js BELT, drawItemBelt) can be:
//   dragged      press anywhere on its plate and drag (mouse or finger); a press that does not move is still a tap, so a tap on a
//                socket uses that item and a drag never does. The spot is kept per device (settings.js SET.beltAt: one spot for the
//                touch layout, one for mouse and keys) and is held on screen at any size. A double tap on the ITEMS tab puts it back home.
//   hidden       the little x on the plate's top right corner. Keys 5-8 and P still use items while it is hidden.
//   brought back the ITEMS button just left of the Q/E/R skills (on a phone a round button left of Q/E/R; with a mouse a small
//                socket left of the skill bar) shows it again, or hides it. A spot that was lost off the screen goes back home.
const BELTMOVE = { drag: null, seen: 0, tabTap: 0 };
{
  const mode = () => (typeof TOUCH !== 'undefined' && TOUCH.on ? 'touch' : 'desk');
  const size = () => ({ w: 4 * BELT.s + 3 * BELT.gap + 10, h: BELT.s + 22 });
  const clampAt = (x, y) => { const { w, h } = size(); return { x: Math.max(2, Math.min(VW - w - 2, x)), y: Math.max(11, Math.min(VH - h - 6, y)) }; };
  const homeAt = () => mode() === 'desk' ? { x: VW - 106, y: VH - 68 }
    : { x: (typeof RADAR !== 'undefined' && RADAR._touch ? RADAR.at().x + 32 + 6 : 84), y: 122 };   // (the touch home: right of the radar, as touch.js sets it)
  const saved = () => (SET.beltAt || {})[mode()];
  // a moved belt sits at its saved spot (held on the screen); touch.js keeps placing the home spot, so this runs every frame
  const place = () => { const s = saved(); if (s) Object.assign(BELT, clampAt(s.x, s.y)); };
  const goHome = () => { if (SET.beltAt) delete SET.beltAt[mode()]; Object.assign(BELT, homeAt()); setSave(); };
  const inRect = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
  const onPlate = () => { const { w, h } = size(); return inRect(BELT.x - 2, BELT.y, w + 4, h); };
  const xBox = () => { const { w } = size(), r = mode() === 'touch' ? 9 : 6; return { cx: BELT.x + w - 2, cy: BELT.y + 2, r }; };
  const onX = () => { const b = xBox(); return Math.hypot(mouse.x - b.cx, mouse.y - b.cy) <= b.r + 2; };
  // the mouse version of the bring-back button: a small socket just left of the skill bar's tray (hud.js drawSpellBar at VW/2)
  const DESK_BTN = { x: VW / 2 - 118 - 10 - 26, y: VH - 44, w: 22, h: 22 };
  BELTMOVE.setHidden = (hide, game) => {
    SET.beltHide = !!hide;
    if (!hide) { const s = saved(); if (s) { const c = clampAt(s.x, s.y), { w, h } = size(); if (Math.abs(c.x - s.x) > w / 2 || Math.abs(c.y - s.y) > h / 2) goHome(); } }   // (lost off the screen: home again)
    setSave(); BELTMOVE.drag = null;
    const g = game || window.GAME;
    if (g && g.toast) g.toast(hide ? (mode() === 'touch' ? 'Item slot hidden (MORE: ITEM SLOT)' : 'Item slot hidden: keys 5-8 still work, and the button left of the skill bar brings it back')
      : 'Item slot back: drag it anywhere, the x hides it', '#c9c1a8');
  };
  // input: number keys and P go to hud.js as before; a click on the plate (or the buttons) is held back from it, so a press can become a drag
  const bi = beltInput;
  beltInput = function (game) {
    place();
    const hold = mouse.click && (onPlate() || (mode() === 'desk' && inRect(DESK_BTN.x, DESK_BTN.y, DESK_BTN.w, DESK_BTN.h)));
    if (hold) mouse.click = false;
    try { return bi.call(this, game); } finally { if (hold) mouse.click = true; }
  };
  const di = drawItemBelt;
  drawItemBelt = function (game, now) {
    place();
    const t = performance.now(); if (t - BELTMOVE.seen > 250) BELTMOVE.drag = null; BELTMOVE.seen = t;   // (a drag cut short by a menu ends)
    if (mode() === 'desk') drawDeskBtn(game);
    if (SET.beltHide) return;
    const r = di.call(this, game, now);
    beltDrag(game);
    drawX();
    return r;
  };
  function beltDrag(game) {
    const D = BELTMOVE.drag;
    if (!D) {
      if (!mouse.click) return;
      if (onX()) { mouse.click = false; BELTMOVE.setHidden(true, game); return; }
      if (!onPlate()) return;
      mouse.click = false;   // (nothing else under the plate takes this press)
      BELTMOVE.drag = { sx: mouse.x, sy: mouse.y, ox: BELT.x, oy: BELT.y, moved: false };
      if (!mouse.down) return beltRelease(game);   // (pressed and let go inside one frame: a tap)
      return;
    }
    if (!D.moved && Math.hypot(mouse.x - D.sx, mouse.y - D.sy) > (mode() === 'touch' ? 6 : 4)) D.moved = true;
    if (D.moved) {
      const c = clampAt(D.ox + mouse.x - D.sx, D.oy + mouse.y - D.sy);
      SET.beltAt = SET.beltAt || {}; SET.beltAt[mode()] = c; Object.assign(BELT, c);
    }
    if (!mouse.down) beltRelease(game);
  }
  function beltRelease(game) {
    const D = BELTMOVE.drag; BELTMOVE.drag = null; if (!D) return;
    if (D.moved) { setSave(); return; }
    // a tap: on a socket it uses the item, on the ITEMS tab twice in a row it sends the belt home
    const items = beltItems(game.profile);
    for (let i = 0; i < 4; i++) { const S = beltSlot(i); if (D.sx >= S.x && D.sx < S.x + S.w && D.sy >= S.y && D.sy < S.y + S.h) { if (items[i]) useBeltEntry(game, items[i]); return; } }
    const { w } = size();
    if (D.sy < BELT.y + 9 && Math.abs(D.sx - (BELT.x + w / 2)) < 20) {
      const t = performance.now();
      if (t - BELTMOVE.tabTap < 450) { BELTMOVE.tabTap = 0; goHome(); game.toast('Item slot back in its usual spot', '#c9c1a8'); } else BELTMOVE.tabTap = t;
    }
  }
  function drawX() {   // the hide button: a small dark coin with a bright x
    const b = xBox(), hov = onX() && mode() === 'desk';
    ctx.fillStyle = hov ? '#5a2a2a' : 'rgba(20,12,16,0.92)'; ctx.beginPath(); ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hov ? '#ffd23f' : 'rgba(224,166,58,0.9)'; ctx.lineWidth = 0.8; ctx.stroke();
    const k = b.r * 0.42; ctx.strokeStyle = '#ffe9c8'; ctx.lineWidth = mode() === 'touch' ? 1.6 : 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.cx - k, b.cy - k); ctx.lineTo(b.cx + k, b.cy + k); ctx.moveTo(b.cx + k, b.cy - k); ctx.lineTo(b.cx - k, b.cy + k); ctx.stroke(); ctx.lineCap = 'butt';
    if (hov) tipAbove('Hide the item slot', b.cx, b.cy - b.r - 2);
  }
  function tipAbove(s, cx, y) {
    const tw = textW(s, 7) + 10, tx = Math.max(2, Math.min(VW - tw - 2, cx - tw / 2));
    ctx.fillStyle = 'rgba(10,7,18,0.92)'; rrect(ctx, tx, y - 12, tw, 12, 4); ctx.fill();
    text(s, tx + tw / 2, y - 6, '#ffe9c8', 7);
  }
  function drawDeskBtn(game) {   // a socket with a little chest: bright while the belt is hidden, quiet while it shows
    const B = DESK_BTN, hid = !!SET.beltHide, hov = inRect(B.x, B.y, B.w, B.h), cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    ctx.fillStyle = hid ? 'rgba(46,30,19,0.94)' : 'rgba(20,14,22,0.7)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = hov ? '#ffd23f' : hid ? 'rgba(224,166,58,0.95)' : 'rgba(224,166,58,0.45)'; ctx.lineWidth = hov ? 1.2 : 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 5); ctx.stroke();
    ctx.save(); ctx.globalAlpha = hid || hov ? 1 : 0.75;   // a treasure chest from the game's item art (2026-11-27, the user picked it; it was a drawn flask)
    iconCentered('items', typeof HUD_ICON !== 'undefined' ? HUD_ICON.items : ITEM2_BASE + 1053, cx, cy, B.w - 3);
    ctx.restore();
    if (hov) tipAbove(hid ? 'Show the item slot' : 'Hide the item slot', cx, B.y - 2);
    if (mouse.click && hov) { mouse.click = false; BELTMOVE.setHidden(!hid, game); }
  }
  // the phone's ITEMS button, left of Q/E/R (touch.js builds the other buttons; this one joins them in #tc)
  // (2026-12-24, the user: "remove items from button pad": no ITEMS button any more. The bag's GOODS page has the same things, and
  // MORE > ITEM SLOT shows or hides the slot itself: touch.js)
  if (BELTMOVE.pad) (function touchBtn() {
    const tc = document.getElementById('tc');
    if (!tc || typeof TOUCH === 'undefined' || !TOUCH.on) { setTimeout(touchBtn, 500); return; }
    const b = document.createElement('div'); b.className = 'b'; b.dataset.id = 'items'; b.innerHTML = 'ITEMS';
    Object.assign(b.style, { right: 'max(236px, env(safe-area-inset-right))', bottom: 'calc(108px + var(--sb, 0px))', width: '42px', height: '42px', fontSize: '10px' });
    // (bottom: above the phone's bottom safe inset, as touch.js places its buttons: improvement list E13)
    tc.appendChild(b);
    // (2026-11-27, the user: "items and potions do the same thing", then chose "Open the item bag": it showed or hid the item
    // belt, which next to POTION read as a second potion button. It now opens the bag on its GOODS page; the belt keeps its ×.)
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation();
      const G = window.GAME; if (!G || G.menu || G.scene !== 'world' || typeof inventoryMenu !== 'function') return;
      if (SET.beltHide) BELTMOVE.setHidden(false, G);   // (it was the phone's only way to bring a hidden belt back: a tap still does that)
      G.openMenu(Object.assign(inventoryMenu(G), { tab: 'bag', slotFilter: 'goods', cur: 0, scroll: 0 })); });
    const q = tc.querySelector('.b[data-id="s0"]');
    // (E16, 2026-11-27: updated once per drawn game frame, with touch.js's buttons (TOUCH.after), and written only on a change;
    // it was its own requestAnimationFrame loop rewriting three styles every screen refresh)
    let was = null;
    const tick = () => {
      const hid = !q || q.classList.contains('hide'), bh = !!SET.beltHide, key = (hid ? 1 : 0) + (bh ? 2 : 0);
      if (key === was) return; was = key;
      // (shows with the Q/E/R buttons)
      b.classList.toggle('hide', hid);
      b.style.opacity = '1'; b.style.borderColor = '';   // (it opens the bag now, so it no longer shows the belt's state)
    };
    tick();
    if (Array.isArray(TOUCH.after)) TOUCH.after.push(tick);
    else (function loop() { tick(); requestAnimationFrame(loop); })();
  })();
}

;
// ==== js/sessionrecap.js ====
'use strict';
// THIS SESSION: when you Save & Exit (or return to the title any other way), the title shows what you did since you started
// playing on this page: time played, levels gained, monsters defeated, new cards and gold earned. Only things that changed are
// listed, and nothing shows if you barely played. Esc or any key leaves it to the title as usual (it is drawn under the buttons).
const RECAP = { y: 302, minMs: 60000 };   // (just under the hero's stats line; the hero's links sit on the left, savearchive.js)
const tipsOn = () => typeof SET === 'undefined' || SET.tips !== false;   // (Esc > SETTINGS > TIPS: the tip-like extras here follow it)
// the title's rotating tips (one every 8 s while there is no session recap): things players often miss
const TITLE_TIPS = [
  'Esc ▸ JOURNAL ▸ UNLOCKS shows what opens as you level up',
  'Unspent stat points? Tab ▸ STATS ▸ Auto spend (V)',
  'Dash (Shift) just as a blow lands for a PERFECT DODGE and a counter hit',
  'Hold L to block; block as a blow lands to PARRY it back',
  'Shielded foes: hit them from the side or behind',
  'A red lane on the ground means a charge is coming: step aside or dash through',
  'The waystone by your door takes you to any safe point you have touched',
  'Time away builds rested EXP: double EXP from monsters until it runs out',
  'Every x10 summon holds at least one card of rank B or better',
  'Press B for MEAL TIME: meals refill hunger and give strong buffs',
  'Gear in your home storage is safe even if you fall',
  'Training in the hub has drills for shields, charges and parries (Y)',
  'Esc ▸ JOURNAL ▸ GUIDE opens the full player guide',
  'F2 keeps a photo of the world; Esc ▸ JOURNAL ▸ ALBUM shows them all',
  'End the night in your bed at home: rested EXP builds 50% faster while you are away',
];
function recapSnap(pr) { return { at: pr.playMs || 0, lv: pr.lv || 1, kills: (pr.stats && pr.stats.kills) || 0, cards: (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length, gold: pr.gold || 0, guardians: Object.keys(pr.cleared || {}).length, photos: (pr.stats && pr.stats.photos) || 0, name: (pr.look && pr.look.name) || 'Your hero' }; }
// the snapshot is taken the first time a hero is in the world on this page (and again for another hero)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, pr = G && G.profile;
    if (pr && (!G.recap0 || G.recap0.pr !== pr)) G.recap0 = { pr, s: recapSnap(pr) };
    return uw(dt);
  };
}
// the recap of a session, from its starting snapshot R0 to now (null if it was too short or nothing happened); diary.js uses it too
function recapBuild(R0) {
  const pr = R0.pr, a0 = R0.s, b = recapSnap(pr), ms = b.at - a0.at, parts = [];
  if (b.guardians > a0.guardians) parts.push(b.guardians - a0.guardians === 1 ? 'a Guardian beaten!' : `${b.guardians - a0.guardians} Guardians beaten!`);
  if (b.lv > a0.lv) parts.push(`+${b.lv - a0.lv} level${b.lv - a0.lv === 1 ? '' : 's'} (Lv ${b.lv})`);
  if (b.kills > a0.kills) parts.push(`${b.kills - a0.kills} monsters`);
  if (b.cards > a0.cards) parts.push(`${b.cards - a0.cards} new card${b.cards - a0.cards === 1 ? '' : 's'}`);
  if (b.gold > a0.gold) parts.push(`+${b.gold - a0.gold} G`);
  if (b.photos > (a0.photos || 0)) parts.push(`${b.photos - (a0.photos || 0)} photo${b.photos - (a0.photos || 0) === 1 ? '' : 's'}`);   // (photo.js)
  const C = typeof storyChapter === 'function' && storyChapter(pr), st = C && storyStep(pr), next = C ? (st ? stepText(st, C) : `Talk to the ${C.giver.name}`) : '';   // (what to do when you come back)
  return ms >= RECAP.minMs && parts.length ? { name: b.name, time: fmtPlay(ms), parts, next } : null;
}
{
  const bt = game.backToTitle.bind(game);
  game.backToTitle = function (...a) {
    const R0 = this.recap0, pr = R0 && R0.pr;
    if (pr) { this.lastRecap = recapBuild(R0); this.recap0 = null; }
    return bt(...a);
  };
}
{
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    const R = game.lastRecap; if (m.prev) return;
    if (!R) { if (game.saved && tipsOn()) { const t = TITLE_TIPS[Math.floor(now / 8000) % TITLE_TIPS.length]; text(`Tip: ${t}`, VW / 2, RECAP.y + 6, `rgba(216,208,228,${0.82 + 0.1 * Math.sin(now / 900)})`, 7); } return; }   // (no session to sum up: a tip instead)
    text(`This session · ${R.name} · ${R.time}`, VW / 2, RECAP.y, '#e8be64', 7);
    text(R.parts.join('  ·  '), VW / 2, RECAP.y + 10, '#e8e2cf', 7);
    if (R.next) text(`Next time: ${R.next}`, VW / 2, RECAP.y + 20, '#b8d8f8', 7);
  };
}
// WELCOME BACK: continue after 3 hours or more away and a card says how long it has been, what waits for you (summon coins,
// ripe crops) and your next story goal (drawn by unlocks.js drawGoalCard, so unlock cards wait for it). pr.lastPlayed is only
// written by saves made in the world after this page has read it, so a save on the hub can't hide how long you were gone.
const WELCOME = { away: 3 * 3600000, restPerHour: 0.1, restCap: 1 };   // (rested EXP: 10% of a level per hour away, one level at most)
{
  const sv = game.save.bind(game);
  game.save = function (...a) { if (this.profile && this.welcomeRead === this.profile && this.scene === 'world') this.profile.lastPlayed = Date.now(); return sv(...a); };
}
function welcomeTick(game) {
  const pr = game.profile, w = game.world; if (!pr || game.welcomeRead === pr || !w || game.menu) return;
  game.welcomeRead = pr;
  const away = pr.lastPlayed ? Date.now() - pr.lastPlayed : 0; pr.lastPlayed = Date.now();   // (marked at once: the same time away can't be counted twice, a co-op guest's saves included)
  if (away < WELCOME.away || (pr.lv || 1) < 2) return;
  const h = Math.floor(away / 3600000), d = Math.floor(h / 24), when = d ? `${d} day${d === 1 ? '' : 's'}` : `${h} hours`;
  const ripe = (pr.farm || []).filter(P => P && P.crop && typeof plotProgress === 'function' && plotProgress(P, pr) >= 1).length;
  const waits = [pr.coins ? `${pr.coins} summon coins` : '', ripe ? `${ripe} crop${ripe === 1 ? '' : 's'} ripe at home` : ''].filter(Boolean).join(' · ');
  const C = typeof storyChapter === 'function' && storyChapter(pr), st = C && storyStep(pr);
  const next = C ? (st ? stepText(st, C) : `Talk to the ${C.giver.name}`) : '';
  // RESTED EXP: time away builds a pool; while it lasts, monster kills give double EXP (the extra comes out of the pool)
  const need = typeof expNeed === 'function' ? expNeed(pr.lv || 1) : 100;
  pr.restedExp = Math.round(Math.min(need * WELCOME.restCap, (pr.restedExp || 0) + need * WELCOME.restPerHour * away / 3600000));
  // (I9, 2026-11-27: welcome marks this as the one welcome-back; mail.js adds a line when the town's gift letter comes too)
  game.goalCard = { welcome: true, at: performance.now(), head: `WELCOME BACK, ${((pr.look && pr.look.name) || 'HERO').toUpperCase()}`, title: `Away ${when}${typeof lastVisitMs === 'function' && lastVisitMs(pr) ? ` · last visit ${fmtShort(lastVisitMs(pr))} of play` : ''}${waits ? ' · ' + waits : ''}`,
    lines: [next ? `Next: ${next}` : 'The road west waits', `Rested: double EXP from monsters for the next ${pr.restedExp} EXP`] };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { if (window.GAME) welcomeTick(GAME); return uw(dt); };
}
// a monster kill (world.js onMonsterKill) draws on the rested pool: its EXP is doubled while the pool lasts
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => { game.killExp = { w, m }; try { return ok(game, w, m); } finally { game.killExp = null; } };
  const ge = game.gainExp.bind(game);
  game.gainExp = function (n, ...a) {
    const pr = this.profile, K = this.killExp;
    if (K && pr && pr.restedExp > 0 && n > 0) { const b = Math.min(Math.round(n), pr.restedExp); pr.restedExp -= b; n += b; if (K.m && typeof floatText === 'function') floatText(K.w, K.m.x, K.m.y - 40, `RESTED +${b}`, '#9fd8ff', 6); if (!pr.restedExp) this.toast('Rested EXP used up', '#9fd8ff'); }
    return ge(n, ...a);
  };
}
// a co-op guest: the welcome check runs in their own frame, and their kills (net.js netKill -> netGainExp) draw on their own pool
{
  const gf = netGuestFrame;
  netGuestFrame = (game, dt) => { welcomeTick(game); return gf(game, dt); };
  const nk = netKill;
  netKill = (game, w, K) => { game.killExpNet = true; try { return nk(game, w, K); } finally { game.killExpNet = false; } };
  const ng = netGainExp;
  netGainExp = (game, n) => {
    const pr = game.profile;
    if (game.killExpNet && pr && pr.restedExp > 0 && n > 0) { const b = Math.min(Math.round(n), pr.restedExp); pr.restedExp -= b; n += b; if (!pr.restedExp) game.toast('Rested EXP used up', '#9fd8ff'); }
    return ng(game, n);
  };
}
// GUARDIAN AHEAD: walking up to a Guardian you haven't beaten with stat points unspent (the fight leans hard on them), a toast
// says how many and where to spend them, once per Guardian per session
const GNUDGE = { r: 320 };
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, pr = G && G.profile, w = G && G.world;
    if (pr && w && w.guardians && !G.menu && (G.gnudgeT = (G.gnudgeT || 0) - dt) <= 0) {
      G.gnudgeT = 1000; const p = w.player, pts = typeof statPoints === 'function' ? statPoints(pr) : 0;
      if (p && pts >= 5 && tipsOn()) for (const Gd of w.guardians) {
        const m = Gd && Gd.m; if (!m || m.dead || (pr.cleared && pr.cleared[Gd.zi]) || (G.gnudged || {})[Gd.zi] || Math.hypot(m.x - p.x, m.y - p.y) > GNUDGE.r) continue;
        (G.gnudged = G.gnudged || {})[Gd.zi] = true;
        G.toast(`${m.label || 'The Guardian'} ahead, and you have ${pts} stat points unspent: Tab ▸ STATS ▸ Auto spend (V), or click +STAT`, '#ffd27a');
      }
    }
    return uw(dt);
  };
}
// TRY AGAIN: beaten by a boss (a Guardian, a mini boss, a black hole's lord...), you wake at home to a card naming it and two
// tips picked from your own state: unspent stat points, no potions, the guard moves you have, gear from the smith
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, w = G && G.world, p = w && w.player;
    if (p && p.dead && !G.downSeen) {
      G.downSeen = true;
      const b = w.actors.filter(a => a.boss && !a.dead && !a.ally && Math.hypot(a.x - p.x, a.y - p.y) < 300).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
      G.lastDeathBy = b ? (b.label || (SPECIES[b.sp] || {}).name || 'A boss') : null;
    } else if (p && !p.dead) G.downSeen = false;
    return uw(dt);
  };
}
function tryAgainTips(pr) {
  const tips = [], pts = typeof statPoints === 'function' ? statPoints(pr) : 0;
  const pots = Object.entries(pr.goods || {}).reduce((s, [idx, n]) => s + (Z2_ITEM[idx] && GOODS_USE[Z2_ITEM[idx].sub] && GOODS_USE[Z2_ITEM[idx].sub].hp ? n : 0), 0);
  if (pts >= 5) tips.push(`Spend your ${pts} stat points: Tab ▸ STATS ▸ Auto spend (V)`);
  if (!pots) tips.push('Bring potions: shops sell them, keys 5-8 drink one');
  if (typeof unlocked !== 'function' || unlocked(pr, 'block')) tips.push('Hold L to block; block as a blow lands to PARRY, or dash through it');
  else tips.push('Dash (Shift) through its big blows, and step out of red rings');
  tips.push('Better gear: the smith in town, or a black hole\'s hoard');
  return tips.slice(0, 2);
}
{
  const sh = sendHome;
  sendHome = (w, p) => {
    const r = sh(w, p), G = window.GAME;
    if (G && G.lastDeathBy && G.profile) { if (tipsOn()) G.goalCard = { at: performance.now(), head: 'TRY AGAIN', title: `${G.lastDeathBy} beat you this time`, lines: tryAgainTips(G.profile) }; G.lastDeathBy = null; }   // (cleared either way)
    return r;
  };
}
// GUIDE in the pause menu: the player guide (guide/index.html, every system with pictures) opens in a new browser tab
PAUSE_OPTS.splice(PAUSE_OPTS.findIndex(o => o.id === 'hub'), 0, { id: 'guide', title: 'GUIDE', sub: 'Every system explained, in a new tab', col: '#b8e0a0' });
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.findIndex(o => o.id === 'guide'), B = PAUSE_BTN(i), k = navInput();
    if (!m.view && m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h))) { try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); return; }
    return up(game, m, dt);
  };
}
// TOAST PACING: many systems toast at once (stepping into the Wilds can bring a level-up, a Bond Card, the Monster of the Day,
// Monster Book news and a chest within one second), and the stack keeps only five, so some vanished unread. At most two fresh
// toasts show at a time; the rest wait their turn. A toast already showing or waiting isn't repeated.
// CALMER NEWS (2026-11-06): a new hero measured 71 toasts, cards and banners in four minutes, 17 in the first minute, mostly world
// news nobody asked for ("An ALPHA prowls the Heights!" four times word for word, "A treasure chest appeared" six times). So:
//   feedback (a menu is open, or you pressed a key or clicked just now) shows at once, ahead of any news that is waiting;
//   news trickles in, one every 3 s and only when no other fresh toast is up;
//   the same news, word for word, is not repeated within 3 minutes.
const TOAST_PACE = { max: 1, fresh: 1200, gap: 1300, keep: 12, underCard: 2, newsGap: 3000, input: 400, repeat: 180000 };
const TOAST_NEWS_SEEN = new Map();   // news text -> when it last showed
let toastInputAt = -1e9;
addEventListener('keydown', e => { if (!e.repeat) toastInputAt = performance.now(); }, true);   // (capture: before the game's own handlers toast)
addEventListener('pointerdown', () => { toastInputAt = performance.now(); }, true);
// while a story card is up (goal, welcome, TRY AGAIN, wind-down, unlock: unlocks.js), at most two toasts show at once: a third
// stacked down over the card's heading and made both hard to read. The rest wait their turn.
const toastRoom = G => !(G.goalCard || G.unlockCard) || G.toasts.length < TOAST_PACE.underCard;
{
  const t0 = game.toast;
  game.toast = function (str, col) {
    const W = this.toastWait = this.toastWait || [], now = performance.now();
    if (this.toasts.some(t => t.str === str && t.t < 3000) || W.some(e => e[0] === str)) return;
    const ev = window.event, inHandler = ev && /^(key|pointer|mouse|click|touch)/.test(ev.type);   // (raised inside a key or click handler: feedback)
    const news = !this.menu && !inHandler && now - toastInputAt > TOAST_PACE.input;
    if (news) {
      const seen = TOAST_NEWS_SEEN.get(str); if (seen != null && now - seen < TOAST_PACE.repeat) return;   // (heard it already)
      W.push([str, col, true]); if (W.length > TOAST_PACE.keep) W.splice(W.findIndex(e => e[2]), 1); return;
    }
    const fresh = this.toasts.filter(t => t.t < TOAST_PACE.fresh).length;
    if (fresh >= TOAST_PACE.max || now < (this.toastNext || 0) || !toastRoom(this)) { W.splice(W.findIndex(e => e[2]) < 0 ? W.length : W.findIndex(e => e[2]), 0, [str, col, false]); if (W.length > TOAST_PACE.keep) W.pop(); return; }   // (feedback waits ahead of news)
    this.toastNext = now + TOAST_PACE.gap / 2; return t0.call(this, str, col);
  };
  game.toastRaw = t0;
  const dt0 = drawToasts;
  drawToasts = dt => {
    const G = game, W = G.toastWait, now = performance.now();
    if (W && W.length && now >= (G.toastNext || 0) && toastRoom(G)) {
      const fresh = G.toasts.filter(t => t.t < TOAST_PACE.fresh).length, [s, c, news] = W[0];
      if (news ? fresh === 0 && now >= (G.newsNext || 0) : fresh < TOAST_PACE.max) {
        W.shift(); G.toastNext = now + TOAST_PACE.gap;
        if (news) {
          G.newsNext = now + TOAST_PACE.newsGap; TOAST_NEWS_SEEN.set(s, now);
          if (TOAST_NEWS_SEEN.size > 60) for (const [k, at] of TOAST_NEWS_SEEN) if (now - at > TOAST_PACE.repeat) TOAST_NEWS_SEEN.delete(k);   // (older than the repeat window: forgotten)
        }
        t0.call(G, s, c);
      }
    }
    return dt0(dt);
  };
}
// WIND-DOWN: a calm game for before bed. After an hour of play on this page, the next quiet moment (in the open world, no menu, no
// monster close by, no other card up) brings one soft card: what this session did, and that resting builds rested EXP for next
// time. Late at night by your own clock (11 pm to 4 am) it comes after 20 minutes instead, as IT'S GETTING LATE.
// Once per session, never in a fight, and it follows Esc > SETTINGS > TIPS like the other gentle extras. Nothing stops.
const WINDDOWN = { after: 3600000, lateAfter: 1200000, lateFrom: 23, lateTo: 4, calm: 170 };
const windLate = (d = new Date()) => d.getHours() >= WINDDOWN.lateFrom || d.getHours() < WINDDOWN.lateTo;
function windDownTick(game) {
  const R0 = game.recap0, pr = game.profile, w = game.world;
  if (!R0 || R0.pr !== pr || game.windDown === pr || !w || game.menu || game.goalCard || game.levelFx || !tipsOn()) return;
  if (game.net && game.net.role === 'guest') return;   // (a friend's world: their card, not yours)
  const s = recapSnap(pr), ms = s.at - R0.s.at, late = windLate(); if (ms < (late ? WINDDOWN.lateAfter : WINDDOWN.after)) return;
  const p = w.player; if (!p || p.dead || w.boss) return;
  if (w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && Math.hypot(a.x - p.x, a.y - p.y) < WINDDOWN.calm)) return;
  game.windDown = pr;
  const did = [];
  if (s.lv > R0.s.lv) did.push(`+${s.lv - R0.s.lv} level${s.lv - R0.s.lv === 1 ? '' : 's'}`);
  if (s.kills > R0.s.kills) did.push(`${s.kills - R0.s.kills} monsters`);
  if (s.cards > R0.s.cards) did.push(`${s.cards - R0.s.cards} new card${s.cards - R0.s.cards === 1 ? '' : 's'}`);
  if (s.guardians > R0.s.guardians) did.push('a Guardian beaten');
  if (s.photos > (R0.s.photos || 0)) did.push(`${s.photos - (R0.s.photos || 0)} photo${s.photos - (R0.s.photos || 0) === 1 ? '' : 's'}`);
  const h = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60;
  const today = typeof playTodayMs === 'function' ? playTodayMs(pr) : 0, more = today - ms > 300000 ? ` (${fmtShort(today)} today)` : '';   // (earlier visits today count too)
  const played = h ? `${h} hour${h === 1 ? '' : 's'}${mm >= 5 ? ` ${mm} min` : ''}` : `${mm} min`;
  game.goalCard = { at: performance.now(), head: late ? "IT'S GETTING LATE" : 'A COZY PLACE TO REST', title: `${played} of play${more}${did.length ? ' · ' + did.join(' · ') : ''}`,
    lines: ['Sleep in your bed at home, or Save & Exit (Esc): your hero waits', 'Time away builds rested EXP: double EXP when you return'] };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { if (window.GAME && (GAME.wdT = (GAME.wdT || 0) + dt) >= 1000) { GAME.wdT = 0; try { windDownTick(GAME); } catch (e) {} } return uw(dt); };   // (once a second: it counts the whole session)
}

;
// ==== js/mirror.js ====
'use strict';
// MIRROR (the pause menu): the Stylist without walking to her shop. Esc ▸ MIRROR opens the same Stylist screen (your look, the
// weapon look, the wardrobe and the Partner colours) anywhere in the world, as long as no monster is close (MIRROR.calm px) and
// you are not a guest in someone else's online game. Leaving it puts you straight back where you were.
const MIRROR = { calm: 220, col: '#f0c8ff' };
PAUSE_OPTS.splice(Math.max(0, PAUSE_OPTS.findIndex(o => o.id === 'inv') + 1), 0, { id: 'mirror', title: 'MIRROR', sub: 'Change your look here (with no monster near)', col: MIRROR.col });
function mirrorBlocked(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || !p || p.dead) return 'The mirror is for when you are out and about';
  if (game.net && game.net.role === 'guest') return 'Visit the Stylist in your own world to change your look';
  if (w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.hypot(a.x - p.x, a.y - p.y) < MIRROR.calm)) return 'Not with a monster this close · step away first';
  return null;
}
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.findIndex(o => o.id === 'mirror'), B = PAUSE_BTN(i), k = navInput();
    if (!m.view && m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h))) {
      const why = mirrorBlocked(game); if (why) { game.toast(why, '#ffb0a0'); return; }
      consume('Enter'); game.menu = customMenu(game.profile.cls, game.profile); return;
    }
    return up(game, m, dt);
  };
}

;
// ==== js/lookchat.js ====
'use strict';
// A NEW LOOK GETS NOTICED: after you save a changed look at the Stylist (or the MIRROR), the next LOOK_CHAT.n town folk you chat
// with in the following LOOK_CHAT.ms each open with a short, kind word about it instead of their usual line, once each
// (townlife.js townLifeTalk). Errands, shops and quests are untouched. pr.lookNew = { t: when, told: [names] }. Your partner, if
// out, shows a heart. A Wardrobe look worn here also brings back the partner colours saved with it (m.ppaint, ui.js).
const LOOK_CHAT = { n: 4, ms: 30 * 60 * 1000, lines: [
  n => `Ooh, a new look? It suits you, ${n}.`,
  n => `${n}! I almost walked right past you. I like it.`,
  () => 'Did you see the Stylist? You look lovely.',
  n => `Look at you, ${n}. Very dashing.`,
  () => 'New colours? They make you look rested.',
  () => 'That look is so you. Is that strange to say?',
] };
function lookCompliment(game, a) {
  const pr = game.profile, L = pr && pr.lookNew; if (!L || Date.now() - L.t > LOOK_CHAT.ms) return null;
  L.told = L.told || []; if (L.told.length >= LOOK_CHAT.n || L.told.includes(a.label)) return null;
  L.told.push(a.label); game.save();
  const name = (pr.look && pr.look.name) || 'hero', i = (L.told.length - 1 + Math.floor(L.t / 1000)) % LOOK_CHAT.lines.length;
  return LOOK_CHAT.lines[i](name);
}
{
  const cd = customDone;
  customDone = (game, m) => {
    const changed = m.edit && customLookKey(lookOf(m)) !== m.startKey;
    const pr = game.profile, P = m.edit && pr && typeof partnerOf === 'function' && partnerOf(pr);
    const paint = m.ppaint && P && !P.dead && JSON.stringify(m.ppaint) !== JSON.stringify(P.paint || {}) ? m.ppaint : null;   // a wardrobe look worn with its partner colours
    if (paint) P.paint = paint;
    const r = cd(game, m);
    if (paint && typeof partnerRefit === 'function') partnerRefit(game);
    if ((changed || paint) && pr) {
      pr.lookNew = { t: Date.now(), told: [] }; game.save();
      const w = game.world, a = w && w.actors.find(q => q.heroPartner && !q.dead);   // your partner sees it first: a heart, as when you pat them (pats.js)
      if (a) w.timers.push({ t: 350, fn: () => { if (!a.dead) floatText(w, a.x, a.y - (a.h || 26) * (a.scale || 1) - 4, '♥', '#ff9ab8', 11); } });
    }
    return r;
  };
}
// COLOUR OF THE DAY (the Stylist / MIRROR): each real day the Stylist names one of the swatch colours (not Original). Save a look
// that wears it anywhere (hair, outfit or one of the body's colours) and a small gift of gold comes, once a day (pr.dayColour).
const DAY_COLOUR = { col: '#ffe9a8', gold: 120 };
const dayColourId = () => { const L = STYLE_IDS.filter(k => k !== 'orig'); return L[(dayNo() * 7 + 3) % L.length]; };
function lookWears(look, id) { return !!look && (look.hair === id || look.outfit === id || Object.values((look.char && look.char.paint) || {}).includes(id)); }
{
  const cd = customDone;
  customDone = (game, m) => {
    const pr = game.profile, id = dayColourId(), look = m.edit && lookOf(m), due = pr && m.edit && pr.dayColour !== dayNo() && lookWears(look, id);
    const r = cd(game, m);
    if (due) {
      const rank = ZONES[storyZone(pr)].ranks[0], gold = DAY_COLOUR.gold * (1 + rank);
      pr.dayColour = dayNo(); pr.gold = (pr.gold || 0) + gold; game.save();
      game.toast(`The Stylist loves the ${STYLE_COLORS[id].name}! A little gift: +${gold} G`, DAY_COLOUR.col);
    }
    return r;
  };
  const dc = drawCustom;
  drawCustom = (game, m, now) => {
    const r = dc(game, m, now), pr = game.profile;
    if (m.edit && pr) {
      const id = dayColourId(), S = STYLE_COLORS[id], done = pr.dayColour === dayNo(), label = `Colour of the day: ${S.name}${done ? ' · gift received' : ' · wear it for a gift'}`;
      const w = textW(label, 7), x = 160 - (w + 12) / 2;
      ctx.fillStyle = S.swatch; rrect(ctx, x, 43, 8, 8, 2); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, 43.4, 7.2, 7.2, 2); ctx.stroke();
      text(label, x + 12, 47.5, done ? '#c9c1a8' : DAY_COLOUR.col, 7, 'left');
    }
    return r;
  };
}

;
// ==== js/cues.js ====
'use strict';
// SOFT CUES for the hunting alerts (foeelite.js, book.js): a gentle chime under each, so you notice without looking. The game is
// a cozy RPG, so they are comforting MUSIC-BOX notes, never beeps or alarms: each a pure tone with a faint octave shimmer, a slow
// rounded start, a long soft fade and a warm low-pass, in short pentatonic phrases (the lullaby scale) kept to the middle range.
// Even "an elite is near" is a friendly nudge. They go through the game's own master volume (sfx.js SFX.audio), so VOLUME in
// Settings and the 0 mute apply; at most one phrase every 0.4 s.
// Notes: G4 392 · A4 440 · C5 523 · D5 587 · E5 659 · G5 784 · A5 880 (nothing higher)
const CUES = {
  gap: 400, last: 0, vol: 0.055, ring: 0.95, step: 0.17, warm: 2200,
  list: [   // [the toast's text, the phrase (Hz)]
    [/^Elite nearby/, [392, 523]],                        // a soft "oh, look": two notes up
    [/^★ Your target is near/, [440, 523, 659]],          // a little rising hum
    [/^★ Target down/, [659, 523, 440]],                  // settling back down, resolved
    [/^Monster Book: .* added/, [523, 659]],              // a page turns
    [/^Monster Book: \d+ pages!/, [392, 523, 659, 784]],
    [/^MASTERY/, [523, 659, 784]],
    [/MONSTER BOOK: .* complete!/, [392, 523, 659, 784, 880]],   // the longest, a gentle arpeggio
    [/^New for your Monster Book/, [659]],                // one quiet chime
    [/^(ELITE WEEKEND|☆ Monster of the Day)/, [440, 523, 659]],
  ],
};
// one music-box note: the tone and a faint octave above it, through a warm filter, rising softly and fading long
function cueNote(A, f, t, peak) {
  const lp = A.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(CUES.warm, t); lp.Q.setValueAtTime(0.4, t);
  const g = A.ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.03);                      // a rounded start, no click
  g.gain.exponentialRampToValueAtTime(0.0001, t + CUES.ring);          // a long, gentle fade
  lp.connect(g); g.connect(A.master);
  for (const [mul, amp] of [[1, 1], [2, 0.18]]) {                      // the note, and a soft shimmer an octave up
    const o = A.ac.createOscillator(), og = A.ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * mul, t); og.gain.setValueAtTime(amp, t);
    o.connect(og); og.connect(lp); o.start(t); o.stop(t + CUES.ring + 0.05);
  }
}
function cuePlay(notes) {
  if (typeof SET !== 'undefined' && SET.chimes === false) return;   // (Settings: CHIMES off)
  const A = SFX.audio(); if (!A) return;
  const now = performance.now(); if (now - CUES.last < CUES.gap) return; CUES.last = now;
  notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * CUES.step, CUES.vol * (i === notes.length - 1 ? 1 : 0.85)));   // (the last note a touch fuller)
}
// they play when a toast actually appears on screen (sessionrecap.js paces toasts one by one, and drops repeats), so the chime
// always goes with what you see: each frame, any toast not seen before is checked once
const CUE_SEEN = new WeakSet();
{
  const dt0 = drawToasts;
  drawToasts = dt => {
    const G = window.GAME;
    if (G && G.toasts) for (const t of G.toasts) if (t && !CUE_SEEN.has(t)) {
      CUE_SEEN.add(t);
      if (t.t > 200) continue;   // (already up when the game loaded, or old: stay quiet)
      try { for (const [re, notes] of CUES.list) if (re.test(String(t.str))) { cuePlay(notes); break; } } catch (e) {}
    }
    return dt0(dt);
  };
}
// HUNT ALERTS: Quiet (Settings) leaves out the "heads-up" messages; rewards and completions still show
const CUE_QUIET = [/^Elite nearby/, /^New for your Monster Book/, /^★ Your target is near/];
{
  const G = window.GAME;
  if (G && G.toast) { const t = G.toast; G.toast = function (str, col) { if (typeof SET !== 'undefined' && SET.alerts === false && CUE_QUIET.some(re => re.test(String(str)))) return; return t.call(this, str, col); }; }
}

;
// ==== js/savemark.js ====
'use strict';
// SAVE MARK: the disk copy (main.js diskSave) is what brought heroes back after app restarts, so you should know it is working.
// A quiet "✓ saved" shows in the corner for a moment the first time the disk copy lands each session, and then at most once every
// 5 minutes. If it fails twice in a row (the game server stopped), a small amber note stays in the corner until it works again,
// then "✓ disk copy back" shows once. Only for your own game: a co-op guest and the test tools never write the disk copy.
const SAVEMARK = { every: 300000, show: 1600, failAfter: 2, shownAt: 0, seenOk: 0, wasFailing: false, backAt: 0 };
function saveMarkPill(x, y, w) { ctx.fillStyle = 'rgba(22,15,9,0.78)'; rrect(ctx, x - 5, y - 7, w + 10, 14, 4); ctx.fill(); }
function saveMarkDraw(now) {
  if (!GAME.profile || typeof DISK === 'undefined') return;
  const t = Date.now(), x = 8, y = VH - 8;   // (bottom left: the key hints and the Menu button use the bottom right)
  const failing = (DISK.fails || 0) >= SAVEMARK.failAfter;
  if (failing) {
    SAVEMARK.wasFailing = true;
    ctx.save(); ctx.globalAlpha = 0.85 + 0.15 * Math.sin(now / 500); saveMarkPill(x, y, 196);   // (a dark backing: pale text on grass was hard to read)
    text('⚠ disk copy not saving · game server off?', x, y, '#ffc46b', 7.5, 'left');
    ctx.restore(); return;
  }
  if (DISK.okAt && DISK.okAt !== SAVEMARK.seenOk) {
    SAVEMARK.seenOk = DISK.okAt;
    if (SAVEMARK.wasFailing) { SAVEMARK.wasFailing = false; SAVEMARK.backAt = t; SAVEMARK.shownAt = t; }
    else if (t - SAVEMARK.shownAt > SAVEMARK.every || !SAVEMARK.shownAt) SAVEMARK.shownAt = t;
  }
  const age = t - SAVEMARK.shownAt;
  if (!SAVEMARK.shownAt || age > SAVEMARK.show) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, age / 200, (SAVEMARK.show - age) / 500) * 0.95; saveMarkPill(x, y, SAVEMARK.backAt === SAVEMARK.shownAt ? 84 : 46);
  text(SAVEMARK.backAt === SAVEMARK.shownAt ? '✓ disk copy back' : '✓ saved', x, y, '#9fe8b4', 7.5, 'left');
  ctx.restore();
}
{
  const dt = drawToasts;
  drawToasts = (...a) => { const r = dt(...a); try { saveMarkDraw(performance.now()); } catch (e) {} return r; };
}

;
// ==== js/pats.js ====
'use strict';
// PATS: click or tap your partner (or your dog, wolf or drake) to give them a pat. A heart floats up with a soft music-box
// chime (cues.js), and they turn to look at you. The first pat each real day also warms your partner's bond a little: 5% of a
// level of their EXP (heropartner.js partnerExp). A cozy thing, nothing more; a pat uses up that click, so it does nothing else.
const PATS = { reach: 18, gap: 600, last: 0, bond: 0.05, hearts: ['#ff9ab8', '#ffc2d6', '#ff7aa8'] };
function patAt(game) {
  const w = game.world, p = w && w.player; if (!p || !mouse.click || !w.cam || game.menu) return false;
  const Z = w.zoom || ZOOM, wx = w.cam.x + mouse.x / Z, wy = w.cam.y + mouse.y / Z;
  const a = w.actors.find(q => q.ally && !q.dead && (q.owner === p || q.heroPartner) && !q.riding && Math.abs(q.x - wx) < PATS.reach && wy < q.y + 4 && wy > q.y - (q.h || 26) * (q.scale || 1) - 6);
  if (!a) return false;
  mouse.click = false;   // (the click was a pat)
  const now = performance.now(); if (now - PATS.last < PATS.gap) return true; PATS.last = now;
  floatText(w, a.x, a.y - (a.h || 26) * (a.scale || 1) - 4, '♥', PATS.hearts[0], 11);   // (one heart: the floating text now merges identical words)
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  if (typeof cueNote === 'function') { const A = SFX.audio(); if (A) [659, 784].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.045)); }
  const pr = game.profile, P = a.heroPartner && typeof partnerOf === 'function' && partnerOf(pr);
  if (P && !P.dead && pr.patDay !== dayNo()) {
    pr.patDay = dayNo(); partnerExp(game, Math.max(1, Math.round(expNeed(P.lv) * PATS.bond)));
    game.toast(`${P.name} loves the attention (bond up)`, '#ffb0c8');
  }
  return true;
}
// (PATS_GUEST: a co-op friend's game runs this file's world steps too, but not the host's simulation underneath: see the end)
let PATS_GUEST = false;
{ const u = updateWorldScene; updateWorldScene = dt => { patAt(GAME); return PATS_GUEST ? undefined : u(dt); }; }
// RESTING: stand still a while with no monster near and your partner and pets doze off, a little "z z" drifting up over each.
// They wake the moment you move, attack or a monster comes close. Only a picture: nothing else changes.
const REST = { after: 15000, foe: 300, t: 0, x: 0, y: 0, on: false };
{
  const u = updateWorldScene;
  updateWorldScene = dt => {
    const r = u(dt), w = GAME.world, p = w && w.player;
    if (p) {
      // (moved: drifted 12 px from where resting began. A companion bumping past nudges you a little, and that mustn't count)
      const moved = Math.hypot(p.x - REST.x, p.y - REST.y) > 12 || p.state !== 'free' || p.dead;
      if (moved || REST.t === 0) { REST.x = p.x; REST.y = p.y; }
      const foe = w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && !a.animalBody && Math.hypot(a.x - p.x, a.y - p.y) < REST.foe);
      REST.t = moved || foe ? 0 : REST.t + dt; REST.on = REST.t >= REST.after;
    }
    return r;
  };
}
{
  // (the Court of the Devoured's spirits stand guard and never doze, regression.js)
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const r = da(a, now, opts);
    const G = window.GAME, p = G && G.world && G.world.player;
    if (REST.on && p && a.ally && !a.dead && !a.riding && !a.rgCourt && (a.owner === p || a.heroPartner)) {
      const top = a.y - (a.h || 26) * (a.scale || 1) - 2;
      for (let i = 0; i < 2; i++) {   // two z's, each rising and fading on its own beat
        const seed = typeof a.id === 'number' ? a.id : String(a.id || a.sp || '').length, k = ((now / 1600) + i * 0.5 + seed * 0.13) % 1;   // (ids aren't always numbers: a NaN here made text() throw)
        if (!isFinite(k) || !isFinite(top)) break;
        ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(k * Math.PI) * 0.6;
        text(i ? 'z' : 'Z', a.x + 12 + k * 7 + i * 4, top + 10 - k * 12, '#ffffff', 6.5 + k * 3);   // (beside the head, clear of the nameplate above it)
        ctx.restore();
      }
    }
    return r;
  };
}
// A GIFT FROM YOUR PARTNER: once a real day, after you've rested together a little (dozing a while), your partner brings you
// something they found: usually a small pouch of gold, sometimes summon coins, and now and then a monster's card from the zones
// you've reached. A heart, a soft chime and a few kind words. pr.giftDay keeps it to once a day.
const GIFT = { after: 12000, gold: [0, 0.6], coins: [0.6, 0.9] };   // (after: this long dozing; the rolls below 0.6 are gold, below 0.9 coins, the rest a card)
function partnerGift(game) {
  const pr = game.profile, w = game.world, p = w && w.player, P = typeof partnerOf === 'function' && partnerOf(pr);
  if (!P || P.dead || pr.giftDay === dayNo()) return;
  const a = w.actors.find(q => q.heroPartner && !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < 120); if (!a) return;
  pr.giftDay = dayNo();
  const r = Math.random(); let what;
  if (r < GIFT.gold[1]) { const g = 80 + (pr.lv || 1) * 20; pr.gold = (pr.gold || 0) + g; what = `a little pouch of ${g} gold`; }
  else if (r < GIFT.coins[1]) { const c = 3 + Math.floor(Math.random() * 4); pr.coins = (pr.coins || 0) + c; what = `${c} summon coins`; }
  else {
    const zmax = mbookZoneMax(pr), pool = mbookList().filter(sp => MBOOK_ZONE[sp] != null && MBOOK_ZONE[sp] <= zmax);
    const sp = pool[Math.floor(Math.random() * pool.length)], z = MBOOK_ZONE[sp];
    game.pickup({ kind: 'card', item: makeCard(sp, Math.max(0, ZONES[z].ranks[1] - 1)) }); what = `a ${SPECIES[sp].name} card`;
  }
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  floatText(w, a.x, a.y - (a.h || 26) * (a.scale || 1) - 4, '♥', '#ff9ab8', 11);
  if (typeof cueNote === 'function') { const A = SFX.audio(); if (A) [523, 659, 784].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.17, 0.05)); }
  game.toast(`${P.name} found something for you: ${what} ♥`, '#ffb0c8');
}
{
  const u = updateWorldScene;
  updateWorldScene = dt => { const r = u(dt); if (REST.on && REST.t >= REST.after + GIFT.after) partnerGift(GAME); return r; };
}
// A CAMPFIRE WHEN YOU REST: once your companions doze (15 s still, no monster near), a little campfire crackles to life beside
// you (the town's own drawCampfire, home.js) and you, your partner and your pets slowly mend: 3% of health and MP a second.
// Move on, attack or let a monster near and it puffs out. Not at home (there's a bed for that) or off the road.
const FIRE = { heal: 0.03, at: null };
{
  const u = updateWorldScene;
  updateWorldScene = dt => {
    const r = u(dt), w = GAME.world, p = w && w.player;
    const ok = REST.on && p && !p.dead && w.overworld && !w.home;
    if (ok && !FIRE.at) FIRE.at = { x: p.x - 26, y: p.y - 1 };
    if (!ok && FIRE.at) {   // out it goes, in a little puff of smoke
      if (w && w.particles) for (let i = 0; i < 8; i++) w.particles.push({ x: FIRE.at.x, y: FIRE.at.y - 6, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 25, t: 0, life: 500, col: '#c8c0b8', size: 2, drag: 0.92 });
      FIRE.at = null;
    }
    if (FIRE.at && !PATS_GUEST) {   // (the host owns everyone's health, so a friend's fire only warms, it doesn't mend)
      const k = FIRE.heal * dt / 1000;
      for (const a of w.actors) if (a === p || (a.ally && !a.dead && (a.owner === p || a.heroPartner))) {
        if (a.maxHp) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * k);
        if (a.maxMp) a.mp = Math.min(a.maxMp, (a.mp || 0) + a.maxMp * k);
      }
    }
    return r;
  };
}
{
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const G = window.GAME;
    if (FIRE.at && G && G.world && a === G.world.player && typeof drawCampfire === 'function') { try { drawCampfire(FIRE.at, now); drawFireflies(FIRE.at, now); } catch (e) {} }
    return da(a, now, opts);
  };
}
// A WISH ON A SHOOTING STAR: resting by your campfire at night (nightNow() past 0.6), now and then a shooting star streaks
// across the top of the sky. When it has passed you've made a wish: for 5 minutes, monster cards drop 20% more often (a small
// extra roll, the same chance maths as the Monster of the Day). At most one wish every 20 minutes. pr.wishAt / pr.wishUntil.
const STAR = { night: 0.6, perSec: 1 / 25, gap: 20 * 60000, dur: 5 * 60000, bonus: 0.2, anim: null, ms: 1300 };
{
  const u = updateWorldScene;
  updateWorldScene = dt => {
    const r = u(dt), pr = GAME.profile;
    if (FIRE.at && !PATS_GUEST && !STAR.anim && pr && typeof nightNow === 'function' && nightNow() > STAR.night && Date.now() - (pr.wishAt || 0) > STAR.gap && Math.random() < STAR.perSec * dt / 1000) {
      STAR.anim = { t: 0, x0: VW * (0.3 + Math.random() * 0.25), y0: 72 + Math.random() * 26 };   // (below the HP panel, the clock and the tracker, so it isn't hidden)
    }
    if (STAR.anim) {
      STAR.anim.t += dt;
      if (STAR.anim.t >= STAR.ms) {
        STAR.anim = null;
        if (pr) { pr.wishAt = Date.now(); pr.wishUntil = Date.now() + STAR.dur; }
        if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false)) { const A = SFX.audio(); if (A) [659, 784, 880].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.2, 0.045)); }
        GAME.toast('☆ You wished on a shooting star: monster cards drop more often for 5 minutes', '#fff0b0');
      }
    }
    return r;
  };
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now), S = STAR.anim; if (!S || !window.GAME || GAME.world !== world) return r;
    resetView(); const k = S.t / STAR.ms, x = S.x0 + k * 150, y = S.y0 + k * 46;
    ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI);
    const g = ctx.createLinearGradient(x - 34, y - 10, x, y); g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(1, 'rgba(255,248,220,0.95)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 34, y - 10.4); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return r;
  };
}
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m), pr = game.profile;
    if (pr && pr.wishUntil > Date.now() && m && !m.ally && !m.mimic && m.sp && SPECIES[m.sp] && Math.random() < CARD_DROP(m.tier || 0) * (isBossKill(m) ? 1 : DROP_MUL) * nightMul(NIGHT.drops) * STAR.bonus)
      w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });   // (the wish's little extra chance)
    return r;
  };
}
// FIREFLIES: at dusk and at night a few soft lights drift around your resting campfire, each on its own slow loop, glowing and
// fading. Only a picture.
function drawFireflies({ x, y }, now) {
  const n = typeof nightNow === 'function' ? nightNow() : 0; if (n < 0.3) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const s = i * 1.7, fx = x + Math.sin(now / (1400 + i * 170) + s) * (18 + i * 4), fy = y - 14 + Math.cos(now / (1100 + i * 130) + s * 1.3) * (8 + i * 2);
    const glow = (0.5 + 0.5 * Math.sin(now / (380 + i * 60) + s * 2)) * Math.min(1, (n - 0.3) / 0.4);
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 4); g.addColorStop(0, `rgba(230,255,150,${0.75 * glow})`); g.addColorStop(1, 'rgba(180,255,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(250,255,210,${glow})`; ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1);
  }
  ctx.restore();
}
// COOK AT YOUR CAMPFIRE: beside your resting campfire, "Enter: cook" shows over it and Enter opens the town campfire's cooking
// (home.js campfireMenu: roast your food into snacks). Checked before the world update, so the Enter isn't also a "talk".
const FIRE_COOK = { reach: 44 };
const fireNear = () => { const w = GAME.world, p = w && w.player; return FIRE.at && p && Math.hypot(p.x - FIRE.at.x, p.y - FIRE.at.y) < FIRE_COOK.reach; };
{
  const u = updateWorldScene;
  updateWorldScene = dt => {
    if (!GAME.menu && fireNear() && hit('Enter') && typeof campfireMenu === 'function') { consume('Enter'); GAME.openMenu(campfireMenu()); return; }
    return u(dt);
  };
}
{
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const r = da(a, now, opts), G = window.GAME;
    if (FIRE.at && G && G.world && a === G.world.player && !G.menu && fireNear()) text('Enter: cook', FIRE.at.x, FIRE.at.y - 30, '#ffe9a8', 6.5);
    return r;
  };
}
// ROUND THE FIRE: while your rest campfire burns, your partner and pets stroll over and settle around it, each in its own seat on
// the far side from you, facing the flames (and dozing, above). When you move on, the fire goes out and they follow as before.
const FIRE_SEATS = [Math.PI, Math.PI * 0.72, Math.PI * 1.28, Math.PI * 0.45, Math.PI * 1.55];   // (angles from the fire: left of it, then around)
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const G = window.GAME, p = world && world.player;
    if (!FIRE.at || !G || G.world !== world || !p || !m.ally || m.dead || m.riding || !(m.owner === p || m.heroPartner)) return ai(world, m, dt);
    const mine = world.actors.filter(a => a.ally && !a.dead && (a.owner === p || a.heroPartner)).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const an = FIRE_SEATS[Math.max(0, mine.indexOf(m)) % FIRE_SEATS.length], sx = FIRE.at.x + Math.cos(an) * 24, sy = FIRE.at.y + Math.sin(an) * 12;
    const dx = sx - m.x, dy = sy - m.y, d = Math.hypot(dx, dy);
    m.pacing = false; m.vx = m.vy = 0;
    if (d > 3) { const st = Math.min(d, speedOf(m) * 0.7 * dt / 1000); m.dir = dirTo(dx, dy); moveBy(world, m, dx / d * st, dy / d * st); setAnim(m, 'walk', true); }
    else { m.dir = dirTo(FIRE.at.x - m.x, FIRE.at.y - m.y); setAnim(m, 'idle', true); }
  };
}
// FIRESIDE SOUND: while the rest campfire burns, a very quiet warm crackle (tiny bursts of filtered noise at random gaps, now
// and then a soft low pop) through the game's master volume, and the music eases down to half (settings.js MUSIC_DUCK, with a
// slow glide). CHIMES off in Settings silences the crackle too. It all fades back when the fire goes out.
const CRACKLE = { vol: 0.03, next: 0, buf: null };
function crackleBurst(A, pop) {
  if (!CRACKLE.buf) { const n = A.ac.sampleRate * 0.06; CRACKLE.buf = A.ac.createBuffer(1, n, A.ac.sampleRate); const d = CRACKLE.buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const t = A.ac.currentTime + 0.005, src = A.ac.createBufferSource(), bp = A.ac.createBiquadFilter(), g = A.ac.createGain(), len = pop ? 0.05 : 0.012 + Math.random() * 0.02;
  src.buffer = CRACKLE.buf; bp.type = 'bandpass'; bp.frequency.setValueAtTime(pop ? 420 : 1600 + Math.random() * 1800, t); bp.Q.setValueAtTime(pop ? 0.8 : 1.4, t);
  const peak = CRACKLE.vol * (pop ? 1.3 : 0.4 + Math.random() * 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp); bp.connect(g); g.connect(A.master); src.start(t, Math.random() * 0.03); src.stop(t + len + 0.02);
}
{
  const u = updateWorldScene;
  updateWorldScene = dt => {
    const r = u(dt), lit = !!FIRE.at, duck = lit ? 0.5 : 1;
    if ((window.MUSIC_DUCK || 1) !== duck) { window.MUSIC_DUCK = duck; window.MUSIC_DUCK_TC = 1.2; if (typeof setApplySound === 'function') setApplySound(); window.MUSIC_DUCK_TC = 0; }
    if (lit && !(typeof SET !== 'undefined' && SET.chimes === false)) {
      CRACKLE.next -= dt;
      if (CRACKLE.next <= 0) { const A = SFX.audio(); if (A) crackleBurst(A, Math.random() < 0.12); CRACKLE.next = 60 + Math.random() * 380; }
    }
    return r;
  };
}
// CO-OP FRIENDS: a friend's game never runs updateWorldScene (net.js netGuestFrame draws the host's world instead), so none of
// the above happened for them. After each of their frames, this file's own chain of world steps runs with PATS_GUEST set, which
// stops it short of the host's simulation underneath: resting, the dozing, the campfire (warmth, crackle, fireflies, the music
// dip), cooking at it, pats and the daily gift now work for friends too. No healing and no shooting-star wish for them: the host
// owns everyone's health and rolls every drop.
const PATS_CHAIN = updateWorldScene;
{
  const g = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const r = g(game, dt);
    if (game === GAME && game.scene === 'world' && game.world && game.world.player && !game.menu) { PATS_GUEST = true; try { PATS_CHAIN(dt); } finally { PATS_GUEST = false; } }
    return r;
  };
}
// TODAY on the hub (unlocks.js drawHubToday): the Monster of the Day, this week's hunt, and whether your partner's gift is waiting
function HUB_TODAY_EXTRA(pr) {
  const rows = [];
  const f = typeof mbookFeatured === 'function' && mbookFeatured(pr); if (f && SPECIES[f]) rows.push([`◆ Monster of the Day: ${SPECIES[f].name}`, '#ffa040']);
  const W = typeof mbookWeek === 'function' && mbookWeek(pr);
  if (W) { const d = W.list.filter(e => e.have >= MBOOK_WEEK.need).length; rows.push([W.paid ? '✔ Weekly hunt done' : `Weekly hunt ${d}/${W.list.length}`, W.paid ? '#8fffb0' : '#9fe8a8']); }
  const P = typeof partnerOf === 'function' && partnerOf(pr);
  if (P && !P.dead && pr.giftDay !== dayNo()) rows.push([`♥ ${P.name} has a gift (rest)`, '#ffb0c8']);   // (short: the panel cuts lines at 34 letters)
  return rows;
}

;
// ==== js/musicrest.js ====
'use strict';
// MUSIC NOW AND THEN (2026-11-27, the user: "the music gets a bit annoying, non-stop playing"; they said BUILD IT to: quiet breaks,
// music starting fresh on a new area, a MUSIC STYLE setting, a little softer, a dip in menus, and soft nature sounds in the quiet).
// The tracks are 15-25 s loops (assets/bgm), so one area used to play the same phrase about 30 times in ten minutes.
//   NOW AND THEN (the default)  a track plays for about a minute (MREST.play), fades out over a few seconds, then a quiet stretch of
//                 1-3 minutes (MREST.quiet) before it fades back in. Walking into another zone or town starts its music at once.
//   ALWAYS        as before.            OFF        no music, just the world's sounds.
// The music is driven through settings.js's own volume (SET_BASE.music, applied by setApplySound), so the campfire's softer
// music (pats.js MUSIC_DUCK) still works on top. In the quiet (and with music OFF) a very soft bed of nature sounds plays
// through the master volume: a breeze, birds in the green lands and towns, crackles in the ember lands, colder wind in the frost.
const MREST = { play: [50, 80], quiet: [30, 60], tau: 1.6, tauIn: 3.2, base: BGM.vol * 0.55, menu: 0.6, amb: 0.05,
  styles: ['now', 'always', 'off'], names: { now: 'Now and then', always: 'Always', off: 'Off' } };
if (!MREST.styles.includes(SET.musicStyle)) SET.musicStyle = 'now';
{ const at = SET_ROWS.findIndex(R => R.id === 'music');
  SET_ROWS.splice(at + 1, 0, { id: 'musicStyle', name: 'MUSIC STYLE', steps: MREST.styles, label: v => MREST.names[v] || MREST.names.now }); }
const MRS = { key: null, phase: 'play', until: 0, f: 1, last: 0, amb: null, ambF: 0, chirpAt: 0 };
const mrestRand = ([a, b]) => (a + Math.random() * (b - a)) * 1000;
function mrestTick() {
  requestAnimationFrame(mrestTick);
  const now = performance.now(), dt = Math.min(0.25, (now - (MRS.last || now)) / 1000); MRS.last = now;
  const style = SET.musicStyle || 'now', key = BGM.cur;
  if (key !== MRS.key) { MRS.key = key; MRS.phase = 'play'; MRS.until = now + mrestRand(MREST.play); }   // a new area: its music, fresh
  if (style === 'now' && key) {
    if (MRS.phase === 'play' && now > MRS.until) { MRS.phase = 'quiet'; MRS.until = now + mrestRand(MREST.quiet); }
    else if (MRS.phase === 'quiet' && now > MRS.until) { MRS.phase = 'play'; MRS.until = now + mrestRand(MREST.play); }
  }
  const g = window.GAME, menu = g && g.menu && g.scene !== 'title' ? MREST.menu : 1;
  const target = style === 'off' ? 0 : style === 'always' ? 1 : MRS.phase === 'play' ? 1 : 0;
  MRS.f += (target - MRS.f) * Math.min(1, dt / (target > MRS.f ? MREST.tauIn : MREST.tau));   // (it eases back in slowly, about 8 s; the user 2026-11-27: "should ease into starting the music again")
  const want = MREST.base * Math.max(0.0001, MRS.f) * menu;
  if (Math.abs(SET_BASE.music - want) > 0.0005) { SET_BASE.music = want; if (typeof setApplySound === 'function') setApplySound(); }
  mrestAmbient(now, dt, g, 1 - MRS.f);
}
// THE QUIET'S SOUNDS: a looping soft noise through a filter (wind), plus a few small sounds now and then by the zone
function mrestAmbient(now, dt, g, q) {
  const A = typeof SFX !== 'undefined' && SFX.audio(); if (!A) return;
  const w = g && g.world, inWorld = g && g.scene === 'world' && w && w.overworld && !g.menu, zone = MRS.key;
  const want = inWorld ? MREST.amb * q : 0;
  if (!MRS.amb && want > 0.002) {
    const ac = A.ac, len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 4; }   // (a soft brown noise)
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; gn.gain.value = 0.0001;
    s.connect(f); f.connect(gn); gn.connect(A.master); s.start(); MRS.amb = { s, f, gn };
  }
  if (!MRS.amb) return;
  MRS.ambF += (want - MRS.ambF) * Math.min(1, dt / 2);
  const t = A.ac.currentTime, sway = 0.75 + 0.25 * Math.sin(now / 5200) * Math.sin(now / 3100);
  MRS.amb.gn.gain.setTargetAtTime(Math.max(0.0001, MRS.ambF * sway), t, 0.3);
  MRS.amb.f.frequency.setTargetAtTime(zone === 'frozen' ? 900 : zone === 'ember' ? 380 : 520, t, 1);
  if (MRS.ambF > 0.01 && now > MRS.chirpAt) {
    MRS.chirpAt = now + 1800 + Math.random() * 5200;
    if (zone === 'ember') mrestCrackle(A, MRS.ambF); else if (zone !== 'frozen' && zone !== 'twilight') mrestChirp(A, MRS.ambF);
  }
}
function mrestChirp(A, lv) {   // a small bird: two or three quick rising notes, very soft
  const ac = A.ac, t0 = ac.currentTime, base = 2400 + Math.random() * 1400, n = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const o = ac.createOscillator(), gn = ac.createGain(), t = t0 + i * 0.11; o.type = 'sine';
    o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.07);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(lv * 0.5, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(gn); gn.connect(A.master); o.start(t); o.stop(t + 0.1);
  }
}
function mrestCrackle(A, lv) {   // embers: a few tiny pops
  const ac = A.ac, t0 = ac.currentTime;
  for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
    const len = Math.floor(ac.sampleRate * 0.012), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / len);
    const s = ac.createBufferSource(), gn = ac.createGain(), t = t0 + Math.random() * 0.6; s.buffer = buf; gn.gain.value = lv * 0.8;
    s.connect(gn); gn.connect(A.master); s.start(t);
  }
}
requestAnimationFrame(mrestTick);

;
// ==== js/photo.js ====
'use strict';
// PHOTO (F2): a keepsake of the world as it looks right now, without the HUD, menus, name tags or toasts. Just the world, its
// day/night light and the weather. The picture goes to the game folder's photos/ through the local server (tools/serve.py
// /photo, this computer only); anywhere else (a phone guest, or a server without the route) the browser downloads it instead.
// A soft white flash and a little music-box shutter (sfx.js photo) say it was taken.
const PHOTO = { want: false, flashAt: 0, flash: 280, peak: 0.3, q: 0.92 };
addEventListener('keydown', e => {
  if (e.code !== 'F2' || e.repeat) return;
  e.preventDefault();
  const G = window.GAME; if (G && G.scene === 'world' && G.world && !G.menu) PHOTO.want = true;
});
function photoName() { const d = new Date(), z = n => String(n).padStart(2, '0'); return `zenonia_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`; }
// each kept photo counts in pr.stats.photos (the session recap shows it), and a scenic shot's file remembers its landmark
// (pr.photoCaps, the newest 200) for the album's large view
function photoNote(G, name, caption) {
  const pr = G.profile; if (!pr || (G.net && G.net.role === 'guest')) return;
  (pr.stats = pr.stats || {}).photos = (pr.stats.photos || 0) + 1;
  if (caption) { const C = pr.photoCaps = pr.photoCaps || {}; C[name] = caption; const k = Object.keys(C); if (k.length > 200) for (const x of k.sort().slice(0, k.length - 200)) delete C[x]; }
  G.save();
}
function photoKeep(blob, caption) {
  const G = window.GAME;
  const download = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = photoName(); photoNote(G, a.download, caption);
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    G.toast('Photo downloaded', '#e8f4ff');
  };
  fetch('photo', { method: 'POST', body: blob }).then(r => (r.ok ? r.text() : Promise.reject(r.status)))
    .then(name => { photoNote(G, name, caption); G.toast(`Photo saved: photos/${name}`, '#e8f4ff'); }).catch(download);
}
// the world alone, drawn just before the real frame (which then paints over it, so you never see the bare world)
function photoTake(now) {
  const G = window.GAME, w = G.world;
  const cam = cameraFor(w, (G.net && typeof netSpectateTarget === 'function' && netSpectateTarget(G, w)) || (typeof coopOn === 'function' && coopOn(G) ? coopCamTarget(w) : w.player));
  ctx.fillStyle = '#0c0f16'; ctx.fillRect(0, 0, VW, VH);
  w.showTags = false;   // (no name tags; drawScene sets them back)
  const radar = typeof drawRadar === 'function' ? drawRadar : null;   // (the hunting radar, radar.js, is HUD too: left out of the picture)
  if (radar) drawRadar = () => {};
  // no writing in the picture either: prompts ("Enter: …"), NPC and landmark labels, floating numbers. The world draws them
  // through these helpers, which are quiet for this one draw.
  const T0 = text, G0 = goldText, F0 = ctx.fillText, quiet = () => {};
  text = quiet; goldText = quiet; ctx.fillText = quiet;
  try { drawWorld(w, cam, w.bg, now); drawDayNight(w, cam, now); drawWeather(w, now); }
  finally { if (radar) drawRadar = radar; text = T0; goldText = G0; ctx.fillText = F0; }
  let caption = null; try { caption = scenicShot(G, w, cam); } catch (e) {}
  ctx.canvas.toBlob(b => { if (b) photoKeep(b, caption); else G.toast('The photo could not be taken', '#ff8a8a'); }, 'image/jpeg', PHOTO.q);   // (toBlob copies the picture now)
  PHOTO.flashAt = performance.now();
  if (typeof SFX !== 'undefined' && SFX.photo) SFX.photo();
}
// SCENIC SHOTS: a photo with a landmark (landmarks.js) well inside the frame counts it once (pr.shots), for a little EXP and a
// summon coin. The album shows how many you have. Your own game only: a co-op guest's photos are just photos.
const SCENIC = { exp: 0.05, coins: 1, margin: 0.12 };
const scenicCount = (pr, w) => { const s = pr.shots || {}; return { got: Object.keys(s).length, of: w && w.landmarks ? w.landmarks.length : 0 }; };
function scenicShot(G, w, cam) {
  const pr = G.profile; if (!pr || !w.landmarks || !w.landmarks.length || (G.net && G.net.role === 'guest')) return;
  const mx = WVW * SCENIC.margin, my = WVH * SCENIC.margin, shots = pr.shots || (pr.shots = {});
  const L = w.landmarks.find(L => !shots[L.key] && L.x > cam.x + mx && L.x < cam.x + WVW - mx && L.y > cam.y + my && L.y < cam.y + WVH - my);
  if (!L) return;
  shots[L.key] = Date.now();
  G.gainExp(Math.round(expNeed(pr.lv || 1) * SCENIC.exp)); pr.coins = (pr.coins || 0) + SCENIC.coins;
  const c = scenicCount(pr, w);
  G.toast(`Scenic shot: ${L.name} (${c.got} of ${c.of}) · +${SCENIC.coins} summon coin`, '#ffd0e8'); G.save();
  return L.name;
}
{
  const ds = drawScene;
  drawScene = now => {
    const G = window.GAME;
    if (PHOTO.want) { PHOTO.want = false; if (G && G.scene === 'world' && G.world && !G.menu) try { photoTake(now); } catch (e) { G.toast('The photo could not be taken', '#ff8a8a'); } }
    return ds(now);
  };
  const dt = drawToasts;
  drawToasts = (...a) => {
    const G = window.GAME; if (G && G.menu && G.menu.type === 'pause' && G.menu.view === 'album') return;   // (toasts wait while you look at your photos, then show)
    const r = dt(...a), k =(performance.now() - PHOTO.flashAt) / PHOTO.flash;
    if (PHOTO.flashAt && k < 1) { ctx.save(); ctx.globalAlpha = PHOTO.peak * (1 - k) * (1 - k); ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
    return r;
  };
}
// ALBUM (Esc > JOURNAL > ALBUM): your photos inside the game, the newest first. A grid of twelve at a time; arrows move, Enter shows one large
// (left and right flip through them there), Esc goes back. The list comes from tools/serve.py /photo/list, the pictures are the files.
const ALBUM = { cols: 4, rows: 3, tw: 112, th: 63, gap: 10, imgs: new Map() };
PAUSE_OPTS.splice(PAUSE_OPTS.findIndex(o => o.id === 'hub'), 0, { id: 'album', title: 'ALBUM', sub: 'Your photos (F2 takes one)', col: '#ffd0e8' });
function albumImg(name) {
  let im = ALBUM.imgs.get(name);
  if (!im) { im = new Image(); im.src = 'photos/' + encodeURIComponent(name); ALBUM.imgs.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}
const albumFav = (game, name) => !!(game.profile && game.profile.photoFav && game.profile.photoFav[name]);
function albumWhen(name) { const m = /_(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)/.exec(name); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : name; }
const albumCamBtn = () => ({ x: VW / 2 - 60, y: 52, w: 120, h: 16 });   // TAKE A PHOTO (pick -1): for touch and gamepad, which have no F2
function albumGrid() { const G = ALBUM, W = G.cols * G.tw + (G.cols - 1) * G.gap, x0 = VW / 2 - W / 2, y0 = 82; return { x0, y0, cell: i => { const j = i % (G.cols * G.rows); return { x: x0 + (j % G.cols) * (G.tw + G.gap), y: y0 + Math.floor(j / G.cols) * (G.th + G.gap + 8) }; } }; }
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'album') {
      m.t += dt; const k = navInput(), list = m.album || [], n = list.length, per = ALBUM.cols * ALBUM.rows;
      if (m.big) {
        if (n && k.l) m.pick = (m.pick + n - 1) % n;
        if (n && k.r) m.pick = (m.pick + 1) % n;
        if (n && k.u && game.profile) {   // FAVOURITES: a heart on the photo (pr.photoFav), kept with your hero (up only: F is also a confirm key)
          const F = game.profile.photoFav = game.profile.photoFav || {}, nm = m.album[m.pick];
          if (F[nm]) delete F[nm]; else F[nm] = Date.now();
          if (typeof SFX !== 'undefined' && SFX.photo && F[nm]) SFX.photo(); game.save();
        }
        if ((k.back || k.ok || clicked(0, 0, VW, VH)) && m.t > 120) { m.big = false; m.t = 0; }
        return;
      }
      const CB = albumCamBtn(); if (clicked(CB.x, CB.y, CB.w, CB.h)) { if (m.pick === -1) k.ok = true; m.pick = -1; }
      if (m.pick === -1) {
        if (n && (k.d || k.r)) m.pick = 0;
        if (k.ok && m.t > 120) { m.view = null; game.closeMenu(); PHOTO.want = true; return; }   // (the menu closes and the next frame is the picture)
      } else if (n) {
        if (k.l) m.pick = Math.max(0, m.pick - 1); if (k.r) m.pick = Math.min(n - 1, m.pick + 1);
        if (k.u) m.pick = m.pick % per < ALBUM.cols ? -1 : m.pick - ALBUM.cols; if (k.d) m.pick = Math.min(n - 1, m.pick + ALBUM.cols);
        const Gd = albumGrid(), page = Math.floor(Math.max(0, m.pick) / per) * per;
        for (let i = page; i < Math.min(n, page + per); i++) { const c = Gd.cell(i); if (clicked(c.x, c.y, ALBUM.tw, ALBUM.th)) { if (m.pick === i) k.ok = true; m.pick = i; } }
        if (k.ok && m.pick >= 0 && m.t > 120) { m.big = true; m.t = 0; return; }
      }
      if (k.back && m.t > 120) { m.view = null; m.t = 0; }
      return;
    }
    const i = PAUSE_OPTS.findIndex(o => o.id === 'album'), B = PAUSE_BTN(i), k = navInput();
    if (m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h)) && !m.view) {
      m.view = 'album'; m.t = 0; m.pick = 0; m.big = false; m.album = null;
      fetch('photo/list').then(r => (r.ok ? r.json() : [])).then(l => { m.album = Array.isArray(l) ? l : []; if (!m.album.length) m.pick = -1; }).catch(() => { m.album = []; m.pick = -1; });
      return;
    }
    return up(game, m, dt);
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    dp(game, m, now);
    if (m.view !== 'album') return;
    ctx.fillStyle = '#0c0814'; ctx.fillRect(0, 0, VW, VH);
    const list = m.album, n = list ? list.length : 0, per = ALBUM.cols * ALBUM.rows;
    if (m.big && n && m.pick >= 0) {
      const name = list[m.pick], im = albumImg(name), W = 528, H = 297, x = VW / 2 - W / 2, y = 22;
      if (im) ctx.drawImage(im, x, y, W, H); else text('Loading…', VW / 2, y + H / 2, '#9a917c', 8);
      ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; ctx.strokeRect(x - 0.5, y - 0.5, W + 1, H + 1);
      const cap = game.profile && game.profile.photoCaps && game.profile.photoCaps[name], fav = albumFav(game, name);
      if (fav) { ctx.fillStyle = 'rgba(16,10,24,0.75)'; rrect(ctx, x + W - 26, y + 6, 20, 16, 4); ctx.fill(); text('♥', x + W - 16, y + 14.5, '#ff8fc0', 10); }
      text(`${fav ? '♥ ' : ''}${cap ? `Scenic shot: ${cap}   ·   ` : ''}${albumWhen(name)}   ·   ${m.pick + 1} / ${n}`, VW / 2, y + H + 14, cap || fav ? '#ffd0e8' : '#e8e2cf', 7.5);
      text(`← → flip through · ↑: ${fav ? 'remove the heart' : '♥ favourite'} · Enter or Esc: back to the album`, VW / 2, y + H + 27, '#b8ae96', 7);
      return;
    }
    goldText('ALBUM', VW / 2, 30, 16, { spacing: 4 });
    if (!list) { text('Loading…', VW / 2, VH / 2, '#9a917c', 8); return; }
    const CB = albumCamBtn(), con = m.pick === -1;
    panel(CB.x, CB.y, CB.w, CB.h, con ? '#ffd0e8' : 'rgba(201,168,90,0.55)', con ? 'rgba(48,30,56,0.96)' : 'rgba(18,14,30,0.92)');
    text('TAKE A PHOTO', CB.x + CB.w / 2, CB.y + CB.h / 2 + 0.5, con ? '#ffd0e8' : '#e8e2cf', 7.5);
    if (!n) { text('No photos yet. Take one here, or press F2 anywhere in the world.', VW / 2, VH / 2, '#e8e2cf', 8); text('Enter: take a photo · Esc: back', VW / 2, VH - 24, '#b8ae96', 7); return; }
    const SC = game.profile && game.world && game.world.landmarks ? scenicCount(game.profile, game.world) : null;
    const nf = list.filter(nm => albumFav(game, nm)).length;
    text(`${n} photo${n === 1 ? '' : 's'}${nf ? `   ·   ♥ ${nf}` : ''}${SC && SC.of ? `   ·   scenic shots ${SC.got} of ${SC.of}` : ''}${n > per ? `   ·   page ${Math.floor(Math.max(0, m.pick) / per) + 1} of ${Math.ceil(n / per)}` : ''}`, VW / 2, 44, '#d8d0e4', 7);
    const Gd = albumGrid(), page = Math.floor(Math.max(0, m.pick) / per) * per;
    for (let i = page; i < Math.min(n, page + per); i++) {
      const c = Gd.cell(i), im = albumImg(list[i]), on = i === m.pick;
      ctx.fillStyle = '#1a1228'; ctx.fillRect(c.x, c.y, ALBUM.tw, ALBUM.th);
      if (im) ctx.drawImage(im, c.x, c.y, ALBUM.tw, ALBUM.th);
      ctx.strokeStyle = on ? '#ffd0e8' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1.6 : 0.8; ctx.strokeRect(c.x - 0.5, c.y - 0.5, ALBUM.tw + 1, ALBUM.th + 1);
      if (albumFav(game, list[i])) { ctx.fillStyle = 'rgba(16,10,24,0.75)'; ctx.fillRect(c.x + ALBUM.tw - 13, c.y + 2, 11, 10); text('♥', c.x + ALBUM.tw - 7.5, c.y + 7.5, '#ff8fc0', 7); }
      if (on) text(albumWhen(list[i]), c.x + ALBUM.tw / 2, c.y + ALBUM.th + 8, '#ffd0e8', 7);
    }
    text('Arrows: choose (up for the camera) · Enter: view large · Esc: back   ·   files: the photos folder', VW / 2, VH - 16, '#b8ae96', 7);
  };
}
// the first landmark you discover brings one hint about scenic shots (and follows Esc > SETTINGS > TIPS)
{
  const lt = landmarkTick;
  landmarkTick = (game, w) => {
    const pr = game.profile, n0 = pr && pr.landmarks ? Object.keys(pr.landmarks).length : 0, r = lt(game, w);
    if (pr && !pr.scenicHint && pr.landmarks && Object.keys(pr.landmarks).length > n0 && !(game.net && game.net.role === 'guest')) {
      pr.scenicHint = true; if (typeof tipsOn !== 'function' || tipsOn()) game.toast('Press F2 to photograph it: a landmark in a photo is a scenic shot (+1 summon coin)', '#ffd0e8');
    }
    return r;
  };
}

;
// ==== js/bedtime.js ====
'use strict';
// BEDTIME: a cozy way to end the night. Enter at your bed at home now asks first:
//   NAP UNTIL MORNING   - as before (homelife.js): sleep to morning, healed, and Well Rested for 10 minutes
//   SLEEP FOR THE NIGHT - your hero is tucked in: the game saves and goes to the title (with the session recap), and the
//                         rested EXP your time away builds (sessionrecap.js WELCOME) grows 50% faster for that absence
// Esc steps back. Only in your own game: a co-op room keeps the plain nap.
const BEDTIME = { boost: 1.5, opts: [
  { t: 'NAP UNTIL MORNING', s: 'Healed, and Well Rested for 10 minutes' },
  { t: 'SLEEP FOR THE NIGHT', s: 'Save and rest: rested EXP builds 50% faster while you are away' },
] };
{
  const sm = sleepMenu;
  sleepMenu = () => { const m = sm(); if (!(window.GAME && GAME.net)) { m.ask = true; m.pick = 0; } return m; };
  const us = updateSleep;
  updateSleep = (game, m, dt) => {
    if (m.ask) {
      const k = navInput(), n = BEDTIME.opts.length;
      if (k.u) m.pick = (m.pick + n - 1) % n; if (k.d) m.pick = (m.pick + 1) % n;
      BEDTIME.opts.forEach((o, i) => { const B = bedtimeBtn(i); if (clicked(B.x, B.y, B.w, B.h)) { if (m.pick === i) k.ok = true; m.pick = i; } });
      if (k.back) { game.closeMenu(); return; }
      if (k.ok) { m.ask = false; m.night = m.pick === 1; m.t = 0; }
      return;
    }
    if (m.night && m.t + dt >= HL.sleep) {   // (the night is over for you: save and go to the title instead of waking up)
      m.t += dt; const pr = game.profile; if (!pr) return;
      pr.tuckedIn = Date.now(); game.save(); game.saved = pr; game.backToTitle(); return;
    }
    return us(game, m, dt);
  };
  const ds = drawSleep;
  drawSleep = (game, m, now) => {
    if (m.ask) { bedtimeDrawAsk(m, now); return; }
    if (!m.night) return ds(game, m, now);
    const k = Math.min(1, m.t / 500); ctx.fillStyle = `rgba(4,4,14,${k})`; ctx.fillRect(0, 0, VW, VH); if (k < 0.6) return;
    ctx.save(); ctx.globalAlpha = (k - 0.6) / 0.4;
    goldTitle('GOOD NIGHT', VW / 2, VH / 2 - 10, 16, now);
    text(`${(game.profile && game.profile.look && game.profile.look.name) || 'Your hero'} sleeps at home. Rested EXP builds faster while you are away.`, VW / 2, VH / 2 + 12, '#c8d8ff', 7.5);
    for (let i = 0; i < 3; i++) { const z = ((now / 900) + i / 3) % 1; ctx.globalAlpha = ((k - 0.6) / 0.4) * Math.sin(z * Math.PI); text('z', VW / 2 + 40 + z * 18 + i * 4, VH / 2 - 26 - z * 22, '#c8d8ff', 8 + i * 2); }
    ctx.restore();
  };
}
function bedtimeBtn(i) { return { x: VW / 2 - 150, y: VH / 2 - 18 + i * 36, w: 300, h: 30 }; }
function bedtimeDrawAsk(m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, VW, VH);
  goldText('YOUR BED', VW / 2, VH / 2 - 40, 13, { spacing: 3 });
  BEDTIME.opts.forEach((o, i) => {
    const B = bedtimeBtn(i), on = i === m.pick, col = i ? '#c8d8ff' : '#ffe9a8';
    panel(B.x, B.y, B.w, B.h, on ? col : 'rgba(201,168,90,0.55)', on ? 'rgba(36,30,62,0.96)' : 'rgba(18,14,30,0.92)');
    if (on) { ctx.fillStyle = col; ctx.fillRect(B.x + 1, B.y + 1, 3, B.h - 2); }
    text(o.t, B.x + 14, B.y + 11, on ? col : '#e8e2cf', 8.5, 'left');
    text(o.s, B.x + 14, B.y + 23, '#d0c8dc', 7, 'left');
  });
  text('↑↓ choose · Enter · Esc: not now', VW / 2, VH / 2 + 62, '#b8ae96', 7);
}
// coming back after a night in your bed: the welcome card (sessionrecap.js) builds rested EXP 50% faster, and says so
{
  const wt = welcomeTick;
  welcomeTick = game => {
    const pr = game.profile, fresh = pr && game.welcomeRead !== pr, tucked = fresh && pr.tuckedIn && pr.lastPlayed && pr.tuckedIn >= pr.lastPlayed - 60000;
    if (fresh && pr.tuckedIn) pr.tuckedIn = 0;   // (used once, either way)
    if (!tucked) return wt(game);
    const base = WELCOME.restPerHour, card = game.goalCard; WELCOME.restPerHour = base * BEDTIME.boost;
    try { wt(game); } finally { WELCOME.restPerHour = base; }
    const C = game.goalCard; if (C && C !== card && C.lines) C.lines.push('You slept at home: rested EXP built 50% faster');
  };
}

;
// ==== js/diary.js ====
'use strict';
// DIARY: every session that ends with a recap (Save & Exit, Sleep for the night, any return to the title; sessionrecap.js) is
// written into your hero's diary (pr.diary, the newest 60): the date, how long you played and what you did. On the title,
// "D: diary (N)" under your hero opens it: newest first, up and down to read back, Esc to close.
const DIARY = { keep: 60, rows: 9, rowH: 21, W: 580 };
{
  const bt = game.backToTitle;
  game.backToTitle = function (...a) {
    const pr = this.recap0 && this.recap0.pr, r0 = this.lastRecap, out = bt.apply(this, a), R = this.lastRecap;
    if (pr && R && R !== r0 && !(this.net && this.net.role === 'guest')) {
      const D = pr.diary = pr.diary || [];
      D.unshift({ at: Date.now(), time: R.time, parts: R.parts.slice(), lv: pr.lv || 1 });
      if (D.length > DIARY.keep) D.length = DIARY.keep;
      try { saveGame(pr); if (typeof diskSave === 'function') diskSave(pr); } catch (e) {}   // (the hero was saved a moment ago: this adds the page)
    }
    return out;
  };
}
// closing the app or the tab mid-session is the usual way a night ends: that session is written too, and the hero (diary
// included) goes to the disk copy by beacon, after main.js's own (so this, the newer copy, lands last)
// settings.js GET HERO marks the move in sessionStorage just before it reloads the page
function heroMovedAway() { try { return !!sessionStorage.getItem('zch_moved'); } catch (e) { return false; } }
addEventListener('pagehide', () => {
  try {
    const G = window.GAME, R0 = G && G.recap0, pr = R0 && R0.pr;
    if (!pr || pr !== G.profile || G.scene !== 'world' || (G.net && G.net.role === 'guest')) return;
    // (batch 2, D1 safety: a hero just imported or brought from another device is in place; the old one must not be written back)
    if (G.heroMoving || heroMovedAway()) return;
    const R = recapBuild(R0); G.recap0 = { pr, s: recapSnap(pr) };   // (counted once, even if the page comes back from the browser's cache)
    if (!R) return;
    const D = pr.diary = pr.diary || []; D.unshift({ at: Date.now(), time: R.time, parts: R.parts.slice(), lv: pr.lv || 1, closed: true });
    if (D.length > DIARY.keep) D.length = DIARY.keep;
    pr.lastPlayed = Date.now(); saveGame(pr);
    if (navigator.sendBeacon) navigator.sendBeacon('save', saveJson(pr));
  } catch (e) {}
});
// a photo (photo.js) taken during a session shows on its row: the photos between the previous entry and this one, by the time in
// their file names (an entry without an older one looks back twice its play time)
const photoTime = n => { const m = /_(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)/.exec(n); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0; };
function diaryPhotos(m, D, i) {
  const e = D[i], L = m.dphotos; if (!L || !L.length) return [];
  const pm = /(\d+)h (\d+)m/.exec(e.time || ''), ms = pm ? (+pm[1] * 60 + +pm[2]) * 60000 : 0;
  const from = D[i + 1] ? D[i + 1].at : e.at - ms * 2 - 600000;
  return L.filter(q => q.t > from && q.t <= e.at + 5000);
}
// WELCOME BACK remembers last time: the newest diary entry's first three things lead the card's lines (sessionrecap.js welcomeTick)
{
  const wt = welcomeTick;
  welcomeTick = game => {
    const pr = game.profile, card = game.goalCard; wt(game);
    const C = game.goalCard, E = pr && pr.diary && pr.diary[0];
    if (C && C !== card && /^WELCOME BACK/.test(C.head || '') && E && E.parts && E.parts.length) C.lines.unshift(`Last time: ${E.parts.slice(0, 3).join(' · ')}`);
  };
}
// I4 (batch 5, 2026-11-27): reading the diary (keys, photos, the page itself) is shared by the title's D and the Journal's
// DIARY tab (journalhub.js), so both show the very same page. diaryNav returns 'close' when it should shut.
function diaryStart(m) {
  m.dtop = 0; m.dphotos = null;
  fetch('photo/list').then(r => (r.ok ? r.json() : [])).then(l => { m.dphotos = (Array.isArray(l) ? l : []).map(n => ({ n, t: photoTime(n) })).filter(q => q.t); }).catch(() => {});
}
function diaryNav(m, n) {
  const k = navInput(), max = Math.max(0, n - DIARY.rows); m.dtop = clamp(m.dtop || 0, 0, max);
  if (k.back) return 'close';
  if (k.u) m.dtop = Math.max(0, m.dtop - 1); if (k.d) m.dtop = Math.min(max, m.dtop + 1);
  if (k.l) m.dtop = Math.max(0, m.dtop - DIARY.rows); if (k.r) m.dtop = Math.min(max, m.dtop + DIARY.rows);
  return k.ok || !n ? 'close' : null;
}
const diaryBtn = () => ({ x: 112 - 50, y: 303, w: 100, h: 12 });   // (under the hero on the left: the middle column is busy)
{
  const ut = updateTitle;
  updateTitle = (game, m) => {
    const D = (game.saved && game.saved.diary) || [];
    if (m.diary) { if (diaryNav(m, D.length) === 'close') m.diary = false; return; }
    const B = diaryBtn();
    if (!m.prev && D.length && (hit('KeyD') || clicked(B.x, B.y, B.w, B.h))) { m.diary = true; diaryStart(m); return; }
    return ut(game, m);
  };
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    const D = (game.saved && game.saved.diary) || []; if (!D.length || m.prev) return;
    if (!m.diary) { const B = diaryBtn(); text(`D: diary (${D.length})`, B.x + B.w / 2, B.y + 7, 'rgba(208,222,255,0.92)', 7.5); return; }
    diaryDraw(game, m, D, game.saved, now);
  };
}
// the diary page itself (pr: whose diary; opt.y: its top, opt.head: a line under the heading, opt.keys: its key line)
function diaryDraw(game, m, D, pr, now, opt = {}) {
    const n = Math.min(D.length, DIARY.rows), head = opt.head ? 14 : 0, W = DIARY.W, H = 50 + head + Math.max(1, n) * DIARY.rowH, x = VW / 2 - W / 2, y = opt.y != null ? opt.y : VH / 2 - H / 2;
    ctx.fillStyle = 'rgba(6,4,14,0.65)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(16,10,24,0.97)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText(`${((pr.look && pr.look.name) || 'HERO').toUpperCase()}'S DIARY`, VW / 2, y + 14, 10, { spacing: 2 });
    if (head) text(opt.head, VW / 2, y + 28, '#ffd0e8', 7.5);
    if (!D.length) text('No pages yet: a page is written each time a night of play ends', VW / 2, y + 44 + head, '#d0c8dc', 7.5);
    D.slice(m.dtop, m.dtop + n).forEach((e, i) => {
      const ry = y + 34 + head + i * DIARY.rowH, d = new Date(e.at), ph = diaryPhotos(m, D, m.dtop + i);
      if (ph.length && typeof albumImg === 'function') {   // (the session's first photo, small, at the row's end)
        const FV = pr.photoFav || {}, pick = ph.find(q => FV[q.n]) || ph[ph.length - 1];   // (a ♥ favourite first, else the session's first photo)
        const im = albumImg(pick.n), tw = 30, th = 17, tx = x + W - 16 - tw, ty = ry - 8;
        ctx.fillStyle = '#281a11'; ctx.fillRect(tx, ty, tw, th); if (im) ctx.drawImage(im, tx, ty, tw, th);
        ctx.strokeStyle = 'rgba(255,208,232,0.7)'; ctx.lineWidth = 0.8; ctx.strokeRect(tx - 0.5, ty - 0.5, tw + 1, th + 1);
        if (ph.length > 1) text(`+${ph.length - 1}`, tx - 4, ry + 1, '#ffd0e8', 7, 'right');
      }
      if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(x + 8, ry - 8, W - 16, DIARY.rowH - 2); }
      text(d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }), x + 16, ry - 3, '#ffe9a8', 7.5, 'left');
      text(`${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${e.time} · Lv ${e.lv}`, x + 16, ry + 6, '#b8ae96', 7, 'left');
      if (e.parts.length > 3) { const h = Math.ceil(e.parts.length / 2); text(e.parts.slice(0, h).join('  ·  '), x + 160, ry - 3, '#e8e2cf', 7, 'left'); text(e.parts.slice(h).join('  ·  '), x + 160, ry + 6, '#e8e2cf', 7, 'left'); }   // (a big day takes two lines)
      else text(e.parts.join('  ·  '), x + 160, ry + 2, '#e8e2cf', 7.5, 'left');
    });
    const more = D.length > n ? `   ·   ${m.dtop + 1}–${m.dtop + n} of ${D.length}` : '';
    text(opt.keys || `↑↓ read back · Esc: close${more}`, VW / 2, y + H - 9, '#b8ae96', 7);
    if (opt.keys && more) text(more.replace(/^[\s·]+/, ''), x + W - 12, y + 14, '#b8ae96', 7, 'right');
}
// KEEPSAKE on the title: one of your photos as a little tilted polaroid on the right, balancing your hero on the left. A ♥
// favourite (photo.js) when you have any (a different one each visit to the title), otherwise the newest photo.
const KEEP = { x: VW - 112, y: 246, w: 92, h: 52, tilt: -0.06 };
function keepsakePick(game) {
  const K = game.keepsake || (game.keepsake = { list: null, at: 0 });
  if (!K.list && !K.loading && !/[?&]join=/.test(location.search)) { K.loading = true; fetch('photo/list').then(r => (r.ok ? r.json() : [])).then(l => { K.list = Array.isArray(l) ? l : []; K.loading = false; }).catch(() => { K.list = []; K.loading = false; }); }
  if (!K.list || !K.list.length || !game.saved) return null;
  if (!K.name || K.for !== game.saved || !K.list.includes(K.name)) {
    const FV = game.saved.photoFav || {}, favs = K.list.filter(n => FV[n]);
    K.name = favs.length ? favs[Math.floor(Math.random() * favs.length)] : K.list[0]; K.for = game.saved;
  }
  return K.name;
}
{
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    if (m.diary || m.prev || !game.saved) return;
    const name = keepsakePick(game), im = name && typeof albumImg === 'function' ? albumImg(name) : null; if (!im) return;
    const K = KEEP, fav = game.saved.photoFav && game.saved.photoFav[name];
    ctx.save(); ctx.translate(K.x, K.y); ctx.rotate(K.tilt + Math.sin(now / 2600) * 0.006);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8 * RES; ctx.fillStyle = '#f4ecd8'; ctx.fillRect(-K.w / 2 - 4, -K.h / 2 - 4, K.w + 8, K.h + 12); ctx.shadowBlur = 0;
    ctx.drawImage(im, -K.w / 2, -K.h / 2, K.w, K.h); ctx.fillStyle = 'rgba(28,18,12,0.18)'; ctx.fillRect(-K.w / 2, -K.h / 2, K.w, K.h);   // (a touch of dusk, to sit with the dark title)
    ctx.restore();
    // its words sit upright below it, in the same colours as the hero's name and class on the left, so they read easily
    const place = game.saved.photoCaps && game.saved.photoCaps[name], when = typeof albumWhen === 'function' ? albumWhen(name).split(',').slice(0, 2).join(',') : '';
    text(`${fav ? '♥ ' : ''}${place || 'Keepsake'}`, K.x, K.y + 42, fav ? '#ffd0e8' : '#fff4e0', 8);
    text(when, K.x, K.y + 53, '#e8be64', 7);
  };
}
// a new photo or heart changes the keepsake next time the title shows
{
  const bt = game.backToTitle;
  game.backToTitle = function (...a) { if (this.keepsake) this.keepsake = null; return bt.apply(this, a); };
}

;
// ==== js/dojolesson.js ====
'use strict';
// DOJO LESSONS AND SEALS. Once you have beaten a master, talking to them opens their DOJO board instead of jumping straight
// into a fight:
//   LESSON OF THE DAY   a rematch with a twist that changes every day (each master has their own). Win it and you are paid
//                       DOJO SEALS (1 at Hearthvale, up to 5 from the Last Grandmaster), once per master per day.
//                       Losing costs nothing; it is still a sparring match held at 1 HP.
//   SPAR                the plain rematch, as before (a little gold)
//   SEAL TRADES         spend seals on that master's prizes: a card from their deck, sharpening your Spirit Cannon,
//                       roast snacks for the road, gacha coins
// Titles for lessons won: Dojo Disciple (5) and Lesson Keeper (30). pr.dojoSeals, pr.dojoLessons, pr.dojoLesson = {day, done}.
// A master you haven't beaten yet still just fights you, as before (dojo.js).
const DOJO_LESSON = { seals: I => 1 + I, col: '#ffd27a', sealCol: '#e8b46a' };
const DOJO_TWISTS = [
  { id: 'fierce', name: 'Fierce Spirit', sub: 'they hit 25% harder', on: m => { m.atk *= 1.25; } },
  { id: 'iron', name: 'Iron Body', sub: '35% more health to wear down', on: m => { m.maxHp = m.hp = Math.round(m.maxHp * 1.35); } },
  { id: 'swift', name: 'Swift Feet', sub: 'faster, and they rush you more often', on: m => { m.spd *= 1.2; }, tick: (m, dt) => { m.ai.rush -= dt * 0.6; } },
  { id: 'cannon', name: 'Cannon Day', sub: 'the Spirit Cannon comes twice as often', tick: (m, dt) => { m.ai.cast -= dt; } },
  { id: 'counter', name: 'Quick Counter', sub: 'they counter after 3 hits in a row, not 4', hits: 3, tick: (m, dt) => { m.ai.counter -= dt * 0.6; } },
];
const dojoTwist = I => DOJO_TWISTS[(dayNo() * 7 + I * 3) % DOJO_TWISTS.length];
function dojoLessonDay(pr) {
  const d = dayNo(); if (!pr.dojoLesson || pr.dojoLesson.day !== d) pr.dojoLesson = { day: d, done: {} };
  return pr.dojoLesson;
}
const dojoLessonDone = (pr, I) => !!dojoLessonDay(pr).done[I];
// what each master trades for seals (I: which dojo, so each master's card comes from their own road)
const dojoCardZone = I => Math.max(0, I - 1);
const dojoCannon = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].filter(c => c.sp === DOJO.card).sort((a, b) => b.tier - a.tier)[0];
const DOJO_TRADES = [
  { id: 'card', cost: 4, name: I => `A card from ${DOJOS[I].label}'s deck`, sub: I => `a ${ZONES[dojoCardZone(I)].name} monster, rank ${RANKS[Math.min(9, ZONES[dojoCardZone(I)].ranks[1] + 1)]}`,
    ok: () => true, give: (game, I) => { const z = ZONES[dojoCardZone(I)], c = rwCard(z.mobs.filter(id => D.monsters[id]), Math.min(9, z.ranks[1] + 1)); game.pickup({ kind: 'card', item: c, force: true }); return `${cardName(c)} (${rankStr(c)}) joins your cards`; } },
  { id: 'cannon', cost: 8, name: () => 'Sharpen the Spirit Cannon', sub: pr => { const c = dojoCannon(pr); return !c ? 'you need the Spirit Cannon card first' : c.tier >= RANKS.length - 1 ? 'yours is as sharp as it gets' : `your best one: ${rankLabel(c)} → ${RANKS[c.tier + 1]}`; },
    ok: pr => { const c = dojoCannon(pr); return !!c && c.tier < RANKS.length - 1; }, give: game => { const c = dojoCannon(game.profile); c.tier++; return `Spirit Cannon sharpened to ${rankLabel(c)}`; } },
  { id: 'snacks', cost: 2, name: () => 'Snacks for the road', sub: () => '3 Meat Skewers, roasted in the dojo kitchen', ok: () => true, give: game => { addItem(game.profile, 'skewer', 3); return '3 Meat Skewers added to your bag'; } },
  { id: 'coins', cost: 3, name: () => '15 coins', sub: () => 'for the card gacha', ok: () => true, give: game => { game.profile.coins = (game.profile.coins || 0) + 15; return '+15 coins'; } },
];
for (const B of [{ id: 'dojodisciple', name: 'Dojo Disciple', tier: 2, need: 5, pas: ['regen', 'barrier'] }, { id: 'lessonkeeper', name: 'Lesson Keeper', tier: 4, need: 30, pas: ['crit', 'brutal', 'barrier'] }]) {
  const t = { id: B.id, name: B.name, tier: B.tier, how: `Win ${B.need} dojo Lessons of the Day`, prog: pr => [pr.dojoLessons || 0, B.need] };
  TITLE_LIST.push(t); TITLE_BY[B.id] = t; TITLE_PASSIVES[B.id] = B.pas;
}

// the board
function dojoBoardMenu(I) { return { type: 'dojoboard', cur: 0, scroll: 0, I }; }
function dojoBoardRows(pr, I) {
  const T2 = dojoTwist(I), done = dojoLessonDone(pr, I), seals = pr.dojoSeals || 0;
  const seal = (ix, iy, dim) => { ctx.fillStyle = dim ? '#6a5a40' : DOJO_LESSON.sealCol; ctx.beginPath(); ctx.arc(ix, iy, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#5a3412'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#5a3412'; ctx.fillRect(ix - 1.5, iy - 1.5, 3, 3); };
  return [
    { name: `Lesson of the Day: ${T2.name}`, sub: done ? 'learned today, come back tomorrow for a new twist' : `${T2.sub} · win for ${DOJO_LESSON.seals(I)} Dojo Seal${DOJO_LESSON.seals(I) > 1 ? 's' : ''}`,
      right: done ? 'DONE' : 'FIGHT', rightCol: done ? '#9a917c' : '#ff9a6a', dim: done, draw: (x, y) => seal(x, y, done), go: 'lesson' },
    { name: 'Spar', sub: 'a plain rematch, for a little gold', right: 'FIGHT', rightCol: '#ffd27a', draw: (x, y) => seal(x, y, true), go: 'spar' },
    { name: 'The Dojo Road', sub: 'all the masters, your belt, and the lessons of the day', right: 'READ', rightCol: '#e8dcc0', draw: (x, y) => { const B = dojoBeltOf(pr); if (B) drawBeltChip(B, x - 7.5, y); }, road: true },
    ...DOJO_TRADES.map(Tr => { const ok = Tr.ok(pr) && seals >= Tr.cost;
      return { name: Tr.name(I), sub: Tr.id === 'cannon' ? Tr.sub(pr) : Tr.sub(I), right: `${Tr.cost} seals`, rightCol: ok ? DOJO_LESSON.sealCol : '#9a917c', dim: !ok, draw: (x, y) => seal(x, y, !ok), trade: Tr }; }),
  ];
}
function updateDojoBoard(game, m) {
  const pr = game.profile, rows = dojoBoardRows(pr, m.I), nav = panelNav(m, rows.length, 0), R = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !R) return;
  if (R.road) { game.openMenu(dojoRoadMenu()); return; }
  if (R.go === 'lesson' && dojoLessonDone(pr, m.I)) { game.toast('You learned today\'s lesson already. A new one tomorrow', '#c8bfa8'); return; }
  if (R.go) { game.closeMenu(); DOJO_LESSON.next = R.go === 'lesson' ? dojoTwist(m.I) : null; DOJO_LESSON.go = true; try { startDojoFight(game); } finally { DOJO_LESSON.go = false; } return; }
  const Tr = R.trade; if (!Tr) return;
  if (!Tr.ok(pr)) { game.toast(Tr.sub(pr), '#c8bfa8'); return; }
  if ((pr.dojoSeals || 0) < Tr.cost) { game.toast(`That takes ${Tr.cost} Dojo Seals. You have ${pr.dojoSeals || 0}`, '#c8bfa8'); return; }
  pr.dojoSeals -= Tr.cost; const said = Tr.give(game, m.I); game.save();
  game.toast(`${DOJOS[m.I].label}: ${said}`, DOJO_LESSON.col);
}
function drawDojoBoard(game, m, now) {
  const pr = game.profile, rows = dojoBoardRows(pr, m.I), R = rows[m.cur];
  if (m.cur < (m.scroll || 0)) m.scroll = m.cur; if (m.cur >= (m.scroll || 0) + PM.rows) m.scroll = m.cur - PM.rows + 1;
  panelMenu(m, { title: `${DOJOS[m.I].label.toUpperCase()}`, rows, gold: pr.gold || 0,
    info: `Dojo Seals: ${pr.dojoSeals || 0}  ·  lessons won: ${pr.dojoLessons || 0}` + (R && R.go === 'lesson' ? '  ·  held at 1 HP, losing costs nothing' : ''),
    keys: '↑↓ choose · Enter select · Esc close' }, now);
}

{
  // a beaten master shows the board first; the board's choices come back in here with DOJO_LESSON.go set
  const s = startDojoFight;
  startDojoFight = game => {
    const w = game.world; if (!w || !w.interior || w.dojo) return s(game);
    const I = DOJOS.indexOf(dojoOf(w)), pr = game.profile;
    if (!DOJO_LESSON.go && I >= 0 && dojoBeaten(pr, I)) { game.openMenu(dojoBoardMenu(I)); return; }
    const T2 = DOJO_LESSON.go ? DOJO_LESSON.next : null; DOJO_LESSON.next = null;
    const r = s(game);
    if (T2 && w.dojo && w.dojo.master) {
      w.dojo.lesson = T2; if (T2.on) T2.on(w.dojo.master);
      w.spellName = { keep: true, str: `LESSON: ${T2.name.toUpperCase()}`, col: '#ffd27a', t: 2000, team: 0, big: true };
      game.toast(`Today's lesson, ${T2.name}: ${T2.sub}`, DOJO_LESSON.col);
    }
    return r;
  };
  const e = endDojoFight;
  endDojoFight = (game, w, won) => {
    const T2 = w.dojo && w.dojo.lesson, I = DOJOS.indexOf(dojoOf(w)), pr = game.profile;
    const r = e(game, w, won);
    if (T2 && won && I >= 0 && !dojoLessonDone(pr, I)) {
      const n = DOJO_LESSON.seals(I); dojoLessonDay(pr).done[I] = true;
      pr.dojoSeals = (pr.dojoSeals || 0) + n; pr.dojoLessons = (pr.dojoLessons || 0) + 1; game.save();
      game.toast(`Lesson learned: ${T2.name}! +${n} Dojo Seal${n > 1 ? 's' : ''} (${pr.dojoSeals} now)`, DOJO_LESSON.col);
    } else if (T2 && !won) game.toast('The lesson stays open today. Rest, and try again', '#c8bfa8');
    return r;
  };
  const a = dojoAI;
  dojoAI = (world, m, dt) => {
    const T2 = world.dojo && world.dojo.master === m ? world.dojo.lesson : null;
    if (!T2) return a(world, m, dt);
    if (T2.tick && m.ai) T2.tick(m, dt);
    const h = DOJO_AI.counterHits; if (T2.hits) DOJO_AI.counterHits = T2.hits;
    try { return a(world, m, dt); } finally { DOJO_AI.counterHits = h; }
  };
}

// BELTS: every master you beat raises your belt, White (1) to Black (all five). Each belt adds 2% to your damage, and the
// Black belt also takes 5% off the damage you take. A little belt chip sits after your class on the HUD; the Dojo Road
// scroll shows it too. (pr.dojoWon and pr.dojos, dojo.js: nothing new is saved.)
const DOJO_BELTS = [
  { name: 'White', col: '#f4f0e6', edge: '#b8b0a0' }, { name: 'Green', col: '#6ac46a', edge: '#2e6a2e' }, { name: 'Blue', col: '#5a9ae8', edge: '#24467a' },
  { name: 'Brown', col: '#a06a3a', edge: '#5a3412' }, { name: 'Black', col: '#2a2626', edge: '#ffd27a' }, { name: 'Gold', col: '#e8b440', edge: '#7a5010' },   // (Gold: the Sand Sage in Mirage Springs)
];
const dojoBeltN = pr => pr ? DOJOS.filter((_, i) => dojoBeaten(pr, i)).length : 0;
const dojoBeltOf = pr => { const n = dojoBeltN(pr); return n ? DOJO_BELTS[n - 1] : null; };
const dojoBeltText = n => n ? `+${n * 2}% damage${n >= 5 ? ', 5% less damage taken' : ''}` : 'no belt yet';
function drawBeltChip(B, x, y, s = 1) {   // a little tied belt: a band with a knot and two tails
  ctx.save(); ctx.fillStyle = B.edge; ctx.fillRect(x - 0.5, y - 2.5 * s, 15 * s + 1, 5 * s);
  ctx.fillStyle = B.col; ctx.fillRect(x, y - 2 * s, 15 * s, 4 * s);
  ctx.fillStyle = B.edge; ctx.fillRect(x + 6 * s, y - 2.5 * s, 3 * s, 5 * s);
  ctx.fillStyle = B.col; ctx.fillRect(x + 5.5 * s, y + 1.5 * s, 1.6 * s, 3.5 * s); ctx.fillRect(x + 8 * s, y + 1.5 * s, 1.6 * s, 3 * s);
  ctx.restore();
}
{
  // (B13, 2026-11-27: an entry in the 'mastery' damage bonus table, combat.js dmgBonusAdd; it runs before the Monster Book's, as before)
  dmgBonusAdd('mastery', (world, att, def, opts) => {
    const G = window.GAME, p = world && world.player;
    if (G && G.world === world && p && opts && opts.base) {
      const n = dojoBeltN(G.profile);
      if (n && att === p && def && !def.ally) opts = { ...opts, base: opts.base * (1 + n * 0.02) };
      else if (n >= 5 && def === p && att && att !== p) opts = { ...opts, base: opts.base * 0.95 };
    }
    return opts;
  });
  const e = endDojoFight;   // a new belt: say so
  endDojoFight = (game, w, won) => {
    const n0 = dojoBeltN(game.profile), r = e(game, w, won), n1 = dojoBeltN(game.profile);
    if (n1 > n0) game.toast(`New belt: ${DOJO_BELTS[n1 - 1].name}! ${dojoBeltText(n1)}`, DOJO_LESSON.col);
    return r;
  };
}

// THE DOJO ROAD: a scroll of all five masters. Read it at the shrine in any dojo hall (Enter), or from a master's board.
function dojoRoadMenu() { return { type: 'dojoroad', cur: 0, scroll: 0 }; }
function dojoRoadRows(pr) {
  return DOJOS.map((Dj, i) => {
    const won = dojoBeaten(pr, i), open = i === 0 || dojoBeaten(pr, i - 1), lvOk = (pr.lv || 1) >= Dj.lv, T2 = dojoTwist(i), B = DOJO_BELTS[i];
    const sub = won ? `Beaten · today's lesson: ${T2.name}${dojoLessonDone(pr, i) ? ' (learned)' : ` (${DOJO_LESSON.seals(i)} seal${i ? 's' : ''})`}`
      : !open ? `Beat ${DOJOS[i - 1].label} first` : lvOk ? `Waiting for you · ${i === 0 ? 'teaches the Spirit Cannon' : i === DOJO_KI ? 'teaches KI' : 'pays gold and a card'}` : `Waiting for you at level ${Dj.lv} (you are ${pr.lv || 1})`;
    return { name: `${Dj.label}  ·  ${Dj.town}`, sub, col: won ? '#f4ecd8' : open ? '#ffe9a8' : '#a8a0b8', dim: !won && !open,
      right: won ? `${B.name} belt` : open ? (lvOk ? 'NEXT' : `Lv ${Dj.lv}`) : '—', rightCol: won ? B.col : open ? '#ff9a6a' : '#9a917c',
      draw: (x, y) => { if (won) drawBeltChip(B, x - 7.5, y); else { ctx.strokeStyle = open ? '#ffd27a' : '#6a6070'; ctx.lineWidth = 1; ctx.strokeRect(x - 7.5, y - 2, 15, 4); } } };
  });
}
function updateDojoRoad(game, m) { const nav = panelNav(m, DOJOS.length, 0); if (nav.back || nav.ok) game.closeMenu(); }
function drawDojoRoad(game, m, now) {
  const pr = game.profile, n = dojoBeltN(pr), B = dojoBeltOf(pr);
  panelMenu(m, { title: 'THE DOJO ROAD', rows: dojoRoadRows(pr), info: B ? `Your belt: ${B.name} · ${dojoBeltText(n)} · Dojo Seals: ${pr.dojoSeals || 0}` : 'Beat the Hearthvale Dojo Master for your first belt',
    keys: '↑↓ look · Enter or Esc close' }, now);
}
// at the shrine: a soft prompt, and Enter reads the scroll (only between matches)
const DOJO_SHRINE = { reach: 30, dy: 30 };   // (the shrine stands at the hall's middle, at the foot of the back wall: dojo.js buildDojoHall)
const dojoShrineAt = w => { const M = w.door && MAPS[w.door.key]; return { x: M ? M.w * T / 2 : 0, y: 3 * T + DOJO_SHRINE.dy }; };
const dojoShrineNear = w => { const p = w.player, S = dojoShrineAt(w); return w.dojoRoom && !w.dojo && p && Math.hypot(p.x - S.x, p.y - S.y - 8) < DOJO_SHRINE.reach; };
{
  const t = dojoTick;
  dojoTick = (game, w, dt) => {
    if (w.dojoRoom && !game.menu && dojoShrineNear(w) && hit('Enter')) { consume('Enter'); game.openMenu(dojoRoadMenu()); return; }
    return t(game, w, dt);
  };
  const dr = drawDojoRing;
  drawDojoRing = (w, now) => {
    const r = dr(w, now);
    if (w.dojoRoom && !w.dojo && dojoShrineNear(w)) { const p = w.player; text('Enter: read the Dojo Road', Math.round(p.x), Math.round(p.y) + 12, '#ffe9a8', 6); }   // (under your feet, clear of the hero)
    return r;
  };
}

// MASTER'S TEA: after any win in a dojo, the master pours you a cup of their own tea. It is its own small buff for 10 minutes,
// next to your meal and snack (it never replaces them), and shows in the buff list. Each master brews a different one.
// pr.tea = { i: which master, ms }.
const DOJO_TEAS = [
  { name: 'Barley Tea', note: 'toasty and plain, like Hearthvale', dur: 600000, hp: 0.06, regen: 0.003 },
  { name: 'Moss Green Tea', note: 'grassy and steady', dur: 600000, hp: 0.1, armor: 3 },
  { name: 'Dusk Jasmine', note: 'light on the feet', dur: 600000, crit: 6, speed: 1.06 },
  { name: 'Iron Pot Oolong', note: 'dark and sturdy', dur: 600000, atk: 0.08, guard: 0.95 },
  { name: 'Frost Pearl Tea', note: 'cold-clear and bright', dur: 600000, spell: 1.12, mpr: 1.4 },
  { name: 'Date Palm Tea', note: 'sweet, slow and patient, like the oasis', dur: 600000, hp: 0.08, atk: 0.06 },   // (the Sand Sage, Mirage Springs)
];
const dojoTeaOn = pr => pr && pr.tea && pr.tea.ms > 0 && DOJO_TEAS[pr.tea.i] ? DOJO_TEAS[pr.tea.i] : null;
{
  const ff = foodFx;   // the tea's numbers join the food's (multipliers multiply, bonuses add)
  foodFx = pr => {
    const F = ff(pr), Tea = dojoTeaOn(pr); if (!Tea) return F;
    const out = { ...(F || {}) };
    for (const [k, v] of Object.entries(Tea)) { if (typeof v !== 'number' || k === 'dur') continue; out[k] = FX_MUL.includes(k) ? (out[k] || 1) * v : (out[k] || 0) + v; }
    return out;
  };
  const mt = mealTick;
  mealTick = (game, w, dt) => {
    const pr = game.profile, B = pr && pr.tea;
    if (B) { if (w.player && !w.player.dead) B.ms -= dt; if (B.ms <= 0) { pr.tea = null; game.toast(`${(DOJO_TEAS[B.i] || {}).name || 'Tea'} wore off`, '#c9c1a8'); game.refreshPlayer(); } }
    return mt(game, w, dt);
  };
  const at = BUFFS.findIndex(b => b.bad);
  BUFFS.splice(at < 0 ? BUFFS.length : at, 0, { key: 'tea', name: pr => (DOJO_TEAS[pr.tea.i] || {}).name || 'Tea', mark: '♨', col: '#c8e8a0',
    get: (a, pr) => dojoTeaOn(pr) ? pr.tea.ms : 0, max: pr => (DOJO_TEAS[pr.tea.i] || {}).dur });
  const e = endDojoFight;
  endDojoFight = (game, w, won) => {
    const I = DOJOS.indexOf(dojoOf(w)), r = e(game, w, won);
    if (!won || I < 0) return r;
    const Tea = DOJO_TEAS[I], pr = game.profile; pr.tea = { i: I, ms: Tea.dur }; game.refreshPlayer(); game.save();
    const m = game.menu, say = `Sit a moment before you go. Here: ${Tea.name}, ${Tea.note}.`;
    if (m && m.type === 'dialog') m.pages = [...(m.pages || []), say];
    game.toast(`Master's Tea: ${Tea.name} for ${Math.round(Tea.dur / 60000)} min · ${mealText(Tea)}`, '#c8e8a0');
    const p = w.player; if (p) for (let k = 0; k < 6; k++) w.particles.push({ x: p.x + rand(-4, 4), y: p.y - 20, vx: rand(-6, 6), vy: rand(-26, -14), t: k * 90, life: 900, col: 'rgba(240,240,232,0.7)', size: 2 });   // a little steam
    return r;
  };
}

;
// ==== js/journal.js ====
'use strict';
// JOURNAL in the pause menu: UNLOCKS (unlocks.js), ALBUM (photo.js) and GUIDE (sessionrecap.js) were three options of their own,
// and with eight the buttons grew cramped. They now sit in one JOURNAL list. Each still opens its own screen exactly as before
// (by m.view), and closing that screen comes back to the Journal; Esc there goes back to the pause menu.
const JOURNAL = [
  { id: 'unlocks', title: 'UNLOCKS', sub: "What's open, and what comes next", col: '#ffe08a' },
  { id: 'album', title: 'ALBUM', sub: 'Your photos (F2 takes one)', col: '#ffd0e8' },
  { id: 'guide', title: 'GUIDE', sub: 'Every system explained, in a new tab', col: '#b8e0a0' },
];
// A9 (2026-11-27): pause rows are placed and found BY ID, with guards, not by findIndex's -1 (splice(-1) put a row before the
// last one, PAUSE_BTN(-1) is a box above the list). pauseRowIdx(id): its place, or -1 when absent or hidden (endgaterows.js).
// pauseRowAdd(row, where): where is one place or a list tried in order ({ after: id }, { before: id }, { at: index });
// when none is found it goes before the last row, as before. A row whose id is already there is not added twice.
const pauseRowIdx = id => PAUSE_OPTS.findIndex(o => o && o.id === id);
function pauseRowAdd(row, where) {
  if (!row || pauseRowIdx(row.id) >= 0) return pauseRowIdx(row && row.id);
  let i = -1;
  for (const W of [].concat(where || [])) {
    if (!W) continue;
    if (W.after != null) { const a = pauseRowIdx(W.after); if (a >= 0) { i = a + 1; break; } }
    else if (W.before != null) { const b = pauseRowIdx(W.before); if (b >= 0) { i = b; break; } }
    else if (typeof W.at === 'number' && W.at >= 0) { i = W.at; break; }
  }
  if (i < 0) i = Math.max(0, PAUSE_OPTS.length - 1);
  i = Math.min(i, PAUSE_OPTS.length);
  PAUSE_OPTS.splice(i, 0, row); return i;
}
{
  const at = pauseRowIdx('unlocks');
  for (const id of ['unlocks', 'album', 'guide']) { const i = pauseRowIdx(id); if (i >= 0) PAUSE_OPTS.splice(i, 1); }
  pauseRowAdd({ id: 'journal', title: 'JOURNAL', sub: 'Log, diary, story, monsters, fish, titles, sets and more', col: '#ffe9a8' }, [{ at }, { before: 'hub' }]);
}
// I4 (batch 5, 2026-11-27): this list is now the Journal's first tab, OVERVIEW (journalhub.js draws the tab bar over it).
// Rows are 30 px apart and scroll past JNL_ROWS, so more rows fit (jnlAddRow below).
const JNL_ROWS = 9, JNL_TOP = 54;
const journalBtn = i => ({ x: VW / 2 - 140, y: JNL_TOP + i * 30, w: 280, h: 26 });
// jnlAddRow(row): another file adds an OVERVIEW row (an explainer, a record page). row = { id, title, sub, col, open(game, m) }:
// open runs when the row is picked (it may set m.view to its own page, or open a menu). The row goes before GUIDE, which stays
// last; an id already there is not added twice. Returns the row's place.
function jnlAddRow(row) {
  if (!row || !row.id || JOURNAL.some(o => o.id === row.id)) return JOURNAL.findIndex(o => row && o.id === row.id);
  const r = { col: '#e8e2cf', sub: '', ...row, title: row.title || String(row.id).toUpperCase() }, g = JOURNAL.findIndex(o => o.id === 'guide');
  const i = g >= 0 ? g : JOURNAL.length; JOURNAL.splice(i, 0, r); return i;
}
function journalOpen(game, m, id) {
  const row = JOURNAL.find(o => o.id === id);
  if (row && typeof row.open === 'function') { m.t = 0; row.open(game, m); return; }
  m.fromJournal = true; m.t = 0;
  if (id === 'unlocks') m.view = 'unlocks';
  else if (id === 'album') {
    m.view = 'album'; m.pick = 0; m.big = false; m.album = null;
    fetch('photo/list').then(r => (r.ok ? r.json() : [])).then(l => { m.album = Array.isArray(l) ? l : []; if (!m.album.length) m.pick = -1; }).catch(() => { m.album = []; m.pick = -1; });
  } else if (id === 'guide') { m.fromJournal = false; try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); }
}
{
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view === 'journal') {
      m.t += dt; const k = navInput(), n = JOURNAL.length; m.jcur = Math.min(m.jcur || 0, n - 1);
      if (k.u) m.jcur = (m.jcur + n - 1) % n; if (k.d) m.jcur = (m.jcur + 1) % n;
      m.jtop = clamp(m.jtop || 0, Math.max(0, m.jcur - JNL_ROWS + 1), m.jcur);
      for (let v = 0; v < Math.min(n, JNL_ROWS); v++) { const i = m.jtop + v, B = journalBtn(v); if (i < n && clicked(B.x, B.y, B.w, B.h)) { if (m.jcur === i) k.ok = true; m.jcur = i; } }
      if (k.back && m.t > 120) { m.view = null; m.t = 0; return; }
      if (k.ok && m.t > 120) journalOpen(game, m, JOURNAL[m.jcur].id);
      return;
    }
    const was = m.view, r = (() => {
      // (JOURNAL picked in the pause menu)
      if (!m.view) {
        const i = pauseRowIdx('journal');
        if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if (m.cur === i && (k.ok || clicked(B.x, B.y, B.w, B.h))) { m.view = 'journal'; m.t = 0; return true; } }
      }
      return up(game, m, dt);
    })();
    if (r !== true && m.fromJournal && (was === 'unlocks' || was === 'album') && !m.view && game.menu === m) { m.view = 'journal'; m.t = 0; m.fromJournal = false; }   // (closing a Journal screen comes back here)
    return r === true ? undefined : r;
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    dp(game, m, now);
    if (m.view !== 'journal') return;
    const n = JOURNAL.length, vis = Math.min(n, JNL_ROWS), top = m.jtop || 0, W = 320, x = VW / 2 - W / 2, y = 24, H = JNL_TOP - y + vis * 30 + 18;
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('JOURNAL', VW / 2, y + 15, 12, { spacing: 3 });
    for (let v = 0; v < vis; v++) {
      const i = top + v, o = JOURNAL[i]; if (!o) break;
      const B = journalBtn(v), sel = i === (m.jcur || 0);
      ctx.save(); if (sel) { ctx.shadowColor = o.col; ctx.shadowBlur = 8 * RES; }
      panel(B.x, B.y, B.w, B.h, sel ? o.col : 'rgba(201,168,90,0.55)', sel ? 'rgba(62,41,26,0.95)' : 'rgba(30,20,13,0.9)'); ctx.restore();
      if (sel) { ctx.fillStyle = o.col; ctx.fillRect(B.x + 1, B.y + 1, 3, B.h - 2); }
      text(o.title, B.x + 14, B.y + 9, sel ? o.col : '#e8e2cf', 9, 'left');
      text(o.sub, B.x + 14, B.y + 19, '#d0c8dc', 7, 'left');
    }
    if (n > vis) text(`${top + 1}–${top + vis} of ${n}`, x + W - 12, y + 15, '#b8ae96', 7, 'right');
    text('↑↓ choose · Enter: open · Q / E: Journal tabs · Esc: back', VW / 2, y + H - 8, '#b8ae96', 7);
  };
}
// NEW IN ZENONIA: a returning hero (more than 10 minutes played) gets one card, once, about what arrived since: photos and the
// album, the bed, the diary, the Journal. A brand-new hero skips it (they meet each thing as they go). Bump NEWS_V for the next set.
const NEWS_V = 1, NEWS_CARD = { head: 'NEW IN ZENONIA', title: 'Things to try tonight', show: 12000, lines: [
  'F2 takes a photo of the world · Esc ▸ JOURNAL ▸ ALBUM shows them',
  'Sleep in your bed at home to end the night: rested EXP grows faster',
  'On the title, D opens your diary of past sessions',
] };
function newsTick(game) {
  const pr = game.profile, w = game.world;
  if (!pr || (pr.newsSeen || 0) >= NEWS_V || !w || game.menu || game.goalCard || game.unlockCard || game.levelFx || game.welcomeRead !== pr) return;
  if (game.net && game.net.role === 'guest') return;
  if ((pr.playMs || 0) < 600000) { pr.newsSeen = NEWS_V; return; }   // (a new hero: nothing is "new" yet)
  if (!w.overworld || w.interior) return;   // (out in the open, where the card has room)
  pr.newsSeen = NEWS_V; game.goalCard = { at: performance.now(), ...NEWS_CARD, lines: NEWS_CARD.lines.slice() }; game.save();
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => { if (window.GAME) try { newsTick(GAME); } catch (e) {} return uw(dt); };
}

;
// ==== js/ascension.js ====
'use strict';
// ASCENSION (2026-11-26, end-game step 1; the user: "let's work on end game content ... let's start"). Past level 99 EXP keeps
// filling the bar: every expNeed(99) of it is an ASCENSION LEVEL, with no cap, and each one gives a point to spend on a small
// lasting bonus (ASC.bonus). Calm by design: nothing is lost, points wait, and they can be moved later (free reset, here).
// pr.asc = { lv, pts, b: { id: points } }. At level 99 pr.exp holds the progress to the next Ascension level, so the HUD's EXP
// line simply keeps filling. The screen opens from the pause menu (ASCENSION), and from a click on the HUD's level badge.
const ASC = { col: '#ffd86a',
  need: () => expNeed(MAX_LV),
  bonus: [   // per point: hp / mp / atk in % of the total, crit and def flat, spd flat
    { id: 'vigor', name: 'Vigor', per: 1, unit: '% max HP', apply: (st, n) => { st.hp = Math.round(st.hp * (1 + n / 100)); } },
    { id: 'might', name: 'Might', per: 1, unit: '% attack', apply: (st, n) => { st.atk = Math.round(st.atk * (1 + n / 100) * 10) / 10; } },
    { id: 'focus', name: 'Focus', per: 1, unit: '% max MP', apply: (st, n) => { st.mp = Math.round(st.mp * (1 + n / 100)); } },
    { id: 'aim', name: 'Keen Eye', per: 0.25, unit: '% critical', apply: (st, n) => { st.crit = (st.crit || 0) + n * 0.25; } },
    { id: 'guard', name: 'Iron Skin', per: 0.5, unit: ' defence', apply: (st, n) => { st.def = (st.def || 0) + n * 0.5; } },
    { id: 'spell', name: 'Arcana', per: 1, unit: '% spell power', apply: (st, n) => { st.spellAmp = (st.spellAmp || 0) + n; } },
  ] };
const ascOf = pr => { const A = pr.asc = pr.asc || { lv: 0, pts: 0, b: {} }; A.b = A.b || {}; return A; };
// the bonuses, on top of everything else (defs.js profileStats)
{ const base = profileStats; profileStats = pr => { const st = base(pr); if (pr && pr.asc) for (const B of ASC.bonus) { const n = (pr.asc.b || {})[B.id] || 0; if (n) B.apply(st, n); } return st; }; }
// (2026-12-27: past level 101 each new level gives an Ascension point too, so climbing on to 150, 200 and 250 costs nobody theirs)
function ascLevels(game, ups) {
  const pr = game.profile, n = Math.min(ups, (pr.lv || 1) - MAX_LV); if (!(n > 0)) return; const A = ascOf(pr); A.lv += n; A.pts += n;
  game.toast(`+${n} Ascension point${n > 1 ? 's' : ''} (pause menu: ASCENSION)`, ASC.col);
}
// EXP past the limit
function ascGain(game, n) {
  const pr = game.profile, A = ascOf(pr), need = ASC.need(); pr.exp = (pr.exp || 0) + n; let ups = 0;
  while (pr.exp >= need) { pr.exp -= need; A.lv++; A.pts++; ups++; }
  if (!ups) return;
  const p = game.world && game.world.player;
  game.toast(`ASCENSION ${A.lv}! +${ups} point${ups > 1 ? 's' : ''} to spend (pause menu: ASCENSION)`, ASC.col);
  if (p && game.world) { const w = game.world; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 120, col: k ? '#fff6c8' : ASC.col }); floatText(w, p.x, p.y - 56, `ASCENSION ${A.lv}`, ASC.col, 12); if (typeof vfxAt === 'function') { const f = vfxAt('xf_stars', p.x, p.y - 16, 1); if (f) w.fx.push(f); } }
  game.save();
}
{ let wrapped = false; (function wait() {
  const g = window.GAME; if (!g || !g.gainExp) { setTimeout(wait, 200); return; } if (wrapped) return; wrapped = true;
  const ge = g.gainExp.bind(g);
  g.gainExp = (n, ...a) => {
    const pr = g.profile; if (!pr || (pr.lv || 1) < lvCap(pr)) return ge(n, ...a);
    const meal = g.world && g.world.player && g.world.player.meal; if (meal && meal.exp) n = Math.round(n * meal.exp);
    if (typeof partnerExp === 'function') partnerExp(g, n);
    ascGain(g, n);
  };
})(); }
// ---- the screen
function ascMenu() { return { type: 'asc', cur: 0, scroll: 0 }; }
function ascRows(game) {
  const A = ascOf(game.profile);
  const rows = ASC.bonus.map(B => { const n = A.b[B.id] || 0; return { name: `${B.name}  ·  ${n} point${n === 1 ? '' : 's'}`, sub: `+${B.per}${B.unit} a point  ·  now +${+(n * B.per).toFixed(2)}${B.unit}`, right: A.pts ? '+1' : '', rightCol: ASC.col, col: '#f4ecd8', B }; });
  const spent = Object.values(A.b).reduce((s, v) => s + v, 0);
  rows.push({ name: 'Take all points back', sub: spent ? `free: ${spent} point${spent > 1 ? 's' : ''} come back to spend again` : 'nothing spent yet', right: spent ? 'RESET' : '', rightCol: '#ffb88a', col: '#e8d2a0', reset: true });
  return rows;
}
function updateAscMenu(game, m) {
  const rows = ascRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const r = rows[m.cur], pr = game.profile, A = ascOf(pr); if (!r) return;
  if (r.reset) { const s = Object.values(A.b).reduce((a, v) => a + v, 0); if (!s) return; A.pts += s; A.b = {}; game.toast(`${s} Ascension point${s > 1 ? 's' : ''} back to spend`, '#ffe9a8'); }
  else { if (!A.pts) { game.toast(!A.lv && lvPeak(pr) < MAX_LV ? `Ascension opens at level ${MAX_LV}` : 'No points yet: the next Ascension level brings one', '#c9c1a8'); return; } A.pts--; A.b[r.B.id] = (A.b[r.B.id] || 0) + 1; game.toast(`${r.B.name} +${r.B.per}${r.B.unit}`, ASC.col); }
  if (game.refreshPlayer) game.refreshPlayer(); game.save();
}
function drawAscMenu(game, m, now) {
  const pr = game.profile, A = ascOf(pr), pct = (pr.lv || 1) >= lvCap(pr) ? Math.floor((pr.exp || 0) / ASC.need() * 100) : 0;
  panelMenu(m, { title: 'ASCENSION', rows: ascRows(game),
    info: !A.lv && lvPeak(pr) < MAX_LV ? `Opens at level ${MAX_LV}: then every bar of EXP is an Ascension level and a point` : (pr.lv || 1) < lvCap(pr) ? `Ascension ${A.lv}  ·  ${A.pts} point${A.pts === 1 ? '' : 's'} to spend  ·  a point for every level past ${MAX_LV}` : `Ascension ${A.lv}  ·  ${A.pts} point${A.pts === 1 ? '' : 's'} to spend  ·  next level ${pct}%`,
    keys: '↑↓ choose · Enter: spend a point · Esc: close' }, now);
}
// the pause menu: ASCENSION, under the journal
// (batch 5, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx, like heart.js and rank.js; the
// old findIndex could return -1, which put the row in the wrong place and pressed a box above the list; a hidden row is never pressed)
{ pauseRowAdd({ id: 'ascension', title: 'ASCENSION', sub: `Past level ${MAX_LV}: lasting bonuses for every bar of EXP`, col: ASC.col }, { after: 'journal' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('ascension');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(ascMenu()); return; } } }
    return up(game, m, dt);
  }; }
// the HUD: "A n" beside the level once you ascend, and the badge glows while a point waits

;
// ==== js/weeklyraid.js ====
'use strict';
// END GAME, STEP 2 (2026-11-26): THE WEEKLY RAID CHALLENGE and THE RAID SHOP, both on the Raid Herald's board.
//   CHALLENGE  each week one raid boss you have reached comes back with a TWIST (WR.twists). Clearing it pays RAID MARKS: the
//              week's first clear 12, a new best time this week +3, any other clear 2. Your best time this week and your best
//              ever for that boss + twist stay on its row. Calm: no streak, no timer to miss; a new one every week.
//   SHOP       Raid Marks buy a Soul Shard (+100 kills for the level card in your level slot), an Ascension Tome (+1 Ascension
//              point, once a week), the card of a raid boss you have beaten, summon coins or gold.
// pr.wraid = { wk, cleared, best, bestEver: { 'boss:twist': ms }, tome }, pr.marks = Raid Marks.
const WR = { col: '#ffb86a', first: 12, again: 2, newBest: 3,
  twists: [
    { id: 'rage', name: 'Swift Rage', d: 'it enrages at 2 minutes, not 4', apply: (w, m) => { w.rift.t = 120000; } },
    { id: 'iron', name: 'Iron Hide', d: 'half as much health again', apply: (w, m) => { m.maxHp = m.hp = Math.round(m.maxHp * 1.5); } },
    { id: 'fury', name: 'Fury', d: 'its blows hit 40% harder', apply: (w, m) => { m.atk *= 1.4; } },
    { id: 'swarm', name: 'Swarm', d: 'claws crawl out every 12 seconds', apply: (w, m) => { w.rift.addT = 12000; } },
    { id: 'glass', name: 'Glass Cannon', d: 'less health, but its blows hit 80% harder', apply: (w, m) => { m.maxHp = m.hp = Math.round(m.maxHp * 0.7); m.atk *= 1.8; } },
  ],
  shop: [
    { id: 'shard', name: 'Soul Shard', d: '+100 kills for the level card in your level slot', cost: 8 },
    { id: 'tome', name: 'Ascension Tome', d: `+1 Ascension point (level ${MAX_LV}; one a week)`, cost: 30 },
    { id: 'card', name: 'Raid Card', d: 'the SSS card of a raid boss you have beaten', cost: 20 },
    { id: 'coins', name: 'Summon Coins ×5', d: 'five summon coins', cost: 5 },
    { id: 'gold', name: 'Gold ×20,000', d: 'twenty thousand gold', cost: 3 },
  ] };
const wrWeek = () => Math.floor((dayNo() + 3) / 7);   // (weeks turn on Monday)
// (2026-11-30: S.hfrag, the Raid Shop's one Hollow Fragment a week (altar.js), is cleared each Monday too; it never was, so one buy blocked it for good)
function wrState(pr) { const S = pr.wraid = pr.wraid || {}; if (S.wk !== wrWeek()) { S.wk = wrWeek(); S.cleared = 0; S.best = 0; S.tome = false; S.hfrag = false; } S.bestEver = S.bestEver || {}; return S; }
// this week's boss (one you have reached, by level; never the secret one) and twist
function wrChallenge(pr) {
  const open = RAIDS.filter(R => !R.secret && (pr.lv || 1) >= R.lv), pool = open.length ? open : [RAIDS[0]], k = wrWeek();
  return { R: pool[(k * 7) % pool.length], T: WR.twists[(k * 3) % WR.twists.length] };
}
const wrTime = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
// the board: the challenge first, the shop second, then the raids as before
{ const base = raidRows; raidRows = game => {
  const pr = game.profile, rows = base(game), C = wrChallenge(pr), S = wrState(pr), key = C.R.id + ':' + C.T.id, ever = S.bestEver[key];
  const ch = { card: { sp: C.R.sp, tier: 9 }, name: `WEEKLY · ${C.R.name}: ${C.T.name}`, col: WR.col, right: (pr.lv || 1) >= C.R.lv ? 'ENTER' : '🔒', rightCol: WR.col,
    sub: `${C.T.d} · ${S.cleared ? `cleared ×${S.cleared}, best this week ${wrTime(S.best)}` : `first clear: ${WR.first} Raid Marks`}${ever ? ` · best ever ${wrTime(ever)}` : ''}`,
    R: { ...C.R, weekly: C.T.id } };
  const shop = { name: `RAID SHOP · ${pr.marks || 0} Raid Marks`, sub: 'Soul Shards, Ascension Tomes, raid cards, coins and gold', col: '#ffe9a8', right: 'OPEN', rightCol: '#ffe9a8', R: { id: '_shop', lv: 1, shop: true, name: 'Raid Shop' } };
  return [ch, shop, ...rows];
}; }
// entering: the shop row opens the shop; the challenge row enters the raid with its twist
{ const base = enterRaid; enterRaid = (game, R) => {
  if (R && R.shop) { game.openMenu(wrShopMenu()); return; }
  base(game, R);
  const T = R && R.weekly && WR.twists.find(t => t.id === R.weekly), w = game.world;
  if (T && w && w.rift && w.raidBoss) { T.apply(w, w.raidBoss); w.rift.weekly = T.id; game.toast(`WEEKLY CHALLENGE · ${T.name}: ${T.d}`, WR.col); }
}; }
// the swarm keeps its quicker claws
{ const base = raidTick; raidTick = (game, w, dt) => { const Rf = w.rift; if (Rf && Rf.weekly === 'swarm' && Rf.addT > 12000) Rf.addT = 12000; return base(game, w, dt); }; }
// the pay: Raid Marks for a challenge clear
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R); if (!w.rift || !w.rift.weekly) return r;
  const pr = game.profile, S = wrState(pr), ms = performance.now() - w.rift.start, key = R.id + ':' + w.rift.weekly;
  let marks = S.cleared ? WR.again : WR.first; const best = !S.best || ms < S.best; if (best && S.cleared) marks += WR.newBest;
  S.cleared++; if (best) S.best = ms; if (!S.bestEver[key] || ms < S.bestEver[key]) S.bestEver[key] = ms;
  pr.marks = (pr.marks || 0) + marks;
  game.toast(`WEEKLY CHALLENGE cleared in ${wrTime(ms)}${best && S.cleared > 1 ? ' (new best!)' : ''}: +${marks} Raid Marks (${pr.marks})`, WR.col); game.save();
  return r;
}; }
// ---- the shop
function wrShopMenu() { return { type: 'wrshop', cur: 0, scroll: 0 }; }
function wrShopRows(game) {
  const pr = game.profile, S = wrState(pr);
  return WR.shop.map(I => ({ name: `${I.name}`, sub: `${I.d}${I.id === 'tome' && S.tome ? ' · bought this week' : ''}`, right: `${I.cost} ✦`, rightCol: (pr.marks || 0) >= I.cost ? WR.col : '#7a7080', col: '#f4ecd8', I }));
}
function updateWrShop(game, m) {
  const rows = wrShopRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); game.openMenu(raidMenu()); return; } if (!nav.ok) return;
  const pr = game.profile, I = rows[m.cur] && rows[m.cur].I, S = wrState(pr); if (!I) return;
  if ((pr.marks || 0) < I.cost) { game.toast(`${I.name} costs ${I.cost} Raid Marks: you have ${pr.marks || 0}`, '#ff9a7a'); return; }
  let ok = true;
  if (I.id === 'shard') { const c = typeof lvCard === 'function' && lvCard(pr); if (!c) { game.toast('Put a level card in your level slot first', '#ff9a7a'); return; }
    const H = c.hl; H.k = (H.k || 0) + 100; while (H.k >= HSOUL.need(H.lv || 1)) { H.k -= HSOUL.need(H.lv || 1); H.lv = (H.lv || 1) + 1; c.tier = hsoulTier(H.lv); if (typeof hsoulLevelUp === 'function') hsoulLevelUp(game, game.world, c); } }
  else if (I.id === 'tome') { if ((pr.lv || 1) < MAX_LV) { game.toast(`Ascension opens at level ${MAX_LV}`, '#ff9a7a'); return; } if (S.tome) { game.toast('One Ascension Tome a week: the next comes on Monday', '#ff9a7a'); return; } const A = ascOf(pr); A.pts++; S.tome = true; }
  else if (I.id === 'card') { const won = RAIDS.filter(R => !R.secret && ((raidState(pr)[R.id] || {}).clears || 0) > 0); if (!won.length) { game.toast('Beat a raid boss first', '#ff9a7a'); return; } game.pickup({ kind: 'card', item: makeCard(pick(won).sp, 8), force: true }); }
  else if (I.id === 'coins') { for (let n = 0; n < 5; n++) pickCoin(game); }
  else if (I.id === 'gold') pr.gold = (pr.gold || 0) + 20000;
  if (!ok) return;
  pr.marks -= I.cost; game.toast(`Bought ${I.name} (${pr.marks} Raid Marks left)`, WR.col); game.save();
}
function drawWrShop(game, m, now) {
  panelMenu(m, { title: 'RAID SHOP', rows: wrShopRows(game), info: `${game.profile.marks || 0} Raid Marks · earned from the weekly challenge on the Raid Herald's board`, keys: '↑↓ choose · Enter: buy · Esc: back' }, now);
}

;
// ==== js/twilight.js ====
'use strict';
// END GAME, STEP 3 (2026-11-26): THE TWILIGHT GODDESS, the last secret raid. She appears on the Raid Herald's board once you hold
// BOTH goddess level cards (the Fallen and the Holy Goddess, hollowsoul.js). She is the goddess merchants' winged lady (Seraphine,
// goddess.js) as a raid boss: she fights first FALLEN (the dark recolour, hsEvilBank), and at half health turns to her LIGHT
// (Hikari's own white and gold) with a flash, healing a little and quickening. Beating her the first time gives the third level
// card, the TWILIGHT GODDESS (both forms at once: her spell is Hollow Eclipse, then Radiant Eclipse), and the Mythic title
// Twilight's Keeper; later clears pay like any raid.
const TW = { sp: 'gdss', id: 'goddess', col: '#ffc8f0', phase2: 0.5, heal: 0.2, haste: 1.6 };
// her raid: lv 99, tougher than the Hollow Sage; secret 'both' (see raidSecretOpen below)
RAIDS.push({ id: TW.id, sp: TW.sp, name: 'The Twilight Goddess', lv: 99, el: 'holy', tint: '#2a1a30', col: TW.col, h: 40, scale: 2.4, hp: 130, atk: 0.14, secret: 'both' });
SPECIES[TW.sp] = { name: 'The Twilight Goddess', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'last', trait: 'Twilight',
  spell: { n: 'Twilight Fall', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, mp: 45, cd: 14000, always: true, d: 'Light and dark fall together on your foe', short: 'Twilight Fall: light and dark fall together.' } };
// her picture: a monster bank built from the goddess sprite (two palettes: fallen, then light), once both are ready
function twBank() {
  if (D.monsters[TW.sp]) return D.monsters[TW.sp];
  if (typeof GODDESS_ART === 'undefined' || typeof goddessBank !== 'function') return null;   // (goddess.js loads after this file)
  const L = goddessBank(8), F = hsEvilBank(); if (!L || !F) return null;
  IMGS['twilight:fallen'] = F.canvas; IMGS['twilight:light'] = L.canvas;
  const idle = L.anims.idle, walk = L.anims.walk || idle, anims = { idle, walk, attack: walk, hurt: idle, die: idle };
  const h = Math.max(...L.frames.filter(Boolean).map(r => r[3]));
  return (D.monsters[TW.sp] = { imgs: ['twilight:fallen', 'twilight:light'], frames: L.frames, anims, h });
}
setTimeout(function wait() { if (!twBank()) setTimeout(wait, 400); }, 400);
// the board: she opens once both goddess cards are yours (cards or Storage), and stays open
{ const base = raidSecretOpen; raidSecretOpen = (game, R) => {
  if (R.secret !== 'both') return base(game, R);
  const pr = game.profile, got = pr.raidSecret = pr.raidSecret || {}; if (got[R.id]) return true;
  if (typeof hsOwned !== 'function' || !hsOwned(pr, 'dark') || !hsOwned(pr, 'holy')) return false;
  got[R.id] = true; game.toast('A last name glows on the Herald\'s board: The Twilight Goddess', TW.col); game.save(); return true;
}; }
// entering: not before her picture is ready (a moment after the game loads)
{ const base = enterRaid; enterRaid = (game, R) => { if (R && R.id === TW.id && !twBank()) { game.toast('The Twilight Goddess is not ready yet: try again in a moment', TW.col); return; } const r = base(game, R); if (R && R.id === TW.id && game.world && game.world.raidBoss) game.world.raidBoss.pal = 0; return r; }; }   // (she starts fallen)
// the fight: fallen first, then her light at half health
{ const base = raidTick; raidTick = (game, w, dt) => {
  const Rf = w.rift, m = w.raidBoss;
  if (Rf && Rf.raid === TW.id && m && !m.dead && !Rf.twLight && m.hp <= m.maxHp * TW.phase2) {
    Rf.twLight = true; m.pal = 1; m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * TW.heal)); m.kitHaste = (m.kitHaste || 1) * TW.haste / RAID.haste;
    w.flash = { t: 0, dur: 900, col: '#fff6e0' }; w.shake = Math.max(w.shake || 0, 6);
    if (typeof vfxAt === 'function') for (const [k, s] of [['hh_implode', 1.4], ['xf_stars', 1.2]]) { const f = vfxAt(k, m.x, m.y - 20, s); if (f) w.fx.push(f); }
    floatText(w, m.x, m.y - 70, 'SHE REMEMBERS THE LIGHT', '#ffffff', 12);
    game.toast('The Twilight Goddess remembers the light: her wings turn white, and she quickens', TW.col);
  }
  return base(game, w, dt);
}; }
// the reward: the first clear gives the Twilight Goddess level card (once ever) instead of a plain card of her, and the title
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R); if (R.id !== TW.id) return r;
  const pr = game.profile; pr.cards = pr.cards.filter(c => c.hl || c.sp !== TW.sp);   // (her plain card from the usual haul: the level card stands in)
  if (!hsOwned(pr, 'twilight')) { game.pickup({ kind: 'card', item: makeHollowCard('twilight'), force: true }); game.toast('Where she stood, a card of both lights: the TWILIGHT GODDESS, a level card', TW.col); }
  game.save(); return r;
}; }
// THE TWILIGHT GODDESS level card: both forms; her spell casts Hollow Eclipse and then, a breath later, Radiant Eclipse
HS_NAMES.twilight = 'Twilight Goddess'; HS_SHORT.twilight = 'Twilight';
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl && c.hl.theme === 'twilight') { s.name = 'Twilight Eclipse'; s.twilight = true; s.mp = Math.round(s.mp * 1.3); } return s; }; }
{ const base = hollowSoulCast; hollowSoulCast = (world, a, sp, b, opts, tp) => {
  if (!sp.twilight) return base(world, a, sp, b, opts, tp);
  base(world, a, { ...sp, hholy: false }, b * 0.7, opts, tp);
  world.timers.push({ t: 900, fn: () => { if (!a.dead) base(world, a, { ...sp, hholy: true }, b * 0.7, opts, tp); } });
  world.spellName = { str: `TWILIGHT ECLIPSE · LV ${sp.hlv || 1}`, col: TW.col, t: 2400, team: a.team, big: true };
  return true;
}; }
// its portrait: the fallen goddess on the left half, the light one on the right
{ const base = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (!c || hsTheme(c) !== 'twilight') return base(F, P, cx, cy, rx, ry, k, now, c);
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, '#120a22'); g.addColorStop(0.5, '#3a2a5a'); g.addColorStop(1, '#5a5070');
  ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  for (const [holy, x0] of [[false, cx - rx], [true, cx]]) { ctx.save(); ctx.beginPath(); ctx.rect(x0, cy - ry, rx, ry * 2); ctx.clip(); hsGoddess(holy, cx, cy, rx, ry, now); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,240,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy - ry); ctx.lineTo(cx, cy + ry); ctx.stroke();
  ctx.restore();
}; }
// the HUD's level slot draws the plain goddess for a 'dark' or 'holy' card; the twilight one shows the fallen side (lvslot.js
// checks hsTheme === 'holy'), which is fine for a small slot
// THE TITLE: Twilight's Keeper (MYTHIC), for beating her
{ const t = { id: 'twilightkeeper', name: 'Twilight\'s Keeper', tier: 5, how: 'Beat the Twilight Goddess', prog: pr => [((raidState(pr)[TW.id] || {}).clears || 0) > 0 ? 1 : 0, 1] };
  TITLE_LIST.push(t); TITLE_BY[t.id] = t; TITLE_PASSIVES[t.id] = ['brutal', 'crit', 'hide', 'vamp', 'last', 'regen']; }

;
// ==== js/altar.js ====
'use strict';
// THE SOUL ALTAR (2026-11-26, level cards as end-game content, step 1; the user: "Yes, step 1"). A row on the Raid Herald's
// board opens it: every level card side by side, the ones you hold in their own frame, the others as a dark outline with how
// to get them and how close you are. ← → (or a click) picks a card; its full how-to is the line under the cards.
// Nothing here changes how a card is earned: it only shows the path (the later steps add fragments and the rest).
const SALT = { col: '#c9a8ff', month: 30 * 86400000, frag: { need: 30, cost: 15, col: '#b89cff' },
  order: ['dark', 'holy', 'thanks', 'twilight', 'star', 'moon'],
  short: { dark: 'Fallen', holy: 'Holy', thanks: 'Thank You!', twilight: 'Twilight', star: 'Star', moon: 'Moonwatch' } };
// (not drawn since 2026-12-30: no room; heart.js and puzzle.js still add to it) the short line under a small card (the full line is under the how-to, for the chosen card)
function saltShort(t, p, pr) {
  if (/yours|mailbox/.test(p.line)) return /yours/.test(p.line) ? 'yours' : 'in the mail';
  if (t === 'dark') return p.ready ? 'forge!' : p.open ? `${pr.hfrag || 0}/${SALT.frag.need}` : 'secret';
  if (t === 'holy') return p.line.replace('arrives in ', '');
  if (t === 'thanks') return (pr.story && pr.story.done) ? 'on its way' : 'story end';
  if (t === 'twilight') return p.line.replace(' steps', '');
  if (t === 'star') return lvPeak(pr) >= MAX_LV ? `Asc ${Math.min(10, (pr.asc && pr.asc.lv) || 0)}/10` : 'Lv ' + MAX_LV + '+';
  if (t === 'moon') return `${Math.min(8, pr.wrWeeks || 0)}/8 wks`;
  return p.line;
}
// the four paths: steps [done, label], a progress line, and a hint for a card whose path is still hidden
function soulAltarPaths(pr) {
  const own = t => typeof hsOwned === 'function' && hsOwned(pr, t), sec = pr.raidSecret || {}, clears = id => ((raidState(pr)[id] || {}).clears || 0);
  const out = {};
  { const open = !!sec.sage, n = clears('sage'), fr = pr.hfrag || 0, need = SALT.frag.need, ready = !own('dark') && fr >= need;
    out.dark = { open, how: `Velmoth, the Hollow Sage, sometimes leaves her behind; every clear without her leaves a Hollow Fragment, and ${need} forge her here`,
      hint: 'A secret raid holds her: own the Demon Lord’s card to find it',
      steps: [[open, 'Find the Hollow Sage'], [fr >= need || own('dark'), `Gather ${need} Hollow Fragments (${Math.min(fr, need)}/${need})`], [own('dark'), 'Forge her (or win her by luck)']],
      line: own('dark') ? 'yours' : open ? (ready ? 'ready to forge!' : `fragments ${fr} / ${need}`) : 'a name not yet on the board',
      f: own('dark') ? 1 : open ? Math.min(1, fr / need) : 0, ready }; }
  { const start = pr.hsStart, due = start ? saltHolyDue(start) : 0, total = start ? due - start : SALT.month, left = start ? Math.max(0, due - Date.now()) : total;
    const mailed = !!(pr.mailKeys || {}).holyGoddess, f = own('holy') || mailed ? 1 : 1 - left / total;
    out.holy = { open: true, how: 'By mail, one real month after your journey began: her card fills in as the days pass',
      steps: [[mailed || own('holy'), 'Her letter arrives'], [own('holy'), 'Take her from the mailbox']],
      line: own('holy') ? 'yours' : mailed ? 'waiting in your mailbox' : `arrives in ${saltLeft(left)}`, f, fill: !own('holy') }; }
  { const mailed = !!(pr.mailKeys || {})[typeof TY === 'object' && TY.key || 'thankyou'], end = !!(pr.story && pr.story.done);
    out.thanks = { open: true, how: 'Finish the story: once the Sun Sovereign falls, the Puddle Slime sends a letter of thanks',
      steps: [[end || mailed || own('thanks'), 'Fell the Sun Sovereign'], [mailed || own('thanks'), 'The letter arrives'], [own('thanks'), 'Take it from the mailbox']],
      line: own('thanks') ? 'yours' : mailed ? 'waiting in your mailbox' : end ? 'on its way' : 'after the story’s end', f: own('thanks') ? 1 : mailed ? 0.67 : end ? 0.33 : 0 }; }
  { const d = own('dark'), h = own('holy'), won = clears('goddess') > 0, n = (d ? 1 : 0) + (h ? 1 : 0) + (won ? 1 : 0);
    out.twilight = { open: d && h, how: 'Hold both goddesses, then beat the Twilight Goddess raid on this board',
      hint: 'Hold both goddess cards to call her',
      steps: [[d, 'Hold the Fallen Goddess'], [h, 'Hold the Holy Goddess'], [won, 'Beat the Twilight Goddess']],
      line: own('twilight') ? 'yours' : `${n} of 3 steps`, f: own('twilight') ? 1 : n / 3 }; }
  { const A = (pr.asc && pr.asc.lv) || 0, top = lvPeak(pr) >= MAX_LV, mailed = !!(pr.mailKeys || {}).starAscendant, o = own('star');
    out.star = { open: top || o, how: 'Climb to Ascension 10 (past the top level): a star comes down to you by letter',
      hint: `A path that starts past level ${MAX_LV}`,
      steps: [[top || o, `Reach level ${MAX_LV}`], [A >= 10 || mailed || o, `Ascension ${Math.min(A, 10)} / 10`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
      line: o ? 'yours' : mailed ? 'waiting in your mailbox' : top ? `Ascension ${A} / 10` : 'beyond the top level', f: o ? 1 : mailed ? 0.9 : top ? 0.1 + 0.8 * Math.min(1, A / 10) : 0 }; }
  { const n = pr.wrWeeks || 0, mailed = !!(pr.mailKeys || {}).moonWarden, o = own('moon');
    out.moon = { open: true, how: 'Clear the weekly raid challenge in 8 different weeks: the Warden writes to you',
      steps: [[n >= 8 || mailed || o, `Weeks cleared ${Math.min(n, 8)} / 8`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
      line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `weeks ${n} / 8`, f: o ? 1 : mailed ? 0.9 : 0.85 * Math.min(1, n / 8) }; }
  return out;
}
// the Holy Goddess's letter comes on the same day next month (hollowsoul.js hsHolyDue), and how long is left, in words
function saltHolyDue(start) { const d = new Date(start); d.setMonth(d.getMonth() + 1); return d.getTime(); }
function saltLeft(ms) {
  const h = Math.ceil(ms / 3600000), d = Math.ceil(ms / 86400000);
  return ms <= 0 ? 'a moment' : d >= 2 ? `${d} days` : h >= 2 ? `${h} hours` : `${Math.max(1, Math.ceil(ms / 60000))} min`;
}
// a card to draw: the one you hold, or a fresh one of that kind for the outline
function soulAltarCard(pr, t) {
  const all = [...(pr.cards || []), ...((pr.storage || {}).cards || [])], c = all.find(x => x && x.hl && hsTheme(x) === t);
  if (c) return { c, own: true };
  SALT.ghost = SALT.ghost || {}; return { c: SALT.ghost[t] || (SALT.ghost[t] = makeHollowCard(t)), own: false };
}
const soulAltarMenu = () => ({ type: 'soulaltar', cur: 0 });
// (2026-12-30: thirteen cards in one row left 25 px each and their names ran into each other: two rows now, each name with its own room)
const SALT_PER = () => Math.ceil(SALT.order.length / 2), SALT_PITCH = () => (PM.w - 20) / SALT_PER();
const SALT_BOX = i => { const n = SALT.order.length, per = SALT_PER(), r = Math.floor(i / per), row = r ? n - per : per, p = SALT_PITCH(); return { x: VW / 2 + (i % per - (row - 1) / 2) * p - 17, y: PM.y + 38 + r * 76, w: 34, h: 53 }; };
function updateSoulAltar(game, m) {
  const k = navInput();
  // I2 (batch 5): Esc goes back where the altar was opened from: the ∞ LEVEL tab (m.back), the shrine in town (m.shrine), or the Herald
  if (k.back) { game.closeMenu(); if (m.back) game.openMenu(m.back); else if (!m.shrine) game.openMenu(raidMenu()); return; }
  const N = SALT.order.length; if (k.l) m.cur = (m.cur + N - 1) % N; if (k.r) m.cur = (m.cur + 1) % N;
  if (k.u && m.cur >= SALT_PER()) m.cur -= SALT_PER(); else if (k.d && m.cur < SALT_PER()) m.cur = Math.min(N - 1, m.cur + SALT_PER());
  for (let i = 0; i < N; i++) { const B = SALT_BOX(i); if (clicked(B.x - 11, B.y - 2, B.w + 22, B.h + 21)) m.cur = i; }
  const pr = game.profile, F = SALT_FORGE;
  // I2 (batch 5, 2026-11-27): a card that is yours lives on the inventory's ∞ LEVEL tab: Enter (or its link) opens it there
  { const t = SALT.order[m.cur], L = SALT_LINK;
    if (hsOwned(pr, t) && typeof levelCardsMenu === 'function' && (k.ok || clicked(L.x, L.y, L.w, L.h))) { saltOpenLevel(game, m, t); return; } }
  if (SALT.order[m.cur] === 'dark' && soulAltarPaths(pr).dark.ready && (k.ok || clicked(F.x, F.y, F.w, F.h))) {
    pr.hfrag -= SALT.frag.need; game.pickup({ kind: 'card', item: makeHollowCard('dark'), force: true });
    game.toast('The fragments fold together into a card that has no rank: the FALLEN GODDESS', SALT.col); game.save();
  }
}
const SALT_FORGE = { x: VW / 2 - 60, y: PM.y + 250, w: 120, h: 20 };
// I2: the link to the ∞ LEVEL tab, where a level card that is yours is shown (its numbers, slot, sale and the Heart's web)
const SALT_LINK = { x: VW / 2 - 80, y: PM.y + 250, w: 160, h: 20 };
function saltOpenLevel(game, m, t) {
  const L = levelCardsMenu(), i = lvcRows(game.profile).findIndex(r => r.th === t && r.c); if (i >= 0) L.cur = i;
  L.zBack = { ...m }; HS_VIEW = null; game.closeMenu(); game.openMenu(L);
}
function drawSoulAltar(game, m, now) {
  const pr = game.profile, P = soulAltarPaths(pr);
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PM.x, PM.y, PM.w, PM.h);
  goldText('SOUL ALTAR', VW / 2, PM.y + 16, 14, { spacing: 2, glow: 'rgba(200,170,255,0.5)' });
  const got = SALT.order.filter(t => hsOwned(pr, t)).length;
  text(`Level cards: ${got} / ${SALT.order.length}`, VW / 2, PM.y + 29, '#d8c8ff', 7);
  SALT.order.forEach((t, i) => {
    const B = SALT_BOX(i), A = soulAltarCard(pr, t), p = P[t], sel = i === m.cur;
    if (sel) { ctx.fillStyle = 'rgba(200,170,255,0.14)'; { const p = SALT_PITCH(); rrect(ctx, B.x + 17 - p / 2, B.y - 3, p, B.h + 23, 4); } ctx.fill(); ctx.strokeStyle = SALT.col; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.save();
    if (!A.own) ctx.globalAlpha = p.open ? 0.5 : 0.28;
    drawHollowMini(A.c, B.x, B.y, B.w, B.h, A.own ? now : 0, { nums: false });
    ctx.restore();
    if (!A.own) {   // the dark outline: the whole card in shadow (no level or stats to read), its frame edge just showing
      const F = hsFrameMini(A.c); let cw = B.w, ch = cw * F.H / F.W; if (ch > B.h) { ch = B.h; cw = ch * F.W / F.H; }
      const cx = B.x + (B.w - cw) / 2, cy = B.y + (B.h - ch) / 2;
      if (p.fill) {   // the Holy Goddess fills in from the bottom as her month passes: bright below the line, shadow above
        const lit = clamp(p.f, 0, 1), ly = cy + ch * (1 - lit);
        ctx.save(); ctx.beginPath(); ctx.rect(cx, ly, cw, cy + ch - ly); ctx.clip(); ctx.globalAlpha = 0.5 + 0.5 * lit; drawHollowMini(A.c, B.x, B.y, B.w, B.h, now, { nums: false }); ctx.restore();
        if (lit < 1) { ctx.fillStyle = 'rgba(12,8,26,0.72)'; ctx.fillRect(cx + 1, cy + 1, cw - 2, Math.max(0, ly - cy - 1));
          const g = ctx.createLinearGradient(0, ly - 4, 0, ly + 4), a = 0.55 + 0.25 * Math.sin(now / 700);
          g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.5, `rgba(255,240,190,${a})`); g.addColorStop(1, 'rgba(255,240,190,0)');
          ctx.fillStyle = g; ctx.fillRect(cx + 2, ly - 4, cw - 4, 8); }
        ctx.strokeStyle = 'rgba(255,230,170,0.55)'; ctx.lineWidth = 1; rrect(ctx, cx + 1.5, cy + 1.5, cw - 3, ch - 3, 3); ctx.stroke();
        if (lit < 0.5) text('?', B.x + B.w / 2, B.y + B.h * 0.37, '#fff2c8', 16);
      } else {
        ctx.fillStyle = p.open ? 'rgba(12,8,26,0.72)' : 'rgba(6,4,14,0.86)'; rrect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, 3); ctx.fill();
        ctx.strokeStyle = p.open ? 'rgba(200,170,255,0.55)' : 'rgba(150,130,190,0.35)'; ctx.lineWidth = 1; rrect(ctx, cx + 1.5, cy + 1.5, cw - 3, ch - 3, 3); ctx.stroke();
        text(p.open ? '?' : '🔒', B.x + B.w / 2, B.y + B.h * 0.37, p.open ? '#d8c8ff' : '#a898c8', p.open ? 16 : 11);
      }
    }
    const name = A.own || p.open ? SALT.short[t] : '? ? ?', ny = B.y + B.h + 8;
    textIn(SALT_PITCH() - 5, name, B.x + B.w / 2, ny, A.own ? '#fff2c8' : '#cfc2e8', 7);
    const bx = B.x, bw = B.w, by = ny + 6;   // the progress bar
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, by, bw, 4, 2); ctx.fill();
    ctx.fillStyle = A.own ? '#ffd860' : p.fill ? '#ffe9a8' : SALT.col; rrect(ctx, bx, by, Math.max(2, bw * clamp(p.f, 0, 1)), 4, 2); ctx.fill();
  });
  // the chosen card's path, under the cards
  const t = SALT.order[m.cur], p = P[t], own = hsOwned(pr, t), y = PM.y + 222;
  const how = p.open || own ? p.how : p.hint, A0 = soulAltarCard(pr, t);
  goldText(own || p.open ? hsName(A0.c) : '? ? ?', VW / 2, y - 26, 10, { spacing: 1 });
  text(own ? 'Yours: its level, slot and numbers are on the ∞ LEVEL tab' : p.line, VW / 2, y - 13, own ? '#ffe9a8' : '#d8c8ff', 7);
  textIn(PM.w - 28, how, VW / 2, y, '#f4ecd8', 7);
  if (p.open || own) {
    const parts = p.steps.map(([d, s]) => `${d ? '✓' : '○'} ${s}`), str = parts.join('   ');
    textIn(PM.w - 28, str, VW / 2, y + 14, own ? '#ffe9a8' : '#d8c8ff', 7);
  }
  if (typeof lvMailState === 'function' && !(t === 'dark' && p.ready)) { const ms = lvMailState(pr, t); text(`✉ ${ms.line}`, VW / 2, y + 27, ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#9a8fb0', 7); }   // (the level-card letter checklist, lvmail.js)
  if (t === 'dark' && p.ready) { const F = SALT_FORGE, hov = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h, pulse = 0.5 + 0.5 * Math.sin(now / 400);
    ctx.fillStyle = hov ? 'rgba(90,60,140,0.95)' : 'rgba(46,30,80,0.92)'; rrect(ctx, F.x, F.y, F.w, F.h, 5); ctx.fill();
    ctx.strokeStyle = `rgba(214,190,255,${0.6 + 0.4 * pulse})`; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 5); ctx.stroke();
    text(`FORGE HER  (${SALT.frag.need} fragments)`, F.x + F.w / 2, F.y + F.h / 2 + 0.4, '#f0e6ff', 7.5); }
  if (own) { const L = SALT_LINK, hov = mouse.x >= L.x && mouse.x < L.x + L.w && mouse.y >= L.y && mouse.y < L.y + L.h;   // I2: the link
    ctx.fillStyle = hov ? 'rgba(90,60,140,0.95)' : 'rgba(46,30,80,0.92)'; rrect(ctx, L.x, L.y, L.w, L.h, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(214,190,255,0.8)'; ctx.lineWidth = 1; rrect(ctx, L.x + 0.5, L.y + 0.5, L.w - 1, L.h - 1, 5); ctx.stroke();
    text('Open on the ∞ LEVEL tab  (Enter)', L.x + L.w / 2, L.y + L.h / 2 + 0.4, '#f0e6ff', 7.5); }
  else if (!(t === 'dark' && p.ready)) text('Each level card is one of a kind: one of each per hunter', VW / 2, PM.y + PM.h - 18, '#e8e2cf', 7);
  const esc = m.back ? 'Esc: back to ∞ LEVEL' : m.shrine ? 'Esc: close' : 'Esc: back to the board';
  text(t === 'dark' && p.ready ? `←→ choose · Enter: forge · ${esc}` : own ? `←→ choose · Enter: open on ∞ LEVEL · ${esc}` : `←→ choose · ${esc}`, VW / 2, PM.y + PM.h + 10, '#9a917c', 7);
}
// the Herald's board: the altar's row, after the shop
{ const base = raidRows; raidRows = game => {
  const rows = base(game), pr = game.profile, n = SALT.order.filter(t => hsOwned(pr, t)).length;
  const row = { name: `SOUL ALTAR · ${n} / ${SALT.order.length} level cards`, sub: 'every level card: how to win it, and how close you are', col: '#d8c8ff', right: 'OPEN', rightCol: SALT.col,
    draw: (x, y) => hsGoddess(false, x, y + 1, 9, 9, performance.now()), R: { id: '_altar', lv: 1, altar: true, name: 'Soul Altar' } };
  const at = rows.findIndex(r => r.R && r.R.shop); rows.splice(at >= 0 ? at + 1 : 0, 0, row); return rows;
}; }
{ const base = enterRaid; enterRaid = (game, R) => { if (R && R.altar) { game.openMenu(soulAltarMenu()); return; } return base(game, R); }; }

// HOLLOW FRAGMENTS (step 2, 2026-11-26): every Velmoth clear that does not leave the Fallen Goddess leaves one fragment; 30 forge
// her at the altar. The Raid Shop sells one a week. None come once she is yours (she is one of a kind).
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R), pr = game.profile;
  if (R && R.id === 'sage' && !hsOwned(pr, 'dark')) { pr.hfrag = (pr.hfrag || 0) + 1; const n = pr.hfrag, need = SALT.frag.need;
    game.toast(n >= need ? `Hollow Fragment ${n}/${need}: enough! Forge the Fallen Goddess at the Soul Altar` : `Hollow Fragment ${n}/${need} (the Soul Altar forges her at ${need})`, SALT.frag.col);
    if (w && w.player && typeof floatText === 'function') floatText(w, w.player.x, w.player.y - 50, `HOLLOW FRAGMENT ${Math.min(n, need)}/${need}`, SALT.frag.col, 10);
    game.save(); }
  return r;
}; }
// the Raid Shop: a Hollow Fragment, once a week, while the Hollow Sage is found and the Fallen Goddess is not yet yours
WR.shop.splice(1, 0, { id: 'hfrag', name: 'Hollow Fragment', d: `one of the ${SALT.frag.need} that forge the Fallen Goddess (one a week)`, cost: SALT.frag.cost });
{ const base = wrShopRows; wrShopRows = game => { const pr = game.profile, S = wrState(pr);
  return base(game).map(r => r.I && r.I.id === 'hfrag' ? { ...r, sub: hsOwned(pr, 'dark') ? 'the Fallen Goddess is yours: no more needed' : !(pr.raidSecret || {}).sage ? 'opens once you find the secret Hollow Sage' : `${r.sub} · you have ${pr.hfrag || 0}/${SALT.frag.need}${S.hfrag ? ' · bought this week' : ''}`, dim: hsOwned(pr, 'dark') } : r); }; }
{ const base = updateWrShop; updateWrShop = (game, m) => {
  const rows = wrShopRows(game), I = rows[m.cur] && rows[m.cur].I, pr = game.profile;
  if (I && I.id === 'hfrag') {
    const nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); game.openMenu(raidMenu()); return; }
    if (!nav.ok || (rows[m.cur] && rows[m.cur].I) !== I) return;
    const S = wrState(pr);
    if (hsOwned(pr, 'dark')) { game.toast('The Fallen Goddess is already yours: she is one of a kind', '#ff9a7a'); return; }
    if (!(pr.raidSecret || {}).sage) { game.toast('Find the secret Hollow Sage first', '#ff9a7a'); return; }
    if (S.hfrag) { game.toast('One Hollow Fragment a week: the next comes on Monday', '#ff9a7a'); return; }
    if ((pr.marks || 0) < I.cost) { game.toast(`${I.name} costs ${I.cost} Raid Marks: you have ${pr.marks || 0}`, '#ff9a7a'); return; }
    pr.marks -= I.cost; S.hfrag = true; pr.hfrag = (pr.hfrag || 0) + 1;
    game.toast(`Bought a Hollow Fragment (${pr.hfrag}/${SALT.frag.need}) · ${pr.marks} Raid Marks left`, SALT.frag.col); game.save(); return;
  }
  return base(game, m);
}; }

// HOLY GODDESS COUNTDOWN (step 3, 2026-11-26): the altar's card above fills in as her month passes, and two quiet reminders come,
// once each: a week before her letter, and the last day (pr.hsNote = { w, d }).
function saltHolyNote(game) {
  const pr = game.profile; if (!pr || !pr.hsStart || hsOwned(pr, 'holy') || (pr.mailKeys || {}).holyGoddess) return;
  const left = saltHolyDue(pr.hsStart) - Date.now(), N = pr.hsNote = pr.hsNote || {};
  if (left <= 0) return;
  if (left <= 86400000 && !N.d) { N.d = N.w = true; game.toast(`The Holy Goddess is nearly here: her letter comes in ${saltLeft(left)} (Soul Altar)`, '#ffe9a8'); game.save(); }
  else if (left <= 7 * 86400000 && !N.w) { N.w = true; game.toast(`A week to go: the Holy Goddess's letter comes in ${saltLeft(left)} (Soul Altar)`, '#ffe9a8'); game.save(); }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); saltHolyNote(game); return r; }; }

// THE THANK YOU CARD AS THE ENDING'S REWARD (step 4, 2026-11-26): its letter waits until the story is over (pr.story.done, set when
// the Sun Sovereign's epilogue closes, chapters.js storyEnding). A letter already sent, or the card already held, stays as it is.
{ const base = thankYouTick; thankYouTick = game => { const pr = game.profile; if (!pr || !(pr.story && pr.story.done)) return; return base(game); }; }
TY_MAIL.text = 'You saw it through, hunter: the Sun Sovereign has fallen and the light is back in the sky. From all of us, thank you for playing. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.';

;
// ==== js/starmoon.js ====
'use strict';
// TWO END-GAME LEVEL CARDS (2026-11-26, level cards as end-game content, step 5; frames are the user's Gemini pixel art, cut by
// tools/cut_pixel_frames.py). Level cards like the goddesses (hollowsoul.js): no rank, level for ever from kills, one each.
//   STAR ASCENDANT   comes by mail at ASCENSION 10 (ascension.js). Its art is the Fallen Seraph (raid boss r036). Spell
//                    STARFALL: stars fall on every foe near you; it grows by level, and by 1% a point of Ascension (to +50%).
//   MOONWATCH WARDEN comes by mail once you have cleared the WEEKLY RAID CHALLENGE in 8 different weeks (weeklyraid.js;
//                    counted from today in pr.wrWeeks). Its art is the Iron Sentinel ('025'). Spell MOONWATCH: eight moon
//                    blades turn round you, one per phase, and it grows by level.
const SM = {
  star: { sp: 'stas', art: 'r036', key: 'starAscendant', col: '#bfe4ff', el: 'holy', need: 10, mul: 1.2,
    mail: { title: 'A star climbs the stair', text: 'Ten times you have climbed past the top of the world, hunter. Up there, a star came loose and fell into this letter: the Star Ascendant, a level card. It grows with every kill, and with every step of Ascension, for ever. There is only one.' } },
  moon: { sp: 'mwwd', art: '025', key: 'moonWarden', col: '#e8d8ff', el: 'dark', need: 8, mul: 1.2,
    mail: { title: 'Eight moons on the tower', text: 'Eight weeks you answered the Raid Herald, hunter, and eight moons were lit on the watchtower for you. The Warden asked us to send you this: the Moonwatch Warden, a level card. It grows with every kill, for ever. There is only one.' } },
};
SPECIES[SM.star.sp] = { name: 'Star Ascendant', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Starlight Aim',
  spell: { n: 'Starfall', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'starfall', mp: 30, cd: 9000, always: true,
    d: 'Stars fall on every foe near you and leave every debuff', short: 'Starfall: stars fall on every foe near you and leave every debuff.' } };
SPECIES[SM.moon.sp] = { name: 'Moonwatch Warden', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'barrier', trait: 'Moon Shield',
  spell: { n: 'Moonwatch', a: 'nova', el: 'dark', fx: FX.DARK || FX.HOLY, icon: 31, sx: 'moonwatch', mp: 28, cd: 8000, always: true,
    d: 'Eight moon blades turn round you, one for every phase', short: 'Moonwatch: eight moon blades turn round you.' } };
// their pictures: the Fallen Seraph and the Iron Sentinel (the banks may load a moment after this file)
setTimeout(function wait() { let ok = true; for (const k of ['star', 'moon']) { const S = SM[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } } if (!ok) setTimeout(wait, 400); }, 0);
HS_NAMES.star = 'Star Ascendant'; HS_SHORT.star = 'Star'; HS_SPECIES.star = SM.star.sp;
HS_NAMES.moon = 'Moonwatch Warden'; HS_SHORT.moon = 'Moonwatch'; HS_SPECIES.moon = SM.moon.sp;
// the frames, measured in the pictures' own pixels (tools/cut_pixel_frames.py; boxes found as the flat navy panels)
HS_FRAMES.star = {
  big: { src: 'assets/card_frame_star_pixel.png', W: 830, H: 1265, grid: 6.587, pixel: true, name: [154, 44, 645, 132], orb: [746.8, 84.9, 45.4],
    plaque: [567, 182, 809, 270], port: [284, 436, 168], spell: [18, 721, 814, 783], track: [36, 815, 798, 843], blurb: [36, 850, 810, 965], ladder: [36, 970, 530, 1240], cols: 1,
    pow: [567, 1005, 671, 1109], mp: [701, 1005, 804, 1109], cd: [567, 1139, 804, 1231], ink: '#eef6ff', soft: '#c8d8f0' },
  mini: { src: 'assets/mini_frame_star_pixel.png', W: 847, H: 1267, grid: 7.0, pixel: true, orb: [87.8, 86.3, 45.3], tag: [576, 183, 820, 272], lvbox: [702, 36, 811, 141], port: [291, 440, 170, 170],
    name: [180, 42, 650, 140], bar: [21, 726, 828, 789], cells: [[44, 830, 407, 1013], [441, 830, 804, 1013], [44, 1047, 407, 1230], [441, 1047, 804, 1230]], badge: [520, 640] } };
HS_FRAMES.moon = {
  big: { src: 'assets/card_frame_moon_pixel.png', W: 837, H: 1262, grid: 7.03, pixel: true, name: [157, 42, 652, 132], orb: [753, 84, 53],
    plaque: [578, 185, 810, 264], port: [288, 437, 167], spell: [23, 727, 817, 781], track: [40, 815, 800, 842], blurb: [40, 852, 810, 965], ladder: [40, 970, 530, 1240], cols: 1,
    pow: [577, 1012, 671, 1107], mp: [706, 1012, 810, 1107], cd: [576, 1147, 806, 1230], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_moon_pixel.png', W: 841, H: 1279, grid: 6.95, pixel: true, orb: [87.5, 85, 53.5], tag: [580, 182, 814, 267], lvbox: [706, 37, 811, 142], port: [291, 438, 168, 168],
    name: [200, 40, 660, 138], bar: [21, 729, 820, 783], cells: [[56, 834, 398, 1008], [450, 834, 792, 1008], [56, 1057, 398, 1231], [449, 1057, 792, 1231]], badge: [520, 640] } };
// their rings light one panel / one moon at a time while the big card is viewed, like the holy runes (tools/ring_glow.py)
HS_FRAMES.star.big.runes = 'card_frame_star_pixel'; HS_FRAMES.moon.big.runes = 'card_frame_moon_pixel';
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
HS_FOOT.star = L => `+${Math.min(50, (window.GAME && GAME.profile && GAME.profile.asc && GAME.profile.asc.lv) || 0)}% from Ascension`;
HS_FOOT.moon = L => `heals you ${4 + Math.floor(L / 2)}% on the half moon`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.star = [[1, 'Falling star'], [3, 'Constellation'], [5, 'Star stair'], [7, 'Meteor'], [10, 'Supernova']];
HS_POWER_SETS.star = [
  [1, 'Falling star', 'a star falls on every foe near you', 0.9, 1],
  [1, 'Ill stars', 'every debuff, 95% chance for each', null, 0],
  [3, 'Constellation', 'five beams, shared by the foes near', 0.3, 5],
  [5, 'Star stair', 'you rise: a moment untouchable', null, 0],
  [7, 'Meteor', 'a great star on the strongest foe', 1.2, 1],
  [10, 'Supernova', L => 'on the strongest foe, grows every level', L => 1 + L * 0.08, 1],
];
HS_LADDERS.moon = [[1, 'Crescent cut'], [3, 'Half-moon guard'], [5, 'Moon ring'], [8, 'Full moon'], [10, 'Eclipse watch']];
HS_POWER_SETS.moon = [
  [1, 'Crescent cut', 'eight blades cut the foes near you', 0.3, 8],
  [3, 'Half-moon guard', L => `a moment untouchable, and ${4 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Moon ring', 'eight more blades, a wider ring', 0.25, 8],
  [8, 'Full moon', 'the full moon falls on the strongest foe', 1, 1],
  [10, 'Eclipse watch', L => 'eight dark bolts, growing every level', L => 0.5 + L * 0.04, 8],
];
// numbers: the Star grows with Ascension too
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (!s || !c || !c.hl) return s;
  if (c.sp === SM.star.sp) { const A = (window.GAME && GAME.profile && GAME.profile.asc && GAME.profile.asc.lv) || 0; s.power = Math.round(s.power * (1 + Math.min(50, A) / 100)); s.name = 'Starfall'; s.el = 'holy'; }
  if (c.sp === SM.moon.sp) { s.name = 'Moonwatch'; s.el = 'dark'; }
  return s; }; }
// passives: four real ones each, a little stronger, with their own names
{ const base = cardPassives; cardPassives = c => {
  const set = c && c.sp === SM.star.sp ? [['crit', 'Starlight Aim'], ['mana', 'Star Well'], ['regen', 'Night Sky'], ['burst', 'Meteor Heart']]
    : c && c.sp === SM.moon.sp ? [['barrier', 'Moon Shield'], ['thorns', 'Silver Edge'], ['last', 'Last Watch'], ['evade', 'Moonshadow']] : null;
  return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })) : base(c); }; }
// THE SPELLS
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'starfall' ? starfallCast(world, a, sp, link || 0, boost || 1)
  : sp && sp.sx === 'moonwatch' ? moonwatchCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function smKit(world, a, sp, link, boost, el) {
  const b = sp.power * spellMult(a, sp, link, boost);
  return { b, opts: (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 30 }, extra),
    fx: (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); },
    say: (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2, 9) }) };
}
function starfallCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = SM.star.col, { b, opts, fx, say } = smKit(world, a, sp, link, boost, 'holy');
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'STARFALL · SUPERNOVA' : 'STARFALL', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a));
  fx('xf_twinkle', a.x, a.y - 30, 1, 0);
  // (every hit lands where its foe is by then, and spare beams go round again: stardebuffs.js lcHitFoe, lcSpread, 2026-12-27)
  const big = foes.length ? foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p) : null, starDb = { whole: b * LVB_S('star', L), seen: new Set() };
  // falling star: a twinkle high above each foe, then the star lands, and leaves every debuff
  foes.forEach((o, i) => { const d = 120 + i * 70; fx('xf_twinkle', o.x, o.y - 60, 0.8, d); lcHitFoe(world, a, o, d + 200, 22, opts({ base: b * 0.9, starDb }), q => fx('xf_magic_holy', q.x, q.y - 8, 0.8, 0)); });
  if (!foes.length) { fx('xf_stars', a.x, a.y - 20, 0.9, 120); say(a.x, a.y - 50, 100, '✦', col); }
  if (L >= 3) lcSpread(foes, 5, (o, i) => lcHitFoe(world, a, o, 520 + i * 90, 16, opts({ base: b * 0.3, pop: 100 }), q => fx('xf_gv_spark', q.x, q.y - 14, 0.7, 0)));
  if (L >= 5) { a.invuln = Math.max(a.invuln || 0, 800); fx('xf_stars', a.x, a.y - 16, 1, 300); say(a.x, a.y - 60, 300, 'the star stair', col); }
  if (L >= 7 && big) { fx('xf_twinkle', big.x, big.y - 80, 1.2, 650); lcHitFoe(world, a, big, 900, 60, opts({ base: b * 1.2, pop: 200 }), q => { fx('xf_boom_gold', q.x, q.y - 10, 1, 0); world.shake = Math.max(world.shake || 0, 2); }); }
  // supernova: on the strongest foe (it burst round the hero, 110 px, and missed any foe further off)
  if (L >= 10) { const burst = q => { fx('xf_magic_holy', q.x, q.y - 8, 1.3, 0); fx('xf_stars', q.x, q.y - 20, 1.3, 60); world.rings.push({ x: q.x, y: q.y, r: 110, t: 0, col }, { x: q.x, y: q.y, r: 70, t: -80, col: '#ffffff' }); };
    if (big) lcHitFoe(world, a, big, 1300, 110, opts({ base: b * (1 + L * 0.08), pop: 220 }), burst); else world.timers.push({ t: 1300, fn: () => burst(a) }); }
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
}
function moonwatchCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = SM.moon.col, { b, opts, fx, say } = smKit(world, a, sp, link, boost, 'dark');
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'MOONWATCH · ECLIPSE' : 'MOONWATCH', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a)), big = foes.length ? foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p) : null;
  // the blades turn round you, and each cuts a foe near (before, a blade hit only what stood right under it: about one in eight)
  const ring = (r, d0, share, k) => { for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 - Math.PI / 2; fx(k, a.x + Math.cos(an) * r, a.y + Math.sin(an) * r * 0.6 - 8, 0.6, d0 + i * 60); }
    lcSpread(foes, Math.max(8, Math.min(16, foes.length * 2)), (o, i) => lcHitFoe(world, a, o, d0 + (i % 8) * 60 + 30, 26, opts({ base: b * share, pop: 110 }), q => fx(k, q.x, q.y - 12, 0.5, 0))); };
  world.rings.push({ x: a.x, y: a.y, r: 70, t: -60, col });
  ring(70, 80, 0.3, 'xf_hit_arcane');   // crescent cut: eight blades, one per phase
  if (L >= 3) world.timers.push({ t: 420, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (4 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'half-moon guard', col); } });
  if (L >= 5) ring(110, 620, 0.25, 'xf_hit_white');
  if (L >= 8) { const fall = q => { fx('xf_frost_nova', q.x, q.y - 6, 1.1, 0); say(q.x, q.y - 70, 0, 'full moon', '#ffffff'); }; if (big) lcHitFoe(world, a, big, 1150, 90, opts({ base: b * 1, pop: 200 }), fall); else world.timers.push({ t: 1150, fn: () => fall(a) }); }
  if (L >= 10) lcSpread(foes, 8, (o, i) => lcHitFoe(world, a, o, 1400 + i * 80, 20, opts({ base: b * (0.5 + L * 0.04) }), q => fx('xf_gv_darkbolt', q.x, q.y - 14, 0.8, 0)));
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
}
// HOW THEY COME: by letter, once. The weeks are counted from the first weekly clear of each week (weeklyraid.js raidReward runs
// first and has just counted this clear: cleared === 1 means it was this week's first).
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R), pr = game.profile;
  if (w && w.rift && w.rift.weekly && typeof wrState === 'function' && wrState(pr).cleared === 1) { pr.wrWeeks = (pr.wrWeeks || 0) + 1;
    if (pr.wrWeeks <= SM.moon.need && !hsOwned(pr, 'moon')) game.toast(`Weekly challenges: ${pr.wrWeeks} of ${SM.moon.need} weeks for the Moonwatch Warden`, SM.moon.col); game.save(); }
  return r;
}; }
function smTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function') return;
  const keys = pr.mailKeys || {}, A = (pr.asc && pr.asc.lv) || 0;
  if (A >= SM.star.need && !keys[SM.star.key] && !hsOwned(pr, 'star')) sendMail(game, { key: SM.star.key, ...SM.star.mail, gifts: { cards: [{ hl: 'star' }] } });
  if ((pr.wrWeeks || 0) >= SM.moon.need && !keys[SM.moon.key] && !hsOwned(pr, 'moon')) sendMail(game, { key: SM.moon.key, ...SM.moon.mail, gifts: { cards: [{ hl: 'moon' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); smTick(game); return r; }; }

;
// ==== js/regretveil.js ====
'use strict';
// HOOD'S VEIL (2026-12-19, BUILD IT): Regret's own skill card (the hooded swordsman, class 'Regret' in defs.js).
//   cast      for VEIL.ms he fades to VEIL.alpha with a few dark specks drifting off his cloak (calm: no flash, no shake)
//   unseen    monsters lose sight of him: nearestEnemy skips him, so chasers stop and wander and new ones don't notice him;
//             bosses / Guardians / dojo masters only for the first VEIL.bossMs. Pets and allies still see him.
//   out       his first hit out of the veil always crits ("CRIT!"), then the veil is gone. Swinging, casting another skill or
//             being hit ends the veil; the crit waits VEIL.critMs for that swing to land.
// A new Regret starts with the card on Q (newProfile below); a Regret without it gets it when his stats are next made.
// Its art is Zenonia 2's hooded Regret (the townsfolk bank z082, the same as the Nightshade card).
const VEIL = { sp: 'rgveil', ms: 4000, bossMs: 2000, alpha: 0.45, critMs: 700, mp: 20, cd: 14000 };
SPECIES[VEIL.sp] = { name: "Hood's Veil", npc: 'z082', own: 'Regret', sig: 'crit', trait: 'You Did Not See',
  spell: { n: "Hood's Veil", a: 'nova', el: 'dark', fx: FX.VORTEX, icon: 31, sx: 'veil', mp: VEIL.mp, cd: VEIL.cd, always: true,
    d: '4 s: foes lose sight of you. Your first hit out of the veil always crits.', short: "Hood's Veil: 4 s unseen, then a sure crit." } };
const isRegret = a => !!(a && CLASSES[a.cls] && CLASSES[a.cls].name === 'Regret');

function veilEnd(a, keepCrit) {
  if (!(a.veilT > 0)) return;
  a.veilT = 0; if (a.veilAlpha) { a.alpha = a.veilAlpha.was; a.veilAlpha = null; }
  if (keepCrit) a.veilCritT = VEIL.critMs; else a.veilCritT = 0;
}
// a veiled hero is unseen by this monster (bosses lose him only for the first bossMs)
const veiledFrom = (o, m) => o.veilT > 0 && (!(m.boss || m.miniBoss || m.guardian != null || m.alphaKey) || o.veilAge < VEIL.bossMs);

// the skill itself (combat.js castSpell runs a card's own code through chefSkill)
const _veilChefSkill = chefSkill;
chefSkill = function (world, a, sp, base, opts, tp) {
  if (sp.sx !== 'veil') return _veilChefSkill.apply(this, arguments);
  a.castLen = 360; a.veilT = VEIL.ms; a.veilAge = 0; a.veilCritT = 0;
  if (!a.veilAlpha) { a.veilAlpha = { was: a.alpha }; }
  a.alpha = VEIL.alpha;
  for (let i = 0; i < 10; i++) world.particles.push({ x: a.x + rand(-8, 8), y: a.y - rand(6, 26), vx: rand(-14, 14), vy: rand(-22, -6), t: 0, life: rand(500, 900), col: i % 2 ? '#1a1428' : '#463c64', size: rand(1.2, 2.2), drag: 0.95 });
  return true;
};

// monsters looking for a foe skip a veiled hero
const _veilNearest = nearestEnemy;
nearestEnemy = function (world, a, maxD = 999) {
  if (!a || a.kind === 'player' || a.ally) return _veilNearest(world, a, maxD);
  let best = null, bd = maxD;
  for (const o of enemiesOf(world, a)) { if (veiledFrom(o, a)) continue; const d = dist(a, o); if (d < bd) { bd = d; best = o; } }
  return best;
};

// the sure crit out of the veil; a veiled hero who is hit comes out of it
const _veilDeal = dealDamage;
dealDamage = function (world, att, def, opts) {
  if (def && def.veilT > 0) veilEnd(def, false);
  if (att && (att.veilCritT > 0 || att.veilT > 0) && def && def.kind === 'monster' && !def.ally) {
    if (att.veilT > 0) veilEnd(att, true);
    const r = _veilDeal.call(this, world, att, def, Object.assign({}, opts, { critBonus: ((opts && opts.critBonus) || 0) + 1000 }));
    if (r) { att.veilCritT = 0; floatText(world, def.x, def.y - (def.h || 26) * (def.scale || 1) - 14, 'CRIT!', '#ff9a5a', 9); }
    return r;
  }
  return _veilDeal.apply(this, arguments);
};

// each frame: time runs out, a swing or another skill ends it, the specks drift
const _veilUpdate = updateActor;
updateActor = function (world, a, dt, input) {
  const r = _veilUpdate.apply(this, arguments);
  if (a.veilCritT > 0) a.veilCritT -= dt;
  if (a.veilT > 0) {
    a.veilT -= dt; a.veilAge += dt;
    if (a.veilAge > 400 && (/^atk/.test(a.anim || '') || (a.state === 'cast' && a.veilAge > 500))) veilEnd(a, true);
    else if (a.veilT <= 0) { a.veilT = 1; veilEnd(a, false); }
    else {
      a.alpha = VEIL.alpha;
      if (Math.random() < dt / 260) world.particles.push({ x: a.x + rand(-7, 7), y: a.y - rand(4, 24), vx: rand(-8, 8), vy: rand(-16, -6), t: 0, life: rand(500, 800), col: Math.random() < 0.5 ? '#1a1428' : '#463c64', size: rand(1, 1.8), drag: 0.96 });
    }
  }
  return r;
};

// a new Regret starts with the card on Q (the first starter card stays in his deck)
const _veilNewProfile = newProfile;
newProfile = function (cls) {
  const pr = _veilNewProfile.apply(this, arguments);
  if (CLASSES[cls] && CLASSES[cls].name === 'Regret') veilGive(pr);
  return pr;
};
function veilGive(pr) {
  if (!pr || (pr.cards || []).some(c => c.sp === VEIL.sp)) return;
  const c = makeCard(VEIL.sp, 1); pr.cards.push(c); (pr.deck = pr.deck || []).push(c.uid);
  pr.spells = pr.spells || [null, null, null]; pr.spells[0] = c.uid;
}
// a Regret without the card (made before it existed, or it was sold or fused away) gets it back the next time his stats are made
const _veilStats = profileStats;
profileStats = function (pr) {
  if (pr && pr.cards && CLASSES[pr.cls] && CLASSES[pr.cls].name === 'Regret') veilGive(pr);
  return _veilStats.apply(this, arguments);
};

;
// ==== js/bladesurge.js ====
'use strict';
// AZURE SURGE (2026-12-26, the user: "it has a charge up"): Unknown's own skill card (the spiky-haired swordsman, class 'Unknown' in defs.js; he was called Aven at first, hence isAven).
// He plants his feet and charges from 0 to 100% (a bar and the number under his feet) with no aura; at 100% the aura breaks out
// (the user, 2026-12-26: "after 100% charge the aura is used"). His 'skill' move: first picture the charge, then the aura. For SURGE.hits he takes
// SURGE.guard of the damage and can't be knocked out of it. On the last picture, the blade driven into the ground, the burst
// strikes every foe within SURGE.r. STORED (2026-12-26, the user: "when he charges he stores the energy an release when charge button is
// presse again"): the first press charges to 100% and he keeps it (a.surgeHeld) while he walks and fights; the second press, free of MP,
// is the slam (one cast for chains, quests and combos), and only then does the cooldown start. Broken off early (another card, a fall), nothing is stored and the card is back
// in SURGE.lost ms. A new Unknown starts with the card on Q; one without it gets it when his stats are next made.
const SURGE = { sp: 'avsurge', mp: 24, cd: 11000, r: 78, guard: 0.5, mul: 3, lost: 1500 };
SPECIES[SURGE.sp] = { name: 'Azure Surge', hero: CLASSES.findIndex(C => C.name === 'Unknown'), own: 'Unknown', hush: true, sig: 'brutal', trait: 'Gathering Storm',
  spell: { n: 'Azure Surge', a: 'nova', el: 'lightning', fx: FX.LIGHTNING, icon: 31, sx: 'surge', mp: SURGE.mp, cd: SURGE.cd, always: true,
    d: 'Press to charge up and store the energy. Press again to release it: a burst hits every foe around you.', short: 'Azure Surge: press to charge and store it, press again to release.' } };
const isAven = a => !!(a && CLASSES[a.cls] && CLASSES[a.cls].name === 'Unknown');

{ const base = chefSkill; chefSkill = function (world, a, sp, pow, opts, tp) {
  if (sp.sx !== 'surge') return base.apply(this, arguments);
  const own = a.kind === 'player' && actorAnims(a).skill;   // (another hero with the card uses his own cast)
  let at = 260;
  if (own) {
    const go = a.surgeGo; a.surgeGo = false;
    const twice = !go && isAven(a) && a.surgeT > 60 && !(a.surgeC > 0) ? a.surgeT - 60 : 0;   // (a card that casts twice: a second burst with the first)
    a.state = 'cast'; setAnim(a, 'skill'); const seq = animSeq(a, 'skill'), L = animLen(a, 'skill'), C = seq[0][1] / animSpeed(a);
    a.castLen = L; at = isAven(a) ? L * (1 - seq[seq.length - 1][1] / seqDur(seq)) : L * 0.6;   // (as the last picture starts)
    if (twice) { a.t = at - twice; at = twice; }
    else if (go) { a.t = C; at -= C; }   // the second press: from full charge on (a cast that is no key press he does all in one go)
  }
  a.surgeT = at + 60; a.vx = a.vy = 0;
  world.timers.push({ t: at, fn: () => {
    if (a.dead || (own && a.anim !== 'skill')) return;   // (he dashed out of it, or fell)
    fightSfx(world, a, 'swing', true);
    for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - a.x, (o.y - a.y) * 1.2) < SURGE.r) dealDamage(world, a, o, opts({ base: pow * SURGE.mul, push: 120 }));
  } });
  return true;
}; }

// while he charges: half damage, and no flinch
{ const base = dealDamage; dealDamage = function (world, att, def, o) {
  if (!(def && def.surgeT > 0 && def.kind === 'player')) return base.apply(this, arguments);
  return base.call(this, world, att, def, Object.assign({}, o, { base: ((o && o.base) || 0) * SURGE.guard }));
}; }
{ const base = react; react = function (world, att, def) { if (def && def.surgeT > 0 && def.hp > 0 && def.kind === 'player') return; return base.apply(this, arguments); }; }
{ const base = updateActor; updateActor = function (world, a, dt) { if (a.surgeT > 0) a.surgeT -= dt; if (a.kind === 'player' && isAven(a)) surgeStore(world, a, dt); return base.apply(this, arguments); }; }

const surgeSlot = a => (a.spells || []).findIndex(s => s && s.sx === 'surge');
function surgeStore(world, a, dt) {
  const G = window.GAME, mine = G && G.world === world && world.player === a, i = surgeSlot(a);
  if (mine && !a.surgeSeen) { a.surgeSeen = true; if (G.surgeKeep && G.surgeKeep === G.profile) a.surgeHeld = true; }   // (through a door, he still has it)
  if (a.surgeC > 0) {
    if (a.anim !== 'skill' || a.dead) { a.surgeC = a.surgeT = 0; if (i >= 0) a.cds[i] = Math.min(a.cds[i], SURGE.lost); }
    else if ((a.surgeC -= dt) <= 0) {   // full: he keeps it
      a.surgeC = a.surgeT = 0; a.surgeHeld = true; a.state = 'free'; setAnim(a, 'idle', true); if (i >= 0) a.cds[i] = 0;
      world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#8fd0ff' }); fightSfx(world, a, 'steady');
    }
  }
  if (a.surgeHeld && (a.dead || i < 0)) a.surgeHeld = false;
  if (mine) G.surgeKeep = a.surgeHeld ? G.profile : null;
}
// the first press charges, the second releases
function surgeCharge(world, a, sp, i) {
  a.mp -= sp.mp; a.cds[i] = sp.cd; a.state = 'cast'; a.hitLanded = false; a.vx = a.vy = 0; setAnim(a, 'skill');
  a.surgeC = a.surgeC0 = a.surgeT = animSeq(a, 'skill')[0][1] / animSpeed(a); a.castLen = a.surgeC + 60; fightSfx(world, a, 'cast', false);
}
{ const base = trySpells; trySpells = function (world, a, input, fromCombo) {
  const i = a.kind === 'player' && isAven(a) && !(a.transcend > 0) && input && input.spell ? surgeSlot(a) : -1, S0 = a.spells && a.spells[i];
  if (i < 0 || !input.spell[i] || a.cds[i] > 0 || (!a.surgeHeld && (a.mp < S0.mp || (fromCombo && !a.hitLanded)))) return base.apply(this, arguments);
  if (!a.surgeHeld) { if (input.mx || input.my) a.dir = input.mx ? (input.mx > 0 ? 1 : 3) : (input.my > 0 ? 2 : 0); surgeCharge(world, a, S0, i); return true; }
  if (typeof AUTO !== 'undefined' && AUTO.on && AUTO.cast === 900 && !enemiesOf(world, a).some(o => !o.dead && Math.hypot(o.x - a.x, (o.y - a.y) * 1.2) < SURGE.r * 0.8)) { AUTO.cast = 150; return false; }   // (AUTO waits until a foe is in reach)
  const sp = a.spells[i], link = fromCombo || (a.combo > 0 && a.comboT > 0) ? Math.min(10, a.combo) : 0;
  a.surgeHeld = false; a.surgeGo = true; a.cds[i] = sp.cd * (1 - (a.cdr || 0) / 100); a.castSlot = i; castSpell(world, a, sp, link); a.castSlot = null; a.surgeGo = false;
  return true;
}; }
{ const base = keepFightState; keepFightState = function (old, fresh) { const r = base.apply(this, arguments); for (const k of ['surgeC', 'surgeC0', 'surgeT', 'surgeHeld', 'surgeSeen']) if (old[k] !== undefined) fresh[k] = old[k]; return r; }; }
if (typeof NET_ME !== 'undefined') NET_ME.push('surgeC', 'surgeC0', 'surgeHeld');   // (a friend's own meter: net.js)

function surgeGive(pr) {
  if (!pr || (pr.cards || []).some(c => c.sp === SURGE.sp)) return;
  const c = makeCard(SURGE.sp, 1); pr.cards.push(c); (pr.deck = pr.deck || []).push(c.uid);
  pr.spells = pr.spells || [null, null, null]; pr.spells[0] = c.uid;
}
{ const base = newProfile; newProfile = function (cls) { const pr = base.apply(this, arguments); if (isAven({ cls })) surgeGive(pr); return pr; }; }
{ const base = profileStats; profileStats = function (pr) { if (pr && pr.cards && isAven(pr)) surgeGive(pr); return base.apply(this, arguments); }; }

// the charge under his feet: 0 to 100% (over his head it fell on the title; drawn late, so nothing covers it)
{ const base = drawActor; drawActor = function (a, now, ...r) {
  const out = base.call(this, a, now, ...r);
  if (a && (a.surgeHeld || a.surgeC > 0 || (a.anim === 'skill' && a.surgeT > 0)) && isAven(a) && !a.dead) { const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => surgeBar(a)); }
  return out;
}; }
// (a glossy pill like a foe's health bar: world.js drawNameplate; blue, and white-gold rimmed when full)
function surgeBar(a) {
  const k = a.surgeC > 0 ? Math.min(0.99, 1 - a.surgeC / a.surgeC0) : 1, W = 40, H = PIXBAR.h, x = Math.round(a.x - W / 2), y = Math.round(a.y) + 6, ix = x + 2, iy = y + 2, iw = W - 4, ih = H - 4, fw = Math.round(iw * k);
  ctx.fillStyle = 'rgba(20,8,16,0.35)'; pxRound(x + 1, y + 1, W, H, 2);
  ctx.fillStyle = k < 1 ? PIXBAR.line : '#ffe9a0'; pxRound(x, y, W, H, 2);
  ctx.fillStyle = '#16203c'; pxRound(ix, iy, iw, ih, 1);
  if (fw > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, fw, ih); ctx.clip();
    ctx.fillStyle = k < 1 ? '#2f9bf0' : '#7fd0ff'; pxRound(ix, iy, Math.max(fw, 3), ih, 1); ctx.fillStyle = '#1866bc'; ctx.fillRect(ix + 1, iy + ih - 1, Math.max(0, fw - 2), 1); ctx.restore();
    if (fw > 4) { ctx.fillStyle = '#b8e6ff'; ctx.fillRect(ix + 2, iy + 1, fw - 4, 1); ctx.fillStyle = '#7cc8ff'; ctx.fillRect(ix + 2, iy + 2, Math.max(0, fw - 6), 1); } if (fw > 3) { ctx.fillStyle = '#ffffff'; ctx.fillRect(ix + 1, iy + 1, 1, 1); }
  }
  text(Math.round(k * 100) + '%', a.x, y + 18, k < 1 ? '#ffffff' : '#ffe9a0', 9);
}

// HIS AURA (the user's own picture and pick, 2026-12-27: "BUILD IT: 5 ground"), only on release and all behind him: while he carries the charge
// it shows in the bar alone. A circle of light on the ground with soft beams rising (assets/surge_light.png, tools/build_surge_light.py): it opens
// as the sword goes up (frames 1-3), stands full at the slam (4), and dies away before the move ends (5-6); one frame melts into the next.
const SURGE_LIGHT = { sheet: 'assets/surge_light.png', w: 170, h: 160, foot: 128, s: 0.6, fade: 190 };
function surgeAura(a) {
  if (a.surgeC > 0) return;
  const S = animSeq(a, 'skill'), t = a.t * animSpeed(a) - S[0][1], rise = S[1][1], u = t - rise; if (t < 0) return;
  const L = SURGE_LIGHT, im = img(L.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const end = seqDur(S) - S[0][1] - rise, out = end - L.fade, al = u < 0 ? Math.min(1, t / 50) : Math.min(1, (end - u) / 60); if (al <= 0) return;
  const q = u < 0 ? 2 * t / rise : u < 60 ? 2 + u / 60 : u < out ? 3 : Math.min(5, 3 + (u - out) / 85), i = Math.floor(q), f = q - i;
  const s = L.s * (u >= 60 && u < out ? 1 + 0.03 * Math.sin((u - 60) / (out - 60) * Math.PI) : 1), x = a.x - L.w * s / 2, y = a.y - (a.z || 0) - L.foot * s;
  ctx.save(); ctx.imageSmoothingEnabled = true; const g0 = ctx.globalAlpha;
  for (const [j, m] of [[i, 1 - f], [i + 1, f]]) if (m > 0 && j < 6) { ctx.globalAlpha = g0 * al * m; ctx.drawImage(im, j * L.w, 0, L.w, L.h, x, y, L.w * s, L.h * s); }
  ctx.restore();
}
{ const base = drawActor; drawActor = function (a, now, ...r) {
  if (a && a.kind === 'player' && isAven(a) && !a.dead) { if (!SURGE_LIGHT.asked) SURGE_LIGHT.asked = !!img(SURGE_LIGHT.sheet); if (a.anim === 'skill') surgeAura(a); }   // (the light is fetched when he, or a friend's, is first seen)
  return base.call(this, a, now, ...r);
}; }

;
// ==== js/levelmarks.js ====
'use strict';
// LEVEL MILESTONES (2026-11-26, the user: "Yes, milestones"). A level card grows for ever; at three levels its frame keeps a
// lasting mark, calm like the rest of the game:
//   LV 25  a soft shimmer: a faint band of light drifts across the card every few seconds
//   LV 50  a glowing ring: a soft light round the card's edge, breathing slowly, in the card's own ink
//   LV 100 a golden edge: a pixel gold border round the card, with a small gem at each corner
// Marks build up (a LV 100 card has all three). Drawn over the big card (front and back, not mid-flip) and the small card.
// Reaching one says so once, with a gentle toast.
const LVM = { marks: [25, 50, 100], shimmerMs: 7000 };
const lvmRect = (F, x0, y0, w0, h0) => { let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; } return { x: x0 + (w0 - w) / 2, y: y0 + (h0 - h) / 2, w, h }; };
function lvmDraw(c, F, x0, y0, w0, h0) {
  const L = (c && c.hl && c.hl.lv) || 1; if (L < LVM.marks[0]) return;
  const r = lvmRect(F, x0, y0, w0, h0), t = performance.now(), ink = hsInk(c), ap = Math.max(1, r.w / F.W * F.grid);
  ctx.save();
  if (L >= 25 && r.w >= 40) {   // the shimmer: a slanted soft band crossing the card, then a long rest
    const p = (t % LVM.shimmerMs) / LVM.shimmerMs * 2.2 - 0.6, bx = r.x + p * r.w;
    if (p > -0.4 && p < 1.4) {
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      const g = ctx.createLinearGradient(bx - r.w * 0.25, r.y, bx + r.w * 0.25, r.y + r.h * 0.35);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.13)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore(); ctx.save();
    }
  }
  if (L >= 50) {   // the glowing ring: the card's ink, breathing slowly round its edge
    const a = 0.28 + 0.14 * Math.sin(t / 1400);
    ctx.globalAlpha = a; ctx.strokeStyle = ink.mid; ctx.shadowColor = ink.mid; ctx.shadowBlur = 8 * RES; ctx.lineWidth = Math.max(1, ap);
    ctx.strokeRect(r.x + ap / 2, r.y + ap / 2, r.w - ap, r.h - ap); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  if (L >= 100) {   // the golden edge: three pixel rows of gold, light inside, dark outside, and a small gem in each corner
    [['#6a4208', 0], ['#ffd24a', 1], ['#fff4b0', 2]].forEach(([col, i]) => { ctx.strokeStyle = col; ctx.lineWidth = ap; ctx.strokeRect(r.x + (i + 0.5) * ap, r.y + (i + 0.5) * ap, r.w - (2 * i + 1) * ap, r.h - (2 * i + 1) * ap); });
    const gs = Math.max(2, ap * 3);
    for (const [gx, gy] of [[r.x, r.y], [r.x + r.w - gs, r.y], [r.x, r.y + r.h - gs], [r.x + r.w - gs, r.y + r.h - gs]]) {
      ctx.fillStyle = '#6a4208'; ctx.fillRect(gx, gy, gs, gs); ctx.fillStyle = ink.mid; ctx.fillRect(gx + ap * 0.75, gy + ap * 0.75, gs - ap * 1.5, gs - ap * 1.5); ctx.fillStyle = '#ffffff'; ctx.fillRect(gx + ap * 0.75, gy + ap * 0.75, Math.max(1, ap * 0.6), Math.max(1, ap * 0.6));
    }
  }
  ctx.restore();
}
{ const base = drawHollowCardBig; drawHollowCardBig = (c, x0, y0, w0, h0, now, opt = {}) => {
  const r = base(c, x0, y0, w0, h0, now, opt);
  const flipping = typeof HS_VIEW !== 'undefined' && HS_VIEW && c && HS_VIEW.uid === c.uid && performance.now() - HS_VIEW.t < (typeof HS_FLIP_MS === 'number' ? HS_FLIP_MS : 400);
  if (r !== false && c && c.hl && !flipping) lvmDraw(c, hsFrameBig(c), x0, y0, w0, h0);
  return r; }; }
{ const base = drawHollowMini; drawHollowMini = (c, x0, y0, w0, h0, now, opt = {}) => {
  const r = base(c, x0, y0, w0, h0, now, opt); if (r !== false && c && c.hl && !opt.dim) lvmDraw(c, hsFrameMini(c), x0, y0, w0, h0); return r; }; }
// reaching a mark: a gentle note, once
{ const base = hsoulLevelUp; hsoulLevelUp = (game, w, c) => {
  const r = base(game, w, c), L = c && c.hl && c.hl.lv, say = { 25: 'a soft shimmer now drifts across its frame', 50: 'a glowing ring now breathes round its frame', 100: 'its frame is edged in gold for good' }[L];
  if (say) game.toast(`${cardName(c)} reached LEVEL ${L}: ${say}`, '#ffe9a8');
  return r; }; }

;
//# sourceMappingURL=zch_30.js.map
