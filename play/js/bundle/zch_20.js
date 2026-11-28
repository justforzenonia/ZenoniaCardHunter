'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_20.js'] = 1;
// ==== js/lanternnight.js ====
'use strict';
// K8 LANTERN NIGHT (batch 6, 2026-11-27, the user: "BUILD IT"): a calm weekly festival in Hearthvale once the story is won
// (pr.story.done, the Sun Sovereign fallen; the same flag that starts Chapter VII, homecoming.js).
// WHEN: every Saturday evening by the real clock, from 6 pm until 4 am (the small hours count as Saturday night). The game's own
// day is only 12 minutes long (daynight.js), so a festival tied to its dusk would come round every few minutes; the real
// Saturday evening makes it one evening a week, and the game is played in the evening, before bed.
// WHAT (no fighting, nothing to do unless you want to):
//   - paper lanterns float up gently from the plaza (the Homecoming festival's sky lanterns, homecoming.js hwSky), brighter
//     after dark, a few at a time
//   - up to five of the townsfolk out today leave what they were doing (or come out of their houses at night) and gather on the
//     plaza round the fountain, facing it; afterwards they go back to their day
//   - the market stall by the fountain (winterhearth.js) opens with a festival vendor: the season week's meal and a few
//     sweets, its lanterns in the week's colour (season.js SEASON_WEEKS)
//   - now and then, near the fountain, a soft music-box phrase (cues.js cueNote; off with the chimes setting)
//   - one gentle line when it begins (once per Saturday: pr.lanternNight keeps that Saturday's day number; old saves have none)
// Test: window.__lnForce = true / false.
const LNX = { vendor: '121', from: 18, until: 4, gather: 5, chimeMs: [8000, 14000], chimeNear: 260, vol: 0.03,
  notes: [523, 587, 659, 784, 880],
  // where the gathered folk stand (village tiles, all on the plaza's open sand, off the road and clear of everyone's spot)
  spots: [[19.4, 15.3], [28.8, 15.3], [20.4, 20.4], [25.9, 20.3], [29.3, 20.9]],
  sweets: [['toastberry', 40], ['compote', 90], ['warmmilk', 70]],
  sky: [], skyAt: 0, last: 0,
};
const lnxWon = pr => !!(pr && pr.story && pr.story.done);
// is it Saturday evening (or the small hours after it)?
function lnxTime(t = Date.now()) {
  const d = new Date(t), day = d.getDay(), h = d.getHours();
  return (day === 6 && h >= LNX.from) || (day === 0 && h < LNX.until);
}
// the day number of this Saturday (the small hours belong to the evening before)
const lnxKey = (t = Date.now()) => dayNo(t - LNX.until * 3600000);
function lnxOn() {
  if (typeof window.__lnForce === 'boolean') return window.__lnForce;
  const pr = window.GAME && GAME.profile; if (!lnxWon(pr)) return false;
  const t = Date.now(); if (lnxOn.at && t - lnxOn.at < 1000) return lnxOn.v;
  lnxOn.at = t; lnxOn.v = lnxTime(t); return lnxOn.v;
}
// this season week's theme (read without starting a season on a profile that has none)
function lnxWeek() {
  const pr = window.GAME && GAME.profile, S = pr && pr.season;
  return SEASON_WEEKS[S ? Math.max(0, Math.min(3, seasonWeekNo(S))) : 0];
}
// the festival vendor's list: the week's meal, then the sweets ([id, price, sub])
function lnxRows(pr) {
  const W = lnxWeek(), out = [];
  if (W && ITEMS[W.meal]) out.push([W.meal, 600, `${W.name} · ${ITEMS[W.meal].desc}`]);
  for (const [id, price] of LNX.sweets) out.push([id, price]);
  return out;
}
// THE GATHERING: a few of Hearthvale's folk walk to the fountain, and back again afterwards
const lnxSpot = i => ({ x: LNX.spots[i][0] * T + TOWN_OX, y: LNX.spots[i][1] * T + TOWN_OY });
function lnxGather(w, on) {
  const folk = w.actors.filter(a => a._lnx);
  if (!on) {
    for (const a of folk) { const K = a._lnx; a.home = K.home; Object.assign(a.ai, { still: K.still, roam: K.roam, walk: false, t: 0 }); delete a._lnx; }
    return;
  }
  if (folk.length < LNX.gather && !w._lnxPicked) {
    w._lnxPicked = true;
    const pool = w.actors.filter(a => a.kind === 'npc' && a.role === 'folk' && a.ai && !a.ai.nightOnly && !a._lnx && a.home && a.home.x >= TOWN_OX - 4)
      .sort((a, b) => Math.hypot(a.home.x - ALTAR_W.x, a.home.y - ALTAR_W.y) - Math.hypot(b.home.x - ALTAR_W.x, b.home.y - ALTAR_W.y)).slice(0, LNX.gather);
    pool.forEach((a, i) => { a._lnx = { i, home: a.home, still: a.ai.still, roam: a.ai.roam, t0: performance.now() }; a.away = false; a.home = lnxSpot(i); });
  }
  for (const a of w.actors) {
    const K = a._lnx; if (!K) continue;
    const S = lnxSpot(K.i), d = Math.hypot(S.x - a.x, S.y - a.y);
    a.away = false;
    if (d <= 4) { a.ai.still = true; a.ai.walk = false; a.dir = dirTo(ALTAR_W.x - a.x, ALTAR_W.y - a.y); continue; }
    // walking there; if something keeps them from it for long, they are simply there (only off screen)
    if (performance.now() - K.t0 > 25000 && !lnxSeen(w, a)) { a.x = S.x; a.y = S.y; continue; }
    Object.assign(a.ai, { still: false, roam: false, walk: true, tx: S.x, ty: S.y, t: 4000 });
  }
}
function lnxSeen(w, a) { const c = w.cam, Z = w.zoom || ZOOM; return !!c && a.x > c.x - 20 && a.x < c.x + VW / Z + 20 && a.y > c.y - 40 && a.y < c.y + VH / Z + 40; }
// the gathered folk stay out after dark while it lasts (folkday.js sends the rest indoors)
{
  const base = folkNight;
  folkNight = (w, n, ...r) => { if (n._lnx) { n.away = false; return false; } return base(w, n, ...r); };
}
// the festival's own tick: the line that announces it, the gathering, the music box
{
  const base = dailyTick;
  dailyTick = (game, w, ...r) => {
    const out = base(game, w, ...r);
    try { lnxTick(game, w); } catch (e) { if (!lnxTick.warned) { lnxTick.warned = true; console.warn('lantern night', e); } }
    return out;
  };
}
function lnxTick(game, w) {
  const pr = game.profile; if (!pr || !w || !w.overworld) return;
  const on = lnxOn();
  if (!on) { if (w.actors.some(a => a._lnx)) lnxGather(w, false); w._lnxPicked = false; return; }
  const key = lnxKey();
  if (pr.lanternNight !== key && !game.menu) { pr.lanternNight = key; game.toast('☾ Lantern Night in Hearthvale: lanterns over the fountain this evening', '#ffd8a0'); }
  lnxGather(w, true);
  // a soft music-box phrase now and then, near the fountain
  const now = performance.now(), p = w.player;
  if (now < LNX.chimeNext) return;
  LNX.chimeNext = now + LNX.chimeMs[0] + Math.random() * (LNX.chimeMs[1] - LNX.chimeMs[0]);
  if (!whxInTown(w) || !p || Math.hypot(p.x - ALTAR_W.x, p.y - ALTAR_W.y) > LNX.chimeNear) return;
  if ((typeof SET !== 'undefined' && SET.chimes === false) || typeof cueNote !== 'function' || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (!A) return;
  const k = Math.floor(Math.random() * 3), ph = [LNX.notes[k], LNX.notes[k + 2], LNX.notes[k + 1]];
  ph.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.02 + i * 0.42, LNX.vol));
}
// THE SKY LANTERNS: drawn over the night's tint (after drawDayNight, with the weather), rising from the plaza
{
  const base = drawWeather;
  drawWeather = (w, now, ...r) => {
    const out = base(w, now, ...r);
    try { lnxSky(w, now); } catch (e) { if (!lnxSky.warned) { lnxSky.warned = true; console.warn('lantern night sky', e); } }
    return out;
  };
}
function lnxSky(w, now) {
  const dt = Math.max(0, Math.min(100, now - (LNX.last || now))); LNX.last = now;
  if (!lnxOn() || !whxInTown(w) || !w.cam || typeof hwSky !== 'function') { LNX.sky.length = 0; return; }
  const cam = w.cam, Z = w.zoom || ZOOM;
  // a new one every second or two, from the plaza round the fountain; at most a dozen in the air
  if (now > LNX.skyAt && LNX.sky.length < 12) {
    LNX.skyAt = now + 1300 + Math.random() * 1300;
    LNX.sky.push({ wx: ALTAR_W.x + (Math.random() - 0.5) * 180, wy: ALTAR_W.y + 10 + Math.random() * 40, v: 0.006 + Math.random() * 0.005, t: 0, c: Math.floor(Math.random() * 3) });
  }
  for (const L of LNX.sky) { L.t += dt; L.wy -= dt * L.v; }
  // (gone once well above the screen's top)
  for (let i = LNX.sky.length - 1; i >= 0; i--) if ((LNX.sky[i].wy - cam.y) * Z < -20) LNX.sky.splice(i, 1);
  const night = typeof nightK === 'function' ? nightK(GAME.profile) : 0;
  const m = { sky: LNX.sky.map(L => ({ x: (L.wx - cam.x) * Z, y: (L.wy - cam.y) * Z, t: L.t, c: L.c })) };
  ctx.save(); hwSky(m, 0.55 + 0.45 * night); ctx.restore();
}

;
// ==== js/hatgifts.js ====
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
  let out = { top: 0, cx: r[2] / 2 };
  try {
    const w = Math.max(1, r[2]), h = Math.max(1, r[3]), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(image, r[0], r[1], w, h, 0, 0, w, h);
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

;
// ==== js/momentletters.js ====
'use strict';
// K6 LETTERS AFTER BIG MOMENTS (batch 6, 2026-11-27, the user said BUILD IT): someone writes a short warm letter after
//   a zone Guardian falls for the first time (journey.js journeyKill)          key ml-guard-<zone>
//   a story chapter ends, each chapter (chapters.js storyTick, S.ch moves on)  key ml-ch-<chapter>
//   a level card reaches LV 10 for the first time (hollowsoul.js hsoulLevelUp) key ml-lv10-<card kind>
// Your partner writes after a Guardian and a LV 10 card (if you have one with you, alive; signed with their name), else someone
// from town (mail.js MAIL_FOLK, each in their own voice); a chapter's end is always the town's letter. Each letter is sent once
// (mail.js sendMail key) and carries a small gift at most: a loaf of bread or a coin or two. Nothing here is saved beyond the
// mailbox's own keys.
const MOML = {
  // each townsperson's voice: news is a short phrase ("the Guardian of the Fields has fallen"); g is their small gift
  folk: {
    'Farmer Tilda': { g: { items: { bread: 1 } }, t: n => `Word reached the farm that ${n}. I baked a loaf the moment I heard. It is still warm, so eat it now.` },
    'Little Pip': { g: { coins: 1 }, t: n => `Everyone is saying ${n}! I told them I knew you first. Here is my lucky coin. You can give it back when you are famous.` },
    'Washer Bree': { g: { items: { bread: 1 } }, t: n => `I heard ${n}. Bring me whatever you tore doing it and I will mend it. I am proud of you, you know.` },
    'Old Corvin': { g: { coins: 1 }, t: n => `The fish were jumping this morning, and then the news came: ${n}. Sit by the water a while. You have earned the quiet.` },
    'Lamplighter Ves': { g: { coins: 1 }, t: n => `I lit an extra lamp on your road tonight, because ${n}. Walk home slow, and walk home safe.` },
    'Sable the Bard': { g: { coins: 2 }, t: n => `${momlCap(n)}, and I have a new verse already. It rhymes "brave" with "came home safe". I will sing it for you soon.` },
    'Herbalist Oona': { g: { items: { bread: 1 } }, t: n => `The spirit trees hummed louder today. I think they knew ${n}. Rest well tonight, hunter.` },
    'Grandfather Rook': { g: { coins: 1 }, t: n => `I hear ${n}. A fine move. Come to the Lantern Table some evening and tell me how you played it.` },
    'Foundrywoman Hale': { g: { coins: 2 }, t: n => `The engines rang like bells when the news came in: ${n}. The whole foundry cheered. A coin or two for your pocket.` },
    'Auntie Ragna': { g: { items: { bread: 1 } }, t: n => `${momlCap(n)}, and I suppose you have not eaten. Here, bread. Eat all of it. Then sleep.` },
    'Tam Two-Mittens': { g: { coins: 1 }, t: n => `I still have not found my mitten, but I did hear ${n}! That is better news than mittens. Much better.` },
    'Young Bram': { g: { coins: 1 }, t: n => `${momlCap(n)}! The Master let me ring the anvil for you. Three times. Very loud.` },
  },
  // the partner's letters, by moment (P: the partner's name, H: the hero's)
  partner: {
    guard: (P, H, what) => `${H}, I saw it fall. ${what} is gone, and we are both still standing. I keep thinking about it. Thank you for letting me walk beside you. There is bread in here, because you forget to eat. Yours, ${P}`,
    lv10: (P, H, what) => `${H}, your ${what} glowed so bright tonight I had to look away. LV 10! I knew it would. I am a little jealous, and very proud. Yours, ${P}`,
  },
  gift: { guard: { items: { bread: 1 } }, lv10: { coins: 1 } },
};
const momlCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const momlHash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// a writer from town (the same one for the same moment: it is picked from the letter's key)
// (avoid: a writer not to use again, so a chapter's letter never comes from the one who just wrote about its Guardian)
function momlFolk(key, avoid) {
  const names = (typeof MAIL_FOLK !== 'undefined' ? MAIL_FOLK.map(F => F.from) : []).filter(n => MOML.folk[n]);
  const L = names.length ? names : Object.keys(MOML.folk), i = momlHash(key) % L.length;
  return L[i] === avoid && L.length > 1 ? L[(i + 1) % L.length] : L[i];
}
function momlSend(game, kind, key, news, what) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[key]) return null;
  const P = typeof partnerOf === 'function' ? partnerOf(pr) : null, hero = (pr.look && pr.look.name) || 'Hero';
  if (P && !P.dead && P.name && MOML.partner[kind]) {
    return sendMail(game, { key, from: P.name, title: `A letter from ${P.name}`, text: MOML.partner[kind](P.name, hero, what), gifts: JSON.parse(JSON.stringify(MOML.gift[kind] || {})) });
  }
  const who = momlFolk(key), F = MOML.folk[who];
  return sendMail(game, { key, from: who, title: `A letter from ${who}`, text: F.t(news), gifts: JSON.parse(JSON.stringify(F.g)) });
}
// 1. a zone Guardian's first fall
{
  const base = journeyKill;
  journeyKill = (game, w, m, ...a) => {
    const pr = game && game.profile, zi = m && !m.trial ? m.guardian : null, first = zi != null && pr && pr.cleared && !pr.cleared[zi];
    const r = base(game, w, m, ...a);
    if (first && pr.cleared[zi]) {
      try { const Z = ZONES[zi] ? ZONES[zi].name : 'that land'; momlSend(game, 'guard', `ml-guard-${zi}`, `the Guardian of ${Z} has fallen`, `The Guardian of ${Z}`); } catch (e) { console.warn('moment letter', e); }
    }
    return r;
  };
}
// 2. a story chapter's end
{
  const base = storyTick;
  storyTick = (game, w, ...a) => {
    const pr = game && game.profile, S = pr && pr.story, ch = S ? S.ch : null;
    const r = base(game, w, ...a);
    const S2 = pr && pr.story;
    if (ch != null && S2 && S2.ch > ch) {
      try {
        const C = CHAPTERS[ch], title = C && C.title ? C.title.replace(' · ', ': ') : `Chapter ${ch + 1}`;
        const pr2 = game.profile, key = `ml-ch-${ch}`, who = momlFolk(key, C && C.zone != null ? momlFolk(`ml-guard-${C.zone}`) : null), F = MOML.folk[who];
        if (pr2 && !(pr2.mailKeys || {})[key] && typeof sendMail === 'function')
          sendMail(game, { key, from: who, title: `A letter from ${who}`, text: F.t(`you finished ${title}`), gifts: JSON.parse(JSON.stringify(F.g)) });
      } catch (e) { console.warn('chapter letter', e); }
    }
    return r;
  };
}
// 3. a level card reaching LV 10
{
  const base = hsoulLevelUp;
  hsoulLevelUp = (game, w, c, ...a) => {
    const r = base(game, w, c, ...a);
    if (c && c.hl && c.hl.lv === 10) {
      try { const theme = typeof hsTheme === 'function' ? hsTheme(c) : 'dark', name = typeof cardName === 'function' ? cardName(c) : 'level card';
        momlSend(game, 'lv10', `ml-lv10-${theme}`, `your ${name} card has reached LV 10`, `${name} card`); } catch (e) { console.warn('level card letter', e); }
    }
    return r;
  };
}

