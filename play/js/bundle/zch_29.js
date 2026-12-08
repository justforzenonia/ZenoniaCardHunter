'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_29.js'] = 1;
// ==== js/eventbanner.js ====
'use strict';
// EVENT BANNER ON THE TITLE (2026-11-30, the user: "the banner in the bottom left [of a gacha title screen], I want that also
// in the main menu top left: black hole event, x2 drop etc., a nice looking banner letting people know events that are going
// on in game"; three styles mocked in _mockups/event_banner_options.jpg, they picked B "Magic circuit": "B, BUILD IT").
// It replaces retention.js's small COMING UP panel (EVB.on tells that panel to stand aside).
//   LOOK     a navy glass panel slanted like the title's own buttons (titlecircle.js tcBox), a gold rim, three cyan circuit
//            traces with travelling sparks (tcTrace), a glowing diamond gem holding the event's EMBLEM (a gold and cyan medal
//            with one bold symbol, _mockups/event_portraits.jpg style 3), the event's name, two short lines, the time left in a
//            small slanted caption box and page dots.
//   PAGES    only what is really on, with the code's own numbers (evbEvents): this week's Black Hole Lord (Lv 5 and up, not yet
//            beaten this week), the Monster of the Day, the season week, Lantern Night (while it is on), Winter Hearth (on, or a
//            countdown from 1 Dec), a holiday letter (mail.js mailHoliday), the timed events of js/gameevents.js (window.GEV:
//            on now, or coming up) and, last, the attendance gift when it is not yet claimed today. The title never changes
//            the save: everything here only reads it.
//   MOTION   a new page every EVB.every ms with a soft cross-fade, a slow spark along the traces. Nothing flashes.
//   CONTROLS the banner is 13 in the title's list (up from NEW GAME, down back to it): left / right turn the page, OK opens
//            the info page. A tap or click opens it, a swipe across the banner turns the page.
//   INFO PAGE (2026-11-30, later: _mockups/event_info_pages.jpg layout A with the hero scenes of event_portraits.jpg style 2,
//            "BUILD IT"): the emblem, the name, NOW ON or COMING UP and the time, WHAT IT DOES and WHAT YOU GET side by side,
//            and under them a full-width picture strip: the player's own hero doing the event, drawn from the game's sprites
//            (evbScene). ◀ ▶, a swipe or left / right flip to the next event; tap elsewhere, OK, Back or Esc close it.
// Without a saved hero only the calendar pages (Winter Hearth, holidays, timed events) can show; with nothing on there is no
// banner.
const EVB = { x: 8, y: 8, w: 204, h: 58, slant: 10, squeeze: 0.82, dotsMax: 8, every: 5000, fade: 450, swipe: 18, slot: 13,
  page: 0, from: -1, turnAt: -1e9, at: 0, clock: 0, open: false, openAt: 0, press: null, tap: null, on: false, shown: false,
  list: [], listAt: -1e9, listFor: null, arrows: [],
  info: { w: 560, pic: 96, picMin: 58 },
  // (the pictures' art, asked for as soon as the banner shows so the first info page is complete)
  art: ['assets/hole_scar_z0_1.png', 'assets/casino_hall.jpg', 'assets/ki_orb.png', 'assets/farm_tiles.png', 'assets/ui/elements.png'], artAsked: false,
  // THE EVENT PAINTINGS (2026-11-30, later: painted by the user with Google Gemini, tools/art/eventart/PROMPTS.md; 338 x 123 each in
  // assets/eventart/, loaded from the pack like all art): the info page shows the painting for its event, the hero scene only
  // when there is none (holidays) or it fails to load. pics: the painted names; smooth: how they are scaled up (see DESIGN.md).
  pics: ['drops2', 'festival', 'bossrush', 'holes', 'exp2', 'golden', 'shiny', 'derby', 'harvest', 'elite', 'runner', 'fusion', 'chest', 'migrate',
    'lord', 'motd', 'frost', 'ember', 'storm', 'gale', 'lantern', 'winter', 'gift'], smooth: true };
