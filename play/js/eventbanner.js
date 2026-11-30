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
