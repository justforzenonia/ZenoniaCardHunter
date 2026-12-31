'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_38.js'] = 1;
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
    if (n > 0 && w && m && ZONES[w.zone]) { const mobs = ZONES[w.zone].mobs.filter(id => D.monsters[id]); for (let i = 0; i < n; i++) w.drops.push({ kind: 'card', item: rwCard(mobs, Math.min(9, rank + 1)), x: m.x + rand(-10, 10), y: m.y + 18 }); }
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
  if (typeof hudTopOn === 'function' && hudTopOn()) { for (const e of L) hudTopPlate(`✦ ${T(e.hud)}`, '#fff2c8', e.col || '#8a5210'); return; }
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
  // (graded: the curse's one layer has it already, curselight.js)
  if (ZMOOD.graded) {} else if (B.flat) { ctx.fillStyle = B.flat; ctx.fillRect(0, 0, B.mul.width, B.mul.height); } else ctx.drawImage(B.mul, 0, 0);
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
  const faces = [new FontFace('ZCH Lato', 'url(assets/fonts/Lato-Regular.ttf)', { weight: '400' })];   // (2026-12-30: the names are in the game's own letters now, so Orbitron is not loaded; Lato stands behind the Vietnamese font)
  Promise.all(faces.map(f => f.load())).then(list => {
    list.forEach(f => document.fonts.add(f));
    TCIRC.lines.clear(); TCIRC.widths.clear(); TCIRC.names.clear(); TCIRC.ok = true;
  }).catch(() => { TCIRC.failed = true; });
} catch (e) { TCIRC.failed = true; }
// the fonts in the credits, after the other OFL fonts
try {
  if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Lato/.test(r.name))) {
    const at = Math.max(0, CREDITS.findIndex(r => /^Dela Gothic/.test(r.name)) + 1) || 3;
    CREDITS.splice(at, 0, { name: 'Lato (behind the font for Vietnamese)', sub: 'tyPoland Lukasz Dziedzic · SIL Open Font License 1.1' });
  }
} catch (e) {}
// letters from scripts Lato has no shapes for (Armenian to Mongolian, the CJK blocks, kana, Hangul, full-width forms): such a
// line is drawn in the game's own font. Symbols (stars, hearts, arrows) stay in Lato's line, the browser finds their shapes.
const tcForeign = s => /[԰-᳿⺀-꓏ꥠ-퟿豈-﫿︰-﹏＀-￯]/.test(s);
const tcGameFont = () => (typeof FONT === 'string' ? FONT : 'Tahoma, Verdana, sans-serif');
// the words' font and size for one line (fallback: the game font a little smaller, as Fredoka runs bigger than Lato)
function tcLineFont(str, px) {
  if (FONT_PIXEL) return { css: `400 ${px * 11 / 12}px ${tcGameFont()}`, k: 'g' };   // (2026-12-30: the game's own letters, like every other word)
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
  const orb = !FONT_PIXEL && /^[\x20-\x5D\x5F-\x7E -ÿŒœŠšŸŽž–—‘’“”•…]*$/.test(up);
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
// FRAME ERRORS (2026-12-19, after report DK6XA7: the dog page threw on every frame on the player's phone and the report could only
// show it as 0.8 fps, not which line). Every uncaught error is kept, recording on or off: its message, the top of its stack, the
// place and menu, how many times and when first and last. The same error counts up instead of filling the list (20 kinds at most).
// Kept over a restart (localStorage zch_frameerr) and sent with the lag report (rep.frameErr); lag_fetch.py prints them.
const LAGE = { list: [], max: 20, store: 'zch_frameerr', dirty: false };
try { LAGE.list = JSON.parse(localStorage.getItem(LAGE.store) || '[]') || []; } catch (e) { LAGE.list = []; }
function lagErr(err, msg) {
  try {
    const m = String(msg || (err && err.message) || err || '?').slice(0, 300);
    const st = (err && err.stack ? String(err.stack).split('\n').slice(1, 6).map(l => l.trim().replace(/^at /, '').replace(/\?v=[^:]*/, '').replace(/https?:\/\/[^/]+\//, '')) : []).join(' < ').slice(0, 600);
    const k = m + '|' + (st.split(' < ')[0] || (typeof FRAME_STEP === 'string' ? FRAME_STEP : '')), now = Date.now();
    let e = LAGE.list.find(x => x.k === k);
    const G = window.GAME, M = G && G.menu;
    if (e) { e.n++; e.last = now; }
    else {
      e = { k, msg: m, stack: st, n: 1, first: now, last: now, where: (G ? G.scene || '-' : '-') + (M ? ' / menu ' + M.type + (M.tab != null ? ' tab ' + M.tab : '') + (M.kind ? ' ' + M.kind : '') : '') + (typeof FRAME_STEP === 'string' && FRAME_STEP ? ' · in ' + FRAME_STEP : '') };
      LAGE.list.push(e); if (LAGE.list.length > LAGE.max) LAGE.list.shift();
      lagErrSave(); return;
    }
    LAGE.dirty = true;
  } catch (x) {}
}
function lagErrSave() { LAGE.dirty = false; try { localStorage.setItem(LAGE.store, JSON.stringify(LAGE.list)); } catch (e) {} }
addEventListener('error', ev => { if (ev && (ev.error || ev.message) && !(ev.target && ev.target !== window)) lagErr(ev.error, ev.message); });
addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; if (r && (r instanceof Error)) lagErr(r); });
setInterval(() => { if (LAGE.dirty) lagErrSave(); }, 5000);
addEventListener('pagehide', () => { if (LAGE.dirty) lagErrSave(); });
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
  if (!LAG.frames && LAGE.list.length) return 'An error was kept · press to send';
  if (!LAG.frames && typeof netCareAny === 'function' && netCareAny()) return 'Your online play was noted · press to send';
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
// the open menu's name, with its tab ('inv:bag'): 2026-12-24, lag report 7AZR6D had a slow inventory and could not say which tab
function lagMenuName(m) {
  const t = typeof m.tab === 'string' || typeof m.tab === 'number' ? ':' + String(m.tab).slice(0, 24) : '';
  return m.type + (m.view ? ':' + m.view : '') + t;
}
// KEPT PER PLACE (2026-12-24, lag report 7AZR6D: the ring holds the last 400 hitches only, so the slowest areas, played early on, had
// none left). Each area and menu keeps its LAGK.worst longest hitches (k: 1) and LAGK.some drawn evenly by chance from all of them
// (k: 2, the usual slow frame there, not only the one-off freezes). They go in the report's own hitches list, so the server needs
// nothing new.
const LAGK = { worst: 4, some: 4, by: {} };
const lagKeepKey = H => (H.zone || H.sc || '-') + '|' + (H.menu || '');
const lagSize = H => Math.max(H.gap || 0, H.work || 0);
function lagKeep(H) {
  const key = lagKeepKey(H), K = LAGK.by[key] || (LAGK.by[key] = { n: 0, worst: [], some: [] });
  K.n++;
  let least = 0; for (let i = 1; i < K.worst.length; i++) if (lagSize(K.worst[i]) < lagSize(K.worst[least])) least = i;
  if (K.worst.length < LAGK.worst) { K.worst.push(H); H.k = 1; return; }
  if (lagSize(H) > lagSize(K.worst[least])) { delete K.worst[least].k; K.worst[least] = H; H.k = 1; return; }
  if (K.some.length < LAGK.some) { K.some.push(H); H.k = 2; return; }
  const i = Math.floor(Math.random() * K.n);
  if (i < LAGK.some) { delete K.some[i].k; K.some[i] = H; H.k = 2; }
}
// the last hitches and the kept ones as one list, oldest first
function lagHitchList() {
  const S = new Set(LAG.ring);
  for (const key in LAGK.by) for (const L of [LAGK.by[key].worst, LAGK.by[key].some]) for (const H of L) S.add(H);
  return [...S].sort((a, b) => a.t - b.t);
}
// (after a restart: the kept ones are known by their mark; n is at least the kept ones, so later hitches still get their turn)
function lagKeepRestore(list) {
  LAGK.by = {};
  for (const H of list) {
    const key = lagKeepKey(H), K = LAGK.by[key] || (LAGK.by[key] = { n: 0, worst: [], some: [] });
    K.n++; if (H.k === 1) K.worst.push(H); else if (H.k === 2) K.some.push(H);
  }
}
function lagKeyNow() {
  const G = window.GAME, m = G && G.menu, w = G && G.world;
  const [kind, zone] = G && G.scene === 'world' ? lagPlace(w) : [G ? G.scene || '-' : '-', '-'];
  LAG.key = (G ? G.scene || '-' : '-') + (m ? ' / menu ' + lagMenuName(m) : ' / ' + kind);
  LAG.zone = G && G.scene === 'world' ? zone : '-';
}
function lagCtx(cast) {
  const G = window.GAME, w = G && G.world, p = w && w.player, m = G && G.menu, o = {};
  o.sc = G ? G.scene || '-' : '-';
  if (m) o.menu = lagMenuName(m);
  if (w && o.sc === 'world') {
    const [kind, zone] = lagPlace(w); o.kind = kind; o.zone = zone;
    let mon = 0; for (const a of w.actors || []) if (a.kind === 'monster' && !a.dead) mon++;
    o.mon = mon; o.act = (w.actors || []).length;
    o.fx = 0; for (const f of w.fx || []) if (!(f.t < 0)) o.fx++; for (const s of w.summons || []) if (!(s.t < 0)) o.fx++;   // (only what shows: below)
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
// THE FRAME'S WORK SPLIT (2026-12-22, lag report ERFDP8: the Dojo did 12 ms of frame() work a frame on the user's phone and under
// 1 ms on this PC, and nothing in the report said which part). Each kept hitch also says how long its frame spent in
// updateWorldScene (up) and in drawScene (dr): the rest of work is the menus, the toasts and the online host. Wrapped once, at the
// first timed frame, so every script's own wrappers are inside.
const LAGS = { up: 0, dr: 0, on: false };
function lagSplitWrap() {
  LAGS.on = true;
  for (const [nm, k] of [['updateWorldScene', 'up'], ['drawScene', 'dr']]) {
    const f = window[nm]; if (typeof f !== 'function') continue;
    window[nm] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { LAGS[k] += performance.now() - t; } };
  }
}
function lagAfter(now, work) {
  if (!LAGS.on) { try { lagSplitWrap(); } catch (e) {} }
  const up = LAGS.up, dr = LAGS.dr; LAGS.up = LAGS.dr = 0;
  const gap = LAG.prevNow ? now - LAG.prevNow : 0; LAG.prevNow = now;
  const prevWork = LAG.prevWork; LAG.prevWork = work;
  const idle = LAG.idleRun; LAG.idleRun = [];
  const castPrev = LAG.castPrev; LAG.castPrev = LAG.castNow;
  // (a hidden page or a long pause, like the phone sleeping, is not lag)
  if (!gap || gap > 3000 || document.hidden) { LAG.castNow = ''; return; }
  // (the frame after a heat and graphics probe waited for that probe: not counted, lagProbe below)
  if (LAGP.skip) { LAGP.skip = false; LAG.castNow = ''; return; }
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
  for (const C of [B, Z]) { C.ms += gap; if (LAG.drew) { C.f++; C.wk = (C.wk || 0) + work; C.holes = (C.holes || 0) + hd; C.up = (C.up || 0) + up; C.dr = (C.dr || 0) + dr; } }
  if (work > LAG.workMax) LAG.workMax = work;
  if (gap > LAG.hitchMs || work > LAG.hitchMs) {
    LAG.hitches++; if (gap > 60) LAG.h60++; if (gap > 100) LAG.h100++; if (gap > LAG.worst) LAG.worst = gap;
    for (const C of [B, Z]) { C.h++; if (gap > 60) C.h60++; if (gap > C.worst) C.worst = Math.round(gap); }
    const cast = [castPrev, LAG.castNow].filter(Boolean).join(' then ');
    const H = Object.assign({ t: Math.round(now - LAG.t0), gap: Math.round(gap), work: +work.toFixed(1), prev: +prevWork.toFixed(1), up: +up.toFixed(1), dr: +dr.toFixed(1) }, lagCtx(cast));
    if (idle.length) H.idle = idle.map(([n, ms]) => `${n} ${ms.toFixed(1)}`);
    else if (LAG.lastIdle && now - LAG.lastIdle[2] < 100) H.idleJust = `${LAG.lastIdle[0]} ${LAG.lastIdle[1].toFixed(1)}`;
    lagKeep(H);
    LAG.ring.push(H); if (LAG.ring.length > LAG.max) LAG.ring.shift();
  }
  LAG.castNow = '';
}
// ---------------------------------------------------------------- heat and graphics probes
// (2026-12-12, after reports CDHWUX + WKBECS: the phone's slow places had little of the game's own work, so the time went to the
// phone's drawing or to the phone slowing itself down when warm. Every LAGP.every ms, just after a drawn frame:
//   cpu: a fixed sum timed. It takes the same time all session unless the phone slows its processor (heat, power saving).
//   gpu: one pixel of the frame just drawn copied out. That has to wait until the graphics chip has finished the frame, so it is
//        about how long the phone takes to draw a frame after the game hands it over.
//   with the place, the fps of the last second, monsters alive, the battery (charging, level) and the browser's own pressure
//   reading where it has one. The frame after a probe waited for it, so it is left out of the counts.)
const LAGP = { every: 10000, at: 0, max: 240, list: [], g: null, bat: null, pres: '', skip: false, sink: 0 };
try { if (navigator.getBattery) navigator.getBattery().then(b => { LAGP.bat = b; }, () => {}); } catch (e) {}
try {
  if (typeof PressureObserver === 'function') {
    const o = new PressureObserver(L => { const r = L[L.length - 1]; if (r) LAGP.pres = r.state; });
    const q = o.observe('cpu'); if (q && q.catch) q.catch(() => {});
  }
} catch (e) {}
function lagCpuBench() {
  let x = 1; const t = performance.now();
  for (let i = 0; i < 20000; i++) x = (x * 48271 + i) % 2147483647;
  const ms = performance.now() - t; LAGP.sink = x; return ms;
}
function lagGpuProbe() {
  if (typeof cv === 'undefined' || !cv.width) return -1;
  if (!LAGP.g) { const c = document.createElement('canvas'); c.width = c.height = 1; LAGP.g = c.getContext('2d', { willReadFrequently: true }); }
  const t = performance.now();
  LAGP.g.drawImage(cv, cv.width >> 1, cv.height >> 1, 1, 1, 0, 0, 1, 1); LAGP.g.getImageData(0, 0, 1, 1);
  return performance.now() - t;
}
// (2026-12-28, after report MV974L, which could not say whether the game or the phone was slow, nor what went on: LAGA.at = when you last
// arrived by a trip or a door, LAGA.zn = when the zone's name changed; lagGround = pieces of ground near you not painted yet; lagBare = the
// graphics chip on a small picture of its own, with nothing of the game in it: slow there too means the phone itself)
const LAGA = { at: 0, zn: 0, w: null, x: 0, zone: '', g: null };
function lagWhere(now) {
  const w = window.GAME && GAME.world, p = w && w.player; if (!p) return;
  if (w !== LAGA.w || Math.abs(p.x - LAGA.x) > 600) LAGA.at = now;
  if (LAG.zone !== LAGA.zone) { LAGA.zone = LAG.zone; LAGA.zn = now; }
  LAGA.w = w; LAGA.x = p.x;
}
function lagGround() {
  const w = window.GAME && GAME.world, bg = w && w.bg; if (!w || !w.overworld || !bg || !bg.lazy || !bg.chunks || !w.player) return -1;
  const far = BG_CHUNK * 3; let n = 0; for (const c of bg.chunks) if (!c.c && c.x < w.player.x + far && c.x + c.w > w.player.x - far) n++;
  return n;
}
function lagBare() {
  if (!LAGP.g) return -1;
  if (!LAGA.g) { const c = document.createElement('canvas'); c.width = c.height = 256; LAGA.g = c.getContext('2d'); }
  const g = LAGA.g, t = performance.now(); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#203040' : '#405060'; g.fillRect(i, i, 240, 240); }
  LAGP.g.drawImage(g.canvas, 128, 128, 1, 1, 0, 0, 1, 1); LAGP.g.getImageData(0, 0, 1, 1); return performance.now() - t;
}
const lagFxName = f => (f.vfx ? String(f.vfx) : f.puzFall ? 'puzzle' : f.seq ? 'sheet' : Object.keys(f).find(k => !/^(x|y|t|dur|owner)$/.test(k)) || '?').slice(0, 22);
function lagProbe() {
  const now = performance.now(), G = window.GAME;
  if (!LAG.on || !LAG.drew || document.hidden || now - LAGP.at < LAGP.every || !G || G.scene === 'title') return;
  LAGP.at = now;
  const cpu = lagCpuBench(), gpu = lagGpuProbe(), bare = lagBare(); LAGP.skip = true;
  const w = G.world, E = { t: Math.round(now - LAG.t0), cpu: +cpu.toFixed(2), gpu: +gpu.toFixed(1), at: LAG.key, zone: LAG.zone, fps: LAG.sec.fps };
  if (w && G.scene !== 'hub') { let m = 0; for (const a of w.actors || []) if (a.kind === 'monster' && !a.dead) m++; E.mon = m; }
  E.bare = +bare.toFixed(1); E.ar = Math.round((now - LAGA.at) / 1000); E.zn = Math.round((now - LAGA.zn) / 1000); E.gl = lagGround(); if (typeof softOn === 'function' && softOn()) E.soft = 1; E.up = Math.round(now / 1000);
  const B = LAGP.bat; if (B) { E.chg = B.charging ? 1 : 0; E.lvl = Math.round(B.level * 100); }
  if (LAGP.pres) E.pr = LAGP.pres;
  // (2026-12-27, after report DKM6AZ, which could not say whether the phone was hot or which card filled the screen: Android's own heat
  // step (0 cool, 2 moderate, 3 severe), the effects step, a steady 30, and the effects alive with the busiest three)
  if (typeof QL !== 'undefined') { if (QL.hot != null) E.heat = QL.hot; E.q = QL.lv; if (QL.steady) E.st = 1; }
  // (2026-12-28, report THF4B6 blamed the wrong ones: effects still waiting their turn were counted, summoned giants were not)
  if (w && w.fx) { const c = {}; let n = 0; for (const f of w.fx) { if (f.t < 0) continue; const k = lagFxName(f); c[k] = (c[k] || 0) + 1; n++; } for (const s of w.summons || []) if (!(s.t < 0)) { const k = 'summon ' + s.sp; c[k] = (c[k] || 0) + 1; n++; } if (n) E.fx = n; if (n) E.top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x.join(':')).join(' '); }
  const L = LAGP.list; L.push(E);
  // (full: every second one of the older half goes, so a long session keeps its whole length, more thinly further back)
  // (2026-12-24: but a place's first three probes always stay, or a short visit to a slow area ends with none)
  if (L.length > LAGP.max) {
    const h = L.length >> 1, seen = {};
    LAGP.list = L.slice(0, h).filter((e, i) => { const k = e.at + '|' + e.zone; seen[k] = (seen[k] || 0) + 1; return i % 2 === 0 || seen[k] <= 3; }).concat(L.slice(h));
    if (LAGP.list.length > LAGP.max) LAGP.list = LAGP.list.filter((e, i) => i % 2 === 0);
  }
}
{
  const base = frame;
  frame = now => {
    if (!LAG.on) return base(now);
    const t = performance.now(); LAG.drew = false;
    try { return base(now); } finally { try { lagAfter(now, performance.now() - t); lagWhere(performance.now()); lagProbe(); } catch (e) {} }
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
    // (2026-12-22, lag report ERFDP8: named by the job pwarmRun will run, the first that is not low, else the first; it was the
    // first in the queue, so a label waiting in front, 'lbl:0:WINTER MARKET', took the name of a tileset copy run behind it)
    try { if (name === 'pwarmRun' && typeof PWARM === 'object' && PWARM.q[0]) name += ':' + (PWARM.q.find(q => !q.low) || PWARM.q[0]).key; } catch (e) {}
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
  LAGP.list = []; LAGP.at = 0; LAGP.skip = false; LAGK.by = {};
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
    // (the summary keeps work and holes as per-frame averages: back to totals, so new frames add to them rightly)
    for (const O of [R.sum.byScene || {}, R.sum.byZone || {}]) for (const k in O) { const C = O[k]; C.wk = (C.wk || 0) * (C.f || 0); C.holes = (C.holes || 0) * (C.f || 0); C.up = (C.up || 0) * (C.f || 0); C.dr = (C.dr || 0) * (C.f || 0); }
    LAGP.list = move(R.probes);
    const HL = move(R.hitches); lagKeepRestore(HL);
    Object.assign(LAG, { recMs: R.recMs || 0, runs: (R.runs || 1) + 1, ring: HL.slice(-LAG.max), idle: move(R.idle), long: move(R.long), by: R.sum.byScene || {}, zones: R.sum.byZone || {},
      frames: R.sum.frames || 0, drawn: R.sum.drawn || 0, hitches: R.sum.hitches || 0, h60: R.sum.over60 || 0, h100: R.sum.over100 || 0, worst: R.sum.worst || 0, workMax: R.sum.workMax || 0 });
    return true;
  } catch (e) { return false; }
}
// ---------------------------------------------------------------- the report
function lagReport() {
  const G = window.GAME, pr = G && G.profile, n = navigator;
  const fps = C => (C.ms ? +(C.f * 1000 / C.ms).toFixed(1) : 0), round = O => { const o = {}; for (const k in O) { const C = O[k]; o[k] = { f: C.f, ms: Math.round(C.ms), h: C.h, h60: C.h60, wk: C.f ? +((C.wk || 0) / C.f).toFixed(1) : 0, up: C.f ? +((C.up || 0) / C.f).toFixed(1) : 0, dr: C.f ? +((C.dr || 0) / C.f).toFixed(1) : 0, holes: C.f ? +((C.holes || 0) / C.f).toFixed(1) : 0, worst: C.worst, fps: fps(C) }; } return o; };
  let cls = ''; try { cls = pr && CLASSES[pr.cls] ? CLASSES[pr.cls].name : ''; } catch (e) {}
  const rep = {
    v: 1, build: window.ZCH_BUILD || 'dev', live: window.ZCH_LIVE || '', apk: window.ZCH_APK_BUILD || '', at: new Date().toISOString(), recMs: Math.round(LAG.recMs), runs: LAG.runs,
    app: !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform()),
    device: { ua: n.userAgent, scr: [screen.width, screen.height], view: [innerWidth, innerHeight], dpr: devicePixelRatio || 1, cores: n.hardwareConcurrency || 0, mem: n.deviceMemory || 0,
      touch: typeof TOUCH !== 'undefined' && !!TOUCH.on, canvas: typeof cv !== 'undefined' ? [cv.width, cv.height] : null },
    set: { res: typeof RES !== 'undefined' ? RES : null, fast: !!SET.fast, fx: SET.fx, autoFx: SET.autoFx, fxStep: typeof QL !== 'undefined' ? QL.lv : null, fpsCap: SET.fps, text: SET.textSize, lang: SET.lang, night: SET.night, motion: !!SET.motion, tsize: SET.tsize },
    hero: pr ? { lv: pr.lv | 0, cls, zone: LAG.zone } : null,
    sum: { frames: LAG.frames, drawn: LAG.drawn, fps: LAG.recMs ? +(LAG.drawn * 1000 / LAG.recMs).toFixed(1) : 0, hitches: LAG.hitches, over60: LAG.h60, over100: LAG.h100,
      worst: Math.round(LAG.worst), workMax: +LAG.workMax.toFixed(1), hz: LAG.hz, fpsCap: SET.fps === 30 ? 30 : 60, fpsNow: LAG.sec.fps, workMed: lagPct(LAG.works, 0.5), workP90: lagPct(LAG.works, 0.9), hitchMs: LAG.hitchMs, idleLong: LAG.idle.length, longTasks: LAG.long.length, longTaskApi: !!LAG.obs,
      byScene: round(LAG.by), byZone: round(LAG.zones) },
    hitches: lagHitchList(), idle: LAG.idle.slice(), long: LAG.long.slice(), heap: LAG.heap.slice(),
    probes: LAGP.list.slice(), probeEvery: LAGP.every, pressureApi: typeof PressureObserver === 'function', batteryApi: !!LAGP.bat,
  };
  // (2026-11-30, after report YUF3UZ: the ground painter's steps of each kind, world.js BG_TUNE: [size now, steps, slowest ms], so
  // a long idle job can be traced to the step behind it)
  try { if (typeof BG_TUNE !== 'undefined') { rep.bgTune = {}; for (const k in BG_TUNE.s) { const s = BG_TUNE.s[k]; rep.bgTune[k] = [s.n, s.steps, +s.worst.toFixed(1)]; } } } catch (e) {}
  // (2026-12-28: the last arrivals behind a cover, travelfast.js and advcard.js: how long the ground took, and the part of it beside the view)
  try { rep.sum.cover = { slow: tfSlow(), trips: TFAST.log.slice(-6), card: ADVCARD.last || null, cpu: BG_JOB.cpu, soft: SOFTW.n }; } catch (e) {}
  // (2026-11-30: the errors the rift guard caught in a raid, the tower or a rift (riftguard.js), so a player's black screen can be traced)
  try { const E = JSON.parse(localStorage.getItem('zch_rifterr') || '[]'); if (E.length) rep.riftErr = E; } catch (e) {}
  // (2026-12-23: what the connection did, netcare.js)
  try { const N = typeof netCareReport === 'function' && netCareReport(); if (N) rep.net = N; } catch (e) {}
  // (2026-12-19: every uncaught error, LAGE above)
  if (LAGE.list.length) rep.frameErr = LAGE.list.map(({ k, ...e }) => e);
  // (the server takes 200 KB at most: the oldest hitches go first)
  let s = JSON.stringify(rep);
  while (s.length > 190000 && rep.hitches.length > 20) { rep.hitches = lagTrim(rep.hitches); rep.idle.splice(0, Math.ceil(rep.idle.length / 5)); rep.long.splice(0, Math.ceil(rep.long.length / 5)); rep.probes = rep.probes.filter((e, i) => i % 3 !== 0); s = JSON.stringify(rep); }
  return rep;
}
// a fifth of the hitches taken out: the oldest that no place kept, then the oldest chance picks, then the oldest of all
function lagTrim(L) {
  let n = Math.ceil(L.length / 5);
  for (const k of [undefined, 2, 1]) L = L.filter(H => !(n > 0 && H.k === k && n--));
  return L;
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
  if (!LAG.frames && !riftErr && !LAGE.list.length && !(typeof netCareAny === 'function' && netCareAny())) return G.toast(SET.lagRec ? 'Play a little first: nothing is recorded yet' : 'Turn LAG REPORT on and play a little first', '#ffc8b0');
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
    [/\bPress U\b/g, 'Tap TOWER on the left'],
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
// GIVE CARDS (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess"): GIVE CARDS (G) in the panel, and the OFFERING
// tab at any goddess shrine, open a CARD PICK list: tick many cards at once and give them to the goddess for the same Souls.
// (the code is at the end of this file: asGive*)
// BAG ASK (2026-12-12, the user: "the inventpry autosell doesnt work its not selling things in inventory", then BUILD IT 1, 2, 4): closing the
// panel offers to sell what already matches in the bag (asClose); the SELL BAG button shows that count and lights up; a new or never-set
// hero starts with the setting last chosen on this device (asLastGet / asLastPut).
const AS = { ui: null, top: 8, keep: 150, B: { x: 100, y: 64, w: 440, h: 272 }, chip: { x: 528, y: 62, w: 58, h: 15 }, loot: 0 };
// LAST SETTING (2026-12-12, the user's list item 4): the ranks and ticks you last chose (on any hero) are kept on this device;
// a new hero, or one whose auto-sell was never set (both OFF and never changed), starts with them instead of OFF.
const AS_LAST_KEY = 'zenAutoSellLast';
function asLastGet() {
  try { const o = JSON.parse(localStorage.getItem(AS_LAST_KEY) || 'null'); return o && typeof o.gear === 'number' && typeof o.card === 'number' ? o : null; } catch (e) { return null; }
}
function asLastPut(S) {
  try { localStorage.setItem(AS_LAST_KEY, JSON.stringify({ gear: S.gear, card: S.card, keepNew: S.keepNew !== false, keepSet: S.keepSet !== false })); } catch (e) {}
}
function asState(pr) {
  const S = pr.autoSell || (pr.autoSell = { gear: -1, card: -1, keepNew: true, keepSet: true });
  if (!S.mine && S.gear < 0 && S.card < 0) {
    const L = asLastGet();
    if (L && (L.gear >= 0 || L.card >= 0)) { S.gear = clamp(L.gear | 0, -1, AS.top); S.card = clamp(L.card | 0, -1, AS.top); S.keepNew = L.keepNew !== false; S.keepSet = L.keepSet !== false; S.mine = 1; }
  }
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
const asSig = S => [S.gear, S.card, S.keepNew !== false, S.keepSet !== false].join();
const asOpen = game => { AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0, was: game.profile ? asSig(asState(game.profile)) : '' }; };
// what SELL BAG would sell now, worked out again at most every 0.4 s and at once when a rank or tick changes (asBagPlan reads the whole save)
function asBagNow(pr, U) {
  const now = performance.now(), sig = asSig(asState(pr));
  if (!U.plan || U.plan.sig !== sig || now - U.plan.t > 400) { const P = asBagPlan(pr, true); U.plan = { sig, t: now, n: P.gear.length + P.nc }; }
  return U.plan.n;
}
const asRankX = t => AS.B.x + 96 + 34 + t * 26;
const asRowY = i => AS.B.y + 56 + i * 30;
const asTally = S => `Today: ${S.ng} gear +${S.gold.toLocaleString('en-US')} G · ${S.nc} cards +${(S.souls || 0).toLocaleString('en-US')} Souls`;
// (three buttons: DONE, SEE SOLD, GIVE CARDS 2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess")
// (four since 2026-12-10: SELL BAG [B], the user: "auto sell also includes inventory")
const asBtn = i => ({ x: VW / 2 - 210 + i * 106, y: AS.B.y + AS.B.h - 42, w: 98, h: 18 });
const asAllBtn = i => ({ x: AS.B.x + 20 + (i ? 203 : 0), y: AS.B.y + 203, w: 197, h: 18 });   // 0 SELL ALL GEAR (2026-12-24), 1 SELL ALL CARDS (2026-12-30)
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
  // the CARD PICK list (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess")
  if (U.give) { asGiveUpdate(game, U); eat(); return true; }
  const k = navInput(), close = () => asClose(game, U);
  let done = false;
  if (k.back || hit('KeyP')) done = true;
  else if (hit('KeyX')) U.sold = { tab: 0, cur: 0, scroll: 0 };
  else if (hit('KeyG')) asGiveOpen(game, 'auto');
  else if (hit('KeyB')) asBagSell(game, U);
  else if (hit('KeyR')) asSellAllGear(game, U);
  else if (hit('KeyC')) asSellAllCards(game, U);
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
    else if (asIn(asBtn(2), mx, my)) asGiveOpen(game, 'auto');
    else if (asIn(asBtn(3), mx, my)) asBagSell(game, U);
    else if (asIn(asAllBtn(0), mx, my)) asSellAllGear(game, U);
    else if (asIn(asAllBtn(1), mx, my)) asSellAllCards(game, U);
    else if (!asIn(AS.B, mx, my)) done = true;
  }
  eat();
  if (done) close();
  return true;
}
// closing the panel (2026-12-12, the user: "the inventpry autosell doesnt work its not selling things in inventory", then BUILD IT 1, 2, 4):
// a changed setting is remembered for new heroes (asLastPut), and when the ranks match things already in the bag, one confirm offers to sell
// them too. KEEP is remembered for that exact setting and count, so closing again asks nothing until something changes.
function asClose(game, U) {
  AS.ui = null;
  const pr = game.profile; if (!pr) return;
  const S = asState(pr), sig = asSig(S);
  if (sig !== U.was) { S.mine = 1; asLastPut(S); }
  game.save();
  if (S.gear < 0 && S.card < 0) return;
  const P = asBagPlan(pr), n = P.gear.length + P.nc, key = `${sig}:${n}`;
  if (!n || S.keptAsk === key) return;
  asBagSell(game, null, false, () => { S.keptAsk = key; game.save(); });
}
// a tick box and its label (x, y: the box's top left)
function asTick(x, y, on, sel, label) {
  ctx.fillStyle = sel ? '#5a4630' : '#24180f'; rrect(ctx, x, y, 12, 12, 3); ctx.fill();
  ctx.strokeStyle = sel ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 1; rrect(ctx, x, y, 12, 12, 3); ctx.stroke();
  if (on) petInk('✓', x + 6, y + 6.5, '#8fffd0', 8, 'center');
  if (label) petInk(label, x + 18, y + 6.5, sel ? '#ffe9a8' : '#f0e6d2', 7.5, 'left');
}
function asDraw(now) {
  const U = AS.ui, g = window.GAME; if (!U) return;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it closes)
  // (while the confirm panel, confirmask.js, is up over this screen, the screen's update is skipped: that is not silence)
  const asking = typeof ZASK !== 'undefined' && ZASK.cur && ZASK.cur.menu === U.menu;
  if (!g || g.menu !== U.menu || !g.profile || (!asking && ++U.idle > 4)) { AS.ui = null; return; }
  const pr = g.profile, S = asState(pr);
  if (U.give) { asGiveDraw(g, U, now); asZAskOnTop(now); return; }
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
  const tick = (x, on, sel, label) => asTick(x, ty, on, sel, label);
  tick(B.x + 24, S.keepNew !== false, U.sel === 2, "Keep a card kind I don't own yet");
  tick(B.x + 274, S.keepSet !== false, U.sel === 3, 'Keep set pieces');
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, B.x + 20, B.y + 140, B.w - 40, 58, 4); ctx.fill();
  petInk('FOUND LOOT: NEVER SOLD', B.x + 28, B.y + 150, '#8fffd0', 7.5, 'left');
  ['• what you wear, what you locked, cards in your deck',
    '• LEVEL cards, fused cards, socketed gear, your best upgrade',
    '• one-of-a-kind and quest rewards, summons, mail, trades, market buys'].forEach((s, i) => petInk(s, B.x + 28, B.y + 163 + i * 11, '#e8dcc0', fitSize(s, B.w - 60, 7.5, 7), 'left'));
  { const s = asTally(S); petInk(s, B.x + B.w - 28, B.y + 150, '#ffd23f', fitSize(s, 290, 8, 7), 'right'); }
  popupButton(Object.assign(asAllBtn(0), { label: 'SELL ALL GEAR [R]', col: '#ffb88a' }), now);
  popupButton(Object.assign(asAllBtn(1), { label: 'SELL ALL CARDS [C]', col: '#ffb88a' }), now);
  popupButton(Object.assign(asBtn(0), { label: 'DONE [Esc]', primary: true, col: '#ffd27a' }), now);
  popupButton(Object.assign(asBtn(1), { label: 'SEE SOLD [X]', col: '#c8d0de' }), now);
  popupButton(Object.assign(asBtn(2), { label: 'SELL CARDS [G]', col: '#ffc8e8' }), now);
  // (the count of what SELL BAG would sell right now, lit gold while there is any, 2026-12-12)
  const nb = asBagNow(pr, U);
  popupButton(Object.assign(asBtn(3), { label: nb ? `SELL BAG ${nb > 999 ? '999+' : nb} [B]` : 'SELL BAG [B]', col: '#ffe9a8', on: nb > 0 }), now);
  petInk('↑↓ row · ←→ rank · Enter tick · P or Esc close', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
  // (SELL BAG's confirm, 2026-12-10, over this panel)
  asZAskOnTop(now);
}
// ---------------------------------------------------------------- GIVE CARDS TO THE GODDESS
// CARD PICK (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess"; paid in Souls, the user agreed).
// Opened by GIVE CARDS (G) in the AUTO-SELL panel, or from the OFFERING tab of her screen at any goddess shrine. One row per stack
// of the same card at the same rank; tick many, say how many of each, give them all at once. She pays what melting them pays
// (asSouls: bigsummon.js SOUL.per by rank). Never offered: LEVEL cards, fusions and fused cards, skill and arcana cards, legends,
// awakened, engraved or reskinned cards, SSS+, and any card the save points at outside the card lists (deck, spell keys, loadouts,
// locks, the fusion: bigsummon.js soulKeptUids). ALL SPARES ticks every copy but your best of each kind, as MELT SPARES does.
// Giving asks once (confirmask.js zAsk) when rank S or better is among them; the gifts join today's list in SEE SOLD.
const ASG = { y0: 76, rowH: 19, rows: 7, rare: 6, fy: 48 };
function asGivable(c, kept) {
  if (!c || !c.uid || !c.sp || c.hl || c.fusion || c.fused || c.legend || c.aw || c.eng || c.skin || (c.skinOwn && c.skinOwn.length)) return false;
  const sp = SPECIES[c.sp];
  if (!sp || sp.chef || sp.ki) return false;   // (2026-12-27, the user: "the ones that have duplicates are still in bag": skill cards and SSS+ can go too; your best copy stays)
  return !kept.has(c.uid);
}
// your best copy of each kind: the highest rank; between two alike, the one in use or locked
function asBest(all, kept) {
  const best = {}, v = c => (c.tier | 0) * 2 + (kept.has(c.uid) ? 1 : 0); for (const c of all) if (c && c.sp && (!best[c.sp] || v(c) > v(best[c.sp]))) best[c.sp] = c;
  return best;
}
function asGiveStacks(pr) {
  const kept = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set([...(pr.deck || []), ...(pr.spells || []), ...(pr.deckLock || []), pr.fusion]);
  const all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])].filter(Boolean);
  // (the best copy of each kind, counting the cards in use too: ALL SPARES never gives it)
  const best = asBest(all, kept), map = new Map();
  for (const c of all) {
    if (!asGivable(c, kept)) continue;
    const key = c.sp + ':' + (c.tier | 0);
    let st = map.get(key);
    if (!st) map.set(key, st = { key, sp: c.sp, tier: c.tier | 0, name: cardName(c), cards: [], per: asSouls(c) });
    st.cards.push(c);
  }
  const out = [...map.values()];
  for (const st of out) { st.best = best[st.sp]; st.n = st.cards.length; st.own = asOwnCount(pr, st.sp); st.spare = st.n - (st.cards.includes(best[st.sp]) ? 1 : 0); }
  return out.sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name));
}
// the rows shown (the rank filter applied); the stacks are worked out again at most every 0.4 s, and at once after a gift
function asGiveRows(pr, V) {
  const now = performance.now();
  if (!V.list || now - V.lt > 400) { V.list = asGiveStacks(pr); V.lt = now; }
  return V.f < 0 ? V.list : V.list.filter(st => st.tier <= V.f);
}
const asGiveCount = (V, st) => Math.min(st.n, V.pick[st.key] | 0);
function asGiveTotals(V, rows) {
  let n = 0, souls = 0;
  for (const st of rows) { const k = asGiveCount(V, st); n += k; souls += k * st.per; }
  return { n, souls };
}
// from: 'auto' (the AUTO-SELL panel: Esc goes back to it) or 'goddess' (her OFFERING tab: Esc closes the list)
function asGiveOpen(game, from) {
  const V = { from, sel: 0, scroll: 0, f: -1, pick: {}, list: null, lt: 0, at: performance.now() };
  if (from === 'goddess' || !AS.ui) AS.ui = { menu: game.menu, sel: 0, at: performance.now(), sold: null, idle: 0 };
  AS.ui.give = V; AS.ui.at = performance.now(); mouse.wheel = 0;
}
const asGiveRowY = k => AS.B.y + ASG.y0 + k * ASG.rowH;
const asGiveRankX = t => AS.B.x + 98 + t * 26;
const asGiveMinus = y => ({ x: AS.B.x + 16 + 238, y: y + 1, w: 16, h: ASG.rowH - 4 });
const asGivePlus = y => ({ x: AS.B.x + 16 + 284, y: y + 1, w: 16, h: ASG.rowH - 4 });
function asGiveBtn(i) {
  const y = AS.B.y + AS.B.h - 42, x = AS.B.x + 16;
  // (0 ALL SPARES, 1 CLEAR, 2 SELL, 3 BACK, 4 SELECT ALL: the user, 2026-12-09, "add a select all"; drawn first in the row)
  return [{ x: x + 76, y, w: 78, h: 18 }, { x: x + 158, y, w: 50, h: 18 }, { x: x + 212, y, w: 140, h: 18 }, { x: x + 356, y, w: 52, h: 18 }, { x, y, w: 72, h: 18 }][i];
}
function asGiveToggle(V, st) { V.pick[st.key] = asGiveCount(V, st) > 0 ? 0 : st.spare > 0 ? st.spare : st.n; }
function asGiveSpares(game, V, rows) {
  V.pick = {}; let n = 0;
  for (const st of rows) if (st.spare > 0) { V.pick[st.key] = st.spare; n += st.spare; }
  if (!n) game.toast('No spares here: each kind is down to your best copy', '#c9c1a8');
}
// SELECT ALL: every copy of every card the list shows (the rank pills still filter it); your best copies too, so SELL asks first
function asGiveAll(game, V, rows) {
  V.pick = {}; for (const st of rows) V.pick[st.key] = st.n;
  if (!rows.length) game.toast('No cards here to sell', '#c9c1a8');
}
function asGiveFilter(V, f) {
  V.f = f; V.sel = 0; V.scroll = 0;
  // (a stack the filter hides is no longer picked, so GIVE never takes a card you cannot see)
  if (f >= 0) for (const k in V.pick) if ((parseInt(k.split(':')[1], 10) | 0) > f) delete V.pick[k];
}
function asGiveUpdate(game, U) {
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), n = rows.length, k = navInput();
  if (performance.now() - V.at < 150) { mouse.wheel = 0; return; }
  let moved = false;
  const step = (st, d) => { V.pick[st.key] = clamp(asGiveCount(V, st) + d, 0, st.n); };
  if (k.back) { if (V.from === 'goddess') { AS.ui = null; game.save(); } else U.give = null; mouse.wheel = 0; return; }
  if (hit('KeyG')) asGive(game, U);
  else if (hit('KeyQ')) asGiveSpares(game, V, rows);
  else if (hit('KeyX')) asGiveAll(game, V, rows);
  else if (hit('KeyC')) V.pick = {};
  else if (hit('KeyR')) asGiveFilter(V, V.f >= AS.top ? -1 : V.f + 1);
  else if (k.u && n) { V.sel = Math.max(0, V.sel - 1); moved = true; }
  else if (k.d && n) { V.sel = Math.min(n - 1, V.sel + 1); moved = true; }
  else if (n && (k.l || hit('Minus', 'NumpadSubtract'))) step(rows[V.sel], -1);
  else if (n && (k.r || hit('Equal', 'NumpadAdd'))) step(rows[V.sel], 1);
  else if (k.ok && n) asGiveToggle(V, rows[V.sel]);
  else if (mouse.click) {
    const mx = mouse.x, my = mouse.y, B = AS.B;
    if (asIn({ x: B.x + 62, y: B.y + ASG.fy, w: 30, h: 16 }, mx, my)) asGiveFilter(V, -1);
    for (let t = 0; t <= AS.top; t++) if (asIn({ x: asGiveRankX(t), y: B.y + ASG.fy, w: 23, h: 16 }, mx, my)) asGiveFilter(V, t);
    for (let j = 0; j < ASG.rows; j++) {
      const i = V.scroll + j, st = rows[i], y = asGiveRowY(j); if (!st) break;
      if (!asIn({ x: B.x + 16, y, w: B.w - 32, h: ASG.rowH - 2 }, mx, my)) continue;
      V.sel = i;
      if (asIn(asGiveMinus(y), mx, my)) step(st, -1);
      else if (asIn(asGivePlus(y), mx, my)) step(st, 1);
      else asGiveToggle(V, st);
    }
    if (asIn(asGiveBtn(4), mx, my)) asGiveAll(game, V, rows);
    else if (asIn(asGiveBtn(0), mx, my)) asGiveSpares(game, V, rows);
    else if (asIn(asGiveBtn(1), mx, my)) V.pick = {};
    else if (asIn(asGiveBtn(2), mx, my)) asGive(game, U);
    else if (asIn(asGiveBtn(3), mx, my)) { if (V.from === 'goddess') { AS.ui = null; game.save(); } else U.give = null; return; }
  }
  // the wheel, or a finger dragged on a phone (touch.js turns the drag into wheel steps), scrolls the list
  const top = Math.max(0, n - ASG.rows);
  if (mouse.wheel) { V.scroll = clamp(V.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; V.sel = clamp(V.sel, V.scroll, V.scroll + ASG.rows - 1); }
  V.sel = clamp(V.sel, 0, Math.max(0, n - 1));
  if (moved) V.scroll = clamp(V.scroll, Math.max(0, V.sel - ASG.rows + 1), V.sel);
  V.scroll = clamp(V.scroll, 0, top);
}
// give the picked cards (sure: the confirm panel was answered YES)
function asGive(game, U, sure) {
  if (sure && (AS.ui !== U || !U.give)) return;
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), take = [];
  for (const st of rows) { const k = asGiveCount(V, st); if (k > 0) take.push([st, k]); }
  const { n, souls } = asGiveTotals(V, rows);
  if (!n) { game.toast('Tick the cards to sell first: Enter, or tap a row', '#c9c1a8'); return; }
  const rare = take.filter(([st]) => st.tier >= ASG.rare), last = take.filter(([st, k]) => k > st.spare);
  if ((rare.length || last.length) && !sure && typeof zAsk === 'function') {
    const names = rare.slice(0, 2).map(([st, k]) => `${st.name} (${RANKS[st.tier]})${k > 1 ? ` ×${k}` : ''}`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
    const lines = []; if (rare.length) lines.push(`Rank S and up among them: ${names}.`);
    if (last.length) lines.push(`That includes your best copy of ${last.length} kind${last.length > 1 ? 's' : ''}.`);
    lines.push('Sold cards do not come back.');
    zAsk({ title: 'SELL THESE CARDS?', name: `${n} card${n > 1 ? 's' : ''} to the goddess for ${souls.toLocaleString('en-US')} Souls`, nameCol: '#7ad8b0',
      lines, yes: 'SELL', no: 'KEEP', col: '#7ad8b0', onYes: () => asGive(game, U, true) });
    return;
  }
  const gone = new Set(), S = asState(pr), at = Date.now();
  for (const [st, k] of take) st.cards.slice(0, k).forEach(c => gone.add(c.uid));
  pr.cards = (pr.cards || []).filter(c => !c || !gone.has(c.uid));
  if (pr.storage && pr.storage.cards) pr.storage.cards = pr.storage.cards.filter(c => !c || !gone.has(c.uid));
  pr.souls = (pr.souls || 0) + souls; S.nc += n; S.souls = (S.souls || 0) + souls;
  for (const [st, k] of take) S.sold.unshift({ k: 'c', n: `${st.name} card${k > 1 ? ` ×${k}` : ''} · to the goddess`, t: st.tier, g: k * st.per, s: 1, at, i: null, sp: st.sp, more: asOwnCount(pr, st.sp) });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  V.pick = {}; V.list = null;
  const w = game.world, p = w && w.player; if (p && w.rings) w.rings.push({ x: p.x, y: p.y - 8, r: 22, t: 0, col: '#ffc8e8' });
  [784, 988, 1175].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  if (typeof logAdd === 'function') logAdd(game, `Sold to the goddess: ${n} card${n > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`, '#7ad8b0');
  game.toast(`The goddess accepts ${n} card${n > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`, '#ffc8e8');
  game.save();
}
// a line cut with an ellipsis to fit maxW at size px
function asFit(str, maxW, size) { let L = String(str); while (L.length > 3 && textW(L, size) > maxW) L = L.slice(0, -2) + '…'; return L; }
function asGiveDraw(game, U, now) {
  const V = U.give, pr = game.profile, rows = asGiveRows(pr, V), B = AS.B, n = rows.length, T = asGiveTotals(V, rows);
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  // Seraphine in the top right corner, in a soft glow
  const gx = B.x + B.w - 30, gy = B.y + 66;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(gx, gy - 18, 2, gx, gy - 18, 26); gl.addColorStop(0, `rgba(255,224,190,${0.26 + 0.05 * Math.sin(now / 700)})`); gl.addColorStop(1, 'rgba(255,200,232,0)');
  ctx.fillStyle = gl; ctx.fillRect(gx - 28, gy - 46, 56, 56); ctx.restore();
  ctx.imageSmoothingEnabled = false;
  if (typeof drawGoddessSprite === 'function') drawGoddessSprite(8, gx, gy + Math.sin(now / 800) * 1, 1, now);
  goldTitle('SELL TO THE GODDESS', VW / 2, B.y + 24, 13, now);
  petInk('Tick the cards to sell: she pays the Souls each one would melt into.', VW / 2, B.y + 39, '#e8dcc0', 7.5, 'center');
  // the rank filter
  const fy = B.y + ASG.fy, all = V.f < 0;
  petInk('RANKS', B.x + 24, fy + 8.5, '#e8dcc0', 8, 'left');
  ctx.fillStyle = all ? '#5a4630' : '#24180f'; rrect(ctx, B.x + 62, fy, 30, 16, 4); ctx.fill();
  ctx.strokeStyle = all ? '#ffd860' : 'rgba(200,170,110,0.35)'; ctx.lineWidth = 1; rrect(ctx, B.x + 62, fy, 30, 16, 4); ctx.stroke();
  petInk('ALL', B.x + 77, fy + 8.5, all ? '#ffe9a8' : '#c9c1a8', 7.5, 'center');
  for (let t = 0; t <= AS.top; t++) {
    const x = asGiveRankX(t), lit = all || t <= V.f, col = rankColor(t, 0);
    ctx.fillStyle = lit ? hexA(col, 0.32) : '#1c130c'; rrect(ctx, x, fy, 23, 16, 4); ctx.fill();
    ctx.strokeStyle = t === V.f ? '#ffd860' : lit ? hexA(col, 0.8) : 'rgba(200,170,110,0.25)'; ctx.lineWidth = t === V.f ? 2 : 1; rrect(ctx, x, fy, 23, 16, 4); ctx.stroke();
    petInk(RANKS[t], x + 11.5, fy + 8.5, lit ? col : '#8a7a66', 7.5, 'center');
  }
  petInk(all ? 'every rank' : `${RANKS[0]}–${RANKS[V.f]} only`, asGiveRankX(AS.top + 1) + 2, fy + 8.5, '#ffd27a', 7, 'left');
  // the column heads and the rows
  const x0 = B.x + 16, hy = B.y + ASG.y0 - 6;
  [['CARD', x0 + 46, 'left'], ['RANK', x0 + 180, 'center'], ['OWN', x0 + 212, 'left'], ['SELL', x0 + 269, 'center'], ['EACH', x0 + 306, 'left'], ['SOULS', x0 + 400, 'right']].forEach(([s, x, a]) => petInk(s, x, hy, '#c9b89a', 7, a));
  if (!n) petInk(all ? 'No cards to sell: each one is in use, locked, or one of a kind.' : 'No cards to sell at these ranks.', VW / 2, asGiveRowY(3), '#c9c1a8', 8, 'center');
  for (let j = 0; j < ASG.rows; j++) {
    const i = V.scroll + j, st = rows[i]; if (!st) break;
    const y = asGiveRowY(j), h = ASG.rowH - 2, cy = y + h / 2, sel = i === V.sel, k = asGiveCount(V, st), col = rankColor(st.tier, 0);
    ctx.fillStyle = k > 0 ? 'rgba(122,216,176,0.12)' : j % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.24)'; rrect(ctx, x0, y, B.w - 32, h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = 'rgba(255,216,96,0.75)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, y + 0.5, B.w - 33, h - 1, 4); ctx.stroke(); }
    asTick(x0 + 6, cy - 6, k > 0, sel, '');
    monsterPreview(st.sp, x0 + 22, y, 18, h, st.tier, now);
    petInk(asFit(st.name, 124, 8), x0 + 46, cy + 0.5, sel ? '#ffe9a8' : '#f4ecd8', 8, 'left');
    petInk(RANKS[st.tier], x0 + 180, cy + 0.5, col, 8, 'center');
    petInk(`×${st.own}`, x0 + 212, cy + 0.5, '#e8dcc0', 7.5, 'left');
    for (const [R, s] of [[asGiveMinus(y), '−'], [asGivePlus(y), '+']]) {
      const hov = asIn(R, mouse.x, mouse.y);
      ctx.fillStyle = hov ? '#5a4630' : '#24180f'; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.stroke();
      petInk(s, R.x + R.w / 2, R.y + R.h / 2 + 0.5, '#ffe9a8', 8, 'center');
    }
    petInk(`${k}/${st.n}`, x0 + 269, cy + 0.5, k > 0 ? '#8fffd0' : '#c9c1a8', 7.5, 'center');
    petInk(`+${st.per}`, x0 + 306, cy + 0.5, '#9ff0d0', 7.5, 'left');
    petInk(k > 0 ? `+${(k * st.per).toLocaleString('en-US')}` : '—', x0 + 400, cy + 0.5, k > 0 ? '#ffd27a' : '#8a7a66', 8, 'right');
  }
  // a thin scroll bar when the list is longer than the window
  if (n > ASG.rows) {
    const ty = asGiveRowY(0), th = ASG.rows * ASG.rowH - 2, bh = Math.max(12, th * ASG.rows / n), by = ty + (th - bh) * V.scroll / Math.max(1, n - ASG.rows);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(B.x + B.w - 14, ty, 3, th);
    ctx.fillStyle = '#c9a85a'; ctx.fillRect(B.x + B.w - 14, by, 3, bh);
  }
  const iy = B.y + B.h - 56;
  petInk(`Your Souls: ${(pr.souls || 0).toLocaleString('en-US')}`, B.x + 24, iy, '#9ff0d0', 7.5, 'left');
  if (n > ASG.rows) petInk(`${V.scroll + 1}–${Math.min(n, V.scroll + ASG.rows)} of ${n} · wheel or drag to scroll`, B.x + B.w - 24, iy, '#c9c1a8', 7, 'right');
  else if (n) petInk(`${n} kind${n > 1 ? 's' : ''} you could sell`, B.x + B.w - 24, iy, '#c9c1a8', 7, 'right');
  popupButton(Object.assign(asGiveBtn(4), { label: 'SELECT ALL [X]', col: '#ffe9a8' }), now);
  popupButton(Object.assign(asGiveBtn(0), { label: 'ALL SPARES [Q]', col: '#8fffd0' }), now);
  popupButton(Object.assign(asGiveBtn(1), { label: 'CLEAR [C]', col: '#c8d0de' }), now);
  popupButton(Object.assign(asGiveBtn(2), { label: `SELL ${T.n} · +${T.souls.toLocaleString('en-US')} Souls`, primary: T.n > 0, col: '#ffc8e8' }), now);
  popupButton(Object.assign(asGiveBtn(3), { label: 'BACK [Esc]', col: '#c8d0de' }), now);
  petInk('↑↓ card · ←→ or −/+ how many · Enter tick · X all · R rank · G sell · Esc back', VW / 2, B.y + B.h - 15, '#a89880', 7, 'center');
  ctx.restore();
}
// the confirm panel (confirmask.js) draws under this panel in the toast layer: draw it once more on top (its idle count kept)
function asZAskOnTop(now) {
  if (typeof ZASK === 'undefined' || !ZASK.cur || typeof drawZAsk !== 'function') return;
  drawZAsk(now); if (ZASK.cur) ZASK.cur.idle--;
}
// HER OFFERING TAB: at every goddess shrine, a tab after HER HEART (heart.js) that opens the same CARD PICK list
const AS_OFFER = GD.tabs.push('SELL') - 1;
const asOfferBtn = () => ({ x: gdX0() + gdW() / 2 - 80, y: GD.y + GD.h - 66, w: 160, h: 22 });
{
  const base = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    // (the confirm panel and the list come first: while either is up, her screen gets no input)
    if (typeof zAskUpdate === 'function' && zAskUpdate(game)) return;
    if (asUpdate(game)) return;
    const tab = m.tab || 0;
    // (HER HEART's own E / right goes back to the first tab: from it, E now steps on to this one)
    if (tab === AS_OFFER - 1 && (hit('KeyE', 'Tab', 'ArrowRight', 'KeyD'))) { m.tab = AS_OFFER; m.cur = 0; return; }
    if (tab !== AS_OFFER) return base(game, m, ...a);
    if (typeof goddessStone === 'function' && !goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput();
    if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
    if (hit('KeyQ') || k.l) { m.tab = AS_OFFER - 1; m.cur = 0; return; }
    for (let i = 0; i < GD.tabs.length; i++) { const T = gdTab(i); if (clicked(T.x, T.y, T.w, T.h)) { m.tab = i; m.cur = 0; return; } }
    const B = asOfferBtn();
    if (k.ok || hit('KeyG') || clicked(B.x, B.y, B.w, B.h)) asGiveOpen(game, 'goddess');
  };
}
{
  const base = drawGoddess;
  drawGoddess = (game, m, now) => {
    if ((m.tab || 0) !== AS_OFFER) return base(game, m, now);
    // (the store's key hints have three tabs: this one gets its own, as HER HEART does)
    { const t0 = text; text = (s, ...a) => t0(s === undefined ? 'Q / E tabs · Enter choose cards · Esc leave' : s, ...a); try { base(game, m, now); } finally { text = t0; } }
    const pr = game.profile; if (!pr || (typeof goddessStone === 'function' && !goddessStone(game, m))) return;
    const x0 = gdX0(), W = gdW(), y0 = GD.y + 46;
    ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);
    text('SELL CARDS', x0 + 6, y0 + 10, '#ffd8ec', 10.5, 'left');
    const per = typeof SOUL !== 'undefined' ? SOUL.per : [1, 2, 4, 8, 15, 30];
    wrap(`Sell her the cards you can spare. She pays each one for the Souls it would melt into: F ${per[0]}, E ${per[1]}, D ${per[2]}, C ${per[3]}, B ${per[4]}, A ${per[5]}, S ${per[6] || '—'} and up. Tick as many as you like; your best copy of each kind can stay with you.`, W - 16, 7.5)
      .slice(0, 6).forEach((l, i) => text(l, x0 + 6, y0 + 28 + i * 11, '#e8dccb', 7.5, 'left'));
    text('Never sold here: LEVEL cards, fusions,', x0 + 6, y0 + 102, '#c9b89a', 7, 'left');
    text('and cards in your deck, on a spell key or locked.', x0 + 6, y0 + 112, '#c9b89a', 7, 'left');
    // what you could give now (worked out once a second: it reads the whole save)
    const O = m.asOffer && now - m.asOffer.t < 1000 ? m.asOffer : (m.asOffer = (() => { const L = asGiveStacks(pr); return { t: now, n: L.reduce((s, st) => s + st.spare, 0), v: L.reduce((s, st) => s + st.spare * st.per, 0) }; })());
    const py = y0 + 126;
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; rrect(ctx, x0, py, W, 34, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,232,0.45)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, py + 0.5, W - 1, 33, 6); ctx.stroke();
    text(O.n ? `Spares you could sell: ${O.n} card${O.n > 1 ? 's' : ''} · +${O.v.toLocaleString('en-US')} Souls` : 'No spares right now: each kind is down to your best copy', x0 + W / 2, py + 11, O.n ? '#ffd8ec' : '#c9c1a8', 8);
    text(`Your Souls: ${(pr.souls || 0).toLocaleString('en-US')}`, x0 + W / 2, py + 24, '#9ff0d0', 8);
    popupButton(Object.assign(asOfferBtn(), { label: 'CHOOSE CARDS [Enter]', primary: true, col: '#ffc8e8' }), now);
    ctx.restore();
  };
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