// the painting for a page: its own name, the season week by the week's name ("Frost Week" -> frost), null when none is painted
function evbPicSrc(e) {
  let id = e.k;
  if (id === 'season' && e.W) id = String(e.W.name).split(' ')[0].toLowerCase();
  else if (EVB_PIC_ALIAS[id]) id = EVB_PIC_ALIAS[id];
  return EVB.pics.includes(id) ? `assets/eventart/${id}.png` : null;
}
// (this file's own names for the timed events, when GEV's ids are not used)
const EVB_PIC_ALIAS = { x2drops: 'drops2', summonfest: 'festival', holesurge: 'holes', doubleexp: 'exp2', goldenhour: 'golden', shinysurge: 'shiny', fishderby: 'derby', harvestmoon: 'harvest', elitehunt: 'elite', runnerrush: 'runner', fusionfair: 'fusion', luckychest: 'chest', migration: 'migrate' };
// a painting in the picture strip: the whole painting, as tall as the strip; when the strip is wider than the painting, the
// same painting fills the sides behind it, softly blurred and dimmed
function evbPaint(im, X, Y, W, H) {
  const a = im.naturalWidth / im.naturalHeight, w = Math.min(W, H * a), h = w / a, x = X + (W - w) / 2, y = Y + (H - h) / 2;
  ctx.save(); ctx.imageSmoothingEnabled = EVB.smooth; ctx.imageSmoothingQuality = 'high';
  if (w < W - 0.5) {
    const ch = W / a; ctx.save(); ctx.filter = `blur(${Math.max(1, Math.round(3 * RES))}px) brightness(0.45)`; ctx.drawImage(im, X - 6, Y + (H - ch) / 2, W + 12, ch); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 2, Y, 2, H); ctx.fillRect(x + w, Y, 2, H);
  }
  ctx.drawImage(im, x, y, w, h);
  ctx.restore();
}
// the game's own lettering (core.js text: pixText, so the language, Large text and the thin hard edge all apply), without
// text()'s touch wrappers: touch.js reads a short line with ': ' as a key hint and touchwords.js rewords key names in a band
// of the title, which turned "a" in "One Lord a week: ..." and "3" in "Day 3: ..." into key chips
function EVB_TEXT(s, x, y, col, size, align) { drawPix(pixText(String(s), fontPx(size), 700, shadeOf(col), 'rgba(16,10,6,0.95)'), x, y, align); }
// time left, as the banner says it
function evbLeft(ms) {
  const m = Math.max(1, Math.floor(ms / 6e4)), h = Math.floor(m / 60);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : h >= 1 ? `${h}h ${m % 60}m left` : `${m}m left`;
}
// time until something starts
function evbIn(ms) {
  const m = Math.max(1, Math.floor(ms / 6e4)), h = Math.floor(m / 60);
  return h >= 24 ? `starts in ${Math.floor(h / 24)}d ${h % 24}h` : h >= 1 ? `starts in ${h}h ${m % 60}m` : `starts in ${m}m`;
}
// local midnight at the start of the day `days` from today
function evbMidnight(t, days) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + days); return d.getTime(); }
// a holiday letter's gifts, one line each (each piece already in the player's language)
function evbGifts(G) {
  const out = [], T = s => (typeof tr === 'function' ? tr(s) : s);
  if (G.gold) out.push(`${G.gold} G`);
  if (G.coins) out.push(T(`${G.coins} summon coins`));
  for (const id in G.items || {}) if (ITEMS[id]) out.push(`${G.items[id]} ${T(ITEMS[id].name)}`);
  for (const c of G.cards || []) out.push(T(`a rank ${RANKS[c.tier]} card`));
  return out;
}
// the season week the game would use (season.js seasonWeek without seasonState, which would write to the save)
const evbWeekNo = pr => (pr && pr.season ? seasonWeekNo(pr.season) : 0);
// the timed events of js/gameevents.js, when that file is there: on now, or coming up
function evbGevEvents(t) {
  const G = window.GEV; if (!G || typeof G.list !== 'function') return [];
  let L = []; try { L = G.list(t) || []; } catch (e) { return []; }
  return L.filter(g => g && g.id && g.title).map(g => {
    const on = !!g.on;
    return { k: g.id, gev: true, title: String(g.title).toUpperCase(), l1: g.line || '', l2: g.kind === 'weekend' ? 'Weekend event' : 'Daily event',
      state: on ? 'NOW ON' : 'COMING UP', left: on ? evbLeft((g.end || t) - t) : evbIn((g.start || t) - t), does: g.does || [], get: g.get || [], col: g.col, on };
  }).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0));
}
// WHAT IS ON: [{ k, title, l1, l2, left, state, does: [...], get: [...] }]
function evbEvents(pr, t = Date.now()) {
  const E = [], d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate(), today = evbMidnight(t, 0);
  try {
    if (pr) {
      const W = SEASON_WEEKS[evbWeekNo(pr)], meal = ITEMS[W.meal] ? ITEMS[W.meal].name : W.meal;
      // the weekly Black Hole Lord (daily.js weeklyTick): Lv 5 and up, until beaten this week; weeks start on Monday
      const done = pr.weekly && pr.weekly.week === weekNo(t) && pr.weekly.done;
      if ((pr.lv || 1) >= WEEKLY_LORD_LV && !done) {
        const mon = evbMidnight(t, ((8 - d.getDay()) % 7) || 7);
        E.push({ k: 'lord', title: 'BLACK HOLE LORD', l1: `This week: the ${W.lord}`, l2: 'Beat it: a card, gear, 15 coins', left: evbLeft(mon - t),
          does: [`About 20 s into a trip to the Wilds, the ${W.lord} waits a little way off. It won't come to you: walk up to it when you're ready.`, 'One Lord a week: the next comes on Monday.'],
          get: ["A card a rank above the zone's best", 'Gear of that rank', '3000 G or more (more in later zones)', '15 summon coins', 'EXP worth one and a half levels', `With ${meal} eaten, your hits on it count double and its hits on you are halved.`] });
      }
      // the Monster of the Day (book.js mbookFeatured): its card drops twice as often until midnight
      const f = typeof mbookFeatured === 'function' && mbookFeatured(pr), S = f && SPECIES[f];
      if (S) {
        const z = typeof MBOOK_ZONE === 'object' && ZONES[MBOOK_ZONE[f]];
        E.push({ k: 'motd', sp: f, title: 'MONSTER OF THE DAY', l1: `${S.name}: card drops x2`, l2: 'Hunt it in the Wilds today', left: evbLeft(evbMidnight(t, 1) - t),
          does: [z ? `${S.name}, from ${z.name}: its card drops twice as often today.` : `${S.name}: its card drops twice as often today.`, 'Its Monster Book page wears an orange diamond. A new monster is picked at midnight.'],
          get: [`Each ${S.name} you beat rolls for its card a second time, at the usual chance.`] });
      }
      // the season week (season.js): only while the season runs
      const Sn = pr.season;
      if (Sn && typeof seasonDaysLeft === 'function' && seasonDaysLeft(Sn) > 0) {
        const wk = evbWeekNo(pr), el = ELEMENTS[W.el] ? ELEMENTS[W.el].name : W.el, seed = ITEMS[W.seed].name, end = evbMidnight(t, Sn.start + (wk + 1) * 7 - dayNo(t));
        E.push({ k: 'season', W, title: W.name.toUpperCase(), l1: `${el} hits 50% harder`, l2: `Grocer: ${seed}`, left: evbLeft(end - t),
          does: [`Week ${wk + 1} of 4 of the season.`, `The Grocer has ${seed}: they grow in one real day.`],
          get: [`${el} skills hit 50% harder all week.`, `Cook ${meal} from 2 ${ITEMS[W.crop].name} and 2 ${ITEMS[W.mate] ? ITEMS[W.mate].name : W.mate}. Eaten before the ${W.lord}, your hits on it count double and its hits on you are halved.`] });
      }
      // Lantern Night (lanternnight.js): Saturdays 6 pm to 4 am, once the story is won
      if (typeof lnxWon === 'function' && lnxWon(pr) && lnxTime(t)) {
        const end = d.getDay() === 6 ? evbMidnight(t, 1) + LNX.until * 36e5 : today + LNX.until * 36e5;
        E.push({ k: 'lantern', title: 'LANTERN NIGHT', l1: 'Lanterns over Hearthvale', l2: 'A festival stall by the fountain', left: evbLeft(end - t),
          does: ['Every Saturday from 6 pm to 4 am, once the story is won.', 'Paper lanterns rise from the plaza and a few townsfolk gather round the fountain.', 'Nothing to fight: just come and look.'],
          get: [`A festival stall by the fountain sells ${meal} and sweets.`] });
      }
    }
    // Winter Hearth (winterhearth.js, the Winter Hearth letter's own window), and its countdown from 1 December
    const WH = typeof MAIL_HOLIDAYS === 'object' && MAIL_HOLIDAYS.find(h => h.id === 'christmas');
    if (WH) {
      const from = WH.from[0] * 100 + WH.from[1], to = WH.to[0] * 100 + WH.to[1];
      const does = ['From 18 to 31 December Hearthvale dresses for winter: light snow, pine garlands and paper lanterns.', 'The Winter Market stall on the plaza sells warm treats and three winter decorations found nowhere else.'];
      const get = ['A Winter Hearth letter comes in the mail, with:'].concat(evbGifts(WH.gifts));
      if (md >= from && md <= to) {
        const end = new Date(d.getFullYear(), WH.to[0] - 1, WH.to[1] + 1).getTime();
        E.push({ k: 'winter', title: 'WINTER HEARTH', l1: 'Snow and garlands in town', l2: 'The Winter Market is open', left: evbLeft(end - t), does, get });
      } else if (md >= WH.from[0] * 100 + 1 && md < from) {
        const n = from - md;
        E.push({ k: 'winter', soon: true, title: 'WINTER HEARTH', l1: 'Snow, garlands, a market', l2: `Starts on ${WH.from[1]} Dec`, left: n === 1 ? 'starts tomorrow' : `starts in ${n} days`, does, get });
      }
    }
    // a holiday letter (mail.js), other than Winter Hearth's
    const H = typeof mailHoliday === 'function' && mailHoliday(t);
    if (H && H.id !== 'christmas') {
      const end = new Date(d.getFullYear(), H.to[0] - 1, H.to[1] + 1).getTime(), name = { halloween: 'HOLLOW NIGHT', newyear: 'NEW YEAR' }[H.id] || H.title.toUpperCase();
      E.push({ k: 'holiday', title: name, l1: H.title, l2: 'Gifts from everyone in town', left: evbLeft(end - t), does: [H.text], get: ['A letter comes in the mail, with:'].concat(evbGifts(H.gifts)) });
    }
    // the timed events (js/gameevents.js)
    for (const g of evbGevEvents(t)) E.push(g);
    // the attendance gift, last, while today's is not yet claimed (daily.js loginGift; the board opens out in the world)
    if (pr && typeof loginGift === 'function' && typeof LOGIN_DAYS === 'number') {
      const L = pr.login || { last: null, streak: 0 };
      if (L.last !== dayNo(t)) {
        const day = (L.streak || 0) % LOGIN_DAYS + 1, G = loginGift(pr, day);
        E.push({ k: 'gift', card: !!G.card, title: 'ATTENDANCE GIFT', l1: `Day ${day}: ${G.coins} coins, ${G.gold} G`, l2: 'The board opens in the world', left: 'ready today',
          does: [`Day ${day} of ${LOGIN_DAYS} on the attendance board.`, 'The board opens as soon as you step out into the world today.', 'Each week of the board pays more than the last, and day 28 is a card a rank up.'],
          get: [`${G.coins} summon coins`, `${G.gold} G`].concat(G.card ? [`a rank ${RANKS[G.tier]} card`] : []) });
      }
    }
  } catch (e) {}
  for (const e of E) if (!e.state) e.state = e.soon ? 'COMING UP' : 'NOW ON';
  return E;
}
// the list, worked out at most once a second
function evbList(game) {
  const pr = game.saved || null;
  if (EVB.listFor !== pr || EVB.clock - EVB.listAt > 1000 || EVB.clock < EVB.listAt) {
    EVB.list = evbEvents(pr); EVB.listAt = EVB.clock; EVB.listFor = pr;
    if (EVB.page >= EVB.list.length) { EVB.page = 0; EVB.from = -1; }
  }
  return EVB.list;
}
// is the banner on the title now (no diary, previous heroes or slots window over it)?
const evbLive = (game, m) => !!(game && m && game.scene === 'title' && game.menu === m && m.type === 'title' && !m.diary && !m.prev && !m.slots && evbList(game).length);
function evbTurn(d) {
  const n = EVB.list.length; if (n < 2) return;
  EVB.from = EVB.page; EVB.page = (EVB.page + d + n) % n; EVB.turnAt = EVB.clock; EVB.at = EVB.clock;
}
// ---------------------------------------------------------------- the game's own art, for the emblems and the scenes
// the hero of the save (or a fresh Berserker when there is none), its feet at (x, y)
function evbHero(x, y, sc, anim, dir, now) {
  const pr = window.GAME && GAME.saved;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  try { drawPlayerPreview(pr ? pr.cls : 0, (pr && pr.look) || {}, 3, anim, dir, x, y, sc, now, true); } catch (e) {}
  ctx.restore();
}
// a monster sprite fitted in a box (filter: VARIANT_FILTER.shiny and the like)
function evbMon(sp, x, y, w, h, sc, now, filter) {
  ctx.save(); ctx.imageSmoothingEnabled = false; if (filter) ctx.filter = filter;
  try { monsterPreview(sp, x, y, w, h, 0, now, 'idle', sc); } catch (e) {}
  ctx.restore();
}
function evbSky(X, Y, W, H, cols, radial) {
  const g = radial ? ctx.createRadialGradient(X + W / 2, Y + H / 2, 2, X + W / 2, Y + H / 2, Math.max(W, H) * 0.6) : ctx.createLinearGradient(0, Y, 0, Y + H);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(X, Y, W, H);
}
// ground from gy down, with small tufts
function evbGround(X, Y, W, H, gy, top, bot, tuft) {
  const g = ctx.createLinearGradient(0, gy, 0, Y + H); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(X, gy, W, Y + H - gy);
  if (!tuft) return;
  const R = seededRng(11); ctx.fillStyle = tuft;
  for (let i = 0; i < 26; i++) { const x = X + R() * W, y = gy + 3 + R() * Math.max(1, Y + H - gy - 5); ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 2, y + 1, 1, 2); }
}
// slow motes rising
function evbMotes(X, Y, W, H, now, col, n = 12, seed = 3) {
  const R = seededRng(seed); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const k = ((now / 6000) + R()) % 1, x = X + R() * W, y = Y + H - k * H; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; ctx.fillRect(x, y, 1.5, 1.5); }
  ctx.globalAlpha = 1;
}
function evbGlow(cx, cy, r, col) { const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
const evbItem = (id, x, y, s) => { if (ITEMS[id]) iconCentered('items', itemIcon(id), x, y, s); };
function evbCards(cx, cy, cw, n, spread, now, glow) {
  const ch = cw * 1.4;
  for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; ctx.save(); ctx.translate(cx + o * cw * spread, cy + Math.abs(o) * cw * 0.12); ctx.rotate(o * 0.22); drawCardBack(-cw / 2, -ch / 2, cw, ch, now, glow ? { glow, blur: 4 * RES } : {}); ctx.restore(); }
}
function evbCrown(x, y, w, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - w * 0.4); ctx.lineTo(x - w / 4, y - w * 0.18); ctx.lineTo(x, y - w * 0.5); ctx.lineTo(x + w / 4, y - w * 0.18); ctx.lineTo(x + w / 2, y - w * 0.4); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = Math.max(0.6, w / 30); ctx.stroke();
}
function evbStar(cx, cy, r, col) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
// the fastest / strongest monster of the save's story zone (the runner, the elite)
function evbZoneMon(by) {
  const pr = window.GAME && GAME.saved, z = pr && typeof storyZone === 'function' ? storyZone(pr) : 0, Z = ZONES[z] || ZONES[0];
  const pool = Z.mobs.filter(id => D.monsters[id] && SPECIES[id]); return pool.slice().sort((a, b) => SPECIES[b][by] - SPECIES[a][by])[0] || '003';
}
const evbFish = () => { const L = typeof FISH === 'object' ? Object.values(FISH).flat().filter(f => f && f.rar >= 2 && !(typeof FISH_JUNK === 'object' && FISH_JUNK[f.id])) : []; return L.length ? L : null; };
// EVB_ART[kind]: sym(cx, cy, r, now, e) the emblem's symbol; scene(X, Y, W, H, now, e) the info page's picture strip, with the
// hero doing the event. Kinds: the game's own events (lord, motd, season, lantern, winter, holiday, gift) and the timed events
// of js/gameevents.js by id.
const EVB_ART = {
  lord: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(200,144,255,0.5)'); drawGalaxy(cx, cy + r * 0.12, r * 0.7, now, 1, false, 1.2); evbCrown(cx, cy - r * 0.42, r * 0.8, '#ffd25a'); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.7; evbSky(X, Y, W, H, ['#1a0a2a', '#2a1240', '#120818']); evbGround(X, Y, W, H, gy, '#2a1a30', '#120a14', 'rgba(120,90,160,0.5)');
      const sc = img('assets/hole_scar_z0_1.png'); if (sc && sc.naturalWidth) { ctx.globalAlpha = 0.8; ctx.drawImage(sc, X + W * 0.5, gy - 6, W * 0.36, 22); ctx.globalAlpha = 1; }
      drawGalaxy(X + W * 0.68, Y + H * 0.42, H * 0.42, now, 1, false, 1.3); drawPhotonRing(X + W * 0.68, Y + H * 0.42, H * 0.42, 6, now, H * 0.05);
      evbMon('r032', X + W * 0.45, Y - 2, W * 0.46, H * 0.86, 5, now); evbMotes(X + W * 0.4, Y, W * 0.6, H, now, '#c890ff', 16);
      evbHero(X + W * 0.2, gy + 6, 2.2, 'idle', 3, now);
    } },
  motd: {
    sym(cx, cy, r, now, e) { evbGlow(cx, cy, r, 'rgba(255,160,64,0.5)'); ctx.fillStyle = '#ffa040'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.9); ctx.lineTo(cx + r * 0.9, cy); ctx.lineTo(cx, cy + r * 0.9); ctx.lineTo(cx - r * 0.9, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.72); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy + r * 0.72); ctx.lineTo(cx - r * 0.72, cy); ctx.closePath(); ctx.fill(); evbMon((e && e.sp) || '003', cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2, 4, now); },
    scene(X, Y, W, H, now, e) {
      const gy = Y + H * 0.62, sp = (e && e.sp) || '003'; evbSky(X, Y, W, H, ['#5a8ac0', '#a8d0e8']); evbGround(X, Y, W, H, gy, '#5a9a3a', '#2a5a20', 'rgba(30,70,20,0.8)');
      evbHero(X + W * 0.2, gy + 18, 2.2, 'idle', 3, now);
      for (const [fx, i] of [[0.55, 0], [0.72, 1], [0.88, 2]]) evbMon(sp, X + W * fx - 22, gy - 26 + i * 2, 44, 44, 3, now + i * 333);
      const dx = X + W * 0.72, dy = gy - 34; ctx.fillStyle = '#ffa040'; ctx.beginPath(); ctx.moveTo(dx, dy - 5); ctx.lineTo(dx + 5, dy); ctx.lineTo(dx, dy + 5); ctx.lineTo(dx - 5, dy); ctx.fill();
      evbCards(X + W * 0.4, Y + 20, 15, 2, 0.6, now, '#ffd25a'); EVB_TEXT('x2', X + W * 0.4, Y + 38, '#fff0a0', 9);
    } },
  season: {
    sym(cx, cy, r, now, e) { evbGlow(cx, cy, r, 'rgba(255,170,90,0.45)'); try { drawElementIcon(e ? e.W.el : 'fire', cx, cy, r * 1.5, now, true); } catch (er) {} },
    scene(X, Y, W, H, now, e) {
      const gy = Y + H * 0.68, el = e ? e.W.el : 'fire'; evbSky(X, Y, W, H, ['#2a1a3a', '#4a2a2a', '#1a1010']); evbGround(X, Y, W, H, gy, '#4a3424', '#1c120c', 'rgba(110,80,50,0.6)');
      evbGlow(X + W * 0.5, Y + H * 0.42, H * 0.6, 'rgba(255,190,110,0.35)'); try { drawElementIcon(el, X + W * 0.62, Y + H * 0.4, H * 0.62, now, true); } catch (er) {}
      evbHero(X + W * 0.3, gy + 10, 2.2, 'idle', 3, now);
      if (e) { evbItem(e.W.seed, X + W * 0.82, gy + 8, 18); evbItem(e.W.crop, X + W * 0.88, gy + 14, 16); }
      evbMotes(X, Y, W, H, now, '#ffcf7a', 12, 6);
    } },
  lantern: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,200,120,0.6)'); const w = r * 0.8, h = r * 1.0; ctx.fillStyle = '#ffcf7a'; rrect(ctx, cx - w / 2, cy - h / 2, w, h, r * 0.25); ctx.fill(); ctx.fillStyle = '#c8402e'; ctx.fillRect(cx - w * 0.55, cy - h / 2 - r * 0.06, w * 1.1, r * 0.12); ctx.fillRect(cx - w * 0.55, cy + h / 2 - r * 0.06, w * 1.1, r * 0.12); ctx.fillStyle = 'rgba(255,250,220,0.95)'; ctx.fillRect(cx - w * 0.2, cy - h * 0.1, w * 0.4, h * 0.3); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72; evbSky(X, Y, W, H, ['#0a1236', '#1d2a5c', '#3a2a4a']); evbGround(X, Y, W, H, gy, '#3a3040', '#181220');
      const cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
      for (let i = 0; i < 9; i++) { const k = ((now / 9000) + i * 0.113) % 1, x = X + 20 + ((i * 47) % (W - 40)), y = gy - k * (gy - Y + 10), s = 2.6, a = Math.sin(k * Math.PI);
        ctx.globalAlpha = a * 0.3; ctx.fillStyle = '#ffc878'; ctx.beginPath(); ctx.arc(x, y + 3, 7, 0, 7); ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = cols[i % 3]; rrect(ctx, x - s, y, s * 2, s * 2.4, 1.5); ctx.fill(); }
      ctx.globalAlpha = 1; evbHero(X + W * 0.25, gy + 10, 2.2, 'idle', 2, now);
    } },
  winter: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(190,230,255,0.5)'); ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.8); ctx.moveTo(0, -r * 0.5); ctx.lineTo(-r * 0.2, -r * 0.68); ctx.moveTo(0, -r * 0.5); ctx.lineTo(r * 0.2, -r * 0.68); ctx.stroke(); ctx.restore(); } },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.7; evbSky(X, Y, W, H, ['#1a2a5a', '#3a4a7a']); evbGround(X, Y, W, H, gy, '#e8f0ff', '#a8b8d8');
      ctx.fillStyle = '#163018'; ctx.beginPath(); ctx.moveTo(X, Y + 12); ctx.quadraticCurveTo(X + W / 2, Y + 30, X + W, Y + 12); ctx.lineTo(X + W, Y + 16); ctx.quadraticCurveTo(X + W / 2, Y + 34, X, Y + 16); ctx.fill();
      for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14, x = X + u * W, y = Y + 14 + Math.sin(u * Math.PI) * 18; ctx.fillStyle = i % 2 ? '#e04848' : '#ffd25a'; ctx.beginPath(); ctx.arc(x, y + 3, 1.6, 0, 7); ctx.fill(); }
      const R = seededRng(9); for (let i = 0; i < 40; i++) { const x0 = X + R() * W, sp = 0.6 + R() * 0.6, y = Y + (((now / 12000) * sp + R()) % 1) * H; ctx.fillStyle = 'rgba(240,248,255,0.9)'; ctx.fillRect(x0 + Math.sin(now / 2000 + i) * 2, y, 1.6, 1.6); }
      evbHero(X + W * 0.4, gy + 8, 2.2, 'win', 0, now);
    } },
  holiday: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(255,220,180,0.45)'); const w = r * 1.3, h = r * 0.9, x = cx - w / 2, y = cy - h / 2; ctx.fillStyle = '#f4ecd8'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#b8a888'; ctx.lineWidth = Math.max(0.8, r * 0.06); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy + h * 0.1); ctx.lineTo(x + w, y); ctx.stroke(); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(cx, cy + h * 0.1, r * 0.16, 0, 7); ctx.fill(); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.68; evbSky(X, Y, W, H, ['#3a2a5a', '#6a4a6a']); evbGround(X, Y, W, H, gy, '#4a6a3a', '#24361c', 'rgba(30,50,20,0.8)');
      evbHero(X + W * 0.35, gy + 10, 2.2, 'win', 0, now);
      const ex = X + W * 0.62, ey = Y + H * 0.36 + Math.sin(now / 1400) * 2; evbGlow(ex, ey, 30, 'rgba(255,230,170,0.5)'); EVB_ART.holiday.sym(ex, ey, 16);
      iconCentered('coins', 9, X + W * 0.78, gy + 6, 20); evbMotes(X, Y, W, H, now, '#ffe9a8', 10, 8);
    } },
  gift: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(255,220,120,0.55)'); iconCentered('coins', 9, cx, cy + r * 0.05, r * 1.4); },
    scene(X, Y, W, H, now, e) {
      const gy = Y + H * 0.68; evbSky(X, Y, W, H, ['#5a8ac0', '#c8e0f0']); evbGround(X, Y, W, H, gy, '#6a9a4a', '#2a4a20', 'rgba(30,70,20,0.8)');
      evbHero(X + W * 0.38, gy + 10, 2.2, 'win', 0, now);
      for (let i = 0; i < 6; i++) { const k = ((now / 5000) + i / 6) % 1, x = X + W * 0.55 + i * 14, y = Y + 10 + k * (gy - Y - 10); iconCentered('coins', COIN_ICON, x, y, 10); }
      iconCentered('coins', 9, X + W * 0.62, gy + 6, 22); if (e && e.card) drawCardBack(X + W * 0.75, Y + 14, 18, 26, now, { glow: '#ffd25a', blur: 4 * RES });
    } },
  // ---- the timed events (js/gameevents.js ids)
  x2drops: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,210,90,0.5)'); evbCards(cx, cy - r * 0.08, r * 0.6, 2, 0.75, now); EVB_TEXT('x2', cx, cy + r * 0.62, '#fff0a0', Math.max(8, r * 0.5)); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.7; evbSky(X, Y, W, H, ['#3a2a10', '#6a4a18', '#2a1a08']); evbGround(X, Y, W, H, gy, '#4a3a20', '#241a0c', 'rgba(90,70,30,0.7)');
      evbGlow(X + W / 2, gy, H, 'rgba(255,220,120,0.45)'); evbHero(X + W / 2, gy + 10, 2.2, 'win', 0, now);
      const gear = EVB.gear || (EVB.gear = [makeGear('weapon', 5, 0), makeGear('head', 4, 0)]);
      for (let i = 0; i < 7; i++) { const k = ((now / 7000) + i / 7) % 1, x = X + 20 + ((i * 59) % (W - 40)), y = Y - 16 + k * (H * 0.78); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(i + now / 1500) * 0.4); if (i % 3 === 2) { try { drawGearSlot(gear[i % 2], -10, -10, 20, now); } catch (e) {} } else drawCardBack(-7, -10, 14, 20, now); ctx.restore(); }
      EVB_TEXT('x2', X + W * 0.86, Y + 18, '#fff0a0', 13);
    } },
  summonfest: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(160,230,255,0.7)'); const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, 1, cx, cy, r * 0.75); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#9fe0ff'); g.addColorStop(1, '#1a3a8a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 0.7, 0, 7); ctx.fill(); ctx.save(); ctx.globalAlpha = 0.85; drawCardBack(cx - r * 0.22, cy - r * 0.31, r * 0.44, r * 0.62, now); ctx.restore(); },
    scene(X, Y, W, H, now) {
      const hall = img('assets/casino_hall.jpg');
      if (hall && hall.naturalWidth) { ctx.drawImage(hall, 0, hall.naturalHeight * 0.25, hall.naturalWidth, hall.naturalHeight * 0.5, X, Y, W, H); ctx.fillStyle = 'rgba(10,6,30,0.45)'; ctx.fillRect(X, Y, W, H); } else evbSky(X, Y, W, H, ['#1a1040', '#06040e']);
      const ox = X + W * 0.66, oy = Y + H * 0.42, orb = img('assets/ki_orb.png'); evbGlow(ox, oy, 46, 'rgba(160,230,255,0.7)');
      if (orb && orb.naturalWidth) { const f = 5 + Math.floor(now / 400) % 3; ctx.drawImage(orb, f * 64, 0, 64, 64, ox - 28, oy - 28, 56, 56); }
      for (let i = 0; i < 6; i++) { const t = ((now / 3000) + i / 6) % 1, a = -2.6 + i * 0.4, x = ox + Math.cos(a) * t * 70, y = oy + Math.sin(a) * t * 36 + t * t * 26; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - t) * 2); ctx.translate(x, y); ctx.rotate(t * 3 + i); drawCardBack(-6, -9, 12, 18, now); ctx.restore(); }
      evbHero(X + W * 0.24, Y + H - 6, 2.2, 'idle', 3, now);
    } },
  bossrush: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,200,110,0.5)'); evbMon('016', cx - r * 0.75, cy - r * 0.8, r * 1.5, r * 1.6, 4, now); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.74; evbSky(X, Y, W, H, ['#3a1a14', '#6a3a1a', '#24120a']); evbGround(X, Y, W, H, gy, '#4a3020', '#1c120a', 'rgba(110,70,40,0.6)');
      evbMon('016', X + W * 0.5, Y + 2, W * 0.2, H * 0.74, 3, now); evbMon('241', X + W * 0.72, Y + 6, W * 0.24, H * 0.66, 3, now + 400);
      for (let i = 0; i < 6; i++) { const k = ((now / 5200) + i / 6) % 1; iconCentered('coins', COIN_ICON, X + W * 0.42 + i * 26, gy - 4 - Math.sin(k * Math.PI) * 10, 9); }
      evbHero(X + W * 0.2, gy + 8, 2.2, 'idle', 3, now);
    } },
  holesurge: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(200,144,255,0.5)'); drawGalaxy(cx, cy, r * 0.72, now, 1, false, 1); EVB_TEXT('x2', cx + r * 0.5, cy + r * 0.55, '#ffe9a8', Math.max(8, r * 0.42)); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72; evbSky(X, Y, W, H, ['#0a0a24', '#1a0a30', '#0a0614']); evbGround(X, Y, W, H, gy, '#1e1430', '#0a0610', 'rgba(110,80,160,0.5)');
      drawGalaxy(X + W * 0.2, Y + H * 0.38, H * 0.3, now, 1, false, 1); drawGalaxy(X + W * 0.8, Y + H * 0.34, H * 0.34, now + 700, 1, false, 1.2); drawPhotonRing(X + W * 0.8, Y + H * 0.34, H * 0.34, 7, now, H * 0.04);
      evbMon('r033', X + W * 0.62, Y + 4, W * 0.36, H * 0.58, 3, now); evbHero(X + W * 0.44, gy + 8, 2.2, 'idle', 3, now); evbMotes(X, Y, W, H, now, '#c890ff', 18, 9);
    } },
  doubleexp: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(160,230,255,0.6)'); ctx.fillStyle = '#9fe0ff'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.85); ctx.lineTo(cx + r * 0.45, cy - r * 0.3); ctx.lineTo(cx + r * 0.18, cy - r * 0.3); ctx.lineTo(cx + r * 0.18, cy + r * 0.1); ctx.lineTo(cx - r * 0.18, cy + r * 0.1); ctx.lineTo(cx - r * 0.18, cy - r * 0.3); ctx.lineTo(cx - r * 0.45, cy - r * 0.3); ctx.closePath(); ctx.fill(); EVB_TEXT('EXP x2', cx, cy + r * 0.5, '#ffffff', Math.max(7, r * 0.36)); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72; evbSky(X, Y, W, H, ['#14244a', '#2a4a7a']); evbGround(X, Y, W, H, gy, '#3a5a3a', '#1a2a1a', 'rgba(30,60,30,0.7)');
      const cx = X + W * 0.45; evbGlow(cx, gy - 18, 50, 'rgba(160,230,255,0.45)');
      ctx.save(); ctx.globalAlpha = 0.6; tcRing(cx, gy - 2, 26, now, 'rgba(160,225,255,0.7)', 9000, 32); ctx.restore();
      evbHero(cx, gy + 8, 2.2, 'win', 0, now); evbMotes(X + W * 0.25, Y, W * 0.4, H, now, '#bfe8ff', 18, 5);
      EVB_TEXT('EXP x2', X + W * 0.78, Y + H * 0.4, '#9fe0ff', 12);
    } },
  goldenhour: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,220,120,0.7)'); ctx.fillStyle = '#ffcf5a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + now / 20000; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-r * 0.09, -r * 0.62); ctx.lineTo(0, -r * 0.95); ctx.lineTo(r * 0.09, -r * 0.62); ctx.fill(); ctx.restore(); } iconCentered('coins', COIN_ICON, cx, cy, r * 1.15); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72; evbSky(X, Y, W, H, ['#3a2a5a', '#c8783a', '#ffcf7a']); evbGlow(X + W * 0.75, gy, 60, 'rgba(255,240,190,0.9)');
      evbGround(X, Y, W, H, gy, '#6a4a20', '#2a1a0c', 'rgba(120,80,30,0.7)'); evbHero(X + W * 0.4, gy + 8, 2.2, 'win', 0, now);
      for (let i = 0; i < 14; i++) { const k = ((now / 4200) + i * 0.137) % 1, x = X + 14 + ((i * 37) % (W - 28)), y = Y - 10 + k * (gy - Y + 10); iconCentered('coins', COIN_ICON, x, y, 11); }
      iconCentered('coins', 9, X + W * 0.56, gy + 4, 20); iconCentered('coins', 9, X + W * 0.25, gy + 6, 16);
    } },
  shinysurge: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,230,120,0.6)'); evbStar(cx, cy - r * 0.05, r * 0.85, '#ffe680'); evbStar(cx, cy - r * 0.05, r * 0.45, '#ffffff'); EVB_TEXT('x3', cx + r * 0.5, cy + r * 0.55, '#fff0a0', Math.max(8, r * 0.42)); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.66, sp = evbZoneMon('hp'); evbSky(X, Y, W, H, ['#5a8ac0', '#a8d0e8']); evbGround(X, Y, W, H, gy, '#5a9a3a', '#2a5a20', 'rgba(30,70,20,0.8)');
      evbHero(X + W * 0.2, gy + 16, 2.2, 'idle', 3, now);
      for (const [fx, i] of [[0.52, 0], [0.7, 1], [0.88, 2]]) evbMon(sp, X + W * fx - 22, gy - 28, 44, 44, 3, now + i * 300, typeof VARIANT_FILTER === 'object' ? VARIANT_FILTER.shiny : null);
      for (let i = 0; i < 8; i++) { const a = Math.abs(Math.sin(now / 1600 + i * 1.3)); ctx.globalAlpha = 0.4 + 0.6 * a; evbStar(X + W * (0.48 + (i % 4) * 0.13), Y + 12 + Math.floor(i / 4) * 16, 3 + a * 2, '#fff4c0'); }
      ctx.globalAlpha = 1;
    } },
  fishderby: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(127,214,255,0.5)'); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + r * 0.35, cy - r * 0.85); ctx.lineTo(cx + r * 0.35, cy + r * 0.25); ctx.arc(cx + r * 0.05, cy + r * 0.25, r * 0.3, 0, Math.PI, false); ctx.lineTo(cx - r * 0.25, cy + r * 0.05); ctx.stroke(); const F = evbFish(); if (F) drawFishIcon(F[0], cx - r * 0.2, cy - r * 0.15, r * 0.95); },
    scene(X, Y, W, H, now) {
      const wy = Y + H * 0.5; evbSky(X, Y, W, H, ['#7ab0e0', '#c8e4f4']); evbSky(X, wy, W, Y + H - wy, ['#2a6aa0', '#0c2a50']);
      ctx.strokeStyle = 'rgba(220,240,255,0.4)'; ctx.lineWidth = 0.8; for (let r = 0; r < 4; r++) { ctx.beginPath(); for (let x = X + W * 0.3; x <= X + W; x += 3) ctx.lineTo(x, wy + 6 + r * 9 + Math.sin(x / 8 + now / 900 + r) * 1.2); ctx.stroke(); }
      const top = wy - 6;
      ctx.fillStyle = '#7a5030'; ctx.fillRect(X, top, W * 0.3, 7); ctx.fillStyle = '#5a3a20'; for (let x = X; x < X + W * 0.3; x += 10) ctx.fillRect(x, top, 1, 7); ctx.fillStyle = '#4a2e18'; ctx.fillRect(X + W * 0.05, top + 7, 4, H); ctx.fillRect(X + W * 0.25, top + 7, 4, H);
      // (the hero stands on the planks: drawn after them, feet on their top edge)
      evbHero(X + W * 0.15, top + 2, 2.2, 'idle', 3, now);
      ctx.strokeStyle = 'rgba(250,250,250,0.85)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(X + W * 0.22, top - 30); ctx.quadraticCurveTo(X + W * 0.38, top - 34, X + W * 0.48, wy + 6); ctx.stroke();
      ctx.fillStyle = '#e04848'; ctx.beginPath(); ctx.arc(X + W * 0.48, wy + 6 + Math.sin(now / 500), 2.5, 0, 7); ctx.fill();
      const F = evbFish(); if (F) F.slice(0, 3).forEach((f, i) => { const ph = ((now / 2600) + i * 0.33) % 1; drawFishIcon(f, X + W * (0.62 + i * 0.13), wy + 4 - Math.sin(ph * Math.PI) * 26, 24); });
    } },
  harvestmoon: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(255,240,190,0.5)'); ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.arc(cx, cy - r * 0.15, r * 0.6, 0, 7); ctx.fill(); ctx.fillStyle = '#121a44'; ctx.beginPath(); ctx.arc(cx + r * 0.25, cy - r * 0.3, r * 0.52, 0, 7); ctx.fill(); evbItem('wheat', cx - r * 0.2, cy + r * 0.3, r * 0.8); evbItem('pumpkin', cx + r * 0.32, cy + r * 0.38, r * 0.62); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.66; evbSky(X, Y, W, H, ['#0c1636', '#24345a']); const mx = X + W * 0.8, my = Y + 24; evbGlow(mx, my, 50, 'rgba(255,240,190,0.7)'); ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, 7); ctx.fill();
      const ft = img('assets/farm_tiles.png'); if (ft && ft.naturalWidth) { ctx.imageSmoothingEnabled = false; for (let r = 0; r < 3; r++) for (let x = X; x < X + W; x += 16) ctx.drawImage(ft, 16, 16, 16, 16, x, gy - 6 + r * 14, 16, 14); }
      ctx.fillStyle = 'rgba(10,16,40,0.35)'; ctx.fillRect(X, gy - 6, W, H);
      ['pumpkin', 'carrot', 'wheat', 'tomato', 'berry', 'lettuce'].forEach((id, i) => { for (let r = 0; r < 2; r++) evbItem(id, X + W * 0.42 + (i % 3) * 34 + r * 17, gy + r * 14 + Math.floor(i / 3) * 6, 15); });
      evbHero(X + W * 0.2, gy + 16, 2.2, 'idle', 3, now); evbMotes(X, Y, W, gy - Y, now, '#ffe9a8', 10, 4);
    } },
  elitehunt: {
    sym(cx, cy, r) { evbGlow(cx, cy, r, 'rgba(255,90,90,0.45)'); ctx.fillStyle = '#7fd6ff'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.85); ctx.quadraticCurveTo(cx + r * 0.6, cy - r * 0.1, cx + r * 0.35, cy + r * 0.45); ctx.quadraticCurveTo(cx, cy + r * 0.75, cx - r * 0.35, cy + r * 0.45); ctx.quadraticCurveTo(cx - r * 0.6, cy - r * 0.1, cx, cy - r * 0.85); ctx.fill(); ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.arc(cx, cy + r * 0.15, r * 0.25, 0, 7); ctx.fill(); evbCrown(cx, cy - r * 0.55, r * 0.6, '#ffd25a'); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72, sp = evbZoneMon('hp'); evbSky(X, Y, W, H, ['#2a1a2a', '#4a2a2a', '#1a1014']); evbGround(X, Y, W, H, gy, '#3a2a24', '#1a120e', 'rgba(110,70,50,0.6)');
      evbGlow(X + W * 0.66, gy - 22, 44, 'rgba(255,80,80,0.35)');
      evbMon(sp, X + W * 0.5, Y + 2, W * 0.34, H * 0.76, 4, now, typeof VARIANT_FILTER === 'object' ? VARIANT_FILTER.elite : null);
      for (let i = 0; i < 4; i++) { const k = ((now / 4000) + i / 4) % 1, x = X + W * (0.5 + i * 0.08), y = gy - 20 - k * 40; ctx.globalAlpha = Math.sin(k * Math.PI); EVB_ART.elitehunt.wisp(x, y); }
      ctx.globalAlpha = 1; evbHero(X + W * 0.2, gy + 8, 2.2, 'idle', 3, now);
    },
    wisp(x, y) { ctx.fillStyle = '#7fd6ff'; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.quadraticCurveTo(x + 4, y, x, y + 4); ctx.quadraticCurveTo(x - 4, y, x, y - 6); ctx.fill(); } },
  runnerrush: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,230,120,0.55)'); ctx.strokeStyle = 'rgba(255,240,180,0.9)'; ctx.lineWidth = Math.max(0.8, r * 0.08); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - r * 0.95, cy - r * 0.3 + i * r * 0.3); ctx.lineTo(cx - r * 0.45, cy - r * 0.3 + i * r * 0.3); ctx.stroke(); } evbMon(evbZoneMon('spd'), cx - r * 0.5, cy - r * 0.7, r * 1.4, r * 1.4, 4, now, typeof VARIANT_FILTER === 'object' ? VARIANT_FILTER.shiny : null); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.68, sp = evbZoneMon('spd'); evbSky(X, Y, W, H, ['#5a8ac0', '#a8d0e8']); evbGround(X, Y, W, H, gy, '#5a9a3a', '#2a5a20', 'rgba(30,70,20,0.8)');
      const rx = X + W * (0.55 + 0.08 * Math.sin(now / 1800));
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(rx - 40, gy - 30 + i * 7); ctx.lineTo(rx - 16, gy - 30 + i * 7); ctx.stroke(); }
      evbMon(sp, rx - 20, gy - 40, 46, 44, 3, now, typeof VARIANT_FILTER === 'object' ? VARIANT_FILTER.shiny : null);
      for (let i = 0; i < 5; i++) { const k = ((now / 3000) + i / 5) % 1; iconCentered('coins', COIN_ICON, rx - 30 - k * 60, gy - 6 - Math.sin(k * Math.PI) * 8, 9); }
      evbHero(X + W * 0.18, gy + 8, 2.2, 'idle', 3, now);
    } },
  fusionfair: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(200,160,255,0.6)'); const cw = r * 0.5, ch = cw * 1.4; for (const s of [-1, 1]) { ctx.save(); ctx.translate(cx + s * r * 0.35, cy); ctx.rotate(s * 0.3); drawCardBack(-cw / 2, -ch / 2, cw, ch, now); ctx.restore(); } evbStar(cx, cy, r * 0.35, '#ffffff'); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.72; evbSky(X, Y, W, H, ['#1a1040', '#2a1a5a', '#120a24']); evbGround(X, Y, W, H, gy, '#2a2040', '#100a1a');
      const cx = X + W * 0.62, cy = Y + H * 0.42, k = (now / 4000) % 1; evbGlow(cx, cy, 44, 'rgba(200,160,255,0.55)');
      ctx.save(); ctx.globalAlpha = 0.7; tcRing(cx, cy, 30, now, 'rgba(200,180,255,0.7)', 8000, 30); ctx.restore();
      for (const s of [-1, 1]) { const a = k * Math.PI * 2 + (s > 0 ? Math.PI : 0); ctx.save(); ctx.translate(cx + Math.cos(a) * 22, cy + Math.sin(a) * 10); drawCardBack(-8, -11, 16, 22, now); ctx.restore(); }
      evbStar(cx, cy, 6, '#ffffff'); evbHero(X + W * 0.26, gy + 8, 2.2, 'idle', 3, now);
    } },
  luckychest: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(255,220,120,0.6)'); evbMon('r035', cx - r * 0.75, cy - r * 0.7, r * 1.5, r * 1.4, 4, now); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.74; evbSky(X, Y, W, H, ['#2a2a4a', '#4a3a5a']); evbGround(X, Y, W, H, gy, '#4a4a3a', '#22221a', 'rgba(80,80,50,0.6)');
      const cx = X + W * 0.62; evbGlow(cx, gy - 16, 50, 'rgba(255,220,120,0.5)'); evbMon('r035', cx - 30, gy - 52, 60, 54, 3, now);
      for (let i = 0; i < 7; i++) { const k = ((now / 3600) + i / 7) % 1, a = -1.9 + i * 0.13; iconCentered('coins', COIN_ICON, cx + Math.cos(a) * k * 50, gy - 40 + Math.sin(a) * k * 30 + k * k * 30, 9); }
      evbHero(X + W * 0.25, gy + 8, 2.2, 'idle', 3, now);
    } },
  migration: {
    sym(cx, cy, r, now) { evbGlow(cx, cy, r, 'rgba(160,230,180,0.5)'); ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = Math.max(1, r * 0.1); ctx.lineCap = 'round';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx, cy, r * 0.7, s > 0 ? -2.6 : 0.5, s > 0 ? -0.5 : 2.6); ctx.stroke(); }
      ctx.fillStyle = '#9fe0ff'; for (const [x, y, a] of [[cx + r * 0.62, cy - r * 0.33, 1.2], [cx - r * 0.62, cy + r * 0.33, -1.95]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.lineTo(r * 0.18, r * 0.1); ctx.lineTo(-r * 0.18, r * 0.1); ctx.fill(); ctx.restore(); }
      evbMon(evbZoneMon('hp'), cx - r * 0.45, cy - r * 0.45, r * 0.9, r * 0.9, 3, now); },
    scene(X, Y, W, H, now) {
      const gy = Y + H * 0.68; evbSky(X, Y, W / 2, H, ['#5a8ac0', '#a8d0e8']); evbSky(X + W / 2, Y, W / 2, H, ['#8a6ab0', '#c8b0e0']);
      evbGround(X, Y, W / 2, H, gy, '#5a9a3a', '#2a5a20', 'rgba(30,70,20,0.8)'); evbGround(X + W / 2, Y, W / 2, H, gy, '#6a5a8a', '#2a2040', 'rgba(60,40,80,0.8)');
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X + W / 2, Y); ctx.lineTo(X + W / 2, Y + H); ctx.stroke(); ctx.setLineDash([]);
      const Z = ZONES[1] || ZONES[0], sp2 = (Z.mobs.find(id => D.monsters[id] && SPECIES[id]) || '003');
      for (let i = 0; i < 3; i++) { const k = ((now / 9000) + i / 3) % 1, x = X + W * (0.85 - k * 0.5); evbMon(sp2, x - 18, gy - 34, 36, 36, 2, now + i * 200); }
      evbHero(X + W * 0.15, gy + 10, 2.2, 'idle', 3, now);
    } },
};
// js/gameevents.js's own ids for the timed events (GEV_INFO keys), checked against that file on 2026-11-30
for (const [id, k] of [['drops2', 'x2drops'], ['festival', 'summonfest'], ['holes', 'holesurge'], ['exp2', 'doubleexp'], ['golden', 'goldenhour'], ['shiny', 'shinysurge'], ['derby', 'fishderby'], ['harvest', 'harvestmoon'], ['elite', 'elitehunt'], ['runner', 'runnerrush'], ['fusion', 'fusionfair'], ['chest', 'luckychest'], ['migrate', 'migration']]) EVB_ART[id] = EVB_ART[k];
// an emblem's symbol for any page (the scene's own art; a plain star for an id this file does not know yet)
function evbSymbol(e, cx, cy, r, now) { const A = EVB_ART[e.k]; if (A) A.sym(cx, cy, r, now, e); else evbStar(cx, cy, r * 0.8, '#ffe680'); }
function evbScene(e, X, Y, W, H, now) {
  const A = EVB_ART[e.k];
  if (A) { A.scene(X, Y, W, H, now, e); return; }
  evbSky(X, Y, W, H, ['#241a40', '#0c0818'], true); evbSymbol(e, X + W / 2, Y + H / 2, H * 0.4, now); evbHero(X + W * 0.2, Y + H * 0.85, 2.2, 'idle', 3, now);
}
// the glowing diamond gem with the event's emblem in it (a gold ring, a cyan ring, one bold symbol)
function evbGem(e, cx, cy, D, now, a = 1) {
  const dia = () => { ctx.moveTo(cx, cy - D); ctx.lineTo(cx + D, cy); ctx.lineTo(cx, cy + D); ctx.lineTo(cx - D, cy); ctx.closePath(); };
  ctx.save();
  const gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, D * 1.45); gl.addColorStop(0, 'rgba(160,215,255,0.32)'); gl.addColorStop(1, 'rgba(160,215,255,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - D * 1.45, cy - D * 1.45, D * 2.9, D * 2.9);
  ctx.fillStyle = '#05030c'; ctx.beginPath(); dia(); ctx.fill();
  if (e && a > 0) {
    ctx.save(); ctx.beginPath(); dia(); ctx.clip(); ctx.globalAlpha = a;
    try {
      evbSky(cx - D, cy - D, 2 * D, 2 * D, ['#3a2e6a', '#0c0a1e'], true);
      ctx.strokeStyle = 'rgba(255,215,130,0.8)'; ctx.lineWidth = Math.max(0.8, D / 21); ctx.beginPath(); ctx.arc(cx, cy, D * 0.68, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(160,225,255,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(cx, cy, D * 0.6, 0, 7); ctx.stroke();
      evbSymbol(e, cx, cy, D * 0.62, now);
    } catch (er) {}
    ctx.restore();
  }
  ctx.strokeStyle = '#ffe7a0'; ctx.lineWidth = Math.max(1.6, D / 13); ctx.beginPath(); dia(); ctx.stroke();
  const o = D / 7;
  ctx.strokeStyle = 'rgba(170,230,255,0.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx, cy - D - o); ctx.lineTo(cx + D + o, cy); ctx.lineTo(cx, cy + D + o); ctx.lineTo(cx - D - o, cy); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
// a line fitted to a width: a little smaller (never under 7 px), then a little narrower (to EVB.squeeze of its width, the
// letters keep their height), then cut
function evbLine(s, x, y, col, size, maxW, align = 'left') {
  let z = size; while (z > 7 && textW(s, z) > maxW) z -= 0.25;
  let u = typeof tr === 'function' ? tr(s) : s;
  const w0 = textW(u, z), q = w0 > maxW ? Math.max(EVB.squeeze, maxW / w0) : 1;
  while (u.length > 4 && textW(u, z) * q > maxW) u = u.slice(0, -2) + '…';
  if (q === 1) { EVB_TEXT(u, x, y, col, z, align); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(q, 1); EVB_TEXT(u, 0, 0, col, z, align); ctx.restore();
}
// the slanted navy glass with its gold rim (the banner and the info page)
function evbGlass(x, y, w, h, sl, focus) {
  const P = [[x + sl, y], [x + w, y], [x + w - sl, y + h], [x, y + h]];
  const path = () => { ctx.beginPath(); P.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); };
  ctx.save(); ctx.translate(2, 3); path(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.restore();
  if (focus) { ctx.save(); ctx.shadowColor = '#ffd25a'; ctx.shadowBlur = 8 * RES; path(); ctx.fillStyle = 'rgba(30,24,56,1)'; ctx.fill(); ctx.restore(); }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(52,42,96,0.95)'); g.addColorStop(1, 'rgba(14,11,30,0.95)'); path(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = focus ? '#ffe7a0' : '#c8a050'; ctx.lineWidth = focus ? 1.6 : 1.2; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,231,160,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + sl + 4, y + 2); ctx.lineTo(x + w - 3, y + 2); ctx.stroke();
  return path;
}
// the time left in a small slanted caption box; returns its right edge
function evbCaption(s, x, y, maxW, a = 1, bh = 10, col = '#9fe0ff', fill = 'rgba(8,6,20,0.85)', edge = 'rgba(160,215,255,0.7)') {
  const bw = Math.min(maxW, textW(s, 7) + 16), Q = [[x + 3, y], [x + bw, y], [x + bw - 3, y + bh], [x, y + bh]];
  ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); Q.forEach(([p, q], k) => (k ? ctx.lineTo(p, q) : ctx.moveTo(p, q))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 0.7; ctx.stroke();
  evbLine(s, x + bw / 2, y + bh / 2 + 0.2, col, 7, bw - 6, 'center');
  ctx.restore();
  return x + bw;
}
// where the banner's page dots sit: right-aligned inside the slanted end, room for the focus arrows either side
// (more than EVB.dotsMax pages: a "3 / 18" count instead of dots)
function evbDotsAt(n) { const dw = n > EVB.dotsMax ? textW(`${n} / ${n}`, 7) + 2 : (n - 1) * 7 + 4; return { dw, c: EVB.x + EVB.w - 21 - dw / 2 }; }
function evbDots(cx, y, n, i) {
  if (n > EVB.dotsMax) { EVB_TEXT(`${i + 1} / ${n}`, cx, y, '#9fe0ff', 7, 'center'); return; }
  const gap = 7, x0 = cx - (n - 1) * gap / 2 - 2;
  for (let k = 0, x = x0; k < n; k++) {
    if (k === i) { ctx.fillStyle = '#9fe0ff'; rrect(ctx, x - 2, y - 1.6, 8, 3.2, 1.6); ctx.fill(); x += gap + 4; }
    else { ctx.fillStyle = 'rgba(200,190,240,0.5)'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); x += gap; }
  }
}
// how much Large text grows the small lines (settings.js setTextPx; 1 at Normal)
const evbGrow = () => (typeof setTextPx === 'function' ? setTextPx(fontPx(7)) / fontPx(7) : 1);
// the banner's rows: as in the mock at Normal text (58 tall), spaced out and taller with Large text
function evbLayout() {
  const k = evbGrow(), y1 = 13 + 12 * k, y2 = y1 + 9.5 * k, cap = y2 + 5.5 * k, bh = 10 * k;
  return { y1, y2, cap, bh, h: Math.round(cap + bh + 8) };
}
// one page's words and emblem on the banner (a = its share of the cross-fade)
function evbPage(e, a, now) {
  const { x, y, w } = EVB, Ly = evbLayout(), cx = x + 30, cy = y + EVB.h / 2, tx = x + 58, tw = w - 70;
  evbGem(e, cx, cy, 21, now, a);
  ctx.save(); ctx.globalAlpha = a;
  evbLine(e.title, tx, y + 13, '#ffffff', 10, tw);
  evbLine(e.l1, tx, y + Ly.y1, '#e8e2f8', 7.5, tw);
  evbLine(e.l2, tx, y + Ly.y2, '#d0c8ec', 7, tw);
  ctx.restore();
  const n = EVB.list.length, capMax = n > 1 ? evbDotsAt(n).c - evbDotsAt(n).dw / 2 - 12 - tx : tw;
  evbCaption(e.left, tx, y + Ly.cap, capMax, a, Ly.bh);
}
function evbDrawBanner(game, m, now) {
  EVB.h = evbLayout().h;
  const L = EVB.list, n = L.length, { x, y, w, h, slant } = EVB, focus = m.cur === EVB.slot;
  ctx.save();
  const path = evbGlass(x, y, w, h, slant, focus);
  ctx.save(); path(); ctx.clip();
  const cx = x + 30, cy = y + h / 2;
  [[[cx + 14, cy + 14], [cx + 24, y + h - 6], [x + w - 66, y + h - 6]], [[cx + 14, cy - 14], [cx + 22, y + 5], [x + w * 0.62, y + 5]], [[cx - 14, cy + 14], [x + 8, y + h - 4]]].forEach((pts, k) => tcTrace(pts, now, k));
  ctx.restore();
  const k = EVB.from >= 0 && EVB.from < n ? Math.min(1, (now - EVB.turnAt) / EVB.fade) : 1;
  // (the old page fades out, then the new one fades in)
  if (k < 0.5) evbPage(L[EVB.from], 1 - 2 * k, now);
  else evbPage(L[EVB.page], 2 * k - 1, now);
  const D = evbDotsAt(n);
  if (n > 1) evbDots(D.c, y + h - 7, n, EVB.page);
  if (focus) for (const [ax, s] of [[D.c - D.dw / 2 - 5, 1], [D.c + D.dw / 2 + 5, -1]]) { if (n < 2) break; ctx.fillStyle = '#ffd25a'; const ay = y + h - 7; ctx.beginPath(); ctx.moveTo(ax, ay - 2.5); ctx.lineTo(ax - 4 * s, ay); ctx.lineTo(ax, ay + 2.5); ctx.fill(); }
  ctx.restore();
}
// ---------------------------------------------------------------- THE INFO PAGE
// (the ◀ ▶ buttons are placed as the page is drawn: its height follows the text)
const evbArrows = () => EVB.arrows;
function evbDrawWindow(game, m, now) {
  const L = EVB.list, n = L.length, e = L[EVB.page]; if (!e) return;
  const I = EVB.info, W = I.w, k = evbGrow(), lh = Math.ceil(10 * k), colW = (W - 70) / 2;
  // the two columns are laid out first; the picture sits right under the taller one, and the page is as tall as it needs
  const lay = (list, indent) => { const rows = []; for (const s of list || []) { wrap(s, colW - indent, 7.5).forEach((ln, i) => rows.push([ln, i === 0])); rows.push(null); } if (rows.length) rows.pop(); return rows; };
  const does = lay(e.does, 0), get = lay(e.get, 8), colH = Math.max(...[does, get].map(R => R.reduce((a, r) => a + (r ? lh : 3), 0)));
  const head = 62 + (k - 1) * 8, colTop = head + 12 * k, picTop = colTop + colH + 4;
  // (a painting gets the strip's full width when there is room: 510 wide is 185 tall; less when the text needs the room)
  const src = evbPicSrc(e), pim = src ? img(src) : null, painted = !!(pim && !(pim.tries >= 6));
  let picH = painted ? Math.round((W - 50) / (338 / 123)) : I.pic; const foot = 44, maxH = VH - 8;
  if (picTop + picH + foot > maxH) picH = Math.max(I.picMin, maxH - picTop - foot);
  const H = Math.min(maxH, picTop + picH + foot), x = Math.round((VW - W) / 2), y = Math.round((VH - H) / 2), sl = 14;
  ctx.save();
  ctx.fillStyle = 'rgba(6,4,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  const path = evbGlass(x, y, W, H, sl, false);
  ctx.save(); path(); ctx.clip();
  [[[x + 70, y + 34], [x + 90, y + 8], [x + W * 0.55, y + 8]], [[x + 20, y + 50], [x + 12, y + picTop - 12], [x + 12, y + H - 20]], [[x + W - 30, y + 50], [x + W - 22, y + picTop - 14]]].forEach((pts, i) => tcTrace(pts, now, i));
  ctx.restore();
  // the header: the emblem, the name, NOW ON or COMING UP, the time
  const fk = EVB.from >= 0 ? Math.min(1, (now - EVB.turnAt) / EVB.fade) : 1;
  evbGem(e, x + 44, y + 33, 19, now, 1);
  const hx = x + 74, hw = W - 100;
  ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * fk;
  evbLine(e.title, hx, y + 19, '#ffffff', 13, hw);
  const bh = 10 * k, soon = e.state !== 'NOW ON';
  const cr = evbCaption(e.state, hx, y + 30, hw / 2, 1, bh, '#fff4d8', soon ? 'rgba(60,40,8,0.9)' : 'rgba(80,24,20,0.9)', '#ffd27a');
  evbCaption(e.left, cr + 6, y + 30, hw - (cr - hx) - 6, 1, bh);
  ctx.strokeStyle = 'rgba(160,215,255,0.5)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x + 22, y + 52 + (k - 1) * 6); ctx.lineTo(x + W - 30, y + 52 + (k - 1) * 6); ctx.stroke();
  // WHAT IT DOES and WHAT YOU GET
  const c1 = x + 24, c2 = c1 + colW + 18;
  EVB_TEXT(tr('WHAT IT DOES'), c1, y + head, '#9fe0ff', 8, 'left'); EVB_TEXT(tr('WHAT YOU GET'), c2, y + head, '#ffe7a0', 8, 'left');
  const col = (rows, cx, bullet) => { let ly = y + colTop; for (const r of rows) { if (!r) { ly += 3; continue; } if (bullet && r[1]) EVB_TEXT('•', cx + 1, ly, '#ffd25a', 7.5, 'left'); EVB_TEXT(r[0], cx + (bullet ? 8 : 0), ly, '#e8e2f8', 7.5, 'left'); ly += lh; } };
  col(does, c1, false); col(get, c2, true);
  ctx.restore();
  // the picture: the event's painting, or the hero doing the event
  const px = x + 18, pw = W - 50, py = y + picTop;
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, picH); ctx.clip();
  try {
    if (painted && pim.complete && pim.naturalWidth) evbPaint(pim, px, py, pw, picH);
    else if (painted) { ctx.fillStyle = '#0c0a1a'; ctx.fillRect(px, py, pw, picH); }
    else evbScene(e, px, py, pw, picH, now);
  } catch (er) {}
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,231,160,0.85)'; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, picH - 1);
  ctx.strokeStyle = 'rgba(160,215,255,0.5)'; ctx.lineWidth = 0.6; ctx.strokeRect(px - 2, py - 2, pw + 4, picH + 4);
  // flip and close
  const ny = y + H - 28;
  EVB.arrows = n > 1 ? [{ x: x + W / 2 - 78, y: ny - 7, w: 26, h: 15, d: -1 }, { x: x + W / 2 + 36, y: ny - 7, w: 26, h: 15, d: 1 }] : [];
  for (const A of EVB.arrows) { const on = mouse.x >= A.x && mouse.x < A.x + A.w && mouse.y >= A.y && mouse.y < A.y + A.h; tcBox(A, A.d < 0 ? '◀' : '▶', on, now, 4); }
  if (n > 1) evbDots(x + W / 2 - 4, ny, n, EVB.page);
  const touch = typeof TOUCH === 'object' && TOUCH.on;
  evbLine(touch ? (n > 1 ? 'Tap ◀ ▶ or swipe for the next event · tap elsewhere or Back to close' : 'Tap to close') : (n > 1 ? '← → next event · Esc: close' : 'Esc: close'), x + W / 2 - 4, y + H - 10, '#d0c8ec', 7, W - 70, 'center');
  ctx.restore();
}
// ---------------------------------------------------------------- input
// The title's own click handling sees a press on the banner as nothing; the banner acts when the press ends (a tap opens it, a
// swipe turns the page), so a swipe never opens it first. EVB.tap is handed to the next update.
function evbGamePt(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / Math.max(1, r.width), y: (e.clientY - r.top) * VH / Math.max(1, r.height) }; }
const evbInBanner = p => p.x >= EVB.x && p.x < EVB.x + EVB.w && p.y >= EVB.y && p.y < EVB.y + EVB.h;
cv.addEventListener('pointerdown', e => {
  if (!EVB.shown) return;
  const p = evbGamePt(e);
  if (EVB.open || evbInBanner(p)) EVB.press = { id: e.pointerId, x: p.x, y: p.y };
});
addEventListener('pointerup', e => {
  const P = EVB.press; if (!P || P.id !== e.pointerId) return;
  EVB.press = null; if (!EVB.shown) return;
  const p = evbGamePt(e), dx = p.x - P.x;
  EVB.tap = Math.abs(dx) >= EVB.swipe && Math.abs(dx) > Math.abs(p.y - P.y) ? { k: 'swipe', d: dx < 0 ? 1 : -1 } : { k: 'tap', x: P.x, y: P.y };
});
addEventListener('pointercancel', () => { EVB.press = null; });
const EVB_KEYS = { l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'] };
function evbConsume(k) { for (const n of ['l', 'r', 'u', 'd']) if (k[n]) consume(...EVB_KEYS[n]); if (k.ok) consume(...KEYS_OK); if (k.back) consume(...KEYS_BACK); }
function evbOpenWin() { EVB.open = true; EVB.openAt = EVB.clock; EVB.from = -1; }
function evbWinUpdate(game, m, tap) {
  const k = navInput(); evbConsume(k);
  if (clicked(0, 0, VW, VH)) mouse.click = false;
  if (k.back || k.ok) { EVB.open = false; EVB.at = EVB.clock; return; }
  if (k.l || k.r) evbTurn(k.r ? 1 : -1);
  if (!tap) return;
  if (tap.k === 'swipe') { evbTurn(tap.d); return; }
  const A = EVB.list.length > 1 && evbArrows().find(B => tap.x >= B.x - 4 && tap.x < B.x + B.w + 4 && tap.y >= B.y - 4 && tap.y < B.y + B.h + 4);
  if (A) evbTurn(A.d); else { EVB.open = false; EVB.at = EVB.clock; }
}
{
  const ut = updateTitle;
  updateTitle = (game, m) => {
    const live = evbLive(game, m);
    if (!live) { EVB.open = false; EVB.tap = null; if (m && m.cur === EVB.slot) m.cur = game.saved ? 1 : 0; return ut(game, m); }
    const tap = EVB.tap; EVB.tap = null;
    if (EVB.open) { evbWinUpdate(game, m, tap); return; }
    if (clicked(EVB.x, EVB.y, EVB.w, EVB.h)) mouse.click = false;
    if (tap && tap.k === 'swipe') { evbTurn(tap.d); m.cur = EVB.slot; }
    else if (tap && evbInBanner(tap)) { m.cur = EVB.slot; evbOpenWin(); return; }
    const k = navInput();
    if (m.cur === EVB.slot) {
      if (k.l || k.r) evbTurn(k.r ? 1 : -1);
      if (k.ok) { evbConsume(k); evbOpenWin(); return; }
      if (k.u || k.d) { evbConsume(k); m.cur = k.d ? 0 : (typeof TC === 'object' ? 12 : 0); return; }
      evbConsume(k);
      // (clicks on the title's own buttons still work: the title is run with no choice of its own, and the banner keeps the
      // choice when nothing else took it)
      m.cur = 0; ut(game, m);
      if (game.menu === m && m.cur === 0 && !m.diary && !m.prev && !m.slots) m.cur = EVB.slot;
      return;
    }
    if (k.u && m.cur === 0) { evbConsume({ u: true }); m.cur = EVB.slot; return; }
    return ut(game, m);
  };
  const dt = drawTitle;
  drawTitle = (game, m, now) => {
    EVB.clock = now; EVB.on = true;
    dt(game, m, now);
    EVB.shown = false;
    try {
      if (!evbLive(game, m)) return;
      EVB.shown = true;
      if (!EVB.artAsked) { EVB.artAsked = true; for (const s of EVB.art) img(s); for (const p of EVB.pics) img(`assets/eventart/${p}.png`); for (const sp of ['r032', 'r033', 'r035', '016', '241']) { const M = D.monsters[sp]; if (M && M.imgs) M.imgs.forEach(s => img(s)); } }
      if (!EVB.at || EVB.at > now) EVB.at = now;
      if (!EVB.open && EVB.list.length > 1 && now - EVB.at > EVB.every) evbTurn(1);
      evbDrawBanner(game, m, now);
      if (EVB.open) evbDrawWindow(game, m, now);
    } catch (e) {}
  };
}

;
// ==== js/gameevents.js ====
'use strict';
// TIMED EVENTS (2026-11-30, the user approved the list: "BUILD IT"). The same for every player, worked out from the local date
// alone (no server, works offline; online co-op plays in the host's game, so the host's events count there).
//   WEEKEND   one each weekend, Friday 6 pm to Sunday midnight (local time), in turn by the week:
//             x2 Drops Weekend, Summon Festival, Boss Rush, Black Hole Surge (GEV_WEEKEND, from the Friday of 2 Jan 2026)
//   DAILY     one or two a day, picked from the date (GEV_DAILY); the same event never runs two days in a row. Golden Hour
//             is one real hour between 6 pm and 10 pm, picked from the date; the others run from midnight to midnight.
// Every event changes the game by wrapping the function that does the thing (nothing else is edited), with the numbers in
// GEV_NUM. While one is on, a calm toast says so (on entering the world, or when it starts) and one short line sits under the
// clock (drawZoneEventHud). window.GEV is read by the title's event banner (eventbanner.js evbGevEvents).
// Nothing new is saved except pr.gevDerby (the day of the last Fishing Derby prize).

const GEV_NUM = {
  drops: 2, festival: 1, bossSpawn: 2, bossGold: 1.5, holes: 2, holeCards: 1,
  exp: 2, gold: 2, golden: [18, 22], shiny: 3, shinyBase: 0.05, fishRare: 2, derbyGold: 2000, derbyFrom: 2,
  crop: 2, eliteGear: 1, eliteSoulsMin: 3, runner: 4, protect: 0, chestRolls: 1, migrate: 1 / 6,
  twoChance: 0.4
};
const GEV_WEEKEND = ['drops2', 'festival', 'bossrush', 'holes'];
const GEV_DAILY = ['exp2', 'golden', 'shiny', 'derby', 'harvest', 'elite', 'runner', 'fusion', 'chest', 'migrate'];
// local calendar days: Date.UTC of the local date, so a day number is the same in every time zone
const gevDay = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const gevDayStart = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); };
const GEV_EPOCH = Math.round(Date.UTC(2026, 0, 1) / 864e5), GEV_FRI0 = GEV_EPOCH + 1;
function gevRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
// the daily picks, one day after the other from 1 Jan 2026 (each day leaves out the day before's), kept as they are worked out
const GEV_DAYS = new Map();
function gevPick(n, prev) {
  const r = gevRng(Math.imul(n, 2654435761) ^ 0x5eed), want = r() < GEV_NUM.twoChance ? 2 : 1;
  const pool = GEV_DAILY.filter(id => !prev.includes(id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { ids: pool.slice(0, want), hour: GEV_NUM.golden[0] + Math.floor(r() * (GEV_NUM.golden[1] - GEV_NUM.golden[0])) };
}
function gevDaily(n) {
  if (GEV_DAYS.has(n)) return GEV_DAYS.get(n);
  if (n <= GEV_EPOCH) { const p = gevPick(n, []); GEV_DAYS.set(n, p); return p; }
  let k = n - 1; while (k > GEV_EPOCH && !GEV_DAYS.has(k)) k--;
  if (!GEV_DAYS.has(k)) GEV_DAYS.set(k, gevPick(k, []));
  for (let d = k + 1; d <= n; d++) GEV_DAYS.set(d, gevPick(d, GEV_DAYS.get(d - 1).ids));
  return GEV_DAYS.get(n);
}
// the weekend whose Friday is day f: which event, and its window (Friday 6 pm to Monday 00:00)
const gevWeekendId = f => GEV_WEEKEND[(((Math.floor((f - GEV_FRI0) / 7)) % 4) + 4) % 4];
function gevWeekendOf(t) {
  const n = gevDay(t), dow = new Date(t).getDay(), back = (dow + 2) % 7;
  if (back <= 2) { const f = n - back, start = gevDayStart(f) + 18 * 36e5, end = gevDayStart(f + 3); if (t >= start && t < end) return { f, start, end, on: true }; }
  const f = n + ((5 - dow + 7) % 7);
  return { f, start: gevDayStart(f) + 18 * 36e5, end: gevDayStart(f + 3), on: false };
}
// ---------------------------------------------------------------- what each event is, in words and numbers
const gevPct = x => `${Math.round(x * 1000) / 10}%`;
const gevG = n => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} G`;
const gevHour = ms => { const d = new Date(ms), h = d.getHours(); return h === 0 && d.getMinutes() === 0 ? 'midnight' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; };
function gevB4() {
  const R = GACHA_RATES, top = R.slice(GACHA_FLOOR.tier).reduce((s, x) => s + x, 0), p = t => R[t] / top;
  return `Bonus card: B ${gevPct(p(4))} · A ${gevPct(p(5))} · S ${gevPct(p(6))} · SS or better ${gevPct(1 - p(4) - p(5) - p(6))}`;
}
const GEV_INFO = {
  drops2: { name: '×2 Drops Weekend', col: '#ffd23f', hud: 'Drops ×2', line: 'Cards and gear drop twice as often', toast: '×2 Drops Weekend: cards & gear ×2 until Sunday midnight',
    does: () => ['Every monster you beat rolls a second time for its card and its gear, at the usual chance.', 'It stacks with night (loot ×1.6) and the Monster of the Day (its card ×4 this weekend).'],
    get: () => { const nd = DROP_MUL; return [`Card from a rank F monster: ${gevPct(CARD_DROP(0) * nd)} → ${gevPct(CARD_DROP(0) * nd * 2)}`, `Card from a rank C monster: ${gevPct(CARD_DROP(3) * nd)} → ${gevPct(CARD_DROP(3) * nd * 2)}`, `Gear from a monster: ${gevPct(GEAR_DROP * nd)} → ${gevPct(GEAR_DROP * nd * 2)}`]; } },
  festival: { name: 'Summon Festival', col: '#ff9ad8', hud: 'Summon Festival', line: 'Every ×10 summon: one extra B+ card', toast: 'Summon Festival: a bonus B+ card in every ×10 until Sunday midnight',
    does: () => ['Every ×10 summon (and every ten cards of a ×100) gives one extra card of rank B or better.', 'It comes on top of the usual B-or-better card in every ten.'],
    get: () => ['×10 summon: 11 cards, at least 2 of rank B or better', gevB4()] },
  bossrush: { name: 'Boss Rush', col: '#ffb84a', hud: 'Boss Rush', line: 'Mini bosses and Guardians return twice as fast', toast: 'Boss Rush: bosses return twice as fast until Sunday midnight',
    does: () => ['A beaten mini boss or Guardian comes back in half the usual time.', 'Mini bosses and Guardians drop 50% more gold.'],
    get: () => [`Mini boss back in: ${MINI_RESPAWN[0] / 1000}-${MINI_RESPAWN[1] / 1000} s → ${MINI_RESPAWN[0] / 2000}-${MINI_RESPAWN[1] / 2000} s`, `Guardian back in: ${GUARDIAN_RESPAWN / 60000} min → ${GUARDIAN_RESPAWN / 120000} min`, 'Their gold: +50%'] },
  holes: { name: 'Black Hole Surge', col: '#c890ff', hud: 'Black holes ×2', line: 'Black holes open twice as often', toast: 'Black Hole Surge: black holes ×2 until Sunday midnight',
    does: () => ['A closed black hole counts down to opening twice as fast (four times as fast at night).', 'Every black hole boss drops one extra card, a rank above the hole.'],
    get: () => [`Time between black holes: ${CAVE.gapMin / 1000}-${CAVE.gapMax / 1000} s → ${CAVE.gapMin / 2000}-${CAVE.gapMax / 2000} s`, 'Black hole hoard: +1 card'] },
  exp2: { name: 'Double EXP Day', col: '#8fffd0', hud: 'EXP ×2', line: 'Monsters give twice the EXP', toast: 'Double EXP Day: monster EXP ×2 until midnight',
    does: () => ['Every monster you beat gives twice the EXP (mini bosses, elites and giants too).', 'It stacks with rested EXP.'],
    get: () => [`Rank F monster: ${killExp(0)} → ${killExp(0) * 2} EXP`, `Rank C monster: ${killExp(3)} → ${killExp(3) * 2} EXP`] },
  golden: { name: 'Golden Hour', col: '#ffd23f', hud: 'Gold ×2', line: null, toast: null,
    does: () => ['For one hour this evening (picked from the date), gold is doubled.', 'Gold from monsters, chests, gold heaps, miners\' caches and black hole bosses; it stacks with night (×1.3).'],
    get: () => ['Gold: ×2 for one hour'] },
  shiny: { name: 'Shiny Surge', col: '#ffe98a', hud: 'Shiny ×3', line: 'Shiny monsters three times as often', toast: 'Shiny Surge: shiny monsters ×3 until midnight',
    does: () => ['Shiny monsters (gold, sturdier, always drop their card, triple gold) turn up three times as often.'],
    get: () => [`Shiny chance: ${gevPct(GEV_NUM.shinyBase)} → ${gevPct(GEV_NUM.shinyBase * GEV_NUM.shiny)} of monsters`] },
  derby: { name: 'Fishing Derby', col: '#6ac8ff', hud: 'Fishing Derby', line: 'Rare fish bite twice as often', toast: 'Fishing Derby: rare fish ×2 until midnight',
    does: () => ['Rare, Epic and Legendary fish bite twice as often at every fishing spot.', 'Your first catch of the day that is Rare or better wins the angler\'s Derby prize.'],
    get: () => { const C = FISH_RAR.chance, all = C.reduce((s, x) => s + x, 0), hi = C.slice(2).reduce((s, x) => s + x, 0) / all; return [`Rare or better: ${gevPct(hi)} → ${gevPct(Math.min(0.9, hi * GEV_NUM.fishRare))} of bites`, `Derby prize (once a day): a rank B-or-better card and ${gevG(GEV_NUM.derbyGold)}`]; } },
  harvest: { name: 'Harvest Moon', col: '#ffcf7a', hud: 'Crops ×2', line: 'Crops grow twice as fast', toast: 'Harvest Moon: crops grow ×2 until midnight',
    does: () => ['Crops on every farm grow twice as fast all day, on wet soil and dry.'],
    get: () => ['Crop growth: ×2 (with fertilizer and rain too)'] },
  elite: { name: 'Elite Hunt', col: '#ff8a6a', hud: 'Elite Hunt', line: 'Elites drop Souls and gear', toast: 'Elite Hunt: elites drop Souls & gear until midnight',
    does: () => ['Every elite you beat (Swift, Vampiric, Armored or Volatile) also drops Souls and always a piece of gear.'],
    get: () => [`Souls: rank E ${gevSouls(1)} · C ${gevSouls(3)} · B ${gevSouls(4)} · A ${gevSouls(5)} · S ${gevSouls(6)}`, 'Gear: one piece, always'] },
  runner: { name: 'Treasure Runner Rush', col: '#ffd23f', hud: 'Runner Rush', line: 'Treasure Runners four times as often', toast: 'Treasure Runner Rush: runners ×4 until midnight',
    does: () => ['Of the Wilds\' zone events, the Treasure Runner comes four times as often.'],
    get: () => { const all = EVENT_KINDS.reduce((s, k) => s + k[0], 0), K = EVENT_KINDS.find(k => k[1] === 'runner'), w = K ? K[0] : 1; return [`Treasure Runner: ${gevPct(w / all)} → ${gevPct(w * GEV_NUM.runner / (all + w * (GEV_NUM.runner - 1)))} of zone events`]; } },
  fusion: { name: 'Fusion Fair', col: '#9fd8ff', hud: 'Fusion Fair', line: 'Merge protection is free', toast: 'Fusion Fair: free merge protection until midnight',
    does: () => ['Protecting a merge at the Fusion Fountain costs no gold today: if it fails, your cards are kept.'],
    get: () => [`Protection: ${GEV_PROT[0]}-${gevG(GEV_PROT[GEV_PROT.length - 1])} → free`] },
  chest: { name: 'Lucky Chest Day', col: '#ffd27a', hud: 'Lucky chests', line: 'Every Wilds chest holds one more find', toast: 'Lucky Chest Day: chests +1 find until midnight',
    does: () => ['Every chest you open in the Wilds holds one more find: a card, gear, goods or a potion.'],
    get: () => ['Each chest: a card, gear and goods, and one more (card 35%, gear 20%, goods 20%, potion 25%)'] },
  migrate: { name: 'Monster Migration', col: '#b8e07a', hud: 'Migration', line: 'Monsters wander in from next door', toast: 'Monster Migration: visitors from next door until midnight',
    does: () => ['About 1 in 6 monsters in each zone has wandered in from a neighbouring zone, as strong as this zone\'s own.', 'They drop their own cards, so far-off cards can be found closer to home.'],
    get: () => ['Migrants: about 1 in 6 of the Wilds\' monsters'] },
};
const gevSouls = t => Math.max(GEV_NUM.eliteSoulsMin, SOUL.per[Math.min(9, t)]);
const GEV_PROT = PROTECT_COST.slice();
function gevEvent(id, kind, start, end, t) {
  const I = GEV_INFO[id], golden = id === 'golden';
  const line = golden ? `Gold ×2 from ${gevHour(start)} to ${gevHour(end)}` : I.line, toast = golden ? `Golden Hour: gold ×2 until ${gevHour(end)}` : I.toast;
  return { id, kind, title: I.name.toUpperCase(), name: I.name, line, hud: I.hud, toast: `✦ ${toast}`, start, end, on: start <= t && t < end, does: I.does(), get: I.get(), col: I.col };
}
// ---------------------------------------------------------------- the API (window.GEV)
const GEV_MEMO = { at: -1, on: null };
function gevOnSet(t) {
  const s = Math.floor(t / 1000); if (GEV_MEMO.at === s) return GEV_MEMO.on;
  const on = new Set(), W = gevWeekendOf(t);
  if (W.on) on.add(gevWeekendId(W.f));
  const n = gevDay(t), D = gevDaily(n);
  for (const id of D.ids) {
    if (id !== 'golden') { on.add(id); continue; }
    const a = gevDayStart(n) + D.hour * 36e5; if (t >= a && t < a + 36e5) on.add(id);
  }
  GEV_MEMO.at = s; GEV_MEMO.on = on;
  return on;
}
const GEV = window.GEV = {
  now: () => Date.now(),
  // events on now, the next weekend event when none is on, and a Golden Hour still to come today
  list(t = GEV.now()) {
    const out = [], W = gevWeekendOf(t);
    out.push(gevEvent(gevWeekendId(W.f), 'weekend', W.start, W.end, t));
    const n = gevDay(t), D = gevDaily(n), a = gevDayStart(n), b = gevDayStart(n + 1);
    for (const id of D.ids) {
      if (id === 'golden') { const s = a + D.hour * 36e5; if (t < s + 36e5) out.push(gevEvent(id, 'daily', s, s + 36e5, t)); }
      else out.push(gevEvent(id, 'daily', a, b, t));
    }
    return out;
  },
  active(id, t = GEV.now()) { return gevOnSet(t).has(id); },
  mul(name, t = GEV.now()) {
    const on = gevOnSet(t), N = GEV_NUM;
    switch (name) {
      case 'drop': return on.has('drops2') ? N.drops : 1;
      case 'summonBonus': return on.has('festival') ? N.festival : 0;
      case 'bossSpawn': return on.has('bossrush') ? N.bossSpawn : 1;
      case 'bossGold': return on.has('bossrush') ? N.bossGold : 1;
      case 'holes': return on.has('holes') ? N.holes : 1;
      case 'holeCards': return on.has('holes') ? N.holeCards : 0;
      case 'exp': return on.has('exp2') ? N.exp : 1;
      case 'gold': return on.has('golden') ? N.gold : 1;
      case 'shiny': return on.has('shiny') ? N.shiny : 1;
      case 'fishRare': return on.has('derby') ? N.fishRare : 1;
      case 'crop': return on.has('harvest') ? N.crop : 1;
      case 'eliteSouls': return on.has('elite') ? 1 : 0;
      case 'runner': return on.has('runner') ? N.runner : 1;
      case 'fusionCost': case 'protectCost': return on.has('fusion') ? N.protect : 1;
      case 'chestRolls': return on.has('chest') ? N.chestRolls : 0;
      case 'migrate': return on.has('migrate') ? N.migrate : 0;
      default: return 1;
    }
  },
  // for checks: the weekend event of the weekend with this Friday, and a day's daily picks
  weekendOf: t => { const W = gevWeekendOf(t); return { id: gevWeekendId(W.f), start: W.start, end: W.end, on: W.on }; },
  dayOf: t => { const n = gevDay(t), D = gevDaily(n); return { ids: D.ids.slice(), goldenHour: D.ids.includes('golden') ? D.hour : null }; },
};
// ---------------------------------------------------------------- the hooks
const GEV_K = { kill: 0 };
const gevWildKill = (game, w, m) => !!(m && m.kind === 'monster' && !m.ally && !m.dummy && game && game.scene === 'world' && w && !w.dojoRoom && !w.peaceful);
// x2 DROPS (world.js onMonsterKill's card and gear rolls, rolled once more at the same chance; the Monster of the Day's card
// twice more, so its x2 stays a x2 on top) and ELITE HUNT (foeelite.js elites: Souls and a piece of gear)
function gevKill(game, w, m) {
  if (!gevWildKill(game, w, m)) return;
  const pr = game.profile;
  const k = GEV.mul('drop');
  if (k > 1) {
    const nd = nightMul(NIGHT.drops) * (isBossKill(m) ? 1 : DROP_MUL) * (typeof netPartyLoot === 'function' ? netPartyLoot() : 1);
    const motd = typeof mbookFeatured === 'function' && m.sp === mbookFeatured(pr) ? 2 : 1;
    if (!m.mimic) for (let i = 0; i < (k - 1) * motd; i++) if (Math.random() < CARD_DROP(m.tier || 0) * nd) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
    for (let i = 0; i < k - 1; i++) if (Math.random() < GEAR_DROP * nd) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier || 0), pr.cls), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) });
  }
  if (m.elite && GEV.mul('eliteSouls')) {
    const s = gevSouls(m.tier || 0);
    pr.souls = (pr.souls || 0) + s; floatText(w, m.x, m.y - 52, `+${s} Souls`, '#7ad8b0', 7);
    for (let i = 0; i < GEV_NUM.eliteGear; i++) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier || 0), pr.cls), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4), elite: true });
  }
}
{
  const base = onMonsterKill;
  onMonsterKill = (game, w, m, ...a) => {
    GEV_K.kill++; let r;
    try { r = base(game, w, m, ...a); } finally { GEV_K.kill--; }
    try { gevKill(game, w, m); } catch (e) { console.warn('gameevents kill', e); }
    return r;
  };
}
// DOUBLE EXP: EXP given while a monster kill is being paid out (its own EXP, a mini boss's, an elite's, a giant's) is doubled
// before rested EXP (sessionrecap.js) adds its share on top
{
  const ge = game.gainExp;
  game.gainExp = function (n, ...a) { if (GEV_K.kill > 0 && n > 0) n = Math.round(n * GEV.mul('exp')); return ge.call(this, n, ...a); };
}
// GOLDEN HOUR (all monster gold) and BOSS RUSH (+50% from mini bosses and Guardians): world.js gainGold
{
  const base = gainGold;
  gainGold = (game, w, m, mul = 1) => base(game, w, m, mul * GEV.mul('gold') * (m && (m.miniBoss || m.guardian != null) ? GEV.mul('bossGold') : 1));
}
// GOLDEN HOUR on gold heaps (props.js takeHoard) and on chests that pay gold (a cave's miner's cache, cavetreasure.js), and
// LUCKY CHEST DAY: a chest opened in the Wilds rolls props.js propDrop once more (a card, gear, goods or a potion)
{
  const pay = (pr, g0) => { const k = GEV.mul('gold'), d = (pr.gold || 0) - g0; if (k > 1 && d > 0) pr.gold += Math.round(d * (k - 1)); };
  const th = takeHoard;
  takeHoard = (world, o) => { const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, r = th(world, o); if (pr) pay(pr, g0); return r; };
  const oc = openChest;
  openChest = (world, o) => {
    const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, was = !!(o && o.opened), r = oc(world, o);
    if (pr && o && !was && o.opened) {
      pay(pr, g0);
      const R = world.overworld && !world.interior && typeof regionAt === 'function' ? regionAt(o.x) : null, n = GEV.mul('chestRolls');
      if (n > 0 && R && R.zone >= 0 && !o.mimic) { for (let i = 0; i < n; i++) propDrop(world, o.x, o.bottom + 14, false); world.rings.push({ x: o.x, y: o.bottom - 6, r: 30, t: -120, col: GEV_INFO.chest.col }); }
    }
    return r;
  };
}
// SHINY SURGE: events.js rollVariant makes 1 in 20 shiny; first a chance that brings the total to 3 in 20
{
  const base = rollVariant;
  rollVariant = m => {
    const k = GEV.mul('shiny'), s = GEV_NUM.shinyBase;
    if (k > 1 && m && !m.shiny && Math.random() < (s * k - s) / (1 - s)) { m.shiny = true; m.maxHp = m.hp = Math.round(m.maxHp * 1.5); return; }
    return base(m);
  };
}
// TREASURE RUNNER RUSH: the runner's weight in events.js EVENT_KINDS, only while the next zone event is picked
{
  const base = updateZoneEvents;
  updateZoneEvents = (game, w, dt) => {
    const K = EVENT_KINDS.find(k => k[1] === 'runner'), k = GEV.mul('runner');
    if (!K || k === 1) return base(game, w, dt);
    const w0 = K[0]; K[0] = w0 * k;
    try { return base(game, w, dt); } finally { K[0] = w0; }
  };
}
// BLACK HOLE SURGE: a closed hole's countdown runs twice as fast (caves.js updateCaves; night's x2 still applies), and the boss's
// hoard (caves.js blackHoleLoot) holds one more card, a rank above the hole
{
  const base = updateCaves;
  updateCaves = (game, w, dt) => {
    const k = GEV.mul('holes');
    if (k > 1 && w && w.caves) for (const c of w.caves) if (!c.open && c.t > 0) c.t -= dt * nightMul(NIGHT.holes) * (k - 1);
    return base(game, w, dt);
  };
  const bl = blackHoleLoot;
  blackHoleLoot = (game, w, m, rank) => {
    const r = bl(game, w, m, rank), n = GEV.mul('holeCards');
    if (n > 0 && w && m && ZONES[w.zone]) { const mobs = ZONES[w.zone].mobs.filter(id => D.monsters[id]); for (let i = 0; i < n; i++) w.drops.push({ kind: 'card', item: makeCard(pick(mobs), Math.min(9, rank + 1)), x: m.x + rand(-10, 10), y: m.y + 18 }); }
    return r;
  };
}
// BOSS RUSH: a beaten mini boss's (world.js updateMiniBosses, w.miniT) and Guardian's (journey.js updateJourney, G.t) wait runs
// twice as fast
{
  const um = updateMiniBosses;
  updateMiniBosses = (w, dt) => {
    const k = GEV.mul('bossSpawn');
    if (k > 1 && w && w.miniT) for (const key in w.miniT) w.miniT[key] -= dt * (k - 1);
    return um(w, dt);
  };
  const uj = updateJourney;
  updateJourney = (game, w, dt) => {
    const k = GEV.mul('bossSpawn');
    if (k > 1 && w && w.guardians) for (const G of w.guardians) if (G.at && G.t > 0 && (!G.m || G.m.remove || G.m.dead)) G.t = Math.max(0.001, G.t - dt * (k - 1));
    return uj(game, w, dt);
  };
}
// a card of rank B or better, at the summon's own odds above B (as gacha.js does for the B-or-better promise)
function gevRareCard() {
  let c = gachaRoll(); for (let k = 0; k < 5000 && c.tier < GACHA_FLOOR.tier; k++) c = gachaRoll();
  if (c.tier < GACHA_FLOOR.tier) c.tier = GACHA_FLOOR.tier;
  return c;
}
// SUMMON FESTIVAL: after a summon that went through (coins spent), one more B-or-better card for every ten
{
  const base = summon;
  summon = function (game, m, n, ...a) {
    const pr = game.profile, c0 = pr ? pr.coins || 0 : 0, r = base.call(this, game, m, n, ...a), k = GEV.mul('summonBonus');
    if (!pr || !m || !m.results || (pr.coins || 0) >= c0 || k <= 0 || n < GACHA_FLOOR.n) return r;
    const add = [];
    for (let i = 0; i < Math.floor(n / GACHA_FLOOR.n) * k; i++) {
      const c = gevRareCard(); add.push(c);
      if (pr.cards.length < CARD_BAG_MAX) { pr.cards.push(c); if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid); m.toBag = (m.toBag || 0) + 1; }
      else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards = pr.storage.cards || []; pr.storage.cards.push(c); m.toStore = (m.toStore || 0) + 1; }
    }
    if (!add.length) return r;
    if (m.all) {
      m.all.push(...add); m.all.sort((x, y) => y.tier - x.tier || String(cardName(x)).localeCompare(String(cardName(y))));
      if (m.tally) for (const c of add) m.tally[c.tier]++;
      m.results = m.all.slice(0, 10);
    } else m.results.push(...add);
    m.gevBonus = add.length;
    const best = Math.max(...m.results.map(c => c.tier));
    if (best !== m.best) { m.best = best; m.t = 0; if (typeof pachinkoStart === 'function') pachinkoStart(m); }
    pr.pulls = (pr.pulls || 0) + add.length; pr.pullBest = Math.max(pr.pullBest == null ? -1 : pr.pullBest, m.best);
    game.toast(add.length > 1 ? `Summon Festival: +${add.length} bonus cards of rank B or better` : `Summon Festival: a bonus rank ${RANKS[add[0].tier]} card`, GEV_INFO.festival.col);
    game.save();
    return r;
  };
}
// a x10 summon with its bonus card shows eleven cards: the reveal (gacha.js REVEAL, also read by playtestfix.js for clicks)
// lays them out six to a row then, so they stay in two rows above the console
{
  const cols = REVEAL.cols;
  Object.defineProperty(REVEAL, 'cols', { configurable: true, get: () => { const m = window.GAME && GAME.menu; return m && m.type === 'gacha' && m.results && m.results.length > 10 && m.results.length <= 12 ? 6 : cols; } });
}
// FISHING DERBY: Rare, Epic and Legendary fish (townlife.js rollFish) bite twice as often (the commoner ones share what is
// left in their usual proportions), and the day's first Rare-or-better catch wins the angler's prize (catchFish; every
// fishing spot has its angler beside it: the town ponds, Hearthvale's lake, the grove and the cloud edge)
{
  const base = rollFish;
  rollFish = set => {
    const k = GEV.mul('fishRare'); if (k === 1) return base(set);
    const C = FISH_RAR.chance, all = C.reduce((s, x) => s + x, 0), hi = C.slice(GEV_NUM.derbyFrom).reduce((s, x) => s + x, 0), want = Math.min(0.9 * all, hi * k);
    const W = C.map((c, i) => c * (i >= GEV_NUM.derbyFrom ? want / hi : (all - want) / (all - hi)));
    let roll = Math.random() * all, rar = 0; for (const c of W) { if (roll < c) break; roll -= c; rar++; }
    rar = Math.min(rar, 4); const L = FISH[set].filter(f => f.rar === rar);
    return L.length ? pick(L) : base(set);
  };
  const cf = catchFish;
  catchFish = (game, m, ...a) => {
    const r = cf(game, m, ...a);
    try {
      const pr = game.profile, f = m && m.fish, today = gevDay(GEV.now());
      if (pr && f && m.st === 'done' && GEV.active('derby') && f.rar >= GEV_NUM.derbyFrom && !FISH_JUNK[f.id] && pr.gevDerby !== today) {
        pr.gevDerby = today; const c = gevRareCard();
        pr.gold = (pr.gold || 0) + GEV_NUM.derbyGold; game.pickup({ kind: 'card', item: c });
        game.toast(`Fishing Derby: the angler admires your ${f.name} (${m.size} cm). Prize: ${gevG(GEV_NUM.derbyGold)} and a rank ${RANKS[c.tier]} card`, GEV_INFO.derby.col);
        game.save();
      }
    } catch (e) { console.warn('gameevents derby', e); }
    return r;
  };
}
// HARVEST MOON: home.js plotGrown, the growth so far: the part of it that fell on a Harvest Moon day counts twice
{
  const base = plotGrown;
  plotGrown = (P, pr, now = Date.now()) => {
    const g = base(P, pr, now);
    if (!P || !P.crop || P.t == null || !(now > P.t)) return g;
    let extra = 0;
    for (let d = gevDay(P.t), last = gevDay(now), i = 0; d <= last && i < 400; d++, i++) {
      if (!gevDaily(d).ids.includes('harvest')) continue;
      const a = Math.max(P.t, gevDayStart(d)), b = Math.min(now, gevDayStart(d + 1));
      if (b > a) extra += base(P, pr, b) - base(P, pr, a);
    }
    return g + extra * (GEV_NUM.crop - 1);
  };
}
// FUSION FAIR: protection costs nothing (inventory.js PROTECT_COST is read where the merge is paid, drawn and asked about;
// it is set from GEV_PROT each time the fusion window updates, and once a second)
function gevProtSync() { const free = GEV.mul('protectCost') === 0; for (let i = 0; i < GEV_PROT.length; i++) PROTECT_COST[i] = free ? 0 : GEV_PROT[i]; }
{
  const base = updateFusion;
  // (while it is free, the window's own "−0 G" and "0 G per attempt" toasts say "free today" instead)
  const say = s => String(s).replace(' (−0 G)', ' (free today)').replace('Protection on: 0 G per attempt', 'Protection on: free today');
  updateFusion = (game, m, ...a) => {
    gevProtSync(); if (PROTECT_COST[0] !== 0) return base(game, m, ...a);
    const t0 = game.toast; game.toast = (s, ...b) => t0.call(game, say(s), ...b);
    try { return base(game, m, ...a); } finally { game.toast = t0; }
  };
  const mm = mergeMenu;
  mergeMenu = (...a) => { gevProtSync(); return mm(...a); };
  setInterval(() => { try { gevProtSync(); } catch (e) {} }, 1000);
}
// MONSTER MIGRATION: about 1 in 6 of the Wilds' routine spawns (world.js spawnMonster) is a monster of a neighbouring zone, made at
// this area's rank (and keeping this area's elite-area and shiny or giant changes); it drops its own card (m.sp)
function gevMigrate(m) {
  const zi = m.region, Z = ZONES[zi]; if (!Z) return;
  const near = [zi - 1, zi + 1].filter(z => ZONES[z] && (ZONES[z].mobs || []).length);
  if (!near.length) return;
  const N = ZONES[pick(near)], pool = N.mobs.concat(N.mobs2 || []).filter(id => D.monsters[id] && SPECIES[id] && id !== m.sp);
  if (!pool.length) return;
  const sp = pick(pool), b = makeMonster(m.sp, m.tier, m.x, m.y), n = makeMonster(sp, m.tier, m.x, m.y);
  const kh = m.maxHp / b.maxHp, ka = m.atk / b.atk, ks = (m.scale || 1) / (b.scale || 1);
  Object.assign(m, { sp, plist: n.plist, passives: n.passives, maxHp: Math.round(n.maxHp * kh), atk: n.atk * ka, spd: n.spd, h: n.h, heavy: m.heavy || n.heavy, pal: n.pal, scale: (n.scale || 1) * ks, spell: n.spell, migrant: true });
  m.hp = m.maxHp;
}
{
  const base = spawnMonster;
  spawnMonster = (w, zi, initial, Rforce) => {
    // (morecards.js has already made some spawns variants, which stay as they are: the others' chance is raised to make up for them)
    const m = base(w, zi, initial, Rforce), k = GEV.mul('migrate') / (1 - (typeof MORESPAWN === 'object' ? MORESPAWN.chance || 0 : 0));
    try { if (k > 0 && m && !m.boss && !m.miniBoss && !m.elite && SPECIES[m.sp] && !SPECIES[m.sp].variant && Math.random() < k) gevMigrate(m); } catch (e) { console.warn('gameevents migrate', e); }
    return m;
  };
}
// ---------------------------------------------------------------- in play: a toast and one line under the clock
const GEV_SEEN = new Set(), GEV_HUD = { at: 0, list: [] };
function gevHud(game, now) {
  const w = game.world, pr = game.profile; if (!w || !pr || w.interior || game.scene !== 'world') return;
  if (now - GEV_HUD.at > 1000 || now < GEV_HUD.at) { GEV_HUD.at = now; GEV_HUD.list = GEV.list().filter(e => e.on); }
  const L = GEV_HUD.list; if (!L.length) return;
  if (!game.menu) for (const e of L) { const key = `${e.id}@${e.start}`; if (!GEV_SEEN.has(key)) { GEV_SEEN.add(key); game.toast(e.toast, e.col); } }
  const T = s => (typeof tr === 'function' ? tr(s) : s);
  const line = `✦ ${L.map(e => T(e.hud)).join(' · ')}`, size = 7, wd = Math.round(textW(line, size) + 16);
  // (2026-12-03: placed in the row under the clock's banner, daynight.js HUD_TOP, after the zone event's strip)
  if (typeof hudTopOn === 'function' && hudTopOn()) { hudTopPlate(line, '#fff2c8', L[0].col || '#8a5210'); return; }
  const y = (isNight(pr) ? 82 : 70) + (w.event ? 14 : 0), x = Math.round(VW / 2 - wd / 2);
  ctx.save();
  ctx.fillStyle = 'rgba(12,8,24,0.86)'; rrect(ctx, x, y - 6.5, wd, 13, 5); ctx.fill();
  ctx.strokeStyle = L[0].col; ctx.globalAlpha = 0.75; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y - 6.1, wd - 0.8, 12.2, 5); ctx.stroke();
  ctx.restore();
  text(line, VW / 2, y, '#fff2c8', size);
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => { const r = base(game, now); try { gevHud(game, now); } catch (e) { if (!gevHud.warned) { gevHud.warned = true; console.warn('gameevents hud', e); } } return r; };
  // back at the title: the next trip into the world says again what is on
  setInterval(() => { const g = window.GAME; if (g && g.scene === 'title') GEV_SEEN.clear(); }, 1000);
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
  // (LAG REPORT XFVKAU, 2026-12-07: a grade with no edge and no shade (the Frozen Abyss) is one flat colour: drawn as a flat fill,
  // so the multiply reads no picture over the whole screen each frame. Same pixels)
  B.flat = !C.edge && !C.low ? zmRgb(C.mid) : null;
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
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = k * C.a * (1 - 0.45 * nk);
  if (B.flat) { ctx.fillStyle = B.flat; ctx.fillRect(0, 0, B.mul.width, B.mul.height); } else ctx.drawImage(B.mul, 0, 0);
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
  // TEXT STYLED LIKE PIXEL ART (2026-11-30): the words' extra stroke (game px; 0 since the thinner edge), their hard edge and
  // its shadow
  bold: 0, edge: 'rgba(2,6,20,0.92)', edgeShadow: 'rgba(0,0,0,0.6)',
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
  const orb = /^[\x20-\x5D\x5F-\x7E -ÿŒœŠšŸŽž–—‘’“”•…]*$/.test(up);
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
  if (!LAG.frames) { let e = false; try { e = (localStorage.getItem('zch_rifterr') || '[]').length > 2; } catch (x) {} if (e) return 'A raid error was kept · press to send'; }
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
  const B = LAG.by[LAG.key] || (LAG.by[LAG.key] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0, wk: 0, holes: 0 });
  const Z = LAG.zones[LAG.zone] || (LAG.zones[LAG.zone] = { f: 0, ms: 0, h: 0, h60: 0, worst: 0, wk: 0, holes: 0 });
  // (2026-12-02, after report HF5FUT: the game's own frame() work and the black holes drawn, per place, so a report tells whether a
  // slow place is the game's work or the phone's drawing)
  const hd = typeof CAVE_DRAWN === 'object' ? CAVE_DRAWN.n : 0;
  for (const C of [B, Z]) { C.ms += gap; if (LAG.drew) { C.f++; C.wk = (C.wk || 0) + work; C.holes = (C.holes || 0) + hd; } }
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
  const fps = C => (C.ms ? +(C.f * 1000 / C.ms).toFixed(1) : 0), round = O => { const o = {}; for (const k in O) { const C = O[k]; o[k] = { f: C.f, ms: Math.round(C.ms), h: C.h, h60: C.h60, wk: C.f ? +((C.wk || 0) / C.f).toFixed(1) : 0, holes: C.f ? +((C.holes || 0) / C.f).toFixed(1) : 0, worst: C.worst, fps: fps(C) }; } return o; };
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
  // (2026-11-30, after report YUF3UZ: the ground painter's steps of each kind, world.js BG_TUNE: [size now, steps, slowest ms], so
  // a long idle job can be traced to the step behind it)
  try { if (typeof BG_TUNE !== 'undefined') { rep.bgTune = {}; for (const k in BG_TUNE.s) { const s = BG_TUNE.s[k]; rep.bgTune[k] = [s.n, s.steps, +s.worst.toFixed(1)]; } } } catch (e) {}
  // (2026-11-30: the errors the rift guard caught in a raid, the tower or a rift (riftguard.js), so a player's black screen can be traced)
  try { const E = JSON.parse(localStorage.getItem('zch_rifterr') || '[]'); if (E.length) rep.riftErr = E; } catch (e) {}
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
  // (a caught raid or tower error is worth sending even with nothing recorded: riftguard.js)
  let riftErr = false; try { riftErr = (localStorage.getItem('zch_rifterr') || '[]').length > 2; } catch (e) {}
  if (!LAG.frames && !riftErr) return G.toast(SET.lagRec ? 'Play a little first: nothing is recorded yet' : 'Turn LAG REPORT on and play a little first', '#ffc8b0');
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
// said with the phone's own buttons (touch.js: ATTACK, DASH, BLOCK, LAYER, TALK, POTION, BAG, MAP, MEALS, MORE and its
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
    [/\bhold V\b/g, 'hold LAYER'],
    [/\bHold V\b/g, 'Hold LAYER'],
    [/\bQ ?\/ ?E ?\/ ?R\b/g, 'the spell buttons'],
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
// ==== js/autosell.js ====
'use strict';
// AUTO-SELL (2026-12-03; the user: "add auto sell gear but have option up to what rarity same cards", then "begin").
// Gear and cards found as loot (dropped on the ground, or loot from a co-op friend) at or below the rank you pick are sold the
// moment you pick them up, for the same gold as selling them yourself (home.js sellGear / sellCard). One setting for gear and
// one for cards, per hero (pr.autoSell): OFF, or F up to SSS. SSS+ is never sold this way.
// Never sold: one-of-a-kind rewards (d.force), LEVEL cards, fusions, skill and arcana cards, a card of a kind you don't own yet
// (while that tick is on), set pieces (while that tick is on), socketed gear and any piece that would be an upgrade for you. Mail, quest rewards,
// summons, trades and market buys are not loot and are never sold. Cards and gear you already hold are never touched.
// Where: P or the gold "AUTO" chip (top right of the CHARACTER page) on the BAG and CARDS pages of the inventory, and P in Storage at home.
// What was sold: a quiet line in the log ("Auto-sold [C] Iron Helm · +136 G"), today's tally in the panel, and SEE SOLD (X)
// lists each one (kept until the day ends, newest first).
// CARDS PAY SOULS (2026-12-07, the user's list item 4, "what you think is best"): an auto-sold card is melted, not sold: it pays the
// Souls melting it at the Big Summon would (bigsummon.js SOUL.per by rank), so spares feed summon coins. Gear still sells for gold.
const AS = { ui: null, top: 8, keep: 150, B: { x: 100, y: 64, w: 440, h: 272 }, chip: { x: 528, y: 62, w: 58, h: 15 }, loot: 0 };
function asState(pr) {
  const S = pr.autoSell || (pr.autoSell = { gear: -1, card: -1, keepNew: true, keepSet: true });
  const d = dayNo();
  if (S.day !== d) { S.day = d; S.sold = []; S.ng = 0; S.nc = 0; S.gold = 0; S.souls = 0; }
  return S;
}
// a card of this kind is already yours (in the bag or in Storage at home)
const asOwnKind = (pr, sp) => (pr.cards || []).some(c => c && c.sp === sp) || ((pr.storage || {}).cards || []).some(c => c && c.sp === sp);
const asOwnCount = (pr, sp) => (pr.cards || []).filter(c => c && c.sp === sp).length + ((pr.storage || {}).cards || []).filter(c => c && c.sp === sp).length;
// would this pickup be sold? (d: the pickup; loot: it came from the ground or a co-op friend)
function asWouldSell(game, d) {
  const pr = game.profile; if (!pr || !d || d.force || !d.item) return false;
  const S = asState(pr), it = d.item, t = it.tier | 0;
  if (d.kind === 'gear') {
    if (S.gear < 0 || t > Math.min(S.gear, AS.top)) return false;
    if ((it.set && S.keepSet !== false) || it.sock || typeof isUpgrade !== 'function' || isUpgrade(pr, it)) return false;
    return typeof sellGear === 'function';
  }
  if (d.kind === 'card') {
    if (S.card < 0 || t > Math.min(S.card, AS.top)) return false;
    if (it.hl || it.fusion || !it.sp || !SPECIES[it.sp] || SPECIES[it.sp].chef || SPECIES[it.sp].arcana) return false;
    if (S.keepNew !== false && !asOwnKind(pr, it.sp)) return false;
    return typeof sellCard === 'function';
  }
  return false;
}
// the Souls a card melts into at the Big Summon (bigsummon.js SOUL.per, by rank)
const asSouls = it => (typeof SOUL !== 'undefined' && SOUL.per[Math.min(SOUL.per.length - 1, it.tier | 0)]) || 1;
function asSell(game, d) {
  const pr = game.profile, S = asState(pr), it = d.item, card = d.kind === 'card';
  const name = card ? `${cardName(it)} card` : it.name;
  const g = card ? asSouls(it) : sellGear(it), pay = card ? `+${g} Souls` : `+${g} G`;
  if (card) { pr.souls = (pr.souls || 0) + g; S.nc++; S.souls = (S.souls || 0) + g; }
  else { pr.gold = (pr.gold || 0) + g; S.ng++; S.gold += g; }
  S.sold.unshift({ k: card ? 'c' : 'g', n: name, t: it.tier | 0, g, s: card ? 1 : 0, at: Date.now(), i: card ? null : it.icon, sp: card ? it.sp : null, more: card ? asOwnCount(pr, it.sp) : 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Auto-${card ? 'melted' : 'sold'} [${RANKS[it.tier | 0]}] ${name} · ${pay}`, card ? '#7ad8b0' : '#e8d8a8');
  if (!card && it.icon != null) logIcon(game, it.icon);
  game.save();
}
// the pickup: loot is what lies on the ground (world.js) or comes from a co-op friend (net.js netRewards, netplay.js's roll)
{
  const pk = GAME.pickup;
  GAME.pickup = function (d, ...r) {
    try {
      const w = this.world, loot = AS.loot > 0 || !!(w && Array.isArray(w.drops) && w.drops.includes(d));
      if (loot && asWouldSell(this, d)) { asSell(this, d); return; }
    } catch (e) { console.warn('autosell', e); }
    return pk.call(this, d, ...r);
  };
}
if (typeof netRewards === 'function') { const base = netRewards; netRewards = (...a) => { AS.loot++; try { return base(...a); } finally { AS.loot--; } }; }
if (typeof netRollTick === 'function') { const base = netRollTick; netRollTick = (...a) => { AS.loot++; try { return base(...a); } finally { AS.loot--; } }; }

