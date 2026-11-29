'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_24.js'] = 1;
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
    // PHONE COSTS (2026-11-28): the glow is a quarter disc in its square; it is drawn as 8 bands of rows, each only as wide as the
    // disc reaches at its top row (+1 px), so the empty far corner (about a sixth of the square) is not drawn at all
    B.sunBands = [];
    for (let i = 0, n = 8; i < n; i++) {
      const y0 = Math.round(S * i / n), y1 = Math.round(S * (i + 1) / n), ext = Math.min(S, Math.ceil(Math.sqrt(Math.max(0, S * S - y0 * y0))) + 1);
      B.sunBands.push([side < 0 ? 0 : S - ext, y0, ext, y1 - y0]);
    }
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
    // (PHONE COSTS: only the rows with any colour in them are drawn)
    let r0 = AH, r1 = 0;
    for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) if (d[(y * AW + x) * 4 + 3]) { if (y < r0) r0 = y; r1 = y + 1; break; }
    B.auY0 = Math.min(r0, r1); B.auH = Math.max(0, r1 - B.auY0);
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
  // (1:1 copies of parts of the bakes: no smoothing, so a band's edge takes nothing from its neighbour)
  ctx.imageSmoothingEnabled = false;
  if (B.sun && day > 0) { ctx.globalAlpha = k * day; for (const [x, y, w, h] of B.sunBands) ctx.drawImage(B.sun, x, y, w, h, B.sunX + x, y, w, h); }
  if (B.frame) {
    const f = B.frame, W = f.width, H = f.height, bx = B.bx, by = B.by;
    ctx.globalAlpha = k; ctx.drawImage(f, 0, 0, W, by, 0, 0, W, by); ctx.drawImage(f, 0, H - by, W, by, 0, H - by, W, by);
    ctx.drawImage(f, 0, by, bx, H - by * 2, 0, by, bx, H - by * 2); ctx.drawImage(f, W - bx, by, bx, H - by * 2, W - bx, by, bx, H - by * 2);
  }
  if (B.aurora) {
    const AW = B.aurora.width, off = Math.round(zmMod((now / 90 + camX * 0.15) * D, AW));
    ctx.globalAlpha = k * (0.85 + 0.15 * Math.sin(now / 6000)) * (0.85 + 0.15 * nk);
    const y0 = B.auY0, h = B.auH;
    if (h > 0) { ctx.drawImage(B.aurora, 0, y0, AW, h, -off, y0, AW, h); if (AW - off < ctx.canvas.width) ctx.drawImage(B.aurora, 0, y0, AW, h, AW - off, y0, AW, h); }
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
// ==== js/talkcircuit.js ====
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
  c.width = Math.ceil((w + pad * 2) * S); c.height = Math.ceil(h * S);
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
  c.width = Math.ceil((w + pad * 2) * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.font = css; g.textBaseline = 'middle';
  let x = pad;
  g.shadowColor = 'rgba(90,210,255,0.6)'; g.shadowBlur = 2.5 * S; g.fillStyle = TCIRC.name;
  chars.forEach((ch, i) => { g.fillText(ch, x * S, h * S / 2); x += adv[i] + sp; });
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

;
// ==== js/lagreport.js ====
'use strict';
// LAG RECORDER (2026-11-28; the user plays on an Android phone and says it still lags). SETTINGS ▸ DISPLAY ▸ LAG REPORT turns it
// on (kept in SET.lagRec, so it also records from the next start). While it is on:
//   - every browser frame is timed (the gap between frames, as js/fpsmeter.js does) and so is the time spent inside the game's
//     own frame() (wrapped below). A frame whose gap or work is over LAG.hitchMs is a HITCH, kept with what was going on:
//     the scene, the open menu, the place (zone, town, cave, interior, rift), monsters and effects alive, a spell cast, a black
//     hole open, the vehicle, the idle-time jobs that ran just before it (perfmemo.js PWARM and the others: requestIdleCallback
//     is wrapped to time them; one over LAG.idleLongMs is kept on its own list with its function name), and the JS heap.
//   - the browser's own long tasks (PerformanceObserver 'longtask', where the phone has it) are listed too.
//   - a small chip in the bottom-left corner (beside the move stick on touch) says "● REC  fps · hitches" (a DOM box, never over the HUD's panels).
//   Only the last LAG.max hitches are kept (a ring), with small counters per scene and per zone. Nothing names the player:
//   the hero is only its level, class and zone. SEND LAG REPORT posts it to the game server (tools/serve.py /lag/report), which
//   answers with a short code the player passes on; tools/lag_fetch.py CODE reads it back. If the server does not answer, the
//   report is copied to the clipboard instead. What was recorded is kept over a restart (localStorage, written when the page hides).
const LAG = { hitchMs: 34, idleLongMs: 12, max: 400, maxIdle: 150, maxLong: 150, maxHeap: 120, store: 'zch_lagrec',
  on: false, t0: 0, recMs: 0, runs: 0, ring: [], idle: [], long: [], heap: [], by: {}, zones: {},
  frames: 0, drawn: 0, hitches: 0, h60: 0, h100: 0, worst: 0, workMax: 0,
  prevNow: 0, prevWork: 0, drew: false, castNow: '', castPrev: '', idleRun: [], lastIdle: null,
  gaps: [], works: [], hz: 0, hzAt: 0,
  key: '-', zone: '-', keyAt: 0, sec: { t: 0, n: 0, fps: 0 }, chip: null, tick: 0, obs: null, code: null, copyNext: false, busy: false };
// ---------------------------------------------------------------- the settings rows (DISPLAY, under FRAME RATE)
{
  const rows = [
    { id: 'lagRec', name: 'LAG REPORT', steps: [false, true], label: v => (v ? 'On  (recording)' : 'Off') },
    { id: 'lagSend', name: 'SEND LAG REPORT', steps: null, label: () => lagRowLabel(), act: () => lagSend() },
  ];
  const at = SET_ROWS.findIndex(R => R.id === 'fps');
  SET_ROWS.splice(at < 0 ? SET_ROWS.length : at + 1, 0, ...rows);
  const G = SET_GROUPS.find(g => g.name === 'DISPLAY');
  if (G) { const i = G.ids.indexOf('fps'); G.ids.splice(i < 0 ? G.ids.length : i + 1, 0, 'lagRec', 'lagSend'); }
}
function lagRowLabel() {
  if (LAG.busy) return 'Sending…';
  if (LAG.copyNext) return 'Press to copy the report';
  if (LAG.code) return `Sent · code ${LAG.code}`;
  if (!LAG.frames) return SET.lagRec ? 'Recording · play a little first' : 'Turn LAG REPORT on first';
  return LAG.hitches ? `${LAG.hitches} slow moment${LAG.hitches === 1 ? '' : 's'} · press to send` : 'Smooth so far · press to send';
}
// ---------------------------------------------------------------- what was going on (only worked out for a hitch, or twice a second)
function lagPlace(w) {
  if (!w) return ['none', '-'];
  const p = w.player;
  try {
    if (w.rift) return ['rift', (w.rift.name || w.name || 'rift') + ''];
    if (w.cave) return ['cave', (w.name || 'black hole') + ''];
    if (w.interior) return ['interior', (typeof w.interior === 'string' ? w.interior : w.interior.name || w.interior.id || w.name || 'inside') + ''];
    if (w.overworld && p && typeof regionAt === 'function') {
      const R = regionAt(p.x), town = typeof inTown === 'function' && inTown(p.x);
      const name = !R ? 'road' : R.zone < 0 ? areaName(R) : `${ZONES[R.zone].name} · ${areaName(R)}`;
      return [town ? 'town' : 'wilds', name];
    }
    return [w.overworld ? 'overworld' : 'other', (w.name || '-') + ''];
  } catch (e) { return ['other', '-']; }
}
function lagKeyNow() {
  const G = window.GAME, m = G && G.menu, w = G && G.world;
  const [kind, zone] = G && G.scene === 'world' ? lagPlace(w) : [G ? G.scene || '-' : '-', '-'];
  LAG.key = (G ? G.scene || '-' : '-') + (m ? ' / menu ' + m.type : ' / ' + kind);
  LAG.zone = G && G.scene === 'world' ? zone : '-';
}
function lagCtx(cast) {
  const G = window.GAME, w = G && G.world, p = w && w.player, m = G && G.menu, o = {};
  o.sc = G ? G.scene || '-' : '-';
  if (m) o.menu = m.type + (m.view ? ':' + m.view : '');
  if (w && o.sc === 'world') {
    const [kind, zone] = lagPlace(w); o.kind = kind; o.zone = zone;
    let mon = 0; for (const a of w.actors || []) if (a.kind === 'monster' && !a.dead) mon++;
    o.mon = mon; o.act = (w.actors || []).length;
    o.fx = (w.fx || []).length;
    o.part = (w.particles || []).length + (w.sparks || []).length + (w.slashes || []).length + (w.floats || []).length;
    o.proj = (w.bolts || []).length + (w.projectiles || w.shots || []).length + (w.circles || []).length;
    if (w.caves && w.caves.some(c => c.open)) o.hole = 1;
    if (p && p.driving) o.veh = String(p.driving);
  }
  if (G && G.net) o.net = G.net.role || 1;
  if (cast) o.cast = cast;
  if (performance.memory) o.heap = Math.round(performance.memory.usedJSHeapSize / 1048576);
  return o;
}
// ---------------------------------------------------------------- timing every frame
function lagAfter(now, work) {
  const gap = LAG.prevNow ? now - LAG.prevNow : 0; LAG.prevNow = now;
  const prevWork = LAG.prevWork; LAG.prevWork = work;
  const idle = LAG.idleRun; LAG.idleRun = [];
  const castPrev = LAG.castPrev; LAG.castPrev = LAG.castNow;
  // (a hidden page or a long pause, like the phone sleeping, is not lag)
  if (!gap || gap > 3000 || document.hidden) { LAG.castNow = ''; return; }
  LAG.frames++; LAG.recMs += gap;
  // (the screen's refresh rate: the median browser frame gap, worked out every 2 s; the game's own frame() work, drawn frames only)
  LAG.gaps.push(gap); if (LAG.gaps.length > 120) LAG.gaps.shift();
  if (now - LAG.hzAt > 2000 && LAG.gaps.length >= 30) { LAG.hzAt = now; const s = LAG.gaps.slice().sort((x, y) => x - y); LAG.hz = Math.round(1000 / s[s.length >> 1]); }
  if (LAG.drew) {
    LAG.works.push(work); if (LAG.works.length > 600) LAG.works.shift();
    LAG.drawn++;
    const S = LAG.sec; S.n++; if (now - S.t >= 1000) { S.fps = Math.round(S.n * 1000 / (now - S.t)); S.t = now; S.n = 0; }
  }
  if (now - LAG.keyAt > 500) { LAG.keyAt = now; lagKeyNow(); }
  const B = LAG.by[LAG.key] || (LAG.by[LAG.key] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0 });
  const Z = LAG.zones[LAG.zone] || (LAG.zones[LAG.zone] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0 });
  for (const C of [B, Z]) { C.ms += gap; if (LAG.drew) C.f++; }
  if (work > LAG.workMax) LAG.workMax = work;
  if (gap > LAG.hitchMs || work > LAG.hitchMs) {
    LAG.hitches++; if (gap > 60) LAG.h60++; if (gap > 100) LAG.h100++; if (gap > LAG.worst) LAG.worst = gap;
    for (const C of [B, Z]) { C.h++; if (gap > 60) C.h60++; if (gap > C.worst) C.worst = Math.round(gap); }
    const cast = [castPrev, LAG.castNow].filter(Boolean).join(' then ');
    const H = Object.assign({ t: Math.round(now - LAG.t0), gap: Math.round(gap), work: +work.toFixed(1), prev: +prevWork.toFixed(1) }, lagCtx(cast));
    if (idle.length) H.idle = idle.map(([n, ms]) => `${n} ${ms.toFixed(1)}`);
    else if (LAG.lastIdle && now - LAG.lastIdle[2] < 100) H.idleJust = `${LAG.lastIdle[0]} ${LAG.lastIdle[1].toFixed(1)}`;
    LAG.ring.push(H); if (LAG.ring.length > LAG.max) LAG.ring.shift();
  }
  LAG.castNow = '';
}
{
  const base = frame;
  frame = now => {
    if (!LAG.on) return base(now);
    const t = performance.now(); LAG.drew = false;
    try { return base(now); } finally { try { lagAfter(now, performance.now() - t); } catch (e) {} }
  };
}
{ const ef = endFrameInput; endFrameInput = (...a) => { LAG.drew = true; return ef(...a); }; }
// a spell cast this frame (each kind of cast, by its function's name)
for (const nm of ['castSpell', 'castFusion', 'castLayer', 'castLayered']) {
  try {
    const base = window[nm]; if (typeof base !== 'function') continue;
    const wrapped = function (...a) { if (LAG.on) LAG.castNow = nm; return base.apply(this, a); };
    if (nm === 'castSpell') castSpell = wrapped;
    else if (nm === 'castFusion') castFusion = wrapped;
    else if (nm === 'castLayer') castLayer = wrapped;
    else castLayered = wrapped;
  } catch (e) {}
}
// idle-time jobs: each one timed (a PWARM job by its key), a long one kept on its own list
if (typeof window.requestIdleCallback === 'function') {
  const ric = window.requestIdleCallback.bind(window);
  window.requestIdleCallback = (cb, opt) => ric(dl => {
    if (!LAG.on || typeof cb !== 'function') return cb(dl);
    let name = cb.name || 'anonymous';
    try { if (name === 'pwarmRun' && typeof PWARM === 'object' && PWARM.q[0]) name += ':' + PWARM.q[0].key; } catch (e) {}
    const t = performance.now();
    try { return cb(dl); } finally {
      const ms = performance.now() - t, now = performance.now();
      LAG.idleRun.push([name, ms]); if (LAG.idleRun.length > 8) LAG.idleRun.shift();
      LAG.lastIdle = [name, ms, now];
      if (ms > LAG.idleLongMs) {
        const E = { t: Math.round(now - LAG.t0), ms: +ms.toFixed(1), name: name.slice(0, 120), at: LAG.key, zone: LAG.zone };
        LAG.idle.push(E); if (LAG.idle.length > LAG.maxIdle) LAG.idle.shift();
      }
    }
  }, opt);
}
function lagLongTasks(on) {
  try {
    if (!on) { if (LAG.obs) LAG.obs.disconnect(); LAG.obs = null; return; }
    if (LAG.obs || typeof PerformanceObserver !== 'function' || !(PerformanceObserver.supportedEntryTypes || []).includes('longtask')) return;
    LAG.obs = new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        LAG.long.push({ t: Math.round(e.startTime - LAG.t0), ms: Math.round(e.duration), at: LAG.key, zone: LAG.zone });
        if (LAG.long.length > LAG.maxLong) LAG.long.shift();
      }
    });
    LAG.obs.observe({ entryTypes: ['longtask'] });
  } catch (e) { LAG.obs = null; }
}
// ---------------------------------------------------------------- the corner chip
// (the bottom-left corner of the game, where no HUD is drawn: on touch just right of the move stick, else right of the key list
// down the left edge (game x 84).
// The top bar is full outdoors (the hero panel, ☰ ⛶, the place and clock plate, the trackers). Hidden while a menu is open.)
function lagChipPlace(box) {
  const G = window.GAME, hide = !G || !!G.menu || G.scene !== 'world';
  box.style.display = hide ? 'none' : '';
  const c = typeof cv !== 'undefined' && cv.getBoundingClientRect(); if (hide || !c || !c.width) return;
  const st = typeof TOUCH !== 'undefined' && TOUCH.on && document.querySelector('#tc > .stick');
  const r = st && st.getBoundingClientRect(), k = c.width / VW;
  const left = r && r.width ? r.right + 6 : c.left + 84 * k;
  box.style.left = Math.round(left) + 'px'; box.style.top = Math.round(Math.min(innerHeight, c.bottom) - box.offsetHeight - 6) + 'px';
}
function lagChip(on) {
  if (!on) { if (LAG.chip) LAG.chip.remove(); LAG.chip = null; return; }
  if (!LAG.chip) {
    const box = LAG.chip = document.createElement('div'); box.id = 'lag-chip';
    box.style.cssText = 'position:fixed;z-index:20;padding:2px 6px;border-radius:5px;background:rgba(14,8,6,0.82);border:1px solid rgba(255,140,120,0.45);color:#ffe9d0;font:600 10px/1.25 "Trebuchet MS",system-ui,sans-serif;pointer-events:none;white-space:pre;letter-spacing:0.2px';
    document.body.appendChild(box);
  }
  const box = LAG.chip, fps = LAG.sec.fps;
  const cap = typeof SET !== 'undefined' && SET.fps === 30 ? 30 : 60, hz = LAG.hz ? ` · ${LAG.hz} Hz` : '';
  const s = `● REC  ${fps} fps\ncap ${cap}${hz}\n${LAG.hitches} hitch${LAG.hitches === 1 ? '' : 'es'}`, t = typeof tr === 'function' ? s.split('\n').map(L => tr(L)).join('\n') : s;
  if (box.textContent !== t) box.textContent = t;
  lagChipPlace(box);
}
// ---------------------------------------------------------------- on / off (the settings row only changes SET.lagRec: looked at twice a second)
function lagReset() {
  Object.assign(LAG, { gaps: [], works: [], hz: 0, hzAt: 0, t0: performance.now(), recMs: 0, runs: 1, ring: [], idle: [], long: [], heap: [], by: {}, zones: {}, frames: 0, drawn: 0, hitches: 0, h60: 0, h100: 0, worst: 0, workMax: 0, code: null, copyNext: false });
}
function lagStart(quiet) {
  if (LAG.on) return;
  // (at start-up a recording that was on carries on; turned on in SETTINGS, it starts afresh)
  if (!quiet || !lagRestore()) { lagReset(); try { localStorage.removeItem(LAG.store); } catch (e) {} }
  LAG.on = true; LAG.prevNow = 0; LAG.sec = { t: performance.now(), n: 0, fps: 0 };
  lagLongTasks(true); lagChip(true);
  if (!quiet && window.GAME) GAME.toast('Lag recorder on: play as usual, then SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT', '#ffc8b0');
}
function lagStop() {
  if (!LAG.on) return;
  LAG.on = false; lagLongTasks(false); lagChip(false);
  if (window.GAME) GAME.toast('Lag recorder off · what it recorded can still be sent', '#c9c1a8');
}
// (a recording left on starts with the game, quietly: a slow or hidden page may run its timers late)
if (typeof SET !== 'undefined' && SET.lagRec) { try { lagStart(true); } catch (e) {} }
setInterval(() => {
  try {
    const want = typeof SET !== 'undefined' && !!SET.lagRec;
    if (want !== LAG.on) { if (want) lagStart(false); else lagStop(); }
    LAG.tick++;
    if (!LAG.on) return;
    lagChip(true);
    if (LAG.tick % 20 === 0 && performance.memory) { LAG.heap.push([Math.round(performance.now() - LAG.t0), Math.round(performance.memory.usedJSHeapSize / 1048576)]); if (LAG.heap.length > LAG.maxHeap) LAG.heap.shift(); }
  } catch (e) {}
}, 500);
// kept over a restart: written when the page hides (a phone may close a hidden page), read back when recording starts again
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !LAG.on || !LAG.frames) return;
  try { localStorage.setItem(LAG.store, JSON.stringify({ at: Date.now(), r: lagReport() })); } catch (e) {}
});
function lagRestore() {
  try {
    const S = JSON.parse(localStorage.getItem(LAG.store) || 'null'); if (!S || !S.r || Date.now() - S.at > 2 * 86400000) return false;
    const R = S.r, sh = -(R.recMs || 0) - 1000;
    lagReset();
    const move = L => (L || []).map(e => Object.assign({}, e, { t: (e.t || 0) + sh }));
    Object.assign(LAG, { recMs: R.recMs || 0, runs: (R.runs || 1) + 1, ring: move(R.hitches), idle: move(R.idle), long: move(R.long), by: R.sum.byScene || {}, zones: R.sum.byZone || {},
      frames: R.sum.frames || 0, drawn: R.sum.drawn || 0, hitches: R.sum.hitches || 0, h60: R.sum.over60 || 0, h100: R.sum.over100 || 0, worst: R.sum.worst || 0, workMax: R.sum.workMax || 0 });
    return true;
  } catch (e) { return false; }
}
// ---------------------------------------------------------------- the report
function lagReport() {
  const G = window.GAME, pr = G && G.profile, n = navigator;
  const fps = C => (C.ms ? +(C.f * 1000 / C.ms).toFixed(1) : 0), round = O => { const o = {}; for (const k in O) { const C = O[k]; o[k] = { f: C.f, ms: Math.round(C.ms), h: C.h, h60: C.h60, worst: C.worst, fps: fps(C) }; } return o; };
  let cls = ''; try { cls = pr && CLASSES[pr.cls] ? CLASSES[pr.cls].name : ''; } catch (e) {}
  const rep = {
    v: 1, build: window.ZCH_BUILD || 'dev', live: window.ZCH_LIVE || '', apk: window.ZCH_APK_BUILD || '', at: new Date().toISOString(), recMs: Math.round(LAG.recMs), runs: LAG.runs,
    app: !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform()),
    device: { ua: n.userAgent, scr: [screen.width, screen.height], view: [innerWidth, innerHeight], dpr: devicePixelRatio || 1, cores: n.hardwareConcurrency || 0, mem: n.deviceMemory || 0,
      touch: typeof TOUCH !== 'undefined' && !!TOUCH.on, canvas: typeof cv !== 'undefined' ? [cv.width, cv.height] : null },
    set: { res: typeof RES !== 'undefined' ? RES : null, fast: !!SET.fast, fpsCap: SET.fps, text: SET.textSize, lang: SET.lang, night: SET.night, motion: !!SET.motion, tsize: SET.tsize },
    hero: pr ? { lv: pr.lv | 0, cls, zone: LAG.zone } : null,
    sum: { frames: LAG.frames, drawn: LAG.drawn, fps: LAG.recMs ? +(LAG.drawn * 1000 / LAG.recMs).toFixed(1) : 0, hitches: LAG.hitches, over60: LAG.h60, over100: LAG.h100,
      worst: Math.round(LAG.worst), workMax: +LAG.workMax.toFixed(1), hz: LAG.hz, fpsCap: SET.fps === 30 ? 30 : 60, fpsNow: LAG.sec.fps, workMed: lagPct(LAG.works, 0.5), workP90: lagPct(LAG.works, 0.9), hitchMs: LAG.hitchMs, idleLong: LAG.idle.length, longTasks: LAG.long.length, longTaskApi: !!LAG.obs,
      byScene: round(LAG.by), byZone: round(LAG.zones) },
    hitches: LAG.ring.slice(), idle: LAG.idle.slice(), long: LAG.long.slice(), heap: LAG.heap.slice(),
  };
  // (the server takes 200 KB at most: the oldest hitches go first)
  let s = JSON.stringify(rep);
  while (s.length > 190000 && rep.hitches.length > 20) { rep.hitches.splice(0, Math.ceil(rep.hitches.length / 5)); rep.idle.splice(0, Math.ceil(rep.idle.length / 5)); rep.long.splice(0, Math.ceil(rep.long.length / 5)); s = JSON.stringify(rep); }
  return rep;
}
// (a percentile of a list of times, in ms with one decimal)
function lagPct(L, q) { if (!L.length) return 0; const s = L.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(1); }
function lagCopy(text) {
  const old = () => {
    try {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
    } catch (e) { return false; }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => old());
  return Promise.resolve(old());
}
function lagSend() {
  const G = GAME;
  if (LAG.busy) return;
  if (!LAG.frames) return G.toast(SET.lagRec ? 'Play a little first: nothing is recorded yet' : 'Turn LAG REPORT on and play a little first', '#ffc8b0');
  const body = JSON.stringify(lagReport());
  if (LAG.copyNext) {
    return lagCopy(body).then(ok => { if (ok) LAG.copyNext = false; G.toast(ok ? 'Report copied: paste it in a message' : 'Copying did not work here: try again in a moment', ok ? '#8fffd0' : '#ffb070'); });
  }
  LAG.busy = true; G.toast('Sending the lag report…', '#c9c1a8');
  const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(() => ac && ac.abort(), 15000);
  fetch(srvUrl('lag/report'), { method: 'POST', body, signal: ac ? ac.signal : undefined })
    .then(r => r.json()).then(j => {
      clearTimeout(tm); LAG.busy = false;
      if (!j || !j.code) throw new Error('no code');
      LAG.code = j.code; LAG.copyNext = false;
      G.toast(`Lag report sent · code ${j.code} · please pass the code on`, '#8fffd0');
    }).catch(() => {
      clearTimeout(tm); LAG.busy = false;
      lagCopy(body).then(ok => {
        LAG.copyNext = !ok;
        G.toast(ok ? 'The server did not answer: the report was copied instead, paste it in a message' : 'The server did not answer: press SEND LAG REPORT again to copy the report', '#ffb070');
      });
    });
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
// 16b ASKED AGAIN WHEN IT KEEPS LAGGING (2026-11-28, with the lag recorder, js/lagreport.js). Still on SHARP, on a touch screen, the
//    world's frames are counted all the time in one-second buckets (PFIT.win, cheap). When the last PFIT.lag.spanMs of world play
//    ran under the frame cap's slow line (PFIT.lag.fps: 40 at FRAME RATE 60, 24 at 30), or the last minute had PFIT.lag.hitches
//    frames over PFIT.lag.hitchMs, the same calm card offers FAST again (it says why), never more than once a day if the player
//    never chose, and once a week at most if they chose SHARP themselves (KEEP SHARP on the card, or PERFORMANCE in SETTINGS).
//    SET.fastReAt keeps when it was last offered; once a session at most.
PFIT.lag = { spanMs: 20000, fps: { 60: 40, 30: 24 }, hitchMs: 60, hitches: 5, dayMs: 86400000, weekMs: 7 * 86400000 };
PFIT.win = []; PFIT.again = false; PFIT.againShown = false;
// 16c FRAME RATE 60 ON A FAST PHONE (2026-11-28: a touch screen starts at FRAME RATE 30, settings.js, which on a fast 120 Hz phone
//    can itself feel like lag). While FRAME RATE is 30 on a touch screen, the time the game's frame() takes is sampled in world
//    play (PFIT.work, the last PFIT.fps60.samples drawn frames). When its median is under PFIT.fps60.medMs and nine frames in ten
//    under PFIT.fps60.p90Ms (60 frames a second leave 16.7 ms each), after PFIT.fps60.playMs of world play, the calm card offers
//    FRAME RATE 60 instead (at once, no reload), and the FAST offers above become this one on such a phone. Same rules as 16b:
//    once a day at most if the player never chose, once a week if they chose (KEEP 30, or FRAME RATE changed in SETTINGS).
//    SET.fpsAsked / fpsAskedAt / fpsReAt keep the answers. The default itself is unchanged.
PFIT.fps60 = { samples: 400, medMs: 7, p90Ms: 12, playMs: 20000 };
PFIT.work = []; PFIT.worldMs = 0; PFIT.drew = false; PFIT.fpsShown = false; PFIT.fps0 = null;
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
const pfitWanted = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && !SET.fastAsked && typeof RES_FIT !== 'undefined' && !RES_FIT.fast;   // (NATIVE RESOLUTION 2026-11-28: RES_FIT.fast, loaded on FAST; RES itself is no longer 1 there)
// 16b: may the card come again? (Sharp now, touch, not yet this session, and a day, or a week after a choice, since the last time)
function pfitAgainOk() {
  if (PFIT.againShown || typeof TOUCH === 'undefined' || !TOUCH.on || typeof SET === 'undefined' || SET.fast || typeof RES_FIT === 'undefined' || RES_FIT.fast) return false;   // (NATIVE RESOLUTION: loaded on FAST, RES_FIT.fast)
  const chose = !!SET.fastAsked;
  // (a choice saved before 16b, or just made in SETTINGS, has no time: the week counts from now)
  if (chose && !SET.fastAskedAt) { SET.fastAskedAt = Date.now(); if (typeof setSave === 'function') setSave(); }
  const wait = chose ? PFIT.lag.weekMs : PFIT.lag.dayMs, since = Date.now() - Math.max(+SET.fastReAt || 0, chose ? +SET.fastAskedAt || 0 : 0);
  return since >= wait;
}
// 16b: one second of world play into its bucket; true when the play has kept lagging
function pfitLagging(d) {
  const W = PFIT.win; let B = W[W.length - 1];
  if (!B || B.ms >= 1000) { B = { ms: 0, n: 0, h: 0 }; W.push(B); if (W.length > 62) W.shift(); }
  B.ms += d; B.n++; if (d > PFIT.lag.hitchMs) B.h++;
  let ms = 0, n = 0, h = 0;
  for (let i = W.length - 1; i >= 0; i--) { const b = W[i]; h += b.h; if (ms < PFIT.lag.spanMs) { ms += b.ms; n += b.n; } }
  const line = PFIT.lag.fps[SET.fps === 30 ? 30 : 60];
  return (ms >= PFIT.lag.spanMs && n * 1000 / ms < line) || h >= PFIT.lag.hitches;
}
// 16c: is frame() quick enough here for 60 frames a second? (null until enough frames were sampled)
function pfitFastDevice() {
  const W = PFIT.work; if (W.length < PFIT.fps60.samples) return null;
  const s = W.slice().sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)] < PFIT.fps60.medMs && s[Math.floor(s.length * 0.9)] < PFIT.fps60.p90Ms;
}
// 16c: may the FRAME RATE 60 card come? (touch, at 30, not yet this session, a day or a week after the last time)
function pfitFpsOk() {
  if (PFIT.fpsShown || PFIT.againShown || typeof TOUCH === 'undefined' || !TOUCH.on || typeof SET === 'undefined' || SET.fps !== 30) return false;
  const chose = !!SET.fpsAsked;
  const since = Date.now() - Math.max(+SET.fpsReAt || 0, chose ? +SET.fpsAskedAt || 0 : 0);
  return since >= (chose ? PFIT.lag.weekMs : PFIT.lag.dayMs);
}
// 16c: frame() timed while FRAME RATE is 30 on a touch screen (only the frames that drew, in world play)
{
  const base = frame;
  frame = now => {
    if (typeof SET === 'undefined' || SET.fps !== 30 || PFIT.fpsShown || typeof TOUCH === 'undefined' || !TOUCH.on) return base(now);
    const t = performance.now(); PFIT.drew = false;
    try { return base(now); } finally {
      const G = window.GAME;
      if (PFIT.drew && G && G.scene === 'world' && !G.menu && !document.hidden) { PFIT.work.push(performance.now() - t); if (PFIT.work.length > PFIT.fps60.samples) PFIT.work.shift(); }
    }
  };
}
// frame times: the gap between drawn frames while you play in the world (no menu, page in view), the first PFIT.sampleMs of it
{
  const base = endFrameInput;
  endFrameInput = (...a) => {
    try {
      const G = window.GAME, t = performance.now(), d = t - (PFIT.last || t); PFIT.last = t;
      PFIT.drew = true;
      // (16c: FRAME RATE changed in SETTINGS counts as the player's choice)
      if (typeof SET !== 'undefined') { if (PFIT.fps0 == null) PFIT.fps0 = SET.fps; else if (SET.fps !== PFIT.fps0) { PFIT.fps0 = SET.fps; if (!SET.fpsAsked) { SET.fpsAsked = 'settings'; SET.fpsAskedAt = Date.now(); if (typeof setSave === 'function') setSave(); } } }
      if (G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 1000) {
        PFIT.worldMs += d;
        if (PFIT.worldMs >= PFIT.fps60.playMs && pfitFpsOk() && pfitFastDevice()) pfitMaybeFps(G);
      }
      // (16b: counted on touch while SHARP, whatever was answered before; a pause, a menu or a hidden page is not counted)
      if (G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 1000 && !PFIT.againShown && typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && pfitAgainOk() && pfitLagging(d)) pfitMaybeAgain(G);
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
  // (16c: a phone fast enough for 60 is offered FRAME RATE 60 instead of FAST)
  if (SET.fps === 30 && pfitFastDevice() && pfitFpsOk()) return pfitOpenFps(G);
  G.openMenu({ type: 'pfast', t: 0, sel: 0 });
}
// 16b: kept lagging: the card again, at a calm moment (looked at every 3 s while the lag lasts)
function pfitMaybeAgain(G) {
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (!pfitCalm(G)) return;
  if (SET.fps === 30 && pfitFastDevice() && pfitFpsOk()) return pfitOpenFps(G);
  PFIT.againShown = true; SET.fastReAt = Date.now(); if (typeof setSave === 'function') setSave();
  G.openMenu({ type: 'pfast', t: 0, sel: 0, again: true });
}
// 16c: the FRAME RATE 60 card, at a calm moment (looked at every 3 s)
function pfitMaybeFps(G) {
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (pfitCalm(G)) pfitOpenFps(G);
}
function pfitOpenFps(G) {
  PFIT.fpsShown = true; SET.fpsReAt = Date.now(); if (typeof setSave === 'function') setSave();
  G.openMenu({ type: 'pfast', t: 0, sel: 0, mode: 'fps' });
}
// the card: the game's own popup look (inventory.js drawIronFrame, drawSlatePage, goldTitle, popupButton)
const pfitBox = () => { const w = 380, h = 136; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2) - 10, w, h }; };
function pfitBtns(m) {
  const B = pfitBox(), touch = typeof TOUCH !== 'undefined' && TOUCH.on, h = touch ? 26 : 20, w = 150, y = B.y + B.h - h - 14;
  const fps = m.mode === 'fps';
  const out = [{ x: VW / 2 - w - 6, y, w, h, label: fps ? 'SWITCH TO 60' : 'SWITCH TO FAST', primary: m.sel === 0, col: '#8fffd0' }, { x: VW / 2 + 6, y, w, h, label: fps ? 'KEEP 30' : 'KEEP SHARP', primary: m.sel === 1, col: '#c8d0de' }];
  PFIT.btns = out; return out;
}
function pfitAnswer(game, m, yes) {
  if (m.mode === 'fps') {
    SET.fpsAsked = yes ? 'yes' : 'no'; SET.fpsAskedAt = Date.now();
    if (yes) SET.fps = 60;
    PFIT.fps0 = SET.fps;
    if (typeof setSave === 'function') setSave();
    game.menu = null;
    return game.toast(yes ? 'FRAME RATE is 60 now · change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ FRAME RATE' : 'Kept 30 · you can change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ FRAME RATE', yes ? '#8fffd0' : '#c9c1a8');
  }
  SET.fastAsked = yes ? 'yes' : 'no'; SET.fastAskedAt = Date.now();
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
  const fps = m.mode === 'fps';
  const first = fps ? 'This phone has power to spare: FRAME RATE 60 makes walking and fighting smoother. It uses a little more battery.'
    : m.again ? 'The game has been running slowly here. FAST mode may be smoother; the picture is a little softer.' : 'This phone may run more smoothly in FAST mode. The picture is a little softer.';
  const second = fps ? 'It starts at once. Change it any time: ☰ ▸ SETTINGS ▸ FRAME RATE' : 'It starts the next time the game loads. Change it any time: ☰ ▸ SETTINGS ▸ PERFORMANCE';
  for (const [s, c] of [[first, '#f0e6d2'], [second, '#b8d8f8']]) for (const L of wrap(s, B.w - 48, 7.5).slice(0, 2)) lines.push([L, c]);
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
//# sourceMappingURL=zch_24.js.map
