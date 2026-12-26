'use strict';
// THE SMALL ONES (2026-12-26, the 30 minute list, part 5). After js/crowd.js.
//   R11 SOMETHING GOOD   in a new hero's first ten minutes no minute goes by empty: after 60 s without a find, one lies at their feet
//   R75 LOST?            45 s without getting anywhere in the first hour: a trail of small lights runs to the goal, and one line says what it is
//   R78 SHORT WORDS      the tips in one breath each (English; the other languages keep their own full lines until they are translated)
//   R82 A REMINDER       the phone app only, off until you turn it on (SETTINGS, COMFORT): one quiet notice a day at the hour you pick,
//                        never on a day you already played, and it stops by itself after three without an answer (ZenRemindPlugin.java)
// R4 (the beach first) is in boot.js and core.js: ZCH_FIRST.

// ---- R11
const GLAD = { gap: 60000, end: 600000, i: 0, col: '#ffe9a8', list: [
  ['A summon coin, half in the sand!', 'A summon coin in the grass!', () => ({ kind: 'coin', item: { tier: 9 } })],
  ['Something shiny washed up here', 'Somebody dropped this. It fits you!', (g, z) => ({ kind: 'gear', item: tripBetter(g.profile, { tier: z }) || makeGear(pick(GEAR_SLOTS), Math.min(9, z + 1), g.profile.cls) })],
  ['Another coin. The sea is kind today', 'Another summon coin!', () => ({ kind: 'coin', item: { tier: 9 } })],
  ['A card between the shells!', 'A card, caught in the grass!', (g, z) => { const c = gachaRoll(); c.tier = clamp(c.tier, 2 + z, 5); return { kind: 'card', item: c }; }]] };
const gladMark = pr => (pr.lv || 1) * 1000 + (pr.coins || 0) + (pr.cards || []).length * 10 + (pr.gear || []).length * 10 + (pr.goals3 || 0) * 100 + (pr.pulls || 0) * 5;
function gladTick(g, dt) {
  const pr = g.profile, w = g.world, p = w.player, F = pr.firstDay; if (!F || (pr.playMs || 0) > GLAD.end) return; const k = gladMark(pr); if (GLAD.pr !== pr || k !== GLAD.k) { GLAD.pr = pr; GLAD.k = k; GLAD.t = 0; return; }
  if (performance.now() - STAY.at < STAY.idle) GLAD.t += dt; if (GLAD.t < GLAD.gap || g.menu || p.dead || p.driving || !w.overworld || w.interior || g.levelFx || g.goalCard || F.gift10 || F.askName) return;
  const R = regionAt(p.x), z = Math.max(0, R && R.zone), Q = GLAD.list[GLAD.i++ % GLAD.list.length], s = findOpen(w, p.x + (p.dir === 3 ? -30 : 30), p.y + 6); GLAD.t = 0;
  w.drops.push({ ...Q[2](g, z), x: s.x, y: s.y, keep: true }); w.rings.push({ x: s.x, y: s.y, r: 18, t: 0, col: GLAD.col }); g.toast(Q[F.step === 'shore' ? 0 : 1], GLAD.col);
}