;
// ==== js/bedstory.js ====
'use strict';
// K7 (batch 6, 2026-11-27) BEDTIME STORY: the first time each real day your hero lies down in their own bed (either choice of
// bedtime.js, NAP or SLEEP FOR THE NIGHT), the room goes dark and Grandpa tells a short tale of that day in a little storybook:
// where you went, the monsters you sent home, the Guardians, levels, cards found, fish caught, gold and photos. The words appear
// letter by letter with a soft music-box note for each line (cues.js cueNote), then the sleep goes on as before.
// Enter or a tap shows the whole page at once, then closes it; Esc closes it any time. Later sleeps that day just sleep.
// What the day held: pr.bedTale (new, optional; an old save without it simply starts one) keeps the day's start counts, the
// places seen today (a light check every few seconds) and the last day a tale was told. Sessions earlier today that ended
// before pr.bedTale was started come from the diary (diary.js pr.diary, read only). Co-op rooms keep the plain sleep.
const BTALE = { cps: 30, typeAt: 900, fadeIn: 600, fadeOut: 650, wait: 30000, places: 6, vol: 0.045,
  B: { x: 96, y: 34, w: 448, h: 292 }, size: 8.5, col: '#ffe9c8', notes: [392, 440, 523, 587, 659, 784] };
const btaleDayNo = (t = Date.now()) => { const d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
const btaleHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function btaleCounts(pr) {
  const st = pr.stats || {}, F = (pr.town && pr.town.fish) || {};
  let fish = 0; for (const k in F) fish += (F[k] && F[k].n) || 0;
  return { kills: st.kills || 0, cards: (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length, gold: pr.gold || 0,
    lv: pr.lv || 1, guardians: Object.keys(pr.cleared || {}).length, photos: st.photos || 0, fish };
}
// what the diary says of sessions today that ended before `before` (the recap's own words, sessionrecap.js recapBuild)
function btaleDiary(pr, before) {
  const o = { kills: 0, cards: 0, gold: 0, lv: 0, guardians: 0, photos: 0, fish: 0 }, today = btaleDayNo();
  for (const e of Array.isArray(pr.diary) ? pr.diary : []) {
    if (!e || !e.at || e.at >= before || btaleDayNo(e.at) !== today) continue;
    for (const p of e.parts || []) {
      let r;
      if ((r = /^(\d+) monsters/.exec(p))) o.kills += +r[1];
      else if ((r = /^\+(\d+) level/.exec(p))) o.lv += +r[1];
      else if ((r = /^(\d+) new card/.exec(p))) o.cards += +r[1];
      else if ((r = /^\+(\d+) G$/.exec(p))) o.gold += +r[1];
      else if (/^a Guardian/.test(p)) o.guardians += 1;
      else if ((r = /^(\d+) Guardians/.exec(p))) o.guardians += +r[1];
      else if ((r = /^(\d+) photo/.exec(p))) o.photos += +r[1];
    }
  }
  return o;
}
// today's page of pr.bedTale, started fresh on a new day (the day a tale was last told is kept)
function btaleToday(pr) {
  const day = btaleDayNo(); let T = pr.bedTale;
  if (!T || typeof T !== 'object' || T.day !== day || !T.s0) {
    const now = Date.now();
    T = pr.bedTale = { day, at: now, s0: btaleCounts(pr), pre: btaleDiary(pr, now), places: [], told: (T && typeof T === 'object' && T.told) || 0 };
  }
  if (!Array.isArray(T.places)) T.places = [];
  return T;
}
// a place's short name: "Twilight Grove · Mossy Path (2/5)" is told as "Twilight Grove"
function btalePlace(w) {
  if (!w || !w.name || w.home || w.hall || w.interior || w.doorRoom) return '';
  return String(w.name).replace(/\s*\([^)]*\)\s*$/, '').split(' · ')[0].trim();
}
setInterval(() => {
  try {
    const G = window.GAME, pr = G && G.profile, w = G && G.world;
    if (!pr || G.scene !== 'world' || !w || (G.net && G.net.role === 'guest')) return;
    const T = btaleToday(pr), p = btalePlace(w);
    if (p && !T.places.includes(p)) { T.places.push(p); if (T.places.length > BTALE.places) T.places.shift(); }
  } catch (e) {}
}, 4000);
// ---- the tale
const btaleThe = p => (/^(the|a|an) /i.test(p) || (!/\s/.test(p) && !/^(Dojo)$/i.test(p)) ? p : 'the ' + p);
function btaleLines(game) {
  const pr = game.profile, T = btaleToday(pr), a = T.s0, b = btaleCounts(pr), q = T.pre || {};
  const d = k => Math.max(0, (b[k] - a[k]) + (q[k] || 0));
  const name = (pr.look && pr.look.name) || 'our hero';
  let cls = 'hunter'; try { cls = className(pr.cls) || cls; } catch (e) {}
  const R = rng(btaleHash(`${T.day}|${name}|${cls}`)), pick = L => L[Math.floor(R() * L.length)];
  const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const P = T.places.map(btaleThe), out = [];
  const ev = [];
  const g = d('guardians'), lv = d('lv'), k = d('kills'), f = d('fish'), c = d('cards'), gold = d('gold'), ph = d('photos');
  if (g) ev.push(g === 1 ? pick(['A great Guardian rose up, tall as a tower, and the hero beat it all the same.', 'Then came a Guardian, old and grumbling, and it was beaten fair and square.', 'Deep in the wild a Guardian stood guard. Not any more.'])
    : pick([`${g} great Guardians rose up that day, and one by one they bowed.`, `Not one, but ${g} Guardians were beaten. Grandpa still can't believe it.`]));
  if (lv) ev.push(pick([`By evening the hero felt stronger: Level ${b.lv} now!`, `Something in the hero grew a little bigger, all the way to Level ${b.lv}.`, `The road taught them well, and they reached Level ${b.lv}.`]));
  if (k) ev.push(k < 6 ? (k === 1 ? 'A single grumpy monster got in the way, and was sent off home.' : pick([`A few grumpy monsters got in the way, and were sent off home.`, `${k} monsters tried to be fierce. It did not go well for them.`]))
    : pick([`${k} monsters stood in the way. Not one of them stood for long.`, `The hero's blade sang ${k} times, and the monsters ran off to bed.`, `${k} monsters learned that day to keep out of the hero's path.`]));
  if (f) ev.push(pick([`By the water, ${f} fish took the bait and came home in the basket.`, `They sat a while with a fishing line, and ${f} fish said hello.`, `The river was kind: ${f} fish, shining like coins.`]));
  if (c) ev.push(pick([`Along the way they found ${s(c, 'new card')}, tucked away like little treasures.`, `${c === 1 ? 'A new card' : `${c} new cards`} found their way into the hero's deck.`, `In the grass and the dark corners, ${s(c, 'card')} waited to be found.`]));
  if (gold) ev.push(pick([`Their purse grew heavier by ${gold} gold, jingling all the way.`, `${gold} gold coins clinked in the hero's pocket.`]));
  if (ph) ev.push(pick([`They stopped ${ph === 1 ? 'once' : `${ph} times`} to keep a picture of the view.`, `And they kept ${s(ph, 'picture')}, so the day would not be forgotten.`]));
  if (!ev.length && !P.length) {
    out.push(pick([`Once, there was a ${cls} named ${name}.`, `Once upon a time lived ${name}, a ${cls} with a good heart.`]));
    out.push(pick(['Today the hero stayed close to home, and the kettle sang.', 'Today nothing much happened at all. The clouds went by, slowly.', 'Today was a quiet one. The hero rested, and the world waited.']));
    out.push(pick(['Some days are for resting, and those are good days too.', 'Even the bravest heroes need a day like this.']));
    out.push(pick(['Sleep well, little hunter. Tomorrow is another story.', 'Close your eyes now. Grandpa will keep the fire going.']));
    return out;
  }
  out.push(pick([`Once, a brave ${cls} named ${name} set out from home.`, `Once upon a time, ${name} the ${cls} laced up their boots.`, `There was once a ${cls} called ${name}, and this is their day.`]));
  if (P.length === 1) out.push(pick([`They walked into ${P[0]}, one careful step at a time.`, `The path carried them to ${P[0]}, and they went bravely on.`, `Their road led into ${P[0]}, and the wind came along too.`]));
  else if (P.length) {
    const last = P[P.length - 1], mid = P.slice(Math.max(0, P.length - 3), -1);
    out.push(pick([`From ${mid.join(', ')} they wandered all the way to ${last}.`, `They walked through ${mid.join(' and ')}, and on to ${last}.`]));
  }
  if (!ev.length) out.push(pick(['Nothing much happened there, and that was just fine.', 'They looked about, and listened, and that was enough.']));
  out.push(...ev.slice(0, 4));
  out.push(pick([`And now ${name} is home, warm in bed, and the fire is low.`, 'And so the hero came home, and the stars came out to watch.', 'Then the hero came home, tired and happy, as heroes should.']));
  out.push(pick(['Sleep well, little hunter. Tomorrow is another story.', 'Close your eyes now. Grandpa will keep the fire going.', 'Goodnight. The monsters are sleeping too.']));
  return out.slice(0, 8);
}
// ---- its page: rows (wrapped lines) with the line each belongs to
function btaleStart(game, m) {
  const pr = game.profile, T = btaleToday(pr); T.told = T.day;
  const lines = btaleLines(game), B = BTALE.B, maxW = B.w - 64, rows = [];
  lines.forEach((L, li) => { let W; try { W = wrapLines(L, maxW, BTALE.size, true); } catch (e) { W = [L]; } (W.length ? W : [L]).forEach(r => rows.push({ s: r, li })); });
  let n = 0; for (const r of rows) { r.c0 = n; n += r.s.length + 6; }
  m.tale = { t: 0, rows, total: n, shown: 0, line: -1, out: 0, full: 0 };
}
function btaleNote(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.17, BTALE.vol));
  } catch (e) {}
}
function btaleUpdate(game, m, dt) {
  const S = m.tale; S.t += dt;
  if (S.out) { S.out += dt; if (S.out >= BTALE.fadeOut) { S.over = true; m.t = 500; } return; }
  const ty = S.t - BTALE.typeAt;
  if (ty > 0 && S.shown < S.total) S.shown = Math.min(S.total, S.shown + dt * BTALE.cps / 1000);
  const cur = S.rows.filter(r => r.c0 <= S.shown).pop();
  if (ty > 0 && cur && cur.li !== S.line) { S.line = cur.li; btaleNote(cur.li === 0 ? [392, 523, 659] : [BTALE.notes[(cur.li * 2) % BTALE.notes.length]]); }
  if (S.shown >= S.total && !S.full) S.full = S.t;
  if (S.t < 350) return;
  const k = navInput(), tap = !!mouse.click;
  if (k.back) { S.out = 1; return; }
  if (k.ok || tap) { if (S.shown < S.total) { S.shown = S.total; S.full = S.t; } else S.out = 1; return; }
  if (S.full && S.t - S.full > BTALE.wait) S.out = 1;
}
function btaleGrandpa() {
  if (BTALE.gp !== undefined) return BTALE.gp;
  try { const id = typeof GRANDPA !== 'undefined' ? GRANDPA.npc : '107'; if (!D.npcs[id]) return (BTALE.gp = null); const a = baseActor('npc', 2, 0, 0); Object.assign(a, { npc: id, h: 26 }); BTALE.gp = a; } catch (e) { BTALE.gp = null; }
  return BTALE.gp;
}
function btaleDraw(game, m, now) {
  const S = m.tale, B = BTALE.B;
  ctx.fillStyle = `rgba(4,4,14,${Math.min(1, S.t / BTALE.fadeIn)})`; ctx.fillRect(0, 0, VW, VH);
  let a = Math.max(0, Math.min(1, (S.t - 250) / 550)); if (S.out) a *= Math.max(0, 1 - S.out / BTALE.fadeOut); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  // a few faint stars round the book
  for (let i = 0; i < 14; i++) { const x = (btaleHash('sx' + i) % VW), y = (btaleHash('sy' + i) % VH); if (x > B.x - 6 && x < B.x + B.w + 6 && y > B.y - 6 && y < B.y + B.h + 6) continue; ctx.globalAlpha = a * (0.35 + 0.3 * Math.sin(now / 900 + i * 1.7)); ctx.fillStyle = '#e8dcff'; ctx.fillRect(x, y, 1.5, 1.5); }
  ctx.globalAlpha = a;
  panel(B.x, B.y, B.w, B.h, '#c9a85a', 'rgba(30,20,13,0.97)');
  ctx.strokeStyle = 'rgba(224,184,96,0.45)'; ctx.lineWidth = 1; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 4); ctx.stroke();
  drawSlatePage({ x: B.x + 10, y: B.y + 40, w: B.w - 20, h: B.h - 64 });
  const gp = btaleGrandpa(); if (gp && typeof drawDialogPortrait === 'function') { try { drawDialogPortrait(gp, B.x + 12, B.y + 6, 30, now); } catch (e) {} }
  goldTitle('GRANDPA’S BEDTIME STORY', B.x + B.w / 2, B.y + 21, 11, now);
  const top = B.y + 58, room = B.h - 94, rh = Math.min(22, room / Math.max(1, S.rows.length - 1)), x0 = B.x + 32;
  S.rows.forEach((r, i) => {
    const n = Math.floor(S.shown - r.c0); if (n <= 0) return;
    const y = top + i * rh;
    if (n >= r.s.length) { text(r.s, x0, y, BTALE.col, BTALE.size, 'left'); return; }
    const w = textW(r.s.slice(0, n), BTALE.size);
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 2, y - 12, w + 2, 24); ctx.clip(); text(r.s, x0, y, BTALE.col, BTALE.size, 'left'); ctx.restore();
  });
  const hint = S.shown < S.total ? 'Enter / tap: show it all · Esc: sleep now' : 'Enter / tap: goodnight';
  text(hint, B.x + B.w / 2, B.y + B.h - 12, '#d8ccb0', 7);
  ctx.restore();
}
// ---- into the bed (outermost wrap, after homelife.js and bedtime.js)
{
  const us = updateSleep;
  updateSleep = (game, m, dt) => {
    if (m.tale && !m.tale.over) { btaleUpdate(game, m, dt); return; }
    const out = us(game, m, dt);
    if (!m.taleSeen && !m.ask && game.menu === m) {
      m.taleSeen = true;
      try {
        const pr = game.profile;
        if (pr && !game.net && game.world && game.world.home && !m.done && m.t < 200 && btaleToday(pr).told !== btaleDayNo()) { btaleStart(game, m); m.t = 0; }
      } catch (e) { console.warn('bedstory', e); m.tale = null; }
    }
    return out;
  };
  const ds = drawSleep;
  drawSleep = (game, m, now) => { if (m.tale && !m.tale.over) { try { btaleDraw(game, m, now); } catch (e) { m.tale.over = true; m.t = 500; } return; } return ds(game, m, now); };
}