// ---------------------------------------------------------------- the panel
const asOpen = game => { AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0 }; };
const asRankX = t => AS.B.x + 96 + 34 + t * 26;
const asRowY = i => AS.B.y + 56 + i * 30;
const asTally = S => `Today: ${S.ng} gear +${S.gold.toLocaleString('en-US')} G · ${S.nc} cards +${(S.souls || 0).toLocaleString('en-US')} Souls`;
const asBtn = i => ({ x: VW / 2 - 104 + i * 110, y: AS.B.y + AS.B.h - 42, w: 98, h: 18 });
const asIn = (R, x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
const asSoldRows = (S, tab) => S.sold.filter(e => !tab || (tab === 1 ? e.k === 'g' : e.k === 'c')).map(e => {
  const d = new Date(e.at), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { icon: e.k === 'g' ? e.i : null, card: e.k === 'c' && e.sp ? { sp: e.sp, tier: e.t } : null, name: `[${RANKS[e.t]}] ${e.n}${e.k === 'c' && e.more ? `  (${e.more} kept)` : ''}`, col: rankColor(e.t, 0), right: `${hm}   +${e.g}${e.s ? ' Souls' : ' G'}` };
});
// true while the panel is up (the screen under it then gets no input)
function asUpdate(game) {
  const U = AS.ui; if (!U) return false;
  if (game.menu !== U.menu || !game.profile) { AS.ui = null; return false; }
  U.idle = 0;
  const pr = game.profile, S = asState(pr);
  const eat = () => { pressed.clear(); if (typeof typed !== 'undefined') typed.length = 0; mouse.click = false; };
  if (performance.now() - U.at < 150) { eat(); return true; }   // (the press or tap that opened it never answers it)
  if (U.sold) {
    const m = U.sold, rows = asSoldRows(S, m.tab), nav = panelNav(m, rows.length, 3);
    if (nav.back || hit('KeyX', 'KeyP')) U.sold = null;
    eat(); return true;
  }
  const k = navInput(), close = () => { AS.ui = null; game.save(); };
  let done = false;
  if (k.back || hit('KeyP')) done = true;
  else if (hit('KeyX')) U.sold = { tab: 0, cur: 0, scroll: 0 };
  else if (k.u) U.sel = U.sel >= 2 ? 1 : Math.max(0, U.sel - 1);
  else if (k.d) U.sel = U.sel < 2 ? U.sel + 1 : U.sel;
  else if ((k.l || k.r) && U.sel >= 2) U.sel = U.sel === 2 ? 3 : 2;
  else if ((k.l || k.r) && U.sel < 2) { const key = U.sel ? 'card' : 'gear'; S[key] = clamp((S[key] | 0) + (k.r ? 1 : -1), -1, AS.top); }
  else if (k.ok && U.sel === 2) S.keepNew = S.keepNew === false;
  else if (k.ok && U.sel === 3) S.keepSet = S.keepSet === false;
  else if (k.ok) done = true;
  else if (mouse.click) {
    const mx = mouse.x, my = mouse.y;
    for (let i = 0; i < 2; i++) {
      const y = asRowY(i);
      if (asIn({ x: AS.B.x + 96, y, w: 30, h: 18 }, mx, my)) { S[i ? 'card' : 'gear'] = -1; U.sel = i; }
      for (let t = 0; t <= AS.top; t++) if (asIn({ x: asRankX(t), y, w: 23, h: 18 }, mx, my)) { S[i ? 'card' : 'gear'] = t; U.sel = i; }
    }
    if (asIn({ x: AS.B.x + 20, y: AS.B.y + 116, w: 210, h: 20 }, mx, my)) { S.keepNew = S.keepNew === false; U.sel = 2; }
    else if (asIn({ x: AS.B.x + 270, y: AS.B.y + 116, w: 150, h: 20 }, mx, my)) { S.keepSet = S.keepSet === false; U.sel = 3; }
    else if (asIn(asBtn(0), mx, my)) done = true;
    else if (asIn(asBtn(1), mx, my)) U.sold = { tab: 0, cur: 0, scroll: 0 };
    else if (!asIn(AS.B, mx, my)) done = true;
  }
  eat();
  if (done) close();
  return true;
}
function asDraw(now) {
  const U = AS.ui, g = window.GAME; if (!U) return;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it closes)
  if (!g || g.menu !== U.menu || !g.profile || ++U.idle > 4) { AS.ui = null; return; }
  const pr = g.profile, S = asState(pr);
  if (U.sold) {
    const m = U.sold, rows = asSoldRows(S, m.tab);
    panelMenu(m, { title: 'AUTO-SOLD TODAY', tabs: [`ALL ${S.ng + S.nc}`, `GEAR ${S.ng}`, `CARDS ${S.nc}`], rows, empty: 'Nothing was auto-sold today.',
      info: asTally(S), keys: '←→ tab · ↑↓ scroll · Esc or X: back' }, now);
    return;
  }
  const B = AS.B;
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle('AUTO-SELL', VW / 2, B.y + 24, 13, now);
  petInk('Found loot at or below the rank you pick goes at once: gear for gold, cards melt into Souls.', VW / 2, B.y + 42, '#e8dcc0', 7.5, 'center');
  const row = (label, val, i) => {
    const y = asRowY(i), on = U.sel === i, x0 = B.x + 96, off = val < 0;
    petInk(label, B.x + 24, y + 9, on ? '#ffe9a8' : '#e8dcc0', 9, 'left');
    ctx.fillStyle = off ? '#5a4630' : '#24180f'; rrect(ctx, x0, y, 30, 18, 4); ctx.fill();
    ctx.strokeStyle = off ? '#ffd860' : 'rgba(200,170,110,0.35)'; ctx.lineWidth = 1; rrect(ctx, x0, y, 30, 18, 4); ctx.stroke();
    petInk('OFF', x0 + 15, y + 9.5, off ? '#ffe9a8' : '#a89880', 7.5, 'center');
    for (let t = 0; t <= AS.top; t++) {
      const x = asRankX(t), lit = t <= val, col = rankColor(t, 0);
      ctx.fillStyle = lit ? hexA(col, 0.32) : '#1c130c'; rrect(ctx, x, y, 23, 18, 4); ctx.fill();
      ctx.strokeStyle = t === val ? '#ffd860' : lit ? hexA(col, 0.8) : 'rgba(200,170,110,0.25)'; ctx.lineWidth = t === val ? 2 : 1; rrect(ctx, x, y, 23, 18, 4); ctx.stroke();
      petInk(RANKS[t], x + 11.5, y + 9.5, lit ? col : '#8a7a66', 7.5, 'center');
    }
    petInk(off ? 'keeps all' : `${i ? 'melts' : 'sells'} ${RANKS[0]}–${RANKS[val]}`, asRankX(AS.top + 1) + 2, y + 9.5, off ? '#a89880' : '#ffd27a', 7, 'left');
    if (on) { ctx.strokeStyle = 'rgba(255,216,96,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x + 16, y - 4, B.w - 32, 26, 5); ctx.stroke(); }
  };
  row('GEAR', S.gear, 0); row('CARDS', S.card, 1);
  const ty = B.y + 120;
  const tick = (x, on, sel, label) => {
    ctx.fillStyle = sel ? '#5a4630' : '#24180f'; rrect(ctx, x, ty, 12, 12, 3); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x, ty, 12, 12, 3); ctx.stroke();
    if (on) petInk('✓', x + 6, ty + 6.5, '#8fffd0', 8, 'center');
    petInk(label, x + 18, ty + 6.5, sel ? '#ffe9a8' : '#f0e6d2', 7.5, 'left');
  };
  tick(B.x + 24, S.keepNew !== false, U.sel === 2, "Keep a card kind I don't own yet");
  tick(B.x + 274, S.keepSet !== false, U.sel === 3, 'Keep set pieces');
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, B.x + 20, B.y + 140, B.w - 40, 58, 4); ctx.fill();
  petInk('NEVER SOLD', B.x + 28, B.y + 150, '#8fffd0', 7.5, 'left');
  ['• anything you already carry: worn, locked (L), in your deck or in Storage',
    '• LEVEL cards, fusions, skill cards, socketed gear, an upgrade for you, SSS+',
    '• one-of-a-kind rewards, quest rewards, summons, mail, trades, market buys'].forEach((s, i) => petInk(s, B.x + 28, B.y + 163 + i * 11, '#e8dcc0', 7, 'left'));
  petInk(`Today: ${asTally(S).slice(7)}`, B.x + 24, B.y + 212, '#ffd23f', 8, 'left');
  petInk('SEE SOLD lists each one', B.x + B.w - 24, B.y + 212, '#c9c1a8', 7, 'right');
  popupButton(Object.assign(asBtn(0), { label: 'DONE [Esc]', primary: true, col: '#ffd27a' }), now);
  popupButton(Object.assign(asBtn(1), { label: 'SEE SOLD [X]', col: '#c8d0de' }), now);
  petInk('↑↓ row · ←→ rank · Enter tick · P or Esc close', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
}
// the panel draws over every menu, under the toasts
{ const base = drawToasts; drawToasts = (dt, ...a) => { try { asDraw(performance.now()); } catch (e) { console.warn('autosell', e); AS.ui = null; } return base(dt, ...a); }; }