// ---- R75
const LOST = { after: 45000, show: 14000, until: 0, col: '#ffe9a8' };
const lostMark = g => { const pr = g.profile, S = pr.story || {}, w = g.world; return [pr.lv, Math.floor(pr.exp || pr.xp || 0), S.ch, S.step, S.n, (pr.cards || []).length, pr.coins, pr.pulls, (pr.firstDay || {}).step, (pr.firstDay || {}).s, w.region, !!w.home, farmMark(pr)].join('|'); };
// where to, and why: the first quest, the story's place, else the nearest monster
function lostGoal(g) {
  const w = g.world, p = w.player, pr = g.profile; if (!w.overworld || w.interior) return null; const f = fdGoal(g, w); if (f) return { x: f.x, y: f.y, s: 'Follow the lights to your next step' };
  if (w.storyGoal) return { x: w.storyGoal.x, y: w.storyGoal.y, s: 'Follow the lights: your story goes on there' };
  let b = null, bd = 900; for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.dead && !a.dummy) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; b = a; } } if (b) return { x: b.x, y: b.y, s: 'Follow the lights: something to hunt' };
  return inTown(p.x) ? { x: TOWN_OX - 40, y: TOWN_OY + VILLAGE.west[1] * T, s: 'Follow the lights: the road west leads to the Wilds' } : null;
}
function lostGo(g) { const t = lostGoal(g), w = g.world; LOST.t = 0; if (t && Math.hypot(t.x - w.player.x, t.y - w.player.y) > 60) { LOST.until = performance.now() + LOST.show; LOST.w = w; g.toast(t.s, LOST.col); return true; } if (!w.overworld || w.interior) g.toast('The door leads back outside', LOST.col); return false; }
function lostTick(g, dt) {
  const pr = g.profile, p = g.world.player; if (!pr.firstDay || (pr.playMs || 0) > 3600000 || g.menu || p.dead || p.driving || netShared(g)) { LOST.t = 0; return; } const k = lostMark(g); if (k !== LOST.k) { LOST.k = k; LOST.t = 0; return; }
  if (g.world.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && a.chasing)) return; if (performance.now() - STAY.at < 15000) LOST.t = (LOST.t || 0) + dt; if (LOST.t > LOST.after) lostGo(g);
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => {
  const r = base(w, now, items), g = window.GAME; if (g && LOST.until > performance.now() && LOST.w === w && w.player) { const t = lostGoal(g), p = w.player; if (t) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (d < 40) LOST.until = 0; else {
    const L = Math.min(150, d - 16), n = 9, fade = Math.min(1, (LOST.until - performance.now()) / 1200); items.push({ y: p.y + 400, draw: () => { ctx.save(); for (let i = 0; i < n; i++) { const q = ((i / n) + now / 2600) % 1, x = Math.round(p.x + dx / d * (18 + q * L)), y = Math.round(p.y - 6 + dy / d * (18 + q * L) + Math.sin(now / 300 + i * 1.7) * 1.5); ctx.globalAlpha = Math.sin(q * Math.PI) * fade; ctx.fillStyle = 'rgba(255,214,122,0.45)'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, y - 1, 3, 3); } ctx.restore(); } }); } } } return r;
}; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; try { if (g && g.profile && g.world && g.world.player && !stayGuest(g)) { gladTick(g, dt); lostTick(g, dt); } } catch (e) { if (!gladTick.warned) { gladTick.warned = true; console.warn('early', e); } } return uw(dt); }; }