;
// ==== js/firstgoals.js ====
'use strict';
// FIRST STEPS (item 7 of the onboarding batch, 2026-11-28; the user: "if 1000 people play i want atleast 20 to be players", then
// BUILD IT). A NEW hero gets a small calm checklist on the HUD, under the right-hand trackers, for its first ten minutes or so:
// win a fight, get a card, cast a spell, the first goal, a dash, the bag. Every step ticks on its own with a soft music-box chime
// and a few gold; all six give 10 summon coins, open SUMMON and say "Welcome to Zenonia" on the game's own story card.
// It never blocks play: nothing is asked, the list folds to a pill with a click or tap on it, and it goes once done (or at Lv 10).
// Saved: pr.fgoals = { on, at, done: { id: time }, fin, fold, k0, c0 }. A hero made from now on gets it at creation (the
// newProfile wrapper below); an older save is looked at once: only a hero that has truly not begun (Lv 1, no EXP, no kills,
// under five minutes played) gets it; everyone else is { on: false }, so a veteran never sees it.
// firstday.js may set FGOAL.goalDone = pr => bool (and FGOAL.goalText) for its first goal; until then the step is the story's
// first goal (the first step of Chapter I done: the Verdant Fields safe point).
const FGOAL = { w: 152, row: 9, gold: 50, coins: 10, retireLv: 10, flashMs: 1400, peekMs: 5000, notes: [523, 659], finNotes: [392, 523, 659, 784, 880],
  rect: null, at: 0, peek: 0, goalDone: null, goalText: null,
  steps: [
    { id: 'win', t: 'Win a fight' },
    { id: 'card', t: 'Get a new card' },
    { id: 'spell', t: 'Cast a spell (Q / E / R)', tt: 'Cast a spell (a skill button)' },
    { id: 'goal', t: "Bring Grandpa a slime's card" },
    { id: 'dash', t: 'Dash (Shift or K)', tt: 'Dash (the DASH button)' },
    { id: 'bag', t: 'Open your bag (Tab)', tt: 'Open your bag (BAG)' },
  ] };
const fgoalCards = pr => (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length;
// the hero's record (made on first look; an older save only gets the list if it has truly not begun)
function fgoalRec(pr) {
  if (!pr) return null;
  if (!pr.fgoals || typeof pr.fgoals !== 'object') {
    const fresh = (pr.lv || 1) <= 1 && !pr.exp && !(pr.stats && pr.stats.kills) && (pr.playMs || 0) < 5 * 60000;
    pr.fgoals = fresh ? { on: true, at: Date.now(), done: {} } : { on: false };
  }
  const S = pr.fgoals;
  if (S.on) {
    S.done = S.done && typeof S.done === 'object' ? S.done : {};
    if (S.k0 == null) S.k0 = (pr.stats && pr.stats.kills) || 0;
    if (S.c0 == null) S.c0 = fgoalCards(pr);
  }
  return S;
}
// item 7: a hero made from now on starts with the list. LIST2 item 6: made at real hero creation (firstday.js fdNewHero, from
// ui.js customDone), no longer in newProfile, so throwaway profiles (CPU and P2 opponents, the title's stand-in) get none
function fgoalStart(pr) { if (pr && !pr.fgoals) pr.fgoals = { on: true, at: Date.now(), done: {}, k0: (pr.stats && pr.stats.kills) || 0, c0: fgoalCards(pr) }; return pr; }
const fgoalLive = pr => { const S = fgoalRec(pr); return !!(S && S.on && !S.fin); };
const fgoalTouch = () => typeof TOUCH !== 'undefined' && TOUCH.on;
// LIST2 item 6: firstday.js's goal is only for a hero with its record (pr.firstDay); any other hero's goal is the story's first step
const fgoalErrand = pr => typeof FGOAL.goalDone === 'function' && !!(pr && pr.firstDay);
function fgoalLabel(st) {
  if (st.id === 'goal') return fgoalErrand(window.GAME && GAME.profile) ? FGOAL.goalText || st.t : 'Follow the gold arrow: your first goal';
  return fgoalTouch() && st.tt ? st.tt : st.t;
}
// the first goal: firstday.js's own check when it gives one; otherwise the first chapter step done
function fgoalGoalMet(pr) {
  if (fgoalErrand(pr)) { try { return !!FGOAL.goalDone(pr); } catch (e) { return false; } }
  const S = pr.story || {};
  return (S.ch || 0) > 0 || (S.step || 0) > 0 || S.step === -2;
}
function fgoalChime(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.05));
  } catch (e) {}
}
// a step is done: a soft chime, a few gold, and the list peeks open for a moment if it was folded
function fgoalMark(game, id) {
  const pr = game && game.profile; if (!pr || !fgoalLive(pr)) return;
  const S = pr.fgoals; if (S.done[id]) return;
  const st = FGOAL.steps.find(s => s.id === id); if (!st) return;
  S.done[id] = Date.now(); pr.gold = (pr.gold || 0) + FGOAL.gold; FGOAL.peek = performance.now() + FGOAL.peekMs;
  const n = FGOAL.steps.filter(s => S.done[s.id]).length;
  fgoalChime(FGOAL.notes);
  game.toast(`✔ First steps ${n}/${FGOAL.steps.length}: ${fgoalLabel(st)} · +${FGOAL.gold} G`, '#a8ffc8');
  if (n >= FGOAL.steps.length) fgoalFinish(game);
  game.save();
}
// all six: 10 summon coins (a free x10 summon), SUMMON opens, and the welcome card
function fgoalFinish(game) {
  const pr = game.profile, S = pr.fgoals; if (S.fin) return;
  S.fin = Date.now(); pr.coins = (pr.coins || 0) + FGOAL.coins;
  if (typeof unlocked === 'function' && typeof unlock === 'function' && !unlocked(pr, 'summon')) unlock(game, 'summon');
  S.welcome = true;
}
// the welcome card waits for any other story card, then shows on the game's own card (unlocks.js drawGoalCard)
function fgoalWelcomeTick(game) {
  const pr = game.profile, S = pr && pr.fgoals; if (!S || !S.welcome || game.goalCard || game.menu || game.levelFx || game.scene !== 'world') return;
  S.welcome = false;
  const name = (pr.look && pr.look.name) || 'hunter';
  // (LIST2 item 3: calmExempt, so the one-card-per-sitting rule never swallows it, calmpop.js; item 7: the Card Hall, where a
  // new hero can really summon)
  game.goalCard = { at: performance.now(), head: 'WELCOME TO ZENONIA', title: `Your first steps are done, ${name}`, show: 8000, calmExempt: true,
    lines: [`+${FGOAL.coins} summon coins: a free x10 summon at the Card Hall in Hearthvale`, 'The road west is yours. Take it at your own pace.'] };
  fgoalChime(FGOAL.finNotes);
  const w = game.world, p = w && w.player;
  if (p && w.rings) w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffe08a' }, { x: p.x, y: p.y, r: 18, t: -140, col: '#ffffff' });
  game.save();
}
// once a frame in the world: the steps that are seen rather than heard (kills, cards, a dash, the goal), and the retirement
function fgoalTick(game) {
  const pr = game.profile; if (!pr || (game.net && game.net.role === 'guest')) return;
  const S = fgoalRec(pr); if (!S || !S.on) return;
  if (S.fin) { fgoalWelcomeTick(game); return; }
  if ((pr.lv || 1) >= FGOAL.retireLv) { S.fin = Date.now(); S.retired = true; return; }   // (a hero this far along no longer needs it: it goes quietly)
  const w = game.world, p = w && w.player;
  if (!S.done.win && ((pr.stats && pr.stats.kills) || 0) > S.k0) fgoalMark(game, 'win');
  if (!S.done.card && fgoalCards(pr) > S.c0) fgoalMark(game, 'card');
  if (!S.done.dash && p && p.state === 'dashing') fgoalMark(game, 'dash');
  if (!S.done.goal && fgoalGoalMet(pr)) fgoalMark(game, 'goal');
}
// the events: a spell from your own hero, and the bag opened
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const r = base(world, a, sp, ...rest), G = window.GAME;
    try { if (G && G.world === world && a && a === world.player && a.kind === 'player' && G.profile && fgoalLive(G.profile)) fgoalMark(G, 'spell'); } catch (e) {}
    return r;
  };
}
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => { try { if (game && game.profile && fgoalLive(game.profile) && !(game.profile.fgoals.done || {}).bag) fgoalMark(game, 'bag'); } catch (e) {} return base(game, m, ...a); };
}
// ---------------------------------------------------------------- on the HUD
const fgoalShown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.net && game.net.role === 'guest') && fgoalLive(game.profile));
const fgoalCoopDy = game => { try { return coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; } catch (e) { return 0; } };
function fgoalDraw(game, now) {
  const pr = game.profile, S = pr.fgoals, n = FGOAL.steps.filter(s => S.done[s.id]).length, N = FGOAL.steps.length;
  // the top: under the story tracker, the side list (waitchip.js gathers its lowest line), the calendar chip and the Mail pill
  let y = typeof storyTrackerH === 'function' && storyTrackerH(game) ? 50 : 24;
  if (typeof WCHIP === 'object') {
    if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9);
    if (WCHIP.rect && performance.now() - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y - fgoalCoopDy(game) + WCHIP.rect.h + 4);
  }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(game)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  const open = !S.fold || now < FGOAL.peek, W = FGOAL.w, x = VW - 6 - W;
  if (!open) {
    const label = `✦ First steps ${n}/${N}`, w = Math.ceil(textW(label, 7)) + 16, P = { x: VW - 6 - w, y, w, h: 13 };
    hudPill(P, '#ffe08a', label, '#fff4d8');
    return P;
  }
  const H = 15 + N * FGOAL.row + 4;
  ctx.save();
  const bg = ctx.createLinearGradient(x, 0, x + W, 0); bg.addColorStop(0, 'rgba(46,28,18,0.55)'); bg.addColorStop(1, 'rgba(30,18,12,0.82)');
  ctx.fillStyle = bg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  text(`✦ FIRST STEPS ${n}/${N}`, x + 7, y + 7.5, '#ffe08a', 7.5, 'left');
  text('▾ fold', x + W - 6, y + 7.5, '#d8cbb0', 7, 'right');
  FGOAL.steps.forEach((st, i) => {
    const ry = y + 17 + i * FGOAL.row, d = S.done[st.id], age = d ? Date.now() - d : Infinity;
    if (age < FGOAL.flashMs) { ctx.fillStyle = `rgba(168,255,200,${0.22 * (1 - age / FGOAL.flashMs)})`; ctx.fillRect(x + 3, ry - 4.5, W - 6, 9); }   // (a soft glow fades from a row just ticked)
    text(d ? '✔' : '○', x + 10, ry, d ? '#8fffb0' : '#ffe9a8', 7);
    let s = fgoalLabel(st); while (s.length > 6 && textW(s, 7) > W - 26) s = s.slice(0, -2) + '…';
    text(s, x + 18, ry, d ? '#b8e8c4' : '#ffffff', 7, 'left');
  });
  ctx.restore();
  return { x, y, w: W, h: H };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    const r = base(game, now);
    try { if (fgoalShown(game)) { const R = fgoalDraw(game, now); FGOAL.rect = { x: R.x, y: R.y + fgoalCoopDy(game), w: R.w, h: R.h }; FGOAL.at = performance.now(); } else FGOAL.rect = null; }
    catch (e) { FGOAL.rect = null; }
    return r;
  };
}
// a click or tap on the list folds or unfolds it (taken before the world reads the click, so it doesn't also swing a sword)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      if (G && G.profile) fgoalTick(G);
      const R = FGOAL.rect;
      if (R && fgoalShown(G) && performance.now() - FGOAL.at < 250 && clicked(R.x, R.y, R.w, R.h)) {
        mouse.click = false; const S = G.profile.fgoals; S.fold = !(S.fold && performance.now() >= FGOAL.peek); FGOAL.peek = 0; G.save();
      }
    } catch (e) {}
    return uw(dt);
  };
}

