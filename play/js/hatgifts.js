'use strict';
// K5 HATS AND WALLPAPERS (batch 6, 2026-11-27, the user said BUILD IT): a light cosmetics layer that only ever arrives as a gift.
//   HATS        six small pixel hats drawn on the hero's head (in the world, the arena and every hero preview). The head is found
//               per animation frame from the body's own pixels (the top row and the width just under it), so a hat follows the
//               hero through walks, swings and casts, on any body from the character maker. Chosen at the Stylist (and the
//               MIRROR, the same screen): the HAT button in the preview's top right corner, or H (C on a gamepad's X).
//   WALLPAPERS  the house's own back wall, recoloured (the Soul Frames / luxhome.js way: a CSS filter, baked once into the room's
//               picture when you walk in), for every house style. Chosen at the house's wardrobe, on the new Wallpaper row.
//   HOW THEY COME  by letter (mail.js sendMail): on the holidays mail.js already knows (Hollow-Night, Winter Hearth, New Year),
//               one per holiday per year (key cos-<holiday>-<year>), and at each season's end (season.js, key cos-season-<no>).
//               Each occasion hands out its own list in order and never one you own or one still waiting in a letter; the
//               letter carries a loaf of bread too, and the hat or wallpaper is yours when you CLAIM it.
// Saved (all optional, old saves simply have none): pr.hats = [hat id] owned, pr.look.hat worn, pr.wallpapers = [id] owned,
// pr.home.wallpaper worn. A worn id you do not own is ignored, never drawn.
const HATG = {
  col: '#ffd0e8', sink: 4, heads: new WeakMap(), canv: {},
  btn: { x: 250, y: 60, w: 36, h: 14 }, box: { x: 304, y: 46, w: 322, h: 288 }, rowH: 30,
  // px: rows of the picture (k is the dark edge); sink: how many of its rows sit below the top of the head
  hats: {
    pumpkin: { name: 'Pumpkin Cap', from: 'Hollow-Night', sink: 4,
      pal: { k: '#2a160c', O: '#f08a2a', o: '#b8561a', g: '#5aa040', h: '#ffc070' },
      px: ['.....kk.....', '....kgk.....', '..kkkkkkkk..', '.khOoOOoOOk.', 'kOOOoOOoOOOk', 'kOOOoOOoOOOk', '.kkkkkkkkkk.'] },
    witch: { name: 'Lantern Witch Hat', from: 'Hollow-Night', sink: 4,
      pal: { k: '#1a1028', P: '#5a3a8a', Y: '#ffd23f' },
      px: ['........kk...', '.......kPk...', '......kPPk...', '.....kPPPk...', '....kPPPPk...', '....kYYYYk...', '..kkPPPPPPkk.', '.kPPPPPPPPPPk', '..kkkkkkkkkk.'] },
    hearthcap: { name: 'Winter Hearth Cap', from: 'Winter Hearth', sink: 4,
      pal: { k: '#2a1010', R: '#d23a3a', r: '#ff7a6a', W: '#f4f4f0', w: '#c8d0d8' },
      px: ['.....kkk.....', '....kWWWk....', '....kkkkk....', '...kRRRRRk...', '..kRRRRRRRk..', '..kRrRRRRRk..', '.kWWWWWWWWWk.', '.kWwWWwWWwWk.', '..kkkkkkkkk..'] },
    party: { name: 'New Year Party Hat', from: 'New Year', sink: 2,
      pal: { k: '#141a30', Y: '#ffe070', B: '#4a7ae0', G: '#ffd23f' },
      px: ['....Y....', '...kYk...', '...kBk...', '..kBGBk..', '..kGBGk..', '.kBGBGBk.', '.kGBGBGk.', 'kBGBGBGBk', '.kkkkkkk.'] },
    flowers: { name: 'Flower Crown', from: 'a season\'s end', sink: 4,
      pal: { k: '#1e2a14', P: '#ff9ac8', y: '#ffe070', Y: '#fff0a0', p: '#ff7ab0', G: '#5ab050' },
      px: ['.kkk..kkk..kkk.', 'kPyPkkYpYkkPyPk', '.kkkGGkkkGGkkk.', 'kGGGGGGGGGGGGGk', '.kkkkkkkkkkkkk.'] },
    straw: { name: 'Straw Sun Hat', from: 'a season\'s end', sink: 4,
      pal: { k: '#3a2810', S: '#e8c870', s: '#c8a050', R: '#d04a3a' },
      px: ['....kkkkk....', '...kSSSSSk...', '...kSsSSSk...', '...kRRRRRk...', 'kkkSSSSSSSkkk', 'kSSSsSSSsSSSk', '.kkkkkkkkkkk.'] },
  },
  // the back wall's colour: f is the filter laid over the style's own wall tiles; col is its swatch
  walls: {
    wp_dusk: { name: 'Hollow-Night Plum', from: 'Hollow-Night', col: '#7a4a9a', f: 'sepia(0.6) hue-rotate(240deg) saturate(1.1) brightness(0.85)' },
    wp_hearth: { name: 'Winter Hearth Red', from: 'Winter Hearth', col: '#c04838', f: 'sepia(0.7) hue-rotate(-30deg) saturate(1.6) brightness(0.95)' },
    wp_stars: { name: 'New Year Midnight', from: 'New Year', col: '#34508a', f: 'sepia(0.6) hue-rotate(190deg) saturate(1.3) brightness(0.72)' },
    wp_meadow: { name: 'Meadow Green', from: 'a season\'s end', col: '#6aa850', f: 'sepia(0.6) hue-rotate(60deg) saturate(1.2) brightness(1.05)' },
    wp_sky: { name: 'Summer Sky', from: 'a season\'s end', col: '#7ab8e0', f: 'sepia(0.5) hue-rotate(160deg) saturate(1.1) brightness(1.2)' },
    wp_amber: { name: 'Harvest Amber', from: 'a season\'s end', col: '#d89a40', f: 'sepia(0.8) saturate(1.6) brightness(1.05)' },
  },
  // each occasion's gifts, in the order they come (hat:<id> or wall:<id>)
  occ: {
    halloween: ['hat:pumpkin', 'wall:wp_dusk', 'hat:witch'],
    christmas: ['hat:hearthcap', 'wall:wp_hearth'],
    newyear: ['hat:party', 'wall:wp_stars'],
    season: ['hat:flowers', 'wall:wp_meadow', 'hat:straw', 'wall:wp_sky', 'wall:wp_amber'],
  },
  occName: { halloween: 'Hollow-Night', christmas: 'Winter Hearth', newyear: 'The New Year', season: 'The season' },
};
const HATG_IDS = Object.keys(HATG.hats);
// ---- owning: old saves have no lists (and a broken one counts as empty)
const hatgHats = pr => (pr && Array.isArray(pr.hats) ? pr.hats : []);
const hatgWalls = pr => (pr && Array.isArray(pr.wallpapers) ? pr.wallpapers : []);
const hatgSplit = tok => { const i = String(tok).indexOf(':'); return [String(tok).slice(0, i), String(tok).slice(i + 1)]; };
const hatgDef = tok => { const [k, id] = hatgSplit(tok); return k === 'hat' ? HATG.hats[id] : k === 'wall' ? HATG.walls[id] : null; };
const hatgHas = (pr, tok) => { const [k, id] = hatgSplit(tok); return (k === 'hat' ? hatgHats(pr) : hatgWalls(pr)).includes(id); };
const hatgLabel = tok => { const D2 = hatgDef(tok), [k] = hatgSplit(tok); return D2 ? (k === 'hat' ? `the ${D2.name}` : `${D2.name} wallpaper`) : ''; };
// the hat you wear, if it is one you own
const hatgWorn = pr => { const h = pr && pr.look && pr.look.hat; return h && HATG.hats[h] && hatgHats(pr).includes(h) ? h : null; };
const hatgWallWorn = pr => { const w = pr && pr.home && pr.home.wallpaper; return w && HATG.walls[w] && hatgWalls(pr).includes(w) ? w : null; };
function hatgGrant(pr, tok) {
  const [k, id] = hatgSplit(tok); if (!hatgDef(tok) || hatgHas(pr, tok)) return false;
  if (k === 'hat') { if (!Array.isArray(pr.hats)) pr.hats = []; pr.hats.push(id); } else { if (!Array.isArray(pr.wallpapers)) pr.wallpapers = []; pr.wallpapers.push(id); }
  return true;
}
// a letter still holding it, not yet claimed
const hatgPending = (pr, tok) => (pr.mail || []).some(M => M && !M.claimed && M.gifts && M.gifts.cos === tok);