// ---- R78: the same help, short. (The key words stay as they were, so touchwords.js still says TALK, BLOCK, MORE on a phone)
const TIPS_SHORT = {
  ripe: 'Your crops are ripe! Head home and press Enter on a plot to harvest.', hungry: 'You are getting hungry. Press B for MEAL TIME: a good meal also makes you stronger.', stats: 'You have stat points! Open Tab ▸ STATS and spend them. Each one makes you stronger.',
  dog: 'Grandpa keeps your dog for now. Reach Farm Level 2, then take LOYAL HOUND at the Farm Board.', dogpartner: 'Press N to feed your hound and give it a card. Fill its FOOD BAG and it stays alive.', reset: 'Level 100! You can reset your stat points, twice in all: Tab ▸ STATS ▸ Reset (R).',
  layer: 'Press V to transcend: +40% strength. Pick cards with Q/E/R, press V again and they become one skill.', gbreak: 'Your shield is worn out. Lower your guard for a moment and it comes back.', crusher: 'A red ring means a blow that breaks shields. Step out of the ring!', foeguard: 'That monster has a shield. Hit it from the side or behind.',
  pdodge: 'A perfect dodge! Attack right now: your next hit lands much harder.', charger: 'A red lane means a charge is coming. Step out of the lane, then strike while it is dazed.', foeroles: 'ARCHERS shoot, SHAMANS heal, WARLEADERS make others stronger. Take those out first.', reaction: 'Elements mix! Use a different element on a burning, frozen or poisoned foe and see what happens.',
  elemweak: 'Every monster is weak to one element: +25% damage. The little arrow shows you hit it.', newmove: 'A card with a gold dot has a move of its own. Click it in your collection to read it.', flawless: 'You won without taking a hit: extra EXP! It counts against 3 or more monsters.', breather: 'Out of a fight your HP slowly comes back, as long as you are not hungry.',
  chain: 'Cast two cards close together and the second hits harder. A third one ends the chain with a big hit.', rally: 'That was close! Nothing can hurt you for a moment. Step back and breathe.', guardian: 'A Guardian blocks the road. The sign over it shows what you still need.', cave: 'The black hole eats monsters to rank up. Step into its core to fight its boss for a huge hoard.',
  hole: 'It swallows monsters and grows. The bigger it gets, the better its hoard. It closes after 3 minutes.', holeguard: 'Beat its ten guards first. Then walk into the glowing core to face its boss.', dogfeed: 'Your hound is hurt! Put food in its FOOD BAG (N ▸ FOOD) and it never falls.', parry: 'Spells hurt? Hold L to deflect them. Block just as one lands and it flies back!',
  block: 'Getting hit a lot? Hold L to block. Block just as a blow lands and you stun them.', well: 'A "!" means the well is ready: press Enter. A card, gold, or a surprise.', animal: 'Press Enter beside a wild animal to lead it. The butcher in any town turns it into meat.', leading: 'Monsters hunt an animal you lead. Walk it home safely. No teleport until then.', butcher: 'Press Enter here: the animals you lead become meat for your kitchen.',
  alpha: 'An Alpha is tough and hits twice as hard, but always drops a card, gear, a relic and gold.', spring: 'Stand in the pond to heal and grow stronger. It fades after a short while.', node: 'Press Enter at a sparkle for herbs or ore. It grows back the next day.', sidearea: 'Up high it is gentler. Down deep it is deadlier, with richer chests.', miniboss: 'Every area has a mini boss. Tough, but its loot is far better.', lord: 'A huge boss, once a week. Eat the week\'s meal first (P shows which).',
  night: 'From Lv 5 the night is stronger: more monsters, and 60% better loot.', farm: 'Press Enter on a plot to till it, then again to plant. Keep the soil wet.', yard: 'Press Enter to feed a farm animal. Later it gives you eggs, milk or wool.', build: 'The Farm Board sells a Coop, a Barn, a Silo and a Water Mill.', water: 'A crop dried out! Press Enter to water it. Fill your can at the lake or a well.', rent: 'Rent is due soon: 2,500 G to the Landlord at the bridge. Pay three times and the house is yours.',
  gear: 'From rank D gear can belong to a set. Wear pieces of one set for a bonus. B equips your best.', fusion: 'Click a card and choose Fuse: cards become a stronger one.', cardsfull: 'You can hold 200 cards. Press X twice on a spare to sell it. The rest waits in Storage.', kiready: 'Your gauge is full: V releases it. You hit harder while it lasts.', kibomb: 'Hold its key to charge. In Ki form keep holding to absorb it and double every stat.', egg: 'A dog comes for the bone after 30 minutes. What it eats shapes what it becomes.',
  season: 'Press P. Everything you do fills one bar, with a gift at every step.', contracts: 'Three small jobs every day, paid the moment they are done. See the top right.', workshop: 'Press Z to make gear, tools and potions from what you gather.', dojo: 'Each town has a Dojo. Beat all five masters to learn Ki in Frostmere.' };
const wordsEn = () => tr('ONLINE MARKET') === 'ONLINE MARKET';
for (const id in TIPS_SHORT) { const L = TIPS[id]; if (!L) { console.warn('no tip', id); continue; } const long = L[1], s = TIPS_SHORT[id]; Object.defineProperty(L, 1, { get: () => (wordsEn() ? s : long), configurable: true, enumerable: true }); }

// ---- R82
const REMIND = { hours: [0, 18, 19, 20, 21], say: ['The kettle is on, and your farm is waiting. No hurry.', 'Tonight’s Journey has five small gifts for you, if you feel like it.', 'The lanterns are lit in Hearthvale. Come by if you like.'], P: typeof appPlugin === 'function' ? appPlugin('ZenRemind') : null };
function remindSet(h) {
  if (!REMIND.P) return; const back = () => { SET.remind = 0; setSave(); };
  REMIND.P.set({ hour: h || 0, title: 'Zenonia Card Hunters', lines: REMIND.say.map(s => tr(s)) }).then(r => { const g = window.GAME; if (h && r && r.allowed === false) { back(); if (g) g.toast('Your phone does not allow notices from this app', '#ffb07a'); } else if (g && h) g.toast(`One quiet notice at ${h}:00, only on days you have not played`, '#ffe9a8'); }).catch(back);
}
if (REMIND.P) {
  SET_ROWS.push({ id: 'remind', name: 'REMINDER', steps: null, label: () => (SET.remind ? `${SET.remind}:00  (one quiet notice)` : 'Off'), act: () => { SET.remind = REMIND.hours[(REMIND.hours.indexOf(SET.remind || 0) + 1) % REMIND.hours.length]; setSave(); remindSet(SET.remind); } });
  SET_GROUPS.find(q => q.name === 'COMFORT').ids.push('remind');
}