;
// ==== js/firstday.js ====
'use strict';
// THE FIRST DAY (onboarding, 2026-11-28, the user: "if 1000 people play i want atleast 20 to be players"; BUILD IT). A new player
// used to go title > class > a 9-row colour editor > A WARNING > a wall of 500 partners > a second loading screen > the hub
// lobby > inside the house > out to find a monster. Now:
//   5. NAME AND START   after the class, one short step: a name (filled in, editable, a die for another) and START, with
//                       "Customize look" opening the full editor (ui.js customMenu). The look stays the class's own.
//   4. STARTER PARTNERS six good starters in big cards, one line each; "See all" (or Tab) opens the full list (charmake.js).
//   1. NO SECOND LOAD   a hero made in a slot with no hero yet takes the world already built for the title (its seed is
//                       WORLD_SEED, so the next load builds the very same world) and starts at once (ui.js customDone).
//                       Replacing a saved hero still reloads once, as before, for a new world: main.js then starts them here.
//   2. NO LOBBY         a new hero goes straight into the world; the hub is unchanged for everyone else.
//   6. OUTDOORS         just outside the front door in Hearthvale in the morning (a new hero's clock starts at DAY.start),
//                       Grandpa beside the door, and a few Puddle Slimes past the west bridge. The very first kill always
//                       drops a card (once per hero).
//   3. GRANDPA          instead of the warning: Grandpa's warm send-off in the talk box and a first goal, "Grandpa's errand":
//                       bring him a card from a slime on the road west. It is the quest tracker's first line, with a green
//                       pointer (to the slimes, then back to him). Talk to him with the card: a small gift, and he sends you
//                       on to the Gate Warden (Chapter I).
// Kept on the hero as pr.firstDay = { step: 'start' | 'card' | 'home' | 'done', kill: 1 once the first kill's card is
// settled, at }. Only new heroes get it, so every older save simply has none and nothing here touches them.
const FIRSTDAY = {
  col: '#8fffb0', edge: '#103a20', gold: 100, slimes: 3, nameMax: 12,
  // the errand pointer's own ring at the screen's edge (chapters.js drawGoalPointer: 0 the story, 1 the return arrow and Homecoming)
  slot: 2,
  // the starters, best first (only those the partner list really offers are shown, charmake.js charList): four townsfolk and two
  // monsters with their own fighting art. Every partner grows the same way; the lines are who they are.
  starters: [
    ['n121', 'Squire Rowan', 'A steady shield and a brave heart. Never leaves your side.'],
    ['n112', 'Ranger Faye', 'Quick and keen-eyed. Usually the first one into a fight.'],
    ['n114', 'Priestess Sera', 'Calm and kind, and very hard to rattle.'],
    ['n115', 'Monk Bao', 'Iron stance, gentle smile. Takes a hit and keeps going.'],
    ['n126', 'Veteran Kord', 'Old scars, old tricks. He has walked every road.'],
    ['n131', 'Golden Paladin', 'A long march behind him, and he never seems to tire.'],
    ['nz067', 'Hunter Hask', 'Patient and sure. Hardly ever misses.'],
    ['nz068', 'Strongman Brok', 'Carries twelve barrels for fun. Carries friends too.'],
  ],
  monsters: [
    ['m007', 'Axe Lupine', 'A wolf with an axe and a big, loyal heart.'],
    ['m202', 'Royal Soldier', 'Drilled, polite and always ready.'],
    ['m027', 'Royal Guard', 'Heavy armour, steady feet.'],
    ['m030', 'Shadow Squire', 'Quiet as a shadow, fierce in a fight.'],
    ['m019', 'Orc Raider', 'Gruff, loud, and fiercely loyal once won over.'],
  ],
  rule: 'They walk beside you and grow with you. Until the first Guardian is beaten, a fall is just a rest; then it is goodbye, with a keepsake.',   // (LIST2 decision 2)
};
const fdState = pr => (pr && pr.firstDay) || null;
const fdIsFresh = pr => { const F = fdState(pr); return !!F && F.step === 'start'; };
const fdActive = pr => { const F = fdState(pr); return !!F && (F.step === 'card' || F.step === 'home'); };
// a brand-new hero (ui.js customDone): the first day starts with their first step into the world
// (LIST2 item 6: the FIRST STEPS list is made here too, at real hero creation, not in newProfile; funnel.js adds its record)
function fdNewHero(pr) { if (pr) { pr.firstDay = { step: 'start', at: Date.now() }; if (typeof fgoalStart === 'function') fgoalStart(pr); } return pr; }
// LIST2 item 4: the errand's guidance lives its full life on screen (calmpop.js), the next message waits
const fdToast = (game, str, col) => (typeof calmPriorityToast === 'function' ? calmPriorityToast(game, str, col) : game.toast(str, col));
const fdGuest = game => !!(game && game.net && game.net.role === 'guest');
// item 1: can this hero start in the world already built? Only when no hero of this slot owns WORLD_SEED (a slot with no hero
// built its title world from the spare seed, zch_world_seed, worldgen.js readWorldSeed), and never for a co-op guest's page.
function fdCanStartHere(game) {
  try { if (/[?&](seed|join)=/.test(location.search)) return false; } catch (e) { return false; }
  if (game.net || typeof WORLD_SEED === 'undefined' || typeof makeOverworld !== 'function') return false;
  return !(game.saved && game.saved.worldSeed === WORLD_SEED);
}

// ---------------------------------------------------------------- 5. the name step (a 'custom' menu with m.fdQuick)
function fdQuickMenu(game, cls) {
  const m = customMenu(cls, null), C = CLASSES[cls];
  if (!C.chef) m.name = randomHeroName('Hero');
  // (on a phone the name box only takes focus when tapped, so the keyboard does not cover the screen at once)
  return Object.assign(m, { fdQuick: true, fdFrom: true, fdCur: typeof TOUCH !== 'undefined' && TOUCH.on ? 1 : 0, t: 0 });
}
const FDQ = { name: { x: 352, y: 128, w: 196, h: 22 }, dice: { x: 552, y: 128, w: 22, h: 22 }, start: { x: 352, y: 170, w: 222, h: 26 }, look: { x: 352, y: 206, w: 222, h: 22 }, hero: { x: 178, y: 236 } };
function fdQuickUpdate(game, m, dt) {
  m.dirT += dt; m.t = (m.t || 0) + dt;
  const onName = m.fdCur === 0, up = hit('ArrowUp'), down = hit('ArrowDown') || hit('Tab'), go = () => { m.fdCur = 1; customDone(game, m); };
  if (!onName && typed.some(ch => /^[\w \-']$/.test(ch))) m.fdCur = 0;   // (start typing anywhere: the letters go into the name)
  if (m.fdCur === 0) {
    for (const ch of typed) if (/^[\w \-']$/.test(ch) && m.name.length < FIRSTDAY.nameMax) m.name += ch;
    if (hit('Backspace')) m.name = m.name.slice(0, -1);
    if (hit('ArrowLeft') || hit('ArrowRight')) m.name = randomHeroName(m.name);   // (a gamepad can't type: ←→ rolls a name)
  } else {
    if (hit('KeyW')) m.fdCur = Math.max(0, m.fdCur - 1);
    if (hit('KeyS')) m.fdCur = Math.min(2, m.fdCur + 1);
  }
  if (up) m.fdCur = Math.max(0, m.fdCur - 1);
  if (down) m.fdCur = (m.fdCur + 1) % 3;
  m.row = m.fdCur === 0 ? 0 : customRows(m).length - 1;   // (phonetype.js offers the keyboard while the row is the name)
  if (clicked(FDQ.dice.x, FDQ.dice.y, FDQ.dice.w, FDQ.dice.h)) { m.fdCur = 0; m.name = randomHeroName(m.name); }
  else if (clicked(FDQ.name.x, FDQ.name.y, FDQ.name.w, FDQ.name.h)) m.fdCur = 0;
  const openLook = () => { m.fdQuick = false; m.row = 0; };
  if (clicked(FDQ.look.x, FDQ.look.y, FDQ.look.w, FDQ.look.h)) { openLook(); return; }
  if (clicked(FDQ.start.x, FDQ.start.y, FDQ.start.w, FDQ.start.h)) { go(); return; }
  if (hit('Escape')) { game.menu = { type: 'class', cur: m.cls, sure: true }; return; }
  // (on the name, J and F are letters: only Enter starts)
  if (hit('Enter', 'NumpadEnter') || (!onName && hit('KeyJ', 'KeyF', 'Space'))) { consume('Enter'); if (m.fdCur === 2) openLook(); else go(); }
}
function fdQuickDraw(game, m, now) {
  const vg = ctx.createRadialGradient(VW * 0.3, VH * 0.55, 30, VW / 2, VH / 2, VW * 0.75);
  vg.addColorStop(0, 'rgba(48,32,20,0.8)'); vg.addColorStop(1, 'rgba(4,2,12,0.96)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  goldTitle('NAME YOUR HERO', VW / 2, 26, 15, now);
  const C = CLASSES[m.cls], H = FDQ.hero, look = lookOf(m);
  // the hero on a soft lit stone, turning through their facings
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pg = ctx.createRadialGradient(H.x, H.y, 2, H.x, H.y, 64); pg.addColorStop(0, 'rgba(255,214,120,0.45)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(H.x, H.y, 64, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#382518'; ctx.beginPath(); ctx.ellipse(H.x, H.y + 3, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6488'; ctx.beginPath(); ctx.ellipse(H.x, H.y, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(H.x, H.y, 40, 9, 0, 0, Math.PI * 2); ctx.stroke();
  const dir = [2, 1, 0, 3][Math.floor(now / 1500) % 4];
  drawPlayerPreview(m.cls, look, customWlook(game, m), 'idle', dir, H.x, H.y, 4.2, now, true);
  text(m.name || ' ', H.x, 270, '#ffffff', 12);
  text(className(m.cls), H.x, 286, '#e8be64', 8.5);
  if (C.title) text(C.title, H.x, 299, '#8fd0ff', 7.5);
  // the name, START and the look
  text('Name', FDQ.name.x, FDQ.name.y - 10, m.fdCur === 0 ? '#ffd23f' : '#e8e2cf', 9, 'left');
  panel(FDQ.name.x, FDQ.name.y, FDQ.name.w, FDQ.name.h, m.fdCur === 0 ? '#ffd23f' : '#5a5040', 'rgba(20,13,8,0.95)');
  text(m.name + (m.fdCur === 0 && Math.floor(now / 450) % 2 ? '|' : ''), FDQ.name.x + 8, FDQ.name.y + 11, '#ffffff', 10, 'left');
  panel(FDQ.dice.x, FDQ.dice.y, FDQ.dice.w, FDQ.dice.h, '#8a6ad0', 'rgba(50,33,21,0.92)'); text('🎲', FDQ.dice.x + 11, FDQ.dice.y + 11, '#d8c8ff', 9);
  const S = FDQ.start, L = FDQ.look;
  if (m.fdCur === 1) { ctx.fillStyle = 'rgba(255,210,63,0.12)'; rrect(ctx, S.x - 4, S.y - 3, S.w + 8, S.h + 6, 6); ctx.fill(); }
  if (m.fdCur === 2) { ctx.fillStyle = 'rgba(255,210,63,0.12)'; rrect(ctx, L.x - 4, L.y - 3, L.w + 8, L.h + 6, 6); ctx.fill(); }
  popupButton({ ...S, label: 'START  ▸', primary: true, col: '#ffd27a' }, now);
  popupButton({ ...L, label: 'Customize look', on: m.fdCur === 2, col: '#8fd0ff' }, now);
  text('Your look can change any time at the Stylist in town.', S.x + S.w / 2, L.y + L.h + 14, '#c9c1a8', 7.5);
  text(m.fdCur === 0 ? 'Type a name · ←→ or 🎲: another name · Enter: start · ↓: more · Esc: back' : '↑↓ choose · Enter: pick · type to rename · Esc: back', VW / 2, 346, '#b8ae96', 7.5);
}

// ---------------------------------------------------------------- 4. the starter partners
const FDP = { w: 178, h: 104, gap: 10, y0: 52, see: { x: VW / 2 + 8, y: 282, w: 150, h: 22 }, pick: { x: VW / 2 - 158, y: 282, w: 150, h: 22 } };
const fdpCell = i => { const x0 = (VW - (FDP.w * 3 + FDP.gap * 2)) / 2; return { x: x0 + (i % 3) * (FDP.w + FDP.gap), y: FDP.y0 + Math.floor(i / 3) * (FDP.h + FDP.gap), w: FDP.w, h: FDP.h }; };
let FD_STARTERS = null;
function fdStarters() {
  if (FD_STARTERS && FD_STARTERS.length) return FD_STARTERS;
  const has = (tab, id) => { try { return charList(tab).some(c => c.id === id); } catch (e) { return false; } };
  const folk = FIRSTDAY.starters.filter(s => has('n', s[0])), mons = FIRSTDAY.monsters.filter(s => has('m', s[0]));
  const out = [...folk.slice(0, 4), ...mons.slice(0, 2)];
  for (const s of [...folk.slice(4), ...mons.slice(2)]) if (out.length < 6) out.push(s);
  // (should the lists ever change: any townsfolk with their own fighting art fill the rest)
  if (out.length < 6) { try { for (const c of charList('n')) { if (out.length >= 6) break; const S = charSrc(c.id); if (S && charOwn(S, 'atk1') && !out.some(o => o[0] === c.id)) out.push([c.id, c.name, 'Ready to walk the road with you.']); } } catch (e) {} }
  return (FD_STARTERS = out.map(([id, name, line]) => ({ id, name: (typeof charName === 'function' && charName(id)) || name, line })));
}
function fdStarterMenu(back) { return { type: 'fdpartner', back, cur: 0 }; }
function fdSeeAll(game, m) { const cp = charPick(m.back, 'partner'); cp.fdBack = m; game.menu = cp; }
function updateFdPartner(game, m) {
  const L = fdStarters(); if (!L.length) { fdSeeAll(game, m); return; }
  const k = navInput(), n = L.length; m.cur = Math.min(m.cur, n - 1);
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u || k.d) m.cur = (m.cur + 3) % (n > 3 ? 6 : n) % n;
  for (let i = 0; i < n; i++) { const R = fdpCell(i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (hit('Tab') || btnHit(FDP.see)) { consume('Tab'); fdSeeAll(game, m); return; }
  if (btnHit(FDP.pick)) k.ok = true;
  if (k.back) { game.menu = m.back; return; }
  if (k.ok) { const B = m.back; B.partner = L[m.cur].id; customDone(game, B); }
}
function drawFdPartner(game, m, now) {
  ctx.fillStyle = 'rgba(6,6,14,0.93)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('CHOOSE YOUR PARTNER', VW / 2, 22, 14, now);
  text('Someone to walk the road with you. Here are six good friends to start with.', VW / 2, 39, '#e8e2cf', 8);
  const L = fdStarters();
  ctx.imageSmoothingEnabled = false;
  L.forEach((P, i) => {
    const R = fdpCell(i), on = i === m.cur, S = charSrc(P.id);
    panel(R.x, R.y, R.w, R.h, on ? '#ffd23f' : '#5a4630', on ? 'rgba(70,52,22,0.95)' : 'rgba(30,20,13,0.94)');
    ctx.fillStyle = on ? 'rgba(255,214,120,0.14)' : 'rgba(0,0,0,0.25)'; rrect(ctx, R.x + 5, R.y + 5, 58, R.h - 10, 4); ctx.fill();
    (on ? drawCharWalking : drawCharThumb)(P.id, R.x + 34, R.y + R.h - 12, 52, 78, 2, now);
    text(P.name, R.x + 70, R.y + 16, on ? '#ffd23f' : '#ffffff', 9, 'left');
    text(`${P.id[0] === 'm' ? 'Monster' : 'Townsfolk'}${S && charOwn(S, 'atk1') ? ' · own attacks' : ''}`, R.x + 70, R.y + 29, '#9fd8ff', 7, 'left');
    wrap(P.line, R.w - 78, 7.5).slice(0, 4).forEach((ln, j) => text(ln, R.x + 70, R.y + 46 + j * 11, '#e8e2cf', 7.5, 'left', false));
  });
  popupButton({ ...FDP.pick, label: 'CHOOSE  [Enter]', primary: true, col: '#ffd27a' }, now);
  popupButton({ ...FDP.see, label: 'See all  [Tab]', col: '#8fd0ff' }, now);
  let sz = 7.5; while (sz > 7 && textW(FIRSTDAY.rule, sz) > VW - 24) sz -= 0.25;
  text(FIRSTDAY.rule, VW / 2, 322, '#ffe0a8', sz);
  text('Arrows or click: choose · Enter or click again: pick · Tab: see everyone · Esc: back', VW / 2, 338, '#c9c1a8', 7);
}
MAIN_MENU_UPDATE.fdpartner = (g, m2, d) => updateFdPartner(g, m2, d);
MAIN_MENU_DRAW.fdpartner = (g, m2, t) => drawFdPartner(g, m2, t);

// ---------------------------------------------------------------- 6. the first step outside
function fdWestSpot() {
  const ti = REGIONS.indexOf(TOWN_REG), B = ti > 0 && WILDS.bridges ? WILDS.bridges[ti - 1] : null;
  if (B) return { x: (B.x0 - 2) * T, y: (B.y + (B.h || 2) / 2) * T, R: REGIONS[ti - 1] };
  return { x: TOWN_OX - 3 * T, y: TOWN_OY + 18 * T, R: REGIONS[Math.max(0, ti - 1)] };
}
function fdSlimeSp() {
  for (const sp of ['006', '203']) if (D.monsters[sp] && SPECIES[sp]) return sp;
  const L = ZONES[0].mobs.filter(id => D.monsters[id] && SPECIES[id]);
  return L.sort((a, b) => SPECIES[a].hp - SPECIES[b].hp)[0] || null;
}
// a few of the weakest monsters just past the west bridge, so the first fight comes within the first half minute
function fdPlaceSlimes(w) {
  const sp = fdSlimeSp(), W0 = fdWestSpot(); if (!sp || !w || !w.map || w.actors.some(a => a.fdSlime && !a.dead)) return 0;
  let n = 0;
  for (let k = 0; k < FIRSTDAY.slimes; k++) {
    const m = makeMonster(sp, 0, W0.x, W0.y);
    let at = null;
    for (let r = 0; r <= 10 * T && !at; r += T) for (let j = 0; j < 12 && !at; j++) {
      const a = j / 12 * Math.PI * 2 + k, x = W0.x - (k * 1.8 + 2) * T + Math.cos(a) * r, y = W0.y + (k - 1) * 1.3 * T + Math.sin(a) * r * 0.6;
      if (x < TOWN_OX - 8 && mapReach(w.map, x, y) && !w.blocked(x, y, m) && !mapSolidAt(w.map, x, y - 12)) at = { x, y };
      if (!r) break;
    }
    if (!at) continue;
    Object.assign(m, { x: at.x, y: at.y, home: { x: at.x, y: at.y }, dir: 1, region: W0.R ? W0.R.zone : 0, area: W0.R ? W0.R.key : undefined, fdSlime: true });
    m.ai.tx = at.x; m.ai.ty = at.y;
    w.actors.push(m); n++;
  }
  return n;
}
// Grandpa by the front door while the errand runs (on every build of the overworld)
function fdPlaceGrandpa(game, w) {
  const pr = game && game.profile; if (!w || !w.overworld || !(fdIsFresh(pr) || fdActive(pr)) || !D.npcs[GRANDPA.npc] || w.actors.some(a => a.fdGrandpa)) return;
  const at = findOpen(w, HOME_DOOR.x + TOWN_OX + 22, HOME_DOOR.y + TOWN_OY + 14), a = baseActor('npc', 2, at.x, at.y);
  Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, dir: 3, fdGrandpa: true, home: { x: at.x, y: at.y }, ai: { t: 0, still: true } });
  w.actors.push(a);
}
// (LIST2 item 5: and while the card is still to find, the slimes too: a reload or a trip indoors builds a world without them)
{ const base = makeOverworld; makeOverworld = (game, spawn, ...r) => {
  const w = base(game, spawn, ...r);
  try { fdPlaceGrandpa(game, w); } catch (e) { console.warn('firstday: grandpa', e); }
  try { const F = fdState(game && game.profile); if (F && F.step === 'card' && w && w.overworld && !fdGuest(game)) fdPlaceSlimes(w); } catch (e) { console.warn('firstday: slimes', e); }
  return w;
}; }
// the new hero's first step into the world: outside the front door, Grandpa's send-off, the errand
function fdStartHere(game, o = {}) {
  const pr = game.profile, F = fdState(pr) || fdNewHero(pr).firstDay;
  // (the first save lands now, as the reload used to make sure of; a test page's stubbed save writes nothing)
  try { saveFlush(); } catch (e) {}
  // a hero who took the spare seed owns it now: the next empty slot gets a world of its own (worldgen.js readWorldSeed)
  if (o.fresh && game.saved === pr && pr.worldSeed === WORLD_SEED) { try { localStorage.setItem('zch_world_seed', String(1 + Math.floor(Math.random() * 2147483646))); } catch (e) {} }
  game.goTown('home');
  const w = game.world; F.step = 'card'; F.at = Date.now();
  try { fdPlaceGrandpa(game, w); fdPlaceSlimes(w); } catch (e) { console.warn('firstday: placing', e); }
  if (w && w.player) w.player.dir = 3;   // (facing west, down the road)
  const name = (pr.look && pr.look.name) || 'Hero', P = typeof partnerOf === 'function' && partnerOf(pr);
  const m = dialogMenu('Grandpa', `Morning, ${name}. Look at you, all packed and ready. The kettle is still warm if you want it.`, null);
  m.pages = [P ? `${P.name} will walk with you. Out there, nobody should go alone.` : 'Out there, nobody should go alone. Stay close to your friends.',
    'Here is a little job to start you off: bring me back a card from a slime on the road west. Follow the green arrow, and come home safe.'];
  m.onDone = () => fdToast(game, '★ Grandpa’s errand: a card from a slime on the road west', FIRSTDAY.col);
  game.openMenu(m);
  game.save();
  if (o.secret) game.toast('A hidden hero answers: OmegaKingX!', '#ffd23f');
}
// a fresh hero reaching the world any other way (CONTINUE, then the hub's adventure) still starts outdoors with Grandpa
{ const ga = GAME.goAdventure; GAME.goAdventure = function (...a) { if (fdIsFresh(this.profile) && !this.net) return fdStartHere(this, {}); return ga.apply(this, a); }; }
// the very first kill always drops a card (once per hero). LIST2 item 5: F.kill is set only once a card from the world has been
// picked up, so a reload or a trip indoors with the card still on the ground (gone with that world) keeps the promise; while one
// lies on the ground no other is added, and it stays there (keep) until picked up
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) {
  const n0 = w && w.drops ? w.drops.length : 0, out = base.call(this, game, w, m, ...r), F = fdState(game && game.profile);
  if (F && !F.kill && F.step !== 'done' && w && w.drops && m && !m.ally && SPECIES[m.sp] && !fdGuest(game)) {
    const fresh = w.drops.slice(n0).filter(d => d.kind === 'card');
    for (const d of fresh) { d.keep = true; d.noRoll = true; }
    if (!fresh.length && !w.drops.some(d => d.kind === 'card' && !d.taken)) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x, y: m.y, keep: true, noRoll: true });
  }
  return out;
}; }
// a card picked up: take it home to Grandpa. LIST2 item 5: only a card from the ground of the world (not mail, a gift, a quest's
// reward) that really landed in the bag (a level card becomes a letter instead, lvmail.js; a full bag sends it to Storage)
{ const pk = GAME.pickup; GAME.pickup = function (d, ...r) {
  const w = this.world, fromWorld = !!(d && d.kind === 'card' && w && Array.isArray(w.drops) && w.drops.includes(d));
  const out = pk.call(this, d, ...r), F = fdState(this.profile);
  const landed = fromWorld && !!(d.item && this.profile && Array.isArray(this.profile.cards) && this.profile.cards.includes(d.item));
  if (F && landed && F.step !== 'done' && !F.kill) { F.kill = 1; this.save(); }
  if (F && F.step === 'card' && landed) { F.step = 'home'; F.card = d.item && d.item.sp; fdToast(this, '★ Your first card! Take it home to Grandpa, by your front door', FIRSTDAY.col); this.save(); }
  return out;
}; }
// talking to Grandpa while the errand runs
{ const base = grandpaVisit; grandpaVisit = (game, ...r) => {
  const pr = game.profile, F = fdState(pr); if (!F || !(F.step === 'card' || F.step === 'home' || F.step === 'start')) return base(game, ...r);
  if (F.step !== 'home') { game.openDialog('Grandpa', 'The slimes wait just past the bridge on the road west. Take your time, and stay close to your partner.', null); return; }
  const c = (pr.cards || []).find(q => q.sp === F.card), cn = c && typeof cardName === 'function' ? cardName(c) : 'a card';
  const m = dialogMenu('Grandpa', `Well now, ${cn}! Your very first card. I knew you had it in you.`, null);
  // LIST2 item 1: the old bridge talk (story.js) no longer comes for a new hero, so its useful parts are said here, gently: the
  // rent is a later worry (with the 300 G it gave toward it), and the dog he keeps until the farm can feed it (pet.js). A hero who
  // already heard it at the bridge (pr.grandpa) is not told twice. pr.grandpa then starts the rent as before (rent.js).
  const told = !!pr.grandpa, gold = FIRSTDAY.gold + (told ? 0 : GRANDPA.gold);
  m.pages = ['Keep it in your deck: cards are a hunter’s best friends, after the ones who walk beside you.',
    ...(told ? [] : ['One thing for later, no need to fret today: once your first chapter’s work on the road west is done, the landlord will come asking for the rent on the house. A hunter like you will manage it, and here is a little to put by.',
      'And your pup is staying with me for now. Grow some crops on the farm beside the house; at Farm Level 2, put a point into LOYAL HOUND at the Farm Board, and I will bring it to you.']),
    'The Gate Warden by the west road has real work for a hunter. Go and see him when you are ready. And here, for the road.'];
  m.onDone = () => { if (F.step !== 'home') return; F.step = 'done'; pr.grandpa = pr.grandpa || true; pr.gold = (pr.gold || 0) + gold; fdToast(game, `★ Grandpa’s errand done · he slipped you ${gold} G`, '#ffd27a'); game.save(); };
  game.openMenu(m);
}; }
// 3. the tracker: the errand is the first line under the story's
{ const base = drawDailyTracker; drawDailyTracker = (game, y, ...r) => {
  const pr = game && game.profile, F = fdState(pr);
  if (fdActive(pr) && game.scene === 'world' && !fdGuest(game)) {
    text('★ Grandpa’s errand', VW - 8, y, '#ffd23f', 8, 'right');
    text(F.step === 'card' ? 'Bring Grandpa a card from a slime (road west)' : 'Show Grandpa your card (by your door)', VW - 8, y + 10, '#ffffff', 7, 'right');
    y += 24;
  }
  return base(game, y, ...r);
}; }
// and its green pointer: to the nearest of the slimes (or the west bridge), then back to Grandpa
function fdGoal(game, w) {
  const pr = game.profile, F = fdState(pr); if (!fdActive(pr) || fdGuest(game) || !w || !w.overworld || w.interior || !w.player) return null;
  const p = w.player;
  // (LIST2 item 5: a card lying on the ground comes first)
  if (F.step === 'card' && Array.isArray(w.drops)) { let c = null, cd = Infinity; for (const d of w.drops) if (d.kind === 'card' && !d.taken) { const k = Math.hypot(d.x - p.x, d.y - p.y); if (k < cd) { cd = k; c = d; } } if (c) return { x: c.x, y: c.y }; }
  if (F.step === 'home') { const g = w.actors.find(a => a.fdGrandpa && !a.away); return g ? { x: g.x, y: g.y } : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY }; }
  let best = null, bd = Infinity;
  for (const a of w.actors) if (a.fdSlime && !a.dead) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } }
  if (best) return { x: best.x, y: best.y };
  const W0 = fdWestSpot(); return p.x > W0.x + 3 * T ? { x: W0.x, y: W0.y } : null;   // (past the bridge, with no slime left: any monster will do, no arrow)
}
{ const base = drawStoryTracker; drawStoryTracker = (game, w, now, ...r) => {
  const out = base(game, w, now, ...r);
  try { const g = fdGoal(game, w); if (g && w.cam) drawGoalPointer(w, g, now, FIRSTDAY.col, FIRSTDAY.edge, true, FIRSTDAY.slot); } catch (e) {}
  return out;
}; }
// the FIRST STEPS checklist (firstgoals.js, loaded before this file): its step 4 is Grandpa's errand
if (typeof FGOAL !== 'undefined' && FGOAL) {
  FGOAL.goalDone = pr => { const F = fdState(pr); return !!F && F.step === 'done'; };
  FGOAL.goalText = 'Bring Grandpa a slime’s card';
}