// ---------------------------------------------------------------- the letters
function hatgSend(game, occ, key) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || !HATG.occ[occ] || (pr.mailKeys || {})[key]) return null;
  const tok = HATG.occ[occ].find(t => !hatgHas(pr, t) && !hatgPending(pr, t)); if (!tok) return null;
  const D2 = hatgDef(tok), hat = hatgSplit(tok)[0] === 'hat', who = HATG.occName[occ];
  const text = hat
    ? `${who} came round again, and the town wanted you to have something to wear for it: the ${D2.name}. Put it on at the Stylist or the Mirror (the HAT button). There is a warm loaf in here too.`
    : `${who} came round again, and the town rolled up a little something for your home: ${D2.name} wallpaper. Hang it at the wardrobe in your house. There is a warm loaf in here too.`;
  return sendMail(game, { key, from: occ === 'season' ? 'The Hunters\' Guild' : 'Everyone in Hearthvale', title: hat ? `A gift to wear: ${D2.name}` : `A gift for home: ${D2.name}`, text,
    gifts: { items: { bread: 1 }, cos: tok } });
}
// the holidays: with the mailbox's own daily check (only on the day it really runs)
{
  const base = mailCalendar;
  mailCalendar = (game, t = Date.now()) => {
    const pr = game.profile, fresh = pr && pr.mailDay !== dayNo(t);
    const r = base(game, t);
    if (fresh) { try { const H = mailHoliday(t); if (H && HATG.occ[H.id]) hatgSend(game, H.id, `cos-${H.id}-${new Date(t).getFullYear()}`); } catch (e) { console.warn('hat gift letter', e); } }
    return r;
  };
}
// a season's end
{
  const base = seasonTick;
  seasonTick = game => {
    const pr = game.profile, no = pr && pr.season ? pr.season.no : null;
    const r = base(game);
    if (no != null && pr.season && pr.season.no > no) { try { hatgSend(game, 'season', `cos-season-${no}`); } catch (e) { console.warn('season gift letter', e); } }
    return r;
  };
}
// claiming the letter gives the hat or wallpaper
{
  const base = mailClaim;
  mailClaim = (game, M, ...a) => {
    const tok = M && !M.claimed && M.gifts && M.gifts.cos;
    const r = base(game, M, ...a), pr = game.profile;
    if (r && tok && pr && hatgGrant(pr, tok)) {
      game.toast(hatgSplit(tok)[0] === 'hat' ? `New hat: ${hatgDef(tok).name} · wear it at the Stylist` : `New wallpaper: ${hatgDef(tok).name} · hang it at your wardrobe`, HATG.col);
      game.save();
    }
    return r;
  };
}
{ const base = mailGiftLine; mailGiftLine = M => { const s = base(M), tok = M && M.gifts && M.gifts.cos; return tok && hatgDef(tok) ? [s, hatgLabel(tok)].filter(Boolean).join(' · ') : s; }; }