// ---------------------------------------------------------------- SELL BAG
// (2026-12-10, the user: "auto sell also includes inventory", then chose a button): SELL BAG (B) in the AUTO-SELL panel sells what
// is ALREADY in your bag by the same rules as a pickup: gear at or below the gear rank (never what you or your partner wear, a locked
// piece, a set piece while KEEP SETS is ticked, a socketed piece or an upgrade), and the spare cards at or below the card rank (your
// best copy of each kind, cards in use, locked cards, LEVEL cards and fusions stay; cards in Storage at home are not touched).
// One confirm says what goes and what it pays; each sale is listed in SEE SOLD and the log.
// (2026-12-27, the user: "the ones that have duplicates are still in bag even after I press sell in bag") the SELL BAG button (all) sells every
// spare copy of a card, whatever its rank; the offer when the panel closes keeps to the card rank
function asBagPlan(pr, all) {
  const S = asState(pr), gl = pr.gearLock || [], worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean));
  const gear = S.gear < 0 ? [] : (pr.gear || []).filter(g => g && (g.tier | 0) <= Math.min(S.gear, AS.top) && !worn.has(g.uid) && !gl.includes(g.uid)
    && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)) && !(g.set && S.keepSet !== false) && !g.sock);
  // (2026-12-24, the user: "Unable to sell all gears in bag": with a slot empty every piece for it counted as an upgrade and none was
  // ever sold. Only the best spare upgrade of each slot stays now)
  const bestUp = {};
  if (typeof isUpgrade === 'function') for (const g of pr.gear || []) if (g && !worn.has(g.uid) && isUpgrade(pr, g) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)) && (!bestUp[g.slot] || gearScore(g) > gearScore(bestUp[g.slot]))) bestUp[g.slot] = g;
  const upKeep = new Set(Object.values(bestUp)), upN = gear.filter(g => upKeep.has(g)).length;
  for (let i = gear.length - 1; i >= 0; i--) if (upKeep.has(gear[i])) gear.splice(i, 1);
  const bag = new Set((pr.cards || []).filter(Boolean).map(c => c.uid)), cards = [];
  if (all || S.card >= 0) for (const st of asGiveStacks(pr)) {
    if ((!all && st.tier > Math.min(S.card, AS.top)) || st.spare <= 0) continue;
    const sell = st.cards.filter(c => bag.has(c.uid) && c !== st.best);
    if (sell.length) cards.push({ st, sell });
  }
  const gold = gear.reduce((t, g) => t + sellGear(g), 0), nc = cards.reduce((t, x) => t + x.sell.length, 0), souls = cards.reduce((t, x) => t + x.sell.length * x.st.per, 0);
  // (2026-12-13, the user's 2a: the spare cards at or below the card rank that stay only because they sit in your spell deck or on a
  // spell key, counted so the confirm can say so; your best copy of each kind is not counted, it stays anyway)
  let inDeck = 0;
  if (all || S.card >= 0) {
    const use = new Set([...(pr.deck || []), ...(pr.spells || [])]), none = new Set(), best = asBest([...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])], use);
    for (const c of pr.cards || []) if (c && use.has(c.uid) && best[c.sp] !== c && (all || (c.tier | 0) <= Math.min(S.card, AS.top)) && asGivable(c, none)) inDeck++;
  }
  return { S, gear, cards, gold, nc, souls, inDeck, upN };
}
// SELL ALL GEAR (2026-12-24): every piece in the bag, any rank, sets and socketed ones too. Only what you wear, what your partner
// holds and what you locked (L) stays. One confirm says how many go, the best rank among them and the gold.
function asAllGear(pr) {
  const gl = pr.gearLock || [], worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean));
  return (pr.gear || []).filter(g => g && !worn.has(g.uid) && !gl.includes(g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)));
}
function asSellAllGear(game, U, sure) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, L = asAllGear(pr), S = asState(pr), gold = L.reduce((t, g) => t + sellGear(g), 0), kept = (pr.gear || []).filter(Boolean).length - L.length;
  if (!L.length) { game.toast('No spare gear in your bag: the rest is worn, locked or held by your partner', '#c9c1a8'); return; }
  const what = `${L.length} gear · +${gold.toLocaleString('en-US')} G`;
  if (!sure) {
    const top = Math.max(...L.map(g => g.tier | 0)), nSet = L.filter(g => g.set).length, nSock = L.filter(g => g.sock).length, X = [nSet ? `${nSet} set piece${nSet > 1 ? 's' : ''}` : '', nSock ? `${nSock} socketed` : ''].filter(Boolean).join(', ');
    zAsk({ title: 'SELL ALL SPARE GEAR?', name: what, nameCol: '#ffe9a8', lines: [`Every rank, up to ${RANKS[top]}${X ? `, with ${X}` : ''}.`, `Kept: ${kept} worn, locked (L) or held by your partner.`, 'Sold things do not come back.'],
      yes: 'SELL ALL', no: 'KEEP', col: '#ffd27a', onYes: () => asSellAllGear(game, U, true) });
    return;
  }
  const at = Date.now(), gone = new Set(L);
  for (const g of L) S.sold.unshift({ k: 'g', n: g.name, t: g.tier | 0, g: sellGear(g), s: 0, at, i: g.icon, sp: null, more: 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.gear = pr.gear.filter(g => !gone.has(g)); pr.gold = (pr.gold || 0) + gold; S.ng += L.length; S.gold += gold;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8'); game.toast(`Sold from your bag: ${what}`, '#ffe9a8'); game.save();
}
// SELL ALL CARDS (2026-12-30, the user: "cards in bag still not being sold", then BUILD IT): SELL BAG keeps your best copy of each kind, everything in
// your deck and every fused card, and new cards go into the deck by themselves, so a full bag could have nothing to sell. This one takes them all,
// any rank, into Souls (a fused card pays double, as its gold price does). What stays: the cards on Q, E and R and in the fusion slot, also those of
// your saved loadouts, whatever you locked, cards your pet or anything else in the save holds (soulKeptUids), LEVEL cards, the Dojo Master's gift,
// chef cards, and the ones you worked on (awakened, engraved, reskinned). One confirm first.
const asOwnMade = c => !!(c.hl || c.fused || c.legend || c.aw || c.eng || c.skin || (c.skinOwn && c.skinOwn.length) || (Array.isArray(c.fusion) && c.fusion.some(asOwnMade)));
function asAllCards(pr) {
  const kept = soulKeptUids({ ...pr, deck: [], loadouts: (pr.loadouts || []).map(L => L && { ...L, deck: [] }) });
  return (pr.cards || []).filter(c => c && c.uid && !kept.has(c.uid) && !asOwnMade(c) && !(typeof isKi === 'function' && isKi(c)) && (c.fusion || (SPECIES[c.sp] && !SPECIES[c.sp].chef && !SPECIES[c.sp].ki)));
}
const asAllPay = c => asSouls(c) * (c.fusion ? 2 : 1);
function asSellAllCards(game, U, sure) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, L = asAllCards(pr), S = asState(pr), souls = L.reduce((t, c) => t + asAllPay(c), 0), kept = (pr.cards || []).filter(Boolean).length - L.length;
  if (!L.length) { game.toast('No cards to sell: the rest are on Q, E, R, locked, LEVEL cards or special', '#c9c1a8'); return; }
  const what = `${L.length} card${L.length > 1 ? 's' : ''} · +${souls.toLocaleString('en-US')} Souls`;
  if (!sure) {
    const top = Math.max(...L.map(c => c.tier | 0)), deck = new Set(pr.deck || []), nd = L.filter(c => deck.has(c.uid)).length, nf = L.filter(c => c.fusion).length, X = [nd ? `${nd} from your deck` : '', nf ? `${nf} fused` : ''].filter(Boolean).join(', ');
    zAsk({ title: 'SELL ALL CARDS?', name: what, nameCol: '#ffe9a8', lines: [`Every rank up to ${RANKS[top]}, your only copies too${X ? ` (${X})` : ''}.`, `Kept: ${kept} on Q, E, R (saved loadouts too), locked, LEVEL or special.`, 'Sold things do not come back.'],
      yes: 'SELL ALL', no: 'KEEP', col: '#ffd27a', onYes: () => asSellAllCards(game, U, true) });
    return;
  }
  const at = Date.now(), gone = new Set(L.map(c => c.uid)), by = new Map();
  for (const c of L) { const k = (c.fusion ? c.uid : c.sp) + ':' + (c.tier | 0), r = by.get(k) || { c, n: 0 }; r.n++; by.set(k, r); }
  for (const { c, n } of by.values()) S.sold.unshift({ k: 'c', n: `${cardName(c)} card${n > 1 ? ` ×${n}` : ''}`, t: c.tier | 0, g: n * asAllPay(c), s: 1, at, i: null, sp: c.sp, more: 0 });
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.cards = pr.cards.filter(c => !c || !gone.has(c.uid)); pr.deck = (pr.deck || []).filter(u => !gone.has(u));
  pr.souls = (pr.souls || 0) + souls; S.nc += L.length; S.souls = (S.souls || 0) + souls;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8'); game.toast(`Sold from your bag: ${what}`, '#ffe9a8'); game.save();
}
// U: the open panel (null: asked as the panel closed, asClose); onKeep: what KEEP does on that closing confirm
function asBagSell(game, U, sure, onKeep) {
  if (sure && U && AS.ui !== U) return;
  const pr = game.profile, P = asBagPlan(pr, !!U), S = P.S;
  if (!P.gear.length && !P.nc) { game.toast(P.inDeck ? `No spares: ${P.inDeck} cop${P.inDeck > 1 ? 'ies are' : 'y is'} in your deck. SELL ALL CARDS takes ${P.inDeck > 1 ? 'them' : 'it'} too` : (U && asAllCards(pr).length) ? 'No spare cards: only single ones are left. SELL ALL CARDS takes them too' : S.gear < 0 ? 'No spare cards to sell. For gear, pick a rank first' : 'Nothing to sell: no spare cards, and no gear at that rank', '#c9c1a8'); return; }
  const what = [P.gear.length ? `${P.gear.length} gear · +${P.gold.toLocaleString('en-US')} G` : '', P.nc ? `${P.nc} card${P.nc > 1 ? 's' : ''} · +${P.souls.toLocaleString('en-US')} Souls` : ''].filter(Boolean).join('  and  ');
  if (!sure && typeof zAsk === 'function') {
    zAsk({ title: U ? 'SELL FROM YOUR BAG?' : 'ALSO SELL FROM YOUR BAG?', name: what, nameCol: '#ffe9a8', onNo: onKeep,
      lines: [`Gear ${S.gear < 0 ? 'off' : `up to rank ${RANKS[Math.min(S.gear, AS.top)]}`}, ${U ? `every spare card${P.nc ? `, up to rank ${RANKS[Math.max(...P.cards.map(x => x.st.tier))]}` : ''}` : S.card < 0 ? 'cards off' : `cards up to rank ${RANKS[Math.min(S.card, AS.top)]}`} (your best copy of each stays).`,
        P.inDeck ? `Kept: worn, locked, set, socketed, best upgrades; ${P.inDeck} card${P.inDeck > 1 ? 's' : ''} in deck.` : 'Kept: worn, locked, set, socketed, and the best upgrade for a slot.', 'Sold things do not come back.'],
      yes: 'SELL', no: 'KEEP', col: '#ffd27a', onYes: () => asBagSell(game, U, true) });
    return;
  }
  const at = Date.now(), goneG = new Set(P.gear), goneC = new Set();
  for (const g of P.gear) S.sold.unshift({ k: 'g', n: g.name, t: g.tier | 0, g: sellGear(g), s: 0, at, i: g.icon, sp: null, more: 0 });
  for (const x of P.cards) { x.sell.forEach(c => goneC.add(c.uid)); S.sold.unshift({ k: 'c', n: `${x.st.name} card${x.sell.length > 1 ? ` ×${x.sell.length}` : ''}`, t: x.st.tier, g: x.sell.length * x.st.per, s: 1, at, i: null, sp: x.st.sp, more: asOwnCount(pr, x.st.sp) - x.sell.length }); }
  if (S.sold.length > AS.keep) S.sold.length = AS.keep;
  pr.gear = (pr.gear || []).filter(g => !goneG.has(g));
  pr.cards = (pr.cards || []).filter(c => !c || !goneC.has(c.uid));
  if (pr.deck) pr.deck = pr.deck.filter(u => !goneC.has(u));
  pr.gold = (pr.gold || 0) + P.gold; pr.souls = (pr.souls || 0) + P.souls;
  S.ng += P.gear.length; S.gold += P.gold; S.nc += P.nc; S.souls = (S.souls || 0) + P.souls;
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  logAdd(game, `Sold from your bag: ${what}`, '#ffe9a8');
  game.toast(`Sold from your bag: ${what}`, '#ffe9a8');
  game.save();
}

;
//# sourceMappingURL=zch_38.js.map