;
// ==== js/firstwow.js ====
'use strict';
// THE FIRST TIMES (item 8 of the onboarding batch, 2026-11-28; BUILD IT): a hero's first summon and first level-up each get one
// special moment, once, bigger than the usual (like a level card's cast, but still calm): a soft golden light from above,
// sparkles drifting down, a banner, and a music-box arpeggio. After that, the usual moments as before.
// Once per hero: the first level-up is the one from Lv 1 (an older hero is long past it); the first summon is the first one the
// hero ever makes (pr.pulls was 0). Saved: pr.fwLv, pr.fwSummon (true once seen).
const FWOW = { lvMs: 4800, sumMs: 5200, notes: [392, 523, 659, 784, 880], vol: 0.055, n: 44 };
function fwowChime() {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    FWOW.notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.05 + i * 0.15, FWOW.vol * (i === FWOW.notes.length - 1 ? 1 : 0.85)));
  } catch (e) {}
}
// the shared moment: light from above, sparkles drifting down, a banner with a line under it (t: ms since it began)
// stay: the banner stays up after the light and sparkles have faded (the summon's cards are still on show)
function fwowDraw(t, D, head, sub, by, stay) {
  if (t < 0 || (t > D && !stay)) return;
  const k = Math.max(0, Math.min(1, t / 400, (D - t) / 700)), kb = stay ? Math.min(1, t / 400) : k, calm = typeof SET !== 'undefined' && SET.motion;
  if (k > 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, 0, VH * 0.75); g.addColorStop(0, `rgba(255,226,150,${0.2 * k})`); g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g; ctx.fillRect(VW / 2 - 170, 0, 340, VH * 0.75);
  for (let i = 0; i < FWOW.n; i++) {   // (seeded, so each sparkle keeps its own path; under REDUCED MOTION they only twinkle in place)
    const sx = ((i * 0.6180339) % 1) * VW, sp = 14 + (i % 7) * 4, sy = calm ? ((i * 0.41) % 1) * VH * 0.8 : ((i * 37 + t * sp / 1000) % (VH + 20)) - 10;
    const tw = 0.5 + 0.5 * Math.sin(t / 260 + i * 1.7), a = k * tw * 0.9, s = 1 + (i % 3) * 0.7;
    ctx.fillStyle = i % 4 ? `rgba(255,232,160,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(sx - s / 2, sy - s * 1.6, s, s * 3.2); ctx.fillRect(sx - s * 1.6, sy - s / 2, s * 3.2, s);
  }
  ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = kb;
  const W = 270, H = 30, x = VW / 2 - W / 2, y = by - (1 - Math.min(1, t / 400)) * 8;
  ctx.fillStyle = 'rgba(30,18,8,0.88)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText(head, VW / 2, y + 10, 10, { spacing: 1, glow: 'rgba(255,200,80,0.55)' });
  text(sub, VW / 2, y + 22, '#fff4d8', 7);
  ctx.restore();
}
// ---------------------------------------------------------------- the first level-up
{
  const base = drawLevelUp;
  drawLevelUp = (game, w, cam, now) => {
    const L = game.levelFx, pr = game.profile;
    if (L && pr && !pr.fwLv && !L.fwSeen) {
      L.fwSeen = true; pr.fwLv = true;
      if (Math.max(1, (L.lv || 2) - (L.ups || 1)) <= 1) { game.fwLvl = { at: now }; fwowChime(); }
    }
    base(game, w, cam, now);
    const F = game.fwLvl; if (!F) return;
    const t = now - F.at; if (t > FWOW.lvMs || game.scene === 'title') { game.fwLvl = null; return; }
    fwowDraw(t, FWOW.lvMs, '✦ YOUR FIRST LEVEL ✦', 'Every level makes you stronger, and opens something new', 22);
  };
}
// ---------------------------------------------------------------- the first summon
{
  const base = summon;
  summon = function (game, m, n) {
    const pr = game.profile, first = pr && !pr.fwSummon && !(pr.pulls > 0) && (pr.coins || 0) >= n;
    if (first) pr.fwSummon = true;   // (set before the summon saves, so its own save keeps it)
    const r = base(game, m, n);
    if (first && m.results) { m.fwFirst = true; m.fwRang = false; }
    return r;
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now);
    if (!m || !m.fwFirst || !m.results || m.allView || m.mileView) return r;
    const rt = m.t - (m.intro || 0); if (rt < 0) return r;
    if (!m.fwRang) { m.fwRang = true; fwowChime(); }
    // (the banner stays up while the cards are shown; the light and sparkles fade after a while. A skip jumps m.t far ahead,
    // so they are simply over then. Over a big summon's rank count, the banner sits just below it.)
    fwowDraw(rt, FWOW.sumMs, '✦ YOUR FIRST SUMMON ✦', 'Every card you pull is yours to keep', m.tally ? 34 : 4, true);
    return r;
  };
}

;
// ==== js/comeback.js ====
'use strict';
// SEE YOU TOMORROW (item 9 of the onboarding batch, 2026-11-28; BUILD IT): when a new hero (its first 7 days, by the First Steps
// record firstgoals.js keeps) ends a session, a short warm card says what tomorrow brings: tomorrow's letter from town (mail.js
// MAIL_FOLK, the same pick mailCalendar will make), its gift, the attendance board's next gift once SEASON & DAILY is open, and
// a new Today's three (daytoday.js). One card a day, and any key, click or tap closes it.
// Where: SAVE & EXIT (pause menu or hub) and SLEEP FOR THE NIGHT (both go through game.backToTitle): the card shows over the
// title. RETURN TO MAIN MENU from the pause menu: over the hub. Saved: pr.cbkDay (the day the card was last shown).
const CBK = { days: 7, box: { x: 140, y: 92, w: 360, h: 176 }, btn: { x: 260, y: 228, w: 120, h: 24 }, autoMs: 25000, inPause: false };
const cbkToday = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
// a new-ish hero who has not had today's card yet (veterans have no First Steps start time, so never)
function cbkDue(game, pr) {
  if (!pr || (game && game.net)) return false;
  const S = typeof fgoalRec === 'function' ? fgoalRec(pr) : pr.fgoals;
  if (!S || !S.at || Date.now() - S.at > CBK.days * 864e5) return false;
  return pr.cbkDay !== cbkToday();
}
const cbkItemName = id => (typeof ITEMS === 'object' && ITEMS[id] && ITEMS[id].name) || id;
// what tomorrow brings, in three or four short lines
function cbkLines(pr, game) {
  const t = Date.now() + 864e5, day = cbkToday() + 1, out = [];
  try {
    if (typeof MAIL_FOLK !== 'undefined' && MAIL_FOLK.length) {
      const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
      const gift = F.gold ? `${F.gold} G` : F.item ? `${F.n || 1} ${cbkItemName(F.item)}` : '';
      out.push([`✉ A letter from ${F.from}${gift ? `, with ${gift}` : ''}${sunday ? ' and 5 summon coins' : ''}`, '#fff4d8']);
    }
    if (typeof mailHoliday === 'function') { const H = mailHoliday(t); if (H && !(pr.mailKeys || {})[`hol-${H.id}-${new Date(t).getFullYear()}`]) out.push([`✦ ${H.title}, from everyone in Hearthvale`, '#ffd0e8']); }
  } catch (e) {}
  try {
    if (typeof unlocked === 'function' && unlocked(pr, 'season') && typeof loginGift === 'function') {
      const L = pr.login || {}, d = ((L.streak || 0) % (typeof LOGIN_DAYS === 'number' ? LOGIN_DAYS : 28)) + 1, G = loginGift(pr, d);
      out.push([`☀ Your daily gift, day ${d}: +${G.coins} summon coins · +${G.gold} G${G.card ? ' · a card' : ''}`, '#ffd27a']);
    }
  } catch (e) {}
  try {
    let n = 3;
    if (typeof TDY_LIST !== 'undefined' && typeof tdySafe === 'function') n = Math.min(3, TDY_LIST.filter(d => tdySafe(d.av, pr, game)).length);
    if (n > 0) out.push([`✿ ${n === 3 ? 'Three' : n === 2 ? 'Two' : 'One'} new ${n === 1 ? 'daily' : 'dailies'} on Today's three`, '#b8ff8a']);
  } catch (e) {}
  return out;
}
function cbkMenu(back, pr, game) {
  return { type: 'cbkcard', back: back || null, t: 0, name: (pr.look && pr.look.name) || 'Hunter', lines: cbkLines(pr, game) };
}
// ---------------------------------------------------------------- the ways out
// SAVE & EXIT and SLEEP FOR THE NIGHT: the day is marked (and saved) before the hero leaves, then the card goes over the title
{
  const bt = game.backToTitle;
  game.backToTitle = function (...a) {
    const pr = this.profile, due = !!pr && this.scene !== 'title' && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); this.save(); } catch (e) { card = null; } }
    const out = bt.apply(this, a);
    if (card && card.lines.length && this.scene === 'title' && this.menu && this.menu.type === 'title') { card.back = this.menu; this.menu = card; }
    return out;
  };
}
// RETURN TO MAIN MENU from the pause menu (other ways to the hub, like H in town, are not the end of a session)
{
  const up = updatePause;
  updatePause = (game, m, dt) => { CBK.inPause = true; try { return up(game, m, dt); } finally { CBK.inPause = false; } };
  const gh = game.goHub;
  game.goHub = function (...a) {
    const pr = this.profile, due = CBK.inPause && cbkDue(this, pr);
    let card = null;
    if (due) { try { card = cbkMenu(null, pr, this); pr.cbkDay = cbkToday(); } catch (e) { card = null; } }   // (goHub saves right after: the day goes with it)
    const out = gh.apply(this, a);
    if (card && card.lines.length && this.scene === 'hub') { card.back = this.menu && this.menu.type === 'hub' ? this.menu : null; card.hub = true; this.menu = card; }
    return out;
  };
}
// ---------------------------------------------------------------- the card
function cbkClose(game, m) { game.menu = m.back || null; if (!game.menu && game.scene === 'hub' && typeof hubMenu === 'function') game.menu = hubMenu(); }
function updateCbkCard(game, m, dt) {
  m.t += dt; if (m.t < 350) return;
  const k = navInput();
  if (k.ok || k.back || hit('Space') || mouse.click || m.t > CBK.autoMs) { mouse.click = false; cbkClose(game, m); }
}
function drawCbkCard(game, m, now) {
  try { if (m.back && typeof MAIN_MENU_DRAW === 'object' && MAIN_MENU_DRAW[m.back.type]) MAIN_MENU_DRAW[m.back.type](game, m.back, now); } catch (e) {}
  const B = CBK.box, k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle(m.hub ? 'TOMORROW IN HEARTHVALE' : 'SEE YOU TOMORROW', VW / 2, B.y + 24, 13, now);
  text(m.hub ? `Come back tomorrow, ${m.name}. Waiting for you:` : `Rest well, ${m.name}. Tomorrow in Hearthvale:`, VW / 2, B.y + 42, '#e8d8b8', 7.5);
  m.lines.slice(0, 4).forEach(([s, c], i) => {
    let str = s; while (str.length > 8 && textW(str, 7.5) > B.w - 40) str = str.slice(0, -2) + '…';
    text(str, VW / 2, B.y + 60 + i * 15, c, 7.5);
  });
  for (let i = 0; i < 5; i++) {   // a few soft twinkles round the title
    const a = 0.35 + 0.35 * Math.sin(now / 400 + i * 1.9), sx = B.x + 40 + i * ((B.w - 80) / 4), sy = B.y + 16 + (i % 2) * 6;
    ctx.fillStyle = `rgba(255,236,170,${a})`; ctx.fillRect(sx - 0.6, sy - 2, 1.2, 4); ctx.fillRect(sx - 2, sy - 0.6, 4, 1.2);
  }
  popupButton({ ...CBK.btn, label: m.hub ? 'OK' : 'GOOD NIGHT', primary: true, col: '#ffe08a' }, now);
  text('Enter, Esc, click or tap: continue', VW / 2, B.y + B.h + 10, '#e8e2cf', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.cbkcard = (g, m2, d) => updateCbkCard(g, m2, d);
MAIN_MENU_DRAW.cbkcard = (g, m2, t) => drawCbkCard(g, m2, t);

;
// ==== js/retention.js ====
'use strict';
// COMING BACK (2026-11-28; the user: "we need to work on the game retention rate", then "Plan R1-R6, BUILD IT").
// Already in the game before this file, and left as they were: R1 the "See you tomorrow" card for new heroes (comeback.js), R2 the
// 28-day attendance board (daily.js: a missed day costs nothing), R3 crops that grow on the real clock and the welcome-back card
// listing what is ripe (home.js, sessionrecap.js). This file adds the rest:
//   R4 A FIRST WEEK: seven small goals, one more each day you play (your days, not the calendar's: a missed day loses nothing).
//      A small pill on the HUD under the right-hand trackers (hidden while First Steps is showing); a click or tap opens the
//      list. Each goal pays 250 G and 2 summon coins; all seven add 25 coins and the Echo Frost card back.
//      Saved: pr.wk1 = { on, days, last, done: { n: time }, base: { n: number }, fin, open }.
//   R5 COMING UP on the title: a small panel at the top left names what is ahead for this hero (Lantern Night, Winter Hearth,
//      the week's Black Hole Lord, tomorrow's attendance gift).
//   R6 MISSED YOU: back after 3 days or more, the rested pool can hold two levels instead of one, and the welcome card says so.
const WK1 = { gold: 250, coins: 2, finCoins: 25, maxLv: 20, w: 170, row: 9, notes: [523, 659], finNotes: [392, 523, 659, 784, 1047],
  rect: null, at: 0,
  goals: [
    { t: 'Defeat 15 monsters', v: pr => (pr.stats && pr.stats.kills) || 0, need: 15 },
    { t: 'Summon at the crystal machine', v: pr => pr.pulls || 0, need: 1 },
    { t: 'Touch a new safe point', v: pr => Object.keys(pr.safePts || {}).length, need: 1 },
    { t: 'Collect 5 new cards', v: pr => (pr.cards || []).length + ((pr.storage && pr.storage.cards) || []).length, need: 5 },
    { t: 'Gain a level', v: pr => pr.lv || 1, need: 1 },
    { t: 'Defeat 40 monsters', v: pr => (pr.stats && pr.stats.kills) || 0, need: 40 },
    { t: 'Come back on a 7th day', v: pr => (pr.wk1 && pr.wk1.days) || 0, need: 0 },
  ] };
const wk1Day = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5));
// the hero's record: made on first look; a hero past Lv 20 is not shown it
function wk1Rec(pr) {
  if (!pr) return null;
  if (!pr.wk1 || typeof pr.wk1 !== 'object') pr.wk1 = (pr.lv || 1) <= WK1.maxLv ? { on: true, days: 0, last: null, done: {}, base: {} } : { on: false };
  return pr.wk1;
}
// (the mailbox session, same day: start it only once FIRST STEPS is over: finished, retired at Lv 10, or never given to this hero)
const wk1Ready = pr => { const F = pr.fgoals; return !F || typeof F !== 'object' || F.on === false || !!F.fin || (pr.lv || 1) >= 10; };
const wk1Live = pr => { const S = wk1Rec(pr); return !!(S && S.on && !S.fin && wk1Ready(pr)); };
// the goal now open: the first not done, if today is far enough into your week for it (null: wait for tomorrow)
function wk1Cur(S) {
  for (let i = 0; i < WK1.goals.length; i++) if (!S.done[i]) return i < S.days ? i : null;
  return null;
}
function wk1Have(pr, S, i) {
  const G = WK1.goals[i];
  if (i === 6) return { have: Math.min(1, S.days >= 7 ? 1 : 0), need: 1 };
  if (S.base[i] == null) S.base[i] = G.v(pr);
  return { have: Math.max(0, Math.min(G.need, G.v(pr) - S.base[i])), need: G.need };
}
function wk1Chime(notes) {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.05));
  } catch (e) {}
}
function wk1Tick(game) {
  const pr = game.profile, w = game.world;
  if (!pr || !w || game.scene !== 'world' || (game.net && game.net.role === 'guest') || !wk1Live(pr)) return;
  const S = pr.wk1, today = wk1Day();
  if (S.last !== today) { S.last = today; S.days = (S.days || 0) + 1; }
  const i = wk1Cur(S); if (i == null) return;
  const H = wk1Have(pr, S, i); if (H.have < H.need) return;
  S.done[i] = Date.now(); pr.gold = (pr.gold || 0) + WK1.gold; pr.coins = (pr.coins || 0) + WK1.coins;
  if (WK1.goals.every((_, k) => S.done[k])) {
    S.fin = Date.now(); pr.coins += WK1.finCoins;
    const own = pr.backOwn || []; if (!own.includes('frost')) pr.backOwn = [...own, 'frost'];
    wk1Chime(WK1.finNotes);
    game.goalCard = { at: performance.now(), head: 'A WEEK IN ZENONIA', title: 'Your first week, all seven days',
      lines: [`+${WK1.finCoins} summon coins · the Echo Frost card back (Soul Frames)`, 'Thank you for coming back, hero'] };
  } else {
    wk1Chime(WK1.notes);
    game.toast(`✦ First week, day ${i + 1} done: +${WK1.gold} G, +${WK1.coins} summon coins`, '#ffe08a');
  }
  game.save();
}
// ---------------------------------------------------------------- the pill and the list (under the trackers, like First Steps)
const wk1Shown = game => !!(game && game.scene === 'world' && !game.menu && game.world && game.profile && !(game.net && game.net.role === 'guest')
  && wk1Live(game.profile) && !(typeof fgoalShown === 'function' && fgoalShown(game)));