// ---------------------------------------------------------------- the way in: the chip on the BAG and CARDS pages, P there and in Storage
const asChipOn = m => m && m.type === 'inv' && m.open == null && !m.picker && !m.circuit && m.fillSlot == null && !m.placeCard && ((m.tab === 'bag' && m.slotFilter !== 'goods') || m.tab === 'cards');
// (top right of the CHARACTER page, beside its title: the same spot on both pages, clear of the left page's long titles)
const asChipRect = () => AS.chip;
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => {
    if (asUpdate(game)) return;
    if (asChipOn(m) && !m.findOn) {
      const R = asChipRect(m);
      if (hit('KeyP') || clicked(R.x, R.y, R.w, R.h)) { consume('KeyP'); m.confirm = null; asOpen(game); return; }
    }
    return base(game, m, ...a);
  };
  const draw = drawInventory;
  drawInventory = (game, m, now, ...a) => {
    const r = draw(game, m, now, ...a);
    if (asChipOn(m) && game.profile) {
      const S = asState(game.profile), v = m.tab === 'cards' ? S.card : S.gear, R = asChipRect(m), on = v >= 0;
      const hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
      ctx.save();
      ctx.fillStyle = hov ? '#5a4630' : '#3a2618'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
      ctx.strokeStyle = on ? '#ffd860' : 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.stroke();
      if (on) { petInk('AUTO ≤', R.x + 6, R.y + 8, '#ffe9a8', 7, 'left'); petInk(RANKS[v], R.x + R.w - 10, R.y + 8, rankColor(v, 0), 8, 'center'); }
      else petInk('AUTO: OFF', R.x + R.w / 2, R.y + 8, '#c9c1a8', 7, 'center');
      ctx.restore();
    }
    return r;
  };
}
if (typeof updateStorage === 'function') {
  const base = updateStorage;
  updateStorage = (game, m, ...a) => {
    if (asUpdate(game)) return;
    if (!m.findOn && hit('KeyP')) { consume('KeyP'); m.confirm = null; asOpen(game); return; }
    return base(game, m, ...a);
  };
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
// ==== js/navrepeat.js ====
'use strict';
// HOLD TO SCROLL (2026-11-30, the user: "Unable to just scroll through with holding up or down", then BUILD IT). Every input turned a
// key into one press: the keyboard dropped the browser's repeats (core.js keydown: a key already down adds no press), the gamepad and
// the touch stick press once and then only hold (gamepad.js padPress, touch.js setDirs), and menus read presses (ui.js navInput, hit).
// Now, while a menu is open, a direction held down presses again on its own: first after NAVREP.wait, then every NAVREP.step, a little
// faster once held past NAVREP.fast. It works at the input itself (the presses are added just after a frame's input is cleared, for
// the next frame), so every list, grid and menu in the game scrolls this way, from the keyboard, a gamepad or the touch stick alike.
// Not over a talk box (up and down do nothing there), and never in the world, where a held direction walks.
const NAVREP = { wait: 380, step: 95, fast: 1600, fastStep: 55,
  dirs: [['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']], held: null, t0: 0, next: 0 };
function navRepeatTick() {
  const G = window.GAME, m = G && G.menu, now = performance.now();
  if (!m || m.type === 'dialog') { NAVREP.held = null; NAVREP.menu = null; return; }
  // the one direction held (the first found), by the key that is down
  let code = null;
  for (const pair of NAVREP.dirs) { const k = pair.find(c => keys.has(c)); if (k) { code = k; break; } }
  // (a key already held when the menu opened, from walking, never repeats until it is let go)
  if (m !== NAVREP.menu) { NAVREP.menu = m; NAVREP.held = code; NAVREP.next = Infinity; return; }
  if (code !== NAVREP.held) { NAVREP.held = code; NAVREP.t0 = now; NAVREP.next = now + NAVREP.wait; return; }
  if (!code || now < NAVREP.next) return;
  pressed.add(code);
  NAVREP.next = now + (now - NAVREP.t0 > NAVREP.fast ? NAVREP.fastStep : NAVREP.step);
}
{ const base = endFrameInput; endFrameInput = (...a) => { const r = base(...a); try { navRepeatTick(); } catch (e) {} return r; }; }

;
// ==== js/homeroad.js ====
'use strict';
// THE ROAD HOME (2026-11-30, the user's list, then BUILD IT):
//   2 "All menus are shown with out unlocking in the hub just show what lvl they need to be": TRAINING was taken off the hub until
//     Lv 3 (endgaterows.js); now it stays on the hub, dimmed with its level like SUMMON and RANKED (pvp.js hubTile draws the
//     'LOCKED · OPENS AT Lv N' plate), and choosing it says when it opens (unlocks.js HUB_LOCK).
//   3 "Easier menu for back home": going home took the bag, its HOME tab, then a row. The pause menu (Esc, or ☰ Menu) now has
//     GO HOME right under RESUME: one choice, straight to your house (your home point, towns.js), as the bag's HOME did.
//   4 "Better travel menu": TRAVEL was one long list of about 21 rows, eight at a time, a third of them places not found yet, in
//     an odd order, with no way to see where you were. It is now a wide window: on the left the road in the order you walk it,
//     each zone a heading with how many of its stops you have found and only the found ones listed (area 5, area 10, the far
//     end, then the town past it); on the right the chosen place: what is there, who waits there and a big TRAVEL button. The
//     cursor starts on your farthest stop when you are at home, else on Hearthvale; where you stand is marked YOU ARE HERE. The
//     mouse wheel scrolls, a held direction scrolls (navrepeat.js), a tap picks and a second tap (or the button) travels.
const TRAVELW = { x: 34, y: 24, w: 572, h: 312, rowH: 21, rows: 11, listW: 352,
  townAfter: { 0: [0], 1: [1], 2: [2], 3: [], 4: [4, 3] } };   // (the outpost towns past each zone, OUTPOSTS index: worldgen.js seq)

// ---------------------------------------------------------------- 2. TRAINING on the hub, dimmed with its level
if (typeof HUB_LOCK === 'object' && typeof UNLOCK_BY === 'object' && UNLOCK_BY.training) HUB_LOCK.training = 'training';
if (typeof ROW_GATE === 'object' && ROW_GATE.hub) delete ROW_GATE.hub.training;

// ---------------------------------------------------------------- 3. GO HOME in the pause menu
{
  const row = { id: 'home', title: 'GO HOME', sub: 'Teleport to your house', col: '#9fe8ff' };
  const put = L => { if (!L || L.some(o => o.id === 'home')) return; const i = L.findIndex(o => o.id === 'resume'); L.splice(i + 1, 0, row); };
  put(PAUSE_OPTS); if (typeof ROW_FULL === 'object') put(ROW_FULL.pause);
  // (RETURN TO MAIN MENU had the house too: it takes the arena's crossed swords now, so the two never look alike)
  if (typeof PAUSE_ICONS === 'object') { PAUSE_ICONS.home = '⌂'; PAUSE_ICONS.hub = '⚔'; }
  const base = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.findIndex(o => o.id === 'home');
    if (i >= 0) {
      // the row's own line names the place
      PAUSE_OPTS[i].sub = `Teleport to your house in ${typeof homePlace === 'function' ? homePlace(game.profile) : 'Hearthvale'}`;
      const B = PAUSE_BTN(i), onIt = m.cur === i, w = game.world, inside = w && (w.cave || w.rift);
      const go = (onIt && hit(...KEYS_OK)) || (onIt && clicked(B.x, B.y, B.w, B.h));
      if (go) {
        consume(...KEYS_OK); mouse.click = false;
        // (leaving a black hole or a rift forfeits it: asked once, as RETURN TO MAIN MENU does)
        if (inside && m.confirm !== 'home') { m.confirm = 'home'; return; }
        if (typeof teleportHome === 'function') teleportHome(game);
        return;
      }
    }
    return base(game, m, dt);
  };
}

// ---------------------------------------------------------------- 4. TRAVEL
const roadWorld = game => (game.world && game.world.overworld ? game.world : game.outside) || null;
// the road as rows: { head } for a zone, { dest, ... } for a place you can go
function roadRows(game) {
  const pr = game.profile, w = roadWorld(game), stones = w && typeof midStones === 'function' ? midStones(w) : [];
  const safe = pr.safePts || {}, town = pr.townStones || {}, tps = pr.travelPts || {}, out = [];
  out.push({ key: 'home', draw: HOUSE_ROW, name: 'Hearthvale', sub: 'Your front door', dest: null, col: '#ffe9a8',
    about: ['Home: your house, the farm, the shops,', 'the Card Hall and the Soul Altar.', 'You arrive at your front door.'] });
  ZONES.forEach((Z, z) => {
    const col = SAFE_COLS[z % 6], mine = stones.filter(S => S.z === z).sort((a, b) => a.k - b.k), places = [];
    for (const S of mine) {
      const G = GODDESSES[S.gi] || ['the goddess', ''];
      if (tps[S.key]) places.push({ key: 'm' + S.key, icon: ITEM2_BASE + 940, gi: S.gi, name: `Travel Point · area ${S.k + 1}`, sub: `${G[0]} waits beside it`, dest: { mid: S.key }, col: TP.col,
        about: [`${G[0]}, ${G[1]}, stands beside it.`, 'She heals you, keeps a free blessing for you', 'each day, and sells a weapon of her own.'] });
    }
    if (safe[z]) places.push({ key: 's' + z, icon: ITEM2_BASE + 940, name: 'Safe Point · the far end', sub: Z.desc, dest: { z }, col,
      about: [`The far west end of the ${Z.name}.`, 'Monsters keep away from its light.'] });
    for (const i of TRAVELW.townAfter[z] || []) {
      const O = OUTPOSTS[i]; if (!O || !town[O.i]) continue;
      places.push({ key: 't' + O.i, icon: ITEM2_BASE + 941, name: `${O.name} · Waystone`, sub: ownsTownHome(pr, O.i) ? 'Your house and its farm' : `A house for sale · ${fmtG(O.price)}`, dest: { town: O.i }, col: '#ffd27a',
        about: [OUTPOST_TOWNS[O.i].sub || 'A town on the road west.', ownsTownHome(pr, O.i) ? 'Your house and farm are here.' : `Its house is for sale: ${fmtG(O.price)}.`] });
    }
    const total = mine.length + 1 + (TRAVELW.townAfter[z] || []).length, found = places.length;
    out.push({ head: true, name: Z.name, col, found, total, reached: found > 0 });
    out.push(...places);
    if (found && found < total) out.push({ note: true, name: `${total - found} more to find in the ${Z.name}` });
  });
  return out;
}
// which stop the hero stands at now (within 90 px), by row key
function roadHere(game) {
  const w = roadWorld(game), p = w && w.player; if (!p || !w.overworld) return null;
  if (game.world && game.world.interior) return null;
  if (typeof inTown === 'function' && inTown(p.x)) return 'home';
  for (const S of (typeof midStones === 'function' ? midStones(w) : [])) if (Math.hypot(S.x - p.x, S.y - p.y) < 90) return 'm' + S.key;
  for (const S of safePoints(w)) if (S && Math.hypot(S.x - p.x, S.y - p.y) < 90) return 's' + S.z;
  for (const H of homeStones(w)) if (H.town != null && Math.hypot(H.x - p.x, H.y - p.y) < 90) return 't' + H.town;
  return null;
}
const roadPicks = rows => rows.map((r, i) => (r.head || r.note ? -1 : i)).filter(i => i >= 0);
travelMenu = () => ({ type: 'travel', cur: -1, scroll: 0, here: undefined });
function roadStart(game, m, rows) {
  m.here = roadHere(game);
  const picks = roadPicks(rows), hi = rows.findIndex(r => r.key === m.here);
  // at home: the farthest stop found; anywhere else: Hearthvale
  m.cur = m.here === 'home' || hi === 0 ? picks[picks.length - 1] : picks[0];
  if (m.cur == null) m.cur = 0;
}
const roadRowY = k => TRAVELW.y + 40 + k * TRAVELW.rowH;
const TRAVELW_GO = () => ({ x: TRAVELW.x + TRAVELW.listW + 40, y: TRAVELW.y + TRAVELW.h - 50, w: TRAVELW.w - TRAVELW.listW - 60, h: 24 });
function roadGo(game, m, rows) {
  const r = rows[m.cur]; if (!r || r.head || r.note) return;
  if (m.here === r.key) { game.toast('You are already here', '#c9c1a8'); return; }
  if (leadingBlocks(game)) return;
  game.closeMenu(); travelTo(game, r.dest);
}
updateTravel = (game, m) => {
  const rows = roadRows(game), picks = roadPicks(rows);
  if (m.cur < 0 || m.here === undefined) roadStart(game, m, rows);
  const k = navInput(), at = Math.max(0, picks.indexOf(m.cur));
  if (k.back) { game.closeMenu(); return; }
  if (k.u) m.cur = picks[Math.max(0, at - 1)];
  if (k.d) m.cur = picks[Math.min(picks.length - 1, at + 1)];
  if (picks.indexOf(m.cur) < 0) m.cur = picks[0] || 0;
  // keep the chosen row in view (with its zone's heading when it is the first under it); the wheel scrolls freely
  if (k.u || k.d) { const top = rows[m.cur - 1] && rows[m.cur - 1].head ? m.cur - 1 : m.cur; if (top < m.scroll) m.scroll = top; if (m.cur >= m.scroll + TRAVELW.rows) m.scroll = m.cur - TRAVELW.rows + 1; }
  if (mouse.wheel) { m.scroll += Math.sign(mouse.wheel) * 2; mouse.wheel = 0; }
  m.scroll = clamp(m.scroll, 0, Math.max(0, rows.length - TRAVELW.rows));
  let ok = k.ok;
  for (let j = 0; j < TRAVELW.rows; j++) {
    const i = m.scroll + j, r = rows[i]; if (!r || r.head || r.note) continue;
    if (clicked(TRAVELW.x + 14, roadRowY(j), TRAVELW.listW - 8, TRAVELW.rowH - 2)) { mouse.click = false; if (m.cur === i) ok = true; m.cur = i; }
  }
  if (btnHit(TRAVELW_GO())) { mouse.click = false; ok = true; }
  if (ok) roadGo(game, m, rows);
};
drawTravel = (game, m, now) => {
  const rows = roadRows(game); if (m.cur < 0 || m.here === undefined) roadStart(game, m, rows);
  ctx.fillStyle = 'rgba(14,8,4,0.7)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(TRAVELW.x, TRAVELW.y, TRAVELW.w, TRAVELW.h);
  goldText('TRAVEL', VW / 2, TRAVELW.y + 17, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  const lx = TRAVELW.x + 14, lw = TRAVELW.listW - 8;
  for (let j = 0; j < TRAVELW.rows; j++) {
    const i = m.scroll + j, r = rows[i]; if (!r) break;
    const y = roadRowY(j), h = TRAVELW.rowH - 2, cy = y + h / 2;
    if (r.head) {
      // a zone's heading: its name in its colour, a rule, and how many of its stops are found
      text(r.name.toUpperCase(), lx + 4, cy + 1, r.reached ? r.col : '#8a826e', 8.5, 'left');
      const tag = r.reached ? `${r.found} of ${r.total} found` : 'not reached yet', tw = textW(tag, 7.5);
      ctx.fillStyle = r.reached ? hexA(r.col, 0.45) : 'rgba(140,130,110,0.35)'; ctx.fillRect(lx + 10 + textW(r.name.toUpperCase(), 8.5), cy + 1, lw - 26 - textW(r.name.toUpperCase(), 8.5) - tw, 1);
      text(tag, lx + lw - 4, cy + 1, r.reached ? '#e8e2cf' : '#a89f88', 7.5, 'right');
      continue;
    }
    if (r.note) { text(`· ${r.name}`, lx + 26, cy, '#b8ae96', 7, 'left'); continue; }
    const sel = i === m.cur, here = r.key === m.here;
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.2)' : j % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.24)'; rrect(ctx, lx, y, lw, h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, lx + 0.5, y + 0.5, lw - 1, h - 1, 4); ctx.stroke(); }
    // (a travel point shows its goddess's card, goddessvisit.js)
    if (r.gi != null && typeof goddessCardFace === 'function') { ctx.save(); ctx.translate(lx + 13, cy); ctx.scale(0.44, 0.44); goddessCardFace(r.gi, 28, 39, now, true); ctx.restore(); }
    else if (r.draw) r.draw(lx + 13, cy); else if (r.icon != null) iconCentered('items', r.icon, lx + 13, cy, 15);
    text(r.name, lx + 26, cy - 4, sel ? '#ffe9a8' : r.col || '#f4ecd8', 8, 'left');
    let sub = r.sub || ''; while (sub.length > 8 && textW(sub, 7) > lw - 90) sub = sub.slice(0, -2) + '…';
    text(sub, lx + 26, cy + 5, '#d8cfb8', 7, 'left');
    if (here) { const s = 'YOU ARE HERE', tw = textW(s, 7) + 10; ctx.fillStyle = 'rgba(40,90,60,0.9)'; rrect(ctx, lx + lw - tw - 4, cy - 6, tw, 12, 5); ctx.fill(); text(s, lx + lw - 4 - tw / 2, cy + 0.5, '#bfffd0', 7); }
  }
  // the scroll bar
  if (rows.length > TRAVELW.rows) {
    const bx = TRAVELW.x + TRAVELW.listW + 10, by = roadRowY(0), bh = TRAVELW.rows * TRAVELW.rowH - 2, th = Math.max(16, bh * TRAVELW.rows / rows.length), ty = by + (bh - th) * m.scroll / Math.max(1, rows.length - TRAVELW.rows);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, bx, by, 4, bh, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.7)'; rrect(ctx, bx, ty, 4, th, 2); ctx.fill();
  }
  // the chosen place
  const r = rows[m.cur], px = TRAVELW.x + TRAVELW.listW + 26, pw = TRAVELW.w - TRAVELW.listW - 40, py = roadRowY(0);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, px, py, pw, TRAVELW.h - 64, 6); ctx.fill();
  if (r && !r.head && !r.note) {
    const cx = px + pw / 2;
    if (r.gi != null && typeof goddessCardFace === 'function') { ctx.save(); ctx.translate(cx, py + 24); ctx.scale(0.95, 0.95); goddessCardFace(r.gi, 28, 39, now, true); ctx.restore(); }
    else if (r.draw) { ctx.save(); ctx.translate(cx, py + 26); ctx.scale(1.6, 1.6); r.draw(0, 0); ctx.restore(); } else if (r.icon != null) iconCentered('items', r.icon, cx, py + 26, 30);
    const zone = r.key === 'home' ? 'Hearthvale' : (rows.slice(0, m.cur).reverse().find(q => q.head) || {}).name || '';
    hubWrap(r.name, 9.5, pw - 16, 2).forEach((s, i) => text(s, cx, py + 54 + i * 12, '#ffe9a8', 9.5));
    if (zone && r.key !== 'home') text(zone, cx, py + 80, '#bfe6ff', 7.5);
    (r.about || []).forEach((s, i) => text(s, cx, py + 98 + i * 11, '#e8e2cf', 7.5));
    if (r.key === m.here) text('You are here now.', cx, py + 98 + (r.about || []).length * 11 + 6, '#bfffd0', 7.5);
    popupButton({ ...TRAVELW_GO(), label: m.here === r.key ? 'YOU ARE HERE' : 'TRAVEL  ▸', primary: m.here !== r.key, col: '#ffd27a' }, now);
  }
  text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'Tap a place to choose it · tap it again or TRAVEL to go' : '↑↓ choose (hold to scroll) · wheel: scroll · Enter or click again: travel · Esc: close', VW / 2, TRAVELW.y + TRAVELW.h - 12, '#c9c1a8', 7);
};