// ---------------------------------------------------------------- drawing a hat
// the picture, baked once into a little canvas
function hatgCanvas(id) {
  if (HATG.canv[id]) return HATG.canv[id];
  const H = HATG.hats[id]; if (!H) return null;
  const w = Math.max(...H.px.map(r => r.length)), h = H.px.length, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  H.px.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = H.pal[row[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
  return (HATG.canv[id] = c);
}
// where the head is in a body frame: its top row and the middle of the head a few rows below it (from the frame's own pixels,
// worked out once per frame); null until the picture has loaded. Falls back to the frame's top middle if pixels can't be read.
function hatgHead(bank, fi) {
  const image = bank && (bank.canvas || img(bank.imgs ? bank.imgs[0] : bank.img)), r = bank && bank.frames && bank.frames[fi];
  if (!image || !r || image.complete === false || !(image.naturalWidth || image.width)) return null;
  let M = HATG.heads.get(image); if (!M) { M = new Map(); HATG.heads.set(image, M); }
  if (M.has(fi)) return M.get(fi);
  // (Aven's sheet says where his head is: his sword and his glow stand higher than his hair)
  if (bank.den && r[8] != null) { const o = { top: r[8], cx: r[9] }; M.set(fi, o); return o; }
  let out = { top: 0, cx: r[2] / 2 };
  try {
    const D = bank.den ? bank.den / (r[7] || 1) : 1, w = Math.max(1, Math.round(r[2])), h = Math.max(1, Math.round(r[3])), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); if (r[6]) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(image, r[0], r[1], Math.round(r[2] * D), Math.round(r[3] * D), 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data, on = (x, y) => px[(y * w + x) * 4 + 3] > 80;
    let top = -1; for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (on(x, y)) { top = y; break; }
    if (top >= 0) {
      // (the widest row of the first few under the top: the hair's full width, not one spike)
      let best = null; for (let y = top; y < Math.min(h, top + 6); y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (on(x, y)) { if (a < 0) a = x; b = x; } if (a >= 0 && (!best || b - a > best[1] - best[0])) best = [a, b]; }
      out = { top, cx: best ? (best[0] + best[1] + 1) / 2 : w / 2 };
    }
  } catch (e) { /* (pixels blocked, e.g. opened from file://: the frame's top middle) */ }
  M.set(fi, out); return out;
}
// the hat on the body frame `e` drawn with its feet at (x, y) in the current transform; dir 3 (facing left) mirrors it
function hatgDraw(body, e, x, y, id, dir) {
  const c = hatgCanvas(id), H = HATG.hats[id]; if (!c || !e || !body) return;
  const r = body.frames[e[0]], P = r && hatgHead(body, e[0]); if (!P) return;
  const hx = x + e[2] + r[4] + P.cx, hy = y + e[3] + r[5] + P.top + (H.sink != null ? H.sink : HATG.sink);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (dir === 3) { ctx.translate(Math.round(hx), 0); ctx.scale(-1, 1); ctx.drawImage(c, Math.round(-c.width / 2), Math.round(hy - c.height)); }
  else ctx.drawImage(c, Math.round(hx - c.width / 2), Math.round(hy - c.height));
  ctx.restore();
}
// the hero in the world (and the arena): the actor carries the hat it wears
{
  const base = makePlayerActor;
  makePlayerActor = (profile, ...a) => { const A = base(profile, ...a); if (A) A.hat = hatgWorn(profile); return A; };
}
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    const r = base(a, now, opts);
    if (a && a.hat && a.kind === 'player' && !a.dead && !a.away && !a.driving && !a.riding && !a.drawSelf && a.banks && a.banks.body) {
      try {
        const e = seqFrame(animSeq(a, a.anim), a.t, a.loop, animSpeed(a));
        ctx.save(); ctx.globalAlpha = a.alpha ?? 1; hatgDraw(a.banks.body, e, a.x, a.y - a.z, a.hat, a.dir); ctx.restore();
      } catch (e2) { /* a hat never stops the hero drawing */ }
    }
    return r;
  };
}
// every hero preview (the Stylist, the hub, hero cards): the look's hat
{
  const base = drawPlayerPreview;
  drawPlayerPreview = (cls, look, wlook, anim, dir, x, y, scale, now, center = false) => {
    const r = base(cls, look, wlook, anim, dir, x, y, scale, now, center);
    if (look && look.hat && HATG.hats[look.hat]) {
      try {
        const B = playerBanks(cls, look, wlook), seq = (B.anims[anim] || B.anims.idle)[dir], e = seqFrame(seq, now, true);
        if (e) {
          let X = x; if (center) { const q = B.body.frames[e[0]]; if (q) X -= (e[2] + q[4] + q[2] / 2) * scale; }
          ctx.save(); ctx.translate(X, y); ctx.scale(scale, scale); hatgDraw(B.body, e, 0, 0, look.hat, dir); ctx.restore();
        }
      } catch (e2) { /* (a hat never stops the preview) */ }
    }
    return r;
  };
}