function wk1Draw(game, now) {
  const pr = game.profile, S = pr.wk1, n = WK1.goals.filter((_, k) => S.done[k]).length, i = wk1Cur(S);
  let y = typeof storyTrackerH === 'function' && storyTrackerH(game) ? 50 : 24;
  if (typeof WCHIP === 'object') {
    if (isFinite(WCHIP.low)) y = Math.max(y, WCHIP.low + 9);
    if (WCHIP.rect && performance.now() - WCHIP.at < 60) y = Math.max(y, WCHIP.rect.y + WCHIP.rect.h + 4);
  }
  if (typeof hmailPillShown === 'function' && typeof HMAIL === 'object' && hmailPillShown(game)) y = Math.max(y, HMAIL.pill.y + HMAIL.pill.h + 4);
  if (!S.open) {
    let label;
    if (i == null) label = `☀ First week ${n}/7 · next goal tomorrow`;
    else { const H = wk1Have(pr, S, i); label = `☀ Day ${i + 1}: ${WK1.goals[i].t}${H.need > 1 ? ` ${H.have}/${H.need}` : ''}`; }
    const w = Math.ceil(textW(label, 7)) + 16, P = { x: VW - 6 - w, y, w, h: 13 };
    hudPill(P, '#ffe08a', label, '#fff4d8');
    return P;
  }
  const W = WK1.w, x = VW - 6 - W, H = 15 + 7 * WK1.row + 4;
  ctx.save();
  const bg = ctx.createLinearGradient(x, 0, x + W, 0); bg.addColorStop(0, 'rgba(46,28,18,0.6)'); bg.addColorStop(1, 'rgba(30,18,12,0.86)');
  ctx.fillStyle = bg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  text(`☀ FIRST WEEK ${n}/7`, x + 7, y + 7.5, '#ffe08a', 7.5, 'left');
  text('▾ fold', x + W - 6, y + 7.5, '#d8cbb0', 7, 'right');
  WK1.goals.forEach((G, k) => {
    const ry = y + 17 + k * WK1.row, d = S.done[k], open = k === i, locked = !d && k >= S.days;
    let s = `Day ${k + 1}: ${locked ? (k === S.days ? 'opens on your next day' : 'opens on a later day') : G.t}`;
    if (open && G.need > 1) { const Hv = wk1Have(pr, S, k); s += ` ${Hv.have}/${Hv.need}`; }
    while (s.length > 6 && textW(s, 7) > W - 26) s = s.slice(0, -2) + '…';
    text(d ? '✔' : open ? '○' : '·', x + 10, ry, d ? '#8fffb0' : '#ffe9a8', 7);
    text(s, x + 18, ry, d ? '#b8e8c4' : open ? '#ffffff' : '#c9bfa8', 7, 'left');
  });
  ctx.restore();
  return { x, y, w: W, h: H };
}
{
  const base = drawQuestTracker;
  drawQuestTracker = (game, now) => {
    const r = base(game, now);
    try { if (wk1Shown(game)) { WK1.rect = wk1Draw(game, now); WK1.at = performance.now(); } else WK1.rect = null; } catch (e) { WK1.rect = null; }
    return r;
  };
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      if (G && G.profile) wk1Tick(G);
      const R = WK1.rect;
      if (R && wk1Shown(G) && performance.now() - WK1.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; G.profile.wk1.open = !G.profile.wk1.open; G.save(); }
    } catch (e) {}
    return uw(dt);
  };
}

