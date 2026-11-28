'use strict';
// PERFORMANCE MEMOS (2026-11-27, from the improvement list, B2 and B4). Loaded last, so it wraps the finished functions.
//   B2  enemiesOf(world, a) built a new filtered list of every actor for every monster, every frame (N x N work in a crowded
//       fight). Now one list per side (team) is built once per frame and shared; a hero in a friendly duel still gets its own.
//   B4  cardStacks(pr) copied, sorted and grouped the whole card collection 8-12 times a frame while the inventory was open.
//       Now the last result is reused while a quick fingerprint of the cards, the deck, the spell slots, the fusion and the
//       open menu is unchanged, so a change to any card shows at once.
const PMEMO = { f: 0 };
{ const ef = endFrameInput; endFrameInput = (...a) => { PMEMO.f++; return ef(...a); }; }
// ---- B2
{
  const base = enemiesOf, cache = new Map(); let f = -1, w0 = null;
  enemiesOf = (world, a) => {
    if (!a || a.duelLive || !world) return base(world, a);
    if (f !== PMEMO.f || w0 !== world) { cache.clear(); f = PMEMO.f; w0 = world; }
    let L = cache.get(a.team); if (!L) { L = base(world, a); cache.set(a.team, L); }
    return L;
  };
}
// ---- B4 (the key also carries the F element filter and the slot being filled: they change the list too)
function pmHash(h, s) { s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
function pmCardsSig(pr) {
  let h = (pr.cards || []).length | 0;
  for (const c of pr.cards || []) {
    h = pmHash(h, c.uid);
    h = (h * 31 + (c.tier | 0) + (c.aw | 0) * 7 + (c.eng ? 97 + (c.eng.tier | 0) : 0) + (c.fusion ? 5 : 0) + (c.hl ? (c.hl.lv | 0) * 3 + 1 : 0)) | 0;
    if (c.eng) h = pmHash(h, c.eng.id); if (c.skin) h = pmHash(h, c.skin); if (c.skinOwn) h = pmHash(h, c.skinOwn.join(','));
  }
  for (const u of pr.deck || []) h = pmHash(h, u);
  for (const u of pr.spells || []) h = pmHash(h, u || '-');
  return pmHash(h, pr.fusion || '');
}
{
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    if (!pr || !pr.cards) return base(pr);
    const M = window.GAME && GAME.menu, key = M ? M.type + ':' + (M.tab || '') + ':' + (M.cardEl || '') + ':' + (M.fillSlot != null ? M.fillSlot : '') : '-', sig = pmCardsSig(pr);
    if (memo && memo.pr === pr && memo.sig === sig && memo.key === key) return memo.out;
    const out = base(pr); memo = { pr, sig, key, out }; return out;
  };
}
// ---- B1 / E5 (2026-11-27): on PERFORMANCE = Fast (Settings; meant for slower phones) the world is drawn without its per-sprite
// filters (glows, tints, drop-shadows) and blurred shadows, the costliest effects on a phone's GPU. Sharp looks as before, and
// menus are untouched (Soul Frame colours still show there). Only while drawWorld runs.
{
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'filter'), sd = Object.getOwnPropertyDescriptor(P, 'shadowBlur');
  let off = false;
  if (fd && fd.set) Object.defineProperty(P, 'filter', { configurable: true, enumerable: fd.enumerable, get: fd.get, set(v) { if (off && v !== 'none') return; fd.set.call(this, v); } });
  if (sd && sd.set) Object.defineProperty(P, 'shadowBlur', { configurable: true, enumerable: sd.enumerable, get: sd.get, set(v) { if (off && v) return; sd.set.call(this, v); } });
  const dw = drawWorld;
  drawWorld = (...a) => { off = !!(typeof SET !== 'undefined' && SET.fast); try { return dw(...a); } finally { off = false; } };
  // (B14: ground chunks painted ahead in idle time, world.js bgIdlePaint, are painted under the same rule as inside drawWorld)
  PMEMO.asWorld = fn => { const o = off; off = !!(typeof SET !== 'undefined' && SET.fast); try { return fn(); } finally { off = o; } };
}
// ---- B15 (2026-11-27): THE HERO'S SPEED. speedOf runs through five layers (combat.js, then foeelite, vehicles, cavetraps and
// foodcards.js), and a hero's speed is asked for several times a frame (moving, the car's checks and sound, the animals).
// A hero's last answer is kept for the frame (PMEMO.f) and used again only while every value those layers read is the same
// (a status, a meal, the car's throttle, a snare...), so a change in the middle of a frame still shows at once.
{
  const base = speedOf, M = { f: -1, a: null, v: 0, k: [] };
  speedOf = a => {
    if (!a || a.kind !== 'player' || !a.status || (a.foodBuff && !a.foodBuff.E)) return base(a);
    const P = a.passives, me = a.meal, fb = a.foodBuff, k = M.k;
    const sw = P ? P.swift : undefined, lb = a.transcend > 0 ? layerBoost(a) : 0, ms = me ? me.speed : undefined, sn = a.snareUntil > performance.now();
    if (M.f === PMEMO.f && M.a === a && k[0] === a.spd && k[1] === sw && k[2] === lb && k[3] === ms && k[4] === a.devSpeed && k[5] === a.driving
      && k[6] === (a.weedsT > 0) && k[7] === (a.spellHasteT > 0) && k[8] === !!a.status.slow && k[9] === !!a.status.freeze && k[10] === a.elite
      && k[11] === a.vThrottle && k[12] === sn && k[13] === (fb ? fb.E.speed : undefined)) return M.v;
    const v = base(a);
    M.f = PMEMO.f; M.a = a; M.v = v;
    k[0] = a.spd; k[1] = sw; k[2] = lb; k[3] = ms; k[4] = a.devSpeed; k[5] = a.driving; k[6] = a.weedsT > 0; k[7] = a.spellHasteT > 0;
    k[8] = !!a.status.slow; k[9] = !!a.status.freeze; k[10] = a.elite; k[11] = a.vThrottle; k[12] = sn; k[13] = fb ? fb.E.speed : undefined;
    return v;
  };
}