// ---------------------------------------------------------------- the Stylist: the HAT button and the hat picker
// the look carries the hat (only when one is worn, so looks without one stay exactly as they were)
{ const base = lookOf; lookOf = m => { const L = base(m); if (m && m.hat && HATG.hats[m.hat]) L.hat = m.hat; return L; }; }
{
  const base = customMenu;
  customMenu = (cls, profile) => { const out = base(cls, profile); out.hat = profile ? hatgWorn(profile) : null; out.startKey = customLookKey(lookOf(out)); return out; };
}
{ const base = wardrobeWear; wardrobeWear = (m, L, ...a) => { const r = base(m, L, ...a); m.hat = L && L.hat && hatgHats(GAME.profile).includes(L.hat) ? L.hat : null; return r; }; }
const hatgList = () => [null, ...HATG_IDS];
function hatgOpen(game, m) { const L = hatgList(); m.hatPick = { cur: Math.max(0, L.indexOf(m.hat || null)), was: m.hat || null }; }
function hatgPickInput(game, m) {
  const P = m.hatPick, L = hatgList(), pr = game.profile, k = navInput(), B = HATG.box;
  const own = id => !id || hatgHats(pr).includes(id);
  const close = () => { m.hatPick = null; consume(...KEYS_OK, ...KEYS_BACK); mouse.click = false; };
  if (k.u) P.cur = (P.cur + L.length - 1) % L.length;
  if (k.d) P.cur = (P.cur + 1) % L.length;
  if (k.u || k.d) { const id = L[P.cur]; m.hat = own(id) ? id : P.was; }   // (an owned hat shows on the hero at once)
  let pick = k.ok ? P.cur : -1;
  L.forEach((id, i) => { if (clicked(B.x + 10, B.y + 30 + i * HATG.rowH, B.w - 20, HATG.rowH - 4)) pick = i; });
  if (k.back || (mouse.click && !clicked(B.x, B.y, B.w, B.h))) { m.hat = P.was; close(); return; }
  if (pick < 0) return;
  P.cur = pick; const id = L[pick];
  if (!own(id)) { game.toast(`The ${HATG.hats[id].name} comes in a letter at ${HATG.hats[id].from}`, '#c9c1a8'); mouse.click = false; return; }
  m.hat = id; close();
  game.toast(id ? `Wearing the ${HATG.hats[id].name} · SAVE LOOK to keep it` : 'No hat · SAVE LOOK to keep it', '#ffe9a8');
}
{
  const base = updateCustom;
  updateCustom = (game, m, dt) => {
    if (m.edit && m.hatPick) { m.dirT += dt; hatgPickInput(game, m); return; }
    if (m.edit && game.profile) {
      const B = HATG.btn, row = customRows(m)[m.row];
      if (clicked(B.x, B.y, B.w, B.h) || (row !== 'name' && hit('KeyH', 'KeyC'))) { consume('KeyH', 'KeyC'); mouse.click = false; hatgOpen(game, m); return; }
    }
    return base(game, m, dt);
  };
  const dc = drawCustom;
  drawCustom = (game, m, now) => {
    const r = dc(game, m, now);
    if (m.edit && game.profile) {
      const B = HATG.btn; panel(B.x, B.y, B.w, B.h, HATG.col, 'rgba(48,32,20,0.92)'); text('Hat (H)', B.x + B.w / 2, B.y + B.h / 2 + 0.5, HATG.col, 7);
      if (m.hatPick) hatgDrawPicker(game, m, now);
    }
    return r;
  };
}
function hatgDrawPicker(game, m, now) {
  const B = HATG.box, P = m.hatPick, L = hatgList(), pr = game.profile;
  panel(B.x, B.y, B.w, B.h, '#c9a85a', 'rgba(20,13,8,0.97)');
  text('HATS', B.x + B.w / 2, B.y + 15, '#ffd23f', 12);
  L.forEach((id, i) => {
    const y = B.y + 30 + i * HATG.rowH, on = P.cur === i, own = !id || hatgHats(pr).includes(id), H = id && HATG.hats[id];
    panel(B.x + 10, y, B.w - 20, HATG.rowH - 4, on ? '#ffd23f' : '#5a5040', on ? 'rgba(70,55,20,0.95)' : 'rgba(30,20,13,0.92)');
    const c = id && hatgCanvas(id);
    if (c) { ctx.save(); ctx.imageSmoothingEnabled = false; if (!own) ctx.globalAlpha = 0.35; ctx.drawImage(c, Math.round(B.x + 34 - c.width), Math.round(y + 13 - c.height), c.width * 2, c.height * 2); ctx.restore(); }
    else text('—', B.x + 34, y + 13, '#c9c1a8', 10);
    text(id ? (own ? H.name : '? ? ?') : 'No hat', B.x + 60, y + 9, own ? '#ffffff' : '#a8a090', 9, 'left');
    text(id ? (own ? (m.hat === id ? 'wearing it' : 'yours') : `comes in a letter at ${H.from}`) : 'your own hair', B.x + 60, y + 19, own ? '#c9c1a8' : '#a8a090', 7, 'left');
    if (id && own && m.hat === id) text('✔', B.x + B.w - 24, y + 13, '#8fffb0', 9);
  });
  text('↑↓ choose · Enter wear · Esc back · hats come in holiday and season letters', B.x + B.w / 2, B.y + B.h - 10, '#c9c1a8', 7);
}