// ---------------------------------------------------------------- R5: coming up, on the title
const CUP = { x: 8, y: 10, w: 168 };
function cupLines(pr, t = Date.now()) {
  const out = [], d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  try {
    if (md >= 1218 && md <= 1231) out.push(['❄ Winter Hearth is on, until 31 Dec', '#bfe6ff']);
    else if (md >= 1201 && md < 1218) out.push([`❄ Winter Hearth in ${1218 - md} day${1218 - md === 1 ? '' : 's'} (18 Dec)`, '#bfe6ff']);
    if (typeof lnxWon === 'function' && lnxWon(pr) && typeof lnxTime === 'function') {
      if (lnxTime(t)) out.push(['🏮 Lantern Night is on tonight', '#ffd9a0']);
      else { const n = (6 - d.getDay() + 7) % 7; out.push([n ? `🏮 Lantern Night ${n === 1 ? 'tomorrow' : `in ${n} days`}, 6 pm` : '🏮 Lantern Night tonight, 6 pm', '#ffd9a0']); }
    }
    if (pr.weekly && typeof weekNo === 'function' && pr.weekly.week === weekNo(t) && pr.weekly.done) out.push(['◉ Black Hole Lord beaten: back next week', '#c9bfa8']);
    else if ((pr.lv || 1) >= 5) out.push(["◉ This week's Black Hole Lord awaits", '#d8c8ff']);
    if (typeof loginGift === 'function' && typeof LOGIN_DAYS === 'number' && pr.login && typeof dayNo === 'function') {
      const claimed = pr.login.last === dayNo(t), day = (pr.login.streak || 0) % LOGIN_DAYS + 1, Gf = loginGift(pr, day);
      out.push([`✦ ${claimed ? 'Tomorrow' : 'Today'}: attendance day ${day}${Gf.card ? ', a card' : `, ${Gf.coins} coins`}`, '#fff4d8']);
    }
  } catch (e) {}
  return out.slice(0, 4);
}
{
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    dt(game, m, now);
    try {
      const pr = game.saved; if (!pr || m.prev || game.menu !== m) return;
      const L = cupLines(pr); if (!L.length) return;
      const H = 14 + L.length * 10, { x, y, w } = CUP;
      ctx.save();
      ctx.fillStyle = 'rgba(14,10,24,0.72)'; rrect(ctx, x, y, w, H, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(160,190,255,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, H - 1, 5); ctx.stroke();
      text('COMING UP', x + 7, y + 7, '#9fd8ff', 7, 'left');
      L.forEach(([s, c], i) => { let t = s; while (t.length > 6 && textW(t, 7) > w - 12) t = t.slice(0, -2) + '…'; text(t, x + 7, y + 17 + i * 10, c, 7, 'left'); });
      ctx.restore();
    } catch (e) {}
  };
}

// ---------------------------------------------------------------- R6: missed you (3 days or more away)
const MISSED = { away: 3 * 864e5, cap: 2 };
{
  const base = welcomeTick;
  welcomeTick = game => {
    const pr = game && game.profile, fresh = pr && game.welcomeRead !== pr, away = fresh && pr.lastPlayed ? Date.now() - pr.lastPlayed : 0;
    const r = base(game);
    try {
      if (fresh && away >= MISSED.away && (pr.lv || 1) >= 2 && typeof expNeed === 'function') {
        const need = expNeed(pr.lv || 1), more = Math.round(Math.min(need * MISSED.cap, need * WELCOME.restPerHour * away / 3600000));
        if (more > (pr.restedExp || 0)) pr.restedExp = more;
        const C = game.goalCard;
        if (C && C.welcome && C.lines) { C.lines = C.lines.filter(s => !/^Rested:/.test(s)); C.lines.push(`Missed you! Rested: double EXP for the next ${pr.restedExp} EXP`); }
      }
    } catch (e) {}
    return r;
  };
}

;
// ==== js/playtestfix.js ====
'use strict';
// PHONE PLAYTEST FIXES (2026-11-28; the user sent a playtest list, then "1-12, BUILD IT"). In one file so nobody else's files change:
//   6  SUMMON RESULTS: once the cards have flipped, a click or tap on one opens it big with its spell and passives (any key,
//      click or tap closes it). Enter / Space / Esc, or a tap away from the cards, go back to the machine as before.
//   7  AUTO BEST on the DECK page (the Magic Circuit): a button beside the element chips fills the deck with your strongest
//      cards, keeping the cards on Q / E / R and locked cards (deckplus.js bestDeck's rule; level cards left out). U undoes it.
//   11 THE ☰ MENU CORNER at the bottom right is not drawn on touch screens: touch.js already ignores taps there (it lies
//      under ATTACK), so it was a button that did nothing. ☰ at the top left opens the menu on phones.