;
// ==== js/goddessvisit.js ====
'use strict';
// THE GODDESSES' CARDS AND THEIR DAILY BLESSING (2026-11-30, the user: "Goddess cards arnt at the travel points" and "Give people
// more of a reason to visit the goddess", then BUILD IT).
//   6 Every travel point floated the plain card back. Now its card is the goddess's own: her picture on a card washed in her colour
//     with a gold rim (safepoints.js drawWaystone's face, travelpoints.js). And the first time you speak to each goddess she gives
//     you her card (Seraphine's, the goddess art's own card, nz081), at the rank of her lands: twelve to collect along the road.
//   7 The only reason to come back was paying for her gifts. Now the first goddess you speak to each day gives her blessing for
//     free: you are healed in full and her favour gives +10% EXP until the day ends; and every different goddess you visit that day
//     (up to three) gives 1 summon coin. Her screen shows what today's visits have given.
// Saved: pr.gdCards = { stop key: 1 } (her card given), pr.gdDay = { day, seen: [stop keys] } (today's visits).
const GDV = { card: 'nz081', favour: 0.1, coins: 1, coinMax: 3 };
const gdvToday = pr => { const d = dayNo(); if (!pr.gdDay || pr.gdDay.day !== d) pr.gdDay = { day: d, seen: [] }; return pr.gdDay; };
const gdvTotal = w => (w && typeof midStones === 'function' ? midStones(w).length : 10);
const gdvFavour = pr => !!(pr && pr.gdDay && pr.gdDay.day === dayNo() && pr.gdDay.seen.length);