// ---------------------------------------------------------------- wallpapers: the house's back wall, recoloured
const hatgWallTile = (map, S, x, y) => { const v = map.ground[y * map.w + x]; return ((v & 0xff) - 1) === S.wall; };
// the room's picture with its back wall (the style's own wall tiles in rows 1-2; the windows stay) through the wallpaper's filter
function hatgPaper(bg, map, S, wp) {
  if (!bg || bg.chunks || !map || !map.ground || !S || !bg.width) return bg;
  const c = document.createElement('canvas'); c.width = bg.width; c.height = bg.height;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0);
  g.filter = HATG.walls[wp].f;
  for (let y = 1; y <= 2 && y < map.h; y++) for (let x = 0; x < map.w; x++) if (hatgWallTile(map, S, x, y)) g.drawImage(bg, x * T, y * T, T, T, x * T, y * T, T, T);
  g.filter = 'none';
  return c;
}
{
  const base = enterHome;
  enterHome = (game, ...a) => {
    const r = base(game, ...a), w = game.world, pr = game.profile;
    try {
      const wp = hatgWallWorn(pr);
      if (wp && w && w.home && !w.hall) { const H = homeOf(pr), key = HOME_LAYOUTS[H.layout || 0]; w.bg = hatgPaper(w.bg, MAPS[key] || WG_MAPS[key], HOME_STYLES[H.layout || 0], wp); }
    } catch (e) { console.warn('wallpaper', e); }
    return r;
  };
}
const hatgWallList = pr => [null, ...Object.keys(HATG.walls).filter(id => hatgWalls(pr).includes(id))];
{
  const wr = wardrobeRows;
  wardrobeRows = pr => {
    const rows = wr(pr), wp = hatgWallWorn(pr), n = hatgWalls(pr).filter(id => HATG.walls[id]).length;
    const row = { k: 'wallp', draw: (x, y) => { ctx.fillStyle = wp ? HATG.walls[wp].col : '#7a6450'; rrect(ctx, x - 7, y - 7, 14, 14, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - 6.5, y - 6.5, 13, 13, 3); ctx.stroke(); },
      name: `Wallpaper: ${wp ? HATG.walls[wp].name : 'the style\'s own'}${n ? ` (${n} owned)` : ''}`,
      sub: n ? '← → change the back wall · more come in holiday and season letters' : 'none yet · wallpapers come in holiday and season letters' };
    const i = rows.findIndex(r => r.k === 'rest'); rows.splice(i < 0 ? rows.length : i, 0, row);
    return rows;
  };
  const base = updateWardrobe;
  updateWardrobe = (game, m, ...a) => {
    const pr = game.profile, rows = wardrobeRows(pr), r = rows[m.cur];
    if (r && r.k === 'wallp') {
      const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0, ok = hit(...KEYS_OK);
      if (lr || ok) {
        const L = hatgWallList(pr);
        if (L.length < 2) game.toast('No wallpapers yet · they come in holiday and season letters', '#c9c1a8');
        else {
          const H = homeOf(pr), i = Math.max(0, L.indexOf(hatgWallWorn(pr))); H.wallpaper = L[(i + (lr || 1) + L.length) % L.length];
          game.save();
          const w = game.world;   // (back in through the door, the way the wardrobe's other rows restyle the room)
          if (w && w.home && !w.hall && game.outside) { const out = game.outside; game.world = out; game.outside = null; out.player = w.player; out.actors.push(...w.actors.filter(x => x === w.player || (x.ally && x.owner === w.player))); enterHome(game); game.menu = m; }
        }
        consume('ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', ...KEYS_OK);
      }
    }
    return base(game, m, ...a);
  };
}