// ---------------------------------------------------------------- 6: tap a summoned card to see it
const SPEEK = { card: { w: 150, h: 220 }, panel: { w: 260, h: 230 } };
// where each card of the reveal rests (the same layout as gacha.js drawSummonReveal, without the bob)
function speekRects(m) {
  const V = REVEAL, R = m.results || [], n = R.length, S = n > 1 ? V.small : V.big, cols = n > 1 ? V.cols : 1, W = S.w, H = S.h, gapX = S.gapX || 0, gapY = S.gapY || 0;
  const gx0 = VW / 2 - (cols * (W + gapX) - gapX) / 2, gy0 = S.y;
  return R.map((c, i) => ({ c, x: gx0 + (i % cols) * (W + gapX), y: gy0 + Math.floor(i / cols) * (H + gapY), w: W, h: H }));
}
{
  const base = updateGacha;
  updateGacha = (game, m, dt) => {
    try {
      if (m.peek) {
        m.t += dt;
        if (mouse.click || hit('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF')) { mouse.click = false; consume('Enter'); consume('Space'); consume('Escape'); m.peek = null; }
        return;
      }
      if (m.results && !m.allView && mouse.click && m.t > 300) {
        const done = m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500;
        if (done) for (const R of speekRects(m)) if (mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y - 3 && mouse.y < R.y + R.h + 3) { mouse.click = false; m.peek = { c: R.c, at: performance.now() }; return; }
      }
    } catch (e) { m.peek = null; }
    return base(game, m, dt);
  };
}
{
  const base = drawGacha;
  drawGacha = (game, m, now) => {
    const r = base(game, m, now);
    const P = m.peek; if (!P || !P.c) return r;
    try {
      const k = Math.min(1, (performance.now() - P.at) / 180), C = SPEEK.card, Pn = SPEEK.panel, gap = 14, total = C.w + gap + Pn.w, x0 = VW / 2 - total / 2;
      ctx.save(); ctx.globalAlpha = k;
      ctx.fillStyle = 'rgba(8,5,14,0.78)'; ctx.fillRect(0, 0, VW, VH);
      drawCardFlip(P.c, x0 + C.w / 2, VH / 2 - 4, C.w, C.h, 1, now);
      drawCardDetails(P.c, x0 + C.w + gap, VH / 2 - Pn.h / 2 - 4, Pn.w, Pn.h, now);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; rrect(ctx, VW / 2 - 90, VH - 20, 180, 14, 5); ctx.fill();
      text('Tap or press any key to go back', VW / 2, VH - 13, '#ffe9a8', 7);
      ctx.restore();
    } catch (e) { m.peek = null; }
    return r;
  };
}
// a hint under the cards once they have all turned
{
  const base = drawGacha;
  drawGacha = (game, m, now) => {
    const r = base(game, m, now);
    try {
      if (m.results && !m.peek && !m.allView && m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500) {
        const s = typeof TOUCH === 'object' && TOUCH.on ? 'Tap a card to see it · tap away to go on' : 'Click a card to see it · Enter to go on', w = textW(s, 7) + 16;
        ctx.fillStyle = 'rgba(0,0,0,0.62)'; rrect(ctx, VW / 2 - w / 2, VH - 21, w, 14, 5); ctx.fill();
        text(s, VW / 2, VH - 14, '#ffe9a8', 7);
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 7: AUTO BEST on the Magic Circuit page
const ABEST = () => ({ x: PAGE_R.x + PAGE_R.w - 13 - 50, y: 85, w: 50, h: 15 });
function abestFill(game, m) {
  const pr = game.profile, max = deckMax(pr), keep = deckKeep(pr).filter(u => { const c = pr.cards.find(x => x.uid === u); return c && !c.hl; });
  const score = c => (c.tier || 0) * 1000 + cardPassives(c).length * 100 + ((cardSpell(c) || {}).power || 0) / 10;
  const kinds = new Set(keep.map(u => (pr.cards.find(c => c.uid === u) || {}).sp)), deck = keep.slice();
  for (const c of pr.cards.filter(c => c && !c.fusion && !c.hl && !deck.includes(c.uid)).sort((a, b) => score(b) - score(a))) {
    if (deck.length >= max) break; if (kinds.has(c.sp)) continue; kinds.add(c.sp); deck.push(c.uid);
  }
  const same = deck.length === pr.deck.length && deck.every(u => pr.deck.includes(u));
  if (same) { game.toast('Your deck is already your best', '#8fffd0'); return; }
  // (the undo step is kept by deckplus.js's updateInventory wrapper, which sees the deck change)
  pr.deck = deck; if (typeof deckSynCache !== 'undefined') deckSynCache = { key: null };
  game.save(); if (game.refreshPlayer) game.refreshPlayer();
  if (m.circuit) m.circuit.cur = Math.min(pr.deck.length, max - 1);
  game.toast(`Best deck: ${deck.length} strongest cards in, your spell keys${(pr.deckLock || []).length ? ' and locked cards' : ''} kept (U: undo)`, '#8fffd0');
}
{
  const base = updateCircuit;
  updateCircuit = (game, m) => {
    try {
      const B = ABEST();
      if (!m.circuit.pass && !m.circuit.list && clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; abestFill(game, m); return; }
    } catch (e) {}
    return base(game, m);
  };
}
{
  const base = drawCircuit;
  drawCircuit = (game, m, now) => {
    const r = base(game, m, now);
    try {
      if (!m.circuit || m.circuit.pass || m.circuit.list) return r;
      const B = ABEST(), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
      ctx.fillStyle = hov ? 'rgba(40,110,80,0.95)' : 'rgba(24,70,52,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
      ctx.strokeStyle = hov ? '#b8ffd8' : 'rgba(143,255,208,0.75)'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 4); ctx.stroke();
      text('★ AUTO BEST', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#e8fff2', 7);
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 11: no dead ☰ Menu corner on touch screens
{
  const base = drawMenuCorner;
  drawMenuCorner = now => { if (typeof TOUCH === 'object' && TOUCH.on) return; return base(now); };
}

;
// ==== js/zonemood.js ====
'use strict';
// ZONE LOOKS (2026-11-28; the user picked all four from _mockups/zone_look_options.jpg). Each zone of the overworld gets its own
// light and colour and a few small, slow ambient touches. Calm and modest (a bedtime game): no flashing, no shake, never covering
// the screen, and the trees do not move.
//   1 Twilight Grove:   violet dusk grade, a soft dark edge, a warm pool of light round the hero, fireflies, a few purple leaves
//   2 Skyreach Isles:   sky-blue grade (takes the glare off the white clouds), warm sun glow top left, thin cloud wisps, feathers
//   3 Frozen Abyss:     cool grade, faint aurora ribbons along the top, light snowfall, a frosty edge, slow twinkles on the ice
//   4 Sunscorch Desert: golden grade, sun glow top right, thin wind streaks, dust motes, warm shade toward the bottom
// Drawn after the world and before the day/night veil and the weather (drawDayNight is wrapped: the look first, then the night).
// Only in the overworld's zones: never in towns, caves, interiors, rifts, arenas or the title. Between two zones (and into a town)
// the look fades by distance over ZMOOD.fade px, like z2tint.js's Z2T_FADE. The colour grade is one multiply fill; edges, glows and
// shade are baked once per zone and screen size into small canvases (drawn scaled up); particles come from fixed pools worked out
// from their index and the time (nothing is allocated per frame). Where the land's own weather (journey.js drawWeather) already
// has fireflies, leaves, snow or sand, this adds fewer or none of its own. PERFORMANCE Fast: no particles, only the light.
// mid: the grade's colour (multiplied over the world at strength a); edge / low: what it shades to at the edges / the bottom;
// sun: [side (-1 left, 1 right), colour, alpha]; frame: [colour, alpha, band width as a part of the screen]
const ZMOOD = {
  fade: 160,
  grove: { mid: [176, 158, 222], edge: [70, 52, 128], edgeFrom: 0.5, a: 0.5, firefly: 16, leaf: 4 },
  sky: { mid: [188, 210, 248], edge: [150, 178, 232], edgeFrom: 0.5, a: 0.55, sun: [-1, [255, 226, 160], 0.4], wisp: 4, feather: 6 },
  frost: { mid: [196, 214, 255], a: 0.5, frame: [[234, 244, 255], 0.42, 0.14], snow: 30, twinkle: 7 },
  desert: { mid: [255, 216, 150], low: [200, 128, 76], a: 0.45, sun: [1, [255, 236, 175], 0.38], streak: 7, mote: 14 },
  bake: {}, size: '',
};
const ZMOOD_KEY = { 1: 'grove', 2: 'sky', 3: 'frost', 4: 'desert' };
const zmClamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const zmMod = (a, n) => ((a % n) + n) % n;
// how much of each zone's look shows at world x: { zone: weight }, fading over ZMOOD.fade px across each border
function zmoodWeights(x) {
  const out = {};
  if (typeof REGIONS === 'undefined' || typeof regionIndexAt !== 'function') return out;
  if (typeof inTown === 'function' && inTown(x)) return out;
  const i = regionIndexAt(x), R = REGIONS[i]; if (!R) return out;
  const F = ZMOOD.fade, z = R.zone;
  let own = 1;
  const side = (N, d) => {
    if (!N || N.zone === z) return;
    if (z >= 0 && N.zone >= 0) { const t = zmClamp(0.5 + d / (2 * F)); own = Math.min(own, t); out[N.zone] = Math.max(out[N.zone] || 0, 1 - t); }
    else if (z >= 0) own = Math.min(own, zmClamp(d / F));
  };
  side(REGIONS[i - 1], x - R.ox * T);
  if (REGIONS[i + 1]) side(REGIONS[i + 1], REGIONS[i + 1].ox * T - x);
  if (z >= 0) out[z] = Math.max(out[z] || 0, own);
  return out;
}
// the land's own weather here (journey.js), so the looks don't stack the same particles twice
function zmoodWeatherKind(w) {
  const R = typeof REGIONS !== 'undefined' && REGIONS[w.region]; if (!R || R.zone < 0) return null;
  return (typeof WEATHER !== 'undefined' && WEATHER[R.tileset]) || (R.zone === 1 ? 'fireflies' : null);
}
function zmoodFireflyHere(w) {
  const R = typeof REGIONS !== 'undefined' && REGIONS[w.region]; if (!R) return false;
  const k = zmoodWeatherKind(w); return k === 'fireflies' || (R.zone === 1 && R.tileset === 1);
}
// ---- baked layers, at the canvas's full pixel size (drawn 1:1, no scaling: cheap even where the canvas is drawn without the
// graphics card). The grade: one opaque canvas drawn with multiply, its colour shading from the centre to the edges (the dark
// edge, the warm shade) so the grade and the edge are a single fill. Glows (lightening) are separate and baked only over the
// part of the screen they cover.
function zmCanvas(wd, ht) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(wd)); c.height = Math.max(1, Math.round(ht)); return c; }
function zmRadial(g, x, y, r, stops) { const rg = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) rg.addColorStop(o, c); return rg; }
const zmRgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function zmoodBake(key, D) {
  const size = `${VW}x${VH}x${D}`;
  if (ZMOOD.size !== size) { ZMOOD.size = size; ZMOOD.bake = {}; }
  if (ZMOOD.bake[key]) return ZMOOD.bake[key];
  const C = ZMOOD[key], W = Math.round(VW * D), H = Math.round(VH * D), B = {};
  // the grade
  const m = zmCanvas(W, H), g = m.getContext('2d');
  g.fillStyle = zmRgb(C.mid); g.fillRect(0, 0, W, H);
  if (C.edge) { g.fillStyle = zmRadial(g, W / 2, H / 2, Math.hypot(W, H) / 2, [[0, zmRgb(C.edge, 0)], [C.edgeFrom, zmRgb(C.edge, 0)], [1, zmRgb(C.edge, 1)]]); g.fillRect(0, 0, W, H); }
  if (C.low) { const lg = g.createLinearGradient(0, H * 0.5, 0, H); lg.addColorStop(0, zmRgb(C.low, 0)); lg.addColorStop(1, zmRgb(C.low, 1)); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
  B.mul = m;
  // a sun glow in one top corner: baked only over its square
  if (C.sun) {
    const [side, col, al] = C.sun, S = Math.round(Math.min(W, H) * 0.95), s = zmCanvas(S, S), sg = s.getContext('2d'), sx = side < 0 ? 0 : S;
    sg.fillStyle = zmRadial(sg, sx, 0, S, [[0, zmRgb(col, al)], [0.4, zmRgb(col, al * 0.4)], [1, zmRgb(col, 0)]]); sg.fillRect(0, 0, S, S);
    B.sun = s; B.sunX = side < 0 ? 0 : W - S;
  }
  // the frosty edge: a frame of four soft bands (drawn as four strips, the clear middle skipped)
  if (C.frame) {
    const [col, al, fr] = C.frame, f = zmCanvas(W, H), fg = f.getContext('2d'), bx = Math.round(W * fr), by = Math.round(H * fr * 1.4);
    const band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const lg = fg.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, zmRgb(col, al)); lg.addColorStop(1, zmRgb(col, 0)); fg.fillStyle = lg; fg.fillRect(rx, ry, rw, rh); };
    band(0, 0, 0, by, 0, 0, W, by); band(0, H, 0, H - by, 0, H - by, W, by); band(0, 0, bx, 0, 0, 0, bx, H); band(W, 0, W - bx, 0, W - bx, 0, bx, H);
    B.frame = f; B.bx = bx; B.by = by;
  }
  if (key === 'frost') {
    // the aurora: a strip twice the screen wide (it tiles), two soft ribbons waving along it, built pixel by pixel once
    const AW = W * 2, AH = Math.ceil(H * 0.3), a = zmCanvas(AW, AH), ag = a.getContext('2d'), im = ag.createImageData(AW, AH), d = im.data;
    const rib = [[0.34, 0.16, 2, 0, [110, 255, 196], 0.62], [0.6, 0.13, 3, 1.7, [150, 196, 255], 0.5]];
    for (let x = 0; x < AW; x++) for (const [yc, amp, k, ph, col, al] of rib) {
      const u = (x / AW) * Math.PI * 2, mid = (yc + amp * Math.sin(u * k + ph) + 0.04 * Math.sin(u * k * 3 + ph)) * AH, th = AH * 0.11;
      const fade = 0.6 + 0.4 * Math.sin(u * (k + 1) + ph * 2);
      for (let y = 0; y < AH; y++) {
        const e = Math.exp(-(((y - mid) / th) ** 2)) * al * fade * (1 - y / AH * 0.6); if (e < 0.004) continue;
        const i = (y * AW + x) * 4, A0 = d[i + 3] / 255, A = e + A0 * (1 - e);
        for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round((col[ch] * e + d[i + ch] * A0 * (1 - e)) / A);
        d[i + 3] = Math.round(A * 255);
      }
    }
    ag.putImageData(im, 0, 0); B.aurora = a;
  }
  if (key === 'sky') {
    // a thin cloud wisp: a soft flat ellipse
    const s = zmCanvas(64, 10), sg = s.getContext('2d');
    sg.save(); sg.translate(32, 5); sg.scale(1, 10 / 64); sg.fillStyle = zmRadial(sg, 0, 0, 32, [[0, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]); sg.fillRect(-32, -32, 64, 64); sg.restore();
    B.wisp = s;
  }
  if (key === 'grove') {
    const s = zmCanvas(16, 16), sg = s.getContext('2d');
    sg.fillStyle = zmRadial(sg, 8, 8, 8, [[0, 'rgba(220,255,140,0.55)'], [0.4, 'rgba(220,255,140,0.18)'], [1, 'rgba(220,255,140,0)']]); sg.fillRect(0, 0, 16, 16);
    B.fly = s;
    const p = zmCanvas(64, 64), pg = p.getContext('2d');
    pg.fillStyle = zmRadial(pg, 32, 32, 32, [[0, 'rgba(255,196,120,0.24)'], [0.5, 'rgba(255,186,110,0.10)'], [1, 'rgba(255,180,100,0)']]); pg.fillRect(0, 0, 64, 64);
    B.pool = p;
  }
  return (ZMOOD.bake[key] = B);
}
// ---- one zone's look at strength k
function zmoodDraw(key, k, w, cam, now, fast, Z) {
  const C = ZMOOD[key], D = ctx.canvas.width / VW, B = zmoodBake(key, D), nk = typeof nightK === 'function' && window.GAME ? nightK(GAME.profile) : 0, day = 1 - nk;
  const camX = cam.x * Z, camY = cam.y * Z;
  // the big layers in device pixels, 1:1
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // the colour grade and its edge or shade: one multiply (lighter at night: the night's own veil does the rest)
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = k * C.a * (1 - 0.45 * nk); ctx.drawImage(B.mul, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  // the sun's glow (it fades out through dusk)
  if (B.sun) { ctx.globalAlpha = k * day; ctx.drawImage(B.sun, B.sunX, 0); }
  if (B.frame) {
    const f = B.frame, W = f.width, H = f.height, bx = B.bx, by = B.by;
    ctx.globalAlpha = k; ctx.drawImage(f, 0, 0, W, by, 0, 0, W, by); ctx.drawImage(f, 0, H - by, W, by, 0, H - by, W, by);
    ctx.drawImage(f, 0, by, bx, H - by * 2, 0, by, bx, H - by * 2); ctx.drawImage(f, W - bx, by, bx, H - by * 2, W - bx, by, bx, H - by * 2);
  }
  if (B.aurora) {
    const AW = B.aurora.width, off = Math.round(zmMod((now / 90 + camX * 0.15) * D, AW));
    ctx.globalAlpha = k * (0.85 + 0.15 * Math.sin(now / 6000)) * (0.85 + 0.15 * nk);
    ctx.drawImage(B.aurora, -off, 0); if (AW - off < ctx.canvas.width) ctx.drawImage(B.aurora, AW - off, 0);
  }
  ctx.restore();
  if (B.pool && w.player) {
    const p = w.player, R = 74 * Z / 1.5, x = (p.x - cam.x) * Z, y = (p.y - 12 - cam.y) * Z;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.drawImage(B.pool, x - R, y - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over';
  }
  if (fast) return;
  const kind = zmoodWeatherKind(w), pad = 24, SW = VW + pad * 2, SH = VH + pad * 2;
  // a spot in screen space anchored to the world (it stays put as the camera moves), wrapping round the screen
  const sx = (u, par) => zmMod(u * SW - camX * par, SW) - pad, sy = (v, par) => zmMod(v * SH - camY * par, SH) - pad;
  const rnd = (i, s) => ((i * 9301 + 49297 + s * 7919) % 233280) / 233280;
  if (key === 'grove') {
    const nf = zmoodFireflyHere(w) ? 0 : C.firefly;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nf; i++) {
      const x = sx(rnd(i, 1), 1) + Math.sin(now / 2300 + i * 1.7) * 18, y = sy(rnd(i, 2), 1) + Math.cos(now / 2900 + i * 2.3) * 12;
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 1400 + i * 1.3));
      ctx.globalAlpha = k * glow; ctx.drawImage(B.fly, x - 5, y - 5, 10, 10);
      ctx.globalAlpha = k * (0.4 + 0.5 * glow); ctx.fillStyle = '#f4ffc0'; ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    }
    ctx.globalCompositeOperation = 'source-over';
    const nl = kind === 'leaves' ? Math.min(3, C.leaf) : C.leaf;
    for (let i = 0; i < nl; i++) {
      const q = zmMod(now / (16000 + rnd(i, 3) * 8000) + rnd(i, 4), 1), sw = Math.sin(now / (1400 + rnd(i, 5) * 600) + i * 2);
      const x = zmMod(rnd(i, 6) * SW + q * 90 + sw * 8 - camX, SW) - pad, y = q * (VH + 20) - 10, flip = Math.cos(now / (900 + i * 130) + i);
      ctx.save(); ctx.globalAlpha = k * 0.8 * Math.sin(q * Math.PI); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sw * 0.5); ctx.scale(Math.max(0.3, Math.abs(flip)), 1);
      ctx.fillStyle = i % 2 ? '#b48ae0' : '#9a6cc8'; ctx.fillRect(-2.5, -1.2, 5, 2.4); ctx.fillRect(-1.5, -2, 3, 0.8);
      ctx.fillStyle = '#6a4a98'; ctx.fillRect(-1.5, -0.3, 4, 0.6); ctx.restore();
    }
  }
  if (key === 'sky') {
    for (let i = 0; i < C.wisp; i++) {
      const L = 110 + rnd(i, 1) * 90, x = zmMod(rnd(i, 2) * (VW + L) + now / (140 + i * 30) - camX * 0.5, VW + L) - L, y = 20 + rnd(i, 3) * (VH - 60) - zmMod(camY * 0.3, 1);
      ctx.globalAlpha = k * (0.4 + 0.1 * Math.sin(now / 5000 + i)); ctx.drawImage(B.wisp, x, y, L, 10 + rnd(i, 4) * 6);
    }
    for (let i = 0; i < C.feather; i++) {
      const q = zmMod(now / (14000 + rnd(i, 5) * 7000) + rnd(i, 6), 1), sw = Math.sin(now / (1600 + i * 170) + i);
      const x = zmMod(rnd(i, 7) * SW + q * 120 + sw * 10 - camX, SW) - pad, y = q * (VH + 20) - 10, flip = Math.cos(now / (1100 + i * 90) + i);
      ctx.save(); ctx.globalAlpha = k * 0.8 * Math.sin(q * Math.PI); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(0.6 + sw * 0.4); ctx.scale(Math.max(0.3, Math.abs(flip)), 1);
      if (i % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -0.8, 6, 1.6); ctx.fillStyle = '#c8d8f0'; ctx.fillRect(-3, -0.2, 6, 0.4); }
      else { ctx.fillStyle = '#ffc8dc'; ctx.fillRect(-1.5, -1.2, 3, 2.4); ctx.fillStyle = '#ff9ec0'; ctx.fillRect(-0.5, -0.5, 1, 1); }
      ctx.restore();
    }
  }
  if (key === 'frost') {
    const ns = kind === 'snow' ? 0 : C.snow;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < ns; i++) {
      const q = zmMod(now / (11000 + rnd(i, 1) * 7000) + rnd(i, 2), 1), x = zmMod(rnd(i, 3) * SW + Math.sin(now / 1500 + i) * 10 + q * 26 - camX * 0.6, SW) - pad, y = q * (VH + 10) - 5;
      const big = i % 4 === 0; ctx.globalAlpha = k * (big ? 0.8 : 0.6);
      if (big) ctx.fillRect(x - 1, y - 1, 2, 2); else ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    }
    for (let i = 0; i < C.twinkle; i++) {
      const tw = 0.5 + 0.5 * Math.sin(now / 1800 + i * 2.4); if (tw < 0.25) continue;
      const x = sx(rnd(i, 4), 1), y = sy(rnd(i, 5), 1), L = 1.2 + 1.2 * tw;
      ctx.globalAlpha = k * 0.6 * tw; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(x - L, y - 0.35, L * 2, 0.7); ctx.fillRect(x - 0.35, y - L, 0.7, L * 2);
    }
  }
  if (key === 'desert') {
    const storm = typeof sandstormK === 'function' ? 1 - sandstormK() : 1, sand = kind === 'sand';
    for (let i = 0; i < C.streak; i++) {
      const q = zmMod(now / (5200 + rnd(i, 1) * 2600) + rnd(i, 2), 1), L = 18 + rnd(i, 3) * 22, x = VW + 30 - q * (VW + 80), y = zmMod(rnd(i, 4) * SH - camY, SH) - pad;
      ctx.globalAlpha = k * storm * 0.22 * Math.sin(q * Math.PI); ctx.fillStyle = '#fff4d8'; ctx.fillRect(x, y, L, 0.8);
    }
    const nm = sand ? Math.round(C.mote / 2) : C.mote;
    ctx.fillStyle = '#ffe8b0';
    for (let i = 0; i < nm; i++) {
      const x = sx(rnd(i, 5), 1) + Math.sin(now / 2600 + i * 1.9) * 14 - zmMod(now / 160 + i * 40, 60), y = sy(rnd(i, 6), 1) + Math.cos(now / 3100 + i) * 8;
      ctx.globalAlpha = k * storm * (0.3 + 0.25 * Math.sin(now / 2000 + i)); ctx.fillRect(x, y, 1.1, 1.1);
    }
  }
}
// the whole thing, for the hero's spot in the overworld
function drawZoneMood(w, cam, now) {
  if (!w || !cam || !w.overworld || w.interior || w.cave || w.rift || w.arena) return;
  if (window.GAME && GAME.scene && GAME.scene !== 'world') return;
  const Z = w.zoom || ZOOM, cx = cam.x + VW / Z / 2, W = zmoodWeights(cx), fast = !!(typeof SET !== 'undefined' && SET.fast);
  ctx.save(); ctx.imageSmoothingEnabled = true;
  try { for (const z in W) { const key = ZMOOD_KEY[z], k = W[z]; if (key && k > 0.01) zmoodDraw(key, k, w, cam, now, fast, Z); } }
  finally { ctx.restore(); }
}
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...r) => {
    try { drawZoneMood(w, cam, now); } catch (e) { if (!drawZoneMood.warned) { drawZoneMood.warned = true; console.warn('zone mood', e); } }
    return base(w, cam, now, ...r);
  };
}

;
//# sourceMappingURL=zch_20.js.map