// ---------------------------------------------------------------- 6. her card, floating at the travel point
function goddessCardFace(gi, W, H, now, lit) {
  const [r, g, b] = typeof gdHue === 'function' ? gdHue(gi) : [255, 236, 170];
  const bg = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bg.addColorStop(0, `rgb(${Math.round(r * 0.55)},${Math.round(g * 0.45)},${Math.round(b * 0.6)})`); bg.addColorStop(1, `rgb(${Math.round(r * 0.22)},${Math.round(g * 0.16)},${Math.round(b * 0.3)})`);
  ctx.fillStyle = bg; rrect(ctx, -W / 2, -H / 2, W, H, 3); ctx.fill();
  // a soft halo behind her
  const hl = ctx.createRadialGradient(0, -2, 1, 0, -2, W * 0.55); hl.addColorStop(0, `rgba(${r},${g},${b},0.75)`); hl.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = hl; ctx.fillRect(-W / 2, -H / 2, W, H);
  ctx.save(); rrect(ctx, -W / 2 + 2, -H / 2 + 2, W - 4, H - 4, 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (typeof drawGoddessSprite === 'function') drawGoddessSprite(gi, 0, H / 2 - 5, 0.62, now);
  ctx.restore();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, -W / 2 + 0.6, -H / 2 + 0.6, W - 1.2, H - 1.2, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,210,0.6)'; ctx.lineWidth = 0.5; rrect(ctx, -W / 2 + 2.2, -H / 2 + 2.2, W - 4.4, H - 4.4, 2); ctx.stroke();
  // a little gold star at the top
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 1.2 : 2.8; ctx.lineTo(Math.cos(a) * rr, -H / 2 + 4.5 + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------- 6 and 7. speaking to her
function goddessVisit(game, key) {
  const pr = game.profile, w = game.world; if (!pr || !w || !w.overworld) return;
  const S = (typeof midStones === 'function' ? midStones(w) : []).find(q => q.key === key); if (!S) return;
  const G = GODDESSES[S.gi], Z = ZONES[S.z], p = w.player, notes = [];
  // her card, once per goddess
  pr.gdCards = pr.gdCards || {};
  if (!pr.gdCards[key] && SPECIES[GDV.card] && typeof makeCard === 'function') {
    const c = makeCard(GDV.card, Math.min(9, Z.ranks[0] + 1));
    if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
    pr.gdCards[key] = 1;
    notes.push(`her card (rank ${RANKS[c.tier]}) · ${Object.keys(pr.gdCards).length} of ${gdvTotal(w)} goddess cards`);
  }
  // her blessing of the day
  const T = gdvToday(pr);
  if (!T.seen.includes(key)) {
    const first = !T.seen.length; T.seen.push(key);
    if (first) { p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; notes.push(`healed · her favour: +${Math.round(GDV.favour * 100)}% EXP today`); }
    if (T.seen.length <= GDV.coinMax) { pr.coins = (pr.coins || 0) + GDV.coins; notes.push(`+${GDV.coins} summon coin (${T.seen.length}/${GDV.coinMax} goddesses today)`); }
  }
  if (!notes.length) return;
  w.rings.push({ x: S.gx, y: S.gy - 10, r: 30, t: 0, col: '#ffc8e8' }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
  try { if (typeof fgoalChime === 'function') fgoalChime([523, 659, 784]); } catch (e) {}
  game.toast(`${G[0]}’s blessing: ${notes.join(' · ')}`, '#ffc8e8');
  game.save();
}
{ const base = goddessMenu; goddessMenu = key => { const m = base(key); try { if (window.GAME) goddessVisit(GAME, key); } catch (e) { console.warn('goddessvisit', e); } return m; }; }
// her favour: +10% EXP for the rest of the day
{ const base = GAME.gainExp; GAME.gainExp = function (n, ...r) { if (gdvFavour(this.profile) && n > 0) n = Math.round(n * (1 + GDV.favour)); return base.call(this, n, ...r); }; }
// on her screen: what today's visits have given (a plate under TODAY'S GIFTS)
{ const base = drawGoddess; drawGoddess = (game, m, now) => {
  const r = base(game, m, now), pr = game.profile; if (!pr) return r;
  const T = gdvToday(pr), n = T.seen.length, s1 = n ? `Her favour today: +${Math.round(GDV.favour * 100)}% EXP` : 'Her blessing waits for you', s2 = `Goddesses today ${Math.min(n, GDV.coinMax)}/${GDV.coinMax} · cards ${Object.keys(pr.gdCards || {}).length}/${gdvTotal(game.world && game.world.overworld ? game.world : game.outside)}`;
  // (on TODAY'S GIFTS, under the three gifts: on the left it covered her words)
  if (m.tab !== 1) return r;
  const x = gdX0(), w = gdW() - 150, y = GD.y + GD.h - 60;
  ctx.fillStyle = 'rgba(10,6,16,0.82)'; rrect(ctx, x, y, w, 24, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,232,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 23.2, 5); ctx.stroke();
  text(s1, x + w / 2, y + 7.5, '#ffd8ee', 7.5);
  text(s2, x + w / 2, y + 17, '#e8e2cf', 7.5);
  return r;
}; }

;
// ==== js/goddessmail.js ====
'use strict';
// THE GODDESS'S UPDATE LETTER (2026-12-07, the user: "able to ding people while in adventure to update game in a form of a goddess
// mail she falls down and tells you to update game etc"; when: "both", every new version and a ding sent by hand; the words:
// "Always the same line"; then BUILD IT).
// While you are out on an adventure the game reads the website's version.json (tools/build_site.py) every few minutes. When a
// newer game is out ('build', or for the phone app a newer 'apk_build'), or a new ding was sent (python tools/build_site.py
// --ding renews 'ding'), Seraphine comes down in a soft beam beside the hero with a music-box chime, says her one line, leaves a
// letter and rises away. The letter opens with UPDATE (saves and reloads: the web game and the phone app's live copy load the
// newest build; the app's title card then offers a newer APK) and LATER (puts it back: it stays in the Mailbox, where UPDATE
// still works). She never comes mid-hunt (an invasion), near a boss, in a menu or a level-up card, and only once for each
// version or ding (localStorage GDM.seen). Saved on the letter: M.upd = { build, apk } (what it asks you to update to).
const GDM = { seen: 'zch_gd_seen', first: 5000, visitAfter: 40000, every: 300000, gi: 8, line: 'A new version has come, hunter. Update to keep your path clear.',
  title: 'A new version', from: 'Seraphine', text: 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. ' +
  'If now is not the moment, LATER puts this letter back in your Mailbox.', down: 1600, talk: 4600, up: 1300, safeFor: 2500, test: null };
GDM.btns = { up: { x: VW / 2 - 132, y: 0, w: 124, h: 20 }, later: { x: VW / 2 + 8, y: 0, w: 124, h: 20 } };
const gdmNative = () => typeof appIsNative === 'function' && appIsNative();
// is the version.json answer newer than the game running here?
function gdmOutdated(info) {
  if (!info || typeof appBuildNewer !== 'function') return false;
  const own = window.ZCH_BUILD || '';
  if (info.build && appBuildNewer(info.build, own)) return true;
  return gdmNative() && !!info.apk_build && appBuildNewer(info.apk_build, window.ZCH_APK_BUILD || own);
}
const gdmKey = info => `${info.build || ''}|${info.apk_build || ''}|${info.ding || ''}`;
function gdmSeen() { try { return localStorage.getItem(GDM.seen) || ''; } catch (e) { return ''; } }
// should she come for this answer? Only to a game that is out of date, once for each version; a new ding (its stamp is part of
// the key) sends her once more to everyone still out of date. A game already on the newest version never sees her.
const gdmDue = info => !!info && gdmOutdated(info) && gdmSeen() !== gdmKey(info);
async function gdmFetch() {
  if (GDM.test) return GDM.test;   // (testing on a local server: no website to ask)
  if (!window.ZCH_SITE || !window.ZCH_BUILD) return null;
  try { return await (await fetch(`${window.ZCH_SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); } catch (e) { return null; }
}
// a calm moment on an adventure: no menu, no hunt, no boss close by, no level-up card, the hero up and about
function gdmCalm(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || !w || !p || game.menu || game.levelFx || game.holeBanner || p.dead || p.hp <= 0) return false;
  if (typeof invLive === 'function' && invLive(game)) return false;
  if (game.net && game.net.duel) return false;
  if (w.interior) return false;
  return !w.actors.some(a => a.boss && !a.dead && !a.ally && Math.hypot(a.x - p.x, a.y - p.y) < 320);
}
const GDS = { next: 0, busy: false, info: null, calm: 0, vis: null, out: null, t0: 0 };
// ---------------------------------------------------------------- asking the website, waiting for a calm moment
function gdmTick(game, dt) {
  const now = performance.now();
  if (game.scene !== 'world') { GDS.calm = 0; return; }
  if (!GDS.next) { GDS.next = now + GDM.first; GDS.t0 = now; }
  if (!GDS.busy && now >= GDS.next) {
    GDS.busy = true; GDS.next = now + GDM.every;
    gdmFetch().then(info => { GDS.busy = false; if (info) { GDS.out = gdmOutdated(info) ? info : null; if (!GDS.out) GDS.info = null; } if (gdmDue(info)) GDS.info = info; }).catch(() => { GDS.busy = false; });
  }
  if (GDS.vis) { gdmVisitTick(game, dt, now); return; }
  if (!GDS.info) return;
  const tw = game.world, inTownNow = !!(GDS.out && tw && tw.isTown && tw.player && !tw.interior && tw.isTown(tw.player.x));
  GDS.calm = gdmCalm(game) && !inTownNow ? GDS.calm + dt : 0;
  if (GDS.calm >= GDM.safeFor && now - GDS.t0 >= GDM.visitAfter) gdmBegin(game, GDS.info, now);
}
function gdmBegin(game, info, now) {
  const p = game.world.player, w = game.world;
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  // she lands beside the hero, on the side with more room
  const side = p.x + 28 < w.bounds.x1 - 20 ? 1 : -1;
  GDS.vis = { at: now, info, x: p.x + side * 26, y: p.y, letter: null, sent: false, motes: [] };
  GDS.info = null; GDS.calm = 0;
  [784, 988, 1175].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.035), i * 220));
}
function gdmVisitTick(game, dt, now) {
  const V = GDS.vis, t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk;
  if (t >= T2 && !V.sent) {
    V.sent = true;
    const M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text });
    if (M) { M.upd = { build: V.info.build || '', apk: V.info.apk_build || '' }; game.save(); V.letter = M; }
    [880, 784].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  }
  if (t >= T2 + GDM.up) {
    GDS.vis = null;
    // the letter opens if all is still calm; if not, it waits in the Mailbox
    if (V.letter && gdmCalm(game) && typeof mailMenu === 'function') { const m = mailMenu(); m.open = letterOpen(game, [V.letter]); m.gdm = true; game.openMenu(m); }
  }
}
// ---------------------------------------------------------------- drawing her
function gdmDraw(game, now) {
  const V = GDS.vis, w = game.world; if (!V || !w || game.scene !== 'world') return;
  const t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk, T3 = T2 + GDM.up;
  const cam = cameraFor(w, w.player), Z = w.zoom || ZOOM;
  const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  // height above the ground: falling softly in, floating, then rising away
  const fall = 1 - ease(t / T1), rise = t > T2 ? Math.pow(Math.min(1, (t - T2) / GDM.up), 2) : 0;
  const hy = 150 * fall + 160 * rise + 3 + Math.sin(now / 420) * 1.5;
  const beam = t < T1 ? Math.min(1, t / 300) : t < T2 ? 1 - 0.4 * Math.min(1, (t - T1) / 600) : 0.6 * (1 - Math.min(1, (t - T2) / GDM.up));
  const fade = t > T2 ? 1 - Math.min(1, (t - T2) / GDM.up) : Math.min(1, t / 250);
  ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  try {
    // a narrow soft beam where she comes down
    if (beam > 0.01) {
      const g = ctx.createLinearGradient(0, V.y - 170, 0, V.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.7, `rgba(255,240,190,${0.22 * beam})`); g.addColorStop(1, `rgba(255,246,214,${0.34 * beam})`);
      ctx.fillStyle = g; ctx.fillRect(V.x - 9, V.y - 170, 18, 174);
      ctx.fillStyle = `rgba(255,240,190,${0.25 * beam})`; ctx.beginPath(); ctx.ellipse(V.x, V.y + 1, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // a few drifting motes
    if (V.motes.length < 10 && t < T2 && Math.random() < 0.15) V.motes.push({ x: V.x + (Math.random() - 0.5) * 16, y: V.y - Math.random() * 30, at: now });
    V.motes = V.motes.filter(m => now - m.at < 1400);
    for (const m of V.motes) { const a = (now - m.at) / 1400; ctx.fillStyle = `rgba(255,236,170,${0.8 * (1 - a)})`; ctx.fillRect(Math.round(m.x), Math.round(m.y - a * 14), 1, 1); }
    ctx.globalAlpha = fade; ctx.imageSmoothingEnabled = false;
    drawGoddessSprite(GDM.gi, V.x, V.y - hy, 1, now, V.x < w.player.x ? 3 : 1);
  } finally { ctx.restore(); }
  // her line, in a dark box over her head (screen space, readable)
  if (t > T1 - 200 && t < T2 + 200) {
    const a = Math.min(1, (t - T1 + 200) / 300) * (t > T2 ? Math.max(0, 1 - (t - T2) / 200) : 1);
    const sx = (V.x - cam.x) * Z, sy = (V.y - hy - cam.y) * Z - 34;
    const lines = mailWrap(GDM.line, 7.5, 200, 3), lw = Math.max(...lines.map(l => textW(l, 7.5))) + 16, lh = lines.length * 10 + 16;
    const bx = Math.max(6, Math.min(VW - lw - 6, sx - lw / 2)), by = Math.max(6, sy - lh);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,14,10,0.9)'; rrect(ctx, bx, by, lw, lh, 5); ctx.fill();
    ctx.strokeStyle = '#d8b060'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, lw - 1, lh - 1, 5); ctx.stroke();
    text('Seraphine', bx + 8, by + 7, '#e8be64', 7, 'left');
    lines.forEach((l, i) => text(l, bx + 8, by + 18 + i * 10, '#fff4d8', 7.5, 'left'));
    ctx.restore();
  }
}
// ---------------------------------------------------------------- her letter: UPDATE and LATER
const gdmDone = M => !!(M && M.upd && window.ZCH_BUILD && !appBuildNewer(M.upd.build, window.ZCH_BUILD) && !(gdmNative() && M.upd.apk && appBuildNewer(M.upd.apk, window.ZCH_APK_BUILD || window.ZCH_BUILD)));
function gdmUpdateNow(game) {
  try { localStorage.removeItem('zch_update_later'); } catch (e) {}
  try { game.save(); } catch (e) {}
  game.toast('Updating…', '#ffe9a8');
  setTimeout(() => location.reload(), 500);
}
// (her letter is shorter than a gift letter: no gifts to show, so no empty middle)
const GDL = { x: VW / 2 - 155, y: 86, w: 310, h: 188 };
function gdmLetterBtns() { const y = GDL.y + GDL.h - 34; GDM.btns.up.y = y; GDM.btns.later.y = y; return GDM.btns; }
{
  const base = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return base(game, m);
    const k = navInput(), B = gdmLetterBtns(), done = gdmDone(M0);
    const close = () => { m.open = null; if (m.gdm) game.closeMenu(); };
    if (k.back || (mouse.click && !clicked(GDL.x, GDL.y, GDL.w, GDL.h))) { mouse.click = false; close(); return; }
    if (done) { if (k.ok || btnHit(B.later) || btnHit(B.up)) close(); return; }
    if (k.ok || btnHit(B.up)) { gdmUpdateNow(game); close(); return; }
    if (btnHit(B.later)) close();
  };
  const baseDraw = drawLetter;
  drawLetter = (game, m, now) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return baseDraw(game, m, now);
    gdmDrawLetter(game, M0, now);
  };
}
function gdmDrawLetter(game, M, now) {
  const X = GDL, pr = game.profile, done = gdmDone(M), B = gdmLetterBtns();
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(M.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = done ? 'You have the newest version already. Thank you for keeping your path clear, hunter.' : M.text;
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  text(`— ${M.from}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right');
  // her picture, small, in a soft glow
  const py = X.y + X.h - 44, gl = ctx.createRadialGradient(VW / 2, py - 14, 2, VW / 2, py - 14, 30);
  gl.addColorStop(0, 'rgba(255,236,170,0.35)'); gl.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = gl; ctx.fillRect(VW / 2 - 30, py - 46, 60, 60);
  ctx.save(); ctx.imageSmoothingEnabled = false; drawGoddessSprite(GDM.gi, VW / 2, py + Math.sin(now / 500), 1, now); ctx.restore();
  const btn = (R, label, lit) => {
    const hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
    ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
    ctx.strokeStyle = lit ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
    text(label, R.x + R.w / 2, R.y + R.h / 2 + 0.4, '#ffe9a8', 7);
  };
  if (done) btn({ x: VW / 2 - 62, y: B.up.y, w: 124, h: 20 }, 'CLOSE (Enter)', true);
  else { btn(B.up, 'UPDATE (Enter)', true); btn(B.later, 'LATER', false); }
  text(done ? 'Esc: close' : 'Esc: later (the letter stays in your Mailbox)', VW / 2, X.y + X.h - 8, '#9a917c', 7);
}
// ---------------------------------------------------------------- SHE WAITS IN EVERY TOWN
// (2026-12-08, the user: "make sure goddess for update appears in all towns until update happens", then BUILD IT)
// While the website has a newer game than this one (GDS.out, renewed at every check), Seraphine stands beside the waystone of
// Hearthvale and of each outpost town, floating in a soft beam. Enter (or a tap on her) opens her UPDATE / LATER letter. Once the
// game is up to date the next check clears GDS.out and she is gone.
const gdmTownOn = w => !!(GDS.out && !GDS.vis && w && w.overworld && !w.interior && w.player && typeof homeStones === 'function');
function gdmTownSpots(w) {
  if (w.gdmSpots) return w.gdmSpots;
  // (beside each waystone, clear of its name tag; Hearthvale's well stands close by on the right, so she waits a little further out)
  return (w.gdmSpots = homeStones(w).map(H => { const o = findOpen(w, H.x + (H.town == null ? 74 : 48), H.y + 4); return { x: Math.round(o.x), y: Math.round(o.y) }; }));
}
const gdmTownNear = w => gdmTownOn(w) ? gdmTownSpots(w).find(S => Math.hypot(w.player.x - S.x, w.player.y - S.y) < 22) || null : null;
function gdmTownTalk(game) {
  const pr = game.profile, info = GDS.out; if (!pr || !info) return;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : [];
  let M = pr.mail.find(L => L.upd && L.upd.build === (info.build || '') && L.upd.apk === (info.apk_build || ''));
  if (!M) { M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text }, true); if (!M) return; M.upd = { build: info.build || '', apk: info.apk_build || '' }; game.save(); }
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  GDS.info = null;
  [784, 988].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  const m = mailMenu(); m.open = letterOpen(game, [M]); m.gdm = true; game.openMenu(m);
}
function gdmTownDraw(w, now, items) {
  const p = w.player;
  for (const S of gdmTownSpots(w)) {
    if (Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 320) continue;
    items.push({ y: S.y, draw: () => {
      const g = ctx.createLinearGradient(0, S.y - 120, 0, S.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.75, 'rgba(255,240,190,0.13)'); g.addColorStop(1, 'rgba(255,246,214,0.22)');
      ctx.fillStyle = g; ctx.fillRect(S.x - 8, S.y - 120, 16, 124);
      ctx.fillStyle = 'rgba(255,240,190,0.2)'; ctx.beginPath(); ctx.ellipse(S.x, S.y + 1, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const k = Math.floor(now / 260) % 5, my = (now / 40) % 30;
      ctx.fillStyle = 'rgba(255,236,170,0.7)'; ctx.fillRect(S.x - 5 + k * 2, Math.round(S.y - 6 - my), 1, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      drawGoddessSprite(GDM.gi, S.x, S.y - 4 + Math.sin(now / 600) * 1.5, 1, now, p.x < S.x ? 3 : 1);
      ctx.restore();
      if (typeof worldTag === 'function') worldTag([['Seraphine', '#ffffff', 7.5], [GDM.title, '#ffe9a8', 7]], S.x, S.y - 40);
      if (Math.hypot(p.x - S.x, p.y - S.y) < 22) text('Enter: talk to her', S.x, S.y + 12, '#ffe9a8', 7);
    } });
  }
}
// ---------------------------------------------------------------- hooks
{
  const base = updateWorldScene;
  updateWorldScene = (dt, ...rest) => { const r = base(dt, ...rest); try { if (window.GAME) gdmTick(window.GAME, dt); } catch (e) {} return r; };
  // (an online co-op guest runs netGuestFrame instead: she visits them too)
  if (typeof netGuestFrame === 'function') { const baseG = netGuestFrame; netGuestFrame = (game, dt, ...rest) => { const r = baseG(game, dt, ...rest); try { gdmTick(game, dt); } catch (e) {} return r; }; }
  const baseDraw = drawScene;
  drawScene = (now, ...rest) => { const r = baseDraw(now, ...rest); try { if (window.GAME && GDS.vis) gdmDraw(window.GAME, now); } catch (e) {} return r; };
  // (her town spots: drawn with the waystones, and Enter by her before any other town talk)
  const baseSafe = drawSafePoints;
  drawSafePoints = (w, now, items) => { const r = baseSafe(w, now, items); try { if (gdmTownOn(w)) gdmTownDraw(w, now, items); } catch (e) {} return r; };
  const baseHome = homeInteract;
  homeInteract = (game, w) => { if (gdmTownNear(w)) { gdmTownTalk(game); return true; } return baseHome(game, w); };
}
// a test hook: gdmTest() sends her down at the next calm moment, as a new version would (on any server)
function gdmTest(info) { GDM.test = info || { build: 'test-29991231235959', ding: '' }; try { localStorage.removeItem(GDM.seen); } catch (e) {} GDS.next = 1; GDS.info = null; GDS.out = null; }

;
// ==== js/phonepills.js ====
'use strict';
// NO SIDE PILLS ON PHONES (2026-11-30, the user: "remove the letters on the side, the one that says partner etc remove all of them
// from phone version already has something els better on top"). On a phone the side pills (G: Partner, X: Log, Z: Workshop,
// O: Sets, U: Tower, P: Tier/CLAIM!) are not drawn: the phone's own buttons along the top reach the same screens. Their tap areas
// go too (moved off screen while touch is on, put back when it is off), so no invisible button catches a tap. Keyboards and the
// desktop keep them as they were.
const PPILLS = { saved: new Map() };
const ppPhone = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
const ppRects = () => [typeof HERO_P === 'object' && HERO_P.pill, typeof GLOG === 'object' && GLOG.pill, typeof CRAFT === 'object' && CRAFT.pill,
  typeof SETS === 'object' && SETS.pill, typeof TOWER === 'object' && TOWER.pill, typeof SEASON === 'object' && SEASON.pill].filter(Boolean);
function ppSync() {
  const phone = ppPhone();
  for (const P of ppRects()) {
    if (phone && !PPILLS.saved.has(P)) { PPILLS.saved.set(P, P.x); P.x = -9999; }
    else if (!phone && PPILLS.saved.has(P)) { P.x = PPILLS.saved.get(P); PPILLS.saved.delete(P); }
  }
}
for (const nm of ['drawPartnerPill', 'drawLogPill', 'drawCraftPill', 'drawSetsPill', 'drawTowerPill', 'drawSeasonPill']) {
  try {
    const base = window[nm]; if (typeof base !== 'function') continue;
    const wrapped = function (...a) { ppSync(); if (ppPhone()) return; return base.apply(this, a); };
    if (nm === 'drawPartnerPill') drawPartnerPill = wrapped; else if (nm === 'drawLogPill') drawLogPill = wrapped; else if (nm === 'drawCraftPill') drawCraftPill = wrapped;
    else if (nm === 'drawSetsPill') drawSetsPill = wrapped; else if (nm === 'drawTowerPill') drawTowerPill = wrapped; else drawSeasonPill = wrapped;
  } catch (e) {}
}
{ const uw = updateWorldScene; updateWorldScene = dt => { try { ppSync(); } catch (e) {} return uw(dt); }; }

;
// ==== js/puzzle.js ====
'use strict';
// THE HUNTERS' PORTRAIT (2026-11-30, the user: "add puzzles in-game kill 1000 of that enemy you get a puzzle piece ... shows
// up same way a black hole message shows up but shows a puzzle piece instead and adds to the portrait example: kirby games",
// then "i want 1 portait that fills the pieces after its complete you get a unique Level card for completing it"; of the
// mock-ups they took pop-up B (the Kirby fly-in) and Screen 2 (the night stage), and asked for the plop into place).
//   PIECES     one jigsaw of PUZ.cols x PUZ.rows pieces, cut from a picture (PUZ.pic: the user's Zenonia banner). Every
//              PUZ.per kills of ONE kind of monster (the Monster Book's count, pr.book, so co-op kills and kills from before
//              this existed count too) gives a piece, at 1000, 2000, 3000... of that kind; it fills a random empty spot.
//   THE POP-UP a piece pops up in the middle (a soft chime), a card under it names the monster; then it floats in an arc to
//              a small portrait in the top-right corner and plops into its spot (a squash, a sparkle ring, a three-note chime).
//              It waits for level-ups, banners, the black hole's message, title sweeps and open menus, and never shakes.
//   THE PAGE   the Journal's PORTRAIT tab (after MONSTERS): the portrait on a purple night stage, the count, and the three
//              kinds of monster closest to their next piece. Pieces you have not seen there yet drop into place, one by one.
//              Arrows (or the mouse / a tap) pick a piece: it says which monster gave it.
//   THE CARD   the last piece sends a letter with THE HUNTERS' PORTRAIT, a level card (hollowsoul.js: no rank, levels for ever
//              from kills, one per player). Its window shows the banner's winged logo. Its spell PIECE BY PIECE drops puzzle pieces
//              on the foes near you; Layer and Ki give it its own twists (FRAMED, MISSING PIECES; levelcast.js).
// Saved: pr.puz = { got: { slot: species }, by: { species: pieces given }, seen: { slot: 1 }, done: time }.
// THE PICTURE (2026-11-30, later: the user sent their Zenonia banner, "the image of the card for the portrait is the zenonia logo"):
// the winged ZENONIA logo and a fan of card backs on a starry night, 1360 x 480 (assets/puzzle_portrait.jpg, from
// discord_profile_banner45.png). It is wide, so the jigsaw is 8 x 3 (still 24 pieces, square ones), cut from the banner less
// 40 px each side (crop); focus is the logo's middle, which the card's window shows. (It was the Verdant Fields painting, 6 x 4.)
const PUZ = { cols: 8, rows: 3, per: 1000, pic: 'assets/puzzle_portrait.jpg', crop: [40, 0, 1280, 480], focus: [547, 240], name: "THE HUNTERS' PORTRAIT",
  mail: 'puzzlePortrait', col: '#c9a8ff', gold: '#ffe08a', mini: { x: VW - 212, y: 92, w: 192, h: 72 },
  page: { x: 110, y: 62, w: 420, h: 158 }, t: { pop: 380, hold: 1500, fly: 2300, plop: 2650, out: 3300, end: 3700 } };
PUZ.n = PUZ.cols * PUZ.rows;
// ---------------------------------------------------------------- the jigsaw's shape
// every inner edge gets a knob pushed one way or the other, from a fixed seed, so a piece always matches its neighbours
const PUZ_EDGE = (() => {
  let s = 20261130; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, H = [], V = [];
  for (let y = 0; y < PUZ.rows; y++) { H[y] = []; for (let x = 0; x < PUZ.cols - 1; x++) H[y][x] = r() < 0.5 ? 1 : -1; }
  for (let y = 0; y < PUZ.rows - 1; y++) { V[y] = []; for (let x = 0; x < PUZ.cols; x++) V[y][x] = r() < 0.5 ? 1 : -1; }
  return { H, V };
})();
// one edge from (x0,y0) to (x1,y1); k pushes its knob out to the left of the direction of travel (0: a flat border)
function puzEdge(g, x0, y0, x1, y1, k) {
  if (!k) { g.lineTo(x1, y1); return; }
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * k, ny = ux * k;
  const P = (a, b) => [x0 + ux * L * a + nx * L * b, y0 + uy * L * a + ny * L * b];
  const p = [P(0.36, 0), P(0.40, 0.02), P(0.34, 0.22), P(0.5, 0.24), P(0.66, 0.22), P(0.60, 0.02), P(0.64, 0)];
  g.lineTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.lineTo(x1, y1);
}
// the outline of piece i of a portrait drawn at x, y, w, h
function puzPath(g, i, x, y, w, h) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, X = x + c * pw, Y = y + r * ph, E = PUZ_EDGE;
  const top = r ? -E.V[r - 1][c] : 0, right = c < PUZ.cols - 1 ? E.H[r][c] : 0, bot = r < PUZ.rows - 1 ? E.V[r][c] : 0, left = c ? -E.H[r][c - 1] : 0;
  g.beginPath(); g.moveTo(X, Y);
  puzEdge(g, X, Y, X + pw, Y, -top); puzEdge(g, X + pw, Y, X + pw, Y + ph, -right); puzEdge(g, X + pw, Y + ph, X, Y + ph, -bot); puzEdge(g, X, Y + ph, X, Y, -left);
  g.closePath();
}
const puzPic = () => { const im = img(PUZ.pic); return im && im.complete && im.naturalWidth ? im : null; };
function puzPaint(g, x, y, w, h) {
  const im = puzPic(), C = PUZ.crop;
  if (im) g.drawImage(im, C[0], C[1], C[2], C[3], x, y, w, h);
  else { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f0d8a0'); gr.addColorStop(0.5, '#6a9a50'); gr.addColorStop(1, '#3a5a2a'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
}
// ---------------------------------------------------------------- the save
function puzState(pr) { const P = pr.puz = pr.puz || {}; P.got = P.got || {}; P.by = P.by || {}; P.seen = P.seen || {}; return P; }
const puzCount = pr => Object.keys(puzState(pr).got).length;
// pieces owed to one kind of monster: one for every PUZ.per of its kills, while empty spots last
function puzCheck(game, sp) {
  const pr = game.profile; if (!pr || !sp || !pr.book) return 0;
  const P = puzState(pr), owed = Math.floor((pr.book[sp] || 0) / PUZ.per); let n = 0;
  while ((P.by[sp] || 0) < owed) {
    const free = []; for (let i = 0; i < PUZ.n; i++) if (P.got[i] == null) free.push(i);
    if (!free.length) break;
    const slot = free[Math.floor(Math.random() * free.length)];
    P.got[slot] = sp; P.by[sp] = (P.by[sp] || 0) + 1; n++;
    const cnt = puzCount(pr), last = cnt >= PUZ.n;
    if (last && !P.done) P.done = Date.now();
    (game.puzQ = game.puzQ || []).push({ slot, sp, kills: P.by[sp] * PUZ.per, n: cnt, last });
    if (last) { game.toast(`${PUZ.name} is whole! A level card is on its way to your mailbox`, PUZ.col); puzMailTick(game); }
  }
  if (n) game.save();
  return n;
}
{ const mk = mbookKill; mbookKill = (game, sp, where) => { const r = mk(game, sp, where); try { puzCheck(game, sp); } catch (e) { console.warn('puzzle', e); } return r; }; }
// once per hero loaded: kills from before (pr.book) settle up (their pop-ups come one by one)
function puzSync(game) {
  const pr = game.profile; if (!pr || game.puzSynced === pr) return; game.puzSynced = pr;
  for (const sp of Object.keys(pr.book || {})) puzCheck(game, sp);
}
// the whole portrait's letter, once
const PUZ_MAIL = { title: 'The portrait is whole', text: 'Piece by piece, monster by monster, you finished the Hunters\' Portrait. The painter framed it, and something stepped out of the frame for you: The Hunters\' Portrait, a level card. It grows with every kill, for ever. There is only one, and it is yours.' };
function puzMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || !(pr.puz && pr.puz.done) || (pr.mailKeys || {})[PUZ.mail] || (typeof hsOwned === 'function' && hsOwned(pr, 'portrait'))) return;
  sendMail(game, { key: PUZ.mail, ...PUZ_MAIL, gifts: { cards: [{ hl: 'portrait' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { puzSync(game); puzMailTick(game); } catch (e) { console.warn('puzzle', e); } return r; }; }
// ---------------------------------------------------------------- a portrait, drawn once into its own canvas
// (the clipped pieces are drawn only when what shows changes: the page and the corner draw one picture a frame)
const PUZ_CACHE = new Map();
function puzCanvas(pr, w, h, hide, hole) {
  const got = puzState(pr).got, res = typeof RES === 'number' ? RES : 2, key = `${w}|${h}|${res}|${hole}|${Object.keys(got).join(',')}|${[...hide].join(',')}|${puzPic() ? 1 : 0}`;
  let C = PUZ_CACHE.get(key); if (C) return C;
  if (PUZ_CACHE.size > 6) PUZ_CACHE.clear();
  const pad = Math.ceil(Math.max(w / PUZ.cols, h / PUZ.rows) * 0.3);
  C = document.createElement('canvas'); C.width = Math.ceil((w + pad * 2) * res); C.height = Math.ceil((h + pad * 2) * res); C.pad = pad;
  const g = C.getContext('2d'); g.scale(res, res); g.translate(pad, pad); g.imageSmoothingQuality = 'high';
  g.fillStyle = hole; g.fillRect(0, 0, w, h);
  const ph = h / PUZ.rows, lw = Math.max(0.5, w / 420);
  for (let i = 0; i < PUZ.n; i++) {
    const have = got[i] != null && !hide.has(i), c = i % PUZ.cols, r = Math.floor(i / PUZ.cols);
    g.save(); puzPath(g, i, 0, 0, w, h);
    if (have) { g.clip(); puzPaint(g, 0, 0, w, h); g.restore(); g.save(); puzPath(g, i, 0, 0, w, h); g.strokeStyle = 'rgba(40,24,10,0.5)'; g.lineWidth = lw; g.stroke(); }
    else {
      g.fillStyle = (r + c) % 2 ? '#241c34' : '#2a2140'; g.fill();
      g.strokeStyle = 'rgba(200,180,255,0.4)'; g.lineWidth = lw; g.setLineDash([lw * 2.5, lw * 2.5]); g.stroke(); g.setLineDash([]);
      if (ph >= 20) { g.fillStyle = 'rgba(215,200,255,0.6)'; g.font = `700 ${Math.round(ph * 0.34)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', (c + 0.5) * w / PUZ.cols, (r + 0.5) * ph); }
    }
    g.restore();
  }
  PUZ_CACHE.set(key, C); return C;
}
function puzDrawPortrait(pr, x, y, w, h, hide = new Set(), hole = '#1a1426') {
  const C = puzCanvas(pr, w, h, hide, hole); ctx.drawImage(C, x - C.pad, y - C.pad, w + C.pad * 2, h + C.pad * 2);
}
// one piece on its own, its middle at cx, cy: drawn as part of a portrait w x h, squashed by sx, sy and turned by rot
function puzPiece(g, i, cx, cy, w, h, opt = {}) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, rim = opt.rim || '#ffe8a0';
  g.save(); g.globalAlpha *= opt.a == null ? 1 : opt.a; g.translate(cx, cy); g.rotate(opt.rot || 0); g.scale(opt.sx || 1, opt.sy || 1); g.translate(-(c + 0.5) * pw, -(r + 0.5) * ph);
  if (opt.glow !== false) { g.save(); g.shadowColor = rim; g.shadowBlur = Math.max(3, pw * 0.16) * (typeof RES === 'number' ? RES : 2); puzPath(g, i, 0, 0, w, h); g.fillStyle = rim; g.fill(); g.restore(); }
  g.save(); puzPath(g, i, 0, 0, w, h); g.clip(); puzPaint(g, 0, 0, w, h);
  const sh = g.createLinearGradient(c * pw, r * ph, c * pw + pw, r * ph + ph); sh.addColorStop(0, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = sh; g.fillRect(c * pw - pw, r * ph - ph, pw * 3, ph * 3); g.restore();
  // (a thin edge: the user found pw / 26 too thick on the big pop-up piece, 2026-11-30)
  const lw = Math.max(0.5, pw / 72); puzPath(g, i, 0, 0, w, h); g.strokeStyle = '#3a2208'; g.lineWidth = lw * 1.8; g.stroke(); g.strokeStyle = rim; g.lineWidth = lw; g.stroke();
  g.restore();
}
// little four-point twinkles round a point (fixed places, each breathing on its own)
function puzTwinkles(cx, cy, R, n, col, now, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const an = i * 2.399, rr = R * (0.45 + 0.55 * ((i * 0.618) % 1)), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.75, s = 1 + (i % 2);
    ctx.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(now / 420 + i * 1.7))); ctx.fillStyle = i % 3 ? col : '#ffffff';
    ctx.fillRect(x, y - s, 1, s * 2 + 1); ctx.fillRect(x - s, y, s * 2 + 1, 1);
  }
  ctx.restore();
}
function puzChime(notes, gap = 0.13, peak = 0.045) {
  if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * gap, peak));
}
// ---------------------------------------------------------------- THE POP-UP (B: the Kirby fly-in)
const puzEase = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const puzBack = k => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
function puzPopBusy(game) { return !!(game.menu || game.levelFx || game.banner || game.holeBanner || game.titleFx || game.unlockCard || game.goalCard || game.scene !== 'world'); }
function drawPuzzlePop(game, now) {
  const pr = game.profile; if (!pr) return;
  let F = game.puzFx;
  if (!F) { if (!game.puzQ || !game.puzQ.length || puzPopBusy(game)) return; F = game.puzFx = { ...game.puzQ.shift(), t: 0, last0: now }; puzChime([784], 0, 0.04); }
  if (game.menu || game.scene !== 'world') { F.last0 = now; return; }   // (a menu came up: the pop-up waits, hidden, and picks up where it was)
  const dt = Math.max(0, Math.min(50, now - F.last0)); F.last0 = now; F.t += dt;
  const T = PUZ.t, t = F.t, end = T.end + (F.last ? 1600 : 0); if (t > end) { game.puzFx = null; return; }
  const M = PUZ.mini, cx = VW / 2 - 40, cy = 128, BW = PUZ.cols * 50, BH = PUZ.rows * 50, big = 1.25;   // (the piece drawn as part of a portrait BW x BH: 50 px cells)
  // the slot's middle in the corner portrait, and the piece's size there
  const c = F.slot % PUZ.cols, r = Math.floor(F.slot / PUZ.cols), sx0 = M.x + (c + 0.5) * M.w / PUZ.cols, sy0 = M.y + (r + 0.5) * M.h / PUZ.rows, small = M.w / BW;
  const fade = Math.min(1, t / 250, (end - t) / 400);
  ctx.save();
  // the world dims a little (cozy: no shake, no flash)
  ctx.fillStyle = `rgba(16,8,4,${0.26 * fade})`; ctx.fillRect(0, 0, VW, VH);
  // the corner portrait: it comes in while the piece rests, and the slot waits, glowing
  const ma = Math.max(0, Math.min(1, (t - 1100) / 400, (end - t) / 400));
  if (ma > 0) {
    ctx.save(); ctx.globalAlpha = ma;
    ctx.fillStyle = 'rgba(14,9,6,0.9)'; rrect(ctx, M.x - 10, M.y - 22, M.w + 20, M.h + 32 + (F.last ? 12 : 0), 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 1; rrect(ctx, M.x - 9.5, M.y - 21.5, M.w + 19, M.h + 31 + (F.last ? 12 : 0), 6); ctx.stroke();
    const landed = t >= T.fly, hide = new Set((game.puzQ || []).map(q => q.slot)); if (!landed) hide.add(F.slot);   // (pieces still waiting their turn stay out of the picture too)
    puzDrawPortrait(pr, M.x, M.y, M.w, M.h, hide);
    text(`THE PORTRAIT  ${landed ? F.n : F.n - 1} / ${PUZ.n}`, M.x + M.w / 2, M.y - 11, landed ? PUZ.gold : '#ffe9a8', 8);
    if (!landed) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 8 * RES; puzPath(ctx, F.slot, M.x, M.y, M.w, M.h); ctx.strokeStyle = `rgba(255,240,160,${0.55 + 0.45 * Math.sin(now / 160)})`; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
    if (F.last && t > T.plop) { ctx.globalAlpha = ma * Math.min(1, (t - T.plop) / 400); text('WHOLE! Check your mailbox', M.x + M.w / 2, M.y + M.h + 10, PUZ.col, 7); }
    ctx.restore();
  }
  if (t < T.fly) {
    // the piece: it pops up, rests with a little bob, then floats in an arc to its spot, shrinking
    let x = cx, y = cy, s = big * puzBack(Math.min(1, t / T.pop)), rot = 0.12;
    if (t < T.pop) s = Math.max(0.01, s);
    else if (t < T.hold) y += Math.sin((t - T.pop) / 300) * 2;
    else { const k = puzEase((t - T.hold) / (T.fly - T.hold)); x = cx + (sx0 - cx) * k; y = cy + (sy0 - cy) * k - Math.sin(k * Math.PI) * 46; s = big + (small - big) * k; rot = 0.12 * (1 - k);
      // its trail of little lights
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 14; j++) { const q = Math.max(0, k - j * 0.035); if (q <= 0) break; const tx = cx + (sx0 - cx) * q, ty = cy + (sy0 - cy) * q - Math.sin(q * Math.PI) * 46;
        ctx.globalAlpha = (1 - j / 15) * 0.7; ctx.fillStyle = j % 3 ? PUZ.gold : '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 - j * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (t < T.hold + 200) puzTwinkles(cx, cy, 58, 16, PUZ.gold, now, Math.min(1, t / 300) * (t > T.hold ? 1 - (t - T.hold) / 200 : 1));
    puzPiece(ctx, F.slot, x, y, BW * s, BH * s, { rot });
  } else if (t < T.plop) {
    // the plop: a squash and a bounce in its spot, and a ring of sparkles
    const u = (t - T.fly) / (T.plop - T.fly), q = Math.sin(u * Math.PI * 2) * (1 - u) * 0.2;
    if (!F.plopped) { F.plopped = true; puzChime(F.last ? [659, 784, 988, 1319] : [659, 784, 988]); }
    puzPiece(ctx, F.slot, sx0, sy0, M.w, M.h, { sx: 1 + q, sy: 1 - q, glow: true });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2 * (1 - u) + 0.3;
    ctx.beginPath(); ctx.ellipse(sx0, sy0, 6 + u * 22, 5 + u * 16, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    puzTwinkles(sx0, sy0, 12 + u * 16, 8, PUZ.gold, now, 1 - u);
  }
  // the little card under the piece: what it is and where it came from
  const ca = Math.max(0, Math.min(1, (t - 180) / 300, (T.hold + 300 - t) / 300));
  if (ca > 0) {
    const bw = 200, bx = cx - bw / 2, by = cy + 40, name = SPECIES[F.sp] ? SPECIES[F.sp].name : 'monsters';
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(16,10,6,0.92)'; rrect(ctx, bx, by, bw, 38, 7); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 37, 7); ctx.stroke();
    text(F.last ? 'THE LAST PIECE!' : 'A PUZZLE PIECE!', cx, by + 12, '#ffe9a8', 12);
    text(`${name} · ${F.kills} defeated`, cx, by + 27, '#fff4d8', 8);
    ctx.restore();
  }
  ctx.restore();
}
// A NEW TITLE OR AN UNLOCK CARD WAITS FOR THE PIECE (2026-11-30, the user's BUILD IT after a test showed the TITLE! sweep landing on
// top of the pop-up): the pop-up already waited for them; now a title sweep (titles.js) or unlock card (unlocks.js) does not start
// while a piece is showing, and starts as soon as it has plopped. One already showing carries on.
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.puzFx || game.titleFx) return tf(game, now);
  const q = game.titleQ; game.titleQ = null;
  try { return tf(game, now); } finally { game.titleQ = q && game.titleQ ? q.concat(game.titleQ) : q || game.titleQ; }
}; }
{ const uc = drawUnlockCard; drawUnlockCard = (game, now) => (game.puzFx && !game.unlockCard ? undefined : uc(game, now)); }
{ const hb = drawHoleBanner; drawHoleBanner = (game, now) => { const r = hb(game, now); try { drawPuzzlePop(game, now); } catch (e) { console.warn('puzzle pop', e); game.puzFx = null; } return r; }; }
// ---------------------------------------------------------------- THE PAGE (Journal ▸ PORTRAIT: the night stage)
JNL_TABS.splice(jnlIdx('monsters') + 1, 0, { id: 'portrait', label: 'PORTRAIT', col: '#e6d8ff' });
{ const jm = jnlMake; jnlMake = (game, id) => {
  if (id !== 'portrait') return jm(game, id);
  const m = { type: 'glog', tab: 0, cur: 0, scroll: 0, t: 0, jpage: 'portrait', sel: -1, drops: [] }, P = puzState(game.profile);
  // pieces not seen on this page yet drop into place, one after another; they count as seen from now
  let k = 0; for (let i = 0; i < PUZ.n; i++) if (P.got[i] != null && !P.seen[i]) { m.drops.push({ slot: i, at: 350 + k++ * 260 }); P.seen[i] = 1; }
  if (k) game.save();
  return m;
}; }
// the kinds of monster closest to their next piece
function puzClosest(pr, n = 3) {
  const B = pr.book || {};
  return Object.keys(B).filter(sp => SPECIES[sp] && SPECIES[sp].name).map(sp => ({ sp, k: B[sp] % PUZ.per })).sort((a, b) => b.k - a.k).slice(0, n);
}
function puzSlotAt(mx, my) {
  const G = PUZ.page; if (mx < G.x || mx >= G.x + G.w || my < G.y || my >= G.y + G.h) return -1;
  return Math.floor((my - G.y) / (G.h / PUZ.rows)) * PUZ.cols + Math.floor((mx - G.x) / (G.w / PUZ.cols));
}
{ const up = updateJnlPage; updateJnlPage = (game, m, dt) => {
  if (m.jpage !== 'portrait') return up(game, m, dt);
  m.t = (m.t || 0) + dt;
  if (hit(...KEYS_BACK)) { consume(...KEYS_BACK); game.closeMenu(); return; }
  const mv = (dx, dy) => { if (m.sel < 0) { m.sel = 0; return; } const c = (m.sel % PUZ.cols + dx + PUZ.cols) % PUZ.cols, r = (Math.floor(m.sel / PUZ.cols) + dy + PUZ.rows) % PUZ.rows; m.sel = r * PUZ.cols + c; };
  if (hit('ArrowLeft', 'KeyA')) mv(-1, 0); if (hit('ArrowRight', 'KeyD')) mv(1, 0); if (hit('ArrowUp', 'KeyW')) mv(0, -1); if (hit('ArrowDown', 'KeyS')) mv(0, 1);
  consume('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS');
  const s = puzSlotAt(mouse.x, mouse.y); if (s >= 0 && (mouse.click || m.mx !== mouse.x || m.my !== mouse.y)) m.sel = s;
  m.mx = mouse.x; m.my = mouse.y; if (s >= 0 && mouse.click) mouse.click = false;
}; }
{ const dp = drawJnlPage; drawJnlPage = (game, m, now) => {
  if (m.jpage !== 'portrait') return dp(game, m, now);
  const pr = game.profile, P = puzState(pr), G = PUZ.page, n = puzCount(pr), whole = n >= PUZ.n, t = m.t || 0;
  // the night stage: a purple sky, a few stars breathing, soft rays behind the portrait
  const sky = ctx.createRadialGradient(VW / 2, 150, 20, VW / 2, 150, 420); sky.addColorStop(0, '#3a2468'); sky.addColorStop(1, '#0e0820'); ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
  puzTwinkles(VW / 2, 175, 330, 60, '#c9a8ff', now, 0.8);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2 + now / 9000, wd = 0.07, len = 260, gr = ctx.createRadialGradient(VW / 2, G.y + G.h / 2, 10, VW / 2, G.y + G.h / 2, len);
    gr.addColorStop(0, whole ? 'rgba(255,224,138,0.5)' : 'rgba(180,140,255,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.globalAlpha = 0.2;
    ctx.beginPath(); ctx.moveTo(VW / 2, G.y + G.h / 2); ctx.arc(VW / 2, G.y + G.h / 2, len, an - wd, an + wd); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the frame: a glow, then two thin lines (gold once it is whole)
  const fc = whole ? '#ffd27a' : '#c9a8ff', fc2 = whole ? '#fff0c0' : '#e6d8ff';
  ctx.save(); ctx.shadowColor = fc; ctx.shadowBlur = 14 * RES; ctx.fillStyle = '#0e0820'; ctx.fillRect(G.x - 6, G.y - 6, G.w + 12, G.h + 12); ctx.restore();
  ctx.strokeStyle = fc; ctx.lineWidth = 2; ctx.strokeRect(G.x - 5, G.y - 5, G.w + 10, G.h + 10); ctx.lineWidth = 1; ctx.strokeStyle = fc2; ctx.strokeRect(G.x - 2.5, G.y - 2.5, G.w + 5, G.h + 5);
  // the portrait, with the pieces still to drop held back; then each drops in and plops
  const falling = new Set(m.drops.filter(d => t < d.at + 520).map(d => d.slot));
  puzDrawPortrait(pr, G.x, G.y, G.w, G.h, falling, '#120a24');
  for (const d of m.drops) {
    const u = (t - d.at) / 520; if (u >= 1.6) continue;
    const c = d.slot % PUZ.cols, r = Math.floor(d.slot / PUZ.cols), cx = G.x + (c + 0.5) * G.w / PUZ.cols, cy = G.y + (r + 0.5) * G.h / PUZ.rows;
    if (u < -0.6) continue;
    if (u < 0) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 6 * RES; puzPath(ctx, d.slot, G.x, G.y, G.w, G.h); ctx.strokeStyle = `rgba(255,240,160,${0.4 + 0.3 * Math.sin(now / 150)})`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); continue; }
    if (u < 0.6) { const k = u / 0.6; puzPiece(ctx, d.slot, cx, cy - 34 * (1 - k * k), G.w, G.h, { a: Math.min(1, k * 3), rot: 0.08 * (1 - k) }); }
    else if (u < 1) { if (!d.chimed) { d.chimed = true; puzChime([784, 988], 0.1, 0.035); } const v = (u - 0.6) / 0.4, q = Math.sin(v * Math.PI * 2) * (1 - v) * 0.16; puzPiece(ctx, d.slot, cx, cy, G.w, G.h, { sx: 1 + q, sy: 1 - q }); }
    else { const v = (u - 1) / 0.6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - v; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, 10 + v * 30, 8 + v * 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); puzTwinkles(cx, cy, 20, 8, PUZ.gold, now, 1 - v); }
  }
  // the piece picked with the arrows or the mouse
  if (m.sel >= 0) { ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 6 * RES; puzPath(ctx, m.sel, G.x, G.y, G.w, G.h); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
  // the name, the count and its bar
  text(PUZ.name + (whole ? '  ·  WHOLE' : ''), VW / 2, G.y + G.h + 18, whole ? '#ffe9a8' : '#e6d8ff', 13);
  const bx = VW / 2 - 110, by = G.y + G.h + 29; ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, bx, by, 220, 9, 3); ctx.fill();
  ctx.fillStyle = whole ? '#e0b850' : '#b48cff'; if (n) { rrect(ctx, bx + 1, by + 1, 218 * n / PUZ.n, 7, 2.5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, 219, 8, 3); ctx.stroke();
  text(`${n} / ${PUZ.n}`, VW / 2, by + 4.5, '#ffffff', 7);
  // what the picked piece is, or how pieces come
  const sel = m.sel >= 0 ? P.got[m.sel] : undefined;
  const line = m.sel < 0 ? `Every ${PUZ.per} kills of one kind of monster adds a piece (${PUZ.per}, ${PUZ.per * 2}, ${PUZ.per * 3}…)`
    : sel != null ? `Piece ${m.sel + 1}: from ${SPECIES[sel] ? SPECIES[sel].name : 'a monster'}` : `Piece ${m.sel + 1}: still missing`;
  text(line, VW / 2, by + 19, sel != null ? PUZ.gold : '#e8e2f8', 8);
  // the three kinds closest to their next piece (or, once it is whole, what it gave)
  const top = whole ? [] : puzClosest(pr);
  if (whole) {
    const own = typeof hsOwned === 'function' && hsOwned(pr, 'portrait');
    text(own ? 'Whole! Its level card, The Hunters\' Portrait, is yours' : 'Whole! Its level card is waiting in your mailbox', VW / 2, by + 50, '#ffe9a8', 9);
  } else if (!top.length) text('Defeat monsters: their kills count toward their next piece', VW / 2, by + 50, '#e8e2f8', 8);
  else top.forEach((o, i) => {
    const w = 144, x = VW / 2 - (top.length * w + (top.length - 1) * 12) / 2 + i * (w + 12), y = by + 33;   // (just under the line above: the wide 8 x 3 portrait is short)
    ctx.fillStyle = 'rgba(14,8,32,0.9)'; rrect(ctx, x, y, w, 34, 6); ctx.fill(); ctx.strokeStyle = 'rgba(201,168,255,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, 33, 6); ctx.stroke();
    text(SPECIES[o.sp].name, x + 8, y + 11, '#f3e8d6', 8, 'left'); text(`${o.k}/${PUZ.per}`, x + w - 8, y + 11, '#e6d8ff', 7, 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x + 8, y + 20, w - 16, 6); ctx.fillStyle = '#b48cff'; ctx.fillRect(x + 9, y + 21, (w - 18) * o.k / PUZ.per, 4);
  });
  text(`${whole ? '' : 'Whole: a one-of-a-kind LEVEL CARD  ·  '}←↑↓→ look at a piece  ·  Q / E: Journal tabs  ·  Esc close`, VW / 2, 350, '#d8c8f0', 7);
}; }
// ---------------------------------------------------------------- THE LEVEL CARD: The Hunters' Portrait
const PZC = { sp: 'pzpt', art: '008', col: '#ffe08a', el: 'holy', mul: 1.2 };
SPECIES[PZC.sp] = { name: "The Hunters' Portrait", raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Perfect Fit',
  spell: { n: 'Piece by Piece', a: 'nova', el: PZC.el, fx: FX.HOLY, icon: 31, sx: 'jigsaw', mp: 28, cd: 8000, always: true,
    d: 'Puzzle pieces fall on the foes near you', short: 'Piece by Piece: puzzle pieces fall on the foes near you.' } };
// its sprite where a card shows one (the Thorn Dryad); its window shows the picture itself
setTimeout(function wait() { if (!D.monsters[PZC.sp]) { if (D.monsters[PZC.art]) D.monsters[PZC.sp] = D.monsters[PZC.art]; else setTimeout(wait, 400); } }, 0);
HS_NAMES.portrait = "The Hunters' Portrait"; HS_SHORT.portrait = 'Portrait'; HS_SPECIES.portrait = PZC.sp;
HS_INK.portrait = { top: '#fffbe6', mid: '#ffd27a', line: '#14062a' };
HS_FOOT.portrait = L => `${PUZ.n} pieces, every one yours`;
HS_LADDERS.portrait = [[1, 'Falling pieces'], [3, 'Corner piece'], [5, 'Edge pieces'], [7, 'The missing piece'], [10, 'The whole picture']];
HS_POWER_SETS.portrait = [
  [1, 'Falling pieces', 'a puzzle piece falls on up to six foes near you', 0.8, 6],
  [3, 'Corner piece', L => `a moment untouchable, and ${3 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Edge pieces', 'a ring of eight pieces lands round you', 0.3, 8],
  [7, 'The missing piece', 'a great piece on the strongest foe', 1.2, 1],
  [10, 'The whole picture', L => 'the whole picture lands round you, growing every level', L => 1 + L * 0.08, 1],
];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === PZC.sp) { s.name = 'Piece by Piece'; s.el = PZC.el; } return s; }; }
{ const base = cardPassives; cardPassives = c => c && c.sp === PZC.sp ? [['crit', 'Perfect Fit'], ['mana', 'Patient Hands'], ['regen', 'Quiet Evening'], ['last', 'The Last Piece']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: PZC.mul, trait })) : base(c); }
// ITS OWN FRAMES (2026-11-30, the user: "make the portrait its own level Card", "has to fit the theme Puzzle look"; of the puzzle
// mock-ups they took B, "Night puzzle box", and drew it with Gemini). Gemini's pictures are kept as drawn: a violet night cut into
// gold-seamed jigsaw pieces, one piece lifted out and floating over its hole, and the art window shaped as one big jigsaw piece
// (knobs out of its right and bottom). tools/cut_portrait_frame.js cut them out, opened the window, dimmed the socket's gem and
// gave the big card the usual block of three stat boxes (Gemini drew three tiny squares there). Boxes in the pictures' own pixels
// (792 x 1095); grid sets the text size: the big card's six rows fit its panel at 150 art pixels across (128 crowded them); the small
// card's 117 matches the others.
const PZF = { W: 792, H: 1095, win: [78, 194, 445, 471] };
HS_FRAMES.portrait = {
  big: { src: 'assets/card_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 150, pixel: true, name: [60, 54, 567, 124], orb: [717, 85, 30],
    plaque: [518, 189, 729, 246], port: [261.5, 332.5, 140], win: PZF.win, spell: [72, 641, 721, 702], track: [229, 764, 565, 781], blurb: [64, 796, 729, 840],
    ladder: [64, 840, 497, 1036], cols: 1, pow: [517, 859, 601, 920], mp: [633, 859, 717, 920], cd: [517, 952, 717, 1020], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 117, pixel: true, orb: [86, 85.5, 34], tag: [660, 55, 729, 124],
    port: [261.5, 332.5, 183.5, 138.5], win: PZF.win, name: [164, 54, 608, 124], bar: [72, 641, 721, 702],
    cells: [[64, 751, 371, 871], [422, 751, 729, 871], [64, 914, 371, 1033], [422, 914, 729, 1034]], badge: [430, 460] } };
// the card's window: the picture fills the jigsaw window, cut round its focus, the logo (the frame on top gives the window its
// rounded shape)
{ const hp = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (hsTheme(c) !== 'portrait' || !puzPic()) return hp(F, P, cx, cy, rx, ry, k, now, c);
  const im = puzPic(), kk = k / F.grid, ox = cx - F.port[0] * kk, oy = cy - F.port[1] * kk;
  if (!F.win) {   // (a frame without a window of its own: the picture in the round window)
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip(); const h = ry * 2, w = h * PUZ.crop[2] / PUZ.crop[3]; puzPaint(ctx, cx - w / 2, cy - ry, w, h); ctx.restore(); return;
  }
  const m = 6, [x0, y0, x1, y1] = F.win, w = (x1 - x0 + 2 * m) * kk, h = (y1 - y0 + 2 * m) * kk, ar = w / h, IW = im.naturalWidth, IH = im.naturalHeight;
  let ch = IH, cw = ch * ar; if (cw > IW) { cw = IW; ch = cw / ar; }
  const sx = Math.max(0, Math.min(IW - cw, PUZ.focus[0] - cw / 2)), sy = Math.max(0, Math.min(IH - ch, PUZ.focus[1] - ch / 2));
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, sx, sy, cw, ch, ox + (x0 - m) * kk, oy + (y0 - m) * kk, w, h); ctx.restore();
}; }
// THE SPELL: pieces of the picture fall from the sky
{ const df = drawFx; drawFx = f => {
  if (!f.puzFall) return df(f);
  if (f.t < 0) return;
  const k = Math.min(1, f.t / 360), u = Math.max(0, (f.t - 360) / Math.max(1, f.dur - 360)), S = f.size, y = f.y - f.drop * (1 - k * k);
  const q = k >= 1 && u < 0.4 ? Math.sin(u / 0.4 * Math.PI * 2) * (1 - u / 0.4) * 0.18 : 0;
  puzPiece(ctx, f.slot, f.x, y - S * 0.2, S * PUZ.cols, S * PUZ.rows, { a: Math.min(1, f.t / 120) * (1 - Math.max(0, (u - 0.5) / 0.5)), sx: 1 + q, sy: 1 - q, rot: f.rot * (1 - k), glow: true });
}; }
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'jigsaw' ? jigsawCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function jigsawCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = PZC.col, b = sp.power * spellMult(a, sp, link, boost);
  const opts = (extra = {}) => Object.assign({ base: b, el: PZC.el, status: true, spell: true, pop: 150, push: 30 }, extra);
  const piece = (x, y, d, size = 20) => world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x, y, t: -d, dur: 1000, size, drop: 70 + size, rot: (Math.random() - 0.5) * 0.8 });
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'PIECE BY PIECE · THE WHOLE PICTURE' : 'PIECE BY PIECE', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a));
  // falling pieces: one on each of up to six foes near you
  foes.slice(0, 6).forEach((o, i) => { const d = 80 + i * 90; piece(o.x, o.y, d); strike(world, a, o.x, o.y, 22, d + 360, opts({ base: b * 0.8 })); });
  if (!foes.length) for (let i = 0; i < 3; i++) piece(a.x + (i - 1) * 26, a.y + 10, 80 + i * 90, 16);
  // corner piece: a moment untouchable, and a little HP back
  if (L >= 3) world.timers.push({ t: 380, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (3 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'corner piece', col); } });
  // edge pieces: a ring of eight lands round you
  if (L >= 5) for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, x = a.x + Math.cos(an) * 70, y = a.y + Math.sin(an) * 42, d = 600 + i * 50; piece(x, y, d, 16); strike(world, a, x, y, 26, d + 360, opts({ base: b * 0.3, pop: 110 })); }
  // the missing piece: a great one on the strongest foe
  if (L >= 7 && foes.length) { const big = foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p), d = 950; piece(big.x, big.y, d, 38); say(big.x, big.y - 60, d + 360, 'the missing piece!', '#ffffff');
    world.timers.push({ t: d + 360, fn: () => { world.rings.push({ x: big.x, y: big.y, r: 40, t: 0, col }); } }); strike(world, a, big.x, big.y, 50, d + 360, opts({ base: b * 1.2, pop: 200 })); }
  // the whole picture: pieces all round you, and one hit that grows every level
  if (L >= 10) { const d = 1300; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2, rr = 40 + (i % 3) * 26; piece(a.x + Math.cos(an) * rr, a.y + Math.sin(an) * rr * 0.6, d + i * 30, 18); }
    world.timers.push({ t: d + 700, fn: () => world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }) });
    strike(world, a, a.x, a.y, 110, d + 700, opts({ base: b * (1 + L * 0.08), pop: 220 })); say(a.x, a.y - 80, d + 700, 'the whole picture!', '#ffffff'); }
}
// WITH LAYER AND KI (levelcast.js): its spectacle borrows the star card's soft gold light; its twists are its own
//   FRAMED (Layer)          foes near are drawn together into a frame and held still a moment, then a great piece lands on them
//   MISSING PIECES (Ki)     for 8 s each foe you defeat drops a little piece that gives back 3% of your HP
const PZC_KI = { ms: 8000, heal: 0.03 };
if (typeof LCOMBO === 'object') LCOMBO.ki.portrait = 20;
{ const lt = lcTheme; lcTheme = (a, sp) => { const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null; return c && hsTheme(c) === 'portrait' && !(sp && sp.hholy) ? 'star' : lt(a, sp); }; }
{ const lc = lcCombo; lcCombo = (world, a, sp, mode) => {
  const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  if (!(c && hsTheme(c) === 'portrait' && sp && sp.sx === 'jigsaw')) return lc(world, a, sp, mode);
  const tag = (s2, col2) => { if (LCAST.cut0) { LCAST.cut0.tag = s2; LCAST.cut0.tagCol = col2; } floatText(world, a.x, a.y - 58, s2, col2, 10); };
  if (mode === 'ki') {
    const cost = LCOMBO.ki.portrait; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; }
    a.chi -= cost; tag('SOUL BURST', '#ffe9a8'); PZC_KI.until = performance.now() + PZC_KI.ms; floatText(world, a.x, a.y - 72, 'MISSING PIECES', PZC.col, 9); return;
  }
  tag('RESONANCE', PZC.col);
  const tp = lcTarget(world, a), el = a.layerEl || PZC.el, base = sp.power * (typeof spellMult === 'function' ? spellMult(a, sp) : 1);
  const near = enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 200);
  for (const o of near) { if (!o.heavy) { o.x += (tp.x - o.x) * 0.5; o.y += (tp.y - o.y) * 0.5; } o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1200); o.vx = o.vy = 0; if (typeof setAnim === 'function') setAnim(o, 'hurt'); }
  world.rings.push({ x: tp.x, y: tp.y, r: 60, t: 0, col: PZC.col });
  floatText(world, tp.x, tp.y - 50, 'FRAMED', PZC.col, 10);
  world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: tp.x, y: tp.y, t: -500, dur: 1100, size: 40, drop: 110, rot: 0.3 });
  world.timers.push({ t: 860, fn: () => { if (GAME.world !== world) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 90) dealDamage(world, a, o, { base: base * 0.9, el, spell: true, pop: 180 }); } });
}; }
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => {
  const r = ok(game, w, m);
  if (PZC_KI.until > performance.now() && m && !m.ally && w && w.player && !w.player.dead) {
    w.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: m.x, y: m.y, t: 0, dur: 800, size: 14, drop: 30, rot: 0.4 });
    heal(w, w.player, Math.round(w.player.maxHp * PZC_KI.heal), true);
  }
  return r;
}; }
// THE SOUL ALTAR shows its path beside the others
if (typeof SALT === 'object') { SALT.order.push('portrait'); SALT.short.portrait = 'Portrait'; }
{ const sp0 = soulAltarPaths; soulAltarPaths = pr => {
  const out = sp0(pr), o = typeof hsOwned === 'function' && hsOwned(pr, 'portrait'), mailed = !!(pr.mailKeys || {})[PUZ.mail], n = puzCount(pr);
  out.portrait = { open: true, how: `Finish the Hunters' Portrait (Journal ▸ PORTRAIT): a piece for every ${PUZ.per} kills of one kind`,
    steps: [[n >= PUZ.n || mailed || o, `Pieces ${n} / ${PUZ.n}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
    line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `pieces ${n} / ${PUZ.n}`, f: o ? 1 : mailed ? 0.9 : 0.85 * n / PUZ.n };
  return out;
}; }
{ const ss = saltShort; saltShort = (t, p, pr) => t === 'portrait' && !/yours|mailbox/.test(p.line) ? `${puzCount(pr)}/${PUZ.n}` : ss(t, p, pr); }

;
// ==== js/riftguard.js ====
'use strict';
// RIFT GUARD (2026-11-30, a player's report: "since the weekly reset every raid and the tower is a black screen"). It could not be
// made to happen here, so this is the safety net. A black screen is what drawScene leaves when it throws part-way through
// (main.js: it fills the screen dark first), and the game looks frozen though frame() keeps running. While you are in a raid,
// the tower, a rift or the Dark Court (w.rift), an error in the world's update or drawing is caught. After RGUARD.max frames in a
// row with an error, you are set back outside with a calm word, and the error is kept (localStorage zch_rifterr, the newest
// RGUARD.keep) so it can be read back and fixed. Anywhere else, errors go on exactly as before.
const RGUARD = { max: 3, keep: 5, bad: 0, key: 'zch_rifterr' };
function rguardNote(where, e) {
  const w = window.GAME && GAME.world, Rf = w && w.rift, pr = window.GAME && GAME.profile;
  const rec = { at: new Date().toISOString(), where, msg: String((e && e.message) || e), stack: String((e && e.stack) || '').split('\n').slice(0, 6).join(' | '),
    run: Rf ? (Rf.raid ? 'raid:' + Rf.raid + (Rf.weekly ? ':' + Rf.weekly : '') + (Rf.echo ? ':echo' : '') : Rf.tower ? 'tower:' + Rf.floor : Rf.evil ? 'court' : 'rift') : '-',
    lv: pr ? pr.lv : 0, build: window.ZCH_BUILD || 'dev', touch: typeof TOUCH !== 'undefined' && !!TOUCH.on };
  console.error('RIFT GUARD:', rec);
  try { const L = JSON.parse(localStorage.getItem(RGUARD.key) || '[]'); L.unshift(rec); localStorage.setItem(RGUARD.key, JSON.stringify(L.slice(0, RGUARD.keep))); } catch (e2) {}
}
// out of the run: the run's own way out first; if even that fails, straight back to the world outside, at your door
function rguardOut() {
  const game = window.GAME; RGUARD.bad = 0;
  try { exitRift(game); }
  catch (e) {
    rguardNote('exit', e);
    try { const out = game.outside, p = game.world.player; if (out && p) { if (!out.actors.includes(p)) out.actors.push(p); out.player = p; p.dead = false; p.state = 'free'; p.hp = Math.max(1, p.hp || 1); game.world = out; game.outside = null; sendHome(out, p); } } catch (e2) {}
  }
  try { game.menu = null; game.toast('Something went wrong in there, so you are back outside. Nothing you earned was lost.', '#ffe9a8'); game.toast('SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT sends what went wrong, so it can be fixed', '#c9c1a8'); } catch (e) {}
}
const rguardIn = () => !!(window.GAME && GAME.scene === 'world' && GAME.world && GAME.world.rift);
function rguardFail(where, e) {
  rguardNote(where, e);
  if (++RGUARD.bad >= RGUARD.max) rguardOut();
}
{
  const up = updateWorldScene;
  // (a frame counts as good only when both its update and its drawing ran without an error)
  updateWorldScene = dt => { RGUARD.upErr = false; if (!rguardIn()) return up(dt); try { return up(dt); } catch (e) { RGUARD.upErr = true; rguardFail('update', e); } };
  const dr = drawScene;
  drawScene = now => {
    if (!rguardIn()) { RGUARD.bad = 0; return dr(now); }
    try { const r = dr(now); if (!RGUARD.upErr) RGUARD.bad = 0; return r; } catch (e) { rguardFail('draw', e); }
  };
}

;
// ==== js/langpick.js ====
'use strict';
// LANGUAGE PICKER + KEEP / REVERT (2026-12-02, the user: "able to pick what language you choose before you start the game,
// 1st time have to go into settings to change back add a revert button with 5 second screen to make sure").
//   FIRST RUN  before the title screen, a list of the game's languages, each written in its own language (Español, 日本語…)
//              with its English name beside it; the cursor starts on the device's own language. It shows once: on a browser or
//              phone with no hero saved and no language chosen yet (SET.langPicked, settings.js's zch_settings). A player who
//              already has a hero never sees it (they are marked as having chosen).
//   SETTINGS   the LANGUAGE row (DISPLAY tab) opens the same list (it used to step through the languages with left / right).
//   KEEP?      choosing a language that changes the words on screen shows them at once, with a 5 second countdown: "Keep this
//              language?" in the new language and in English, KEEP and REVERT. Nothing pressed in 5 seconds = back to the
//              language before (like a screen-resolution confirm), so a player who picked one they cannot read gets back.
//              Revert (or Esc) returns to the list. Only KEEP saves the choice (SET.lang), so closing the game mid-countdown
//              keeps the old language too.
// Keys: up / down choose, Enter picks (Space too while nothing is typed; letters go into the SEARCH below), Esc back (Settings only); on KEEP?: left / right / Tab move,
// Enter picks the lit button, Esc reverts. A gamepad works through its menu keys. Mouse: pointing lights a row or button, a
// click picks it. Touch: a tap picks. The first press after a screen opens is ignored (LPK.guard), so a double press can't
// keep a language by accident; REVERT is the lit button at first.
// Loaded last (boot.js), so it wraps the title screen and the Settings page from outside.
const LPK = { cur: null, guard: 350, wait: 5000, W: 316, rh: 17, qMax: 16 };
// the few lines of these two screens, in every language (the dictionaries do not know new text yet, and these must read right
// before a dictionary has loaded)
const LPK_T = {
  en:  { keep: 'Keep', revert: 'Revert', ask: 'Keep this language?', back: 'Going back in {n}…', pick: 'Choose your language' },
  es:  { keep: 'Mantener', revert: 'Revertir', ask: '¿Mantener este idioma?', back: 'Volviendo en {n}…', pick: 'Elige tu idioma' },
  pt:  { keep: 'Manter', revert: 'Reverter', ask: 'Manter este idioma?', back: 'Voltando em {n}…', pick: 'Escolha seu idioma' },
  fr:  { keep: 'Garder', revert: 'Annuler', ask: 'Garder cette langue ?', back: 'Retour dans {n}…', pick: 'Choisissez votre langue' },
  de:  { keep: 'Behalten', revert: 'Zurück', ask: 'Diese Sprache behalten?', back: 'Zurück in {n}…', pick: 'Wähle deine Sprache' },
  fil: { keep: 'Panatilihin', revert: 'Ibalik', ask: 'Panatilihin ang wikang ito?', back: 'Babalik sa loob ng {n}…', pick: 'Piliin ang iyong wika' },
  ja:  { keep: 'このまま', revert: '元に戻す', ask: 'この言語にしますか？', back: '{n}秒後に元に戻ります…', pick: '言語を選んでください' },
  vi:  { keep: 'Giữ', revert: 'Hoàn tác', ask: 'Giữ ngôn ngữ này?', back: 'Quay lại sau {n} giây…', pick: 'Chọn ngôn ngữ của bạn' },
};
const LPK_EN = { en: '', auto: 'Device language', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', fil: 'Filipino', ja: 'Japanese', vi: 'Vietnamese' };
// SEARCH (2026-12-02, the user: "have an easy search function for language"): typing filters the list at once. A language is
// found by its own name, its English name, its code or a few other names people type (accents and capitals do not matter:
// "espanol", "castellano", "tagalog", "nihongo", "brasil"...). On a phone a tap on the search box brings up its keyboard
// (phonetype.js). Backspace takes off a letter, Esc clears the search first (then goes back, in Settings).
const LPK_ALSO = { en: 'english ingles anglais englisch eigo 英語', auto: 'auto device system phone automatic',
  es: 'spanish castellano espanol espagnol spanisch スペイン語', pt: 'portuguese portugues brasil brazil brazilian ポルトガル語',
  fr: 'french francais francaise フランス語', de: 'german deutsch allemand aleman ドイツ語',
  fil: 'filipino pilipino tagalog philippines pinoy tl', ja: 'japanese nihongo nippongo japan japones japonais 日本語 にほんご',
  vi: 'vietnamese tieng viet viet nam vietnam vietnamien vietnamita ベトナム語' };
const lpkFold = str => String(str).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// the rows that match the search (indices into LANGS)
function lpkMatches(q) {
  const f = lpkFold(q).trim(), all = LANGS.map((L, i) => i); if (!f) return all;
  const words = i => { const L = LANGS[i]; return lpkFold(`${L[0]} ${L[1]} ${LPK_EN[L[0]] || ''} ${LPK_ALSO[L[0]] || ''}`); };
  // (a name that STARTS with what was typed first: "e" finds English and Español, not every name with an e in it; if no
  // name starts so, any name that holds it)
  const starts = all.filter(i => words(i).split(/[\s·]+/).some(w => w.startsWith(f)) || words(i).startsWith(f));
  return starts.length ? starts : all.filter(i => words(i).includes(f));
}
const lpkCode = want => (want === 'auto' ? langAuto() : want || 'en');
const lpkT = code => LPK_T[code] || LPK_T.en;
// text drawn as written: tr() (i18n.js) leaves alone what is already in I18N.out, so "Keep" stays English on the English line
function lpkText(str, x, y, col, size, align = 'center') { str = String(str); try { I18N.out.add(str); } catch (e) {} text(str, x, y, col, size, align); }
function lpkTitle(str, y, size) { str = String(str); try { I18N.out.add(str); } catch (e) {} goldTitle(str, VW / 2, y, size, performance.now()); }
const lpkMoved = S => { const mv = mouse.x !== S.mx || mouse.y !== S.my; S.mx = mouse.x; S.my = mouse.y; return mv; };
const lpkEat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
// open the list. mode 'first' (before the title) or 'settings' (m: the pause menu showing Settings)
function lpkOpen(mode, m) {
  const want = mode === 'first' ? langAuto() : SET.lang || 'en';
  LPK.cur = { mode, m, stage: 'list', q: '', typing: false, sel: Math.max(0, LANGS.findIndex(L => L[0] === want)), at: performance.now(), mx: mouse.x, my: mouse.y };
  if (m) m.view = 'langpick';
}
function lpkClose() {
  const C = LPK.cur; LPK.cur = null; if (!C) return;
  if (C.mode === 'first') { SET.langPicked = 1; setSave(); }
  else if (C.m) { C.m.view = 'settings'; C.m.t = 0; }
}
// (the panel keeps its height while the search narrows the list, so it never jumps; the search box sits under the heading)
function lpkListBox() {
  const n = LANGS.length, W = LPK.W, H = 76 + n * LPK.rh + 22, x = Math.round((VW - W) / 2), y = Math.round((VH - H) / 2);
  return { x, y, w: W, h: H, rowY: i => y + 76 + i * LPK.rh + LPK.rh / 2, field: { x: x + 26, y: y + 49, w: W - 52, h: 17 } };
}
function lpkAskBox() { const W = 330, H = 158; return { x: Math.round((VW - W) / 2), y: Math.round((VH - H) / 2), w: W, h: H }; }
function lpkBtn(i) {
  const C = LPK.cur, B = lpkAskBox(), code = C ? C.code : 'en', T = lpkT(code), E = LPK_T.en;
  const label = code === 'en' ? (i ? E.revert : E.keep) : (i ? `${T.revert} · ${E.revert}` : `${T.keep} · ${E.keep}`);
  return { x: VW / 2 - 132 + i * 140, y: B.y + B.h - 32, w: 124, h: 20, label, primary: !!C && C.bsel === i, col: i ? '#c8d0de' : '#8fffb0' };
}
// a language was chosen from the list
function lpkChoose(want) {
  const C = LPK.cur; C.typing = false;
  const prev = SET.lang || 'en';
  if (lpkCode(want) === lpkCode(prev)) {   // (the words on screen stay the same: nothing to confirm)
    if (want !== prev) { SET.lang = want; setSave(); langSet(want); }
    return lpkClose();
  }
  Object.assign(C, { stage: 'ask', want, prev, code: lpkCode(want), bsel: 1, at: performance.now() });
  langSet(want);   // (shown at once; SET.lang is saved only on KEEP)
}
function lpkKeep() { const C = LPK.cur; SET.lang = C.want; setSave(); try { GAME.toast(`${langLabel(C.want)} ✓`, '#8fffb0'); } catch (e) {} lpkClose(); }
function lpkRevert() {
  const C = LPK.cur; langSet(C.prev);
  Object.assign(C, { stage: 'list', at: performance.now() });
}
// true while one of the two screens is up (the screen under it then gets no input)
function lpkUpdate() {
  const C = LPK.cur; if (!C) return false;
  const now = performance.now(), mv = lpkMoved(C);
  if (C.stage === 'ask' && now - C.at >= LPK.wait) { lpkEat(); lpkRevert(); return true; }   // (5 seconds, nothing pressed: back)
  if (now - C.at < LPK.guard) { lpkEat(); return true; }
  const ok = hit('Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyF'), back = hit('Escape', 'Backspace');
  if (C.stage === 'list') {
    const B = lpkListBox(), F = B.field, inF = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h;
    // the search: typed letters (a keyboard, or the phone's keyboard through phonetype.js) go into it (a space only after a letter)
    const q0 = C.q;
    for (const ch of typed) if (ch.length === 1 && ch >= ' ' && (ch !== ' ' || C.q) && C.q.length < LPK.qMax) C.q += ch;
    let doBack = false;
    if (hit('Backspace')) { if (C.q) C.q = C.q.slice(0, -1); else doBack = C.mode === 'settings'; }
    if (hit('Escape')) { if (C.q) C.q = ''; else doBack = C.mode === 'settings'; }
    // (a click or tap on the box starts typing, which brings a phone's keyboard up; the ✕ at its end clears it)
    if (mouse.click && inF) { if (C.q && mouse.x > F.x + F.w - 16) C.q = ''; else C.typing = true; }
    const vis = lpkMatches(C.q); C.vis = vis;
    if (C.q !== q0 && vis.length && !vis.includes(C.sel)) C.sel = vis[0];   // (the cursor goes to the first match)
    const at = vis.indexOf(C.sel), n = vis.length;
    if (n && hit('ArrowUp')) C.sel = vis[at < 0 ? 0 : (at + n - 1) % n];
    if (n && hit('ArrowDown')) C.sel = vis[at < 0 ? 0 : (at + 1) % n];
    // (Enter picks the lit row, or the first match; Space picks only while nothing is typed, so it can go into the search)
    const go = hit('Enter', 'NumpadEnter') || (hit('Space') && !q0 && !C.q);
    let pick = go && n ? (vis.includes(C.sel) ? C.sel : vis[0]) : null;
    vis.forEach((li, i) => {
      const ry = B.rowY(i), inRow = mouse.x >= B.x + 10 && mouse.x < B.x + B.w - 10 && mouse.y >= ry - LPK.rh / 2 && mouse.y < ry + LPK.rh / 2;
      if (inRow && mv) C.sel = li;
      if (inRow && mouse.click) pick = li;
    });
    lpkEat();
    if (pick != null) lpkChoose(LANGS[pick][0]);
    else if (doBack) lpkClose();
    return true;
  }
  const K = lpkBtn(0), R = lpkBtn(1), over = b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
  let pick = null;
  if (mouse.click && over(K)) pick = 0; else if (mouse.click && over(R)) pick = 1;
  else if (back) pick = 1; else if (ok) pick = C.bsel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) C.bsel = 1 - C.bsel;
  if (mv && over(K)) C.bsel = 0; else if (mv && over(R)) C.bsel = 1;
  lpkEat();
  if (pick === 0) lpkKeep(); else if (pick === 1) lpkRevert();
  return true;
}
function lpkDraw(now) {
  const C = LPK.cur; if (!C) return;
  ctx.save();
  const fade = Math.min(1, (now - C.at) / 220);   // (a soft fade in for each screen)
  ctx.fillStyle = `rgba(6,6,14,${C.mode === 'first' ? 0.55 : 0.7})`; ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 0.35 + 0.65 * fade;
  if (C.stage === 'list') lpkDrawList(C, now); else lpkDrawAsk(C, now);
  ctx.restore();
}
function lpkDrawList(C, now) {
  const B = lpkListBox(), cur = lpkCode(SET.lang || 'en');
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(lpkT(cur).pick, B.y + 22, 12);
  // under it, "choose your language" gently in each of the others in turn
  const others = Object.keys(LPK_T).filter(c => c !== cur), k = Math.floor(now / 2400) % others.length, ph = (now % 2400) / 2400;
  const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(1, ph * 5, (1 - ph) * 5);
  lpkText(LPK_T[others[k]].pick, VW / 2, B.y + 38, '#d8d0e8', 8);
  ctx.globalAlpha = a;
  // the search box: what is typed, a soft blinking caret and a ✕ to clear; empty, it says how to search
  { const F = B.field, on = C.typing || !!C.q, touch = typeof TOUCH !== 'undefined' && TOUCH.on, cy = F.y + F.h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#9fd8ff' : 'rgba(200,192,216,0.45)'; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
    lpkText('⌕', F.x + 9, cy, '#c8c0d8', 9);
    if (C.q) {
      lpkText(C.q, F.x + 18, cy, '#ffffff', 8.5, 'left');
      if (Math.floor(now / 530) % 2 === 0) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(F.x + 19 + textW(C.q, 8.5), cy - 5, 1, 10); }
      lpkText('✕', F.x + F.w - 9, cy, '#e8e2cf', 8);
    } else lpkText(touch ? 'Tap here to search' : 'Type to search…', F.x + 18, cy, '#b8b0c8', 7.5, 'left');
  }
  const vis = C.vis || lpkMatches(C.q || '');
  if (!vis.length) {
    lpkText(`No language matches "${C.q}"`, VW / 2, B.rowY(2), '#ffe9a8', 8.5);
    lpkText('Backspace or ✕ clears the search', VW / 2, B.rowY(3), '#c8c0d8', 7.5);
  }
  vis.forEach((li, i) => {
    const L = LANGS[li], ry = B.rowY(i), sel = li === C.sel, mine = C.mode === 'settings' && L[0] === (SET.lang || 'en');
    if (sel) { ctx.fillStyle = 'rgba(159,216,255,0.16)'; rrect(ctx, B.x + 14, ry - LPK.rh / 2 + 1, B.w - 28, LPK.rh - 2, 4); ctx.fill(); }
    lpkText(L[0] === 'auto' ? langLabel('auto') : L[1], B.x + 26, ry, sel ? '#ffffff' : '#e8e2cf', 9, 'left');
    lpkText(`${LPK_EN[L[0]] || ''}${mine ? '  ✓' : ''}`, B.x + B.w - 26, ry, sel ? '#9fd8ff' : '#c8c0d8', 7.5, 'right');
  });
  lpkText(C.mode === 'first' ? 'Type to search · ↑↓ choose · Enter or tap to pick' : 'Type to search · ↑↓ choose · Enter or tap to pick · Esc back', VW / 2, B.y + B.h - 14, '#c8c0b0', 7);
}
function lpkDrawAsk(C, now) {
  const B = lpkAskBox(), T = lpkT(C.code), E = LPK_T.en, en = C.code === 'en';
  const left = Math.max(0, LPK.wait - (now - C.at)), n = Math.max(1, Math.ceil(left / 1000));
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(T.ask, B.y + 25, 12);
  if (!en) lpkText(E.ask, VW / 2, B.y + 42, '#e8e2cf', 8);
  lpkText(String(n), VW / 2, B.y + 64, '#ffe9a8', 16);
  lpkText(T.back.replace('{n}', n), VW / 2, B.y + 86, '#f0e6d2', 8);
  lpkText(`Going back to ${langLabel(C.prev)} in ${n}…`, VW / 2, B.y + 99, '#c8c0d8', 7);
  // the time left, as a calm line that shortens
  const bw = B.w - 60, bx = B.x + 30, by = B.y + B.h - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, bx, by, bw, 3, 1.5); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; rrect(ctx, bx, by, Math.max(2, bw * left / LPK.wait), 3, 1.5); ctx.fill();
  for (const i of [0, 1]) { const b = lpkBtn(i); try { I18N.out.add(b.label); } catch (e) {} popupButton(b, now); }
}
// FIRST RUN: the title screen's first frame opens the list (a player with a hero is marked as having chosen, and never sees it)
{
  const bu = MAIN_MENU_UPDATE.title, bd = MAIN_MENU_DRAW.title; let checked = false;
  MAIN_MENU_UPDATE.title = (g, m, d) => {
    if (!checked) {
      checked = true;
      if (!SET.langPicked) { if (g.saved) { SET.langPicked = 1; setSave(); } else lpkOpen('first', null); }
    }
    if (LPK.cur && LPK.cur.mode === 'first') { lpkUpdate(); return; }
    return bu(g, m, d);
  };
  // (the title's own menu waits underneath until a language is chosen; the town behind it still shows)
  MAIN_MENU_DRAW.title = (g, m, t) => (LPK.cur && LPK.cur.mode === 'first' ? lpkDraw(t) : bd(g, m, t));
}
// SETTINGS: the LANGUAGE row opens the list (the pause menu's own view 'langpick', so the menu under it is never swapped out)
{
  const R = SET_ROWS.find(r => r.id === 'lang');
  if (R) { R.steps = null; R.label = () => langLabel(SET.lang || 'en'); R.act = () => { const g = window.GAME; if (g && g.menu) lpkOpen('settings', g.menu); }; }
  const up = updatePause, dp = drawPause;
  updatePause = (game, m, dt) => {
    if (m.view === 'langpick') { if (!LPK.cur || LPK.cur.m !== m) { m.view = 'settings'; return; } lpkUpdate(); return; }
    return up(game, m, dt);
  };
  drawPause = (game, m, now) => {
    if (m.view !== 'langpick') return dp(game, m, now);
    m.view = 'settings'; try { dp(game, m, now); } finally { m.view = 'langpick'; }   // (the Settings page, under the dim)
    lpkDraw(now);
  };
}
// (a phone shows its keyboard only from inside a tap: a tap on the search box opens phonetype.js's hidden text box at once)
addEventListener('pointerup', e => {
  const C = LPK.cur; if (!C || C.stage !== 'list' || e.pointerType === 'mouse' || typeof window.ptOpen !== 'function') return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height, F = lpkListBox().field;
  if (x >= F.x && x < F.x + F.w && y >= F.y && y < F.y + F.h) { C.typing = true; window.ptOpen(); }
});

// FONTS PER LANGUAGE (2026-12-02, Vietnamese added): the cozy font, Fredoka, has no ơ, ư, ạ, ệ and most other Vietnamese
// letters, so a Vietnamese word would mix two fonts letter by letter. While a language listed here is on, the game's text uses
// a font that has all its letters: Baloo 2 (assets/fonts/Baloo2.ttf, SIL Open Font License; round and soft like Fredoka, the
// user said "yes download it" for a rounder one, 2026-12-02), with Lato ("ZCH Lato", talkcircuit.js) behind it until it has
// loaded; any other language gets the font back. core.js FONT is swapped and its label caches dropped (TEXT_MEMO follows FONT by itself). Checked each
// frame, so Fredoka finishing its load later (core.js sets FONT then) can't undo it.
const LPK_FONT = { vi: '"ZCH Baloo 2", "ZCH Lato", Tahoma, Verdana, sans-serif' };
try { new FontFace('ZCH Baloo 2', 'url(assets/fonts/Baloo2.ttf)', { weight: '400 800' }).load().then(f => { document.fonts.add(f); LPK_FS.ready = false; }).catch(() => {}); } catch (e) {}
// (its line in the credits, beside the game's other fonts)
try { if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Baloo/.test(r.name))) { const at = CREDITS.findIndex(r => /^Fredoka/.test(r.name)) + 1; CREDITS.splice(at > 0 ? at : CREDITS.length, 0, { name: 'Baloo 2 (the font for Vietnamese)', sub: 'The Baloo 2 Project Authors (Ek Type) · SIL Open Font License 1.1' }); } } catch (e) {}
const LPK_FS = { base: null, ready: false };
(function lpkFontTick() {
  requestAnimationFrame(lpkFontTick);
  try {
    const want = typeof I18N !== 'undefined' && LPK_FONT[I18N.lang], over = Object.values(LPK_FONT).includes(FONT);
    if (!over) LPK_FS.base = FONT;
    const set = f => { FONT = f; PIX.clear(); TEXTW_MEMO.clear(); };
    if (want && FONT !== want) set(want);
    else if (!want && over) set(LPK_FS.base || '"Fredoka", Tahoma, Verdana, sans-serif');
    // (labels drawn before Lato had loaded used Tahoma: all drawn again once, when it is there)
    if (!LPK_FS.ready && document.fonts && document.fonts.check('12px "ZCH Baloo 2"')) { LPK_FS.ready = true; PIX.clear(); TEXTW_MEMO.clear(); }
  } catch (e) {}
})();
// (and a single label with Vietnamese letters while another language is on, such as "Tiếng Việt" in the language list or the
// LANGUAGE row, is drawn in that font too, so no word is half one font and half another)
const LPK_VI_RE = /[ăđơưĂĐƠƯẠ-ỹ]/;
{
  const pt = pixText, tw = textW;
  const withLato = (str, fn) => {
    if (typeof str !== 'string' || !LPK_VI_RE.test(str) || FONT === LPK_FONT.vi) return fn();
    const f = FONT; FONT = LPK_FONT.vi; try { return fn(); } finally { FONT = f; }
  };
  pixText = (str, ...a) => withLato(str, () => pt(str, ...a));
  textW = (str, ...a) => withLato(str, () => tw(str, ...a));
}

;
// ==== js/invcards.js ====
'use strict';
// TWO INVASION LEVEL CARDS (2026-12-02, the user's design; plan, mock-ups and every answer in DESIGN.md "Invasion level cards").
// Level cards like the Star and the Moon (hollowsoul.js, starmoon.js): no rank, they level for ever from kills, one each,
// and they only work while they sit in the level slot (lvslot.js, key 4). Both come by letter from the God of War:
//   THE GATE CARD (armoury)  survive 10 invasions (the Pact of the Gods, invasion.js). Its spell opens golden gates in the
//                            air behind you and looses a volley of weapons, drawn from the game's own weapon icons, at foes.
//                            Frame: Gemini's weapon throne with the king's sword in its arch (the user's picks).
//   THE COMBO CARD (chain)   win 10 invasions as the invader. Always on while equipped: longer strings, higher launchers,
//                            juggles that last, blows that slam airborne foes into the ground, spells cast mid-combo that hit
//                            harder; key 4 casts its finisher, which lifts the foes round you and slams them down.
//                            Frame: Gemini's fight scene (a launch, an air juggle, a slam).
// The user will choose the names later: every name lives in IVC.names, nowhere else.
const IVC = {
  names: { armoury: { card: "War God's Armoury", short: 'Armoury', spell: 'Hundred Gates' },
    chain: { card: 'The Unbroken Chain', short: 'Chain', spell: 'Last Link' } },
  need: 10,
  armoury: { sp: 'ivgate', art: '017', col: '#ffd76a', el: 'holy', key: 'invArmoury' },
  chain: { sp: 'ivchain', art: '021', col: '#ff6a5a', el: 'earth', key: 'invChain' },
  // the weapon icons the gates throw (Zenonia 2 item sheet, rows 0-1: swords, sabres, daggers)
  weapons: [2, 5, 9, 11, 12, 15, 20, 24, 27, 30, 33, 36, 39, 40, 43, 47, 50],
  // the combo card: how many blows before the launcher (it swaps the 3rd-blow launcher for more blows until then)
  string: 6, slamAfter: 6,
};
const ivName = (th, k) => IVC.names[th][k];

// ---------------------------------------------------------------- the two species (their cards' spells)
SPECIES[IVC.armoury.sp] = { name: ivName('armoury', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Treasury Eye',
  spell: { n: ivName('armoury', 'spell'), a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'ivgates', mp: 30, cd: 9000, always: true,
    d: 'Golden gates open in the air behind you and loose a volley of weapons at your foes',
    short: `${ivName('armoury', 'spell')}: golden gates loose a volley of weapons.` } };
SPECIES[IVC.chain.sp] = { name: ivName('chain', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Open Guard',
  spell: { n: ivName('chain', 'spell'), a: 'nova', el: 'earth', fx: FX.HOLY, icon: 31, sx: 'ivlastlink', mp: 26, cd: 8000, always: true,
    d: 'The foes round you are lifted into the air and slammed into the ground; a longer combo hits harder',
    short: `${ivName('chain', 'spell')}: lift the foes round you and slam them down.` } };
// their pictures where a card shows a creature (the Cursed Blade and the Dark Knight; the banks may load a moment after this)
setTimeout(function ivWait() {
  let ok = true;
  for (const k of ['armoury', 'chain']) { const S = IVC[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } }
  if (!ok) setTimeout(ivWait, 400);
}, 0);
for (const th of ['armoury', 'chain']) { HS_NAMES[th] = ivName(th, 'card'); HS_SHORT[th] = ivName(th, 'short'); HS_SPECIES[th] = IVC[th].sp; }
HS_PALS.armoury = HS_HOLY;
HS_INK.armoury = { top: '#fff6d0', mid: '#f0b838', line: '#3a0408' };
HS_INK.chain = { top: '#ffffff', mid: '#d8dce8', line: '#3a060c' };
HS_PANEL.armoury = { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' };
HS_PANEL.chain = { edge: ['#0a0204', '#eceef4', '#9aa0b0', '#8a2234', '#1a0408'], fill: '#110c1c' };
HS_FOOT.armoury = L => `${IVG.count} gates${L >= 5 ? ', two volleys' : ''}`;
HS_FOOT.chain = L => 'full combos while equipped';

// ---------------------------------------------------------------- the frames (Gemini's pictures, cut by the build of 2026-12-02)
// Boxes in the pictures' own pixels. The throne's arch and the fight scene are part of the pictures, so no creature is drawn
// in their windows (hsPortrait, below). grid sets the text size (108 art pixels across the big card, 117 the small one).
// (2026-12-05: the ladder boxes' right edge was 390-392, past the stat plate's drawn edge at about 370 in both pictures, so the
// panel's words ran under the plate; now 362)
HS_FRAMES.armoury = {
  big: { src: 'assets/card_frame_armoury_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [127, 29, 460, 81], orb: [525.5, 53, 30],
    plaque: [403, 125, 563, 179], port: [290.5, 360.5, 40], spell: [16, 506, 568, 541], track: [19, 557, 564, 567], blurb: [30, 580, 392, 670],
    ladder: [30, 672, 362, 862], cols: 1, pow: [402, 707, 467, 774], mp: [495, 708, 561, 773], cd: [402, 802, 562, 861], ink: '#fff4d8', soft: '#f0d8a8' },
  mini: { src: 'assets/mini_frame_armoury_pixel.png', W: 588, H: 887, grid: 588 / 117, pixel: true, orb: [64, 59.5, 34], tag: [492, 23, 561, 92],
    lvbox: [492, 23, 561, 92], port: [293, 365.5, 40, 40], name: [138, 18, 454, 92], bar: [16, 506, 571, 540],
    cells: [[26, 575, 278, 701], [308, 576, 561, 701], [26, 731, 278, 859], [308, 731, 561, 859]], badge: [420, 460] } };
HS_FRAMES.chain = {
  big: { src: 'assets/card_frame_chain_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [123, 24, 465, 87], orb: [526, 56, 32],
    plaque: [399, 120, 569, 184], port: [300, 300, 40], spell: [10, 500, 578, 550], track: [45, 575, 540, 589], blurb: [45, 595, 390, 690],
    ladder: [45, 692, 362, 858], cols: 1, pow: [398, 706, 470, 776], mp: [492, 706, 564, 776], cd: [398, 798, 564, 864], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_chain_pixel.png', W: 591, H: 888, grid: 591 / 117, pixel: true, orb: [65.5, 58, 34], tag: [489, 21, 564, 94],
    lvbox: [489, 21, 564, 94], port: [300, 300, 40, 40], name: [133, 13, 462, 96], bar: [13, 503, 578, 548],
    cells: [[23, 572, 285, 707], [306, 572, 567, 707], [21, 727, 285, 863], [306, 727, 571, 864]], badge: [430, 460] } };
// THE CHAIN CARD'S WINDOW (2026-12-05, the user: "a tekken combo or something similar in the rectangle frame"). The pictures
// have a steel window frame (tools/make_chain_frame.py) with a clear window; the game draws the fight in it with its own sprites:
// the Martial Artist punching an orc, a hit counter and the move's inputs. Every position comes from measured sprite boxes
// (the chain-card notes, PLACEMENT_RULES.md): both on one floor line, facing each other, one spark on the contact, nothing under
// the band. win = the window in art px; the big card's band steps round the LV plaque (the frame picture covers that corner).
HS_FRAMES.chain.big.win = [13, 27, 95, 85];
HS_FRAMES.chain.mini.win = [14, 31, 103, 90];
const IVC_SCENE = { G: 52, hx: 28, hits: 8,
  font: { 8: ['111', '101', '111', '101', '111'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], S: ['111', '100', '111', '001', '111'] } };
function ivChainScene(X, Y, a, W, H) {
  // X, Y: the window's top-left on screen; a: screen px per art px; W x H: the window in art px. The fight is laid out for
  // 82 x 58 and centred in a wider window (the small card's).
  const S = IVC_SCENE, ox = Math.floor((W - 82) / 2), G = S.G, hx = S.hx + ox, fx = hx + 10, hy = G - 2, fy = G - 33;
  const P = (x, y, w, h, col) => { const x0 = Math.round(X + x * a), y0 = Math.round(Y + y * a);
    ctx.fillStyle = col; ctx.fillRect(x0, y0, Math.max(1, Math.round(X + (x + w) * a) - x0), Math.max(1, Math.round(Y + (y + h) * a) - y0)); };
  const band = ['#2a0a10', '#4a1016', '#6c171b'];
  // the dojo wall: three crimson bands with checker rows between them
  for (let y = 0; y < 38; y++) {
    const b = y < 12 ? 0 : y < 14 ? -1 : y < 26 ? 1 : y < 28 ? -2 : 2;
    if (b >= 0) P(0, y, W, 1, band[b]);
    else { const lo = b === -1 ? 0 : 1; for (let x = 0; x < W; x++) P(x, y, 1, 1, band[(x + y) % 2 ? lo : lo + 1]); }
  }
  // the stone floor from the seam at y 38; the fighters' feet stand on G
  P(0, 38, W, 1, '#9a9ca0'); P(0, 39, W, 1, '#5d5b67'); P(0, 40, W, H - 40, '#3e3c48');
  for (let r = 0; 44 + r * 4 < H; r++) { const y = 44 + r * 4; P(0, y, W, 1, '#1e1f26'); for (let x = (r % 2 ? 3 : 9); x < W; x += 12) P(x, y - 3, 1, 3, '#1e1f26'); }
  P(hx - 6, G + 1, 11, 1, '#1e1f26'); P(fx + 12, G + 1, 18, 1, '#1e1f26');
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  // the orc faces left as drawn; the Martial Artist's dir 1 faces right
  monsterPreview('201', X + fx * a, Y + fy * a, 32 * a, 34 * a, 0, 300, 'hurt', 0.5 * a);
  drawPlayerPreview('5', null, null, 'atk2', 1, X + hx * a, Y + hy * a, a, 90, true);
  ctx.imageSmoothingEnabled = sm;
  // the spark, halfway between the fist and the orc's chest
  { const x = hx + 11, y = hy - 14; P(x - 1, y - 1, 3, 3, '#ffffff');
    for (let k = 2; k <= 4; k++) { const col = k < 4 ? '#ffd24a' : '#f77622'; P(x - k, y, 1, 1, col); P(x + k, y, 1, 1, col); P(x, y - k, 1, 1, col); P(x, y + k, 1, 1, col); }
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) P(x + dx, y + dy, 1, 1, '#ffd24a'); }
  // the hit counter and the inputs, top-left on the wall, each glyph with a dark edge
  const glyph = (ch, x, y, s, col) => { const g = S.font[ch], w = g[0].length;
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) P(x + c * s + dx, y + r * s + dy, s, s, '#1e1f26');
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') P(x + c * s, y + r * s, s, s, col);
    return w * s + s; };
  { let x = ox + 3; for (const ch of String(S.hits)) x += glyph(ch, x, 3, 2, '#ffd24a'); x += 1; for (const ch of 'HITS') x += glyph(ch, x, 7, 1, '#ffffff'); }
  { const iy = 16, X0 = ox + 1, Wc = '#ffffff';
    const cap = (x, draw) => { P(x, iy, 7, 7, '#1e1f26'); P(x + 1, iy + 1, 5, 5, '#3e3c48'); P(x + 1, iy + 1, 5, 1, '#5d5b67'); draw(x + 1, iy + 1); };
    cap(X0, (x, y) => { P(x + 2, y, 1, 4, Wc); P(x + 1, y + 2, 3, 1, Wc); P(x + 2, y + 4, 1, 1, Wc); });
    cap(X0 + 8, (x, y) => { P(x + 1, y + 1, 1, 1, Wc); P(x + 2, y + 2, 1, 1, Wc); P(x + 3, y + 3, 1, 1, Wc); P(x + 1, y + 3, 3, 1, Wc); P(x + 3, y + 1, 1, 3, Wc); });
    cap(X0 + 16, (x, y) => { P(x, y + 2, 4, 1, Wc); P(x + 2, y + 1, 1, 3, Wc); P(x + 4, y + 2, 1, 1, Wc); });
    P(X0 + 25, iy + 3, 3, 1, '#ffd24a'); P(X0 + 26, iy + 2, 1, 3, '#ffd24a');
    const btn = (x, col, hi) => { P(x + 1, iy, 5, 7, '#1e1f26'); P(x, iy + 1, 7, 5, '#1e1f26'); P(x + 1, iy + 1, 5, 5, col); P(x + 2, iy + 1, 3, 1, hi); P(x + 1, iy + 2, 1, 2, hi); };
    btn(X0 + 30, '#e43b44', '#ff9a9a'); btn(X0 + 38, '#4ea8ff', '#bfe6ff'); }
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c);
    if (th === 'chain' && F.win) {
      // back from the portrait's centre to the card's corner (k = screen px per art px), then the window
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { ivChainScene(X, Y, k, w1 - w0, h1 - h0); } catch (e) { console.warn('ivChainScene', e); }
      ctx.restore(); return;
    }
    if (th === 'armoury' || th === 'chain') return;
    return base(F, P, cx, cy, rx, ry, k, now, c);
  };
}

// ---------------------------------------------------------------- what each level wakes, and the passives
HS_LADDERS.armoury = [[1, 'Six gates'], [3, 'Gate rain'], [5, 'Quick fire'], [7, 'The great gate'], [10, 'Twelve gates']];
// (2026-12-03 rework: the gates stay open, follow you and chase the foes; lvbalance.js moves these steps to levels 1-5 and sets
// the damage; the shares here only say how a cast's damage is split, the whole cast's damage is shared out over its weapons)
HS_POWER_SETS.armoury = [
  [1, 'Fifteen gates', L => `open one after another behind you for ${Math.round(IVG.openMs(L) / 1000)} s, following you; each fires at the foes near you`, 1, 1],
  [3, 'Gate rain', 'gates open over far foes and drop blades on them', null, 0],
  [5, 'Quick fire', 'the gates fire faster', null, 0],
  [7, 'The great gate', 'a great gate drops a giant blade on the strongest foe', null, 0],
  [10, 'The longest gates', L => `the gates stay open ${Math.round(IVG.openMs(L) / 1000)} s`, null, 0],
];
HS_LADDERS.chain = [[1, 'Ground, air, slam'], [3, 'Longer air string'], [5, 'Wider slam'], [7, 'Combo cast'], [10, ivName('chain', 'spell')]];
HS_POWER_SETS.chain = [
  [1, 'Ground, air, slam', 'always on: launcher, 4 air blows, then a slam', null, 0],
  [3, 'Longer air string', 'always on: 6 blows in the air before the slam', null, 0],
  [5, 'Wider slam', 'always on: 8 air blows, a wider slam shockwave', null, 0],
  [7, 'Combo cast', 'always on: Q / E / R cast in a combo of 5 or more hit 20% harder', null, 0],
  [10, ivName('chain', 'spell'), L => 'key 4: lift every foe round you and slam them down, growing every level', L => 1 + L * 0.08, 1],
];
{
  const base = cardSpell;
  cardSpell = c => {
    const s = base(c); if (!s || !c || !c.hl) return s;
    if (c.sp === IVC.armoury.sp) { s.name = ivName('armoury', 'spell'); s.el = 'holy'; }
    if (c.sp === IVC.chain.sp) { s.name = ivName('chain', 'spell'); s.el = 'earth'; }
    return s;
  };
}
{
  const base = cardPassives;
  cardPassives = c => {
    const set = c && c.sp === IVC.armoury.sp ? [['crit', 'Treasury Eye'], ['burst', 'Royal Volley'], ['mana', "King's Vault"], ['barrier', 'Gold Aegis']]
      : c && c.sp === IVC.chain.sp ? [['crit', 'Open Guard'], ['evade', 'Footwork'], ['regen', 'Second Wind'], ['thorns', 'Iron Knuckles']] : null;
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })) : base(c);
  };
}
// the cut-in and the big-cast layers (levelcast.js): their colours, chimes, and some of the holy / twilight layers lent to
// them (only the aura and the ring: the bursts and the mark hid the gates and the fight)
if (typeof LCAST === 'object') {
  LCAST.theme.armoury = { col: '#ffd76a', light: '#fff4c8', notes: [523, 659, 784] };
  LCAST.theme.chain = { col: '#ff6a5a', light: '#ffd8d0', notes: [392, 494, 587] };
  setTimeout(function ivFx() {
    const S = window.SPELL_FX; if (!S || !S.lv_holy_aura) { setTimeout(ivFx, 500); return; }
    for (const part of ['aura', 'ring']) if (!S[`lv_armoury_${part}`] && S[`lv_holy_${part}`]) S[`lv_armoury_${part}`] = S[`lv_holy_${part}`];
    for (const part of ['aura', 'ring']) if (!S[`lv_chain_${part}`] && S[`lv_twilight_${part}`]) S[`lv_chain_${part}`] = S[`lv_twilight_${part}`];
  }, 0);
}

// ---------------------------------------------------------------- the gate card's spell: the gates and the volley
// Each gate is one entry in world.fx (drawn in the world, under the damage numbers): it opens, a weapon pokes out of it
// toward its target, flies (one or two volleys), and the gate closes. The damage is a strike where the weapon lands.
// (2026-12-03, the user: "when used the portal is supposed to stay open"; "follow behind you"; "timed, longer per level ... make sure
// it follows any enemies and lets fix the pixel of the weapons a bit", then BUILD IT): the gates now stay open IVG.openMs(L)
// (8 s at LV 1, 15 s by LV 10), hang in an arc behind you and move with you, and each fires again and again: a weapon that
// chases its foe until it lands. The cooldown starts when they close. Weapons are pre-turned pixel pictures (ivWeaponPic).
const IVG = { open: 180, close: 220, poke: 220, speed: 360, life: 1600, fire: 800, fireFast: 560, rain: 1800, range: L => 210 + L * 4,
  openMs: L => Math.min(15000, 8000 + (L - 1) * 778),
  // ONE AFTER ANOTHER (2026-12-05, the user: "the portal is suppose to randomly apear 1 after another", then "A, build it"): the
  // gates used to open together in a neat arc. Now each opens on its own in a random order, gap ms apart (gapMany with 12), at its
  // own random spot in a loose cloud behind you (an angle in an, a distance in r, at least apart px from the others), keeps that
  // spot while it follows you, fires only once it is open, and they close one by one in another random order.
  gap: [120, 180], gapMany: [80, 120],
  // FIFTEEN, NEVER TOUCHING, FIRING FASTER (2026-12-05, the user: "base 15 gates and no gates overlap they pick up speed longer the
  // gate are open caps firing speed 15%", then "15, build it"): count gates at every level (it was 6, 12 from LV 10). Their spots
  // are picked at random from a honeycomb of slots behind you, slot px apart on screen (a ring is 19 px across, so none touch),
  // inside a half-ellipse cloud (cloud: half-width, height; hole: the space kept clear round the hero); the nearest near slots
  // are drawn from, so the cloud stays close. Each fires faster the longer the gates have been open, up to rampMax (+15%).
  count: 15, slot: 22, cloud: [104, 76], hole: [30, 24], near: 26, rampMax: 0.15 };
// the honeycomb of slots behind the caster (screen offsets from the spot above their head), nearest first
const IVG_SLOTS = (() => {
  const S = [], s = IVG.slot, h = s * Math.sqrt(3) / 2, [cw, ch] = IVG.cloud, [hw, hh] = IVG.hole;
  for (let row = 0; row * h <= ch + 8; row++) for (let x = -cw; x <= cw; x += s) {
    const ox = x + (row & 1 ? s / 2 : 0), oy = 8 - row * h;
    if ((ox / cw) ** 2 + ((oy - 8) / ch) ** 2 > 1 || (ox / hw) ** 2 + ((oy - 8) / hh) ** 2 < 1) continue;
    S.push({ ox, oy });
  }
  return S.sort((p, q) => Math.hypot(p.ox, p.oy * 1.3) - Math.hypot(q.ox, q.oy * 1.3));
})();
// a gate's spot behind the caster, from its own slot (dv: the way they face)
function ivGateSpot(a, g, dv) { return { x: a.x + g.ox - dv[0] * 14, y: a.y - 34 + g.oy - dv[1] * 8 - (a.z || 0) }; }
// (this file loads after levelcast.js, whose castSpell wrapper adds the cut-in and the big layers: these two casts never reach it,
// so they call its spectacle themselves, the same way it would)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const own = sp && (sp.sx === 'ivgates' || sp.sx === 'ivlastlink');
    if (!own) return base(world, a, sp, link, boost);
    if (sp.sx === 'ivgates') ivGatesCast(world, a, sp, link || 0, boost || 1); else ivLastLinkCast(world, a, sp, link || 0, boost || 1);
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
function ivKit(world, a, sp, link, boost, el) {
  const b = sp.power * spellMult(a, sp, link, boost);
  return { b, opts: (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 30 }, extra),
    fx: (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); } };
}
function ivGatesCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, Lr = sp.hlvShown || L, { b } = ivKit(world, a, sp, link, boost, 'holy');
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('armoury', 'spell')} · LV ${L}` : ivName('armoury', 'spell')).toUpperCase(), col: IVC.armoury.col, t: 2000, team: a.team, big: true };
  const n = IVG.count, open = IVG.openMs(Lr), every = L >= 5 ? IVG.fireFast : IVG.fire;
  // one cast's damage, shared out over every weapon it is expected to throw (the gates, the rain, the great gate's blade x4)
  // (the fire speeds up evenly to +rampMax over the open time: on average half that)
  const shots = n * open / every * (1 + IVG.rampMax / 2) + (L >= 3 ? open / IVG.rain : 0) + (L >= 7 ? 4 : 0);
  for (const f of world.fx) if (f.ivGates && f.mine === (a.kind === 'player')) f.open = Math.min(f.open, f.t);   // (older gates close)
  const W = IVC.weapons, w0 = Math.floor(Math.random() * W.length), G = { ivGates: true, mine: a.kind === 'player', owner: a, t: 0, open, dur: open + IVG.close + IVG.life,
    n, every, per: b / shots, el: 'holy', L, gates: [], drops: [], blades: [], rainT: IVG.rain * 0.4, great: L >= 7 ? 1100 : -1, fastUntil: 0, W0: w0 };
  // (each gate: its own spot, kept clear of the others; its own moment to open and to close, in random orders)
  const rr = ([lo, hi]) => lo + Math.random() * (hi - lo), gapR = n > 6 ? IVG.gapMany : IVG.gap, dv0 = DV[a.dir] || [1, 0];
  const order = [...Array(n).keys()].sort(() => Math.random() - 0.5), shut = [...Array(n).keys()].sort(() => Math.random() - 0.5);
  const openAt = [], closeOff = []; let at = 0, cl = 0;
  for (const i of order) { openAt[i] = at; at += rr(gapR); }
  for (const i of shut) { closeOff[i] = cl; cl += rr(gapR); }
  const slots = IVG_SLOTS.slice(0, Math.max(n, IVG.near)).sort(() => Math.random() - 0.5);
  for (let i = 0; i < n; i++) {
    const sl = slots[i % slots.length];
    const g = { ox: sl.ox, oy: sl.oy, openAt: openAt[i], closeOff: closeOff[i], cool: openAt[i] + IVG.open + 120 + Math.random() * every * 0.5, w: W[(w0 + i * 3) % W.length], ang: Math.PI * 0.5 };
    Object.assign(g, ivGateSpot(a, g, dv0)); G.gates.push(g);
  }
  G.closeSpan = cl; G.dur += cl;
  world.fx.push(G);
  // the cooldown counts from when the gates close (lvslot.js set it from now)
  if (window.GAME && GAME.world && a === GAME.world.player && typeof LV === 'object') { LV.readyAt += open; LV.cdMax = (LV.cdMax || 0) + open; }
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  return G;
}
// the gates' work each frame: follow the caster, choose foes, fire, and steer each weapon to its foe
function ivGatesTick(w, G, dt) {
  const a = G.mine ? w.player : G.owner;
  if (!a || a.dead) { G.open = Math.min(G.open, G.t); }
  const opening = G.t < G.open, dv = a ? DV[a.dir] || [1, 0] : [1, 0], R = IVG.range(G.L);
  const foes = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R) : [];
  const fast = G.t < G.fastUntil ? 0.5 : 1;
  G.gates.forEach((g, i) => {
    if (a) {
      // its own spot in the cloud behind you, moving with you (a gate not open yet waits there, unseen)
      const { x: tx, y: ty } = ivGateSpot(a, g, dv);
      const k = G.t < (g.openAt || 0) ? 1 : Math.min(1, dt / 120); g.x += (tx - g.x) * k; g.y += (ty - g.y) * k;
    }
    if (!opening) return;
    // each gate takes its own foe: the i-th nearest, so the volley spreads
    const near = foes.slice().sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y));
    const foe = near.length ? near[i % near.length] : null;
    if (foe) g.ang = Math.atan2(foe.y - 12 - (foe.z || 0) - g.y, foe.x - g.x);
    g.cool -= dt; if (g.cool > 0) return;
    if (!foe) { g.cool = 160; return; }
    g.cool = G.every * fast * (0.85 + Math.random() * 0.3) / (1 + IVG.rampMax * Math.min(1, G.t / G.open));
    G.blades.push({ x: g.x, y: g.y, foe, w: g.w, base: G.per, age: 0, ang: g.ang });
    g.w = IVC.weapons[(IVC.weapons.indexOf(g.w) + 5) % IVC.weapons.length];
  });
  // GATE RAIN (LV 3): a gate opens over a foe further out and drops its blade straight down
  if (opening && G.L >= 3 && (G.rainT -= dt) <= 0) {
    G.rainT = IVG.rain;
    const far = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R * 1.4).sort((p, q) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(p.x - a.x, p.y - a.y))[0] : null;
    if (far) { const d = { x: far.x, y: far.y - 64, t: 0, R: 8 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: far, w: IVC.weapons[(G.W0 + 7) % IVC.weapons.length], base: G.per, age: -IVG.poke, ang: Math.PI / 2, drop: d }); }
  }
  // THE GREAT GATE (LV 7): once, a giant blade on the strongest foe
  if (opening && G.great >= 0 && G.t >= G.great && a) {
    G.great = -1;
    const big = foes.reduce((p, q) => (!p || (q.maxHp || 0) > (p.maxHp || 0) ? q : p), null);
    if (big) { const d = { x: big.x, y: big.y - 86, t: 0, R: 15 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: big, w: 9, base: G.per * 4, age: -IVG.poke * 1.6, ang: Math.PI / 2, drop: d, big: true }); }
  }
  for (const d of G.drops) d.t += dt;
  G.drops = G.drops.filter(d => d.t < 900);
  // the weapons: each steers to where its foe is now; a foe that falls first hands it to the next one near
  G.blades = G.blades.filter(bl => {
    bl.age += dt; if (bl.age < 0) return true;
    if (bl.age > IVG.life) return false;
    let o = bl.foe;
    if (!o || o.dead) { o = a ? enemiesOf(w, a).filter(q => !q.dead && Math.hypot(q.x - bl.x, q.y - bl.y) < 120).sort((p, q) => Math.hypot(p.x - bl.x, p.y - bl.y) - Math.hypot(q.x - bl.x, q.y - bl.y))[0] : null; bl.foe = o; if (!o) return false; }
    const tx = o.x, ty = o.y - 12 - (o.z || 0), dx = tx - bl.x, dy = ty - bl.y, d = Math.hypot(dx, dy), step = IVG.speed * (bl.big ? 1.3 : 1) * dt / 1000;
    if (d <= step + 4) {
      if (a) dealDamage(w, a, o, { base: bl.base, el: G.el, status: true, spell: true, pop: bl.big ? 180 : 100, push: bl.big ? 40 : 18 });
      const f = vfxAt(bl.big ? 'xf_boom_gold' : 'xf_hit_white', tx, ty, bl.big ? 0.9 : 0.5, {}); if (f) w.fx.push(f);
      if (bl.big) w.shake = Math.max(w.shake || 0, 2);
      return false;
    }
    bl.ang = Math.atan2(dy, dx); bl.x += dx / d * step; bl.y += dy / d * step;
    return true;
  });
  if (!opening && !G.blades.length && G.t > G.open + (G.closeSpan || 0) + IVG.close) G.dur = 0;
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { for (const f of w.fx) if (f.ivGates) ivGatesTick(w, f, dt); } catch (e) { console.warn('ivGates', e); } return r; };
}
// a gate's ring, drawn once per size and ripple step on its own little canvas (the pixels of a gate: a solid gold rim and
// see-through amber ripples). 2026-12-03, the user: "the portal needs to be transparent but can see the ripples": the inside
// used to be a dark brown fill with a near-black core; now nothing is painted between the ripples, so the ground shows through.
const IVG_RING = {};
function ivRing(R, step) {
  const key = R + ':' + step; if (IVG_RING[key]) return IVG_RING[key];
  const S = R * 2 + 1, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy * 1.15); if (d > R + 0.5) continue;
    const rip = Math.sin(d * 1.3 - step * 0.9);
    let col = null, al = 1;
    if (d > R - 0.9) col = '#fff0a8'; else if (d > R - 1.9) col = '#f0b838'; else if (d > R - 2.9) col = '#a05a10';
    else if (rip > 0.6) { col = '#ffcf5a'; al = 0.7; } else if (rip > 0.1) { col = '#c07818'; al = 0.35; }
    if (!col) continue;
    g.globalAlpha = al; g.fillStyle = col; g.fillRect(dx + R, dy + R, 1, 1);
  }
  g.globalAlpha = 1;
  return (IVG_RING[key] = c);
}
// CRISP WEAPONS (2026-12-03, the user: "fix the pixel of the weapons a bit"): a weapon used to be turned to any angle and resized
// as it was drawn, which smeared its pixels. Now each icon is turned once into 16 directions at its own size, pixel for pixel
// (no smoothing, every pixel either there or not), kept, and drawn on whole pixels at 1x (2x for the great blade).
const IVW_PIC = {};
function ivWeaponPic(i, step) {
  const key = i + ':' + step; if (IVW_PIC[key] !== undefined) return IVW_PIC[key];
  const B = D.icons && D.icons.items2, rec = B && B.frames[i], im = rec && img(B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const S = 26, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.translate(S / 2, S / 2); g.rotate(step * Math.PI / 8 - Math.PI * 0.75);
  g.drawImage(im, rec[0], rec[1], rec[2], rec[3], -rec[2] / 2, -rec[3] / 2, rec[2], rec[3]);
  const id = g.getImageData(0, 0, S, S), px = id.data; for (let k = 3; k < px.length; k += 4) px[k] = px[k] > 110 ? 255 : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(id, 0, 0);
  return (IVW_PIC[key] = c);
}
function ivWeapon(i, x, y, ang, k = 1) {
  const step = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16, c = ivWeaponPic(i, step); if (!c) return;
  const s = c.width * k; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x - s / 2), Math.round(y - s / 2), s, s); ctx.restore();
}
function ivGatesDraw(G) {
  const t = G.t, rip = Math.floor(t / 80) % 7;
  for (const g of G.gates) {
    // (each gate grows open at its own moment and shuts at its own moment)
    const tg = t - (g.openAt || 0), oc = G.open + (g.closeOff || 0);
    const og = tg < 0 ? 0 : tg < IVG.open ? tg / IVG.open : t > oc ? Math.max(0, 1 - (t - oc) / IVG.close) : 1;
    if (og <= 0.05) continue;
    const R = Math.max(1, Math.round(9 * og)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(g.x - R), Math.round(g.y - R));
    // the next weapon pokes out of its gate toward its foe just before it flies
    if (t < G.open && g.cool < IVG.poke) { const p = 1 - Math.max(0, g.cool) / IVG.poke; ivWeapon(g.w, g.x + Math.cos(g.ang) * 4 * p, g.y + Math.sin(g.ang) * 4 * p, g.ang); }
  }
  for (const d of G.drops) { const k = d.t < IVG.open ? d.t / IVG.open : d.t > 700 ? Math.max(0, 1 - (d.t - 700) / 200) : 1; if (k > 0.05) { const R = Math.max(1, Math.round(d.R * k)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(d.x - R), Math.round(d.y - R)); } }
  for (const bl of G.blades) {
    if (bl.age < 0) { if (bl.drop) ivWeapon(bl.w, bl.x, bl.y + 4 * (1 + bl.age / IVG.poke), bl.ang, bl.big ? 2 : 1); continue; }
    const ux = Math.cos(bl.ang), uy = Math.sin(bl.ang);
    // a short gold streak behind it, in single pixels
    for (let k = 5; k < 22; k++) {
      if ((k * 7) % 5 === 0) continue;
      ctx.fillStyle = k < 10 ? '#fff2b0' : k < 16 ? '#f0b840' : '#a06a1a'; ctx.globalAlpha = Math.max(0, 1 - k / 24);
      ctx.fillRect(Math.round(bl.x - ux * k), Math.round(bl.y - uy * k), 1, 1);
    }
    ctx.globalAlpha = 1;
    ivWeapon(bl.w, bl.x, bl.y, bl.ang, bl.big ? 2 : 1);
  }
}
{
  const base = drawFx;
  drawFx = f => f && f.ivGates ? ivGatesDraw(f) : base(f);
}
// ---------------------------------------------------------------- the combo card: always on while it is in the level slot
// The level of the combo card in your level slot, or 0 (only for the hero this screen plays).
function ivChainLv(a) {
  const G = window.GAME; if (!G || !G.world || a !== G.world.player || typeof lvCard !== 'function') return 0;
  // (its steps' level: lvbalance.js moves every step to levels 1-5, lvEff)
  const c = lvCard(G.profile); return c && hsTheme(c) === 'chain' ? (typeof lvEff === 'function' ? lvEff(c.hl.lv || 1) : c.hl.lv || 1) : 0;
}
// THE COMBO (2026-12-03, the user: "Chain changes your actual combo and goes from basic to an air attack in to a slam", the hero
// "leaps up too", then BUILD IT). While the card is in the level slot the attack button runs one string, from level 1: two
// ground blows; the launcher throws the foe up and you leap after it; air blows keep it hanging (IVCH.air: 4, then 6, then 8);
// the next press dives and slams it into the ground, a shockwave hitting the foes beside it (wider later). Dash cancels as ever.
// A launcher that lifts nothing starts the string again on the ground. Not for the ranged styles (mage, archer).
// (2026-12-05, the user: "longer air combo into the slam", picked twice as many air blows: 4, then 6, then 8)
const IVCH = { air: L => (L >= 5 ? 8 : L >= 3 ? 6 : 4), lift: 42, rise: 220, dive: 420, slamR: L => (L >= 5 ? 46 : 32), slamK: 1.8 };
const ivChainOn = a => { const L = ivChainLv(a); return L && a.style !== 'mage' && a.style !== 'archer' ? L : 0; };
{
  const pf = playerFree;
  playerFree = (world, a, ...rest) => { a.ivFresh = true; if (a.kind === 'player' && a.ivUp) a.ivUp = 0; return pf(world, a, ...rest); };
  const ss = startSwing;
  startSwing = (world, a, name) => {
    const L = a.kind === 'player' ? ivChainOn(a) : 0;
    if (!L) { a.ivFresh = false; return ss(world, a, name); }
    if (a.ivFresh) { a.ivN = 0; a.ivFresh = false; a.ivUp = 0; }
    a.ivN = (a.ivN || 0) + 1; a.ivSlamNow = false;
    // (its Soul Burst: for a while every string opens straight with the launcher)
    if (a.ivN === 1 && a.ivKiUntil > performance.now()) a.ivN = 3;
    const n = a.ivN, H = IVCH.air(L);
    if (n <= 2) name = n === 1 ? 'atk1' : 'atk2';
    else if (n === 3) name = 'atk3';
    else if (!a.ivUp) { a.ivN = 1; name = 'atk1'; }
    else if (n <= 3 + H) name = n % 2 ? 'atk1' : 'atk2';
    else { name = 'atk3'; a.ivSlamNow = true; a.ivN = 0; }
    return ss(world, a, name);
  };
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts = {}) => {
    const L = att && att.kind === 'player' && opts.melee ? ivChainOn(att) : 0;
    if (!L || !def || def.kind === 'player') return base(world, att, def, opts);
    if (att.ivSlamNow) {
      // THE SLAM: no lift; the foe is driven down, the hero dives after it
      const r = base(world, att, def, Object.assign({}, opts, { launch: 0, pop: 0 }));
      if (r !== false && !att.ivDiving) {
        att.ivDiving = true; att.ivUp = 0;
        const dmg = att.atk * IVCH.slamK * (1 + (L - 1) * 0.05), rad = IVCH.slamR(L);
        if (!def.dead && def.state === 'air') ivSlamDown(world, att, def, dmg, rad);
        else world.timers.push({ t: 90, fn: () => ivSlamHit(world, att, def.x, def.y, dmg, rad) });
      }
      return r;
    }
    const was = def.state === 'air', r = base(world, att, def, opts);
    if (r === false || def.dead) return r;
    if (att.anim === 'atk3' && att.ivN === 3 && def.state === 'air') { att.ivUp = 1; att.ivZ = att.ivZ || 0; }   // the launcher: leap after it
    else if (att.ivUp && was && def.state === 'air') { def.vz = Math.max(def.vz || 0, 80); def.juggled = Math.max(0, (def.juggled || 0) - 0.6); }   // air blows: it hangs
    // (2026-12-05: with 8 air blows each blow's pop carried the foe up to ~50 px over the hero, so it hangs just above them)
    if (att.ivUp && was && def.state === 'air' && def.z > IVCH.lift + 12) def.vz = Math.min(def.vz || 0, 10);
    return r;
  };
}
// the hero's height through the string: up after the launcher, held in the air, a dive for the slam, then down
function ivChainTick(w, dt) {
  const a = w.player; if (!a || a.dead) return;
  if (!a.ivUp && !a.ivDiving && !(a.ivZ > 0)) return;
  if (a.state === 'hurt' || a.state === 'down' || a.state === 'dashing') { a.ivUp = 0; a.ivDiving = false; }
  let z = a.ivZ || 0;
  if (a.ivDiving) z = Math.max(0, z - IVCH.dive * dt / 1000);
  else if (a.ivUp) z = Math.min(IVCH.lift, z + IVCH.rise * dt / 1000);
  else z = Math.max(0, z - IVCH.rise * dt / 1000);
  if (a.ivDiving && z <= 0) {
    a.ivDiving = false;
    for (let k = 0; k < 6; k++) w.particles.push({ x: a.x + rand(-8, 8), y: a.y - 1, vx: rand(-34, 34), vy: rand(-20, -6), t: 0, life: 300, col: '#d8c8a8', size: 2.2, puff: true });
  }
  a.ivZ = z; a.z = z;
}
// a foe driven straight down into the ground: when it lands, the slam hits it and anything close beside it
function ivSlamDown(world, att, def, base, r) {
  def.vz = -380; def.hang = 0; def.bounced = true; def.ivAir = 0;
  def.ivSlam = { att, base, r: r || 26 };
  (world.ivSlams = world.ivSlams || []).push(def);
}
function ivSlamTick(world) {
  if (!world.ivSlams || !world.ivSlams.length) return;
  world.ivSlams = world.ivSlams.filter(o => {
    if (!o.ivSlam) return false;
    if (o.state === 'air' && !o.dead && o.z > 0.5) return true;
    const S = o.ivSlam; o.ivSlam = null;
    ivSlamHit(world, S.att, o.x, o.y, S.base, S.r);
    return false;
  });
}
// the slam's blow where it lands: it and the foes beside it (r), dust, a ring and SLAM!
function ivSlamHit(world, att, x, y, base, r) {
  {
    const o = { x, y };
    strike(world, att, o.x, o.y, r || 26, 0, { base, el: 'earth', spell: false, pop: 0, push: 40 });
    const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.7, {}); if (f) world.fx.push(f);
    for (let k = 0; k < 8; k++) world.particles.push({ x: o.x + rand(-10, 10), y: o.y - 1, vx: rand(-40, 40), vy: rand(-26, -8), t: 0, life: 360, col: '#d8c8a8', size: 2.6, puff: true });
    world.rings.push({ x: o.x, y: o.y, r: r || 26, t: 0, col: '#e8d8b8' });
    world.shake = Math.max(world.shake || 0, 3);
    floatText(world, o.x, o.y - 40, 'SLAM!', '#ffd27a', 9);
  }
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { ivSlamTick(w); ivChainTick(w, dt); } catch (e) { console.warn('ivSlam', e); } return r; };
}
// COMBO CAST (LV 7): Q / E / R cast in a combo of 5 or more hit 20% harder
{
  const base = spellMult;
  spellMult = (a, sp, ...rest) => { const m = base(a, sp, ...rest); return a && ivChainLv(a) >= 7 && (a.combo || 0) >= 5 && !(sp && sp.hlv) ? m * 1.2 : m; };
}
// THE FINISHER (key 4): the foes round you are lifted, then slammed down; a longer combo hits harder
function ivLastLinkCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, { b, opts, fx } = ivKit(world, a, sp, link, boost, 'earth');
  const chainN = Math.min(40, a.combo > 0 && a.comboT > 0 ? a.combo : 0), mul = 1 + chainN * 0.025;
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('chain', 'spell')} · LV ${L}` : ivName('chain', 'spell')).toUpperCase(), col: IVC.chain.col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 80 + L * 2).sort((p, q) => dist(p, a) - dist(q, a)).slice(0, 8);
  fx('xf_hit_white', a.x, a.y - 14, 0.9, 0);
  foes.forEach((o, i) => {
    const d = 80 + i * 40;
    fx('xf_hit_white', o.x, o.y - 10, 0.7, d);
    strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35, launch: 260, pop: 180, push: 10 }));
  });
  // the slam: every lifted foe is driven down (heavy ones that did not leave the ground take the blow where they stand)
  const slamBase = b * 0.9 * mul * (L >= 10 ? 1 + L * 0.08 : 1);
  world.timers.push({ t: 700, fn: () => {
    for (const o of foes) {
      if (o.dead) continue;
      if (o.state === 'air') ivSlamDown(world, a, o, slamBase);
      else strike(world, a, o.x, o.y, 22, 0, opts({ base: slamBase, pop: 0, push: 40 }));
    }
    if (chainN >= 10) floatText(world, a.x, a.y - 58, `${chainN}-HIT LINK`, IVC.chain.col, 9);
  } });
  if (!foes.length) fx('xf_boom_gold', a.x + (DV[a.dir] || [1, 0])[0] * 30, a.y, 0.7, 120);
  if (typeof SFX !== 'undefined' && SFX.swing) SFX.swing(true);
}

// ---------------------------------------------------------------- their Layer and Ki twists (levelcast.js lcCombo)
// (2026-12-03, with the rework: the two invasion cards had none)
//   Armoury  RESONANCE: the gates fire in your Layer's element and stay open 3 s longer   SOUL BURST: for 4 s the gates fire twice as fast
//   Chain    RESONANCE: the slam lands twice, the second in your Layer's element          SOUL BURST: for 8 s every string opens with the launcher
if (typeof LCOMBO === 'object') { LCOMBO.ki.armoury = 25; LCOMBO.ki.chain = 20; }
if (typeof lcCombo === 'function') {
  const base = lcCombo;
  lcCombo = (world, a, sp, mode) => {
    const th = typeof lcTheme === 'function' ? lcTheme(a, sp) : '';
    if (th !== 'armoury' && th !== 'chain') return base(world, a, sp, mode);
    if (mode === 'ki') { const cost = LCOMBO.ki[th] || 20; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; } a.chi -= cost; }
    const tag = mode === 'layer' ? 'RESONANCE' : 'SOUL BURST', col = mode === 'layer' ? LCAST.theme[th].col : '#ffe9a8';
    if (LCAST.cut0) { LCAST.cut0.tag = tag; LCAST.cut0.tagCol = col; } floatText(world, a.x, a.y - 58, tag, col, 10);
    if (th === 'armoury') {
      const G = world.fx.filter(f => f.ivGates && f.mine).pop(); if (!G) return;
      if (mode === 'layer') { G.el = a.layerEl || 'holy'; G.open += 3000; G.dur += 3000; if (typeof LV === 'object') LV.readyAt += 3000; }
      else G.fastUntil = G.t + 4000;
    } else if (mode === 'layer') {
      const el = a.layerEl || 'holy', b = sp.power * spellMult(a, sp);
      world.timers.push({ t: 1050, fn: () => { if (a.dead) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - a.x, o.y - a.y) < 90) { dealDamage(world, a, o, { base: b * 0.5, el, spell: true, pop: 0, push: 30 }); const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.6, {}); if (f) world.fx.push(f); } } });
    } else a.ivKiUntil = performance.now() + 8000;
  };
}
// ---------------------------------------------------------------- how they come: by letter from the God of War
const IVC_MAIL = {
  armoury: { title: 'The God of War opens his vault', from: 'The God of War',
    text: `Ten times they crossed into your world, hunter, and ten times you stood your ground. A king keeps every weapon ever made; now some of them answer you. Take the ${ivName('armoury', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
  chain: { title: 'The God of War salutes an invader', from: 'The God of War',
    text: `Ten worlds you crossed into, hunter, and ten hunts you won. Your blows never stopped falling, so here is a card that never lets them: ${ivName('chain', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
};
function ivMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || typeof invPr !== 'function') return;
  const P = invPr(pr), keys = pr.mailKeys || {};
  if ((P.survived || 0) >= IVC.need && !keys[IVC.armoury.key] && !hsOwned(pr, 'armoury')) sendMail(game, { key: IVC.armoury.key, ...IVC_MAIL.armoury, gifts: { cards: [{ hl: 'armoury' }] } });
  if ((P.wins || 0) >= IVC.need && !keys[IVC.chain.key] && !hsOwned(pr, 'chain')) sendMail(game, { key: IVC.chain.key, ...IVC_MAIL.chain, gifts: { cards: [{ hl: 'chain' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { ivMailTick(game); } catch (e) { console.warn('ivMail', e); } return r; }; }
// their paths on the level-card page (levelcards.js lvcPath reads the Soul Altar's list)
if (typeof soulAltarPaths === 'function') {
  const base = soulAltarPaths;
  soulAltarPaths = pr => {
    const out = base(pr), own = t => hsOwned(pr, t), P = typeof invPr === 'function' ? invPr(pr) : {}, mk = pr.mailKeys || {};
    for (const [th, n, word] of [['armoury', P.survived || 0, 'Survive'], ['chain', P.wins || 0, 'Win']]) {
      const o = own(th), mailed = !!mk[IVC[th].key], m = Math.min(n, IVC.need);
      out[th] = { open: true, how: th === 'armoury' ? `Survive ${IVC.need} invasions (the Pact of the Gods): the God of War writes to you`
        : `Win ${IVC.need} invasions as the invader (the Pact of the Gods): the God of War writes to you`,
        steps: [[n >= IVC.need || mailed || o, `${word} ${m} / ${IVC.need}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
        line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `${m} / ${IVC.need}`, f: o ? 1 : mailed ? 0.9 : 0.8 * m / IVC.need };
    }
    return out;
  };
}

;
//# sourceMappingURL=zch_29.js.map
