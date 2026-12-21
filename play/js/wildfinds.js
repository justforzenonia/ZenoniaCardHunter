'use strict';
// SMALL RANDOM FINDS (2026-12-20, the user: "lets add more randomness in the wilds", chose "small random finds" with the daily
// mix in wildsdaily.js). Walking into an area of the Wilds now and then (WFIND.chance) turns up one small surprise somewhere in it,
// rolled fresh on every trip (not from the seed), at most one per area each time the world is made:
//   A LONE CHEST     one more chest on open ground (props.js placeProp: the same checks and art; it can be a mimic as any chest)
//   A LOST SATCHEL   a traveller's dropped things lying in the grass: a trinket, a potion, sometimes gear or a coin (the game's own
//                    drops, which don't fade); a calm line when you first come near
//   A SLEEPING PACK  a few monsters of one kind asleep in a huddle, a soft "z" over them now and then. Walk past at a distance and
//                    they sleep on; come too close and they wake. Strike first and the pack wakes dazed for a moment (an ambush).
//   A GOLDEN BUTTERFLY  a gold butterfly drifting in lazy loops that flutters slowly away as you come near: catch it (walk into it)
//                    for gold and now and then a coin. It flies off after a few minutes. Drawn in pixels like the towns' butterflies.
// Calm, as the game is: no sound, no shake, small text. Online, only the host has them (the world is the host's).
const WFIND = {
  chance: 0.4, kinds: [['chest', 3], ['bag', 3], ['sleep', 2], ['fly', 2]], far: [150, 900],
  sleep: { n: [3, 5], hear: 34, daze: 1400, zEvery: [2600, 4200], zNear: 240 },
  fly: { catch: 14, shy: 72, speed: 24, life: 180000, gold: [80, 60], coin: 0.15, col: '#ffd84a', tip: '#a8700e' },
  bag: { near: 90, gear: 0.3, coin: 0.1 },
};
const wfHost = game => !(game.net && game.net.role === 'guest');
const wfMoody = R => R && R.zone != null && R.zone >= 0 && !R.town && !(typeof isGoddessTown === 'function' && isGoddessTown(R));
// an open spot in the area, a fair way from the hero (on reachable ground, out of rivers and off decks and bridges)
function wfSpot(w, R) {
  const p = w.player;
  for (let t = 0; t < 120; t++) {
    const x = (R.ox + 3 + Math.random() * (R.w - 6)) * T, y = (R.oy + 4 + Math.random() * (R.h - 7)) * T, d = p ? Math.hypot(x - p.x, y - p.y) : 400;
    if (d < WFIND.far[0] || d > WFIND.far[1]) continue;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 12, y) || w.blocked(x - 12, y)) continue;
    if (typeof inRiverAt === 'function' && inRiverAt(x, y)) continue;
    if (typeof onDeck === 'function' && onDeck(w, x, y)) continue;
    let open = true; const tx = Math.floor(x / T), ty = Math.floor(y / T);
    for (let dy = -2; dy <= 2 && open; dy++) for (let dx = -2; dx <= 2; dx++) if (!mapReach(w.map, (tx + dx) * T + 8, (ty + dy) * T + 8)) { open = false; break; }
    if (open) return { x, y };
  }
  return null;
}
function wfRoll(game, w, R) {
  const tot = WFIND.kinds.reduce((t, k) => t + k[1], 0); let r = Math.random() * tot, kind = WFIND.kinds[0][0];
  for (const [k, n] of WFIND.kinds) { r -= n; if (r <= 0) { kind = k; break; } }
  const tier = Math.max(0, Math.min(9, areaRank(R)));
  if (kind === 'chest') { const o = placeProp(w, R, 3, w.player); if (o) { o.wfind = true; w._grid = null; } return; }
  const at = wfSpot(w, R); if (!at) return;
  if (kind === 'bag') {
    const pr = game.profile, B = WFIND.bag, put = (k, item, dx, dy) => w.drops.push({ kind: k, item, x: at.x + dx, y: at.y + dy, keep: true, wfBag: true });
    put('goods', makeGoods(dropRank(tier)), -7, 0); put('potion', { tier: 0 }, 6, 2);
    if (Math.random() < B.gear) put('gear', makeGear(pick(GEAR_SLOTS), dropRank(tier), pr.cls), 0, -6);
    if (Math.random() < B.coin) put('coin', { tier: 9 }, 2, 7);
    (w.wfBags = w.wfBags || []).push({ x: at.x, y: at.y });
  } else if (kind === 'sleep') {
    const Z = ZONES[R.zone], pool = [...Z.mobs, ...(Z.mobs2 || [])].filter(id => D.monsters[id]); if (!pool.length) return;
    const sp = pick(pool), id = 'wfs' + Math.random().toString(36).slice(2, 7), n = randi(WFIND.sleep.n[0], WFIND.sleep.n[1]);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, o = findOpen(w, at.x + Math.cos(a) * 18 + rand(-3, 3), at.y + Math.sin(a) * 10 + rand(-2, 2));
      const m = makeMonster(sp, tier, o.x, o.y); if (!m) continue;
      Object.assign(m, { region: R.zone, area: R.key, home: { x: o.x, y: o.y }, dir: randi(0, 3), sleepy: id });
      w.actors.push(m);
    }
  } else if (kind === 'fly') {
    (w.wfFlies = w.wfFlies || []).push({ x: at.x, y: at.y, hx: at.x, hy: at.y, R, t0: performance.now(), seed: Math.random() * 50, seen: false });
  }
}
// wake a sleeping pack: struck first, it wakes dazed (an ambush); woken by a step too close, it wakes ready
function wfWake(world, id, dazed) {
  for (const a of world.actors) if (a.sleepy === id && !a.dead) {
    a.sleepy = null; a.provoked = true;
    if (dazed) { a.wfDaze = WFIND.sleep.daze; floatText(world, a.x + rand(-4, 4), a.y - (a.h || 26) * (a.scale || 1) - 20, '?', '#fff2b0', 8); }
    else floatText(world, a.x + rand(-4, 4), a.y - (a.h || 26) * (a.scale || 1) - 20, '!', '#ffd0a0', 8);
  }
}
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (m.sleepy) {
      if (m.maxHp && m.hp < m.maxHp) { wfWake(world, m.sleepy, true); }
      else {
        const H = world.actors.find(a => a.kind === 'player' && !a.dead && Math.hypot(a.x - m.x, a.y - m.y) < WFIND.sleep.hear);
        if (H) wfWake(world, m.sleepy, false);
        else {
          m.vx = m.vy = 0; m.state = 'free'; setAnim(m, 'idle', true);
          const p = world.player;
          if (p && Math.hypot(p.x - m.x, p.y - m.y) < WFIND.sleep.zNear && (m.zT = (m.zT == null ? rand(300, 3000) : m.zT) - dt) <= 0) {
            m.zT = rand(...WFIND.sleep.zEvery); floatText(world, m.x + rand(-4, 6), m.y - (m.h || 26) * (m.scale || 1) - 22, 'z', '#d8e4ff', 7);
          }
          return;
        }
      }
    }
    if (m.wfDaze > 0) { m.wfDaze -= dt; m.vx = m.vy = 0; m.state = 'free'; setAnim(m, 'idle', true); return; }
    return ai(world, m, dt);
  };
}
// the frame: the satchel's line, the butterflies' flight and their catching
function wfTick(game, w, dt) {
  const p = w.player; if (!w.overworld || w.interior || !p || !wfHost(game)) return;
  if (w.wfBags) for (const B of w.wfBags) if (!B.said && Math.hypot(B.x - p.x, B.y - p.y) < WFIND.bag.near) { B.said = true; game.toast("A traveller's lost satchel · finders keepers", '#f0dcae'); }
  if (!w.wfFlies || !w.wfFlies.length) return;
  const F = WFIND.fly, now = performance.now();
  for (const b of w.wfFlies) {
    if (now - b.t0 > F.life) { b.gone = true; continue; }
    const t = now / 1000 + b.seed;
    b.x = b.hx + Math.sin(t * 0.41) * 22 + Math.sin(t * 1.1) * 6; b.y = b.hy + Math.sin(t * 0.57 + 1) * 12 + Math.cos(t * 1.4) * 4;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (!b.seen && d < 200) { b.seen = true; game.toast('A golden butterfly! Catch it', '#ffe27a'); }
    if (d < F.catch) {
      b.gone = true;
      const pr = game.profile, gold = F.gold[0] + b.R.zone * F.gold[1] + randi(0, 30); pr.gold = (pr.gold || 0) + gold;
      let msg = `You caught the golden butterfly! +${gold} G`;
      if (Math.random() < F.coin) { pr.coins = (pr.coins || 0) + 1; msg += ' and a coin'; }
      (w.glints = w.glints || []).push({ x: b.x, y: b.y - 10, t0: now, col: '#ffd23f' });
      game.toast(msg, '#ffe27a'); game.save();
      continue;
    }
    if (d < F.shy) {   // it drifts away from you, slower than you walk, and never onto ground you can't reach
      const k = F.speed * dt / 1000 / (d || 1), nx = b.hx + (b.x - p.x) * k, ny = b.hy + (b.y - p.y) * k * 0.7;
      if (mapReach(w.map, nx, ny) && !w.blocked(nx, ny)) { b.hx = nx; b.hy = ny; }
    }
  }
  w.wfFlies = w.wfFlies.filter(b => !b.gone);
}
function drawWildFlies(world, now) {
  const F = WFIND.fly;
  for (const b of world.wfFlies || []) {
    const t = now / 1000 + b.seed, flap = Math.abs(Math.sin(t * 13)), alt = 12 + Math.sin(t * 1.7) * 3, dir = Math.cos(t * 0.41) >= 0 ? 1 : -1;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(Math.round(b.x - 3), Math.round(b.y), 6, 2);
    ctx.translate(Math.round(b.x), Math.round(b.y - alt)); ctx.scale(dir * 2, 2);   // (twice the towns' butterflies, in whole pixels, so it can be spotted and chased)
    const fx = 0.25 + flap * 0.75;
    for (const sg of [-1, 1]) {
      ctx.save(); ctx.translate(sg < 0 ? 0 : 1, 0); ctx.scale(sg * fx, 1);
      ctx.fillStyle = F.col; ctx.fillRect(0, -4, 2, 1); ctx.fillRect(0, -3, 3, 1); ctx.fillRect(0, -2, 3, 1); ctx.fillRect(0, 0, 2, 1); ctx.fillRect(0, 1, 1, 1);
      ctx.fillStyle = F.tip; ctx.fillRect(2, -4, 1, 1); ctx.fillRect(3, -3, 1, 2); ctx.fillRect(2, 0, 1, 1);
      ctx.restore();
    }
    ctx.fillStyle = '#3a2a30'; ctx.fillRect(0, -3, 1, 4); ctx.fillStyle = 'rgba(58,42,48,0.7)'; ctx.fillRect(-1, -5, 1, 1); ctx.fillRect(1, -5, 1, 1);
    if (Math.sin(t * 2.3) > 0.6) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(dir > 0 ? 3 : -4, -6, 1, 1); }   // (now and then a tiny gold twinkle)
    ctx.restore();
  }
}
{
  const db = drawButterflies;
  drawButterflies = (world, cam, now) => { const r = db(world, cam, now); try { if (world.wfFlies && world.wfFlies.length) drawWildFlies(world, now); } catch (e) {} return r; };
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { wfTick(game, w, dt); } catch (e) { if (!wfTick.warned) { wfTick.warned = true; console.warn('wildfinds', e); } } return r; };
  const je = journeyEnter;
  journeyEnter = (game, w, R, prevR, ...rest) => {
    const r = je(game, w, R, prevR, ...rest);
    try {
      if (w && w.overworld && !w.interior && prevR && wfMoody(R) && wfHost(game)) {
        w.wfDone = w.wfDone || {};
        if (!w.wfDone[R.key]) { w.wfDone[R.key] = true; if (Math.random() < WFIND.chance) wfRoll(game, w, R); }
        const V = typeof wdVisitor === 'function' && wdVisitor(R);
        if (V && ZONES[V.zone] && !(w.wfVis = w.wfVis || {})[R.key]) { w.wfVis[R.key] = true; game.toast(`Visitors from the ${ZONES[V.zone].name} roam here today`, '#cfe4ff'); }
      }
    } catch (e) { console.warn('wildfinds', e); }
    return r;
  };
}
