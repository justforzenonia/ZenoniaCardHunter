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
